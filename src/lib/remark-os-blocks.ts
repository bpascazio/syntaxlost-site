type MdastNode = {
  type: string;
  value?: string;
  children?: MdastNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
};

const OS_IDS = ['mac', 'windows', 'linux'] as const;
type OsId = (typeof OS_IDS)[number];

const LABELS: Record<OsId, string> = {
  mac: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
};

const OPEN = /^:::os\{([^}]+)\}$/;
const CLOSE = /^:::$/;

function systemsFrom(spec: string): OsId[] {
  const tokens = spec
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .map((token) => (token === 'macos' ? 'mac' : token));
  return OS_IDS.filter((id) => tokens.includes(id));
}

function lineText(children: MdastNode[]): string | null {
  if (!children.length || children.some((child) => child.type !== 'text')) return null;
  return children.map((child) => child.value ?? '').join('').trim();
}

function paragraphLines(paragraph: MdastNode): MdastNode[][] {
  const lines: MdastNode[][] = [[]];
  for (const child of paragraph.children ?? []) {
    if (child.type === 'text' && child.value?.includes('\n')) {
      const parts = child.value.split('\n');
      parts.forEach((part, index) => {
        if (index > 0) lines.push([]);
        if (part) lines[lines.length - 1].push({ type: 'text', value: part });
      });
    } else {
      lines[lines.length - 1].push(child);
    }
  }
  return lines.filter((line) => line.length);
}

function paragraphHasFence(paragraph: MdastNode): boolean {
  if (paragraph.type !== 'paragraph') return false;
  return paragraphLines(paragraph).some((line) => {
    const text = lineText(line);
    return Boolean(text && (OPEN.test(text) || CLOSE.test(text)));
  });
}

function toOsBlock(systems: OsId[], children: MdastNode[]): MdastNode {
  const label = systems.map((id) => LABELS[id]).join(' · ') || 'OS';
  return {
    type: 'osBlock',
    data: {
      hName: 'div',
      hProperties: {
        className: ['os-block'],
        'data-os': systems.join(' '),
      },
    },
    children: [
      {
        type: 'osLabel',
        data: {
          hName: 'p',
          hProperties: { className: ['os-label'] },
        },
        children: [{ type: 'text', value: label }],
      },
      ...children,
    ],
  };
}

function pushBlock(next: MdastNode[], block: MdastNode) {
  const last = next[next.length - 1];
  if (last?.type === 'osGroup') {
    last.children?.push(block);
    return;
  }
  if (last?.type === 'osBlock') {
    next[next.length - 1] = {
      type: 'osGroup',
      data: {
        hName: 'div',
        hProperties: { className: ['os-group'] },
      },
      children: [last, block],
    };
    return;
  }
  next.push(block);
}

function transform(parent: MdastNode) {
  if (!parent.children) return;
  const expanded: MdastNode[] = [];
  for (const child of parent.children) {
    if (child.type === 'paragraph' && paragraphHasFence(child)) {
      for (const line of paragraphLines(child)) {
        const text = lineText(line);
        if (text && (OPEN.test(text) || CLOSE.test(text))) {
          expanded.push({ type: 'paragraph', children: [{ type: 'text', value: text }] });
        } else {
          expanded.push({ type: 'paragraph', children: line });
        }
      }
      continue;
    }
    expanded.push(child);
  }

  const next: MdastNode[] = [];
  let i = 0;
  while (i < expanded.length) {
    const child = expanded[i];
    const open = child.type === 'paragraph' ? lineText(child.children ?? [])?.match(OPEN) : null;
    if (open) {
      const inner: MdastNode[] = [];
      i += 1;
      while (i < expanded.length) {
        const closeText =
          expanded[i].type === 'paragraph' ? lineText(expanded[i].children ?? []) : null;
        if (closeText && CLOSE.test(closeText)) {
          i += 1;
          break;
        }
        inner.push(expanded[i]);
        i += 1;
      }
      for (const node of inner) transform(node);
      pushBlock(next, toOsBlock(systemsFrom(open[1]), inner));
      continue;
    }
    transform(child);
    next.push(child);
    i += 1;
  }
  parent.children = next;
}

/**
 * Turns :::os{windows} / :::os{mac linux} fences into
 * <div class="os-block" data-os="…"> wrappers. Consecutive OS blocks are
 * grouped so Linux can fall back to a mac-only sibling when that group has
 * no linux block.
 *
 * Markdown joins a fence line and the following sentence into one paragraph
 * unless a blank line sits between them, so the parser splits those lines.
 *
 * This is a small fence parser, not remark-directive: the site already uses
 * `[words]{tool:id}`, and remark-directive would treat `{tool:…}` as a
 * directive and break those notes.
 *
 * Authoring:
 * - Prefer :::os{mac linux} when the same commands work on both.
 * - A block labeled only mac is also shown to Linux readers unless that
 *   group also has a linux (or mac linux) block.
 */
export function remarkOsBlocks() {
  return (tree: MdastNode) => {
    transform(tree);
  };
}
