---
title: Give the coding agent skills
description: Add Agent Skills to the Python coding agent — a SKILL.md folder, a short catalog in the prompt, and the full instructions only when a task needs them.
pubDate: 2026-12-28
order: 3
---

**TL;DR:** The [Craftsman](/tutorials/coding-agent/) lessons gave you an agent that writes files and runs them. This lesson teaches it **skills**, in the open [Agent Skills](https://agentskills.io/) format. A skill is a folder with a `SKILL.md` file. At startup the agent reads only each skill's name and description. When a task matches, it loads that file, then any script or note the file points at. Same local `llama-server`, or OpenRouter when `OPENROUTER_API_KEY` is set.

You need the finished `agent.py` from [Craftsman · Tutorial 8](/tutorials/coding-agent-polish/) and the [Python]{tool:python} environment you already activated. Leave `llama-server` on port 8080, or export the OpenRouter key in this [terminal]{tool:terminal} the way [Journeyman Tutorial 5](/tutorials/openrouter/) did.

---

## 1. A skill is a folder, loaded in three steps

The model still only sees tokens you send. Stuffing every procedure into the system prompt works for one trick and falls over once you have twenty. [Agent Skills](https://agentskills.io/specification) is a folder convention for the other way: keep the procedures on disk, and spend context on the one you need.

The [client guide](https://agentskills.io/client-implementation/adding-skills-support) calls this progressive disclosure:

1. **Catalog.** Name and description of every skill. Small. Sent on every turn.
2. **Instructions.** The body of `SKILL.md`, loaded when the model decides the skill fits.
3. **Resources.** A script or a note inside the folder, loaded only when the instructions name it.

The format is the folder. Where you put the folder is up to the agent. This lesson scans `.agents/skills/` next to `agent.py`, the project path other skills-compatible agents also look in. We do not scan `~/.agents/skills/` yet. A skill is instructions your model will follow, so this lesson only loads the folder you are about to write.

## 2. Write two skills

From the same directory as `agent.py`:

```bash
mkdir -p .agents/skills/weekday/scripts
mkdir -p .agents/skills/license-note/references
```

`name` in the frontmatter must match the folder name: lowercase letters, digits, and hyphens, no leading or trailing hyphen, no `--`. `description` says what the skill does and when to use it. Keep the description on one line. The spec allows a longer YAML value; our small parser reads one line, which is enough here.

Save `.agents/skills/weekday/SKILL.md`:

```markdown
---
name: weekday
description: Report the weekday for today or for a YYYY-MM-DD date. Use when the user asks what day it is, the day of the week, or the weekday of a date.
---

# Weekday

Do not answer a weekday from memory.

1. Call run_skill_script with name "weekday" and path "scripts/weekday.py".
2. For a specific date, pass that date as arg in YYYY-MM-DD form. For today, pass an empty arg.
3. Reply with the line the script prints.
```

Save `.agents/skills/weekday/scripts/weekday.py`:

```python
import datetime
import sys

if len(sys.argv) > 1:
    day = datetime.date.fromisoformat(sys.argv[1])
else:
    day = datetime.date.today()
print(day.strftime("%A %Y-%m-%d"))
```

Save `.agents/skills/license-note/SKILL.md`:

```markdown
---
name: license-note
description: Quote the lesson notice. Use only when the user asks about the license or the copyright of this tutorial.
---

# License note

Read references/notice.md with read_skill_file and reply with that sentence. Do not invent a license.
```

Save `.agents/skills/license-note/references/notice.md`:

```markdown
This sample skill is for learning the Agent Skills folder layout. It is not a license grant.
```

Two descriptions in the catalog. A question about today's date should load `weekday`. A question about the license should load `license-note`. The other skill stays on disk.

## 3. Discover the folders

Save this as `skills_support.py` next to `agent.py`. It finds each `SKILL.md`, keeps `name`, `description`, and the folder path, and refuses a path that climbs out of that folder.

```python
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(".agents/skills")
RUN_TIMEOUT = 30


def split_frontmatter(text):
    if not text.startswith("---"):
        raise ValueError("SKILL.md needs YAML frontmatter")
    end = text.find("\n---", 3)
    if end == -1:
        raise ValueError("SKILL.md frontmatter never closes")
    yaml_text = text[3:end].strip()
    body = text[end + 4 :].strip()
    return yaml_text, body


def fields_from(yaml_text):
    found = {}
    for line in yaml_text.splitlines():
        if not line.strip() or line[0].isspace() or line.startswith("#"):
            continue
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        found[key.strip()] = value.strip().strip("\"'")
    return found


def valid_name(name):
    if not name or len(name) > 64 or name.startswith("-") or name.endswith("-"):
        return False
    if "--" in name:
        return False
    return all(c.islower() or c.isdigit() or c == "-" for c in name)


def discover():
    skills = {}
    if not ROOT.is_dir():
        return []
    for skill_md in sorted(ROOT.glob("*/SKILL.md")):
        try:
            yaml_text, body = split_frontmatter(skill_md.read_text(encoding="utf-8"))
            fields = fields_from(yaml_text)
        except ValueError as err:
            print(f"skip {skill_md}: {err}", file=sys.stderr)
            continue
        name = fields.get("name", "")
        description = fields.get("description", "")
        if not description:
            print(f"skip {skill_md}: description is empty", file=sys.stderr)
            continue
        if not valid_name(name):
            print(f"skip {skill_md}: {name!r} is not a skill name", file=sys.stderr)
            continue
        if name != skill_md.parent.name:
            print(f"warning: {name} does not match folder {skill_md.parent.name}", file=sys.stderr)
        if name in skills:
            print(f"warning: {name} replaces an earlier skill", file=sys.stderr)
        skills[name] = {
            "name": name,
            "description": description,
            "root": skill_md.parent.resolve(),
            "body": body,
        }
    return list(skills.values())


def by_name(name):
    for skill in discover():
        if skill["name"] == name:
            return skill
    raise ValueError(f"there is no skill called {name!r}")


def inside(skill, relative):
    if not relative or relative.startswith("/") or "\\" in relative:
        raise ValueError(f"path escapes the skill: {relative}")
    full = (skill["root"] / relative).resolve()
    if not full.is_relative_to(skill["root"]):
        raise ValueError(f"path escapes the skill: {relative}")
    if not full.is_file():
        raise ValueError(f"{relative} does not exist")
    return full


def list_resources(skill):
    files = []
    for path in sorted(skill["root"].rglob("*")):
        if path.is_file() and path.name != "SKILL.md":
            files.append(path.relative_to(skill["root"]).as_posix())
    return files


def catalog():
    skills = discover()
    if not skills:
        return ""
    lines = [
        "You have skills. A skill is a folder of instructions.",
        "When a task matches a description, call activate_skill with that name before you answer.",
        "Follow what comes back. Relative paths stay inside that skill folder.",
        "Skills:",
    ]
    for skill in skills:
        lines.append(f"- {skill['name']}: {skill['description']}")
    return "\n".join(lines)


def activate_skill(name):
    skill = by_name(name)
    resources = list_resources(skill)
    listing = "\n".join(resources) if resources else "(no extra files)"
    return (
        f"{skill['body']}\n\n"
        f"Skill directory: {skill['root']}\n"
        f"Files:\n{listing}"
    )


def read_skill_file(name, path):
    return inside(by_name(name), path).read_text(encoding="utf-8", errors="replace")


def confirm(question):
    return input(f"{question} [y/N] ").strip().lower() in ("y", "yes")


def run_skill_script(name, path, arg):
    if not path.startswith("scripts/") or not path.endswith(".py"):
        raise ValueError("run_skill_script only runs a .py file under scripts/")
    script = inside(by_name(name), path)
    shown = script.read_text(encoding="utf-8", errors="replace")
    print(f"\n  The skill wants to run {name}/{path}:")
    for line in shown.splitlines():
        print(f"  | {line}")
    if not confirm("  Run it?"):
        return "The user declined to run this script."
    command = [sys.executable, str(script)]
    if arg.strip():
        command.append(arg.strip())
    env = {
        k: v
        for k, v in os.environ.items()
        if k not in ("OPENAI_API_KEY", "OPENROUTER_API_KEY")
    }
    try:
        result = subprocess.run(
            command,
            cwd=script.parent,
            env=env,
            capture_output=True,
            text=True,
            timeout=RUN_TIMEOUT,
            stdin=subprocess.DEVNULL,
        )
    except subprocess.TimeoutExpired:
        return f"Error: the script was stopped after {RUN_TIMEOUT} seconds"
    return (
        f"exit_code: {result.returncode}\n"
        f"--- stdout ---\n{result.stdout}\n"
        f"--- stderr ---\n{result.stderr}"
    )


if __name__ == "__main__":
    names = {skill["name"] for skill in discover()}
    if names != {"weekday", "license-note"}:
        raise SystemExit(f"expected the two sample skills, found {sorted(names)}")
    if "scripts/weekday.py" not in activate_skill("weekday"):
        raise SystemExit("weekday did not list its script")
    try:
        read_skill_file("weekday", "../license-note/SKILL.md")
    except ValueError as err:
        if "escapes" not in str(err):
            raise
    else:
        raise SystemExit("a path was allowed to leave the skill folder")
    if "learning" not in read_skill_file("license-note", "references/notice.md"):
        raise SystemExit("notice.md was not read")
    print(catalog())
    print("skills ok")
```

Check the loader before you involve a model. From the `agent.py` directory:

```bash
python skills_support.py
```

You should see both descriptions, then `skills ok`. A path that tries to step from `weekday` into `license-note` is rejected. The script under `scripts/weekday.py` is listed and not run yet. Run it yourself once so you know the line the agent is supposed to repeat:

```bash
python .agents/skills/weekday/scripts/weekday.py
```

## 4. Put three tools on the agent

`read_file` from [Craftsman · 5](/tutorials/coding-agent-read-and-list/) only opens files inside `workspace/`. Skills live beside `agent.py`, outside that sandbox, on purpose. Three new tools are the door, and each one is limited to one skill folder.

In `agent.py`, under the other imports:

```python
import skills_support
```

Append the catalog to the system prompt. Replace the `SYSTEM_PROMPT = (` assignment with the same text you already have, then these three lines after the closing parenthesis:

```python
catalog = skills_support.catalog()
if catalog:
    SYSTEM_PROMPT += "\n\n" + catalog
```

Add these to the end of the `TOOLS` list:

```python
    tool_spec(
        "activate_skill",
        "Load a skill's instructions. Call this before following a skill.",
        name="Skill name from the catalog.",
    ),
    tool_spec(
        "read_skill_file",
        "Read one file inside a skill folder.",
        name="Skill name.",
        path="Path relative to the skill folder, such as references/notice.md.",
    ),
    tool_spec(
        "run_skill_script",
        "Run a Python script that ships inside a skill. Asks you first.",
        name="Skill name.",
        path="Path under scripts/, such as scripts/weekday.py.",
        arg="One optional argument. Use an empty string when the script needs none.",
    ),
```

And these entries in `TOOL_FUNCTIONS`:

```python
    "activate_skill": skills_support.activate_skill,
    "read_skill_file": skills_support.read_skill_file,
    "run_skill_script": skills_support.run_skill_script,
```

`run_tool` already turns a bad name or a refusing path into `Error: ...` and hands that text back to the model. `run_skill_script` asks in the same `[y/N]` style as `run_python`, and it drops `OPENAI_API_KEY` and `OPENROUTER_API_KEY` from the script's environment.

When no skill folders exist, `catalog()` is empty and the extra sentences stay out of the prompt. The three tools are still registered. That is fine for this lesson. A finished harness would omit the tools when the catalog is empty, which is what the client guide recommends.

## 5. Ask it something a skill knows

```bash
python agent.py
```

Ask what day it is. A model that follows the catalog calls `activate_skill` with `weekday`, then `run_skill_script`. You get the script on screen and a `Run it? [y/N]` prompt. Yes runs `weekday.py`, and the reply should be the same line that script just printed for you.

Then ask about the license of this tutorial. The matching skill is `license-note`. The model should read `references/notice.md` and quote it.

A small local model often skips both and answers from memory. The harness still did its job: the catalog was in the prompt, and the tools were available. Move up to a larger model on `llama-server`, or set `OPENROUTER_API_KEY` and leave the default `qwen/qwen3.5-9b`, the same switch as [Craftsman · 1](/tutorials/coding-agent/). Watch the `[tool]` lines. Those lines are the evidence, more than the wording of the reply.

## 6. What this lesson left on the table

You built the part that makes a skill portable: a `SKILL.md` another agent can read, a catalog that stays cheap, and a loader that will not follow `../` out of the folder.

Still outside this file:

- Scanning `~/.agents/skills/` as well as the project folder, with the project copy winning when the names collide.
- A `/weekday` shortcut so you can load a skill yourself, without waiting for the model to notice the description.
- Keeping skill text when `trim_history`, from [Craftsman · 8](/tutorials/coding-agent-polish/), drops old turns. Once the instructions scroll out of the list, the model quietly forgets the procedure.
- `allowed-tools` in the frontmatter. The spec marks that field experimental. We always ask before a script runs.

The format definition is the [Agent Skills specification](https://agentskills.io/specification). The loading steps follow [How to add skills support to your agent](https://agentskills.io/client-implementation/adding-skills-support).

Next: [The Bazaar · Tutorial 9](/tutorials/evolve-your-agent-into-pi/) — point this coding agent at OpenRouter and evolve it into the Pi harness, which brings its own tools and asks before it runs a command.
