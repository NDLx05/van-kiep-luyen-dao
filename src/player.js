window.Player = class Player {
  constructor(x, y, meta = null) {
    this.x = x;
    this.y = y;
    this.realmIndex = 0;
    this.ngoDaoPoints = meta?.ngoDaoPoints || 0;
    this.daoTalents = {
      kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0,
      ...(meta?.daoTalents || {})
    };
    this.scrolls = []; // ["thanHanh", "thienCong", "tuLinh"]

    const bonusLife = (this.daoTalents.truongSinh || 0) * 8;
    this.lifespan = 60.0 + bonusLife;
    this.maxLifespan = 60.0 + bonusLife;
    this.lifeNumber = 1;
    this.extremeForgeStacks = 0;

    this.weaponSlots = [];
    this.weaponOriginRealm = 0;
    this.selectedReforgeSlot = 0;
    this.elixirs = { han: 1, luu: 1, pha: 1, tho: 0 };

    this.maxHp = 100;
    this.maxQi = 60;
    this.syncDerivedStats();
    this.hp = this.maxHp;
    this.qi = this.maxQi;
    this.exp = 0;

    this.facingDir = "DOWN";
    this.aimDir = "DOWN";
    this.lastSideDir = "RIGHT";
    this.state = "IDLE"; // IDLE | WALK | RUN | ATTACKING | DASHING | MEDITATING
    this.selectedStance = "slash";

    // Bộ đếm Combat 4 pha + Chuỗi Tam Thức Liên Hoàn (1 -> 2 -> 3)
    this.attackType = null;
    this.attackDir = "RIGHT";
    this.attackPhase = "NONE";
    this.phaseTimer = 0;
    this.hitstopTimer = 0;
    this.hasHitSet = new Set();
    this.bufferedAttack = null;
    this.bufferTimer = 0;
    this.currentSwingCrit = false;
    this.comboStep = 0;
    this.currentSwingCombo = 1;
    this.comboResetTimer = 0;

    // Micro-Lunge vật lý khi chuyển WINDUP -> ACTIVE
    this.lungeRemaining = 0;
    this.lungeDirX = 0;
    this.lungeDirY = 0;

    // Dash, Nhịp Lướt Đôi (Thanh Niên), Lướt Phản Kích (Perfect Dodge), Kỹ năng & Đại chiêu [V]
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.doubleDashWindow = 0;
    this.usedDoubleDash = false;
    this.perfectDodgeCrit = false;
    this.justPerfectDodged = false;

    this.skillCooldown = 0;
    this.ultimateCooldown = 0;

    // Hàng đợi hiệu ứng đặc biệt 3 độ tuổi & Kiếm Linh Ô 3 Nguyên Anh
    this.pendingMiddlePulse = false;
    this.swordQiQueue = [];
    this.spiritOrbitAngle = 0;
    this.spiritAutoTimer = 1.2;

    this.dashDirX = 1;
    this.dashDirY = 0;
    this.invulnTimer = 0;
    this.hurtAnimTimer = 0;
    this.hurtFlashTimer = 0;
    this.hurtPushVx = 0;
    this.hurtPushVy = 0;
    this.afterimages = [];
    this.dustQueue = [];

    this.idleCycle = 0;
    this.walkCycle = 0;
    this.meditateCycle = 0;
    this.runDustTimer = 0;
    this.expression = 0;
    this.exprTimer = 0;
    this.isMakingNoise = false;
    this.terrainSpeedMult = 1.0;
    this.inThunderBiome = false;
    this.inSafeZone = false;
  }

  getRealm() {
    return window.GAME_CONFIG.realms[this.realmIndex] || window.GAME_CONFIG.realms[0];
  }

  hasScroll(id) {
    return Array.isArray(this.scrolls) && this.scrolls.includes(id);
  }

  addScroll(id) {
    if (!id || !window.GAME_CONFIG.scrollTypes[id]) return false;
    if (!Array.isArray(this.scrolls)) this.scrolls = [];
    if (!this.scrolls.includes(id)) {
      this.scrolls.push(id);
      return true;
    }
    return false;
  }

  getMagnetBonus() {
    return this.hasScroll("thanHanh") ? 45 : 0;
  }

  getSwordDmgMult() {
    const kiemLv = this.daoTalents?.kiemDao || 0;
    return (1 + kiemLv * 0.10) * (1 + (this.ngoDaoPoints || 0) * 0.03);
  }

  getForgeSpeedMult() {
    const ageMult = this.getAgeTier() === "middle" ? 1.15 : 1.0;
    const danLv = this.daoTalents?.danKhi || 0;
    const scrollMult = this.hasScroll("thienCong") ? 1.18 : 1.0;
    return ageMult * (1 + danLv * 0.12) * scrollMult;
  }

  getAgeTier() {
    const pct = this.lifespan / Math.max(1, this.maxLifespan);
    if (pct >= 0.55) return "young";
    if (pct >= 0.20) return "middle";
    return "elder";
  }

  getAgeLabel() {
    return { young: "Thanh Niên", middle: "Trung Niên", elder: "Lão Niên" }[this.getAgeTier()];
  }

  getAgePassiveText() {
    const t = this.getAgeTier();
    if (t === "young") return "Lướt Nhịp Đôi & +10% Tốc đánh";
    if (t === "middle") return "Chấn Khí Gom Trận (Nhịp 3 / Cắm Cờ) & +15% Luyện Khí";
    return "+30% Chí Mạng, +25% Hồi Khí & Chí Mạng phóng Kiếm Khí";
  }

  getEffectiveMoveSpeed(running = false) {
    const ageSpd = this.getAgeTier() === "elder" ? 0.90 : 1.0;
    const scrollSpd = this.hasScroll("thanHanh") ? 1.08 : 1.0;
    return Math.round((running ? 245 : 180) * ageSpd * scrollSpd * (this.terrainSpeedMult || 1.0));
  }

  getEffectiveMaxHp() {
    const truongLv = this.daoTalents?.truongSinh || 0;
    const base = this.getRealm().maxHp + truongLv * 18;
    return this.getAgeTier() === "elder" ? Math.round(base * 0.90) : base;
  }

  getEffectiveMaxQi() {
    const linhLv = this.daoTalents?.linhMach || 0;
    return this.getRealm().maxQi + linhLv * 12;
  }

  syncDerivedStats() {
    this.maxHp = this.getEffectiveMaxHp();
    this.maxQi = this.getEffectiveMaxQi();
    if (this.hp > this.maxHp) this.hp = this.maxHp;
    if (this.qi > this.maxQi) this.qi = this.maxQi;
  }

  getMaxWeaponSlots() {
    return this.getRealm().maxWeaponSlots || 1;
  }

  selectReforgeSlot(idx) {
    const maxS = this.getMaxWeaponSlots();
    this.selectedReforgeSlot = Math.max(0, Math.min(maxS - 1, idx));
    return this.selectedReforgeSlot;
  }

  isOverRealmWeapon() {
    return this.weaponSlots.length > 0 && this.weaponOriginRealm > this.realmIndex;
  }

  hasAwakenedSpiritSword() {
    return this.realmIndex >= 3 && this.weaponSlots.length >= 3 && !this.isOverRealmWeapon();
  }

  getAwakeningType() {
    if (!this.hasAwakenedSpiritSword()) return null;
    const uniq = new Set(this.weaponSlots);
    if (uniq.size >= 3) {
      return { mode: "tri", name: "Tam Nguyên Vạn Kiếm", bonusMult: 1.25 };
    }
    const counts = {};
    for (const el of this.weaponSlots) counts[el] = (counts[el] || 0) + 1;
    const dom = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    const br = window.GAME_CONFIG.weaponBranches[dom];
    return { mode: "pure", elem: dom, name: `Cực Đạo Thuần ${br ? br.name : "Nguyên"}`, bonusMult: 1.35 };
  }

  canCastUltimate() {
    return this.realmIndex >= 3 && this.weaponSlots.length >= 1;
  }

  getResonance() {
    const uniq = [...new Set(this.weaponSlots)].sort();
    for (let i = 0; i < uniq.length; i++) {
      for (let j = i + 1; j < uniq.length; j++) {
        const key = `${uniq[i]}+${uniq[j]}`;
        if (window.GAME_CONFIG.resonances[key]) return window.GAME_CONFIG.resonances[key];
      }
    }
    return null;
  }

  getArtifactName() {
    if (this.weaponSlots.length === 0) return "Phôi Kiếm Sắt Thô";
    const main = this.weaponSlots[0];
    const b = window.GAME_CONFIG.biomes.find(x => x.id === main);
    const awk = this.getAwakeningType();
    const suffix = this.extremeForgeStacks > 0 ? ` +${this.extremeForgeStacks}` : "";
    const awkTag = awk ? " [Thức Tỉnh]" : "";
    return (b ? b.weaponName : "Bản Mệnh Linh Kiếm") + suffix + awkTag;
  }

  getArtifactSpriteKey(slotIdx = 0) {
    const elem = this.weaponSlots[slotIdx] || this.weaponSlots[0];
    if (!elem) return null;
    const b = window.GAME_CONFIG.biomes.find(x => x.id === elem);
    return b ? b.swordSprite : null;
  }

  absorbElement(elemId, originRealm = null) {
    const maxAllowed = this.getMaxWeaponSlots();
    if (this.weaponSlots.length < maxAllowed) {
      this.weaponSlots.push(elemId);
      this.selectedReforgeSlot = Math.min(maxAllowed - 1, this.weaponSlots.length - 1);
    } else if (this.weaponSlots.length > 0) {
      const targetIdx = Math.max(0, Math.min(this.weaponSlots.length - 1, this.selectedReforgeSlot || 0));
      this.weaponSlots[targetIdx] = elemId;
    } else {
      this.weaponSlots.push(elemId);
    }
    this.weaponOriginRealm = originRealm !== null
      ? Math.max(this.weaponOriginRealm, originRealm)
      : Math.max(this.weaponOriginRealm, this.realmIndex);
  }

  // Cho phép Đột Phá ở Luyện Khí / Trúc Cơ / Kim Đan, VÀ Độ Kiếp Phi Thăng ở đỉnh Nguyên Anh (realmIndex === 3)!
  canBreakthrough() {
    return this.realmIndex <= 3 && this.exp >= this.getRealm().expNeed;
  }

  advanceRealm() {
    if (this.realmIndex < window.GAME_CONFIG.realms.length - 1) {
      this.exp = Math.max(0, this.exp - this.getRealm().expNeed);
      this.realmIndex++;
      this.lifespan += 20;
      this.maxLifespan = Math.max(this.maxLifespan, this.lifespan);
      this.syncDerivedStats();
      this.hp = this.maxHp;
      this.qi = this.maxQi;
      this.expression = 5;
      this.exprTimer = 1800;
    }
  }

  updateAimFromInput(ix, iy) {
    if (ix === 0 && iy === 0) return;
    if (Math.abs(ix) >= Math.abs(iy)) {
      this.aimDir = ix >= 0 ? "RIGHT" : "LEFT";
    } else {
      this.aimDir = iy >= 0 ? "DOWN" : "UP";
    }
  }

  toggleMeditate() {
    if (this.state === "ATTACKING" || this.state === "DASHING") return false;
    if (this.state === "MEDITATING") {
      this.state = "IDLE";
      return false;
    }
    this.state = "MEDITATING";
    this.expression = 5;
    this.exprTimer = 1000;
    return true;
  }

  triggerAttack(stance, dirOverride = null) {
    const atk = stance || this.selectedStance;
    const targetDir = dirOverride || this.aimDir || this.facingDir;
    const bufferWindow = window.GAME_CONFIG.inputBufferMs || 150;

    if (this.state === "ATTACKING") {
      this.bufferedAttack = { stance: atk, dir: targetDir };
      this.bufferTimer = bufferWindow;
      return;
    }
    if (this.state === "DASHING") {
      if (this.dashTimer <= 110) {
        this.bufferedAttack = { stance: atk, dir: targetDir };
        this.bufferTimer = bufferWindow;
      }
      return;
    }

    if (this.isOverRealmWeapon() && this.qi >= 4) {
      this.qi -= 4;
    }

    // Nhịp Tam Thức Liên Hoàn (1 -> 2 -> 3)
    if (this.comboResetTimer > 0 && this.comboStep < 3) {
      this.comboStep++;
    } else {
      this.comboStep = 1;
    }
    this.currentSwingCombo = this.comboStep;
    this.comboResetTimer = 1650;

    this.state = "ATTACKING";
    this.attackType = atk;
    this.attackDir = targetDir;
    this.facingDir = targetDir;
    this.aimDir = targetDir;
    if (targetDir === "LEFT" || targetDir === "RIGHT") this.lastSideDir = targetDir;

    const cfg = window.GAME_CONFIG.attacks[atk];
    const ageSpd = this.getAgeTier() === "young" ? 0.90 : 1.0;
    this.attackPhase = "WINDUP";
    this.phaseTimer = cfg.windup * ageSpd * window.GAME_CONFIG.attackSpeedMultiplier;
    this.lungeRemaining = 0;
    this.hasHitSet.clear();
    this.currentSwingCrit = false;
    this.expression = this.currentSwingCombo === 3 ? 2 : 1;
    this.exprTimer = 480;
    this.isMakingNoise = true;

    if (window.Audio8Bit) {
      window.Audio8Bit.play(atk);
      if (this.currentSwingCombo === 3) window.Audio8Bit.play("combo3");
    }
  }

  triggerDash(ix, iy, dangerNear = false) {
    if (this.state === "DASHING") return false;
    const isYoungSecondStep = (this.getAgeTier() === "young" && this.doubleDashWindow > 0 && !this.usedDoubleDash);
    if (this.dashCooldown > 0 && !isYoungSecondStep) return false;

    const isDashCancel = (this.state === "ATTACKING" && (this.attackPhase === "RECOVERY" || this.attackPhase === "ENDLAG"));
    if (this.state === "ATTACKING" && !isDashCancel) {
      return false;
    }

    const baseCost = isYoungSecondStep ? 5 : 10;
    const dashCost = this.hasScroll("tuLinh") ? Math.max(4, Math.round(baseCost * 0.85)) : baseCost;
    if (this.qi < dashCost) return false;
    this.qi -= dashCost;

    let dx = ix, dy = iy;
    if (dx === 0 && dy === 0) {
      const refDir = this.aimDir || this.facingDir;
      if (refDir === "RIGHT") dx = 1;
      else if (refDir === "LEFT") dx = -1;
      else if (refDir === "UP") dy = -1;
      else dy = 1;
    }
    const len = Math.hypot(dx, dy) || 1;
    this.dashDirX = dx / len;
    this.dashDirY = dy / len;
    if (Math.abs(this.dashDirX) >= Math.abs(this.dashDirY)) {
      this.facingDir = this.dashDirX >= 0 ? "RIGHT" : "LEFT";
      this.lastSideDir = this.facingDir;
    } else {
      this.facingDir = this.dashDirY >= 0 ? "DOWN" : "UP";
    }
    this.aimDir = this.facingDir;

    // Lướt Phản Kích (Perfect Dodge — Nhóm 1.1): né đúng khoảnh khắc quái/Boss vung đòn -> +12 Linh Lực & Tất Bạo!
    if (dangerNear) {
      this.qi = Math.min(this.maxQi, this.qi + 12);
      this.perfectDodgeCrit = true;
      this.justPerfectDodged = true;
      this.afterimages.push({ x: this.x, y: this.y, dir: this.facingDir, alpha: 0.92, gold: true });
      if (window.Audio8Bit) window.Audio8Bit.play("perfect_dodge");
    } else if (isDashCancel || isYoungSecondStep) {
      this.afterimages.push({ x: this.x, y: this.y, dir: this.facingDir, alpha: 0.72, gold: false });
    }

    this.state = "DASHING";
    this.attackPhase = "NONE";
    this.lungeRemaining = 0;
    this.bufferedAttack = null;
    this.dashTimer = isYoungSecondStep ? 185 : 240;

    if (this.getAgeTier() === "young") {
      if (!isYoungSecondStep) {
        this.doubleDashWindow = 850;
        this.usedDoubleDash = false;
        this.dashCooldown = 140; // Khoảng nghỉ cực ngắn trước nhịp lướt thứ 2
      } else {
        this.usedDoubleDash = true;
        this.doubleDashWindow = 0;
        this.dashCooldown = 1020;
      }
    } else {
      this.dashCooldown = 1160;
      this.doubleDashWindow = 0;
    }

    this.invulnTimer = dangerNear ? 380 : 260;
    this.isMakingNoise = true;

    if (!dangerNear && window.Audio8Bit) window.Audio8Bit.play("dash");
    return true;
  }

  // Kỹ năng chủ động Pháp Bảo Chuột Phải (Vũ khí vượt cảnh giới tốn x2 Linh Lực theo GDD!)
  triggerArtifactSkill(targetX = null, targetY = null) {
    if (this.skillCooldown > 0) {
      return { ok: false, reason: `Kỹ năng đang hồi (${(this.skillCooldown / 1000).toFixed(1)}s)!` };
    }
    const baseQi = window.GAME_CONFIG.skillQiCost || 25;
    const qiCost = this.isOverRealmWeapon() ? baseQi * 2 : baseQi;
    if (this.qi < qiCost) {
      return { ok: false, reason: `Cần ${qiCost} Linh Lực${this.isOverRealmWeapon() ? " (Vượt Cảnh Giới x2)" : ""}!` };
    }

    this.qi -= qiCost;
    this.skillCooldown = window.GAME_CONFIG.skillCooldownMs || 4000;

    if (targetX !== null && targetY !== null && this.state !== "ATTACKING") {
      const dx = targetX - this.x;
      const dy = targetY - (this.y - 22);
      if (Math.abs(dx) >= Math.abs(dy)) {
        this.facingDir = dx >= 0 ? "RIGHT" : "LEFT";
        this.lastSideDir = this.facingDir;
      } else {
        this.facingDir = dy >= 0 ? "DOWN" : "UP";
      }
      this.aimDir = this.facingDir;
    }

    if (this.state === "MEDITATING") this.state = "IDLE";
    this.expression = 2;
    this.exprTimer = 520;
    this.isMakingNoise = true;

    const mainElem = this.weaponSlots[0] || "none";
    const resonance = this.getResonance();
    return {
      ok: true,
      elem: mainElem,
      resonance,
      overPenalty: this.isOverRealmWeapon() ? 0.5 : 1.0
    };
  }

  // Đại Chiêu Tối Thượng [V] ở Nguyên Anh: Vạn Kiếm Quy Tông (50 Qi, Hồi 18s)
  triggerUltimateVanKiem() {
    if (!this.canCastUltimate()) {
      return { ok: false, reason: "Cần đạt Nguyên Anh & có Pháp Bảo để khai triển Vạn Kiếm Quy Tông!" };
    }
    if (this.ultimateCooldown > 0) {
      return { ok: false, reason: `Vạn Kiếm đang hồi (${(this.ultimateCooldown / 1000).toFixed(1)}s)!` };
    }
    const cost = window.GAME_CONFIG.ultimateQiCost || 50;
    if (this.qi < cost) {
      return { ok: false, reason: `Cần ${cost} Linh Lực để triệu Vạn Kiếm!` };
    }
    this.qi -= cost;
    this.ultimateCooldown = window.GAME_CONFIG.ultimateCooldownMs || 18000;
    if (this.state === "MEDITATING") this.state = "IDLE";
    this.expression = 2;
    this.exprTimer = 900;
    return { ok: true, elems: [...this.weaponSlots] };
  }

  takeDamage(dmg, sourceX = null, sourceY = null) {
    if (this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 560;
    this.hurtAnimTimer = 270;
    this.hurtFlashTimer = 125;
    this.expression = 3;
    this.exprTimer = 560;

    if (sourceX !== null && sourceY !== null) {
      const dx = this.x - sourceX;
      const dy = this.y - sourceY;
      const d = Math.hypot(dx, dy) || 1;
      this.hurtPushVx = (dx / d) * 155;
      this.hurtPushVy = (dy / d) * 155;
    }

    if (this.state === "MEDITATING") this.state = "IDLE";
    if (window.Audio8Bit) window.Audio8Bit.play("hurt");
    return true;
  }

  getDirectionVector(dir) {
    if (dir === "RIGHT") return { dx: 1, dy: 0 };
    if (dir === "LEFT") return { dx: -1, dy: 0 };
    if (dir === "UP") return { dx: 0, dy: -1 };
    return { dx: 0, dy: 1 };
  }

  computeBaseSwordDamage(rawDmg) {
    const overPenalty = this.isOverRealmWeapon() ? 0.5 : 1.0;
    const res = this.getResonance();
    const resMult = res ? (1 + (res.bonusDmg - 1) * overPenalty) : 1.0;
    const extremeMult = 1 + (this.extremeForgeStacks * 0.10 * overPenalty);
    const swordTalentMult = this.getSwordDmgMult();
    const awk = this.getAwakeningType();
    const awkMult = awk ? awk.bonusMult : 1.0;
    return rawDmg * this.getRealm().dmgMult * resMult * extremeMult * swordTalentMult * awkMult;
  }

  getActiveHitbox() {
    if (this.state !== "ATTACKING" || this.attackPhase !== "ACTIVE") return null;
    const cfg = window.GAME_CONFIG.attacks[this.attackType];
    const { dx, dy } = this.getDirectionVector(this.attackDir);

    const isFinisher = (this.currentSwingCombo === 3);
    const sizeScale = isFinisher ? 1.22 : 1.0;
    const isVertical = (dy !== 0);
    const w = Math.round((isVertical ? cfg.hitboxH : cfg.hitboxW) * sizeScale);
    const h = Math.round((isVertical ? cfg.hitboxW : cfg.hitboxH) * sizeScale);
    const cx = this.x + dx * cfg.offset;
    const cy = (this.y - 20) + dy * cfg.offset;

    const overPenalty = this.isOverRealmWeapon() ? 0.5 : 1.0;
    const iceThrustMult = (this.attackType === "thrust" && this.weaponSlots.includes("ice"))
      ? (1 + 0.20 * overPenalty) : 1.0;
    const thunderBiomeMult = (this.inThunderBiome && this.weaponSlots.includes("thunder"))
      ? 1.20 : 1.0;
    const critMult = this.currentSwingCrit ? 1.5 : 1.0;
    const comboMult = isFinisher ? 1.35 : 1.0;

    return {
      x: cx - w / 2,
      y: cy - h / 2,
      cx,
      cy,
      dx,
      dy,
      w,
      h,
      damage: Math.max(1, Math.round(
        this.computeBaseSwordDamage(cfg.damage) * iceThrustMult * thunderBiomeMult * critMult * comboMult
      )),
      attackType: this.attackType,
      isCrit: this.currentSwingCrit,
      isFinisher,
      overPenalty,
      knockback: Math.round((cfg.knockback || 120) * (isFinisher ? 1.25 : 1.0)),
      hitstop: cfg.hitstop + (isFinisher ? 18 : 0),
      shake: cfg.shake * (isFinisher ? 1.3 : 1.0)
    };
  }

  update(dt, input) {
    const dtMs = dt * 1000;
    this.syncDerivedStats();
    this.idleCycle += dt * 3.4;
    this.spiritOrbitAngle += dt * 3.2;

    this.updateAimFromInput(input.x, input.y);

    const linhLv = this.daoTalents?.linhMach || 0;
    const scrollRegen = this.hasScroll("tuLinh") ? 1.22 : 1.0;
    const baseRegen = 8.4 * (this.getAgeTier() === "elder" ? 1.25 : 1.0) * (1 + linhLv * 0.14) * scrollRegen;
    const medMult = this.state === "MEDITATING" ? 2.2 : 1.0;
    this.qi = Math.min(this.maxQi, this.qi + baseRegen * medMult * dt);
    if (this.state === "MEDITATING") {
      this.hp = Math.min(this.maxHp, this.hp + 3.5 * dt);
      this.meditateCycle += dt * 5.8;
    }

    if (!this.inSafeZone) {
      this.lifespan = Math.max(0, this.lifespan - dt * 0.05);
    }

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dtMs);
    if (this.doubleDashWindow > 0) {
      this.doubleDashWindow = Math.max(0, this.doubleDashWindow - dtMs);
      if (this.doubleDashWindow <= 0 && !this.usedDoubleDash && this.dashCooldown <= 0) {
        this.dashCooldown = 620;
      }
    }
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - dtMs);
    if (this.ultimateCooldown > 0) this.ultimateCooldown = Math.max(0, this.ultimateCooldown - dtMs);
    if (this.comboResetTimer > 0 && this.state !== "ATTACKING") {
      this.comboResetTimer = Math.max(0, this.comboResetTimer - dtMs);
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dtMs);
    if (this.hurtAnimTimer > 0) this.hurtAnimTimer = Math.max(0, this.hurtAnimTimer - dtMs);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dtMs);
    if (this.bufferTimer > 0) {
      this.bufferTimer -= dtMs;
      if (this.bufferTimer <= 0) this.bufferedAttack = null;
    }
    if (this.exprTimer > 0) {
      this.exprTimer -= dtMs;
      if (this.exprTimer <= 0) this.expression = 0;
    }

    if ((Math.abs(this.hurtPushVx) > 1 || Math.abs(this.hurtPushVy) > 1) && this.state !== "ATTACKING") {
      this.x += this.hurtPushVx * dt;
      this.y += this.hurtPushVy * dt;
      this.hurtPushVx *= Math.pow(0.015, dt);
      this.hurtPushVy *= Math.pow(0.015, dt);
      this.clamp();
    } else {
      this.hurtPushVx = 0;
      this.hurtPushVy = 0;
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 4.5;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dtMs);
      return;
    }
    this.isMakingNoise = false;

    // 1. ĐANG ĐÁNH: Root Motion Lock + Micro-Lunge + Hiệu ứng Tam Thức / Lão Niên Kiếm Khí / Trung Niên Gom Trận
    if (this.state === "ATTACKING") {
      this.isMakingNoise = true;
      this.facingDir = this.attackDir;

      if (this.lungeRemaining > 0) {
        const step = Math.min(this.lungeRemaining, 340 * dt);
        this.x += this.lungeDirX * step;
        this.y += this.lungeDirY * step;
        this.lungeRemaining -= step;
        this.clamp();
      }

      this.phaseTimer -= dtMs;
      const cfg = window.GAME_CONFIG.attacks[this.attackType];
      const mult = (this.getAgeTier() === "young" ? 0.90 : 1.0) * window.GAME_CONFIG.attackSpeedMultiplier;

      if (this.phaseTimer <= 0) {
        if (this.attackPhase === "WINDUP") {
          this.attackPhase = "ACTIVE";
          this.phaseTimer = cfg.active * mult;

          const baseCritChance = (this.getAgeTier() === "elder" ? 0.30 : 0.06) + (this.daoTalents?.kiemDao || 0) * 0.04;
          if (this.perfectDodgeCrit) {
            this.currentSwingCrit = true;
            this.perfectDodgeCrit = false;
          } else {
            this.currentSwingCrit = (Math.random() < baseCritChance);
          }

          const { dx, dy } = this.getDirectionVector(this.attackDir);
          this.lungeDirX = dx;
          this.lungeDirY = dy;
          this.lungeRemaining = cfg.lunge || 9;

          // Trung Niên: Nhịp 3 Tam Thức phát Chấn Khí Gom Trận
          if (this.currentSwingCombo === 3 && this.getAgeTier() === "middle") {
            this.pendingMiddlePulse = true;
          }

          // Lão Niên: Khi nổ Chí Mạng tự phóng thêm 1 đạo Kiếm Khí tầm xa 260px!
          if (this.currentSwingCrit && this.getAgeTier() === "elder") {
            const mainElem = this.weaponSlots[0] || "none";
            this.swordQiQueue.push({
              x: this.x + dx * 26,
              y: this.y - 22 + dy * 26,
              dx,
              dy,
              elem: mainElem,
              damage: Math.max(8, Math.round(this.computeBaseSwordDamage(22)))
            });
          }
        } else if (this.attackPhase === "ACTIVE") {
          this.attackPhase = "RECOVERY";
          this.phaseTimer = cfg.recovery * mult;
          this.lungeRemaining = 0;
        } else if (this.attackPhase === "RECOVERY") {
          this.attackPhase = "ENDLAG";
          this.phaseTimer = cfg.endLag * mult;
          if (this.bufferedAttack) {
            const nxt = this.bufferedAttack;
            this.bufferedAttack = null;
            this.state = "IDLE";
            this.attackPhase = "NONE";
            this.triggerAttack(nxt.stance, nxt.dir);
            return;
          }
        } else {
          this.state = "IDLE";
          this.attackPhase = "NONE";
          if (this.bufferedAttack) {
            const nxt = this.bufferedAttack;
            this.bufferedAttack = null;
            this.triggerAttack(nxt.stance, nxt.dir);
          }
        }
      }
      return;
    }

    // 2. ĐANG LƯỚT
    if (this.state === "DASHING") {
      const spd = this.getAgeTier() === "young" ? 515 : 460;
      this.x += this.dashDirX * spd * dt;
      this.y += this.dashDirY * spd * dt;
      this.clamp();
      this.dashTimer -= dtMs;
      if (Math.random() < 0.55) {
        this.afterimages.push({ x: this.x, y: this.y, dir: this.facingDir, alpha: 0.48, gold: false });
      }
      if (this.dashTimer <= 0) {
        this.state = "IDLE";
        if (this.bufferedAttack) {
          const nxt = this.bufferedAttack;
          this.bufferedAttack = null;
          this.triggerAttack(nxt.stance, nxt.dir);
        }
      }
      return;
    }

    // 3. DI CHUYỂN 4 HƯỚNG (WALK / RUN)
    const len = Math.hypot(input.x, input.y);
    if (len > 0) {
      const nx = input.x / len;
      const ny = input.y / len;
      const ageSpd = this.getAgeTier() === "elder" ? 0.90 : 1.0;
      const scrollSpd = this.hasScroll("thanHanh") ? 1.08 : 1.0;
      const speed = (input.shift ? 245 : 180) * ageSpd * scrollSpd * (this.terrainSpeedMult || 1.0);
      this.state = input.shift ? "RUN" : "WALK";
      this.isMakingNoise = input.shift;
      this.x += nx * speed * dt;
      this.y += ny * speed * dt;
      this.clamp();
      this.walkCycle += dt * (input.shift ? 13.5 : 9.2);

      if (input.shift) {
        this.runDustTimer -= dt;
        if (this.runDustTimer <= 0) {
          this.runDustTimer = 0.085;
          this.dustQueue.push({
            x: this.x - nx * 9 + (Math.random() - 0.5) * 8,
            y: this.y + 1 + (Math.random() - 0.5) * 4,
            vx: -nx * (18 + Math.random() * 22) + (Math.random() - 0.5) * 14,
            vy: -12 - Math.random() * 16
          });
        }
      } else {
        this.runDustTimer = 0;
      }

      if (Math.abs(nx) >= Math.abs(ny)) {
        this.facingDir = nx >= 0 ? "RIGHT" : "LEFT";
        this.lastSideDir = this.facingDir;
      } else {
        this.facingDir = ny >= 0 ? "DOWN" : "UP";
      }
      this.aimDir = this.facingDir;
    } else if (this.state !== "MEDITATING") {
      this.state = "IDLE";
      this.walkCycle = 0;
      this.runDustTimer = 0;
    }
  }

  clamp() {
    this.x = Math.max(36, Math.min(window.GAME_CONFIG.worldWidth - 36, this.x));
    this.y = Math.max(48, Math.min(window.GAME_CONFIG.worldHeight - 30, this.y));
  }

  getChibiKey() {
    const tier = this.getAgeTier();
    if (tier === "elder") return "chibi_elder";
    if (tier === "middle") return "chibi_middle";
    return "chibi_young";
  }

  // Vẽ thanh Bản Mệnh Kiếm 8-bit (hoặc Phôi Kiếm Sắt) chuẩn góc hướng mũi kiếm (sword_*.png hướng -45 độ)
  drawBladeAt(ctx, x, y, dirRad, sz = 36, slotIdx = 0, glowColor = null) {
    const swKey = this.getArtifactSpriteKey(slotIdx);
    const swImg = swKey ? window.Assets.get(swKey) : null;
    ctx.save();
    ctx.translate(x, y);
    if (glowColor) {
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (swImg) {
      ctx.rotate(dirRad + Math.PI * 0.25);
      ctx.drawImage(swImg, -sz / 2, -sz / 2, sz, sz);
    } else {
      // Phôi Kiếm Sắt Thô 8-bit khi chưa đúc nguyên tố
      ctx.rotate(dirRad);
      ctx.fillStyle = "#1b140e";
      ctx.fillRect(-6, -3, 28, 6);
      ctx.fillStyle = "#c8d0d8";
      ctx.fillRect(0, -2, 20, 4);
      ctx.fillStyle = "#8c5a2b";
      ctx.fillRect(-6, -5, 4, 10);
    }
    ctx.restore();
  }

  draw(ctx, debug = false, forceMeditate = false) {
    const chibiImg = window.Assets.get(this.getChibiKey());
    const sz = 92;
    const res = this.getResonance();
    const mainBiome = this.weaponSlots.length ? window.GAME_CONFIG.biomes.find(b => b.id === this.weaponSlots[0]) : null;
    const auraColor = res ? res.color : (mainBiome ? mainBiome.accentColor : null);

    // 1. Vẽ Tàn Ảnh Lướt Né / Tàn Ảnh Hoàng Kim (Perfect Dodge)
    for (const a of this.afterimages) {
      const dashStrip = window.Assets.get("player_dash_side");
      ctx.save();
      ctx.globalAlpha = a.alpha * 0.75;
      ctx.translate(Math.round(a.x), Math.round(a.y));
      if (dashStrip && (a.dir === "LEFT" || a.dir === "RIGHT")) {
        if (a.dir === "LEFT") ctx.scale(-1, 1);
        window.SpriteFX.drawTinted(
          ctx, dashStrip, 1 * 96, 0, 96, 96,
          -sz / 2, -sz + 6, sz, sz,
          a.gold ? "#ffd647" : "#45f0df", a.gold ? 0.65 : 0.25
        );
      } else if (chibiImg) {
        const f = a.dir === "DOWN" ? 0 : (a.dir === "UP" ? 3 : 2);
        if (a.dir === "LEFT") ctx.scale(-1, 1);
        ctx.drawImage(chibiImg, f * 48, 0, 48, 48, -40, -76, 80, 80);
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    // 2. Bóng chân + Hào quang Tất Bạo (Perfect Dodge) + Chấm chỉ hướng 4-Dir
    ctx.fillStyle = "rgba(20, 14, 10, 0.36)";
    ctx.fillRect(-18, -2, 36, 8);

    if (this.perfectDodgeCrit) {
      ctx.save();
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -2, 24, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const aimVec = this.getDirectionVector(this.aimDir || this.facingDir);
    ctx.save();
    ctx.fillStyle = this.perfectDodgeCrit ? "#ffd647" : "rgba(69, 240, 223, 0.78)";
    ctx.strokeStyle = "#14100d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(aimVec.dx * 22, 2 + aimVec.dy * 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Phi Kiếm Hộ Thể lơ lửng sau lưng khi không vung kiếm (Nhóm 1.2)
    if (this.state !== "ATTACKING") {
      const hoverY = -44 + Math.sin(this.idleCycle * 1.4) * 3.5;
      const sideOffset = this.facingDir === "LEFT" ? 18 : (this.facingDir === "RIGHT" ? -18 : -16);
      this.drawBladeAt(ctx, sideOffset, hoverY, -Math.PI * 0.62, 34, 0, auraColor);
    }

    // 4. Kiếm Linh Thức Tỉnh (Ô 3 Nguyên Anh — Nhóm 4.2): bay vòng quanh chủ nhân
    if (this.hasAwakenedSpiritSword()) {
      const ox = Math.cos(this.spiritOrbitAngle) * 38;
      const oy = -34 + Math.sin(this.spiritOrbitAngle) * 16;
      this.drawBladeAt(ctx, ox, oy, this.spiritOrbitAngle + Math.PI * 0.5, 30, 2, "#ffd647");
    }

    let bobY = 0;
    let breathH = 0;
    let windupPullX = 0;
    let windupPullY = 0;

    if (this.state === "IDLE" && !forceMeditate) {
      breathH = Math.round(Math.sin(this.idleCycle) * 1.6);
    } else if (this.state === "WALK" || this.state === "RUN") {
      bobY = -Math.abs(Math.round(Math.sin(this.walkCycle * Math.PI * 0.5) * 3));
    } else if (this.state === "ATTACKING") {
      const { dx, dy } = this.getDirectionVector(this.attackDir);
      if (this.attackPhase === "WINDUP") {
        windupPullX = -dx * 4;
        windupPullY = -dy * 4;
      } else if (this.attackPhase === "ACTIVE" && dy !== 0) {
        // Nhấn rõ nhịp rướn thân theo trục dọc UP / DOWN
        windupPullY = dy * 5;
      }
    }

    // 5. Chọn đúng dải Sprite 96x96
    const tier = this.getAgeTier();
    const isMeditatingNow = forceMeditate || this.state === "MEDITATING";
    let stripKey = null;
    let stripFrame = 0;
    let stripFlip = false;

    if (isMeditatingNow) {
      stripKey = "player_meditate";
      stripFrame = Math.floor(this.meditateCycle) % 4;
      stripFlip = false;
    } else if (this.hurtAnimTimer > 0 && this.state !== "ATTACKING" && this.state !== "DASHING") {
      stripKey = "player_hurt_reincarnate";
      stripFrame = this.hurtAnimTimer > 180 ? 0 : (this.hurtAnimTimer > 90 ? 1 : 2);
      stripFlip = (this.facingDir === "LEFT");
    } else if (this.state === "ATTACKING") {
      if (this.attackDir === "UP") {
        if (tier === "middle" || tier === "elder") {
          stripKey = tier === "elder" ? "stage_elder_anim" : "stage_middle_anim";
          stripFrame = 1;
        } else {
          stripKey = "player_walk_up";
          stripFrame = this.attackPhase === "WINDUP" ? 0 : (this.attackPhase === "ACTIVE" ? 2 : 1);
        }
        stripFlip = (this.attackPhase === "ACTIVE" && this.attackType === "slash");
      } else if (this.attackDir === "DOWN") {
        if (this.attackType === "slash") {
          stripKey = "player_slash_down";
          stripFrame = this.attackPhase === "WINDUP" ? 1 : (this.attackPhase === "ACTIVE" ? 2 : 3);
          stripFlip = false;
        } else if (tier === "middle" || tier === "elder") {
          stripKey = tier === "elder" ? "stage_elder_anim" : "stage_middle_anim";
          stripFrame = 0;
          stripFlip = false;
        } else {
          stripKey = "player_slash_down";
          stripFrame = this.attackPhase === "WINDUP" ? 0 : (this.attackPhase === "ACTIVE" ? 2 : 3);
          stripFlip = false;
        }
      } else {
        stripKey = `player_${this.attackType}_side`;
        if (this.attackType === "slam") {
          stripFrame = this.attackPhase === "WINDUP" ? 1 : (this.attackPhase === "ACTIVE" ? 2 : 3);
        } else {
          stripFrame = this.attackPhase === "WINDUP" ? 0 : (this.attackPhase === "ACTIVE" ? 2 : (this.attackPhase === "RECOVERY" ? 1 : 3));
        }
        stripFlip = (this.attackDir === "LEFT");
      }
    } else if (this.state === "DASHING") {
      if (this.facingDir === "UP") {
        stripKey = tier === "elder" ? "stage_elder_anim" : (tier === "middle" ? "stage_middle_anim" : "player_walk_up");
        stripFrame = 1;
        stripFlip = false;
      } else {
        stripKey = "player_dash_side";
        stripFrame = Math.min(3, Math.floor((1 - this.dashTimer / 240) * 4));
        stripFlip = (this.facingDir === "LEFT") || (this.facingDir === "DOWN" && this.lastSideDir === "LEFT");
      }
    } else if (this.state === "WALK" || this.state === "RUN") {
      const stepFrame = Math.floor(this.walkCycle) % 4;
      if (tier === "middle" || tier === "elder") {
        stripKey = tier === "elder" ? "stage_elder_anim" : "stage_middle_anim";
        if (this.facingDir === "UP") {
          stripFrame = 1;
          stripFlip = (stepFrame % 2 === 1);
        } else if (this.facingDir === "DOWN") {
          stripFrame = 0;
          stripFlip = (stepFrame % 2 === 1);
        } else {
          stripFrame = 2;
          stripFlip = (this.facingDir === "LEFT");
          breathH = (stepFrame % 2 === 0) ? 1 : -1;
        }
      } else {
        if (this.facingDir === "UP") {
          stripKey = "player_walk_up";
          stripFlip = false;
        } else if (this.facingDir === "DOWN") {
          stripKey = "player_walk_down";
          stripFlip = false;
        } else {
          stripKey = this.state === "RUN" ? "player_run_side" : "player_walk_side";
          stripFlip = (this.facingDir === "LEFT");
        }
        stripFrame = stepFrame;
      }
    } else {
      if (tier === "middle" || tier === "elder") {
        stripKey = tier === "elder" ? "stage_elder_anim" : "stage_middle_anim";
        stripFrame = this.facingDir === "UP" ? 1 : (this.facingDir === "DOWN" ? 0 : 2);
        stripFlip = (this.facingDir === "LEFT");
      } else {
        if (this.facingDir === "DOWN") { stripKey = "player_walk_down"; stripFlip = false; }
        else if (this.facingDir === "UP") { stripKey = "player_walk_up"; stripFlip = false; }
        else { stripKey = "player_walk_side"; stripFlip = (this.facingDir === "LEFT"); }
        stripFrame = 0;
      }
    }

    const stripImg = stripKey ? window.Assets.get(stripKey) : null;
    if (stripImg) {
      ctx.save();
      if (this.invulnTimer > 0 && this.hurtFlashTimer <= 0 && Math.floor(this.invulnTimer / 65) % 2 === 0) {
        ctx.globalAlpha = 0.62;
      }
      ctx.translate(windupPullX, windupPullY + bobY);
      if (stripFlip) ctx.scale(-1, 1);

      const drawH = sz + breathH;
      const drawY = -drawH + 6;
      const flashAlpha = this.hurtFlashTimer > 0 ? 0.85 : 0;
      window.SpriteFX.drawTinted(
        ctx, stripImg,
        stripFrame * 96, 0, 96, 96,
        -sz / 2, drawY, sz, drawH,
        "#ffffff", flashAlpha
      );
      ctx.restore();
    } else if (chibiImg) {
      ctx.save();
      const f = this.facingDir === "DOWN" ? 0 : (this.facingDir === "UP" ? 3 : 2);
      if (this.facingDir === "LEFT") ctx.scale(-1, 1);
      ctx.drawImage(chibiImg, f * 48, 0, 48, 48, -40, -76 + bobY, 80, 80);
      ctx.restore();
    }

    // 6. Vẽ Bản Mệnh Kiếm xoay theo tay + Vệt Kiếm Khí 4 hướng (tăng kích cỡ & viền kim quang ở Nhịp 3 Tam Thức!)
    if (this.state === "ATTACKING") {
      const cfg = window.GAME_CONFIG.attacks[this.attackType];
      const elemColor = res ? res.color : (mainBiome ? mainBiome.accentColor : cfg.color);
      const isFinisher = (this.currentSwingCombo === 3);
      const scale3 = isFinisher ? 1.22 : 1.0;

      let ang = 0;
      if (this.attackDir === "LEFT") ang = Math.PI;
      else if (this.attackDir === "DOWN") ang = Math.PI / 2;
      else if (this.attackDir === "UP") ang = -Math.PI / 2;

      ctx.save();
      ctx.translate(0, -22);
      ctx.rotate(ang);

      if (this.attackPhase === "WINDUP") {
        this.drawBladeAt(ctx, -8, -14, -1.2, 34, 0, elemColor);
      } else if (this.attackPhase === "ACTIVE") {
        if (this.attackType === "slash") {
          ctx.strokeStyle = "#14100d";
          ctx.lineWidth = isFinisher ? 13 : 10;
          ctx.beginPath(); ctx.arc(20, 0, 52 * scale3, -1.02, 1.02); ctx.stroke();
          ctx.strokeStyle = elemColor;
          ctx.lineWidth = isFinisher ? 7 : 5;
          ctx.beginPath(); ctx.arc(20, 0, 52 * scale3, -0.96, 0.96); ctx.stroke();
          if (isFinisher || res) {
            ctx.strokeStyle = res?.color2 || "#ffd647";
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(20, 0, 56 * scale3, -0.90, 0.90); ctx.stroke();
          }
          this.drawBladeAt(ctx, 42 * scale3, 20, 0.62, Math.round(42 * scale3), 0, elemColor);
        } else if (this.attackType === "thrust") {
          const reach = Math.round(104 * scale3);
          ctx.fillStyle = "#14100d";
          ctx.fillRect(8, -8, reach, 16);
          ctx.fillStyle = elemColor;
          ctx.fillRect(10, -5, reach - 4, 10);
          ctx.fillStyle = isFinisher ? "#ffd647" : "#ffffff";
          ctx.fillRect(16, -2, reach - 14, 4);
          this.drawBladeAt(ctx, Math.round(58 * scale3), 0, 0, Math.round(44 * scale3), 0, elemColor);
        } else {
          const box = Math.round(76 * scale3);
          ctx.fillStyle = "#14100d";
          ctx.fillRect(6, -box / 2, box, box);
          ctx.fillStyle = elemColor;
          ctx.fillRect(10, -box / 2 + 4, box - 8, box - 8);
          ctx.strokeStyle = isFinisher ? "#ffd647" : "#fff3d1";
          ctx.lineWidth = isFinisher ? 3 : 2;
          ctx.strokeRect(14, -box / 2 + 10, box - 16, box - 20);
          this.drawBladeAt(ctx, 38 * scale3, 4, 0.15, Math.round(46 * scale3), 0, elemColor);
        }
      } else {
        this.drawBladeAt(ctx, 22, 14, 0.78, 34, 0, null);
      }
      ctx.restore();
    }

    ctx.restore();

    if (debug) {
      ctx.save();
      ctx.strokeStyle = "#38f0df";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.x - 6, this.y); ctx.lineTo(this.x + 6, this.y);
      ctx.moveTo(this.x, this.y - 6); ctx.lineTo(this.x, this.y + 6);
      ctx.stroke();

      const hb = this.getActiveHitbox();
      if (hb) {
        ctx.strokeStyle = "#ff2a2a";
        ctx.lineWidth = 2;
        ctx.fillStyle = "rgba(255, 42, 42, 0.28)";
        ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
        ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(hb.cx + hb.dx * 16, hb.cy + hb.dy * 16);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
};
