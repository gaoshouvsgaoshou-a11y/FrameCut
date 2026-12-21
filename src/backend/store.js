'use strict';

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const { DEFAULT_SETTINGS } = require('./config');

function defaultState() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    jobs: []
  };
}

class FrameCutStore {
  constructor(directory) {
    this.directory = directory;
    this.filePath = path.join(directory, 'framecut-data.json');
    this.writeChain = Promise.resolve();
  }

  async load() {
    try {
      const raw = await fsp.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultState();
      return parsed;
    } catch {
      return defaultState();
    }
  }

  save(state) {
    this.writeChain = this.writeChain
      .catch(() => {})
      .then(async () => {
        await fsp.mkdir(this.directory, { recursive: true });
        const temp = `${this.filePath}.${process.pid}.tmp`;
        await fsp.writeFile(temp, JSON.stringify(state), 'utf8');
        try {
          await fsp.rename(temp, this.filePath);
        } catch {
          await fsp.writeFile(this.filePath, JSON.stringify(state), 'utf8');
          await fsp.rm(temp, { force: true });
        }
      });
    return this.writeChain;
  }
}

module.exports = { FrameCutStore, defaultState };
