// The tray icon in the taskbar's color, on Windows.
//
// Mailspring picks a light or dark icon after the app's native theme. Mica
// (lib/mica.js) sets that to the theme's own mode, which left a dark icon on a
// dark taskbar. Windows has a separate setting for the taskbar, so ask for that.
const PLUGIN = 'system-tray';

let store = null;
let original = null;
let timer = null;

const suffix = () =>
  window.require('@electron/remote').nativeTheme.shouldUseDarkColorsForSystemIntegratedUI ? '-dark' : '';

// The plugin starts a moment after the window.
function attach(tries) {
  const plugin = AppEnv.packages.active[PLUGIN];
  store = (plugin && require(`${plugin.directory}/${plugin.json.main}`).store) || null;
  if (!store) {
    if (tries > 0) timer = setTimeout(() => attach(tries - 1), 500);
    return;
  }
  if (typeof store._dark !== 'function' || typeof store._updateIcon !== 'function') {
    store = null;
    return;
  }
  original = store._dark;
  store._dark = suffix;
  store._updateIcon();
}

module.exports = {
  start() {
    if (process.platform === 'win32') attach(20);
  },
  deactivate() {
    clearTimeout(timer);
    if (!store) return;
    store._dark = original;
    store._updateIcon();
    store = null;
  },
};
