---
title: Anything Goes in AI
description: How language models turn sloppy, typo-filled prompts into meaning—and where strict syntax still lives underneath.
pubDate: 2026-12-25
---

In 1934 Cole Porter wrote “Anything Goes,” a song that looks back on a buttoned-up time when the smallest slip was a scandal, and shrugs that these days, well, anything goes.

The computers I learned on were the opposite of that song. The blinking READY prompt waited patiently, but one wrong character and it turned on you: SYNTAX ERROR. A missing quote, a misspelled PRINT, a comma where a semicolon belonged, and the machine refused to do anything at all. You learned to be exact, because the computer would never meet you halfway.

Now I type into AI chats the way I scribble a note to myself. Misspellings, wrong words, half a sentence, no capital letters, and it understands me anyway. I tried it on the little model from my first tutorial, the half-a-billion-parameter one running on my own laptop. I typed “wat is a sintax eror?? anser in 1 sentance pls” and it came straight back with “A syntax error is a type of programming error that occurs when the structure of a program is incorrect or incomplete.” It ignored my request for one sentence and wrote four, but it knew exactly what I was asking. So how does it work out what I mean?

<img
  src="/images/anything-goes-in-ai.jpg"
  alt="Woodcut engraving of a bearded man pushing a water-spilling wheelbarrow toward a startled goose in a sunlit field with a cottage on a hill"
  width="1280"
  height="720"
  decoding="async"
/>

The first thing to know is that nothing breaks. Before a model reads anything, a tokenizer cuts your text into pieces it knows. A word it has seen a lot becomes a single piece, and a misspelled word just becomes smaller pieces. On my laptop, “programming” is one piece, but “progamming” becomes prog, am and ming. “Syntax” is one piece, and “sintax” becomes sint and ax. “Error” is one, and “eror” is er and or. There’s no SYNTAX ERROR waiting at the door. Anything you can type turns into something the model can work with.

The second thing is context. The model never judges a word on its own. As your text flows through its layers, each piece takes in information from the pieces that came before it, so by the end of your question, sint and ax and er and or have been pulled together toward the meaning you intended. People do the same thing. Yuo can porbably raed tihs wihtuot mcuh toruble, because your brain leans on the shape of the sentence instead of checking every letter.

The third thing is that it has seen it all before. A model learns from an enormous pile of human writing: forum posts, chat messages, emails dashed off on a phone, all full of typos and broken grammar, often sitting right next to clean versions of the same ideas. Its whole training is one task, guessing what comes next, and the best way to guess what a sloppy writer will say next is to figure out what they mean. Understanding the mess isn’t an extra feature someone added. It’s a side effect of the job.

Anything doesn’t quite go, though. When my words are vague, the model has to guess, and a confident guess can be confidently wrong. And syntax didn’t disappear, it moved. The model forgives my English, but the Python it writes for me still runs on an interpreter as strict as my old READY prompt. One missing colon and the program stops, exactly like it did in the 1980s. The difference is that now the model usually catches the colon before I ever see the error.

That’s the strange trade at the heart of this site. The machine finally speaks our language, typos and all, and the exactness I spent years learning has slipped out of the conversation. But it’s still there underneath, in every token and every line of code the model writes. If you want to watch your own typos get chopped into pieces, the [first tutorial](/tutorials/download-a-model/) walks you through it on your own computer.
