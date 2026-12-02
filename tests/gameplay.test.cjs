const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRuntime } = require('./helpers.cjs');

function gameplay() {
  const rt = createRuntime();
  for (const file of ['equipment.js', 'player.js', 'enemy.js', 'arrays.js', 'forge.js', 'objects.js']) rt.load(file);
  return rt.context.window;
}

test('thu liem keeps an unprimed monster at 1 HP across repeated attacks', () => {
  const win = gameplay();
  const enemy = new win.Enemy('thunder_leopard', 600, 600);
  enemy.hp = 2;
  enemy.takeDamage(10000, 'thrust', 0, null, { thuLiem: true });
  enemy.takeDamage(10000, 'thrust', 0, null, { thuLiem: true });
  assert.equal(enemy.hp, 1);
  assert.notEqual(enemy.state, 'DEAD');
  enemy.takeDamage(10000, 'slam', 0, null, { thuLiem: true });
  assert.equal(enemy.hp, 1);
  assert.equal(enemy.primed, true);
  const result = enemy.takeDamage(10000, 'thrust', 0, null, { thuLiem: true });
  assert.equal(result.killed, true);
  assert.equal(result.loot.quality, 'high');
});

test('weapon resonance follows slots 1+2 and changes when swapping', () => {
  const win = gameplay();
  const player = new win.Player(800, 665);
  player.realmIndex = 3;
  player.weaponSlots = ['wood', 'ice', 'fire'];
  assert.equal(player.getResonance().id, win.GAME_CONFIG.resonances['ice+wood'].id);
  assert.equal(player.swapWeaponSlots(1, 2), true);
  assert.equal(player.getResonance().id, win.GAME_CONFIG.resonances['fire+wood'].id);
});

test('insurance and junk locks have separate reincarnation effects', () => {
  const win = gameplay();
  const player = new win.Player(800, 665);
  const insured = win.EquipmentSystem.generateGear({ slot: 'helm' });
  const locked = win.EquipmentSystem.generateGear({ slot: 'boots', locked: true });
  player.bagGear = [insured, locked];
  player.insuredGearIds = [insured.uid];
  const result = win.EquipmentSystem.processReincarnationGear(player);
  assert.equal(result.nextChest.length, 1);
  assert.equal(result.nextChest[0].uid, insured.uid);
  assert.equal(result.salvagedCount, 1);
  assert.equal(result.dustGained, win.EquipmentSystem.getSalvageValue(locked));
});

test('emergency forge abort refunds the consumed material only once', () => {
  const win = gameplay();
  const map = win.GAME_CONFIG.maps.fire;
  const player = new win.Player(map.heartX, map.heartY);
  const inventory = { ores: 1, herbs: 0, biomeMats: {} };
  const forge = new win.ForgeSystem();
  assert.equal(forge.start(player, map, inventory).ok, true);
  assert.equal(inventory.ores, 0);
  assert.equal(forge.abortForge(player, inventory).refunded, true);
  assert.equal(inventory.ores, 1);
  assert.equal(forge.abortForge(player, inventory).ok, false);
  assert.equal(inventory.ores, 1);
});

test('harvested resources regrow after 120 seconds', () => {
  const win = gameplay();
  const herb = new win.WorldObject('herb', 600, 600, 'wood');
  herb.harvest();
  herb.update(119);
  assert.equal(herb.alive, false);
  herb.update(1.1);
  assert.equal(herb.alive, true);
});
