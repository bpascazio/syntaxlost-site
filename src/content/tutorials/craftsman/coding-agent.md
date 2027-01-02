---
title: 'Build a coding agent in Python: set up and make the first call'
description: >-
  Start a coding agent you build one step at a time: a project folder, a virtual
  environment, the openai package, and a first call to your local llama-server or
  to OpenRouter. macOS.
pubDate: 2027-01-02
order: 1
---

**TL;DR:** Over the nine Craftsman lessons you build a coding agent: a terminal program where you describe a Python program in plain English, and the agent writes the file, runs it, reads the errors, and fixes them. It's one file, `agent.py`, 263 lines when it's finished, and you build it one small step at a time. This first lesson sets up the project and makes one call to a model: a list of messages goes in, one message comes out. Everything an agent does is built on top of that.

You'll need:

- A Mac with Python 3.11 or newer. Check with `python3 --version`.
- The model from the earlier lessons: `llama-server` from [Apprentice · Tutorial 6](/tutorials/llama-server/) running on port 8080, or an OpenRouter key from [Journeyman · Tutorial 5](/tutorials/openrouter/). You don't need an OpenAI account.
- Basic Python: functions, dictionaries, lists, and loops. You don't need any machine-learning background.

> **Side note: what we tested.** On January 2, 2027, we ran every lesson's `agent.py` on macOS 26 with Python 3.12 and `openai` 3.77.0, against `qwen/qwen3.5-9b` on OpenRouter. The sample sessions in these lessons come from those runs, trimmed where the model was chatty. Each lesson's code also passes an offline test suite that swaps the model for a fake server, 36 checks in all, including blocked path tricks, the timeout, and the y/N prompt. Your model's wording will differ; the shape of the session is what matters.

---

## 1. What you'll build

Here's the finished agent from [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/) at work. We asked for a table printed with the `rich` library, which wasn't installed. The agent wrote the program, ran it, read the `ModuleNotFoundError`, asked to install the package, and ran it again. Every `y` is us, approving a step:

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

There's no magic under the hood: a language model, a loop, and a handful of small Python functions the model can ask for, called **tools**. Once you've built it, you'll understand the core of coding assistants like Cursor and Claude Code. Each lesson adds one piece:

| Lesson | What you add | What the agent can do afterwards |
|---|---|---|
| 1 | The first call | Answer one question |
| 2 | A chat loop | Hold a conversation |
| 3 | The `write_file` tool | Save a program into a `workspace/` folder |
| 4 | The agent loop | Take several steps on its own |
| 5 | `read_file` and `list_files` | Look at its earlier work before changing it |
| 6 | `run_python` | Run its programs and read the errors |
| 7 | A y/N prompt | Run nothing until you say yes |
| 8 | Polish | Survive bad tool calls and long sessions, and install packages |
| 9 | Projects | Build real programs, and show you where to go next |

Every lesson gives you the whole `agent.py` for that step, in a few parts. Each part has a **Copy as command** button: paste the command into your terminal and it writes that part of the file. Part 1 creates `agent.py`, and the later parts add to it, so paste them in order. The text around each part explains what's new.

## 2. Set up the project

Open Terminal. Make a folder for the agent, go into it, and create a virtual environment. A virtual environment (`.venv`) is a private folder of Python packages for this project, so nothing you install here clashes with anything else on your Mac:

```bash
mkdir coding-agent
cd coding-agent
python3 -m venv .venv
source .venv/bin/activate
```

Your prompt now starts with `(.venv)`. Activation only lasts for this terminal window. Every time you open a new one, `cd` into `coding-agent` and run `source .venv/bin/activate` again; forgetting that is the most common reason for `ModuleNotFoundError: No module named 'openai'`.

Install the one package the agent needs:

```bash
pip install openai
```

The package is called `openai` because it speaks the chat-completions format that `llama-server` and OpenRouter both understand. It doesn't mean you need an OpenAI account. Record it in a `requirements.txt`, so you can reinstall it later with `pip install -r requirements.txt`:

```text file=requirements.txt
openai>=1.0
```

## 3. Choose a model

With no OpenRouter key, the agent talks to `llama-server` at `http://127.0.0.1:8080/v1`, the same local server the earlier lessons used. Leave it running in its own terminal.

To use a cloud model instead, set your key in this terminal, the way [Journeyman · Tutorial 5](/tutorials/openrouter/) did:

```bash
export OPENROUTER_API_KEY=sk-or-...
```

The agent then uses `qwen/qwen3.5-9b`, a cheap model that handles tools well. To try another, set `OPENROUTER_MODEL` to its slug. `unset OPENROUTER_API_KEY` takes you back to the local server.

> **Keep the key secret.** Never paste `OPENROUTER_API_KEY` into a file you might share or commit to Git. Anyone with it can spend your credit. If it leaks, delete it on the OpenRouter keys page and make a new one.

A small local model is a weak coding agent: expect it to fumble tool calls that a 9B model gets right. Everything in these lessons works with either. We tested on OpenRouter.

## 4. The first call

Create `agent.py`:

```python file=agent.py
import os

from openai import OpenAI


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

response = client.chat.completions.create(
    model=MODEL,
    messages=[
        {"role": "user", "content": "Say hello to a new programmer in one sentence."},
    ],
)

print(response.choices[0].message.content)
```

What each part does:

- **The `if API_KEY:` switch.** With `OPENROUTER_API_KEY` set, the client calls OpenRouter and `MODEL` is `qwen/qwen3.5-9b`. The two headers tell OpenRouter which app is calling; they show up on your activity page. Without a key, the client calls `llama-server` on port 8080. `llama-server` serves whatever model you started it with, so the name `local` is just a label.
- **`messages`** is a list of dictionaries. Each has a `role` (`"user"` for you, `"assistant"` for the model, `"system"` for standing instructions) and some `content`.
- **The reply** comes back as an object. The text lives at `response.choices[0].message.content`.

## 5. Run it

Check that your prompt still starts with `(.venv)`, then:

```bash
python agent.py
```

You'll see one friendly sentence. Ours was:

```text
Welcome to the team, and may your code be bug-free and your commits conflict-free!
```

That's the whole idea. You send a list of messages, and the model sends back one new message. It doesn't remember this call afterwards. The rest of these lessons are about what you put in that list, and what you do with the reply.

## 6. If something goes wrong

| You see | Cause and fix |
|---|---|
| `ModuleNotFoundError: No module named 'openai'` | The virtual environment isn't active in this terminal. Run `cd coding-agent`, then `source .venv/bin/activate`, then `pip install openai`. |
| `zsh: command not found: python` | macOS only has `python3` until you activate the venv. Activate it, or run `python3 agent.py`. |
| `pip install` worked, but the import still fails | `pip` belongs to a different Python. With the venv active, run `python -m pip install openai`. `python -m pip --version` should print a path inside `.venv`. |
| `Connection error` or `Connection refused` | `llama-server` isn't running on port 8080, and no OpenRouter key is set. Start the server, or export the key. |
| `AuthenticationError: Error code: 401` | The OpenRouter key is wrong or revoked. Export it again. |
| `NotFoundError` or "model does not exist" | The model slug is wrong. Fix `OPENROUTER_MODEL`, or unset it to use the default. |
| `RateLimitError` or HTTP 429 | The model is busy or your credit ran out. Wait a minute, or check your balance on OpenRouter. |

You can download the finished `agent.py` and every lesson's version from the [tutorial zip](/downloads/coding-agent/coding-agent-tutorial.zip), in case you want to check your work. This lesson's file is [`chapters/ch01_first_call.py`](/downloads/coding-agent/chapters/ch01_first_call.py).

Next: [Craftsman · Tutorial 2](/tutorials/coding-agent-chat-loop/) — turn the single call into a chat, and see where a model's "memory" really lives.
