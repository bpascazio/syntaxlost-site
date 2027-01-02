---
title: 'Coding agent: ask before running anything'
description: >-
  Show every program before it runs, wait for a y, and keep your API keys out of the
  program's environment. What can go wrong when an agent runs code, and what these
  guards do and don't protect.
pubDate: 2027-01-02
order: 7
---

**TL;DR:** Running code that a language model wrote means running code you haven't read. This lesson adds friction: `run_python` now shows you the program and waits for you to type `y`, and the program no longer inherits your API keys. You'll also see exactly what the agent's guards protect and what they don't, because none of them is a real sandbox.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 6](/tutorials/coding-agent-run-python/), with `.venv` active and your model ready.

---

## 1. What can go wrong

Models are usually well-behaved, but they make mistakes, and they can be steered by text they read, such as a file or web page with hidden instructions. A program that runs with your permissions could, in the worst case:

- delete or overwrite your files, or fill your disk;
- read private files, such as `~/.ssh` or your browser data, and send them somewhere over the network;
- read your API key from its environment variables;
- run forever, or use all your memory or CPU;
- install and run other software.

Here are the guards the agent has, and the two this lesson adds:

| Protection | What it does | Added in |
|---|---|---|
| Workspace jail | The file tools can't read or write outside `workspace/`; `..`, absolute paths, and symlinks that escape are rejected | Lesson 3 |
| Step limit | The agent can't loop forever | Lesson 4 |
| Timeout | A runaway program is killed after 30 seconds | Lesson 6 |
| Closed stdin | A program can't hang waiting for input | Lesson 6 |
| y/N prompt | You see the code and decide whether it runs | This lesson |
| Key scrubbing | The program doesn't inherit `OPENAI_API_KEY` or `OPENROUTER_API_KEY` | This lesson |

The jail only limits the agent's file tools. Once a Python program is running, nothing stops it from opening `/etc/passwd` by itself. That's why the prompt matters most.

> **Be honest about what these guards are.** They make accidents less likely and give you a chance to review. None of them is a sandbox. A program you approve still runs as you, and can touch any file you can. Only approve programs you've read and understand, and don't point this agent at anything sensitive.

## 2. The new agent.py

Replace `agent.py` with this lesson's version. Part 1 adds `import textwrap`:

```python file=agent.py
import json
import os
import subprocess
import sys
import textwrap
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

Part 2 is the file tools, unchanged:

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

Part 3 has the new `confirm` helper and a new `run_python`:

```python file=agent.py append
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

`confirm` returns `True` only for `y` or `yes`. The default is No: pressing Enter without typing anything refuses.

`run_python` now reads the program and prints it, with `  | ` in front of every line so you can tell code from the agent's own messages. If you don't say yes, it returns `The user declined to run this program.`, and the model reads that like any other tool result. If you do, the program runs with `env=env`: a copy of your environment variables without `OPENAI_API_KEY` and `OPENROUTER_API_KEY`, so a script can't simply print your key or send it somewhere.

Part 4 is the rest, unchanged:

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

## 3. Run it

```bash
python agent.py
```

Answer `y`, and the program runs:

```text
you> Write hello.py that prints Hello, world! and run it.
  [tool] write_file -> Wrote 23 characters to hello.py

  The agent wants to run hello.py:
  | print("Hello, world!")

  Run it? [y/N] y
  [tool] run_python -> exit_code: 0
--- stdout ---
Hello, world!

--- stderr ---


agent> The program `hello.py` has been created and executed successfully. It prints "Hello, world!" as expected.
```

Start again and answer `n`, and it doesn't:

```text
you> Write hello.py that prints Hello, world! and run it.
  [tool] write_file -> Wrote 23 characters to hello.py

  The agent wants to run hello.py:
  | print("Hello, world!")

  Run it? [y/N] n
  [tool] run_python -> The user declined to run this program.

agent> I've created `hello.py` with the content that prints "Hello, world!". The program was written successfully. Would you like me to run it?
```

The model took no for an answer and handed the decision back to you.

## 4. Optional: stronger isolation

If you want something sturdier than reading the code and pressing `y`, there are two common upgrades. We didn't run either in our tests, so try them on something harmless first.

**A separate virtual environment.** Make a second venv just for the agent's programs with `python3 -m venv agent-venv`, and in `run_python` replace `sys.executable` with `"agent-venv/bin/python"`. Anything the agent installs then stays out of your main environment. This protects your Python packages, not your files.

**A container.** If you have Docker Desktop, you can run each program in a container with no network and only the workspace folder mounted, which limits the damage a bad program can do:

```bash
docker run --rm --network none -v "$PWD/workspace:/work" -w /work python:3.12-slim python hello.py
```

To use it, replace the argument list in `run_python` with `["docker", "run", "--rm", "--network", "none", "-v", f"{WORKSPACE}:/work", "-w", "/work", "python:3.12-slim", "python", path]`. A program that needs extra packages then needs an image that has them. The [Industrial Revolution](/tutorials/#tier-industrial-revolution) lessons come back to sandboxing agents properly.

Check your file against [`chapters/ch07_safety.py`](/downloads/coding-agent/chapters/ch07_safety.py) if anything misbehaves.

Next: [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/) — readable logs, errors that never crash the agent, long sessions, and an `install_package` tool.
