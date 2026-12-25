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

/** Ordered 4-part tutorial sequence for the index and homepage. */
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
      'Put the local Qwen model behind an OpenAI-compatible HTTP API with llama.cpp (llama-server), make inference fast, and build a chatbot that remembers the conversation.',
    href: '/tutorials/llama-server/',
    status: 'coming-soon',
    meta: ['Tutorial 2', 'Coming soon'],
  },
  {
    order: 3,
    slug: 'coding-agent',
    title: 'Build Your Own Coding Agent in Python',
    description:
      'Ten short chapters. You write a Python agent that creates files, runs them, reads the errors, and tries again. Every line is yours to type.',
    href: '/tutorials/coding-agent/',
    status: 'live',
    meta: ['Tutorial 3', '10 chapters', 'Python'],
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
    order: 4,
    slug: 'openrouter',
    title: 'Connect to a cloud model gateway (OpenRouter)',
    description:
      'Take the coding agent from Tutorial 3 and swap different frontier and open models through OpenRouter — same OpenAI-compatible client, one API key, side-by-side quality, speed, and cost.',
    href: '/tutorials/openrouter/',
    status: 'coming-soon',
    meta: ['Tutorial 4', 'Coming soon'],
  },
];

/** First live tutorial — homepage starting point. */
export const featuredTutorial = tutorialSeries[0];

/** Long coding-agent tutorial (slot 3). */
export const codingAgentTutorial = tutorialSeries[2];
