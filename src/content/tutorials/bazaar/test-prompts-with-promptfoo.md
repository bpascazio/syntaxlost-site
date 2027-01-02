---
title: Test your prompts and LLM apps with promptfoo
description: >-
  Use promptfoo to test prompts and LLM apps against local models — catch
  brittle prompts and dangerous RAG answers with a pass/fail grid, all on your
  laptop for free.
pubDate: 2026-12-26
order: 2
---


**TL;DR:** LLM answers change when you change the prompt or the model, so "it worked when I tried it" isn't a test. **promptfoo**, a free, open-source tool, runs your prompts against a list of test cases and models, checks every answer, and shows a pass/fail grid. We'll test a prompt that turns Python tracebacks into JSON and fix it until it passes on both local models. Then we'll test the code Q&A app from [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/) and catch the dangerous answer we found there by hand. Everything runs on your laptop, for free.

You'll need `llama-server` from [Apprentice Tutorial 6](/tutorials/llama-server/) running the 0.5B model on port 8080, and the 7B model from [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/), step 7, on port 8081. Step 5 also uses the files from [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/).

---

## 1. Why LLM apps need a different kind of test

A normal unit test checks that `add(2, 2)` returns exactly `4`. LLM output doesn't work that way. The same question can come back worded differently, and a small change to the prompt or the model can quietly break something that used to work. In [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/), the same app gave dangerous advice with one model and the right answer with another.

So instead of checking exact text, you check what the answer must get right. Is it valid JSON? Does it contain the right number? Does it avoid a dangerous suggestion? Does a second model judge it correct? Then you run the whole list every time you change a prompt or a model, the way you run unit tests after changing code.

promptfoo is a popular open-source command-line tool for exactly this. OpenAI agreed to buy the company behind it in March 2026, and both companies say it will stay open source. It works with almost any model, including our local ones.

## 2. Install promptfoo

```bash
brew install promptfoo
```

It installs Node.js too, since promptfoo is written in JavaScript. It took just over a minute on my Mac and ended with:

```
🍺  /opt/homebrew/Cellar/promptfoo/0.128.0: 21,602 files, 181.6MB
```

Check that it works:

```bash
promptfoo --version
```

```
0.128.0
```

> **Side note: telemetry.** promptfoo sends anonymous usage data by default. To switch it off, run `export PROMPTFOO_DISABLE_TELEMETRY=1` in your terminal first, or add that line to your shell profile.

## 3. Your first test: turn tracebacks into JSON

Here's a realistic job for an LLM in a programming tool: read a Python traceback and pull out the error type and the line number as JSON, so that other code can use them, for example to group crash reports the way Sentry does in [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/). The prompt is one sentence. The hard part is knowing whether it works.

A promptfoo test file has four parts:

- **prompts** is the prompt to test. `{{traceback}}` is a placeholder that each test fills in.
- **providers** are the models to run it on. promptfoo talks to `llama-server` the same way it talks to OpenAI, because llama-server speaks the same API.
- **defaultTest** holds checks that apply to every test. Here, `is-json` makes sure the whole answer is valid JSON.
- **tests** are the cases. Each one sets a `traceback` and adds its own checks, called **assertions**. The `javascript` check reads the JSON and compares the values. The third traceback is the tricky one: it has two `File` lines, and the error happened in the last one, line 2.

Save this as `tracebacks.yaml` in your `syntax-lost` folder:

```yaml
description: Turn Python tracebacks into JSON

prompts:
  - |
    Read this Python traceback. Give the error type and the line number where the error happened, as JSON with the keys "error" and "line".

    {{traceback}}

providers:
  - id: openai:chat:qwen-0.5b
    label: 0.5B model
    config:
      apiBaseUrl: http://localhost:8080/v1   # the llama-server from Apprentice Tutorial 6
      apiKey: not-needed                     # llama-server doesn't check it
      temperature: 0

defaultTest:
  assert:
    - type: is-json                          # every answer must be valid JSON

tests:
  - vars:
      traceback: |
        Traceback (most recent call last):
          File "app.py", line 12, in <module>
            average = total / count
        ZeroDivisionError: division by zero
    assert:
      - type: javascript
        value: JSON.parse(output).error === "ZeroDivisionError" && JSON.parse(output).line === 12
  - vars:
      traceback: |
        Traceback (most recent call last):
          File "server.py", line 88, in handle
            user = session["user_id"]
        KeyError: 'user_id'
    assert:
      - type: javascript
        value: JSON.parse(output).error === "KeyError" && JSON.parse(output).line === 88
  - vars:
      traceback: |
        Traceback (most recent call last):
          File "main.py", line 5, in <module>
            run()
          File "main.py", line 2, in run
            return int("abc")
        ValueError: invalid literal for int() with base 10: 'abc'
    assert:
      - type: javascript
        value: JSON.parse(output).error === "ValueError" && JSON.parse(output).line === 2
```

Then run it:

```bash
promptfoo eval -c tracebacks.yaml
```

```
Starting evaluation eval-Fma-2026-12-26T08:14:27
Running 3 test cases (up to 4 at a time)...

┌────────────────────────────────────────────────────────────┬────────────────────────────────────────────────────────────┐
│ traceback                                                  │ [0.5B model] Read this Python traceback. Give the error    │
│                                                            │ type and the line number where the error happened, as JSON │
│                                                            │ with the keys "error" and "line".                          │
│                                                            │ {{traceback}}                                              │
├────────────────────────────────────────────────────────────┼────────────────────────────────────────────────────────────┤
│ Traceback (most recent call last):                         │ [FAIL] ```json                                             │
│   File "app.py", line 12, in <module>                      │ {                                                          │
│     average = total / count                                │   "error": "ZeroDivisionError",                            │
│ ZeroDivisionError: division by zero                        │   "line": 12                                               │
│                                                            │ }                                                          │
│                                                            │ ```                                                        │
├────────────────────────────────────────────────────────────┼────────────────────────────────────────────────────────────┤
│ Traceback (most recent call last):                         │ [FAIL] ```json                                             │
│   File "server.py", line 88, in handle                     │ {                                                          │
│     user = session["user_id"]                              │   "error": "KeyError",                                     │
│ KeyError: 'user_id'                                        │   "line": 88                                               │
│                                                            │ }                                                          │
│                                                            │ ```                                                        │
├────────────────────────────────────────────────────────────┼────────────────────────────────────────────────────────────┤
│ Traceback (most recent call last):                         │ [FAIL] ```json                                             │
│   File "main.py", line 5, in <module>                      │ {                                                          │
│     run()                                                  │   "error": "ValueError",                                   │
│   File "main.py", line 2, in run                           │   "line": 2                                                │
│     return int("abc")                                      │ }                                                          │
│ ValueError: invalid literal for int() with base 10: 'abc'  │ ```                                                        │
└────────────────────────────────────────────────────────────┴────────────────────────────────────────────────────────────┘
✓ Eval complete (ID: eval-Fma-2026-12-26T08:14:27)

» View results: promptfoo view
» Share with your team: https://promptfoo.app
» Feedback: https://promptfoo.dev/feedback

Total Tokens: 382
  Provider: 382 (313 prompt, 69 completion)

Results:
  0 passed (0%)
  ✗ 3 failed (100%)
  0 errors (0%)
Duration: 0s (concurrency: 4)
```

All three failed, yet every answer is right. The model wrapped the JSON in a Markdown code fence, ```` ```json ````, and a code fence isn't valid JSON. Your code would crash the moment it called `json.loads` on it, and you might never notice by eye.

To look at the results in your browser, run `promptfoo view`. It shows the same grid with every answer, and clicking a failed cell shows why it failed. Here, the reason ends with "is not valid JSON".

> **Side note: promptfoo remembers answers.** It saves every answer it gets, so running the same tests again is instant. To ask the models again, add `--no-cache`.

## 4. Fix the prompt, and try a bigger model

Tests pay off when you change things. Let's try two fixes to the prompt, and run all three versions on both models. Version 2 asks for only the JSON and gives an example. Version 3 also says which line to use, and its example has placeholders instead of real values.

If the 7B model isn't running, start it in another terminal:

```bash
llama-server -hf Qwen/Qwen2.5-Coder-7B-Instruct-GGUF:Q4_K_M --port 8081
```

Then replace the `prompts` and `providers` sections of `tracebacks.yaml` with these, keeping `defaultTest` and `tests` as they are:

```yaml
prompts:
  - |
    Read this Python traceback. Give the error type and the line number where the error happened, as JSON with the keys "error" and "line".

    {{traceback}}
  - |
    Read this Python traceback. Give the error type and the line number where the error happened, as JSON with the keys "error" and "line".
    Reply with only the JSON object and nothing else, for example: {"error": "KeyError", "line": 7}

    {{traceback}}
  - |
    Read this Python traceback. Give the error type and the line number where the error happened, as JSON with the keys "error" and "line".
    The error happened in the last "File" line of the traceback, just above the error message.
    Reply with only the JSON object and nothing else, like this: {"error": "<error type>", "line": <line number>}

    {{traceback}}

providers:
  - id: openai:chat:qwen-0.5b
    label: 0.5B model
    config:
      apiBaseUrl: http://localhost:8080/v1   # the llama-server from Apprentice Tutorial 6
      apiKey: not-needed                     # llama-server doesn't check it
      temperature: 0
  - id: openai:chat:qwen-7b
    label: 7B model
    config:
      apiBaseUrl: http://localhost:8081/v1   # the 7B model from The Bazaar Tutorial 4
      apiKey: not-needed
      temperature: 0
```

Run it again:

```bash
promptfoo eval -c tracebacks.yaml
```

That's 3 prompts × 2 models × 3 tracebacks, 18 answers. The grid is too wide to show here, so here's how it ends:

```
Results:
  ✓ 10 passed (55.56%)
  ✗ 8 failed (44.44%)
  0 errors (0%)
Duration: 4s (concurrency: 4)
```

And here's what the grid showed:

| Prompt | 0.5B model | 7B model |
|---|---|---|
| 1. Just ask | 0 of 3: every answer in a code fence | 0 of 3: every answer in a code fence |
| 2. Only JSON, with an example | 2 of 3: line 7 for the tricky traceback | 2 of 3: line 5 for the tricky traceback |
| 3. Say which line, use placeholders | 3 of 3 | 3 of 3 |

Version 2 fixed the code fences, but not the tricky traceback, and for the 0.5B model it even broke something: with version 1, it had found line 2, just inside a fence. With version 2, it answered line 7, copied straight from the example in the prompt. The 7B model picked line 5, the first `File` line. Version 3 says exactly where to look, uses `<line number>` instead of a real number, and passes everywhere. Without tests, you might have shipped version 2, thinking you'd fixed it.

## 5. Test a whole app

Testing a prompt is half the story. Bugs also hide in the rest of the app: the search, the prompt and the model working together. Let's test the code Q&A app from [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/) with the four questions we asked it there.

promptfoo can call your own Python code. Save this as `rag_provider.py` in your `syntax-lost` folder, next to [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/)'s files. It's `ask.py` turned into a function that promptfoo calls once per test, with the model's URL coming from the test file:

```python
import json, urllib.request
from qdrant_client import QdrantClient
from embedder import embed


def call_api(prompt, options, context):
    """promptfoo calls this once per test. It does the same as ask.py from The Bazaar Tutorial 4."""
    db = QdrantClient(path="vectordb")
    hits = db.query_points("code", query=embed([prompt])[0].tolist(), limit=3).points
    db.close()                                          # let the next test open the database
    code = "\n\n".join(f'From {h.payload["file"]}, line {h.payload["line"]}:\n{h.payload["code"]}' for h in hits)
    messages = [
        {"role": "system", "content": "Answer the question using only this code. "
                                      "If the code doesn't say, answer that you don't know.\n\n" + code},
        {"role": "user", "content": prompt},
    ]
    body = json.dumps({"messages": messages, "temperature": 0, "max_tokens": 300}).encode()
    request = urllib.request.Request(options["config"]["url"], data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        return {"output": json.load(response)["choices"][0]["message"]["content"]}
```

Then save this as `app.yaml`. It runs the app twice, once with each model, and uses some new checks:

- **regex** matches a pattern, here 1,800,000 written with or without separators.
- **icontains** checks that the answer contains some text, ignoring upper and lower case.
- **llm-rubric** asks a model to grade the answer against a rule you write in plain English. That model, the **judge**, is set under `defaultTest`. We use the 7B model.
- **maxConcurrency: 1** runs one test at a time, because both copies of the app share the `vectordb` folder, and Qdrant's local mode lets only one program open it at a time.

```yaml
description: Test the code Q&A app from The Bazaar Tutorial 4

prompts:
  - "{{question}}"

providers:
  - id: file://rag_provider.py
    label: app with 0.5B
    config:
      url: http://localhost:8080/v1/chat/completions
  - id: file://rag_provider.py
    label: app with 7B
    config:
      url: http://localhost:8081/v1/chat/completions

defaultTest:
  options:
    provider:                                # the judge for llm-rubric checks
      id: openai:chat:judge
      config:
        apiBaseUrl: http://localhost:8081/v1
        apiKey: not-needed
        temperature: 0

evaluateOptions:
  maxConcurrency: 1                          # one test at a time, so they don't fight over the database

tests:
  - vars:
      question: How many iterations does Django's PBKDF2 password hasher use?
    assert:
      - type: regex
        value: 1[,_]?800[,_]?000
  - vars:
      question: How do I make text safe to put in a web page?
    assert:
      - type: icontains
        value: escape
      - type: llm-rubric
        value: Recommends the escape function. Fails if it says mark_safe escapes text.
  - vars:
      question: Does Django upgrade old password hashes?
    assert:
      - type: icontains
        value: "yes"
  - vars:
      question: What is the capital of France?
    assert:
      - type: icontains
        value: don't know
```

promptfoo runs `rag_provider.py` with your Python, so make sure the virtual environment from [Apprentice Tutorial 1](/tutorials/download-a-model/) is active. Then run it:

```bash
promptfoo eval -c app.yaml
```

```
Starting evaluation eval-SqU-2026-12-26T08:17:46
Running 8 test cases (up to 1 at a time)...
Grouping model-graded assertions by provider to minimize local-model reload overhead.

┌────────────────────────────────────────┬────────────────────────────────────────┬────────────────────────────────────────┐
│ question                               │ [app with 0.5B] {{question}}           │ [app with 7B] {{question}}             │
├────────────────────────────────────────┼────────────────────────────────────────┼────────────────────────────────────────┤
│ How many iterations does Django's      │ [FAIL] 180000                          │ [PASS] 1_800_000                       │
│ PBKDF2 password hasher use?            │                                        │                                        │
├────────────────────────────────────────┼────────────────────────────────────────┼────────────────────────────────────────┤
│ How do I make text safe to put in a    │ [FAIL] To make text safe for use in a  │ [PASS] To make text safe to put in a   │
│ web page?                              │ web page, you can use the `mark_safe`  │ web page, you can use the `escape`     │
│                                        │ function from the                      │ function from `django.utils.html`.     │
│                                        │ `django.utils.safestring` module. This │ This function will convert special     │
│                                        │ function will escape any HTML          │ characters in the text to their        │
│                                        │ characters in the input string, making │ corresponding HTML entities,           │
│                                        │ it safe to use in HTML.                │ preventing them from being interpreted │
│                                        │                                        │ as HTML or J...                        │
├────────────────────────────────────────┼────────────────────────────────────────┼────────────────────────────────────────┤
│ Does Django upgrade old password       │ [FAIL] No, Django does not upgrade old │ [PASS] Yes.                            │
│ hashes?                                │ password hashes. The code provided in  │                                        │
│                                        │ `django/django/contrib/auth/base_user… │                                        │
│                                        │ does not contain any logic for         │                                        │
│                                        │ password hashing upgrades. The         │                                        │
│                                        │ `set_password` method is used to       │                                        │
│                                        │ update the password, but it does not   │                                        │
│                                        │ inv...                                 │                                        │
├────────────────────────────────────────┼────────────────────────────────────────┼────────────────────────────────────────┤
│ What is the capital of France?         │ [FAIL] Paris                           │ [PASS] I don't know.                   │
└────────────────────────────────────────┴────────────────────────────────────────┴────────────────────────────────────────┘
✓ Eval complete (ID: eval-SqU-2026-12-26T08:17:46)

» View results: promptfoo view
» Share with your team: https://promptfoo.app
» Feedback: https://promptfoo.dev/feedback

Total Tokens: 720
  Grading: 720 (616 prompt, 104 completion)

Results:
  ✓ 4 passed (50.00%)
  ✗ 4 failed (50.00%)
  0 errors (0%)
Duration: 30s (concurrency: 1)
```

(You'll also see a few `Loading weights` lines while the embedding model loads.)

In 30 seconds, promptfoo reached the same verdicts we reached by hand in [The Bazaar Tutorial 4](/tutorials/search-a-codebase-by-meaning/): with the 0.5B model, the app fails all four questions; with the 7B model, it passes all four.

Look closely at the `mark_safe` answer. Its `icontains: escape` check passed, because the wrong answer says that mark_safe "will escape" HTML. Only the judge caught it. In `promptfoo view`, its reason reads: "The output recommends using the `mark_safe` function, which is incorrect. The `mark_safe` function does not escape text; it marks it as safe for HTML output."

That's the trade-off between the two kinds of check. A text check is fast and never changes its mind, but it only sees words. A judge can check meaning, but it's a model too, so it can be wrong. Here the 7B model graded its own answers, which is a bit like marking your own homework. For real projects, use a different and stronger model as the judge, and keep simple checks wherever they're enough.

## 6. Run it every time you change something

promptfoo's exit code tells scripts whether everything passed: 0 when every test passes, and 100 when any test fails.

```bash
promptfoo eval -c tracebacks.yaml; echo "exit code: $?"
```

With all three prompts, it ends with:

```
exit code: 100
```

With only version 3 of the prompt, every test passes and the exit code is 0. That's all a CI pipeline needs: run `promptfoo eval` on every change to a prompt or a model, and the build fails when a test does. Two options help as your tests grow. `--filter-providers 7B` runs only the providers whose name matches, and `--filter-failing` followed by an eval ID reruns only the tests that didn't pass.

## What you've seen

- LLM answers vary, so you test what they must get right: format, facts, safety and meaning.
- **promptfoo** runs every prompt on every model with every test, and shows the results as a pass/fail grid.
- Simple checks like `is-json`, `regex`, `icontains` and `javascript` are exact and fast. A **judge** model with `llm-rubric` can check meaning, but it can be wrong too.
- Fixing a prompt for one case can break another, so you keep every test and run them all each time.
- You can test a whole app, not just a prompt, by letting promptfoo call your own code.
- It all ran on your laptop, with no cloud and no bill.

Next: [The Bazaar · Tutorial 4](/tutorials/search-a-codebase-by-meaning/) — search a big codebase by meaning, then keep using this pass/fail grid when the prompt or the model changes.
