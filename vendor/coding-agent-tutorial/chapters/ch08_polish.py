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
