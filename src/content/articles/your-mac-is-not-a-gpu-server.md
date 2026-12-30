---
title: Your Mac Is Not a GPU Server
description: Why llama-server slowed my M5 MacBook to a crawl when my first Python server never did, and what to run on Apple silicon instead.
pubDate: 2026-12-30
---

A few days ago, an agent helping me with this site started `llama-server` on my MacBook to try a small model as the news judge in the [Horizon tutorial](/tutorials/ai-news-radar-with-horizon/). Soon everything on the machine slowed down. The model was Qwen3.5-4B, a 2.8 GB file, and my laptop is an M5 with 24 GB of memory. The tiny Python server from [Apprentice · 5](/tutorials/python-api/) never did anything like that.

So is llama.cpp bad on a Mac? Mostly no. Its math is fast, and on the M5 it even uses the new hardware Apple added for AI. The trouble is its defaults, which assume the computer is a dedicated GPU server. A MacBook isn't one. Here's what I found, and what I'd run on an M5 MacBook instead.

<img
  class="woodcut-small"
  src="/images/mac-gpu-server-woodcut.jpg"
  alt="Woodcut of a cozy writer's study crowded by an oversized steam engine, its pipes and flywheel pushing books off the shelves beside a small writing desk"
  width="1024"
  height="576"
  decoding="async"
/>

## Two jobs inside every reply

Every reply from a language model happens in two phases.

**Reading the prompt**, called prefill, pushes your whole prompt through the model at once. It's a mountain of multiplications, so raw compute sets the speed. The M5 added a Neural Accelerator to each GPU core for exactly this math. (They're part of the GPU, not the separate Neural Engine.) In [Apple's tests on a 24 GB M5 MacBook Pro](https://machinelearning.apple.com/research/exploring-llms-mlx-m5), the wait for the first token was up to about four times shorter than on an M4.

**Writing the reply**, called decode, produces one token at a time, and every token reads the model's weights from memory again. Memory bandwidth sets the speed here, about 153 GB/s on the M5, and no software can beat it: tokens per second can't exceed the bandwidth divided by the bytes read for each token. A dense 12-billion-weight model at 4 bits reads about 7 GB per token, so it tops out around 20 tokens per second. A mixture-of-experts model like Qwen3.6 35B-A3B (35 billion weights in total, about 3 billion used per token) reads only about 2 GB per token, so its ceiling is closer to 70. That's why mixture-of-experts models are the sweet spot on a MacBook.

Keep those two phases in mind. They explain almost everything below.

## On a Mac, GPU memory is your memory

A PC with a graphics card has two pools of memory: the card's own VRAM and the system's RAM. llama.cpp grew up there. On a graphics card, reserving most of the VRAM up front is polite. Nothing else needs it, and a long conversation never runs out of room halfway through.

Apple silicon has one pool, shared by the CPU, the GPU and every app you have open. On my 24 GB MacBook, macOS lets the GPU use up to about 18 GB of it. When llama.cpp reserves "VRAM" on a Mac, it's reserving the memory your browser, your editor and macOS itself are using.

And by default it reserves a lot. Before you send a single message, `llama-server` sets aside room to remember the longest conversation the model supports, its whole context window. Its `--fit` setting, on by default, takes "the largest context that fits," as the [server docs](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) put it. I checked with `llama-fit-params`, a tool that comes with llama.cpp. It reads a model file's header and prints what `llama-server` would reserve, without loading the model. Here's what it reported for the command the agent ran, the same one [Apprentice · 6](/tutorials/llama-server/) suggested until I fixed it today:

- **Default:** about 11.5 GB. That's the 2.8 GB model plus 8 GB for a conversation of 262,144 tokens, Qwen3.5-4B's full context window.
- **With `-c 16384`:** about 3.8 GB, with room for a conversation of 16,384 tokens.

On top of that, `llama-server` can keep up to 8 GB more of recent prompts in RAM, and it holds on to everything until you stop it. A bigger model in my cache, LFM2.5-24B-A2B, would take about 16.4 GB by default, nearly all of what macOS lets the GPU have. Add a browser and an editor, and a 24 GB Mac runs out of memory, macOS starts swapping to disk, and everything crawls. That matches what I saw.

## Why my Python server felt better

The Python server from Apprentice · 5 was slower. It wrote about 31 tokens per second, against 145 for `llama-server` with the same small model. But it stayed out of the way:

- It ran the 0.5B model on the CPU. Hugging Face's transformers library leaves a model on the CPU unless you move it, so the GPU stayed free to draw the screen.
- The whole model took about 2 GB.
- It took memory for each conversation as the conversation grew, and let it go afterward. Nothing was reserved ahead of time.

On a laptop you also use for everything else, fast has to mean fast and polite.

## What MLX does differently

[MLX](https://github.com/ml-explore/mlx) is Apple's own machine learning framework, and [mlx-lm](https://github.com/ml-explore/mlx-lm) is its library for running language models. It was designed for unified memory, so it grows its memory as the conversation grows, the way my Python server did. It also supported the M5's Neural Accelerators early. For most of 2026, llama.cpp didn't use them on M5 Macs, because of a compiler setting that was only [fixed in September](https://github.com/ggml-org/llama.cpp/issues/27473). My Homebrew build has the fix.

Even with that fix, MLX reads long prompts faster. Independent tests on M5-generation Macs this fall found:

- MLX engines read long prompts 1.5 to 3.4 times faster than llama.cpp, and wrote at about the same speed ([knotkeep's eight-engine study](https://github.com/knotkeep/mac-inference-bench), on an M5 Ultra).
- On a 131,072-token prompt, MLX took 52.5 seconds and llama.cpp took 113.8 ([GeekByte](https://geekbyte.com/post/m5-max-128k-prompt-mlx-llama-cpp-qwen3-6/), on an M5 Max).
- On short prompts and at startup, llama.cpp was a little quicker ([edge0's summary](https://edge0.ai/blog/llama-cpp-vs-mlx)).

For agents, the long-prompt result is the one that counts. Every tool call sends the whole conversation back to the model, so an agent spends most of its time reading, not writing. Good engines cache what they've already read, but newer models make that harder. Ollama's [notes on its MLX engine](https://ollama.com/blog/mlx-performance) explain why in plain language.

Two caveats. MLX's 4-bit files and llama.cpp's `Q4_K_M` files aren't identical, so part of any gap comes from the file, not the engine. And speed isn't everything. In knotkeep's October run, the same model scored 88% on one engine and 52% on another, because of how each engine laid out the conversation and read the model's tool calls.

## What I'd run on an M5 MacBook

The good news is that you rarely have to pick MLX by hand anymore.

- **[Ollama](https://ollama.com/)** for most people. Since [version 0.40](https://github.com/ollama/ollama/releases/tag/v0.40.0) in September, it runs supported models, including Qwen3.5, Qwen3.6, Qwen3.8 and Gemma 4, on MLX by default on Apple silicon. It unloads a model after five idle minutes and speaks the OpenAI format at `http://localhost:11434/v1`.
- **mlx-lm** if you like Python, like the Apprentice tutorials. `pip install mlx-lm` puts it in the same virtual environment, it loads models from Hugging Face's [mlx-community](https://huggingface.co/mlx-community), and `mlx_lm.server` speaks the OpenAI format on port 8080, the same port our `llama-server` used. Replies stop at 512 tokens unless the request sets `max_tokens` or you start the server with a bigger `--max-tokens`. Check tool calls before you build on it: in knotkeep's November run, plain mlx-lm scored about 20% on DeepSeek-V4-Flash and gpt-oss-120B, which means tool calling was broken, while llama.cpp scored 97% and 85% on the same two.
- **[oMLX](https://github.com/jundot/omlx)** if you run coding agents against a local model all day. It saves its cache to the SSD, so when an agent circles back to an earlier point in a conversation, it doesn't wait for that part to be read again. It also caps its own memory below your total RAM.
- **[LM Studio](https://lmstudio.ai/)** if you'd rather click than type. It runs both MLX and GGUF models.

On a 24 GB Mac, I'd keep the model file under about 12 GB so the rest of the Mac has room. If you can give a model about 18 GB, a 30–35B mixture-of-experts model at 3 or 4 bits is the most capable thing that fits. I'd skip dense 27B models, which manage about 5 tokens per second on a base M5.

## When llama.cpp is still the right tool

I'm not giving up on llama.cpp. It ran every GGUF model in knotkeep's study, scoring between 83% and 99% on all of them, and no MLX engine loaded more than 9 of the 11 models. It offers the smallest quantizations for squeezing a bigger model into less memory. And on a PC with a graphics card, like the machine I built for a flight simulator, it's still my first choice.

On a Mac, just start it with laptop-friendly settings:

```bash
llama-server -hf bartowski/Qwen_Qwen3.5-4B-GGUF:Q4_K_M --port 8080 \
  -c 16384 -np 1 --cache-ram 2048 -ub 2048 --sleep-idle-seconds 300
```

- `-c 16384` reserves room for a 16,384-token conversation instead of the model's maximum.
- `-np 1` serves one conversation at a time instead of four.
- `--cache-ram 2048` caps the extra prompt cache in RAM at 2 GB instead of 8.
- `-ub 2048` reads the prompt in bigger chunks, which made a long prompt about 15% faster in one of GeekByte's tests.
- `--sleep-idle-seconds 300` unloads the model after five idle minutes and reloads it on the next request.

## Measure your own Mac

Benchmarks from someone else's Mac are a starting point, not an answer. Three numbers tell you what you need: how long you wait for the first token, how many tokens per second you get after that, and the memory pressure graph in Activity Monitor. If that graph turns yellow or red while a model is loaded, the settings are wrong for your Mac, whichever engine you use.

My Mac isn't a GPU server. It's the laptop I write, browse and run agents on, and the right local setup is the one that leaves room for all of that.
