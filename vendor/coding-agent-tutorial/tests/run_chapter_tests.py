"""Run every chapter's code against a fake OpenAI server and check behaviour."""
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from fake_openai_server import FakeServer, reply, tool_call  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CH = ROOT / "chapters"
PY = sys.executable
RESULTS = []


def check(cond, label):
    RESULTS.append((bool(cond), label))
    print(("PASS " if cond else "FAIL ") + label)
    if not cond:
        raise SystemExit(f"FAILED: {label}")


def run(script, stdin, handler, extra_env=None, cwd=None):
    srv = FakeServer(handler)
    cwd = cwd or tempfile.mkdtemp(prefix="agent-test-")
    env = {**os.environ, "OPENAI_API_KEY": "sk-fake-secret", "OPENAI_BASE_URL": srv.url}
    env.pop("OPENROUTER_API_KEY", None)
    env.update(extra_env or {})
    p = subprocess.run([PY, str(script)], input=stdin, capture_output=True, text=True,
                       cwd=cwd, env=env, timeout=120)
    srv.close()
    return p, srv, Path(cwd)


def tool_results(srv):
    out = {}
    for req in srv.requests:
        for m in req["messages"]:
            if m["role"] == "tool":
                out[m["tool_call_id"]] = m["content"]
    return out


def seq(*msgs):
    return lambda body, i: msgs[min(i, len(msgs) - 1)]


def load(script):
    os.environ["OPENAI_API_KEY"] = "sk-fake-secret"
    spec = importlib.util.spec_from_file_location("m_" + Path(script).stem, script)
    mod = importlib.util.module_from_spec(spec)
    cwd = os.getcwd()
    os.chdir(tempfile.mkdtemp(prefix="agent-unit-"))
    spec.loader.exec_module(mod)
    return mod, cwd


HELLO = 'print("Hello, world!")\n'

# ---------------------------------------------------------------- chapter 1
p, srv, _ = run(CH / "ch01_first_call.py", "", seq(reply("Hi there, new programmer!")))
check(p.returncode == 0 and "Hi there, new programmer!" in p.stdout, "ch01 prints the model's reply")
check(srv.requests[0]["model"] == "local" and srv.requests[0]["messages"][0]["role"] == "user",
      "ch01 sends default model + one user message")
p, srv, _ = run(CH / "ch01_first_call.py", "", seq(reply("x")), {"OPENAI_MODEL": "gpt-4.1"})
check(srv.requests[0]["model"] == "gpt-4.1", "ch01 OPENAI_MODEL env var overrides the model")

# ---------------------------------------------------------------- chapter 2
p, srv, _ = run(CH / "ch02_chat_loop.py", "hi\nwhat did I just say?\nexit\n",
                seq(reply("Hello!"), reply("You said hi.")))
check(p.returncode == 0 and "You said hi." in p.stdout, "ch02 chat loop runs two turns and exits")
r2 = srv.requests[1]["messages"]
check([m["role"] for m in r2] == ["system", "user", "assistant", "user"] and
      r2[0]["content"] == "You are a coding assistant that writes Python programs.",
      "ch02 second request resends system prompt + full history")

# ---------------------------------------------------------------- chapter 3
good = reply(None, [tool_call("c1", "write_file", {"path": "hello.py", "content": HELLO})])
p, srv, d = run(CH / "ch03_write_file.py", "write hello\nexit\n", seq(good, reply("Saved hello.py.")))
check(p.returncode == 0 and (d / "workspace/hello.py").read_text() == HELLO, "ch03 write_file writes the file")
check("Saved hello.py." in p.stdout and len(srv.requests) == 2, "ch03 calls the model again after the tool result")
check(srv.requests[0]["tools"][0]["function"]["name"] == "write_file", "ch03 sends the tools= schema")

evil = reply(None, [tool_call("c1", "write_file", {"path": "../evil.py", "content": "x"}),
                    tool_call("c2", "write_file", {"path": "/tmp/evil_abs.py", "content": "x"})])
p, srv, d = run(CH / "ch03_write_file.py", "go\nexit\n", seq(evil, reply("blocked")))
tr = tool_results(srv)
check(p.returncode == 0 and tr["c1"].startswith("Error:") and tr["c2"].startswith("Error:"),
      "ch03 blocks '../' and absolute paths (error returned to model)")
check(not (d / "evil.py").exists() and not Path("/tmp/evil_abs.py").exists(), "ch03 nothing written outside workspace")

# ---------------------------------------------------------------- chapter 4
multi = [
    reply(None, [tool_call("a", "write_file", {"path": "a.py", "content": "A=1\n"})]),
    reply(None, [tool_call("b", "write_file", {"path": "sub/b.py", "content": "B=2\n"}),
                 tool_call("c", "write_file", {"path": "c.py", "content": "C=3\n"})]),
    reply("All three files written."),
]
p, srv, d = run(CH / "ch04_agent_loop.py", "go\nexit\n", seq(*multi))
check(p.returncode == 0 and len(srv.requests) == 3 and "All three files written." in p.stdout
      and (d / "workspace/sub/b.py").exists(), "ch04 loops over several steps with parallel tool calls")
p, srv, d = run(CH / "ch04_agent_loop.py", "go\nexit\n",
                lambda b, i: reply(None, [tool_call(f"x{i}", "write_file", {"path": "l.py", "content": str(i)})]))
check(p.returncode == 0 and len(srv.requests) == 10 and "Stopped after 10 steps" in p.stdout,
      "ch04 MAX_STEPS stops a runaway loop after 10 model calls")

# ---------------------------------------------------------------- chapter 5
steps = [
    reply(None, [tool_call("l0", "list_files", {})]),
    reply(None, [tool_call("w", "write_file", {"path": "notes/a.txt", "content": "hello notes"})]),
    reply(None, [tool_call("l1", "list_files", {}), tool_call("r1", "read_file", {"path": "notes/a.txt"}),
                 tool_call("r2", "read_file", {"path": "../../etc/passwd"}),
                 tool_call("r3", "read_file", {"path": "/etc/passwd"}),
                 tool_call("r4", "read_file", {"path": "nope.txt"}),
                 tool_call("r5", "read_file", {"path": "link/passwd"})]),
    reply("done"),
]
cwd5 = tempfile.mkdtemp(prefix="agent-test-")
(Path(cwd5) / "workspace").mkdir()
os.symlink("/etc", Path(cwd5) / "workspace/link")  # symlink escape attempt
p, srv, d = run(CH / "ch05_read_list.py", "go\nexit\n", seq(*steps), cwd=cwd5)
tr = tool_results(srv)
check(p.returncode == 0 and "link" in tr["l0"] or tr["l0"], "ch05 list_files runs")
check("notes/a.txt" in tr["l1"], "ch05 list_files lists nested files")
check(tr["r1"] == "hello notes", "ch05 read_file returns contents")
check(all(tr[k].startswith("Error:") for k in ("r2", "r3", "r4", "r5")),
      "ch05 read_file blocks '../', absolute path, symlink escape; reports missing file")
check("root:" not in "".join(tr.values()), "ch05 no /etc/passwd contents leaked")

# ---------------------------------------------------------------- chapter 6
buggy = 'print(greeting)\n'
steps = [
    reply(None, [tool_call("w1", "write_file", {"path": "hello.py", "content": buggy})]),
    reply(None, [tool_call("r1", "run_python", {"path": "hello.py"})]),
    reply(None, [tool_call("w2", "write_file", {"path": "hello.py", "content": HELLO})]),
    reply(None, [tool_call("r2", "run_python", {"path": "hello.py"}),
                 tool_call("r3", "run_python", {"path": "../x.py"}),
                 tool_call("r4", "run_python", {"path": "ask.py"})]),
    reply("Fixed it: prints Hello, world!"),
]
cwd6 = tempfile.mkdtemp(prefix="agent-test-")
(Path(cwd6) / "workspace").mkdir()
(Path(cwd6) / "workspace/ask.py").write_text("name = input('name? ')\n")
p, srv, d = run(CH / "ch06_run_python.py", "make hello\nexit\n", seq(*steps), cwd=cwd6)
tr = tool_results(srv)
check("exit_code: 1" in tr["r1"] and "NameError" in tr["r1"], "ch06 run_python reports exit code 1 + stderr traceback")
check("exit_code: 0" in tr["r2"] and "Hello, world!" in tr["r2"], "ch06 write -> run -> fix -> run loop ends with success")
check(tr["r3"].startswith("Error:"), "ch06 run_python refuses paths outside workspace")
check("exit_code: 1" in tr["r4"] and "EOFError" in tr["r4"], "ch06 scripts calling input() fail fast (stdin closed)")

mod, back = load(CH / "ch06_run_python.py")
mod.RUN_TIMEOUT = 2
(mod.WORKSPACE / "slow.py").write_text("import time\ntime.sleep(30)\n")
out = mod.run_python("slow.py")
check("stopped after 2 seconds" in out, "ch06 timeout kills a runaway program")
os.chdir(back)

# ---------------------------------------------------------------- chapter 7
secret_script = 'import os\nprint("KEY=" + str(os.environ.get("OPENAI_API_KEY")))\n'
steps = [
    reply(None, [tool_call("w", "write_file", {"path": "k.py", "content": secret_script})]),
    reply(None, [tool_call("r", "run_python", {"path": "k.py"})]),
    reply("ok"),
]
p, srv, d = run(CH / "ch07_safety.py", "go\ny\nexit\n", seq(*steps))
tr = tool_results(srv)
check("The agent wants to run k.py" in p.stdout and "KEY=None" in tr["r"] and "sk-fake" not in tr["r"],
      "ch07 shows code, runs after 'y', and hides OPENAI_API_KEY from the program")
p, srv, d = run(CH / "ch07_safety.py", "go\n\nexit\n", seq(*steps))
check("declined" in tool_results(srv)["r"] and "KEY=" not in tool_results(srv)["r"],
      "ch07 empty answer (default N) does NOT run the program")
p, srv, d = run(CH / "ch07_safety.py", "go\nn\nexit\n", seq(*steps))
check("declined" in tool_results(srv)["r"], "ch07 'n' does NOT run the program")

# ---------------------------------------------------------------- chapter 8 (== agent.py)
check((ROOT / "agent.py").read_text() == (CH / "ch08_polish.py").read_text(), "agent.py is identical to ch08_polish.py")
steps = [
    reply(None, [tool_call("u", "no_such_tool", {}),
                 tool_call("b", "write_file", "{not json"),
                 tool_call("m", "write_file", {"path": "only_path.py"}),
                 tool_call("t", "read_file", {"path": "missing.py"}),
                 tool_call("p", "install_package", {"package": "--index-url=http://evil"}),
                 tool_call("d", "install_package", {"package": "tabulate"})]),
    reply("recovered"),
]
p, srv, d = run(ROOT / "agent.py", "go\nn\nexit\n", seq(*steps))
tr = tool_results(srv)
check(p.returncode == 0 and "recovered" in p.stdout, "ch08 agent survives every kind of tool failure")
check("no tool called" in tr["u"] and tr["b"].startswith("Error:") and "TypeError" in tr["m"] and
      tr["t"].startswith("Error:"), "ch08 unknown tool / bad JSON / missing arg / missing file -> Error text")
check("not a valid package name" in tr["p"] and "declined" in tr["d"], "ch08 install_package validates name and asks first")
check("[tool] write_file(" in p.stdout and "[tool] install_package(package=tabulate)" in p.stdout,
      "ch08 prints readable tool-call log lines")

# real end-to-end: install a package into the venv after confirmation, then use it
script = "from tabulate import tabulate\nprint(tabulate([[1, 2]]))\n"
steps = [
    reply(None, [tool_call("i", "install_package", {"package": "tabulate"})]),
    reply(None, [tool_call("w", "write_file", {"path": "t.py", "content": script})]),
    reply(None, [tool_call("r", "run_python", {"path": "t.py"})]),
    reply("works"),
]
p, srv, d = run(ROOT / "agent.py", "go\ny\ny\nexit\n", seq(*steps))
tr = tool_results(srv)
check("exit_code: 0" in tr["i"] and "exit_code: 0" in tr["r"] and "1  2" in tr["r"],
      "ch08 install_package (real pip) then run_python uses the new package")

mod, back = load(ROOT / "agent.py")
big = "x" * 10000
check(len(mod.clip(big)) < 4100 and "cut off" in mod.clip(big) and mod.clip("short") == "short", "ch08 clip() truncates long output")
msgs = [{"role": "system", "content": "s"}]
for i in range(30):
    msgs += [{"role": "user", "content": f"u{i}"},
             {"role": "assistant", "content": None, "tool_calls": [{"id": f"t{i}", "type": "function", "function": {"name": "list_files", "arguments": "{}"}}]},
             {"role": "tool", "tool_call_id": f"t{i}", "content": "r"},
             {"role": "assistant", "content": f"a{i}"}]
t = mod.trim_history(msgs)
check(len(t) <= mod.MAX_HISTORY + 1 and t[0]["role"] == "system" and t[1]["role"] == "user" and t[-1] == msgs[-1],
      "ch08 trim_history keeps system prompt, starts on a user message, keeps newest")
ids = {m["tool_call_id"] for m in t if m["role"] == "tool"}
calls = {c["id"] for m in t for c in m.get("tool_calls", [])}
check(ids <= calls, "ch08 trim_history never orphans a tool result")
long_turn = [{"role": "system", "content": "s"}, {"role": "user", "content": "u"}] + \
    [{"role": "tool", "tool_call_id": "z", "content": "r"}] * 60
check(mod.trim_history(long_turn) is long_turn, "ch08 trim_history leaves a single very long turn untouched")
os.chdir(back)

# API error handling (HTTP 400/500 from server) should not crash the chat loop
def boom(body, i):
    raise AssertionError("simulated failure")
p, srv, _ = run(ROOT / "agent.py", "hello\nexit\n", boom, {"OPENAI_MAX_RETRIES": "0"})
check(p.returncode == 0 and "[API error]" in p.stdout, "ch08 API error is reported, chat loop survives")

print(f"\n{sum(1 for ok, _ in RESULTS if ok)}/{len(RESULTS)} checks passed")
