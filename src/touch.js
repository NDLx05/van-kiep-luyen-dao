window.TouchControls = (() => {
  const MAX_RADIUS = 52;
  const DEADZONE_RATIO = 0.14;
  const RUN_THRESHOLD_RATIO = 0.78;

  let callbacks = {};
  let initialized = false;
  let manualOverride = null; // null = auto | true = force ON | false = force OFF
  let enabled = false;
  let dismissedPortrait = false;
  let lastTouchTs = 0;

  // Trạng thái Cần Gạt Ảo (Virtual Joystick) theo dõi riêng touch.identifier
  let joyTouchId = null;
  let mouseJoyActive = false;
  let joyHomeX = 0;
  let joyHomeY = 0;
  let joyOriginX = 0;
  let joyOriginY = 0;
  let moveState = {
    x: 0,
    y: 0,
    shift: false,
    active: false,
    ratio: 0,
    dir: null
  };

  // Theo dõi đa điểm trên cụm nút phải (touch.identifier -> Element)
  const buttonTouchMap = new Map();
  let currentContextMode = null;

  const els = {};

  function detectTouchHardware() {
    if (typeof window === "undefined") return false;
    return !!(
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      ("ontouchstart" in window) ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
    );
  }

  function cacheDom() {
    els.root = document.getElementById("touch-controls");
    els.joyZone = document.getElementById("touch-joystick-zone");
    els.joyBase = document.getElementById("joystick-base");
    els.joyStick = document.getElementById("joystick-stick");
    els.joyModeTag = document.getElementById("joystick-mode-tag");

    els.btnSlash = document.getElementById("tbtn-slash");
    els.btnThrust = document.getElementById("tbtn-thrust");
    els.btnSlam = document.getElementById("tbtn-slam");
    els.btnDash = document.getElementById("tbtn-dash");
    els.btnDashSub = document.getElementById("tbtn-dash-sub");
    els.btnSkill = document.getElementById("tbtn-skill");
    els.btnSkillTitle = document.getElementById("tbtn-skill-title");
    els.btnSkillSub = document.getElementById("tbtn-skill-sub");
    els.btnUlt = document.getElementById("tbtn-ult");
    els.btnUltSub = document.getElementById("tbtn-ult-sub");

    els.btnFlagCycle = document.getElementById("tbtn-flag-cycle");
    els.btnFlagPlant = document.getElementById("tbtn-flag-plant");
    els.btnFlagLabel = document.getElementById("tbtn-flag-label");
    els.btnFlagRecall = document.getElementById("tbtn-flag-recall");
    els.btnQuickPotion = document.getElementById("tbtn-quick-potion");
    els.btnQuickPotionLbl = document.getElementById("tbtn-quick-potion-lbl");
    els.btnThuLiem = document.getElementById("tbtn-thu-liem");

    els.btnContext = document.getElementById("tbtn-context");
    els.btnContextTitle = document.getElementById("tbtn-context-title");
    els.btnContextSub = document.getElementById("tbtn-context-sub");

    els.landscapePrompt = document.getElementById("landscape-prompt");
    els.btnDismissPortrait = document.getElementById("btn-dismiss-portrait");
    els.btnToggleTouch = document.getElementById("btn-toggle-touch");
  }

  function applyEnabledBodyClass() {
    document.body.classList.toggle("touch-active", !!enabled);
    if (els.btnToggleTouch) {
      els.btnToggleTouch.textContent = enabled ? "📱 Phím Ảo: BẬT" : "📱 Phím Ảo: TẮT";
    }
    syncLandscapePrompt();
  }

  function syncLandscapePrompt() {
    if (!els.landscapePrompt) return;
    const isTouchEnv = enabled || detectTouchHardware();
    const isPortrait = window.innerHeight > window.innerWidth;
    const shouldShow = isTouchEnv && isPortrait && !dismissedPortrait;
    els.landscapePrompt.classList.toggle("hidden", !shouldShow);
  }

  function updateJoystickVisual(dx, dy, baseShiftX = 0, baseShiftY = 0) {
    if (els.joyBase) {
      els.joyBase.style.transform = `translate(${Math.round(baseShiftX)}px, ${Math.round(baseShiftY)}px)`;
      els.joyBase.classList.toggle("is-active", moveState.active);
      els.joyBase.classList.toggle("is-running", moveState.shift);
    }
    if (els.joyStick) {
      els.joyStick.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    }
    if (els.joyModeTag) {
      els.joyModeTag.textContent = moveState.shift ? "CHẠY" : (moveState.active ? "ĐI BỘ" : "");
      els.joyModeTag.classList.toggle("hidden", !moveState.active);
    }
  }

  function computeJoystickFromPoint(clientX, clientY) {
    const rawDx = clientX - joyOriginX;
    const rawDy = clientY - joyOriginY;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(MAX_RADIUS, dist);
    const ratio = clamped / MAX_RADIUS;

    const shiftBaseX = Math.max(-24, Math.min(24, joyOriginX - joyHomeX));
    const shiftBaseY = Math.max(-20, Math.min(20, joyOriginY - joyHomeY));

    if (ratio < DEADZONE_RATIO || dist < 0.001) {
      moveState.x = 0;
      moveState.y = 0;
      moveState.shift = false;
      moveState.active = false;
      moveState.ratio = ratio;
      moveState.mag = 0;
      moveState.dir = null;
      updateJoystickVisual(0, 0, shiftBaseX, shiftBaseY);
      return;
    }

    const nx = rawDx / dist;
    const ny = rawDy / dist;
    const isRun = ratio > RUN_THRESHOLD_RATIO;
    const normRatio = Math.max(0, Math.min(1, (ratio - DEADZONE_RATIO) / (1 - DEADZONE_RATIO)));
    const mag = 0.38 + normRatio * 0.62;
    const dir = Math.abs(nx) >= Math.abs(ny)
      ? (nx >= 0 ? "RIGHT" : "LEFT")
      : (ny >= 0 ? "DOWN" : "UP");

    moveState.x = nx;
    moveState.y = ny;
    moveState.shift = isRun;
    moveState.active = true;
    moveState.ratio = ratio;
    moveState.mag = mag;
    moveState.dir = dir;

    updateJoystickVisual(nx * clamped, ny * clamped, shiftBaseX, shiftBaseY);
    if (callbacks.onAimChange) {
      callbacks.onAimChange(nx, ny, dir);
    }
  }

  function resetJoystick() {
    joyTouchId = null;
    mouseJoyActive = false;
    moveState.x = 0;
    moveState.y = 0;
    moveState.shift = false;
    moveState.active = false;
    moveState.ratio = 0;
    moveState.mag = 0;
    moveState.dir = null;
    updateJoystickVisual(0, 0, 0, 0);
  }

  function resetTouches() {
    resetJoystick();
    buttonTouchMap.forEach(btn => btn.classList.remove("is-pressed"));
    buttonTouchMap.clear();
  }

  function refreshHomeCenter() {
    if (!els.joyBase) return;
    const rect = els.joyBase.getBoundingClientRect();
    joyHomeX = rect.left + rect.width * 0.5;
    joyHomeY = rect.top + rect.height * 0.5;
  }

  function bindJoystickEvents() {
    if (!els.joyZone) return;

    els.joyZone.addEventListener("touchstart", e => {
      if (!enabled) return;
      e.preventDefault();
      e.stopPropagation();
      lastTouchTs = Date.now();
      if (window.Audio8Bit) window.Audio8Bit.unlock();

      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;

      if (!els.joyBase.style.transform || els.joyBase.style.transform === "translate(0px, 0px)") {
        refreshHomeCenter();
      }
      joyTouchId = t.identifier;
      joyOriginX = t.clientX;
      joyOriginY = t.clientY;
      computeJoystickFromPoint(t.clientX, t.clientY);
    }, { passive: false });

    els.joyZone.addEventListener("touchmove", e => {
      if (!enabled || joyTouchId === null) return;
      e.preventDefault();
      e.stopPropagation();
      lastTouchTs = Date.now();

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyTouchId) {
          computeJoystickFromPoint(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const endJoyTouch = e => {
      if (joyTouchId === null) return;
      lastTouchTs = Date.now();
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
          e.preventDefault();
          e.stopPropagation();
          resetJoystick();
          break;
        }
      }
    };
    els.joyZone.addEventListener("touchend", endJoyTouch, { passive: false });
    els.joyZone.addEventListener("touchcancel", endJoyTouch, { passive: false });

    // Hỗ trợ kéo thử Cần gạt ảo bằng chuột trên PC khi bật "Phím Ảo: BẬT" trong menu ESC
    els.joyZone.addEventListener("mousedown", e => {
      if (!enabled || Date.now() - lastTouchTs < 500 || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (window.Audio8Bit) window.Audio8Bit.unlock();
      refreshHomeCenter();
      mouseJoyActive = true;
      joyOriginX = e.clientX;
      joyOriginY = e.clientY;
      computeJoystickFromPoint(e.clientX, e.clientY);
    });

    window.addEventListener("mousemove", e => {
      if (!mouseJoyActive) return;
      computeJoystickFromPoint(e.clientX, e.clientY);
    });

    window.addEventListener("mouseup", () => {
      if (mouseJoyActive) resetJoystick();
    });
  }

  function dispatchButtonAction(action) {
    if (!action) return;
    switch (action) {
      case "slash":
      case "thrust":
      case "slam":
        if (callbacks.onAttack) callbacks.onAttack(action);
        break;
      case "dash":
        if (callbacks.onDash) callbacks.onDash();
        break;
      case "skill":
        if (callbacks.onSkill) callbacks.onSkill();
        break;
      case "ultimate":
        if (callbacks.onUltimate) callbacks.onUltimate();
        break;
      case "flag_plant":
        if (callbacks.onFlagPlant) callbacks.onFlagPlant();
        break;
      case "flag_cycle":
        if (callbacks.onFlagCycle) callbacks.onFlagCycle();
        break;
      case "flag_recall":
        if (callbacks.onFlagRecall) callbacks.onFlagRecall();
        break;
      case "quick_potion":
        if (callbacks.onQuickPotion) callbacks.onQuickPotion();
        break;
      case "thu_liem":
        if (callbacks.onToggleThuLiem) callbacks.onToggleThuLiem();
        break;
      case "context":
        if (currentContextMode && callbacks.onContextAction) {
          callbacks.onContextAction(currentContextMode);
        }
        break;
      case "pause":
        if (callbacks.onPause) callbacks.onPause();
        break;
    }
  }

  function bindActionButtons() {
    if (!els.root) return;
    const buttons = els.root.querySelectorAll("[data-taction]");

    buttons.forEach(btn => {
      const action = btn.dataset.taction;

      btn.addEventListener("touchstart", e => {
        if (!enabled) return;
        e.preventDefault();
        e.stopPropagation();
        lastTouchTs = Date.now();
        if (window.Audio8Bit) window.Audio8Bit.unlock();

        for (let i = 0; i < e.changedTouches.length; i++) {
          buttonTouchMap.set(e.changedTouches[i].identifier, btn);
        }
        btn.classList.add("is-pressed");
        dispatchButtonAction(action);
      }, { passive: false });

      const releaseBtnTouch = e => {
        lastTouchTs = Date.now();
        let released = false;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const id = e.changedTouches[i].identifier;
          if (buttonTouchMap.get(id) === btn) {
            buttonTouchMap.delete(id);
            released = true;
          }
        }
        if (released) {
          e.preventDefault();
          e.stopPropagation();
          const stillHeld = [...buttonTouchMap.values()].includes(btn);
          if (!stillHeld) btn.classList.remove("is-pressed");
        }
      };

      btn.addEventListener("touchend", releaseBtnTouch, { passive: false });
      btn.addEventListener("touchcancel", releaseBtnTouch, { passive: false });

      // Hỗ trợ click chuột khi test chế độ Phím Ảo trên PC
      btn.addEventListener("mousedown", e => {
        if (!enabled || Date.now() - lastTouchTs < 500 || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        if (window.Audio8Bit) window.Audio8Bit.unlock();
        btn.classList.add("is-pressed");
        dispatchButtonAction(action);
        setTimeout(() => btn.classList.remove("is-pressed"), 110);
      });
    });

    // Nút ☰ Tạm Dừng ở HUD góc trên phải phản hồi tức thì khi chạm
    const hudPauseBtn = document.getElementById("btn-pause-hud");
    if (hudPauseBtn) {
      hudPauseBtn.addEventListener("touchstart", e => {
        e.preventDefault();
        e.stopPropagation();
        lastTouchTs = Date.now();
        if (window.Audio8Bit) window.Audio8Bit.unlock();
        if (callbacks.onPause) callbacks.onPause();
      }, { passive: false });
    }
  }

  function computeContextTarget(st) {
    const { player, world, forge, enemies } = st;
    if (!player || !world || !forge) return null;

    // 1. Lò Đồng đang cháy -> [F] Áp Hỏa
    if (forge.active) {
      return {
        mode: "suppress_forge",
        title: "🔥 [F] Áp Hỏa",
        sub: `Nhiệt ${Math.round(forge.heat)}% • -15 Khí`,
        urgent: forge.heat >= 68,
        disabled: player.qi < 15
      };
    }

    // 1B. Kỳ Ngộ Linh Mạch giáng thế -> [G] Thu Hoạch Kỳ Ngộ
    if (world.isNearKyNgo && world.isNearKyNgo(player.x, player.y) && world.kyNgo) {
      return {
        mode: "interact",
        title: "🌟 [G] Kỳ Ngộ!",
        sub: world.kyNgo.title || "Linh Mạch Dị Bảo",
        urgent: true,
        disabled: false
      };
    }

    // 2. Linh Sâm đang bị Trói / Đóng Băng -> [G] Nhổ Sống
    if (Array.isArray(enemies)) {
      for (const e of enemies) {
        if (e.state !== "DEAD" && e.type === "spirit_ginseng" && e.rootTimer > 0 &&
            Math.hypot(player.x - e.x, player.y - e.y) <= 92) {
          return {
            mode: "interact",
            title: "🌿 [G] Nhổ Sống",
            sub: e.mutated ? "★ Huyết Sâm Vương!" : "★ Thượng Phẩm!",
            urgent: true,
            disabled: false
          };
        }
      }
    }

    // 3. Bụi Linh Thảo thu hoạch được -> [G] Hái Thảo
    if (Array.isArray(world.objects)) {
      for (const obj of world.objects) {
        if (obj.alive && obj.interactable && Math.hypot(player.x - obj.x, player.y - obj.y) < 78) {
          return {
            mode: "interact",
            title: "🌿 [G] Hái Thảo",
            sub: "+1 Linh Thảo",
            urgent: false,
            disabled: false
          };
        }
      }
    }

    // 4. Cổ Mộ Tiền Kiếp trên map hiện tại -> [G] Mở Cổ Mộ
    const mapTombs = world.getTombsInCurrentMap ? world.getTombsInCurrentMap() : (world.tombs || []);
    for (const t of mapTombs) {
      if (!t.opened && Math.hypot(player.x - t.x, player.y - t.y) < 110) {
        return {
          mode: "interact",
          title: t.sealHp <= 0 ? "⚰ [G] Mở Cổ Mộ" : "⚔ [G] Cổ Mộ (Ấn)",
          sub: t.sealHp <= 0 ? `Kế thừa Kiếp #${t.lifeNum}` : `Phá ấn: ${Math.ceil(t.sealHp)} HP`,
          urgent: t.sealHp <= 0,
          disabled: false
        };
      }
    }

    // 5. 4 NPC Tứ Đường tại Làng Tán Tu -> [G] Hộp thoại Công Trình
    if (world.currentMapId === "village" && st.village && st.village.getNearestNpc) {
      const nearNpc = st.village.getNearestNpc(player.x, player.y, 92);
      if (nearNpc) {
        const hasAlert = st.village.hasAlertForNpc(nearNpc.id, st.codex, st.codexClaimed);
        return {
          mode: "interact",
          title: `💬 ${nearNpc.shortPrompt}`,
          sub: hasAlert ? "✦ Có Thưởng Chờ Nhận!" : nearNpc.npcName,
          urgent: true,
          disabled: false
        };
      }
    }

    // 5A. Bia Cửu Trọng Vấn Đạo Đài tại Làng Tán Tu -> [G] Khiêu Chiến 9 Tầng
    if (world.isNearTrialAltar && world.isNearTrialAltar(player.x, player.y)) {
      return {
        mode: "interact",
        title: "⚔ [G] Vấn Đạo Đài",
        sub: "Khiêu Chiến 9 Tầng",
        urgent: true,
        disabled: false
      };
    }

    // 5B. Rương Linh Khố tại Làng Tán Tu / Phòng Thử Nghiệm -> [G] Mở Hành Trang ↔ Rương Đồ
    if (world.isNearStorageChest && world.isNearStorageChest(player.x, player.y)) {
      return {
        mode: "interact",
        title: "📦 [G] Rương Linh Khố",
        sub: "Cất & Lấy Trang Bị (40 Ô)",
        urgent: true,
        disabled: false
      };
    }

    // 6. Lò Đan Làng tại Làng Tán Tu -> [G] Mở nhanh Đan Lô
    if (world.isNearVillageAlchemy && world.isNearVillageAlchemy(player.x, player.y)) {
      return {
        mode: "interact",
        title: "⚗ [G] Lò Đan Làng",
        sub: "Điều chế Đan Dược",
        urgent: true,
        disabled: false
      };
    }

    // 7. Đứng gần Tâm Vùng Địa Thế -> [R] Dựng Lò Luyện Khí
    const biome = world.getBiomeAt(player.x, player.y);
    if (biome && !biome.isSafeZone && biome.heartX && Math.hypot(player.x - biome.heartX, player.y - biome.heartY) <= 145) {
      return {
        mode: "start_forge",
        title: "⚗ [R] Dựng Lò",
        sub: `Ô ${(player.selectedReforgeSlot || 0) + 1} • ${biome.shortMatName || "Tâm Vùng"}`,
        urgent: true,
        disabled: false
      };
    }

    return null;
  }

  function syncHUD(st) {
    if (!initialized || !els.root) return;

    const anyOverlay = !!(
      (st && st.meridian && st.meridian.active) ||
      st?.npcModalOpen ||
      st?.statusOpen ||
      st?.sandboxPanelOpen ||
      st?.worldMapOpen ||
      st?.trialModalOpen ||
      st?.hoaThanModalOpen ||
      st?.tombChoiceOpen ||
      st?.confirmReincOpen ||
      st?.saveIoOpen
    );
    const showControls = enabled && st && st.gameState === "PLAYING" && !anyOverlay;
    els.root.classList.toggle("hidden", !showControls);
    if (!showControls) {
      if (moveState.active || buttonTouchMap.size > 0) resetTouches();
      return;
    }

    const { player, arrays } = st;
    if (!player) return;

    // 1. Highlight thế đánh đang chọn (Cắt / Đâm / Đập)
    if (els.btnSlash) els.btnSlash.classList.toggle("stance-active", player.selectedStance === "slash");
    if (els.btnThrust) els.btnThrust.classList.toggle("stance-active", player.selectedStance === "thrust");
    if (els.btnSlam) els.btnSlam.classList.toggle("stance-active", player.selectedStance === "slam");

    // 2. Nút Lướt Né (Space): hiển thị Nhịp 2 Thanh Niên hoặc thời gian hồi
    if (els.btnDash && els.btnDashSub) {
      const secondReady = player.doubleDashWindow > 0 && !player.usedDoubleDash;
      els.btnDash.classList.toggle("double-ready", secondReady);
      els.btnDash.classList.toggle("on-cd", !secondReady && player.dashCooldown > 0);
      els.btnDashSub.textContent = secondReady
        ? "Nhịp 2!"
        : (player.dashCooldown > 0 ? `${(player.dashCooldown / 1000).toFixed(1)}s` : "Né / Hủy");
    }

    // 3. Nút Hợp Bích / Pháp Bảo (Chuột Phải)
    if (els.btnSkill && els.btnSkillTitle && els.btnSkillSub) {
      const res = player.getResonance();
      const mainElem = player.weaponSlots[0] || "none";
      const mainBr = mainElem !== "none" ? window.GAME_CONFIG.weaponBranches[mainElem] : null;
      const skTitle = res ? res.shortSkill : (mainBr ? mainBr.shortSkill : "Chân Khí");
      const qiNeed = (window.GAME_CONFIG.skillQiCost || 25) * (player.isOverRealmWeapon() ? 2 : 1);

      els.btnSkillTitle.textContent = skTitle;
      els.btnSkillSub.textContent = player.skillCooldown > 0
        ? `${(player.skillCooldown / 1000).toFixed(1)}s`
        : `${qiNeed} Khí`;

      const cls = `tbtn tbtn-skill${mainElem !== "none" ? ` elem-${mainElem}` : ""}${(player.skillCooldown > 0 || player.qi < qiNeed) ? " on-cd" : ""}${els.btnSkill.classList.contains("is-pressed") ? " is-pressed" : ""}`;
      if (els.btnSkill._lastCls !== cls) {
        els.btnSkill._lastCls = cls;
        els.btnSkill.className = cls;
      }
    }

    // 4. Nút Đại Chiêu Vạn Kiếm [V]: chỉ hiện & sáng khi đã mở khóa ở Nguyên Anh (realmIndex >= 3)
    if (els.btnUlt && els.btnUltSub) {
      const unlocked = player.realmIndex >= 3;
      els.btnUlt.classList.toggle("hidden", !unlocked);
      if (unlocked) {
        const ready = player.canCastUltimate() && player.ultimateCooldown <= 0 && player.qi >= 50;
        els.btnUlt.classList.toggle("ult-ready", ready);
        els.btnUlt.classList.toggle("on-cd", !ready);
        els.btnUltSub.textContent = player.ultimateCooldown > 0
          ? `${(player.ultimateCooldown / 1000).toFixed(1)}s`
          : (player.weaponSlots.length === 0 ? "Cần Kiếm" : "50 Khí");
      }
    }

    // 5. Cụm Cờ Trận Pháp (Q / E / Z) + Thu Liễm + Túi Linh Dược Nhanh [X] (F22)
    if (arrays && els.btnFlagPlant && els.btnFlagLabel) {
      const selFlag = arrays.getSelectedFlag();
      const shortNames = { wood: "Mộc", ice: "Băng", fire: "Hỏa", thunder: "Lôi" };
      els.btnFlagLabel.textContent = `🚩 ${shortNames[selFlag.id] || "Cờ"} ${arrays.flags.length}/12`;
      els.btnFlagPlant.style.borderColor = selFlag.color;
    }
    if (els.btnQuickPotion && st.quickPotionInfo) {
      const qp = st.quickPotionInfo;
      const lbl = `${qp.icon} ${qp.count}`;
      if (els.btnQuickPotionLbl) els.btnQuickPotionLbl.textContent = lbl;
      else els.btnQuickPotion.textContent = lbl;
      els.btnQuickPotion.classList.toggle("on-cd", qp.count <= 0 || (player.herbUseCooldown || 0) > 0);
    }
    if (els.btnThuLiem) {
      els.btnThuLiem.classList.toggle("stance-active", !!player.thuLiemMode);
    }

    // 6. Nút Ngữ Cảnh Thông Minh (Context Button: [R] Dựng Lò / [F] Áp Hỏa / [G] Hái-Nhổ-Mộ)
    if (els.btnContext && els.btnContextTitle && els.btnContextSub) {
      const ctxInfo = computeContextTarget(st);
      if (!ctxInfo) {
        currentContextMode = null;
        els.btnContext.classList.add("hidden");
      } else {
        currentContextMode = ctxInfo.mode;
        els.btnContext.classList.remove("hidden");
        els.btnContext.classList.toggle("ctx-urgent", !!ctxInfo.urgent);
        els.btnContext.classList.toggle("on-cd", !!ctxInfo.disabled);
        els.btnContextTitle.textContent = ctxInfo.title;
        els.btnContextSub.textContent = ctxInfo.sub;
      }
    }
  }

  function init(cb = {}) {
    callbacks = cb;
    cacheDom();
    enabled = manualOverride !== null ? manualOverride : detectTouchHardware();
    initialized = true;

    bindJoystickEvents();
    bindActionButtons();

    if (els.btnDismissPortrait) {
      const dismissFn = e => {
        e.preventDefault();
        dismissedPortrait = true;
        if (window.Audio8Bit) {
          window.Audio8Bit.unlock();
          window.Audio8Bit.play("ui_click");
        }
        syncLandscapePrompt();
      };
      els.btnDismissPortrait.addEventListener("touchstart", dismissFn, { passive: false });
      els.btnDismissPortrait.onclick = dismissFn;
    }

    // Chặn pinch-zoom mặc định trên iOS Safari
    ["gesturestart", "gesturechange", "gestureend"].forEach(evName => {
      window.addEventListener(evName, e => e.preventDefault(), { passive: false });
    });

    // Tự động kích hoạt nếu người chơi chạm tay vào màn hình (khi chưa tắt thủ công)
    window.addEventListener("touchstart", () => {
      lastTouchTs = Date.now();
      if (manualOverride === null && !enabled) {
        enabled = true;
        applyEnabledBodyClass();
      }
    }, { passive: true });

    window.addEventListener("resize", () => {
      refreshHomeCenter();
      syncLandscapePrompt();
    });
    window.addEventListener("orientationchange", () => {
      setTimeout(() => {
        refreshHomeCenter();
        syncLandscapePrompt();
      }, 60);
    });

    applyEnabledBodyClass();
    refreshHomeCenter();
  }

  function setEnabled(flag) {
    manualOverride = !!flag;
    enabled = !!flag;
    if (!enabled) resetTouches();
    applyEnabledBodyClass();
    return enabled;
  }

  function toggleManual() {
    return setEnabled(!enabled);
  }

  return {
    init,
    syncHUD,
    resetTouches,
    setEnabled,
    toggleManual,
    isActive: () => !!enabled,
    getMoveInput: () => ({ ...moveState }),
    getLastTouchTime: () => lastTouchTs,
    getCurrentContextMode: () => currentContextMode
  };
})();
