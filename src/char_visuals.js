// ============================================================================
// src/char_visuals.js — Bộ Dựng Nhân Vật Pixel-Art 16-Bit Chi Tiết Cao (96×96)
// Tỷ lệ Bán-Chibi 1:2.5 • 8 Khung Hình Mượt / Động Tác • Vật Lý Tà Áo & Tóc Bay
// Tùy Biến Đa Lớp: Ngoại Hình + Trang Phục + Phụ Kiện + Tam Thức Biến Chiêu + Kiếm Quyết
// ============================================================================
window.CharVisuals = (() => {
  const CELL = 96; // Lưới pixel gốc 96×96 chi tiết cao
  const COLS = 8;  // 8 khung hình mượt cho mỗi hành động

  const ROWS = {
    IDLE_DOWN: 0,
    IDLE_UP: 1,
    IDLE_SIDE: 2,
    WALK_DOWN: 3,
    WALK_UP: 4,
    WALK_SIDE: 5,
    RUN_DOWN: 6,
    RUN_UP: 7,
    RUN_SIDE: 8,
    SLASH1_DOWN: 9,
    SLASH1_UP: 10,
    SLASH1_SIDE: 11,
    SLASH2_DOWN: 12,
    SLASH2_UP: 13,
    SLASH2_SIDE: 14,
    SLASH3_DOWN: 15,
    SLASH3_UP: 16,
    SLASH3_SIDE: 17,
    THRUST_DOWN: 18,
    THRUST_UP: 19,
    THRUST_SIDE: 20,
    SLAM_DOWN: 21,
    SLAM_UP: 22,
    SLAM_SIDE: 23,
    DASH_DOWN: 24,
    DASH_UP: 25,
    DASH_SIDE: 26,
    MEDITATE: 27,
    CAST_DOWN: 28,
    CAST_UP: 29,
    CAST_SIDE: 30,
    HURT: 31
  };
  const TOTAL_ROWS = 32;

  const sheetCache = new Map();
  const MAX_CACHED_SHEETS = 36;

  const DEFAULT_APPEARANCE = {
    faceStyle: "auto",     // auto | m4_cold | m5_hero | f2_cute | f3_noble
    skinTone: "natural",   // natural | jade | bronze
    hairStyle: "dao_bun",  // dao_bun | long_flow | high_tail | twin_grace
    markStyle: "auto",     // auto | none | chusa | lotus | thunder | sun
    sleeveStyle: "auto",   // auto | martial | wide
    hatMode: "auto",       // auto | crown | headband | bamboo | none
    backGear: "auto",      // auto | cape | ribbon | bamboo_back | none
    hipGear: "auto",       // auto | jade | gourd | scabbard | all | none
    setTheme: null,        // null | wanderer | wood | ice | fire | thunder
    fullSet6: false
  };

  // 4 Khuôn Mặt Chính Thức Đã Chốt Duyệt (2 Nam Tu + 2 Nữ Tu)
  const FACE_PRESETS = {
    // 2 Mẫu Nam Tu Chính Thức
    m4_cold:   { id: "m4_cold",   gender: "male",   label: "Lãnh Tuấn Tiên Quân", shape: "sleek",       eye: "phoenix", brow: "long",  irisDark: "#2a3654", irisGlow: "#8ab6f0", mouth: "calm",        blush: null,      lash: false },
    m5_hero:   { id: "m5_hero",   gender: "male",   label: "Hào Hiệp Phong Trần", shape: "square_soft", eye: "hero",    brow: "thick", irisDark: "#4f3618", irisGlow: "#d9ad43", mouth: "firm",        blush: null,      lash: false },

    // 2 Mẫu Nữ Tu Chính Thức
    f2_cute:   { id: "f2_cute",   gender: "female", label: "Tiểu Sư Muội",        shape: "chibi",       eye: "chibi",   brow: "high",  irisDark: "#6e223d", irisGlow: "#ff82a9", mouth: "sweet_smile", blush: "#f7949c", lash: true },
    f3_noble:  { id: "f3_noble",  gender: "female", label: "Khuê Các Thục Nữ",    shape: "oval",        eye: "noble",   brow: "arch",  irisDark: "#1b315e", irisGlow: "#5ca0f2", mouth: "vermilion",   blush: "#ebaba6", lash: true }
  };

  const OPTIONS_META = {
    faceStyle: [
      { id: "auto", label: "Mặt Mặc Định" },
      ...Object.values(FACE_PRESETS).map(f => ({ id: f.id, label: f.label, gender: f.gender }))
    ],
    skinTone: [
      { id: "natural", label: "Da Tự Nhiên" },
      { id: "jade", label: "Da Bạch Ngọc" },
      { id: "bronze", label: "Da Phong Trần" }
    ],
    hairStyle: [
      { id: "dao_bun", label: "Đạo Kế Gọn" },
      { id: "long_flow", label: "Tóc Dài Tiêu Sái" },
      { id: "high_tail", label: "Đuôi Ngựa Hiệp Khách" },
      { id: "twin_grace", label: "Phi Tiên Vân Kế" }
    ],
    markStyle: [
      { id: "auto", label: "Ấn Ký Theo Cảnh" },
      { id: "chusa", label: "Chu Sa Đỏ" },
      { id: "lotus", label: "Thanh Liên Ấn" },
      { id: "thunder", label: "Tử Lôi Ấn" },
      { id: "sun", label: "Kim Nhật Ấn" },
      { id: "none", label: "Ẩn Ấn Ký" }
    ],
    sleeveStyle: [
      { id: "auto", label: "Tay Áo Theo Cảnh" },
      { id: "martial", label: "Hộ Uyển Kiếm Khách" },
      { id: "wide", label: "Đạo Bào Tay Rộng" }
    ],
    hatMode: [
      { id: "auto", label: "Mão Quan Theo Cảnh" },
      { id: "crown", label: "Kim Quan / Trâm Ngọc" },
      { id: "headband", label: "Băng Trán Hiệp Khách" },
      { id: "bamboo", label: "Đội Nón Lá Trúc" },
      { id: "none", label: "Đầu Trần" }
    ],
    backGear: [
      { id: "auto", label: "Lưng Theo Cảnh" },
      { id: "cape", label: "Áo Choàng Hiệp Khách" },
      { id: "ribbon", label: "Dải Lụa Hỗn Nguyên" },
      { id: "bamboo_back", label: "Nón Lá Đeo Lưng" },
      { id: "none", label: "Lưng Trống" }
    ],
    hipGear: [
      { id: "auto", label: "Hông Theo Cảnh" },
      { id: "jade", label: "Ngọc Bội Tua Rua" },
      { id: "gourd", label: "Hồ Lô Linh Đan" },
      { id: "scabbard", label: "Vỏ Kiếm Đeo Hông" },
      { id: "all", label: "Đủ Bộ Hông" },
      { id: "none", label: "Hông Trống" }
    ]
  };

  const SKIN_RAMPS = {
    natural: { hi: "#f5d7bc", base: "#e3bc9a", sh: "#bd916e", deep: "#946b4d" },
    jade:    { hi: "#fff2e8", base: "#f5ded0", sh: "#d4b29e", deep: "#a8836f" },
    bronze:  { hi: "#e3b994", base: "#c9986e", sh: "#9e6f4a", deep: "#785032" }
  };

  const REALM_PALETTES = [
    // 0: Luyện Khí — Áo Vải Tán Tu
    {
      id: 0,
      robeName: "Áo Vải Tán Tu",
      clothHi: "#6d7787", cloth: "#525a69", clothFem: "#59667a", clothSh: "#39404d", clothDeep: "#252a33",
      inner: "#ded5c3", innerSh: "#b5ab96",
      trim: "#8b93a1", trimHi: "#aeb6c4",
      sash: "#6e5236", sashHi: "#8c6b48",
      bracer: "#453a30", pants: "#3d3a35", boots: "#2b2520", bootTrim: "#574b3f",
      cape: "#474f5c", capeSh: "#2f3540",
      pendant: "#3dd6c8",
      auraMain: "#8fd9d2", auraSub: "#e8e0cc"
    },
    // 1: Trúc Cơ — Thanh Ngọc Đạo Bào
    {
      id: 1,
      robeName: "Thanh Ngọc Đạo Bào",
      clothHi: "#369994", cloth: "#247874", clothFem: "#298a85", clothSh: "#175451", clothDeep: "#0e3836",
      inner: "#f2ece0", innerSh: "#cfc5b2",
      trim: "#72ebdd", trimHi: "#b8fff6",
      sash: "#cfa648", sashHi: "#f0cc75",
      bracer: "#1c5956", pants: "#203b3a", boots: "#1c302f", bootTrim: "#5ad4c7",
      cape: "#1e6360", capeSh: "#124240",
      pendant: "#45f0df",
      auraMain: "#3de0cf", auraSub: "#a8fff5"
    },
    // 2: Kim Đan — Huyền Kim Pháp Bào
    {
      id: 2,
      robeName: "Huyền Kim Pháp Bào",
      clothHi: "#463a61", cloth: "#302645", clothFem: "#3d2952", clothSh: "#1f182e", clothDeep: "#130e1d",
      inner: "#f7efe0", innerSh: "#d6cbb4",
      trim: "#e8b023", trimHi: "#ffe47a",
      sash: "#d99b1e", sashHi: "#ffd647",
      bracer: "#2b213d", pants: "#221b30", boots: "#1c1529", bootTrim: "#e8b023",
      cape: "#3b234a", capeSh: "#23132e",
      pendant: "#ffef99",
      auraMain: "#f5be2e", auraSub: "#fff1a8"
    },
    // 3: Nguyên Anh — Tử Kim Tiên Y
    {
      id: 3,
      robeName: "Tử Kim Tiên Y",
      clothHi: "#6e3aa6", cloth: "#512680", clothFem: "#642d94", clothSh: "#351657", clothDeep: "#210c38",
      inner: "#faf6ed", innerSh: "#dcd3c1",
      trim: "#ffd647", trimHi: "#fff5b8",
      sash: "#e6b830", sashHi: "#fff099",
      bracer: "#421d6b", pants: "#2b1545", boots: "#231038", bootTrim: "#ffd647",
      cape: "#f0e9da", capeSh: "#c9bfa9", ribbon: "#f7f2e6",
      pendant: "#c678ff",
      auraMain: "#b85cff", auraSub: "#ffd647"
    },
    // 4: Hóa Thần (Bán Tiên) — Bạch Kim Thần Bào
    {
      id: 4,
      robeName: "Bạch Kim Thần Bào",
      clothHi: "#ffffff", cloth: "#f2ede2", clothFem: "#f7f2eb", clothSh: "#cfc6b4", clothDeep: "#a69c88",
      inner: "#ffffff", innerSh: "#dcecf2",
      trim: "#ffd647", trimHi: "#fff9cc",
      sash: "#3dc8f0", sashHi: "#99f3ff",
      bracer: "#dfd7c5", pants: "#d9d1c0", boots: "#4a4237", bootTrim: "#ffd647",
      cape: "#e3faff", capeSh: "#9be2f2", ribbon: "#8cf4ff",
      pendant: "#7df9ff",
      auraMain: "#ffd647", auraSub: "#7df9ff"
    }
  ];

  // Bảng Màu Nhuộm Đạo Bào Theo 5 Bộ Trang Bị Chủ Đề (F26)
  const SET_PALETTES = {
    wanderer: {
      robeName: "Tiêu Dao Hành Y",
      clothHi: "#3ba89a", cloth: "#247d72", clothFem: "#2a8f82", clothSh: "#16544c", clothDeep: "#0d3631",
      inner: "#f2ede0", innerSh: "#cfc4ae",
      trim: "#e0ab38", trimHi: "#ffe28a",
      sash: "#9e6f2b", sashHi: "#cf9944",
      bracer: "#364f49", pants: "#243834", boots: "#26211a", bootTrim: "#d99b26",
      cape: "#2d6b61", capeSh: "#19423c", ribbon: "#8ff2df",
      pendant: "#45f0df",
      auraMain: "#2ec4b6", auraSub: "#ffd647"
    },
    wood: {
      robeName: "Cổ Mộc Sinh Cơ Bào",
      clothHi: "#3ea84f", cloth: "#287d36", clothFem: "#2f8f3f", clothSh: "#195423", clothDeep: "#0e3615",
      inner: "#eef7e6", innerSh: "#c2dbb0",
      trim: "#b8f279", trimHi: "#e5ffc4",
      sash: "#b88c28", sashHi: "#e6be53",
      bracer: "#234d28", pants: "#1c3820", boots: "#242b1d", bootTrim: "#87d95b",
      cape: "#23692e", capeSh: "#13421b", ribbon: "#a7f08e",
      pendant: "#6ef07a",
      auraMain: "#46d95b", auraSub: "#d6f799"
    },
    ice: {
      robeName: "Băng Tuyết Tiên Y",
      clothHi: "#4cc3f7", cloth: "#248fc4", clothFem: "#2da0d9", clothSh: "#165d82", clothDeep: "#0c3a54",
      inner: "#f5fcff", innerSh: "#cde6f5",
      trim: "#b8f5ff", trimHi: "#ffffff",
      sash: "#4a6fa5", sashHi: "#8ec5ff",
      bracer: "#1a5575", pants: "#163a52", boots: "#152a3d", bootTrim: "#9eeeff",
      cape: "#d9f7ff", capeSh: "#8fd4ed", ribbon: "#c4f4ff",
      pendant: "#7df9ff",
      auraMain: "#5ee6ff", auraSub: "#ffffff"
    },
    fire: {
      robeName: "Xích Viêm Phần Thiên Giáp",
      clothHi: "#d93b26", cloth: "#9e2015", clothFem: "#b52619", clothSh: "#66110b", clothDeep: "#3d0804",
      inner: "#2e2220", innerSh: "#1c1412",
      trim: "#ffad29", trimHi: "#ffe875",
      sash: "#e67e17", sashHi: "#ffc44d",
      bracer: "#4a1914", pants: "#2b1614", boots: "#21110f", bootTrim: "#ff9924",
      cape: "#7a160e", capeSh: "#470a06", ribbon: "#ff7b29",
      pendant: "#ffd647",
      auraMain: "#ff681c", auraSub: "#ffd647"
    },
    thunder: {
      robeName: "Tử Tiêu Thần Lôi Giáp",
      clothHi: "#8c42e8", cloth: "#5d22ab", clothFem: "#6f2bc4", clothSh: "#3b1273", clothDeep: "#220847",
      inner: "#f5edff", innerSh: "#d1bdf0",
      trim: "#ffd647", trimHi: "#fff7b8",
      sash: "#cfa029", sashHi: "#ffe678",
      bracer: "#381566", pants: "#261047", boots: "#1d0b36", bootTrim: "#e09eff",
      cape: "#4a198c", capeSh: "#2b0c57", ribbon: "#e2b8ff",
      pendant: "#e89eff",
      auraMain: "#c26bff", auraSub: "#ffd647"
    }
  };

  const CORRUPTED_PALETTE = {
    robeName: "Huyết Ám Ma Bào",
    clothHi: "#4f173b", cloth: "#300c24", clothFem: "#3d0f2d", clothSh: "#1c0515", clothDeep: "#10020c",
    inner: "#631432", innerSh: "#3d091d",
    trim: "#f01c46", trimHi: "#ff6b88",
    sash: "#9e0e35", sashHi: "#ff2952",
    bracer: "#29081d", pants: "#1f0717", boots: "#170410", bootTrim: "#f01c46",
    cape: "#4a0b26", capeSh: "#260413", ribbon: "#d91642",
    pendant: "#ff2952",
    auraMain: "#ff1e42", auraSub: "#9b1dff"
  };

  function resolvePalette(realmIndex, corrupted, appearance) {
    if (corrupted) return CORRUPTED_PALETTE;
    const st = appearance?.setTheme;
    if (st && SET_PALETTES[st]) return SET_PALETTES[st];
    return REALM_PALETTES[realmIndex] || REALM_PALETTES[0];
  }

  function normalizeAppearance(app = null) {
    return { ...DEFAULT_APPEARANCE, ...(app || {}) };
  }

  function hexToRgb(hex) {
    const clean = (hex || "#ffffff").replace("#", "");
    const num = parseInt(clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function blendHex(hexA, hexB, t = 0.35) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    return `rgb(${Math.round(a.r + (b.r - a.r) * t)},${Math.round(a.g + (b.g - a.g) * t)},${Math.round(a.b + (b.b - a.b) * t)})`;
  }

  function getAgeFeatures(gender, ageTier, skinTone, corrupted) {
    if (corrupted) {
      return {
        skinHi: "#b89eae", skin: "#997f8f", skinSh: "#735a69",
        hairHi: ageTier === "elder" ? "#f5eaf7" : "#783b6e",
        hair: ageTier === "elder" ? "#d5bed9" : "#290e2e",
        hairSh: ageTier === "elder" ? "#9e84a3" : "#16051a",
        temple: "#b5489c",
        eyeIris: "#ff1e3c", eyePupil: "#fff0f3", brow: ageTier === "elder" ? "#e0cde3" : "#24081f"
      };
    }
    const baseSkin = SKIN_RAMPS[skinTone] || SKIN_RAMPS.natural;
    if (ageTier === "elder") {
      return {
        skinHi: baseSkin.hi, skin: baseSkin.base, skinSh: baseSkin.sh, jaw: "#594132",
        hairHi: "#ffffff", hair: "#e6e4dc", hairSh: "#b5b2a8", temple: "#ffffff",
        eyeIris: "#3de0cf", eyePupil: "#0e3b37", brow: "#ebe8e0"
      };
    }
    if (ageTier === "middle") {
      return {
        skinHi: baseSkin.hi, skin: baseSkin.base, skinSh: baseSkin.sh, jaw: "#594132",
        hairHi: "#876a52", hair: gender === "female" ? "#42312b" : "#4f3b2b", hairSh: "#241a13",
        temple: "#b0aaa0",
        eyeIris: "#3b281c", eyePupil: "#120d0a", brow: "#2e2118"
      };
    }
    return {
      skinHi: baseSkin.hi, skin: baseSkin.base, skinSh: baseSkin.sh, jaw: "#594132",
      hairHi: "#5e5780", hair: "#2b273d", hairSh: "#151320", temple: "#2b273d",
      eyeIris: gender === "female" ? "#2d4059" : "#2b211b", eyePupil: "#0f0c0a", brow: "#1a1721"
    };
  }

  function resolveEffectiveCostume(spec) {
    const app = normalizeAppearance(spec.appearance);
    const r = spec.realmIndex || 0;

    const sleeve = app.sleeveStyle === "auto" ? (r >= 2 ? "wide" : "martial") : app.sleeveStyle;

    let hat = app.hatMode;
    if (hat === "auto") {
      hat = r === 0 ? "none" : "crown";
    }

    let back = app.backGear;
    if (back === "auto") {
      if (r === 0) back = "bamboo_back";
      else if (r === 2) back = "cape";
      else if (r >= 3) back = "ribbon";
      else back = "none";
    }

    let hip = app.hipGear;
    if (hip === "auto") {
      if (r === 0) hip = "gourd";
      else if (r === 1) hip = "scabbard";
      else if (r === 2) hip = "jade";
      else hip = "all";
    }

    let mark = app.markStyle;
    if (mark === "auto") {
      if (r <= 0) mark = spec.gender === "female" ? "chusa" : "none";
      else if (r === 1) mark = "chusa";
      else if (r === 2) mark = "sun";
      else if (r === 3) mark = "lotus";
      else mark = "thunder";
    }

    const targetG = spec.gender === "female" ? "female" : "male";
    let faceId = app.faceStyle || "auto";
    if (faceId === "auto" || !FACE_PRESETS[faceId] || FACE_PRESETS[faceId].gender !== targetG) {
      faceId = targetG === "female" ? "f2_cute" : "m4_cold";
    }

    return {
      faceStyle: faceId,
      face: FACE_PRESETS[faceId],
      skinTone: app.skinTone || "natural",
      hairStyle: app.hairStyle || "dao_bun",
      sleeve,
      hat,
      back,
      hip,
      mark
    };
  }

  // ===========================================================================
  // BỘ VẼ KHUNG HÌNH PIXEL-ART 96×96 TỶ LỆ BÁN-CHIBI 1:2.5 (ĐẦU 22PX, THÂN 46PX)
  // ===========================================================================
  let _scratchCell = null;
  let _scratchCtx = null;
  const _scratchOut = new Uint8ClampedArray(CELL * CELL * 4);

  function renderFrame96(spec, rowIdx, fRaw) {
    const f = ((Math.floor(fRaw || 0) % COLS) + COLS) % COLS;
    if (!_scratchCell) {
      _scratchCell = document.createElement("canvas");
      _scratchCell.width = CELL;
      _scratchCell.height = CELL;
      _scratchCtx = _scratchCell.getContext("2d", { willReadFrequently: true });
      _scratchCtx.imageSmoothingEnabled = false;
    }
    const cell = _scratchCell;
    const c = _scratchCtx;
    c.clearRect(0, 0, CELL, CELL);

    const px = (x, y, w, h, col) => {
      if (!col || w <= 0 || h <= 0) return;
      c.fillStyle = col;
      c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    // Vẽ đường pixel dày theo Bresenham mượt cho tay kiếm, dải lụa, vạt áo bay
    const pxLine = (x0, y0, x1, y1, thick, col) => {
      if (!col) return;
      c.fillStyle = col;
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      const r = Math.floor(thick / 2);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        c.fillRect(Math.round(x0 + (x1 - x0) * t) - r, Math.round(y0 + (y1 - y0) * t) - r, thick, thick);
      }
    };

    const { gender, ageTier, realmIndex, corrupted } = spec;
    const isFem = gender === "female";
    const cfg = resolveEffectiveCostume(spec);
    const pal = resolvePalette(realmIndex, corrupted, spec.appearance);
    const af = getAgeFeatures(gender, ageTier, cfg.skinTone, corrupted);
    const robeBase = isFem ? pal.clothFem : pal.cloth;

    // Xác định hướng (DOWN | UP | SIDE) & hành động từ rowIdx
    let dir = "DOWN";
    if ([ROWS.IDLE_UP, ROWS.WALK_UP, ROWS.RUN_UP, ROWS.SLASH1_UP, ROWS.SLASH2_UP, ROWS.SLASH3_UP, ROWS.THRUST_UP, ROWS.SLAM_UP, ROWS.DASH_UP, ROWS.CAST_UP].includes(rowIdx)) {
      dir = "UP";
    } else if ([ROWS.IDLE_SIDE, ROWS.WALK_SIDE, ROWS.RUN_SIDE, ROWS.SLASH1_SIDE, ROWS.SLASH2_SIDE, ROWS.SLASH3_SIDE, ROWS.THRUST_SIDE, ROWS.SLAM_SIDE, ROWS.DASH_SIDE, ROWS.CAST_SIDE, ROWS.HURT].includes(rowIdx)) {
      dir = "SIDE";
    }

    let act = "IDLE";
    if (rowIdx >= ROWS.WALK_DOWN && rowIdx <= ROWS.WALK_SIDE) act = "WALK";
    else if (rowIdx >= ROWS.RUN_DOWN && rowIdx <= ROWS.RUN_SIDE) act = "RUN";
    else if (rowIdx >= ROWS.SLASH1_DOWN && rowIdx <= ROWS.SLASH1_SIDE) act = "SLASH1";
    else if (rowIdx >= ROWS.SLASH2_DOWN && rowIdx <= ROWS.SLASH2_SIDE) act = "SLASH2";
    else if (rowIdx >= ROWS.SLASH3_DOWN && rowIdx <= ROWS.SLASH3_SIDE) act = "SLASH3";
    else if (rowIdx >= ROWS.THRUST_DOWN && rowIdx <= ROWS.THRUST_SIDE) act = "THRUST";
    else if (rowIdx >= ROWS.SLAM_DOWN && rowIdx <= ROWS.SLAM_SIDE) act = "SLAM";
    else if (rowIdx >= ROWS.DASH_DOWN && rowIdx <= ROWS.DASH_SIDE) act = "DASH";
    else if (rowIdx === ROWS.MEDITATE) act = "MEDITATE";
    else if (rowIdx >= ROWS.CAST_DOWN && rowIdx <= ROWS.CAST_SIDE) act = "CAST";
    else if (rowIdx === ROWS.HURT) act = "HURT";

    const isGliding = act === "RUN" && realmIndex >= 3;
    const isFloatMed = act === "MEDITATE" && realmIndex >= 2;
    const phaseRad = (f / COLS) * Math.PI * 2;

    // Tọa độ gốc Bán-Chibi 1:2.5 (Chân chạm đất tại y = 85, đỉnh đầu quanh y = 17 -> cao ~68px!)
    let rootX = 48;
    let hipY = 63;
    let chestY = 44;
    let headX = 48;
    let headY = 20;
    let leanX = 0; // Độ đổ người về trước khi chạy / đâm / chém
    let windLag = Math.sin(phaseRad - 0.9) * 2.5; // Độ trễ tà áo & tóc bay

    if (act === "IDLE") {
      const breath = Math.round(Math.sin(phaseRad) * 1.2);
      chestY += breath;
      headY += breath;
      windLag = Math.sin(phaseRad) * 1.8;
    } else if (act === "WALK") {
      const bob = -Math.abs(Math.round(Math.sin(phaseRad) * 2.2));
      hipY += bob; chestY += bob; headY += bob;
      if (dir === "SIDE") leanX = 2;
      windLag = -3 + Math.sin(phaseRad) * 2.5;
    } else if (act === "RUN") {
      if (isGliding) {
        const hover = -6 + Math.round(Math.sin(phaseRad) * 2.5);
        hipY += hover; chestY += hover; headY += hover;
        if (dir === "SIDE") leanX = 5;
        windLag = -7 + Math.sin(phaseRad) * 2.5;
      } else {
        const bob = -Math.abs(Math.round(Math.sin(phaseRad) * 3.2));
        hipY += bob - 1; chestY += bob; headY += bob + 1;
        if (dir === "SIDE") leanX = 6; // Đổ rạp thân về trước kiểu Hiệp Khách!
        windLag = -8 + Math.sin(phaseRad) * 3;
      }
    } else if (act === "DASH") {
      hipY -= 4; chestY -= 3; headY -= 2;
      if (dir === "SIDE") leanX = 8;
      windLag = -11;
    } else if (act === "MEDITATE") {
      const lift = isFloatMed ? (-10 + Math.round(Math.sin(phaseRad) * 2.5)) : 4;
      hipY += lift; chestY += lift; headY += lift;
      windLag = Math.sin(phaseRad) * 1.6;
    } else if (act === "CAST") {
      const lift = realmIndex >= 2 ? (-4 + Math.round(Math.sin(phaseRad) * 1.5)) : 0;
      hipY += lift; chestY += lift; headY += lift;
      windLag = -5 + Math.sin(phaseRad * 2) * 3;
    } else if (act === "HURT") {
      const rec = f < 4 ? -4 : -2;
      if (dir === "SIDE") leanX = rec;
      hipY += 1; chestY += 2; headY += 2;
      windLag = 4;
    } else if (act === "SLASH1" || act === "SLASH2" || act === "SLASH3") {
      // 0..1: Thu kiếm xoay hông, 2..5: Phóng đòn chém mạnh, 6..7: Thu thế
      const lunge = f <= 1 ? -3 : (f <= 5 ? (act === "SLASH3" ? 6 : 4) : 1);
      if (dir === "SIDE") leanX = lunge;
      if (dir === "DOWN") { chestY += (f >= 2 && f <= 5 ? 2 : 0); headY += (f >= 2 && f <= 5 ? 2 : 0); }
      if (dir === "UP") { chestY -= (f >= 2 && f <= 5 ? 2 : 0); headY -= (f >= 2 && f <= 5 ? 2 : 0); }
      hipY += (f >= 2 && f <= 5) ? 2 : 0; // Hạ trọng tâm bước tấn
      windLag = f >= 2 && f <= 5 ? -9 : -2;
    } else if (act === "THRUST") {
      const lunge = f <= 1 ? -4 : (f <= 5 ? 8 : 2);
      if (dir === "SIDE") leanX = lunge;
      if (dir === "DOWN" && f >= 2 && f <= 5) { chestY += 3; headY += 3; }
      if (dir === "UP" && f >= 2 && f <= 5) { chestY -= 3; headY -= 3; }
      hipY += (f >= 2 && f <= 5) ? 3 : 0;
      windLag = f >= 2 && f <= 5 ? -10 : -2;
    } else if (act === "SLAM") {
      // 0..2: Bật nhảy giương cao kiếm 2 tay, 3..5: Bổ sập xuống đất, 6..7: Hồi thế
      const jumpY = f <= 2 ? (-5 - f * 2) : (f <= 5 ? 4 : 1);
      hipY += jumpY; chestY += jumpY; headY += jumpY;
      if (dir === "SIDE") leanX = f <= 2 ? -2 : (f <= 5 ? 5 : 2);
      windLag = f <= 2 ? 4 : -8;
    }

    // Dáng đạo cốt Lão Niên: hơi khom trầm ổn lúc đứng/đi bộ, thẳng uy nghiêm khi chiến đấu/ngự phong
    if (ageTier === "elder" && (act === "IDLE" || act === "WALK")) {
      chestY += 1;
      headY += 2;
      if (dir === "SIDE") leanX += 2;
    }

    const torsoCx = rootX + Math.round(leanX * 0.65);
    headX = rootX + leanX;

    // =========================================================================
    // LỚP 1: PHỤ KIỆN LƯNG & TÓC SAU LƯNG (Áo Choàng / Dải Lụa / Nón Lá / Tóc Dài)
    // =========================================================================
    // 1A. Áo Choàng Hiệp Khách (khi nhìn trước/nghiêng vẽ phía sau thân; khi nhìn UP sẽ vẽ đè lên lưng áo rồi tóc phủ lên trên)
    if (cfg.back === "cape" && dir === "SIDE") {
      const capeSwing = Math.round(windLag * 1.1);
      pxLine(torsoCx - 4, chestY + 2, torsoCx - 14 + capeSwing, hipY + 12, 9, pal.capeSh);
      pxLine(torsoCx - 3, chestY + 2, torsoCx - 12 + capeSwing, hipY + 10, 7, pal.cape);
      pxLine(torsoCx - 12 + capeSwing, hipY + 10, torsoCx - 15 + capeSwing, hipY + 13, 3, pal.trim);
    } else if (cfg.back === "cape" && dir === "DOWN") {
      px(torsoCx - 13, chestY + 2, 4, 24, pal.capeSh);
      px(torsoCx + 9, chestY + 2, 4, 24, pal.capeSh);
    }

    // 1B. Dải Lụa Hỗn Nguyên Phi Thiên (Ribbon)
    if (cfg.back === "ribbon" || pal.ribbon) {
      const ribCol = pal.ribbon || pal.trimHi;
      const wv = Math.sin(phaseRad) * 3;
      if (dir === "SIDE") {
        pxLine(torsoCx - 3, chestY - 2, torsoCx - 16 + windLag, chestY - 7 + wv, 3, ribCol);
        pxLine(torsoCx - 16 + windLag, chestY - 7 + wv, torsoCx - 25 + windLag * 1.2, chestY + 3 - wv, 2, ribCol);
      } else {
        pxLine(torsoCx - 10, chestY + 1, torsoCx - 19, chestY - 8 + wv, 3, ribCol);
        pxLine(torsoCx - 19, chestY - 8 + wv, torsoCx - 23 + windLag * 0.4, hipY + 3, 2, ribCol);
        pxLine(torsoCx + 10, chestY + 1, torsoCx + 19, chestY - 8 - wv, 3, ribCol);
        pxLine(torsoCx + 19, chestY - 8 - wv, torsoCx + 23 - windLag * 0.4, hipY + 3, 2, ribCol);
      }
    }

    // 1C. Nón Lá Trúc Đeo Lưng khi nhìn trước/nghiêng (góc UP vẽ sau lưng áo dưới đuôi tóc)
    if (cfg.back === "bamboo_back" && !corrupted && dir !== "UP") {
      const bhy = chestY + 10;
      if (dir === "SIDE") {
        pxLine(torsoCx - 6, bhy - 11, torsoCx - 9, bhy + 11, 5, "#8f7b48");
        pxLine(torsoCx - 5, bhy - 9, torsoCx - 7, bhy + 9, 3, "#baa46e");
      } else {
        px(torsoCx - 13, bhy - 8, 3, 16, "#8c7845");
        px(torsoCx + 10, bhy - 8, 3, 16, "#8c7845");
      }
    }

    // 1D. Lớp Tóc Sau Gáy khi nhìn từ DOWN / SIDE (áp dụng đồng nhất cho cả Nam Tu & Nữ Tu theo đúng kiểu tóc!)
    if (dir !== "UP") {
      const sway = Math.round(windLag * 0.6);
      if (cfg.hairStyle === "long_flow") {
        if (dir === "DOWN") {
          px(headX - 10, headY + 12, 20, 24, af.hairSh);
          px(headX - 8, headY + 13, 16, 22, af.hair);
        } else {
          pxLine(headX - 6, headY + 10, headX - 11 + sway, headY + 36, 8, af.hairSh);
          pxLine(headX - 5, headY + 10, headX - 10 + sway, headY + 35, 6, af.hair);
        }
      } else if (cfg.hairStyle === "twin_grace") {
        if (dir === "DOWN") {
          px(headX - 11, headY + 13, 6, 20, af.hairSh);
          px(headX + 5, headY + 13, 6, 20, af.hairSh);
          px(headX - 10, headY + 14, 4, 18, af.hair);
          px(headX + 6, headY + 14, 4, 18, af.hair);
        } else {
          pxLine(headX - 6, headY + 10, headX - 12 + sway, headY + 33, 7, af.hairSh);
          pxLine(headX - 5, headY + 10, headX - 11 + sway, headY + 32, 5, af.hair);
        }
      } else if (cfg.hairStyle === "high_tail") {
        if (dir === "SIDE") {
          const tsw = Math.round(windLag * 0.9);
          pxLine(headX - 7, headY + 1, headX - 17 + tsw, headY + 10, 6, af.hairSh);
          pxLine(headX - 7, headY + 1, headX - 16 + tsw, headY + 10, 4, af.hair);
          pxLine(headX - 16 + tsw, headY + 10, headX - 21 + tsw, headY + 24, 4, af.hairSh);
          pxLine(headX - 16 + tsw, headY + 10, headX - 20 + tsw, headY + 22, 2, af.hair);
        } else {
          px(headX - 8, headY + 13, 16, 8, af.hairSh);
        }
      } else {
        // dao_bun: tóc sau gáy tỉa gọn ôm cổ
        if (dir === "DOWN") {
          px(headX - 9, headY + 13, 18, 10, af.hairSh);
        } else {
          pxLine(headX - 6, headY + 10, headX - 9 + Math.round(sway * 0.5), headY + 24, 6, af.hairSh);
          pxLine(headX - 5, headY + 10, headX - 8 + Math.round(sway * 0.5), headY + 23, 4, af.hair);
        }
      }
    }

    // =========================================================================
    // LỚP 2: CHÂN, QUẦN & HÀI THÊU MÂY (8 Nhịp Bước Đi / Chạy / Tấn / Xếp Bằng)
    // =========================================================================
    const groundY = 84;
    if (act === "MEDITATE") {
      // Chân xếp bằng Liên Hoa Tọa chi tiết
      px(torsoCx - 15, hipY + 3, 30, 8, robeBase);
      px(torsoCx - 13, hipY + 5, 26, 6, pal.clothSh);
      px(torsoCx - 16, hipY + 7, 10, 5, pal.boots);
      px(torsoCx + 6, hipY + 7, 10, 5, pal.boots);
      px(torsoCx - 14, hipY + 7, 6, 2, pal.bootTrim);
      px(torsoCx + 8, hipY + 7, 6, 2, pal.bootTrim);
    } else if (isGliding || act === "DASH") {
      // Chân khép duỗi lướt gió Ngự Phong
      const backShift = dir === "SIDE" ? -7 : 0;
      px(rootX - 6 + backShift, hipY + 2, 5, 11, pal.pants);
      px(rootX + 1 + backShift, hipY + 3, 5, 11, pal.pants);
      px(rootX - 7 + backShift, hipY + 11, 6, 6, pal.boots);
      px(rootX + 1 + backShift, hipY + 12, 6, 6, pal.boots);
    } else if (act === "WALK" || act === "RUN") {
      const amp = act === "RUN" ? 9 : 5;
      const liftAmp = act === "RUN" ? 6 : 3;
      const sL = Math.sin(phaseRad);
      const sR = Math.sin(phaseRad + Math.PI);
      if (dir === "SIDE") {
        const lx = rootX + Math.round(sL * amp);
        const ly = groundY - Math.max(0, Math.round(-sL * liftAmp)) - 6;
        const rx = rootX + Math.round(sR * amp);
        const ry = groundY - Math.max(0, Math.round(-sR * liftAmp)) - 6;
        // Chân xa trước, chân gần sau
        pxLine(torsoCx - 1, hipY + 2, lx, ly, 5, pal.pants);
        px(lx - 2, ly, 7, 6, pal.boots);
        px(lx - 1, ly, 5, 2, pal.bootTrim);

        pxLine(torsoCx + 1, hipY + 2, rx, ry, 5, pal.pants);
        px(rx - 2, ry, 7, 6, pal.boots);
        px(rx - 1, ry, 5, 2, pal.bootTrim);
      } else {
        const ly = groundY - Math.max(0, Math.round(sL * liftAmp)) - 6;
        const ry = groundY - Math.max(0, Math.round(sR * liftAmp)) - 6;
        px(rootX - 8, hipY + 2, 6, ly - hipY, pal.pants);
        px(rootX - 9, ly, 7, 6, pal.boots);
        px(rootX - 8, ly, 5, 2, pal.bootTrim);

        px(rootX + 2, hipY + 2, 6, ry - hipY, pal.pants);
        px(rootX + 2, ry, 7, 6, pal.boots);
        px(rootX + 3, ry, 5, 2, pal.bootTrim);
      }
    } else {
      // Đứng trụ hoặc Bước Tấn rộng khi vung kiếm (SLASH / THRUST / SLAM)
      const wide = (act.startsWith("SLASH") || act === "THRUST" || act === "SLAM") ? 4 : 0;
      if (dir === "SIDE") {
        // Chân sau trụ, chân trước bước tấn khuỵu gối
        pxLine(torsoCx - 2, hipY + 2, rootX - 5 - wide, groundY - 6, 5, pal.pants);
        px(rootX - 8 - wide, groundY - 6, 7, 6, pal.boots);
        pxLine(torsoCx + 2, hipY + 2, rootX + 4 + wide, groundY - 6, 5, pal.pants);
        px(rootX + 2 + wide, groundY - 6, 8, 6, pal.boots);
        px(rootX + 3 + wide, groundY - 6, 6, 2, pal.bootTrim);
      } else {
        px(rootX - 8 - Math.floor(wide / 2), hipY + 2, 6, groundY - hipY - 7, pal.pants);
        px(rootX - 9 - Math.floor(wide / 2), groundY - 6, 7, 6, pal.boots);
        px(rootX - 8 - Math.floor(wide / 2), groundY - 6, 5, 2, pal.bootTrim);

        px(rootX + 2 + Math.floor(wide / 2), hipY + 2, 6, groundY - hipY - 7, pal.pants);
        px(rootX + 2 + Math.floor(wide / 2), groundY - 6, 7, 6, pal.boots);
        px(rootX + 3 + Math.floor(wide / 2), groundY - 6, 5, 2, pal.bootTrim);
      }
    }

    // =========================================================================
    // LỚP 3: THÂN ĐẠO BÀO / TIÊN Y ĐA LỚP, VẠT ÁO XẺ TÀ ĐỘNG & PHỤ KIỆN HÔNG
    // =========================================================================
    const chestW = ageTier === "middle"
      ? (isFem ? 17 : 20)
      : (ageTier === "elder" ? (isFem ? 16 : 19) : (isFem ? 16 : 18));
    const waistW = ageTier === "middle"
      ? (isFem ? 12 : 15)
      : (isFem ? 12 : 14);
    const cxL = torsoCx - Math.floor(chestW / 2);

    // 3A. Vạt Áo Dưới Hông (Xẻ tà bay trễ nhịp theo gió & bước chạy!)
    if (act !== "MEDITATE") {
      const hemLen = realmIndex >= 2 ? 16 : (ageTier === "elder" ? 15 : 13);
      const tailShift = Math.round(windLag * 0.7);
      if (dir === "SIDE") {
        // Vạt sau tung bay + vạt trước rủ theo chân tấn (đổ bóng 3 tầng)
        pxLine(torsoCx - 3, hipY - 2, torsoCx - 6 + tailShift, hipY + hemLen, 8, pal.clothDeep);
        pxLine(torsoCx - 2, hipY - 2, torsoCx - 5 + tailShift, hipY + hemLen - 1, 6, pal.clothSh);
        pxLine(torsoCx + 1, hipY - 2, torsoCx + 3 + Math.round(tailShift * 0.3), hipY + hemLen - 1, 8, robeBase);
        pxLine(torsoCx + 3, hipY, torsoCx + 4 + Math.round(tailShift * 0.2), hipY + hemLen - 3, 2, pal.clothHi);
        pxLine(torsoCx - 5 + tailShift, hipY + hemLen, torsoCx + 5 + Math.round(tailShift * 0.3), hipY + hemLen - 1, 2, pal.trim);
      } else {
        // Tà trái + Tà phải + Yếm trung tâm thêu viền + nếp gấp sâu dưới đai
        px(torsoCx - Math.floor(waistW / 2) - 3, hipY - 1, waistW + 6, hemLen, pal.clothSh);
        px(torsoCx - Math.floor(waistW / 2) - 2, hipY - 1, 6, hemLen - 1, robeBase);
        px(torsoCx + Math.floor(waistW / 2) - 4, hipY - 1, 6, hemLen - 1, robeBase);
        px(torsoCx - Math.floor(waistW / 2) - 2, hipY, waistW + 4, 2, pal.clothDeep);
        px(torsoCx + Math.floor(waistW / 2) - 1, hipY + 2, 2, hemLen - 4, pal.clothHi);
        px(torsoCx - Math.floor(waistW / 2) - 2, hipY + hemLen - 2, waistW + 4, 2, pal.trim);
        if (dir === "DOWN") {
          // Vạt yếm giữa rủ thẳng từ đai lưng
          px(torsoCx - 3, hipY - 1, 6, hemLen + 1, pal.inner);
          px(torsoCx - 2, hipY, 4, hemLen - 1, realmIndex >= 2 ? pal.clothHi : robeBase);
          px(torsoCx - 3, hipY + hemLen - 1, 6, 2, pal.trimHi);
        }
      }
    }

    // 3B. Thân Áo Trên (Đổ bóng khối ngực 3 tầng, eo thon, cổ áo giao lĩnh chữ Y, khăn Trung/Lão Niên & giáp vai)
    if (dir === "SIDE") {
      px(torsoCx - 6, chestY, 12, hipY - chestY, pal.clothDeep);
      px(torsoCx - 5, chestY, 11, hipY - chestY - 1, pal.clothSh);
      px(torsoCx - 3, chestY, 9, hipY - chestY - 2, robeBase);
      px(torsoCx + 2, chestY + 1, 3, 8, pal.inner); // Nếp cổ áo giao lĩnh nhìn nghiêng
      px(torsoCx + 1, chestY + 2, 2, 8, pal.trim);
      if (ageTier === "middle" || ageTier === "elder") {
        // Khăn choàng cổ trầm ổn (Trung Niên) / Khăn đạo bào cổ điển (Lão Niên)
        px(torsoCx - 6, chestY - 1, 13, 4, ageTier === "elder" ? pal.clothDeep : pal.clothSh);
        px(torsoCx - 4, chestY, 10, 2, ageTier === "elder" ? pal.trim : pal.clothHi);
      }
      if (realmIndex >= 2) {
        // Giáp vai Huyền Kim / Tiên Giáp
        px(torsoCx - 4, chestY - 1, 8, 4, pal.trim);
        px(torsoCx - 2, chestY, 4, 2, pal.trimHi);
      }
    } else {
      // Thân chữ V từ vai xuống eo với đổ bóng 3 tầng sắc nét
      px(cxL, chestY, chestW, 10, robeBase);
      px(torsoCx - Math.floor(waistW / 2) - 1, chestY + 9, waistW + 2, hipY - chestY - 8, robeBase);
      // Bóng nếp vải sâu hai bên sườn & dưới ngực
      px(cxL, chestY + 1, 2, 11, pal.clothDeep);
      px(cxL + 2, chestY + 2, 2, 11, pal.clothSh);
      px(cxL + chestW - 3, chestY + 2, 3, 11, pal.clothHi);
      px(torsoCx - Math.floor(waistW / 2), hipY - 5, waistW, 2, pal.clothDeep);

      if (dir === "DOWN") {
        // Cổ áo giao lĩnh chữ Y truyền thống 2 lớp cực rõ nét
        px(torsoCx - 3, chestY - 2, 6, 4, af.skinSh); // Hõm cổ
        pxLine(torsoCx - 6, chestY, torsoCx + 1, chestY + 10, 3, pal.inner);
        pxLine(torsoCx + 5, chestY, torsoCx, chestY + 8, 2, pal.innerSh);
        pxLine(torsoCx - 7, chestY + 1, torsoCx, chestY + 11, 2, pal.trim);
        if (ageTier === "middle" || ageTier === "elder") {
          // Khăn quàng vai/cổ tạo cảm giác chững chạc (Trung Niên) & thâm trầm (Lão Niên)
          px(cxL + 1, chestY - 1, chestW - 2, 3, ageTier === "elder" ? pal.clothDeep : pal.clothSh);
          px(cxL + 3, chestY, chestW - 6, 2, ageTier === "elder" ? pal.clothSh : pal.clothHi);
          if (ageTier === "elder") {
            px(cxL + 2, chestY + 2, 3, 5, pal.clothSh);
            px(cxL + chestW - 5, chestY + 2, 3, 5, pal.clothSh);
          }
        }
      } else {
        // Hoa văn lưng áo Đạo Bào
        if (realmIndex >= 1) {
          px(torsoCx - 3, chestY + 4, 6, 6, pal.trim);
          px(torsoCx - 1, chestY + 6, 2, 2, pal.trimHi);
        }
      }

      if (realmIndex >= 2) {
        // Giáp vai Vân Kim hai bên vai
        px(cxL - 2, chestY - 1, 5, 4, pal.trim);
        px(cxL + chestW - 3, chestY - 1, 5, 4, pal.trim);
        px(cxL - 1, chestY, 3, 2, pal.trimHi);
        px(cxL + chestW - 2, chestY, 3, 2, pal.trimHi);
      }
    }

    // 3C. Đai Lưng & Phụ Kiện Đeo Hông (Ngọc Bội • Hồ Lô Linh Đan • Vỏ Kiếm)
    const beltW = dir === "SIDE" ? 13 : waistW + 2;
    const beltX = torsoCx - Math.floor(beltW / 2);
    px(beltX, hipY - 4, beltW, 4, pal.sash);
    px(beltX + 2, hipY - 3, beltW - 4, 2, pal.sashHi);
    if (dir === "DOWN") px(torsoCx - 2, hipY - 4, 4, 4, pal.trimHi); // Khóa đai ngọc

    const showJade = cfg.hip === "jade" || cfg.hip === "all";
    const showGourd = cfg.hip === "gourd" || cfg.hip === "all";
    const showScabbard = cfg.hip === "scabbard" || cfg.hip === "all";

    if (showScabbard && !act.startsWith("SLASH") && act !== "THRUST" && act !== "SLAM") {
      // Vỏ kiếm cổ đeo chéo bên hông trái
      if (dir === "SIDE") {
        pxLine(torsoCx + 6, hipY - 3, torsoCx - 13, hipY + 8, 3, "#2b231d");
        px(torsoCx + 5, hipY - 5, 4, 4, pal.trimHi); // Chuôi kiếm chờ rút
      } else {
        pxLine(beltX - 2, hipY - 2, beltX - 9, hipY + 11, 3, "#2b231d");
        px(beltX - 3, hipY - 4, 3, 3, pal.trimHi);
      }
    }
    if (showJade && dir !== "UP") {
      const jx = dir === "SIDE" ? torsoCx + 2 : beltX + beltW - 3;
      px(jx, hipY, 3, 4, pal.pendant);
      px(jx + 1, hipY + 4, 1, 4, "#e63946"); // Tua rua đỏ
    }
    if (showGourd && dir !== "UP") {
      const gx = dir === "SIDE" ? torsoCx - 3 : beltX + 1;
      px(gx, hipY, 4, 3, "#d94e28");
      px(gx - 1, hipY + 3, 6, 5, "#c93818");
      px(gx, hipY + 3, 2, 2, "#ff9b73"); // Điểm bóng bầu hồ lô
    }

    // =========================================================================
    // HÀM VẼ CÁNH TAY & TAY ÁO (Ở góc UP vẽ TRƯỚC tóc sau lưng để tóc che phủ lên áo!)
    // =========================================================================
    const drawLimbArm = (sx, sy, ex, ey) => {
      if (cfg.sleeve === "wide") {
        pxLine(sx, sy, ex, ey, 7, robeBase);
        pxLine(sx, sy + 2, (sx + ex) * 0.5, (sy + ey) * 0.5 + 5, 6, pal.clothSh);
        px(ex - 3, ey - 2, 6, 6, pal.trim);
      } else {
        pxLine(sx, sy, (sx + ex) * 0.5, (sy + ey) * 0.5, 5, robeBase);
        pxLine((sx + ex) * 0.5, (sy + ey) * 0.5, ex, ey, 4, pal.bracer);
        px(Math.round((sx + ex) * 0.5) - 2, Math.round((sy + ey) * 0.5) - 1, 4, 2, pal.trim);
      }
      px(ex - 2, ey - 2, 4, 4, af.skin);
    };

    const drawAllArms = () => {
      if (act === "MEDITATE") {
        if (dir === "UP") {
          drawLimbArm(torsoCx - 9, chestY + 3, torsoCx - 11, hipY - 3);
          drawLimbArm(torsoCx + 9, chestY + 3, torsoCx + 11, hipY - 3);
        } else {
          drawLimbArm(torsoCx - 8, chestY + 3, torsoCx - 3, hipY - 2);
          drawLimbArm(torsoCx + 8, chestY + 3, torsoCx + 3, hipY - 2);
          px(torsoCx - 2, hipY - 5, 4, 4, pal.pendant);
        }
      } else if (act === "CAST") {
        if (dir === "SIDE") {
          drawLimbArm(torsoCx + 1, chestY + 3, torsoCx + 13, chestY - 1);
          px(torsoCx + 14, chestY - 5, 2, 5, af.skinHi);
          px(torsoCx + 14, chestY - 8, 3, 3, pal.pendant);
        } else if (dir === "UP") {
          drawLimbArm(cxL, chestY + 3, cxL - 2, chestY + 8);
          drawLimbArm(cxL + chestW, chestY + 3, torsoCx + 9, chestY - 3);
          px(torsoCx + 9, chestY - 7, 2, 4, af.skinHi);
          px(torsoCx + 8, chestY - 10, 4, 3, pal.pendant);
        } else {
          drawLimbArm(cxL, chestY + 3, torsoCx - 2, chestY + 6);
          drawLimbArm(cxL + chestW, chestY + 3, torsoCx + 6, chestY - 2);
          px(torsoCx + 6, chestY - 6, 2, 5, af.skinHi);
          px(torsoCx + 5, chestY - 9, 4, 3, pal.pendant);
        }
      } else if (dir === "SIDE") {
        if (act === "SLASH1") {
          const pts = [[-9, 6], [-6, 2], [11, -3], [14, 2], [13, 6], [10, 9], [6, 8], [2, 6]][f];
          drawLimbArm(torsoCx, chestY + 3, torsoCx + pts[0], chestY + pts[1]);
        } else if (act === "SLASH2") {
          const pts = [[-5, 9], [4, 10], [13, 4], [14, -5], [11, -9], [7, -6], [4, 1], [2, 5]][f];
          drawLimbArm(torsoCx, chestY + 3, torsoCx + pts[0], chestY + pts[1]);
        } else if (act === "SLASH3") {
          const pts = [[-11, -2], [-8, -5], [15, -1], [17, 2], [15, 5], [12, 7], [7, 7], [3, 6]][f];
          drawLimbArm(torsoCx + 1, chestY + 3, torsoCx + pts[0], chestY + pts[1]);
        } else if (act === "THRUST") {
          const pts = [[-8, 5], [-6, 5], [15, 2], [18, 2], [17, 2], [13, 3], [7, 4], [2, 5]][f];
          drawLimbArm(torsoCx + 1, chestY + 3, torsoCx + pts[0], chestY + pts[1]);
        } else if (act === "SLAM") {
          const pts = [[-2, -13], [0, -16], [2, -15], [12, 6], [13, 11], [11, 12], [7, 9], [3, 6]][f];
          drawLimbArm(torsoCx, chestY + 2, torsoCx + pts[0], chestY + pts[1]);
        } else if (act === "RUN" || act === "DASH") {
          const sw = Math.round(Math.sin(phaseRad) * 5);
          drawLimbArm(torsoCx, chestY + 3, torsoCx - 6 + Math.round(sw * 0.3), hipY - 2);
        } else {
          const sw = act === "WALK" ? Math.round(Math.sin(phaseRad + Math.PI) * 6) : 0;
          drawLimbArm(torsoCx, chestY + 3, torsoCx + 1 + sw, hipY - 1);
        }
      } else {
        let lx = cxL - 2, ly = hipY - 1;
        let rx = cxL + chestW + 2, ry = hipY - 1;

        if (act === "WALK" || act === "RUN") {
          const sw = Math.round(Math.sin(phaseRad) * (act === "RUN" ? 6 : 4));
          ly -= sw;
          ry += sw;
        } else if (act === "SLAM") {
          if (f <= 2) { lx = torsoCx - 4; ly = chestY - 14; rx = torsoCx + 4; ry = chestY - 14; }
          else if (f <= 5) { lx = torsoCx - 3; ly = hipY + 5; rx = torsoCx + 3; ry = hipY + 5; }
        } else if (act === "SLASH1") {
          if (f <= 1) { rx += 4; ry = chestY - 3; }
          else if (f <= 5) { rx = torsoCx - 6; ry = hipY + 3; lx -= 3; }
        } else if (act === "SLASH2") {
          if (f <= 1) { rx = torsoCx - 5; ry = hipY + 2; }
          else if (f <= 5) { rx = cxL + chestW + 6; ry = chestY; }
        } else if (act === "SLASH3") {
          if (f <= 1) { rx += 6; ry = chestY - 4; }
          else if (f <= 5) { rx = torsoCx - 8; ry = hipY + 2; lx -= 5; ly = chestY + 2; }
        } else if (act === "THRUST") {
          if (f >= 2 && f <= 5) { ry = dir === "DOWN" ? hipY + 7 : chestY - 9; rx = torsoCx + 4; }
        }

        drawLimbArm(cxL + 1, chestY + 3, lx, ly);
        drawLimbArm(cxL + chestW - 1, chestY + 3, rx, ry);
      }
    };

    // Khi nhìn từ SAU LƯNG (UP): Vẽ tay áo & phụ kiện lưng TRƯỚC, sau đó Đầu & Tóc phủ đè lên trên áo!
    if (dir === "UP") {
      drawAllArms();

      if (cfg.back === "cape") {
        const capeSwing = Math.round(windLag * 1.1);
        px(torsoCx - 13, chestY + 2, 26, 27, pal.capeSh);
        px(torsoCx - 11 + Math.round(capeSwing * 0.3), chestY + 3, 22, 25, pal.cape);
        px(torsoCx - 12 + Math.round(capeSwing * 0.4), chestY + 26, 24, 3, pal.trim);
      }
      if (cfg.back === "bamboo_back" && !corrupted) {
        // Nón lá đeo chéo thấp ngang lưng dưới để không che mất suối tóc trên vai áo
        const bhy = hipY - 1;
        for (let r = 11; r >= 2; r -= 2) {
          const col = r > 8 ? "#7a683b" : (r % 4 === 1 ? "#b59f67" : "#9c8751");
          for (let dy = -r; dy <= r; dy++) {
            const span = Math.round(Math.sqrt(r * r - dy * dy));
            px(torsoCx - span, bhy + dy, span * 2, 1, col);
          }
        }
        px(torsoCx - 2, bhy - 2, 4, 4, "#5c4d28");
      }
    }

    // =========================================================================
    // LỚP 4: ĐẦU BÁN-CHIBI CẰM BẦU TRÒN THANH TÚ, TÓC 4 KIỂU, MẮT & PHỤ KIỆN ĐẦU
    // =========================================================================
    const hw = 20, hh = 20;
    const hx = headX - 10;
    const hy = headY;
    const fp = cfg.face || FACE_PRESETS[isFem ? "f2_cute" : "m4_cold"];
    const chinEdge = blendHex(af.skinSh, "#4a3325", 0.42);

    // Cổ thanh mảnh (4px) đặt dưới cằm bầu tròn
    px(headX - 2, hy + 19, 4, 5, af.skinSh);

    if (dir === "DOWN") {
      // 4 Dáng bầu mặt mềm mại, sạch sáng (không có khối mũi thô, không viền kép gắt!)
      px(headX - 7, hy + 2, 14, 2, af.skin);
      if (fp.shape === "chibi") {
        // Bầu bĩnh phúng phính đáng yêu
        px(headX - 9, hy + 4, 18, 11, af.skin);
        px(headX - 8, hy + 15, 16, 2, af.skin);
        px(headX - 6, hy + 17, 12, 1, af.skin);
        px(headX - 4, hy + 18, 8, 1, af.skin);
        px(headX - 6, hy + 17, 1, 1, af.skinSh); px(headX + 5, hy + 17, 1, 1, af.skinSh);
      } else if (fp.shape === "sleek") {
        // Trái xoan thanh tú gọn gàng (bo tròn êm ở đáy cằm 6px)
        px(headX - 9, hy + 4, 18, 9, af.skin);
        px(headX - 8, hy + 13, 16, 2, af.skin);
        px(headX - 7, hy + 15, 14, 1, af.skin);
        px(headX - 6, hy + 16, 12, 1, af.skin);
        px(headX - 4, hy + 17, 8, 1, af.skin);
        px(headX - 3, hy + 18, 6, 1, af.skin);
        px(headX - 4, hy + 17, 1, 1, af.skinSh); px(headX + 3, hy + 17, 1, 1, af.skinSh);
      } else if (fp.shape === "square_soft") {
        // Nam tính vững chãi bo tròn góc mềm
        px(headX - 9, hy + 4, 18, 10, af.skin);
        px(headX - 8, hy + 14, 16, 2, af.skin);
        px(headX - 7, hy + 16, 14, 1, af.skin);
        px(headX - 6, hy + 17, 12, 1, af.skin);
        px(headX - 4, hy + 18, 8, 1, af.skin);
        px(headX - 6, hy + 17, 1, 1, af.skinSh); px(headX + 5, hy + 17, 1, 1, af.skinSh);
      } else {
        // "oval": Bầu tròn chuẩn hài hòa dễ nhìn nhất
        px(headX - 9, hy + 4, 18, 10, af.skin);
        px(headX - 8, hy + 14, 16, 2, af.skin);
        px(headX - 7, hy + 16, 14, 1, af.skin);
        px(headX - 5, hy + 17, 10, 1, af.skin);
        px(headX - 3, hy + 18, 6, 1, af.skin);
        px(headX - 5, hy + 17, 1, 1, af.skinSh); px(headX + 4, hy + 17, 1, 1, af.skinSh);
      }
      // Đường ngấn cằm ấm êm ái đúng 4px ngay trên cổ (hai bên rìa do viền mực 1px ôm trọn không bị viền đôi!)
      px(headX - 2, hy + 19, 4, 1, chinEdge);
      // Ánh sáng trán dịu (gương mặt trong trẻo sạch mịn 100%)
      px(headX - 4, hy + 5, 8, 2, af.skinHi);
      // Vành tai gọn ngang tầm mắt
      px(headX - 10, hy + 9, 1, 3, af.skin); px(headX - 9, hy + 10, 1, 2, af.skinSh);
      px(headX + 9, hy + 9, 1, 3, af.skin); px(headX + 8, hy + 10, 1, 2, af.skinSh);
    } else if (dir === "SIDE") {
      px(hx + 3, hy + 2, 13, 2, af.skin);
      px(hx + 2, hy + 4, 15, 7, af.skin);
      px(hx + 2, hy + 11, 16, 2, af.skin);
      px(hx + 17, hy + 11, 1, 1, af.skinHi);
      px(hx + 3, hy + 13, 14, 3, af.skin);
      px(hx + 5, hy + 16, 11, 1, af.skin);
      px(hx + 7, hy + 17, 8, 1, af.skin);
      px(hx + 7, hy + 18, 5, 1, chinEdge);
      px(headX - 1, hy + 9, 2, 4, af.skin);
      px(headX - 1, hy + 10, 1, 2, af.skinSh);
    }

    if (dir === "UP") {
      const sw = Math.round(windLag * 0.55);
      px(headX - 8, hy - 1, 16, 3, af.hair);
      px(headX - 10, hy + 2, 20, 18, af.hairSh);
      px(headX - 9, hy + 2, 18, 17, af.hair);
      px(headX - 6, hy + 5, 12, 3, af.hairHi);

      if (cfg.hairStyle === "long_flow") {
        px(headX - 10 + Math.round(sw * 0.4), hy + 19, 20, 11, af.hairSh);
        px(headX - 9 + Math.round(sw * 0.4), hy + 19, 18, 11, af.hair);
        px(headX - 10 + sw, hy + 30, 20, 10, af.hairSh);
        px(headX - 9 + sw, hy + 30, 18, 10, af.hair);
        px(headX - 8 + sw, hy + 40, 16, 4, af.hairSh);
        px(headX - 7 + sw, hy + 40, 14, 4, af.hair);
        px(headX - 5 + sw, hy + 44, 10, 3, af.hairSh);
        px(headX - 4 + sw, hy + 44, 8, 2, af.hair);
        px(headX - 6 + Math.round(sw * 0.4), hy + 23, 12, 2, af.hairHi);
        px(headX - 5 + sw, hy + 34, 10, 2, af.hairHi);
        px(headX - 3 + sw, hy + 26, 1, 14, af.hairSh);
        px(headX + 2 + sw, hy + 26, 1, 14, af.hairSh);
      } else if (cfg.hairStyle === "twin_grace") {
        px(headX - 10 + Math.round(sw * 0.3), hy + 19, 20, 10, af.hairSh);
        px(headX - 9 + Math.round(sw * 0.3), hy + 19, 18, 9, af.hair);
        px(headX - 6 + Math.round(sw * 0.3), hy + 22, 12, 2, af.hairHi);
        pxLine(headX - 6 + Math.round(sw * 0.3), hy + 28, headX - 7 + sw, hy + 41, 7, af.hairSh);
        pxLine(headX - 6 + Math.round(sw * 0.3), hy + 28, headX - 7 + sw, hy + 40, 5, af.hair);
        pxLine(headX - 7 + sw, hy + 40, headX - 8 + sw, hy + 45, 3, af.hairSh);
        px(headX - 7 + Math.round(sw * 0.5), hy + 31, 2, 6, af.hairHi);

        pxLine(headX + 5 + Math.round(sw * 0.3), hy + 28, headX + 6 + sw, hy + 41, 7, af.hairSh);
        pxLine(headX + 5 + Math.round(sw * 0.3), hy + 28, headX + 6 + sw, hy + 40, 5, af.hair);
        pxLine(headX + 6 + sw, hy + 40, headX + 7 + sw, hy + 45, 3, af.hairSh);
        px(headX + 5 + Math.round(sw * 0.5), hy + 31, 2, 6, af.hairHi);
      } else if (cfg.hairStyle === "high_tail") {
        px(headX - 8, hy + 19, 16, 7, af.hairSh);
        px(headX - 7, hy + 19, 14, 6, af.hair);
        px(headX - 3, hy + 2, 6, 3, realmIndex >= 2 ? pal.trim : "#c9332b");
        pxLine(headX, hy + 5, headX + Math.round(sw * 0.6), hy + 24, 10, af.hairSh);
        pxLine(headX, hy + 5, headX + Math.round(sw * 0.6), hy + 24, 8, af.hair);
        pxLine(headX + Math.round(sw * 0.6), hy + 24, headX + Math.round(sw * 1.2), hy + 38, 8, af.hairSh);
        pxLine(headX + Math.round(sw * 0.6), hy + 24, headX + Math.round(sw * 1.2), hy + 38, 6, af.hair);
        pxLine(headX + Math.round(sw * 1.2), hy + 38, headX + Math.round(sw * 1.4), hy + 43, 4, af.hairSh);
        pxLine(headX, hy + 8, headX + Math.round(sw * 0.8), hy + 30, 2, af.hairHi);
      } else {
        px(headX - 9 + Math.round(sw * 0.3), hy + 19, 18, 10, af.hairSh);
        px(headX - 8 + Math.round(sw * 0.3), hy + 19, 16, 9, af.hair);
        px(headX - 7 + sw, hy + 28, 14, 5, af.hairSh);
        px(headX - 6 + sw, hy + 28, 12, 4, af.hair);
        px(headX - 4 + sw, hy + 32, 8, 4, af.hairSh);
        px(headX - 3 + sw, hy + 32, 6, 3, af.hair);
        px(headX - 5 + Math.round(sw * 0.3), hy + 22, 10, 2, af.hairHi);
      }
    } else if (dir === "DOWN") {
      px(headX - 8, hy - 2, 16, 2, af.hair);
      px(headX - 9, hy, 18, 3, af.hair);
      px(headX - 10, hy + 2, 20, 2, af.hair);
      px(headX - 6, hy + 1, 5, 1, af.hairHi);
      px(headX + 1, hy + 1, 5, 1, af.hairHi);

      const lockSway = Math.round(windLag * 0.3);
      if (cfg.hairStyle === "twin_grace") {
        px(headX - 5, hy + 3, 2, 1, af.hair); px(headX + 3, hy + 3, 2, 1, af.hair);
        px(headX - 10, hy + 4, 6, 2, af.hair); px(headX - 10, hy + 6, 3, 2, af.hair);
        px(headX + 4, hy + 4, 6, 2, af.hair); px(headX + 7, hy + 6, 3, 2, af.hair);
        px(headX - 7, hy + 4, 2, 1, af.hairHi); px(headX + 5, hy + 4, 2, 1, af.hairHi);

        px(headX - 11, hy + 8, 2, 6, af.hair);
        px(headX - 11 + Math.round(lockSway * 0.5), hy + 14, 2, 6, af.hair);
        px(headX - 10 + lockSway, hy + 20, 1, 4, af.hairHi);

        px(headX + 9, hy + 8, 2, 6, af.hair);
        px(headX + 9 + Math.round(lockSway * 0.5), hy + 14, 2, 6, af.hair);
        px(headX + 9 + lockSway, hy + 20, 1, 4, af.hairHi);
      } else if (cfg.hairStyle === "long_flow") {
        px(headX - 10, hy + 4, 7, 2, af.hair); px(headX - 10, hy + 6, 4, 2, af.hair);
        px(headX + 3, hy + 4, 7, 2, af.hair); px(headX + 6, hy + 6, 4, 2, af.hair);

        px(headX - 11, hy + 8, 2, 7, af.hair);
        px(headX - 11 + Math.round(lockSway * 0.5), hy + 15, 2, 5, af.hair);
        px(headX - 10 + lockSway, hy + 20, 1, 4, af.hairHi);

        px(headX + 9, hy + 8, 2, 7, af.hair);
        px(headX + 9 + Math.round(lockSway * 0.5), hy + 15, 2, 5, af.hair);
        px(headX + 9 + lockSway, hy + 20, 1, 4, af.hairHi);
      } else if (cfg.hairStyle === "high_tail") {
        px(headX - 10, hy + 4, 7, 2, af.hair); px(headX - 10, hy + 6, 4, 2, af.hair);
        px(headX + 4, hy + 4, 6, 2, af.hair); px(headX + 6, hy + 6, 4, 2, af.hair);

        px(headX - 11, hy + 8, 2, 5, af.hair);
        px(headX - 10, hy + 13, 1, 4, af.hairHi);

        px(headX + 9, hy + 8, 2, 5, af.hair);
        px(headX + 9, hy + 13, 1, 4, af.hairHi);
      } else {
        px(headX - 10, hy + 4, 5, 2, af.hair); px(headX - 10, hy + 6, 3, 3, af.hair);
        px(headX + 5, hy + 4, 5, 2, af.hair); px(headX + 7, hy + 6, 3, 3, af.hair);
        px(headX - 10, hy + 9, 1, isFem ? 5 : 3, af.hair);
        px(headX + 9, hy + 9, 1, isFem ? 5 : 3, af.hair);
      }

      if (ageTier === "middle") {
        px(headX - 9, hy + 6, 1, 2, af.temple);
        px(headX + 8, hy + 6, 1, 2, af.temple);
      }

      if (cfg.mark !== "none") {
        const mCol = cfg.mark === "chusa" ? "#e63946" : (cfg.mark === "lotus" ? "#ff6bd6" : (cfg.mark === "thunder" ? "#b85cff" : "#ffd647"));
        px(headX - 1, hy + 6, 2, 3, mCol);
        if (cfg.mark === "lotus" || cfg.mark === "sun") {
          px(headX - 2, hy + 7, 4, 1, mCol);
        }
      }

      // Lông mày & Đôi mắt ngọc đối xứng chuẩn 16-bit theo từng Mẫu Khuôn Mặt (fp)!
      const isClosed = act === "MEDITATE" || (act === "IDLE" && f >= 6 && !corrupted);
      const isFierce = act.startsWith("SLASH") || act === "THRUST" || act === "SLAM" || act === "CAST" || corrupted;
      const irisDark = corrupted ? "#8a0b24" : (ageTier === "elder" ? "#165257" : fp.irisDark);
      const irisGlow = corrupted ? "#ff2952" : (ageTier === "elder" ? "#5ef2e8" : fp.irisGlow);
      const lashCol = "#261b18";

      // 1. Vẽ Lông Mày theo dáng khuôn mặt
      if (isFierce) {
        pxLine(headX - 7, hy + 8, headX - 3, hy + 9, 1, af.brow);
        pxLine(headX + 6, hy + 8, headX + 2, hy + 9, 1, af.brow);
      } else if (fp.brow === "willow") {
        px(headX - 6, hy + 8, 4, 1, af.brow); px(headX - 7, hy + 9, 1, 1, af.brow);
        px(headX + 2, hy + 8, 4, 1, af.brow); px(headX + 6, hy + 9, 1, 1, af.brow);
      } else if (fp.brow === "arch") {
        px(headX - 6, hy + 7, 3, 1, af.brow); px(headX - 7, hy + 8, 1, 1, af.brow); px(headX - 3, hy + 8, 1, 1, af.brow);
        px(headX + 3, hy + 7, 3, 1, af.brow); px(headX + 6, hy + 8, 1, 1, af.brow); px(headX + 2, hy + 8, 1, 1, af.brow);
      } else if (fp.brow === "sword") {
        px(headX - 7, hy + 7, 3, 1, af.brow); px(headX - 4, hy + 8, 2, 1, af.brow);
        px(headX + 4, hy + 7, 3, 1, af.brow); px(headX + 2, hy + 8, 2, 1, af.brow);
      } else if (fp.brow === "high") {
        px(headX - 6, hy + 7, 3, 1, af.brow);
        px(headX + 3, hy + 7, 3, 1, af.brow);
      } else if (fp.brow === "thick") {
        px(headX - 7, hy + 8, 5, 1, af.brow); px(headX - 6, hy + 7, 4, 1, af.brow);
        px(headX + 2, hy + 8, 5, 1, af.brow); px(headX + 2, hy + 7, 4, 1, af.brow);
      } else if (fp.brow === "long") {
        px(headX - 7, hy + 8, 5, 1, af.brow);
        px(headX + 2, hy + 8, 5, 1, af.brow);
      } else {
        px(headX - 6, hy + 8, 4, 1, af.brow);
        px(headX + 2, hy + 8, 4, 1, af.brow);
      }

      // 2. Vẽ 7 Dáng Đôi Mắt Đặc Trưng (ánh sáng Top-Left đồng hướng, không lác, không trợn trắng!)
      const softWhite = blendHex(af.skinHi, "#ffffff", 0.58);
      const mouthLine = blendHex(af.skinSh, "#6e4235", 0.46);
      const drawJewelIris3x2 = (ix) => {
        px(ix, hy + 11, 3, 1, irisDark);
        px(ix, hy + 12, 3, 1, irisGlow);
        px(ix, hy + 12, 1, 1, irisDark);
        px(ix, hy + 11, 1, 1, "#ffffff");
      };

      if (isClosed) {
        px(headX - 7, hy + 11, 4, 1, lashCol);
        px(headX + 3, hy + 11, 4, 1, lashCol);
      } else if (fp.eye === "smile" && !corrupted) {
        // Mắt cười cong trăng khuyết (◠ ◠) mượt mà không răng cưa
        px(headX - 6, hy + 10, 2, 1, lashCol); px(headX - 7, hy + 11, 1, 1, lashCol); px(headX - 4, hy + 11, 1, 1, lashCol);
        px(headX - 6, hy + 11, 2, 1, af.skinHi);
        px(headX + 4, hy + 10, 2, 1, lashCol); px(headX + 3, hy + 11, 1, 1, lashCol); px(headX + 6, hy + 11, 1, 1, lashCol);
        px(headX + 4, hy + 11, 2, 1, af.skinHi);
        if (fp.lash) { px(headX - 8, hy + 11, 1, 1, lashCol); px(headX + 7, hy + 11, 1, 1, lashCol); }
      } else if (fp.eye === "chibi") {
        // Mắt ngọc to tròn 3x3 long lanh (2 đốm sáng sao cùng hướng Top-Left -> Bottom-Right)
        px(headX - 7, hy + 9, 4, 1, lashCol);
        px(headX - 7, hy + 10, 1, 2, softWhite);
        px(headX - 6, hy + 10, 3, 2, irisDark);
        px(headX - 6, hy + 12, 3, 1, irisGlow);
        px(headX - 6, hy + 10, 1, 1, "#ffffff");
        px(headX - 4, hy + 12, 1, 1, "#ffffff");

        px(headX + 3, hy + 9, 4, 1, lashCol);
        px(headX + 6, hy + 10, 1, 2, softWhite);
        px(headX + 3, hy + 10, 3, 2, irisDark);
        px(headX + 3, hy + 12, 3, 1, irisGlow);
        px(headX + 3, hy + 10, 1, 1, "#ffffff");
        px(headX + 5, hy + 12, 1, 1, "#ffffff");
        if (fp.lash) { px(headX - 8, hy + 9, 1, 1, lashCol); px(headX + 7, hy + 9, 1, 1, lashCol); }
      } else if (fp.eye === "phoenix") {
        // Mắt phượng hẹp dài thanh thoát (5px mí kéo đuôi)
        px(headX - 8, hy + 10, 5, 1, lashCol);
        px(headX - 7, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX - 6);

        px(headX + 3, hy + 10, 5, 1, lashCol);
        px(headX + 6, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX + 3);
      } else if (fp.eye === "sword") {
        // Mắt kiếm khách đuôi mí vút cao anh khí (hy+9 ở đuôi mắt)
        px(headX - 8, hy + 9, 2, 1, lashCol); px(headX - 6, hy + 10, 3, 1, lashCol);
        px(headX - 7, hy + 10, 1, 2, softWhite);
        drawJewelIris3x2(headX - 6);

        px(headX + 6, hy + 9, 2, 1, lashCol); px(headX + 3, hy + 10, 3, 1, lashCol);
        px(headX + 6, hy + 10, 1, 2, softWhite);
        drawJewelIris3x2(headX + 3);
      } else if (fp.eye === "noble") {
        // Mắt thu thủy hàng mi dày cong đài các, tròng lam ngọc sâu (không tràn xuống má)
        px(headX - 8, hy + 10, 5, 1, lashCol); px(headX - 7, hy + 9, 3, 1, lashCol);
        px(headX - 7, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX - 6);

        px(headX + 3, hy + 10, 5, 1, lashCol); px(headX + 4, hy + 9, 3, 1, lashCol);
        px(headX + 6, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX + 3);
      } else if (fp.eye === "hero") {
        // Mắt hổ cương nghị, mí đậm rõ uy lực
        px(headX - 7, hy + 10, 4, 1, "#17110f");
        px(headX - 7, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX - 6);

        px(headX + 3, hy + 10, 4, 1, "#17110f");
        px(headX + 6, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX + 3);
      } else {
        // gentle: Mí dịu dàng cân đối, ánh mắt trong sáng hiền hòa
        px(headX - 7, hy + 10, 4, 1, lashCol);
        px(headX - 7, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX - 6);

        px(headX + 3, hy + 10, 4, 1, lashCol);
        px(headX + 6, hy + 11, 1, 1, softWhite);
        drawJewelIris3x2(headX + 3);
        if (fp.lash) {
          px(headX - 8, hy + 10, 1, 1, lashCol);
          px(headX + 7, hy + 10, 1, 1, lashCol);
        }
      }

      // 3. Phấn Má Ửng Dịu Gò Má Ngoài, Khuôn Miệng Biểu Cảm & Râu Nam Tu
      if (fp.blush && ageTier !== "elder" && !corrupted) {
        const blushSoft = blendHex(af.skin, fp.blush, 0.50);
        px(headX - 8, hy + 13, 2, 1, blushSoft);
        px(headX + 6, hy + 13, 2, 1, blushSoft);
      }

      if (ageTier === "elder" && !corrupted) {
        // Lông mày bạc dài uy nghiêm + nếp nhăn trán tinh tế + linh quang xanh ngọc quanh mắt Lão Niên
        px(headX - 9, hy + 8, 5, 1, af.hairHi);
        px(headX + 4, hy + 8, 5, 1, af.hairHi);
        px(headX - 3, hy + 6, 6, 1, blendHex(af.skinSh, "#4a3325", 0.25));
        px(headX - 7, hy + 11, 4, 2, "#5ef7ea");
        px(headX - 6, hy + 11, 2, 1, "#ffffff");
        px(headX + 3, hy + 11, 4, 2, "#5ef7ea");
        px(headX + 4, hy + 11, 2, 1, "#ffffff");
        // Lọn tóc bạc dài xõa hai bên má
        const eSway = Math.round(windLag * 0.35);
        px(headX - 11, hy + 8, 2, 10, af.hair);
        px(headX - 11 + eSway, hy + 18, 2, 7, af.hairSh);
        px(headX + 9, hy + 8, 2, 10, af.hair);
        px(headX + 9 + eSway, hy + 18, 2, 7, af.hairSh);
      } else if (ageTier === "middle" && !corrupted) {
        // Tóc mai pha sương rõ hai bên thái dương + nét chín chắn
        px(headX - 10, hy + 7, 2, 4, af.temple);
        px(headX + 8, hy + 7, 2, 4, af.temple);
      }

      if (isFem) {
        if (corrupted) {
          px(headX - 1, hy + 15, 2, 1, "#b5193a");
        } else if (fp.mouth === "sweet_smile") {
          px(headX - 1, hy + 15, 2, 1, "#e05a6b");
          px(headX - 2, hy + 14, 1, 1, mouthLine); px(headX + 1, hy + 14, 1, 1, mouthLine);
        } else if (fp.mouth === "vermilion") {
          px(headX - 1, hy + 15, 2, 1, "#db3242");
        } else if (fp.mouth === "pale_rose") {
          px(headX - 1, hy + 15, 2, 1, "#de8799");
        } else if (fp.mouth === "rose") {
          px(headX - 1, hy + 15, 2, 1, "#c95163");
        } else {
          px(headX - 1, hy + 15, 2, 1, "#de5464");
        }
      } else {
        if (ageTier === "middle") {
          // Bộ râu quai nón & râu cằm Trung Niên sắc nét, gọn gàng uy nghiêm
          px(headX - 7, hy + 13, 2, 4, af.hairSh);
          px(headX + 5, hy + 13, 2, 4, af.hairSh);
          px(headX - 6, hy + 15, 12, 2, af.hair);
          px(headX - 5, hy + 17, 10, 2, af.hairSh);
          px(headX - 3, hy + 18, 6, 2, af.hair);
          px(headX - 2, hy + 15, 4, 1, mouthLine); // Đường miệng gọn giữa râu
          px(headX - 2, hy + 17, 4, 1, af.hairHi);
        } else if (ageTier === "elder") {
          // Chòm râu tiên trắng dài 3 tầng bóng bay mượt theo gió
          const bSway = Math.round(windLag * 0.45);
          px(headX - 7, hy + 14, 14, 3, af.hairSh);
          px(headX - 6, hy + 14, 12, 2, af.hair);
          pxLine(headX - 3, hy + 16, headX - 3 + Math.round(bSway * 0.6), hy + 28, 7, af.hairSh);
          pxLine(headX - 2, hy + 16, headX - 2 + bSway, hy + 30, 6, af.hair);
          pxLine(headX, hy + 17, headX + bSway, hy + 32, 3, af.hairHi);
          pxLine(headX + 2, hy + 16, headX + 2 + Math.round(bSway * 0.7), hy + 27, 4, af.hair);
        } else {
          if (fp.mouth === "smirk") {
            px(headX - 1, hy + 15, 2, 1, mouthLine); px(headX + 1, hy + 14, 1, 1, mouthLine);
          } else if (fp.mouth === "smile") {
            px(headX - 1, hy + 15, 2, 1, mouthLine);
            px(headX - 2, hy + 14, 1, 1, mouthLine); px(headX + 1, hy + 14, 1, 1, mouthLine);
          } else if (fp.mouth === "cute") {
            px(headX - 1, hy + 15, 2, 1, "#d46a6a");
            px(headX - 2, hy + 14, 1, 1, mouthLine); px(headX + 1, hy + 14, 1, 1, mouthLine);
          } else if (fp.mouth === "firm") {
            px(headX - 2, hy + 15, 4, 1, mouthLine);
          } else if (fp.mouth === "warm") {
            px(headX - 1, hy + 15, 2, 1, mouthLine); px(headX + 1, hy + 15, 1, 1, af.skinSh);
          } else {
            px(headX - 1, hy + 15, 2, 1, mouthLine);
          }
        }
      }
    } else {
      // GÓC NGHIÊNG SIDE
      px(hx + 2, hy - 2, hw - 4, 3, af.hair);
      px(hx, hy, hw - 2, 4, af.hair);
      px(hx - 1, hy + 3, 9, 12, af.hair);
      px(hx + 4, hy + 1, 8, 2, af.hairHi);
      px(hx + 11, hy + 3, 6, 2, af.hair);
      px(hx + 13, hy + 5, 4, 2, af.hair);
      const sLock = Math.round(windLag * 0.25);
      if (cfg.hairStyle === "twin_grace" || cfg.hairStyle === "long_flow" || ageTier === "elder") {
        px(hx + 9, hy + 7, 2, 7, af.hair);
        px(hx + 9 + sLock, hy + 14, 2, 6, af.hair);
        px(hx + 9 + sLock, hy + 20, 1, 5, af.hairSh);
      } else if (cfg.hairStyle === "high_tail") {
        px(hx + 9, hy + 7, 2, 6, af.hair);
        px(hx + 10, hy + 13, 1, 3, af.hairSh);
      } else {
        px(hx + 9, hy + 7, 2, 4, af.hair);
      }
      if (ageTier === "middle") px(hx + 6, hy + 7, 2, 4, af.temple);

      const isClosed = act === "MEDITATE" || (act === "IDLE" && f >= 6 && !corrupted);
      const irisDark = corrupted ? "#8a0b24" : (ageTier === "elder" ? "#16686e" : fp.irisDark);
      const irisGlow = corrupted ? "#ff2952" : (ageTier === "elder" ? "#5ef7ea" : fp.irisGlow);
      px(hx + 12, hy + 8, ageTier === "elder" ? 6 : 4, 1, ageTier === "elder" ? af.hairHi : af.brow);
      if (isClosed || (fp.eye === "smile" && !corrupted)) {
        px(hx + 13, hy + 11, 3, 1, "#261b18");
      } else if (ageTier === "elder" && !corrupted) {
        px(hx + 13, hy + 10, 4, 1, "#1e3a3d");
        px(hx + 13, hy + 11, 4, 2, "#5ef7ea");
        px(hx + 15, hy + 11, 2, 1, "#ffffff");
      } else {
        px(hx + 13, hy + 10, 4, 1, "#261b18");
        px(hx + 13, hy + 11, 1, 2, "#fff9f2");
        px(hx + 14, hy + 11, 3, 1, irisDark);
        px(hx + 14, hy + 12, 3, 1, irisGlow);
        px(hx + 14, hy + 11, 1, 1, "#ffffff");
      }

      if (!isFem && ageTier === "middle") {
        px(hx + 11, hy + 14, 6, 3, af.hair);
        px(hx + 12, hy + 17, 5, 2, af.hairSh);
        px(hx + 14, hy + 15, 2, 1, af.hairHi);
      } else if (!isFem && ageTier === "elder") {
        const sbSway = Math.round(windLag * 0.4);
        px(hx + 12, hy + 14, 6, 3, af.hair);
        pxLine(hx + 14, hy + 16, hx + 15 + sbSway, hy + 30, 6, af.hairSh);
        pxLine(hx + 15, hy + 16, hx + 16 + sbSway, hy + 31, 4, af.hair);
        pxLine(hx + 16, hy + 17, hx + 17 + sbSway, hy + 29, 2, af.hairHi);
      }
    }

    // 4B. Búi Tóc Đỉnh Đầu & Phụ Kiện Đầu (Mão Quan / Băng Trán / Nón Lá Đội Đầu)
    if (cfg.hat === "bamboo" && !corrupted) {
      pxLine(headX - 18, hy + 4, headX, hy - 7, 3, "#8c7845");
      pxLine(headX + 18, hy + 4, headX, hy - 7, 3, "#8c7845");
      px(headX - 16, hy + 2, 32, 3, "#b59f67");
      px(headX - 11, hy - 2, 22, 4, "#9e8952");
    } else {
      if (cfg.hairStyle === "twin_grace" && dir !== "SIDE") {
        px(headX - 10, hy - 6, 6, 5, af.hair);
        px(headX + 4, hy - 6, 6, 5, af.hair);
        px(headX - 9, hy - 5, 3, 2, af.hairHi);
        px(headX + 5, hy - 5, 3, 2, af.hairHi);
        if (cfg.hat === "none") {
          const ribC = realmIndex >= 2 ? pal.trim : "#45f0df";
          px(headX - 9, hy - 2, 4, 1, ribC);
          px(headX + 5, hy - 2, 4, 1, ribC);
        }
      } else {
        px(headX - 4, hy - 7, 8, 6, af.hair);
        px(headX - 2, hy - 6, 4, 2, af.hairHi);
      }

      if (cfg.hat === "headband") {
        const bandCol = realmIndex >= 2 ? pal.trim : "#c9332b";
        px(headX - 9, hy + 3, 18, 2, bandCol);
        if (dir === "SIDE" || dir === "UP") {
          pxLine(hx, hy + 4, hx - 10 + Math.round(windLag * 0.8), hy + 9, 2, bandCol);
        }
      } else if (cfg.hat === "crown") {
        if (corrupted) {
          px(headX - 6, hy - 8, 12, 4, "#bf113a");
          px(headX - 6, hy - 11, 3, 4, "#ff1e42");
          px(headX + 3, hy - 11, 3, 4, "#ff1e42");
        } else if (realmIndex <= 1) {
          px(headX - 7, hy - 5, 14, 2, "#45f0df");
          if (isFem && dir !== "SIDE") px(headX + 6, hy - 4, 2, 6, "#a8fff5");
        } else if (realmIndex === 2) {
          px(headX - 5, hy - 9, 10, 5, "#e8b023");
          px(headX - 2, hy - 11, 4, 3, "#fff1a8");
          if (isFem && dir !== "SIDE") {
            px(headX - 9, hy - 6, 3, 3, "#ffd647");
            px(headX + 6, hy - 6, 3, 6, "#ffd647");
          }
        } else if (realmIndex === 3) {
          px(headX - 6, hy - 9, 12, 5, "#ffd647");
          px(headX - 3, hy - 12, 6, 4, "#b86bff");
          px(headX - 1, hy - 11, 2, 2, "#ffffff");
        } else {
          px(headX - 7, hy - 9, 14, 5, "#ffd647");
          px(headX - 4, hy - 13, 8, 4, "#7df9ff");
          px(headX - 1, hy - 15, 2, 4, "#ffffff");
        }
      }
    }

    // Khi nhìn từ TRƯỚC MẶT / NGHIÊNG (DOWN / SIDE): Vẽ cánh tay sau cùng phía trước thân áo
    if (dir !== "UP") {
      drawAllArms();
    }

    // =========================================================================
    // LỚP 6: VIỀN MỰC ĐEN 1PX SẮC NÉT QUANH TOÀN BỘ NHÂN VẬT (#14100d)
    // =========================================================================
    const imgData = c.getImageData(0, 0, CELL, CELL);
    const d = imgData.data;
    _scratchOut.set(d);
    const ink = corrupted ? [24, 4, 16, 255] : [20, 16, 13, 255];

    for (let y = 1; y < CELL - 1; y++) {
      for (let x = 1; x < CELL - 1; x++) {
        const idx = (y * CELL + x) * 4;
        if (d[idx + 3] > 0) continue;
        if (
          d[((y - 1) * CELL + x) * 4 + 3] > 0 ||
          d[((y + 1) * CELL + x) * 4 + 3] > 0 ||
          d[(y * CELL + (x - 1)) * 4 + 3] > 0 ||
          d[(y * CELL + (x + 1)) * 4 + 3] > 0
        ) {
          _scratchOut[idx] = ink[0];
          _scratchOut[idx + 1] = ink[1];
          _scratchOut[idx + 2] = ink[2];
          _scratchOut[idx + 3] = ink[3];
        }
      }
    }
    imgData.data.set(_scratchOut);
    c.putImageData(imgData, 0, 0);

    return cell;
  }

  function ensureRowBaked(sheet, rowIdx) {
    if (!sheet || !sheet._bakedRows || rowIdx < 0 || rowIdx >= TOTAL_ROWS) return;
    if (sheet._bakedRows[rowIdx]) return;
    sheet._bakedRows[rowIdx] = 1;
    const sctx = sheet._ctx;
    const cleanSpec = sheet._spec;
    for (let f = 0; f < COLS; f++) {
      const cell = renderFrame96(cleanSpec, rowIdx, f);
      sctx.drawImage(cell, f * CELL, rowIdx * CELL);
    }
  }

  function getCharacterSheet(spec, neededRow) {
    const gender = spec.gender === "female" ? "female" : "male";
    const ageTier = spec.ageTier || "young";
    const realmIndex = Math.max(0, Math.min(4, spec.realmIndex || 0));
    const corrupted = !!spec.corrupted;
    const app = normalizeAppearance(spec.appearance);
    const effFace = (!app.faceStyle || app.faceStyle === "auto" || !FACE_PRESETS[app.faceStyle] || FACE_PRESETS[app.faceStyle].gender !== gender)
      ? (gender === "female" ? "f2_cute" : "m4_cold")
      : app.faceStyle;
    const key = [
      gender, ageTier, realmIndex, corrupted ? 1 : 0, effFace,
      app.skinTone, app.hairStyle, app.markStyle, app.sleeveStyle, app.hatMode, app.backGear, app.hipGear,
      app.setTheme || "none"
    ].join("|");

    let sheet = sheetCache.get(key);
    if (!sheet) {
      if (sheetCache.size >= MAX_CACHED_SHEETS) {
        const oldestKey = sheetCache.keys().next().value;
        sheetCache.delete(oldestKey);
      }
      sheet = document.createElement("canvas");
      sheet.width = CELL * COLS;
      sheet.height = CELL * TOTAL_ROWS;
      const sctx = sheet.getContext("2d");
      sctx.imageSmoothingEnabled = false;
      sheet._ctx = sctx;
      sheet._spec = { gender, ageTier, realmIndex, corrupted, appearance: app };
      sheet._bakedRows = new Uint8Array(TOTAL_ROWS);
      sheetCache.set(key, sheet);
    }

    if (typeof neededRow === "number") {
      ensureRowBaked(sheet, neededRow);
    } else {
      for (let r = 0; r < TOTAL_ROWS; r++) {
        ensureRowBaked(sheet, r);
      }
    }
    return sheet;
  }

  // Hào Quang Dưới Chân 5 Cảnh Giới + Hào Quang Bộ 6 Món (fullSet6)
  function drawUnderAura(ctx, realmIndex, timeSec, elemColor = null, state = "IDLE", corrupted = false, appearance = null) {
    const pal = resolvePalette(realmIndex, corrupted, appearance);
    const hasFullSet6 = !corrupted && !!(appearance && appearance.fullSet6);
    const mainCol = elemColor ? blendHex(pal.auraMain, elemColor, corrupted ? 0.25 : 0.42) : pal.auraMain;
    const subCol = elemColor ? blendHex(pal.auraSub, elemColor, 0.30) : pal.auraSub;

    const isLevitating = (state === "MEDITATING" && realmIndex >= 2) || (state === "RUN" && realmIndex >= 3);
    ctx.save();
    ctx.fillStyle = corrupted ? "rgba(38, 4, 22, 0.48)" : "rgba(20, 14, 10, 0.34)";
    const sw = isLevitating ? 26 : 36;
    const sh = isLevitating ? 6 : 8;
    ctx.fillRect(-sw / 2, -2, sw, sh);

    if (hasFullSet6) {
      ctx.save();
      ctx.strokeStyle = pal.auraMain;
      ctx.globalAlpha = 0.72 + Math.sin(timeSec * 4.0) * 0.16;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 1, 33, 12.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const a = -timeSec * 2.2 + (i / 4) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? pal.auraSub : pal.auraMain;
        ctx.fillRect(Math.round(Math.cos(a) * 32) - 2, Math.round(1 + Math.sin(a) * 12) - 2, 4, 4);
      }
      ctx.restore();
    }

    if (realmIndex <= 0 && !corrupted) {
      ctx.restore();
      return;
    }

    if (realmIndex === 1 && !corrupted) {
      ctx.strokeStyle = mainCol;
      ctx.globalAlpha = 0.55 + Math.sin(timeSec * 3.2) * 0.14;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 23, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 2; i++) {
        const a = timeSec * 2.4 + i * Math.PI;
        ctx.fillStyle = subCol;
        ctx.fillRect(Math.round(Math.cos(a) * 22) - 2, Math.round(1 + Math.sin(a) * 8) - 2, 4, 4);
      }
    }

    if (realmIndex >= 2 || corrupted) {
      const rx = realmIndex >= 4 ? 31 : (realmIndex === 3 ? 28 : 25);
      const ry = realmIndex >= 4 ? 11.5 : 10;
      ctx.globalAlpha = corrupted ? 0.68 : (0.58 + Math.sin(timeSec * 3.5) * 0.14);
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const pts = realmIndex >= 3 ? 8 : 6;
      ctx.strokeStyle = subCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const ang = timeSec * (corrupted ? -1.8 : 1.5) + (i / pts) * Math.PI * 2;
        const px = Math.cos(ang) * (rx - 3);
        const py = 1 + Math.sin(ang) * (ry - 1.5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    if (realmIndex >= 4 && !corrupted) {
      ctx.globalAlpha = 0.78;
      for (let i = 0; i < 8; i++) {
        const ang = timeSec * 1.1 + (i / 8) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? mainCol : subCol;
        ctx.fillRect(Math.round(Math.cos(ang) * 25) - 3, Math.round(1 + Math.sin(ang) * 9.5) - 2, 6, 4);
      }
    }

    if (state === "RUN" && realmIndex >= 3) {
      ctx.globalAlpha = 0.72;
      for (let i = 0; i < 3; i++) {
        const offX = Math.sin(timeSec * 9 + i * 2.1) * 10 - i * 4;
        ctx.fillStyle = i === 0 ? subCol : mainCol;
        ctx.fillRect(Math.round(offX - 9), -4 + (i % 2) * 3, 18, 4);
      }
    }
    ctx.restore();
  }

  function drawBackAura(ctx, realmIndex, timeSec, elemColor = null, corrupted = false, appearance = null) {
    const hasFullSet6 = !corrupted && !!(appearance && appearance.fullSet6);
    if (realmIndex < 2 && !corrupted && !hasFullSet6) return;
    const pal = resolvePalette(realmIndex, corrupted, appearance);
    const mainCol = elemColor ? blendHex(pal.auraMain, elemColor, corrupted ? 0.25 : 0.45) : pal.auraMain;
    const subCol = elemColor ? blendHex(pal.auraSub, elemColor, 0.35) : pal.auraSub;

    ctx.save();
    const moteCount = realmIndex >= 4 ? 5 : (realmIndex === 3 ? 4 : (hasFullSet6 ? 3 : 2));
    for (let i = 0; i < moteCount; i++) {
      const a = timeSec * 2.1 + i * ((Math.PI * 2) / moteCount);
      ctx.fillStyle = i % 2 === 0 ? mainCol : subCol;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(Math.round(Math.cos(a) * 26) - 2, Math.round(-42 + Math.sin(a * 1.3) * 20) - 2, 3, 3);
    }

    if (realmIndex === 3 || corrupted) {
      const pulse = 1 + Math.sin(timeSec * 3.0) * 0.06;
      ctx.translate(0, -48);
      ctx.scale(pulse, pulse);
      ctx.globalAlpha = corrupted ? 0.36 : 0.26;
      ctx.fillStyle = mainCol;
      ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.68;
      ctx.strokeStyle = subCol;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 23, timeSec * 1.8, timeSec * 1.8 + Math.PI * 1.35); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 18, -timeSec * 1.8, -timeSec * 1.8 + Math.PI * 1.15); ctx.stroke();
    } else if (realmIndex >= 4) {
      ctx.translate(0, -52);
      ctx.globalAlpha = 0.28 + Math.sin(timeSec * 2.8) * 0.06;
      ctx.fillStyle = mainCol;
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // Vệt Kiếm Khí Đa Lớp (Phân biệt rõ Nhịp 1 Thuận Kiếm • Nhịp 2 Phản Kiếm • Nhịp 3 Hoành Tảo Thiên Quân!)
  function drawWeaponSwingVFX(ctx, attackType, elemColor, subColor, comboStep, realmIndex, drawBladeCb) {
    const isFinisher = comboStep === 3;
    const isReverse = comboStep === 2;
    const realmScale = 1 + Math.min(4, realmIndex || 0) * 0.04;
    const scale = (isFinisher ? 1.26 : (isReverse ? 1.08 : 1.0)) * realmScale;
    const coreWhite = isFinisher ? "#ffd647" : "#ffffff";

    if (attackType === "slash") {
      const r = 52 * scale;
      const startA = isFinisher ? -1.28 : -1.06;
      const endA = isFinisher ? 1.28 : 1.06;

      ctx.strokeStyle = "#14100d";
      ctx.lineWidth = isFinisher ? 15 : 12;
      ctx.beginPath(); ctx.arc(18, 0, r, startA, endA); ctx.stroke();

      ctx.strokeStyle = elemColor;
      ctx.lineWidth = isFinisher ? 9 : 7;
      ctx.beginPath(); ctx.arc(18, 0, r, startA + 0.05, endA - 0.05); ctx.stroke();

      ctx.strokeStyle = coreWhite;
      ctx.lineWidth = isFinisher ? 3.5 : 2.5;
      ctx.beginPath(); ctx.arc(18, 0, r + 2, startA + 0.12, endA - 0.12); ctx.stroke();

      ctx.strokeStyle = subColor || elemColor;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(14, 0, r * 0.72, startA + 0.2, endA - 0.2); ctx.stroke();

      const sparkCount = isFinisher ? 7 : 4;
      for (let i = 0; i < sparkCount; i++) {
        const sa = startA + 0.15 + (i / (sparkCount - 1)) * (endA - startA - 0.3);
        ctx.fillStyle = i % 2 === 0 ? coreWhite : elemColor;
        ctx.fillRect(Math.round(18 + Math.cos(sa) * (r + 7)) - 2, Math.round(Math.sin(sa) * (r + 7)) - 2, 4, 4);
      }

      // Nhịp 2 Phản Kiếm dừng mũi kiếm ở cánh trên, Nhịp 1 & 3 dừng mũi kiếm ở cánh dưới!
      if (isReverse) {
        drawBladeCb(Math.round(42 * scale), -22, -0.65, Math.round(42 * scale));
      } else {
        drawBladeCb(Math.round(42 * scale), 22, 0.65, Math.round(42 * scale));
      }
    } else if (attackType === "thrust") {
      const reach = Math.round(108 * scale);
      ctx.fillStyle = "#14100d";
      ctx.beginPath(); ctx.moveTo(6, -11 * scale); ctx.lineTo(reach + 10, 0); ctx.lineTo(6, 11 * scale); ctx.closePath(); ctx.fill();
      ctx.fillStyle = elemColor;
      ctx.beginPath(); ctx.moveTo(10, -8 * scale); ctx.lineTo(reach + 6, 0); ctx.lineTo(10, 8 * scale); ctx.closePath(); ctx.fill();
      ctx.fillStyle = coreWhite;
      ctx.beginPath(); ctx.moveTo(14, -3.5 * scale); ctx.lineTo(reach + 2, 0); ctx.lineTo(14, 3.5 * scale); ctx.closePath(); ctx.fill();

      ctx.strokeStyle = subColor || coreWhite;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(26, 0, 5, 13 * scale, 0, 0, Math.PI * 2); ctx.stroke();
      if (isFinisher) {
        ctx.beginPath(); ctx.ellipse(54, 0, 6, 10 * scale, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = coreWhite;
      ctx.fillRect(reach - 2, -7, 3, 14);
      ctx.fillRect(reach - 7, -2, 14, 4);
      drawBladeCb(Math.round(58 * scale), 0, 0, Math.round(44 * scale));
    } else {
      const impactX = Math.round(42 * scale);
      const rad = Math.round(34 * scale);
      ctx.save();
      ctx.fillStyle = "rgba(20, 16, 13, 0.45)";
      ctx.beginPath(); ctx.ellipse(impactX, 0, rad + 4, rad * 0.72 + 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#14100d"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(impactX, 0, rad, rad * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = elemColor; ctx.lineWidth = 3.5; ctx.stroke();

      for (const ca of [-0.48, 0, 0.48]) {
        ctx.strokeStyle = "#14100d"; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(14 + Math.cos(ca - 0.12) * (rad * 0.8), Math.sin(ca - 0.12) * (rad * 0.8));
        ctx.lineTo(14 + Math.cos(ca + 0.08) * (rad * 1.55), Math.sin(ca + 0.08) * (rad * 1.55));
        ctx.stroke();
        ctx.strokeStyle = coreWhite; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
      drawBladeCb(Math.round(36 * scale), 4, 0.18, Math.round(46 * scale));
    }
  }

  // Giải mã dòng hoạt ảnh & frame (0..7) mượt mà cho Player
  function resolvePose(entity, forceMeditate = false) {
    const dir = entity.state === "ATTACKING" ? (entity.attackDir || entity.facingDir) : (entity.facingDir || "DOWN");
    const isSide = (dir === "LEFT" || dir === "RIGHT");
    const flip = (dir === "LEFT") || (!isSide && entity.state === "DASHING" && entity.lastSideDir === "LEFT");

    if (forceMeditate || entity.state === "MEDITATING") {
      return { row: ROWS.MEDITATE, frame: Math.floor((entity.meditateCycle || 0) * 2) % COLS, flip: false };
    }
    if ((entity.castAnimTimer || 0) > 0 && entity.state !== "ATTACKING" && entity.state !== "DASHING") {
      const row = dir === "UP" ? ROWS.CAST_UP : (dir === "DOWN" ? ROWS.CAST_DOWN : ROWS.CAST_SIDE);
      const prog = 1 - Math.max(0, Math.min(1, entity.castAnimTimer / 0.38));
      return { row, frame: Math.min(COLS - 1, Math.floor(prog * COLS)), flip };
    }
    if ((entity.hurtAnimTimer || 0) > 0 && entity.state !== "ATTACKING" && entity.state !== "DASHING") {
      const f = Math.min(COLS - 1, Math.floor((1 - Math.min(1, entity.hurtAnimTimer / 240)) * COLS));
      return { row: ROWS.HURT, frame: f, flip: dir === "LEFT" };
    }
    if (entity.state === "ATTACKING") {
      const type = entity.attackType || "slash";
      const cStep = entity.currentSwingCombo || 1;
      let baseRow;
      if (type === "thrust") {
        baseRow = dir === "UP" ? ROWS.THRUST_UP : (dir === "DOWN" ? ROWS.THRUST_DOWN : ROWS.THRUST_SIDE);
      } else if (type === "slam") {
        baseRow = dir === "UP" ? ROWS.SLAM_UP : (dir === "DOWN" ? ROWS.SLAM_DOWN : ROWS.SLAM_SIDE);
      } else if (cStep === 2) {
        baseRow = dir === "UP" ? ROWS.SLASH2_UP : (dir === "DOWN" ? ROWS.SLASH2_DOWN : ROWS.SLASH2_SIDE);
      } else if (cStep === 3) {
        baseRow = dir === "UP" ? ROWS.SLASH3_UP : (dir === "DOWN" ? ROWS.SLASH3_DOWN : ROWS.SLASH3_SIDE);
      } else {
        baseRow = dir === "UP" ? ROWS.SLASH1_UP : (dir === "DOWN" ? ROWS.SLASH1_DOWN : ROWS.SLASH1_SIDE);
      }

      let frame = 0;
      if (entity.attackPhase === "WINDUP") {
        frame = (entity.phaseTimer || 0) > 45 ? 0 : 1;
      } else if (entity.attackPhase === "ACTIVE") {
        frame = (entity.phaseTimer || 0) > 65 ? 2 : ((entity.phaseTimer || 0) > 30 ? 3 : 4);
      } else {
        frame = (entity.phaseTimer || 0) > 60 ? 6 : 7;
      }
      return { row: baseRow, frame, flip };
    }
    if (entity.state === "DASHING") {
      const row = dir === "UP" ? ROWS.DASH_UP : (dir === "DOWN" ? ROWS.DASH_DOWN : ROWS.DASH_SIDE);
      const frame = Math.max(0, Math.min(COLS - 1, Math.floor((1 - (entity.dashTimer || 0) / 240) * COLS)));
      return { row, frame, flip };
    }
    if (entity.state === "RUN") {
      const row = dir === "UP" ? ROWS.RUN_UP : (dir === "DOWN" ? ROWS.RUN_DOWN : ROWS.RUN_SIDE);
      return { row, frame: Math.floor((entity.walkCycle || 0) * 1.6) % COLS, flip };
    }
    if (entity.state === "WALK") {
      const row = dir === "UP" ? ROWS.WALK_UP : (dir === "DOWN" ? ROWS.WALK_DOWN : ROWS.WALK_SIDE);
      return { row, frame: Math.floor((entity.walkCycle || 0) * 1.6) % COLS, flip };
    }
    const row = dir === "UP" ? ROWS.IDLE_UP : (dir === "DOWN" ? ROWS.IDLE_DOWN : ROWS.IDLE_SIDE);
    const cyc = entity.idleCycle || 0;
    const isBlink = (cyc % 5.6) > 5.32;
    const frame = isBlink ? 7 : (Math.floor(cyc * 2.2) % 6);
    return { row, frame, flip };
  }

  // Chân Dung 16-Bit Cận Cảnh Sắc Nét (HUD, Bảng C, Thẻ Chọn Nhân Vật)
  function drawPortrait(pCtx, w, h, opts = {}) {
    if (!pCtx) return;
    const gender = opts.gender === "female" ? "female" : "male";
    const ageTier = opts.ageTier || "young";
    const realmIndex = Math.max(0, Math.min(4, opts.realmIndex || 0));
    const mood = opts.mood || "calm";
    const elemColor = opts.elemColor || null;
    const timeSec = opts.timeSec || (performance.now() * 0.001);
    const appearance = normalizeAppearance(opts.appearance);

    const pal = resolvePalette(realmIndex, false, appearance);
    const auraCol = elemColor ? blendHex(pal.auraMain, elemColor, 0.4) : pal.auraMain;

    pCtx.save();
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, w, h);

    const bgByRealm = ["#d8ccb4", "#233b3a", "#2b2238", "#26183d", "#1b243b"];
    pCtx.fillStyle = mood === "hurt" ? "#4a1c1a" : (bgByRealm[realmIndex] || "#d8ccb4");
    pCtx.fillRect(0, 0, w, h);

    if (realmIndex >= 1 || appearance.fullSet6) {
      pCtx.fillStyle = auraCol;
      pCtx.globalAlpha = 0.24 + Math.sin(timeSec * 2.6) * 0.06;
      pCtx.beginPath();
      pCtx.arc(w / 2, h * 0.50, w * (0.35 + realmIndex * 0.025), 0, Math.PI * 2);
      pCtx.fill();

      if (realmIndex >= 2 || appearance.fullSet6) {
        pCtx.globalAlpha = 0.78;
        pCtx.strokeStyle = pal.auraSub;
        pCtx.lineWidth = Math.max(1.5, w * 0.03);
        pCtx.beginPath();
        pCtx.arc(w / 2, h * 0.50, w * 0.39, timeSec * 1.2, timeSec * 1.2 + Math.PI * 1.45);
        pCtx.stroke();
      }
    }
    pCtx.globalAlpha = 1;

    let row = ROWS.IDLE_DOWN;
    let frame = 0;
    if (mood === "meditate") {
      row = ROWS.MEDITATE;
      frame = Math.floor(timeSec * 2.5) % COLS;
    } else if (mood === "hurt") {
      row = ROWS.HURT;
      frame = 1;
    } else if (mood === "battle") {
      row = ROWS.SLASH1_DOWN;
      frame = 2;
    } else {
      const blink = (timeSec % 4.6) > 4.35;
      frame = blink ? 7 : (Math.floor(timeSec * 2.0) % 6);
    }
    const sheet = getCharacterSheet({ gender, ageTier, realmIndex, corrupted: false, appearance }, row);

    // Crop cận cảnh vùng Mão quan + Khuôn mặt + Cổ áo giao lĩnh (x: 24..72, y: 3..51 -> 48×48px gốc!)
    pCtx.drawImage(sheet, frame * CELL + 24, row * CELL + 3, 48, 48, 0, Math.round(h * 0.02), w, Math.round(h * 0.98));

    if (mood === "hurt") {
      pCtx.strokeStyle = "#d9261c";
      pCtx.lineWidth = 3;
      pCtx.strokeRect(1, 1, w - 2, h - 2);
    }
    pCtx.restore();
  }

  function getRobeName(realmIndex, appearance = null) {
    return resolvePalette(realmIndex, false, appearance).robeName;
  }

  function cycleOption(category, currentVal) {
    const list = OPTIONS_META[category];
    if (!list || !list.length) return currentVal;
    const idx = list.findIndex(o => o.id === currentVal);
    return list[(idx + 1) % list.length].id;
  }

  function getOptionLabel(category, val) {
    const list = OPTIONS_META[category];
    if (!list) return val;
    const found = list.find(o => o.id === val);
    return found ? found.label : list[0].label;
  }

  function cycleFaceForGender(gender, currentVal) {
    const g = gender === "female" ? "female" : "male";
    const list = Object.values(FACE_PRESETS).filter(f => f.gender === g);
    if (!list.length) return currentVal;
    const curId = (!currentVal || currentVal === "auto" || !FACE_PRESETS[currentVal] || FACE_PRESETS[currentVal].gender !== g)
      ? list[0].id
      : currentVal;
    const idx = list.findIndex(o => o.id === curId);
    return list[(idx + 1) % list.length].id;
  }

  function getFaceLabel(gender, val) {
    const g = gender === "female" ? "female" : "male";
    if (!val || val === "auto" || !FACE_PRESETS[val] || FACE_PRESETS[val].gender !== g) {
      return FACE_PRESETS[g === "female" ? "f2_cute" : "m4_cold"].label;
    }
    return FACE_PRESETS[val].label;
  }

  return {
    CELL,
    COLS,
    ROWS,
    DEFAULT_APPEARANCE,
    FACE_PRESETS,
    OPTIONS_META,
    SET_PALETTES,
    normalizeAppearance,
    resolvePalette,
    resolveEffectiveCostume,
    ensureRowBaked,
    getCharacterSheet,
    resolvePose,
    drawUnderAura,
    drawBackAura,
    drawWeaponSwingVFX,
    drawPortrait,
    getRobeName,
    cycleOption,
    getOptionLabel,
    cycleFaceForGender,
    getFaceLabel
  };
})();
