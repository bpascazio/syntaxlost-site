---
title: Build your own MCP server
description: Learn the Model Context Protocol under the covers — JSON-RPC, transports, initialize, tools, resources, and prompts — then build a FastMCP server and hook it into the ChatGPT-style assistant.
pubDate: 2026-12-27
order: 3
---

**TL;DR:** [Journeyman · Tutorial 2](/tutorials/give-it-tools/) hung three hand-written tools on `assistant.py`. This lesson packages those same tools as a **Model Context Protocol (MCP)** server, then turns the assistant into an MCP **client**. You will see the JSON-RPC messages, the `initialize` handshake, and `tools/list` / `tools/call` before any decorator hides them. Same local [`llama-server`](/tutorials/llama-server/), same [ChatGPT-style assistant](/tutorials/build-a-chatgpt-style-assistant/), same laptop.

You'll need the `qwen-tutorial` folder, Python 3.11+, and `llama-server` on port 8080. Install the official MCP Python SDK. FastMCP lives on the 1.x line; an unpinned install currently pulls 2.x, which renamed that class:

```bash
pip install "mcp[cli]<2"
```

---

## 1. Why a protocol, after hand-written tools

Tutorial 2's contract was local: `TOOL_SPECS` in one file, Python functions in the same file, a loop that called them. MCP pulls that contract out. A **server** offers tools, data, and prompt templates. A **client** (the Inspector, Cursor, or your assistant) discovers them and calls them. Write the server once; any MCP client can plug it in. The assistant still talks to the model in the OpenAI `tools` format. MCP is the wire between the assistant and the tool process.

## 2. JSON-RPC 2.0 is the whole conversation

Every MCP message is JSON-RPC 2.0. A **request** has an `id`, a `method`, and `params`. A **response** echoes that `id` and carries `result` or `error`. A **notification** has a `method` and no `id`, so nobody replies. Example request and result:

```json
{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "calculate", "arguments": {"expression": "19 * 24"}}}
{"jsonrpc": "2.0", "id": 2, "result": {"content": [{"type": "text", "text": "456"}], "isError": false}}
```

The SDK writes these objects as UTF-8 JSON. You will rarely type them by hand. Reading one pair is enough to see that MCP is ordinary request/response, the same idea as the HTTP API in [Apprentice Tutorial 5](/tutorials/python-api/).

## 3. Two transports: stdio and Streamable HTTP

The JSON-RPC stays the same; the **transport** is how the bytes move. The 2025-06-18 spec defines two standard transports:

- **stdio.** The client launches the server as a subprocess, writes requests to its stdin, and reads responses from its stdout, one JSON object per line. Logging goes to stderr. `mcp.run()` with no transport uses this.
- **Streamable HTTP.** The server listens on a URL such as `http://127.0.0.1:8000/mcp`. Each JSON-RPC message is an HTTP POST. The reply is `application/json` or a short Server-Sent Events stream.

This tutorial uses Streamable HTTP. You start `mcp_server.py` in one terminal and leave it listening at `http://127.0.0.1:8000/mcp`. The assistant, in a second terminal, connects to that address. stdio is how many published servers still start: the client launches them. [Tutorial 4](/tutorials/plug-into-external-mcp-servers/) plugs the same client into a hosted Streamable HTTP server (and can keep this local URL beside it).

## 4. The initialize handshake

The first request on a new connection MUST be `initialize`. The client offers a protocol version, its capabilities, and its name. The server answers with the version it will use, its capabilities, and its name. The client then sends `notifications/initialized`. After that, normal methods are allowed.

```json
{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
  "protocolVersion": "2025-06-18",
  "capabilities": {},
  "clientInfo": {"name": "assistant.py", "version": "0.1.0"}
}}
```

A FastMCP server that registered tools, a resource, and a prompt typically answers with capabilities like `"tools": {}`, `"resources": {}`, and `"prompts": {}`. Capability negotiation is that exchange: each side uses only features the other declared. The Python client does this for you in `await session.initialize()`. The SDK we install may negotiate `2025-11-25`; `2025-06-18` is still a supported version, and the handshake shape is the same.

## 5. Three server primitives

A server exposes three kinds of thing. Who decides to use each one is the split:

| Primitive | Who uses it | What it is |
| --- | --- | --- |
| **Tools** | The model | Functions the model may call (`calculate`, `get_current_time`, `fetch_url`) |
| **Resources** | The application | Readable data addressed by URI (`notes://about`) |
| **Prompts** | The user | Named message templates (`explain_result`) |

Tutorial 2 only had tools. Resources and prompts still belong on a first server so you can see all three in the Inspector.

## 6. tools/list and tools/call

After the handshake, the client discovers tools with `tools/list` and runs one with `tools/call`. Those two methods replace Tutorial 2's hand-written `TOOL_SPECS` and `TOOLS[name](**args)`.

```json
{"jsonrpc": "2.0", "id": 3, "method": "tools/list"}
{"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "get_current_time", "arguments": {}}}
```

`tools/list` returns each tool's `name`, `description`, and `inputSchema` (JSON Schema). `tools/call` returns `content` blocks, usually `{ "type": "text", "text": "..." }`, plus `isError`. Resources use `resources/list` and `resources/read`. Prompts use `prompts/list` and `prompts/get`.

## 7. Build the server with FastMCP

FastMCP turns type hints and docstrings into those schemas. Save this as `mcp_server.py` in `qwen-tutorial`. The three tools are Tutorial 2's calculator, clock, and fetch, moved behind `@mcp.tool()`:

```python
import ast, datetime, operator, urllib.request
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("journeyman-tools", host="127.0.0.1", port=8000)
OPS = {
    ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
    ast.Div: operator.truediv, ast.Pow: operator.pow, ast.USub: operator.neg, ast.UAdd: operator.pos,
}

def _eval(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in OPS:
        return OPS[type(node.op)](_eval(node.left), _eval(node.right))
    if isinstance(node, ast.UnaryOp) and type(node.op) in OPS:
        return OPS[type(node.op)](_eval(node.operand))
    raise ValueError("only numbers and + - * / ** are allowed")

@mcp.tool()
def calculate(expression: str) -> str:
    """Evaluate a math expression with + - * / ** and parentheses."""
    return str(_eval(ast.parse(expression, mode="eval").body))

@mcp.tool()
def get_current_time() -> str:
    """Get the current local date and time."""
    return datetime.datetime.now().strftime("%A %d %B %Y, %H:%M")

@mcp.tool()
def fetch_url(url: str) -> str:
    """Fetch a web page and return the start of its text."""
    if not url.startswith(("http://", "https://")):
        raise ValueError("only http and https URLs are allowed")
    request = urllib.request.Request(url, headers={"User-Agent": "mcp_server.py"})
    with urllib.request.urlopen(request, timeout=10) as response:
        raw = response.read(4000)
        charset = response.headers.get_content_charset() or "utf-8"
        return raw.decode(charset, errors="replace")[:2000]

@mcp.resource("notes://about")
def about() -> str:
    """A short note about this server."""
    return "Journeyman MCP server: calculate, get_current_time, and fetch_url."

@mcp.prompt()
def explain_result(tool_name: str, result: str) -> str:
    """Ask the model to explain a tool result in one sentence."""
    return f"Explain this {tool_name} result in one sentence: {result}"

if __name__ == "__main__":
    mcp.run(transport="streamable-http")
```

`host` and `port` are the address. `transport="streamable-http"` serves MCP at `http://127.0.0.1:8000/mcp`. `127.0.0.1` is localhost: this machine only.

Open a terminal, turn the environment on, and start the server. Leave this window running:

```bash
cd qwen-tutorial
source .venv/bin/activate
pip install "mcp[cli]<2"
python mcp_server.py
```

```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```

Ctrl+C in that window stops the server. The next two sections need it to stay up.

## 8. Test with MCP Inspector

The official Inspector is `@modelcontextprotocol/inspector`. The server from section 7 has to be running. From another terminal:

```bash
npx @modelcontextprotocol/inspector
```

Choose **Streamable HTTP** and set the URL to `http://127.0.0.1:8000/mcp`, then Connect. Open **Tools**, run `calculate` with `19 * 24`, and read **Resources** and **Prompts**. The CLI talks to the same URL and prints JSON:

```bash
npx @modelcontextprotocol/inspector --cli http://127.0.0.1:8000/mcp --method tools/list
npx @modelcontextprotocol/inspector --cli http://127.0.0.1:8000/mcp --method tools/call --tool-name calculate --tool-arg expression='19 * 24'
```

`tools/list` should name `calculate`, `get_current_time`, and `fetch_url`. The call should return text `456`. You just watched `initialize`, `tools/list`, and `tools/call` without the assistant in the way.

## 9. Make the assistant an MCP client

The first terminal is busy with `mcp_server.py`. Open a second terminal. A new window does not have the virtual environment turned on, so set that up again, then replace `assistant.py` with the whole file below. Do not edit the old one in place. This program does not start the server. It connects to `http://127.0.0.1:8000/mcp`.

```bash
cd qwen-tutorial
source .venv/bin/activate
pip install "mcp[cli]<2"
```

Save this as `assistant.py`:

```python
import asyncio, json, urllib.request
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

LLAMA = "http://127.0.0.1:8080/v1/chat/completions"   # llama-server
MCP_URL = "http://127.0.0.1:8000/mcp"                 # mcp_server.py in the other terminal
MAX_STEPS = 5
SYSTEM = (
    "You are a helpful ChatGPT-style assistant with tools from an MCP server. "
    "Always call calculate for any arithmetic, including 1+1. Do not answer math from memory. "
    "Always call get_current_time for the current time and fetch_url for a web page. "
    "If a tool returns an error, say what went wrong."
)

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

async def run_tool(session, call):
    name = call["function"]["name"]
    raw = call["function"].get("arguments") or "{}"
    args = json.loads(raw) if isinstance(raw, str) else raw
    print(f"   (using {name} {args})")
    try:
        return tool_text(await session.call_tool(name, arguments=args))
    except Exception as error:
        return f"Error: {error}"

async def chat():
    async with streamable_http_client(MCP_URL) as (read, write, _session_id):
        async with ClientSession(read, write) as session:
            init = await session.initialize()          # handshake + notifications/initialized
            listed = await session.list_tools()        # tools/list
            tools = openai_tools(listed.tools)
            print("Assistant with MCP tools. Type quit to stop.")
            print("MCP server:", init.serverInfo.name, "protocol", init.protocolVersion)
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
                        result = await run_tool(session, call)   # tools/call
                        messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
                else:
                    print(f"Assistant: (stopped after {MAX_STEPS} steps)")

if __name__ == "__main__":
    asyncio.run(chat())
```

`streamable_http_client` opens the HTTP connection. `ClientSession` speaks JSON-RPC. `initialize`, `list_tools`, and `call_tool` are the handshake and the two tool methods from sections 4 and 6. The first terminal should show `POST /mcp` lines while you chat. If Python says it cannot connect, the server window is not still running. `llama-server` stays up on port 8080. The `(using …)` lines are the same as Tutorial 2; the functions now live in the MCP server:

```bash
python assistant.py
```

```
Assistant with MCP tools. Type quit to stop.
MCP server: journeyman-tools protocol 2025-11-25

You: What is 19 * 24?
   (using calculate {'expression': '19 * 24'})
Assistant: 19 times 24 is 456.
```

The model still only writes `tool_calls`. Your harness still appends `role: tool` messages. MCP is the new hop in the middle: assistant → `http://127.0.0.1:8000/mcp` → result. Quitting the assistant can print a session-closed error in the server window. The server is still listening. Run `python assistant.py` again, or Ctrl+C that window when you are done. Add a tool on the server, restart `mcp_server.py`, start the assistant again, and `tools/list` picks it up.

## 10. What just happened

You saw the protocol first: JSON-RPC requests, stdio or Streamable HTTP, the `initialize` handshake, three primitives, then `tools/list` and `tools/call`. FastMCP generated the schemas. One terminal ran the server. The Inspector and `assistant.py`, in other terminals, were two clients of `http://127.0.0.1:8000/mcp`. Next you will plug this assistant into servers you did not write.

Next: [Journeyman · Tutorial 4](/tutorials/plug-into-external-mcp-servers/)
