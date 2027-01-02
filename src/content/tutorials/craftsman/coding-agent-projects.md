---
title: 'Coding agent: put it to work, and where to take it'
description: >-
  Three small projects for the finished coding agent, prompts that play to its
  strengths, and five upgrades, from small edits and streaming to the harness
  that turns it into Claude Code.
pubDate: 2027-01-02
order: 9
---

**TL;DR:** You have the same skeleton every coding agent uses: a model, a loop, tools, and guardrails. Everything else is variations on those four things. In this lesson you give the finished agent three small projects, learn to write prompts it can succeed at, and pick from five upgrades. The lesson ends with what separates your 263-line agent from Claude Code.

You'll need the finished `agent.py` from [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/), with `.venv` active and your model ready.

---

## 1. A prompt the agent can check

A good agent prompt describes the outcome and how to check it. Remember the agent's limits: its programs get no keyboard, and `run_python` can't pass command-line arguments. So it checks its work by running scripts that print results. Ask for a `demo.py` or a test, and the agent can prove the program works before it tells you it's done.

Start the agent with `python agent.py`, and paste in one of the prompts below. Expect it to write files, ask `Run it? [y/N]`, and sometimes fail and try again. Watching it fail and recover is the fun part. Press `y` for programs you've read and are happy with.

## 2. Project 1: a command-line to-do app

```text
Write a command-line to-do app in todo.py. It should store tasks in todos.json and provide add(text), list_tasks() and done(number) functions, plus a main() that handles the commands "add", "list" and "done" from sys.argv. Then write demo.py that imports those functions, adds two tasks, marks one done, and prints the list, and run demo.py to prove it works.
```

In our run, the agent wrote `todo.py` and `demo.py`, and `demo.py` worked the first time:

```text
  Run it? [y/N] y
    exit_code: 0
    --- stdout ---
    1. [x] Buy groceries
    2. [ ] Write Python code
    Added: Walk the dog
```

Then it wanted to check the commands too, and ran `todo.py` four more times. With no way to pass `add` or `list`, every run printed the usage message, until we stopped approving runs and the step limit ended the turn. That's the missing-arguments limit in action. When you see the agent repeat itself, say `n` or press Ctrl+C, and try the real thing yourself:

```bash
cd workspace
python todo.py add "buy milk"
python todo.py list
cd ..
```

## 3. Project 2: a CSV summarizer

```text
Create a small sample sales.csv with columns date, product, quantity and price (at least 10 rows, a few products). Then write summarize.py that reads sales.csv using only the standard library and prints the total revenue, the best-selling product by quantity, and the average order value. Run it and show me the output.
```

The agent writes `sales.csv` with `write_file`, because it has no other way to make data, then writes and runs `summarize.py`. If it reaches for pandas anyway, it asks to install it. That's a good moment to say `n` and watch it switch to the `csv` module.

## 4. Project 3: a small game

```text
Write a number-guessing game in guess.py. Put the game logic in a function play(get_guess, secret) that returns the number of attempts, and a main() that calls it using input() and a random secret between 1 and 100. Then write test_guess.py that plays the game automatically with a scripted list of guesses and asserts the attempt count, and run test_guess.py.
```

The agent can't play an interactive game, because its programs get no keyboard. So the prompt asks for a design it can test: the logic in a function, and an automatic test it can run. When it's done, play it yourself:

```bash
cd workspace
python guess.py
cd ..
```

Tips for better results:

- **Ask for a way to check the result.** "Then run it and show me the output" makes an agent much more reliable.
- **Keep requests small, then build on them.** "Now add a `--sort` option" works well, because the agent can read what it wrote.
- **Start over when it goes in circles.** Press Ctrl+C, start a fresh session, and say it differently.
- **Try a stronger model for harder tasks.** Set `OPENROUTER_MODEL` to a bigger slug, or serve a larger model with `llama-server`. Small models can fail several times in a row.

## 5. Five upgrades

These snippets were tested by patching them into `agent.py` and running them against the fake server from the test suite. Each still deserves some experimenting on your side.

**A `search_replace` tool for small edits.** To change one line, the agent has to rewrite the whole file with `write_file`, which is slow and risky for big files. A search-and-replace tool changes one piece of text. Requiring the old text to match exactly once prevents the classic mistake of editing the wrong spot:

```python
# Add this function next to read_file() in agent.py ...
def search_replace(path, old, new):
    full_path = existing_file(path)
    text = full_path.read_text(encoding="utf-8")
    count = text.count(old)
    if count != 1:
        raise ValueError(f"'old' must match exactly once, but it matched {count} times")
    full_path.write_text(text.replace(old, new), encoding="utf-8")
    return f"Edited {path}"


# ... then register it in TOOLS and TOOL_FUNCTIONS:
#
#     tool_spec(
#         "search_replace",
#         "Replace one exact piece of text in a file. 'old' must appear exactly once.",
#         path="Relative file path.",
#         old="The exact text to replace.",
#         new="The replacement text.",
#     ),
#
#     "search_replace": search_replace,
```

**Tests as the signal.** You don't need a new tool, just a test runner the agent can start with `run_python`. Let it install pytest with `install_package`, then ask: "Write the function in calc.py and a pytest file for it, then write run_tests.py containing `import pytest` and `raise SystemExit(pytest.main(["-q", "-p", "no:cacheprovider"]))`, and run it until everything passes." The model then gets a precise pass or fail after every change, which makes the write-run-fix loop far more reliable.

**Plan, then act.** For bigger tasks, have the model announce a plan and wait for your go-ahead before it writes code. Add one sentence to the end of `SYSTEM_PROMPT`: `"Before you write any code, reply with a short numbered plan and wait for the user to say go."` It costs nothing else, because a reply without tool calls already ends the turn and hands control back to you.

**Streaming replies.** Instead of waiting for the whole answer, print words as they arrive. With `stream=True` the API sends small chunks. Text arrives as `delta.content`. Tool calls arrive in fragments, an id and a name first, then the JSON arguments in pieces, which you stitch together by their index. This replaces `run_agent`:

```python
# Add stream_reply() to agent.py, and replace run_agent() with the version below.
def stream_reply(messages):
    """Ask the model for its next message, printing text as it arrives."""
    stream = client.chat.completions.create(
        model=MODEL, messages=messages, tools=TOOLS, stream=True
    )
    text, calls = "", {}
    for chunk in stream:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta
        if delta.content:
            text += delta.content
            print(delta.content, end="", flush=True)
        for piece in delta.tool_calls or []:  # tool calls arrive in fragments
            call = calls.setdefault(
                piece.index,
                {"id": "", "type": "function", "function": {"name": "", "arguments": ""}},
            )
            call["id"] = piece.id or call["id"]
            call["function"]["name"] += piece.function.name or ""
            call["function"]["arguments"] += piece.function.arguments or ""
    message = {"role": "assistant", "content": text or None}
    if calls:
        message["tool_calls"] = [calls[i] for i in sorted(calls)]
    return message


def run_agent(messages):
    """Same loop as before, but the answer is printed while it streams in."""
    for _ in range(MAX_STEPS):
        messages[:] = trim_history(messages)
        msg = stream_reply(messages)
        messages.append(msg)
        if not msg.get("tool_calls"):
            return
        for call in msg["tool_calls"]:
            result = run_tool(call["function"]["name"], call["function"]["arguments"])
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    print(f"(Stopped after {MAX_STEPS} steps without a final answer.)")


# In main(), replace the line that prints run_agent(messages) with:
#
#         print("\nagent> ", end="")
#         run_agent(messages)
#         print("\n")
```

**Another local server.** The client already switches between `llama-server` and OpenRouter. To use a different OpenAI-compatible server on your Mac, such as Ollama, leave `OPENROUTER_API_KEY` unset and point `OPENAI_BASE_URL` at it:

```bash
unset OPENROUTER_API_KEY
export OPENAI_BASE_URL="http://localhost:11434/v1"
export OPENAI_MODEL="llama3.1"
python agent.py
```

The model has to support tool calling, and smaller local models are noticeably worse at it. Expect more broken arguments, which is a good test of the error handling from Lesson 8.

More ideas, if you want to keep going:

- Let `run_python` take command-line arguments, or add a general `run_command` tool, with the y/N prompt.
- Save conversations as JSON, and load them again later.
- Show a diff and ask before overwriting an existing file.
- Read `response.usage` after each call to show what a session costs.
- Add a web-search or fetch tool. Anything that reads outside text also opens the door to prompt injection, so keep the y/N prompt.

## 6. From this agent to Claude Code

Architecturally, this 263-line chat, tools, and loop is the same core engine behind tools like Claude Code and Cursor. What separates it from a production coding agent is the **harness** built around that loop:

- **A real toolbelt.** Swap `run_python` for a general shell tool, for git, tests, builds, and linters. Add fast search across big repositories, read files by line range, and make `search_replace` the default way to edit instead of rewriting whole files.
- **Context management and prompt caching.** Cut huge command output down, cache the start of the prompt so repeated turns stay fast and cheap, and compact older history before the context window fills up.
- **Project instructions and session memory.** Load a repository's rules (`AGENTS.md` or `CLAUDE.md`) automatically, pull in skills when a task needs them, and save and resume sessions on disk. [Master · Tutorial 2](/tutorials/agent-skills/) adds skills in the Agent Skills format.
- **Tiered permissions and undo.** Turn `[y/N]` into allow and deny rules: approve reads automatically, ask on destructive shell commands. Run the agent in a sandbox, and keep git checkpoints so a bad turn is easy to roll back.
- **Subagents and parallel work.** Run read and search calls in parallel, track a plan across a multi-file change, and hand noisy exploration to subagents with their own context window.
- **MCP and external tools.** Plug in the MCP client from [Journeyman · Tutorial 4](/tutorials/plug-into-external-mcp-servers/), so the agent can pull in live docs, issues, or pull requests next to the local code.
- **Terminal polish.** Stream replies, show colored diffs before applying edits, and let you interrupt or steer a run without killing the session.

The rest of the Craftsman, Master, and Industrial Revolution lessons on this site pick up those harness pieces one at a time. [The Bazaar · Tutorial 9](/tutorials/evolve-your-agent-into-pi/) maps every piece of your `agent.py` onto Pi, an open-source harness, if you want to see the whole thing at once.

Next: [Master · Tutorial 2](/tutorials/agent-skills/) — teach this agent skills, in the open Agent Skills format.
