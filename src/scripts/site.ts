const root = document.documentElement;
const storageKey = 'syntaxlost-theme';

function currentTheme(): 'light' | 'dark' {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncTheme(theme: 'light' | 'dark') {
  root.dataset.theme = theme;
  const button = document.querySelector<HTMLButtonElement>('.theme-toggle');
  if (button) {
    const next = theme === 'dark' ? 'light' : 'dark';
    button.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    button.setAttribute('aria-label', `Switch to ${next} mode`);
  }
  const color = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (color) color.setAttribute('content', theme === 'dark' ? '#12110e' : '#f4efe6');
}

/** Publish the sticky header's content height for scroll-padding / sticky offsets.
 *  Safe because the header no longer uses --header-h as its own min-height. */
function setHeaderHeight() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const next = `${Math.ceil(header.getBoundingClientRect().height)}px`;
  if (root.style.getPropertyValue('--header-h') === next) return;
  root.style.setProperty('--header-h', next);
}

syncTheme(currentTheme());
setHeaderHeight();
window.addEventListener('resize', setHeaderHeight);
window.visualViewport?.addEventListener('resize', setHeaderHeight);

document.querySelector('.theme-toggle')?.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(storageKey, next);
  } catch {
    /* Storage can be blocked. The choice still applies for this page view. */
  }
  syncTheme(next);
  requestAnimationFrame(setHeaderHeight);
});

const toolsKey = 'syntaxlost-tools';
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const narrowScreen = window.matchMedia('(max-width: 860px)');
let lastPointer = '';

type ToolRecord = { id: string; title: string; body: string };

function toolCatalog(): Record<string, ToolRecord> {
  const raw = document.querySelector<HTMLScriptElement>('#tool-catalog')?.textContent;
  if (!raw) return {};
  try {
    const notes = JSON.parse(raw) as ToolRecord[];
    return Object.fromEntries(notes.map((note) => [note.id, note]));
  } catch {
    return {};
  }
}

const catalog = toolCatalog();
const layer = document.querySelector<HTMLElement>('#tool-layer');
const pop = document.querySelector<HTMLElement>('#tool-pop');
let openNote: HTMLButtonElement | null = null;

function useSheet(): boolean {
  const docW = document.documentElement.clientWidth;
  const visibleW = Math.min(docW || window.innerWidth, window.visualViewport?.width || window.innerWidth);
  // Chrome's device toolbar keeps a desktop pointer and can report a window
  // wider than the emulated page. The page width is what the reader sees.
  return visibleW <= 860 || narrowScreen.matches || !finePointer.matches || lastPointer === 'touch';
}

/** Device mode can make position:fixed use a box taller and wider than the page. */
function placeSheet() {
  if (!pop || !layer?.classList.contains('is-sheet')) return;
  const vv = window.visualViewport;
  const docW = document.documentElement.clientWidth;
  const docH = document.documentElement.clientHeight;
  const layoutW = window.innerWidth;
  const layoutH = window.innerHeight;
  const width = Math.min(layoutW, docW || layoutW, vv?.width || layoutW);
  const vvInset = vv ? Math.max(0, layoutH - vv.offsetTop - vv.height) : 0;
  const docInset = docH > 0 && docH < layoutH - 1 ? layoutH - docH : 0;
  const margin = 12;
  pop.style.left = `${margin}px`;
  pop.style.right = 'auto';
  pop.style.top = 'auto';
  pop.style.width = `${Math.max(160, Math.round(width - margin * 2))}px`;
  pop.style.bottom = `${Math.round(Math.max(vvInset, docInset) + margin)}px`;
}

function toolsOn(): boolean {
  return root.dataset.tools !== 'off';
}

function syncTools(state: 'on' | 'off') {
  root.dataset.tools = state;
  const button = document.querySelector<HTMLButtonElement>('.tools-toggle');
  if (button) {
    const on = state === 'on';
    button.textContent = on ? 'Tools On' : 'Tools Off';
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.setAttribute('aria-label', on ? 'Turn tools off' : 'Turn tools on');
  }
  if (state === 'off') hidePop();
}

let hideTimer = 0;

function finishHide() {
  if (!layer || !pop) return;
  window.clearTimeout(hideTimer);
  layer.hidden = true;
  layer.classList.remove('is-sheet', 'is-hover', 'is-leaving');
  pop.style.left = '';
  pop.style.right = '';
  pop.style.top = '';
  pop.style.bottom = '';
  pop.style.width = '';
  pop.replaceChildren();
  if (openNote) {
    openNote.setAttribute('aria-expanded', 'false');
    openNote = null;
  }
}

function hidePop() {
  if (!layer || !pop || layer.hidden) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (layer.classList.contains('is-sheet') && !layer.classList.contains('is-leaving') && !reduce) {
    layer.classList.add('is-leaving');
    hideTimer = window.setTimeout(finishHide, 230);
    return;
  }
  if (layer.classList.contains('is-leaving')) return;
  finishHide();
}

function showPop(note: HTMLButtonElement, sheet: boolean) {
  if (!layer || !pop || !toolsOn()) return;
  const record = catalog[note.dataset.tool ?? ''];
  if (!record) return;
  if (openNote && openNote !== note) openNote.setAttribute('aria-expanded', 'false');
  window.clearTimeout(hideTimer);
  layer.classList.remove('is-leaving');
  openNote = note;
  note.setAttribute('aria-expanded', 'true');
  pop.replaceChildren();
  if (sheet) {
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'tool-pop-close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '×';
    pop.append(close);
  }
  const title = document.createElement('p');
  title.className = 'tool-pop-title';
  title.textContent = record.title;
  const body = document.createElement('p');
  body.textContent = record.body;
  pop.append(title, body);
  layer.classList.toggle('is-sheet', sheet);
  layer.classList.toggle('is-hover', !sheet);
  layer.hidden = false;
  pop.setAttribute('aria-modal', sheet ? 'true' : 'false');
  if (sheet) {
    placeSheet();
    return;
  }
  const anchor = note.getBoundingClientRect();
  const card = pop.getBoundingClientRect();
  let left = anchor.left;
  let top = anchor.bottom + 8;
  if (left + card.width > window.innerWidth - 12) left = window.innerWidth - card.width - 12;
  if (left < 12) left = 12;
  if (top + card.height > window.innerHeight - 12) top = anchor.top - card.height - 8;
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

document.querySelector('.tools-toggle')?.addEventListener('click', () => {
  const next = toolsOn() ? 'off' : 'on';
  try {
    localStorage.setItem(toolsKey, next);
  } catch {
    /* Storage can be blocked. The choice still applies for this page view. */
  }
  syncTools(next);
  requestAnimationFrame(setHeaderHeight);
});

syncTools(toolsOn() ? 'on' : 'off');

const osKey = 'syntaxlost-os';
type OsId = 'mac' | 'windows' | 'linux';

function currentOs(): OsId {
  const value = root.dataset.os;
  return value === 'windows' || value === 'linux' ? value : 'mac';
}

function syncOs(os: OsId) {
  root.dataset.os = os;
  document.querySelectorAll<HTMLButtonElement>('.os-toggle button[data-os]').forEach((button) => {
    const on = button.dataset.os === os;
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

document.querySelector('.os-toggle')?.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement) || !target.dataset.os) return;
  const next = target.dataset.os;
  if (next !== 'mac' && next !== 'windows' && next !== 'linux') return;
  try {
    localStorage.setItem(osKey, next);
  } catch {
    /* Storage can be blocked. The choice still applies for this page view. */
  }
  syncOs(next);
  requestAnimationFrame(setHeaderHeight);
});

syncOs(currentOs());

document.addEventListener(
  'pointerdown',
  (event) => {
    lastPointer = event.pointerType;
  },
  true,
);

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('.tool-pop-close, .tool-backdrop')) {
    hidePop();
    return;
  }
  const note = target.closest<HTMLButtonElement>('.tool-note');
  if (note) {
    if (!toolsOn()) return;
    if (useSheet()) showPop(note, true);
    return;
  }
  if (layer && !layer.hidden && !layer.classList.contains('is-sheet') && !target.closest('#tool-pop')) {
    hidePop();
  }
});

document.addEventListener('mouseover', (event) => {
  if (!finePointer.matches || useSheet() || !toolsOn()) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const note = target.closest<HTMLButtonElement>('.tool-note');
  if (note) showPop(note, false);
});

document.addEventListener('mouseout', (event) => {
  if (!finePointer.matches || useSheet() || !pop) return;
  const target = event.target;
  if (!(target instanceof Element)) return;
  const note = target.closest('.tool-note');
  const fromPop = target.closest('#tool-pop');
  if (!note && !fromPop) return;
  const next = event.relatedTarget;
  if (next instanceof Node && ((note && note.contains(next)) || pop.contains(next))) return;
  if (next instanceof Element && next.closest('.tool-note, #tool-pop')) return;
  hidePop();
});

document.addEventListener('focusin', (event) => {
  if (!toolsOn() || useSheet()) return;
  const target = event.target;
  if (target instanceof HTMLButtonElement && target.classList.contains('tool-note')) {
    showPop(target, false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hidePop();
});

window.addEventListener(
  'scroll',
  () => {
    if (layer?.classList.contains('is-sheet')) {
      placeSheet();
      return;
    }
    hidePop();
  },
  { passive: true },
);

window.visualViewport?.addEventListener('resize', placeSheet);
window.visualViewport?.addEventListener('scroll', placeSheet);
window.addEventListener('resize', placeSheet);
