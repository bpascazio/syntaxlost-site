export type TutorialStatus = 'live' | 'coming-soon';

export type TutorialTierId =
  | 'apprentice'
  | 'journeyman'
  | 'craftsman'
  | 'master'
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
    description: 'Foundations — models, APIs, local serving, and chat with memory.',
  },
  {
    id: 'journeyman',
    label: 'Journeyman',
    description: 'Agents and cloud gateways — tools, loops, and swapping models.',
  },
  {
    id: 'craftsman',
    label: 'Craftsman',
    description: 'Advanced craft — embeddings, search by meaning, and deeper tools on the press.',
  },
  {
    id: 'master',
    label: 'Master',
    description:
      'Big-picture systems — Grok-style agents, AI code review, prompt evals, and how the pieces fit.',
  },
  {
    id: 'industrial-revolution',
    label: 'Industrial Revolution',
    description: 'Software factories — teams of agents building, testing, and shipping at scale.',
    placeholder:
      'Factory tutorials are still on the press. Check back when the assembly line is ready.',
  },
];

/** Ordered tutorial sequence, grouped by craft tier. */
export const tutorialSeries: TutorialSeriesItem[] = [
  {
    tier: 'apprentice',
    order: 1,
    slug: 'download-a-model',
    title: 'Understand models, tokens, and inference all in Python.',
    description:
      'Download a small Qwen model from Hugging Face, open its weights and tokenizer, and run it locally — first one token at a time, then in a simple chat.',
    href: '/tutorials/download-a-model/',
    status: 'live',
    meta: ['Apprentice · Tutorial 1', 'Local model', '~30 min'],
  },
  {
    tier: 'apprentice',
    order: 2,
    slug: 'python-api',
    title: 'Put your model behind an API',
    description:
      'Put the model behind a tiny HTTP API in Python — the same idea as OpenAI’s — so a coding agent or an app can call it with curl. Same model, same laptop, still free.',
    href: '/tutorials/python-api/',
    status: 'live',
    meta: ['Apprentice · Tutorial 2', 'HTTP API', 'Python'],
  },
  {
    tier: 'apprentice',
    order: 3,
    slug: 'llama-server',
    title: 'Make it fast with llama-server',
    description:
      'Swap the tiny Python server for llama-server — a fast OpenAI-compatible local API — and pick the best free open-weight models for your machine’s memory.',
    href: '/tutorials/llama-server/',
    status: 'live',
    meta: ['Apprentice · Tutorial 3', 'llama-server', 'Local models'],
  },
  {
    tier: 'apprentice',
    order: 4,
    slug: 'chat-with-memory',
    title: 'Build a chatbot that remembers',
    description:
      'Build a command-line chatbot that talks to local llama-server and remembers the conversation — and see where that memory really lives.',
    href: '/tutorials/chat-with-memory/',
    status: 'live',
    meta: ['Apprentice · Tutorial 4', 'Chatbot', 'Memory'],
  },
  {
    tier: 'journeyman',
    order: 1,
    slug: 'coding-agent',
    title: 'Build Your Own Coding Agent in Python',
    description:
      'Ten short chapters. You write a Python agent that creates files, runs them, reads the errors, and tries again. Every line is yours to type.',
    href: '/tutorials/coding-agent/',
    status: 'live',
    meta: ['Journeyman · Tutorial 1', '10 chapters', 'Python'],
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
    tier: 'journeyman',
    order: 2,
    slug: 'openrouter',
    title: 'Connect to a cloud model gateway (OpenRouter)',
    description:
      'Swap base_url, api_key, and model to call frontier and open models through OpenRouter with one API key — compare quality, speed, and cost, and plug different cloud models into your Journeyman coding agent.',
    href: '/tutorials/openrouter/',
    status: 'coming-soon',
    meta: ['Journeyman · Tutorial 2', 'Coming soon'],
  },
  {
    tier: 'craftsman',
    order: 1,
    slug: 'search-a-codebase-by-meaning',
    title: 'Search a codebase by meaning',
    description:
      'Ask plain-English questions about a big codebase — Django — with an embedding model, a local vector database, and llama-server, all on your laptop for free.',
    href: '/tutorials/search-a-codebase-by-meaning/',
    status: 'live',
    meta: ['Craftsman · Tutorial 1', 'Embeddings', 'RAG'],
  },
  {
    tier: 'master',
    order: 1,
    slug: 'build-a-grok-style-agent',
    title: 'How to build a Grok-style agent',
    description:
      'Each answer is ordinary inference. Grok is the agent harness around those calls — a router, tools, memory and an interface. Build that agent harness on your laptop with llama-server and a small working agent.',
    href: '/tutorials/build-a-grok-style-agent/',
    status: 'live',
    meta: ['Master · Tutorial 1', 'Agent loop', 'Tools'],
  },
  {
    tier: 'master',
    order: 2,
    slug: 'build-an-ai-code-reviewer',
    title: 'How to build an AI code reviewer',
    description:
      'Build an AI code reviewer for merge requests: trigger, context builder, structured reviewer model, validator, and publisher — tested on a real buggy change with two local models.',
    href: '/tutorials/build-an-ai-code-reviewer/',
    status: 'live',
    meta: ['Master · Tutorial 2', 'Code review', 'CI'],
  },
  {
    tier: 'master',
    order: 3,
    slug: 'test-prompts-with-promptfoo',
    title: 'Test your prompts and LLM apps with promptfoo',
    description:
      'Use promptfoo to test prompts and LLM apps against local models — catch brittle prompts and dangerous RAG answers with a pass/fail grid, all on your laptop for free.',
    href: '/tutorials/test-prompts-with-promptfoo/',
    status: 'live',
    meta: ['Master · Tutorial 3', 'promptfoo', 'Eval'],
  },
];

export function tierLabel(tierId: TutorialTierId): string {
  return tutorialTiers.find((tier) => tier.id === tierId)?.label ?? tierId;
}

export function tutorialBadge(tutorial: TutorialSeriesItem): string {
  return `${tierLabel(tutorial.tier)} · Tutorial ${tutorial.order}`;
}

export function getTutorialBySlug(slug: string): TutorialSeriesItem | undefined {
  return tutorialSeries.find((tutorial) => tutorial.slug === slug);
}

export function tutorialsInTier(tierId: TutorialTierId): TutorialSeriesItem[] {
  return tutorialSeries.filter((tutorial) => tutorial.tier === tierId);
}

/** First live tutorial — homepage starting point. */
export const featuredTutorial = tutorialSeries[0];

/** Long coding-agent tutorial (Journeyman · Tutorial 1). */
export const codingAgentTutorial = tutorialSeries.find((t) => t.slug === 'coding-agent')!;
