// ============ MAIN ENTRY POINT ============
(function(){
  function boot(){
    const loadingBar = document.getElementById('loadingBar');
    const loadingText = document.getElementById('loadingText');
    const steps = [
      'Đang khởi tạo vũ trụ...', 'Đang tải dữ liệu đã lưu...', 'Đang chuẩn bị hạm đội...',
      'Đang nạp hệ thống chiến đấu...', 'Đang hiệu chỉnh wave...', 'Sẵn sàng xuất kích!'
    ];
    let i = 0;
    const save = SaveSystem.load();
    SaveSystem.startAutoSave();

    // apply persisted settings immediately
    Audio_.setMusicEnabled(save.settings.musicOn);
    Audio_.setSfxEnabled(save.settings.sfxOn);
    Audio_.setMusicVolume(save.settings.musicVol);
    Audio_.setSfxVolume(save.settings.sfxVol);

    const gameCanvas = document.getElementById('gameCanvas');
    Game.setup(gameCanvas, save);
    Game.setGraphicsQuality(save.settings.graphics);
    Game.setEffectsOn(save.settings.effects);

    const timer = setInterval(()=>{
      i++;
      loadingBar.style.width = Math.min(100, i/steps.length*100)+'%';
      loadingText.textContent = steps[Math.min(i,steps.length-1)];
      if (i>=steps.length){
        clearInterval(timer);
        setTimeout(()=>{
          document.getElementById('screen-loading').classList.remove('active');
          document.getElementById('screen-menu').classList.add('active');
          UI.init(save);
          Audio_.startMusic('menu');
          // unlock audio context on first user gesture (mobile browsers require this)
          const unlock = ()=>{ Audio_.init(); window.removeEventListener('touchstart',unlock); window.removeEventListener('mousedown',unlock); };
          window.addEventListener('touchstart', unlock, {once:true});
          window.addEventListener('mousedown', unlock, {once:true});
        }, 300);
      }
    }, 220);

    // level/exp progression hook: called whenever a run ends, grants exp from score
    Game.setOnGameEnd((win, stats)=>{
      const expGain = Math.round(stats.score/20 + stats.wavesCleared*8 + stats.bossKills*40);
      grantExp(save, expGain);
      UI.refreshTopBar();
    });
  }

  function grantExp(save, amount){
    save.player.exp += amount;
    let leveledUp = false;
    while (save.player.exp >= save.player.expToNext){
      save.player.exp -= save.player.expToNext;
      save.player.level++;
      save.player.expToNext = Math.round(100 * Math.pow(1.12, save.player.level-1));
      leveledUp = true;
    }
    if (leveledUp){ Audio_.SFX.levelUp(); Game.toast(`Lên cấp! Cấp độ ${save.player.level}`); }
    SaveSystem.markDirty(); SaveSystem.persist();
  }

  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
