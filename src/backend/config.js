'use strict';

const PRESETS = [
  {
    id: 'compact',
    name: '轻巧',
    note: '适合聊天表情',
    width: 320,
    fps: 8,
    colors: 128
  },
  {
    id: 'balanced',
    name: '均衡',
    note: '日常分享首选',
    width: 480,
    fps: 12,
    colors: 256
  },
  {
    id: 'high',
    name: '高清',
    note: '保留更多细节',
    width: 720,
    fps: 18,
    colors: 256
  }
];

const DEFAULT_SETTINGS = {
  width: 480,
  fps: 12,
  colors: 256,
  slowdown: 1,
  preset: 'balanced',
  saveMode: 'source',
  outputDir: '',
  autoOpen: false
};

const APP_NAME = '帧刻';
const APP_VERSION = '1.1.0';

module.exports = { PRESETS, DEFAULT_SETTINGS, APP_NAME, APP_VERSION };
