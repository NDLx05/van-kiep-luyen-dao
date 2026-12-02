window.SaveSystem = (() => {
  const ACTIVE_SLOT_KEY = "vkld_active_slot_v2";
  const LEGACY_SAVE_KEY = "vkld_save_v1";
  const LEGACY_META_KEY = "vkld_meta_v1";
  const LEGACY_TOMBS_KEY = "vkld_tombs_v1";
  const LEGACY_MIGRATED_KEY = "vkld_legacy_migrated_v2";
  const SLOT_PARTS = ["save", "meta", "tombs", "chest"];

  let activeSlot = 1;
  try {
    const s = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    if (s === 1 || s === 2 || s === 3) activeSlot = s;
  } catch {}

  function keysFor(slot = activeSlot) {
    const idx = (slot === 2 || slot === 3) ? slot : 1;
    return {
      save: `vkld_slot_${idx}_save_v2`,
      meta: `vkld_slot_${idx}_meta_v2`,
      tombs: `vkld_slot_${idx}_tombs_v2`,
      chest: `vkld_slot_${idx}_chest_v2`
    };
  }

  function pendingKey(slot) {
    return `${keysFor(slot).save}_pending`;
  }

  function readPending(slot) {
    const raw = localStorage.getItem(pendingKey(slot));
    if (!raw) return null;
    const values = JSON.parse(raw);
    if (!values || !SLOT_PARTS.every(part => values[part] === null || typeof values[part] === "string")) {
      throw new Error("INVALID_PENDING_SAVE");
    }
    return values;
  }

  // Một setItem ghi toàn bộ giao dịch trước khi chạm tới 4 khóa v2.
  // Nếu trình duyệt đóng/lỗi quota giữa chừng, journal vẫn là bản đầy đủ có thẩm quyền.
  function flushPending(slot) {
    const values = readPending(slot);
    if (!values) return true;
    const keys = keysFor(slot);
    try {
      for (const part of SLOT_PARTS) {
        if (values[part] === null) localStorage.removeItem(keys[part]);
        else localStorage.setItem(keys[part], values[part]);
      }
      localStorage.removeItem(pendingKey(slot));
      return true;
    } catch {
      return false;
    }
  }

  function readSlotRaw(part, slot = activeSlot) {
    const pending = readPending(slot);
    return pending ? pending[part] : localStorage.getItem(keysFor(slot)[part]);
  }

  function writeSlotRaw(part, value, slot = activeSlot) {
    if (!flushPending(slot)) return false;
    if (value === null) localStorage.removeItem(keysFor(slot)[part]);
    else localStorage.setItem(keysFor(slot)[part], value);
    return true;
  }

  function commitSlot(values, slot = activeSlot) {
    try {
      localStorage.setItem(pendingKey(slot), JSON.stringify(values));
      flushPending(slot);
      return true; // Journal đã bền vững, kể cả khi 4 khóa chưa materialize hết.
    } catch {
      return false;
    }
  }

  for (const slot of [1, 2, 3]) {
    try { flushPending(slot); } catch {}
  }

  // Tự động di trú dữ liệu cũ vkld_save_v1 sang Khe Lưu 1 lần đầu tiên
  (function migrateLegacyToSlot1() {
    try {
      if (localStorage.getItem(LEGACY_MIGRATED_KEY) || readPending(1)) return;
      const k1 = keysFor(1);
      if (!localStorage.getItem(k1.save) && localStorage.getItem(LEGACY_SAVE_KEY)) {
        localStorage.setItem(k1.save, localStorage.getItem(LEGACY_SAVE_KEY));
      }
      if (!localStorage.getItem(k1.meta) && localStorage.getItem(LEGACY_META_KEY)) {
        localStorage.setItem(k1.meta, localStorage.getItem(LEGACY_META_KEY));
      }
      if (!localStorage.getItem(k1.tombs) && localStorage.getItem(LEGACY_TOMBS_KEY)) {
        localStorage.setItem(k1.tombs, localStorage.getItem(LEGACY_TOMBS_KEY));
      }
      localStorage.setItem(LEGACY_MIGRATED_KEY, "1");
    } catch {}
  })();

  function getActiveSlot() {
    return activeSlot;
  }

  function setActiveSlot(slot) {
    const idx = (slot === 2 || slot === 3) ? slot : 1;
    if (sandboxLock) return activeSlot;
    activeSlot = idx;
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(idx)); } catch {}
    return activeSlot;
  }

  // 🧪 Khóa Phòng Thử Nghiệm: khi bật, mọi thao tác ghi (save / meta / tombs / clear)
  // chỉ ghi vào bộ nhớ tạm trong RAM — 3 Khe Lưu thật trong localStorage tuyệt đối không bị đụng tới.
  let sandboxLock = false;
  let sandboxStore = { meta: null, tombs: [], chest: [] };

  function setSandboxLock(on) {
    sandboxLock = !!on;
    sandboxStore = { meta: null, tombs: [], chest: [] };
    return sandboxLock;
  }

  function isSandboxLocked() {
    return sandboxLock;
  }

  const DEFAULT_STATS = {
    totalKills: 0, alphaKills: 0, tamMaKills: 0, perfectDodges: 0, extremeForges: 0,
    maxSingleHit: 0, tombsOpened: 0, gearEnhanced10: 0, trialsCleared: 0, condenseCount: 0
  };

  function normStats(s) {
    const out = { ...DEFAULT_STATS };
    if (s && typeof s === "object") {
      for (const k of Object.keys(DEFAULT_STATS)) out[k] = Math.max(0, Number(s[k]) || 0);
    }
    return out;
  }

  // Gộp chỉ số Bia Thành Tựu: luôn lấy giá trị lớn nhất (không bao giờ tụt khi tải bản lưu cũ)
  function mergeStats(a, b) {
    const A = normStats(a), B = normStats(b);
    const out = {};
    for (const k of Object.keys(DEFAULT_STATS)) out[k] = Math.max(A[k], B[k]);
    return out;
  }

  function mergeGearSets(a, b) {
    const out = {};
    for (const src of [a || {}, b || {}]) {
      for (const [setId, slots] of Object.entries(src)) {
        if (!slots || typeof slots !== "object") continue;
        out[setId] = { ...(out[setId] || {}), ...slots };
      }
    }
    return out;
  }

  function defaultMeta() {
    return {
      daoName: "",
      refineDust: 0,
      ngoDaoPoints: 0,
      highestRealm: 0,
      totalLives: 1,
      ascensions: 0,
      totalCommissions: 0,
      daoTalents: { kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0 },
      codex: { monsters: {}, resonances: {}, gearSets: {} },
      codexClaimed: {},
      highestTrialFloor: 0,
      achievementsClaimed: {},
      stats: { ...DEFAULT_STATS }
    };
  }

  function loadMeta(slot = activeSlot) {
    if (sandboxLock) {
      const def = defaultMeta();
      const m = sandboxStore.meta;
      return m ? JSON.parse(JSON.stringify(m)) : def;
    }
    try {
      const m = JSON.parse(readSlotRaw("meta", slot) || "null");
      if (m && typeof m === "object") {
        const def = defaultMeta();
        return {
          daoName: typeof m.daoName === "string" ? m.daoName.slice(0, 24) : "",
          refineDust: Math.max(0, Math.round(Number(m.refineDust) || 0)),
          ngoDaoPoints: Number(m.ngoDaoPoints) || 0,
          highestRealm: Number(m.highestRealm) || 0,
          totalLives: Number(m.totalLives) || 1,
          ascensions: Number(m.ascensions) || 0,
          totalCommissions: Number(m.totalCommissions) || 0,
          daoTalents: { ...def.daoTalents, ...(m.daoTalents || {}) },
          codex: {
            monsters: { ...(m.codex?.monsters || {}) },
            resonances: { ...(m.codex?.resonances || {}) },
            gearSets: mergeGearSets(m.codex?.gearSets, null)
          },
          codexClaimed: { ...(m.codexClaimed || {}) },
          highestTrialFloor: Math.max(0, Math.min(99, Number(m.highestTrialFloor) || 0)),
          achievementsClaimed: { ...(m.achievementsClaimed || {}) },
          stats: normStats(m.stats)
        };
      }
    } catch {}
    return defaultMeta();
  }

  function saveMeta(meta, slot = activeSlot) {
    try {
      const cur = loadMeta(slot);
      if (sandboxLock) {
        sandboxStore.meta = {
          ...cur,
          ...meta,
          daoTalents: { ...cur.daoTalents, ...(meta.daoTalents || {}) },
          codex: {
            monsters: { ...cur.codex.monsters, ...(meta.codex?.monsters || {}) },
            resonances: { ...cur.codex.resonances, ...(meta.codex?.resonances || {}) },
            gearSets: mergeGearSets(cur.codex.gearSets, meta.codex?.gearSets)
          },
          codexClaimed: { ...(cur.codexClaimed || {}), ...(meta.codexClaimed || {}) },
          highestTrialFloor: Math.max(cur.highestTrialFloor || 0, Number(meta.highestTrialFloor) || 0),
          achievementsClaimed: { ...(cur.achievementsClaimed || {}), ...(meta.achievementsClaimed || {}) },
          stats: mergeStats(cur.stats, meta.stats)
        };
        return true;
      }
      return writeSlotRaw("meta", JSON.stringify(mergeMeta(cur, meta)), slot);
    } catch {
      return false;
    }
  }

  function mergeMeta(cur, meta) {
    return {
        daoName: meta.daoName !== undefined ? String(meta.daoName || "").slice(0, 24) : (cur.daoName || ""),
        refineDust: meta.refineDust !== undefined ? Math.max(0, Math.round(Number(meta.refineDust) || 0)) : (cur.refineDust || 0),
        ngoDaoPoints: meta.ngoDaoPoints !== undefined ? Number(meta.ngoDaoPoints) : cur.ngoDaoPoints,
        highestRealm: Math.max(cur.highestRealm, Number(meta.highestRealm) || 0),
        totalLives: Math.max(cur.totalLives, Number(meta.totalLives) || 1),
        ascensions: meta.ascensions !== undefined ? Number(meta.ascensions) : cur.ascensions,
        totalCommissions: Math.max(cur.totalCommissions || 0, Number(meta.totalCommissions) || 0),
        daoTalents: { ...cur.daoTalents, ...(meta.daoTalents || {}) },
        codex: {
          monsters: { ...cur.codex.monsters, ...(meta.codex?.monsters || {}) },
          resonances: { ...cur.codex.resonances, ...(meta.codex?.resonances || {}) },
          gearSets: mergeGearSets(cur.codex.gearSets, meta.codex?.gearSets)
        },
        codexClaimed: { ...(cur.codexClaimed || {}), ...(meta.codexClaimed || {}) },
        highestTrialFloor: Math.max(cur.highestTrialFloor || 0, Number(meta.highestTrialFloor) || 0),
        achievementsClaimed: { ...(cur.achievementsClaimed || {}), ...(meta.achievementsClaimed || {}) },
        stats: mergeStats(cur.stats, meta.stats)
      };
  }

  function inferLegacyMapAndPos(x, y) {
    const px = Number(x) || 560;
    const py = Number(y) || 480;
    let mapId = "wood";
    let lx = px, ly = py;
    if (px >= 1200 && py < 800) { mapId = "ice"; lx = px - 1200; ly = py; }
    else if (px < 1200 && py >= 800) { mapId = "fire"; lx = px; ly = py - 800; }
    else if (px >= 1200 && py >= 800) { mapId = "thunder"; lx = px - 1200; ly = py - 800; }
    const nx = Math.max(120, Math.min(1480, Math.round((lx / 1200) * 1600)));
    const ny = Math.max(120, Math.min(1080, Math.round((ly / 800) * 1200)));
    return { mapId, x: nx, y: ny };
  }

  function loadTombs(slot = activeSlot) {
    if (sandboxLock) return sandboxStore.tombs.map(t => ({ ...t }));
    try {
      const raw = JSON.parse(readSlotRaw("tombs", slot) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.map(t => {
        if (t && t.mapId && window.GAME_CONFIG?.maps?.[t.mapId]) return t;
        const mig = inferLegacyMapAndPos(t?.x, t?.y);
        return { ...t, mapId: mig.mapId, x: mig.x, y: mig.y };
      });
    } catch {
      return [];
    }
  }

  function saveTombs(tombs, slot = activeSlot) {
    if (sandboxLock) {
      sandboxStore.tombs = (tombs || []).slice(-3).map(t => ({ ...t }));
      return true;
    }
    try {
      return writeSlotRaw("tombs", JSON.stringify((tombs || []).slice(-3)), slot);
    } catch {
      return false;
    }
  }

  function loadChest(slot = activeSlot) {
    if (sandboxLock) return JSON.parse(JSON.stringify(sandboxStore.chest || []));
    try {
      const raw = JSON.parse(readSlotRaw("chest", slot) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter(it => it && typeof it === "object" && it.slot).slice(0, 40);
    } catch {
      return [];
    }
  }

  function saveChest(items, slot = activeSlot) {
    const clean = Array.isArray(items) ? items.filter(it => it && typeof it === "object" && it.slot).slice(0, 40) : [];
    if (sandboxLock) {
      sandboxStore.chest = JSON.parse(JSON.stringify(clean));
      return true;
    }
    try {
      return writeSlotRaw("chest", JSON.stringify(clean), slot);
    } catch {
      return false;
    }
  }

  function hasSave(slot = activeSlot) {
    try {
      const raw = readSlotRaw("save", slot);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return isValidSave(parsed);
    } catch {
      return false;
    }
  }

  function loadGame(slot = activeSlot) {
    try {
      const raw = readSlotRaw("save", slot);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!isValidSave(data)) return null;

      // Tự động di trú bản lưu cũ (v1/v2 bản đồ 2×2) sang hệ Multi-Map 1600×1200
      if (!data.currentMapId || !window.GAME_CONFIG?.maps?.[data.currentMapId]) {
        const mig = inferLegacyMapAndPos(data.player.x, data.player.y);
        data.currentMapId = mig.mapId;
        data.player.x = mig.x;
        data.player.y = mig.y;
        data.migratedFrom2x2 = true;
      }
      return data;
    } catch {
      return null;
    }
  }

  function getSaveSummary(slot = activeSlot) {
    try {
      const data = loadGame(slot);
      const meta = loadMeta(slot);
      const tombs = loadTombs(slot);
      const chest = loadChest(slot);
      if (!data) {
        return {
          slot,
          hasSave: false,
          daoName: meta.daoName || "",
          chestCount: chest.length,
          ngoDaoPoints: meta.ngoDaoPoints,
          ascensions: meta.ascensions,
          highestTrialFloor: meta.highestTrialFloor || 0,
          unopenedTombs: tombs.filter(t => !t.opened).length,
          totalTombs: tombs.length
        };
      }
      const p = data.player;
      const realm = window.GAME_CONFIG.realms[p.realmIndex]?.name || "Luyện Khí";
      const mainElem = p.weaponSlots?.[0];
      const elemNames = { wood: "Độc Mộc", ice: "Hàn Băng", fire: "Địa Hỏa", thunder: "Thiên Lôi" };
      const mapCfg = window.GAME_CONFIG.maps?.[data.currentMapId || "village"];
      const gender = p.gender === "female" ? "female" : "male";
      const genderLabel = gender === "female" ? "Nữ Tu" : "Nam Tu";
      return {
        slot,
        hasSave: true,
        gender,
        genderLabel,
        lifeNumber: p.lifeNumber || 1,
        realmName: realm,
        mapId: data.currentMapId || "village",
        mapName: mapCfg ? mapCfg.shortName : "Làng Tán Tu",
        lifespan: Math.ceil(p.lifespan || 0),
        weaponTag: mainElem ? elemNames[mainElem] : "Phôi Kiếm",
        ngoDaoPoints: Math.max(meta.ngoDaoPoints || 0, p.ngoDaoPoints || 0),
        ascensions: meta.ascensions || 0,
        highestTrialFloor: meta.highestTrialFloor || 0,
        daoName: p.daoName || meta.daoName || "",
        chestCount: chest.length,
        gearCount: p.equippedGear ? Object.values(p.equippedGear).filter(Boolean).length : 0,
        unopenedTombs: tombs.filter(t => !t.opened).length,
        totalTombs: tombs.length,
        savedAt: data.savedAt || ""
      };
    } catch {
      return { slot, hasSave: false, ngoDaoPoints: 0, ascensions: 0, highestTrialFloor: 0, unopenedTombs: 0, totalTombs: 0 };
    }
  }

  function getAllSlotSummaries() {
    return [1, 2, 3].map(s => getSaveSummary(s));
  }

  function saveGame(state, slot = activeSlot) {
    if (sandboxLock) return false; // Phòng Thử Nghiệm không bao giờ ghi đè Khe Lưu thật
    try {
      const curMapId = state.world?.currentMapId || "village";
      const mapObjects = state.world?.exportAllMapObjects ? state.world.exportAllMapObjects() : {};
      const payload = {
        version: 3,
        slot,
        currentMapId: curMapId,
        savedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
        elapsed: state.elapsed || 0,
        player: {
          x: Math.round(state.player.x),
          y: Math.round(state.player.y),
          daoName: state.player.daoName || "",
          gender: state.player.gender === "female" ? "female" : "male",
          appearance: { ...(state.player.appearance || {}) },
          syncGearVisuals: state.player.syncGearVisuals !== false,
          equippedGear: state.player.equippedGear ? JSON.parse(JSON.stringify(state.player.equippedGear)) : {},
          bagGear: Array.isArray(state.player.bagGear) ? JSON.parse(JSON.stringify(state.player.bagGear.slice(0, 24))) : [],
          realmIndex: state.player.realmIndex,
          hp: Math.round(state.player.hp),
          qi: Math.round(state.player.qi),
          exp: state.player.exp,
          lifespan: Number(state.player.lifespan.toFixed(2)),
          maxLifespan: Number(state.player.maxLifespan.toFixed(2)),
          lifeNumber: state.player.lifeNumber,
          weaponSlots: [...state.player.weaponSlots],
          weaponOriginRealm: state.player.weaponOriginRealm || 0,
          selectedReforgeSlot: state.player.selectedReforgeSlot || 0,
          extremeForgeStacks: state.player.extremeForgeStacks || 0,
          weaponRefineLv: state.player.weaponRefineLv || 0,
          spiritDewTimer: Number((state.player.spiritDewTimer || 0).toFixed(1)),
          luuBuffTimer: Number((state.player.luuBuffTimer || 0).toFixed(1)),
          thuLiemMode: !!state.player.thuLiemMode,
          autoSalvageMode: ["off", "common", "spirit"].includes(state.player.autoSalvageMode) ? state.player.autoSalvageMode : "off",
          insuredGearIds: Array.isArray(state.player.insuredGearIds) ? state.player.insuredGearIds.slice(0, 2) : [],
          quickBeltItem: state.player.quickBeltItem || "herb",
          goldenMeridianBonus: state.player.goldenMeridianBonus || 0,
          title: state.player.title || "",
          ngoDaoPoints: state.player.ngoDaoPoints || 0,
          daoTalents: { ...(state.player.daoTalents || {}) },
          scrolls: [...(state.player.scrolls || [])],
          scrollLevels: { ...(state.player.scrollLevels || {}) },
          selectedStance: state.player.selectedStance,
          facingDir: state.player.facingDir,
          skillCooldown: Math.round(state.player.skillCooldown || 0),
          ultimateCooldown: Math.round(state.player.ultimateCooldown || 0),
          elixirs: { ...state.player.elixirs }
        },
        inventory: {
          ...state.inventory,
          biomeMats: {
            wood: 0, ice: 0, fire: 0, thunder: 0,
            ...(state.inventory?.biomeMats || {})
          }
        },
        village: state.village && state.village.exportState ? state.village.exportState() : null,
        world: {
          currentMapId: curMapId,
          mapObjects,
          weather: { ...state.world.weather }
        },
        flags: state.arrays.flags.map(f => ({
          x: Math.round(f.x),
          y: Math.round(f.y),
          type: f.type,
          color: f.color,
          hp: Math.round(f.hp ?? 60),
          maxHp: Math.round(f.maxHp ?? 60),
          life: Number(f.life.toFixed(2))
        })),
        selectedFlagIdx: state.arrays.selectedIdx
      };
      const meta = mergeMeta(loadMeta(slot), {
        daoName: state.player.daoName || undefined,
        refineDust: state.inventory?.refineDust ?? 0,
        ngoDaoPoints: state.player.ngoDaoPoints || 0,
        daoTalents: state.player.daoTalents || {},
        highestRealm: state.player.realmIndex,
        totalLives: state.player.lifeNumber,
        totalCommissions: state.totalCommissions,
        codex: state.codex || undefined,
        codexClaimed: state.codexClaimed || undefined,
        highestTrialFloor: state.highestTrialFloor || 0,
        achievementsClaimed: state.achievementsClaimed || undefined,
        stats: state.stats || undefined,
        ...(state.metaOverrides || {})
      });
      return commitSlot({
        save: JSON.stringify(payload),
        meta: JSON.stringify(meta),
        tombs: JSON.stringify((state.world.tombs || loadTombs(slot)).slice(-3)),
        chest: JSON.stringify((state.chestItems || loadChest(slot)).slice(0, 40))
      }, slot);
    } catch (e) {
      console.warn("Save failed:", e);
      return false;
    }
  }

  function clearSave(slot = activeSlot) {
    if (sandboxLock) return;
    try { return writeSlotRaw("save", null, slot); } catch { return false; }
  }

  function clearAll(slot = activeSlot) {
    if (sandboxLock) return;
    try {
      if (!commitSlot({ save: null, meta: null, tombs: null, chest: null }, slot)) return false;
      if (slot === 1) {
        localStorage.removeItem(LEGACY_SAVE_KEY);
        localStorage.removeItem(LEGACY_META_KEY);
        localStorage.removeItem(LEGACY_TOMBS_KEY);
      }
    } catch {}
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function exportSlotBundle(slot = activeSlot) {
    if (sandboxLock) return { ok: false, error: "SANDBOX_LOCKED" };
    const idx = (slot === 2 || slot === 3) ? slot : 1;
    try {
      const saveRaw = readSlotRaw("save", idx);
      const saveObj = saveRaw ? JSON.parse(saveRaw) : null;
      const metaObj = loadMeta(idx);
      const tombsObj = loadTombs(idx);
      const chestObj = loadChest(idx);
      const bundle = {
        magic: "VKLD_SAVE_BUNDLE_V1",
        exportedAt: new Date().toISOString(),
        sourceSlot: idx,
        save: saveObj,
        meta: metaObj,
        tombs: tombsObj,
        chest: chestObj
      };
      const json = JSON.stringify(bundle, null, 2);
      const compact = JSON.stringify(bundle);
      const code = "VKLD1:" + utf8ToBase64(compact);
      return { ok: true, slot: idx, bundle, json, code };
    } catch (e) {
      return { ok: false, error: String(e?.message || "EXPORT_FAILED") };
    }
  }

  function importSlotBundle(slot, rawInput) {
    if (sandboxLock) return { ok: false, error: "SANDBOX_LOCKED" };
    const idx = (slot === 2 || slot === 3) ? slot : 1;
    try {
      let parsed = null;
      if (rawInput && typeof rawInput === "object") {
        parsed = JSON.parse(JSON.stringify(rawInput));
      } else if (typeof rawInput === "string") {
        const trimmed = rawInput.trim();
        if (!trimmed) return { ok: false, error: "EMPTY_INPUT" };
        if (trimmed.startsWith("VKLD1:")) {
          parsed = JSON.parse(base64ToUtf8(trimmed.slice(6).trim()));
        } else if (trimmed.startsWith("{")) {
          parsed = JSON.parse(trimmed);
        } else {
          parsed = JSON.parse(base64ToUtf8(trimmed));
        }
      }
      if (!parsed || typeof parsed !== "object") {
        return { ok: false, error: "INVALID_BUNDLE" };
      }
      // Cho phép nhập cả gói VKLD_SAVE_BUNDLE_V1 hoặc payload save_v2 đơn lẻ
      let saveObj = null, metaObj = null, tombsArr = [], chestArr = [];
      if (parsed.magic === "VKLD_SAVE_BUNDLE_V1") {
        if (parsed.save !== null && !isValidSave(parsed.save)) return { ok: false, error: "INVALID_SAVE" };
        if (parsed.meta !== undefined && !isRecord(parsed.meta)) return { ok: false, error: "INVALID_META" };
        if (parsed.tombs !== undefined && !Array.isArray(parsed.tombs)) return { ok: false, error: "INVALID_TOMBS" };
        if (parsed.chest !== undefined && !Array.isArray(parsed.chest)) return { ok: false, error: "INVALID_CHEST" };
        saveObj = parsed.save;
        metaObj = parsed.meta || defaultMeta();
        tombsArr = Array.isArray(parsed.tombs) ? parsed.tombs : [];
        chestArr = Array.isArray(parsed.chest) ? parsed.chest : [];
      } else if (parsed.player && Number.isInteger(parsed.version)) {
        if (!isValidSave(parsed)) return { ok: false, error: "INVALID_SAVE" };
        saveObj = parsed;
        metaObj = defaultMeta();
      } else {
        return { ok: false, error: "UNRECOGNIZED_FORMAT" };
      }

      if (!tombsArr.every(t => isRecord(t) && (!t.weaponSlots || validWeaponSlots(t.weaponSlots)) && (!t.equippedGear || (Array.isArray(t.equippedGear) && t.equippedGear.every(validGear))))) {
        return { ok: false, error: "INVALID_TOMBS" };
      }
      if (!chestArr.every(validGear)) return { ok: false, error: "INVALID_CHEST" };
      if (saveObj) saveObj.slot = idx;
      // Chuẩn hóa trước mọi thao tác ghi; không xóa meta đích để thử dữ liệu nhập.
      const def = defaultMeta();
      const cleanMeta = { ...def, ...metaObj, daoName: typeof metaObj.daoName === "string" ? metaObj.daoName.slice(0, 24) : "", stats: normStats(metaObj.stats) };
      for (const key of ["daoTalents", "codex", "codexClaimed", "achievementsClaimed"]) {
        if (metaObj[key] !== undefined && !isRecord(metaObj[key])) return { ok: false, error: "INVALID_META" };
      }
      const values = {
        save: saveObj ? JSON.stringify(saveObj) : null,
        meta: JSON.stringify(cleanMeta),
        tombs: JSON.stringify(tombsArr.slice(-3)),
        chest: JSON.stringify(chestArr.slice(0, 40))
      };
      if (!commitSlot(values, idx)) return { ok: false, error: "STORAGE_ERROR" };
      return { ok: true, slot: idx };
    } catch (e) {
      return { ok: false, error: "PARSE_ERROR" };
    }
  }

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function validWeaponSlots(slots) {
    return Array.isArray(slots) && slots.length <= 3 && slots.every(element => ["wood", "ice", "fire", "thunder"].includes(element));
  }

  function validGear(item) {
    return isRecord(item) && ["helm", "armor", "gloves", "cloak", "boots", "accessory"].includes(item.slot);
  }

  function isValidSave(data) {
    if (!isRecord(data) || !Number.isInteger(data.version) || data.version < 1 || data.version > 4 || !isRecord(data.player)) return false;
    const p = data.player;
    if (p.realmIndex !== undefined && (!Number.isInteger(p.realmIndex) || p.realmIndex < 0 || p.realmIndex >= window.GAME_CONFIG.realms.length)) return false;
    for (const key of ["x", "y", "hp", "qi", "exp", "lifespan", "maxLifespan"]) {
      if (p[key] !== undefined && !Number.isFinite(p[key])) return false;
    }
    if (p.weaponSlots !== undefined && !validWeaponSlots(p.weaponSlots)) return false;
    if (p.bagGear !== undefined && (!Array.isArray(p.bagGear) || !p.bagGear.every(validGear))) return false;
    if (p.equippedGear !== undefined && (!isRecord(p.equippedGear) || !Object.values(p.equippedGear).every(item => item === null || validGear(item)))) return false;
    if (data.inventory !== undefined && !isRecord(data.inventory)) return false;
    if (data.flags !== undefined && (!Array.isArray(data.flags) || !data.flags.every(isRecord))) return false;
    return true;
  }

  return {
    getActiveSlot,
    setActiveSlot,
    getAllSlotSummaries,
    hasSave,
    getSaveSummary,
    saveGame,
    loadGame,
    clearSave,
    clearAll,
    loadMeta,
    saveMeta,
    loadTombs,
    saveTombs,
    loadChest,
    saveChest,
    exportSlotBundle,
    importSlotBundle,
    exportSlotData: exportSlotBundle,
    importSlotData: (rawInput, slot = activeSlot) => importSlotBundle(slot, rawInput),
    setSandboxLock,
    isSandboxLocked
  };
})();
