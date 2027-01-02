---
title: Connect to a cloud model gateway (OpenRouter)
description: Call free, cheap, and frontier models through OpenRouter with one API key, then give your assistant a switch — local llama-server by default, a cloud model when the key is set, with tools and MCP working the same either way.
pubDate: 2026-12-28
order: 5
---

**TL;DR:** So far, every lesson has talked to [`llama-server`](/tutorials/llama-server/) on your own laptop, at `http://localhost:8080/v1/chat/completions`. [OpenRouter](https://openrouter.ai/) speaks the same language. Change the address, add an API key, pick a model name, and the same [Python]{tool:python} assistant, tools and MCP included, can talk to dozens of cloud models. Same loop. Different brain.

You'll need the `assistant.py` you built on the Journeyman path ([Journeyman · Tutorial 2](/tutorials/give-it-tools/) or later, so it has tools) and a free [OpenRouter](https://openrouter.ai/) account. Keep `llama-server` around too. You'll switch back and forth.

---

## 1. Why use a model gateway

The small local Qwen is a great teacher. You can open its weights, watch every token, and it costs nothing. It also has limits. Long conversations get slow, tool calls go wrong more often, and a question a big cloud model answers in one try can take a small model several.

You could sign up with OpenAI, Anthropic, Google, DeepSeek, and Alibaba one by one, learn five SDKs, and pay five bills. A **model gateway** gives you a single door instead: one address, one API key, one list of models, the cost of every request, and an automatic fallback when a provider is down.

OpenRouter is that gateway for this lesson. It uses the same chat-completions format as `llama-server`, so your assistant barely changes.

## 2. Get a key and keep it safe

1. Create an account at [openrouter.ai](https://openrouter.ai/).
2. Open **Keys**, create a key, and copy it. You only see it once.
3. Set a **low credit limit** before you experiment. A few dollars is plenty for this tutorial.
4. Put the key in your [terminal]{tool:terminal} session, with your real key in place of `sk-or-...`. Keep it out of `assistant.py` and out of git.

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

Check that the terminal can see it. This prints only the first few characters:

```bash
python -c 'import os; k=os.environ["OPENROUTER_API_KEY"]; print(k[:8] + "...")'
```

> **Side note: spend caps.** OpenRouter can cap what a key or a whole account spends. Set a cap before you leave anything running. A tool loop stuck on an expensive model is how a tutorial turns into a surprise bill.

## 3. Your first cloud call

The request looks just like the ones you sent to `llama-server`. The path is `/api/v1/chat/completions`, and the key goes in an `Authorization: Bearer …` header. Two more headers, `HTTP-Referer` and `X-OpenRouter-Title`, are optional (older docs call the second one `X-Title`). They tell OpenRouter which app is calling, and we send them so the request looks like it comes from a real app.

Save this as `openrouter_ping.py` in your `syntax-lost` folder:

```python
import json, os, urllib.error, urllib.request

API_KEY = os.environ["OPENROUTER_API_KEY"]
URL = "https://openrouter.ai/api/v1/chat/completions"

def chat(model, prompt):
    body = json.dumps({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0,
    }).encode()
    request = urllib.request.Request(
        URL,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {API_KEY}",
            "HTTP-Referer": "https://syntaxlost.com",
            "X-OpenRouter-Title": "Syntax Lost OpenRouter tutorial",
        },
    )
    with urllib.request.urlopen(request) as response:
        return json.load(response)

prompt = "In one short sentence, what is a syntax error?"
for model in (
    "google/gemma-4-31b-it:free",   # free tier — verified Dec 2026
    "qwen/qwen3.5-9b",             # cheap open Qwen — ~$0.09 / $0.13 per M tokens
):
    print(f"\n=== {model} ===")
    try:
        data = chat(model, prompt)
    except urllib.error.HTTPError as error:
        print(f"HTTP {error.code}. A 429 means this model is rate-limited. The next model still runs.")
        continue
    text = data["choices"][0]["message"]["content"]
    usage = data.get("usage") or {}
    print(text.strip())
    print("usage:", json.dumps(usage, indent=2))
```

Run it:

```bash
python openrouter_ping.py
```

You should see two short answers, each followed by a `usage` block with token counts. OpenRouter often puts the cost in there too. Look at what changed between the two calls: **only the `model` string**. Same address, same key, same prompt.

`google/gemma-4-31b-it:free` shares a free pool with everyone else. When that pool is busy, OpenRouter answers `HTTP Error 429: Too Many Requests`. The script prints that and moves on to `qwen/qwen3.5-9b`. Wait a minute and run it again if you want the free answer. If Qwen gets a 429 as well, the limit is on your key rather than on one model.

Prefer `curl`? Here is the same call:

```bash
curl https://openrouter.ai/api/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \
  -H "HTTP-Referer: https://syntaxlost.com" \
  -H "X-OpenRouter-Title: Syntax Lost OpenRouter tutorial" \
  -d '{
    "model": "qwen/qwen3.5-9b",
    "messages": [{"role": "user", "content": "In one short sentence, what is a syntax error?"}],
    "temperature": 0
  }'
```

### Models we tested for this lesson

We checked these model names live against `https://openrouter.ai/api/v1/models` in December 2026. Prices change, so treat the numbers as a snapshot.

| Model name | What it's for here | Rough price (prompt / completion) |
|---|---|---|
| `google/gemma-4-31b-it:free` | Free | $0 / $0 |
| `qwen/qwen3.5-9b` | Cheap open Qwen | ~$0.085 / $0.125 per 1M tokens |
| `openai/gpt-4.1-mini` | Small and strong | ~$0.40 / $1.60 per 1M tokens |
| `anthropic/claude-sonnet-5.6` | Top tier | ~$2 / $10 per 1M tokens |

You can browse the whole catalog at [openrouter.ai/models](https://openrouter.ai/models). When a `:free` model is busy, `qwen/qwen3.5-9b` makes a cheap stand-in.

> **Side note: see what everyone else is using.** OpenRouter's [rankings](https://openrouter.ai/rankings) page is a great place to pick a cloud model. It shows which models people use most this week, the leaders for jobs like programming, writing, and data work, benchmark scores, and the fastest providers. New models show up there quickly, so it's an easy way to follow what other developers are discovering. Usage tells you what's popular, and your own prompts tell you what works for you. Pick two or three that look good and run them through `openrouter_ping.py`.

## 4. Let `assistant.py` switch between local and cloud

Open your `assistant.py` from [Journeyman · Tutorial 4](/tutorials/plug-into-external-mcp-servers/). Right now it always talks to your laptop:

```python
URL = "http://localhost:8080/v1/chat/completions"
```

We'll add a small switch. When `OPENROUTER_API_KEY` is set, the assistant calls OpenRouter and names a model. When it isn't, the assistant keeps calling `llama-server`.

Near the top of `assistant.py`:

```python
import os
# ... keep your other imports ...

API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
if API_KEY:
    URL = "https://openrouter.ai/api/v1/chat/completions"
    MODEL = os.environ.get("OPENROUTER_MODEL", "qwen/qwen3.5-9b")
else:
    URL = "http://localhost:8080/v1/chat/completions"  # llama-server from Apprentice Tutorial 6
    MODEL = None
```

Next, update `ask`. In Tutorials 3 and 4 the tool list is passed in, so `ask` takes `(messages, tools)` and sends that list along. Still on Tutorial 2? Keep your `ask(messages)` and `TOOL_SPECS` together as they are. Mixing the two styles raises a `TypeError` on the first question and drops the MCP session.

```python
def ask(messages, tools):
    body = {
        "messages": messages,
        "tools": tools,
        "temperature": 0,
    }
    if MODEL:
        body["model"] = MODEL
    headers = {"Content-Type": "application/json"}
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
        headers["HTTP-Referer"] = "https://syntaxlost.com"
        headers["X-OpenRouter-Title"] = "Syntax Lost assistant"
    request = urllib.request.Request(
        URL, data=json.dumps(body).encode(), headers=headers
    )
    with urllib.request.urlopen(request) as response:
        return json.load(response)["choices"][0]["message"]
```

Then have the assistant say which brain is answering when it starts:

```python
where = f"OpenRouter · {MODEL}" if API_KEY else "local llama-server"
print(f"Assistant with tools ({where}). Type quit to stop.")
```

### Same question, two brains

Leave `llama-server` running the small Qwen on port 8080. In one terminal, clear the OpenRouter key and start the assistant:

```bash
unset OPENROUTER_API_KEY
python assistant.py
```

```
You: What is 19 * 24?
   (using calculate {'expression': '19 * 24'})
Assistant: 19 times 24 is 456.
```

In a second terminal, set the key and choose a cloud model. `openai/gpt-4.1-mini` works well here too.

```bash
export OPENROUTER_API_KEY="sk-or-..."
export OPENROUTER_MODEL="anthropic/claude-sonnet-5.6"
python assistant.py
```

Ask the same math question, then try one that needs the web:

```
You: Fetch https://example.com and tell me the page title.
   (using fetch_url {'url': 'https://example.com'})
Assistant: The page title is Example Domain.
```

The tool loop is exactly the same. Your MCP servers from [Journeyman · Tutorials 3–4](/tutorials/build-an-mcp-server/) keep working too, because they run next to *your* assistant on your own machine. The only thing that moved is where `ask` sends the chat request.

> **Side note: which model for tools?** Small local models skip tools more often. Cloud models usually follow them better, and that's a big reason to keep this switch. If a model keeps ignoring your tools, set `OPENROUTER_MODEL=openai/gpt-4.1-mini` and try again.

## 5. Fallbacks, routing, and privacy

Once you're in the cloud, OpenRouter gives you a few extra controls.

**Fallbacks.** Send a `models` list instead of a single `model`, with your favorite first. If the first model's providers are down, OpenRouter tries the next one. In a chat request it looks like this:

```python
body = {
    "models": [
        "anthropic/claude-sonnet-5.6",
        "openai/gpt-4.1-mini",
        "qwen/qwen3.5-9b",
    ],
    "messages": messages,
    "temperature": 0,
}
```

You pay for whichever model answered. More in [Model Fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks).

**`:floor` and `:nitro`.** Add one to the end of any model name. `:floor` goes for the cheapest providers, and `:nitro` goes for the fastest. For example: `qwen/qwen3.5-9b:floor`. They are shortcuts on a name rather than models of their own, so the catalog lists the plain name. More in [Provider Routing](https://openrouter.ai/docs/guides/routing/provider-selection).

**Budget.** Keep your credit limit low while you learn. Per-key limits live in the OpenRouter dashboard, well away from your code.

**Privacy and ZDR.** On your laptop, prompts stay on your laptop. Through OpenRouter, they go to a model provider. OpenRouter's [Zero Data Retention](https://openrouter.ai/docs/guides/features/zdr) settings let you send requests only to providers that agree to keep no copy of your prompts. You can turn it on as an account setting, as a guardrail, or with `"provider": {"zdr": true}` on a single request. Read that page before you send private code. ZDR is a retention policy with a few documented exceptions, and it's the main lever you have once you leave localhost.

## 6. What you just did

You already had an OpenAI-compatible client. A gateway turns it into a menu of brains:

1. One address and one key instead of five vendor SDKs.
2. Choosing a model is just a string: `google/gemma-4-31b-it:free`, `qwen/qwen3.5-9b`, `anthropic/claude-sonnet-5.6`, and many more.
3. `assistant.py` uses `llama-server` by default and switches to OpenRouter when `OPENROUTER_API_KEY` is set.
4. Tools and MCP stay on your machine. Only the chat request travels.
5. Fallbacks, `:floor` and `:nitro`, spend caps, and ZDR keep cloud use predictable.

The same switch works in the [Craftsman · Tutorial 1](/tutorials/coding-agent/) coding agent: change the address, the key, and the model, and the agent loop stays the same. [The Bazaar · Tutorial 6](/tutorials/evolve-your-agent-into-pi/) then evolves that agent into Pi, and [The Bazaar · Tutorial 5](/tutorials/agent-skills/) teaches it skills.

Next: [Craftsman · Tutorial 1](/tutorials/coding-agent/) — build a Python coding agent on the same client. After that, [The Bazaar · Tutorial 1](/tutorials/build-a-chatgpt-style-web-app/) turns this assistant into a web chat app, [The Bazaar · Tutorial 5](/tutorials/agent-skills/) adds skills, and [The Bazaar · Tutorial 6](/tutorials/evolve-your-agent-into-pi/) evolves it into Pi, while [Master · Tutorial 2](/tutorials/test-prompts-with-promptfoo/) puts local and cloud models side by side in one pass/fail grid.
