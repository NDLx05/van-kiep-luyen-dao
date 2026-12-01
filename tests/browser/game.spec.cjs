const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test.beforeEach(async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  page._gameErrors = errors;
  await page.goto('/');
  await page.waitForFunction(() => window.__VKLD_APP__?.getState().gameState === 'START');
  await page.evaluate(touch => window.TouchControls.setEnabled(touch), testInfo.project.name === 'mobile');
});

test.afterEach(async ({ page }) => {
  expect(page._gameErrors).toEqual([]);
});

test('boots offline assets, creates a character and walks', async ({ page }) => {
  expect(await page.evaluate(() => window.Assets.failed)).toEqual([]);
  await page.evaluate(() => window.__VKLD_APP__.startNewGame());
  const x = await page.evaluate(() => window.__VKLD_APP__.getState().player.x);
  await page.keyboard.down('d');
  await page.waitForTimeout(250);
  await page.keyboard.up('d');
  expect(await page.evaluate(() => window.__VKLD_APP__.getState().player.x)).toBeGreaterThan(x);
  await page.screenshot({ path: `test-results/${test.info().project.name}-village.png` });
});

test('new maps, NPCs and gear tabs render', async ({ page }) => {
  await page.evaluate(() => window.__VKLD_APP__.startNewGame());
  for (const npc of ['nghi_su', 'duoc_duong', 'luyen_khi', 'tang_kinh']) {
    await page.evaluate(id => window.__VKLD_APP__.openNpcModal(id), npc);
    await expect(page.locator('#village-npc-modal')).toBeVisible();
    await page.evaluate(() => window.__VKLD_APP__.closeNpcModal());
  }
  await page.evaluate(() => window.__VKLD_APP__.openStatusModal());
  for (const tab of ['char', 'bag', 'chest', 'wardrobe']) {
    await page.evaluate(id => window.GearHubUI.switchTab(id), tab);
    await expect(page.locator('#status-modal')).toBeVisible();
  }
  await page.screenshot({ path: `test-results/${test.info().project.name}-wardrobe.png` });
  await page.evaluate(() => window.__VKLD_APP__.closeStatusModal());
  for (const map of ['wood', 'ice', 'fire', 'thunder', 'village']) {
    await page.evaluate(id => window.__VKLD_APP__.transitionToMap(id, null, null, true), map);
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => window.__VKLD_APP__.getState().currentMapId)).toBe(map);
  }
});

test('sandbox combat and equipment never persist into real slots', async ({ page }) => {
  await page.evaluate(() => window.__VKLD_APP__.startNewGame());
  await page.evaluate(() => window.__VKLD_APP__.saveCurrentRun(true));
  // Enter from the title screen to avoid the intentional pre-sandbox save.
  await page.reload();
  await page.waitForFunction(() => window.__VKLD_APP__?.getState().gameState === 'START');
  const before = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('vkld_'))));
  await page.evaluate(() => window.__VKLD_APP__.enterSandbox());
  await page.evaluate(() => {
    const app = window.__VKLD_APP__;
    app.sandboxAction('realm', '3');
    app.sandboxAction('spawn', 'stone_beetle');
    app.sandboxAction('spawn', 'thunder_leopard');
    app.saveCurrentRun(true);
  });
  await page.keyboard.press('j');
  await page.waitForTimeout(250);
  expect(await page.evaluate(() => window.SaveSystem.isSandboxLocked())).toBe(true);
  await page.evaluate(() => window.__VKLD_APP__.exitSandbox(false));
  const after = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('vkld_'))));
  expect(after).toEqual(before);
});

test('trial defeat retreats without consuming a life', async ({ page }) => {
  await page.evaluate(() => window.__VKLD_APP__.startNewGame());
  const life = await page.evaluate(() => window.__VKLD_APP__.getState().player.lifeNumber);
  await page.evaluate(() => window.__VKLD_APP__.startTrialRun());
  expect(await page.evaluate(() => window.__VKLD_APP__.getState().currentMapId)).toBe('trial');
  await page.evaluate(() => {
    const state = window.__VKLD_APP__.getState();
    state.player.hp = 1;
    state.player.invulnTimer = 0;
    state.enemyProjectiles.push({ x: state.player.x, y: state.player.y - 18, vx: 0, vy: 0, damage: 100000, life: 5, r: 50, color: '#fff' });
  });
  await page.waitForFunction(() => window.__VKLD_APP__.getState().currentMapId === 'village');
  expect(await page.evaluate(() => window.__VKLD_APP__.getState().player.lifeNumber)).toBe(life);
});

test('reincarnation survives reload mid-dialog and partial storage failure', async ({ page }) => {
  await page.evaluate(() => {
    const app = window.__VKLD_APP__;
    app.startNewGame();
    app.transitionToMap('wood', 600, 600, true);
    const { player, inventory } = app.getState();
    player.realmIndex = 3;
    player.weaponSlots = ['wood', 'fire', 'thunder'];
    player.extremeForgeStacks = 2;
    player.equippedGear.helm = window.EquipmentSystem.generateGear({ slot: 'helm', rarity: 'heaven' });
    const insured = window.EquipmentSystem.generateGear({ slot: 'boots', rarity: 'earth' });
    player.bagGear = [insured];
    player.insuredGearIds = [insured.uid];
    inventory.refineDust = 55;
    app.saveCurrentRun(true);
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.endsWith('_meta_v2')) throw new DOMException('Test quota', 'QuotaExceededError');
      return original.call(this, key, value);
    };
    document.getElementById('btn-reincarnate').click();
    document.getElementById('btn-confirm-reinc-yes').click();
  });
  await expect(page.locator('#reincarnate-modal')).toBeVisible();
  expect(await page.evaluate(() => window.SaveSystem.loadGame().player.lifeNumber)).toBe(2);
  expect(await page.evaluate(() => window.SaveSystem.loadMeta().totalLives)).toBe(2);
  await page.reload();
  await page.waitForFunction(() => window.__VKLD_APP__?.getState().gameState === 'START');
  await page.evaluate(() => window.__VKLD_APP__.continueSavedGame());
  const snapshot = await page.evaluate(() => {
    const s = window.__VKLD_APP__.getState();
    return { life: s.player.lifeNumber, map: s.currentMapId, bag: s.player.bagGear.length, chest: s.chestItems.length, dust: s.inventory.refineDust, tombs: s.world.tombs, highestRealm: window.SaveSystem.loadMeta().highestRealm };
  });
  expect(snapshot.life).toBe(2);
  expect(snapshot.map).toBe('village');
  expect(snapshot.bag).toBe(0);
  expect(snapshot.chest).toBe(1);
  expect(snapshot.dust).toBe(55);
  expect(snapshot.highestRealm).toBe(3);
  expect(snapshot.tombs).toHaveLength(1);
  expect(snapshot.tombs[0].weaponSlots).toEqual(['wood', 'fire', 'thunder']);
  expect(snapshot.tombs[0].extremeForgeStacks).toBe(2);
  expect(snapshot.tombs[0].equippedGear).toHaveLength(1);
});

test('save dialog blocks shortcuts and mobile touch controls', async ({ page }, testInfo) => {
  await page.evaluate(() => {
    window.__VKLD_APP__.startNewGame();
    window.__VKLD_APP__.openSaveIoModal();
  });
  await expect(page.locator('#save-io-modal')).toBeVisible();
  await page.locator('#save-io-textarea').fill('wasdijkltuv');
  await page.locator('#save-io-textarea').press('j');
  expect(await page.evaluate(() => window.__VKLD_APP__.getState().player.state)).toBe('IDLE');
  if (testInfo.project.name === 'mobile') await expect(page.locator('#touch-controls')).toBeHidden();
  await page.locator('#save-io-textarea').press('Escape');
  await expect(page.locator('#save-io-modal')).toBeHidden();
  if (testInfo.project.name === 'mobile') {
    await page.locator('#tbtn-slash').tap();
    expect(await page.evaluate(() => window.__VKLD_APP__.getState().player.attackType)).toBe('slash');
  }
});

test('reincarnation waits for a successful retry if the journal cannot be written', async ({ page }) => {
  await page.evaluate(() => {
    const app = window.__VKLD_APP__;
    app.startNewGame();
    app.saveCurrentRun(true);
    window.__testOriginalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.endsWith('_pending')) throw new DOMException('Test quota', 'QuotaExceededError');
      return window.__testOriginalSetItem.call(this, key, value);
    };
    document.getElementById('btn-reincarnate').click();
    document.getElementById('btn-confirm-reinc-yes').click();
  });
  expect(await page.evaluate(() => window.SaveSystem.loadGame().player.lifeNumber)).toBe(1);
  expect(await page.evaluate(() => window.__VKLD_APP__.confirmReincarnation())).toBe(false);
  await expect(page.locator('#reincarnate-modal')).toBeVisible();
  await page.evaluate(() => { Storage.prototype.setItem = window.__testOriginalSetItem; });
  expect(await page.evaluate(() => window.__VKLD_APP__.confirmReincarnation())).toBe(true);
  expect(await page.evaluate(() => window.SaveSystem.loadGame().player.lifeNumber)).toBe(2);
  await expect(page.locator('#reincarnate-modal')).toBeHidden();
});

test('index.html runs directly from disk without a web server', async ({ page }) => {
  const entry = pathToFileURL(path.resolve(__dirname, '..', '..', 'index.html')).href;
  await page.goto(entry);
  await page.waitForFunction(() => window.__VKLD_APP__?.getState().gameState === 'START');
  expect(await page.evaluate(() => window.Assets.failed)).toEqual([]);
  await page.evaluate(() => window.__VKLD_APP__.startNewGame());
  expect(await page.evaluate(() => window.__VKLD_APP__.saveCurrentRun(true))).toBe(true);
  await page.reload();
  await page.waitForFunction(() => window.__VKLD_APP__?.getState().gameState === 'START');
  expect(await page.evaluate(() => window.SaveSystem.hasSave())).toBe(true);
});
