"""Test agent.py without an API key by faking the model's replies.

Run it from this folder:  python test_agent_offline.py
"""
import json
import os
import sys
import tempfile
from pathlib import Path

from openai.types.chat import ChatCompletion

sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault("OPENAI_API_KEY", "not-a-real-key")  # OpenAI() just needs *something*
os.chdir(tempfile.mkdtemp())  # agent.py makes ./workspace, so work in a throwaway folder

import agent  # noqa: E402


def fake_reply(content=None, calls=()):
    """Build a real ChatCompletion object, like the API would return."""
    tool_calls = [
        {"id": f"call_{i}", "type": "function",
         "function": {"name": name, "arguments": json.dumps(args)}}
        for i, (name, args) in enumerate(calls)
    ]
    return ChatCompletion.model_validate({
        "id": "fake", "object": "chat.completion", "created": 0, "model": "fake",
        "choices": [{"index": 0, "finish_reason": "stop", "message": {
            "role": "assistant", "content": content, "tool_calls": tool_calls or None}}],
    })


script = iter([
    fake_reply(calls=[("write_file", {"path": "hello.py", "content": "print('Hello!')\n"})]),
    fake_reply(calls=[("run_python", {"path": "hello.py"})]),
    fake_reply(calls=[("write_file", {"path": "../escape.py", "content": "boom"})]),
    fake_reply(calls=[("list_files", {})]),
    fake_reply("All done."),
])
agent.client.chat.completions.create = lambda **kwargs: next(script)
agent.confirm = lambda question: True  # pretend the user typed "y"

messages = [{"role": "system", "content": agent.SYSTEM_PROMPT},
            {"role": "user", "content": "Write and run hello.py"}]
answer = agent.run_agent(messages)

tool_results = [m["content"] for m in messages if m["role"] == "tool"]
assert answer == "All done."
assert (agent.WORKSPACE / "hello.py").read_text() == "print('Hello!')\n"
assert "Hello!" in tool_results[1] and "exit_code: 0" in tool_results[1]
assert tool_results[2].startswith("Error:")  # the path trick was refused
assert not (agent.WORKSPACE.parent / "escape.py").exists()
assert tool_results[3] == "hello.py"
print("All offline tests passed.")
