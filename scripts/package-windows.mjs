import { packager } from '@electron/packager';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;
const outDir = path.join(root, 'dist-win');
const releaseDir = path.join(root, 'release');
const appFolderName = 'Compte-Clair';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', ...options });
  if (result.status !== 0) {
    console.error(`Échec de « ${command} ${args.join(' ')} ».`);
    process.exit(result.status ?? 1);
  }
}

// 1. Build the web bundle so the desktop app always ships the latest UI.
console.log('→ Compilation de l’interface web…');
run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], {
  shell: process.platform === 'win32',
});

// 2. Clean previous output.
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(releaseDir, { recursive: true });

// 3. Package the Electron app for Windows x64.
console.log('→ Empaquetage Windows x64 (Electron)…');
const appPaths = await packager({
  dir: root,
  out: outDir,
  name: 'CompteClair',
  executableName: 'CompteClair',
  platform: 'win32',
  arch: 'x64',
  overwrite: true,
  asar: true,
  prune: false,
  icon: path.join(root, 'build', 'icon.ico'),
  appVersion: version,
  appCopyright: '© 2026 Compte Clair',
  win32metadata: {
    CompanyName: 'Compte Clair',
    FileDescription: 'Compte Clair — Votre argent, en toute clarté.',
    ProductName: 'Compte Clair',
    InternalName: 'CompteClair',
    OriginalFilename: 'CompteClair.exe',
  },
  ignore: [
    /^\/(node_modules|src|public|scripts|shots|android|release|dist-win|assets|\.icon-tmp|\.git)(\/|$)/,
    /^\/(index\.html|package-lock\.json|vite\.config\.ts|capacitor\.config\.ts|tsconfig\.json|\.gitignore)$/,
  ],
});

const packagedDir = appPaths[0];
const finalDir = path.join(outDir, appFolderName);
fs.renameSync(packagedDir, finalDir);

// 4. Portable ZIP.
console.log('→ Création de l’archive portable…');
const zipName = `Compte-Clair-${version}-Windows-portable.zip`;
const zipPath = path.join(releaseDir, zipName);
fs.rmSync(zipPath, { force: true });
run('zip', ['-r', '-q', zipPath, appFolderName], { cwd: outDir });

// 5. Optional NSIS setup (used when makensis is available, e.g. extracted to /tmp/nsis).
let setupPath = null;
const candidates = [process.env.MAKENSIS, '/tmp/nsis/usr/bin/makensis', 'makensis'].filter(Boolean);
const makensis = candidates.find((candidate) =>
  candidate === 'makensis' ? true : fs.existsSync(candidate),
);
if (makensis) {
  console.log('→ Compilation de l’installateur Windows (NSIS)…');
  const nsisDir =
    process.env.NSISDIR ||
    (fs.existsSync('/tmp/nsis/usr/share/nsis') ? '/tmp/nsis/usr/share/nsis' : undefined);
  const env = { ...process.env };
  if (nsisDir) env.NSISDIR = nsisDir;
  const setupFile = `Compte-Clair-${version}-Windows-Setup.exe`;
  const result = spawnSync(
    makensis,
    [
      `-DVERSION=${version}`,
      `-DOUTFILE=${setupFile}`,
      `-DROOT=${root}`,
      path.join('scripts', 'installer.nsi'),
    ],
    { cwd: root, stdio: 'inherit', env },
  );
  if (result.status === 0) {
    setupPath = path.join(releaseDir, setupFile);
  } else {
    console.warn('NSIS a échoué : seul le ZIP portable est généré.');
  }
} else {
  console.log('makensis absent : génération du ZIP portable uniquement.');
}

// 6. Summary.
for (const file of [zipPath, setupPath].filter(Boolean)) {
  const stats = fs.statSync(file);
  console.log(`✓ ${path.basename(file)} — ${(stats.size / 1024 / 1024).toFixed(1)} Mo`);
}
