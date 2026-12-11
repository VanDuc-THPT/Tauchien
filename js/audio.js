// ============ AUDIO ENGINE (Web Audio API, fully synthesized - no external files) ============
const Audio_ = (() => {
  let ctx = null;
  let musicGain, sfxGain, masterGain;
  let musicEnabled = true, sfxEnabled = true;
  let musicVolume = 0.6, sfxVolume = 0.8;
  let musicTimer = null;
  let musicPlaying = false;
  let lastSfxTime = {};

  function ensureCtx(){
    if (!ctx){
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain(); masterGain.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = musicVolume; musicGain.connect(masterGain);
      sfxGain = ctx.createGain(); sfxGain.gain.value = sfxVolume; sfxGain.connect(masterGain);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // throttle identical sfx so rapid fire doesn't lag the device
  function canPlay(key, minGapMs){
    const now = performance.now();
    if (lastSfxTime[key] && now - lastSfxTime[key] < minGapMs) return false;
    lastSfxTime[key] = now;
    return true;
  }

  function tone(freq, dur, type, gainVal, destGain, opts={}){
    const c = ensureCtx();
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1,opts.slideTo), c.currentTime + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(gainVal, c.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    osc.connect(g); g.connect(destGain);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  }

  function noise(dur, gainVal, destGain, filterFreq){
    const c = ensureCtx();
    const bufferSize = c.sampleRate * dur;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++) data[i] = (Math.random()*2-1) * (1 - i/bufferSize);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const g = c.createGain();
    g.gain.setValueAtTime(gainVal, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    let node = src;
    if (filterFreq){
      const f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = filterFreq;
      src.connect(f); f.connect(g);
    } else {
      src.connect(g);
    }
    g.connect(destGain);
    src.start();
  }

  const SFX = {
    shoot(){ if(!sfxEnabled) return; if(!canPlay('shoot',55)) return; tone(880,0.07,'square',0.05,sfxGain,{slideTo:640}); },
    shootHeavy(){ if(!sfxEnabled) return; if(!canPlay('shootH',90)) return; tone(300,0.14,'sawtooth',0.07,sfxGain,{slideTo:120}); },
    hit(){ if(!sfxEnabled) return; if(!canPlay('hit',60)) return; noise(0.08,0.06,sfxGain,2200); },
    enemyExplode(){ if(!sfxEnabled) return; if(!canPlay('expl',40)) return; noise(0.25,0.14,sfxGain,1400); tone(140,0.2,'sawtooth',0.05,sfxGain,{slideTo:40}); },
    bigExplode(){ if(!sfxEnabled) return; noise(0.6,0.22,sfxGain,900); tone(90,0.5,'sawtooth',0.1,sfxGain,{slideTo:30}); },
    bossAppear(){ if(!sfxEnabled) return; tone(60,1.2,'sawtooth',0.12,sfxGain,{slideTo:50}); tone(90,1.0,'square',0.06,sfxGain); },
    bossDeath(){ if(!sfxEnabled) return; for(let i=0;i<4;i++) setTimeout(()=>noise(0.4,0.18,sfxGain,800+i*200),i*140); tone(50,1.5,'sawtooth',0.14,sfxGain,{slideTo:20}); },
    playerHurt(){ if(!sfxEnabled) return; if(!canPlay('hurt',200)) return; tone(220,0.18,'square',0.08,sfxGain,{slideTo:100}); },
    playerDeath(){ if(!sfxEnabled) return; tone(400,0.9,'sawtooth',0.12,sfxGain,{slideTo:40}); },
    pickup(){ if(!sfxEnabled) return; tone(700,0.1,'sine',0.07,sfxGain,{slideTo:1100}); },
    reward(){ if(!sfxEnabled) return; tone(600,0.12,'sine',0.08,sfxGain,{slideTo:900}); setTimeout(()=>tone(900,0.12,'sine',0.08,sfxGain,{slideTo:1300}),100); },
    upgrade(){ if(!sfxEnabled) return; tone(500,0.1,'triangle',0.08,sfxGain,{slideTo:800}); setTimeout(()=>tone(800,0.15,'triangle',0.08,sfxGain,{slideTo:1200}),90); },
    unlock(){ if(!sfxEnabled) return; tone(400,0.15,'triangle',0.09,sfxGain); setTimeout(()=>tone(700,0.2,'triangle',0.09,sfxGain,{slideTo:1000}),120); },
    skillActivate(){ if(!sfxEnabled) return; tone(300,0.25,'square',0.09,sfxGain,{slideTo:900}); },
    uiClick(){ if(!sfxEnabled) return; tone(500,0.05,'square',0.05,sfxGain,{slideTo:700}); },
    uiTransition(){ if(!sfxEnabled) return; tone(300,0.18,'sine',0.06,sfxGain,{slideTo:600}); },
    levelUp(){ if(!sfxEnabled) return; [0,0.1,0.2].forEach((t,i)=>setTimeout(()=>tone(500+i*200,0.18,'triangle',0.09,sfxGain,{slideTo:700+i*200}),t*400)); },
    shieldBlock(){ if(!sfxEnabled) return; tone(700,0.1,'sine',0.07,sfxGain,{slideTo:400}); },
    waveStart(){ if(!sfxEnabled) return; tone(220,0.3,'sawtooth',0.07,sfxGain,{slideTo:440}); },
    waveClear(){ if(!sfxEnabled) return; tone(440,0.15,'triangle',0.08,sfxGain,{slideTo:660}); setTimeout(()=>tone(660,0.2,'triangle',0.08,sfxGain,{slideTo:880}),100); },
  };

  // Simple generative ambient music loop (layered oscillators), lightweight.
  function startMusic(mood){
    if (musicTimer) clearInterval(musicTimer);
    if (!musicEnabled) return;
    const c = ensureCtx();
    musicPlaying = true;
    const scales = {
      menu:[220,246.94,277.18,329.63,369.99,415.3],
      battle:[196,220,246.94,261.63,293.66,329.63],
      boss:[174.61,196,207.65,233.08,261.63,277.18]
    };
    const scale = scales[mood] || scales.menu;
    let step = 0;
    musicTimer = setInterval(()=>{
      if (!musicEnabled || document.hidden) return;
      const freq = scale[step % scale.length] / (step % 8 < 4 ? 2 : 1);
      tone(freq, 1.1, 'triangle', 0.045, musicGain);
      if (step % 3 === 0) tone(freq*2, 0.6, 'sine', 0.02, musicGain);
      step++;
    }, mood === 'boss' ? 420 : 620);
  }
  function stopMusic(){ if (musicTimer) clearInterval(musicTimer); musicTimer=null; musicPlaying=false; }

  return {
    SFX,
    init(){ ensureCtx(); },
    setMusicEnabled(v){ musicEnabled = v; if(!v) stopMusic(); },
    setSfxEnabled(v){ sfxEnabled = v; },
    setMusicVolume(v){ musicVolume = v; if (musicGain) musicGain.gain.value = v; },
    setSfxVolume(v){ sfxVolume = v; if (sfxGain) sfxGain.gain.value = v; },
    startMusic, stopMusic,
    get musicEnabled(){ return musicEnabled; },
    get sfxEnabled(){ return sfxEnabled; },
    get musicVolume(){ return musicVolume; },
    get sfxVolume(){ return sfxVolume; },
  };
})();
