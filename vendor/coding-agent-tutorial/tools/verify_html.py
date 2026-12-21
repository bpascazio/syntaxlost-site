"""Verify index.html: well-formed, anchors resolve, no external dependencies, and every code
block matches the tested source files exactly. Run: python tools/verify_html.py"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
VOID = {"meta", "link", "br", "hr", "img", "input"}
problems = []


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.ids, self.hrefs, self.ext = [], [], [], []
        self.blocks = []          # (attrs, text)
        self._cur = None
        self._in_code = 0
        self.titles = []
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag not in VOID:
            self.stack.append(tag)
        if "id" in a:
            self.ids.append(a["id"])
        if tag == "a" and "href" in a:
            self.hrefs.append(a["href"])
        for k in ("src", "href"):
            if k in a and re.match(r"(https?:)?//", a[k]) and tag != "a":
                self.ext.append((tag, a[k]))
        if tag == "link":
            self.ext.append((tag, a.get("href")))
        if tag == "script" and "src" in a:
            self.ext.append((tag, a["src"]))
        if tag == "div" and "code" in (a.get("class") or "").split():
            self._cur = [a, ""]
        if tag == "code" and self._cur is not None:
            self._in_code += 1
        if tag == "title":
            self._in_title = True

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack or self.stack[-1] != tag:
            problems.append(f"mismatched </{tag}>, open stack top: {self.stack[-3:]}")
            if tag in self.stack:
                while self.stack and self.stack.pop() != tag:
                    pass
            return
        self.stack.pop()
        if tag == "code" and self._cur is not None:
            self._in_code -= 1
            self.blocks.append(tuple(self._cur))
            self._cur = None
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_code and self._cur is not None:
            self._cur[1] += data
        if self._in_title:
            self.titles.append(data)


p = P()
p.feed(HTML)
p.close()
if p.stack:
    problems.append(f"unclosed tags: {p.stack}")
dups = {i for i in p.ids if p.ids.count(i) > 1}
if dups:
    problems.append(f"duplicate ids: {dups}")
for h in p.hrefs:
    if h.startswith("#") and h[1:] not in p.ids:
        problems.append(f"broken anchor {h}")
if p.ext:
    problems.append(f"external resources: {p.ext}")
if re.search(r"@import|url\(\s*['\"]?https?:", HTML):
    problems.append("CSS imports external resources")
if "".join(p.titles) != "Build Your Own Coding Agent in Python":
    problems.append(f"bad <title>: {p.titles}")

checked = {"full": 0, "snippet": 0, "free": 0}
for attrs, text in p.blocks:
    mode, src = attrs.get("data-mode"), attrs.get("data-src")
    checked[mode] = checked.get(mode, 0) + 1
    if mode == "full":
        if text != (ROOT / src).read_text(encoding="utf-8"):
            problems.append(f"FULL block differs from {src}")
    elif mode == "snippet":
        if text not in (ROOT / src).read_text(encoding="utf-8"):
            problems.append(f"SNIPPET not found verbatim in {src}: {text[:60]!r}")
    elif mode == "free":
        if "\r" in text:
            problems.append("CR in block")
    else:
        problems.append(f"block without data-mode: {text[:40]!r}")

# every chapter file and agent.py must appear as a full block, and compile
shown_full = {a["data-src"] for a, _ in p.blocks if a.get("data-mode") == "full"}
need = {f"chapters/{f.name}" for f in (ROOT / "chapters").glob("ch0*.py")} | {"agent.py", "test_agent_offline.py",
        "extras/search_replace.py", "extras/streaming.py"}
if need - shown_full:
    problems.append(f"files never shown in full: {sorted(need - shown_full)}")
for rel in sorted(need):
    compile((ROOT / rel).read_text(), rel, "exec")
# copy button on every code block
n_blocks = len(re.findall(r'<div class="code(?: cmdrow)?"', HTML))
n_btn = HTML.count('class="copy"')
if n_blocks != n_btn:
    problems.append(f"{n_blocks} code blocks but {n_btn} copy buttons")
if (ROOT / "requirements.txt").read_text() != "openai>=1.0\n":
    problems.append("requirements.txt content unexpected")
if (ROOT / "agent.py").read_text() != (ROOT / "chapters/ch08_polish.py").read_text():
    problems.append("agent.py != chapters/ch08_polish.py")
agent_lines = len((ROOT / "agent.py").read_text().splitlines())
print(f"code blocks: {n_blocks} ({checked}), copy buttons: {n_btn}, agent.py lines: {agent_lines}")
if problems:
    print("PROBLEMS:")
    for x in problems:
        print(" -", x)
    sys.exit(1)
print("index.html OK: well-formed, anchors resolve, no external resources, code matches tested files exactly")
