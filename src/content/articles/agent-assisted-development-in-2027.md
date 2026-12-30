---
title: Agent-Assisted Development in 2027
description: A friendly look at where coding agents landed in 2026, and the simple, low-cost setup I'd start 2027 with — Pi, DeepSeek V4.1 Flash on OpenRouter, an AGENTS.md file, a couple of MCP servers, and a local model for quiet days.
pubDate: 2026-12-29
---

Coding agents grew up this year. At the start of 2026 they felt like clever demos. By December, a lot of us were handing them real work: read the repo, run the tests, make the change, open a pull request, and wait for a review. With 2027 a few days away, here's what I think changed, and the setup I'd hand a friend who wants to start the new year well. My picks are Pi, a small open-source agent harness, and DeepSeek V4.1 Flash, a model that costs a tiny fraction of the big names. I'll walk you through why.

<img
  class="woodcut-small"
  src="/images/agent-coding-2027-woodcut.jpg"
  alt="Woodcut of a craftsman's workbench with chisels and shavings, a small mechanical helper of carved wood and gears working at a tablet of carved marks, and a pi symbol carved into the bench edge"
  width="1024"
  height="576"
  decoding="async"
/>

## Two kinds of agents, both here to stay

Coding agents settled into two shapes.

**IDE agents** live inside your editor. They show you diffs, open tabs, and work alongside your file tree. Cursor, which became [Grok Build](https://techmeme.com/261130/p42) after SpaceXSI renamed it on November 30, is the best-known example.

**Terminal agents** live in a shell. They have a handful of tools (read a file, write a file, edit, run a command), keep a session going, and call a model over an API. Claude Code, Codex, and open harnesses like [Pi](https://pi.dev/) are the big names here.

Both are great, and I think they'll live side by side for a long time. The terminal kind is where the interesting parts are easiest to see: every tool call goes by on screen, so you know exactly what the agent is doing and what it costs.

## Agents that work while you're away

The bigger change was *where* agents run. Background agents, sometimes called cloud agents, work away from your laptop. Each one gets its own sandbox and branch, does the job, opens a pull request, and sends you a message when it's done. [Ona's guide to background agents](https://ona.com/guides/background-agents) describes the pattern many teams settled on: something happens, an agent picks it up, and a person reviews the result.

I wrote about where that leads in [The AI Factory Engineer](/articles/ai-factory-engineer/): teams of agents that triage, build, review, and check each other's work, with people deciding what ships.

## Three habits everyone picked up

A few shared conventions mattered more than any single product this year.

**MCP**, the [Model Context Protocol](https://modelcontextprotocol.io/), became the standard way to give an agent new tools. You plug in a server, and the agent can search docs, query a database, or call an API, with the agent itself unchanged. The Journeyman tutorials on this site build up to exactly this in [Journeyman · 4](/tutorials/plug-into-external-mcp-servers/).

**AGENTS.md** became the place to tell an agent how your project works. It's a plain Markdown file at the root of your repo with your build steps, test commands, and house rules. The [agents.md](https://agents.md/) site calls it a README for agents, and over sixty thousand projects use one.

**Skills** are folders of instructions, each with a `SKILL.md` file, that an agent loads only when a task needs them. Your everyday prompt stays short, and the detailed playbook arrives right when it's useful. We build them by hand in [Craftsman · 2](/tutorials/agent-skills/).

## Open models, and one key for all of them

Open-weight coding models got genuinely good. A look at OpenRouter's [rankings](https://openrouter.ai/rankings), with usage through December 28, 2026, shows DeepSeek, GLM, Kimi, and Qwen models doing a big share of real work alongside the closed frontier models.

Gateways made it easy to use all of them. A gateway gives you one API and one key for hundreds of models, so trying a different model means changing one name. [OpenRouter](https://openrouter.ai/) is the one I use, and [Journeyman · 5](/tutorials/openrouter/) shows how the same assistant can talk to a model on your laptop or in the cloud by changing three settings.

## The harness tax

If you read one paper from late 2026, make it [HarnessTax](https://arxiv.org/abs/2612.05657), from Berkeley (arXiv:2612.05657, December 3). The team gave the same models to three agent harnesses, Claude Code, Codex, and Pi, and ran them on two coding benchmarks, SWE-bench Lite and Terminal-Bench.

What they found is simple and useful: the harness barely changed how often the agent succeeded, and it changed the cost a lot. They call that gap the *harness tax*. A few numbers from the paper:

- On SWE-bench Lite with GPT-5.6 Luna, Claude Code cost **5.1×** as much as Pi, with no measurable difference in success.
- On Terminal-Bench 4.0 with Claude Fable 5, Claude Code cost about **2.1×** as much as Pi.
- Pi landed on the best cost-for-success line on every benchmark they ran, as their [project site](https://harnesstax.github.io/) shows.

Size is a big part of the story. Pi ships just four tools (read, write, edit, and bash), and its first message to the model is roughly 1.5 to 2.9 thousand tokens. Claude Code's is about 18 to 33 thousand.

If I had to sum up 2026 in one line, it would be this: **a small agent harness and a good model go further than a big prompt with the same model.**

## The bigger saving: your model

The harness is one part of the bill. The model is the bigger part, and here the gap is enormous. These are OpenRouter's prices on December 29, 2026:

| Model | Input, per million tokens | Output, per million tokens | Context |
|---|---|---|---|
| `deepseek/deepseek-v4.1-flash-1214` | $0.015 | $0.06 | about 1M tokens |
| `qwen/qwen3-coder-next` | $0.12 | $0.80 | about 262K tokens |
| `anthropic/claude-sonnet-5.6` | $2 | $10 | about 1M tokens |

Claude Sonnet 5.6 costs about **133 times** as much as DeepSeek V4.1 Flash to read and about **167 times** as much to write. Both can hold roughly a million tokens of context.

Agents read far more than they write, because every step sends the conversation so far back to the model. So picture one busy day where an agent reads 10 million tokens and writes 1 million. On DeepSeek V4.1 Flash, that day costs about **21 cents**. On Claude Sonnet 5.6, it costs about **$30**. Prompt caching lowers both bills, and the gap stays just as wide.

The harness tax was worth 2 to 5 times. The model choice is worth more than a hundred. That's why DeepSeek V4.1 Flash is the model I'd make everyone's default. It's open-weight, it reads a whole codebase's worth of context, and it lets you run an agent all day for pocket change. When a task truly needs a bigger model, switching is one setting in Pi, so you pay frontier prices only for the rare jobs that call for them.

## Why Pi is my pick

[Pi](https://pi.dev/) began as Mario Zechner's open-source coding agent. In April 2026 he [joined Earendil](https://www.mariozechner.at/posts/2026-04-08-ive-sold-out/) and brought Pi along, and Earendil [announced it](https://earendil.com/posts/announcing-pi-and-lefos/) the same day. The code now lives at [`earendil-works/pi`](https://github.com/earendil-works/pi), its home is still [pi.dev](https://pi.dev/), and the core is still MIT-licensed.

People clearly like it. Here's the top of OpenRouter's [Top Apps](https://openrouter.ai/rankings) list for December 28, 2026:

1. Hermes Agent, with **2.27T** tokens
2. **Pi, with 1.88T** tokens
3. Claude Code, with **1.68T** tokens

Pi's own [app page](https://openrouter.ai/apps/pi) shows it at number 2 for the day, and it's been active since February 2026. That's a different kind of signal from a benchmark: lots of people choosing to spend their own money through a small harness.

Pi is also becoming something other people build on. [Lusor](https://github.com/lusor-ai/lusor), which runs agents on real phones, is [built on the Pi runtime](https://docs.lusor.ai/core/built-on-pi).

Claude Code and Grok Build are excellent products, and I respect both. For the default I'd recommend to anyone, I want an open license, a small set of tools, the freedom to pick any model through OpenRouter, and a harness I can extend myself. Pi checks every box.

## A setup for 2027

Here's what I'd start the new year with. Each piece is small, and together they cover nearly everything.

**1. The harness: Pi.** Install Node.js 22.19 or newer, then Pi:

```bash
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
```

Check that it worked:

```bash
pi --version
```

These steps match the [Pi README](https://github.com/earendil-works/pi) and [pi.dev/download](https://pi.dev/download).

**2. The model: DeepSeek V4.1 Flash on OpenRouter.** OpenRouter gives you one key for every model, and DeepSeek V4.1 Flash is the one to make your default. Set `OPENROUTER_API_KEY` and choose `openrouter/deepseek/deepseek-v4.1-flash-1214` as Pi's model. Keep Qwen3 Coder Next or Claude Sonnet 5.6 in your back pocket for the occasional hard problem. [Journeyman · 5](/tutorials/openrouter/) walks you through the setup, and a low credit limit on your key keeps any surprises small.

**3. House rules: `AGENTS.md`.** Put your build steps, test commands, code style, and anything the agent should stay away from in one file at the root of the repo. Big monorepos can add one per package.

**4. A safety extension.** Start with one that asks before running risky shell commands. The [Craftsman Pi lesson](/tutorials/evolve-your-agent-into-pi/) builds exactly that. Add skills once you notice yourself repeating the same instructions.

**5. One or two MCP servers.** [Context7](https://context7.com/), which serves up-to-date library docs, is a great first one ([Journeyman · 4](/tutorials/plug-into-external-mcp-servers/)). Start small and add more as you need them.

**6. A local model for quiet days.** Keep `llama-server` and a Qwen model on a machine of your own for private or offline work ([Apprentice · 6](/tutorials/llama-server/)). Mine runs on the machine I once built to run a flight simulator, so old hardware gets a second life. It speaks the same API, so switching is just a different address.

**7. A safe place to work.** Give agents a git worktree or a container, and use throwaway folders for experiments. The agent's `bash` tool runs as you, with your permissions, so give it the same care you'd give your own terminal.

If you'd like to build this yourself, start with the Python coding agent in [Craftsman · 1](/tutorials/coding-agent/), then [evolve it into Pi on OpenRouter](/tutorials/evolve-your-agent-into-pi/).

## Looking ahead

In 2026 the agent harness became as interesting as the model inside it. MCP and `AGENTS.md` made agents portable. Open models and OpenRouter made the model easy to swap. HarnessTax put numbers on something many of us had felt: a lean harness saves real money, and a cheap, capable open model saves far more.

So my plan for 2027 is happily simple: Pi, DeepSeek V4.1 Flash on OpenRouter, an `AGENTS.md`, a couple of MCP servers, and a local Qwen for quiet days, running on the machine I once built to run a flight simulator. That's plenty to do great work. Everything beyond it is a matter of taste, and I can't wait to see what you build on top of it.
