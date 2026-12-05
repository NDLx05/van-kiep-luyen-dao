window.MeridianGame = class MeridianGame {
  constructor(onSuccess, onFail) {
    this.modal = document.getElementById("meridian-modal");
    this.canvas = document.getElementById("meridianCanvas");
    this.ctx = this.canvas.getContext("2d");
    this.onSuccess = onSuccess;
    this.onFail = onFail;

    this.active = false;
    this.player = null;
    this.pos = 0;
    this.dir = 1;
    this.speed = 0.72;
    this.animTime = 0;
    this.nodesCleared = 0;
    this.targetZone = { start: 0.40, end: 0.58, goldStart: 0.46, goldEnd: 0.52 };
    this.baseBlocks = [];
    this.blockZones = [];
    this.heat = 0;
    this.slowTimer = 0;
    this.bonusLifespan = 0;
    this.goldenHits = 0;
    this.thoUsed = false;
    this.feedbackText = "";
    this.feedbackColor = "#ffd647";

    this.acupoints = [
      { name: "Đan Điền",   x: 220, y: 112 },
      { name: "Trung Quản", x: 220, y: 88 },
      { name: "Đản Trung",  x: 220, y: 64 },
      { name: "Ngọc Chẩm",  x: 246, y: 42 },
      { name: "Bách Hội",   x: 220, y: 24 }
    ];

    const pulseBtn = document.getElementById("btn-pulse");
    if (pulseBtn) {
      pulseBtn.addEventListener("touchstart", e => {
        e.preventDefault();
        if (window.Audio8Bit) window.Audio8Bit.unlock();
        this.pulse();
      }, { passive: false });
      pulseBtn.onclick = () => this.pulse();
    }
    const cancelBtn = document.getElementById("btn-cancel-meridian");
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        this.cancel();
      };
    }
    ["han", "luu", "pha", "tho"].forEach(id => {
      const btn = document.getElementById(`elix-${id}`);
      if (!btn) return;
      btn.addEventListener("touchstart", e => {
        e.preventDefault();
        if (window.Audio8Bit) window.Audio8Bit.unlock();
        this.useElixir(id);
      }, { passive: false });
      btn.onclick = () => this.useElixir(id);
    });
  }

  cancel() {
    if (this.player && this.player.state === "MEDITATING") {
      this.player.state = "IDLE";
    }
    this.close();
  }

  useElixir(id) {
    if (!this.active || !this.player) return;
    const count = this.player.elixirs[id] || 0;
    if (count <= 0) return;
    if (id === "tho" && this.thoUsed) return;

    this.player.elixirs[id] = count - 1;
    if (window.Audio8Bit) window.Audio8Bit.play("craft");

    if (id === "han") {
      this.heat = Math.max(0, this.heat - 35);
      this.feedbackText = "❄ [1] Hàn Tức Đan: -35% Nhiệt Kinh Mạch!";
      this.feedbackColor = "#4de3ff";
    } else if (id === "luu") {
      this.slowTimer = 4.0;
      this.feedbackText = "💧 [2] Lưu Khí Đan: Dòng Chân Khí chậm lại 4s!";
      this.feedbackColor = "#45f0df";
    } else if (id === "pha") {
      this.feedbackText = "⚡ [3] Phá Chướng Đan: Khai thông ngay 1 Huyệt Đạo!";
      this.feedbackColor = "#ffd647";
      this.clearNode();
    } else if (id === "tho") {
      this.bonusLifespan += 10;
      this.thoUsed = true;
      this.feedbackText = "🌿 [4] Dưỡng Thọ Đan: +10 Năm Thọ khi Đột Phá!";
      this.feedbackColor = "#52eb6a";
    }
    this.refreshElixirButtons();
  }

  refreshElixirButtons() {
    if (!this.player) return;
    const map = [
      { id: "han", elId: "elix-han", label: "[1] Hàn Tức (-35% Nhiệt)" },
      { id: "luu", elId: "elix-luu", label: "[2] Lưu Khí (Chậm 4s)" },
      { id: "pha", elId: "elix-pha", label: "[3] Phá Chướng (+1 Huyệt)" },
      { id: "tho", elId: "elix-tho", label: "[4] Dưỡng Thọ (+10 Năm)" }
    ];
    for (const m of map) {
      const btn = document.getElementById(m.elId);
      if (!btn) continue;
      const cnt = this.player.elixirs[m.id] || 0;
      const locked = cnt <= 0 || (m.id === "tho" && this.thoUsed);
      btn.disabled = locked;
      btn.classList.toggle("disabled", locked);
      const countEl = btn.querySelector(".elix-cnt");
      if (countEl) {
        countEl.textContent = `x${cnt}`;
      } else {
        btn.textContent = `${m.label} [x${cnt}]`;
      }
    }
  }

  open(player) {
    this.player = player;
    this.active = true;
    this.nodesCleared = 0;
    this.goldenHits = 0;
    this.heat = 0;
    this.pos = 0.08;
    this.dir = 1;
    this.animTime = 0;
    this.slowTimer = 0;
    this.bonusLifespan = 0;
    this.thoUsed = false;
    const isAscend = player.realmIndex === 3;
    this.feedbackText = isAscend
      ? "⚡ ĐẠI KIẾP NGUYÊN ANH: Khai thông 5 Đại Huyệt đón Thiên Kiếp!"
      : `Khai mở Huyệt #1: ${this.acupoints[0].name} (Phím 1-4 dùng Đan)`;
    this.feedbackColor = "#ffd647";

    const realmFactor = 1 + player.realmIndex * 0.09;
    this.speed = (player.getAgeTier() === "elder" ? 0.56 : 0.75) * realmFactor;
    this.randomizeTarget();
    this.refreshElixirButtons();
    this.modal.classList.remove("hidden");
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
  }

  close() {
    this.active = false;
    this.modal.classList.add("hidden");
  }

  randomizeTarget() {
    const width = Math.max(0.14, 0.18 - (this.player ? this.player.realmIndex * 0.01 : 0));
    const s = 0.20 + Math.random() * (0.60 - width);
    const e = s + width;
    const goldPad = width * 0.31;
    this.targetZone = {
      start: s,
      end: e,
      goldStart: s + goldPad,
      goldEnd: e - goldPad
    };

    this.baseBlocks = [];
    if (s > 0.16) this.baseBlocks.push({ start: Math.max(0.05, s - 0.11), end: s - 0.03, phase: 0 });
    if (e < 0.84) this.baseBlocks.push({ start: e + 0.03, end: Math.min(0.95, e + 0.11), phase: Math.PI });
    this.blockZones = this.baseBlocks.map(b => ({ start: b.start, end: b.end }));
  }

  clearNode() {
    if (!this.active) return;
    this.nodesCleared++;
    if (this.nodesCleared >= 5) {
      const isGoldenCycle = this.goldenHits >= 3;
      const bonus = this.bonusLifespan + (isGoldenCycle ? 5 : 0);
      const gh = this.goldenHits;
      this.close();
      if (this.onSuccess) this.onSuccess(bonus, isGoldenCycle, gh);
    } else {
      const nxt = this.acupoints[this.nodesCleared];
      if (!this.feedbackText.includes("HOÀNG KIM")) {
        this.feedbackText = `✓ Đã thông! Tiếp theo: Huyệt ${nxt.name}`;
        this.feedbackColor = "#45f0df";
      }
      this.randomizeTarget();
    }
  }

  pulse() {
    if (!this.active) return;
    if (this.pos >= this.targetZone.start && this.pos <= this.targetZone.end) {
      const inGold = (this.pos >= this.targetZone.goldStart && this.pos <= this.targetZone.goldEnd);
      if (inGold) {
        this.goldenHits++;
        this.heat = Math.max(0, this.heat - 22);
        if (this.player) {
          this.player.qi = Math.min(this.player.maxQi, this.player.qi + 12);
        }
        this.feedbackText = `✦ HOÀNG KIM XUNG MẠCH (${this.goldenHits}/5)! (-22% Nhiệt, +12 Khí)`;
        this.feedbackColor = "#ffd647";
        if (window.Audio8Bit) window.Audio8Bit.play("pulse_gold");
      } else {
        this.heat = Math.max(0, this.heat - 12);
        this.feedbackText = "✓ Xung Huyệt Chuẩn Xác!";
        this.feedbackColor = "#45f0df";
        if (window.Audio8Bit) window.Audio8Bit.play("pulse_ok");
      }
      this.clearNode();
    } else {
      const hitKnot = this.blockZones.some(b => this.pos >= b.start && this.pos <= b.end);
      const danKhiLv = this.player?.daoTalents?.danKhi || 0;
      const heatMult = Math.max(0.5, 1 - danKhiLv * 0.10);
      this.heat += Math.round((hitKnot ? 42 : 28) * heatMult);
      this.feedbackText = hitKnot ? "⚠ Chạm Nút Tắc Đỏ! Kinh mạch bốc hỏa!" : "✖ Lệch huyệt đạo!";
      this.feedbackColor = "#ff4d4d";
      if (window.Audio8Bit) window.Audio8Bit.play("pulse_fail");
      if (this.heat >= 100) {
        this.close();
        if (this.onFail) this.onFail();
      }
    }
  }

  update(dt) {
    if (!this.active) return;
    this.animTime += dt;
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    const spd = this.slowTimer > 0 ? this.speed * 0.48 : this.speed;
    this.pos += this.dir * spd * dt;
    if (this.pos >= 0.96) { this.pos = 0.96; this.dir = -1; }
    if (this.pos <= 0.04) { this.pos = 0.04; this.dir = 1; }
    this.heat = Math.max(0, this.heat - dt * 4.5);

    // Ở cảnh giới cao (Trúc Cơ+), các Nút Tắc Đỏ dao động nhẹ tạo chiều sâu canh nhịp
    const oscAmp = (this.player && this.player.realmIndex >= 1) ? (0.015 * this.player.realmIndex) : 0;
    this.blockZones = this.baseBlocks.map(b => {
      const shift = Math.sin(this.animTime * 2.6 + b.phase) * oscAmp;
      let ns = b.start + shift;
      let ne = b.end + shift;
      if (b.end < this.targetZone.start && ne > this.targetZone.start - 0.015) {
        const diff = ne - (this.targetZone.start - 0.015);
        ns -= diff; ne -= diff;
      }
      if (b.start > this.targetZone.end && ns < this.targetZone.end + 0.015) {
        const diff = (this.targetZone.end + 0.015) - ns;
        ns += diff; ne += diff;
      }
      return { start: Math.max(0.03, ns), end: Math.min(0.97, ne) };
    });

    document.getElementById("m-nodes").textContent = `${this.nodesCleared}/5`;
    document.getElementById("m-heat").textContent = `${Math.round(this.heat)}%`;
    this.render();
  }

  render() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#181310";
    ctx.fillRect(0, 0, w, h);

    // 1. NỬA TRÊN: Đồ Hình Kinh Mạch Tọa Thiền 2D (Nhâm - Đốc Nhị Mạch 5 Đại Huyệt)
    const cv = window.CharVisuals;
    if (cv && this.player) {
      const f = Math.floor(this.animTime * 4) % cv.COLS;
      const effApp = this.player.getEffectiveAppearance ? this.player.getEffectiveAppearance() : (this.player.appearance || null);
      const sheet = cv.getCharacterSheet({
        gender: this.player.gender || "male",
        ageTier: this.player.getAgeTier ? this.player.getAgeTier() : "young",
        realmIndex: this.player.realmIndex || 0,
        corrupted: false,
        appearance: effApp
      }, cv.ROWS.MEDITATE);
      ctx.save();
      ctx.globalAlpha = 0.44;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, f * cv.CELL, cv.ROWS.MEDITATE * cv.CELL, cv.CELL, cv.CELL, 220 - 52, 16, 104, 104);
      ctx.restore();
    } else {
      const medImg = window.Assets.get("player_meditate");
      if (medImg) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.imageSmoothingEnabled = false;
        const f = Math.floor(this.animTime * 5) % 4;
        ctx.drawImage(medImg, f * 96, 0, 96, 96, 220 - 52, 16, 104, 104);
        ctx.restore();
      }
    }

    // Đường nối Nhâm - Đốc Nhị Mạch
    ctx.lineWidth = 2.5;
    for (let i = 0; i < this.acupoints.length - 1; i++) {
      const a = this.acupoints[i];
      const b = this.acupoints[i + 1];
      ctx.strokeStyle = i < this.nodesCleared ? "#ffd647" : "#4a3b2e";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    for (let i = 0; i < this.acupoints.length; i++) {
      const pt = this.acupoints[i];
      const cleared = i < this.nodesCleared;
      const isCurrent = i === this.nodesCleared;
      ctx.fillStyle = cleared ? "#45f0df" : (isCurrent ? "#ffd647" : "#3a2e25");
      const r = isCurrent ? (6 + Math.sin(this.animTime * 8) * 1.5) : 5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff5dc";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = isCurrent ? "bold 10px monospace" : "9px monospace";
      ctx.textAlign = i === 3 ? "left" : "right";
      const lx = pt.x + (i === 3 ? 12 : -12);
      ctx.strokeStyle = "rgba(24, 19, 16, 0.92)";
      ctx.lineWidth = 3;
      ctx.strokeText(pt.name, lx, pt.y + 3);
      ctx.fillStyle = cleared ? "#7ef9ec" : (isCurrent ? "#ffd647" : "#b8a692");
      ctx.fillText(pt.name, lx, pt.y + 3);
    }

    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = this.feedbackColor;
    ctx.fillText(this.feedbackText, w / 2, 134);

    // 2. NỬA DƯỚI: Mạch Đạo Xung Huyệt + Tâm Vàng Hoàng Kim + Nút Tắc Đỏ
    const trackY = 166;
    ctx.strokeStyle = "#5c4a38";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, trackY);
    ctx.lineTo(w - 24, trackY);
    ctx.stroke();

    for (const bz of this.blockZones) {
      const bx0 = 24 + bz.start * (w - 48);
      const bw = (bz.end - bz.start) * (w - 48);
      ctx.fillStyle = "rgba(195, 26, 26, 0.45)";
      ctx.fillRect(bx0, trackY - 18, bw, 36);
      ctx.strokeStyle = "#e0281e";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx0, trackY - 18, bw, 36);
    }

    const tx0 = 24 + this.targetZone.start * (w - 48);
    const tw  = (this.targetZone.end - this.targetZone.start) * (w - 48);
    ctx.fillStyle = "rgba(250, 200, 50, 0.30)";
    ctx.fillRect(tx0, trackY - 22, tw, 44);
    ctx.strokeStyle = "#d99b1e";
    ctx.lineWidth = 2;
    ctx.strokeRect(tx0, trackY - 22, tw, 44);

    // Vùng Tâm Vàng Hoàng Kim ở chính giữa
    const gx0 = 24 + this.targetZone.goldStart * (w - 48);
    const gw  = (this.targetZone.goldEnd - this.targetZone.goldStart) * (w - 48);
    ctx.fillStyle = "rgba(255, 240, 120, 0.62)";
    ctx.fillRect(gx0, trackY - 24, gw, 48);
    ctx.strokeStyle = "#fff8d6";
    ctx.lineWidth = 2;
    ctx.strokeRect(gx0, trackY - 24, gw, 48);

    const px = 24 + this.pos * (w - 48);
    ctx.fillStyle = this.slowTimer > 0 ? "#45f0df" : "#ffd647";
    ctx.fillRect(px - 6, trackY - 18, 12, 36);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 2, trackY - 13, 4, 26);

    // Thanh cảnh báo nhiệt ở đáy
    ctx.fillStyle = "#3a2822";
    ctx.fillRect(24, h - 18, w - 48, 10);
    ctx.fillStyle = this.heat > 70 ? "#ff2a2a" : "#e68a24";
    ctx.fillRect(24, h - 18, (w - 48) * Math.min(1, this.heat / 100), 10);
  }
};
