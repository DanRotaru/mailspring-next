// The color themes: the light and dark palettes, moved to another hue.
//
// `styles` and `dark` are the default theme. scripts/themes.js writes the others
// to `themes/<id>/<light|dark>` from the values here, so run it after a change.
const DEFAULT = 'default';

// `chroma` is how colorful the surfaces are, from 0 (gray).
const THEMES = [
  { id: 'gray', title: 'Gray', hue: 0, chroma: 0 },
  { id: 'slate', title: 'Slate', hue: 255, chroma: 0.02 },
  { id: 'red', title: 'Red', hue: 20, chroma: 0.042 },
  { id: 'orange', title: 'Orange', hue: 52, chroma: 0.04 },
  { id: 'yellow', title: 'Yellow', hue: 95, chroma: 0.036 },
  { id: 'green', title: 'Green', hue: 152, chroma: 0.036 },
  { id: 'teal', title: 'Teal', hue: 200, chroma: 0.036 },
  { id: 'blue', title: 'Blue', hue: 250, chroma: 0.044 },
  { id: 'indigo', title: 'Indigo', hue: 278, chroma: 0.052 },
  { id: 'purple', title: 'Purple', hue: 308, chroma: 0.048 },
  { id: 'pink', title: 'Pink', hue: 350, chroma: 0.044 },
];

// Each token's lightness, and its share of the theme's chroma. Names are the
// LESS variables of the two default palettes; what is missing here stays as it is there.
const TOKENS = {
  light: {
    'zinc-50': [0.98, 0.2],
    'zinc-100': [0.95, 0.5],
    'zinc-200': [0.9, 0.7],
    'zinc-300': [0.85, 0.85],
    'zinc-400': [0.69, 1],
    'zinc-500': [0.5, 1],
    'zinc-600': [0.43, 1],
    'zinc-700': [0.36, 0.9],
    'zinc-800': [0.27, 0.8],
    'zinc-900': [0.21, 0.7],
    'zinc-950': [0.15, 0.5],
    'm-canvas': [0.97, 0.35],
    'm-sidebar': [0.965, 0.4],
    'm-chrome': [0.93, 0.8],
    'm-list': [0.99, 0.12],
  },
  dark: {
    'zinc-50': [0.985, 0.1],
    'zinc-100': [0.967, 0.15],
    'zinc-200': [0.92, 0.25],
    'zinc-300': [0.87, 0.4],
    'zinc-400': [0.73, 0.6],
    'zinc-500': [0.57, 0.8],
    'zinc-600': [0.48, 0.9],
    'zinc-700': [0.42, 1],
    'zinc-800': [0.335, 1],
    'zinc-900': [0.27, 1],
    'zinc-950': [0.2, 0.9],
    'm-canvas': [0.225, 0.95],
    'm-sidebar': [0.225, 0.95],
    'm-elevated': [0.28, 1],
    'm-list': [0.24, 1],
    'm-input-bg': [0.24, 1],
    'm-fg-subtle': [0.72, 0.6],
  },
};

// The default theme's colors that are needed outside the stylesheets.
const DEFAULTS = {
  light: { chrome: '#f4f4f5', list: '#ffffff', surface: '#ffffff', line: '#d4d4d8' },
  dark: { chrome: '#09090b', list: '#131316', surface: '#18181b', line: '#3f3f46' },
};

// OKLCH, so that every hue looks equally light at the same lightness.
function toRgb(l, chroma, hue) {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

function toHex(l, chroma, hue) {
  let rgb = toRgb(l, chroma, hue);
  // Colors a screen cannot show become less colorful, not lighter or darker.
  for (let c = chroma; c > 0 && rgb.some(v => v < 0 || v > 1); c -= 0.001) rgb = toRgb(l, c, hue);
  const channel = v => {
    const x = Math.min(1, Math.max(0, v));
    return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
  };
  return `#${rgb.map(v => channel(v).toString(16).padStart(2, '0')).join('')}`;
}

function palette(id, mode) {
  const { hue, chroma } = THEMES.find(t => t.id === id);
  const colors = {};
  for (const [name, [l, share]] of Object.entries(TOKENS[mode])) colors[name] = toHex(l, chroma * share, hue);
  return colors;
}

module.exports = {
  DEFAULT,
  THEMES,
  palette,
  // For the pictures in the settings, and for picking readable colors.
  preview(id, mode) {
    if (id === DEFAULT) return DEFAULTS[mode];
    const colors = palette(id, mode);
    return {
      chrome: colors[mode === 'dark' ? 'zinc-950' : 'm-chrome'],
      list: colors['m-list'],
      surface: mode === 'dark' ? colors['zinc-900'] : '#ffffff',
      line: colors[mode === 'dark' ? 'zinc-700' : 'zinc-300'],
    };
  },
};
