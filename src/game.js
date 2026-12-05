(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const pCanvas = document.getElementById("portraitCanvas");
  const pCtx = pCanvas.getContext("2d");
  const spCanvas = document.getElementById("statusPortraitCanvas");
  const spCtx = spCanvas ? spCanvas.getContext("2d") : null;
  const npcCanvas = document.getElementById("npcPortraitCanvas");
  const npcCtx = npcCanvas ? npcCanvas.getContext("2d") : null;
  const mCanvas = document.getElementById("minimapCanvas");
  const mCtx = mCanvas.getContext("2d");

  const dom = {
    stageBadge: document.getElementById("stage-badge"),
    realmName: document.getElementById("realm-name"),
    lifespanText: document.getElementById("lifespan-text"),
    slotBadgeHud: document.getElementById("slot-badge-hud"),
    lifeCounter: document.getElementById("life-counter"),
    btnMuteHud: document.getElementById("btn-mute-hud"),
    hpFill: document.getElementById("hp-fill"),
    hpVal: document.getElementById("hp-val"),
    qiFill: document.getElementById("qi-fill"),
    qiVal: document.getElementById("qi-val"),
    expFill: document.getElementById("exp-fill"),
    expVal: document.getElementById("exp-val"),
    btnBreakthrough: document.getElementById("btn-breakthrough"),
    biomeBanner: document.getElementById("biome-banner"),
    comboIndicator: document.getElementById("combo-indicator"),
    questPill: document.getElementById("quest-pill"),
    questPillText: document.getElementById("quest-pill-text"),
    artifactName: document.getElementById("artifact-name"),
    swordIcon: document.getElementById("sword-icon"),
    elemSlots: document.getElementById("elem-slots"),
    resonanceText: document.getElementById("resonance-text"),
    bossHud: document.getElementById("boss-hud"),
    bossHudName: document.getElementById("boss-hud-name"),
    bossHudSub: document.getElementById("boss-hud-sub"),
    bossHpFill: document.getElementById("boss-hp-fill"),
    cntHigh: document.getElementById("cnt-high"),
    cntNorm: document.getElementById("cnt-norm"),
    cntDmg: document.getElementById("cnt-dmg"),
    cntHerb: document.getElementById("cnt-herb"),
    cntOre: document.getElementById("cnt-ore"),
    cntNgodao: document.getElementById("cnt-ngodao"),
    saveToast: document.getElementById("save-toast"),
    mapFadeOverlay: document.getElementById("map-fade-overlay"),
    statusModal: document.getElementById("status-modal"),
    stAgeBadge: document.getElementById("st-age-badge"),
    stSkillDetail: document.getElementById("st-skill-detail"),
    stUltDetail: document.getElementById("st-ult-detail"),
    reincModal: document.getElementById("reincarnate-modal"),
    reincSummary: document.getElementById("reincarnate-summary"),
    npcModal: document.getElementById("village-npc-modal"),
    npcModalName: document.getElementById("npc-modal-name"),
    npcModalRole: document.getElementById("npc-modal-role"),
    npcModalSpeech: document.getElementById("npc-modal-speech"),
    npcResourceStrip: document.getElementById("npc-resource-strip"),
    npcModalBody: document.getElementById("npc-modal-body")
  };

  function setText(el, val) {
    const s = String(val);
    if (el && el._lastText !== s) {
      el._lastText = s;
      el.textContent = s;
    }
  }

  function setWidth(el, pct) {
    const s = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
    if (el && el._lastWidth !== s) {
      el._lastWidth = s;
      el.style.width = s;
    }
  }

  let gameState = "LOADING"; // LOADING | START | PLAYING | PAUSED | REINCARNATE
  let activePauseTab = "main"; // main | dao | achv
  let statusOpen = false;
  let npcModalOpen = false;
  let worldMapOpen = false;
  let trialModalOpen = false;
  let hoaThanModalOpen = false;
  let tombChoiceOpen = false;
  let confirmReincOpen = false;
  let saveIoOpen = false;
  let activeNpcId = "nghi_su";
  let selectedStartGender = "male";
  let selectedStartHair = "dao_bun";
  let selectedStartFace = "auto";
  let selectedReincGender = "male";
  let selectedReincFace = "auto";
  let selectedReincHair = "dao_bun";
  let pendingReincarnation = null;
  let pendingTombRef = null;
  let world, player, arrays, forge, meridian, village;
  let enemies = [], drops = [], particles = [], floatTexts = [], vfxList = [];
  let lightningBolts = [], skillZones = [], projectiles = [], enemyProjectiles = [], fallingSwords = [], tribulationRings = [];
  let mapEnemiesCache = {};
  let portalCooldown = 0, shrineHealCooldown = 0, portalBlockMsgTimer = 0;
  let mapTransition = null;
  let inventory = {
    highMats: 0, normMats: 0, dmgMats: 0, herbs: 0, ores: 0, refineDust: 0,
    biomeMats: { wood: 0, ice: 0, fire: 0, thunder: 0 }
  };
  let chestItems = [];
  let activeSmithTab = "sword"; // sword | gear
  let smithCraftSet = "wanderer";
  let smithCraftSlot = "random";
  let smithSelectedRef = null; // { source: "equipped"|"bag"|"chest", id: string }
  let smithLockedAffixes = [];
  let fullBagToastTimer = 0;
  let ghubRenderAccum = 0;
  let codex = { monsters: {}, resonances: {}, gearSets: {} };
  let codexClaimed = {};
  let totalCommissions = 0;
  let highestTrialFloor = 0;
  let achievementsClaimed = {};
  let metaStats = {
    totalKills: 0, alphaKills: 0, tamMaKills: 0, perfectDodges: 0, extremeForges: 0,
    maxSingleHit: 0, tombsOpened: 0, gearEnhanced10: 0, trialsCleared: 0, condenseCount: 0
  };
  let trialState = { active: false, floor: 1, phase: "IDLE", wavePendingTimer: 0, totalSpawned: 0 };
  let dpsMeter = { events: [], totalDmg: 0, maxHit: 0, hits: 0, crits: 0, currentDps: 0 };
  let hazardTickTimer = 0, autoSaveTimer = 0, toastTimer = 0, tribulationTimer = 2.0;
  let keys = {}, mouse = { x: 0, y: 0 };
  let camera = {
    x: 0, y: 0,
    shakeTimer: 0, shakeMax: 100, shakeMag: 0,
    shakeDx: 0, shakeDy: 0, shakePhase: 0
  };
  let debugMode = false, lastTime = 0, elapsed = 0;
  let tamMaBoss = null;
  let tamMaArena = null;
  // 🧪 Phòng Thử Nghiệm (Sandbox): không ghi đè 3 Khe Lưu thật
  let sandboxMode = false;
  let sandboxReturnSlot = null;
  let sandboxOpts = { god: false, infQiCd: false, freeze: true, alpha: false, dummy: false, overRealm: false };

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  function triggerDirectionalShake(dx, dy, mag, durationMs = 110) {
    camera.shakeTimer = Math.max(camera.shakeTimer, durationMs);
    camera.shakeMax = Math.max(1, durationMs);
    camera.shakeMag = Math.max(camera.shakeMag, mag);
    camera.shakeDx = dx;
    camera.shakeDy = dy;
    camera.shakePhase = 0;
  }

  function showToast(msg) {
    if (!dom.saveToast) return;
    dom.saveToast.textContent = msg;
    dom.saveToast.classList.remove("hidden");
    toastTimer = 2.2;
  }

  function addFloatText(x, y, text, color = "#fff8e6", size = 13) {
    floatTexts.push({ x, y, text, color, size, life: 1.25, outlined: true });
  }

  // Số sát thương nảy vòng cung có trọng lực & viền mực đen (F16)
  function addDamageFloatText(x, y, text, color = "#fff8e6", size = 13, isCrit = false) {
    floatTexts.push({
      x: x + (Math.random() * 14 - 7),
      y,
      vx: (Math.random() - 0.5) * (isCrit ? 54 : 36),
      vy: isCrit ? -94 : -68,
      gravity: 165,
      text,
      color,
      size,
      life: isCrit ? 1.15 : 0.92,
      outlined: true
    });
  }

  function resetDpsMeter() {
    dpsMeter = { events: [], totalDmg: 0, maxHit: 0, hits: 0, crits: 0, currentDps: 0 };
  }

  function recordDamageDealt(dmg, isCrit = false) {
    const val = Math.max(0, Math.round(Number(dmg) || 0));
    if (val <= 0) return;
    if (val > (metaStats.maxSingleHit || 0)) {
      metaStats.maxSingleHit = val;
    }
    dpsMeter.totalDmg += val;
    dpsMeter.hits++;
    if (isCrit) dpsMeter.crits++;
    if (val > dpsMeter.maxHit) dpsMeter.maxHit = val;
    dpsMeter.events.push({ t: elapsed, dmg: val });
  }

  function updateDpsMeter(dt) {
    const cutoff = elapsed - 4.0;
    while (dpsMeter.events.length > 0 && dpsMeter.events[0].t < cutoff) {
      dpsMeter.events.shift();
    }
    if (dpsMeter.events.length === 0) {
      dpsMeter.currentDps = 0;
      return;
    }
    const sum = dpsMeter.events.reduce((s, e) => s + e.dmg, 0);
    const span = Math.max(1.0, elapsed - dpsMeter.events[0].t + 0.2);
    dpsMeter.currentDps = Math.round(sum / Math.min(4.0, span));
  }

  function recordGearInCodex(gearItem) {
    if (!gearItem || !gearItem.setId || !gearItem.slot) return;
    if (!codex.gearSets) codex.gearSets = {};
    if (!codex.gearSets[gearItem.setId]) codex.gearSets[gearItem.setId] = {};
    codex.gearSets[gearItem.setId][gearItem.slot] = true;
  }

  function syncOwnedGearToCodex() {
    if (player?.equippedGear) {
      for (const it of Object.values(player.equippedGear)) if (it) recordGearInCodex(it);
    }
    if (Array.isArray(player?.bagGear)) {
      for (const it of player.bagGear) if (it) recordGearInCodex(it);
    }
    if (Array.isArray(chestItems)) {
      for (const it of chestItems) if (it) recordGearInCodex(it);
    }
  }

  function spawnParticles(x, y, color = "#45f0df", count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 120;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        sz: 4 + Math.random() * 4,
        color,
        life: 0.45,
        maxLife: 0.45
      });
    }
  }

  function spawnElementVfx(x, y, frameIdx) {
    vfxList.push({ x, y, frame: frameIdx, age: 0, dur: 0.30 });
  }

  function getWeaponImpactVfxFrame() {
    if (!player || player.weaponSlots.length === 0) return 0;
    const mainElem = player.weaponSlots[0];
    return window.GAME_CONFIG.weaponBranches[mainElem]?.vfxFrame ?? 0;
  }

  function appendLootLog(quality, itemName) {
    const el = document.getElementById("loot-log");
    if (!el) return;
    const div = document.createElement("div");
    div.className = `log-row ${quality}`;
    const pre = quality === "high" ? "★ " : (quality === "damaged" ? "✖ " : "• ");
    div.textContent = pre + itemName;
    el.prepend(div);
    while (el.children.length > 5) el.removeChild(el.lastChild);
  }

  function creditMonsterLoot(loot, biomeId = null, bonusLife = 0) {
    if (!inventory.biomeMats) {
      inventory.biomeMats = { wood: 0, ice: 0, fire: 0, thunder: 0 };
    }
    if (loot.quality === "high") {
      inventory.highMats++;
      if (biomeId && biomeId in inventory.biomeMats) inventory.biomeMats[biomeId] += 2;
    } else if (loot.quality === "normal") {
      inventory.normMats++;
      if (biomeId && biomeId in inventory.biomeMats) inventory.biomeMats[biomeId] += 1;
    } else {
      inventory.dmgMats++;
    }
    if (bonusLife > 0 && player) {
      player.lifespan += bonusLife;
      player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
      addFloatText(player.x, player.y - 92, `✦ Huyết Sâm Vương: +${bonusLife} năm Thọ Nguyên!`, "#e6192e", 14);
    }
    appendLootLog(loot.quality, loot.item);
  }

  function maintainBiomePopulation(initial = false) {
    if (!world || world.isSafeZone() || world.currentMapId === "trial") {
      if (world?.isSafeZone()) enemies = [];
      return;
    }
    if (tamMaBoss && tamMaBoss.state !== "DEAD") return;
    enemies = enemies.filter(e => e.state !== "DEAD");

    const curMap = world.getCurrentMap();
    if (!curMap || !Array.isArray(curMap.monsters) || curMap.monsters.length === 0) return;

    const targetCount = 7;
    if (enemies.length >= targetCount) return;

    const hasAlpha = enemies.some(e => e.isAlpha);
    const needed = initial ? (targetCount - enemies.length) : Math.min(2, targetCount - enemies.length);
    for (let i = 0; i < needed; i++) {
      const mtype = curMap.monsters[(enemies.length + i) % curMap.monsters.length];
      let spot = null;
      for (let attempt = 0; attempt < 28; attempt++) {
        const cand = world.findClearSpot(120, 120, world.width - 240, world.height - 240, 26);
        const distPlayer = player ? Math.hypot(cand.x - player.x, cand.y - player.y) : 999;
        if (distPlayer >= (initial ? 210 : 320)) {
          spot = cand;
          break;
        }
      }
      if (spot) {
        const makeAlpha = !hasAlpha && i === needed - 1 && mtype !== "spirit_ginseng";
        enemies.push(new window.Enemy(mtype, spot.x, spot.y, curMap.tierMult || 1.0, makeAlpha));
      }
    }
  }

  function resolveEnemySeparation() {
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (a.state === "DEAD") continue;
      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j];
        if (b.state === "DEAD") continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.config.radius + b.config.radius) * 0.82;
        const dSq = dx * dx + dy * dy;
        if (dSq < minDist * minDist) {
          const d = Math.sqrt(dSq) || 0.01;
          const push = (minDist - d) * 0.5;
          const nx = dx / d, ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }
  }

  function selectStance(st) {
    if (!player) return;
    player.selectedStance = st;
  }

  function saveCurrentRun(silent = false, metaOverrides = null) {
    if (!player || !world || !arrays) return false;
    if (sandboxMode) {
      if (!silent) showToast("🧪 Phòng Thử Nghiệm không ghi đè Khe Lưu — 3 Khe của bạn vẫn an toàn!");
      return false;
    }
    if (trialState.active || world.currentMapId === "trial") {
      window.SaveSystem.saveMeta({
        daoName: player.daoName || undefined,
        refineDust: inventory.refineDust ?? 0,
        ngoDaoPoints: player.ngoDaoPoints || 0,
        daoTalents: player.daoTalents || {},
        highestRealm: player.realmIndex,
        totalLives: player.lifeNumber,
        totalCommissions,
        codex,
        codexClaimed,
        highestTrialFloor,
        achievementsClaimed,
        stats: metaStats
      });
      if (!silent) showToast("⚔ Đã lưu Đạo Quả & Kỷ Lục Vấn Đạo Đài (Rút Về Làng để lưu vị trí nhân vật)!");
      return false;
    }
    const res = player.getResonance();
    if (res && res.id) codex.resonances[res.id] = true;
    syncOwnedGearToCodex();

    const ok = window.SaveSystem.saveGame({
      elapsed,
      player,
      inventory,
      chestItems,
      metaOverrides,
      village,
      world,
      arrays,
      codex,
      codexClaimed,
      totalCommissions,
      highestTrialFloor,
      achievementsClaimed,
      stats: metaStats
    });
    if (!ok && !silent) {
      showToast("⚠ Không thể lưu: bộ nhớ trình duyệt đầy hoặc bị chặn. Hãy giải phóng bộ nhớ rồi lưu lại trước khi đóng trang.");
    } else if (ok && !silent) {
      if (window.Audio8Bit) window.Audio8Bit.play("craft");
      showToast(`💾 Đã lưu vào Khe #${window.SaveSystem.getActiveSlot()}!`);
    }
    return ok;
  }

  function notifyCommissionEvent(eventKind, payload = {}) {
    if (!village || !player) return;
    const readyComm = village.recordEvent(eventKind, payload);
    if (readyComm) {
      if (window.Audio8Bit) window.Audio8Bit.play("quest_done");
      addFloatText(player.x, player.y - 96, `📜 Xong Ủy Thác: ${readyComm.title}! (Về Nghị Sự Đình lĩnh thưởng)`, "#ffd647", 13);
      showToast(`📜 Đã hoàn tất "${readyComm.title}" — Về Nghị Sự Đình lĩnh thưởng!`);
    }
  }

  function resetTransientEffects() {
    enemies = [];
    drops = [];
    particles = [];
    floatTexts = [];
    vfxList = [];
    lightningBolts = [];
    skillZones = [];
    projectiles = [];
    enemyProjectiles = [];
    fallingSwords = [];
    tribulationRings = [];
    tamMaBoss = null;
    tamMaArena = null;
  }

  function snapCameraToPlayer() {
    if (!world || !player) return;
    camera.x = Math.max(0, Math.min(Math.max(0, world.width - canvas.width), player.x - canvas.width / 2));
    camera.y = Math.max(0, Math.min(Math.max(0, world.height - canvas.height), player.y - canvas.height / 2));
  }

  function commitMapSwap(targetMapId, targetX = null, targetY = null) {
    const destCfg = window.GAME_CONFIG.maps[targetMapId] || window.GAME_CONFIG.maps.village;
    const prevMapId = world.currentMapId;

    if (prevMapId && prevMapId !== "village" && prevMapId !== "trial") {
      mapEnemiesCache[prevMapId] = enemies.filter(e => e.state !== "DEAD" && e.type !== "tam_ma");
    }

    let totalRefund = 0;
    if (arrays && arrays.flags.length > 0) {
      for (const fl of arrays.flags) {
        const fCfg = window.GAME_CONFIG.arrayFlags.find(x => x.id === fl.type);
        totalRefund += Math.round((fCfg ? fCfg.qiCost : 12) * 0.5);
      }
      arrays.flags = [];
      arrays.polygons = [];
      if (player && totalRefund > 0) {
        player.qi = Math.min(player.maxQi, player.qi + totalRefund);
      }
    }

    world.loadMap(destCfg.id);
    drops = [];
    particles = [];
    vfxList = [];
    lightningBolts = [];
    skillZones = [];
    projectiles = [];
    enemyProjectiles = [];
    fallingSwords = [];
    tribulationRings = [];

    player.x = targetX !== null ? targetX : destCfg.spawnX;
    player.y = targetY !== null ? targetY : destCfg.spawnY;
    player.clamp();
    player.inSafeZone = !!destCfg.isSafeZone;
    player.inThunderBiome = (destCfg.id === "thunder");

    if (destCfg.isSafeZone || destCfg.id === "trial") {
      enemies = [];
    } else if (Array.isArray(mapEnemiesCache[destCfg.id]) && mapEnemiesCache[destCfg.id].length > 0) {
      enemies = mapEnemiesCache[destCfg.id].filter(e => e.state !== "DEAD");
      maintainBiomePopulation(false);
    } else {
      enemies = [];
      maintainBiomePopulation(true);
    }

    portalCooldown = 1.2;
    snapCameraToPlayer();
    if (window.Audio8Bit) {
      window.Audio8Bit.setBiome(destCfg.id);
      window.Audio8Bit.play("portal");
    }

    addFloatText(player.x, player.y - 72, `✦ ${destCfg.name}`, destCfg.accentColor || "#26c9ba", 15);
    if (totalRefund > 0) {
      addFloatText(player.x, player.y - 50, `Thu hồi Trận Kỳ (+${totalRefund} Linh Lực)`, "#0e7a72", 12);
    }
    if (gameState === "PLAYING" && destCfg.id !== "trial") saveCurrentRun(true);
    updateHUD();
  }

  function transitionToMap(targetMapId, targetX = null, targetY = null, immediate = false) {
    if (!world || !player || !window.GAME_CONFIG.maps[targetMapId]) return false;
    if (!immediate) {
      if (trialState.active) {
        if (portalBlockMsgTimer <= 0) {
          portalBlockMsgTimer = 1.6;
          addFloatText(player.x, player.y - 72, "⚔ Hãy dùng nút [🚪 Rút Về Làng] trên đỉnh màn hình nếu muốn rời Vấn Đạo Đài!", "#ffd647", 13);
        }
        return false;
      }
      if (forge && forge.active) {
        if (portalBlockMsgTimer <= 0) {
          portalBlockMsgTimer = 1.6;
          addFloatText(player.x, player.y - 72, "⚠ Hãy hoàn tất hoặc [Backspace] Thu Lò trước khi rời bản đồ!", "#c93112", 13);
        }
        return false;
      }
      if (tamMaBoss && tamMaBoss.state !== "DEAD") {
        if (portalBlockMsgTimer <= 0) {
          portalBlockMsgTimer = 1.6;
          addFloatText(player.x, player.y - 72, "⚠ Phải trảm diệt Tâm Ma trước khi rời bản đồ!", "#c91c14", 13);
        }
        return false;
      }
      if (mapTransition) return false;
      mapTransition = {
        phase: "out",
        timer: 0,
        halfDur: 0.125,
        targetMap: targetMapId,
        targetX,
        targetY
      };
      if (window.TouchControls) window.TouchControls.resetTouches();
      return true;
    }

    mapTransition = null;
    if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = "0";
    commitMapSwap(targetMapId, targetX, targetY);
    return true;
  }

  function applyLoadedData(data) {
    const meta = window.SaveSystem.loadMeta();
    codex = {
      monsters: { ...(meta.codex?.monsters || {}) },
      resonances: { ...(meta.codex?.resonances || {}) },
      gearSets: JSON.parse(JSON.stringify(meta.codex?.gearSets || {}))
    };
    codexClaimed = { ...(meta.codexClaimed || {}) };
    totalCommissions = Number(meta.totalCommissions) || 0;
    highestTrialFloor = Number(meta.highestTrialFloor) || 0;
    achievementsClaimed = { ...(meta.achievementsClaimed || {}) };
    metaStats = { ...metaStats, ...(meta.stats || {}) };
    chestItems = window.SaveSystem.loadChest();
    trialState = { active: false, floor: 1, phase: "IDLE", wavePendingTimer: 0, totalSpawned: 0 };

    const rawMapId = (data.currentMapId && window.GAME_CONFIG.maps[data.currentMapId]) ? data.currentMapId : "village";
    const startMap = rawMapId === "trial" ? "village" : rawMapId;
    mapEnemiesCache = {};
    world = new window.World(startMap);
    if (data.world?.mapObjects) world.restoreSavedMapObjects(data.world.mapObjects);
    if (data.world?.weather && startMap !== "village") world.weather = { ...world.weather, ...data.world.weather };

    const mapCfg = world.getCurrentMap();
    const px = (rawMapId === "trial" || !Number.isFinite(data.player.x)) ? mapCfg.spawnX : data.player.x;
    const py = (rawMapId === "trial" || !Number.isFinite(data.player.y)) ? mapCfg.spawnY : data.player.y;

    const loadedAppearance = window.CharVisuals
      ? window.CharVisuals.normalizeAppearance(data.player.appearance)
      : (data.player.appearance || {});
    player = new window.Player(px, py, {
      ...meta,
      gender: data.player.gender === "female" ? "female" : "male",
      appearance: loadedAppearance
    });
    const loadedScrolls = Array.isArray(data.player.scrolls) ? [...data.player.scrolls] : [];
    const loadedScrollLevels = {
      thanHanh: 0,
      thienCong: 0,
      tuLinh: 0,
      ...(data.player.scrollLevels || {})
    };
    for (const sId of loadedScrolls) {
      if (!loadedScrollLevels[sId]) loadedScrollLevels[sId] = 1;
    }
    const normalizedScrolls = Object.keys(loadedScrollLevels).filter(k => (loadedScrollLevels[k] || 0) > 0);

    const rawEq = data.player.equippedGear && typeof data.player.equippedGear === "object" ? data.player.equippedGear : {};
    const normEquipped = { helm: null, armor: null, gloves: null, cloak: null, boots: null, accessory: null };
    for (const k of Object.keys(normEquipped)) {
      if (rawEq[k] && typeof rawEq[k] === "object" && rawEq[k].slot) normEquipped[k] = rawEq[k];
    }
    const normBag = Array.isArray(data.player.bagGear) ? data.player.bagGear.filter(x => x && x.slot).slice(0, 24) : [];
    const bagUidSet = new Set(normBag.map(x => x.uid));
    const normInsured = Array.isArray(data.player.insuredGearIds)
      ? data.player.insuredGearIds.filter(id => bagUidSet.has(id)).slice(0, 2)
      : [];

    Object.assign(player, {
      daoName: data.player.daoName || meta.daoName || "",
      title: data.player.title || "",
      syncGearVisuals: data.player.syncGearVisuals !== false,
      equippedGear: normEquipped,
      bagGear: normBag,
      insuredGearIds: normInsured,
      autoSalvageMode: ["off", "common", "spirit"].includes(data.player.autoSalvageMode) ? data.player.autoSalvageMode : "off",
      thuLiemMode: !!data.player.thuLiemMode,
      quickBeltItem: data.player.quickBeltItem || "herb",
      goldenMeridianBonus: Number(data.player.goldenMeridianBonus) || 0,
      gender: data.player.gender === "female" ? "female" : "male",
      appearance: loadedAppearance,
      realmIndex: data.player.realmIndex || 0,
      exp: data.player.exp || 0,
      lifespan: data.player.lifespan ?? 60,
      maxLifespan: data.player.maxLifespan ?? 60,
      lifeNumber: data.player.lifeNumber || 1,
      weaponSlots: Array.isArray(data.player.weaponSlots) ? [...data.player.weaponSlots] : [],
      weaponOriginRealm: data.player.weaponOriginRealm || 0,
      selectedReforgeSlot: data.player.selectedReforgeSlot || 0,
      extremeForgeStacks: data.player.extremeForgeStacks || 0,
      weaponRefineLv: data.player.weaponRefineLv || 0,
      spiritDewTimer: data.player.spiritDewTimer ?? 0,
      luuBuffTimer: data.player.luuBuffTimer ?? 0,
      ngoDaoPoints: data.player.ngoDaoPoints ?? meta.ngoDaoPoints ?? 0,
      daoTalents: { ...meta.daoTalents, ...(data.player.daoTalents || {}) },
      scrolls: normalizedScrolls,
      scrollLevels: loadedScrollLevels,
      selectedStance: data.player.selectedStance || "slash",
      facingDir: data.player.facingDir || "DOWN",
      aimDir: data.player.facingDir || "DOWN",
      skillCooldown: data.player.skillCooldown || 0,
      ultimateCooldown: data.player.ultimateCooldown || 0
    });
    if (data.player.elixirs) {
      player.elixirs = { han: 0, luu: 0, pha: 0, tho: 0, linh_lo: 0, ...data.player.elixirs };
    }
    player.syncDerivedStats();
    player.hp = Math.max(1, Math.min(player.maxHp, data.player.hp ?? player.maxHp));
    player.qi = Math.max(0, Math.min(player.maxQi, data.player.qi ?? player.maxQi));
    player.inSafeZone = world.isSafeZone();
    player.clamp();

    inventory = {
      highMats: 0, normMats: 0, dmgMats: 0, herbs: 0, ores: 0,
      refineDust: meta.refineDust || 0,
      ...(data.inventory || {}),
      biomeMats: {
        wood: 0, ice: 0, fire: 0, thunder: 0,
        ...(data.inventory?.biomeMats || {})
      }
    };

    syncOwnedGearToCodex();

    village = new window.VillageSystem();
    village.initForRun(player, meta, data.village || null);
    npcModalOpen = false;
    dom.npcModal?.classList.add("hidden");

    arrays = new window.ArraySystem();
    if (Array.isArray(data.flags)) {
      arrays.flags = data.flags.map(f => ({ ...f }));
      arrays.rebuildArrays(player.getRealm().maxArrayFlags);
    }
    arrays.selectedIdx = data.selectedFlagIdx || 0;

    forge = new window.ForgeSystem();
    resetTransientEffects();
    mapTransition = null;
    portalCooldown = 1.2;
    if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = "0";
    elapsed = data.elapsed || 0;

    maintainBiomePopulation(true);
    selectStance(player.selectedStance);
    snapCameraToPlayer();
    updateHUD();
  }

  function initFreshRun(nextLifeNum = null, genderOverride = null) {
    const meta = window.SaveSystem.loadMeta();
    const chosenGender = genderOverride || selectedStartGender || "male";
    codex = {
      monsters: { ...(meta.codex?.monsters || {}) },
      resonances: { ...(meta.codex?.resonances || {}) },
      gearSets: JSON.parse(JSON.stringify(meta.codex?.gearSets || {}))
    };
    codexClaimed = { ...(meta.codexClaimed || {}) };
    totalCommissions = Number(meta.totalCommissions) || 0;
    highestTrialFloor = Number(meta.highestTrialFloor) || 0;
    achievementsClaimed = { ...(meta.achievementsClaimed || {}) };
    metaStats = {
      totalKills: 0, alphaKills: 0, tamMaKills: 0, perfectDodges: 0, extremeForges: 0,
      maxSingleHit: 0, tombsOpened: 0, gearEnhanced10: 0, trialsCleared: 0, condenseCount: 0,
      ...(meta.stats || {})
    };
    chestItems = window.SaveSystem.loadChest();
    trialState = { active: false, floor: 1, phase: "IDLE", wavePendingTimer: 0, totalSpawned: 0 };
    mapEnemiesCache = {};
    world = new window.World("village");
    const vCfg = window.GAME_CONFIG.maps.village;
    player = new window.Player(vCfg.spawnX, vCfg.spawnY, {
      ...meta,
      gender: chosenGender,
      appearance: { faceStyle: selectedStartFace, hairStyle: selectedStartHair }
    });
    player.gender = chosenGender === "female" ? "female" : "male";
    player.lifeNumber = nextLifeNum || Math.max(1, meta.totalLives || 1);
    player.inSafeZone = true;
    village = new window.VillageSystem();
    village.initForRun(player, meta, null);
    npcModalOpen = false;
    dom.npcModal?.classList.add("hidden");
    arrays = new window.ArraySystem();
    forge = new window.ForgeSystem();
    player.daoName = meta.daoName || "";
    inventory = {
      highMats: 0, normMats: 0, dmgMats: 0, herbs: 1, ores: 0,
      refineDust: meta.refineDust || 0,
      biomeMats: { wood: 0, ice: 0, fire: 0, thunder: 0 }
    };
    syncOwnedGearToCodex();
    resetTransientEffects();
    mapTransition = null;
    portalCooldown = 1.0;
    if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = "0";

    maintainBiomePopulation(true);
    selectStance("slash");
    snapCameraToPlayer();
    updateHUD();
  }

  function drawOriginalPortrait(targetCtx, w, h, ageTier = "young", expression = 0) {
    if (!targetCtx) return;
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.clearRect(0, 0, w, h);
    if (ageTier === "young") {
      const img = window.Assets?.get("expressions_8bit");
      const exprIdx = Math.max(0, Math.min(5, Math.floor(expression || 0)));
      if (img) {
        targetCtx.drawImage(img, exprIdx * 48, 0, 48, 48, 0, 0, w, h);
        return;
      }
    }
    const stageImg = window.Assets?.get("stages_8bit");
    if (stageImg) {
      const idx = ageTier === "elder" ? 2 : (ageTier === "middle" ? 1 : 0);
      targetCtx.drawImage(stageImg, idx * 48, 0, 48, 48, 0, 0, w, h);
    }
  }

  function renderGenderPreviews() {
    if (!window.CharVisuals) return;
    const t = performance.now() * 0.001;
    const startPairs = [
      ["startMalePreview", "male"],
      ["startFemalePreview", "female"]
    ];
    for (const [id, g] of startPairs) {
      const cnv = document.getElementById(id);
      if (!cnv) continue;
      const gCtx = cnv.getContext("2d");
      window.CharVisuals.drawPortrait(gCtx, cnv.width, cnv.height, {
        gender: g,
        ageTier: "young",
        realmIndex: 0,
        mood: "calm",
        appearance: {
          faceStyle: g === selectedStartGender ? selectedStartFace : "auto",
          hairStyle: selectedStartHair
        },
        timeSec: t
      });
    }

    const baseReincApp = pendingReincarnation?.prevAppearance || player?.appearance || {};
    const reincPairs = [
      ["reincMaleCanvas", "male"],
      ["reincFemaleCanvas", "female"]
    ];
    for (const [id, g] of reincPairs) {
      const cnv = document.getElementById(id);
      if (!cnv) continue;
      const gCtx = cnv.getContext("2d");
      const candFace = g === selectedReincGender ? selectedReincFace : baseReincApp.faceStyle;
      const validFace = (candFace && window.CharVisuals.FACE_PRESETS?.[candFace]?.gender === g) ? candFace : "auto";
      window.CharVisuals.drawPortrait(gCtx, cnv.width, cnv.height, {
        gender: g,
        ageTier: "young",
        realmIndex: 0,
        mood: "calm",
        appearance: {
          ...baseReincApp,
          faceStyle: validFace,
          hairStyle: selectedReincHair || baseReincApp.hairStyle || "dao_bun"
        },
        timeSec: t
      });
    }

    const faceBtn = document.getElementById("btn-start-face");
    if (faceBtn) {
      faceBtn.textContent = `😊 Mặt: ${window.CharVisuals.getFaceLabel(selectedStartGender, selectedStartFace)}`;
    }
    const hairBtn = document.getElementById("btn-start-hair");
    if (hairBtn) {
      hairBtn.textContent = `💇 Tóc: ${window.CharVisuals.getOptionLabel("hairStyle", selectedStartHair)}`;
    }

    const rFaceBtn = document.getElementById("btn-reinc-face");
    if (rFaceBtn) {
      rFaceBtn.textContent = `😊 Mặt: ${window.CharVisuals.getFaceLabel(selectedReincGender, selectedReincFace)}`;
    }
    const rHairBtn = document.getElementById("btn-reinc-hair");
    if (rHairBtn) {
      rHairBtn.textContent = `💇 Tóc: ${window.CharVisuals.getOptionLabel("hairStyle", selectedReincHair)}`;
    }
  }

  function setReincGenderChoice(g) {
    const nextG = g === "female" ? "female" : "male";
    if (nextG !== selectedReincGender) {
      selectedReincGender = nextG;
      if (
        selectedReincFace &&
        selectedReincFace !== "auto" &&
        window.CharVisuals?.FACE_PRESETS?.[selectedReincFace] &&
        window.CharVisuals.FACE_PRESETS[selectedReincFace].gender !== selectedReincGender
      ) {
        selectedReincFace = "auto";
      }
    }
    document.querySelectorAll(".gender-card[data-reinc-gender]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.reincGender === selectedReincGender);
    });
    renderGenderPreviews();
  }

  function setStartGenderChoice(g) {
    const nextG = g === "female" ? "female" : "male";
    if (nextG !== selectedStartGender) {
      selectedStartGender = nextG;
      selectedStartFace = "auto";
    }
    document.querySelectorAll(".sg-pill[data-start-gender]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.startGender === selectedStartGender);
    });
    renderGenderPreviews();
  }

  // Luân Hồi Nguyên Tử (F1): Khởi tạo & ghi ngay trạng thái Kiếp Mới vào localStorage trước khi mở #reincarnate-modal
  // để F5 tải lại trang lúc đang ở màn hình Luân Hồi tuyệt đối không thể nhân bản trang bị / Cổ Mộ / Tinh Thiết!
  function triggerReincarnation(reason = "Thọ Nguyên đã tận!") {
    if (gameState === "REINCARNATE") return;
    if (sandboxMode) {
      player.hp = player.maxHp;
      player.qi = player.maxQi;
      if (player.lifespan <= 1) player.lifespan = Math.max(10, player.maxLifespan * 0.9);
      player.invulnTimer = 1200;
      if (tamMaBoss) { tamMaBoss.state = "DEAD"; tamMaBoss = null; tamMaArena = null; tribulationRings = []; enemyProjectiles = []; }
      spawnParticles(player.x, player.y - 22, "#45f0df", 24);
      addFloatText(player.x, player.y - 80, `🧪 ${reason} → Hồi sinh tại chỗ (Phòng Thử Nghiệm)`, "#0c7d74", 14);
      return;
    }

    closeAllFloatingModals();
    if (meridian && meridian.active) meridian.cancel();
    trialState.active = false;
    document.getElementById("trial-hud-banner")?.classList.add("hidden");
    document.getElementById("pause-modal")?.classList.add("hidden");
    document.getElementById("ascension-modal")?.classList.add("hidden");

    const fallenMapId = world.currentMapId;
    const fallenX = Math.round(player.x);
    const fallenY = Math.round(player.y);
    const prevGender = player.gender || "male";
    const prevGenderLabel = player.getGenderLabel();
    const prevRealmName = player.getRealm().name;
    const prevRobeName = player.getRobeName();
    const prevRealmIndex = player.realmIndex;
    const prevRefineLv = player.weaponRefineLv || 0;
    const prevExtremeStacks = player.extremeForgeStacks || 0;
    const prevScrollDisplay = player.getScrollDisplayList();
    const prevAppearance = { ...(player.appearance || {}) };
    const prevTitle = player.title || "";
    const prevDao = player.ngoDaoPoints || 0;
    const prevTalents = { ...(player.daoTalents || {}) };
    const prevDaoName = player.daoName || "";
    const endedLife = player.lifeNumber;
    const nextLife = endedLife + 1;

    const gearReinc = window.EquipmentSystem
      ? window.EquipmentSystem.processReincarnationGear(player, chestItems)
      : { nextChest: chestItems, equippedForTomb: [], movedLockedCount: 0, salvagedCount: 0, dustGained: 0 };
    chestItems = gearReinc.nextChest;
    let nextRefineDust = (inventory.refineDust || 0) + (gearReinc.dustGained || 0);

    const guardElem = (arrays && arrays.getDominantElem()) || player.weaponSlots[0] || "wood";
    world.lastEvictedTomb = null;
    const leftTomb = world.addPastLifeTomb(
      fallenX,
      fallenY,
      player.weaponSlots,
      prevRealmIndex,
      prevRealmName,
      endedLife,
      player.exp,
      guardElem,
      fallenMapId,
      {
        weaponRefineLv: prevRefineLv,
        extremeForgeStacks: prevExtremeStacks,
        deferSave: true,
        scrollLevels: { ...(player.scrollLevels || {}) },
        equippedGear: gearReinc.equippedForTomb
      }
    );

    // Nếu cả 3 Cổ Mộ cũ đều chưa mở và mộ cổ nhất bị đẩy ra, cứu hộ Bảo Giáp trong mộ đó về Rương / Tinh Thiết (F2)
    let rescuedFromOldTomb = 0;
    if (world.lastEvictedTomb && !world.lastEvictedTomb.opened && Array.isArray(world.lastEvictedTomb.equippedGear)) {
      const maxC = window.EquipmentSystem?.MAX_CHEST_SLOTS || 40;
      for (const oldG of world.lastEvictedTomb.equippedGear) {
        if (!oldG || !oldG.slot) continue;
        if (chestItems.length < maxC) {
          chestItems.push(oldG);
          rescuedFromOldTomb++;
        } else if (window.EquipmentSystem) {
          nextRefineDust += window.EquipmentSystem.getSalvageValue(oldG);
        }
      }
      world.lastEvictedTomb = null;
    }
    const createdTomb = leftTomb && world.tombs.length ? world.tombs[world.tombs.length - 1] : null;
    const tombX = createdTomb ? createdTomb.x : fallenX;
    const tombY = createdTomb ? createdTomb.y : fallenY;

    if (window.Audio8Bit) window.Audio8Bit.play("reincarnate");

    // Khởi tạo ngay trạng thái Kiếp Mới tại Làng Tán Tu và ghi xuống localStorage (F1 Atomic Persistence)
    mapEnemiesCache = {};
    world.loadMap("village");
    const vCfg = window.GAME_CONFIG.maps.village;
    selectedReincGender = prevGender;
    selectedReincFace = prevAppearance.faceStyle || "auto";
    selectedReincHair = prevAppearance.hairStyle || "dao_bun";

    player = new window.Player(vCfg.spawnX, vCfg.spawnY, {
      daoName: prevDaoName,
      ngoDaoPoints: prevDao,
      daoTalents: prevTalents,
      gender: selectedReincGender,
      appearance: prevAppearance
    });
    player.gender = selectedReincGender;
    player.title = prevTitle;
    player.lifeNumber = nextLife;
    player.inSafeZone = true;

    inventory = {
      highMats: 0, normMats: 0, dmgMats: 0, herbs: 1, ores: 0,
      refineDust: nextRefineDust,
      biomeMats: { wood: 0, ice: 0, fire: 0, thunder: 0 }
    };

    const reincarnationMeta = {
      daoName: prevDaoName,
      refineDust: nextRefineDust,
      ngoDaoPoints: prevDao,
      daoTalents: prevTalents,
      highestRealm: prevRealmIndex,
      totalLives: nextLife,
      totalCommissions,
      codex,
      codexClaimed,
      highestTrialFloor,
      achievementsClaimed,
      stats: metaStats
    };

    const curMeta = { ...window.SaveSystem.loadMeta(), ...reincarnationMeta };
    village = new window.VillageSystem();
    village.initForRun(player, curMeta, null);
    arrays.flags = [];
    arrays.polygons = [];
    resetTransientEffects();
    forge.active = false;
    forge.hazardRings = [];
    portalCooldown = 1.2;
    selectStance("slash");
    snapCameraToPlayer();

    // Lưu nguyên tử ngay lập tức!
    const reincarnationSaved = saveCurrentRun(true, reincarnationMeta);

    const mName = window.GAME_CONFIG.maps[fallenMapId]?.shortName || fallenMapId;
    const sealedRefine = prevRefineLv > 0 ? ` • Kiếm [Tôi +${prevRefineLv}]` : "";
    const sealedExtreme = prevExtremeStacks > 0 ? ` • Cực Hỏa x${prevExtremeStacks}` : "";
    const sealedScrollTxt = prevScrollDisplay.length ? ` • ${prevScrollDisplay.length} Công Pháp` : "";
    const sealedGearTxt = gearReinc.equippedForTomb.length ? ` • ${gearReinc.equippedForTomb.length} Bảo Giáp` : "";
    pendingReincarnation = {
      reason,
      fallenMapId,
      mName,
      leftTomb,
      prevAppearance,
      endedLife,
      nextLife,
      metaOverrides: reincarnationMeta
    };

    setReincGenderChoice(prevGender);
    renderGenderPreviews();

    if (dom.reincSummary) {
      dom.reincSummary.innerHTML = `
        <p><b>• Nhân duyên khép lại:</b> ${reason}</p>
        <p><b>• Kiếp thứ #${endedLife}:</b> ${prevGenderLabel} • Cảnh giới <b>${prevRealmName}</b> (${prevRobeName})</p>
        <p><b>• Di tích Cổ Mộ:</b> ${leftTomb ? `Đã lập tại <b>${mName}</b> (${tombX}, ${tombY})${sealedRefine}${sealedExtreme}${sealedScrollTxt}${sealedGearTxt}` : "Chưa đủ tu vi/pháp bảo hoặc tọa hóa tại vùng an toàn nên không lập Cổ Mộ"}</p>
        <p><b>• Linh Khố &amp; Bảo Hộ:</b> Bảo toàn <b>${chestItems.length}/${window.EquipmentSystem?.MAX_CHEST_SLOTS || 40}</b> món trong Rương${gearReinc.movedLockedCount ? ` (+${gearReinc.movedLockedCount} món ☯ Bảo Hộ từ Túi)` : ""}${rescuedFromOldTomb ? ` (+${rescuedFromOldTomb} món cứu từ mộ cổ)` : ""}${gearReinc.dustGained ? ` • Hóa giải đồ lẻ: <b>+${gearReinc.dustGained} ⚙ Tinh Thiết</b>` : ""}</p>
        <p><b>• Đạo Quả kế thừa sang Kiếp #${nextLife}:</b> <b>${prevDao} ☯ Điểm Ngộ Đạo</b> • <b>${nextRefineDust} ⚙ Tinh Thiết</b></p>
        ${reincarnationSaved ? "" : "<p><b>⚠ Bộ nhớ đầy hoặc bị chặn: kiếp mới CHƯA được lưu. Hãy giải phóng bộ nhớ rồi xác nhận để thử lưu lại; đừng đóng/tải lại trang.</b></p>"}
      `;
    }

    keys = {};
    if (dom.bossHud) dom.bossHud.classList.add("hidden");
    if (window.TouchControls) window.TouchControls.resetTouches();
    gameState = "REINCARNATE";
    if (dom.reincModal) dom.reincModal.classList.remove("hidden");
    syncTouchUI();
    updateHUD();
  }

  function confirmReincarnation(genderChoice = null) {
    if (!pendingReincarnation || !player) return false;
    const chosenGender = (genderChoice || selectedReincGender) === "female" ? "female" : "male";
    const { reason, mName, leftTomb, prevAppearance, nextLife, metaOverrides } = pendingReincarnation;
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");

    const nextAppearance = {
      ...(prevAppearance || {}),
      faceStyle: selectedReincFace || "auto",
      hairStyle: selectedReincHair || prevAppearance?.hairStyle || "dao_bun"
    };
    if (
      nextAppearance.faceStyle &&
      nextAppearance.faceStyle !== "auto" &&
      window.CharVisuals?.FACE_PRESETS?.[nextAppearance.faceStyle] &&
      window.CharVisuals.FACE_PRESETS[nextAppearance.faceStyle].gender !== chosenGender
    ) {
      nextAppearance.faceStyle = "auto";
    }

    player.gender = chosenGender;
    player.appearance = window.CharVisuals
      ? window.CharVisuals.normalizeAppearance(nextAppearance)
      : nextAppearance;
    player.syncDerivedStats();
    player.hp = player.maxHp;
    player.qi = player.maxQi;

    if (!saveCurrentRun(true, metaOverrides)) {
      showToast("⚠ Kiếp mới chưa được lưu: hãy giải phóng bộ nhớ rồi xác nhận lại, đừng đóng/tải lại trang.");
      return false;
    }
    pendingReincarnation = null;
    if (dom.reincModal) dom.reincModal.classList.add("hidden");
    gameState = "PLAYING";
    selectStance("slash");
    snapCameraToPlayer();
    syncTouchUI();
    updateHUD();
    addFloatText(player.x, player.y - 74, `${reason} Tái sinh tại Làng Tán Tu (${player.getGenderLabel()} • Kiếp #${nextLife})!`, "#0c7d74", 15);
    if (leftTomb) {
      addFloatText(player.x, player.y - 52, `Cổ Mộ Kiếp #${nextLife - 1} đã lưu tại ${mName}!`, "#a8241d", 13);
    }
    return true;
  }

  function spawnTamMa(isAscension = false) {
    let tx = Math.min(window.GAME_CONFIG.worldWidth - 110, player.x + 150);
    let ty = player.y;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const cx = player.x + Math.cos(ang) * 155;
      const cy = player.y + Math.sin(ang) * 135;
      if (world.isPositionClear(cx, cy, 28, true)) {
        tx = cx; ty = cy;
        break;
      }
    }

    tamMaBoss = new window.Enemy("tam_ma", tx, ty, 1.0);
    const daoPow = window.EquipmentSystem?.getDaoProfile(player, codex, totalCommissions)?.daoPower || 150;
    const expectedPow = [135, 290, 520, 880, 1400][player.realmIndex] || 150;
    const softScale = Math.min(2.15, 1 + Math.max(0, daoPow - expectedPow) / 1450);
    const rMult = player.getRealm().dmgMult * softScale;
    tamMaBoss.isAscensionBoss = !!isAscension;
    tamMaBoss.maxHp = Math.round((isAscension ? 360 : 220) * rMult);
    tamMaBoss.hp = tamMaBoss.maxHp;
    tamMaBoss.attackDamage = Math.round((isAscension ? 22 : 18) * Math.min(player.getRealm().dmgMult * 1.45, rMult));
    tamMaBoss.copiedElements = player.weaponSlots.length > 0 ? [...player.weaponSlots] : ["fire"];
    tamMaBoss.mirrorSpec = {
      gender: player.gender || "male",
      ageTier: player.getAgeTier(),
      realmIndex: player.realmIndex,
      appearance: player.getEffectiveAppearance ? player.getEffectiveAppearance() : { ...(player.appearance || {}) }
    };

    tamMaArena = {
      x: Math.max(250, Math.min(world.width - 250, Math.round((player.x + tx) * 0.5))),
      y: Math.max(250, Math.min(world.height - 250, Math.round((player.y + ty) * 0.5))),
      radius: isAscension ? 255 : 230
    };
    tribulationTimer = 1.8;

    if (player.state === "MEDITATING") player.state = "IDLE";
    enemies.push(tamMaBoss);
    if (window.Audio8Bit) window.Audio8Bit.play("tamma_spawn");
    spawnParticles(tx, ty - 24, "#ff2a2a", 32);
    addFloatText(
      player.x, player.y - 86,
      isAscension
        ? "⚡ CỬU TRÙNG THIÊN KIẾP & TÂM MA BẢN THỂ 2.0 GIÁNG LÂM!"
        : "⚔ TÂM MA PHẢN CHIẾU XUẤT HIỆN! TRẢM BẢN SAO TRONG KẾT GIỚI!",
      "#c91c14", 15
    );
  }

  // Trung Niên: Chấn Khí Gom Trận (hút quái quanh 170px dồn về tâm Trận Pháp gần nhất)
  function emitMiddleAgePullPulse() {
    let targetX = player.x;
    let targetY = player.y;
    if (arrays && arrays.polygons.length > 0) {
      const nearestPoly = [...arrays.polygons].sort(
        (a, b) => Math.hypot(a.cx - player.x, a.cy - player.y) - Math.hypot(b.cx - player.x, b.cy - player.y)
      )[0];
      targetX = nearestPoly.cx;
      targetY = nearestPoly.cy;
    } else {
      const v = player.getDirectionVector(player.aimDir || player.facingDir);
      targetX = player.x + v.dx * 65;
      targetY = player.y + v.dy * 65;
    }

    skillZones.push({ type: "none", x: targetX, y: targetY, r: 150, life: 0.55, maxLife: 0.55 });
    for (const e of enemies) {
      if (e.state === "DEAD") continue;
      if (Math.hypot(e.x - player.x, e.y - player.y) <= 175) {
        const dx = targetX - e.x, dy = targetY - e.y, d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * Math.min(44, d * 0.55);
        e.y += (dy / d) * Math.min(44, d * 0.55);
      }
    }
    addFloatText(player.x, player.y - 68, "☯ Chấn Khí Gom Trận!", "#0e7a72", 12);
  }

  function applyWeaponImpactAndElements(target, hb, impactX, impactY) {
    if (player.weaponSlots.length === 0) {
      spawnElementVfx(impactX, impactY, 0);
      return;
    }

    const uniq = [...new Set(player.weaponSlots)];
    const overMult = hb.overPenalty || 1.0;

    for (const elem of uniq) {
      if (elem === "wood") {
        spawnElementVfx(impactX, impactY, 1);
        if (target.state !== "DEAD") {
          const wood4Bonus = player.getGearStats().specials?.wood_4 ? 0.5 : 0;
          target.rootTimer = Math.max(target.rootTimer, (1.2 + wood4Bonus) * overMult);
          target.applyDot(Math.max(2, Math.round(6 * player.getRealm().dmgMult * overMult)), 2.5, "wood");
        }
      } else if (elem === "ice") {
        spawnElementVfx(impactX, impactY, 2);
        if (target.state !== "DEAD") {
          target.slowTimer = Math.max(target.slowTimer, 2.2 * overMult);
        }
      } else if (elem === "fire") {
        spawnElementVfx(impactX, impactY, 3);
        const splashDmg = Math.max(2, Math.round(hb.damage * 0.35 * overMult));
        for (const other of enemies) {
          if (other === target || other.state === "DEAD") continue;
          if (Math.hypot(other.x - target.x, other.y - target.y) <= 72) {
            const sRes = other.takeDamage(splashDmg, null, 25, "fire");
            if (sRes) {
              addFloatText(other.x, other.y - 44, `${sRes.damage}`, "#ff6624", 11);
              if (sRes.killed) handleEnemyDeath(other, sRes);
            }
          }
        }
      } else if (elem === "thunder") {
        spawnElementVfx(impactX, impactY, 0);
        if (target.state !== "DEAD") {
          target.hitstopTimer = Math.max(target.hitstopTimer, Math.round(190 * overMult));
        }
        let nearest = null, bestD = 140;
        for (const other of enemies) {
          if (other === target || other.state === "DEAD") continue;
          const d = Math.hypot(other.x - target.x, other.y - target.y);
          if (d <= bestD) { bestD = d; nearest = other; }
        }
        if (nearest) {
          const chainDmg = Math.max(2, Math.round(hb.damage * 0.45 * overMult));
          lightningBolts.push({ x1: target.x, y1: target.y - 22, x2: nearest.x, y2: nearest.y - 22, life: 0.22 });
          const cRes = nearest.takeDamage(chainDmg, null, 40, "thunder");
          if (cRes) {
            addFloatText(nearest.x, nearest.y - 46, `${cRes.damage}⚡`, "#c26bff", 12);
            if (cRes.killed) handleEnemyDeath(nearest, cRes);
          }
        }
      }
    }
  }

  // Kỹ năng Chủ Động Chuột Phải: Tự tiến hóa lên 6 Tuyệt Kỹ Hợp Bích 2 Hệ khi có Cộng Hưởng (Nhóm 4.1)!
  function castRightClickSkill(wx = null, wy = null) {
    if (!player || gameState !== "PLAYING" || (meridian && meridian.active)) {
      return { ok: false, reason: "Không thể thi triển lúc này!" };
    }

    if (wx === null || wy === null) {
      const vec = player.getDirectionVector(player.aimDir || player.facingDir);
      let autoTarget = null;
      let bestDist = 205;
      for (const e of enemies) {
        if (e.state === "DEAD") continue;
        const edx = e.x - player.x, edy = e.y - player.y;
        const ed = Math.hypot(edx, edy);
        if (ed <= bestDist && (ed < 56 || (edx * vec.dx + edy * vec.dy) / (ed || 1) >= 0.25)) {
          bestDist = ed;
          autoTarget = e;
        }
      }
      if (autoTarget) {
        wx = autoTarget.x;
        wy = autoTarget.y;
      } else {
        wx = player.x + vec.dx * 150;
        wy = player.y + vec.dy * 150;
      }
    }

    const castRes = player.triggerArtifactSkill(wx, wy);
    if (!castRes.ok) {
      if (window.Audio8Bit) window.Audio8Bit.play("skill_fail");
      addFloatText(player.x, player.y - 68, castRes.reason, "#b5281e", 12);
      return castRes;
    }
    player.triggerCastPose(0.38);

    const elem = castRes.elem;
    const resonance = castRes.resonance;
    const overMult = castRes.overPenalty || 1.0;
    const dmgScale = player.computeBaseSwordDamage(1) * overMult * (1 + (player.getGearStats().skillDmgPct || 0) * 0.01);

    const dx = wx - player.x;
    const dy = wy - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    let hitCount = 0;

    // 1. NẾU CÓ CỘNG HƯỞNG LAI 2 HỆ -> THI TRIỂN TUYỆT KỸ HỢP BÍCH 2 HỆ!
    if (resonance && resonance.id) {
      codex.resonances[resonance.id] = true;
      const range = Math.min(dist, 200);
      const tx = Math.max(40, Math.min(world.width - 40, player.x + nx * range));
      const ty = Math.max(48, Math.min(world.height - 32, player.y + ny * range));
      const radius = 165;
      const hybridDmg = Math.max(12, Math.round(62 * dmgScale));

      triggerDirectionalShake(nx, ny, 7.2, 210);
      addFloatText(tx, ty - 78, `✦ HỢP BÍCH: ${resonance.name.toUpperCase()}!`, resonance.color, 15);

      if (resonance.id === "fire+wood") {
        if (window.Audio8Bit) { window.Audio8Bit.play("skill_wood"); window.Audio8Bit.play("skill_fire"); }
        skillZones.push({ type: "wood", x: tx, y: ty, r: radius, life: 2.8, maxLife: 2.8 });
        skillZones.push({ type: "fire", x: tx, y: ty, r: radius * 0.78, life: 2.4, maxLife: 2.4 });
        spawnElementVfx(tx, ty - 16, 1);
        spawnElementVfx(tx, ty - 16, 3);
        for (const e of enemies) {
          if (e.state === "DEAD" || Math.hypot(e.x - tx, e.y - ty) > radius + e.config.radius) continue;
          hitCount++;
          e.rootTimer = Math.max(e.rootTimer, 2.8 * overMult);
          e.applyDot(Math.round(14 * dmgScale), 4.0, "fire");
          const rHit = e.takeDamage(hybridDmg, null, 80, "fire");
          spawnElementVfx(e.x, e.y - 20, 3);
          if (rHit && rHit.killed) handleEnemyDeath(e, rHit);
        }
      } else if (resonance.id === "ice+thunder") {
        if (window.Audio8Bit) { window.Audio8Bit.play("skill_ice"); window.Audio8Bit.play("skill_thunder"); }
        skillZones.push({ type: "ice", x: tx, y: ty, r: radius, life: 2.4, maxLife: 2.4 });
        spawnElementVfx(tx, ty - 16, 2);
        for (const e of enemies) {
          if (e.state === "DEAD" || Math.hypot(e.x - tx, e.y - ty) > radius + e.config.radius) continue;
          hitCount++;
          e.rootTimer = Math.max(e.rootTimer, 2.0 * overMult);
          e.slowTimer = Math.max(e.slowTimer, 4.8 * overMult);
          lightningBolts.push({ x1: e.x, y1: e.y - 190, x2: e.x, y2: e.y - 16, life: 0.36 });
          const rHit = e.takeDamage(Math.round(hybridDmg * 1.15), "thrust", 420, "thunder");
          spawnElementVfx(e.x, e.y - 20, 0);
          if (rHit && rHit.killed) handleEnemyDeath(e, rHit);
        }
      } else if (resonance.id === "ice+wood") {
        if (window.Audio8Bit) { window.Audio8Bit.play("skill_ice"); window.Audio8Bit.play("skill_wood"); }
        skillZones.push({ type: "ice", x: tx, y: ty, r: radius, life: 2.6, maxLife: 2.6 });
        skillZones.push({ type: "wood", x: tx, y: ty, r: radius * 0.8, life: 2.6, maxLife: 2.6 });
        for (const e of enemies) {
          if (e.state === "DEAD" || Math.hypot(e.x - tx, e.y - ty) > radius + e.config.radius) continue;
          hitCount++;
          const edx = tx - e.x, edy = ty - e.y, ed = Math.hypot(edx, edy) || 1;
          e.x += (edx / ed) * Math.min(55, ed * 0.65);
          e.y += (edy / ed) * Math.min(55, ed * 0.65);
          e.rootTimer = Math.max(e.rootTimer, 2.8 * overMult);
          e.slowTimer = Math.max(e.slowTimer, 5.0 * overMult);
          e.applyDot(Math.round(12 * dmgScale), 4.0, "wood");
          const rHit = e.takeDamage(hybridDmg, "thrust", 260, "ice");
          spawnElementVfx(e.x, e.y - 18, 2);
          if (rHit && rHit.killed) handleEnemyDeath(e, rHit);
        }
      } else if (resonance.id === "fire+ice") {
        if (window.Audio8Bit) { window.Audio8Bit.play("skill_ice"); window.Audio8Bit.play("skill_fire"); }
        skillZones.push({ type: "ice", x: tx, y: ty, r: radius, life: 2.0, maxLife: 2.0 });
        skillZones.push({ type: "fire", x: tx, y: ty, r: radius * 0.68, life: 2.2, maxLife: 2.2 });
        for (const e of enemies) {
          if (e.state === "DEAD" || Math.hypot(e.x - tx, e.y - ty) > radius + e.config.radius) continue;
          hitCount++;
          const edx = e.x - tx, edy = e.y - ty, ed = Math.hypot(edx, edy) || 1;
          e.slowTimer = Math.max(e.slowTimer, 4.0 * overMult);
          e.applyKnockback(edx / ed, edy / ed, 225);
          const rHit = e.takeDamage(Math.round(hybridDmg * 1.2), "slam", 180, "fire");
          spawnElementVfx(e.x, e.y - 18, 3);
          if (rHit && rHit.killed) handleEnemyDeath(e, rHit);
        }
      } else if (resonance.id === "fire+thunder") {
        if (window.Audio8Bit) { window.Audio8Bit.play("skill_fire"); window.Audio8Bit.play("skill_thunder"); }
        skillZones.push({ type: "fire", x: tx, y: ty, r: radius, life: 2.4, maxLife: 2.4 });
        spawnElementVfx(tx, ty - 18, 3);
        for (const e of enemies) {
          if (e.state === "DEAD" || Math.hypot(e.x - tx, e.y - ty) > radius + 35) continue;
          hitCount++;
          lightningBolts.push({ x1: tx, y1: ty - 180, x2: e.x, y2: e.y - 18, life: 0.35 });
          e.applyDot(Math.round(12 * dmgScale), 3.5, "fire");
          const rHit = e.takeDamage(Math.round(hybridDmg * 1.15), "slam", 350, "thunder");
          spawnElementVfx(e.x, e.y - 18, 0);
          if (rHit && rHit.killed) handleEnemyDeath(e, rHit);
        }
      } else {
        // thunder+wood: Ất Mộc Thần Lôi
        if (window.Audio8Bit) { window.Audio8Bit.play("skill_wood"); window.Audio8Bit.play("skill_thunder"); }
        skillZones.push({ type: "wood", x: tx, y: ty, r: radius, life: 3.0, maxLife: 3.0 });
        let prevX = tx, prevY = ty - 16;
        for (const e of enemies) {
          if (e.state === "DEAD" || Math.hypot(e.x - tx, e.y - ty) > radius + 35) continue;
          hitCount++;
          e.rootTimer = Math.max(e.rootTimer, 3.0 * overMult);
          lightningBolts.push({ x1: prevX, y1: prevY, x2: e.x, y2: e.y - 18, life: 0.35 });
          prevX = e.x; prevY = e.y - 18;
          const rHit = e.takeDamage(hybridDmg, null, 380, "thunder");
          spawnElementVfx(e.x, e.y - 18, 0);
          if (rHit && rHit.killed) handleEnemyDeath(e, rHit);
        }
      }
      return { ok: true, elem, hybrid: resonance.id, hitCount, center: { x: tx, y: ty } };
    }

    // 2. KỸ NĂNG ĐƠN HỆ THEO NGUYÊN TỐ Ô 1
    if (elem === "wood") {
      const range = Math.min(dist, 205);
      const tx = Math.max(40, Math.min(world.width - 40, player.x + nx * range));
      const ty = Math.max(48, Math.min(world.height - 32, player.y + ny * range));
      const radius = 135;
      const baseDmg = Math.max(6, Math.round(34 * dmgScale));
      const dotDmg = Math.max(3, Math.round(11 * dmgScale));

      if (window.Audio8Bit) window.Audio8Bit.play("skill_wood");
      skillZones.push({ type: "wood", x: tx, y: ty, r: radius, life: 3.0, maxLife: 3.0 });
      spawnElementVfx(tx, ty - 14, 1);
      spawnParticles(tx, ty - 10, "#3bd655", 22);
      triggerDirectionalShake(nx, ny, 4.2, 130);
      addFloatText(tx, ty - 68, "🌿 ĐỘC ĐẰNG TRÓI HỒN!", "#1e7d32", 14);

      for (const e of enemies) {
        if (e.state === "DEAD") continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= radius + e.config.radius) {
          hitCount++;
          e.rootTimer = Math.max(e.rootTimer, 3.0 * overMult);
          e.applyDot(dotDmg, 4.0, "wood");
          const rHit = e.takeDamage(baseDmg, null, 55, "wood");
          if (rHit) {
            spawnElementVfx(e.x, e.y - 18, 1);
            addFloatText(e.x, e.y - 52, `${rHit.damage} (Trói Độc)`, "#248f36", 12);
            if (rHit.killed) handleEnemyDeath(e, rHit);
          }
        }
      }
      return { ok: true, elem, hitCount, center: { x: tx, y: ty } };
    }

    if (elem === "ice") {
      const shift = Math.min(dist, 55);
      const tx = Math.max(40, Math.min(world.width - 40, player.x + nx * shift));
      const ty = Math.max(48, Math.min(world.height - 32, player.y + ny * shift));
      const radius = 170;
      const baseDmg = Math.max(6, Math.round(38 * dmgScale));

      if (window.Audio8Bit) window.Audio8Bit.play("skill_ice");
      skillZones.push({ type: "ice", x: tx, y: ty, r: radius, life: 2.2, maxLife: 2.2 });
      spawnElementVfx(tx, ty - 16, 2);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        spawnElementVfx(tx + Math.cos(a) * 85, ty + Math.sin(a) * 65, 2);
      }
      spawnParticles(tx, ty - 14, "#6eeeff", 26);
      triggerDirectionalShake(0, 1, 5.0, 150);
      addFloatText(tx, ty - 74, "❄ BĂNG PHONG THIÊN LÝ!", "#0d7aa6", 14);

      for (const e of enemies) {
        if (e.state === "DEAD") continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= radius + e.config.radius) {
          hitCount++;
          e.rootTimer = Math.max(e.rootTimer, 1.8 * overMult);
          e.slowTimer = Math.max(e.slowTimer, 4.5 * overMult);
          const rHit = e.takeDamage(baseDmg, "thrust", Math.round(340 * overMult), "ice");
          if (rHit) {
            spawnElementVfx(e.x, e.y - 20, 2);
            addFloatText(e.x, e.y - 54, `${rHit.damage} (Đóng Băng)`, "#1385b8", 12);
            if (rHit.killed) handleEnemyDeath(e, rHit);
          }
        }
      }
      return { ok: true, elem, hitCount, center: { x: tx, y: ty } };
    }

    if (elem === "fire") {
      const range = Math.min(dist, 215);
      const tx = Math.max(40, Math.min(world.width - 40, player.x + nx * range));
      const ty = Math.max(48, Math.min(world.height - 32, player.y + ny * range));
      const radius = 145;
      const baseDmg = Math.max(10, Math.round(58 * dmgScale));
      const burnDmg = Math.max(4, Math.round(10 * dmgScale));

      if (window.Audio8Bit) window.Audio8Bit.play("skill_fire");
      skillZones.push({ type: "fire", x: tx, y: ty, r: radius, life: 2.4, maxLife: 2.4 });
      spawnElementVfx(tx, ty - 18, 3);
      spawnElementVfx(tx - 38, ty + 10, 3);
      spawnElementVfx(tx + 38, ty + 10, 3);
      spawnParticles(tx, ty - 16, "#ff681c", 32);
      triggerDirectionalShake(nx, ny, 7.6, 220);
      addFloatText(tx, ty - 76, "🔥 DUNG NHAM BẠO LIỆT!", "#c93112", 15);

      for (const obj of world.objects) {
        if (!obj.alive || !obj.destructible) continue;
        if (Math.hypot(obj.x - tx, obj.y - ty) <= radius) {
          const odx = obj.x - tx, ody = obj.y - ty, od = Math.hypot(odx, ody) || 1;
          const oRes = obj.takeDamage(baseDmg, "slam", odx / od, ody / od, 180, 60);
          if (oRes && oRes.destroyed && oRes.drop) {
            drops.push(new window.GroundDrop(obj.x, obj.y, oRes.drop));
          }
        }
      }

      for (const e of enemies) {
        if (e.state === "DEAD") continue;
        const edx = e.x - tx, edy = e.y - ty;
        const ed = Math.hypot(edx, edy);
        if (ed <= radius + e.config.radius) {
          hitCount++;
          const kLen = ed || 1;
          e.applyKnockback(edx / kLen, edy / kLen, 195);
          e.applyDot(burnDmg, 3.0, "fire");
          const rHit = e.takeDamage(baseDmg, "slam", 85, "fire");
          if (rHit) {
            spawnElementVfx(e.x, e.y - 20, 3);
            addFloatText(e.x, e.y - 56, `${rHit.damage}! (Dung Nham)`, "#d93c14", 13);
            if (rHit.killed) handleEnemyDeath(e, rHit);
          }
        }
      }
      return { ok: true, elem, hitCount, center: { x: tx, y: ty } };
    }

    if (elem === "thunder") {
      const searchRadius = 260;
      const baseDmg = Math.max(8, Math.round(46 * dmgScale));

      if (window.Audio8Bit) window.Audio8Bit.play("skill_thunder");
      triggerDirectionalShake(nx, ny, 6.2, 180);

      const candidates = enemies
        .filter(e => e.state !== "DEAD" && Math.hypot(e.x - player.x, e.y - player.y) <= searchRadius)
        .sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))
        .slice(0, 5);

      if (candidates.length === 0) {
        const range = Math.min(dist, 190);
        const tx = Math.max(40, Math.min(world.width - 40, player.x + nx * range));
        const ty = Math.max(48, Math.min(world.height - 32, player.y + ny * range));
        lightningBolts.push({ x1: tx, y1: ty - 190, x2: tx, y2: ty - 10, life: 0.32 });
        lightningBolts.push({ x1: player.x, y1: player.y - 26, x2: tx, y2: ty - 14, life: 0.28 });
        skillZones.push({ type: "thunder", x: tx, y: ty, r: 75, life: 1.4, maxLife: 1.4 });
        spawnElementVfx(tx, ty - 16, 0);
        spawnParticles(tx, ty - 14, "#d98cff", 18);
        addFloatText(tx, ty - 70, "⚡ CỬU TIÊU LẠC LÔI!", "#7b2cbf", 14);
        return { ok: true, elem, hitCount: 0, center: { x: tx, y: ty } };
      }

      let prevX = player.x;
      let prevY = player.y - 26;
      addFloatText(player.x, player.y - 78, `⚡ CỬU TIÊU LẠC LÔI (${candidates.length} Lôi Kích)!`, "#7b2cbf", 14);

      candidates.forEach((e, idx) => {
        hitCount++;
        const boltDmg = Math.max(5, Math.round(baseDmg * Math.pow(0.90, idx)));
        lightningBolts.push({ x1: e.x + (idx % 2 === 0 ? -14 : 14), y1: e.y - 185, x2: e.x, y2: e.y - 18, life: 0.34 });
        lightningBolts.push({ x1: prevX, y1: prevY, x2: e.x, y2: e.y - 20, life: 0.34 });
        skillZones.push({ type: "thunder", x: e.x, y: e.y, r: 48, life: 1.4, maxLife: 1.4 });
        prevX = e.x;
        prevY = e.y - 20;

        const rHit = e.takeDamage(boltDmg, null, Math.round(420 * overMult), "thunder");
        spawnElementVfx(e.x, e.y - 20, 0);
        spawnParticles(e.x, e.y - 20, "#d98cff", 12);
        if (rHit) {
          addFloatText(e.x, e.y - 54, `${rHit.damage}⚡`, "#8e34d9", 13);
          if (rHit.killed) handleEnemyDeath(e, rHit);
        }
      });
      return { ok: true, elem, hitCount, center: { x: candidates[0].x, y: candidates[0].y } };
    }

    const shift = Math.min(dist, 50);
    const tx = Math.max(40, Math.min(world.width - 40, player.x + nx * shift));
    const ty = Math.max(48, Math.min(world.height - 32, player.y + ny * shift));
    const radius = 120;
    const qiDmg = Math.max(6, Math.round(28 * dmgScale));

    if (window.Audio8Bit) window.Audio8Bit.play("skill_qi");
    skillZones.push({ type: "none", x: tx, y: ty, r: radius, life: 1.0, maxLife: 1.0 });
    spawnElementVfx(tx, ty - 16, 0);
    spawnParticles(tx, ty - 14, "#45f0df", 20);
    triggerDirectionalShake(nx, ny, 4.0, 120);
    addFloatText(player.x, player.y - 72, "✦ Chân Khí Chấn Kích! (Rèn Lò [R] để mở Tuyệt Kỹ Hệ)", "#0e7a72", 12);

    for (const e of enemies) {
      if (e.state === "DEAD") continue;
      const edx = e.x - tx, edy = e.y - ty, ed = Math.hypot(edx, edy);
      if (ed <= radius + e.config.radius) {
        hitCount++;
        const kLen = ed || 1;
        e.applyKnockback(edx / kLen, edy / kLen, 145);
        const rHit = e.takeDamage(qiDmg, null, 55);
        if (rHit) {
          spawnElementVfx(e.x, e.y - 18, 0);
          addFloatText(e.x, e.y - 50, `${rHit.damage}`, "#15998e", 12);
          if (rHit.killed) handleEnemyDeath(e, rHit);
        }
      }
    }
    return { ok: true, elem, hitCount, center: { x: tx, y: ty } };
  }

  // Đại Chiêu Tối Thượng [V] ở Nguyên Anh: Vạn Kiếm Quy Tông (16 thanh thần kiếm giáng xuống diện rộng 260px)
  function castUltimateVanKiem() {
    if (!player || gameState !== "PLAYING" || (meridian && meridian.active)) return false;
    const res = player.triggerUltimateVanKiem();
    if (!res.ok) {
      if (window.Audio8Bit) window.Audio8Bit.play("skill_fail");
      addFloatText(player.x, player.y - 70, res.reason, "#b5281e", 12);
      return false;
    }

    if (window.Audio8Bit) window.Audio8Bit.play("ultimate_vankiem");
    player.triggerCastPose(0.55);
    triggerDirectionalShake(0, 1, 8.5, 360);
    addFloatText(player.x, player.y - 92, "✦ ĐẠI CHIÊU: VẠN KIẾM QUY TÔNG! ✦", "#ffd647", 16);

    const elems = res.elems.length ? res.elems : ["wood"];
    const swordDmg = Math.max(18, Math.round(player.computeBaseSwordDamage(36) * (1 + (player.getGearStats().skillDmgPct || 0) * 0.01)));

    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const rad = 35 + (i % 4) * 58 + Math.random() * 20;
      const tx = Math.max(55, Math.min(world.width - 55, player.x + Math.cos(ang) * rad));
      const ty = Math.max(65, Math.min(world.height - 45, player.y + Math.sin(ang) * rad * 0.78));
      const elem = elems[i % elems.length];
      fallingSwords.push({
        x: tx,
        y: ty,
        height: 220,
        delay: i * 0.055,
        elem,
        damage: swordDmg,
        done: false
      });
    }
    return true;
  }

  function craftElixir(recipeId, batchCount = 1) {
    const rec = window.GAME_CONFIG.alchemyRecipes[recipeId];
    if (!rec || !player) return false;
    const target = Math.max(1, Math.min(5, Number(batchCount) || 1));
    let crafted = 0;

    for (let i = 0; i < target; i++) {
      if ((inventory.herbs || 0) < rec.herbs) break;
      if ((inventory.highMats || 0) < rec.highMats) break;
      const availNormOrHigh = (inventory.normMats || 0) + ((inventory.highMats || 0) - rec.highMats);
      if (availNormOrHigh < rec.normMats) break;

      inventory.herbs -= rec.herbs;
      inventory.highMats -= rec.highMats;
      let remNorm = rec.normMats;
      const useNorm = Math.min(inventory.normMats, remNorm);
      inventory.normMats -= useNorm;
      remNorm -= useNorm;
      if (remNorm > 0) inventory.highMats -= remNorm;

      player.elixirs[recipeId] = (player.elixirs[recipeId] || 0) + 1;
      crafted++;
    }

    if (crafted <= 0) return false;
    if (window.Audio8Bit) window.Audio8Bit.play("craft");
    saveCurrentRun(true);
    if (gameState === "PAUSED") renderPauseModal();
    if (npcModalOpen) renderNpcModal();
    updateHUD();
    showToast(`⚗ Đã luyện thành công +${crafted} ${rec.name}!`);
    return true;
  }

  // Nâng cấp 4 Nhánh Thiên Phú Đạo Quả bằng điểm ☯ Ngộ Đạo (F3: Không giảm sát thương kiếm!)
  function upgradeDaoTalent(talentId) {
    const cfg = window.GAME_CONFIG.daoTalents[talentId];
    if (!cfg || !player) return false;
    const curLv = player.daoTalents?.[talentId] || 0;
    if (curLv >= cfg.maxLv || (player.ngoDaoPoints || 0) < 1) return false;

    player.ngoDaoPoints--;
    player.daoTalents[talentId] = curLv + 1;
    if (talentId === "truongSinh") {
      player.lifespan += 8;
      player.maxLifespan += 8;
      player.hp += 18;
    } else if (talentId === "linhMach") {
      player.qi += 12;
    }
    player.syncDerivedStats();

    if (window.Audio8Bit) window.Audio8Bit.play("talent_up");
    saveCurrentRun(true);
    renderPauseModal();
    updateHUD();
    showToast(`☯ Đã lĩnh ngộ ${cfg.name} Tầng ${curLv + 1}!`);
    return true;
  }

  function getAchievementProgress(achv, curMeta = null) {
    if (!achv) return 0;
    const m = curMeta || window.SaveSystem.loadMeta();
    if (achv.stat) {
      return Math.max(Number(metaStats?.[achv.stat]) || 0, Number(m?.stats?.[achv.stat]) || 0);
    }
    if (achv.metaKey === "highestRealm") {
      return Math.max(Number(m?.highestRealm) || 0, Number(player?.realmIndex) || 0);
    }
    if (achv.metaKey === "highestTrialFloor") {
      return Math.max(Number(m?.highestTrialFloor) || 0, Number(highestTrialFloor) || 0);
    }
    if (achv.metaKey) {
      return Number(m?.[achv.metaKey]) || 0;
    }
    return 0;
  }

  function claimAchievement(achvId) {
    const list = window.GAME_CONFIG.achievements || [];
    const achv = list.find(a => a.id === achvId);
    if (!achv || !player) return false;
    const curMeta = window.SaveSystem.loadMeta();
    const prog = getAchievementProgress(achv, curMeta);
    if (achievementsClaimed[achv.id]) {
      // Nếu đã nhận thưởng, bấm lại sẽ trang bị / gỡ Danh Hiệu của thành tựu đó!
      if (achv.reward?.title) {
        player.title = player.title === achv.reward.title ? "" : achv.reward.title;
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        if (gameState === "PAUSED") renderPauseModal();
        updateHUD();
        showToast(player.title ? `🏷 Đã đeo Danh Hiệu: "${player.title}"!` : "🏷 Đã chuyển về Danh Hiệu tự động theo Cảnh Giới!");
        return true;
      }
      return false;
    }
    if (prog < achv.need) return false;

    achievementsClaimed[achv.id] = true;
    const rw = achv.reward || {};
    if (rw.ngoDao) player.ngoDaoPoints = (player.ngoDaoPoints || 0) + rw.ngoDao;
    if (rw.dust) inventory.refineDust = (inventory.refineDust || 0) + rw.dust;
    if (rw.title) player.title = rw.title;
    player.syncDerivedStats();

    if (!sandboxMode) {
      window.SaveSystem.saveMeta({
        ngoDaoPoints: player.ngoDaoPoints,
        refineDust: inventory.refineDust,
        achievementsClaimed,
        stats: metaStats
      });
      saveCurrentRun(true);
    }
    if (window.Audio8Bit) window.Audio8Bit.play("breakthrough");
    if (gameState === "PAUSED") renderPauseModal();
    updateHUD();
    const rwParts = [];
    if (rw.ngoDao) rwParts.push(`+${rw.ngoDao} ☯`);
    if (rw.dust) rwParts.push(`+${rw.dust} ⚙`);
    if (rw.title) rwParts.push(`Danh hiệu "${rw.title}"`);
    showToast(`🏆 Đạt Thành Tựu [${achv.name}]: ${rwParts.join(" • ")}!`);
    return true;
  }

  function refreshStartScreen() {
    const activeSlot = window.SaveSystem.getActiveSlot();
    const summaries = window.SaveSystem.getAllSlotSummaries();

    summaries.forEach(s => {
      const card = document.getElementById(`slot-card-${s.slot}`);
      if (!card) return;
      card.classList.toggle("active", s.slot === activeSlot);
      const trialBadge = s.highestTrialFloor > 0 ? ` • 🏯T${s.highestTrialFloor}` : "";
      if (s.hasSave) {
        card.innerHTML = `
          <div class="slot-card-head"><span>Khe Lưu #${s.slot}</span><span>☯${s.ngoDaoPoints}${trialBadge}</span></div>
          <div class="slot-card-body">
            <b>${s.daoName ? `${s.daoName} • ` : ""}Kiếp #${s.lifeNumber} • ${s.realmName}</b><br/>
            📍 ${s.mapName} • ${s.weaponTag}${s.gearCount ? ` • 🛡${s.gearCount}/6` : ""}${s.chestCount ? ` • 📦${s.chestCount}` : ""} • Thọ ${s.lifespan}n
          </div>
        `;
      } else {
        card.innerHTML = `
          <div class="slot-card-head"><span>Khe Lưu #${s.slot}</span><span>☯${s.ngoDaoPoints}${trialBadge}</span></div>
          <div class="slot-card-empty">Khe trống — Khởi hành từ Làng Tán Tu</div>
        `;
      }
    });

    const cur = summaries[activeSlot - 1];
    document.getElementById("start-meta-info").textContent =
      `Khe #${activeSlot} • Cổ Mộ Chưa Mở: ${cur.unopenedTombs}/${cur.totalTombs} • Điểm Ngộ Đạo: ${cur.ngoDaoPoints}${cur.highestTrialFloor > 0 ? ` • Vấn Đạo: Tầng ${cur.highestTrialFloor}/9` : ""}${cur.ascensions > 0 ? ` • Phi Thăng: ${cur.ascensions} lần` : ""}`;

    const contBtn = document.getElementById("btn-continue-game");
    const sumEl = document.getElementById("start-save-info");
    contBtn.classList.toggle("hidden", !cur.hasSave);
    if (cur.hasSave) {
      sumEl.classList.remove("hidden");
      sumEl.textContent = `📜 Khe #${activeSlot}: Kiếp #${cur.lifeNumber} (${cur.genderLabel || "Nam Tu"} • ${cur.realmName}) • 📍 ${cur.mapName} • ${cur.weaponTag} • Thọ ${cur.lifespan}n ${cur.savedAt ? `(${cur.savedAt})` : ""}`;
    } else {
      sumEl.classList.add("hidden");
    }
    renderGenderPreviews();
    syncAudioUI();
  }

  function syncAudioUI() {
    if (!window.Audio8Bit) return;
    const st = window.Audio8Bit.getSettings();
    const sBtn = document.getElementById("btn-start-audio");
    const pBtn = document.getElementById("btn-pause-mute");
    const hBtn = dom.btnMuteHud || document.getElementById("btn-mute-hud");
    const bgmBtn = document.getElementById("btn-toggle-bgm");
    const sfxBtn = document.getElementById("btn-toggle-sfx");
    if (sBtn) sBtn.textContent = st.muted ? "🔇 Âm Thanh: TẮT" : "🔊 Âm Thanh: BẬT";
    if (pBtn) pBtn.textContent = st.muted ? "🔇 Tổng: TẮT" : "🔊 Tổng: BẬT";
    if (bgmBtn) {
      const bOff = !!(st.muted || st.bgmMuted);
      bgmBtn.textContent = bOff ? "🔇 Nhạc: TẮT" : "🎵 Nhạc: BẬT";
    }
    if (sfxBtn) {
      const sOff = !!(st.muted || st.sfxMuted);
      sfxBtn.textContent = sOff ? "🔕 SFX: TẮT" : "🔔 SFX: BẬT";
    }
    if (hBtn) {
      hBtn.textContent = st.muted ? "🔇" : "🔊";
      hBtn.classList.toggle("is-muted", !!st.muted);
    }

    const bgmSl = document.getElementById("bgm-slider");
    const sfxSl = document.getElementById("sfx-slider");
    if (bgmSl) bgmSl.value = Math.round(st.bgmVol * 100);
    if (sfxSl) sfxSl.value = Math.round(st.sfxVol * 100);
  }

  function switchPauseTab(tabName) {
    activePauseTab = (tabName === "dao" || tabName === "achv") ? tabName : "main";
    document.getElementById("ptab-btn-main")?.classList.toggle("active", activePauseTab === "main");
    document.getElementById("ptab-btn-dao")?.classList.toggle("active", activePauseTab === "dao");
    document.getElementById("ptab-btn-achv")?.classList.toggle("active", activePauseTab === "achv");
    document.getElementById("pause-tab-main")?.classList.toggle("hidden", activePauseTab !== "main");
    document.getElementById("pause-tab-dao")?.classList.toggle("hidden", activePauseTab !== "dao");
    document.getElementById("pause-tab-achv")?.classList.toggle("hidden", activePauseTab !== "achv");
  }

  function renderPauseModal() {
    if (!player) return;
    const slotNum = window.SaveSystem.getActiveSlot();
    document.getElementById("pause-realm-tag").textContent =
      `Khe #${slotNum} • Kiếp #${player.lifeNumber} • ${player.getRealm().name} (${player.getAgeLabel()})`;

    const res = player.getResonance();
    const awk = player.getAwakeningType();
    const mainElem = player.weaponSlots[0];
    const branch = mainElem ? window.GAME_CONFIG.weaponBranches[mainElem] : null;
    const scrollNames = player.getScrollDisplayList ? player.getScrollDisplayList() : (player.scrolls || []).map(id => window.GAME_CONFIG.scrollTypes[id]?.name).filter(Boolean);
    const overWarn = player.isOverRealmWeapon()
      ? `<div style="color:#a8241d;font-weight:700;">⚠ Pháp Bảo Vượt Cảnh Giới: Chuột Phải tốn x2 Linh Lực (50 Khí) &amp; giảm 50% hiệu ứng (Tới Luyện Khí Đường để Giải Ấn)</div>`
      : "";

    document.getElementById("pause-stats-detail").innerHTML = `
      <div>• <b>Bản Mệnh Kiếm:</b> ${player.getArtifactName()} (Ô Rèn Tẩy đang chọn: <b>Ô ${(player.selectedReforgeSlot || 0) + 1}</b>${player.extremeForgeStacks ? ` • Cực Hỏa x${player.extremeForgeStacks}` : ""})</div>
      <div>• <b>Chuột Phải:</b> ${res ? `<b>${res.name}</b> — <i>${res.activeDesc}</i>` : (branch ? `<b>${branch.skillName}</b> — <i>${branch.activeDesc}</i>` : "<i>Chân Khí Chấn Kích</i>")}</div>
      <div>• <b>Ô 3 Thức Tỉnh:</b> ${awk ? `<b>${awk.name}</b> + Đại Chiêu <b>[V] Vạn Kiếm Quy Tông</b>` : "Mở khóa khi đạt Nguyên Anh &amp; khảm đủ 3 Ô"}</div>
      <div>• <b>Công Pháp Lĩnh Ngộ:</b> ${scrollNames.length ? scrollNames.join(" • ") : "Chưa thu thập (Ghé Tàng Kinh Các hoặc phá ấn Cổ Mộ)"}</div>
      ${overWarn}
    `;

    const bm = inventory.biomeMats || { wood: 0, ice: 0, fire: 0, thunder: 0 };
    document.getElementById("pause-mat-summary").innerHTML = `
      <span>🌿 Thảo: ${inventory.herbs}</span>
      <span>💎 Quặng: ${inventory.ores}</span>
      <span>⚙ Thiết: ${inventory.refineDust || 0}</span>
      <span>★ Thượng: ${inventory.highMats}</span>
      <span>• Trung: ${inventory.normMats}</span>
      <span>✖ Hỏng: ${inventory.dmgMats}</span>
      <span>🌲${bm.wood || 0} ❄${bm.ice || 0} 🔥${bm.fire || 0} ⚡${bm.thunder || 0}</span>
    `;

    const listEl = document.getElementById("alchemy-list");
    listEl.innerHTML = "";
    Object.values(window.GAME_CONFIG.alchemyRecipes).forEach(rec => {
      const maxBatch = countMaxElixirBatches(rec);
      const canCraft = maxBatch >= 1;
      const canCraft5 = maxBatch >= 2;
      const owned = player.elixirs[rec.id] || 0;

      const costParts = [];
      if (rec.herbs) costParts.push(`${rec.herbs} Thảo`);
      if (rec.normMats) costParts.push(`${rec.normMats} Trung/Thượng`);
      if (rec.highMats) costParts.push(`${rec.highMats} ★Thượng`);

      const row = document.createElement("div");
      row.className = "alchemy-row";
      row.innerHTML = `
        <div class="alchemy-info">
          <img src="assets/props/${rec.sprite}.png" alt="" />
          <div>
            <div class="alc-title">${rec.name} <span style="color:#0c6b64;">[Đang có: ${owned}]</span></div>
            <div class="alc-sub">${rec.desc} • Cần: <b>${costParts.join(" + ")}</b></div>
          </div>
        </div>
        <div style="display:flex;gap:4px;">
          <button type="button" class="px-btn small b-x1 ${canCraft ? "" : "disabled"}" ${canCraft ? "" : "disabled"}>Luyện x1</button>
          <button type="button" class="px-btn small b-x5 ${canCraft5 ? "" : "disabled"}" ${canCraft5 ? "" : "disabled"}>x${Math.min(5, Math.max(2, maxBatch))}</button>
        </div>
      `;
      row.querySelector(".b-x1").onclick = () => craftElixir(rec.id, 1);
      row.querySelector(".b-x5").onclick = () => craftElixir(rec.id, 5);
      listEl.appendChild(row);
    });

    // Render Tab 2: Bảng Đạo Quả & Sổ Đồ Giám (6 Yêu Thú + 6 Hợp Bích + 5 Bộ Bảo Giáp)
    const totalDao = player.getTotalEarnedNgoDao ? player.getTotalEarnedNgoDao() : (player.ngoDaoPoints || 0);
    document.getElementById("dao-points-badge").textContent = `Khả dụng: ${player.ngoDaoPoints || 0} ☯ (Tổng: ${totalDao} ☯)`;
    const daoList = document.getElementById("dao-talent-list");
    daoList.innerHTML = "";
    Object.values(window.GAME_CONFIG.daoTalents).forEach(t => {
      const lv = player.daoTalents?.[t.id] || 0;
      const canUp = (player.ngoDaoPoints || 0) >= 1 && lv < t.maxLv;
      const row = document.createElement("div");
      row.className = "alchemy-row";
      row.innerHTML = `
        <div class="alchemy-info">
          <div style="font-size:18px;width:24px;text-align:center;">${t.icon}</div>
          <div>
            <div class="alc-title">${t.name} <span style="color:#5e228f;">[Tầng ${lv}/${t.maxLv}]</span></div>
            <div class="alc-sub">${t.desc}</div>
          </div>
        </div>
        <button type="button" class="px-btn small ${canUp ? "" : "disabled"}" ${canUp ? "" : "disabled"}>${lv >= t.maxLv ? "Viên Mãn" : "+ Lĩnh Ngộ (1 ☯)"}</button>
      `;
      row.querySelector("button").onclick = () => upgradeDaoTalent(t.id);
      daoList.appendChild(row);
    });

    const codexEl = document.getElementById("codex-content");
    const monKeys = ["spirit_ginseng", "stone_beetle", "venom_centipede", "frost_serpent", "fire_fox", "thunder_leopard"];
    const monEntries = monKeys.map(k => {
      const m = window.GAME_CONFIG.monsters[k];
      if (!m) return "";
      const hunted = codex.monsters[k] || 0;
      return `<div class="codex-item"><b>${m.name}</b> <span style="color:#0c6b64;">[Đã săn: ${hunted}]</span><br/><span>${m.counterHint}</span></div>`;
    }).join("");
    const resEntries = Object.values(window.GAME_CONFIG.resonances).map(r => {
      const unlocked = !!codex.resonances[r.id];
      return `<div class="codex-item"><b>${unlocked ? "✦ " + r.name : "🔒 " + r.name}</b> — <i>${r.activeDesc}</i></div>`;
    }).join("");

    let gearSetEntries = "";
    if (window.EquipmentSystem) {
      const ES = window.EquipmentSystem;
      gearSetEntries = Object.values(ES.SETS).map(st => {
        const sMap = codex.gearSets?.[st.id] || {};
        const badges = ES.SLOT_ORDER.map(sl => {
          const has = !!sMap[sl];
          return `<span style="display:inline-block;padding:1px 4px;margin-right:3px;border:1px solid ${has ? "#0c7d74" : "#b8a990"};background:${has ? "#dff7f0" : "transparent"};color:${has ? "#09544d" : "#8a7c66"};font-size:10px;">${ES.SLOTS[sl].icon}${ES.SLOTS[sl].short}</span>`;
        }).join("");
        const cnt = ES.SLOT_ORDER.filter(sl => sMap[sl]).length;
        return `<div class="codex-item"><b>${st.icon} ${st.name}</b> <span style="color:#0c6b64;">[${cnt}/6]</span><div style="margin-top:2px;">${badges}</div></div>`;
      }).join("");
    }
    codexEl.innerHTML = `
      <div><b>• Lục Đại Yêu Thú Ngũ Phương:</b></div>${monEntries}
      <div style="margin-top:5px;"><b>• Lục Đại Cộng Hưởng Hợp Bích:</b></div>${resEntries}
      <div style="margin-top:5px;"><b>• Bảo Giáp Đồ Giám 5 Bộ (30 Món):</b></div>${gearSetEntries}
    `;

    // Render Tab 3: Bia Thành Tựu Vạn Kiếp (F29)
    const achvListEl = document.getElementById("achievements-list");
    const achvSumEl = document.getElementById("achv-summary-badge");
    const curMeta = window.SaveSystem.loadMeta();
    const achvDefs = window.GAME_CONFIG.achievements || [];
    if (achvListEl) {
      let unlockedTotal = 0;
      achvListEl.innerHTML = "";
      achvDefs.forEach(a => {
        const prog = getAchievementProgress(a, curMeta);
        const claimed = !!achievementsClaimed[a.id];
        const ready = prog >= a.need;
        if (claimed || ready) unlockedTotal++;
        const rw = a.reward || {};
        const rwTxt = [
          rw.ngoDao ? `+${rw.ngoDao} ☯` : "",
          rw.dust ? `+${rw.dust} ⚙` : "",
          rw.title ? `Danh hiệu "${rw.title}"` : ""
        ].filter(Boolean).join(" • ");
        const isEquippedTitle = !!(claimed && rw.title && player.title === rw.title);

        const card = document.createElement("div");
        card.className = `achv-card ${claimed ? "claimed" : (ready ? "ready" : "")}`;
        card.innerHTML = `
          <div class="achv-info">
            <div class="achv-title">${a.icon} <b>${a.name}</b> <span style="color:#0c6b64;">[${Math.min(prog, a.need)}/${a.need}]</span></div>
            <div class="achv-desc">${a.desc}</div>
            <div class="achv-rw">Thưởng: ${rwTxt}</div>
          </div>
          <button type="button" class="px-btn small ${(!claimed && ready) ? "primary" : ((!claimed && !ready) ? "disabled" : "")}" ${(!claimed && !ready) ? "disabled" : ""}>
            ${claimed ? (isEquippedTitle ? "🏷 Đang Đeo" : "🏷 Đeo Hiệu") : (ready ? "✦ Nhận Thưởng" : "Chưa Đạt")}
          </button>
        `;
        card.querySelector("button").onclick = () => claimAchievement(a.id);
        achvListEl.appendChild(card);
      });
      if (achvSumEl) achvSumEl.textContent = `Đã đạt: ${unlockedTotal}/${achvDefs.length}`;
      const ptabAchv = document.getElementById("ptab-btn-achv");
      if (ptabAchv) {
        const anyUnclaimed = achvDefs.some(a => !achievementsClaimed[a.id] && getAchievementProgress(a, curMeta) >= a.need);
        ptabAchv.classList.toggle("has-alert", anyUnclaimed);
      }
    }

    const loadBtn = document.getElementById("btn-load-now");
    const hasSave = window.SaveSystem.hasSave();
    loadBtn.disabled = !hasSave;
    loadBtn.classList.toggle("disabled", !hasSave);
    syncAudioUI();
  }

  function syncTouchUI() {
    if (!window.TouchControls) return;
    window.TouchControls.syncHUD({
      gameState,
      player,
      world,
      village,
      codex,
      codexClaimed,
      npcModalOpen,
      statusOpen,
      sandboxPanelOpen: !!(window.SandboxUI && window.SandboxUI.isPanelOpen && window.SandboxUI.isPanelOpen()),
      worldMapOpen,
      trialModalOpen,
      hoaThanModalOpen,
      tombChoiceOpen,
      confirmReincOpen,
      saveIoOpen,
      quickPotionInfo: getQuickBeltInfo(),
      arrays,
      forge,
      meridian,
      enemies
    });
  }

  function drawActiveNpcPortrait() {
    if (!npcModalOpen || !npcCtx || !npcCanvas || !village || !window.CharVisuals) return;
    const npc = village.getNpcById(activeNpcId);
    if (!npc) return;
    window.CharVisuals.drawPortrait(npcCtx, npcCanvas.width, npcCanvas.height, {
      gender: npc.spec.gender,
      ageTier: npc.spec.ageTier,
      realmIndex: npc.spec.realmIndex,
      mood: "calm",
      elemColor: npc.accent,
      appearance: npc.spec.appearance,
      timeSec: elapsed
    });
  }

  function countMaxElixirBatches(rec) {
    if (!rec) return 0;
    const byHerbs = rec.herbs > 0 ? Math.floor((inventory.herbs || 0) / rec.herbs) : 999;
    if (rec.highMats > 0 && rec.normMats === 0) {
      return Math.min(byHerbs, Math.floor((inventory.highMats || 0) / rec.highMats));
    }
    if (rec.highMats === 0 && rec.normMats > 0) {
      return Math.min(byHerbs, Math.floor(((inventory.normMats || 0) + (inventory.highMats || 0)) / rec.normMats));
    }
    let cnt = 0;
    let h = inventory.herbs || 0, hi = inventory.highMats || 0, nm = inventory.normMats || 0;
    while (cnt < 99 && h >= rec.herbs && hi >= rec.highMats && (nm + (hi - rec.highMats)) >= rec.normMats) {
      h -= rec.herbs;
      hi -= rec.highMats;
      const useN = Math.min(nm, rec.normMats);
      nm -= useN;
      hi -= (rec.normMats - useN);
      cnt++;
    }
    return cnt;
  }

  function renderNpcModal() {
    if (!npcModalOpen || !village || !player || !dom.npcModalBody) return;
    const npc = village.getNpcById(activeNpcId) || village.npcs[0];
    activeNpcId = npc.id;

    document.querySelectorAll("#npc-hall-tabs .tab-btn[data-npcid]").forEach(btn => {
      const tId = btn.dataset.npcid;
      btn.classList.toggle("active", tId === activeNpcId);
      btn.classList.toggle("has-alert", village.hasAlertForNpc(tId, codex, codexClaimed));
    });

    setText(dom.npcModalName, npc.npcName);
    setText(dom.npcModalRole, `• ${npc.title} — ${npc.role}`);
    setText(dom.npcModalSpeech, `“${village.getNpcDialogue(activeNpcId, player)}”`);
    drawActiveNpcPortrait();

    const bm = inventory.biomeMats || { wood: 0, ice: 0, fire: 0, thunder: 0 };
    if (dom.npcResourceStrip) {
      dom.npcResourceStrip.innerHTML = `
        <span>Tu Vi: <b>${player.exp}/${player.getRealm().expNeed}</b></span>
        <span>Khí: <b>${Math.round(player.qi)}/${player.maxQi}</b></span>
        <span>☯ Ngộ Đạo: <b>${player.ngoDaoPoints || 0}</b></span>
        <span>★ Thượng: <b>${inventory.highMats}</b></span>
        <span>• Trung: <b>${inventory.normMats}</b></span>
        <span>✖ Hỏng: <b>${inventory.dmgMats}</b></span>
        <span>⚙ Tinh Thiết: <b>${inventory.refineDust || 0}</b></span>
        <span>🌿 Thảo: <b>${inventory.herbs}</b></span>
        <span>💎 Quặng: <b>${inventory.ores}</b></span>
        <span>🌲${bm.wood || 0} ❄${bm.ice || 0} 🔥${bm.fire || 0} ⚡${bm.thunder || 0}</span>
      `;
    }

    if (activeNpcId === "nghi_su") {
      const claimedInBatch = village.commissions.filter(c => c.claimed).length;
      const rc = village.getRerollCost ? village.getRerollCost() : { qi: 15, herbs: 0 };
      const canReroll = player.qi >= rc.qi && (inventory.herbs || 0) >= (rc.herbs || 0);
      const rowsHtml = village.commissions.map(c => {
        const isReady = !c.claimed && c.progress >= c.target;
        const isPinned = !c.claimed && village.trackedCommId === c.id;
        let btnHtml = "";
        if (c.claimed) {
          btnHtml = `<button type="button" class="px-btn small disabled" disabled>✔ Đã Lĩnh</button>`;
        } else if (isReady) {
          btnHtml = `<button type="button" class="px-btn primary small" data-npc-action="comm-claim" data-id="${c.id}">✦ Nhận Thưởng</button>`;
        } else {
          btnHtml = `<button type="button" class="px-btn small ${isPinned ? "disabled" : ""}" data-npc-action="comm-pin" data-id="${c.id}" ${isPinned ? "disabled" : ""}>${isPinned ? "📌 Đang Ghim" : "📌 Theo Dõi"}</button>`;
        }
        return `
          <div class="npc-card-row ${isReady ? "is-ready" : ""}">
            <div class="npc-card-info">
              <div class="npc-card-title">${c.title} <span style="color:#0c6b64;">[${c.progress}/${c.target}]</span>${c.claimed ? " • ✔ Hoàn tất" : (isPinned ? " • 📌 Trên HUD" : "")}</div>
              <div class="npc-card-desc">${c.desc}</div>
              <div class="npc-card-reward">Thưởng: ${village.formatRewardText(c.reward)}</div>
            </div>
            <div class="npc-btn-group">${btnHtml}</div>
          </div>
        `;
      }).join("");

      dom.npcModalBody.innerHTML = `
        <div class="sub-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <div>
              <b>📜 Bảng Cáo Thị Đợt #${village.batchIndex + 1}</b> • Tiến độ Đợt: <b>${claimedInBatch}/3</b> • Tổng Ủy Thác: <b>${totalCommissions}</b>
              <div class="tiny-note">Hoàn thành trọn 3/3 Ủy Thác trong đợt nhận thêm <b>+1 ☯ Điểm Ngộ Đạo &amp; +3 năm Thọ Nguyên</b> và mở đợt mới!</div>
            </div>
            <button type="button" class="px-btn small ${canReroll ? "" : "disabled"}" data-npc-action="comm-reroll" ${canReroll ? "" : "disabled"}>🔄 Đổi Bảng Mới (-${rc.qi} Khí${rc.herbs ? ` • -${rc.herbs} 🌿` : ""})</button>
          </div>
          <div class="alchemy-list">${rowsHtml}</div>
        </div>
      `;
      return;
    }

    if (activeNpcId === "duoc_duong") {
      const herbBatches = Math.floor((inventory.dmgMats || 0) / 3);
      const canLifeDew = village.lifeDewUsed < 5 && (inventory.dmgMats || 0) >= 2 && (inventory.herbs || 0) >= 2;
      const canSpiritDew = (inventory.dmgMats || 0) >= 2 && (inventory.normMats || 0) >= 1;
      const curBottles = player.elixirs?.linh_lo || 0;
      const canBottleDew = curBottles < 3 && (inventory.dmgMats || 0) >= 2 && (inventory.normMats || 0) >= 1 && (inventory.herbs || 0) >= 1;
      const dewBuffTxt = (player.spiritDewTimer || 0) > 0 ? `Đang hiệu lực (${Math.ceil(player.spiritDewTimer)}s)` : "Chưa kích hoạt";

      const elixirRows = Object.values(window.GAME_CONFIG.alchemyRecipes).map(rec => {
        const maxCraft = countMaxElixirBatches(rec);
        const canCraft = maxCraft >= 1;
        const canCraft5 = maxCraft >= 2;
        const owned = player.elixirs[rec.id] || 0;
        const costParts = [];
        if (rec.herbs) costParts.push(`${rec.herbs} Thảo`);
        if (rec.normMats) costParts.push(`${rec.normMats} Trung/Thượng`);
        if (rec.highMats) costParts.push(`${rec.highMats} ★Thượng`);
        return `
          <div class="npc-card-row ${canCraft ? "is-ready" : ""}">
            <div class="npc-card-info">
              <div class="npc-card-title">${rec.name} <span style="color:#0c6b64;">[Có: ${owned}]</span></div>
              <div class="npc-card-desc">${rec.desc}</div>
              <div class="npc-card-reward">Cần: ${costParts.join(" + ")}</div>
            </div>
            <div class="npc-btn-group">
              <button type="button" class="px-btn small ${canCraft ? "primary" : "disabled"}" data-npc-action="craft-elixir" data-id="${rec.id}" data-batch="1" ${canCraft ? "" : "disabled"}>Luyện x1</button>
              <button type="button" class="px-btn small ${canCraft5 ? "" : "disabled"}" data-npc-action="craft-elixir" data-id="${rec.id}" data-batch="5" ${canCraft5 ? "" : "disabled"} title="Luyện tối đa 5 viên cùng lúc">x${Math.min(5, Math.max(2, maxCraft))}</button>
            </div>
          </div>
        `;
      }).join("");

      dom.npcModalBody.innerHTML = `
        <div class="npc-two-col">
          <div class="sub-box">
            <h3>♻ Tinh Lọc Phế Phẩm &amp; Linh Dịch Dưỡng Mệnh</h3>
            <div class="alchemy-list">
              <div class="npc-card-row ${herbBatches > 0 ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">🌿 Tinh Lọc Xác Thú Dập Nát</div>
                  <div class="npc-card-desc">Chưng lọc chiến lợi phẩm hỏng thành Linh Thảo tinh khiết</div>
                  <div class="npc-card-reward">Đổi: 3 [✖ Hỏng] → +1 [🌿 Thảo] (Có thể đổi: ${herbBatches})</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${herbBatches >= 1 ? "" : "disabled"}" data-npc-action="recycle-herb" data-all="0" ${herbBatches >= 1 ? "" : "disabled"}>Lọc x1</button>
                  <button type="button" class="px-btn primary small ${herbBatches >= 1 ? "" : "disabled"}" data-npc-action="recycle-herb" data-all="1" ${herbBatches >= 1 ? "" : "disabled"}>Tất Cả</button>
                </div>
              </div>

              <div class="npc-card-row ${canLifeDew ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">🍵 Tục Mệnh Linh Dịch <span style="color:#7a1812;">[${village.lifeDewUsed}/5 kiếp này]</span></div>
                  <div class="npc-card-desc">Bồi bổ bản nguyên tức thì: <b>+3 năm Thọ Nguyên &amp; Hồi 100% HP</b></div>
                  <div class="npc-card-reward">Cần: 2 [✖ Hỏng] + 2 [🌿 Thảo]</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${canLifeDew ? "primary" : "disabled"}" data-npc-action="life-dew" ${canLifeDew ? "" : "disabled"}>${village.lifeDewUsed >= 5 ? "Đã Đủ 5/5" : "Uống Ngay"}</button>
                </div>
              </div>

              <div class="npc-card-row ${(canSpiritDew || canBottleDew) ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">💧 Tụ Khí Linh Lộ <span style="color:#0c6b64;">[${dewBuffTxt} • Bình mang theo: ${curBottles}/3]</span></div>
                  <div class="npc-card-desc">Uống tại chỗ hoặc đóng bình mang dã ngoại [X]: <b>+25 Khí, +35% Hồi Khí &amp; +10% Tốc chạy 120s</b></div>
                  <div class="npc-card-reward">Uống: 2 ✖Hỏng + 1 •Trung | Đóng bình: thêm 1 🌿Thảo</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${canSpiritDew ? "primary" : "disabled"}" data-npc-action="spirit-dew" ${canSpiritDew ? "" : "disabled"}>Uống Ngay</button>
                  <button type="button" class="px-btn small ${canBottleDew ? "" : "disabled"}" data-npc-action="bottle-spirit-dew" ${canBottleDew ? "" : "disabled"}>${curBottles >= 3 ? "Đầy 3/3" : "🧪 Đóng Bình"}</button>
                </div>
              </div>
            </div>
          </div>

          <div class="sub-box">
            <h3>⚗ Chưng Cất Tứ Đại Đan Đột Phá (Hỗ Trợ x1 / x5)</h3>
            <div class="alchemy-list">${elixirRows}</div>
          </div>
        </div>
      `;
      return;
    }

    if (activeNpcId === "luyen_khi") {
      const curLv = player.weaponRefineLv || 0;
      const nextCfg = curLv < 5 ? window.VillageSystem.REFINE_COSTS[curLv] : null;
      const canRefine = !!nextCfg &&
        (inventory.ores || 0) >= nextCfg.ores &&
        (inventory.normMats || 0) >= nextCfg.normMats &&
        (inventory.highMats || 0) >= nextCfg.highMats;
      const refineCostParts = nextCfg ? [
        `${nextCfg.ores} 💎Quặng`,
        nextCfg.normMats ? `${nextCfg.normMats} •Trung` : "",
        nextCfg.highMats ? `${nextCfg.highMats} ★Thượng` : ""
      ].filter(Boolean).join(" + ") : "";

      const overRealm = player.isOverRealmWeapon();
      const canUnseal = overRealm && (inventory.ores || 0) >= 3 && (inventory.highMats || 0) >= 1;
      const smeltBatches = Math.floor((inventory.dmgMats || 0) / 3);
      const oreBatches = Math.min(Math.floor((inventory.normMats || 0) / 2), inventory.dmgMats || 0);
      const maxTransmute = Math.min(Math.floor((inventory.ores || 0) / 2), inventory.normMats || 0);
      const canTransmute = maxTransmute >= 1;

      const biomeDefs = [
        { id: "wood", icon: "🌲", name: "Mộc Tâm Thiết", sub: "Đúc Mộc Kiếm & Thăng Bậc Bộ Thanh Mộc" },
        { id: "ice", icon: "❄", name: "Hàn Tinh Thiết", sub: "Đúc Băng Kiếm & Thăng Bậc Bộ Hàn Tinh" },
        { id: "fire", icon: "🔥", name: "Hỏa Tinh Thiết", sub: "Đúc Hỏa Kiếm & Thăng Bậc Bộ Xích Viêm" },
        { id: "thunder", icon: "⚡", name: "Lôi Tinh Thiết", sub: "Đúc Lôi Kiếm & Thăng Bậc Bộ Tử Tiêu" }
      ];
      const transmuteRows = biomeDefs.map(b => `
        <div class="npc-card-row ${canTransmute ? "is-ready" : ""}">
          <div class="npc-card-info">
            <div class="npc-card-title">${b.icon} ${b.name} <span style="color:#0c6b64;">[Đang có: ${bm[b.id] || 0}]</span></div>
            <div class="npc-card-desc">${b.sub}</div>
            <div class="npc-card-reward">Đổi: 2 [💎 Quặng] + 1 [• Trung] → +1 ${b.icon}</div>
          </div>
          <div class="npc-btn-group">
            <button type="button" class="px-btn small ${canTransmute ? "primary" : "disabled"}" data-npc-action="transmute-biome" data-biome="${b.id}" data-batch="1" ${canTransmute ? "" : "disabled"}>Đổi +1</button>
            <button type="button" class="px-btn small ${maxTransmute >= 2 ? "" : "disabled"}" data-npc-action="transmute-biome" data-biome="${b.id}" data-batch="5" ${maxTransmute >= 2 ? "" : "disabled"}>+${Math.min(5, Math.max(2, maxTransmute))}</button>
          </div>
        </div>
      `).join("");

      const ES = window.EquipmentSystem;
      const smithTabsHtml = `
        <div class="smith-subtabs">
          <button type="button" class="tab-btn ${activeSmithTab === "sword" ? "active" : ""}" data-npc-action="smith-tab" data-tab="sword">⚔ Bản Mệnh Kiếm &amp; Luyện Quặng</button>
          <button type="button" class="tab-btn ${activeSmithTab === "gear" ? "active" : ""}" data-npc-action="smith-tab" data-tab="gear">🛡 Đúc Giáp, Cường Hóa, Tẩy Luyện &amp; Thăng Bậc</button>
        </div>
      `;

      if (activeSmithTab === "gear" && ES) {
        const isSpecific = smithCraftSlot !== "random";
        const cCost = ES.getCraftCost(player.realmIndex, isSpecific);
        const needBiomeKey = smithCraftSet === "wanderer" ? "norm" : smithCraftSet;
        const haveBiomeMat = needBiomeKey === "norm" ? (inventory.normMats || 0) : (bm[needBiomeKey] || 0);
        const freeBagSlots = Math.max(0, ES.MAX_BAG_SLOTS - (player.bagGear?.length || 0));
        const maxCraftGear = Math.min(
          freeBagSlots,
          Math.floor((inventory.refineDust || 0) / cCost.dust),
          Math.floor((inventory.ores || 0) / cCost.ores),
          Math.floor(haveBiomeMat / cCost.biomeMat)
        );
        const canCraftGear = maxCraftGear >= 1;

        const matIcons = { norm: "•Trung", wood: "🌲Mộc", ice: "❄Băng", fire: "🔥Hỏa", thunder: "⚡Lôi" };
        const setBtns = Object.values(ES.SETS).map(stDef => `
          <button type="button" class="sb-chip ${smithCraftSet === stDef.id ? "active" : ""}" data-npc-action="smith-set" data-set="${stDef.id}">${stDef.icon} ${stDef.short}</button>
        `).join("");
        const slotBtns = [
          `<button type="button" class="sb-chip ${smithCraftSlot === "random" ? "active" : ""}" data-npc-action="smith-slot" data-slot="random">🎲 Ngẫu Nhiên (Rẻ)</button>`,
          ...ES.SLOT_ORDER.map(sl => `<button type="button" class="sb-chip ${smithCraftSlot === sl ? "active" : ""}" data-npc-action="smith-slot" data-slot="${sl}">${ES.SLOTS[sl].icon} ${ES.SLOTS[sl].short}</button>`)
        ].join("");

        const chosenSetDef = ES.SETS[smithCraftSet] || ES.SETS.wanderer;
        const tgt = resolveSmithTargetItem();

        const makeChip = (it, source, id, prefix) => {
          const isSel = !!(tgt && tgt.source === source && tgt.id === id);
          const rar = ES.RARITIES[it.rarity] || ES.RARITIES.common;
          const slDef = ES.SLOTS[it.slot] || ES.SLOTS.helm;
          return `<button type="button" class="sb-chip ${isSel ? "active" : ""}" style="border-color:${isSel ? "#1b6b63" : rar.border};" data-npc-action="smith-pick-item" data-source="${source}" data-id="${id}">${prefix} ${slDef.icon}${it.name}${it.enhanceLv ? ` +${it.enhanceLv}` : ""}</button>`;
        };

        const eqChips = ES.SLOT_ORDER.filter(sl => player.equippedGear?.[sl]).map(sl => makeChip(player.equippedGear[sl], "equipped", sl, "👤"));
        const bagChips = (player.bagGear || []).filter(Boolean).map(it => makeChip(it, "bag", it.uid, "🎒"));
        const chestChips = (chestItems || []).filter(Boolean).slice(0, 18).map(it => makeChip(it, "chest", it.uid, "📦"));
        const allPickerChips = [...eqChips, ...bagChips, ...chestChips];

        let workshopBodyHtml = `<div class="tiny-note">Chưa có Bảo Giáp nào trên người, trong Hành Trang hay Rương Linh Khố. Hãy Đúc Giáp bên trái trước!</div>`;
        if (tgt && tgt.item) {
          const it = tgt.item;
          const rar = ES.RARITIES[it.rarity] || ES.RARITIES.common;
          const slDef = ES.SLOTS[it.slot] || ES.SLOTS.helm;
          const reqRName = window.GAME_CONFIG.realms[it.reqRealm || 0]?.name || "Luyện Khí";
          const srcLabel = tgt.source === "equipped" ? "👤 Đang Mặc" : (tgt.source === "bag" ? "🎒 Hành Trang" : "📦 Rương Linh Khố");
          const over = ES.isItemOverRealm(it, player.realmIndex);
          const canUnsealGear = over && (inventory.ores || 0) >= 2 && (inventory.refineDust || 0) >= 4;

          const enhCost = ES.getEnhanceCost(it);
          const canEnh = !!enhCost &&
            (inventory.refineDust || 0) >= enhCost.dust &&
            (inventory.ores || 0) >= enhCost.ores &&
            (inventory.highMats || 0) >= enhCost.highMats;

          const validLocks = smithLockedAffixes.filter(idx => idx >= 0 && idx < (it.affixes?.length || 0));
          const rfCost = ES.getReforgeCost(it, validLocks.length);
          const canReforge = !!rfCost &&
            validLocks.length < (it.affixes?.length || 0) &&
            (inventory.refineDust || 0) >= rfCost.dust &&
            (inventory.ores || 0) >= rfCost.ores &&
            (inventory.highMats || 0) >= rfCost.highMats;

          const ascCost = ES.getAscendRealmCost(it, player.realmIndex);
          const ascBmHave = ascCost?.biomeMatId ? (bm[ascCost.biomeMatId] || 0) : 999;
          const canAscend = !!ascCost &&
            (inventory.refineDust || 0) >= ascCost.dust &&
            (inventory.ores || 0) >= ascCost.ores &&
            (inventory.highMats || 0) >= ascCost.highMats &&
            ascBmHave >= ascCost.biomeMatCount;

          const mainLines = (it.mainStats || []).map(ms => {
            const eff = ES.getEffectiveItemMainVal(ms.val, it.enhanceLv || 0, over);
            return `<span>• <b>${ES.formatStatLine(ms.key, eff)}</b></span>`;
          }).join(" &nbsp; ");

          const affixRows = (it.affixes || []).length === 0
            ? `<div class="tiny-note">Đồ Phàm Phẩm không có dòng phụ (Tẩy Luyện dành cho Linh/Địa/Thiên Phẩm).</div>`
            : (it.affixes || []).map((af, idx) => {
                const isL = validLocks.includes(idx);
                const rng = ES.getAffixRollRange ? ES.getAffixRollRange(af.key, it.reqRealm || 0, it.rarity) : null;
                const eff = ES.getEffectiveItemAffixVal(af.val, over);
                const canLock = (it.affixes.length > 1);
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:2px 0;">
                    <span style="font-size:11.5px;">✧ ${ES.formatStatLine(af.key, eff)} ${rng ? `<i style="color:#6c5c44;">[${rng.txt}]</i>` : ""}</span>
                    ${canLock ? `<button type="button" class="sb-chip ${isL ? "on" : ""}" data-npc-action="smith-toggle-affix-lock" data-idx="${idx}">${isL ? "🔒 Giữ" : "🔓 Đổi"}</button>` : ""}
                  </div>
                `;
              }).join("");

          const ascCostTxt = ascCost
            ? `${ascCost.dust}⚙ + ${ascCost.ores}💎 + ${ascCost.highMats}★${ascCost.biomeMatId ? ` + ${ascCost.biomeMatCount}${matIcons[ascCost.biomeMatId]}` : ""}`
            : "";

          workshopBodyHtml = `
            <div class="smith-workshop-card" style="border:2px solid ${rar.border};padding:7px;background:rgba(255,250,238,0.75);margin-top:6px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <b style="color:${rar.textDark};font-size:12.5px;">${slDef.icon} ${it.name}${it.enhanceLv ? ` +${it.enhanceLv}` : ""} [${rar.name}]</b>
                <span class="tiny-note"><b>${srcLabel}</b> • Bậc: <b>${reqRName}</b></span>
              </div>
              ${over ? `<div style="color:#a8241d;font-size:11px;font-weight:700;margin-top:2px;">🔒 Vượt Cảnh Giới (-45% chỉ số) — Giải Ấn: 2💎 + 4⚙</div>` : ""}
              <div style="font-size:11.5px;margin:4px 0;color:#2b1e12;">${mainLines}</div>
              <div style="border-top:1px dashed #b8a688;padding-top:4px;margin-top:4px;">
                <div class="tiny-note" style="font-weight:700;">🔮 Dòng Phụ Tinh Luyện (Bấm 🔓/🔒 để giữ dòng ưng ý khi Tẩy Luyện):</div>
                ${affixRows}
              </div>
              ${it.heavenPassive ? `<div style="font-size:11px;color:#9c5a00;margin-top:3px;">★ Thiên Đạo Đặc Kỹ: <b>${it.heavenPassive.label || it.heavenPassive.desc || ""}</b></div>` : ""}

              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;">
                <button type="button" class="px-btn small ${canEnh ? "primary" : "disabled"}" data-npc-action="enhance-gear" ${canEnh ? "" : "disabled"}>
                  ${enhCost ? `⚒ Cường Hóa +${enhCost.targetLv} (${enhCost.dust}⚙+${enhCost.ores}💎${enhCost.highMats ? `+${enhCost.highMats}★` : ""})` : "✦ Đã +10 Cực Phẩm"}
                </button>
                ${over ? `<button type="button" class="px-btn small ${canUnsealGear ? "primary" : "disabled"}" data-npc-action="unseal-gear" ${canUnsealGear ? "" : "disabled"}>🔓 Giải Ấn (2💎+4⚙)</button>` : ""}
                ${rfCost ? `<button type="button" class="px-btn small ${canReforge ? "" : "disabled"}" data-npc-action="reforge-gear" ${canReforge ? "" : "disabled"}>🔮 Tẩy Luyện (${rfCost.dust}⚙+${rfCost.ores}💎${rfCost.highMats ? `+${rfCost.highMats}★` : ""})</button>` : ""}
                ${ascCost ? `<button type="button" class="px-btn small ${canAscend ? "primary" : "disabled"}" data-npc-action="ascend-gear" ${canAscend ? "" : "disabled"} title="Nâng bậc Bảo Giáp Địa/Thiên Phẩm lên ${player.getRealm().name}">🌟 Thăng Bậc → ${player.getRealm().name} (${ascCostTxt})</button>` : ""}
                ${tgt.source !== "equipped" ? `<button type="button" class="px-btn danger small ${it.locked ? "disabled" : ""}" data-npc-action="salvage-smith-gear" ${it.locked ? "disabled" : ""}>♻ Tách (+${ES.getSalvageValue(it)}⚙)</button>` : ""}
              </div>
            </div>
          `;
        }

        dom.npcModalBody.innerHTML = `
          ${smithTabsHtml}
          <div class="npc-two-col">
            <div class="sub-box">
              <h3>🔥 Khởi Lò Chế Tạo Bảo Giáp (${player.getRealm().name})</h3>
              <div class="smith-picker-box">
                <div class="sb-lbl">1. Chọn Bộ Trang Bị Chủ Đề:</div>
                <div class="sb-row">${setBtns}</div>
                <div class="sb-lbl" style="margin-top:6px;">2. Chọn Vị Trí Muốn Đúc:</div>
                <div class="sb-row">${slotBtns}</div>
                <div class="smith-set-preview">
                  <b>${chosenSetDef.icon} ${chosenSetDef.name}:</b>
                  <div>(2) ${chosenSetDef.bonuses[0].desc}</div>
                  <div>(4) ${chosenSetDef.bonuses[1].desc}</div>
                  <div>(6) ${chosenSetDef.bonuses[2].desc}</div>
                </div>
                <div class="npc-card-row ${canCraftGear ? "is-ready" : ""}" style="margin-top:6px;">
                  <div class="npc-card-info">
                    <div class="npc-card-title">⚒ Đúc ${isSpecific ? ES.SLOTS[smithCraftSlot].name : "Ngẫu Nhiên"} — ${chosenSetDef.short}</div>
                    <div class="npc-card-desc">Đạo Vận cộng thêm: +${Math.round(player.getGearStats().luckPct || 0)}% • Túi: ${player.bagGear?.length || 0}/${ES.MAX_BAG_SLOTS}</div>
                    <div class="npc-card-reward">Cần mỗi món: ${cCost.dust} ⚙Tinh Thiết + ${cCost.ores} 💎Quặng + ${cCost.biomeMat} ${matIcons[needBiomeKey]}</div>
                  </div>
                  <div class="npc-btn-group">
                    <button type="button" class="px-btn small ${canCraftGear ? "primary" : "disabled"}" data-npc-action="craft-gear" data-batch="1" ${canCraftGear ? "" : "disabled"}>⚒ Đúc x1</button>
                    <button type="button" class="px-btn small ${maxCraftGear >= 2 ? "" : "disabled"}" data-npc-action="craft-gear" data-batch="5" ${maxCraftGear >= 2 ? "" : "disabled"}>Đúc x${Math.min(5, Math.max(2, maxCraftGear))}</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="sub-box">
              <h3>✨ Xưởng Tinh Luyện Bảo Giáp (Người • Túi • Rương)</h3>
              <div class="sb-row" style="max-height:76px;overflow-y:auto;padding:2px;">
                ${allPickerChips.length ? allPickerChips.join("") : `<span class="tiny-note">Chưa có trang bị nào</span>`}
              </div>
              ${workshopBodyHtml}
            </div>
          </div>
        `;
        return;
      }

      dom.npcModalBody.innerHTML = `
        ${smithTabsHtml}
        <div class="npc-two-col">
          <div class="sub-box">
            <h3>⚔ Tôi Luyện Mũi Kiếm (+1→+5), Giải Ấn &amp; Luyện Quặng</h3>
            <div class="alchemy-list">
              <div class="npc-card-row ${canRefine ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">⚔ Tôi Luyện Bản Mệnh Kiếm <span style="color:#a84b08;">[Cấp +${curLv}/5 • +${curLv * 7}% ST]</span></div>
                  <div class="npc-card-desc">${nextCfg ? `Nâng lên <b>+${nextCfg.targetLv}</b>: Tổng cộng <b>+${nextCfg.bonusPct}% Sát Thương Kiếm</b> (kế thừa qua Cổ Mộ)` : "Mũi kiếm đã đạt Cực Phẩm +5 (+35% Sát Thương Kiếm)!"}</div>
                  <div class="npc-card-reward">${nextCfg ? `Cần: ${refineCostParts}` : "Đã đạt đỉnh phong"}</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${canRefine ? "primary" : "disabled"}" data-npc-action="refine-sword" ${canRefine ? "" : "disabled"}>${nextCfg ? `⚒ Tôi +${nextCfg.targetLv}` : "✦ Cực Phẩm"}</button>
                </div>
              </div>

              <div class="npc-card-row ${canUnseal ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">🔓 Giải Ấn Pháp Bảo Cổ Mộ Vượt Cảnh Giới</div>
                  <div class="npc-card-desc">${overRealm ? "<span style='color:#a8241d;font-weight:700;'>Đang bị phong ấn vượt cảnh giới!</span> Giải trừ phạt x2 Linh Lực &amp; trả lại 100% uy lực" : "Pháp bảo hiện tại tương hợp hoàn toàn với cảnh giới của Đạo Hữu"}</div>
                  <div class="npc-card-reward">Cần: 3 [💎 Quặng] + 1 [★ Thượng]</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${canUnseal ? "primary" : "disabled"}" data-npc-action="unseal-sword" ${canUnseal ? "" : "disabled"}>${overRealm ? "🔓 Giải Ấn" : "✔ Ổn Định"}</button>
                </div>
              </div>

              <div class="npc-card-row ${smeltBatches > 0 ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">🔥 Nung Chảy Phế Liệu Yêu Thú</div>
                  <div class="npc-card-desc">Đúc lại mảnh thú hỏng thành nguyên liệu • Trung Phẩm</div>
                  <div class="npc-card-reward">Đổi: 3 [✖ Hỏng] → +1 [• Trung] (Có thể nung: ${smeltBatches})</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${smeltBatches >= 1 ? "" : "disabled"}" data-npc-action="smelt-norm" data-all="0" ${smeltBatches >= 1 ? "" : "disabled"}>Nung x1</button>
                  <button type="button" class="px-btn primary small ${smeltBatches >= 1 ? "" : "disabled"}" data-npc-action="smelt-norm" data-all="1" ${smeltBatches >= 1 ? "" : "disabled"}>Tất Cả</button>
                </div>
              </div>

              <div class="npc-card-row ${oreBatches > 0 ? "is-ready" : ""}">
                <div class="npc-card-info">
                  <div class="npc-card-title">💎 Tinh Luyện Khoáng Thạch Nhân Tạo</div>
                  <div class="npc-card-desc">Nung kết tinh yêu cốt thành Quặng Thiên Tinh để rèn kiếm &amp; cường hóa giáp</div>
                  <div class="npc-card-reward">Đổi: 2 [• Trung] + 1 [✖ Hỏng] → +1 [💎 Quặng] (Khả dụng: ${oreBatches})</div>
                </div>
                <div class="npc-btn-group">
                  <button type="button" class="px-btn small ${oreBatches >= 1 ? "" : "disabled"}" data-npc-action="smelt-ore" data-all="0" ${oreBatches >= 1 ? "" : "disabled"}>Luyện x1</button>
                  <button type="button" class="px-btn primary small ${oreBatches >= 1 ? "" : "disabled"}" data-npc-action="smelt-ore" data-all="1" ${oreBatches >= 1 ? "" : "disabled"}>Tất Cả</button>
                </div>
              </div>
            </div>
          </div>

          <div class="sub-box">
            <h3>💎 Dung Luyện Linh Tài 4 Vùng (Hỗ Trợ x1 / x5)</h3>
            <div class="alchemy-list">${transmuteRows}</div>
          </div>
        </div>
      `;
      return;
    }

    // Mặc định: Tàng Kinh Các (tang_kinh)
    const scrollRows = Object.values(window.VillageSystem.SCROLL_TIERS).map(sc => {
      const curLv = player.getScrollLevel(sc.id);
      const curTier = curLv > 0 ? sc.tiers[curLv] : null;
      const nxtTier = curLv < 3 ? sc.tiers[curLv + 1] : null;
      const canLearn = !!nxtTier && player.exp >= nxtTier.expCost && (inventory.highMats || 0) >= nxtTier.highCost;
      return `
        <div class="npc-card-row ${canLearn ? "is-ready" : ""}">
          <div class="npc-card-info">
            <div class="npc-card-title">${sc.icon} ${sc.name} <span style="color:#0c6b64;">[${curTier ? `Bậc ${curLv}: ${curTier.title}` : "Chưa lĩnh ngộ"}]</span></div>
            <div class="npc-card-desc">${curTier ? `Hiện tại: <b>${curTier.desc}</b>` : `Bậc 1: ${sc.tiers[1].desc}`}${nxtTier && curTier ? `<br/>Bậc ${nxtTier.lv} (${nxtTier.title}): <b>${nxtTier.desc}</b>` : ""}</div>
            <div class="npc-card-reward">${nxtTier ? `Tham ngộ Bậc ${nxtTier.lv}: ${nxtTier.expCost} Tu Vi + ${nxtTier.highCost} ★Thượng` : "Đã đạt Đại Thành Viên Mãn (Lưu truyền qua Cổ Mộ)"}</div>
          </div>
          <div class="npc-btn-group">
            <button type="button" class="px-btn small ${canLearn ? "primary" : "disabled"}" data-npc-action="upgrade-scroll" data-id="${sc.id}" ${canLearn ? "" : "disabled"}>${nxtTier ? (curLv === 0 ? "📖 Lĩnh Ngộ" : `✦ Bậc ${nxtTier.lv}`) : "Viên Mãn"}</button>
          </div>
        </div>
      `;
    }).join("");

    const codexRows = window.VillageSystem.CODEX_MILESTONES.map(m => {
      const prog = village.getCodexMilestoneProgress(m, codex);
      const claimed = !!codexClaimed[m.id];
      const ready = !claimed && prog >= m.need;
      return `
        <div class="npc-card-row ${ready ? "is-ready" : ""}">
          <div class="npc-card-info">
            <div class="npc-card-title">${m.title} <span style="color:#0c6b64;">[${Math.min(prog, m.need)}/${m.need}]</span></div>
            <div class="npc-card-desc">${m.desc}</div>
            <div class="npc-card-reward">Thưởng 1 lần: ${village.formatRewardText(m.reward)}</div>
          </div>
          <div class="npc-btn-group">
            <button type="button" class="px-btn small ${ready ? "primary" : "disabled"}" data-npc-action="claim-codex" data-id="${m.id}" ${ready ? "" : "disabled"}>${claimed ? "✔ Đã Nhận" : (ready ? "✦ Lĩnh Thưởng" : "Chưa Đạt")}</button>
          </div>
        </div>
      `;
    }).join("");

    dom.npcModalBody.innerHTML = `
      <div class="npc-two-col">
        <div class="sub-box">
          <h3>📜 Tam Đại Chân Kinh (Bậc 1 Tàn Quyển → Bậc 3 Đại Thành)</h3>
          <div class="alchemy-list">${scrollRows}</div>
        </div>
        <div class="sub-box">
          <h3>📖 Bác Vật Thưởng Đồ Giám (6 Yêu Thú • 6 Hợp Bích • 5 Bộ Giáp)</h3>
          <div class="alchemy-list">${codexRows}</div>
        </div>
      </div>
    `;
  }

  function resolveSmithTargetItem() {
    const ES = window.EquipmentSystem;
    if (!player || !ES) return null;
    if (smithSelectedRef && smithSelectedRef.id) {
      const { source, id } = smithSelectedRef;
      if (source === "equipped" && player.equippedGear?.[id]) {
        return { item: player.equippedGear[id], source: "equipped", id };
      }
      if (source === "bag") {
        const bIt = player.bagGear?.find(x => x && x.uid === id);
        if (bIt) return { item: bIt, source: "bag", id };
      }
      if (source === "chest") {
        const cIt = chestItems?.find(x => x && x.uid === id);
        if (cIt) return { item: cIt, source: "chest", id };
      }
    }
    for (const sl of ES.SLOT_ORDER) {
      if (player.equippedGear?.[sl]) {
        smithSelectedRef = { source: "equipped", id: sl };
        return { item: player.equippedGear[sl], source: "equipped", id: sl };
      }
    }
    if (player.bagGear?.length > 0 && player.bagGear[0]) {
      smithSelectedRef = { source: "bag", id: player.bagGear[0].uid };
      return { item: player.bagGear[0], source: "bag", id: player.bagGear[0].uid };
    }
    if (chestItems?.length > 0 && chestItems[0]) {
      smithSelectedRef = { source: "chest", id: chestItems[0].uid };
      return { item: chestItems[0], source: "chest", id: chestItems[0].uid };
    }
    smithSelectedRef = null;
    return null;
  }

  function persistSmithItemMutation(source) {
    if (!player) return;
    player.syncDerivedStats();
    if (source === "chest") window.SaveSystem.saveChest(chestItems);
    if (!sandboxMode) window.SaveSystem.saveMeta({ refineDust: inventory.refineDust, stats: metaStats });
    if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
  }

  function openNpcModal(npcId = "nghi_su") {
    if (gameState !== "PLAYING" || !village || !dom.npcModal || (meridian && meridian.active)) return false;
    closeAllFloatingModals();
    activeNpcId = village.getNpcById(npcId) ? npcId : "nghi_su";
    npcModalOpen = true;
    keys = {};
    if (player && (player.state === "WALK" || player.state === "RUN")) {
      player.state = "IDLE";
    }
    if (window.TouchControls) window.TouchControls.resetTouches();
    dom.npcModal.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    renderNpcModal();
    syncTouchUI();
    updateHUD();
    return true;
  }

  function closeNpcModal() {
    if (!npcModalOpen) return;
    npcModalOpen = false;
    if (dom.npcModal) dom.npcModal.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    updateHUD();
  }

  function handleNpcModalAction(btn) {
    if (!btn || btn.disabled || !village || !player) return;
    const act = btn.dataset.npcAction;
    if (!act) return;

    if (act === "comm-pin") {
      village.trackedCommId = btn.dataset.id || null;
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      saveCurrentRun(true);
      renderNpcModal();
      updateHUD();
      return;
    }

    if (act === "comm-claim") {
      const metaRef = { totalCommissions };
      const res = village.claimCommission(btn.dataset.id, player, inventory, metaRef);
      if (res.ok) {
        totalCommissions = metaRef.totalCommissions;
        player.syncDerivedStats();
        if (window.Audio8Bit) window.Audio8Bit.play(res.batchBonus ? "breakthrough" : "quest_done");
        spawnParticles(player.x, player.y - 24, "#ffd647", res.batchBonus ? 28 : 16);
        if (res.batchBonus) {
          addFloatText(player.x, player.y - 90, "✦ VIÊN MÃN CẢ ĐỢT: +1 ☯ Ngộ Đạo & +3 Năm Thọ!", "#ffd647", 14);
          showToast("✦ Hoàn tất 3/3 Ủy Thác! Thưởng thêm +1 ☯ Điểm Ngộ Đạo & +3 năm Thọ Nguyên!");
        } else {
          showToast(`📜 Đã nhận thưởng Ủy Thác: ${village.formatRewardText(res.commission.reward)}`);
        }
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
      }
      return;
    }

    if (act === "comm-reroll") {
      const r = village.rerollCommissions(player, inventory);
      if (r.ok) {
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`🔄 Đã đổi Bảng Cáo Thị Ủy Thác mới (-${r.cost.qi} Khí${r.cost.herbs ? ` & -${r.cost.herbs} Thảo` : ""})!`);
      } else if (r.reason) {
        showToast(`⚠ ${r.reason}`);
      }
      return;
    }

    if (act === "recycle-herb") {
      const all = btn.dataset.all === "1";
      const count = all ? Math.floor((inventory.dmgMats || 0) / 3) : ((inventory.dmgMats || 0) >= 3 ? 1 : 0);
      if (count > 0) {
        inventory.dmgMats -= count * 3;
        inventory.herbs = (inventory.herbs || 0) + count;
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`🌿 Đã tinh lọc ${count * 3} [✖ Hỏng] → +${count} Linh Thảo!`);
      }
      return;
    }

    if (act === "life-dew") {
      if (village.lifeDewUsed < 5 && (inventory.dmgMats || 0) >= 2 && (inventory.herbs || 0) >= 2) {
        inventory.dmgMats -= 2;
        inventory.herbs -= 2;
        village.lifeDewUsed++;
        player.lifespan += 3;
        player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
        player.syncDerivedStats();
        player.hp = player.maxHp;
        if (window.Audio8Bit) window.Audio8Bit.play("heal_shrine");
        spawnParticles(player.x, player.y - 22, "#3bd655", 20);
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`🍵 Tục Mệnh Linh Dịch (${village.lifeDewUsed}/5): +3 năm Thọ Nguyên & Hồi đầy 100% HP!`);
      }
      return;
    }

    if (act === "spirit-dew") {
      if ((inventory.dmgMats || 0) >= 2 && (inventory.normMats || 0) >= 1) {
        inventory.dmgMats -= 2;
        inventory.normMats -= 1;
        player.spiritDewTimer = 120;
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        spawnParticles(player.x, player.y - 22, "#45f0df", 18);
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast("💧 Tụ Khí Linh Lộ: +35% tốc hồi Linh Lực & +10% tốc chạy trong 120s!");
      }
      return;
    }

    if (act === "bottle-spirit-dew") {
      const curBot = player.elixirs?.linh_lo || 0;
      if (curBot < 3 && (inventory.dmgMats || 0) >= 2 && (inventory.normMats || 0) >= 1 && (inventory.herbs || 0) >= 1) {
        inventory.dmgMats -= 2;
        inventory.normMats -= 1;
        inventory.herbs -= 1;
        player.elixirs.linh_lo = curBot + 1;
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`💧 Đã đóng bình Tụ Khí Linh Lộ (${player.elixirs.linh_lo}/3) — Có thể mang theo dùng bằng Đai Lưng [X]!`);
      }
      return;
    }

    if (act === "craft-elixir") {
      craftElixir(btn.dataset.id, Number(btn.dataset.batch) || 1);
      return;
    }

    if (act === "refine-sword") {
      const curLv = player.weaponRefineLv || 0;
      const cfg = curLv < 5 ? window.VillageSystem.REFINE_COSTS[curLv] : null;
      if (cfg && (inventory.ores || 0) >= cfg.ores && (inventory.normMats || 0) >= cfg.normMats && (inventory.highMats || 0) >= cfg.highMats) {
        inventory.ores -= cfg.ores;
        inventory.normMats -= cfg.normMats;
        inventory.highMats -= cfg.highMats;
        player.weaponRefineLv = cfg.targetLv;
        if (window.Audio8Bit) window.Audio8Bit.play("refine_up");
        spawnParticles(player.x, player.y - 24, "#ff8c24", 24);
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`⚔ Tôi Luyện thành công: Mũi Kiếm +${cfg.targetLv} (+${cfg.bonusPct}% Sát Thương)!`);
      }
      return;
    }

    if (act === "unseal-sword") {
      if (player.isOverRealmWeapon() && (inventory.ores || 0) >= 3 && (inventory.highMats || 0) >= 1) {
        inventory.ores -= 3;
        inventory.highMats -= 1;
        player.weaponOriginRealm = player.realmIndex;
        if (window.Audio8Bit) window.Audio8Bit.play("refine_up");
        spawnParticles(player.x, player.y - 24, "#ffd647", 26);
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast("🔓 Giải Ấn viên mãn! Pháp Bảo Cổ Mộ đã khôi phục 100% uy lực!");
      }
      return;
    }

    if (act === "smelt-norm") {
      const all = btn.dataset.all === "1";
      const count = all ? Math.floor((inventory.dmgMats || 0) / 3) : ((inventory.dmgMats || 0) >= 3 ? 1 : 0);
      if (count > 0) {
        inventory.dmgMats -= count * 3;
        inventory.normMats = (inventory.normMats || 0) + count;
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`🔥 Đã nung chảy ${count * 3} [✖ Hỏng] → +${count} [• Trung Phẩm]!`);
      }
      return;
    }

    if (act === "smelt-ore") {
      const all = btn.dataset.all === "1";
      const maxBatch = Math.min(Math.floor((inventory.normMats || 0) / 2), inventory.dmgMats || 0);
      const count = all ? maxBatch : (maxBatch >= 1 ? 1 : 0);
      if (count > 0) {
        inventory.normMats -= count * 2;
        inventory.dmgMats -= count;
        inventory.ores = (inventory.ores || 0) + count;
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`💎 Đã luyện thành công +${count} Khoáng Thạch! (-${count * 2} •Trung & -${count} ✖Hỏng)`);
      }
      return;
    }

    if (act === "smith-tab") {
      activeSmithTab = btn.dataset.tab === "gear" ? "gear" : "sword";
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderNpcModal();
      return;
    }
    if (act === "smith-set") {
      smithCraftSet = btn.dataset.set || "wanderer";
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderNpcModal();
      return;
    }
    if (act === "smith-slot") {
      smithCraftSlot = btn.dataset.slot || "random";
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderNpcModal();
      return;
    }
    if (act === "smith-pick-item") {
      smithSelectedRef = { source: btn.dataset.source || "equipped", id: btn.dataset.id || "" };
      smithLockedAffixes = [];
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderNpcModal();
      return;
    }
    if (act === "smith-toggle-affix-lock") {
      const idx = Number(btn.dataset.idx);
      const tgt = resolveSmithTargetItem();
      if (!tgt || !Array.isArray(tgt.item.affixes) || !Number.isInteger(idx) || idx < 0 || idx >= tgt.item.affixes.length) return;
      const pos = smithLockedAffixes.indexOf(idx);
      if (pos !== -1) {
        smithLockedAffixes.splice(pos, 1);
      } else {
        const maxLocks = Math.min(2, Math.max(0, tgt.item.affixes.length - 1));
        if (smithLockedAffixes.length >= maxLocks) {
          showToast(maxLocks <= 0
            ? "🔮 Trang bị chỉ có 1 dòng phụ nên không cần khóa!"
            : `🔒 Tối đa khóa ${maxLocks} dòng phụ (phải chừa ít nhất 1 dòng để tẩy luyện)!`);
          return;
        }
        smithLockedAffixes.push(idx);
      }
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderNpcModal();
      return;
    }

    if (act === "craft-gear") {
      const ES = window.EquipmentSystem;
      if (!ES) return;
      const reqBatch = Math.max(1, Math.min(5, Number(btn.dataset.batch) || 1));
      const isSpecific = smithCraftSlot !== "random";
      const cCost = ES.getCraftCost(player.realmIndex, isSpecific);
      const needKey = smithCraftSet === "wanderer" ? "norm" : smithCraftSet;
      let crafted = 0;
      let lastItem = null;
      let hasHighTier = false;

      for (let i = 0; i < reqBatch; i++) {
        if ((player.bagGear?.length || 0) >= ES.MAX_BAG_SLOTS) {
          if (crafted === 0) showToast("🎒 Hành Trang đã đầy (24/24) — hãy cất bớt vào Rương hoặc phân giải!");
          break;
        }
        const bm = inventory.biomeMats || { wood: 0, ice: 0, fire: 0, thunder: 0 };
        const haveMat = needKey === "norm" ? (inventory.normMats || 0) : (bm[needKey] || 0);
        if ((inventory.refineDust || 0) < cCost.dust || (inventory.ores || 0) < cCost.ores || haveMat < cCost.biomeMat) break;

        inventory.refineDust -= cCost.dust;
        inventory.ores -= cCost.ores;
        if (needKey === "norm") inventory.normMats -= cCost.biomeMat;
        else inventory.biomeMats[needKey] -= cCost.biomeMat;

        const item = ES.generateGear({
          slot: isSpecific ? smithCraftSlot : undefined,
          setId: smithCraftSet,
          realmIndex: player.realmIndex,
          luckPct: (player.getGearStats().luckPct || 0) + 18,
          sourceTier: "high"
        });
        player.bagGear.push(item);
        recordGearInCodex(item);
        smithSelectedRef = { source: "bag", id: item.uid };
        smithLockedAffixes = [];
        lastItem = item;
        if ((ES.RARITIES[item.rarity]?.order || 0) >= 2) hasHighTier = true;
        crafted++;
      }

      if (crafted > 0 && lastItem) {
        const rar = ES.RARITIES[lastItem.rarity];
        if (window.Audio8Bit) window.Audio8Bit.play(hasHighTier ? "breakthrough" : "craft");
        spawnParticles(player.x, player.y - 24, rar.dropColor, 20);
        if (!sandboxMode) window.SaveSystem.saveMeta({ refineDust: inventory.refineDust, codex });
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(crafted === 1
          ? `⚒ Đúc thành công [${rar.name}] ${lastItem.name} → Đã chọn sẵn trong Xưởng Rèn!`
          : `⚒ Đã đúc liên tiếp ${crafted} Bảo Giáp mới đưa vào Hành Trang!`);
      }
      return;
    }

    if (act === "enhance-gear") {
      const ES = window.EquipmentSystem;
      const tgt = btn.dataset.slot
        ? (player.equippedGear?.[btn.dataset.slot] ? { item: player.equippedGear[btn.dataset.slot], source: "equipped", id: btn.dataset.slot } : null)
        : resolveSmithTargetItem();
      const it = tgt?.item;
      const enhCost = ES && it ? ES.getEnhanceCost(it) : null;
      if (it && enhCost && (inventory.refineDust || 0) >= enhCost.dust && (inventory.ores || 0) >= enhCost.ores && (inventory.highMats || 0) >= enhCost.highMats) {
        inventory.refineDust -= enhCost.dust;
        inventory.ores -= enhCost.ores;
        inventory.highMats -= enhCost.highMats;
        it.enhanceLv = enhCost.targetLv;
        if (it.enhanceLv >= 10) {
          metaStats.gearEnhanced10 = (metaStats.gearEnhanced10 || 0) + 1;
        }
        persistSmithItemMutation(tgt.source);
        if (window.Audio8Bit) window.Audio8Bit.play("refine_up");
        spawnParticles(player.x, player.y - 24, "#ffd647", 24);
        renderNpcModal();
        updateHUD();
        showToast(`✨ Cường Hóa thành công: ${it.name} +${it.enhanceLv} (+${it.enhanceLv * 8}% Chỉ Số Chính)!`);
      }
      return;
    }

    if (act === "unseal-gear") {
      const tgt = btn.dataset.slot
        ? (player.equippedGear?.[btn.dataset.slot] ? { item: player.equippedGear[btn.dataset.slot], source: "equipped", id: btn.dataset.slot } : null)
        : resolveSmithTargetItem();
      const it = tgt?.item;
      if (it && window.EquipmentSystem?.isItemOverRealm(it, player.realmIndex) && (inventory.ores || 0) >= 2 && (inventory.refineDust || 0) >= 4) {
        inventory.ores -= 2;
        inventory.refineDust -= 4;
        it.unsealed = true;
        persistSmithItemMutation(tgt.source);
        if (window.Audio8Bit) window.Audio8Bit.play("refine_up");
        spawnParticles(player.x, player.y - 24, "#45f0df", 24);
        renderNpcModal();
        updateHUD();
        showToast(`🔓 Đã Giải Ấn ${it.name} — Khôi phục 100% uy lực Bảo Giáp!`);
      }
      return;
    }

    if (act === "reforge-gear") {
      const ES = window.EquipmentSystem;
      const tgt = resolveSmithTargetItem();
      const it = tgt?.item;
      if (!ES || !it) return;
      const validLocks = smithLockedAffixes.filter(idx => idx >= 0 && idx < (it.affixes?.length || 0));
      const rfCost = ES.getReforgeCost(it, validLocks.length);
      if (!rfCost) return;
      if ((inventory.refineDust || 0) < rfCost.dust || (inventory.ores || 0) < rfCost.ores || (inventory.highMats || 0) < rfCost.highMats) {
        showToast("🔮 Chưa đủ Tinh Thiết / Quặng / Thượng Phẩm để Tẩy Luyện dòng phụ!");
        return;
      }
      const res = ES.reforgeItemAffixes(it, validLocks);
      if (!res.ok) {
        showToast(`⚠ ${res.reason}`);
        return;
      }
      inventory.refineDust -= rfCost.dust;
      inventory.ores -= rfCost.ores;
      inventory.highMats -= rfCost.highMats;
      persistSmithItemMutation(tgt.source);
      if (window.Audio8Bit) window.Audio8Bit.play("craft");
      spawnParticles(player.x, player.y - 22, "#c26bff", 20);
      renderNpcModal();
      updateHUD();
      showToast(`🔮 Đã Tẩy Luyện dòng phụ cho ${it.name}${validLocks.length ? ` (Giữ khóa ${validLocks.length} dòng)` : ""}!`);
      return;
    }

    if (act === "ascend-gear") {
      const ES = window.EquipmentSystem;
      const tgt = resolveSmithTargetItem();
      const it = tgt?.item;
      if (!ES || !it) return;
      const ascCost = ES.getAscendRealmCost(it, player.realmIndex);
      if (!ascCost) return;
      const bmHave = ascCost.biomeMatId ? (inventory.biomeMats?.[ascCost.biomeMatId] || 0) : 999;
      if (
        (inventory.refineDust || 0) < ascCost.dust ||
        (inventory.ores || 0) < ascCost.ores ||
        (inventory.highMats || 0) < ascCost.highMats ||
        bmHave < ascCost.biomeMatCount
      ) {
        showToast("🌟 Chưa đủ tài nguyên để Thăng Bậc Cảnh Giới Bảo Giáp!");
        return;
      }
      const res = ES.ascendItemRealm(it, player.realmIndex);
      if (!res.ok) {
        showToast(`⚠ ${res.reason}`);
        return;
      }
      inventory.refineDust -= ascCost.dust;
      inventory.ores -= ascCost.ores;
      inventory.highMats -= ascCost.highMats;
      if (ascCost.biomeMatId && ascCost.biomeMatCount > 0) {
        inventory.biomeMats[ascCost.biomeMatId] -= ascCost.biomeMatCount;
      }
      persistSmithItemMutation(tgt.source);
      if (window.Audio8Bit) window.Audio8Bit.play("breakthrough");
      spawnParticles(player.x, player.y - 24, "#ffd647", 28);
      renderNpcModal();
      updateHUD();
      showToast(`🌟 Thăng Bậc Đại Thành: ${it.name} đã tiến cấp lên cảnh giới ${player.getRealm().name}!`);
      return;
    }

    if (act === "salvage-smith-gear") {
      const ES = window.EquipmentSystem;
      const tgt = resolveSmithTargetItem();
      if (!ES || !tgt || tgt.source === "equipped") return;
      if (tgt.item.locked) {
        showToast("🔒 Trang bị đang khóa chống tách — hãy mở khóa trong Túi/Rương trước!");
        return;
      }
      const dustGain = ES.getSalvageValue(tgt.item);
      if (tgt.source === "bag") {
        player.bagGear = player.bagGear.filter(x => x && x.uid !== tgt.id);
        player.insuredGearIds = (player.insuredGearIds || []).filter(id => id !== tgt.id);
      } else if (tgt.source === "chest") {
        chestItems = chestItems.filter(x => x && x.uid !== tgt.id);
        window.SaveSystem.saveChest(chestItems);
      }
      inventory.refineDust = (inventory.refineDust || 0) + dustGain;
      smithSelectedRef = null;
      smithLockedAffixes = [];
      persistSmithItemMutation(tgt.source);
      if (window.Audio8Bit) window.Audio8Bit.play("craft");
      renderNpcModal();
      updateHUD();
      showToast(`♻ Đã phân giải ${tgt.item.name} → +${dustGain} ⚙ Tinh Thiết!`);
      return;
    }

    if (act === "transmute-biome") {
      const bId = btn.dataset.biome;
      const reqBatch = Math.max(1, Math.min(5, Number(btn.dataset.batch) || 1));
      const maxAvail = Math.min(Math.floor((inventory.ores || 0) / 2), inventory.normMats || 0);
      const count = Math.min(reqBatch, maxAvail);
      if (bId && count >= 1) {
        inventory.ores -= count * 2;
        inventory.normMats -= count;
        if (!inventory.biomeMats) inventory.biomeMats = { wood: 0, ice: 0, fire: 0, thunder: 0 };
        inventory.biomeMats[bId] = (inventory.biomeMats[bId] || 0) + count;
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        const labels = { wood: "🌲 Mộc Tâm Thiết", ice: "❄ Hàn Tinh Thiết", fire: "🔥 Hỏa Tinh Thiết", thunder: "⚡ Lôi Tinh Thiết" };
        showToast(`💎 Dung luyện thành công +${count} ${labels[bId] || bId}!`);
      }
      return;
    }

    if (act === "upgrade-scroll") {
      const sId = btn.dataset.id;
      const sc = window.VillageSystem.SCROLL_TIERS[sId];
      if (!sc) return;
      const curLv = player.getScrollLevel(sId);
      const nxt = curLv < 3 ? sc.tiers[curLv + 1] : null;
      if (nxt && player.exp >= nxt.expCost && (inventory.highMats || 0) >= nxt.highCost) {
        player.exp -= nxt.expCost;
        inventory.highMats -= nxt.highCost;
        player.setScrollLevel(sId, nxt.lv);
        player.syncDerivedStats();
        if (window.Audio8Bit) window.Audio8Bit.play("talent_up");
        spawnParticles(player.x, player.y - 24, "#45f0df", 22);
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`📖 Đã lĩnh ngộ ${sc.name} — Bậc ${nxt.lv} (${nxt.title})!`);
      }
      return;
    }

    if (act === "claim-codex") {
      const mId = btn.dataset.id;
      const m = window.VillageSystem.CODEX_MILESTONES.find(x => x.id === mId);
      if (m && !codexClaimed[m.id] && village.getCodexMilestoneProgress(m, codex) >= m.need) {
        codexClaimed[m.id] = true;
        village.applyRewardToPlayer(m.reward, player, inventory);
        player.syncDerivedStats();
        if (window.Audio8Bit) window.Audio8Bit.play("quest_done");
        spawnParticles(player.x, player.y - 24, "#ffd647", 20);
        if (!sandboxMode) window.SaveSystem.saveMeta({ refineDust: inventory.refineDust, ngoDaoPoints: player.ngoDaoPoints, codexClaimed });
        saveCurrentRun(true);
        renderNpcModal();
        updateHUD();
        showToast(`📖 Bác Vật Đồ Giám (${m.title}): ${village.formatRewardText(m.reward)}!`);
      }
    }
  }

  function canAccessStorageChestNow() {
    if (!world || !player) return false;
    return !!(world.isNearStorageChest && world.isNearStorageChest(player.x, player.y));
  }

  function initGearHubBridge() {
    if (!window.GearHubUI) return;
    window.GearHubUI.init({
      getHubState: () => ({
        isOpen: statusOpen,
        player,
        inventory,
        chestItems,
        codex,
        totalCommissions,
        curMap: world ? world.getCurrentMap() : null,
        canChest: canAccessStorageChestNow(),
        canOpenSmith: !!(world && (world.currentMapId === "village" || world.currentMapId === "sandbox"))
      }),
      canAccessChest: () => canAccessStorageChestNow(),
      setDaoName: (nm) => {
        if (!player) return;
        player.daoName = String(nm || "").slice(0, 24);
        window.SaveSystem.saveMeta({ daoName: player.daoName });
        saveCurrentRun(true);
        showToast(player.daoName ? `☯ Đã khắc Đạo Hiệu: ${player.daoName}!` : "☯ Đã đặt lại Đạo Hiệu mặc định!");
        updateHUD();
      },
      rollRandomDaoName: () => {
        if (!player || !window.EquipmentSystem) return;
        const pool = player.gender === "female" ? window.EquipmentSystem.DAO_NAME_POOL.female : window.EquipmentSystem.DAO_NAME_POOL.male;
        player.daoName = pool[Math.floor(Math.random() * pool.length)];
        window.SaveSystem.saveMeta({ daoName: player.daoName });
        saveCurrentRun(true);
        showToast(`🎲 Đạo Hiệu mới: ${player.daoName}!`);
        updateHUD();
      },
      toggleGearVisualSync: () => {
        if (!player) return;
        player.syncGearVisuals = !(player.syncGearVisuals !== false);
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        showToast(player.syncGearVisuals ? "👁 Đã bật hiển thị Ngoại Hình theo Trang Bị đang mặc!" : "🎭 Đã chuyển sang chế độ Cải Trang Tự Do!");
        updateHUD();
      },
      equipFromBag: (uid) => {
        if (!player || !uid) return false;
        const idx = player.bagGear.findIndex(x => x && x.uid === uid);
        if (idx === -1) return false;
        const item = player.bagGear[idx];
        recordGearInCodex(item);
        player.insuredGearIds = (player.insuredGearIds || []).filter(id => id !== uid);
        const prev = player.equippedGear[item.slot] || null;
        player.equippedGear[item.slot] = item;
        if (prev) player.bagGear[idx] = prev;
        else player.bagGear.splice(idx, 1);
        player.syncDerivedStats();
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        showToast(`⚔ Đã trang bị: ${item.name}${item.enhanceLv ? ` +${item.enhanceLv}` : ""}!`);
        updateHUD();
        return true;
      },
      unequipSlot: (slot) => {
        if (!player || !slot || !player.equippedGear[slot]) return false;
        const maxB = window.EquipmentSystem?.MAX_BAG_SLOTS || 24;
        if (player.bagGear.length >= maxB) {
          showToast(`🎒 Hành Trang đã đầy (${maxB}/${maxB}) — không thể tháo trang bị!`);
          return false;
        }
        const removed = player.equippedGear[slot];
        player.equippedGear[slot] = null;
        player.bagGear.push(removed);
        player.syncDerivedStats();
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        showToast(`↩ Đã tháo ${removed.name} cất vào Hành Trang.`);
        updateHUD();
        return true;
      },
      toggleLockBagItem: (uid) => {
        if (!player || !uid) return false;
        const item = player.bagGear.find(x => x && x.uid === uid);
        if (!item) return false;
        item.locked = !item.locked;
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        return true;
      },
      toggleInsureBagItem: (uid) => {
        if (!player || !uid) return false;
        const item = player.bagGear.find(x => x && x.uid === uid);
        if (!item) return false;
        if (!Array.isArray(player.insuredGearIds)) player.insuredGearIds = [];
        const pos = player.insuredGearIds.indexOf(uid);
        if (pos !== -1) {
          player.insuredGearIds.splice(pos, 1);
          showToast(`☯ Đã gỡ ấn Bảo Hộ Luân Hồi khỏi ${item.name} (${player.insuredGearIds.length}/2).`);
        } else {
          const maxIns = window.EquipmentSystem?.MAX_BAG_LOCKS || 2;
          if (player.insuredGearIds.length >= maxIns) {
            showToast(`☯ Tối đa ${maxIns} món trong Hành Trang được mang ấn Bảo Hộ Luân Hồi về Rương!`);
            return false;
          }
          player.insuredGearIds.push(uid);
          item.locked = true;
          showToast(`☯ Đã khắc ấn Bảo Hộ Luân Hồi cho ${item.name} (${player.insuredGearIds.length}/${maxIns})!`);
        }
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        return true;
      },
      cycleAutoSalvageMode: () => {
        if (!player) return "off";
        const order = ["off", "common", "spirit"];
        const cur = order.indexOf(player.autoSalvageMode || "off");
        player.autoSalvageMode = order[(cur + 1) % order.length];
        const lbls = {
          off: "⚙ Tự Tách Khi Nhặt: TẮT",
          common: "⚙ Tự Tách Khi Nhặt: ĐỒ PHÀM PHẨM → ⚙ Tinh Thiết",
          spirit: "⚙ Tự Tách Khi Nhặt: ĐỒ PHÀM + LINH PHẨM → ⚙ Tinh Thiết"
        };
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
        showToast(lbls[player.autoSalvageMode]);
        return player.autoSalvageMode;
      },
      toggleLockChestItem: (uid) => {
        const item = chestItems.find(x => x && x.uid === uid);
        if (!item) return false;
        item.locked = !item.locked;
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        window.SaveSystem.saveChest(chestItems);
        return true;
      },
      salvageBagItem: (uid) => {
        if (!player || !window.EquipmentSystem) return false;
        const idx = player.bagGear.findIndex(x => x && x.uid === uid);
        if (idx === -1) return false;
        const item = player.bagGear[idx];
        if (item.locked) {
          showToast("🔒 Trang bị đang khóa chống tách — hãy mở khóa trước khi phân giải!");
          return false;
        }
        const dust = window.EquipmentSystem.getSalvageValue(item);
        player.bagGear.splice(idx, 1);
        player.insuredGearIds = (player.insuredGearIds || []).filter(id => id !== uid);
        inventory.refineDust = (inventory.refineDust || 0) + dust;
        window.SaveSystem.saveMeta({ refineDust: inventory.refineDust });
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        showToast(`♻ Phân giải ${item.name} → +${dust} ⚙ Tinh Thiết!`);
        updateHUD();
        return true;
      },
      salvageBulkBag: () => {
        if (!player || !window.EquipmentSystem) return 0;
        const insSet = new Set(player.insuredGearIds || []);
        let count = 0;
        let totalDust = 0;
        player.bagGear = player.bagGear.filter(it => {
          if (!it) return false;
          if (!it.locked && !insSet.has(it.uid) && (it.rarity === "common" || it.rarity === "spirit")) {
            count++;
            totalDust += window.EquipmentSystem.getSalvageValue(it);
            return false;
          }
          return true;
        });
        if (count === 0) {
          showToast("♻ Không có trang bị Phàm/Linh (chưa khóa) nào trong Hành Trang để phân giải nhanh!");
          return 0;
        }
        inventory.refineDust = (inventory.refineDust || 0) + totalDust;
        window.SaveSystem.saveMeta({ refineDust: inventory.refineDust });
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        showToast(`♻ Đã phân giải ${count} món Phàm/Linh → +${totalDust} ⚙ Tinh Thiết!`);
        updateHUD();
        return count;
      },
      salvageChestItem: (uid) => {
        if (!window.EquipmentSystem) return false;
        const idx = chestItems.findIndex(x => x && x.uid === uid);
        if (idx === -1) return false;
        const item = chestItems[idx];
        if (item.locked) {
          showToast("🔒 Trang bị trong Rương đang khóa — hãy mở khóa trước khi phân giải!");
          return false;
        }
        const dust = window.EquipmentSystem.getSalvageValue(item);
        chestItems.splice(idx, 1);
        inventory.refineDust = (inventory.refineDust || 0) + dust;
        window.SaveSystem.saveChest(chestItems);
        window.SaveSystem.saveMeta({ refineDust: inventory.refineDust });
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        showToast(`♻ Phân giải từ Rương: ${item.name} → +${dust} ⚙ Tinh Thiết!`);
        updateHUD();
        return true;
      },
      salvageBulkChest: () => {
        if (!window.EquipmentSystem) return 0;
        let count = 0;
        let totalDust = 0;
        chestItems = chestItems.filter(it => {
          if (!it) return false;
          if (!it.locked && (it.rarity === "common" || it.rarity === "spirit")) {
            count++;
            totalDust += window.EquipmentSystem.getSalvageValue(it);
            return false;
          }
          return true;
        });
        if (count === 0) {
          showToast("♻ Không có trang bị Phàm/Linh chưa khóa nào trong Rương để phân giải!");
          return 0;
        }
        inventory.refineDust = (inventory.refineDust || 0) + totalDust;
        window.SaveSystem.saveChest(chestItems);
        window.SaveSystem.saveMeta({ refineDust: inventory.refineDust });
        if (window.Audio8Bit) window.Audio8Bit.play("craft");
        saveCurrentRun(true);
        showToast(`♻ Đã phân giải ${count} món Phàm/Linh trong Rương → +${totalDust} ⚙ Tinh Thiết!`);
        updateHUD();
        return count;
      },
      sortBag: () => {
        if (!player || !window.EquipmentSystem) return;
        window.EquipmentSystem.sortGearList(player.bagGear, new Set(player.insuredGearIds || []));
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        saveCurrentRun(true);
      },
      sortChest: () => {
        if (!window.EquipmentSystem) return;
        window.EquipmentSystem.sortGearList(chestItems);
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        window.SaveSystem.saveChest(chestItems);
      },
      depositToChest: (uid) => {
        if (!canAccessStorageChestNow()) {
          showToast("📍 Hãy đứng gần Rương Linh Khố tại Làng Tán Tu để cất đồ!");
          return false;
        }
        const maxC = window.EquipmentSystem?.MAX_CHEST_SLOTS || 40;
        if (chestItems.length >= maxC) {
          showToast(`📦 Rương Linh Khố đã đầy (${maxC}/${maxC})!`);
          return false;
        }
        const idx = player.bagGear.findIndex(x => x && x.uid === uid);
        if (idx === -1) return false;
        const [it] = player.bagGear.splice(idx, 1);
        player.insuredGearIds = (player.insuredGearIds || []).filter(id => id !== uid);
        chestItems.push(it);
        if (window.Audio8Bit) window.Audio8Bit.play("pickup");
        window.SaveSystem.saveChest(chestItems);
        saveCurrentRun(true);
        showToast(`📦 Đã cất ${it.name} vào Rương Linh Khố (${chestItems.length}/${maxC})!`);
        updateHUD();
        return true;
      },
      depositAllUnlocked: () => {
        if (!canAccessStorageChestNow()) {
          showToast("📍 Hãy đứng gần Rương Linh Khố để cất nhanh!");
          return 0;
        }
        const maxC = window.EquipmentSystem?.MAX_CHEST_SLOTS || 40;
        const insSet = new Set(player.insuredGearIds || []);
        let moved = 0;
        const remain = [];
        for (const it of player.bagGear) {
          if (!it) continue;
          if (!it.locked && !insSet.has(it.uid) && chestItems.length < maxC) {
            chestItems.push(it);
            moved++;
          } else {
            remain.push(it);
          }
        }
        player.bagGear = remain;
        if (moved > 0) {
          if (window.Audio8Bit) window.Audio8Bit.play("pickup");
          window.SaveSystem.saveChest(chestItems);
          saveCurrentRun(true);
          showToast(`📦 Đã cất nhanh ${moved} món vào Rương Linh Khố!`);
          updateHUD();
        } else {
          showToast("📦 Không có món chưa khóa nào để cất hoặc Rương đã đầy!");
        }
        return moved;
      },
      withdrawFromChest: (uid, autoEquip = false) => {
        if (!canAccessStorageChestNow()) {
          showToast("📍 Hãy về Quảng Trường Làng Tán Tu đứng cạnh Rương Linh Khố bấm [G] để lấy đồ!");
          return false;
        }
        const idx = chestItems.findIndex(x => x && x.uid === uid);
        if (idx === -1) return false;
        const item = chestItems[idx];
        recordGearInCodex(item);
        if (autoEquip) {
          const prev = player.equippedGear[item.slot] || null;
          player.equippedGear[item.slot] = item;
          if (prev) chestItems[idx] = prev;
          else chestItems.splice(idx, 1);
          player.syncDerivedStats();
          if (window.Audio8Bit) window.Audio8Bit.play("craft");
          window.SaveSystem.saveChest(chestItems);
          saveCurrentRun(true);
          showToast(`⚔ Đã lấy từ Rương & mặc thẳng: ${item.name}!`);
          updateHUD();
          return true;
        }
        const maxB = window.EquipmentSystem?.MAX_BAG_SLOTS || 24;
        if (player.bagGear.length >= maxB) {
          showToast(`🎒 Hành Trang đã đầy (${maxB}/${maxB})!`);
          return false;
        }
        chestItems.splice(idx, 1);
        player.bagGear.push(item);
        if (window.Audio8Bit) window.Audio8Bit.play("pickup");
        window.SaveSystem.saveChest(chestItems);
        saveCurrentRun(true);
        showToast(`📥 Đã lấy ${item.name} về Hành Trang!`);
        updateHUD();
        return true;
      },
      useBagConsumable: (kind) => consumeFieldItem(kind),
      swapWeaponSlots: (idxA, idxB) => {
        if (!player || !world) return false;
        if (world.currentMapId !== "village" && world.currentMapId !== "sandbox") {
          showToast("📍 Chỉ có thể đảo thứ tự Ô Pháp Bảo khi đang ở Làng Tán Tu hoặc Phòng Thử Nghiệm!");
          return false;
        }
        const ok = player.swapWeaponSlots(idxA, idxB);
        if (ok) {
          const r = player.getResonance();
          if (r && r.id) codex.resonances[r.id] = true;
          if (window.Audio8Bit) window.Audio8Bit.play("craft");
          saveCurrentRun(true);
          updateHUD();
          showToast(`⇄ Đã đảo Ô ${idxA + 1} ↔ Ô ${idxB + 1}${r ? ` • Hợp Bích: ${r.name}!` : "!"}`);
        }
        return ok;
      },
      openBlacksmithGearTab: (uid = null, source = null) => {
        closeStatusModal();
        activeSmithTab = "gear";
        if (uid && source) {
          smithSelectedRef = { source, id: uid };
          smithLockedAffixes = [];
        }
        openNpcModal("luyen_khi");
      }
    });
  }

  function openStatusModal(initialTab = "char") {
    if (gameState !== "PLAYING" || !dom.statusModal) return;
    closeAllFloatingModals();
    initGearHubBridge();
    statusOpen = true;
    keys = {};
    if (player && (player.state === "WALK" || player.state === "RUN")) player.state = "IDLE";
    if (window.TouchControls) window.TouchControls.resetTouches();
    dom.statusModal.classList.remove("hidden");
    if (window.GearHubUI) window.GearHubUI.switchTab(initialTab, true);
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    updateHUD();
  }

  function closeStatusModal() {
    if (!statusOpen) return;
    statusOpen = false;
    if (dom.statusModal) dom.statusModal.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  function toggleStatusModal(tabHint = "char") {
    if (statusOpen) {
      if (window.GearHubUI && window.GearHubUI.getActiveTab() !== tabHint) {
        window.GearHubUI.switchTab(tabHint, false);
        return;
      }
      closeStatusModal();
    } else {
      openStatusModal(tabHint);
    }
  }

  function openPause(defaultTab = "main") {
    if (gameState !== "PLAYING") return;
    closeAllFloatingModals();
    if (meridian && meridian.active) meridian.cancel();
    gameState = "PAUSED";
    keys = {};
    if (window.TouchControls) window.TouchControls.resetTouches();
    if (!trialState.active && !tamMaBoss) saveCurrentRun(true);
    if (window.Audio8Bit) window.Audio8Bit.play("pause");
    switchPauseTab(defaultTab);
    renderPauseModal();
    window.SandboxUI?.syncPause(sandboxMode);
    document.getElementById("pause-modal").classList.remove("hidden");
    syncTouchUI();
  }

  function closePause() {
    if (gameState !== "PAUSED") return;
    gameState = "PLAYING";
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    document.getElementById("pause-modal").classList.add("hidden");
    syncTouchUI();
  }

  function togglePause() {
    if (gameState === "PLAYING") openPause("main");
    else if (gameState === "PAUSED") closePause();
  }

  function openMeridianBreakthrough() {
    if (!player || !player.canBreakthrough() || tamMaBoss || trialState.active) return;
    if (player.realmIndex >= 4) {
      openHoaThanModal();
      return;
    }
    closeAllFloatingModals();
    if (window.TouchControls) window.TouchControls.resetTouches();
    player.state = "MEDITATING";
    meridian.open(player);
    syncTouchUI();
  }

  function openAscensionVictoryModal() {
    closeAllFloatingModals();
    gameState = "PAUSED";
    keys = {};
    if (window.TouchControls) window.TouchControls.resetTouches();
    const meta = window.SaveSystem.loadMeta();
    const ascCount = (meta.ascensions || 0) + 1;
    player.ngoDaoPoints = (player.ngoDaoPoints || 0) + 3;
    player.advanceRealm(); // Tiến nhập Hóa Thần (Bán Tiên)
    window.SaveSystem.saveMeta({
      ngoDaoPoints: player.ngoDaoPoints,
      daoTalents: player.daoTalents,
      ascensions: ascCount,
      highestRealm: player.realmIndex,
      totalCommissions,
      codex,
      codexClaimed,
      highestTrialFloor,
      achievementsClaimed,
      stats: metaStats
    });
    saveCurrentRun(true);
    if (window.Audio8Bit) window.Audio8Bit.play("ascension");

    document.getElementById("ascension-summary").innerHTML = `
      <p><b>✦ Chúc mừng Đạo Hữu đã trảm diệt Tâm Ma Bản Thể, vượt qua Cửu Trùng Lôi Kiếp!</b></p>
      <p>• <b>Hành trình:</b> Khe Lưu #${window.SaveSystem.getActiveSlot()} • Kiếp thứ #${player.lifeNumber} • Tổng số lần Phi Thăng: <b>${ascCount}</b></p>
      <p>• <b>Bản Mệnh Pháp Bảo:</b> ${player.getArtifactName()} (${player.weaponSlots.map(e => e.toUpperCase()).join(" + ") || "PHÔI KIẾM"})</p>
      <p>• <b>Đạo Quả Ban Thưởng:</b> Nhận <b>+3 ☯ Điểm Ngộ Đạo Vĩnh Viễn</b> (Hiện có: <b>${player.ngoDaoPoints} ☯</b>) — Bấm <b>[B]</b> tại Hóa Thần để Ngưng Tụ Tu Vi dư!</p>
    `;
    document.getElementById("ascension-modal").classList.remove("hidden");
    updateHUD();
  }

  function startNewGame() {
    leaveSandboxState();
    trialState.active = false;
    document.getElementById("trial-hud-banner")?.classList.add("hidden");
    if (window.Audio8Bit) {
      window.Audio8Bit.unlock();
      window.Audio8Bit.play("ui_click");
      window.Audio8Bit.startBgm();
    }
    closeAllFloatingModals();
    initFreshRun();
    saveCurrentRun(true);
    document.getElementById("start-overlay").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("ascension-modal").classList.add("hidden");
    gameState = "PLAYING";
    syncTouchUI();
    addFloatText(player.x, player.y - 70, `✦ Khởi hành từ Làng Tán Tu (Khe #${window.SaveSystem.getActiveSlot()} • Kiếp #${player.lifeNumber})!`, "#0c7d74", 15);
  }

  function continueSavedGame() {
    leaveSandboxState();
    trialState.active = false;
    document.getElementById("trial-hud-banner")?.classList.add("hidden");
    const data = window.SaveSystem.loadGame();
    if (!data) {
      startNewGame();
      return;
    }
    if (window.Audio8Bit) {
      window.Audio8Bit.unlock();
      window.Audio8Bit.play("ui_click");
      window.Audio8Bit.startBgm();
    }
    closeAllFloatingModals();
    applyLoadedData(data);
    document.getElementById("start-overlay").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("ascension-modal").classList.add("hidden");
    gameState = "PLAYING";
    syncTouchUI();
    showToast(`📂 Khe #${window.SaveSystem.getActiveSlot()}: Kiếp #${player.lifeNumber} (${player.getRealm().name}) • ${world.getCurrentMap().shortName}!`);
  }

  function getActiveDirectionalInput() {
    if (hasBlockingPlayModal()) return { x: 0, y: 0, shift: false, mag: 0 };
    const tMove = (window.TouchControls && window.TouchControls.isActive())
      ? window.TouchControls.getMoveInput()
      : null;
    if (tMove && tMove.active) {
      return { x: tMove.x, y: tMove.y, shift: !!tMove.shift, mag: tMove.mag || 1 };
    }
    return {
      x: (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0),
      y: (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0),
      shift: !!keys["shift"],
      mag: 1
    };
  }

  function performCycleFlag() {
    if (gameState !== "PLAYING" || hasBlockingPlayModal() || !arrays || !player) return null;
    const f = arrays.cycleFlag();
    addFloatText(player.x, player.y - 60, `Chọn: ${f.name}`, f.color, 12);
    return f;
  }

  function performPlantFlag() {
    if (gameState !== "PLAYING" || hasBlockingPlayModal() || !arrays || !player) return { ok: false };
    const res = arrays.plantFlag(player);
    if (res.ok) {
      if (player.getAgeTier() === "middle") emitMiddleAgePullPulse();
      if (res.formedNew) notifyCommissionEvent("array_form");
      if (!trialState.active) saveCurrentRun(true);
    }
    addFloatText(player.x, player.y - 60, res.ok ? `Cắm ${res.flag.name}` : res.reason, res.ok ? res.flag.color : "#b5281e", 12);
    return res;
  }

  function performRecallFlag() {
    if (gameState !== "PLAYING" || hasBlockingPlayModal() || !arrays || !player) return { ok: false };
    const rec = arrays.recallNearestFlag(player);
    addFloatText(
      player.x, player.y - 62,
      rec.ok ? `Thu hồi ${rec.flag.type.toUpperCase()} Kỳ (+${rec.refund} Khí)` : rec.reason,
      rec.ok ? "#0e7a72" : "#b5281e", 12
    );
    return rec;
  }

  function performStartForge() {
    if (gameState !== "PLAYING" || npcModalOpen || !forge || !world || !player) return { ok: false };
    const biome = world.getBiomeAt(player.x, player.y);
    const res = forge.start(player, biome, inventory, world.weather?.activeType || null);
    if (res.ok && !trialState.active) saveCurrentRun(true);
    addFloatText(player.x, player.y - 72, res.msg, res.ok ? "#b87c14" : "#b5281e", 13);
    return res;
  }

  function performSuppressForge() {
    if (gameState !== "PLAYING" || npcModalOpen || !forge || !player) return false;
    const ok = forge.suppressFire(player);
    if (ok) {
      spawnParticles(forge.x, forge.y - 24, "#45f0df", 14);
      addFloatText(forge.x, forge.y - 80, "Áp Hỏa Thành Công! (-30% Nhiệt)", "#0e7a72", 13);
    } else if (forge.active && player.qi < 15) {
      addFloatText(player.x, player.y - 68, "Cần 15 Linh Lực để Áp Hỏa!", "#b5281e", 12);
    }
    return ok;
  }

  function performAbortForge() {
    if (gameState !== "PLAYING" || !forge || !player) return { ok: false };
    const res = forge.abortForge(player, inventory);
    if (res.ok) {
      spawnParticles(player.x, player.y - 22, "#45f0df", 16);
      addFloatText(player.x, player.y - 78, res.msg, "#0e7a72", 13);
      showToast(res.msg);
      if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
      updateHUD();
    } else if (res.msg) {
      addFloatText(player.x, player.y - 66, res.msg, "#b5281e", 12);
    }
    return res;
  }

  function cycleReforgeSlotQuick() {
    if (!player) return 0;
    const maxS = player.getMaxWeaponSlots();
    if (maxS <= 1) {
      addFloatText(player.x, player.y - 62, "🎯 Hiện mở 1 Ô Pháp Bảo (Kim Đan mở Ô 2 • Nguyên Anh mở Ô 3)", "#8a5a08", 12);
      return 0;
    }
    const nxt = ((player.selectedReforgeSlot || 0) + 1) % maxS;
    const chosen = player.selectReforgeSlot(nxt);
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    addFloatText(player.x, player.y - 64, `🎯 Đã chọn Ô ${chosen + 1}/${maxS} làm mục tiêu Rèn Tẩy [R]!`, "#b87c14", 12);
    updateHUD();
    return chosen;
  }

  function toggleThuLiem() {
    if (!player) return false;
    player.thuLiemMode = !player.thuLiemMode;
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    const msg = player.thuLiemMode
      ? "☯ Thu Liễm Kiếm Ý: BẬT (Đòn Mở Thế dừng ở 1 HP & Kiếm Linh kiềm sát trên thú thường!)"
      : "⚔ Thu Liễm Kiếm Ý: TẮT (Toàn lực xuất kiếm!)";
    addFloatText(player.x, player.y - 68, player.thuLiemMode ? "☯ Thu Liễm Kiếm Ý: BẬT" : "⚔ Thu Liễm Kiếm Ý: TẮT", player.thuLiemMode ? "#0e8077" : "#b87c14", 13);
    showToast(msg);
    if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
    updateHUD();
    return player.thuLiemMode;
  }

  const QUICK_BELT_DEFS = [
    { key: "herb",    icon: "🌿", short: "Thảo",       name: "Linh Thảo" },
    { key: "linh_lo", icon: "💧", short: "Linh Lộ",    name: "Bình Tụ Khí Linh Lộ" },
    { key: "han",     icon: "❄",  short: "Hàn Tức",    name: "Hàn Tức Đan" },
    { key: "luu",     icon: "🍃", short: "Lưu Khí",    name: "Lưu Khí Đan" },
    { key: "pha",     icon: "⚡", short: "Phá Chướng", name: "Phá Chướng Đan" },
    { key: "tho",     icon: "🍑", short: "Dưỡng Thọ",  name: "Dưỡng Thọ Đan" }
  ];

  function getQuickBeltCount(key) {
    if (!player) return 0;
    if (key === "herb") return inventory.herbs || 0;
    return player.elixirs?.[key] || 0;
  }

  function getQuickBeltInfo() {
    const curKey = player?.quickBeltItem || "herb";
    const def = QUICK_BELT_DEFS.find(x => x.key === curKey) || QUICK_BELT_DEFS[0];
    return {
      key: def.key,
      icon: def.icon,
      short: def.short,
      name: def.name,
      count: getQuickBeltCount(def.key)
    };
  }

  function cycleQuickBelt() {
    if (!player) return null;
    const curIdx = Math.max(0, QUICK_BELT_DEFS.findIndex(x => x.key === (player.quickBeltItem || "herb")));
    const nxt = QUICK_BELT_DEFS[(curIdx + 1) % QUICK_BELT_DEFS.length];
    player.quickBeltItem = nxt.key;
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    const cnt = getQuickBeltCount(nxt.key);
    addFloatText(player.x, player.y - 62, `Đai Lưng [X]: ${nxt.icon} ${nxt.name} (x${cnt})`, "#0e7a72", 12);
    if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
    updateHUD();
    return getQuickBeltInfo();
  }

  function consumeFieldItem(kind) {
    if (!player) return false;
    if (kind === "herb") {
      if ((inventory.herbs || 0) < 1) {
        showToast("🌿 Không còn Linh Thảo trong túi!");
        return false;
      }
      if ((player.herbUseCooldown || 0) > 0) {
        showToast(`🌿 Đang điều tức thảo dược (${player.herbUseCooldown.toFixed(1)}s)...`);
        return false;
      }
      inventory.herbs--;
      player.herbUseCooldown = 2.5;
      player.hp = Math.min(player.maxHp, player.hp + 30);
      player.qi = Math.min(player.maxQi, player.qi + 20);
      if (window.Audio8Bit) window.Audio8Bit.play("heal_shrine");
      spawnParticles(player.x, player.y - 20, "#45f0df", 14);
      addFloatText(player.x, player.y - 68, "🌿 +30 HP • +20 Khí!", "#0d8a81", 13);
      if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
      showToast("🌿 Dùng Linh Thảo: +30 HP & +20 Linh Lực!");
      updateHUD();
      return true;
    }

    if ((player.elixirs?.[kind] || 0) < 1) {
      const d = QUICK_BELT_DEFS.find(x => x.key === kind);
      showToast(`⚗ Không còn ${d ? d.name : "Đan Dược"} để dùng!`);
      return false;
    }
    player.elixirs[kind]--;
    if (kind === "linh_lo") {
      player.spiritDewTimer = 120;
      player.qi = Math.min(player.maxQi, player.qi + 25);
      addFloatText(player.x, player.y - 70, "💧 Tụ Khí Linh Lộ! (+25 Khí & 120s Hồi Khí/Tốc)", "#45f0df", 13);
      showToast("💧 Dùng Bình Tụ Khí Linh Lộ: +25 Khí, +35% Hồi Khí & +10% Tốc chạy trong 120s!");
    } else if (kind === "tho") {
      player.lifespan += 10;
      player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
      player.syncDerivedStats();
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.4));
      addFloatText(player.x, player.y - 70, "🍑 +10 Năm Thọ & +40% HP!", "#ffd647", 13);
      showToast("🍑 Uống Dưỡng Thọ Đan: +10 năm Thọ Nguyên & Hồi 40% HP!");
    } else if (kind === "han") {
      player.qi = Math.min(player.maxQi, player.qi + Math.round(player.maxQi * 0.45));
      addFloatText(player.x, player.y - 70, "❄ +45% Linh Lực!", "#4de3ff", 13);
      showToast("❄ Uống Hàn Tức Đan: Hồi ngay +45% Linh Lực!");
    } else if (kind === "luu") {
      player.luuBuffTimer = 45;
      addFloatText(player.x, player.y - 70, "🍃 Lưu Khí 45s (+20% Tốc & +40% Hồi Khí)!", "#3bd655", 13);
      showToast("🍃 Uống Lưu Khí Đan: +20% Tốc chạy & +40% Hồi Khí trong 45s!");
    } else if (kind === "pha") {
      player.exp += 35;
      addFloatText(player.x, player.y - 70, "⚡ +35 Tu Vi Cảnh Giới!", "#ffd647", 13);
      showToast("⚡ Uống Phá Chướng Đan: +35 Tu Vi Cảnh Giới!");
    }
    if (window.Audio8Bit) window.Audio8Bit.play("heal_shrine");
    spawnParticles(player.x, player.y - 20, "#ffd647", 18);
    if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
    updateHUD();
    return true;
  }

  function useQuickBelt() {
    if (gameState !== "PLAYING" || !player) return false;
    return consumeFieldItem(player.quickBeltItem || "herb");
  }

  // ===================== HỆ THỐNG MODAL PHỤ TRỢ PHASE 2 =====================
  let worldMapSelectedId = null;

  function closeAllFloatingModals() {
    statusOpen = false;
    npcModalOpen = false;
    worldMapOpen = false;
    trialModalOpen = false;
    hoaThanModalOpen = false;
    tombChoiceOpen = false;
    confirmReincOpen = false;
    saveIoOpen = false;
    pendingTombRef = null;
    dom.statusModal?.classList.add("hidden");
    dom.npcModal?.classList.add("hidden");
    document.getElementById("worldmap-modal")?.classList.add("hidden");
    document.getElementById("trial-modal")?.classList.add("hidden");
    document.getElementById("hoa-than-modal")?.classList.add("hidden");
    document.getElementById("tomb-choice-modal")?.classList.add("hidden");
    document.getElementById("confirm-reincarnate-modal")?.classList.add("hidden");
    document.getElementById("save-io-modal")?.classList.add("hidden");
    document.getElementById("guide-modal")?.classList.add("hidden");
    window.SandboxUI?.close();
  }

  function hasBlockingPlayModal() {
    return !!(
      npcModalOpen ||
      statusOpen ||
      worldMapOpen ||
      trialModalOpen ||
      hoaThanModalOpen ||
      tombChoiceOpen ||
      confirmReincOpen ||
      saveIoOpen
    );
  }

  function openConfirmReincarnateModal() {
    if (gameState !== "PLAYING" || !player) return false;
    if (sandboxMode) {
      triggerReincarnation("Tự Nguyện Tọa Hóa!");
      return true;
    }
    closeAllFloatingModals();
    confirmReincOpen = true;
    keys = {};
    if (player.state === "WALK" || player.state === "RUN") player.state = "IDLE";
    if (window.TouchControls) window.TouchControls.resetTouches();
    const descEl = document.getElementById("confirm-reinc-desc");
    if (descEl) {
      const willLeaveTomb = !world.isSafeZone() && !world.isTrial() && (player.weaponSlots.length > 0 || player.realmIndex > 0 || Object.values(player.equippedGear || {}).some(Boolean));
      const insCnt = Array.isArray(player.insuredGearIds) ? player.insuredGearIds.length : 0;
      descEl.innerHTML = `
        Đạo hữu chắc chắn muốn chủ động <b>Tọa Hóa</b> tại <b>${world.getCurrentMap().shortName}</b> để bước sang <b>Kiếp #${player.lifeNumber + 1}</b>?<br/>
        • <b>Cổ Mộ Tiền Kiếp:</b> ${willLeaveTomb ? "Sẽ kết tụ Cổ Mộ lưu giữ Kiếm, Tôi Luyện, Cực Hỏa, Công Pháp &amp; Bảo Giáp đang mặc." : "<span style='color:#a8241d;'>Đang ở Làng An Toàn / Vấn Đạo Đài hoặc chưa đủ căn cơ — KHÔNG để lại Cổ Mộ!</span>"}<br/>
        • <b>Bảo Hộ Hành Trang:</b> <b>${insCnt}/2</b> món có ấn ☯ Bảo Hộ sẽ chuyển vào Rương Linh Khố; đồ lẻ còn lại hóa thành ⚙ Tinh Thiết.
      `;
    }
    document.getElementById("confirm-reincarnate-modal")?.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    return true;
  }

  function closeConfirmReincarnateModal() {
    if (!confirmReincOpen) return;
    confirmReincOpen = false;
    document.getElementById("confirm-reincarnate-modal")?.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  function openTombChoiceModal(tomb) {
    if (!tomb || tomb.opened || !player) return false;
    closeAllFloatingModals();
    pendingTombRef = tomb;
    tombChoiceOpen = true;
    keys = {};
    if (player.state === "WALK" || player.state === "RUN") player.state = "IDLE";
    if (window.TouchControls) window.TouchControls.resetTouches();
    const elemNames = { wood: "Mộc", ice: "Băng", fire: "Hỏa", thunder: "Lôi" };
    const curSlots = player.weaponSlots.map(e => elemNames[e] || e).join(" + ") || "Phôi Sắt";
    const tombSlots = (tomb.weaponSlots || []).map(e => elemNames[e] || e).join(" + ") || "Phôi Sắt";
    const descEl = document.getElementById("tomb-choice-desc");
    if (descEl) {
      descEl.innerHTML = `
        <p><b>⚰ Cổ Mộ Kiếp #${tomb.lifeNum} (${tomb.realmName}):</b></p>
        <p>• <b>Pháp Bảo Cổ Mộ:</b> <b>${tombSlots}</b>${tomb.weaponRefineLv ? ` [Tôi +${tomb.weaponRefineLv}]` : ""}${tomb.extremeForgeStacks ? ` [Cực Hỏa x${tomb.extremeForgeStacks}]` : ""}${(tomb.realmIndex || 0) > player.realmIndex ? " <span style='color:#a8241d;'>(Vượt Cảnh — cần Giải Ấn)</span>" : ""}</p>
        <p>• <b>Kiếm Đang Cầm:</b> <b>${player.getArtifactName()} (${curSlots})</b>${player.weaponRefineLv ? ` [Tôi +${player.weaponRefineLv}]` : ""}${player.extremeForgeStacks ? ` [Cực Hỏa x${player.extremeForgeStacks}]` : ""}</p>
        <p>• <b>Di Vật Đi Kèm:</b> <b>${tomb.equippedGear?.length || 0} Bảo Giáp</b> + Công Pháp Tiền Kiếp + <b>55 Tu Vi</b>.</p>
      `;
    }
    document.getElementById("tomb-choice-modal")?.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    return true;
  }

  function closeTombChoiceModal() {
    if (!tombChoiceOpen) return;
    tombChoiceOpen = false;
    pendingTombRef = null;
    document.getElementById("tomb-choice-modal")?.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  // Mở Cổ Mộ an toàn (F2): bảo toàn trọn vẹn 1–3 Ô Kiếm + Cực Hỏa, cho chọn giữ kiếm hiện tại & rớt GroundDrop nếu đầy Túi+Rương
  function claimTombInheritance(t, inheritSword = true) {
    if (!t || t.opened || !player || !world) return false;
    t.opened = true;
    pendingTombRef = null;
    tombChoiceOpen = false;
    document.getElementById("tomb-choice-modal")?.classList.add("hidden");
    metaStats.tombsOpened = (metaStats.tombsOpened || 0) + 1;

    let inheritedSwordTag = false;
    if (inheritSword && Array.isArray(t.weaponSlots) && t.weaponSlots.length > 0) {
      player.weaponSlots = t.weaponSlots.slice(0, 3);
      player.weaponOriginRealm = t.realmIndex || 0;
      player.selectReforgeSlot(0);
      inheritedSwordTag = true;
      const resCombo = player.getResonance();
      if (resCombo && resCombo.id) codex.resonances[resCombo.id] = true;
    }

    let inheritedRefine = false;
    if (inheritSword && t.weaponRefineLv && t.weaponRefineLv > (player.weaponRefineLv || 0)) {
      player.weaponRefineLv = t.weaponRefineLv;
      inheritedRefine = true;
    }
    if (inheritSword && t.extremeForgeStacks && t.extremeForgeStacks > (player.extremeForgeStacks || 0)) {
      player.extremeForgeStacks = Math.min(3, t.extremeForgeStacks);
    }

    let inheritedScrolls = 0;
    if (t.scrollLevels && typeof t.scrollLevels === "object") {
      for (const [sId, sLv] of Object.entries(t.scrollLevels)) {
        if (sLv > 0 && player.setScrollLevel(sId, sLv)) inheritedScrolls++;
      }
    }
    const gotNewScroll = player.addScroll(t.scrollId, 1);
    if (gotNewScroll) inheritedScrolls++;

    const scrName = window.GAME_CONFIG.scrollTypes[t.scrollId]?.name || "Tàn Quyển Cổ";
    player.exp += 55;

    let inheritedGearCnt = 0;
    let droppedOverflowCnt = 0;
    if (Array.isArray(t.equippedGear) && t.equippedGear.length > 0) {
      for (const gItem of t.equippedGear) {
        if (!gItem || !gItem.slot) continue;
        recordGearInCodex(gItem);
        inheritedGearCnt++;
        if (!player.equippedGear[gItem.slot]) {
          player.equippedGear[gItem.slot] = gItem;
        } else if (player.bagGear.length < (window.EquipmentSystem?.MAX_BAG_SLOTS || 24)) {
          player.bagGear.push(gItem);
        } else if (chestItems.length < (window.EquipmentSystem?.MAX_CHEST_SLOTS || 40)) {
          chestItems.push(gItem);
        } else {
          droppedOverflowCnt++;
          const gRar = window.EquipmentSystem?.RARITIES?.[gItem.rarity];
          drops.push(new window.GroundDrop(t.x + (Math.random() * 30 - 15), t.y + 12, {
            kind: "gear_drop",
            quality: "high",
            name: gItem.name,
            gearItem: gItem,
            color: gRar?.dropColor || "#ffd647"
          }));
        }
      }
    }

    player.syncDerivedStats();
    if (window.Audio8Bit) window.Audio8Bit.play("tomb_open");
    spawnParticles(t.x, t.y - 20, "#45f0df", 28);
    saveCurrentRun(true);
    syncTouchUI();
    updateHUD();

    const bonusBits = [];
    if (inheritedSwordTag) bonusBits.push(player.getArtifactName());
    else bonusBits.push("Giữ Kiếm Hiện Tại");
    if (inheritedGearCnt > 0) bonusBits.push(`${inheritedGearCnt} Bảo Giáp${droppedOverflowCnt ? ` (${droppedOverflowCnt} rớt đất)` : ""}`);
    if (inheritedRefine) bonusBits.push(`Tôi +${player.weaponRefineLv}`);
    if (inheritedScrolls > 0) bonusBits.push(gotNewScroll ? scrName : `${inheritedScrolls} Công Pháp`);
    bonusBits.push("+55 Tu Vi");
    addFloatText(t.x, t.y - 78, `✦ Kế thừa Kiếp #${t.lifeNum}: ${bonusBits.join(" • ")}!`, "#0d8a81", 14);
    return true;
  }

  // Hoạ Đồ Ngũ Phương Linh Giới ([Tab] / Click Minimap — F25)
  function renderWorldMapModal() {
    if (!worldMapOpen || !world || !player) return;
    const overviewEl = document.getElementById("worldmap-overview");
    const detailHead = document.getElementById("worldmap-detail-head");
    const detailCanvas = document.getElementById("worldmap-detail-canvas");
    if (!overviewEl || !detailCanvas) return;

    const zoneIds = ["village", "wood", "ice", "fire", "thunder", "trial"];
    if (!worldMapSelectedId || !window.GAME_CONFIG.maps[worldMapSelectedId]) {
      worldMapSelectedId = world.currentMapId === "sandbox" ? "sandbox" : (zoneIds.includes(world.currentMapId) ? world.currentMapId : "village");
    }

    const trk = village ? village.getTrackedCommission() : null;
    const allTombs = world.tombs || [];
    const weatherIcons = {
      spirit_rain: "🌧 Mưa Linh Vũ",
      rain: "🌧 Mưa Rừng",
      blizzard: "❄ Bão Tuyết",
      magma_surge: "🔥 Địa Hỏa",
      thunder_storm: "⚡ Bão Lôi"
    };

    const displayList = world.currentMapId === "sandbox" ? ["sandbox", ...zoneIds] : zoneIds;
    overviewEl.innerHTML = displayList.map(zId => {
      const mCfg = window.GAME_CONFIG.maps[zId];
      if (!mCfg) return "";
      const isHere = world.currentMapId === zId;
      const isSel = worldMapSelectedId === zId;
      const unopenedCnt = allTombs.filter(t => !t.opened && t.mapId === zId).length;
      const hasComm = !!(trk && !trk.claimed && trk.targetBiome === zId);
      const hasKyNgo = !!(world.kyNgo && world.kyNgo.mapId === zId);
      const wTxt = (isHere && world.weather?.activeType) ? (weatherIcons[world.weather.activeType] || "") : "";
      const badges = [];
      if (isHere) badges.push(`<span style="color:#0c7d74;font-weight:800;">🟢 Đang đứng</span>`);
      if (unopenedCnt > 0) badges.push(`<span style="color:#1b6b63;">⚰ Cổ Mộ: ${unopenedCnt}</span>`);
      if (hasComm) badges.push(`<span style="color:#b85c00;">📌 Ủy Thác</span>`);
      if (hasKyNgo) badges.push(`<span style="color:#b87c14;">🌟 Kỳ Ngộ!</span>`);
      if (wTxt) badges.push(`<span>${wTxt}</span>`);
      if (zId === "trial") badges.push(`<span>🏆 Cao nhất: Tầng ${highestTrialFloor}/9</span>`);
      return `
        <button type="button" class="worldmap-zone-card ${isSel ? "active" : ""} ${isHere ? "is-current" : ""}" data-wm-zone="${zId}">
          <div class="wm-card-top">
            <b>${mCfg.shortName || mCfg.name}</b>
            <span class="wm-diff">${mCfg.difficulty || ""}</span>
          </div>
          <div class="wm-card-sub">${mCfg.name}</div>
          <div class="wm-card-badges">${badges.join(" • ") || "Linh khí bình ổn"}</div>
        </button>
      `;
    }).join("");

    const selCfg = window.GAME_CONFIG.maps[worldMapSelectedId] || world.getCurrentMap();
    if (detailHead) {
      detailHead.textContent = `📍 Chi Tiết: ${selCfg.name}${worldMapSelectedId === world.currentMapId ? " (Hiện Tại)" : ""}`;
    }

    const dCtx = detailCanvas.getContext("2d");
    const cw = detailCanvas.width, ch = detailCanvas.height;
    const mw = selCfg.w || 1600, mh = selCfg.h || 1200;
    const sx = cw / mw, sy = ch / mh;

    dCtx.clearRect(0, 0, cw, ch);
    dCtx.fillStyle = selCfg.bgColor || "#c8be96";
    dCtx.fillRect(0, 0, cw, ch);

    // Lưới tọa độ cổ phong
    dCtx.strokeStyle = "rgba(27, 20, 14, 0.12)";
    dCtx.lineWidth = 1;
    for (let gx = 64; gx < cw; gx += 64) { dCtx.beginPath(); dCtx.moveTo(gx, 0); dCtx.lineTo(gx, ch); dCtx.stroke(); }
    for (let gy = 52; gy < ch; gy += 52) { dCtx.beginPath(); dCtx.moveTo(0, gy); dCtx.lineTo(cw, gy); dCtx.stroke(); }

    const mapData = world.ensureMapData ? world.ensureMapData(selCfg.id) : null;
    if (mapData?.hazards) {
      for (const h of mapData.hazards) {
        dCtx.fillStyle = h.type === "lava" ? "rgba(235,68,24,0.45)" : (h.type === "ice" ? "rgba(90,220,255,0.42)" : (h.type === "thunder" ? "rgba(184,92,255,0.4)" : "rgba(52,158,64,0.4)"));
        dCtx.fillRect(h.x * sx, h.y * sy, h.w * sx, h.h * sy);
      }
    }

    if (selCfg.id === "village") {
      dCtx.fillStyle = "#b8ab8e";
      dCtx.fillRect(752 * sx, 110 * sy, 96 * sx, 980 * sy);
      dCtx.fillRect(125 * sx, 552 * sy, 1350 * sx, 96 * sy);
      dCtx.fillStyle = "#45f0df";
      dCtx.fillRect(selCfg.shrineX * sx - 5, selCfg.shrineY * sy - 5, 10, 10);
      if (selCfg.chestX) {
        dCtx.fillStyle = "#ffd647";
        dCtx.fillRect(selCfg.chestX * sx - 4, selCfg.chestY * sy - 4, 8, 8);
      }
      if (selCfg.trialX) {
        dCtx.fillStyle = "#c26bff";
        dCtx.fillRect(selCfg.trialX * sx - 5, selCfg.trialY * sy - 5, 10, 10);
      }
      if (village) village.drawMinimapMarkers(dCtx, sx, sy, codex, codexClaimed);
    } else if (selCfg.heartX && selCfg.heartY) {
      dCtx.fillStyle = selCfg.accentColor || "#ff8c24";
      dCtx.fillRect(selCfg.heartX * sx - 6, selCfg.heartY * sy - 6, 12, 12);
      dCtx.strokeStyle = "#14100d";
      dCtx.strokeRect(selCfg.heartX * sx - 6, selCfg.heartY * sy - 6, 12, 12);
    }

    for (const pt of (selCfg.portals || [])) {
      dCtx.fillStyle = pt.color || "#26c9ba";
      dCtx.fillRect(pt.x * sx - 5, pt.y * sy - 5, 10, 10);
      dCtx.strokeStyle = "#14100d";
      dCtx.strokeRect(pt.x * sx - 5, pt.y * sy - 5, 10, 10);
    }

    for (const t of allTombs.filter(tb => tb.mapId === selCfg.id)) {
      dCtx.fillStyle = t.opened ? "#777777" : "#45f0df";
      dCtx.fillRect(t.x * sx - 4, t.y * sy - 4, 8, 8);
      dCtx.strokeStyle = "#14100d";
      dCtx.strokeRect(t.x * sx - 4, t.y * sy - 4, 8, 8);
    }

    if (world.kyNgo && world.kyNgo.mapId === selCfg.id) {
      dCtx.fillStyle = "#ffd647";
      dCtx.beginPath();
      dCtx.arc(world.kyNgo.x * sx, world.kyNgo.y * sy, 6, 0, Math.PI * 2);
      dCtx.fill();
      dCtx.strokeStyle = "#14100d";
      dCtx.stroke();
    }

    if (selCfg.id === world.currentMapId) {
      for (const e of enemies) {
        if (e.state === "DEAD") continue;
        dCtx.fillStyle = e.type === "tam_ma" ? "#ff0044" : (e.isAlpha ? "#ffd647" : "#b5281e");
        const sz = (e.type === "tam_ma" || e.isAlpha) ? 6 : 4;
        dCtx.fillRect(e.x * sx - sz / 2, e.y * sy - sz / 2, sz, sz);
      }
      dCtx.fillStyle = "#14100d";
      dCtx.fillRect(player.x * sx - 5, player.y * sy - 5, 10, 10);
      dCtx.fillStyle = "#48f58a";
      dCtx.fillRect(player.x * sx - 3, player.y * sy - 3, 6, 6);
    }

    dCtx.strokeStyle = "#1b140e";
    dCtx.lineWidth = 3;
    dCtx.strokeRect(1.5, 1.5, cw - 3, ch - 3);
  }

  function openWorldMap() {
    if (gameState !== "PLAYING" || !world || (meridian && meridian.active)) return false;
    closeAllFloatingModals();
    worldMapOpen = true;
    worldMapSelectedId = world.currentMapId;
    keys = {};
    if (player && (player.state === "WALK" || player.state === "RUN")) player.state = "IDLE";
    if (window.TouchControls) window.TouchControls.resetTouches();
    document.getElementById("worldmap-modal")?.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    renderWorldMapModal();
    syncTouchUI();
    return true;
  }

  function closeWorldMap() {
    if (!worldMapOpen) return;
    worldMapOpen = false;
    document.getElementById("worldmap-modal")?.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  function toggleWorldMap() {
    if (worldMapOpen) closeWorldMap();
    else openWorldMap();
  }

  // Cửu Trọng Vấn Đạo Đài — 9-Floor Trial Gauntlet (F9)
  function renderTrialModal() {
    const sumEl = document.getElementById("trial-modal-summary");
    const gridEl = document.getElementById("trial-floor-grid");
    const cpBtn = document.getElementById("btn-start-trial-checkpoint");
    if (!sumEl || !gridEl || !player) return;

    const nextFloor = Math.min(9, (highestTrialFloor || 0) + 1);
    sumEl.innerHTML = `
      <p><b>• Kỷ lục Khe #${window.SaveSystem.getActiveSlot()}:</b> Đã chinh phục <b>Tầng ${highestTrialFloor || 0}/9</b> • Đạo Lực hiện tại: <b>${window.EquipmentSystem?.getDaoProfile(player, codex, totalCommissions)?.daoPower || 120}</b></p>
      <p><b>• Quy tắc Hộ Đài:</b> Bại trận tại Vấn Đạo Đài <b>KHÔNG mất mạng &amp; KHÔNG trừ Thọ Nguyên</b> — Hộ Đài Pháp Trận sẽ đưa Đạo Hữu về Làng Tán Tu an toàn.</p>
      <p><b>• Phần thưởng:</b> Mỗi tầng thưởng <b>⚙ Tinh Thiết + Tu Vi</b>; các tầng mốc <b>3 • 5 • 7 • 9</b> thưởng <b>☯ Ngộ Đạo, ★ Thượng Phẩm &amp; Thần Trang Địa/Thiên Phẩm</b>!</p>
    `;

    const floorTitles = [
      "Sơ Khảo Yêu Đàn", "Song Lĩnh Thử Kiếm", "Thủ Lĩnh Tụ Lôi",
      "Hàn Viêm Hỗn Trận", "Ngũ Hành Tinh Anh", "Song Vương Dị Chủng",
      "Lôi Hỏa Tuyệt Sát", "Bát Hoang Quần Ma", "Đỉnh Phong Tâm Ma"
    ];
    gridEl.innerHTML = Array.from({ length: 9 }, (_, i) => {
      const f = i + 1;
      const cleared = f <= (highestTrialFloor || 0);
      const isNext = f === nextFloor;
      return `
        <div class="trial-floor-card ${cleared ? "cleared" : ""} ${isNext ? "next" : ""}">
          <b>Tầng ${f} ${cleared ? "✔" : (f === 9 ? "👑" : "⚔")}</b>
          <span>${floorTitles[i]}</span>
        </div>
      `;
    }).join("");

    if (cpBtn) {
      if ((highestTrialFloor || 0) >= 1) {
        cpBtn.classList.remove("hidden");
        cpBtn.dataset.floor = String(nextFloor);
        cpBtn.textContent = highestTrialFloor >= 9
          ? "⚡ Khiêu Chiến Lại Tầng 9 Đỉnh Phong"
          : `⚡ Đánh Tiếp Từ Tầng ${nextFloor}/9`;
      } else {
        cpBtn.classList.add("hidden");
      }
    }
  }

  function openTrialModal() {
    if (gameState !== "PLAYING" || !player || !world || (meridian && meridian.active)) return false;
    closeAllFloatingModals();
    trialModalOpen = true;
    keys = {};
    if (player.state === "WALK" || player.state === "RUN") player.state = "IDLE";
    if (window.TouchControls) window.TouchControls.resetTouches();
    renderTrialModal();
    document.getElementById("trial-modal")?.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    return true;
  }

  function closeTrialModal() {
    if (!trialModalOpen) return;
    trialModalOpen = false;
    document.getElementById("trial-modal")?.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  function spawnTrialFloorWave(floor) {
    if (!world || !player) return;
    enemies = [];
    enemyProjectiles = [];
    tamMaBoss = null;
    tamMaArena = null;
    tribulationRings = [];

    const f = Math.max(1, Math.min(9, Number(floor) || 1));
    const tierMult = Number((0.92 + f * 0.16 + player.realmIndex * 0.12).toFixed(2));
    const cx = 800, cy = 600;

    if (f === 9) {
      const tx = cx, ty = cy - 150;
      tamMaBoss = new window.Enemy("tam_ma", tx, ty, 1.0);
      const daoPow = window.EquipmentSystem?.getDaoProfile(player, codex, totalCommissions)?.daoPower || 200;
      const softScale = Math.min(2.35, 1 + Math.max(0, daoPow - 260) / 1450);
      const rMult = Math.max(1.35, player.getRealm().dmgMult) * softScale;
      tamMaBoss.isAscensionBoss = true;
      tamMaBoss.isTrialBoss = true;
      tamMaBoss.maxHp = Math.round(340 * rMult);
      tamMaBoss.hp = tamMaBoss.maxHp;
      tamMaBoss.attackDamage = Math.round(21 * Math.min(2.0, rMult));
      tamMaBoss.copiedElements = player.weaponSlots.length >= 2 ? [...player.weaponSlots] : ["fire", "thunder", "ice"];
      tamMaBoss.mirrorSpec = {
        gender: player.gender || "male",
        ageTier: player.getAgeTier(),
        realmIndex: Math.max(3, player.realmIndex),
        appearance: player.getEffectiveAppearance ? player.getEffectiveAppearance() : { ...(player.appearance || {}) }
      };
      tamMaArena = { x: cx, y: cy, radius: 310 };
      enemies.push(tamMaBoss);

      const g1 = new window.Enemy("thunder_leopard", cx - 170, cy + 40, tierMult, true);
      const g2 = new window.Enemy("fire_fox", cx + 170, cy + 40, tierMult, false);
      g1.isTrialEnemy = true;
      g2.isTrialEnemy = true;
      g1.state = "CHASE";
      g2.state = "CHASE";
      enemies.push(g1, g2);
    } else {
      const pools = [
        ["stone_beetle", "venom_centipede", "stone_beetle"],
        ["venom_centipede", "frost_serpent", "stone_beetle"],
        ["frost_serpent", "fire_fox", "stone_beetle"],
        ["fire_fox", "thunder_leopard", "frost_serpent"],
        ["thunder_leopard", "fire_fox", "venom_centipede", "frost_serpent"],
        ["thunder_leopard", "fire_fox", "stone_beetle", "frost_serpent"],
        ["thunder_leopard", "thunder_leopard", "fire_fox", "frost_serpent"],
        ["thunder_leopard", "fire_fox", "thunder_leopard", "venom_centipede", "frost_serpent"]
      ];
      const list = pools[Math.min(pools.length - 1, f - 1)];
      list.forEach((mType, idx) => {
        const ang = (idx / list.length) * Math.PI * 2 - Math.PI * 0.5;
        const rad = 185 + (idx % 2) * 35;
        const sx = Math.round(cx + Math.cos(ang) * rad);
        const sy = Math.round(cy + Math.sin(ang) * rad * 0.78);
        const makeAlpha = (f >= 3 && idx === 0) || (f >= 6 && idx === 1);
        const e = new window.Enemy(mType, sx, sy, tierMult, makeAlpha);
        e.isTrialEnemy = true;
        e.state = "CHASE";
        enemies.push(e);
      });
    }

    trialState.totalSpawned = enemies.length;
    if (window.Audio8Bit) window.Audio8Bit.play("trial_horn");
    spawnParticles(player.x, player.y - 22, "#ffd647", 24);
    addFloatText(player.x, player.y - 88, `⚔ VẤN ĐẠO ĐÀI — TẦNG ${f}/9 KHỞI CHIẾN!`, "#ffd647", 15);
  }

  function startTrialRun(startFloor = 1) {
    if (!player || !world) return false;
    const f = Math.max(1, Math.min(9, Number(startFloor) || 1));
    closeAllFloatingModals();
    if (!sandboxMode && player.hp > 0 && !tamMaBoss) saveCurrentRun(true);

    trialState = {
      active: true,
      floor: f,
      phase: "FIGHT",
      wavePendingTimer: 0,
      totalSpawned: 0
    };
    transitionToMap("trial", 800, 720, true);
    player.hp = player.maxHp;
    player.qi = player.maxQi;
    player.skillCooldown = 0;
    player.ultimateCooldown = 0;
    spawnTrialFloorWave(f);
    document.getElementById("trial-hud-banner")?.classList.remove("hidden");
    syncTouchUI();
    updateHUD();
    return true;
  }

  function updateTrialArena(dt) {
    const banner = document.getElementById("trial-hud-banner");
    const bannerTxt = document.getElementById("trial-hud-text");
    if (!trialState.active || !world || world.currentMapId !== "trial") {
      banner?.classList.add("hidden");
      return;
    }
    banner?.classList.remove("hidden");

    const aliveCnt = enemies.filter(e => e.state !== "DEAD").length;
    if (trialState.phase === "FIGHT") {
      if (bannerTxt) {
        setText(bannerTxt, `⚔ Vấn Đạo Đài: Tầng ${trialState.floor}/9 • Yêu thú còn: ${aliveCnt}`);
      }
      if (aliveCnt === 0 && trialState.totalSpawned > 0) {
        const f = trialState.floor;
        const dustGain = 6 + f * 4;
        const expGain = 35 + f * 15;
        inventory.refineDust = (inventory.refineDust || 0) + dustGain;
        player.exp += expGain;
        player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.28));
        player.qi = Math.min(player.maxQi, player.qi + Math.round(player.maxQi * 0.35));

        let milestoneMsg = "";
        if (f > (highestTrialFloor || 0)) {
          highestTrialFloor = f;
          if (f === 3 || f === 5 || f === 7 || f === 9) {
            const daoGain = f === 9 ? 2 : 1;
            player.ngoDaoPoints = (player.ngoDaoPoints || 0) + daoGain;
            inventory.highMats = (inventory.highMats || 0) + 1;
            milestoneMsg = ` • Mốc Tầng ${f}: +${daoGain} ☯ & +1 ★Thượng!`;
          }
        }

        if ((f === 3 || f === 6 || f === 9) && window.EquipmentSystem) {
          const setPool = ["wanderer", "wood", "ice", "fire", "thunder"];
          const pickSet = player.weaponSlots[0] || setPool[f % setPool.length];
          const rwGear = window.EquipmentSystem.generateGear({
            setId: window.EquipmentSystem.SETS[pickSet] ? pickSet : "thunder",
            realmIndex: player.realmIndex,
            minRarity: f >= 9 ? "heaven" : "earth",
            luckPct: (player.getGearStats().luckPct || 0) + 20,
            sourceTier: "boss"
          });
          const gRar = window.EquipmentSystem.RARITIES[rwGear.rarity];
          drops.push(new window.GroundDrop(player.x, Math.max(220, player.y - 42), {
            kind: "gear_drop",
            quality: "high",
            name: rwGear.name,
            gearItem: rwGear,
            color: gRar.dropColor
          }));
        }

        if (f >= 9) {
          metaStats.trialsCleared = (metaStats.trialsCleared || 0) + 1;
          if (!sandboxMode) {
            window.SaveSystem.saveMeta({
              highestTrialFloor,
              refineDust: inventory.refineDust,
              ngoDaoPoints: player.ngoDaoPoints,
              stats: metaStats
            });
          }
          if (window.Audio8Bit) window.Audio8Bit.play("ascension");
          spawnParticles(player.x, player.y - 24, "#ffd647", 40);
          addFloatText(player.x, player.y - 96, `🏆 ĐỘC BỘ CỬU TRỌNG! (+${dustGain} ⚙${milestoneMsg})`, "#ffd647", 16);
          showToast("🏆 Chúc mừng Đạo Hữu phá đảo trọn vẹn 9/9 Tầng Cửu Trọng Vấn Đạo Đài!");
          trialState.phase = "VICTORY";
          trialState.wavePendingTimer = 2.6;
          return;
        }

        if (!sandboxMode) {
          window.SaveSystem.saveMeta({
            highestTrialFloor,
            refineDust: inventory.refineDust,
            ngoDaoPoints: player.ngoDaoPoints,
            stats: metaStats
          });
        }
        if (window.Audio8Bit) window.Audio8Bit.play("quest_done");
        spawnParticles(player.x, player.y - 22, "#45f0df", 22);
        addFloatText(player.x, player.y - 84, `✦ Qua Tầng ${f}/9! (+${dustGain} ⚙ • +${expGain} Tu Vi${milestoneMsg})`, "#0c7d74", 14);
        trialState.phase = "INTERMISSION";
        trialState.wavePendingTimer = 1.8;
      }
    } else if (trialState.phase === "INTERMISSION") {
      trialState.wavePendingTimer -= dt;
      if (bannerTxt) {
        setText(bannerTxt, `✦ Đã qua Tầng ${trialState.floor}/9 — Tầng ${trialState.floor + 1} mở sau ${Math.max(0.1, trialState.wavePendingTimer).toFixed(1)}s...`);
      }
      if (trialState.wavePendingTimer <= 0) {
        trialState.floor = Math.min(9, trialState.floor + 1);
        trialState.phase = "FIGHT";
        spawnTrialFloorWave(trialState.floor);
      }
    } else if (trialState.phase === "VICTORY") {
      trialState.wavePendingTimer -= dt;
      if (bannerTxt) {
        setText(bannerTxt, `🏆 Độc Bộ Cửu Trọng 9/9! Đang thu bảo vật về Làng (${Math.max(0, trialState.wavePendingTimer).toFixed(1)}s)...`);
      }
      if (trialState.wavePendingTimer <= 0) {
        retreatFromTrial(false, true);
      }
    }
  }

  function retreatFromTrial(defeated = false, completedAll = false) {
    trialState.active = false;
    trialState.phase = "IDLE";
    document.getElementById("trial-hud-banner")?.classList.add("hidden");
    tamMaBoss = null;
    tamMaArena = null;
    tribulationRings = [];
    enemyProjectiles = [];
    if (player) {
      if (defeated || player.hp <= 0) {
        player.hp = Math.max(1, Math.round(player.maxHp * 0.65));
      }
      player.invulnTimer = 800;
    }
    if (sandboxMode) {
      transitionToMap("sandbox", 800, 660, true);
    } else {
      transitionToMap("village", 800, 512, true);
      saveCurrentRun(true);
    }
    if (completedAll) {
      showToast("🏆 Khải hoàn trở về Làng Tán Tu sau khi chinh phục đỉnh Cửu Trọng Vấn Đạo Đài!");
    } else if (defeated) {
      showToast("🛡 Bại trận trên Vấn Đạo Đài — Hộ Đài Pháp Trận đã bảo toàn tính mạng đưa về Làng!");
    } else {
      showToast("🚪 Đã rút khỏi Cửu Trọng Vấn Đạo Đài về Làng Tán Tu.");
    }
    syncTouchUI();
    updateHUD();
  }

  // Vòng Lặp Hóa Thần Viên Mãn (F10)
  function renderHoaThanModal() {
    const sumEl = document.getElementById("hoa-than-summary");
    const condBtn = document.getElementById("btn-condense-dao");
    if (!sumEl || !player) return;
    const batches = Math.floor((player.exp || 0) / 500);
    const totalEarned = player.getTotalEarnedNgoDao ? player.getTotalEarnedNgoDao() : (player.ngoDaoPoints || 0);
    sumEl.innerHTML = `
      <p><b>🌟 Đạo Thể Hóa Thần Bán Tiên:</b> Đã đứng trên đỉnh ngũ cảnh nhân gian!</p>
      <p>• <b>Tu Vi tích lũy hiện tại:</b> <b>${player.exp}</b> Tu Vi (Có thể Ngưng Tụ: <b>${batches} lần</b>)</p>
      <p>• <b>Đạo Quả Vĩnh Viễn:</b> Khả dụng <b>${player.ngoDaoPoints || 0} ☯</b> • Tổng đã lĩnh ngộ: <b>${totalEarned} ☯</b> (+${totalEarned * 12}% Sát Thương Kiếm)</p>
      <p>• <b>Thọ Nguyên hiện tại:</b> <b>${Math.ceil(player.lifespan)}/${Math.ceil(player.maxLifespan)} năm</b> • Đã Ngưng Đạo: <b>${metaStats.condenseCount || 0} lần</b></p>
    `;
    if (condBtn) {
      const canCond = player.realmIndex >= 4 && player.exp >= 500;
      condBtn.disabled = !canCond;
      condBtn.classList.toggle("disabled", !canCond);
    }
  }

  function openHoaThanModal() {
    if (!player || player.realmIndex < 4) return false;
    closeAllFloatingModals();
    hoaThanModalOpen = true;
    keys = {};
    if (player.state === "WALK" || player.state === "RUN") player.state = "IDLE";
    if (window.TouchControls) window.TouchControls.resetTouches();
    renderHoaThanModal();
    document.getElementById("hoa-than-modal")?.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    return true;
  }

  function closeHoaThanModal() {
    if (!hoaThanModalOpen) return;
    hoaThanModalOpen = false;
    document.getElementById("hoa-than-modal")?.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  function condenseHoaThanDao() {
    if (!player || player.realmIndex < 4 || player.exp < 500) {
      showToast("🌟 Cần ít nhất 500 Tu Vi tại cảnh giới Hóa Thần để Ngưng Tụ Đạo Quả!");
      return false;
    }
    player.exp -= 500;
    player.ngoDaoPoints = (player.ngoDaoPoints || 0) + 1;
    player.lifespan += 5;
    player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
    metaStats.condenseCount = (metaStats.condenseCount || 0) + 1;
    player.syncDerivedStats();
    if (window.Audio8Bit) window.Audio8Bit.play("breakthrough");
    spawnParticles(player.x, player.y - 24, "#ffd647", 30);
    if (!sandboxMode) {
      window.SaveSystem.saveMeta({
        ngoDaoPoints: player.ngoDaoPoints,
        stats: metaStats
      });
      saveCurrentRun(true);
    }
    renderHoaThanModal();
    updateHUD();
    showToast("🌟 Ngưng Tụ Đạo Quả viên mãn: -500 Tu Vi → +1 ☯ Ngộ Đạo & +5 năm Thọ Nguyên!");
    return true;
  }

  // Sao Lưu & Khôi Phục Khe Lưu (.JSON / Base64 — F29)
  function openSaveIoModal() {
    if (sandboxMode || window.SaveSystem.isSandboxLocked()) {
      showToast("🧪 Đang ở Phòng Thử Nghiệm — Hãy thoát ra trước khi Sao Lưu / Khôi Phục Khe Lưu thật!");
      return false;
    }
    if ((gameState === "PLAYING" || gameState === "PAUSED") && player && player.hp > 0 && !tamMaBoss && !trialState.active) {
      saveCurrentRun(true);
    }
    const slot = window.SaveSystem.getActiveSlot();
    const slotLbl = document.getElementById("save-io-slot-label");
    const txtArea = document.getElementById("save-io-textarea");
    const stEl = document.getElementById("save-io-status");
    if (slotLbl) slotLbl.textContent = `Khe #${slot}`;
    if (txtArea) txtArea.value = "";
    if (stEl) {
      stEl.style.color = "#0c6b64";
      stEl.textContent = `Đang chọn Khe #${slot}. Bấm [Xuất Mã Sao Lưu] hoặc dán mã vào ô trên để khôi phục.`;
    }
    saveIoOpen = true;
    document.getElementById("save-io-modal")?.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
    return true;
  }

  function closeSaveIoModal() {
    if (!saveIoOpen) return;
    saveIoOpen = false;
    document.getElementById("save-io-modal")?.classList.add("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    syncTouchUI();
  }

  function performWorldInteract() {
    if (gameState !== "PLAYING" || !world || !player) return false;
    if (npcModalOpen) {
      closeNpcModal();
      return true;
    }
    if (tombChoiceOpen) {
      closeTombChoiceModal();
      return true;
    }
    if (trialModalOpen) {
      closeTrialModal();
      return true;
    }

    const mapTombs = world.getTombsInCurrentMap ? world.getTombsInCurrentMap() : world.tombs;
    const nearTomb = (mapTombs || []).find(t => !t.opened && Math.hypot(player.x - t.x, player.y - t.y) < 110) || null;
    const distTomb = nearTomb ? Math.hypot(player.x - nearTomb.x, player.y - nearTomb.y) : 9999;

    // 0. Kỳ Ngộ Linh Mạch giáng thế ngoài dã ngoại (F15)
    if (world.isNearKyNgo && world.isNearKyNgo(player.x, player.y) && world.kyNgo) {
      const ev = world.kyNgo;
      world.kyNgo = null;
      if (ev.kind === "spirit_spring") {
        player.hp = player.maxHp;
        player.qi = player.maxQi;
        player.exp += 65;
        player.spiritDewTimer = Math.max(player.spiritDewTimer || 0, 90);
        if (window.Audio8Bit) window.Audio8Bit.play("heal_shrine");
        spawnParticles(player.x, player.y - 22, "#45f0df", 28);
        addFloatText(player.x, player.y - 84, "✨ Tuyền Nhãn Linh Mạch: Đầy HP/Khí, +65 Tu Vi & 90s Linh Lộ!", "#0c7d74", 14);
        showToast("✨ Hấp thu Tuyền Nhãn Linh Mạch: Hồi 100% HP/Khí, +65 Tu Vi & 90s Linh Lộ!");
      } else {
        inventory.ores = (inventory.ores || 0) + 3;
        inventory.highMats = (inventory.highMats || 0) + 1;
        inventory.refineDust = (inventory.refineDust || 0) + 15;
        if (!sandboxMode) window.SaveSystem.saveMeta({ refineDust: inventory.refineDust });
        if (window.EquipmentSystem) {
          const bSet = window.EquipmentSystem.SETS[world.currentMapId] ? world.currentMapId : "wanderer";
          const kGear = window.EquipmentSystem.generateGear({
            setId: bSet,
            realmIndex: player.realmIndex,
            minRarity: "spirit",
            luckPct: (player.getGearStats().luckPct || 0) + 25,
            sourceTier: "high"
          });
          const kRar = window.EquipmentSystem.RARITIES[kGear.rarity];
          drops.push(new window.GroundDrop(ev.x, ev.y, {
            kind: "gear_drop",
            quality: "high",
            name: kGear.name,
            gearItem: kGear,
            color: kRar.dropColor
          }));
        }
        if (window.Audio8Bit) window.Audio8Bit.play("quest_done");
        spawnParticles(ev.x, ev.y - 18, "#ffd647", 28);
        addFloatText(ev.x, ev.y - 84, "💎 Kỳ Ngộ Bảo Khoáng: +3 Quặng, +1 ★Thượng, +15 ⚙ & Bảo Giáp!", "#d98c06", 14);
        showToast("💎 Khai mở Kỳ Ngộ Bảo Khoáng: +3 Quặng, +1 ★Thượng, +15 ⚙ Tinh Thiết & Bảo Giáp!");
      }
      if (!tamMaBoss && !trialState.active) saveCurrentRun(true);
      updateHUD();
      return true;
    }

    // 0A. 4 NPC Tứ Đường tại Làng Tán Tu
    if (world.currentMapId === "village" && village) {
      const nearNpc = village.getNearestNpc(player.x, player.y, 92);
      if (nearNpc && Math.hypot(player.x - nearNpc.x, player.y - nearNpc.y) <= distTomb) {
        openNpcModal(nearNpc.id);
        return true;
      }
    }
    // 0A1. Bia Cửu Trọng Vấn Đạo Đài tại Làng Tán Tu (800, 468 — F9)
    if (world.isNearTrialAltar && world.isNearTrialAltar(player.x, player.y) && distTomb > 65) {
      openTrialModal();
      return true;
    }
    // 0A2. Rương Linh Khố Truyền Gia tại Làng Tán Tu / Phòng Thử Nghiệm
    if (world.isNearStorageChest && world.isNearStorageChest(player.x, player.y) && distTomb > 65) {
      openStatusModal("chest");
      showToast("📦 Đã mở Rương Linh Khố Truyền Gia (Hành Trang ↔ Rương 40 Ô)!");
      return true;
    }
    // 0B. Lò Đan Làng trong Làng Tán Tu
    if (world.isNearVillageAlchemy && world.isNearVillageAlchemy(player.x, player.y) && distTomb > 65) {
      openNpcModal("duoc_duong");
      showToast("⚗ Đã mở Dược Đường & Lò Đan Làng!");
      return true;
    }
    // 1. Ưu tiên Nhổ Sống Linh Sâm đang bị Trói / Đóng Băng!
    for (const e of enemies) {
      if (e.state !== "DEAD" && e.type === "spirit_ginseng" && e.rootTimer > 0 && Math.hypot(player.x - e.x, player.y - e.y) <= 92) {
        const pluckRes = e.pluckAlive();
        if (pluckRes) {
          if (window.Audio8Bit) window.Audio8Bit.play("ginseng_pluck");
          spawnParticles(e.x, e.y - 14, "#ffd647", 20);
          addFloatText(e.x, e.y - 54, `★ NHỔ SỐNG: ${pluckRes.loot.item}!`, "#d98c06", 14);
          handleEnemyDeath(e, pluckRes);
          return true;
        }
      }
    }
    // 2. Ưu tiên Mở Cổ Mộ Tiền Kiếp ĐÃ PHÁ ẤN (sealHp <= 0) trước bụi thảo mộc dại!
    for (const t of (mapTombs || [])) {
      if (!t.opened && t.sealHp <= 0 && Math.hypot(player.x - t.x, player.y - t.y) < 110) {
        if (Array.isArray(t.weaponSlots) && t.weaponSlots.length > 0 && player.weaponSlots.length > 0) {
          openTombChoiceModal(t);
          return true;
        }
        return claimTombInheritance(t, true);
      }
    }
    // 3. Hái Bụi Linh Thảo
    for (const obj of world.objects) {
      if (obj.alive && obj.interactable && Math.hypot(player.x - obj.x, player.y - obj.y) < 78) {
        const drop = obj.harvest();
        if (drop) {
          if (window.Audio8Bit) window.Audio8Bit.play("harvest");
          drops.push(new window.GroundDrop(obj.x, obj.y, drop));
          spawnParticles(obj.x, obj.y - 16, drop.color, 12);
          addFloatText(obj.x, obj.y - 42, `Hái ${drop.name}!`, "#0d8a81", 13);
          return true;
        }
      }
    }
    // 4. Nhắc nhở nếu đứng cạnh Cổ Mộ còn Hộ Mộ Trận Pháp
    for (const t of (mapTombs || [])) {
      if (!t.opened && t.sealHp > 0 && Math.hypot(player.x - t.x, player.y - t.y) < 110) {
        addFloatText(t.x, t.y - 74, "Hãy vung kiếm chém vỡ Hộ Mộ Trận Pháp trước!", "#c95b14", 13);
        return false;
      }
    }
    return false;
  }

  function performPlayerDash(ixOverride = null, iyOverride = null) {
    if (gameState !== "PLAYING" || hasBlockingPlayModal() || !player || (meridian && meridian.active)) return false;
    const mv = getActiveDirectionalInput();
    const ix = ixOverride !== null ? ixOverride : mv.x;
    const iy = iyOverride !== null ? iyOverride : mv.y;

    const dangerNear =
      enemies.some(en => en.state !== "DEAD" && Math.hypot(en.x - player.x, en.y - player.y) <= 165 && en.isAboutToStrike()) ||
      enemyProjectiles.some(ep => Math.hypot(ep.x - player.x, (ep.y - 18) - (player.y - 18)) <= 92) ||
      world.tombPulses.some(tp => tp.timer <= 0.28 && Math.hypot(player.x - tp.x, player.y - tp.y) <= tp.radius + 16) ||
      forge.hazardRings.some(hr => hr.timer <= 0.28 && Math.hypot(player.x - hr.x, player.y - hr.y) <= hr.r + 16) ||
      tribulationRings.some(tr => tr.timer <= 0.28 && Math.hypot(player.x - tr.x, player.y - tr.y) <= tr.r + 16);

    const ok = player.triggerDash(ix, iy, dangerNear);
    if (player.justPerfectDodged) {
      player.justPerfectDodged = false;
      metaStats.perfectDodges = (metaStats.perfectDodges || 0) + 1;
      if (!sandboxMode) window.SaveSystem.saveMeta({ stats: metaStats });
      spawnParticles(player.x, player.y - 20, "#ffd647", 18);
      addFloatText(player.x, player.y - 72, "⚡ LƯỚT PHẢN KÍCH! (+12 Khí • Đòn Kế Tất Bạo)", "#d98c06", 14);
    }
    return ok;
  }

  window.addEventListener("beforeunload", () => {
    if ((gameState === "PLAYING" || gameState === "PAUSED") && player && player.hp > 0 && !tamMaBoss && !trialState.active) {
      saveCurrentRun(true);
    }
  });

  window.addEventListener("contextmenu", e => {
    e.preventDefault();
  });

  window.addEventListener("keydown", e => {
    // Global Input Guard (F7): đang gõ trong INPUT / TEXTAREA / SELECT không kích hoạt phím tắt game!
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {
      if (e.key === "Escape") {
        e.target.blur();
        if (saveIoOpen) closeSaveIoModal();
      }
      return;
    }

    const k = e.key.toLowerCase();

    if (saveIoOpen) {
      if (k === "escape") closeSaveIoModal();
      return;
    }

    const guideModal = document.getElementById("guide-modal");
    if (guideModal && !guideModal.classList.contains("hidden")) {
      if (k === "escape" || k === " " || k === "enter") {
        guideModal.classList.add("hidden");
      }
      return;
    }

    const ascModal = document.getElementById("ascension-modal");
    if (ascModal && !ascModal.classList.contains("hidden")) {
      return;
    }

    if (confirmReincOpen) {
      if (k === "escape") closeConfirmReincarnateModal();
      else if (k === "enter") {
        e.preventDefault();
        closeConfirmReincarnateModal();
        triggerReincarnation("Tự Nguyện Tọa Hóa!");
      }
      return;
    }

    if (tombChoiceOpen) {
      if (k === "escape") closeTombChoiceModal();
      else if (k === "1" || k === "enter") {
        e.preventDefault();
        if (pendingTombRef) claimTombInheritance(pendingTombRef, true);
      } else if (k === "2") {
        e.preventDefault();
        if (pendingTombRef) claimTombInheritance(pendingTombRef, false);
      }
      return;
    }

    if (trialModalOpen) {
      if (k === "escape") closeTrialModal();
      else if (k === "enter") {
        e.preventDefault();
        startTrialRun(1);
      }
      return;
    }

    if (hoaThanModalOpen) {
      if (k === "escape") closeHoaThanModal();
      return;
    }

    if (worldMapOpen) {
      if (k === "escape" || k === "tab" || k === "m") {
        e.preventDefault();
        closeWorldMap();
      }
      return;
    }

    if (gameState === "REINCARNATE") {
      if (k === "a" || k === "arrowleft" || k === "1") {
        setReincGenderChoice("male");
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      } else if (k === "d" || k === "arrowright" || k === "2") {
        setReincGenderChoice("female");
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      } else if (k === " " || k === "enter") {
        e.preventDefault();
        confirmReincarnation();
      }
      return;
    }

    if (gameState === "START") {
      if (e.key === "F2") {
        e.preventDefault();
        enterSandbox();
        return;
      }
      if (k === "1" || k === "2" || k === "3") {
        window.SaveSystem.setActiveSlot(Number(k));
        world = new window.World("village");
        refreshStartScreen();
        return;
      }
      if (k === "enter") {
        if (window.SaveSystem.hasSave()) continueSavedGame();
        else startNewGame();
      }
      return;
    }

    if (e.key === "F2") {
      e.preventDefault();
      if (sandboxMode && (gameState === "PLAYING" || gameState === "PAUSED")) {
        if (gameState === "PAUSED") closePause();
        window.SandboxUI?.toggle();
        syncTouchUI();
      } else if (gameState === "PLAYING" || gameState === "PAUSED") {
        enterSandbox();
      }
      return;
    }
    if (e.key === "F5") {
      e.preventDefault();
      if (gameState === "PLAYING" || gameState === "PAUSED") saveCurrentRun(false);
      return;
    }
    if (e.key === "F9") {
      e.preventDefault();
      if (sandboxMode) {
        showToast("🧪 Đang ở Phòng Thử Nghiệm — dùng nút 🚪 Thoát để quay lại hành trình thật.");
        return;
      }
      if (window.SaveSystem.hasSave() && (gameState === "PLAYING" || gameState === "PAUSED")) {
        continueSavedGame();
      }
      return;
    }

    if (gameState === "PAUSED") {
      if (k === "escape" || k === "p") closePause();
      return;
    }

    if (gameState !== "PLAYING") return;

    if (npcModalOpen) {
      if (k === "escape" || k === "g") {
        e.preventDefault();
        closeNpcModal();
      } else if (k === "1") {
        openNpcModal("nghi_su");
      } else if (k === "2") {
        openNpcModal("duoc_duong");
      } else if (k === "3") {
        openNpcModal("luyen_khi");
      } else if (k === "4") {
        openNpcModal("tang_kinh");
      }
      return;
    }

    if (meridian && meridian.active) {
      if (k === " ") { e.preventDefault(); meridian.pulse(); }
      else if (k === "1" || e.code === "Digit1" || e.code === "Numpad1") { e.preventDefault(); meridian.useElixir("han"); }
      else if (k === "2" || e.code === "Digit2" || e.code === "Numpad2") { e.preventDefault(); meridian.useElixir("luu"); }
      else if (k === "3" || e.code === "Digit3" || e.code === "Numpad3") { e.preventDefault(); meridian.useElixir("pha"); }
      else if (k === "4" || e.code === "Digit4" || e.code === "Numpad4") { e.preventDefault(); meridian.useElixir("tho"); }
      else if (k === "escape") {
        meridian.cancel();
        if (player.state === "MEDITATING") player.state = "IDLE";
        syncTouchUI();
      }
      return;
    }

    if (k === "tab") {
      e.preventDefault();
      toggleWorldMap();
      return;
    }
    if (k === "c") {
      toggleStatusModal("char");
      return;
    }
    if (k === "i") {
      toggleStatusModal("bag");
      return;
    }
    if (statusOpen) {
      if (k === "escape") closeStatusModal();
      else if (k === "1") window.GearHubUI?.switchTab("char");
      else if (k === "2") window.GearHubUI?.switchTab("bag");
      else if (k === "3") window.GearHubUI?.switchTab("chest");
      else if (k === "4") window.GearHubUI?.switchTab("wardrobe");
      return;
    }

    if (k === "escape" || k === "p") {
      openPause("main");
      return;
    }

    keys[k] = true;

    const curIx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
    const curIy = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0);
    if (curIx !== 0 || curIy !== 0) {
      player.updateAimFromInput(curIx, curIy);
    }

    if (k === "1") selectStance("slash");
    if (k === "2") selectStance("thrust");
    if (k === "3") selectStance("slam");
    if (k === "j") { selectStance("slash"); player.triggerAttack("slash", player.aimDir); }
    if (k === "k") {
      selectStance("thrust");
      let thrustAngle = player.aimAngle;
      if (!window.TouchControls?.isActive() && curIx === 0 && curIy === 0) {
        const wx = mouse.x + camera.x, wy = mouse.y + camera.y;
        if (Math.hypot(wx - player.x, wy - (player.y - 22)) > 12) {
          thrustAngle = Math.atan2(wy - (player.y - 22), wx - player.x);
          if (player.setAimAngle) player.setAimAngle(thrustAngle);
        }
      }
      player.triggerAttack("thrust", player.aimDir, thrustAngle);
    }
    if (k === "l") { selectStance("slam"); player.triggerAttack("slam", player.aimDir); }
    if (k === "u") { toggleThuLiem(); }
    if (k === "x") { useQuickBelt(); }
    if (k === "t") { cycleReforgeSlotQuick(); }
    if (e.key === "Backspace") {
      if (forge && forge.active) {
        e.preventDefault();
        performAbortForge();
      }
    }
    if (k === "v") { castUltimateVanKiem(); }
    if (k === "m") {
      const on = player.toggleMeditate();
      addFloatText(player.x, player.y - 64, on ? "🧘 Tọa Thiền Tụ Khí..." : "Thu Công", "#169c92", 12);
    }
    if (k === "q") performCycleFlag();
    if (k === "e") performPlantFlag();
    if (k === "z") performRecallFlag();
    if (k === "r") performStartForge();
    if (k === "f") performSuppressForge();
    if (k === "g") performWorldInteract();
    if (k === "b") openMeridianBreakthrough();
    if (k === " ") {
      e.preventDefault();
      performPlayerDash(curIx, curIy);
    }
    if (k === "h") debugMode = !debugMode;
  });

  window.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener("mousemove", e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  canvas.addEventListener("mousedown", e => {
    if (window.TouchControls && Date.now() - window.TouchControls.getLastTouchTime() < 500) return;
    if (gameState !== "PLAYING" || hasBlockingPlayModal() || !player || (meridian && meridian.active)) return;
    if (window.Audio8Bit) window.Audio8Bit.unlock();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouse.x = mx;
    mouse.y = my;
    const wx = mx + camera.x, wy = my + camera.y;

    if (e.button === 0) {
      const dx = wx - player.x, dy = wy - (player.y - 22);
      const ang = Math.atan2(dy, dx);
      if (player.setAimAngle) player.setAimAngle(ang);
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "RIGHT" : "LEFT") : (dy >= 0 ? "DOWN" : "UP");
      player.triggerAttack(player.selectedStance, dir, ang);
    } else if (e.button === 2) {
      e.preventDefault();
      castRightClickSkill(wx, wy);
    }
  });

  // Click chọn Ô Rèn Tẩy trực tiếp trong Bảng Trạng Thái (#elem-slots)
  if (dom.elemSlots) {
    dom.elemSlots.addEventListener("click", e => {
      const slotEl = e.target.closest(".eslot[data-slot]");
      if (!slotEl || !player) return;
      const idx = Number(slotEl.dataset.slot);
      if (idx >= player.getMaxWeaponSlots()) {
        addFloatText(player.x, player.y - 60, "Ô Pháp Bảo này mở khóa ở Cảnh Giới cao hơn!", "#9e2a1e", 12);
        return;
      }
      const chosen = player.selectReforgeSlot(idx);
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      addFloatText(player.x, player.y - 62, `🎯 Đã chọn Ô ${chosen + 1} làm mục tiêu Rèn Tẩy!`, "#b87c14", 12);
      updateHUD();
    });
  }

  // Click chọn 1 trong 3 Khe Lưu Độc Lập trên Title Screen
  document.querySelectorAll(".save-slot-card[data-save-slot]").forEach(card => {
    card.onclick = () => {
      leaveSandboxState();
      const s = Number(card.dataset.saveSlot);
      window.SaveSystem.setActiveSlot(s);
      if (window.Audio8Bit) {
        window.Audio8Bit.unlock();
        window.Audio8Bit.play("ui_click");
      }
      initFreshRun();
      refreshStartScreen();
    };
  });

  document.querySelectorAll(".tab-btn[data-ptab]").forEach(btn => {
    btn.onclick = () => {
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      switchPauseTab(btn.dataset.ptab);
    };
  });

  const btnStatus = document.getElementById("btn-status");
  if (btnStatus) btnStatus.onclick = () => toggleStatusModal("char");
  const btnBagHud = document.getElementById("btn-bag-hud");
  if (btnBagHud) btnBagHud.onclick = () => toggleStatusModal("bag");
  const btnCloseStatus = document.getElementById("btn-close-status");
  if (btnCloseStatus) btnCloseStatus.onclick = () => closeStatusModal();
  if (dom.statusModal) {
    dom.statusModal.addEventListener("click", e => {
      if (e.target === dom.statusModal) closeStatusModal();
    });
  }

  const btnCloseNpc = document.getElementById("btn-close-npc");
  if (btnCloseNpc) btnCloseNpc.onclick = () => closeNpcModal();

  document.querySelectorAll("#npc-hall-tabs .tab-btn[data-npcid]").forEach(btn => {
    btn.onclick = () => {
      if (!village) return;
      activeNpcId = btn.dataset.npcid || "nghi_su";
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderNpcModal();
    };
  });

  if (dom.npcModalBody) {
    dom.npcModalBody.addEventListener("click", e => {
      const btn = e.target.closest("button[data-npc-action]");
      if (btn) handleNpcModalAction(btn);
    });
  }

  if (dom.npcModal) {
    dom.npcModal.addEventListener("click", e => {
      if (e.target === dom.npcModal) closeNpcModal();
    });
  }

  if (dom.questPill) {
    dom.questPill.onclick = () => {
      if (gameState !== "PLAYING" || !world) return;
      if (world.currentMapId === "village") {
        openNpcModal("nghi_su");
      } else {
        showToast("📜 Quay về Nghị Sự Đình tại Làng Tán Tu để xem Bảng Cáo Thị & nhận thưởng!");
      }
    };
  }

  // Click Minimap hoặc nút Hoạ Đồ trên #hud-bottom -> mở Hoạ Đồ Ngũ Phương Linh Giới (F25)
  if (mCanvas) {
    mCanvas.style.cursor = "pointer";
    mCanvas.onclick = () => toggleWorldMap();
  }
  document.getElementById("btn-worldmap-hud")?.addEventListener("click", () => toggleWorldMap());
  document.getElementById("btn-close-worldmap")?.addEventListener("click", () => closeWorldMap());
  document.getElementById("worldmap-modal")?.addEventListener("click", e => {
    if (e.target?.id === "worldmap-modal") {
      closeWorldMap();
      return;
    }
    const zCard = e.target.closest("[data-wm-zone]");
    if (zCard) {
      worldMapSelectedId = zCard.dataset.wmZone;
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      renderWorldMapModal();
    }
  });

  // Thanh Chiến Đấu PC (#hud-bottom — F22)
  document.getElementById("hbar-stance-slash")?.addEventListener("click", () => {
    if (gameState === "PLAYING" && player) { selectStance("slash"); updateHUD(); }
  });
  document.getElementById("hbar-stance-thrust")?.addEventListener("click", () => {
    if (gameState === "PLAYING" && player) { selectStance("thrust"); updateHUD(); }
  });
  document.getElementById("hbar-stance-slam")?.addEventListener("click", () => {
    if (gameState === "PLAYING" && player) { selectStance("slam"); updateHUD(); }
  });
  document.getElementById("btn-thu-liem-hud")?.addEventListener("click", () => {
    if (gameState === "PLAYING") toggleThuLiem();
  });
  document.getElementById("hbar-skill")?.addEventListener("click", () => {
    if (gameState === "PLAYING") castRightClickSkill();
  });
  document.getElementById("hbar-ult")?.addEventListener("click", () => {
    if (gameState === "PLAYING") castUltimateVanKiem();
  });
  document.getElementById("hbar-flag")?.addEventListener("click", () => {
    if (gameState === "PLAYING") performPlantFlag();
  });
  document.getElementById("hbar-quick-potion")?.addEventListener("click", () => {
    if (gameState === "PLAYING") useQuickBelt();
  });
  document.getElementById("btn-cycle-quick-potion")?.addEventListener("click", () => {
    if (gameState === "PLAYING") cycleQuickBelt();
  });

  // Xác nhận Tọa Hóa (F23)
  document.getElementById("btn-pause-hud").onclick = () => togglePause();
  document.getElementById("btn-meditate").onclick = () => {
    if (gameState === "PLAYING" && !hasBlockingPlayModal() && player) player.toggleMeditate();
  };
  document.getElementById("btn-breakthrough").onclick = () => {
    if (gameState === "PLAYING") openMeridianBreakthrough();
  };
  document.getElementById("btn-reincarnate").onclick = () => {
    if (gameState === "PLAYING" && player) openConfirmReincarnateModal();
  };
  document.getElementById("btn-confirm-reinc-yes")?.addEventListener("click", () => {
    closeConfirmReincarnateModal();
    triggerReincarnation("Tự Nguyện Tọa Hóa!");
  });
  document.getElementById("btn-confirm-reinc-no")?.addEventListener("click", () => closeConfirmReincarnateModal());

  // Cổ Mộ Selective Inheritance (F2)
  document.getElementById("btn-tomb-take-all")?.addEventListener("click", () => {
    if (pendingTombRef) claimTombInheritance(pendingTombRef, true);
  });
  document.getElementById("btn-tomb-keep-sword")?.addEventListener("click", () => {
    if (pendingTombRef) claimTombInheritance(pendingTombRef, false);
  });

  // Cửu Trọng Vấn Đạo Đài (F9)
  document.getElementById("btn-start-trial-1")?.addEventListener("click", () => startTrialRun(1));
  document.getElementById("btn-start-trial-checkpoint")?.addEventListener("click", (e) => {
    const fl = Number(e.currentTarget?.dataset?.floor) || 1;
    startTrialRun(fl);
  });
  document.getElementById("btn-close-trial")?.addEventListener("click", () => closeTrialModal());
  document.getElementById("btn-trial-retreat")?.addEventListener("click", () => {
    if (trialState.active) retreatFromTrial(false, false);
  });

  // Hóa Thần Viên Mãn (F10)
  document.getElementById("btn-condense-dao")?.addEventListener("click", () => condenseHoaThanDao());
  document.getElementById("btn-hoa-than-ngplus")?.addEventListener("click", () => {
    closeHoaThanModal();
    triggerReincarnation("✦ Hóa Thần Viên Mãn — Tái Nhập Luân Hồi (New Game+)!");
  });
  document.getElementById("btn-close-hoa-than")?.addEventListener("click", () => closeHoaThanModal());

  // Sao Lưu & Khôi Phục Khe Lưu (F29)
  document.getElementById("btn-start-save-io")?.addEventListener("click", () => openSaveIoModal());
  document.getElementById("btn-open-save-io")?.addEventListener("click", () => openSaveIoModal());
  document.getElementById("btn-close-save-io")?.addEventListener("click", () => closeSaveIoModal());
  document.getElementById("btn-export-save")?.addEventListener("click", () => {
    const slot = window.SaveSystem.getActiveSlot();
    const res = window.SaveSystem.exportSlotBundle(slot);
    const txt = document.getElementById("save-io-textarea");
    const st = document.getElementById("save-io-status");
    if (!res.ok) {
      if (st) { st.style.color = "#a8241d"; st.textContent = `✖ Không thể xuất mã: ${res.error}`; }
      return;
    }
    if (txt) {
      txt.value = res.code;
      txt.select();
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(res.code).catch(() => {});
    }
    if (st) {
      st.style.color = "#0c7d74";
      st.textContent = `✔ Đã tạo mã Base64 của Khe #${slot} (đã chép vào Clipboard nếu trình duyệt hỗ trợ)!`;
    }
    if (window.Audio8Bit) window.Audio8Bit.play("craft");
  });
  document.getElementById("btn-download-save-json")?.addEventListener("click", () => {
    const slot = window.SaveSystem.getActiveSlot();
    const res = window.SaveSystem.exportSlotBundle(slot);
    const st = document.getElementById("save-io-status");
    if (!res.ok) {
      if (st) { st.style.color = "#a8241d"; st.textContent = `✖ Lỗi xuất tệp: ${res.error}`; }
      return;
    }
    const blob = new Blob([res.json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `van-kiep-luyen-dao-slot-${slot}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (st) {
      st.style.color = "#0c7d74";
      st.textContent = `💾 Đã tải xuống tệp van-kiep-luyen-dao-slot-${slot}.json!`;
    }
  });
  const fileInp = document.getElementById("save-io-file-input");
  document.getElementById("btn-import-save")?.addEventListener("click", () => fileInp?.click());
  fileInp?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = document.getElementById("save-io-textarea");
      const st = document.getElementById("save-io-status");
      if (txt) txt.value = String(reader.result || "");
      if (st) {
        st.style.color = "#0c6b64";
        st.textContent = `📂 Đã nạp tệp "${f.name}" — Bấm [⚡ Áp Dụng Nhập Khe] để khôi phục!`;
      }
    };
    reader.readAsText(f);
    e.target.value = "";
  });
  document.getElementById("btn-apply-import-save")?.addEventListener("click", () => {
    const slot = window.SaveSystem.getActiveSlot();
    const raw = document.getElementById("save-io-textarea")?.value || "";
    const st = document.getElementById("save-io-status");
    const res = window.SaveSystem.importSlotBundle(slot, raw);
    if (!res.ok) {
      if (st) {
        st.style.color = "#a8241d";
        st.textContent = res.error === "STORAGE_ERROR"
          ? "✖ Bộ nhớ trình duyệt đầy hoặc bị chặn. Khe cũ vẫn được giữ nguyên; hãy giải phóng bộ nhớ rồi thử lại."
          : `✖ Mã hoặc tệp không hợp lệ (${res.error || "PARSE_ERROR"})!`;
      }
      if (window.Audio8Bit) window.Audio8Bit.play("skill_fail");
      return;
    }
    closeSaveIoModal();
    if (gameState === "START") {
      initFreshRun();
      refreshStartScreen();
    } else if (window.SaveSystem.hasSave(slot)) {
      continueSavedGame();
    } else {
      document.getElementById("pause-modal")?.classList.add("hidden");
      initFreshRun();
      gameState = "START";
      refreshStartScreen();
      document.getElementById("start-overlay")?.classList.remove("hidden");
    }
    showToast(`✅ Đã khôi phục toàn bộ hành trình vào Khe #${slot}!`);
  });

  document.querySelectorAll(".sg-pill[data-start-gender]").forEach(btn => {
    btn.onclick = () => {
      setStartGenderChoice(btn.dataset.startGender);
      if (window.Audio8Bit) {
        window.Audio8Bit.unlock();
        window.Audio8Bit.play("ui_click");
      }
      initFreshRun(null, selectedStartGender);
    };
  });

  document.querySelectorAll(".gender-card[data-reinc-gender]").forEach(btn => {
    btn.onclick = () => {
      setReincGenderChoice(btn.dataset.reincGender);
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    };
  });

  const btnStartFace = document.getElementById("btn-start-face");
  if (btnStartFace) {
    btnStartFace.onclick = () => {
      if (!window.CharVisuals) return;
      selectedStartFace = window.CharVisuals.cycleFaceForGender(selectedStartGender, selectedStartFace);
      if (window.Audio8Bit) {
        window.Audio8Bit.unlock();
        window.Audio8Bit.play("ui_click");
      }
      initFreshRun(null, selectedStartGender);
      renderGenderPreviews();
    };
  }

  const btnStartHair = document.getElementById("btn-start-hair");
  if (btnStartHair) {
    btnStartHair.onclick = () => {
      if (!window.CharVisuals) return;
      selectedStartHair = window.CharVisuals.cycleOption("hairStyle", selectedStartHair);
      if (window.Audio8Bit) {
        window.Audio8Bit.unlock();
        window.Audio8Bit.play("ui_click");
      }
      initFreshRun(null, selectedStartGender);
      renderGenderPreviews();
    };
  }

  // Chọn Khuôn Mặt & Kiểu Tóc ngay trên Bảng Chuyển Thế Luân Hồi (F26)
  document.getElementById("btn-reinc-face")?.addEventListener("click", () => {
    if (!window.CharVisuals) return;
    selectedReincFace = window.CharVisuals.cycleFaceForGender(selectedReincGender, selectedReincFace);
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    renderGenderPreviews();
  });
  document.getElementById("btn-reinc-hair")?.addEventListener("click", () => {
    if (!window.CharVisuals) return;
    selectedReincHair = window.CharVisuals.cycleOption("hairStyle", selectedReincHair);
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    renderGenderPreviews();
  });

  const wardrobeGrid = document.getElementById("wardrobe-grid");
  if (wardrobeGrid) {
    wardrobeGrid.addEventListener("click", e => {
      const pill = e.target.closest(".w-pill[data-wardrobe]");
      if (!pill || !player || !window.CharVisuals) return;
      const cat = pill.dataset.wardrobe;
      player.appearance = window.CharVisuals.normalizeAppearance(player.appearance);
      if (cat === "faceStyle") {
        player.appearance.faceStyle = window.CharVisuals.cycleFaceForGender(player.gender, player.appearance.faceStyle);
      } else {
        player.appearance[cat] = window.CharVisuals.cycleOption(cat, player.appearance[cat]);
      }
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      saveCurrentRun(true);
      if (window.GearHubUI) window.GearHubUI.renderAll(true);
      updateHUD();
    });
  }

  const btnConfirmReinc = document.getElementById("btn-confirm-reincarnate");
  if (btnConfirmReinc) {
    btnConfirmReinc.onclick = () => confirmReincarnation();
  }

  document.getElementById("btn-new-game").onclick = () => startNewGame();
  document.getElementById("btn-continue-game").onclick = () => continueSavedGame();
  document.getElementById("btn-resume-game").onclick = () => closePause();
  const topResumeBtn = document.getElementById("btn-pause-close-top");
  if (topResumeBtn) topResumeBtn.onclick = () => closePause();
  document.getElementById("btn-save-now").onclick = () => {
    saveCurrentRun(false);
    renderPauseModal();
  };
  document.getElementById("btn-load-now").onclick = () => {
    if (sandboxMode) {
      exitSandbox(true);
      return;
    }
    continueSavedGame();
  };
  document.getElementById("btn-to-title").onclick = () => {
    if (sandboxMode) {
      exitSandbox(false);
      return;
    }
    if (!trialState.active) saveCurrentRun(true);
    trialState.active = false;
    document.getElementById("trial-hud-banner")?.classList.add("hidden");
    if (window.TouchControls) window.TouchControls.resetTouches();
    document.getElementById("pause-modal").classList.add("hidden");
    gameState = "START";
    refreshStartScreen();
    document.getElementById("start-overlay").classList.remove("hidden");
    syncTouchUI();
  };
  document.getElementById("btn-reset-all").onclick = () => {
    if (sandboxMode) {
      closePause();
      sandboxAction("reset_room");
      return;
    }
    const curSlot = window.SaveSystem.getActiveSlot();
    window.SaveSystem.clearAll(curSlot);
    trialState.active = false;
    document.getElementById("trial-hud-banner")?.classList.add("hidden");
    if (window.TouchControls) window.TouchControls.resetTouches();
    initFreshRun(1);
    document.getElementById("pause-modal").classList.add("hidden");
    gameState = "START";
    refreshStartScreen();
    document.getElementById("start-overlay").classList.remove("hidden");
    syncTouchUI();
    showToast(`🗑 Đã xóa trắng toàn bộ dữ liệu Khe #${curSlot}!`);
  };

  const btnToggleTouch = document.getElementById("btn-toggle-touch");
  if (btnToggleTouch) {
    btnToggleTouch.onclick = () => {
      if (!window.TouchControls) return;
      const on = window.TouchControls.toggleManual();
      if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
      showToast(on ? "📱 Đã bật Bộ Phím Ảo Cảm Ứng!" : "⌨ Đã chuyển về Thanh Phím Tắt PC!");
      syncTouchUI();
    };
  }

  // Hai lựa chọn tại Màn Hình Đắc Đạo Phi Thăng
  document.getElementById("btn-ascend-ngplus").onclick = () => {
    document.getElementById("ascension-modal").classList.add("hidden");
    gameState = "PLAYING";
    triggerReincarnation("✦ Đắc Đạo Chuyển Luân (New Game+)!");
    syncTouchUI();
  };
  document.getElementById("btn-ascend-continue").onclick = () => {
    document.getElementById("ascension-modal").classList.add("hidden");
    gameState = "PLAYING";
    syncTouchUI();
    addFloatText(player.x, player.y - 84, "🌟 Ngao du nhân gian với đạo thể Hóa Thần Bán Tiên!", "#ffd647", 15);
  };

  document.getElementById("btn-open-guide").onclick = () => {
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    document.getElementById("guide-modal").classList.remove("hidden");
  };
  document.getElementById("btn-pause-guide").onclick = () => {
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    document.getElementById("guide-modal").classList.remove("hidden");
  };
  document.getElementById("btn-close-guide").onclick = () => {
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    document.getElementById("guide-modal").classList.add("hidden");
  };

  function handleMuteClick() {
    if (!window.Audio8Bit) return;
    window.Audio8Bit.unlock();
    const muted = window.Audio8Bit.toggleMute();
    if (!muted) window.Audio8Bit.play("ui_click");
    syncAudioUI();
  }
  document.getElementById("btn-mute-hud").onclick = handleMuteClick;
  document.getElementById("btn-start-audio").onclick = handleMuteClick;
  document.getElementById("btn-pause-mute").onclick = handleMuteClick;
  document.getElementById("btn-toggle-bgm")?.addEventListener("click", () => {
    if (!window.Audio8Bit) return;
    window.Audio8Bit.unlock();
    window.Audio8Bit.toggleBgmMute();
    syncAudioUI();
  });
  document.getElementById("btn-toggle-sfx")?.addEventListener("click", () => {
    if (!window.Audio8Bit) return;
    window.Audio8Bit.unlock();
    const sfxMuted = window.Audio8Bit.toggleSfxMute();
    if (!sfxMuted) window.Audio8Bit.play("ui_click");
    syncAudioUI();
  });

  document.getElementById("bgm-slider").oninput = e => {
    if (window.Audio8Bit) window.Audio8Bit.setBgmVolume(Number(e.target.value) / 100);
    syncAudioUI();
  };
  document.getElementById("sfx-slider").oninput = e => {
    if (window.Audio8Bit) window.Audio8Bit.setSfxVolume(Number(e.target.value) / 100);
    syncAudioUI();
  };

  // Dọn 13 truy vấn #st-* mồ côi & giới hạn nhịp render GearHubUI ~10fps tránh nghẽn DOM (F7)
  function renderStatusModalLive(res) {
    if (!statusOpen || !player) return;
    const gSym = player.gender === "female" ? "♀" : "♂";
    setText(dom.stAgeBadge, `${gSym} ${player.getAgeLabel()}`);

    const mainElem = player.weaponSlots[0] || "none";
    const mainBr = mainElem !== "none" ? window.GAME_CONFIG.weaponBranches[mainElem] : null;
    const awk = player.getAwakeningType();
    const qiNeed = (window.GAME_CONFIG.skillQiCost || 25) * (player.isOverRealmWeapon() ? 2 : 1);
    const skCdStr = player.skillCooldown > 0 ? `Hồi ${(player.skillCooldown / 1000).toFixed(1)}s` : `${qiNeed} Khí • Sẵn sàng`;
    const skHtml = res
      ? `<b>Chuột Phải (Hợp Bích):</b> ${res.name} (${skCdStr})<br/><i>${res.activeDesc}</i>`
      : (mainBr
        ? `<b>Chuột Phải:</b> ${mainBr.skillName} (${skCdStr})<br/><i>${mainBr.activeDesc}</i>`
        : `<b>Chuột Phải:</b> Chân Khí Chấn Kích (${skCdStr})<br/><i>Đúc nguyên tố tại 4 Vùng Tu Luyện để mở Tuyệt Kỹ Hệ</i>`);
    if (dom.stSkillDetail && dom.stSkillDetail._lastHtml !== skHtml) {
      dom.stSkillDetail._lastHtml = skHtml;
      dom.stSkillDetail.innerHTML = skHtml;
    }

    const ultCdStr = player.ultimateCooldown > 0 ? `Hồi ${(player.ultimateCooldown / 1000).toFixed(1)}s` : "50 Khí • Sẵn sàng";
    const ultHtml = player.realmIndex >= 3
      ? `<b>Đại Chiêu [V]:</b> Vạn Kiếm Quy Tông (${ultCdStr})${awk ? `<br/>✦ Thức Tỉnh: <b>${awk.name}</b>` : ""}`
      : `<b>Đại Chiêu [V]:</b> Mở khóa tại cảnh giới <b>Nguyên Anh</b>`;
    if (dom.stUltDetail && dom.stUltDetail._lastHtml !== ultHtml) {
      dom.stUltDetail._lastHtml = ultHtml;
      dom.stUltDetail.innerHTML = ultHtml;
    }

    if (window.CharVisuals && player.appearance) {
      const fEl = document.getElementById("wp-faceStyle");
      if (fEl) setText(fEl, `😊 ${window.CharVisuals.getFaceLabel(player.gender, player.appearance.faceStyle)}`);
      const icons = {
        hairStyle: "💇", skinTone: "🎨", markStyle: "✦",
        sleeveStyle: "🥋", hatMode: "👑", backGear: "🧣", hipGear: "🍶"
      };
      for (const [k, ic] of Object.entries(icons)) {
        const el = document.getElementById(`wp-${k}`);
        if (el) setText(el, `${ic} ${window.CharVisuals.getOptionLabel(k, player.appearance[k])}`);
      }
    }

    const nowMs = performance.now();
    if (window.GearHubUI && nowMs - ghubRenderAccum >= 95) {
      ghubRenderAccum = nowMs;
      window.GearHubUI.renderAll(false);
    }
    if (spCtx && spCanvas) {
      const previewAge = window.GearHubUI?.getPreviewAgeTier?.() || player.getAgeTier();
      if (window.CharVisuals) {
        const mainB = player.weaponSlots.length ? window.GAME_CONFIG.biomes.find(b => b.id === player.weaponSlots[0]) : null;
        const elemCol = res ? res.color : (mainB ? mainB.accentColor : null);
        window.CharVisuals.drawPortrait(spCtx, spCanvas.width, spCanvas.height, {
          gender: player.gender,
          ageTier: previewAge,
          realmIndex: player.realmIndex,
          mood: player.getPortraitMood(),
          elemColor: elemCol,
          appearance: player.getEffectiveAppearance ? player.getEffectiveAppearance() : player.appearance,
          timeSec: player.idleCycle
        });
      } else {
        drawOriginalPortrait(spCtx, spCanvas.width, spCanvas.height, previewAge, player.expression);
      }
      const stAgeEl = document.getElementById("st-age-badge");
      if (stAgeEl) {
        const ageNames = { young: "Thanh Niên", middle: "Trung Niên", elder: "Lão Niên" };
        setText(stAgeEl, ageNames[previewAge] || player.getAgeLabel());
      }
    }
  }

  function updateHUD() {
    if (!player || !world) return;
    const r = player.getRealm();
    const curMap = world.getCurrentMap();
    const gSym = player.gender === "female" ? "♀" : "♂";
    setText(dom.stageBadge, `${gSym} ${player.getAgeLabel()}`);
    setText(dom.realmName, r.name);
    setText(dom.lifespanText, `Thọ: ${Math.ceil(player.lifespan)} năm`);
    setText(dom.slotBadgeHud, `Khe #${window.SaveSystem.getActiveSlot()}`);
    setText(dom.lifeCounter, `Kiếp #${player.lifeNumber}`);

    setWidth(dom.hpFill, (player.hp / Math.max(1, player.maxHp)) * 100);
    setText(dom.hpVal, `${Math.round(player.hp)}/${player.maxHp}`);
    setWidth(dom.qiFill, (player.qi / Math.max(1, player.maxQi)) * 100);
    setText(dom.qiVal, `${Math.round(player.qi)}/${player.maxQi}`);
    setWidth(dom.expFill, Math.min(100, (player.exp / r.expNeed) * 100));
    setText(dom.expVal, `${player.exp}/${r.expNeed}`);

    const canB = player.canBreakthrough() && !tamMaBoss && !trialState.active;
    const bLabel = player.realmIndex >= 4
      ? "🌟 Viên Mãn (B)"
      : (player.realmIndex === 3 ? "⚡ Độ Kiếp (B)" : "✦ Đột Phá (B)");
    setText(dom.btnBreakthrough, bLabel);
    if (dom.btnBreakthrough._lastCanB !== canB) {
      dom.btnBreakthrough._lastCanB = canB;
      dom.btnBreakthrough.disabled = !canB;
      dom.btnBreakthrough.classList.toggle("disabled", !canB);
    }

    const weatherLabels = {
      rain: " • 🌧 Mưa Rừng",
      spirit_rain: " • 🌧 Mưa Linh Vũ",
      blizzard: " • ❄ Bão Tuyết",
      magma_surge: " • 🔥 Địa Hỏa (-15% Lò)",
      thunder_storm: " • ⚡ Thiên Lôi (+20% Lôi)"
    };
    const weatherTag = weatherLabels[world.weather.activeType] || "";
    setText(dom.biomeBanner, `✦ ${curMap.name}${weatherTag}`);

    // Nhịp Tam Thức gọn trên #map-pill (hiện khi đang nối combo hoặc sẵn sàng Tất Bạo)
    const cStep = player.comboStep || 0;
    const dots = [1, 2, 3].map(i => (i <= cStep ? (i === 3 ? "✦" : "●") : "○")).join("");
    const critLbl = player.perfectDodgeCrit ? " ⚡TẤT BẠO" : "";
    setText(dom.comboIndicator, `Tam Thức: ${dots}${critLbl}`);
    if (dom.comboIndicator) {
      dom.comboIndicator.classList.toggle("crit-ready", !!player.perfectDodgeCrit);
      dom.comboIndicator.classList.toggle("hidden", cStep === 0 && !player.perfectDodgeCrit);
    }

    setText(dom.artifactName, player.getArtifactName());

    const swKey = player.getArtifactSpriteKey(0);
    if (dom.swordIcon && dom.swordIcon._lastKey !== swKey) {
      dom.swordIcon._lastKey = swKey;
      if (swKey) {
        dom.swordIcon.src = window.GAME_CONFIG.sprites[swKey].src;
        dom.swordIcon.classList.remove("hidden");
      } else {
        dom.swordIcon.classList.add("hidden");
      }
    }

    const names = { wood: "Mộc", ice: "Băng", fire: "Hỏa", thunder: "Lôi" };
    const maxAllowed = player.getMaxWeaponSlots();
    const lockLabels = ["Ô 1", "🔒KĐ", "🔒NA"];
    const selSlot = Math.min(maxAllowed - 1, player.selectedReforgeSlot || 0);
    const slotsHtml = [0, 1, 2].map(i => {
      const el = player.weaponSlots[i];
      const selCls = (i < maxAllowed && i === selSlot && player.weaponSlots.length >= maxAllowed) ? " selected-reforge" : "";
      if (el) return `<span class="eslot ${el}${selCls}" data-slot="${i}">${names[el]}</span>`;
      if (i < maxAllowed) return `<span class="eslot empty${selCls}" data-slot="${i}">Ô ${i + 1}</span>`;
      return `<span class="eslot locked" data-slot="${i}" title="Mở khóa ở cảnh giới cao hơn">${lockLabels[i]}</span>`;
    }).join("");
    if (dom.elemSlots && dom.elemSlots._lastHtml !== slotsHtml) {
      dom.elemSlots._lastHtml = slotsHtml;
      dom.elemSlots.innerHTML = slotsHtml;
    }

    const res = player.getResonance();
    const awk = player.getAwakeningType();
    const mainElem = player.weaponSlots[0] || "none";
    const mainBr = mainElem !== "none" ? window.GAME_CONFIG.weaponBranches[mainElem] : null;
    if (awk) {
      setText(dom.resonanceText, `✦ ${awk.name}${res ? ` • ${res.name}` : ""} • [V] Vạn Kiếm Quy Tông`);
    } else if (res) {
      setText(dom.resonanceText, `✦ Hợp Bích: ${res.name} (x${res.bonusDmg})${player.isOverRealmWeapon() ? " [Vượt Cảnh x2 Khí]" : ""}`);
    } else if (mainBr) {
      setText(dom.resonanceText, `Chuột Phải: ${mainBr.skillName}${player.isOverRealmWeapon() ? " [Vượt Cảnh x2 Khí]" : " (Click Ô để chọn mục tiêu Rèn Tẩy)"}`);
    } else {
      setText(dom.resonanceText, "Tới Tâm Vùng tại 4 Map Tu Luyện bấm [R] đúc Pháp Bảo");
    }

    // Thanh Chiến Đấu & Đai Lưng PC (#hud-bottom — F22)
    const hudBottom = document.getElementById("hud-bottom");
    if (hudBottom) {
      const hideHbar = gameState !== "PLAYING" || !!(meridian && meridian.active);
      hudBottom.classList.toggle("hidden", hideHbar);
      if (!hideHbar) {
        document.getElementById("hbar-stance-slash")?.classList.toggle("active", player.selectedStance === "slash");
        document.getElementById("hbar-stance-thrust")?.classList.toggle("active", player.selectedStance === "thrust");
        document.getElementById("hbar-stance-slam")?.classList.toggle("active", player.selectedStance === "slam");
        const tlBtn = document.getElementById("btn-thu-liem-hud");
        if (tlBtn) tlBtn.classList.toggle("active", !!player.thuLiemMode);
        setText(document.getElementById("hbar-thuliem-lbl"), player.thuLiemMode ? "☯ Kiềm: BẬT" : "☯ Thu Liễm");

        const qiNeed = (window.GAME_CONFIG.skillQiCost || 25) * (player.isOverRealmWeapon() ? 2 : 1);
        setText(document.getElementById("hbar-skill-lbl"), res ? res.shortSkill : (mainBr ? mainBr.shortSkill : "Chân Khí"));
        setText(document.getElementById("hbar-skill-cd"), player.skillCooldown > 0 ? `${(player.skillCooldown / 1000).toFixed(1)}s` : `${qiNeed} Khí`);
        document.getElementById("hbar-skill")?.classList.toggle("on-cd", player.skillCooldown > 0 || player.qi < qiNeed);

        const hUlt = document.getElementById("hbar-ult");
        if (hUlt) {
          const ultUnl = player.realmIndex >= 3;
          hUlt.classList.toggle("hidden", !ultUnl);
          if (ultUnl) {
            setText(document.getElementById("hbar-ult-cd"), player.ultimateCooldown > 0 ? `${(player.ultimateCooldown / 1000).toFixed(1)}s` : "50 Khí");
            hUlt.classList.toggle("on-cd", player.ultimateCooldown > 0 || player.qi < 50 || !player.canCastUltimate());
          }
        }

        if (arrays) {
          const sf = arrays.getSelectedFlag();
          const maxFl = r.maxArrayFlags || 12;
          setText(document.getElementById("hbar-flag-lbl"), `🚩 ${names[sf.id] || "Mộc"} ${arrays.flags.length}/${maxFl}`);
        }

        const qp = getQuickBeltInfo();
        const cdTag = (qp.key === "herb" && (player.herbUseCooldown || 0) > 0) ? ` (${player.herbUseCooldown.toFixed(1)}s)` : "";
        setText(document.getElementById("hbar-potion-lbl"), `${qp.icon} ${qp.short} x${qp.count}${cdTag}`);
        document.getElementById("hbar-quick-potion")?.classList.toggle("on-cd", qp.count <= 0 || (qp.key === "herb" && (player.herbUseCooldown || 0) > 0));
        setText(document.getElementById("hud-refine-dust"), `⚙ ${inventory.refineDust || 0}`);

        const buffStrip = document.getElementById("hud-buff-strip");
        if (buffStrip) {
          const buffs = [];
          if ((player.spiritDewTimer || 0) > 0) buffs.push(`<span class="hbuff dew">💧 Linh Lộ ${Math.ceil(player.spiritDewTimer)}s</span>`);
          if ((player.luuBuffTimer || 0) > 0) buffs.push(`<span class="hbuff luu">🍃 Lưu Khí ${Math.ceil(player.luuBuffTimer)}s</span>`);
          if (player.inArrayBuff) buffs.push(`<span class="hbuff arr">☯ Nhân Trận Hợp Nhất (+12% Tốc Đánh • +25% Khí)</span>`);
          if (player.perfectDodgeCrit) buffs.push(`<span class="hbuff crit">⚡ Nhát Kế Tất Bạo!</span>`);
          if (player.thuLiemMode) buffs.push(`<span class="hbuff tl">☯ Thu Liễm (Giữ 1 HP Mở Thế)</span>`);
          if ((player.goldenMeridianBonus || 0) > 0) buffs.push(`<span class="hbuff gold">🌟 Hoàng Kim Mạch x${player.goldenMeridianBonus}</span>`);
          const bHtml = buffs.join("");
          if (buffStrip._lastHtml !== bHtml) {
            buffStrip._lastHtml = bHtml;
            buffStrip.innerHTML = bHtml;
          }
        }
      }
    }

    // Đồng hồ DPS thời gian thực trong Phòng Thử Nghiệm (F28)
    if (sandboxMode) {
      setText(document.getElementById("sb-dps-val"), Math.round(dpsMeter.currentDps || 0));
      setText(document.getElementById("sb-total-dmg"), Math.round(dpsMeter.totalDmg || 0));
      setText(document.getElementById("sb-max-hit"), Math.round(dpsMeter.maxHit || 0));
      const critPct = dpsMeter.hits > 0 ? Math.round((dpsMeter.crits / dpsMeter.hits) * 100) : 0;
      setText(document.getElementById("sb-crit-pct"), `${critPct}%`);
    }

    // Thanh Máu Boss / Thủ Lĩnh Đầu Đàn (kèm Từ Tố Dị Chủng — F14)
    let bossEntity = (tamMaBoss && tamMaBoss.state !== "DEAD") ? tamMaBoss : null;
    if (!bossEntity) {
      bossEntity = enemies.find(e => e.state !== "DEAD" && e.isAlpha && Math.hypot(e.x - player.x, e.y - player.y) <= 320) || null;
    }
    if (dom.bossHud) {
      dom.bossHud.classList.toggle("hidden", !bossEntity);
      if (bossEntity) {
        setText(dom.bossHudName, bossEntity.getDisplayName());
        const affixStr = (bossEntity.alphaAffixes?.length && bossEntity.getAlphaAffixSummary)
          ? ` [${bossEntity.getAlphaAffixSummary()}] • `
          : "";
        const subTxt = bossEntity.type === "tam_ma"
          ? `Sao chép: ${bossEntity.copiedElements.map(x => names[x] || x).join("+")}${bossEntity.phase2 ? " • HUYẾT KIẾP & MA KIẾM PHA 2" : ""}`
          : `${affixStr}${bossEntity.config.step1Label} → ${bossEntity.config.step2Label}`;
        setText(dom.bossHudSub, `${Math.ceil(bossEntity.hp)}/${bossEntity.maxHp} • ${subTxt}`);
        setWidth(dom.bossHpFill, (bossEntity.hp / Math.max(1, bossEntity.maxHp)) * 100);
      }
    }

    // Dòng theo dõi Ủy Thác siêu gọn dưới #map-pill
    if (dom.questPill && dom.questPillText && village) {
      const trk = village.getTrackedCommission();
      const hideQuest = !trk || !!bossEntity || trialState.active;
      dom.questPill.classList.toggle("hidden", hideQuest);
      if (trk && !hideQuest) {
        const isReady = trk.progress >= trk.target;
        dom.questPill.classList.toggle("quest-ready", isReady);
        setText(
          dom.questPillText,
          isReady
            ? `✦ ỦY THÁC XONG: ${trk.title} (${trk.progress}/${trk.target}) — Về Nghị Sự Đình!`
            : `📜 ${trk.title}: ${trk.progress}/${trk.target}`
        );
      }
    }

    setText(dom.cntHigh, inventory.highMats);
    setText(dom.cntNorm, inventory.normMats);
    setText(dom.cntDmg, inventory.dmgMats);
    setText(dom.cntHerb, inventory.herbs);
    setText(dom.cntOre, inventory.ores);
    setText(dom.cntNgodao, player.ngoDaoPoints || 0);

    renderStatusModalLive(res);
    if (npcModalOpen) drawActiveNpcPortrait();

    if (window.CharVisuals) {
      const mainB = player.weaponSlots.length ? window.GAME_CONFIG.biomes.find(b => b.id === player.weaponSlots[0]) : null;
      const elemCol = res ? res.color : (mainB ? mainB.accentColor : null);
      window.CharVisuals.drawPortrait(pCtx, pCanvas.width, pCanvas.height, {
        gender: player.gender,
        ageTier: player.getAgeTier(),
        realmIndex: player.realmIndex,
        mood: player.getPortraitMood(),
        elemColor: elemCol,
        appearance: player.getEffectiveAppearance ? player.getEffectiveAppearance() : player.appearance,
        timeSec: player.idleCycle
      });
    } else {
      drawOriginalPortrait(pCtx, pCanvas.width, pCanvas.height, player.getAgeTier(), player.expression);
    }

    // Mini-Map Bản Đồ Hiện Tại (1600×1200)
    mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    const sx = mCanvas.width / world.width, sy = mCanvas.height / world.height;
    mCtx.fillStyle = curMap.bgColor || "#c8be96";
    mCtx.fillRect(0, 0, mCanvas.width, mCanvas.height);

    if (curMap.id === "village") {
      mCtx.fillStyle = "#b8ab8e";
      mCtx.fillRect(752 * sx, 110 * sy, 96 * sx, 980 * sy);
      mCtx.fillRect(125 * sx, 552 * sy, 1350 * sx, 96 * sy);
      mCtx.fillStyle = "#45f0df";
      mCtx.fillRect(curMap.shrineX * sx - 4, curMap.shrineY * sy - 4, 8, 8);
      if (curMap.chestX && curMap.chestY) {
        mCtx.fillStyle = "#ffd647";
        mCtx.fillRect(curMap.chestX * sx - 3, curMap.chestY * sy - 3, 6, 6);
      }
      if (curMap.trialX && curMap.trialY) {
        mCtx.fillStyle = "#c26bff";
        mCtx.fillRect(curMap.trialX * sx - 3.5, curMap.trialY * sy - 3.5, 7, 7);
      }
    } else if (curMap.heartX && curMap.heartY) {
      mCtx.fillStyle = curMap.accentColor;
      mCtx.fillRect(curMap.heartX * sx - 4, curMap.heartY * sy - 4, 8, 8);
    }

    for (const pt of world.portals) {
      mCtx.fillStyle = pt.color || "#26c9ba";
      mCtx.fillRect(pt.x * sx - 4, pt.y * sy - 4, 8, 8);
      mCtx.strokeStyle = "#14100d";
      mCtx.lineWidth = 1;
      mCtx.strokeRect(pt.x * sx - 4, pt.y * sy - 4, 8, 8);
    }

    for (const t of world.getTombsInCurrentMap()) {
      mCtx.fillStyle = t.opened ? "#777" : "#45f0df";
      mCtx.fillRect(t.x * sx - 3, t.y * sy - 3, 6, 6);
    }

    if (world.kyNgo && world.kyNgo.mapId === curMap.id) {
      mCtx.fillStyle = "#ffd647";
      mCtx.fillRect(world.kyNgo.x * sx - 3.5, world.kyNgo.y * sy - 3.5, 7, 7);
    }

    if (curMap.id === "village" && village) {
      village.drawMinimapMarkers(mCtx, sx, sy, codex, codexClaimed);
    }

    for (const e of enemies) {
      if (e.state === "DEAD") continue;
      mCtx.fillStyle = e.type === "tam_ma" ? "#ff0044" : (e.isAlpha ? "#ffd647" : "#b5281e");
      const dotSz = (e.type === "tam_ma" || e.isAlpha) ? 4 : 3;
      mCtx.fillRect(e.x * sx - dotSz / 2, e.y * sy - dotSz / 2, dotSz, dotSz);
    }

    mCtx.fillStyle = "#14100d";
    mCtx.fillRect(player.x * sx - 3.5, player.y * sy - 3.5, 7, 7);
    mCtx.fillStyle = "#ffffff";
    mCtx.fillRect(player.x * sx - 1.5, player.y * sy - 1.5, 3, 3);

    syncTouchUI();
  }

  function enforceTamMaArena() {
    if (!tamMaArena || !tamMaBoss || tamMaBoss.state === "DEAD") return;
    for (const ent of [player, tamMaBoss]) {
      const dx = ent.x - tamMaArena.x;
      const dy = ent.y - tamMaArena.y;
      const d = Math.hypot(dx, dy);
      if (d > tamMaArena.radius - 18) {
        ent.x = tamMaArena.x + (dx / d) * (tamMaArena.radius - 18);
        ent.y = tamMaArena.y + (dy / d) * (tamMaArena.radius - 18);
      }
    }
    for (const e of enemies) {
      if (e === tamMaBoss || e.state === "DEAD" || trialState.active) continue;
      const dx = e.x - tamMaArena.x;
      const dy = e.y - tamMaArena.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < tamMaArena.radius + 32) {
        e.x = tamMaArena.x + (dx / d) * (tamMaArena.radius + 34);
        e.y = tamMaArena.y + (dy / d) * (tamMaArena.radius + 34);
      }
    }
  }

  function handlePlayerCombatDefeat(reasonText) {
    if (world && world.currentMapId === "trial" && trialState.active) {
      retreatFromTrial(true);
      return;
    }
    if (tamMaBoss && tamMaBoss.state !== "DEAD") {
      tamMaBoss.state = "DEAD";
      tamMaBoss = null;
      tamMaArena = null;
      tribulationRings = [];
      enemyProjectiles = [];
      player.lifespan = Math.max(0, player.lifespan - 2);
      player.hp = Math.round(player.maxHp * 0.6);
      addFloatText(player.x, player.y - 80, "Bại dưới Tâm Ma! -2 năm Thọ Nguyên!", "#c91c14", 15);
      return;
    }
    triggerReincarnation(reasonText);
  }

  function update(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) dom.saveToast?.classList.add("hidden");
    }
    if (portalCooldown > 0) portalCooldown = Math.max(0, portalCooldown - dt);
    if (shrineHealCooldown > 0) shrineHealCooldown = Math.max(0, shrineHealCooldown - dt);
    if (portalBlockMsgTimer > 0) portalBlockMsgTimer = Math.max(0, portalBlockMsgTimer - dt);
    if (fullBagToastTimer > 0) fullBagToastTimer = Math.max(0, fullBagToastTimer - dt);

    if (gameState === "START") {
      elapsed += dt * 0.6;
      return;
    }
    if (gameState !== "PLAYING") return;

    // Xử lý hiệu ứng fade mượt 0.25s khi chuyển bản đồ
    if (mapTransition) {
      mapTransition.timer += dt;
      const pct = Math.min(1, mapTransition.timer / mapTransition.halfDur);
      if (mapTransition.phase === "out") {
        if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = pct.toFixed(3);
        if (mapTransition.timer >= mapTransition.halfDur) {
          commitMapSwap(mapTransition.targetMap, mapTransition.targetX, mapTransition.targetY);
          mapTransition.phase = "in";
          mapTransition.timer = 0;
        }
      } else {
        if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = (1 - pct).toFixed(3);
        if (mapTransition.timer >= mapTransition.halfDur) {
          if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = "0";
          mapTransition = null;
        }
      }
      return;
    }

    elapsed += dt;
    updateDpsMeter(dt);
    const curBiome = world.getCurrentMap();
    player.inSafeZone = !!curBiome.isSafeZone;
    player.inThunderBiome = (curBiome.id === "thunder" || world.weather?.activeType === "thunder_storm");

    if (window.Audio8Bit) {
      window.Audio8Bit.setBiome(curBiome.id);
      window.Audio8Bit.setBossMode(!!(tamMaBoss && tamMaBoss.state !== "DEAD"));
      const nearCombat = !!(
        forge.active ||
        curBiome.id === "trial" ||
        world.tombPulses.length > 0 ||
        enemies.some(e => e.state !== "DEAD" && (e.isAlpha || e.state === "CHASE") && Math.hypot(e.x - player.x, e.y - player.y) <= 290)
      );
      window.Audio8Bit.setCombatMode(nearCombat);
    }

    if (meridian.active) {
      player.state = "MEDITATING";
      player.meditateCycle += dt * 5.8;
      meridian.update(dt);
      syncTouchUI();
      return;
    }

    // Đài Hồi Nguyên tại Làng Tán Tu: tự động hồi 100% HP & 100% Linh Lực
    if (!tamMaBoss && world.isNearHealingShrine(player.x, player.y) && shrineHealCooldown <= 0) {
      if (player.hp < player.maxHp || player.qi < player.maxQi) {
        player.hp = player.maxHp;
        player.qi = player.maxQi;
        shrineHealCooldown = 2.0;
        if (window.Audio8Bit) window.Audio8Bit.play("heal_shrine");
        spawnParticles(player.x, player.y - 22, "#45f0df", 20);
        addFloatText(player.x, player.y - 74, "✦ Đài Hồi Nguyên: Hồi đầy 100% HP & Linh Lực!", "#0d8a81", 14);
      }
    }

    // Tự động chuyển Map khi đi chạm vào vòng sáng Cổng
    if (portalCooldown <= 0) {
      const hitPortal = world.getPortalAt(player.x, player.y);
      if (hitPortal) {
        if (transitionToMap(hitPortal.targetMap, hitPortal.targetX, hitPortal.targetY, false)) {
          return;
        }
      }
    }

    world.updateWeather(dt, (msg, col) => addFloatText(player.x, player.y - 88, msg, col, 14));
    if (world.updateKyNgo) {
      world.updateKyNgo(dt, (msg, col) => addFloatText(player.x, player.y - 94, msg, col, 14));
    }
    world.updateTombPulses(dt, player, (pulse) => {
      if (player.takeDamage(pulse.dmg, pulse.x, pulse.y)) {
        spawnParticles(player.x, player.y - 18, pulse.color, 16);
        addFloatText(player.x, player.y - 70, `-${pulse.dmg} Hộ Mộ Phản Kích!`, pulse.color, 13);
        if (player.hp <= 0) handlePlayerCombatDefeat("Ngã xuống trước Hộ Mộ Trận Pháp!");
      }
    });
    if (player.hp <= 0) return;

    // Cửu Trùng Thiên Kiếp Lôi Phạt khi đấu Tâm Ma Bản Thể Độ Kiếp ở đỉnh Nguyên Anh
    if (tamMaBoss && tamMaBoss.state !== "DEAD" && tamMaBoss.isAscensionBoss && tamMaArena) {
      tribulationTimer -= dt;
      if (tribulationTimer <= 0) {
        tribulationTimer = tamMaBoss.phase2 ? 1.55 : 2.3;
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * 160;
        tribulationRings.push({
          x: player.x * 0.65 + (tamMaArena.x + Math.cos(ang) * rad) * 0.35,
          y: player.y * 0.65 + (tamMaArena.y + Math.sin(ang) * rad) * 0.35,
          r: 52,
          timer: 0.85,
          maxTimer: 0.85
        });
      }
    }
    for (let i = tribulationRings.length - 1; i >= 0; i--) {
      const tr = tribulationRings[i];
      tr.timer -= dt;
      if (tr.timer <= 0) {
        lightningBolts.push({ x1: tr.x, y1: tr.y - 200, x2: tr.x, y2: tr.y - 8, life: 0.30 });
        spawnElementVfx(tr.x, tr.y - 14, 0);
        if (window.Audio8Bit) window.Audio8Bit.play("skill_thunder");
        if (Math.hypot(player.x - tr.x, player.y - tr.y) <= tr.r) {
          if (player.takeDamage(22, tr.x, tr.y)) {
            addFloatText(player.x, player.y - 72, "-22 Thiên Kiếp Lôi!", "#c26bff", 14);
            if (player.hp <= 0) {
              tribulationRings.splice(i, 1);
              handlePlayerCombatDefeat("Ngã dưới Cửu Trùng Lôi Kiếp!");
              return;
            }
          }
        }
        tribulationRings.splice(i, 1);
      }
    }

    const input = getActiveDirectionalInput();
    if (!window.TouchControls?.isActive() && input.x === 0 && input.y === 0 && player.state !== "ATTACKING") {
      const wxAim = mouse.x + camera.x;
      const wyAim = mouse.y + camera.y;
      if (Math.hypot(wxAim - player.x, wyAim - (player.y - 22)) > 12 && player.setAimAngle) {
        player.setAimAngle(Math.atan2(wyAim - (player.y - 22), wxAim - player.x));
      }
    }

    const haz = world.getHazardAt(player.x, player.y);
    player.terrainSpeedMult = haz ? (haz.type === "poison" ? 0.65 : (haz.type === "ice" ? 1.24 : 1.0)) : 1.0;
    if (haz && (haz.type === "poison" || haz.type === "lava" || haz.type === "thunder")) {
      hazardTickTimer += dt;
      const interval = haz.type === "lava" ? 0.85 : (haz.type === "poison" ? 1.2 : 1.5);
      if (hazardTickTimer >= interval) {
        hazardTickTimer = 0;
        const gsHaz = player.getGearStats();
        const specRes = haz.type === "lava" ? gsHaz.lavaResPct : (haz.type === "thunder" ? gsHaz.thunderResPct : gsHaz.poisonResPct);
        const totalRes = Math.min(80, (gsHaz.hazardResPct || 0) + (specRes || 0));
        const rawHazDmg = haz.type === "lava" ? 9 : (haz.type === "thunder" ? 11 : 5);
        const dmg = Math.max(1, Math.round(rawHazDmg * (1 - totalRes * 0.01)));
        if (player.takeDamage(dmg, haz.x + haz.w * 0.5, haz.y + haz.h * 0.5, true)) {
          const msg = haz.type === "lava" ? `-${dmg} Thiêu đốt!` : (haz.type === "thunder" ? `-${dmg} Thiên Lôi!` : `-${dmg} Nhiễm Độc!`);
          const col = haz.type === "lava" ? "#ff5c1c" : (haz.type === "thunder" ? "#b85cff" : "#2e9e3e");
          addFloatText(player.x, player.y - 68, msg, col, 13);
          spawnParticles(player.x, player.y - 16, col, 8);
          if (player.hp <= 0) {
            handlePlayerCombatDefeat("Tọa hóa trong tuyệt địa!");
            return;
          }
        }
      }
    } else {
      hazardTickTimer = 0;
    }

    player.update(dt, input);
    if (sandboxMode && sandboxOpts.god) {
      player.hp = player.maxHp;
    }
    if (sandboxMode && sandboxOpts.infQiCd) {
      player.qi = player.maxQi;
      player.skillCooldown = 0;
      player.ultimateCooldown = 0;
    }

    // Xử lý Trung Niên Chấn Khí Gom Trận, Tam Tài Kiếm Quyết, Xích Viêm Hỏa Hoàn & Kiếm Khí tầm xa
    if (player.pendingMiddlePulse) {
      player.pendingMiddlePulse = false;
      emitMiddleAgePullPulse();
    }
    if (player.pendingTamTaiShockwave) {
      player.pendingTamTaiShockwave = false;
      if (window.Audio8Bit) window.Audio8Bit.play("tam_tai");
      skillZones.push({ type: "none", x: player.x, y: player.y, r: 145, life: 0.65, maxLife: 0.65 });
      spawnParticles(player.x, player.y - 18, "#ffd647", 24);
      addFloatText(player.x, player.y - 84, "✦ TAM TÀI KIẾM QUYẾT! (+25% ST & Chấn Địa)", "#ffd647", 14);
      const shockDmg = Math.max(12, Math.round(player.computeBaseSwordDamage(24)));
      for (const ne of enemies) {
        if (ne.state !== "DEAD" && Math.hypot(ne.x - player.x, ne.y - player.y) <= 150) {
          const edx = ne.x - player.x, edy = ne.y - player.y, ed = Math.hypot(edx, edy) || 1;
          ne.applyKnockback(edx / ed, edy / ed, 155);
          const sr = ne.takeDamage(shockDmg, null, 35, player.weaponSlots[0] || null, { thuLiem: !!player.thuLiemMode });
          if (sr) {
            recordDamageDealt(sr.damage, false);
            addDamageFloatText(ne.x, ne.y - 46, `${sr.damage}✦`, "#ffd647", 12, false);
            if (sr.killed) handleEnemyDeath(ne, sr);
          }
        }
      }
    }
    if (player.pendingFire6Nova) {
      player.pendingFire6Nova = false;
      skillZones.push({ type: "fire", x: player.x, y: player.y, r: 125, life: 0.75, maxLife: 0.75 });
      spawnElementVfx(player.x, player.y - 18, 3);
      const novaDmg = Math.max(10, Math.round(player.computeBaseSwordDamage(18)));
      for (const ne of enemies) {
        if (ne.state !== "DEAD" && Math.hypot(ne.x - player.x, ne.y - player.y) <= 135) {
          ne.applyDot(Math.max(4, Math.round(novaDmg * 0.35)), 3.0, "fire");
          const nr = ne.takeDamage(novaDmg, "slam", 40, "fire", { thuLiem: !!player.thuLiemMode });
          if (nr) {
            recordDamageDealt(nr.damage, false);
            if (nr.killed) handleEnemyDeath(ne, nr);
          }
        }
      }
    }
    while (player.swordQiQueue.length > 0) {
      const sq = player.swordQiQueue.shift();
      const col = window.GAME_CONFIG.weaponBranches[sq.elem]?.color || "#45f0df";
      if (window.Audio8Bit) window.Audio8Bit.play("sword_qi");
      projectiles.push({
        x: sq.x,
        y: sq.y,
        vx: sq.dx * 420,
        vy: sq.dy * 420,
        elem: sq.elem,
        color: col,
        damage: sq.damage,
        life: 0.62,
        hitSet: new Set()
      });
    }

    // Kiếm Linh Ô 3 Thức Tỉnh ở Nguyên Anh (khi bật Thu Liễm Kiếm Ý sẽ kiềm sát trên thú thường chưa Mở Thế — F16)
    if (player.hasAwakenedSpiritSword()) {
      player.spiritAutoTimer -= dt;
      if (player.spiritAutoTimer <= 0) {
        const nearest = enemies
          .filter(e => e.state !== "DEAD" && Math.hypot(e.x - player.x, e.y - player.y) <= 210 && !(player.thuLiemMode && !e.isAlpha && e.type !== "tam_ma" && !e.primed))
          .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
        if (nearest) {
          player.spiritAutoTimer = 1.75;
          const awk = player.getAwakeningType();
          const elemPick = awk.mode === "pure" ? awk.elem : player.weaponSlots[Math.floor(Math.random() * player.weaponSlots.length)];
          const dx = nearest.x - player.x, dy = (nearest.y - 18) - (player.y - 32);
          const d = Math.hypot(dx, dy) || 1;
          if (window.Audio8Bit) window.Audio8Bit.play("sword_qi");
          projectiles.push({
            x: player.x,
            y: player.y - 32,
            vx: (dx / d) * 450,
            vy: (dy / d) * 450,
            elem: elemPick,
            color: "#ffd647",
            damage: Math.max(12, Math.round(player.computeBaseSwordDamage(20))),
            life: 0.60,
            hitSet: new Set()
          });
        } else {
          player.spiritAutoTimer = 0.4;
        }
      }
    }

    player.currentBiomeId = world.currentMapId;
    const biomeDustMap = {
      village: "#d8cbb0",
      wood: "#88c96b",
      ice: "#a8ecff",
      fire: "#ff8c42",
      thunder: "#c98eff",
      trial: "#e8d29e",
      sandbox: "#b8e6dc"
    };
    while (player.dustQueue.length > 0) {
      const d = player.dustQueue.shift();
      const baseDust = biomeDustMap[world.currentMapId] || curBiome.dustColor || "#dfd2b5";
      const dustCol = d.kind === "glide"
        ? (player.realmIndex >= 4 ? "#9cf7ff" : "#e3a6ff")
        : (d.kind === "brake" ? "#f2e8d0" : baseDust);
      const sz = d.kind === "brake" ? (4 + Math.floor(Math.random() * 3)) : (3 + Math.floor(Math.random() * 2));
      particles.push({
        x: d.x, y: d.y, vx: d.vx, vy: d.vy,
        sz,
        color: dustCol,
        life: d.kind === "brake" ? 0.34 : 0.26,
        maxLife: d.kind === "brake" ? 0.34 : 0.26
      });
    }
    if (player.stepSoundQueue) {
      while (player.stepSoundQueue.length > 0) {
        const st = player.stepSoundQueue.shift();
        if (window.Audio8Bit && window.Audio8Bit.playFootstep) {
          window.Audio8Bit.playFootstep(world.currentMapId, st.isRun, st.isGlide);
        }
      }
    }

    enforceTamMaArena();
    world.resolveCollisions(player, 16, forge);
    if (world.currentMapId === "village" && village) {
      for (const n of village.npcs) {
        const dx = player.x - n.x;
        const dy = player.y - n.y;
        const d = Math.hypot(dx, dy);
        const minD = 30;
        if (d < minD) {
          const nx = d > 0.01 ? dx / d : 0;
          const ny = d > 0.01 ? dy / d : 1;
          player.x = n.x + nx * minD;
          player.y = n.y + ny * minD;
        }
      }
    }

    for (const obj of world.objects) obj.update(dt, player);
    for (let i = drops.length - 1; i >= 0; i--) {
      drops[i].update(dt, player, (d) => {
        if (d.kind === "gear_drop" && d.gearItem) {
          recordGearInCodex(d.gearItem);
          const ES = window.EquipmentSystem;
          const autoMode = player.autoSalvageMode || "off";
          const shouldAuto = (autoMode === "common" && d.gearItem.rarity === "common") ||
                             (autoMode === "spirit" && (d.gearItem.rarity === "common" || d.gearItem.rarity === "spirit"));
          if (shouldAuto && ES) {
            const dustGain = ES.getSalvageValue(d.gearItem);
            inventory.refineDust = (inventory.refineDust || 0) + dustGain;
            if (!sandboxMode) window.SaveSystem.saveMeta({ refineDust: inventory.refineDust });
            if (window.Audio8Bit) window.Audio8Bit.play("craft");
            appendLootLog("normal", `⚙ Tự tách ${d.gearItem.name} (+${dustGain} Tinh Thiết)`);
            addFloatText(player.x, player.y - 74, `+${dustGain} ⚙ Tự Tách (${d.gearItem.name})`, "#d98c06", 12);
            if (player.hp > 0 && !tamMaBoss && !trialState.active) saveCurrentRun(true);
            return;
          }
          const maxB = ES?.MAX_BAG_SLOTS || 24;
          if (player.bagGear.length >= maxB) {
            drops[i].collected = false;
            if (fullBagToastTimer <= 0) {
              fullBagToastTimer = 3.0;
              showToast(`🎒 Hành Trang đầy (${maxB}/${maxB}) — Mở [I] phân giải hoặc bật Tự Tách!`);
            }
            return;
          }
          player.bagGear.push(d.gearItem);
          const rar = ES?.RARITIES[d.gearItem.rarity];
          if (window.Audio8Bit) window.Audio8Bit.play((rar?.order || 0) >= 3 ? "heaven_drop" : ((rar?.order || 0) >= 2 ? "quest_done" : "pickup"));
          appendLootLog((rar?.order || 0) >= 2 ? "high" : "normal", `🛡 [${rar?.short || "Giáp"}] ${d.gearItem.name}`);
          addFloatText(player.x, player.y - 74, `+🛡 ${d.gearItem.name}!`, rar?.dropColor || "#ffd647", 13);
          if (player.hp > 0 && !tamMaBoss && !trialState.active) saveCurrentRun(true);
          return;
        }
        if (window.Audio8Bit) window.Audio8Bit.play("pickup");
        if (d.hp) player.hp = Math.min(player.maxHp, player.hp + d.hp);
        if (d.qi) player.qi = Math.min(player.maxQi, player.qi + d.qi);
        if (d.exp) player.exp += d.exp;
        if (d.kind === "herb") {
          inventory.herbs++;
          notifyCommissionEvent("herb");
        }
        if (d.kind === "ore") {
          inventory.ores++;
          notifyCommissionEvent("ore");
        }
        if (d.kind === "monster_loot") {
          creditMonsterLoot({ quality: d.quality, item: d.name }, d.biomeId, d.bonusLife || 0);
          notifyCommissionEvent("monster_loot", { quality: d.quality, biomeId: d.biomeId });
        } else {
          appendLootLog("high", d.name);
        }
        if (d.randomElixir) {
          const pool = ["han", "luu", "pha", "tho"];
          const pick = pool[Math.floor(Math.random() * pool.length)];
          player.elixirs[pick] = (player.elixirs[pick] || 0) + 1;
          const eName = window.GAME_CONFIG.alchemyRecipes[pick].name;
          addFloatText(player.x, player.y - 84, `✦ Nhặt được ${eName}!`, "#b87c14", 13);
        }
        if (player.hp > 0 && !tamMaBoss && !trialState.active) saveCurrentRun(true);
        addFloatText(player.x, player.y - 66, `+${d.name}`, d.color || "#0d8a81", 12);
      });
      if (drops[i].collected) drops.splice(i, 1);
    }

    if (player.lifespan <= 0) {
      triggerReincarnation("Thọ Nguyên đã cạn!");
      return;
    }

    // Cập nhật đường bay Kiếm Khí Lão Niên, Tam Nguyên Vạn Kiếm & Phi Kiếm Kiếm Linh
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      for (const e of enemies) {
        if (e.state === "DEAD" || pr.hitSet.has(e)) continue;
        if (Math.hypot(e.x - pr.x, (e.y - 18) - pr.y) <= e.config.radius + 18) {
          pr.hitSet.add(e);
          if (pr.elem === "ice") e.slowTimer = Math.max(e.slowTimer, 2.2);
          if (pr.elem === "wood") e.rootTimer = Math.max(e.rootTimer, 1.2);
          const rHit = e.takeDamage(pr.damage, "thrust", 45, pr.elem !== "none" ? pr.elem : null, { thuLiem: !!player.thuLiemMode });
          const vFrame = window.GAME_CONFIG.weaponBranches[pr.elem]?.vfxFrame ?? 0;
          spawnElementVfx(e.x, e.y - 18, vFrame);
          if (rHit) {
            recordDamageDealt(rHit.damage, false);
            addDamageFloatText(e.x, e.y - 50, `${rHit.damage}✦`, pr.color, 12, false);
            if (rHit.killed) handleEnemyDeath(e, rHit);
          }
        }
      }
      if (pr.life <= 0) projectiles.splice(i, 1);
    }

    // Cập nhật đạn của Yêu Thú & Tâm Ma (Hồ Hỏa 3 tia + Hắc Ám Kiếm Linh — F11, F13)
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = enemyProjectiles[i];
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.life -= dt;
      if (Math.hypot(player.x - ep.x, (player.y - 20) - ep.y) <= (ep.r || 9) + 14) {
        enemyProjectiles.splice(i, 1);
        if (player.takeDamage(ep.damage || 12, ep.x, ep.y)) {
          spawnElementVfx(player.x, player.y - 18, ep.kind === "dark_sword" ? 0 : 3);
          addFloatText(player.x, player.y - 68, `-${ep.damage || 12} ${ep.kind === "dark_sword" ? "Ma Kiếm!" : "Hồ Hỏa!"}`, ep.color || "#ff4d29", 13);
          if (player.hp <= 0) {
            handlePlayerCombatDefeat(ep.kind === "dark_sword" ? "Ngã dưới Hắc Ám Kiếm Linh!" : "Thiêu rụi bởi Tam Vĩ Hồ Hỏa!");
            return;
          }
        }
        continue;
      }
      if (ep.life <= 0) enemyProjectiles.splice(i, 1);
    }

    // Cập nhật Đại Chiêu [V] Vạn Kiếm Quy Tông (mưa thần kiếm rơi xuống)
    for (let i = fallingSwords.length - 1; i >= 0; i--) {
      const fs = fallingSwords[i];
      if (fs.delay > 0) {
        fs.delay -= dt;
        continue;
      }
      fs.height -= 780 * dt;
      if (fs.height <= 0) {
        const vFrame = window.GAME_CONFIG.weaponBranches[fs.elem]?.vfxFrame ?? 0;
        spawnElementVfx(fs.x, fs.y - 12, vFrame);
        skillZones.push({ type: fs.elem, x: fs.x, y: fs.y, r: 58, life: 0.75, maxLife: 0.75 });
        if (window.Audio8Bit && i % 3 === 0) window.Audio8Bit.play("hitstop");
        for (const e of enemies) {
          if (e.state === "DEAD") continue;
          if (Math.hypot(e.x - fs.x, e.y - fs.y) <= 72 + e.config.radius) {
            if (fs.elem === "ice") e.slowTimer = Math.max(e.slowTimer, 2.5);
            if (fs.elem === "wood") e.rootTimer = Math.max(e.rootTimer, 1.5);
            const rHit = e.takeDamage(fs.damage, "thrust", 50, fs.elem, { thuLiem: !!player.thuLiemMode });
            if (rHit) {
              recordDamageDealt(rHit.damage, true);
              addDamageFloatText(e.x, e.y - 54, `${rHit.damage}!`, "#ffd647", 13, true);
              if (rHit.killed) handleEnemyDeath(e, rHit);
            }
          }
        }
        fallingSwords.splice(i, 1);
      }
    }

    arrays.update(
      dt, enemies, player,
      (enemy, dmg, color, elems) => {
        const tag = elems.has("fire") ? "fire" : (elems.has("thunder") ? "thunder" : null);
        const res = enemy.takeDamage(dmg, null, 20, tag, { thuLiem: !!player.thuLiemMode });
        if (res) {
          recordDamageDealt(res.damage, false);
          if (elems.has("fire")) spawnElementVfx(enemy.x, enemy.y - 20, 3);
          else if (elems.has("ice")) spawnElementVfx(enemy.x, enemy.y - 20, 2);
          else if (elems.has("wood")) spawnElementVfx(enemy.x, enemy.y - 20, 1);
          else spawnElementVfx(enemy.x, enemy.y - 20, 0);
          addDamageFloatText(enemy.x, enemy.y - 48, `${res.damage}`, color, 12, false);
          if (res.killed) handleEnemyDeath(enemy, res);
        }
      },
      (poly, label, col, targets) => {
        addFloatText(poly.cx, poly.cy - 24, label, col, 13);
        spawnParticles(poly.cx, poly.cy - 10, col, 16);
        if (poly.comboKey === "fire+thunder" && targets[0]) {
          lightningBolts.push({ x1: targets[0].x, y1: targets[0].y - 190, x2: targets[0].x, y2: targets[0].y - 16, life: 0.32 });
        }
      }
    );

    forge.update(
      dt, player,
      (fx, fy, biome) => {
        const mtype = biome.monsters[Math.floor(Math.random() * biome.monsters.length)];
        const spot = world.findClearSpot(Math.max(80, fx - 270), Math.max(80, fy - 210), 540, 420, 24);
        const e = new window.Enemy(mtype, spot.x, spot.y, biome.tierMult || 1.0, false);
        e.state = "CHASE";
        if (e.config.behavior === "CHASE" && Math.random() < 0.55) {
          e.targetForge = true;
        }
        enemies.push(e);
        addFloatText(fx, fy - 110, e.targetForge ? "⚠ Yêu thú lao vào đập Lò Đồng!" : "Yêu thú bị linh hỏa thu hút!", "#c92b22", 12);
      },
      (biome, isExtreme) => {
        player.absorbElement(biome.id, player.realmIndex);
        const newRes = player.getResonance();
        if (newRes && newRes.id) codex.resonances[newRes.id] = true;
        player.exp += 50;
        notifyCommissionEvent("forge_done");
        if (isExtreme) {
          metaStats.extremeForges = (metaStats.extremeForges || 0) + 1;
          if (!sandboxMode) window.SaveSystem.saveMeta({ stats: metaStats });
          if (player.extremeForgeStacks < 3) {
            player.extremeForgeStacks++;
            spawnElementVfx(forge.x, forge.y - 24, 3);
            addFloatText(player.x, player.y - 98, "🔥 CỰC HỎA TINH LUYỆN! (+10% ST Nguyên Tố Vĩnh Viễn)", "#d97a08", 15);
          }
        }
        spawnParticles(forge.x, forge.y - 24, biome.accentColor, 32);
        addFloatText(player.x, player.y - 78, `✦ THÀNH KHÍ! Lĩnh ngộ ${player.getArtifactName()}!`, "#0e8077", 15);
        saveCurrentRun(true);
      },
      () => {
        spawnElementVfx(forge.x, forge.y - 24, 3);
        spawnParticles(forge.x, forge.y - 24, "#ff2a2a", 32);
        triggerDirectionalShake(0, 1, 8, 300);
        addFloatText(player.x, player.y - 80, "✖ NỔ LÒ! Mất nguyên liệu & -2 năm Thọ Nguyên!", "#c91c14", 15);
      },
      (ring) => {
        spawnElementVfx(ring.x, ring.y - 12, 3);
        if (player.takeDamage(12, ring.x, ring.y)) {
          addFloatText(player.x, player.y - 68, "-12 Kiếp Hỏa Thử Lửa!", "#ff5c1c", 13);
          if (player.hp <= 0) handlePlayerCombatDefeat("Tọa hóa dưới Kiếp Hỏa Luyện Khí!");
        }
      }
    );

    // Hitbox của người chơi (bao gồm Thế Đâm [K] 8 hướng / góc con trỏ — F16)
    const hb = player.getActiveHitbox();
    if (hb) {
      const primaryVfxFrame = getWeaponImpactVfxFrame();
      const mainElemTag = player.weaponSlots[0] || null;

      for (const obj of world.objects) {
        if (!obj.alive || !obj.destructible || player.hasHitSet.has(obj)) continue;
        const r = Math.max(20, obj.colRadius);
        const hitObj = (obj.x + r > hb.x && obj.x - r < hb.x + hb.w &&
                        obj.y + 8 > hb.y && obj.y - r * 1.7 < hb.y + hb.h);
        if (hitObj) {
          player.hasHitSet.add(obj);
          const objHitstop = Math.round(hb.hitstop * 0.72);
          const res = obj.takeDamage(hb.damage, hb.attackType, hb.dx, hb.dy, hb.knockback, objHitstop);
          if (res) {
            if (window.Audio8Bit) window.Audio8Bit.play(res.weakHit ? "crit" : "hitstop");
            player.hitstopTimer = Math.max(player.hitstopTimer, objHitstop);
            triggerDirectionalShake(hb.dx, hb.dy, res.destroyed ? hb.shake : hb.shake * 0.65, objHitstop + 40);

            const impX = obj.x * 0.68 + hb.cx * 0.32;
            const impY = (obj.y - 18) * 0.7 + hb.cy * 0.3;
            spawnElementVfx(impX, impY, primaryVfxFrame);
            spawnParticles(impX, impY, obj.glow || "#a89d8a", res.destroyed ? 14 : 6);
            addDamageFloatText(obj.x, obj.y - 44, res.weakHit ? `${res.damage}! (Phá)` : `${res.damage}`, res.weakHit ? "#d97a12" : "#dfd2b5", 12, !!res.weakHit);
            if (res.destroyed && res.drop) {
              drops.push(new window.GroundDrop(obj.x, obj.y, res.drop));
              if (obj.kind === "crate" && window.EquipmentSystem && Math.random() < 0.38) {
                const cSet = ["wood", "ice", "fire", "thunder"].includes(world.currentMapId) ? world.currentMapId : "wanderer";
                const gItem = window.EquipmentSystem.generateGear({
                  setId: Math.random() < 0.5 ? "wanderer" : cSet,
                  realmIndex: player.realmIndex,
                  luckPct: player.getGearStats().luckPct || 0,
                  sourceTier: "normal"
                });
                const gRar = window.EquipmentSystem.RARITIES[gItem.rarity];
                if (gRar.order >= 3 && window.Audio8Bit) window.Audio8Bit.play("heaven_drop");
                drops.push(new window.GroundDrop(obj.x + 10, obj.y - 6, {
                  kind: "gear_drop",
                  quality: gRar.order >= 2 ? "high" : "normal",
                  name: gItem.name,
                  gearItem: gItem,
                  color: gRar.dropColor
                }));
              }
            }
          }
        }
      }

      for (const t of world.getTombsInCurrentMap()) {
        if (t.opened || t.sealHp <= 0 || player.hasHitSet.has(t)) continue;
        const hitTomb = (t.x + 28 > hb.x && t.x - 28 < hb.x + hb.w &&
                         t.y + 8 > hb.y && t.y - 46 < hb.y + hb.h);
        if (hitTomb) {
          player.hasHitSet.add(t);
          t.sealHp = Math.max(0, t.sealHp - hb.damage);
          world.saveTombs();
          player.hitstopTimer = Math.max(player.hitstopTimer, Math.round(hb.hitstop * 0.6));
          triggerDirectionalShake(hb.dx, hb.dy, hb.shake * 0.7, 90);
          spawnElementVfx(t.x, t.y - 20, primaryVfxFrame);
          spawnParticles(t.x, t.y - 20, "#45f0df", 10);
          if (t.sealHp <= 0) {
            if (window.Audio8Bit) window.Audio8Bit.play("array_form");
            addFloatText(t.x, t.y - 74, "✦ Phong Ấn đã vỡ! Bấm [G] chọn Kế Thừa Cổ Mộ!", "#0d8a81", 14);
          } else {
            if (window.Audio8Bit) window.Audio8Bit.play("tomb_hit");
            world.triggerTombCounter(t);
            addDamageFloatText(t.x, t.y - 68, `-${hb.damage} Ấn`, "#45f0df", 12, false);
          }
        }
      }

      for (const e of enemies) {
        if (e.state === "DEAD" || player.hasHitSet.has(e)) continue;
        const hit = (e.x + e.config.radius > hb.x && e.x - e.config.radius < hb.x + hb.w &&
                     e.y + 6 > hb.y && e.y - e.config.radius * 1.75 < hb.y + hb.h);
        if (hit) {
          player.hasHitSet.add(e);
          const consumedDodgeCrit = player.consumePerfectDodgeCrit ? player.consumePerfectDodgeCrit() : false;
          const isEffectiveCrit = !!(hb.isCrit || consumedDodgeCrit);
          const rawDmg = (!hb.isCrit && consumedDodgeCrit) ? Math.round(hb.damage * player.getEffectiveCritMult()) : hb.damage;
          const res = e.takeDamage(rawDmg, hb.attackType, hb.hitstop, mainElemTag, { thuLiem: !!player.thuLiemMode });
          if (res) {
            recordDamageDealt(res.damage, isEffectiveCrit);
            e.applyKnockback(hb.dx, hb.dy, hb.knockback);
            const impX = e.x * 0.65 + hb.cx * 0.35;
            const impY = (e.y - 20) * 0.7 + hb.cy * 0.3;
            applyWeaponImpactAndElements(e, hb, impX, impY);

            if (window.Audio8Bit) {
              if (isEffectiveCrit || res.resistMult > 1) window.Audio8Bit.play("crit");
              else if (res.resistMult < 1) window.Audio8Bit.play("clang");
              else window.Audio8Bit.play("hitstop");
            }

            player.hitstopTimer = Math.max(player.hitstopTimer, hb.hitstop);
            triggerDirectionalShake(hb.dx, hb.dy, hb.shake, hb.hitstop + 55);
            spawnParticles(impX, impY, isEffectiveCrit ? "#ffd647" : "#45f0df", isEffectiveCrit ? 14 : 8);

            if (res.reflectedDmg > 0) {
              if (player.takeDamage(res.reflectedDmg, e.x, e.y)) {
                addFloatText(player.x, player.y - 68, `-${res.reflectedDmg} ⚡Lôi Giáp Phản Chấn!`, "#c26bff", 12);
                if (player.hp <= 0) {
                  handlePlayerCombatDefeat("Tọa hóa dưới Lôi Giáp Thủ Lĩnh!");
                  return;
                }
              }
            }

            if (res.justCracked) {
              spawnParticles(e.x, e.y - 24, "#9e988e", 16);
              addFloatText(e.x, e.y - 70, "💥 NỨT GIÁP ĐÁ! (Bước 2: Đâm [K] lấy Hạch)", "#ffd647", 13);
            }
            if (res.justDischarged) {
              spawnParticles(e.x, e.y - 24, "#e6b8ff", 18);
              addFloatText(e.x, e.y - 70, "⚡ TÁN ĐIỆN CHOÁNG! (Bước 2: Đâm [K] lấy Lôi Châu ★)", "#e6b8ff", 13);
            }
            if (res.thuLiemClamped) {
              addFloatText(e.x, e.y - 72, "☯ Thu Liễm giữ 1 HP! (Mở thế săn ★)", "#7ef9ec", 12);
            }
            if (res.enteredPhase2) {
              spawnParticles(e.x, e.y - 28, "#ff1e3c", 30);
              addFloatText(e.x, e.y - 88, "⚡ TÂM MA BẢN THỂ THỨC TỈNH PHA 2: HUYẾT KIẾP & MA KIẾM!", "#ff1e3c", 15);
            }

            let txt = `${res.damage}`;
            let col = "#fff8e6";
            if (hb.isTamTai && isEffectiveCrit) { txt = `${res.damage}★ TAM TÀI BẠO!`; col = "#ffd647"; }
            else if (hb.isFinisher && isEffectiveCrit) { txt = `${res.damage}★ TAM THỨC BẠO!`; col = "#ffd647"; }
            else if (isEffectiveCrit) { txt = `${res.damage}★ CHÍ MẠNG!`; col = "#ffd647"; }
            else if (hb.isTamTai) { txt = `${res.damage}! (Tam Tài)`; col = "#7ef9ec"; }
            else if (hb.isFinisher) { txt = `${res.damage}! (Tam Thức)`; col = "#45f0df"; }
            else if (res.resistMult > 1) { txt = `${res.damage}! (Khắc Chế)`; col = "#ff8c42"; }
            else if (res.resistMult < 1) { txt = `${res.damage} (Giáp)`; col = "#bfb6a8"; }

            if (isEffectiveCrit && e.state !== "DEAD") {
              const gsHit = player.getGearStats();
              if (gsHit.critHeal > 0) {
                player.hp = Math.min(player.maxHp, player.hp + gsHit.critHeal);
              }
              if (gsHit.specials?.ice_6) {
                e.slowTimer = Math.max(e.slowTimer, 2.0);
              }
              if (gsHit.specials?.thunder_6) {
                const lDmg = Math.max(8, Math.round(hb.damage * 0.38));
                lightningBolts.push({ x1: e.x, y1: e.y - 165, x2: e.x, y2: e.y - 14, life: 0.28 });
                const lr = e.takeDamage(lDmg, null, 25, "thunder", { thuLiem: !!player.thuLiemMode });
                if (lr) {
                  recordDamageDealt(lr.damage, true);
                  addDamageFloatText(e.x + 14, e.y - 68, `+${lr.damage}⚡`, "#e6b8ff", 12, true);
                  if (lr.killed) res.killed = true;
                }
              }
            }
            addDamageFloatText(e.x, e.y - 52, txt, col, isEffectiveCrit ? 15 : 13, isEffectiveCrit);
            if (res.killed) handleEnemyDeath(e, res);
          }
        }
      }
    }

    const aiContext = {
      forge,
      arrays,
      onMonsterHitForge: (attacker) => {
        spawnParticles(forge.x, forge.y - 20, "#ff681c", 14);
        addFloatText(forge.x, forge.y - 104, `⚠ ${attacker.config.name} đập Lò! (+8% Nhiệt)`, "#c91c14", 12);
      },
      onMonsterHitFlag: (attacker, flagHit) => {
        const f = flagHit.flag;
        spawnParticles(f.x, f.y - 16, f.color, 10);
        if (flagHit.broken) {
          addFloatText(f.x, f.y - 48, "✖ Trận Kỳ bị yêu thú phá gãy!", "#c91c14", 12);
        }
      },
      onEnemyShootProjectiles: (attacker, shots) => {
        if (!Array.isArray(shots)) return;
        if (window.Audio8Bit) window.Audio8Bit.play(attacker?.type === "tam_ma" ? "sword_qi" : "skill_fire");
        for (const s of shots) {
          enemyProjectiles.push({ ...s });
        }
      },
      onTamMaSkillDetonate: (boss, sk) => {
        const elems = Array.isArray(sk.elems) && sk.elems.length ? sk.elems : [sk.elem || "fire"];
        for (const el of elems) {
          const vFrame = window.GAME_CONFIG.weaponBranches[el]?.vfxFrame ?? 3;
          spawnElementVfx(sk.x, sk.y - 14, vFrame);
          skillZones.push({ type: el, x: sk.x, y: sk.y, r: sk.r, life: sk.isHybrid ? 1.35 : 1.0, maxLife: sk.isHybrid ? 1.35 : 1.0 });
          if (window.Audio8Bit) window.Audio8Bit.play(`skill_${el}`);
        }
        if (sk.isHybrid) {
          lightningBolts.push({ x1: sk.x, y1: sk.y - 180, x2: sk.x, y2: sk.y - 12, life: 0.30 });
        }
        if (Math.hypot(player.x - sk.x, player.y - sk.y) <= sk.r) {
          const mult = sk.isHybrid ? 1.35 : 1.15;
          const sDmg = Math.round(boss.attackDamage * mult);
          if (player.takeDamage(sDmg, sk.x, sk.y)) {
            addFloatText(player.x, player.y - 72, `-${sDmg} ${sk.isHybrid ? "Tâm Ma Hợp Bích!" : "Huyết Ảnh Pháp Bảo!"}`, "#ff1e3c", 14);
            if (player.hp <= 0) {
              handlePlayerCombatDefeat("Bại dưới Hợp Bích Tâm Ma!");
            }
          }
        }
      }
    };

    let aliveNormal = 0;
    for (const e of enemies) {
      if (e.state !== "DEAD") {
        if (e.type !== "tam_ma") aliveNormal++;
        e.update(
          dt,
          player,
          (dmg, attacker) => {
            if (player.takeDamage(dmg, attacker.x, attacker.y)) {
              if (attacker.type === "tam_ma" && attacker.copiedElements.length > 0) {
                const ce = attacker.copiedElements[0];
                const vf = window.GAME_CONFIG.weaponBranches[ce]?.vfxFrame ?? 3;
                spawnElementVfx(player.x, player.y - 18, vf);
              }
              if (attacker.hasAffix && attacker.hasAffix("han_giap")) {
                player.alphaSlowTimer = Math.max(player.alphaSlowTimer || 0, 1.8);
              }
              if (attacker.hasAffix && attacker.hasAffix("hap_huyet") && attacker.state !== "DEAD") {
                attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.max(4, Math.round(attacker.maxHp * 0.08)));
              }
              const kdx = player.x - attacker.x;
              const kdy = player.y - attacker.y;
              const kd = Math.hypot(kdx, kdy) || 1;
              triggerDirectionalShake(kdx / kd, kdy / kd, 5.5, 145);
              addDamageFloatText(player.x, player.y - 68, `-${dmg}`, "#ff4d4d", 14, false);
              if (player.hp <= 0) {
                handlePlayerCombatDefeat("Trọng thương tọa hóa!");
              }
            }
          },
          (deadEnemy, dotRes) => handleEnemyDeath(deadEnemy, dotRes),
          aiContext
        );

        const hitSolid = world.resolveCollisions(e, e.config.radius * 0.75, forge);
        if (hitSolid && e.lungeTimer > 0) {
          if (e.triggerWallCrashStun()) {
            spawnParticles(e.x, e.y - 16, "#5ee6ff", 18);
            addFloatText(e.x, e.y - 68, "💫 HÀN BĂNG XÀ ĐÂM VÀO ĐÁ — CHOÁNG 2S!", "#5ee6ff", 13);
          }
        }
      }
    }
    resolveEnemySeparation();
    enforceTamMaArena();

    if (world.currentMapId === "trial") {
      updateTrialArena(dt);
    } else if (!world.isSafeZone() && aliveNormal < 5) {
      maintainBiomePopulation(false);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = vfxList.length - 1; i >= 0; i--) {
      vfxList[i].age += dt;
      if (vfxList[i].age >= vfxList[i].dur) vfxList.splice(i, 1);
    }
    for (let i = lightningBolts.length - 1; i >= 0; i--) {
      lightningBolts[i].life -= dt;
      if (lightningBolts[i].life <= 0) lightningBolts.splice(i, 1);
    }
    for (let i = skillZones.length - 1; i >= 0; i--) {
      skillZones[i].life -= dt;
      if (skillZones[i].life <= 0) skillZones.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      if (f.vx) f.x += f.vx * dt;
      if (f.vy !== undefined) {
        f.y += f.vy * dt;
        f.vy += (f.gravity || 120) * dt;
      } else {
        f.y -= 28 * dt;
      }
      f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    autoSaveTimer += dt;
    if (autoSaveTimer >= 15) {
      autoSaveTimer = 0;
      if (player.hp > 0 && !tamMaBoss && !trialState.active) saveCurrentRun(true);
    }

    const isMobileView = (window.TouchControls && window.TouchControls.isActive()) || window.innerWidth <= 900;
    const maxLook = isMobileView ? 22 : 36;
    const lookTargetX = Math.max(-maxLook, Math.min(maxLook, ((player.vx || 0) / 240) * maxLook));
    const lookTargetY = Math.max(-maxLook * 0.75, Math.min(maxLook * 0.75, ((player.vy || 0) / 240) * maxLook * 0.75));
    const lookAlpha = 1 - Math.exp(-5.5 * dt);
    camera.lookX = (camera.lookX || 0) + (lookTargetX - (camera.lookX || 0)) * lookAlpha;
    camera.lookY = (camera.lookY || 0) + (lookTargetY - (camera.lookY || 0)) * lookAlpha;

    const tx = Math.max(0, Math.min(world.width - canvas.width, player.x + camera.lookX - canvas.width / 2));
    const ty = Math.max(0, Math.min(world.height - canvas.height, player.y + camera.lookY - canvas.height / 2));
    const camAlpha = 1 - Math.exp(-8.5 * dt);
    camera.x += (tx - camera.x) * camAlpha;
    camera.y += (ty - camera.y) * camAlpha;
    if (camera.shakeTimer > 0) {
      camera.shakeTimer = Math.max(0, camera.shakeTimer - dt * 1000);
      camera.shakePhase += dt * 58;
      if (camera.shakeTimer <= 0) camera.shakeMag = 0;
    }

    updateHUD();
  }

  function handleEnemyDeath(enemy, res) {
    metaStats.totalKills = (metaStats.totalKills || 0) + 1;
    if (res?.isAlpha) metaStats.alphaKills = (metaStats.alphaKills || 0) + 1;

    if (enemy.type === "tam_ma") {
      metaStats.tamMaKills = (metaStats.tamMaKills || 0) + 1;
      if (!sandboxMode) window.SaveSystem.saveMeta({ stats: metaStats });
      const wasAscension = !!enemy.isAscensionBoss;
      const wasTrialBoss = !!enemy.isTrialBoss;
      tamMaBoss = null;
      tamMaArena = null;
      tribulationRings = [];
      enemyProjectiles = [];
      if (window.EquipmentSystem) {
        const bossSet = player.weaponSlots[0] || "thunder";
        const bossGear = window.EquipmentSystem.generateGear({
          setId: window.EquipmentSystem.SETS[bossSet] ? bossSet : "thunder",
          realmIndex: Math.min(4, player.realmIndex + (wasAscension ? 1 : 0)),
          minRarity: (wasAscension || wasTrialBoss) ? "heaven" : "earth",
          luckPct: (player.getGearStats().luckPct || 0) + 25,
          sourceTier: "boss"
        });
        const bRar = window.EquipmentSystem.RARITIES[bossGear.rarity];
        if (bRar.order >= 3 && window.Audio8Bit) window.Audio8Bit.play("heaven_drop");
        drops.push(new window.GroundDrop(enemy.x, enemy.y, {
          kind: "gear_drop",
          quality: "high",
          name: bossGear.name,
          gearItem: bossGear,
          color: bRar.dropColor
        }));
      }
      if (wasTrialBoss) {
        player.exp += 120;
        spawnParticles(enemy.x, enemy.y - 24, "#ffd647", 36);
        addFloatText(player.x, player.y - 90, "✦ TRẢM TÂM MA VẤN ĐẠO ĐÀI!", "#ffd647", 15);
        return;
      }
      if (wasAscension) {
        if (sandboxMode) {
          player.advanceRealm();
          if (window.Audio8Bit) window.Audio8Bit.play("ascension");
          spawnParticles(player.x, player.y - 24, "#ffd647", 40);
          addFloatText(player.x, player.y - 90, "🧪 Trảm Tâm Ma Bản Thể! (Phòng Thử Nghiệm: bỏ qua màn Phi Thăng)", "#0c7d74", 15);
          return;
        }
        openAscensionVictoryModal();
        return;
      }
      player.ngoDaoPoints = (player.ngoDaoPoints || 0) + 1;
      player.advanceRealm();
      if (window.Audio8Bit) window.Audio8Bit.play("breakthrough");
      spawnElementVfx(player.x, player.y - 24, 0);
      spawnParticles(player.x, player.y - 24, "#ffd647", 36);
      saveCurrentRun(true);
      addFloatText(player.x, player.y - 90, `✦ ĐỘT PHÁ ${player.getRealm().name}! (+20 Năm Thọ & +1 ☯ Ngộ Đạo)`, "#0c7d74", 16);
      return;
    }

    if (!sandboxMode) window.SaveSystem.saveMeta({ stats: metaStats });
    player.exp += res.expReward;
    codex.monsters[enemy.type] = (codex.monsters[enemy.type] || 0) + 1;
    if (player.getGearStats().specials?.wood_6 && player.hp > 0) {
      const healAmt = Math.max(2, Math.round(player.maxHp * 0.04));
      player.hp = Math.min(player.maxHp, player.hp + healAmt);
    }

    // Sinh thái Nhóm 2.1: Khi yêu thú ngã xuống gần Linh Sâm -> Linh Sâm hút máu hóa Huyết Sâm Vương!
    if (enemy.type !== "spirit_ginseng") {
      for (const other of enemies) {
        if (other.state !== "DEAD" && other.type === "spirit_ginseng" && !other.mutated) {
          if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 210) {
            if (other.mutateIntoBloodGinseng()) {
              spawnParticles(other.x, other.y - 16, "#e6192e", 22);
              addFloatText(other.x, other.y - 56, "🩸 HÚT HUYẾT KHÍ → HUYẾT SÂM VƯƠNG!", "#ff4d6d", 13);
            }
          }
        }
      }
    }

    const eb = world ? world.getBiomeAt(enemy.x, enemy.y) : null;
    const bId = (eb && eb.id !== "trial") ? eb.id : (["wood", "ice", "fire", "thunder"][Math.floor(Math.random() * 4)]);
    notifyCommissionEvent("monster_kill", {
      type: enemy.type,
      isAlpha: !!res.isAlpha,
      biomeId: bId
    });
    const qColor = res.loot.quality === "high" ? "#ffd647" : (res.loot.quality === "damaged" ? "#9e3b33" : "#3ce8c8");

    drops.push(new window.GroundDrop(enemy.x, enemy.y, {
      kind: "monster_loot",
      quality: res.loot.quality,
      name: res.loot.item,
      biomeId: bId,
      bonusLife: (res.mutated && res.loot.quality === "high") ? 2 : 0,
      color: qColor
    }));

    // Rơi Trang Bị Bảo Giáp từ Yêu Thú / Thủ Lĩnh Alpha / Huyết Sâm Vương
    if (window.EquipmentSystem) {
      const gsLoot = player.getGearStats();
      const luckMult = 1 + (gsLoot.luckPct || 0) * 0.01;
      const isBossLike = !!(res.isAlpha || res.mutated);
      const dropChance = isBossLike ? 1.0 : ((res.loot.quality === "high" ? 0.36 : 0.16) * luckMult);
      if (Math.random() < dropChance) {
        const biomeSet = window.EquipmentSystem.SETS[bId] ? bId : "wanderer";
        const pickedSet = (!isBossLike && Math.random() < 0.25) ? "wanderer" : biomeSet;
        const gItem = window.EquipmentSystem.generateGear({
          setId: pickedSet,
          realmIndex: player.realmIndex,
          minRarity: isBossLike ? "spirit" : "common",
          luckPct: gsLoot.luckPct || 0,
          sourceTier: isBossLike ? "alpha" : (res.loot.quality === "high" ? "high" : "normal")
        });
        const gRar = window.EquipmentSystem.RARITIES[gItem.rarity];
        if (gRar.order >= 3 && window.Audio8Bit) window.Audio8Bit.play("heaven_drop");
        drops.push(new window.GroundDrop(enemy.x + (Math.random() * 20 - 10), enemy.y - 8, {
          kind: "gear_drop",
          quality: gRar.order >= 2 ? "high" : "normal",
          name: gItem.name,
          gearItem: gItem,
          color: gRar.dropColor
        }));
      }
    }

    if (res.isAlpha) {
      drops.push(new window.GroundDrop(enemy.x + 12, enemy.y - 6, {
        kind: "monster_loot",
        quality: "high",
        name: eb?.shortMatName || "Tinh Hoa Thủ Lĩnh",
        biomeId: bId,
        color: "#ffd647"
      }));
      drops.push(new window.GroundDrop(enemy.x - 12, enemy.y + 6, {
        kind: "alpha_blood",
        quality: "high",
        name: "Tinh Huyết Linh Thú",
        hp: 30,
        qi: 25,
        exp: 25,
        color: "#ff4d6d"
      }));
    }
  }

  function drawSkillZones(ctx) {
    for (const z of skillZones) {
      const pct = Math.max(0, z.life / z.maxLife);
      ctx.save();
      ctx.translate(Math.round(z.x), Math.round(z.y));
      ctx.globalAlpha = Math.min(0.88, pct * 1.15);

      if (z.type === "wood") {
        ctx.fillStyle = "rgba(42, 138, 56, 0.24)";
        ctx.strokeStyle = "#1f7a2e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, z.r, z.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#52eb6a";
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + elapsed * 1.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * z.r * 0.9, Math.sin(a) * z.r * 0.6);
          ctx.stroke();
        }
      } else if (z.type === "ice") {
        ctx.fillStyle = "rgba(77, 227, 255, 0.26)";
        ctx.strokeStyle = "#e0fbff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const px = Math.cos(a) * z.r;
          const py = Math.sin(a) * z.r * 0.72;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(Math.cos(a) * z.r * 0.55 - 4, Math.sin(a) * z.r * 0.4 - 10, 8, 14);
        }
      } else if (z.type === "fire") {
        ctx.fillStyle = "rgba(235, 64, 20, 0.30)";
        ctx.strokeStyle = "#ff8c24";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, z.r, z.r * 0.70, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 214, 71, 0.45)";
        ctx.beginPath();
        ctx.ellipse(0, 0, z.r * 0.48, z.r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (z.type === "thunder") {
        ctx.fillStyle = "rgba(176, 84, 255, 0.28)";
        ctx.strokeStyle = "#f2ccff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, z.r, z.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const expand = 1 - pct * 0.45;
        ctx.strokeStyle = "#ffd647";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, z.r * expand, z.r * 0.7 * expand, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const tr of tribulationRings) {
      const p = 1 - Math.max(0, tr.timer / tr.maxTimer);
      ctx.save();
      ctx.fillStyle = "rgba(194, 107, 255, 0.22)";
      ctx.strokeStyle = "#d96bff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffd647";
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function render() {
    if (!world || !player) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let sx = 0, sy = 0;
    if (camera.shakeTimer > 0 && gameState === "PLAYING") {
      const decay = camera.shakeTimer / camera.shakeMax;
      const wave = Math.cos(camera.shakePhase) * camera.shakeMag * decay;
      if (camera.shakeDx !== 0 || camera.shakeDy !== 0) {
        sx = camera.shakeDx * wave + (Math.random() - 0.5) * camera.shakeMag * 0.35 * decay;
        sy = camera.shakeDy * wave + (Math.random() - 0.5) * camera.shakeMag * 0.35 * decay;
      } else {
        sx = (Math.random() - 0.5) * camera.shakeMag * 2 * decay;
        sy = (Math.random() - 0.5) * camera.shakeMag * 2 * decay;
      }
    }

    ctx.save();
    ctx.translate(-Math.round(camera.x) + Math.round(sx), -Math.round(camera.y) + Math.round(sy));

    world.drawGround(ctx, elapsed, debugMode, player, forge, inventory);
    arrays.draw(ctx, elapsed, player);
    drawSkillZones(ctx);

    if (tamMaArena && tamMaBoss && tamMaBoss.state !== "DEAD") {
      ctx.save();
      ctx.fillStyle = tamMaBoss.isAscensionBoss ? "rgba(120, 18, 42, 0.14)" : "rgba(95, 12, 18, 0.10)";
      ctx.strokeStyle = tamMaBoss.phase2 ? "#ffd647" : "rgba(205, 24, 30, 0.75)";
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 6]);
      ctx.beginPath();
      ctx.arc(tamMaArena.x, tamMaArena.y, tamMaArena.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const forceMed = !!(meridian && meridian.active);
    const list = [];
    for (const o of world.objects) if (o.alive) list.push({ y: o.y, draw: () => o.draw(ctx, elapsed, player, debugMode) });
    for (const d of drops) if (!d.collected) list.push({ y: d.y, draw: () => d.draw(ctx, elapsed) });
    for (const t of world.getTombsInCurrentMap()) list.push({ y: t.y, draw: () => world.drawTomb(ctx, t, elapsed, debugMode) });
    if (world.currentMapId === "village" && village) {
      for (const npc of village.npcs) {
        list.push({ y: npc.y, draw: () => village.drawNpcEntity(ctx, npc, player, elapsed, codex, codexClaimed) });
      }
    }
    if (forge.active) list.push({ y: forge.y, draw: () => forge.draw(ctx, player, elapsed) });
    for (const e of enemies) if (e.state !== "DEAD") list.push({ y: e.y, draw: () => e.draw(ctx, debugMode, player) });
    list.push({ y: player.y, draw: () => player.draw(ctx, debugMode, forceMed) });

    list.sort((a, b) => a.y - b.y);
    for (const item of list) item.draw();

    // Vẽ Kiếm Khí người chơi
    for (const pr of projectiles) {
      const ang = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(Math.round(pr.x), Math.round(pr.y));
      ctx.rotate(ang);
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-16, -6, 34, 12);
      ctx.fillStyle = pr.color;
      ctx.fillRect(-14, -4, 30, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-8, -2, 22, 4);
      ctx.restore();
    }

    // Vẽ Đạn Yêu Thú & Hắc Ám Kiếm Linh Tâm Ma (F11, F13)
    for (const ep of enemyProjectiles) {
      const ang = Math.atan2(ep.vy, ep.vx);
      ctx.save();
      ctx.translate(Math.round(ep.x), Math.round(ep.y));
      ctx.rotate(ang);
      if (ep.kind === "dark_sword") {
        ctx.fillStyle = "#14100d";
        ctx.fillRect(-15, -5, 30, 10);
        ctx.fillStyle = ep.color || "#ff1e3c";
        ctx.fillRect(-13, -3, 26, 6);
        ctx.fillStyle = "#ffd647";
        ctx.fillRect(-15, -6, 4, 12);
      } else {
        const rad = ep.r || 8;
        ctx.fillStyle = "#14100d";
        ctx.beginPath();
        ctx.arc(0, 0, rad + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ep.color || "#ff5c1c";
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd647";
        ctx.beginPath();
        ctx.arc(2, 0, rad * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Vẽ Đại Chiêu [V] Vạn Kiếm Quy Tông từ trời giáng xuống
    for (const fs of fallingSwords) {
      if (fs.delay > 0) continue;
      const b = window.GAME_CONFIG.biomes.find(x => x.id === fs.elem);
      const swImg = b ? window.Assets.get(b.swordSprite) : null;
      ctx.save();
      ctx.fillStyle = "rgba(255, 214, 71, 0.32)";
      ctx.beginPath();
      ctx.ellipse(fs.x, fs.y, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(Math.round(fs.x), Math.round(fs.y - fs.height));
      if (swImg) {
        ctx.rotate(Math.PI * 0.75);
        ctx.drawImage(swImg, -26, -26, 52, 52);
      } else {
        ctx.fillStyle = "#ffd647";
        ctx.fillRect(-4, -24, 8, 48);
      }
      ctx.restore();
    }

    const vfxImg = window.Assets.get("vfx_elements_anim");
    if (vfxImg) {
      for (const v of vfxList) {
        const t = v.age / v.dur;
        const sz = Math.round(44 + t * 38);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t * 0.88);
        ctx.drawImage(vfxImg, v.frame * 96, 0, 96, 96, Math.round(v.x - sz / 2), Math.round(v.y - sz / 2), sz, sz);
        ctx.restore();
      }
    }

    for (const b of lightningBolts) {
      ctx.save();
      ctx.strokeStyle = "#e8b8ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo((b.x1 + b.x2) * 0.5 + (Math.random() - 0.5) * 18, (b.y1 + b.y2) * 0.5 + (Math.random() - 0.5) * 18);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.save();
      if (p.maxLife) ctx.globalAlpha = Math.max(0.15, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      ctx.restore();
    }

    // Số sát thương nảy vòng cung viền mực đen sắc nét (F16)
    for (const f of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.15));
      ctx.font = `bold ${f.size}px monospace`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#14100d";
      ctx.lineWidth = f.outlined ? 3.5 : 2.5;
      ctx.strokeText(f.text, Math.round(f.x), Math.round(f.y));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
      ctx.restore();
    }

    ctx.restore();

    // Hiệu ứng thời tiết toàn màn hình cho cả 4 hệ Dị Tượng (F15)
    const wt = world.weather.activeType;
    if (wt) {
      ctx.save();
      if (wt === "spirit_rain" || wt === "rain") {
        ctx.fillStyle = "rgba(110, 240, 175, 0.38)";
        for (let i = 0; i < 30; i++) {
          const rx = ((i * 97 + elapsed * 180) % canvas.width);
          const ry = ((i * 61 + elapsed * 360) % canvas.height);
          ctx.fillRect(rx, ry, 2, 10);
        }
      } else if (wt === "blizzard") {
        ctx.fillStyle = "rgba(225, 248, 255, 0.62)";
        for (let i = 0; i < 30; i++) {
          const rx = ((i * 89 + elapsed * 105) % canvas.width);
          const ry = ((i * 67 + elapsed * 145) % canvas.height);
          ctx.fillRect(rx, ry, 4, 4);
        }
      } else if (wt === "magma_surge") {
        ctx.fillStyle = "rgba(255, 118, 36, 0.45)";
        for (let i = 0; i < 24; i++) {
          const rx = ((i * 103 + Math.sin(elapsed * 2 + i) * 18) % canvas.width + canvas.width) % canvas.width;
          const ry = canvas.height - ((i * 73 + elapsed * 110) % canvas.height);
          ctx.fillRect(rx, ry, 3, 5);
        }
      } else if (wt === "thunder_storm") {
        ctx.fillStyle = "rgba(216, 150, 255, 0.42)";
        for (let i = 0; i < 22; i++) {
          const rx = ((i * 113 + elapsed * 210) % canvas.width);
          const ry = ((i * 59 + elapsed * 420) % canvas.height);
          ctx.fillRect(rx, ry, 2, 12);
        }
      }
      ctx.restore();
    }
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // ===================== 🧪 PHÒNG THỬ NGHIỆM (SANDBOX) =====================
  function leaveSandboxState() {
    if (!sandboxMode && !window.SaveSystem.isSandboxLocked()) return;
    sandboxMode = false;
    window.SaveSystem.setSandboxLock(false);
    if (player) { player.godMode = false; player.freezeLifespan = false; }
    debugMode = false;
    window.SandboxUI?.onExit();
  }

  function sandboxSpotInFront(dist = 110, radius = 28) {
    const v = player.getDirectionVector(player.aimDir || player.facingDir || "DOWN");
    let x = Math.max(90, Math.min(world.width - 90, player.x + v.dx * dist));
    let y = Math.max(110, Math.min(world.height - 90, player.y + v.dy * dist));
    if (!world.isPositionClear(x, y, radius, false)) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const cx = Math.max(90, Math.min(world.width - 90, player.x + Math.cos(a) * dist));
        const cy = Math.max(110, Math.min(world.height - 90, player.y + Math.sin(a) * dist));
        if (world.isPositionClear(cx, cy, radius, false)) { x = cx; y = cy; break; }
      }
    }
    return { x, y };
  }

  function applySandboxPlayerFlags() {
    if (!player) return;
    player.godMode = !!sandboxOpts.god;
    player.freezeLifespan = !!sandboxOpts.freeze;
    player.weaponOriginRealm = sandboxOpts.overRealm ? Math.min(4, player.realmIndex + 1) : 0;
    if (sandboxOpts.overRealm && player.realmIndex >= 4) player.weaponOriginRealm = 4;
  }

  function enterSandbox() {
    if (window.Audio8Bit) {
      window.Audio8Bit.unlock();
      window.Audio8Bit.play("portal");
      window.Audio8Bit.startBgm();
    }
    if (!sandboxMode && player && (gameState === "PLAYING" || gameState === "PAUSED") && player.hp > 0 && !tamMaBoss && !trialState.active) {
      saveCurrentRun(true);
      sandboxReturnSlot = window.SaveSystem.hasSave() ? window.SaveSystem.getActiveSlot() : null;
    } else if (!sandboxMode) {
      sandboxReturnSlot = null;
    }
    closeAllFloatingModals();
    if (meridian && meridian.active) meridian.cancel();

    sandboxMode = true;
    trialState.active = false;
    window.SaveSystem.setSandboxLock(true);
    sandboxOpts = { god: false, infQiCd: false, freeze: true, alpha: false, dummy: false, overRealm: false };
    resetDpsMeter();

    const meta = window.SaveSystem.loadMeta();
    codex = { monsters: {}, resonances: {}, gearSets: {} };
    codexClaimed = {};
    totalCommissions = 0;
    mapEnemiesCache = {};
    world = new window.World("sandbox");
    const sCfg = window.GAME_CONFIG.maps.sandbox;
    player = new window.Player(sCfg.spawnX, sCfg.spawnY, {
      ...meta,
      gender: selectedStartGender || "male",
      appearance: { faceStyle: selectedStartFace, hairStyle: selectedStartHair }
    });
    player.gender = selectedStartGender === "female" ? "female" : "male";
    player.lifeNumber = 1;
    player.elixirs = { han: 5, luu: 5, pha: 5, tho: 3, linh_lo: 3 };
    village = new window.VillageSystem();
    village.initForRun(player, meta, null);
    arrays = new window.ArraySystem();
    forge = new window.ForgeSystem();
    chestItems = window.SaveSystem.loadChest();
    inventory = {
      highMats: 20, normMats: 20, dmgMats: 10, herbs: 20, ores: 20, refineDust: 120,
      biomeMats: { wood: 20, ice: 20, fire: 20, thunder: 20 }
    };
    resetTransientEffects();
    mapTransition = null;
    portalCooldown = 1.0;
    if (dom.mapFadeOverlay) dom.mapFadeOverlay.style.opacity = "0";
    if (dom.bossHud) dom.bossHud.classList.add("hidden");
    applySandboxPlayerFlags();
    selectStance("slash");
    snapCameraToPlayer();

    document.getElementById("start-overlay").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("ascension-modal").classList.add("hidden");
    if (dom.reincModal) dom.reincModal.classList.add("hidden");
    if (window.TouchControls) window.TouchControls.resetTouches();
    keys = {};
    gameState = "PLAYING";
    syncTouchUI();
    updateHUD();
    window.SandboxUI?.onEnter(sandboxReturnSlot);
    addFloatText(player.x, player.y - 76, "🧪 Bí Cảnh Thử Nghiệm — Mở Bảng Thử Nghiệm [F2] để triệu hồi & chỉnh cơ chế!", "#8a5a08", 14);
    showToast("🧪 Đã vào Phòng Thử Nghiệm — 3 Khe Lưu thật không bị ghi đè.");
    return true;
  }

  function exitSandbox(returnToRun = true) {
    if (!sandboxMode) return false;
    const backSlot = sandboxReturnSlot;
    leaveSandboxState();
    if (window.TouchControls) window.TouchControls.resetTouches();
    document.getElementById("pause-modal").classList.add("hidden");
    if (returnToRun && backSlot && window.SaveSystem.hasSave(backSlot)) {
      window.SaveSystem.setActiveSlot(backSlot);
      continueSavedGame();
      return true;
    }
    initFreshRun();
    gameState = "START";
    refreshStartScreen();
    document.getElementById("start-overlay").classList.remove("hidden");
    syncTouchUI();
    return true;
  }

  function sandboxSpawnEnemy(kind) {
    if (kind === "tam_ma" || kind === "tam_ma_asc") {
      if (tamMaBoss && tamMaBoss.state !== "DEAD") return { ok: false, msg: "Đang có Tâm Ma trong kết giới — hãy trảm hoặc 🧹 Dọn Sạch trước!" };
      spawnTamMa(kind === "tam_ma_asc");
      return { ok: true, msg: kind === "tam_ma_asc" ? "⚡ Triệu hồi Tâm Ma Bản Thể Độ Kiếp 2.0 (2 Pha)!" : "👹 Triệu hồi Tâm Ma Đột Phá 2.0!" };
    }
    const baseType = (kind === "ginseng_bound" || kind === "blood_ginseng") ? "spirit_ginseng" : kind;
    if (!window.GAME_CONFIG.monsters[baseType] || baseType === "tam_ma") return { ok: false, msg: "Loài yêu thú không tồn tại!" };
    const spot = sandboxSpotInFront(150, 26);
    const tier = window.GAME_CONFIG.maps[world.sandboxForgeElem]?.tierMult || 1.0;
    const e = new window.Enemy(baseType, spot.x, spot.y, tier, sandboxOpts.alpha && baseType !== "spirit_ginseng");
    if (kind === "blood_ginseng") e.mutateIntoBloodGinseng();
    if (kind === "ginseng_bound") {
      e.rootTimer = 600;
      e.primed = true;
    }
    e.isDummy = !!sandboxOpts.dummy;
    if (!e.isDummy && e.config.behavior === "CHASE") e.state = "CHASE";
    enemies.push(e);
    spawnParticles(e.x, e.y - 18, e.isAlpha ? "#ffd647" : "#c93112", 16);
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    const affixTxt = e.alphaAffixes?.length ? ` [${e.getAlphaAffixSummary()}]` : "";
    const tags = [e.isAlpha ? `👑 Alpha${affixTxt}` : "", e.isDummy ? "🪵 Cọc Thử" : "", kind === "ginseng_bound" ? "🌿 Đã Trói — bấm [G] Nhổ Sống" : ""].filter(Boolean).join(" · ");
    return { ok: true, msg: `Triệu hồi ${e.getDisplayName()}${tags ? ` (${tags})` : ""}` };
  }

  function sandboxAction(action, arg = null) {
    if (!sandboxMode || !player || !world) return { ok: false, msg: "Chỉ dùng được trong Phòng Thử Nghiệm!" };
    let res = { ok: true, msg: "" };
    const elemNames = { wood: "Mộc", ice: "Băng", fire: "Hỏa", thunder: "Lôi" };
    switch (action) {
      case "dps_reset":
        resetDpsMeter();
        res.msg = "↺ Đã đặt lại đồng hồ đo DPS";
        break;
      case "realm": {
        const r = Math.max(0, Math.min(window.GAME_CONFIG.realms.length - 1, Number(arg) || 0));
        player.realmIndex = r;
        player.exp = 0;
        player.syncDerivedStats();
        player.hp = player.maxHp;
        player.qi = player.maxQi;
        const maxS = player.getMaxWeaponSlots();
        if (player.weaponSlots.length > maxS) player.weaponSlots = player.weaponSlots.slice(0, maxS);
        player.selectReforgeSlot(player.selectedReforgeSlot || 0);
        if (arrays.flags.length) arrays.rebuildArrays(player.getRealm().maxArrayFlags);
        applySandboxPlayerFlags();
        res.msg = `Cảnh giới → ${player.getRealm().name} (${maxS} Ô Pháp Bảo • ${player.getRealm().maxArrayFlags} Trận Kỳ)`;
        break;
      }
      case "age": {
        const pct = { young: 0.9, middle: 0.4, elder: 0.12 }[arg] || 0.9;
        player.lifespan = Math.max(1, player.maxLifespan * pct);
        player.syncDerivedStats();
        res.msg = `Độ tuổi → ${player.getAgeLabel()} (${player.getAgePassiveText()})`;
        break;
      }
      case "gender":
        player.gender = player.gender === "female" ? "male" : "female";
        res.msg = `Đổi thân xác → ${player.getGenderLabel()}`;
        break;
      case "god":
        sandboxOpts.god = !sandboxOpts.god;
        applySandboxPlayerFlags();
        res.msg = sandboxOpts.god ? "🛡 Bất Tử HP: BẬT" : "🛡 Bất Tử HP: TẮT";
        break;
      case "inf_qicd":
        sandboxOpts.infQiCd = !sandboxOpts.infQiCd;
        if (sandboxOpts.infQiCd) {
          player.qi = player.maxQi;
          player.skillCooldown = 0;
          player.ultimateCooldown = 0;
        }
        res.msg = sandboxOpts.infQiCd ? "⚡ 0s Hồi Chiêu & Vô Hạn Khí: BẬT" : "⚡ 0s Hồi Chiêu & Vô Hạn Khí: TẮT";
        break;
      case "talent_cycle": {
        const k = String(arg || "kiemDao");
        if (!player.daoTalents) player.daoTalents = { kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0 };
        const maxLv = window.GAME_CONFIG.daoTalents[k]?.maxLv || 5;
        player.daoTalents[k] = ((player.daoTalents[k] || 0) + 1) % (maxLv + 1);
        player.syncDerivedStats();
        res.msg = `☯ Đạo Quả ${window.GAME_CONFIG.daoTalents[k]?.name || k}: ${player.daoTalents[k]}/${maxLv}`;
        break;
      }
      case "talent_max": {
        player.daoTalents = { kiemDao: 5, linhMach: 5, truongSinh: 5, danKhi: 5 };
        player.syncDerivedStats();
        player.hp = player.maxHp;
        player.qi = player.maxQi;
        res.msg = "✦ Đã kích hoạt Full 5/5 cho cả 4 Nhánh Thiên Phú Đạo Quả!";
        break;
      }
      case "open_hoathan": {
        sandboxAction("realm", 4);
        player.exp = 1000;
        window.SandboxUI?.close();
        openHoaThanModal();
        res.msg = "";
        break;
      }
      case "freeze":
        sandboxOpts.freeze = !sandboxOpts.freeze;
        applySandboxPlayerFlags();
        res.msg = sandboxOpts.freeze ? "⏸ Đóng băng Thọ Nguyên: BẬT" : "⏸ Đóng băng Thọ Nguyên: TẮT";
        break;
      case "hitbox":
        debugMode = !debugMode;
        res.msg = debugMode ? "🎯 Hiện Hitbox [H]: BẬT" : "🎯 Hiện Hitbox: TẮT";
        break;
      case "heal":
        player.hp = player.maxHp;
        player.qi = player.maxQi;
        player.skillCooldown = 0;
        player.ultimateCooldown = 0;
        res.msg = "💚 Hồi đầy HP, Linh Lực & làm mới Hồi Chiêu";
        break;
      case "exp_full":
        player.exp = player.getRealm().expNeed;
        res.msg = "📈 Tu Vi đầy — có thể Đột Phá [B]";
        break;
      case "meridian":
        if (player.realmIndex > 3) {
          window.SandboxUI?.close();
          openHoaThanModal();
          res.msg = "";
          break;
        }
        if (tamMaBoss) { res = { ok: false, msg: "Đang đấu Tâm Ma — dọn sạch trước!" }; break; }
        player.exp = Math.max(player.exp, player.getRealm().expNeed);
        window.SandboxUI?.close();
        openMeridianBreakthrough();
        res.msg = player.realmIndex === 3 ? "⚡ Mở Kinh Mạch Độ Kiếp" : "⚡ Mở mini-game Đả Thông Kinh Mạch [B]";
        break;
      case "npc":
        window.SandboxUI?.close();
        openNpcModal(arg || "nghi_su");
        res.msg = "🏛 Mở Tứ Đường";
        break;
      case "slot": {
        const [idxStr, elem] = String(arg).split(":");
        const idx = Math.max(0, Math.min(2, Number(idxStr) || 0));
        if (elem === "none") {
          player.weaponSlots = player.weaponSlots.slice(0, idx);
          res.msg = `Xóa Ô ${idx + 1}${idx < 2 ? " (và các ô sau)" : ""}`;
        } else {
          const needRealm = idx >= 2 ? 3 : (idx >= 1 ? 2 : 0);
          if (player.realmIndex < needRealm) sandboxAction("realm", needRealm);
          while (player.weaponSlots.length < idx) player.weaponSlots.push(elem);
          player.weaponSlots[idx] = elem;
          res.msg = `Ô ${idx + 1} → ${elemNames[elem] || elem}`;
        }
        applySandboxPlayerFlags();
        const r2 = player.getResonance();
        if (r2) res.msg += ` • Cộng Hưởng: ${r2.name}`;
        if (player.hasAwakenedSpiritSword()) res.msg += " • ✦ Kiếm Linh Ô 3 Thức Tỉnh";
        break;
      }
      case "preset": {
        const elems = String(arg).split("+");
        sandboxAction("realm", elems.length >= 3 ? 3 : 2);
        player.weaponSlots = [...elems];
        applySandboxPlayerFlags();
        const r3 = player.getResonance();
        res.msg = `Pháp Bảo: ${elems.map(e => elemNames[e]).join(" + ")}${r3 ? ` → ${r3.name}` : ""}${player.hasAwakenedSpiritSword() ? " • Kiếm Linh + [V] Vạn Kiếm sẵn sàng" : ""}`;
        break;
      }
      case "refine":
        player.weaponRefineLv = Math.max(0, Math.min(5, Number(arg) || 0));
        res.msg = `Tôi Kiếm → +${player.weaponRefineLv} (+${player.weaponRefineLv * 7}% ST)`;
        break;
      case "over_realm":
        sandboxOpts.overRealm = !sandboxOpts.overRealm;
        applySandboxPlayerFlags();
        res.msg = sandboxOpts.overRealm ? "🔒 Pháp Bảo Vượt Cảnh: BẬT" : "🔓 Pháp Bảo Vượt Cảnh: TẮT";
        break;
      case "scrolls": {
        const lv = Math.max(0, Math.min(3, Number(arg) || 0));
        if (lv === 0) {
          player.scrolls = [];
          player.scrollLevels = { thanHanh: 0, thienCong: 0, tuLinh: 0 };
        } else {
          for (const id of Object.keys(window.GAME_CONFIG.scrollTypes)) {
            player.scrollLevels[id] = lv;
            if (!player.scrolls.includes(id)) player.scrolls.push(id);
          }
        }
        player.syncDerivedStats();
        res.msg = lv === 0 ? "📜 Xóa toàn bộ Công Pháp" : `📜 3 Công Pháp → Bậc ${lv}`;
        break;
      }
      case "forge_elem":
        world.sandboxForgeElem = window.GAME_CONFIG.maps[arg] ? arg : "fire";
        res.msg = `⚗ Lò Thử Nghiệm dùng hệ ${elemNames[world.sandboxForgeElem]}`;
        break;
      case "forge_go": {
        const c = world.getCurrentMap();
        player.x = c.heartX - 70;
        player.y = c.heartY + 10;
        player.clamp();
        snapCameraToPlayer();
        res.msg = "Đã tới Lò Thử Nghiệm — bấm [R] Dựng Lò, [T] Đổi Ô, [F] Áp Hỏa, [Bksp] Thu Lò";
        break;
      }
      case "forge_finish":
        if (!forge.active) { res = { ok: false, msg: "Lò chưa được dựng!" }; break; }
        forge.progress = forge.duration;
        res.msg = "⚗ Đẩy tiến độ Lò → 100%";
        break;
      case "resources":
        inventory.highMats += 99; inventory.normMats += 99; inventory.dmgMats += 99;
        inventory.herbs += 99; inventory.ores += 99; inventory.refineDust = (inventory.refineDust || 0) + 250;
        for (const k of Object.keys(inventory.biomeMats)) inventory.biomeMats[k] += 99;
        for (const k of Object.keys(player.elixirs)) player.elixirs[k] = (player.elixirs[k] || 0) + 9;
        player.elixirs.linh_lo = 3;
        player.ngoDaoPoints = (player.ngoDaoPoints || 0) + 10;
        res.msg = "🎁 +99 Nguyên Liệu, +250 ⚙ Tinh Thiết, +9 Đan Dược, +10 ☯ Ngộ Đạo";
        break;
      case "open_hub": {
        window.SandboxUI?.close();
        if (arg === "chest") {
          const c = world.getCurrentMap();
          if (c.chestX && c.chestY) {
            player.x = c.chestX;
            player.y = c.chestY + 42;
            player.clamp();
            snapCameraToPlayer();
          }
        }
        openStatusModal(arg || "char");
        res.msg = "";
        break;
      }
      case "gear_fullset": {
        const ES = window.EquipmentSystem;
        if (!ES) break;
        const [setId, rarId, enhStr] = String(arg || "thunder:heaven:10").split(":");
        const enhLv = Math.max(0, Math.min(10, Number(enhStr) || 0));
        for (const sl of ES.SLOT_ORDER) {
          const g = ES.generateGear({
            slot: sl,
            setId: ES.SETS[setId] ? setId : "thunder",
            rarity: ES.RARITIES[rarId] ? rarId : "heaven",
            realmIndex: player.realmIndex,
            enhanceLv: enhLv
          });
          player.equippedGear[sl] = g;
          recordGearInCodex(g);
        }
        player.syncDerivedStats();
        player.hp = player.maxHp;
        player.qi = player.maxQi;
        const sDef = ES.SETS[setId] || ES.SETS.thunder;
        res.msg = `🛡 Đã mặc trọn bộ 6 món ${sDef.name} (+${enhLv}) — Nhuộm Đạo Bào & Hào Quang Bộ 6!`;
        break;
      }
      case "gear_piece": {
        const ES = window.EquipmentSystem;
        if (!ES) break;
        const [sl, setId, rarId, enhStr] = String(arg || "helm:thunder:heaven:10").split(":");
        if (player.bagGear.length >= ES.MAX_BAG_SLOTS) {
          res = { ok: false, msg: "🎒 Hành Trang đã đầy (24/24) — hãy bấm 🧹 Dọn Túi Đồ trước!" };
          break;
        }
        const it = ES.generateGear({
          slot: sl,
          setId,
          rarity: rarId,
          realmIndex: player.realmIndex,
          enhanceLv: Number(enhStr) || 0
        });
        player.bagGear.push(it);
        recordGearInCodex(it);
        res.msg = `🎒 Đã tạo vào Hành Trang: ${it.name}${it.enhanceLv ? ` +${it.enhanceLv}` : ""}`;
        break;
      }
      case "gear_dust":
        inventory.refineDust = (inventory.refineDust || 0) + 300;
        res.msg = "⚙ +300 Tinh Thiết";
        break;
      case "gear_clear_bag":
        player.bagGear = [];
        player.insuredGearIds = [];
        res.msg = "🧹 Đã dọn trống 24 ô Hành Trang";
        break;
      case "weather": {
        const w = world.setSandboxWeather(arg);
        const wNames = {
          spirit_rain: "🌧 Mưa Rừng Linh Vũ",
          blizzard: "❄ Bão Tuyết Hàn Sương",
          magma_surge: "🔥 Địa Hỏa Phun Trào (-15% thời gian Lò)",
          thunder_storm: "⚡ Thiên Lôi Bão Tố (+20% ST Lôi)",
          clear: "☀ Trời quang đãng"
        };
        res.msg = wNames[w] || "☀ Trời quang đãng";
        break;
      }
      case "ky_ngo": {
        const spot = sandboxSpotInFront(95, 24);
        const isSpring = Math.random() < 0.5;
        world.kyNgo = {
          mapId: world.currentMapId,
          x: Math.round(spot.x),
          y: Math.round(spot.y),
          kind: isSpring ? "spirit_spring" : "treasure_vein",
          title: isSpring ? "✨ Tuyền Nhãn Linh Mạch" : "💎 Kỳ Ngộ Bảo Khoáng",
          timer: 45,
          maxTimer: 45
        };
        res.msg = "🌟 Đã triệu hồi Kỳ Ngộ Linh Mạch — lại gần bấm [G] thu hoạch!";
        break;
      }
      case "tp": {
        const spots = { objects: [370, 560], hazards: [1215, 580], recovery: [640, 700], forge: [1070, 690], arena: [800, 960], center: [800, 660] };
        const sp = spots[arg] || spots.center;
        player.x = sp[0]; player.y = sp[1];
        player.clamp();
        snapCameraToPlayer();
        res.msg = "Dịch chuyển tức thời";
        break;
      }
      case "obj": {
        const spot = sandboxSpotInFront(85, 26);
        const o = new window.WorldObject(arg, spot.x, spot.y, "sandbox");
        world.objects.push(o);
        spawnParticles(o.x, o.y - 16, "#ffd647", 10);
        res.msg = `Triệu hồi vật thể: ${arg}`;
        break;
      }
      case "obj_reset":
        world.resetSandboxObjects();
        res.msg = "🔄 Khôi phục Khu 8 Vật Thể";
        break;
      case "tomb": {
        const spot = sandboxSpotInFront(130, 30);
        const sampleGear = window.EquipmentSystem ? [
          window.EquipmentSystem.generateGear({ slot: "helm", setId: "fire", rarity: "heaven", realmIndex: 2, enhanceLv: 5 }),
          window.EquipmentSystem.generateGear({ slot: "armor", setId: "fire", rarity: "earth", realmIndex: 2, enhanceLv: 4 })
        ] : [];
        const ok = world.addPastLifeTomb(
          spot.x, spot.y, ["fire", "thunder"], 2, "Kim Đan", 99, 300, arg || "fire", "sandbox",
          { weaponRefineLv: 3, extremeForgeStacks: 2, scrollLevels: { thanHanh: 2, thienCong: 1, tuLinh: 3 }, equippedGear: sampleGear }
        );
        res = ok ? { ok: true, msg: "⚰ Cổ Mộ mẫu (Kiếm +3, Cực Hỏa x2, Công Pháp & 2 Bảo Giáp) — chém vỡ Hộ Ấn rồi [G]!" } : { ok: false, msg: "Không đặt được Cổ Mộ ở đây" };
        break;
      }
      case "drop": {
        const spot = sandboxSpotInFront(60, 10);
        const bId = world.sandboxForgeElem;
        const data = {
          high:    { kind: "monster_loot", quality: "high", name: "★ Linh Tài Thượng Phẩm (thử)", biomeId: bId, color: "#ffd647" },
          normal:  { kind: "monster_loot", quality: "normal", name: "• Linh Tài Trung Phẩm (thử)", biomeId: bId, color: "#3ce8c8" },
          damaged: { kind: "monster_loot", quality: "damaged", name: "✖ Linh Tài Hỏng (thử)", biomeId: bId, color: "#9e3b33" },
          alpha:   { kind: "alpha_blood", quality: "high", name: "Tinh Huyết Linh Thú", hp: 30, qi: 25, exp: 25, color: "#ff4d6d" },
          crate:   { kind: "crate", name: "Bình Đan Dược Cổ", color: "#ffd647", hp: 35, qi: 25, exp: 12, randomElixir: true },
          gear:    window.EquipmentSystem ? (() => {
            const gi = window.EquipmentSystem.generateGear({ setId: bId, rarity: "heaven", realmIndex: player.realmIndex, enhanceLv: 5 });
            if (window.Audio8Bit) window.Audio8Bit.play("heaven_drop");
            return { kind: "gear_drop", quality: "high", name: gi.name, gearItem: gi, color: "#ffd647" };
          })() : null
        }[arg] || null;
        if (!data) { res = { ok: false, msg: "Loại chiến lợi phẩm không hợp lệ" }; break; }
        drops.push(new window.GroundDrop(spot.x, spot.y, data));
        res.msg = `Rơi: ${data.name}`;
        break;
      }
      case "spawn":
        res = sandboxSpawnEnemy(arg);
        break;
      case "alpha":
        sandboxOpts.alpha = !sandboxOpts.alpha;
        res.msg = sandboxOpts.alpha ? "👑 Triệu hồi dạng Thủ Lĩnh Alpha (Từ Tố): BẬT" : "👑 Alpha: TẮT";
        break;
      case "dummy":
        sandboxOpts.dummy = !sandboxOpts.dummy;
        for (const e of enemies) if (e.type !== "tam_ma" && e.state !== "DEAD") e.isDummy = sandboxOpts.dummy;
        res.msg = sandboxOpts.dummy ? "🪵 Cọc Thử: BẬT" : "🪵 Cọc Thử: TẮT";
        break;
      case "clear":
        enemies = [];
        drops = [];
        projectiles = [];
        enemyProjectiles = [];
        skillZones = [];
        fallingSwords = [];
        tribulationRings = [];
        lightningBolts = [];
        tamMaBoss = null;
        tamMaArena = null;
        if (dom.bossHud) dom.bossHud.classList.add("hidden");
        if (forge.active) { forge.active = false; forge.hazardRings = []; }
        res.msg = "🧹 Đã dọn sạch Yêu Thú, Boss, Chiêu Thức, Vật Rơi & tắt Lò";
        break;
      case "reset_room":
        enterSandbox();
        res.msg = "♻ Làm mới toàn bộ Phòng Thử Nghiệm";
        break;
      case "exit":
        exitSandbox(arg !== "title");
        return { ok: true, msg: "" };
      default:
        res = { ok: false, msg: `Lệnh không hợp lệ: ${action}` };
    }
    if (res.msg) {
      addFloatText(player.x, player.y - 84, res.msg, res.ok ? "#7a4c06" : "#b5281e", 12);
      showToast(res.msg);
    }
    updateHUD();
    return res;
  }

  function getSandboxInfo() {
    return {
      active: sandboxMode,
      returnSlot: sandboxReturnSlot,
      opts: { ...sandboxOpts, hitbox: debugMode },
      daoTalents: player ? { ...(player.daoTalents || {}) } : { kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0 },
      forgeElem: world ? world.sandboxForgeElem : "fire",
      realmIndex: player ? player.realmIndex : 0,
      ageTier: player ? player.getAgeTier() : "young",
      gender: player ? player.gender : "male",
      weaponSlots: player ? [...player.weaponSlots] : [],
      maxSlots: player ? player.getMaxWeaponSlots() : 1,
      refineLv: player ? (player.weaponRefineLv || 0) : 0,
      enemyCount: enemies.filter(e => e.state !== "DEAD").length,
      objectCount: world ? world.objects.filter(o => o.alive).length : 0,
      forgeActive: !!(forge && forge.active),
      dps: { ...dpsMeter }
    };
  }

  window.__VKLD_APP__ = {
    getState: () => ({
      gameState,
      player,
      world,
      village,
      arrays,
      forge,
      meridian,
      enemies,
      drops,
      inventory,
      chestItems,
      codex,
      codexClaimed,
      totalCommissions,
      highestTrialFloor,
      achievementsClaimed,
      metaStats,
      trialState,
      dpsMeter,
      particles,
      vfxList,
      floatTexts,
      skillZones,
      lightningBolts,
      projectiles,
      enemyProjectiles,
      fallingSwords,
      tribulationRings,
      camera,
      debugMode,
      statusOpen,
      npcModalOpen,
      worldMapOpen,
      trialModalOpen,
      hoaThanModalOpen,
      saveIoOpen,
      activeNpcId,
      currentMapId: world?.currentMapId || "village",
      tamMaBoss,
      tamMaArena,
      sandboxMode
    }),
    setDebugMode: (v) => { debugMode = !!v; },
    startNewGame,
    continueSavedGame,
    confirmReincarnation,
    setStartGenderChoice,
    setReincGenderChoice,
    openPause,
    closePause,
    switchPauseTab,
    openStatusModal,
    closeStatusModal,
    toggleStatusModal,
    openNpcModal,
    closeNpcModal,
    openWorldMap,
    closeWorldMap,
    toggleWorldMap,
    openTrialModal,
    closeTrialModal,
    startTrialRun,
    retreatFromTrial,
    openHoaThanModal,
    closeHoaThanModal,
    condenseHoaThanDao,
    openSaveIoModal,
    closeSaveIoModal,
    toggleThuLiem,
    useQuickBelt,
    cycleQuickBelt,
    claimAchievement,
    transitionToMap,
    saveCurrentRun,
    craftElixir,
    upgradeDaoTalent,
    castRightClickSkill,
    castUltimateVanKiem,
    spawnTamMa,
    openAscensionVictoryModal,
    performWorldInteract,
    performStartForge,
    performSuppressForge,
    performAbortForge,
    performPlayerDash,
    enterSandbox,
    exitSandbox,
    sandboxAction,
    getSandboxInfo,
    touch: window.TouchControls
  };

  window.Assets.loadAll(
    (loaded, total) => {
      document.getElementById("loading-text").textContent = `Đang tải họa đồ 8-bit... (${loaded}/${total})`;
    },
    () => {
      // Gắn ảnh Lôi Điện Báo procedural vào bảng khắc chế ESC không gây 404
      const leopardImgEl = document.getElementById("counter-img-thunder-leopard");
      const leopardAsset = window.Assets.get("mon_thunder_leopard");
      if (leopardImgEl && leopardAsset && leopardAsset.dataURL) {
        leopardImgEl.src = leopardAsset.dataURL;
      }

      initFreshRun();
      meridian = new window.MeridianGame(
        (bonusLife, isGoldenCycle = false, goldenHits = 0) => {
          player.lifespan += bonusLife;
          player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
          if (isGoldenCycle) {
            player.goldenMeridianBonus = (player.goldenMeridianBonus || 0) + 1;
            player.syncDerivedStats();
            player.hp = player.maxHp;
            player.qi = player.maxQi;
            addFloatText(player.x, player.y - 104, `🌟 HOÀNG KIM CHU THIÊN (${goldenHits}/5)! (+5 Năm Thọ & Vĩnh Viễn Cường Mạch!)`, "#ffd647", 15);
            showToast(`🌟 Hoàng Kim Chu Thiên (${goldenHits}/5 Tâm Vàng): +5 năm Thọ Nguyên & Cường Mạch!`);
          }
          if (player.state === "MEDITATING") player.state = "IDLE";
          spawnTamMa(player.realmIndex === 3);
        },
        () => {
          if (player.state === "MEDITATING") player.state = "IDLE";
          player.lifespan = Math.max(0, player.lifespan - 3);
          player.exp = Math.round(player.exp * 0.75);
          addFloatText(player.x, player.y - 80, "✖ Tẩu Hỏa Nhập Ma! -3 năm Thọ Nguyên!", "#c91c14", 15);
        }
      );

      if (window.TouchControls) {
        window.TouchControls.init({
          onAimChange: (nx, ny) => {
            if (player && gameState === "PLAYING") {
              player.updateAimFromInput(nx, ny);
            }
          },
          onAttack: (stance) => {
            if (gameState !== "PLAYING" || !player || (meridian && meridian.active)) return;
            selectStance(stance);
            const mv = getActiveDirectionalInput();
            if (mv.x !== 0 || mv.y !== 0) player.updateAimFromInput(mv.x, mv.y);
            player.triggerAttack(stance, player.aimDir);
          },
          onDash: () => performPlayerDash(),
          onSkill: () => {
            if (gameState === "PLAYING" && player) {
              const mv = getActiveDirectionalInput();
              if (mv.x !== 0 || mv.y !== 0) {
                player.updateAimFromInput(mv.x, mv.y);
                castRightClickSkill(player.x + mv.x * 165, player.y + mv.y * 165);
              } else {
                castRightClickSkill();
              }
            }
          },
          onUltimate: () => {
            if (gameState === "PLAYING") castUltimateVanKiem();
          },
          onFlagPlant: () => performPlantFlag(),
          onFlagCycle: () => performCycleFlag(),
          onFlagRecall: () => performRecallFlag(),
          onQuickPotion: () => useQuickBelt(),
          onToggleThuLiem: () => toggleThuLiem(),
          onContextAction: (mode) => {
            if (mode === "start_forge") performStartForge();
            else if (mode === "suppress_forge") performSuppressForge();
            else if (mode === "interact") performWorldInteract();
          },
          onPause: () => togglePause()
        });
      }

      initGearHubBridge();
      if (window.SandboxUI) window.SandboxUI.init();
      document.getElementById("loading-overlay").classList.add("hidden");
      gameState = "START";
      refreshStartScreen();
      document.getElementById("start-overlay").classList.remove("hidden");
      syncTouchUI();
      requestAnimationFrame(loop);
    }
  );
})();
