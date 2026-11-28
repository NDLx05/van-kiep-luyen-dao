(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const pCanvas = document.getElementById("portraitCanvas");
  const pCtx = pCanvas.getContext("2d");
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
    slotSkill: document.getElementById("slot-skill"),
    skillTitle: document.getElementById("skill-title"),
    skillCd: document.getElementById("skill-cd"),
    slotUltimate: document.getElementById("slot-ultimate"),
    ultCd: document.getElementById("ult-cd"),
    flagLabel: document.getElementById("flag-label"),
    flagCount: document.getElementById("flag-count"),
    forgeStatus: document.getElementById("forge-status"),
    dashCd: document.getElementById("dash-cd"),
    elixirTotal: document.getElementById("elixir-total"),
    saveToast: document.getElementById("save-toast")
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

  let gameState = "LOADING"; // LOADING | START | PLAYING | PAUSED
  let activePauseTab = "main";
  let world, player, arrays, forge, meridian;
  let enemies = [], drops = [], particles = [], floatTexts = [], vfxList = [];
  let lightningBolts = [], skillZones = [], projectiles = [], fallingSwords = [], tribulationRings = [];
  let inventory = {
    highMats: 0, normMats: 0, dmgMats: 0, herbs: 0, ores: 0,
    biomeMats: { wood: 0, ice: 0, fire: 0, thunder: 0 }
  };
  let codex = { monsters: {}, resonances: {} };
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

  function addFloatText(x, y, text, color = "#1b140e", size = 13) {
    floatTexts.push({ x, y, text, color, size, life: 1.25 });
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
    if (tamMaBoss && tamMaBoss.state !== "DEAD") return;
    enemies = enemies.filter(e => e.state !== "DEAD");

    for (const b of window.GAME_CONFIG.biomes) {
      const inBiome = enemies.filter(e =>
        e.type !== "tam_ma" &&
        e.x >= b.x && e.x < b.x + b.w &&
        e.y >= b.y && e.y < b.y + b.h
      );
      if (inBiome.length >= 6) continue;

      const hasAlpha = inBiome.some(e => e.isAlpha);
      const needed = initial ? (6 - inBiome.length) : Math.min(2, 6 - inBiome.length);
      for (let i = 0; i < needed; i++) {
        const mtype = b.monsters[(inBiome.length + i) % b.monsters.length];
        let spot = null;
        for (let attempt = 0; attempt < 25; attempt++) {
          const cand = world.findClearSpot(b.x + 120, b.y + 120, b.w - 240, b.h - 240, 26);
          const distPlayer = player ? Math.hypot(cand.x - player.x, cand.y - player.y) : 999;
          if (distPlayer >= (initial ? 185 : 340)) {
            spot = cand;
            break;
          }
        }
        if (spot) {
          // Mỗi vùng duy trì tối đa 1 Yêu Thú Đầu Đàn (không áp dụng cho Linh Sâm chạy trốn)
          const makeAlpha = !hasAlpha && i === needed - 1 && mtype !== "spirit_ginseng";
          enemies.push(new window.Enemy(mtype, spot.x, spot.y, b.tierMult || 1.0, makeAlpha));
        }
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
    document.querySelectorAll(".skill-slot[data-stance]").forEach(el => {
      el.classList.toggle("active", el.dataset.stance === st);
    });
  }

  function saveCurrentRun(silent = false) {
    if (!player || !world || !arrays) return false;
    const res = player.getResonance();
    if (res && res.id) codex.resonances[res.id] = true;

    const ok = window.SaveSystem.saveGame({
      elapsed,
      player,
      inventory,
      world,
      arrays,
      codex
    });
    if (ok && !silent) {
      if (window.Audio8Bit) window.Audio8Bit.play("craft");
      showToast(`💾 Đã lưu vào Khe #${window.SaveSystem.getActiveSlot()}!`);
    }
    return ok;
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
    fallingSwords = [];
    tribulationRings = [];
    tamMaBoss = null;
    tamMaArena = null;
  }

  function applyLoadedData(data) {
    const meta = window.SaveSystem.loadMeta();
    codex = {
      monsters: { ...(meta.codex?.monsters || {}) },
      resonances: { ...(meta.codex?.resonances || {}) }
    };

    world = new window.World();
    if (data.world?.objects) world.restoreSavedObjects(data.world.objects);
    if (data.world?.weather) world.weather = { ...world.weather, ...data.world.weather };

    player = new window.Player(data.player.x || 560, data.player.y || 480, meta);
    Object.assign(player, {
      realmIndex: data.player.realmIndex || 0,
      exp: data.player.exp || 0,
      lifespan: data.player.lifespan ?? 60,
      maxLifespan: data.player.maxLifespan ?? 60,
      lifeNumber: data.player.lifeNumber || 1,
      weaponSlots: Array.isArray(data.player.weaponSlots) ? [...data.player.weaponSlots] : [],
      weaponOriginRealm: data.player.weaponOriginRealm || 0,
      selectedReforgeSlot: data.player.selectedReforgeSlot || 0,
      extremeForgeStacks: data.player.extremeForgeStacks || 0,
      ngoDaoPoints: data.player.ngoDaoPoints ?? meta.ngoDaoPoints ?? 0,
      daoTalents: { ...meta.daoTalents, ...(data.player.daoTalents || {}) },
      scrolls: Array.isArray(data.player.scrolls) ? [...data.player.scrolls] : [],
      selectedStance: data.player.selectedStance || "slash",
      facingDir: data.player.facingDir || "DOWN",
      aimDir: data.player.facingDir || "DOWN",
      skillCooldown: data.player.skillCooldown || 0,
      ultimateCooldown: data.player.ultimateCooldown || 0
    });
    if (data.player.elixirs) {
      player.elixirs = { han: 0, luu: 0, pha: 0, tho: 0, ...data.player.elixirs };
    }
    player.syncDerivedStats();
    player.hp = Math.max(1, Math.min(player.maxHp, data.player.hp ?? player.maxHp));
    player.qi = Math.max(0, Math.min(player.maxQi, data.player.qi ?? player.maxQi));

    inventory = {
      highMats: 0, normMats: 0, dmgMats: 0, herbs: 0, ores: 0,
      ...(data.inventory || {}),
      biomeMats: {
        wood: 0, ice: 0, fire: 0, thunder: 0,
        ...(data.inventory?.biomeMats || {})
      }
    };

    arrays = new window.ArraySystem();
    if (Array.isArray(data.flags)) {
      arrays.flags = data.flags.map(f => ({ ...f }));
      arrays.rebuildArrays(player.getRealm().maxArrayFlags);
    }
    arrays.selectedIdx = data.selectedFlagIdx || 0;

    forge = new window.ForgeSystem();
    resetTransientEffects();
    elapsed = data.elapsed || 0;

    maintainBiomePopulation(true);
    selectStance(player.selectedStance);
    camera.x = Math.max(0, Math.min(world.width - canvas.width, player.x - canvas.width / 2));
    camera.y = Math.max(0, Math.min(world.height - canvas.height, player.y - canvas.height / 2));
    updateHUD();
  }

  function initFreshRun(nextLifeNum = null) {
    const meta = window.SaveSystem.loadMeta();
    codex = {
      monsters: { ...(meta.codex?.monsters || {}) },
      resonances: { ...(meta.codex?.resonances || {}) }
    };
    world = new window.World();
    player = new window.Player(560, 480, meta);
    player.lifeNumber = nextLifeNum || Math.max(1, meta.totalLives || 1);
    arrays = new window.ArraySystem();
    forge = new window.ForgeSystem();
    inventory = {
      highMats: 0, normMats: 0, dmgMats: 0, herbs: 1, ores: 0,
      biomeMats: { wood: 0, ice: 0, fire: 0, thunder: 0 }
    };
    resetTransientEffects();

    maintainBiomePopulation(true);
    selectStance("slash");
    camera.x = Math.max(0, Math.min(world.width - canvas.width, player.x - canvas.width / 2));
    camera.y = Math.max(0, Math.min(world.height - canvas.height, player.y - canvas.height / 2));
    updateHUD();
  }

  function triggerReincarnation(reason = "Thọ Nguyên đã tận!") {
    const guardElem = (arrays && arrays.getDominantElem()) || player.weaponSlots[0] || "wood";
    const leftTomb = world.addPastLifeTomb(
      player.x,
      player.y,
      player.weaponSlots,
      player.realmIndex,
      player.getRealm().name,
      player.lifeNumber,
      player.exp,
      guardElem
    );
    const prevDao = player.ngoDaoPoints || 0;
    const prevTalents = { ...(player.daoTalents || {}) };
    const nextLife = player.lifeNumber + 1;
    window.SaveSystem.saveMeta({
      ngoDaoPoints: prevDao,
      daoTalents: prevTalents,
      highestRealm: player.realmIndex,
      totalLives: nextLife,
      codex
    });

    if (window.Audio8Bit) window.Audio8Bit.play("reincarnate");
    spawnElementVfx(player.x, player.y - 24, 0);

    player = new window.Player(560, 480, { ngoDaoPoints: prevDao, daoTalents: prevTalents });
    player.lifeNumber = nextLife;
    arrays.flags = [];
    arrays.polygons = [];
    skillZones = [];
    projectiles = [];
    fallingSwords = [];
    tribulationRings = [];
    tamMaBoss = null;
    tamMaArena = null;
    forge.active = false;

    selectStance("slash");
    saveCurrentRun(true);
    addFloatText(player.x, player.y - 74, `${reason} Chuyển Thế Kiếp #${nextLife}!`, "#a8241d", 16);
    if (leftTomb) {
      addFloatText(player.x, player.y - 52, "Di Tích Cổ Mộ Hộ Ấn & Tàn Quyển đã lưu lại trên bản đồ!", "#0d756e", 13);
    }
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
    const rMult = player.getRealm().dmgMult;
    tamMaBoss.isAscensionBoss = !!isAscension;
    tamMaBoss.maxHp = Math.round((isAscension ? 360 : 220) * rMult);
    tamMaBoss.hp = tamMaBoss.maxHp;
    tamMaBoss.attackDamage = Math.round((isAscension ? 22 : 18) * rMult);
    tamMaBoss.copiedElements = player.weaponSlots.length > 0 ? [...player.weaponSlots] : ["fire"];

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
        ? "⚡ CỬU TRÙNG THIÊN KIẾP & TÂM MA BẢN THỂ GIÁNG LÂM!"
        : "⚔ TÂM MA XUẤT HIỆN! TRẢM BẢN SAO TRONG KẾT GIỚI!",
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
          target.rootTimer = Math.max(target.rootTimer, 1.2 * overMult);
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

    const elem = castRes.elem;
    const resonance = castRes.resonance;
    const overMult = castRes.overPenalty || 1.0;
    const dmgScale = player.computeBaseSwordDamage(1) * overMult;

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
    triggerDirectionalShake(0, 1, 8.5, 360);
    addFloatText(player.x, player.y - 92, "✦ ĐẠI CHIÊU: VẠN KIẾM QUY TÔNG! ✦", "#ffd647", 16);

    const elems = res.elems.length ? res.elems : ["wood"];
    const swordDmg = Math.max(18, Math.round(player.computeBaseSwordDamage(36)));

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

  function craftElixir(recipeId) {
    const rec = window.GAME_CONFIG.alchemyRecipes[recipeId];
    if (!rec || !player) return false;

    if ((inventory.herbs || 0) < rec.herbs) return false;
    if ((inventory.highMats || 0) < rec.highMats) return false;
    const availNormOrHigh = (inventory.normMats || 0) + ((inventory.highMats || 0) - rec.highMats);
    if (availNormOrHigh < rec.normMats) return false;

    inventory.herbs -= rec.herbs;
    inventory.highMats -= rec.highMats;
    let remNorm = rec.normMats;
    const useNorm = Math.min(inventory.normMats, remNorm);
    inventory.normMats -= useNorm;
    remNorm -= useNorm;
    if (remNorm > 0) inventory.highMats -= remNorm;

    player.elixirs[recipeId] = (player.elixirs[recipeId] || 0) + 1;
    if (window.Audio8Bit) window.Audio8Bit.play("craft");
    saveCurrentRun(true);
    renderPauseModal();
    updateHUD();
    showToast(`⚗ Đã luyện thành công 1 ${rec.name}!`);
    return true;
  }

  // Nâng cấp 4 Nhánh Thiên Phú Đạo Quả bằng điểm ☯ Ngộ Đạo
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

  function refreshStartScreen() {
    const activeSlot = window.SaveSystem.getActiveSlot();
    const summaries = window.SaveSystem.getAllSlotSummaries();

    summaries.forEach(s => {
      const card = document.getElementById(`slot-card-${s.slot}`);
      if (!card) return;
      card.classList.toggle("active", s.slot === activeSlot);
      if (s.hasSave) {
        card.innerHTML = `
          <div class="slot-card-head"><span>Khe Lưu #${s.slot}</span><span>☯${s.ngoDaoPoints}</span></div>
          <div class="slot-card-body">
            <b>Kiếp #${s.lifeNumber} • ${s.realmName}</b><br/>
            ${s.weaponTag} • Thọ ${s.lifespan}n${s.ascensions > 0 ? ` • 🌟x${s.ascensions}` : ""}
          </div>
        `;
      } else {
        card.innerHTML = `
          <div class="slot-card-head"><span>Khe Lưu #${s.slot}</span><span>☯${s.ngoDaoPoints}</span></div>
          <div class="slot-card-empty">Khe trống — Sẵn sàng khai mở hành trình mới</div>
        `;
      }
    });

    const cur = summaries[activeSlot - 1];
    document.getElementById("start-meta-info").textContent =
      `Khe #${activeSlot} • Cổ Mộ Chưa Mở: ${cur.unopenedTombs}/${cur.totalTombs} • Điểm Ngộ Đạo: ${cur.ngoDaoPoints}${cur.ascensions > 0 ? ` • Phi Thăng: ${cur.ascensions} lần` : ""}`;

    const contBtn = document.getElementById("btn-continue-game");
    const sumEl = document.getElementById("start-save-info");
    contBtn.classList.toggle("hidden", !cur.hasSave);
    if (cur.hasSave) {
      sumEl.classList.remove("hidden");
      sumEl.textContent = `📜 Bản lưu Khe #${activeSlot}: Kiếp #${cur.lifeNumber} • ${cur.realmName} • ${cur.weaponTag} • Thọ Nguyên ${cur.lifespan} năm ${cur.savedAt ? `(${cur.savedAt})` : ""}`;
    } else {
      sumEl.classList.add("hidden");
    }
    syncAudioUI();
  }

  function syncAudioUI() {
    if (!window.Audio8Bit) return;
    const st = window.Audio8Bit.getSettings();
    const lbl = st.muted ? "🔇 Âm Thanh: TẮT" : "🔊 Âm Thanh: BẬT";
    const sBtn = document.getElementById("btn-start-audio");
    const pBtn = document.getElementById("btn-pause-mute");
    const hBtn = dom.btnMuteHud || document.getElementById("btn-mute-hud");
    if (sBtn) sBtn.textContent = lbl;
    if (pBtn) pBtn.textContent = lbl;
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
    activePauseTab = tabName === "dao" ? "dao" : "main";
    document.getElementById("ptab-btn-main")?.classList.toggle("active", activePauseTab === "main");
    document.getElementById("ptab-btn-dao")?.classList.toggle("active", activePauseTab === "dao");
    document.getElementById("pause-tab-main")?.classList.toggle("hidden", activePauseTab !== "main");
    document.getElementById("pause-tab-dao")?.classList.toggle("hidden", activePauseTab !== "dao");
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
    const scrollNames = (player.scrolls || []).map(id => window.GAME_CONFIG.scrollTypes[id]?.name).filter(Boolean);
    const overWarn = player.isOverRealmWeapon()
      ? `<div style="color:#a8241d;font-weight:700;">⚠ Pháp Bảo Vượt Cảnh Giới: Chuột Phải tốn x2 Linh Lực (50 Khí) &amp; giảm 50% hiệu ứng</div>`
      : "";

    document.getElementById("pause-stats-detail").innerHTML = `
      <div>• <b>Bản Mệnh Kiếm:</b> ${player.getArtifactName()} (Ô Rèn Tẩy đang chọn: <b>Ô ${(player.selectedReforgeSlot || 0) + 1}</b>)</div>
      <div>• <b>Chuột Phải:</b> ${res ? `<b>${res.name}</b> — <i>${res.activeDesc}</i>` : (branch ? `<b>${branch.skillName}</b> — <i>${branch.activeDesc}</i>` : "<i>Chân Khí Chấn Kích</i>")}</div>
      <div>• <b>Ô 3 Thức Tỉnh:</b> ${awk ? `<b>${awk.name}</b> + Đại Chiêu <b>[V] Vạn Kiếm Quy Tông</b>` : "Mở khóa khi đạt Nguyên Anh &amp; khảm đủ 3 Ô"}</div>
      <div>• <b>Tàn Quyển Kế Thừa:</b> ${scrollNames.length ? scrollNames.join(" • ") : "Chưa thu thập (Phá ấn Cổ Mộ để nhận)"}</div>
      ${overWarn}
    `;

    const bm = inventory.biomeMats || { wood: 0, ice: 0, fire: 0, thunder: 0 };
    document.getElementById("pause-mat-summary").innerHTML = `
      <span>🌿 Thảo: ${inventory.herbs}</span>
      <span>💎 Quặng: ${inventory.ores}</span>
      <span>★ Thượng: ${inventory.highMats}</span>
      <span>• Trung: ${inventory.normMats}</span>
      <span>🌲${bm.wood || 0} ❄${bm.ice || 0} 🔥${bm.fire || 0} ⚡${bm.thunder || 0}</span>
    `;

    const listEl = document.getElementById("alchemy-list");
    listEl.innerHTML = "";
    Object.values(window.GAME_CONFIG.alchemyRecipes).forEach(rec => {
      const hasHerbs = inventory.herbs >= rec.herbs;
      const hasHigh = inventory.highMats >= rec.highMats;
      const hasNorm = (inventory.normMats + Math.max(0, inventory.highMats - rec.highMats)) >= rec.normMats;
      const canCraft = hasHerbs && hasHigh && hasNorm;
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
        <button class="px-btn small ${canCraft ? "" : "disabled"}" ${canCraft ? "" : "disabled"}>Luyện Đan</button>
      `;
      row.querySelector("button").onclick = () => craftElixir(rec.id);
      listEl.appendChild(row);
    });

    // Render Tab 2: Bảng Đạo Quả & Đồ Giám
    document.getElementById("dao-points-badge").textContent = `Điểm khả dụng: ${player.ngoDaoPoints || 0} ☯`;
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
        <button class="px-btn small ${canUp ? "" : "disabled"}" ${canUp ? "" : "disabled"}>${lv >= t.maxLv ? "Viên Mãn" : "+ Lĩnh Ngộ (1 ☯)"}</button>
      `;
      row.querySelector("button").onclick = () => upgradeDaoTalent(t.id);
      daoList.appendChild(row);
    });

    const codexEl = document.getElementById("codex-content");
    const monEntries = ["spirit_ginseng", "stone_beetle", "venom_centipede", "frost_serpent", "fire_fox"].map(k => {
      const m = window.GAME_CONFIG.monsters[k];
      const hunted = codex.monsters[k] || 0;
      return `<div class="codex-item"><b>${m.name}</b> <span style="color:#0c6b64;">[Đã săn: ${hunted}]</span><br/><span>${m.counterHint}</span></div>`;
    }).join("");
    const resEntries = Object.values(window.GAME_CONFIG.resonances).map(r => {
      const unlocked = !!codex.resonances[r.id];
      return `<div class="codex-item"><b>${unlocked ? "✦ " + r.name : "🔒 " + r.name}</b> — <i>${r.activeDesc}</i></div>`;
    }).join("");
    codexEl.innerHTML = `<div><b>• Yêu Thú Ngũ Phương:</b></div>${monEntries}<div style="margin-top:4px;"><b>• Lục Đại Cộng Hưởng Hợp Bích:</b></div>${resEntries}`;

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
      arrays,
      forge,
      meridian,
      enemies
    });
  }

  function openPause(defaultTab = "main") {
    if (gameState !== "PLAYING") return;
    if (meridian && meridian.active) meridian.close();
    gameState = "PAUSED";
    keys = {};
    if (window.TouchControls) window.TouchControls.resetTouches();
    saveCurrentRun(true);
    if (window.Audio8Bit) window.Audio8Bit.play("pause");
    switchPauseTab(defaultTab);
    renderPauseModal();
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
    if (!player || !player.canBreakthrough() || tamMaBoss) return;
    if (window.TouchControls) window.TouchControls.resetTouches();
    player.state = "MEDITATING";
    meridian.open(player);
    syncTouchUI();
  }

  function openAscensionVictoryModal() {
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
      codex
    });
    saveCurrentRun(true);
    if (window.Audio8Bit) window.Audio8Bit.play("ascension");

    document.getElementById("ascension-summary").innerHTML = `
      <p><b>✦ Chúc mừng Đạo Hữu đã trảm diệt Tâm Ma Bản Thể, vượt qua Cửu Trùng Lôi Kiếp!</b></p>
      <p>• <b>Hành trình:</b> Khe Lưu #${window.SaveSystem.getActiveSlot()} • Kiếp thứ #${player.lifeNumber} • Tổng số lần Phi Thăng: <b>${ascCount}</b></p>
      <p>• <b>Bản Mệnh Pháp Bảo:</b> ${player.getArtifactName()} (${player.weaponSlots.map(e => e.toUpperCase()).join(" + ")})</p>
      <p>• <b>Đạo Quả Ban Thưởng:</b> Nhận <b>+3 ☯ Điểm Ngộ Đạo Vĩnh Viễn</b> (Hiện có: <b>${player.ngoDaoPoints} ☯</b>)!</p>
    `;
    document.getElementById("ascension-modal").classList.remove("hidden");
    updateHUD();
  }

  function startNewGame() {
    if (window.Audio8Bit) {
      window.Audio8Bit.unlock();
      window.Audio8Bit.play("ui_click");
      window.Audio8Bit.startBgm();
    }
    initFreshRun();
    saveCurrentRun(true);
    document.getElementById("start-overlay").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("ascension-modal").classList.add("hidden");
    gameState = "PLAYING";
    syncTouchUI();
    addFloatText(player.x, player.y - 70, `✦ Khai mở Hành Trình Khe #${window.SaveSystem.getActiveSlot()} — Kiếp #${player.lifeNumber}!`, "#0c7d74", 15);
  }

  function continueSavedGame() {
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
    applyLoadedData(data);
    document.getElementById("start-overlay").classList.add("hidden");
    document.getElementById("pause-modal").classList.add("hidden");
    document.getElementById("ascension-modal").classList.add("hidden");
    gameState = "PLAYING";
    syncTouchUI();
    showToast(`📂 Khe #${window.SaveSystem.getActiveSlot()}: Đã tải Kiếp #${player.lifeNumber} (${player.getRealm().name})!`);
  }

  function getActiveDirectionalInput() {
    const tMove = (window.TouchControls && window.TouchControls.isActive())
      ? window.TouchControls.getMoveInput()
      : null;
    if (tMove && tMove.active) {
      return { x: tMove.x, y: tMove.y, shift: !!tMove.shift };
    }
    return {
      x: (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0),
      y: (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0),
      shift: !!keys["shift"]
    };
  }

  function performCycleFlag() {
    if (gameState !== "PLAYING" || !arrays || !player) return null;
    const f = arrays.cycleFlag();
    addFloatText(player.x, player.y - 60, `Chọn: ${f.name}`, f.color, 12);
    return f;
  }

  function performPlantFlag() {
    if (gameState !== "PLAYING" || !arrays || !player) return { ok: false };
    const res = arrays.plantFlag(player);
    if (res.ok) {
      if (player.getAgeTier() === "middle") emitMiddleAgePullPulse();
      saveCurrentRun(true);
    }
    addFloatText(player.x, player.y - 60, res.ok ? `Cắm ${res.flag.name}` : res.reason, res.ok ? res.flag.color : "#b5281e", 12);
    return res;
  }

  function performRecallFlag() {
    if (gameState !== "PLAYING" || !arrays || !player) return { ok: false };
    const rec = arrays.recallNearestFlag(player);
    addFloatText(
      player.x, player.y - 62,
      rec.ok ? `Thu hồi ${rec.flag.type.toUpperCase()} Kỳ (+${rec.refund} Khí)` : rec.reason,
      rec.ok ? "#0e7a72" : "#b5281e", 12
    );
    return rec;
  }

  function performStartForge() {
    if (gameState !== "PLAYING" || !forge || !world || !player) return { ok: false };
    const biome = world.getBiomeAt(player.x, player.y);
    const res = forge.start(player, biome, inventory);
    if (res.ok) saveCurrentRun(true);
    addFloatText(player.x, player.y - 72, res.msg, res.ok ? "#b87c14" : "#b5281e", 13);
    return res;
  }

  function performSuppressForge() {
    if (gameState !== "PLAYING" || !forge || !player) return false;
    const ok = forge.suppressFire(player);
    if (ok) {
      spawnParticles(forge.x, forge.y - 24, "#45f0df", 14);
      addFloatText(forge.x, forge.y - 80, "Áp Hỏa Thành Công! (-30% Nhiệt)", "#0e7a72", 13);
    } else if (forge.active && player.qi < 15) {
      addFloatText(player.x, player.y - 68, "Cần 15 Linh Lực để Áp Hỏa!", "#b5281e", 12);
    }
    return ok;
  }

  function performWorldInteract() {
    if (gameState !== "PLAYING" || !world || !player) return false;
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
    // 2. Hái Bụi Linh Thảo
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
    // 3. Mở Cổ Mộ Kế Thừa Pháp Bảo & Tàn Quyển Công Pháp
    for (const t of world.tombs) {
      if (!t.opened && Math.hypot(player.x - t.x, player.y - t.y) < 110) {
        if (t.sealHp > 0) {
          addFloatText(t.x, t.y - 74, "Hãy vung kiếm chém vỡ Hộ Mộ Trận Pháp trước!", "#c95b14", 13);
          return false;
        }
        t.opened = true;
        world.saveTombs();
        t.weaponSlots.forEach(el => player.absorbElement(el, t.realmIndex || 0));
        const gotNewScroll = player.addScroll(t.scrollId);
        const scrName = window.GAME_CONFIG.scrollTypes[t.scrollId]?.name || "Tàn Quyển Cổ";
        player.exp += 55;
        if (window.Audio8Bit) window.Audio8Bit.play("tomb_open");
        spawnParticles(t.x, t.y - 20, "#45f0df", 28);
        saveCurrentRun(true);
        addFloatText(t.x, t.y - 78, `✦ Kế thừa Kiếp #${t.lifeNum} & ${gotNewScroll ? scrName : "+55 Tu Vi"}!`, "#0d8a81", 14);
        return true;
      }
    }
    return false;
  }

  function performPlayerDash(ixOverride = null, iyOverride = null) {
    if (gameState !== "PLAYING" || !player || (meridian && meridian.active)) return false;
    const mv = getActiveDirectionalInput();
    const ix = ixOverride !== null ? ixOverride : mv.x;
    const iy = iyOverride !== null ? iyOverride : mv.y;

    const dangerNear =
      enemies.some(en => en.state !== "DEAD" && Math.hypot(en.x - player.x, en.y - player.y) <= 165 && en.isAboutToStrike()) ||
      world.tombPulses.some(tp => tp.timer <= 0.28 && Math.hypot(player.x - tp.x, player.y - tp.y) <= tp.radius + 16) ||
      forge.hazardRings.some(hr => hr.timer <= 0.28 && Math.hypot(player.x - hr.x, player.y - hr.y) <= hr.r + 16) ||
      tribulationRings.some(tr => tr.timer <= 0.28 && Math.hypot(player.x - tr.x, player.y - tr.y) <= tr.r + 16);

    const ok = player.triggerDash(ix, iy, dangerNear);
    if (player.justPerfectDodged) {
      player.justPerfectDodged = false;
      spawnParticles(player.x, player.y - 20, "#ffd647", 18);
      addFloatText(player.x, player.y - 72, "⚡ LƯỚT PHẢN KÍCH! (+12 Khí • Đòn Kế Tất Bạo)", "#d98c06", 14);
    }
    return ok;
  }

  window.addEventListener("beforeunload", () => {
    if ((gameState === "PLAYING" || gameState === "PAUSED") && player && player.hp > 0 && !tamMaBoss) {
      saveCurrentRun(true);
    }
  });

  window.addEventListener("contextmenu", e => {
    e.preventDefault();
  });

  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();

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

    if (gameState === "START") {
      if (k === "1" || k === "2" || k === "3") {
        window.SaveSystem.setActiveSlot(Number(k));
        world = new window.World();
        refreshStartScreen();
        return;
      }
      if (k === "enter") {
        if (window.SaveSystem.hasSave()) continueSavedGame();
        else startNewGame();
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

    keys[k] = true;

    if (meridian && meridian.active) {
      if (k === " ") { e.preventDefault(); meridian.pulse(); }
      if (k === "escape") {
        meridian.close();
        if (player.state === "MEDITATING") player.state = "IDLE";
        syncTouchUI();
      }
      return;
    }

    if (k === "escape" || k === "p") {
      openPause("main");
      return;
    }

    const curIx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
    const curIy = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0);
    player.updateAimFromInput(curIx, curIy);

    if (k === "1") selectStance("slash");
    if (k === "2") selectStance("thrust");
    if (k === "3") selectStance("slam");
    if (k === "j") { selectStance("slash"); player.triggerAttack("slash", player.aimDir); }
    if (k === "k") { selectStance("thrust"); player.triggerAttack("thrust", player.aimDir); }
    if (k === "l") { selectStance("slam"); player.triggerAttack("slam", player.aimDir); }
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
    if (gameState !== "PLAYING" || !player || (meridian && meridian.active)) return;
    if (window.Audio8Bit) window.Audio8Bit.unlock();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouse.x = mx;
    mouse.y = my;
    const wx = mx + camera.x, wy = my + camera.y;

    if (e.button === 0) {
      const dx = wx - player.x, dy = wy - (player.y - 22);
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "RIGHT" : "LEFT") : (dy >= 0 ? "DOWN" : "UP");
      player.triggerAttack(player.selectedStance, dir);
    } else if (e.button === 2) {
      e.preventDefault();
      castRightClickSkill(wx, wy);
    }
  });

  // Click chọn Ô Rèn Tẩy trực tiếp trên HUD (#elem-slots)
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

  document.querySelectorAll(".skill-slot[data-stance]").forEach(el => {
    el.onclick = () => selectStance(el.dataset.stance);
  });
  if (dom.slotSkill) {
    dom.slotSkill.onclick = () => {
      if (gameState === "PLAYING") castRightClickSkill();
    };
  }
  if (dom.slotUltimate) {
    dom.slotUltimate.onclick = () => {
      if (gameState === "PLAYING") castUltimateVanKiem();
    };
  }
  document.getElementById("slot-flag").onclick = () => performCycleFlag();
  document.getElementById("slot-forge").onclick = () => performStartForge();
  document.getElementById("slot-alchemy").onclick = () => togglePause();
  document.getElementById("btn-pause-hud").onclick = () => togglePause();
  document.getElementById("btn-meditate").onclick = () => {
    if (gameState === "PLAYING" && player) player.toggleMeditate();
  };
  document.getElementById("btn-breakthrough").onclick = () => {
    if (gameState === "PLAYING") openMeridianBreakthrough();
  };
  document.getElementById("btn-reincarnate").onclick = () => {
    if (gameState === "PLAYING" && player) triggerReincarnation("Tự Nguyện Tọa Hóa!");
  };

  document.getElementById("btn-new-game").onclick = () => startNewGame();
  document.getElementById("btn-continue-game").onclick = () => continueSavedGame();
  document.getElementById("btn-resume-game").onclick = () => closePause();
  const topResumeBtn = document.getElementById("btn-pause-close-top");
  if (topResumeBtn) topResumeBtn.onclick = () => closePause();
  document.getElementById("btn-save-now").onclick = () => {
    saveCurrentRun(false);
    renderPauseModal();
  };
  document.getElementById("btn-load-now").onclick = () => continueSavedGame();
  document.getElementById("btn-to-title").onclick = () => {
    saveCurrentRun(true);
    if (window.TouchControls) window.TouchControls.resetTouches();
    document.getElementById("pause-modal").classList.add("hidden");
    gameState = "START";
    refreshStartScreen();
    document.getElementById("start-overlay").classList.remove("hidden");
    syncTouchUI();
  };
  document.getElementById("btn-reset-all").onclick = () => {
    const curSlot = window.SaveSystem.getActiveSlot();
    window.SaveSystem.clearAll(curSlot);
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

  document.getElementById("bgm-slider").oninput = e => {
    if (window.Audio8Bit) window.Audio8Bit.setBgmVolume(Number(e.target.value) / 100);
  };
  document.getElementById("sfx-slider").oninput = e => {
    if (window.Audio8Bit) window.Audio8Bit.setSfxVolume(Number(e.target.value) / 100);
  };

  function updateHUD() {
    if (!player || !world) return;
    const r = player.getRealm();
    setText(dom.stageBadge, player.getAgeLabel());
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

    const canB = player.canBreakthrough() && !tamMaBoss;
    const bLabel = player.realmIndex === 3 ? "⚡ Độ Kiếp (B)" : "✦ Đột Phá (B)";
    setText(dom.btnBreakthrough, bLabel);
    if (dom.btnBreakthrough._lastCanB !== canB) {
      dom.btnBreakthrough._lastCanB = canB;
      dom.btnBreakthrough.disabled = !canB;
      dom.btnBreakthrough.classList.toggle("disabled", !canB);
    }

    const biome = world.getBiomeAt(player.x, player.y);
    const weatherTag = world.weather.activeType === "rain"
      ? " • 🌧 Mưa Rừng"
      : (world.weather.activeType === "blizzard" ? " • ❄ Bão Tuyết" : "");
    setText(dom.biomeBanner, biome.name + weatherTag);

    // Chấm nhịp Tam Thức (1-2-3) & Tất Bạo Lướt Phản Kích
    const cStep = player.comboStep || 0;
    const dots = [1, 2, 3].map(i => (i <= cStep ? (i === 3 ? "✦" : "●") : "○")).join("");
    const critLbl = player.perfectDodgeCrit ? " ⚡TẤT BẠO" : "";
    setText(dom.comboIndicator, `Tam Thức: ${dots}${critLbl}`);
    if (dom.comboIndicator) {
      dom.comboIndicator.classList.toggle("crit-ready", !!player.perfectDodgeCrit);
    }

    setText(dom.artifactName, player.getArtifactName());

    const swKey = player.getArtifactSpriteKey(0);
    if (dom.swordIcon._lastKey !== swKey) {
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
    if (dom.elemSlots._lastHtml !== slotsHtml) {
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
      setText(dom.resonanceText, `Chuột Phải: ${mainBr.skillName}${player.isOverRealmWeapon() ? " [Vượt Cảnh x2 Khí]" : " (Click Ô để đổi mục tiêu Rèn Tẩy)"}`);
    } else {
      setText(dom.resonanceText, "Tới Tâm Vùng bấm [R] đúc nguyên tố Pháp Bảo");
    }

    // Thanh Máu Boss / Thủ Lĩnh Đầu Đàn trên đỉnh màn hình
    let bossEntity = (tamMaBoss && tamMaBoss.state !== "DEAD") ? tamMaBoss : null;
    if (!bossEntity) {
      bossEntity = enemies.find(e => e.state !== "DEAD" && e.isAlpha && Math.hypot(e.x - player.x, e.y - player.y) <= 320) || null;
    }
    if (dom.bossHud) {
      dom.bossHud.classList.toggle("hidden", !bossEntity);
      if (bossEntity) {
        setText(dom.bossHudName, bossEntity.getDisplayName());
        const subTxt = bossEntity.type === "tam_ma"
          ? `Sao chép: ${bossEntity.copiedElements.map(x => names[x] || x).join("+")}${bossEntity.phase2 ? " • HUYẾT KIẾP PHA 2" : ""}`
          : `${bossEntity.config.step1Label} → ${bossEntity.config.step2Label}`;
        setText(dom.bossHudSub, `${Math.ceil(bossEntity.hp)}/${bossEntity.maxHp} • ${subTxt}`);
        setWidth(dom.bossHpFill, (bossEntity.hp / Math.max(1, bossEntity.maxHp)) * 100);
      }
    }

    // Ô Kỹ năng Pháp Bảo Chuột Phải (Đơn hệ hoặc Hợp Bích 2 Hệ)
    const skTitle = res ? res.shortSkill : (mainBr ? mainBr.shortSkill : "Chân Khí");
    setText(dom.skillTitle, skTitle);
    const qiNeed = (window.GAME_CONFIG.skillQiCost || 25) * (player.isOverRealmWeapon() ? 2 : 1);
    if (player.skillCooldown > 0) {
      setText(dom.skillCd, `Hồi ${(player.skillCooldown / 1000).toFixed(1)}s`);
    } else if (player.qi < qiNeed) {
      setText(dom.skillCd, `Cần ${qiNeed} Khí`);
    } else {
      setText(dom.skillCd, `${qiNeed} Khí • Sẵn sàng`);
    }
    if (dom.slotSkill) {
      const clsKey = `${mainElem}|${player.skillCooldown > 0 ? 1 : 0}`;
      if (dom.slotSkill._lastClsKey !== clsKey) {
        dom.slotSkill._lastClsKey = clsKey;
        dom.slotSkill.className = `skill-slot artifact-skill-slot${mainElem !== "none" ? ` elem-${mainElem}` : ""}${player.skillCooldown > 0 ? " on-cd" : ""}`;
      }
    }

    // Ô Đại Chiêu [V] Vạn Kiếm Quy Tông (hiện khi đạt Nguyên Anh realmIndex >= 3)
    if (dom.slotUltimate) {
      const showUlt = player.realmIndex >= 3;
      dom.slotUltimate.classList.toggle("hidden", !showUlt);
      if (showUlt) {
        dom.slotUltimate.classList.toggle("on-cd", player.ultimateCooldown > 0);
        setText(
          dom.ultCd,
          player.ultimateCooldown > 0
            ? `Hồi ${(player.ultimateCooldown / 1000).toFixed(1)}s`
            : (player.qi < 50 ? "Cần 50 Khí" : "50 Khí • Sẵn sàng")
        );
      }
    }

    setText(dom.cntHigh, inventory.highMats);
    setText(dom.cntNorm, inventory.normMats);
    setText(dom.cntDmg, inventory.dmgMats);
    setText(dom.cntHerb, inventory.herbs);
    setText(dom.cntOre, inventory.ores);
    setText(dom.cntNgodao, player.ngoDaoPoints || 0);

    const selFlag = arrays.getSelectedFlag();
    setText(dom.flagLabel, selFlag.name);
    setText(dom.flagCount, `Cờ: ${arrays.flags.length}/12`);

    const biomeMatCnt = inventory.biomeMats?.[biome.id] || 0;
    const validForgeCnt = biomeMatCnt + (inventory.ores || 0) + (inventory.herbs || 0);
    setText(dom.forgeStatus, forge.active
      ? `Nhiệt ${Math.round(forge.heat)}%`
      : (validForgeCnt >= 1 ? `Sẵn sàng (${validForgeCnt})` : "Cần 1 NL"));
    setText(
      dom.dashCd,
      player.doubleDashWindow > 0 && !player.usedDoubleDash
        ? "Nhịp 2!"
        : (player.dashCooldown > 0 ? `${(player.dashCooldown / 1000).toFixed(1)}s` : "Sẵn sàng")
    );

    const totalElix = (player.elixirs.han || 0) + (player.elixirs.luu || 0) + (player.elixirs.pha || 0) + (player.elixirs.tho || 0);
    setText(dom.elixirTotal, `Đan: ${totalElix} viên`);

    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    const tier = player.getAgeTier();
    if (tier === "young") {
      const img = window.Assets.get("expressions_8bit");
      if (img) pCtx.drawImage(img, player.expression * 48, 0, 48, 48, 0, 0, 72, 72);
    } else {
      const img = window.Assets.get("stages_8bit");
      const idx = tier === "middle" ? 1 : 2;
      if (img) pCtx.drawImage(img, idx * 48, 0, 48, 48, 0, 0, 72, 72);
    }

    mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    const sx = mCanvas.width / world.width, sy = mCanvas.height / world.height;
    for (const b of window.GAME_CONFIG.biomes) {
      mCtx.fillStyle = b.bgColor;
      mCtx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy);
      mCtx.fillStyle = b.accentColor;
      mCtx.fillRect(b.heartX * sx - 3, b.heartY * sy - 3, 6, 6);
    }
    for (const t of world.tombs) {
      mCtx.fillStyle = t.opened ? "#777" : "#45f0df";
      mCtx.fillRect(t.x * sx - 3, t.y * sy - 3, 6, 6);
    }
    for (const e of enemies) {
      if (e.state === "DEAD") continue;
      mCtx.fillStyle = e.type === "tam_ma" ? "#ff0044" : (e.isAlpha ? "#ffd647" : "#b5281e");
      const dotSz = (e.type === "tam_ma" || e.isAlpha) ? 4 : 3;
      mCtx.fillRect(e.x * sx - dotSz / 2, e.y * sy - dotSz / 2, dotSz, dotSz);
    }
    mCtx.fillStyle = "#14100d";
    mCtx.fillRect(player.x * sx - 3, player.y * sy - 3, 6, 6);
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
      if (e === tamMaBoss || e.state === "DEAD") continue;
      const dx = e.x - tamMaArena.x;
      const dy = e.y - tamMaArena.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < tamMaArena.radius + 32) {
        e.x = tamMaArena.x + (dx / d) * (tamMaArena.radius + 34);
        e.y = tamMaArena.y + (dy / d) * (tamMaArena.radius + 34);
      }
    }
  }

  function update(dt) {
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) dom.saveToast?.classList.add("hidden");
    }

    if (gameState === "START") {
      elapsed += dt * 0.6;
      return;
    }
    if (gameState !== "PLAYING") return;

    elapsed += dt;
    const curBiome = world.getBiomeAt(player.x, player.y);
    player.inThunderBiome = (curBiome.id === "thunder");

    if (window.Audio8Bit) {
      window.Audio8Bit.setBiome(curBiome.id);
      window.Audio8Bit.setBossMode(!!(tamMaBoss && tamMaBoss.state !== "DEAD"));
      window.Audio8Bit.setCombatMode(!!forge.active);
    }

    if (meridian.active) {
      player.state = "MEDITATING";
      player.meditateCycle += dt * 5.8;
      meridian.update(dt);
      syncTouchUI();
      return;
    }

    world.updateWeather(dt, (msg, col) => addFloatText(player.x, player.y - 88, msg, col, 14));
    world.updateTombPulses(dt, player, (pulse) => {
      if (player.takeDamage(pulse.dmg, pulse.x, pulse.y)) {
        spawnParticles(player.x, player.y - 18, pulse.color, 16);
        addFloatText(player.x, player.y - 70, `-${pulse.dmg} Hộ Mộ Phản Kích!`, pulse.color, 13);
        if (player.hp <= 0) triggerReincarnation("Ngã xuống trước Hộ Mộ Trận Pháp!");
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
          }
        }
        tribulationRings.splice(i, 1);
      }
    }

    const input = getActiveDirectionalInput();

    const haz = world.getHazardAt(player.x, player.y);
    player.terrainSpeedMult = haz ? (haz.type === "poison" ? 0.65 : (haz.type === "ice" ? 1.24 : 1.0)) : 1.0;
    if (haz && (haz.type === "poison" || haz.type === "lava" || haz.type === "thunder")) {
      hazardTickTimer += dt;
      const interval = haz.type === "lava" ? 0.85 : (haz.type === "poison" ? 1.2 : 1.5);
      if (hazardTickTimer >= interval) {
        hazardTickTimer = 0;
        const dmg = haz.type === "lava" ? 9 : (haz.type === "thunder" ? 11 : 5);
        if (player.takeDamage(dmg, haz.x + haz.w * 0.5, haz.y + haz.h * 0.5)) {
          const msg = haz.type === "lava" ? `-${dmg} Thiêu đốt!` : (haz.type === "thunder" ? `-${dmg} Thiên Lôi!` : `-${dmg} Nhiễm Độc!`);
          const col = haz.type === "lava" ? "#ff5c1c" : (haz.type === "thunder" ? "#b85cff" : "#2e9e3e");
          addFloatText(player.x, player.y - 68, msg, col, 13);
          spawnParticles(player.x, player.y - 16, col, 8);
          if (player.hp <= 0) {
            triggerReincarnation("Tọa hóa trong tuyệt địa!");
            return;
          }
        }
      }
    } else {
      hazardTickTimer = 0;
    }

    player.update(dt, input);

    // Xử lý Trung Niên Chấn Khí Gom Trận & Lão Niên Kiếm Khí tầm xa
    if (player.pendingMiddlePulse) {
      player.pendingMiddlePulse = false;
      emitMiddleAgePullPulse();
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

    // Kiếm Linh Ô 3 Thức Tỉnh ở Nguyên Anh: Tự động phóng Phi Kiếm mỗi 1.75s vào quái gần nhất!
    if (player.hasAwakenedSpiritSword()) {
      player.spiritAutoTimer -= dt;
      if (player.spiritAutoTimer <= 0) {
        const nearest = enemies
          .filter(e => e.state !== "DEAD" && Math.hypot(e.x - player.x, e.y - player.y) <= 210)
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

    while (player.dustQueue.length > 0) {
      const d = player.dustQueue.shift();
      particles.push({
        x: d.x, y: d.y, vx: d.vx, vy: d.vy,
        sz: 3 + Math.floor(Math.random() * 3),
        color: curBiome.dustColor || "#dfd2b5",
        life: 0.28, maxLife: 0.28
      });
    }

    enforceTamMaArena();
    world.resolveCollisions(player, 16, forge);

    for (const obj of world.objects) obj.update(dt);
    for (let i = drops.length - 1; i >= 0; i--) {
      drops[i].update(dt, player, (d) => {
        if (window.Audio8Bit) window.Audio8Bit.play("pickup");
        if (d.hp) player.hp = Math.min(player.maxHp, player.hp + d.hp);
        if (d.qi) player.qi = Math.min(player.maxQi, player.qi + d.qi);
        if (d.exp) player.exp += d.exp;
        if (d.kind === "herb") inventory.herbs++;
        if (d.kind === "ore") inventory.ores++;
        if (d.kind === "monster_loot") {
          creditMonsterLoot({ quality: d.quality, item: d.name }, d.biomeId, d.bonusLife || 0);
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
        if (player.hp > 0 && !tamMaBoss) saveCurrentRun(true);
        addFloatText(player.x, player.y - 66, `+${d.name}`, d.color || "#0d8a81", 12);
      });
      if (drops[i].collected) drops.splice(i, 1);
    }

    if (player.lifespan <= 0) {
      triggerReincarnation("Thọ Nguyên đã cạn!");
      return;
    }

    // Cập nhật đường bay Kiếm Khí Lão Niên & Phi Kiếm Kiếm Linh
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
          const rHit = e.takeDamage(pr.damage, "thrust", 45, pr.elem !== "none" ? pr.elem : null);
          const vFrame = window.GAME_CONFIG.weaponBranches[pr.elem]?.vfxFrame ?? 0;
          spawnElementVfx(e.x, e.y - 18, vFrame);
          if (rHit) {
            addFloatText(e.x, e.y - 50, `${rHit.damage}✦`, pr.color, 12);
            if (rHit.killed) handleEnemyDeath(e, rHit);
          }
        }
      }
      if (pr.life <= 0) projectiles.splice(i, 1);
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
            const rHit = e.takeDamage(fs.damage, "thrust", 50, fs.elem);
            if (rHit) {
              addFloatText(e.x, e.y - 54, `${rHit.damage}!`, "#ffd647", 13);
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
        const res = enemy.takeDamage(dmg, null, 20, tag);
        if (res) {
          if (elems.has("fire")) spawnElementVfx(enemy.x, enemy.y - 20, 3);
          else if (elems.has("ice")) spawnElementVfx(enemy.x, enemy.y - 20, 2);
          else if (elems.has("wood")) spawnElementVfx(enemy.x, enemy.y - 20, 1);
          else spawnElementVfx(enemy.x, enemy.y - 20, 0);
          addFloatText(enemy.x, enemy.y - 48, `${res.damage}`, color, 12);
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
        // 55% quái hộ lò sẽ lao thẳng vào đập Lò Đồng (Nhóm 3.3)!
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
        if (isExtreme && player.extremeForgeStacks < 3) {
          player.extremeForgeStacks++;
          spawnElementVfx(forge.x, forge.y - 24, 3);
          addFloatText(player.x, player.y - 98, "🔥 CỰC HỎA TINH LUYỆN! (+10% ST Nguyên Tố Vĩnh Viễn)", "#d97a08", 15);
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
        }
      }
    );

    // Hitbox 4 hướng của người chơi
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
            addFloatText(obj.x, obj.y - 44, res.weakHit ? `${res.damage}! (Phá)` : `${res.damage}`, res.weakHit ? "#d97a12" : "#3a2e23", 12);
            if (res.destroyed && res.drop) {
              drops.push(new window.GroundDrop(obj.x, obj.y, res.drop));
            }
          }
        }
      }

      for (const t of world.tombs) {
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
            addFloatText(t.x, t.y - 74, "✦ Phong Ấn đã vỡ! Bấm [G] nhận Pháp Bảo & Tàn Quyển!", "#0d8a81", 14);
          } else {
            if (window.Audio8Bit) window.Audio8Bit.play("tomb_hit");
            // Phong ấn Cổ Mộ kích hoạt Hộ Mộ Trận Pháp phản kích!
            world.triggerTombCounter(t);
            addFloatText(t.x, t.y - 68, `-${hb.damage} Phong Ấn (Coi chừng Phản Kích!)`, "#229ca8", 12);
          }
        }
      }

      for (const e of enemies) {
        if (e.state === "DEAD" || player.hasHitSet.has(e)) continue;
        const hit = (e.x + e.config.radius > hb.x && e.x - e.config.radius < hb.x + hb.w &&
                     e.y + 6 > hb.y && e.y - e.config.radius * 1.75 < hb.y + hb.h);
        if (hit) {
          player.hasHitSet.add(e);
          const res = e.takeDamage(hb.damage, hb.attackType, hb.hitstop, mainElemTag);
          if (res) {
            e.applyKnockback(hb.dx, hb.dy, hb.knockback);
            const impX = e.x * 0.65 + hb.cx * 0.35;
            const impY = (e.y - 20) * 0.7 + hb.cy * 0.3;
            applyWeaponImpactAndElements(e, hb, impX, impY);

            if (window.Audio8Bit) {
              if (hb.isCrit || res.resistMult > 1) window.Audio8Bit.play("crit");
              else if (res.resistMult < 1) window.Audio8Bit.play("clang");
              else window.Audio8Bit.play("hitstop");
            }

            player.hitstopTimer = Math.max(player.hitstopTimer, hb.hitstop);
            triggerDirectionalShake(hb.dx, hb.dy, hb.shake, hb.hitstop + 55);
            spawnParticles(impX, impY, hb.isCrit ? "#ffd647" : "#45f0df", hb.isCrit ? 14 : 8);

            if (res.justCracked) {
              spawnParticles(e.x, e.y - 24, "#9e988e", 16);
              addFloatText(e.x, e.y - 70, "💥 NỨT GIÁP ĐÁ! (Bước 2: Đâm [K] lấy Hạch)", "#d97a12", 13);
            }
            if (res.enteredPhase2) {
              spawnParticles(e.x, e.y - 28, "#ff1e3c", 30);
              addFloatText(e.x, e.y - 88, "⚡ TÂM MA BẢN THỂ THỨC TỈNH PHA 2: HUYẾT KIẾP!", "#ff1e3c", 15);
            }

            let txt = `${res.damage}`;
            let col = "#1b140e";
            if (hb.isFinisher && hb.isCrit) { txt = `${res.damage}★ TAM THỨC BẠO!`; col = "#c95b0c"; }
            else if (hb.isCrit) { txt = `${res.damage}★ CHÍ MẠNG!`; col = "#b87409"; }
            else if (hb.isFinisher) { txt = `${res.damage}! (Tam Thức)`; col = "#0d6e66"; }
            else if (res.resistMult > 1) { txt = `${res.damage}! (Khắc Chế)`; col = "#c9221a"; }
            else if (res.resistMult < 1) { txt = `${res.damage} (Giáp Đá)`; col = "#544c43"; }

            addFloatText(e.x, e.y - 52, txt, col, 13);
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
      onTamMaSkillDetonate: (boss, sk) => {
        const vFrame = window.GAME_CONFIG.weaponBranches[sk.elem]?.vfxFrame ?? 3;
        spawnElementVfx(sk.x, sk.y - 14, vFrame);
        skillZones.push({ type: sk.elem, x: sk.x, y: sk.y, r: sk.r, life: 1.0, maxLife: 1.0 });
        if (window.Audio8Bit) window.Audio8Bit.play(`skill_${sk.elem}`);
        if (Math.hypot(player.x - sk.x, player.y - sk.y) <= sk.r) {
          const sDmg = Math.round(boss.attackDamage * 1.15);
          if (player.takeDamage(sDmg, sk.x, sk.y)) {
            addFloatText(player.x, player.y - 72, `-${sDmg} Huyết Ảnh Pháp Bảo!`, "#ff1e3c", 14);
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
              // Tâm Ma đánh trúng người chơi kèm hiệu ứng nguyên tố sao chép!
              if (attacker.type === "tam_ma" && attacker.copiedElements.length > 0) {
                const ce = attacker.copiedElements[0];
                const vf = window.GAME_CONFIG.weaponBranches[ce]?.vfxFrame ?? 3;
                spawnElementVfx(player.x, player.y - 18, vf);
              }
              const kdx = player.x - attacker.x;
              const kdy = player.y - attacker.y;
              const kd = Math.hypot(kdx, kdy) || 1;
              triggerDirectionalShake(kdx / kd, kdy / kd, 5.5, 145);
              addFloatText(player.x, player.y - 68, `-${dmg}`, "#c91c14", 14);
              if (player.hp <= 0) {
                if (tamMaBoss && tamMaBoss.state !== "DEAD") {
                  tamMaBoss.state = "DEAD";
                  tamMaBoss = null;
                  tamMaArena = null;
                  tribulationRings = [];
                  player.lifespan = Math.max(0, player.lifespan - 2);
                  player.hp = Math.round(player.maxHp * 0.6);
                  addFloatText(player.x, player.y - 80, "Bại dưới Tâm Ma! -2 năm Thọ Nguyên!", "#c91c14", 15);
                } else {
                  triggerReincarnation("Trọng thương tọa hóa!");
                }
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
            addFloatText(e.x, e.y - 68, "💫 HÀN BĂNG XÀ ĐÂM VÀO ĐÁ — CHOÁNG 2S!", "#1385b8", 13);
          }
        }
      }
    }
    resolveEnemySeparation();
    enforceTamMaArena();

    if (aliveNormal < 12) {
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
      f.y -= 28 * dt; f.life -= dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    autoSaveTimer += dt;
    if (autoSaveTimer >= 15) {
      autoSaveTimer = 0;
      if (player.hp > 0 && !tamMaBoss) saveCurrentRun(true);
    }

    const tx = Math.max(0, Math.min(world.width - canvas.width, player.x - canvas.width / 2));
    const ty = Math.max(0, Math.min(world.height - canvas.height, player.y - canvas.height / 2));
    camera.x += (tx - camera.x) * Math.min(1, dt * 8);
    camera.y += (ty - camera.y) * Math.min(1, dt * 8);
    if (camera.shakeTimer > 0) {
      camera.shakeTimer = Math.max(0, camera.shakeTimer - dt * 1000);
      camera.shakePhase += dt * 58;
      if (camera.shakeTimer <= 0) camera.shakeMag = 0;
    }

    updateHUD();
  }

  function handleEnemyDeath(enemy, res) {
    if (enemy.type === "tam_ma") {
      const wasAscension = !!enemy.isAscensionBoss;
      tamMaBoss = null;
      tamMaArena = null;
      tribulationRings = [];
      if (wasAscension) {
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

    player.exp += res.expReward;
    codex.monsters[enemy.type] = (codex.monsters[enemy.type] || 0) + 1;

    // Sinh thái Nhóm 2.1: Khi yêu thú ngã xuống gần Linh Sâm -> Linh Sâm hút máu hóa Huyết Sâm Vương!
    if (enemy.type !== "spirit_ginseng") {
      for (const other of enemies) {
        if (other.state !== "DEAD" && other.type === "spirit_ginseng" && !other.mutated) {
          if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= 210) {
            if (other.mutateIntoBloodGinseng()) {
              spawnParticles(other.x, other.y - 16, "#e6192e", 22);
              addFloatText(other.x, other.y - 56, "🩸 HÚT HUYẾT KHÍ → HUYẾT SÂM VƯƠNG!", "#c91428", 13);
            }
          }
        }
      }
    }

    const eb = world ? world.getBiomeAt(enemy.x, enemy.y) : null;
    const bId = eb ? eb.id : "wood";
    const qColor = res.loot.quality === "high" ? "#ffd647" : (res.loot.quality === "damaged" ? "#9e3b33" : "#3ce8c8");

    // Văng Chiến Lợi Phẩm Vật Lý nảy trên đất theo màu Phẩm Chất (Nhóm 2.3 = A)
    drops.push(new window.GroundDrop(enemy.x, enemy.y, {
      kind: "monster_loot",
      quality: res.loot.quality,
      name: res.loot.item,
      biomeId: bId,
      bonusLife: (res.mutated && res.loot.quality === "high") ? 2 : 0,
      color: qColor
    }));

    // Yêu Thú Đầu Đàn (Alpha) rớt chắc chắn thêm 1 Linh Tài Vùng + 1 Tinh Huyết Thủ Lĩnh!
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
        ctx.strokeStyle = "#45f0df";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, z.r * expand, z.r * 0.7 * expand, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Vòng cảnh báo Thiên Kiếp Lôi Phạt trong trận Độ Kiếp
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

    world.drawGround(ctx, elapsed, debugMode);
    arrays.draw(ctx, elapsed);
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
    for (const t of world.tombs) list.push({ y: t.y, draw: () => world.drawTomb(ctx, t, elapsed, debugMode) });
    if (forge.active) list.push({ y: forge.y, draw: () => forge.draw(ctx, player, elapsed) });
    for (const e of enemies) if (e.state !== "DEAD") list.push({ y: e.y, draw: () => e.draw(ctx, debugMode, player) });
    list.push({ y: player.y, draw: () => player.draw(ctx, debugMode, forceMed) });

    list.sort((a, b) => a.y - b.y);
    for (const item of list) item.draw();

    // Vẽ Kiếm Khí Lão Niên & Phi Kiếm Kiếm Linh Ô 3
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
        ctx.rotate(Math.PI * 0.75); // Mũi kiếm hướng thẳng xuống đất (PI/2 + PI/4)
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
    for (const f of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.font = `bold ${f.size}px monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
      ctx.restore();
    }

    ctx.restore();

    if (world.weather.activeType) {
      ctx.save();
      ctx.fillStyle = world.weather.activeType === "rain"
        ? "rgba(120, 235, 180, 0.35)"
        : "rgba(225, 248, 255, 0.55)";
      for (let i = 0; i < 28; i++) {
        const rx = ((i * 97 + elapsed * (world.weather.activeType === "rain" ? 180 : 95)) % canvas.width);
        const ry = ((i * 61 + elapsed * (world.weather.activeType === "rain" ? 360 : 140)) % canvas.height);
        if (world.weather.activeType === "rain") ctx.fillRect(rx, ry, 2, 10);
        else ctx.fillRect(rx, ry, 4, 4);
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

  window.__VKLD_APP__ = {
    getState: () => ({
      gameState,
      player,
      world,
      arrays,
      forge,
      meridian,
      enemies,
      drops,
      inventory,
      codex,
      particles,
      vfxList,
      floatTexts,
      skillZones,
      lightningBolts,
      projectiles,
      fallingSwords,
      tribulationRings,
      camera,
      debugMode,
      tamMaBoss,
      tamMaArena
    }),
    setDebugMode: (v) => { debugMode = !!v; },
    startNewGame,
    continueSavedGame,
    openPause,
    closePause,
    switchPauseTab,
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
    performPlayerDash,
    touch: window.TouchControls
  };

  window.Assets.loadAll(
    (loaded, total) => {
      document.getElementById("loading-text").textContent = `Đang tải họa đồ 8-bit... (${loaded}/${total})`;
    },
    () => {
      initFreshRun();
      meridian = new window.MeridianGame(
        (bonusLife) => {
          player.lifespan += bonusLife;
          player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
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
            if (gameState === "PLAYING") castRightClickSkill();
          },
          onUltimate: () => {
            if (gameState === "PLAYING") castUltimateVanKiem();
          },
          onFlagPlant: () => performPlantFlag(),
          onFlagCycle: () => performCycleFlag(),
          onFlagRecall: () => performRecallFlag(),
          onContextAction: (mode) => {
            if (mode === "start_forge") performStartForge();
            else if (mode === "suppress_forge") performSuppressForge();
            else if (mode === "interact") performWorldInteract();
          },
          onPause: () => togglePause()
        });
      }

      document.getElementById("loading-overlay").classList.add("hidden");
      gameState = "START";
      refreshStartScreen();
      document.getElementById("start-overlay").classList.remove("hidden");
      syncTouchUI();
      requestAnimationFrame(loop);
    }
  );
})();
