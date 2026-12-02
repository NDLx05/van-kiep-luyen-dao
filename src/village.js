// ============================================================================
// src/village.js — Hệ Thống 4 Công Trình & NPC Sống Động Tại Làng Tán Tu
// 1. Nghị Sự Đình (Huyền Mặc Trưởng Lão): Bảng Ủy Thác Săn Bắt & Mốc Thưởng ☯
// 2. Dược Đường (Thanh Y Dược Cô): Tái Chế [✖ Hỏng], Linh Dịch & Luyện Đan
// 3. Luyện Khí Đường (Thiết Chưởng Đại Sư): Đổi Khoáng, Tôi Kiếm +1→+5 & Giải Ấn
// 4. Tàng Kinh Các (Thủ Các Lão Đạo): Công Pháp 3 Bậc & Bác Vật Thưởng Đồ Giám
// ============================================================================
window.VillageSystem = class VillageSystem {
  constructor() {
    this.npcs = [
      {
        id: "nghi_su",
        buildingId: "house_se",
        title: "Nghị Sự Đình",
        npcName: "Huyền Mặc Trưởng Lão",
        role: "Chưởng Sự Ủy Thác Tán Tu",
        shortPrompt: "[G] Nghị Sự Đình",
        x: 1080,
        y: 902,
        accent: "#ffd647",
        ambientQuote: "Bảng cáo thị hôm nay có trọng thưởng!",
        spec: {
          gender: "male",
          ageTier: "elder",
          realmIndex: 3,
          appearance: {
            faceStyle: "m4_cold",
            skinTone: "natural",
            hairStyle: "dao_bun",
            markStyle: "thunder",
            sleeveStyle: "wide",
            hatMode: "crown",
            backGear: "cape",
            hipGear: "all"
          }
        }
      },
      {
        id: "duoc_duong",
        buildingId: "house_ne",
        title: "Dược Đường",
        npcName: "Thanh Y Dược Cô",
        role: "Y Dược Tái Chế & Linh Dịch",
        shortPrompt: "[G] Dược Đường",
        x: 1080,
        y: 428,
        accent: "#3bd655",
        ambientQuote: "Xác thú dập nát mang tới đây đều hóa thành linh dược!",
        spec: {
          gender: "female",
          ageTier: "young",
          realmIndex: 1,
          appearance: {
            faceStyle: "f3_noble",
            skinTone: "jade",
            hairStyle: "twin_grace",
            markStyle: "lotus",
            sleeveStyle: "wide",
            hatMode: "crown",
            backGear: "none",
            hipGear: "gourd"
          }
        }
      },
      {
        id: "luyen_khi",
        buildingId: "house_sw",
        title: "Luyện Khí Đường",
        npcName: "Thiết Chưởng Đại Sư",
        role: "Dung Luyện Khoáng & Tôi Kiếm",
        shortPrompt: "[G] Luyện Khí Đường",
        x: 520,
        y: 902,
        accent: "#ff8c24",
        ambientQuote: "Quặng Thiên Tinh vào tay lão phu ắt thành thần binh!",
        spec: {
          gender: "male",
          ageTier: "middle",
          realmIndex: 2,
          appearance: {
            faceStyle: "m5_hero",
            skinTone: "bronze",
            hairStyle: "high_tail",
            markStyle: "none",
            sleeveStyle: "martial",
            hatMode: "headband",
            backGear: "cape",
            hipGear: "scabbard"
          }
        }
      },
      {
        id: "tang_kinh",
        buildingId: "house_nw",
        title: "Tàng Kinh Các",
        npcName: "Thủ Các Lão Đạo",
        role: "Tham Ngộ Công Pháp & Đồ Giám",
        shortPrompt: "[G] Tàng Kinh Các",
        x: 520,
        y: 428,
        accent: "#45f0df",
        ambientQuote: "Vạn quyển đạo thư đều chờ người hữu duyên lĩnh ngộ...",
        spec: {
          gender: "male",
          ageTier: "elder",
          realmIndex: 4,
          appearance: {
            faceStyle: "m4_cold",
            skinTone: "jade",
            hairStyle: "long_flow",
            markStyle: "sun",
            sleeveStyle: "wide",
            hatMode: "crown",
            backGear: "ribbon",
            hipGear: "jade"
          }
        }
      }
    ];

    this.batchIndex = 0;
    this.totalCompletedInLife = 0;
    this.commissions = [];
    this.trackedCommId = null;
    this.lifeDewUsed = 0; // Tối đa 5 bình Tục Mệnh Linh Dịch mỗi kiếp
    this.rerollCountInBatch = 0;
  }

  static get SCROLL_TIERS() {
    return {
      thanHanh: {
        id: "thanHanh",
        icon: "🍃",
        name: "Thần Hành Công Pháp",
        tiers: [
          null,
          { lv: 1, title: "Tàn Quyển", spdBonus: 0.08, magnet: 45,  expCost: 40,  highCost: 1, desc: "+8% tốc chạy & +45px tầm hút chiến lợi phẩm" },
          { lv: 2, title: "Chân Giải", spdBonus: 0.13, magnet: 75,  expCost: 85,  highCost: 2, desc: "+13% tốc chạy & +75px tầm hút chiến lợi phẩm" },
          { lv: 3, title: "Đại Thành", spdBonus: 0.18, magnet: 110, expCost: 145, highCost: 3, desc: "+18% tốc chạy & +110px tầm hút chiến lợi phẩm" }
        ]
      },
      thienCong: {
        id: "thienCong",
        icon: "⚒",
        name: "Thiên Công Công Pháp",
        tiers: [
          null,
          { lv: 1, title: "Tàn Quyển", forgeBonus: 0.18, flagHp: 20, expCost: 40,  highCost: 1, desc: "+18% tốc độ Luyện Khí & +20 HP độ bền Trận Kỳ" },
          { lv: 2, title: "Chân Giải", forgeBonus: 0.28, flagHp: 35, expCost: 85,  highCost: 2, desc: "+28% tốc độ Luyện Khí & +35 HP độ bền Trận Kỳ" },
          { lv: 3, title: "Đại Thành", forgeBonus: 0.40, flagHp: 55, expCost: 145, highCost: 3, desc: "+40% tốc độ Luyện Khí & +55 HP độ bền Trận Kỳ" }
        ]
      },
      tuLinh: {
        id: "tuLinh",
        icon: "💧",
        name: "Tụ Linh Công Pháp",
        tiers: [
          null,
          { lv: 1, title: "Tàn Quyển", regenBonus: 0.22, dashSave: 0.15, expCost: 40,  highCost: 1, desc: "+22% tốc hồi Linh Lực & giảm 15% hao Khí Lướt" },
          { lv: 2, title: "Chân Giải", regenBonus: 0.35, dashSave: 0.24, expCost: 85,  highCost: 2, desc: "+35% tốc hồi Linh Lực & giảm 24% hao Khí Lướt" },
          { lv: 3, title: "Đại Thành", regenBonus: 0.50, dashSave: 0.32, expCost: 145, highCost: 3, desc: "+50% tốc hồi Linh Lực & giảm 32% hao Khí Lướt" }
        ]
      }
    };
  }

  static get REFINE_COSTS() {
    return [
      { targetLv: 1, ores: 2, normMats: 1, highMats: 0, bonusPct: 7 },
      { targetLv: 2, ores: 3, normMats: 2, highMats: 0, bonusPct: 14 },
      { targetLv: 3, ores: 4, normMats: 0, highMats: 1, bonusPct: 21 },
      { targetLv: 4, ores: 5, normMats: 0, highMats: 2, bonusPct: 28 },
      { targetLv: 5, ores: 6, normMats: 0, highMats: 3, bonusPct: 35 }
    ];
  }

  static get CODEX_MILESTONES() {
    return [
      { id: "mon_spirit_ginseng",  kind: "monster", monKey: "spirit_ginseng",  need: 3,   title: "Thợ Săn Linh Sâm",      desc: "Thu phục / hạ 3 Linh Sâm",                  reward: { exp: 35, elixir: "han" } },
      { id: "mon_stone_beetle",    kind: "monster", monKey: "stone_beetle",    need: 3,   title: "Khắc Tinh Bọ Đá",       desc: "Hạ gục 3 Bọ Đá Tuần Tra",                   reward: { exp: 40, elixir: "luu" } },
      { id: "mon_venom_centipede", kind: "monster", monKey: "venom_centipede", need: 3,   title: "Trảm Độc Ngô Công",     desc: "Hạ gục 3 Độc Ngô Công",                     reward: { exp: 45, elixir: "han" } },
      { id: "mon_frost_serpent",   kind: "monster", monKey: "frost_serpent",   need: 3,   title: "Hàng Phục Băng Xà",     desc: "Hạ gục 3 Hàn Băng Xà",                      reward: { exp: 55, elixir: "pha" } },
      { id: "mon_fire_fox",        kind: "monster", monKey: "fire_fox",        need: 3,   title: "Khuất Phục Hỏa Hồ",     desc: "Hạ gục 3 Tam Vĩ Hỏa Hồ",                    reward: { exp: 75, elixir: "tho" } },
      { id: "mon_thunder_leopard", kind: "monster", monKey: "thunder_leopard", need: 3,   title: "Chế Ngự Lôi Báo",       desc: "Hạ gục 3 Lôi Điện Báo tại Đỉnh Lôi Trì",    reward: { exp: 90, dao: 1, elixir: "pha" } },
      { id: "hunter_20",           kind: "total_mon",                          need: 20,  title: "Bách Thú Thông Giám",   desc: "Tổng cộng 20 yêu thú ghi vào Đồ Giám",       reward: { exp: 65, dao: 1 } },
      { id: "hunter_50",           kind: "total_mon",                          need: 50,  title: "Đại Tông Sư Săn Yêu",   desc: "Tổng cộng 50 yêu thú ghi vào Đồ Giám (Bậc 2)", reward: { exp: 140, dao: 1, dust: 25 } },
      { id: "hunter_100",          kind: "total_mon",                          need: 100, title: "Vạn Thú Chí Tôn",       desc: "Tổng cộng 100 yêu thú ghi vào Đồ Giám (Bậc 3)", reward: { exp: 260, dao: 2, dust: 50 } },
      { id: "res_2",               kind: "resonance",                          need: 2,   title: "Song Hệ Hợp Minh",      desc: "Mở khóa 2 Cộng Hưởng Hợp Bích bất kỳ",      reward: { exp: 50, dao: 1, elixir: "tho" } },
      { id: "res_6",               kind: "resonance",                          need: 6,   title: "Lục Hợp Vạn Pháp",      desc: "Mở khóa trọn vẹn 6/6 Cộng Hưởng Hợp Bích",   reward: { exp: 120, dao: 2 } },
      { id: "set_wanderer_6",      kind: "gear_set", setId: "wanderer",        need: 6,   title: "Đồ Giám: Tiêu Dao",     desc: "Sưu tầm đủ 6/6 món Bộ Tán Tu Tiêu Dao",     reward: { dust: 20, dao: 1 } },
      { id: "set_wood_6",          kind: "gear_set", setId: "wood",            need: 6,   title: "Đồ Giám: Thanh Mộc",    desc: "Sưu tầm đủ 6/6 món Bộ Thanh Mộc Độc Tôn",   reward: { dust: 25, dao: 1 } },
      { id: "set_ice_6",           kind: "gear_set", setId: "ice",             need: 6,   title: "Đồ Giám: Hàn Tinh",     desc: "Sưu tầm đủ 6/6 món Bộ Hàn Tinh Huyền Băng", reward: { dust: 25, dao: 1 } },
      { id: "set_fire_6",          kind: "gear_set", setId: "fire",            need: 6,   title: "Đồ Giám: Xích Viêm",    desc: "Sưu tầm đủ 6/6 món Bộ Xích Viêm Phần Thiên", reward: { dust: 30, dao: 1 } },
      { id: "set_thunder_6",       kind: "gear_set", setId: "thunder",         need: 6,   title: "Đồ Giám: Tử Tiêu",      desc: "Sưu tầm đủ 6/6 món Bộ Tử Tiêu Thiên Lôi",   reward: { dust: 35, dao: 1 } },
      { id: "gear_codex_15",       kind: "total_gear_codex",                   need: 15,  title: "Bách Bảo Giám Bảo Sư",  desc: "Mở khóa 15/30 món Bảo Giáp 5 Bộ",           reward: { dust: 35, highMats: 2 } },
      { id: "gear_codex_30",       kind: "total_gear_codex",                   need: 30,  title: "Thần Trang Tông Sư",    desc: "Mở khóa trọn vẹn 30/30 Bảo Giáp 5 Bộ",      reward: { dust: 80, dao: 2 } }
    ];
  }

  initForRun(player, meta = null, savedState = null) {
    if (savedState && Array.isArray(savedState.commissions) && savedState.commissions.length > 0) {
      this.batchIndex = savedState.batchIndex || 0;
      this.totalCompletedInLife = savedState.totalCompletedInLife || 0;
      this.commissions = savedState.commissions.map(c => ({ ...c, reward: { ...(c.reward || {}) } }));
      this.trackedCommId = savedState.trackedCommId !== undefined ? savedState.trackedCommId : (this.commissions[0]?.id || null);
      this.lifeDewUsed = savedState.lifeDewUsed || 0;
      this.rerollCountInBatch = savedState.rerollCountInBatch || 0;
      return;
    }
    this.batchIndex = 0;
    this.totalCompletedInLife = 0;
    this.lifeDewUsed = 0;
    this.rerollCountInBatch = 0;
    const isStarter = (!meta || (meta.totalCommissions || 0) === 0) && (!player || player.lifeNumber === 1) && (!player || player.realmIndex === 0);
    this.generateCommissionBatch(player ? player.realmIndex : 0, isStarter);
  }

  exportState() {
    return {
      batchIndex: this.batchIndex,
      totalCompletedInLife: this.totalCompletedInLife,
      trackedCommId: this.trackedCommId,
      lifeDewUsed: this.lifeDewUsed,
      rerollCountInBatch: this.rerollCountInBatch,
      commissions: this.commissions.map(c => ({ ...c }))
    };
  }

  generateCommissionBatch(realmIndex = 0, starterMode = false) {
    const rIdx = Math.max(0, Math.min(4, realmIndex || 0));
    if (starterMode) {
      this.commissions = [
        {
          id: `c_${this.batchIndex}_0`,
          title: "Khởi Đạo Hái Linh Tài",
          desc: "Hái Linh Thảo [G] hoặc đập Quặng ở Rừng Cổ Thụ (2 lần)",
          kind: "harvest_any",
          targetBiome: null,
          target: 2,
          progress: 0,
          claimed: false,
          reward: { exp: 35, herbs: 2, elixir: "han" }
        },
        {
          id: `c_${this.batchIndex}_1`,
          title: "Săn Bắt Khắc Chế Chuẩn",
          desc: "Thu 1 chiến lợi phẩm ★ Thượng Phẩm bằng chuỗi khắc chế 2 bước",
          kind: "high_loot",
          targetBiome: null,
          target: 1,
          progress: 0,
          claimed: false,
          reward: { exp: 45, biomeMat: { id: "wood", count: 1 }, elixir: "luu" }
        },
        {
          id: `c_${this.batchIndex}_2`,
          title: "Bày Trận Hoặc Khởi Lò",
          desc: "Kết thành 1 Trận Pháp [E] (3 cờ) hoặc hoàn tất 1 mẻ Lò Luyện Khí [R]",
          kind: "array_or_forge",
          targetBiome: null,
          target: 1,
          progress: 0,
          claimed: false,
          reward: { exp: 55, ores: 2, elixir: "pha" }
        }
      ];
      this.trackedCommId = this.commissions[0].id;
      return;
    }

    const biomeOrder = ["wood", "ice", "fire", "thunder"];
    const mainBiome = biomeOrder[Math.min(3, rIdx + (this.batchIndex % 2 === 1 && rIdx < 3 ? 1 : 0))];
    const biomeLabels = { wood: "Rừng Cổ Thụ", ice: "Hang Băng", fire: "Địa Hỏa", thunder: "Lôi Trì" };
    const expBase = [42, 68, 105, 155, 210][rIdx] || 50;
    const elixPool = ["han", "luu", "pha", "tho"];

    const c1 = {
      id: `c_${this.batchIndex}_0`,
      title: `Săn Tinh Hoa ${biomeLabels[mainBiome]}`,
      desc: `Thu ${rIdx >= 2 ? 2 : 1} chiến lợi phẩm ★ Thượng Phẩm tại ${biomeLabels[mainBiome]}`,
      kind: "high_loot",
      targetBiome: mainBiome,
      target: rIdx >= 2 ? 2 : 1,
      progress: 0,
      claimed: false,
      reward: { exp: expBase, biomeMat: { id: mainBiome, count: 2 }, herbs: 1 }
    };

    const useAlpha = (rIdx >= 1 || this.batchIndex >= 1);
    const c2 = useAlpha
      ? {
          id: `c_${this.batchIndex}_1`,
          title: "Trảm Thủ Lĩnh Đầu Đàn",
          desc: "Hạ gục 1 Yêu Thú Thủ Lĩnh (👑 Alpha) tại bất kỳ vùng tu luyện nào",
          kind: "hunt_alpha",
          targetBiome: null,
          target: 1,
          progress: 0,
          claimed: false,
          reward: { exp: Math.round(expBase * 1.25), highMats: 1, elixir: elixPool[(this.batchIndex + rIdx) % elixPool.length] }
        }
      : {
          id: `c_${this.batchIndex}_1`,
          title: "Khai Hoang Thu Thảo Khoáng",
          desc: "Thu thập 3 Linh Thảo hoặc Khoáng Thạch ngoài dã ngoại",
          kind: "harvest_any",
          targetBiome: null,
          target: 3,
          progress: 0,
          claimed: false,
          reward: { exp: expBase, ores: 2, elixir: "han" }
        };

    const c3Mode = (this.batchIndex + rIdx) % 2;
    const c3 = c3Mode === 0
      ? {
          id: `c_${this.batchIndex}_2`,
          title: "Luyện Khí Hộ Lò Thực Chiến",
          desc: "Hoàn tất 1 mẻ Lò Đồng Luyện Khí [R] hoặc kết 2 Trận Pháp [E]",
          kind: "array_or_forge",
          targetBiome: null,
          target: 2,
          progress: 0,
          claimed: false,
          reward: { exp: Math.round(expBase * 1.15), ores: 2, herbs: 1 }
        }
      : {
          id: `c_${this.batchIndex}_2`,
          title: `Thanh Trừ Yêu Thú ${biomeLabels[mainBiome]}`,
          desc: `Tiêu diệt 4 yêu thú tại ${biomeLabels[mainBiome]}`,
          kind: "hunt_biome",
          targetBiome: mainBiome,
          target: 4,
          progress: 0,
          claimed: false,
          reward: { exp: Math.round(expBase * 1.15), biomeMat: { id: mainBiome, count: 1 }, ores: 2 }
        };

    this.commissions = [c1, c2, c3];
    const firstOpen = this.commissions.find(c => !c.claimed);
    this.trackedCommId = firstOpen ? firstOpen.id : null;
  }

  recordEvent(eventKind, payload = {}) {
    let newlyReady = null;
    for (const c of this.commissions) {
      if (c.claimed || c.progress >= c.target) continue;
      let add = 0;
      if (c.kind === "harvest_any" && (eventKind === "herb" || eventKind === "ore")) {
        add = 1;
      } else if (c.kind === "high_loot" && eventKind === "monster_loot" && payload.quality === "high") {
        if (!c.targetBiome || c.targetBiome === payload.biomeId) add = 1;
      } else if (c.kind === "hunt_alpha" && eventKind === "monster_kill" && payload.isAlpha) {
        add = 1;
      } else if (c.kind === "hunt_biome" && eventKind === "monster_kill") {
        if (!c.targetBiome || c.targetBiome === payload.biomeId) add = 1;
      } else if (c.kind === "array_or_forge") {
        if (eventKind === "forge_done") add = c.target;
        else if (eventKind === "array_form") add = 1;
      }
      if (add > 0) {
        c.progress = Math.min(c.target, c.progress + add);
        if (c.progress >= c.target) newlyReady = c;
      }
    }
    return newlyReady;
  }

  getTrackedCommission() {
    if (!this.commissions.length) return null;
    // Ưu tiên hiển thị ủy thác đã đủ chỉ tiêu chờ về Làng nhận thưởng
    const ready = this.commissions.find(c => !c.claimed && c.progress >= c.target);
    if (ready) return ready;
    if (this.trackedCommId) {
      const found = this.commissions.find(c => c.id === this.trackedCommId && !c.claimed);
      if (found) return found;
    }
    return null;
  }

  hasReadyCommission() {
    return this.commissions.some(c => !c.claimed && c.progress >= c.target);
  }

  getCodexMilestoneProgress(m, codex) {
    if (m.kind === "monster") {
      return codex?.monsters?.[m.monKey] || 0;
    }
    if (m.kind === "total_mon") {
      return Object.values(codex?.monsters || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    }
    if (m.kind === "resonance") {
      return Object.keys(codex?.resonances || {}).filter(k => codex.resonances[k]).length;
    }
    if (m.kind === "gear_set") {
      const sMap = codex?.gearSets?.[m.setId] || {};
      return Object.keys(sMap).filter(k => sMap[k]).length;
    }
    if (m.kind === "total_gear_codex") {
      const gs = codex?.gearSets || {};
      let cnt = 0;
      for (const sMap of Object.values(gs)) {
        if (sMap && typeof sMap === "object") {
          cnt += Object.keys(sMap).filter(k => sMap[k]).length;
        }
      }
      return cnt;
    }
    return 0;
  }

  hasReadyCodexReward(codex, codexClaimed = {}) {
    return VillageSystem.CODEX_MILESTONES.some(m => {
      if (codexClaimed && codexClaimed[m.id]) return false;
      return this.getCodexMilestoneProgress(m, codex) >= m.need;
    });
  }

  hasAlertForNpc(npcId, codex, codexClaimed = {}) {
    if (npcId === "nghi_su") return this.hasReadyCommission();
    if (npcId === "tang_kinh") return this.hasReadyCodexReward(codex, codexClaimed);
    return false;
  }

  getNpcById(id) {
    return this.npcs.find(n => n.id === id) || null;
  }

  getNearestNpc(x, y, maxDist = 92) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.npcs) {
      const d = Math.hypot(x - n.x, y - n.y);
      if (d <= bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  getNpcDialogue(npcId, player) {
    const rName = player ? player.getRealm().name : "Luyện Khí";
    const life = player ? player.lifeNumber : 1;
    const gCall = player && player.gender === "female" ? "Tiên Tử" : "Đạo Hữu";
    if (npcId === "nghi_su") {
      if (this.hasReadyCommission()) {
        return `Ha ha, ${gCall} trở về rồi! Ủy thác đã viên mãn, mau nhận lấy linh thạch và bổng lộc tu luyện!`;
      }
      return life > 1
        ? `Kiếp thứ #${life} tái xuất ở cảnh giới ${rName}! Hoàn thành đủ cả 3 Ủy Thác mỗi đợt sẽ lĩnh thêm +1 ☯ Ngộ Đạo & +3 năm Thọ Nguyên.`
        : `Chào ${gCall} mới nhập Làng Tán Tu! Cứ theo 3 Ủy Thác trên bảng cáo thị mà rèn tay kiếm, hoàn tất đủ 3 việc lão phu thưởng thêm ☯ Ngộ Đạo!`;
    }
    if (npcId === "duoc_duong") {
      return `Lỡ tay đánh nát xác yêu thú thành [✖ Hỏng] đừng vứt đi! Đưa thiếp tinh lọc hàng loạt thành Linh Thảo, hoặc đóng Bình Tụ Khí Linh Lộ mang theo dã ngoại!`;
    }
    if (npcId === "luyen_khi") {
      if (player && player.isOverRealmWeapon()) {
        return `Ồ! Thanh kiếm kế thừa từ Cổ Mộ của ${gCall} đang bị phong ấn vượt cảnh giới ${rName}! Đưa Quặng Thiên Tinh đây lão phu giải ấn cho!`;
      }
      return `Từ nay lão phu nhận Cường Hóa (+1→+10), Tẩy Luyện Dòng Phụ 🔮 và Thăng Bậc Bảo Giáp 🌟 trực tiếp trên Người, trong Túi lẫn Rương Linh Khố!`;
    }
    return `Tàng Kinh Các lưu giữ Tam Đại Chân Kinh cùng Sổ Đồ Giám Yêu Thú, Cộng Hưởng & 5 Bộ Bảo Giáp. ${gCall} sưu tầm đủ mốc nhớ ghé lão đạo lĩnh thưởng!`;
  }

  formatRewardText(rw) {
    if (!rw) return "";
    const parts = [];
    if (rw.exp) parts.push(`+${rw.exp} Tu Vi`);
    if (rw.dao) parts.push(`+${rw.dao} ☯ Ngộ Đạo`);
    if (rw.dust) parts.push(`+${rw.dust} ⚙ Tinh Thiết`);
    if (rw.herbs) parts.push(`+${rw.herbs} 🌿Thảo`);
    if (rw.ores) parts.push(`+${rw.ores} 💎Quặng`);
    if (rw.highMats) parts.push(`+${rw.highMats} ★Thượng`);
    if (rw.biomeMat) {
      const icons = { wood: "🌲Mộc", ice: "❄Băng", fire: "🔥Hỏa", thunder: "⚡Lôi" };
      parts.push(`+${rw.biomeMat.count} ${icons[rw.biomeMat.id] || rw.biomeMat.id}`);
    }
    if (rw.elixir) {
      const eName = window.GAME_CONFIG.alchemyRecipes[rw.elixir]?.name || rw.elixir;
      parts.push(`+1 ${eName}`);
    }
    return parts.join(" • ");
  }

  applyRewardToPlayer(rw, player, inventory) {
    if (!rw || !player || !inventory) return;
    if (rw.exp) player.exp += rw.exp;
    if (rw.dao) player.ngoDaoPoints = (player.ngoDaoPoints || 0) + rw.dao;
    if (rw.dust) inventory.refineDust = (inventory.refineDust || 0) + rw.dust;
    if (rw.herbs) inventory.herbs = (inventory.herbs || 0) + rw.herbs;
    if (rw.ores) inventory.ores = (inventory.ores || 0) + rw.ores;
    if (rw.highMats) inventory.highMats = (inventory.highMats || 0) + rw.highMats;
    if (rw.biomeMat && rw.biomeMat.id) {
      if (!inventory.biomeMats) inventory.biomeMats = { wood: 0, ice: 0, fire: 0, thunder: 0 };
      inventory.biomeMats[rw.biomeMat.id] = (inventory.biomeMats[rw.biomeMat.id] || 0) + (rw.biomeMat.count || 1);
    }
    if (rw.elixir) {
      player.elixirs[rw.elixir] = (player.elixirs[rw.elixir] || 0) + 1;
    }
  }

  claimCommission(commId, player, inventory, metaRef) {
    const c = this.commissions.find(x => x.id === commId);
    if (!c || c.claimed || c.progress < c.target) return { ok: false };
    c.claimed = true;
    this.totalCompletedInLife++;
    this.applyRewardToPlayer(c.reward, player, inventory);

    let batchBonus = false;
    if (this.commissions.every(x => x.claimed)) {
      batchBonus = true;
      player.ngoDaoPoints = (player.ngoDaoPoints || 0) + 1;
      player.lifespan += 3;
      player.maxLifespan = Math.max(player.maxLifespan, player.lifespan);
      this.batchIndex++;
      this.rerollCountInBatch = 0;
      this.generateCommissionBatch(player.realmIndex, false);
    } else if (this.trackedCommId === commId) {
      const nxt = this.commissions.find(x => !x.claimed);
      this.trackedCommId = nxt ? nxt.id : null;
    }

    if (metaRef) {
      metaRef.totalCommissions = (metaRef.totalCommissions || 0) + 1;
    }
    return { ok: true, commission: c, batchBonus };
  }

  getRerollCost() {
    const n = this.rerollCountInBatch || 0;
    const qi = Math.min(45, 15 + n * 10);
    const herbs = n >= 2 ? 1 : 0;
    return { qi, herbs };
  }

  rerollCommissions(player, inventory = null) {
    const cost = this.getRerollCost();
    if (!player || player.qi < cost.qi) {
      return { ok: false, reason: `Cần ${cost.qi} Linh Lực${cost.herbs ? ` & ${cost.herbs} 🌿Thảo` : ""} để đổi bảng cáo thị!` };
    }
    if (cost.herbs > 0 && inventory && (inventory.herbs || 0) < cost.herbs) {
      return { ok: false, reason: `Đổi nhiều lần cần thêm ${cost.herbs} 🌿Linh Thảo!` };
    }
    player.qi -= cost.qi;
    if (cost.herbs > 0 && inventory) inventory.herbs -= cost.herbs;
    this.rerollCountInBatch = (this.rerollCountInBatch || 0) + 1;
    this.batchIndex++;
    this.generateCommissionBatch(player.realmIndex, false);
    return { ok: true, cost };
  }

  drawNpcEntity(ctx, npc, player, time, codex, codexClaimed) {
    const cv = window.CharVisuals;
    const dist = player ? Math.hypot(player.x - npc.x, player.y - npc.y) : 999;
    const hasAlert = this.hasAlertForNpc(npc.id, codex, codexClaimed);

    ctx.save();
    ctx.translate(Math.round(npc.x), Math.round(npc.y));

    // Hào quang chân bệ NPC
    if (cv) {
      cv.drawUnderAura(ctx, Math.min(3, npc.spec.realmIndex || 1), time + npc.x * 0.01, npc.accent, "IDLE", false);
    } else {
      ctx.fillStyle = "rgba(20, 14, 10, 0.34)";
      ctx.fillRect(-18, -2, 36, 8);
    }

    if (cv) {
      const cyc = time * 1.9 + npc.x * 0.013;
      const isBlink = (cyc % 5.4) > 5.15;
      const frame = isBlink ? 7 : (Math.floor(cyc * 2.0) % 6);
      const sheet = cv.getCharacterSheet({
        gender: npc.spec.gender,
        ageTier: npc.spec.ageTier,
        realmIndex: npc.spec.realmIndex,
        corrupted: false,
        appearance: npc.spec.appearance
      }, cv.ROWS.IDLE_DOWN);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sheet, frame * cv.CELL, cv.ROWS.IDLE_DOWN * cv.CELL, cv.CELL, cv.CELL, -48, -85, 96, 96);
    }

    // Nhãn danh hiệu NPC + Dấu chấm than [✦ !] khi có thưởng chờ nhận
    ctx.textAlign = "center";
    if (hasAlert) {
      const bounce = Math.round(Math.sin(time * 6.5) * 3.5);
      ctx.fillStyle = "#1b140e";
      ctx.fillRect(-20, -108 + bounce, 40, 17);
      ctx.strokeStyle = "#ffd647";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-20, -108 + bounce, 40, 17);
      ctx.font = "bold 11px monospace";
      ctx.fillStyle = "#ffd647";
      ctx.fillText("✦ ! ✦", 0, -95 + bounce);
    }

    if (dist <= 92) {
      ctx.font = "bold 11px monospace";
      const promptTxt = `${npc.shortPrompt}`;
      const pw = Math.max(118, ctx.measureText(promptTxt).width + 16);
      ctx.fillStyle = "#14100d";
      ctx.fillRect(-pw / 2, -88, pw, 17);
      ctx.strokeStyle = npc.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-pw / 2, -88, pw, 17);
      ctx.fillStyle = "#fff6df";
      ctx.fillText(promptTxt, 0, -75);
    } else {
      ctx.font = "bold 10px monospace";
      const nw = ctx.measureText(npc.npcName).width + 10;
      ctx.fillStyle = "rgba(20, 16, 13, 0.78)";
      ctx.fillRect(-nw / 2, -84, nw, 14);
      ctx.fillStyle = "#f5e7cb";
      ctx.fillText(npc.npcName, 0, -74);
    }

    ctx.restore();
  }

  drawMinimapMarkers(mCtx, sx, sy, codex, codexClaimed) {
    for (const n of this.npcs) {
      const hasAlert = this.hasAlertForNpc(n.id, codex, codexClaimed);
      const mx = n.x * sx;
      const my = n.y * sy;
      mCtx.fillStyle = hasAlert ? "#ffd647" : n.accent;
      const sz = hasAlert ? 6 : 4.5;
      mCtx.fillRect(mx - sz / 2, my - sz / 2, sz, sz);
      mCtx.strokeStyle = "#14100d";
      mCtx.lineWidth = 1;
      mCtx.strokeRect(mx - sz / 2, my - sz / 2, sz, sz);
    }
  }
};
