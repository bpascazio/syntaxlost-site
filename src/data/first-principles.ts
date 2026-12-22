export type Principle = {
  term: string;
  slug: string;
  definition: string;
};

/** Essential AI vocabulary cards. Add new entries here to grow the section. */
export const firstPrinciples: Principle[] = [
  {
    term: 'Model',
    slug: 'model',
    definition: 'The trained program that takes an input and predicts an output.',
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
