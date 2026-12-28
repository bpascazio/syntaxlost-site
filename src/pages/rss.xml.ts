import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: 'Syntax Lost',
    description:
      'Dispatches from Syntax Lost. Reflective notes from Bob Pascazio on AI, coding, and where the work is going.',
    site: context.site ?? 'https://syntaxlost.com',
    trailingSlash: true,
    customData: '<language>en-us</language>',
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/dispatches/${post.id}/`,
    })),
  });
}
