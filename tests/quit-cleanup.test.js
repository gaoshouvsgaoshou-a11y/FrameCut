'use strict';

/**
 * Closing the app in the middle of a conversion must stop FFmpeg, remove
 * partial files, and leave a recoverable interrupted job on next launch.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { _electron: electron } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function launch(profile) {
  delete process.env.ELECTRON_RUN_AS_NODE;
  const app = await electron.launch({
    args: [root],
    cwd: root,
    env: { ...process.env, FRAMECUT_USER_DATA: profile },
    timeout: 60000
  });
  const page = await app.firstWindow();
  await page.waitForSelector('.recipe-card', { timeout: 20000 });
  return { app, page };
}

async function main() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'framecut-quit-'));
  const profile = path.join(base, 'profile');
  const source = path.join(base, '未完成的任务.mp4');
  await fsp.copyFile(path.join(root, 'tests', 'fixtures', 'golden-hour.mp4'), source);
  try {
    let { app, page } = await launch(profile);
    await sleep(350);
    await app.evaluate(({ BrowserWindow }, files) => {
      BrowserWindow.getAllWindows()[0].webContents.send('app:open-files', files);
    }, [source]);
    await page.waitForSelector('.queue-card', { timeout: 20000 });
    await page.waitForSelector('.progress-scene', { timeout: 20000 });
    await sleep(700);
    const started = Date.now();
    await app.close();
    const closeMs = Date.now() - started;
    assert.ok(closeMs < 8000, `closing should not hang, took ${closeMs}ms`);
    await sleep(350);
    let entries = await fsp.readdir(base);
    assert.deepEqual(entries.filter((name) => /\.gif$/i.test(name)), [], 'no finished GIF should be left behind');
    entries = await fsp.readdir(base, { withFileTypes: true });
    assert.equal(entries.some((entry) => entry.name.startsWith('.framecut-render-')), false, 'partial render must be removed');
    const leftovers = (await fsp.readdir(os.tmpdir())).filter((name) => /^framecut-palette-/.test(name));
    assert.deepEqual(leftovers, [], 'no palette temp files should remain');
    const saved = JSON.parse(await fsp.readFile(path.join(profile, 'framecut-data.json'), 'utf8'));
    assert.equal(saved.jobs.length, 1);
    assert.ok(['processing', 'cancelled'].includes(saved.jobs[0].status), 'unfinished job must not be stored as done');

    ({ app, page } = await launch(profile));
    assert.equal(await page.locator('.queue-card').count(), 1);
    assert.equal(await page.locator('.queue-card').getAttribute('data-status'), 'cancelled');
    assert.match(await page.locator('.state-title').innerText(), /生成已取消|上次生成被中断了/);
    assert.match(await page.locator('.btn-generate').innerText(), /重新开始生成/);
    await page.locator('.btn-generate').click();
    await page.waitForSelector('.preview-card[data-status="done"] .result-gif', { timeout: 90000 });
    await page.waitForFunction(() => {
      const img = document.querySelector('.result-gif');
      return img && img.complete && img.naturalWidth === 480;
    }, null, { timeout: 15000 });
    const output = path.join(base, '未完成的任务.gif');
    assert.equal(fs.existsSync(output), true);
    assert.ok(fs.statSync(output).size > 500000);
    console.log(`Quit cleanup passed: app closed during render in ${closeMs}ms, temp files removed, job recovered after relaunch.`);
    await app.close();
  } finally {
    await fsp.rm(base, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
