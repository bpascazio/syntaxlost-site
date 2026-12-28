---
title: Chat with the model
description: Wrap the inference loop in a small chat you can type into, on your own computer, and see how this little model compares with the big ones.
pubDate: 2026-12-24
order: 4
---

[Tutorial 3](/tutorials/open-the-weights/) ran the loop by hand. This one hides that loop inside `model.generate()` and lets you type.

You'll need the same `qwen-tutorial` folder, with `.venv` active.

---

## 1. Chat with it

Let's finish with a simple chat you can type into. Save this as `chat.py`:



```python
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

name = "Qwen2.5-0.5B-Instruct"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, dtype=torch.float32)

while True:
    try:
        prompt = input("\nYou: ")
    except EOFError:
        break
    if not prompt.strip():
        continue
    text = tok.apply_chat_template([{"role": "user", "content": prompt}],
                                   tokenize=False, add_generation_prompt=True)
    ids = tok(text, return_tensors="pt").input_ids
    with torch.no_grad():
        out = model.generate(ids, max_new_tokens=200, do_sample=False)
    reply = tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)
    print("Model:", reply)
```



Here `model.generate()` runs the same loop as [Tutorial 3](/tutorials/open-the-weights/) for us, and stops on its own at `<|im_end|>`. `do_sample=False` always picks the most likely token, so you get the same answer every time.



```bash
python chat.py
```

````text
You: What is a transformer in AI? Answer in two sentences.

Model: A transformer is an advanced type of neural network architecture designed to handle sequential data and improve the efficiency and accuracy of natural language processing tasks. It consists of multiple layers that process input sequences through self-attention mechanisms, allowing for more complex and context-aware representations of text or other types of data.

You: Write a Python one-liner that reverses a string.

Model: Certainly! Here's a simple Python function to reverse a given string:

```python
def reverse_string(s):
    return s[::-1]

# Example usage:
original_string = "Hello, World!"
reversed_string = reverse_string(original_string)
print(reversed_string) # Output: "!dlroW ,olleH"
```

This function uses Python's slicing feature (`s[::-1]`) which creates a new string with the characters of `s` in reverse order.
````



**It's all free.** Everything in this tutorial runs on your own computer, so there's no account, no API key and no bill per token. The only cost is the electricity your laptop uses while it works, a few seconds of power per answer. Your prompts also never leave your machine. The trade-off is that a 0.5B model is far smaller than the ones behind the big services, so its answers are simpler and it makes more mistakes.

> **Fun fact: the beanstalk.** This model is the bean: about 494 million parameters, in a file of about 1 GB. The models people actually reach for are the stalk. [Qwen3.5-4B](/tutorials/llama-server/) has about 8 times as many parameters. The [7B coder](/tutorials/search-a-codebase-by-meaning/) has about 14 times. Qwen3.8-27B has about 54 times. Meta's largest Llama has 405 billion, about 820 times as many, and that file is around 800 GB instead of 1 GB. Bigger is not a promise, but it is why those models usually write more carefully than the one you just typed to. The famous chat apps don't publish a count at all. Their weights stay private.


Next: [Tutorial 5](/tutorials/python-api/) puts this same model behind a tiny HTTP API.
