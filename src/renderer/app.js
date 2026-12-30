(() => {
  'use strict';

  const api = window.framecut;

  /* ─────────────────────────  Icons  ───────────────────────── */

  const ICONS = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 6.8"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.4h7a2 2 0 0 1 2 2v7.6a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7.5Z"/>',
    folderOpen: '<path d="M3.5 8V6.5a2 2 0 0 1 2-2h3.8l2 2.3h6.6a2 2 0 0 1 2 2V10"/><path d="M4.2 10.5h16.2a1.4 1.4 0 0 1 1.35 1.78l-1.55 5.63a2 2 0 0 1-1.93 1.47H5.2a1.7 1.7 0 0 1-1.7-1.7v-7.18Z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2.2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.8L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.8L20 16"/><path d="M20 20v-4h-4"/>',
    rotate: '<path d="M4 5v5h5"/><path d="M4.7 10A8 8 0 1 1 7 18.2"/>',
    sparkles: '<path d="m12 3 1.65 4.85L18.5 9.5l-4.85 1.65L12 16l-1.65-4.85L5.5 9.5l4.85-1.65L12 3Z"/><path d="m18.5 15 .75 2.25L21.5 18l-2.25.75L18.5 21l-.75-2.25L15.5 18l2.25-.75.75-2.25Z"/><path d="m5.2 15.5.55 1.55 1.55.55-1.55.55-.55 1.55-.55-1.55L3.1 17.6l1.55-.55.55-1.55Z"/>',
    wand: '<path d="m4 20 11.5-11.5"/><path d="m13 6 4 4"/><path d="m17.5 3.5.75 1.75L20 6l-1.75.75L17.5 8.5l-.75-1.75L15 6l1.75-.75L17.5 3.5Z"/><path d="m5.5 4 .6 1.4L7.5 6l-1.4.6L5.5 8l-.6-1.4L3.5 6l1.4-.6L5.5 4Z"/>',
    film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M7.5 5v14M16.5 5v14M3.5 9.2h4M3.5 14.8h4M16.5 9.2h4M16.5 14.8h4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    external: '<path d="M13.5 5H19v5.5"/><path d="m19 5-8 8"/><path d="M10 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-3"/>',
    alertTriangle: '<path d="M10.3 4.9 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.2"/><path d="M12 16.7h.01"/>',
    alertCircle: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V13"/><path d="M12 16.4h.01"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 7.7h.01"/>',
    pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>',
    bolt: '<path d="m13 2.8-8 10.5h6.2L10.8 21.2l8-10.6h-6.2L13 2.8Z"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 2-.7 2-1.6 0-.5-.2-.9-.4-1.3-.3-.4-.4-.8-.4-1.2 0-.9.7-1.6 1.6-1.6h1.8a3.9 3.9 0 0 0 3.9-3.9c0-4.1-3.8-7.4-8.5-7.4Z"/><circle cx="7.8" cy="11.5" r=".85" fill="currentColor" stroke="none"/><circle cx="10" cy="7.7" r=".85" fill="currentColor" stroke="none"/><circle cx="14.2" cy="7.4" r=".85" fill="currentColor" stroke="none"/><circle cx="17" cy="10.2" r=".85" fill="currentColor" stroke="none"/>',
    shield: '<path d="M12 3.3 19 6v5.3c0 4.1-2.7 7.3-7 9.4-4.3-2.1-7-5.3-7-9.4V6l7-2.7Z"/><path d="m8.9 11.8 2.1 2.1 4.1-4.2"/>',
    layers: '<path d="m12 4 8.2 4.3L12 12.6 3.8 8.3 12 4Z"/><path d="m4 12.2 8 4.3 8-4.3"/><path d="m4 16 8 4.3 8-4.3"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.5"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.9 7l.8 11.7a1.7 1.7 0 0 0 1.7 1.55h5.2a1.7 1.7 0 0 0 1.7-1.55L17.1 7"/><path d="M10.3 10.8v5.4M13.7 10.8v5.4"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.7" cy="9.5" r="1.5"/><path d="m4.5 17 4.7-4.8 3.4 3.2 2.5-2.4 4.4 4"/>',
    mouse: '<rect x="6.5" y="3.5" width="11" height="17" rx="5.5"/><path d="M12 3.5v6"/>',
    bulb: '<path d="M8.5 15.2c-1.4-1-2.3-2.6-2.3-4.4a5.8 5.8 0 0 1 11.6 0c0 1.8-.9 3.4-2.3 4.4-.7.5-1 1.1-1 1.8h-5c0-.7-.3-1.3-1-1.8Z"/><path d="M9.7 20h4.6"/>'
  };

  function icon(name, className = '') {
    const body = ICONS[name] || '';
    return `<svg${className ? ` class="${className}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ─────────────────────────  State  ───────────────────────── */

  const state = {
    booted: false,
    importing: false,
    presets: [],
    jobs: [],
    selectedId: null,
    modal: null,
    settings: {
      width: 480,
      fps: 12,
      colors: 256,
      slowdown: 1,
      preset: 'balanced',
      saveMode: 'source',
      outputDir: '',
      autoOpen: false
    }
  };

  let pumping = false;
  let autoOpenCandidate = null;
  let saveTimer = null;
  let dragDepth = 0;
  let toastSerial = 0;

  const $ = (id) => document.getElementById(id);
  const SLOWDOWN_LEVELS = [
    { value: 1, label: '1×', note: '原速', title: '原速播放，不改变时长' },
    { value: 1.5, label: '1.5×', note: '时长×1.5', title: '稍慢：GIF 时长为片段的 1.5 倍' },
    { value: 2, label: '2×', note: '时长×2', title: '慢放：GIF 时长为片段的 2 倍' },
    { value: 3, label: '3×', note: '时长×3', title: '很慢：GIF 时长为片段的 3 倍' },
    { value: 4, label: '4×', note: '时长×4', title: '超慢：GIF 时长为片段的 4 倍' }
  ];

  /* ─────────────────────────  Small helpers  ───────────────────────── */

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function clamp(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, Math.round(number)));
  }

  function normalizeSlowdown(value) {
    if (value === null || value === undefined || value === '' || typeof value === 'boolean') return 1;
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 1) return 1;
    let nearest = SLOWDOWN_LEVELS[0].value;
    for (const level of SLOWDOWN_LEVELS) {
      if (Math.abs(level.value - number) < Math.abs(nearest - number)) nearest = level.value;
    }
    return nearest;
  }

  function formatSlowdown(value) {
    return String(normalizeSlowdown(value));
  }

  function shouldInterpolateSlowMotion(job) {
    const slow = normalizeSlowdown(job.settings.slowdown);
    if (slow <= 1) return false;
    const sourceRate = Number(job.sourceFps);
    if (!Number.isFinite(sourceRate) || sourceRate <= 0) return true;
    return sourceRate + 0.05 < job.settings.fps * slow;
  }

  function basename(filePath) {
    const parts = String(filePath || '').split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] || String(filePath || '');
  }

  function pad2(number) {
    return String(number).padStart(2, '0');
  }

  function formatTime(seconds) {
    const safe = Number.isFinite(Number(seconds)) ? Math.max(0, Number(seconds)) : 0;
    const totalTenths = Math.round(safe * 10);
    const whole = Math.floor(totalTenths / 10);
    const tenth = totalTenths % 10;
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const secs = whole % 60;
    if (hours > 0) return `${pad2(hours)}:${pad2(minutes)}:${pad2(secs)}.${tenth}`;
    return `${pad2(minutes)}:${pad2(secs)}.${tenth}`;
  }

  function parseTime(text) {
    const raw = String(text || '').trim().replace(/：/g, ':').replace(/,/g, '.');
    if (!raw) return null;
    if (/^\d+(\.\d+)?$/.test(raw)) {
      const seconds = Number(raw);
      return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
    }
    const parts = raw.split(':');
    if (parts.length < 2 || parts.length > 3) return null;
    if (!parts.every((part) => /^\d+(\.\d+)?$/.test(part))) return null;
    if (parts.slice(0, -1).some((part) => !/^\d+$/.test(part))) return null;
    const last = Number(parts[parts.length - 1]);
    if (!Number.isFinite(last) || last < 0 || last >= 60) return null;
    if (parts.length === 2) {
      const minutes = Number(parts[0]);
      if (!Number.isFinite(minutes)) return null;
      return minutes * 60 + last;
    }
    const hours = Number(parts[0]);
    const minutes = Number(parts[1]);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes >= 60) return null;
    return hours * 3600 + minutes * 60 + last;
  }

  function formatBytes(bytes) {
    const number = Number(bytes);
    if (!Number.isFinite(number) || number <= 0) return '0 KB';
    if (number < 1024) return `${Math.round(number)} B`;
    const units = ['KB', 'MB', 'GB'];
    let value = number / 1024;
    let index = 0;
    while (value >= 1024 && index < units.length - 1) {
      value /= 1024;
      index += 1;
    }
    let digits = 2;
    if (value >= 100) digits = 0;
    else if (value >= 10) digits = 1;
    return `${parseFloat(value.toFixed(digits))} ${units[index]}`;
  }

  function formatPlainNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? String(Math.round(number)) : '';
  }

  function makeId() {
    return `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function validPoster(value) {
    return typeof value === 'string' && value.length < 3500000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);
  }

  function safeFileUrl(value) {
    return typeof value === 'string' && value.startsWith('file:///') ? value : null;
  }

  /* ─────────────────────────  State normalisation & persistence  ───────────────────────── */

  function matchPreset(recipe) {
    const found = state.presets.find((preset) => (
      preset.width === Number(recipe.width) &&
      preset.fps === Number(recipe.fps) &&
      preset.colors === Number(recipe.colors)
    ));
    return found ? found.id : null;
  }

  function normalizeRecipe(source, fallback = {}) {
    const width = clamp(source.width, 160, 960, fallback.width || 480);
    const fps = clamp(source.fps, 5, 30, fallback.fps || 12);
    const colors = clamp(source.colors, 32, 256, fallback.colors || 256);
    return {
      width: Math.min(960, Math.max(160, Math.round(width / 20) * 20)),
      fps,
      colors,
      slowdown: normalizeSlowdown(source.slowdown)
    };
  }

  function normalizeSettings(raw) {
    const base = normalizeRecipe(raw || {}, { width: 480, fps: 12, colors: 256 });
    const settings = {
      ...base,
      saveMode: raw && raw.saveMode === 'folder' ? 'folder' : 'source',
      outputDir: raw && typeof raw.outputDir === 'string' ? raw.outputDir : '',
      autoOpen: Boolean(raw && raw.autoOpen)
    };
    settings.preset = matchPreset(settings) || 'custom';
    return settings;
  }

  function normalizeParams(raw, duration) {
    const recipe = normalizeRecipe(raw || {}, { width: 480, fps: 12, colors: 256 });
    let start = Number(raw && raw.start);
    let end = Number(raw && raw.end);
    if (!Number.isFinite(start)) start = 0;
    if (!Number.isFinite(end)) end = duration;
    start = Math.min(duration, Math.max(0, start));
    end = Math.min(duration, Math.max(0, end));
    if (end - start < 0.05) {
      start = 0;
      end = duration;
    }
    const settings = {
      width: recipe.width,
      fps: recipe.fps,
      colors: recipe.colors,
      slowdown: recipe.slowdown,
      start: Math.round(start * 1000) / 1000,
      end: Math.round(end * 1000) / 1000
    };
    settings.preset = matchPreset(settings) || 'custom';
    return settings;
  }

  function normalizeJob(raw) {
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || typeof raw.sourcePath !== 'string') return null;
    const duration = Number(raw.duration);
    if (!Number.isFinite(duration) || duration <= 0) return null;
    const fileName = typeof raw.fileName === 'string' && raw.fileName ? raw.fileName : basename(raw.sourcePath);
    const settings = normalizeParams(raw.settings, duration);
    let status = ['queued', 'processing', 'done', 'error', 'cancelled'].includes(raw.status) ? raw.status : 'error';
    let error = raw.error && typeof raw.error === 'object' ? { code: String(raw.error.code || 'ERROR'), message: String(raw.error.message || '转换失败，请重试。') } : null;
    let outputPath = typeof raw.outputPath === 'string' ? raw.outputPath : null;
    let outputUrl = safeFileUrl(raw.outputUrl);
    if (status === 'queued' || status === 'processing') {
      status = 'cancelled';
      error = null;
    }
    if (status === 'done' && (!outputPath || !outputUrl)) {
      status = 'error';
      outputUrl = null;
      error = error || { code: 'OUTPUT_MISSING', message: '之前生成的 GIF 已不在原位置，点击重试可重新生成。' };
    }
    if (status === 'error' && !error) error = { code: 'ERROR', message: '转换失败，请重试。' };
    const job = {
      id: raw.id,
      sourcePath: raw.sourcePath,
      fileName,
      ext: typeof raw.ext === 'string' ? raw.ext : (fileName.split('.').pop() || 'video').toLowerCase(),
      size: Number(raw.size) || 0,
      duration,
      width: Number(raw.width) || 0,
      height: Number(raw.height) || 0,
      sourceFps: Number(raw.sourceFps) || 0,
      codec: typeof raw.codec === 'string' ? raw.codec : '',
      poster: validPoster(raw.poster) ? raw.poster : null,
      settings,
      renderedSettings: raw.renderedSettings && typeof raw.renderedSettings === 'object'
        ? normalizeParams(raw.renderedSettings, duration)
        : (status === 'done' ? { ...settings } : null),
      outputPath,
      outputUrl,
      outputSize: Number(raw.outputSize) || 0,
      outputWidth: Number(raw.outputWidth) || 0,
      outputHeight: Number(raw.outputHeight) || 0,
      interpolated: Boolean(raw.interpolated),
      outputDir: typeof raw.outputDir === 'string' ? raw.outputDir : null,
      status,
      progress: Number(raw.progress) || 0,
      stage: typeof raw.stage === 'string' ? raw.stage : '',
      error,
      interrupted: Boolean(raw.interrupted),
      revision: Number(raw.revision) || 0,
      addedAt: Number(raw.addedAt) || Date.now(),
      completedAt: Number(raw.completedAt) || 0,
      dirty: false,
      activeSettings: null,
      cancelling: false
    };
    job.dirty = isJobDirty(job);
    return job;
  }

  function serializeJob(job) {
    return {
      id: job.id,
      sourcePath: job.sourcePath,
      fileName: job.fileName,
      ext: job.ext,
      size: job.size,
      duration: job.duration,
      width: job.width,
      height: job.height,
      sourceFps: job.sourceFps,
      codec: job.codec,
      poster: job.poster,
      settings: job.settings,
      renderedSettings: job.renderedSettings,
      outputPath: job.outputPath,
      outputUrl: job.outputUrl,
      outputSize: job.outputSize,
      outputWidth: job.outputWidth,
      outputHeight: job.outputHeight,
      interpolated: Boolean(job.interpolated),
      outputDir: job.outputDir,
      status: job.status,
      progress: job.progress,
      stage: job.stage,
      error: job.error,
      interrupted: job.interrupted,
      revision: job.revision,
      addedAt: job.addedAt,
      completedAt: job.completedAt
    };
  }

  function snapshotState() {
    return {
      settings: { ...state.settings },
      jobs: state.jobs.map(serializeJob),
      selectedId: state.selectedId
    };
  }

  function scheduleSave(immediate = false) {
    if (!state.booted) return;
    if (saveTimer) clearTimeout(saveTimer);
    if (immediate) {
      saveTimer = null;
      api.saveState(snapshotState()).catch(() => {});
      return;
    }
    saveTimer = setTimeout(() => {
      saveTimer = null;
      api.saveState(snapshotState()).catch(() => {});
    }, 180);
  }

  /* ─────────────────────────  Toasts  ───────────────────────── */

  function showToast(message, type = 'info', title = '') {
    if (!message) return;
    const root = $('toasts');
    if (!root) return;
    const element = document.createElement('div');
    element.className = `toast is-${type}${title ? '' : ' no-title'}`;
    element.dataset.toast = String(++toastSerial);
    const iconName = type === 'success' ? 'check' : type === 'error' ? 'alertCircle' : 'info';
    element.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><div class="toast-text">${title ? `<strong>${esc(title)}</strong>` : ''}<span>${esc(message)}</span></div>`;
    root.appendChild(element);
    while (root.children.length > 3) root.firstElementChild.remove();
    const lifetime = type === 'error' ? 5600 : type === 'success' ? 3200 : 3800;
    setTimeout(() => {
      element.classList.add('is-leaving');
      setTimeout(() => element.remove(), 240);
    }, lifetime);
  }

  /* ─────────────────────────  Render: top bar  ───────────────────────── */

  function currentJob() {
    return state.jobs.find((job) => job.id === state.selectedId) || null;
  }

  function renderTopbar() {
    const target = $('topbarActions');
    const hasCustom = state.settings.saveMode === 'folder' && Boolean(state.settings.outputDir);
    const saveLabel = hasCustom ? basename(state.settings.outputDir) || '指定文件夹' : (state.settings.saveMode === 'folder' ? '选择文件夹' : '视频旁边');
    const saveTitle = hasCustom ? `保存到：${state.settings.outputDir}` : '默认保存在每个视频旁边的同一文件夹';
    target.innerHTML = `
      <button class="btn-add" type="button" data-action="add-videos" title="选择视频（Ctrl+O）" ${state.importing ? 'disabled' : ''}>
        ${state.importing ? '<span class="working-spinner"></span>' : icon('plus')}
        <span>${state.importing ? '正在读取…' : '添加视频'}</span>
        ${state.importing ? '' : '<kbd>Ctrl O</kbd>'}
      </button>
      <button class="save-chip" type="button" data-action="open-prefs" title="${esc(saveTitle)}">
        <span class="save-icon">${icon('folder')}</span>
        <span class="save-text"><small>保存到</small><strong>${esc(saveLabel)}</strong></span>
        ${icon('chevronDown', 'save-chevron')}
      </button>`;
  }

  /* ─────────────────────────  Render: recipe sidebar  ───────────────────────── */

  function generateButtonConfig(job) {
    if (!job) {
      return { cls: 'is-muted', icon: 'sparkles', label: '添加视频后自动生成', disabled: true };
    }
    if (job.status === 'processing') {
      return { cls: 'is-muted', spinner: true, label: job.cancelling ? '正在取消…' : '正在生成 GIF…', disabled: true };
    }
    if (job.status === 'queued') {
      return { cls: 'is-muted', icon: 'clock', label: '排队等待中…', disabled: true };
    }
    if (job.status === 'done') {
      return job.dirty
        ? { cls: 'is-accent', icon: 'sparkles', label: '应用新配方并重新生成' }
        : { cls: 'is-ink', icon: 'refresh', label: '重新生成' };
    }
    if (job.status === 'error') {
      return { cls: 'is-accent', icon: 'refresh', label: '重试生成' };
    }
    if (job.status === 'cancelled') {
      return { cls: 'is-ink', icon: 'rotate', label: '重新开始生成' };
    }
    return { cls: 'is-muted', icon: 'refresh', label: '重新生成', disabled: true };
  }

  function generateButtonMarkup(job) {
    const config = generateButtonConfig(job);
    const leading = config.spinner ? '<span class="working-spinner"></span>' : icon(config.icon || 'sparkles');
    return `<button class="btn-generate ${config.cls}" type="button" data-action="regenerate" ${config.disabled ? 'disabled' : ''}>${leading}<span>${esc(config.label)}</span></button>`;
  }

  function renderSidebar() {
    const sidebar = $('sidebar');
    if (!sidebar) return;
    const job = currentJob();
    const recipe = job ? job.settings : state.settings;
    const rangeDisabled = job && job.status === 'processing';
    const clipDisabled = !job || job.status === 'processing';
    const presetId = matchPreset(recipe);
    const clipLength = job ? job.settings.end - job.settings.start : 0;
    const isFullClip = job ? (job.settings.start <= 0.0005 && job.settings.end >= job.duration - 0.0005) : true;
    const startText = job ? formatTime(job.settings.start) : '00:00.0';
    const endText = job ? formatTime(job.settings.end) : '00:00.0';
    const selectedSlow = normalizeSlowdown(recipe.slowdown);
    const slowLabel = selectedSlow > 1 ? `慢放 ${formatSlowdown(selectedSlow)}× · 保持流畅` : '原速播放';
    const gifDuration = job ? clipLength * selectedSlow : 0;
    let slowHint;
    if (!job) {
      slowHint = selectedSlow > 1
        ? `导入后，GIF 时长会是所选片段的 ${formatSlowdown(selectedSlow)} 倍。`
        : '保持原片速度，导入后自动生成。';
    } else {
      slowHint = selectedSlow > 1
        ? `GIF 时长为 ${formatTime(gifDuration)}，是所选片段的 ${formatSlowdown(selectedSlow)} 倍。`
        : `GIF 时长为 ${formatTime(gifDuration)}，与原片段等长。`;
    }
    const widthFill = ((recipe.width - 160) / (960 - 160)) * 100;
    const fpsFill = ((recipe.fps - 5) / (30 - 5)) * 100;
    const colorsFill = ((recipe.colors - 32) / (256 - 32)) * 100;
    const presets = state.presets.map((preset) => `
      <button class="preset${presetId === preset.id ? ' is-active' : ''}" type="button" data-action="select-preset" data-preset="${esc(preset.id)}" title="${esc(`${preset.name} · ${preset.note}`)}" ${rangeDisabled ? 'disabled' : ''}>
        <span class="preset-name">${esc(preset.name)}</span>
        <span class="preset-spec">${preset.width}px · ${preset.fps}fps</span>
      </button>`).join('');
    const slowGears = SLOWDOWN_LEVELS.map((level) => {
      const active = selectedSlow === level.value;
      return `
        <button class="slow-gear${active ? ' is-active' : ''}" type="button" data-action="select-slowdown" data-slowdown="${level.value}" aria-pressed="${active ? 'true' : 'false'}" title="${esc(level.title)}" ${rangeDisabled ? 'disabled' : ''}>
          <span class="slow-factor">${esc(level.label)}</span>
          <span class="slow-note">${esc(level.note)}</span>
        </button>`;
    }).join('');

    let clipSide = '<span class="clip-side">导入后可用</span>';
    if (job) {
      clipSide = isFullClip
        ? `<span class="clip-side">原片 ${formatTime(job.duration)}</span>`
        : `<button class="clip-reset" type="button" data-action="reset-trim" ${clipDisabled ? 'disabled' : ''}>用完整片</button>`;
    }
    let hint = '<span>GIF 只保留画面，不保留原声。</span>';
    if (!job) hint = '<span>导入视频后，可在这里截取想要的那几秒。</span>';
    else if (clipLength > 30) hint = `${icon('alertTriangle')}<span>片段较长，建议截到 30 秒以内，GIF 会更轻巧。</span>`;
    const hintClass = job && clipLength > 30 ? 'clip-hint is-warn' : 'clip-hint';

    sidebar.innerHTML = `
      <div class="recipe-card">
        <div class="recipe-head">
          <div>
            <div class="eyebrow"><span class="eyebrow-mark"></span>RECIPE · 生成配方</div>
            <h2>给 GIF 选个配方</h2>
          </div>
          <div class="recipe-stamp" aria-hidden="true">${icon('wand')}</div>
        </div>
        <p class="recipe-sub">选好后，导入视频就会自动生成。</p>

        <div class="preset-grid" role="group" aria-label="快捷配方">${presets}</div>

        <div class="controls">
          <div class="range-control">
            <div class="control-head">
              <label class="control-label" for="rangeWidth">画面宽度</label>
              <output class="control-value" for="rangeWidth"><span data-readout="width">${formatPlainNumber(recipe.width)}</span><em>px</em></output>
            </div>
            <input class="range" id="rangeWidth" type="range" data-setting="width" min="160" max="960" step="20" value="${recipe.width}" style="--fill:${widthFill}%" aria-label="画面宽度" ${rangeDisabled ? 'disabled' : ''}>
          </div>
          <div class="range-control">
            <div class="control-head">
              <label class="control-label" for="rangeFps">流畅度</label>
              <output class="control-value" for="rangeFps"><span data-readout="fps">${formatPlainNumber(recipe.fps)}</span><em>帧/秒</em></output>
            </div>
            <input class="range" id="rangeFps" type="range" data-setting="fps" min="5" max="30" step="1" value="${recipe.fps}" style="--fill:${fpsFill}%" aria-label="每秒帧数" ${rangeDisabled ? 'disabled' : ''}>
          </div>
          <div class="range-control">
            <div class="control-head">
              <label class="control-label" for="rangeColors">颜色数量</label>
              <output class="control-value" for="rangeColors"><span data-readout="colors">${formatPlainNumber(recipe.colors)}</span><em>色</em></output>
            </div>
            <input class="range" id="rangeColors" type="range" data-setting="colors" min="32" max="256" step="32" value="${recipe.colors}" style="--fill:${colorsFill}%" aria-label="调色板颜色数量" ${rangeDisabled ? 'disabled' : ''}>
          </div>
        </div>

        <div class="slow-block">
          <div class="slow-head">
            <div class="slow-title">${icon('clock')}<span>慢放倍率</span></div>
            <span class="slow-badge${selectedSlow > 1 ? ' is-slow' : ''}" data-slow-badge title="${selectedSlow > 1 ? '慢放时保持所选输出流畅度；源帧率不足时自动使用运动补偿补帧' : '原速播放，不改变时长'}">${esc(slowLabel)}</span>
          </div>
          <div class="slow-gears" role="group" aria-label="慢放档位">${slowGears}</div>
          <p class="slow-hint" data-slow-hint>${esc(slowHint)}</p>
        </div>

        <div class="clip-block">
          <div class="clip-head">
            <div class="clip-title">${icon('film')}<span>截取片段</span></div>
            ${clipSide}
          </div>
          <div class="clip-fields">
            <label class="time-field" data-time="start">
              <span class="time-label">开始</span>
              <input class="time-input" type="text" data-time="start" value="${esc(startText)}" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="12" aria-label="片段开始时间" ${clipDisabled ? 'disabled' : ''}>
            </label>
            <span class="time-sep" aria-hidden="true">${icon('arrowRight')}</span>
            <label class="time-field" data-time="end">
              <span class="time-label">结束</span>
              <input class="time-input" type="text" data-time="end" value="${esc(endText)}" inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="12" aria-label="片段结束时间" ${clipDisabled ? 'disabled' : ''}>
            </label>
          </div>
          <div class="${hintClass}" data-clip-hint>${hint}</div>
        </div>

        <div class="recipe-spacer"></div>

        ${generateButtonMarkup(job)}
        <p class="privacy-note">${icon('lock')}<span>本地处理 · 视频不会上传</span></p>
      </div>`;
  }

  function syncRecipeReadouts() {
    const sidebar = $('sidebar');
    if (!sidebar) return;
    const job = currentJob();
    const recipe = job ? job.settings : state.settings;
    sidebar.querySelectorAll('.range').forEach((input) => {
      const key = input.dataset.setting;
      const value = Number(recipe[key]);
      if (Number(input.value) !== value) input.value = String(value);
      const min = Number(input.min);
      const max = Number(input.max);
      const fill = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
      input.style.setProperty('--fill', `${fill}%`);
      const readout = sidebar.querySelector(`[data-readout="${key}"]`);
      if (readout) readout.textContent = formatPlainNumber(value);
    });
    const matched = matchPreset(recipe);
    sidebar.querySelectorAll('.preset').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.preset === matched);
    });
    const oldButton = sidebar.querySelector('[data-action="regenerate"]');
    if (oldButton) {
      const wrapper = document.createElement('div');
      wrapper.innerHTML = generateButtonMarkup(job);
      oldButton.replaceWith(wrapper.firstElementChild);
    }
  }

  /* ─────────────────────────  Render: stage / hero  ───────────────────────── */

  function heroArtMarkup() {
    return `
      <div class="hero-art" aria-hidden="true">
        <div class="art-orbit art-orbit-a"></div>
        <div class="art-orbit art-orbit-b"></div>
        <div class="art-card art-back">
          <span class="art-back-mini">MOTION STUDY</span>
          <span class="art-back-dot"></span>
          <svg class="art-burst" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round">
            <path d="M50 10v80"/>
            <path d="M50 10v80" transform="rotate(45 50 50)"/>
            <path d="M50 10v80" transform="rotate(90 50 50)"/>
            <path d="M50 10v80" transform="rotate(135 50 50)"/>
          </svg>
        </div>
        <div class="art-card art-mid">
          <span class="art-mid-label">COLOR / 02</span>
          <svg class="art-mid-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M12 4v16M4 12h16"/></svg>
        </div>
        <div class="art-main">
          <div class="art-main-top">
            <span class="art-rec">REC</span>
            <span>01 / ∞</span>
            <span>GIF</span>
          </div>
          <div class="art-screen">
            <div class="scene-ball"></div>
            <div class="scene-ring"></div>
            <svg class="scene-star" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round">
              <path d="M50 12v76"/>
              <path d="M50 12v76" transform="rotate(45 50 50)"/>
              <path d="M50 12v76" transform="rotate(90 50 50)"/>
              <path d="M50 12v76" transform="rotate(135 50 50)"/>
            </svg>
            <div class="scene-dots"><i></i><i></i><i></i></div>
          </div>
          <div class="art-main-bottom">
            <span class="art-file">loop.gif</span>
            <span class="art-mini-track"><i></i></span>
            <span>LOOP ∞</span>
          </div>
        </div>
        <div class="art-badge art-badge-top">
          <span class="badge-glyph">${icon('palette')}</span>
          <span>自动调配色彩</span>
        </div>
        <div class="art-badge art-badge-bottom">
          ${icon('bolt')}
          <span>松手即生成</span>
        </div>
      </div>`;
  }

  function heroMarkup() {
    return `
      <article class="preview-card is-empty">
        <div class="hero">
          <div class="hero-copy">
            <div class="hero-eyebrow">
              <span class="pill-icon">${icon('sparkles')}</span>
              <span>视频 → GIF · 导入即自动转换</span>
            </div>
            <h2 class="hero-title">
              <span class="line">把视频丢进来，</span>
              <span class="line">剩下的交给<span class="accent">帧刻</span>。</span>
            </h2>
            <p class="hero-lead">拖入或选择视频，松手后自动生成 GIF。<br>不用上传、不用调色，好动的瞬间留在这里。</p>
            <div class="hero-cta-row">
              <button class="btn-choose" type="button" data-action="add-videos" ${state.importing ? 'disabled' : ''}>
                <span class="cta-icon">${state.importing ? '<span class="working-spinner" style="border-color:rgba(255,250,242,.3);border-top-color:#fffaf2"></span>' : icon('plus')}</span>
                <span>${state.importing ? '正在读取视频…' : '选择视频'}</span>
              </button>
              <div class="hero-cta-hint">
                <span><kbd>Ctrl O</kbd>快速选择文件</span>
                <span>或直接把视频拖到这个窗口</span>
              </div>
            </div>
            <div class="hero-features">
              <span class="feature"><span class="feature-icon is-teal">${icon('check')}</span>完全本地处理</span>
              <span class="feature"><span class="feature-icon is-butter">${icon('check')}</span>多个视频自动排队</span>
              <span class="feature"><span class="feature-icon is-tomato">${icon('check')}</span>自动调配专属色彩</span>
            </div>
          </div>
          ${heroArtMarkup()}
        </div>
      </article>`;
  }

  function posterBackdrop(job, className) {
    if (!job.poster) return '';
    return `<div class="${className}" style="background-image:url('${job.poster}')"></div>`;
  }

  function progressCopy(job) {
    if (job.stage === 'palette') {
      return { title: '正在调配专属色板', desc: `从每一帧挑选 ${job.settings.colors} 种颜色，让色彩过渡更顺滑。` };
    }
    if (job.stage === 'render') {
      const slow = normalizeSlowdown(job.settings.slowdown);
      if (slow > 1) {
        const interpolate = shouldInterpolateSlowMotion(job);
        return {
          title: '正在编织动画帧',
          desc: interpolate
            ? `先放慢到 ${formatSlowdown(slow)} 倍时长，再智能补帧，保持 ${job.settings.fps} 帧/秒的流畅度。`
            : `先放慢到 ${formatSlowdown(slow)} 倍时长，再以 ${job.settings.fps} 帧/秒逐帧绘制，保持原有流畅度。`
        };
      }
      return {
        title: '正在编织动画帧',
        desc: `以 ${job.settings.fps} 帧/秒逐帧绘制，循环的动感正在成形。`
      };
    }
    return { title: '正在装订最后几帧', desc: '收好边角，马上就能预览它动起来。' };
  }

  function sourceMeta(job) {
    const parts = [];
    if (job.width && job.height) parts.push(`${job.width}×${job.height}`);
    if (job.size) parts.push(formatBytes(job.size));
    parts.push(formatTime(job.duration));
    return parts.join(' · ');
  }

  function previewMeta(job) {
    const slow = normalizeSlowdown(job.settings.slowdown);
    const gifDuration = (job.settings.end - job.settings.start) * slow;
    const slowMeta = slow > 1 ? ` · 慢放 ${formatSlowdown(slow)}×` : '';
    if (job.status === 'done') {
      const dimensions = job.outputWidth && job.outputHeight
        ? `${job.outputWidth} × ${job.outputHeight} px`
        : 'GIF 动图';
      return `${dimensions} · ${job.settings.fps} 帧/秒 · ${job.settings.colors} 色${slowMeta} · ${formatTime(gifDuration)}`;
    }
    if (job.status === 'error') return '生成未完成 · 原视频不受影响';
    if (job.status === 'cancelled') return job.interrupted ? '上次生成被中断 · 可以重新开始' : '生成已取消 · 原视频不受影响';
    if (job.status === 'queued') return '等待前面的任务完成，自动开始';
    return `输出 ≤ ${job.settings.width}px · ${job.settings.fps} 帧/秒 · ${job.settings.colors} 色${slowMeta} · ${formatTime(gifDuration)}`;
  }

  function headerMarkup(job) {
    const status = job.status;
    let mark = 'sparkles';
    let chip = '';
    let actions = '';
    if (status === 'processing') {
      mark = 'film';
      chip = '<span class="status-chip is-working">生成中</span>';
      actions = job.cancelling
        ? '<span class="status-chip is-muted">正在取消…</span>'
        : `<button class="stage-btn is-danger" type="button" data-action="cancel-job">${icon('x')}<span>取消生成</span></button>`;
    } else if (status === 'done') {
      mark = 'sparkles';
      chip = `<span class="status-chip is-done">已生成 · ${formatBytes(job.outputSize)}</span>`;
      actions = `
        <button class="stage-btn" type="button" data-action="open-gif" title="用系统默认程序打开 GIF">${icon('external')}<span>打开 GIF</span></button>
        <button class="stage-btn" type="button" data-action="open-output-folder" title="在资源管理器中显示 GIF">${icon('folderOpen')}<span>打开文件夹</span></button>`;
    } else if (status === 'queued') {
      mark = 'clock';
      chip = '<span class="status-chip is-muted">排队中</span>';
      actions = `<button class="stage-btn" type="button" data-action="cancel-job">${icon('x')}<span>取消排队</span></button>`;
    } else if (status === 'error') {
      mark = 'alertTriangle';
      chip = '<span class="status-chip is-error">需要重试</span>';
    } else {
      mark = 'pause';
      chip = '<span class="status-chip is-muted">已取消</span>';
    }
    return `
      <header class="preview-header">
        <span class="stage-mark">${icon(mark)}</span>
        <div class="preview-heading">
          <div class="preview-file" title="${esc(job.sourcePath)}">${esc(job.fileName)}</div>
          <div class="preview-meta">${esc(previewMeta(job))}</div>
        </div>
        <div class="preview-actions">${chip}${actions}</div>
      </header>`;
  }

  function processingMarkup(job) {
    const copy = progressCopy(job);
    return `
      <div class="preview-body">
        <div class="progress-scene" data-stage="${esc(job.stage || 'palette')}">
          ${posterBackdrop(job, 'progress-backdrop')}
          <div class="progress-veil"></div>
          <div class="progress-content">
            <div class="progress-ring">
              <svg viewBox="0 0 132 132" aria-hidden="true">
                <circle class="progress-ring-track" cx="66" cy="66" r="54"></circle>
                <circle class="progress-ring-value" data-progress-ring cx="66" cy="66" r="54" style="stroke-dashoffset:${339.292 * (1 - job.progress / 100)}"></circle>
              </svg>
              <div class="progress-number"><span data-progress-number>${Math.round(job.progress)}</span><small>%</small></div>
            </div>
            <h3 class="progress-title" data-progress-title>${esc(copy.title)}</h3>
            <p class="progress-desc" data-progress-desc>${esc(copy.desc)}</p>
            <div class="progress-foot">FFmpeg · 本地实时渲染</div>
          </div>
        </div>
      </div>`;
  }

  function messageStateMarkup(job) {
    if (job.status === 'queued') {
      const ahead = state.jobs.filter((item) => item.status === 'processing' || item.status === 'queued').indexOf(job);
      const desc = ahead <= 0 ? '马上就轮到它了，正在准备转换引擎。' : `前面还有 ${ahead} 个视频，完成后会自动开始。`;
      return `
        <div class="preview-body">
          <div class="state-scene">
            ${posterBackdrop(job, 'state-backdrop')}
            <div class="state-veil"></div>
            <div class="state-content">
              <div class="state-icon is-wait">${icon('clock')}</div>
              <h3 class="state-title">排队中，马上开拍</h3>
              <p class="state-desc">${esc(desc)}</p>
            </div>
          </div>
        </div>`;
    }
    if (job.status === 'error') {
      const hasOldOutput = Boolean(job.outputPath && job.renderedSettings && !(job.error && job.error.code === 'OUTPUT_MISSING'));
      return `
        <div class="preview-body">
          <div class="state-scene">
            ${posterBackdrop(job, 'state-backdrop')}
            <div class="state-veil"></div>
            <div class="state-content">
              <div class="state-icon is-error">${icon('alertTriangle')}</div>
              <h3 class="state-title">这次没能转出来</h3>
              <p class="state-desc">${esc(job.error && job.error.message ? job.error.message : '转换失败，请重试或换一个视频。')}</p>
              <div class="state-actions">
                <button class="btn-state" type="button" data-action="regenerate">${icon('refresh')}<span>重试生成</span></button>
                ${hasOldOutput ? `<button class="btn-state is-quiet" type="button" data-action="open-output-folder">${icon('folderOpen')}<span>查看之前的 GIF</span></button>` : ''}
              </div>
            </div>
          </div>
        </div>`;
    }
    if (job.status === 'cancelled') {
      const title = job.interrupted ? '上次生成被中断了' : '生成已取消';
      const desc = job.interrupted
        ? '刚才的生成没有完成，视频还在队列里，随时可以重新开始。'
        : '没关系，配方还在。重新开始，或者换个设置再生成一次。';
      return `
        <div class="preview-body">
          <div class="state-scene">
            ${posterBackdrop(job, 'state-backdrop')}
            <div class="state-veil"></div>
            <div class="state-content">
              <div class="state-icon is-cancelled">${icon('pause')}</div>
              <h3 class="state-title">${esc(title)}</h3>
              <p class="state-desc">${esc(desc)}</p>
              <div class="state-actions">
                <button class="btn-state" type="button" data-action="regenerate">${icon('rotate')}<span>重新开始生成</span></button>
              </div>
            </div>
          </div>
        </div>`;
    }
    return '';
  }

  function renderStage() {
    const stage = $('stage');
    if (!stage) return;
    if (!state.jobs.length) {
      stage.innerHTML = heroMarkup();
      return;
    }
    const job = currentJob() || state.jobs[0];
    let body = '';
    if (job.status === 'done') {
      body = `<div class="preview-body"><figure class="gif-figure"><img class="result-gif" src="${esc(job.outputUrl)}" alt="${esc(`${job.fileName} 生成的 GIF 动图`)}" draggable="false"></figure></div>`;
    } else if (job.status === 'processing') {
      body = processingMarkup(job);
    } else {
      body = messageStateMarkup(job);
    }
    stage.innerHTML = `<article class="preview-card is-active" data-status="${esc(job.status)}">${headerMarkup(job)}${body}</article>`;
    const resultImage = stage.querySelector('.result-gif');
    if (resultImage && job.status === 'done') {
      resultImage.addEventListener('error', () => {
        if (!state.jobs.includes(job) || job.status !== 'done') return;
        job.previewFailed = true;
        job.status = 'error';
        job.error = { code: 'PREVIEW_FAILED', message: 'GIF 已经保存在本地，但应用没能载入预览。你仍然可以查看文件夹里的成品，或点击重试。' };
        renderStage();
        renderQueue();
      }, { once: true });
    }
  }

  /* ─────────────────────────  Render: film queue  ───────────────────────── */

  function queueStatus(job) {
    if (job.status === 'done') return { cls: 'is-done', label: `已完成 · ${formatBytes(job.outputSize)}` };
    if (job.status === 'processing') {
      const pct = Math.round(job.progress);
      if (job.cancelling) return { cls: 'is-processing', label: '正在取消…' };
      if (job.stage === 'palette') return { cls: 'is-processing', label: `调配色板 ${pct}%` };
      if (job.stage === 'render') return { cls: 'is-processing', label: `编织动画 ${pct}%` };
      return { cls: 'is-processing', label: `装订成片 ${pct}%` };
    }
    if (job.status === 'queued') return { cls: 'is-queued', label: '排队中' };
    if (job.status === 'error') return { cls: 'is-error', label: '生成失败 · 可重试' };
    return { cls: 'is-cancelled', label: job.interrupted ? '上次已中断 · 可重试' : '已取消' };
  }

  function renderQueue() {
    const queue = $('queue');
    if (!queue) return;
    if (!state.jobs.length) {
      queue.hidden = true;
      queue.innerHTML = '';
      return;
    }
    const oldScroll = queue.querySelector('.queue-scroll');
    const previousLeft = oldScroll ? oldScroll.scrollLeft : 0;
    queue.hidden = false;
    const cards = state.jobs.map((job) => {
      const selected = job.id === state.selectedId;
      const status = queueStatus(job);
      const flag = job.status === 'done' ? 'GIF' : String(job.ext || 'VID').toUpperCase().slice(0, 4);
      const thumb = job.poster
        ? `<img src="${esc(job.poster)}" alt="" draggable="false">`
        : `<span class="queue-thumb-fallback">${icon('film')}</span>`;
      return `
        <article class="queue-card${selected ? ' is-selected' : ''}" data-action="select-job" data-id="${esc(job.id)}" data-status="${esc(job.status)}" role="tab" aria-selected="${selected ? 'true' : 'false'}" tabindex="0" title="${esc(job.fileName)}">
          <div class="queue-thumb">${thumb}<span class="queue-flag${job.status === 'done' ? ' is-done' : ''}">${esc(flag)}</span></div>
          <div class="queue-info">
            <div class="queue-name">${esc(job.fileName)}</div>
            <div class="queue-sub">${esc(sourceMeta(job))}</div>
            <div class="queue-state ${status.cls}"><span class="queue-state-label">${esc(status.label)}</span></div>
            ${job.status === 'processing' ? `<div class="queue-progress"><i style="width:${Math.max(0, Math.min(100, job.progress))}%"></i></div>` : ''}
          </div>
          <button class="queue-remove" type="button" data-action="remove-job" data-id="${esc(job.id)}" aria-label="从列表移除 ${esc(job.fileName)}" title="从列表移除">${icon('x')}</button>
        </article>`;
    }).join('');
    queue.innerHTML = `
      <div class="queue-head">
        <div class="queue-title">
          <h2>转换队列</h2>
          <span class="queue-count">${state.jobs.length}</span>
          <span class="queue-hint">拖入视频可继续添加</span>
        </div>
        <div class="queue-tools">
          ${state.jobs.length > 3 ? `<span class="queue-wheel-tip">${icon('mouse')}滚轮横向浏览</span>` : ''}
          <button class="text-btn" type="button" data-action="clear-jobs" title="只清空列表，不删除已生成的 GIF">清空列表</button>
        </div>
      </div>
      <div class="queue-scroll" role="tablist" aria-label="已添加的视频">${cards}</div>`;
    const newScroll = queue.querySelector('.queue-scroll');
    if (newScroll) newScroll.scrollLeft = previousLeft;
  }

  function scrollSelectedIntoView(behavior = 'smooth') {
    const queue = $('queue');
    if (!queue || queue.hidden) return;
    const card = Array.from(queue.querySelectorAll('.queue-card')).find((item) => item.dataset.id === state.selectedId);
    if (card) {
      try { card.scrollIntoView({ behavior, block: 'nearest', inline: 'nearest' }); } catch { /* older engines */ }
    }
  }

  /* ─────────────────────────  Render: preferences modal  ───────────────────────── */

  function renderModal(focusPanel = false) {
    const root = $('modalRoot');
    if (!root) return;
    if (!state.modal) {
      root.innerHTML = '';
      return;
    }
    const saveMode = state.settings.saveMode;
    const outputDir = state.settings.outputDir;
    const folderSelected = saveMode === 'folder' && Boolean(outputDir);
    const iconFilm = '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M7.5 5v14M16.5 5v14M3.5 9.2h4M3.5 14.8h4M16.5 9.2h4M16.5 14.8h4"/>';
    root.innerHTML = `
      <div class="modal-backdrop">
        <section class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="prefsTitle" tabindex="-1">
          <div class="modal-head">
            <div class="eyebrow"><span class="eyebrow-mark"></span>OUTPUT &amp; PREFS</div>
            <h2 class="modal-title" id="prefsTitle">保存与偏好</h2>
            <p class="modal-lead">生成的 GIF 放在哪里，由你决定。所有转换都在本机完成。</p>
          </div>
          <button class="modal-close" type="button" data-action="close-prefs" aria-label="关闭偏好设置">${icon('x')}</button>

          <div class="pref-section">
            <div class="pref-label">保存位置</div>
            <div class="save-options" role="radiogroup" aria-label="GIF 保存位置">
              <button class="save-option${saveMode === 'source' ? ' is-selected' : ''}" type="button" role="radio" aria-checked="${saveMode === 'source' ? 'true' : 'false'}" data-action="save-mode" data-mode="source">
                <span class="radio-mark" aria-hidden="true"></span>
                <span class="option-icon">${icon('image')}</span>
                <span class="option-copy"><strong>视频旁边</strong><small>与源视频放在同一个文件夹，后缀改为 .gif</small></span>
                <span class="option-tag">推荐</span>
              </button>
              <button class="save-option${folderSelected ? ' is-selected' : ''}" type="button" role="radio" aria-checked="${folderSelected ? 'true' : 'false'}" data-action="save-mode" data-mode="folder">
                <span class="radio-mark" aria-hidden="true"></span>
                <span class="option-icon is-teal">${icon('folder')}</span>
                <span class="option-copy"><strong>指定文件夹</strong><small>把每一次生成的 GIF 都收进同一个地方</small></span>
              </button>
            </div>
            ${saveMode === 'folder' && outputDir ? `
              <div class="folder-path">
                <span class="folder-glyph">${icon('folderOpen')}</span>
                <span class="folder-value" title="${esc(outputDir)}">${esc(outputDir)}</span>
                <button class="btn-mini" type="button" data-action="open-custom-dir">${icon('external')}<span>打开</span></button>
                <button class="btn-mini" type="button" data-action="choose-dir">更换…</button>
              </div>` : ''}
          </div>

          <div class="pref-divider"></div>

          <div class="toggle-row">
            <div class="toggle-copy">
              <strong>生成后自动打开所在文件夹</strong>
              <small>批量生成时，会等这一批全部完成后再打开一次。</small>
            </div>
            <button class="switch" type="button" role="switch" aria-checked="${state.settings.autoOpen ? 'true' : 'false'}" aria-label="生成后自动打开所在文件夹" data-action="toggle-auto-open"></button>
          </div>

          <div class="modal-foot">
            <div class="local-note">${icon('shield')}<span>帧刻在本机调用 FFmpeg 完成转码，不上传视频和 GIF。重复生成同名文件时，会自动保留并编号。</span></div>
            <button class="btn-modal-done" type="button" data-action="close-prefs">完成</button>
          </div>
        </section>
      </div>`;
    if (focusPanel) {
      requestAnimationFrame(() => {
        const panel = root.querySelector('.modal-panel');
        if (panel) panel.focus({ preventScroll: true });
      });
    }
  }

  function openModal() {
    state.modal = 'prefs';
    renderModal(true);
  }

  function closeModal() {
    if (!state.modal) return;
    state.modal = null;
    renderModal();
    const trigger = document.querySelector('[data-action="open-prefs"]');
    if (trigger) trigger.focus({ preventScroll: true });
  }

  function renderAll() {
    renderTopbar();
    renderSidebar();
    renderStage();
    renderQueue();
    if (state.modal) renderModal();
  }

  /* ─────────────────────────  Editing the recipe  ───────────────────────── */

  function sameParams(a, b) {
    if (!a || !b) return true;
    return Number(a.width) === Number(b.width) &&
      Number(a.fps) === Number(b.fps) &&
      Number(a.colors) === Number(b.colors) &&
      normalizeSlowdown(a.slowdown) === normalizeSlowdown(b.slowdown) &&
      Math.abs(Number(a.start) - Number(b.start)) < 0.0006 &&
      Math.abs(Number(a.end) - Number(b.end)) < 0.0006;
  }

  function isJobDirty(job) {
    if (!job || !job.renderedSettings) return false;
    return !sameParams(job.settings, job.renderedSettings);
  }

  function applyRecipeToState(recipe) {
    state.settings.width = recipe.width;
    state.settings.fps = recipe.fps;
    state.settings.colors = recipe.colors;
    if (recipe.slowdown !== undefined) state.settings.slowdown = normalizeSlowdown(recipe.slowdown);
  }

  function handleRangeInput(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.classList.contains('range')) return;
    const job = currentJob();
    if (!state.booted || (job && job.status === 'processing')) return;
    const key = input.dataset.setting;
    if (!['width', 'fps', 'colors'].includes(key)) return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    if (job) {
      job.settings[key] = value;
      job.dirty = isJobDirty(job);
    }
    state.settings[key] = value;
    const matched = matchPreset(job ? job.settings : state.settings) || 'custom';
    state.settings.preset = matched;
    if (job) job.settings.preset = matched;
    syncRecipeReadouts();
    scheduleSave();
  }

  function applyPreset(presetId) {
    const preset = state.presets.find((item) => item.id === presetId);
    if (!preset) return;
    const job = currentJob();
    if (job && job.status === 'processing') return;
    if (job) {
      job.settings.width = preset.width;
      job.settings.fps = preset.fps;
      job.settings.colors = preset.colors;
      job.settings.preset = preset.id;
      job.dirty = isJobDirty(job);
    }
    applyRecipeToState(preset);
    state.settings.preset = preset.id;
    renderSidebar();
    scheduleSave();
  }

  function applySlowdown(value) {
    const slowdown = normalizeSlowdown(value);
    const job = currentJob();
    if (job && job.status === 'processing') return;
    if (job) {
      job.settings.slowdown = slowdown;
      job.dirty = isJobDirty(job);
    }
    state.settings.slowdown = slowdown;
    renderSidebar();
    scheduleSave();
  }

  function invalidTime(input, field, job, message) {
    const key = input.dataset.time;
    input.value = formatTime(job.settings[key]);
    field.classList.remove('is-invalid');
    void field.offsetWidth;
    field.classList.add('is-invalid');
    setTimeout(() => field.classList.remove('is-invalid'), 700);
    showToast(message, 'error');
  }

  function handleTimeChange(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.classList.contains('time-input')) return;
    const job = currentJob();
    if (!job || job.status === 'processing') return;
    const key = input.dataset.time;
    if (key !== 'start' && key !== 'end') return;
    const field = input.closest('.time-field');
    const parsed = parseTime(input.value);
    if (parsed === null) {
      invalidTime(input, field, job, '时间格式不对，试试 00:03.5，或者直接输入秒数。');
      return;
    }
    let start = Number(job.settings.start);
    let end = Number(job.settings.end);
    const duration = Number(job.duration);
    if (key === 'start') {
      if (parsed > duration - 0.049) {
        invalidTime(input, field, job, '开始时间需要早于结束时间，片段至少保留 0.05 秒。');
        return;
      }
      start = Math.max(0, parsed);
    } else {
      if (parsed > duration + 0.0005) {
        invalidTime(input, field, job, `结束时间不能超过原片时长 ${formatTime(duration)}。`);
        return;
      }
      end = Math.min(duration, Math.max(0, parsed));
    }
    if (end - start < 0.0495) {
      invalidTime(input, field, job, '开始时间需要早于结束时间，片段至少保留 0.05 秒。');
      return;
    }
    job.settings.start = Math.round(start * 1000) / 1000;
    job.settings.end = Math.round(end * 1000) / 1000;
    job.dirty = isJobDirty(job);
    renderSidebar();
    scheduleSave();
  }

  function resetTrim() {
    const job = currentJob();
    if (!job || job.status === 'processing') return;
    job.settings.start = 0;
    job.settings.end = job.duration;
    job.dirty = isJobDirty(job);
    renderSidebar();
    scheduleSave();
  }

  /* ─────────────────────────  Import & conversion queue  ───────────────────────── */

  function pruneHistory() {
    const limit = 60;
    let index = 0;
    while (state.jobs.length > limit && index < state.jobs.length) {
      const job = state.jobs[index];
      if (job.id !== state.selectedId && job.status !== 'processing' && job.status !== 'queued') {
        state.jobs.splice(index, 1);
      } else {
        index += 1;
      }
    }
  }

  async function pickAndAdd() {
    if (state.importing) return;
    try {
      const paths = await api.pickVideos();
      if (Array.isArray(paths) && paths.length) await importPaths(paths);
    } catch (error) {
      console.error(error);
      showToast('没能打开文件选择窗口，请再试一次。', 'error');
    }
  }

  async function importPaths(rawPaths) {
    if (state.importing) return;
    const paths = Array.from(new Set((rawPaths || []).filter((item) => typeof item === 'string' && item.trim())));
    if (!paths.length) return;
    state.importing = true;
    renderAll();
    let results = [];
    try {
      results = await api.importFiles(paths);
    } catch (error) {
      console.error(error);
      state.importing = false;
      renderAll();
      showToast('读取视频时遇到问题，请再试一次。', 'error');
      return;
    }
    state.importing = false;
    const errors = [];
    let added = 0;
    let duplicates = 0;
    for (const result of Array.isArray(results) ? results : []) {
      if (!result || !result.ok) {
        errors.push({ fileName: (result && result.fileName) || '文件', error: (result && result.error) || '无法读取这个文件。' });
        continue;
      }
      const normalizedPath = String(result.filePath || '').toLowerCase();
      const existing = state.jobs.find((job) => job.sourcePath.toLowerCase() === normalizedPath);
      if (existing) {
        duplicates += 1;
        if (added === 0) state.selectedId = existing.id;
        continue;
      }
      const duration = Number(result.probe && result.probe.duration) || 0;
      if (duration <= 0) {
        errors.push({ fileName: result.fileName, error: '读不到视频的有效时长，暂时无法转换。' });
        continue;
      }
      const settings = normalizeParams({
        width: state.settings.width,
        fps: state.settings.fps,
        colors: state.settings.colors,
        slowdown: state.settings.slowdown,
        start: 0,
        end: duration
      }, duration);
      const job = {
        id: makeId(),
        sourcePath: result.filePath,
        fileName: result.fileName || basename(result.filePath),
        ext: result.ext || 'video',
        size: Number(result.size) || 0,
        duration,
        width: Number(result.probe.width) || 0,
        height: Number(result.probe.height) || 0,
        sourceFps: Number(result.probe.fps) || 0,
        codec: String(result.probe.codec || ''),
        poster: validPoster(result.poster) ? result.poster : null,
        settings,
        renderedSettings: null,
        outputPath: null,
        outputUrl: null,
        outputSize: 0,
        outputWidth: 0,
        outputHeight: 0,
        interpolated: false,
        outputDir: null,
        status: 'queued',
        progress: 0,
        stage: '',
        error: null,
        interrupted: false,
        revision: 0,
        addedAt: Date.now() + added,
        completedAt: 0,
        dirty: false,
        activeSettings: null,
        cancelling: false
      };
      state.jobs.push(job);
      if (added === 0) state.selectedId = job.id;
      added += 1;
    }
    pruneHistory();
    scheduleSave(true);
    renderAll();
    if (added > 0) scrollSelectedIntoView('smooth');
    if (added > 0) {
      if (errors.length === 0) {
        if (added === 1) showToast('已自动开始生成，完成后会在这里预览。', 'success', '视频已加入，开始转换');
        else showToast(`${added} 个视频已自动排队，会按顺序逐个生成。`, 'success', '开始批量转换');
      }
      pumpQueue();
    }
    if (duplicates > 0 && added === 0 && errors.length === 0) {
      showToast('这些视频已经在队列里了，直接选中就能查看或重新生成。', 'info');
    }
    if (errors.length > 0) {
      const first = errors[0];
      const title = errors.length === 1 ? `${first.fileName} 没有添加` : `${errors.length} 个文件没有添加`;
      const detail = errors.length === 1 ? first.error : `${first.fileName}：${first.error}`;
      showToast(detail, 'error', title);
    }
  }

  async function runJob(job) {
    if (!state.jobs.includes(job)) return;
    job.status = 'processing';
    job.progress = 0;
    job.stage = 'palette';
    job.error = null;
    job.cancelling = false;
    job.interrupted = false;
    job.previewFailed = false;
    const activeSettings = {
      width: job.settings.width,
      fps: job.settings.fps,
      colors: job.settings.colors,
      slowdown: normalizeSlowdown(job.settings.slowdown),
      start: job.settings.start,
      end: job.settings.end
    };
    job.activeSettings = activeSettings;
    scheduleSave(true);
    renderAll();
    let result;
    try {
      result = await api.convert({
        jobId: job.id,
        sourcePath: job.sourcePath,
        settings: {
          ...activeSettings,
          saveMode: state.settings.saveMode,
          outputDir: state.settings.outputDir
        },
        preferredOutputPath: job.outputPath || null
      });
    } catch (error) {
      console.error('[convert]', error);
      result = { ok: false, code: 'IPC_ERROR', message: '转换引擎没有响应，请再试一次。' };
    }
    job.activeSettings = null;
    job.cancelling = false;
    if (!state.jobs.includes(job)) return;
    if (result && result.ok) {
      job.status = 'done';
      job.progress = 100;
      job.stage = 'done';
      job.outputPath = result.outputPath;
      job.outputUrl = result.outputUrl;
      job.outputSize = Number(result.size) || 0;
      job.outputWidth = Number(result.width) || Math.min(job.width, activeSettings.width) || 0;
      job.outputHeight = Number(result.height) || 0;
      job.interpolated = Boolean(result.interpolated);
      job.outputDir = result.outputDir || null;
      job.renderedSettings = normalizeParams(activeSettings, job.duration);
      job.dirty = isJobDirty(job);
      job.error = null;
      job.interrupted = false;
      job.completedAt = Date.now();
      job.revision = (Number(job.revision) || 0) + 1;
      if (state.settings.autoOpen) autoOpenCandidate = job.outputPath;
      if (document.hasFocus && !document.hasFocus()) {
        showToast(job.outputPath, 'success', `${job.fileName} → GIF 已生成`);
      }
    } else if (result && result.code === 'CANCELLED') {
      job.status = 'cancelled';
      job.progress = 0;
      job.stage = '';
      job.error = null;
      job.interrupted = false;
    } else {
      job.status = 'error';
      job.progress = 0;
      job.stage = '';
      job.error = {
        code: (result && result.code) || 'UNKNOWN',
        message: (result && result.message) || '转换失败，请重试或换一个视频。'
      };
      showToast(job.error.message, 'error', `${job.fileName} 生成失败`);
    }
    scheduleSave(true);
    renderAll();
  }

  async function pumpQueue() {
    if (pumping) return;
    pumping = true;
    try {
      while (true) {
        const next = state.jobs.find((job) => job.status === 'queued');
        if (!next) break;
        await runJob(next);
      }
    } catch (error) {
      console.error('[queue]', error);
    } finally {
      pumping = false;
    }
    if (autoOpenCandidate) {
      const target = autoOpenCandidate;
      autoOpenCandidate = null;
      if (state.settings.autoOpen && state.jobs.some((job) => job.outputPath === target)) {
        try {
          const opened = await api.showInFolder(target);
          if (opened && opened.ok === false) showToast(opened.message || '无法打开文件夹。', 'info');
        } catch { /* non-critical */ }
      }
    }
  }

  function handleProgress(data) {
    if (!data || typeof data.jobId !== 'string') return;
    const job = state.jobs.find((item) => item.id === data.jobId);
    if (!job || job.status !== 'processing' || job.cancelling) return;
    const value = Number(data.progress);
    if (Number.isFinite(value)) job.progress = Math.max(job.progress || 0, Math.min(100, value));
    if (typeof data.stage === 'string' && data.stage) job.stage = data.stage;
    updateProgressUI(job);
  }

  function updateProgressUI(job, forceStage = false) {
    const isSelected = job.id === state.selectedId;
    if (isSelected) {
      const stage = $('stage');
      const scene = stage ? stage.querySelector('.progress-scene') : null;
      if (scene) {
        const ring = scene.querySelector('[data-progress-ring]');
        const number = scene.querySelector('[data-progress-number]');
        if (number) number.textContent = String(Math.round(job.progress));
        if (ring) ring.style.strokeDashoffset = String(339.292 * (1 - job.progress / 100));
        if (forceStage || scene.dataset.stage !== job.stage) {
          scene.dataset.stage = job.stage;
          const copy = progressCopy(job);
          const title = scene.querySelector('[data-progress-title]');
          const desc = scene.querySelector('[data-progress-desc]');
          if (title) title.textContent = copy.title;
          if (desc) desc.textContent = copy.desc;
        }
      }
    }
    const queue = $('queue');
    if (queue) {
      const card = Array.from(queue.querySelectorAll('.queue-card')).find((item) => item.dataset.id === job.id);
      if (card) {
        const status = queueStatus(job);
        const label = card.querySelector('.queue-state-label');
        if (label) label.textContent = status.label;
        const bar = card.querySelector('.queue-progress i');
        if (bar) bar.style.width = `${Math.max(0, Math.min(100, job.progress))}%`;
      }
    }
  }

  async function cancelJob(jobId) {
    const job = state.jobs.find((item) => item.id === jobId);
    if (!job) return;
    if (job.status === 'queued') {
      job.status = 'cancelled';
      job.progress = 0;
      job.stage = '';
      job.error = null;
      scheduleSave(true);
      renderAll();
      return;
    }
    if (job.status !== 'processing' || job.cancelling) return;
    job.cancelling = true;
    renderStage();
    renderQueue();
    renderSidebar();
    try { await api.cancel(job.id); } catch { /* result will still settle */ }
  }

  async function regenerateSelected() {
    const job = currentJob();
    if (!job) return;
    if (job.status === 'processing' || job.status === 'queued') return;
    if (!['done', 'error', 'cancelled'].includes(job.status)) return;
    job.status = 'queued';
    job.progress = 0;
    job.stage = '';
    job.error = null;
    job.interrupted = false;
    job.cancelling = false;
    scheduleSave(true);
    renderAll();
    pumpQueue();
  }

  async function removeJob(jobId) {
    const index = state.jobs.findIndex((job) => job.id === jobId);
    if (index < 0) return;
    const [job] = state.jobs.splice(index, 1);
    if (job.status === 'processing') {
      job.cancelling = true;
      api.cancel(job.id).catch(() => {});
    }
    if (state.selectedId === jobId) {
      const next = state.jobs[Math.min(index, state.jobs.length - 1)] || null;
      state.selectedId = next ? next.id : null;
    }
    scheduleSave(true);
    renderAll();
  }

  async function clearJobs() {
    if (!state.jobs.length) return;
    const removed = state.jobs.slice();
    for (const job of removed) {
      if (job.status === 'processing') {
        job.cancelling = true;
        api.cancel(job.id).catch(() => {});
      }
    }
    state.jobs = [];
    state.selectedId = null;
    scheduleSave(true);
    renderAll();
    showToast('列表已清空，已经生成的 GIF 文件仍保留在原处。', 'info');
  }

  function selectJob(jobId) {
    if (state.selectedId === jobId) return;
    if (!state.jobs.some((job) => job.id === jobId)) return;
    state.selectedId = jobId;
    scheduleSave();
    renderSidebar();
    renderStage();
    renderQueue();
    scrollSelectedIntoView('smooth');
  }

  async function openOutputFile() {
    const job = currentJob();
    if (!job || !job.outputPath) return;
    try {
      const result = await api.openPath(job.outputPath);
      if (result && result.ok === false) showToast(result.message || '无法打开这个 GIF。', 'error');
    } catch {
      showToast('无法打开这个 GIF。', 'error');
    }
  }

  async function revealOutput() {
    const job = currentJob();
    if (!job || !job.outputPath) return;
    try {
      const result = await api.showInFolder(job.outputPath);
      if (result && result.ok === false) showToast(result.message || '找不到这个 GIF 文件。', 'error');
    } catch {
      showToast('无法打开所在文件夹。', 'error');
    }
  }

  /* ─────────────────────────  Preferences actions  ───────────────────────── */

  async function chooseSaveMode(mode) {
    if (mode === 'source') {
      state.settings.saveMode = 'source';
      renderAll();
      scheduleSave(true);
      return;
    }
    if (mode !== 'folder') return;
    if (!state.settings.outputDir) {
      try {
        const picked = await api.chooseOutputDir(state.settings.outputDir || '');
        if (!picked || picked.canceled || !picked.path) return;
        state.settings.outputDir = picked.path;
      } catch {
        showToast('没能选择文件夹，请再试一次。', 'error');
        return;
      }
    }
    state.settings.saveMode = 'folder';
    renderAll();
    scheduleSave(true);
  }

  async function changeOutputDir() {
    try {
      const picked = await api.chooseOutputDir(state.settings.outputDir || '');
      if (!picked || picked.canceled || !picked.path) return;
      state.settings.outputDir = picked.path;
      state.settings.saveMode = 'folder';
      renderTopbar();
      renderModal(true);
      scheduleSave(true);
    } catch {
      showToast('没能选择文件夹，请再试一次。', 'error');
    }
  }

  async function openCustomDir() {
    if (!state.settings.outputDir) return;
    try {
      const result = await api.openFolder(state.settings.outputDir);
      if (result && result.ok === false) showToast(result.message || '这个文件夹不存在了。', 'error');
    } catch {
      showToast('无法打开这个文件夹。', 'error');
    }
  }

  function toggleAutoOpen() {
    state.settings.autoOpen = !state.settings.autoOpen;
    scheduleSave(true);
    renderModal(false);
    const sw = document.querySelector('.switch');
    if (sw) sw.focus({ preventScroll: true });
  }

  /* ─────────────────────────  Events  ───────────────────────── */

  function bindEvents() {
    document.addEventListener('click', async (event) => {
      if (event.target instanceof Element && event.target.classList.contains('modal-backdrop')) {
        closeModal();
        return;
      }
      const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
      if (!target) return;
      const action = target.dataset.action;
      try {
        switch (action) {
          case 'add-videos':
            await pickAndAdd();
            break;
          case 'open-prefs':
            openModal();
            break;
          case 'close-prefs':
            closeModal();
            break;
          case 'select-preset':
            applyPreset(target.dataset.preset);
            break;
          case 'select-slowdown':
            applySlowdown(target.dataset.slowdown);
            break;
          case 'reset-trim':
            resetTrim();
            break;
          case 'regenerate':
            await regenerateSelected();
            break;
          case 'select-job':
            selectJob(target.dataset.id);
            break;
          case 'remove-job':
            await removeJob(target.dataset.id);
            break;
          case 'clear-jobs':
            await clearJobs();
            break;
          case 'cancel-job': {
            const id = target.dataset.id || state.selectedId;
            await cancelJob(id);
            break;
          }
          case 'open-gif':
            await openOutputFile();
            break;
          case 'open-output-folder':
            await revealOutput();
            break;
          case 'save-mode':
            await chooseSaveMode(target.dataset.mode);
            break;
          case 'choose-dir':
            await changeOutputDir();
            break;
          case 'open-custom-dir':
            await openCustomDir();
            break;
          case 'toggle-auto-open':
            toggleAutoOpen();
            break;
          default:
            break;
        }
      } catch (error) {
        console.error('[action]', action, error);
        showToast('刚才的操作没有完成，请再试一次。', 'error');
      }
    });

    const sidebar = $('sidebar');
    sidebar.addEventListener('input', handleRangeInput);
    sidebar.addEventListener('change', (event) => {
      if (event.target instanceof HTMLInputElement && event.target.classList.contains('time-input')) handleTimeChange(event);
    });
    sidebar.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.classList.contains('time-input')) {
        event.preventDefault();
        event.target.blur();
      }
    });

    const queue = $('queue');
    queue.addEventListener('wheel', (event) => {
      const scroller = event.target instanceof Element ? event.target.closest('.queue-scroll') : null;
      if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        scroller.scrollLeft += event.deltaY;
      }
    }, { passive: false });
    queue.addEventListener('keydown', (event) => {
      if (!(event.target instanceof Element) || !event.target.classList.contains('queue-card')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectJob(event.target.dataset.id);
      }
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.modal) {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key === 'Tab' && state.modal) {
        trapModalFocus(event);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        pickAndAdd();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key === 'Enter') {
        const job = currentJob();
        if (job && ['done', 'error', 'cancelled'].includes(job.status)) {
          event.preventDefault();
          regenerateSelected();
        }
      }
    });

    window.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth += 1;
      $('dropOverlay').classList.add('is-visible');
      $('dropOverlay').setAttribute('aria-hidden', 'false');
    });
    window.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    });
    window.addEventListener('dragleave', (event) => {
      if (!hasFiles(event)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) hideDropOverlay();
    });
    window.addEventListener('drop', (event) => {
      event.preventDefault();
      dragDepth = 0;
      hideDropOverlay();
      if (!event.dataTransfer) return;
      const files = Array.from(event.dataTransfer.files || []);
      const paths = [];
      for (const file of files) {
        let filePath = '';
        try { filePath = api.pathForFile(file); } catch { filePath = ''; }
        if (filePath) paths.push(filePath);
      }
      if (paths.length) importPaths(paths);
      else showToast('没有读到文件路径，请点击「添加视频」再选一次。', 'info');
    });

    window.addEventListener('beforeunload', () => {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      api.saveState(snapshotState()).catch(() => {});
    });
  }

  function hasFiles(event) {
    const types = event.dataTransfer && event.dataTransfer.types;
    if (!types) return false;
    return Array.from(types).includes('Files');
  }

  function hideDropOverlay() {
    const overlay = $('dropOverlay');
    if (!overlay) return;
    overlay.classList.remove('is-visible');
    overlay.setAttribute('aria-hidden', 'true');
  }

  function trapModalFocus(event) {
    const root = $('modalRoot');
    const panel = root ? root.querySelector('.modal-panel') : null;
    if (!panel) return;
    const focusables = Array.from(panel.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex="-1"])'))
      .filter((item) => item.offsetParent !== null);
    if (!focusables.length) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ─────────────────────────  Boot  ───────────────────────── */

  async function boot() {
    bindEvents();
    api.onProgress(handleProgress);
    api.onOpenFiles((paths) => {
      if (Array.isArray(paths) && paths.length) importPaths(paths);
    });
    try {
      const info = await api.bootstrap();
      state.presets = Array.isArray(info.presets) ? info.presets : [];
      state.settings = normalizeSettings({ ...(info.defaults || {}), ...((info.state && info.state.settings) || {}) });
      const loadedJobs = (info.state && Array.isArray(info.state.jobs)) ? info.state.jobs : [];
      state.jobs = loadedJobs.map(normalizeJob).filter(Boolean);
      const storedSelected = info.state && typeof info.state.selectedId === 'string' ? info.state.selectedId : null;
      state.selectedId = state.jobs.some((job) => job.id === storedSelected)
        ? storedSelected
        : (state.jobs[0] ? state.jobs[0].id : null);
      state.booted = true;
      renderAll();
      if (state.jobs.length) {
        requestAnimationFrame(() => scrollSelectedIntoView('auto'));
      }
      const interrupted = state.jobs.filter((job) => job.status === 'cancelled' && job.interrupted);
      if (interrupted.length) {
        setTimeout(() => showToast('正在处理的任务已停止，选中它并点击「重新开始」即可继续。', 'info', '上次的生成被中断了'), 500);
      }
    } catch (error) {
      console.error('[boot]', error);
      state.booted = true;
      renderAll();
      showToast('启动时遇到一些问题，请重新打开帧刻。', 'error');
    }
  }

  boot();
})();
