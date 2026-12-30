// The window that shows the theme. Every setting ends up here, as a data attribute for the
// stylesheet or as another list of buttons.
const mail = $('#mail');
const reader = $('.reader', mail);
const threads = $('.threads', mail);
const ACCOUNT = 'hello@dan13.me';
const REPO = 'https://github.com/DanRotaru/mailspring-next';

const box = { folder: 'inbox', open: 'hello', search: '', details: false, archiveOpen: false };

// Newest first: today's times, then the days before. Older dates keep the order they are written in.
const minutes = article => {
  const [hour, minute] = article.dataset.time.split(':').map(Number);
  return minute === undefined ? -1 : hour * 60 + minute;
};
const DAYS = ['Yesterday', 'Tue', 'Mon'];
const day = article => (DAYS.includes(article.dataset.time) ? DAYS.indexOf(article.dataset.time) : DAYS.length);
const newestFirst = (a, b) => minutes(b) - minutes(a) || day(a) - day(b);

// Buttons that belong to an email, not to a bar
const action = (id, title, iconName) => {
  const button = el('button', { type: 'button', 'aria-label': title, title }, icon(iconName));
  button.dataset.do = id;
  button.dataset.label = title;
  return button;
};
// The one icon that is not in the packs
const BULB = theme.maskUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M15.500 14.500a6 6 0 1 0-7 0c.6.500.5 1.500.5 3.500h6c0-2 0-3 .5-3.500Z"/></svg>'
);

const emails = $$('article', reader).sort(newestFirst).map(article => {
  const { id, from, initials, hue, time, snippet, photo, email, place = 'inbox', label: tag } = article.dataset;
  const subject = $('h2', article).textContent;
  const avatar = () => el('span', { className: `avatar${photo ? ' photo' : ''}`, '--photo': photo && PHOTOS[photo], '--hue': hue, textContent: initials, 'aria-hidden': 'true' });
  const header = el(
    'header',
    {},
    avatar(),
    el('span', { className: 'who' }, el('span', { className: 'from', textContent: from }), el('small', { textContent: email ? `${email}, to you` : 'To: you' })),
    el('span', { className: 'time', textContent: time }),
    el('span', { className: 'reply' }, action('reply-all', 'Reply to all', 'reply-all'), action('reply-menu', 'More ways to reply', 'chevron-down'))
  );
  const bulb = action('lights', 'Show the original colors', 'preview');
  $('.icon', bulb).style.setProperty('--ni', BULB);
  const title = el(
    'div',
    { className: 'subject-row' },
    $('h2', article),
    el('span', { className: 'badge' }),
    el('span', { className: 'thread-tools' }, action('print', 'Print', 'print'), bulb, action('popout', 'Open in a new window', 'popout'))
  );
  article.replaceChildren(title, el('div', { className: 'message' }, header, $('.body', article)));
  const row = el(
    'button',
    { type: 'button', className: 'thread list-item' },
    avatar(),
    el('span', { className: 'from participants', textContent: from }),
    el('span', { className: 'time timestamp', textContent: time }),
    el('span', { className: 'subject', textContent: subject }),
    el('span', { className: 'snippet', textContent: snippet }),
    el('span', { className: 'sr mark' })
  );
  row.addEventListener('click', () => openEmail(id));
  threads.append(row);
  return { id, from, snippet, subject, article, row, unread: 'unread' in article.dataset, starred: 'starred' in article.dataset, place, tag };
});
const nothing = el('p', { className: 'nothing' });
reader.prepend(nothing);
const empty = el('p', { className: 'nothing' });
threads.append(empty);

const FOLDERS = {
  unread: e => e.place === 'inbox' && (e.unread || e.id === box.open),
  starred: e => e.place !== 'trash' && e.starred,
  'label-Work': e => e.tag === 'Work' && e.place === 'inbox',
  'label-Family': e => e.tag === 'Family' && e.place === 'inbox',
  all: e => e.place !== 'trash' && e.place !== 'spam',
};
const EMPTY = {
  unread: 'You have read everything',
  starred: 'No starred emails',
  trash: 'Trash is empty',
  spam: 'No spam',
  calendar: 'In Mailspring, your calendar opens here',
  contacts: 'In Mailspring, your contacts open here',
  activity: 'In Mailspring, your activity opens here',
  views: 'In Mailspring, your saved views open here',
  preferences: "In Mailspring, the app's own Preferences open here",
};

const listed = () =>
  emails
    .filter(FOLDERS[box.folder] || (e => e.place === box.folder))
    .filter(e => `${e.from} ${e.subject} ${e.snippet}`.toLowerCase().includes(box.search.toLowerCase()));
const current = () => emails.find(e => e.id === box.open);

function openEmail(id) {
  box.open = id;
  if (id) current().unread = false;
  reader.scrollTop = 0;
  renderMail();
}
function openFolder(id) {
  box.folder = id;
  if (!listed().includes(current())) box.open = null;
  renderMail();
}

let toastTimer = null;
function say(text) {
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('shown'), 2400);
}

// ------------------------------------------------------------------ actions
function step(by) {
  const list = listed();
  const next = list[list.indexOf(current()) + by];
  if (next) openEmail(next.id);
}
const TITLES = { inbox: 'inbox', archive: 'archive', trash: 'trash', spam: 'spam', snoozed: 'Snoozed', reminders: 'Reminders' };
// Doing it a second time puts the email back.
function moveTo(place) {
  const e = current();
  const list = listed();
  const at = list.indexOf(e);
  const after = list[at + 1] || list[at - 1];
  e.place = e.place === place ? 'inbox' : place;
  say(`Moved to ${TITLES[e.place]}`);
  openEmail(after ? after.id : null);
}
const flip = name => theme.set({ [name]: !theme.state[name] });
const toggleMode = () => theme.set({ mode: theme.isDark() ? 'light' : 'dark' });

const ACTIONS = {
  sidebar: () => flip('sidebarCollapsed'),
  refresh() {
    const spin = $('[data-do="refresh"] .icon', mail);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      spin.animate({ rotate: ['0deg', '360deg'] }, { duration: 700, easing: 'ease-in-out' });
    }
    say('No new emails');
  },
  activity: () => openFolder('activity'),
  back: () => openEmail(null),
  next: () => step(1),
  previous: () => step(-1),
  star() {
    current().starred = !current().starred;
    renderMail();
  },
  unread() {
    current().unread = true;
    box.open = null;
    renderMail();
  },
  archive: () => moveTo('archive'),
  spam: () => moveTo('spam'),
  trash: () => moveTo('trash'),
  snooze: () => moveTo('snoozed'),
  reminder: () => moveTo('reminders'),
  details() {
    box.details = !box.details;
    renderMail();
  },
  github: () => window.open(REPO, '_blank', 'noopener'),
  mode: toggleMode,
  lights: () => flip('adaptEmails'),
  settings: () => openSettings(), // in settings.js
  translate() {
    const { article } = current();
    article.classList.toggle('translated');
    renderMail();
  },
};
const ALWAYS = ['mode', 'settings', 'menu'];

mail.addEventListener('click', event => {
  const button = event.target.closest('[data-do], [data-folder], [data-nav]');
  if (!button) return;
  event.preventDefault();
  const { do: action, folder, nav } = button.dataset;
  if (folder) {
    if (event.target.closest('.chevron')) {
      box.archiveOpen = !box.archiveOpen;
      renderMail();
    } else openFolder(folder);
  } else if (nav) {
    if (nav === 'preferences' && theme.state.cogOpensTheme) openSettings();
    else openFolder(nav === 'mail' ? 'inbox' : nav);
  } else if (ACTIONS[action]) ACTIONS[action]();
  else say(`${button.dataset.label} works in Mailspring`);
});
mail.addEventListener('keydown', event => {
  const open = { ArrowRight: true, ArrowLeft: false }[event.key];
  if (open === undefined || event.target.dataset.folder !== 'archive') return;
  box.archiveOpen = open;
  renderMail();
});
$('.search input', mail).addEventListener('input', event => {
  box.search = event.target.value;
  renderMail();
});

// ------------------------------------------------- lists that follow settings
// Text goes in a tooltip in the theme's style, or in the system's.
function label(button, text, tip = true) {
  button.dataset.label = text;
  button.setAttribute('aria-label', text);
  if (tip && theme.state.tooltips) button.dataset.tip = text;
  else delete button.dataset.tip;
  button.title = tip && !theme.state.tooltips ? text : '';
}

const shown = side => {
  const { state } = theme;
  const hidden = { toolbarLeft: 'toolbarHidden', toolbarRight: 'toolbarHidden', folderOrder: 'foldersHidden', navOrder: 'navHidden' }[side];
  return state[side]
    .map(id => lists[side].find(i => i.id === id) || { id, divider: true })
    .filter(i => i.locked || !state[hidden].includes(i.id));
};
const cogInSight = () => {
  const { cogOpensTheme, navigation, navHidden } = theme.state;
  return cogOpensTheme && navigation !== 'hidden' && !navHidden.includes('preferences');
};

const tool = item => {
  const button = el('button', { type: 'button', className: 'tool' }, icon(item.id === 'move' ? 'move' : item.icon));
  button.dataset.do = item.id;
  label(button, item.title);
  return button;
};

function accountButton(inBar) {
  const { accountType } = theme.state;
  const mark =
    accountType === 'initials'
      ? el('span', { className: 'account-initials', '--hue': 250, textContent: 'YO' })
      : icon(accountType === 'arrows' ? 'chevrons-up-down' : 'person');
  const button = el('button', { type: 'button', className: inBar ? 'tool' : 'account' }, mark, !inBar && el('span', { textContent: ACCOUNT }));
  button.dataset.do = 'account';
  label(button, 'Switch account', inBar || theme.state.sidebarCollapsed);
  return button;
}

function sideButton(kind, item, title = item.title) {
  const button = el('button', { type: 'button' }, icon(item.icon), el('span', { textContent: title }));
  button.dataset[kind] = item.id;
  label(button, title, theme.state.sidebarCollapsed || kind === 'nav');
  return button;
}

function buildToolbar() {
  const { accountPosition } = theme.state;
  const left = shown('toolbarLeft').filter(i => i.id !== 'account' || accountPosition === 'header');
  $('.tools-left', mail).replaceChildren(...left.map(i => (i.id === 'account' ? accountButton(true) : tool(i))));

  // The arrows are for when the list is out of sight.
  const right = shown('toolbarRight').filter(
    i => (i.id !== 'settings' || !cogInSight()) && (!['next', 'previous'].includes(i.id) || theme.state.panels === 'list')
  );
  // A divider only shows between two buttons.
  const kept = right.filter((i, at) => !i.divider || (at > 0 && !right[at - 1].divider && right.slice(at).some(o => !o.divider)));
  $('.tools-right', mail).replaceChildren(...kept.map(i => (i.divider ? el('span', { className: 'bar-divider' }) : tool(i))));
}

function buildSidebar() {
  const { accountPosition, navigation, cogOpensTheme } = theme.state;
  const folders = shown('folderOrder').flatMap(item => {
    if (item.id === 'labels') {
      return [
        el('p', { className: 'side-title', textContent: 'Labels' }),
        ...['Family', 'Work'].map(title => sideButton('folder', { id: `label-${title}`, title, icon: 'label' })),
      ];
    }
    const button = sideButton('folder', item);
    if (item.id === 'inbox') button.append(el('b'));
    if (item.id !== 'archive') return [button];
    button.append(el('span', { className: 'chevron' }, icon('chevron-right')));
    const inside = ['Receipts', 'Travel'].map(title => sideButton('folder', { id: `in-${title}`, title, icon: 'folder' }));
    inside.forEach(b => b.classList.add('inside'));
    return [button, ...inside];
  });
  const nav = () =>
    shown('navOrder').map(item => sideButton('nav', item, item.id === 'preferences' && cogOpensTheme ? 'Theme settings' : item.title));
  const account = accountPosition === 'header' ? null : accountButton(false);
  $('.folders', mail).replaceChildren(
    ...[
      accountPosition === 'top' && account,
      el('div', { className: 'folder-list' }, ...folders),
      accountPosition === 'bottom' && account,
      navigation === 'combined' && el('div', { className: 'nav-list' }, ...nav()),
    ].filter(Boolean)
  );
  $('.rail', mail).replaceChildren(...(navigation === 'separate' ? nav() : []));
}

// ------------------------------------------------------------------- render
const ATTRIBUTES = [
  'avatars', 'onlineAvatars', 'squareAvatars', 'avatarPosition', 'navigation', 'sidebarCollapsed', 'sidebarHover', 'composePrimary',
  'subjectInToolbar', 'wideSearch', 'unsubscribePosition', 'translationPosition', 'folderChevron', 'folderChevronMove', 'panels', 'adaptEmails',
];
const LISTS = [
  'toolbarLeft', 'toolbarRight', 'toolbarHidden', 'folderOrder', 'foldersHidden', 'navOrder', 'navHidden', 'accountPosition',
  'accountType', 'navigation', 'cogOpensTheme', 'tooltips', 'sidebarCollapsed', 'panels',
];
let built = null;
const customCss = el('style');
document.head.append(customCss);

function renderMail() {
  const { state } = theme;
  for (const name of ATTRIBUTES) mail.dataset[name] = state[name];
  mail.style.setProperty('--scale', state.scale);
  // Nested, so that it can only style the window.
  customCss.textContent = state.customCssEnabled ? `.mail {\n${state.customCss}\n}` : '';
  $('.search input', mail).placeholder = state.hideSearchEmail ? 'Search' : `Search ${ACCOUNT}`;

  const key = JSON.stringify(LISTS.map(name => state[name]));
  if (key !== built) {
    const focused = mail.contains(document.activeElement) && document.activeElement.dataset;
    buildToolbar();
    buildSidebar();
    built = key;
    const kind = focused && ['do', 'folder', 'nav'].find(k => focused[k]);
    const again = kind && $(`[data-${kind}="${focused[kind]}"]`, mail);
    if (again) again.focus({ preventScroll: true });
  }

  const list = listed();
  const open = current();
  for (const e of emails) {
    e.row.hidden = !list.includes(e);
    e.row.classList.toggle('unread', e.unread);
    e.row.classList.toggle('starred', e.starred);
    e.row.toggleAttribute('aria-current', e === open);
    $('.mark', e.row).textContent = [e.unread && 'Unread', e.starred && 'Starred'].filter(Boolean).join(', ');
    e.article.hidden = e !== open;
    const translate = $('[data-do="translate"]', e.article);
    if (translate) translate.textContent = e.article.classList.contains('translated') ? 'Show original' : 'Translate';
  }
  empty.hidden = list.length > 0;
  empty.textContent = box.search ? 'No emails match your search' : EMPTY[box.folder] || 'No emails here';
  nothing.hidden = Boolean(open);
  nothing.textContent = list.length ? 'Pick an email to read it' : '';

  $$('[data-folder]', mail).forEach(b => b.toggleAttribute('aria-current', b.dataset.folder === box.folder));
  $$('[data-nav]', mail).forEach(b => {
    const elsewhere = ['calendar', 'contacts', 'activity', 'views', 'preferences'].includes(box.folder);
    b.toggleAttribute('aria-current', b.dataset.nav === (elsewhere ? box.folder : 'mail'));
  });
  const count = $('[data-folder="inbox"] > b', mail);
  if (count) count.textContent = emails.filter(e => e.unread && e.place === 'inbox').length || '';

  mail.classList.toggle('mica', theme.hasMica());
  mail.classList.toggle('reading', Boolean(open));
  mail.classList.toggle('archive-open', box.archiveOpen);
  mail.classList.toggle('with-details', box.details && Boolean(open));
  $('.toolbar-title', mail).textContent = open ? open.subject : '';
  $('.titlebar-text', mail).textContent = open ? `Mailspring · ${open.subject}` : 'Mailspring';
  if (open) $('.badge', open.article).textContent = open.place.startsWith('in-') ? open.place.slice(3) : open.place[0].toUpperCase() + open.place.slice(1);
  $('.details-name', mail).textContent = open ? open.from : '';

  $$('.tools-right [data-do]', mail).forEach(b => (b.disabled = !open && !ALWAYS.includes(b.dataset.do)));
  const button = id => $(`.tool[data-do="${id}"]`, mail);
  const relabel = (id, text) => button(id) && label(button(id), text);
  relabel('sidebar', state.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
  if (open) {
    const at = list.indexOf(open);
    relabel('star', open.starred ? 'Remove star' : 'Star');
    relabel('unread', 'Mark as unread');
    for (const [id, place, title] of [['trash', 'trash', 'Move to trash'], ['spam', 'spam', 'Mark as spam'], ['archive', 'archive', 'Archive']]) {
      relabel(id, open.place === place ? 'Move to inbox' : title);
    }
    if (button('next')) button('next').disabled = at < 0 || at === list.length - 1;
    if (button('previous')) button('previous').disabled = at <= 0;
  }
  if (button('star')) button('star').classList.toggle('starred', Boolean(open && open.starred));
  if (button('mode')) $('.icon', button('mode')).style.setProperty('--ni', `var(--ni-${theme.isDark() ? 'sun' : 'moon'})`);

  mirror();
}

// Next to the settings is a small copy of the window, so that a change can be seen where it is made.
function mirror() {
  const copy = mail.cloneNode(true);
  copy.removeAttribute('id');
  copy.inert = true;
  copy.classList.remove('modal-open');
  $$('article[hidden], .thread[hidden], .modal', copy).forEach(node => node.remove());
  // A copied radio button would take the choice from the one it was copied from.
  $$('[name]', copy).forEach(node => node.removeAttribute('name'));
  $$('[id]', copy).forEach(node => node.removeAttribute('id'));
  $('#mirror').replaceChildren(copy);
  $('.threads', copy).scrollTop = threads.scrollTop;
}

// One tooltip for the whole window, outside of it so that nothing cuts it off.
const tip = el('div', { className: 'tip', hidden: true, 'aria-hidden': 'true' });
document.body.append(tip);
let tipTimer = null;
function showTip(event) {
  const button = event.target.closest('[data-tip]');
  clearTimeout(tipTimer);
  tip.hidden = true;
  if (!button) return;
  const beside = button.closest('.folders, .rail');
  if (beside && beside.classList.contains('folders') && theme.state.sidebarCollapsed && theme.state.sidebarHover === 'expand') return;
  tipTimer = setTimeout(() => {
    if (!button.isConnected) return;
    tip.textContent = button.dataset.tip;
    tip.hidden = false;
    const box = button.getBoundingClientRect();
    const own = tip.getBoundingClientRect();
    const left = beside ? box.right + 10 : box.left + box.width / 2 - own.width / 2;
    tip.style.left = `${Math.max(8, Math.min(left, innerWidth - own.width - 8))}px`;
    tip.style.top = `${beside ? box.top + box.height / 2 - own.height / 2 : box.bottom + 8}px`;
  }, 350);
}
const hideTip = () => {
  clearTimeout(tipTimer);
  tip.hidden = true;
};
mail.addEventListener('mouseover', showTip);
mail.addEventListener('focusin', event => event.target.matches(':focus-visible') && showTip(event));
['mouseleave', 'focusout', 'click'].forEach(type => mail.addEventListener(type, hideTip));
addEventListener('scroll', hideTip, { passive: true });

follow(renderMail);

// The copy is drawn 1000px wide and shrunk to the room it has.
const mirrorRoom = $('.mirror');
new ResizeObserver(() => $('#mirror').style.setProperty('zoom', Math.min(0.62, mirrorRoom.clientWidth / 1000))).observe(mirrorRoom);
