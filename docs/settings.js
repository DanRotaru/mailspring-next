// The Theme settings window, page by page as in lib/settings-modal.js.
const POSITIONS = { top: 'Top', bottom: 'Bottom', hide: 'Hide', center: 'Center', header: 'Top bar' };
const positions = (...ids) => ids.map(id => ({ id, title: POSITIONS[id] }));

// A row can be off while another setting makes it pointless.
function row(title, hint, control, off) {
  const small = hint ? el('small') : null;
  const node = el(control.type === 'checkbox' ? 'label' : 'div', { className: 'set-row' }, el('span', {}, el('span', { textContent: title }), small), control);
  if (typeof hint === 'function') follow(() => (small.textContent = hint(theme.state)));
  else if (hint) small.textContent = hint;
  if (off) {
    follow(() => {
      const isOff = off(theme.state);
      node.classList.toggle('off', isOff);
      [control, ...$$('input', control)].forEach(input => (input.disabled = isOff));
    });
  }
  return node;
}
const setting = (name, title, hint, off) => row(title, hint, toggle(name, title), off);
const pickRow = (name, title, hint, options, off) => row(title, hint, choices(name, title, 'segments small', options), off);
const part = (title, ...children) => el('section', {}, el('h4', { textContent: title }), ...children);
const note = text => el('p', { textContent: text });
const when = (node, test) => {
  follow(() => (node.hidden = !test(theme.state)));
  return node;
};

function customColor() {
  const picker = el('input', { type: 'color', 'aria-label': 'Pick a color' });
  const text = el('input', { type: 'text', maxLength: 7, spellcheck: false, 'aria-label': 'HEX color' });
  const parse = value => {
    const digits = value.trim().replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{3}$/.test(digits)) return `#${digits.replace(/./g, '$&$&')}`;
    return /^[0-9a-f]{6}$/.test(digits) ? `#${digits}` : null;
  };
  picker.addEventListener('input', () => theme.set({ accentCustom: picker.value }));
  text.addEventListener('input', () => {
    const color = parse(text.value);
    text.setAttribute('aria-invalid', !color);
    if (color) theme.set({ accentCustom: color });
  });
  text.addEventListener('blur', () => {
    text.value = theme.state.accentCustom;
    text.setAttribute('aria-invalid', false);
  });
  follow(() => {
    picker.value = theme.state.accentCustom;
    if (document.activeElement !== text) text.value = theme.state.accentCustom;
  });
  return el('span', { className: 'color' }, picker, text);
}

function themePicture(o) {
  const picture = el('span', { className: 'theme-picture', 'aria-hidden': 'true' }, el('i', {}, el('b'), el('b'), el('b')));
  follow(() => {
    const colors = themes.find(t => t.id === o.id)[theme.isDark() ? 'dark' : 'light'];
    picture.style.background = colors.chrome;
    picture.firstChild.style.background = colors.list;
    picture.style.setProperty('--line', colors['border-strong']);
  });
  return el('span', { className: 'card' }, picture, el('span', { textContent: o.title }));
}

// Small drawings of the window: `parts` are its columns.
const picture = (id, ...parts) => el('span', { className: `picture ${id}`, 'aria-hidden': 'true' }, ...parts.map(p => el('i', { className: `pic-${p}` })));
const pictureCard = parts => o =>
  el('span', { className: 'card' }, picture(o.id, ...parts(o.id)), el('strong', { textContent: o.title }), el('small', { textContent: o.hint }));

function scaleSlider() {
  const input = el('input', { type: 'range', min: 0.8, max: 1.4, step: 0.05, 'aria-label': 'Interface scale' });
  const output = el('output');
  input.addEventListener('input', () => theme.set({ scale: Number(input.value) }));
  follow(() => {
    input.value = theme.state.scale;
    output.textContent = `${Math.round(theme.state.scale * 100)}%`;
    input.setAttribute('aria-valuetext', output.textContent);
  });
  return el('span', { className: 'slider' }, input, output);
}

// ------------------------------------------------------------ sortable lists
function buttonList(side, hiddenName) {
  const list = el('ul', { className: 'sortable' });
  let dragged = null;
  let order = null;

  const save = ids => theme.set({ [side]: ids });
  const mini = (iconName, title, act, disabled) => {
    const button = el('button', { type: 'button', className: 'mini-button', title, 'aria-label': title, disabled }, icon(iconName));
    button.dataset.act = act;
    return button;
  };

  function draw() {
    const active = list.contains(document.activeElement) && document.activeElement;
    const focus = active && { id: active.closest('li').dataset.id, act: active.dataset.act };
    const hidden = theme.state[hiddenName];
    const ids = order || theme.state[side];
    const items = ids.map(id => lists[side].find(i => i.id === id) || { id, title: 'Divider', divider: true });
    const last = items.filter(i => !i.fixed).length - 1;
    list.replaceChildren(
      ...items.map((item, at) => {
        const off = !item.locked && hidden.includes(item.id);
        const title = item.id === 'preferences' && theme.state.cogOpensTheme ? 'Theme settings' : item.title;
        let control;
        if (item.divider) control = mini('close', 'Remove divider', 'remove');
        else if (item.locked) control = el('small', { textContent: 'Always shown' });
        else {
          control = el('input', { type: 'checkbox', className: 'switch', checked: !off, 'aria-label': `Show ${title}` });
          control.dataset.act = 'show';
        }
        const line = el(
          'li',
          { draggable: !item.fixed, className: [off && 'off', item.fixed && 'fixed', item.id === dragged && 'dragged'].filter(Boolean).join(' ') },
          el('span', { className: 'grip', 'aria-hidden': 'true' }),
          item.icon ? icon(item.icon) : el('span', { className: 'line' }),
          el('span', { className: 'name', textContent: title }),
          !item.fixed && mini('chevron-up', `Move ${title} earlier`, 'up', at === 0),
          !item.fixed && mini('chevron-down', `Move ${title} later`, 'down', at === last),
          el('span', { className: 'end' }, control)
        );
        line.dataset.id = item.id;
        return line;
      })
    );
    if (focus) {
      const line = $$('li', list).find(l => l.dataset.id === focus.id);
      const same = line && $(`[data-act="${focus.act}"]`, line);
      const target = same && !same.disabled ? same : line && $('button:not(:disabled), input', line);
      if (target) target.focus({ preventScroll: true });
    }
  }

  list.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { id } = button.closest('li').dataset;
    const ids = [...theme.state[side]];
    const at = ids.indexOf(id);
    ids.splice(at, 1);
    if (button.dataset.act !== 'remove') ids.splice(at + (button.dataset.act === 'up' ? -1 : 1), 0, id);
    save(ids);
  });
  list.addEventListener('change', event => {
    const { id } = event.target.closest('li').dataset;
    const others = theme.state[hiddenName].filter(other => other !== id);
    theme.set({ [hiddenName]: event.target.checked ? others : [...others, id] });
  });

  list.addEventListener('dragstart', event => {
    dragged = event.target.closest('li').dataset.id;
    order = [...theme.state[side]];
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', dragged);
    event.target.classList.add('dragged');
  });
  // The lines are moved, not drawn again: that would end the drag.
  list.addEventListener('dragover', event => {
    const over = event.target.closest('li');
    if (!dragged || !over || over.classList.contains('fixed')) return;
    event.preventDefault();
    if (over.dataset.id === dragged) return;
    const line = $('.dragged', list);
    const { top, height } = over.getBoundingClientRect();
    if (event.clientY > top + height / 2) over.after(line);
    else over.before(line);
    order = $$('li', list).map(l => l.dataset.id);
  });
  list.addEventListener('drop', event => {
    if (!dragged) return;
    event.preventDefault();
    const ids = order;
    dragged = null;
    order = null;
    save(ids);
  });
  list.addEventListener('dragend', () => {
    dragged = null;
    order = null;
    draw();
  });

  follow(draw);
  return list;
}

function resetButton(title, names) {
  const button = el('button', { type: 'button', className: 'text-button', textContent: title });
  button.addEventListener('click', () => theme.set(Object.fromEntries(names.map(name => [name, theme.initial[name]]))));
  follow(() => (button.disabled = names.every(name => JSON.stringify(theme.state[name]) === JSON.stringify(theme.initial[name]))));
  return button;
}
function addDivider() {
  const button = el('button', { type: 'button', className: 'text-button', textContent: 'Add divider' });
  button.addEventListener('click', () => {
    const ids = [...theme.state.toolbarRight];
    let n = 1;
    while (ids.includes(`|${n}`)) n += 1;
    // After the first button in sight, or the new divider would not show.
    const first = ids.findIndex(id => !id.startsWith('|') && !theme.state.toolbarHidden.includes(id));
    ids.splice(first + 1, 0, `|${n}`);
    theme.set({ toolbarRight: ids });
  });
  return button;
}

// -------------------------------------------------------------------- pages
const combined = s => s.navigation === 'combined';
const noAvatars = s => !s.avatars;

const PAGES = [
  {
    id: 'appearance',
    title: 'Appearance',
    icon: 'sun',
    build: () => [
      part('Color mode', modeChoices()),
      part('Theme', note('Mica only works with Default. The other themes turn it off.'), choices('colorTheme', 'Theme', 'cards themes-grid', THEMES, themePicture)),
      part(
        'Window',
        setting('mica', 'Mica theme', s => `The desktop wallpaper tints the top bar and the sidebar. Needs Windows 11, version 22H2 or later${s.colorTheme === 'default' ? '' : '. Turning it on brings back the Default theme'}`),
        setting('tooltips', 'Modern tooltips', "In the theme's style instead of the system's")
      ),
      part(
        'Accent color',
        row('Color', 'Unread marks, links, switches and focus', accentChoices()),
        when(row('Custom color', 'HEX, for example #0ea5e9', customColor()), s => s.accent === 'custom')
      ),
      part('Icon pack', choices('iconPack', 'Icon pack', 'cards packs-grid', packs, p => el('span', { className: 'card' }, el('strong', { textContent: p.title }), packPreview(p)))),
    ],
  },
  {
    id: 'layout',
    title: 'Layout',
    icon: 'monitor',
    build: () => [
      part('Size', row('Interface scale', 'Text, icons and spacing. Emails you send keep their size', scaleSlider())),
      part(
        'Layout',
        choices(
          'panels',
          'Layout',
          'cards',
          [
            { id: 'list', title: 'Single Panel', hint: 'Emails open over the list' },
            { id: 'split', title: 'Two Panel', hint: 'Email beside the list' },
            { id: 'splitVertical', title: 'Two Panel Vertical', hint: 'Email under the list' },
          ],
          pictureCard(id => (id === 'list' ? ['folders', 'lines'] : ['folders', 'lines', 'email']))
        )
      ),
      part(
        'Navigation',
        choices(
          'navigation',
          'Navigation',
          'cards',
          [
            { id: 'separate', title: 'Separate bar', hint: 'Mail, Calendar and the rest in their own bar' },
            { id: 'combined', title: 'Combined', hint: 'Folders in the left bar, Mail and Calendar below them' },
            { id: 'hidden', title: 'Hidden', hint: 'Folders only. The bar still shows outside Mail' },
          ],
          pictureCard(id => (id === 'separate' ? ['nav', 'folders', 'email'] : id === 'combined' ? ['nav', 'email'] : ['folders', 'email']))
        )
      ),
    ],
  },
  {
    id: 'sidebar',
    title: 'Sidebar',
    icon: 'panel-left',
    build: () => [
      part(
        'Sidebar',
        setting('sidebarCollapsed', 'Collapse the sidebar', s => (combined(s) ? 'Leaves a strip of icons' : 'Move the pointer to the left edge to bring it back')),
        pickRow(
          'sidebarHover',
          'When hovered',
          s => (combined(s) ? 'Open the collapsed sidebar, or only name the icon under the pointer' : 'For the strip of icons, which needs the Combined navigation in Layout'),
          [{ id: 'expand', title: 'Expand' }, { id: 'tooltips', title: 'Tooltips' }],
          s => !s.sidebarCollapsed || !combined(s)
        ),
        pickRow('accountPosition', 'Account switcher', 'Under the folders or in the top bar, the folders stay in place when the sidebar opens', positions('top', 'bottom', 'header')),
        pickRow('accountType', 'Account switcher type', 'Initials come from the email address', [
          { id: 'arrows', title: 'Arrows' },
          { id: 'initials', title: 'Initials' },
          { id: 'icon', title: 'User icon' },
        ])
      ),
      part(
        'Chevron',
        setting('folderChevron', 'Show a chevron on hover', 'On folders with others inside, like Archive here. Off, they open with the arrow keys'),
        setting('folderChevronMove', 'Move the icon and name aside', 'Off, the chevron appears in the space beside them', s => !s.folderChevron)
      ),
      part('Folders', note('Drag to reorder. Some folders only appear for certain accounts, and labels stay below them.'), buttonList('folderOrder', 'foldersHidden')),
      part(
        'Navigation buttons',
        setting('cogOpensTheme', 'The cog opens Theme settings', "Off, it opens Mailspring's Preferences and the top bar gets a Theme settings button"),
        buttonList('navOrder', 'navHidden')
      ),
      resetButton('Reset the lists to default', ['folderOrder', 'foldersHidden', 'navOrder', 'navHidden']),
    ],
  },
  {
    id: 'toolbar',
    title: 'Top bar',
    icon: 'sliders',
    build: () => [
      part(
        'Style',
        setting('composePrimary', 'Highlight the Compose button', 'Off shows only its icon, like the other buttons'),
        setting('subjectInToolbar', 'Email title in the top bar', 'Beside the buttons. Stays above the email where there is no room'),
        setting('wideSearch', 'Wide search field', 'A bit wider, where there is room'),
        setting('hideSearchEmail', 'Hide the email in the search field', 'Says only “Search” when one account is open')
      ),
      part('Buttons over the email', note('Drag to reorder. Some buttons only appear for certain emails or accounts.'), buttonList('toolbarRight', 'toolbarHidden'), addDivider()),
      part('Buttons over the sidebar', buttonList('toolbarLeft', 'toolbarHidden')),
      resetButton('Reset buttons to default', ['toolbarLeft', 'toolbarRight', 'toolbarHidden']),
    ],
  },
  {
    id: 'reading',
    title: 'Reading',
    icon: 'mark-read',
    build: () => [
      part('Dark mode', setting('adaptEmails', 'Darken emails in dark mode', 'Recolors messages that have a white background')),
      part(
        'Around the email',
        pickRow('unsubscribePosition', 'Unsubscribe button', 'On newsletters, above or below the message', positions('top', 'bottom', 'hide')),
        pickRow('translationPosition', 'Translation bar', '“Translate from Romanian to English?”', positions('top', 'bottom', 'hide'))
      ),
    ],
  },
  {
    id: 'senders',
    title: 'Senders',
    icon: 'people',
    build: () => [
      part(
        'Avatars',
        setting('avatars', 'Show avatars'),
        setting('onlineAvatars', 'Look up photos and logos online', 'Uses Gravatar and logo.dev. Off shows initials only', noAvatars),
        setting('squareAvatars', 'Rounded-square avatars', null, noAvatars),
        pickRow('avatarPosition', 'Position in the email list', 'For rows with several lines', positions('top', 'center'), noAvatars)
      ),
    ],
  },
  {
    id: 'css',
    title: 'Custom CSS',
    icon: 'code',
    build: () => [
      part('Your styles', setting('customCssEnabled', 'Use custom CSS', 'Ctrl+Alt+C switches it off if a rule hides something you need'), cssEditor()),
    ],
  },
];

// `id` keeps the ids of two windows apart. `extra` goes above the reset button.
function settingsWindow(id, extra) {
  const pageId = `${id}-page`;
  const tabs = el('div', { className: 'settings-tabs', role: 'tablist', 'aria-label': 'Theme settings', 'aria-orientation': 'vertical' });
  const page = el('div', { id: pageId, className: 'settings-page', role: 'tabpanel' });
  const parts = PAGES.map(p => {
    const tab = el('button', { type: 'button', role: 'tab', id: `${id}-tab-${p.id}`, 'aria-controls': pageId }, icon(p.icon), p.title);
    tab.addEventListener('click', () => openPage(p.id));
    const node = el('div', {}, el('h3', { textContent: p.title }), ...p.build());
    tabs.append(tab);
    page.append(node);
    return { id: p.id, tab, node };
  });

  function show(pageName) {
    for (const part of parts) {
      const open = part.id === pageName;
      part.node.hidden = !open;
      part.tab.setAttribute('aria-selected', open);
      part.tab.tabIndex = open ? 0 : -1;
    }
    page.setAttribute('aria-labelledby', `${id}-tab-${pageName}`);
    page.scrollTop = 0;
  }
  function openPage(pageName) {
    show(pageName);
    // These settings only show on an email like this one.
    if (pageName === 'reading') {
      box.folder = 'inbox';
      emails.find(e => e.id === 'newsletter').place = 'inbox';
      openEmail('newsletter');
    }
  }
  tabs.addEventListener('keydown', event => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const at = (parts.findIndex(p => p.tab === document.activeElement) + by + parts.length) % parts.length;
    openPage(parts[at].id);
    parts[at].tab.focus();
  });
  show(parts[0].id);

  const footer = el('div', { className: 'settings-footer' }, extra, resetButton('Reset everything', Object.keys(theme.initial)));
  const node = el('div', { className: 'settings' }, el('div', { className: 'settings-side' }, el('strong', { textContent: 'Theme settings' }), tabs, footer), page);
  return { node, openPage };
}

const { node: settingsNode, openPage } = settingsWindow('settings');
$('#settings-room').append(settingsNode);

// ---------------------------------------------------- the same, inside the app
const modal = $('#modal');
const behind = [...mail.children].filter(node => node !== modal && node.id !== 'toast');
let opener = null;

function openSettings() {
  const room = $('.modal-box', modal);
  if (!room.firstChild) {
    const app = el('button', { type: 'button', className: 'app-settings' }, icon('settings'), 'App settings');
    app.addEventListener('click', () => {
      closeSettings();
      openFolder('preferences');
    });
    follow(() => (app.hidden = !theme.state.cogOpensTheme));
    const close = el('button', { type: 'button', className: 'mini-button modal-close', 'aria-label': 'Close', title: 'Close' }, icon('close'));
    close.addEventListener('click', closeSettings);
    room.append(settingsWindow('app-settings', app).node, close);
  }
  opener = document.activeElement;
  modal.hidden = false;
  mail.classList.add('modal-open');
  behind.forEach(node => (node.inert = true));
  $('[aria-selected="true"]', modal).focus({ preventScroll: true });
}

function closeSettings() {
  modal.hidden = true;
  mail.classList.remove('modal-open');
  behind.forEach(node => (node.inert = false));
  // Settings may have drawn the button again, or taken it away.
  const inSight = node => node && node.isConnected && node.getClientRects().length > 0;
  const back = [opener, $('[data-nav="preferences"]', mail), ...$$('.tool:not(:disabled)', mail)].find(inSight);
  if (back) back.focus({ preventScroll: true });
}
modal.addEventListener('click', event => event.target === modal && closeSettings());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !modal.hidden && !$(':popover-open')) closeSettings();
});
