// ============ UI LAYER: screens, lists, modals, HUD outside gameplay ============

const UI = (() => {
  let save;
  let currentScreen = 'menu';
  let hangarSelectedShip = null;
  let lastRunOpts = null;
  let bgCanvasCtx, bgW=0, bgH=0, bgStars2=[];

  function init(saveData){
    save = saveData;
    initBgCanvas();
    bindNav();
    bindMenuButtons();
    bindShopTabs();
    bindMissionTabs();
    bindInfoTabs();
    refreshTopBar();
    renderModes();
    renderHangar();
    renderUpgrade();
    renderShop('ships');
    renderSkins();
    renderMissions('daily');
    renderAchievements();
    renderInfo('stats');
    renderSettings();
    renderShipPreviewMini();
    rollDailyMissionsIfNeeded();
  }

  // ---------------- NAV ----------------
  function showScreen(id){
    document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
    document.getElementById('screen-'+id).classList.add('active');
    currentScreen = id;
    Audio_.SFX.uiTransition();
  }
  function bindNav(){
    document.querySelectorAll('[data-screen]').forEach(btn=>{
      btn.addEventListener('click', ()=>{ flash(btn); showScreen(btn.dataset.screen); refreshScreenData(btn.dataset.screen); });
    });
    document.querySelectorAll('[data-back]').forEach(btn=>{
      btn.addEventListener('click', ()=>{ flash(btn); showScreen(btn.dataset.back); });
    });
  }
  function refreshScreenData(id){
    if (id==='hangar') renderHangar();
    if (id==='upgrade') renderUpgrade();
    if (id==='shop') renderShop(document.querySelector('#shopTabs .tab.active').dataset.tab);
    if (id==='skins') renderSkins();
    if (id==='missions') renderMissions(document.querySelector('#missionTabs .tab.active').dataset.tab);
    if (id==='achievements') renderAchievements();
    if (id==='info') renderInfo(document.querySelector('#infoTabs .tab.active').dataset.tab);
    if (id==='settings') renderSettings();
    if (id==='modes') renderModes();
  }
  function flash(el){ el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),250); Audio_.SFX.uiClick(); }

  function bindMenuButtons(){
    document.getElementById('btnStart').addEventListener('click', ()=>{
      flash(document.getElementById('btnStart'));
      openModeSetup('campaign');
    });
    document.getElementById('btnSettings').addEventListener('click', ()=>{ showScreen('settings'); renderSettings(); });
  }

  // ---------------- TOP BAR ----------------
  function refreshTopBar(){
    document.getElementById('hudGold').textContent = fmt(save.currency.gold);
    document.getElementById('hudDiamond').textContent = fmt(save.currency.diamond);
    document.getElementById('hudEnergy').textContent = fmt(save.currency.energy);
    document.getElementById('hudLevel').textContent = save.player.level;
    const ship = getShipDef(save.ships.equipped);
    document.getElementById('hudShipName').textContent = ship.name;
  }
  function fmt(n){ return n>=1000000? (n/1000000).toFixed(1)+'M' : n>=1000? (n/1000).toFixed(1)+'K' : Math.round(n); }

  // ---------------- MINI SHIP PREVIEW (menu + hangar canvases) ----------------
  function drawShipToCanvas(canvasEl, shipDef, skinId, size){
    const c = canvasEl.getContext('2d');
    const w = canvasEl.width, h = canvasEl.height;
    c.clearRect(0,0,w,h);
    const skin = getSkinDef(skinId);
    const hull = (skin&&skin.hull)||shipDef.palette.hull;
    const accent = (skin&&skin.accent)||shipDef.palette.accent;
    const engine = (skin&&skin.trail)||shipDef.palette.engine;
    c.save(); c.translate(w/2,h/2);
    const r = size||50;
    c.beginPath(); c.ellipse(0,r*0.75,r*0.3,r*0.55,0,0,Math.PI*2); c.fillStyle=engine; c.shadowColor=engine; c.shadowBlur=18; c.fill(); c.shadowBlur=0;
    c.beginPath(); c.moveTo(0,-r); c.lineTo(r*0.85,r*0.65); c.lineTo(0,r*0.25); ctxLineTo(c,-r*0.85,r*0.65); c.closePath();
    c.fillStyle=hull; c.fill(); c.strokeStyle=accent; c.lineWidth=3; c.stroke();
    c.beginPath(); c.arc(0,-r*0.1,r*0.22,0,Math.PI*2); c.fillStyle=accent; c.fill();
    c.restore();
  }
  function ctxLineTo(c,x,y){ c.lineTo(x,y); }

  function renderShipPreviewMini(){
    const shipDef = getShipDef(save.ships.equipped);
    drawShipToCanvas(document.getElementById('shipPreviewCanvas'), shipDef, getEquippedSkinFor(save.ships.equipped), 46);
  }
  function getEquippedSkinFor(shipId){ return (save.skins.equippedByShip && save.skins.equippedByShip[shipId]) || 'skin_default_01'; }

  // ---------------- BACKGROUND ANIMATED CANVAS (menu) ----------------
  function initBgCanvas(){
    const canvas = document.getElementById('bgCanvas');
    function resize(){ bgW=canvas.clientWidth; bgH=canvas.clientHeight; canvas.width=bgW; canvas.height=bgH; }
    resize(); window.addEventListener('resize', resize);
    bgCanvasCtx = canvas.getContext('2d');
    bgStars2 = [];
    for (let i=0;i<110;i++) bgStars2.push({x:Math.random()*2000,y:Math.random()*2000,s:Math.random()*2+0.4,sp:Math.random()*25+8});
    function anim(){
      bgCanvasCtx.fillStyle='rgba(5,6,15,1)'; bgCanvasCtx.fillRect(0,0,bgW,bgH);
      const grad = bgCanvasCtx.createRadialGradient(bgW/2,bgH*0.25,10,bgW/2,bgH*0.25,bgH*0.8);
      grad.addColorStop(0,'#1a2050'); grad.addColorStop(1,'#05060f');
      bgCanvasCtx.fillStyle=grad; bgCanvasCtx.fillRect(0,0,bgW,bgH);
      bgCanvasCtx.fillStyle='#fff';
      for (const s of bgStars2){ s.y+=s.sp/60; if (s.y>bgH){s.y=-5;s.x=Math.random()*bgW;} bgCanvasCtx.globalAlpha=0.4+Math.random()*0.4; bgCanvasCtx.fillRect(s.x%bgW,s.y,s.s,s.s); }
      bgCanvasCtx.globalAlpha=1;
      requestAnimationFrame(anim);
    }
    anim();
  }

  // ---------------- MODES ----------------
  function renderModes(){
    const list = document.getElementById('modesList'); list.innerHTML='';
    GAME_MODES.forEach(m=>{
      const unlocked = save.progress.unlockedModes.includes(m.id) || save.stats.highestWave>=10;
      const card = el('div','card');
      card.innerHTML = `<div class="card-row"><div style="font-size:26px">${m.icon}</div><div style="flex:1"><div class="card-title">${m.name}</div><div class="card-sub">${m.desc}</div></div></div>`;
      const btn = el('button','btn btn-primary btn-small'); btn.style.marginTop='8px'; btn.style.width='100%';
      btn.textContent = unlocked ? 'CHỌN' : 'MỞ KHÓA Ở WAVE 10';
      btn.disabled = !unlocked;
      if (!unlocked) btn.style.opacity=0.5;
      btn.addEventListener('click', ()=>{ flash(btn); openModeSetup(m.id); });
      card.appendChild(btn);
      list.appendChild(card);
    });
  }

  function openModeSetup(modeId){
    const def = getModeDef(modeId);
    document.getElementById('modeSetupTitle').textContent = def.name.toUpperCase();
    document.getElementById('modeSetupDesc').textContent = def.desc;
    const list = document.getElementById('modeSetupShipList'); list.innerHTML='';
    let selected = hangarSelectedShip || save.ships.equipped;
    save.ships.owned.forEach(id=>{
      const ship = getShipDef(id);
      const item = el('div','ship-list-item'+(id===selected?' selected':''));
      item.innerHTML = `<canvas width="48" height="48" class="ship-thumb"></canvas><div style="flex:1"><div class="card-title">${ship.name}</div><div class="card-sub badge badge-${ship.rarity}">${RARITY_INFO[ship.rarity].label}</div></div>`;
      item.addEventListener('click', ()=>{ selected=id; document.querySelectorAll('#modeSetupShipList .ship-list-item').forEach(x=>x.classList.remove('selected')); item.classList.add('selected'); drawShipToCanvas(item.querySelector('canvas'), ship, getEquippedSkinFor(id), 20); });
      list.appendChild(item);
      drawShipToCanvas(item.querySelector('canvas'), ship, getEquippedSkinFor(id), 20);
    });
    showScreen('modesetup');
    document.getElementById('btnLaunch').onclick = ()=>{
      save.ships.equipped = selected; SaveSystem.markDirty();
      launchRun(modeId, selected);
    };
  }

  let gameEndListenerBound = false;
  function launchRun(modeId, shipId){
    showScreen('game');
    Game.setFiring(true);
    const opts = { modeId, shipId };
    lastRunOpts = opts;
    if (!gameEndListenerBound){
      gameEndListenerBound = true;
      Game.setOnGameEnd(()=>{ refreshTopBar(); renderMissions(document.querySelector('#missionTabs .tab.active')?.dataset.tab||'daily'); renderAchievements(); });
    }
    Game.startRun(opts);
    bindGameplayUIOnce();
    showControlsHintOnce();
  }

  function showControlsHintOnce(){
    if (save.settings.hasSeenControlsHint) return;
    save.settings.hasSeenControlsHint = true;
    SaveSystem.markDirty(); SaveSystem.persist();
    const isTouch = matchMedia('(pointer: coarse)').matches;
    const lines = isTouch
      ? ['Kéo ngón tay để di chuyển tàu', 'Chạm nút kỹ năng bên phải để dùng chiêu', 'Chạm 🔫 góc dưới trái để bật/tắt tự bắn']
      : ['Di chuyển chuột hoặc dùng WASD/mũi tên để lái tàu', 'Nhấn phím 1-4 để dùng kỹ năng tương ứng', 'Nhấn Space để bật/tắt tự động bắn'];
    lines.forEach((t,i)=> setTimeout(()=> toast(t), i*1600));
  }

  let gameplayBound=false;
  function bindGameplayUIOnce(){
    if (gameplayBound) return; gameplayBound=true;
    document.getElementById('btnPause').addEventListener('click', ()=>{ Game.togglePause(); });
    document.getElementById('btnResume').addEventListener('click', ()=>{ Game.setPaused(false); });
    document.getElementById('btnRestartRun').addEventListener('click', ()=>{ Game.setPaused(false); Game.restartSameRun(lastRunOpts); });
    document.getElementById('btnQuitRun').addEventListener('click', ()=>{ Game.setPaused(false); showScreen('menu'); refreshTopBar(); SaveSystem.persist(); });
    document.getElementById('btnResultContinue').addEventListener('click', ()=>{ document.getElementById('resultOverlay').classList.remove('show'); Game.restartSameRun(lastRunOpts); });
    document.getElementById('btnResultMenu').addEventListener('click', ()=>{ document.getElementById('resultOverlay').classList.remove('show'); showScreen('menu'); refreshTopBar(); renderShipPreviewMini(); SaveSystem.persist(); });
    const fireBtn = document.getElementById('btnFireToggle');
    const syncFireBtn = ()=> fireBtn.classList.toggle('off', !Game.isFiring);
    fireBtn.addEventListener('click', ()=>{ Game.toggleFiring(); syncFireBtn(); Audio_.SFX.uiClick(); });
    syncFireBtn();
    // keep the visual state in sync with the Space-bar hotkey too (engine toggles input.firing internally).
    window.addEventListener('keydown', (e)=>{ if ((e.key===' '||e.key==='Spacebar') && Game.isRunning) setTimeout(syncFireBtn, 0); });
  }

  // ---------------- HANGAR ----------------
  function renderHangar(){
    hangarSelectedShip = hangarSelectedShip || save.ships.equipped;
    const list = document.getElementById('hangarList'); list.innerHTML='';
    SHIP_TYPES.forEach(ship=>{
      const owned = save.ships.owned.includes(ship.id);
      const item = el('div','ship-list-item'+(ship.id===hangarSelectedShip?' selected':'')+(owned?'':' locked'));
      item.innerHTML = `<canvas width="48" height="48" class="ship-thumb"></canvas>
        <div style="flex:1">
          <div class="card-title">${ship.name} ${ship.id===save.ships.equipped?'<span class="equipped-tag">ĐANG DÙNG</span>':''}</div>
          <div class="badge badge-${ship.rarity}">${RARITY_INFO[ship.rarity].label}</div>
        </div>`;
      item.addEventListener('click', ()=>{ hangarSelectedShip=ship.id; renderHangar(); });
      list.appendChild(item);
      drawShipToCanvas(item.querySelector('canvas'), ship, getEquippedSkinFor(ship.id), 20);
    });
    const ship = getShipDef(hangarSelectedShip);
    const owned = save.ships.owned.includes(ship.id);
    drawShipToCanvas(document.getElementById('hangarPreviewCanvas'), ship, getEquippedSkinFor(ship.id), 90);
    document.getElementById('hangarShipName').textContent = ship.name;
    document.getElementById('hangarShipRarity').innerHTML = `<span class="badge badge-${ship.rarity}">${RARITY_INFO[ship.rarity].label}</span>`;
    const stats = Game.computeShipStats(ship.id);
    document.getElementById('hangarStats').innerHTML = `
      <div>HP: <b>${stats.hpMax}</b></div><div>Sát thương: <b>${stats.dmg.toFixed(1)}</b></div>
      <div>Tốc độ bắn: <b>${stats.fireRate.toFixed(1)}/s</b></div><div>Tốc độ: <b>${Math.round(stats.speed)}</b></div>
      <div>Giáp: <b>${(stats.armor*100).toFixed(1)}%</b></div><div>Năng lượng: <b>${stats.energyMax}</b></div>`;
    const btn = document.getElementById('btnEquipBuyShip');
    if (owned){
      btn.textContent = ship.id===save.ships.equipped ? 'ĐÃ TRANG BỊ' : 'TRANG BỊ';
      btn.disabled = ship.id===save.ships.equipped;
      btn.onclick = ()=>{ save.ships.equipped = ship.id; SaveSystem.markDirty(); SaveSystem.persist(); renderHangar(); refreshTopBar(); renderShipPreviewMini(); Audio_.SFX.unlock(); };
    } else {
      const priceLabel = ship.priceDiamond ? `${ship.priceDiamond} 💎` : `${ship.priceGold} 🪙`;
      btn.textContent = `MUA (${priceLabel})`;
      btn.disabled = false;
      btn.onclick = ()=>{
        const curType = ship.priceDiamond ? 'diamond' : 'gold';
        const price = ship.priceDiamond || ship.priceGold;
        if (ship.unlockBy && ship.unlockBy.startsWith('ach_')){
          toast('Cần mở khóa bằng thành tựu tương ứng!'); return;
        }
        if (!SaveSystem.canAfford(curType, price)){ toast('Không đủ tiền!'); return; }
        SaveSystem.spend(curType, price);
        save.ships.owned.push(ship.id); SaveSystem.markDirty(); SaveSystem.persist();
        Audio_.SFX.unlock(); toast(`Đã mở khóa ${ship.name}!`);
        renderHangar(); refreshTopBar();
      };
    }
    document.getElementById('btnCompareShip').onclick = ()=> openCompareModal(ship.id);
    document.getElementById('btnSkillShip').onclick = ()=> openSpecialModal(ship);
  }

  function openCompareModal(shipId){
    const base = getShipDef(shipId);
    let html = `<h3>So sánh: ${base.name}</h3><div class="list-scroll" style="max-height:50vh;padding:0">`;
    SHIP_TYPES.forEach(o=>{
      if (o.id===shipId) return;
      const s1 = Game.computeShipStats(shipId), s2 = Game.computeShipStats(o.id);
      html += `<div class="card"><div class="card-title">${o.name} <span class="badge badge-${o.rarity}">${RARITY_INFO[o.rarity].label}</span></div>
        <div class="stat-grid">
          <div>HP: <b>${s1.hpMax} vs ${s2.hpMax}</b></div><div>DMG: <b>${s1.dmg.toFixed(0)} vs ${s2.dmg.toFixed(0)}</b></div>
          <div>Tốc độ bắn: <b>${s1.fireRate.toFixed(1)} vs ${s2.fireRate.toFixed(1)}</b></div><div>Tốc độ: <b>${Math.round(s1.speed)} vs ${Math.round(s2.speed)}</b></div>
        </div></div>`;
    });
    html += '</div><div class="modal-actions"><button class="btn btn-primary" id="closeModal">ĐÓNG</button></div>';
    showModal(html);
  }
  function openSpecialModal(ship){
    showModal(`<h3>${ship.name} - Khả Năng Đặc Biệt</h3><p style="font-size:13px;color:var(--text-dim)">${ship.specialDesc}</p>
      <div class="modal-actions"><button class="btn btn-primary" id="closeModal">ĐÓNG</button></div>`);
  }

  // ---------------- UPGRADE ----------------
  function renderUpgrade(){
    const shipId = hangarSelectedShip || save.ships.equipped;
    const list = document.getElementById('upgradeList'); list.innerHTML='';
    const header = el('div','card');
    header.innerHTML = `<div class="card-title">Tàu đang nâng cấp: ${getShipDef(shipId).name}</div><div class="card-sub">Chọn tàu khác trong Hangar để nâng cấp riêng cho từng tàu.</div>`;
    list.appendChild(header);
    UPGRADE_BRANCHES.forEach(branch=>{
      const lv = getShipUpgradeLevel(save, shipId, branch.id);
      const cost = upgradeCostAt(branch, lv);
      const card = el('div','card upgrade-branch');
      const pct = lv/branch.maxLevel*100;
      card.innerHTML = `
        <div class="upg-row">
          <div class="upg-icon">${branch.icon}</div>
          <div class="upg-info">
            <div class="card-title">${branch.name}</div>
            <div class="upg-lv">Cấp ${lv}/${branch.maxLevel} · ${branch.statLabel} +${(lv*branch.perLevel*100).toFixed(1)}%</div>
            <div class="progress-outer" style="margin-top:4px"><div class="progress-inner" style="width:${pct}%"></div></div>
          </div>
        </div>
        <div class="row-between" style="margin-top:8px">
          <div class="card-sub">${cost!==null ? `Lên cấp ${lv+1}: +${(branch.perLevel*100).toFixed(1)}%` : 'ĐÃ TỐI ĐA'}</div>
          <button class="btn btn-primary btn-small" ${cost===null?'disabled':''}>${cost!==null?cost+' 🪙':'MAX'}</button>
        </div>`;
      const btn = card.querySelector('button');
      if (cost!==null){
        btn.addEventListener('click', ()=>{
          if (!SaveSystem.canAfford('gold', cost)){ toast('Không đủ vàng!'); return; }
          SaveSystem.spend('gold', cost);
          if (!save.shipUpgrades[shipId]) save.shipUpgrades[shipId]={};
          save.shipUpgrades[shipId][branch.id] = lv+1;
          SaveSystem.markDirty(); SaveSystem.persist();
          Audio_.SFX.upgrade(); toast(`${branch.name} +1 cấp!`);
          updateMissionProgress2('maxBranchLevel', lv+1);
          renderUpgrade(); refreshTopBar();
        });
      }
      list.appendChild(card);
    });
  }
  function updateMissionProgress2(metric, val){
    for (const key in save.missions.long){ const m=save.missions.long[key]; if (m.metric===metric && !m.claimed) m.progress = Math.max(m.progress, val); }
  }

  // ---------------- SHOP ----------------
  function bindShopTabs(){
    document.querySelectorAll('#shopTabs .tab').forEach(tab=>{
      tab.addEventListener('click', ()=>{ document.querySelectorAll('#shopTabs .tab').forEach(t=>t.classList.remove('active')); tab.classList.add('active'); renderShop(tab.dataset.tab); flash(tab); });
    });
  }
  function renderShop(tab){
    const list = document.getElementById('shopList'); list.innerHTML='';
    const dataMap = { ships:SHIP_TYPES, paint:SHOP_PAINT, bullet:SHOP_BULLET_FX, engine:SHOP_ENGINE_FX, drone:SHOP_DRONES, booster:SHOP_BOOSTERS, bundle:SHOP_BUNDLES };
    const items = dataMap[tab]||[];
    items.forEach(item=>{
      const card = el('div','card');
      let owned=false, equipped=false;
      if (tab==='ships') owned = save.ships.owned.includes(item.id);
      if (tab==='paint') { owned = save.cosmetics.paint.includes(item.id); equipped = save.cosmetics.equippedPaint===item.id; }
      if (tab==='bullet') { owned = save.cosmetics.bullet.includes(item.id); equipped = save.cosmetics.equippedBullet===item.id; }
      if (tab==='engine') { owned = save.cosmetics.engine.includes(item.id); equipped = save.cosmetics.equippedEngine===item.id; }
      if (tab==='drone') { owned = save.drones.owned.includes(item.id); equipped = save.drones.equipped===item.id; }

      const priceParts=[];
      if (item.priceGold) priceParts.push(item.priceGold+' 🪙');
      if (item.priceDiamond) priceParts.push(item.priceDiamond+' 💎');
      const priceLabel = priceParts.join(' / ') || (item.isIAPPlaceholder?'Gói đặc biệt':'Miễn phí');

      card.innerHTML = `<div class="card-row"><div style="flex:1"><div class="card-title">${item.name}</div><div class="card-sub">${item.desc||item.contains||item.note||''}</div></div></div>`;
      const btn = el('button','btn btn-primary btn-small'); btn.style.marginTop='8px'; btn.style.width='100%';
      if (tab==='booster'){
        const count = (save.boosters.owned[item.id]||0);
        btn.textContent = `MUA (đang có ${count}) - ${priceLabel}`;
        btn.onclick = ()=>{ if (!purchaseCurrency(item)) return; save.boosters.owned[item.id]=(save.boosters.owned[item.id]||0)+1; SaveSystem.markDirty(); SaveSystem.persist(); toast('Đã mua vật phẩm!'); renderShop('booster'); };
      } else if (tab==='bundle'){
        btn.textContent = 'XEM CHI TIẾT';
        btn.onclick = ()=> showModal(`<h3>${item.name}</h3><p>${item.contains}</p><p style="color:var(--text-dim);font-size:12px">${item.note}</p><div class="modal-actions"><button class="btn btn-primary" id="closeModal">ĐÓNG</button></div>`);
      } else if (owned){
        btn.textContent = equipped ? 'ĐÃ TRANG BỊ' : (tab==='ships'?'ĐÃ SỞ HỮU':'TRANG BỊ');
        btn.disabled = equipped || tab==='ships';
        btn.onclick = ()=>{ equipCosmetic(tab, item.id); renderShop(tab); };
      } else {
        btn.textContent = `MUA (${priceLabel})`;
        btn.onclick = ()=>{
          if (!purchaseCurrency(item)) return;
          if (tab==='ships') save.ships.owned.push(item.id);
          else if (tab==='paint') save.cosmetics.paint.push(item.id);
          else if (tab==='bullet') save.cosmetics.bullet.push(item.id);
          else if (tab==='engine') save.cosmetics.engine.push(item.id);
          else if (tab==='drone') save.drones.owned.push(item.id);
          SaveSystem.markDirty(); SaveSystem.persist();
          Audio_.SFX.unlock(); toast(`Đã mua ${item.name}!`);
          renderShop(tab); refreshTopBar();
        };
      }
      card.appendChild(btn);
      list.appendChild(card);
    });
  }
  function purchaseCurrency(item){
    if (item.priceDiamond){ if (!SaveSystem.canAfford('diamond',item.priceDiamond)){ toast('Không đủ kim cương!'); return false;} SaveSystem.spend('diamond',item.priceDiamond); return true; }
    if (item.priceGold){ if (!SaveSystem.canAfford('gold',item.priceGold)){ toast('Không đủ vàng!'); return false;} SaveSystem.spend('gold',item.priceGold); return true; }
    return true;
  }
  function equipCosmetic(tab, id){
    if (tab==='paint') save.cosmetics.equippedPaint=id;
    if (tab==='bullet') save.cosmetics.equippedBullet=id;
    if (tab==='engine') save.cosmetics.equippedEngine=id;
    if (tab==='drone') save.drones.equipped=id;
    SaveSystem.markDirty(); SaveSystem.persist(); Audio_.SFX.uiClick();
  }

  // ---------------- SKINS ----------------
  function renderSkins(){
    const shipId = hangarSelectedShip || save.ships.equipped;
    const list = document.getElementById('skinsList'); list.innerHTML='';
    const note = el('div','card'); note.innerHTML = `<div class="card-sub">Đang chỉnh skin cho: <b>${getShipDef(shipId).name}</b> (đổi tàu trong Hangar để chỉnh skin tàu khác)</div>`;
    list.appendChild(note);
    SKIN_TYPES.forEach(skin=>{
      const owned = save.skins.owned.includes(skin.id);
      const equipped = getEquippedSkinFor(shipId)===skin.id;
      const card = el('div','card');
      card.innerHTML = `<div class="card-row"><canvas width="50" height="50" class="ship-thumb"></canvas>
        <div style="flex:1"><div class="card-title">${skin.name} ${equipped?'<span class="equipped-tag">ĐANG DÙNG</span>':''}</div>
        <div class="card-sub">${skin.unlockBy==='diamond'?'Mở khóa bằng kim cương':skin.unlockBy.startsWith('ach_')?'Mở khóa bằng thành tựu':'Mở khóa bằng vàng'}</div></div></div>`;
      drawShipToCanvas(card.querySelector('canvas'), getShipDef(shipId), skin.id, 22);
      const btn = el('button','btn btn-primary btn-small'); btn.style.marginTop='8px'; btn.style.width='100%';
      if (owned){ btn.textContent = equipped?'ĐÃ TRANG BỊ':'TRANG BỊ'; btn.disabled=equipped;
        btn.onclick=()=>{ if(!save.skins.equippedByShip) save.skins.equippedByShip={}; save.skins.equippedByShip[shipId]=skin.id; SaveSystem.markDirty(); SaveSystem.persist(); Audio_.SFX.uiClick(); renderSkins(); renderShipPreviewMini(); };
      } else {
        if (skin.unlockBy==='ach_wave100' || skin.unlockBy==='ach_boss10'){ btn.textContent='CẦN THÀNH TỰU'; btn.disabled=true; btn.style.opacity=0.5; }
        else {
          const price = skin.priceDiamond? `${skin.priceDiamond} 💎` : `${skin.priceGold} 🪙`;
          btn.textContent = `MUA (${price})`;
          btn.onclick = ()=>{ if(!purchaseCurrency(skin)) return; save.skins.owned.push(skin.id); SaveSystem.markDirty(); SaveSystem.persist(); Audio_.SFX.unlock(); renderSkins(); };
        }
      }
      card.appendChild(btn);
      list.appendChild(card);
    });
  }

  // ---------------- MISSIONS ----------------
  function bindMissionTabs(){
    document.querySelectorAll('#missionTabs .tab').forEach(tab=>{
      tab.addEventListener('click', ()=>{ document.querySelectorAll('#missionTabs .tab').forEach(t=>t.classList.remove('active')); tab.classList.add('active'); renderMissions(tab.dataset.tab); flash(tab); });
    });
  }
  function rollDailyMissionsIfNeeded(){
    const now = Date.now();
    if (now > (save.missions.dailyResetAt||0)){
      save.missions.daily = {};
      const shuffled = DAILY_MISSION_TEMPLATES.slice().sort(()=>Math.random()-0.5).slice(0,4);
      shuffled.forEach(t=> save.missions.daily[t.id] = { ...t, progress:0, claimed:false });
      save.missions.dailyResetAt = now + 24*3600*1000;
      SaveSystem.markDirty(); SaveSystem.persist();
    }
    if (Object.keys(save.missions.long).length===0){
      LONG_MISSION_TEMPLATES.forEach(t=> save.missions.long[t.id] = { ...t, progress:0, claimed:false });
      SaveSystem.markDirty(); SaveSystem.persist();
    }
  }
  function renderMissions(tab){
    const list = document.getElementById('missionsList'); list.innerHTML='';
    const src = tab==='daily'? save.missions.daily : save.missions.long;
    Object.values(src).forEach(m=>{
      const pct = Math.min(100, m.progress/m.target*100);
      const card = el('div','card');
      card.innerHTML = `<div class="card-title">${m.desc}</div>
        <div class="progress-outer" style="margin:6px 0"><div class="progress-inner" style="width:${pct}%"></div></div>
        <div class="row-between"><div class="card-sub">${Math.min(m.progress,m.target)}/${m.target}</div>
        <div class="price-tag">${m.rewardGold?m.rewardGold+' 🪙':''} ${m.rewardDiamond?m.rewardDiamond+' 💎':''}</div></div>`;
      const btn = el('button','btn btn-primary btn-small'); btn.style.marginTop='8px'; btn.style.width='100%';
      if (m.claimed){ btn.textContent='ĐÃ NHẬN'; btn.disabled=true; }
      else if (m.progress>=m.target){ btn.textContent='NHẬN THƯỞNG'; btn.onclick=()=>{ m.claimed=true; SaveSystem.earn('gold',m.rewardGold||0); if(m.rewardDiamond) SaveSystem.earn('diamond',m.rewardDiamond); SaveSystem.persist(); Audio_.SFX.reward(); toast('Đã nhận thưởng!'); renderMissions(tab); refreshTopBar(); }; }
      else { btn.textContent='CHƯA HOÀN THÀNH'; btn.disabled=true; btn.style.opacity=0.5; }
      card.appendChild(btn);
      list.appendChild(card);
    });
  }

  // ---------------- ACHIEVEMENTS ----------------
  function renderAchievements(){
    const list = document.getElementById('achievementsList'); list.innerHTML='';
    ACHIEVEMENT_TYPES.forEach(a=>{
      const unlocked = !!save.achievements.unlocked[a.id];
      const card = el('div','card'+(unlocked?'':' locked'));
      card.innerHTML = `<div class="card-title">🏅 ${a.name}</div><div class="card-sub">${a.desc}</div>
        <div class="row-between" style="margin-top:6px"><div class="card-sub">${unlocked?'Đã đạt được':'Chưa đạt được'}</div>
        <div class="price-tag">${a.rewardGold?a.rewardGold+' 🪙':''} ${a.rewardDiamond?a.rewardDiamond+' 💎':''}</div></div>`;
      list.appendChild(card);
    });
  }

  // ---------------- INFO ----------------
  function bindInfoTabs(){
    document.querySelectorAll('#infoTabs .tab').forEach(tab=>{
      tab.addEventListener('click', ()=>{ document.querySelectorAll('#infoTabs .tab').forEach(t=>t.classList.remove('active')); tab.classList.add('active'); renderInfo(tab.dataset.tab); flash(tab); });
    });
  }
  function renderInfo(tab){
    const list = document.getElementById('infoList'); list.innerHTML='';
    if (tab==='stats'){
      const s = save.stats;
      const rows = [
        ['Tên game','SPACE WAR: GALAXY DOMINATOR'], ['Phiên bản','1.0.0'], ['Nhà phát triển','Studio Phát Triển Game (Bạn)'],
        ['Tổng số trận', s.totalMatches], ['Tổng số kẻ địch tiêu diệt', s.totalKills], ['Tổng số boss tiêu diệt', s.totalBossKills],
        ['Wave cao nhất', s.highestWave], ['Điểm cao nhất', s.highScore], ['Tổng vàng kiếm được', s.totalGoldEarned],
        ['Tàu đang sở hữu', save.ships.owned.length+'/20'], ['Thành tích đã đạt', Object.keys(save.achievements.unlocked).length+'/'+ACHIEVEMENT_TYPES.length],
      ];
      rows.forEach(([k,v])=>{ const c=el('div','card row-between'); c.innerHTML=`<div class="card-sub">${k}</div><b>${v}</b>`; list.appendChild(c); });
    } else if (tab==='howto'){
      [
        'Điều khiển tàu né đạn và tiêu diệt kẻ địch bay từ phía trên.',
        'Tiêu diệt kẻ địch để nhận vàng, kim cương, điểm số và vật phẩm rơi ra.',
        'Hoàn thành wave để nhận thưởng và mở wave tiếp theo tự động.',
        'Một số wave sẽ xuất hiện Boss với thanh máu lớn và nhiều giai đoạn.',
        'Dùng vàng và kim cương để mua tàu mới, nâng cấp chỉ số, mua skin và vật phẩm trong Cửa Hàng.',
        'Hoàn thành Nhiệm Vụ hằng ngày và dài hạn để nhận thêm phần thưởng.',
      ].forEach(t=>{ const c=el('div','card'); c.textContent=t; list.appendChild(c); });
    } else if (tab==='controls'){
      [
        '📱 Điện thoại: chạm và kéo trên màn hình để di chuyển tàu.',
        '🖱 Máy tính: di chuyển chuột trên khu vực chơi để lái tàu (không cần giữ chuột), hoặc dùng phím mũi tên / WASD.',
        '⌨ Phím số 1, 2, 3, 4: kích hoạt kỹ năng tương ứng ở thanh kỹ năng bên phải (số hiển thị ngay trên từng nút kỹ năng).',
        '⌨ Phím Space (nhấn 1 lần): bật/tắt chế độ tự động bắn - nút 🔫 góc dưới bên trái làm điều tương tự trên di động.',
        'Nút ❚❚ góc trên bên trái để tạm dừng trận đấu.',
        'Các nút kỹ năng tròn bên phải màn hình để kích hoạt kỹ năng đã trang bị bằng cách chạm hoặc nhấp chuột.',
      ].forEach(t=>{ const c=el('div','card'); c.textContent=t; list.appendChild(c); });
    } else if (tab==='skillguide'){
      SKILL_TYPES.forEach(sk=>{ const c=el('div','card'); c.innerHTML=`<div class="card-title">${sk.icon} ${sk.name}</div><div class="card-sub">${sk.desc}</div><div class="card-sub">Hồi chiêu: ${sk.baseCooldown}s · Năng lượng: ${sk.energyCost}</div>`; list.appendChild(c); });
    }
  }

  // ---------------- SETTINGS ----------------
  function renderSettings(){
    const list = document.getElementById('settingsList'); list.innerHTML='';
    const s = save.settings;
    addSwitchRow(list, 'Nhạc nền', s.musicOn, v=>{ s.musicOn=v; Audio_.setMusicEnabled(v); if(v && Game.isRunning) Audio_.startMusic('battle'); SaveSystem.markDirty(); SaveSystem.persist(); });
    addSwitchRow(list, 'Hiệu ứng âm thanh', s.sfxOn, v=>{ s.sfxOn=v; Audio_.setSfxEnabled(v); SaveSystem.markDirty(); SaveSystem.persist(); });
    addSliderRow(list, 'Âm lượng nhạc', s.musicVol, v=>{ s.musicVol=v; Audio_.setMusicVolume(v); SaveSystem.markDirty(); SaveSystem.persist(); });
    addSliderRow(list, 'Âm lượng hiệu ứng', s.sfxVol, v=>{ s.sfxVol=v; Audio_.setSfxVolume(v); SaveSystem.markDirty(); SaveSystem.persist(); });
    addSelectRow(list, 'Chất lượng đồ họa', s.graphics, [['high','Cao'],['low','Thấp']], v=>{ s.graphics=v; Game.setGraphicsQuality(v); SaveSystem.markDirty(); SaveSystem.persist(); });
    addSwitchRow(list, 'Hiệu ứng hình ảnh', s.effects, v=>{ s.effects=v; Game.setEffectsOn(v); SaveSystem.markDirty(); SaveSystem.persist(); });
    addSwitchRow(list, 'Chế độ tiết kiệm pin', s.batterySaver, v=>{ s.batterySaver=v; if(v){ s.graphics='low'; Game.setGraphicsQuality('low'); } SaveSystem.markDirty(); SaveSystem.persist(); renderSettings(); });
    addSelectRow(list, 'Điều khiển', s.controlScheme, [['drag','Kéo thả'],['joystick','Joystick ảo']], v=>{ s.controlScheme=v; SaveSystem.markDirty(); SaveSystem.persist(); });
    addSelectRow(list, 'Ngôn ngữ', s.language, [['vi','Tiếng Việt']], ()=>{});

    const dangerCard = el('div','card');
    dangerCard.innerHTML = `<div class="card-title" style="color:var(--danger)">Xóa dữ liệu</div><div class="card-sub">Xóa toàn bộ tiến trình đã lưu. Hành động này không thể hoàn tác.</div>`;
    const btn = el('button','btn btn-small'); btn.style.marginTop='8px'; btn.style.width='100%'; btn.style.borderColor='var(--danger)'; btn.textContent='XÓA DỮ LIỆU';
    btn.onclick = ()=> showModal(`<h3>Xác nhận xóa dữ liệu?</h3><p style="font-size:13px;color:var(--text-dim)">Toàn bộ tiến trình, tàu, nâng cấp và thành tựu sẽ bị xóa vĩnh viễn.</p>
      <div class="modal-actions"><button class="btn" id="cancelWipe">HỦY</button><button class="btn" id="confirmWipe" style="border-color:var(--danger);color:var(--danger)">XÓA</button></div>`,
      ()=>{ document.getElementById('cancelWipe').onclick=closeModal; document.getElementById('confirmWipe').onclick=()=>{ save = SaveSystem.wipe(); closeModal(); init(save); showScreen('menu'); toast('Đã xóa dữ liệu.'); }; });
    dangerCard.appendChild(btn);
    list.appendChild(dangerCard);
  }
  function addSwitchRow(list,label,val,onChange){
    const row = el('div','setting-row'); row.innerHTML = `<div>${label}</div>`;
    const sw = el('div','switch'+(val?' on':'')); row.appendChild(sw);
    sw.addEventListener('click', ()=>{ const v=!sw.classList.contains('on'); sw.classList.toggle('on',v); onChange(v); });
    list.appendChild(row);
  }
  function addSliderRow(list,label,val,onChange){
    const row = el('div','setting-row'); row.innerHTML = `<div>${label}</div>`;
    const input = document.createElement('input'); input.type='range'; input.min=0; input.max=1; input.step=0.05; input.value=val;
    input.addEventListener('input', ()=>onChange(parseFloat(input.value)));
    row.appendChild(input); list.appendChild(row);
  }
  function addSelectRow(list,label,val,options,onChange){
    const row = el('div','setting-row'); row.innerHTML = `<div>${label}</div>`;
    const sel = document.createElement('select');
    options.forEach(([v,l])=>{ const o=document.createElement('option'); o.value=v; o.textContent=l; if(v===val)o.selected=true; sel.appendChild(o); });
    sel.addEventListener('change', ()=>onChange(sel.value));
    row.appendChild(sel); list.appendChild(row);
  }

  // ---------------- HELPERS ----------------
  function el(tag,cls){ const e=document.createElement(tag); if(cls)e.className=cls; return e; }
  function toast(msg){ Game.toast(msg); }
  function showModal(html, bindFn){
    const host = document.getElementById('modalHost');
    host.innerHTML = `<div class="modal-bg"><div class="modal-card">${html}</div></div>`;
    const closeBtn = host.querySelector('#closeModal');
    if (closeBtn) closeBtn.onclick = closeModal;
    host.querySelector('.modal-bg').addEventListener('click', (e)=>{ if (e.target.classList.contains('modal-bg')) closeModal(); });
    if (bindFn) bindFn();
  }
  function closeModal(){ document.getElementById('modalHost').innerHTML=''; }

  return { init, showScreen, refreshTopBar, renderHangar, renderShipPreviewMini, openModeSetup };
})();
