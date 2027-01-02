---
title: 'Coding agent: look before you write'
description: >-
  Add read_file and list_files, two read-only tools behind the same workspace check,
  so the coding agent edits its earlier work instead of starting over.
pubDate: 2027-01-02
order: 5
---

**TL;DR:** Agents work best when they can see the state of the world before they act. For a coding agent, that means seeing what's in its workspace. In this lesson you add two read-only tools, `read_file` and `list_files`, behind the same workspace check as `write_file`. You also add a small helper, `tool_spec`, that writes the tool schemas for you, because the long JSON from Lesson 3 gets repetitive fast.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 4](/tutorials/coding-agent-loop/), with `.venv` active and your model ready.

---

## 1. Tell the model what's new

Replace `agent.py` with this lesson's version. Part 1 has a third sentence in the system prompt:

```python file=agent.py
import json
import os
from pathlib import Path

from openai import OpenAI

MAX_STEPS = 10
SYSTEM_PROMPT = (
    "You are a coding assistant that writes Python programs. "
    "Save every program you write into a file with the write_file tool. "
    "Use list_files and read_file to look at existing work before changing it."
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

## 2. Two read-only tools

Part 2 is `safe_path` and `write_file`, unchanged:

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
```

Part 3 is new:

```python file=agent.py append
def existing_file(path):
    full_path = safe_path(path)
    if not full_path.is_file():
        raise ValueError(f"{path} does not exist")
    return full_path


def read_file(path):
    return existing_file(path).read_text(encoding="utf-8", errors="replace")


def list_files():
    files = sorted(
        str(p.relative_to(WORKSPACE)) for p in WORKSPACE.rglob("*") if p.is_file()
    )
    return "\n".join(files) if files else "(the workspace is empty)"
```

`existing_file` is a shared helper: it checks the path with `safe_path`, then makes sure the file is really there. `read_file` returns the file's text. `errors="replace"` swaps any bytes that aren't valid UTF-8 for a placeholder, so one odd file can't crash the agent. `list_files` walks the workspace and returns one relative path per line.

Both tools go through `safe_path`, so the same protections apply. Reading `../../etc/passwd`, `/etc/passwd`, or a symlink that points out of the workspace gets an error, not the file.

## 3. Shorter tool schemas

Part 4 replaces the long `TOOLS` list:

```python file=agent.py append
def tool_spec(name, description, **params):
    """Describe a tool whose arguments are all required strings."""
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {
                "type": "object",
                "properties": {
                    key: {"type": "string", "description": text}
                    for key, text in params.items()
                },
                "required": list(params),
            },
        },
    }


TOOLS = [
    tool_spec(
        "write_file",
        "Create or overwrite a text file in the workspace.",
        path="Relative file path, for example 'hello.py'.",
        content="The complete contents of the file.",
    ),
    tool_spec("read_file", "Read a text file.", path="Relative file path."),
    tool_spec("list_files", "List every file in the workspace."),
]

TOOL_FUNCTIONS = {
    "write_file": write_file,
    "read_file": read_file,
    "list_files": list_files,
}
```

`tool_spec` builds the same JSON schema you wrote by hand in Lesson 3, for any tool whose arguments are all required strings. Each keyword argument becomes one parameter, and its value becomes the description. `list_files` takes no arguments, so it gets an empty `properties` object.

## 4. The rest, unchanged

Part 5 is `run_tool`, `assistant_message`, the loop, and `main()`, exactly as in Lesson 4:

```python file=agent.py append
def run_tool(name, arguments_json):
    args = json.loads(arguments_json)
    try:
        return TOOL_FUNCTIONS[name](**args)
    except ValueError as err:  # for example, a path outside the workspace
        return f"Error: {err}"


def assistant_message(msg):
    """Turn the SDK's reply object into a plain dict we can keep in history."""
    return msg.model_dump(include={"role", "content", "tool_calls"}, exclude_none=True)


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

## 5. Run it

Give the agent something to edit. Make a `greet.py` in its workspace by hand:

```python file=workspace/greet.py
def greet(name):
    return f'Hello, {name}!'
```

Then ask for a change:

```bash
python agent.py
```

```text
Coding agent. Type 'exit' to quit.

you> Add a shout() function to greet.py that returns the greeting in capital letters.
  [tool] read_file -> def greet(name):
    return f'Hello, {name}!'

  [tool] write_file -> Wrote 101 characters to greet.py

agent> I've added the `shout()` function to `greet.py`. It returns the greeting in capital letters.

you> exit
```

Those are two model calls with no human in between. The model read the file, saw what was there, and then wrote a new version that keeps `greet()`:

```python
def greet(name):
    return f'Hello, {name}!'

def shout(name):
    return f'HELLO, {name.upper()}!'
```

This is the loop from Lesson 4 paying off. It still rewrites the whole file to change one function; [Craftsman · Tutorial 9](/tutorials/coding-agent-projects/) shows a `search_replace` tool for small edits.

Errors are information, too. Ask about a file that doesn't exist, and `existing_file` raises an error that `run_tool` sends back as the tool result. The model reads `Error: nope.py does not exist` and tries something else, the way you would. Check your file against [`chapters/ch05_read_list.py`](/downloads/coding-agent/chapters/ch05_read_list.py) if anything misbehaves.

Next: [Craftsman · Tutorial 6](/tutorials/coding-agent-run-python/) — let the agent run what it writes, and read its own errors.
