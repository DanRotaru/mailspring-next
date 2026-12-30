// Next Theme: one package holding the theme and everything that used to be a
// separate plugin (avatars, collapsible sidebar, refresh button).
//
// Mailspring activates a theme while the window is still being constructed,
// long before the app's stores exist. Only the stylesheet work happens then;
// the UI parts wait for the app to finish booting. Nothing here may throw
// during that first step, or the window would fail to open.
const fs = require('fs');
const path = require('path');

const SUPERSEDED = ['mailspring-avatars', 'mailspring-floating-aside', 'refresh-button'];

const EARLY = ['mica', 'theme-mode']; // activated before the app has booted

let active = false;
let started = [];
let commands = null;
let bootTimer = null;

// Mailspring keeps loaded files in memory, so a newer version installed over
// this one would run the old code until a restart.
function forgetModules() {
  if (!fs.existsSync(__filename)) return;
  Object.keys(require.cache)
    .filter(file => file.startsWith(__dirname + path.sep))
    .forEach(file => delete require.cache[file]);
}

const attempt = (what, fn) => {
  try {
    return fn();
  } catch (err) {
    console.error(`Next Theme: ${what} failed`, err);
    return undefined;
  }
};

// The standalone plugins would add a second copy of each feature if they are
// still installed. They are skipped for this session; their files are untouched.
function skipSupersededPlugins() {
  const { packages } = AppEnv;
  for (const name of SUPERSEDED) {
    const plugin = packages.available[name];
    if (!plugin) continue;
    if (packages.active[name]) {
      attempt(`stopping ${name}`, () => plugin.deactivate());
      delete packages.active[name];
      if (name === 'mailspring-avatars') {
        // It leaves this one registered.
        const { ComponentRegistry } = require('mailspring-exports');
        ComponentRegistry.unregister({ displayName: 'LargeAvatar' });
      }
    }
    packages.waiting = packages.waiting.filter(p => p !== plugin);
    delete packages.available[name];
  }
}

function startParts() {
  // Other windows, for composing or a popped out email, only need these.
  const parts = ['mica', 'theme-mode', 'layout', 'tooltips'];
  if (AppEnv.isMainWindow()) parts.push('sidebar', 'cog', 'sidebar-layout', 'toolbar-layout', 'toolbar-buttons', 'subject', 'search', 'search-placeholder', 'avatars', 'account-initials', 'select-keys', 'tray', 'uninstall');
  for (const name of parts) {
    attempt(name, () => {
      const part = require(`./${name}`);
      part.start();
      if (!EARLY.includes(name)) started.push(part);
    });
  }
  if (!AppEnv.isMainWindow()) return;
  commands = AppEnv.commands.add(document.body, {
    'next-theme:toggle-sidebar': () => require('./sidebar').toggle(),
    'next-theme:toggle-mode': () => require('./theme-mode').toggle(),
    'next-theme:toggle-custom-css': () => require('./custom-css').toggle(),
  });
}

function whenBooted(callback) {
  const check = () => {
    if (!active) return;
    if (AppEnv.bootComplete) {
      const { WorkspaceStore } = require('mailspring-exports');
      if (!AppEnv.isMainWindow() || WorkspaceStore.Location.RootSidebar) return callback();
    }
    bootTimer = setTimeout(check, 25);
  };
  check();
}

module.exports = {
  activate() {
    active = true;
    attempt('config', () => require('./config').install());
    attempt('mica', () => require('./mica').activate());
    attempt('light/dark mode', () => require('./theme-mode').activate());
    attempt('replaced plugins', skipSupersededPlugins);
    attempt('icons', () => require('./icons').activate());
    attempt('custom CSS', () => require('./custom-css').activate());
    whenBooted(startParts);
  },

  deactivate() {
    active = false;
    clearTimeout(bootTimer);
    started.forEach(part => attempt('cleanup', () => part.deactivate()));
    started = [];
    if (commands) commands.dispose();
    commands = null;
    attempt('cleanup', () => require('./custom-css').deactivate());
    attempt('cleanup', () => require('./icons').deactivate());
    attempt('cleanup', () => require('./theme-mode').deactivate());
    attempt('cleanup', () => require('./mica').deactivate());
    attempt('cleanup', forgetModules);
  },
};
