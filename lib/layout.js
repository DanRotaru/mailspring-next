// Turns the layout settings into classes on <body> for the stylesheets.
//
// Navigation, meaning the buttons for Mail, Calendar, Contacts and so on:
//   separate  its own bar on the left, as Mailspring has it
//   combined  the folders take over that bar, with the buttons at its bottom
//   hidden    no bar in Mail; other sections keep it, or there'd be no way back
const { WorkspaceStore } = require('mailspring-exports');
const config = require('./config');

const CLASSES = ['next-compose-plain', 'next-translation-below', 'next-translation-off', 'next-unsubscribe-below', 'next-unsubscribe-off', 'next-avatar-center', 'next-account-bottom', 'next-account-header', 'next-account-icon', 'next-chevron-off', 'next-chevron-still', 'next-nav-docked', 'next-nav-hidden'];

let disposers = [];

function hasFolders() {
  const root = WorkspaceStore.rootSheet();
  const columns = (root && root.columns[WorkspaceStore.layoutMode()]) || [];
  return columns.some(c => c.id === 'RootSidebar' && !WorkspaceStore.isLocationHidden(c));
}

function apply() {
  const navigation = config.get('navigation');
  const folders = hasFolders();
  const covered = WorkspaceStore.sheetStack().length > 1; // an email opened over the list
  const combined = navigation === 'combined';
  const on = {
    'next-compose-plain': !config.get('composePrimary'),
    'next-translation-below': config.get('translationPosition') === 'bottom',
    'next-translation-off': config.get('translationPosition') === 'hide',
    'next-unsubscribe-below': config.get('unsubscribePosition') === 'bottom',
    'next-unsubscribe-off': config.get('unsubscribePosition') === 'hide',
    'next-avatar-center': config.get('avatarPosition') === 'center',
    'next-account-bottom': config.get('accountPosition') === 'bottom',
    'next-account-header': config.get('accountPosition') === 'header',
    'next-account-icon': config.get('accountType') === 'icon',
    'next-chevron-off': !config.get('folderChevron'),
    'next-chevron-still': !config.get('folderChevronMove'),
    'next-nav-docked': combined && folders && !covered,
    'next-nav-hidden': folders && (navigation === 'hidden' || (combined && covered)),
  };
  let changed = false;
  for (const name of CLASSES) {
    if (document.body.classList.contains(name) === !!on[name]) continue;
    document.body.classList.toggle(name, !!on[name]);
    changed = true;
  }
  // Mailspring's toolbar measures the columns when the window resizes.
  if (changed) window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

module.exports = {
  start() {
    apply();
    disposers = [
      WorkspaceStore.listen(apply),
      config.watch(['navigation', 'composePrimary', 'translationPosition', 'unsubscribePosition', 'avatarPosition', 'accountPosition', 'accountType', 'folderChevron', 'folderChevronMove'], apply),
    ];
  },
  deactivate() {
    disposers.forEach(d => d());
    disposers = [];
    document.body.classList.remove(...CLASSES);
  },
};
