window.Player = class Player {
  constructor(x, y, meta = null) {
    this.x = x;
    this.y = y;
    this.realmIndex = 0;
    this.daoName = meta?.daoName || "";
    this.gender = meta?.gender === "female" ? "female" : "male";
    this.appearance = window.CharVisuals
      ? window.CharVisuals.normalizeAppearance(meta?.appearance)
      : { faceStyle: "auto", skinTone: "natural", hairStyle: "dao_bun", markStyle: "auto", sleeveStyle: "auto", hatMode: "auto", backGear: "auto", hipGear: "auto" };
    this.syncGearVisuals = meta?.syncGearVisuals !== false;
    this.equippedGear = { helm: null, armor: null, gloves: null, cloak: null, boots: null, accessory: null };
    this.bagGear = [];
    this.gearStats = null;
    this.luuBuffTimer = 0;
    this.herbUseCooldown = 0;
    this.alphaSlowTimer = 0;
    this.inArrayBuff = false;
    this.thuLiemMode = false;
    this.autoSalvageMode = "off"; // off | common | spirit
    this.insuredGearIds = [];     // tối đa 2 uid Bảo Hộ Luân Hồi trong Hành Trang
    this.quickBeltItem = "herb";  // herb | linh_lo | han | luu | pha | tho
    this.goldenMeridianBonus = 0;
    this.title = "";
    this.ngoDaoPoints = meta?.ngoDaoPoints || 0;
    this.daoTalents = {
      kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0,
      ...(meta?.daoTalents || {})
    };
    this.scrolls = []; // ["thanHanh", "thienCong", "tuLinh"]
    this.scrollLevels = { thanHanh: 0, thienCong: 0, tuLinh: 0 };

    const bonusLife = (this.daoTalents.truongSinh || 0) * 8;
    this.lifespan = 60.0 + bonusLife;
    this.maxLifespan = 60.0 + bonusLife;
    this.lifeNumber = 1;
    this.extremeForgeStacks = 0;
    this.weaponRefineLv = 0; // Tôi Luyện Mũi Kiếm +0 → +5 tại Luyện Khí Đường
    this.spiritDewTimer = 0; // Tụ Khí Linh Lộ (Dược Đường): +35% hồi Khí & +10% tốc chạy

    this.weaponSlots = [];
    this.weaponOriginRealm = 0;
    this.selectedReforgeSlot = 0;
    this.elixirs = { han: 1, luu: 1, pha: 1, tho: 0, linh_lo: 0 };

    this.maxHp = 100;
    this.maxQi = 60;
    this.syncDerivedStats();
    this.hp = this.maxHp;
    this.qi = this.maxQi;
    this.exp = 0;

    this.facingDir = "DOWN";
    this.aimDir = "DOWN";
    this.aimAngle = Math.PI * 0.5;
    this.lastSideDir = "RIGHT";
    this.state = "IDLE"; // IDLE | WALK | RUN | ATTACKING | DASHING | MEDITATING
    this.selectedStance = "slash";

    // Bộ đếm Combat 4 pha + Chuỗi Tam Thức Liên Hoàn (1 -> 2 -> 3) & Tam Tài Kiếm Quyết
    this.attackType = null;
    this.attackDir = "RIGHT";
    this.attackAngle = null;
    this.attackPhase = "NONE";
    this.phaseTimer = 0;
    this.hitstopTimer = 0;
    this.hasHitSet = new Set();
    this.bufferedAttack = null;
    this.bufferTimer = 0;
    this.currentSwingCrit = false;
    this.swingUsedPerfectCrit = false;
    this.comboStep = 0;
    this.comboStances = [];
    this.currentSwingCombo = 1;
    this.currentSwingTamTai = false;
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

    // Hàng đợi hiệu ứng đặc biệt 3 độ tuổi, Tam Tài & Kiếm Linh Ô 3 Nguyên Anh
    this.pendingMiddlePulse = false;
    this.pendingFire6Nova = false;
    this.pendingTamTaiShockwave = false;
    this.swordQiQueue = [];
    this.spiritOrbitAngle = 0;
    this.spiritAutoTimer = 1.2;

    this.dashDirX = 1;
    this.dashDirY = 0;
    this.invulnTimer = 0;
    this.hurtAnimTimer = 0;
    this.hurtFlashTimer = 0;
    this.castAnimTimer = 0;
    this.hurtPushVx = 0;
    this.hurtPushVy = 0;
    this.afterimages = [];
    this.dustQueue = [];
    this.stepSoundQueue = [];
    this.footprints = [];
    this.windLines = [];

    this.vx = 0;
    this.vy = 0;
    this.brakeTimer = 0;
    this.lastStepHalf = 0;
    this.realmTrailTimer = 0;
    this.currentBiomeId = "village";

    this.idleCycle = 0;
    this.walkCycle = 0;
    this.meditateCycle = 0;
    this.runDustTimer = 0;
    this.dashAfterimageTimer = 0;
    this.animScaleX = 1;
    this.animScaleY = 1;
    this.animTilt = 0;
    this.animOffsetX = 0;
    this.animOffsetY = 0;
    this.animBobY = 0;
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
    return (Array.isArray(this.scrolls) && this.scrolls.includes(id)) || ((this.scrollLevels?.[id] || 0) > 0);
  }

  getScrollLevel(id) {
    const lv = Number(this.scrollLevels?.[id]) || 0;
    if (lv > 0) return Math.min(3, lv);
    return (Array.isArray(this.scrolls) && this.scrolls.includes(id)) ? 1 : 0;
  }

  setScrollLevel(id, lv) {
    if (!id || !window.GAME_CONFIG.scrollTypes[id]) return false;
    const clamped = Math.max(0, Math.min(3, Math.floor(lv || 0)));
    if (!this.scrollLevels) this.scrollLevels = { thanHanh: 0, thienCong: 0, tuLinh: 0 };
    const prev = this.getScrollLevel(id);
    this.scrollLevels[id] = Math.max(prev, clamped);
    if (this.scrollLevels[id] > 0) {
      if (!Array.isArray(this.scrolls)) this.scrolls = [];
      if (!this.scrolls.includes(id)) this.scrolls.push(id);
    }
    return this.scrollLevels[id] > prev;
  }

  addScroll(id, lv = 1) {
    return this.setScrollLevel(id, Math.max(1, lv));
  }

  getScrollDisplayList() {
    const labels = ["", "Bậc 1", "Bậc 2 Chân Giải", "Bậc 3 Đại Thành"];
    return Object.keys(window.GAME_CONFIG.scrollTypes).map(id => {
      const lv = this.getScrollLevel(id);
      if (lv <= 0) return null;
      const base = window.GAME_CONFIG.scrollTypes[id].name.replace(" Tàn Quyển", "");
      return `${base} (${labels[lv]})`;
    }).filter(Boolean);
  }

  recomputeGearStats() {
    this.gearStats = window.EquipmentSystem
      ? window.EquipmentSystem.computeGearStats(this)
      : {
          maxHp: 0, maxQi: 0, hpRegen: 0, qiRegen: 0, armorPct: 0, swordDmgPct: 0,
          slashDmgPct: 0, thrustDmgPct: 0, slamDmgPct: 0, skillDmgPct: 0,
          critChancePct: 0, critDmgPct: 0, critHeal: 0, atkSpdPct: 0, moveSpdPct: 0,
          cdrPct: 0, dashSavePct: 0, magnetPx: 0, forgeSpdPct: 0, luckPct: 0,
          hazardResPct: 0, poisonResPct: 0, lavaResPct: 0, thunderResPct: 0,
          overRealmCount: 0, equippedCount: 0, totalGearScore: 0, activeSets: [], specials: {}
        };
    return this.gearStats;
  }

  getGearStats() {
    return this.gearStats || this.recomputeGearStats();
  }

  getEffectiveAppearance() {
    return window.EquipmentSystem
      ? window.EquipmentSystem.resolveVisualAppearance(this)
      : this.appearance;
  }

  getMagnetBonus() {
    const lv = this.getScrollLevel("thanHanh");
    return ([0, 45, 75, 110][lv] || 0) + Math.round(this.getGearStats().magnetPx || 0);
  }

  // Tổng điểm ☯ Ngộ Đạo đã đạt được (điểm dư + điểm đã khảm vào Thiên Phú Đạo Quả — F3)
  getTotalEarnedNgoDao() {
    const spent = Object.values(this.daoTalents || {}).reduce((sum, v) => sum + (Number(v) || 0), 0);
    return Math.max(0, (this.ngoDaoPoints || 0) + spent);
  }

  getSwordDmgMult() {
    const kiemLv = this.daoTalents?.kiemDao || 0;
    const totalNgoDao = this.getTotalEarnedNgoDao();
    const refineMult = 1 + (this.weaponRefineLv || 0) * 0.07;
    const gearMult = 1 + (this.getGearStats().swordDmgPct || 0) * 0.01;
    const arrayMult = this.inArrayBuff ? 1.12 : 1.0;
    const goldenMult = 1 + Math.min(3, this.goldenMeridianBonus || 0) * 0.05;
    return (1 + kiemLv * 0.10) * (1 + totalNgoDao * 0.03) * refineMult * gearMult * arrayMult * goldenMult;
  }

  getForgeSpeedMult() {
    const ageMult = this.getAgeTier() === "middle" ? 1.15 : 1.0;
    const danLv = this.daoTalents?.danKhi || 0;
    const tcLv = this.getScrollLevel("thienCong");
    const scrollMult = 1 + ([0, 0.18, 0.28, 0.40][tcLv] || 0);
    const gearMult = 1 + (this.getGearStats().forgeSpdPct || 0) * 0.01;
    return ageMult * (1 + danLv * 0.12) * scrollMult * gearMult;
  }

  getEffectiveCritChance() {
    const base = (this.getAgeTier() === "elder" ? 0.30 : 0.06) + (this.daoTalents?.kiemDao || 0) * 0.04;
    return Math.min(0.95, base + (this.getGearStats().critChancePct || 0) * 0.01);
  }

  getEffectiveCritMult() {
    return 1.5 + (this.getGearStats().critDmgPct || 0) * 0.01;
  }

  getEffectiveQiRegenRate() {
    const linhLv = this.daoTalents?.linhMach || 0;
    const tlLv = this.getScrollLevel("tuLinh");
    const scrollRegen = 1 + ([0, 0.22, 0.35, 0.50][tlLv] || 0);
    const dewRegen = this.spiritDewTimer > 0 ? 1.35 : 1.0;
    const luuRegen = this.luuBuffTimer > 0 ? 1.40 : 1.0;
    const arrayRegen = this.inArrayBuff ? 1.25 : 1.0;
    const goldenRegen = 1 + Math.min(3, this.goldenMeridianBonus || 0) * 0.08;
    const baseRegen = 8.4 * (this.getAgeTier() === "elder" ? 1.25 : 1.0) * (1 + linhLv * 0.14) * scrollRegen * dewRegen * luuRegen * arrayRegen * goldenRegen;
    return baseRegen + (this.getGearStats().qiRegen || 0);
  }

  getStancePreviewDamage(stance = "slash") {
    const cfg = window.GAME_CONFIG.attacks[stance] || window.GAME_CONFIG.attacks.slash;
    const gs = this.getGearStats();
    const stPct = stance === "slash" ? gs.slashDmgPct : (stance === "thrust" ? gs.thrustDmgPct : gs.slamDmgPct);
    const overPenalty = this.isOverRealmWeapon() ? 0.5 : 1.0;
    const iceThrustMult = (stance === "thrust" && this.weaponSlots.includes("ice")) ? (1 + 0.20 * overPenalty) : 1.0;
    return this.computeBaseSwordDamage(cfg.damage) * (1 + (stPct || 0) * 0.01) * iceThrustMult;
  }

  getAgeTier() {
    const pct = this.lifespan / Math.max(1, this.maxLifespan);
    if (pct >= 0.55) return "young";
    if (pct >= 0.20) return "middle";
    return "elder";
  }

  getGenderLabel() {
    return this.gender === "female" ? "Nữ Tu" : "Nam Tu";
  }

  getRobeName() {
    return window.CharVisuals
      ? window.CharVisuals.getRobeName(this.realmIndex, this.getEffectiveAppearance())
      : "Áo Vải Tán Tu";
  }

  getPortraitMood() {
    if (this.hurtFlashTimer > 0 || (this.hp / Math.max(1, this.maxHp)) < 0.28) return "hurt";
    if (this.state === "MEDITATING") return "meditate";
    if (this.state === "ATTACKING" || this.perfectDodgeCrit) return "battle";
    return "calm";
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
    const thLv = this.getScrollLevel("thanHanh");
    const scrollSpd = 1 + ([0, 0.08, 0.13, 0.18][thLv] || 0);
    const dewSpd = (this.spiritDewTimer || 0) > 0 ? 1.10 : 1.0;
    const luuSpd = (this.luuBuffTimer || 0) > 0 ? 1.20 : 1.0;
    const chillMult = (this.alphaSlowTimer || 0) > 0 ? 0.72 : 1.0;
    const gearSpd = 1 + (this.getGearStats().moveSpdPct || 0) * 0.01;
    return Math.round((running ? 245 : 180) * ageSpd * scrollSpd * dewSpd * luuSpd * chillMult * gearSpd * (this.terrainSpeedMult || 1.0));
  }

  getEffectiveMaxHp() {
    const truongLv = this.daoTalents?.truongSinh || 0;
    const base = this.getRealm().maxHp + truongLv * 18;
    const ageAdjusted = this.getAgeTier() === "elder" ? Math.round(base * 0.90) : base;
    return ageAdjusted + Math.round(this.getGearStats().maxHp || 0);
  }

  getEffectiveMaxQi() {
    const linhLv = this.daoTalents?.linhMach || 0;
    return this.getRealm().maxQi + linhLv * 12 + Math.round(this.getGearStats().maxQi || 0);
  }

  syncDerivedStats() {
    this.recomputeGearStats();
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

  // Đảo thứ tự Ô Nguyên Tố tự do tại Làng / Phòng Thử Nghiệm để đổi Cộng Hưởng Ô 1 + Ô 2 (F4)
  swapWeaponSlots(idxA = 0, idxB = 1) {
    if (this.weaponSlots.length < 2) return false;
    const a = Math.max(0, Math.min(this.weaponSlots.length - 1, idxA));
    const b = Math.max(0, Math.min(this.weaponSlots.length - 1, idxB));
    if (a === b) return false;
    const tmp = this.weaponSlots[a];
    this.weaponSlots[a] = this.weaponSlots[b];
    this.weaponSlots[b] = tmp;
    return true;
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

  // Ưu tiên nghiêm ngặt Cộng Hưởng từ Ô 1 + Ô 2 (chỉ xét sang Ô 3 nếu Ô 1 === Ô 2 — F4)
  getResonance() {
    if (this.weaponSlots.length < 2) return null;
    const s0 = this.weaponSlots[0];
    const s1 = this.weaponSlots[1];
    if (s0 && s1 && s0 !== s1) {
      const key01 = [s0, s1].sort().join("+");
      if (window.GAME_CONFIG.resonances[key01]) return window.GAME_CONFIG.resonances[key01];
    }
    const s2 = this.weaponSlots[2];
    if (s0 && s2 && s0 !== s2) {
      const key02 = [s0, s2].sort().join("+");
      if (window.GAME_CONFIG.resonances[key02]) return window.GAME_CONFIG.resonances[key02];
    }
    if (s1 && s2 && s1 !== s2) {
      const key12 = [s1, s2].sort().join("+");
      if (window.GAME_CONFIG.resonances[key12]) return window.GAME_CONFIG.resonances[key12];
    }
    return null;
  }

  getArtifactName() {
    const refineTag = (this.weaponRefineLv || 0) > 0 ? ` [Tôi +${this.weaponRefineLv}]` : "";
    if (this.weaponSlots.length === 0) return "Phôi Kiếm Sắt Thô" + refineTag;
    const main = this.weaponSlots[0];
    const b = window.GAME_CONFIG.biomes.find(x => x.id === main);
    const awk = this.getAwakeningType();
    const suffix = this.extremeForgeStacks > 0 ? ` +${this.extremeForgeStacks}` : "";
    const awkTag = awk ? " [Thức Tỉnh]" : "";
    return (b ? b.weaponName : "Bản Mệnh Linh Kiếm") + suffix + refineTag + awkTag;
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

  // Đột Phá ở Luyện Khí..Nguyên Anh, VÀ ở Hóa Thần (realmIndex === 4) cho phép mở Vòng Lặp Hóa Thần Viên Mãn (F10)!
  canBreakthrough() {
    if (this.realmIndex === 4) return true;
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
    this.aimAngle = Math.atan2(iy, ix);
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

  consumePerfectDodgeCrit() {
    if (this.swingUsedPerfectCrit) {
      this.perfectDodgeCrit = false;
      this.swingUsedPerfectCrit = false;
    }
  }

  triggerAttack(stance, dirOverride = null, exactAngle = null) {
    const atk = stance || this.selectedStance;
    const targetDir = dirOverride || this.aimDir || this.facingDir;
    const bufferWindow = window.GAME_CONFIG.inputBufferMs || 150;

    if (this.state === "ATTACKING") {
      this.bufferedAttack = { stance: atk, dir: targetDir, angle: exactAngle };
      this.bufferTimer = bufferWindow;
      return;
    }
    if (this.state === "DASHING") {
      if (this.dashTimer <= 110) {
        this.bufferedAttack = { stance: atk, dir: targetDir, angle: exactAngle };
        this.bufferTimer = bufferWindow;
      }
      return;
    }

    if (this.isOverRealmWeapon() && this.qi >= 4) {
      this.qi -= 4;
    }

    // Nhịp Tam Thức Liên Hoàn (1 -> 2 -> 3) + Tam Tài Kiếm Quyết (3 thế khác nhau J+K+L — F16)
    if (this.comboResetTimer > 0 && this.comboStep < 3) {
      this.comboStep++;
      this.comboStances.push(atk);
    } else {
      this.comboStep = 1;
      this.comboStances = [atk];
    }
    this.currentSwingCombo = this.comboStep;
    this.currentSwingTamTai = (this.currentSwingCombo === 3 && new Set(this.comboStances).size === 3);
    this.comboResetTimer = 1750;

    this.state = "ATTACKING";
    this.attackType = atk;
    this.attackDir = targetDir;
    if (typeof exactAngle === "number" && Number.isFinite(exactAngle)) {
      this.attackAngle = exactAngle;
      this.aimAngle = exactAngle;
    } else if (atk === "thrust" && typeof this.aimAngle === "number") {
      this.attackAngle = this.aimAngle;
    } else {
      const dv = this.getDirectionVector(targetDir);
      this.attackAngle = Math.atan2(dv.dy, dv.dx);
    }
    this.facingDir = targetDir;
    this.aimDir = targetDir;
    if (targetDir === "LEFT" || targetDir === "RIGHT") this.lastSideDir = targetDir;

    const cfg = window.GAME_CONFIG.attacks[atk];
    const ageSpd = this.getAgeTier() === "young" ? 0.90 : 1.0;
    const arraySpd = this.inArrayBuff ? (1 / 1.12) : 1.0;
    const gearSpd = 1 / (1 + (this.getGearStats().atkSpdPct || 0) * 0.01);
    this.attackPhase = "WINDUP";
    this.phaseTimer = cfg.windup * ageSpd * arraySpd * gearSpd * window.GAME_CONFIG.attackSpeedMultiplier;
    this.lungeRemaining = 0;
    this.hasHitSet.clear();
    this.currentSwingCrit = false;
    this.swingUsedPerfectCrit = false;
    this.expression = this.currentSwingCombo === 3 ? 2 : 1;
    this.exprTimer = 480;
    this.isMakingNoise = true;

    if (window.Audio8Bit) {
      window.Audio8Bit.play(atk);
      if (this.currentSwingTamTai) window.Audio8Bit.play("tam_tai");
      else if (this.currentSwingCombo === 3) window.Audio8Bit.play("combo3");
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
    const tlLv = this.getScrollLevel("tuLinh");
    const gsDash = this.getGearStats();
    const dashMult = ([1.0, 0.85, 0.76, 0.68][tlLv] || 1.0) * (1 - (gsDash.dashSavePct || 0) * 0.01);
    const dashCost = Math.max(2, Math.round(baseCost * dashMult));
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
    this.aimAngle = Math.atan2(this.dashDirY, this.dashDirX);
    if (Math.abs(this.dashDirX) >= Math.abs(this.dashDirY)) {
      this.facingDir = this.dashDirX >= 0 ? "RIGHT" : "LEFT";
      this.lastSideDir = this.facingDir;
    } else {
      this.facingDir = this.dashDirY >= 0 ? "DOWN" : "UP";
    }
    this.aimDir = this.facingDir;

    if (dangerNear) {
      this.qi = Math.min(this.maxQi, this.qi + 12);
      if (gsDash.specials?.wanderer_6) {
        this.hp = Math.min(this.maxHp, this.hp + 12);
      }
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
        this.dashCooldown = 140;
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
    const cdrMult = 1 - (this.getGearStats().cdrPct || 0) * 0.01;
    this.skillCooldown = Math.round((window.GAME_CONFIG.skillCooldownMs || 4000) * cdrMult);

    if (targetX !== null && targetY !== null && this.state !== "ATTACKING") {
      const dx = targetX - this.x;
      const dy = targetY - (this.y - 22);
      this.aimAngle = Math.atan2(dy, dx);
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
    const cdrMult = 1 - (this.getGearStats().cdrPct || 0) * 0.01;
    this.ultimateCooldown = Math.round((window.GAME_CONFIG.ultimateCooldownMs || 18000) * cdrMult);
    if (this.state === "MEDITATING") this.state = "IDLE";
    this.expression = 2;
    this.exprTimer = 900;
    return { ok: true, elems: [...this.weaponSlots] };
  }

  takeDamage(dmg, sourceX = null, sourceY = null, ignoreArmor = false) {
    if (this.invulnTimer > 0) return false;
    if (this.godMode) {
      dmg = 0;
    } else if (!ignoreArmor) {
      const armor = this.getGearStats().armorPct || 0;
      if (armor > 0) dmg = Math.max(1, Math.round(dmg * (1 - armor * 0.01)));
    }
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

  getAttackVector() {
    if (this.attackType === "thrust" && typeof this.attackAngle === "number" && Number.isFinite(this.attackAngle)) {
      return { dx: Math.cos(this.attackAngle), dy: Math.sin(this.attackAngle) };
    }
    return this.getDirectionVector(this.attackDir);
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
    const { dx, dy } = this.getAttackVector();

    const isFinisher = (this.currentSwingCombo === 3);
    const isTamTai = !!this.currentSwingTamTai;
    const sizeScale = (isFinisher ? 1.22 : 1.0) * (isTamTai ? 1.12 : 1.0);

    // Đâm 8 hướng / góc con trỏ: mở rộng AABB bao phủ đường đâm xiên mượt mà
    let w, h;
    if (this.attackType === "thrust") {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      w = Math.round((ax * cfg.hitboxW + ay * cfg.hitboxH) * sizeScale);
      h = Math.round((ay * cfg.hitboxW + ax * cfg.hitboxH) * sizeScale);
    } else {
      const isVertical = (Math.abs(dy) > Math.abs(dx));
      w = Math.round((isVertical ? cfg.hitboxH : cfg.hitboxW) * sizeScale);
      h = Math.round((isVertical ? cfg.hitboxW : cfg.hitboxH) * sizeScale);
    }
    const cx = this.x + dx * cfg.offset;
    const cy = (this.y - 20) + dy * cfg.offset;

    const overPenalty = this.isOverRealmWeapon() ? 0.5 : 1.0;
    const iceThrustMult = (this.attackType === "thrust" && this.weaponSlots.includes("ice"))
      ? (1 + 0.20 * overPenalty) : 1.0;
    const thunderBiomeMult = (this.inThunderBiome && this.weaponSlots.includes("thunder"))
      ? 1.20 : 1.0;
    const gs = this.getGearStats();
    const stPct = this.attackType === "slash" ? gs.slashDmgPct : (this.attackType === "thrust" ? gs.thrustDmgPct : gs.slamDmgPct);
    const stanceGearMult = 1 + (stPct || 0) * 0.01;
    const critMult = this.currentSwingCrit ? this.getEffectiveCritMult() : 1.0;
    const fire6Bonus = (isFinisher && gs.specials?.fire_6) ? 0.25 : 0;
    const tamTaiBonus = isTamTai ? 0.25 : 0;
    const comboMult = isFinisher ? (1.35 + fire6Bonus + tamTaiBonus) : 1.0;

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
        this.computeBaseSwordDamage(cfg.damage) * stanceGearMult * iceThrustMult * thunderBiomeMult * critMult * comboMult
      )),
      attackType: this.attackType,
      isCrit: this.currentSwingCrit,
      isFinisher,
      isTamTai,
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

    if (this.spiritDewTimer > 0) {
      this.spiritDewTimer = Math.max(0, this.spiritDewTimer - dt);
    }
    if (this.luuBuffTimer > 0) {
      this.luuBuffTimer = Math.max(0, this.luuBuffTimer - dt);
    }
    if (this.herbUseCooldown > 0) {
      this.herbUseCooldown = Math.max(0, this.herbUseCooldown - dt);
    }
    if (this.alphaSlowTimer > 0) {
      this.alphaSlowTimer = Math.max(0, this.alphaSlowTimer - dt);
    }

    const gsNow = this.getGearStats();
    const baseRegen = this.getEffectiveQiRegenRate();
    const medMult = this.state === "MEDITATING" ? 2.2 : 1.0;
    this.qi = Math.min(this.maxQi, this.qi + baseRegen * medMult * dt);
    if (gsNow.hpRegen > 0 && this.hp > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + gsNow.hpRegen * dt);
    }
    if (this.state === "MEDITATING") {
      this.hp = Math.min(this.maxHp, this.hp + 3.5 * dt);
      this.meditateCycle += dt * 5.8;
    }

    if (!this.inSafeZone && !this.freezeLifespan) {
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
      if (this.comboResetTimer <= 0) {
        this.comboStep = 0;
        this.comboStances = [];
      }
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dtMs);
    if (this.hurtAnimTimer > 0) this.hurtAnimTimer = Math.max(0, this.hurtAnimTimer - dtMs);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dtMs);
    if (this.castAnimTimer > 0) this.castAnimTimer = Math.max(0, this.castAnimTimer - dt);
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
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      this.footprints[i].life -= dt;
      if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
    }
    for (let i = this.windLines.length - 1; i >= 0; i--) {
      const w = this.windLines[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.life -= dt;
      if (w.life <= 0) this.windLines.splice(i, 1);
    }
    if (this.brakeTimer > 0) this.brakeTimer = Math.max(0, this.brakeTimer - dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dtMs);
      return;
    }
    this.isMakingNoise = false;

    // 1. ĐANG ĐÁNH: Root Motion Lock + Micro-Lunge + Hiệu ứng Tam Thức / Tam Tài / Lão Niên Kiếm Khí / Trung Niên Gom Trận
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
      const arraySpd = this.inArrayBuff ? (1 / 1.12) : 1.0;
      const gearSpd = 1 / (1 + (this.getGearStats().atkSpdPct || 0) * 0.01);
      const mult = (this.getAgeTier() === "young" ? 0.90 : 1.0) * arraySpd * gearSpd * window.GAME_CONFIG.attackSpeedMultiplier;

      if (this.phaseTimer <= 0) {
        if (this.attackPhase === "WINDUP") {
          this.attackPhase = "ACTIVE";
          this.phaseTimer = cfg.active * mult;

          const baseCritChance = this.getEffectiveCritChance();
          // Giữ trạng thái Tất Bạo (perfectDodgeCrit) cho tới khi đòn kiếm thực sự chém trúng mục tiêu (F16)!
          if (this.perfectDodgeCrit) {
            this.currentSwingCrit = true;
            this.swingUsedPerfectCrit = true;
          } else {
            this.currentSwingCrit = (Math.random() < baseCritChance);
            this.swingUsedPerfectCrit = false;
          }

          const { dx, dy } = this.getAttackVector();
          this.lungeDirX = dx;
          this.lungeDirY = dy;
          this.lungeRemaining = cfg.lunge || 9;

          if (this.currentSwingCombo === 3 && this.getAgeTier() === "middle") {
            this.pendingMiddlePulse = true;
          }
          if (this.currentSwingCombo === 3 && this.getGearStats().specials?.fire_6) {
            this.pendingFire6Nova = true;
          }
          if (this.currentSwingTamTai) {
            this.pendingTamTaiShockwave = true;
          }

          // Lão Niên: Khi nổ Chí Mạng (hoặc Tam Nguyên Vạn Kiếm Nhịp 3) tự phóng thêm Kiếm Khí tầm xa!
          const awk = this.getAwakeningType();
          if (this.currentSwingCombo === 3 && awk && awk.mode === "tri") {
            [-0.22, 0, 0.22].forEach((off, idx) => {
              const baseA = Math.atan2(dy, dx) + off;
              this.swordQiQueue.push({
                x: this.x + Math.cos(baseA) * 26,
                y: this.y - 22 + Math.sin(baseA) * 26,
                dx: Math.cos(baseA),
                dy: Math.sin(baseA),
                elem: this.weaponSlots[idx % this.weaponSlots.length] || "none",
                damage: Math.max(10, Math.round(this.computeBaseSwordDamage(20)))
              });
            });
          } else if (this.currentSwingCrit && this.getAgeTier() === "elder") {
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
            this.triggerAttack(nxt.stance, nxt.dir, nxt.angle);
            return;
          }
        } else {
          this.state = "IDLE";
          this.attackPhase = "NONE";
          if (this.bufferedAttack) {
            const nxt = this.bufferedAttack;
            this.bufferedAttack = null;
            this.triggerAttack(nxt.stance, nxt.dir, nxt.angle);
          }
        }
      }
      this.updateVisualMotion(dt);
      return;
    }

    // 2. ĐANG LƯỚT
    if (this.state === "DASHING") {
      const spd = this.getAgeTier() === "young" ? 515 : 460;
      this.x += this.dashDirX * spd * dt;
      this.y += this.dashDirY * spd * dt;
      this.clamp();
      this.dashTimer -= dtMs;
      this.dashAfterimageTimer -= dt;
      if (this.dashAfterimageTimer <= 0) {
        this.dashAfterimageTimer = 0.032;
        this.afterimages.push({ x: this.x, y: this.y, dir: this.facingDir, alpha: 0.52, gold: false });
      }
      if (this.dashTimer <= 0) {
        this.state = "IDLE";
        this.dashAfterimageTimer = 0;
        if (this.bufferedAttack) {
          const nxt = this.bufferedAttack;
          this.bufferedAttack = null;
          this.triggerAttack(nxt.stance, nxt.dir, nxt.angle);
        }
      }
      this.updateVisualMotion(dt);
      return;
    }

    // 3. DI CHUYỂN NHẠY KIỂU ARPG (GIA TỐC / GIẢM TỐC / PHANH 180° / ANALOG / THÂN PHÁP 5 CẢNH GIỚI)
    const len = Math.hypot(input.x, input.y);
    const baseSpeed = this.getEffectiveMoveSpeed(input.shift);
    const safeDt = Math.max(0, Math.min(0.05, dt || 0));

    if (len > 0 && this.state !== "MEDITATING") {
      const nx = input.x / len;
      const ny = input.y / len;
      const analogMag = (typeof input.mag === "number" && input.mag > 0)
        ? Math.max(0.35, Math.min(1, input.mag))
        : 1.0;
      const targetSpd = baseSpeed * analogMag;
      const tvx = nx * targetSpd;
      const tvy = ny * targetSpd;

      const curSpd = Math.hypot(this.vx, this.vy);
      let accelRate = 28; // ~0.08s đạt ~90% tốc độ — nhạy kiểu ARPG
      if (curSpd > 105) {
        const dot = (this.vx * nx + this.vy * ny) / curSpd;
        if (dot < -0.45 && this.brakeTimer <= 0) {
          // Phanh gắt khi ngoặt ngược hướng ~180°
          this.brakeTimer = 0.14;
          accelRate = 40;
          for (let b = 0; b < 3; b++) {
            this.dustQueue.push({
              x: this.x + (Math.random() - 0.5) * 10,
              y: this.y + 1 + (Math.random() - 0.5) * 4,
              vx: this.vx * 0.22 + (Math.random() - 0.5) * 24,
              vy: this.vy * 0.22 - 14 - Math.random() * 14,
              kind: "brake"
            });
          }
          if (this.realmIndex >= 2) {
            this.afterimages.push({ x: this.x, y: this.y, dir: this.facingDir, alpha: 0.36, gold: this.realmIndex === 2 });
          }
        }
      }

      const aBlend = 1 - Math.exp(-accelRate * safeDt);
      this.vx += (tvx - this.vx) * aBlend;
      this.vy += (tvy - this.vy) * aBlend;

      this.state = input.shift ? "RUN" : "WALK";
      this.isMakingNoise = input.shift;
      this.x += this.vx * safeDt;
      this.y += this.vy * safeDt;
      this.clamp();

      const moveSpd = Math.hypot(this.vx, this.vy);
      const spdRatio = Math.max(0.35, Math.min(1.35, moveSpd / Math.max(1, baseSpeed)));
      this.walkCycle += safeDt * (input.shift ? 13.5 : 9.2) * spdRatio;

      // Đồng bộ dấu chân, bụi địa hình và tiếng bước chân theo đúng nhịp tiếp đất
      const stepHalf = Math.floor(this.walkCycle);
      if (stepHalf !== this.lastStepHalf) {
        this.lastStepHalf = stepHalf;
        const isGlide = input.shift && this.realmIndex >= 3;
        this.stepSoundQueue.push({ isRun: !!input.shift, isGlide });
        const sideSign = (stepHalf % 2 === 0) ? 1 : -1;
        const perpX = -ny * 4.5 * sideSign;
        const perpY = nx * 2.5 * sideSign;
        if (this.footprints.length < 28) {
          this.footprints.push({
            x: this.x + perpX,
            y: this.y + 1 + perpY,
            biome: this.currentBiomeId || "village",
            isGlide,
            realm: this.realmIndex,
            life: isGlide ? 0.55 : 1.35,
            maxLife: isGlide ? 0.55 : 1.35
          });
        }
        if (!isGlide && (input.shift || stepHalf % 2 === 0)) {
          this.dustQueue.push({
            x: this.x - nx * 7 + perpX,
            y: this.y + 1 + perpY,
            vx: -nx * (14 + Math.random() * 18) + (Math.random() - 0.5) * 12,
            vy: -10 - Math.random() * 14,
            kind: input.shift ? "run" : "walk"
          });
        }
      }

      // Hiệu ứng Thân Pháp 5 Cảnh Giới khi chạy nhanh
      if (input.shift && moveSpd > 95) {
        this.runDustTimer -= safeDt;
        if (this.runDustTimer <= 0) {
          this.runDustTimer = this.realmIndex >= 3 ? 0.065 : 0.09;
          // Vệt gió / linh khí chạy nhanh (Trúc Cơ trở lên hoặc chạy nước rút)
          if (this.windLines.length < 22) {
            const wCol = this.realmIndex >= 4 ? "#e6fcff"
              : (this.realmIndex === 3 ? "#d59eff"
                : (this.realmIndex === 2 ? "#ffd647"
                  : (this.realmIndex === 1 ? "#72f5e6" : "rgba(255,250,235,0.72)")));
            this.windLines.push({
              x: this.x - nx * 10 + (Math.random() - 0.5) * 18,
              y: this.y - 14 - Math.random() * 34,
              vx: -nx * (65 + Math.random() * 45),
              vy: -ny * (45 + Math.random() * 30),
              len: 10 + Math.random() * (this.realmIndex >= 2 ? 12 : 7),
              ang: Math.atan2(ny, nx),
              color: wCol,
              life: 0.22,
              maxLife: 0.22
            });
          }
          if (this.realmIndex >= 3) {
            this.dustQueue.push({
              x: this.x - nx * 8 + (Math.random() - 0.5) * 10,
              y: this.y - 2 + (Math.random() - 0.5) * 4,
              vx: -nx * 24 + (Math.random() - 0.5) * 14,
              vy: -6 - Math.random() * 10,
              kind: "glide"
            });
          }
        }
        // Hóa Thần: Súc Địa Thành Thốn để lại tàn ảnh tiên quang mịn khi chạy nhanh
        if (this.realmIndex >= 4) {
          this.realmTrailTimer -= safeDt;
          if (this.realmTrailTimer <= 0) {
            this.realmTrailTimer = 0.095;
            this.afterimages.push({ x: this.x, y: this.y, dir: this.facingDir, alpha: 0.30, gold: false });
          }
        }
      } else {
        this.runDustTimer = 0;
        this.realmTrailTimer = 0;
      }

      if (Math.abs(nx) >= Math.abs(ny)) {
        this.facingDir = nx >= 0 ? "RIGHT" : "LEFT";
        this.lastSideDir = this.facingDir;
      } else {
        this.facingDir = ny >= 0 ? "DOWN" : "UP";
      }
      this.aimDir = this.facingDir;
    } else if (this.state !== "MEDITATING") {
      // Giảm tốc gọn ~0.10s
      const dBlend = 1 - Math.exp(-24 * safeDt);
      this.vx += (0 - this.vx) * dBlend;
      this.vy += (0 - this.vy) * dBlend;
      const remSpd = Math.hypot(this.vx, this.vy);
      if (remSpd > 6) {
        this.x += this.vx * safeDt;
        this.y += this.vy * safeDt;
        this.clamp();
      } else {
        this.vx = 0;
        this.vy = 0;
      }
      this.state = "IDLE";
      this.walkCycle = 0;
      this.lastStepHalf = 0;
      this.runDustTimer = 0;
      this.realmTrailTimer = 0;
    } else {
      this.vx = 0;
      this.vy = 0;
    }
    this.updateVisualMotion(dt);
  }

  updateVisualMotion(dt) {
    const safeDt = Math.max(0, Math.min(0.05, dt || 0));
    let targetSX = 1;
    let targetSY = 1;
    let targetTilt = 0;
    let targetOX = 0;
    let targetOY = 0;
    let targetBob = 0;
    let smoothRate = 16;

    const dirSign = this.facingDir === "LEFT" ? -1 : (this.facingDir === "RIGHT" ? 1 : 0);

    if (this.state === "ATTACKING") {
      const { dx, dy } = this.getAttackVector();
      const isFinisher = (this.currentSwingCombo === 3);
      if (this.attackPhase === "WINDUP") {
        targetOX = -dx * 4.5;
        targetOY = -dy * 4.0;
        targetSX = 1.07;
        targetSY = 0.93;
        targetTilt = -dx * 0.08;
        smoothRate = 24;
      } else if (this.attackPhase === "ACTIVE") {
        const punch = isFinisher || this.attackType === "slam" ? 1.3 : 1.0;
        targetOX = dx * 5.5 * punch;
        targetOY = dy * 5.0 * punch;
        targetSX = this.attackType === "slam" ? 0.92 : 1.08 * (isFinisher ? 1.04 : 1.0);
        targetSY = this.attackType === "slam" ? 1.11 : 0.94;
        targetTilt = dx * 0.11 * punch;
        smoothRate = 32;
      } else {
        targetOX = dx * 1.5;
        targetOY = dy * 1.2;
        smoothRate = 14;
      }
    } else if (this.state === "DASHING") {
      targetSX = 1.14;
      targetSY = 0.88;
      targetTilt = (this.dashDirX || dirSign) * 0.14;
      targetBob = -2.8;
      smoothRate = 28;
    } else if (this.state === "WALK" || this.state === "RUN") {
      const isRun = this.state === "RUN";
      const isGlide = isRun && this.realmIndex >= 3;
      if (isGlide) {
        // Nguyên Anh / Hóa Thần Ngự Phong: lướt nhẹ cách mặt đất êm ái
        const glideWave = Math.sin(this.idleCycle * 2.4);
        targetBob = (this.realmIndex >= 4 ? -8.5 : -6.0) + glideWave * 1.8;
        targetSY = 1.02 + glideWave * 0.015;
        targetSX = 0.985;
        targetTilt = dirSign * (this.realmIndex >= 4 ? 0.095 : 0.08);
        smoothRate = 18;
      } else {
        const stride = Math.sin(this.walkCycle * Math.PI * 0.5);
        const lift = Math.abs(stride);
        targetBob = -lift * (isRun ? 4.2 : 2.6);
        targetSY = 1 + (lift - 0.5) * (isRun ? 0.08 : 0.05);
        targetSX = 1 - (lift - 0.5) * (isRun ? 0.06 : 0.035);
        targetTilt = dirSign * (isRun ? 0.065 : 0.03) + stride * (isRun ? 0.025 : 0.014);
        smoothRate = 22;
      }
      if (this.brakeTimer > 0) {
        targetSX = 1.09;
        targetSY = 0.91;
        targetTilt = -dirSign * 0.10;
        smoothRate = 30;
      }
    } else if (this.state === "MEDITATING") {
      const floatWave = Math.sin(this.meditateCycle * 0.65);
      targetBob = -3.0 + floatWave * 2.8;
      targetSY = 1 + floatWave * 0.022;
      targetSX = 1 - floatWave * 0.015;
      smoothRate = 10;
    } else {
      const breath = Math.sin(this.idleCycle * 0.95);
      targetSY = 1 + breath * 0.024;
      targetSX = 1 - breath * 0.015;
      smoothRate = 12;
    }

    if (this.hurtAnimTimer > 0 && this.state !== "ATTACKING" && this.state !== "DASHING") {
      const recoil = Math.min(1, this.hurtAnimTimer / 270);
      targetSX += 0.10 * recoil;
      targetSY -= 0.10 * recoil;
      targetTilt += -dirSign * 0.12 * recoil;
      smoothRate = 26;
    }

    const alpha = 1 - Math.exp(-smoothRate * safeDt);
    this.animScaleX += (targetSX - this.animScaleX) * alpha;
    this.animScaleY += (targetSY - this.animScaleY) * alpha;
    this.animTilt += (targetTilt - this.animTilt) * alpha;
    this.animOffsetX += (targetOX - this.animOffsetX) * alpha;
    this.animOffsetY += (targetOY - this.animOffsetY) * alpha;
    this.animBobY += (targetBob - this.animBobY) * alpha;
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

  triggerCastPose(dur = 0.38) {
    this.castAnimTimer = dur;
  }

  resolveOriginalSprite(isMeditatingNow = false) {
    const tier = this.getAgeTier();
    let stripKey = null;
    let stripFrame = 0;
    let stripFlip = false;
    let breathH = 0;

    if (this.state === "IDLE" && !isMeditatingNow) {
      breathH = Math.round(Math.sin(this.idleCycle) * 1.6);
    }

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
        stripFrame = Math.max(0, Math.min(3, Math.floor((1 - this.dashTimer / 240) * 4)));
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

    return { stripKey, stripFrame, stripFlip, breathH };
  }

  draw(ctx, debug = false, forceMeditate = false) {
    const sz = 96;
    const tier = this.getAgeTier();
    const isMeditatingNow = forceMeditate || this.state === "MEDITATING";
    const res = this.getResonance();
    const mainBiome = this.weaponSlots.length ? window.GAME_CONFIG.biomes.find(b => b.id === this.weaponSlots[0]) : null;
    const auraColor = res ? res.color : (mainBiome ? mainBiome.accentColor : null);
    const effApp = this.getEffectiveAppearance();
    const cv = window.CharVisuals;
    const pose = cv ? cv.resolvePose(this, isMeditatingNow) : null;
    const charSheet = (cv && pose)
      ? cv.getCharacterSheet({
          gender: this.gender,
          ageTier: tier,
          realmIndex: this.realmIndex,
          corrupted: false,
          appearance: effApp
        }, pose.row)
      : null;

    // 0. Dấu chân & vòng khí Ngự Phong trên mặt đất theo 5 vùng địa hình
    for (const fp of this.footprints) {
      const a = Math.max(0, fp.life / fp.maxLife);
      ctx.save();
      if (fp.isGlide) {
        const prog = 1 - a;
        ctx.globalAlpha = a * 0.55;
        ctx.strokeStyle = fp.realm >= 4 ? "#9cf7ff" : "#d99bff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 7 + prog * 14, 3 + prog * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = a * 0.34;
        ctx.fillStyle = fp.biome === "ice" ? "#8ad8f0"
          : (fp.biome === "fire" ? "#4a241b"
            : (fp.biome === "thunder" ? "#4e3373"
              : (fp.biome === "wood" ? "#425930" : "#5c503e")));
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, 3.6, 1.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 0.5. Vệt gió / linh khí khi chạy nhanh
    for (const wl of this.windLines) {
      const a = Math.max(0, wl.life / wl.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.68;
      ctx.strokeStyle = wl.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wl.x, wl.y);
      ctx.lineTo(wl.x - Math.cos(wl.ang) * wl.len, wl.y - Math.sin(wl.ang) * wl.len);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Vẽ Tàn Ảnh Lướt Né / Tàn Ảnh Hoàng Kim từ Model CharVisuals 8-frame
    for (const a of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = a.alpha * 0.72;
      ctx.translate(Math.round(a.x), Math.round(a.y));
      if (charSheet && cv) {
        const aRow = a.dir === "UP" ? cv.ROWS.DASH_UP : (a.dir === "DOWN" ? cv.ROWS.DASH_DOWN : cv.ROWS.DASH_SIDE);
        if (cv.ensureRowBaked) cv.ensureRowBaked(charSheet, aRow);
        if (a.dir === "LEFT") ctx.scale(-1, 1);
        window.SpriteFX.drawTinted(
          ctx, charSheet,
          3 * cv.CELL, aRow * cv.CELL, cv.CELL, cv.CELL,
          -sz / 2, -sz + 11, sz, sz,
          a.gold ? "#ffd647" : (auraColor || "#45f0df"), a.gold ? 0.65 : 0.30
        );
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    // 2. Bóng chân động co giãn theo độ cao bước/lơ lửng + Hào Quang Dưới Chân 5 Cảnh Giới
    const liftFactor = Math.max(0, Math.min(1, -this.animBobY / 10));
    const shadowScale = 1 - liftFactor * 0.28;
    ctx.save();
    ctx.fillStyle = `rgba(20, 14, 10, ${(0.34 - liftFactor * 0.12).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16 * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (cv) {
      cv.drawUnderAura(ctx, this.realmIndex, this.idleCycle, auraColor, isMeditatingNow ? "MEDITATING" : this.state, false, effApp);
    }

    // Vòng Nhân Trận Hợp Nhất khi đứng trong kết giới Trận Pháp (F18)
    if (this.inArrayBuff) {
      ctx.save();
      ctx.strokeStyle = "#45f0df";
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.68 + Math.sin(this.idleCycle * 4) * 0.18;
      ctx.beginPath();
      ctx.ellipse(0, 1, 29, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.perfectDodgeCrit) {
      ctx.save();
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -2, 25, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const aimCos = Math.cos(this.aimAngle || 0);
    const aimSin = Math.sin(this.aimAngle || 0);
    ctx.save();
    ctx.fillStyle = this.perfectDodgeCrit ? "#ffd647" : (this.thuLiemMode ? "#7ef9ec" : (auraColor || "rgba(69, 240, 223, 0.78)"));
    ctx.strokeStyle = "#14100d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(aimCos * 22, 2 + aimSin * 14, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Dị Tượng / Pháp Tướng Sau Lưng Nhân Vật
    if (cv) {
      cv.drawBackAura(ctx, this.realmIndex, this.idleCycle, auraColor, false, effApp);
    }

    // 4. Kiếm Linh Thức Tỉnh (Ô 3 Nguyên Anh)
    if (this.hasAwakenedSpiritSword()) {
      const ox = Math.cos(this.spiritOrbitAngle) * 40;
      const oy = -38 + Math.sin(this.spiritOrbitAngle) * 16;
      this.drawBladeAt(ctx, ox, oy, this.spiritOrbitAngle + Math.PI * 0.5, 30, 2, this.thuLiemMode ? "#7ef9ec" : "#ffd647");
    }

    // 5. Vẽ Nhân Vật bằng Model CharVisuals 96×96 (3 độ tuổi Trẻ→Già, 8 frame mượt + nội suy 60fps)
    if (charSheet && cv && pose) {
      ctx.save();
      if (this.invulnTimer > 0 && this.hurtFlashTimer <= 0 && Math.floor(this.invulnTimer / 65) % 2 === 0) {
        ctx.globalAlpha = 0.62;
      }
      ctx.translate(this.animOffsetX, this.animOffsetY + this.animBobY);
      if (Math.abs(this.animTilt) > 0.001) ctx.rotate(this.animTilt);
      ctx.scale((pose.flip ? -1 : 1) * this.animScaleX, this.animScaleY);

      const drawY = -sz + 11;
      const flashAlpha = this.hurtFlashTimer > 0 ? 0.85 : 0;
      ctx.imageSmoothingEnabled = false;
      window.SpriteFX.drawTinted(
        ctx, charSheet,
        pose.frame * cv.CELL, pose.row * cv.CELL, cv.CELL, cv.CELL,
        -sz / 2, drawY, sz, sz,
        "#ffffff", flashAlpha
      );
      ctx.restore();
    } else {
      const { stripKey, stripFrame, stripFlip } = this.resolveOriginalSprite(isMeditatingNow);
      const stripImg = stripKey ? window.Assets.get(stripKey) : null;
      if (stripImg) {
        ctx.save();
        ctx.translate(this.animOffsetX, this.animOffsetY + this.animBobY);
        if (Math.abs(this.animTilt) > 0.001) ctx.rotate(this.animTilt);
        ctx.scale((stripFlip ? -1 : 1) * this.animScaleX, this.animScaleY);
        ctx.imageSmoothingEnabled = false;
        window.SpriteFX.drawTinted(ctx, stripImg, stripFrame * 96, 0, 96, 96, -sz / 2, -sz + 6, sz, sz, "#ffffff", this.hurtFlashTimer > 0 ? 0.85 : 0);
        ctx.restore();
      }
    }

    // 7. Vẽ Bản Mệnh Kiếm xoay theo tay + Vệt Kiếm Khí (Đâm [K] hỗ trợ xoay 8 hướng / góc con trỏ mượt mà!)
    if (this.state === "ATTACKING") {
      const cfg = window.GAME_CONFIG.attacks[this.attackType];
      const elemColor = res ? res.color : (mainBiome ? mainBiome.accentColor : cfg.color);
      const subColor = res?.color2 || "#ffd647";
      const comboStep = this.currentSwingCombo || 1;

      let ang = 0;
      if (this.attackType === "thrust" && typeof this.attackAngle === "number" && Number.isFinite(this.attackAngle)) {
        ang = this.attackAngle;
      } else if (this.attackDir === "LEFT") ang = Math.PI;
      else if (this.attackDir === "DOWN") ang = Math.PI / 2;
      else if (this.attackDir === "UP") ang = -Math.PI / 2;

      ctx.save();
      ctx.translate(0, -26);
      ctx.rotate(ang);

      if (this.attackPhase === "WINDUP") {
        const wRot = comboStep === 2 ? 1.15 : -1.2;
        const wy = comboStep === 2 ? 12 : -14;
        this.drawBladeAt(ctx, -8, wy, wRot, 34, 0, elemColor);
      } else if (this.attackPhase === "ACTIVE" && cv) {
        cv.drawWeaponSwingVFX(
          ctx,
          this.attackType,
          elemColor,
          subColor,
          comboStep,
          this.realmIndex,
          (bx, by, bRot, bSz) => this.drawBladeAt(ctx, bx, by, bRot, bSz, 0, elemColor)
        );
      } else {
        const rRot = comboStep === 2 ? -0.78 : 0.78;
        const ry = comboStep === 2 ? -14 : 14;
        this.drawBladeAt(ctx, 22, ry, rRot, 34, 0, null);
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
