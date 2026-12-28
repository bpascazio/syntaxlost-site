---
title: When AI Can't Open the App
description: AI can read and operate the web, but native mobile apps are mostly sealed boxes. What that means for muscle memory, for where innovation happens, and for whether native apps are still worth investing in.
pubDate: 2026-12-28
---

It's annoying. On the web, an AI assistant can read a page, fill in a form, click through a checkout and tell me what it found. On my phone, most of what I do happens inside native apps, and those apps are sealed boxes. The operating system deliberately keeps other software out of them. So when I want an AI to do something for me, it usually reaches the service through its web version, its API or a connector. It almost never goes through the app I actually use.

At first this felt like a small inconvenience, a gap that would close. The more I think about it, the more serious it seems.

<img
  src="/images/ai-native-apps-woodcut.jpg"
  alt="Carved wooden smartphones with padlocked screens on a workbench, paper ribbons of writing slipping through the keyholes, one open with a smiling figure working inside"
  width="1280"
  height="720"
  decoding="async"
/>

## Losing the muscle memory

We have spent more than fifteen years building habits around apps. We know where the button is without looking. We know which tab holds our orders, how to swipe to archive, where the settings hide. That knowledge lives in our fingers more than in our heads.

If a growing share of what we do moves into a chat with an AI, we stop practicing those motions. And muscle memory fades when it isn't used. When we do go back into the app, to check something, to fix something the assistant got wrong, or because the assistant isn't available, it will feel a little foreign. We'll hunt for things we used to find instantly.

That sounds minor. I don't think it is. Familiarity is a big part of why people stay loyal to an app. If the app becomes the place you visit only when something goes wrong, it stops being home.

## What the numbers actually show

AI chat has hit mass-market reach in record time. Put the hours next to all mobile app time, though, and it is still a small sliver. Right now people are layering one general assistant on top of the apps they already use, not dropping those apps. The ratio is compressing fast.

<div class="table-scroll" tabindex="0" role="region" aria-label="AI chat versus app usage figures">

| Measure | What the data says |
|---|---|
| Time in GenAI mobile apps | ~4.8B hrs (2023), ~13B hrs (2024) → **48B hrs** (2025) — still **~0.9%** of 5.3T total mobile app hours ([Sensor Tower](https://sensortower.com/blog/state-of-mobile-2026)) |
| GenAI app downloads | ~1.9B (2024) → **3.8B** (2025, doubled YoY vs. +0.8% for all apps) ([TechCrunch / Sensor Tower](https://techcrunch.com/2026/01/21/consumers-spent-more-on-mobile-apps-than-games-in-2025-driven-by-ai-app-adoption/)) |
| US mobile-only AI assistant users | ~13M (2024) → **110M** (end of 2025, over half of 200M US users) ([TechCrunch / Sensor Tower](https://techcrunch.com/2026/01/21/consumers-spent-more-on-mobile-apps-than-games-in-2025-driven-by-ai-app-adoption/)) |
| Avg. AI app session length | 17.0 min (2024) → **30.4 min** (2026 YTD) ([Adjust](https://www.adjust.com/blog/ai-app-trends-2026/)) |
| ChatGPT weekly active users | 800M (Oct 2025) → **1.2B** (Sep 2026), with **100M+** paying (Dec 2026) ([a16z](https://a16z.com/100-gen-ai-apps-7/) / [OpenAI](https://bitsfrombytes.com/chatgpt-statistics/)) |
| Population using chatbots (GPAI countries) | 18% (Jan 2025) → **28%** (Jan 2026); ~50% in the Netherlands and Singapore ([OECD.AI](https://oecd.ai/en/wonk/how-people-are-using-genai-chatbots-evidence-from-web-traffic-data)) |
| Organic search vs. AI web referrals | **143 : 1** (Jan 2026) → **32 : 1** (Nov 2026; AI reached **1.18%** of all web visits) ([SE Ranking](https://i10x.ai/news/chatgpt-95-percent-ai-referral-traffic-101574-websites-se-ranking)) |

</div>

A few takeaways sharpen the picture:

- **People haven't dropped their apps yet.** The average mobile user still opened **34 different apps a month** in 2025 (3.6 hours/day overall), and **95% of ChatGPT users still use Google** (Similarweb).
- **Habit is deepening faster than installs.** AI sessions topped **1 trillion** in 2025 and grew faster than downloads; Pew (2026) puts US adult chatbot use at **49%** (**24% daily**) and teens at **64%**.
- **Search is losing clicks before apps lose opens.** **68%** of US Google searches ended without a click in early 2026 (SparkToro/Similarweb), and AI referrals jumped sharply after June 2026.
- **Users want one general assistant, not 34 tiny chatbots.** A 2026 Gartner survey found customers are **3x more likely** to ask a third-party AI (ChatGPT, Gemini, Claude) than a company's own chatbot—only **7%** used a company chatbot in their last support interaction, flat since 2022.

## Who decides what gets built

There's a second effect that worries me more.

A bigger and bigger group of people will drive their intentions through AI and chat. They won't open the airline app. They'll say "move my flight to the morning." They won't browse the store. They'll ask for the thing.

When that happens, the app's screen stops being where the user meets the product. And if the screen isn't where users are, the innovation that goes into the screen matters less. The careful onboarding, the clever shortcut, the new feature we designed to be discovered by scrolling: fewer people will ever see it. What matters instead is whether the service can be asked for the right thing and do it correctly.

So the things we can do inside apps become more limited, not because the technology got worse, but because the audience for the screen shrinks.

## Three ways in, so far

The industry is not ignoring this. I see three answers starting to appear.

**The operating system does it.** Apple's App Intents let an app describe its actions and content so Siri can use them. With iOS 27.3, [Apple opened Siri AI's app actions to third-party apps](https://www.theverge.com/tech/1025694/apple-siri-ai-third-party-apps) through a developer preview, and [Apple's App Intents notes](https://developer.apple.com/documentation/updates/appintents) describe turning an app's custom actions into tools that Siri can call. On Android, [AppFunctions](https://developer.android.com/ai/appfunctions) lets an app act like an on-device MCP server, offering its functions as tools to agents and assistants such as Gemini. Google [showed this in February](https://developer.android.com/blog/posts/the-intelligent-os-making-ai-agents-more-helpful-for-android-apps) with Gemini finding photos in Samsung Gallery.

This is real progress, but it has limits. The assistant that gets in is mostly the platform's own. Access is controlled by permissions and preview programs. And an app can only be asked to do what its developers chose to expose.

**The service publishes an API or an MCP server.** This is the route an outside agent can use. The Model Context Protocol has become a common way for assistants to plug into other software. OpenAI built [apps in ChatGPT](https://openai.com/index/introducing-apps-in-chatgpt/) on it, so services like Spotify or Zillow can show up inside a conversation. Just this week, the to-do app Things [added MCP connections](https://thetechsignal.co/2026/12/25/things-3-26-mcp-chatgpt-claude/) so ChatGPT and Claude can manage tasks, including from a phone. In this model the native app still exists, but the service matters more as a backend than as a screen.

**The agent drives the screen.** An agent looks at the app and taps, the way a person would. Google does a version of this: Gemini can [run certain apps in a secure virtual window](https://blog.google/innovation-and-ai/products/gemini-app/android-multi-step-tasks/) on the phone to handle multi-step tasks, starting with select food, grocery and rideshare apps. It works, but it's slower and more fragile than calling an action directly, and it only covers the apps the platform allows.

Notice what all three have in common. None of them treats the app's screen as the main door anymore.

## Where the screen still wins

So is native the way to go? Should teams focus on the users who still live only in apps, or are native apps no longer worth investing in? I find this question fascinating, because the honest answer depends on what the app is for.

Some things are simply better on a screen you touch.

- **The camera and sensors.** Taking a photo, scanning a document, measuring a room, tracking a run. The phone's hardware is the point.
- **Offline and real-time.** Maps in a tunnel, a boarding pass at the gate, a game that has to respond in milliseconds.
- **High-frequency habits.** Checking messages, glancing at the weather, paying at a register. When you do something twenty times a day, a tap beats a sentence.
- **Games and creative tools.** Drawing, editing video, making music. Here the interface is the experience, not a form to fill in.
- **Trust and payments.** Confirming a transfer, reviewing a medical result, signing something. People want to see exactly what they're agreeing to.

And there will be users who stay app-first for a long time. Some don't trust assistants with their data. Some like doing things themselves. Some live in regions or on devices where these AI features haven't arrived. For them, the native app is still the whole product.

## How I think it balances

I don't think native apps disappear. I think they change jobs.

The app as a screen becomes less important as the front door. The app as a set of callable actions becomes more important. A service that exposes its actions well can be reached from Siri, from Gemini, from ChatGPT, from Claude, and from whatever comes next. A service that only exists as a screen will be invisible to a growing group of users.

For teams deciding where to invest, my advice would be:

1. **Expose your actions.** Adopt App Intents and AppFunctions for the tasks people most often want done. Describe them clearly, because an AI reads those descriptions.
2. **Build an API or MCP surface.** Don't depend only on the platform assistants. Let outside agents reach your service directly, with proper sign-in and permissions.
3. **Keep the app for depth and delight.** Put your best design into the things a screen does better than a conversation: capture, creation, review, confirmation, and the moments where people want control.
4. **Make returning easy.** If people come back to the app less often, help them find their way when they do. Clear layouts beat clever hidden gestures.

## My take

Native apps are still worth investing in, but not as the only front door, and not with the same share of effort as before.

If I were leading a mobile team today, I would treat the app's actions as the product and the app's screens as one way to reach them. I would spend less on features that only pay off if someone wanders through the interface, and more on making the core tasks reliable when an assistant asks for them. And I would keep the screens that people genuinely enjoy or need, and make them excellent.

The sealed box was built to protect us, and that protection still matters. But a box that nothing else can open will slowly be left out of the conversation. The apps that last will be the ones that learn to answer when someone, or something, asks.
