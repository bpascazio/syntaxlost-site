---
title: Put your model behind an API, then make it fast
description: Put the model behind an HTTP API — first with a few lines of Python, then with llama-server, a fast server that speaks the real OpenAI format. Same model, same laptop, still free.
pubDate: 2026-12-25
order: 2
---

**TL;DR:** In [Tutorial 1](/tutorials/download-a-model/) you ran a model by hand. Now we put it behind an HTTP API, the same idea as OpenAI's: first with a few lines of Python, then with `llama-server`, a fast server that speaks the real OpenAI format. Same model, same laptop, still free.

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

Start it with `python server.py`, then in another terminal, send it a question:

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

- **`messages`** carry roles like `system`, `user` and `assistant`. They get turned into a chat template like the one in Tutorial 1, step 4, with the same labels you saw printed in step 6.
- **The reply** comes back with a `usage` section counting `prompt_tokens` and `completion_tokens`, just like our server's `prompt_tokens` and `new_tokens`. That's how these APIs charge you: per token. Yours is free.
- **What the big services add** is everything around the loop: API keys, much bigger models running on GPUs, many users at once, and streaming, which sends each token as soon as it's picked instead of waiting for the whole answer.

## 3. Make it fast with llama-server

Python is great for looking inside a model, but it's slow. `llama-server`, from the llama.cpp project, is a fast local server that speaks the real OpenAI format. It needs the model packed into a single file in its own format, called GGUF, which it downloads from Hugging Face.

> **Is it the same model?** Yes, just packed differently: one file that holds the settings, the tokenizer and the weights. To prove it, look up the same row in both files, row 33890 for "Syntax". Tutorial 1's file starts it with `0.0060, 0.0006, 0.0256, 0.0103`, and the GGUF file with `0.0061, 0.0006, 0.0255, 0.0103`. The tiny differences are rounding: GGUF stores each number in 8 bits instead of 16, which is also why its file is smaller, 676 MB instead of 988 MB.

```bash
brew install llama.cpp
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

What those two commands do:

- **`brew install llama.cpp`** installs `llama-server`.
- **`llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080`** downloads the GGUF version of our model from Hugging Face (about 676 MB, only the first time) and starts the server at `http://localhost:8080`. `Q8_0` picks the 8-bit version. It can't use the `model.safetensors` file from Tutorial 1, which is why it downloads its own copy. `--port 8080` starts it on port 8080, a familiar port that the examples below use. Without it, the port depends on the version: the Homebrew version used here picked 9931.

It prints a lot while starting up. These are the lines that matter:

```
Downloading qwen2.5-0.5b-instruct-q8_0.gguf ──────────────────────── 100%
load_model: initializing, n_slots = 4, n_ctx_slot = 32768, kv_unified = 'true'
server_run_i: model loaded
server_on_li: listening on http://127.0.0.1:8080
```

`model loaded` and `listening on` mean it's ready. `n_ctx_slot = 32768` is the 32k context window from Tutorial 1, and `n_slots = 4` means it can hold four conversations at once. You'll also see a few warnings, and even an error, `failed to open GGUF file ''`. The error just means the server looked for the model on your disk before downloading it. The warnings are notes, such as there being no password, which is fine when only your own computer can reach the server. They're all harmless.

Once it's running, you talk to it in exactly the same format as OpenAI's API: you send your `messages`, and the answer comes back inside `choices`, along with a `usage` count of the tokens. Try it from another terminal:

```bash
curl -s -w '\nTook %{time_total} seconds\n' http://localhost:8080/v1/chat/completions -H 'Content-Type: application/json' \
  -d '{"messages": [{"role": "user", "content": "What is a token in a language model? Answer in one sentence."}], "temperature": 0}'
```

```
{"choices":[{"finish_reason":"stop","index":0,"message":{"role":"assistant","content":"A token in a language model refers to a single unit of input or output that is processed and analyzed by the model. ..."}}], ... "usage":{"completion_tokens":62,"prompt_tokens":43,"total_tokens":105, ...}}
Took 0.403892 seconds
```

That reply, 62 tokens, took about 0.4 seconds on a Mac's CPU. `llama-server` also measures itself: every reply ends with a `timings` section. For the same haiku as before, it showed `"predicted_per_second": 145.3`, its writing speed, almost five times the Python server's 31 tokens per second, and `"prompt_per_second": 1051.0`, how fast it read the prompt.

Next: [Tutorial 3](/tutorials/chat-with-memory/) uses this server to build a chatbot that remembers the conversation, a tiny version of ChatGPT.
