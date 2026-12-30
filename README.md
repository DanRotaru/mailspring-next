# Next Theme for Mailspring

[![Next Theme: a calmer Mailspring, in the color you like](docs/images/og-image.png)](https://dan13.me/mailspring-next/)

A clean, modern look for [Mailspring](https://getmailspring.com), with light and dark modes,
sender avatars and a collapsible sidebar built in. No extra plugins needed.

**[Try it live on the website](https://dan13.me/mailspring-next/)**

![An open email in Next Theme, in dark mode](screenshots/dark-mode.png)

## Features

- **Light and dark in one theme.** Switch from the top bar, or follow your system.
- **Eleven color themes.** Gray, slate, red, orange, yellow, green, teal, blue, indigo, purple and pink, each in light and dark.
- **Sender avatars.** Photos and company logos next to each email, or initials when there are none.
- **Collapsible sidebar.** Tuck the folders away into a strip of icons, and bring them back in one click.
- **Refresh button.** Check for new mail in one click.
- **Your colors.** Six accent colors, or any HEX color you like.
- **Four icon packs.** Lucide, Tabler, Phosphor and Heroicons.
- **Your layout.** Hide or reorder folders, navigation and top bar buttons.
- **Mica on Windows 11.** Your wallpaper softly tints the window (22H2 or later, with the Default theme).
- **Custom CSS.** Write your own styles and see them live.

## Install

1. Download `mailspring-next-<version>.zip` from the [latest release](../../releases/latest).
2. Unzip it into a new folder (**Extract All...** on Windows makes one). The files are not in a folder of their own.
3. In Mailspring, choose **Install Theme...**:
   - **Windows:** in the main menu
   - **macOS:** in the **Mailspring** menu
   - **Linux:** in the **Edit** menu
4. Click **Continue**, then pick that folder (the one with `package.json` in it).

The theme turns on right away. To switch themes later, use **Change Theme...** in the same menu.

Made for Mailspring 2 and tested on Windows with version 2.0.3.

### Update

Download the new version, install it the same way, then restart Mailspring. Your settings are kept.

### Uninstall

Pick another theme with **Change Theme...**, quit Mailspring, then delete the `mailspring-next` folder from:

| System | Folder |
| --- | --- |
| Windows | `%APPDATA%\Mailspring\packages` |
| macOS | `~/Library/Application Support/Mailspring/packages` |
| Linux | `~/.config/Mailspring/packages` |

## Make it yours

Click the cog at the bottom of the sidebar to open **Theme settings**. Mailspring's own Preferences
are behind the **App settings** button in there.

| Page | What you can change |
| --- | --- |
| Appearance | Light, dark or system mode, color theme, Mica, tooltips, accent color, icon pack |
| Layout | Where emails open, and how the navigation is shown |
| Sidebar | Collapsing, account switcher, order and visibility of folders |
| Top bar | Order and visibility of buttons, email title, wider search |
| Reading | Darkened emails in dark mode, Unsubscribe button, translation bar |
| Senders | Avatars: on or off, online lookup, shape, position |
| Custom CSS | Your own styles |

### Shortcuts

On macOS, use `Cmd` instead of `Ctrl`.

| Shortcut | Action |
| --- | --- |
| `Ctrl+Alt+D` | Switch between light and dark |
| `Ctrl+Alt+S` | Collapse or expand the sidebar |
| `Ctrl+Alt+C` | Turn your custom CSS on or off |

## Privacy

To find avatars, the theme sends a hash of the sender's address to gravatar.com and, for
company addresses, the sender's domain to logo.dev. To stop this, turn off
**Look up photos and logos online** in **Theme settings > Senders**. You'll see initials instead.

## Questions

**Do I need the separate avatar or sidebar plugins?**
No. If `mailspring-avatars`, `mailspring-floating-aside` or `refresh-button` is installed, the theme
skips it so nothing shows up twice. Your files stay untouched.

**I installed the theme but Mailspring still shows the old one.**
Restart Mailspring, or pick another theme and then this one again. This can happen once if an older
copy of the theme was deleted while it was selected: Mailspring remembers it as selected, so
installing it again changes nothing. Once this version has run, it no longer happens.

**My custom CSS hid something I need.**
Press `Ctrl+Alt+C` to turn it off, then fix it in Theme settings.

## For developers

| Path | Purpose |
| --- | --- |
| `styles/`, `dark/` | The two default palettes. Everything else is shared |
| `lib/color-themes.js` | The color themes |
| `themes/` | Their palettes, generated from that file |
| `partials/` | The shared styles |
| `lib/` | Avatars, sidebar, toolbar buttons, settings, light/dark switching |
| `lib/toolbar-layout.js` | The list of top bar buttons and their default order |
| `scripts/icon-map.js` | Which icon each pack uses for what |
| `docs/` | The [website](https://dan13.me/mailspring-next/). Plain HTML, CSS and JavaScript; open `index.html` to see it |
| `screenshots/` | Images for this README |

- `node scripts/deploy.js` copies the theme into Mailspring. Restart Mailspring after it.
- `node scripts/build.js <folder>` regenerates the icon files from the npm packages
  `lucide-static`, `@tabler/icons`, `@phosphor-icons/core` and `heroicons` unpacked in `<folder>`.
- `node scripts/themes.js` regenerates `themes/`. Run it after changing `lib/color-themes.js`.
- `npm run build` creates `dist/mailspring-next-<version>/` and the zip that people download.

### Create a release

1. Raise `version` in `package.json`, then commit and push.
2. Run `npm run build`. It creates `dist/mailspring-next-<version>.zip`.
3. On GitHub, open **Releases > Draft a new release**, create the tag `v<version>`, attach the zip and publish.

Or do step 3 with the GitHub CLI:

```sh
gh release create v1.0.0 dist/mailspring-next-1.0.0.zip --title "Next Theme 1.0.0" --generate-notes
```

## Credits

Created by [DanRotaru](https://dan13.me/?utm_source=mailspring-next). If you enjoy the theme, you can
[buy me a coffee](https://buymeacoffee.com/widget/page/danrotaru).

Avatars are based on `mailspring-avatars` by sitebase and Striffly (MIT). The licenses of the icon packs
are in [`licenses/`](licenses).
