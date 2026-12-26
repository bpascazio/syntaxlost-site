import fs from 'node:fs';
import path from 'node:path';

const VENDOR = path.join(process.cwd(), 'vendor/coding-agent-tutorial');
const BASE = '/downloads/coding-agent';

const SECTION_IDS = [
  'intro',
  'ch1',
  'ch2',
  'ch3',
  'ch4',
  'ch5',
  'ch6',
  'ch7',
  'ch8',
  'ch9',
  'ch10',
  'appendix-a',
  'appendix-b',
  'appendix-c',
];

function list(rel: string): string[] {
  return fs
    .readdirSync(path.join(VENDOR, rel))
    .filter((name) => !name.startsWith('.'))
    .sort()
    .map((name) => `${rel}/${name}`);
}

function mustReplace(html: string, from: string, to: string): string {
  const count = html.split(from).length - 1;
  if (count !== 1) {
    throw new Error(`Expected 1 match, found ${count}, for: ${from.slice(0, 90)}`);
  }
  return html.replace(from, to);
}

function fileLink(rel: string): string {
  return `<li><a href="${BASE}/${rel}" download><code>${rel}</code></a></li>`;
}

function downloads(): string {
  const files = [
    ...list('chapters'),
    ...list('extras'),
    'test_agent_offline.py',
    ...list('tests'),
    'index.html',
  ];
  return `<div class="downloads" id="downloads">
<p>Take the code with you. The chapters still ask you to type it — these files are for checking your work, catching up, or reading offline. <code>agent.py</code> is the finished program. The zip is the whole tutorial folder.</p>
<div class="download-links">
<a class="primary" href="${BASE}/coding-agent-tutorial.zip" download>Download everything (.zip)</a>
<a href="${BASE}/agent.py" download>agent.py</a>
<a href="${BASE}/requirements.txt" download>requirements.txt</a>
</div>
<details class="filelist">
<summary>Every chapter file, extra, and test</summary>
<ul class="file-columns">
${files.map(fileLink).join('\n')}
</ul>
</details>
</div>`;
}

function linkAppendix(html: string): string {
  const rows: Array<[string, string]> = [
    [
      '<tr><td><code>index.html</code></td>',
      `<tr><td><a href="${BASE}/index.html" download><code>index.html</code></a></td>`,
    ],
    [
      '<tr><td><code>agent.py</code></td>',
      `<tr><td><a href="${BASE}/agent.py" download><code>agent.py</code></a></td>`,
    ],
    [
      '<tr><td><code>requirements.txt</code></td>',
      `<tr><td><a href="${BASE}/requirements.txt" download><code>requirements.txt</code></a></td>`,
    ],
    [
      '<code>chapters/ch01_first_call.py</code> &hellip; <code>ch08_polish.py</code>',
      `<a href="${BASE}/chapters/ch01_first_call.py" download><code>chapters/ch01_first_call.py</code></a> &hellip; <a href="${BASE}/chapters/ch08_polish.py" download><code>ch08_polish.py</code></a>`,
    ],
    ['<td><code>extras/</code></td>', '<td><a href="#downloads"><code>extras/</code></a></td>'],
    [
      '<tr><td><code>test_agent_offline.py</code></td>',
      `<tr><td><a href="${BASE}/test_agent_offline.py" download><code>test_agent_offline.py</code></a></td>`,
    ],
    ['<td><code>tests/</code></td>', '<td><a href="#downloads"><code>tests/</code></a></td>'],
  ];
  let next = html;
  for (const [from, to] of rows) next = mustReplace(next, from, to);
  return mustReplace(
    next,
    'If you downloaded the tutorial folder, you have:',
    `If you downloaded the <a href="${BASE}/coding-agent-tutorial.zip" download>tutorial folder</a>, you have:`,
  );
}

export function tutorialFragment(): string {
  const raw = fs.readFileSync(path.join(VENDOR, 'index.html'), 'utf8');
  const start = raw.indexOf('<details class="toc-mobile">');
  const end = raw.indexOf('<script>');
  if (start < 0 || end < 0) throw new Error('Tutorial HTML markers were not found.');

  let html = raw.slice(start, end).trim();
  html = mustReplace(html, '<main>', '<main id="content">');
  html = mustReplace(
    html,
    '<p class="brand">Build Your Own Coding Agent<small>in Python</small></p>',
    '<p class="brand">Build Your Own Coding Agent<small>Journeyman · Tutorial 1 · in Python</small></p>',
  );
  html = mustReplace(html, '</header>', `${downloads()}\n</header>`);
  html = linkAppendix(html);

  for (const id of SECTION_IDS) {
    if (!html.includes(`id="${id}"`)) throw new Error(`Tutorial section #${id} is missing.`);
  }
  const copies = html.match(/class="copy"/g)?.length ?? 0;
  if (copies < 85) throw new Error(`Expected at least 85 copy buttons, found ${copies}.`);
  return html;
}
