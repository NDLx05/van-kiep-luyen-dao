window.World = class World {
  constructor() {
    this.width = window.GAME_CONFIG.worldWidth;
    this.height = window.GAME_CONFIG.worldHeight;
    this.objects = [];
    this.hazards = [];
    this.tombs = this.loadTombs();
    this.tombPulses = []; // Vòng Hộ Mộ Trận Pháp phản kích khi chém phá ấn
    this.weather = { timer: 75, activeType: null, activeLeft: 0, ambTimer: 0 };
    this.initHazards();
    this.initObjects();
  }

  loadTombs() {
    const scrollPool = ["thanHanh", "thienCong", "tuLinh"];
    const raw = window.SaveSystem.loadTombs();
    return raw.map((t, idx) => ({
      x: t.x,
      y: t.y,
      weaponSlots: Array.isArray(t.weaponSlots) ? t.weaponSlots : [],
      realmIndex: t.realmIndex || 0,
      realmName: t.realmName || "Luyện Khí",
      lifeNum: t.lifeNum || 1,
      guardElem: t.guardElem || t.weaponSlots?.[0] || "wood",
      scrollId: t.scrollId || scrollPool[(t.lifeNum || idx) % scrollPool.length],
      opened: !!t.opened,
      sealHp: typeof t.sealHp === "number" ? t.sealHp : (t.opened ? 0 : 90),
      maxSealHp: typeof t.maxSealHp === "number" ? t.maxSealHp : 90
    }));
  }

  saveTombs() {
    window.SaveSystem.saveTombs(this.tombs);
  }

  addPastLifeTomb(x, y, weaponSlots, realmIndex, realmName, lifeNum, expEarned = 0, guardElem = "wood") {
    if (weaponSlots.length === 0 && realmIndex === 0 && expEarned < 25) {
      return false;
    }
    const scrollPool = ["thanHanh", "thienCong", "tuLinh"];
    const scrollId = scrollPool[lifeNum % scrollPool.length];
    const maxSeal = 85 + realmIndex * 55;
    this.tombs.push({
      x: Math.max(90, Math.min(this.width - 90, Math.round(x))),
      y: Math.max(110, Math.min(this.height - 90, Math.round(y))),
      weaponSlots: [...weaponSlots],
      realmIndex,
      realmName,
      lifeNum,
      guardElem: guardElem || weaponSlots[0] || "wood",
      scrollId,
      opened: false,
      sealHp: maxSeal,
      maxSealHp: maxSeal
    });
    if (this.tombs.length > 3) this.tombs.shift();
    this.saveTombs();
    return true;
  }

  triggerTombCounter(tomb) {
    if (!tomb || tomb.opened || tomb.sealHp <= 0) return;
    // Khởi phát vòng Hộ Mộ Trận Pháp sao chép hệ kiếp trước (báo đòn 0.68s)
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

  initHazards() {
    this.hazards = [
      new window.HazardZone("poison", 140, 480, 220, 110),
      new window.HazardZone("poison", 760, 160, 190, 95),
      new window.HazardZone("ice", 1420, 160, 220, 110),
      new window.HazardZone("ice", 1930, 510, 230, 110),
      new window.HazardZone("lava", 160, 940, 260, 38),
      new window.HazardZone("lava", 720, 1340, 280, 40),
      new window.HazardZone("thunder", 1410, 1280, 220, 110)
    ];
  }

  initObjects() {
    this.objects = [];
    const spawnPoint = { x: 560, y: 480 };
    const biomeKinds = {
      wood:    ["tree", "tree", "rock", "herb", "herb", "ore", "crate"],
      ice:     ["ice_crystal", "ice_crystal", "rock", "ore", "herb", "crate"],
      fire:    ["magma_pillar", "magma_pillar", "rock", "ore", "herb", "crate"],
      thunder: ["thunder_obelisk", "thunder_obelisk", "rock", "ore", "herb", "crate"]
    };

    for (const b of window.GAME_CONFIG.biomes) {
      const pool = biomeKinds[b.id];
      let placed = 0;
      let attempts = 0;
      while (placed < 24 && attempts < 260) {
        attempts++;
        const px = b.x + 90 + Math.random() * (b.w - 180);
        const py = b.y + 95 + Math.random() * (b.h - 170);
        if (Math.hypot(px - b.heartX, py - b.heartY) < 165) continue;
        if (Math.hypot(px - spawnPoint.x, py - spawnPoint.y) < 115) continue;
        if (this.hazards.some(h => h.contains(px, py))) continue;
        if (this.objects.some(o => Math.hypot(o.x - px, o.y - py) < 88)) continue;

        const kind = pool[placed % pool.length];
        this.objects.push(new window.WorldObject(kind, px, py, b.id));
        placed++;
      }
    }
  }

  restoreSavedObjects(savedList) {
    if (!Array.isArray(savedList) || savedList.length === 0) return;
    this.objects = savedList.map(s => {
      const obj = new window.WorldObject(s.kind, s.x, s.y, s.biomeId);
      obj.hp = typeof s.hp === "number" ? s.hp : obj.maxHp;
      obj.alive = s.alive !== false;
      return obj;
    });
  }

  updateWeather(dt, onWeatherEvent) {
    if (this.weather.activeLeft > 0) {
      this.weather.activeLeft -= dt;
      this.weather.ambTimer = (this.weather.ambTimer || 0) - dt;
      if (this.weather.ambTimer <= 0) {
        this.weather.ambTimer = this.weather.activeType === "rain" ? 0.55 : 1.1;
        if (window.Audio8Bit) window.Audio8Bit.playWeatherAmbience(this.weather.activeType);
      }
      if (this.weather.activeLeft <= 0) {
        this.weather.activeType = null;
      }
      return;
    }
    this.weather.timer -= dt;
    if (this.weather.timer <= 0) {
      this.weather.timer = 85;
      this.weather.activeType = Math.random() < 0.55 ? "rain" : "blizzard";
      this.weather.activeLeft = 18;
      this.weather.ambTimer = 0.2;

      if (this.weather.activeType === "rain") {
        const b = window.GAME_CONFIG.biomes[0];
        const spot = this.findClearSpot(b.x + 100, b.y + 100, b.w - 200, b.h - 200, 36);
        if (spot) this.objects.push(new window.WorldObject("herb", spot.x, spot.y, "wood"));
        if (onWeatherEvent) onWeatherEvent("🌧 Mưa Rừng Linh Vũ! Linh Thảo & Linh Sâm thức tỉnh!", "#2e9e4f");
      } else {
        const b = window.GAME_CONFIG.biomes[1];
        const spot = this.findClearSpot(b.x + 100, b.y + 100, b.w - 200, b.h - 200, 36);
        if (spot) this.objects.push(new window.WorldObject("ice_crystal", spot.x, spot.y, "ice"));
        if (onWeatherEvent) onWeatherEvent("❄ Bão Tuyết Ngầm! Hàn Tinh Thạch kết tụ ở Hang Băng!", "#3aa6d9");
      }
    }
  }

  isPositionClear(x, y, radius = 26, avoidHazards = true) {
    if (x < 60 || x > this.width - 60 || y < 65 || y > this.height - 60) return false;
    if (avoidHazards && this.hazards.some(h => h.contains(x, y))) return false;
    for (const o of this.objects) {
      if (!o.alive || !o.solid) continue;
      if (Math.hypot(o.x - x, o.y - y) < o.colRadius + radius + 8) return false;
    }
    for (const t of this.tombs) {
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

  getBiomeAt(x, y) {
    for (const b of window.GAME_CONFIG.biomes) {
      if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b;
    }
    return window.GAME_CONFIG.biomes[0];
  }

  // Cũng trả về hitSolid = true nếu thực thể vừa đâm sầm vào đá/cây/cổ mộ (dùng cho Hàn Băng Xà tự choáng!)
  resolveCollisions(entity, entityRadius = 16, forge = null) {
    let hitSolid = false;
    for (const obj of this.objects) {
      if (!obj.alive || !obj.solid || obj.colRadius <= 0) continue;
      if (this.pushOut(entity, entityRadius, obj.x, obj.y, obj.colRadius)) hitSolid = true;
    }
    for (const t of this.tombs) {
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

  getHazardAt(x, y) {
    for (const h of this.hazards) {
      if (h.contains(x, y)) return h;
    }
    return null;
  }

  drawGround(ctx, time, debug = false) {
    for (const b of window.GAME_CONFIG.biomes) {
      ctx.fillStyle = b.bgColor;
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = "rgba(25, 18, 12, 0.05)";
      for (let gx = b.x; gx < b.x + b.w; gx += 64) {
        for (let gy = b.y; gy < b.y + b.h; gy += 64) {
          if (((gx + gy) / 64) % 2 === 0) ctx.fillRect(gx, gy, 32, 32);
        }
      }

      const pulse = 0.75 + Math.sin(time * 3) * 0.25;
      ctx.save();
      ctx.strokeStyle = b.accentColor;
      ctx.lineWidth = 4;
      ctx.globalAlpha = pulse;
      ctx.strokeRect(b.heartX - 58, b.heartY - 44, 116, 88);
      ctx.fillStyle = "rgba(24, 18, 14, 0.22)";
      ctx.fillRect(b.heartX - 54, b.heartY - 40, 108, 80);
      ctx.globalAlpha = 1;
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#1b140e";
      ctx.fillText(`✦ ${b.heartName} [R: Dựng Lò]`, b.heartX, b.heartY + 60);
      ctx.restore();
    }

    for (const h of this.hazards) h.draw(ctx, time, debug);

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
      ctx.strokeRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
      ctx.restore();
    }

    ctx.strokeStyle = "rgba(27, 20, 14, 0.45)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(1200, 0); ctx.lineTo(1200, 1600);
    ctx.moveTo(0, 800);  ctx.lineTo(2400, 800);
    ctx.stroke();
    ctx.strokeRect(12, 12, this.width - 24, this.height - 24);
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
        : `Cổ Mộ #${t.lifeNum} [Bấm G: Kế Thừa Kiếm & Tàn Quyển]`;
    }
    ctx.fillText(label, 0, -92);

    if (debug) {
      ctx.strokeStyle = "#22e655";
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
};
