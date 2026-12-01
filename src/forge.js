window.ForgeSystem = class ForgeSystem {
  constructor() {
    this.active = false;
    this.biome = null;
    this.x = 0;
    this.y = 0;
    this.progress = 0;
    this.duration = 22;
    this.heat = 25;           // 0–100 (>=82 Cảnh Báo Quá Nhiệt)
    this.overheatSec = 0;     // Quá 6s -> Nổ Lò
    this.extremeSec = 0;      // Giữ 68–82 nhiệt đủ 7s -> Cực Hỏa Tinh Luyện
    this.overheatBeepTimer = 0;
    this.waveTimer = 0;
    this.trialSpawnTimer = 0;
    this.hazardRings = [];    // 4s cuối: tia Lôi Hỏa Thử Thách nổ trong vòng dây nối
    this.hitFlash = 0;
    this.isReforge = false;
  }

  hasValidMaterialForBiome(biomeId, inventory) {
    const bCount = inventory.biomeMats?.[biomeId] || 0;
    const ores = inventory.ores || 0;
    const herbs = inventory.herbs || 0;
    return (bCount + ores + herbs) >= 1;
  }

  previewMaterial(biome, inventory) {
    const bId = biome?.id;
    const bCount = inventory?.biomeMats?.[bId] || 0;
    if (bCount >= 1) return { ok: true, bonusStart: true, label: `1 ${biome.shortMatName || "Linh Tài Vùng"} (+15% Tiến Độ)` };
    if ((inventory?.ores || 0) >= 1) return { ok: true, bonusStart: false, label: "1 💎 Khoáng Thạch" };
    if ((inventory?.herbs || 0) >= 1) return { ok: true, bonusStart: false, label: "1 🌿 Linh Thảo" };
    return { ok: false, bonusStart: false, label: "Thiếu NL Vùng / Quặng / Thảo" };
  }

  consumeBiomeOrHarvestMaterial(biome, inventory) {
    if (!inventory.biomeMats) {
      inventory.biomeMats = { wood: 0, ice: 0, fire: 0, thunder: 0 };
    }
    const bId = biome.id;

    if ((inventory.biomeMats[bId] || 0) >= 1) {
      const usedNorm = (inventory.normMats || 0) > 0;
      const usedHigh = !usedNorm && (inventory.highMats || 0) > 0;
      inventory.biomeMats[bId]--;
      if (usedNorm) inventory.normMats--;
      else if (usedHigh) inventory.highMats--;
      return { ok: true, bonusStart: true, refundKind: "biome", bId, usedNorm, usedHigh, usedLabel: biome.shortMatName || `Nguyên liệu vùng ${biome.name}` };
    }

    if ((inventory.ores || 0) >= 1) {
      inventory.ores--;
      return { ok: true, bonusStart: false, refundKind: "ore", usedLabel: "1 Khoáng Thạch" };
    }

    if ((inventory.herbs || 0) >= 1) {
      inventory.herbs--;
      return { ok: true, bonusStart: false, refundKind: "herb", usedLabel: "1 Linh Thảo" };
    }

    return { ok: false, bonusStart: false, usedLabel: "" };
  }

  start(player, biome, inventory, weatherType = null) {
    if (this.active) return { ok: false, msg: "Lò Đồng đang rèn!" };
    if (!biome || biome.isSafeZone || !biome.heartX) {
      return { ok: false, msg: "Làng Tán Tu là vùng an toàn — hãy qua 4 Cổng Tu Luyện để dựng Lò!" };
    }
    const dist = Math.hypot(player.x - biome.heartX, player.y - biome.heartY);
    if (dist > 145) return { ok: false, msg: `Hãy tới gần ${biome.heartName} để dựng Lò!` };

    if (!this.hasValidMaterialForBiome(biome.id, inventory)) {
      return {
        ok: false,
        msg: `Cần ít nhất 1 ${biome.shortMatName || "NL săn bắt vùng này"} (hoặc 1 Quặng / Linh Thảo) để dựng Lò!`
      };
    }

    const maxSlots = player.getMaxWeaponSlots();
    const willReforge = player.weaponSlots.length >= maxSlots;
    const reforgeCost = window.GAME_CONFIG.reforgeLifespanCost || 3;
    if (willReforge && player.lifespan <= reforgeCost + 1) {
      return { ok: false, msg: `Rèn Tẩy Ô ${(player.selectedReforgeSlot || 0) + 1} cần ít nhất ${reforgeCost + 1} năm Thọ Nguyên!` };
    }

    const matRes = this.consumeBiomeOrHarvestMaterial(biome, inventory);
    if (!matRes.ok) {
      return { ok: false, msg: "Không đủ nguyên liệu vùng / Quặng / Linh Thảo để Khởi Lò!" };
    }

    if (willReforge) {
      player.lifespan = Math.max(1, player.lifespan - reforgeCost);
    }

    this.active = true;
    this.isReforge = willReforge;
    this.lastMatUsed = matRes;
    this.biome = biome;
    this.x = biome.heartX;
    this.y = biome.heartY;
    const forgeSpdMult = player.getForgeSpeedMult ? player.getForgeSpeedMult() : (player.getAgeTier() === "middle" ? 1.15 : 1.0);
    const weatherMult = weatherType === "magma_surge" ? 0.85 : 1.0;
    this.duration = Math.max(9.5, (biome.forgeTime * weatherMult) / forgeSpdMult);
    this.progress = matRes.bonusStart ? this.duration * 0.15 : 0;
    this.heat = 30;
    this.overheatSec = 0;
    this.extremeSec = 0;
    this.overheatBeepTimer = 0;
    this.waveTimer = 1.6;
    this.trialSpawnTimer = 0.4;
    this.hazardRings = [];
    this.hitFlash = 0;

    if (window.Audio8Bit) window.Audio8Bit.play("forge_start");
    const targetSlotLbl = willReforge ? `Rèn Tẩy Ô ${(player.selectedReforgeSlot || 0) + 1} (-${reforgeCost} năm Thọ)` : `Khởi Lò Ô ${player.weaponSlots.length + 1}`;
    const wTag = weatherType === "magma_surge" ? " [Địa Hỏa -15% TG]" : "";
    return { ok: true, msg: `${targetSlotLbl} bằng ${matRes.usedLabel}${wTag}! [F] Áp Hỏa • [Backspace] Thu Lò Khẩn!` };
  }

  // Thu Lò Khẩn Cấp (F17): dập lửa thu lò ngay lập tức để tránh nổ lò mất 2 năm Thọ Nguyên!
  abortForge(player, inventory) {
    if (!this.active) return { ok: false, msg: "Hiện không có Lò nào đang rèn!" };
    const pct = this.progress / Math.max(1, this.duration);
    let refunded = false;
    if (pct < 0.35 && this.lastMatUsed && inventory) {
      const m = this.lastMatUsed;
      if (m.refundKind === "biome" && m.bId) {
        inventory.biomeMats[m.bId] = (inventory.biomeMats[m.bId] || 0) + 1;
        if (m.usedNorm) inventory.normMats = (inventory.normMats || 0) + 1;
        if (m.usedHigh) inventory.highMats = (inventory.highMats || 0) + 1;
      } else if (m.refundKind === "ore") {
        inventory.ores = (inventory.ores || 0) + 1;
      } else if (m.refundKind === "herb") {
        inventory.herbs = (inventory.herbs || 0) + 1;
      }
      refunded = true;
    }
    this.active = false;
    this.hazardRings = [];
    this.lastMatUsed = null;
    if (window.Audio8Bit) window.Audio8Bit.play("forge_suppress");
    return {
      ok: true,
      refunded,
      msg: refunded
        ? "🛑 Đã Thu Lò Khẩn Cấp an toàn (Hoàn trả nguyên liệu, bảo toàn Thọ Nguyên)!"
        : "🛑 Đã Thu Lò Khẩn Cấp trước khi nổ lò (Bảo toàn Thọ Nguyên)!"
    };
  }

  // Yêu thú lao vào đập Lò làm tụt tiến độ & dồn +8% Nhiệt
  hitByMonster() {
    if (!this.active) return false;
    this.progress = Math.max(0, this.progress - 1.1);
    this.heat = Math.min(100, this.heat + 8);
    this.hitFlash = 0.25;
    if (window.Audio8Bit) window.Audio8Bit.play("clang");
    return true;
  }

  suppressFire(player) {
    if (!this.active) return false;
    if (player.qi < 15) return false;
    player.qi -= 15;
    this.heat = Math.max(15, this.heat - 30);
    this.overheatSec = 0;
    this.overheatBeepTimer = 0;
    if (window.Audio8Bit) window.Audio8Bit.play("forge_suppress");
    return true;
  }

  update(dt, player, onSpawnGuardWave, onComplete, onExplode, onTrialHazardHit) {
    if (!this.active) return;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    const tethered = dist <= 220;

    if (tethered) {
      const inSweetSpot = (this.heat >= 68 && this.heat < 82);
      const speedMult = inSweetSpot ? 1.35 : 1.0;
      if (inSweetSpot) this.extremeSec += dt;
      this.progress += dt * speedMult;
      this.heat += dt * 7.6 * this.biome.heatRate;
    } else {
      this.heat += dt * 11.2 * this.biome.heatRate;
    }

    // 4 giây cuối Thành Khí Dị Tượng: tia Hỏa Tinh / Thiên Lôi bắn quanh vòng dây nối 220px
    const remSec = this.duration - this.progress;
    if (remSec <= 4.2 && remSec > 0.15) {
      this.trialSpawnTimer -= dt;
      if (this.trialSpawnTimer <= 0) {
        this.trialSpawnTimer = 0.95;
        const ang = Math.random() * Math.PI * 2;
        const rad = 55 + Math.random() * 135;
        const hx = Math.round(player.x * 0.55 + (this.x + Math.cos(ang) * rad) * 0.45);
        const hy = Math.round(player.y * 0.55 + (this.y + Math.sin(ang) * rad) * 0.45);
        this.hazardRings.push({
          x: hx,
          y: hy,
          r: 46,
          timer: 0.85,
          maxTimer: 0.85,
          color: this.biome.accentColor || "#ff6624"
        });
      }
    }

    for (let i = this.hazardRings.length - 1; i >= 0; i--) {
      const ring = this.hazardRings[i];
      ring.timer -= dt;
      if (ring.timer <= 0) {
        if (Math.hypot(player.x - ring.x, player.y - ring.y) <= ring.r && onTrialHazardHit) {
          onTrialHazardHit(ring);
        }
        this.hazardRings.splice(i, 1);
      }
    }

    if (this.heat >= 82) {
      this.overheatBeepTimer -= dt;
      if (this.overheatBeepTimer <= 0) {
        this.overheatBeepTimer = 0.95;
        if (window.Audio8Bit) window.Audio8Bit.play("forge_overheat_warn");
      }

      this.overheatSec += dt;
      if (this.overheatSec >= 6.0) {
        this.active = false;
        this.hazardRings = [];
        player.lifespan = Math.max(0, player.lifespan - 2);
        if (window.Audio8Bit) window.Audio8Bit.play("forge_boom");
        if (onExplode) onExplode();
        return;
      }
    } else {
      this.overheatSec = Math.max(0, this.overheatSec - dt);
      this.overheatBeepTimer = 0;
    }

    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      this.waveTimer = this.biome.id === "fire" ? 4.2 : 6.5;
      if (onSpawnGuardWave) onSpawnGuardWave(this.x, this.y, this.biome);
    }

    if (this.progress >= this.duration) {
      this.active = false;
      this.hazardRings = [];
      const isExtreme = this.extremeSec >= 7.0;
      if (window.Audio8Bit) window.Audio8Bit.play("forge_done");
      if (onComplete) onComplete(this.biome, isExtreme);
    }
  }

  draw(ctx, player, time = 0) {
    if (!this.active) return;

    // Vẽ vòng cảnh báo Lôi Hỏa Thử Thách 4s cuối
    for (const ring of this.hazardRings) {
      const p = 1 - Math.max(0, ring.timer / ring.maxTimer);
      ctx.save();
      ctx.fillStyle = "rgba(235, 45, 30, 0.22)";
      ctx.strokeStyle = "#ff2a2a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffd647";
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    ctx.save();
    if (dist <= 220) {
      ctx.strokeStyle = (this.heat >= 68 && this.heat < 82) ? "#ffd647" : "#45f0df";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 24);
      ctx.lineTo(this.x, this.y - 26);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = "rgba(215, 40, 30, 0.45)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, 220, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    const fImg = window.Assets.get("prop_furnace_anim");
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));
    if (fImg) {
      const ff = this.heat >= 82 ? 3 : (this.progress < 3 ? 0 : (1 + (Math.floor(time * 4.5) % 2)));
      const sz = 92;
      window.SpriteFX.drawTinted(
        ctx, fImg,
        ff * 96, 0, 96, 96,
        -sz / 2, -sz + 12, sz, sz,
        "#ffffff", this.hitFlash > 0 ? 0.8 : 0
      );
    }

    const pct = Math.min(1, this.progress / this.duration);
    ctx.fillStyle = "#1b140e";
    ctx.fillRect(-48, -88, 96, 10);
    ctx.fillStyle = "#f2b824";
    ctx.fillRect(-46, -86, 92 * pct, 6);

    ctx.fillStyle = "#1b140e";
    ctx.fillRect(-48, -75, 96, 8);
    ctx.fillStyle = "rgba(255, 214, 71, 0.35)";
    ctx.fillRect(-46 + 92 * 0.68, -73, 92 * 0.14, 4);
    ctx.fillStyle = this.heat >= 82 ? "#ff2a2a" : (this.heat >= 68 ? "#ffd647" : "#ff8c24");
    ctx.fillRect(-46, -73, 92 * Math.min(1, this.heat / 100), 4);

    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    if (this.heat >= 82) {
      ctx.fillStyle = "#c91c14";
      ctx.fillText(`⚠ QUÁ NHIỆT (${(6 - this.overheatSec).toFixed(1)}s)! BẤM [F]!`, 0, -94);
    } else if (this.duration - this.progress <= 4.2) {
      ctx.fillStyle = "#8a2be2";
      ctx.fillText(`⚡ THÀNH KHÍ LÔI HỎA (${Math.round(pct * 100)}%) — LÁCH NÉ!`, 0, -94);
    } else if (this.heat >= 68) {
      ctx.fillStyle = "#9c5606";
      ctx.fillText(`🔥 Cực Hỏa ${Math.min(7, this.extremeSec).toFixed(1)}/7s (${Math.round(pct * 100)}%)`, 0, -94);
    } else {
      ctx.fillStyle = "#1b140e";
      ctx.fillText(`Đang Luyện Khí ${Math.round(pct * 100)}%`, 0, -94);
    }
    ctx.restore();
  }
};
