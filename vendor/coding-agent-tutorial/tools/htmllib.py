"""Helpers for build_html.py: a tiny offline syntax highlighter and code-block renderers."""
import difflib
import html
import keyword
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

KEYWORDS = set(keyword.kwlist)
BUILTINS = {
    "print", "input", "len", "str", "int", "float", "list", "dict", "set", "tuple", "range", "open",
    "sorted", "isinstance", "enumerate", "zip", "min", "max", "sum", "any", "all", "type", "super",
    "Exception", "ValueError", "TypeError", "KeyError", "OSError", "EOFError", "KeyboardInterrupt",
    "self", "cls", "__name__", "__file__",
}
TOKEN = re.compile(
    r"""
    (?P<comment>\#.*$)
  | (?P<string>[rRbBfFuU]{0,2}(?:\"\"\"(?:[^"\\]|\\.|"(?!""))*(?:\"\"\"|$)|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?))
  | (?P<number>\b\d+(?:\.\d+)?\b)
  | (?P<ident>[A-Za-z_][A-Za-z0-9_]*)
    """,
    re.X,
)


def esc(s):
    return html.escape(s, quote=False)


def hl_py_line(line):
    out, pos, prev = [], 0, None
    for m in TOKEN.finditer(line):
        if m.start() > pos:
            out.append(esc(line[pos:m.start()]))
        kind, text = m.lastgroup, m.group()
        cls = None
        if kind == "comment":
            cls = "c"
        elif kind == "string":
            cls = "s"
        elif kind == "number":
            cls = "n"
        else:
            if text in KEYWORDS:
                cls = "k"
            elif prev == "def":
                cls = "f"
            elif prev == "class":
                cls = "cls"
            elif text in BUILTINS:
                cls = "b"
            prev = text
        if kind != "ident":
            prev = None
        out.append(f'<span class="{cls}">{esc(text)}</span>' if cls else esc(text))
        pos = m.end()
    out.append(esc(line[pos:]))
    return "".join(out)


SH_TOKEN = re.compile(r"""(?P<comment>(?:^|(?<=\s))\#.*$)|(?P<string>"(?:[^"\\]|\\.)*"|'[^']*')""")


def hl_sh_line(line):
    out, pos = [], 0
    for m in SH_TOKEN.finditer(line):
        out.append(esc(line[pos:m.start()]))
        cls = "c" if m.lastgroup == "comment" else "s"
        out.append(f'<span class="{cls}">{esc(m.group())}</span>')
        pos = m.end()
    out.append(esc(line[pos:]))
    return "".join(out)


def render_lines(text, lang, added=frozenset()):
    """Highlight text line by line. The concatenated text content equals `text` exactly."""
    hl = hl_py_line if lang == "python" else hl_sh_line if lang == "sh" else esc
    parts = []
    for i, raw in enumerate(text.splitlines(keepends=True)):
        nl = "\n" if raw.endswith("\n") else ""
        body = raw[:-1] if nl else raw
        inner = hl(body)
        if i in added:
            parts.append(f'<span class="ln add">{inner}</span>{nl}')
        else:
            parts.append(inner + nl)
    return "".join(parts)


_prev_cache = {}


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def extract(src, start, end=None):
    """Exact substring from the line starting with `start` up to (not including) the line
    starting with `end` (or EOF), with trailing blank lines removed and one final newline."""
    lines = src.splitlines(keepends=True)
    s = next(i for i, l in enumerate(lines) if l.startswith(start))
    if end is None:
        e = s + 1
    else:
        e = next(i for i in range(s + 1, len(lines)) if lines[i].startswith(end))
    chunk = lines[s:e]
    while chunk and not chunk[-1].strip():
        chunk.pop()
    return "".join(chunk)


def added_lines(prev_src, snippet):
    """Indexes of snippet lines that are new or changed compared to the previous chapter."""
    if prev_src is None:
        return set()
    prev = prev_src.splitlines()
    cur = snippet.splitlines()
    sm = difflib.SequenceMatcher(a=prev, b=cur, autojunk=False)
    idx = set()
    for tag, _, _, j1, j2 in sm.get_opcodes():
        if tag in ("replace", "insert"):
            idx.update(k for k in range(j1, j2) if cur[k].strip())
    for k in range(len(cur)):  # blank lines between two highlighted lines get the bar too
        if not cur[k].strip() and k - 1 in idx and k + 1 in idx:
            idx.add(k)
    return idx


def code_block(text, fname, lang="python", src=None, mode="free", added=frozenset(), tag=None, hint=None):
    """Render a code block with a filename label and a Copy button.

    src/mode are recorded as data attributes so verify_html.py can check the text
    against the tested file: mode='full' (== file), 'snippet' (substring of file), 'free'."""
    attrs = f' data-src="{src}"' if src else ""
    attrs += f' data-mode="{mode}"'
    tag_html = ""
    if tag:
        tag_html = f'<span class="tag {tag[1]}">{tag[0]}</span>'
    hint_html = f'<span class="hint">{esc(hint)}</span>' if hint else '<span class="spacer"></span>'
    return (
        f'<div class="code"{attrs}><div class="code-head"><span class="fname">{esc(fname)}</span>'
        f'{tag_html}{hint_html}<button class="copy" type="button" aria-label="Copy {esc(fname)} to clipboard">Copy</button></div>'
        f'<pre><code>{render_lines(text, lang, added)}</code></pre></div>'
    )


def term_block(text, title="Terminal"):
    lines = []
    for line in text.rstrip("\n").split("\n"):
        e = esc(line)
        if line.startswith("you> "):
            e = f'<span class="tin">you&gt;</span> {esc(line[5:])}'
        elif line.startswith("agent> "):
            e = f'<span class="tin">agent&gt;</span> {esc(line[7:])}'
        elif line.startswith("  [tool]"):
            e = f'<span class="tool">{e}</span>'
        elif "Error:" in line and line.startswith("    "):
            e = f'<span class="terr">{e}</span>'
        elif line.startswith("$ "):
            e = f'<span class="tdim">$</span> {esc(line[2:])}'
        # prompts that were answered inline, e.g. "Run it? [y/N] y"
        e = re.sub(r"(\[y/N\]) (y|n)$", r'\1 <span class="tin">\2</span>', e)
        lines.append(e)
    return (
        '<div class="term"><div class="term-head"><span class="dot"></span><span class="dot"></span>'
        f'<span class="dot"></span><span class="ttl">{esc(title)}</span></div>'
        f'<pre><code>{chr(10).join(lines)}\n</code></pre></div>'
    )


def cmd_row(text, lang="sh"):
    """One shell command in its own .code block with its own Copy button."""
    return (
        '<div class="code cmdrow" data-mode="free"><pre><code>' + render_lines(text, lang) + '</code></pre>'
        f'<button class="copy" type="button" aria-label="Copy command: {html.escape(text)}">Copy</button></div>'
    )
