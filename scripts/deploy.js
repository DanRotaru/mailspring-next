// Copies the theme into Mailspring's packages folder.
//   node scripts/deploy.js [packages folder]
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const packages =
  process.argv[2] ||
  (process.platform === 'win32'
    ? path.join(process.env.APPDATA, 'Mailspring', 'packages')
    : path.join(require('os').homedir(), process.platform === 'darwin' ? 'Library/Application Support' : '.config', 'Mailspring', 'packages'));
const target = path.join(packages, 'mailspring-next');

if (!fs.existsSync(packages)) throw new Error(`No Mailspring packages folder at ${packages}`);
fs.rmSync(target, { recursive: true, force: true });
for (const item of ['package.json', 'README.md', 'lib', 'styles', 'dark', 'themes', 'partials', 'keymaps', 'licenses']) {
  fs.cpSync(path.join(root, item), path.join(target, item), { recursive: true });
}
console.log(`Deployed to ${target}`);
