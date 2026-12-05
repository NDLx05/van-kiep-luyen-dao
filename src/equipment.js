// ============================================================================
// src/equipment.js — Hệ Thống Trang Bị 6 Ô, 5 Bộ Chủ Đề, Hành Trang (24 Ô),
// Rương Linh Khố Truyền Gia (40 Ô), Thông Tin Nhân Vật & Đối Chiếu Chỉ Số
// ============================================================================
window.EquipmentSystem = (() => {
  const MAX_BAG_SLOTS = 24;
  const MAX_CHEST_SLOTS = 40;
  const MAX_BAG_LOCKS = 2;
  const MAX_ENHANCE_LV = 10;

  const SLOT_ORDER = ["helm", "armor", "gloves", "cloak", "boots", "accessory"];

  const SLOTS = {
    helm: {
      id: "helm",
      name: "Mão Quan",
      short: "Đầu",
      icon: "👑",
      mainStats: [
        { key: "maxQi", base: 14, scale: 11 },
        { key: "cdrPct", base: 4, scale: 2.2 }
      ]
    },
    armor: {
      id: "armor",
      name: "Đạo Bào",
      short: "Thân",
      icon: "🥋",
      mainStats: [
        { key: "maxHp", base: 28, scale: 24 },
        { key: "armorPct", base: 5, scale: 3.0 }
      ]
    },
    gloves: {
      id: "gloves",
      name: "Hộ Uyển",
      short: "Tay",
      icon: "🧤",
      mainStats: [
        { key: "swordDmgPct", base: 7, scale: 4.5 },
        { key: "atkSpdPct", base: 4, scale: 2.4 }
      ]
    },
    cloak: {
      id: "cloak",
      name: "Phi Phong",
      short: "Lưng",
      icon: "🧣",
      mainStats: [
        { key: "qiRegen", base: 1.4, scale: 0.9, decimal: true },
        { key: "skillDmgPct", base: 8, scale: 5.0 }
      ]
    },
    boots: {
      id: "boots",
      name: "Linh Hài",
      short: "Chân",
      icon: "👢",
      mainStats: [
        { key: "moveSpdPct", base: 5, scale: 2.5 },
        { key: "hazardResPct", base: 10, scale: 5.5 }
      ]
    },
    accessory: {
      id: "accessory",
      name: "Bội Sức",
      short: "Hông",
      icon: "🍶",
      mainStats: [
        { key: "critChancePct", base: 4, scale: 2.3 },
        { key: "luckPct", base: 8, scale: 5.0 }
      ]
    }
  };

  const RARITIES = {
    common: {
      id: "common",
      order: 0,
      name: "Phàm Phẩm",
      short: "Phàm",
      color: "#6e6250",
      textDark: "#4a4033",
      bg: "#efe6d2",
      border: "#8c7d65",
      dropColor: "#bfb299",
      mult: 1.0,
      affixCount: 1,
      salvageDust: 2
    },
    spirit: {
      id: "spirit",
      order: 1,
      name: "Linh Phẩm",
      short: "Linh",
      color: "#158050",
      textDark: "#0e663f",
      bg: "#dcf5e6",
      border: "#22a86b",
      dropColor: "#3bd67f",
      mult: 1.28,
      affixCount: 2,
      salvageDust: 5
    },
    earth: {
      id: "earth",
      order: 2,
      name: "Địa Phẩm",
      short: "Địa",
      color: "#7a2cc9",
      textDark: "#5e1ca3",
      bg: "#ede0ff",
      border: "#9644eb",
      dropColor: "#b85cff",
      mult: 1.62,
      affixCount: 3,
      salvageDust: 12
    },
    heaven: {
      id: "heaven",
      order: 3,
      name: "Thiên Phẩm",
      short: "Thiên",
      color: "#b86b00",
      textDark: "#8c4f00",
      bg: "#fff2c2",
      border: "#e69c00",
      dropColor: "#ffd647",
      mult: 2.05,
      affixCount: 4,
      salvageDust: 24
    }
  };

  const STAT_LABELS = {
    maxHp:         { label: "Sinh Lực Tối Đa", unit: "", prefix: "+" },
    maxQi:         { label: "Linh Lực Tối Đa", unit: "", prefix: "+" },
    hpRegen:       { label: "Tự Hồi Huyết", unit: "/s", prefix: "+", decimal: true },
    qiRegen:       { label: "Hồi Linh Lực", unit: "/s", prefix: "+", decimal: true },
    armorPct:      { label: "Hộ Thể Giáp", unit: "%", prefix: "+" },
    swordDmgPct:   { label: "Sát Thương Kiếm", unit: "%", prefix: "+" },
    slashDmgPct:   { label: "Uy Lực Thế Cắt [J]", unit: "%", prefix: "+" },
    thrustDmgPct:  { label: "Uy Lực Thế Đâm [K]", unit: "%", prefix: "+" },
    slamDmgPct:    { label: "Uy Lực Thế Đập [L]", unit: "%", prefix: "+" },
    skillDmgPct:   { label: "Uy Lực Tuyệt Kỹ & Trận Kỳ", unit: "%", prefix: "+" },
    critChancePct: { label: "Tỷ Lệ Bạo Kích", unit: "%", prefix: "+" },
    critDmgPct:    { label: "Sát Thương Bạo Kích", unit: "%", prefix: "+" },
    critHeal:      { label: "Hút Huyết Khi Bạo Kích", unit: " HP", prefix: "+" },
    atkSpdPct:     { label: "Tốc Độ Xuất Chiêu", unit: "%", prefix: "+" },
    moveSpdPct:    { label: "Tốc Độ Thân Pháp", unit: "%", prefix: "+" },
    cdrPct:        { label: "Giảm Hồi Chiêu", unit: "%", prefix: "+" },
    dashSavePct:   { label: "Giảm Hao Khí Lướt", unit: "%", prefix: "+" },
    magnetPx:      { label: "Tầm Hút Chiến Lợi Phẩm", unit: "px", prefix: "+" },
    forgeSpdPct:   { label: "Tốc Độ Luyện Khí", unit: "%", prefix: "+" },
    luckPct:       { label: "Đạo Vận Rớt Đồ Hiếm", unit: "%", prefix: "+" },
    hazardResPct:  { label: "Kháng Tuyệt Địa", unit: "%", prefix: "+" }
  };

  const AFFIX_POOL = [
    { key: "maxHp",         min: 12, max: 26, realmScale: 10 },
    { key: "maxQi",         min: 8,  max: 18, realmScale: 7 },
    { key: "hpRegen",       min: 0.6, max: 1.6, realmScale: 0.45, decimal: true },
    { key: "qiRegen",       min: 0.7, max: 1.8, realmScale: 0.50, decimal: true },
    { key: "armorPct",      min: 3,  max: 6,  realmScale: 1.5 },
    { key: "swordDmgPct",   min: 4,  max: 9,  realmScale: 2.2 },
    { key: "slashDmgPct",   min: 6,  max: 12, realmScale: 2.5 },
    { key: "thrustDmgPct",  min: 6,  max: 12, realmScale: 2.5 },
    { key: "slamDmgPct",    min: 6,  max: 12, realmScale: 2.5 },
    { key: "skillDmgPct",   min: 6,  max: 13, realmScale: 3.0 },
    { key: "critChancePct", min: 3,  max: 7,  realmScale: 1.4 },
    { key: "critDmgPct",    min: 10, max: 22, realmScale: 4.5 },
    { key: "critHeal",      min: 2,  max: 5,  realmScale: 1.5 },
    { key: "atkSpdPct",     min: 3,  max: 7,  realmScale: 1.4 },
    { key: "moveSpdPct",    min: 3,  max: 7,  realmScale: 1.2 },
    { key: "cdrPct",        min: 3,  max: 7,  realmScale: 1.4 },
    { key: "magnetPx",      min: 18, max: 38, realmScale: 8 },
    { key: "forgeSpdPct",   min: 6,  max: 14, realmScale: 2.5 },
    { key: "luckPct",       min: 6,  max: 14, realmScale: 3.0 },
    { key: "hazardResPct",  min: 8,  max: 16, realmScale: 3.0 }
  ];

  // 5 Bộ Trang Bị Chủ Đề (Mốc 2 / 4 / 6 món) + Ánh xạ Ngoại hình Pixel-Art
  const SETS = {
    wanderer: {
      id: "wanderer",
      icon: "☯",
      name: "Bộ Tán Tu Tiêu Dao",
      short: "Tiêu Dao",
      biomeId: "village",
      primary: "#238c80",
      secondary: "#dce8d5",
      trim: "#d99b26",
      lore: "Hành trang truyền đời của bậc tán tu ngao du tứ hải, thân nhẹ tựa gió mây.",
      pieceNames: {
        helm: "Trúc Hiệp Đấu Lạp",
        armor: "Vân Du Bố Y",
        gloves: "Phong Trần Hộ Uyển",
        cloak: "Tiêu Dao Hành Y",
        boots: "Thảo Đằng Linh Hài",
        accessory: "Thanh Ngọc Yêu Bội"
      },
      visuals: {
        helm: { hatMode: "bamboo" },
        armor: { sleeveStyle: "martial" },
        cloak: { backGear: "bamboo_back" },
        accessory: { hipGear: "jade" }
      },
      bonuses: [
        { need: 2, stats: { moveSpdPct: 10, magnetPx: 40 }, desc: "+10% Tốc chạy & +40px Tầm hút chiến lợi phẩm" },
        { need: 4, stats: { swordDmgPct: 12, dashSavePct: 20 }, desc: "+12% Sát thương Kiếm & -20% hao Khí Lướt" },
        { need: 6, stats: { luckPct: 22 }, special: "wanderer_6", desc: "Tiêu Dao Kiếm Ý: Lướt Phản Kích hồi +12 HP & +22% Đạo Vận" }
      ]
    },
    wood: {
      id: "wood",
      icon: "🌲",
      name: "Bộ Thanh Mộc Độc Tôn",
      short: "Thanh Mộc",
      biomeId: "wood",
      primary: "#2d8f3c",
      secondary: "#a7f08e",
      trim: "#d6ad33",
      lore: "Kết từ lõi cổ thụ ngàn năm nơi đầm độc, sinh cơ bất tuyệt không ngừng.",
      pieceNames: {
        helm: "Bích Đằng Mộc Quan",
        armor: "Cổ Mộc Sinh Cơ Bào",
        gloves: "Gai Ngọc Hộ Thủ",
        cloak: "Vạn Diệp Vũ Y",
        boots: "Lục Lâm Đạp Thảo Hài",
        accessory: "Bách Thảo Linh Hồ Lô"
      },
      visuals: {
        helm: { hatMode: "headband" },
        armor: { sleeveStyle: "wide" },
        cloak: { backGear: "cape" },
        accessory: { hipGear: "gourd" }
      },
      bonuses: [
        { need: 2, stats: { maxHp: 45, poisonResPct: 40 }, desc: "+45 Sinh Lực tối đa & +40% Kháng Đầm Độc" },
        { need: 4, stats: { hpRegen: 2.8 }, special: "wood_4", desc: "+2.8 HP/s Tự hồi huyết & Đòn kiếm tăng +0.5s Trói Rễ" },
        { need: 6, stats: { skillDmgPct: 22 }, special: "wood_6", desc: "Vạn Mộc Trường Sinh: Hạ quái hồi 4% HP tối đa & +22% ST Kỹ năng" }
      ]
    },
    ice: {
      id: "ice",
      icon: "❄",
      name: "Bộ Hàn Tinh Huyền Băng",
      short: "Hàn Tinh",
      biomeId: "ice",
      primary: "#1c8ec7",
      secondary: "#c4f4ff",
      trim: "#7de8ff",
      lore: "Đúc bằng băng tủy vạn năm dưới đáy hàn đàm, mũi kiếm lạnh thấu linh hồn.",
      pieceNames: {
        helm: "Hàn Ngọc Kim Quan",
        armor: "Băng Tuyết Tiên Y",
        gloves: "Huyền Băng Hộ Uyển",
        cloak: "Ngưng Sương Phi Phong",
        boots: "Đạp Tuyết Vô Ngân Hài",
        accessory: "Hàn Tinh Kiếm Vỏ"
      },
      visuals: {
        helm: { hatMode: "crown" },
        armor: { sleeveStyle: "wide" },
        cloak: { backGear: "ribbon" },
        accessory: { hipGear: "scabbard" }
      },
      bonuses: [
        { need: 2, stats: { maxQi: 28, critChancePct: 10 }, desc: "+28 Linh Lực tối đa & +10% Tỷ lệ Bạo Kích" },
        { need: 4, stats: { critDmgPct: 32, thrustDmgPct: 20 }, desc: "+32% ST Bạo Kích & +20% Uy lực Thế Đâm [K]" },
        { need: 6, stats: { cdrPct: 15 }, special: "ice_6", desc: "Huyền Băng Thấu Cốt: Đòn Bạo Kích làm chậm 2.0s & +15% Giảm Hồi Chiêu" }
      ]
    },
    fire: {
      id: "fire",
      icon: "🔥",
      name: "Bộ Xích Viêm Phần Thiên",
      short: "Xích Viêm",
      biomeId: "fire",
      primary: "#cc4418",
      secondary: "#ffbe6b",
      trim: "#ffd647",
      lore: "Tôi luyện giữa tâm địa hỏa cuồng bạo, mỗi chiêu bổ xuống nặng tựa thái sơn.",
      pieceNames: {
        helm: "Xích Diễm Chiến Khôi",
        armor: "Địa Hỏa Trọng Giáp",
        gloves: "Phần Viêm Thiết Thủ",
        cloak: "Liệt Hỏa Chiến Bào",
        boots: "Dung Nham Đạp Hỏa Ngoa",
        accessory: "Xích Dương Hỏa Hồ Lô"
      },
      visuals: {
        helm: { hatMode: "headband" },
        armor: { sleeveStyle: "martial" },
        cloak: { backGear: "cape" },
        accessory: { hipGear: "all" }
      },
      bonuses: [
        { need: 2, stats: { swordDmgPct: 14, lavaResPct: 40 }, desc: "+14% Sát thương Kiếm & +40% Kháng Dung Nham" },
        { need: 4, stats: { slamDmgPct: 22, forgeSpdPct: 25 }, desc: "+22% Uy lực Thế Đập [L] & +25% Tốc độ Luyện Khí" },
        { need: 6, stats: { armorPct: 10 }, special: "fire_6", desc: "Phần Thiên Bá Thể: Nhịp 3 Tam Thức +25% ST & nổ Hỏa Hoàn quanh thân" }
      ]
    },
    thunder: {
      id: "thunder",
      icon: "⚡",
      name: "Bộ Tử Tiêu Thiên Lôi",
      short: "Tử Tiêu",
      biomeId: "thunder",
      primary: "#7a2ed6",
      secondary: "#e6c4ff",
      trim: "#ffd647",
      lore: "Dẫn thiên lôi trên đỉnh núi rèn thành thần giáp, xuất kiếm nhanh như chớp giật.",
      pieceNames: {
        helm: "Tử Kim Lôi Đế Quan",
        armor: "Cửu Tiêu Lôi Văn Bào",
        gloves: "Dẫn Lôi Kim Uyển",
        cloak: "Hỗn Nguyên Lôi Dực",
        boots: "Truy Điện Phong Lôi Hài",
        accessory: "Tử Tiêu Lôi Ngọc Bội"
      },
      visuals: {
        helm: { hatMode: "crown" },
        armor: { sleeveStyle: "wide" },
        cloak: { backGear: "ribbon" },
        accessory: { hipGear: "all" }
      },
      bonuses: [
        { need: 2, stats: { atkSpdPct: 12, thunderResPct: 40 }, desc: "+12% Tốc độ Xuất Chiêu & +40% Kháng Lôi Vực" },
        { need: 4, stats: { cdrPct: 15, slashDmgPct: 22 }, desc: "+15% Giảm Hồi Chiêu & +22% Uy lực Thế Cắt [J]" },
        { need: 6, stats: { critChancePct: 8 }, special: "thunder_6", desc: "Cửu Tiêu Lôi Phạt: Đòn Bạo Kích giáng thêm Thiên Lôi (+38% ST Kiếm)" }
      ]
    }
  };

  const HEAVEN_PASSIVES = {
    helm:      { key: "cdrPct", val: 6, label: "Tiên Thiên Linh Thức: +6% Giảm Hồi Chiêu" },
    armor:     { key: "armorPct", val: 6, label: "Tiên Thiên Kim Thân: +6% Hộ Thể Giáp" },
    gloves:    { key: "swordDmgPct", val: 9, label: "Tiên Thiên Kiếm Cốt: +9% Sát Thương Kiếm" },
    cloak:     { key: "skillDmgPct", val: 12, label: "Tiên Thiên Pháp Vũ: +12% Uy Lực Tuyệt Kỹ" },
    boots:     { key: "moveSpdPct", val: 7, label: "Tiên Thiên Ngự Phong: +7% Tốc Chạy" },
    accessory: { key: "critHeal", val: 4, label: "Tiên Thiên Đạo Vận: Bạo Kích hồi +4 HP" }
  };

  const DAO_NAME_POOL = {
    male: [
      "Thanh Vân Tán Nhân", "Huyền Mặc Kiếm Khách", "Trường Phong Đạo Nhân",
      "Lăng Tiêu Cư Sĩ", "Thương Hải Lãng Nhân", "Tử Dương Chân Nhân"
    ],
    female: [
      "Thanh Liên Tiên Tử", "Nguyệt Hoa Đạo Cô", "Bích Thủy Chân Nhân",
      "Vân Thường Nữ Hiệp", "Hàn Mai Cư Sĩ", "Tử Hà Tiên Cô"
    ]
  };

  let uidCounter = 1;
  const iconCache = new Map();

  function makeUid() {
    return `g_${Date.now().toString(36)}_${(uidCounter++).toString(36)}_${Math.floor(Math.random() * 999).toString(36)}`;
  }

  function formatStatValue(key, val) {
    const meta = STAT_LABELS[key] || { label: key, unit: "", prefix: "+" };
    const numStr = meta.decimal ? Number(val).toFixed(1) : String(Math.round(val));
    return `${meta.prefix}${numStr}${meta.unit}`;
  }

  function formatStatLine(key, val) {
    const meta = STAT_LABELS[key] || { label: key, unit: "", prefix: "+" };
    return `${meta.label}: ${formatStatValue(key, val)}`;
  }

  // Vẽ icon Pixel-Art 16×16 phóng 2x (32×32) sắc nét cho từng Ô × Bộ × Phẩm Chất
  function getGearIconDataUrl(slot, setId = "wanderer", rarity = "common") {
    const cacheKey = `${slot}:${setId}:${rarity}`;
    if (iconCache.has(cacheKey)) return iconCache.get(cacheKey);
    if (typeof document === "undefined") return "";

    const cnv = document.createElement("canvas");
    cnv.width = 32;
    cnv.height = 32;
    const g = cnv.getContext("2d");
    g.imageSmoothingEnabled = false;

    const setDef = SETS[setId] || SETS.wanderer;
    const rarDef = RARITIES[rarity] || RARITIES.common;
    const INK = "#1b140e";
    const C1 = setDef.primary;
    const C2 = setDef.secondary;
    const C3 = rarDef.order >= 3 ? "#ffd647" : setDef.trim;

    const px = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x * 2, y * 2, w * 2, h * 2);
    };

    // Nền hào quang mờ theo phẩm chất
    if (rarDef.order >= 2) {
      g.fillStyle = rarDef.order >= 3 ? "rgba(255, 214, 71, 0.28)" : "rgba(150, 68, 235, 0.20)";
      g.fillRect(2, 2, 28, 28);
    }

    if (slot === "helm") {
      px(4, 3, 8, 2, INK);
      px(3, 5, 10, 6, INK);
      px(2, 10, 12, 3, INK);
      px(5, 4, 6, 2, C3);
      px(4, 6, 8, 4, C1);
      px(3, 10, 10, 2, C2);
      px(7, 5, 2, 3, "#ffffff");
    } else if (slot === "armor") {
      px(3, 2, 10, 3, INK);
      px(1, 4, 14, 5, INK);
      px(3, 8, 10, 6, INK);
      px(4, 3, 8, 10, C1);
      px(2, 5, 2, 3, C2);
      px(12, 5, 2, 3, C2);
      px(6, 3, 4, 4, C2);
      px(4, 9, 8, 2, C3);
    } else if (slot === "gloves") {
      px(2, 4, 5, 9, INK);
      px(9, 4, 5, 9, INK);
      px(3, 5, 3, 7, C1);
      px(10, 5, 3, 7, C1);
      px(3, 8, 3, 2, C3);
      px(10, 8, 3, 2, C3);
      px(3, 5, 3, 2, C2);
      px(10, 5, 3, 2, C2);
    } else if (slot === "cloak") {
      px(4, 2, 8, 3, INK);
      px(2, 4, 12, 10, INK);
      px(5, 3, 6, 2, C3);
      px(3, 5, 10, 8, C1);
      px(5, 6, 6, 6, C2);
      px(4, 12, 2, 2, C3);
      px(10, 12, 2, 2, C3);
    } else if (slot === "boots") {
      px(3, 3, 4, 10, INK);
      px(2, 10, 6, 4, INK);
      px(9, 3, 4, 10, INK);
      px(8, 10, 6, 4, INK);
      px(4, 4, 2, 7, C1);
      px(3, 11, 4, 2, C2);
      px(10, 4, 2, 7, C1);
      px(9, 11, 4, 2, C2);
      px(4, 6, 2, 1, C3);
      px(10, 6, 2, 1, C3);
    } else {
      // accessory: Ngọc Bội / Hồ Lô
      px(6, 2, 4, 3, INK);
      px(4, 5, 8, 7, INK);
      px(6, 12, 4, 3, INK);
      px(7, 3, 2, 2, C3);
      px(5, 6, 6, 5, C1);
      px(6, 7, 4, 3, C2);
      px(7, 8, 2, 1, "#ffffff");
      px(7, 12, 2, 2, "#e03a2f");
    }

    const url = cnv.toDataURL();
    iconCache.set(cacheKey, url);
    return url;
  }

  function rollRarity(luckBonusPct = 0, minRarity = "common", sourceTier = "normal") {
    const luckMult = 1 + Math.max(0, luckBonusPct) / 100;
    let wHeaven = (sourceTier === "boss" ? 22 : (sourceTier === "alpha" ? 12 : (sourceTier === "high" ? 6 : 2.5))) * luckMult;
    let wEarth  = (sourceTier === "boss" ? 48 : (sourceTier === "alpha" ? 34 : (sourceTier === "high" ? 22 : 11))) * luckMult;
    let wSpirit = (sourceTier === "boss" ? 30 : (sourceTier === "alpha" ? 44 : (sourceTier === "high" ? 46 : 36))) * luckMult;
    const roll = Math.random() * 100;
    let picked = "common";
    if (roll < wHeaven) picked = "heaven";
    else if (roll < wHeaven + wEarth) picked = "earth";
    else if (roll < wHeaven + wEarth + wSpirit) picked = "spirit";

    if (RARITIES[picked].order < (RARITIES[minRarity]?.order || 0)) {
      picked = minRarity;
    }
    return picked;
  }

  function generateGear(opts = {}) {
    const slot = SLOTS[opts.slot] ? opts.slot : SLOT_ORDER[Math.floor(Math.random() * SLOT_ORDER.length)];
    const setId = SETS[opts.setId] ? opts.setId : "wanderer";
    const reqRealm = Math.max(0, Math.min(4, Number.isFinite(opts.realmIndex) ? opts.realmIndex : 0));
    const rarity = RARITIES[opts.rarity] ? opts.rarity : rollRarity(opts.luckPct || 0, opts.minRarity || "common", opts.sourceTier || "normal");
    const enhanceLv = Math.max(0, Math.min(MAX_ENHANCE_LV, Number(opts.enhanceLv) || 0));

    const slotDef = SLOTS[slot];
    const rarDef = RARITIES[rarity];
    const setDef = SETS[setId];

    // Tính chỉ số chính gốc (chưa nhân cường hóa, để khi cường hóa tăng động chính xác)
    const mainStats = slotDef.mainStats.map(ms => {
      const raw = (ms.base + ms.scale * reqRealm) * rarDef.mult;
      return {
        key: ms.key,
        val: ms.decimal ? Number(raw.toFixed(1)) : Math.max(1, Math.round(raw))
      };
    });

    // Quay dòng phụ không trùng nhau
    const mainKeys = new Set(mainStats.map(m => m.key));
    const pool = AFFIX_POOL.filter(a => !mainKeys.has(a.key));
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const affixes = [];
    for (let i = 0; i < rarDef.affixCount && i < shuffled.length; i++) {
      const af = shuffled[i];
      const t = 0.35 + Math.random() * 0.65;
      const raw = (af.min + (af.max - af.min) * t + af.realmScale * reqRealm * 0.65) * (0.88 + rarDef.order * 0.14);
      affixes.push({
        key: af.key,
        val: af.decimal ? Number(raw.toFixed(1)) : Math.max(1, Math.round(raw))
      });
    }

    const heavenPassive = rarity === "heaven" ? { ...HEAVEN_PASSIVES[slot] } : null;
    const baseName = setDef.pieceNames[slot] || `${setDef.short} ${slotDef.name}`;

    return {
      uid: makeUid(),
      slot,
      setId,
      rarity,
      name: baseName,
      reqRealm,
      enhanceLv,
      locked: !!opts.locked,
      unsealed: !!opts.unsealed,
      mainStats,
      affixes,
      heavenPassive
    };
  }

  function isItemOverRealm(item, playerRealmIndex = 0) {
    if (!item) return false;
    return !item.unsealed && (item.reqRealm || 0) > (playerRealmIndex || 0);
  }

  function getEffectiveItemMainVal(statVal, enhanceLv = 0, overRealm = false) {
    const enhMult = 1 + Math.max(0, enhanceLv) * 0.08;
    const sealMult = overRealm ? 0.55 : 1.0;
    const isDec = !Number.isInteger(statVal);
    const v = statVal * enhMult * sealMult;
    return isDec ? Number(v.toFixed(1)) : Math.max(1, Math.round(v));
  }

  function getEffectiveItemAffixVal(statVal, overRealm = false) {
    const sealMult = overRealm ? 0.55 : 1.0;
    const isDec = !Number.isInteger(statVal);
    const v = statVal * sealMult;
    return isDec ? Number(v.toFixed(1)) : Math.max(1, Math.round(v));
  }

  function getItemScore(item, playerRealmIndex = 4) {
    if (!item) return 0;
    const rarOrder = RARITIES[item.rarity]?.order || 0;
    const over = isItemOverRealm(item, playerRealmIndex);
    const enhMult = 1 + (item.enhanceLv || 0) * 0.08;
    const base = (32 + (item.reqRealm || 0) * 28 + rarOrder * 26) * enhMult + (item.affixes?.length || 0) * 9;
    return Math.round(base * (over ? 0.6 : 1.0));
  }

  function getSalvageValue(item) {
    if (!item) return 1;
    const rar = RARITIES[item.rarity] || RARITIES.common;
    const realmBonus = (item.reqRealm || 0) * 2;
    const enhRefund = Math.floor((item.enhanceLv || 0) * 2.5);
    return rar.salvageDust + realmBonus + enhRefund;
  }

  function getEnhanceCost(item) {
    if (!item || (item.enhanceLv || 0) >= MAX_ENHANCE_LV) return null;
    const nxt = (item.enhanceLv || 0) + 1;
    return {
      targetLv: nxt,
      dust: 3 + nxt * 3 + (item.reqRealm || 0) * 2,
      ores: Math.max(1, Math.ceil(nxt / 2)),
      highMats: nxt >= 8 ? 1 : 0
    };
  }

  function getCraftCost(realmIndex = 0, specificSlot = true) {
    const r = Math.max(0, Math.min(4, realmIndex));
    return {
      dust: (specificSlot ? 8 : 5) + r * 4,
      ores: (specificSlot ? 2 : 1) + Math.floor(r / 2),
      biomeMat: 1
    };
  }

  function getAffixRollRange(key, reqRealm = 0, rarity = "common") {
    const af = AFFIX_POOL.find(a => a.key === key);
    if (!af) return null;
    const rarDef = RARITIES[rarity] || RARITIES.common;
    const r = Math.max(0, Math.min(4, reqRealm || 0));
    const mult = 0.88 + rarDef.order * 0.14;
    const rawMin = (af.min + (af.max - af.min) * 0.35 + af.realmScale * r * 0.65) * mult;
    const rawMax = (af.max + af.realmScale * r * 0.65) * mult;
    const min = af.decimal ? Number(rawMin.toFixed(1)) : Math.max(1, Math.round(rawMin));
    const max = af.decimal ? Number(rawMax.toFixed(1)) : Math.max(1, Math.round(rawMax));
    const unit = STAT_LABELS[key]?.unit || "";
    return { min, max, decimal: !!af.decimal, txt: `${min}–${max}${unit}` };
  }

  function getReforgeCost(item, lockedCount = 0) {
    if (!item || !Array.isArray(item.affixes) || item.affixes.length === 0) return null;
    const lc = Math.max(0, Math.min(2, lockedCount || 0));
    return {
      dust: 6 + (item.reqRealm || 0) * 3 + lc * 10,
      ores: 1 + lc,
      highMats: lc >= 2 ? 1 : 0
    };
  }

  function reforgeItemAffixes(item, lockedIndices = []) {
    if (!item || !Array.isArray(item.affixes) || item.affixes.length === 0) {
      return { ok: false, reason: "Trang bị không có dòng phụ để tẩy luyện!" };
    }
    const total = item.affixes.length;
    const lockedSet = new Set(
      (Array.isArray(lockedIndices) ? lockedIndices : [])
        .map(x => Number(x))
        .filter(i => Number.isInteger(i) && i >= 0 && i < total)
    );
    if (lockedSet.size >= total) {
      return { ok: false, reason: "Phải để trống ít nhất 1 dòng phụ để tẩy luyện!" };
    }

    const rarDef = RARITIES[item.rarity] || RARITIES.common;
    const reqRealm = Math.max(0, Math.min(4, item.reqRealm || 0));
    const usedKeys = new Set((item.mainStats || []).map(m => m.key));
    for (const idx of lockedSet) {
      if (item.affixes[idx]?.key) usedKeys.add(item.affixes[idx].key);
    }

    const avail = AFFIX_POOL.filter(a => !usedKeys.has(a.key)).sort(() => Math.random() - 0.5);
    let pickCursor = 0;
    const nextAffixes = item.affixes.map((oldAf, idx) => {
      if (lockedSet.has(idx)) return { ...oldAf };
      const af = avail[pickCursor++] || AFFIX_POOL.find(a => a.key === oldAf.key) || AFFIX_POOL[0];
      usedKeys.add(af.key);
      const t = 0.35 + Math.random() * 0.65;
      const raw = (af.min + (af.max - af.min) * t + af.realmScale * reqRealm * 0.65) * (0.88 + rarDef.order * 0.14);
      return {
        key: af.key,
        val: af.decimal ? Number(raw.toFixed(1)) : Math.max(1, Math.round(raw))
      };
    });

    item.affixes = nextAffixes;
    return { ok: true, item };
  }

  function getAscendRealmCost(item, targetRealmIndex = 0) {
    if (!item) return null;
    if (item.rarity !== "earth" && item.rarity !== "heaven") return null;
    const curR = item.reqRealm || 0;
    const tgtR = Math.max(0, Math.min(4, targetRealmIndex || 0));
    if (curR >= tgtR) return null;
    const steps = tgtR - curR;
    const setBiome = SETS[item.setId]?.biomeId;
    const biomeMatId = (setBiome && setBiome !== "village") ? setBiome : null;
    return {
      steps,
      targetRealm: tgtR,
      dust: 14 * steps + tgtR * 6,
      ores: 2 * steps + 1,
      highMats: (item.rarity === "heaven" ? 2 : 1) * steps,
      biomeMatId,
      biomeMatCount: biomeMatId ? steps : 0
    };
  }

  function ascendItemRealm(item, targetRealmIndex = 0) {
    if (!item) return { ok: false, reason: "Chưa chọn trang bị!" };
    if (item.rarity !== "earth" && item.rarity !== "heaven") {
      return { ok: false, reason: "Chỉ Bảo Giáp Địa Phẩm / Thiên Phẩm mới có thể Thăng Bậc Cảnh Giới!" };
    }
    const tgtR = Math.max(0, Math.min(4, targetRealmIndex || 0));
    if ((item.reqRealm || 0) >= tgtR) {
      return { ok: false, reason: "Trang bị đã đạt hoặc vượt Cảnh Giới hiện tại!" };
    }
    const slotDef = SLOTS[item.slot] || SLOTS.helm;
    const rarDef = RARITIES[item.rarity] || RARITIES.earth;
    item.reqRealm = tgtR;
    item.mainStats = slotDef.mainStats.map(ms => {
      const raw = (ms.base + ms.scale * tgtR) * rarDef.mult;
      return {
        key: ms.key,
        val: ms.decimal ? Number(raw.toFixed(1)) : Math.max(1, Math.round(raw))
      };
    });
    return { ok: true, item };
  }

  function checkSetDelta(equippedGear, slot, candidateItem) {
    const beforeCounts = {};
    const afterCounts = {};
    for (const sl of SLOT_ORDER) {
      const cur = equippedGear?.[sl] || null;
      if (cur?.setId) beforeCounts[cur.setId] = (beforeCounts[cur.setId] || 0) + 1;
      const nxt = sl === slot ? candidateItem : cur;
      if (nxt?.setId) afterCounts[nxt.setId] = (afterCounts[nxt.setId] || 0) + 1;
    }
    const gained = [];
    const lost = [];
    for (const [sId, sDef] of Object.entries(SETS)) {
      const bCnt = beforeCounts[sId] || 0;
      const aCnt = afterCounts[sId] || 0;
      if (bCnt === aCnt) continue;
      for (const bon of sDef.bonuses) {
        const had = bCnt >= bon.need;
        const has = aCnt >= bon.need;
        if (!had && has) {
          gained.push({ setId: sId, icon: sDef.icon, short: sDef.short, need: bon.need, desc: bon.desc });
        } else if (had && !has) {
          lost.push({ setId: sId, icon: sDef.icon, short: sDef.short, need: bon.need, desc: bon.desc });
        }
      }
    }
    return { gained, lost };
  }

  function computeGearStats(player) {
    const totals = {
      maxHp: 0, maxQi: 0, hpRegen: 0, qiRegen: 0,
      armorPct: 0, swordDmgPct: 0,
      slashDmgPct: 0, thrustDmgPct: 0, slamDmgPct: 0, skillDmgPct: 0,
      critChancePct: 0, critDmgPct: 0, critHeal: 0,
      atkSpdPct: 0, moveSpdPct: 0, cdrPct: 0, dashSavePct: 0,
      magnetPx: 0, forgeSpdPct: 0, luckPct: 0,
      hazardResPct: 0, poisonResPct: 0, lavaResPct: 0, thunderResPct: 0,
      overRealmCount: 0, equippedCount: 0, totalGearScore: 0,
      activeSets: [], specials: {}
    };
    if (!player || !player.equippedGear) return totals;

    const rIdx = player.realmIndex || 0;
    const setCounts = {};

    const addStat = (k, v) => {
      if (totals[k] !== undefined && Number.isFinite(v)) {
        totals[k] += v;
      }
    };

    for (const slot of SLOT_ORDER) {
      const it = player.equippedGear[slot];
      if (!it) continue;
      totals.equippedCount++;
      const over = isItemOverRealm(it, rIdx);
      if (over) totals.overRealmCount++;
      totals.totalGearScore += getItemScore(it, rIdx);

      setCounts[it.setId] = (setCounts[it.setId] || 0) + 1;

      for (const ms of (it.mainStats || [])) {
        addStat(ms.key, getEffectiveItemMainVal(ms.val, it.enhanceLv || 0, over));
      }
      for (const af of (it.affixes || [])) {
        addStat(af.key, getEffectiveItemAffixVal(af.val, over));
      }
      if (it.heavenPassive && it.heavenPassive.key) {
        addStat(it.heavenPassive.key, getEffectiveItemAffixVal(it.heavenPassive.val, over));
      }
    }

    for (const [sId, cnt] of Object.entries(setCounts)) {
      const sDef = SETS[sId];
      if (!sDef) continue;
      const unlocked = [];
      for (const b of sDef.bonuses) {
        if (cnt >= b.need) {
          unlocked.push(b);
          for (const [k, v] of Object.entries(b.stats || {})) addStat(k, v);
          if (b.special) totals.specials[b.special] = true;
        }
      }
      if (cnt >= 1) {
        totals.activeSets.push({
          setId: sId,
          icon: sDef.icon,
          name: sDef.name,
          short: sDef.short,
          count: cnt,
          unlocked,
          allBonuses: sDef.bonuses
        });
      }
    }

    // Giới hạn an toàn để không phá vỡ cân bằng combat
    totals.armorPct = Math.min(68, Math.round(totals.armorPct));
    totals.atkSpdPct = Math.min(45, Math.round(totals.atkSpdPct));
    totals.cdrPct = Math.min(45, Math.round(totals.cdrPct));
    totals.dashSavePct = Math.min(55, Math.round(totals.dashSavePct));
    totals.hpRegen = Number(totals.hpRegen.toFixed(1));
    totals.qiRegen = Number(totals.qiRegen.toFixed(1));
    return totals;
  }

  // Ánh xạ Trang Bị Đang Mặc → Ngoại Hình Nhân Vật (nếu bật Đồng Bộ Ngoại Hình Trang Bị)
  function resolveVisualAppearance(player) {
    const base = { ...(player?.appearance || {}) };
    if (!player || player.syncGearVisuals === false || !player.equippedGear) {
      return base;
    }
    const eq = player.equippedGear;
    const setCounts = {};
    for (const sl of SLOT_ORDER) {
      const sId = eq[sl]?.setId;
      if (sId && SETS[sId]) setCounts[sId] = (setCounts[sId] || 0) + 1;
    }

    if (eq.helm && SETS[eq.helm.setId]?.visuals?.helm) {
      Object.assign(base, SETS[eq.helm.setId].visuals.helm);
    }
    if (eq.armor && SETS[eq.armor.setId]?.visuals?.armor) {
      Object.assign(base, SETS[eq.armor.setId].visuals.armor);
      base.setTheme = eq.armor.setId;
    } else if (eq.gloves) {
      base.sleeveStyle = "martial";
    }
    if (!base.setTheme) {
      let bestSet = null;
      let bestCnt = 1;
      for (const [sId, cnt] of Object.entries(setCounts)) {
        if (cnt > bestCnt) {
          bestCnt = cnt;
          bestSet = sId;
        }
      }
      if (bestSet) base.setTheme = bestSet;
    }
    if (eq.cloak && SETS[eq.cloak.setId]?.visuals?.cloak) {
      Object.assign(base, SETS[eq.cloak.setId].visuals.cloak);
    }
    if (eq.accessory && SETS[eq.accessory.setId]?.visuals?.accessory) {
      Object.assign(base, SETS[eq.accessory.setId].visuals.accessory);
    }
    base.fullSet6 = Object.values(setCounts).some(c => c >= 6);
    return base;
  }

  function getDefaultDaoName(gender = "male", lifeNumber = 1) {
    const arr = gender === "female" ? DAO_NAME_POOL.female : DAO_NAME_POOL.male;
    return arr[(Math.max(1, lifeNumber) - 1) % arr.length];
  }

  function getDaoProfile(player, codex = null, totalCommissions = 0) {
    if (!player) return { daoName: "Vô Danh Tán Tu", title: "Tán Tu Sơ Nhập", daoPower: 100 };
    const daoName = (player.daoName && player.daoName.trim())
      ? player.daoName.trim()
      : getDefaultDaoName(player.gender, player.lifeNumber);

    const gs = player.gearStats || computeGearStats(player);
    const totalKills = codex?.monsters
      ? Object.values(codex.monsters).reduce((a, b) => a + (Number(b) || 0), 0)
      : 0;

    let title = (player.title && String(player.title).trim()) ? String(player.title).trim() : "";
    if (!title) {
      if (player.realmIndex >= 4) title = "🌟 Bán Tiên Hóa Thần";
      else if (player.realmIndex >= 3 && player.hasAwakenedSpiritSword()) title = "🗡 Kiếm Tông Nguyên Anh";
      else if (gs.activeSets.some(s => s.count >= 6)) title = "🛡 Thần Trang Độc Bộ";
      else if ((player.weaponRefineLv || 0) >= 4 || gs.totalGearScore >= 320) title = "⚒ Đại Sư Luyện Khí";
      else if (totalCommissions >= 6) title = "📜 Nghĩa Hiệp Làng Tán Tu";
      else if (totalKills >= 18) title = "🐉 Liệp Yêu Cao Thủ";
      else if (player.realmIndex >= 1) title = "☯ Đạo Đồ Nhập Môn";
      else title = "Tán Tu Sơ Nhập";
    }

    const scrollScore = Object.values(player.scrollLevels || {}).reduce((a, b) => a + (Number(b) || 0) * 35, 0);
    const talentScore = Object.values(player.daoTalents || {}).reduce((a, b) => a + (Number(b) || 0) * 42, 0);
    const swordScore = (player.weaponSlots?.length || 0) * 65 + (player.weaponRefineLv || 0) * 38 + (player.extremeForgeStacks || 0) * 35;
    const realmBase = [120, 260, 480, 820, 1350][player.realmIndex] || 120;
    const daoPower = Math.round(realmBase + swordScore + scrollScore + talentScore + gs.totalGearScore);

    return { daoName, title, daoPower };
  }

  // Tính chênh lệch chỉ số khi so sánh `candidateItem` với món đang mặc cùng ô
  function compareWithEquipped(candidateItem, equippedItem, playerRealmIndex = 0) {
    if (!candidateItem) return [];
    const collect = (it) => {
      const map = {};
      if (!it) return map;
      const over = isItemOverRealm(it, playerRealmIndex);
      for (const ms of (it.mainStats || [])) {
        map[ms.key] = (map[ms.key] || 0) + getEffectiveItemMainVal(ms.val, it.enhanceLv || 0, over);
      }
      for (const af of (it.affixes || [])) {
        map[af.key] = (map[af.key] || 0) + getEffectiveItemAffixVal(af.val, over);
      }
      if (it.heavenPassive?.key) {
        map[it.heavenPassive.key] = (map[it.heavenPassive.key] || 0) + getEffectiveItemAffixVal(it.heavenPassive.val, over);
      }
      return map;
    };
    const a = collect(candidateItem);
    const b = collect(equippedItem);
    const allKeys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    const diffs = [];
    for (const k of allKeys) {
      const delta = Number(((a[k] || 0) - (b[k] || 0)).toFixed(1));
      if (Math.abs(delta) >= 0.1) {
        const meta = STAT_LABELS[k] || { label: k, unit: "" };
        const sign = delta > 0 ? "+" : "";
        const valTxt = meta.decimal ? delta.toFixed(1) : Math.round(delta);
        diffs.push({ key: k, delta, text: `${delta > 0 ? "▲" : "▼"} ${sign}${valTxt}${meta.unit} ${meta.label}` });
      }
    }
    return diffs;
  }

  function sortGearList(list, insuredSet = null) {
    if (!Array.isArray(list)) return [];
    return list.sort((a, b) => {
      const aIns = insuredSet && insuredSet.has(a.uid) ? 1 : 0;
      const bIns = insuredSet && insuredSet.has(b.uid) ? 1 : 0;
      if (bIns !== aIns) return bIns - aIns;
      if ((b.locked ? 1 : 0) !== (a.locked ? 1 : 0)) return (b.locked ? 1 : 0) - (a.locked ? 1 : 0);
      const rDiff = (RARITIES[b.rarity]?.order || 0) - (RARITIES[a.rarity]?.order || 0);
      if (rDiff !== 0) return rDiff;
      if ((b.reqRealm || 0) !== (a.reqRealm || 0)) return (b.reqRealm || 0) - (a.reqRealm || 0);
      if ((b.enhanceLv || 0) !== (a.enhanceLv || 0)) return (b.enhanceLv || 0) - (a.enhanceLv || 0);
      return SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot);
    });
  }

  // Xử lý Hành Trang & Trang Bị khi Tọa Hóa / Chuyển Thế sang Kiếp mới (F20: Tách Bảo Hộ ☯ khỏi Khóa 🔒)
  function processReincarnationGear(player, currentChest = []) {
    const chest = Array.isArray(currentChest) ? [...currentChest] : [];
    const equippedForTomb = [];
    if (player?.equippedGear) {
      for (const slot of SLOT_ORDER) {
        if (player.equippedGear[slot]) {
          equippedForTomb.push(JSON.parse(JSON.stringify(player.equippedGear[slot])));
        }
      }
    }

    let movedLockedCount = 0;
    let salvagedCount = 0;
    let dustGained = 0;
    const bag = Array.isArray(player?.bagGear) ? player.bagGear : [];
    const hasExplicitInsurance = Array.isArray(player?.insuredGearIds);
    const insuredSet = new Set(hasExplicitInsurance ? player.insuredGearIds.slice(0, MAX_BAG_LOCKS) : []);

    for (const item of bag) {
      if (!item) continue;
      const shouldInsure = hasExplicitInsurance ? insuredSet.has(item.uid) : !!item.locked;
      if (shouldInsure && movedLockedCount < MAX_BAG_LOCKS && chest.length < MAX_CHEST_SLOTS) {
        chest.push(JSON.parse(JSON.stringify(item)));
        movedLockedCount++;
      } else {
        salvagedCount++;
        dustGained += getSalvageValue(item);
      }
    }

    return {
      nextChest: chest.slice(0, MAX_CHEST_SLOTS),
      equippedForTomb,
      movedLockedCount,
      salvagedCount,
      dustGained
    };
  }

  return {
    MAX_BAG_SLOTS,
    MAX_CHEST_SLOTS,
    MAX_BAG_LOCKS,
    MAX_ENHANCE_LV,
    SLOT_ORDER,
    SLOTS,
    RARITIES,
    SETS,
    STAT_LABELS,
    AFFIX_POOL,
    DAO_NAME_POOL,
    formatStatValue,
    formatStatLine,
    getGearIconDataUrl,
    rollRarity,
    generateGear,
    isItemOverRealm,
    getEffectiveItemMainVal,
    getEffectiveItemAffixVal,
    getItemScore,
    getSalvageValue,
    getEnhanceCost,
    getCraftCost,
    getAffixRollRange,
    getReforgeCost,
    reforgeItemAffixes,
    getAscendRealmCost,
    ascendItemRealm,
    checkSetDelta,
    computeGearStats,
    resolveVisualAppearance,
    getDefaultDaoName,
    getDaoProfile,
    compareWithEquipped,
    sortGearList,
    processReincarnationGear
  };
})();

// ============================================================================
// window.GearHubUI — Bộ Điều Khiển Giao Diện "Túi Càn Khôn & Đạo Thể" Đa Tab
// Tab 1 (char): Đạo Thể 96×96, 6 Ô Trang Bị, Đạo Hiệu & Bảng Chỉ Số Gốc+Cộng
// Tab 2 (bag):  Hành Trang 24 Ô, Bộ Lọc, Dùng Đan Dược & Đối Chiếu Chỉ Số ▲/▼
// Tab 3 (chest): Rương Linh Khố Truyền Gia 40 Ô (Song Song Túi ↔ Rương)
// Tab 4 (wardrobe): Diện Mạo, Cải Trang & Đồng Bộ Ngoại Hình Trang Bị
// ============================================================================
window.GearHubUI = (() => {
  const ES = window.EquipmentSystem;
  let activeTab = "char";       // char | bag | chest | wardrobe
  let bagFilter = "all";        // all | gear | elixir | mats
  let chestFilter = "all";      // all | helm | armor | gloves | cloak | boots | accessory | high
  let wardrobeDir = "down";     // down | left | up | right
  let wardrobePose = "idle";    // idle | attack
  let wardrobeAgeOverride = "auto"; // auto | young | middle | elder
  let selectedSource = "bag";   // equipped | bag | chest
  let selectedId = null;        // slot name (if equipped) or item.uid
  let editingDaoName = false;
  let appBridge = null;         // cung cấp bởi game.js
  let animTimer = 0;

  function init(bridge) {
    appBridge = bridge;
    const modal = document.getElementById("status-modal");
    if (!modal || modal._ghubBound) return;
    modal._ghubBound = true;

    modal.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-ghub-tab]");
      if (tabBtn) {
        switchTab(tabBtn.dataset.ghubTab);
        return;
      }

      const filterBtn = e.target.closest("[data-bag-filter]");
      if (filterBtn) {
        bagFilter = filterBtn.dataset.bagFilter || "all";
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      }

      const chestFilterBtn = e.target.closest("[data-chest-filter]");
      if (chestFilterBtn) {
        chestFilter = chestFilterBtn.dataset.chestFilter || "all";
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      }

      const eqSlotEl = e.target.closest("[data-eq-slot]");
      if (eqSlotEl) {
        const sl = eqSlotEl.dataset.eqSlot;
        selectedSource = "equipped";
        selectedId = sl;
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      }

      const bagItemEl = e.target.closest("[data-bag-uid]");
      if (bagItemEl) {
        selectedSource = "bag";
        selectedId = bagItemEl.dataset.bagUid;
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      }

      const chestItemEl = e.target.closest("[data-chest-uid]");
      if (chestItemEl) {
        selectedSource = "chest";
        selectedId = chestItemEl.dataset.chestUid;
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      }

      const actBtn = e.target.closest("[data-ghub-action]");
      if (actBtn && !actBtn.disabled) {
        handleAction(actBtn.dataset.ghubAction, actBtn.dataset);
      }
    });

    // Click đúp trên PC để mặc / tháo / chuyển nhanh
    modal.addEventListener("dblclick", (e) => {
      const bagItemEl = e.target.closest("[data-bag-uid]");
      if (bagItemEl && appBridge) {
        const uid = bagItemEl.dataset.bagUid;
        if (activeTab === "chest" && appBridge.canAccessChest()) {
          appBridge.depositToChest(uid);
        } else {
          appBridge.equipFromBag(uid);
        }
        renderAll(true);
        return;
      }
      const chestItemEl = e.target.closest("[data-chest-uid]");
      if (chestItemEl && appBridge && appBridge.canAccessChest()) {
        appBridge.withdrawFromChest(chestItemEl.dataset.chestUid, false);
        renderAll(true);
        return;
      }
      const eqSlotEl = e.target.closest("[data-eq-slot]");
      if (eqSlotEl && appBridge) {
        appBridge.unequipSlot(eqSlotEl.dataset.eqSlot);
        renderAll(true);
      }
    });

    modal.addEventListener("keydown", (e) => {
      if (e.target && e.target.id === "dao-name-input") {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          commitDaoNameInput();
        } else if (e.key === "Escape") {
          e.preventDefault();
          editingDaoName = false;
          renderAll(true);
        }
      }
    });
  }

  function commitDaoNameInput() {
    const inp = document.getElementById("dao-name-input");
    if (inp && appBridge) {
      appBridge.setDaoName(inp.value.trim());
    }
    editingDaoName = false;
    renderAll(true);
  }

  function handleAction(act, ds) {
    if (!appBridge) return;
    switch (act) {
      case "edit-daoname":
        editingDaoName = true;
        renderAll(true);
        setTimeout(() => document.getElementById("dao-name-input")?.focus(), 20);
        return;
      case "save-daoname":
        commitDaoNameInput();
        return;
      case "cancel-daoname":
        editingDaoName = false;
        renderAll(true);
        return;
      case "random-daoname":
        appBridge.rollRandomDaoName();
        editingDaoName = false;
        renderAll(true);
        return;
      case "toggle-visual-sync":
        appBridge.toggleGearVisualSync();
        renderAll(true);
        return;
      case "equip-uid":
        appBridge.equipFromBag(ds.uid);
        renderAll(true);
        return;
      case "unequip-slot":
        appBridge.unequipSlot(ds.slot);
        renderAll(true);
        return;
      case "lock-bag":
        appBridge.toggleLockBagItem(ds.uid);
        renderAll(true);
        return;
      case "insure-bag":
        if (appBridge.toggleInsureBagItem) appBridge.toggleInsureBagItem(ds.uid);
        renderAll(true);
        return;
      case "cycle-autosalvage":
        if (appBridge.cycleAutoSalvageMode) appBridge.cycleAutoSalvageMode();
        renderAll(true);
        return;
      case "lock-chest":
        appBridge.toggleLockChestItem(ds.uid);
        renderAll(true);
        return;
      case "salvage-uid":
        appBridge.salvageBagItem(ds.uid);
        renderAll(true);
        return;
      case "salvage-bulk":
        appBridge.salvageBulkBag();
        renderAll(true);
        return;
      case "salvage-chest":
        if (appBridge.salvageChestItem) appBridge.salvageChestItem(ds.uid);
        renderAll(true);
        return;
      case "salvage-chest-bulk":
        if (appBridge.salvageBulkChest) appBridge.salvageBulkChest();
        renderAll(true);
        return;
      case "sort-bag":
        appBridge.sortBag();
        renderAll(true);
        return;
      case "sort-chest":
        appBridge.sortChest();
        renderAll(true);
        return;
      case "deposit-uid":
        appBridge.depositToChest(ds.uid);
        renderAll(true);
        return;
      case "deposit-unlocked":
        appBridge.depositAllUnlocked();
        renderAll(true);
        return;
      case "withdraw-uid":
        appBridge.withdrawFromChest(ds.uid, ds.equip === "1");
        renderAll(true);
        return;
      case "use-consumable":
        appBridge.useBagConsumable(ds.kind);
        renderAll(true);
        return;
      case "open-smith-gear":
        appBridge.openBlacksmithGearTab(ds.uid || null, ds.source || null);
        return;
      case "swap-wslot":
        if (appBridge.swapWeaponSlots) appBridge.swapWeaponSlots(Number(ds.a), Number(ds.b));
        renderAll(true);
        return;
      case "wardrobe-dir":
        wardrobeDir = ds.dir || "down";
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      case "wardrobe-pose":
        wardrobePose = wardrobePose === "attack" ? "idle" : "attack";
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      case "wardrobe-age": {
        const order = ["auto", "young", "middle", "elder"];
        wardrobeAgeOverride = order[(order.indexOf(wardrobeAgeOverride) + 1) % order.length];
        if (window.Audio8Bit) window.Audio8Bit.play("ui_click");
        renderAll(true);
        return;
      }
      default:
        break;
    }
  }

  function switchTab(tabId, silent = false) {
    const valid = ["char", "bag", "chest", "wardrobe"];
    activeTab = valid.includes(tabId) ? tabId : "char";
    editingDaoName = false;
    if (!silent && window.Audio8Bit) window.Audio8Bit.play("ui_click");

    document.querySelectorAll("[data-ghub-tab]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.ghubTab === activeTab);
    });
    for (const id of valid) {
      const pane = document.getElementById(`ghub-tab-${id}`);
      if (pane) pane.classList.toggle("hidden", id !== activeTab);
    }
    renderAll(true);
  }

  function getActiveTab() {
    return activeTab;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderGearTileHtml(item, attrName, attrVal, isSelected, playerRealmIndex, equippedItemForCompare = undefined, isInsured = false) {
    const rar = ES.RARITIES[item.rarity] || ES.RARITIES.common;
    const setDef = ES.SETS[item.setId] || ES.SETS.wanderer;
    const iconUrl = ES.getGearIconDataUrl(item.slot, item.setId, item.rarity);
    const over = ES.isItemOverRealm(item, playerRealmIndex);
    let upgradeArrow = "";
    if (equippedItemForCompare !== undefined) {
      const candScore = ES.getItemScore(item, playerRealmIndex);
      const curScore = equippedItemForCompare ? ES.getItemScore(equippedItemForCompare, playerRealmIndex) : 0;
      if (candScore > curScore) upgradeArrow = `<span class="gt-up" title="Mạnh hơn trang bị đang mặc">▲</span>`;
    }
    return `
      <button type="button" class="gear-tile rar-${item.rarity}${isSelected ? " selected" : ""}${over ? " is-overrealm" : ""}"
        ${attrName}="${escapeHtml(attrVal)}"
        title="${escapeHtml(item.name)} (${rar.name}${item.enhanceLv ? ` +${item.enhanceLv}` : ""})">
        <img src="${iconUrl}" alt="" class="gt-icon" />
        ${item.enhanceLv > 0 ? `<span class="gt-enh">+${item.enhanceLv}</span>` : ""}
        ${item.locked ? `<span class="gt-lock" title="Khóa chống phân giải">🔒</span>` : ""}
        ${isInsured ? `<span class="gt-insure" title="Bảo Hộ Luân Hồi về Rương">☯</span>` : ""}
        ${over ? `<span class="gt-seal" title="Vượt Cảnh Giới (-45% chỉ số)">封印</span>` : ""}
        ${upgradeArrow}
        <span class="gt-set-dot" style="background:${setDef.primary};"></span>
      </button>
    `;
  }

  function renderItemInspectorHtml(item, contextMode, st) {
    const { player, canChest } = st;
    if (!item) {
      return `
        <div class="gear-inspector-empty">
          <div class="gie-icon">🗡</div>
          <div><b>Chưa chọn Trang Bị</b></div>
          <p>Click vào một <b>Ô Trang Bị</b> hoặc vật phẩm trong <b>Hành Trang / Rương Linh Khố</b> để xem chi tiết thuộc tính, hiệu ứng Bộ và đối chiếu chỉ số <b>▲ / ▼</b>.</p>
        </div>
      `;
    }

    const rar = ES.RARITIES[item.rarity] || ES.RARITIES.common;
    const slotDef = ES.SLOTS[item.slot] || ES.SLOTS.helm;
    const setDef = ES.SETS[item.setId] || ES.SETS.wanderer;
    const reqRealmName = window.GAME_CONFIG.realms[item.reqRealm || 0]?.name || "Luyện Khí";
    const over = ES.isItemOverRealm(item, player.realmIndex);
    const score = ES.getItemScore(item, player.realmIndex);
    const iconUrl = ES.getGearIconDataUrl(item.slot, item.setId, item.rarity);
    const enhStr = item.enhanceLv > 0 ? ` +${item.enhanceLv}` : "";

    const mainLines = (item.mainStats || []).map(ms => {
      const eff = ES.getEffectiveItemMainVal(ms.val, item.enhanceLv || 0, over);
      return `<div class="gi-stat-main">✦ ${ES.formatStatLine(ms.key, eff)}${item.enhanceLv > 0 ? ` <small>(Cường hóa +${item.enhanceLv * 8}%)</small>` : ""}</div>`;
    }).join("");

    const affixLines = (item.affixes || []).map(af => {
      const eff = ES.getEffectiveItemAffixVal(af.val, over);
      const rng = ES.getAffixRollRange ? ES.getAffixRollRange(af.key, item.reqRealm || 0, item.rarity) : null;
      const rngStr = rng ? ` <small class="gi-range">[${rng.txt}]</small>` : "";
      return `<div class="gi-stat-affix">• ${ES.formatStatLine(af.key, eff)}${rngStr}</div>`;
    }).join("");

    const heavenLine = item.heavenPassive
      ? `<div class="gi-stat-heaven">🌟 ${escapeHtml(item.heavenPassive.label)}</div>`
      : "";

    // Đếm số món cùng Bộ đang mặc trên người
    let setEquippedCount = 0;
    for (const sl of ES.SLOT_ORDER) {
      if (player.equippedGear?.[sl]?.setId === item.setId) setEquippedCount++;
    }
    const setBonusLines = setDef.bonuses.map(b => {
      const active = setEquippedCount >= b.need;
      return `<div class="gi-set-line ${active ? "active" : ""}">(${b.need}) ${escapeHtml(b.desc)}</div>`;
    }).join("");

    // Đối chiếu ▲/▼ + Cảnh báo được/mất Mốc Bộ (2)/(4)/(6) (F20)
    let compareHtml = "";
    const curEquipped = player.equippedGear?.[item.slot] || null;
    if (contextMode !== "equipped") {
      const diffs = ES.compareWithEquipped(item, curEquipped, player.realmIndex);
      const setDelta = ES.checkSetDelta ? ES.checkSetDelta(player.equippedGear, item.slot, item) : { gained: [], lost: [] };
      const headerTxt = curEquipped
        ? `Đối chiếu với đang mặc: <b>${escapeHtml(curEquipped.name)}${curEquipped.enhanceLv ? ` +${curEquipped.enhanceLv}` : ""}</b>`
        : `Ô <b>${slotDef.name}</b> hiện đang trống:`;
      const diffPills = diffs.slice(0, 6).map(d =>
        `<span class="gi-diff ${d.delta > 0 ? "pos" : "neg"}">${escapeHtml(d.text)}</span>`
      ).join("");
      const setDeltaLines = [
        ...setDelta.gained.map(g => `<div class="gi-set-delta gain">✦ Kích hoạt Bộ ${escapeHtml(g.short)} (${g.need}): ${escapeHtml(g.desc)}</div>`),
        ...setDelta.lost.map(l => `<div class="gi-set-delta loss">⚠ Phá vỡ Bộ ${escapeHtml(l.short)} (${l.need}): ${escapeHtml(l.desc)}</div>`)
      ].join("");
      compareHtml = `
        <div class="gi-compare-box">
          <div class="gi-compare-head">${headerTxt}</div>
          <div class="gi-diff-wrap">${diffPills || "<span>Chỉ số tương đương</span>"}</div>
          ${setDeltaLines}
        </div>
      `;
    }

    // Các nút thao tác ngữ cảnh
    let actionsHtml = "";
    const salvageVal = ES.getSalvageValue(item);
    const insuredArr = Array.isArray(player.insuredGearIds) ? player.insuredGearIds : [];
    const isInsured = insuredArr.includes(item.uid);
    const blockedSalvage = !!item.locked || (contextMode === "bag" && isInsured);

    if (contextMode === "equipped") {
      actionsHtml = `
        <button type="button" class="px-btn small" data-ghub-action="unequip-slot" data-slot="${item.slot}">↩ Tháo Vào Túi</button>
        ${st.canOpenSmith ? `<button type="button" class="px-btn primary small" data-ghub-action="open-smith-gear" data-uid="${item.uid}" data-source="equipped">⚒ Luyện Khí Đường</button>` : ""}
      `;
    } else if (contextMode === "bag") {
      actionsHtml = `
        <button type="button" class="px-btn primary small" data-ghub-action="equip-uid" data-uid="${item.uid}">⚔ Mặc Lên Người</button>
        ${canChest ? `<button type="button" class="px-btn small" data-ghub-action="deposit-uid" data-uid="${item.uid}">📦 Cất Rương</button>` : ""}
        <button type="button" class="px-btn small" data-ghub-action="lock-bag" data-uid="${item.uid}" title="Khóa không giới hạn chống phân giải nhầm">${item.locked ? "🔓 Bỏ Khóa" : "🔒 Khóa"}</button>
        <button type="button" class="px-btn small ${isInsured ? "primary" : ""}" data-ghub-action="insure-bag" data-uid="${item.uid}" title="Bảo Hộ tối đa ${ES.MAX_BAG_LOCKS} món trong Túi tự bay về Rương khi Luân Hồi">${isInsured ? "☯ Đã Bảo Hộ" : `☯ Bảo Hộ (${insuredArr.length}/${ES.MAX_BAG_LOCKS})`}</button>
        ${st.canOpenSmith ? `<button type="button" class="px-btn small" data-ghub-action="open-smith-gear" data-uid="${item.uid}" data-source="bag">⚒ Rèn/Tẩy</button>` : ""}
        <button type="button" class="px-btn danger small ${blockedSalvage ? "disabled" : ""}" data-ghub-action="salvage-uid" data-uid="${item.uid}" ${blockedSalvage ? "disabled" : ""}>♻ Phân Giải (+${salvageVal} ⚙)</button>
      `;
    } else if (contextMode === "chest") {
      if (canChest) {
        actionsHtml = `
          <button type="button" class="px-btn primary small" data-ghub-action="withdraw-uid" data-uid="${item.uid}" data-equip="1">⚔ Mặc Thẳng</button>
          <button type="button" class="px-btn small" data-ghub-action="withdraw-uid" data-uid="${item.uid}" data-equip="0">📥 Lấy Về Túi</button>
          <button type="button" class="px-btn small" data-ghub-action="lock-chest" data-uid="${item.uid}">${item.locked ? "🔓 Mở Khóa" : "🔒 Khóa Giữ"}</button>
          ${st.canOpenSmith ? `<button type="button" class="px-btn small" data-ghub-action="open-smith-gear" data-uid="${item.uid}" data-source="chest">⚒ Rèn/Tẩy</button>` : ""}
          <button type="button" class="px-btn danger small ${item.locked ? "disabled" : ""}" data-ghub-action="salvage-chest" data-uid="${item.uid}" ${item.locked ? "disabled" : ""}>♻ Tách (+${salvageVal} ⚙)</button>
        `;
      } else {
        actionsHtml = `<span class="gi-remote-note">📍 Hãy về Quảng Trường Làng Tán Tu bấm <b>[G]</b> bên cạnh <b>Rương Linh Khố</b> để lấy món này!</span>`;
      }
    }

    return `
      <div class="gear-inspector-card" style="border-color:${rar.border};">
        <div class="gi-head" style="background:${rar.bg};">
          <img src="${iconUrl}" alt="" class="gi-big-icon" />
          <div class="gi-title-col">
            <div class="gi-name" style="color:${rar.textDark};">${escapeHtml(item.name)}${enhStr} ${item.locked ? "🔒" : ""}${isInsured && contextMode === "bag" ? " ☯" : ""}</div>
            <div class="gi-tags">
              <span class="gi-tag" style="background:${rar.border};color:#fff;">${rar.name}</span>
              <span class="gi-tag">${slotDef.icon} ${slotDef.name}</span>
              <span class="gi-tag">⚡ Đạo Lực: ${score}</span>
            </div>
            <div class="gi-req ${over ? "warn" : ""}">
              Cảnh giới: <b>${reqRealmName}</b>${over ? " • 🔒 Vượt Cảnh (-45% chỉ số — Giải ấn ở Luyện Khí Đường)" : (item.unsealed ? " • 🔓 Đã Giải Ấn" : "")}
            </div>
          </div>
        </div>

        <div class="gi-body">
          <div class="gi-actions">${actionsHtml}</div>
          <div class="gi-section">
            ${mainLines}
            ${affixLines}
            ${heavenLine}
          </div>

          ${compareHtml}

          <div class="gi-set-box">
            <div class="gi-set-title">${setDef.icon} ${escapeHtml(setDef.name)} <span>[Đang mặc: ${setEquippedCount}/6]</span></div>
            ${setBonusLines}
          </div>

          <div class="gi-lore">“${escapeHtml(setDef.lore)}”</div>
        </div>
      </div>
    `;
  }

  function renderTabChar(st) {
    const { player, codex, totalCommissions, curMap } = st;
    const gs = player.gearStats || ES.computeGearStats(player);
    const prof = ES.getDaoProfile(player, codex, totalCommissions);

    // 1. Đạo Hiệu & Hồ Sơ
    const idBox = document.getElementById("ghub-dao-identity");
    if (idBox) {
      const gSym = player.gender === "female" ? "♀" : "♂";
      const dewTag = (player.spiritDewTimer || 0) > 0 ? ` • 💧Linh Lộ ${Math.ceil(player.spiritDewTimer)}s` : "";
      const luuTag = (player.luuBuffTimer || 0) > 0 ? ` • 🍃Lưu Khí ${Math.ceil(player.luuBuffTimer)}s` : "";
      const nameRowHtml = editingDaoName
        ? `
          <div class="dao-name-edit-row">
            <input type="text" id="dao-name-input" maxlength="22" value="${escapeHtml(prof.daoName)}" placeholder="Nhập Đạo Hiệu..." />
            <button type="button" class="px-btn primary small" data-ghub-action="save-daoname">Lưu</button>
            <button type="button" class="px-btn small" data-ghub-action="random-daoname" title="Quay Đạo Hiệu cổ phong">🎲</button>
            <button type="button" class="px-btn danger small" data-ghub-action="cancel-daoname">✖</button>
          </div>
        `
        : `
          <div class="dao-name-row">
            <b class="dao-name-txt">☯ ${escapeHtml(prof.daoName)}</b>
            <button type="button" class="dao-mini-btn" data-ghub-action="edit-daoname" title="Đặt / Đổi Đạo Hiệu lưu truyền vạn kiếp">✏ Đổi Đạo Hiệu</button>
            <span class="dao-power-pill">⚔ Đạo Hạnh: <b>${prof.daoPower}</b></span>
          </div>
        `;

      const html = `
        ${nameRowHtml}
        <div class="dao-meta-line">
          <span class="title-pill">${escapeHtml(prof.title)}</span>
          <span><b>${player.getRealm().name}</b> • Kiếp #${player.lifeNumber} • ${gSym} ${player.getAgeLabel()}</span>
        </div>
        <div class="dao-meta-sub">
          Thọ Nguyên: <b>${Math.ceil(player.lifespan)}/${Math.ceil(player.maxLifespan)} năm</b>${curMap?.isSafeZone ? " (An toàn)" : ""}${dewTag}${luuTag}
          • Nội tại Tuổi: <i>${player.getAgePassiveText()}</i>
        </div>
      `;
      if (idBox._lastHtml !== html && !editingDaoName) {
        idBox._lastHtml = html;
        idBox.innerHTML = html;
      } else if (editingDaoName && !document.getElementById("dao-name-input")) {
        idBox._lastHtml = "";
        idBox.innerHTML = html;
      }
    }

    // 2. 6 Ô Trang Bị quanh Đạo Thể
    const renderSlotBtn = (slot) => {
      const def = ES.SLOTS[slot];
      const it = player.equippedGear?.[slot] || null;
      const isSel = selectedSource === "equipped" && selectedId === slot;
      if (!it) {
        return `
          <button type="button" class="pd-slot empty${isSel ? " selected" : ""}" data-eq-slot="${slot}">
            <span class="pd-slot-ico">${def.icon}</span>
            <span class="pd-slot-lbl">${def.name}</span>
            <span class="pd-slot-sub">Trống</span>
          </button>
        `;
      }
      const rar = ES.RARITIES[it.rarity] || ES.RARITIES.common;
      const iconUrl = ES.getGearIconDataUrl(slot, it.setId, it.rarity);
      const over = ES.isItemOverRealm(it, player.realmIndex);
      return `
        <button type="button" class="pd-slot filled rar-${it.rarity}${isSel ? " selected" : ""}" data-eq-slot="${slot}" style="border-color:${rar.border};">
          <img src="${iconUrl}" alt="" class="pd-item-img" />
          <span class="pd-slot-lbl" style="color:${rar.textDark};">${escapeHtml(it.name)}${it.enhanceLv ? ` +${it.enhanceLv}` : ""}</span>
          <span class="pd-slot-sub">${rar.short}${over ? " • 🔒Vượt Cảnh" : ""}</span>
        </button>
      `;
    };

    const leftCol = document.getElementById("pd-slots-left");
    const rightCol = document.getElementById("pd-slots-right");
    if (leftCol) {
      const hL = ["helm", "armor", "gloves"].map(renderSlotBtn).join("");
      if (leftCol._lastHtml !== hL) { leftCol._lastHtml = hL; leftCol.innerHTML = hL; }
    }
    if (rightCol) {
      const hR = ["cloak", "boots", "accessory"].map(renderSlotBtn).join("");
      if (rightCol._lastHtml !== hR) { rightCol._lastHtml = hR; rightCol.innerHTML = hR; }
    }

    const syncBtn = document.getElementById("btn-gear-visual-sync");
    if (syncBtn) {
      const syncOn = player.syncGearVisuals !== false;
      const txt = syncOn ? "👁 Ngoại Hình: Theo Trang Bị" : "🎭 Ngoại Hình: Cải Trang";
      if (syncBtn.textContent !== txt) syncBtn.textContent = txt;
      syncBtn.classList.toggle("active", syncOn);
    }

    // Nút đảo thứ tự Ô Kiếm (Ô 1 + Ô 2 quyết định Hợp Bích — F4)
    const elemSlotsEl = document.getElementById("elem-slots");
    if (elemSlotsEl) {
      let swapBox = document.getElementById("ghub-weapon-swap-row");
      if (!swapBox) {
        swapBox = document.createElement("div");
        swapBox.id = "ghub-weapon-swap-row";
        swapBox.className = "wslot-swap-row";
        elemSlotsEl.insertAdjacentElement("afterend", swapBox);
      }
      const canSwap = !!(curMap?.isSafeZone || curMap?.isSandbox) && (player.weaponSlots?.length || 0) >= 2;
      if (canSwap) {
        const has3 = (player.weaponSlots?.length || 0) >= 3;
        const sHtml = `
          <span class="tiny-note">Hợp Bích ưu tiên Ô 1+2:</span>
          <button type="button" class="px-btn small" data-ghub-action="swap-wslot" data-a="0" data-b="1">⇄ Đảo Ô 1↔2</button>
          ${has3 ? `<button type="button" class="px-btn small" data-ghub-action="swap-wslot" data-a="1" data-b="2">⇄ Đảo Ô 2↔3</button>` : ""}
        `;
        swapBox.classList.remove("hidden");
        if (swapBox._lastHtml !== sHtml) { swapBox._lastHtml = sHtml; swapBox.innerHTML = sHtml; }
      } else {
        swapBox.classList.add("hidden");
      }
    }

    // 3. Cột phải Tab 1: Nếu đang chọn 1 Ô Trang Bị đang mặc có đồ -> hiện thẻ nhanh ở trên + Bảng 3 Nhóm Chỉ Số Gốc+Cộng
    const eqInspector = document.getElementById("ghub-char-eq-inspector");
    if (eqInspector) {
      const selEq = (selectedSource === "equipped" && selectedId && player.equippedGear?.[selectedId])
        ? player.equippedGear[selectedId]
        : null;
      const eqHtml = selEq ? renderItemInspectorHtml(selEq, "equipped", st) : "";
      eqInspector.classList.toggle("hidden", !selEq);
      if (eqInspector._lastHtml !== eqHtml) {
        eqInspector._lastHtml = eqHtml;
        eqInspector.innerHTML = eqHtml;
      }
    }

    const statsBox = document.getElementById("ghub-char-stats-breakdown");
    if (statsBox) {
      const r = player.getRealm();
      const baseHp = player.getAgeTier() === "elder" ? Math.round(r.maxHp * 0.90) : r.maxHp;
      const bonusHp = player.maxHp - baseHp;
      const baseQi = r.maxQi;
      const bonusQi = player.maxQi - baseQi;

      const slashDmg = Math.round(player.getStancePreviewDamage ? player.getStancePreviewDamage("slash") : player.computeBaseSwordDamage(24));
      const thrustDmg = Math.round(player.getStancePreviewDamage ? player.getStancePreviewDamage("thrust") : player.computeBaseSwordDamage(19));
      const slamDmg = Math.round(player.getStancePreviewDamage ? player.getStancePreviewDamage("slam") : player.computeBaseSwordDamage(42));

      const baseCrit = Math.round(((player.getAgeTier() === "elder" ? 0.30 : 0.06) + (player.daoTalents?.kiemDao || 0) * 0.04) * 100);
      const totalCrit = Math.min(95, Math.round(player.getEffectiveCritChance() * 100));
      const critMultPct = Math.round(player.getEffectiveCritMult() * 100);
      const atkSpdBonus = Math.round(((player.getAgeTier() === "young" ? 10 : 0) + gs.atkSpdPct + (player.inArrayBuff ? 12 : 0)));

      const pRes = Math.min(80, gs.hazardResPct + gs.poisonResPct);
      const lRes = Math.min(80, gs.hazardResPct + gs.lavaResPct);
      const tRes = Math.min(80, gs.hazardResPct + gs.thunderResPct);

      const qiRegenSec = player.getEffectiveQiRegenRate ? player.getEffectiveQiRegenRate().toFixed(1) : "8.4";
      const magnetTotal = 95 + player.getMagnetBonus();
      const forgeBonusPct = Math.round((player.getForgeSpeedMult() - 1) * 100);

      const setSummaryHtml = gs.activeSets.length > 0
        ? gs.activeSets.map(s => {
            const activeDesc = s.unlocked.length
              ? s.unlocked.map(u => `(${u.need}) ${escapeHtml(u.desc)}`).join(" • ")
              : "Cần đủ 2 món cùng bộ để kích hoạt";
            return `<div class="cs-set-row"><b>${s.icon} ${escapeHtml(s.name)} [${s.count}/6]:</b> <span>${activeDesc}</span></div>`;
          }).join("")
        : `<div class="cs-empty-note">Chưa mặc Bộ Trang Bị (Săn Thủ Lĩnh Alpha / Rương Gỗ hoặc rèn tại Luyện Khí Đường)</div>`;

      const scrollList = player.getScrollDisplayList();
      const scrollHtml = scrollList.length
        ? `<div class="cs-set-row"><b>📜 Chân Kinh:</b> <span>${escapeHtml(scrollList.join(" • "))}</span></div>`
        : "";

      const bHtml = `
        <div class="cs-group">
          <h4>⚔ Nhóm Công Phạt</h4>
          <div class="cs-grid">
            <div>Cắt [J] / Đâm [K] / Đập [L]: <b>${slashDmg} / ${thrustDmg} / ${slamDmg}</b></div>
            <div>Tỷ Lệ Bạo Kích: <b>${totalCrit}%</b> <small>(${baseCrit}% +${Math.max(0, totalCrit - baseCrit)}%)</small></div>
            <div>ST Bạo Kích: <b>${critMultPct}%</b> <small>(150% +${critMultPct - 150}%)</small></div>
            <div>Tốc Xuất Chiêu: <b>+${atkSpdBonus}%</b></div>
            <div>Uy Lực Tuyệt Kỹ: <b>+${Math.round(gs.skillDmgPct)}%</b></div>
            <div>Hút Huyết Bạo Kích: <b>+${Math.round(gs.critHeal)} HP</b></div>
          </div>
        </div>

        <div class="cs-group">
          <h4>🛡 Nhóm Hộ Thể &amp; Kháng Tuyệt Địa</h4>
          <div class="cs-grid">
            <div>Sinh Lực: <b>${Math.round(player.hp)}/${player.maxHp}</b> <small>(${baseHp} +${bonusHp})</small></div>
            <div>Hộ Thể Giáp: <b>${gs.armorPct}%</b> <small>giảm sát thương</small></div>
            <div>Tự Hồi Huyết: <b>+${gs.hpRegen.toFixed(1)} HP/s</b></div>
            <div>Kháng Độc / Hỏa / Lôi: <b>${pRes}% / ${lRes}% / ${tRes}%</b></div>
          </div>
        </div>

        <div class="cs-group">
          <h4>🍃 Nhóm Thân Pháp &amp; Đạo Vận</h4>
          <div class="cs-grid">
            <div>Linh Lực: <b>${Math.round(player.qi)}/${player.maxQi}</b> <small>(${baseQi} +${bonusQi})</small></div>
            <div>Hồi Khí / Giảm CD: <b>${qiRegenSec}/s</b> • <b>-${gs.cdrPct}% CD</b></div>
            <div>Tốc Chạy / Chạy Bộ: <b>${player.getEffectiveMoveSpeed(false)} / ${player.getEffectiveMoveSpeed(true)}</b></div>
            <div>Tầm Hút / Tốc Rèn: <b>${magnetTotal}px</b> • <b>+${forgeBonusPct}%</b></div>
            <div>Đạo Vận Rớt Đồ ★: <b>+${Math.round(gs.luckPct)}%</b></div>
            <div>Tu Vi Cảnh Giới: <b>${player.exp}/${r.expNeed}</b></div>
          </div>
        </div>

        <div class="cs-group">
          <h4>✦ Bộ Trang Bị (${gs.equippedCount}/6 Ô) &amp; Chân Kinh Đang Vận Hành</h4>
          ${setSummaryHtml}
          ${scrollHtml}
        </div>
      `;
      if (statsBox._lastHtml !== bHtml) {
        statsBox._lastHtml = bHtml;
        statsBox.innerHTML = bHtml;
      }
    }
  }

  function renderTabBag(st) {
    const { player, inventory } = st;
    const bag = Array.isArray(player.bagGear) ? player.bagGear : [];
    const bm = inventory.biomeMats || { wood: 0, ice: 0, fire: 0, thunder: 0 };
    const insuredSet = new Set(Array.isArray(player.insuredGearIds) ? player.insuredGearIds : []);

    // Tự động chọn món đầu tiên trong túi nếu chưa chọn món hợp lệ
    let activeItem = null;
    if (selectedSource === "bag" && selectedId) {
      activeItem = bag.find(x => x.uid === selectedId) || null;
    }
    if (!activeItem && bag.length > 0) {
      selectedSource = "bag";
      selectedId = bag[0].uid;
      activeItem = bag[0];
    }

    const resBar = document.getElementById("ghub-bag-resources");
    if (resBar) {
      const rHtml = `
        <span class="res-chip gold">⚙ Tinh Thiết: <b>${inventory.refineDust || 0}</b></span>
        <span class="res-chip">💎 Quặng: <b>${inventory.ores || 0}</b></span>
        <span class="res-chip">🌿 Thảo: <b>${inventory.herbs || 0}</b></span>
        <span class="res-chip">★ Thượng: <b>${inventory.highMats || 0}</b></span>
        <span class="res-chip">• Trung: <b>${inventory.normMats || 0}</b></span>
        <span class="res-chip">✖ Hỏng: <b>${inventory.dmgMats || 0}</b></span>
        <span class="res-chip">🌲${bm.wood || 0} ❄${bm.ice || 0} 🔥${bm.fire || 0} ⚡${bm.thunder || 0}</span>
      `;
      if (resBar._lastHtml !== rHtml) { resBar._lastHtml = rHtml; resBar.innerHTML = rHtml; }
    }

    // Nút Tự Động Phân Giải khi nhặt (F20)
    const autoBtn = document.getElementById("btn-auto-salvage");
    if (autoBtn) {
      const mode = player.autoSalvageMode || "off";
      const lblMap = {
        off: "⚙ Tự Tách: TẮT",
        common: "⚙ Tự Tách: Phàm",
        spirit: "⚙ Tự Tách: Phàm+Linh"
      };
      const txt = lblMap[mode] || lblMap.off;
      if (autoBtn.textContent !== txt) autoBtn.textContent = txt;
      autoBtn.classList.toggle("active", mode !== "off");
    }

    document.querySelectorAll("[data-bag-filter]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.bagFilter === bagFilter);
      if (btn.dataset.bagFilter === "gear") {
        btn.textContent = `🛡 Trang Bị (${bag.length}/${ES.MAX_BAG_SLOTS})`;
      }
    });

    const bagBody = document.getElementById("ghub-bag-content");
    if (bagBody) {
      const showGear = bagFilter === "all" || bagFilter === "gear";
      const showElixir = bagFilter === "all" || bagFilter === "elixir";
      const showMats = bagFilter === "all" || bagFilter === "mats";

      let gearSection = "";
      if (showGear) {
        const slotsHtml = [];
        for (let i = 0; i < ES.MAX_BAG_SLOTS; i++) {
          const it = bag[i];
          if (it) {
            const curEq = player.equippedGear?.[it.slot] || null;
            slotsHtml.push(renderGearTileHtml(it, "data-bag-uid", it.uid, activeItem?.uid === it.uid, player.realmIndex, curEq, insuredSet.has(it.uid)));
          } else {
            slotsHtml.push(`<div class="gear-tile empty-slot" aria-hidden="true"></div>`);
          }
        }
        gearSection = `
          <div class="bag-sec-head">
            <span>🛡 Ngăn Trang Bị (<b>${bag.length}/${ES.MAX_BAG_SLOTS}</b> • 🔒Khóa chống tách • ☯Bảo Hộ <b>${insuredSet.size}/${ES.MAX_BAG_LOCKS}</b> tự về Rương khi Luân Hồi)</span>
          </div>
          <div class="gear-grid-24">${slotsHtml.join("")}</div>
        `;
      }

      let elixirSection = "";
      if (showElixir) {
        const elix = player.elixirs || {};
        const rows = [
          { kind: "herb",    name: "🌿 Linh Thảo Hồi Nguyên", cnt: inventory.herbs || 0, desc: "Ăn trực tiếp [X]: Hồi ngay +30 HP & +20 Linh Lực" },
          { kind: "linh_lo", name: "💧 Bình Tụ Khí Linh Lộ", cnt: elix.linh_lo || 0, desc: "Mang theo dã ngoại (tối đa 3): Hồi 50% HP/Khí & +18s khóa Thọ Nguyên" },
          { kind: "tho",     name: "🍑 Dưỡng Thọ Đan", cnt: elix.tho || 0, desc: "Uống ngay: +10 năm Thọ Nguyên & Hồi 40% HP" },
          { kind: "han",     name: "❄ Hàn Tức Đan", cnt: elix.han || 0, desc: "Uống ngoài trận: Hồi +45% Linh Lực (hoặc dùng trong Kinh Mạch)" },
          { kind: "luu",     name: "🍃 Lưu Khí Đan", cnt: elix.luu || 0, desc: "Uống ngoài trận: +20% Tốc chạy & +40% Hồi Khí trong 45s" },
          { kind: "pha",     name: "⚡ Phá Chướng Đan", cnt: elix.pha || 0, desc: "Uống ngoài trận: Tăng ngay +35 Tu Vi Cảnh Giới" }
        ];
        elixirSection = `
          <div class="bag-sec-head" style="margin-top:6px;"><span>⚗ Đan Dược &amp; Linh Lộ Dùng Nhanh (Phím tắt Đai Lưng [X])</span></div>
          <div class="consumable-list">
            ${rows.map(r => `
              <div class="cons-row ${r.cnt > 0 ? "" : "empty"}">
                <div>
                  <b>${r.name}</b> <span class="cons-cnt">x${r.cnt}</span>
                  <div class="cons-desc">${r.desc}</div>
                </div>
                <button type="button" class="px-btn small ${r.cnt > 0 ? "primary" : "disabled"}" data-ghub-action="use-consumable" data-kind="${r.kind}" ${r.cnt > 0 ? "" : "disabled"}>🍵 Dùng</button>
              </div>
            `).join("")}
          </div>
        `;
      }

      let matsSection = "";
      if (showMats && bagFilter === "mats") {
        matsSection = `
          <div class="bag-sec-head" style="margin-top:6px;"><span>💎 Kho Linh Tài Tu Luyện (Cộng dồn không tốn ô Trang Bị)</span></div>
          <div class="mats-detail-grid">
            <div class="mat-card"><b>⚙ Tinh Thiết (${inventory.refineDust || 0})</b><span>Thu từ phân giải Trang Bị; dùng Rèn, Tẩy Luyện &amp; Cường Hóa +1→+10</span></div>
            <div class="mat-card"><b>★ Linh Tài Thượng Phẩm (${inventory.highMats || 0})</b><span>Săn đủ Chuỗi 2 Bước; dùng Luyện Đan, Tàng Kinh Các &amp; Thăng Bậc Bảo Giáp</span></div>
            <div class="mat-card"><b>• Linh Tài Trung Phẩm (${inventory.normMats || 0})</b><span>Săn thú thường; dùng Dung Luyện Khoáng &amp; Tôi Kiếm</span></div>
            <div class="mat-card"><b>✖ Xác Thú Hỏng (${inventory.dmgMats || 0})</b><span>Đánh phạm đòn Kỵ; mang về Dược Đường tinh lọc thành Thảo Dược</span></div>
            <div class="mat-card"><b>💎 Khoáng Thạch (${inventory.ores || 0}) &amp; 🌿 Linh Thảo (${inventory.herbs || 0})</b><span>Khai thác vật thể trên bản đồ (tái sinh sau 120s); dùng Luyện Khí &amp; Luyện Đan</span></div>
            <div class="mat-card"><b>Linh Tài 4 Vùng</b><span>🌲Mộc: ${bm.wood || 0} • ❄Băng: ${bm.ice || 0} • 🔥Hỏa: ${bm.fire || 0} • ⚡Lôi: ${bm.thunder || 0}</span></div>
          </div>
        `;
      }

      const fullHtml = gearSection + elixirSection + matsSection;
      if (bagBody._lastHtml !== fullHtml) {
        bagBody._lastHtml = fullHtml;
        bagBody.innerHTML = fullHtml;
      }
    }

    const insp = document.getElementById("ghub-bag-inspector");
    if (insp) {
      const iHtml = renderItemInspectorHtml(activeItem, "bag", st);
      if (insp._lastHtml !== iHtml) { insp._lastHtml = iHtml; insp.innerHTML = iHtml; }
    }
  }

  function renderTabChest(st) {
    const { player, chestItems, canChest } = st;
    const bag = Array.isArray(player.bagGear) ? player.bagGear : [];
    const chest = Array.isArray(chestItems) ? chestItems : [];
    const insuredSet = new Set(Array.isArray(player.insuredGearIds) ? player.insuredGearIds : []);

    const filteredChest = chest.filter(it => {
      if (!it) return false;
      if (chestFilter === "all") return true;
      if (chestFilter === "high") return it.rarity === "earth" || it.rarity === "heaven";
      return it.slot === chestFilter;
    });

    document.querySelectorAll("[data-chest-filter]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.chestFilter === chestFilter);
    });

    const banner = document.getElementById("ghub-chest-banner");
    if (banner) {
      banner.className = `chest-status-banner ${canChest ? "near" : "remote"}`;
      const bTxt = canChest
        ? `🟢 ĐANG MỞ CẠNH RƯƠNG LINH KHỐ (${chest.length}/${ES.MAX_CHEST_SLOTS} Ô) — Click 1 chạm hoặc đúp chuột để Cất / Lấy / Phân Giải (Bảo toàn vĩnh viễn xuyên mọi Kiếp!)`
        : `👁 CHẾ ĐỘ XEM TỪ XA (${chest.length}/${ES.MAX_CHEST_SLOTS} Ô) — Hãy về Quảng Trường Làng Tán Tu bấm [G] bên cạnh Rương Linh Khố để Cất / Lấy đồ!`;
      if (banner.textContent !== bTxt) banner.textContent = bTxt;
    }

    const depAllBtn = document.getElementById("btn-deposit-unlocked");
    if (depAllBtn) {
      depAllBtn.disabled = !canChest || bag.length === 0;
      depAllBtn.classList.toggle("disabled", !canChest || bag.length === 0);
    }

    const chestSalvBulkBtn = document.getElementById("btn-salvage-chest-bulk");
    if (chestSalvBulkBtn) {
      const hasSalvageable = canChest && chest.some(g => g && !g.locked && (g.rarity === "common" || g.rarity === "spirit"));
      chestSalvBulkBtn.disabled = !hasSalvageable;
      chestSalvBulkBtn.classList.toggle("disabled", !hasSalvageable);
    }

    let inspectedItem = null;
    let inspectedMode = "chest";
    if (selectedSource === "chest" && selectedId) {
      inspectedItem = chest.find(x => x.uid === selectedId) || null;
      inspectedMode = "chest";
    } else if (selectedSource === "bag" && selectedId) {
      inspectedItem = bag.find(x => x.uid === selectedId) || null;
      inspectedMode = "bag";
    }
    if (!inspectedItem) {
      if (filteredChest.length > 0) {
        selectedSource = "chest";
        selectedId = filteredChest[0].uid;
        inspectedItem = filteredChest[0];
        inspectedMode = "chest";
      } else if (bag.length > 0) {
        selectedSource = "bag";
        selectedId = bag[0].uid;
        inspectedItem = bag[0];
        inspectedMode = "bag";
      }
    }

    const bagGrid = document.getElementById("ghub-chest-bag-grid");
    if (bagGrid) {
      const bSlots = [];
      for (let i = 0; i < ES.MAX_BAG_SLOTS; i++) {
        const it = bag[i];
        if (it) {
          const isSel = inspectedMode === "bag" && inspectedItem?.uid === it.uid;
          const curEq = player.equippedGear?.[it.slot] || null;
          bSlots.push(renderGearTileHtml(it, "data-bag-uid", it.uid, isSel, player.realmIndex, curEq, insuredSet.has(it.uid)));
        } else {
          bSlots.push(`<div class="gear-tile empty-slot" aria-hidden="true"></div>`);
        }
      }
      const bHtml = bSlots.join("");
      if (bagGrid._lastHtml !== bHtml) { bagGrid._lastHtml = bHtml; bagGrid.innerHTML = bHtml; }
    }

    const chestGrid = document.getElementById("ghub-chest-storage-grid");
    if (chestGrid) {
      const cSlots = [];
      const totalSlots = chestFilter === "all" ? ES.MAX_CHEST_SLOTS : Math.max(16, filteredChest.length);
      for (let i = 0; i < totalSlots; i++) {
        const it = filteredChest[i];
        if (it) {
          const isSel = inspectedMode === "chest" && inspectedItem?.uid === it.uid;
          const curEq = player.equippedGear?.[it.slot] || null;
          cSlots.push(renderGearTileHtml(it, "data-chest-uid", it.uid, isSel, player.realmIndex, curEq, false));
        } else {
          cSlots.push(`<div class="gear-tile empty-slot" aria-hidden="true"></div>`);
        }
      }
      const cHtml = cSlots.join("");
      if (chestGrid._lastHtml !== cHtml) { chestGrid._lastHtml = cHtml; chestGrid.innerHTML = cHtml; }
    }

    const bagCntEl = document.getElementById("ghub-chest-bag-cnt");
    if (bagCntEl) bagCntEl.textContent = `${bag.length}/${ES.MAX_BAG_SLOTS}`;
    const chestCntEl = document.getElementById("ghub-chest-cnt");
    if (chestCntEl) chestCntEl.textContent = `${chest.length}/${ES.MAX_CHEST_SLOTS}`;

    const insp = document.getElementById("ghub-chest-inspector");
    if (insp) {
      const iHtml = renderItemInspectorHtml(inspectedItem, inspectedMode, st);
      if (insp._lastHtml !== iHtml) { insp._lastHtml = iHtml; insp.innerHTML = iHtml; }
    }
  }

  function drawPaperDollCanvas(canvasId, player, dir = "down", poseMode = "idle", ageOverride = "auto") {
    const cnv = document.getElementById(canvasId);
    const cv = window.CharVisuals;
    if (!cnv || !cv || !player) return;
    const g = cnv.getContext("2d");
    g.clearRect(0, 0, cnv.width, cnv.height);
    g.imageSmoothingEnabled = false;

    const cx = Math.round(cnv.width * 0.5);
    const cy = Math.round(cnv.height - 14);
    const res = player.getResonance();
    const mainB = player.weaponSlots.length ? window.GAME_CONFIG.biomes.find(b => b.id === player.weaponSlots[0]) : null;
    const auraCol = res ? res.color : (mainB ? mainB.accentColor : "#26c9ba");
    const effApp = player.getEffectiveAppearance ? player.getEffectiveAppearance() : player.appearance;
    const previewTier = (ageOverride && ageOverride !== "auto") ? ageOverride : player.getAgeTier();

    let row = cv.ROWS.IDLE_DOWN;
    if (poseMode === "attack") {
      row = dir === "up" ? cv.ROWS.SLASH1_UP : (dir === "left" || dir === "right" ? cv.ROWS.SLASH1_SIDE : cv.ROWS.SLASH1_DOWN);
    } else {
      row = dir === "up" ? cv.ROWS.IDLE_UP : (dir === "left" || dir === "right" ? cv.ROWS.IDLE_SIDE : cv.ROWS.IDLE_DOWN);
    }

    g.save();
    g.translate(cx, cy);
    cv.drawUnderAura(g, player.realmIndex, animTimer, auraCol, "IDLE", false, effApp);
    cv.drawBackAura(g, player.realmIndex, animTimer, auraCol, false, effApp);

    const sheet = cv.getCharacterSheet({
      gender: player.gender,
      ageTier: previewTier,
      realmIndex: player.realmIndex,
      corrupted: false,
      appearance: effApp
    }, row);
    if (cv.ensureRowBaked) cv.ensureRowBaked(sheet, row);

    const frame = poseMode === "attack"
      ? (Math.floor(animTimer * 7.5) % 8)
      : (Math.floor(animTimer * 3.2) % 6);

    g.save();
    if (dir === "left") g.scale(-1, 1);
    g.drawImage(sheet, frame * cv.CELL, row * cv.CELL, cv.CELL, cv.CELL, -48, -85, 96, 96);
    g.restore();

    if (poseMode === "attack") {
      const ang = dir === "up" ? -Math.PI * 0.5 : (dir === "left" ? Math.PI : (dir === "right" ? 0 : Math.PI * 0.5));
      const swing = Math.sin((frame / 8) * Math.PI) * 0.9 - 0.35;
      player.drawBladeAt(g, Math.cos(ang) * 20, -34 + Math.sin(ang) * 14, ang + swing, 36, 1, auraCol);
    }
    g.restore();
  }

  function renderAll(force = false) {
    if (!appBridge) return;
    const st = appBridge.getHubState();
    if (!st || !st.isOpen || !st.player) return;

    animTimer = st.player.idleCycle || (performance.now() * 0.001);

    // Cập nhật số lượng trên các nút Tab đầu trang
    const bagTabBtn = document.getElementById("ghub-btn-bag");
    if (bagTabBtn) {
      const bTxt = `🎒 Hành Trang (${st.player.bagGear?.length || 0}/${ES.MAX_BAG_SLOTS})`;
      if (bagTabBtn.textContent !== bTxt) bagTabBtn.textContent = bTxt;
    }
    const chestTabBtn = document.getElementById("ghub-btn-chest");
    if (chestTabBtn) {
      const cTxt = `📦 Linh Khố (${st.chestItems?.length || 0}/${ES.MAX_CHEST_SLOTS})${st.canChest ? " 🟢" : ""}`;
      if (chestTabBtn.textContent !== cTxt) chestTabBtn.textContent = cTxt;
    }

    if (activeTab === "char") {
      renderTabChar(st);
      drawPaperDollCanvas("paperDollCanvas", st.player, "down", "idle", "auto");
    } else if (activeTab === "bag") {
      renderTabBag(st);
    } else if (activeTab === "chest") {
      renderTabChest(st);
    } else if (activeTab === "wardrobe") {
      drawPaperDollCanvas("wardrobeDollCanvas", st.player, wardrobeDir, wardrobePose, wardrobeAgeOverride);
      document.querySelectorAll("[data-ghub-action='wardrobe-dir']").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.dir === wardrobeDir);
      });
      const poseBtn = document.getElementById("btn-wardrobe-pose");
      if (poseBtn) {
        poseBtn.textContent = wardrobePose === "attack" ? "⚔ Thế: Xuất Kiếm" : "🧘 Thế: Đứng Tĩnh";
        poseBtn.classList.toggle("active", wardrobePose === "attack");
      }
      const ageBtn = document.getElementById("btn-wardrobe-age");
      if (ageBtn) {
        const ageLabels = { auto: "⏱ Tuổi: Thật", young: "🌱 Xem: Thanh Niên", middle: "🧔 Xem: Trung Niên", elder: "🧙 Xem: Lão Niên" };
        ageBtn.textContent = ageLabels[wardrobeAgeOverride] || ageLabels.auto;
        ageBtn.classList.toggle("active", wardrobeAgeOverride !== "auto");
      }
      const syncBtnW = document.getElementById("btn-wardrobe-visual-sync");
      if (syncBtnW) {
        const syncOn = st.player.syncGearVisuals !== false;
        syncBtnW.textContent = syncOn
          ? "👁 Đang ưu tiên Ngoại Hình Trang Bị (Click để chuyển sang Cải Trang Tự Do)"
          : "🎭 Đang dùng Cải Trang Tự Do (Click để hiển thị theo Trang Bị đang mặc)";
      }
    }
  }

  return {
    init,
    switchTab,
    getActiveTab,
    getPreviewAgeTier: () => (activeTab === "wardrobe" && wardrobeAgeOverride !== "auto" ? wardrobeAgeOverride : null),
    renderAll
  };
})();
