---
title: Put your model behind an API
description: Put the model behind a tiny HTTP API in Python — the same idea as OpenAI’s — so a coding agent or an app can call it with curl. Same model, same laptop, still free.
pubDate: 2026-12-25
order: 5
---

**TL;DR:** In [Tutorial 4](/tutorials/a-simple-chat/) you typed to the model on your own computer. Now we put it behind a tiny HTTP API in Python, the same idea as OpenAI's: send a prompt over the network, get JSON back. Same model, same laptop, still free. [Tutorial 6](/tutorials/llama-server/) will replace this server with a much faster one.

You'll need the `qwen-tutorial` folder from Tutorial 1, with its virtual environment and the downloaded model.

---

## 1. A tiny HTTP server in Python

This turns the model into a small API you can call with `curl`, the way a coding agent or an app would talk to it. Save it as `server.py` in your `qwen-tutorial` folder:

```python
import json, torch
from http.server import HTTPServer, BaseHTTPRequestHandler
from transformers import AutoTokenizer, AutoModelForCausalLM

name = "Qwen2.5-0.5B-Instruct"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32)

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        text = tok.apply_chat_template([{"role": "user", "content": body["prompt"]}],
                                       tokenize=False, add_generation_prompt=True)
        ids = tok(text, return_tensors="pt").input_ids
        with torch.no_grad():
            out = model.generate(ids, max_new_tokens=body.get("max_new_tokens", 200),
                                 do_sample=False)
        reply = tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)
        data = json.dumps({"response": reply, "prompt_tokens": ids.shape[1],
                           "new_tokens": out.shape[1] - ids.shape[1]}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(data)

print("Listening on http://localhost:8000")
HTTPServer(("localhost", 8000), Handler).serve_forever()
```

Start it, then in another terminal, send it a question:

```bash
python server.py
```

```bash
curl -s -X POST http://localhost:8000 -H 'Content-Type: application/json' \
  -d '{"prompt": "Explain what model weights are, in two sentences."}'
```

It answers:

```
{"response": "Model weights represent the parameters and coefficients used to train a machine learning model, which are crucial for understanding how well the model is performing on a specific task or dataset.", "prompt_tokens": 40, "new_tokens": 34}
```

Try another:

```bash
curl -s -X POST http://localhost:8000 -H 'Content-Type: application/json' \
  -d '{"prompt": "Write a haiku about debugging."}'
```

```
{"response": "Debugging through code,\nErrors and bugs abound,\nFixing each one.", "prompt_tokens": 36, "new_tokens": 16}
```

The first reply came back in about a second. You now have a model running on your own machine, answering over HTTP.

### How fast is it?

`curl` can time itself. Add `-w '\nTook %{time_total} seconds\n'` to the command, and curl prints how long the request took once the reply arrives:

```bash
curl -s -w '\nTook %{time_total} seconds\n' -X POST http://localhost:8000 -H 'Content-Type: application/json' \
  -d '{"prompt": "Write a haiku about debugging."}'
```

```
{"response": "Debugging through code,\nErrors and bugs abound,\nFixing each one.", "prompt_tokens": 36, "new_tokens": 16}
Took 0.509985 seconds
```

Divide the tokens the model wrote by that time and you get **tokens per second**, the speed number people quote for models. Here it's 16 ÷ 0.51, about 31.

## 2. This is the OpenAI API in miniature

When an app uses OpenAI's models (or Claude, or Gemini), it does what our `curl` did: it sends a request over HTTP and gets JSON back. The details differ, but OpenAI's version looks like this:

```
POST https://api.openai.com/v1/chat/completions
{"model": "...", "messages": [{"role": "user", "content": "What is a syntax error?"}]}
```

The parts line up with what you've built:

- **`messages`** carry roles like `system`, `user` and `assistant`. They get turned into a chat template like the one in [Tutorial 2](/tutorials/tokens/), with the same labels you saw printed in [Tutorial 3](/tutorials/open-the-weights/).
- **The reply** comes back with a `usage` section counting `prompt_tokens` and `completion_tokens`, just like our server's `prompt_tokens` and `new_tokens`. That's how these APIs charge you: per token. Yours is free.
- **What the big services add** is everything around the loop: API keys, much bigger models running on GPUs, many users at once, and streaming, which sends each token as soon as it's picked instead of waiting for the whole answer.

Next: [Tutorial 6](/tutorials/llama-server/) replaces this tiny Python server with `llama-server` — about five times faster, speaking the real OpenAI format — and looks at the best free open models you can run locally.
