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

/**
 * Essential AI vocabulary cards.
 * Order is the words a reader needs first: the model and how you talk to it,
 * then tools and agents, then the machinery underneath.
 * Add new entries in that same rank, not at the end by default.
 */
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
    term: 'Tokens',
    slug: 'tokens',
    definition:
      'The small chunks of text (words or word pieces) that a model actually reads and writes.',
  },
  {
    term: 'Context window',
    slug: 'context-window',
    definition: 'The maximum amount of text a model can hold in view at one time.',
  },
  {
    term: 'Prompt',
    slug: 'prompt',
    definition: 'The input text and instructions you give a model to steer its output.',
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
    term: 'Tool use',
    slug: 'tool-use',
    definition:
      'Giving a model a way to call a program, then read the result back as text.',
    deepDive: {
      body: 'A model can only write tokens. Tool use is how it reaches anything else. The program calling the model offers a set of tools, such as search, reading a file, or running code. The model writes a request for one of them. The program runs that tool and pastes the result back into the Context window as ordinary text, and the model continues from there. It never runs the tool itself. An Agent is this pattern repeated in a loop, with the model deciding which tool comes next. MCP is one open way for a separate program to offer those tools. Text that comes back from a tool is ordinary text, so a web page or a file can carry instructions of its own. That is prompt injection. The program calling the model still decides whether to run the next request.',
    },
  },
  {
    term: 'MCP',
    slug: 'mcp',
    definition:
      'An open protocol for listing and calling tools, so one set of tools works in any model app.',
    deepDive: {
      body: 'MCP is the Model Context Protocol, an open way to do Tool use across programs. A server offers tools, readable data, and prompt templates. A client, such as a coding app or the assistant in the tutorials, asks what is available and calls what it needs. They speak ordinary JSON-RPC, over a local process or over HTTP. The model still only writes tokens. The program around it turns a tool request into a call, then pastes the result back into the Context window as text. Write the server once and any client that speaks the protocol can plug it in. The hands-on versions are <a href="/tutorials/build-an-mcp-server/">Build your own MCP server</a> and <a href="/tutorials/plug-into-external-mcp-servers/">Plug into external MCP servers</a>.',
      bullets: [
        {
          lead: 'Tools',
          text: 'functions the model may call, such as search or reading a file. This is Tool use, with a standard way to discover and run them.',
        },
        {
          lead: 'Resources',
          text: 'data the application can read, addressed by a URI, such as a note or a file the client already knows how to open.',
        },
        {
          lead: 'Prompts',
          text: 'named message templates a person chooses from a menu.',
        },
      ],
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
        {
          lead: 'Subagent',
          text: 'an agent the parent starts for one job, with its own Context window and a smaller set of tools. Search hits and wrong turns stay in that window, and the parent reads back a short result. That split is context hygiene: the parent window stays on the original task. It is also a security boundary. The subagent sees the task it was given, and it can call only the tools that job needs.',
        },
        {
          lead: 'Cloud agent',
          text: 'the same loop on a remote machine, in its own sandbox. People also call this a background agent. It keeps working after you close the editor, then leaves something to review, such as a branch or a pull request. The picture from the end of 2026 is in <a href="/articles/agent-assisted-development-in-2027/">Agent-Assisted Development in 2027</a>.',
        },
      ],
    },
  },
  {
    term: 'Agent harness',
    slug: 'agent-harness',
    definition:
      'The software around a model: the prompt, the tools, and the loop that calls inference again.',
    deepDive: {
      body: 'On Syntax Lost, an Agent harness is the software wrapped around a model. It holds the prompt, the tools, and the loop: call Inference, run what the model asked for, call Inference again. Before AI, a harness meant a test harness, the rig that drives software through fixed checks. Agent builders now use the same word for this kit. Anthropic calls the Claude Agent SDK a harness. LangChain uses harness that way too, and runtime for the engine underneath, such as LangGraph. A skill is a folder of instructions the harness keeps on disk and loads only when the task matches, so the prompt stays small. The lesson is <a href="/tutorials/agent-skills/">Give the coding agent skills</a>. The longer explanation of the word itself is <a href="/articles/harness-or-runtime/">Harness or Runtime?</a>',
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
    term: 'Weights',
    slug: 'weights',
    definition:
      'The billions of numbers inside a model, tuned during training, that store what it has learned.',
    deepDive: {
      body: 'The billions of numbers inside a model, tuned during training, that store what it has learned. Each weight is one number, and they\'re arranged into large matrices. As text moves through the model, each layer multiplies it by these matrices and passes the result on to the next layer. Most of the work a model does is matrix multiplication.',
      bullets: [
        {
          lead: 'Open weights',
          text: 'the company publishes the file. You can download it and run Inference on your own machine. Meta, DeepSeek, and Qwen have done this. The walkthrough is <a href="/tutorials/open-the-weights/">Open the weights</a>.',
        },
        {
          lead: 'Closed weights',
          text: 'the company keeps the file private. You send a Prompt to their app or API, as with ChatGPT, Claude, or Gemini, and the numbers stay on their side.',
        },
        {
          lead: 'Open source is a looser name',
          text: 'people often say a downloadable model is open source. In software, open source means a license that lets you use, study, change, and share the work. A public weight file can still hide the training data and the training code, and its license can limit what you may do with it. Open weights means the file is public. Open source means the license grants those freedoms as well. Check the license before you use the second name.',
        },
      ],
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
    term: 'Transformer',
    slug: 'transformer',
    definition:
      'The neural network architecture behind modern AI that looks at all parts of an input together to see how words relate.',
    deepDive: {
      body: 'The neural network architecture behind modern AI, introduced in the 2017 paper "Attention Is All You Need." Earlier models read text one token at a time and had to squeeze everything they\'d read into a small summary, so they lost track of details in long passages. The Transformer looks at the whole input at once and lets every token relate directly to every other token, using Attention. Because it processes everything in parallel, it runs efficiently on GPUs and can be trained on huge amounts of text, which is what made today\'s large models possible.',
    },
  },
  {
    term: 'Attention',
    slug: 'attention',
    definition:
      'The mechanism inside a Transformer that decides which words in the input matter most for the current step.',
  },
  {
    term: 'Embeddings',
    slug: 'embeddings',
    definition:
      'Lists of numbers representing meaning, so related concepts sit close together mathematically.',
  },
];

/** Concept names to accent inside deep-dive copy (longest first so "Context window" wins over "Context"). */
const CONCEPT_NAMES = [
  'Context window',
  'Post-training',
  'Transformer',
  'Tool use',
  'Agent harness',
  'MCP',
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
