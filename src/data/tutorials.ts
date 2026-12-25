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

/** Ordered 5-part tutorial sequence for the index and homepage. */
export const tutorialSeries: TutorialSeriesItem[] = [
  {
    order: 1,
    slug: 'download-a-model',
    title: 'Download a model, open it up, and talk to it',
    description:
      'Download a small Qwen model from Hugging Face, open its weights and tokenizer, and run it locally — first one token at a time, then in a simple chat.',
    href: '/tutorials/download-a-model/',
    status: 'live',
    meta: ['Tutorial 1', 'Local model', '~30 min'],
  },
  {
    order: 2,
    slug: 'llama-server',
    title: 'Serve your local model with llama-server',
    description:
      'Put the local Qwen model behind a fast OpenAI-compatible HTTP API with llama.cpp\'s llama-server.',
    href: '/tutorials/llama-server/',
    status: 'coming-soon',
    meta: ['Tutorial 2', 'Coming soon'],
  },
  {
    order: 3,
    slug: 'chat-with-memory',
    title: 'Create a chat interface with memory',
    description:
      'Build a real chat interface against the local llama-server API that keeps conversation history across turns — because models are stateless and only see what\'s sent in the context window.',
    href: '/tutorials/chat-with-memory/',
    status: 'coming-soon',
    meta: ['Tutorial 3', 'Coming soon'],
  },
  {
    order: 4,
    slug: 'coding-agent',
    title: 'Build Your Own Coding Agent in Python',
    description:
      'Ten short chapters. You write a Python agent that creates files, runs them, reads the errors, and tries again. Every line is yours to type.',
    href: '/tutorials/coding-agent/',
    status: 'live',
    meta: ['Tutorial 4', '10 chapters', 'Python'],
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
    order: 5,
    slug: 'openrouter',
    title: 'Connect to a cloud model gateway (OpenRouter)',
    description:
      'Swap base_url, api_key, and model to call frontier and open models through OpenRouter with one API key — compare quality, speed, and cost, and plug different cloud models into your Tutorial 4 coding agent.',
    href: '/tutorials/openrouter/',
    status: 'coming-soon',
    meta: ['Tutorial 5', 'Coming soon'],
  },
];

/** First live tutorial — homepage starting point. */
export const featuredTutorial = tutorialSeries[0];

/** Long coding-agent tutorial (slot 4). */
export const codingAgentTutorial = tutorialSeries[3];
