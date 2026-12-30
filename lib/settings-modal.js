const path = require('path');
const { React, Actions, localized } = require('mailspring-exports');
const config = require('./config');
const themeMode = require('./theme-mode');
const toolbar = require('./toolbar-layout');
const sidebarLayout = require('./sidebar-layout');
const customCss = require('./custom-css');
const mica = require('./mica');
const colorThemes = require('./color-themes');
const cog = require('./cog');
const { PACKS, Icon } = require('./icons');
const { displayName: THEME_NAME, version: THEME_VERSION } = require('../package.json');

const h = React.createElement;
const DONATE_URL = 'https://buymeacoffee.com/widget/page/danrotaru';
const AUTHOR_URL = 'https://dan13.me/?utm_source=mailspring-next';
const PANELS = 'core.workspace.mode';
const ZOOM = 'core.workspace.interfaceZoom';
const ADAPT_EMAILS = 'core.appearance.adaptEmailsInDarkThemes';
const PREVIEW = ['inbox', 'star', 'sent', 'archive', 'trash', 'settings'];
const MODES = [
  { id: 'light', title: 'Light', icon: 'sun' },
  { id: 'dark', title: 'Dark', icon: 'moon' },
  { id: 'system', title: 'System', icon: 'monitor' },
];
// The same choice as in Mailspring's Preferences > Appearance.
const PANEL_MODES = [
  { id: 'list', title: localized('Single Panel'), hint: 'Emails open over the list' },
  { id: 'split', title: localized('Two Panel'), hint: 'Email beside the list' },
  { id: 'splitVertical', title: localized('Two Panel Vertical'), hint: 'Email under the list' },
];
const AVATAR_POSITIONS = [
  { id: 'top', title: 'Top' },
  { id: 'center', title: 'Center' },
];
const BAR_POSITIONS = [
  { id: 'top', title: 'Top' },
  { id: 'bottom', title: 'Bottom' },
  { id: 'hide', title: 'Hide' },
];
const ACCOUNT_POSITIONS = [
  { id: 'top', title: 'Top' },
  { id: 'bottom', title: 'Bottom' },
  { id: 'header', title: 'Top bar' },
];
const ACCOUNT_TYPES = [
  { id: 'arrows', title: 'Arrows' },
  { id: 'initials', title: 'Initials' },
  { id: 'icon', title: 'User icon' },
];
const SIDEBAR_HOVER = [
  { id: 'expand', title: 'Expand' },
  { id: 'tooltips', title: 'Tooltips' },
];
const NAVIGATION = [
  { id: 'separate', title: 'Separate bar', hint: 'Mail, Calendar and the rest in their own bar' },
  { id: 'combined', title: 'Combined', hint: 'Folders in the left bar, Mail and Calendar below them' },
  { id: 'hidden', title: 'Hidden', hint: 'Folders only. The bar still shows outside Mail' },
];

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 1.4;

const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

// Arrow keys move the choice, Tab leaves the group.
function moveChoice(e, options, value, onChange) {
  const step = STEPS[e.key];
  if (!step) return;
  e.preventDefault();
  const idx = options.findIndex(o => o.id === value);
  const next = (idx + step + options.length) % options.length;
  onChange(options[next].id);
  e.currentTarget.children[next].focus();
}

// `named` is for options that only show a color or picture.
const Choices = ({ label, className, options, value, onChange, renderOption, named }) =>
  h(
    'div',
    { role: 'radiogroup', 'aria-label': label, className, onKeyDown: e => moveChoice(e, options, value, onChange) },
    options.map(o =>
      h(
        'button',
        {
          key: o.id,
          type: 'button',
          role: 'radio',
          'aria-checked': o.id === value,
          'aria-label': o.title,
          title: named ? o.title : undefined,
          tabIndex: o.id === value ? 0 : -1,
          onClick: () => onChange(o.id),
        },
        renderOption(o)
      )
    )
  );

const Switch = ({ label, checked, disabled, onChange }) =>
  h(
    'button',
    {
      type: 'button',
      role: 'switch',
      className: 'next-switch',
      'aria-checked': checked,
      'aria-label': label,
      disabled,
      tabIndex: 0,
      onClick: () => onChange(!checked),
    },
    h('span', null)
  );

const Row = ({ label, hint, disabled, tag = 'div', children }) =>
  h(
    tag,
    { className: `next-row${disabled ? ' disabled' : ''}` },
    h('span', { className: 'next-row-text' }, h('span', null, label), hint ? h('small', null, hint) : null),
    children
  );

const Toggle = ({ label, hint, checked, disabled, onChange }) =>
  h(Row, { label, hint, disabled, tag: 'label' }, h(Switch, { label, checked, disabled, onChange }));

// A switch bound to one of the theme's settings.
const Setting = ({ name, ...props }) =>
  h(Toggle, { ...props, checked: config.get(name), onChange: v => config.set(name, v) });

const Section = ({ title, action, children }) =>
  h('section', null, h('div', { className: 'next-section-title' }, h('h3', null, title), action), children);

// ---------------------------------------------------------------- appearance
class CustomColor extends React.Component {
  static displayName = 'NextCustomColor';

  state = { text: config.get('accentCustom') };

  componentWillUnmount() {
    if (this._timer) this._save();
  }

  // The picker reports every pixel the pointer crosses: show each color, save the last.
  _change = text => {
    this.setState({ text });
    const color = config.parseHex(text);
    if (!color) return;
    this._color = color;
    themeMode.previewAccent(color);
    clearTimeout(this._timer);
    this._timer = setTimeout(this._save, 250);
  };
  _save = () => {
    clearTimeout(this._timer);
    this._timer = null;
    config.set('accentCustom', this._color);
  };

  render() {
    const { text } = this.state;
    const color = config.parseHex(text);
    return h(
      Row,
      { label: 'Custom color', hint: color ? 'HEX, for example #0ea5e9' : 'Enter 3 or 6 digits, 0-9 and A-F' },
      h(
        'span',
        { className: 'next-color' },
        h('input', {
          type: 'color',
          'aria-label': 'Pick a color',
          value: color || this._color || config.get('accentCustom'),
          onChange: e => this._change(e.target.value),
        }),
        h('input', {
          type: 'text',
          'aria-label': 'HEX color',
          'aria-invalid': !color,
          spellCheck: false,
          maxLength: 7,
          value: text,
          onChange: e => this._change(e.target.value),
          onBlur: () => this.setState({ text: color || this._color || config.get('accentCustom') }),
        })
      )
    );
  }
}

const COLOR_THEMES = [{ id: colorThemes.DEFAULT, title: 'Default' }, ...colorThemes.THEMES];

// A thumbnail of the window in the theme's colors.
const ThemePicture = ({ id }) => {
  const { chrome, list, line } = colorThemes.preview(id, themeMode.current());
  return h(
    'span',
    { className: 'next-theme-picture', 'aria-hidden': 'true', style: { background: chrome, '--line': line } },
    h('i', { style: { background: list } }, h('b'), h('b'), h('b'))
  );
};

const AppearancePage = () => {
  const dark = themeMode.current() === 'dark';
  const accents = [...config.ACCENTS, { id: 'custom', title: 'Custom color' }];
  const custom = config.get('accent') === 'custom';
  const themed = config.get('colorTheme') !== colorThemes.DEFAULT;
  return [
    h(
      Section,
      { key: 'mode', title: 'Color mode' },
      h(Choices, {
        label: 'Color mode',
        className: 'next-segments',
        options: MODES,
        value: config.get('mode'),
        onChange: v => config.set('mode', v),
        renderOption: o => [h(Icon, { key: 'i', name: o.icon }), h('span', { key: 't' }, o.title)],
      })
    ),
    h(
      Section,
      { key: 'theme', title: 'Theme' },
      mica.supported() ? h('p', null, 'Mica only works with Default. The other themes turn it off.') : null,
      h(Choices, {
        label: 'Theme',
        className: 'next-themes',
        options: COLOR_THEMES,
        value: config.get('colorTheme'),
        onChange: v => config.set('colorTheme', v),
        renderOption: o => [h(ThemePicture, { key: 'p', id: o.id }), h('span', { key: 't' }, o.title)],
      })
    ),
    h(
      Section,
      { key: 'window', title: 'Window' },
      h(Toggle, {
        label: 'Mica theme',
        hint: mica.paused()
          ? 'Paused: Windows and Next Theme are not both light or both dark. Set the color mode to System'
          : mica.supported()
          ? `The desktop wallpaper tints the top bar and the sidebar${themed ? '. Turning it on brings back the Default theme' : ''}`
          : 'Needs Windows 11, version 22H2 or later',
        checked: mica.chosen(),
        disabled: !mica.supported(),
        onChange: mica.choose,
      }),
      h(Setting, {
        name: 'tooltips',
        label: 'Modern tooltips',
        hint: "In the theme's style instead of the system's",
      })
    ),
    h(
      Section,
      { key: 'accent', title: 'Accent color' },
      h(
        Row,
        { label: 'Color', hint: 'Unread marks, links, switches and focus' },
        h(Choices, {
          label: 'Accent color',
          className: 'next-swatches',
          named: true,
          options: accents,
          value: config.get('accent'),
          onChange: v => config.set('accent', v),
          renderOption: o =>
            o.id === 'custom'
              ? h('span', { className: 'next-swatch-custom' })
              : h('span', { style: { background: dark ? o.dark : o.light } }),
        })
      ),
      custom ? h(CustomColor) : null
    ),
    h(
      Section,
      { key: 'icons', title: 'Icon pack' },
      h(Choices, {
        label: 'Icon pack',
        className: 'next-packs',
        options: PACKS,
        value: config.get('iconPack'),
        onChange: v => config.set('iconPack', v),
        renderOption: pack => [
          h('span', { key: 't', className: 'next-pack-title' }, pack.title),
          h(
            'span',
            { key: 'i', className: 'next-pack-icons' },
            PREVIEW.map(name => h(Icon, { key: name, name, pack: pack.id }))
          ),
        ],
      })
    ),
  ];
};

// -------------------------------------------------------------------- layout
const PanelsPicture = ({ id }) =>
  h(
    'span',
    { className: `next-picture ${id}`, 'aria-hidden': 'true' },
    h('i', { className: 'folders' }, h('b'), h('b'), h('b')),
    h(
      'span',
      { className: 'panels' },
      h('i', { className: 'content' }, h('b'), h('b'), h('b')),
      id === 'list' ? null : h('i', { className: 'content email' }, h('b'))
    )
  );

// A thumbnail of the window for each navigation choice.
const NavigationPicture = ({ id }) =>
  h(
    'span',
    { className: `next-picture ${id}`, 'aria-hidden': 'true' },
    h('i', { className: 'nav' }, h('b'), h('b'), h('b')),
    h('i', { className: 'folders' }, h('b'), h('b'), h('b')),
    h('i', { className: 'content' })
  );

// Mailspring's own setting, with the same range as in its Preferences.
class ScaleSlider extends React.Component {
  static displayName = 'NextScaleSlider';

  state = { dragged: null };
  _input = React.createRef();

  componentDidMount() {
    this._input.current.addEventListener('change', this._save);
  }
  componentWillUnmount() {
    this._input.current.removeEventListener('change', this._save);
  }
  // On release: the slider would move away under the pointer while it scales.
  // React's onChange fires on every step, the browser's own event doesn't.
  _save = () => {
    AppEnv.config.set(ZOOM, Number(this._input.current.value));
    this.setState({ dragged: null });
  };

  render() {
    const { dragged } = this.state;
    const value = Number(dragged === null ? AppEnv.config.get(ZOOM) : dragged) || 1;
    const at = Math.min(1, Math.max(0, (value - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)));
    const percent = `${Math.round(value * 100)}%`;
    return h(
      'span',
      { className: 'next-slider' },
      h('input', {
        ref: this._input,
        type: 'range',
        'aria-label': 'Interface scale',
        'aria-valuetext': percent,
        min: MIN_ZOOM,
        max: MAX_ZOOM,
        step: 0.05,
        value,
        style: { '--at': at },
        onChange: e => this.setState({ dragged: e.target.value }),
      }),
      h('output', null, percent)
    );
  }
}

const LayoutPage = () => [
  h(
    Section,
    { key: 'scale', title: 'Size' },
    h(Row, { label: 'Interface scale', hint: 'Text, icons and spacing. Emails you send keep their size' }, h(ScaleSlider))
  ),
  h(
    Section,
    { key: 'panels', title: 'Layout' },
    h(Choices, {
      label: 'Layout',
      className: 'next-navigation',
      options: PANEL_MODES,
      value: AppEnv.config.get(PANELS),
      onChange: id => AppEnv.commands.dispatch(`navigation:${id}-mode-off`),
      renderOption: o => [
        h(PanelsPicture, { key: 'p', id: o.id }),
        h('span', { key: 't', className: 'next-pack-title' }, o.title),
        h('small', { key: 'h' }, o.hint),
      ],
    })
  ),
  h(
    Section,
    { key: 'nav', title: 'Navigation' },
    h(Choices, {
      label: 'Navigation',
      className: 'next-navigation',
      options: NAVIGATION,
      value: config.get('navigation'),
      onChange: v => config.set('navigation', v),
      renderOption: o => [
        h(NavigationPicture, { key: 'p', id: o.id }),
        h('span', { key: 't', className: 'next-pack-title' }, o.title),
        h('small', { key: 'h' }, o.hint),
      ],
    })
  ),
];

// --------------------------------------------------------- lists of buttons
// `layout` is lib/toolbar-layout.js or lib/sidebar-layout.js.
class ButtonList extends React.Component {
  static displayName = 'NextButtonList';

  state = { dragged: null, order: null };

  _items() {
    const items = this.props.layout.entries(this.props.side);
    const { order } = this.state;
    return order ? order.map(id => items.find(i => i.id === id)).filter(Boolean) : items;
  }
  _save(ids) {
    this.props.layout.setOrder(this.props.side, ids);
  }
  _move(idx, step) {
    const ids = this._items().map(i => i.id);
    const [id] = ids.splice(idx, 1);
    ids.splice(idx + step, 0, id);
    this._save(ids);
  }
  _onDragStart = (e, id) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    this.setState({ dragged: id, order: this._items().map(i => i.id) });
  };
  _onDragOver = (e, id) => {
    const { dragged, order } = this.state;
    if (!dragged) return;
    e.preventDefault();
    if (id === dragged) return;
    const box = e.currentTarget.getBoundingClientRect();
    const after = e.clientY > box.top + box.height / 2;
    const next = order.filter(other => other !== dragged);
    next.splice(next.indexOf(id) + (after ? 1 : 0), 0, dragged);
    if (next.join() !== order.join()) this.setState({ order: next });
  };
  _onDrop = e => {
    if (!this.state.dragged) return;
    e.preventDefault();
    this._save(this.state.order);
  };
  _onDragEnd = () => this.setState({ dragged: null, order: null });

  _renderControl(item) {
    if (item.divider) {
      const ids = this._items().map(i => i.id);
      return h(
        'button',
        {
          type: 'button',
          className: 'next-mini',
          'aria-label': 'Remove divider',
          title: 'Remove divider',
          onClick: () => this._save(ids.filter(id => id !== item.id)),
        },
        h(Icon, { name: 'close', size: 14 })
      );
    }
    if (item.locked) return h('small', null, 'Always shown');
    return h(Switch, {
      label: `Show ${item.title}`,
      checked: !item.hidden,
      onChange: show => this.props.layout.setHidden(this.props.side, item.id, !show),
    });
  }

  render() {
    const items = this._items();
    const last = items.filter(i => !i.fixed).length - 1;
    const arrow = (idx, step, label, icon, last) =>
      h(
        'button',
        {
          type: 'button',
          className: 'next-mini',
          'aria-label': label,
          title: label,
          disabled: idx === last,
          onClick: () => this._move(idx, step),
        },
        h(Icon, { name: icon, size: 14 })
      );
    return h(
      'ul',
      { className: 'next-list', onDrop: this._onDrop },
      items.map((item, idx) =>
        h(
          'li',
          {
            key: item.id,
            draggable: !item.fixed,
            className: [
              item.id === this.state.dragged && 'dragged',
              item.hidden && 'off',
              item.divider && 'quiet',
              item.fixed && 'fixed',
            ]
              .filter(Boolean)
              .join(' '),
            onDragStart: e => this._onDragStart(e, item.id),
            onDragOver: item.fixed ? undefined : e => this._onDragOver(e, item.id),
            onDragEnd: this._onDragEnd,
          },
          h('span', { className: 'next-grip', 'aria-hidden': 'true' }),
          item.icon ? h(Icon, { name: item.icon }) : h('span', { className: 'next-divider' }),
          h('span', { className: 'next-list-title' }, item.title),
          arrow(idx, -1, `Move ${item.title} earlier`, 'chevron-up', 0),
          arrow(idx, 1, `Move ${item.title} later`, 'chevron-down', last),
          h('span', { className: 'next-list-control' }, this._renderControl(item))
        )
      )
    );
  }
}

const TextButton = ({ children, ...props }) => h('button', { type: 'button', className: 'next-text-button', ...props }, children);

// ------------------------------------------------------------------- toolbar
const ToolbarPage = () => [
  h(
    Section,
    { key: 'style', title: 'Style' },
    h(Setting, {
      name: 'composePrimary',
      label: 'Highlight the Compose button',
      hint: 'Off shows only its icon, like the other buttons',
    }),
    h(Setting, {
      name: 'subjectInToolbar',
      label: 'Email title in the top bar',
      hint: 'Beside the buttons. Stays above the email where there is no room',
    }),
    h(Setting, {
      name: 'wideSearch',
      label: 'Wide search field',
      hint: 'A bit wider, where there is room',
    }),
    h(Setting, {
      name: 'hideSearchEmail',
      label: 'Hide the email in the search field',
      hint: 'Says only “Search” when one account is open',
    })
  ),
  h(
    Section,
    {
      key: 'right',
      title: 'Buttons over the email',
      action: h(TextButton, { onClick: toolbar.addDivider }, 'Add divider'),
    },
    h('p', null, 'Drag to reorder. Some buttons only appear for certain emails or accounts.'),
    h(ButtonList, { layout: toolbar, side: 'toolbarRight' })
  ),
  h(Section, { key: 'left', title: 'Buttons over the sidebar' }, h(ButtonList, { layout: toolbar, side: 'toolbarLeft' })),
  h(
    'div',
    { key: 'reset', className: 'next-reset' },
    h(TextButton, { disabled: toolbar.isDefault(), onClick: toolbar.reset }, 'Reset buttons to default')
  ),
];

// ------------------------------------------------------------------- sidebar
const SidebarPage = () => [
  h(
    Section,
    { key: 'sidebar', title: 'Sidebar' },
    h(Setting, {
      name: 'sidebarCollapsed',
      label: 'Collapse the sidebar',
      hint:
        config.get('navigation') === 'combined'
          ? 'Leaves a strip of icons'
          : 'Move the pointer to the left edge to bring it back',
    }),
    h(
      Row,
      {
        label: 'When hovered',
        hint:
          config.get('navigation') === 'combined'
            ? 'Open the collapsed sidebar, or only name the icon under the pointer'
            : 'For the strip of icons, which needs the Combined navigation in Layout',
        disabled: !config.get('sidebarCollapsed') || config.get('navigation') !== 'combined',
      },
      h(Choices, {
        label: 'When hovered',
        className: 'next-segments small',
        options: SIDEBAR_HOVER,
        value: config.get('sidebarHover'),
        onChange: v => config.set('sidebarHover', v),
        renderOption: o => o.title,
      })
    ),
    h(
      Row,
      { label: 'Account switcher', hint: 'Under the folders or in the top bar, the folders stay in place when the sidebar opens' },
      h(Choices, {
        label: 'Account switcher',
        className: 'next-segments small',
        options: ACCOUNT_POSITIONS,
        value: config.get('accountPosition'),
        onChange: v => config.set('accountPosition', v),
        renderOption: o => o.title,
      })
    ),
    h(
      Row,
      { label: 'Account switcher type', hint: 'Initials come from the email address' },
      h(Choices, {
        label: 'Account switcher type',
        className: 'next-segments small',
        options: ACCOUNT_TYPES,
        value: config.get('accountType'),
        onChange: v => config.set('accountType', v),
        renderOption: o => o.title,
      })
    )
  ),
  h(
    Section,
    { key: 'chevron', title: 'Chevron' },
    h(Setting, {
      name: 'folderChevron',
      label: 'Show a chevron on hover',
      hint: 'On folders with others inside. Off, they open with the arrow keys',
    }),
    h(Setting, {
      name: 'folderChevronMove',
      label: 'Move the icon and name aside',
      hint: 'Off, the chevron appears in the space beside them',
      disabled: !config.get('folderChevron'),
    })
  ),
  h(
    Section,
    { key: 'folders', title: 'Folders' },
    h('p', null, 'Drag to reorder. Some folders only appear for certain accounts, and labels stay below them.'),
    h(ButtonList, { layout: sidebarLayout, side: 'folderOrder' })
  ),
  h(
    Section,
    { key: 'navigation', title: 'Navigation buttons' },
    h(Setting, {
      name: 'cogOpensTheme',
      label: 'The cog opens Theme settings',
      hint: 'An App settings link in this window opens Preferences, and the Theme settings button leaves the top bar',
    }),
    h('p', null, 'Mail, when hidden, still shows while you are in another section.'),
    h(ButtonList, { layout: sidebarLayout, side: 'navOrder' })
  ),
  h(
    'div',
    { key: 'reset', className: 'next-reset' },
    h(TextButton, { disabled: sidebarLayout.isDefault(), onClick: sidebarLayout.reset }, 'Reset the lists to default')
  ),
];

// ---------------------------------------------------------- reading, senders
const ReadingPage = () => [
  h(
    Section,
    { key: 'dark', title: 'Dark mode' },
    h(Toggle, {
      label: 'Darken emails in dark mode',
      hint: 'Recolors messages that have a white background',
      checked: !!AppEnv.config.get(ADAPT_EMAILS),
      onChange: v => AppEnv.config.set(ADAPT_EMAILS, v),
    })
  ),
  h(
    Section,
    { key: 'bars', title: 'Around the email' },
    h(
      Row,
      { label: 'Unsubscribe button', hint: 'On newsletters, above or below the message' },
      h(Choices, {
        label: 'Unsubscribe button',
        className: 'next-segments small',
        options: BAR_POSITIONS,
        value: config.get('unsubscribePosition'),
        onChange: v => config.set('unsubscribePosition', v),
        renderOption: o => o.title,
      })
    ),
    h(
      Row,
      { label: 'Translation bar', hint: '“Translate from Romanian to English?”' },
      h(Choices, {
        label: 'Translation bar',
        className: 'next-segments small',
        options: BAR_POSITIONS,
        value: config.get('translationPosition'),
        onChange: v => config.set('translationPosition', v),
        renderOption: o => o.title,
      })
    )
  ),
];

const SendersPage = () => {
  const disabled = !config.get('avatars');
  return h(
    Section,
    { title: 'Avatars' },
    h(Setting, { name: 'avatars', label: 'Show avatars' }),
    h(Setting, {
      name: 'onlineAvatars',
      label: 'Look up photos and logos online',
      hint: 'Uses Gravatar and logo.dev. Off shows initials only',
      disabled,
    }),
    h(Setting, { name: 'squareAvatars', label: 'Rounded-square avatars', disabled }),
    h(
      Row,
      { label: 'Position in the email list', hint: 'For rows with several lines', disabled },
      h(Choices, {
        label: 'Position in the email list',
        className: 'next-segments small',
        options: AVATAR_POSITIONS,
        value: config.get('avatarPosition'),
        onChange: v => config.set('avatarPosition', v),
        renderOption: o => o.title,
      })
    )
  );
};

// ---------------------------------------------------------------- custom css
const CSS_EXAMPLE = `/* For example, larger names in the email list */
.thread-list .participants {
  font-size: 16px !important;
}`;

class CssEditor extends React.Component {
  static displayName = 'NextCssEditor';

  state = { css: config.get('customCss') };

  componentWillUnmount() {
    if (this._timer) this._save();
  }
  _change = css => {
    this.setState({ css });
    clearTimeout(this._timer);
    this._timer = setTimeout(this._save, 400);
  };
  _save = () => {
    clearTimeout(this._timer);
    this._timer = null;
    config.set('customCss', this.state.css);
  };
  // Tab indents; Shift+Tab still leaves the field.
  _onKeyDown = e => {
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    document.execCommand('insertText', false, '  ');
  };

  render() {
    const { css } = this.state;
    const rules = customCss.countRules(css);
    const count = css.trim() ? `${rules} ${rules === 1 ? 'rule' : 'rules'} recognized. ` : '';
    const status = `${count}Saved as you type. If a rule has no effect, add !important.`;
    return [
      h('textarea', {
        key: 'editor',
        className: 'next-css',
        'aria-label': 'Custom CSS',
        spellCheck: false,
        placeholder: CSS_EXAMPLE,
        value: css,
        onChange: e => this._change(e.target.value),
        onKeyDown: this._onKeyDown,
      }),
      h('small', { key: 'status', role: 'status' }, status),
    ];
  }
}

// Mailspring's release builds are made without DevTools; this is its own check.
function hasDevTools() {
  try {
    const { resourcePath } = AppEnv.getLoadSettings();
    return require(path.join(resourcePath, 'src', 'developer-tools')).developerToolsAvailable();
  } catch (err) {
    return false;
  }
}

const CssPage = () => {
  const available = hasDevTools();
  return [
    h(
      Section,
      { key: 'css', title: 'Your styles' },
      h(Setting, {
        name: 'customCssEnabled',
        label: 'Use custom CSS',
        hint: 'Ctrl+Alt+C switches it off if a rule hides something you need',
      }),
      h(CssEditor)
    ),
    h(
      Section,
      { key: 'devtools', title: 'DevTools' },
      h(
        Row,
        {
          label: 'Inspect the interface',
          hint: available
            ? 'Find the class names to use in your CSS'
            : 'Not available: this Mailspring release is built with DevTools switched off',
        },
        h(TextButton, { disabled: !available, onClick: () => AppEnv.toggleDevTools() }, 'Toggle DevTools')
      )
    ),
  ];
};

const PAGES = [
  { id: 'appearance', title: 'Appearance', icon: 'sun', Page: AppearancePage },
  { id: 'layout', title: 'Layout', icon: 'monitor', Page: LayoutPage },
  { id: 'sidebar', title: 'Sidebar', icon: 'panel-left', Page: SidebarPage },
  { id: 'toolbar', title: 'Top bar', icon: 'sliders', Page: ToolbarPage },
  { id: 'reading', title: 'Reading', icon: 'mark-read', Page: ReadingPage },
  { id: 'senders', title: 'Senders', icon: 'people', Page: SendersPage },
  { id: 'css', title: 'Custom CSS', icon: 'code', Page: CssPage },
];

// Modals keep clicks to themselves, so Mailspring's own link handling never
// sees these.
const Link = ({ href, children, ...props }) =>
  h(
    'a',
    {
      title: href,
      ...props,
      href,
      onClick: e => {
        e.preventDefault();
        AppEnv.windowEventHandler.openLink({ href });
      },
    },
    children
  );

function openPreferences() {
  Actions.closeModal();
  Actions.openPreferences();
}

const Credits = () =>
  h(
    'footer',
    null,
    cog.isOn() ? h('button', { type: 'button', onClick: openPreferences }, h(Icon, { name: 'settings' }), 'App settings') : null,
    h(
      'div',
      { className: 'next-credits-theme' },
      h('strong', null, THEME_NAME),
      h('small', null, THEME_VERSION),
      h(Link, { className: 'next-donate', href: DONATE_URL, title: 'Support the theme author' }, 'Donate')
    ),
    h('small', null, 'Created with ❤️ by ', h(Link, { href: AUTHOR_URL, title: "Open author's page" }, 'DanRotaru'))
  );

let lastPage = PAGES[0].id;

class SettingsModal extends React.Component {
  static displayName = 'NextSettingsModal';

  state = { page: lastPage };

  componentDidMount() {
    const update = () => this.forceUpdate();
    const subs = [ADAPT_EMAILS, PANELS, ZOOM].map(key => AppEnv.config.onDidChange(key, update));
    const unwatch = config.watch(config.ALL, update);
    const themes = AppEnv.themes.onDidChangeActiveThemes(update);
    this._stop = () => {
      subs.forEach(s => s.dispose());
      unwatch();
      themes.dispose();
    };
  }

  componentWillUnmount() {
    this._stop();
  }

  _open = page => {
    lastPage = page;
    this.setState({ page });
  };

  render() {
    const { page } = this.state;
    const { title, Page } = PAGES.find(p => p.id === page);
    return h(
      'div',
      { className: 'next-settings' },
      h(
        'aside',
        null,
        h('h2', null, 'Theme settings'),
        h(
          'div',
          {
            role: 'tablist',
            'aria-label': 'Theme settings',
            'aria-orientation': 'vertical',
            onKeyDown: e => moveChoice(e, PAGES, page, this._open),
          },
          PAGES.map(p =>
            h(
              'button',
              {
                key: p.id,
                id: `next-tab-${p.id}`,
                type: 'button',
                role: 'tab',
                'aria-selected': p.id === page,
                'aria-controls': 'next-settings-page',
                tabIndex: p.id === page ? 0 : -1,
                onClick: () => this._open(p.id),
              },
              h(Icon, { name: p.icon }),
              p.title
            )
          )
        ),
        h(Credits)
      ),
      h(
        'div',
        { key: page, id: 'next-settings-page', className: 'next-page', role: 'tabpanel', 'aria-labelledby': `next-tab-${page}` },
        h('h2', null, title),
        h(Page)
      )
    );
  }
}

module.exports = {
  openSettings() {
    Actions.openModal({ component: h(SettingsModal), width: 720 });
  },
};
