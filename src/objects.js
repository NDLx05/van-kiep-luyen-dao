window.WorldObject = class WorldObject {
  constructor(kind, x, y, biomeId) {
    this.kind = kind; // tree | rock | ice_crystal | magma_pillar | thunder_obelisk | herb | ore | crate
    this.x = x;
    this.y = y;
    this.biomeId = biomeId;
    this.alive = true;
    this.phase = Math.random() * Math.PI * 2;
    this.hitstopTimer = 0;
    this.flashTimer = 0;
    this.recoilX = 0;
    this.recoilY = 0;

    const specs = {
      tree:            { sprite: "obj_tree",            solid: true,  colRadius: 18, destructible: false, interactable: false, hp: 999, sway: true,  glow: null,      shadowW: 44 },
      rock:            { sprite: "obj_rock",            solid: true,  colRadius: 22, destructible: true,  interactable: false, hp: 70,  weakTo: "slam", glow: null,    shadowW: 48, drop: { kind: "ore", name: "Đá Linh Khí", color: "#9e988e", exp: 10 } },
      ice_crystal:     { sprite: "obj_ice_crystal",     solid: true,  colRadius: 20, destructible: true,  interactable: false, hp: 65,  weakTo: "slam", glow: "#5ee6ff", shadowW: 44, drop: { kind: "ore", name: "Hàn Tinh Thạch", color: "#5ee6ff", exp: 16 } },
      magma_pillar:    { sprite: "obj_magma_pillar",    solid: true,  colRadius: 21, destructible: false, interactable: false, hp: 999, sway: false, glow: "#ff7426", shadowW: 46 },
      thunder_obelisk: { sprite: "obj_thunder_obelisk", solid: true,  colRadius: 20, destructible: false, interactable: false, hp: 999, sway: false, glow: "#c26bff", shadowW: 44 },
      herb:            { sprite: "obj_herb",            solid: false, colRadius: 0,  destructible: false, interactable: true,  hp: 20,  weakTo: null,   sway: true, glow: "#45f0df", shadowW: 32, drop: { kind: "herb", name: "Linh Thảo Hồi Nguyên", color: "#45f0df", hp: 25, qi: 20, exp: 12 } },
      ore:             { sprite: "obj_ore",             solid: true,  colRadius: 20, destructible: true,  interactable: false, hp: 80,  weakTo: "slam", glow: "#3ee8d8", shadowW: 44, drop: { kind: "ore", name: "Quặng Thiên Tinh", color: "#3ee8d8", exp: 20 } },
      crate:           { sprite: "obj_crate",           solid: true,  colRadius: 20, destructible: true,  interactable: false, hp: 35,  weakTo: "slash", glow: null,     shadowW: 44, drop: { kind: "crate", name: "Bình Đan Dược Cổ", color: "#ffd647", hp: 35, qi: 25, exp: 12, randomElixir: true } }
    };

    const s = specs[kind] || specs.rock;
    Object.assign(this, s);
    this.maxHp = this.hp;
  }

  takeDamage(amount, attackType, dirX = 0, dirY = 0, knockbackForce = 120, hitstopMs = 65) {
    if (!this.alive || !this.destructible) return null;
    const mult = (this.weakTo && attackType === this.weakTo) ? 2.0 : 1.0;
    const dmg = Math.max(1, Math.round(amount * mult));
    this.hp = Math.max(0, this.hp - dmg);
    this.hitstopTimer = hitstopMs;
    this.flashTimer = 115;

    const jolt = Math.min(12, Math.max(2.5, knockbackForce * 0.048));
    this.recoilX = dirX * jolt;
    this.recoilY = dirY * jolt;
    if (this.kind === "crate") {
      const pushDist = Math.min(10, knockbackForce * 0.04);
      this.x = Math.max(54, Math.min(window.GAME_CONFIG.worldWidth - 54, this.x + dirX * pushDist));
      this.y = Math.max(60, Math.min(window.GAME_CONFIG.worldHeight - 48, this.y + dirY * pushDist));
    }

    if (this.hp <= 0) {
      this.alive = false;
      if (this.biomeId !== "sandbox" && this.biomeId !== "village") {
        this.respawnTimer = 120;
      }
      return { destroyed: true, damage: dmg, weakHit: mult > 1, drop: this.drop };
    }
    return { destroyed: false, damage: dmg, weakHit: mult > 1 };
  }

  harvest() {
    if (!this.alive || !this.interactable) return null;
    this.alive = false;
    if (this.biomeId !== "sandbox" && this.biomeId !== "village") {
      this.respawnTimer = 120;
    }
    return this.drop;
  }

  update(dt, player = null) {
    if (!this.alive) {
      if (this.respawnTimer > 0 && this.biomeId !== "sandbox" && this.biomeId !== "village") {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          const safeDist = !this.solid || !player || Math.hypot(player.x - this.x, player.y - this.y) > (this.colRadius + 42);
          if (safeDist) {
            this.alive = true;
            this.hp = this.maxHp;
            this.respawnTimer = 0;
            this.recoilX = 0;
            this.recoilY = 0;
          } else {
            this.respawnTimer = 3.0;
          }
        }
      }
      return;
    }
    const dtMs = dt * 1000;
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dtMs);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dtMs);
      return;
    }
    this.recoilX *= Math.pow(0.002, dt);
    this.recoilY *= Math.pow(0.002, dt);
    if (Math.abs(this.recoilX) < 0.2) this.recoilX = 0;
    if (Math.abs(this.recoilY) < 0.2) this.recoilY = 0;
  }

  draw(ctx, time, player, debug = false) {
    if (!this.alive) return;
    const img = window.Assets.get(this.sprite);
    ctx.save();
    const swayX = this.sway ? Math.sin(time * 2.2 + this.phase) * 1.5 : 0;
    ctx.translate(Math.round(this.x + this.recoilX), Math.round(this.y + this.recoilY));

    ctx.fillStyle = "rgba(18, 13, 9, 0.30)";
    ctx.fillRect(-this.shadowW / 2, -4, this.shadowW, 10);

    if (this.glow) {
      const pulse = 0.16 + Math.sin(time * 3.5 + this.phase) * 0.08;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = this.glow;
      ctx.beginPath();
      ctx.ellipse(0, -18, this.shadowW * 0.68, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const brokenMap = { rock: 0, ice_crystal: 1, ore: 2, crate: 3 };
    const brokenImg = (this.destructible && this.hp < this.maxHp * 0.55 && brokenMap[this.kind] !== undefined)
      ? window.Assets.get("env_broken_states") : null;
    const flashAlpha = this.flashTimer > 0 ? 0.78 : 0;

    if (brokenImg) {
      const sz = 84;
      window.SpriteFX.drawTinted(
        ctx, brokenImg,
        brokenMap[this.kind] * 96, 0, 96, 96,
        Math.round(-sz / 2 + swayX), -sz + 8, sz, sz,
        "#ffffff", flashAlpha
      );
    } else if (img) {
      window.SpriteFX.drawTinted(
        ctx, img,
        0, 0, img.width, img.height,
        Math.round(-img.width / 2 + swayX), -img.height + 8, img.width, img.height,
        "#ffffff", flashAlpha
      );
    }

    if (this.destructible && this.hp < this.maxHp) {
      const bw = 40;
      const topY = -(img ? img.height : 54) - 4;
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-bw / 2, topY, bw, 5);
      const hpPct = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
      ctx.fillStyle = "#e8a825";
      ctx.fillRect(-bw / 2 + 1, topY + 1, (bw - 2) * hpPct, 3);
    }

    if (this.interactable && player && Math.hypot(player.x - this.x, player.y - this.y) < 78) {
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-34, -64, 68, 16);
      ctx.fillStyle = "#7ef9ec";
      ctx.fillText("[G] Hái", 0, -52);
    }

    if (debug) {
      if (this.solid && this.colRadius > 0) {
        ctx.strokeStyle = "#22e655";
        ctx.fillStyle = "rgba(34, 230, 85, 0.22)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.colRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (this.destructible) {
        const r = Math.max(20, this.colRadius);
        ctx.strokeStyle = "#ff9d2e";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-r, -r * 1.7, r * 2, r * 1.7 + 8);
      }
    }

    ctx.restore();
  }
};

// Vật phẩm rơi trên mặt đất (Khoáng thạch, Linh thảo, Đan bình & Chiến lợi phẩm săn thú theo Phẩm Chất)
window.GroundDrop = class GroundDrop {
  constructor(x, y, data) {
    this.x = x;
    this.y = y;
    this.z = 16;
    const ang = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 55;
    this.vx = Math.cos(ang) * spd;
    this.vy = Math.sin(ang) * spd * 0.8;
    this.vz = 145;
    this.data = data;
    this.age = 0;
    this.collected = false;
  }

  update(dt, player, onCollect) {
    if (this.collected) return;
    this.age += dt;

    if (this.z > 0 || this.vz > 0) {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.z += this.vz * dt;
      this.vz -= 440 * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        this.vx *= 0.25;
        this.vy *= 0.25;
      }
      this.x = Math.max(40, Math.min(window.GAME_CONFIG.worldWidth - 40, this.x));
      this.y = Math.max(48, Math.min(window.GAME_CONFIG.worldHeight - 36, this.y));
    } else {
      const dx = player.x - this.x;
      const dy = (player.y - 12) - this.y;
      const dist = Math.hypot(dx, dy);
      const magnetRadius = 95 + (player.getMagnetBonus ? player.getMagnetBonus() : 0);
      if (dist < magnetRadius) {
        const spd = 295;
        this.x += (dx / (dist || 1)) * spd * dt;
        this.y += (dy / (dist || 1)) * spd * dt;
      }
      if (dist < 26) {
        this.collected = true;
        if (onCollect) onCollect(this.data);
      }
    }
  }

  draw(ctx, time) {
    if (this.collected) return;
    const bob = this.z === 0 ? Math.sin(time * 6 + this.x) * 3 : 0;
    const isGear = this.data.kind === "gear_drop";
    const gearRarity = this.data.gearItem?.rarity || "common";
    const isHigh = this.data.quality === "high" || (isGear && (gearRarity === "earth" || gearRarity === "heaven"));
    const isDamaged = this.data.quality === "damaged";
    const col = this.data.color || (isHigh ? "#ffd647" : (isDamaged ? "#9e3b33" : "#3ce8c8"));

    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    ctx.fillStyle = "rgba(20, 14, 10, 0.34)";
    ctx.fillRect(-8, -2, 16, 5);

    // Cột kim quang 8-bit cho chiến lợi phẩm ★ Thượng Phẩm / Huyết Sâm Vương
    if (isHigh) {
      ctx.save();
      ctx.globalAlpha = 0.32 + Math.sin(time * 7) * 0.12;
      ctx.fillStyle = col;
      ctx.fillRect(-4, -46 - this.z, 8, 38);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-1, -44 - this.z, 2, 34);
      ctx.restore();
    }

    ctx.fillStyle = col;
    ctx.globalAlpha = isDamaged ? 0.20 : 0.36;
    ctx.beginPath();
    ctx.arc(0, -10 - this.z + bob, isHigh ? 14 : 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isGear) {
      // Hộp Bảo Giáp 8-bit lấp lánh trên mặt đất
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-9, -19 - this.z + bob, 18, 16);
      ctx.fillStyle = col;
      ctx.fillRect(-7, -17 - this.z + bob, 14, 12);
      ctx.fillStyle = "#1b140e";
      ctx.fillRect(-7, -12 - this.z + bob, 14, 2);
      ctx.fillStyle = "#fff8dc";
      ctx.fillRect(-2, -14 - this.z + bob, 4, 4);
    } else {
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-7, -17 - this.z + bob, 14, 14);
      ctx.fillStyle = col;
      ctx.fillRect(-5, -15 - this.z + bob, 10, 10);
      if (!isDamaged) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-3, -13 - this.z + bob, 3, 3);
      }
    }
    ctx.restore();
  }
};

window.HazardZone = class HazardZone {
  constructor(type, x, y, w, h) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
  }

  contains(px, py) {
    return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
  }

  draw(ctx, time, debug = false) {
    ctx.save();
    const pulse = 0.78 + Math.sin(time * 3 + this.x * 0.01) * 0.22;
    if (this.type === "poison") {
      ctx.fillStyle = "rgba(56, 172, 72, 0.32)";
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = "#2b6e35";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.fillStyle = "rgba(130, 255, 110, 0.65)";
      const bx = this.x + ((time * 24) % (this.w - 24)) + 12;
      const by = this.y + this.h * 0.5 + Math.sin(time * 4) * 14;
      ctx.fillRect(Math.round(bx), Math.round(by), 8, 8);
    } else if (this.type === "ice") {
      ctx.fillStyle = "rgba(135, 228, 255, 0.34)";
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = "#52b6db";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(this.x + 16, this.y + 14, 34, 6);
      ctx.fillRect(this.x + this.w - 58, this.y + this.h - 22, 40, 6);
    } else if (this.type === "lava") {
      ctx.fillStyle = `rgba(245, 92, 24, ${0.38 * pulse})`;
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = "#7a2310";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.fillStyle = "#ffd247";
      ctx.fillRect(this.x + 20, this.y + this.h / 2 - 3, this.w - 40, 6);
    } else if (this.type === "thunder") {
      ctx.fillStyle = `rgba(176, 86, 255, ${0.24 * pulse})`;
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = "#7a32b8";
      ctx.lineWidth = 3;
      ctx.strokeRect(this.x, this.y, this.w, this.h);
    }

    if (debug) {
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
};
