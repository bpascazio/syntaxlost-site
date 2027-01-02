---
title: 'Build an AI news radar: LLM-as-judge with Horizon'
description: >-
  Write a small LLM judge that ranks Hacker News against a plain Markdown list of what you
  care about, learn to judge the judge, then run Horizon, a self-hosted AI news radar, on
  DeepSeek V4.1 Flash 1214 or your own llama-server.
pubDate: 2026-12-29
order: 1
---

**TL;DR:** An **LLM-as-judge** is a model that reads something, compares it with a rubric you wrote, and returns a score and a reason as JSON. Your code makes the decision. In this lesson you build one in about 60 lines of Python. It ranks today's [Hacker News](https://news.ycombinator.com/) front page against a plain Markdown list of what you care about. Then you test it the way you'd test any judge, and watch it invent reasons, overcorrect, and settle down once you show it labeled examples. Finally you install [Horizon](https://github.com/Thysrael/Horizon), an open-source news radar that runs the same idea as a full pipeline: more sources, comments and article text as evidence, a score threshold, deduplication, a written Markdown digest, an MCP server, and an agent skill.

You'll need:

- Your OpenRouter key from [Journeyman · Tutorial 5](/tutorials/openrouter/), with a low credit limit on it, or `llama-server` from [Apprentice · Tutorial 6](/tutorials/llama-server/).
- Python 3.8 or newer for the judge. The `syntax-lost` virtual environment you've been using is perfect. Horizon wants Python 3.11.5 or newer, and the `uv` tool you'll install in section 6 fetches that for you.
- `git`.

> **Side note: what we tested.** On December 29, 2026 we ran `judge.py` against that morning's Hacker News front page with Qwen3.5-4B on `llama-server`, at temperature 0 with thinking turned off, on an Apple M5 laptop with 24 GB of memory. Every score and reason below comes from those runs. The front page changes by the hour, so your stories and scores will differ. We also ran Horizon v2.1.0 end to end with the same model and the profile from section 7, and section 9 shows what it produced.

---

## 1. What a judge is

Judges show up all over LLM software. A code reviewer decides which lines of a change deserve a comment. A search tool ranks results by how well they answer the question. A test suite asks a model whether an answer is correct. An LLM-as-judge makes that pattern explicit:

```
what you care about (Markdown) ─┐
                                ├─▶ judge model ─▶ {"score": 8, "reason": "..."} ─▶ your code: keep it if score ≥ 7
one story (title + link) ───────┘
```

Every judge has three parts:

1. **A rubric.** What counts as good, in plain words. Here it's a list of your interests and a scoring scale.
2. **Evidence.** What the judge gets to look at. Here it starts as just a title and a link.
3. **An output contract.** The exact shape of the answer, so your code can read it. Here it's JSON with a `score` and a `reason`.

The model only scores. The decision, keeping a story when its score is 7 or more, lives in your code. That split is what makes a judge testable. You can read every reason, change the rubric, and run the same stories again.

## 2. Write down what you care about

In your [terminal]{tool:terminal}, inside `syntax-lost` with the virtual environment active:

```bash
mkdir news-judge
cd news-judge
```

Put your key in this terminal session, with your real key in place of `sk-or-...`. Skip this line to use your local `llama-server` instead.

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

Now save the rubric as `interests.md`. Use these lines to start, then make them yours:

```markdown
# What I care about

- Running LLMs on my own machine: llama.cpp, Ollama, GGUF files, quantization, small open-weight models.
- Coding agents and the software around them: tool loops, MCP, skills, evals.
- Python tooling and anything that makes everyday programming faster.

# What I skip

- Funding rounds, stock prices, and who got hired or fired.
- Phone launches and gadget reviews.
- Politics, unless it changes how software gets built or shipped.

# How to score

- 9-10: I'd stop what I'm doing to read it.
- 7-8: Worth reading today.
- 4-6: Mildly interesting. The title is enough.
- 0-3: Not for me.
```

That's the whole profile. It's ordinary Markdown, and the judge reads it exactly as you wrote it.

## 3. The judge: `judge.py`

Type the judge in three parts, one after another, into a single file named `judge.py`.

**Part 1: the switch, the reader, and the rules.** The switch at the top is the one from Journeyman 5: OpenRouter when `OPENROUTER_API_KEY` is set, `llama-server` otherwise. `RULES` is the system prompt. It joins the output contract to your `interests.md`.

```python
import json, os, sys, urllib.request

API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
if API_KEY:
    URL = "https://openrouter.ai/api/v1/chat/completions"
    MODEL = os.environ.get("OPENROUTER_MODEL", "deepseek/deepseek-v4.1-flash-1214")
else:
    URL = "http://localhost:8080/v1/chat/completions"  # llama-server from Apprentice Tutorial 6
    MODEL = None

HN = "https://hacker-news.firebaseio.com/v0"
PROFILE = open("interests.md", encoding="utf-8").read()
RULES = """You are a news judge. Score one story from 0 to 10 for the reader below.
Use only the title and link. Reply with JSON only, no other text:
{"score": <number 0-10>, "reason": "<one short sentence>"}

# The reader
""" + PROFILE


def get_json(url):
    with urllib.request.urlopen(url, timeout=30) as response:
        return json.load(response)
```

`HN` is the public [Hacker News API](https://github.com/HackerNews/API). It needs no key: `topstories.json` lists the IDs on the front page, and `item/<id>.json` gives one story's title and link.

**Part 2: judge one story.** This sends the rules and one story, and reads the JSON back.

```python
def judge(story):
    body = {
        "messages": [
            {"role": "system", "content": RULES},
            {"role": "user", "content": f"Title: {story['title']}\nLink: {story.get('url', 'none')}"},
        ],
        "temperature": 0,
    }
    headers = {"Content-Type": "application/json"}
    if MODEL:
        body["model"] = MODEL
    else:
        body["chat_template_kwargs"] = {"enable_thinking": False}  # answer without a thinking phase
    if API_KEY:
        headers["Authorization"] = f"Bearer {API_KEY}"
        headers["HTTP-Referer"] = "https://syntaxlost.com"
        headers["X-OpenRouter-Title"] = "Syntax Lost news judge"
    request = urllib.request.Request(URL, data=json.dumps(body).encode(), headers=headers)
    with urllib.request.urlopen(request, timeout=300) as response:
        text = json.load(response)["choices"][0]["message"]["content"]
    return json.loads(text[text.find("{"):text.rfind("}") + 1])
```

Three details matter:

- **`"temperature": 0`** asks for the most likely answer every time. Section 4 shows why a judge wants that.
- **`chat_template_kwargs`** only goes to `llama-server`. Qwen3.5, the model Apprentice 6 recommends, thinks out loud before it answers. A score doesn't need that, and turning it off makes each call much faster.
- **The last line** keeps only the text from the first `{` to the last `}`. Models sometimes wrap JSON in a code fence or add a word before it, and this ignores both.

**Part 3: score the front page.** This judges the top stories, prints each score as it arrives, then lists the ones worth your time.

```python
count = int(sys.argv[1]) if len(sys.argv) > 1 else 15
results = []
for story_id in get_json(f"{HN}/topstories.json")[:count]:
    story = get_json(f"{HN}/item/{story_id}.json")
    verdict = judge(story)
    results.append((float(verdict["score"]), story["title"], verdict["reason"]))
    print(f"{verdict['score']:>4}  {story['title']}")

print("\nWorth your time:")
for score, title, reason in sorted(results, reverse=True):
    if score >= 7:
        print(f"{score:>4}  {title}\n      {reason}")
```

Run it:

```bash
python judge.py
```

Add a number, like `python judge.py 30`, to judge more stories. Here's our first run, with the small local model:

```
   2  AI Is Making Everything Sound the Same
   4  Removing a fraud prevention test from Claude
   0  rm -rf /usr (2011)
   8  OpenRouter for Uncensored Models
   9  Claymation with Three.js
   0  Humane
   0  NetBSD: The operating system that refuses to retire
   0  What will enter the public domain in 2027?
   8  The Mind of a DeepSeek Engineer
   8  Major breach of Ansible's official registry
   4  The recovery of the Morris Worm's original source code, after 38 years
   9  Time to DeClaude
   9  Check if Claude Desktop's hidden device check ran on your computer
   2  DeFormer: Latent-Based Music Source Separation Beyond Four Stems
   0  Gratitude in the Time of Private Equity

Worth your time:
 9.0  Time to DeClaude
      This story is highly relevant as it discusses the technical trade-offs of running open-weight models locally, which directly addresses your interest in LLM deployment and quantization.
 9.0  Claymation with Three.js
      This story is a perfect match for your interest in running LLMs and coding agents, as it demonstrates a practical, high-quality Python tooling example using Three.js for 3D visualization.
 ...
```

Fifteen stories took 48.7 seconds on the laptop. It works. Now find out whether it's right.

## 4. Judge the judge

A score on its own tells you very little. The reason is where a judge shows its work, so read the reasons first.

### Read the reasons

Look at Claymation again. The judge calls it "a practical, high-quality Python tooling example using Three.js". Three.js is a JavaScript library, and the title says nothing about Python. The judge wanted the story to fit, so it made up a fit.

Count the high scores too. Six of fifteen stories scored 8 or more, and three got a 9. A judge that likes almost everything lets almost everything through.

### Try a stricter prompt

The obvious fix is firmer wording. We froze the fifteen stories in a file so every version of the judge saw the same input (by then one story had dropped off the front page and "Show HN: gpucc – A C compiler that runs on the GPU" had taken its place). Then we tightened `RULES`:

```
You are a strict news judge. Decide whether one story is worth this reader's time.
Use only the title and link, and never guess what the article says.
If the title does not clearly match something the reader cares about, score 3 or lower.
Reply with JSON only, reason first:
{"reason": "<name the interest the title matches, or say none>", "score": <number 0-10>}
```

Putting the reason first makes the model explain before it commits to a number. Here's what moved:

| Story | First prompt | Strict prompt |
|---|---|---|
| Claymation with Three.js | 9 | 2 |
| Check if Claude Desktop's hidden device check ran | 9 | 2 |
| Time to DeClaude | 9 | 2 |
| Show HN: gpucc | 9 | 2 |
| OpenRouter for Uncensored Models | 8 | 3 |
| Major breach of Ansible's official registry | 8 | 2 |
| The Mind of a DeepSeek Engineer | 8 | 5 |

Now nothing scores above 5, so nothing would ever reach you. The reasons got long, and some invent rules of their own. For the Ansible breach the judge wrote "The reader explicitly skips general security news", and `interests.md` never says that. Stern wording slid the whole scale down. It didn't show the judge where your line is.

### Show it examples

Put the first prompt back, and add labeled examples to the bottom of `interests.md`:

```markdown
# Examples

- "llama.cpp adds a faster GGUF loader": 9. Local LLMs, exactly my thing.
- "uv 1.0 is out": 8. Python tooling I use every day.
- "A new GPU scheduler for Kubernetes": 4. Infrastructure, not my focus.
- "Building a game engine in Rust": 3. Fun, but not on my list.
- "AI startup raises $200M": 1. Funding news.
```

Same fifteen stories, same model:

| Story | First prompt | With examples |
|---|---|---|
| Claymation with Three.js | 9 | 4 |
| Show HN: gpucc | 9 | 4 |
| OpenRouter for Uncensored Models | 8 | 4 |
| Major breach of Ansible's official registry | 8 | 4 |
| The Mind of a DeepSeek Engineer | 8 | 8 |
| Time to DeClaude | 9 | 9 |
| Check if Claude Desktop's hidden device check ran | 9 | 9 |

The reasons got honest too. Claymation now reads: "This is a fun creative project using Three.js, but it doesn't align with your focus on local LLMs, coding agents, or Python tooling."

Examples work because they show the shape of your scale instead of describing it. "Fun, but not on my list: 3" tells the judge more than any adjective. It's the same trick as few-shot prompting, aimed at a rubric.

### Titles are thin evidence

Two stories kept their 9s. For "Check if Claude Desktop's hidden device check ran on your computer", the judge wrote that it's "a direct, practical tool for running LLMs locally". Nothing in the title says that. The judge only sees about ten words, so when a title is close to your interests, it fills in the rest.

A better rubric can't fix missing evidence. The fix is to show the judge more: the article text, or what people said about it in the comments. That's one of the main things Horizon adds.

### The same answer isn't the right answer

Last test: we judged six stories five times each, at two temperatures.

| Story | Temperature 0 | Temperature 0.8 |
|---|---|---|
| AI Is Making Everything Sound the Same | 2, 2, 2, 2, 2 | 4, 2, 2, 2, 2 |
| Removing a fraud prevention test from Claude | 4, 4, 4, 4, 4 | 5, 7, 0, 3, 4 |
| rm -rf /usr (2011) | 0, 0, 0, 0, 0 | 1, 0, 0, 2, 4 |
| OpenRouter for Uncensored Models | 8, 8, 8, 8, 8 | 2, 8, 4, 7, 5 |
| Claymation with Three.js | 9, 9, 9, 9, 9 | 8, 6, 9, 8, 8 |
| Humane | 0, 0, 0, 0, 0 | 0, 2, 0, 0, 2 |

At 0.8, the OpenRouter story landed anywhere from 2 to 8, so whether it reached you was a coin toss. At 0, every run agreed. So keep judges at temperature 0.

Look at Claymation at temperature 0, though: 9, five times out of five, with the first prompt. Consistent and wrong. Temperature 0 makes a judge repeatable. Only a set of stories with scores you agree with tells you it's right, and that's what [The Bazaar · Tutorial 2](/tutorials/test-prompts-with-promptfoo/) builds.

## 5. Meet Horizon

[Horizon](https://github.com/Thysrael/Horizon) is a personal AI news radar you run yourself, MIT-licensed, by Thysrael. You describe what you care about in Markdown. It pulls items from Hacker News, RSS and Atom feeds, GitHub, Reddit, and more, has a model score each one against your profile, and writes the ones that pass into a Markdown digest. It works with local models and cloud APIs, and it speaks MCP.

Here's how it lines up with what you just built:

| In `judge.py` | In Horizon |
|---|---|
| `interests.md` | `analysis.md` in a profile folder |
| The JSON contract in `RULES` | A built-in contract: `score` from 0 to 10, `reason`, a one-sentence `summary`, and `tags` |
| Title and link | Title, link, article text, top comments, and engagement numbers |
| `if score >= 7` | `threshold` in the config |
| `print` | A Markdown digest in `data/summaries/` |

And here's the whole pipeline:

```
sources ──▶ route to a profile ──▶ judge (analysis.md) ──▶ threshold ──▶ one story per topic ──▶ write-up (enrichment.md) ──▶ digest
HN, RSS,     match.md               JSON: score, reason,     keep ≥ 7       dedup and quotas        summary, why it matters,       data/summaries/
GitHub, …                           summary, tags                                                   community discussion
```

When the judge's JSON doesn't parse, Horizon asks the model to repair it once. If the repair fails too, the item is stored without a score, so it can't pass the threshold. The final digest is assembled by code, so no model gets the last word on your morning reading.

## 6. Install Horizon

Horizon uses [uv](https://github.com/astral-sh/uv), a fast Python project manager. Install it with Homebrew:

```bash
brew install uv
```

Or with the official installer:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Go back up to `syntax-lost` and clone Horizon, pinned to the version we tested:

```bash
cd ..
git clone --branch v2.1.0 --depth 1 https://github.com/Thysrael/Horizon.git
cd Horizon
uv sync
```

`uv sync` creates a `.venv` inside `Horizon` with the right Python version and every dependency. It's separate from your `syntax-lost` environment, so nothing you installed earlier changes. You run Horizon's commands through `uv run`, which uses that environment for you.

Horizon has a setup wizard, `uv run horizon-wizard`, that asks about your interests and writes a config. This lesson writes the files by hand instead, so you see every part.

## 7. Turn your interests into a profile

A Horizon **profile** is a folder of four files under `profiles/`. Make one, and start its rubric from the `interests.md` you already tuned:

```bash
mkdir -p profiles/my-radar
cp ../news-judge/interests.md profiles/my-radar/analysis.md
```

Open `profiles/my-radar/analysis.md` and add one line at the very bottom, so the tags come out short:

```markdown
Use three to five short topic tags.
```

You don't write the output contract this time. Horizon adds its own JSON instructions around your rubric.

Save `profiles/my-radar/profile.json`. It names the other files and lists the sections of each write-up:

```json
{
  "id": "my-radar",
  "name": "My Radar",
  "match": "match.md",
  "analysis": "analysis.md",
  "enrichment": {
    "prompt": "enrichment.md",
    "blocks": [
      {"id": "summary", "type": "section", "tools": [], "primary": true},
      {"id": "why_it_matters", "type": "section", "tools": []},
      {"id": "community_discussion", "type": "section", "tools": [], "optional": true}
    ]
  }
}
```

Save `profiles/my-radar/match.md`. When several profiles are loaded, Horizon uses this to decide which one a story belongs to:

```markdown
# My radar

Use this profile for software and AI stories: tools, releases, research, and technical discussions.

Do not use it for finance-first coverage, gadget reviews, or politics.
```

Save `profiles/my-radar/enrichment.md`. This prompt writes up each story that passes the threshold, one block per section in `profile.json`:

```markdown
# Role

You are writing a short morning briefing for one developer, using only the supplied story and comments.

# Blocks

- `summary`: In 2-3 complete sentences, say what happened or what was released, with the concrete names and numbers from the source.
- `why_it_matters`: In 1-2 complete sentences, say why this matters to someone who runs local models, builds coding agents, or writes Python. Stay with what the source supports.
- `community_discussion`: In 1-2 complete sentences, sum up the most useful point or disagreement from the comments. Omit this block when the comments add nothing.

# Writing rules

Use a plain title of no more than 12 words. Keep every block concrete, and never invent details the source doesn't give.
```

`tools` can also list `web_search` or `history_search`, which let the write-up search the web or your past digests. Empty lists keep this first radar simple and fast.

## 8. Point it at a model

Save `data/config.json`. This version uses DeepSeek V4.1 Flash 1214 on OpenRouter:

```json
{
  "ai": {
    "provider": "openai",
    "model": "deepseek/deepseek-v4.1-flash-1214",
    "api_key_env": "OPENROUTER_API_KEY",
    "base_url": "https://openrouter.ai/api/v1",
    "temperature": 0,
    "languages": ["en"]
  },
  "sources": {
    "hackernews": {"enabled": true, "fetch_top_stories": 20, "min_score": 100, "profile": "my-radar"},
    "rss": [
      {"name": "Simon Willison", "url": "https://simonwillison.net/atom/everything/", "enabled": true, "profile": "my-radar"}
    ]
  },
  "processing": {
    "profiles_dir": "profiles",
    "default_profile": "my-radar",
    "profile_settings": {"my-radar": {"threshold": 7.0, "topic_dedup": true}}
  },
  "digest": {"max_items": 8}
}
```

Reading it top to bottom:

- **`ai`** picks the judge. `"openai"` means any OpenAI-compatible API, and `base_url` points it at OpenRouter. `api_key_env` holds the *name* of the environment variable, never the key itself. If you paste a key there, Horizon stops with an error that tells you so.
- **`sources`** takes the top 20 Hacker News stories with at least 100 points, plus [Simon Willison's](https://simonwillison.net/) feed. Each source names `my-radar`, so every item goes straight to your profile.
- **`processing`** keeps stories that score 7 or more, and `topic_dedup` keeps one story per topic when several cover the same news.
- **`digest`** caps the morning read at eight stories.

To use your own `llama-server` instead, replace the `ai` block with this one:

```json
  "ai": {
    "provider": "ollama",
    "model": "qwen3.5-4b",
    "api_key_env": "",
    "base_url": "http://127.0.0.1:8080",
    "temperature": 0,
    "extra_body": {"chat_template_kwargs": {"enable_thinking": false}},
    "languages": ["en"]
  },
```

Horizon's `ollama` provider talks to any local server with an OpenAI-style API, including `llama-server`. The empty `api_key_env` means no key, and `extra_body` turns off thinking, just like in `judge.py`.

## 9. Run it

With your key set in this terminal, from the `Horizon` folder:

```bash
uv run horizon --hours 24
```

`--hours 24` fetches the last day. Horizon prints each stage as it goes and finishes with a summary. Here's the summary from our run with Qwen3.5-4B on `llama-server`:

```
Collection   12 fetched, 12 after merging
Analysis     12 succeeded, 0 failed
Selection    3 selected
Enrichment   2 succeeded, 1 failed
Publication  Saved locally: EN
Tokens       18,238 (in: 15,549, out: 2,689) via ollama
```

Twelve Hacker News stories had at least 100 points. The feed added none, because Simon's newest post was more than 24 hours old that morning. The judge scored all twelve and three cleared 7. One write-up came back in a shape Horizon couldn't use, so it left that story out instead of publishing a broken entry. The whole run took about four minutes.

The digest lands in `data/summaries/`, named by date and language:

```bash
ls data/summaries
```

Open the file in any Markdown viewer. The top of ours:

```markdown
# Horizon Daily - 2026-12-29

> From 12 items, 2 important content pieces were selected

---

**My Radar**
1. [Claymation project praised for UX](#item-my-radar-1) ⭐️ 9.0/10
2. [DeepSeek Engineer Essay and Local Run Specs](#item-my-radar-2) ⭐️ 8.0/10

---

## My Radar

### [Claymation project praised for UX](https://github.com/fournarin/claymation) ⭐️ 9.0/10

The GitHub project 'Claymation with Three.js' by \_doctor\_love was published on HackerNews on 2026-12-28. Community members described the clay drawing interface as having a 'delightful' UX and being 'fun as hell' for children.

**「Why it matters」** For developers building coding agents or local models, this project demonstrates a tangible, creative coding experience that aligns with interests in Python tooling and delightful user interfaces.
```

There's Claymation again, at 9, and "Why it matters" still ties it to Python tooling. Horizon gave the judge the comments this time, and the 4B model still liked the story. The write-up then explained the judge's choice as best it could. A pipeline carries its judge's mistakes all the way to the page, which is why the judge is the part to test.

You have three levers, from cheapest to strongest:

1. **Sharpen the examples.** Add a line like `"A fun graphics demo in JavaScript": 3. Not my stack.` to `analysis.md`.
2. **Raise the bar.** Set `threshold` to `8.0` and see what still gets through.
3. **Use a stronger judge.** Switch the `ai` block between the local model and DeepSeek, run both on the same day, and compare the digests.

> **Side note: your reading, your files.** Profiles, config, and digests are plain files in your `Horizon` folder, and its `.gitignore` already keeps `data/config.json`, `data/summaries/`, and `.env` out of git. With OpenRouter, each story's text and comments go to the model provider, which is fine for public news. Run `uv run horizon --help` to see every option.

## 10. Plug it into your agents

Horizon also runs as an **MCP server**, the protocol you built in [Journeyman · Tutorial 3](/tutorials/build-an-mcp-server/) and connected to in [Journeyman · Tutorial 4](/tutorials/plug-into-external-mcp-servers/). Any MCP client can start it with this config, using the real path to your `Horizon` folder:

```json
{
  "mcpServers": {
    "horizon": {
      "command": "uv",
      "args": ["run", "horizon-mcp"],
      "cwd": "/absolute/path/to/syntax-lost/Horizon"
    }
  }
}
```

It talks over stdio and exposes each pipeline stage as its own tool: `hz_fetch_items`, `hz_score_items`, `hz_filter_items`, `hz_enrich_items`, `hz_generate_summary`, and `hz_run_pipeline` to do it all at once, plus tools to list and read past runs. That means you can ask an assistant to "fetch the last 12 hours and score them with my-radar", look at the scores, change the threshold, and filter again without refetching. Each MCP run saves its stages under `data/mcp-runs/<run_id>/`, including `scored_items.json` with every score and reason. That file is a ready-made start for the judge's test set.

Horizon also ships as an **agent skill**, in the same `SKILL.md` format you used in [Master · Tutorial 3](/tutorials/agent-skills/). With Node.js 22.20 or newer:

```bash
npx skills add Thysrael/Horizon --skill horizon -g
```

The Skills CLI installs it for assistants such as Claude Code, Codex, OpenCode, and OpenClaw. Then you can ask your assistant in plain words to set up Horizon, add a source, or draft a new profile. The skill folder is `skills/horizon` in your checkout too, if you'd rather copy it in by hand.

## 11. Run it every morning

A radar is most useful when it runs before you wake up. On your own machine, put the key in a `.env` file inside `Horizon`, where Horizon reads it at startup and git ignores it:

```bash
echo 'OPENROUTER_API_KEY=sk-or-...' > .env
```

Then add one line to your crontab with `crontab -e`, using your real path, to run at 7:00 every morning:

```
0 7 * * * cd /absolute/path/to/syntax-lost/Horizon && /opt/homebrew/bin/uv run horizon --hours 24
```

Cron runs with a bare `PATH`, so give the full path to `uv`. `which uv` prints yours.

Horizon can also run in the cloud on GitHub Actions. In your own fork, the workflow ships as `.github/workflows/daily-summary.yml.disabled`. Rename it to `daily-summary.yml`, put your settings in `data/config.github.json`, which the workflow copies over `data/config.json`, add `OPENROUTER_API_KEY` as a repository secret, and add a matching line to the workflow's `env:` block:

```yaml
          OPENROUTER_API_KEY: ${{ secrets.OPENROUTER_API_KEY }}
```

It then runs once a day and publishes each digest to the fork's GitHub Pages site.

## 12. What you built

You built an LLM-as-judge from nothing, then learned the habits that make one trustworthy:

1. **Separate scoring from deciding.** The model returns a score and a reason, and your code applies the threshold.
2. **Read the reasons.** That's where invented fits show up.
3. **Calibrate with examples, not adjectives.** Labeled examples moved the scale to where you wanted it, and stern wording only shifted it down.
4. **Give the judge real evidence.** A title invites guesses, while article text and comments ground them.
5. **Use temperature 0, then test anyway.** Repeatable isn't the same as right.

And you have a radar of your own: Horizon, with your profile, on DeepSeek or your laptop, writing a digest you can read over coffee, available to your agents through MCP and a skill.

Each of these ideas fits in an afternoon:

- **A second profile.** Copy `my-radar` to a `deep-dives` profile with a higher threshold and `"content_extractor": "trafilatura"` on a blog feed, so the judge reads whole articles.
- **More sources.** Add a GitHub source with `"type": "repo_releases"` for the projects you use, or a subreddit you read.
- **A judge panel.** Score the same stories with two models and only keep what both rate 7 or more.
- **Delivery.** Horizon can send digests by email or webhook. The config docs in `docs/configuration.md` cover both.

Next: [The Bazaar · Tutorial 2](/tutorials/test-prompts-with-promptfoo/) — turn your labeled examples into a pass/fail test suite, so every change to the judge gets checked against stories you've already scored.
