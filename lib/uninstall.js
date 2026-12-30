// Deleting the theme while it is selected leaves Mailspring remembering it as
// the current one. Installing it again then changes nothing, so it would not
// load until another theme had been picked. Two things prevent that:
//
// - When the files disappear, let go of the selection while this code is still
//   in memory.
// - They can also be deleted while Mailspring is closed. So config.json never
//   names the theme as the current one for long: it is selected as both the light
//   and the dark theme of "Switch themes with the system". That loads just the
//   same, but installing the theme is always a change, which applies it.
//   Mailspring is told the theme is selected the usual way, so its Preferences
//   look and work as if it were.
const fs = require('fs');
const path = require('path');
const config = require('./config');

const manifest = path.join(__dirname, '..', 'package.json');
const GRACE = 3000; // an update may remove the folder before copying the new one

const NAME = 'mailspring-next';
const AUTOMATIC = 'ui-automatic';
const THEME = 'core.theme';
const SIDES = ['core.appearance.lightThemeName', 'core.appearance.darkThemeName'];

let timer = null;
let holdTimer = null;
let active = false;
let patched = null; // Mailspring's theme manager, while it is being told so

function unpatch() {
  if (!patched) return;
  delete patched.getConfiguredThemeName;
  delete patched.setActiveTheme;
  patched = null;
}

// Puts back the themes Mailspring had for the system's light and dark mode.
function restoreSides() {
  const saved = config.get('systemThemes');
  if (saved.length !== SIDES.length) return;
  config.set('systemThemes', []);
  SIDES.forEach((key, i) => {
    if (AppEnv.config.get(key) === NAME) AppEnv.config.set(key, saved[i] || undefined);
  });
}

function hold() {
  if (AppEnv.config.get(THEME) === NAME) {
    if (config.get('systemThemes').length !== SIDES.length) {
      config.set('systemThemes', SIDES.map(key => AppEnv.config.get(key) || ''));
    }
    SIDES.forEach(key => AppEnv.config.set(key, NAME));
    AppEnv.config.set(THEME, AUTOMATIC);
  }
  // Without saved themes it was the user who chose to follow the system.
  if (patched || config.get('systemThemes').length !== SIDES.length) return;
  patched = AppEnv.themes;
  patched.getConfiguredThemeName = () => NAME;
  patched.setActiveTheme = name => {
    const themes = patched;
    unpatch();
    themes.setActiveTheme(name);
    if (name !== NAME) restoreSides();
    else if (active) hold(); // it was selected already
  };
}

function check() {
  clearTimeout(timer);
  if (fs.existsSync(manifest)) return;
  timer = setTimeout(() => {
    if (!fs.existsSync(manifest)) AppEnv.themes.setActiveTheme(AUTOMATIC);
  }, GRACE);
}

module.exports = {
  start() {
    active = true;
    // Not right away: Mailspring may still be in the middle of switching to the
    // theme, and would start it a second time.
    holdTimer = setTimeout(hold, 0);
    // Polls, so that it never holds the folder open while it is being deleted.
    fs.watchFile(manifest, { interval: 2000 }, check);
  },

  deactivate() {
    active = false;
    clearTimeout(holdTimer);
    unpatch();
    // Installing it again also ends up here, and then it is selected right after.
    if (![NAME, AUTOMATIC].includes(AppEnv.config.get(THEME))) restoreSides();
    clearTimeout(timer);
    fs.unwatchFile(manifest, check);
  },
};
