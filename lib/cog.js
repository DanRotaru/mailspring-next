// The cog among the navigation buttons can open the theme's settings instead of
// Mailspring's Preferences. The button for them in the top bar then goes.
const config = require('./config');

const ROLE = { role: 'NavRail:FooterItem' };
const ORIGINAL = 'PreferencesNavRailItem';
const KEYS = ['cogOpensTheme', 'navigation', 'navHidden'];

let original = null;
let unwatch = null;

const isOn = () => config.get('cogOpensTheme');

const ThemeNavRailItem = () => {
  const { React, WorkspaceStore } = require('mailspring-exports');
  const { NavRailItem } = require('mailspring-component-kit');
  return React.createElement(NavRailItem, {
    label: 'Theme settings',
    iconName: 'settings.png',
    onClick: () => require('./settings-modal').openSettings(),
    isActive: () => WorkspaceStore.rootSheet().id === 'Preferences',
  });
};
ThemeNavRailItem.displayName = 'NextThemeNavRailItem';

function apply() {
  const { ComponentRegistry } = require('mailspring-exports');
  if (isOn() && !original) {
    original = ComponentRegistry.findComponentsMatching(ROLE).find(c => c.displayName === ORIGINAL) || null;
    if (!original) return;
    ComponentRegistry.unregister(original);
    ComponentRegistry.register(ThemeNavRailItem, ROLE);
  } else if (!isOn() && original) {
    restore();
  }
}

function restore() {
  const { ComponentRegistry } = require('mailspring-exports');
  if (!original) return;
  ComponentRegistry.unregister(ThemeNavRailItem);
  ComponentRegistry.register(original, ROLE);
  original = null;
}

module.exports = {
  KEYS,
  isOn,
  // Without the cog in sight the top bar has to keep its button, or there would
  // be no way back to the settings.
  replacesButton: () =>
    isOn() && config.get('navigation') !== 'hidden' && !config.get('navHidden').includes('preferences'),
  start() {
    apply();
    unwatch = config.watch(['cogOpensTheme'], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    restore();
  },
};
