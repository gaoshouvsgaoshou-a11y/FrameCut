'use strict';

/**
 * Renders the FrameCut icon into PNG/ICO assets.
 * Usage: node scripts/make-icon.js
 */

const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const svgPath = path.join(root, 'build', 'icon.svg');
const svg = fs.readFileSync(svgPath);

async function renderPng(size, target) {
  await fs.promises.mkdir(path.dirname(target), { recursive: true });
  await sharp(svg, { density: Math.ceil((size / 256) * 72 * 2) })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(target);
}

function makeIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

async function main() {
  await renderPng(512, path.join(root, 'build', 'icon.png'));
  await renderPng(256, path.join(root, 'src', 'renderer', 'assets', 'icon.png'));
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const images = [];
  for (const size of sizes) {
    const data = await sharp(svg, { density: 384 })
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    images.push({ size, data });
  }
  fs.writeFileSync(path.join(root, 'build', 'icon.ico'), makeIco(images));
  console.log(`Wrote build/icon.ico (${sizes.join(', ')} px), build/icon.png and renderer icon.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
