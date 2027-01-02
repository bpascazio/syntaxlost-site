---
title: 'Coding agent: a chat loop, and where the memory lives'
description: >-
  Turn the coding agent's single call into a terminal chat with a system prompt, and
  see that a model's memory is nothing but a Python list you resend every turn.
pubDate: 2027-01-02
order: 2
---

**TL;DR:** The model has no memory. The only reason it seems to remember your conversation is that you resend the whole history on every turn. In this lesson `agent.py` becomes an interactive chat in your terminal: it keeps a `messages` list, adds every question and every reply to it, and starts the list with a **system prompt** that makes the model a Python coding assistant.

You'll need the `coding-agent` folder from [Craftsman · Tutorial 1](/tutorials/coding-agent/). Open Terminal, `cd coding-agent`, run `source .venv/bin/activate`, and either leave `llama-server` running on port 8080 or export your `OPENROUTER_API_KEY`.

---

## 1. The new agent.py

Replace `agent.py` with this version, in two parts. Part 1 is the file from Lesson 1 with one new line, `SYSTEM_PROMPT`, and without the single call at the bottom:

```python file=agent.py
import os

from openai import OpenAI

SYSTEM_PROMPT = "You are a coding assistant that writes Python programs."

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

A **system prompt** is a message with `role: "system"`. It sets the model's job for the whole conversation. Ours is one sentence, and it grows in later lessons as the agent learns new tricks.

Part 2 is the chat loop:

```python file=agent.py append
def main():
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    print("Chat with your assistant. Type 'exit' to quit.\n")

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
        response = client.chat.completions.create(model=MODEL, messages=messages)
        reply = response.choices[0].message.content
        messages.append({"role": "assistant", "content": reply})
        print(f"\nagent> {reply}\n")


if __name__ == "__main__":
    main()
```

Three things to notice:

- **The list starts with the system message.** Each question and each reply is appended after it, and the model sees the entire list on every call.
- **`input()` pauses for you to type.** The loop stops on `exit` or `quit`, or when you press Ctrl+D or Ctrl+C, and skips empty lines.
- **`if __name__ == "__main__":`** means `main()` only runs when you run the file directly, not when another file imports it. That matters in [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/), where a test imports `agent.py` without starting the chat.

## 2. Chat with it

```bash
python agent.py
```

Ask for a function, then ask for a change that only makes sense if the model remembers the first answer. Here's our session, with the model's long answers cut down:

```text
Chat with your assistant. Type 'exit' to quit.

you> Write a function that adds two numbers.

agent> Here is a simple Python function that adds two numbers:

def add_numbers(a, b):
    """Adds two numbers and returns the result."""
    return a + b

you> Now make it work for a list of numbers.

agent> Here is the updated function that works for both two individual numbers and a list of numbers:

def add_numbers(*args):
    ...

you> exit
```

"Make it work for a list" names no function. The model knew which one you meant only because the first exchange was sent along with the second question.

## 3. Prove it: break the memory

Put a `#` in front of the line that appends the reply, so it reads `# messages.append({"role": "assistant", "content": reply})`, and chat again. Ask the same two questions. This time the model has no idea what "it" is, because the list it receives no longer contains its own answer. Remove the `#` when you're done.

That's all chatbot memory is: a Python list. It also explains a cost. Because the whole history is resent every turn, long chats get slower and more expensive, and eventually hit the model's context limit. [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/) trims old messages to deal with that.

Right now the assistant can only talk about code. You still have to copy its answer into a file and run it yourself. Check your file against [`chapters/ch02_chat_loop.py`](/downloads/coding-agent/chapters/ch02_chat_loop.py) if anything misbehaves.

Next: [Craftsman · Tutorial 3](/tutorials/coding-agent-write-file/) — give the model its first tool, so it can save the programs it writes.
