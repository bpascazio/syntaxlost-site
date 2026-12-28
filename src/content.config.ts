import fs from 'node:fs';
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
const hasTutorialMarkdown =
  fs.existsSync(tutorialDir) && fs.readdirSync(tutorialDir).some((name) => name.endsWith('.md'));

const tutorials = hasTutorialMarkdown
  ? defineCollection({
      loader: glob({ pattern: '**/*.md', base: tutorialDir }),
      schema: tutorialSchema,
    })
  : undefined;

export const collections = hasTutorialMarkdown && tutorials ? { articles, tutorials } : { articles };
