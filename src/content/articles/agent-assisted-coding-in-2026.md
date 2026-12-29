---
title: Agent-Assisted Coding in 2026
description: What actually changed in agent-assisted coding this year — terminal agents, MCP, AGENTS.md, open-weight models, and why a thin harness like Pi sits at the center of a practical setup.
pubDate: 2026-12-29
---

I spent most of 2026 watching coding agents stop being demos and start being how a lot of us ship. Not "autocomplete with a chat panel." Agents that read the repo, run commands, open pull requests, and come back with something to review. This is a look at what actually moved, and — at the end — the setup I recommend now. Spoiler: it is not Claude Code, and it is not the IDE formerly known as Cursor.

<img
  src="/images/agent-coding-2026-woodcut.jpg"
  alt="Woodcut of a craftsman's workbench with chisels and shavings, a small mechanical helper of carved wood and gears working at a tablet of carved marks, and a pi symbol carved into the bench edge"
  width="1280"
  height="720"
  decoding="async"
/>

## Terminal agents and IDE agents both won

Two shapes stuck. **IDE agents** live inside the editor: diffs, tabs, the file tree. **Terminal agents** live in a shell loop: tools for read/write/edit/bash, a session, and a model behind an API. Cursor (now [Grok Build](https://techmeme.com/261130/p42) after SpaceXSI's November 30 rename — the [Dec 7 changelog](https://cursor.com/changelog) still talks about working with Grok Build and `@Build`) stayed the loud IDE story. Claude Code, Codex, and open harnesses like [Pi](https://pi.dev/) owned the terminal.

I do not think one replaces the other. I do think the interesting work — the harness, the tools, the cost — showed up clearest in the terminal, where you can see every tool call.

## Background agents that open PRs

The bigger shift was **where** the agent runs. Background and cloud agents leave your laptop: a sandbox, a branch, a PR, a Slack ping when they are done. Guides from shops like [Ona](https://ona.com/guides/background-agents) describe the same pattern many teams landed on — event in, PR out, human on the review loop rather than typing every prompt. That is the seed of the "software factory" idea I wrote about in [The AI Factory Engineer](/articles/ai-factory-engineer/): fleets of agents on triage, implement, review, and verify, with humans at the gates.

## MCP, AGENTS.md, and skills went mainstream

Three conventions mattered more than any single vendor this year.

**MCP** — the [Model Context Protocol](https://modelcontextprotocol.io/) — became the usual way to hang tools on an agent without rewriting the loop. Context7, registries, hosted Streamable HTTP: the Journeyman path on this site ends there for a reason ([Journeyman · 4](/tutorials/plug-into-external-mcp-servers/)).

**AGENTS.md** settled as the plain-Markdown place for "how this repo works." The [agents.md](https://agents.md/) site puts it simply: a README for agents. Over sixty thousand projects use it. Nested files in monorepos, no schema drama.

**Skills** — folders of `SKILL.md` instructions the agent loads when a task needs them — showed up across harnesses. That is the same idea we teach in [Craftsman · 2](/tutorials/agent-skills/): keep the default prompt short, load the playbook on demand.

## Open-weight models and one gateway

On the model side, open-weight coding models stopped being toys. OpenRouter's [rankings](https://openrouter.ai/rankings) (usage through **Dec 28, 2026**) are loud about it: DeepSeek flash variants, GLM, Kimi, Qwen traffic — a lot of real work is not only closed frontier APIs anymore.

And **gateways** won the practical argument. One OpenAI-compatible `/v1/chat/completions`, one key, many slugs. That is [OpenRouter](https://openrouter.ai/), and it is why [Journeyman · 5](/tutorials/openrouter/) exists: same assistant loop, local `llama-server` or cloud, by changing URL, key, and model.

## The harness tax

If there is one paper I want people to read from late 2026, it is Berkeley's [HarnessTax](https://arxiv.org/abs/2612.05657) (arXiv:2612.05657, Dec 3). Same models, three production harnesses — Claude Code, Codex, and Pi — on SWE-bench Lite and Terminal-Bench. The punchline: **the harness barely moves success rate, and it moves cost a lot.** They call that gap the harness tax. On SWE-bench Lite, Claude Code vs Pi with GPT-5.6 Luna hits a **5.1×** cost ratio with no statistically detectable success gap; with Claude Fable 5 on Terminal-Bench 4.0, Claude Code is about **2.1×** Pi. [Their site](https://harnesstax.github.io/) puts Pi on the cost–success Pareto frontier on every benchmark they ran. Pi ships four tools — read, write, edit, bash — and its first model call is about a tenth the size of Claude Code's (roughly 1.5–2.9K tokens vs 18–33K in their charts).

That is the year in one sentence: **a thinner harness plus a good model beats a fat prompt with the same model.**

## Why Pi pulled ahead for me

[Pi](https://pi.dev/) started as Mario Zechner's open coding agent (`badlogic/pi-mono`). In April 2026 he [joined Earendil](https://www.mariozechner.at/posts/2026-04-08-ive-sold-out/) and took Pi with him; Earendil [announced the acquisition](https://earendil.com/posts/announcing-pi-and-lefos/) the same day. The code now lives under [`earendil-works/pi`](https://github.com/earendil-works/pi), packages under `@earendil-works`, home still [pi.dev](https://pi.dev/). The core stays **MIT**.

On OpenRouter's [Top Apps (Today)](https://openrouter.ai/rankings) as of the snapshot dated **Dec 28, 2026**:

1. Hermes Agent — **2.27T** tokens  
2. **pi — 1.88T** tokens  
3. Claude Code — **1.68T** tokens  

Pi's own [OpenRouter app page](https://openrouter.ai/apps/pi) shows daily global rank **#2**, active since Feb 2026. That is not a benchmark win. It is people paying for tokens through a thin harness.

And Pi is becoming a platform, not only a CLI. [Lusor](https://github.com/lusor-ai/lusor) — agents on real phones — runs on the Pi coding-agent runtime ([docs](https://docs.lusor.ai/core/built-on-pi)). When phone automation companies build on your loop, your loop is doing something right.

I still respect Claude Code and Grok Build. They are excellent products. For *my* recommended default in late 2026, I want MIT, a small tool surface, OpenRouter, and a harness I can extend without marrying one lab's IDE.

## A good recommended setup

Concrete, not theoretical.

**1. Harness: Pi.** Node **22.19+**, then:

```bash
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
pi --version
```

(Verified against the [earendil-works/pi README](https://github.com/earendil-works/pi) and [pi.dev/download](https://pi.dev/download).)

**2. Gateway: OpenRouter.** One key, many models. For daily coding I would keep a strong closed model and a cheap open-weight option. Slugs checked live against `https://openrouter.ai/api/v1/models` on **Dec 29, 2026**:

| Role | Slug | Approx. price (prompt / completion) |
|---|---|---|
| Daily coding | `anthropic/claude-sonnet-5.6` | ~$2 / $10 per 1M tokens |
| Strong open / cheap volume | `deepseek/deepseek-v4.1-flash-1214` | ~$0.015 / $0.06 per 1M tokens |
| Coding-focused open | `qwen/qwen3-coder-next` | ~$0.12 / $0.80 per 1M tokens |

Point Pi at OpenRouter (`OPENROUTER_API_KEY`, model like `openrouter/anthropic/claude-sonnet-5.6`). Walk through the swap in [Journeyman · 5](/tutorials/openrouter/).

**3. Repo brain: `AGENTS.md`.** Build, test, style, and "never do this" rules in one file at the root. Nested files for packages if you need them.

**4. A small extension set.** Start with a confirm-before-bash guard for destructive shell patterns — the Master Pi lesson installs a real one. Add skills only when a workflow repeats.

**5. One or two MCP servers.** [Context7](https://context7.com/) for up-to-date library docs is enough to start ([Journeyman · 4](/tutorials/plug-into-external-mcp-servers/)). Do not dump thirty tools into the prompt on day one.

**6. Local fallback.** Keep `llama-server` and a Qwen GGUF for private or offline work ([Apprentice · 6](/tutorials/llama-server/), [Craftsman · 1](/tutorials/coding-agent/)). Same OpenAI-shaped client; different URL.

**7. Safety.** Git worktrees or a container for agent sandboxes. Throwaway folders for experiments. Treat `bash` as your user, because it is.

If you want the hands-on path we teach here: build the 247-line agent in [Craftsman · 1](/tutorials/coding-agent/), then [evolve it into Pi on OpenRouter](/tutorials/evolve-your-agent-into-pi/).

## My take

2026 was the year the **harness** became as interesting as the model. MCP and `AGENTS.md` made agents portable. Open-weight models and OpenRouter made the brain swappable. Berkeley's HarnessTax put numbers on what many of us felt: fat prompts tax you; thin loops do not.

Pi is ahead for me because it stayed small, stayed MIT, sat near the top of OpenRouter app traffic, and attracted real platforms like Lusor on top of the same runtime. The recommended setup is boring on purpose: Pi + OpenRouter + `AGENTS.md` + a couple of MCP servers + a local Qwen escape hatch. That is enough to work. Everything else is taste — and 2026 taught us that taste in the harness is where a lot of the money and the friction live.
