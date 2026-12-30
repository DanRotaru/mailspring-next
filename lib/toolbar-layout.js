// Order and visibility of the top bar's buttons.
//
// The buttons belong to a dozen Mailspring components, so they are left where
// they are and arranged with a generated stylesheet. Selectors go by image or
// class name: titles are translated.
const config = require('./config');
const cog = require('./cog');

const SHEET = 'mailspring-next:toolbar';
const LEFT = '.toolbar-RootSidebar';
const RIGHT = ['.toolbar-MessageList', '.thread-list-vertical .sheet-toolbar'];

const EMAIL_OPEN = ':has(.message-toolbar-items > *)';

const button = image => `.btn-toolbar:has(> img[src*="${image}"])`;

// `sometimes` marks buttons that only certain threads or accounts have. It is
// true, or a selector where `match` can't be used inside :has(). `always` marks
// the ones that stay when no email is open.
const LEFT_ITEMS = [
  { id: 'account', title: 'Switch account', icon: 'chevrons-up-down', match: '.next-button-account' },
  { id: 'sidebar', title: 'Collapse sidebar', icon: 'panel-left', match: '.next-button-sidebar' },
  { id: 'compose', title: 'Compose', icon: 'compose', match: '.item-compose' },
  { id: 'activity', title: 'Activity', icon: 'bell', match: '.toolbar-activity' },
  { id: 'refresh', title: 'Refresh', icon: 'refresh', match: '.next-button-refresh' },
];

const RIGHT_ITEMS = [
  { id: 'archive', title: 'Archive', icon: 'archive', match: button('toolbar-archive') },
  { id: 'spam', title: 'Mark as spam', icon: 'spam', match: `.btn-toolbar:has(> img[src*="toolbar-spam"], > img[src*="toolbar-not-spam"])` },
  { id: 'trash', title: 'Move to trash', icon: 'trash', match: button('toolbar-trash') },
  { id: '|1' },
  { id: 'star', title: 'Star', icon: 'star', match: button('toolbar-star') },
  { id: 'unread', title: 'Mark as read or unread', icon: 'mark-unread', match: button('toolbar-markas') },
  { id: '|2' },
  { id: 'move', title: 'Move to folder', icon: 'folder', match: button('toolbar-movetofolder') },
  { id: 'label', title: 'Apply label', icon: 'label', match: button('toolbar-tag'), sometimes: 'img[src*="toolbar-tag"]' },
  { id: 'share', title: 'Share', icon: 'share', match: '.thread-sharing-button', sometimes: true },
  { id: 'snooze', title: 'Snooze', icon: 'snoozed', match: '.snooze-button', sometimes: true },
  { id: 'reminder', title: 'Remind me', icon: 'reminders', match: '.send-reminders-toolbar-button', sometimes: true },
  { id: 'github', title: 'Open on GitHub', icon: 'preview', match: '.btn-view-on-github', sometimes: true },
  { id: 'next', title: 'Next email', icon: 'chevron-down', match: '.message-toolbar-arrow.down', sometimes: true },
  { id: 'previous', title: 'Previous email', icon: 'chevron-up', match: '.message-toolbar-arrow.up', sometimes: true },
  { id: 'details', title: 'Contact panel', icon: 'panel-right', match: '.mode-toggle', sometimes: true },
  { id: 'mode', title: 'Light or dark mode', icon: 'moon', match: '.next-button-mode', always: true },
  // Without this one there would be no way back to the settings.
  { id: 'settings', title: 'Theme settings', icon: 'sliders', match: '.next-button-settings', always: true, locked: true },
  { id: 'menu', title: 'Application menu', icon: 'menu', match: '.toolbar-menu-control', always: true },
];

const SIDES = {
  toolbarLeft: LEFT_ITEMS,
  toolbarRight: RIGHT_ITEMS,
};

const isDivider = id => id.startsWith('|');
const unique = list => list.filter((id, i) => list.indexOf(id) === i);

// The saved order, with buttons it doesn't know yet after their usual neighbor.
function mergeOrder(items, saved) {
  if (!saved.length) return items.map(i => i.id);
  const ids = unique(saved.filter(id => isDivider(id) || items.some(i => i.id === id)));
  items.forEach((item, idx) => {
    if (isDivider(item.id) || ids.includes(item.id)) return;
    const before = items.slice(0, idx).reverse().find(i => ids.includes(i.id));
    ids.splice(before ? ids.indexOf(before.id) + 1 : 0, 0, item.id);
  });
  return ids;
}
const orderOf = side => mergeOrder(SIDES[side], config.get(side));

function entries(side) {
  const hidden = config.get('toolbarHidden');
  // These two are only up here if the settings say so.
  const elsewhere = {
    account: config.get('accountPosition') !== 'header',
    settings: cog.replacesButton(),
  };
  const ids = orderOf(side).filter(id => !elsewhere[id]);
  return ids.map(id => {
    const item = SIDES[side].find(i => i.id === id) || {};
    return isDivider(id)
      ? { id, title: 'Divider', divider: true }
      : { ...item, hidden: !item.locked && hidden.includes(id) };
  });
}

const orderRule = (scopes, item, order) =>
  `${scopes.map(s => `body ${s} ${item.match}`).join(', ')} { order: ${order} !important; }`;

function rulesForLeft() {
  const list = entries('toolbarLeft');
  const rules = [`body ${LEFT} .item-spacer { display: none; }`];
  list.forEach((item, idx) => rules.push(orderRule([LEFT], item, idx + 1)));
  return rules;
}

// A divider is drawn by the button after it. Where that button may be missing,
// the next one takes over. `when` narrows it down to bars in a certain state.
function dividerRules(list, idx, when) {
  const rules = [];
  const missing = [];
  for (const item of list.slice(idx + 1)) {
    if (item.divider) break;
    if (item.hidden) continue;
    const absent = missing.map(m => `:not(:has(${m}))`).join('');
    const scopes = RIGHT.map(s => `body ${s}${when}${absent} ${item.match}`);
    rules.push(
      `${scopes.join(', ')} { position: relative; margin-left: 9px !important; overflow: visible; }`,
      `${scopes.map(s => `${s}::before`).join(', ')} { content: ''; position: absolute; left: -5px; top: 8px; bottom: 8px; width: 1px; background: var(--next-divider); pointer-events: none; }`
    );
    if (!item.sometimes) break;
    missing.push(item.sometimes === true ? item.match : item.sometimes);
  }
  return rules;
}

function rulesForRight() {
  const list = entries('toolbarRight');
  const rules = [];
  let shown = false;
  let always = false;
  list.forEach((item, idx) => {
    if (item.divider) {
      // With only an email's buttons before it, it goes when they do.
      if (shown) rules.push(...dividerRules(list, idx, always ? '' : EMAIL_OPEN));
      return;
    }
    // Some of these also sit in the thread list's or contact panel's bar.
    rules.push(orderRule(['.sheet-toolbar'], item, 200 + idx));
    if (item.hidden) return;
    shown = true;
    if (item.always) always = true;
  });
  return rules;
}

function hiddenRules() {
  return ['toolbarLeft', 'toolbarRight'].flatMap(side => {
    const scopes = side === 'toolbarLeft' ? [LEFT] : [...RIGHT, '.item-container >'];
    return entries(side)
      .filter(i => i.hidden)
      .map(i => `${scopes.map(s => `body .sheet-toolbar-container ${s} ${i.match}, body ${s} ${i.match}`).join(', ')} { display: none !important; }`);
  });
}

function apply() {
  const css = [...rulesForLeft(), ...rulesForRight(), ...hiddenRules()].join('\n');
  AppEnv.styles.addStyleSheet(css, { sourcePath: SHEET, priority: 2 });
}

let unwatch = null;

module.exports = {
  mergeOrder,
  entries,

  setOrder(side, ids) {
    config.set(side, ids);
  },
  setHidden(side, id, hide) {
    const others = config.get('toolbarHidden').filter(other => other !== id);
    config.set('toolbarHidden', hide ? [...others, id] : others);
  },
  addDivider() {
    const ids = orderOf('toolbarRight');
    let n = 1;
    while (ids.includes(`|${n}`)) n += 1;
    ids.splice(1, 0, `|${n}`);
    config.set('toolbarRight', ids);
  },
  isDefault: () => ['toolbarLeft', 'toolbarRight', 'toolbarHidden'].every(name => config.isDefault(name)),
  reset() {
    ['toolbarLeft', 'toolbarRight', 'toolbarHidden'].forEach(name => config.reset(name));
  },

  start() {
    apply();
    unwatch = config.watch(['toolbarLeft', 'toolbarRight', 'toolbarHidden', 'accountPosition', ...cog.KEYS], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    const sheet = AppEnv.styles.styleElementsBySourcePath[SHEET];
    if (sheet) AppEnv.styles.removeStyleElement(sheet);
  },
};
