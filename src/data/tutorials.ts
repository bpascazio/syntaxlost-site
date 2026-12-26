export type TutorialStatus = 'live' | 'coming-soon';

export type TutorialSeriesItem = {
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

/** Ordered 6-part tutorial sequence for the index and homepage. */
export const tutorialSeries: TutorialSeriesItem[] = [
  {
    order: 1,
    slug: 'download-a-model',
    title: 'Understand models, tokens, and inference all in Python.',
    description:
      'Download a small Qwen model from Hugging Face, open its weights and tokenizer, and run it locally — first one token at a time, then in a simple chat.',
    href: '/tutorials/download-a-model/',
    status: 'live',
    meta: ['Tutorial 1', 'Local model', '~30 min'],
  },
  {
    order: 2,
    slug: 'python-api',
    title: 'Put your model behind an API',
    description:
      'Put the model behind a tiny HTTP API in Python — the same idea as OpenAI’s — so a coding agent or an app can call it with curl. Same model, same laptop, still free.',
    href: '/tutorials/python-api/',
    status: 'live',
    meta: ['Tutorial 2', 'HTTP API', 'Python'],
  },
  {
    order: 3,
    slug: 'llama-server',
    title: 'Make it fast with llama-server',
    description:
      'Swap the tiny Python server for llama-server — a fast OpenAI-compatible local API — and pick the best free open-weight models for your machine’s memory.',
    href: '/tutorials/llama-server/',
    status: 'live',
    meta: ['Tutorial 3', 'llama-server', 'Local models'],
  },
  {
    order: 4,
    slug: 'chat-with-memory',
    title: 'Build a chatbot that remembers',
    description:
      'Build a command-line chatbot that talks to local llama-server and remembers the conversation — and see where that memory really lives.',
    href: '/tutorials/chat-with-memory/',
    status: 'live',
    meta: ['Tutorial 4', 'Chatbot', 'Memory'],
  },
  {
    order: 5,
    slug: 'coding-agent',
    title: 'Build Your Own Coding Agent in Python',
    description:
      'Ten short chapters. You write a Python agent that creates files, runs them, reads the errors, and tries again. Every line is yours to type.',
    href: '/tutorials/coding-agent/',
    status: 'live',
    meta: ['Tutorial 5', '10 chapters', 'Python'],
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
    order: 6,
    slug: 'openrouter',
    title: 'Connect to a cloud model gateway (OpenRouter)',
    description:
      'Swap base_url, api_key, and model to call frontier and open models through OpenRouter with one API key — compare quality, speed, and cost, and plug different cloud models into your Tutorial 5 coding agent.',
    href: '/tutorials/openrouter/',
    status: 'coming-soon',
    meta: ['Tutorial 6', 'Coming soon'],
  },
];

/** First live tutorial — homepage starting point. */
export const featuredTutorial = tutorialSeries[0];

/** Long coding-agent tutorial (slot 5). */
export const codingAgentTutorial = tutorialSeries[4];
