// Sender avatars for the thread list and message headers.
//
// A person's Gravatar is tried first, then their company's logo, then initials.
// Initials are always drawn underneath, so rows never flash empty.
// Based on mailspring-avatars (MIT) by sitebase / Striffly.
const crypto = require('crypto');
const { React, ComponentRegistry, FocusedPerspectiveStore, Utils } = require('mailspring-exports');
const config = require('./config');

const LOGO_TOKEN = 'pk_S890TA6wQjij2BYJiE8Amw'; // publishable key from mailspring-avatars
const SETTINGS = ['avatars', 'onlineAvatars', 'squareAvatars'];

const RETRY_AFTER = 10 * 60 * 1000;

// Image URLs that failed, and when. Shared by every row, and kept per URL: two
// rows from one sender fail together, which must not rule out the next source.
const failed = new Map();
const loaded = new Set();
let connection = 0; // goes up when the computer comes back online, to load missed images again

// Mailspring counts these as personal mail, like gmail.com, but only the company
// itself writes from them.
const COMPANY_DOMAINS = ['google.com'];

// mail.news.example.co.uk -> example.co.uk
function baseDomain(domain) {
  const parts = domain.split('.');
  const secondLevel = parts.length > 2 && /^(co|com|org|net|gov|ac|edu)$/.test(parts[parts.length - 2]);
  return parts.slice(secondLevel ? -3 : -2).join('.');
}

function sourcesFor(email) {
  const address = (email || '').trim().toLowerCase();
  if (!address.includes('@')) return [];
  const hash = crypto.createHash('md5').update(address).digest('hex');
  const list = [`https://secure.gravatar.com/avatar/${hash}?s=96&d=404`];
  // gmail.com and friends say nothing about the person writing.
  const host = address.split('@').pop();
  if (COMPANY_DOMAINS.includes(host) || !Utils.emailHasCommonDomain(address)) {
    const domain = encodeURIComponent(baseDomain(host));
    list.push(`https://img.logo.dev/${domain}?token=${LOGO_TOKEN}&size=96&format=png&fallback=404`);
  }
  return list;
}

function initialsFor(contact) {
  const name = (contact.name || contact.email || '?').replace(/[^\p{L}\p{N}\s.@-]/gu, '').trim();
  const words = name.split(/[\s.@-]+/).filter(Boolean);
  if (!words.length) return '?';
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]];
  return letters.map(w => Array.from(w)[0]).join('').toUpperCase();
}

const usable = src => !failed.has(src) || Date.now() - failed.get(src) > RETRY_AFTER;

class Avatar extends React.Component {
  static displayName = 'NextAvatar';

  onError = event => {
    // Without a connection every image fails, which says nothing about the sender.
    if (navigator.onLine) failed.set(event.target.getAttribute('src'), Date.now());
    this.forceUpdate();
  };

  onLoad = event => {
    loaded.add(event.target.getAttribute('src'));
    event.target.classList.add('loaded');
  };

  render() {
    const { contact } = this.props;
    const hue = Utils.hueForString(contact.email || contact.name);
    const src = config.get('onlineAvatars') && sourcesFor(contact.email).find(usable);
    return React.createElement(
      'div',
      {
        className: `next-avatar${config.get('squareAvatars') ? ' square' : ''}`,
        style: { '--next-hue': hue },
        'aria-hidden': 'true',
      },
      initialsFor(contact),
      src
        ? React.createElement('img', {
            key: `${connection}:${src}`,
            src,
            alt: '',
            draggable: false,
            className: loaded.has(src) ? 'loaded' : '',
            onLoad: this.onLoad,
            onError: this.onError,
          })
        : null
    );
  }
}

const rows = new Set();
function onOnline() {
  connection += 1;
  rows.forEach(row => row.forceUpdate());
}

// Re-renders when an avatar setting changes or the connection comes back.
function withSettings(displayName, contactFor) {
  return class extends React.Component {
    static displayName = displayName;
    static containerRequired = false;

    componentDidMount() {
      this._unwatch = config.watch(SETTINGS, () => this.forceUpdate());
      rows.add(this);
    }
    componentWillUnmount() {
      this._unwatch();
      rows.delete(this);
    }
    render() {
      const contact = config.get('avatars') ? contactFor(this.props) : null;
      return contact ? React.createElement(Avatar, { key: contact.email, contact }) : null;
    }
  };
}

const isMe = contact => typeof contact.isMe === 'function' && contact.isMe();

// Whoever wrote last, not counting you. In Sent, the person you wrote to.
function threadContact({ thread, messages }) {
  if (!thread || messages) return null; // `messages` is only passed by the reading pane's label row
  if (!FocusedPerspectiveStore.current().isSent()) {
    const authors = (thread.__messages || []).filter(m => !m.draft).map(m => m.from && m.from[0]);
    const author = authors.reverse().find(c => c && !isMe(c));
    if (author) return author;
  }
  const people = thread.participants || [];
  const others = people.filter(c => !isMe(c));
  return others[others.length - 1] || people[people.length - 1] || null;
}

const ThreadAvatar = withSettings('NextThreadAvatar', threadContact);
const MessageAvatar = withSettings('NextMessageAvatar', ({ message }) => message && message.from && message.from[0]);

module.exports = {
  Avatar,
  initialsFor,
  start() {
    // The label slot is the only one present in both the wide and the narrow
    // list; the stylesheet positions the avatar at the start of the row.
    ComponentRegistry.register(ThreadAvatar, { role: 'Thread:MailLabel' });
    ComponentRegistry.register(MessageAvatar, { role: 'MessageHeaderStatus' });
    window.addEventListener('online', onOnline);
  },
  deactivate() {
    window.removeEventListener('online', onOnline);
    ComponentRegistry.unregister(ThreadAvatar);
    ComponentRegistry.unregister(MessageAvatar);
  },
};
