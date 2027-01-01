export type PrincipleDeepDive = {
  body: string;
  bullets?: Array<{ lead: string; text: string }>;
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
      body: 'Physically, a model is two things: a file of Weights (often hundreds of gigabytes) and the code that runs them, usually a Transformer. For a language model, each step produces a probability for every possible next Token, given all the text so far, and a sampler picks one. Always picking the most likely token is steady and repetitive. Picking in proportion to those probabilities is why the same prompt can come back differently. It writes a whole answer one token at a time: pick a token, add it to the end of the text, then feed the longer text back in and pick the one after that. Running this loop is called Inference.',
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
    deepDive: {
      body: 'The neural network architecture behind modern AI, introduced in the 2017 paper "Attention Is All You Need." Earlier models read text one token at a time and had to squeeze everything they\'d read into a small summary, so they lost track of details in long passages. The Transformer looks at the whole input at once and lets every token relate directly to every other token, using Attention. Because it processes everything in parallel, it runs efficiently on GPUs and can be trained on huge amounts of text, which is what made today\'s large models possible.',
    },
  },
  {
    term: 'Weights',
    slug: 'weights',
    definition:
      'The billions of numbers inside a model, tuned during training, that store what it has learned.',
    deepDive: {
      body: 'The billions of numbers inside a model, tuned during training, that store what it has learned. Each weight is one number, and they\'re arranged into large matrices. As text moves through the model, each layer multiplies it by these matrices and passes the result on to the next layer. Most of the work a model does is matrix multiplication.',
    },
  },
  {
    term: 'Training',
    slug: 'training',
    definition:
      'Tuning the weights on examples so the model\'s next guess is less wrong.',
    deepDive: {
      body: 'Training is how a model gets its Weights. Show it a huge amount of text and ask it, at every step, to guess the next Token. Each wrong guess nudges the weights so that token would have been a little more likely. Repeat this across billions of examples and the weights settle into whatever made those guesses better. The model does not keep the text as a library it can look up. It keeps a compressed habit of what tends to come next. The same guess later, with the weights left alone, is Inference.',
    },
  },
  {
    term: 'Post-training',
    slug: 'post-training',
    definition:
      'A second round of training that turns a text predictor into a model that follows instructions.',
    deepDive: {
      body: 'A model that has only finished Training will continue whatever text you give it, in the style of what it read. Post-training is a further pass that teaches it to answer a person. It practices on examples of instructions paired with helpful replies, then gets steered toward the replies people preferred. After that, the same Transformer follows directions instead of merely finishing your sentence. You will see this called instruction tuning, RLHF, or alignment. Those names are different recipes for this second pass.',
    },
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
    term: 'Hallucination',
    slug: 'hallucination',
    definition:
      'When a model gives a confident, fluent answer that is simply wrong, because it guesses instead of saying it does not know.',
    deepDive: {
      body: 'A model writes the most likely next Token, not the true one. When it knows the answer, those are usually the same. When it does not, it still writes something that sounds right. Nothing inside it checks facts. Big, expensive models do this too, and open weights are not worse by nature: on Artificial Analysis\'s <a href="https://artificialanalysis.ai">AA-Omniscience test</a> (December 31, 2026), which measures how often a model makes up an answer when it should have said "I don\'t know," Grok 5 did so 6% of the time, Claude Opus 5.6 31%, and both OpenAI\'s GPT-6.3 Astra and DeepSeek V4.1 Flash 64%. The fix is the same for every model: give it the facts through Tool use, such as search or a documentation lookup, and check what matters.',
    },
  },
  {
    term: 'Prompt',
    slug: 'prompt',
    definition: 'The input text and instructions you give a model to steer its output.',
  },
  {
    term: 'Tool use',
    slug: 'tool-use',
    definition:
      'Giving a model a way to call a program, then read the result back as text.',
    deepDive: {
      body: 'A model can only write tokens. Tool use is how it reaches anything else. The program calling the model offers a set of tools, such as search, reading a file, or running code. The model writes a request for one of them. The program runs that tool and pastes the result back into the Context window as ordinary text, and the model continues from there. It never runs the tool itself. An Agent is this pattern repeated in a loop, with the model deciding which tool comes next.',
    },
  },
  {
    term: 'Agent harness',
    slug: 'agent-harness',
    definition:
      'The software around a model: the prompt, the tools, and the loop that calls inference again.',
    deepDive: {
      body: 'On Syntax Lost, an Agent harness is the software wrapped around a model. It holds the prompt, the tools, and the loop: call Inference, run what the model asked for, call Inference again. Before AI, a harness meant a test harness, the rig that drives software through fixed checks. Agent builders now use the same word for this kit. Anthropic calls the Claude Agent SDK a harness. LangChain uses harness that way too, and runtime for the engine underneath, such as LangGraph. The longer explanation is <a href="/articles/harness-or-runtime/">Harness or Runtime?</a>',
    },
  },
  {
    term: 'Agent',
    slug: 'agent',
    definition:
      'A model connected to tools in a loop so it can take actions, read results, and keep working toward a goal.',
    deepDive: {
      body: 'A model connected to tools in a loop so it can take actions, read results, and keep working toward a goal. There\'s no single official definition, but most people now agree on three ingredients, summed up in Simon Willison\'s one-liner: "An LLM agent runs tools in a loop to achieve a goal."',
      bullets: [
        {
          lead: 'A goal',
          text: 'a task to finish, not just a question to answer. Reaching it is what tells the loop to stop.',
        },
        {
          lead: 'Tools',
          text: 'ways to act on the world, like searching, reading files or running code (see Tool use).',
        },
        {
          lead: 'A loop',
          text: 'act, look at the result, decide what to do next, and repeat until the goal is met.',
        },
        {
          lead: 'The real test is who decides the next step.',
          text: 'If your code runs fixed steps, it\'s a workflow. If the model chooses which tool to use and when it\'s done, it\'s an agent. That split comes from Anthropic\'s guide "Building effective agents".',
        },
        {
          lead: 'The older, broader meaning',
          text: 'the classic AI textbook by Russell and Norvig calls an agent anything that perceives its surroundings and acts on them, which even includes a thermostat. Today\'s "AI agent" is the narrower, model-driven version.',
        },
      ],
    },
  },
];

/** Concept names to accent inside deep-dive copy (longest first so "Context window" wins over "Context"). */
const CONCEPT_NAMES = [
  'Context window',
  'Post-training',
  'Transformer',
  'Tool use',
  'Agent harness',
  'Attention',
  'Inference',
  'Training',
  'Weights',
  'Agent',
  'Token',
] as const;

export function highlightConcepts(text: string): string {
  let out = text;
  for (const name of CONCEPT_NAMES) {
    const re = new RegExp(`\\b(${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'g');
    out = out.replace(re, (match, found: string, offset: number, source: string) => {
      const before = source.slice(0, offset);
      const open = (before.match(/<span\b/g) || []).length;
      const close = (before.match(/<\/span>/g) || []).length;
      if (open > close) return match;
      return `<span class="concept">${found}</span>`;
    });
  }
  return out;
}
