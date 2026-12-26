import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { rehypeTutorialCallouts } from './src/lib/rehype-tutorial-callouts.ts';

export default defineConfig({
  site: 'https://syntaxlost.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    rehypePlugins: [rehypeTutorialCallouts],
  },
});
