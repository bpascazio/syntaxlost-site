import os

from openai import OpenAI

MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

client = OpenAI()  # reads OPENAI_API_KEY from the environment

response = client.chat.completions.create(
    model=MODEL,
    messages=[
        {"role": "user", "content": "Say hello to a new programmer in one sentence."},
    ],
)

print(response.choices[0].message.content)
