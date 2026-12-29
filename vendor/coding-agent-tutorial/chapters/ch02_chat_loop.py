import os

from openai import OpenAI

SYSTEM_PROMPT = "You are a coding assistant that writes Python programs."

API_KEY = os.environ.get("OPENROUTER_API_KEY", "").strip()
if API_KEY:
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=API_KEY,
        default_headers={
            "HTTP-Referer": "https://syntaxlost.com",
            "X-OpenRouter-Title": "Syntax Lost coding agent",
        },
    )
    MODEL = os.environ.get("OPENROUTER_MODEL", "qwen/qwen3.5-9b")
else:
    # No OpenRouter key: llama-server from the earlier lessons, on port 8080.
    client = OpenAI(
        base_url=os.environ.get("OPENAI_BASE_URL", "http://127.0.0.1:8080/v1"),
        api_key=os.environ.get("OPENAI_API_KEY", "local"),
    )
    MODEL = os.environ.get("OPENAI_MODEL", "local")


def main():
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    print("Chat with your assistant. Type 'exit' to quit.\n")

    while True:
        try:
            user_input = input("you> ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if user_input.lower() in ("exit", "quit"):
            break
        if not user_input:
            continue

        messages.append({"role": "user", "content": user_input})
        response = client.chat.completions.create(model=MODEL, messages=messages)
        reply = response.choices[0].message.content
        messages.append({"role": "assistant", "content": reply})
        print(f"\nagent> {reply}\n")


if __name__ == "__main__":
    main()
