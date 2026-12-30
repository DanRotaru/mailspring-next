// Collapsible folder sidebar. Collapsed, it tucks away and slides back out over
// the thread list while the pointer is at the list's left edge. With the
// navigation combined into it, it shrinks to a strip of icons instead.
const { WorkspaceStore } = require('mailspring-exports');
const config = require('./config');

const REVEAL_DELAY = 90;
const STRIP_REVEAL_DELAY = 280; // the strip's icons are often clicked in passing
const HIDE_DELAY = 320;
const EDGE_WIDTH = 10;
const DEFAULT_WIDTH = 220;
const COLLAPSED = 'next-sidebar-collapsed';
const STRIP = 'next-sidebar-strip';
const OPEN = 'next-sidebar-open';

// Hovering any of these keeps the panel out.
const PANEL =
  '.column-RootSidebar, .next-nav-docked .nav-rail, .next-sidebar-edge, .fixed-popover-container';

let edge = null;
let fullWidth = 0;
let observer = null;
let observed = [];
let openTimer = null;
let closeTimer = null;
let disposers = [];

const isCollapsed = () => config.get('sidebarCollapsed');
const isStrip = () => isCollapsed() && config.get('navigation') === 'combined';
const opensOnHover = () => !isStrip() || config.get('sidebarHover') === 'expand';
const inPanel = target => !!(target && target.closest && target.closest(PANEL));

function setOpen(open) {
  document.body.classList.toggle(OPEN, open);
}

function clearTimers() {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  openTimer = closeTimer = null;
}

function scheduleOpen(delay = isStrip() ? STRIP_REVEAL_DELAY : REVEAL_DELAY) {
  clearTimeout(closeTimer);
  closeTimer = null;
  if (!isCollapsed() || !opensOnHover() || openTimer || document.body.classList.contains(OPEN)) return;
  openTimer = setTimeout(() => {
    openTimer = null;
    setOpen(true);
  }, delay);
}

function scheduleClose(delay = HIDE_DELAY) {
  clearTimeout(openTimer);
  openTimer = null;
  if (closeTimer || !document.body.classList.contains(OPEN)) return;
  closeTimer = setTimeout(() => {
    closeTimer = null;
    // A menu opened from the sidebar outlives the pointer.
    if (document.querySelector('.fixed-popover-container')) scheduleClose(delay);
    else setOpen(false);
  }, delay);
}

function setVar(name, pixels) {
  document.documentElement.style.setProperty(name, `${pixels}px`);
}

function syncGeometry() {
  const main = document.querySelector('main');
  const column = document.querySelector('.column-RootSidebar');
  const rail = document.querySelector('.nav-rail');
  const buttons = document.querySelector('.toolbar-RootSidebar');
  const listBar = document.querySelector(".toolbar-RootSidebar + [role='toolbar']");

  for (const el of [main, column, rail, buttons, listBar]) {
    if (el && !observed.includes(el)) {
      observer.observe(el);
      observed.push(el);
    }
  }
  observed = observed.filter(el => el.isConnected);

  edge.style.display = main && column && !isStrip() ? '' : 'none';
  if (main) {
    const rect = main.getBoundingClientRect();
    // Without a bar beside it, the edge reaches the window's border.
    const left = rect.left < EDGE_WIDTH ? 0 : rect.left;
    edge.style.left = `${left}px`;
    edge.style.width = `${rect.left - left + EDGE_WIDTH}px`;
    edge.style.top = `${rect.top}px`;
    edge.style.height = `${rect.height}px`;
  }
  if (column) {
    // Mailspring only writes the width once the sidebar has been resized, and a
    // collapsed column's own box says nothing about the width it had.
    const { classList } = document.body;
    const shrunk = classList.contains(COLLAPSED) || classList.contains(STRIP);
    const measured = shrunk ? fullWidth || parseFloat(column.style.maxWidth) : column.offsetWidth;
    fullWidth = parseFloat(column.style.width) || measured || DEFAULT_WIDTH;
    setVar('--next-sidebar-width', fullWidth);
  }
  setVar('--next-nav-height', rail ? rail.offsetHeight : 0);
  if (buttons && listBar && isCollapsed()) {
    const overlap = buttons.getBoundingClientRect().right - listBar.getBoundingClientRect().left;
    setVar('--next-toolbar-left', Math.max(0, Math.round(overlap)) + 6);
  }
}

// Mailspring's toolbar measures the columns when the window resizes.
function relayout() {
  window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

function apply() {
  clearTimers();
  setOpen(false);
  syncGeometry(); // while the sidebar still has its full width
  document.body.classList.toggle(STRIP, isStrip());
  document.body.classList.toggle(COLLAPSED, isCollapsed() && !isStrip());
  syncGeometry();
  relayout();
}

function listen(target, event, handler) {
  target.addEventListener(event, handler, true);
  disposers.push(() => target.removeEventListener(event, handler, true));
}

module.exports = {
  toggle() {
    config.set('sidebarCollapsed', !isCollapsed());
  },

  start() {
    edge = document.createElement('div');
    edge.className = 'next-sidebar-edge';
    edge.setAttribute('aria-hidden', 'true');
    document.body.appendChild(edge);

    observer = new ResizeObserver(syncGeometry);
    observed = [];
    apply();

    const follow = delay => e => (inPanel(e.target) ? scheduleOpen(delay) : scheduleClose());
    listen(document, 'mouseover', follow());
    listen(document, 'focusin', follow(0));
    listen(document, 'dragover', e => inPanel(e.target) && scheduleOpen(0));
    listen(document, 'dragend', () => scheduleClose());
    listen(document, 'drop', () => scheduleClose());
    listen(window, 'resize', syncGeometry);
    listen(window, 'blur', e => e.target === window && scheduleClose(0));
    const onLeave = () => scheduleClose();
    document.documentElement.addEventListener('mouseleave', onLeave);

    const unlisten = WorkspaceStore.listen(() => window.requestAnimationFrame(syncGeometry));
    disposers.push(
      () => document.documentElement.removeEventListener('mouseleave', onLeave),
      () => unlisten(),
      config.watch(['sidebarCollapsed', 'navigation', 'sidebarHover'], apply)
    );
  },

  deactivate() {
    clearTimers();
    disposers.forEach(d => d());
    disposers = [];
    if (observer) observer.disconnect();
    if (edge) edge.remove();
    observer = edge = null;
    ['--next-sidebar-width', '--next-nav-height', '--next-toolbar-left'].forEach(name =>
      document.documentElement.style.removeProperty(name)
    );
    document.body.classList.remove(COLLAPSED, STRIP, OPEN);
    relayout();
  },
};
