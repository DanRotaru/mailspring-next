// Makes the search field a bit wider than its column allows.
//
// The bar is made of one strip per column, so the field can run past its own
// strip and over the next one, up to the first button there.
const { WorkspaceStore } = require('mailspring-exports');
const config = require('./config');

const WIDE = 'next-search-wide';
const NORMAL_MAX = 450; // Mailspring's own limit
// A narrow column gets the most help; a field that has room grows only slightly.
const widen = normal => Math.max(normal + 40, Math.min(normal + 140, 360));
const MIN_WIDTH = 160;
const GAP = 10;

let observer = null;
let frame = null;
let disposers = [];

function measure() {
  frame = null;
  const field = Array.from(document.querySelectorAll('.sheet-toolbar-container .thread-search-bar')).pop();
  if (!field) return;
  const bar = field.closest('.sheet-toolbar-container');
  const { left } = field.getBoundingClientRect();
  let limit = bar.getBoundingClientRect().right;
  for (const el of bar.querySelectorAll('button, .next-toolbar-subject, .toolbar-activity, .message-toolbar-arrow')) {
    const box = el.getBoundingClientRect();
    if (box.width && box.left > left && !field.contains(el)) limit = Math.min(limit, box.left);
  }
  const strip = field.closest('.toolbar-ThreadList');
  const normal = strip ? Math.min(NORMAL_MAX, strip.getBoundingClientRect().right - left) : NORMAL_MAX;
  const width = Math.max(MIN_WIDTH, Math.floor(Math.min(widen(normal), limit - left - GAP)));
  document.documentElement.style.setProperty('--next-search-width', `${width}px`);
}

function schedule() {
  if (!frame) frame = window.requestAnimationFrame(measure);
}

function stop() {
  if (observer) observer.disconnect();
  observer = null;
  window.cancelAnimationFrame(frame);
  frame = null;
  disposers.forEach(d => d());
  disposers = [];
  document.body.classList.remove(WIDE);
  document.documentElement.style.removeProperty('--next-search-width');
}

function apply() {
  stop();
  const header = document.querySelector('.sheet-toolbar');
  if (!config.get('wideSearch') || !header) return;
  document.body.classList.add(WIDE);
  // Buttons come and go with the open email, and the strips move with the columns.
  observer = new MutationObserver(schedule);
  observer.observe(header, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
  window.addEventListener('resize', schedule);
  disposers = [
    () => window.removeEventListener('resize', schedule),
    WorkspaceStore.listen(schedule),
    config.watch(['toolbarLeft', 'toolbarRight', 'toolbarHidden', 'composePrimary', 'sidebarCollapsed', 'navigation'], schedule),
  ];
  schedule();
}

let unwatch = null;

module.exports = {
  start() {
    apply();
    unwatch = config.watch(['wideSearch'], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    stop();
  },
};
