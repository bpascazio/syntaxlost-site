---
title: Harness or Runtime?
description: Why harness used to mean a test rig, what agent builders mean by it now, and the word Syntax Lost uses for the software around a model.
pubDate: 2026-12-27
---

If you wrote software before this wave of AI, a harness was a test harness. It was the rig around a program that fed it fixed inputs and checked the outputs. You did not ship the harness. You used it to find out whether the program worked. Machine learning kept that meaning. An eval harness runs a model through a fixed set of questions and scores the answers. The [promptfoo tutorial](/tutorials/test-prompts-with-promptfoo/) on this site is that kind of rig.

Then the word moved, and it did not ask permission.

In 2025 and 2026, agent builders started calling the software around a model a harness. Not a test. The thing itself. Anthropic describes the Claude Agent SDK as the agent harness behind Claude Code: the prompt, the tools, the loop, and the guardrails, packaged so you can reuse them. LangChain uses harness the same way for Deep Agents, the opinionated kit on top, with a prompt, tools, a filesystem, and a way to split work. One of their lines is the cleanest definition I have found: if you are not the model, you are the harness.

Runtime is the other word, and it is older than all of this. A runtime is whatever executes the code. A JVM, a Node process, the thing that is actually running. LangChain borrowed it for agents. In their docs, LangGraph is an agent runtime: the engine that keeps state, streams tokens, and can resume after a crash. The harness sits on top of that engine. AWS uses the word as a product name, AgentCore Runtime, for the hosted place an agent runs. Google’s Agent Development Kit talks about an Agent Runtime. OpenAI mostly does not. They say the Agents SDK. Anthropic mostly says harness.

Both words are in real use, and they overlap. LangChain’s docs split them. LangChain’s own writing also says the harness is everything that is not the model, which swallows the runtime whole. A small Python file that calls a model, runs a tool, and calls the model again is both, because there is only one file.

On Syntax Lost the preferred term is **agent harness**. It means the software around inference: the prompt, the tools, and the loop that calls the model again with what the tools returned. When a runtime needs a separate name, it means the engine under that harness, the way LangGraph sits under Deep Agents. Most of what you build in the tutorials is the harness.

The card is on the [First Principles](/first-principles/#agent-harness) page. The [Grok-style agent](/tutorials/build-a-grok-style-agent/) deep dive is one harness, small enough to read.
