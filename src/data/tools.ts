export type ToolNote = {
  id: string;
  title: string;
  body: string;
  image: string;
  imageAlt: string;
};

/** Notes behind `[words]{tool:id}` in Markdown. The header toggle shows or hides them. */
export const toolNotes: ToolNote[] = [
  {
    id: 'apache',
    title: 'Apache 2.0',
    body: 'A license. You can use this model, change it, and share it, including in something you sell, as long as you keep the license notice with it. Free means free to use, not free of rules.',
    image: '/images/tools/apache.jpg',
    imageAlt: 'Woodcut of a quill and a folded license',
  },
  {
    id: 'python',
    title: 'Python',
    body: 'The programming language this tutorial is typed in. You write the steps in a text file, and the python command runs them. The libraries we install, such as transformers, are Python too.',
    image: '/images/tools/python.jpg',
    imageAlt: 'Woodcut of a python coiled on a branch',
  },
  {
    id: 'terminal',
    title: 'Terminal',
    body: 'On a Mac, Terminal is the app where you type a line and press Return. It feels a bit like typing to a model: you write a line, and something answers. The difference is that the terminal runs a program. The words after the program’s name are parameters, extra instructions for that program. In pip install torch, pip is the program, and install and torch are the parameters.',
    image: '/images/tools/terminal.jpg',
    imageAlt: 'Woodcut of a terminal window with a typed command',
  },
  {
    id: 'homebrew',
    title: 'Homebrew',
    body: 'The package manager this tutorial uses on a Mac. The brew command installs programs such as Python. A fresh Mac often does not have it yet.',
    image: '/images/tools/homebrew.jpg',
    imageAlt: 'Woodcut of a beer mug beside a brewing kettle',
  },
];

export function toolNote(id: string): ToolNote | undefined {
  return toolNotes.find((note) => note.id === id);
}
