// Controls that are bound to a setting. Any number of them can show the same one.
const { themes, accents, packs, lists } = window.NEXT;
const { theme } = window;
const $ = (selector, from = document) => from.querySelector(selector);
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (key.startsWith('--')) node.style.setProperty(key, value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter(Boolean));
  return node;
}

const icon = name => el('i', { className: 'icon', 'aria-hidden': 'true', '--ni': `var(--ni-${name})` });
const packIcon = (pack, name) => el('i', { className: 'icon', '--ni': theme.maskUrl(pack.icons[name]) });

const THEMES = themes.map(({ id, title }) => ({ id, title }));
const MODES = [
  { id: 'light', title: 'Light', icon: 'sun' },
  { id: 'dark', title: 'Dark', icon: 'moon' },
  { id: 'system', title: 'System', icon: 'monitor' },
];
const PREVIEW = ['inbox', 'star', 'sent', 'archive', 'trash', 'settings'];

// Runs now and after every change.
function follow(update) {
  theme.onChange(update);
  update();
}

const read = name => (name === 'mica' ? theme.hasMica() : theme.state[name]);

function toggle(name, label) {
  const input = el('input', { type: 'checkbox', className: 'switch', 'aria-label': label });
  input.addEventListener('change', () => theme.set({ [name]: input.checked }));
  follow(() => (input.checked = read(name)));
  return input;
}

let groups = 0;
// `render` returns what an option looks like; the radio itself is invisible on top of it.
function choices(name, label, className, options, render = o => el('span', { textContent: o.title })) {
  const group = `choice-${(groups += 1)}`;
  const inputs = options.map(o => {
    const input = el('input', { type: 'radio', name: group, value: o.id, 'aria-label': o.title });
    input.addEventListener('change', () => theme.set({ [name]: o.id }));
    return input;
  });
  follow(() => inputs.forEach(input => (input.checked = input.value === theme.state[name])));
  return el(
    'div',
    { className, role: 'radiogroup', 'aria-label': label },
    ...options.map((o, i) => el('label', { title: className === 'swatches' ? o.title : '' }, inputs[i], render(o)))
  );
}

function themeDot(id) {
  const dot = el('span', { className: 'dot square' });
  follow(() => {
    const colors = themes.find(t => t.id === id)[theme.isDark() ? 'dark' : 'light'];
    dot.style.background = colors.selected;
    dot.style.borderColor = colors['fg-subtle'];
  });
  return dot;
}
const accentDot = accent => {
  const dot = el('span', { className: `dot${accent.id === 'custom' ? ' any' : ''}` });
  if (accent.id !== 'custom') follow(() => (dot.style.background = accent[theme.isDark() ? 'dark' : 'light']));
  return dot;
};
const packPreview = pack => el('span', { className: 'pack-preview', 'aria-hidden': 'true' }, ...PREVIEW.map(name => packIcon(pack, name)));

const modeChoices = () => choices('mode', 'Color mode', 'segments', MODES, o => el('span', {}, icon(o.icon), o.title));
const accentChoices = () => choices('accent', 'Accent color', 'swatches', [...accents, { id: 'custom', title: 'Custom color' }], accentDot);

function cssEditor() {
  const area = el('textarea', { className: 'css', rows: 8, spellcheck: false, 'aria-label': 'Custom CSS' });
  area.addEventListener('input', () => theme.set({ customCss: area.value }));
  follow(() => {
    if (area.value !== theme.state.customCss) area.value = theme.state.customCss;
  });
  return area;
}

// <span data-control="..."> in the page becomes that control.
const CONTROLS = {
  mode: modeChoices,
  colorTheme: () => choices('colorTheme', 'Theme', 'swatches', THEMES, o => themeDot(o.id)),
  accent: accentChoices,
  iconPack: () => choices('iconPack', 'Icon pack', 'segments', packs),
  css: cssEditor,
  themeMenu: () => choices('colorTheme', 'Theme', 'menu-options two', THEMES, o => el('span', {}, themeDot(o.id), o.title)),
  packMenu: () => choices('iconPack', 'Icon pack', 'menu-options', packs, p => el('span', {}, p.title, packPreview(p))),
};
$$('[data-control]').forEach(slot => slot.replaceWith(CONTROLS[slot.dataset.control]()));
$$('[data-setting]').forEach(slot => slot.replaceWith(toggle(slot.dataset.setting, slot.closest('label').textContent.trim())));
$$('i[data-icon]').forEach(slot => slot.replaceWith(icon(slot.dataset.icon)));
