window.World = class World {
  constructor(initialMapId = "village") {
    this.width = window.GAME_CONFIG.mapWidth || 1600;
    this.height = window.GAME_CONFIG.mapHeight || 1200;
    this.currentMapId = "village";
    this.mapConfig = window.GAME_CONFIG.maps.village;
    this.mapCache = {}; // { [mapId]: { objects, hazards, villageBuildings } }
    this.objects = [];
    this.hazards = [];
    this.portals = [];
    this.villageBuildings = [];
    this.tombs = this.loadTombs();
    this.lastEvictedTomb = null;
    this.tombPulses = []; // Vòng Hộ Mộ Trận Pháp phản kích khi chém phá ấn
    this.weather = { timer: 68, activeType: null, activeLeft: 0, ambTimer: 0 };
    this.kyNgo = null; // { mapId, x, y, kind, title, timer, maxTimer }
    this.kyNgoCooldown = 38;
    this.sandboxForgeElem = "fire"; // 🧪 Nguyên tố Lò Thử Nghiệm (wood | ice | fire | thunder)

    this.loadMap(initialMapId);
  }

  isSandbox() {
    return this.currentMapId === "sandbox";
  }

  isTrial() {
    return this.currentMapId === "trial";
  }

  getCurrentMap() {
    return this.mapConfig || window.GAME_CONFIG.maps.village;
  }

  isSafeZone() {
    return !!this.getCurrentMap().isSafeZone;
  }

  getBiomeAt() {
    const cur = this.getCurrentMap();
    if (cur.isSandbox) {
      // Phòng Thử Nghiệm: Tâm Vùng Lò mượn thông số vùng nguyên tố đang chọn
      const elem = window.GAME_CONFIG.maps[this.sandboxForgeElem] ? this.sandboxForgeElem : "fire";
      const src = window.GAME_CONFIG.maps[elem];
      return {
        ...src,
        isSafeZone: false,
        isSandboxProxy: true,
        heartX: cur.heartX,
        heartY: cur.heartY,
        heartName: `Lò Thử Nghiệm (${src.shortName})`,
        forgeTime: cur.forgeTime || src.forgeTime,
        portals: []
      };
    }
    return cur;
  }

  loadTombs() {
    const scrollPool = ["thanHanh", "thienCong", "tuLinh"];
    const raw = window.SaveSystem.loadTombs();
    return raw.map((t, idx) => ({
      mapId: (t.mapId && window.GAME_CONFIG.maps[t.mapId]) ? t.mapId : "wood",
      x: Math.max(90, Math.min(this.width - 90, Math.round(t.x || 800))),
      y: Math.max(110, Math.min(this.height - 90, Math.round(t.y || 600))),
      weaponSlots: Array.isArray(t.weaponSlots) ? [...t.weaponSlots] : [],
      weaponRefineLv: Number(t.weaponRefineLv) || 0,
      extremeForgeStacks: Math.max(0, Math.min(3, Number(t.extremeForgeStacks) || 0)),
      realmIndex: t.realmIndex || 0,
      realmName: t.realmName || "Luyện Khí",
      lifeNum: t.lifeNum || 1,
      guardElem: t.guardElem || t.weaponSlots?.[0] || "wood",
      scrollId: t.scrollId || scrollPool[(t.lifeNum || idx) % scrollPool.length],
      scrollLevels: t.scrollLevels && typeof t.scrollLevels === "object" ? { ...t.scrollLevels } : null,
      equippedGear: Array.isArray(t.equippedGear) ? JSON.parse(JSON.stringify(t.equippedGear)) : [],
      opened: !!t.opened,
      sealHp: typeof t.sealHp === "number" ? t.sealHp : (t.opened ? 0 : 90),
      maxSealHp: typeof t.maxSealHp === "number" ? t.maxSealHp : 90
    }));
  }

  saveTombs() {
    window.SaveSystem.saveTombs(this.tombs);
  }

  getTombsInCurrentMap() {
    return this.tombs.filter(t => (t.mapId || "wood") === this.currentMapId);
  }

  addPastLifeTomb(x, y, weaponSlots, realmIndex, realmName, lifeNum, expEarned = 0, guardElem = "wood", mapId = null, extraData = null) {
    this.lastEvictedTomb = null;
    const refineLv = Number(extraData?.weaponRefineLv) || 0;
    const extremeForgeStacks = Math.max(0, Math.min(3, Number(extraData?.extremeForgeStacks) || 0));
    const scrollLevels = extraData?.scrollLevels ? { ...extraData.scrollLevels } : null;
    const equippedGear = Array.isArray(extraData?.equippedGear) ? JSON.parse(JSON.stringify(extraData.equippedGear)) : [];
    const hasLearnedScroll = scrollLevels && Object.values(scrollLevels).some(v => v > 0);
    if (weaponSlots.length === 0 && refineLv === 0 && extremeForgeStacks === 0 && !hasLearnedScroll && equippedGear.length === 0 && realmIndex === 0 && expEarned < 25) {
      return false;
    }
    let targetMap = (mapId && window.GAME_CONFIG.maps[mapId]) ? mapId : this.currentMapId;
    if (targetMap === "trial") targetMap = "village"; // Không chôn Cổ Mộ trong Bí Cảnh Vấn Đạo Đài
    const mCfg = window.GAME_CONFIG.maps[targetMap];
    let tx = Math.max(110, Math.min(this.width - 110, Math.round(x)));
    let ty = Math.max(120, Math.min(this.height - 110, Math.round(y)));
    if (mCfg) {
      const npcSpots = targetMap === "village" ? [[520, 428], [1080, 428], [520, 902], [1080, 902]] : [];
      const blds = targetMap === "village" ? this.buildVillageStructures() : [];
      const isBlockedTombSpot = (cx, cy) => {
        if (Math.hypot(cx - mCfg.spawnX, cy - mCfg.spawnY) < 68) return true;
        if (mCfg.shrineX && Math.hypot(cx - mCfg.shrineX, cy - mCfg.shrineY) < 88) return true;
        if (mCfg.alchemyX && Math.hypot(cx - mCfg.alchemyX, cy - mCfg.alchemyY) < 82) return true;
        if (mCfg.chestX && Math.hypot(cx - mCfg.chestX, cy - mCfg.chestY) < 82) return true;
        if (mCfg.trialX && Math.hypot(cx - mCfg.trialX, cy - mCfg.trialY) < 84) return true;
        if ((mCfg.portals || []).some(pt => Math.hypot(cx - pt.x, cy - pt.y) < 95)) return true;
        if (npcSpots.some(([nx, ny]) => Math.hypot(cx - nx, cy - ny) < 105)) return true;
        if (blds.some(b => Math.abs(cx - b.x) < b.w * 0.5 + 36 && Math.abs(cy - b.y) < b.h * 0.5 + 36)) return true;
        return false;
      };
      if (isBlockedTombSpot(tx, ty)) {
        let found = false;
        for (const rad of [110, 150, 195]) {
          for (let a = 0; a < 12; a++) {
            const ang = (a / 12) * Math.PI * 2;
            const cx = Math.max(110, Math.min(this.width - 110, Math.round(tx + Math.cos(ang) * rad)));
            const cy = Math.max(120, Math.min(this.height - 110, Math.round(ty + Math.sin(ang) * rad)));
            if (!isBlockedTombSpot(cx, cy)) {
              tx = cx;
              ty = cy;
              found = true;
              break;
            }
          }
          if (found) break;
        }
      }
    }
    const scrollPool = ["thanHanh", "thienCong", "tuLinh"];
    const scrollId = scrollPool[lifeNum % scrollPool.length];
    const maxSeal = 85 + realmIndex * 55;
    this.tombs.push({
      mapId: targetMap,
      x: tx,
      y: ty,
      weaponSlots: [...weaponSlots],
      weaponRefineLv: refineLv,
      extremeForgeStacks,
      realmIndex,
      realmName,
      lifeNum,
      guardElem: guardElem || weaponSlots[0] || "wood",
      scrollId,
      scrollLevels,
      equippedGear,
      opened: false,
      sealHp: maxSeal,
      maxSealHp: maxSeal
    });
    // Ưu tiên xóa Cổ Mộ ĐÃ MỞ trước để không làm mất Cổ Mộ chưa kịp khai quật (F2)
    while (this.tombs.length > 3) {
      const openedIdx = this.tombs.findIndex(tb => tb.opened);
      if (openedIdx !== -1) {
        this.tombs.splice(openedIdx, 1);
      } else {
        this.lastEvictedTomb = this.tombs.shift() || null;
      }
    }
    if (!extraData?.deferSave) this.saveTombs();
    return true;
  }

  buildHazardsForMap(mapId) {
    if (mapId === "sandbox") {
      return window.World.SANDBOX_HAZARDS.map(h => new window.HazardZone(h.type, h.x, h.y, h.w, h.h));
    }
    if (mapId === "trial") {
      return [];
    }
    if (mapId === "wood") {
      return [
        new window.HazardZone("poison", 240, 260, 260, 120),
        new window.HazardZone("poison", 1060, 320, 240, 110),
        new window.HazardZone("poison", 340, 790, 250, 110)
      ];
    }
    if (mapId === "ice") {
      return [
        new window.HazardZone("ice", 340, 220, 260, 120),
        new window.HazardZone("ice", 1040, 310, 250, 125),
        new window.HazardZone("ice", 980, 820, 270, 115)
      ];
    }
    if (mapId === "fire") {
      return [
        new window.HazardZone("lava", 260, 280, 300, 44),
        new window.HazardZone("lava", 960, 300, 280, 42),
        new window.HazardZone("lava", 420, 860, 340, 46)
      ];
    }
    if (mapId === "thunder") {
      return [
        new window.HazardZone("thunder", 270, 320, 250, 120),
        new window.HazardZone("thunder", 1070, 360, 250, 120),
        new window.HazardZone("thunder", 560, 860, 270, 115)
      ];
    }
    return [];
  }

  buildVillageStructures() {
    // 4 Đình / Nhà Gỗ cổ phong nằm 4 góc quảng trường Làng Tán Tu (có collider cứng)
    return [
      { id: "house_nw", x: 520, y: 360, w: 124, h: 74, roofColor: "#6d3b22", wallColor: "#e6d5b2", title: "Tàng Kinh Các" },
      { id: "house_ne", x: 1080, y: 360, w: 124, h: 74, roofColor: "#365446", wallColor: "#e6d5b2", title: "Dược Đường" },
      { id: "house_sw", x: 520, y: 840, w: 124, h: 74, roofColor: "#5e3e28", wallColor: "#e6d5b2", title: "Luyện Khí Đường" },
      { id: "house_se", x: 1080, y: 840, w: 124, h: 74, roofColor: "#464259", wallColor: "#e6d5b2", title: "Nghị Sự Đình" }
    ];
  }

  buildObjectsForMap(mapId, hazards, buildings) {
    const objs = [];
    const cfg = window.GAME_CONFIG.maps[mapId];
    if (!cfg) return objs;

    if (mapId === "sandbox") {
      for (const slot of window.World.SANDBOX_OBJECT_SLOTS) {
        objs.push(new window.WorldObject(slot.kind, slot.x, slot.y, "sandbox"));
      }
      return objs;
    }

    if (mapId === "trial") {
      // 4 trụ Lôi Hỏa Bát Quái bốn góc đài thí luyện
      const pillars = [
        ["thunder_obelisk", 480, 360],
        ["magma_pillar",    1120, 360],
        ["magma_pillar",    480, 840],
        ["thunder_obelisk", 1120, 840]
      ];
      for (const [k, px, py] of pillars) {
        const ob = new window.WorldObject(k, px, py, "trial");
        ob.destructible = false;
        objs.push(ob);
      }
      return objs;
    }

    if (mapId === "village") {
      const treeSpots = [
        [290, 210], [410, 200], [640, 220], [960, 220], [1190, 200], [1320, 220],
        [260, 410], [340, 460], [1260, 450], [1350, 400],
        [260, 770], [350, 750], [1250, 750], [1340, 780],
        [300, 990], [440, 1000], [650, 980], [950, 980], [1170, 1000], [1310, 985]
      ];
      for (const [tx, ty] of treeSpots) {
        const tree = new window.WorldObject("tree", tx, ty, "village");
        tree.destructible = false;
        objs.push(tree);
      }
      return objs;
    }

    const biomeKinds = {
      wood:    ["tree", "tree", "rock", "herb", "herb", "ore", "crate"],
      ice:     ["ice_crystal", "ice_crystal", "rock", "ore", "herb", "crate"],
      fire:    ["magma_pillar", "magma_pillar", "rock", "ore", "herb", "crate"],
      thunder: ["thunder_obelisk", "thunder_obelisk", "rock", "ore", "herb", "crate"]
    };
    const pool = biomeKinds[mapId] || biomeKinds.wood;
    const portals = cfg.portals || [];

    let placed = 0;
    let attempts = 0;
    while (placed < 28 && attempts < 360) {
      attempts++;
      const px = 110 + Math.random() * (this.width - 220);
      const py = 110 + Math.random() * (this.height - 220);
      if (cfg.heartX && Math.hypot(px - cfg.heartX, py - cfg.heartY) < 175) continue;
      if (Math.hypot(px - cfg.spawnX, py - cfg.spawnY) < 130) continue;
      if (portals.some(pt => Math.hypot(px - pt.x, py - pt.y) < 135)) continue;
      if (hazards.some(h => h.contains(px, py))) continue;
      if (objs.some(o => Math.hypot(o.x - px, o.y - py) < 92)) continue;

      const kind = pool[placed % pool.length];
      objs.push(new window.WorldObject(kind, px, py, mapId));
      placed++;
    }
    return objs;
  }

  ensureMapData(mapId) {
    const id = window.GAME_CONFIG.maps[mapId] ? mapId : "village";
    if (!this.mapCache[id]) {
      const hazards = this.buildHazardsForMap(id);
      const buildings = id === "village" ? this.buildVillageStructures() : [];
      const objects = this.buildObjectsForMap(id, hazards, buildings);
      this.mapCache[id] = { objects, hazards, buildings };
    }
    return this.mapCache[id];
  }

  resetSandboxObjects() {
    const entry = this.ensureMapData("sandbox");
    entry.objects = this.buildObjectsForMap("sandbox", entry.hazards, []);
    if (this.currentMapId === "sandbox") this.objects = entry.objects;
    return entry.objects.length;
  }

  // 🧪 Đổi thời tiết thủ công trong Phòng Thử Nghiệm
  setSandboxWeather(type) {
    const mapped = type === "rain" ? "spirit_rain" : type;
    if (!["spirit_rain", "blizzard", "magma_surge", "thunder_storm"].includes(mapped)) {
      this.weather.activeType = null;
      this.weather.activeLeft = 0;
      return null;
    }
    this.weather.activeType = mapped;
    this.weather.activeLeft = 30;
    this.weather.ambTimer = 0.2;
    const spot = this.findClearSpot(700, 520, 260, 260, 30);
    if (spot) {
      const spawnKind = mapped === "spirit_rain" ? "herb" : (mapped === "blizzard" ? "ice_crystal" : "ore");
      this.objects.push(new window.WorldObject(spawnKind, spot.x, spot.y, this.currentMapId));
    }
    return mapped;
  }

  loadMap(mapId) {
    const id = window.GAME_CONFIG.maps[mapId] ? mapId : "village";
    const data = this.ensureMapData(id);
    this.currentMapId = id;
    this.mapConfig = window.GAME_CONFIG.maps[id];
    this.width = this.mapConfig.w || 1600;
    this.height = this.mapConfig.h || 1200;
    this.objects = data.objects;
    this.hazards = data.hazards;
    this.villageBuildings = data.buildings || [];
    this.portals = this.mapConfig.portals || [];
    this.tombPulses = [];
    if (id === "village" || id === "trial") {
      this.weather.activeType = null;
      this.weather.activeLeft = 0;
    }
    return this.mapConfig;
  }

  exportAllMapObjects() {
    const out = {};
    for (const [mId, data] of Object.entries(this.mapCache)) {
      if (mId === "village" || mId === "sandbox" || mId === "trial") continue;
      out[mId] = data.objects.map(o => ({
        kind: o.kind,
        x: Math.round(o.x),
        y: Math.round(o.y),
        biomeId: o.biomeId,
        hp: o.hp,
        alive: o.alive,
        respawnTimer: o.respawnTimer ? Math.round(o.respawnTimer) : 0
      }));
    }
    return out;
  }

  restoreSavedMapObjects(mapObjects) {
    if (!mapObjects || typeof mapObjects !== "object") return;
    for (const [mId, list] of Object.entries(mapObjects)) {
      if (!window.GAME_CONFIG.maps[mId] || mId === "village" || mId === "sandbox" || mId === "trial" || !Array.isArray(list)) continue;
      const entry = this.ensureMapData(mId);
      entry.objects = list.map(s => {
        const obj = new window.WorldObject(s.kind, s.x, s.y, s.biomeId || mId);
        obj.hp = typeof s.hp === "number" ? s.hp : obj.maxHp;
        obj.alive = s.alive !== false;
        if (!obj.alive) {
          obj.respawnTimer = (typeof s.respawnTimer === "number" && s.respawnTimer > 0) ? s.respawnTimer : 120;
        }
        return obj;
      });
      if (this.currentMapId === mId) {
        this.objects = entry.objects;
      }
    }
  }

  getPortalAt(x, y) {
    for (const pt of this.portals) {
      if (Math.hypot(x - pt.x, y - pt.y) <= (pt.radius || 50)) {
        return pt;
      }
    }
    return null;
  }

  isNearHealingShrine(x, y) {
    if (this.currentMapId !== "village" && this.currentMapId !== "sandbox") return false;
    const cfg = this.mapConfig;
    return Math.hypot(x - cfg.shrineX, y - cfg.shrineY) <= 95;
  }

  isNearVillageAlchemy(x, y) {
    if (this.currentMapId !== "village" && this.currentMapId !== "sandbox") return false;
    const cfg = this.mapConfig;
    return !!cfg.alchemyX && Math.hypot(x - cfg.alchemyX, y - cfg.alchemyY) <= 84;
  }

  isNearStorageChest(x, y) {
    if (this.currentMapId !== "village" && this.currentMapId !== "sandbox") return false;
    const cfg = this.mapConfig;
    return !!cfg.chestX && Math.hypot(x - cfg.chestX, y - cfg.chestY) <= 84;
  }

  isNearTrialAltar(x, y) {
    if (this.currentMapId !== "village") return false;
    const cfg = this.mapConfig;
    return !!cfg.trialX && Math.hypot(x - cfg.trialX, y - cfg.trialY) <= 84;
  }

  isNearKyNgo(x, y) {
    if (!this.kyNgo || this.kyNgo.mapId !== this.currentMapId) return false;
    return Math.hypot(x - this.kyNgo.x, y - this.kyNgo.y) <= 85;
  }

  drawStorageChestAt(ctx, cx, cy, time, label = "📦 Rương Linh Khố [G]") {
    if (!cx || !cy) return;
    const glow = 0.25 + Math.sin(time * 3.8) * 0.1;
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.fillStyle = `rgba(255, 214, 71, ${glow.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, -4, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(18, 13, 9, 0.34)";
    ctx.fillRect(-24, 4, 48, 9);
    ctx.fillStyle = "#5c3419";
    ctx.fillRect(-22, -22, 44, 28);
    ctx.strokeStyle = "#1b140e";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-22, -22, 44, 28);
    ctx.fillStyle = "#7a4622";
    ctx.fillRect(-24, -30, 48, 11);
    ctx.strokeRect(-24, -30, 48, 11);
    ctx.fillStyle = "#e8a825";
    ctx.fillRect(-16, -30, 5, 36);
    ctx.fillRect(11, -30, 5, 36);
    ctx.fillRect(-24, -20, 48, 4);
    ctx.fillStyle = "#1b140e";
    ctx.fillRect(-6, -23, 12, 12);
    ctx.fillStyle = "#45f0df";
    ctx.fillRect(-4, -21, 8, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -19, 3, 3);
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#4f2c06";
    ctx.fillText(label, 0, 26);
    ctx.restore();
  }

  triggerTombCounter(tomb) {
    if (!tomb || tomb.opened || tomb.sealHp <= 0) return;
    const colors = { wood: "#3bd655", ice: "#4de3ff", fire: "#ff7426", thunder: "#c26bff" };
    this.tombPulses.push({
      x: tomb.x,
      y: tomb.y - 10,
      radius: 92,
      elem: tomb.guardElem || "wood",
      color: colors[tomb.guardElem] || "#45f0df",
      timer: 0.68,
      maxTimer: 0.68,
      dmg: 14 + (tomb.realmIndex || 0) * 6
    });
    if (window.Audio8Bit) window.Audio8Bit.play("tomb_counter");
  }

  updateTombPulses(dt, player, onCounterHit) {
    for (let i = this.tombPulses.length - 1; i >= 0; i--) {
      const p = this.tombPulses[i];
      p.timer -= dt;
      if (p.timer <= 0) {
        const dist = Math.hypot(player.x - p.x, player.y - p.y);
        if (dist <= p.radius && onCounterHit) {
          onCounterHit(p);
        }
        this.tombPulses.splice(i, 1);
      }
    }
  }

  // Thời tiết chuẩn Nguyên Tố riêng cho từng Vùng (F15)
  updateWeather(dt, onWeatherEvent) {
    if (this.isSafeZone() || this.isTrial()) {
      this.weather.activeType = null;
      return;
    }
    if (this.isSandbox() && this.weather.activeLeft <= 0) {
      this.weather.activeType = null;
      return;
    }
    if (this.weather.activeLeft > 0) {
      this.weather.activeLeft -= dt;
      this.weather.ambTimer = (this.weather.ambTimer || 0) - dt;
      if (this.weather.ambTimer <= 0) {
        this.weather.ambTimer = (this.weather.activeType === "spirit_rain" || this.weather.activeType === "rain") ? 0.55 : 1.1;
        if (window.Audio8Bit) window.Audio8Bit.playWeatherAmbience(this.weather.activeType);
      }
      if (this.weather.activeLeft <= 0) {
        this.weather.activeType = null;
      }
      return;
    }
    this.weather.timer -= dt;
    if (this.weather.timer <= 0) {
      this.weather.timer = 78;
      const weatherByMap = {
        wood: "spirit_rain",
        ice: "blizzard",
        fire: "magma_surge",
        thunder: "thunder_storm"
      };
      this.weather.activeType = weatherByMap[this.currentMapId] || "spirit_rain";
      this.weather.activeLeft = 20;
      this.weather.ambTimer = 0.2;

      const spot = this.findClearSpot(140, 140, this.width - 280, this.height - 280, 36);
      if (this.weather.activeType === "spirit_rain") {
        if (spot && this.objects.filter(o => o.alive).length < 36) {
          this.objects.push(new window.WorldObject("herb", spot.x, spot.y, this.currentMapId));
        }
        if (onWeatherEvent) onWeatherEvent("🌧 Mưa Rừng Linh Vũ! Linh Thảo nảy mầm quanh đây!", "#2e9e4f");
      } else if (this.weather.activeType === "blizzard") {
        if (spot && this.objects.filter(o => o.alive).length < 36) {
          this.objects.push(new window.WorldObject("ice_crystal", spot.x, spot.y, this.currentMapId));
        }
        if (onWeatherEvent) onWeatherEvent("❄ Hàn Triều Bão Tuyết! Hàn Tinh Thạch kết tụ!", "#3aa6d9");
      } else if (this.weather.activeType === "magma_surge") {
        if (spot && this.objects.filter(o => o.alive).length < 36) {
          this.objects.push(new window.WorldObject("ore", spot.x, spot.y, this.currentMapId));
        }
        if (onWeatherEvent) onWeatherEvent("🔥 Địa Hỏa Lưu Tinh! Lộ Quặng Thiên Tinh & -15% TG Luyện Khí!", "#e85d1a");
      } else if (this.weather.activeType === "thunder_storm") {
        if (spot && this.objects.filter(o => o.alive).length < 36) {
          this.objects.push(new window.WorldObject("ore", spot.x, spot.y, this.currentMapId));
        }
        if (onWeatherEvent) onWeatherEvent("⚡ Thiên Lôi Tụ Khí! +20% Uy Lực Lôi Hệ & lộ Quặng Lôi Tinh!", "#b85cff");
      }
    }
  }

  // Kỳ Ngộ Linh Mạch động tại 4 vùng săn bắt (F15)
  updateKyNgo(dt, onAnnounce) {
    if (this.kyNgo) {
      this.kyNgo.timer -= dt;
      if (this.kyNgo.timer <= 0) {
        this.kyNgo = null;
      }
      return;
    }
    if (this.isSafeZone() || this.isSandbox() || this.isTrial()) return;
    this.kyNgoCooldown -= dt;
    if (this.kyNgoCooldown <= 0) {
      this.kyNgoCooldown = 62;
      const spot = this.findClearSpot(200, 200, this.width - 400, this.height - 400, 42);
      const isSpring = Math.random() < 0.5;
      this.kyNgo = {
        mapId: this.currentMapId,
        x: Math.round(spot.x),
        y: Math.round(spot.y),
        kind: isSpring ? "spirit_spring" : "treasure_vein",
        title: isSpring ? "✨ Tuyền Nhãn Linh Mạch" : "💎 Kỳ Ngộ Bảo Khoáng",
        timer: 45,
        maxTimer: 45
      };
      if (onAnnounce) {
        onAnnounce(`✦ KỲ NGỘ XUẤT HIỆN: ${this.kyNgo.title} (45s — Tới bấm [G] thu hoạch)!`, "#ffd647");
      }
    }
  }

  isPositionClear(x, y, radius = 26, avoidHazards = true) {
    if (x < 60 || x > this.width - 60 || y < 65 || y > this.height - 60) return false;
    if (avoidHazards && this.hazards.some(h => h.contains(x, y))) return false;
    if (this.portals.some(pt => Math.hypot(pt.x - x, pt.y - y) < 110)) return false;
    for (const o of this.objects) {
      if (!o.alive || !o.solid) continue;
      if (Math.hypot(o.x - x, o.y - y) < o.colRadius + radius + 8) return false;
    }
    for (const b of this.villageBuildings) {
      if (Math.abs(x - b.x) < b.w * 0.5 + radius && Math.abs(y - b.y) < b.h * 0.5 + radius) return false;
    }
    for (const t of this.getTombsInCurrentMap()) {
      if (Math.hypot(t.x - x, t.y - y) < 28 + radius) return false;
    }
    return true;
  }

  findClearSpot(rx, ry, rw, rh, radius = 26) {
    for (let i = 0; i < 40; i++) {
      const px = rx + Math.random() * rw;
      const py = ry + Math.random() * rh;
      if (this.isPositionClear(px, py, radius, true)) return { x: px, y: py };
    }
    return { x: rx + rw * 0.5, y: ry + rh * 0.5 };
  }

  resolveCollisions(entity, entityRadius = 16, forge = null) {
    let hitSolid = false;
    for (const obj of this.objects) {
      if (!obj.alive || !obj.solid || obj.colRadius <= 0) continue;
      if (this.pushOut(entity, entityRadius, obj.x, obj.y, obj.colRadius)) hitSolid = true;
    }
    for (const b of this.villageBuildings) {
      if (this.pushOutRect(entity, entityRadius, b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h)) hitSolid = true;
    }
    for (const t of this.getTombsInCurrentMap()) {
      if (this.pushOut(entity, entityRadius, t.x, t.y, 24)) hitSolid = true;
    }
    if (forge && forge.active) {
      if (this.pushOut(entity, entityRadius, forge.x, forge.y, 26)) hitSolid = true;
    }
    entity.x = Math.max(36, Math.min(this.width - 36, entity.x));
    entity.y = Math.max(48, Math.min(this.height - 30, entity.y));
    return hitSolid;
  }

  pushOut(entity, r1, ox, oy, r2) {
    const dx = entity.x - ox;
    const dy = entity.y - oy;
    const minDist = r1 + r2;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = minDist - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
      return true;
    }
    return false;
  }

  pushOutRect(entity, r, rx, ry, rw, rh) {
    const cx = Math.max(rx, Math.min(rx + rw, entity.x));
    const cy = Math.max(ry, Math.min(ry + rh, entity.y));
    const dx = entity.x - cx;
    const dy = entity.y - cy;
    const dSq = dx * dx + dy * dy;
    if (dSq < r * r) {
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const overlap = r - d;
        const nx = dx / d;
        const ny = dy / d;
        entity.x += nx * overlap;
        entity.y += ny * overlap;
        // Trượt góc mượt (corner-slide) khi nhân vật quẹt sát mép công trình
        if (Math.abs(nx) > 0.25 && Math.abs(ny) > 0.25 && (entity.vx || entity.vy)) {
          const slide = Math.min(2.4, overlap * 0.45);
          entity.x += Math.sign(nx) * slide * 0.35;
          entity.y += Math.sign(ny) * slide * 0.35;
        }
      } else {
        entity.y = ry + rh + r;
      }
      return true;
    }
    return false;
  }

  getHazardAt(x, y) {
    for (const h of this.hazards) {
      if (h.contains(x, y)) return h;
    }
    return null;
  }

  drawVillageScenery(ctx, time) {
    const cfg = this.mapConfig;

    // 1. Bốn con đường lát đá cổ phong nối Quảng Trường Làng ra 4 Cổng + Lối rẽ vào 4 Công Trình Tứ Đường
    ctx.fillStyle = "#c2b598";
    ctx.fillRect(472, 396, 96, 158);  // Lối vào Tàng Kinh Các
    ctx.fillRect(1032, 396, 96, 158); // Lối vào Dược Đường
    ctx.fillRect(472, 646, 96, 290);  // Lối vào Luyện Khí Đường
    ctx.fillRect(1032, 646, 96, 290); // Lối vào Nghị Sự Đình
    ctx.strokeStyle = "#7a6c54";
    ctx.lineWidth = 2;
    ctx.strokeRect(472, 396, 96, 158);
    ctx.strokeRect(1032, 396, 96, 158);
    ctx.strokeRect(472, 646, 96, 290);
    ctx.strokeRect(1032, 646, 96, 290);

    ctx.fillStyle = "#b8ab8e";
    ctx.fillRect(752, 110, 96, 980);  // Bắc - Nam
    ctx.fillRect(125, 552, 1350, 96); // Tây - Đông

    // Viền đá đường đi
    ctx.strokeStyle = "#6e614a";
    ctx.lineWidth = 3;
    ctx.strokeRect(752, 110, 96, 980);
    ctx.strokeRect(125, 552, 1350, 96);

    // Gạch lát đá đều 8-bit trên đường
    ctx.fillStyle = "rgba(85, 72, 52, 0.14)";
    for (let y = 130; y < 1070; y += 36) ctx.fillRect(764, y, 72, 16);
    for (let x = 145; x < 1450; x += 36) ctx.fillRect(x, 564, 16, 72);

    // 2. Quảng trường trung tâm hình bát giác / vuông bo viền quanh Đài Hồi Nguyên
    ctx.fillStyle = "#cfc3a4";
    ctx.fillRect(610, 445, 380, 260);
    ctx.strokeStyle = "#5c4d36";
    ctx.lineWidth = 4;
    ctx.strokeRect(610, 445, 380, 260);
    ctx.strokeStyle = "rgba(255, 248, 224, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(618, 453, 364, 244);

    // 3. Đài Hồi Nguyên trung tâm (800, 560) — hồi 100% HP & Khí
    const pulse = 0.72 + Math.sin(time * 3.5) * 0.28;
    ctx.save();
    ctx.translate(cfg.shrineX, cfg.shrineY);
    ctx.fillStyle = "rgba(38, 201, 186, 0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1c9c90";
    ctx.lineWidth = 3;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, 62 + Math.sin(time * 4) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Bệ đá Bát Quái 8-bit
    ctx.fillStyle = "#8a8274";
    ctx.fillRect(-34, -22, 68, 44);
    ctx.strokeStyle = "#1b140e";
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -22, 68, 44);
    ctx.fillStyle = "#45f0df";
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b5c55";
    ctx.fillText("✦ ĐÀI HỒI NGUYÊN (Hồi 100% HP & Khí)", 0, 54);
    ctx.restore();

    // 4. Lò Đan Làng (640, 555) — bấm [G] mở nhanh Đan Lô
    ctx.save();
    ctx.translate(cfg.alchemyX, cfg.alchemyY);
    ctx.fillStyle = "rgba(18, 13, 9, 0.28)";
    ctx.fillRect(-24, 6, 48, 10);
    const furnImg = window.Assets.get("furnace_gold") || window.Assets.get("furnace_start");
    if (furnImg) {
      ctx.drawImage(furnImg, -28, -44, 56, 56);
    } else {
      ctx.fillStyle = "#b87c14";
      ctx.fillRect(-18, -26, 36, 32);
    }
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#5c3308";
    ctx.fillText("⚗ Lò Đan Làng [G]", 0, 28);
    ctx.restore();

    // 4B. Rương Linh Khố Truyền Gia (960, 555) — bấm [G] mở Hành Trang ↔ Rương Đồ 40 Ô
    this.drawStorageChestAt(ctx, cfg.chestX, cfg.chestY, time, "📦 Rương Linh Khố [G]");

    // 4C. Bia Cửu Trọng Vấn Đạo Đài (800, 468) — bấm [G] mở Bí Cảnh Thí Luyện 9+ Tầng (F9)
    if (cfg.trialX && cfg.trialY) {
      const tGlow = 0.28 + Math.sin(time * 4.2) * 0.12;
      ctx.save();
      ctx.translate(cfg.trialX, cfg.trialY);
      ctx.fillStyle = `rgba(184, 92, 255, ${tGlow.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, -4, 42, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Đế đá Bát Quái & Thạch Bi Tử Kim
      ctx.fillStyle = "#3a2d4f";
      ctx.fillRect(-26, -8, 52, 16);
      ctx.strokeStyle = "#1b140e";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-26, -8, 52, 16);
      ctx.fillStyle = "#523878";
      ctx.fillRect(-16, -44, 32, 38);
      ctx.strokeRect(-16, -44, 32, 38);
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -40, 24, 30);
      ctx.fillStyle = "#ffd647";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText("道", 0, -21);
      ctx.font = "bold 11px monospace";
      ctx.fillStyle = "#4c1b7a";
      ctx.fillText("🏯 Cửu Trọng Vấn Đạo Đài [G]", 0, 24);
      ctx.restore();
    }

    // 5. 4 Nhà Gỗ / Đình Làng 8-bit cổ phong
    for (const b of this.villageBuildings) {
      ctx.save();
      const x0 = b.x - b.w * 0.5;
      const y0 = b.y - b.h * 0.5;
      // Bóng đổ
      ctx.fillStyle = "rgba(20, 14, 10, 0.25)";
      ctx.fillRect(x0 + 6, y0 + 8, b.w, b.h);
      // Thân nhà gỗ giấy dó
      ctx.fillStyle = b.wallColor;
      ctx.fillRect(x0, y0 + 18, b.w, b.h - 18);
      ctx.strokeStyle = "#1b140e";
      ctx.lineWidth = 3;
      ctx.strokeRect(x0, y0 + 18, b.w, b.h - 18);
      // Cửa gỗ
      ctx.fillStyle = "#5c391e";
      ctx.fillRect(b.x - 14, y0 + b.h - 26, 28, 26);
      ctx.strokeRect(b.x - 14, y0 + b.h - 26, 28, 26);
      // Mái ngói âm dương 8-bit
      ctx.fillStyle = b.roofColor;
      ctx.beginPath();
      ctx.moveTo(x0 - 12, y0 + 22);
      ctx.lineTo(b.x, y0 - 16);
      ctx.lineTo(x0 + b.w + 12, y0 + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Biển gỗ tên đình
      ctx.fillStyle = "#1b140e";
      ctx.fillRect(b.x - 46, y0 - 34, 92, 16);
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd647";
      ctx.fillText(b.title, b.x, y0 - 22);
      ctx.restore();
    }
  }

  drawSandboxScenery(ctx, time) {
    const cfg = this.mapConfig;
    const zone = (x, y, w, h, title, color) => {
      ctx.save();
      ctx.fillStyle = "rgba(255, 248, 228, 0.28)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
      ctx.font = "bold 13px monospace";
      const tw = ctx.measureText(title).width + 20;
      ctx.fillStyle = "rgba(27, 20, 14, 0.9)";
      ctx.fillRect(x + 10, y - 12, tw, 22);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 10, y - 12, tw, 22);
      ctx.fillStyle = "#fff5dc";
      ctx.textAlign = "left";
      ctx.fillText(title, x + 20, y + 4);
      ctx.restore();
    };

    zone(110, 190, 520, 360, "KHU 1 · 8 VẬT THỂ (phá / hái / va chạm)", "#8a6b2e");
    zone(900, 190, 630, 360, "KHU 2 · 4 ĐỊA HÌNH & BẪY", "#7a32b8");
    zone(330, 585, 900, 175, "KHU 3 · HỒI PHỤC · ĐAN LÔ · LÒ LUYỆN KHÍ", "#1c9c90");
    zone(300, 830, 1000, 300, "KHU 4 · ĐẤU TRƯỜNG YÊU THÚ & BOSS (Triệu hồi qua Bảng F2)", "#c93112");

    // Nhãn dưới từng ô vật thể (giữ nguyên kể cả khi vật thể đã bị phá)
    ctx.save();
    ctx.textAlign = "center";
    for (const slot of window.World.SANDBOX_OBJECT_SLOTS) {
      ctx.fillStyle = "rgba(27, 20, 14, 0.12)";
      ctx.fillRect(slot.x - 46, slot.y - 4, 92, 12);
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = "#2a1e12";
      ctx.fillText(slot.label, slot.x, slot.y + 24);
      ctx.font = "9px monospace";
      ctx.fillStyle = "#6b5233";
      ctx.fillText(slot.hint, slot.x, slot.y + 36);
    }
    for (const h of window.World.SANDBOX_HAZARDS) {
      ctx.font = "bold 11px monospace";
      ctx.fillStyle = "#1b140e";
      ctx.fillText(h.label, h.x + h.w / 2, h.y - 6);
    }
    ctx.restore();

    // Đài Hồi Nguyên thu nhỏ
    const pulse = 0.72 + Math.sin(time * 3.5) * 0.28;
    ctx.save();
    ctx.translate(cfg.shrineX, cfg.shrineY);
    ctx.fillStyle = "rgba(38, 201, 186, 0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1c9c90";
    ctx.lineWidth = 3;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, 54 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#8a8274";
    ctx.fillRect(-26, -16, 52, 32);
    ctx.strokeStyle = "#1b140e";
    ctx.strokeRect(-26, -16, 52, 32);
    ctx.fillStyle = "#45f0df";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#0b5c55";
    ctx.fillText("✦ Đài Hồi Nguyên", 0, 46);
    ctx.restore();

    // Đan Lô thử nghiệm [G]
    ctx.save();
    ctx.translate(cfg.alchemyX, cfg.alchemyY);
    ctx.fillStyle = "rgba(18, 13, 9, 0.28)";
    ctx.fillRect(-24, 6, 48, 10);
    const furnImg = window.Assets.get("furnace_gold") || window.Assets.get("furnace_start");
    if (furnImg) ctx.drawImage(furnImg, -28, -44, 56, 56);
    else {
      ctx.fillStyle = "#b87c14";
      ctx.fillRect(-18, -26, 36, 32);
    }
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#5c3308";
    ctx.fillText("⚗ Đan Lô [G]", 0, 28);
    ctx.restore();

    // Rương Linh Khố trong Phòng Thử Nghiệm
    this.drawStorageChestAt(ctx, cfg.chestX, cfg.chestY, time, "📦 Rương Linh Khố [G]");

    // Bia đá trung tâm
    ctx.save();
    ctx.translate(800, 600);
    ctx.fillStyle = "#6e6558";
    ctx.fillRect(-92, -26, 184, 30);
    ctx.strokeStyle = "#1b140e";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-92, -26, 184, 30);
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText("🧪 PHÒNG THỬ NGHIỆM · [F2] Bảng", 0, -7);
    ctx.restore();
  }

  drawPortals(ctx, time) {
    for (const pt of this.portals) {
      const pulse = 0.72 + Math.sin(time * 4.5) * 0.28;
      ctx.save();
      ctx.translate(pt.x, pt.y);

      // Vòng sáng Cổng Truyền Tống 8-bit
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = 0.20 + pulse * 0.14;
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.radius, pt.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.radius - 4, (pt.radius - 4) * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Hai trụ đá cổng cổ phong
      ctx.fillStyle = "#4d4339";
      ctx.strokeStyle = "#1b140e";
      ctx.lineWidth = 2.5;
      ctx.fillRect(-pt.radius - 6, -34, 14, 42);
      ctx.strokeRect(-pt.radius - 6, -34, 14, 42);
      ctx.fillRect(pt.radius - 8, -34, 14, 42);
      ctx.strokeRect(pt.radius - 8, -34, 14, 42);

      // Ngọc linh phát sáng trên đỉnh trụ
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.radius - 3, -40, 8, 8);
      ctx.fillRect(pt.radius - 5, -40, 8, 8);

      // Biển chỉ dẫn gỗ rõ ràng
      ctx.font = "bold 11px monospace";
      const tw = Math.max(140, ctx.measureText(pt.label).width + 18);
      ctx.fillStyle = "rgba(27, 20, 14, 0.88)";
      ctx.fillRect(-tw / 2, -62, tw, 18);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-tw / 2, -62, tw, 18);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff5dc";
      ctx.fillText(pt.label, 0, -49);

      ctx.restore();
    }
  }

  drawTrialScenery(ctx, time) {
    const cx = 800, cy = 600;
    ctx.save();
    ctx.translate(cx, cy);
    // Sàn đấu Bát Quái Tử Kim đường kính lớn
    ctx.fillStyle = "#392e4d";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * 420;
      const py = Math.sin(a) * 320;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffd647";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Vòng Thái Cực trung tâm phát sáng
    ctx.strokeStyle = "rgba(194, 107, 255, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 175, 132, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 214, 71, 0.12)";
    ctx.fill();

    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd647";
    ctx.fillText("✦ CỬU TRỌNG VẤN ĐẠO ĐÀI ✦", 0, -340);
    ctx.restore();
  }

  drawKyNgoBeacon(ctx, time, player = null) {
    if (!this.kyNgo || this.kyNgo.mapId !== this.currentMapId) return;
    const ev = this.kyNgo;
    const isSpring = ev.kind === "spirit_spring";
    const col = isSpring ? "#45f0df" : "#ffd647";
    const pulse = 0.68 + Math.sin(time * 5) * 0.25;
    ctx.save();
    ctx.translate(ev.x, ev.y);
    ctx.fillStyle = isSpring ? "rgba(69, 240, 223, 0.22)" : "rgba(255, 214, 71, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = col;
    ctx.fillRect(-6, -68, 12, 64);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-2, -64, 4, 58);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#14100d";
    ctx.fillRect(-14, -14, 28, 18);
    ctx.fillStyle = col;
    ctx.fillRect(-11, -11, 22, 12);

    const near = player && Math.hypot(player.x - ev.x, player.y - ev.y) <= 85;
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#14100d";
    ctx.fillRect(-92, -88, 184, 18);
    ctx.fillStyle = near ? "#7ef9ec" : "#ffd647";
    ctx.fillText(`${ev.title} (${Math.ceil(ev.timer)}s) [G]`, 0, -75);
    ctx.restore();
  }

  drawGround(ctx, time, debug = false, player = null, forge = null, inventory = null) {
    const cfg = this.mapConfig;
    ctx.fillStyle = cfg.bgColor;
    ctx.fillRect(0, 0, this.width, this.height);

    // Họa tiết ô gạch pixel nền
    ctx.fillStyle = this.currentMapId === "trial" ? "rgba(255, 214, 71, 0.04)" : "rgba(25, 18, 12, 0.05)";
    for (let gx = 0; gx < this.width; gx += 64) {
      for (let gy = 0; gy < this.height; gy += 64) {
        if (((gx + gy) / 64) % 2 === 0) ctx.fillRect(gx, gy, 32, 32);
      }
    }

    if (this.currentMapId === "sandbox") {
      this.drawSandboxScenery(ctx, time);
    } else if (this.currentMapId === "trial") {
      this.drawTrialScenery(ctx, time);
    }
    if (this.currentMapId === "village") {
      this.drawVillageScenery(ctx, time);
    } else if (cfg.heartX && cfg.heartY) {
      const heartCfg = this.getBiomeAt();
      const pulse = 0.75 + Math.sin(time * 3) * 0.25;
      ctx.save();
      ctx.strokeStyle = heartCfg.accentColor || cfg.accentColor;
      ctx.lineWidth = 4;
      ctx.globalAlpha = pulse;
      ctx.strokeRect(cfg.heartX - 58, cfg.heartY - 44, 116, 88);
      ctx.fillStyle = "rgba(24, 18, 14, 0.22)";
      ctx.fillRect(cfg.heartX - 54, cfg.heartY - 40, 108, 80);
      ctx.globalAlpha = 1;
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#1b140e";
      ctx.fillText(`✦ ${heartCfg.heartName || cfg.heartName} [R: Dựng Lò]`, cfg.heartX, cfg.heartY + 60);

      // Hiện rõ Ô Mục Tiêu & Nguyên Liệu dự kiến khi đứng gần Tâm Vùng (F17)
      if (player && (!forge || !forge.active) && Math.hypot(player.x - cfg.heartX, player.y - cfg.heartY) <= 155) {
        const maxS = player.getMaxWeaponSlots ? player.getMaxWeaponSlots() : 1;
        const willReforge = player.weaponSlots.length >= maxS;
        const tSlot = willReforge ? ((player.selectedReforgeSlot || 0) + 1) : (player.weaponSlots.length + 1);
        const matPrev = (forge && forge.previewMaterial && inventory)
          ? forge.previewMaterial(heartCfg, inventory)
          : { ok: true, label: "NL Vùng / Quặng / Thảo" };
        const infoTxt = willReforge
          ? `🎯 Rèn Tẩy Ô ${tSlot}/${maxS} ([T] Đổi Ô) • NL: ${matPrev.label}`
          : `🎯 Đúc mới Ô ${tSlot}/${maxS} • NL: ${matPrev.label}`;
        const tw = Math.max(220, ctx.measureText(infoTxt).width + 18);
        ctx.fillStyle = "rgba(20, 16, 13, 0.90)";
        ctx.fillRect(cfg.heartX - tw / 2, cfg.heartY + 66, tw, 18);
        ctx.strokeStyle = matPrev.ok ? "#ffd647" : "#ff4d4d";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cfg.heartX - tw / 2, cfg.heartY + 66, tw, 18);
        ctx.font = "bold 10px monospace";
        ctx.fillStyle = matPrev.ok ? "#fff5dc" : "#ff9999";
        ctx.fillText(infoTxt, cfg.heartX, cfg.heartY + 79);
      }
      ctx.restore();
    }

    this.drawKyNgoBeacon(ctx, time, player);

    for (const h of this.hazards) h.draw(ctx, time, debug);
    this.drawPortals(ctx, time);

    // Vẽ vòng cảnh báo Hộ Mộ Trận Pháp đang tụ lực phản kích
    for (const p of this.tombPulses) {
      const pct = 1 - Math.max(0, p.timer / p.maxTimer);
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = 0.16 + pct * 0.22;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * pct, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Khung biên bản đồ 1600×1200
    ctx.strokeStyle = "rgba(27, 20, 14, 0.55)";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, this.width - 20, this.height - 20);
  }

  drawTomb(ctx, t, time = 0, debug = false) {
    const animImg = window.Assets.get("prop_flags_tomb_anim");
    const staticImg = window.Assets.get(t.opened ? "tomb_open" : "tomb_sealed");
    const elemColors = { wood: "#3bd655", ice: "#4de3ff", fire: "#ff7426", thunder: "#c26bff" };
    const sealColor = elemColors[t.guardElem] || "#45f0df";

    ctx.save();
    ctx.translate(Math.round(t.x), Math.round(t.y));
    ctx.fillStyle = "rgba(18, 13, 9, 0.34)";
    ctx.fillRect(-28, -4, 56, 10);

    if (!t.opened && t.sealHp > 0) {
      ctx.save();
      ctx.strokeStyle = sealColor;
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = 0.62 + Math.sin(time * 4) * 0.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, -16, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (animImg) {
      const frame = t.opened ? 3 : 2;
      const sz = 88;
      ctx.drawImage(animImg, frame * 96, 0, 96, 96, -sz / 2, -sz + 10, sz, sz);
    } else if (staticImg) {
      ctx.drawImage(staticImg, -staticImg.width / 2, -staticImg.height + 10);
    }

    if (!t.opened && t.sealHp > 0 && t.sealHp < t.maxSealHp) {
      const bw = 56;
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-bw / 2, -88, bw, 6);
      ctx.fillStyle = sealColor;
      ctx.fillRect(-bw / 2 + 1, -87, (bw - 2) * (t.sealHp / t.maxSealHp), 4);
    }

    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#14100d";
    let label = `Cổ Mộ Kiếp #${t.lifeNum} (Đã Mở)`;
    if (!t.opened) {
      label = t.sealHp > 0
        ? `Cổ Mộ #${t.lifeNum} (${t.realmName}) [Hộ Ấn: ${t.guardElem.toUpperCase()}]`
        : `Cổ Mộ #${t.lifeNum} [Bấm G: Kế Thừa Di Vật${t.equippedGear?.length ? ` (${t.equippedGear.length} Bảo Giáp)` : ""}]`;
    }
    ctx.fillText(label, 0, -92);

    if (debug) {
      ctx.strokeStyle = "#22e655";
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
};

// 🧪 Bố cục cố định Phòng Thử Nghiệm (Bí Cảnh Diễn Võ Trường)
window.World.SANDBOX_OBJECT_SLOTS = [
  { kind: "tree",            x: 190, y: 310, label: "Cây Cổ Thụ",   hint: "bất hoại · va chạm" },
  { kind: "rock",            x: 310, y: 310, label: "Tảng Đá",      hint: "yếu Đập [L]" },
  { kind: "herb",            x: 430, y: 310, label: "Linh Thảo",    hint: "[G] Hái" },
  { kind: "ore",             x: 550, y: 310, label: "Mỏ Quặng",     hint: "yếu Đập [L]" },
  { kind: "crate",           x: 190, y: 470, label: "Rương Gỗ",     hint: "yếu Chém [J]" },
  { kind: "ice_crystal",     x: 310, y: 470, label: "Băng Tinh",    hint: "yếu Đập [L]" },
  { kind: "magma_pillar",    x: 430, y: 470, label: "Trụ Dung Nham", hint: "bất hoại · va chạm" },
  { kind: "thunder_obelisk", x: 550, y: 470, label: "Cột Lôi Điện", hint: "bất hoại · va chạm" }
];

window.World.SANDBOX_HAZARDS = [
  { type: "poison",  x: 930,  y: 240, w: 260, h: 110, label: "☠ Đầm Độc (-5/1.2s · chậm 35%)" },
  { type: "ice",     x: 1240, y: 240, w: 260, h: 110, label: "❄ Sàn Băng (trượt +24% tốc)" },
  { type: "lava",    x: 930,  y: 430, w: 260, h: 46,  label: "🔥 Khe Dung Nham (-9/0.85s)" },
  { type: "thunder", x: 1240, y: 400, w: 260, h: 110, label: "⚡ Lôi Vực (-11/1.5s)" }
];
