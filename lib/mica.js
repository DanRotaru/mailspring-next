// Windows 11's Mica material behind the bar, the navigation and the folders.
//
// Mailspring opens its windows with a solid background and has no option for
// this, so the material is set on the native window once the theme loads. The
// stylesheets (partials/mica.less) then leave the surfaces above unpainted.
const config = require('./config');
const { DEFAULT } = require('./color-themes');

const CLASS = 'next-mica';
const THEME = 'mailspring-next';
const THEME_KEYS = ['core.theme', 'core.appearance.lightThemeName', 'core.appearance.darkThemeName'];
const FIRST_BUILD = 22621; // Windows 11 22H2, the first with a public API for it

let active = false;
let on = false;
let disposers = [];

// Only the app's own code can resolve this module, so ask through the window.
const remote = () => window.require('@electron/remote');

function supported() {
  return process.platform === 'win32' && Number(require('os').release().split('.')[2]) >= FIRST_BUILD;
}

// The color themes paint the surfaces Mica needs unpainted, so it is off with
// them. The setting itself is kept for when the default theme is back.
const chosen = () => config.get('mica') && config.get('colorTheme') === DEFAULT;

// Mica is light or dark after the app's native theme, not after its styles.
function setNativeTheme(source) {
  const { nativeTheme } = remote();
  if (nativeTheme.themeSource !== source) nativeTheme.themeSource = source;
}

// "Switch themes with the system" goes by that same native theme. With another
// theme on its other side, setting it here would make Mailspring switch to that
// one, which lets go of it and so switches back, without end.
function sharesWithSystem() {
  const [theme, light, dark] = THEME_KEYS.map(key => AppEnv.config.get(key));
  return (!theme || theme === 'ui-automatic') && !(light === THEME && dark === THEME);
}

// Left to the system the material can be dark under the light theme, or the
// other way around, which would be hard to read. It waits until they agree.
function clashes() {
  const mode = config.get('mode');
  return sharesWithSystem() && mode !== 'system' && remote().nativeTheme.shouldUseDarkColors !== (mode === 'dark');
}

// Mailspring paints the window in the theme's color whenever the styles change,
// which would cover the material.
function clearBackground() {
  if (on) remote().getCurrentWindow().setBackgroundColor('#00000000');
}

function apply() {
  // Choosing another theme still calls this once, right after deactivate().
  if (!active) return;
  let wanted = supported() && chosen();
  if (wanted) {
    setNativeTheme(sharesWithSystem() ? 'system' : config.get('mode'));
    wanted = !clashes();
  }
  if (wanted === on) return;
  on = wanted;
  const win = remote().getCurrentWindow();
  if (on) {
    clearBackground();
    win.setBackgroundMaterial('mica');
  } else {
    win.setBackgroundMaterial('none');
    setNativeTheme('system');
    AppEnv.themes.saveWindowBackground();
  }
  document.body.classList.toggle(CLASS, on);
}

module.exports = {
  supported,
  chosen,
  choose(on) {
    config.set('mica', on);
    if (on) config.set('colorTheme', DEFAULT);
  },
  paused: () => supported() && chosen() && clashes(),

  activate() {
    active = true;
    apply();
    const sub = AppEnv.themes.onDidChangeActiveThemes(clearBackground);
    const keys = THEME_KEYS.map(key => AppEnv.config.onDidChange(key, apply));
    disposers = [() => sub.dispose(), config.watch(['mica', 'mode', 'colorTheme'], apply), ...keys.map(k => () => k.dispose())];
  },

  // Runs once the app has booted, which paints the window one more time.
  start: clearBackground,

  deactivate() {
    active = false;
    disposers.forEach(d => d());
    disposers = [];
    if (!on) return;
    on = false;
    document.body.classList.remove(CLASS);
    remote().getCurrentWindow().setBackgroundMaterial('none');
    setNativeTheme('system');
  },
};
