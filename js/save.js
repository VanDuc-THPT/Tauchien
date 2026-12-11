// ============ SAVE SYSTEM (LocalStorage) ============
const SAVE_KEY = 'spacewar_galaxy_dominator_save_v1';
const SAVE_VERSION = 1;

function defaultSave(){
  return {
    version: SAVE_VERSION,
    createdAt: Date.now(),
    lastLoginAt: Date.now(),
    loginStreak: 1,
    currency: { gold: 500, diamond: 30, energy: 50 },
    player: { level: 1, exp: 0, expToNext: 100 },
    ships: { owned: ['sh_01'], equipped: 'sh_01' },
    shipUpgrades: {}, // shipId -> { branchId: level }
    skins: { owned: ['skin_default_01'], equippedByShip: {} },
    cosmetics: { paint: ['paint_default'], bullet: ['bfx_default'], engine: ['efx_default'],
                 equippedPaint:'paint_default', equippedBullet:'bfx_default', equippedEngine:'efx_default' },
    drones: { owned: [], equipped: null },
    boosters: { owned: {} },
    skills: { unlocked: ['sk_01','sk_04'], levels: { sk_01:1, sk_04:1 }, equipped: ['sk_01','sk_04','',''] },
    missions: { daily: {}, long: {}, dailyResetAt: 0 },
    achievements: { unlocked: {} },
    stats: {
      totalMatches:0, totalKills:0, totalBossKills:0, highestWave:0, highScore:0,
      totalGoldEarned:0, totalSkillUses:0, totalPlayTimeSec:0
    },
    progress: { campaignWave: 1, unlockedModes: ['campaign','bossrush','survival'] },
    settings: {
      musicOn:true, sfxOn:true, musicVol:0.6, sfxVol:0.8,
      graphics:'high', effects:true, batterySaver:false, controlScheme:'drag', language:'vi', hasSeenControlsHint:false
    },
  };
}

function deepMerge(base, patch){
  if (typeof base !== 'object' || base===null) return patch===undefined?base:patch;
  const out = Array.isArray(base) ? base.slice() : {...base};
  for (const k in patch){
    if (patch[k] && typeof patch[k]==='object' && !Array.isArray(patch[k]) && base[k] && typeof base[k]==='object' && !Array.isArray(base[k])){
      out[k] = deepMerge(base[k], patch[k]);
    } else if (out[k] === undefined){
      out[k] = patch[k];
    }
  }
  return out;
}

const SaveSystem = (() => {
  let data = null;
  let dirty = false;
  let autoSaveTimer = null;

  function load(){
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw){
        data = defaultSave();
        persist();
        return data;
      }
      const parsed = JSON.parse(raw);
      // merge with defaults to tolerate missing keys after updates (never wipes existing progress)
      data = deepMerge(defaultSave(), parsed);
      data.version = SAVE_VERSION;
      return data;
    } catch(e){
      console.error('Save load failed, creating fresh save (old data left untouched in storage):', e);
      data = defaultSave();
      return data;
    }
  }

  function persist(){
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      dirty = false;
      return true;
    } catch(e){
      console.error('Save persist failed:', e);
      return false;
    }
  }

  function markDirty(){ dirty = true; }

  function startAutoSave(){
    if (autoSaveTimer) clearInterval(autoSaveTimer);
    autoSaveTimer = setInterval(()=>{ if (dirty) persist(); }, 4000);
    window.addEventListener('visibilitychange', ()=>{ if (document.hidden && dirty) persist(); });
    window.addEventListener('beforeunload', ()=>{ if (dirty) persist(); });
  }

  function get(){ return data; }

  function wipe(){
    localStorage.removeItem(SAVE_KEY);
    data = defaultSave();
    persist();
    return data;
  }

  // ---- currency helpers (never allow negative balance / over-spend) ----
  function canAfford(type, amount){
    return (data.currency[type]||0) >= amount;
  }
  function spend(type, amount){
    if (!canAfford(type, amount)) return false;
    data.currency[type] -= amount;
    markDirty();
    return true;
  }
  function earn(type, amount){
    if (amount <= 0) return;
    data.currency[type] = (data.currency[type]||0) + amount;
    if (type==='gold') data.stats.totalGoldEarned += amount;
    markDirty();
  }

  return { load, persist, markDirty, startAutoSave, get, wipe, canAfford, spend, earn };
})();
