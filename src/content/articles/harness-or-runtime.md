---
title: Harness or Runtime?
description: Why harness used to mean a test rig, what agent builders mean by it now, and the word Syntax Lost uses for the software around a model.
pubDate: 2026-12-27
---

If you wrote software before this wave of AI and said the word harness you likely meant test harness. It was the software around your software under test that fed it fixed inputs and checked the outputs. You did not ship the harness. You used it to find out whether the program worked. Machine learning kept that meaning. An eval harness runs a model through a fixed set of questions and scores the answers. The [promptfoo tutorial](/tutorials/test-prompts-with-promptfoo/) on this site is still an old school harness.

<img
  src="/images/harness-draft-horse-woodcut.jpg"
  alt="Woodcut of a draft horse in a leather harness pulling a plow, with a farmer holding the reins"
  width="1280"
  height="720"
  decoding="async"
/>

After the dawn of AI the meaning of harness  moved, and it did not ask permission.

In 2025 and 2026, agent builders started calling the software around a model a harness. So yeah not realted to tests. Anthropic describes the Claude Agent SDK as the agent harness behind Claude Code: the prompt, the tools, the loop, and the guardrails, packaged so you can reuse them. LangChain uses harness the same way for Deep Agents, the opinionated kit on top, with a prompt, tools, a filesystem, and a way to split work. One of their lines is the cleanest definition I have found: if you are not the model, you are the harness.

Runtime is the other word, and it is older than all of this. A runtime is whatever executes the code. A JVM, a Node process, the thing that is actually running. LangChain borrowed it for agents. In their docs, LangGraph is an agent runtime: the engine that keeps state, streams tokens, and can resume after a crash. The harness sits on top of that engine. AWS uses the word as a product name, AgentCore Runtime, for the hosted place an agent runs. Google’s Agent Development Kit talks about an Agent Runtime. OpenAI mostly does not. They say the Agents SDK. Anthropic mostly says harness.

Both words are in real use, and people do not keep them apart. LangChain’s docs treat them as two layers: LangGraph is the runtime, and the harness is the kit built on top of it. Another LangChain essay says a harness is everything that is not the model, which leaves no separate runtime at all. In the ChatGPT-style assistant tutorial there is only one Python file, so that file is the runtime and the harness at the same time.

On Syntax Lost the preferred term is **agent harness**. It means the software around inference: the prompt, the tools, and the loop that calls the model again with what the tools returned. Most of what you build in the more advanced Syntax Lost tutorials is an agent harness.

The card is on the [First Principles](/first-principles/#agent-harness) page. The [ChatGPT-style assistant](/tutorials/build-a-chatgpt-style-assistant/) tutorial is one harness, small enough to read.
