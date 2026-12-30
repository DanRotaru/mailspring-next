// The rest of the page: header menu, features, shortcuts and install steps.

// ------------------------------------------------------------------- header
const menu = $('#customize-menu');
const customize = $('#customize');
menu.addEventListener('beforetoggle', event => {
  if (event.newState !== 'open') return;
  const { bottom, right } = customize.getBoundingClientRect();
  const page = document.documentElement.clientWidth;
  menu.style.top = `${bottom + 8}px`;
  // Under the button, but never past the left edge of a small screen
  menu.style.right = `${Math.max(16, Math.min(page - right, page - 16 - 320))}px`;
});

// A mouse opens it by pointing. Touch and the keyboard have no pointing, so they still click.
let closing = null;
const isOpen = () => menu.matches(':popover-open');
function closeSoon() {
  clearTimeout(closing);
  // Long enough to cross the gap between the button and the menu
  closing = setTimeout(() => {
    if (isOpen() && !menu.matches(':hover') && !customize.matches(':hover')) menu.hidePopover();
  }, 250);
}
for (const node of [customize, menu]) {
  node.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(closing);
    if (!isOpen()) menu.showPopover();
  });
  node.addEventListener('pointerleave', event => event.pointerType === 'mouse' && closeSoon());
}
// It is open already by the time a mouse clicks, and the click would close it.
customize.addEventListener('click', event => event.pointerType === 'mouse' && isOpen() && event.preventDefault());

// ----------------------------------------------------------------- features
const WALL = [
  ['mara', 'ML', 205], ['rail', 'NR', 170], ['tomas', 'TR', 60], ['cafe', 'CN', 45], ['ines', 'IC', 300], ['jonas', 'JW', 150], ['bank', 'TB', 262],
  ['amara', 'AO', 90], ['parcel', 'PA', 80], ['viktor', 'VH', 240], ['museum', 'HM', 25], ['sofia', 'SB', 15], ['garden', 'FF', 140], ['kenji', 'KM', 190],
];
const wall = $('#demo-avatars');
wall.append(
  ...WALL.map(([photo, textContent, hue]) => el('span', { className: 'avatar photo', '--photo': PHOTOS[photo] || PHOTOS[`logo-${photo}`], '--hue': hue, textContent }))
);
follow(() => {
  wall.classList.toggle('online', theme.state.onlineAvatars);
  wall.classList.toggle('square', theme.state.squareAvatars);
});

const strip = $('#demo-sidebar');
strip.append(
  el('div', { className: 'strip' }, ...['inbox', 'unread', 'starred', 'sent', 'trash'].map(id => {
    const { title, icon: name } = lists.folderOrder.find(i => i.id === id);
    return el('span', {}, icon(name), el('span', { textContent: title }));
  })),
  el('div', { className: 'strip-page' }, ...[45, 100, 94, 98, 60].map(width => el('u', { '--w': `${width}%` })))
);
follow(() => strip.classList.toggle('collapsed', theme.state.sidebarCollapsed));

const SHORTCUTS = {
  KeyD: ['Light or dark', toggleMode],
  KeyS: ['Sidebar', () => flip('sidebarCollapsed')],
  KeyC: ['Custom CSS', () => flip('customCssEnabled')],
};
$('#demo-keys').append(
  ...Object.entries(SHORTCUTS).map(([code, [title, run]]) => {
    const button = el('button', { type: 'button' }, el('span', { textContent: title }), el('span', {}, ...['Ctrl', 'Alt', code.slice(3)].map(textContent => el('kbd', { textContent }))));
    button.addEventListener('click', run);
    return button;
  })
);

$('#demo-buttons').append(
  ...lists.toolbarRight
    .filter(item => !item.locked && !['next', 'previous'].includes(item.id))
    .map(item => {
      const button = el('button', { type: 'button' }, icon(item.id === 'move' ? 'move' : item.icon), item.title);
      button.addEventListener('click', () => {
        const { toolbarHidden } = theme.state;
        theme.set({ toolbarHidden: toolbarHidden.includes(item.id) ? toolbarHidden.filter(id => id !== item.id) : [...toolbarHidden, item.id] });
      });
      follow(() => button.setAttribute('aria-pressed', !theme.state.toolbarHidden.includes(item.id)));
      return button;
    })
);

// ----------------------------------------------------------------- shortcuts
document.addEventListener('keydown', event => {
  // Ctrl+Alt is also AltGr, which types letters on many keyboards.
  if (event.target.matches('textarea, input[type="text"], input[type="search"]')) return;
  if (!event.altKey || !(event.ctrlKey || event.metaKey)) return;
  const shortcut = SHORTCUTS[event.code];
  if (!shortcut) return;
  event.preventDefault();
  shortcut[1]();
});

// ------------------------------------------------------------------- install
const showOs = os => (document.documentElement.dataset.os = os);
$$('input[name="os"]').forEach(input => input.addEventListener('change', () => showOs(input.value)));
const agent = navigator.userAgent;
const os = /Mac/.test(agent) ? 'macos' : /Linux/.test(agent) && !/Android/.test(agent) ? 'linux' : 'windows';
$(`input[name="os"][value="${os}"]`).checked = true;
showOs(os);
