'use strict';

/**
 * OS-style drag-and-drop acceptance test.
 * Chromium's real drag pipeline hands Electron a native File object, which the
 * preload bridge resolves with webUtils.getPathForFile.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron: electron } = require('playwright-core');
const converter = require('../src/backend/converter');

const root = path.resolve(__dirname, '..');
const ffprobePath = path.join(root, 'vendor', 'ffmpeg', 'ffprobe.exe');
const shots = path.join(root, 'tests', 'screenshots');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  fs.mkdirSync(shots, { recursive: true });
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'framecut-drag-'));
  const source = path.join(base, '拖进来的视频.mp4');
  fs.copyFileSync(path.join(root, 'tests', 'fixtures', 'testsrc.mp4'), source);
  const app = await electron.launch({
    args: [root],
    cwd: root,
    env: { ...process.env, FRAMECUT_USER_DATA: path.join(base, 'profile') },
    timeout: 60000
  });
  try {
    const page = await app.firstWindow();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.waitForSelector('.recipe-card', { timeout: 20000 });
    await sleep(450);
    const client = await page.context().newCDPSession(page);
    const data = {
      items: [{ mimeType: 'video/mp4', data: '' }],
      files: [source],
      dragOperationsMask: 1
    };
    await client.send('Input.dispatchDragEvent', { type: 'dragEnter', x: 650, y: 350, data });
    await page.waitForFunction(() => document.querySelector('#dropOverlay').classList.contains('is-visible'));
    await sleep(1050);
    await page.screenshot({ path: path.join(shots, 'drag-overlay.png') });
    const overlay = await page.locator('#dropOverlay').evaluate((el) => {
      const style = getComputedStyle(el);
      return { visibility: style.visibility, opacity: Number(style.opacity), background: style.backgroundColor };
    });
    assert.equal(overlay.visibility, 'visible');
    assert.ok(overlay.opacity > 0.95, `overlay should be fully visible, got ${overlay.opacity}`);
    assert.match(overlay.background, /rgba\(28, 24, 19/);

    await client.send('Input.dispatchDragEvent', { type: 'dragOver', x: 660, y: 360, data });
    await sleep(140);
    await client.send('Input.dispatchDragEvent', { type: 'drop', x: 660, y: 360, data });
    await page.waitForSelector('.queue-card', { timeout: 15000 });
    assert.equal(await page.locator('#dropOverlay').evaluate((el) => el.classList.contains('is-visible')), false);
    assert.match(await page.locator('.queue-card').innerText(), /拖进来的视频\.mp4/);
    assert.match(await page.locator('.preview-card').getAttribute('data-status'), /queued|processing/);
    await page.waitForSelector('.preview-card[data-status="done"] .result-gif', { timeout: 60000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('.result-gif');
      return img && img.complete && img.naturalWidth === 480;
    }, null, { timeout: 15000 });
    const output = path.join(base, '拖进来的视频.gif');
    assert.equal(fs.existsSync(output), true);
    const info = await converter.probeVideo(output, { ffprobePath });
    assert.equal(info.codec, 'gif');
    assert.equal(info.width, 480);
    assert.equal(info.height, 270);
    assert.ok(fs.statSync(output).size > 100000);
    assert.deepEqual(errors, []);
    console.log('Drag-and-drop passed: overlay shown → Unicode file dropped → GIF auto-generated and previewed.');
  } finally {
    await app.close().catch(() => {});
    await fs.promises.rm(base, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
