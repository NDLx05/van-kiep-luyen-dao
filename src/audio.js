window.Audio8Bit = (() => {
  const STORAGE_KEY = "vkld_audio_v1";
  let ctx = null;
  let noiseBuffer = null;
  let bgmTimer = null;
  let stepIdx = 0;
  let combatMode = false;
  let bossMode = false;
  let currentBiome = "wood";
  let playingBgm = false;

  let settings = {
    muted: false,
    bgmMuted: false,
    sfxMuted: false,
    bgmVol: 0.35,
    sfxVol: 0.55
  };
  let recentSfx = [];
  const lastSfxTime = {};
  const JITTER_SFX = new Set(["slash", "thrust", "slam", "hit", "hitstop", "crit", "clang", "sword_qi", "dash"]);

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      settings.muted = !!saved.muted;
      settings.bgmMuted = !!saved.bgmMuted;
      settings.sfxMuted = !!saved.sfxMuted;
      if (typeof saved.bgmVol === "number") settings.bgmVol = Math.max(0, Math.min(1, saved.bgmVol));
      if (typeof saved.sfxVol === "number") settings.sfxVol = Math.max(0, Math.min(1, saved.sfxVol));
    }
  } catch {}

  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {}
  }

  let hwUnlocked = false;
  let pitchMul = 1.0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const sr = ctx.sampleRate;
      noiseBuffer = ctx.createBuffer(1, sr * 0.5, sr);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended" && (typeof document === "undefined" || !document.hidden)) {
      ctx.resume().catch(() => {});
    }
    if (!hwUnlocked && ctx) {
      try {
        const silent = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        if (ctx.state === "running") hwUnlocked = true;
      } catch {}
    }
    return ctx;
  }

  function handleFirstGestureUnlock() {
    const ac = ensureCtx();
    if (ac && ac.state === "running") {
      hwUnlocked = true;
      window.removeEventListener("touchstart", handleFirstGestureUnlock, true);
      window.removeEventListener("touchend", handleFirstGestureUnlock, true);
      window.removeEventListener("pointerdown", handleFirstGestureUnlock, true);
      window.removeEventListener("keydown", handleFirstGestureUnlock, true);
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("touchstart", handleFirstGestureUnlock, { capture: true, passive: true });
    window.addEventListener("touchend", handleFirstGestureUnlock, { capture: true, passive: true });
    window.addEventListener("pointerdown", handleFirstGestureUnlock, { capture: true, passive: true });
    window.addEventListener("keydown", handleFirstGestureUnlock, { capture: true, passive: true });
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        if (!ctx) return;
        if (document.hidden) {
          if (ctx.state === "running") ctx.suspend().catch(() => {});
        } else if (hwUnlocked && !settings.muted && ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
      });
    }
  }

  function isChannelMuted(isBgm) {
    if (settings.muted) return true;
    return isBgm ? !!settings.bgmMuted : !!settings.sfxMuted;
  }

  function tone(freq, dur, type = "square", vol = 0.25, slideTo = null, delay = 0, isBgm = false) {
    if (isChannelMuted(isBgm)) return;
    const scaleVol = isBgm ? settings.bgmVol : settings.sfxVol;
    if (scaleVol <= 0.001) return;
    const ac = ensureCtx();
    if (!ac) return;

    const mul = isBgm ? 1.0 : pitchMul;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq * mul), t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo * mul), t0 + dur);
    }

    const peak = Math.min(0.42, vol * scaleVol);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol = 0.22, bandFreq = 900, delay = 0, isBgm = false) {
    if (isChannelMuted(isBgm)) return;
    const scaleVol = isBgm ? settings.bgmVol : settings.sfxVol;
    if (scaleVol <= 0.001) return;
    const ac = ensureCtx();
    if (!ac || !noiseBuffer) return;

    const mul = isBgm ? 1.0 : pitchMul;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(Math.max(80, bandFreq * mul), t0);
    filter.Q.setValueAtTime(1.4, t0);

    const gain = ac.createGain();
    const peak = Math.min(0.45, vol * scaleVol);
    gain.gain.setValueAtTime(peak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // 7 Giai điệu Ngũ Cung Cổ Phong 32 Nhịp (Làng + 4 Vùng + Phòng Thử Nghiệm + Vấn Đạo Đài)
  const BIOME_THEMES = {
    village: {
      leadWave: "triangle",
      bassWave: "sine",
      tempoMs: 275,
      melody: [
        523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 440, 523.25, 587.33, 0, 523.25, 0,
        659.25, 0, 783.99, 880, 783.99, 659.25, 587.33, 0, 523.25, 587.33, 659.25, 523.25, 440, 392, 523.25, 0
      ],
      bass: [
        130.81, 0, 196, 0, 164.81, 0, 196, 0, 130.81, 0, 146.83, 0, 130.81, 0, 196, 0,
        164.81, 0, 220, 0, 196, 0, 146.83, 0, 130.81, 0, 164.81, 0, 146.83, 196, 130.81, 0
      ]
    },
    wood: {
      leadWave: "triangle",
      bassWave: "square",
      tempoMs: 240,
      melody: [
        440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 440, 392, 329.63, 0, 392, 440, 0, 0,
        523.25, 587.33, 659.25, 783.99, 659.25, 0, 587.33, 523.25, 440, 0, 523.25, 392, 329.63, 392, 440, 0
      ],
      bass: [
        110, 0, 164.81, 0, 130.81, 0, 196, 0, 110, 0, 146.83, 0, 110, 0, 164.81, 0,
        130.81, 0, 196, 0, 164.81, 0, 146.83, 0, 110, 0, 130.81, 0, 98, 130.81, 110, 0
      ]
    },
    ice: {
      leadWave: "sine",
      bassWave: "triangle",
      tempoMs: 265,
      melody: [
        659.25, 0, 783.99, 880, 1046.5, 0, 880, 783.99, 659.25, 0, 587.33, 523.25, 587.33, 0, 0, 0,
        783.99, 0, 1046.5, 1174.66, 1046.5, 880, 783.99, 0, 659.25, 587.33, 523.25, 659.25, 587.33, 523.25, 440, 0
      ],
      bass: [
        164.81, 0, 220, 0, 196, 0, 261.63, 0, 164.81, 0, 146.83, 0, 130.81, 0, 0, 0,
        196, 0, 261.63, 0, 220, 0, 196, 0, 164.81, 0, 130.81, 0, 146.83, 0, 110, 0
      ]
    },
    fire: {
      leadWave: "sawtooth",
      bassWave: "square",
      tempoMs: 205,
      melody: [
        293.66, 349.23, 440, 0, 392, 349.23, 293.66, 261.63, 349.23, 440, 523.25, 440, 392, 349.23, 293.66, 0,
        440, 523.25, 587.33, 0, 523.25, 440, 392, 349.23, 440, 392, 349.23, 293.66, 261.63, 293.66, 349.23, 0
      ],
      bass: [
        73.42, 73.42, 0, 110, 87.31, 0, 98, 0, 73.42, 73.42, 0, 130.81, 98, 87.31, 73.42, 0,
        110, 110, 0, 146.83, 130.81, 0, 98, 87.31, 73.42, 0, 87.31, 98, 65.41, 73.42, 73.42, 0
      ]
    },
    thunder: {
      leadWave: "square",
      bassWave: "triangle",
      tempoMs: 195,
      melody: [
        493.88, 587.33, 739.99, 0, 659.25, 739.99, 880, 0, 987.77, 880, 739.99, 659.25, 587.33, 0, 493.88, 0,
        739.99, 880, 987.77, 1174.66, 987.77, 880, 739.99, 0, 659.25, 739.99, 587.33, 493.88, 440, 493.88, 587.33, 0
      ],
      bass: [
        123.47, 0, 185.00, 0, 146.83, 0, 220, 0, 123.47, 0, 164.81, 0, 146.83, 123.47, 0, 0,
        185.00, 0, 246.94, 0, 220, 0, 185.00, 0, 164.81, 0, 146.83, 0, 110, 123.47, 146.83, 0
      ]
    },
    sandbox: {
      leadWave: "triangle",
      bassWave: "sine",
      tempoMs: 260,
      melody: [
        587.33, 0, 659.25, 783.99, 880, 0, 783.99, 659.25, 587.33, 523.25, 440, 0, 523.25, 587.33, 0, 0,
        783.99, 0, 880, 1046.5, 880, 783.99, 659.25, 0, 587.33, 659.25, 523.25, 440, 392, 440, 587.33, 0
      ],
      bass: [
        146.83, 0, 220, 0, 196, 0, 220, 0, 146.83, 0, 130.81, 0, 146.83, 0, 220, 0,
        196, 0, 261.63, 0, 220, 0, 164.81, 0, 146.83, 0, 130.81, 0, 110, 130.81, 146.83, 0
      ]
    },
    trial: {
      leadWave: "square",
      bassWave: "sawtooth",
      tempoMs: 175,
      melody: [
        440, 523.25, 659.25, 880, 783.99, 659.25, 587.33, 659.25, 440, 523.25, 587.33, 783.99, 659.25, 587.33, 523.25, 440,
        587.33, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33, 659.25, 783.99, 880, 659.25, 587.33, 523.25, 440, 0
      ],
      bass: [
        110, 110, 164.81, 110, 146.83, 146.83, 130.81, 196, 110, 110, 146.83, 196, 164.81, 146.83, 130.81, 110,
        146.83, 146.83, 196, 220, 164.81, 164.81, 130.81, 146.83, 164.81, 196, 220, 164.81, 146.83, 130.81, 110, 98
      ]
    }
  };

  const COMBAT_MELODY = [
    440, 523.25, 659.25, 440, 587.33, 523.25, 392, 440,
    659.25, 783.99, 880, 659.25, 587.33, 659.25, 523.25, 392,
    523.25, 587.33, 783.99, 659.25, 880, 783.99, 659.25, 523.25,
    587.33, 659.25, 523.25, 440, 392, 440, 523.25, 0
  ];
  const COMBAT_BASS = [
    110, 110, 164.81, 110, 130.81, 130.81, 146.83, 196,
    164.81, 164.81, 220, 164.81, 146.83, 130.81, 110, 98
  ];

  const BOSS_MELODY = [
    440, 466.16, 587.33, 440, 659.25, 587.33, 466.16, 440,
    698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 880, 659.25,
    880, 932.33, 880, 783.99, 698.46, 659.25, 587.33, 523.25,
    587.33, 466.16, 523.25, 587.33, 659.25, 587.33, 440, 0
  ];
  const BOSS_BASS = [
    110, 110, 116.54, 110, 146.83, 130.81, 116.54, 98,
    146.83, 146.83, 164.81, 130.81, 116.54, 130.81, 110, 87.31
  ];

  function currentIntervalMs() {
    if (bossMode) return 140;
    if (combatMode) return 165;
    return (BIOME_THEMES[currentBiome] || BIOME_THEMES.wood).tempoMs;
  }

  function rescheduleBgm() {
    if (!playingBgm) return;
    if (bgmTimer) clearInterval(bgmTimer);
    bgmTimer = setInterval(tickBgm, currentIntervalMs());
  }

  function tickBgm() {
    if (!playingBgm || isChannelMuted(true) || settings.bgmVol <= 0.001) return;
    if (!ctx || ctx.state !== "running") return;

    if (bossMode) {
      const m = BOSS_MELODY[stepIdx % BOSS_MELODY.length];
      const b = BOSS_BASS[stepIdx % BOSS_BASS.length];
      if (m) tone(m, 0.12, "sawtooth", 0.14, null, 0, true);
      if (b) tone(b, 0.13, "square", 0.17, null, 0, true);
      if (stepIdx % 2 === 0) noise(0.05, 0.10, stepIdx % 4 === 0 ? 190 : 2800, 0, true);
    } else if (combatMode) {
      const m = COMBAT_MELODY[stepIdx % COMBAT_MELODY.length];
      const b = COMBAT_BASS[stepIdx % COMBAT_BASS.length];
      if (m) tone(m, 0.13, "square", 0.12, null, 0, true);
      if (b) tone(b, 0.15, "triangle", 0.18, null, 0, true);
      if (stepIdx % 2 === 0) noise(0.05, 0.08, stepIdx % 4 === 0 ? 180 : 2400, 0, true);
    } else {
      const th = BIOME_THEMES[currentBiome] || BIOME_THEMES.wood;
      const m = th.melody[stepIdx % th.melody.length];
      const b = th.bass[stepIdx % th.bass.length];
      const leadVol = currentBiome === "fire" ? 0.09 : ((currentBiome === "thunder" || currentBiome === "trial") ? 0.10 : 0.14);
      if (m) tone(m, 0.22, th.leadWave, leadVol, null, 0, true);
      if (b) tone(b, 0.25, th.bassWave, 0.08, null, 0, true);
      if ((currentBiome === "fire" || currentBiome === "trial") && stepIdx % 4 === 0) noise(0.08, 0.05, 220, 0, true);
    }
    stepIdx++;
  }

  function startBgm() {
    ensureCtx();
    playingBgm = true;
    rescheduleBgm();
  }

  function stopBgm() {
    playingBgm = false;
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function setCombatMode(flag) {
    const next = !!flag;
    if (combatMode === next) return;
    combatMode = next;
    rescheduleBgm();
  }

  function setBossMode(flag) {
    const next = !!flag;
    if (bossMode === next) return;
    bossMode = next;
    rescheduleBgm();
  }

  function setBiome(biomeId) {
    if (!biomeId || !BIOME_THEMES[biomeId] || currentBiome === biomeId) return;
    currentBiome = biomeId;
    if (!combatMode && !bossMode) rescheduleBgm();
  }

  function playWeatherAmbience(weatherType) {
    if (isChannelMuted(true) || !weatherType) return;
    if (weatherType === "rain" || weatherType === "spirit_rain") {
      noise(0.07, 0.06, 2600, 0, true);
    } else if (weatherType === "blizzard") {
      noise(0.18, 0.07, 1150, 0, true);
    } else if (weatherType === "magma_surge") {
      noise(0.14, 0.05, 280, 0, true);
    } else if (weatherType === "thunder_storm") {
      noise(0.10, 0.06, 1900, 0, true);
    }
  }

  function play(name) {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (name !== "ui_click" && lastSfxTime[name] && now - lastSfxTime[name] < 35) return;
    lastSfxTime[name] = now;

    recentSfx.push(name);
    if (recentSfx.length > 32) recentSfx.shift();
    if (isChannelMuted(false)) return;
    ensureCtx();
    pitchMul = JITTER_SFX.has(name) ? (0.94 + Math.random() * 0.12) : 1.0;

    switch (name) {
      // 1. Ba thế đánh + Nhịp 3 Tam Thức + Tam Tài + Lướt Phản Kích + Kiếm Khí
      case "slash":
        noise(0.09, 0.25, 1650);
        tone(360, 0.09, "sawtooth", 0.19, 145);
        break;
      case "thrust":
        tone(520, 0.11, "square", 0.22, 990);
        noise(0.07, 0.18, 2600);
        break;
      case "slam":
        tone(175, 0.19, "square", 0.30, 50);
        noise(0.17, 0.33, 310);
        break;
      case "combo3":
        tone(440, 0.09, "square", 0.26, 880);
        tone(659.25, 0.14, "sawtooth", 0.24, 220, 0.04);
        noise(0.12, 0.26, 1400, 0.02);
        break;
      case "tam_tai":
        [523.25, 659.25, 987.77].forEach((f, i) => tone(f, 0.13, "square", 0.27, f * 1.18, i * 0.04));
        noise(0.14, 0.28, 1800, 0.02);
        break;
      case "dash":
        noise(0.11, 0.20, 1950);
        tone(280, 0.10, "triangle", 0.19, 540);
        break;
      case "perfect_dodge":
        tone(659.25, 0.08, "square", 0.26, 1318.5);
        tone(987.77, 0.14, "triangle", 0.24, 1567.98, 0.05);
        break;
      case "sword_qi":
        tone(740, 0.10, "square", 0.19, 1240);
        noise(0.06, 0.15, 3000);
        break;

      // 2. Hitstop trúng mục tiêu / Phá giáp / Dội giáp / Băng Xà Choáng
      case "hitstop":
      case "hit":
        tone(220, 0.075, "square", 0.26, 88);
        noise(0.06, 0.24, 820);
        break;
      case "crit":
        tone(587.33, 0.08, "square", 0.27, 880);
        tone(880, 0.12, "square", 0.25, 1175, 0.045);
        noise(0.05, 0.20, 1400);
        break;
      case "clang":
        tone(820, 0.09, "square", 0.22, 620);
        tone(1140, 0.07, "triangle", 0.18, 920, 0.02);
        break;
      case "serpent_stun":
        tone(320, 0.14, "square", 0.26, 110);
        tone(480, 0.10, "triangle", 0.20, 240, 0.06);
        break;
      case "hurt":
        tone(190, 0.16, "sawtooth", 0.28, 72);
        noise(0.10, 0.24, 450);
        break;

      // 3. Cắm / Thu hồi Trận Kỳ & Dị Tượng Trận Pháp
      case "flag_plant":
        tone(392, 0.07, "square", 0.21, 587.33);
        tone(587.33, 0.08, "triangle", 0.16, 783.99, 0.04);
        break;
      case "flag_recall":
        tone(659.25, 0.07, "triangle", 0.20, 440);
        tone(523.25, 0.08, "square", 0.16, 349.23, 0.04);
        break;
      case "array_form":
        tone(440, 0.12, "triangle", 0.22);
        tone(554.37, 0.14, "triangle", 0.22, null, 0.06);
        tone(659.25, 0.20, "square", 0.20, null, 0.12);
        break;
      case "anomaly":
        tone(523.25, 0.10, "square", 0.22, 783.99);
        noise(0.12, 0.22, 1800, 0.02);
        break;

      // 4. Lò Luyện Khí & Cảnh báo Lò quá nhiệt
      case "forge_start":
        tone(146.83, 0.18, "sawtooth", 0.24, 293.66);
        noise(0.18, 0.20, 600, 0.05);
        break;
      case "forge_overheat_warn":
        tone(880, 0.09, "square", 0.25, 740);
        tone(987.77, 0.11, "square", 0.26, 659.25, 0.11);
        break;
      case "forge_suppress":
        noise(0.22, 0.28, 2800);
        tone(660, 0.14, "triangle", 0.18, 330);
        break;
      case "forge_done":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, "square", 0.24, null, i * 0.08));
        break;
      case "forge_boom":
        noise(0.38, 0.40, 220);
        tone(120, 0.32, "sawtooth", 0.32, 38);
        break;

      // 5. Kỹ năng chủ động Pháp Bảo & Đại Chiêu Vạn Kiếm Quy Tông [V]
      case "skill_wood":
        tone(293.66, 0.14, "triangle", 0.25, 587.33);
        tone(440, 0.18, "square", 0.20, 659.25, 0.06);
        noise(0.14, 0.18, 1200, 0.03);
        break;
      case "skill_ice":
        [659.25, 880, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.12, "triangle", 0.24, null, i * 0.04));
        noise(0.16, 0.22, 3200, 0.02);
        break;
      case "skill_fire":
        noise(0.30, 0.38, 340);
        tone(160, 0.26, "sawtooth", 0.32, 48);
        tone(320, 0.16, "square", 0.22, 95, 0.05);
        break;
      case "skill_thunder":
        noise(0.18, 0.32, 2400);
        tone(1174.66, 0.09, "square", 0.28, 293.66);
        tone(987.77, 0.11, "sawtooth", 0.25, 220, 0.07);
        break;
      case "skill_qi":
        tone(440, 0.12, "square", 0.22, 880);
        noise(0.10, 0.20, 1800);
        break;
      case "ultimate_vankiem":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          tone(f, 0.16, "square", 0.27, f * 1.15, i * 0.065);
        });
        noise(0.28, 0.30, 2200, 0.05);
        break;
      case "skill_fail":
        tone(200, 0.08, "sawtooth", 0.18, 140);
        break;

      // 6. Xung huyệt Kinh Mạch, Đột Phá, Vấn Đạo Đài & Đắc Đạo Phi Thăng
      case "pulse_ok":
        tone(587.33, 0.09, "square", 0.24, 880);
        tone(880, 0.08, "triangle", 0.18, 1046.5, 0.05);
        break;
      case "pulse_gold":
        [659.25, 880, 1174.66].forEach((f, i) => tone(f, 0.10, "square", 0.25, null, i * 0.04));
        break;
      case "pulse_fail":
        tone(185, 0.18, "sawtooth", 0.28, 88);
        noise(0.08, 0.20, 420);
        break;
      case "tamma_spawn":
        [220, 207.65, 196, 146.83].forEach((f, i) => tone(f, 0.16, "sawtooth", 0.26, null, i * 0.09));
        break;
      case "trial_horn":
        tone(220, 0.22, "sawtooth", 0.26, 330);
        tone(440, 0.26, "square", 0.22, 587.33, 0.09);
        break;
      case "heaven_drop":
        [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.14, "triangle", 0.26, null, i * 0.05));
        break;
      case "breakthrough":
        [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, 0.20, "square", 0.26, null, i * 0.08));
        break;
      case "ascension":
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          tone(f, 0.24, "square", 0.27, null, i * 0.09);
          tone(f * 0.5, 0.24, "triangle", 0.20, null, i * 0.09);
        });
        break;

      // 7. Tương tác Thế giới, Cổ Mộ & Đạo Quả
      case "ginseng_pluck":
      case "harvest":
        tone(523.25, 0.08, "triangle", 0.22);
        tone(659.25, 0.11, "triangle", 0.22, 880, 0.05);
        break;
      case "pickup":
        tone(659.25, 0.06, "square", 0.18, 880);
        break;
      case "tomb_hit":
        tone(310, 0.09, "square", 0.22, 460);
        break;
      case "tomb_counter":
        tone(440, 0.12, "sawtooth", 0.24, 220);
        noise(0.12, 0.22, 1100);
        break;
      case "tomb_open":
        [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.18, "triangle", 0.26, null, i * 0.09));
        break;
      case "reincarnate":
        [523.25, 392, 329.63, 261.63].forEach((f, i) => tone(f, 0.20, "triangle", 0.24, null, i * 0.10));
        break;
      case "quest_done":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.11, "triangle", 0.23, null, i * 0.055));
        break;
      case "refine_up":
        tone(880, 0.08, "square", 0.24, 1318.5);
        tone(1174.66, 0.14, "triangle", 0.22, 1567.98, 0.05);
        noise(0.08, 0.18, 2600);
        break;
      case "talent_up":
      case "craft":
        tone(440, 0.08, "triangle", 0.22);
        tone(659.25, 0.12, "square", 0.20, 880, 0.07);
        break;
      case "pause":
        tone(440, 0.06, "square", 0.16);
        tone(330, 0.08, "square", 0.16, null, 0.05);
        break;
      case "portal":
        [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.11, "triangle", 0.22, f * 1.08, i * 0.04));
        break;
      case "heal_shrine":
        tone(523.25, 0.12, "triangle", 0.20, 659.25);
        tone(783.99, 0.18, "sine", 0.18, 1046.5, 0.06);
        break;
      case "ui_click":
      default:
        pitchMul = 1.0;
        tone(620, 0.045, "square", 0.15);
        break;
    }
    pitchMul = 1.0;
  }

  function playFootstep(biomeId = "village", isRun = false, isGlide = false) {
    if (settings.muted || settings.sfxMuted || settings.sfxVol <= 0.01) return;
    if (!ctx || ctx.state !== "running") return;
    pitchMul = 0.93 + Math.random() * 0.14;
    const vol = isRun ? 0.068 : 0.046;
    if (isGlide) {
      tone(520, 0.055, "sine", vol * 0.72, 690);
      noise(0.05, vol * 0.65, 2400);
      pitchMul = 1.0;
      return;
    }
    switch (biomeId) {
      case "ice":
        noise(0.038, vol * 0.95, 2900);
        tone(960, 0.024, "sine", vol * 0.42, 720);
        break;
      case "wood":
        noise(0.042, vol * 0.85, 1150);
        tone(145, 0.028, "triangle", vol * 0.55, 98);
        break;
      case "fire":
        noise(0.038, vol * 0.95, 1650);
        tone(130, 0.03, "square", vol * 0.38, 86);
        break;
      case "thunder":
        noise(0.032, vol * 0.9, 2250);
        tone(240, 0.024, "triangle", vol * 0.48, 170);
        break;
      default:
        tone(178, 0.028, "triangle", vol * 0.78, 118);
        noise(0.024, vol * 0.55, 920);
        break;
    }
    pitchMul = 1.0;
  }

  return {
    unlock: ensureCtx,
    getContextState: () => (ctx ? ctx.state : "uninitialized"),
    BIOME_THEMES,
    play,
    playFootstep,
    startBgm,
    stopBgm,
    setCombatMode,
    setBossMode,
    setBiome,
    playWeatherAmbience,
    getSettings: () => ({ ...settings }),
    getRecentSfx: () => [...recentSfx],
    clearRecentSfx() { recentSfx = []; },
    setMuted(m) {
      settings.muted = !!m;
      saveSettings();
    },
    toggleMute() {
      settings.muted = !settings.muted;
      saveSettings();
      return settings.muted;
    },
    setBgmMuted(m) {
      settings.bgmMuted = !!m;
      saveSettings();
      return settings.bgmMuted;
    },
    toggleBgmMute() {
      settings.bgmMuted = !settings.bgmMuted;
      saveSettings();
      return settings.bgmMuted;
    },
    setSfxMuted(m) {
      settings.sfxMuted = !!m;
      saveSettings();
      return settings.sfxMuted;
    },
    toggleSfxMute() {
      settings.sfxMuted = !settings.sfxMuted;
      saveSettings();
      return settings.sfxMuted;
    },
    setBgmVolume(v) {
      settings.bgmVol = Math.max(0, Math.min(1, v));
      saveSettings();
    },
    setSfxVolume(v) {
      settings.sfxVol = Math.max(0, Math.min(1, v));
      saveSettings();
    }
  };
})();
