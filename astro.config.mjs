import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { rehypeTutorialCallouts } from './src/lib/rehype-tutorial-callouts.ts';
import { remarkMermaidBlocks } from './src/lib/remark-mermaid-blocks.ts';
import { remarkOsBlocks } from './src/lib/remark-os-blocks.ts';
import { remarkToolNotes } from './src/lib/remark-tool-notes.ts';
import { shikiFileBlocks } from './src/lib/shiki-file-blocks.ts';

export default defineConfig({
  site: 'https://syntaxlost.com',
  trailingSlash: 'always',
  redirects: {
    '/articles/agent-assisted-coding-in-2026/': '/articles/agent-assisted-development-in-2027/',
    '/articles/agent-assisted-coding-in-2027/': '/articles/agent-assisted-development-in-2027/',
  },
  integrations: [sitemap()],
  markdown: {
    remarkPlugins: [remarkOsBlocks, remarkToolNotes, remarkMermaidBlocks],
    rehypePlugins: [rehypeTutorialCallouts],
    shikiConfig: {
      transformers: [shikiFileBlocks()],
    },
  },
});
