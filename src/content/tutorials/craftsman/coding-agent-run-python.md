---
title: 'Coding agent: run the code and read the errors'
description: >-
  Add run_python, so the coding agent runs the programs it writes, reads the output
  and the traceback, and tries again. Write, run, read the error, fix.
pubDate: 2027-01-02
order: 6
---

**TL;DR:** When the agent can run its own code and read the errors, it can fix its own mistakes. Write, run, read the error, fix: that's the heart of every coding agent. In this lesson you add `run_python`, which starts the program in a separate Python process, waits for it, and hands the model the exit code, the output, and any traceback. You'll also watch the agent hit a problem its tools can't solve, and see why the step limit from Lesson 4 matters.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 5](/tutorials/coding-agent-read-and-list/), with `.venv` active and your model ready.

> **This version runs code without asking.** After this lesson, the agent writes a program and your Mac runs it straight away, with your permissions. Only try the prompts below, and go straight on to [Craftsman · Tutorial 7](/tutorials/coding-agent-safety/), which adds a y/N prompt before anything runs.

---

## 1. Imports, a timeout, and the prompt

Replace `agent.py` with this lesson's version. Part 1 adds `subprocess` and `sys`, a `RUN_TIMEOUT` of 30 seconds, and a fourth sentence in the system prompt:

```python file=agent.py
import json
import os
import subprocess
import sys
from pathlib import Path

from openai import OpenAI

MAX_STEPS = 10
RUN_TIMEOUT = 30  # seconds
SYSTEM_PROMPT = (
    "You are a coding assistant that writes Python programs. "
    "Save every program you write into a file with the write_file tool. "
    "Use list_files and read_file to look at existing work before changing it. "
    "After writing a program, run it with run_python, read the output, "
    "and fix any errors you see."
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

## 2. The file tools, unchanged

Part 2 is the workspace check and the three file tools from Lesson 5:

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
```

## 3. run_python

Part 3 is new:

```python file=agent.py append
def format_result(result):
    return (
        f"exit_code: {result.returncode}\n"
        f"--- stdout ---\n{result.stdout}\n"
        f"--- stderr ---\n{result.stderr}"
    )


def run_python(path):
    full_path = existing_file(path)
    try:
        result = subprocess.run(
            [sys.executable, str(full_path)],
            cwd=WORKSPACE,
            capture_output=True,
            text=True,
            timeout=RUN_TIMEOUT,
            stdin=subprocess.DEVNULL,  # a script that calls input() fails fast
        )
    except subprocess.TimeoutExpired:
        return f"Error: the program was stopped after {RUN_TIMEOUT} seconds"
    return format_result(result)
```

The details are worth understanding:

- **`[sys.executable, str(full_path)]`** runs the file with the same Python that runs the agent, the one in your `.venv`, so there's no question about which `python` you get.
- **`cwd=WORKSPACE`** runs the program inside the workspace, so any files it creates land there.
- **`capture_output=True, text=True`** collects what the program prints, as strings, instead of showing it on your screen.
- **`timeout=RUN_TIMEOUT`** kills a program that runs longer than 30 seconds, an infinite loop for instance. `run_python` catches the `TimeoutExpired` and reports it.
- **`stdin=subprocess.DEVNULL`** gives the program an empty keyboard. A script that calls `input()` fails at once with `EOFError` instead of hanging forever, waiting for someone to type.

`format_result` returns the exit code, the output, and the errors in one string. Exit code 0 means success, and anything else means failure. The model reads the traceback under `--- stderr ---` to work out what went wrong.

## 4. Register the tool

Part 4 adds `run_python` to the tool list:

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
]

TOOL_FUNCTIONS = {
    "write_file": write_file,
    "read_file": read_file,
    "list_files": list_files,
    "run_python": run_python,
}
```

## 5. The rest, unchanged

Part 5 is `run_tool`, `assistant_message`, the loop, and `main()`:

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

## 6. Run it

```bash
python agent.py
```

Ask for a program that needs a data file:

```text
you> Write average.py that reads the numbers in numbers.txt, one per line, and prints their average. Run it.
  [tool] list_files -> (the workspace is empty)
  [tool] write_file -> Wrote 15 characters to numbers.txt
  [tool] write_file -> Wrote 548 characters to average.py
  [tool] run_python -> exit_code: 0
--- stdout ---
30.0

--- stderr ---


agent> The program ran successfully. It read the numbers (10, 20, 30, 40, 50) from numbers.txt and printed their average: **30.0**.
```

The model looked first, saw an empty workspace, made up a `numbers.txt` to test with, and then ran its program to check the answer. Nobody told it to make test data.

## 7. When the tools run out

Now ask for something your Mac can't run yet. The `rich` library isn't installed in `.venv`:

```text
you> Write table.py that prints the squares of 1 to 5 as a table using the rich library, and run it.
  [tool] write_file -> Wrote 316 characters to table.py
  [tool] run_python -> exit_code: 1
--- stdout ---

--- stderr ---
Traceback (most recent call last):
  File "/Users/you/coding-agent/workspace/table.py", line 1, in <module>
    from rich.table import Table
ModuleNotFoundError: No module named 'rich'

  [tool] run_python -> Error: - does not exist
  [tool] run_python -> Error: -pip install rich does not exist
  [tool] run_python -> Error: -pip install rich does not exist
  ...
  [tool] run_python -> Error: -pip install rich does not exist

agent> (Stopped after 10 steps without a final answer.)
```

That's a real run, and it shows three things:

- **The model read the traceback and knew the fix.** `rich` needs installing.
- **It had no tool for the fix.** `run_python` only takes a path, so it passed `pip install rich` as the path. The workspace check turned that into an error every time.
- **The step limit ended it.** Without `MAX_STEPS`, this would have gone on, a model call at a time, until you pressed Ctrl+C.

An agent can only do what its tools let it do. [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/) adds an `install_package` tool, and the same request then works. Check your file against [`chapters/ch06_run_python.py`](/downloads/coding-agent/chapters/ch06_run_python.py) if anything misbehaves.

Next: [Craftsman · Tutorial 7](/tutorials/coding-agent-safety/) — stop and think about what you just built, and make it ask before it runs anything.
