---
title: 'Coding agent: logs, errors, long sessions, and packages'
description: >-
  Finish the coding agent: readable tool logs, tool errors that never crash it,
  clipped output and trimmed history for long sessions, an install_package tool that
  asks first, and a test that runs without a model.
pubDate: 2027-01-02
order: 8
---

**TL;DR:** A prototype becomes a tool you can live with when it's readable, survives failures, and doesn't fall over in long sessions. This lesson finishes `agent.py` with four small improvements: tidy log lines for every tool call, tool errors that go back to the model instead of crashing the program, clipped output and trimmed history, and an `install_package` tool that asks before it runs `pip`. Then you test the whole agent without a model at all.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 7](/tutorials/coding-agent-safety/), with `.venv` active and your model ready.

---

## 1. Imports, limits, and the prompt

Replace `agent.py` with the finished version. Part 1 adds `re`, for checking package names, and `openai`, so `main()` can catch its errors. There are two new limits, and the system prompt mentions `install_package`:

```python file=agent.py
import json
import os
import re
import subprocess
import sys
import textwrap
from pathlib import Path

import openai
from openai import OpenAI

MAX_STEPS = 10
RUN_TIMEOUT = 30  # seconds
MAX_HISTORY = 40  # messages kept besides the system prompt
MAX_OUTPUT_CHARS = 4000
SYSTEM_PROMPT = (
    "You are a coding assistant that writes Python programs. "
    "Save every program you write into a file with the write_file tool. "
    "Use list_files and read_file to look at existing work before changing it. "
    "After writing a program, run it with run_python, read the output, "
    "and fix any errors you see. If a program needs a third-party library, "
    "use install_package first."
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

## 2. Everything from Lesson 7

Part 2 is the file tools, `confirm`, and `run_python`, unchanged:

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


def confirm(question):
    return input(f"{question} [y/N] ").strip().lower() in ("y", "yes")


def format_result(result):
    return (
        f"exit_code: {result.returncode}\n"
        f"--- stdout ---\n{result.stdout}\n"
        f"--- stderr ---\n{result.stderr}"
    )


def run_python(path):
    full_path = existing_file(path)
    code = full_path.read_text(encoding="utf-8", errors="replace")
    shown = textwrap.indent(code, "  | ", lambda line: True)
    print(f"\n  The agent wants to run {path}:\n{shown}")
    if not confirm("  Run it?"):
        return "The user declined to run this program."

    # Keep your API key out of the program's environment.
    env = {k: v for k, v in os.environ.items() if k not in ("OPENAI_API_KEY", "OPENROUTER_API_KEY")}
    try:
        result = subprocess.run(
            [sys.executable, str(full_path)],
            cwd=WORKSPACE,
            env=env,
            capture_output=True,
            text=True,
            timeout=RUN_TIMEOUT,
            stdin=subprocess.DEVNULL,  # a script that calls input() fails fast
        )
    except subprocess.TimeoutExpired:
        return f"Error: the program was stopped after {RUN_TIMEOUT} seconds"
    return format_result(result)
```

## 3. An install_package tool that asks first

Part 3 is new:

```python file=agent.py append
def install_package(package):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", package):
        raise ValueError(f"{package!r} is not a valid package name")
    if not confirm(f"\n  The agent wants to run: pip install {package}. Allow?"):
        return "The user declined to install the package."
    result = subprocess.run(
        [sys.executable, "-m", "pip", "install", package],
        capture_output=True,
        text=True,
        timeout=300,
        stdin=subprocess.DEVNULL,
    )
    return format_result(result)
```

Sometimes a program needs a third-party library, like `rich` in [Lesson 6](/tutorials/coding-agent-run-python/). This tool lets the agent ask for one. Two safety details:

- **The name is checked against a strict pattern** of letters, digits, dots, dashes, and underscores, so the model can't smuggle in a `pip` option like `--index-url=...`.
- **It installs into your `.venv`**, with `sys.executable -m pip`, the same Python that runs the agent's programs.

> **Installing a package runs someone else's code.** `pip install` can run code from the package as it installs. Only say `y` to packages you recognise. If you'd rather the agent never installs anything, leave `install_package` out of `TOOLS` and `TOOL_FUNCTIONS`.

## 4. Keep output and history under control

Part 4 is two more new functions:

```python file=agent.py append
def clip(text, limit=MAX_OUTPUT_CHARS):
    """Keep huge outputs from flooding the model's context window."""
    if len(text) <= limit:
        return text
    return text[:limit] + f"\n... [{len(text) - limit} more characters cut off]"


def trim_history(messages):
    """Drop the oldest messages, but never split a tool call from its result."""
    if len(messages) <= MAX_HISTORY + 1:
        return messages
    tail = messages[-MAX_HISTORY:]
    while tail and tail[0]["role"] != "user":  # start on a user message
        tail.pop(0)
    return [messages[0]] + tail if tail else messages
```

`clip` cuts off giant output. A program that prints 50,000 lines shouldn't go to the model in full; it gets the first 4,000 characters and a note saying how much was cut.

`trim_history` drops the oldest messages once the list passes `MAX_HISTORY`. The subtle part is the `while` loop. The API rejects a conversation with a tool result whose request has gone missing. If we cut in the middle of an exchange, we'd leave one of those orphans behind. So after cutting, `trim_history` skips forward to the next user message, which is always a safe place to start. The system prompt at index 0 is always kept.

## 5. Register the tool

Part 5 is `tool_spec` and the tool list, with `install_package` added:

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
    tool_spec("run_python", "Run a Python file.", path="Path of the .py file."),
    tool_spec("install_package", "Install a PyPI package.", package="Package name."),
]

TOOL_FUNCTIONS = {
    "write_file": write_file,
    "read_file": read_file,
    "list_files": list_files,
    "run_python": run_python,
    "install_package": install_package,
}
```

## 6. Readable logs and errors that never crash

Part 6 replaces `run_tool`:

```python file=agent.py append
def describe_args(args):
    """Shorten long arguments (like file contents) so the log stays readable."""
    parts = []
    for key, value in args.items():
        text = str(value).replace("\n", "\\n")
        parts.append(f"{key}={text[:50]}..." if len(text) > 50 else f"{key}={text}")
    return ", ".join(parts)


def run_tool(name, arguments_json):
    try:
        if name not in TOOL_FUNCTIONS:
            raise ValueError(f"there is no tool called {name!r}")
        args = json.loads(arguments_json or "{}")
        print(f"  [tool] {name}({describe_args(args)})")
        result = str(TOOL_FUNCTIONS[name](**args))
    except Exception as err:  # report any failure to the model so it can adapt
        result = f"Error: {type(err).__name__}: {err}"
    result = clip(result)
    print("    " + "\n    ".join(result.splitlines()[:6]))  # a short preview
    return result
```

Whatever goes wrong, whether it's an unknown tool name, broken JSON from the model, a missing argument, or a missing file, the model gets an `Error: ...` message as the tool result and can adjust, instead of your program crashing. The `except Exception` catches everything on purpose: this is the one place where any failure should become information for the model.

`describe_args` shortens long values, so writing a 200-line file prints one tidy line instead of flooding your screen. After each call, `run_tool` prints the first six lines of the result. That's how you watch a program's output as it happens.

## 7. The loop, with trimming

Part 7 is `assistant_message`, unchanged, and a `run_agent` with one new line, the `trim_history` call at the top of each step. `run_tool` now prints its own log line, so the `print` after it is gone:

```python file=agent.py append
def assistant_message(msg):
    """Turn the SDK's reply object into a plain dict we can keep in history."""
    return msg.model_dump(include={"role", "content", "tool_calls"}, exclude_none=True)


def run_agent(messages):
    """Keep calling the model until it stops asking for tools."""
    for _ in range(MAX_STEPS):
        messages[:] = trim_history(messages)
        response = client.chat.completions.create(
            model=MODEL, messages=messages, tools=TOOLS
        )
        msg = response.choices[0].message
        messages.append(assistant_message(msg))

        if not msg.tool_calls:  # no tools requested: this is the final answer
            return msg.content or ""

        for call in msg.tool_calls:
            result = run_tool(call.function.name, call.function.arguments)
            messages.append(
                {"role": "tool", "tool_call_id": call.id, "content": result}
            )

    return f"(Stopped after {MAX_STEPS} steps without a final answer.)"
```

Part 8 is `main()`, with a `try` around `run_agent`, so an API failure like a bad key, a rate limit, or no internet prints a message instead of ending your session:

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
        try:
            print(f"\nagent> {run_agent(messages)}\n")
        except openai.OpenAIError as err:
            print(f"\n[API error] {err}\n")


if __name__ == "__main__":
    main()
```

That's the finished agent, 263 lines.

## 8. Run it

Ask for the table from Lesson 6 again:

```bash
python agent.py
```

```text
you> Write table.py that prints the squares of 1 to 5 as a table using the rich library, and run it.
  [tool] write_file(path=table.py, content=from rich import print as rprint\nfrom rich.table ...)
    Wrote 333 characters to table.py
  [tool] run_python(path=table.py)

  The agent wants to run table.py:
  | from rich import print as rprint
  | from rich.table import Table
  | ...

  Run it? [y/N] y
    exit_code: 1
    --- stdout ---

    --- stderr ---
    Traceback (most recent call last):
      File "/Users/you/coding-agent/workspace/table.py", line 1, in <module>
  [tool] install_package(package=rich)

  The agent wants to run: pip install rich. Allow? [y/N] y
    exit_code: 0
    --- stdout ---
    Collecting rich
      Downloading rich-15.0.0-py3-none-any.whl.metadata (18 kB)
    Collecting markdown-it-py>=2.2.0 (from rich)
      Downloading markdown_it_py-4.4.0-py3-none-any.whl.metadata (8.1 kB)
  [tool] run_python(path=table.py)
  ...
  Run it? [y/N] y
    exit_code: 0
    --- stdout ---
     Squares of 1 to 5
    ┏━━━━━━━━┳━━━━━━━━┓
    ┃ Number ┃ Square ┃
    ┡━━━━━━━━╇━━━━━━━━┩

agent> Done! I've created `table.py` that prints a table showing the squares of numbers 1 to 5 using the rich library.
```

Same model, same request. In Lesson 6 it knew the fix but had no way to do it. With the right tool, and your three `y`s, it finished in four tool calls.

## 9. Test it without a model

You don't need a model, or to spend a cent, to check that your tools work. `agent.py` only talks to the model through `client.chat.completions.create`, so a test can swap that one function for a fake that returns scripted replies. This one pretends to be a model that writes a hello-world script, runs it, tries to escape the workspace, lists the files, and says it's done. Then it checks that every tool did its job and the escape was blocked. Save it next to `agent.py`:

```python file=test_agent_offline.py
"""Test agent.py without an API key by faking the model's replies.

Run it from this folder:  python test_agent_offline.py
"""
import json
import os
import sys
import tempfile
from pathlib import Path

from openai.types.chat import ChatCompletion

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("OPENAI_API_KEY", "not-a-real-key")  # OpenAI() just needs *something*
os.chdir(tempfile.mkdtemp())  # agent.py makes ./workspace, so work in a throwaway folder

import agent  # noqa: E402


def fake_reply(content=None, calls=()):
    """Build a real ChatCompletion object, like the API would return."""
    tool_calls = [
        {"id": f"call_{i}", "type": "function",
         "function": {"name": name, "arguments": json.dumps(args)}}
        for i, (name, args) in enumerate(calls)
    ]
    return ChatCompletion.model_validate({
        "id": "fake", "object": "chat.completion", "created": 0, "model": "fake",
        "choices": [{"index": 0, "finish_reason": "stop", "message": {
            "role": "assistant", "content": content, "tool_calls": tool_calls or None}}],
    })


script = iter([
    fake_reply(calls=[("write_file", {"path": "hello.py", "content": "print('Hello!')\n"})]),
    fake_reply(calls=[("run_python", {"path": "hello.py"})]),
    fake_reply(calls=[("write_file", {"path": "../escape.py", "content": "boom"})]),
    fake_reply(calls=[("list_files", {})]),
    fake_reply("All done."),
])
agent.client.chat.completions.create = lambda **kwargs: next(script)
agent.confirm = lambda question: True  # pretend the user typed "y"

messages = [{"role": "system", "content": agent.SYSTEM_PROMPT},
            {"role": "user", "content": "Write and run hello.py"}]
answer = agent.run_agent(messages)

tool_results = [m["content"] for m in messages if m["role"] == "tool"]
assert answer == "All done."
assert (agent.WORKSPACE / "hello.py").read_text() == "print('Hello!')\n"
assert "Hello!" in tool_results[1] and "exit_code: 0" in tool_results[1]
assert tool_results[2].startswith("Error:")  # the path trick was refused
assert not (agent.WORKSPACE.parent / "escape.py").exists()
assert tool_results[3] == "hello.py"
print("All offline tests passed.")
```

```bash
python test_agent_offline.py
```

```text
  [tool] write_file(path=hello.py, content=print('Hello!')\n)
    Wrote 16 characters to hello.py
  [tool] run_python(path=hello.py)

  The agent wants to run hello.py:
  | print('Hello!')

    exit_code: 0
    --- stdout ---
    Hello!

    --- stderr ---
  [tool] write_file(path=../escape.py, content=boom)
    Error: ValueError: path escapes the workspace: ../escape.py
  [tool] list_files()
    hello.py
All offline tests passed.
```

It works because the fake builds real `ChatCompletion` objects, from the same types the SDK uses, so `agent.py` can't tell the difference. The test also swaps `agent.confirm` for a function that always says yes, since there's nobody at the keyboard. It's also why `main()` sits behind `if __name__ == "__main__":`, back from Lesson 2: importing `agent` doesn't start a chat.

Your `agent.py` should now match [`agent.py`](/downloads/coding-agent/agent.py) in the downloads. The [tutorial zip](/downloads/coding-agent/coding-agent-tutorial.zip) also has the full test suite we used, which runs every lesson's version against a fake server.

Next: [Craftsman · Tutorial 9](/tutorials/coding-agent-projects/) — put the agent to work on three small projects, and see where to take it next.
