"""Test the optional Chapter 10 extras by patching them into a copy of agent.py."""
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from fake_openai_server import FakeServer, reply, tool_call  # noqa: E402
import os  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
AGENT = (ROOT / "agent.py").read_text()
PY = sys.executable


def check(cond, label):
    print(("PASS " if cond else "FAIL ") + label)
    if not cond:
        raise SystemExit("FAILED: " + label)


def run_source(src, stdin, handler):
    srv = FakeServer(handler)
    d = Path(tempfile.mkdtemp(prefix="extras-"))
    (d / "a.py").write_text(src)
    env = {**os.environ, "OPENAI_API_KEY": "sk-fake", "OPENAI_BASE_URL": srv.url}
    env.pop("OPENROUTER_API_KEY", None)
    p = subprocess.run([PY, "a.py"], input=stdin, capture_output=True, text=True, cwd=d, env=env, timeout=120)
    srv.close()
    return p, srv, d


def seq(*msgs):
    return lambda body, i: msgs[min(i, len(msgs) - 1)]


def results(srv):
    return {m["tool_call_id"]: m["content"] for r in srv.requests for m in r["messages"] if m["role"] == "tool"}


# ---- search_replace
sr = (ROOT / "extras/search_replace.py").read_text()
src = AGENT.replace("def tool_spec(", sr.split("# ... then register")[0] + "\n\ndef tool_spec(", 1)
src = src.replace('    tool_spec("list_files"', '''    tool_spec("search_replace", "Replace one exact piece of text in a file.",
              path="p", old="o", new="n"),
    tool_spec("list_files"''', 1)
src = src.replace('    "list_files": list_files,', '    "list_files": list_files,\n    "search_replace": search_replace,', 1)
steps = [
    reply(None, [tool_call("w", "write_file", {"path": "g.py", "content": "x = 1\nprint(x)\nprint(x)\n"})]),
    reply(None, [tool_call("ok", "search_replace", {"path": "g.py", "old": "x = 1", "new": "x = 42"}),
                 tool_call("many", "search_replace", {"path": "g.py", "old": "print(x)", "new": "pass"}),
                 tool_call("none", "search_replace", {"path": "g.py", "old": "zzz", "new": "y"}),
                 tool_call("esc", "search_replace", {"path": "../g.py", "old": "a", "new": "b"})]),
    reply("edited"),
]
p, srv, d = run_source(src, "go\nexit\n", seq(*steps))
r = results(srv)
check(p.returncode == 0 and (d / "workspace/g.py").read_text() == "x = 42\nprint(x)\nprint(x)\n", "extras: search_replace edits exactly one match")
check("matched 2 times" in r["many"] and "matched 0 times" in r["none"] and r["esc"].startswith("Error"), "extras: search_replace rejects 0/multiple matches and path escapes")

# ---- streaming
st = (ROOT / "extras/streaming.py").read_text()
a, b = src_ = AGENT.index("def run_agent"), AGENT.index("def main")
src = AGENT[:a] + st.split("# In main()")[0] + "\n\n" + AGENT[b:]
old = '        try:\n            print(f"\\nagent> {run_agent(messages)}\\n")\n'
assert old in src
src = src.replace(old, '        try:\n            print("\\nagent> ", end="")\n            run_agent(messages)\n            print("\\n")\n')
steps = [
    reply("Let me write that. ", [tool_call("w", "write_file", {"path": "s.py", "content": "print('streamed')\n"})]),
    reply("Finished writing s.py - streamed in pieces!"),
]
p, srv, d = run_source(src, "go\nexit\n", seq(*steps))
check(p.returncode == 0 and "Finished writing s.py - streamed in pieces!" in p.stdout and "Let me write that." in p.stdout
      and (d / "workspace/s.py").read_text() == "print('streamed')\n", "extras: streaming agent assembles text + fragmented tool calls")

# ---- base_url
src = AGENT.replace(
    'base_url=os.environ.get("OPENAI_BASE_URL", "http://127.0.0.1:8080/v1")',
    'base_url=os.environ["MY_BASE"]',
)
srv2 = FakeServer(seq(reply("via base_url")))
d = Path(tempfile.mkdtemp())
(d / "a.py").write_text(src)
env = {k: v for k, v in os.environ.items() if not k.startswith(("OPENAI", "OPENROUTER"))}
env["MY_BASE"] = srv2.url
p = subprocess.run([PY, "a.py"], input="hi\nexit\n", capture_output=True, text=True, cwd=d, env=env, timeout=60)
check("via base_url" in p.stdout, "extras: OpenAI(base_url=..., api_key=...) works without OPENAI_* env vars")
srv2.close()

# ---- running tests with pytest through run_python
runner = "import pytest\nraise SystemExit(pytest.main(['-q', '-p', 'no:cacheprovider']))\n"
code = "def add(a, b):\n    return a + b\n"
test = "from calc import add\n\ndef test_add():\n    assert add(2, 3) == 5\n"
steps = [
    reply(None, [tool_call("i", "install_package", {"package": "pytest"}),
                 tool_call("w1", "write_file", {"path": "calc.py", "content": code}),
                 tool_call("w2", "write_file", {"path": "test_calc.py", "content": test}),
                 tool_call("w3", "write_file", {"path": "run_tests.py", "content": runner})]),
    reply(None, [tool_call("r", "run_python", {"path": "run_tests.py"})]),
    reply("tests pass"),
]
p, srv, d = run_source(AGENT, "go\ny\ny\nexit\n", seq(*steps))
r = results(srv)
check("1 passed" in r["r"] and "exit_code: 0" in r["r"], "extras: pytest via run_tests.py wrapper runs the agent's tests")

# ---- plan-then-act prompt still parses
plan = AGENT.replace('    "use install_package first."\n', '    "use install_package first. "\n    "Before you write any code, reply with a short numbered plan and wait for "\n    "the user to say go."\n')
compile(plan, "plan", "exec")
check(plan != AGENT, "extras: plan-then-act prompt patch applies and compiles")
print("extras OK")
