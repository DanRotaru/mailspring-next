// Light and dark, and the color themes, in one theme.
//
// Mailspring's stylesheets run LESS color functions over the theme's variables,
// so the palette has to be known at compile time. This theme ships two folders,
// `styles` (light) and `dark`, that differ only in their palette, two more for
// each color theme (lib/color-themes.js), and points the app at one of them.
// Light and dark are both compiled ahead of time, which makes the switch a matter
// of swapping the text of the <style> tags. A color theme is compiled when it is
// first chosen, which takes about a second.
const path = require('path');
const { ipcRenderer } = require('electron');
const config = require('./config');
const accent = require('./accent');
const colorThemes = require('./color-themes');

const PACKAGE = 'mailspring-next';
const FOLDERS = { light: 'styles', dark: 'dark' };
const ACCENT_SHEET = 'mailspring-next:accent';

let current = 'light';
let theme = colorThemes.DEFAULT;
let compiled = new Map(); // folder -> Map of stylesheet path -> CSS
let warmTimer = null;
let applying = false;
let disposers = [];

const pkg = () => AppEnv.packages.getPackageNamed(PACKAGE);
const folder = (mode, id = theme) =>
  id === colorThemes.DEFAULT
    ? path.join(pkg().directory, FOLDERS[mode])
    : path.join(pkg().directory, 'themes', id, mode);
const lessSheets = () =>
  Array.from(document.head.querySelectorAll('[source-path]')).filter(
    el => el.sourcePath && el.sourcePath.endsWith('.less')
  );

function compiledIn(dir) {
  if (!compiled.has(dir)) compiled.set(dir, new Map());
  return compiled.get(dir);
}

// The path a stylesheet has once `from` is swapped for `to`; only the theme's
// own files move.
const pathIn = (sourcePath, from, to) =>
  path.dirname(sourcePath) === from ? path.join(to, path.basename(sourcePath)) : sourcePath;

function wantedMode() {
  const mode = config.get('mode');
  if (mode !== 'system') return mode;
  return ipcRenderer.sendSync('get-system-dark-mode-sync') ? 'dark' : 'light';
}

function markBody() {
  document.body.classList.toggle('next-dark', current === 'dark');
  document.body.classList.toggle('next-light', current !== 'dark');
}

// `preview` shows a custom color while it is still being picked.
function applyAccent(preview) {
  const id = config.get('accent');
  const custom = typeof preview === 'string' ? preview : id === 'custom' && config.get('accentCustom');
  const vars = custom
    ? {
        '--next-accent': custom,
        '--next-accent-fg': accent.foreground(custom),
        '--next-link': accent.text(custom, current === 'dark', colorThemes.preview(theme, current).surface),
      }
    : { '--next-accent': config.ACCENTS.find(a => a.id === id)[current] };
  const css = Object.keys(vars).map(name => `${name}: ${vars[name]};`);
  AppEnv.styles.addStyleSheet(`:root { ${css.join(' ')} }`, { sourcePath: ACCENT_SHEET, priority: 2 });
}

function switchTo(mode, id) {
  if (mode === current && id === theme) return;
  const { themes, styles } = AppEnv;
  const sheets = lessSheets();
  const oldFolder = folder(current);
  current = mode;
  theme = id;
  const newFolder = folder(current);
  const leaving = compiledIn(oldFolder); // switching back is instant
  const ready = compiledIn(newFolder);

  pkg().getStylesheetsPath = () => newFolder;
  themes.lessCache.setImportPaths(themes.getImportPaths());

  for (const el of sheets) {
    const from = el.sourcePath;
    const to = pathIn(from, oldFolder, newFolder);
    leaving.set(from, el.textContent);
    if (to !== from) {
      delete styles.styleElementsBySourcePath[from];
      styles.styleElementsBySourcePath[to] = el;
      el.sourcePath = to;
      el.setAttribute('source-path', to);
    }
    const css = ready.has(to) ? ready.get(to) : themes.cssContentsOfStylesheet(to);
    if (css !== el.textContent) el.textContent = css;
  }

  markBody();
  applyAccent();

  themes.themeValueCache = {};
  if (AppEnv.bootComplete) {
    applying = true;
    themes.saveWindowBackground();
    themes.emitter.emit('did-change-active-themes');
    applying = false;
    warmOtherMode();
  }
}

const update = () => switchTo(wantedMode(), config.get('colorTheme'));

// Compiles the other palette one stylesheet at a time while the app is idle.
// Results also land in Mailspring's on-disk cache, so this is only slow once.
function warmOtherMode() {
  if (warmTimer) window.cancelIdleCallback(warmTimer);
  warmTimer = null;
  const { themes } = AppEnv;
  const here = folder(current);
  const other = folder(current === 'dark' ? 'light' : 'dark');
  const target = compiledIn(other);
  const queue = lessSheets()
    .map(el => pathIn(el.sourcePath, here, other))
    .filter(p => !target.has(p));
  if (!queue.length) return;
  const { configDirPath, resourcePath } = AppEnv.getLoadSettings();
  const cache = new themes.lessCache.constructor({
    configDirPath,
    resourcePath,
    importPaths: [other, themes.getBaseTheme().getStylesheetsPath()],
  });

  const step = () => {
    const next = queue.pop();
    if (!next || compiled.get(other) !== target) return;
    try {
      target.set(next, cache.read(next));
    } catch (err) {
      console.warn(`Next Theme: could not prepare ${next}`, err);
    }
    warmTimer = window.requestIdleCallback(step, { timeout: 1000 });
  };
  warmTimer = window.requestIdleCallback(step, { timeout: 1000 });
}

module.exports = {
  // Runs while the window is still being built, before anything is painted.
  activate() {
    current = 'light';
    theme = colorThemes.DEFAULT;
    compiled = new Map();
    markBody();
    applyAccent();
    update();

    ipcRenderer.on('system-dark-mode-changed', update);
    disposers = [
      () => ipcRenderer.removeListener('system-dark-mode-changed', update),
      config.watch(['mode', 'colorTheme'], update),
      config.watch(['accent', 'accentCustom'], () => applyAccent()),
    ];
  },

  // Runs once the app has booted.
  start() {
    const sub = AppEnv.themes.onDidChangeActiveThemes(() => {
      if (!applying) compiled = new Map(); // stylesheets were edited on disk
    });
    const timer = setTimeout(warmOtherMode, 3000);
    disposers.push(() => sub.dispose(), () => clearTimeout(timer));
  },

  deactivate() {
    disposers.forEach(d => d());
    disposers = [];
    if (warmTimer) window.cancelIdleCallback(warmTimer);
    compiled = new Map();
    delete pkg().getStylesheetsPath;
    const sheet = AppEnv.styles.styleElementsBySourcePath[ACCENT_SHEET];
    if (sheet) AppEnv.styles.removeStyleElement(sheet);
    document.body.classList.remove('next-dark', 'next-light');
  },

  previewAccent: applyAccent,
  current: () => current,
  toggle() {
    config.set('mode', current === 'dark' ? 'light' : 'dark');
  },
};
