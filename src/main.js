'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');

const {
  VIDEO_EXTENSIONS,
  probeVideo,
  makePoster,
  startConversion,
  normalizeSlowdown
} = require('./backend/converter');
const { PRESETS, DEFAULT_SETTINGS, APP_NAME, APP_VERSION } = require('./backend/config');
const { FrameCutStore } = require('./backend/store');

app.setName('FrameCut');
app.setPath('userData', process.env.FRAMECUT_USER_DATA || path.join(app.getPath('appData'), 'FrameCut'));

let mainWindow = null;
let store = null;
const runningTasks = new Map();
let quitAfterCleanup = false;

function runtimePaths() {
  if (app.isPackaged) {
    return {
      ffmpegPath: path.join(process.resourcesPath, 'bin', 'ffmpeg.exe'),
      ffprobePath: path.join(process.resourcesPath, 'bin', 'ffprobe.exe')
    };
  }
  return {
    ffmpegPath: path.join(app.getAppPath(), 'vendor', 'ffmpeg', 'ffmpeg.exe'),
    ffprobePath: path.join(app.getAppPath(), 'vendor', 'ffmpeg', 'ffprobe.exe')
  };
}

function isVideoFile(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
    const ext = path.extname(filePath).slice(1).toLowerCase();
    return VIDEO_EXTENSIONS.includes(ext);
  } catch {
    return false;
  }
}

function extractLaunchFiles(argv) {
  return (argv || []).filter((arg) => typeof arg === 'string' && !arg.startsWith('-') && isVideoFile(arg));
}

function sanitizeSettings(settings = {}) {
  const int = (value, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : fallback;
  };
  return {
    width: Math.min(960, Math.max(160, int(settings.width, DEFAULT_SETTINGS.width))),
    fps: Math.min(30, Math.max(5, int(settings.fps, DEFAULT_SETTINGS.fps))),
    colors: Math.min(256, Math.max(32, int(settings.colors, DEFAULT_SETTINGS.colors))),
    slowdown: normalizeSlowdown(settings.slowdown),
    preset: typeof settings.preset === 'string' ? settings.preset : 'balanced',
    saveMode: settings.saveMode === 'folder' ? 'folder' : 'source',
    outputDir: typeof settings.outputDir === 'string' ? settings.outputDir.slice(0, 1000) : '',
    autoOpen: Boolean(settings.autoOpen)
  };
}

async function loadState() {
  const stored = await store.load();
  const settings = sanitizeSettings(stored.settings);
  const jobs = Array.isArray(stored.jobs) ? stored.jobs.slice(0, 60).filter((job) => job && typeof job === 'object') : [];
  const restored = [];
  for (const job of jobs) {
    if (!job.id || typeof job.sourcePath !== 'string' || !Number.isFinite(Number(job.duration))) continue;
    const next = { ...job };
    if (next.status === 'processing' || next.status === 'queued') {
      next.status = 'cancelled';
      next.interrupted = true;
      next.progress = 0;
      next.stage = '';
    }
    if (next.status === 'done' && next.outputPath) {
      try {
        const stat = await fsp.stat(next.outputPath);
        if (!stat.isFile()) throw new Error('missing');
        next.outputSize = stat.size;
        next.outputUrl = `${pathToFileURL(next.outputPath).href}?v=${Date.now()}-${next.revision || 0}`;
      } catch {
        next.status = 'error';
        next.error = { code: 'OUTPUT_MISSING', message: '之前生成的 GIF 已不在原位置，点击重试可重新生成。' };
        next.outputUrl = null;
      }
    }
    restored.push(next);
  }
  const selectedId = typeof stored.selectedId === 'string' && restored.some((job) => job.id === stored.selectedId)
    ? stored.selectedId
    : (restored[0] ? restored[0].id : null);
  return { version: 1, settings, jobs: restored, selectedId };
}

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'assets', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 920,
    minWidth: 1120,
    minHeight: 780,
    show: false,
    backgroundColor: '#F3EFE5',
    title: `${APP_NAME} · 视频转 GIF`,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#F3EFE5',
      symbolColor: '#201C17',
      height: 38
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
      devTools: true
    }
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) mainWindow.show();
  });
  mainWindow.on('closed', () => { mainWindow = null; });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  const initialFiles = extractLaunchFiles(process.argv.slice(app.isPackaged ? 1 : 2));
  if (initialFiles.length) {
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('app:open-files', initialFiles);
      }, 700);
    });
  }
}

function registerIpc() {
  ipcMain.handle('app:bootstrap', async () => ({
    appName: APP_NAME,
    version: APP_VERSION,
    presets: PRESETS,
    defaults: DEFAULT_SETTINGS,
    videoExtensions: VIDEO_EXTENSIONS,
    state: await loadState()
  }));

  ipcMain.handle('state:save', async (_event, state) => {
    try {
      if (!state || typeof state !== 'object') return { ok: false };
      const safe = {
        version: 1,
        settings: sanitizeSettings(state.settings),
        jobs: Array.isArray(state.jobs) ? state.jobs.slice(0, 60) : [],
        selectedId: typeof state.selectedId === 'string' ? state.selectedId : null
      };
      await store.save(safe);
      return { ok: true };
    } catch (error) {
      console.error('[state:save]', error);
      return { ok: false };
    }
  });

  ipcMain.handle('dialog:pickVideos', async () => {
    if (!mainWindow) return [];
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择要变成 GIF 的视频',
      buttonLabel: '添加视频',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: '视频文件', extensions: VIDEO_EXTENSIONS },
        { name: '所有文件', extensions: ['*'] }
      ]
    });
    return result.canceled ? [] : result.filePaths;
  });

  ipcMain.handle('dialog:chooseOutputDir', async (_event, currentDir) => {
    if (!mainWindow) return { canceled: true };
    const defaultPath = typeof currentDir === 'string' && currentDir && fs.existsSync(currentDir)
      ? currentDir
      : app.getPath('pictures');
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择 GIF 保存文件夹',
      buttonLabel: '保存到这里',
      defaultPath,
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || !result.filePaths[0]) return { canceled: true };
    try {
      await fsp.mkdir(result.filePaths[0], { recursive: true });
    } catch { /* startConversion reports a friendly error if it is truly unusable */ }
    return { canceled: false, path: result.filePaths[0] };
  });

  ipcMain.handle('files:import', async (_event, paths) => {
    const { ffmpegPath, ffprobePath } = runtimePaths();
    if (!Array.isArray(paths)) return [];
    const unique = [...new Set(paths.filter((item) => typeof item === 'string' && item.trim()))].slice(0, 80);
    const results = [];
    for (const rawPath of unique) {
      const resolved = path.resolve(rawPath);
      const fileName = path.basename(resolved);
      try {
        const stat = await fsp.stat(resolved);
        if (!stat.isFile()) {
          results.push({ ok: false, filePath: resolved, fileName, error: '请拖入视频文件，而不是文件夹。' });
          continue;
        }
        const ext = path.extname(resolved).slice(1).toLowerCase();
        if (!VIDEO_EXTENSIONS.includes(ext)) {
          results.push({ ok: false, filePath: resolved, fileName, error: '这不是支持的视频格式。' });
          continue;
        }
        const info = await probeVideo(resolved, { ffprobePath });
        const poster = await makePoster(resolved, { ffmpegPath, duration: info.duration });
        results.push({
          ok: true,
          filePath: resolved,
          fileName,
          ext,
          size: stat.size,
          probe: info,
          poster
        });
      } catch (error) {
        console.error('[files:import]', resolved, error);
        results.push({
          ok: false,
          filePath: resolved,
          fileName,
          error: error && error.message ? error.message : '无法读取这个视频文件。'
        });
      }
    }
    return results;
  });

  ipcMain.handle('job:convert', async (_event, payload) => {
    try {
      if (!payload || typeof payload !== 'object') {
        return { ok: false, code: 'INVALID_REQUEST', message: '无效的转换请求。' };
      }
      const jobId = String(payload.jobId || '');
      if (!jobId) return { ok: false, code: 'INVALID_REQUEST', message: '无效的任务编号。' };
      if (runningTasks.has(jobId)) return { ok: false, code: 'BUSY', message: '这个任务已经在生成中。' };
      const sourcePath = path.resolve(String(payload.sourcePath || ''));
      const settings = payload.settings && typeof payload.settings === 'object' ? payload.settings : {};
      const customDir = typeof settings.outputDir === 'string' ? settings.outputDir.trim() : '';
      const useFolder = settings.saveMode === 'folder' && customDir;
      const outputDir = useFolder ? path.resolve(customDir) : path.dirname(sourcePath);
      const { ffmpegPath, ffprobePath } = runtimePaths();
      const task = startConversion({
        sourcePath,
        outputDir,
        preferredOutputPath: typeof payload.preferredOutputPath === 'string' && payload.preferredOutputPath
          ? payload.preferredOutputPath
          : null,
        settings: {
          width: settings.width,
          fps: settings.fps,
          colors: settings.colors,
          slowdown: settings.slowdown,
          start: settings.start,
          end: settings.end
        },
        ffmpegPath,
        ffprobePath,
        jobId,
        onProgress: (update) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('job:progress', { jobId, ...update });
          }
        }
      });
      runningTasks.set(jobId, task);
      try {
        return await task.promise;
      } finally {
        runningTasks.delete(jobId);
      }
    } catch (error) {
      console.error('[job:convert]', error);
      return {
        ok: false,
        code: error.code || 'UNKNOWN',
        message: error.message || '转换失败，请重试。'
      };
    }
  });

  ipcMain.handle('job:cancel', async (_event, jobId) => {
    const task = runningTasks.get(String(jobId || ''));
    if (task) task.cancel();
    return { ok: true };
  });

  ipcMain.handle('shell:showInFolder', async (_event, targetPath) => {
    if (typeof targetPath !== 'string' || !targetPath) return { ok: false, message: '找不到这个文件。' };
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) return { ok: false, message: '文件已不在原位置，可能被移动或删除了。' };
    shell.showItemInFolder(resolved);
    return { ok: true };
  });

  ipcMain.handle('shell:openPath', async (_event, targetPath) => {
    if (typeof targetPath !== 'string' || !targetPath) return { ok: false, message: '找不到这个文件。' };
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) return { ok: false, message: '文件已不在原位置，可能被移动或删除了。' };
    const error = await shell.openPath(resolved);
    return error ? { ok: false, message: '系统里没有可以打开它的程序。' } : { ok: true };
  });

  ipcMain.handle('shell:openFolder', async (_event, targetPath) => {
    if (typeof targetPath !== 'string' || !targetPath) return { ok: false, message: '文件夹不存在。' };
    const resolved = path.resolve(targetPath);
    if (!fs.existsSync(resolved)) return { ok: false, message: '文件夹不存在，请重新选择。' };
    const error = await shell.openPath(resolved);
    return error ? { ok: false, message: '无法打开这个文件夹。' } : { ok: true };
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
      const files = extractLaunchFiles(argv.slice(1));
      if (files.length) mainWindow.webContents.send('app:open-files', files);
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    store = new FrameCutStore(app.getPath('userData'));
    registerIpc();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('before-quit', (event) => {
  if (runningTasks.size === 0 || quitAfterCleanup) return;
  event.preventDefault();
  quitAfterCleanup = true;
  const pending = [...runningTasks.values()];
  for (const task of pending) {
    try { task.cancel(); } catch { /* noop */ }
  }
  // Give FFmpeg a moment to exit and the converter to remove its partial files.
  const guard = setTimeout(() => app.quit(), 3500);
  Promise.allSettled(pending.map((task) => task.promise)).finally(() => {
    clearTimeout(guard);
    app.quit();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
