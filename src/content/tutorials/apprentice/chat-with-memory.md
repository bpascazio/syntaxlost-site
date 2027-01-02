---
title: Build a chatbot that remembers
description: Build a command-line chatbot that talks to local llama-server and remembers the conversation — and see where that memory really lives.
pubDate: 2026-12-25
order: 7
---

**TL;DR:** We'll build a chatbot for the command line, a tiny version of ChatGPT, the app that made LLMs a household name. It's one short Python file that talks to the local `llama-server` from [Tutorial 6](/tutorials/llama-server/), and it remembers the conversation. Along the way you'll see where that memory really lives. Same model, same laptop, still free.

You'll need `llama-server` from [Tutorial 6](/tutorials/llama-server/) running on port 8080. If it isn't running, start it in a terminal and leave it open:

```bash
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

---

## 1. Where a chatbot's memory lives

Chatbots seem to remember what you said earlier. The model doesn't: as [Tutorial 3](/tutorials/open-the-weights/) showed, it starts from scratch on every request. The memory lives in the chat program. It keeps a list of every message so far and sends the whole list each time, the same `messages` you saw in [Tutorial 5](/tutorials/python-api/), section 2.

## 2. The chatbot

Paste this to create `chatbot.py` in your `syntax-lost` folder, then run it with `python chatbot.py` in a second terminal while `llama-server` keeps running in the first. The file name sits above the code next to a **Copy as command** button: click it, paste into this terminal, and press Enter, and the file appears. Typing the code yourself works just as well, and it's the surest way to learn each line.

```python file=chatbot.py
import json, sys, urllib.request

URL = "http://localhost:8080/v1/chat/completions"   # the llama-server from Tutorial 6
VERBOSE = "--verbose" in sys.argv                   # run with --verbose to see what gets sent
messages = [{"role": "system", "content": "You are a friendly assistant. Keep answers short."}]

print("Chat with the model. Type quit to stop.")
while True:
    question = input("\nYou: ")
    if question.strip().lower() == "quit":
        break
    messages.append({"role": "user", "content": question})        # add your message to the history

    body = json.dumps({"messages": messages}, indent=2)           # the whole conversation, as JSON
    if VERBOSE:
        print("Sending:", body)                                   # show exactly what goes to the server
    request = urllib.request.Request(URL, data=body.encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        data = json.load(response)

    answer = data["choices"][0]["message"]["content"]
    messages.append({"role": "assistant", "content": answer})     # add the reply to the history too
    print("Bot:", answer)
    print(f"     ({data['usage']['prompt_tokens']} tokens sent this turn)")
```

Here's a conversation with it. Your bot's wording will differ:

```bash
python chatbot.py
```

```
Chat with the model. Type quit to stop.

You: Hi! My name is Bob and I learned to code in BASIC.
Bot: Hello Bob! Nice to meet you. Coding in BASIC is great experience. Have fun!
     (37 tokens sent this turn)

You: What's my name, and what language did I start with?
Bot: Your name is Bob and you started with BASIC.
     (78 tokens sent this turn)

You: quit
```

## 3. What just happened

To see it for yourself, run the bot with `python chatbot.py --verbose`. Before each request, it prints the exact body it sends to the server. Here's the second turn of a verbose run:

```
You: What's my name, and what language did I start with?
Sending: {
  "messages": [
    {
      "role": "system",
      "content": "You are a friendly assistant. Keep answers short."
    },
    {
      "role": "user",
      "content": "Hi! My name is Bob and I learned to code in BASIC."
    },
    {
      "role": "assistant",
      "content": "Hello Bob! That's great to hear you're learning to code in BASIC. It's an excellent language for beginners like you. What kind of help do you need with your code?"
    },
    {
      "role": "user",
      "content": "What's my name, and what language did I start with?"
    }
  ]
}
Bot: Your name is Bob and you started learning to code in BASIC.
     (97 tokens sent this turn)
```

It remembered, because the second request carried the first exchange with it. Watch the token count: every turn sends the whole conversation again, so it keeps growing. That's why long chats get slower, and why they eventually hit the 32,768-token context window from Tutorial 1. Big chatbots deal with this by trimming or summarizing old messages.

And because `llama-server` speaks the OpenAI format, you could point this same file at OpenAI's real API with just a few small changes.

Next: [Journeyman · Tutorial 1](/tutorials/build-a-chatgpt-style-assistant/) turns this chatbot into a ChatGPT-style assistant — streaming replies and a clearer system prompt on the same local server.
