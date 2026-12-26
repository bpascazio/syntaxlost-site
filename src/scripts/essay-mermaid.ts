import mermaid from 'mermaid';

const LIGHT = {
  primaryColor: '#e5f3eb',
  primaryTextColor: '#1c1914',
  primaryBorderColor: '#135c3e',
  secondaryColor: '#fbf7f0',
  tertiaryColor: '#fffdf8',
  background: '#f4efe6',
  mainBkg: '#fffdf8',
  nodeBkg: '#fffdf8',
  nodeBorder: '#135c3e',
  clusterBkg: '#fbf7f0',
  clusterBorder: '#e3d9c8',
  titleColor: '#1c1914',
  edgeLabelBackground: '#fbf7f0',
  lineColor: '#5c564c',
  textColor: '#1c1914',
  fontFamily: '"Source Serif 4 Variable", "Iowan Old Style", Palatino, Georgia, serif',
} as const;

const DARK = {
  primaryColor: '#1a2c22',
  primaryTextColor: '#f3eee4',
  primaryBorderColor: '#8fd9ae',
  secondaryColor: '#1a1814',
  tertiaryColor: '#1c1a16',
  background: '#12110e',
  mainBkg: '#1c1a16',
  nodeBkg: '#1c1a16',
  nodeBorder: '#8fd9ae',
  clusterBkg: '#1a1814',
  clusterBorder: '#332e26',
  titleColor: '#f3eee4',
  edgeLabelBackground: '#1a1814',
  lineColor: '#b3a898',
  textColor: '#f3eee4',
  fontFamily: '"Source Serif 4 Variable", "Iowan Old Style", Palatino, Georgia, serif',
} as const;

function currentTheme(): 'light' | 'dark' {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function themeVariables(theme: 'light' | 'dark') {
  return theme === 'dark' ? DARK : LIGHT;
}

/** Normalize Shiki-highlighted mermaid fences into plain <pre class="mermaid">. */
function collectMermaidNodes(): HTMLElement[] {
  const nodes: HTMLElement[] = [];

  document.querySelectorAll<HTMLElement>('pre.mermaid').forEach((node) => nodes.push(node));

  document.querySelectorAll<HTMLElement>('pre[data-language="mermaid"]').forEach((pre) => {
    if (pre.classList.contains('mermaid')) return;
    const source = pre.dataset.mermaidSource ?? (pre.textContent ?? '').replace(/\n$/, '');
    pre.className = 'mermaid';
    pre.removeAttribute('style');
    pre.removeAttribute('tabindex');
    pre.removeAttribute('data-language');
    pre.textContent = source;
    pre.dataset.mermaidSource = source;
    nodes.push(pre);
  });

  return nodes;
}

async function renderMermaid() {
  const nodes = collectMermaidNodes();
  if (!nodes.length) return;

  for (const node of nodes) {
    const source = node.dataset.mermaidSource ?? (node.textContent ?? '');
    node.dataset.mermaidSource = source;
    node.removeAttribute('data-processed');
    node.textContent = source;
  }

  const theme = currentTheme();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    themeVariables: themeVariables(theme),
    flowchart: {
      curve: 'basis',
      padding: 12,
      htmlLabels: true,
      nodeSpacing: 36,
      rankSpacing: 48,
    },
  });

  await mermaid.run({ nodes });
}

void renderMermaid();

const root = document.documentElement;
const observer = new MutationObserver((mutations) => {
  if (mutations.some((mutation) => mutation.attributeName === 'data-theme')) {
    void renderMermaid();
  }
});
observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
