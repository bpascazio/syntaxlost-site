---
title: Make it fast with llama-server
description: Swap the tiny Python server for llama-server — a fast OpenAI-compatible local API — and pick the best free open-weight models for your machine’s memory.
pubDate: 2026-12-25
order: 6
---

**TL;DR:** In [Tutorial 5](/tutorials/python-api/) you put the model behind a tiny Python HTTP server. Now we swap that for `llama-server` from llama.cpp: it speaks the real OpenAI format, runs faster than the Python server, and opens a built-in chat UI in your browser. Then we'll look at the best free open-weight models you can serve locally, as of December 2026. Same idea, still free.

You'll need the `syntax-lost` folder from Tutorial 1. You don't need the Python `server.py` from [Tutorial 5](/tutorials/python-api/) still running — `llama-server` replaces it.

:::os{windows}

`llama-server` does not use the Python virtual environment. Work in PowerShell. Copy each paste block, paste it into PowerShell, and press Enter.

:::

---

## 1. Make it fast with llama-server

Python is great for looking inside a model, but it's slow. `llama-server`, from the llama.cpp project, is a fast local server that speaks the real OpenAI format. It needs the model packed into a single file in its own format, called GGUF, which it downloads from Hugging Face.

> **Is it the same model?** Yes, just packed differently: one file that holds the settings, the tokenizer and the weights. To prove it, look up the same row in both files, row 33890 for "Syntax". [Tutorial 3](/tutorials/open-the-weights/)'s file starts it with `0.0060, 0.0006, 0.0256, 0.0103`, and the GGUF file with `0.0061, 0.0006, 0.0255, 0.0103`. The tiny differences are rounding: GGUF stores each number in 8 bits instead of 16, which is also why its file is smaller, 676 MB instead of 988 MB.

:::os{mac linux}

```bash
brew install llama.cpp
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

:::

:::os{windows}

Paste this. The second line reloads PATH so `llama-server` works in this window:

```powershell
winget install --id ggml.llamacpp --exact --source winget
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
```

The other IDs are builds for specific NVIDIA (CUDA), AMD (ROCm) or Intel (SYCL) GPUs; the standard one works on any PC. That package is the Vulkan build, which can use a GPU when Windows has a Vulkan driver, and still runs on the CPU. It also installs Microsoft's Visual C++ runtime if that runtime is missing. Then paste:

```powershell
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

If `llama-server` is still not found, paste this instead:

```powershell
& "$env:LOCALAPPDATA\Microsoft\WinGet\Links\llama-server.exe" -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

CUDA builds exist on the [llama.cpp releases page](https://github.com/ggml-org/llama.cpp/releases) if you want an NVIDIA-specific install later.

:::

What those commands do:

:::os{mac linux}

- **`brew install llama.cpp`** installs `llama-server`.

:::

:::os{windows}

- **`winget install --id ggml.llamacpp --exact --source winget`** installs `llama-server.exe`. The PATH reload makes it available in this window.

:::

- **`llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080`** downloads the GGUF version of our model from Hugging Face (about 676 MB, only the first time) and starts the server at `http://localhost:8080`. `Q8_0` picks the 8-bit version. It can't use the `model.safetensors` file from Tutorial 1, which is why it downloads its own copy. `--port 8080` starts it on port 8080, a familiar port that the examples below use.

:::os{mac linux}

Without `--port 8080`, the port depends on the version: the Homebrew version used here picked 9931.

:::

:::os{windows}

Without `--port 8080`, the port depends on the version.

:::

It prints a lot while starting up. These are the lines that matter:

```
Downloading qwen2.5-0.5b-instruct-q8_0.gguf ──────────────────────── 100%
load_model: initializing, n_slots = 4, n_ctx_slot = 32768, kv_unified = 'true'
server_run_i: model loaded
server_on_li: listening on http://127.0.0.1:8080
```

`model loaded` and `listening on` mean it's ready. `n_ctx_slot = 32768` is the 32k context window from Tutorial 1, and `n_slots = 4` means it can hold four conversations at once. You'll also see a few warnings, and even an error, `failed to open GGUF file ''`. The error just means the server looked for the model on your disk before downloading it. The warnings are notes, such as there being no password, which is fine when only your own computer can reach the server. They're all harmless.

Once it's running, you talk to it in exactly the same format as OpenAI's API: you send your `messages`, and the answer comes back inside `choices`, along with a `usage` count of the tokens.

:::os{mac linux}

Try it from another terminal:

```bash
curl -s -w '\nTook %{time_total} seconds\n' http://localhost:8080/v1/chat/completions -H 'Content-Type: application/json' \
  -d '{"messages": [{"role": "user", "content": "What is a token in a language model? Answer in one sentence."}], "temperature": 0}'
```

:::

:::os{windows}

Leave that PowerShell window running the server. Open a second PowerShell window and paste this. Windows PowerShell mangles JSON quotes passed to `curl.exe`, so we use PowerShell's own `Invoke-RestMethod`:

```powershell
$body = ConvertTo-Json -Depth 5 -InputObject @{ messages = @(@{ role = "user"; content = "What is a token in a language model? Answer in one sentence." }); temperature = 0 }
Invoke-RestMethod -Uri http://localhost:8080/v1/chat/completions -Method Post -ContentType "application/json" -Body $body | ConvertTo-Json -Depth 10
```

:::

```
{"choices":[{"finish_reason":"stop","index":0,"message":{"role":"assistant","content":"A token in a language model refers to a single unit of input or output that is processed and analyzed by the model. ..."}}], ... "usage":{"completion_tokens":62,"prompt_tokens":43,"total_tokens":105, ...}}
```

:::os{mac}

```
Took 0.403892 seconds
```

That reply, 62 tokens, took about 0.4 seconds. On a Mac, `llama-server` runs the model on the GPU, while our Python server used only the CPU. `llama-server` also measures itself: every reply ends with a `timings` section. For the same haiku as before, it showed `"predicted_per_second": 145.3`, its writing speed, almost five times the Python server's 31 tokens per second, and `"prompt_per_second": 1051.0`, how fast it read the prompt.

:::

:::os{linux}

`llama-server` also measures itself: every reply ends with a `timings` section that includes writing speed and prompt-reading speed.

:::

:::os{windows}

`llama-server` also measures itself: every reply ends with a `timings` section that includes writing speed and prompt-reading speed. The `winget` package is the Vulkan build. CUDA and Vulkan builds both exist if you later install a GPU-specific release.

:::

`llama-server` also ships with a built-in browser chat UI. With the server running, open [http://localhost:8080](http://localhost:8080) in your browser and you can chat without writing any more code.

## 2. Best free models to serve locally with llama-server

The 0.5B model is a good teacher: small enough to download in minutes and open by hand. For daily chat and coding you'll want something larger. Everything below is free and open-weight, served the same way with `llama-server -hf ...`. Sizes and picks are as of December 2026; local leaderboards move fast, so treat this as a starting map, not a forever list.

### How to pick a model for your machine

Three practical rules:

1. **Quantization (`Q4_K_M` vs `Q8_0`).** GGUF files store each weight in fewer bits than the original training format. `Q8_0` is about 8 bits per weight — close to the full-precision file from Tutorial 1, and what we used above for the tiny starter. `Q4_K_M` averages about 4.9 bits per weight: roughly half the file size of `Q8_0`, with only a small quality drop for most chat and coding work. It's the sweet-spot default. If you omit the tag on `llama-server -hf <repo>`, llama.cpp picks `Q4_K_M` for you.

2. **RAM headroom.** The GGUF file size is not the whole story. Leave about 20–25% of your RAM (or GPU VRAM) free above the file size for the context window — the KV cache that grows as the conversation lengthens — and for the operating system. A 7 GB file on an 8 GB machine will load and then starve; the same file on 12–16 GB is comfortable.

3. **Dense vs. Mixture-of-Experts (MoE).** A dense 27B model uses all ~27 billion weights on every token. An MoE name like `30B-A3B` means about 30 billion weights sit in RAM, but only about 3 billion are activated for each token. You pay the memory cost of the big model and get much of the speed of a small one — useful when you want more knowledge without waiting forever.

### Picks by machine memory (December 2026)

| Machine | Model | Approx. size | Notes |
|---|---|---|---|
| Any laptop / 8 GB RAM | **Qwen2.5-0.5B-Instruct** | ~676 MB (`Q8_0`) | Tiny starter from Tutorial 1. Runs anywhere. |
| Any laptop / 8 GB RAM | **Qwen3.5-4B** | ~3.0 GB (`Q4_K_M`) | Big leap over 0.5B: 256K context, strong chat & coding, tool calling, optional thinking mode. Fits comfortably on 8 GB. |
| 16 GB RAM / 12–16 GB GPU | **Gemma 4 12B** | ~7.2 GB (4-bit QAT) | Google's late-2026 standout for this memory band: crisp writing, solid coding. |
| 16 GB RAM / 12–16 GB GPU | **Phi-4 14B** | ~9.1 GB | Microsoft's compact reasoning and coding model. |
| 16 GB RAM / 12–16 GB GPU | **gpt-oss-20b** | ~14–15 GB (`Q4_K_M`) | OpenAI's open-weight 20B with tool calling; fits 16 GB if you leave less headroom for long context. |
| 32 GB RAM / 24 GB GPU | **Qwen3.8-27B** | ~17.4 GB (`Q4_K_M`) | Top late-2026 single-GPU / 32 GB pick for coding, reasoning, and tool calling. Apache 2.0. |
| 32 GB RAM / 24 GB GPU | **Qwen3-Coder 30B-A3B** | ~17–19 GB (`Q4_K_M`) | MoE coder (30.5B total, ~3.3B active per token). Faster than a dense 27B; built for agent tool calling. Apache 2.0. |
| 32 GB RAM / 24 GB GPU | **Devstral Small 2 (24B)** | ~14–15 GB | Mistral's agentic coding model for multi-file edits. Apache 2.0. |
| 64 GB RAM / 48 GB+ workstation | **Qwen4-35B-A3B** | ~35–37 GB (4-bit) | MoE with up to 1M context. Apache 2.0. |

### Concrete commands

Same port, same API — only the `-hf` tag changes, plus a `-c` for the bigger models. Start the tiny starter (what you already ran above):

:::os{mac linux}

```bash
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

:::

:::os{windows}

```powershell
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

:::

For an everyday 8–16 GB laptop, step up to Qwen3.5-4B. From here on, add `-c 16384`, or more for longer conversations, because without it `llama-server` sets aside memory for the model's whole context window before you send anything.

:::os{mac}

Without `-c`, that reservation was about 11.5 GB for Qwen3.5-4B on a 24 GB Mac instead of 3.8 GB, all taken from the memory your apps use. [Your Mac Is Not a GPU Server](/articles/your-mac-is-not-a-gpu-server/) explains why.

:::

:::os{linux}

Without `-c`, that reservation can take several extra gigabytes, all taken from the memory your apps use.

:::

:::os{windows}

Without `-c`, that reservation can take several extra gigabytes, all taken from the memory your apps use.

:::

:::os{mac linux}

```bash
llama-server -hf bartowski/Qwen_Qwen3.5-4B-GGUF:Q4_K_M --port 8080 -c 16384
```

:::

:::os{windows}

```powershell
llama-server -hf bartowski/Qwen_Qwen3.5-4B-GGUF:Q4_K_M --port 8080 -c 16384
```

:::

For a 32 GB machine or 24 GB GPU, try the dense coding pick or the MoE coder:

:::os{mac linux}

```bash
llama-server -hf bartowski/Qwen3.8-27B-GGUF:Q4_K_M --port 8080 -c 16384
```

```bash
llama-server -hf unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF:Q4_K_M --port 8080 -c 16384
```

:::

:::os{windows}

```powershell
llama-server -hf bartowski/Qwen3.8-27B-GGUF:Q4_K_M --port 8080 -c 16384
```

```powershell
llama-server -hf unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF:Q4_K_M --port 8080 -c 16384
```

:::

Because the HTTP API on `http://localhost:8080` stays identical, every script in [Apprentice Tutorial 7](/tutorials/chat-with-memory/) and the Journeyman assistant series works unchanged with any of these models. You swap the server command, not the Python.

> **Leaderboards move.** These picks are dated December 2026. Check Hugging Face's GGUF search and a current local-LLM leaderboard before you download a multi-gigabyte file, in case a newer release has taken the crown for your memory band.

Next: [Tutorial 7](/tutorials/chat-with-memory/) uses this server to build a chatbot that remembers the conversation, a tiny version of ChatGPT.
