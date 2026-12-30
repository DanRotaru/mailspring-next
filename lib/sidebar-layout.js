// Order and visibility of the folders and the navigation buttons in the sidebar.
//
// As with the top bar (lib/toolbar-layout.js) nothing is moved in the page; a
// generated stylesheet arranges it. Items are recognized by their image, since
// their names are translated.
const { AccountStore, CategoryStore, FocusedPerspectiveStore, Label } = require('mailspring-exports');
const config = require('./config');
const cog = require('./cog');
const { mergeOrder } = require('./toolbar-layout');

const SHEET = 'mailspring-next:sidebar';

const FOLDERS = [
  { id: 'inbox', title: 'Inbox', icon: 'inbox', image: 'inbox' },
  { id: 'unread', title: 'Unread', icon: 'unread', image: 'unread' },
  { id: 'starred', title: 'Starred', icon: 'star', image: 'starred' },
  { id: 'snoozed', title: 'Snoozed', icon: 'snoozed', image: 'snoozed' },
  { id: 'reminders', title: 'Reminders', icon: 'reminders', image: 'reminders' },
  { id: 'important', title: 'Important', icon: 'important', image: 'important' },
  { id: 'sent', title: 'Sent Mail', icon: 'sent', image: 'sent' },
  { id: 'archive', title: 'Archive', icon: 'archive', image: 'archive' },
  { id: 'all', title: 'All Mail', icon: 'folder', image: 'folder' }, // it has no image of its own
  { id: 'spam', title: 'Spam', icon: 'spam', image: 'spam' },
  { id: 'trash', title: 'Trash', icon: 'trash', image: 'trash' },
  { id: 'drafts', title: 'Drafts', icon: 'drafts', image: 'drafts' },
];

// A section of its own below the folders, so it can be hidden but not moved.
const LABELS = { id: 'labels', title: 'Labels', icon: 'label', fixed: true };

const NAVIGATION = [
  { id: 'mail', title: 'Mail', icon: 'inbox', image: 'inbox' },
  { id: 'calendar', title: 'Calendar', icon: 'calendar', image: 'ic-calendar-month' },
  { id: 'contacts', title: 'Contacts', icon: 'people', image: 'people' },
  { id: 'activity', title: 'Activity', icon: 'activity', image: 'icon-toolbar-activity' },
  { id: 'views', title: 'Views', icon: 'plugins', image: 'plugins' },
  { id: 'preferences', title: 'Preferences', icon: 'settings', image: 'settings' },
];

const SIDES = {
  folderOrder: { items: FOLDERS, hidden: 'foldersHidden' },
  navOrder: { items: NAVIGATION, hidden: 'navHidden' },
};
const KEYS = ['folderOrder', 'foldersHidden', 'navOrder', 'navHidden'];

const SECTIONS = '.column-RootSidebar .account-sidebar-sections > .outline-view';
const TREE = `${SECTIONS}:first-child > [role="tree"]`;
const folder = item => `body ${TREE} > [role="treeitem"]:has(> .item-container .icon img[src*="/${item.image}@"])`;
const nav = (item, state = '') => `body .nav-rail .nav-rail-item${state}:has(img[src*="/${item.image}@"])`;

function entries(side) {
  const { items, hidden } = SIDES[side];
  const off = config.get(hidden);
  const list = mergeOrder(items, config.get(side)).map(id => {
    const item = { ...items.find(i => i.id === id), hidden: off.includes(id) };
    if (id === 'preferences' && cog.isOn()) item.title = 'Theme settings';
    return item;
  });
  return side === 'folderOrder' ? [...list, { ...LABELS, hidden: off.includes(LABELS.id) }] : list;
}

// After the folders comes one section per account. Only Gmail has labels there;
// for other accounts it holds their own folders, which have to stay.
function labelRules() {
  if (!config.get('foldersHidden').includes(LABELS.id)) return [];
  return FocusedPerspectiveStore.sidebarAccountIds()
    .map(id => AccountStore.accountForId(id))
    .filter(Boolean)
    .map((account, idx) =>
      CategoryStore.getInboxCategory(account) instanceof Label
        ? `body ${SECTIONS}:nth-child(${idx + 2}) { display: none !important; }`
        : null
    )
    .filter(Boolean);
}

function folderRules() {
  const list = entries('folderOrder').filter(i => !i.fixed);
  const rules = list.filter(i => i.hidden).map(i => `${folder(i)} { display: none; }`);
  if (!config.get('folderOrder').length) return rules;
  // Folders this list doesn't know, from plugins, stay below the others.
  rules.push(
    `body ${TREE} { display: flex; flex-direction: column; }`,
    `body ${TREE} > [role="treeitem"] { order: ${list.length}; }`,
    ...list.map((item, idx) => `${folder(item)} { order: ${idx}; }`)
  );
  return rules;
}

function navRules() {
  const list = entries('navOrder');
  // Mail only hides while it is open, or there would be no way back to it.
  const rules = list.filter(i => i.hidden).map(i => `${nav(i, i.id === 'mail' ? '.active' : '')} { display: none; }`);
  // The line above Views and the custom views goes with them.
  if (list.find(i => i.id === 'views').hidden) {
    rules.push('body .nav-rail .nav-rail-section:not(:has(.view-icon))::before { display: none; }');
  }
  if (!config.get('navOrder').length) return rules;
  // The buttons come in three groups, which have to dissolve to mix.
  rules.push(
    'body .nav-rail > div, body .nav-rail .nav-rail-section { display: contents !important; }',
    'body .nav-rail .nav-rail-section::before { display: none; }',
    // Custom views go with the Views button.
    `body .nav-rail .nav-rail-item { order: ${list.findIndex(i => i.id === 'views')} !important; }`,
    ...list.map((item, idx) => `${nav(item)} { order: ${idx} !important; }`)
  );
  // Preferences keeps to the far end as long as it is the last one.
  const last = list[list.length - 1];
  if (last.id === 'preferences') {
    rules.push(
      `${nav(last).replace('body', 'body:not(.next-nav-docked)')} { margin-top: auto; }`,
      `${nav(last).replace('body', 'body.next-nav-docked:not(.next-sidebar-strip)')} { margin-left: auto; }`
    );
  }
  return rules;
}

let applied = null;

function apply() {
  const css = [...folderRules(), ...labelRules(), ...navRules()].join('\n');
  if (css === applied) return; // the stores below report a lot
  applied = css;
  AppEnv.styles.addStyleSheet(css, { sourcePath: SHEET, priority: 2 });
}

let disposers = [];

module.exports = {
  entries,
  setOrder(side, ids) {
    config.set(side, ids.filter(id => id !== LABELS.id));
  },
  setHidden(side, id, hide) {
    const key = SIDES[side].hidden;
    const others = config.get(key).filter(other => other !== id);
    config.set(key, hide ? [...others, id] : others);
  },
  isDefault: () => KEYS.every(key => config.isDefault(key)),
  reset() {
    KEYS.forEach(key => config.reset(key));
  },

  start() {
    apply();
    const stores = [AccountStore, CategoryStore, FocusedPerspectiveStore];
    disposers = [config.watch(KEYS, apply), ...stores.map(s => s.listen(apply))];
  },
  deactivate() {
    disposers.forEach(d => d());
    disposers = [];
    applied = null;
    const sheet = AppEnv.styles.styleElementsBySourcePath[SHEET];
    if (sheet) AppEnv.styles.removeStyleElement(sheet);
  },
};
