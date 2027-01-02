---
title: Evolve your coding agent into Pi on OpenRouter
description: >-
  Take the 247-line Python coding agent from Craftsman 1, point it at OpenRouter,
  then install the Pi harness and map every piece — tools, AGENTS.md, a real
  permission extension, and headless print mode.
pubDate: 2026-12-29
order: 3
---

**TL;DR:** Your [Craftsman · 1](/tutorials/coding-agent/) `agent.py` is already the core of a coding agent: a model, a tool loop, and a few tools. [Pi](https://pi.dev) is that same loop with a small, MIT-licensed harness around it — terminal UI, OpenRouter and dozens of other providers, `AGENTS.md`, extensions, and a print mode for scripts. In this lesson you point your Python agent at OpenRouter, install Pi **1.12.0**, run the same small task, port your system rules into `AGENTS.md`, load a real confirm-before-bash extension, and finish with a headless `-p` command.

You'll need Node.js **22.19+** (this VM ran `v22.24.0`), the finished `agent.py` from Craftsman 1 (or the download zip), and an [OpenRouter](https://openrouter.ai/) key from [Journeyman · 5](/tutorials/openrouter/). Work in a throwaway folder. Pi's `bash` tool runs real shell commands with your user permissions.

> **Side note: what we verified live.** Pi `@earendil-works/pi-coding-agent@1.12.0` installed with `npm install -g --ignore-scripts`. `pi --version` printed `1.12.0`. `pi --help` documents `--print`/`-p`, `--model`, `--tools`, `--extension`/`-e`, `--approve`, and `OPENROUTER_API_KEY`. OpenRouter model slugs `google/gemma-4-31b-it:free`, `qwen/qwen3.5-9b`, `openai/gpt-4.1-mini`, and `anthropic/claude-sonnet-5.6` were confirmed against `https://openrouter.ai/api/v1/models`. This environment had **no** OpenRouter key, so full agent transcripts were not run; startup paths were exercised through the auth check and a 401 from OpenRouter with a fake key. Where the tutorial shows sample output, it is labeled as illustrative.

---

## Why Pi, after you already built an agent

Architecturally, Craftsman 1's 247-line chat + tools + loop is the same engine behind production harnesses. [HarnessTax](https://arxiv.org/abs/2612.05657) (UC Berkeley, December 2026) compared Claude Code, Codex, and Pi on the same models: for a fixed model, success rates rarely differed much, but cost did — Pi's four-tool harness sat on the cost-success Pareto frontier on every benchmark they ran. You do not need that paper to finish this lesson; it is the research backdrop for "minimal harness, same loop."

Pi itself started as Mario Zechner's `badlogic/pi-mono`, was acquired by [Earendil](https://earendil.com/posts/announcing-pi-and-lefos/) in April 2026, and now ships as `@earendil-works/pi-coding-agent` from [pi.dev](https://pi.dev). The older npm name `@mariozechner/pi-coding-agent` is deprecated ("please use `@earendil-works/pi-coding-agent` instead"). License: MIT. Default tools: `read`, `bash`, `edit`, `write`. Optional read-only helpers `grep`, `find`, and `ls` stay off until you allowlist them. Pi deliberately skips built-in sub-agents and plan mode — you add what you want with extensions and packages.

Map your Python agent onto Pi:

| Your `agent.py` piece | Pi equivalent |
|---|---|
| `write_file` / `read_file` / `list_files` | Built-in `write` / `read` / optional `ls` (and `find`) |
| `run_python` | Built-in `bash` (run `python …` yourself) |
| `extras/search_replace.py` | Built-in `edit` (exact find/replace) |
| `[y/N]` before `run_python` / `install_package` | No built-in per-command prompt — add a `tool_call` extension (below) or a sandbox |
| `SYSTEM_PROMPT` | Project `AGENTS.md` / `CLAUDE.md`, or `.pi/SYSTEM.md` / `APPEND_SYSTEM.md` |
| `MAX_STEPS` agent loop | Pi's own turn loop (interactive TUI, or one-shot `-p`) |
| `extras/streaming.py` | Interactive TUI streaming (default when you run `pi`) |

---

## 1. Point your Python agent at OpenRouter

Same contract as [Journeyman · 5](/tutorials/openrouter/): OpenAI-compatible `/v1`, one Bearer key, model is a string. Your Craftsman 1 agent already uses the OpenAI Python client:

```python
client = OpenAI()
MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")
```

Swap the client (keep every tool and the loop unchanged):

```python
# agent.py — near the top, replace client = OpenAI()
client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
)
MODEL = os.environ.get("OPENAI_MODEL", "qwen/qwen3.5-9b")
```

Or set env vars the SDK already reads, matching Craftsman 1 Chapter 10:

```bash
export OPENROUTER_API_KEY="sk-or-..."   # your real key; keep it out of git
export OPENAI_BASE_URL="https://openrouter.ai/api/v1"
export OPENAI_API_KEY="$OPENROUTER_API_KEY"
export OPENAI_MODEL="qwen/qwen3.5-9b"   # or google/gemma-4-31b-it:free
cd /path/to/coding-agent   # folder that holds agent.py
python agent.py
```

Use a tiny shared task so Python and Pi are comparable. From the agent prompt:

```text
Create workspace/hello_pi.py that prints exactly: hello from the agent
Then run it and show me the output.
```

You should see the familiar `[y/N]` confirmations when it runs code. Note roughly how many tool steps it took. That number is your baseline for Step 2.

> **Illustrative (not run here — no OpenRouter key in this build VM):**
>
> ```text
> you> Create workspace/hello_pi.py that prints exactly: hello from the agent …
>   [tool] write_file({"path": "hello_pi.py", ...})
> Run it? [y/N] y
>   [tool] run_python({"path": "hello_pi.py"})
> agent> hello from the agent
> ```

---

## 2. Install Pi and run the same task

Node.js 22.19+ is required (`node -v`). Official installer (pins dependencies; also installs Node if needed):

```bash
curl -fsSL https://pi.dev/install.sh | sh
```

Or npm (what we used; does not pin transitive deps the same way):

```bash
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
pi --version
# 1.12.0
```

Create a throwaway project and a `workspace/` folder so Pi and your Python agent share the same scratch pad:

```bash
mkdir -p ~/pi-lab/workspace
cd ~/pi-lab
export OPENROUTER_API_KEY="sk-or-..."
```

Authenticate for OpenRouter with the env var (CI-friendly) or interactively with `/login openrouter` inside Pi. Docs: [providers.md](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/providers.md).

Start interactive Pi on a specific model. `--model` accepts `provider/id` (we confirmed `openrouter/qwen/qwen3.5-9b` reaches OpenRouter's API):

```bash
pi --model openrouter/qwen/qwen3.5-9b
```

Inside Pi, give the **same** prompt as Step 1. Watch it use `write` / `bash` (or `edit`) instead of your Python tool names. When a turn finishes, Pi's TUI shows usage for that provider when the API returns it — compare steps and tokens to your Python run.

Without a key, startup stops before the model call:

```text
No API key found for openrouter.
```

With a bad key, OpenRouter answers `401` and Pi surfaces that error — proof the provider wiring works even when the key does not.

---

## 3. Project rules: `AGENTS.md` and a read-only pass

Pi loads context files from the working directory (and parents) without requiring project trust: `AGENTS.md`, `CLAUDE.md`, and override variants. Port the spirit of your `SYSTEM_PROMPT` into `~/pi-lab/AGENTS.md`:

```markdown
# AGENTS.md

- You are a coding assistant that writes Python programs into `workspace/`.
- Prefer small files. Use `read` before changing an existing file.
- After writing a program, run it with `bash` (`python workspace/…`), read the output, and fix errors.
- Do not delete files or use `sudo` unless the user clearly asks.
```

User-wide instructions can also live under `~/.pi/agent/AGENTS.md`. To **replace** Pi's default system prompt for a project, put `.pi/SYSTEM.md` in the project (that path is trust-gated — pass `--approve` once you have reviewed `.pi/`). `APPEND_SYSTEM.md` adds text instead of replacing. Details: [configuration.md](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/configuration.md).

For a safe **review** pass that cannot modify files or run shell, allowlist only the read-only tools (`grep` / `find` / `ls` are off by default; name them explicitly):

```bash
pi --model openrouter/qwen/qwen3.5-9b \
  --tools read,grep,find,ls \
  "Review workspace/hello_pi.py. Do not modify anything. List risks in three bullets."
```

`--tools` with plain names **replaces** the default set, so omit `bash`, `edit`, and `write` when you want read-only. Verified against `pi --help` and [cli.md](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/cli.md).

---

## 4. Port `[y/N]` as a Pi extension

Pi does **not** ask before every `bash` call. Security docs are blunt: treat model-generated commands as untrusted; use a container or an extension if you want gates. The stock example `permission-gate.ts` in the package (`examples/extensions/permission-gate.ts`) listens for `tool_call`, detects dangerous bash patterns, and uses `ctx.ui.select` (or blocks in print mode).

Save this minimal gate next to your project (same API as the official example; wording trimmed for this site):

```typescript
// confirm-bash.ts
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  const dangerous = [/\brm\s+(-rf?|--recursive)/i, /\bsudo\b/i, /\b(chmod|chown)\b.*777/i];

  pi.on("tool_call", async (event, ctx) => {
    if (event.toolName !== "bash") return undefined;

    const command = event.input.command as string;
    if (!dangerous.some((p) => p.test(command))) return undefined;

    if (!ctx.hasUI) {
      return { block: true, reason: "Dangerous command blocked (no UI for confirmation)" };
    }

    const choice = await ctx.ui.select(`Dangerous command:\n\n  ${command}\n\nAllow?`, [
      "Yes",
      "No",
    ]);
    if (choice !== "Yes") {
      return { block: true, reason: "Blocked by user" };
    }
    return undefined;
  });
}
```

Load it for one session with `-e` (does not require installing into `~/.pi/agent/extensions/`):

```bash
pi -e ./confirm-bash.ts --model openrouter/qwen/qwen3.5-9b
```

Ask Pi to `rm -rf workspace` (in this throwaway folder only). You should get a Yes/No prompt in the TUI; choose **No** and confirm the command did not run. In `-p` mode there is no UI, so the same extension blocks by default — that matches the official example's `!ctx.hasUI` branch.

This is the Craftsman 1 `[y/N]` idea moved into Pi's extension API (`pi.on("tool_call", …)` → `{ block: true }`), not a built-in Pi setting.

---

## 5. Headless / print mode for scripts and CI

Non-interactive one-shot (writes the final assistant text to stdout, then exits):

```bash
cd ~/pi-lab
export OPENROUTER_API_KEY="sk-or-..."

pi -p --no-session \
  --model openrouter/qwen/qwen3.5-9b \
  --tools read,bash,edit,write \
  "Create workspace/sum.py that prints 2+2, run it, and reply with only the numeric output."
```

Useful flags we verified on the binary:

| Flag | Role |
|---|---|
| `-p` / `--print` | Run prompts and exit |
| `--mode json` | JSONL event stream on stdout (also one-shot) |
| `--no-session` | Ephemeral; do not write a session file |
| `--tools …` | Allowlist for this process |
| `-e ./file.ts` | Load an extension for this process |
| `--offline` | Skip startup network (model catalog refresh); still needs a key to call the model |

Pipe a diff into print mode when you want a review bot without a TUI:

```bash
git diff | pi -p --model openrouter/qwen/qwen3.5-9b --tools read,grep,find,ls \
  "Review this diff. Reply with findings only."
```

For CI, prefer a throwaway directory, a spend cap on the OpenRouter key, `--tools` narrowed to what the job needs, and the confirm-bash extension (or a real container — see Industrial Revolution · Sandboxing when it ships).

---

## What Pi leaves out (on purpose)

From Pi's own README: powerful defaults, but **no** built-in sub-agents and **no** built-in plan mode — install a package or ask Pi to grow those features if you want them. Session branching (`/tree`, `/fork`), message queueing, skills (`SKILL.md`), prompt templates, MCP (`pi mcp …`), and `pi install npm:<name>` packages are part of the extensible surface; this lesson only needed AGENTS.md, `--tools`, one extension, and `-p`.

**Trust and safety.** `bash` is a real shell as your user. Prefer `~/pi-lab`-style throwaway folders, read-only allowlists for review, the confirm extension for destructive patterns, and OS/container isolation for anything that touches secrets or production. Project `.pi/` config is trust-gated (`--approve` / `--no-approve`); context files like `AGENTS.md` are not a sandbox.

**Next reading.** Pi docs index: [github.com/earendil-works/pi/tree/main/packages/coding-agent/docs](https://github.com/earendil-works/pi/tree/main/packages/coding-agent/docs). OpenRouter setup you already know: [Journeyman · 5](/tutorials/openrouter/). Eval the prompts you care about with [Master · 2](/tutorials/test-prompts-with-promptfoo/). When you want a harness that reviews merge requests instead of chatting in a repo, continue to [Master · 5](/tutorials/build-an-ai-code-reviewer/).

Next: [Master · Tutorial 1](/tutorials/ai-news-radar-with-horizon/) — write an LLM judge that ranks the news against your interests, then run it as a full radar with Horizon. Keep the throwaway-folder habit, and when you want a pass/fail grid for the prompts you give Pi, put them through [Master · 2](/tutorials/test-prompts-with-promptfoo/). Reasoning models are the next Craftsman bench, still on the press, after a coding agent in [Craftsman · 1](/tutorials/coding-agent/).
