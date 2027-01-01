---
title: Set up Python and look inside a model
description: Install Python, download a small Qwen model from Hugging Face, and look at the files inside the folder.
pubDate: 2026-12-24
order: 1
---

An AI **Large Language Model** (LLM) sounds mysterious and abstract until one is sitting in a folder on your own computer. This tutorial gets you there: set up Python, download a small real model, and look at the files inside. **Tokens**, the **Weights**, and a chat you can type into come next, each on their own. No cloud, no account.

The model is **Qwen2.5-0.5B-Instruct** from Hugging Face. It's free to use ([Apache 2.0]{tool:apache}), needs no account, and the download is about 1 GB. It's a modern **Transformer**. It runs on a normal laptop CPU with floating point operations. (Jensen Huang we will call you when we need you!)

**Hugging Face** ([huggingface.co](https://huggingface.co)) is often called the GitHub of AI. It hosts about 3.4 million models and 1.2 million datasets, each stored as a repository of files you can browse and download. The company also makes the open-source [Python]{tool:python} libraries most people use to run those models. We'll use it for two things:

- **The Hub**, to download Qwen's model files with the `hf` command.
- **`transformers`**, the library that loads those files and runs the model.

> **Side note: why millions of models?** The famous ones you use in apps, like Claude, ChatGPT and Gemini, aren’t on Hugging Face at all, because their weights are kept private. Most of them are open models and copies of them. A few companies release big base models, such as Meta’s Llama, Alibaba’s Qwen and Mistral, and then thousands of people upload their own versions: tuned for a language or a task, shrunk to run on smaller computers, or just experiments. Quite a few are tailored specifically for coding—trained heavily on source code to write, edit, and autocomplete programs. And many aren’t designed for chat at all, but for other jobs like generating images, transcribing speech, or translating between languages.

Everything here is meant to be typed, or copied and pasted into the terminal, by you. If you'd rather work through it with a coding agent, that's fine too. In a later tutorial I will describe how to create your own custom coding agent so maybe hold out for that fun and bootstrap your experience.

> **Side note: Copy to Command.** We have a Copy to Command feature: every command block has a Copy button, and script blocks create the file for you when pasted straight into the terminal, so you don't need to open a code editor.

---

## 1. Set up a folder

:::os{mac}

On a Mac, open [Terminal]{tool:terminal} to type the commands below.

:::

:::os{linux}

On Linux, open a terminal to type the commands below.

:::

:::os{windows}

On Windows, open PowerShell.

:::

> **You need Python 3.11 or newer.** The current `transformers` Python library won’t install on older versions. The commands below will not work with them.
>
> :::os{mac}
>
> A Mac already has Python, but it is version 3.9, and that is too old — the current `transformers` Python library won’t install on it. The commands below will not work with it.
>
> Install Homebrew first if `brew --version` does not work. [Homebrew]{tool:homebrew} asks for your Mac password and may install Xcode Command Line Tools, which takes a few minutes.
>
> ```bash
> /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
> ```
>
> On an Apple Silicon Mac, put `brew` on PATH for this and later Terminal windows:
>
> ```bash
> echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
> eval "$(/opt/homebrew/bin/brew shellenv)"
> ```
>
> Then install a newer Python in Terminal:
>
> ```bash
> brew install python@3.12
> ```
>
> That install is named `python3.12`. Use that name in the commands below. `python3` is still the old 3.9 until you turn on the virtual environment in the next step. After that, `python` means the new one.
>
> :::
>
> :::os{linux}
>
> Linux system Python is the `python3` command. Run:
>
> ```bash
> python3 --version
> ```
>
> If it says 3.11 or newer, type `python3` wherever this tutorial says `python3.12`. If it is older, install a newer Python from your distribution, then use that.
>
> :::
>
> :::os{windows}
>
> Windows has no real Python built in; typing `python` opens a Microsoft Store shortcut. You need Python 3.11 or newer for the current `transformers`; the winget command installs 3.12.
>
> Paste the install block below (or use the installer from [python.org](https://www.python.org/downloads/)). The install block reloads PATH, so you can stay in this window. Check it with `py -3.12 --version`:
>
> ```powershell
> py -3.12 --version
> ```
>
> If you see `py is not recognized` or `Python was not found; run without arguments to install from the Microsoft Store`, close PowerShell and open a **new** window. Ignore the Store message once real Python is installed.
>
> :::
>
> *Last updated January 1, 2027, when the current `transformers` was 5.27.1. Version requirements change, so check [pypi.org/project/transformers](https://pypi.org/project/transformers) if this step fails.*

:::os{mac}

```bash
mkdir syntax-lost
cd syntax-lost
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install huggingface_hub torch transformers
```

:::

:::os{linux}

```bash
mkdir syntax-lost
cd syntax-lost
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install huggingface_hub torch transformers
```

:::

:::os{windows}

Paste this. The last line reloads PATH so `py` works in this window:

```powershell
winget install --id Python.Python.3.12 --exact --source winget
winget install --id Microsoft.VCRedist.2015+.x64 --exact --source winget
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
```

PyTorch on Windows needs Microsoft's Visual C++ runtime; without it you get `DLL load failed while importing _C`.

`RemoteSigned` applies to your user only; downloaded scripts still need a signature.

Then paste:

```powershell
mkdir syntax-lost; cd syntax-lost
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install huggingface_hub torch transformers
```

If `py` is still not recognized, close PowerShell and open a new window, or create the venv with this, then continue from the activate line:

```powershell
& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" -m venv .venv
```

:::

A virtual environment (`.venv`) is a private folder of Python libraries for this project, so nothing gets installed into your system Python. `pip install --upgrade pip` updates pip itself first, because the copy that comes with a new virtual environment can be out of date.

### What the pip command does

**pip** is Python's package installer. It downloads packages from the Python Package Index ([pypi.org](https://pypi.org)), works out what else each package depends on, and installs everything into the active virtual environment.

:::os{mac linux}

That folder is `.venv/lib/python3.x/site-packages`.

:::

:::os{windows}

That folder is `.venv\Lib\site-packages`.

:::

Taking the command apart:

| Part | What it is |
|---|---|
| `pip install` | Download and install the packages that follow. |
| `huggingface_hub` | Hugging Face's client library for downloading models. It also installs the `hf` command we use in step 2. |
| `torch` | PyTorch, the math engine. It holds the tensors and does the matrix multiplications, on the CPU or a GPU. |
| `transformers` | Hugging Face's library of model architectures and tokenizers. It reads `config.json`, builds the 24 layers in PyTorch, and loads the numbers from `model.safetensors` into them. |

In short, `huggingface_hub` fetches the files, `transformers` knows how to wire them into a model, and `torch` does the arithmetic.

> **Fun fact: is this the real deal?** Yes. `torch`, short for PyTorch, was built at Facebook's AI lab (now Meta), and it's the same library Meta and much of the AI world use to train and run their models. The model's design is real too: Qwen is built almost exactly like Meta's Llama models, with the same kinds of tables, even under the same names (`q_proj`, `gate_proj` and so on) that you'll see in [Tutorial 3](/tutorials/open-the-weights/). The big difference is size: the largest Llama has 405 billion weights, about 820 times as many as ours, and its weights take up around 800 GB instead of 1 GB.

### What gets downloaded: wheel files

You asked for three packages, but pip installs 40, because each one needs others to work.

:::os{mac}

Here's the real install on a Mac with Python 3.12, trimmed (`...` marks the cuts):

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

:::

:::os{linux}

Here's the same install on Linux with Python 3.12, trimmed (`...` marks the cuts). Wheel names below are the 64-bit x86 builds:

```
$ pip install huggingface_hub torch transformers
Collecting torch
  Downloading torch-2.16.0-cp312-cp312-manylinux_2_28_x86_64.whl.metadata (29 kB)
Collecting transformers
  Downloading transformers-5.27.1-py3-none-any.whl.metadata (27 kB)
Collecting huggingface_hub
  Downloading huggingface_hub-2.8.0-py3-none-any.whl.metadata (16 kB)
Collecting click<9.0.0,>=8.4.2 (from huggingface_hub)
  Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
...
Collecting numpy>=1.17 (from transformers)
  Downloading numpy-2.5.5-cp312-cp312-manylinux_2_27_x86_64.manylinux_2_28_x86_64.whl.metadata (6.6 kB)
Collecting tokenizers<0.24.0,>=0.23.1 (from transformers)
  Downloading tokenizers-0.23.3-cp310-abi3-manylinux_2_17_x86_64.manylinux2014_x86_64.whl.metadata (9.8 kB)
...
Downloading torch-2.16.0-cp312-cp312-manylinux_2_28_x86_64.whl (547.2 MB)
Downloading transformers-5.27.1-py3-none-any.whl (14.0 MB)
...
Successfully installed ... huggingface_hub-2.8.0 ... numpy-2.5.5 ... tokenizers-0.23.3 ... torch-2.16.0 ... transformers-5.27.1 ...
```

:::

:::os{windows}

Here's the same install in PowerShell with Python 3.12, trimmed (`...` marks the cuts):

```
(.venv) PS C:\Users\you\syntax-lost> pip install huggingface_hub torch transformers
Collecting torch
  Downloading torch-2.16.0-cp312-cp312-win_amd64.whl.metadata (29 kB)
Collecting transformers
  Downloading transformers-5.27.1-py3-none-any.whl.metadata (27 kB)
Collecting huggingface_hub
  Downloading huggingface_hub-2.8.0-py3-none-any.whl.metadata (16 kB)
Collecting click<9.0.0,>=8.4.2 (from huggingface_hub)
  Downloading click-8.5.1-py3-none-any.whl.metadata (2.6 kB)
...
Collecting numpy>=1.17 (from transformers)
  Downloading numpy-2.5.5-cp312-cp312-win_amd64.whl.metadata (6.6 kB)
Collecting tokenizers<0.24.0,>=0.23.1 (from transformers)
  Downloading tokenizers-0.23.3-cp310-abi3-win_amd64.whl.metadata (10.1 kB)
...
Downloading torch-2.16.0-cp312-cp312-win_amd64.whl (132.2 MB)
Downloading transformers-5.27.1-py3-none-any.whl (14.0 MB)
...
Successfully installed ... huggingface_hub-2.8.0 ... numpy-2.5.5 ... tokenizers-0.23.3 ... torch-2.16.0 ... transformers-5.27.1 ...
```

:::

Things to notice:

- **pip plans before it downloads.** The `.metadata` lines are small files, a few kB each, that say what every package depends on. pip reads those first, works out a set of versions that fit together, and only then downloads the real packages.
- **`(from ...)` says why a package is there.** `numpy` and `tokenizers` came in because `transformers` needs them, and `click` because `huggingface_hub` does. That's how 3 packages became 40.

:::os{mac}

- **`torch` is most of the wait.** At 125 MB it took about 7 minutes on this connection.

:::

:::os{linux}

- **`torch` is most of the download.** The 64-bit x86 wheel on PyPI is 547.2 MB.

:::

:::os{windows}

- **`torch` is most of the download.** The Windows wheel on PyPI is 132.2 MB.

:::

Each `.whl` file is a **wheel**: a zip archive of a Python library. A library is code that other Python code imports (`import torch`), not a program you run on its own, though some also add commands, like `hf`. "Ready-built" means any compiling has already been done for your kind of machine, so pip just unzips it into `site-packages` with no build step. Inside is the library's folder (Python files, plus compiled machine code for packages like `torch`) and a small `.dist-info` folder listing its version and dependencies.

:::os{mac linux}

You can look for yourself with `unzip -l`. Put the wheel file name in place of `file.whl`:

```bash
unzip -l file.whl
```

:::

:::os{windows}

You can look for yourself with `tar -tf file.whl` in PowerShell. Put the wheel file name in place of `file.whl`:

```powershell
tar -tf file.whl
```

:::

The file name says what the wheel is built for:

:::os{mac}

| Wheel | Name | Version | Python | Compiled code | Platform |
|---|---|---|---|---|---|
| `huggingface_hub-2.8.0-py3-none-any.whl` | huggingface_hub | 2.8.0 | any Python 3 | none | any OS |
| `torch-2.16.0-cp312-cp312-macosx_14_0_arm64.whl` | torch | 2.16.0 | CPython 3.12 only | yes | macOS 14+ on Apple Silicon |
| `tokenizers-0.23.3-cp310-abi3-macosx_11_0_arm64.whl` | tokenizers | 0.23.3 | CPython 3.10 or newer | yes, one build for all of them (`abi3`) | macOS 11+ on Apple Silicon |

:::

:::os{linux}

| Wheel | Name | Version | Python | Compiled code | Platform |
|---|---|---|---|---|---|
| `huggingface_hub-2.8.0-py3-none-any.whl` | huggingface_hub | 2.8.0 | any Python 3 | none | any OS |
| `torch-2.16.0-cp312-cp312-manylinux_2_28_x86_64.whl` | torch | 2.16.0 | CPython 3.12 only | yes | Linux on 64-bit x86 |
| `tokenizers-0.23.3-cp310-abi3-manylinux_2_17_x86_64.manylinux2014_x86_64.whl` | tokenizers | 0.23.3 | CPython 3.10 or newer | yes, one build for all of them (`abi3`) | Linux on 64-bit x86 |

:::

:::os{windows}

| Wheel | Name | Version | Python | Compiled code | Platform |
|---|---|---|---|---|---|
| `huggingface_hub-2.8.0-py3-none-any.whl` | huggingface_hub | 2.8.0 | any Python 3 | none | any OS |
| `torch-2.16.0-cp312-cp312-win_amd64.whl` | torch | 2.16.0 | CPython 3.12 only | yes | Windows on 64-bit x86 |
| `tokenizers-0.23.3-cp310-abi3-win_amd64.whl` | tokenizers | 0.23.3 | CPython 3.10 or newer | yes, one build for all of them (`abi3`) | Windows on 64-bit x86 |

:::

:::os{mac}

`huggingface_hub` is plain Python, so one small wheel works on any computer. `torch` is mostly compiled math code, so it is large (125 MB) and there is a different wheel for each Python version and each kind of computer. `tokenizers` is compiled too, but one wheel works for Python 3.10 and every newer version.

:::

:::os{linux}

`huggingface_hub` is plain Python, so one small wheel works on any computer. `torch` is mostly compiled math code, so it is large (547.2 MB for the 64-bit x86 wheel) and there is a different wheel for each Python version and each kind of computer. `tokenizers` is compiled too, but one wheel works for Python 3.10 and every newer version.

:::

:::os{windows}

`huggingface_hub` is plain Python, so one small wheel works on any computer. `torch` is mostly compiled math code, so it is large (132.2 MB) and there is a different wheel for each Python version and each kind of computer. `tokenizers` is compiled too, but one wheel works for Python 3.10 and every newer version.

:::

pip only downloads versions that work with your Python. On Python 3.12 that is the current set: `huggingface_hub` 2.8.0, `torch` 2.16.0, and `transformers` 5.27.1.

:::os{mac}

On the Mac's built-in Python 3.9, pip can only find older versions. Those do not fit together, so the install gets stuck.

:::

:::os{linux}

If Linux system Python is 3.10 or older, pip can only find older versions. Those do not fit together, so the install gets stuck. Use Python 3.11 or newer.

:::

:::os{windows}

If you run an older Python (3.10 or below), pip can only find older versions that do not fit together. Use the 3.12 from winget.

:::



## 2. Download the model



```bash
hf download Qwen/Qwen2.5-0.5B-Instruct --local-dir ./Qwen2.5-0.5B-Instruct
```

:::os{mac}

The same `hf download` command works on Mac, Linux, and Windows.

:::

:::os{linux}

The same `hf download` command works in a Linux terminal.

:::

:::os{windows}

The same `hf download` command works in PowerShell.

:::



The download took about 8 seconds on a fast connection. You'll see a warning that you're sending unauthenticated requests to the HF Hub. That's fine; this model is public.

> **Side note: why not just use git?** You can: every Hugging Face model is a git repository, and `git clone https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct` works. But git was built for code, not gigabyte files. The big files are stored separately, so without an extra tool (Git LFS) you get small placeholder files instead of the weights, and with it, git keeps a second copy of every big file in its hidden `.git` folder. `hf` just downloads the latest files, fetches big ones in parallel pieces, picks up where it left off if your connection drops, and only grabs the changed parts when a model is updated. (That last trick comes from the `hf-xet` package pip installed in step 1.)



> Note: `--local-dir` puts the files in a folder you choose. Without it, `hf` stores them in its cache instead.
>
> :::os{mac linux}
>
> That cache is `~/.cache/huggingface`.
>
> :::
>
> :::os{windows}
>
> That cache is `C:\Users\<you>\.cache\huggingface`.
>
> :::



You get a folder, not an archive, so there's nothing to unzip:



:::os{mac linux}

```bash
ls -l Qwen2.5-0.5B-Instruct
```

:::

:::os{windows}

```powershell
ls Qwen2.5-0.5B-Instruct
```

:::

:::os{mac linux}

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

:::

:::os{windows}

```
Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a----          1/1/2027  12:00 AM           1519 .gitattributes
-a----          1/1/2027  12:00 AM          11343 LICENSE
-a----          1/1/2027  12:00 AM           4917 README.md
-a----          1/1/2027  12:00 AM            659 config.json
-a----          1/1/2027  12:00 AM            242 generation_config.json
-a----          1/1/2027  12:00 AM        1671839 merges.txt
-a----          1/1/2027  12:00 AM      988097824 model.safetensors
-a----          1/1/2027  12:00 AM        7031645 tokenizer.json
-a----          1/1/2027  12:00 AM           7305 tokenizer_config.json
-a----          1/1/2027  12:00 AM        2776833 vocab.json
```

:::



(There's also a hidden `.cache` folder that `hf` uses to track the download.)



Three kinds of files matter:



- **`config.json`**: the architecture, written as plain settings.

- **`tokenizer.json`, `vocab.json`, `merges.txt`**: the table that turns text into **Tokens** and back.

- **`model.safetensors`**: the **Weights**, 988,097,824 bytes (about 988 MB). This is the model, physically.



## 3. The architecture as plain settings



:::os{mac linux}

```bash
cat Qwen2.5-0.5B-Instruct/config.json
```

:::

:::os{windows}

```powershell
cat Qwen2.5-0.5B-Instruct\config.json
```

:::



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



> **Side note: who reads this file?** The `transformers` library does, when a script loads the model with `AutoModelForCausalLM.from_pretrained(...)` (you'll see that line in [Tutorial 3](/tutorials/open-the-weights/) and [Tutorial 4](/tutorials/a-simple-chat/)). It uses `config.json` as a blueprint, in three moves:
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

Next: [Tutorial 2](/tutorials/tokens/) is how text becomes the numbers this model reads.

