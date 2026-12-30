const { React, ComponentRegistry, WorkspaceStore, AccountStore, FocusedPerspectiveStore } = require('mailspring-exports');
const config = require('./config');
const mode = require('./theme-mode');
const cog = require('./cog');
const sidebar = require('./sidebar');
const { Icon } = require('./icons');
const { openSettings } = require('./settings-modal');
const { displayName: THEME_NAME } = require('../package.json');

const SPIN_MS = 1200;
const GITHUB_URL = 'https://github.com/Foundry376/Mailspring';

// lib/toolbar-layout.js finds the buttons by their id and sets their order.
const ToolbarButton = ({ id, icon, label, onClick, className = '' }) =>
  React.createElement(
    'button',
    {
      className: `next-toolbar-button next-button-${id} ${className}`,
      title: label,
      'aria-label': label,
      tabIndex: 0,
      onClick,
    },
    React.createElement(Icon, { name: icon })
  );

// The switcher in the sidebar owns the menu, which opens at the pointer; it is
// hidden there but still answers.
class AccountButton extends React.Component {
  static displayName = 'NextAccountButton';

  componentDidMount() {
    const update = () => this.forceUpdate();
    this._unlisten = [FocusedPerspectiveStore.listen(update), AccountStore.listen(update)];
  }
  componentWillUnmount() {
    this._unlisten.forEach(stop => stop());
  }
  onClick = () => {
    const switcher = document.querySelector('.account-switcher');
    if (switcher) switcher.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  };
  render() {
    const ids = FocusedPerspectiveStore.sidebarAccountIds();
    const account = ids.length === 1 && AccountStore.accountForId(ids[0]);
    return React.createElement(ToolbarButton, {
      id: 'account',
      icon: 'chevrons-up-down',
      label: `Switch account (${account ? account.label : 'All Accounts'})`,
      onClick: this.onClick,
    });
  }
}

class SidebarButton extends React.Component {
  static displayName = 'NextSidebarButton';

  componentDidMount() {
    this._unwatch = config.watch(['sidebarCollapsed'], () => this.forceUpdate());
  }
  componentWillUnmount() {
    this._unwatch();
  }
  render() {
    const collapsed = config.get('sidebarCollapsed');
    return React.createElement(ToolbarButton, {
      id: 'sidebar',
      icon: 'panel-left',
      label: collapsed ? 'Keep sidebar open' : 'Collapse sidebar',
      onClick: sidebar.toggle,
    });
  }
}

class RefreshButton extends React.Component {
  static displayName = 'NextRefreshButton';

  state = { spinning: false };

  componentWillUnmount() {
    clearTimeout(this._timer);
  }

  // Mailspring doesn't report when a manual sync ends, so the spin only
  // confirms the click.
  onClick = () => {
    AppEnv.commands.dispatch('window:sync-mail-now');
    clearTimeout(this._timer);
    this.setState({ spinning: true });
    this._timer = setTimeout(() => this.setState({ spinning: false }), SPIN_MS);
  };

  render() {
    return React.createElement(ToolbarButton, {
      id: 'refresh',
      icon: 'refresh',
      label: 'Refresh',
      className: this.state.spinning ? 'spinning' : '',
      onClick: this.onClick,
    });
  }
}

class ModeButton extends React.Component {
  static displayName = 'NextModeButton';

  componentDidMount() {
    this._sub = AppEnv.themes.onDidChangeActiveThemes(() => this.forceUpdate());
  }
  componentWillUnmount() {
    this._sub.dispose();
  }
  render() {
    const dark = mode.current() === 'dark';
    return React.createElement(ToolbarButton, {
      id: 'mode',
      icon: dark ? 'sun' : 'moon',
      label: dark ? 'Switch to light mode' : 'Switch to dark mode',
      onClick: mode.toggle,
    });
  }
}

const SettingsButton = () =>
  React.createElement(ToolbarButton, {
    id: 'settings',
    icon: 'sliders',
    label: 'Theme settings',
    onClick: openSettings,
  });
SettingsButton.displayName = 'NextSettingsButton';

// Above the list of pages in Mailspring's Preferences.
const PreferencesButton = () =>
  React.createElement(
    'div',
    { className: 'next-preferences-button' },
    React.createElement(
      'button',
      { className: 'btn btn-emphasis', onClick: openSettings },
      React.createElement(Icon, { name: 'sliders' }),
      React.createElement('span', null, 'Theme Settings')
    )
  );
PreferencesButton.displayName = 'NextPreferencesButton';

// In the top bar over that list.
const About = () => {
  const version = AppEnv.getVersion(); // 2.0.3-c1b76cb4
  return React.createElement(
    'div',
    { className: 'next-about', title: `Mailspring ${version}` },
    React.createElement('span', { className: 'next-about-app' }, 'Mailspring'),
    React.createElement('span', { className: 'next-about-version' }, version.split('-')[0]),
    React.createElement(
      'button',
      {
        className: 'next-about-link',
        title: GITHUB_URL,
        'aria-label': 'Mailspring on GitHub',
        onClick: () => AppEnv.windowEventHandler.openLink({ href: GITHUB_URL }),
      },
      React.createElement('span', { className: 'next-icon', 'aria-hidden': 'true' })
    ),
    React.createElement('span', { className: 'next-about-theme' }, THEME_NAME)
  );
};
About.displayName = 'NextAbout';

let unwatch = null;

function place(Button, wanted, location) {
  if (wanted) ComponentRegistry.register(Button, { location });
  else ComponentRegistry.unregister(Button);
}

// The two that depend on the settings.
function placeButtons() {
  const { Location, Sheet } = WorkspaceStore;
  place(AccountButton, config.get('accountPosition') === 'header', Location.RootSidebar.Toolbar);
  place(SettingsButton, !cog.replacesButton(), Sheet.Global.Toolbar.Right);
}

module.exports = {
  start() {
    placeButtons();
    unwatch = config.watch(['accountPosition', ...cog.KEYS], placeButtons);
    for (const Button of [SidebarButton, RefreshButton]) {
      ComponentRegistry.register(Button, { location: WorkspaceStore.Location.RootSidebar.Toolbar });
    }
    ComponentRegistry.register(ModeButton, { location: WorkspaceStore.Sheet.Global.Toolbar.Right });
    const preferences = WorkspaceStore.Location.PreferencesSidebar;
    if (preferences) {
      ComponentRegistry.register(PreferencesButton, { location: preferences });
      ComponentRegistry.register(About, { location: preferences.Toolbar });
    }
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    [AccountButton, SidebarButton, RefreshButton, ModeButton, SettingsButton, PreferencesButton, About].forEach(b =>
      ComponentRegistry.unregister(b)
    );
  },
};
