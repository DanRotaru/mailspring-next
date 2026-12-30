// Builds dist/mailspring-next-<version>/ and dist/mailspring-next-<version>.zip, the file to attach to a release.
//   npm run build
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const { version } = require('../package.json');
const dist = path.join(__dirname, '..', 'dist');
const name = `mailspring-next-${version}`;
const folder = path.join(dist, name);
const zip = path.join(dist, `${name}.zip`);
// deploy.js always installs into a folder called mailspring-next, so it is renamed afterwards.
const deployed = path.join(dist, 'mailspring-next');

fs.mkdirSync(dist, { recursive: true });
fs.rmSync(folder, { recursive: true, force: true });
fs.rmSync(zip, { force: true });
execFileSync(process.execPath, [path.join(__dirname, 'deploy.js'), dist], { stdio: ['ignore', 'ignore', 'inherit'] });
fs.renameSync(deployed, folder);

// The zip holds exactly what a deploy installs, without a folder around it.
const items = fs.readdirSync(folder);
if (process.platform === 'linux') {
  execFileSync('zip', ['-qr', zip, ...items], { cwd: folder, stdio: 'inherit' });
} else {
  // Windows and macOS ship a tar that writes zips; Git Bash's own tar does not.
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  execFileSync(tar, ['-a', '-cf', zip, ...items], { cwd: folder, stdio: 'inherit' });
}
console.log(`Created ${folder}\nCreated ${zip}`);
