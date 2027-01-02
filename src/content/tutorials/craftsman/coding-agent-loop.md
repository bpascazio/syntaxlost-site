---
title: 'Coding agent: the agent loop'
description: >-
  Turn the one-shot tool call into a loop: call the model, run the tools it asks for,
  and repeat until it stops asking, with a step limit so it always ends.
pubDate: 2027-01-02
order: 4
---

**TL;DR:** An agent is a loop: call the model, run whatever tools it asks for, and repeat until it stops asking. This is the moment your chatbot becomes an agent. You move the model calls out of `main()` into a function, `run_agent`, that keeps going until the model gives a final answer, and you add a step limit so it can never run forever.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 3](/tutorials/coding-agent-write-file/), with `.venv` active and your model ready.

---

## 1. A step limit

Replace `agent.py` with this lesson's version. Part 1 has one new line, `MAX_STEPS = 10`, at the top:

```python file=agent.py
import json
import os
from pathlib import Path

from openai import OpenAI

MAX_STEPS = 10
SYSTEM_PROMPT = (
    "You are a coding assistant that writes Python programs. "
    "Save every program you write into a file with the write_file tool."
)

WORKSPACE = Path("workspace").resolve()
WORKSPACE.mkdir(exist_ok=True)

API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
if API_KEY:
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=API_KEY,
        default_headers={
            "HTTP-Referer": "https://syntaxlost.com",
            "X-OpenRouter-Title": "Syntax Lost coding agent",
        },
    )
    MODEL = os.environ.get("OPENROUTER_MODEL", "qwen/qwen3.5-9b")
else:
    # No OpenRouter key: llama-server from the earlier lessons, on port 8080.
    client = OpenAI(
        base_url=os.environ.get("OPENAI_BASE_URL", "http://127.0.0.1:8080/v1"),
        api_key=os.environ.get("OPENAI_API_KEY", "local"),
    )
    MODEL = os.environ.get("OPENAI_MODEL", "local")
```

Models sometimes get stuck repeating themselves, and every pass around the loop costs a model call. `MAX_STEPS` caps the number of calls for one request.

## 2. The tool, unchanged

Part 2 is the workspace, `write_file`, and the tool plumbing from Lesson 3, exactly as they were:

```python file=agent.py append
def safe_path(relative_path):
    """Resolve a model-supplied path, refusing to leave the workspace."""
    full_path = (WORKSPACE / relative_path).resolve()
    if not full_path.is_relative_to(WORKSPACE):
        raise ValueError(f"path escapes the workspace: {relative_path}")
    return full_path


def write_file(path, content):
    full_path = safe_path(path)
    full_path.parent.mkdir(parents=True, exist_ok=True)
    full_path.write_text(content, encoding="utf-8")
    return f"Wrote {len(content)} characters to {path}"


TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "write_file",
            "description": "Create or overwrite a text file in the workspace.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {
                        "type": "string",
                        "description": "Relative file path, for example 'hello.py'.",
                    },
                    "content": {
                        "type": "string",
                        "description": "The complete contents of the file.",
                    },
                },
                "required": ["path", "content"],
            },
        },
    }
]

TOOL_FUNCTIONS = {"write_file": write_file}


def run_tool(name, arguments_json):
    args = json.loads(arguments_json)
    try:
        return TOOL_FUNCTIONS[name](**args)
    except ValueError as err:  # for example, a path outside the workspace
        return f"Error: {err}"


def assistant_message(msg):
    """Turn the SDK's reply object into a plain dict we can keep in history."""
    return msg.model_dump(include={"role", "content", "tool_calls"}, exclude_none=True)
```

## 3. The loop

Part 3 is the new function:

```python file=agent.py append
def run_agent(messages):
    """Keep calling the model until it stops asking for tools."""
    for _ in range(MAX_STEPS):
        response = client.chat.completions.create(
            model=MODEL, messages=messages, tools=TOOLS
        )
        msg = response.choices[0].message
        messages.append(assistant_message(msg))

        if not msg.tool_calls:  # no tools requested: this is the final answer
            return msg.content or ""

        for call in msg.tool_calls:
            result = run_tool(call.function.name, call.function.arguments)
            print(f"  [tool] {call.function.name} -> {result}")
            messages.append(
                {"role": "tool", "tool_call_id": call.id, "content": result}
            )

    return f"(Stopped after {MAX_STEPS} steps without a final answer.)"
```

Each pass calls the model and stores its reply. If the reply has no tool calls, the model is done talking, and `run_agent` returns its answer. Otherwise it runs every tool the model asked for, appends the results, and goes around again. The `for` loop with `MAX_STEPS` guarantees an end even if the model never stops asking.

## 4. A shorter main()

Part 4 is `main()`, which got simpler:

```python file=agent.py append
def main():
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    print("Coding agent. Type 'exit' to quit.\n")

    while True:
        try:
            user_input = input("you> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if user_input.lower() in ("exit", "quit"):
            break
        if not user_input:
            continue

        messages.append({"role": "user", "content": user_input})
        print(f"\nagent> {run_agent(messages)}\n")


if __name__ == "__main__":
    main()
```

`main()` now appends your message and hands the list to `run_agent`, which adds the model's replies and the tool results to the same list.

## 5. Run it

Ask for something that takes more than one step:

```bash
python agent.py
```

```text
Coding agent. Type 'exit' to quit.

you> Write squares.py that prints the first 10 square numbers. Only after you have saved it, write README.md that explains what squares.py does.
  [tool] write_file -> Wrote 106 characters to squares.py
  [tool] write_file -> Wrote 402 characters to README.md

agent> I've created both files:

1. **squares.py** - A Python script that prints the first 10 square numbers (1² through 10²)
2. **README.md** - Documentation explaining what the script does, with an example of the output

you> exit
```

You can't tell from the log whether the two writes came in one reply or in two. Both work now. The Lesson 3 version would have dropped a second round on the floor; this one keeps calling the model until it says it's finished. You'll see the loop do real work in the next lesson, when the model reads a file, thinks about it, and only then writes.

If you want to see the limit work, the offline test suite in the [tutorial zip](/downloads/coding-agent/coding-agent-tutorial.zip) has a fake model that asks for a tool forever. The agent stops after ten calls and prints `(Stopped after 10 steps without a final answer.)`. Check your file against [`chapters/ch04_agent_loop.py`](/downloads/coding-agent/chapters/ch04_agent_loop.py) if anything misbehaves.

Next: [Craftsman · Tutorial 5](/tutorials/coding-agent-read-and-list/) — let the agent look at its workspace before it acts.
