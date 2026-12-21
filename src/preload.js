'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

function onChannel(channel, callback) {
  if (typeof callback !== 'function') return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('framecut', {
  bootstrap: () => ipcRenderer.invoke('app:bootstrap'),
  saveState: (state) => ipcRenderer.invoke('state:save', state),
  pickVideos: () => ipcRenderer.invoke('dialog:pickVideos'),
  chooseOutputDir: (currentDir) => ipcRenderer.invoke('dialog:chooseOutputDir', currentDir),
  importFiles: (paths) => ipcRenderer.invoke('files:import', paths),
  convert: (payload) => ipcRenderer.invoke('job:convert', payload),
  cancel: (jobId) => ipcRenderer.invoke('job:cancel', jobId),
  showInFolder: (targetPath) => ipcRenderer.invoke('shell:showInFolder', targetPath),
  openPath: (targetPath) => ipcRenderer.invoke('shell:openPath', targetPath),
  openFolder: (targetPath) => ipcRenderer.invoke('shell:openFolder', targetPath),
  pathForFile: (file) => {
    try { return webUtils.getPathForFile(file); } catch { return ''; }
  },
  onProgress: (callback) => onChannel('job:progress', callback),
  onOpenFiles: (callback) => onChannel('app:open-files', callback)
});
