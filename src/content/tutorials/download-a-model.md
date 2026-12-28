---
title: Understand models, tokens, and inference all in Python.
description: Download a small Qwen model from Hugging Face, open its weights and tokenizer, and run it locally — first one token at a time, then in a simple chat.
pubDate: 2026-12-24
order: 1
---

<div class="road-note">
<img src="/images/callouts/long-road-castle.jpg" alt="Woodcut of a long road leading to a castle" width="1024" height="1024" />
<p>This first tutorial is long, and it isn't easy. I highly recommend you go deep on it before anything else. I didn't split it up because the pieces belong together: when you come out the other side, the fundamentals of an LLM and of inference should feel comfortable.</p>
</div>

An AI **Large Language Model** (LLM) sounds mysterious and abstract until you interact with one sitting right there in a folder on your own computer. **Tokens** can seem equally as mysterious: a cost you pay for that shows up in the financial reports of Nvidia, SpaceX and Anthropic. So let's download a small, real LLM, open its files to see that it's really just named tables of numbers, called **Weights**, and run it on our own laptop: first by hand, watching it write an answer one token at a time, then in a simple chat you can type into. No cloud, no account, about 30 minutes.

The model is **Qwen2.5-0.5B-Instruct** from Hugging Face. It's free to use ([Apache 2.0]{tool:apache}), needs no account, and the download is about 1 GB. It's a modern **Transformer**. It runs on a normal laptop CPU with floating point operations. (Jensen Huang we will call you when we need you!)

**Hugging Face** ([huggingface.co](https://huggingface.co)) is often called the GitHub of AI. It hosts about 3.4 million models and 1.2 million datasets, each stored as a repository of files you can browse and download. The company also makes the open-source [Python]{tool:python} libraries most people use to run those models. We'll use it for two things:

- **The Hub**, to download Qwen's model files with the `hf` command.
- **`transformers`**, the library that loads those files and runs the model.

> **Side note: why millions of models?** The famous ones you use in apps, like Claude, ChatGPT and Gemini, aren’t on Hugging Face at all, because their weights are kept private. Most of them are open models and copies of them. A few companies release big base models, such as Meta’s Llama, Alibaba’s Qwen and Mistral, and then thousands of people upload their own versions: tuned for a language or a task, shrunk to run on smaller computers, or just experiments. Quite a few are tailored specifically for coding—trained heavily on source code to write, edit, and autocomplete programs. And many aren’t designed for chat at all, but for other jobs like generating images, transcribing speech, or translating between languages.

Everything here is meant to be typed yourself. If you'd rather work through it with a coding agent, that's fine too. In a later tutorial I will describe how to create your own custom coding agent so maybe hold out for that fun and bootstrap your experience.

---

## 1. Set up a folder

On a Mac, open [Terminal]{tool:terminal} to type the commands below.

> **You need Python 3.11 or newer**, because the current `transformers` Python library won’t install on anything older. On a Mac, don't use the `python3` that comes with macOS: it's Python 3.9, and pip gets stuck trying old library versions that don't fit together. Install a current Python with `brew install python@3.12`. Homebrew installs it as `python3.12`, so plain `python3` still means the old 3.9 until you're inside the virtual environment. On Linux, check `python3 --version`, and if it's 3.11 or newer, type `python3` wherever this says `python3.12`.
>
> *Last updated December 24, 2026, when the current `transformers` was 5.27.1. Version requirements change, so check [pypi.org/project/transformers](https://pypi.org/project/transformers) if this step fails.*

```bash
mkdir qwen-tutorial
cd qwen-tutorial
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install huggingface_hub torch transformers
```

A virtual environment (`.venv`) is a private folder of Python libraries for this project, so nothing gets installed into your system Python. `pip install --upgrade pip` updates pip itself first, because the copy that comes with a new virtual environment can be out of date.

### What the pip command does

**pip** is Python's package installer. It downloads packages from the Python Package Index ([pypi.org](https://pypi.org)), works out what else each package depends on, and installs everything into the active virtual environment, under `.venv/lib/python3.x/site-packages`.

Taking the command apart:

| Part | What it is |
|---|---|
| `pip install` | Download and install the packages that follow. |
| `huggingface_hub` | Hugging Face's client library for downloading models. It also installs the `hf` command we use in step 2. |
| `torch` | PyTorch, the math engine. It holds the tensors and does the matrix multiplications, on the CPU or a GPU. |
| `transformers` | Hugging Face's library of model architectures and tokenizers. It reads `config.json`, builds the 24 layers in PyTorch, and loads the numbers from `model.safetensors` into them. |

In short, `huggingface_hub` fetches the files, `transformers` knows how to wire them into a model, and `torch` does the arithmetic.

> **Fun fact: is this the real deal?** Yes. `torch`, short for PyTorch, was built at Facebook's AI lab (now Meta), and it's the same library Meta and much of the AI world use to train and run their models. The model's design is real too: Qwen is built almost exactly like Meta's Llama models, with the same kinds of tables, even under the same names (`q_proj`, `gate_proj` and so on) that you'll see in step 5. The big difference is size: the largest Llama has 405 billion weights, about 820 times as many as ours, and its weights take up around 800 GB instead of 1 GB.

### What gets downloaded: wheel files

You asked for three packages, but pip installs 40, because each one needs others to work. Here's the real install on a Mac with Python 3.12, trimmed (`...` marks the cuts):

```
$ pip install huggingface_hub torch transformers
Collecting torch
  Downloading torch-2.16.0-cp312-cp312-macosx_14_0_arm64.whl.metadata (29 kB)
Collecting transformers
  Downloading transformers-5.27.1-py3-none-any.whl.metadata (27 kB)
Collecting huggingface_hub
  Downloading huggingface_hub-2.8.0-py3-none-any.whl.metadata (16 kB)
Collecting click<9.0.0,>=8.4.2 (from huggingface_hub)
  Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
...
Collecting numpy>=1.17 (from transformers)
  Downloading numpy-2.5.5-cp312-cp312-macosx_14_0_arm64.whl.metadata (6.6 kB)
Collecting tokenizers<0.24.0,>=0.23.1 (from transformers)
  Downloading tokenizers-0.23.3-cp310-abi3-macosx_11_0_arm64.whl.metadata (9.8 kB)
...
Downloading torch-2.16.0-cp312-cp312-macosx_14_0_arm64.whl (125.0 MB)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 125.0/125.0 MB 276.3 kB/s  0:06:52
Downloading transformers-5.27.1-py3-none-any.whl (14.0 MB)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ 14.0/14.0 MB 245.4 kB/s  0:01:01
...
Successfully installed MarkupSafe-3.0.4 annotated-doc-0.0.7 ... huggingface_hub-2.8.0 ... numpy-2.5.5 ... tokenizers-0.23.3 ... torch-2.16.0 tqdm-4.70.2 transformers-5.27.1 ...
```

Things to notice:

- **pip plans before it downloads.** The `.metadata` lines are small files, a few kB each, that say what every package depends on. pip reads those first, works out a set of versions that fit together, and only then downloads the real packages.
- **`(from ...)` says why a package is there.** `numpy` and `tokenizers` came in because `transformers` needs them, and `click` because `huggingface_hub` does. That's how 3 packages became 40.
- **`torch` is most of the wait.** At 125 MB it took about 7 minutes on this connection.

Each `.whl` file is a **wheel**: a zip archive of a Python library. A library is code that other Python code imports (`import torch`), not a program you run on its own, though some also add commands, like `hf`. "Ready-built" means any compiling has already been done for your kind of machine, so pip just unzips it into `site-packages` with no build step. Inside is the library's folder (Python files, plus compiled machine code for packages like `torch`) and a small `.dist-info` folder listing its version and dependencies. You can look for yourself with `unzip -l`. The file name says what the wheel is built for:

| Wheel | Name | Version | Python | Compiled code | Platform |
|---|---|---|---|---|---|
| `huggingface_hub-2.8.0-py3-none-any.whl` | huggingface_hub | 2.8.0 | any Python 3 | none | any OS |
| `torch-2.16.0-cp312-cp312-macosx_14_0_arm64.whl` | torch | 2.16.0 | CPython 3.12 only | yes | macOS 14+ on Apple Silicon |
| `tokenizers-0.23.3-cp310-abi3-macosx_11_0_arm64.whl` | tokenizers | 0.23.3 | CPython 3.10 or newer | yes, one build for all of them (`abi3`) | macOS 11+ on Apple Silicon |

`huggingface_hub` is plain Python, so one small wheel works everywhere. `torch` is mostly compiled C++ math code, so it's 125 MB and has a separate wheel for each Python version and platform. `tokenizers` is compiled too (it's written in Rust), but it's built against Python's stable interface, `abi3`, so one wheel covers Python 3.10 and every version after it.

pip only picks releases that support your Python version. On Python 3.12 that's the newest of everything: `huggingface_hub` 2.8.0, `torch` 2.16.0 and `transformers` 5.27.1, the same versions the Linux test machine got on Python 3.13. On macOS's built-in Python 3.9, pip could only choose older versions that don't fit together, and it got stuck trying one after another.



## 2. Download the model



```bash
hf download Qwen/Qwen2.5-0.5B-Instruct --local-dir ./Qwen2.5-0.5B-Instruct
```



The download took about 8 seconds on a fast connection. You'll see a warning that you're sending unauthenticated requests to the HF Hub. That's fine; this model is public.

> **Side note: why not just use git?** You can: every Hugging Face model is a git repository, and `git clone https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct` works. But git was built for code, not gigabyte files. The big files are stored separately, so without an extra tool (Git LFS) you get small placeholder files instead of the weights, and with it, git keeps a second copy of every big file in its hidden `.git` folder. `hf` just downloads the latest files, fetches big ones in parallel pieces, picks up where it left off if your connection drops, and only grabs the changed parts when a model is updated. (That last trick comes from the `hf-xet` package pip installed in step 1.)



> Note: `--local-dir` puts the files in a folder you choose. Without it, `hf` stores them in its cache under `~/.cache/huggingface` instead.



You get a folder, not an archive, so there's nothing to unzip:



```bash
ls -l Qwen2.5-0.5B-Instruct
```

```
-rw-r--r-- 1 box box 1519 .gitattributes
-rw-r--r-- 1 box box 11343 LICENSE
-rw-r--r-- 1 box box 4917 README.md
-rw-r--r-- 1 box box 659 config.json
-rw-r--r-- 1 box box 242 generation_config.json
-rw-r--r-- 1 box box 1671839 merges.txt
-rw-r--r-- 1 box box 988097824 model.safetensors
-rw-r--r-- 1 box box 7031645 tokenizer.json
-rw-r--r-- 1 box box 7305 tokenizer_config.json
-rw-r--r-- 1 box box 2776833 vocab.json
```



(There's also a hidden `.cache` folder that `hf` uses to track the download.)



Three kinds of files matter:



- **`config.json`**: the architecture, written as plain settings.

- **`tokenizer.json`, `vocab.json`, `merges.txt`**: the table that turns text into **Tokens** and back.

- **`model.safetensors`**: the **Weights**, 988,097,824 bytes (about 988 MB). This is the model, physically.



## 3. The architecture as plain settings



```bash
cat Qwen2.5-0.5B-Instruct/config.json
```



```json
{
"architectures": [
"Qwen2ForCausalLM"
],
"attention_dropout": 0.0,
"bos_token_id": 151643,
"eos_token_id": 151645,
"hidden_act": "silu",
"hidden_size": 896,
"initializer_range": 0.02,
"intermediate_size": 4864,
"max_position_embeddings": 32768,
"max_window_layers": 21,
"model_type": "qwen2",
"num_attention_heads": 14,
"num_hidden_layers": 24,
"num_key_value_heads": 2,
"rms_norm_eps": 1e-06,
"rope_theta": 1000000.0,
"sliding_window": 32768,
"tie_word_embeddings": true,
"torch_dtype": "bfloat16",
"transformers_version": "4.43.1",
"use_cache": true,
"use_sliding_window": false,
"vocab_size": 151936
}
```



> **Side note: who reads this file?** The `transformers` library does, when a script loads the model with `AutoModelForCausalLM.from_pretrained(...)` (you'll see that line in steps 6 and 7). It uses `config.json` as a blueprint, in three moves:
>
> 1. **Pick the code.** `"architectures": ["Qwen2ForCausalLM"]` tells it which model design to use.
> 2. **Build an empty model.** The sizes (24 layers, 896 numbers per token, 14 heads, and so on) tell it how many tables to create and how big each one is.
> 3. **Fill it in.** It pours the numbers from `model.safetensors` into those empty tables, matching them by name.
>
> A few settings, like the end-of-text token number, are also used while the model runs. Without this file, the weights would just be a pile of numbers with no instructions for how they fit together.

Reading it against the glossary:



| Setting | Value | What it means |
|---|---|---|
| `architectures` | `Qwen2ForCausalLM` | The kind of model: a Qwen 2 Transformer that predicts the next token. |
| `num_hidden_layers` | 24 | The model is a stack of 24 layers, and your text passes through every one in turn. |
| `hidden_size` | 896 | Inside the model, each token is a list of 896 numbers. |
| `vocab_size` | 151,936 | The number of different tokens the model knows. |
| `num_attention_heads` | 14 | Each layer looks at how the tokens relate in 14 separate ways at once, using **Attention**. |
| `num_key_value_heads` | 2 | Those 14 heads share just 2 sets of the data they look up (called keys and values), which saves memory. |
| `intermediate_size` | 4,864 | Each layer briefly expands every token to 4,864 numbers to process it, then shrinks it back to 896. |
| `max_position_embeddings` | 32,768 | The **Context window**: the most tokens the model can look at in one go. |
| `torch_dtype` | `bfloat16` | Each weight is stored as a 16-bit number, which takes 2 bytes. |
| `tie_word_embeddings` | `true` | The same table turns tokens into numbers on the way in and back into tokens on the way out, so it's only stored once. |

> **Key fact: the context window.** "32k context" is a term you'll hear a lot, and this is where it comes from: `max_position_embeddings` is 32,768, so this model can work with up to 32,768 tokens at once, roughly 24,000 words or about 50 pages. That limit covers everything in the conversation: the hidden instructions, your prompt and the answer (up to 8,192 tokens of answer, says Qwen's model card). Within it, every token can look back at every token before it, which is how a word at the end of a long document can connect to something near the start. Bigger windows aren't free, though: comparing every token with all the others gets slow and memory-hungry as the text grows. For comparison, as of December 2026, OpenAI's flagship GPT-6.3 Astra handles about 1,050,000 tokens and xAI's Grok 4.7 handles 500,000, roughly 32 and 15 times as much.



## 4. Tokens: how text becomes numbers

The model only sees numbers. `tokenizer.json` is the translation table: it maps every token to an ID, so your prompt becomes IDs on the way in and the model's output becomes text on the way out.

`tokenizer.json` is readable in a text editor, though it's 7 MB. It starts like this:

```json
{
"version": "1.0",
"truncation": null,
"padding": null,
"added_tokens": [
{
"id": 151643,
"content": "<|endoftext|>",
"single_word": false,
...
},
{
"id": 151644,
"content": "<|im_start|>",
...
```

The tokenizer knows two kinds of tokens:

- **Regular tokens**, 151,643 of them (IDs 0 to 151,642). These are pieces of text: whole words, parts of words, punctuation. The list was built from a huge sample of text, so common words get a token of their own and rare ones are split into pieces.
- **Special tokens**, 22 more (IDs 151,643 to 151,664). These never appear in ordinary text; they work as markers. `<|im_start|>` (151644) and `<|im_end|>` (151645) mark where a chat message begins and ends, and `<|fim_prefix|>` and its siblings are for fill-in-the-middle autocomplete, which we'll use in Tutorial 2.

That's 151,665 tokens. The model's embedding table (one row of 896 numbers per token, see step 5) has 151,936 rows. The 271 extra rows come from rounding up to a multiple of 128, a size GPUs handle faster, and they're never used.

### Let's look at how it works: the word "Syntax"

First, a definition. A token is a **piece** of text: a whole word, part of a word, or a punctuation mark. Everything that goes into the model is cut into these pieces, not just your prompt but also the hidden system instructions and the rest of the conversation, and everything the model writes comes out as pieces too.

Why pieces and not whole words? No list could hold every possible word (think of names, typos and code), so the tokenizer keeps about 150,000 reusable pieces instead: common words whole, rarer words in parts.

Turning text into numbers takes two steps, and `tokenizer.json` holds a list for each:

1. **Cut the text into pieces.** A list called **merges** says which letters to join into bigger pieces.
2. **Swap each piece for its number.** A list called the **vocabulary** gives every piece its number.

Let's follow the word "Syntax" through both.

**Step 1: Cut the text into pieces**

The tokenizer starts with one piece per letter and glues neighbors together, step by step, until nothing more can be glued. The merges are the rules for what to glue. Each one is a pair of pieces. Here's a bit of the list as it appears in the file; only the marked line matters for "Syntax":

```
      "ĠS id",
      "S yntax",      ← look at this!
      "ĠW ritten",
```

`"S yntax"` means: if `S` is right next to `yntax`, glue them into `Syntax`. (`Ġ` is how the file writes a space.)

The merges were learned from a huge sample of text, one at a time: find the pair of neighbors that shows up most often, glue it everywhere, and repeat, 151,387 times. They're stored in the order they were learned. The first ones are pairs you see constantly, like two spaces in a row, `i n` and `e r`. The later ones build longer, rarer pieces.

At each step, the tokenizer looks at every pair of neighbors and glues the pair whose merge was learned earliest. "Syntax" takes five steps:

```
Pieces           Merge used (position in the list)
S y n t a x      start: one piece per letter
S y nt a x       #150     n + t
S y nt ax        #450     a + x
S y ntax         #8586    nt + ax
S yntax          #13406   y + ntax
Syntax           #33634   S + yntax
```

Careful: the `#` numbers are positions in the merges list, not the numbers the model sees. The finished piece `Syntax` gets its own number from the vocabulary, in Step 2.

**Step 2: Swap each piece for its number**

Now the tokenizer looks each piece up in the vocabulary. Search `tokenizer.json` for `"Syntax"` and you'll find it here:

```
      "ĠSid": 33889,
      "Syntax": 33890,      ← this one
      "ĠWritten": 33891,
```

So "Syntax" becomes the number 33890. A space in front or a capital letter makes a different piece with a different number, so one word has four versions:

| Text | Piece | Number |
|---|---|---|
| `Syntax` | `Syntax` | 33890 |
| ` Syntax` | `ĠSyntax` | 32117 |
| `syntax` | `syntax` | 56193 |
| ` syntax` | `Ġsyntax` | 19482 |

**Step 3: The round trip**

That's the whole job. When you type "Syntax Lost", the tokenizer cuts it into `Syntax` and `ĠLost`, and the model receives just two numbers: `[33890, 27252]`. On the way out it runs in reverse: the model picks 33890, and the tokenizer looks it up and gets "Syntax". The script below tries it on a few examples. Watch what happens to `Syntax` when it comes after a space.

> **Running the scripts.** Save each one in your `qwen-tutorial` folder, check that your prompt starts with `(.venv)`, and run it with `python`. After each script we show what your command line will look like and the output you should see. The `$` stands for your prompt, so don't type it.

Save this as `show_tokens.py` to see the tokenizer at work:

```python
from transformers import AutoTokenizer

tok = AutoTokenizer.from_pretrained("Qwen2.5-0.5B-Instruct")

for s in ["Hello, Syntax Lost!", "Programming is fun again"]:
    ids = tok.encode(s)
    print(repr(s), ids, [tok.decode([i]) for i in ids])
```

```bash
python show_tokens.py
```

```
'Hello, Syntax Lost!' [9707, 11, 32117, 27252, 0] ['Hello', ',', ' Syntax', ' Lost', '!']
'Programming is fun again' [45719, 374, 2464, 1549] ['Programming', ' is', ' fun', ' again']
```

Here `Syntax` comes after a space, so it's the piece `ĠSyntax`, number 32117, not `Syntax`, 33890: the same word, a different piece, just like the table above. When it decodes, the tokenizer turns the `Ġ` back into a space, which is why the output shows `' Syntax'`. In the second line, every word is a single piece, and each one after the first carries its space with it: `' is'`, `' fun'`, `' again'`.

### Let's PUT THE TOKENS TO WORK

The model doesn't see your question on its own. Chat models expect the conversation wrapped in a template. Ask "What is a syntax error? Answer in one sentence." and the text actually sent to the model is:

```
<|im_start|>system
You are Qwen, created by Alibaba Cloud. You are a helpful assistant.<|im_end|>
<|im_start|>user
What is a syntax error? Answer in one sentence.<|im_end|>
<|im_start|>assistant
```

That's 40 tokens. The trailing `<|im_start|>assistant` tells the model it's its turn to write.



## 5. Open the weights with plain Python

These are the weights you hear about in the news. When a company "releases the weights" of a model, as Meta, DeepSeek and Alibaba (Qwen's maker) have done, it publishes a file like this one. When a model is closed, like ChatGPT, Claude or Gemini, the company keeps that file private. Training is the expensive part: weeks or months of computing to find the right value for every number. The file is the result.

The weights are just numbers, about 494 million of them here, arranged into tables. Printing the numbers themselves wouldn't tell you much, so we'll read the file's table of contents instead. It lists every table with its name, which says where it sits in the model, and its size in rows and columns.

All of this model's weights are in that one file, `model.safetensors`. The other files hold settings and the tokenizer, not weights. Bigger models split their weights across several `.safetensors` files, and some older models use PyTorch `.bin` files instead. That's where the "safe" in the name comes from. A `.bin` file is saved in a Python format called pickle, which can include instructions to run any code, so a booby-trapped model could install malware the moment you load it, before you've even used it. A `.safetensors` file can't do that, because it holds no instructions at all: just a table of contents, written as JSON, followed by the raw numbers. That's also why plain Python can read it without any AI libraries. Save this as `inspect_weights.py`:

```python
import json, struct, math

f = open("Qwen2.5-0.5B-Instruct/model.safetensors", "rb")
n = struct.unpack("<Q", f.read(8))[0]  # header length, 8-byte little-endian int
header = json.loads(f.read(n))

count = 0
total = 0
for name, t in header.items():
    if name == "__metadata__":
        continue
    params = math.prod(t["shape"])
    count += 1
    total += params
    print(f'{name:45} {t["dtype"]:5} {str(t["shape"])}')

print()
print(f"header length: {n} bytes")
print(f"metadata: {header.get('__metadata__')}")
print(f"tensors: {count}")
print(f"parameters stored: {total:,}")
```



```bash
python inspect_weights.py
```

```
model.embed_tokens.weight                     BF16  [151936, 896]
model.layers.0.input_layernorm.weight         BF16  [896]
model.layers.0.mlp.down_proj.weight           BF16  [896, 4864]
model.layers.0.mlp.gate_proj.weight           BF16  [4864, 896]
model.layers.0.mlp.up_proj.weight             BF16  [4864, 896]
model.layers.0.post_attention_layernorm.weight BF16  [896]
model.layers.0.self_attn.k_proj.bias          BF16  [128]
model.layers.0.self_attn.k_proj.weight        BF16  [128, 896]
model.layers.0.self_attn.o_proj.weight        BF16  [896, 896]
model.layers.0.self_attn.q_proj.bias          BF16  [896]
model.layers.0.self_attn.q_proj.weight        BF16  [896, 896]
model.layers.0.self_attn.v_proj.bias          BF16  [128]
model.layers.0.self_attn.v_proj.weight        BF16  [128, 896]
model.layers.1.input_layernorm.weight         BF16  [896]
...
model.layers.9.self_attn.v_proj.bias          BF16  [128]
model.layers.9.self_attn.v_proj.weight        BF16  [128, 896]
model.norm.weight                             BF16  [896]

header length: 32280 bytes
metadata: {'format': 'pt'}
tensors: 290
parameters stored: 494,032,768
```

**Why look at these?** These 290 tables are the whole model. Everything it learned in training is stored in them. Here's how they're used when you send a prompt:

1. **Look up each token.** Each token's number points to a row in the first table, `embed_tokens`. "Syntax" is token 33890, so the model takes row 33890: a list of 896 numbers that describes that token.
2. **Pass the numbers through 24 layers.** At the start, each token's numbers describe that token on its own. In "What is a syntax error?", the numbers for ` error` could mean any kind of error. Each layer (`layers.0` to `layers.23`) uses its own tables to update every token's numbers with information from the tokens before it. Because ` syntax` comes right before ` error`, the numbers for ` error` gradually come to mean a programming syntax error, not just any error. Each layer adds a little more, and after all 24, the numbers for the last token hold what the model needs to decide what comes next.
3. **Score the next token.** The model compares the last token's final numbers with every token in its vocabulary and gives each one a score. The highest score is the next token.

That's one round of **inference**. To write a whole reply, the model adds that token to the text and runs through all the tables again, which is exactly what you'll watch in step 6. So there are many tables because the work is split into many small steps, and each step has its own.

> **Side note: what one line means.** Take `model.embed_tokens.weight  BF16  [151936, 896]`. The first part is the table's name, `BF16` means each number is stored in 16 bits (2 bytes), and `[151936, 896]` is its size: 151,936 rows of 896 numbers, one row per token.



## 6. Watch inference happen, one token at a time



Now let's run the model ourselves and watch it write, one token at a time. The script asks the same question as above, then repeats one simple step in a loop:

1. Show the model all the text so far.
2. The model gives each of the 151,936 tokens it knows a score: how likely that token is to come next.
3. Take the token with the highest score and add it to the end of the text.
4. Repeat, until the top token is `<|im_end|>`, which means "I'm done".

Here's how it starts. In round 1 the text is just your question, and the top-scoring token is `A`. In round 2 the text is your question plus `A`, and the top token is ` syntax`. In round 3 it's ` error`. Each round builds on everything before it, and that's how a whole answer appears.

Save this as `token_loop.py`:



```python
import time, torch
from transformers import AutoTokenizer, AutoModelForCausalLM

name = "Qwen2.5-0.5B-Instruct"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32)

text = tok.apply_chat_template(
    [{"role": "user", "content": "What is a syntax error? Answer in one sentence."}],
    tokenize=False, add_generation_prompt=True)
ids = tok(text, return_tensors="pt").input_ids
print("prompt tokens:", ids.shape[1])

start = time.time()
with torch.no_grad():
    for step in range(60):
        logits = model(ids).logits[0, -1]               # give every token a score
        nxt = torch.argmax(logits)                      # take the top-scoring token
        if nxt.item() == tok.eos_token_id: break        # stop if it means "I'm done"
        ids = torch.cat([ids, nxt.view(1, 1)], dim=1)   # add it to the text for the next round
        print(f"{step+1:3} {nxt.item():6} {tok.decode([nxt])!r}")

print("\n" + tok.decode(ids[0], skip_special_tokens=True))
print(f"generated in {time.time()-start:.1f}s")
```



That loop is **inference**. It's how every chatbot writes its answers: one token at a time.



Real output on a Mac (the start and end of the 37 lines):

```bash
python token_loop.py
```

```
prompt tokens: 40
  1     32 'A'
  2  19482 ' syntax'
  3   1465 ' error'
  4  13666 ' occurs'
  5    979 ' when'
...
 33  15114 ' incorrect'
 34    476 ' or'
 35  32143 ' incomplete'
 36   7600 ' instruction'
 37     13 '.'

system
You are Qwen, created by Alibaba Cloud. You are a helpful assistant.
user
What is a syntax error? Answer in one sentence.
assistant
A syntax error occurs when a programming language interpreter encounters a part of the code that is not properly formatted or follows the rules of the programming language, resulting in an incorrect or incomplete instruction.
generated in 3.6s
```

**What the last part of the output is.** After the loop, the last `print` line turns all the tokens back into text, so you see the whole conversation at once. To the model, a conversation is just one long piece of text with labels in it: `system` marks the hidden instructions, `user` marks your question, and `assistant` marks where the answer goes. The model doesn't really "reply". It just continues the text after `assistant`. (The special markers `<|im_start|>` and `<|im_end|>` from step 4 are hidden here, so only the labels show.)

Things worth noticing:

- **It knew when to stop.** After 37 tokens the model picked `<|im_end|>`, its "I'm done" token, so the loop ended by itself, and it kept to one sentence.
- **You've seen token 2 before.** ` syntax`, with its space, is 19482, the same number as in the table in step 4.
- **It's a decent answer from a small model.** The wording is a little clumsy, but it explains the cause correctly: code that isn't formatted properly or doesn't follow the language's rules. Don't count on that every time, though. Small models can give confident, fluent answers that are simply wrong, which is called a **hallucination**, so it's worth checking what they say.
- **It's slow on purpose.** 37 tokens took 3.6 seconds on this Mac's CPU, because the loop re-reads the whole text at every step. That keeps the code simple, but real servers save the earlier work instead of redoing it.



## 7. Chat with it

Let's finish with a simple chat you can type into. Save this as `chat.py`:



```python
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

name = "Qwen2.5-0.5B-Instruct"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32)

while True:
    try:
        prompt = input("\nYou: ")
    except EOFError:
        break
    if not prompt.strip():
        continue
    text = tok.apply_chat_template([{"role": "user", "content": prompt}],
                                   tokenize=False, add_generation_prompt=True)
    ids = tok(text, return_tensors="pt").input_ids
    with torch.no_grad():
        out = model.generate(ids, max_new_tokens=200, do_sample=False)
    reply = tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)
    print("Model:", reply)
```



Here `model.generate()` runs the same loop as step 6 for us, and stops on its own at `<|im_end|>`. `do_sample=False` always picks the most likely token, so you get the same answer every time.



```bash
python chat.py
```

````text
You: What is a transformer in AI? Answer in two sentences.

Model: A transformer is an advanced type of neural network architecture designed to handle sequential data and improve the efficiency and accuracy of natural language processing tasks. It consists of multiple layers that process input sequences through self-attention mechanisms, allowing for more complex and context-aware representations of text or other types of data.

You: Write a Python one-liner that reverses a string.

Model: Certainly! Here's a simple Python function to reverse a given string:

```python
def reverse_string(s):
    return s[::-1]

# Example usage:
original_string = "Hello, World!"
reversed_string = reverse_string(original_string)
print(reversed_string) # Output: "!dlroW ,olleH"
```

This function uses Python's slicing feature (`s[::-1]`) which creates a new string with the characters of `s` in reverse order.
````



**It's all free.** Everything in this tutorial runs on your own computer, so there's no account, no API key and no bill per token. The only cost is the electricity your laptop uses while it works, a few seconds of power per answer. Your prompts also never leave your machine. The trade-off is that a 0.5B model is far smaller than the ones behind the big services, so its answers are simpler and it makes more mistakes.



## What you've seen



- A **Model** is two things on disk: the code that runs it, and a file of **Weights**. You opened that file and listed all 290 tensors.

- Text becomes **Tokens**, numbers from a vocabulary of 151,936, looked up in the embedding table.

- The **Transformer** is 24 layers of **Attention** and feed-forward matrices, each token carried as 896 numbers.

- **Inference** is a loop: predict the next token, append it, repeat, until the model emits `<|im_end|>` or you hit a limit.

- The same model can sit behind different programs, like the chat loop in step 7. What changes is the program calling it.

- It all runs locally and for free: no per-token bill, just the electricity your computer uses.



Next: [Tutorial 2](/tutorials/python-api/) puts the model behind a tiny HTTP API in Python. Then [Tutorial 3](/tutorials/llama-server/) makes that API fast with `llama-server`.
