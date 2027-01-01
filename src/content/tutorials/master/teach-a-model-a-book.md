---
title: 'Teach a model a book: fine-tune Qwen on Paradise Lost'
description: >-
  Download Paradise Lost, measure what Qwen2.5-0.5B already “knows,” then teach
  it with LoRA — first continued pretraining on the poem, then a small Q&A
  fine-tune — and compare before and after.
pubDate: 2026-12-28
order: 6
---

**TL;DR:** Take the same tiny Instruct model from [Apprentice Tutorial 1](/tutorials/download-a-model/), feed it Milton’s *Paradise Lost* (Project Gutenberg ebook #26, public domain), and watch what fine-tuning actually changes. First we ask six fixed questions cold. Then we run a short **LoRA** continued-pretraining pass on the raw poem. Then we fine-tune again on a small hand-checked Q&A set. The honest result: the poem pass mostly teaches *style*; the Q&A pass is what moves the answers. Everything here ran on a CPU laptop-class machine with short steps so you can finish the same day.

You'll need the `syntax-lost` folder and virtual environment from [Apprentice Tutorial 1](/tutorials/download-a-model/). Activate it, then add the fine-tuning libraries:

```bash
source .venv/bin/activate
pip install peft datasets accelerate
# transformers 5.x wants a current Jinja for chat templates:
pip install -U 'jinja2>=3.1.6'
```

> **Side note: what we ran.** On a 4-core CPU with no GPU, Qwen2.5-0.5B-Instruct, LoRA rank 8, sequence length 256, batch size 1 with gradient accumulation 4, learning rate `2e-4`. Continued pretraining: **60 steps** (~8.2 minutes, train loss ≈ **4.29**). Chat fine-tune: **4 epochs** on 16 Q&A pairs repeated to 48 examples (~1.7 minutes, train loss ≈ **1.05**). Your wall clock will differ; the shape of the result should not.

---

## 1. The model you already know

We stay on **`Qwen/Qwen2.5-0.5B-Instruct`**, the same free Apache-2.0 model from [Apprentice Tutorial 1](/tutorials/download-a-model/). It is small enough to fine-tune on a laptop CPU. It is also small enough to be confidently wrong about literature until you teach it.

If the weights are not already on disk:

```bash
hf download Qwen/Qwen2.5-0.5B-Instruct
```

## 2. Get Paradise Lost and strip the boilerplate

Project Gutenberg’s plain-text edition is ebook **#26**. Download it, cut away the license header and footer, and keep the poem. The Gutenberg file uses a curly apostrophe in the opening line (`Man’s`), so search for that spelling when you check the strip.

```bash
curl -fsSL -o pg26.txt https://www.gutenberg.org/files/26/26-0.txt
```

Save this as `prepare_book.py`:

```python
import re
from pathlib import Path

raw = Path("pg26.txt").read_text(encoding="utf-8")
start = re.search(r"\*\*\* START OF (THE )?PROJECT GUTENBERG EBOOK.*\*\*\*", raw)
end = re.search(r"\*\*\* END OF (THE )?PROJECT GUTENBERG EBOOK.*\*\*\*", raw)
body = raw[start.end() : end.start()]

# Prefer the poem itself: start at the famous opening line.
openers = [
    "Of Man’s first disobedience, and the fruit",  # curly apostrophe in PG #26
    "Of Man's first disobedience, and the fruit",  # straight apostrophe fallback
]
cut = None
for line in openers:
    i = body.find(line)
    if i >= 0:
        cut = i
        break
if cut is None:
    raise SystemExit("Could not find the opening line of Paradise Lost")

clean = body[cut:].strip() + "\n"
# Drop the volunteer "Transcriber’s Notes" if present before the END marker already removed.
notes = re.search(r"\nTranscriber.s Notes\n", clean)
if notes:
    clean = clean[: notes.start()].rstrip() + "\n"

Path("paradise_lost_clean.txt").write_text(clean, encoding="utf-8")
print(f"Wrote paradise_lost_clean.txt ({len(clean)} characters)")
```

```bash
python prepare_book.py
```

```
Wrote paradise_lost_clean.txt (about 450–460k characters)
```

Chunking for training is just overlapping windows of tokens. Save `chunk_book.py`:

```python
from pathlib import Path
from transformers import AutoTokenizer

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
MAX_LEN = 256
STRIDE = 64

tok = AutoTokenizer.from_pretrained(MODEL, trust_remote_code=True)
text = Path("paradise_lost_clean.txt").read_text(encoding="utf-8")
ids = tok(text, add_special_tokens=False)["input_ids"]
chunks = []
step = MAX_LEN - STRIDE
for i in range(0, max(1, len(ids) - MAX_LEN + 1), step):
    piece = ids[i : i + MAX_LEN]
    if len(piece) < 32:
        continue
    chunks.append(tok.decode(piece, skip_special_tokens=True))
    if i + MAX_LEN >= len(ids):
        break

Path("chunks.txt").write_text("\n\n---\n\n".join(chunks), encoding="utf-8")
print(f"{len(chunks)} chunks, max_len={MAX_LEN}")
```

On this run we got **598** chunks at `max_len=256`.

## 3. Baseline: ask before you teach

Fix six questions and keep them forever. That is the eval. Save `ask.py`:

```python
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
QUESTIONS = [
    "In Paradise Lost Book II, who is Satan's daughter?",
    "In Paradise Lost, which angel warns Adam about Satan?",
    "In Paradise Lost, what is Pandemonium?",
    "How many books are in Milton's Paradise Lost?",
    "How does Paradise Lost end?",
    "What is the opening line of Paradise Lost?",
]

tok = AutoTokenizer.from_pretrained(MODEL, trust_remote_code=True)
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, trust_remote_code=True)
model.eval()

def ask(question: str) -> str:
    messages = [
        {
            "role": "system",
            "content": "You are a careful literature tutor. Answer briefly and factually about Paradise Lost.",
        },
        {"role": "user", "content": question},
    ]
    prompt = tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tok(prompt, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(
            **inputs,
            max_new_tokens=80,
            do_sample=False,
            pad_token_id=tok.eos_token_id,
        )
    return tok.decode(out[0][inputs["input_ids"].shape[1] :], skip_special_tokens=True).strip()

for q in QUESTIONS:
    print("Q:", q)
    print("A:", ask(q))
    print()
```

Real baseline answers from this machine (greedy decoding, quoted):

| Question | Baseline answer |
|---|---|
| Satan's daughter (Book II)? | “Satan's daughter in Paradise Lost Book II is Sapphira.” |
| Which angel warns Adam? | Claims Lucifer is warned by Enoch — wrong cast, wrong plot |
| What is Pandemonium? | “the chaos and confusion that ensues when the gods and heroes of old come together…” |
| How many books? | “Milton's Paradise Lost contains 10 books.” |
| How does it end? | Destruction by Satan / serpent confusion — not Milton's close |
| Opening line? | Invents *“There was a time when the world was lost.”* |

The model has heard *of* the poem. It has not learned the poem.

## 4. Pass 1: LoRA continued pretraining on the raw poem

**LoRA** (Low-Rank Adaptation) freezes the original weights and trains small adapter matrices beside selected layers. You pick a **rank** `r` (here **8**): higher rank means more capacity and more VRAM. **Learning rate** `2e-4` is a common LoRA starting point. **Epochs / max steps** control how long you grind; on CPU we stop early with `max_steps=60` so the lesson finishes. **Loss** is next-token cross-entropy on the poem chunks — lower means the model got better at predicting Milton’s next word, not necessarily at answering quiz questions.

> **Fun fact:** At rank 8 on this model we trained about **4.4 million** adapter parameters out of roughly **498 million** total — under **1%**. That is why LoRA fits on a laptop when full fine-tuning does not.

Save `train_cpt.py`:

```python
import time
from pathlib import Path

import torch
from datasets import Dataset
from peft import LoraConfig, TaskType, get_peft_model
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    DataCollatorForLanguageModeling,
    Trainer,
    TrainingArguments,
)

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
MAX_LEN = 256
chunks = Path("chunks.txt").read_text(encoding="utf-8").split("\n\n---\n\n")

tok = AutoTokenizer.from_pretrained(MODEL, trust_remote_code=True)
if tok.pad_token is None:
    tok.pad_token = tok.eos_token
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, trust_remote_code=True)
model.config.use_cache = False

lora = LoraConfig(
    task_type=TaskType.CAUSAL_LM,
    r=8,
    lora_alpha=16,
    lora_dropout=0.05,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
)
model = get_peft_model(model, lora)
model.print_trainable_parameters()

ds = Dataset.from_dict({"text": chunks})

def tokenize(batch):
    return tok(batch["text"], truncation=True, max_length=MAX_LEN, padding=False)

tokenized = ds.map(tokenize, batched=True, remove_columns=["text"])

args = TrainingArguments(
    output_dir="cpt-out",
    per_device_train_batch_size=1,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,
    max_steps=60,
    logging_steps=10,
    save_steps=60,
    report_to=[],
    fp16=False,
    optim="adamw_torch",
    lr_scheduler_type="cosine",
    warmup_steps=3,
    remove_unused_columns=False,
)
trainer = Trainer(
    model=model,
    args=args,
    train_dataset=tokenized,
    data_collator=DataCollatorForLanguageModeling(tok, mlm=False),
)
t0 = time.time()
result = trainer.train()
print(f"train_loss={result.training_loss:.3f} elapsed={time.time() - t0:.1f}s")
model.save_pretrained("lora-cpt")
tok.save_pretrained("lora-cpt")
```

```
trainable params: 4,399,104 || all params: 498,431,872 || trainable%: 0.8826
...
train_loss=4.287 elapsed=494.3s
```

Load the adapter and ask the same six questions again:

```python
from peft import PeftModel

base = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, trust_remote_code=True)
model = PeftModel.from_pretrained(base, "lora-cpt")
# then call ask() as in ask.py
```

After this short poem pass, the answers were **still wrong**. Real outputs:

| Question | After poem LoRA |
|---|---|
| Satan's daughter? | “Eve.” |
| Angel who warns Adam? | Still Enoch / Lucifer muddle |
| Pandemonium? | Still “chaos and confusion…” |
| How many books? | “10 books, divided into three parts…” (mentions XII, still starts from ten) |
| How it ends? | Sodom and Gomorrah as Adam’s sons — nonsense |
| Opening line? | Blames Shakespeare, invents a line about Eden |

**Honest takeaway:** continued pretraining on raw text mostly teaches the model to *predict Milton’s next token*. Sixty CPU steps are enough to watch loss move. They are not enough, on this tiny model, to install Book II genealogy as facts you can quiz.

## 5. Pass 2: a small Q&A set, then chat LoRA

To teach facts, train on **question → answer** examples in the same chat format the Instruct model already speaks.

### Where the Q&A comes from

In a richer setup you would ask a **bigger** local model (via [Apprentice Tutorial 6](/tutorials/llama-server/)) or an OpenAI-compatible API to propose Q&A pairs from each chunk, then hand-check them. On the machine that wrote this tutorial, no larger generator was available, so the sixteen pairs below were **written by hand from the poem** and checked against the text. That is the better habit anyway: synthetic data is a draft; you own the final labels.

Save `qa.jsonl` (one object per line), or keep them in Python as in `train_sft.py`:

```python
QA_PAIRS = [
    {"q": "Who is the author of Paradise Lost?", "a": "John Milton."},
    {"q": "How many books are in Paradise Lost?", "a": "Twelve books."},
    {"q": "What is the opening line of Paradise Lost?", "a": "Of Man's first disobedience, and the fruit"},
    {"q": "Who is Satan's daughter in Book II?", "a": "Sin. She sits at the gates of Hell with her son Death."},
    {"q": "Who is Death's mother in Paradise Lost?", "a": "Sin, Satan's daughter."},
    {"q": "What is Pandemonium in Paradise Lost?", "a": "The capital city of Hell, built by the fallen angels; the word means 'all demons'."},
    {"q": "Which angel is sent to warn Adam about Satan?", "a": "Raphael."},
    {"q": "Who is the first human to eat the forbidden fruit?", "a": "Eve eats first; then Adam eats."},
    {"q": "Who tempts Eve in the garden?", "a": "Satan, in the form of a serpent."},
    {"q": "How does Paradise Lost end?", "a": "Adam and Eve leave Eden hand in hand, with the world all before them."},
    {"q": "Who leads the fallen angels in Hell?", "a": "Satan (also called Lucifer)."},
    {"q": "What does Milton say he will justify in the opening?", "a": "The ways of God to men."},
    {"q": "Where do Adam and Eve live at the start of the poem?", "a": "In the Garden of Eden."},
    {"q": "Who built Pandemonium?", "a": "The fallen angels, led by Mulciber (the architect)."},
    {"q": "What happens at the end of Book XII?", "a": "Michael leads Adam and Eve out of Eden; they take their solitary way."},
    {"q": "Who is Beelzebub in Paradise Lost?", "a": "A chief fallen angel and Satan's lieutenant."},
]
```

Save `train_sft.py`:

```python
import time
from pathlib import Path

import torch
from datasets import Dataset
from peft import LoraConfig, TaskType, get_peft_model
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    DataCollatorForLanguageModeling,
    Trainer,
    TrainingArguments,
)

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
MAX_LEN = 256

QA_PAIRS = [
    {"q": "Who is the author of Paradise Lost?", "a": "John Milton."},
    {"q": "How many books are in Paradise Lost?", "a": "Twelve books."},
    {"q": "What is the opening line of Paradise Lost?", "a": "Of Man's first disobedience, and the fruit"},
    {"q": "Who is Satan's daughter in Book II?", "a": "Sin. She sits at the gates of Hell with her son Death."},
    {"q": "Who is Death's mother in Paradise Lost?", "a": "Sin, Satan's daughter."},
    {"q": "What is Pandemonium in Paradise Lost?", "a": "The capital city of Hell, built by the fallen angels; the word means 'all demons'."},
    {"q": "Which angel is sent to warn Adam about Satan?", "a": "Raphael."},
    {"q": "Who is the first human to eat the forbidden fruit?", "a": "Eve eats first; then Adam eats."},
    {"q": "Who tempts Eve in the garden?", "a": "Satan, in the form of a serpent."},
    {"q": "How does Paradise Lost end?", "a": "Adam and Eve leave Eden hand in hand, with the world all before them."},
    {"q": "Who leads the fallen angels in Hell?", "a": "Satan (also called Lucifer)."},
    {"q": "What does Milton say he will justify in the opening?", "a": "The ways of God to men."},
    {"q": "Where do Adam and Eve live at the start of the poem?", "a": "In the Garden of Eden."},
    {"q": "Who built Pandemonium?", "a": "The fallen angels, led by Mulciber (the architect)."},
    {"q": "What happens at the end of Book XII?", "a": "Michael leads Adam and Eve out of Eden; they take their solitary way."},
    {"q": "Who is Beelzebub in Paradise Lost?", "a": "A chief fallen angel and Satan's lieutenant."},
]

tok = AutoTokenizer.from_pretrained(MODEL, trust_remote_code=True)
if tok.pad_token is None:
    tok.pad_token = tok.eos_token
model = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, trust_remote_code=True)
model.config.use_cache = False
model = get_peft_model(
    model,
    LoraConfig(
        task_type=TaskType.CAUSAL_LM,
        r=8,
        lora_alpha=16,
        lora_dropout=0.05,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"],
    ),
)

def format_chat(q, a):
    messages = [
        {
            "role": "system",
            "content": "You are a careful literature tutor. Answer briefly and factually about Paradise Lost.",
        },
        {"role": "user", "content": q},
        {"role": "assistant", "content": a},
    ]
    return tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=False)

texts = [format_chat(row["q"], row["a"]) for row in QA_PAIRS] * 3  # tiny set: see each pair a few times
ds = Dataset.from_dict({"text": texts})
tokenized = ds.map(
    lambda batch: tok(batch["text"], truncation=True, max_length=MAX_LEN, padding=False),
    batched=True,
    remove_columns=["text"],
)

args = TrainingArguments(
    output_dir="sft-out",
    per_device_train_batch_size=1,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,
    num_train_epochs=4,
    logging_steps=5,
    save_strategy="no",
    report_to=[],
    fp16=False,
    optim="adamw_torch",
    lr_scheduler_type="cosine",
    warmup_steps=2,
    remove_unused_columns=False,
)
trainer = Trainer(
    model=model,
    args=args,
    train_dataset=tokenized,
    data_collator=DataCollatorForLanguageModeling(tok, mlm=False),
)
t0 = time.time()
result = trainer.train()
print(f"train_loss={result.training_loss:.3f} elapsed={time.time() - t0:.1f}s")
model.save_pretrained("lora-sft")
tok.save_pretrained("lora-sft")
```

```
train_loss=1.049 elapsed=99.5s
```

Ask with the SFT adapter loaded:

```python
from peft import PeftModel
base = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, trust_remote_code=True)
model = PeftModel.from_pretrained(base, "lora-sft")
```

### Before / after on the fixed six

Real greedy answers from this machine:

| Question | Baseline | After poem LoRA | After Q&A LoRA |
|---|---|---|---|
| Satan's daughter? | Sapphira | Eve | **Sin. She sits at the gates of Hell with her son Death.** |
| Angel who warns Adam? | Enoch / Lucifer muddle | Still wrong | Still wrong (“Satan comes from the book's opening line…”) |
| Pandemonium? | Vague chaos | Vague chaos | **The capital city of Hell; the home of the fallen angels.** |
| How many books? | 10 | 10 (mentions XII awkwardly) | **Twelve books.** |
| How does it end? | Destruction / serpent | Sodom & Gomorrah muddle | **Adam and Eve leave Eden hand in hand, with the world at their feet.** |
| Opening line? | Invented | Invented / Shakespeare | **Of Man's first disobedience, and the fruitless search for Paradise.** (starts right; drifts) |

Five of six moved toward the book. The Raphael question did not stick on this short run — a reminder that a sixteen-pair set is a demo, not a curriculum, and that you should keep questions the model still fails in the next training round. The opening line shows partial credit: the first half locked in; the second half still hallucinated.

> **Side note: overfitting.** Repeating sixteen pairs for four epochs teaches those answers hard. That is useful for a tutorial. For a real assistant, grow the set, hold out questions, and stop when held-out loss stops improving.

## 6. When to fine-tune vs RAG

If the facts live in a book you can search, [Master · Tutorial 3](/tutorials/search-a-codebase-by-meaning/) — search by meaning — is often the better first tool: embed passages, retrieve the right lines, then let the base model answer with evidence. Fine-tuning shines when you want a smaller model to *internalize* a style, a format, or a closed set of behaviors without retrieving every time. Many production systems do both: RAG for evidence, light fine-tuning for tone and tool habits. The [Craftsman · Tutorial 1](/tutorials/coding-agent/) coding agent is the place those habits show up in a tool loop.

### Hardware and time

| Setup | What to expect for this lesson |
|---|---|
| **CPU** (this write-up) | CPT ~8 minutes for 60 steps; SFT ~2 minutes for 4 epochs |
| **Apple Silicon (MPS)** | Often several times faster; set device in PyTorch / accelerate |
| **CUDA GPU** | Comfortable room to raise `max_steps`, batch size, or `max_len` |

Keep `max_len` modest on CPU. Raise steps when you have a GPU and a real eval set.

### Save, merge, serve

The folders `lora-cpt/` and `lora-sft/` are adapters. To bake an adapter into a single set of weights:

```python
from peft import PeftModel

base = AutoModelForCausalLM.from_pretrained(MODEL, dtype=torch.float32, trust_remote_code=True)
model = PeftModel.from_pretrained(base, "lora-sft")
merged = model.merge_and_unload()
merged.save_pretrained("qwen-paradise-merged")
tok.save_pretrained("qwen-paradise-merged")
```

Optional next step: convert or quantize for [llama-server](/tutorials/llama-server/) and chat with the same OpenAI-compatible API the Apprentice track already uses. The training loop changes the weights; the serving loop from [Apprentice Tutorial 6](/tutorials/llama-server/) does not care how you got them.

## What you've seen

- A public-domain book is ordinary text once you strip the Gutenberg wrapper and chunk it.
- A 0.5B Instruct model can sound literary after a short poem LoRA and still fail a six-question quiz.
- **LoRA** trains a thin adapter (rank, alpha, target modules) instead of all weights.
- **Q&A fine-tuning** is what moved most of our fixed questions — with hand-checked labels, not vibes.
- **RAG** ([Craftsman search](/tutorials/search-a-codebase-by-meaning/)) and fine-tuning solve different problems; start with the cheaper one that fits the job.

Next: tracing agents (Master · 7) is still on the press. Until then, [The Bazaar · Tutorial 1](/tutorials/build-a-chatgpt-style-web-app/) starts The Bazaar: grow the Journeyman assistant into a web chat app with saved chats, on OpenRouter. When you want a pass/fail grid for prompts like the six questions above, [Master · 2](/tutorials/test-prompts-with-promptfoo/) is still the eval bench.
