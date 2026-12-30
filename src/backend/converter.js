'use strict';

/**
 * FrameCut conversion engine.
 * Pure Node.js: it knows nothing about Electron, so every part can be tested
 * directly from the command line.
 */

const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const VIDEO_EXTENSIONS = [
  'mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', 'wmv', 'flv', 'f4v',
  'mpg', 'mpeg', 'mts', 'm2ts', 'ts', '3gp', '3g2', 'ogv', 'vob',
  'asf', 'divx', 'rm', 'rmvb', 'mxf', 'gifv'
];

const LIMITS = {
  width: { min: 120, max: 1920, fallback: 480 },
  fps: { min: 3, max: 30, fallback: 12 },
  colors: { min: 16, max: 256, fallback: 256 }
};

// User-selectable slow-motion gears. A value of 2 means the GIF lasts twice as
// long as the selected source clip while showing the same motion more slowly.
const SLOWDOWN_LEVELS = Object.freeze([1, 1.5, 2, 3, 4]);

class ConversionError extends Error {
  constructor(code, message, detail) {
    super(message);
    this.name = 'ConversionError';
    this.code = code;
    if (detail) this.detail = detail;
  }
}

function clampInt(value, limits) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return limits.fallback;
  const number = Number(value);
  if (!Number.isFinite(number)) return limits.fallback;
  return Math.min(limits.max, Math.max(limits.min, Math.round(number)));
}

function normalizeRecipe(settings = {}) {
  return {
    width: clampInt(settings.width, LIMITS.width),
    fps: clampInt(settings.fps, LIMITS.fps),
    colors: clampInt(settings.colors, LIMITS.colors),
    slowdown: normalizeSlowdown(settings.slowdown)
  };
}

function normalizeSlowdown(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return 1;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 1) return 1;
  let nearest = SLOWDOWN_LEVELS[0];
  for (const level of SLOWDOWN_LEVELS) {
    if (Math.abs(level - number) < Math.abs(nearest - number)) nearest = level;
  }
  return nearest;
}

function parseFrameRate(value) {
  if (!value || value === '0/0') return 0;
  const text = String(value);
  if (text.includes('/')) {
    const [num, den] = text.split('/').map(Number);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return 0;
    return num / den;
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : 0;
}

function friendlyFfmpegError(stderr) {
  const text = String(stderr || '');
  if (/no space left|not enough space|disk full|ENOSPC/i.test(text)) {
    return new ConversionError('DISK_FULL', '磁盘空间不足，无法写入这个 GIF。');
  }
  if (/permission denied|access is denied|operation not permitted/i.test(text)) {
    return new ConversionError('OUTPUT_DENIED', '没有写入权限，请在偏好设置里换一个保存文件夹。');
  }
  if (/no such file or directory/i.test(text)) {
    return new ConversionError('FILE_NOT_FOUND', '找不到源视频或转换组件，请重新添加视频再试。');
  }
  if (/no video streams|does not contain any stream|matches no streams|output file does not contain any stream/i.test(text)) {
    return new ConversionError('NO_VIDEO', '这个文件里没有可用的视频画面。');
  }
  if (/invalid data found|could not find codec|decoder.*not found|unknown decoder|error while decoding|corrupt|moov atom not found/i.test(text)) {
    return new ConversionError('BAD_MEDIA', '视频编码不受支持或文件已损坏，换一个视频试试。');
  }
  return new ConversionError('FFMPEG_FAILED', '转换引擎没能完成这次生成，请重试或换一个视频。', text.slice(-4000));
}

function probeVideo(filePath, { ffprobePath }) {
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(ffprobePath, [
        '-v', 'error',
        '-print_format', 'json',
        '-show_format',
        '-show_streams',
        '-select_streams', 'v:0',
        filePath
      ], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      reject(new ConversionError('FFPROBE_MISSING', '无法启动视频分析组件。', String(error)));
      return;
    }

    const chunks = [];
    const errChunks = [];
    let size = 0;
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size <= 4 * 1024 * 1024) chunks.push(chunk);
    });
    child.stderr.on('data', (chunk) => errChunks.push(chunk));
    child.on('error', (error) => {
      if (error.code === 'ENOENT') {
        reject(new ConversionError('FFPROBE_MISSING', '视频分析组件缺失，请重新安装帧刻。'));
      } else {
        reject(new ConversionError('PROBE_FAILED', '读取视频信息失败。', String(error)));
      }
    });
    child.on('close', (code) => {
      if (code !== 0) {
        const stderr = Buffer.concat(errChunks).toString('utf8');
        const err = friendlyFfmpegError(stderr);
        if (err.code === 'FFMPEG_FAILED') {
          reject(new ConversionError('BAD_MEDIA', '无法识别这个视频文件，它可能已损坏或不是视频。', stderr));
        } else {
          reject(err);
        }
        return;
      }
      try {
        const info = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const stream = (info.streams || []).find((item) => item.codec_type === 'video');
        if (!stream) {
          reject(new ConversionError('NO_VIDEO', '这个文件里没有可用的视频画面。'));
          return;
        }
        if (stream.codec_name === 'ansi' || stream.codec_name === 'none') {
          reject(new ConversionError('NO_VIDEO', '这个文件里没有可用的视频画面。'));
          return;
        }
        const format = info.format || {};
        const duration = Number(format.duration || stream.duration || 0);
        if (!Number.isFinite(duration) || duration <= 0) {
          reject(new ConversionError('BAD_DURATION', '读不到视频的有效时长，暂时无法转换。'));
          return;
        }
        let rawWidth = Number(stream.width) || 0;
        let rawHeight = Number(stream.height) || 0;
        let rotation = Number(stream.tags && stream.tags.rotate) || 0;
        if (!rotation && Array.isArray(stream.side_data_list)) {
          const side = stream.side_data_list.find((item) => item.rotation !== undefined);
          if (side) rotation = Number(side.rotation) || 0;
        }
        rotation = ((Math.round(rotation) % 360) + 360) % 360;
        if (rotation === 90 || rotation === 270) {
          [rawWidth, rawHeight] = [rawHeight, rawWidth];
        }
        if (!rawWidth || !rawHeight) {
          reject(new ConversionError('BAD_MEDIA', '无法读取视频画面尺寸。'));
          return;
        }
        let statSize = Number(format.size) || 0;
        if (!statSize) {
          try { statSize = fs.statSync(filePath).size; } catch { statSize = 0; }
        }
        let fps = parseFrameRate(stream.avg_frame_rate) || parseFrameRate(stream.r_frame_rate);
        if (fps > 121) fps = parseFrameRate(stream.r_frame_rate) || fps;
        resolve({
          duration: Math.round(duration * 1000) / 1000,
          width: rawWidth,
          height: rawHeight,
          fps: Math.round(fps * 100) / 100,
          codec: String(stream.codec_name || ''),
          size: statSize,
          rotation
        });
      } catch (error) {
        reject(new ConversionError('BAD_MEDIA', '无法识别这个视频文件，它可能已损坏或不是视频。', String(error)));
      }
    });
  });
}

function needsSlowMotionInterpolation(recipe, sourceFps) {
  const slowdown = normalizeSlowdown(recipe.slowdown);
  if (slowdown <= 1) return false;
  if (sourceFps === null || sourceFps === undefined || sourceFps === '') return false;
  const sourceRate = Number(sourceFps);
  if (!Number.isFinite(sourceRate) || sourceRate <= 0) return true;
  // After stretching, each real source frame occupies slowdown/sourceRate
  // seconds. Interpolate only when that is coarser than the chosen output
  // cadence (with a small tolerance for rates such as 23.976 fps).
  return sourceRate + 0.05 < recipe.fps * slowdown;
}

function createGifFilter(recipe, { sourceFps = null, duration = null } = {}) {
  const slowdown = normalizeSlowdown(recipe.slowdown);
  const scale = `scale=w='min(iw,${recipe.width})':h=-2:flags=lanczos,setsar=1`;
  if (needsSlowMotionInterpolation(recipe, sourceFps)) {
    // Motion-compensated interpolation fills the gaps between stretched source
    // frames, so the GIF keeps the same output cadence as real-time mode.
    // Cloning the tail gives minterpolate look-ahead frames; trim then removes
    // the padding so the GIF duration stays exactly clipDuration × slowdown.
    const durationTrim = Number.isFinite(Number(duration)) && Number(duration) > 0
      ? `,trim=duration=${Number(duration)}`
      : '';
    return `setpts=${slowdown}*PTS,${scale},tpad=stop_mode=clone:stop_duration=0.5,minterpolate=fps=${recipe.fps}:mi_mode=mci${durationTrim}`;
  }
  // Enough real source frames are available: stretch first, then sample at the
  // requested output rate. Higher-frame-rate sources contribute real frames
  // instead of simply holding fewer sampled frames.
  const slowMotion = slowdown > 1 ? `setpts=${slowdown}*PTS,` : '';
  return `${slowMotion}fps=${recipe.fps},${scale}`;
}

function makeProgressParser(onUpdate) {
  let buffer = '';
  let values = {};
  return (chunk) => {
    buffer += chunk.toString('utf8');
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      if (line === 'progress=continue' || line === 'progress=end') {
        const microseconds = Number(values.out_time_us ?? values.out_time_ms ?? 0);
        const seconds = Number.isFinite(microseconds) ? microseconds / 1_000_000 : 0;
        const update = {
          outTime: Math.max(0, seconds),
          frame: Number(values.frame) || 0,
          fps: Number(values.fps) || 0,
          speed: values.speed || '',
          end: line === 'progress=end'
        };
        values = {};
        onUpdate(update);
        continue;
      }
      const eq = line.indexOf('=');
      if (eq > 0) values[line.slice(0, eq)] = line.slice(eq + 1);
    }
  };
}

function runProcess({ executable, args, onStdout, onStderr, processState }) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(executable, args, {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch (error) {
      resolve({ spawnError: error, code: -1, stderr: '' });
      return;
    }
    processState.current = child;
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    child.on('error', (error) => {
      if (processState.current === child) processState.current = null;
      finish({ spawnError: error, code: -1, stderr: '' });
    });
    child.stdout.on('data', (chunk) => { if (onStdout) onStdout(chunk); });
    child.stderr.on('data', (chunk) => { if (onStderr) onStderr(chunk); });
    child.on('close', (code, signal) => {
      if (processState.current === child) processState.current = null;
      finish({ code: code ?? -1, signal, stderr: '' });
    });
  });
}

async function chooseOutputPath(sourcePath, targetDir, preferredOutputPath) {
  await fsp.mkdir(targetDir, { recursive: true });
  const resolvedDir = path.resolve(targetDir);
  if (preferredOutputPath) {
    const preferred = path.resolve(preferredOutputPath);
    const sourceStem = path.basename(sourcePath, path.extname(sourcePath));
    const preferredStem = path.basename(preferred, path.extname(preferred));
    if (
      path.dirname(preferred).toLowerCase() === resolvedDir.toLowerCase() &&
      preferred.toLowerCase().endsWith('.gif') &&
      (preferredStem === sourceStem || preferredStem.startsWith(`${sourceStem} (`))
    ) {
      return preferred;
    }
  }
  const stem = path.basename(sourcePath, path.extname(sourcePath));
  let candidate = path.join(resolvedDir, `${stem}.gif`);
  let index = 1;
  while (fs.existsSync(candidate) && index < 10000) {
    candidate = path.join(resolvedDir, `${stem} (${index}).gif`);
    index += 1;
  }
  return candidate;
}

/**
 * Starts a two-pass palette conversion. The returned task exposes `cancel()`.
 */
function startConversion(options) {
  const {
    sourcePath,
    outputDir,
    preferredOutputPath = null,
    settings = {},
    ffmpegPath,
    ffprobePath,
    jobId = 'job',
    onProgress = () => {}
  } = options;

  let cancelled = false;
  const processState = { current: null };
  let palettePath = null;
  let tempOutput = null;

  const emit = (stage, progress, extra = {}) => {
    if (cancelled) return;
    try {
      onProgress({ stage, progress: Math.max(0, Math.min(100, progress)), ...extra });
    } catch { /* a UI callback must never break a conversion */ }
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    const child = processState.current;
    if (child && !child.killed) {
      try { child.kill(); } catch { /* already gone */ }
    }
  };

  const promise = (async () => {
    if (typeof ffmpegPath !== 'string' || !fs.existsSync(ffmpegPath)) {
      throw new ConversionError('FFMPEG_MISSING', '转换引擎缺失，请重新安装帧刻。');
    }
    const normalizedSource = path.resolve(String(sourcePath || ''));
    let stat;
    try {
      stat = await fsp.stat(normalizedSource);
    } catch {
      throw new ConversionError('FILE_NOT_FOUND', '找不到这个视频文件，可能已被移动或删除。');
    }
    if (!stat.isFile()) throw new ConversionError('FILE_NOT_FOUND', '只能转换视频文件。');

    const probe = await probeVideo(normalizedSource, { ffprobePath });
    if (cancelled) throw new ConversionError('CANCELLED', '已取消生成。');
    const recipe = normalizeRecipe(settings);
    const duration = probe.duration;
    let start = Number(settings.start);
    let end = Number(settings.end);
    if (!Number.isFinite(start)) start = 0;
    if (!Number.isFinite(end)) end = duration;
    start = Math.max(0, Math.min(duration, start));
    end = Math.max(0, Math.min(duration, end));
    const clipDuration = end - start;
    if (!Number.isFinite(clipDuration) || clipDuration < 0.05) {
      throw new ConversionError('INVALID_RANGE', '截取范围无效：结束时间需要晚于开始时间。');
    }
    start = Math.round(start * 1000) / 1000;
    const clipSeconds = Math.round(clipDuration * 1000) / 1000;
    const outputSeconds = Math.round(clipSeconds * recipe.slowdown * 1000) / 1000;

    const targetDir = path.resolve(outputDir || path.dirname(normalizedSource));
    let outputPath;
    try {
      outputPath = await chooseOutputPath(normalizedSource, targetDir, preferredOutputPath);
    } catch (error) {
      if (error && error.code === 'EACCES') {
        throw new ConversionError('OUTPUT_DENIED', '没有写入权限，请在偏好设置里换一个保存文件夹。');
      }
      throw new ConversionError('OUTPUT_UNAVAILABLE', '无法创建保存文件夹，请检查保存位置。', String(error));
    }
    if (cancelled) throw new ConversionError('CANCELLED', '已取消生成。');

    const token = crypto.randomBytes(5).toString('hex');
    const safeJob = String(jobId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'job';
    palettePath = path.join(os.tmpdir(), `framecut-palette-${safeJob}-${token}.png`);
    tempOutput = path.join(targetDir, `.framecut-render-${safeJob}-${token}.gif`);
    const interpolateSlowMotion = needsSlowMotionInterpolation(recipe, probe.fps);
    const videoFilter = createGifFilter(recipe, { sourceFps: probe.fps, duration: outputSeconds });
    const paletteFilter = `${videoFilter},palettegen=max_colors=${recipe.colors}:stats_mode=diff:reserve_transparent=0`;
    const renderFilter = `${videoFilter},paletteuse=dither=sierra2_4a:diff_mode=rectangle`;
    const common = ['-hide_banner', '-nostdin', '-nostats', '-loglevel', 'error', '-progress', 'pipe:1'];
    let passStderr = '';

    try {
      // Pass 1 — study the clip and build a palette tailored to its colours.
      emit('palette', 1);
      let lastPaint = 0;
      const parsePalette = makeProgressParser((update) => {
        const ratio = outputSeconds > 0 ? update.outTime / outputSeconds : 0;
        const progress = Math.min(38, 1 + Math.max(0, Math.min(1, ratio)) * 37);
        if (progress >= 37.6 || progress - lastPaint > 0.45) {
          lastPaint = progress;
          emit('palette', progress, { speed: update.speed });
        }
      });
      const paletteResult = await runProcess({
        executable: ffmpegPath,
        args: [
          ...common, '-y',
          '-ss', String(start), '-t', String(clipSeconds), '-i', normalizedSource,
          '-vf', paletteFilter,
          '-frames:v', '1', '-update', '1', palettePath
        ],
        onStdout: parsePalette,
        onStderr: (chunk) => { passStderr = (passStderr + chunk.toString('utf8')).slice(-16000); },
        processState
      });
      if (cancelled) throw new ConversionError('CANCELLED', '已取消生成。');
      if (paletteResult.spawnError) {
        if (paletteResult.spawnError.code === 'ENOENT') throw new ConversionError('FFMPEG_MISSING', '转换引擎缺失，请重新安装帧刻。');
        throw new ConversionError('FFMPEG_FAILED', '转换引擎没能启动，请重试。', String(paletteResult.spawnError));
      }
      if (paletteResult.code !== 0 || !fs.existsSync(palettePath)) {
        const mapped = friendlyFfmpegError(passStderr);
        if (mapped.code === 'FILE_NOT_FOUND') throw new ConversionError('FFMPEG_MISSING', '转换引擎组件不完整，请重新安装帧刻。', mapped.detail);
        throw mapped;
      }
      emit('palette', 40);

      // Pass 2 — map every frame onto that palette and weave the looping GIF.
      passStderr = '';
      let lastRender = 40;
      const parseRender = makeProgressParser((update) => {
        const ratio = outputSeconds > 0 ? update.outTime / outputSeconds : 0;
        const progress = Math.min(97, 42 + Math.max(0, Math.min(1, ratio)) * 55);
        if (progress - lastRender > 0.5 || update.end) {
          lastRender = progress;
          emit('render', progress, { speed: update.speed, frame: update.frame });
        }
      });
      const renderResult = await runProcess({
        executable: ffmpegPath,
        args: [
          ...common, '-y',
          '-ss', String(start), '-t', String(clipSeconds), '-i', normalizedSource,
          '-i', palettePath,
          '-lavfi', renderFilter,
          '-an', '-sn', '-dn', '-loop', '0', '-f', 'gif', tempOutput
        ],
        onStdout: parseRender,
        onStderr: (chunk) => { passStderr = (passStderr + chunk.toString('utf8')).slice(-16000); },
        processState
      });
      if (cancelled) throw new ConversionError('CANCELLED', '已取消生成。');
      if (renderResult.spawnError) {
        if (renderResult.spawnError.code === 'ENOENT') throw new ConversionError('FFMPEG_MISSING', '转换引擎缺失，请重新安装帧刻。');
        throw new ConversionError('FFMPEG_FAILED', '转换引擎没能启动，请重试。', String(renderResult.spawnError));
      }
      if (renderResult.code !== 0) throw friendlyFfmpegError(passStderr);
      emit('finishing', 98);
      let outputStat;
      try {
        outputStat = await fsp.stat(tempOutput);
      } catch {
        throw new ConversionError('FFMPEG_FAILED', '生成结果为空，请重试。', passStderr);
      }
      if (!outputStat.isFile() || outputStat.size < 32) {
        throw new ConversionError('FFMPEG_FAILED', '生成结果为空，请重试。', passStderr);
      }
      try {
        await fsp.rename(tempOutput, outputPath);
      } catch (error) {
        if (error && (error.code === 'EEXIST' || error.code === 'EPERM' || error.code === 'EACCES')) {
          try {
            await fsp.copyFile(tempOutput, outputPath);
            await fsp.rm(tempOutput, { force: true });
          } catch (copyError) {
            throw new ConversionError('OUTPUT_DENIED', '无法写入 GIF，它可能正被其他程序占用。', String(copyError));
          }
        } else {
          throw new ConversionError('OUTPUT_UNAVAILABLE', 'GIF 已生成，但保存到目标文件夹时失败。', String(error));
        }
      }
      tempOutput = null;
      let finalProbe = null;
      try {
        finalProbe = await probeVideo(outputPath, { ffprobePath });
      } catch { /* dimensions are nice-to-have; the GIF itself is already safe */ }
      const finalStats = await fsp.stat(outputPath);
      emit('done', 100, { size: finalStats.size });
      return {
        ok: true,
        outputPath,
        outputUrl: `${pathToFileURL(outputPath).href}?v=${Date.now()}`,
        fileName: path.basename(outputPath),
        outputDir: path.dirname(outputPath),
        size: finalStats.size,
        width: finalProbe ? finalProbe.width : null,
        height: finalProbe ? finalProbe.height : null,
        duration: outputSeconds,
        clipDuration: clipSeconds,
        slowdown: recipe.slowdown,
        interpolated: interpolateSlowMotion,
        sourceFps: probe.fps,
        fps: recipe.fps,
        colors: recipe.colors,
        source: probe,
        recipe
      };
    } catch (error) {
      if (cancelled) throw new ConversionError('CANCELLED', '已取消生成。');
      if (error instanceof ConversionError) throw error;
      throw new ConversionError('FFMPEG_FAILED', '转换时遇到意外问题，请重试。', String(error && error.stack ? error.stack : error));
    } finally {
      if (palettePath) {
        try { await fsp.rm(palettePath, { force: true }); } catch { /* best effort */ }
      }
      if (tempOutput) {
        try { await fsp.rm(tempOutput, { force: true }); } catch { /* best effort */ }
      }
    }
  })();

  return { promise, cancel };
}

async function makePoster(filePath, { ffmpegPath, duration = 0 }) {
  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) return null;
  const safeSeek = duration > 0.8 ? Math.min(1.2, duration * 0.12) : 0;
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(ffmpegPath, [
        '-hide_banner', '-nostdin', '-loglevel', 'error',
        '-ss', safeSeek.toFixed(3), '-i', filePath,
        '-frames:v', '1', '-an',
        '-vf', "scale=w='min(720,iw)':h=-2:flags=lanczos",
        '-f', 'image2pipe', '-vcodec', 'mjpeg', '-q:v', '5', 'pipe:1'
      ], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      resolve(null);
      return;
    }
    const chunks = [];
    let size = 0;
    const timer = setTimeout(() => { try { child.kill(); } catch { /* noop */ } }, 15000);
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size <= 3 * 1024 * 1024) chunks.push(chunk);
    });
    child.on('error', () => { clearTimeout(timer); resolve(null); });
    child.on('close', (code) => {
      clearTimeout(timer);
      const buffer = Buffer.concat(chunks);
      if (code !== 0 || buffer.length < 100) {
        resolve(null);
      } else {
        resolve(`data:image/jpeg;base64,${buffer.toString('base64')}`);
      }
    });
  });
}

module.exports = {
  VIDEO_EXTENSIONS,
  LIMITS,
  SLOWDOWN_LEVELS,
  ConversionError,
  normalizeRecipe,
  normalizeSlowdown,
  parseFrameRate,
  friendlyFfmpegError,
  probeVideo,
  chooseOutputPath,
  needsSlowMotionInterpolation,
  createGifFilter,
  makeProgressParser,
  startConversion,
  makePoster
};
