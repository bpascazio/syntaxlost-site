---
title: Create a chat interface with memory
description: Build a real chat interface against the local llama-server API that keeps conversation history across turns — because models are stateless and only see what’s sent in the context window.
pubDate: 2026-12-24
order: 3
comingSoon: true
---

This tutorial is on the way.

It builds on [Tutorial 2](/tutorials/llama-server/): once your local Qwen model is behind a fast OpenAI-compatible HTTP API, you'll write a real chat interface that keeps conversation history across turns. Models themselves are stateless — they only see what's sent in the context window — so memory is something your program has to maintain and resend.

Until it ships, start with [Tutorial 1](/tutorials/download-a-model/) if you haven't already, peek at the [llama-server placeholder](/tutorials/llama-server/), or jump to [Tutorial 4](/tutorials/coding-agent/) and build a coding agent.
