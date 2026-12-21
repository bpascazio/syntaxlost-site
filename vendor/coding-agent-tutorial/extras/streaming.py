# Add stream_reply() to agent.py, and replace run_agent() with the version below.
def stream_reply(messages):
    """Ask the model for its next message, printing text as it arrives."""
    stream = client.chat.completions.create(
        model=MODEL, messages=messages, tools=TOOLS, stream=True
    )
    text, calls = "", {}
    for chunk in stream:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta
        if delta.content:
            text += delta.content
            print(delta.content, end="", flush=True)
        for piece in delta.tool_calls or []:  # tool calls arrive in fragments
            call = calls.setdefault(
                piece.index,
                {"id": "", "type": "function", "function": {"name": "", "arguments": ""}},
            )
            call["id"] = piece.id or call["id"]
            call["function"]["name"] += piece.function.name or ""
            call["function"]["arguments"] += piece.function.arguments or ""
    message = {"role": "assistant", "content": text or None}
    if calls:
        message["tool_calls"] = [calls[i] for i in sorted(calls)]
    return message


def run_agent(messages):
    """Same loop as before, but the answer is printed while it streams in."""
    for _ in range(MAX_STEPS):
        messages[:] = trim_history(messages)
        msg = stream_reply(messages)
        messages.append(msg)
        if not msg.get("tool_calls"):
            return
        for call in msg["tool_calls"]:
            result = run_tool(call["function"]["name"], call["function"]["arguments"])
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    print(f"(Stopped after {MAX_STEPS} steps without a final answer.)")


# In main(), replace the line that prints run_agent(messages) with:
#
#         print("\nagent> ", end="")
#         run_agent(messages)
#         print("\n")
