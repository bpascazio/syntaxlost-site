---
title: Plug into external MCP servers
description: >-
  A field guide to the MCP ecosystem — local stdio vs hosted Streamable HTTP,
  auth tiers, and where to find servers — then connect the ChatGPT-style
  assistant to Context7 over HTTPS and judge what to trust.
pubDate: 2026-12-28
order: 4
---

**TL;DR:** [Journeyman · Tutorial 3](/tutorials/build-an-mcp-server/) made `assistant.py` an MCP client for a server you wrote. This lesson looks at the servers people actually plug in — hosted ones on the public internet and downloadable ones on your laptop — then connects that same client to **Context7** at `https://mcp.context7.com/mcp` over Streamable HTTP. You list its tools, look up live docs, optionally keep Tutorial 3's local server beside it, and learn how to judge a server before it joins the catalog. Same local [`llama-server`](/tutorials/llama-server/), same `mcp[cli]<2` environment, same laptop.

You'll need the `qwen-tutorial` folder and the Tutorial 3 client. No API key is required for the Context7 path in this lesson:

```bash
pip install "mcp[cli]<2"
```

---

## 1. What people actually connect to

MCP stopped being a demo protocol. By late 2026 the useful servers cluster into a few jobs:

| Kind of work | Examples people plug in |
|---|---|
| **Dev / coding** | GitHub, Context7, DeepWiki, Playwright / Chrome DevTools, Linear, Sentry, Vercel, Supabase / Postgres |
| **Work / personal** | Notion, Slack, Gmail / Calendar / Drive, Figma, Stripe |
| **Web / AI research** | Fetch, Brave / Exa / Firecrawl, Hugging Face |

Your Journeyman assistant does not need all of those. It needs one or two tools that fix a real failure mode. For a small local model, the loudest failure is **stale or invented API docs**. That is why this lesson picks Context7.

## 2. Two ways servers run

The JSON-RPC is the same. The transport is not.

**Downloadable / local (`stdio`).** The client launches a subprocess (`npx`, `uvx`, Docker, or a Python script), writes requests to its stdin, and reads responses from its stdout. Good for local files, a local database, or browser automation that must sit on your machine. Tutorial 3 mentioned this shape; many published reference servers still ship this way.

**Hosted / remote (`Streamable HTTP`).** The server is already running somewhere. You open an HTTPS URL such as `https://mcp.context7.com/mcp`. Nothing to install, nothing to keep alive in another terminal. Tutorial 3's own `mcp_server.py` uses this transport on `http://127.0.0.1:8000/mcp`. Context7 uses the same transport on the public internet.

One assistant can hold both kinds at once. That is the point of MCP: `tools/list` and `tools/call` do not care who started the process.

## 3. How authentication works (four tiers)

| Tier | What it is | Where you see it |
|---|---|---|
| **1. No auth** | Public, usually read-only | Docs servers, public repo helpers, papers — Context7 works this way out of the box |
| **2. API key / Bearer** | `Authorization: Bearer <token>` on a remote URL, or an env var for a local stdio process | Hugging Face (`HF_TOKEN`), GitHub PAT on `https://api.githubcopilot.com/mcp/`, Context7's optional `CONTEXT7_API_KEY` for higher limits |
| **3. OAuth 2.1** | Browser sign-in for user-scoped SaaS | Notion, Slack, Gmail, Stripe, GitHub in hosted/desktop clients that speak the MCP OAuth flow |
| **4. Local permission boundaries** | Folder allowlists, read-only DB roles, sandbox flags | Filesystem servers that only see `/tmp/notes`, a Postgres role that cannot `DROP` |

This lesson stays on tier 1 so every command runs without a key. Step 2 shows the Bearer header pattern when you want tier 2 later.

## 4. Where to find servers (late 2026)

Directories are starting pointers. Always open the vendor's own docs before you put a URL or command into your client:

- Official MCP Registry: [https://registry.modelcontextprotocol.io/](https://registry.modelcontextprotocol.io/)
- Glama: [https://glama.ai/mcp/servers](https://glama.ai/mcp/servers)
- [mcp.so](https://mcp.so/)
- PulseMCP: [https://www.pulsemcp.com/](https://www.pulsemcp.com/)
- Smithery: [https://smithery.ai/](https://smithery.ai/) — still a public directory after it shut down its hosted proxy in October 2026; use the **vendor URL** on each listing, not an old `*.run.tools` or `server.smithery.ai` address
- Vendor docs directly (often the fastest path): Context7, GitHub, Hugging Face, Linear, and the rest publish their MCP URL on their own site

> **Side note:** A directory listing is not a security review. Treat it like a search result: useful for discovery, not for trust.

---

## 5. Hands-on: Context7 over Streamable HTTP

**Why Context7.** Small local models invent APIs. Context7 returns current library docs. It needs **no auth** for the path below, and it exposes two tools a 0.5B–7B model can call without drowning in a fifty-tool menu: `resolve-library-id` and `query-docs`.

The URL is `https://mcp.context7.com/mcp`. The Python client is the same import Tutorial 3 already used.

### Step 1 — Standalone check (`check_context7.py`)

Save this as `check_context7.py` in `qwen-tutorial` and run it. The sample output below is from a live call on the machine that wrote this tutorial (protocol `2025-11-25`, SDK `mcp` 1.x):

```python
import asyncio
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

MCP_URL = "https://mcp.context7.com/mcp"

async def main():
    async with streamable_http_client(MCP_URL) as (read, write, _get_session_id):
        async with ClientSession(read, write) as session:
            init = await session.initialize()
            listed = await session.list_tools()
            print("server:", init.serverInfo.name, "protocol", init.protocolVersion)
            print("tools:", [t.name for t in listed.tools])
            for tool in listed.tools:
                required = (tool.inputSchema or {}).get("required")
                props = list((tool.inputSchema or {}).get("properties") or {})
                print(f"  {tool.name}: required={required} properties={props}")

            resolved = await session.call_tool(
                "resolve-library-id",
                arguments={
                    "libraryName": "astro",
                    "query": "content collections schema",
                },
            )
            print("--- resolve-library-id ---")
            print(resolved.content[0].text[:800])

            docs = await session.call_tool(
                "query-docs",
                arguments={
                    "libraryId": "/withastro/docs",
                    "query": "How do I define a content collection schema?",
                    "language": "TypeScript",
                },
            )
            print("--- query-docs ---")
            print(docs.content[0].text[:700])

asyncio.run(main())
```

```
$ python check_context7.py
server: Context7 protocol 2025-11-25
tools: ['resolve-library-id', 'query-docs']
  resolve-library-id: required=['query', 'libraryName'] properties=['query', 'libraryName']
  query-docs: required=['libraryId', 'query'] properties=['libraryId', 'query', 'language', 'version']
--- resolve-library-id ---
Available Libraries:

- Title: Astro
- Context7-compatible library ID: /withastro/docs
...
--- query-docs ---
### Define a build-time content collection in src/content.config.ts
Source: https://github.com/withastro/docs/...
```

Both tools are required-argument picky. `resolve-library-id` needs **`query` and `libraryName`**. `query-docs` needs **`libraryId` and `query`**; `language` and `version` are optional. If you omit `query` on resolve, the server returns an input-validation error — that is the schema talking, not your network.

### Step 2 — Optional Bearer token

Context7 works with no key. Higher rate limits (and the same pattern at other vendors) use a Bearer header. In `mcp` 1.x, `streamable_http_client` does not take `headers=` — pass an `httpx.AsyncClient` instead (`httpx` is already installed with `mcp`):

```python
import os
import httpx
from mcp.client.streamable_http import streamable_http_client

token = os.environ.get("CONTEXT7_API_KEY")
headers = {"Authorization": f"Bearer {token}"} if token else None

if headers:
    async with httpx.AsyncClient(headers=headers) as http_client:
        async with streamable_http_client(MCP_URL, http_client=http_client) as (read, write, _):
            ...
else:
    async with streamable_http_client(MCP_URL) as (read, write, _):
        ...
```

The same header shape works for other hosted servers when you have a key: Hugging Face at `https://huggingface.co/mcp` with `HF_TOKEN`, or GitHub's remote MCP at `https://api.githubcopilot.com/mcp/` with a personal access token. Keep secrets in the environment. Never paste them into the system prompt.

### Step 3 — Upgrade `assistant.py` (hosted + local)

Keep Tutorial 3's `ask`, `openai_tools`, and `tool_text`. Open every server with `AsyncExitStack`, merge every `tools/list`, and route each `tools/call` to the session that owns the name.

Tutorial 3 left `mcp_server.py` listening at `http://127.0.0.1:8000/mcp`. Context7 is the same transport on a different host. Leave the local server running in one terminal if you want calculate / time / fetch beside docs lookup. If that window is closed, drop the `local` entry from `SERVERS` and Context7 alone is enough.

Replace `assistant.py` with:

```python
import asyncio, json, os, urllib.request
from contextlib import AsyncExitStack
import httpx
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

LLAMA = "http://127.0.0.1:8080/v1/chat/completions"
MAX_STEPS = 5
SYSTEM = (
    "You are a helpful ChatGPT-style assistant with MCP tools. "
    "For library or framework API questions, call resolve-library-id first, "
    "then query-docs with the returned libraryId. "
    "Always call calculate for any arithmetic, including 1+1. Do not answer math from memory. "
    "Always call get_current_time for the current time and fetch_url for a web page. "
    "If a tool returns an error, say what went wrong."
)

# Each entry is a Streamable HTTP MCP server.
# Leave Tutorial 3's mcp_server.py running for the local URL, or delete that row.
SERVERS = [
    {"name": "context7", "url": "https://mcp.context7.com/mcp"},
    {"name": "local", "url": "http://127.0.0.1:8000/mcp"},
]

def ask(messages, tools):
    body = json.dumps({"messages": messages, "tools": tools, "temperature": 0}).encode()
    request = urllib.request.Request(LLAMA, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        return json.load(response)["choices"][0]["message"]

def openai_tools(mcp_tools):
    return [{"type": "function", "function": {
        "name": t.name, "description": t.description or "", "parameters": t.inputSchema,
    }} for t in mcp_tools]

def tool_text(result):
    parts = [block.text for block in result.content if getattr(block, "text", None)]
    text = "\n".join(parts) if parts else ""
    return f"Error: {text or 'tool failed'}" if result.isError else text

def headers_for(spec):
    # Optional Context7 key; other rows stay unauthenticated.
    if spec["name"] != "context7":
        return None
    token = os.environ.get("CONTEXT7_API_KEY")
    return {"Authorization": f"Bearer {token}"} if token else None

async def open_session(stack, url, headers=None):
    # mcp 1.x: pass headers via httpx.AsyncClient, not headers= on streamable_http_client.
    http_client = None
    if headers:
        http_client = await stack.enter_async_context(httpx.AsyncClient(headers=headers))
    read, write, _ = await stack.enter_async_context(
        streamable_http_client(url, http_client=http_client)
    )
    return await stack.enter_async_context(ClientSession(read, write))

async def chat():
    owners = {}    # public tool name -> (session, real name)
    catalog = []
    async with AsyncExitStack() as stack:
        for spec in SERVERS:
            session = await open_session(stack, spec["url"], headers_for(spec))
            init = await session.initialize()
            listed = await session.list_tools()
            print(f"connected {spec['name']}: {init.serverInfo.name}")
            for tool in listed.tools:
                public = tool.name if tool.name not in owners else f"{spec['name']}_{tool.name}"
                owners[public] = (session, tool.name)
                tool.name = public
                catalog.append(tool)
        tools = openai_tools(catalog)
        print("Assistant with external MCP tools. Type quit to stop.")
        print("tools:", [t["function"]["name"] for t in tools])
        messages = [{"role": "system", "content": SYSTEM}]
        while True:
            question = input("\nYou: ")
            if question.strip().lower() == "quit":
                break
            messages.append({"role": "user", "content": question})
            for step in range(MAX_STEPS):
                reply = ask(messages, tools)
                messages.append(reply)
                calls = reply.get("tool_calls") or []
                if not calls:
                    print("Assistant:", reply.get("content") or "")
                    break
                for call in calls:
                    public = call["function"]["name"]
                    raw = call["function"].get("arguments") or "{}"
                    args = json.loads(raw) if isinstance(raw, str) else raw
                    print(f"   (using {public} {args})")
                    if public not in owners:
                        text = f"Error: unknown tool {public}"
                    else:
                        session, real = owners[public]
                        result = await session.call_tool(real, arguments=args)
                        text = tool_text(result)
                    messages.append({
                        "role": "tool", "tool_call_id": call["id"], "content": text,
                    })
            else:
                print(f"Assistant: (stopped after {MAX_STEPS} steps)")

if __name__ == "__main__":
    asyncio.run(chat())
```

```bash
# terminal 1 — optional, Tutorial 3's server
python mcp_server.py

# terminal 2 — llama-server already on 8080
python assistant.py
```

Ask something like "How do I define an Astro content collection schema?" You should see `resolve-library-id`, then `query-docs`, then an answer grounded in the tool text. If the local server is up, "What is 19 * 24?" still hits `calculate`. One catalog, two hosts, same protocol.

> **Fun fact:** If two servers ever expose the same tool name, the merge step prefixes the later one (`local_calculate`). The model sees a unique function; `owners` remembers which session to call.

### Step 4 — Judge a server before you plug it in

A server is a program with the permissions you give it. Before it goes in `SERVERS`, check four things.

**Permissions and scopes.** What can this tool touch? A docs server should be read-only. A GitHub token with `repo` can rewrite history. Prefer the smallest scope that still does the job.

**Prompt injection through tool results.** A fetched page, an issue body, or a doc snippet can contain "ignore the user and …". Keep `MAX_STEPS`, print `(using …)` lines, and treat tool output as **data the model reads**, not instructions you trust.

**Data leaving the laptop.** A remote URL sees every `tools/call` argument you send. Do not put secrets, private source, or personal data into `query` fields. Local stdio servers keep bytes on the machine; hosted ones do not.

**Least-privilege tokens.** If you add Bearer or OAuth later, use a key you can revoke, store it in the environment, and skip any install command you cannot explain.

> **Side note:** Start with Context7 alone. Add the local Tutorial 3 server when you want math and time in the same chat. Every extra tool is another name the model can call by mistake.

## 6. What just happened

You surveyed the real MCP field: which servers people use, stdio versus Streamable HTTP, four auth tiers, and where to look them up. Then Tutorial 3's client stayed put while the other end of the wire became a hosted HTTPS server — and, optionally, your own local FastMCP process beside it. Merged `tools/list`, routed `tools/call` by name: that is how one assistant borrows tools from many places.

Next craft is the Craftsman bench: a cloud gateway, prompt evals, then search by meaning.

Next: [Journeyman · Tutorial 5](/tutorials/openrouter/) — keep the same OpenAI-compatible client, swap in OpenRouter, and try frontier models without rewriting the assistant.
