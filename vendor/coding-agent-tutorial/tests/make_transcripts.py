"""Run chapter code against the fake server and save the real terminal output (model
wording is scripted) so the tutorial's example transcripts show the true log format."""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from fake_openai_server import FakeServer, reply, tool_call  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PY = sys.executable
OUT = {}


def transcript(key, script, inputs, msgs, prompts=("you> ", "[y/N] ")):
    srv = FakeServer(lambda b, i: msgs[min(i, len(msgs) - 1)])
    d = tempfile.mkdtemp()
    env = {**os.environ, "OPENAI_API_KEY": "sk-fake", "OPENAI_BASE_URL": srv.url}
    env.pop("OPENROUTER_API_KEY", None)
    p = subprocess.run([PY, str(script)], input="".join(x + "\n" for x in inputs),
                       capture_output=True, text=True, cwd=d, env=env, timeout=120)
    srv.close()
    assert p.returncode == 0, p.stderr
    out, pos = p.stdout, 0
    for text in inputs:  # re-insert what the user typed (piped stdin is not echoed)
        hits = [(out.find(pr, pos), pr) for pr in prompts if out.find(pr, pos) >= 0]
        at, pr = min(hits)
        at += len(pr)
        out = out[:at] + text + "\n" + out[at:]
        pos = at + len(text) + 1
    out = out.replace(d, '/home/you/agent')
    OUT[key] = out.rstrip("\n") + "\n"


C = ROOT / "chapters"
HELLO = 'print("Hello, world!")\n'

transcript("ch03", C / "ch03_write_file.py", ["Write hello.py that prints a greeting.", "exit"], [
    reply(None, [tool_call("c1", "write_file", {"path": "hello.py", "content": HELLO})]),
    reply("I saved a program called hello.py. It prints \"Hello, world!\"."),
])

transcript("ch04", C / "ch04_agent_loop.py", ["Make a tiny module greet.py and a main.py that uses it.", "exit"], [
    reply(None, [tool_call("a", "write_file", {"path": "greet.py", "content": "def greet(name):\n    return f'Hello, {name}!'\n"})]),
    reply(None, [tool_call("b", "write_file", {"path": "main.py", "content": "from greet import greet\n\nprint(greet('Ada'))\n"})]),
    reply("Done. greet.py defines greet(), and main.py imports and prints it."),
])

transcript("ch05", C / "ch05_read_list.py", ["Add a shout() function to greet.py", "exit"], [
    reply(None, [tool_call("a", "list_files", {})]),
    reply(None, [tool_call("b", "read_file", {"path": "greet.py"})]),
    reply(None, [tool_call("c", "write_file", {"path": "greet.py", "content": "def greet(name):\n    return f'Hello, {name}!'\n\n\ndef shout(name):\n    return greet(name).upper()\n"})]),
    reply("I added shout(), which returns the greeting in capital letters."),
])
# seed workspace for ch05 so list_files has something to show
d5 = tempfile.mkdtemp()
(Path(d5) / "workspace").mkdir()
(Path(d5) / "workspace/greet.py").write_text("def greet(name):\n    return f'Hello, {name}!'\n")
srv = FakeServer(lambda b, i: [
    reply(None, [tool_call("a", "list_files", {})]),
    reply(None, [tool_call("b", "read_file", {"path": "greet.py"})]),
    reply(None, [tool_call("c", "write_file", {"path": "greet.py", "content": "def greet(name):\n    return f'Hello, {name}!'\n\n\ndef shout(name):\n    return greet(name).upper()\n"})]),
    reply("I added shout(), which returns the greeting in capital letters."),
][min(i, 3)])
env = {**os.environ, "OPENAI_API_KEY": "sk-fake", "OPENAI_BASE_URL": srv.url}
env.pop("OPENROUTER_API_KEY", None)
p = subprocess.run([PY, str(C / "ch05_read_list.py")], input="Add a shout() function to greet.py\nexit\n",
                   capture_output=True, text=True, cwd=d5, env=env, timeout=60)
srv.close()
out = p.stdout.replace("you> ", "you> Add a shout() function to greet.py\n", 1)
out = out.rstrip("\n").rsplit("you> ", 1)[0] + "you> exit\n"
OUT["ch05"] = out

buggy = 'print(mesage)\n'
transcript("ch06", C / "ch06_run_python.py", ["Write hello.py that prints Hello, world! and run it.", "exit"], [
    reply(None, [tool_call("a", "write_file", {"path": "hello.py", "content": 'message = "Hello, world!"\nprint(mesage)\n'})]),
    reply(None, [tool_call("b", "run_python", {"path": "hello.py"})]),
    reply(None, [tool_call("c", "write_file", {"path": "hello.py", "content": 'message = "Hello, world!"\nprint(message)\n'})]),
    reply(None, [tool_call("d", "run_python", {"path": "hello.py"})]),
    reply("hello.py now runs correctly and prints Hello, world! (my first version had a typo in a variable name)."),
])

transcript("ch07", C / "ch07_safety.py", ["Write hello.py that prints Hello, world! and run it.", "y", "exit"], [
    reply(None, [tool_call("a", "write_file", {"path": "hello.py", "content": 'print("Hello, world!")\n'})]),
    reply(None, [tool_call("b", "run_python", {"path": "hello.py"})]),
    reply("Done. hello.py prints Hello, world!"),
])
transcript("ch07_no", C / "ch07_safety.py", ["Write hello.py that prints Hello, world! and run it.", "n", "exit"], [
    reply(None, [tool_call("a", "write_file", {"path": "hello.py", "content": 'print("Hello, world!")\n'})]),
    reply(None, [tool_call("b", "run_python", {"path": "hello.py"})]),
    reply("Okay, I wrote hello.py but did not run it. Run it yourself with: python workspace/hello.py"),
])

transcript("ch08", ROOT / "agent.py", ["Write fizzbuzz.py for 1 to 15 and run it.", "y", "exit"], [
    reply(None, [tool_call("a", "write_file", {"path": "fizzbuzz.py", "content": "for n in range(1, 16):\n    print('FizzBuzz' if n % 15 == 0 else 'Fizz' if n % 3 == 0 else 'Buzz' if n % 5 == 0 else n)\n"})]),
    reply(None, [tool_call("b", "run_python", {"path": "fizzbuzz.py"})]),
    reply("fizzbuzz.py prints FizzBuzz for 1 to 15 and runs cleanly."),
])
transcript("ch08_err", ROOT / "agent.py", ["Read the file nope.py", "exit"], [
    reply(None, [tool_call("a", "read_file", {"path": "nope.py"})]),
    reply("There is no nope.py in the workspace yet. Want me to create one?"),
])
Path(ROOT / "tests/transcripts.json").write_text(json.dumps(OUT, indent=1))
for k, v in OUT.items():
    print("=====", k)
    print(v)
