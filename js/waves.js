// ============ WAVE SYSTEM (100 waves, 10 phases, guaranteed boss triggers, no stuck waves) ============

const WAVE_PHASES = [
  { range:[1,10],   label:'LÀM QUEN',             diffMult:1.00 },
  { range:[11,20],  label:'TĂNG ĐỘ KHÓ',          diffMult:1.18 },
  { range:[21,30],  label:'ĐỊCH TINH NHUỆ',       diffMult:1.38 },
  { range:[31,40],  label:'KỸ NĂNG ĐẶC BIỆT',     diffMult:1.60 },
  { range:[41,50],  label:'BOSS MẠNH',            diffMult:1.85 },
  { range:[51,60],  label:'THIÊN HÀ NGUY HIỂM',   diffMult:2.15 },
  { range:[61,70],  label:'ĐỊCH CẤP CAO',         diffMult:2.50 },
  { range:[71,80],  label:'BOSS LIÊN TIẾP',       diffMult:2.90 },
  { range:[81,90],  label:'THỬ THÁCH ĐẶC BIỆT',   diffMult:3.35 },
  { range:[91,100], label:'ĐẠI CHIẾN CUỐI CÙNG',  diffMult:3.90 },
];

function getWavePhase(waveNum){
  return WAVE_PHASES.find(p => waveNum >= p.range[0] && waveNum <= p.range[1]) || WAVE_PHASES[WAVE_PHASES.length-1];
}

// Boss list sorted by trigger wave - guarantees every boss appears exactly once, in order.
const BOSS_TRIGGER_LIST = BOSS_TYPES.slice().sort((a,b)=>a.waveMin-b.waveMin);
function getBossForWave(waveNum){
  return BOSS_TRIGGER_LIST.find(b => b.waveMin === waveNum) || null;
}

// Enemy pools per phase index (0-9) - which enemy ids are allowed to spawn, widening as phases progress.
function enemyPoolForPhase(phaseIdx){
  const normals = ENEMY_TYPES.filter(e=>e.tier==='normal').map(e=>e.id);
  const elites  = ENEMY_TYPES.filter(e=>e.tier==='elite').map(e=>e.id);
  if (phaseIdx <= 1) return normals.slice(0, 6 + phaseIdx*2);           // waves 1-20: only basic normals, widening
  if (phaseIdx === 2) return normals.concat(elites.slice(0,2));          // 21-30: elites appear
  if (phaseIdx === 3) return normals.concat(elites.slice(0,4));          // 31-40
  if (phaseIdx === 4) return normals.concat(elites.slice(0,5));          // 41-50
  if (phaseIdx === 5) return normals.concat(elites.slice(0,6));          // 51-60
  if (phaseIdx === 6) return normals.concat(elites);                     // 61-70: all elites unlocked
  return normals.concat(elites);                                        // 71-100: full roster, heavier counts/difficulty instead
}

// Deterministic-ish pseudo random per wave so a given wave number always has a sensible, non-empty composition.
function mulberry32(seed){
  return function(){
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/**
 * Generates a full wave configuration. ALWAYS returns at least one enemy group (never an empty/stuck wave),
 * unless it's a pure boss wave (which always has a boss and is cleared by killing it).
 */
function generateWaveConfig(waveNum, modeId){
  const phase = getWavePhase(waveNum);
  const phaseIdx = WAVE_PHASES.indexOf(phase);
  const rand = mulberry32(waveNum * 7919 + (modeId==='hard'?1337:0));
  const bossDef = getBossForWave(waveNum);
  const hardMult = modeId === 'hard' ? 1.5 : 1;
  const enrageLate = phaseIdx >= 7; // waves 71+: boss liên tiếp / thử thách / đại chiến -> extra mini-escort waves

  const groups = [];
  let totalEnemies = 0;

  if (bossDef){
    // Boss wave: optionally escorted by a handful of adds in later phases, guaranteed clearable.
    if (enrageLate){
      const pool = enemyPoolForPhase(phaseIdx);
      const escortCount = 4 + Math.floor(phaseIdx);
      for (let i=0;i<escortCount;i++){
        groups.push({ enemyId: pool[Math.floor(rand()*pool.length)], delay: 1.2*i, formationOffset: (i%2===0?-1:1)*(40+i*6) });
      }
      totalEnemies += escortCount;
    }
    return {
      waveNum, phaseLabel: phase.label, diffMult: phase.diffMult*hardMult,
      isBossWave:true, bossId: bossDef.id, groups, totalEnemies,
      timeLimitSec: 240, rewardGold: Math.round(80 + waveNum*3), rewardDiamond: Math.round(1 + waveNum/12),
    };
  }

  const pool = enemyPoolForPhase(phaseIdx);
  const baseCount = 6 + Math.floor(waveNum/3);
  const countThisWave = Math.min(40, baseCount + Math.floor(rand()*4));

  for (let i=0;i<countThisWave;i++){
    const id = pool[Math.floor(rand()*pool.length)];
    groups.push({
      enemyId: id,
      delay: i * (0.55 - Math.min(0.3, waveNum*0.002)),
      formationOffset: (rand()*2-1) * 140,
    });
  }
  totalEnemies = groups.length;

  // safety net - this should be mathematically impossible given baseCount>=6, but guard anyway.
  if (totalEnemies === 0){
    groups.push({ enemyId: pool[0] || 'en01', delay:0, formationOffset:0 });
    totalEnemies = 1;
  }

  return {
    waveNum, phaseLabel: phase.label, diffMult: phase.diffMult*hardMult,
    isBossWave:false, bossId:null, groups, totalEnemies,
    timeLimitSec: Math.round(45 + countThisWave*1.8),
    rewardGold: Math.round(20 + waveNum*2.2),
    rewardDiamond: waveNum % 5 === 0 ? 1 : 0,
  };
}

function totalWavesForMode(modeId){
  if (modeId === 'campaign' || modeId === 'hard' || modeId === 'challenge') return 100;
  if (modeId === 'bossrush') return BOSS_TRIGGER_LIST.length;
  return Infinity; // survival, endless, defense, timeattack
}
