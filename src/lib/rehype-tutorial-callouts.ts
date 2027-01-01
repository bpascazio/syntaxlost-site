type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const SIDE_NOTE_THUMBS = [
  {
    src: '/images/callouts/sidenote-key-pen.jpg',
    alt: 'Antique woodcut of a key and fountain pen',
  },
  {
    src: '/images/callouts/sidenote-fountain-pen.jpg',
    alt: 'Antique woodcut of a fountain pen, inkwell, and key',
  },
] as const;

const FUN_FACT_THUMBS = [
  {
    src: '/images/callouts/funfact-mouse.jpg',
    alt: 'Whimsical woodcut of a mouse with spectacles and a book',
  },
  {
    src: '/images/callouts/funfact-rabbit.jpg',
    alt: 'Whimsical woodcut of a rabbit in clover',
  },
  {
    src: '/images/callouts/funfact-turtle.jpg',
    alt: 'Whimsical woodcut of a turtle in ferns',
  },
] as const;

function textOf(node: HastNode | undefined): string {
  if (!node) return '';
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(textOf).join('');
}

function firstStrongLabel(node: HastNode): string {
  if (node.tagName === 'strong' || node.tagName === 'b') return textOf(node).trim();
  for (const child of node.children ?? []) {
    const found = firstStrongLabel(child);
    if (found) return found;
  }
  return '';
}

function calloutKind(label: string): 'sidenote' | 'funfact' | null {
  if (/^side\s*note\b/i.test(label)) return 'sidenote';
  if (/^fun\s*fact\b/i.test(label)) return 'funfact';
  return null;
}

function hashIndex(key: string, modulo: number): number {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return hash % modulo;
}

function funFactThumb(label: string, body: string) {
  if (/beanstalk/i.test(label)) {
    return {
      src: '/images/callouts/funfact-beanstalk.jpg',
      alt: 'Woodcut of a beanstalk climbing past the clouds',
    };
  }
  // Bare "Fun fact:" labels (body carries the punchline) rotate through rabbit/turtle.
  // Titled fun facts (e.g. "Fun fact: is this the real deal?") stay in the full set.
  if (/^fun\s*fact:?$/i.test(label)) {
    return FUN_FACT_THUMBS[1 + hashIndex(body, FUN_FACT_THUMBS.length - 1)];
  }
  return FUN_FACT_THUMBS[hashIndex(label, FUN_FACT_THUMBS.length)];
}

/**
 * Turns Tutorial markdown blockquotes that begin with **Side note:** or
 * **Fun fact:** into editorial callouts with rotating woodcut thumbnails.
 */
export function rehypeTutorialCallouts() {
  let sideNoteIndex = 0;

  return (tree: HastNode) => {
    const visit = (node: HastNode, index: number | null, parent: HastNode | null) => {
      if (node.children) {
        // Copy before mutating while iterating.
        const kids = [...node.children];
        for (let i = 0; i < kids.length; i += 1) visit(kids[i], i, node);
      }

      if (node.tagName !== 'blockquote' || parent == null || index == null) return;

      const label = firstStrongLabel(node);
      const kind = calloutKind(label);
      if (!kind) return;

      const thumb =
        kind === 'sidenote'
          ? /copy to command/i.test(label)
            ? {
                src: '/images/callouts/sidenote-copy-to-command.jpg',
                alt: 'Woodcut of hands pasting a scroll into an old terminal',
              }
            : SIDE_NOTE_THUMBS[sideNoteIndex++ % SIDE_NOTE_THUMBS.length]
          : funFactThumb(label, textOf(node));

      const bodyChildren = node.children ?? [];
      const replacement: HastNode = {
        type: 'element',
        tagName: 'aside',
        properties: {
          className: ['essay-callout', `essay-callout-${kind}`],
        },
        children: [
          {
            type: 'element',
            tagName: 'img',
            properties: {
              className: ['essay-callout-thumb'],
              src: thumb.src,
              alt: thumb.alt,
              width: 72,
              height: 72,
              loading: 'lazy',
              decoding: 'async',
            },
            children: [],
          },
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['essay-callout-body'] },
            children: bodyChildren,
          },
        ],
      };

      parent.children![index] = replacement;
    };

    visit(tree, null, null);
  };
}
