"""A tiny fake of POST /v1/chat/completions, used to test the agent without an API key.

It strictly validates the request shape the real API expects, and replies from a script.
"""
import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer


def tool_call(call_id, name, args):
    return {"id": call_id, "type": "function",
            "function": {"name": name, "arguments": args if isinstance(args, str) else json.dumps(args)}}


def reply(content=None, calls=None):
    msg = {"role": "assistant", "content": content}
    if calls:
        msg["tool_calls"] = calls
    return msg


def validate(body):
    assert isinstance(body.get("model"), str), "model missing"
    msgs = body["messages"]
    assert msgs and msgs[0]["role"] in ("system", "user"), "first message"
    pending = set()
    for m in msgs:
        role = m["role"]
        assert role in ("system", "user", "assistant", "tool"), role
        if pending and role != "tool":
            raise AssertionError(f"tool_calls {pending} got no tool result before next {role} message")
        if role == "assistant":
            assert set(m) <= {"role", "content", "tool_calls"}, f"unexpected keys {set(m)}"
            for tc in m.get("tool_calls", []):
                assert set(tc) == {"id", "type", "function"}, set(tc)
                assert tc["type"] == "function"
                assert set(tc["function"]) == {"name", "arguments"}
                pending.add(tc["id"])
        elif role == "tool":
            assert set(m) == {"role", "tool_call_id", "content"}, set(m)
            assert isinstance(m["content"], str)
            assert m["tool_call_id"] in pending, "tool result without matching call"
            pending.discard(m["tool_call_id"])
        else:
            assert isinstance(m["content"], str)
    assert not pending, f"dangling tool calls {pending}"
    for t in body.get("tools", []):
        assert t["type"] == "function"
        f = t["function"]
        assert f["name"] and f["description"]
        assert f["parameters"]["type"] == "object"
        assert set(f["parameters"].get("required", [])) <= set(f["parameters"]["properties"])


class FakeServer:
    """handler(request_body, index) -> assistant message dict."""

    def __init__(self, handler):
        self.requests = []
        outer = self

        class H(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                outer.requests.append(body)
                try:
                    validate(body)
                    msg = handler(body, len(outer.requests) - 1)
                    code, payload = 200, {
                        "id": "chatcmpl-test", "object": "chat.completion", "created": 0,
                        "model": body["model"],
                        "choices": [{"index": 0, "message": msg,
                                     "finish_reason": "tool_calls" if msg.get("tool_calls") else "stop"}],
                        "usage": {"prompt_tokens": 1, "completion_tokens": 1, "total_tokens": 2},
                    }
                except AssertionError as e:
                    code, payload = 400, {"error": {"message": f"INVALID REQUEST: {e}", "type": "invalid_request_error"}}
                if code == 200 and body.get("stream"):
                    return self.stream(body, msg)
                data = json.dumps(payload).encode()
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def stream(self, body, msg):
                def sse(delta, finish=None):
                    chunk = {"id": "c", "object": "chat.completion.chunk", "created": 0, "model": body["model"],
                             "choices": [{"index": 0, "delta": delta, "finish_reason": finish}]}
                    self.wfile.write(b"data: " + json.dumps(chunk).encode() + b"\n\n")
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream")
                self.end_headers()
                sse({"role": "assistant", "content": ""})
                text = msg.get("content") or ""
                for i in range(0, len(text), 4):
                    sse({"content": text[i:i + 4]})
                for idx, tc in enumerate(msg.get("tool_calls", [])):
                    args = tc["function"]["arguments"]
                    sse({"tool_calls": [{"index": idx, "id": tc["id"], "type": "function",
                                         "function": {"name": tc["function"]["name"], "arguments": ""}}]})
                    for i in range(0, len(args), 7):
                        sse({"tool_calls": [{"index": idx, "function": {"arguments": args[i:i + 7]}}]})
                sse({}, "tool_calls" if msg.get("tool_calls") else "stop")
                self.wfile.write(b"data: [DONE]\n\n")

        self.httpd = HTTPServer(("127.0.0.1", 0), H)
        self.url = f"http://127.0.0.1:{self.httpd.server_port}/v1"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def close(self):
        self.httpd.shutdown()
