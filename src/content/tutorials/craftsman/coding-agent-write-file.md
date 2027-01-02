---
title: 'Coding agent: the first tool, write_file'
description: >-
  Give the coding agent its first tool. Describe write_file to the model with a JSON
  schema, run it when the model asks, send the result back, and keep every path
  inside a workspace folder.
pubDate: 2027-01-02
order: 3
---

**TL;DR:** A **tool** is a function the model asks you to run. The model never touches your disk: it replies with a request, your code does the work, and you send back the result. In this lesson you add one tool, `write_file`, so the assistant can save the programs it writes. Every path it asks for stays inside a `workspace/` folder, because a path written by a model can't be trusted.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 2](/tutorials/coding-agent-chat-loop/), with `.venv` active and your model ready.

---

## 1. How tool calling works

You describe your functions to the API in the `tools=` parameter, with a JSON schema for each one. When the model decides it needs one, its reply contains `tool_calls` instead of text, or as well as text. Each call has an `id`, a function name, and its arguments as a JSON string. You run the function, add the result to `messages` as a message with `role: "tool"` and the matching `tool_call_id`, and call the model again so it can carry on.

```mermaid
sequenceDiagram
    participant You
    participant Agent as agent.py
    participant Model
    You->>Agent: Write hello.py that prints a greeting.
    Agent->>Model: messages + tools
    Model-->>Agent: tool_calls: write_file(hello.py, ...)
    Agent->>Agent: write workspace/hello.py
    Agent->>Model: messages + role "tool": Wrote 23 characters
    Model-->>Agent: I've created hello.py ...
    Agent->>You: agent> I've created hello.py ...
```

The model asks, and your code acts. That's the one round trip this lesson builds.

## 2. A workspace the agent can't escape

Replace `agent.py` with this lesson's version, part by part. Part 1 has two new imports, a longer system prompt, and a `WORKSPACE` folder that's created when the agent starts:

```python file=agent.py
import json
import os
from pathlib import Path

from openai import OpenAI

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

Part 2 is the path check and the tool itself:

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

If the model, or a sneaky instruction hidden in a file it reads, asks for `../../.zshrc` or `/etc/passwd`, the agent must refuse. `safe_path` joins the requested path onto `WORKSPACE`, and `.resolve()` collapses any `..` and follows symlinks to find the real location. Then `is_relative_to(WORKSPACE)` asks whether that real location is still inside the workspace. If it isn't, `safe_path` raises an error:

| The model asks for | Resolves to | Result |
|---|---|---|
| `hello.py` | `workspace/hello.py` | Allowed |
| `games/snake.py` | `workspace/games/snake.py` | Allowed, and the folder is created |
| `../evil.py` | The folder above `workspace/` | Blocked |
| `/etc/passwd` | `/etc/passwd` | Blocked |

## 3. Describe the tool to the model

Part 3 is the schema, a lookup table, and a function that runs a tool by name:

```python file=agent.py append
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
```

The `description` fields matter more than they look: they're how the model decides when to use the tool and what to put in each argument. `TOOL_FUNCTIONS` maps a tool's name to the Python function. `run_tool` parses the JSON arguments, calls the function with them as keyword arguments, and turns a `ValueError`, such as a blocked path, into an `Error: ...` message that the model can read and react to.

## 4. Keep tool calls in the history

Part 4 is a small converter:

```python file=agent.py append
def assistant_message(msg):
    """Turn the SDK's reply object into a plain dict we can keep in history."""
    return msg.model_dump(include={"role", "content", "tool_calls"}, exclude_none=True)
```

The API requires every `tool` message to answer a tool call that appears earlier in the history. So when the model replies with tool calls, that reply has to go into `messages` too. `assistant_message` turns the SDK's reply object into a plain dictionary with only the fields the API accepts back.

## 5. Handle tool calls in the chat

Part 5 is the new `main()`:

```python file=agent.py append
def main():
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    print("Coding agent (write_file only). Type 'exit' to quit.\n")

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

        # First call: the model may answer, or ask us to run a tool.
        response = client.chat.completions.create(
            model=MODEL, messages=messages, tools=TOOLS
        )
        msg = response.choices[0].message
        messages.append(assistant_message(msg))

        if msg.tool_calls:
            for call in msg.tool_calls:
                result = run_tool(call.function.name, call.function.arguments)
                print(f"  [tool] {call.function.name} -> {result}")
                messages.append(
                    {"role": "tool", "tool_call_id": call.id, "content": result}
                )
            # Second call: let the model see the results and finish its answer.
            response = client.chat.completions.create(
                model=MODEL, messages=messages, tools=TOOLS
            )
            msg = response.choices[0].message
            messages.append(assistant_message(msg))

        print(f"\nagent> {msg.content}\n")


if __name__ == "__main__":
    main()
```

The order matters:

1. Call the model, with `tools=TOOLS`.
2. Store its reply.
3. If it asked for tools, run each one and append a `role: "tool"` message with the same `tool_call_id`.
4. Call the model again, so it can read the results and write its answer.

## 6. Run it

```bash
python agent.py
```

```text
Coding agent (write_file only). Type 'exit' to quit.

you> Write hello.py that prints a greeting.
  [tool] write_file -> Wrote 23 characters to hello.py

agent> I've created `hello.py` that prints "Hello, World!". You can run it with:

python hello.py

you> exit
```

Look in the new `workspace/` folder: `hello.py` is there. Run it yourself with `python workspace/hello.py`.

This version handles exactly one round of tool calls. If the model wants to react to a result with another call, that second round never happens, because `main()` only calls the model twice. The fix is a loop. Check your file against [`chapters/ch03_write_file.py`](/downloads/coding-agent/chapters/ch03_write_file.py) if anything misbehaves.

Next: [Craftsman · Tutorial 4](/tutorials/coding-agent-loop/) — the agent loop, the moment the chatbot becomes an agent.
