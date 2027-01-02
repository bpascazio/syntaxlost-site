# Syntax Lost

Personal site for Bob Pascazio, built to ship as a static site at [syntaxlost.com](https://syntaxlost.com).

The voice is AI coding therapy: warm, reflective, and a little playful. Tutorials are the code-along. Articles are where we look up from the keyboard and talk about where AI has taken the work of programming, and where it might be going.

## Run locally

You need Node.js 22.

```bash
npm install
npm run dev
```

Open http://localhost:4321. `npm run dev` copies the tutorial downloads into `public/downloads/` before the server starts.

Production build:

```bash
npm run build
npm run preview
```

The build writes the site to `dist/` and checks that every page, the tutorial chapters, the copy-button script, the RSS feed, and the downloadable code are present.

## Run with Docker

Alternatively, you can run this project using Docker:

```bash
docker compose up
```

Or build and run the Docker image directly:

```bash
docker build -t syntaxlost .
docker run -p 4321:4321 syntaxlost
```

Open http://localhost:4321 to view the site.

## Light and dark

The first visit follows the operating system. The Dark / Light control in the header saves a choice in `localStorage` under `syntaxlost-theme`.

## Operating system

The header has a **macOS | Windows | Linux** control next to Tools. The first visit guesses from `navigator.userAgentData` or `userAgent`. A click saves `syntaxlost-os` and sets `<html data-os="mac|windows|linux">` before paint.

OS-specific Markdown uses fences. Content outside a fence shows for everyone.

```markdown
:::os{windows}
Windows steps.
:::

:::os{mac linux}
Shared Mac and Linux steps.
:::
```

Prefer `:::os{mac linux}` when the same commands work on both. A block labeled only `mac` is also shown to Linux readers unless that same run of OS blocks also has a linux block. Without JavaScript, every OS block is shown with a small label.

## Add a dispatch

Create a Markdown file in `src/content/articles/`. The filename is the URL slug. `src/content/articles/steering-wheel.md` becomes `/articles/steering-wheel/`.

```markdown
---
title: The steering wheel
description: One or two sentences. This is the index blurb, the RSS summary, and the social card.
pubDate: 2026-12-09
draft: false
---

Write the note in Markdown. First person is the house style.
```

- `title`, `description`, and `pubDate` are required.
- Set `draft: true` while you are still writing. Drafts show up in `npm run dev` and are left out of `npm run build`, so they are not published.
- The home page lists the three newest posts. The articles index and the RSS feed list all of them, newest first.
- Posts are flat files in that folder. A file named `notes/idea.md` will not get a route.

## Add a tutorial

The site’s tutorials are ordered by craft tier in `src/data/tutorials.ts`. Lessons are Markdown under `src/content/tutorials/`, grouped into `apprentice/`, `journeyman/`, `craftsman/`, and `master/`. The public URL is the filename, so `src/content/tutorials/apprentice/download-a-model.md` is still `/tutorials/download-a-model/`.

```markdown
---
title: A tiny shell, badly
description: Twenty minutes of typing, and a better feel for what a shell is doing.
pubDate: 2026-12-09
order: 5
comingSoon: false
---

The lesson goes here. Fence code blocks if you need them.
```

- `order` sets the sequence number on the index and homepage.
- Set `comingSoon: true` for a lightweight placeholder page.
- Do not use the slug `coding-agent`. That URL belongs to Tutorial 5, the long Python tutorial.

### The coding-agent tutorial (Tutorial 5)

“Build Your Own Coding Agent in Python” is not a Markdown file. The chapter text, sidebar, code blocks, and copy buttons live in `vendor/coding-agent-tutorial/index.html`. The site wraps that document in the shared header, footer, and theme, and adds download links. All ten chapters and the three appendices are kept.

Reader-facing files are copied from `vendor/coding-agent-tutorial/` into `public/downloads/coding-agent/` on every dev and build, and zipped as `coding-agent-tutorial.zip`. That folder is gitignored because it is generated.

To change the lesson:

1. Edit the chapter sources in `vendor/coding-agent-tutorial/chapters/` (and `agent.py`, which matches chapter 8).
2. Regenerate the HTML from that folder, using its own generator:

   ```bash
   cd vendor/coding-agent-tutorial
   python3 -m venv .venv
   .venv/bin/pip install openai
   .venv/bin/python tools/build_html.py
   ```

3. If you changed the tutorial’s `<style>` block, regenerate the scoped stylesheet from the site root:

   ```bash
   python3 scripts/build_tutorial_css.py
   ```

4. Run `npm run build`. Downloads, including the zip, refresh from the vendor folder.

The page template is `src/pages/tutorials/coding-agent.astro`. Download links are added in `src/lib/tutorial.ts`. The ordered series, homepage preview, and Tutorial 5 chapter list come from `src/data/tutorials.ts`.

## Project map

| Path | What it is |
| --- | --- |
| `src/pages/` | Routes: home, articles, tutorials, about, RSS, 404 |
| `src/content/articles/` | Articles (essays) |
| `src/content/tutorials/` | Future Markdown tutorials |
| `src/layouts/Base.astro` | Head, theme boot, header, footer |
| `src/styles/global.css` | Site theme, light and dark |
| `vendor/coding-agent-tutorial/` | Source of the Python tutorial |
| `public/` | Favicon, social image, and generated downloads |

## Deploy on Vercel

The site is static. No environment variables and no server.

1. Push this repository.
2. In Vercel, import the project. Framework preset: **Astro**. Build command: `npm run build`. Output directory: `dist`. Node.js version: **22** (also pinned in `package.json` and `.node-version`).
3. Deploy. Vercel will run `prebuild`, which assembles the tutorial downloads, then the Astro build.

A Vercel CLI deploy from this folder is `npx vercel`, after `npm install`. Production is `npx vercel --prod`.

## Point syntaxlost.com at it

The domain is registered. To attach it:

1. In the Vercel project, open **Settings → Domains** and add `syntaxlost.com` and `www.syntaxlost.com`.
2. At the registrar, use the records Vercel shows. They are usually:

   - `A` record for `@` → `76.76.21.21`
   - `CNAME` record for `www` → `cname.vercel-dns.com`

   Or set the nameservers to the pair Vercel displays (often `ns1.vercel-dns.com` and `ns2.vercel-dns.com`). Prefer the values on the screen if they differ from these.
3. Vercel requests a certificate once DNS resolves. HTTPS is automatic.
4. In the domain settings, redirect `www` to the apex (or the other way around) so there is one canonical host. The site’s canonical URLs use `https://syntaxlost.com`.

## Feeds and metadata

- RSS: `https://syntaxlost.com/rss.xml`
- Sitemap: `https://syntaxlost.com/sitemap-index.xml`
- Each page has a title, description, canonical URL, and Open Graph / Twitter card pointing at `/og.png`.
- Favicon: `public/favicon.svg`, plus a 32px PNG and an Apple touch icon.
