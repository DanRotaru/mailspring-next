// Shortens "Search name@example.com" in the search field to "Search".
const { FocusedPerspectiveStore, localized } = require('mailspring-exports');
const config = require('./config');

const SHEET = 'mailspring-next:search';

let disposers = [];

function removeSheet() {
  const sheet = AppEnv.styles.styleElementsBySourcePath[SHEET];
  if (sheet) AppEnv.styles.removeStyleElement(sheet);
}

// Mailspring names the account only for a single account's inbox, or a view of
// it without folders. Starred, Unread and folders show their own name instead.
function showsAccount() {
  const view = FocusedPerspectiveStore.current();
  if (!view || (view.accountIds || []).length !== 1) return false;
  if ('starred' in view || 'unread' in view) return false;
  return view.isInbox() || !view.categories().length;
}

function apply() {
  if (!config.get('hideSearchEmail') || !showsAccount()) return removeSheet();
  const text = 'body .thread-search-bar.placeholder .tokenizing-contenteditable .layer-tokens';
  AppEnv.styles.addStyleSheet(
    `${text} > * { display: none; }\n${text}::before { content: ${JSON.stringify(localized('Search'))}; }`,
    { sourcePath: SHEET, priority: 2 }
  );
}

module.exports = {
  start() {
    apply();
    disposers = [FocusedPerspectiveStore.listen(apply), config.watch(['hideSearchEmail'], apply)];
  },
  deactivate() {
    disposers.forEach(d => d());
    disposers = [];
    removeSheet();
  },
};
