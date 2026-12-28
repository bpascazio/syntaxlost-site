import fs from 'node:fs';
import path from 'node:path';
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const postSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  draft: z.boolean().optional(),
});

const tutorialSchema = postSchema.extend({
  order: z.number(),
  comingSoon: z.boolean().optional(),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: postSchema,
});

const tutorialDir = './src/content/tutorials';

function directoryHasMarkdown(dir: string): boolean {
  if (!fs.existsSync(dir)) return false;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && directoryHasMarkdown(full)) return true;
    if (entry.isFile() && entry.name.endsWith('.md')) return true;
  }
  return false;
}

/** Folder name is for the repo. The public id stays the filename, so URLs do not gain a tier. */
function tutorialId(entry: string): string {
  const file = entry.split('/').pop() ?? entry;
  return file.replace(/\.md$/i, '').replace(/^\d+-/, '');
}

const tutorials = directoryHasMarkdown(tutorialDir)
  ? defineCollection({
      loader: glob({
        pattern: '**/*.md',
        base: tutorialDir,
        generateId: ({ entry }) => tutorialId(entry),
      }),
      schema: tutorialSchema,
    })
  : undefined;

export const collections = tutorials ? { articles, tutorials } : { articles };
