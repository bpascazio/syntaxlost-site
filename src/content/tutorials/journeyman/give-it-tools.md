---
title: Give the assistant some tools
description: Add function calling to the same assistant — the model requests a tool, your code runs it, and the result goes back into the conversation, with a calculator, the current time, a web fetch, and a tool loop.
pubDate: 2026-12-27
order: 2
---

**TL;DR:** [Journeyman · Tutorial 1](/tutorials/build-a-chatgpt-style-assistant/) gave you a ChatGPT-style assistant that streams replies and keeps history. This lesson hangs **tools** on that same `assistant.py`: you describe a few functions in the OpenAI `tools` format, the model asks for one by writing a request, your code runs it, and the result goes back as a `tool` message. We start with three harmless tools — a calculator, the current time, and a web fetch — then wrap them in a loop with a step limit. Same local `llama-server`, same laptop, still free.

You'll need `llama-server` from [Apprentice Tutorial 6](/tutorials/llama-server/) running on port 8080. Tool use is harder for the tiny 0.5B starter than plain chat, so the 4B model from that tutorial is a better match if your machine can hold it:

```bash
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

```bash
llama-server -hf bartowski/Qwen_Qwen3.5-4B-GGUF:Q4_K_M --port 8080
```

Keep `assistant.py` from Tutorial 1 in your `syntax-lost` folder. For this lesson we turn streaming off: a tool request arrives as structured JSON (`tool_calls`), and it is easier to read the whole message at once. Streaming can come back later for the final spoken answer.

---

## 1. The model still only writes text

A language model cannot look at the clock, evaluate `19 * 24`, or download a web page. It can only write the next tokens. **Function calling** is a convention that lets it *ask* for those jobs. You send the conversation plus a list of tool descriptions. The model may answer in ordinary text, or it may reply with a tool name and arguments. Your program runs the real function, puts the result in the conversation, and asks the model again. That loop is the **agent harness** Tutorial 1 named: the software around inference. See [Harness or Runtime?](/articles/harness-or-runtime/) if you want the vocabulary.

The history lesson from [Apprentice Tutorial 7](/tutorials/chat-with-memory/) still holds. The model starts cold on every request. Memory is the `messages` list you keep sending.

## 2. Three tools, written as ordinary Python

A tool is a Python function with a clear input and a string result. We will give the assistant three:

- **`calculate(expression)`** parses the string with `ast` and allows only numbers and `+ - * / **`. We never `eval()` model text.
- **`get_current_time()`** returns the local date and time from `datetime`.
- **`fetch_url(url)`** downloads a page with `urllib`, allows only `http`/`https`, times out after 10 seconds, and keeps the first 2,000 characters.

You will see the full functions in the complete `assistant.py` in section 5. Try them first if you like, in a Python prompt: `calculate("19 * 24")` should print `456`.

> **Side note:** `fetch_url` is a real network call from your machine. The scheme check, timeout, and length cap are guardrails. Later you can strip HTML or refuse private addresses. For this lesson the point is that your code, not the model, performs the action.

## 3. Describe the tools in the OpenAI format

The model never sees your Python. It sees a `tools` array in the same chat request you have been sending since [Apprentice Tutorial 5](/tutorials/python-api/). Each entry names the function, says what it is for, and lists JSON parameters. One tool looks like this; the complete `TOOL_SPECS` list for all three sits in section 5:

```python
{"type": "function", "function": {
    "name": "calculate",
    "description": "Evaluate a math expression with + - * / ** and parentheses",
    "parameters": {"type": "object",
                   "properties": {"expression": {"type": "string"}},
                   "required": ["expression"]}}}
```

Watch one request with `curl` while `llama-server` is up:

```bash
curl -s http://localhost:8080/v1/chat/completions -H 'Content-Type: application/json' \
  -d '{"temperature":0,"messages":[{"role":"system","content":"Use get_current_time when asked for the time."},{"role":"user","content":"What time is it?"}],"tools":[{"type":"function","function":{"name":"get_current_time","description":"Get the current local date and time","parameters":{"type":"object","properties":{}}}}]}'
```

A tool-using reply looks like this (ids and spacing vary):

```
{"choices":[{"finish_reason":"tool_calls","message":{"role":"assistant","content":null,
  "tool_calls":[{"id":"call_abc123","type":"function",
    "function":{"name":"get_current_time","arguments":"{}"}}]}}]}
```

`content` is empty, `finish_reason` is `tool_calls`, and `arguments` is a **JSON string**. Your code will `json.loads` that string, call the matching function, and send the result back.

## 4. Return the result as a `tool` message

The chat format adds one more role. After you run the function, you append two messages: the assistant turn that requested the tool (keep `tool_calls` on it), then a `tool` turn whose `tool_call_id` matches the request `id`. Then you call the model again. A two-step conversation looks like:

```
system → user → assistant (tool_calls) → tool → assistant (the spoken answer)
```

That is the same `messages` list as Tutorial 1, with two extra turns in the middle. If the tiny model answers in prose and skips the tool, switch to the 4B server, or make the system line firmer: "Always use a tool instead of saying you cannot."

## 5. Put the loop in `assistant.py`

Replace `assistant.py` with this full file. It keeps Tutorial 1's system prompt and history, adds the three tools, and runs tools until the model answers or hits `MAX_STEPS`. The file name sits above the code next to a **Copy as command** button: click it, paste into your terminal, and press Enter, and the file appears. Typing the code yourself works just as well, and it's the surest way to learn each line.

```python file=assistant.py
import ast, datetime, json, operator, urllib.request

URL = "http://localhost:8080/v1/chat/completions"   # llama-server from Apprentice Tutorial 6
MAX_STEPS = 5                                       # guardrail: never loop forever
SYSTEM = (
    "You are a helpful assistant with calculate, get_current_time, and fetch_url. "
    "Always use a tool instead of guessing. If a tool errors, say what went wrong."
)
messages = [{"role": "system", "content": SYSTEM}]

OPS = {
    ast.Add: operator.add, ast.Sub: operator.sub,
    ast.Mult: operator.mul, ast.Div: operator.truediv,
    ast.Pow: operator.pow, ast.USub: operator.neg, ast.UAdd: operator.pos,
}

def _eval(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in OPS:
        return OPS[type(node.op)](_eval(node.left), _eval(node.right))
    if isinstance(node, ast.UnaryOp) and type(node.op) in OPS:
        return OPS[type(node.op)](_eval(node.operand))
    raise ValueError("only numbers and + - * / ** are allowed")

def calculate(expression):
    tree = ast.parse(expression, mode="eval")       # parse; never eval() model text
    return str(_eval(tree.body))

def get_current_time():
    return datetime.datetime.now().strftime("%A %d %B %Y, %H:%M")

def fetch_url(url):
    if not url.startswith(("http://", "https://")):
        raise ValueError("only http and https URLs are allowed")
    request = urllib.request.Request(url, headers={"User-Agent": "assistant.py"})
    with urllib.request.urlopen(request, timeout=10) as response:
        raw = response.read(4000)
        charset = response.headers.get_content_charset() or "utf-8"
        return raw.decode(charset, errors="replace")[:2000]

TOOLS = {"calculate": calculate, "get_current_time": get_current_time, "fetch_url": fetch_url}

TOOL_SPECS = [
    {"type": "function", "function": {"name": "calculate",
        "description": "Evaluate a math expression with + - * / ** and parentheses",
        "parameters": {"type": "object", "properties": {"expression": {"type": "string"}},
                       "required": ["expression"]}}},
    {"type": "function", "function": {"name": "get_current_time",
        "description": "Get the current local date and time",
        "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "fetch_url",
        "description": "Fetch a web page and return the start of its text",
        "parameters": {"type": "object", "properties": {"url": {"type": "string"}},
                       "required": ["url"]}}},
]

def ask(messages):
    body = json.dumps({"messages": messages, "tools": TOOL_SPECS, "temperature": 0}).encode()
    request = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        return json.load(response)["choices"][0]["message"]

def run_tool(call):
    name = call["function"]["name"]
    raw = call["function"].get("arguments") or "{}"
    args = json.loads(raw) if isinstance(raw, str) else raw   # arguments arrive as a JSON string
    print(f"   (using {name} {args})")
    try:
        if name not in TOOLS:
            return f"Error: unknown tool {name}"
        return str(TOOLS[name](**args))
    except Exception as error:                      # tell the model what went wrong
        return f"Error: {error}"

print("Assistant with tools. Type quit to stop.")
while True:
    question = input("\nYou: ")
    if question.strip().lower() == "quit":
        break
    messages.append({"role": "user", "content": question})

    for step in range(MAX_STEPS):                   # the tool loop
        reply = ask(messages)
        messages.append(reply)                      # keep tool_calls on the assistant turn
        calls = reply.get("tool_calls") or []
        if not calls:                               # no tool needed: this is the answer
            print("Assistant:", reply.get("content") or "")
            break
        for call in calls:                          # a turn may request more than one tool
            result = run_tool(call)
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    else:
        print(f"Assistant: (stopped after {MAX_STEPS} steps)")
```

The inner `for` is the whole trick. Each time round, the model either answers, and the loop ends, or it asks for tools. The harness runs them, appends `tool` messages, and asks again. `range(MAX_STEPS)` stops a confused model from calling tools forever. The `try` / `except` turns a bad URL or a divide-by-zero into an `Error: ...` string in the conversation, so the model can explain it.

## 6. Try time, math, a fetch, and a chain

Run `python assistant.py` in a second terminal while `llama-server` stays up. Your wording will differ:

```bash
python assistant.py
```

```
Assistant with tools. Type quit to stop.

You: What time is it right now?
   (using get_current_time {})
Assistant: It is Sunday 27 December 2026, 08:51.

You: What is 19 * 24?
   (using calculate {'expression': '19 * 24'})
Assistant: 19 times 24 is 456.

You: Fetch https://example.com and tell me the page title.
   (using fetch_url {'url': 'https://example.com'})
Assistant: The page title is Example Domain.

You: What is 10 / 0?
   (using calculate {'expression': '10 / 0'})
Assistant: The calculator returned an error: division by zero.

You: What time is it, and what is 17 * 24? Also fetch https://example.com.
   (using get_current_time {})
   (using calculate {'expression': '17 * 24'})
   (using fetch_url {'url': 'https://example.com'})
Assistant: It is Sunday 27 December 2026, 08:51. 17 times 24 is 408. The page is Example Domain.

You: quit
```

A chain is the same loop running more than once, or one turn that requests several tools. The model sees each result, then decides whether it still needs another tool. If a follow-up like "What is a syntax error?" starts talking about tools, a larger local model from [Apprentice Tutorial 6](/tutorials/llama-server/) usually follows the tool descriptions more reliably.

## 7. What just happened

Nothing in the weights changed. You added a contract: describe tools in the request, let the model request one, run the matching Python function, return the string as a `role: tool` message tied to `tool_call_id`, and ask again until the model answers or `MAX_STEPS` stops the loop. ChatGPT, Claude, and local agents all do this. The tools get more powerful — search, files, shells — and the loop stays this shape. Keep the tool list small: every function you add is something the model can call by mistake. The next tutorial packages tools behind the Model Context Protocol so another program can offer them, and this assistant can plug them in without rewriting the loop.

Next: [Journeyman · Tutorial 3](/tutorials/build-an-mcp-server/)
