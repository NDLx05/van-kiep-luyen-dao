const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createRuntime(initial = {}) {
  const data = new Map(Object.entries(initial));
  let writeFailure = null;
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem(key, value) {
      if (writeFailure?.(key)) throw new Error('Simulated storage failure');
      data.set(key, String(value));
    },
    removeItem(key) {
      if (writeFailure?.(key)) throw new Error('Simulated storage failure');
      data.delete(key);
    }
  };
  const context = vm.createContext({
    window: {}, localStorage: storage, console, TextEncoder, TextDecoder,
    btoa: value => Buffer.from(value, 'binary').toString('base64'),
    atob: value => Buffer.from(value, 'base64').toString('binary'),
    setTimeout, clearTimeout
  });
  const load = name => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8'), context, { filename: name });
  load('config.js');
  load('save.js');
  return {
    context, storage, data, load,
    save: context.window.SaveSystem,
    failWrites: predicate => { writeFailure = predicate; }
  };
}

function bundle(overrides = {}) {
  return {
    magic: 'VKLD_SAVE_BUNDLE_V1',
    save: {
      version: 3, currentMapId: 'village',
      player: { x: 800, y: 665, realmIndex: 0, lifeNumber: 2, weaponSlots: [] }
    },
    meta: { daoName: 'Đạo Hữu Thử Nghiệm', totalLives: 2 },
    tombs: [], chest: [], ...overrides
  };
}

module.exports = { createRuntime, bundle };
