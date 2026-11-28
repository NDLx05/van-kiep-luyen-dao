window.Enemy = class Enemy {
  constructor(type, x, y, tierMult = 1.0, isAlpha = false) {
    const cfg = window.GAME_CONFIG.monsters[type];
    this.type = type;
    this.config = cfg;
    this.x = x;
    this.y = y;
    this.isAlpha = !!(isAlpha && type !== "tam_ma");
    const alphaHpMult = this.isAlpha ? 1.85 : 1.0;
    const alphaDmgMult = this.isAlpha ? 1.30 : 1.0;

    this.tierMult = tierMult;
    this.maxHp = Math.round(cfg.hp * tierMult * alphaHpMult);
    this.hp = this.maxHp;
    this.attackDamage = Math.round((cfg.attackDamage || 10) * tierMult * alphaDmgMult);
    this.expReward = Math.round((cfg.expReward || 0) * (1 + (tierMult - 1) * 0.75) * (this.isAlpha ? 1.9 : 1.0));

    this.facing = 1;
    this.state = type === "tam_ma" ? "CHASE" : "PATROL"; // PATROL | ALERT | FLEE | CHASE | ATTACK_WINDUP | ATTACK_STRIKE | HITSTUN | DEAD
    this.homeX = x;
    this.homeY = y;
    this.wpX = x + (Math.random() - 0.5) * 180;
    this.wpY = y + (Math.random() - 0.5) * 160;
    this.alertTarget = null;
    this.stateTimer = 0;
    this.attackCooldownTimer = 0;
    this.attackDirX = 1;
    this.attackDirY = 0;

    this.hitstopTimer = 0;
    this.flashTimer = 0;
    this.slowTimer = 0;
    this.rootTimer = 0;
    this.stunnedTimer = 0; // Choáng (vd: Hàn Băng Xà phóng hụt đâm vào đá -> nhận x1.5 ST)
    this.lungeTimer = 0;   // Hàn Băng Xà đang phóng lao tốc độ cao
    this.dotTimer = 0;
    this.dotDps = 0;
    this.dotElem = null;
    this.knockVx = 0;
    this.knockVy = 0;

    // Trạng thái Săn Bắt Khắc Chế 2 Bước (Nhóm 2.2 = B) & Sinh thái (Nhóm 2.1 = A)
    this.armorCracked = false;
    this.primed = false;          // Đã hoàn tất Bước 1 khắc chế chưa?
    this.ruined = false;          // Đã phạm đòn Kỵ làm hỏng nguyên liệu chưa?
    this.mutated = false;         // Linh Sâm hút huyết khí -> Huyết Sâm Vương Đột Biến
    this.lastHitType = null;
    this.lastHitElem = null;
    this.targetForge = false;     // Quái ưu tiên đập Lò Đồng

    // Trạng thái Boss Tâm Ma & Tâm Ma Bản Thể Độ Kiếp (2 Pha)
    this.copiedElements = [];
    this.isAscensionBoss = false;
    this.phase2 = false;
    this.tammaDashTimer = 0;
    this.tammaDashCooldown = 2.4;
    this.darkSkillCooldown = 3.8;
    this.pendingDarkSkill = null; // { x, y, r, elem, timer, maxTimer }
    this.afterimages = [];
    this.isMoving = false;

    this.animTime = Math.random() * 10;
    this.damageLog = { slash: 0, thrust: 0, slam: 0 };
  }

  getDisplayName() {
    if (this.type === "tam_ma") {
      if (this.isAscensionBoss) {
        return this.phase2 ? "⚡ TÂM MA BẢN THỂ (Huyết Kiếp Pha 2)" : "⚡ TÂM MA BẢN THỂ (Độ Kiếp)";
      }
      return this.config.name;
    }
    if (this.type === "spirit_ginseng" && this.mutated) {
      return "★ Huyết Sâm Vương";
    }
    return (this.isAlpha ? "👑 Thủ Lĩnh " : "") + this.config.name;
  }

  // Kiểm tra quái đang ở cửa sổ sắp vung đòn (cho phép người chơi Lướt Phản Kích Perfect Dodge!)
  isAboutToStrike() {
    if (this.state === "DEAD") return false;
    if (this.state === "ATTACK_STRIKE") return true;
    if (this.state === "ATTACK_WINDUP" && this.stateTimer <= 240) return true;
    if (this.pendingDarkSkill && this.pendingDarkSkill.timer <= 0.24) return true;
    return false;
  }

  // Linh Sâm hút tinh huyết khi có yêu thú khác ngã xuống gần đó -> Huyết Sâm Vương Đột Biến
  mutateIntoBloodGinseng() {
    if (this.type !== "spirit_ginseng" || this.mutated || this.state === "DEAD") return false;
    this.mutated = true;
    this.maxHp += 65;
    this.hp = this.maxHp;
    this.expReward += 35;
    return true;
  }

  // Hàn Băng Xà phóng lao đâm sầm vào Đá / Tinh Thể / Cổ Mộ -> tự Choáng 2.0s & hoàn thành Bước 1!
  triggerWallCrashStun() {
    if (this.type !== "frost_serpent" || this.lungeTimer <= 0 || this.state === "DEAD") return false;
    this.lungeTimer = 0;
    this.stunnedTimer = 2.2;
    this.primed = true;
    this.state = "HITSTUN";
    this.stateTimer = 2200;
    this.knockVx = -this.attackDirX * 95;
    this.knockVy = -this.attackDirY * 95;
    if (window.Audio8Bit) window.Audio8Bit.play("serpent_stun");
    return true;
  }

  // Bấm [G] Nhổ Sống Linh Sâm đang bị Trói / Đóng Băng -> chắc chắn 100% ★ Thượng Phẩm!
  pluckAlive() {
    if (this.type !== "spirit_ginseng" || this.state === "DEAD" || this.rootTimer <= 0) return null;
    this.primed = true;
    this.ruined = false;
    this.hp = 0;
    this.state = "DEAD";
    const item = this.mutated ? this.config.loot.mutated : this.config.loot.high;
    return {
      killed: true,
      plucked: true,
      mutated: this.mutated,
      loot: { quality: "high", item },
      expReward: this.expReward + 12
    };
  }

  applyKnockback(dx, dy, force) {
    const mult = this.type === "tam_ma" ? 0.48 : ((this.config.tier === "elite" || this.isAlpha) ? 0.68 : 1.0);
    this.knockVx = dx * force * mult;
    this.knockVy = dy * force * mult;
  }

  applyDot(dps, duration, elem = null) {
    this.dotDps = Math.max(this.dotDps, dps);
    this.dotTimer = Math.max(this.dotTimer, duration);
    if (elem) this.dotElem = elem;
  }

  takeDamage(amount, attackType, hitstopMs = 70, elemTag = null) {
    if (this.state === "DEAD") return null;

    // Kiểm tra hoàn thành Bước 1 trước khi tính sát thương kết liễu
    if (this.type === "spirit_ginseng" && (this.rootTimer > 0 || this.slowTimer > 0)) {
      this.primed = true;
    }
    if (this.type === "fire_fox" && (this.rootTimer > 0 || this.slowTimer > 0)) {
      this.primed = true;
    }
    if (this.type === "frost_serpent" && (this.stunnedTimer > 0 || attackType === "slash" || elemTag === "thunder")) {
      if (attackType === "slash" || elemTag === "thunder" || this.stunnedTimer > 0) {
        this.primed = true;
      }
    }

    const resistTable = (this.type === "stone_beetle" && this.armorCracked && this.config.crackedResist)
      ? this.config.crackedResist
      : this.config.armorResist;
    let mult = attackType ? (resistTable?.[attackType] ?? 1.0) : 1.0;
    if (this.stunnedTimer > 0) mult *= 1.5; // Hàn Băng Xà đang choáng nhận x1.5 ST!

    let justCracked = false;
    if (this.type === "stone_beetle" && attackType === "slam" && !this.armorCracked) {
      this.armorCracked = true;
      this.primed = true; // Bước 1 Bọ Đá hoàn tất!
      justCracked = true;
    }

    const finalDmg = Math.max(1, Math.round(amount * mult));
    const willDie = (this.hp - finalDmg) <= 0;

    // Độc Ngô Công: Đập [L] khi chưa chết sẽ chấn mở vỏ (Bước 1), nhưng Đập [L] kết liễu sẽ đập nát túi độc!
    if (this.type === "venom_centipede") {
      if (attackType === "slam") {
        if (!willDie && !this.primed) {
          this.primed = true;
        } else if (willDie) {
          this.ruined = true;
        }
      }
    } else if (attackType && attackType === this.config.ruinAttack) {
      this.ruined = true;
    }

    this.hp = Math.max(0, this.hp - finalDmg);
    this.lastHitType = attackType || this.lastHitType;
    if (elemTag) this.lastHitElem = elemTag;

    if (attackType && this.damageLog[attackType] !== undefined) {
      this.damageLog[attackType] += finalDmg;
    }

    this.hitstopTimer = Math.max(this.hitstopTimer, hitstopMs);
    this.flashTimer = 125;

    // Tâm Ma Bản Thể Độ Kiếp chuyển sang Pha 2 khi máu <= 50%
    let enteredPhase2 = false;
    if (this.type === "tam_ma" && this.isAscensionBoss && !this.phase2 && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
      this.phase2 = true;
      this.attackDamage = Math.round(this.attackDamage * 1.25);
      enteredPhase2 = true;
    }

    if (this.hp <= 0) {
      this.state = "DEAD";
      return {
        killed: true,
        damage: finalDmg,
        resistMult: mult,
        justCracked,
        mutated: this.mutated,
        isAlpha: this.isAlpha,
        loot: this.calculateLoot(),
        expReward: this.expReward
      };
    }

    const inAttack = (this.state === "ATTACK_WINDUP" || this.state === "ATTACK_STRIKE");
    if (this.stunnedTimer <= 0 && (!inAttack || this.type !== "tam_ma" || attackType === "slam")) {
      this.state = "HITSTUN";
      this.stateTimer = 170;
    }
    return { killed: false, damage: finalDmg, resistMult: mult, justCracked, enteredPhase2 };
  }

  // Nhóm 2.2 (Phương án B): Bắt buộc hoàn thành đủ Chuỗi 2 Bước mới rớt ★ Thượng Phẩm (1 thế đơn lẻ tối đa Trung Phẩm)
  calculateLoot() {
    if (this.type === "tam_ma") {
      return { quality: "high", item: this.config.loot.high };
    }
    if (this.ruined) {
      return { quality: "damaged", item: this.config.loot.damaged };
    }

    let step2Ok = false;
    let customHighItem = this.config.loot.high;

    if (this.type === "spirit_ginseng") {
      step2Ok = this.primed && (this.lastHitType === "thrust");
      if (this.mutated) customHighItem = this.config.loot.mutated;
    } else if (this.type === "stone_beetle") {
      step2Ok = this.primed && this.armorCracked && (this.lastHitType === "thrust");
    } else if (this.type === "venom_centipede") {
      step2Ok = this.primed && (this.lastHitType === "slash" || this.lastHitType === "thrust");
    } else if (this.type === "frost_serpent") {
      step2Ok = this.primed && (this.lastHitType === "thrust" || this.lastHitElem === "thunder");
    } else if (this.type === "fire_fox") {
      if (this.primed && this.lastHitElem === "fire") {
        step2Ok = true;
        customHighItem = this.config.loot.highFire || this.config.loot.high;
      } else if (this.primed && this.lastHitType === "thrust") {
        step2Ok = true;
        customHighItem = this.config.loot.high;
      }
    }

    if (step2Ok) {
      return { quality: "high", item: customHighItem };
    }
    return { quality: "normal", item: this.config.loot.normal };
  }

  clampWorld() {
    this.x = Math.max(44, Math.min(window.GAME_CONFIG.worldWidth - 44, this.x));
    this.y = Math.max(54, Math.min(window.GAME_CONFIG.worldHeight - 40, this.y));
  }

  update(dt, player, onHitPlayer, onDeathByDot, context = null) {
    if (this.state === "DEAD") return;
    const dtMs = dt * 1000;
    this.animTime += dt;
    this.isMoving = false;

    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dtMs);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.rootTimer > 0) {
      this.rootTimer = Math.max(0, this.rootTimer - dt);
      if (this.type === "spirit_ginseng" || this.type === "fire_fox") this.primed = true;
    }
    if (this.stunnedTimer > 0) this.stunnedTimer = Math.max(0, this.stunnedTimer - dt);
    if (this.attackCooldownTimer > 0) this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dtMs);

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 4.2;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    // Tâm Ma thi triển Huyết Ảnh Pháp Bảo sao chép từ người chơi (trễ báo đòn 0.48s)
    if (this.type === "tam_ma") {
      if (this.pendingDarkSkill) {
        this.pendingDarkSkill.timer -= dt;
        if (this.pendingDarkSkill.timer <= 0) {
          const sk = this.pendingDarkSkill;
          this.pendingDarkSkill = null;
          if (context && context.onTamMaSkillDetonate) {
            context.onTamMaSkillDetonate(this, sk);
          }
        }
      } else {
        this.darkSkillCooldown -= dt;
        if (this.darkSkillCooldown <= 0 && Math.hypot(player.x - this.x, player.y - this.y) <= 230) {
          this.darkSkillCooldown = this.phase2 ? 3.2 : 4.6;
          const elem = this.copiedElements[0] || "fire";
          this.pendingDarkSkill = {
            x: player.x,
            y: player.y,
            r: elem === "ice" ? 115 : 98,
            elem,
            timer: 0.48,
            maxTimer: 0.48
          };
        }
      }
    }

    if (this.dotTimer > 0) {
      this.dotTimer -= dt;
      this.hp -= this.dotDps * dt;
      if (this.hp <= 0) {
        this.hp = 0;
        this.state = "DEAD";
        if (this.dotElem) this.lastHitElem = this.dotElem;
        if (onDeathByDot) {
          onDeathByDot(this, {
            killed: true,
            mutated: this.mutated,
            isAlpha: this.isAlpha,
            loot: this.calculateLoot(),
            expReward: this.expReward
          });
        }
        return;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dtMs);
      return;
    }

    if (Math.abs(this.knockVx) > 1.5 || Math.abs(this.knockVy) > 1.5) {
      this.x += this.knockVx * dt;
      this.y += this.knockVy * dt;
      this.knockVx *= Math.pow(0.008, dt);
      this.knockVy *= Math.pow(0.008, dt);
      this.clampWorld();
    } else {
      this.knockVx = 0;
      this.knockVy = 0;
    }

    if (this.stunnedTimer > 0) return;

    // Hàn Băng Xà đang Phóng Lao Băng tốc độ cao
    if (this.lungeTimer > 0) {
      this.lungeTimer -= dt;
      this.isMoving = true;
      this.x += this.attackDirX * 410 * dt;
      this.y += this.attackDirY * 410 * dt;
      this.clampWorld();
      if (Math.hypot(player.x - this.x, player.y - this.y) <= this.config.radius + 20 && onHitPlayer) {
        this.lungeTimer = 0;
        onHitPlayer(this.attackDamage, this);
      }
      return;
    }

    if (this.state === "HITSTUN") {
      this.stateTimer -= dtMs;
      if (this.stateTimer <= 0) {
        this.state = this.config.behavior === "FLEE" ? "FLEE" : "CHASE";
      }
      return;
    }

    const forgeTarget = (context && context.forge && context.forge.active && this.targetForge) ? context.forge : null;
    const goalX = forgeTarget ? forgeTarget.x : player.x;
    const goalY = forgeTarget ? forgeTarget.y : player.y;

    const dx = goalX - this.x;
    const dy = goalY - this.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const distPlayer = Math.hypot(player.x - this.x, player.y - this.y) || 0.001;

    let moveMult = this.slowTimer > 0 ? 0.55 : 1.0;
    if (this.rootTimer > 0) moveMult = 0;
    if (this.phase2) moveMult *= 1.22;
    if (this.mutated) moveMult *= 1.15;

    const canSense = (distPlayer <= this.config.visionRadius) ||
                     (player.isMakingNoise && distPlayer <= this.config.hearingRadius) ||
                     !!forgeTarget;

    if (this.state === "PATROL") {
      if (canSense) {
        if (this.config.behavior === "FLEE") {
          this.state = "FLEE";
        } else {
          this.state = "ALERT";
          this.alertTarget = { x: goalX, y: goalY };
          this.stateTimer = 320;
        }
        return;
      }
      const wdx = this.wpX - this.x, wdy = this.wpY - this.y;
      const wd = Math.hypot(wdx, wdy);
      if (wd < 14) {
        this.wpX = this.homeX + (Math.random() - 0.5) * 200;
        this.wpY = this.homeY + (Math.random() - 0.5) * 170;
      } else if (moveMult > 0) {
        this.x += (wdx / wd) * this.config.speed * 0.45 * moveMult * dt;
        this.y += (wdy / wd) * this.config.speed * 0.45 * moveMult * dt;
        this.facing = wdx >= 0 ? 1 : -1;
        this.isMoving = true;
      }
    } else if (this.state === "ALERT") {
      this.facing = dx >= 0 ? 1 : -1;
      this.stateTimer -= dtMs;
      if (this.stateTimer <= 0) this.state = "CHASE";
    } else if (this.state === "FLEE") {
      if (distPlayer > this.config.visionRadius * 1.75) {
        this.state = "PATROL";
        return;
      }
      if (moveMult > 0) {
        const fdx = player.x - this.x, fdy = player.y - this.y;
        this.x -= (fdx / distPlayer) * this.config.speed * 1.18 * moveMult * dt;
        this.y -= (fdy / distPlayer) * this.config.speed * 1.18 * moveMult * dt;
        this.facing = fdx >= 0 ? -1 : 1;
        this.isMoving = true;
      }
    } else if (this.state === "CHASE") {
      if (!forgeTarget && distPlayer > this.config.visionRadius * 2.1 && this.type !== "tam_ma") {
        this.state = "PATROL";
        return;
      }
      this.facing = dx >= 0 ? 1 : -1;

      if (this.type === "tam_ma" && moveMult > 0) {
        if (this.tammaDashTimer > 0) {
          this.tammaDashTimer -= dt;
          this.x += (dx / dist) * this.config.speed * 2.65 * moveMult * dt;
          this.y += (dy / dist) * this.config.speed * 2.65 * moveMult * dt;
          this.isMoving = true;
          if (Math.random() < 0.65) {
            this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, alpha: 0.52 });
          }
          this.clampWorld();
          return;
        }
        this.tammaDashCooldown -= dt;
        if (this.tammaDashCooldown <= 0 && dist > 88 && dist < 290) {
          this.tammaDashTimer = 0.24;
          this.tammaDashCooldown = this.phase2 ? 1.8 : 2.7;
          if (window.Audio8Bit) window.Audio8Bit.play("dash");
          return;
        }
      }

      // Quái đi ngang qua Trận Kỳ (<= 38px) có thể vung đòn đập phá cờ!
      if (this.type !== "tam_ma" && this.attackCooldownTimer <= 0 && context && context.arrays) {
        const flagHit = context.arrays.damageFlagAt(
          this.x, this.y,
          Math.max(8, Math.round(this.attackDamage * 0.85)),
          40,
          player.getRealm().maxArrayFlags
        );
        if (flagHit.hit) {
          this.attackCooldownTimer = this.config.attackCooldown || 1100;
          if (context.onMonsterHitFlag) context.onMonsterHitFlag(this, flagHit);
          return;
        }
      }

      // Hàn Băng Xà bắt đầu gồng Phóng Lao Băng từ khoảng cách xa hơn (135px)!
      const atkRange = this.type === "frost_serpent" ? 135 : (this.config.radius + 32);
      if (dist <= atkRange && this.attackCooldownTimer <= 0) {
        this.state = "ATTACK_WINDUP";
        this.stateTimer = this.config.attackWindup || 420;
        this.attackDirX = dx / dist;
        this.attackDirY = dy / dist;
      } else if (dist > this.config.radius + 20 && moveMult > 0) {
        this.x += (dx / dist) * this.config.speed * moveMult * dt;
        this.y += (dy / dist) * this.config.speed * moveMult * dt;
        this.isMoving = true;
      }
    } else if (this.state === "ATTACK_WINDUP") {
      this.stateTimer -= dtMs;
      if (this.stateTimer <= 0) {
        this.state = "ATTACK_STRIKE";
        this.stateTimer = 175;
        this.attackCooldownTimer = this.phase2
          ? Math.round((this.config.attackCooldown || 950) * 0.78)
          : (this.config.attackCooldown || 1100);

        if (this.type === "frost_serpent") {
          // Hàn Băng Xà lao phóng thẳng như mũi lao băng (nếu hụt đâm vào đá sẽ tự Choáng!)
          this.lungeTimer = 0.28;
          if (window.Audio8Bit) window.Audio8Bit.play("thrust");
        } else if (forgeTarget && Math.hypot(forgeTarget.x - this.x, forgeTarget.y - this.y) <= this.config.radius + 46) {
          this.x += this.attackDirX * 14;
          this.y += this.attackDirY * 14;
          forgeTarget.hitByMonster();
          if (context && context.onMonsterHitForge) context.onMonsterHitForge(this);
        } else {
          this.x += this.attackDirX * 16;
          this.y += this.attackDirY * 16;
          this.clampWorld();
          if (Math.hypot(player.x - this.x, player.y - this.y) <= this.config.radius + 42 && onHitPlayer) {
            onHitPlayer(this.attackDamage, this);
          }
        }
      }
    } else if (this.state === "ATTACK_STRIKE") {
      this.stateTimer -= dtMs;
      if (this.stateTimer <= 0) {
        this.state = "CHASE";
      }
    }

    this.clampWorld();
  }

  getAnimFrameIndex() {
    if (this.type === "tam_ma") {
      if (this.state === "ATTACK_WINDUP") return 2;
      if (this.state === "ATTACK_STRIKE") return 3;
      if (this.tammaDashTimer > 0) return 1;
      return this.isMoving ? (Math.floor(this.animTime * 6) % 2) : 0;
    }

    if (this.type === "stone_beetle" && this.armorCracked) {
      return 3;
    }

    if (this.state === "ATTACK_WINDUP") return 2;
    if (this.state === "ATTACK_STRIKE" || this.lungeTimer > 0) return 3;
    if (this.isMoving || this.state === "FLEE" || this.state === "CHASE") {
      return Math.floor(this.animTime * 6.5) % 2;
    }
    return 0;
  }

  draw(ctx, debug = false, player = null) {
    if (this.state === "DEAD") return;

    // Vòng cảnh báo Huyết Ảnh Pháp Bảo của Tâm Ma (0.48s)
    if (this.pendingDarkSkill) {
      const sk = this.pendingDarkSkill;
      const p = 1 - Math.max(0, sk.timer / sk.maxTimer);
      ctx.save();
      ctx.fillStyle = "rgba(210, 20, 45, 0.22)";
      ctx.strokeStyle = "#ff1e3c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sk.x, sk.y, sk.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffd647";
      ctx.beginPath();
      ctx.arc(sk.x, sk.y, sk.r * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const animKey = this.type === "tam_ma" ? "boss_tamma_anim" : `mon_${this.type}_anim`;
    const animImg = window.Assets.get(animKey);
    const staticImg = window.Assets.get(this.config.sprite);

    for (const a of this.afterimages) {
      if (!animImg) break;
      ctx.save();
      ctx.globalAlpha = a.alpha * 0.65;
      ctx.translate(Math.round(a.x), Math.round(a.y));
      if (a.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(animImg, 1 * 96, 0, 96, 96, -46, -86, 92, 92);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    const scaleMult = this.isAlpha ? 1.28 : (this.mutated ? 1.18 : 1.0);
    const sw = Math.round(this.config.radius * 2 * scaleMult);
    ctx.fillStyle = "rgba(18, 13, 9, 0.36)";
    ctx.fillRect(-sw / 2, -3, sw, 8);

    // Hào quang Thủ Lĩnh Đầu Đàn / Huyết Sâm Đột Biến / Tâm Ma Pha 2
    if (this.isAlpha || this.mutated || this.phase2) {
      ctx.save();
      ctx.strokeStyle = this.mutated ? "#e6192e" : (this.phase2 ? "#ff2a55" : "#ffd647");
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.68 + Math.sin(this.animTime * 6) * 0.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.config.radius * scaleMult + 6, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.state === "ATTACK_WINDUP") {
      const windupTotal = this.config.attackWindup || 420;
      const prog = Math.max(0, Math.min(1, 1 - (this.stateTimer / windupTotal)));
      ctx.save();
      ctx.fillStyle = `rgba(235, 30, 30, ${0.18 + prog * 0.25})`;
      ctx.strokeStyle = "#ff2a2a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, this.config.radius + 10, (this.config.radius + 10) * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      const lineLen = this.type === "frost_serpent" ? 115 : (this.config.radius + 26);
      ctx.lineTo(this.attackDirX * lineLen, -4 + this.attackDirY * lineLen);
      ctx.stroke();
      ctx.restore();
    }

    // Tâm Ma mang Phi Kiếm Huyết Ám sao chép từ người chơi
    if (this.type === "tam_ma" && this.copiedElements.length > 0) {
      const b = window.GAME_CONFIG.biomes.find(x => x.id === this.copiedElements[0]);
      const swImg = b ? window.Assets.get(b.swordSprite) : null;
      if (swImg) {
        ctx.save();
        ctx.translate(-this.facing * 22, -46 + Math.sin(this.animTime * 5) * 4);
        ctx.rotate(-0.45 * this.facing);
        window.SpriteFX.drawTinted(ctx, swImg, 0, 0, swImg.width, swImg.height, -16, -16, 32, 32, "#ff1e3c", 0.55);
        ctx.restore();
      }
    }

    if (this.rootTimer > 0) {
      ctx.strokeStyle = "#3bd655";
      ctx.lineWidth = 3;
      ctx.strokeRect(-this.config.radius - 2, -10, this.config.radius * 2 + 4, 12);
    } else if (this.slowTimer > 0) {
      ctx.strokeStyle = "#4de3ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(-this.config.radius, -8, this.config.radius * 2, 10);
    }

    let tintColor = null;
    let tintAlpha = 0;
    if (this.flashTimer > 0) {
      tintColor = "#ffffff";
      tintAlpha = 0.85;
    } else if (this.state === "ATTACK_WINDUP") {
      const blink = 0.35 + Math.abs(Math.sin(this.animTime * 22)) * 0.42;
      tintColor = "#ff2424";
      tintAlpha = blink;
    } else if (this.mutated) {
      tintColor = "#d9162a";
      tintAlpha = 0.28;
    }

    ctx.save();
    if (this.facing < 0) ctx.scale(-1, 1);
    const fIdx = this.getAnimFrameIndex();
    const baseSz = (this.type === "tam_ma" ? 92 : (this.config.tier === "elite" ? 94 : 84)) * scaleMult;
    const sz = Math.round(baseSz);
    const drawY = -sz + 6;

    if (animImg) {
      window.SpriteFX.drawTinted(
        ctx, animImg,
        fIdx * 96, 0, 96, 96,
        -sz / 2, drawY, sz, sz,
        tintColor, tintAlpha
      );
    } else if (staticImg) {
      window.SpriteFX.drawTinted(
        ctx, staticImg,
        0, 0, staticImg.width, staticImg.height,
        -staticImg.width / 2, -staticImg.height + 6, staticImg.width, staticImg.height,
        tintColor, tintAlpha
      );
    }
    ctx.restore();

    const bw = (this.type === "tam_ma" || this.isAlpha) ? 68 : 48;
    const topY = -sz + 2;
    ctx.fillStyle = "#1b140e";
    ctx.fillRect(-bw / 2, topY, bw, 7);
    const hpPct = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    ctx.fillStyle = this.type === "tam_ma" ? "#e01b4c" : (this.isAlpha ? "#f0a818" : "#e03a2f");
    ctx.fillRect(-bw / 2 + 1, topY + 1, (bw - 2) * hpPct, 5);

    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#1b140e";

    if (this.type === "spirit_ginseng" && this.rootTimer > 0 && player && Math.hypot(player.x - this.x, player.y - this.y) <= 90) {
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-56, topY - 22, 112, 16);
      ctx.fillStyle = "#ffd647";
      ctx.fillText("[G] NHỔ SỐNG ★!", 0, topY - 10);
    } else if (this.stunnedTimer > 0) {
      ctx.fillStyle = "#0b6e99";
      ctx.fillText(`💫 CHOÁNG x1.5 ST → ${this.config.step2Label}`, 0, topY - 5);
    } else if (this.state === "ATTACK_WINDUP") {
      ctx.fillStyle = "#c91818";
      ctx.fillText(this.type === "tam_ma" ? "⚡ TRẢM ĐẠO KIẾM!" : "⚡ SẮP ĐÁNH! [SPACE NÉ]", 0, topY - 5);
    } else if (this.state === "ALERT") {
      ctx.fillStyle = "#d97a08";
      ctx.fillText("❗ Phát hiện!", 0, topY - 5);
    } else if (this.type !== "tam_ma") {
      let stepBadge = `[${this.config.step1Label}]`;
      if (this.ruined) {
        ctx.fillStyle = "#9e1c14";
        stepBadge = "[✖Hỏng]";
      } else if (this.primed) {
        ctx.fillStyle = "#0b6b63";
        stepBadge = `[★${this.config.step2Label}]`;
      }
      ctx.fillText(`${this.getDisplayName()} ${stepBadge}`, 0, topY - 5);
    } else {
      ctx.fillStyle = "#8a0e2a";
      ctx.fillText(this.getDisplayName(), 0, topY - 5);
    }

    ctx.restore();

    if (debug) {
      ctx.save();
      ctx.strokeStyle = "#ff9d2e";
      ctx.lineWidth = 1.5;
      const r = this.config.radius;
      ctx.strokeRect(this.x - r, this.y - r * 1.75, r * 2, r * 1.75 + 6);
      ctx.beginPath();
      ctx.moveTo(this.x - 5, this.y); ctx.lineTo(this.x + 5, this.y);
      ctx.moveTo(this.x, this.y - 5); ctx.lineTo(this.x, this.y + 5);
      ctx.stroke();
      ctx.restore();
    }
  }
};
