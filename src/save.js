window.SaveSystem = (() => {
  const ACTIVE_SLOT_KEY = "vkld_active_slot_v2";
  const LEGACY_SAVE_KEY = "vkld_save_v1";
  const LEGACY_META_KEY = "vkld_meta_v1";
  const LEGACY_TOMBS_KEY = "vkld_tombs_v1";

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
      tombs: `vkld_slot_${idx}_tombs_v2`
    };
  }

  // Tự động di trú dữ liệu cũ vkld_save_v1 sang Khe Lưu 1 lần đầu tiên
  (function migrateLegacyToSlot1() {
    try {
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
    } catch {}
  })();

  function getActiveSlot() {
    return activeSlot;
  }

  function setActiveSlot(slot) {
    const idx = (slot === 2 || slot === 3) ? slot : 1;
    activeSlot = idx;
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(idx)); } catch {}
    return activeSlot;
  }

  function defaultMeta() {
    return {
      ngoDaoPoints: 0,
      highestRealm: 0,
      totalLives: 1,
      ascensions: 0,
      daoTalents: { kiemDao: 0, linhMach: 0, truongSinh: 0, danKhi: 0 },
      codex: { monsters: {}, resonances: {} }
    };
  }

  function loadMeta(slot = activeSlot) {
    try {
      const m = JSON.parse(localStorage.getItem(keysFor(slot).meta) || "null");
      if (m && typeof m === "object") {
        const def = defaultMeta();
        return {
          ngoDaoPoints: Number(m.ngoDaoPoints) || 0,
          highestRealm: Number(m.highestRealm) || 0,
          totalLives: Number(m.totalLives) || 1,
          ascensions: Number(m.ascensions) || 0,
          daoTalents: { ...def.daoTalents, ...(m.daoTalents || {}) },
          codex: {
            monsters: { ...(m.codex?.monsters || {}) },
            resonances: { ...(m.codex?.resonances || {}) }
          }
        };
      }
    } catch {}
    return defaultMeta();
  }

  function saveMeta(meta, slot = activeSlot) {
    try {
      const cur = loadMeta(slot);
      const merged = {
        ngoDaoPoints: meta.ngoDaoPoints !== undefined ? Number(meta.ngoDaoPoints) : cur.ngoDaoPoints,
        highestRealm: Math.max(cur.highestRealm, Number(meta.highestRealm) || 0),
        totalLives: Math.max(cur.totalLives, Number(meta.totalLives) || 1),
        ascensions: meta.ascensions !== undefined ? Number(meta.ascensions) : cur.ascensions,
        daoTalents: { ...cur.daoTalents, ...(meta.daoTalents || {}) },
        codex: {
          monsters: { ...cur.codex.monsters, ...(meta.codex?.monsters || {}) },
          resonances: { ...cur.codex.resonances, ...(meta.codex?.resonances || {}) }
        }
      };
      localStorage.setItem(keysFor(slot).meta, JSON.stringify(merged));
      return true;
    } catch {
      return false;
    }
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
    try {
      const raw = JSON.parse(localStorage.getItem(keysFor(slot).tombs) || "[]");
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
    try {
      localStorage.setItem(keysFor(slot).tombs, JSON.stringify((tombs || []).slice(-3)));
      return true;
    } catch {
      return false;
    }
  }

  function hasSave(slot = activeSlot) {
    try {
      const raw = localStorage.getItem(keysFor(slot).save);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return !!(parsed && (parsed.version === 1 || parsed.version === 2 || parsed.version === 3) && parsed.player);
    } catch {
      return false;
    }
  }

  function loadGame(slot = activeSlot) {
    try {
      const raw = localStorage.getItem(keysFor(slot).save);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.player) return null;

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
      if (!data) {
        return {
          slot,
          hasSave: false,
          ngoDaoPoints: meta.ngoDaoPoints,
          ascensions: meta.ascensions,
          unopenedTombs: tombs.filter(t => !t.opened).length,
          totalTombs: tombs.length
        };
      }
      const p = data.player;
      const realm = window.GAME_CONFIG.realms[p.realmIndex]?.name || "Luyện Khí";
      const mainElem = p.weaponSlots?.[0];
      const elemNames = { wood: "Độc Mộc", ice: "Hàn Băng", fire: "Địa Hỏa", thunder: "Thiên Lôi" };
      const mapCfg = window.GAME_CONFIG.maps?.[data.currentMapId || "village"];
      return {
        slot,
        hasSave: true,
        lifeNumber: p.lifeNumber || 1,
        realmName: realm,
        mapId: data.currentMapId || "village",
        mapName: mapCfg ? mapCfg.shortName : "Làng Tán Tu",
        lifespan: Math.ceil(p.lifespan || 0),
        weaponTag: mainElem ? elemNames[mainElem] : "Phôi Kiếm",
        ngoDaoPoints: Math.max(meta.ngoDaoPoints || 0, p.ngoDaoPoints || 0),
        ascensions: meta.ascensions || 0,
        unopenedTombs: tombs.filter(t => !t.opened).length,
        totalTombs: tombs.length,
        savedAt: data.savedAt || ""
      };
    } catch {
      return { slot, hasSave: false, ngoDaoPoints: 0, ascensions: 0, unopenedTombs: 0, totalTombs: 0 };
    }
  }

  function getAllSlotSummaries() {
    return [1, 2, 3].map(s => getSaveSummary(s));
  }

  function saveGame(state, slot = activeSlot) {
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
          ngoDaoPoints: state.player.ngoDaoPoints || 0,
          daoTalents: { ...(state.player.daoTalents || {}) },
          scrolls: [...(state.player.scrolls || [])],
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
      localStorage.setItem(keysFor(slot).save, JSON.stringify(payload));
      saveMeta({
        ngoDaoPoints: state.player.ngoDaoPoints || 0,
        daoTalents: state.player.daoTalents || {},
        highestRealm: state.player.realmIndex,
        totalLives: state.player.lifeNumber,
        codex: state.codex || undefined
      }, slot);
      return true;
    } catch (e) {
      console.warn("Save failed:", e);
      return false;
    }
  }

  function clearSave(slot = activeSlot) {
    try { localStorage.removeItem(keysFor(slot).save); } catch {}
  }

  function clearAll(slot = activeSlot) {
    try {
      const k = keysFor(slot);
      localStorage.removeItem(k.save);
      localStorage.removeItem(k.meta);
      localStorage.removeItem(k.tombs);
      if (slot === 1) {
        localStorage.removeItem(LEGACY_SAVE_KEY);
        localStorage.removeItem(LEGACY_META_KEY);
        localStorage.removeItem(LEGACY_TOMBS_KEY);
      }
    } catch {}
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
    saveTombs
  };
})();
