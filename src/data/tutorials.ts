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
  chapters?: Array<{ id: string; title: string }>;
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
      'One continuous project — a ChatGPT-style assistant that gains tools, speaks MCP, then reaches the cloud via OpenRouter.',
  },
  {
    id: 'craftsman',
    label: 'Craftsman',
    description:
      'Advanced craft — a coding agent, skills, evolving it into Pi on OpenRouter, then reasoning, context, and sharper code edits.',
  },
  {
    id: 'master',
    label: 'Master',
    description:
      'Deep systems — an LLM-as-judge news radar, prompt evals, search by meaning, guaranteed JSON, code reviewers, fine-tuning, and tracing.',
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
    tier: 'craftsman',
    order: 1,
    slug: 'coding-agent',
    title: 'Build Your Own Coding Agent in Python',
    description:
      'Ten short chapters. You write a Python agent that creates files, runs them, reads the errors, and tries again. Every line is yours to type.',
    href: '/tutorials/coding-agent/',
    status: 'live',
    meta: ['Craftsman', '10 chapters', 'Python'],
    download: '/downloads/coding-agent/coding-agent-tutorial.zip',
    chapters: [
      { id: 'ch1', title: 'Setup and the first call' },
      { id: 'ch2', title: 'A chat loop' },
      { id: 'ch3', title: 'The first tool: write_file' },
      { id: 'ch4', title: 'The agent loop' },
      { id: 'ch5', title: 'Reading and listing files' },
      { id: 'ch6', title: 'Running programs' },
      { id: 'ch7', title: 'Safety' },
      { id: 'ch8', title: 'Polish' },
      { id: 'ch9', title: 'Demo projects' },
      { id: 'ch10', title: 'Next steps' },
    ],
  },
  {
    tier: 'craftsman',
    order: 2,
    slug: 'agent-skills',
    title: 'Give the coding agent skills',
    description:
      'Add Agent Skills to the Python coding agent: a SKILL.md folder, a short catalog in the prompt, and the full instructions only when a task needs them.',
    href: '/tutorials/agent-skills/',
    status: 'live',
    meta: ['Craftsman', 'Skills', 'Python'],
  },
  {
    tier: 'craftsman',
    order: 3,
    slug: 'evolve-your-agent-into-pi',
    title: 'Evolve your coding agent into Pi on OpenRouter',
    description:
      'Point your 247-line Python coding agent at OpenRouter, install Pi, map every tool to the Pi harness, add AGENTS.md and a confirm-before-bash extension, then run the same task headless.',
    href: '/tutorials/evolve-your-agent-into-pi/',
    status: 'live',
    meta: ['Craftsman', 'Pi', 'OpenRouter', '~45\u00A0min'],
  },
  {
    tier: 'craftsman',
    order: 4,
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
    order: 5,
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
    order: 6,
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
    slug: 'ai-news-radar-with-horizon',
    title: 'Build an AI news radar: LLM-as-judge with Horizon',
    description:
      'Write a small LLM judge that ranks Hacker News against a Markdown list of your interests, learn to judge the judge, then run Horizon — a self-hosted AI news radar — on DeepSeek or your own llama-server.',
    href: '/tutorials/ai-news-radar-with-horizon/',
    status: 'live',
    meta: ['Master', 'LLM-as-judge', 'Horizon'],
  },
  {
    tier: 'master',
    order: 2,
    slug: 'test-prompts-with-promptfoo',
    title: 'Test your prompts and LLM apps with promptfoo',
    description:
      'Use promptfoo to test prompts and LLM apps against local models — catch brittle prompts and dangerous RAG answers with a pass/fail grid, all on your laptop for free.',
    href: '/tutorials/test-prompts-with-promptfoo/',
    status: 'live',
    meta: ['Master', 'promptfoo', 'Eval'],
  },
  {
    tier: 'master',
    order: 3,
    slug: 'search-a-codebase-by-meaning',
    title: 'Search a codebase by meaning',
    description:
      'Ask plain-English questions about a big codebase — Django — with an embedding model, a local vector database, and llama-server, all on your laptop for free.',
    href: '/tutorials/search-a-codebase-by-meaning/',
    status: 'live',
    meta: ['Master', 'Embeddings', 'RAG'],
  },
  {
    tier: 'master',
    order: 4,
    slug: 'structured-outputs-and-guaranteed-json',
    title: 'Structured outputs and guaranteed JSON',
    description:
      'Make a model reply in valid JSON every single time, instead of hoping it follows your formatting instructions.',
    href: '/tutorials/structured-outputs-and-guaranteed-json/',
    status: 'coming-soon',
    meta: ['Master', 'JSON', 'Grammar'],
  },
  {
    tier: 'master',
    order: 5,
    slug: 'build-an-ai-code-reviewer',
    title: 'How to build an AI code reviewer',
    description:
      'Build an AI code reviewer for merge requests: trigger, context builder, structured reviewer model, validator, and publisher — tested on a real buggy change with two local models.',
    href: '/tutorials/build-an-ai-code-reviewer/',
    status: 'live',
    meta: ['Master', 'Code review', 'CI'],
  },
  {
    tier: 'master',
    order: 6,
    slug: 'teach-a-model-a-book',
    title: 'Teach a model a book: fine-tune Qwen on Paradise Lost',
    description:
      'Download Paradise Lost, measure what Qwen2.5-0.5B already “knows,” then teach it with LoRA — first continued pretraining on the poem, then a small Q&A fine-tune — and compare before and after.',
    href: '/tutorials/teach-a-model-a-book/',
    status: 'live',
    meta: ['Master', 'Fine-tuning', 'LoRA'],
  },
  {
    tier: 'master',
    order: 7,
    slug: 'tracing-agents-and-real-world-coding-tests',
    title: 'Tracing agents and real-world coding tests',
    description:
      'Log every step, tool call, and cost your agent takes, then grade it on real repositories with real failing tests.',
    href: '/tutorials/tracing-agents-and-real-world-coding-tests/',
    status: 'coming-soon',
    meta: ['Master', 'Tracing', 'Benchmarks'],
  },
  {
    tier: 'bazaar',
    order: 1,
    slug: 'build-a-chatgpt-style-web-app',
    title: 'Build a ChatGPT-style web app',
    description:
      'Grow the Journeyman assistant into a web chat app — a familiar chat page, a New chat button, saved chat history, and streaming replies from DeepSeek V4.1 Flash 1214 on OpenRouter.',
    href: '/tutorials/build-a-chatgpt-style-web-app/',
    status: 'live',
    meta: ['The Bazaar', 'Web chat', 'OpenRouter'],
  },
  {
    tier: 'bazaar',
    order: 2,
    slug: 'give-your-web-chat-tools',
    title: 'Give your web chat tools via MCP',
    description:
      'Plug hand-picked MCP servers into the web chat — your Journeyman calculator, clock, and fetch, Context7 for library docs, DeepWiki for GitHub repos, and optional Exa web search — and watch each tool call stream in.',
    href: '/tutorials/give-your-web-chat-tools/',
    status: 'live',
    meta: ['The Bazaar', 'MCP tools', 'Web chat'],
  },
  {
    tier: 'bazaar',
    order: 3,
    slug: 'improve-your-web-chat',
    title: 'Improve your web chat: Markdown, copy, delete, token stats, and dark mode',
    description:
      'Render the model’s Markdown safely, copy any reply as Markdown, delete chats with an ×, show the context size, tokens read and written, and time after every exchange, and switch between light and dark mode in the Syntax Lost style.',
    href: '/tutorials/improve-your-web-chat/',
    status: 'live',
    meta: ['The Bazaar', 'Web chat', 'Markdown'],
  },
  {
    tier: 'bazaar',
    order: 4,
    slug: 'give-your-web-chat-a-second-brain',
    title: 'Give your web chat a second brain (Obsidian + MCPVault)',
    description:
      'Connect the web chat to your Obsidian notes through MCPVault — answers from your own notes with clickable [[citations]], writes only to AI/ and Inbox/ behind an Allow/Deny box, a Remember button, and a nightly job that files the day’s inbox into topic notes.',
    href: '/tutorials/give-your-web-chat-a-second-brain/',
    status: 'live',
    meta: ['The Bazaar', 'Obsidian', 'MCP tools'],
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

/** Long coding-agent tutorial (Craftsman · Tutorial 1). */
export const codingAgentTutorial = tutorialSeries.find((t) => t.slug === 'coding-agent')!;
