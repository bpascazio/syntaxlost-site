type PreNode = {
  properties: Record<string, unknown>;
};

type TransformerContext = {
  options: { meta?: { __raw?: string } };
};

const fileMeta = /(?:^|\s)file=(\S+)/;
const appendMeta = /(?:^|\s)append(?=\s|$)/;

/**
 * Turns ```python file=chat_server.py``` into `data-file` on the <pre>, so the
 * copy script can label the block and offer "Copy as command". Add `append`
 * to a fence when it continues the file started by an earlier block.
 */
export function shikiFileBlocks() {
  return {
    name: 'syntaxlost:file-blocks',
    pre(this: TransformerContext, node: PreNode) {
      const meta = this.options.meta?.__raw ?? '';
      const file = meta.match(fileMeta)?.[1];
      if (!file) return;
      node.properties.dataFile = file;
      if (appendMeta.test(meta)) node.properties.dataAppend = '';
    },
  };
}
