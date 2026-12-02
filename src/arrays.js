window.ArraySystem = class ArraySystem {
  constructor() {
    this.flags = []; // { x, y, type, color, hp, maxHp, qiCost, life }
    this.polygons = []; // { nodes, cx, cy, elems, comboKey, comboName, color, tickTimer, anomalyTimer }
    this.selectedIdx = 0;
  }

  getSelectedFlag() {
    return window.GAME_CONFIG.arrayFlags[this.selectedIdx];
  }

  cycleFlag() {
    this.selectedIdx = (this.selectedIdx + 1) % window.GAME_CONFIG.arrayFlags.length;
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
    return this.getSelectedFlag();
  }

  plantFlag(player) {
    if (this.flags.length >= 12) return { ok: false, reason: "Tối đa 12 Trận Kỳ đang kích hoạt!" };
    const cfg = this.getSelectedFlag();
    if (player.qi < cfg.qiCost) return { ok: false, reason: `Cần ${cfg.qiCost} Linh Lực!` };

    player.qi -= cfg.qiCost;
    const prevCount = this.polygons.length;
    const tcLv = player.getScrollLevel ? player.getScrollLevel("thienCong") : ((player.hasScroll && player.hasScroll("thienCong")) ? 1 : 0);
    const bonusHp = tcLv >= 3 ? 55 : (tcLv === 2 ? 35 : (tcLv === 1 ? 20 : 0));
    const gearSkillPct = player.getGearStats ? (player.getGearStats().skillDmgPct || 0) : 0;
    const maxHp = Math.round(((cfg.hp || 60) + bonusHp) * (1 + gearSkillPct * 0.005));

    this.flags.push({
      x: Math.round(player.x),
      y: Math.round(player.y),
      type: cfg.id,
      color: cfg.color,
      qiCost: cfg.qiCost,
      hp: maxHp,
      maxHp,
      life: 22.0
    });
    this.rebuildArrays(player.getRealm().maxArrayFlags);

    if (window.Audio8Bit) {
      window.Audio8Bit.play(this.polygons.length > prevCount ? "array_form" : "flag_plant");
    }
    return { ok: true, flag: cfg, formedNew: this.polygons.length > prevCount };
  }

  // Bấm [Z] thu hồi Trận Kỳ gần chân (<= 90px), hoàn trả 50% Linh Lực
  recallNearestFlag(player) {
    let bestIdx = -1;
    let bestDist = 92;
    for (let i = 0; i < this.flags.length; i++) {
      const d = Math.hypot(this.flags[i].x - player.x, this.flags[i].y - player.y);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) {
      return { ok: false, reason: "Hãy đứng gần Trận Kỳ (<=90px) để thu hồi [Z]!" };
    }
    const removed = this.flags.splice(bestIdx, 1)[0];
    const refund = Math.max(4, Math.round((removed.qiCost || 12) * 0.5));
    player.qi = Math.min(player.maxQi, player.qi + refund);
    this.rebuildArrays(player.getRealm().maxArrayFlags);
    if (window.Audio8Bit) window.Audio8Bit.play("flag_recall");
    return { ok: true, refund, flag: removed };
  }

  // Quái tấn công làm giảm độ bền HP của Trận Kỳ
  damageFlagAt(x, y, dmg, maxRange = 46, maxArrayFlags = 3) {
    for (let i = this.flags.length - 1; i >= 0; i--) {
      const f = this.flags[i];
      if (Math.hypot(f.x - x, f.y - y) <= maxRange) {
        f.hp = Math.max(0, (f.hp ?? 60) - dmg);
        if (f.hp <= 0) {
          const broken = this.flags.splice(i, 1)[0];
          this.rebuildArrays(maxArrayFlags);
          return { hit: true, broken: true, flag: broken };
        }
        return { hit: true, broken: false, flag: f };
      }
    }
    return { hit: false, broken: false, flag: null };
  }

  getDominantElem() {
    if (this.flags.length === 0) return null;
    const counts = {};
    for (const f of this.flags) counts[f.type] = (counts[f.type] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  resolveComboInfo(elemsSet) {
    const arr = [...elemsSet].sort();
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const k = `${arr[i]}+${arr[j]}`;
        if (window.GAME_CONFIG.arrayCombos[k]) {
          return { key: k, name: window.GAME_CONFIG.arrayCombos[k] };
        }
      }
    }
    return { key: null, name: null };
  }

  rebuildArrays(maxNodes) {
    this.polygons = [];
    if (this.flags.length < 3) return;

    const used = new Set();
    for (let i = 0; i < this.flags.length; i++) {
      if (used.has(i)) continue;
      const cluster = [this.flags[i]];
      used.add(i);

      let added = true;
      while (added && cluster.length < maxNodes) {
        added = false;
        for (let j = 0; j < this.flags.length && cluster.length < maxNodes; j++) {
          if (used.has(j)) continue;
          const f = this.flags[j];
          const nearAny = cluster.some(c => {
            const d = Math.hypot(f.x - c.x, f.y - c.y);
            return d >= 75 && d <= 325;
          });
          if (nearAny) {
            cluster.push(f);
            used.add(j);
            added = true;
          }
        }
      }

      if (cluster.length >= 3) {
        const cx = cluster.reduce((s, f) => s + f.x, 0) / cluster.length;
        const cy = cluster.reduce((s, f) => s + f.y, 0) / cluster.length;
        cluster.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
        const elems = new Set(cluster.map(f => f.type));
        const combo = this.resolveComboInfo(elems);
        this.polygons.push({
          nodes: cluster,
          cx,
          cy,
          elems,
          comboKey: combo.key,
          comboName: combo.name,
          color: cluster[0].color,
          tickTimer: 0,
          anomalyTimer: 0.9
        });
      }
    }
  }

  isPointInFormation(px, py, nodes, edgePad = 22) {
    let inside = false;
    for (let i = 0, j = nodes.length - 1; i < nodes.length; j = i++) {
      const xi = nodes[i].x, yi = nodes[i].y;
      const xj = nodes[j].x, yj = nodes[j].y;
      const intersect = ((yi > py) !== (yj > py)) &&
                        (px < (xj - xi) * (py - yi) / ((yj - yi) || 0.0001) + xi);
      if (intersect) inside = !inside;

      const vx = xj - xi, vy = yj - yi;
      const lenSq = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((px - xi) * vx + (py - yi) * vy) / lenSq));
      const projX = xi + t * vx, projY = yi + t * vy;
      if (Math.hypot(px - projX, py - projY) <= edgePad) return true;
    }
    return inside;
  }

  // Chặn hướng chạy trốn của Linh Sâm tại đường biên kết giới Trận Pháp (Nhóm 3.1)
  containFleeingGinseng(enemies) {
    if (this.polygons.length === 0) return;
    for (const e of enemies) {
      if (e.state === "DEAD" || e.type !== "spirit_ginseng") continue;
      for (const poly of this.polygons) {
        for (let i = 0, j = poly.nodes.length - 1; i < poly.nodes.length; j = i++) {
          const xi = poly.nodes[i].x, yi = poly.nodes[i].y;
          const xj = poly.nodes[j].x, yj = poly.nodes[j].y;
          const vx = xj - xi, vy = yj - yi;
          const lenSq = vx * vx + vy * vy || 1;
          const t = Math.max(0, Math.min(1, ((e.x - xi) * vx + (e.y - yi) * vy) / lenSq));
          const projX = xi + t * vx, projY = yi + t * vy;
          const distEdge = Math.hypot(e.x - projX, e.y - projY);
          if (distEdge <= 26) {
            const dx = poly.cx - e.x, dy = poly.cy - e.y;
            const d = Math.hypot(dx, dy) || 1;
            e.x += (dx / d) * 14;
            e.y += (dy / d) * 14;
            e.rootTimer = Math.max(e.rootTimer, 1.4);
            e.primed = true;
          }
        }
      }
    }
  }

  update(dt, enemies, player, onArrayDamage, onAnomaly) {
    let removed = false;
    for (let i = this.flags.length - 1; i >= 0; i--) {
      const f = this.flags[i];
      if (f.hp === undefined) { f.hp = 60; f.maxHp = 60; }
      f.life -= dt;
      if (f.life <= 0 || f.hp <= 0) {
        this.flags.splice(i, 1);
        removed = true;
      }
    }
    if (removed) this.rebuildArrays(player.getRealm().maxArrayFlags);

    this.containFleeingGinseng(enemies);

    // Nhân Trận Hợp Nhất (F18): chủ trận đứng bên trong kết giới nhận +25% Hồi Khí, +12% Tốc Đánh & +12% ST Kiếm!
    player.inArrayBuff = this.polygons.some(poly => this.isPointInFormation(player.x, player.y, poly.nodes, 22));

    const ageBonus = player.getAgeTier() === "middle" ? 1.15 : 1.0;
    const realmMult = player.getRealm().dmgMult;
    const talentMult = player.getSwordDmgMult ? player.getSwordDmgMult() : (1 + (player.ngoDaoPoints || 0) * 0.08);

    for (const poly of this.polygons) {
      poly.tickTimer += dt;
      if (poly.tickTimer >= 0.75) {
        poly.tickTimer = 0;
        for (const e of enemies) {
          if (e.state === "DEAD") continue;
          if (this.isPointInFormation(e.x, e.y, poly.nodes, 22)) {
            let dmg = Math.round(10 * realmMult * ageBonus * talentMult);
            if (poly.elems.size >= 2) dmg = Math.round(dmg * 1.40);
            if (poly.elems.has("wood")) {
              e.rootTimer = Math.max(e.rootTimer, 1.5);
              if (e.type === "spirit_ginseng" || e.type === "thunder_leopard") e.primed = true;
              e.applyDot(Math.round(5 * realmMult), 2.5);
            }
            if (poly.elems.has("ice")) {
              e.slowTimer = Math.max(e.slowTimer, 2.2);
              if (e.type === "fire_fox") e.primed = true;
            }
            if (poly.elems.has("fire")) {
              dmg = Math.round(dmg * 1.15 + 6);
            }
            if (poly.elems.has("thunder")) {
              e.hitstopTimer = Math.max(e.hitstopTimer, 150);
              if (e.type === "frost_serpent") e.primed = true;
            }
            if (onArrayDamage) onArrayDamage(e, dmg, poly.color, poly.elems);
          }
        }
      }

      // Dị Tượng Chiến Thuật riêng mỗi 2.2s khi trộn cờ đa hệ
      if (poly.comboKey) {
        poly.anomalyTimer = (poly.anomalyTimer || 0) + dt;
        if (poly.anomalyTimer >= 2.2) {
          poly.anomalyTimer = 0;
          const insideEnemies = enemies.filter(e => e.state !== "DEAD" && this.isPointInFormation(e.x, e.y, poly.nodes, 28));
          if (insideEnemies.length > 0) {
            const baseAnomDmg = Math.round(22 * realmMult * ageBonus * talentMult);
            if (window.Audio8Bit) window.Audio8Bit.play("anomaly");

            if (poly.comboKey === "fire+wood") {
              insideEnemies.forEach(e => {
                e.applyDot(Math.round(9 * realmMult), 3.0);
                if (onArrayDamage) onArrayDamage(e, Math.round(baseAnomDmg * 1.25), "#ff6624", poly.elems);
              });
              if (onAnomaly) onAnomaly(poly, "💥 Độc Viêm Liên Hoàn Bạo!", "#ff6624", insideEnemies);
            } else if (poly.comboKey === "ice+thunder") {
              insideEnemies.forEach(e => {
                e.rootTimer = Math.max(e.rootTimer, 1.25);
                e.hitstopTimer = Math.max(e.hitstopTimer, 280);
                e.primed = true;
                if (onArrayDamage) onArrayDamage(e, baseAnomDmg, "#78d2ff", poly.elems);
              });
              if (onAnomaly) onAnomaly(poly, "⚡ Lôi Băng Tỏa Mạch!", "#4de3ff", insideEnemies);
            } else if (poly.comboKey === "ice+wood") {
              insideEnemies.forEach(e => {
                const dx = poly.cx - e.x, dy = poly.cy - e.y, d = Math.hypot(dx, dy) || 1;
                e.x += (dx / d) * Math.min(48, d * 0.6);
                e.y += (dy / d) * Math.min(48, d * 0.6);
                e.rootTimer = Math.max(e.rootTimer, 1.6);
                e.slowTimer = Math.max(e.slowTimer, 3.0);
                e.primed = true;
                if (onArrayDamage) onArrayDamage(e, baseAnomDmg, "#3ee8b5", poly.elems);
              });
              if (onAnomaly) onAnomaly(poly, "❄ Hàn Đằng Hút Tâm!", "#1da88a", insideEnemies);
            } else if (poly.comboKey === "fire+thunder") {
              const strongest = [...insideEnemies].sort((a, b) => b.hp - a.hp)[0];
              if (strongest) {
                strongest.hitstopTimer = Math.max(strongest.hitstopTimer, 320);
                if (onArrayDamage) onArrayDamage(strongest, Math.round(baseAnomDmg * 1.9), "#d946ef", poly.elems);
                if (onAnomaly) onAnomaly(poly, "⚡🔥 Thiên Địa Phần Lôi!", "#a21caf", [strongest]);
              }
            } else if (poly.comboKey === "fire+ice") {
              insideEnemies.forEach(e => {
                e.slowTimer = Math.max(e.slowTimer, 2.8);
                if (onArrayDamage) onArrayDamage(e, Math.round(baseAnomDmg * 1.45), "#ff9b70", poly.elems);
              });
              if (onAnomaly) onAnomaly(poly, "☯ Băng Hỏa Sốc Nhiệt!", "#e0562b", insideEnemies);
            } else if (poly.comboKey === "thunder+wood") {
              player.qi = Math.min(player.maxQi, player.qi + 5);
              insideEnemies.forEach(e => {
                e.rootTimer = Math.max(e.rootTimer, 1.4);
                if (onArrayDamage) onArrayDamage(e, baseAnomDmg, "#88ff5c", poly.elems);
              });
              if (onAnomaly) onAnomaly(poly, "🌿⚡ Ất Mộc Dẫn Lôi (+5 Khí)!", "#2e8f38", insideEnemies);
            }
          }
        }
      }
    }
  }

  draw(ctx, time, player = null) {
    for (const poly of this.polygons) {
      ctx.save();
      ctx.beginPath();
      poly.nodes.forEach((n, idx) => idx === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y));
      ctx.closePath();
      ctx.fillStyle = poly.color;
      ctx.globalAlpha = 0.17 + Math.sin(time * 5) * 0.05;
      ctx.fill();
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = poly.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#14100d";
      const formName = poly.nodes.length >= 5
        ? "Ngũ Hành Đại Trận"
        : (poly.nodes.length === 4 ? "Tứ Tượng Hành Lang" : "Tam Tài Trận");
      ctx.fillText(formName, poly.cx, poly.cy - (poly.comboName ? 6 : 0));
      if (poly.comboName) {
        ctx.fillStyle = "#6e1c14";
        ctx.font = "bold 10px monospace";
        ctx.fillText(`✦ ${poly.comboName}`, poly.cx, poly.cy + 8);
      }
      ctx.restore();
    }

    // Dây Xem Trước Liên Kết Trận Kỳ (75px–325px) trước khi cắm [E] (F18)
    if (player && this.flags.length > 0 && this.flags.length < 12) {
      const selCfg = this.getSelectedFlag();
      const validLinks = this.flags.filter(f => {
        const d = Math.hypot(f.x - player.x, f.y - player.y);
        return d >= 75 && d <= 325;
      });
      if (validLinks.length > 0) {
        ctx.save();
        ctx.strokeStyle = selCfg ? selCfg.color : "#45f0df";
        ctx.globalAlpha = 0.52 + Math.sin(time * 6) * 0.16;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        for (const lf of validLinks) {
          ctx.beginPath();
          ctx.moveTo(player.x, player.y);
          ctx.lineTo(lf.x, lf.y);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        if (validLinks.length >= 2) {
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = "#14100d";
          ctx.fillRect(player.x - 48, player.y + 12, 96, 14);
          ctx.fillStyle = "#ffd647";
          ctx.fillText("✦ [E] Khép Trận!", player.x, player.y + 22);
        }
        ctx.restore();
      }
    }

    for (const f of this.flags) {
      const img = window.Assets.get(`flag_${f.type}`);
      ctx.save();
      ctx.translate(Math.round(f.x), Math.round(f.y));
      if (img) {
        const s = 0.85;
        ctx.drawImage(img, -img.width * s / 2, -img.height * s + 6, img.width * s, img.height * s);
      }
      const maxHp = f.maxHp || 60;
      const curHp = f.hp ?? maxHp;
      if (curHp < maxHp) {
        const bw = 32;
        ctx.fillStyle = "#14100d";
        ctx.fillRect(-bw / 2, -52, bw, 5);
        ctx.fillStyle = f.color || "#45f0df";
        ctx.fillRect(-bw / 2 + 1, -51, (bw - 2) * Math.max(0, curHp / maxHp), 3);
      }
      if (f.life < 6) {
        ctx.fillStyle = "#c91c14";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${Math.ceil(f.life)}s`, 0, -56);
      }
      ctx.restore();
    }
  }
};
