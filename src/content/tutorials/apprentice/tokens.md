---
title: 'Tokens: how text becomes numbers'
description: Open the tokenizer and watch a sentence get cut into pieces, then see the chat template those pieces are wrapped in.
pubDate: 2026-12-24
order: 2
---

You have a real model in a folder now. It still cannot read a sentence. What it reads and writes are [tokens](/first-principles/#tokens): small chunks of text, a whole word or a piece of one. That is the unit a large language model actually works in, and it is one of the ideas the rest of this site keeps coming back to. Here you will watch a sentence get cut into those pieces, see the numbers each piece becomes, and look at the little wrapper a chat puts around them before the model answers.

You'll need the `qwen-tutorial` folder from [Tutorial 1](/tutorials/download-a-model/), with `.venv` turned on and the model already downloaded.

---

## 1. How text becomes numbers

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
- **Special tokens**, 22 more (IDs 151,643 to 151,664). These never appear in ordinary text; they work as markers. `<|im_start|>` (151644) and `<|im_end|>` (151645) mark where a chat message begins and ends, and `<|fim_prefix|>` and its siblings are for fill-in-the-middle autocomplete, which some coding tools use to write the middle of a line.

That's 151,665 tokens. The model's embedding table (one row of 896 numbers per token, see [Tutorial 3](/tutorials/open-the-weights/)) has 151,936 rows. The 271 extra rows come from rounding up to a multiple of 128, a size GPUs handle faster, and they're never used.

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

Next: [Tutorial 3](/tutorials/open-the-weights/) opens the weight file and watches the model write one token at a time.
