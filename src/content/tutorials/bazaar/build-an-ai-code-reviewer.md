---
title: How to build an AI code reviewer
description: >-
  Build an AI code reviewer for merge requests — trigger, context builder,
  structured reviewer model, validator, and publisher — tested on a real buggy
  change with two local models.
pubDate: 2026-12-26
order: 5
---

*Deep dives are the big-picture companions to the tutorials: how real AI systems are put together, with just enough working code to make it concrete.*

**TL;DR:** An AI code reviewer for merge requests (GitLab) or pull requests (GitHub) comes down to five parts: something that **triggers** it, a **context builder** that gathers the diff, a **reviewer** model that returns its findings as structured data, a **validator** that checks those findings against the diff, and a **publisher** that posts comments without spamming the thread. We'll build the core on your laptop, test it on a real buggy change with two different models, and then look at what it takes to run it on every merge request.

---

## The big picture

```mermaid
flowchart LR
    MR["Merge request<br/>opened or updated"] --> TR["Trigger<br/>CI job or webhook"]
    TR --> CB["Context builder<br/>diff, files, team rules"]
    CB --> RV["Reviewer<br/>model returns JSON"]
    RV --> VA{"Validator<br/>is the line in the diff?"}
    VA -->|yes| IN["Inline comment"]
    VA -->|no| GN["General note"]
    IN --> PB["Publisher<br/>one summary, updated on reruns"]
    GN --> PB
```

It's the tool loop from [Journeyman · Tutorial 2](/tutorials/give-it-tools/) pointed at a single job. The model is the reviewer, and everything around it is ordinary code that you control.

## Part 1: the trigger

The reviewer should run whenever a merge request is opened or updated. There are two common ways to start it:

- **A CI job.** The simplest option. On GitLab, a job in `.gitlab-ci.yml` can run only in merge request pipelines, and GitLab hands it the project and merge request IDs as variables. On GitHub, a workflow does the same with the `pull_request` event.
- **A webhook.** GitLab sends a "Merge Request Hook" and GitHub a `pull_request` event to a server you run. That takes more setup, but it lets you respond to things like someone typing `/review` in a comment.

## Part 2: the context builder

The reviewer needs to see what changed. In CI, `git diff` gives you that directly. Through GitLab's API, use the `/merge_requests/:iid/diffs` endpoint. Many examples still use `/changes`, but GitLab deprecated it in version 15.7.

The diff alone is often not enough, though. A good context builder also adds:

- **Surrounding code.** The whole function, its imports and types, and the related tests, so the model isn't judging three lines in isolation.
- **Your team's rules.** A file in the repository, like `REVIEW.md` or `AGENTS.md`, saying what matters to this team and what to ignore. It goes first in the prompt, so it's the same at the start of every request, which also makes it cacheable.
- **Filters.** Leave out lockfiles, generated code and vendored libraries, which waste tokens and produce useless comments. Split very large changes file by file.

## Part 3: the reviewer returns structured data

If the model writes its review as free text, your program can't tell which comment belongs on which line. So you ask for **structured output**: JSON that has to match a schema you define. Every finding comes back with a file, a line, a severity and the comment itself. OpenAI's API calls this structured outputs, and `llama-server` supports it the same way, through a `response_format` with a JSON schema. The model can only produce JSON that fits.

What you ask for matters as much as the format. A reviewer that comments on everything gets ignored, so tell it to flag only real problems, give it a checklist of what to look for, and cap the number of comments. As you'll see below, the checklist made a real difference.

## Part 4: the validator, because models invent line numbers

Models are bad at line numbers. They miscount, or point at a line that isn't part of the change, and GitLab rejects an inline comment on a line that isn't in the diff. So never trust the number. Parse the diff yourself, keep the list of lines the change actually added, and check every finding against it. If the line isn't there, post the finding as a general note on the merge request instead of losing it.

Showing the model the diff with line numbers already printed also helps a lot, because it doesn't have to count.

## Part 5: the publisher, without the spam

The bot posts two kinds of comments: **inline comments** on specific lines, and one **summary** for the whole merge request. Every push to the merge request reruns the review, so the publisher has to be **idempotent**, meaning a rerun updates the bot's earlier summary instead of adding another one. The usual trick is a hidden marker, an HTML comment like `<!-- review-bot -->`, at the start of the summary. On each run, look for a note starting with the marker. If you find one, edit it; if not, create it.

## The code: a reviewer you can run on your laptop

Here's the core, in about 70 lines. It reads `git diff`, numbers the lines for the model, asks for a review as JSON, checks every line number against the diff, and prints what it would post. It doesn't post anything, so it's safe to run anywhere. Save it as `review.py` inside any git repository, and run `python review.py` to review your uncommitted changes, or `python review.py main` to review everything since `main`:

```python
import json, re, subprocess, sys, urllib.request

URL = "http://localhost:8081/v1/chat/completions"   # the 7B coding model (your Apprentice Tutorial 6 llama-server is on 8080)
SKIP = ("package-lock.json", "yarn.lock", "poetry.lock", ".min.js")   # noise not worth reviewing

RULES = """You are a careful code reviewer. Only flag real problems you can see in the change:
bugs, crashes, security issues and broken edge cases. No style nitpicks.
Lines starting with - were removed. Use the line numbers shown on the left.
Check every change against this list:
- removed safety checks, such as a deleted check for empty input
- crashes on empty or missing input
- off-by-one errors in indexes and loops
- passwords, API keys or other secrets written into the code"""

SCHEMA = {"type": "object", "required": ["summary", "comments"], "properties": {
    "summary": {"type": "string"},
    "comments": {"type": "array", "maxItems": 5, "items": {"type": "object",
        "required": ["file", "line", "severity", "comment"], "properties": {
            "file": {"type": "string"},
            "line": {"type": "integer"},
            "severity": {"type": "string", "enum": ["blocker", "suggestion", "nit"]},
            "comment": {"type": "string"}}}}}}

def parse_diff(diff):
    """Return the added lines a comment may point at, {file: {line: text}}, and a numbered view for the model."""
    files, view, path, line, in_hunk = {}, [], None, 0, False
    for row in diff.splitlines():
        if row.startswith("diff --git"):
            path, in_hunk = None, False
        elif not in_hunk and row.startswith("+++ b/"):
            path = None if row.endswith(SKIP) else row[6:]
            if path:
                files[path] = {}
                view.append(f"\nFile: {path}")
        elif row.startswith("@@") and path:
            line, in_hunk = int(re.search(r"\+(\d+)", row).group(1)), True
        elif in_hunk and path:
            if row.startswith(("+", " ")):          # added or unchanged: has a line number
                if row.startswith("+"):             # only added lines can take an inline comment
                    files[path][line] = row
                view.append(f"{line:4} {row}")
                line += 1
            elif row.startswith("-"):               # removed: no line number in the new file
                view.append(f"     {row}")
    return files, "\n".join(view)

def ask(prompt):
    body = json.dumps({"messages": [{"role": "system", "content": RULES}, {"role": "user", "content": prompt}],
                       "response_format": {"type": "json_schema", "json_schema": {"name": "review", "schema": SCHEMA}},
                       "temperature": 0}).encode()
    request = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        return json.loads(json.load(response)["choices"][0]["message"]["content"])

diff = subprocess.run(["git", "diff", *sys.argv[1:]], capture_output=True, text=True).stdout
files, view = parse_diff(diff)
report = ask("Review this change:\n" + view)

print("Summary:", report["summary"], "\n")
for c in report["comments"]:
    if c["line"] in files.get(c["file"], {}):       # never trust a line number: check it against the diff
        where = f'{c["file"]}:{c["line"]}'
    else:
        where = f'{c["file"]} (line {c["line"]} wasn\'t added by this change, so this becomes a general note)'
    print(f'[{c["severity"].upper()}] {where}\n    {c["comment"]}\n')
```

### Testing it on a real bug

To test it, I wrote a small file in a throwaway repository, committed it, then changed it in three bad ways: I added a hard-coded API key, deleted the check that stops `average` from crashing on an empty list, and introduced an off-by-one error in `last_item`. This is the numbered view the reviewer sends to the model:

```
File: calc.py
   1 +API_KEY = "sk-live-1234567890abcdef"
   2 +
   3  def average(numbers):
     -    if not numbers:
     -        return 0
   4      return sum(numbers) / len(numbers)
   5  
   6  def last_item(items):
     -    return items[len(items) - 1]
   7 +    return items[len(items)]
   8 +
   9 +def greet(name):
  10 +    return "Hello, " + name
```

**First try: the tiny 0.5B model from the tutorials.** The plumbing worked perfectly: valid JSON, every field filled in. The review itself was nonsense. It flagged four lines with "Variable is not initialized, which could lead to a security vulnerability" and missed all three real problems.

**Second try: a 7B coding model.** It runs on the same laptop. Start it in a second terminal, and `review.py` above already points at it:

```bash
llama-server -hf Qwen/Qwen2.5-Coder-7B-Instruct-GGUF:Q4_K_M --port 8081
```

It's a 4.7 GB download the first time. This time the review was real. In about 8 seconds it found the off-by-one error, explained it, and gave the right fix. But it missed the hard-coded key and the deleted empty-list check, and it added a docstring suggestion despite being told to skip nitpicks.

**Third try: the same 7B model with the checklist** that's now in `RULES` above:

```bash
python review.py
```

```
Summary: The change introduces several issues.

[BLOCKER] calc.py:1
    API keys should not be hardcoded in the code. This is a security risk.

[BLOCKER] calc.py (line 6 wasn't added by this change, so this becomes a general note)
    The function `last_item` will crash if the input list is empty. The line `return items[len(items)]` is off-by-one and will raise an `IndexError`.

[BLOCKER] calc.py:9
    The function `greet` does not handle the case where the input name is `None` or an empty string. This could lead to a `TypeError`.
```

Two of the three real problems, both correct. It still missed the deleted check in `average`, the subtlest of the three, because spotting it means noticing what's *gone*. Its comment on `greet` is a stretch. And it pointed at line 6, where the function starts, instead of line 7, where the bug is. Line 6 wasn't added by the change, so the validator turned that finding into a general note instead of a broken inline comment. That's exactly the job the validator is there for.

That's a fair picture of AI review in general. It's a useful second pair of eyes that catches real bugs, misses some and invents others. It's a reason to keep a human approving merges, not a replacement for one.

## Running it on every merge request

To make it a real bot, run it in CI and swap the `print` for a publisher. This part wasn't run for this article; check it against your GitLab version's API documentation before relying on it.

A job that runs only for merge requests:

```yaml
ai-review:
  image: python:3.12
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  variables:
    GIT_DEPTH: 0                       # fetch the full history so git diff can see the base
  script:
    - python review.py "$CI_MERGE_REQUEST_DIFF_BASE_SHA"
```

Two things change in CI. Your laptop's `llama-server` isn't reachable from there, so point `URL` at a model server the CI runner can reach, like OpenAI's API or your company's model gateway, and add its API key to the request headers. And posting needs a GitLab token: create a project access token with the `api` scope and store it as a masked CI/CD variable.

The publisher, using GitLab's notes and discussions APIs:

```python
import json, os, urllib.request

API = os.environ["CI_API_V4_URL"]                    # set by GitLab in every CI job
MR = f'{API}/projects/{os.environ["CI_PROJECT_ID"]}/merge_requests/{os.environ["CI_MERGE_REQUEST_IID"]}'
TOKEN = os.environ["REVIEW_BOT_TOKEN"]              # a project access token with the api scope
MARKER = "<!-- review-bot -->"                      # lets reruns find the bot's own summary

def gitlab(method, url, data=None):
    body = json.dumps(data).encode() if data is not None else None
    request = urllib.request.Request(url, data=body, method=method,
                                     headers={"PRIVATE-TOKEN": TOKEN, "Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        return json.load(response)

def post_summary(text):
    body = f"{MARKER}\n**AI review:** {text}"
    for note in gitlab("GET", f"{MR}/notes?per_page=100"):
        if note["body"].startswith(MARKER):          # posted before: update it instead
            return gitlab("PUT", f'{MR}/notes/{note["id"]}', {"body": body})
    return gitlab("POST", f"{MR}/notes", {"body": body})

def post_inline(path, line, text):
    version = gitlab("GET", f"{MR}/versions")[0]    # the latest version of the merge request
    position = {"position_type": "text", "old_path": path, "new_path": path, "new_line": line,
                "base_sha": version["base_commit_sha"], "start_sha": version["start_commit_sha"],
                "head_sha": version["head_commit_sha"]}
    return gitlab("POST", f"{MR}/discussions", {"body": text, "position": position})

def post_note(text):
    return gitlab("POST", f"{MR}/notes", {"body": text})
```

`post_inline` is for findings the validator accepted, and `post_note` is for the rest. One gap is left for you: inline comments from earlier runs don't get cleaned up. Put the marker in those too, so a rerun can find and resolve them.

## Guardrails that separate a good reviewer from a noisy bot

- **Let the machines do the machine checks.** Run linters, type checkers, tests and secret scanners first, and give their results to the model as facts. The model's time is better spent on logic, edge cases, security and how the change fits the rest of the code.
- **Insist on high signal.** No formatting comments CI already handles, a concrete failure for every finding ("crashes when the list is empty"), and a cap on comments per merge request. Five to eight is plenty. Engineers mute bots that nag.
- **Never trust a line number.** Check it against the diff, as `review.py` does.
- **Protect your secrets.** On merge requests from forks, don't run the contributor's code with tokens that can write, and don't expose your model API key in public CI.
- **Learn from the reactions.** Track which bot comments get resolved and which get dismissed, and keep the team's rules in a `REVIEW.md` in the repository, where anyone can improve them.

## Build or buy?

**Build your own** when you need custom internal tools, have strict rules about where code may be sent, or want the reviewer to know things specific to your codebase.

**Start with something existing** when you mainly want quick summaries and basic suggestions. Many code hosts and coding agents can already review merge requests from a CI step, with no webhook server to maintain. Even then, building the small version above once is the best way to understand what those tools are doing, and where they'll go wrong.

## What's next

`review.py` only reads. Give it read-only tools from [Journeyman · Tutorial 2](/tutorials/give-it-tools/), like searching for where a changed function is called or reading its tests, and it can follow the change through the codebase instead of guessing from the diff alone. That's the same loop, now pointed at your pull requests.

Next: [The Bazaar · Tutorial 6](/tutorials/teach-a-model-a-book/) — fine-tune the same small Qwen on *Paradise Lost*, measure what it knew before, and see what LoRA actually changes. When you want a pass/fail grid for prompts like the six questions in that lesson, [The Bazaar · Tutorial 2](/tutorials/test-prompts-with-promptfoo/) is the eval bench.
