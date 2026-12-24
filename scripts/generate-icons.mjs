import { mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function iconSvg({ radius = 232, markScale = 1 } = {}) {
  const markTransform =
    markScale === 1
      ? ''
      : `<g transform="translate(512 512) scale(${markScale}) translate(-512 -512)">`;
  const markClose = markScale === 1 ? '' : '</g>';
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
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#03102B" flood-opacity="0.35"/>
    </filter>
  </defs>
  <rect width="1024" height="1024" rx="${radius}" fill="url(#bg)"/>
  <rect width="1024" height="1024" rx="${radius}" fill="url(#glow)"/>
  <circle cx="512" cy="512" r="344" fill="none" stroke="#FFFFFF" stroke-opacity="0.09" stroke-width="3"/>
  ${markTransform}
  <g filter="url(#shadow)">
    <path d="M687.4 354.1 A236 236 0 1 0 687.4 669.9" fill="none" stroke="#FFFFFF" stroke-width="92" stroke-linecap="round"/>
    <path d="M440 568 L520 488 L572 540 L682 422" fill="none" stroke="#93E5FF" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M602 420 H686 V504" fill="none" stroke="#93E5FF" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  ${markClose}
</svg>`;
}

const iconDir = path.join(root, 'public', 'icons');
const buildDir = path.join(root, 'build');
const assetsDir = path.join(root, 'assets');
const tmpDir = path.join(root, '.icon-tmp');

async function render(svg, size, outFile) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(outFile);
}

async function main() {
  await mkdir(iconDir, { recursive: true });
  await mkdir(buildDir, { recursive: true });
  await mkdir(assetsDir, { recursive: true });
  await mkdir(tmpDir, { recursive: true });

  const rounded = iconSvg({ radius: 232 });
  const full = iconSvg({ radius: 0 });
  const maskable = iconSvg({ radius: 0, markScale: 0.84 });

  await writeFile(path.join(iconDir, 'favicon.svg'), rounded);
  await writeFile(path.join(iconDir, 'icon.svg'), rounded);
  await render(rounded, 192, path.join(iconDir, 'icon-192.png'));
  await render(rounded, 512, path.join(iconDir, 'icon-512.png'));
  await render(maskable, 512, path.join(iconDir, 'maskable-512.png'));
  await render(full, 180, path.join(iconDir, 'apple-touch-icon.png'));
  await render(full, 192, path.join(iconDir, 'icon-maskable-192.png'));

  await render(rounded, 1024, path.join(buildDir, 'icon.png'));
  await render(full, 1024, path.join(assetsDir, 'icon.png'));
  await render(full, 1024, path.join(assetsDir, 'icon-background.png'));

  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const icoPaths = [];
  for (const size of icoSizes) {
    const file = path.join(tmpDir, `icon-${size}.png`);
    await render(rounded, size, file);
    icoPaths.push(file);
  }
  const icoBuffer = await pngToIco(icoPaths);
  await writeFile(path.join(buildDir, 'icon.ico'), icoBuffer);
  await rm(tmpDir, { recursive: true, force: true });

  console.log('Icônes générées : web, Windows et assets.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
