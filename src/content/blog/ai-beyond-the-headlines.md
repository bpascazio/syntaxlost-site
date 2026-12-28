---
title: AI Beyond the Headlines
description: Why "AI" in the headlines is an umbrella word for several different technologies, what each one actually does, and why they are all converging now.
pubDate: 2026-12-28
---

Every day the headlines tell us what AI did today. AI wrote a program. AI made a movie trailer. AI answered a phone call in a voice that sounded human. AI picked the next song, flagged a strange credit card charge, or beat a champion at a game. All of it gets called AI, as if it were one invention that suddenly showed up.

I don't think it is one invention. I think "AI" has become an umbrella word, and under that umbrella are several different technologies that happen to be getting very good at the same time. When we use one word for all of them, we start to think of them as one thing, with one set of abilities and one set of risks. That makes it harder to understand what's really going on.

<img
  src="/images/ai-convergence-woodcut.jpg"
  alt="Woodcut of several streams flowing through a valley, each passing an old machine on its bank, a printing press, a gramophone, a camera, a loom and a telescope, and joining into one wide river"
  width="1280"
  height="720"
  decoding="async"
/>

## What's under the umbrella

Here are the technologies people usually mean when they say AI, in plain terms.

**Language models.** These are the transformers behind chatbots and coding assistants. A transformer reads a sequence and learns which parts of it matter to each other. Trained to predict the next piece of text over and over, on an enormous amount of writing and code, it gets good at producing text, code, summaries and translations.

**Diffusion models.** This is how most AI images, and a lot of AI video and audio, get made. The model starts with random noise, like static on an old TV, and removes a little of it at each step until a picture appears, guided by your description. It works nothing like a chatbot writing a sentence, even though both get called generative AI.

**Speech recognition and synthesis.** One turns spoken words into text, the other turns text into a spoken voice. Speech recognition has a long history of its own, and today's systems are often built on transformers too. Put them on either side of a language model and you can have a conversation with it out loud.

**Vision and multimodal models.** Vision models look at pictures and find objects, read text, or describe a scene. Multimodal models take in more than one kind of input, so the same model can read your question and look at the photo you attached.

**Embeddings and search.** An embedding model turns a piece of text, or an image, into a list of numbers that stands for its meaning. Things with similar meanings end up close together. That's how a lot of modern search works, and how many assistants find the right document before they answer. It doesn't write anything. It measures closeness.

**Reinforcement learning.** This is learning by trial and reward. A system tries something, sees how it turned out, and adjusts. It's how programs learned to play Go, chess and many video games at a superhuman level, and it's used in robotics. A version of it, reinforcement learning from human feedback, is also part of how chat models are trained to give answers people prefer.

**Classic machine learning.** Long before this wave, companies were using machine learning to recommend products, detect fraud, filter spam and forecast demand. These systems are often smaller and trained on tables of business data rather than the whole internet. They still do a huge amount of quiet, useful work, and they are AI too.

## Why are they converging now?

None of these ideas came out of nowhere. Neural networks go back decades, speech recognition has been researched since the middle of the last century, and recommendation systems have been running online stores for years. What changed is that several of them got good, cheap and easy to use within the same few years. A few things pushed them together.

**They started sharing building blocks.** The transformer was designed for language, but it turned out to be a general way to work with sequences of almost anything. Many newer diffusion models use a transformer at their core, a design called a diffusion transformer. Multimodal models use the same kind of architecture to mix text, images and sound. Once one design works across many jobs, those jobs stop living in separate worlds.

**The hardware lined up.** Training and running these models is mostly enormous amounts of the same kind of math. Graphics processors, built to draw video games, turned out to be very good at it, and later came chips designed specifically for it. The same accelerators serve language models, image models and speech models.

**The data got big enough.** The internet gave researchers text, images, audio and video at a scale earlier generations never had. Different technologies learned from the same giant pile.

**Bigger kept working.** For many of these models, adding more data, more computing power and more parameters improved the results in a fairly predictable way. Researchers call these patterns scaling laws. That gave companies a reason to keep investing, across more than one kind of model.

**They became easy to get.** Open weights let anyone download a model and run it on their own machine, which is what the tutorials on this site do. APIs let everyone else use a model without owning any hardware. Shared tools and model hubs made it normal to combine pieces from different projects.

**And the money arrived.** Investment followed the results, and the results followed the investment. That sped up research, hardware and products all at once.

## They meet in the product

The other reason the word gets blurry is that the products stopped being separate. You open one app, and it reads what you type, looks at a photo you attach, hears you speak, answers out loud and draws you a picture. To the person using it, that feels like one intelligence. Underneath, it may be several models working together, or one model trained on several kinds of input, plus search and the software that ties it all together.

So the headlines aren't wrong that these things are arriving together. They're just vague about what "these things" are.

## Ask which one

I think it's worth slowing the word down. When you hear that AI wrote something, drew something, recommended something or drove something, ask which technology did the work. Was it a language model predicting text? A diffusion model clearing away noise? A speech model? A recommender that has been quietly ranking things for years? A system that learned by trial and reward?

The answer changes what you should expect. A model that predicts the next word doesn't work like a model that paints by removing noise, and neither works like the system that decides which song plays next. They share hardware, data and, more and more, building blocks. They are converging into the products we use every day. But they are still different tools, with different strengths and different ways of getting things wrong.

That's what I mean by looking past the headlines. "AI" is a useful name for the moment we're living through. It's a poor description of any one machine. If we want to understand what's under the covers, the first step is to ask which one we mean.
