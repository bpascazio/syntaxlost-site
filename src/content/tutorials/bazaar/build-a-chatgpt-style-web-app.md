---
title: Build a ChatGPT-style web app
description: >-
  Grow the Journeyman assistant into a web chat app — a familiar chat page, a New chat
  button, saved chat history, and streaming replies from DeepSeek V4.1 Flash 1214 on
  OpenRouter. Two files you type yourself, nothing to install.
pubDate: 2026-12-29
order: 1
---

**TL;DR:** The `assistant.py` from [Journeyman · Tutorial 1](/tutorials/build-a-chatgpt-style-assistant/) streams replies and remembers the conversation, but it lives in a terminal and forgets everything when you quit. In this lesson it grows into a **web chat app**: a chat page in your browser with a sidebar of past chats, a **New chat** button, and replies that stream in as they're written. Every chat is saved to disk, so it's still there tomorrow. The brain is **DeepSeek V4.1 Flash 1214** on [OpenRouter](https://openrouter.ai/), and your local `llama-server` still works when the key isn't set. It's two files, a small Python server and one HTML page, built only on what ships with Python.

You'll need:

- Your OpenRouter key from [Journeyman · Tutorial 5](/tutorials/openrouter/), with a low credit limit on it.
- Python 3.8 or newer. The `syntax-lost` virtual environment you've been using is perfect, and there's nothing new to install.
- A web browser.

> **Side note: what we tested.** We confirmed the model name and price against `https://openrouter.ai/api/v1/models` on December 29, 2026. We ran the finished app end to end against a stand-in for `llama-server` that streams like the real thing, and checked new chats, streaming, follow-up questions, and history after a restart. We also started it with a fake OpenRouter key and watched OpenRouter answer `401 Unauthorized`, which shows the cloud path is wired up. With your real key, the same request returns DeepSeek's answer instead.

---

## 1. From a terminal loop to a web app

Every chat app you've used has the same three parts, and so will yours:

1. **The page** (`index.html`) is what you see: the sidebar, the messages, and the box you type in. It runs in your browser.
2. **The server** (`chat_server.py`) is the agent harness. It holds your key, adds the system prompt, calls the model, and streams the answer back to the page.
3. **The history** (a `chats/` folder) holds one JSON file per chat.

```
browser  ⇄  chat_server.py  ⇄  OpenRouter · DeepSeek V4.1 Flash 1214
                  ⇅             (or llama-server on your laptop)
            chats/*.json
```

Why put a server in the middle instead of calling OpenRouter straight from the page? Two reasons. Your key stays in Python on your machine, and the browser never sees it. The server is also where saving happens, so your history lives in files you can open, copy, and back up.

Under the hood nothing new is happening. Every reply is still tokens in, tokens out. Each time you send a message, the server sends the system prompt and the whole chat so far, exactly like `assistant.py` did.

## 2. Meet the model

- **Model name:** `deepseek/deepseek-v4.1-flash-1214`
- **Context window:** 1,048,576 tokens, about a million
- **Price:** $0.015 per 1M prompt tokens, $0.06 per 1M completion tokens

The `1214` on the end names the December 14 snapshot. Pinning a dated name keeps your app on the exact model you tested. At these prices a million prompt tokens costs a cent and a half, so you can chat all afternoon on very little money. Prices change, so check the [model page](https://openrouter.ai/deepseek/deepseek-v4.1-flash-1214) for today's numbers.

Want to try something else later? The model is one environment variable, `OPENROUTER_MODEL`, just like in Journeyman 5. OpenRouter's [rankings](https://openrouter.ai/rankings) page is a good place to find candidates.

## 3. Make a folder and set your key

In your [terminal]{tool:terminal}, inside `syntax-lost` with the virtual environment active:

```bash
mkdir web-chat
cd web-chat
```

Put your key in this terminal session, with your real key in place of `sk-or-...`:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

Every file in this lesson shows its name above the code, next to a **Copy as command** button. Click it, paste into this terminal, and press Enter, and the file appears in `web-chat`, ready to run. Typing the code yourself works just as well, and it's the surest way to learn each line.

> **Side note: what the command does.** It starts with `cat > chat_server.py <<'EOF'` and ends with a line that says `EOF`. Your shell writes every line in between into the file, exactly as shown. `>` starts the file fresh, and `>>` adds to its end, which is how parts 2 and 3 join part 1. The quotes around `'EOF'` tell the shell to leave the code alone, so characters like `$` and `!` arrive as written. Like any command from the web, it's worth a glance before you paste.

## 4. The server: `chat_server.py`

Type the server in three parts, one after another, into a single file named `chat_server.py`. With **Copy as command**, paste the parts in order: part 1 starts the file, and parts 2 and 3 add to the end of it. If a paste goes wrong, start again from part 1.

**Part 1: the switch and the history.** The switch at the top is the same one you added in Journeyman 5. If `OPENROUTER_API_KEY` is set, the server calls OpenRouter. If not, it calls `llama-server` on your laptop. Below it are three small helpers for the `chats/` folder.

```python file=chat_server.py
import json, os, re, time, urllib.request, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
if API_KEY:
    URL = "https://openrouter.ai/api/v1/chat/completions"
    MODEL = os.environ.get("OPENROUTER_MODEL", "deepseek/deepseek-v4.1-flash-1214")
else:
    URL = "http://localhost:8080/v1/chat/completions"  # llama-server from Apprentice Tutorial 6
    MODEL = None

SYSTEM = "You are a helpful ChatGPT-style assistant. Keep answers clear and concise."
PORT = 8765
CHATS = Path("chats")
CHATS.mkdir(exist_ok=True)


def save(chat):
    chat["updated"] = time.time()
    path = CHATS / f"{chat['id']}.json"
    path.write_text(json.dumps(chat, indent=2), encoding="utf-8")


def find_chat(url_path, suffix=""):
    match = re.fullmatch(r"/api/chats/([0-9a-f]{32})" + suffix, url_path)
    if not match:
        return None
    path = CHATS / f"{match[1]}.json"
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def list_chats():
    chats = [json.loads(p.read_text(encoding="utf-8")) for p in CHATS.glob("*.json")]
    chats.sort(key=lambda chat: chat["updated"], reverse=True)
    return [{"id": chat["id"], "title": chat["title"]} for chat in chats]
```

Each chat gets a random 32-character id, and its file is `chats/<id>.json`. `find_chat` reads the id out of a web address like `/api/chats/3f9c…`. The pattern only accepts 32 hex characters, so a web address can only ever open a file inside `chats/`. `list_chats` returns the newest chat first, which is the order the sidebar shows.

**Part 2: the streaming call.** This is `stream_reply` from Journeyman 1. It still reads the reply line by line and hands back each piece as it arrives. Three things are new:

- The request names the model and adds the OpenRouter headers when the key is set.
- It loops over `choices` instead of assuming there's always one. A cloud stream can end with a chunk that only reports token usage, and this skips it.
- When OpenRouter reports an error in the middle of a stream, it raises it so you see it in the chat.

```python file=chat_server.py append
def stream_reply(messages):
    """Journeyman Tutorial 1's streaming call, plus the OpenRouter switch."""
    body = {"messages": messages, "stream": True, "temperature": 0.7}
    headers = {"Content-Type": "application/json"}
    if MODEL:
        body["model"] = MODEL
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
        headers["HTTP-Referer"] = "https://syntaxlost.com"
        headers["X-OpenRouter-Title"] = "Syntax Lost web chat"
    request = urllib.request.Request(URL, data=json.dumps(body).encode(), headers=headers)
    with urllib.request.urlopen(request) as response:
        for raw in response:
            line = raw.decode().strip()
            if not line.startswith("data:"):
                continue
            payload = line[len("data:"):].strip()
            if payload == "[DONE]":
                break
            chunk = json.loads(payload)
            if chunk.get("error"):
                raise RuntimeError(chunk["error"].get("message", "model error"))
            for choice in chunk.get("choices") or []:
                piece = (choice.get("delta") or {}).get("content") or ""
                if piece:
                    yield piece
```

**Part 3: the web server.** Python's built-in `http.server` answers the browser. There are five addresses:

| Request | What it does |
|---|---|
| `GET /` | Sends the chat page, `index.html` |
| `GET /api/chats` | Lists your chats, newest first |
| `GET /api/chats/<id>` | Sends one chat with all its messages |
| `POST /api/chats` | Starts a new, empty chat |
| `POST /api/chats/<id>/messages` | Adds your message and streams the reply |

```python file=chat_server.py append
class Handler(BaseHTTPRequestHandler):
    def send_body(self, body, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, data):
        self.send_body(json.dumps(data).encode(), "application/json")

    def do_GET(self):
        if self.path == "/":
            self.send_body(Path("index.html").read_bytes(), "text/html; charset=utf-8")
        elif self.path == "/api/chats":
            self.send_json(list_chats())
        elif chat := find_chat(self.path):
            self.send_json(chat)
        else:
            self.send_error(404)

    def do_POST(self):
        if self.path == "/api/chats":
            chat = {"id": uuid.uuid4().hex, "title": "New chat", "messages": []}
            save(chat)
            self.send_json(chat)
        elif chat := find_chat(self.path, "/messages"):
            length = int(self.headers.get("Content-Length", 0))
            text = json.loads(self.rfile.read(length))["content"].strip()
            if not chat["messages"]:
                chat["title"] = text[:40]
            chat["messages"].append({"role": "user", "content": text})
            save(chat)

            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            parts = []
            try:
                history = [{"role": "system", "content": SYSTEM}] + chat["messages"]
                for piece in stream_reply(history):
                    parts.append(piece)
                    self.wfile.write(piece.encode())
                    self.wfile.flush()
            except Exception as error:
                self.wfile.write(f"\n[error] {error}".encode())
            reply = "".join(parts)
            if reply:
                chat["messages"].append({"role": "assistant", "content": reply})
                save(chat)
        else:
            self.send_error(404)


where = f"OpenRouter · {MODEL}" if API_KEY else "local llama-server"
print(f"Web chat ({where}) at http://127.0.0.1:{PORT}  (Ctrl+C to stop)")
try:
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
except KeyboardInterrupt:
    pass
```

The interesting part is sending a message. Follow it from the top:

1. The first message of a chat becomes its title, cut to 40 characters.
2. Your message is saved before the model even starts, so it survives a crash or a dropped connection.
3. The server adds the system prompt to the front of the history, the same list `assistant.py` kept in memory.
4. Each piece goes to the browser the moment it arrives. `flush()` pushes it out right away, which is the web version of `print(..., flush=True)`.
5. The full reply is saved only after the stream ends. That's the rule from Journeyman 1: history gets the finished answer, never a half-written one.

`ThreadingHTTPServer` gives each request its own thread, so the sidebar still loads while a long answer is streaming. The address `127.0.0.1` means only your own computer can reach the app.

> **Side note: the `:=` operator.** `elif chat := find_chat(self.path):` looks up the chat and checks that it exists in one line. If the id is wrong or the file is missing, `find_chat` returns `None` and the request falls through to the 404. Python calls `:=` the walrus operator, and it arrived in Python 3.8.

## 5. The page: `index.html`

Save this next to `chat_server.py` as `index.html`. The top half is the look: a dark sidebar, your messages in bubbles on the right, and the assistant's replies on the left. The bottom half is a little JavaScript that talks to the server.

```html file=index.html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Chat</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; height: 100vh; display: flex; font: 15px/1.5 system-ui, sans-serif;
         background: #212121; color: #ececec; }
  aside { width: 250px; padding: 12px; background: #171717; overflow-y: auto; }
  aside button { display: block; width: 100%; padding: 8px 10px; margin-bottom: 2px;
                 border: 0; border-radius: 8px; background: none; color: inherit;
                 font: inherit; text-align: left; cursor: pointer;
                 white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  aside button:hover, aside button.active { background: #2f2f2f; }
  #new { margin-bottom: 12px; border: 1px solid #444; }
  main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  #log { flex: 1; overflow-y: auto; padding: 24px max(16px, calc(50% - 380px)); }
  .msg { margin: 0 0 20px; white-space: pre-wrap; }
  .user { width: fit-content; max-width: 75%; margin-left: auto; padding: 10px 16px;
          border-radius: 18px; background: #303030; }
  form { display: flex; gap: 8px; padding: 12px max(16px, calc(50% - 380px)) 24px; }
  textarea { flex: 1; padding: 12px 16px; border: 1px solid #444; border-radius: 18px;
             background: #303030; color: inherit; font: inherit; resize: none; }
  form button { padding: 0 20px; border: 0; border-radius: 18px; background: #ececec;
                color: #171717; font: inherit; cursor: pointer; }
  form button:disabled { opacity: 0.4; }
</style>
</head>
<body>
<aside>
  <button id="new">+ New chat</button>
  <div id="chats"></div>
</aside>
<main>
  <div id="log"></div>
  <form id="form">
    <textarea id="input" rows="2" placeholder="Message the assistant"></textarea>
    <button id="send">Send</button>
  </form>
</main>
<script>
let current = null;
const log = document.getElementById("log");
const input = document.getElementById("input");

async function getJSON(path, options) {
  const response = await fetch(path, options);
  return response.json();
}

function addMessage(role, text) {
  const div = document.createElement("div");
  div.className = "msg " + role;
  div.textContent = text;
  log.append(div);
  div.scrollIntoView();
  return div;
}

async function showChats() {
  const chats = await getJSON("/api/chats");
  const list = document.getElementById("chats");
  list.innerHTML = "";
  for (const chat of chats) {
    const button = document.createElement("button");
    button.textContent = chat.title;
    if (chat.id === current) button.className = "active";
    button.onclick = () => openChat(chat.id);
    list.append(button);
  }
}

async function openChat(id) {
  current = id;
  log.innerHTML = "";
  const chat = await getJSON("/api/chats/" + id);
  for (const message of chat.messages) addMessage(message.role, message.content);
  showChats();
}

function newChat() {
  current = null;
  log.innerHTML = "";
  showChats();
  input.focus();
}

async function send(event) {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  document.getElementById("send").disabled = true;
  if (!current) current = (await getJSON("/api/chats", { method: "POST" })).id;
  input.value = "";
  addMessage("user", text);
  const reply = addMessage("assistant", "…");

  const response = await fetch(`/api/chats/${current}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: text }),
  });
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let answer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    answer += decoder.decode(value, { stream: true });
    reply.textContent = answer;
    reply.scrollIntoView();
  }
  document.getElementById("send").disabled = false;
  showChats();
}

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.getElementById("form").requestSubmit();
  }
});
document.getElementById("form").onsubmit = send;
document.getElementById("new").onclick = newChat;
newChat();
</script>
</body>
</html>
```

What each function does:

- **`showChats`** asks the server for the list and draws one sidebar button per chat, highlighting the one you're in.
- **`openChat`** loads a saved chat and draws its messages.
- **`newChat`** clears the screen. It doesn't create a file yet. The chat is created on your first message, so clicking **New chat** a few times never leaves empty chats behind.
- **`send`** does the streaming. It shows `…` until the first words arrive, then reads the reply piece by piece with `response.body.getReader()` and grows the message as it goes. This loop is the browser's version of the `for piece in stream_reply(...)` loop in `assistant.py`.

Enter sends, and Shift+Enter adds a new line, the way most chat apps work. Messages are drawn with `textContent`, so whatever the model writes shows up as plain text and the page never runs it as code.

## 6. Run it

From the `web-chat` folder, with your key set:

```bash
python chat_server.py
```

The first line tells you which brain is answering:

```
Web chat (OpenRouter · deepseek/deepseek-v4.1-flash-1214) at http://127.0.0.1:8765  (Ctrl+C to stop)
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765) and take it for a spin:

1. Ask something. The `…` turns into an answer that writes itself out.
2. Ask a follow-up that only makes sense with history, like "Now say that in one sentence."
3. Click **+ New chat** and ask something unrelated. A second chat appears in the sidebar.
4. Click the first chat. The whole conversation comes back.
5. Stop the server with Ctrl+C, start it again, and reload the page. Your chats are all still there.

The terminal prints a line for every request the page makes. That's `http.server` logging, and it's a handy way to watch the page and the server talk.

Your history is ordinary files. Have a look in a second terminal:

```bash
ls chats
```

Each file looks like this, with your own words in place of the dots:

```json
{
  "id": "3f9c2a…",
  "title": "What is a token?",
  "messages": [
    {"role": "user", "content": "What is a token?"},
    {"role": "assistant", "content": "…"}
  ],
  "updated": 1798527031.33
}
```

The system prompt isn't in there. The server adds it fresh on every request, so when you change `SYSTEM` and restart, old chats pick up the new instructions too.

> **Side note: your chats, your files.** Chats sit in plain JSON on your disk. Through OpenRouter, each message and the chat history before it go to the model provider, so read the [Zero Data Retention](https://openrouter.ai/docs/guides/features/zdr) notes from Journeyman 5 before you paste anything private. Keep the server on `127.0.0.1`. Anyone who can reach it can spend your OpenRouter credits.

## 7. Same app, local model

Your `llama-server` still works. Start it as in [Apprentice Tutorial 6](/tutorials/llama-server/), stop the chat server, clear the key, and start it again:

```bash
unset OPENROUTER_API_KEY
python chat_server.py
```

The first line now says `local llama-server`. Open one of your DeepSeek chats and keep talking. The small local model picks up the conversation, because the history belongs to you, not to whichever model answered last.

### When something goes wrong

Errors show up inside the chat, right where the answer would be:

| You see | What to do |
|---|---|
| `[error] HTTP Error 401: Unauthorized` | The key is missing or wrong. Set `OPENROUTER_API_KEY` again in the same terminal, then restart the server. |
| `[error] HTTP Error 402: Payment Required` | The key is out of credit. Add some in the OpenRouter dashboard. |
| `[error] ... Connection refused` | No key is set, so the server is looking for `llama-server` on port 8080. Start it, or set the key. |
| The page doesn't load at all | Start the server from the `web-chat` folder, where `index.html` lives. |
| `Address already in use` | Another program has port 8765. Change `PORT` near the top of `chat_server.py`. |

## 8. What you built, and where to take it

You took the three pieces from Journeyman 1 (system prompt, history, streaming) and gave them a home:

1. A page in the browser that looks and feels like the chat apps you already use.
2. A server that keeps the key safe, adds the system prompt, and streams the answer through.
3. History saved one file per chat, so conversations survive restarts and can move between models.
4. The same local-or-cloud switch as Journeyman 5, now set to DeepSeek V4.1 Flash 1214.

Each of these ideas fits in an afternoon:

- **Formatted replies.** Models answer in Markdown. Render it with a library like [marked](https://marked.js.org/), and clean the output with [DOMPurify](https://github.com/cure53/DOMPurify) before it goes on the page. [The Bazaar · Tutorial 3](/tutorials/improve-your-web-chat/) does this.
- **Rename and delete.** Add a `DELETE /api/chats/<id>` route that calls `path.unlink()`, and a small button next to each chat. Bazaar 3 adds the delete half.
- **A model picker.** Put a dropdown on the page, send the model name along with each message, and save it in the chat file.
- **A Stop button.** Pass an `AbortController` signal to `fetch` and cancel the stream when you click it.
- **Tools.** Bring the tool loop from [Journeyman · Tutorial 2](/tutorials/give-it-tools/) into the server, so the web assistant can act as well as talk. [The Bazaar · Tutorial 2](/tutorials/give-your-web-chat-tools/) does exactly that with MCP servers.
- **Shorter history.** Every message resends the whole chat. Sending only the last 20 messages keeps long chats fast and cheap.

Next: [The Bazaar · Tutorial 2](/tutorials/give-your-web-chat-tools/) — give this web chat tools through MCP: a calculator, a clock, library docs, GitHub repo answers, and web search.
