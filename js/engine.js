// ============ CORE GAME ENGINE ============

const Game = (() => {
  let canvas, ctx, W=0, H=0, DPR=1;
  let running = false, paused = false;
  let rafId = null;
  let lastTime = 0;
  let accumulatedTime = 0;

  let save;
  let modeId = 'campaign';
  let selectedShipId = null;

  let player, bullets, enemyBullets, enemies, items, particles, boss, drones, wingmen;
  let waveNum = 1, waveConfig = null, spawnQueue = [], spawnTimer = 0, waveActive = false, waveClearedTimer = 0;
  let totalWavesThisRun = 100;
  let score = 0, combo = 0, comboTimer = 0, scoreMult = 1, lives = 3;
  let runStats = { kills:0, bossKills:0, goldCollected:0, wavesCleared:0, skillUses:0 };
  let gameTime = 0;
  let timeAttackLimit = 300;
  let defenseBaseHp = 100, defenseBaseMaxHp = 100;
  let survivalWaveMult = 1;
  let challengeMods = null;
  let worldInterface;
  let bgStars = [];
  let input = { x:0, y:0, dragging:false, firing:true, keys:{} };
  let skillState = []; // [{id, cooldownLeft, maxCooldown}]
  let haste = null, shieldState = null, counterState = null, stealthT=0, momentumT=0;
  let energy = 0, energyMax = 100;
  let phoenixUsed = false;
  let effectsOn = true, graphicsQuality = 'high';
  let onGameEndListeners = []; // array of callback(win, stats) - supports multiple subscribers
  let activeDrone = null, droneTimer = 0, wingmenTimer=0;
  let lowPerfParticleCap = 60, highPerfParticleCap = 220;

  function setup(canvasEl, saveSystemData){
    canvas = canvasEl; ctx = canvas.getContext('2d');
    save = saveSystemData;
    resize();
    window.addEventListener('resize', resize);
    initInput();
    initStars();
  }

  function resize(){
    DPR = Math.min(2, window.devicePixelRatio||1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W*DPR; canvas.height = H*DPR;
    ctx.setTransform(DPR,0,0,DPR,0,0);
  }

  function initStars(){
    bgStars = [];
    for (let i=0;i<90;i++) bgStars.push({ x:Math.random()*2000, y:Math.random()*2000, s:Math.random()*2+0.4, sp:Math.random()*40+10, hue: Math.random()>0.8?'#4dd8ff':'#ffffff' });
  }

  // ---------------- INPUT ----------------
  function initInput(){
    const pad = document.getElementById('touchPad');
    let touchId = null;
    pad.addEventListener('touchstart', e=>{
      const t = e.changedTouches[0]; touchId = t.identifier;
      input.dragging = true; input.touchStartX=t.clientX; input.touchStartY=t.clientY;
      input.shipStartX = player ? player.x : 0; input.shipStartY = player ? player.y : 0;
      e.preventDefault();
    }, {passive:false});
    pad.addEventListener('touchmove', e=>{
      for (const t of e.changedTouches){
        if (t.identifier===touchId){
          const dx=t.clientX-input.touchStartX, dy=t.clientY-input.touchStartY;
          input.targetX = input.shipStartX+dx; input.targetY = input.shipStartY+dy;
        }
      }
      e.preventDefault();
    }, {passive:false});
    pad.addEventListener('touchend', e=>{ input.dragging=false; touchId=null; }, {passive:false});

    window.addEventListener('keydown', e=>{
      const k = e.key.toLowerCase();
      input.keys[k] = true;
      // skill hotkeys 1-4: fire immediately on keydown (ignore OS auto-repeat), only while a run is active.
      if (!e.repeat && running && !paused){
        const idx = SKILL_KEY_LABELS.indexOf(e.key);
        if (idx !== -1) useSkill(idx);
        if (k===' ' || k==='spacebar'){ input.firing = !input.firing; e.preventDefault(); }
      }
    });
    window.addEventListener('keyup', e=>{ input.keys[e.key.toLowerCase()]=false; });

    // Desktop: ship follows the mouse cursor directly (no need to hold the button down) - standard shooter feel.
    // Mobile: touch events above handle drag-to-move instead; mousemove rarely fires there so this is safe either way.
    pad.addEventListener('mousedown', e=>{
      input.dragging = true; input.mouseMode = true;
      input.targetX = e.clientX; input.targetY = e.clientY;
    });
    pad.addEventListener('mousemove', e=>{
      input.mouseMode = true; input.dragging = true;
      input.targetX = e.clientX; input.targetY = e.clientY;
    });
    window.addEventListener('mousemove', e=>{
      if (input.mouseMode && input.dragging){ input.targetX = e.clientX; input.targetY = e.clientY; }
    });

    document.addEventListener('visibilitychange', ()=>{
      if (document.hidden && running && !paused) setPaused(true, true);
    });
  }

  // ---------------- SHIP STAT COMPUTATION ----------------
  function computeShipStats(shipId){
    const def = getShipDef(shipId);
    const s = save;
    const mAtk = getShipUpgradeMultiplier(s, shipId, 'atk');
    const mFire = getShipUpgradeMultiplier(s, shipId, 'firerate');
    const mHp = getShipUpgradeMultiplier(s, shipId, 'hp');
    const mArmor = 1; const armorBonus = (getShipUpgradeLevel(s,shipId,'armor')*0.008);
    const mSpeed = getShipUpgradeMultiplier(s, shipId, 'moveSpd');
    const mEnergy = getShipUpgradeMultiplier(s, shipId, 'energy');
    const mLaser = getShipUpgradeMultiplier(s, shipId, 'laser');
    const mItem = getShipUpgradeMultiplier(s, shipId, 'item');
    const mBounty = getShipUpgradeMultiplier(s, shipId, 'bounty');
    return {
      def,
      hpMax: Math.round(def.hp * mHp),
      dmg: def.dmg * mAtk,
      fireRate: def.fireRate * mFire,
      speed: def.speed * mSpeed,
      armor: Math.min(0.6, def.armor + armorBonus),
      energyMax: Math.round(def.energyMax * mEnergy),
      laserMult: mLaser,
      itemMult: mItem,
      bountyMult: mBounty,
    };
  }

  // ---------------- RUN LIFECYCLE ----------------
  function startRun(opts){
    // the game screen may have been display:none (0x0) when setup() first ran - resize now that it's visible.
    resize();
    modeId = opts.modeId;
    selectedShipId = opts.shipId;
    const stats = computeShipStats(selectedShipId);
    const skinId = (save.skins.equippedByShip && save.skins.equippedByShip[selectedShipId]) || 'skin_default_01';
    const skin = getSkinDef(skinId);

    player = {
      x: W/2, y: H*0.8, r: 18,
      hpMax: stats.hpMax, hp: stats.hpMax,
      dmg: stats.dmg, fireRate: stats.fireRate, speed: stats.speed, armor: stats.armor,
      fireTimer: 0, invuln: 0,
      shipId: selectedShipId, def: stats.def, stats,
      skin, paletteHull: (skin && skin.hull) || stats.def.palette.hull,
      paletteAccent: (skin && skin.accent) || stats.def.palette.accent,
      bulletColor: (getShopItem(SHOP_BULLET_FX, save.cosmetics.equippedBullet)||{}).color || stats.def.palette.engine,
    };
    bullets=[]; enemyBullets=[]; enemies=[]; items=[]; particles=[]; boss=null; drones=[]; wingmen=[];
    waveNum = 1; score=0; combo=0; comboTimer=0; scoreMult=1; lives = (modeId==='defense'?1:3);
    energy = stats.energyMax*0.5; energyMax = stats.energyMax;
    phoenixUsed = false; haste=null; shieldState=null; counterState=null; stealthT=0; momentumT=0;
    runStats = { kills:0, bossKills:0, goldCollected:0, wavesCleared:0, skillUses:0 };
    gameTime = 0; timeAttackLimit = 300; defenseBaseMaxHp = 100; defenseBaseHp = 100; survivalWaveMult = 1;
    challengeMods = modeId==='challenge' ? rollChallengeMods() : null;
    if (challengeMods && challengeMods.lowHp) player.hp = Math.round(player.hp*0.6), player.hpMax=Math.round(player.hpMax*0.6);
    if (challengeMods && challengeMods.noSkills) skillState = [];
    totalWavesThisRun = totalWavesForMode(modeId);

    setupSkillBar();

    if (opts.useRevive) runStats.reviveCharge = true;
    if (opts.goldBoost) runStats.goldBoost = true;
    if (opts.shieldStart){ shieldState = { hits: 3, t: 5 }; }

    paused = false; running = true;
    hideOverlay('pauseOverlay'); hideOverlay('resultOverlay');

    if (modeId === 'bossrush'){ startNextBossOnly(); }
    else beginWave(waveNum);

    Audio_.startMusic('battle');
    lastTime = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function rollChallengeMods(){
    const options = [
      { lowHp:true, label:'Máu khởi đầu giảm 40%' },
      { heavyArmorEnemies:true, label:'Kẻ địch tăng 50% giáp' },
      { noSkills:true, label:'Không có kỹ năng - chỉ dùng súng chính' },
      { doubleEnemySpeed:true, label:'Kẻ địch tăng 30% tốc độ' },
    ];
    return options[Math.floor(Math.random()*options.length)];
  }

  function getShopItem(list, id){ return list.find(x=>x.id===id); }

  const SKILL_KEY_LABELS = ['1','2','3','4'];

  function setupSkillBar(){
    const bar = document.getElementById('skillBar');
    bar.innerHTML = '';
    skillState = [];
    const equipped = (challengeMods && challengeMods.noSkills) ? [] : (save.skills.equipped||[]).filter(Boolean);
    equipped.forEach((id,idx)=>{
      const def = getSkillDef(id);
      if (!def) return;
      const lv = save.skills.levels[id]||1;
      const eff = def.effect(lv);
      let cd = def.baseCooldown;
      const stats = computeShipStats(selectedShipId);
      if (getShipDef(selectedShipId).special === 'omega_core') cd *= 0.8;
      skillState.push({ id, def, level:lv, cooldownLeft:0, maxCooldown:cd, energyCost:def.energyCost });
      const btn = document.createElement('div');
      btn.className='skill-btn'; btn.dataset.idx=idx;
      btn.title = `${def.name} (phím ${SKILL_KEY_LABELS[idx]||'-'})`;
      btn.innerHTML = `<div class="cd-overlay"></div><div class="cd-text"></div><div class="ic-skill">${def.icon}</div><div class="key-label">${SKILL_KEY_LABELS[idx]||''}</div>`;
      btn.addEventListener('touchstart', (e)=>{ e.preventDefault(); useSkill(idx); }, {passive:false});
      btn.addEventListener('mousedown', ()=> useSkill(idx));
      bar.appendChild(btn);
    });
  }

  function useSkill(idx){
    const s = skillState[idx]; if (!s || s.cooldownLeft>0) return;
    if (energy < s.energyCost) { toast('Không đủ năng lượng!'); return; }
    energy -= s.energyCost;
    s.cooldownLeft = s.maxCooldown;
    runStats.skillUses++;
    Audio_.SFX.skillActivate();
    executeSkillEffect(s.def.effect(s.level));
  }

  function executeSkillEffect(eff){
    switch(eff.kind){
      case 'beam': {
        spawnParticleBurst(player.x, player.y-H*0.4, '#7dffea', 10);
        for (const e of enemies.slice()){
          if (Math.abs(e.x-player.x) < eff.width){ damageEnemy(e, eff.damage); }
        }
        if (boss && Math.abs(boss.x-player.x) < eff.width){ damageBoss(eff.damage); }
        break;
      }
      case 'homing': {
        for (let i=0;i<eff.count;i++) bullets.push(new Bullet(player.x+(i-1)*14, player.y-20, 0, -260, eff.damage, '#ff9d4d', 6, {friendly:true, homing:true}));
        break;
      }
      case 'nuke': {
        for (const e of enemies.slice()) damageEnemy(e, eff.damage);
        if (boss) damageBoss(eff.damage*0.6);
        spawnParticleBurst(player.x, H*0.4, '#ffcf4d', 40);
        shakeScreen(10);
        break;
      }
      case 'shield': shieldState = { hits: eff.hits, t: eff.duration }; break;
      case 'chainlightning': {
        const targets = enemies.slice(0, eff.jumps);
        targets.forEach(e=>damageEnemy(e, eff.damage));
        if (boss) damageBoss(eff.damage);
        break;
      }
      case 'meteor': {
        for (let i=0;i<eff.count;i++){
          setTimeout(()=>{
            const mx = 30+Math.random()*(W-60);
            spawnParticleBurst(mx, H*0.3+Math.random()*H*0.3, '#ff6b2a', 14);
            for (const e of enemies.slice()) if (Math.abs(e.x-mx)<50) damageEnemy(e, eff.damage);
            if (boss && Math.abs(boss.x-mx)<60) damageBoss(eff.damage);
            Audio_.SFX.hit();
          }, i*120);
        }
        break;
      }
      case 'plasmaball': bullets.push(new Bullet(player.x, player.y-20, 0, -340, eff.damage, '#4dd8ff', eff.radius, {friendly:true, pierce:99})); break;
      case 'radialburst': {
        for (let i=0;i<eff.count;i++){
          const a = (Math.PI*2/eff.count)*i;
          bullets.push(new Bullet(player.x, player.y, Math.cos(a)*280, Math.sin(a)*280, eff.damage, '#c06bff', 5, {friendly:true}));
        }
        break;
      }
      case 'haste': haste = { t: eff.duration, moveMult: eff.moveMult, fireMult: eff.fireMult }; break;
      case 'heal': player.hp = Math.min(player.hpMax, player.hp + player.hpMax*eff.percent); break;
      case 'dronecall': activeDrone = { t: eff.duration, damage: eff.damage, fireRate: eff.fireRate, fireTimer:0 }; break;
      case 'wingmen': wingmen = [ {side:-1,t:eff.duration,damage:eff.damage,fireTimer:0}, {side:1,t:eff.duration,damage:eff.damage,fireTimer:0} ]; break;
      case 'piercelaser': {
        for (const e of enemies.slice()) damageEnemy(e, eff.damage, true);
        if (boss) damageBoss(eff.damage);
        break;
      }
      case 'counter': counterState = { t: eff.duration, reflectPercent: eff.reflectPercent }; break;
      case 'ultimate': {
        for (const e of enemies.slice()) damageEnemy(e, eff.damage);
        if (boss) damageBoss(eff.damage*0.8);
        spawnParticleBurst(player.x, H*0.5, '#ff5ad1', 60);
        shakeScreen(16);
        break;
      }
    }
  }

  // ---------------- WAVE ORCHESTRATION ----------------
  function beginWave(n){
    waveConfig = generateWaveConfig(n, modeId);
    spawnQueue = waveConfig.groups.slice();
    spawnTimer = 0; waveActive = true; waveClearedTimer = 0;
    showWaveBanner(waveConfig.isBossWave ? `BOSS: ${getBossDef(waveConfig.bossId).name}` : `WAVE ${n}`);
    document.getElementById('hudWaveLabel').textContent = modeId==='survival'||modeId==='endless' ? `WAVE ${n}` : `WAVE ${n}/${isFinite(totalWavesThisRun)?totalWavesThisRun:'∞'}`;
    Audio_.SFX.waveStart();
    if (waveConfig.isBossWave) spawnBoss(waveConfig.bossId);
  }

  function startNextBossOnly(){
    const idx = waveNum-1;
    if (idx >= BOSS_TRIGGER_LIST.length){ endRun(true); return; }
    const def = BOSS_TRIGGER_LIST[idx];
    waveConfig = { isBossWave:true, bossId:def.id, diffMult: 1+idx*0.12, timeLimitSec:300, rewardGold: 150+idx*60, rewardDiamond: 3+idx };
    showWaveBanner(`BOSS ${idx+1}/15: ${def.name}`);
    document.getElementById('hudWaveLabel').textContent = `BOSS ${idx+1}/${BOSS_TRIGGER_LIST.length}`;
    spawnBoss(def.id);
    waveActive = true;
  }

  function spawnBoss(bossId){
    const def = getBossDef(bossId);
    boss = new Boss(def, W/2, -120, waveConfig.diffMult);
    document.getElementById('bossHpWrap').classList.add('show');
    document.getElementById('bossNameLabel').textContent = def.name;
    Audio_.SFX.bossAppear();
    Audio_.startMusic('boss');
  }

  function spawnEnemyFromGroup(g){
    const def = getEnemyDef(g.enemyId);
    if (!def) return;
    let diff = waveConfig.diffMult;
    if (challengeMods && challengeMods.heavyArmorEnemies) def.armor = (def.armor||0)+0.2;
    const x = W/2 + (g.formationOffset||0);
    const e = new Enemy(def, Math.max(30,Math.min(W-30,x)), -40, diff);
    if (challengeMods && challengeMods.doubleEnemySpeed) e.speed *= 1.3;
    enemies.push(e);
  }

  function spawnEnemyBullet(b){ enemyBullets.push(new Bullet(b.x,b.y,b.vx,b.vy,b.dmg,b.color,b.r,{isLaser:b.isLaser})); }

  function bossSummonAdds(bossObj){
    for (let i=0;i<3;i++){
      const pool = ENEMY_TYPES.filter(e=>e.tier==='normal');
      const def = pool[Math.floor(Math.random()*pool.length)];
      const e = new Enemy(def, bossObj.x + (i-1)*60, bossObj.y+40, 1+bossObj.phaseIdx*0.3);
      enemies.push(e);
    }
  }
  function bossMeteor(bossObj){
    const mx = 30+Math.random()*(W-60);
    setTimeout(()=>{
      spawnParticleBurst(mx, H*0.75, '#ff6b2a', 18);
      if (circleHit(player.x,player.y,player.r, mx, H*0.75, 50)) damagePlayer(30);
    }, 700);
    spawnParticleBurst(mx, 60, '#ff6b2a', 6);
  }
  function bossLightning(bossObj){
    if (circleHit(player.x,player.y,player.r*3, bossObj.x, bossObj.y, 300)){
      spawnParticleBurst(player.x,player.y,'#8ad6ff',10);
      damagePlayer(14);
    }
  }

  function onBossPhaseChange(bossObj){
    showWaveBanner(`${bossObj.def.name} - GIAI ĐOẠN ${bossObj.phaseIdx+1}`);
    spawnParticleBurst(bossObj.x,bossObj.y,'#ffffff',30);
  }

  function checkWaveClear(){
    if (!waveActive) return;
    if (waveConfig.isBossWave){
      if (boss && boss.dead){ onWaveWin(); }
      return;
    }
    if (spawnQueue.length===0 && enemies.length===0){ onWaveWin(); }
  }

  function onWaveWin(){
    waveActive = false;
    runStats.wavesCleared++;
    save.stats.highestWave = Math.max(save.stats.highestWave, waveNum);
    SaveSystem.earn('gold', waveConfig.rewardGold||0);
    if (waveConfig.rewardDiamond) SaveSystem.earn('diamond', waveConfig.rewardDiamond);
    runStats.goldCollected += waveConfig.rewardGold||0;
    toast(`Hoàn thành! +${waveConfig.rewardGold||0} Vàng`);
    Audio_.SFX.waveClear();
    document.getElementById('bossHpWrap').classList.remove('show');
    boss = null;
    updateMissionProgress('wavesCleared',1);
    updateMissionProgress('wavesClearedTotal',1, true);

    if (modeId==='timeattack' && gameTime > timeAttackLimit){ endRun(true); return; }
    if (modeId==='bossrush'){ waveNum++; if (waveNum-1 >= BOSS_TRIGGER_LIST.length){ endRun(true); return; } setTimeout(()=>startNextBossOnly(), 1200); return; }
    if (isFinite(totalWavesThisRun) && waveNum >= totalWavesThisRun){ setTimeout(()=>endRun(true), 800); return; }

    waveNum++;
    setTimeout(()=>beginWave(waveNum), 1400);
  }

  // ---------------- DAMAGE / COLLISION ----------------
  function damageEnemy(e, dmg, ignoreArmor){
    const dealt = e.takeDamage(dmg, ignoreArmor);
    spawnParticleBurst(e.x,e.y,'#ffcf6b',3);
    if (e.dead) killEnemy(e);
  }
  function killEnemy(e){
    runStats.kills++; save.stats.totalKills++;
    score += Math.round(e.scoreValue*scoreMult);
    combo++; comboTimer = 2.2;
    scoreMult = 1+Math.min(4, Math.floor(combo/10)*0.5);
    const goldDrop = Math.round(e.goldValue * player.stats.bountyMult * (runStats.goldBoost?2:1));
    SaveSystem.earn('gold', goldDrop);
    runStats.goldCollected += goldDrop;
    updateMissionProgress('goldCollected', goldDrop);
    updateMissionProgress('kills',1);
    Audio_.SFX.enemyExplode();
    spawnParticleBurst(e.x,e.y, e.def.c2, 10);
    if (e.def.splitsInto && !e.hasSplit){
      for (let i=0;i<e.def.splitsInto;i++){
        const child = new Enemy(e.def, e.x+(i*20-10), e.y, e.diffMult*0.7);
        child.hp = Math.round(e.maxHp*e.def.splitHpFrac); child.maxHp=child.hp; child.hasSplit=true;
        enemies.push(child);
      }
    }
    if (e.def.guaranteedDrop || Math.random()<0.18){
      const kinds = ['gold','gold','diamond','energy','hp'];
      items.push(new Item(e.x,e.y, kinds[Math.floor(Math.random()*kinds.length)], 1));
    }
    enemies.splice(enemies.indexOf(e),1);
  }
  function damageBoss(dmg){
    if (!boss) return;
    const dealt = boss.takeDamage(dmg);
    spawnParticleBurst(boss.x+(Math.random()*60-30), boss.y+(Math.random()*40-20), '#ffcf6b', 4);
    if (boss.dead) killBoss();
  }
  function killBoss(){
    runStats.bossKills++; save.stats.totalBossKills++;
    score += boss.def.scoreReward;
    SaveSystem.earn('gold', boss.def.goldReward);
    SaveSystem.earn('diamond', boss.def.diamondReward);
    runStats.goldCollected += boss.def.goldReward;
    updateMissionProgress('bossKills',1); updateMissionProgress('bossKillsTotal',1,true);
    if (!save.stats.uniqueBossKills) save.stats.uniqueBossKills={};
    save.stats.uniqueBossKills[boss.def.id]=true;
    Audio_.SFX.bossDeath();
    spawnParticleBurst(boss.x,boss.y,'#ffcf4d',70);
    shakeScreen(14);
    checkAchievements();
  }

  function damagePlayer(dmg){
    if (player.invuln>0 || stealthT>0) return;
    if (shieldState && shieldState.hits>0){ shieldState.hits--; Audio_.SFX.shieldBlock(); spawnParticleBurst(player.x,player.y,'#4dd8ff',8); if(shieldState.hits<=0) shieldState=null; return; }
    let real = dmg*(1-player.armor);
    if (getShipDef(player.shipId).special==='eternal_guard') real *= 0.9;
    player.hp -= real;
    player.invuln = 0.5;
    Audio_.SFX.playerHurt();
    spawnParticleBurst(player.x,player.y,'#ff5a5a',8);
    if (counterState && counterState.t>0){
      if (boss) damageBoss(real*counterState.reflectPercent);
      for (const e of enemies) if (Math.hypot(e.x-player.x,e.y-player.y)<120) damageEnemy(e, real*counterState.reflectPercent);
    }
    if (getShipDef(player.shipId).special==='thorn_armor'){
      for (const e of enemies) if (Math.hypot(e.x-player.x,e.y-player.y)<80) damageEnemy(e, dmg*0.05);
    }
    combo = 0; scoreMult = 1;
    if (player.hp<=0) onPlayerDeath();
  }

  function onPlayerDeath(){
    if (!phoenixUsed && getShipDef(player.shipId).special==='phoenix_rebirth'){
      phoenixUsed = true; player.hp = player.hpMax*0.3; player.invuln=2;
      toast('Phượng Hoàng hồi sinh!'); spawnParticleBurst(player.x,player.y,'#ff6b2a',40);
      return;
    }
    if (runStats.reviveCharge){
      runStats.reviveCharge=false; player.hp=player.hpMax*0.5; player.invuln=2;
      toast('Hồi sinh ngay lập tức!');
      return;
    }
    lives--;
    Audio_.SFX.playerDeath();
    if (lives>0){ player.hp=player.hpMax; player.invuln=2; toast(`Mất 1 mạng! Còn ${lives} mạng`); }
    else endRun(false);
  }

  // ---------------- PARTICLES / FX ----------------
  function spawnParticleBurst(x,y,color,count){
    if (!effectsOn) return;
    const cap = graphicsQuality==='low' ? lowPerfParticleCap : highPerfParticleCap;
    const n = graphicsQuality==='low' ? Math.ceil(count*0.4) : count;
    for (let i=0;i<n;i++){
      if (particles.length>cap) break;
      const a=Math.random()*Math.PI*2, sp=40+Math.random()*120;
      particles.push(new Particle(x,y,Math.cos(a)*sp,Math.sin(a)*sp,color,0.4+Math.random()*0.4,2+Math.random()*2));
    }
  }
  let shakeT=0, shakeMag=0;
  function shakeScreen(mag){ shakeT=0.3; shakeMag=mag; }

  function toast(msg){
    const host = document.getElementById('toastHost');
    const t = document.createElement('div'); t.className='toast'; t.textContent=msg;
    host.appendChild(t); setTimeout(()=>t.remove(), 2500);
  }
  function showWaveBanner(text){
    const el = document.getElementById('waveBanner');
    el.textContent = text; el.classList.add('show');
    setTimeout(()=>el.classList.remove('show'), 1600);
  }

  // ---------------- MAIN LOOP ----------------
  function loop(now){
    if (!running) return;
    let dt = (now-lastTime)/1000; lastTime = now;
    // clamp dt to a sane positive range: the first rAF timestamp can occasionally land slightly
    // *before* the performance.now() we captured as lastTime, producing a negative dt that poisons
    // all downstream physics (division by zero -> NaN positions that never recover).
    dt = Math.max(0, Math.min(dt, 0.05));
    if (!paused){
      update(dt);
    }
    render();
    rafId = requestAnimationFrame(loop);
  }

  function update(dt){
    gameTime += dt;
    if (modeId==='timeattack' && gameTime>timeAttackLimit){ endRun(waveNum>1); return; }

    updateInputMovement(dt);
    updatePlayerTimers(dt);
    updateSpawning(dt);
    updateEnemies(dt);
    if (boss) boss.update(dt, worldInterface);
    updateBullets(dt);
    updateItems(dt);
    updateParticles(dt);
    updateDronesWingmen(dt);
    updateCombo(dt);
    updateSkillCooldowns(dt);
    checkCollisions();
    checkWaveClear();
    updateHUD();
    if (shakeT>0) shakeT-=dt;
  }

  function updateInputMovement(dt){
    let tx = player.x, ty = player.y;
    if (input.dragging && input.targetX!==undefined){
      const rect = canvas.getBoundingClientRect();
      tx = input.targetX - rect.left; ty = input.targetY - rect.top;
    }
    const mv = (haste? player.speed*haste.moveMult : player.speed);
    if (input.keys['arrowleft']||input.keys['a']) tx = player.x - mv*dt*20;
    if (input.keys['arrowright']||input.keys['d']) tx = player.x + mv*dt*20;
    if (input.keys['arrowup']||input.keys['w']) ty = player.y - mv*dt*20;
    if (input.keys['arrowdown']||input.keys['s']) ty = player.y + mv*dt*20;
    const dx = tx-player.x, dy = ty-player.y;
    const dist = Math.hypot(dx,dy);
    const maxStep = Math.max(0, mv*dt);
    // guard dist>0 so we never divide 0/0 into NaN when there's no target movement at all.
    if (dist>maxStep && dist>0){ player.x += dx/dist*maxStep; player.y += dy/dist*maxStep; }
    else { player.x = tx; player.y = ty; }
    player.x = Math.max(player.r, Math.min(W-player.r, player.x));
    player.y = Math.max(player.r+40, Math.min(H-player.r-10, player.y));

    if (getShipDef(player.shipId).special==='momentum'){
      momentumT = dist>1 ? Math.min(20, momentumT+dt) : Math.max(0, momentumT-dt*2);
    }
  }

  function updatePlayerTimers(dt){
    if (player.invuln>0) player.invuln -= dt;
    if (haste){ haste.t -= dt; if (haste.t<=0) haste=null; }
    if (shieldState){ shieldState.t -= dt; if (shieldState.t<=0) shieldState=null; }
    if (counterState){ counterState.t -= dt; if (counterState.t<=0) counterState=null; }
    if (stealthT>0) stealthT -= dt;
    if (getShipDef(player.shipId).special==='stealth_pulse'){
      if (!player._stealthCd) player._stealthCd=12;
      player._stealthCd -= dt;
      if (player._stealthCd<=0){ stealthT=1.5; player._stealthCd=12; }
    }
    if (getShipDef(player.shipId).special==='rapid_regen'){
      player._regenT = (player._regenT||0)+dt;
      if (player._regenT>3){ player._regenT=0; player.hp=Math.min(player.hpMax, player.hp+player.hpMax*0.01); }
    }
    if (getShipDef(player.shipId).special==='dragon_breath'){
      player._breathT = (player._breathT||0)+dt;
      if (player._breathT>8){ player._breathT=0; for (const e of enemies.slice()) if (Math.abs(e.x-player.x)<110) damageEnemy(e, 40); if (boss && Math.abs(boss.x-player.x)<110) damageBoss(40); spawnParticleBurst(player.x,player.y-40,'#ff6b2a',16); }
    }
    if (getShipDef(player.shipId).special==='storm_call'){
      player._stormT = (player._stormT||0)+dt;
      if (player._stormT>1){ player._stormT=0; if (Math.random()<0.1 && enemies.length){ const t=enemies[Math.floor(Math.random()*enemies.length)]; damageEnemy(t,60); spawnParticleBurst(t.x,t.y,'#8ad6ff',12); } }
    }
    if (energy < energyMax){
      const regenRate = getShipDef(player.shipId).special==='energy_surge' ? 12.5 : 10;
      energy = Math.min(energyMax, energy + regenRate*dt);
    }
    // auto fire
    let fireRate = player.fireRate * (haste?haste.fireMult:1);
    if (getShipDef(player.shipId).special==='momentum') fireRate *= 1+Math.min(0.2, momentumT*0.01);
    player.fireTimer -= dt;
    if (input.firing && player.fireTimer<=0){
      player.fireTimer = 1/fireRate;
      fireBullet();
    }
  }

  function fireBullet(){
    let dmg = player.dmg;
    const special = getShipDef(player.shipId).special;
    let crit=false;
    if (special==='crit_chance' && Math.random()<0.08){ dmg*=2; crit=true; }
    if (special==='heavy_impact'){
      // bonus handled at hit-time (full-hp target) - approximate with flag
      dmg *= 1;
    }
    const b = new Bullet(player.x, player.y-player.r, 0, -620, dmg, crit?'#ffffff':player.bulletColor, 5, {friendly:true});
    b.isCrit = crit; b.special = special;
    bullets.push(b);
    Audio_.SFX.shoot();
    if (special==='chain_spark') b.chainChance = 0.1;
    if (special==='plasma_burn') b.burn = true;
  }

  function updateDronesWingmen(dt){
    if (activeDrone){
      activeDrone.t -= dt; activeDrone.fireTimer -= dt;
      if (activeDrone.fireTimer<=0 && (enemies.length||boss)){
        activeDrone.fireTimer = 1/activeDrone.fireRate;
        bullets.push(new Bullet(player.x-30, player.y, 0,-500, activeDrone.damage, '#52ff9d',4,{friendly:true}));
      }
      if (activeDrone.t<=0) activeDrone=null;
    }
    for (const w of wingmen.slice()){
      w.t -= dt; w.fireTimer -= dt;
      if (w.fireTimer<=0){ w.fireTimer=0.4; bullets.push(new Bullet(player.x+w.side*36, player.y, 0,-560, w.damage, '#ffd24d',4,{friendly:true})); }
      if (w.t<=0) wingmen.splice(wingmen.indexOf(w),1);
    }
    // equipped shop drone passive
    const droneId = save.drones.equipped;
    if (droneId==='drone_gun'){
      player._shopDroneTimer = (player._shopDroneTimer||0)-dt;
      if (player._shopDroneTimer<=0 && (enemies.length||boss)){ player._shopDroneTimer=1/3; bullets.push(new Bullet(player.x+30,player.y,0,-480,8,'#52ff9d',4,{friendly:true})); }
    }
    if (droneId==='drone_repair'){ player.hp = Math.min(player.hpMax, player.hp + player.hpMax*0.005*dt); }
  }

  function updateSpawning(dt){
    if (!waveActive || waveConfig.isBossWave) return;
    spawnTimer -= dt;
    while (spawnQueue.length && spawnQueue[0].delay<=0){
      spawnEnemyFromGroup(spawnQueue.shift());
    }
    for (const g of spawnQueue) g.delay -= dt;
  }

  function updateEnemies(dt){
    const t = gameTime;
    for (const e of enemies.slice()){
      e.update(dt, t, worldInterface);
      if (e.y > H+60){ enemies.splice(enemies.indexOf(e),1); continue; }
      if (e.def.isSuicide && Math.hypot(e.x-player.x,e.y-player.y)<e.size+player.r){
        damagePlayer(e.damage); spawnParticleBurst(e.x,e.y,'#ff6b6b',14); Audio_.SFX.enemyExplode();
        enemies.splice(enemies.indexOf(e),1);
      }
    }
  }

  function updateBullets(dt){
    for (const b of bullets.slice()){
      b.update(dt, worldInterface);
      if (b.y < -40 || b.y>H+40 || b.x<-40 || b.x>W+40) bullets.splice(bullets.indexOf(b),1);
    }
    for (const b of enemyBullets.slice()){
      b.update(dt, worldInterface);
      if (b.y>H+40 || b.y<-40 || b.x<-40 || b.x>W+40) enemyBullets.splice(enemyBullets.indexOf(b),1);
    }
  }

  function updateItems(dt){
    for (const it of items.slice()){
      it.update(dt);
      if (it.y>H+30) items.splice(items.indexOf(it),1);
    }
  }
  function updateParticles(dt){ for (const p of particles.slice()) if (!p.update(dt)) particles.splice(particles.indexOf(p),1); }

  function updateCombo(dt){
    if (comboTimer>0){ comboTimer-=dt; if (comboTimer<=0){ combo=0; scoreMult=1; } }
  }
  function updateSkillCooldowns(dt){
    for (const s of skillState) if (s.cooldownLeft>0) s.cooldownLeft = Math.max(0, s.cooldownLeft-dt);
  }

  function checkCollisions(){
    // player bullets vs enemies
    for (const b of bullets.slice()){
      if (b.hitSomething && !b.pierce) continue;
      for (const e of enemies.slice()){
        if (circleHit(b.x,b.y,b.r,e.x,e.y,e.size)){
          let dmg = b.dmg;
          if (b.special==='heavy_impact' && e.hp===e.maxHp) dmg*=1.15;
          damageEnemy(e, dmg, b.ignoreArmor);
          if (b.burn){ e._burnT = 2; e._burnDmg = dmg*0.1; }
          if (b.chainChance && Math.random()<b.chainChance){
            const near = enemies.find(o=>o!==e && Math.hypot(o.x-e.x,o.y-e.y)<120);
            if (near) damageEnemy(near, dmg*0.6);
          }
          if (!b.pierce){ bullets.splice(bullets.indexOf(b),1); break; }
        }
      }
      if (boss && !boss.dead && boss.introT<=0 && circleHit(b.x,b.y,b.r,boss.x,boss.y,boss.size)){
        damageBoss(b.dmg);
        if (!b.pierce) bullets.splice(bullets.indexOf(b),1);
      }
    }
    // burning dot
    for (const e of enemies.slice()){
      if (e._burnT>0){ e._burnT-=1/60; if (Math.random()<0.5) damageEnemy(e, e._burnDmg*0.1); }
    }
    // enemy bullets vs player
    for (const b of enemyBullets.slice()){
      if (circleHit(b.x,b.y,b.r,player.x,player.y,player.r)){
        damagePlayer(b.dmg);
        enemyBullets.splice(enemyBullets.indexOf(b),1);
      }
    }
    // enemies colliding with player (non-suicide contact damage)
    for (const e of enemies.slice()){
      if (!e.def.isSuicide && circleHit(e.x,e.y,e.size,player.x,player.y,player.r)){
        damagePlayer(e.damage*0.5);
      }
    }
    if (boss && boss.introT<=0 && circleHit(boss.x,boss.y,boss.size,player.x,player.y,player.r)) damagePlayer(10);
    // items vs player
    for (const it of items.slice()){
      if (circleHit(it.x,it.y,10,player.x,player.y,player.r+8)){
        collectItem(it); items.splice(items.indexOf(it),1);
      }
    }
  }

  function collectItem(it){
    Audio_.SFX.pickup();
    if (it.kind==='gold'){ const g=Math.round(15*player.stats.bountyMult); SaveSystem.earn('gold',g); runStats.goldCollected+=g; updateMissionProgress('goldCollected',g); }
    else if (it.kind==='diamond'){ SaveSystem.earn('diamond',1); }
    else if (it.kind==='energy'){ energy = Math.min(energyMax, energy+25*player.stats.itemMult); }
    else if (it.kind==='hp'){ player.hp = Math.min(player.hpMax, player.hp + player.hpMax*0.15*player.stats.itemMult); }
  }

  // ---------------- RENDER ----------------
  function render(){
    ctx.save();
    ctx.clearRect(0,0,W,H);
    // deep space gradient
    const grad = ctx.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,'#05061a'); grad.addColorStop(1,'#0a0e2a');
    ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);

    if (shakeT>0){ ctx.translate((Math.random()*2-1)*shakeMag, (Math.random()*2-1)*shakeMag); }

    drawStars();

    for (const it of items) it.draw(ctx);
    for (const e of enemies) e.draw(ctx);
    if (boss) boss.draw(ctx);
    for (const b of enemyBullets) b.draw(ctx);
    for (const b of bullets) b.draw(ctx);
    for (const p of particles) p.draw(ctx);

    drawPlayer();

    ctx.restore();
  }

  function drawStars(){
    ctx.fillStyle = '#ffffff';
    for (const s of bgStars){
      s.y += s.sp*(1/60);
      if (s.y>H) { s.y=-5; s.x=Math.random()*W; }
      ctx.globalAlpha = 0.5+Math.random()*0.3;
      ctx.fillStyle = s.hue;
      ctx.fillRect(s.x%W, s.y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer(){
    if (!player) return;
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.invuln>0 && Math.floor(player.invuln*20)%2===0) ctx.globalAlpha=0.4;
    if (stealthT>0) ctx.globalAlpha=0.25;
    // engine glow
    ctx.beginPath(); ctx.ellipse(0, player.r*0.8, 8,16,0,0,Math.PI*2); ctx.fillStyle=player.stats.def.palette.engine; ctx.globalAlpha*=0.8; ctx.shadowBlur=14; ctx.shadowColor=player.stats.def.palette.engine; ctx.fill(); ctx.globalAlpha=1; ctx.shadowBlur=0;
    // hull
    ctx.beginPath();
    ctx.moveTo(0,-player.r); ctx.lineTo(player.r*0.85,player.r*0.7); ctx.lineTo(0,player.r*0.3); ctx.lineTo(-player.r*0.85,player.r*0.7); ctx.closePath();
    ctx.fillStyle = player.paletteHull; ctx.fill();
    ctx.strokeStyle = player.paletteAccent; ctx.lineWidth=2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0,-player.r*0.1,player.r*0.22,0,Math.PI*2); ctx.fillStyle=player.paletteAccent; ctx.fill();
    if (shieldState){ ctx.beginPath(); ctx.arc(0,0,player.r+10,0,Math.PI*2); ctx.strokeStyle='#4dd8ffaa'; ctx.lineWidth=3; ctx.stroke(); }
    ctx.restore();
  }

  // ---------------- HUD ----------------
  function updateHUD(){
    document.getElementById('hudHpFill').style.width = Math.max(0,(player.hp/player.hpMax*100))+'%';
    document.getElementById('hudHpText').textContent = `${Math.max(0,Math.round(player.hp))}/${player.hpMax}`;
    document.getElementById('hudLives').textContent = '❤'.repeat(Math.max(0,lives));
    document.getElementById('hudScore').textContent = score;
    document.getElementById('hudCombo').textContent = combo>2 ? `COMBO x${combo} (${scoreMult.toFixed(1)}x)` : '';
    if (boss){
      document.getElementById('bossHpFill').style.width = Math.max(0,(boss.hp/boss.maxHp*100))+'%';
      document.getElementById('bossPhaseLabel').textContent = `Giai đoạn ${boss.phaseIdx+1}/${boss.def.phases.length}`;
    }
    for (let i=0;i<skillState.length;i++){
      const s = skillState[i];
      const btn = document.querySelectorAll('.skill-btn')[i];
      if (!btn) continue;
      const pct = s.cooldownLeft/s.maxCooldown*100;
      btn.querySelector('.cd-overlay').style.setProperty('--cd', pct+'%');
      btn.querySelector('.cd-text').textContent = s.cooldownLeft>0.05?Math.ceil(s.cooldownLeft):'';
      btn.classList.toggle('ready', s.cooldownLeft<=0 && energy>=s.energyCost);
    }
  }

  // ---------------- MISSIONS / ACHIEVEMENTS HOOK ----------------
  function updateMissionProgress(metric, amount, isLongTermOnly){
    if (!isLongTermOnly){
      for (const key in save.missions.daily){
        const m = save.missions.daily[key];
        if (m.metric===metric && !m.claimed){ m.progress = Math.min(m.target, m.progress+amount); }
      }
    }
    for (const key in save.missions.long){
      const m = save.missions.long[key];
      if (m.metric===metric && !m.claimed){ m.progress = Math.min(m.target, metric.includes('Total')?m.progress+amount:Math.max(m.progress, amount)); }
    }
    SaveSystem.markDirty();
  }
  function checkAchievements(){
    for (const a of ACHIEVEMENT_TYPES){
      if (save.achievements.unlocked[a.id]) continue;
      let val = 0;
      if (a.metric==='totalKills') val = save.stats.totalKills;
      else if (a.metric==='highestWave') val = Math.max(save.stats.highestWave, waveNum);
      else if (a.metric==='totalBossKills') val = save.stats.totalBossKills;
      else if (a.metric==='uniqueBossKills') val = save.stats.uniqueBossKills?Object.keys(save.stats.uniqueBossKills).length:0;
      else if (a.metric==='highScore') val = Math.max(save.stats.highScore, score);
      else if (a.metric==='shipsOwnedCount') val = save.ships.owned.length;
      if (val >= a.target){
        save.achievements.unlocked[a.id] = true;
        SaveSystem.earn('gold', a.rewardGold||0);
        if (a.rewardDiamond) SaveSystem.earn('diamond', a.rewardDiamond);
        if (a.unlocksSkin && !save.skins.owned.includes(a.unlocksSkin)) save.skins.owned.push(a.unlocksSkin);
        if (a.unlocksShip && !save.ships.owned.includes(a.unlocksShip)) save.ships.owned.push(a.unlocksShip);
        toast(`🏆 Thành tựu: ${a.name}!`);
        Audio_.SFX.reward();
      }
    }
  }

  // ---------------- PAUSE / END ----------------
  function setPaused(v, auto){
    paused = v;
    document.getElementById('pauseOverlay').classList.toggle('show', v);
    if (v) Audio_.stopMusic(); else Audio_.startMusic(boss?'boss':'battle');
  }
  function hideOverlay(id){ document.getElementById(id).classList.remove('show'); }

  function endRun(win){
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    Audio_.stopMusic();
    save.stats.totalMatches++;
    save.stats.highScore = Math.max(save.stats.highScore, score);
    save.stats.highestWave = Math.max(save.stats.highestWave, waveNum);
    if (modeId==='campaign') save.progress.campaignWave = Math.max(save.progress.campaignWave, waveNum);
    checkAchievements();
    SaveSystem.persist();
    const resEl = document.getElementById('resultOverlay');
    document.getElementById('resultTitle').textContent = win? 'CHIẾN THẮNG' : 'THẤT BẠI';
    document.getElementById('resultStats').innerHTML = `
      <div>Điểm số: <b>${score}</b></div>
      <div>Wave đạt được: <b>${waveNum}</b></div>
      <div>Kẻ địch tiêu diệt: <b>${runStats.kills}</b></div>
      <div>Boss tiêu diệt: <b>${runStats.bossKills}</b></div>
      <div>Vàng thu được: <b>${runStats.goldCollected}</b></div>`;
    resEl.classList.add('show');
    for (const cb of onGameEndListeners) cb(win, {score, waveNum, ...runStats});
  }

  function restartSameRun(lastOpts){ startRun(lastOpts); }

  worldInterface = {
    get player(){ return player; },
    get enemies(){ return enemies; },
    get playerBullets(){ return bullets; },
    get playAreaW(){ return W; },
    get playAreaH(){ return H; },
    spawnEnemyBullet,
    onBossPhaseChange,
    bossSummonAdds, bossMeteor, bossLightning,
  };

  return {
    setup, startRun, restartSameRun,
    setPaused, togglePause(){ setPaused(!paused); },
    get isPaused(){ return paused; },
    get isRunning(){ return running; },
    get isFiring(){ return input.firing; },
    setFiring(v){ input.firing = v; },
    toggleFiring(){ input.firing = !input.firing; return input.firing; },
    setOnGameEnd(cb){ onGameEndListeners.push(cb); },
    setEffectsOn(v){ effectsOn = v; },
    setGraphicsQuality(v){ graphicsQuality = v; },
    computeShipStats,
    toast,
    get currentScore(){ return score; },
    get currentWave(){ return waveNum; },
    get currentEnergy(){ return energy; },
    get currentEnergyMax(){ return energyMax; },
  };
})();
