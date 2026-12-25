export type PrincipleDeepDive = {
  body: string;
  bullets: Array<{ lead: string; text: string }>;
};

export type Principle = {
  term: string;
  slug: string;
  definition: string;
  /** Optional deep-dive content shown in an overlay when the card is opened. */
  deepDive?: PrincipleDeepDive;
};

/** Essential AI vocabulary cards. Add new entries here to grow the section. */
export const firstPrinciples: Principle[] = [
  {
    term: 'Model',
    slug: 'model',
    definition: 'The trained program that takes an input and predicts an output.',
    deepDive: {
      body: 'Physically, a model is two things: a file of Weights (often hundreds of gigabytes) and the code that runs them, usually a Transformer. For a language model, the prediction is just one thing: the most likely next Token, given all the text so far. It writes a whole answer one token at a time: it predicts the next token, adds it to the end of the text, then feeds the longer text back in to predict the one after that. Running this loop is called Inference.',
      bullets: [
        {
          lead: 'The model has no memory',
          text: 'between requests, nothing is saved inside the model. Whatever program is calling it has to send all the relevant history with every request, which is why long-running sessions eventually hit the Context window limit.',
        },
        {
          lead: 'Same model, many front ends',
          text: 'chat apps, coding agents and code completion in your editor can all use the same model. What differs is the program calling the model.',
        },
      ],
    },
  },
  {
    term: 'Transformer',
    slug: 'transformer',
    definition:
      'The neural network architecture behind modern AI that looks at all parts of an input together to see how words relate.',
  },
  {
    term: 'Weights',
    slug: 'weights',
    definition:
      'The billions of numbers inside a model, tuned during training, that store what it has learned.',
  },
  {
    term: 'Tokens',
    slug: 'tokens',
    definition:
      'The small chunks of text (words or word pieces) that a model actually reads and writes.',
  },
  {
    term: 'Embeddings',
    slug: 'embeddings',
    definition:
      'Lists of numbers representing meaning, so related concepts sit close together mathematically.',
  },
  {
    term: 'Attention',
    slug: 'attention',
    definition:
      'The mechanism inside a Transformer that decides which words in the input matter most for the current step.',
  },
  {
    term: 'Context window',
    slug: 'context-window',
    definition: 'The maximum amount of text a model can hold in view at one time.',
  },
  {
    term: 'Inference',
    slug: 'inference',
    definition: 'Running a trained model to produce an output, as opposed to training it.',
  },
  {
    term: 'Prompt',
    slug: 'prompt',
    definition: 'The input text and instructions you give a model to steer its output.',
  },
  {
    term: 'Agent',
    slug: 'agent',
    definition:
      'A model connected to tools in a loop so it can take actions, read results, and keep working toward a goal.',
  },
];

/** Concept names to accent inside deep-dive copy (longest first so "Context window" wins over "Context"). */
const CONCEPT_NAMES = [
  'Context window',
  'Transformer',
  'Inference',
  'Weights',
  'Token',
] as const;

export function highlightConcepts(text: string): string {
  let out = text;
  for (const name of CONCEPT_NAMES) {
    const re = new RegExp(`\\b(${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'g');
    out = out.replace(re, '<span class="concept">$1</span>');
  }
  return out;
}
