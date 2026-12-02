const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRuntime, bundle } = require('./helpers.cjs');

test('Vietnamese export/import round trip preserves all four slot sections', () => {
  const { save } = createRuntime();
  const input = bundle({ chest: [{ uid: 'chest-1', slot: 'helm' }], tombs: [{ mapId: 'wood', x: 600, y: 600 }] });
  assert.equal(save.importSlotBundle(1, input).ok, true);
  const exported = save.exportSlotBundle(1);
  assert.equal(exported.ok, true);
  assert.ok(exported.code.startsWith('VKLD1:'));
  assert.equal(save.importSlotBundle(2, exported.code).ok, true);
  assert.equal(save.loadMeta(2).daoName, 'Đạo Hữu Thử Nghiệm');
  assert.equal(save.loadChest(2)[0].uid, 'chest-1');
  assert.equal(save.loadTombs(2).length, 1);
  assert.equal(save.loadGame(2).slot, 2);
});

test('malformed bundles cannot erase an existing destination save', () => {
  const { save, data } = createRuntime();
  save.importSlotBundle(1, bundle());
  for (const input of [bundle({ save: {} }), bundle({ save: [] }), bundle({ save: { version: 3, player: 'invalid' } }), bundle({ chest: {} })]) {
    const before = JSON.stringify([...data]);
    assert.equal(save.importSlotBundle(1, input).ok, false);
    assert.equal(JSON.stringify([...data]), before);
  }
});

test('future versions are rejected without coercing or overwriting', () => {
  const { save, data } = createRuntime();
  save.importSlotBundle(1, bundle());
  const input = bundle();
  input.save.version = 99;
  const before = JSON.stringify([...data]);
  assert.equal(save.importSlotBundle(1, input).ok, false);
  assert.equal(JSON.stringify([...data]), before);
  assert.equal(input.save.version, 99);
});

test('object imports never mutate the caller bundle', () => {
  const { save } = createRuntime();
  const input = bundle();
  const before = JSON.stringify(input);
  assert.equal(save.importSlotBundle(3, input).ok, true);
  assert.equal(JSON.stringify(input), before);
});

test('failed writes preserve a complete slot, including after reload', () => {
  const rt = createRuntime();
  rt.save.importSlotBundle(1, bundle());
  const input = bundle({ meta: { daoName: 'Kiếp mới', totalLives: 3 }, chest: [{ uid: 'new-gear', slot: 'boots' }] });
  input.save.player.lifeNumber = 3;
  rt.failWrites(key => key.endsWith('_meta_v2'));
  const result = rt.save.importSlotBundle(1, input);
  const reloaded = createRuntime(Object.fromEntries(rt.data)).save;
  const expectedLife = result.ok ? 3 : 2;
  assert.equal(reloaded.loadGame(1).player.lifeNumber, expectedLife);
  assert.equal(reloaded.loadMeta(1).totalLives, expectedLife);
  assert.equal(reloaded.loadChest(1).length, result.ok ? 1 : 0);
});

test('sandbox blocks every persistent write and leaves all slots unchanged', () => {
  const { save, data } = createRuntime();
  save.importSlotBundle(1, bundle());
  const before = JSON.stringify([...data]);
  save.setSandboxLock(true);
  save.saveMeta({ ngoDaoPoints: 999 });
  save.saveTombs([{ mapId: 'wood' }]);
  save.saveChest([{ slot: 'helm' }]);
  save.clearSave();
  save.clearAll();
  save.setActiveSlot(3);
  assert.equal(save.saveGame({}), false);
  assert.equal(save.importSlotBundle(2, bundle()).ok, false);
  assert.equal(save.exportSlotBundle(1).ok, false);
  assert.equal(JSON.stringify([...data]), before);
  save.setSandboxLock(false);
  assert.equal(save.loadMeta().ngoDaoPoints, 0);
});

test('importing an intentionally empty slot clears only that destination', () => {
  const { save } = createRuntime();
  save.importSlotBundle(1, bundle());
  save.importSlotBundle(2, bundle());
  assert.equal(save.importSlotBundle(2, bundle({ save: null, meta: {} })).ok, true);
  assert.equal(save.hasSave(2), false);
  assert.equal(save.hasSave(1), true);
});

test('clearing an imported legacy slot does not resurrect old v1 data', () => {
  const raw = JSON.stringify(bundle().save);
  const rt = createRuntime({ vkld_save_v1: raw });
  assert.equal(rt.save.hasSave(1), true);
  rt.save.importSlotBundle(1, bundle());
  rt.save.clearSave(1);
  const reloaded = createRuntime(Object.fromEntries(rt.data)).save;
  assert.equal(reloaded.hasSave(1), false);
});

test('journal rejection leaves the previous slot byte-for-byte intact', () => {
  const rt = createRuntime();
  rt.save.importSlotBundle(1, bundle());
  const before = JSON.stringify([...rt.data]);
  rt.failWrites(key => key.endsWith('_pending'));
  assert.equal(rt.save.importSlotBundle(1, bundle({ meta: { totalLives: 99 } })).error, 'STORAGE_ERROR');
  assert.equal(JSON.stringify([...rt.data]), before);
});

test('pending journal remains authoritative while storage is still failing', () => {
  const rt = createRuntime();
  rt.save.importSlotBundle(1, bundle());
  rt.failWrites(key => key.endsWith('_meta_v2'));
  const input = bundle({ meta: { totalLives: 7, daoName: 'Kiếp Bảy' } });
  input.save.player.lifeNumber = 7;
  assert.equal(rt.save.importSlotBundle(1, input).ok, true);
  assert.equal(rt.save.loadMeta(1).daoName, 'Kiếp Bảy');
  assert.equal(rt.save.loadGame(1).player.lifeNumber, 7);
  assert.equal(rt.save.saveMeta({ totalLives: 8 }, 1), false);
  assert.equal(rt.save.exportSlotBundle(1).bundle.meta.totalLives, 7);
});

test('atomic game save preserves buffs, chest, tombs and metadata together', () => {
  const rt = createRuntime();
  rt.load('equipment.js');
  rt.load('player.js');
  const player = new rt.context.window.Player(800, 665);
  player.lifeNumber = 3;
  player.luuBuffTimer = 12.3;
  const state = {
    player, inventory: { refineDust: 42 }, chestItems: [{ uid: 'kept', slot: 'helm' }],
    world: { currentMapId: 'village', weather: {}, tombs: [{ mapId: 'wood', lifeNum: 2 }] },
    arrays: { flags: [], selectedIdx: 0 }, metaOverrides: { highestRealm: 3 }
  };
  rt.failWrites(key => key.endsWith('_chest_v2'));
  assert.equal(rt.save.saveGame(state), true);
  assert.equal(rt.save.loadGame().player.luuBuffTimer, 12.3);
  assert.equal(rt.save.loadMeta().totalLives, 3);
  assert.equal(rt.save.loadMeta().highestRealm, 3);
  assert.equal(rt.save.loadMeta().refineDust, 42);
  assert.equal(rt.save.loadChest()[0].uid, 'kept');
  assert.equal(rt.save.loadTombs()[0].lifeNum, 2);
});
