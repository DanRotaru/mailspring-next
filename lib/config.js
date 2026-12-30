// Every setting lives under `nextTheme` in Mailspring's config.json, so it is
// shared by all windows and survives theme updates.
const NAMESPACE = 'nextTheme';
const colorThemes = require('./color-themes');

const ACCENTS = [
  { id: 'blue', title: 'Blue', light: '#2563eb', dark: '#3b82f6' },
  { id: 'violet', title: 'Violet', light: '#7c3aed', dark: '#8b5cf6' },
  { id: 'rose', title: 'Rose', light: '#e11d48', dark: '#f43f5e' },
  { id: 'orange', title: 'Orange', light: '#c2410c', dark: '#ea580c' },
  { id: 'green', title: 'Green', light: '#15803d', dark: '#16a34a' },
  { id: 'zinc', title: 'Zinc', light: '#3f3f46', dark: '#71717a' },
];

const strings = (title, value = []) => ({ type: 'array', default: value, items: { type: 'string' }, title });

const SCHEMA = {
  type: 'object',
  properties: {
    mode: { type: 'string', default: 'light', enum: ['light', 'dark', 'system'], title: 'Appearance' },
    colorTheme: {
      type: 'string',
      default: colorThemes.DEFAULT,
      enum: [colorThemes.DEFAULT, ...colorThemes.THEMES.map(t => t.id)],
      title: 'Theme',
    },
    accent: { type: 'string', default: 'blue', enum: [...ACCENTS.map(a => a.id), 'custom'], title: 'Accent color' },
    accentCustom: { type: 'string', default: '#0ea5e9', title: 'Custom accent color' },
    mica: { type: 'boolean', default: true, title: 'Mica theme' },
    tooltips: { type: 'boolean', default: true, title: 'Modern tooltips' },
    iconPack: {
      type: 'string',
      default: 'lucide',
      enum: ['lucide', 'tabler', 'phosphor', 'heroicons'],
      title: 'Icon pack',
    },
    avatars: { type: 'boolean', default: true, title: 'Show sender avatars' },
    onlineAvatars: { type: 'boolean', default: true, title: 'Look up photos and logos online' },
    squareAvatars: { type: 'boolean', default: false, title: 'Rounded-square avatars' },
    avatarPosition: { type: 'string', default: 'top', enum: ['top', 'center'], title: 'Avatar position in the email list' },
    navigation: { type: 'string', default: 'combined', enum: ['separate', 'combined', 'hidden'], title: 'Navigation' },
    sidebarCollapsed: { type: 'boolean', default: true, title: 'Collapse the folder sidebar' },
    accountPosition: { type: 'string', default: 'bottom', enum: ['top', 'bottom', 'header'], title: 'Account switcher position' },
    accountType: { type: 'string', default: 'icon', enum: ['arrows', 'initials', 'icon'], title: 'Account switcher type' },
    sidebarHover: { type: 'string', default: 'tooltips', enum: ['expand', 'tooltips'], title: 'Collapsed sidebar on hover' },
    composePrimary: { type: 'boolean', default: false, title: 'Highlight the Compose button' },
    subjectInToolbar: { type: 'boolean', default: false, title: 'Email title in the top bar' },
    wideSearch: { type: 'boolean', default: true, title: 'Wide search field' },
    hideSearchEmail: { type: 'boolean', default: true, title: 'Hide the email in the search field' },
    unsubscribePosition: { type: 'string', default: 'bottom', enum: ['top', 'bottom', 'hide'], title: 'Unsubscribe link' },
    translationPosition: { type: 'string', default: 'bottom', enum: ['top', 'bottom', 'hide'], title: 'Translation bar' },
    toolbarLeft: strings('Order of the buttons over the sidebar'), // empty means the order in lib/toolbar-layout.js
    // Buttons missing here, like the theme settings, go after their usual neighbor.
    toolbarRight: strings('Order of the buttons over the email', [
      'archive',
      'star',
      'unread',
      'spam',
      'trash',
      'move',
      'label',
      'share',
      'snooze',
      'reminder',
      'github',
      'next',
      'previous',
      'details',
      'mode',
      'menu',
    ]),
    toolbarHidden: strings('Hidden top bar buttons', [
      'snooze',
      'reminder',
      'github',
      'share',
      'label',
      'details',
      'archive',
    ]),
    folderChevron: { type: 'boolean', default: false, title: 'Chevron on folders under the pointer' },
    folderChevronMove: { type: 'boolean', default: true, title: 'The chevron moves the icon and name over' },
    folderOrder: strings('Order of the folders', [
      'inbox',
      'unread',
      'starred',
      'snoozed',
      'reminders',
      'important',
      'sent',
      'archive',
      'all',
      'spam',
      'trash',
      'drafts',
    ]),
    foldersHidden: strings('Hidden folders', ['reminders', 'snoozed', 'important', 'labels']),
    cogOpensTheme: { type: 'boolean', default: true, title: 'The cog opens the theme settings' },
    navOrder: strings('Order of the navigation buttons'),
    navHidden: strings('Hidden navigation buttons', ['views', 'contacts']),
    // Kept by lib/uninstall.js while the theme is selected, empty otherwise.
    systemThemes: strings("Mailspring's own light and dark theme"),
    customCss: { type: 'string', default: '', title: 'Custom CSS' },
    customCssEnabled: { type: 'boolean', default: true, title: 'Use custom CSS' },
  },
};

// '0AF', '#0af' and '#00aaff' all give '#00aaff'; anything else gives null.
function parseHex(text) {
  const digits = String(text).trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(digits)) return `#${digits.replace(/./g, '$&$&')}`;
  return /^[0-9a-f]{6}$/.test(digits) ? `#${digits}` : null;
}

module.exports = {
  ACCENTS,
  ALL: Object.keys(SCHEMA.properties),
  parseHex,
  install() {
    AppEnv.config.setSchema(NAMESPACE, SCHEMA);
  },
  get(name) {
    const prop = SCHEMA.properties[name];
    const value = AppEnv.config.get(`${NAMESPACE}.${name}`);
    if (value === undefined || value === null) return prop.default;
    if (name === 'accentCustom') return parseHex(value) || prop.default;
    if (prop.type === 'array' && !Array.isArray(value)) return prop.default;
    return prop.enum && !prop.enum.includes(value) ? prop.default : value;
  },
  set(name, value) {
    AppEnv.config.set(`${NAMESPACE}.${name}`, value);
  },
  // For the lists. The order only matters in those that hold one.
  isDefault(name) {
    const text = list => JSON.stringify(name.endsWith('Hidden') ? [...list].sort() : list);
    return text(this.get(name)) === text(SCHEMA.properties[name].default);
  },
  reset(name) {
    this.set(name, SCHEMA.properties[name].default);
  },
  // Returns a function that stops listening.
  watch(names, callback) {
    const subs = names.map(n => AppEnv.config.onDidChange(`${NAMESPACE}.${n}`, callback));
    return () => subs.forEach(s => s.dispose());
  },
};
