'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test, before, after } = require('node:test');

const converter = require('../src/backend/converter');

const root = path.resolve(__dirname, '..');
const ffmpegPath = path.join(root, 'vendor', 'ffmpeg', 'ffmpeg.exe');
const ffprobePath = path.join(root, 'vendor', 'ffmpeg', 'ffprobe.exe');
const fixture = path.join(root, 'tests', 'fixtures', 'testsrc.mp4');
let workDir;
let outDir;

before(async () => {
  workDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'framecut-unit-'));
  outDir = path.join(workDir, 'out');
  await fsp.mkdir(outDir, { recursive: true });
});

after(async () => {
  if (workDir) await fsp.rm(workDir, { recursive: true, force: true });
});

function runConversion(overrides = {}) {
  const progress = [];
  const task = converter.startConversion({
    sourcePath: fixture,
    outputDir: outDir,
    settings: { width: 480, fps: 12, colors: 256, start: 0, end: 4 },
    ffmpegPath,
    ffprobePath,
    jobId: overrides.jobId || 'unit-test',
    onProgress: (event) => progress.push(event),
    ...overrides
  });
  return { task, progress };
}

function countFrames(file) {
  const result = spawnSync(ffprobePath, [
    '-v', 'error', '-count_frames', '-select_streams', 'v:0',
    '-show_entries', 'stream=nb_read_frames', '-of', 'default=nw=1:nk=1', file
  ], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  return Number(result.stdout.trim());
}

function countUniqueFrames(file) {
  const result = spawnSync(ffmpegPath, ['-v', 'error', '-i', file, '-f', 'framemd5', '-'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr);
  const hashes = result.stdout.split(/\r?\n/).filter((line) => line && !line.startsWith('#')).map((line) => line.trim().split(',').pop().trim());
  return new Set(hashes).size;
}

test('recipe normalisation clamps unsafe or missing values', () => {
  assert.deepEqual(converter.normalizeRecipe({ width: 99999, fps: 0, colors: 300 }), { width: 1920, fps: 3, colors: 256, slowdown: 1 });
  assert.deepEqual(converter.normalizeRecipe({ width: 'abc', fps: null, colors: 2 }), { width: 480, fps: 12, colors: 16, slowdown: 1 });
  assert.deepEqual(converter.normalizeRecipe({ width: 720.4, fps: 15.6, colors: 127.2, slowdown: '2' }), { width: 720, fps: 16, colors: 127, slowdown: 2 });
});

test('slow-motion gears only allow the supported slower-than-original levels', () => {
  assert.deepEqual([...converter.SLOWDOWN_LEVELS], [1, 1.5, 2, 3, 4]);
  for (const level of [1, 1.5, 2, 3, 4]) assert.equal(converter.normalizeSlowdown(level), level);
  assert.equal(converter.normalizeSlowdown(undefined), 1);
  assert.equal(converter.normalizeSlowdown(null), 1);
  assert.equal(converter.normalizeSlowdown('slow'), 1);
  assert.equal(converter.normalizeSlowdown(0.5), 1, 'speeding up is not offered');
  assert.equal(converter.normalizeSlowdown(1.2), 1);
  assert.equal(converter.normalizeSlowdown(1.4), 1.5);
  assert.equal(converter.normalizeSlowdown(2.6), 3);
  assert.equal(converter.normalizeSlowdown(99), 4);
});

test('frame rate and ffmpeg filter helpers behave as expected', () => {
  assert.equal(converter.parseFrameRate('30000/1001'), 30000 / 1001);
  assert.equal(converter.parseFrameRate('0/0'), 0);
  assert.equal(converter.parseFrameRate('25'), 25);
  assert.equal(converter.parseFrameRate('garbage'), 0);
  assert.equal(
    converter.createGifFilter({ width: 480, fps: 12 }),
    "fps=12,scale=w='min(iw,480)':h=-2:flags=lanczos,setsar=1"
  );
  assert.equal(
    converter.createGifFilter({ width: 480, fps: 12, slowdown: 2 }),
    "setpts=2*PTS,fps=12,scale=w='min(iw,480)':h=-2:flags=lanczos,setsar=1"
  );
  assert.equal(
    converter.createGifFilter({ width: 320, fps: 8, slowdown: 1.5 }),
    "setpts=1.5*PTS,fps=8,scale=w='min(iw,320)':h=-2:flags=lanczos,setsar=1"
  );
  assert.equal(
    converter.createGifFilter({ width: 320, fps: 12, slowdown: 3 }, { sourceFps: 24, duration: 12 }),
    "setpts=3*PTS,scale=w='min(iw,320)':h=-2:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=0.5,minterpolate=fps=12:mi_mode=mci,trim=duration=12"
  );
});

test('slow motion interpolates only when real source frames cannot fill the chosen output cadence', () => {
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 1 }, 24), false);
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 2 }, 24), false, '24 real fps are enough for 12 fps at 2×');
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 2 }, 30), false);
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 2 }, 23.976), false, 'NTSC rates within tolerance should not interpolate');
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 3 }, 24), true, '24 real fps become only 8 updates/s at 3×');
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 3 }, 30), true);
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 18, slowdown: 2 }, 30), true, '18 fps at 2× needs 36 real fps');
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 4 }, 60), false, '60 real fps cover 12 fps at 4×');
  assert.equal(converter.needsSlowMotionInterpolation({ fps: 12, slowdown: 2 }, 0), true, 'unknown source cadence uses the safe interpolated path');
});

test('progress parser extracts timing and emits blocks', () => {
  const updates = [];
  const feed = converter.makeProgressParser((update) => updates.push(update));
  feed(Buffer.from('out_time_us=1500000\nout_time_ms=1500000\nframe=18\nspeed=1.25x\n'));
  feed(Buffer.from('progress=continue\nout_time_us=3000000\nprogress=end\n'));
  assert.equal(updates.length, 2);
  assert.equal(updates[0].outTime, 1.5);
  assert.equal(updates[0].frame, 18);
  assert.equal(updates[0].speed, '1.25x');
  assert.equal(updates[0].end, false);
  assert.equal(updates[1].outTime, 3);
  assert.equal(updates[1].end, true);
});

test('friendly errors translate common ffmpeg failures', () => {
  assert.equal(converter.friendlyFfmpegError('No space left on device').code, 'DISK_FULL');
  assert.equal(converter.friendlyFfmpegError('Permission denied').code, 'OUTPUT_DENIED');
  assert.equal(converter.friendlyFfmpegError('Invalid data found when processing input').code, 'BAD_MEDIA');
  assert.equal(converter.friendlyFfmpegError('Unknown mystery').code, 'FFMPEG_FAILED');
});

test('probeVideo reads rotation-aware metadata and makePoster yields a JPEG', async () => {
  const info = await converter.probeVideo(fixture, { ffprobePath });
  assert.equal(info.width, 640);
  assert.equal(info.height, 360);
  assert.equal(info.fps, 24);
  assert.equal(info.codec, 'h264');
  assert.ok(Math.abs(info.duration - 4) < 0.001);
  assert.ok(info.size > 1000);
  const poster = await converter.makePoster(fixture, { ffmpegPath, duration: info.duration });
  assert.match(poster, /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);
  assert.ok(poster.length > 1000);
});

test('probeVideo rejects corrupt, missing, and non-video inputs clearly', async () => {
  const bogus = path.join(workDir, 'broken.mp4');
  await fsp.writeFile(bogus, 'this is definitely not a video file');
  await assert.rejects(
    converter.probeVideo(bogus, { ffprobePath }),
    (error) => error.code === 'BAD_MEDIA' && /损坏|识别/.test(error.message)
  );
  await assert.rejects(
    converter.probeVideo(path.join(workDir, 'missing.mp4'), { ffprobePath }),
    (error) => error.code === 'FFMPEG_FAILED' || error.code === 'BAD_MEDIA' || error.code === 'FILE_NOT_FOUND'
  );
  const textFile = path.join(workDir, 'notes.mp4');
  await fsp.writeFile(textFile, 'plain text pretending to be video');
  await assert.rejects(converter.probeVideo(textFile, { ffprobePath }), (error) => error.code === 'BAD_MEDIA');
});

test('output naming preserves existing GIFs and reuses a job\'s previous output', async () => {
  const source = path.join(workDir, 'clip.mp4');
  await fsp.writeFile(source, 'placeholder');
  await fsp.writeFile(path.join(outDir, 'clip.gif'), 'existing');
  const first = await converter.chooseOutputPath(source, outDir, null);
  assert.equal(first, path.join(outDir, 'clip (1).gif'));
  await fsp.writeFile(first, 'ours');
  const reused = await converter.chooseOutputPath(source, outDir, first);
  assert.equal(reused, first);
  const elsewhere = await converter.chooseOutputPath(source, outDir, path.join(workDir, 'clip.gif'));
  assert.equal(elsewhere, path.join(outDir, 'clip (2).gif'));
  const result = spawnSync(ffmpegPath, ['-version'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
});

test('balanced conversion builds a real, looping, animated GIF with progress', async () => {
  const { task, progress } = runConversion({ jobId: 'balanced' });
  const result = await task.promise;
  assert.equal(result.ok, true);
  assert.equal(result.outputPath, path.join(outDir, 'testsrc.gif'));
  assert.equal(result.width, 480);
  assert.equal(result.height, 270);
  assert.equal(result.recipe.fps, 12);
  assert.equal(result.colors, 256);
  assert.ok(result.size > 50000, `expected a substantial GIF, got ${result.size}`);
  assert.ok(Math.abs(result.source.duration - 4) < 0.001);
  const stats = await fsp.stat(result.outputPath);
  assert.equal(stats.size, result.size);
  const buffer = await fsp.readFile(result.outputPath);
  assert.equal(buffer.subarray(0, 6).toString('ascii'), 'GIF89a');
  assert.ok(buffer.includes(Buffer.from('NETSCAPE2.0')), 'GIF should carry the looping extension');
  const info = await converter.probeVideo(result.outputPath, { ffprobePath });
  assert.equal(info.codec, 'gif');
  assert.equal(info.width, 480);
  assert.equal(info.height, 270);
  // GIF stores frame delays in centiseconds, so ffprobe's average rate lands on 12.5 for a 12 fps recipe.
  assert.ok(info.fps >= 12 && info.fps <= 12.6, `expected roughly 12 fps, got ${info.fps}`);
  assert.ok(Math.abs(info.duration - 4) < 0.2, `expected ~4s, got ${info.duration}`);
  const frames = countFrames(result.outputPath);
  assert.ok(frames >= 46 && frames <= 49, `expected about 48 frames, got ${frames}`);
  assert.ok(result.outputUrl.startsWith('file:///') && result.outputUrl.includes('.gif?v='));
  assert.ok(progress.length >= 4);
  for (let index = 1; index < progress.length; index += 1) {
    assert.ok(progress[index].progress >= progress[index - 1].progress, 'progress should never move backwards');
  }
  assert.equal(progress.at(-1).stage, 'done');
  assert.equal(progress.at(-1).progress, 100);
  assert.deepEqual(converter.VIDEO_EXTENSIONS.includes('mp4'), true);
});

test('trimming, compact width, lower fps and fewer colours are honoured', async () => {
  const { task, progress } = runConversion({
    jobId: 'trim',
    settings: { width: 320, fps: 8, colors: 64, start: 1, end: 2.5 }
  });
  const result = await task.promise;
  assert.equal(result.outputPath, path.join(outDir, 'testsrc (1).gif'));
  assert.equal(result.width, 320);
  assert.equal(result.height, 180);
  assert.equal(result.fps, 8);
  assert.equal(result.colors, 64);
  assert.ok(Math.abs(result.duration - 1.5) < 0.002);
  const info = await converter.probeVideo(result.outputPath, { ffprobePath });
  assert.ok(Math.abs(info.duration - 1.5) < 0.22, `trimmed duration ~1.5, got ${info.duration}`);
  const frames = countFrames(result.outputPath);
  assert.ok(frames >= 11 && frames <= 13, `expected 12 frames, got ${frames}`);
  assert.ok(result.size < 923450, 'compact recipe should be lighter than the balanced fixture');
  assert.ok(progress.some((event) => event.stage === 'render'));
});

test('2× slow motion stretches a 4 second clip to an 8 second looping GIF', async () => {
  const slowOut = path.join(workDir, 'slow-out');
  const { task, progress } = runConversion({
    jobId: 'slow-2x',
    outputDir: slowOut,
    settings: { width: 480, fps: 12, colors: 128, slowdown: 2, start: 0, end: 4 }
  });
  const result = await task.promise;
  assert.equal(result.ok, true);
  assert.equal(result.outputPath, path.join(slowOut, 'testsrc.gif'));
  assert.equal(result.slowdown, 2);
  assert.equal(result.recipe.slowdown, 2);
  assert.equal(result.interpolated, false, '24 real fps already fill 12 output fps at 2×');
  assert.equal(result.duration, 8, 'the reported GIF duration includes the slow-motion factor');
  assert.equal(result.clipDuration, 4, 'the selected source clip is still four seconds long');
  const info = await converter.probeVideo(result.outputPath, { ffprobePath });
  assert.equal(info.codec, 'gif');
  assert.equal(info.width, 480);
  assert.equal(info.height, 270);
  assert.ok(Math.abs(info.duration - 8) < 0.25, `expected an 8s slow-motion GIF, got ${info.duration}`);
  assert.ok(info.fps >= 12 && info.fps <= 12.6, `expected output near 12 fps, got ${info.fps}`);
  const frames = countFrames(result.outputPath);
  assert.ok(frames >= 94 && frames <= 98, `expected about 96 frames, got ${frames}`);
  assert.ok(result.size > 1000000, 'the real higher-frame source should contribute extra frames to the slow GIF');
  const buffer = await fsp.readFile(result.outputPath);
  assert.ok(buffer.includes(Buffer.from('NETSCAPE2.0')), 'slow GIF still loops');
  for (let index = 1; index < progress.length; index += 1) {
    assert.ok(progress[index].progress >= progress[index - 1].progress, 'slow conversion progress should be monotonic');
  }
  assert.equal(progress.at(-1).stage, 'done');
  assert.equal(progress.at(-1).progress, 100);
});

test('slow motion composes with trimming and fractional gears', async () => {
  const combinedOut = path.join(workDir, 'slow-trim-out');
  const { task } = runConversion({
    jobId: 'slow-trim',
    outputDir: combinedOut,
    settings: { width: 320, fps: 10, colors: 64, slowdown: 1.5, start: 1, end: 2.5 }
  });
  const result = await task.promise;
  assert.equal(result.slowdown, 1.5);
  assert.equal(result.interpolated, false, '24 real fps already exceed 10 × 1.5 output cadence');
  assert.equal(result.clipDuration, 1.5);
  assert.equal(result.duration, 2.25);
  const info = await converter.probeVideo(result.outputPath, { ffprobePath });
  assert.equal(info.width, 320);
  assert.equal(info.height, 180);
  assert.ok(Math.abs(info.duration - 2.25) < 0.2, `expected roughly 2.25s, got ${info.duration}`);
  const frames = countFrames(result.outputPath);
  assert.ok(frames >= 22 && frames <= 23, `expected about 23 output frames, got ${frames}`);
});

test('3× slow motion from a 24 fps source keeps the same 12 fps cadence via motion-compensated interpolation', async () => {
  const baselineOut = path.join(workDir, 'cadence-baseline');
  const interpolatedOut = path.join(workDir, 'cadence-interpolated');
  const baseline = await runConversion({
    jobId: 'cadence-baseline',
    outputDir: baselineOut,
    settings: { width: 320, fps: 12, colors: 64, slowdown: 1, start: 0, end: 4 }
  }).task.promise;
  const slow = await runConversion({
    jobId: 'cadence-interpolated',
    outputDir: interpolatedOut,
    settings: { width: 320, fps: 12, colors: 64, slowdown: 3, start: 0, end: 4 }
  }).task.promise;
  assert.equal(baseline.interpolated, false);
  assert.equal(slow.interpolated, true);
  assert.equal(slow.sourceFps, 24);
  assert.equal(slow.duration, 12);
  const baselineInfo = await converter.probeVideo(baseline.outputPath, { ffprobePath });
  const slowInfo = await converter.probeVideo(slow.outputPath, { ffprobePath });
  // GIF stores delays in centiseconds, so both land on the same quantized average cadence.
  assert.ok(baselineInfo.fps >= 12 && baselineInfo.fps <= 12.6, `baseline cadence ${baselineInfo.fps}`);
  assert.ok(Math.abs(slowInfo.fps - baselineInfo.fps) < 0.01, `slow cadence ${slowInfo.fps} must equal baseline ${baselineInfo.fps}`);
  assert.ok(Math.abs(slowInfo.duration - 12) < 0.05, `interpolated slow GIF duration ${slowInfo.duration}`);
  assert.equal(countFrames(slow.outputPath), 144, '12 seconds at the unchanged 12 fps cadence');
  const unique = countUniqueFrames(slow.outputPath);
  assert.ok(unique >= 138, `motion interpolation should synthesize distinct intermediate frames, got ${unique} unique of 144`);
  assert.ok(slow.size > baseline.size * 1.8, 'the 3× longer GIF should also contain interpolated movement');
});

test('re-generating reuses the previous output path and overwrites only that file', async () => {
  const sentinelPath = path.join(outDir, 'testsrc (1).gif');
  await fsp.writeFile(sentinelPath, 'keep me');
  const { task } = runConversion({
    jobId: 'balanced',
    preferredOutputPath: path.join(outDir, 'testsrc.gif'),
    settings: { width: 320, fps: 10, colors: 128, start: 0, end: 1 }
  });
  const result = await task.promise;
  assert.equal(result.outputPath, path.join(outDir, 'testsrc.gif'));
  assert.equal(result.width, 320);
  assert.equal(await fsp.readFile(sentinelPath, 'utf8'), 'keep me');
  const info = await converter.probeVideo(result.outputPath, { ffprobePath });
  assert.equal(info.width, 320);
});

test('small sources are never upscaled beyond their native width', async () => {
  const tiny = path.join(workDir, 'tiny.mp4');
  const generated = spawnSync(ffmpegPath, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'testsrc2=size=240x136:rate=20:duration=1',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-pix_fmt', 'yuv420p', tiny
  ], { encoding: 'utf8' });
  assert.equal(generated.status, 0, generated.stderr);
  const { task } = runConversion({
    jobId: 'tiny',
    sourcePath: tiny,
    settings: { width: 720, fps: 12, colors: 128 },
    outputDir: path.join(workDir, 'tiny-out')
  });
  const result = await task.promise;
  assert.equal(result.width, 240);
  assert.equal(result.height, 136);
  assert.ok(result.size > 1000);
});

test('invalid trim ranges are rejected before creating an output', async () => {
  await assert.rejects(
    runConversion({ jobId: 'bad-range', settings: { width: 320, fps: 10, colors: 128, start: 2, end: 1 } }).task.promise,
    (error) => error.code === 'INVALID_RANGE' && /结束时间/.test(error.message)
  );
  await assert.rejects(
    runConversion({ jobId: 'too-short', settings: { width: 320, fps: 10, colors: 128, start: 1, end: 1.02 } }).task.promise,
    (error) => error.code === 'INVALID_RANGE'
  );
  const leftovers = (await fsp.readdir(outDir)).filter((name) => name.startsWith('.framecut-render-') || name.includes('too-short'));
  assert.deepEqual(leftovers, []);
});

test('missing or corrupt sources produce friendly failures and no temp files', async () => {
  await assert.rejects(
    runConversion({ jobId: 'missing', sourcePath: path.join(workDir, 'ghost.mp4') }).task.promise,
    (error) => error.code === 'FILE_NOT_FOUND' && /找不到/.test(error.message)
  );
  const bogus = path.join(workDir, 'broken-input.mov');
  await fsp.writeFile(bogus, 'not a movie');
  await assert.rejects(
    runConversion({ jobId: 'corrupt', sourcePath: bogus }).task.promise,
    (error) => error.code === 'BAD_MEDIA' && /损坏|识别/.test(error.message)
  );
  const leftovers = (await fsp.readdir(outDir)).filter((name) => name.startsWith('.framecut-render-'));
  assert.deepEqual(leftovers, []);
});

test('cancelling a running job rejects cleanly and removes partial output', async () => {
  const cancelOut = path.join(workDir, 'cancel-out');
  await fsp.mkdir(cancelOut, { recursive: true });
  const { task } = runConversion({ jobId: 'cancel-me', outputDir: cancelOut });
  setTimeout(() => task.cancel(), 45);
  await assert.rejects(task.promise, (error) => error.code === 'CANCELLED' && /取消/.test(error.message));
  await new Promise((resolve) => setTimeout(resolve, 120));
  assert.deepEqual(await fsp.readdir(cancelOut), []);
  const paletteLeaks = (await fsp.readdir(os.tmpdir())).filter((name) => name.startsWith('framecut-palette-cancel-me-'));
  assert.deepEqual(paletteLeaks, []);
});
