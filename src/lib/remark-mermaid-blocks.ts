type MdastNode = {
  type: string;
  lang?: string | null;
  value?: string;
  children?: MdastNode[];
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Turns ```mermaid fences into raw HTML <pre class="mermaid"> before Shiki runs,
 * so they stay diagram sources instead of highlighted code blocks.
 */
export function remarkMermaidBlocks() {
  return (tree: MdastNode) => {
    const visit = (node: MdastNode, index: number | null, parent: MdastNode | null) => {
      if (node.children) {
        const kids = [...node.children];
        for (let i = 0; i < kids.length; i += 1) visit(kids[i], i, node);
      }

      if (node.type !== 'code' || node.lang !== 'mermaid' || parent == null || index == null) {
        return;
      }

      parent.children![index] = {
        type: 'html',
        value: `<pre class="mermaid">${escapeHtml(node.value ?? '')}</pre>`,
      };
    };

    visit(tree, null, null);
  };
}
