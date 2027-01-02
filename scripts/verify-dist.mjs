import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const failures = [];

function fail(message) {
  failures.push(message);
}

function read(rel) {
  const file = path.join(dist, rel);
  if (!fs.existsSync(file)) {
    fail(`missing ${rel}`);
    return '';
  }
  return fs.readFileSync(file, 'utf8');
}

function decode(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&hellip;/g, '…')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&middot;/g, '·')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/\s+/g, ' ')
    .replace(/ ([,.;:!?])/g, '$1')
    .trim();
}

/** First matching element text for tag.optionalClass; empty string if missing. */
function elementText(html, tag, className) {
  const classPart = className
    ? `[^>]*class="[^"]*\\b${className}\\b[^"]*"`
    : '';
  const re = new RegExp(`<${tag}\\b${classPart}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const match = html.match(re);
  return match ? decode(match[1]) : '';
}

function assertNonEmpty(label, text, min = 12) {
  if (!text || text.length < min) fail(`${label} missing or empty`);
}

function hasClass(html, className) {
  return new RegExp(`class="[^"]*\\b${className}\\b[^"]*"`).test(html);
}

const pages = [
  'index.html',
  'articles/index.html',
  'articles/why-syntax-lost/index.html',
  'articles/anything-goes-in-ai/index.html',
  'tutorials/index.html',
  'tutorials/download-a-model/index.html',
  'tutorials/python-api/index.html',
  'tutorials/llama-server/index.html',
  'tutorials/chat-with-memory/index.html',
  'tutorials/build-a-chatgpt-style-assistant/index.html',
  'tutorials/give-it-tools/index.html',
  'tutorials/build-an-mcp-server/index.html',
  'tutorials/plug-into-external-mcp-servers/index.html',
  'tutorials/coding-agent/index.html',
  'tutorials/coding-agent-chat-loop/index.html',
  'tutorials/coding-agent-write-file/index.html',
  'tutorials/coding-agent-loop/index.html',
  'tutorials/coding-agent-read-and-list/index.html',
  'tutorials/coding-agent-run-python/index.html',
  'tutorials/coding-agent-safety/index.html',
  'tutorials/coding-agent-polish/index.html',
  'tutorials/coding-agent-projects/index.html',
  'tutorials/openrouter/index.html',
  'tutorials/search-a-codebase-by-meaning/index.html',
  'tutorials/build-an-ai-code-reviewer/index.html',
  'tutorials/teach-a-model-a-book/index.html',
  'tutorials/evolve-your-agent-into-pi/index.html',
  'tutorials/build-a-chatgpt-style-web-app/index.html',
  'tutorials/give-your-web-chat-tools/index.html',
  'tutorials/improve-your-web-chat/index.html',
  'tutorials/give-your-web-chat-a-second-brain/index.html',
  'tutorials/ai-news-radar-with-horizon/index.html',
  'tutorials/test-prompts-with-promptfoo/index.html',
  'first-principles/index.html',
  'about/index.html',
  '404.html',
  'rss.xml',
];

for (const page of pages) read(page);

for (const asset of [
  'favicon.svg',
  'favicon-32.png',
  'apple-touch-icon.png',
  'og.png',
  'robots.txt',
  'downloads/coding-agent/agent.py',
  'downloads/coding-agent/requirements.txt',
  'downloads/coding-agent/coding-agent-tutorial.zip',
  'scripts/essay-copy.js',
]) {
  const file = path.join(dist, asset);
  if (!fs.existsSync(file)) fail(`missing ${asset}`);
}

for (let n = 1; n <= 8; n += 1) {
  const name = `ch0${n}_`;
  const dir = path.join(dist, 'downloads/coding-agent/chapters');
  const found = fs.existsSync(dir) && fs.readdirSync(dir).some((file) => file.startsWith(name));
  if (!found) fail(`missing chapter file ${name}`);
}

const home = read('index.html');
const articles = read('articles/index.html');
const post = read('articles/why-syntax-lost/index.html');
const tutorials = read('tutorials/index.html');
const principles = read('first-principles/index.html');
const about = read('about/index.html');
const tutorial = read('tutorials/coding-agent/index.html');
const feed = read('rss.xml');

for (const [name, html] of [
  ['home', home],
  ['articles', articles],
  ['post', post],
  ['tutorials', tutorials],
  ['first-principles', principles],
  ['about', about],
  ['tutorial', tutorial],
]) {
  for (const href of [
    'href="/"',
    'href="/articles/"',
    'href="/tutorials/"',
    'href="/first-principles/"',
    'href="/about/"',
  ]) {
    if (!html.includes(href)) fail(`${name} missing link ${href}`);
  }
  if (!html.includes('property="og:title"') || !html.includes('og.png')) fail(`${name} missing Open Graph tags`);
  if (!html.includes('syntaxlost-theme')) fail(`${name} missing theme script`);
  if (!html.includes('syntaxlost-os')) fail(`${name} missing OS script`);
  if (!html.includes('os-toggle')) fail(`${name} missing OS toggle`);
}

/* —— Home: structure + titles/links; not exact marketing sentences —— */
assertNonEmpty('home tagline', elementText(home, 'p', 'tagline'));
assertNonEmpty('home lede', elementText(home, 'p', 'lede'));
if (!home.includes('<title>Syntax Lost (SyntaxLost) | A little AI coding therapy.</title>')) {
  fail('home missing SyntaxLost title');
}
if (!home.includes('property="og:site_name"') || !home.includes('content="Syntax Lost"')) {
  fail('home missing og:site_name');
}
if (!home.includes('"alternateName"') || !home.includes('SyntaxLost') || !home.includes('syntaxlost.com')) {
  fail('home missing WebSite JSON-LD alternateName');
}
if (!home.includes('rel="canonical"') || !home.includes('https://syntaxlost.com/')) {
  fail('home missing canonical URL');
}
if (!home.includes('syntaxlost.com')) fail('home footer missing syntaxlost.com');
if (!home.includes('home-printing-press-woodcut.jpg')) fail('home missing printing press woodcut');
if (!fs.existsSync(path.join(dist, 'images/home-printing-press-woodcut.jpg'))) {
  fail('missing home-printing-press-woodcut.jpg');
}
if (!hasClass(home, 'hero-woodcut')) fail('home missing hero-woodcut layout');
if (!home.includes('Apprentice')) fail('home missing Apprentice tier');
if (!home.includes('Journeyman')) fail('home missing Journeyman tier');
if (!home.includes('Craftsman')) fail('home missing Craftsman tier');
if (!home.includes('Industrial Revolution')) fail('home missing Industrial Revolution tier');
if (!home.includes('Set up Python and look inside a model')) fail('home missing Apprentice Tutorial 1');
if (!home.includes('/tutorials/download-a-model/')) fail('home missing Apprentice Tutorial 1 link');
if (!home.includes('Put your model behind an API')) fail('home missing Apprentice Tutorial 2');
if (!home.includes('/tutorials/python-api/')) fail('home missing Apprentice Tutorial 2 link');
if (!home.includes('Make it fast with llama-server')) fail('home missing Apprentice Tutorial 3');
if (!home.includes('Build a chatbot that remembers')) fail('home missing Apprentice Tutorial 4');
if (!home.includes('Build a ChatGPT-style assistant')) fail('home missing Journeyman Tutorial 1');
if (!home.includes('/tutorials/build-a-chatgpt-style-assistant/')) fail('home missing Journeyman Tutorial 1 link');
if (!home.includes('Give the assistant some tools')) fail('home missing Journeyman Tutorial 2');
if (!home.includes('/tutorials/give-it-tools/')) fail('home missing Journeyman Tutorial 2 link');
if (!home.includes('Build your own MCP server')) fail('home missing Journeyman Tutorial 3');
if (!home.includes('/tutorials/build-an-mcp-server/')) fail('home missing Journeyman Tutorial 3 link');
if (!home.includes('Plug into external MCP servers')) fail('home missing Journeyman Tutorial 4');
if (!home.includes('/tutorials/plug-into-external-mcp-servers/')) fail('home missing Journeyman Tutorial 4 link');
if (!home.includes('Connect to a cloud model gateway')) fail('home missing Journeyman Tutorial 5');
if (!home.includes('/tutorials/openrouter/')) fail('home missing Journeyman Tutorial 5 link');
if (!home.includes('Build a coding agent in Python: set up and make the first call')) fail('home missing Craftsman Tutorial 1');
if (!home.includes('/tutorials/coding-agent/')) fail('home missing Craftsman Tutorial 1 link');
if (!home.includes('Test your prompts and LLM apps with promptfoo')) fail('home missing Craftsman Tutorial 2');
if (!home.includes('/tutorials/test-prompts-with-promptfoo/')) fail('home missing Craftsman Tutorial 2 link');
if (!home.includes('Search a codebase by meaning')) fail('home missing Craftsman Tutorial 3');
if (!home.includes('/tutorials/search-a-codebase-by-meaning/')) fail('home missing Craftsman Tutorial 3 link');
if (!home.includes('How to build an AI code reviewer')) fail('home missing Master code reviewer');
if (!home.includes('/tutorials/build-an-ai-code-reviewer/')) fail('home missing Master code reviewer link');
if (!home.includes('Teach a model a book: fine-tune Qwen on Paradise Lost')) fail('home missing Master teach-a-book');
if (!home.includes('/tutorials/teach-a-model-a-book/')) fail('home missing Master teach-a-book link');
if (!home.includes('Evolve your coding agent into Pi on OpenRouter')) fail('home missing Master Pi tutorial');
if (!home.includes('/tutorials/evolve-your-agent-into-pi/')) fail('home missing Master Pi tutorial link');
if (!home.includes('Build a ChatGPT-style web app')) fail('home missing Master web chat tutorial');
if (!home.includes('/tutorials/build-a-chatgpt-style-web-app/')) fail('home missing Master web chat tutorial link');
if (!home.includes('Give your web chat tools via MCP')) fail('home missing Master web chat tools tutorial');
if (!home.includes('/tutorials/give-your-web-chat-tools/')) fail('home missing Master web chat tools tutorial link');
if (!home.includes('Build an AI news radar: LLM-as-judge with Horizon')) fail('home missing Master Horizon tutorial');
if (!home.includes('/tutorials/ai-news-radar-with-horizon/')) fail('home missing Master Horizon tutorial link');
if (!home.includes('Structured outputs and guaranteed JSON')) fail('home missing Master structured JSON');
if (home.includes('Reasoning models and thinking time')) fail('home still lists Craftsman reasoning');
if (home.includes('Managing context and prompt caching')) fail('home still lists Craftsman context');
if (home.includes('Smarter code editing and navigation')) fail('home still lists Craftsman smarter editing');
if (!home.includes('Tracing agents and real-world coding tests')) fail('home missing Master tracing');
if (!home.includes('Sandboxing agents safely')) fail('home missing Industrial Revolution Tutorial 1');
if (!home.includes('Running teams of coding agents')) fail('home missing Industrial Revolution Tutorial 2');
if (home.includes('craft-preview-empty')) {
  fail('home still has Industrial Revolution empty-bench placeholder');
}
if (home.includes('/tutorials/structured-outputs-and-guaranteed-json/')) {
  fail('home should not link coming-soon Craftsman Tutorial 4');
}
if (home.includes('/tutorials/sandboxing-agents-safely/')) {
  fail('home should not link coming-soon Industrial Revolution Tutorial 1');
}
if (!home.includes('Agent-Assisted Development in 2027')) fail('home missing agent-coding-2027 post');
if (!home.includes('/articles/agent-assisted-development-in-2027/')) fail('home missing agent-coding-2027 post link');
if (!home.includes('The First Real Killer App Is Code')) fail('home missing killer app post');
if (!home.includes('/articles/the-killer-app-is-code/')) fail('home missing killer app post link');
if (!home.includes('Your Mac Is Not a GPU Server')) fail('home missing Mac GPU server post');
if (!home.includes('/articles/your-mac-is-not-a-gpu-server/')) fail('home missing Mac GPU server post link');
if (!home.includes('>Thesis</a>')) fail('home missing Thesis hero button');
if (!home.includes('href="/about/"')) fail('home missing About hero/footer link');
if (!home.includes('First Principles')) fail('home first principles teaser missing');
if (!/rel="preload"[^>]*as="font"/.test(home) && !/as="font"[^>]*rel="preload"/.test(home)) {
  fail('home missing font preload links');
}
if (!home.includes('type="font/woff2"')) fail('home font preload missing woff2 type');

/* —— First Principles: structure + candle asset; explanation text flexible —— */
assertNonEmpty('first principles page-head', elementText(principles, 'header', 'page-head'));
assertNonEmpty('first principles lede', elementText(principles, 'p', 'lede'));
assertNonEmpty('first principles explanation', elementText(principles, 'div', 'principles-explain'), 40);
if (!principles.includes('first-principles-candle.jpg')) fail('first principles missing candle image');
if (!principles.includes('principles-candle')) fail('first principles missing candle layout');
if (!principles.includes('alt="Woodcut of a lit candle"')) fail('first principles missing candle alt');
if (!fs.existsSync(path.join(dist, 'images/first-principles-candle.jpg'))) {
  fail('missing first-principles-candle.jpg');
}
if (!principles.includes('Context window')) fail('first principles missing Context window');
if (!principles.includes('A model connected to tools')) fail('first principles missing Agent definition');
if (!principles.includes('Read more')) fail('first principles missing Model expand cue');
if (!principles.includes('principle-dialog-model')) fail('first principles missing Model dialog');
if (!principles.includes('Physically, a model is two things')) fail('first principles missing Model deep dive');
if (!principles.includes('The model has no memory')) fail('first principles missing Model deep-dive bullets');
if (!principles.includes('principle-dialog-transformer')) {
  fail('first principles missing Transformer dialog');
}
if (!principles.includes('looks at the whole input at once')) {
  fail('first principles missing Transformer deep dive');
}
if (!principles.includes('principle-dialog-weights')) fail('first principles missing Weights dialog');
if (!principles.includes('Most of the work a model does is matrix multiplication')) {
  fail('first principles missing Weights deep dive');
}
if (!principles.includes('Open source is a looser name')) {
  fail('first principles missing open vs closed weights');
}
if (!principles.includes('prompt injection')) fail('first principles missing prompt injection on Tool use');
if (!principles.includes('context hygiene')) fail('first principles missing context hygiene on Agent');
if (!principles.includes('Cloud agent')) fail('first principles missing Cloud agent on Agent');
if (!principles.includes('Give the coding agent skills')) fail('first principles missing skill on Agent harness');
if (!principles.includes('principle-dialog-mcp')) fail('first principles missing MCP dialog');
if (!principles.includes('Model Context Protocol')) fail('first principles missing MCP deep dive');
if (!principles.includes('principle-dialog-agent')) fail('first principles missing Agent dialog');
if (!principles.includes('Simon Willison')) fail('first principles missing Agent deep dive');
if (!principles.includes('The real test is who decides the next step')) {
  fail('first principles missing Agent deep-dive bullets');
}

if (!post.includes('Paradise Lost')) fail('welcome post missing');

/* —— About: structure, assets, links; essay body text flexible —— */
assertNonEmpty('about page-head', elementText(about, 'header', 'page-head'));
assertNonEmpty('about essay', elementText(about, 'div', 'essay'), 80);
if (!about.includes('id="bio"')) fail('about missing About Bob heading anchor');
if (!about.includes('about-bob-woodcut.jpg')) fail('about missing Bob woodcut');
if (!about.includes('about-portrait')) fail('about missing portrait layout');
if (!about.includes('alt="Woodcut portrait of Bob in a cap')) fail('about missing Bob woodcut alt');
{
  const portraitAt = about.indexOf('about-portrait');
  const essayAt = about.indexOf('class="essay"');
  const aboutBobHeading = about.indexOf('id="bio"');
  if (portraitAt < 0 || essayAt < 0 || portraitAt < essayAt) {
    fail('about portrait should sit inside the essay after the page head');
  }
  if (aboutBobHeading > 0 && portraitAt > aboutBobHeading) {
    fail('about portrait should not sit inside the About Bob section');
  }
}
if (!about.includes('Colophon')) fail('about missing Colophon');
if (!about.includes('/articles/why-syntax-lost/')) fail('about missing welcome note link');
if (!about.includes('/tutorials/')) fail('about missing tutorials link');
if (!about.includes('/articles/')) fail('about missing articles link');
if (about.includes('please personalize')) fail('about still has personalize placeholder');
if (about.includes('Stand-in bio')) fail('about still has stand-in bio');
if (about.includes('[WOODCUT:')) fail('about still has woodcut marker');
if (!fs.existsSync(path.join(dist, 'images/about-bob-woodcut.jpg'))) {
  fail('missing about-bob-woodcut.jpg');
}

{
  const cssFiles = fs
    .readdirSync(path.join(dist, '_astro'))
    .filter((name) => name.endsWith('.css'))
    .map((name) => fs.readFileSync(path.join(dist, '_astro', name), 'utf8'));
  const css = cssFiles.join('\n');
  if (!css.includes('--hero-woodcut-max:26rem') && !css.includes('--hero-woodcut-max: 26rem')) {
    fail('CSS missing --hero-woodcut-max: 26rem');
  }
  if (/grid-template-columns:minmax\(0,1fr\)\s+minmax\(0,40rem\)/.test(css)) {
    fail('home hero still uses 40rem side-by-side grid');
  }
  if (/\.hero-woodcut\{[^}]*max-width:40rem/.test(css)) {
    fail('hero-woodcut still hard-coded to max-width:40rem');
  }
  if (
    css.includes('scrollbar-gutter:stable both-edges') ||
    css.includes('scrollbar-gutter: stable both-edges')
  ) {
    fail('scrollbar-gutter should not reserve a strip on the left');
  }
  if (!css.includes('scrollbar-gutter:stable') && !css.includes('scrollbar-gutter: stable')) {
    fail('CSS missing scrollbar-gutter: stable');
  }
  if (
    !css.includes('@view-transition') ||
    (!css.includes('navigation:auto') && !css.includes('navigation: auto'))
  ) {
    fail('CSS missing @view-transition navigation: auto');
  }
  if (!css.includes('view-transition-name:site-header') && !css.includes('view-transition-name: site-header')) {
    fail('CSS missing site-header view-transition-name');
  }
  if (!css.includes('sl-page-fade-out') || !css.includes('sl-page-fade-in')) {
    fail('CSS missing page fade keyframes');
  }
  if (css.includes('--home-shell-max')) {
    fail('CSS still has separate --home-shell-max (causes header width jumps)');
  }
}

if (!feed.includes('Anything Goes in AI')) fail('RSS missing Anything Goes in AI');
if (!feed.includes('Why Did I Create Syntax Lost?')) fail('RSS missing the welcome post');
if (!feed.includes('Agent-Assisted Development in 2027')) fail('RSS missing agent-coding-2027 post');
if (!feed.includes('AI Is Convergence')) fail('RSS missing AI is convergence post');
if (!feed.includes("When AI Can&apos;t Open the App") && !feed.includes("When AI Can't Open the App")) {
  fail('RSS missing native apps post');
}
if (!feed.includes('The AI Factory Engineer')) fail('RSS missing AI factory engineer post');
if (!feed.includes('Are We All AI Engineers Now?')) fail('RSS missing AI engineers post');
if (!feed.includes('Harness or Runtime?')) fail('RSS missing harness post');
if (!feed.includes('<rss')) fail('RSS is not a feed');

/* —— Articles index: posts present; lede flexible —— */
assertNonEmpty('articles index lede', elementText(articles, 'p', 'lede'));
if (!articles.includes('Your Mac Is Not a GPU Server')) fail('articles index missing Mac GPU server post');
if (!articles.includes('Agent-Assisted Development in 2027')) fail('articles index missing agent-coding-2027 post');
if (!articles.includes('AI Is Convergence')) fail('articles index missing AI is convergence post');
if (!articles.includes("When AI Can&#39;t Open the App")) fail('articles index missing native apps post');
if (!articles.includes('The AI Factory Engineer')) fail('articles index missing AI factory engineer post');
if (!articles.includes('Are We All AI Engineers Now?')) fail('articles index missing AI engineers post');
if (!articles.includes('Harness or Runtime?')) fail('articles index missing harness post');
if (!articles.includes('Anything Goes in AI')) fail('articles index missing Anything Goes in AI');
if (!articles.includes('Why Did I Create Syntax Lost?')) fail('articles index missing welcome post');
{
  const macGpuAt = articles.indexOf('Your Mac Is Not a GPU Server');
  const agentCodingAt = articles.indexOf('Agent-Assisted Development in 2027');
  const convergenceAt = articles.indexOf('AI Is Convergence');
  const nativeAppsAt = articles.indexOf("When AI Can&#39;t Open the App");
  const factoryAt = articles.indexOf('The AI Factory Engineer');
  const engineersAt = articles.indexOf('Are We All AI Engineers Now?');
  const harnessAt = articles.indexOf('Harness or Runtime?');
  if (agentCodingAt < 0) {
    fail('articles index missing Dec 29 agent-coding post for ordering check');
  }
  if (convergenceAt < 0 || nativeAppsAt < 0) {
    fail('articles index missing Dec 28 posts for ordering check');
  }
  if (factoryAt < 0 || engineersAt < 0 || harnessAt < 0) {
    fail('articles index missing same-day Dec 27 posts');
  }
  if (!(macGpuAt >= 0 && macGpuAt < agentCodingAt)) {
    fail('articles index should list the Dec 30 Mac GPU server post before the Dec 29 agent-coding post');
  }
  if (!(agentCodingAt < convergenceAt && convergenceAt < nativeAppsAt && nativeAppsAt < factoryAt)) {
    fail('articles index should list agent-coding, then Dec 28 posts, then Dec 27 posts');
  }
  if (!(factoryAt < engineersAt && engineersAt < harnessAt)) {
    fail('articles index should list factory, then AI engineers, then harness on the same day');
  }
}
const anythingGoes = read('articles/anything-goes-in-ai/index.html');
if (!anythingGoes.includes('anything-goes-in-ai.jpg')) fail('Anything Goes post missing woodcut');
if (!anythingGoes.includes('wat is a sintax eror??')) fail('Anything Goes post missing illustrative typos');
if (!anythingGoes.includes('/tutorials/download-a-model/')) fail('Anything Goes post missing tutorial link');
if (!fs.existsSync(path.join(dist, 'images/anything-goes-in-ai.jpg'))) fail('missing anything-goes-in-ai.jpg');
const aiEngineers = read('articles/are-we-all-ai-engineers-now/index.html');
if (!aiEngineers.includes('toolsmith-woodcut.jpg')) fail('AI engineers post missing toolsmith woodcut');
if (!aiEngineers.includes('Woodcut of a toolsmith at a workbench')) fail('AI engineers post missing woodcut alt');
if (!aiEngineers.includes('WOODCUT_HERE')) {
  /* placeholder must be gone */
} else {
  fail('AI engineers post still has WOODCUT_HERE placeholder');
}
if (!fs.existsSync(path.join(dist, 'images/toolsmith-woodcut.jpg'))) fail('missing toolsmith-woodcut.jpg');
const harnessPost = read('articles/harness-or-runtime/index.html');
if (!harnessPost.includes('harness-draft-horse-woodcut.jpg')) fail('harness post missing draft-horse woodcut');
if (!harnessPost.includes('Woodcut of a draft horse in a leather harness')) {
  fail('harness post missing draft-horse woodcut alt');
}
if (!fs.existsSync(path.join(dist, 'images/harness-draft-horse-woodcut.jpg'))) {
  fail('missing harness-draft-horse-woodcut.jpg');
}
const factoryPost = read('articles/ai-factory-engineer/index.html');
if (!factoryPost.includes('spinning-tops-woodcut.jpg')) fail('factory post missing spinning-tops woodcut');
if (!factoryPost.includes('Woodcut of an old woodshop where craftsmen at treadle lathes')) {
  fail('factory post missing spinning-tops woodcut alt');
}
if (factoryPost.includes('WOODCUT_HERE')) fail('factory post still has WOODCUT_HERE placeholder');
if (!fs.existsSync(path.join(dist, 'images/spinning-tops-woodcut.jpg'))) {
  fail('missing spinning-tops-woodcut.jpg');
}
const convergencePost = read('articles/ai-is-convergence/index.html');
if (!convergencePost.includes('ai-convergence-woodcut.jpg')) fail('convergence post missing convergence woodcut');
if (!convergencePost.includes('Woodcut of several streams flowing through a valley')) {
  fail('convergence post missing convergence woodcut alt');
}
if (!fs.existsSync(path.join(dist, 'images/ai-convergence-woodcut.jpg'))) {
  fail('missing ai-convergence-woodcut.jpg');
}
const nativeAppsPost = read('articles/when-ai-cant-open-the-app/index.html');
if (!nativeAppsPost.includes('ai-native-apps-woodcut.jpg')) fail('native apps post missing woodcut');
if (!nativeAppsPost.includes('Carved wooden smartphones with padlocked screens on a workbench')) {
  fail('native apps post missing woodcut alt');
}
if (!nativeAppsPost.includes('https://www.theverge.com/tech/1025694/apple-siri-ai-third-party-apps')) {
  fail('native apps post missing Verge link');
}
if (!nativeAppsPost.includes('What the numbers actually show')) {
  fail('native apps post missing usage-data section');
}
if (!nativeAppsPost.includes('table-scroll')) fail('native apps post missing scrollable data table');
if (!nativeAppsPost.includes('48B hrs')) fail('native apps post missing GenAI hours figure');
if (!nativeAppsPost.includes('https://sensortower.com/blog/state-of-mobile-2026')) {
  fail('native apps post missing Sensor Tower link');
}
if (!nativeAppsPost.includes('34 different apps a month')) {
  fail('native apps post missing apps-per-month takeaway');
}
if (!nativeAppsPost.includes('3x more likely')) fail('native apps post missing Gartner takeaway');
if (!fs.existsSync(path.join(dist, 'images/ai-native-apps-woodcut.jpg'))) {
  fail('missing ai-native-apps-woodcut.jpg');
}
{
  const robots = read('robots.txt');
  if (!robots.includes('Allow: /')) fail('robots.txt should allow crawling');
  if (!robots.includes('Sitemap: https://syntaxlost.com/sitemap-index.xml')) {
    fail('robots.txt missing sitemap URL');
  }
  const sitemapIndex = read('sitemap-index.xml');
  if (!sitemapIndex.includes('https://syntaxlost.com/sitemap-0.xml')) {
    fail('sitemap-index missing sitemap-0.xml');
  }
  const sitemap = read('sitemap-0.xml');
  if (!sitemap.includes('https://syntaxlost.com/articles/when-ai-cant-open-the-app/')) {
    fail('sitemap missing native apps post');
  }
  if (!sitemap.includes('https://syntaxlost.com/articles/agent-assisted-development-in-2027/')) {
    fail('sitemap missing agent-coding-2027 post');
  }
  if (!sitemap.includes('https://syntaxlost.com/articles/your-mac-is-not-a-gpu-server/')) {
    fail('sitemap missing Mac GPU server post');
  }
  if (!sitemap.includes('https://syntaxlost.com/articles/the-killer-app-is-code/')) {
    fail('sitemap missing killer app post');
  }
}
const agentCodingPost = read('articles/agent-assisted-development-in-2027/index.html');
if (!agentCodingPost.includes('agent-coding-2027-woodcut.jpg')) fail('agent-coding-2027 post missing woodcut');
if (
  !agentCodingPost.includes("craftsman's workbench") &&
  !agentCodingPost.includes('craftsman&#39;s workbench') &&
  !agentCodingPost.includes('craftsman&#x27;s workbench')
) {
  fail('agent-coding-2027 post missing woodcut alt');
}
if (!agentCodingPost.includes('https://arxiv.org/abs/2612.05657')) {
  fail('agent-coding-2027 post missing HarnessTax arXiv link');
}
if (!agentCodingPost.includes('1.88T')) fail('agent-coding-2027 post missing Pi OpenRouter token figure');
if (!agentCodingPost.includes('2.27T')) fail('agent-coding-2027 post missing Hermes OpenRouter token figure');
if (!agentCodingPost.includes('@earendil-works/pi-coding-agent')) {
  fail('agent-coding-2027 post missing Pi npm package');
}
if (!agentCodingPost.includes('anthropic/claude-sonnet-5.6')) {
  fail('agent-coding-2027 post missing Claude Sonnet slug');
}
if (!agentCodingPost.includes('openrouter/deepseek/deepseek-v4.1-flash-1214')) {
  fail('agent-coding-2027 post should recommend DeepSeek as the default Pi model');
}
if (!agentCodingPost.includes('/tutorials/evolve-your-agent-into-pi/')) {
  fail('agent-coding-2027 post missing Pi Master tutorial link');
}
if (!agentCodingPost.includes('/tutorials/openrouter/')) {
  fail('agent-coding-2027 post missing OpenRouter tutorial link');
}
if (!fs.existsSync(path.join(dist, 'images/agent-coding-2027-woodcut.jpg'))) {
  fail('missing agent-coding-2027-woodcut.jpg');
}
if (!agentCodingPost.includes('class="woodcut-small"')) fail('agent-coding-2027 post woodcut should use the small size');
for (const oldSlug of ['agent-assisted-coding-in-2026', 'agent-assisted-coding-in-2027']) {
  if (!read(`articles/${oldSlug}/index.html`).includes('/articles/agent-assisted-development-in-2027/')) {
    fail(`old ${oldSlug} URL should redirect to the agent-assisted development post`);
  }
}
const macGpuPost = read('articles/your-mac-is-not-a-gpu-server/index.html');
for (const href of [
  '/tutorials/python-api/',
  '/tutorials/llama-server/',
  'https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md',
  'https://machinelearning.apple.com/research/exploring-llms-mlx-m5',
  'https://github.com/knotkeep/mac-inference-bench',
]) {
  if (!macGpuPost.includes(href)) fail(`Mac GPU server post missing link ${href}`);
}
if (!macGpuPost.includes('--sleep-idle-seconds 300')) {
  fail('Mac GPU server post missing laptop-friendly llama-server command');
}
if (!macGpuPost.includes('mac-gpu-server-woodcut.jpg')) fail('Mac GPU server post missing woodcut');
if (!macGpuPost.includes('crowded by an oversized steam engine')) fail('Mac GPU server post missing woodcut alt');
if (!macGpuPost.includes('class="woodcut-small"')) fail('Mac GPU server post woodcut should use the small size');
if (!fs.existsSync(path.join(dist, 'images/mac-gpu-server-woodcut.jpg'))) {
  fail('missing mac-gpu-server-woodcut.jpg');
}
const killerAppPost = read('articles/the-killer-app-is-code/index.html');
for (const href of [
  '/tutorials/improve-your-web-chat/',
  '/tutorials/coding-agent/',
  'https://openrouter.ai/state-of-ai/2026',
  'https://www.anthropic.com/research/impact-software-development',
  'https://www.anthropic.com/research/anthropic-economic-index-september-2025-report',
  'https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/',
]) {
  if (!killerAppPost.includes(href)) fail(`killer app post missing link ${href}`);
}
for (const needle of ['4.2%', '86,200', '5,714', '4.5 points']) {
  if (!killerAppPost.includes(needle)) fail(`killer app post missing ${needle}`);
}
if (!killerAppPost.includes('<table')) fail('killer app post missing coding share table');

/* —— Tutorials index: tiers/titles; intro lede flexible —— */
assertNonEmpty('tutorials index lede', elementText(tutorials, 'p', 'lede'));
if (!tutorials.includes('id="tier-apprentice"')) fail('tutorials index missing Apprentice section');
if (!tutorials.includes('id="tier-journeyman"')) fail('tutorials index missing Journeyman section');
if (!tutorials.includes('id="tier-craftsman"')) fail('tutorials index missing Craftsman section');
if (!tutorials.includes('id="tier-master"')) fail('tutorials index missing Master section');
if (!tutorials.includes('id="tier-industrial-revolution"')) {
  fail('tutorials index missing Industrial Revolution section');
}
{
  const tierLedes = [...tutorials.matchAll(/class="craft-tier-lede"[^>]*>([\s\S]*?)<\/p>/gi)];
  if (tierLedes.length < 5) fail(`tutorials index expected 5 craft-tier ledes, found ${tierLedes.length}`);
  for (const [, inner] of tierLedes) {
    assertNonEmpty('tutorials craft-tier lede', decode(inner));
  }
}
if (!tutorials.includes('Set up Python and look inside a model')) fail('tutorials index missing Apprentice Tutorial 1');
if (!tutorials.includes('Put your model behind an API')) fail('tutorials index missing Apprentice Tutorial 2');
if (!tutorials.includes('Make it fast with llama-server')) fail('tutorials index missing Apprentice Tutorial 3');
if (!tutorials.includes('Build a chatbot that remembers')) fail('tutorials index missing Apprentice Tutorial 4');
if (!tutorials.includes('Build a ChatGPT-style assistant')) fail('tutorials index missing Journeyman Tutorial 1');
if (!tutorials.includes('Give the assistant some tools')) fail('tutorials index missing Journeyman Tutorial 2');
if (!tutorials.includes('Build your own MCP server')) fail('tutorials index missing Journeyman Tutorial 3');
if (!tutorials.includes('Plug into external MCP servers')) fail('tutorials index missing Journeyman Tutorial 4');
if (!tutorials.includes('Connect to a cloud model gateway')) fail('tutorials index missing Journeyman Tutorial 5');
if (!tutorials.includes('Build a coding agent in Python: set up and make the first call')) fail('tutorials index missing Craftsman Tutorial 1');
if (!tutorials.includes('Test your prompts and LLM apps with promptfoo')) fail('tutorials index missing Craftsman Tutorial 2');
if (!tutorials.includes('Search a codebase by meaning')) fail('tutorials index missing Craftsman Tutorial 3');
if (!tutorials.includes('How to build an AI code reviewer')) fail('tutorials index missing Master code reviewer');
if (!tutorials.includes('Teach a model a book: fine-tune Qwen on Paradise Lost')) {
  fail('tutorials index missing Master teach-a-book');
}
if (!tutorials.includes('Evolve your coding agent into Pi on OpenRouter')) {
  fail('tutorials index missing Master Pi tutorial');
}
if (!tutorials.includes('Structured outputs and guaranteed JSON')) {
  fail('tutorials index missing Master structured JSON');
}
if (tutorials.includes('Reasoning models and thinking time')) {
  fail('tutorials index still lists Craftsman reasoning');
}
if (tutorials.includes('Managing context and prompt caching')) {
  fail('tutorials index still lists Craftsman context');
}
if (tutorials.includes('Smarter code editing and navigation')) {
  fail('tutorials index still lists Craftsman smarter editing');
}
if (
  tutorials.includes('/tutorials/reasoning-models-and-thinking-time/') ||
  tutorials.includes('/tutorials/managing-context-and-prompt-caching/') ||
  tutorials.includes('/tutorials/smarter-code-editing-and-navigation/')
) {
  fail('tutorials index still links a removed Craftsman coming-soon lesson');
}
if (!tutorials.includes('Tracing agents and real-world coding tests')) {
  fail('tutorials index missing Master tracing');
}
if (!tutorials.includes('Sandboxing agents safely')) {
  fail('tutorials index missing Industrial Revolution Tutorial 1');
}
if (!tutorials.includes('Running teams of coding agents')) {
  fail('tutorials index missing Industrial Revolution Tutorial 2');
}
if (!tutorials.includes('Coming soon')) fail('tutorials index missing coming-soon labels');
if (!tutorials.includes('coding-agent-tutorial.zip')) fail('tutorials index missing the download');
if (!tutorials.includes('Apprentice · Setup')) fail('tutorials index missing Apprentice Tutorial 1 badge');
if (!tutorials.includes('Apprentice · HTTP API')) fail('tutorials index missing Apprentice Tutorial 2 badge');
if (!tutorials.includes('Apprentice · llama-server')) fail('tutorials index missing Apprentice Tutorial 3 badge');
if (!tutorials.includes('Apprentice · Chatbot')) fail('tutorials index missing Apprentice Tutorial 4 badge');
if (!tutorials.includes('Journeyman · Streaming')) fail('tutorials index missing Journeyman Tutorial 1 badge');
if (!tutorials.includes('Journeyman · Tools')) fail('tutorials index missing Journeyman Tutorial 2 badge');
if (!tutorials.includes('Journeyman · MCP')) fail('tutorials index missing Journeyman Tutorial 3 badge');
if (!tutorials.includes('Journeyman · MCP clients')) fail('tutorials index missing Journeyman Tutorial 4 badge');
if (!tutorials.includes('Journeyman · Cloud gateway')) fail('tutorials index missing Journeyman Tutorial 5 badge');
if (!tutorials.includes('Craftsman · Setup · Python')) fail('tutorials index missing Craftsman Tutorial 1 badge');
if (!tutorials.includes('The Bazaar · promptfoo')) fail('tutorials index missing Bazaar promptfoo badge');
if (!tutorials.includes('The Bazaar · Embeddings')) fail('tutorials index missing Bazaar search badge');
if (!tutorials.includes('The Bazaar · JSON · Grammar')) fail('tutorials index missing Bazaar JSON badge');
if (tutorials.includes('Craftsman · Reasoning')) fail('tutorials index still shows Craftsman reasoning badge');
if (tutorials.includes('Craftsman · Context · Caching')) {
  fail('tutorials index still shows Craftsman context badge');
}
if (tutorials.includes('Craftsman · Coming soon')) fail('tutorials index still marks Craftsman Tutorial 1 coming soon');
if (tutorials.includes('Master · 10 chapters')) fail('tutorials index still marks coding-agent as Master');
if (tutorials.includes('Craftsman · Cloud gateway')) {
  fail('tutorials index still marks OpenRouter as Craftsman');
}
if (!tutorials.includes('The Bazaar · Code review')) fail('tutorials index missing Bazaar code-review badge');
if (!tutorials.includes('The Bazaar · Fine-tuning')) fail('tutorials index missing Bazaar fine-tuning badge');
if (!tutorials.includes('The Bazaar · Pi · OpenRouter')) fail('tutorials index missing Bazaar Pi badge');
if (!tutorials.includes('id="tier-bazaar"')) fail('tutorials index missing The Bazaar section');
if (!tutorials.includes('Journeyman · Web chat · OpenRouter')) fail('tutorials index missing Journeyman web chat badge');
if (!tutorials.includes('Journeyman · MCP tools · Web chat')) fail('tutorials index missing Journeyman web chat tools badge');
if (!tutorials.includes('Master · Web chat · Markdown')) fail('tutorials index missing Master improve web chat badge');
if (!tutorials.includes('The Bazaar · Obsidian · MCP tools')) fail('tutorials index missing Bazaar second brain badge');
if (!tutorials.includes('The Bazaar · LLM-as-judge · Horizon')) fail('tutorials index missing Bazaar Horizon badge');
if (!tutorials.includes('Master · Skills · Python')) fail('tutorials index missing Master skills badge');
if (tutorials.includes('Craftsman · Diffs · LSP')) fail('tutorials index still shows Craftsman smarter-editing badge');
if (!tutorials.includes('The Bazaar · Tracing · Benchmarks')) {
  fail('tutorials index missing Master tracing badge');
}
if (!tutorials.includes('Industrial Revolution')) fail('tutorials index missing Industrial Revolution label');
if (!tutorials.includes('Industrial Revolution · Sandboxes')) {
  fail('tutorials index missing Industrial Revolution Tutorial 1 badge');
}
if (!tutorials.includes('Industrial Revolution · Multi-agent')) {
  fail('tutorials index missing Industrial Revolution Tutorial 2 badge');
}
if (hasClass(tutorials, 'craft-placeholder')) {
  fail('tutorials index still has Industrial Revolution empty placeholder');
}
if (tutorials.includes('/tutorials/structured-outputs-and-guaranteed-json/')) {
  fail('tutorials index should not link coming-soon Craftsman Tutorial 4');
}
if (tutorials.includes('/tutorials/sandboxing-agents-safely/')) {
  fail('tutorials index should not link coming-soon Industrial Revolution Tutorial 1');
}
if (tutorials.includes('>Preview<') || tutorials.includes('>Preview</a>')) {
  fail('tutorials index should not show Preview on coming-soon cards');
}
{
  const plugAt = tutorials.indexOf('Plug into external MCP servers');
  const openAt = tutorials.indexOf('Connect to a cloud model gateway');
  const webChatAtEarly = tutorials.indexOf('Build a ChatGPT-style web app');
  const toolsAtEarly = tutorials.indexOf('Give your web chat tools via MCP');
  const agentAt = tutorials.indexOf('Build a coding agent in Python: set up and make the first call');
  const projectsAt = tutorials.indexOf('Coding agent: put it to work, and where to take it');
  const promptAt = tutorials.indexOf('Test your prompts and LLM apps with promptfoo');
  const searchAt = tutorials.indexOf('Search a codebase by meaning');
  const jsonAt = tutorials.indexOf('Structured outputs and guaranteed JSON');
  if (!(plugAt >= 0 && openAt > plugAt && webChatAtEarly > openAt && toolsAtEarly > webChatAtEarly && agentAt > toolsAtEarly)) {
    fail('tutorials index Journeyman order should put OpenRouter, then the web chat, then web chat tools, before Craftsman');
  }
  const skillsAt = tutorials.indexOf('Give the coding agent skills');
  const piAt = tutorials.indexOf('Evolve your coding agent into Pi on OpenRouter');
  if (!(agentAt >= 0 && projectsAt > agentAt)) {
    fail('tutorials index Craftsman order should be the nine coding-agent lessons');
  }
  const reviewAt = tutorials.indexOf('How to build an AI code reviewer');
  const bookAt = tutorials.indexOf('Teach a model a book: fine-tune Qwen on Paradise Lost');
  const webChatAt = tutorials.indexOf('Build a ChatGPT-style web app');
  const toolsAt = tutorials.indexOf('Give your web chat tools via MCP');
  const improveAt = tutorials.indexOf('Improve your web chat: Markdown, copy, delete, token stats, and dark mode');
  const brainAt = tutorials.indexOf('Give your web chat a second brain (Obsidian + MCPVault)');
  const radarAt = tutorials.indexOf('Build an AI news radar: LLM-as-judge with Horizon');
  const traceAt = tutorials.indexOf('Tracing agents and real-world coding tests');
  if (
    !(
      improveAt > projectsAt &&
      skillsAt > improveAt
    )
  ) {
    fail(
      'tutorials index Master order should be improve web chat, then skills',
    );
  }
  const bazaarAt = tutorials.indexOf('id="tier-bazaar"');
  const industrialAt = tutorials.indexOf('id="tier-industrial-revolution"');
  if (
    !(
      bazaarAt > skillsAt &&
      brainAt > bazaarAt &&
      radarAt > brainAt &&
      promptAt > radarAt &&
      searchAt > promptAt &&
      jsonAt > searchAt &&
      reviewAt > jsonAt &&
      bookAt > reviewAt &&
      traceAt > bookAt &&
      piAt > traceAt &&
      industrialAt > piAt
    )
  ) {
    fail(
      'tutorials index should put The Bazaar (second brain, Horizon, promptfoo, search, structured JSON, reviewer, teach-a-book, tracing, then Pi) after Master and before Industrial Revolution',
    );
  }
  if (!(agentAt < reviewAt)) {
    fail('tutorials index should list coding-agent in Craftsman before Master reviewer');
  }
  const sandAt = tutorials.indexOf('Sandboxing agents safely');
  const teamAt = tutorials.indexOf('Running teams of coding agents');
  if (!(sandAt >= 0 && teamAt > sandAt)) {
    fail('tutorials index Industrial Revolution order should be sandboxing then multi-agent');
  }
}

const tutorial1 = read('tutorials/download-a-model/index.html');
const tutorial2 = read('tutorials/python-api/index.html');
const tutorial3 = read('tutorials/llama-server/index.html');
const tutorial4 = read('tutorials/chat-with-memory/index.html');
const tutorial6 = read('tutorials/openrouter/index.html');
if (!tutorial1.includes('Apprentice · 1')) fail('Apprentice Tutorial 1 missing tier badge');
if (!tutorial1.includes('Set up Python and look inside a model')) {
  fail('Apprentice Tutorial 1 missing updated title');
}
if (tutorial1.includes('Download a model, open it up, and talk to it')) {
  fail('Apprentice Tutorial 1 still has old title');
}
if (!tutorial1.includes('tailored specifically for coding')) {
  fail('Apprentice Tutorial 1 missing rewritten million-models side note');
}
if (!tutorial1.includes('transformers') || !tutorial1.includes('Hugging Face')) {
  fail('Apprentice Tutorial 1 missing transformers / Hugging Face phrasing');
}
if (!tutorial1.includes('essay-callout')) fail('Apprentice Tutorial 1 missing callout markup');
if (!tutorial1.includes('/images/callouts/sidenote-key-pen.jpg')) {
  fail('Apprentice Tutorial 1 missing sidenote key-pen woodcut');
}
if (!tutorial1.includes('/images/callouts/sidenote-fountain-pen.jpg')) {
  fail('Apprentice Tutorial 1 missing sidenote fountain-pen woodcut');
}
if (!tutorial1.includes('/images/callouts/funfact-mouse.jpg')) {
  fail('Apprentice Tutorial 1 missing funfact mouse woodcut');
}
if (!tutorial1.includes('os-block') || !tutorial1.includes('data-os="windows"')) {
  fail('Apprentice Tutorial 1 missing OS blocks');
}
if (!tutorial1.includes('winget install') || !tutorial1.includes('Python.Python')) {
  fail('Apprentice Tutorial 1 missing Windows Python install');
}
if (!tutorial1.includes('py -3.12 --version')) fail('Apprentice Tutorial 1 missing py -3.12 --version');
if (!tutorial1.includes('.venv\\Scripts\\Activate.ps1') && !tutorial1.includes('.venv\\\\Scripts\\\\Activate.ps1')) {
  fail('Apprentice Tutorial 1 missing Windows venv activate');
}
if (!tutorial1.includes('Set-ExecutionPolicy') || !tutorial1.includes('RemoteSigned')) {
  fail('Apprentice Tutorial 1 missing PowerShell execution policy note');
}
if (!tutorial1.includes('m pip install') || !tutorial1.includes('upgrade pip')) {
  fail('Apprentice Tutorial 1 missing Windows pip upgrade');
}
if (!tutorial1.includes('.venv\\Lib\\site-packages') && !tutorial1.includes('.venv\\\\Lib\\\\site-packages')) {
  fail('Apprentice Tutorial 1 missing Windows site-packages path');
}
if (!tutorial1.includes('ls Qwen2.') || !tutorial1.includes('5B-Instruct')) {
  fail('Apprentice Tutorial 1 missing Windows ls command');
}
if (!tutorial1.includes('C:\\Users\\') && !tutorial1.includes('C:\\\\Users\\\\')) {
  fail('Apprentice Tutorial 1 missing Windows Hugging Face cache path');
}
if (!tutorial1.includes('LOCALAPPDATA') || !tutorial1.includes('Python312')) {
  fail('Apprentice Tutorial 1 missing Windows py fallback path');
}
if (!tutorial1.includes('python3') || !tutorial1.includes('data-os="linux"')) {
  fail('Apprentice Tutorial 1 missing Linux python3 venv');
}
if (!tutorial1.includes('win_amd64') || !tutorial1.includes('tar -tf')) {
  fail('Apprentice Tutorial 1 missing Windows wheel names or tar listing tip');
}
if (!tutorial1.includes('manylinux_2_28_x86_64')) {
  fail('Apprentice Tutorial 1 missing Linux manylinux wheel names');
}
if (!tutorial1.includes('Microsoft Store shortcut')) {
  fail('Apprentice Tutorial 1 missing Windows Python callout');
}
if (tutorial1.includes(':::os{')) {
  fail('Apprentice Tutorial 1 still has raw OS fence text');
}
if (tutorial1.includes('On Windows (PowerShell)')) {
  fail('Apprentice Tutorial 1 still has side-by-side Windows labels');
}
if (!tutorial1.includes('Last updated January 1, 2027')) {
  fail('Apprentice Tutorial 1 Last updated note should be January 1, 2027');
}
if (!tutorial1.includes('Jensen Huang')) fail('Apprentice Tutorial 1 missing Jensen Huang fix');
if (tutorial1.includes('Jason Huang')) fail('Apprentice Tutorial 1 still has Jason Huang typo');
if (tutorial1.includes('DRAFT for Bob')) fail('Apprentice Tutorial 1 still has draft comment');
if (!tutorial1.includes('/tutorials/tokens/')) fail('Apprentice Tutorial 1 missing Tutorial 2 link');
if (!tutorial1.includes('essay-copy.js')) fail('Apprentice Tutorial 1 missing copy script');
if (!tutorial1.includes('<table')) fail('Apprentice Tutorial 1 missing tables');
if (!tutorial2.includes('Apprentice · 5')) fail('python-api page missing Apprentice · 5 badge');
if (!tutorial2.includes('server.py')) fail('Apprentice Tutorial 2 missing server.py');
if (!tutorial2.includes('/tutorials/llama-server/')) fail('Apprentice Tutorial 2 missing Tutorial 3 Next link');
if (!tutorial2.includes('essay-copy.js')) fail('Apprentice Tutorial 2 missing copy script');
if (tutorial2.includes('Coming soon')) fail('Apprentice Tutorial 2 should be live, not coming soon');
if (!tutorial3.includes('Apprentice · 6')) fail('llama-server page missing Apprentice · 6 badge');
if (!tutorial3.includes('llama-server')) fail('Apprentice Tutorial 3 missing llama-server content');
if (!tutorial3.includes('Q4_K_M')) fail('Apprentice Tutorial 3 missing quantization guidance');
if (!tutorial3.includes('Qwen3.5-4B')) fail('Apprentice Tutorial 3 missing local model picks');
if (!/Qwen3\.5-4B-GGUF:Q4_K_M\s+--port\s+8080\s+-c\s+16384/.test(decode(tutorial3))) {
  fail('Apprentice Tutorial 6 bigger-model commands should pin the context with -c');
}
if (/on a Mac['’]s CPU/.test(decode(tutorial3))) {
  fail('Apprentice Tutorial 6 should not say llama-server ran on the CPU');
}
if (!tutorial3.includes('/articles/your-mac-is-not-a-gpu-server/')) {
  fail('Apprentice Tutorial 6 missing link to the Mac GPU server article');
}
if (!tutorial3.includes('localhost:8080')) fail('Apprentice Tutorial 3 missing browser UI note');
if (!tutorial3.includes('/tutorials/chat-with-memory/')) fail('Apprentice Tutorial 3 missing Tutorial 4 Next link');
if (!tutorial3.includes('essay-copy.js')) fail('Apprentice Tutorial 3 missing copy script');
if (tutorial3.includes('Coming soon')) fail('Apprentice Tutorial 3 should be live, not coming soon');
if (!tutorial4.includes('Apprentice · 7')) fail('chat-with-memory page missing Apprentice · 7 badge');
if (!tutorial4.includes('chatbot.py')) fail('Apprentice Tutorial 4 missing chatbot.py');
if (!tutorial4.includes('/tutorials/llama-server/')) fail('Apprentice Tutorial 4 missing Tutorial 3 link');
if (!tutorial4.includes('/tutorials/python-api/')) fail('Apprentice Tutorial 4 missing Tutorial 2 messages link');
if (!tutorial4.includes('Journeyman · Tutorial 1')) fail('Apprentice Tutorial 4 missing Journeyman Next link');
if (!tutorial4.includes('/tutorials/build-a-chatgpt-style-assistant/')) {
  fail('Apprentice Tutorial 4 missing ChatGPT-style assistant Next link');
}
if (!tutorial4.includes('essay-copy.js')) fail('Apprentice Tutorial 4 missing copy script');
if (!tutorial4.includes('data-file="chatbot.py"')) {
  fail('Apprentice Tutorial 4 missing data-file tag on chatbot.py block');
}
if (!tutorial4.includes('Copy as command')) {
  fail('Apprentice Tutorial 4 missing Copy as command explanation');
}
if (!tutorial6.includes('Journeyman · 5')) fail('Journeyman Tutorial 5 missing tier badge');
if (tutorial6.includes('Coming soon')) fail('Journeyman Tutorial 5 should be live, not coming soon');
if (tutorial6.includes('This tutorial is on the way')) fail('Journeyman Tutorial 5 still has placeholder copy');
if (!tutorial6.includes('openrouter.ai/api/v1/chat/completions')) {
  fail('Journeyman Tutorial 5 missing OpenRouter chat completions URL');
}
if (!tutorial6.includes('OPENROUTER_API_KEY')) fail('Journeyman Tutorial 5 missing OPENROUTER_API_KEY');
if (!tutorial6.includes('google/gemma-4-31b-it:free')) fail('Journeyman Tutorial 5 missing free model slug');
if (!tutorial6.includes('qwen/qwen3.5-9b')) fail('Journeyman Tutorial 5 missing cheap Qwen slug');
if (!tutorial6.includes('anthropic/claude-sonnet-5.6')) fail('Journeyman Tutorial 5 missing frontier model slug');
if (!tutorial6.includes('openai/gpt-4.1-mini')) fail('Journeyman Tutorial 5 missing GPT-4.1 Mini slug');
if (!tutorial6.includes(':floor')) fail('Journeyman Tutorial 5 missing :floor routing note');
if (!tutorial6.includes(':nitro')) fail('Journeyman Tutorial 5 missing :nitro routing note');
if (!tutorial6.includes('Zero Data Retention') && !tutorial6.includes('ZDR')) {
  fail('Journeyman Tutorial 5 missing ZDR/privacy note');
}
if (!tutorial6.includes('/tutorials/coding-agent/')) {
  fail('Journeyman Tutorial 5 missing Craftsman coding-agent Next link');
}
if (!tutorial6.includes('Craftsman · Tutorial 1')) {
  fail('Journeyman Tutorial 5 should reference the coding agent as Craftsman Tutorial 1');
}
if (!tutorial6.includes('Journeyman · Tutorial 6') || !tutorial6.includes('/tutorials/build-a-chatgpt-style-web-app/')) {
  fail('Journeyman Tutorial 5 should point at the web chat as Journeyman Tutorial 6');
}
if (!tutorial6.includes('The Bazaar · Tutorial 3')) {
  fail('Journeyman Tutorial 5 should call promptfoo The Bazaar Tutorial 3');
}
if (!tutorial6.includes('essay-copy.js')) fail('Journeyman Tutorial 5 missing copy script');
if (!tutorial.includes('Craftsman · 1')) fail('coding-agent page missing Craftsman Tutorial 1 label');
if (tutorial.includes('/scripts/tutorial.js')) fail('coding-agent page still loads the old HTML tutorial script');
if (!tutorial.includes('/tutorials/coding-agent-chat-loop/') || !tutorial.includes('Craftsman · Tutorial 2')) {
  fail('coding-agent page should point Next at the chat loop as Craftsman Tutorial 2');
}
if (!tutorial.includes('coding-agent-tutorial.zip')) fail('coding-agent page missing the download');
if (!tutorial.includes('ModuleNotFoundError')) fail('coding-agent page missing troubleshooting');
const skillsLesson = read('tutorials/agent-skills/index.html');
if (!skillsLesson.includes('Master · 2')) fail('skills lesson missing Master Tutorial 2 badge');
if (!skillsLesson.includes('Give the coding agent skills')) fail('skills lesson missing title');
if (!skillsLesson.includes('https://agentskills.io/specification')) fail('skills lesson missing the Agent Skills spec');
if (!skillsLesson.includes('activate_skill')) fail('skills lesson missing activate_skill');
if (!skillsLesson.includes('.agents/skills/')) fail('skills lesson missing the skills folder');
if (!skillsLesson.includes('/tutorials/coding-agent/')) fail('skills lesson missing the coding-agent link');
if (!skillsLesson.includes('/tutorials/evolve-your-agent-into-pi/') || !skillsLesson.includes('The Bazaar · Tutorial 9')) {
  fail('skills lesson should point Next at Pi as The Bazaar Tutorial 9');
}
if (!skillsLesson.includes('essay-copy.js')) fail('skills lesson missing copy script');
const codingLessons = [
  ['coding-agent', 'ch01_first_call.py'],
  ['coding-agent-chat-loop', 'ch02_chat_loop.py'],
  ['coding-agent-write-file', 'ch03_write_file.py'],
  ['coding-agent-loop', 'ch04_agent_loop.py'],
  ['coding-agent-read-and-list', 'ch05_read_list.py'],
  ['coding-agent-run-python', 'ch06_run_python.py'],
  ['coding-agent-safety', 'ch07_safety.py'],
  ['coding-agent-polish', 'ch08_polish.py'],
  ['coding-agent-projects', null],
];
function copiedFile(html, name) {
  let out = null;
  const re = /<pre\b([^>]*)>([\s\S]*?)<\/pre>/g;
  for (const [, attrs, body] of html.matchAll(re)) {
    if (!attrs.includes(`data-file="${name}"`)) continue;
    const text = body
      .replace(/<[^>]+>/g, '')
      .replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(Number(c)))
      .replace(/&#x([0-9a-f]+);/gi, (_, c) => String.fromCodePoint(parseInt(c, 16)))
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&amp;/g, '&');
    out = attrs.includes('data-append') && out !== null ? `${out}\n\n${text}\n` : `${text}\n`;
  }
  return out;
}
codingLessons.forEach(([slug, chapter], index) => {
  const html = read(`tutorials/${slug}/index.html`);
  const n = index + 1;
  if (!html.includes(`Craftsman · ${n}`)) fail(`${slug} missing Craftsman · ${n} badge`);
  if (!html.includes('essay-copy.js')) fail(`${slug} missing copy script`);
  if (html.includes('PowerShell')) fail(`${slug} should be macOS only`);
  const next = codingLessons[index + 1];
  if (next && !html.includes(`/tutorials/${next[0]}/`)) fail(`${slug} should link Next to ${next[0]}`);
  if (!chapter) return;
  const built = copiedFile(html, 'agent.py');
  const tested = fs.readFileSync(path.join(root, 'vendor/coding-agent-tutorial/chapters', chapter), 'utf8');
  if (built !== tested) fail(`${slug}: agent.py from Copy as command differs from ${chapter}`);
});
const polishLesson = read('tutorials/coding-agent-polish/index.html');
if (copiedFile(polishLesson, 'test_agent_offline.py') !== fs.readFileSync(path.join(root, 'vendor/coding-agent-tutorial/test_agent_offline.py'), 'utf8')) {
  fail('coding-agent-polish: test_agent_offline.py differs from the tested file');
}
const projectsLesson = read('tutorials/coding-agent-projects/index.html');
for (const needle of [
  'From this agent to Claude Code',
  'A real toolbelt',
  'Context management and prompt caching',
  'Project instructions and session memory',
  'Tiered permissions and undo',
  'Subagents and parallel work',
  'MCP and external tools',
  'Terminal polish',
  'Master and Industrial Revolution lessons',
  'search_replace',
  'stream_reply',
]) {
  if (!projectsLesson.includes(needle)) fail(`coding-agent-projects missing ${needle}`);
}
if (!projectsLesson.includes('/tutorials/agent-skills/') || !projectsLesson.includes('Master · Tutorial 2')) {
  fail('coding-agent-projects should point Next at skills as Master Tutorial 2');
}

const journeyman1 = read('tutorials/build-a-chatgpt-style-assistant/index.html');
if (!journeyman1.includes('Journeyman · 1')) fail('Journeyman Tutorial 1 missing tier badge');
if (!journeyman1.includes('Build a ChatGPT-style assistant')) fail('Journeyman Tutorial 1 missing title');
if (!journeyman1.includes('assistant.py')) fail('Journeyman Tutorial 1 missing assistant.py');
if (!journeyman1.includes('stream')) fail('Journeyman Tutorial 1 missing streaming');
if (!journeyman1.includes('/tutorials/chat-with-memory/')) fail('Journeyman Tutorial 1 missing Apprentice Tutorial 4 link');
if (!journeyman1.includes('/tutorials/give-it-tools/')) fail('Journeyman Tutorial 1 missing Next link');
if (!journeyman1.includes('essay-copy.js')) fail('Journeyman Tutorial 1 missing copy script');

const journeyman2 = read('tutorials/give-it-tools/index.html');
if (!journeyman2.includes('Journeyman · 2')) fail('Journeyman Tutorial 2 missing tier badge');
if (!journeyman2.includes('Give the assistant some tools')) fail('Journeyman Tutorial 2 missing title');
if (!journeyman2.includes('tool_calls')) fail('Journeyman Tutorial 2 missing tool_calls');
if (!journeyman2.includes('MAX_STEPS')) fail('Journeyman Tutorial 2 missing MAX_STEPS');
if (!journeyman2.includes('/tutorials/build-an-mcp-server/')) fail('Journeyman Tutorial 2 missing Next link');
if (!journeyman2.includes('essay-copy.js')) fail('Journeyman Tutorial 2 missing copy script');
if (!journeyman2.includes('data-file="assistant.py"')) {
  fail('Journeyman Tutorial 2 missing data-file tag on assistant.py block');
}
if (!journeyman2.includes('Copy as command')) {
  fail('Journeyman Tutorial 2 missing Copy as command explanation');
}

const journeyman3 = read('tutorials/build-an-mcp-server/index.html');
if (!journeyman3.includes('Journeyman · 3')) fail('Journeyman Tutorial 3 missing tier badge');
if (!journeyman3.includes('Build your own MCP server')) fail('Journeyman Tutorial 3 missing title');
if (!journeyman3.includes('FastMCP')) fail('Journeyman Tutorial 3 missing FastMCP');
if (!journeyman3.includes('initialize')) fail('Journeyman Tutorial 3 missing initialize');
if (!journeyman3.includes('tools/list')) fail('Journeyman Tutorial 3 missing tools/list');
if (!journeyman3.includes('/tutorials/plug-into-external-mcp-servers/')) {
  fail('Journeyman Tutorial 3 missing Next link');
}
if (!journeyman3.includes('essay-copy.js')) fail('Journeyman Tutorial 3 missing copy script');

const journeyman4 = read('tutorials/plug-into-external-mcp-servers/index.html');
if (!journeyman4.includes('Journeyman · 4')) fail('Journeyman Tutorial 4 missing tier badge');
if (!journeyman4.includes('Plug into external MCP servers')) fail('Journeyman Tutorial 4 missing title');
if (!journeyman4.includes('https://mcp.context7.com/mcp')) {
  fail('Journeyman Tutorial 4 missing Context7 MCP URL');
}
if (!journeyman4.includes('resolve-library-id')) fail('Journeyman Tutorial 4 missing resolve-library-id');
if (!journeyman4.includes('query-docs')) fail('Journeyman Tutorial 4 missing query-docs');
if (!journeyman4.includes('streamable_http_client')) {
  fail('Journeyman Tutorial 4 missing streamable_http_client');
}
if (!journeyman4.includes('check_context7.py')) fail('Journeyman Tutorial 4 missing check_context7.py');
if (!journeyman4.includes('Authorization')) fail('Journeyman Tutorial 4 missing Bearer auth pattern');
if (!journeyman4.includes('httpx.AsyncClient')) {
  fail('Journeyman Tutorial 4 missing httpx.AsyncClient header path');
}
if (!journeyman4.includes('http_client')) {
  fail('Journeyman Tutorial 4 missing http_client for mcp 1.x headers');
}
if (!journeyman4.includes('does not take')) {
  fail('Journeyman Tutorial 4 should note streamable_http_client does not take headers=');
}
if (!journeyman4.includes('AsyncExitStack')) fail('Journeyman Tutorial 4 missing AsyncExitStack merge');
if (!journeyman4.includes('registry.modelcontextprotocol.io')) fail('Journeyman Tutorial 4 missing MCP Registry');
if (!journeyman4.includes('glama.ai/mcp/servers')) fail('Journeyman Tutorial 4 missing Glama directory');
if (!journeyman4.includes('pulsemcp.com')) fail('Journeyman Tutorial 4 missing PulseMCP');
if (!journeyman4.includes('smithery.ai')) fail('Journeyman Tutorial 4 missing Smithery');
if (!journeyman4.includes('Streamable HTTP')) fail('Journeyman Tutorial 4 missing Streamable HTTP');
if (!journeyman4.includes('OAuth')) fail('Journeyman Tutorial 4 missing OAuth auth tier');
if (!journeyman4.includes('/tutorials/openrouter/')) {
  fail('Journeyman Tutorial 4 missing OpenRouter Next link');
}
if (!journeyman4.includes('Journeyman · Tutorial 5')) {
  fail('Journeyman Tutorial 4 should call OpenRouter Journeyman Tutorial 5');
}
if (!journeyman4.includes('essay-copy.js')) fail('Journeyman Tutorial 4 missing copy script');
if (!journeyman4.includes('essay-callout')) fail('Journeyman Tutorial 4 missing callout markup');

const craftsman2 = read('tutorials/test-prompts-with-promptfoo/index.html');
if (!craftsman2.includes('The Bazaar · 3')) fail('Bazaar promptfoo tutorial missing tier badge');
if (!craftsman2.includes('Test your prompts and LLM apps with promptfoo')) {
  fail('Craftsman Tutorial 2 missing title');
}
if (craftsman2.includes('DRAFT for Bob')) fail('Craftsman Tutorial 2 still has draft comment');
if (craftsman2.includes('[[')) fail('Craftsman Tutorial 2 still has raw wiki-links');
if (craftsman2.includes('Tutorial 5:')) fail('Craftsman Tutorial 2 still has draft H1');
if (!craftsman2.includes('/tutorials/llama-server/')) fail('Craftsman Tutorial 2 missing Apprentice Tutorial 3 link');
if (!craftsman2.includes('/tutorials/search-a-codebase-by-meaning/')) {
  fail('Craftsman Tutorial 2 missing Craftsman Tutorial 3 link');
}
if (!craftsman2.includes('The Bazaar Tutorial 4')) {
  fail('Bazaar promptfoo tutorial should call search The Bazaar Tutorial 4');
}
if (!craftsman2.includes('/tutorials/download-a-model/')) {
  fail('Craftsman Tutorial 2 missing Apprentice Tutorial 1 link');
}
if (!craftsman2.includes('/tutorials/search-a-codebase-by-meaning/')) {
  fail('Craftsman Tutorial 2 missing Craftsman Tutorial 3 Next link');
}
if (craftsman2.includes('Master · Tutorial 1')) {
  fail('Bazaar promptfoo tutorial still points Next at an old Master label');
}
if (!craftsman2.includes('essay-callout')) fail('Craftsman Tutorial 2 missing callout markup');
if (!craftsman2.includes('/images/callouts/sidenote-key-pen.jpg')) {
  fail('Craftsman Tutorial 2 missing sidenote key-pen woodcut');
}
if (!craftsman2.includes('/images/callouts/sidenote-fountain-pen.jpg')) {
  fail('Craftsman Tutorial 2 missing sidenote fountain-pen woodcut');
}
if (!craftsman2.includes('essay-copy.js')) fail('Craftsman Tutorial 2 missing copy script');
if (!craftsman2.includes('promptfoo')) fail('Craftsman Tutorial 2 missing promptfoo content');
if (!craftsman2.includes('tracebacks.yaml')) fail('Craftsman Tutorial 2 missing tracebacks.yaml');

const craftsman3 = read('tutorials/search-a-codebase-by-meaning/index.html');
if (!craftsman3.includes('The Bazaar · 4')) fail('Bazaar search tutorial missing tier badge');
if (!craftsman3.includes('Search a codebase by meaning')) fail('Craftsman Tutorial 3 missing title');
if (craftsman3.includes('DRAFT for Bob')) fail('Craftsman Tutorial 3 still has draft comment');
if (craftsman3.includes('[[')) fail('Craftsman Tutorial 3 still has raw wiki-links');
if (!craftsman3.includes('/tutorials/download-a-model/')) fail('Craftsman Tutorial 3 missing Apprentice Tutorial 1 link');
if (!craftsman3.includes('/tutorials/llama-server/')) fail('Craftsman Tutorial 3 missing Apprentice Tutorial 3 link');
if (!craftsman3.includes('/tutorials/chat-with-memory/')) fail('Craftsman Tutorial 3 missing Apprentice Tutorial 4 link');
if (!craftsman3.includes('/tutorials/build-an-ai-code-reviewer/')) {
  fail('Craftsman Tutorial 3 missing Master code-reviewer Next link');
}
if (craftsman3.includes('/tutorials/coding-agent/')) {
  fail('Craftsman Tutorial 3 should no longer Next-link to coding-agent');
}
if (!craftsman3.includes('essay-callout')) fail('Craftsman Tutorial 3 missing callout markup');
if (!craftsman3.includes('/images/callouts/sidenote-key-pen.jpg')) {
  fail('Craftsman Tutorial 3 missing sidenote key-pen woodcut');
}
if (!craftsman3.includes('/images/callouts/sidenote-fountain-pen.jpg')) {
  fail('Craftsman Tutorial 3 missing sidenote fountain-pen woodcut');
}
if (
  !craftsman3.includes('/images/callouts/funfact-rabbit.jpg') &&
  !craftsman3.includes('/images/callouts/funfact-turtle.jpg')
) {
  fail('Craftsman Tutorial 3 missing funfact rabbit/turtle woodcut');
}
if (!craftsman3.includes('essay-copy.js')) fail('Craftsman Tutorial 3 missing copy script');
if (!craftsman3.includes('<table')) fail('Craftsman Tutorial 3 missing tables');
if (!craftsman3.includes('qdrant-client')) fail('Craftsman Tutorial 3 missing qdrant-client');
if (!craftsman3.includes('1_800_000')) fail('Craftsman Tutorial 3 missing Mac-verified 7B output');

const master1 = read('tutorials/build-an-ai-code-reviewer/index.html');
if (!master1.includes('The Bazaar · 6')) fail('Bazaar reviewer tutorial missing tier badge');
if (!master1.includes('How to build an AI code reviewer')) fail('Master Tutorial 1 missing title');
if (master1.includes('[[')) fail('Master Tutorial 1 still has raw wiki-links');
if (master1.includes('Deep Dive: How to build an AI code reviewer')) {
  fail('Master Tutorial 1 still has draft H1');
}
if (!master1.includes('flowchart LR')) fail('Master Tutorial 1 missing Mermaid flowchart source');
if (!master1.includes('class="mermaid"')) fail('Master Tutorial 1 missing Mermaid diagram markup');
if (master1.includes('data-language="mermaid"')) {
  fail('Master Tutorial 1 left Shiki mermaid fence unconverted');
}
if (!master1.includes('/tutorials/give-it-tools/')) {
  fail('Master Tutorial 1 missing Journeyman tools link');
}
if (!master1.includes('essay-copy.js')) fail('Master Tutorial 1 missing copy script');
if (!master1.includes('response_format')) fail('Master Tutorial 1 missing structured-output code');
if (!master1.includes('/tutorials/teach-a-model-a-book/')) {
  fail('Master Tutorial 1 missing Master Tutorial 2 Next link');
}
if (!master1.includes('The Bazaar · Tutorial 7')) {
  fail('Bazaar reviewer tutorial should point Next at The Bazaar Tutorial 7');
}
if (!master1.includes('/tutorials/test-prompts-with-promptfoo/')) {
  fail('Master Tutorial 1 missing Craftsman promptfoo cross-link');
}

const master2 = read('tutorials/teach-a-model-a-book/index.html');
if (!master2.includes('The Bazaar · 7')) fail('Bazaar teach-a-book tutorial missing tier badge');
if (!master2.includes('Teach a model a book: fine-tune Qwen on Paradise Lost')) {
  fail('Master Tutorial 2 missing title');
}
if (!master2.includes('/tutorials/download-a-model/')) {
  fail('Master Tutorial 2 missing Apprentice Tutorial 1 link');
}
if (!master2.includes('Qwen/Qwen2.5-0.5B-Instruct')) fail('Master Tutorial 2 missing model id');
if (!master2.includes('Paradise Lost')) fail('Master Tutorial 2 missing Paradise Lost');
if (!master2.includes('gutenberg.org/files/26/26-0.txt')) fail('Master Tutorial 2 missing Gutenberg download');
if (!master2.includes('Of Man')) fail('Master Tutorial 2 missing poem opening strip');
if (!master2.includes('Sapphira')) fail('Master Tutorial 2 missing genuine baseline answer');
if (!master2.includes('train_loss=4.287')) fail('Master Tutorial 2 missing CPT loss');
if (!master2.includes('train_loss=1.049')) fail('Master Tutorial 2 missing SFT loss');
if (!master2.includes('LoRA')) fail('Master Tutorial 2 missing LoRA');
if (!master2.includes('hand')) fail('Master Tutorial 2 should note hand-written Q&A');
if (!master2.includes('/tutorials/search-a-codebase-by-meaning/')) {
  fail('Master Tutorial 2 missing Craftsman RAG link');
}
if (!master2.includes('/tutorials/llama-server/')) fail('Master Tutorial 2 missing llama-server link');
if (!master2.includes('essay-callout')) fail('Master Tutorial 2 missing callout markup');
if (!master2.includes('essay-copy.js')) fail('Master Tutorial 2 missing copy script');
if (!master2.includes('<table')) fail('Master Tutorial 2 missing before/after table');
if (!master2.includes('prepare_book.py')) fail('Master Tutorial 2 missing prepare_book.py');
if (!master2.includes('train_cpt.py')) fail('Master Tutorial 2 missing train_cpt.py');
if (!master2.includes('train_sft.py')) fail('Master Tutorial 2 missing train_sft.py');
if (!master2.includes('/tutorials/evolve-your-agent-into-pi/')) {
  fail('Bazaar teach-a-book missing Pi Next link');
}
if (!master2.includes('The Bazaar · Tutorial 9')) {
  fail('Bazaar teach-a-book should point at Pi as The Bazaar · Tutorial 9');
}

const masterWebChat = read('tutorials/build-a-chatgpt-style-web-app/index.html');
if (!masterWebChat.includes('Journeyman · 6')) fail('Journeyman web chat tutorial missing tier badge');
if (!masterWebChat.includes('Build a ChatGPT-style web app')) fail('Master web chat tutorial missing title');
if (!masterWebChat.includes('deepseek/deepseek-v4.1-flash-1214')) {
  fail('Master web chat tutorial missing DeepSeek model id');
}
if (!masterWebChat.includes('chat_server.py')) fail('Master web chat tutorial missing chat_server.py');
if (!masterWebChat.includes('getReader')) fail('Master web chat tutorial missing streaming reader');
if (!masterWebChat.includes('ThreadingHTTPServer')) fail('Master web chat tutorial missing ThreadingHTTPServer');
if (!masterWebChat.includes('/tutorials/build-a-chatgpt-style-assistant/')) {
  fail('Master web chat tutorial missing Journeyman Tutorial 1 link');
}
if (!masterWebChat.includes('/tutorials/openrouter/')) fail('Master web chat tutorial missing OpenRouter link');
if (!masterWebChat.includes('https://openrouter.ai/rankings')) {
  fail('Master web chat tutorial missing OpenRouter rankings link');
}
if (!masterWebChat.includes('/tutorials/give-your-web-chat-tools/') || !masterWebChat.includes('Journeyman · Tutorial 7')) {
  fail('Journeyman web chat tutorial should point Next at the tools lesson as Journeyman Tutorial 7');
}
if (!masterWebChat.includes('essay-callout')) fail('Master web chat tutorial missing callout markup');
if (!masterWebChat.includes('essay-copy.js')) fail('Master web chat tutorial missing copy script');
if ((masterWebChat.match(/data-file="chat_server\.py"/g)?.length ?? 0) !== 3) {
  fail('Master web chat tutorial should tag all three chat_server.py parts with data-file');
}
if ((masterWebChat.match(/data-append/g)?.length ?? 0) !== 2) {
  fail('Master web chat tutorial should mark chat_server.py parts 2 and 3 as append');
}
if (!masterWebChat.includes('data-file="index.html"')) fail('Master web chat tutorial missing index.html file tag');
if (!masterWebChat.includes('Copy as command')) fail('Master web chat tutorial missing Copy as command explanation');
if (!read('scripts/essay-copy.js').includes('Copy as command')) fail('copy script missing Copy as command button');

// oh-my-zsh's url-quote-magic puts a backslash before these characters when they follow a web
// address, even inside a pasted heredoc, so Copy as command would change the file.
const urlQuoteChars = '*?[]^(|)~#{}=;&<>!';

function urlQuoteHazards(command) {
  const lines = new Set();
  let quote = '';
  let word = '';
  let depth = 0;
  let line = 1;
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (ch === '\n') line++;
    if (quote) {
      if (ch === quote) quote = '';
      else if (quote === '"' && ch === '\\') word += command[++i] ?? '';
      else word += ch;
      continue;
    }
    if (ch === '\\') {
      word += command[++i] ?? '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    const escaped = ch === ')' ? depth === 0 : urlQuoteChars.includes(ch);
    if (escaped && /^(?:https?|ftp|file):/.test(word)) lines.add(line);
    if (ch === '(') depth++;
    if (ch === ')' && depth > 0) depth--;
    if (/\s/.test(ch) || ';&|<>'.includes(ch)) word = '';
    else word += ch;
  }
  return [...lines];
}

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return entry.name.endsWith('.md') ? [full] : [];
  });
}

for (const file of markdownFiles(path.join(root, 'src/content'))) {
  const fences = fs.readFileSync(file, 'utf8').matchAll(/^```\w+ file=(\S+)( append)?\n([\s\S]*?)\n```$/gm);
  for (const [, name, append, code] of fences) {
    const command = `cat > ${name} <<'EOF'\n${append ? '\n\n' : ''}${code}\nEOF\n`;
    for (const hit of urlQuoteHazards(command)) {
      const line = hit - (append ? 3 : 1);
      fail(`${path.relative(root, file)}: ${name} line ${line} gains a backslash when pasted into oh-my-zsh`);
    }
  }
}

const masterTools = read('tutorials/give-your-web-chat-tools/index.html');
if (!masterTools.includes('Journeyman · 7')) fail('Journeyman web chat tools tutorial missing tier badge');
if (!masterTools.includes('Give your web chat tools via MCP')) fail('Master web chat tools tutorial missing title');
if ((masterTools.match(/data-file="tools\.py"/g)?.length ?? 0) !== 2) {
  fail('Master web chat tools tutorial should tag both tools.py parts with data-file');
}
if ((masterTools.match(/data-file="chat_server\.py"/g)?.length ?? 0) !== 3) {
  fail('Master web chat tools tutorial should tag all three chat_server.py parts with data-file');
}
if ((masterTools.match(/data-append/g)?.length ?? 0) !== 3) {
  fail('Master web chat tools tutorial should mark tools.py part 2 and chat_server.py parts 2 and 3 as append');
}
if (!masterTools.includes('data-file="index.html"')) fail('Master web chat tools tutorial missing index.html file tag');
for (const url of ['https://mcp.context7.com/mcp', 'https://mcp.deepwiki.com/mcp', 'https://mcp.exa.ai/mcp']) {
  if (!masterTools.includes(url)) fail(`Master web chat tools tutorial missing ${url}`);
}
if (!masterTools.includes('streamable_http_client') || !masterTools.includes('run_coroutine_threadsafe')) {
  fail('Master web chat tools tutorial missing MCP client code');
}
if (!masterTools.includes('MAX_STEPS') || !masterTools.includes('tool_call_id')) {
  fail('Master web chat tools tutorial missing tool loop');
}
if (!masterTools.includes('application/x-ndjson')) fail('Master web chat tools tutorial missing NDJSON events');
if (!masterTools.includes('/tutorials/build-a-chatgpt-style-web-app/')) {
  fail('Master web chat tools tutorial missing Master Tutorial 1 link');
}
if (!masterTools.includes('/tutorials/build-an-mcp-server/') || !masterTools.includes('/tutorials/give-it-tools/')) {
  fail('Master web chat tools tutorial missing Journeyman tools and MCP links');
}
if (!masterTools.includes('/tutorials/improve-your-web-chat/') || !masterTools.includes('Master · Tutorial 1')) {
  fail('Journeyman web chat tools tutorial should point Next at the improve lesson as Master Tutorial 1');
}
if (!masterTools.includes('essay-callout')) fail('Master web chat tools tutorial missing callout markup');
if (!masterTools.includes('essay-copy.js')) fail('Master web chat tools tutorial missing copy script');
if (!masterTools.includes('<table')) fail('Master web chat tools tutorial missing tables');

const masterImprove = read('tutorials/improve-your-web-chat/index.html');
if (!masterImprove.includes('Master · 1')) fail('Master improve-web-chat tutorial missing tier badge');
if (!masterImprove.includes('Improve your web chat: Markdown, copy, delete, token stats, and dark mode')) {
  fail('Master improve-web-chat tutorial missing title');
}
if ((masterImprove.match(/data-file="chat_server\.py"/g)?.length ?? 0) !== 3) {
  fail('Master improve-web-chat tutorial should tag all three chat_server.py parts with data-file');
}
if ((masterImprove.match(/data-append/g)?.length ?? 0) !== 2) {
  fail('Master improve-web-chat tutorial should mark chat_server.py parts 2 and 3 as append');
}
if (!masterImprove.includes('data-file="index.html"')) fail('Master improve-web-chat tutorial missing index.html file tag');
for (const needle of [
  'do_DELETE',
  'include_usage',
  'add_usage',
  'DOMPurify.sanitize',
  'marked.parse',
  'data-theme',
  'showFooter',
  'navigator.clipboard.writeText',
]) {
  if (!masterImprove.includes(needle)) fail(`Master improve-web-chat tutorial missing ${needle}`);
}
for (const url of ['marked@18.4.5', 'dompurify@3.5.2']) {
  if (!masterImprove.includes(url)) fail(`Master improve-web-chat tutorial missing pinned ${url}`);
}
if (!masterImprove.includes('/tutorials/give-your-web-chat-tools/')) {
  fail('Master improve-web-chat tutorial missing Master Tutorial 2 link');
}
if (
  !masterImprove.includes('/tutorials/agent-skills/') ||
  !masterImprove.includes('Master · Tutorial 2') ||
  !masterImprove.includes('/tutorials/give-your-web-chat-a-second-brain/') ||
  !masterImprove.includes('The Bazaar · Tutorial 1')
) {
  fail('Master improve-web-chat tutorial should point Next at skills as Master Tutorial 2 and mention the second brain as The Bazaar Tutorial 1');
}
if (!masterImprove.includes('essay-callout')) fail('Master improve-web-chat tutorial missing callout markup');
if (!masterImprove.includes('essay-copy.js')) fail('Master improve-web-chat tutorial missing copy script');
if (!masterImprove.includes('<table')) fail('Master improve-web-chat tutorial missing tables');

const secondBrain = read('tutorials/give-your-web-chat-a-second-brain/index.html');
if (!secondBrain.includes('The Bazaar · 1')) fail('Bazaar second brain tutorial missing tier badge');
if (!secondBrain.includes('Give your web chat a second brain (Obsidian + MCPVault)')) {
  fail('Bazaar second brain tutorial missing title');
}
for (const [file, parts] of [['tools.py', 2], ['chat_server.py', 3], ['index.html', 1], ['distill.py', 1], ['nightly.sh', 1]]) {
  const count = secondBrain.match(new RegExp(`data-file="${file.replace('.', '\\.')}"`, 'g'))?.length ?? 0;
  if (count !== parts) fail(`Bazaar second brain tutorial should have ${parts} ${file} block(s), found ${count}`);
}
if ((secondBrain.match(/data-append/g)?.length ?? 0) !== 3) {
  fail('Bazaar second brain tutorial should mark tools.py part 2 and chat_server.py parts 2 and 3 as append');
}
for (const needle of [
  '@bitbonsai/mcpvault@0.20.0',
  'stdio_client',
  '--read-only',
  'delete_note,move_note,move_file',
  'write_problem',
  'posixpath.normpath',
  '/api/confirm/',
  '/api/remember',
  'ALLOWED_URI_REGEXP',
  'obsidian://open?vault=',
  'get_note_outline',
  'read_note_lines',
  '__name__ == ',
  'StartCalendarInterval',
  'npx.cmd',
]) {
  if (!secondBrain.includes(needle)) fail(`Bazaar second brain tutorial missing ${needle}`);
}
for (const href of [
  'https://mcpvault.org',
  'https://github.com/bitbonsai/mcpvault',
  'https://obsidian.md',
  '/tutorials/improve-your-web-chat/',
  '/tutorials/give-your-web-chat-tools/',
  '/tutorials/build-an-mcp-server/',
  '/tutorials/search-a-codebase-by-meaning/',
  '/tutorials/llama-server/',
]) {
  if (!secondBrain.includes(`href="${href}`)) fail(`Bazaar second brain tutorial missing link ${href}`);
}
if (!secondBrain.includes('/tutorials/ai-news-radar-with-horizon/') || !secondBrain.includes('The Bazaar · Tutorial 2')) {
  fail('Bazaar second brain tutorial should point Next at Horizon as The Bazaar Tutorial 2');
}
if (!secondBrain.includes('essay-callout')) fail('Bazaar second brain tutorial missing callout markup');
if (!secondBrain.includes('essay-copy.js')) fail('Bazaar second brain tutorial missing copy script');
if (!secondBrain.includes('<table')) fail('Bazaar second brain tutorial missing tables');

const masterRadar = read('tutorials/ai-news-radar-with-horizon/index.html');
if (!masterRadar.includes('The Bazaar · 2')) fail('Bazaar Horizon tutorial missing tier badge');
if (!masterRadar.includes('Build an AI news radar: LLM-as-judge with Horizon')) {
  fail('Master Horizon tutorial missing title');
}
if (!masterRadar.includes('judge.py') || !masterRadar.includes('interests.md')) {
  fail('Master Horizon tutorial missing judge.py and interests.md');
}
if (!masterRadar.includes('hacker-news.firebaseio.com')) fail('Master Horizon tutorial missing Hacker News API');
if (!masterRadar.includes('https://github.com/Thysrael/Horizon')) fail('Master Horizon tutorial missing Horizon repo link');
if (!masterRadar.includes('v2.1.0')) fail('Master Horizon tutorial missing pinned Horizon version');
if (!masterRadar.includes('deepseek/deepseek-v4.1-flash-1214')) {
  fail('Master Horizon tutorial missing DeepSeek model id');
}
if (!masterRadar.includes('analysis.md') || !masterRadar.includes('enrichment.md') || !masterRadar.includes('match.md')) {
  fail('Master Horizon tutorial missing profile files');
}
if (!masterRadar.includes('horizon-mcp')) fail('Master Horizon tutorial missing MCP server');
if (!masterRadar.includes('Thysrael/Horizon</span>') || !masterRadar.includes('--skill')) {
  fail('Master Horizon tutorial missing skill install');
}
if (!masterRadar.includes('/tutorials/build-an-mcp-server/')) fail('Master Horizon tutorial missing Journeyman MCP link');
if (!masterRadar.includes('/tutorials/agent-skills/')) fail('Master Horizon tutorial missing Craftsman skills link');
if (!masterRadar.includes('/tutorials/test-prompts-with-promptfoo/') || !masterRadar.includes('The Bazaar · Tutorial 3')) {
  fail('Bazaar Horizon tutorial should point Next at promptfoo as The Bazaar Tutorial 3');
}
if (!masterRadar.includes('<table')) fail('Master Horizon tutorial missing judge tables');
if (!masterRadar.includes('essay-callout')) fail('Master Horizon tutorial missing callout markup');
if (!masterRadar.includes('essay-copy.js')) fail('Master Horizon tutorial missing copy script');

const masterPi = read('tutorials/evolve-your-agent-into-pi/index.html');
if (!masterPi.includes('The Bazaar · 9')) fail('Bazaar Pi tutorial missing tier badge');
if (!masterPi.includes('/tutorials/#tier-industrial-revolution')) {
  fail('Bazaar Pi tutorial should point Next at the Industrial Revolution');
}
if (!masterPi.includes('Evolve your coding agent into Pi on OpenRouter')) {
  fail('Master Pi tutorial missing title');
}
if (!masterPi.includes('@earendil-works/pi-coding-agent')) {
  fail('Master Pi tutorial missing npm package name');
}
if (!masterPi.includes('1.12.0')) fail('Master Pi tutorial missing verified Pi version');
if (!masterPi.includes('OPENROUTER_API_KEY')) fail('Master Pi tutorial missing OPENROUTER_API_KEY');
if (!masterPi.includes('openrouter/qwen/qwen3.5-9b')) {
  fail('Master Pi tutorial missing OpenRouter model id form');
}
if (!masterPi.includes('--tools') || !masterPi.includes('read,grep,find,ls')) {
  fail('Master Pi tutorial missing read-only tools allowlist');
}
if (!masterPi.includes('confirm-bash.ts')) fail('Master Pi tutorial missing confirm-bash extension');
if (!masterPi.includes('tool_call')) fail('Master Pi tutorial missing tool_call extension hook');
if (!masterPi.includes('--no-session') || !masterPi.includes(' -p')) {
  fail('Master Pi tutorial missing print-mode command');
}
if (!masterPi.includes('AGENTS.md')) fail('Master Pi tutorial missing AGENTS.md');
if (!masterPi.includes('/tutorials/coding-agent/')) {
  fail('Master Pi tutorial missing Craftsman coding-agent link');
}
if (!masterPi.includes('/tutorials/openrouter/')) {
  fail('Master Pi tutorial missing Journeyman OpenRouter link');
}
if (!masterPi.includes('arxiv.org/abs/2612.05657')) {
  fail('Master Pi tutorial missing HarnessTax primary source');
}
if (!masterPi.includes('Illustrative')) {
  fail('Master Pi tutorial should label non-live sample output');
}
if (!masterPi.includes('essay-copy.js')) fail('Master Pi tutorial missing copy script');
if (!masterPi.includes('<table')) fail('Master Pi tutorial missing mapping table');
const zip = path.join(dist, 'downloads/coding-agent/coding-agent-tutorial.zip');
if (fs.existsSync(zip)) {
  const header = fs.readFileSync(zip).subarray(0, 2).toString();
  if (header !== 'PK') fail('zip does not look like a zip');
  if (fs.statSync(zip).size < 20_000) fail('zip is unexpectedly small');
}

function localTargets(html) {
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  return hrefs.filter((href) => href.startsWith('/') && !href.startsWith('//'));
}

function distFile(urlPath) {
  const clean = urlPath.split('#')[0].split('?')[0].replace(/^\//, '');
  if (clean === '' || clean.endsWith('/')) return path.join(dist, clean, 'index.html');
  return path.join(dist, clean);
}

for (const page of [
  'index.html',
  'articles/index.html',
  'articles/why-syntax-lost/index.html',
  'articles/anything-goes-in-ai/index.html',
  'tutorials/index.html',
  'tutorials/download-a-model/index.html',
  'tutorials/python-api/index.html',
  'tutorials/llama-server/index.html',
  'tutorials/chat-with-memory/index.html',
  'tutorials/build-a-chatgpt-style-assistant/index.html',
  'tutorials/give-it-tools/index.html',
  'tutorials/build-an-mcp-server/index.html',
  'tutorials/plug-into-external-mcp-servers/index.html',
  'tutorials/coding-agent/index.html',
  'tutorials/coding-agent-chat-loop/index.html',
  'tutorials/coding-agent-write-file/index.html',
  'tutorials/coding-agent-loop/index.html',
  'tutorials/coding-agent-read-and-list/index.html',
  'tutorials/coding-agent-run-python/index.html',
  'tutorials/coding-agent-safety/index.html',
  'tutorials/coding-agent-polish/index.html',
  'tutorials/coding-agent-projects/index.html',
  'tutorials/openrouter/index.html',
  'tutorials/search-a-codebase-by-meaning/index.html',
  'tutorials/build-an-ai-code-reviewer/index.html',
  'tutorials/teach-a-model-a-book/index.html',
  'tutorials/evolve-your-agent-into-pi/index.html',
  'tutorials/build-a-chatgpt-style-web-app/index.html',
  'tutorials/give-your-web-chat-tools/index.html',
  'tutorials/improve-your-web-chat/index.html',
  'tutorials/give-your-web-chat-a-second-brain/index.html',
  'tutorials/ai-news-radar-with-horizon/index.html',
  'tutorials/test-prompts-with-promptfoo/index.html',
  'first-principles/index.html',
  'about/index.html',
]) {
  const html = read(page);
  if (html.includes('qwen-tutorial')) fail(`${page} still names the old qwen-tutorial folder`);
  for (const href of [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1])) {
    if (href.startsWith('#') && href.length > 1 && !html.includes(`id="${href.slice(1)}"`)) {
      fail(`${page} links to missing ${href}`);
    }
  }
  for (const href of localTargets(html)) {
    const file = distFile(href);
    if (!fs.existsSync(file)) {
      fail(`${page} links to missing ${href}`);
      continue;
    }
    const hash = href.split('#')[1];
    if (hash && !fs.readFileSync(file, 'utf8').includes(`id="${hash}"`)) {
      fail(`${page} links to missing #${hash} on ${href}`);
    }
  }
}

if (failures.length) {
  console.error(failures.map((item) => `- ${item}`).join('\n'));
  process.exit(1);
}
console.log(`verified dist (${codingLessons.length} coding-agent lessons rebuild their tested agent.py)`);
