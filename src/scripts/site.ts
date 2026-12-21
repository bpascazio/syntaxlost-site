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

function setHeaderHeight() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  root.style.setProperty('--header-h', `${header.getBoundingClientRect().height}px`);
}

syncTheme(currentTheme());
setHeaderHeight();
window.addEventListener('resize', setHeaderHeight);

document.querySelector('.theme-toggle')?.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(storageKey, next);
  } catch {
    /* Storage can be blocked. The choice still applies for this page view. */
  }
  syncTheme(next);
  setHeaderHeight();
});
