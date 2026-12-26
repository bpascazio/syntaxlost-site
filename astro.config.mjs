import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { rehypeTutorialCallouts } from './src/lib/rehype-tutorial-callouts.ts';
import { remarkMermaidBlocks } from './src/lib/remark-mermaid-blocks.ts';

export default defineConfig({
  site: 'https://syntaxlost.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    remarkPlugins: [remarkMermaidBlocks],
    rehypePlugins: [rehypeTutorialCallouts],
  },
});
