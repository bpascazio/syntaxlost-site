---
title: Connect to a cloud model gateway (OpenRouter)
description: Swap base_url, api_key, and model to call frontier and open models through OpenRouter with one API key — compare quality, speed, and cost, and plug different cloud models into your coding agent.
pubDate: 2026-12-28
order: 5
---

**TL;DR:** Everything in Apprentice and Journeyman ran against `http://localhost:8080/v1/chat/completions` ([`llama-server`](/tutorials/llama-server/)). That OpenAI-compatible contract is the point of this lesson. Swap the base URL, add a Bearer API key, pick a model slug — and the same [Python]{tool:python} assistant (including tool calls and MCP) can talk to dozens of cloud models through [OpenRouter](https://openrouter.ai/). Same loop. Different brain.

You'll need the `assistant.py` from the Journeyman path — ideally [Journeyman · Tutorial 2](/tutorials/give-it-tools/) or later, with tools — and a free [OpenRouter](https://openrouter.ai/) account. Keep local `llama-server` around so you can flip back.

---

## 1. Why a model gateway (and why now)

The small local Qwen is honest teaching gear: you can open the weights, watch tokens, and pay nothing. It also hits limits. Long contexts get expensive in time. Multi-tool calls get flaky. Reasoning that a frontier model handles in one pass can take several retries on a 0.5B.

You could open accounts at OpenAI, Anthropic, Google, DeepSeek, and Alibaba, learn five SDKs, and juggle five bills. Or you use a **model gateway**: one OpenAI-compatible `/v1/chat/completions` endpoint, one API key, a catalog of model slugs, per-request cost in the response, and automatic fallbacks when a provider is down.

[OpenRouter](https://openrouter.ai/) is that gateway for this lesson. It speaks the same chat-completions shape as `llama-server`. Your harness barely changes.

## 2. Set up an OpenRouter key safely

1. Create an account at [openrouter.ai](https://openrouter.ai/).
2. Open **Keys**, create a key, and copy it once.
3. Set a **low credit limit** in the account spend controls before you experiment — a few dollars is plenty for this tutorial.
4. Export the key in your [terminal]{tool:terminal}. Do not paste it into `assistant.py`, and do not commit it:

```bash
export OPENROUTER_API_KEY="sk-or-..."   # your real key; keep it out of git
```

Check that the shell sees it (this prints only the first characters):

```bash
python -c 'import os; k=os.environ["OPENROUTER_API_KEY"]; print(k[:8] + "...")'
```

> **Side note: spend caps.** OpenRouter can cap how much a key or account spends. Set that before you leave a loop running. A stuck tool loop against a frontier model is how tutorials turn into surprise bills.

## 3. First call with plain Python

Hit the same path shape you already know: `/api/v1/chat/completions`. OpenRouter wants `Authorization: Bearer …`. Optional `HTTP-Referer` and `X-OpenRouter-Title` (older docs also accept `X-Title`) identify your app on their site. They are optional for a personal script; we send them so the request looks like a real app.

Save this as `openrouter_ping.py` in your `qwen-tutorial` folder:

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

You should see two answers and a `usage` object with prompt/completion token counts. OpenRouter often also returns a cost field on `usage` (or you can look the generation up later). The important part: **only the `model` string changed**. Same URL, same key, same prompt.

`google/gemma-4-31b-it:free` shares a free pool. When that pool is busy, OpenRouter answers `HTTP Error 429: Too Many Requests` and the script prints that line, then still calls `qwen/qwen3.5-9b`. Wait a minute and run it again if you want the free model. If the Qwen line is also 429, the limit is on the key, not that one model.

Same call with `curl`, if you prefer:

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

### Models we verified for this lesson

These slugs were checked live against `https://openrouter.ai/api/v1/models` (December 2026). Prices move; treat the numbers as a snapshot.

| Slug | Role in this lesson | Approx. price (prompt / completion) |
|---|---|---|
| `google/gemma-4-31b-it:free` | Free tier | $0 / $0 |
| `qwen/qwen3.5-9b` | Cheap open Qwen | ~$0.085 / $0.125 per 1M tokens |
| `openai/gpt-4.1-mini` | Strong small frontier | ~$0.40 / $1.60 per 1M tokens |
| `anthropic/claude-sonnet-5.6` | Frontier | ~$2 / $10 per 1M tokens |

Browse the live catalog any time: [openrouter.ai/models](https://openrouter.ai/models). Free-tier models can rate-limit; if `:free` is busy, fall back to `qwen/qwen3.5-9b`.

## 4. Make `assistant.py` switchable between local and cloud

Open the Journeyman `assistant.py` from [Tutorial 4](/tutorials/plug-into-external-mcp-servers/). Today it hard-codes:

```python
URL = "http://localhost:8080/v1/chat/completions"
```

Replace that with a small environment switch. Minimal diff: read `OPENROUTER_API_KEY`, and when it is set, aim at OpenRouter and send a `model`. When it is not set, keep talking to local `llama-server`.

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

Then change `ask`. Tutorials 3 and 4 pass the tool list in, so the signature stays `ask(messages, tools)` and the body sends that list. If you are still on Tutorial 2, keep `ask(messages)` and `TOOL_SPECS` together. Mixing them is what raises `TypeError` on the first question and drops the MCP session.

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

Print which brain you are using when the program starts:

```python
where = f"OpenRouter · {MODEL}" if API_KEY else "local llama-server"
print(f"Assistant with tools ({where}). Type quit to stop.")
```

### Same question, two brains

Leave `llama-server` running the small Qwen on port 8080. In one terminal, with **no** OpenRouter key in the environment:

```bash
unset OPENROUTER_API_KEY
python assistant.py
```

```
You: What is 19 * 24?
   (using calculate {'expression': '19 * 24'})
Assistant: 19 times 24 is 456.
```

In another terminal (or after exporting the key):

```bash
export OPENROUTER_API_KEY="sk-or-..."
export OPENROUTER_MODEL="anthropic/claude-sonnet-5.6"   # or openai/gpt-4.1-mini
python assistant.py
```

Ask the same math question, then something that needs a fetch:

```
You: Fetch https://example.com and tell me the page title.
   (using fetch_url {'url': 'https://example.com'})
Assistant: The page title is Example Domain.
```

The tool loop did not change. MCP servers from [Journeyman · Tutorials 3–4](/tutorials/build-an-mcp-server/) keep working: they hang off *your* process, not off the model host. You only swapped where `ask` sends the chat request.

> **Side note: which model for tools?** Tiny local models skip tools more often. Cloud models usually follow `tools` more reliably — that is a big reason to keep this switch. If a free model ignores tools, set `OPENROUTER_MODEL=openai/gpt-4.1-mini` and try again.

## 5. Routing, fallbacks, and privacy

OpenRouter is not only a list of slugs. A few knobs matter once you leave the laptop.

**Fallbacks.** Pass a `models` array (primary first). If the first model’s providers fail, OpenRouter tries the next. On chat completions that looks like:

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

You are billed for whichever model actually answered. See [Model Fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks).

**`:floor` and `:nitro`.** These are routing shortcuts you append to a slug — they are not separate entries in the models API. `:floor` prefers cheaper endpoints; `:nitro` prefers higher throughput. Example: `qwen/qwen3.5-9b:floor`. Details: [Provider Routing](https://openrouter.ai/docs/guides/routing/provider-selection).

**Budget.** Keep the account credit limit low while you learn. Per-key limits belong in the OpenRouter dashboard, not in your repo.

**Privacy / ZDR.** On your laptop, prompts never left the machine. Through OpenRouter they go to a provider. OpenRouter’s [Zero Data Retention](https://openrouter.ai/docs/guides/features/zdr) controls let you require ZDR endpoints (account setting, guardrail, or `"provider": {"zdr": true}` on a request). Read that page before you send private code. ZDR is not the same as “nobody ever sees this prompt” — it is a retention policy with documented exceptions — but it is the lever you have once you leave localhost.

## 6. What just happened

You already owned an OpenAI-compatible client. A gateway turns that into a menu of brains:

1. One URL and one key instead of five vendor SDKs.
2. Model choice is a string (`google/gemma-4-31b-it:free`, `qwen/qwen3.5-9b`, `anthropic/claude-sonnet-5.6`, …).
3. `assistant.py` defaults to local `llama-server` and flips to OpenRouter when `OPENROUTER_API_KEY` is set.
4. Tools and MCP stay in *your* process; only the chat completion moves.
5. Fallbacks, `:floor` / `:nitro`, spend caps, and ZDR are how you keep cloud use predictable.

The same switch works on the [Craftsman · Tutorial 1](/tutorials/coding-agent/) coding agent next: change `base_url`, key, and model, keep the agent loop.

Next: [Craftsman · Tutorial 1](/tutorials/coding-agent/) — build a Python coding agent on the same OpenAI-compatible client, then [Master · Tutorial 1](/tutorials/test-prompts-with-promptfoo/) to put local and cloud models in the same pass/fail grid.
