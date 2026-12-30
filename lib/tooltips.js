// Tooltips in the theme's style, in place of the system's.
//
// Mailspring and its plugins describe their buttons with plain `title`
// attributes. While the pointer is on such an element its title is set aside,
// so the system has nothing to show, and is drawn here instead. The navigation
// buttons, and the icons of the collapsed sidebar, get theirs here as well.
const config = require('./config');

const GAP = 8;
const EDGE = 8; // kept free at the window's borders

let target = null;
let side = null;
let text = '';
let titled = false; // whether the text is the target's own title
let tip = null;
let observer = null;
let disposers = [];
let unwatch = null;

const has = name => document.body.classList.contains(name);
const stripOnly = () => config.get('sidebarHover') === 'tooltips';

const clamp = (value, min, max) => Math.round(Math.max(min, Math.min(value, max)));

function hide() {
  if (tip) tip.remove();
  tip = null;
}

function show() {
  if (!tip) {
    tip = document.createElement('div');
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
  }
  tip.className = 'next-tooltip';
  tip.textContent = text;
  const arrow = tip.appendChild(document.createElement('i'));

  const box = target.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = tip;
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  let left = clamp(x - width / 2, EDGE, window.innerWidth - width - EDGE);
  let top;
  if (side === 'right') {
    left = Math.round(box.right + GAP);
    top = clamp(y - height / 2, EDGE, window.innerHeight - height - EDGE);
    arrow.style.top = `${clamp(y - top, 10, height - 10)}px`;
  } else {
    const above = box.top - GAP - height >= EDGE;
    top = Math.round(above ? box.top - GAP - height : box.bottom + GAP);
    arrow.style.left = `${clamp(x - left, 12, width - 12)}px`;
    tip.classList.add(above ? 'above' : 'below');
  }
  if (side) tip.classList.add(side);
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

// The title comes back once the pointer is gone.
function leave() {
  hide();
  if (!target) return;
  observer.disconnect();
  if (titled && !target.hasAttribute('title')) target.setAttribute('title', text);
  document.body.classList.remove('next-tooltip-nav');
  target = null;
}

function takeTitle() {
  text = target.getAttribute('title');
  target.removeAttribute('title');
  observer.takeRecords(); // our own change
}

// What the sidebar says about an icon that shows no name.
function describeIcon(el) {
  const strip = has('next-sidebar-strip');
  if (strip && (has('next-sidebar-open') || !stripOnly())) return null;

  // Custom views keep Mailspring's tooltip, which adds a description.
  const nav = el.closest('.nav-rail-item');
  if (nav && !nav.querySelector('.view-icon')) {
    if (!strip && !config.get('tooltips')) return null;
    const row = has('next-nav-docked') && !strip;
    return { el: nav, text: nav.getAttribute('aria-label') || '', side: row ? null : 'right', nav: true };
  }
  if (!strip) return null;

  const folder = el.closest('.column-RootSidebar .account-sidebar .item-container');
  if (folder) {
    const name = folder.querySelector('.name');
    const count = folder.querySelector('.item-count-box.alt-count');
    return { el: folder, text: [name, count].filter(Boolean).map(e => e.textContent).join(' · '), side: 'right' };
  }
  const switcher = el.closest('.column-RootSidebar .account-switcher');
  if (switcher) {
    const heading = document.querySelector('.account-sidebar-sections > .outline-view:first-child .heading .text');
    return { el: switcher, text: heading ? heading.textContent : '', side: 'right' };
  }
  return null;
}

// Whether the element, or what holds it, cuts its text off.
function isClipped(el) {
  const holders = [el, el.parentElement, el.parentElement && el.parentElement.parentElement, ...el.querySelectorAll('*')];
  return holders.some(node => {
    if (!node || (node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight)) return false;
    const { overflowX, overflowY } = getComputedStyle(node);
    return (
      (node.scrollWidth > node.clientWidth && /hidden|clip/.test(overflowX)) ||
      (node.scrollHeight > node.clientHeight + 4 && /hidden|clip/.test(overflowY))
    );
  });
}

// A title that repeats what can be read on the element says nothing new.
function isRedundant() {
  const plain = value => (value || '').replace(/\s+/g, '').toLowerCase();
  if (!titled) return false;
  if (target.matches('iframe')) return true; // "Email message", over the whole email
  if (target.matches('.item-compose') && plain(target.innerText)) return true; // "Compose new message"
  return plain(target.innerText).includes(plain(text)) && !isClipped(target);
}

// Names in the open sidebar that don't fit. Mailspring gives these no title, or
// one that can't be hovered.
function describeCutOff(el) {
  if (has('next-sidebar-strip') && !has('next-sidebar-open')) return null;
  const row = el.closest('.column-RootSidebar .account-sidebar .item-container');
  const switcher = el.closest('.column-RootSidebar .account-switcher');
  let name = row && row.querySelector('.name');
  if (switcher && has('next-account-bottom')) {
    name = document.querySelector('.account-sidebar-sections > .outline-view:first-child .heading .text');
  }
  if (!name) return null;
  const cut = [name, name.parentElement].some(node => node.scrollWidth > node.clientWidth && getComputedStyle(node).overflowX !== 'visible');
  return cut ? { el: row || switcher, text: name.textContent } : null;
}

function describe(el) {
  const icon = describeIcon(el) || (config.get('tooltips') && describeCutOff(el));
  if (icon) return icon;
  const owner = config.get('tooltips') && el.closest('[title]');
  return owner ? { el: owner, text: owner.getAttribute('title'), titled: true } : null;
}

function onOver(e) {
  if (!(e.target instanceof Element)) return;
  const found = describe(e.target);
  if (target && target.contains(e.target) && (!found || found.el === target || found.el.contains(target))) return;
  leave();
  if (!found || !found.text.trim()) return;
  ({ el: target, text } = found);
  side = found.side || null;
  titled = !!found.titled;
  // Mailspring's own tooltip for these would follow a moment later.
  document.body.classList.toggle('next-tooltip-nav', !!found.nav);
  if (titled) {
    observer.observe(target, { attributes: true, attributeFilter: ['title'] });
    takeTitle(); // also when it isn't shown, or the system would show it
  }
  if (!isRedundant()) show();
}

// The sidebar can open under a pointer that is already on one of its rows.
function onMove(e) {
  if (!target && has('next-sidebar-open') && e.target instanceof Element && e.target.closest('.column-RootSidebar')) onOver(e);
}

// A button can change its title while the pointer is on it.
function onTitleChange() {
  if (!target || !target.hasAttribute('title')) return;
  takeTitle();
  if (!text.trim() || isRedundant()) hide();
  else if (tip) show();
}

function listen(el, event, handler) {
  el.addEventListener(event, handler, true);
  disposers.push(() => el.removeEventListener(event, handler, true));
}

function stop() {
  if (!observer) return;
  leave();
  disposers.forEach(d => d());
  disposers = [];
  observer = null;
}

function apply() {
  document.body.classList.toggle('next-tooltips', config.get('tooltips'));
  if (!config.get('tooltips') && !stripOnly()) return stop();
  if (observer) return;
  observer = new MutationObserver(onTitleChange);
  listen(document, 'mouseover', onOver);
  listen(document, 'mousemove', onMove);
  for (const event of ['mousedown', 'keydown', 'wheel', 'dragstart']) listen(document, event, hide);
  listen(window, 'blur', e => e.target === window && leave());
  const root = document.documentElement;
  root.addEventListener('mouseleave', leave);
  disposers.push(() => root.removeEventListener('mouseleave', leave));
}

module.exports = {
  start() {
    apply();
    unwatch = config.watch(['tooltips', 'sidebarHover'], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    stop();
    document.body.classList.remove('next-tooltips');
  },
};
