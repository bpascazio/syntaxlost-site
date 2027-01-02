export type TutorialStatus = 'live' | 'coming-soon';

export type TutorialTierId =
  | 'apprentice'
  | 'journeyman'
  | 'craftsman'
  | 'master'
  | 'bazaar'
  | 'industrial-revolution';

export type TutorialTier = {
  id: TutorialTierId;
  label: string;
  description: string;
  /** Shown when the tier has no tutorials yet. */
  placeholder?: string;
};

export type TutorialSeriesItem = {
  tier: TutorialTierId;
  order: number;
  slug: string;
  title: string;
  description: string;
  href: string;
  status: TutorialStatus;
  meta: string[];
  download?: string;
};

/** Craft tiers for the tutorial workshop. */
export const tutorialTiers: TutorialTier[] = [
  {
    id: 'apprentice',
    label: 'Apprentice',
    description: 'Foundations — setup, tokens, inference, a local API, and a chat that remembers.',
  },
  {
    id: 'journeyman',
    label: 'Journeyman',
    description:
      'One continuous project — a ChatGPT-style assistant that gains tools, speaks MCP, reaches the cloud via OpenRouter, then grows into a web chat with MCP tools.',
  },
  {
    id: 'craftsman',
    label: 'Craftsman',
    description:
      'Build a coding agent in Python, one step at a time: a first call, a chat, tools, the agent loop, running code, safety, and polish. Then reasoning, context, and sharper edits.',
  },
  {
    id: 'master',
    label: 'Master',
    description:
      'A polished web chat, and a coding agent that gains skills.',
  },
  {
    id: 'bazaar',
    label: 'The Bazaar',
    description: 'Build a variety of powerful and fascinating tech on top of the learnings.',
  },
  {
    id: 'industrial-revolution',
    label: 'Industrial Revolution',
    description: 'Software factories — teams of agents building, testing, and shipping at scale.',
  },
];

/** Ordered tutorial sequence, grouped by craft tier. */
export const tutorialSeries: TutorialSeriesItem[] = [
  {
    tier: 'apprentice',
    order: 1,
    slug: 'download-a-model',
    title: 'Set up Python and look inside a model',
    description:
      'Install Python, download a small Qwen model from Hugging Face, and look at the files inside the folder.',
    href: '/tutorials/download-a-model/',
    status: 'live',
    meta: ['Apprentice', 'Setup', 'Local model'],
  },
  {
    tier: 'apprentice',
    order: 2,
    slug: 'tokens',
    title: 'Tokens: how text becomes numbers',
    description:
      'Open the tokenizer and watch a sentence get cut into pieces, then see the numbers those pieces become.',
    href: '/tutorials/tokens/',
    status: 'live',
    meta: ['Apprentice', 'Tokens'],
  },
  {
    tier: 'apprentice',
    order: 3,
    slug: 'open-the-weights',
    title: 'Open the weights and watch inference',
    description:
      'Read the weight file with plain Python, then run the model one token at a time and watch it decide what comes next.',
    href: '/tutorials/open-the-weights/',
    status: 'live',
    meta: ['Apprentice', 'Weights', 'Inference'],
  },
  {
    tier: 'apprentice',
    order: 4,
    slug: 'a-simple-chat',
    title: 'Chat with the model',
    description:
      'Wrap the inference loop in a small chat you can type into, on your own computer, and see how this little model compares with the big ones.',
    href: '/tutorials/a-simple-chat/',
    status: 'live',
    meta: ['Apprentice', 'Chat'],
  },
  {
    tier: 'apprentice',
    order: 5,
    slug: 'python-api',
    title: 'Put your model behind an API',
    description:
      'Put the model behind a tiny HTTP API in Python — the same idea as OpenAI’s — so a coding agent or an app can call it with curl. Same model, same laptop, still free.',
    href: '/tutorials/python-api/',
    status: 'live',
    meta: ['Apprentice', 'HTTP API', 'Python'],
  },
  {
    tier: 'apprentice',
    order: 6,
    slug: 'llama-server',
    title: 'Make it fast with llama-server',
    description:
      'Swap the tiny Python server for llama-server — a fast OpenAI-compatible local API — and pick the best free open-weight models for your machine’s memory.',
    href: '/tutorials/llama-server/',
    status: 'live',
    meta: ['Apprentice', 'llama-server', 'Local models'],
  },
  {
    tier: 'apprentice',
    order: 7,
    slug: 'chat-with-memory',
    title: 'Build a chatbot that remembers',
    description:
      'Build a command-line chatbot that talks to local llama-server and remembers the conversation — and see where that memory really lives.',
    href: '/tutorials/chat-with-memory/',
    status: 'live',
    meta: ['Apprentice', 'Chatbot', 'Memory'],
  },
  {
    tier: 'journeyman',
    order: 1,
    slug: 'build-a-chatgpt-style-assistant',
    title: 'Build a ChatGPT-style assistant',
    description:
      'Turn the Apprentice chatbot into a ChatGPT-style assistant: a clear system prompt, conversation history, and streaming replies on local llama-server.',
    href: '/tutorials/build-a-chatgpt-style-assistant/',
    status: 'live',
    meta: ['Journeyman', 'Streaming', 'Chat'],
  },
  {
    tier: 'journeyman',
    order: 2,
    slug: 'give-it-tools',
    title: 'Give the assistant some tools',
    description:
      'Add function calling to the same assistant: the model requests a tool, your code runs it, and the result goes back into the conversation — calculator, time, web fetch, and a tool loop.',
    href: '/tutorials/give-it-tools/',
    status: 'live',
    meta: ['Journeyman', 'Tools', 'Agent loop'],
  },
  {
    tier: 'journeyman',
    order: 3,
    slug: 'build-an-mcp-server',
    title: 'Build your own MCP server',
    description:
      'Learn the Model Context Protocol under the covers — JSON-RPC, transports, initialize, tools/resources/prompts — then build a FastMCP server and hook it into the assistant.',
    href: '/tutorials/build-an-mcp-server/',
    status: 'live',
    meta: ['Journeyman', 'MCP', 'FastMCP'],
  },
  {
    tier: 'journeyman',
    order: 4,
    slug: 'plug-into-external-mcp-servers',
    title: 'Plug into external MCP servers',
    description:
      'A field guide to the MCP ecosystem — local stdio vs hosted Streamable HTTP, auth tiers, and where to find servers — then connect the assistant to Context7 over HTTPS and judge what to trust.',
    href: '/tutorials/plug-into-external-mcp-servers/',
    status: 'live',
    meta: ['Journeyman', 'MCP clients', 'Trust'],
  },
  {
    tier: 'journeyman',
    order: 5,
    slug: 'openrouter',
    title: 'Connect to a cloud model gateway (OpenRouter)',
    description:
      'Call free, cheap, and frontier models through OpenRouter with one API key, then give your assistant a switch — local llama-server by default, a cloud model when the key is set, with tools and MCP working the same either way.',
    href: '/tutorials/openrouter/',
    status: 'live',
    meta: ['Journeyman', 'Cloud gateway', '~25\u00A0min'],
  },
  {
    tier: 'journeyman',
    order: 6,
    slug: 'build-a-chatgpt-style-web-app',
    title: 'Build a ChatGPT-style web app',
    description:
      'Grow the Journeyman assistant into a web chat app — a familiar chat page, a New chat button, saved chat history, and streaming replies from DeepSeek V4.1 Flash 1214 on OpenRouter.',
    href: '/tutorials/build-a-chatgpt-style-web-app/',
    status: 'live',
    meta: ['Journeyman', 'Web chat', 'OpenRouter'],
  },
  {
    tier: 'journeyman',
    order: 7,
    slug: 'give-your-web-chat-tools',
    title: 'Give your web chat tools via MCP',
    description:
      'Plug hand-picked MCP servers into the web chat — your Journeyman calculator, clock, and fetch, Context7 for library docs, DeepWiki for GitHub repos, and optional Exa web search — and watch each tool call stream in.',
    href: '/tutorials/give-your-web-chat-tools/',
    status: 'live',
    meta: ['Journeyman', 'MCP tools', 'Web chat'],
  },
  {
    tier: 'craftsman',
    order: 1,
    slug: 'coding-agent',
    title: 'Build a coding agent in Python: set up and make the first call',
    description:
      'Start a coding agent you build one step at a time: a project folder, a virtual environment, and a first call to your local llama-server or to OpenRouter.',
    href: '/tutorials/coding-agent/',
    status: 'live',
    meta: ['Craftsman', 'Setup', 'Python'],
    download: '/downloads/coding-agent/coding-agent-tutorial.zip',
  },
  {
    tier: 'craftsman',
    order: 2,
    slug: 'coding-agent-chat-loop',
    title: 'Coding agent: a chat loop, and where the memory lives',
    description:
      'Turn the single call into a terminal chat with a system prompt, and see that a model’s memory is a Python list you resend every turn.',
    href: '/tutorials/coding-agent-chat-loop/',
    status: 'live',
    meta: ['Craftsman', 'Chat loop'],
  },
  {
    tier: 'craftsman',
    order: 3,
    slug: 'coding-agent-write-file',
    title: 'Coding agent: the first tool, write_file',
    description:
      'Describe write_file to the model with a JSON schema, run it when the model asks, send the result back, and keep every path inside a workspace folder.',
    href: '/tutorials/coding-agent-write-file/',
    status: 'live',
    meta: ['Craftsman', 'Tool calling'],
  },
  {
    tier: 'craftsman',
    order: 4,
    slug: 'coding-agent-loop',
    title: 'Coding agent: the agent loop',
    description:
      'Call the model, run the tools it asks for, and repeat until it stops asking, with a step limit so it always ends. The chatbot becomes an agent.',
    href: '/tutorials/coding-agent-loop/',
    status: 'live',
    meta: ['Craftsman', 'Agent loop'],
  },
  {
    tier: 'craftsman',
    order: 5,
    slug: 'coding-agent-read-and-list',
    title: 'Coding agent: look before you write',
    description:
      'Add read_file and list_files behind the same workspace check, so the agent edits its earlier work instead of starting over.',
    href: '/tutorials/coding-agent-read-and-list/',
    status: 'live',
    meta: ['Craftsman', 'Tools'],
  },
  {
    tier: 'craftsman',
    order: 6,
    slug: 'coding-agent-run-python',
    title: 'Coding agent: run the code and read the errors',
    description:
      'Add run_python, so the agent runs what it writes, reads the traceback, and tries again — and see what happens when its tools run out.',
    href: '/tutorials/coding-agent-run-python/',
    status: 'live',
    meta: ['Craftsman', 'subprocess'],
  },
  {
    tier: 'craftsman',
    order: 7,
    slug: 'coding-agent-safety',
    title: 'Coding agent: ask before running anything',
    description:
      'Show every program before it runs, wait for a y, and keep your API keys out of its environment. What these guards protect, and what they don’t.',
    href: '/tutorials/coding-agent-safety/',
    status: 'live',
    meta: ['Craftsman', 'Safety'],
  },
  {
    tier: 'craftsman',
    order: 8,
    slug: 'coding-agent-polish',
    title: 'Coding agent: logs, errors, long sessions, and packages',
    description:
      'Finish the 263-line agent: readable logs, errors that never crash it, trimmed history, an install_package tool that asks first, and a test without a model.',
    href: '/tutorials/coding-agent-polish/',
    status: 'live',
    meta: ['Craftsman', 'Polish', 'Tests'],
  },
  {
    tier: 'craftsman',
    order: 9,
    slug: 'coding-agent-projects',
    title: 'Coding agent: put it to work, and where to take it',
    description:
      'Three small projects for the finished agent, prompts it can succeed at, five upgrades, and the harness that separates it from Claude Code.',
    href: '/tutorials/coding-agent-projects/',
    status: 'live',
    meta: ['Craftsman', 'Projects'],
  },
  {
    tier: 'craftsman',
    order: 10,
    slug: 'reasoning-models-and-thinking-time',
    title: 'Reasoning models and thinking time',
    description:
      'See how models “think” step by step before answering, and when giving a model extra thinking time actually helps with tricky bugs.',
    href: '/tutorials/reasoning-models-and-thinking-time/',
    status: 'coming-soon',
    meta: ['Craftsman', 'Reasoning'],
  },
  {
    tier: 'craftsman',
    order: 11,
    slug: 'managing-context-and-prompt-caching',
    title: 'Managing context and prompt caching',
    description:
      'Keep long coding sessions fast, cheap, and focused by reusing prompt prefixes, trimming noisy tool output, and loading project rules only when needed.',
    href: '/tutorials/managing-context-and-prompt-caching/',
    status: 'coming-soon',
    meta: ['Craftsman', 'Context', 'Caching'],
  },
  {
    tier: 'craftsman',
    order: 12,
    slug: 'smarter-code-editing-and-navigation',
    title: 'Smarter code editing and navigation',
    description:
      'Teach your coding agent to make small, exact edits instead of rewriting whole files, and to jump around a codebase the way an IDE does.',
    href: '/tutorials/smarter-code-editing-and-navigation/',
    status: 'coming-soon',
    meta: ['Craftsman', 'Diffs', 'LSP'],
  },
  {
    tier: 'master',
    order: 1,
    slug: 'improve-your-web-chat',
    title: 'Improve your web chat: Markdown, copy, delete, token stats, and dark mode',
    description:
      'Render the model’s Markdown safely, copy any reply as Markdown, delete chats with an ×, show the context size, tokens read and written, and time after every exchange, and switch between light and dark mode in the Syntax Lost style.',
    href: '/tutorials/improve-your-web-chat/',
    status: 'live',
    meta: ['Master', 'Web chat', 'Markdown'],
  },
  {
    tier: 'master',
    order: 2,
    slug: 'agent-skills',
    title: 'Give the coding agent skills',
    description:
      'Add Agent Skills to the Python coding agent: a SKILL.md folder, a short catalog in the prompt, and the full instructions only when a task needs them.',
    href: '/tutorials/agent-skills/',
    status: 'live',
    meta: ['Master', 'Skills', 'Python'],
  },
  {
    tier: 'bazaar',
    order: 1,
    slug: 'give-your-web-chat-a-second-brain',
    title: 'Give your web chat a second brain (Obsidian + MCPVault)',
    description:
      'Connect the web chat to your Obsidian notes through MCPVault — answers from your own notes with clickable [[citations]], writes only to AI/ and Inbox/ behind an Allow/Deny box, a Remember button, and a nightly job that files the day’s inbox into topic notes.',
    href: '/tutorials/give-your-web-chat-a-second-brain/',
    status: 'live',
    meta: ['The Bazaar', 'Obsidian', 'MCP tools'],
  },
  {
    tier: 'bazaar',
    order: 2,
    slug: 'ai-news-radar-with-horizon',
    title: 'Build an AI news radar: LLM-as-judge with Horizon',
    description:
      'Write a small LLM judge that ranks Hacker News against a Markdown list of your interests, learn to judge the judge, then run Horizon — a self-hosted AI news radar — on DeepSeek or your own llama-server.',
    href: '/tutorials/ai-news-radar-with-horizon/',
    status: 'live',
    meta: ['The Bazaar', 'LLM-as-judge', 'Horizon'],
  },
  {
    tier: 'bazaar',
    order: 3,
    slug: 'test-prompts-with-promptfoo',
    title: 'Test your prompts and LLM apps with promptfoo',
    description:
      'Use promptfoo to test prompts and LLM apps against local models — catch brittle prompts and dangerous RAG answers with a pass/fail grid, all on your laptop for free.',
    href: '/tutorials/test-prompts-with-promptfoo/',
    status: 'live',
    meta: ['The Bazaar', 'promptfoo', 'Eval'],
  },
  {
    tier: 'bazaar',
    order: 4,
    slug: 'search-a-codebase-by-meaning',
    title: 'Search a codebase by meaning',
    description:
      'Ask plain-English questions about a big codebase — Django — with an embedding model, a local vector database, and llama-server, all on your laptop for free.',
    href: '/tutorials/search-a-codebase-by-meaning/',
    status: 'live',
    meta: ['The Bazaar', 'Embeddings', 'RAG'],
  },
  {
    tier: 'bazaar',
    order: 5,
    slug: 'structured-outputs-and-guaranteed-json',
    title: 'Structured outputs and guaranteed JSON',
    description:
      'Make a model reply in valid JSON every single time, instead of hoping it follows your formatting instructions.',
    href: '/tutorials/structured-outputs-and-guaranteed-json/',
    status: 'coming-soon',
    meta: ['The Bazaar', 'JSON', 'Grammar'],
  },
  {
    tier: 'bazaar',
    order: 6,
    slug: 'build-an-ai-code-reviewer',
    title: 'How to build an AI code reviewer',
    description:
      'Build an AI code reviewer for merge requests: trigger, context builder, structured reviewer model, validator, and publisher — tested on a real buggy change with two local models.',
    href: '/tutorials/build-an-ai-code-reviewer/',
    status: 'live',
    meta: ['The Bazaar', 'Code review', 'CI'],
  },
  {
    tier: 'bazaar',
    order: 7,
    slug: 'teach-a-model-a-book',
    title: 'Teach a model a book: fine-tune Qwen on Paradise Lost',
    description:
      'Download Paradise Lost, measure what Qwen2.5-0.5B already “knows,” then teach it with LoRA — first continued pretraining on the poem, then a small Q&A fine-tune — and compare before and after.',
    href: '/tutorials/teach-a-model-a-book/',
    status: 'live',
    meta: ['The Bazaar', 'Fine-tuning', 'LoRA'],
  },
  {
    tier: 'bazaar',
    order: 8,
    slug: 'tracing-agents-and-real-world-coding-tests',
    title: 'Tracing agents and real-world coding tests',
    description:
      'Log every step, tool call, and cost your agent takes, then grade it on real repositories with real failing tests.',
    href: '/tutorials/tracing-agents-and-real-world-coding-tests/',
    status: 'coming-soon',
    meta: ['The Bazaar', 'Tracing', 'Benchmarks'],
  },
  {
    tier: 'bazaar',
    order: 9,
    slug: 'evolve-your-agent-into-pi',
    title: 'Evolve your coding agent into Pi on OpenRouter',
    description:
      'Run your 263-line Python coding agent on OpenRouter, install Pi, map every tool to the Pi harness, add AGENTS.md and a confirm-before-bash extension, then run the same task headless.',
    href: '/tutorials/evolve-your-agent-into-pi/',
    status: 'live',
    meta: ['The Bazaar', 'Pi', 'OpenRouter', '~45\u00A0min'],
  },
  {
    tier: 'industrial-revolution',
    order: 1,
    slug: 'sandboxing-agents-safely',
    title: 'Sandboxing agents safely',
    description:
      'Give an agent its own locked-down container and separate git branch so it can install packages and run commands without touching your real machine.',
    href: '/tutorials/sandboxing-agents-safely/',
    status: 'coming-soon',
    meta: ['Industrial Revolution', 'Sandboxes'],
  },
  {
    tier: 'industrial-revolution',
    order: 2,
    slug: 'running-teams-of-coding-agents',
    title: 'Running teams of coding agents',
    description:
      'Coordinate several agents working in parallel—planning, writing, reviewing, and opening pull requests while you’re away.',
    href: '/tutorials/running-teams-of-coding-agents/',
    status: 'coming-soon',
    meta: ['Industrial Revolution', 'Multi-agent'],
  },
];

export function tierLabel(tierId: TutorialTierId): string {
  return tutorialTiers.find((tier) => tier.id === tierId)?.label ?? tierId;
}

export function tutorialBadge(tutorial: TutorialSeriesItem): string {
  return `${tierLabel(tutorial.tier)} · ${tutorial.order}`;
}

export function getTutorialBySlug(slug: string): TutorialSeriesItem | undefined {
  return tutorialSeries.find((tutorial) => tutorial.slug === slug);
}

export function tutorialsInTier(tierId: TutorialTierId): TutorialSeriesItem[] {
  return tutorialSeries.filter((tutorial) => tutorial.tier === tierId);
}

/** First live tutorial — homepage starting point. */
export const featuredTutorial = tutorialSeries[0];
