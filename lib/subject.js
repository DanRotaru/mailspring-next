// The open email's title, shown in the top bar beside its buttons.
//
// Where the bar has no room for a readable title it stays above the email.
const { React, ComponentRegistry, WorkspaceStore, FocusedContentStore, localized } = require('mailspring-exports');
const config = require('./config');

const MIN_WIDTH = 90;
const SHOWN = 'next-subject-in-toolbar';

class ToolbarSubject extends React.Component {
  static displayName = 'NextToolbarSubject';

  state = { fits: true };

  componentDidMount() {
    this._unlisten = FocusedContentStore.listen(() => this.forceUpdate());
    this._observer = new ResizeObserver(this._measure);
    this._observe();
  }
  componentDidUpdate() {
    this._observe();
  }
  componentWillUnmount() {
    this._unlisten();
    this._observer.disconnect();
    document.body.classList.remove(SHOWN);
  }

  _observe() {
    if (this._observed !== this._el) {
      this._observer.disconnect();
      if (this._el) this._observer.observe(this._el);
      this._observed = this._el;
    }
    this._measure();
  }
  // The element takes whatever space is left over, whether or not it shows text.
  _measure = () => {
    const fits = !!this._el && this._el.offsetWidth >= MIN_WIDTH;
    document.body.classList.toggle(SHOWN, fits);
    if (fits !== this.state.fits) this.setState({ fits });
  };

  render() {
    const thread = FocusedContentStore.focused('thread');
    if (!thread) return React.createElement('span');
    const subject = thread.subject || localized('(No Subject)');
    return React.createElement(
      'div',
      { className: 'next-toolbar-subject', ref: el => (this._el = el), title: subject },
      this.state.fits ? React.createElement('span', null, subject) : null
    );
  }
}

let unwatch = null;

function apply() {
  if (config.get('subjectInToolbar')) {
    ComponentRegistry.register(ToolbarSubject, { location: WorkspaceStore.Location.MessageList.Toolbar });
  } else {
    ComponentRegistry.unregister(ToolbarSubject);
  }
}

module.exports = {
  start() {
    apply();
    unwatch = config.watch(['subjectInToolbar'], apply);
  },
  deactivate() {
    if (unwatch) unwatch();
    unwatch = null;
    ComponentRegistry.unregister(ToolbarSubject);
  },
};
