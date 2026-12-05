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

test('player resolveOriginalSprite maps states and age tiers to original PNG strips', () => {
  const win = gameplay();
  const player = new win.Player(800, 665);

  player.facingDir = 'DOWN';
  assert.equal(player.resolveOriginalSprite(false).stripKey, 'player_walk_down');

  player.state = 'RUN';
  player.facingDir = 'LEFT';
  const runSide = player.resolveOriginalSprite(false);
  assert.equal(runSide.stripKey, 'player_run_side');
  assert.equal(runSide.stripFlip, true);

  player.state = 'ATTACKING';
  player.attackType = 'thrust';
  player.attackDir = 'RIGHT';
  player.attackPhase = 'ACTIVE';
  assert.equal(player.resolveOriginalSprite(false).stripKey, 'player_thrust_side');

  assert.equal(player.resolveOriginalSprite(true).stripKey, 'player_meditate');

  player.state = 'IDLE';
  player.lifespan = 30;
  player.maxLifespan = 100;
  assert.equal(player.resolveOriginalSprite(false).stripKey, 'stage_middle_anim');

  player.lifespan = 10;
  assert.equal(player.resolveOriginalSprite(false).stripKey, 'stage_elder_anim');
});

test('movement physics supports snappy accel, 180-degree brake, analog speed and Ngu Phong glide', () => {
  const win = gameplay();
  const player = new win.Player(800, 665);
  player.currentBiomeId = 'ice';

  // Accelerate right with run
  for (let i = 0; i < 12; i++) {
    player.update(0.016, { x: 1, y: 0, shift: true, mag: 1 });
  }
  assert.ok(player.vx > 160, 'expected snappy acceleration');
  assert.ok(player.footprints.length > 0, 'expected ground footprints');
  assert.ok(player.windLines.length > 0, 'expected run wind lines');

  // Reverse 180 degrees -> triggers brake
  player.update(0.016, { x: -1, y: 0, shift: true, mag: 1 });
  assert.ok(player.brakeTimer > 0, 'expected 180-degree turn brake');

  // Release input -> decelerates cleanly to 0
  for (let i = 0; i < 20; i++) {
    player.update(0.016, { x: 0, y: 0, shift: false, mag: 0 });
  }
  assert.equal(player.vx, 0);
  assert.equal(player.vy, 0);

  // Nguyen Anh (realm 3) running activates Ngu Phong glide
  player.realmIndex = 3;
  player.footprints = [];
  player.stepSoundQueue = [];
  for (let i = 0; i < 10; i++) {
    player.update(0.016, { x: 1, y: 0, shift: true, mag: 1 });
  }
  assert.ok(player.animBobY < -3, 'expected Ngu Phong slight levitation while running');
  assert.ok(player.stepSoundQueue.some(s => s.isGlide), 'expected glide step sound');
});
