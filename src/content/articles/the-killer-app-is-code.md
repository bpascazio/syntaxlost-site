---
title: The First Real Killer App Is Code
description: What the 2026 usage data really says. Coding is a small slice of what people ask chatbots, but most of the tokens and the biggest share of the money, and the list of figures going around gets several of them wrong.
pubDate: 2026-12-30
---

This week I was handed a list of the ten ways LLMs are used in production, ranked, with coding at the top. It came from another AI assistant, and it was full of confident numbers: 44% of API traffic is coding, Claude Code runs at 79% automation, one CTO says 90% of their code is written by AI. Most of it was pinned to a single Anthropic report from September 2025.

That report is more than a year old, and in this field a year is a long time. So instead of repeating the list, I went back to the primary sources: Anthropic's usage reports, OpenRouter's token data, OpenAI's own study of ChatGPT, enterprise spending surveys, and the best productivity research I could find. Then I checked what still holds at the end of 2026.

The short answer: code is the killer app of LLMs if you count tokens or dollars. It isn't if you count conversations. The gap between those two views says a lot about where this technology is going.

## It depends what you count

Here's coding's share of LLM use, measured six different ways:

| What's counted | Coding's share | Data from |
|---|---|---|
| ChatGPT consumer messages | 4.2% | 2024–25 |
| Claude.ai conversations | 35% | Feb 2026 |
| Anthropic API traffic | 46–52% | Nov 2025 |
| OpenRouter tokens | 46% | 2026 |
| OpenRouter spend | 39% | Dec 2026 |
| Enterprise AI app spending (Menlo Ventures) | about 44% | 2026 |

That's a tenfold spread, and none of these numbers is wrong. They measure different things. Most arguments about whether "everyone uses AI for coding" come from mixing them up.

## Most people don't ask chatbots for code

The biggest study of real conversations comes from OpenAI. Its [NBER paper on how people use ChatGPT](https://cdn.openai.com/pdf/a253471f-8260-40c6-a2cc-aa93fe9f142e/economic-research-chatgpt-usage-paper.pdf) sampled about 1.1 million conversations from a service handling 18 billion messages a week. Programming was 4.2% of messages. Practical guidance, writing help, and looking things up made up more than three-quarters, and 73% of messages weren't about work at all. ChatGPT now reaches more than a billion people a week, and OpenAI's [2026 usage reports](https://openai.com/signals/research/2026q1-update) leave Codex out entirely, saying technical work is "likely shifting toward coding agents."

Microsoft found the same pattern in [37.5 million Copilot conversations](https://arxiv.org/html/2512.11879v1). On phones, health was the top topic in every hour of every month. Programming showed up on weekdays, on desktops.

Claude is the exception. Computer and math tasks were about 35% of Claude.ai conversations in early 2026, according to [Anthropic's March 2026 Economic Index](https://www.anthropic.com/research/economic-index-march-2026-report). That says more about who uses Claude than about people in general: in Anthropic's own surveys, computer and math workers are about 30% of its users but only 4% of US jobs. Even on Claude.ai the share is slowly falling, from a peak of 40% in March 2025. Anthropic gives the same reason OpenAI does. Coding is moving out of the chat window and into Claude Code and the API.

So coding isn't fading from chat because people stopped coding. It's leaving because a chat window is the wrong shape for the work.

## Agents eat the tokens

Count tokens instead of messages and the picture flips.

OpenRouter routes requests to hundreds of models and publishes what it sees. In its [study with a16z](https://openrouter.ai/state-of-ai/2025) of about 100 trillion tokens, programming grew from about 11% of tokens in early 2025 to more than half by late 2025. Its [2026 report](https://openrouter.ai/state-of-ai/2026) covers 3.13 quadrillion tokens, 25 times the year before, and software work is still the largest group, about 46% of classified tokens. Roleplay, once OpenRouter's signature workload, is down to about 3%.

The live [rankings](https://openrouter.ai/rankings) look the same. On December 29, the top five apps were Hermes Agent, Claude Code, pi, Kilo Code, and Codex, each using between 600 billion and 2.4 trillion tokens that day. The two best-known roleplay apps, Janitor AI and SillyTavern, used 33.5 billion and 15.3 billion.

The reason isn't that people ask more coding questions. It's how agents work. On OpenRouter in late 2026, the average agent request carried about 86,200 tokens, against about 3,500 for a person typing. Agents sent 79% of the tokens while making only 21% of the requests. OpenRouter's explanation is plain: "Agents typically send earlier instructions, files, and tool results back to the model at each step."

If you've built the web chat in these tutorials, you've watched this happen. In [The Bazaar · 3](/tutorials/improve-your-web-chat/), a question that needed one calculator call read 5,714 tokens to write 77, because the model read the whole conversation once to pick the tool and again to answer. A coding agent does that dozens or hundreds of times per task, with whole files in the context. One agent task can use as many tokens as hundreds of chat messages.

One caution about this data: OpenRouter isn't the whole market. It leans toward developers and people hunting for cheap models, and it doesn't see anyone who calls OpenAI or Anthropic directly. In late 2025, a16z's own comparison put it at about 1 trillion tokens a day, against 8.6 trillion for OpenAI's API alone, and a16z has a partner on OpenRouter's board. Anthropic's own numbers point the same way, though. Computer and math tasks rose from 44% of its API traffic in August 2025 to between 46% and 52% in November, according to its [January 2026 report](https://www.anthropic.com/research/anthropic-economic-index-january-2026-report), and software engineering was [nearly half of agent tool calls](https://www.anthropic.com/research/measuring-agent-autonomy) on its API.

## The money followed

"Killer app" originally meant the program that made people buy the computer. By that test, coding qualifies.

Menlo Ventures' [2025 enterprise survey](https://menlovc.com/perspective/2025-the-state-of-generative-ai-in-the-enterprise/) called coding generative AI's first "killer use case," at $4.0 billion of spending, up from $550 million a year earlier. Its [2026 report](https://finance.yahoo.com/technology/ai/articles/menlo-ventures-2026-state-enterprise-140000395.html) puts coding at $34 billion of about $77 billion in enterprise AI application spending, the largest category by far.

The companies show the same curve:

- Cursor's annualized revenue went from about $500 million in June 2025 to [$2.7 billion by March 2026](https://www.theinformation.com/briefings/cursors-revenue-pace-recently-passed-2-7-billion-helping-margins-turn-positive). SpaceX bought it in a deal valued at $60 billion and renamed it Grok Build this month.
- Claude Code passed a [$2.5 billion run-rate](https://www.cnn.com/2026/11/15/tech/anthropic-claude-code-boris-cherny) in February 2026.
- In [Stack Overflow's 2026 survey](https://survey.stackoverflow.co/2026/ai), coding assistants and agents became developers' top use of AI, at 66%, ahead of general chatbots.
- GitHub says more than 40% of pull requests started as an agent's draft by September 2026, up from 17% in March.

There's one gap worth knowing about. Anthropic's revenue went from $4.59 billion in 2025 to $33.24 billion in the first nine months of 2026, according to its [IPO filing](https://www.sec.gov/Archives/edgar/data/2130357/000162828026074338/anthropicpbc-sx1ax3.htm), and the filing says "coding was the first such category" where Claude took on real work. But it never says what share of revenue coding brings in, and OpenAI doesn't either. Menlo estimates Anthropic held 54% of enterprise spending on coding models in late 2025, so coding is very likely its biggest business. That's an inference, not a disclosure.

## Checking the list I started with

Most of the numbers on the list were real. Several were pinned to the wrong report, and a few have changed since.

- **The language shares and the Claude Code figures come from a different study.** JavaScript and TypeScript at 31%, HTML and CSS at 28%, Python at 14%, SQL at 6%, Claude Code at 79% automation against 49% on Claude.ai, and "44% directive" all come from Anthropic's [April 2025 study of software development](https://www.anthropic.com/research/impact-software-development), not the September Economic Index. That study looked only at coding conversations and early Claude Code users, so its language shares describe coding chats, not Claude as a whole. Its directive figure was 43.8%, and it was for Claude Code.
- **One small arithmetic slip.** "Creating new code" rose from 4.1% to 8.6% of coding conversations in the [September 2025 report](https://www.anthropic.com/research/anthropic-economic-index-september-2025-report). That's an increase of 4.5 points, not 4.1, though "more than doubled" is right.
- **A headline finding reversed.** September 2025 was the first time automation passed augmentation on Claude.ai, meaning people more often handed Claude a task than worked through it together. By November 2025 that had flipped back, 52% augmentation to 45% automation.
- **The 90% figure is one person.** a16z's [2025 CIO report](https://a16z.com/ai-enterprise-2025/) does quote a CTO saying "nearly 90% of their code is now AI-generated," up from 10–15% a year earlier. But it's a single anonymous CTO at a fast-growing SaaS company, and a16z itself calls it "the bleeding edge." It isn't a survey result.
- **The rest checks out** as of September 2025: about 44% of API traffic in coding (higher now), 77% automation on the API, office and admin work around 10%, marketing copy at 4.7%, about 5% building and testing AI systems, and education rising from 9% to 12% of Claude.ai.

Anthropic itself warns against reading much into a few points of change. Its figures come from Claude classifying conversations, and the classifier changed between reports. Rerunning the September 2025 data with an older model gave 45% automation instead of 49%. Its [December 2026 data release](https://www.anthropic.com/research/economic-index-data-release-december-2026) says to treat the new numbers as "a fresh baseline rather than a continuation of earlier reports."

## The case against

The strongest evidence that code is the killer app is about usage and money. The evidence that it makes developers more productive is much weaker.

The best experiment is still [METR's 2025 trial](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/). Sixteen experienced open-source developers did 246 real tasks. With AI they took 19% longer, yet afterward they believed it had made them 20% faster. METR's [February 2026 follow-up](https://metr.org/blog/2026-02-24-uplift-update/) hinted at a speedup, but METR called it "an unreliable signal," because 30% to 50% of developers held back tasks they didn't want to do without AI. That says a lot about how much developers want these tools. It doesn't prove they're faster.

Trust lags behind use, too. In [Stack Overflow's 2025 survey](https://survey.stackoverflow.co/2025/ai), more developers distrusted the accuracy of AI output (46%) than trusted it (33%).

Token counts flatter coding. By November 2026, 91% of the input that agents sent through OpenRouter was read from cache: the same files and instructions, sent again. That's part of why software is 46% of OpenRouter's tokens but only 39% of its spend. Ranking use cases by tokens rewards whatever is long and repetitive.

And the sources have interests. a16z invests in AI coding companies and has a partner on OpenRouter's board. Menlo invests in Anthropic, Cursor, and Lovable. Revenue run-rates multiply out a single strong month. I use these tools every day, including on this site, so read me with that in mind too.

## Code was first, not last

The most interesting finding isn't that coding leads. It's that coding is starting to blur into everything else.

In Anthropic's December data, the share of Claude Code sessions about building, fixing, or configuring software fell from 56% to 45% between May and October 2026, while sessions that produce documents, reports, and analysis grew. In its [December report](https://www.anthropic.com/research/economic-index-december-2026-report), salespeople's work conversations with Claude were 34% computing tasks and only 6% sales tasks. And on OpenRouter, Hermes Agent, the top app by tokens, also ranks first among productivity and personal-agent apps.

Dario Amodei said in November that AI coding is ["starting to mature,"](https://www.businessinsider.com/anthropic-ipo-ai-coding-claude-biotech-cybersecurity-robotics-2026-11) and that the next areas will be "much larger than coding, in the same way that coding was much larger than chatbots."

I think that's the right way to read the data. Code became the killer app because it was the first job where an agent could check its own work: write a file, run it, read the error, try again. That's the whole loop of the [coding agent in Craftsman · 1](/tutorials/coding-agent/). The tools built around that loop, a model with a few tools and a harness that keeps calling them, turn out to be general. Point one at a spreadsheet or a report instead of a repo and it still works.

So when someone tells you what share of AI use is coding, ask two questions. Where was it measured: chat, the API, or agents? And what was counted: messages, tokens, or dollars? The answer changes tenfold with both.
