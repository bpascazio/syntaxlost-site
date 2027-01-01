---
title: Open the weights and watch inference
description: Read the weight file with plain Python, then run the model one token at a time and watch it decide what comes next.
pubDate: 2026-12-24
order: 3
---

[Tutorial 2](/tutorials/tokens/) turned text into numbers. This tutorial opens the file those numbers are multiplied by, then watches the model pick the next token.

You'll need the same `syntax-lost` folder, with `.venv` active.

:::os{windows}

You're in PowerShell in `C:\Users\<you>\syntax-lost`. If `.venv` is not active, run `.venv\Scripts\Activate.ps1`. Copy each paste block, paste it into PowerShell, and press Enter. It writes the file and runs it. `python` means the venv Python.

:::

---

## 1. Open the weights with plain Python

These are the weights you hear about in the news. When a company "releases the weights" of a model, as Meta, DeepSeek and Alibaba (Qwen's maker) have done, it publishes a file like this one. When a model is closed, like ChatGPT, Claude or Gemini, the company keeps that file private. Training is the expensive part: weeks or months of computing to find the right value for every number. The file is the result.

The weights are just numbers, about 494 million of them here, arranged into tables. Printing the numbers themselves wouldn't tell you much, so we'll read the file's table of contents instead. It lists every table with its name, which says where it sits in the model, and its size in rows and columns.

All of this model's weights are in that one file, `model.safetensors`. The other files hold settings and the tokenizer, not weights. Bigger models split their weights across several `.safetensors` files, and some older models use PyTorch `.bin` files instead. That's where the "safe" in the name comes from. A `.bin` file is saved in a Python format called pickle, which can include instructions to run any code, so a booby-trapped model could install malware the moment you load it, before you've even used it. A `.safetensors` file can't do that, because it holds no instructions at all: just a table of contents, written as JSON, followed by the raw numbers. That's also why plain Python can read it without any AI libraries. Paste this to create `inspect_weights.py` and run it:

:::os{mac linux}

```bash
cat > inspect_weights.py << 'EOF'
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
EOF
python inspect_weights.py
```

:::

:::os{windows}

```powershell
@'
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
'@ | Set-Content -Encoding utf8 inspect_weights.py
python inspect_weights.py
```

:::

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

That's one round of **inference**. To write a whole reply, the model adds that token to the text and runs through all the tables again, which is exactly what you'll watch in the next section. So there are many tables because the work is split into many small steps, and each step has its own.

> **Side note: what one line means.** Take `model.embed_tokens.weight  BF16  [151936, 896]`. The first part is the table's name, `BF16` means each number is stored in 16 bits (2 bytes), and `[151936, 896]` is its size: 151,936 rows of 896 numbers, one row per token.



## 2. Watch inference happen, one token at a time

### The chat template

The model doesn't see your question on its own. Chat models expect the conversation wrapped in a template. Ask "What is a syntax error? Answer in one sentence." and the text actually sent to the model is:

```
<|im_start|>system
You are Qwen, created by Alibaba Cloud. You are a helpful assistant.<|im_end|>
<|im_start|>user
What is a syntax error? Answer in one sentence.<|im_end|>
<|im_start|>assistant
```

That's 40 tokens. The trailing `<|im_start|>assistant` tells the model it's its turn to write.

Now let's run the model ourselves and watch it write, one token at a time. The script asks the same question as above, then repeats one simple step in a loop:

1. Show the model all the text so far.
2. The model gives each of the 151,936 tokens it knows a score: how likely that token is to come next.
3. Take the token with the highest score and add it to the end of the text.
4. Repeat, until the top token is `<|im_end|>`, which means "I'm done".

Here's how it starts. In round 1 the text is just your question, and the top-scoring token is `A`. In round 2 the text is your question plus `A`, and the top token is ` syntax`. In round 3 it's ` error`. Each round builds on everything before it, and that's how a whole answer appears.

Paste this to create `token_loop.py` and run it:

:::os{mac linux}

```bash
cat > token_loop.py << 'EOF'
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
EOF
python token_loop.py
```

:::

:::os{windows}

```powershell
@'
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
'@ | Set-Content -Encoding utf8 token_loop.py
python token_loop.py
```

:::

That loop is **inference**. It's how every chatbot writes its answers: one token at a time.



:::os{mac linux}

Real output on a Mac (the start and end of the 37 lines):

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

:::

:::os{windows}

The model writes the same tokens on every OS. Here is the start and end of the 37 lines:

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
```

:::

**What the last part of the output is.** After the loop, the last `print` line turns all the tokens back into text, so you see the whole conversation at once. To the model, a conversation is just one long piece of text with labels in it: `system` marks the hidden instructions, `user` marks your question, and `assistant` marks where the answer goes. The model doesn't really "reply". It just continues the text after `assistant`. (The special markers `<|im_start|>` and `<|im_end|>` from the template above are hidden here, so only the labels show.)

Things worth noticing:

- **It knew when to stop.** After 37 tokens the model picked `<|im_end|>`, its "I'm done" token, so the loop ended by itself, and it kept to one sentence.
- **You've seen token 2 before.** ` syntax`, with its space, is 19482, the same number as in the table in [Tutorial 2](/tutorials/tokens/).
- **It's a decent answer from a small model.** The wording is a little clumsy, but it explains the cause correctly: code that isn't formatted properly or doesn't follow the language's rules. Don't count on that every time, though. Small models can give confident, fluent answers that are simply wrong, which is called a **hallucination**, so it's worth checking what they say.

:::os{mac linux}

- **It's slow on purpose.** 37 tokens took 3.6 seconds on this Mac's CPU, because the loop re-reads the whole text at every step. That keeps the code simple, but real servers save the earlier work instead of redoing it.

:::

:::os{windows}

- **It's slow on purpose.** The loop re-reads the whole text at every step. That keeps the code simple, but real servers save the earlier work instead of redoing it.

:::

Next: [Tutorial 4](/tutorials/a-simple-chat/) wraps that loop in a chat you can type into.
