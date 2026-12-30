'use strict';

/**
 * End-to-end acceptance test against the real Electron window, renderer, IPC
 * bridge and bundled FFmpeg. No UI mocks except the native folder picker.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { _electron: electron } = require('playwright-core');
const converter = require('../src/backend/converter');

const root = path.resolve(__dirname, '..');
const ffprobePath = path.join(root, 'vendor', 'ffmpeg', 'ffprobe.exe');
const shots = path.join(root, 'tests', 'screenshots');
fs.mkdirSync(shots, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clean = (text) => String(text || '').replace(/\s+/g, ' ').trim();
const readText = async (page, selector) => clean(await page.locator(selector).innerText());
const readNumber = async (page, selector) => Number(clean(await page.locator(selector).innerText()));

let base;
let profile;
let workA;
let workB;
let customDir;
let tripSource;
let sunsetSource;
let secondSource;
let cancelSource;
let fakeSource;
let app;
let logs = [];
let currentLogs = [];
let page;

function step(message) {
  console.log(`\n• ${message}`);
}

async function launch() {
  delete process.env.ELECTRON_RUN_AS_NODE;
  currentLogs = [];
  app = await electron.launch({
    args: [root],
    cwd: root,
    env: { ...process.env, FRAMECUT_USER_DATA: profile },
    timeout: 60000
  });
  page = await app.firstWindow();
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') currentLogs.push(`[console.${message.type()}] ${message.text()}`);
  });
  page.on('pageerror', (error) => currentLogs.push(`[pageerror] ${error.stack || error}`));
  await page.waitForLoadState('domcontentloaded');
  await page.waitForSelector('.recipe-card', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await sleep(350);
}

async function sendFiles(paths) {
  await app.evaluate(({ BrowserWindow }, files) => {
    const win = BrowserWindow.getAllWindows()[0];
    win.webContents.send('app:open-files', files);
  }, paths);
}

async function waitStatus(status, timeout = 90000) {
  await page.waitForSelector(`.preview-card[data-status="${status}"]`, { timeout });
}

async function waitGifLoaded(expectedWidth) {
  await page.waitForFunction((width) => {
    const img = document.querySelector('.result-gif');
    return Boolean(img && img.complete && img.naturalWidth === width);
  }, expectedWidth, { timeout: 20000 });
}

async function jobStatuses() {
  return page.evaluate(() => [...document.querySelectorAll('.queue-card')].map((card) => card.dataset.status));
}

async function readmeCard(name) {
  const card = page.locator('.queue-card', { hasText: name }).first();
  await card.scrollIntoViewIfNeeded();
  return card;
}

function frameCount(gifPath) {
  const result = spawnSync(ffprobePath, [
    '-v', 'error', '-count_frames', '-select_streams', 'v:0',
    '-show_entries', 'stream=nb_read_frames', '-of', 'default=nw=1:nk=1', gifPath
  ], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return Number(result.stdout.trim());
}

async function run() {
  base = await fsp.mkdtemp(path.join(os.tmpdir(), 'framecut-e2e-'));
  profile = path.join(base, 'profile');
  workA = path.join(base, '素材 A');
  workB = path.join(base, '素材 B');
  customDir = path.join(base, '我的 GIF 收藏');
  for (const folder of [profile, workA, workB, customDir]) await fsp.mkdir(folder, { recursive: true });

  tripSource = path.join(workA, '周末旅行.mp4');
  sunsetSource = path.join(workA, 'golden-hour.mp4');
  secondSource = path.join(workA, 'second clip.mp4');
  cancelSource = path.join(workB, 'sunset-cancel.mp4');
  fakeSource = path.join(workA, '坏视频.mp4');
  await fsp.copyFile(path.join(root, 'tests', 'fixtures', 'testsrc.mp4'), tripSource);
  await fsp.copyFile(path.join(root, 'tests', 'fixtures', 'golden-hour.mp4'), sunsetSource);
  await fsp.copyFile(path.join(root, 'tests', 'fixtures', 'testsrc.mp4'), secondSource);
  await fsp.copyFile(path.join(root, 'tests', 'fixtures', 'golden-hour.mp4'), cancelSource);
  await fsp.writeFile(fakeSource, 'this is not a video');

  await launch();

  step('1. Empty state, presets and preferences');
  assert.equal(await page.locator('.preview-card.is-empty').count(), 1);
  assert.match(await readText(page, '.hero-title'), /把视频丢进来.*帧刻/);
  assert.equal(await page.locator('.preset').count(), 3);
  assert.equal(await page.locator('.preset.is-active').getAttribute('data-preset'), 'balanced');
  assert.deepEqual(await page.locator('[data-readout]').allInnerTexts(), ['480', '12', '256']);
  assert.deepEqual(await page.locator('.slow-factor').allInnerTexts(), ['1×', '1.5×', '2×', '3×', '4×']);
  assert.equal(await page.locator('.slow-gear.is-active').getAttribute('data-slowdown'), '1');
  assert.equal(await page.locator('.slow-gear.is-active').getAttribute('aria-pressed'), 'true');
  assert.equal(await readText(page, '[data-slow-badge]'), '原速播放');
  assert.match(await readText(page, '[data-slow-hint]'), /保持原片速度/);
  await page.locator('.slow-gear[data-slowdown="3"]').click();
  assert.equal(await page.locator('.slow-gear.is-active').getAttribute('data-slowdown'), '3');
  assert.equal(await readText(page, '[data-slow-badge]'), '慢放 3× · 保持流畅');
  assert.match(await readText(page, '[data-slow-hint]'), /3 倍/);
  await page.locator('.slow-gear[data-slowdown="1"]').click();
  assert.equal(await readText(page, '[data-slow-badge]'), '原速播放');
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').isDisabled(), true);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /添加视频后自动生成/);
  assert.equal(await readText(page, '.save-text strong'), '视频旁边');
  await page.locator('.preset[data-preset="high"]').click();
  assert.deepEqual(await page.locator('[data-readout]').allInnerTexts(), ['720', '18', '256']);
  await page.locator('.preset[data-preset="balanced"]').click();
  assert.deepEqual(await page.locator('[data-readout]').allInnerTexts(), ['480', '12', '256']);

  await page.locator('[data-action="open-prefs"]').click();
  await page.waitForSelector('.modal-panel');
  assert.match(await readText(page, '.modal-title'), /保存与偏好/);
  assert.equal(await page.locator('.save-option.is-selected').getAttribute('data-mode'), 'source');
  assert.equal(await page.locator('.switch').getAttribute('aria-checked'), 'false');
  await page.locator('.switch').click();
  assert.equal(await page.locator('.switch').getAttribute('aria-checked'), 'true');
  await page.locator('.switch').click();
  assert.equal(await page.locator('.switch').getAttribute('aria-checked'), 'false');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.modal-panel', { state: 'detached' });

  step('2. Sending a Unicode-named video starts automatically with live progress');
  const startedAt = Date.now();
  await sendFiles([tripSource]);
  await page.waitForSelector('.queue-card', { timeout: 20000 });
  await waitStatus('processing', 15000);
  assert.match(await readText(page, '.progress-title'), /正在调配专属色板|正在编织动画帧|正在装订最后几帧/);
  assert.equal(await page.locator('.range').first().isDisabled(), true);
  assert.equal(await page.locator('.time-input').first().isDisabled(), true);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /正在生成 GIF/);
  await page.waitForFunction(() => Number(document.querySelector('[data-progress-number]')?.textContent || 0) >= 1, null, { timeout: 15000 });
  assert.ok(await page.locator('[data-action="cancel-job"]').isVisible());
  await waitStatus('done', 60000);
  await waitGifLoaded(480);
  const tripGif = path.join(workA, '周末旅行.gif');
  assert.equal(fs.existsSync(tripGif), true);
  let info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.equal(info.codec, 'gif');
  assert.equal(info.width, 480);
  assert.equal(info.height, 270);
  assert.ok(Math.abs(info.duration - 4) < 0.2);
  assert.ok(fs.statSync(tripGif).size > 100000);
  assert.match(await readText(page, '.preview-file'), /周末旅行\.mp4/);
  let header = await readText(page, '.preview-header');
  assert.match(header, /已生成 · .*(KB|MB)/);
  assert.match(header, /480 × 270 px · 12 帧\/秒 · 256 色/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').isDisabled(), false);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /重新生成/);
  assert.match(await readText(page, '.queue-card.is-selected .queue-state'), /已完成/);
  console.log(`   first GIF ready in ${((Date.now() - startedAt) / 1000).toFixed(1)}s, ${(fs.statSync(tripGif).size / 1024).toFixed(0)} KB`);

  step('3. Changing the recipe marks the result stale; regenerating updates the same file');
  await page.locator('.preset[data-preset="compact"]').click();
  assert.deepEqual(await page.locator('[data-readout]').allInnerTexts(), ['320', '8', '128']);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /应用新配方并重新生成/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-accent');
  assert.equal(await page.locator('.result-gif').count(), 1, 'current GIF remains visible until regenerated');
  const oldSrc = await page.locator('.result-gif').getAttribute('src');
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await waitStatus('done', 60000);
  await waitGifLoaded(320);
  info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.equal(info.width, 320);
  assert.equal(info.height, 180);
  assert.ok(Math.abs(info.duration - 4) < 0.2);
  assert.notEqual(await page.locator('.result-gif').getAttribute('src'), oldSrc);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');
  assert.match(await readText(page, '.preview-meta'), /320 × 180 px · 8 帧\/秒 · 128 色/);
  assert.deepEqual((await fsp.readdir(workA)).filter((name) => name.endsWith('.gif')), ['周末旅行.gif']);

  step('3b. Choosing 2× slow motion marks the GIF stale and lengthens it to twice the clip duration');
  await page.locator('.slow-gear[data-slowdown="2"]').click();
  assert.equal(await page.locator('.slow-gear.is-active').getAttribute('data-slowdown'), '2');
  assert.equal(await readText(page, '[data-slow-badge]'), '慢放 2× · 保持流畅');
  assert.match(await readText(page, '[data-slow-hint]'), /GIF 时长为 00:08\.0，是所选片段的 2 倍/);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /应用新配方并重新生成/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-accent');
  assert.equal(await page.locator('.result-gif').count(), 1, 'the previous real-time GIF stays visible until regenerated');
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await page.waitForFunction(() => /先放慢到 2 倍时长/.test(document.querySelector('.progress-desc')?.textContent || ''), null, { timeout: 10000 }).catch(() => {});
  await waitStatus('done', 60000);
  await waitGifLoaded(320);
  info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.equal(info.width, 320);
  assert.equal(info.height, 180);
  assert.ok(Math.abs(info.duration - 8) < 0.3, `2× slow-motion GIF duration ${info.duration}`);
  const slowFrames = frameCount(tripGif);
  assert.ok(slowFrames >= 62 && slowFrames <= 65, `expected about 64 slow-motion frames, got ${slowFrames}`);
  assert.match(await readText(page, '.preview-meta'), /320 × 180 px · 8 帧\/秒 · 128 色 · 慢放 2× · 00:08\.0/);
  assert.deepEqual((await fsp.readdir(workA)).filter((name) => name.endsWith('.gif')), ['周末旅行.gif'], 'slow regeneration still updates the same GIF');
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');
  await page.screenshot({ path: path.join(shots, 'e2e-slow-motion.png') });

  step('3c. Stronger slow motion automatically uses motion interpolation so cadence stays at the chosen 8 fps');
  await page.locator('.slow-gear[data-slowdown="4"]').click();
  assert.equal(await page.locator('.slow-gear.is-active').getAttribute('data-slowdown'), '4');
  assert.equal(await readText(page, '[data-slow-badge]'), '慢放 4× · 保持流畅');
  assert.match(await readText(page, '[data-slow-hint]'), /GIF 时长为 00:16\.0，是所选片段的 4 倍/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-accent');
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  const sawInterpolationCopy = await page.waitForFunction(() => {
    const text = document.querySelector('.progress-desc')?.textContent || '';
    return /智能补帧/.test(text) && /保持 8 帧\/秒的流畅度/.test(text);
  }, null, { timeout: 20000 }).then(() => true).catch(() => false);
  await waitStatus('done', 90000);
  await waitGifLoaded(320);
  info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.equal(info.width, 320);
  assert.ok(Math.abs(info.duration - 16) < 0.35, `4× slow-motion GIF duration ${info.duration}`);
  const interpFrames = frameCount(tripGif);
  assert.ok(interpFrames >= 126 && interpFrames <= 129, `4× slow motion at 8 fps should contain about 128 frames, got ${interpFrames}`);
  assert.ok(info.fps >= 7.9 && info.fps <= 8.5, `output cadence should remain near 8 fps, got ${info.fps}`);
  assert.match(await readText(page, '.preview-meta'), /320 × 180 px · 8 帧\/秒 · 128 色 · 慢放 4× · 00:16\.0/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');
  assert.equal(sawInterpolationCopy, true, 'the render progress copy should explain automatic interpolation');
  console.log(`   interpolated 4× output: ${interpFrames} frames / ${info.duration}s / ${info.fps} fps; smart-copy observed=${sawInterpolationCopy}`);
  // Return to 2× for the trim combinations below; this also marks the current 4× GIF stale.
  await page.locator('.slow-gear[data-slowdown="2"]').click();
  assert.equal(await readText(page, '[data-slow-badge]'), '慢放 2× · 保持流畅');
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-accent');

  step('4. Clip trimming validates input, affects the GIF, and can reset to the full clip');
  const endInput = page.locator('input.time-input[data-time="end"]');
  await endInput.fill('00:02.5');
  await endInput.evaluate((el) => el.blur());
  await page.waitForSelector('.clip-reset');
  assert.equal(await page.locator('input.time-input[data-time="end"]').inputValue(), '00:02.5');
  assert.match(await readText(page, '[data-slow-hint]'), /GIF 时长为 00:05\.0，是所选片段的 2 倍/);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /应用新配方并重新生成/);
  const startInput = page.locator('input.time-input[data-time="start"]');
  await startInput.fill('00:03.0');
  await startInput.evaluate((el) => el.blur());
  await page.locator('.toast.is-error', { hasText: '开始时间需要早于结束时间' }).waitFor({ timeout: 5000 });
  assert.equal(await page.locator('input.time-input[data-time="start"]').inputValue(), '00:00.0');
  assert.equal(await page.locator('input.time-input[data-time="end"]').inputValue(), '00:02.5');
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await waitStatus('done', 60000);
  info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.equal(info.width, 320);
  assert.ok(Math.abs(info.duration - 5) < 0.3, `trimmed 2.5s clip at 2× should be 5s, got ${info.duration}`);
  const frames = frameCount(tripGif);
  assert.ok(frames >= 38 && frames <= 42, `expected about 40 frames, got ${frames}`);
  assert.match(await readText(page, '.preview-meta'), /慢放 2× · 00:05\.0/);
  await page.locator('[data-action="reset-trim"]').click();
  assert.equal(await page.locator('input.time-input[data-time="end"]').inputValue(), '00:04.0');
  assert.equal(await page.locator('.clip-reset').count(), 0);
  assert.match(await readText(page, '.clip-side'), /原片 00:04\.0/);
  assert.match(await readText(page, '[data-slow-hint]'), /GIF 时长为 00:08\.0，是所选片段的 2 倍/);
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await waitStatus('done', 60000);
  info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.ok(Math.abs(info.duration - 8) < 0.3, `full 4s clip at 2× should be 8s, got ${info.duration}`);
  assert.match(await readText(page, '.preview-meta'), /慢放 2× · 00:08\.0/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');

  step('4b. Switching back to original speed restores real-time duration in the same GIF');
  await page.locator('.slow-gear[data-slowdown="1"]').click();
  assert.equal(await readText(page, '[data-slow-badge]'), '原速播放');
  assert.match(await readText(page, '[data-slow-hint]'), /GIF 时长为 00:04\.0，与原片段等长/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-accent');
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await waitStatus('done', 60000);
  info = await converter.probeVideo(tripGif, { ffprobePath });
  assert.ok(Math.abs(info.duration - 4) < 0.25, `original-speed GIF duration ${info.duration}`);
  const restoredMeta = await readText(page, '.preview-meta');
  assert.match(restoredMeta, /320 × 180 px · 8 帧\/秒 · 128 色 · 00:04\.0/);
  assert.doesNotMatch(restoredMeta, /慢放/);
  assert.deepEqual((await fsp.readdir(workA)).filter((name) => name.endsWith('.gif')), ['周末旅行.gif']);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');

  step('5. Custom output folder, invalid file feedback, and batch auto-queue');
  await app.evaluate(({ dialog }, folder) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [folder] });
  }, customDir);
  await page.locator('[data-action="open-prefs"]').click();
  await page.waitForSelector('.modal-panel');
  await page.locator('[data-action="save-mode"][data-mode="folder"]').click();
  await page.waitForFunction((folder) => {
    const pathEl = document.querySelector('.folder-path .folder-value');
    return Boolean(pathEl && pathEl.textContent === folder);
  }, customDir, { timeout: 10000 });
  assert.equal(await page.locator('.save-option.is-selected').getAttribute('data-mode'), 'folder');
  assert.equal(await page.locator('.save-option.is-selected').getAttribute('aria-checked'), 'true');
  await page.screenshot({ path: path.join(shots, 'e2e-preferences-folder.png') });
  await page.locator('.modal-close').click();
  await page.waitForSelector('.modal-panel', { state: 'detached' });
  assert.equal(await readText(page, '.save-text strong'), '我的 GIF 收藏');

  await sendFiles([fakeSource]);
  const badToasts = page.locator('.toast.is-error', { hasText: '坏视频.mp4 没有添加' });
  await badToasts.first().waitFor({ timeout: 10000 });
  assert.match(clean(await badToasts.first().innerText()), /无法识别|损坏|不是视频/);
  assert.equal(await page.locator('.queue-card').count(), 1);

  await sendFiles([sunsetSource, secondSource, fakeSource]);
  await page.waitForFunction(() => document.querySelectorAll('.queue-card').length === 3, null, { timeout: 20000 });
  await page.waitForFunction(() => {
    const statuses = [...document.querySelectorAll('.queue-card')].map((card) => card.dataset.status);
    return statuses.includes('processing') && statuses.includes('queued');
  }, null, { timeout: 20000 });
  let statuses = await jobStatuses();
  assert.deepEqual(statuses, ['done', 'processing', 'queued']);
  assert.match(await readText(page, '.queue-title'), /转换队列 3/);
  assert.match(await readText(page, '.preview-header'), /golden-hour\.mp4/);
  assert.match(await readText(page, '.progress-title'), /正在调配专属色板|正在编织动画帧|正在装订最后几帧/);
  await sleep(500);
  await page.screenshot({ path: path.join(shots, 'e2e-batch-progress.png') });

  // Selecting an earlier finished job while another is converting keeps its own recipe editable.
  await (await readmeCard('周末旅行.mp4')).click();
  await page.waitForFunction(() => document.querySelector('.preview-card')?.dataset.status === 'done');
  await waitGifLoaded(320);
  assert.match(await readText(page, '.preview-file'), /周末旅行\.mp4/);
  assert.equal(await page.locator('.range').first().isDisabled(), false);
  assert.equal(await page.locator('.preset.is-active').getAttribute('data-preset'), 'compact');
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /重新生成/);

  await page.waitForFunction(() => {
    const cards = [...document.querySelectorAll('.queue-card')];
    return cards.length === 3 && cards.every((card) => card.dataset.status === 'done');
  }, null, { timeout: 150000 });
  statuses = await jobStatuses();
  assert.deepEqual(statuses, ['done', 'done', 'done']);
  await page.waitForFunction(() => document.querySelectorAll('.toast.is-error').length === 0, null, { timeout: 10000 }).catch(() => {});
  const sunsetGif = path.join(customDir, 'golden-hour.gif');
  const secondGif = path.join(customDir, 'second clip.gif');
  assert.equal(fs.existsSync(path.join(workA, 'golden-hour.gif')), false, 'custom-folder mode must not write beside source');
  assert.equal(fs.existsSync(sunsetGif), true);
  assert.equal(fs.existsSync(secondGif), true);
  const sunsetInfo = await converter.probeVideo(sunsetGif, { ffprobePath });
  assert.equal(sunsetInfo.width, 320);
  assert.equal(sunsetInfo.height, 180);
  assert.ok(Math.abs(sunsetInfo.duration - 8) < 0.25);
  assert.ok(fs.statSync(sunsetGif).size > 500000);
  const secondInfo = await converter.probeVideo(secondGif, { ffprobePath });
  assert.equal(secondInfo.width, 320);
  assert.ok(Math.abs(secondInfo.duration - 4) < 0.25);
  assert.match(await readText(page, '.preview-file'), /周末旅行\.mp4/, 'background completions do not steal selection');
  await (await readmeCard('golden-hour.mp4')).click();
  await page.waitForFunction(() => /golden-hour\.gif/.test(document.querySelector('.result-gif')?.currentSrc || ''));
  await waitGifLoaded(320);
  assert.equal(await page.locator('.preset.is-active').getAttribute('data-preset'), 'compact');
  assert.match(await readText(page, '.queue-title'), /转换队列 3/);
  await page.locator('#queue').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
  await page.screenshot({ path: path.join(shots, 'e2e-batch-done.png') });
  console.log(`   batch outputs: ${fs.readdirSync(customDir).map((name) => `${name} (${(fs.statSync(path.join(customDir, name)).size / 1024).toFixed(0)} KB)`).join(', ')}`);

  step('6. Duplicate input is not queued twice');
  await sendFiles([tripSource]);
  const infoToast = page.locator('.toast.is-info', { hasText: '已经在队列里' });
  await infoToast.first().waitFor({ timeout: 10000 });
  await sleep(300);
  assert.equal(await page.locator('.queue-card').count(), 3);

  step('7. Cancel a running conversion, then recover with regenerate');
  await sendFiles([cancelSource]);
  await page.waitForFunction(() => document.querySelectorAll('.queue-card').length === 4, null, { timeout: 20000 });
  await page.waitForFunction(() => {
    const selected = document.querySelector('.queue-card.is-selected');
    return selected && selected.dataset.status === 'processing';
  }, null, { timeout: 20000 });
  await page.waitForSelector('[data-action="cancel-job"]', { timeout: 10000 });
  await sleep(180);
  await page.locator('[data-action="cancel-job"]').click();
  await waitStatus('cancelled', 20000);
  assert.match(await readText(page, '.state-title'), /生成已取消/);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /重新开始生成/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').isDisabled(), false);
  const cancelGif = path.join(customDir, 'sunset-cancel.gif');
  assert.equal(fs.existsSync(cancelGif), false);
  assert.deepEqual((await fsp.readdir(customDir)).filter((name) => name.startsWith('.framecut-render-')), []);
  await sleep(250);
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await waitStatus('done', 90000);
  await waitGifLoaded(320);
  assert.equal(fs.existsSync(cancelGif), true);
  const cancelInfo = await converter.probeVideo(cancelGif, { ffprobePath });
  assert.equal(cancelInfo.width, 320);
  assert.ok(Math.abs(cancelInfo.duration - 8) < 0.25);
  assert.deepEqual((await fsp.readdir(customDir)).filter((name) => name.startsWith('.framecut-render-')), []);

  step('8. State survives a relaunch; missing outputs are flagged and recoverable');
  await sleep(500);
  await app.close();
  logs.push(...currentLogs.map((line) => `[run 1] ${line}`));
  await fsp.rm(secondGif);
  await launch();
  assert.equal(await page.locator('.queue-card').count(), 4);
  statuses = await jobStatuses();
  assert.deepEqual(statuses.slice().sort(), ['done', 'done', 'done', 'error'].sort());
  assert.equal(await readText(page, '.save-text strong'), '我的 GIF 收藏');
  assert.equal(await page.locator('.result-gif').count(), 1, 'last selected completed job restores its preview');
  await (await readmeCard('second clip.mp4')).click();
  await page.waitForFunction(() => document.querySelector('.preview-card')?.dataset.status === 'error');
  assert.match(await readText(page, '.state-title'), /这次没能转出来/);
  assert.match(await readText(page, '.state-desc'), /已不在原位置|不在原位置/);
  assert.match(await readText(page, '.btn-generate[data-action="regenerate"]'), /重试生成/);
  await page.screenshot({ path: path.join(shots, 'e2e-missing-output.png') });
  await page.locator('.btn-generate[data-action="regenerate"]').click();
  await waitStatus('processing', 15000);
  await waitStatus('done', 90000);
  await waitGifLoaded(320);
  assert.equal(fs.existsSync(secondGif), true);
  assert.match(await readText(page, '.preview-file'), /second clip\.mp4/);
  assert.equal(await page.locator('.btn-generate[data-action="regenerate"]').getAttribute('class'), 'btn-generate is-ink');
  await page.locator('[data-action="open-prefs"]').click();
  await page.waitForSelector('.modal-panel');
  assert.equal(await page.locator('.save-option.is-selected').getAttribute('data-mode'), 'folder');
  assert.equal(await page.locator('.folder-value').innerText(), customDir);
  await page.locator('.btn-modal-done').click();
  await page.waitForSelector('.modal-panel', { state: 'detached' });

  step('9. Clearing the list keeps generated files on disk');
  const beforeClear = fs.readdirSync(customDir).filter((name) => name.endsWith('.gif')).sort();
  await page.locator('[data-action="clear-jobs"]').click();
  await page.waitForSelector('.preview-card.is-empty');
  assert.equal(await page.locator('.queue-card').count(), 0);
  assert.equal(await page.locator('#queue').isHidden(), true);
  assert.equal(await readText(page, '.save-text strong'), '我的 GIF 收藏');
  assert.deepEqual(fs.readdirSync(customDir).filter((name) => name.endsWith('.gif')).sort(), beforeClear);
  assert.equal(fs.existsSync(tripGif), true);
  await page.waitForTimeout(300);
  logs.push(...currentLogs.map((line) => `[run 2] ${line}`));
  await app.close();
  app = null;
  assert.deepEqual(logs, [], `Unexpected renderer logs:\n${logs.join('\n')}`);
}

run().then(async () => {
  console.log('\nALL E2E CHECKS PASSED');
  if (base) await fsp.rm(base, { recursive: true, force: true }).catch(() => {});
}).catch(async (error) => {
  console.error('\nE2E FAILED:', error);
  if (page && !page.isClosed()) {
    await page.screenshot({ path: path.join(shots, 'e2e-failure.png') }).catch(() => {});
    console.error('Page snapshot saved.');
  }
  if (logs.length || currentLogs.length) console.error([...logs, ...currentLogs].join('\n'));
  if (app) await app.close().catch(() => {});
  console.error(`Temporary files kept for diagnosis: ${base}`);
  process.exitCode = 1;
});
