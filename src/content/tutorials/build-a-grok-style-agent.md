---
title: How to build a Grok-style agent
description: Each answer is ordinary inference. Grok is the agent harness around those calls — a router, tools, memory and an interface. Build that agent harness on your laptop with llama-server and a small working agent.
pubDate: 2026-12-26
order: 1
---

*Deep dives are the big-picture companions to the tutorials: how real AI systems are put together, with just enough working code to make it concrete.*

As of 2027, **Grok** is the chat assistant on grok.com and in the Grok apps: you ask, it answers. **Grok Bot** is a separate product. A Bot keeps working on a cloud computer of its own, with a browser, files, and tools, including while you are away.

**TL;DR:** Each time Grok answers, the model is only doing inference: tokens in, tokens out. ChatGPT and Claude are the same. What you experience as the product is an agent harness running around the inference step. The agent harness picks a model, runs the tools that model asks for, adds what those tools return to the conversation, and calls inference again. We can write software with our coding agent so we can therefore write the equivalent of Grok. The tutorials already gave you two pieces, a local model server ([Apprentice Tutorial 3](/tutorials/llama-server/)) and a chatbot that remembers ([Apprentice Tutorial 4](/tutorials/chat-with-memory/)). This deep dive adds the rest, including a small working agent that runs on your laptop.

---

## The big picture

```mermaid
flowchart LR
    UI["Interface<br/>terminal, web, Slack, editor"] <--> RT["Agent harness<br/>the loop around inference"]
    RT --> RO{"Router"}
    RO -->|easy| FM["Fast model"]
    RO -->|hard| RM["Reasoning model"]
    RT <--> TL["Tools<br/>search, files, code, MCP servers"]
    RT <--> ME["Memory<br/>the conversation, long-term notes"]
```

When you ask Grok about today's news, the model is only one part of what happens. Something decides how hard the question is. Something decides to search, runs the search and feeds the results back. Something keeps track of the conversation and shows you the answer as it streams in. That something is the **agent harness**, the software wrapped around the model, and it's the part you actually build.

That is the name used across Syntax Lost. Why "harness" used to mean a test rig, and where "runtime" still shows up, is in [Harness or Runtime?](/blog/harness-or-runtime/).

## Layer 1: the model, with a router in front

Not every question needs your biggest, slowest model. A **router** looks at each request and picks: a fast, cheap model for simple questions, and a slower reasoning model for coding, math or anything that needs a multi-step plan. The router can be a small model asked "is this easy or hard?", or just a few rules.

The big apps work this way. When OpenAI launched GPT-5 in 2025, ChatGPT started sending each question to either a fast model or a slower "thinking" one. It matters for cost too: you pay per token, and big models charge far more per token.

On your laptop, `llama-server` is one model. Run a second one with a bigger model on another port, and your router is an `if` statement that picks which URL to call.

## Layer 2: tools turn a chatbot into an agent

A model can only write text. **Tools** let it act. You describe a few functions to the model, and when it needs one, it writes a request instead of an answer: the tool's name and its arguments. Your agent harness runs the function, sends the result back, and the model carries on with what it learned.

This uses the same OpenAI format the tutorials have used all along, through a `tools` field in the request, and `llama-server` supports it. Even the tiny 0.5B model, offered a weather tool and asked about the weather in Bangkok, replied with a correct request: `get_weather` with `{"city": "Bangkok"}`.

To plug in tools without writing them all yourself, there's the **Model Context Protocol (MCP)**, an open standard introduced by Anthropic in 2024 and now widely used. You write a tool server once, for a database, a file system or an API, and any MCP-compatible agent can use it. Keep the toolset small, though: every tool you add is something the model can misuse.

## Layer 3: live search, Grok's signature

What makes Grok feel current is that it decides when it needs fresh information and goes and gets it, from the web and from posts on X. Under the hood, search is just another tool: the model asks for a search, the tool returns snippets and links, those go into the conversation, and the model answers from them, with citations.

You have two ways to add it:

- **xAI's built-in tools.** Grok's API offers `web_search` and `x_search` tools that run on xAI's servers. (Older guides mention a "Live Search API"; xAI has since replaced it with these tools.)
- **A search API with your own model.** Services like Tavily, Exa and Serper return search results you can hand to any model, including the one on your laptop.

A few habits help: return the links along with the snippets so the model can cite them, filter by date or site when freshness matters, and cap how many searches one question can trigger.

## Layer 4: keep the agent harness separate from the interface

The agent harness owns everything that matters: the system prompt, the tools, the permissions, the step limits and the memory. The interface, whether it's a terminal, a web page, a Slack bot or an editor plugin, should only send what the user typed and show what comes back, ideally streamed as it's written.

Keeping them apart pays off quickly. You can add a new front end without touching the agent, and nothing typed into the interface can change the agent's rules. It's the same idea as the glossary's "same model, many front ends", one level up: same agent, many front ends. The `chatbot.py` from [Apprentice Tutorial 4](/tutorials/chat-with-memory/) mixes both jobs in one file, which is fine for learning. Splitting them is usually the first change in a real project.

## Layer 5: memory, only as much as you need

Start with **short-term memory**: the list of messages in the current conversation, exactly what [Apprentice Tutorial 4](/tutorials/chat-with-memory/) built. That's enough for most tasks, and it's cache-friendly, because new messages go on the end.

Add **long-term memory** only if your agent really needs to remember across sessions, like a user's preferences or past research. That usually means a vector database such as pgvector or Qdrant, which the agent searches like any other tool.

## The agent loop, in under 60 lines

Here's the core of every agent, Grok included, small enough to read in one sitting. It extends Tutorial 3's chatbot with two harmless tools: one gives the model live information it can't know by itself (the time), and one lets it look at your files. Save it as `agent.py` next to a `notes.txt`, and run it with `llama-server` from [Apprentice Tutorial 3](/tutorials/llama-server/) running:

```python
import json, datetime, urllib.request

URL = "http://localhost:8080/v1/chat/completions"   # the llama-server from Apprentice Tutorial 3
MAX_STEPS = 5                                       # guardrail: never loop forever

# --- the tools: ordinary Python functions ---
def get_current_time():
    return datetime.datetime.now().strftime("%A %d %B %Y, %H:%M")

def read_file(path):
    with open(path) as f:
        return f.read()[:2000]                      # guardrail: only the first 2,000 characters

TOOLS = {"get_current_time": get_current_time, "read_file": read_file}

# --- how we describe the tools to the model (OpenAI format) ---
TOOL_SPECS = [
    {"type": "function", "function": {
        "name": "get_current_time", "description": "Get the current local date and time",
        "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {
        "name": "read_file", "description": "Read a text file in the current folder",
        "parameters": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}}},
]

def ask(messages):
    body = json.dumps({"messages": messages, "tools": TOOL_SPECS, "temperature": 0}).encode()
    request = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        return json.load(response)["choices"][0]["message"]

messages = [{"role": "system", "content": "You are a helpful assistant with two tools: get_current_time tells you the time, and read_file reads a file. Always use a tool instead of saying you cannot."}]
print("Agent ready. Type quit to stop.")
while True:
    question = input("\nYou: ")
    if question.strip().lower() == "quit":
        break
    messages.append({"role": "user", "content": question})

    for step in range(MAX_STEPS):                   # the agent loop
        reply = ask(messages)
        messages.append(reply)
        calls = reply.get("tool_calls") or []
        if not calls:                               # no tool needed: this is the answer
            print("Agent:", reply["content"])
            break
        for call in calls:                          # run each tool the model asked for
            name = call["function"]["name"]
            args = json.loads(call["function"]["arguments"] or "{}")
            print(f"   (using {name} {args})")
            try:
                result = TOOLS[name](**args)
            except Exception as error:              # tell the model what went wrong
                result = f"Error: {error}"
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": str(result)})
    else:
        print(f"Agent: (stopped after {MAX_STEPS} steps)")
```

The important part is the inner `for` loop. Each time round, the model either answers, and the loop ends, or asks for tools. The agent harness runs them and adds each result to the conversation as a `tool` message, then asks the model again. Two guardrails are built in: `MAX_STEPS` stops a model that keeps calling tools forever, and errors are sent back to the model instead of crashing the agent harness.

Here's a real session on a Mac, with `notes.txt` holding a shopping list:

```
$ python agent.py
Agent ready. Type quit to stop.

You: What time is it right now?
   (using get_current_time {})
Agent: The current time is Friday, December 25, 2026, at 09:26.

You: Read notes.txt and tell me what I need to buy.
   (using read_file {'path': 'notes.txt'})
Agent: Shopping list: eggs, flour, coffee.
Call the plumber on Friday.

Please make sure to buy the following items:
- Eggs
- Flour
- Coffee
```

It isn't perfect, and the failures are instructive. With a vaguer system prompt, the model claimed it couldn't read files at all; spelling out its tools and telling it to "always use a tool instead of saying you cannot" fixed that. And when I followed up with a plain "What is a syntax error?", it got confused by all the tool talk and announced "There is a syntax error in the provided code." Tool use is hard for a model this small. In a real system, that's the router's job: send tool-heavy work to a bigger model.

## Choosing a stack

| Approach | Good for | Typical stack |
|---|---|---|
| **No code / low code** | Quick prototypes and automations | **n8n**, self-hostable, for chaining model calls, search APIs and webhooks, plus a simple front end |
| **Python frameworks** | Teams of specialist agents, like a researcher, a writer and a coder | **LangGraph** or **CrewAI** for the agent logic, **FastAPI** for the runtime, **Streamlit** for a quick interface |
| **Custom** | Fast, fully controlled agents | Your own agent harness making direct API calls to OpenAI, Anthropic or xAI, **MCP** tool servers, and a vector store like pgvector or Qdrant |

The tutorials are the custom path in miniature: direct API calls, your own loop, and nothing hidden.

## A build plan

1. **Start narrow.** Skip the do-everything assistant. Pick one job, for example: watch the news on one topic, check the facts with a web search, and write a short brief with sources.
2. **Write the system prompt like a job description.** Who the agent is, the steps it follows, how it cites sources, and when it's allowed to use each tool.
3. **Add tools one at a time**, starting with search, and test each before adding the next.
4. **Add guardrails before power.** Step limits, timeouts, and a rule that the agent asks first before anything that writes, deletes, spends money or runs code.
5. **Test with the same prompts every time.** Keep a fixed set of questions and rerun them after every change: did the router pick the right model, did it search when it should, do the citations match the sources?

## What's next

The agent above can already read a file. The next tutorial turns this loop into a **coding agent** that can also write files and run commands, with your permission at every step. Under the hood it's the same loop, just with more powerful tools.
