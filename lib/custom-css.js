// The user's own CSS, applied after everything else in every window.
const config = require('./config');

const SHEET = 'mailspring-next:custom';
let unwatch = null;

function remove() {
  const sheet = AppEnv.styles.styleElementsBySourcePath[SHEET];
  if (sheet) AppEnv.styles.removeStyleElement(sheet);
}

function apply() {
  const css = config.get('customCss');
  if (!config.get('customCssEnabled') || !css.trim()) return remove();
  AppEnv.styles.addStyleSheet(css, { sourcePath: SHEET, priority: 1000 });
}

module.exports = {
  // How many rules the browser understood; it silently drops the rest.
  countRules(css) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return sheet.cssRules.length;
  },
  toggle() {
    config.set('customCssEnabled', !config.get('customCssEnabled'));
  },
  activate() {
    apply();
    unwatch = config.watch(['customCss', 'customCssEnabled'], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    remove();
  },
};
