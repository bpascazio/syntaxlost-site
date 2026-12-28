import fs from 'node:fs';
import path from 'node:path';
import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'articles'>;
export type TutorialDoc = CollectionEntry<'tutorials'>;

function visible<T extends { id: string; data: { draft?: boolean; pubDate: Date } }>(entries: T[]): T[] {
  const published = import.meta.env.PROD ? entries.filter((entry) => entry.data.draft !== true) : entries;
  return published.sort((a, b) => {
    const byDate = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
    if (byDate !== 0) return byDate;
    // Same calendar day: stable alphabetical id so newer same-day posts can list first by slug.
    return a.id.localeCompare(b.id);
  });
}

export async function getPosts(): Promise<Post[]> {
  return visible(await getCollection('articles'));
}

function directoryHasMarkdown(dir: string): boolean {
  if (!fs.existsSync(dir)) return false;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && directoryHasMarkdown(full)) return true;
    if (entry.isFile() && entry.name.endsWith('.md')) return true;
  }
  return false;
}

export async function getTutorialDocs(): Promise<TutorialDoc[]> {
  const dir = path.join(process.cwd(), 'src/content/tutorials');
  if (!directoryHasMarkdown(dir)) return [];
  const entries = await getCollection('tutorials');
  const published = import.meta.env.PROD
    ? entries.filter((entry) => entry.data.draft !== true)
    : entries;
  return published.sort((a, b) => {
    const orderDiff = (a.data.order ?? 0) - (b.data.order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
  });
}
