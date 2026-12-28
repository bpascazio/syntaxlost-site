import { toolNote } from '../data/tools';

type MdastNode = {
  type: string;
  value?: string;
  children?: MdastNode[];
};

const marker = /\[([^\]]+)\]\{tool:([a-z0-9-]+)\}/g;

const icon =
  '<svg class="tool-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
  '<path d="M9.2 1.4l1.2 1.1-2.4 2.5 1.1 1.1 2.5-2.4 1.1 1.2-3.6 3.5-2.3-2.3 2.4-3.7z" fill="currentColor"/>' +
  '<path d="M6.2 7.8L2.4 13.2l1.3 1.1 4.2-5.2-1.7-1.3z" fill="currentColor"/>' +
  '<path d="M2.2 14.2h3.2" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>' +
  '</svg>';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function noteHtml(label: string, id: string): string {
  return (
    `<button type="button" class="tool-note" data-tool="${escapeHtml(id)}">` +
    `<span class="tool-note-label">${escapeHtml(label)}</span>${icon}</button>`
  );
}

/**
 * Turns `[Apache 2.0]{tool:apache}` into a tool note.
 * Unknown ids are left as the words alone.
 */
export function remarkToolNotes() {
  return (tree: MdastNode) => {
    const visit = (node: MdastNode) => {
      if (!node.children) return;
      const next: MdastNode[] = [];
      for (const child of node.children) {
        if (child.type === 'text' && child.value && child.value.includes('{tool:')) {
          const value = child.value;
          marker.lastIndex = 0;
          let cursor = 0;
          let match: RegExpExecArray | null;
          let replaced = false;
          while ((match = marker.exec(value))) {
            replaced = true;
            if (match.index > cursor) {
              next.push({ type: 'text', value: value.slice(cursor, match.index) });
            }
            const label = match[1];
            const id = match[2];
            if (toolNote(id)) {
              next.push({ type: 'html', value: noteHtml(label, id) });
            } else {
              next.push({ type: 'text', value: label });
            }
            cursor = match.index + match[0].length;
          }
          if (!replaced) {
            next.push(child);
          } else if (cursor < value.length) {
            next.push({ type: 'text', value: value.slice(cursor) });
          }
        } else {
          visit(child);
          next.push(child);
        }
      }
      node.children = next;
    };
    visit(tree);
  };
}
