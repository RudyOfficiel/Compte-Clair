import { mkdir } from 'node:fs/promises';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const resDir = path.join(root, 'android', 'app', 'src', 'main', 'res');

const DENSITIES = {
  mdpi: 1,
  hdpi: 1.5,
  xhdpi: 2,
  xxhdpi: 3,
  xxxhdpi: 4,
};

function glyphGroup() {
  return `<g filter="url(#shadow)">
    <path d="M687.4 354.1 A236 236 0 1 0 687.4 669.9" fill="none" stroke="#FFFFFF" stroke-width="92" stroke-linecap="round"/>
    <path d="M440 568 L520 488 L572 540 L682 422" fill="none" stroke="#93E5FF" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M602 420 H686 V504" fill="none" stroke="#93E5FF" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function iconSvg({ radius = 232, glyphOnly = false } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="80" y1="40" x2="960" y2="1000" gradientUnits="userSpaceOnUse">
      <stop stop-color="#3B7BFF"/>
      <stop offset="0.5" stop-color="#1B4FD8"/>
      <stop offset="1" stop-color="#071C46"/>
    </linearGradient>
    <radialGradient id="glow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(764 192) rotate(125) scale(460)">
      <stop stop-color="#9BE7FF" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#9BE7FF" stop-opacity="0"/>
    </radialGradient>
    <filter id="shadow" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#03102B" flood-opacity="0.32"/>
    </filter>
  </defs>
  ${
    glyphOnly
      ? ''
      : `<rect width="1024" height="1024" rx="${radius}" fill="url(#bg)"/>
  <rect width="1024" height="1024" rx="${radius}" fill="url(#glow)"/>
  <circle cx="512" cy="512" r="344" fill="none" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="3"/>`
  }
  ${glyphGroup()}
</svg>`;
}

async function render(svg, size, outFile) {
  await mkdir(path.dirname(outFile), { recursive: true });
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(outFile);
}

async function makeAdaptiveIcons() {
  const rounded = iconSvg({ radius: 232 });
  const circular = iconSvg({ radius: 512 });
  const foreground = iconSvg({ glyphOnly: true });
  for (const [name, factor] of Object.entries(DENSITIES)) {
    const dir = path.join(resDir, `mipmap-${name}`);
    await render(rounded, Math.round(48 * factor), path.join(dir, 'ic_launcher.png'));
    await render(circular, Math.round(48 * factor), path.join(dir, 'ic_launcher_round.png'));
    await render(foreground, Math.round(108 * factor), path.join(dir, 'ic_launcher_foreground.png'));
  }
}

async function makeSplashIcons() {
  const iconSvgText = iconSvg({ radius: 232 });
  const iconBuffer = await sharp(Buffer.from(iconSvgText)).resize(330, 330).png().toBuffer();

  // Android 12+ splash icon: rounded brand icon with transparent breathing room.
  const canvas = sharp({
    create: { width: 512, height: 512, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  });
  await mkdir(path.join(resDir, 'drawable-nodpi'), { recursive: true });
  await canvas
    .composite([{ input: iconBuffer, left: 91, top: 91 }])
    .png()
    .toFile(path.join(resDir, 'drawable-nodpi', 'splash_icon.png'));
}

async function makeLegacySplashes() {
  const baseDir = path.join(resDir);
  const entries = fs.readdirSync(baseDir).filter((entry) => /^drawable-(land|port)-/.test(entry) || entry === 'drawable');
  const iconBuffer = await sharp(Buffer.from(iconSvg({ radius: 232 }))).resize(512, 512).png().toBuffer();
  for (const entry of entries) {
    const splashPath = path.join(baseDir, entry, 'splash.png');
    if (!fs.existsSync(splashPath)) continue;
    const meta = await sharp(splashPath).metadata();
    const width = meta.width ?? 480;
    const height = meta.height ?? 800;
    const shortSide = Math.min(width, height);
    const iconSize = Math.max(64, Math.round(shortSide * (width > height ? 0.24 : 0.28)));
    const icon = await sharp(iconBuffer).resize(iconSize, iconSize).png().toBuffer();
    const left = Math.round((width - iconSize) / 2);
    const top = Math.round((height - iconSize) / 2);
    const gradient = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9F0FB"/></radialGradient></defs>
        <rect width="${width}" height="${height}" fill="url(#g)"/>
      </svg>`,
    );
    await sharp(gradient)
      .composite([{ input: icon, left, top }])
      .png()
      .toFile(splashPath);
  }
}

async function main() {
  await makeAdaptiveIcons();
  await makeSplashIcons();
  await makeLegacySplashes();
  console.log('Icônes adaptatives, icône de démarrage et écrans de lancement Android générés.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
