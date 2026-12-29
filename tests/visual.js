'use strict';

/**
 * Small visual QA harness: launches the real Electron app and saves screenshots.
 * Usage: node tests/visual.js [initial|hero-check ...]
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron: electron } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const shots = path.join(root, 'tests', 'screenshots');
fs.mkdirSync(shots, { recursive: true });

async function main() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'framecut-visual-'));
  const app = await electron.launch({
    args: [root],
    cwd: root,
    env: { ...process.env, FRAMECUT_USER_DATA: profile },
    timeout: 60000
  });
  const page = await app.firstWindow();
  const logs = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') logs.push(`[${message.type()}] ${message.text()}`);
  });
  page.on('pageerror', (error) => logs.push(`[pageerror] ${error.stack || error}`));
  await page.waitForLoadState('domcontentloaded');
  await page.waitForSelector('.recipe-card', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  const size = await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0];
    return win ? win.getBounds() : null;
  });
  console.log('window', size);
  console.log(await page.evaluate(() => ({
    viewport: [window.innerWidth, window.innerHeight],
    dpr: window.devicePixelRatio,
    title: document.title,
    fonts: [...document.fonts].map((font) => `${font.family}:${font.status}`),
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    bodyOverflow: document.documentElement.scrollHeight > window.innerHeight,
    sidebarOverflow: (() => { const el = document.querySelector('.recipe-card'); return el ? el.scrollHeight > el.clientHeight + 1 : null; })(),
    sidebarDelta: (() => { const el = document.querySelector('.recipe-card'); return el ? el.scrollHeight - el.clientHeight : null; })()
  })));
  const mode = process.argv[2] || 'initial';
  if (mode === 'initial') {
    await page.screenshot({ path: path.join(shots, '01-empty.png') });
  }
  const isDemo = mode === 'demo' || mode === 'demo-slow';
  if (mode === 'convert' || isDemo || mode === 'settings') {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'framecut-visual-work-'));
    const fixture = isDemo ? 'golden-hour.mp4' : 'testsrc.mp4';
    const source = path.join(work, fixture);
    fs.copyFileSync(path.join(root, 'tests', 'fixtures', fixture), source);
    if (isDemo) {
      if (mode === 'demo-slow') {
        await page.locator('.slow-gear[data-slowdown="2"]').click();
        await page.waitForTimeout(250);
      }
      await page.screenshot({ path: path.join(shots, '02-empty-tip.png') });
    }
    await app.evaluate(({ BrowserWindow }, files) => {
      BrowserWindow.getAllWindows()[0].webContents.send('app:open-files', files);
    }, [source]);
    if (isDemo) {
      await page.waitForSelector('.progress-scene', { timeout: 15000 });
      await page.waitForFunction(() => {
        const scene = document.querySelector('.progress-scene');
        const number = Number(document.querySelector('[data-progress-number]')?.textContent || 0);
        return scene && (scene.dataset.stage === 'finishing' || (scene.dataset.stage === 'render' && number >= 55));
      }, null, { timeout: 45000 }).catch(() => {});
      await page.waitForTimeout(180);
      await page.screenshot({ path: path.join(shots, '03-progress.png') });
    }
    await page.waitForSelector('.preview-card[data-status="done"] .result-gif', { timeout: 120000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('.result-gif');
      return img && img.complete && img.naturalWidth > 0;
    }, { timeout: 15000 });
    await page.waitForTimeout(600);
    const info = await page.evaluate(() => {
      const img = document.querySelector('.result-gif');
      return {
        natural: [img.naturalWidth, img.naturalHeight],
        src: img.currentSrc.slice(0, 120),
        stageText: document.querySelector('.preview-card').innerText.replace(/\s+/g, ' ').slice(0, 320),
        queueText: document.querySelector('#queue').innerText.replace(/\s+/g, ' ').slice(0, 240),
        sidebarOverflow: document.querySelector('.recipe-card').scrollHeight > document.querySelector('.recipe-card').clientHeight
      };
    });
    console.log('RESULT', info);
    await page.screenshot({ path: path.join(shots, isDemo ? '04-result-demo.png' : '04-result.png') });
    if (mode === 'settings' || isDemo) {
      await page.locator('[data-action="open-prefs"]').click();
      await page.waitForSelector('.modal-panel');
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(shots, '05-preferences.png') });
      await page.keyboard.press('Escape');
      await page.waitForSelector('.modal-panel', { state: 'detached' });
    }
    fs.rmSync(work, { recursive: true, force: true });
  }
  if (logs.length) console.log('LOGS:\n' + logs.join('\n'));
  else console.log('No console warnings or errors.');
  await app.close();
  fs.rmSync(profile, { recursive: true, force: true });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
