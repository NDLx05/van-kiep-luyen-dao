// ============================================================================
// src/sandbox.js — Bảng Điều Khiển Phòng Thử Nghiệm (Bí Cảnh Diễn Võ Trường [F2])
// Thử nghiệm mọi Cơ Chế, 8 Vật Thể, 4 Địa Hình, Yêu Thú/Boss & Trang Bị/Bộ +10
// Không bao giờ ghi đè 3 Khe Lưu thật của người chơi!
// ============================================================================
window.SandboxUI = (() => {
  let isOpen = false;
  let activeTab = "char"; // char | sword | gear | world | mob
  let gearCraftSet = "thunder";
  let gearCraftRarity = "heaven";
  let gearCraftEnh = 10;

  function getApp() {
    return window.__VKLD_APP__ || null;
  }

  function init() {
    const startBtn = document.getElementById("btn-start-sandbox");
    if (startBtn && !startBtn._sbBound) {
      startBtn._sbBound = true;
      startBtn.onclick = () => {
        const app = getApp();
        if (app && app.enterSandbox) app.enterSandbox();
      };
    }

    const pauseBtn = document.getElementById("btn-pause-sandbox");
    if (pauseBtn && !pauseBtn._sbBound) {
      pauseBtn._sbBound = true;
      pauseBtn.onclick = () => {
        const app = getApp();
        if (!app) return;
        const info = app.getSandboxInfo ? app.getSandboxInfo() : null;
        if (info && info.active) {
          app.closePause();
          open();
        } else if (app.enterSandbox) {
          app.enterSandbox();
        }
      };
    }

    const pillBtn = document.getElementById("sandbox-toggle-pill");
    if (pillBtn && !pillBtn._sbBound) {
      pillBtn._sbBound = true;
      pillBtn.onclick = () => toggle();
    }

    const dpsResetBtn = document.getElementById("btn-sb-dps-reset");
    if (dpsResetBtn && !dpsResetBtn._sbBound) {
      dpsResetBtn._sbBound = true;
      dpsResetBtn.onclick = () => {
        const app = getApp();
        if (app && app.sandboxAction) app.sandboxAction("dps_reset");
      };
    }

    const panel = document.getElementById("sandbox-panel");
    if (panel && !panel._sbBound) {
      panel._sbBound = true;
      panel.addEventListener("click", (e) => {
        const closeBtn = e.target.closest("#btn-sandbox-close");
        if (closeBtn) {
          close();
          return;
        }
        const tabBtn = e.target.closest("[data-sbtab]");
        if (tabBtn) {
          activeTab = tabBtn.dataset.sbtab || "char";
          if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
          refresh();
          return;
        }
        const cfgBtn = e.target.closest("[data-sb-gear-cfg]");
        if (cfgBtn) {
          const kind = cfgBtn.dataset.sbGearCfg;
          const val = cfgBtn.dataset.val;
          if (kind === "set") gearCraftSet = val;
          else if (kind === "rar") gearCraftRarity = val;
          else if (kind === "enh") gearCraftEnh = Number(val) || 0;
          if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
          refresh();
          return;
        }
        const actBtn = e.target.closest("[data-sb-act]");
        if (actBtn) {
          const app = getApp();
          if (!app || !app.sandboxAction) return;
          const act = actBtn.dataset.sbAct;
          let arg = actBtn.dataset.arg ?? null;
          if (act === "gear_piece") {
            arg = `${arg}:${gearCraftSet}:${gearCraftRarity}:${gearCraftEnh}`;
          } else if (act === "gear_fullset") {
            arg = `${arg}:${gearCraftRarity}:${gearCraftEnh}`;
          }
          app.sandboxAction(act, arg);
          refresh();
        }
      });
    }
  }

  function open() {
    const panel = document.getElementById("sandbox-panel");
    if (!panel) return;
    isOpen = true;
    panel.classList.remove("hidden");
    refresh();
  }

  function close() {
    const panel = document.getElementById("sandbox-panel");
    if (!panel) return;
    isOpen = false;
    panel.classList.add("hidden");
    refreshPill();
  }

  function toggle() {
    if (isOpen) close();
    else open();
    if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
  }

  function onEnter(returnSlot = null) {
    init();
    document.getElementById("sandbox-toggle-pill")?.classList.remove("hidden");
    document.getElementById("sandbox-dps-meter")?.classList.remove("hidden");
    open();
  }

  function onExit() {
    isOpen = false;
    document.getElementById("sandbox-panel")?.classList.add("hidden");
    document.getElementById("sandbox-toggle-pill")?.classList.add("hidden");
    document.getElementById("sandbox-dps-meter")?.classList.add("hidden");
  }

  function syncPause(inSandbox) {
    init();
    const pauseBtn = document.getElementById("btn-pause-sandbox");
    if (pauseBtn) {
      pauseBtn.textContent = inSandbox ? "🧪 Bảng Thử Nghiệm (F2)" : "🧪 Vào Phòng Thử Nghiệm";
    }
    const saveBtn = document.getElementById("btn-save-now");
    if (saveBtn) {
      saveBtn.textContent = inSandbox ? "🔒 Khe Lưu Được Bảo Vệ" : "💾 Lưu Vào Khe (F5)";
    }
    const loadBtn = document.getElementById("btn-load-now");
    if (loadBtn) {
      loadBtn.textContent = inSandbox ? "🚪 Về Hành Trình Thật" : "📂 Đọc Lại Khe (F9)";
    }
    const resetBtn = document.getElementById("btn-reset-all");
    if (resetBtn) {
      resetBtn.textContent = inSandbox ? "♻ Làm Mới Phòng Test" : "🗑 Xóa Trắng Khe";
    }
  }

  function refreshPill() {
    const pill = document.getElementById("sandbox-toggle-pill");
    const app = getApp();
    const info = app?.getSandboxInfo ? app.getSandboxInfo() : null;
    if (!pill || !info || !info.active) return;
    pill.textContent = isOpen ? "🧪 Ẩn Bảng Test (F2)" : `🧪 Bảng Thử Nghiệm (F2) • 🐉${info.enemyCount}`;
  }

  function refresh() {
    refreshPill();
    if (!isOpen) return;
    const app = getApp();
    const info = app?.getSandboxInfo ? app.getSandboxInfo() : null;
    const body = document.getElementById("sandbox-panel-body");
    if (!info || !info.active || !body) return;

    document.querySelectorAll("[data-sbtab]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.sbtab === activeTab);
    });

    const opts = info.opts || {};
    let html = "";

    if (activeTab === "char") {
      const realms = ["Luyện Khí", "Trúc Cơ", "Kim Đan", "Nguyên Anh", "Hóa Thần"];
      const dt = info.daoTalents || { kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0 };
      const talentDefs = [
        ["kiemDao", "⚔ Kiếm Đạo"],
        ["linhMach", "💧 Linh Mạch"],
        ["truongSinh", "🌿 Trường Sinh"],
        ["danKhi", "🔥 Đan Khí"]
      ];
      html = `
        <div class="sb-sec">
          <div class="sb-lbl">Cảnh Giới &amp; Độ Tuổi:</div>
          <div class="sb-row">
            ${realms.map((nm, idx) => `<button type="button" class="sb-chip ${info.realmIndex === idx ? "active" : ""}" data-sb-act="realm" data-arg="${idx}">${nm}</button>`).join("")}
            <button type="button" class="sb-chip ${info.ageTier === "young" ? "active" : ""}" data-sb-act="age" data-arg="young">Thanh Niên</button>
            <button type="button" class="sb-chip ${info.ageTier === "middle" ? "active" : ""}" data-sb-act="age" data-arg="middle">Trung Niên</button>
            <button type="button" class="sb-chip ${info.ageTier === "elder" ? "active" : ""}" data-sb-act="age" data-arg="elder">Lão Niên</button>
            <button type="button" class="sb-chip" data-sb-act="gender">${info.gender === "female" ? "♀ Nữ → ♂" : "♂ Nam → ♀"}</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Chế Độ Bảo Hộ Độc Lập &amp; 4 Thiên Phú Đạo Quả (0→5):</div>
          <div class="sb-row">
            <button type="button" class="sb-chip ${opts.god ? "on" : ""}" data-sb-act="god">🛡 Bất Tử HP: ${opts.god ? "BẬT" : "TẮT"}</button>
            <button type="button" class="sb-chip ${opts.infQiCd ? "on" : ""}" data-sb-act="inf_qicd">⚡ 0s CD &amp; Vô Hạn Khí: ${opts.infQiCd ? "BẬT" : "TẮT"}</button>
            <button type="button" class="sb-chip ${opts.freeze ? "on" : ""}" data-sb-act="freeze">⏸ Khóa Thọ: ${opts.freeze ? "BẬT" : "TẮT"}</button>
            <button type="button" class="sb-chip ${opts.hitbox ? "on" : ""}" data-sb-act="hitbox">🎯 Hitbox [H]: ${opts.hitbox ? "BẬT" : "TẮT"}</button>
          </div>
          <div class="sb-row" style="margin-top:4px;">
            ${talentDefs.map(([k, lb]) => `<button type="button" class="sb-chip ${(dt[k] || 0) > 0 ? "active" : ""}" data-sb-act="talent_cycle" data-arg="${k}">${lb}: ${dt[k] || 0}/5</button>`).join("")}
            <button type="button" class="sb-chip" data-sb-act="talent_max">✦ Full 5/5 Đạo Quả</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Mở Nhanh Cơ Chế Trọng Tâm:</div>
          <div class="sb-row">
            <button type="button" class="sb-chip" data-sb-act="heal">💚 Hồi Đầy HP/Khí</button>
            <button type="button" class="sb-chip" data-sb-act="exp_full">📈 Đầy Tu Vi</button>
            <button type="button" class="sb-chip" data-sb-act="meridian">⚡ Kinh Mạch [B]</button>
            <button type="button" class="sb-chip" data-sb-act="open_hub" data-arg="char">☯ Đạo Thể [C]</button>
            <button type="button" class="sb-chip" data-sb-act="open_hub" data-arg="chest">📦 Rương Đồ</button>
            <button type="button" class="sb-chip" data-sb-act="npc" data-arg="luyen_khi">⚒ Tứ Đường NPC</button>
            <button type="button" class="sb-chip" data-sb-act="open_hoathan">🌟 Hóa Thần Viên Mãn</button>
          </div>
        </div>
      `;
    } else if (activeTab === "sword") {
      const elems = [
        ["wood", "🌲 Mộc"], ["ice", "❄ Băng"], ["fire", "🔥 Hỏa"], ["thunder", "⚡ Lôi"], ["none", "✖ Xóa"]
      ];
      const slotRows = [0, 1, 2].map(idx => `
        <div class="sb-row">
          <span class="sb-inline-lbl">Ô ${idx + 1}:</span>
          ${elems.map(([eId, lbl]) => `<button type="button" class="sb-chip ${(info.weaponSlots[idx] || "none") === eId ? "active" : ""}" data-sb-act="slot" data-arg="${idx}:${eId}">${lbl}</button>`).join("")}
        </div>
      `).join("");

      html = `
        <div class="sb-sec">
          <div class="sb-lbl">Khảm Nguyên Tố Bản Mệnh Kiếm (Hợp Bích ưu tiên Ô 1 + Ô 2):</div>
          ${slotRows}
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Preset Hợp Bích &amp; Thức Tỉnh 3 Ô ([V] Vạn Kiếm):</div>
          <div class="sb-row">
            <button type="button" class="sb-chip" data-sb-act="preset" data-arg="wood+fire">🌲+🔥 Độc Hỏa</button>
            <button type="button" class="sb-chip" data-sb-act="preset" data-arg="ice+thunder">❄+⚡ Hàn Lôi</button>
            <button type="button" class="sb-chip" data-sb-act="preset" data-arg="wood+ice+thunder">🌟 Tam Nguyên 3 Ô</button>
            <button type="button" class="sb-chip" data-sb-act="preset" data-arg="fire+fire+fire">🔥 Thuần Hỏa 3 Ô</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Tôi Kiếm, Công Pháp &amp; Lò Luyện Khí [R]:</div>
          <div class="sb-row">
            ${[0, 3, 5].map(lv => `<button type="button" class="sb-chip ${info.refineLv === lv ? "active" : ""}" data-sb-act="refine" data-arg="${lv}">Tôi +${lv}</button>`).join("")}
            <button type="button" class="sb-chip ${opts.overRealm ? "on" : ""}" data-sb-act="over_realm">🔒 Ấn Vượt Cảnh</button>
            <button type="button" class="sb-chip" data-sb-act="scrolls" data-arg="3">📜 3 Chân Kinh Bậc 3</button>
            <button type="button" class="sb-chip" data-sb-act="resources">🎁 +99 Tài Nguyên</button>
          </div>
          <div class="sb-row" style="margin-top:4px;">
            <span class="sb-inline-lbl">Hệ Lò [R]:</span>
            ${[["wood", "🌲Mộc"], ["ice", "❄Băng"], ["fire", "🔥Hỏa"], ["thunder", "⚡Lôi"]].map(([id, lb]) =>
              `<button type="button" class="sb-chip ${info.forgeElem === id ? "active" : ""}" data-sb-act="forge_elem" data-arg="${id}">${lb}</button>`
            ).join("")}
            <button type="button" class="sb-chip" data-sb-act="forge_go">📍 Tới Lò</button>
            <button type="button" class="sb-chip" data-sb-act="forge_finish">⚡ Xong Lò 100%</button>
          </div>
        </div>
      `;
    } else if (activeTab === "gear") {
      const sets = [
        ["wanderer", "☯ Tiêu Dao"], ["wood", "🌲 Thanh Mộc"],
        ["ice", "❄ Hàn Tinh"], ["fire", "🔥 Xích Viêm"], ["thunder", "⚡ Tử Tiêu"]
      ];
      const rars = [
        ["common", "Phàm"], ["spirit", "Linh"], ["earth", "Địa"], ["heaven", "Thiên"]
      ];
      const slots = [
        ["helm", "👑 Mão"], ["armor", "🥋 Bào"], ["gloves", "🧤 Uyển"],
        ["cloak", "🧣 Phong"], ["boots", "👢 Hài"], ["accessory", "🍶 Bội"]
      ];
      html = `
        <div class="sb-sec">
          <div class="sb-lbl">1. Chọn Cấu Hình Chế Thử (Bộ • Phẩm Chất • Cường Hóa):</div>
          <div class="sb-row">
            ${sets.map(([id, lb]) => `<button type="button" class="sb-chip ${gearCraftSet === id ? "active" : ""}" data-sb-gear-cfg="set" data-val="${id}">${lb}</button>`).join("")}
          </div>
          <div class="sb-row" style="margin-top:4px;">
            ${rars.map(([id, lb]) => `<button type="button" class="sb-chip ${gearCraftRarity === id ? "active" : ""}" data-sb-gear-cfg="rar" data-val="${id}">${lb}</button>`).join("")}
            ${[0, 5, 10].map(lv => `<button type="button" class="sb-chip ${gearCraftEnh === lv ? "active" : ""}" data-sb-gear-cfg="enh" data-val="${lv}">+${lv}</button>`).join("")}
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">2. Mặc Ngay Trọn Bộ 6 Món (Nhuộm Đạo Bào + Hào Quang Bộ 6):</div>
          <div class="sb-row">
            ${sets.map(([id, lb]) => `<button type="button" class="sb-chip" data-sb-act="gear_fullset" data-arg="${id}">⚡ Mặc Full ${lb}</button>`).join("")}
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">3. Tạo Lẻ Vào Hành Trang (Hoặc Rơi Ra Đất) &amp; Mở Túi/Rương:</div>
          <div class="sb-row">
            ${slots.map(([id, lb]) => `<button type="button" class="sb-chip" data-sb-act="gear_piece" data-arg="${id}">+ ${lb}</button>`).join("")}
            <button type="button" class="sb-chip" data-sb-act="drop" data-arg="gear">🎁 Rơi Bảo Giáp Đất</button>
          </div>
          <div class="sb-row" style="margin-top:4px;">
            <button type="button" class="sb-chip" data-sb-act="open_hub" data-arg="char">☯ Xem Đạo Thể</button>
            <button type="button" class="sb-chip" data-sb-act="open_hub" data-arg="bag">🎒 Mở Hành Trang</button>
            <button type="button" class="sb-chip" data-sb-act="open_hub" data-arg="chest">📦 Mở Túi ↔ Rương</button>
            <button type="button" class="sb-chip" data-sb-act="gear_dust">+300 ⚙ Tinh Thiết</button>
            <button type="button" class="sb-chip" data-sb-act="gear_clear_bag">🧹 Dọn Túi Đồ</button>
          </div>
        </div>
      `;
    } else if (activeTab === "world") {
      const objs = [
        ["tree", "🌲 Cây"], ["rock", "🪨 Đá"], ["herb", "🌿 Thảo [G]"], ["ore", "💎 Quặng"],
        ["crate", "📦 Rương Gỗ"], ["ice_crystal", "❄ Băng Tinh"], ["magma_pillar", "🔥 Trụ Hỏa"], ["thunder_obelisk", "⚡ Cột Lôi"]
      ];
      html = `
        <div class="sb-sec">
          <div class="sb-lbl">Dịch Chuyển Tức Thời Giữa 4 Khu Trong Phòng Test:</div>
          <div class="sb-row">
            <button type="button" class="sb-chip" data-sb-act="tp" data-arg="objects">📍 Khu 1: 8 Vật Thể</button>
            <button type="button" class="sb-chip" data-sb-act="tp" data-arg="hazards">📍 Khu 2: 4 Địa Hình</button>
            <button type="button" class="sb-chip" data-sb-act="tp" data-arg="recovery">📍 Khu 3: Đan Lô &amp; Rương</button>
            <button type="button" class="sb-chip" data-sb-act="tp" data-arg="arena">📍 Khu 4: Đấu Trường</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Triệu Hồi 8 Vật Thể Trước Mặt (${info.objectCount} đang tồn tại):</div>
          <div class="sb-row">
            ${objs.map(([id, lb]) => `<button type="button" class="sb-chip" data-sb-act="obj" data-arg="${id}">${lb}</button>`).join("")}
            <button type="button" class="sb-chip on" data-sb-act="obj_reset">🔄 Khôi Phục Khu 8 Vật Thể</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Cổ Mộ, Kỳ Ngộ &amp; 4 Thời Tiết Dị Tượng:</div>
          <div class="sb-row">
            <button type="button" class="sb-chip" data-sb-act="tomb" data-arg="fire">⚰ Cổ Mộ Mẫu</button>
            <button type="button" class="sb-chip" data-sb-act="ky_ngo">🌟 Kỳ Ngộ Linh Mạch</button>
            <button type="button" class="sb-chip" data-sb-act="drop" data-arg="high">★ Thượng</button>
            <button type="button" class="sb-chip" data-sb-act="weather" data-arg="spirit_rain">🌧 Linh Vũ</button>
            <button type="button" class="sb-chip" data-sb-act="weather" data-arg="blizzard">❄ Hàn Tuyết</button>
            <button type="button" class="sb-chip" data-sb-act="weather" data-arg="magma_surge">🔥 Địa Hỏa</button>
            <button type="button" class="sb-chip" data-sb-act="weather" data-arg="thunder_storm">⚡ Thiên Lôi</button>
            <button type="button" class="sb-chip" data-sb-act="weather" data-arg="clear">☀ Quang</button>
          </div>
        </div>
      `;
    } else {
      html = `
        <div class="sb-sec">
          <div class="sb-lbl">Tùy Chọn AI &amp; Biến Thể Khi Triệu Hồi (${info.enemyCount} quái trên sân):</div>
          <div class="sb-row">
            <button type="button" class="sb-chip ${opts.alpha ? "on" : ""}" data-sb-act="alpha">👑 Thủ Lĩnh Alpha (Từ Tố): ${opts.alpha ? "BẬT" : "TẮT"}</button>
            <button type="button" class="sb-chip ${opts.dummy ? "on" : ""}" data-sb-act="dummy">🪵 Cọc Thử Đứng Yên: ${opts.dummy ? "BẬT" : "TẮT"}</button>
            <button type="button" class="sb-chip danger" data-sb-act="clear">🧹 Dọn Sạch Quái &amp; Chiêu</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Triệu Hồi 6 Yêu Thú &amp; Biến Thể Sinh Thái:</div>
          <div class="sb-row">
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="spirit_ginseng">🌱 Linh Sâm</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="ginseng_bound">🌿 Sâm Trói Sẵn [G]</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="blood_ginseng">🩸 Huyết Sâm Vương</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="stone_beetle">🪲 Bọ Đá</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="venom_centipede">🐛 Độc Ngô Công</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="frost_serpent">🐍 Hàn Băng Xà</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="fire_fox">🦊 Tam Vĩ Hỏa Hồ</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="thunder_leopard">⚡ Lôi Điện Báo</button>
          </div>
        </div>
        <div class="sb-sec">
          <div class="sb-lbl">Triệu Hồi Boss Tâm Ma 2.0 &amp; Quản Lý Phòng:</div>
          <div class="sb-row">
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="tam_ma">👹 Boss Tâm Ma Đột Phá</button>
            <button type="button" class="sb-chip" data-sb-act="spawn" data-arg="tam_ma_asc">⚡ Boss Độ Kiếp 2 Pha</button>
            <button type="button" class="sb-chip" data-sb-act="reset_room">♻ Làm Mới Phòng</button>
            <button type="button" class="sb-chip danger" data-sb-act="exit" data-arg="${info.returnSlot ? "run" : "title"}">🚪 ${info.returnSlot ? `Về Khe #${info.returnSlot}` : "Về Mở Đầu"}</button>
          </div>
        </div>
      `;
    }

    body.innerHTML = html;
  }

  if (typeof window !== "undefined") {
    window.addEventListener("DOMContentLoaded", init);
  }

  return {
    init,
    open,
    close,
    toggle,
    onEnter,
    onExit,
    syncPause,
    refresh,
    isPanelOpen: () => !!isOpen
  };
})();
