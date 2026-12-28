---
title: Build a ChatGPT-style assistant
description: Turn the Apprentice chatbot into a ChatGPT-style assistant — a clear system prompt, conversation history, and streaming replies on local llama-server.
pubDate: 2026-12-27
order: 1
---

**TL;DR:** [Apprentice Tutorial 7](/tutorials/chat-with-memory/) gave you a chatbot that remembers. This lesson turns that into a **ChatGPT-style assistant**: you control the system prompt, the conversation history stays in your program, and replies **stream** token by token instead of arriving all at once. Same local `llama-server`, same laptop, still free. Later Journeyman tutorials add tools and MCP to this same project.

You'll need `llama-server` from [Apprentice Tutorial 6](/tutorials/llama-server/) running on port 8080:

```bash
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

---

## 1. What "ChatGPT-style" means here

ChatGPT is a product. Under the hood, every reply is still ordinary inference: tokens in, tokens out. What feels like the product is the **agent harness** around that call — the software that holds the system prompt, keeps the conversation, streams the answer, and (later) runs tools. Syntax Lost uses that name on purpose; see [Harness or Runtime?](/articles/harness-or-runtime/) if you want the vocabulary.

In this tutorial the harness is still one Python file. We are not building a website. We are building the same *shape* as ChatGPT's chat surface:

1. A **system prompt** that sets the assistant's job.
2. A **message list** that grows with every turn (history).
3. **Streaming** so you see words as they arrive.

Tools come in [Journeyman · Tutorial 2](/tutorials/give-it-tools/).

## 2. Start from the Apprentice chatbot

[Apprentice Tutorial 7](/tutorials/chat-with-memory/) saved `chatbot.py`. Copy it to `assistant.py` in your `qwen-tutorial` folder (or rename it). We will change three things: how we set the system prompt, how we call the API with `stream: true`, and how we print tokens as they arrive.

## 3. Streaming replies

OpenAI-compatible servers (including `llama-server`) can send the answer as a stream of small JSON chunks instead of one big response. Each chunk looks like a tiny piece of the assistant message. Your code prints each piece, and stitches them into the final string for history.

Save this as `assistant.py`:

```python
import json, sys, urllib.request

URL = "http://localhost:8080/v1/chat/completions"   # llama-server from Apprentice Tutorial 6
SYSTEM = "You are a helpful ChatGPT-style assistant. Keep answers clear and concise."
messages = [{"role": "system", "content": SYSTEM}]

def stream_reply(messages):
    """Call the chat API with stream=true and yield content pieces as they arrive."""
    body = json.dumps({
        "messages": messages,
        "stream": True,
        "temperature": 0.7,
    }).encode()
    request = urllib.request.Request(
        URL, data=body, headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(request) as response:
        for raw in response:                                      # one SSE-ish line at a time
            line = raw.decode().strip()
            if not line or not line.startswith("data:"):
                continue
            payload = line[len("data:"):].strip()
            if payload == "[DONE]":
                break
            chunk = json.loads(payload)
            delta = chunk["choices"][0].get("delta") or {}
            piece = delta.get("content") or ""
            if piece:
                yield piece

print("ChatGPT-style assistant. Type quit to stop.")
print(f"(system: {SYSTEM})")
while True:
    question = input("\nYou: ")
    if question.strip().lower() == "quit":
        break
    messages.append({"role": "user", "content": question})

    print("Assistant: ", end="", flush=True)
    parts = []
    for piece in stream_reply(messages):
        print(piece, end="", flush=True)                          # stream to the terminal
        parts.append(piece)
    print()
    answer = "".join(parts)
    messages.append({"role": "assistant", "content": answer})     # store full reply in history
```

Run it while `llama-server` is up:

```bash
python assistant.py
```

```
ChatGPT-style assistant. Type quit to stop.
(system: You are a helpful ChatGPT-style assistant. Keep answers clear and concise.)

You: In one sentence, what is a syntax error?
Assistant: A syntax error is a mistake in the structure of code that prevents the language from parsing it.
```

On a fast machine you may barely notice the stream. On a slower one, or with a bigger model, the words appear one after another — the same feeling as ChatGPT's typing effect.

## 4. Change the system prompt

The system message is not magic. It is the first item in `messages`, and the model treats it as standing instructions. Change `SYSTEM` and restart:

```python
SYSTEM = (
    "You are a patient tutor for beginners. Explain with short examples. "
    "If the user seems confused, ask one clarifying question."
)
```

Ask the same question again and the tone shifts. That is the whole point of a ChatGPT-style product surface: the *model* is reusable; the *system prompt* is product policy.

> **Side note:** Real ChatGPT also injects hidden instructions, tools, and retrieval. You are building the honest core: one system string you can read, plus the history you keep.

## 5. Where the history lives (still)

Nothing about streaming changes the memory lesson from [Apprentice Tutorial 7](/tutorials/chat-with-memory/). The model still starts cold on every request. Your `messages` list is the memory. After two turns it looks like:

```
system → user → assistant → user → (streaming assistant…)
```

Watch the list grow if you print `len(messages)` after each turn. Long chats get slower and eventually hit the context window from [Apprentice Tutorial 1](/tutorials/download-a-model/).

## 6. A tiny UI polish

ChatGPT separates "you" and "assistant" clearly. The terminal version already does that with prompts. Two small habits help:

- Keep `flush=True` when streaming so each token shows immediately.
- Store only the **finished** assistant string in history, never partial chunks mid-flight.

You now have the same three pieces every big chat product starts with: system prompt, history, streaming. The next tutorial hangs **tools** on this loop so the assistant can act, not only talk.

Next: [Journeyman · Tutorial 2](/tutorials/give-it-tools/) — function calling, a tool loop, and a few safe tools in the same `assistant.py` project.
