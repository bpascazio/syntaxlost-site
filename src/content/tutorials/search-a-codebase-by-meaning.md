---
title: Search a codebase by meaning
description: Ask plain-English questions about a big codebase — Django — with an embedding model, a local vector database, and llama-server, all on your laptop for free.
pubDate: 2026-12-26
order: 1
---

**TL;DR:** We'll ask questions in plain English about a big codebase: Django, 166,718 lines of Python. The LLM from [Apprentice Tutorial 1](/tutorials/download-a-model/) has never seen this code, and pasting the code into the prompt is slow at best and impossible at worst. So we'll add a second, much smaller model from Hugging Face, an embedding model, which lets you search code by meaning instead of exact words. A vector database stores the results, and the same LLM, running in `llama-server` from [Apprentice Tutorial 3](/tutorials/llama-server/), reads just the best matches and writes the answer. Everything runs on your laptop, for free.

You'll need the `qwen-tutorial` folder and virtual environment from [Apprentice Tutorial 1](/tutorials/download-a-model/).

---

## 1. The use case: ask questions about a big codebase

Say you've just joined a team whose product is built on Django, the popular Python web framework. Its code is 166,718 lines in 909 files, and you have questions like "How many iterations does Django's PBKDF2 password hasher use?" or "How do I make text safe to put in a web page?" You don't know the file or function names yet, so grep doesn't get you far: search for "safe" and you get 490 lines in 106 files. The function you want is called `escape`, and you'd only find it if you already knew that.

The LLM can't answer from memory either. Everything it knows was stored in its weights during training, and code keeps changing. When I asked the 0.5B model from [Apprentice Tutorial 3](/tutorials/llama-server/), without the code, it said Django's PBKDF2 hasher "uses 10 iterations". The real number in Django's code today is 1,800,000, and Django raises it with almost every new version.

### Where programmers actually use this

To be pragmatic: if your agent can grep the repo, it usually should. Claude Code settled on grep early. Its creator, Boris Cherny, has said early versions used a local vector database, but "agentic search generally works better": the model runs searches itself, reads what it finds and searches again, the way you would. Cursor searched code with embeddings for years, then switched to grep in July 2026. GitHub Copilot went the other way and shipped a new embedding model for its code search in late 2025, so the jury is still out for code. Here's where embeddings clearly earn their place in programming tools:

- **Picking tools for an agent.** Give a model too many tools and it chooses worse: Anthropic says accuracy drops past 30 to 50 tools, and the tools for GitHub, Slack, Sentry, Grafana and Splunk take about 55,000 tokens just to describe. So agents search their tool list and load only the few they need, and embeddings are one way to run that search.
- **Spotting the same bug twice.** Sentry turns stack traces into embeddings to tell whether a new crash is one it has seen before. It says this now stops 70% of new issues from being created, merging them into existing ones.
- **Searching text that isn't code.** Docs, tickets, chat threads and old code reviews have no function names to grep for. A team bot that answers from them, Grok-style or otherwise, is classic RAG.
- **Memory.** A bot that remembers you across conversations can store what it learned as embeddings and pull back only what's relevant, instead of resending every old chat.

We'll use Django's code because it's big, real and easy to check, and it shows the mechanics all of these share.

### Why not just paste the code into the prompt?

For a file or two, you can. The problem is the reading, not the writing. The answer comes out about the same length either way, but everything you paste is input, and the model has to read all of it before it writes a word. To see what that costs, I asked the bigger 7B model from step 7 the PBKDF2 question with more and more of Django pasted in. I switched llama-server's cache off, so it read every token each time:

| What I pasted | Tokens to read | Reading time | Writing speed | Answer |
|---|---|---|---|---|
| The 3 chunks a search found | 857 | 1.9 seconds | 25 tokens/s | Right |
| `hashers.py`, the file with the answer | 5,875 | 13 seconds | 17 tokens/s | Right |
| The whole `auth` folder, 40 files | 44,103 | 260 seconds | 8 tokens/s | Right |
| All of Django, 909 files | 1,271,419 | Refused | | |

As the pile grows, four things go wrong:

- **It uses up the context window.** All of Django is almost 10 times what this model can hold, 131,072 tokens, so the server refused it: "request (1271419 tokens) exceeds the available context size (131072 tokens)". Even GPT-6.3 Astra, which holds about 1,050,000 tokens, couldn't comfortably fit it. The 0.5B model holds only 32,768, so even the `auth` folder wouldn't fit.
- **Reading takes longer.** The `auth` folder took over 4 minutes to read before the first word came out, against under 2 seconds for the 3 chunks.
- **Writing slows down too.** The answer wasn't any longer, but every new token has to look back over everything in the context, so the model wrote 3 times slower.
- **It costs more.** On a paid API you pay for every token you paste, on every question. Pasting the `auth` folder into GPT-6.3 Astra would cost about 35 cents a question at $8 per million tokens, against under a cent for the 3 chunks. A cache cuts the cost of reading the same code again, but it doesn't free up any room.

The 7B model still found the right number in all that code, but more text means more chances to grab the wrong thing: a well-known 2023 study, "Lost in the Middle", found that models are worst at using facts buried in the middle of a long prompt.

Notice the second row: once you know which file holds the answer, reading it is quick. That's what grep-based tools rely on. Embeddings help when you don't know where to look. So we search first, by meaning, and send the model only the few chunks of code that matter.

## 2. How this differs from the LLM in [Apprentice Tutorial 1](/tutorials/download-a-model/)

That kind of search needs a second model, with a different job. The model we downloaded in [Apprentice Tutorial 1](/tutorials/download-a-model/) is a large language model: text goes in, and it writes more text, one token at a time. An **embedding model** reads text and writes nothing. It returns one list of numbers, called an **embedding**, that stands for the meaning of the whole text. It's trained so that texts with similar meanings get similar lists, even when they share no words.

We'll use **all-MiniLM-L6-v2**, one of the most popular embedding models on Hugging Face. Here are the two side by side:

| | The LLM from [Apprentice Tutorial 1](/tutorials/download-a-model/) | The embedding model |
|---|---|---|
| Name | Qwen2.5-0.5B-Instruct | all-MiniLM-L6-v2 |
| What comes out | more text, one token at a time | one list of 384 numbers |
| How it runs | the inference loop, one pass per new token | one pass per text, no loop |
| Size | 494 million weights, 988 MB | 22.7 million weights, 91 MB |
| Layers | 24 | 6 |
| Numbers per token | 896 | 384 |
| Each token looks at | only the tokens before it | the whole text, before and after |
| Trained to | guess the next token | give related texts similar lists |

Inside, they're built the same way. Both are transformers that turn every token into a list of numbers and pass those lists through their layers. The LLM then uses the numbers to pick the next token. The embedding model stops there and averages the lists for all the tokens into one list for the whole text. Because it never has to guess what comes next, each token can look at the whole text, not just what came before it. It learned from over a billion pairs of related texts, such as questions and their answers, including more than a million pieces of code paired with their descriptions. That's what lets it match plain English to code.

So the two models split the work:

- **Ahead of time,** the embedding model turns every function and class in the codebase into a list of numbers, and a **vector database** stores them.
- **When you ask a question,** the embedding model turns the question into a list too, and the database finds the code whose lists are closest.
- **Then** the LLM reads that code along with your question, and writes the answer.

The embedding model finds; the LLM writes. Steps 3 to 6 build the finding half, and step 7 adds the writer.

## 3. Get the code and install the vector database

A **vector database** stores lists of numbers and quickly finds the ones closest to a list you give it. We'll use **Qdrant**. It normally runs as a server, but its Python client can also run it straight from a folder on your disk, with nothing else to set up. The last command downloads Django's code from GitHub; `--depth 1` fetches just the latest version, 74 MB, without the project's full history.

```bash
cd qwen-tutorial
source .venv/bin/activate
pip install qdrant-client
git clone --depth 1 https://github.com/django/django
```

The install took 6 seconds and ended with:

```
Successfully installed certifi-2026.11.20 grpcio-1.86.1 h2-4.4.1 hpack-4.2.0 httpcore-1.0.9 httpx-0.29.0 hyperframe-6.2.1 portalocker-4.5.0 protobuf-7.37.1 qdrant-client-1.21.0 urllib3-2.8.1
```

Django's code itself is in `django/django`; the rest of the folder is mostly tests and documentation. The embedding model needs no new packages: it runs on the `transformers` and `torch` you installed in [Apprentice Tutorial 1](/tutorials/download-a-model/).

## 4. Turn sentences into numbers

Save this as `embedder.py`. The other scripts in this tutorial all use it. It works in three moves: run the model to get 384 numbers for every token, average them into one list for the whole text, and scale that list to a length of 1, which makes comparing two lists simple.

```python
import torch
from transformers import AutoTokenizer, AutoModel

NAME = "sentence-transformers/all-MiniLM-L6-v2"     # a small embedding model from Hugging Face
tok = AutoTokenizer.from_pretrained(NAME)
model = AutoModel.from_pretrained(NAME)

def embed(texts):
    """Turn each text into one list of 384 numbers that captures its meaning."""
    batch = tok(texts, padding=True, truncation=True, max_length=256, return_tensors="pt")
    with torch.no_grad():
        token_vectors = model(**batch).last_hidden_state       # 384 numbers for every token
    mask = batch["attention_mask"].unsqueeze(-1)                # ignore the padding tokens
    vectors = (token_vectors * mask).sum(1) / mask.sum(1)       # average the tokens into one vector
    return torch.nn.functional.normalize(vectors, dim=1)        # make every vector length 1
```

The first time it runs, `transformers` downloads the model from Hugging Face into `~/.cache/huggingface`. After that it loads from disk. Each time a script loads the model, you'll see a short `Loading weights` progress bar.

> **Side note: why no `hf download` this time?** When you give `from_pretrained` a Hugging Face name instead of a folder, it downloads the model by itself and keeps it in a shared cache. In [Apprentice Tutorial 1](/tutorials/download-a-model/) we downloaded into a folder first so we could open the files and look inside.

Now save this as `compare.py`. It embeds four sentences, two about code and two about breakfast, and compares every one with every other:

```python
from embedder import embed

sentences = [
    "How do I fix a syntax error?",
    "My code won't run because of a missing parenthesis.",
    "What's a good recipe for pancakes?",
    "I need flour, eggs and milk for breakfast.",
]
vectors = embed(sentences)
print("Each sentence became", vectors.shape[1], "numbers. The first one starts:",
      [round(x, 3) for x in vectors[0][:5].tolist()], "\n")

similarity = vectors @ vectors.T                            # compare every sentence with every other
print(" " * 54 + "  1     2     3     4")
for i, s in enumerate(sentences):
    print(f"{i+1}. {s:50}", " ".join(f"{similarity[i][j]:5.2f}" for j in range(len(sentences))))
```

Run it:

```bash
python compare.py
```

```
Each sentence became 384 numbers. The first one starts: [0.044, 0.069, 0.023, 0.024, -0.064]

                                                        1     2     3     4
1. How do I fix a syntax error?                        1.00  0.63  0.02  0.00
2. My code won't run because of a missing parenthesis.  0.63  1.00  0.03 -0.07
3. What's a good recipe for pancakes?                  0.02  0.03  1.00  0.53
4. I need flour, eggs and milk for breakfast.          0.00 -0.07  0.53  1.00
```

Each number in the grid is a **similarity**. The closer it is to 1, the closer the meanings; around 0 means unrelated. Sentences 1 and 2 share almost no words, yet score 0.63, because both are about broken code. The two breakfast sentences score 0.53. Code against breakfast scores about 0. Because every list has a length of 1, the similarity is just the two lists multiplied number by number and added up, which is what the `@` in `vectors @ vectors.T` does.

## 5. Store the code in the vector database

Save this as `index.py`. It does three things:

- **Cuts the code into chunks, one for every function and class.** Python's built-in `ast` module reads code the way Python itself does, so each chunk is a whole function or class, never half of one. Each chunk keeps at most 60 lines, which is plenty: the embedding model only reads the first 256 tokens anyway.
- **Embeds them 64 at a time.** All 11,651 at once would need far more memory than a laptop has.
- **Stores the code too.** Each entry in the database holds the 384 numbers plus the file, line number, name and code, so a search can show you where the code is, not just numbers. It all goes into a `vectordb` folder, and running `index.py` again starts fresh.

```python
import ast
from pathlib import Path
from qdrant_client import QdrantClient, models
from embedder import embed

# 1. cut the code into chunks: one for every function and class
chunks = []
for path in sorted(Path("django/django").rglob("*.py")):
    source = path.read_text()
    lines = source.splitlines()
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            code = "\n".join(lines[node.lineno - 1 : node.end_lineno][:60])   # up to 60 lines each
            chunks.append({"file": str(path), "line": node.lineno, "name": node.name, "code": code})
print(f"Found {len(chunks)} functions and classes in {len({c['file'] for c in chunks})} files. Embedding them...")

# 2. turn every chunk into a vector, 64 at a time
vectors = []
for i in range(0, len(chunks), 64):
    vectors += embed([c["code"] for c in chunks[i:i + 64]]).tolist()

# 3. store each vector with its code in the vector database, a folder on disk
db = QdrantClient(path="vectordb")
if db.collection_exists("code"):
    db.delete_collection("code")                                        # start fresh each run
db.create_collection("code", vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE))
db.upsert("code", points=[models.PointStruct(id=i, vector=v, payload=c)
                          for i, (v, c) in enumerate(zip(vectors, chunks))])
print("Stored them all in the vectordb folder")
```

Run it:

```bash
python index.py
```

```
Found 11651 functions and classes in 627 files. Embedding them...
Stored them all in the vectordb folder
```

It took about a minute and a half on my Mac. The other 282 files have no functions or classes: they're mostly `__init__.py` files and date and number formats for different languages.

> **Side note: how does a vector database find matches fast?** With 11,651 chunks, this local mode simply compares your question with every one of them, which takes about 3 milliseconds on my Mac. A Qdrant server holding millions of vectors builds an index instead, usually one called HNSW, which links each vector to its nearest neighbors so a search can hop toward the best matches without checking everything.

## 6. Search by meaning

`search.py` turns your question into a list of numbers with the same model, then asks the database for the 3 closest chunks. Save it:

```python
import sys
from qdrant_client import QdrantClient
from embedder import embed

question = " ".join(sys.argv[1:])
db = QdrantClient(path="vectordb")
hits = db.query_points("code", query=embed([question])[0].tolist(), limit=3).points   # the 3 closest chunks
for hit in hits:
    print(f'{hit.score:.2f}  {hit.payload["file"]}:{hit.payload["line"]}  {hit.payload["name"]}')
```

Then ask it things in your own words:

```bash
python search.py make text safe to put in a web page
```

```
0.50  django/django/utils/html.py:54  escape
0.48  django/django/utils/safestring.py:65  mark_safe
0.47  django/django/template/defaultfilters.py:513  safe
```

```bash
python search.py how does django check a password against the stored hash
```

```
0.71  django/django/contrib/auth/models.py:574  check_password
0.69  django/django/contrib/auth/base_user.py:97  check_password
0.68  django/django/contrib/auth/hashers.py:172  identify_hasher
```

```bash
python search.py where is the database connection opened
```

```
0.61  django/django/db/backends/mysql/base.py:255  get_new_connection
0.57  django/django/db/backends/oracle/creation.py:16  _maindb_connection
0.56  django/django/db/transaction.py:23  get_connection
```

The first search is the one grep couldn't do. It went straight to `escape`, whose description, "Return the given text with ampersands, quotes and angle brackets encoded for use in HTML", shares almost no words with the question. The number on the left is the similarity from step 4, and `file:line` tells you exactly where to look.

## 7. Answer questions about the code

Searching is useful on its own, but the real trick is to hand what you found to a chat model and let it answer. This is called **RAG**, short for retrieval-augmented generation: retrieve the relevant text first, then generate an answer from it.

`ask.py` does both halves. It searches the code just like `search.py`, then sends the 3 best chunks to `llama-server` along with your question and an instruction to answer only from that code. The request is the same OpenAI-style one the chatbot in [Apprentice Tutorial 4](/tutorials/chat-with-memory/) sends, with `max_tokens` set so a confused model can't ramble forever. Save it:

```python
import json, sys, urllib.request
from qdrant_client import QdrantClient
from embedder import embed

URL = "http://localhost:8080/v1/chat/completions"   # the llama-server from Apprentice Tutorial 3
question = " ".join(sys.argv[1:])

# 1. find the 3 chunks of code closest in meaning to the question
db = QdrantClient(path="vectordb")
hits = db.query_points("code", query=embed([question])[0].tolist(), limit=3).points
code = "\n\n".join(f'From {h.payload["file"]}, line {h.payload["line"]}:\n{h.payload["code"]}' for h in hits)

# 2. hand them to the chat model along with the question
messages = [
    {"role": "system", "content": "Answer the question using only this code. "
                                  "If the code doesn't say, answer that you don't know.\n\n" + code},
    {"role": "user", "content": question},
]
body = json.dumps({"messages": messages, "temperature": 0, "max_tokens": 300}).encode()
request = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
with urllib.request.urlopen(request) as response:
    print(json.load(response)["choices"][0]["message"]["content"])
print("\nSources:", ", ".join(f'{h.payload["file"]}:{h.payload["line"]}' for h in hits))
```

It needs `llama-server` from [Apprentice Tutorial 3](/tutorials/llama-server/). If it isn't running, start it in another terminal and leave it open:

```bash
llama-server -hf Qwen/Qwen2.5-0.5B-Instruct-GGUF:Q8_0 --port 8080
```

Now ask the tiny 0.5B model the question from step 1:

```bash
python ask.py "How many iterations does Django's PBKDF2 password hasher use?"
```

```
180000

Sources: django/django/utils/crypto.py:86, django/django/contrib/auth/hashers.py:316, django/django/contrib/auth/hashers.py:172
```

Close, but wrong. The second source, `hashers.py:316`, is the class that says `iterations = 1_800_000`, and the model dropped a zero.

> **Fun fact:** 180,000 is exactly what Django used in version 3.0, back in 2019. The tiny model may have answered from what it remembered from training, not from the code in front of it.

Three more questions:

```bash
python ask.py "How do I make text safe to put in a web page?"
python ask.py "Does Django upgrade old password hashes?"
python ask.py "What is the capital of France?"
```

| Question | The 0.5B model said | The truth |
|---|---|---|
| Make text safe for a web page? | Use `mark_safe`, which "will escape any HTML characters" | The opposite: `mark_safe` tells Django *not* to escape the text. Following that advice with user input opens a security hole. |
| Upgrade old password hashes? | "No, Django does not upgrade old password hashes." | It does, the next time the user logs in. |
| Capital of France? | "Paris" | True, but it's not in the code, so it should have said it didn't know. |

When RAG goes wrong, check the two halves separately. Here, the search did its job every time. Look at the sources: `hashers.py:316` holds the number, `html.py:54` is `escape`, and `base_user.py:97` is the `check_password` that saves an upgraded hash. The *reading* failed.

So try a bigger reader. In another terminal, start the 7B coding model on port 8081. It's a 4.7 GB download the first time:

```bash
llama-server -hf Qwen/Qwen2.5-Coder-7B-Instruct-GGUF:Q4_K_M --port 8081
```

Then change the `URL` line in `ask.py` from port 8080 to 8081, and ask again:

```bash
python ask.py "How many iterations does Django's PBKDF2 password hasher use?"
```

```
1_800_000

Sources: django/django/utils/crypto.py:86, django/django/contrib/auth/hashers.py:316, django/django/contrib/auth/hashers.py:172
```

It read the number exactly as the code writes it. And the other three:

| Question | The 7B model said |
|---|---|
| Make text safe for a web page? | "…you can use the `escape` function from `django.utils.html`. This function will convert special characters in the text to their corresponding HTML entities, preventing them from being interpreted as HTML or JavaScript code." Then it showed a short example. |
| Upgrade old password hashes? | "Yes." |
| Capital of France? | "I don't know." |

All right this time, from exactly the same search results. The search finds the code, and a better reader gets it right.

## What you've seen

- An **embedding** is a list of numbers that stands for meaning. Similar meanings get similar lists, even with different words, and even between plain English and code.
- An **embedding model** is small and only produces these lists. It never writes text.
- A **vector database** stores those lists with the original code and finds the closest ones to a question.
- **Pasting everything into the prompt** works for a file or two, but a whole codebase gets slow, then won't fit at all.
- **RAG** is search plus a chat model: find the right code, then let the model answer from it. When it fails, check whether the search found the right code before blaming the model.
- It all ran on your laptop, with models from Hugging Face, no cloud and no bill.

Next: [Craftsman · Tutorial 2](/tutorials/openrouter/) (coming soon) swaps your local model for a cloud gateway. Or jump ahead to [Master · Tutorial 1](/tutorials/coding-agent/) — a coding agent that searches with grep and reads files itself, the way Claude Code and Cursor do today.
