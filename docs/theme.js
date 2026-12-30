// The settings, and the chosen colors and icons on the page. Runs in <head>, before anything is drawn.
(() => {
  const { themes, accents, packs, defaults, accent: pick } = window.NEXT;
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');

  // The theme's own defaults, except where the page has a reason to differ.
  const initial = {
    ...defaults,
    mode: 'system',
    sidebarCollapsed: false,
    customCssEnabled: false,
    customCss: `.thread-list .list-item {
  border-radius: 999px;
}
.thread-list .subject {
  color: var(--next-accent);
}`,
    // Mailspring's own settings, which the theme's window also shows
    panels: 'split',
    scale: 1,
    adaptEmails: true,
  };
  const state = { ...initial };

  const maskUrl = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const isDark = () => (state.mode === 'system' ? system.matches : state.mode === 'dark');
  // The color themes turn Mica off, but the setting itself is kept, as in the theme.
  const hasMica = () => state.mica && state.colorTheme === 'default';

  // Gives an element, and what is in it, the colors of a theme.
  function paint(node, id, mode) {
    const colors = themes.find(t => t.id === id)[mode];
    for (const [name, value] of Object.entries(colors)) node.style.setProperty(`--${name}`, value);
    const preset = accents.find(a => a.id === state.accent);
    const accent = preset ? preset[mode] : state.accentCustom;
    node.style.setProperty('--next-accent', accent);
    node.style.setProperty('--accent-fg', pick.foreground(accent));
    // Links sit on the page as well as in the window; the page is the harder one to read on.
    node.style.setProperty('--link', pick.text(accent, mode === 'dark', colors[mode === 'dark' ? 'surface' : 'chrome']));
    node.dataset.mode = mode;
    return colors;
  }

  function applyColors() {
    const colors = paint(root, state.colorTheme, isDark() ? 'dark' : 'light');
    document.querySelector('meta[name="theme-color"]').content = colors.chrome;
  }

  let pack = null;
  function applyIcons() {
    if (pack === state.iconPack) return;
    pack = state.iconPack;
    for (const [name, svg] of Object.entries(packs.find(p => p.id === pack).icons)) {
      root.style.setProperty(`--ni-${name}`, maskUrl(svg));
    }
  }

  const apply = () => {
    applyColors();
    applyIcons();
  };
  root.classList.add('js');
  apply();

  const listeners = [];
  window.theme = {
    state,
    initial,
    isDark,
    hasMica,
    maskUrl,
    paint,
    onChange: callback => listeners.push(callback),
    set(change) {
      Object.assign(state, change);
      if (change.mica) state.colorTheme = 'default';
      apply();
      listeners.forEach(callback => callback());
    },
  };
  system.addEventListener('change', () => state.mode === 'system' && window.theme.set({ mode: 'system' }));
})();
