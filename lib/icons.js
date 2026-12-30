// Icon packs are published to the stylesheets as CSS variables (--ni-<name>),
// so changing pack replaces one <style> tag and nothing has to re-render.
const config = require('./config');
const PACKS = require('./icon-packs');

const SHEET = 'mailspring-next:icons';
let unwatch = null;

const dataUrl = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

function apply() {
  const pack = PACKS.find(p => p.id === config.get('iconPack')) || PACKS[0];
  const vars = Object.keys(pack.icons).map(name => `--ni-${name}: ${dataUrl(pack.icons[name])};`);
  AppEnv.styles.addStyleSheet(`:root {\n${vars.join('\n')}\n}`, { sourcePath: SHEET, priority: 2 });
}

const Icon = ({ name, pack, size = 16, className = '' }) => {
  const { React } = require('mailspring-exports'); // not loadable yet when this file first runs
  const from = pack && PACKS.find(p => p.id === pack);
  return React.createElement('span', {
    className: `next-icon ${className}`,
    'aria-hidden': 'true',
    style: { '--ni': from ? dataUrl(from.icons[name]) : `var(--ni-${name})`, '--ni-size': `${size}px` },
  });
};

module.exports = {
  PACKS,
  Icon,
  activate() {
    apply();
    unwatch = config.watch(['iconPack'], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    const el = AppEnv.styles.styleElementsBySourcePath[SHEET];
    if (el) AppEnv.styles.removeStyleElement(el);
  },
};
