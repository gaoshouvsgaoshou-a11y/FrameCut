'use strict';

/**
 * Smoke-tests a packaged build (defaults to dist/win-unpacked/FrameCut.exe).
 * Usage: node tests/packaged-smoke.js [path\to\FrameCut.exe]
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron: electron } = require('playwright-core');
const converter = require('../src/backend/converter');

const root = path.resolve(__dirname, '..');
const exe = path.resolve(process.argv[2] || path.join(root, 'dist', 'win-unpacked', 'FrameCut.exe'));
const ffprobePath = path.join(root, 'vendor', 'ffmpeg', 'ffprobe.exe');

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  assert.equal(fs.existsSync(exe), true, `missing packaged executable: ${exe}`);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'framecut-packaged-'));
  const source = path.join(work, '打包验证.mp4');
  fs.copyFileSync(path.join(root, 'tests', 'fixtures', 'testsrc.mp4'), source);
  const app = await electron.launch({
    executablePath: exe,
    args: [],
    cwd: work,
    env: { ...process.env, FRAMECUT_USER_DATA: path.join(work, 'profile') },
    timeout: 90000
  });
  try {
    const page = await app.firstWindow();
    const problems = [];
    page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
    page.on('pageerror', (error) => problems.push(String(error)));
    await page.waitForSelector('.recipe-card', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(450);
    const runtime = await app.evaluate(({ app: electronApp }) => ({
      packaged: electronApp.isPackaged,
      name: electronApp.getName(),
      version: electronApp.getVersion(),
      resourcesPath: process.resourcesPath,
      userData: electronApp.getPath('userData')
    }));
    console.log('runtime', runtime);
    assert.equal(runtime.packaged, true);
    assert.equal(runtime.version, '1.1.1');
    assert.equal(await page.locator('.preview-card.is-empty').count(), 1);
    assert.match(await page.locator('.hero-title').innerText(), /帧刻/);
    const fonts = await page.evaluate(() => [...document.fonts].map((font) => `${font.family}:${font.status}`));
    assert.deepEqual(fonts.sort(), ['Noto Sans SC:loaded', 'ZCOOL Display:loaded']);
    assert.equal(await page.locator('.slow-gear').count(), 5);
    await page.locator('.slow-gear[data-slowdown="2"]').click();
    assert.equal(await page.locator('.slow-gear.is-active').getAttribute('data-slowdown'), '2');
    assert.match(await page.locator('[data-slow-badge]').innerText(), /慢放 2×/);

    await app.evaluate(({ BrowserWindow }, files) => {
      BrowserWindow.getAllWindows()[0].webContents.send('app:open-files', files);
    }, [source]);
    await page.waitForSelector('.queue-card', { timeout: 20000 });
    await page.waitForSelector('.preview-card[data-status="done"] .result-gif', { timeout: 90000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('.result-gif');
      return img && img.complete && img.naturalWidth === 480;
    }, null, { timeout: 15000 });
    const gif = path.join(work, '打包验证.gif');
    assert.equal(fs.existsSync(gif), true);
    const info = await converter.probeVideo(gif, { ffprobePath });
    assert.equal(info.codec, 'gif');
    assert.equal(info.width, 480);
    assert.equal(info.height, 270);
    assert.ok(Math.abs(info.duration - 8) < 0.3, `packaged slow-motion GIF should last 8s, got ${info.duration}`);
    assert.ok(fs.statSync(gif).size > 1000000);
    const header = await page.locator('.preview-header').innerText();
    assert.match(header, /已生成/);
    assert.match(header, /慢放 2× · 00:08\.0/);
    assert.deepEqual(problems, []);
    console.log(`Packaged app passed: ${exe} → ${gif} (${(fs.statSync(gif).size / 1024).toFixed(0)} KB, 2× slow motion, ${info.duration.toFixed(2)}s)`);
    fs.mkdirSync(path.join(root, 'tests', 'screenshots'), { recursive: true });
    fs.copyFileSync(gif, path.join(root, 'tests', 'screenshots', 'packaged-slow-motion.gif'));
  } finally {
    await app.close().catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 350));
    await fs.promises.rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
