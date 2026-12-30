// The account switcher as a circle with the initials of the email address.
//
// Mailspring draws the switcher itself, so the letters and their color go to the
// stylesheet, which draws the circle in the sidebar and in the top bar alike.
// All accounts together have no initials; they get an icon in the circle.
const { AccountStore, FocusedPerspectiveStore, Utils } = require('mailspring-exports');
const config = require('./config');
const { initialsFor } = require('./avatars');

const CLASSES = ['next-account-initials', 'next-account-single'];
const VARS = ['--next-account-text', '--next-hue'];

let disposers = [];

function clear() {
  document.body.classList.remove(...CLASSES);
  VARS.forEach(name => document.body.style.removeProperty(name));
}

function apply() {
  if (config.get('accountType') !== 'initials') return clear();
  const ids = FocusedPerspectiveStore.sidebarAccountIds();
  const account = ids.length === 1 && AccountStore.accountForId(ids[0]);
  document.body.classList.add('next-account-initials');
  document.body.classList.toggle('next-account-single', !!account);
  if (!account) return;
  const email = account.emailAddress || '';
  const letters = initialsFor({ email: email.split('@')[0].split('+')[0].replace(/_/g, '.') });
  document.body.style.setProperty('--next-account-text', JSON.stringify(letters));
  document.body.style.setProperty('--next-hue', Utils.hueForString(email));
}

module.exports = {
  start() {
    apply();
    disposers = [FocusedPerspectiveStore.listen(apply), AccountStore.listen(apply), config.watch(['accountType'], apply)];
  },
  deactivate() {
    disposers.forEach(d => d());
    disposers = [];
    clear();
  },
};
