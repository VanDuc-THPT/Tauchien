// ============ 15 UNIQUE BOSSES (multi-phase) ============
// Each boss: unique name, unique parametric silhouette (bodyType+arms+spikes+palette => visually distinct),
// large HP, 2-3 real combat phases with different attack-pattern sets, intro/death FX hooks, rewards.

// Generic parametric boss body renderer - combines primitives differently per boss config for a unique look.
function drawBossBody(ctx, s, cfg, t){
  const { bodyType, arms, spikes, c1, c2, c3 } = cfg;
  ctx.save();
  // core body
  if (bodyType==='round'){
    ctx.beginPath(); ctx.ellipse(0,0,s,s*0.8,0,0,Math.PI*2); ctx.fillStyle=c1; ctx.fill();
  } else if (bodyType==='angular'){
    ctx.beginPath();
    for(let i=0;i<6;i++){ const a=Math.PI/3*i; const r=s*(i%2?0.7:1); const x=Math.cos(a)*r,y=Math.sin(a)*r*0.85; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
    ctx.closePath(); ctx.fillStyle=c1; ctx.fill();
  } else if (bodyType==='serpent'){
    ctx.beginPath();
    for(let i=0;i<=20;i++){ const yy=-s + (s*2*i/20); const xx=Math.sin(i*0.8+t*2)*s*0.35; i?ctx.lineTo(xx+s*0.25,yy):ctx.moveTo(xx+s*0.25,yy); }
    for(let i=20;i>=0;i--){ const yy=-s + (s*2*i/20); const xx=Math.sin(i*0.8+t*2)*s*0.35; ctx.lineTo(xx-s*0.25,yy); }
    ctx.closePath(); ctx.fillStyle=c1; ctx.fill();
  } else if (bodyType==='fortress'){
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s,-s*0.75,s*2,s*1.5,10) : ctx.rect(-s,-s*0.75,s*2,s*1.5);
    ctx.fillStyle=c1; ctx.fill();
  } else if (bodyType==='crystal'){
    ctx.beginPath(); ctx.moveTo(0,-s*1.2); ctx.lineTo(s*0.8,0); ctx.lineTo(0,s*1.2); ctx.lineTo(-s*0.8,0); ctx.closePath();
    ctx.fillStyle=c1; ctx.fill();
  } else { // 'organic'
    ctx.beginPath();
    for(let i=0;i<14;i++){ const a=Math.PI*2/14*i; const r=s*(0.85+0.18*Math.sin(i*2.3+t)); const x=Math.cos(a)*r,y=Math.sin(a)*r; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
    ctx.closePath(); ctx.fillStyle=c1; ctx.fill();
  }
  ctx.strokeStyle=c3; ctx.lineWidth=3; ctx.stroke();

  // core glow
  ctx.beginPath(); ctx.arc(0,0,s*0.32,0,Math.PI*2); ctx.fillStyle=c2; ctx.globalAlpha=0.85+0.15*Math.sin(t*4); ctx.fill(); ctx.globalAlpha=1;

  // arms/wings
  for(let i=0;i<arms;i++){
    const a = (Math.PI*2/arms)*i + t*0.15;
    const ax = Math.cos(a)*s*1.15, ay = Math.sin(a)*s*0.9;
    ctx.beginPath(); ctx.moveTo(Math.cos(a)*s*0.5, Math.sin(a)*s*0.4); ctx.lineTo(ax,ay); ctx.lineTo(Math.cos(a+0.3)*s*0.6,Math.sin(a+0.3)*s*0.5); ctx.closePath();
    ctx.fillStyle=c2; ctx.globalAlpha=0.9; ctx.fill(); ctx.globalAlpha=1;
  }
  // spikes
  for(let i=0;i<spikes;i++){
    const a = (Math.PI*2/spikes)*i + Math.PI/spikes - t*0.1;
    const x1=Math.cos(a)*s*0.9, y1=Math.sin(a)*s*0.75;
    const x2=Math.cos(a)*s*1.3, y2=Math.sin(a)*s*1.05;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.strokeStyle=c3; ctx.lineWidth=4; ctx.stroke();
  }
  ctx.restore();
}

const BOSS_TYPES = [
  { id:'bs01', name:'Bọ Cạp Không Gian', waveMin:10, baseHp:1400,
    cfg:{bodyType:'angular', arms:6, spikes:6, c1:'#8f2a2a', c2:'#ff8a6b', c3:'#ffd2bd'}, size:70,
    phases:[
      { hpAbove:0.5, speed:40, attacks:['burst3','singleAimed'], rate:1.1 },
      { hpAbove:0.0, speed:60, attacks:['spread5','aimedTwin'], rate:0.8 },
    ], scoreReward:500, goldReward:120, diamondReward:4 },

  { id:'bs02', name:'Rồng Thiên Hà', waveMin:20, baseHp:2200,
    cfg:{bodyType:'serpent', arms:0, spikes:8, c1:'#2a6b4a', c2:'#6bffcf', c3:'#bdffe8'}, size:65,
    phases:[
      { hpAbove:0.65, speed:50, attacks:['singleAimed','spiralShot'], rate:0.9 },
      { hpAbove:0.3,  speed:70, attacks:['spiralShot','burst3'], rate:0.6 },
      { hpAbove:0.0,  speed:90, attacks:['spiralShot','aimedTwin','spread5'], rate:0.5 },
    ], scoreReward:800, goldReward:180, diamondReward:6 },

  { id:'bs03', name:'Chiến Hạm Hủy Diệt', waveMin:30, baseHp:3200,
    cfg:{bodyType:'fortress', arms:4, spikes:4, c1:'#4a4a6b', c2:'#aeb8ff', c3:'#e0e4ff'}, size:85,
    phases:[
      { hpAbove:0.6, speed:25, attacks:['spread5','burst3'], rate:1.0 },
      { hpAbove:0.0, speed:35, attacks:['spread5','aimedTwin'], rate:0.7 },
    ], scoreReward:1100, goldReward:230, diamondReward:7 },

  { id:'bs04', name:'Nữ Hoàng Robot', waveMin:40, baseHp:4200,
    cfg:{bodyType:'round', arms:8, spikes:0, c1:'#8f2a8f', c2:'#ff8aff', c3:'#ffd2ff'}, size:75,
    phases:[
      { hpAbove:0.7, speed:45, attacks:['aimedTwin','burst3'], rate:0.9, summons:true },
      { hpAbove:0.35,speed:55, attacks:['spread5','spiralShot'], rate:0.7, summons:true },
      { hpAbove:0.0, speed:70, attacks:['spiralShot','aimedTwin','spread5'], rate:0.5, summons:true },
    ], scoreReward:1500, goldReward:300, diamondReward:9 },

  { id:'bs05', name:'Quái Vật Tinh Vân', waveMin:50, baseHp:5200,
    cfg:{bodyType:'organic', arms:0, spikes:10, c1:'#2a8f8f', c2:'#6bffff', c3:'#d2fffd'}, size:90,
    phases:[
      { hpAbove:0.6, speed:30, attacks:['spiralShot','spread5'], rate:0.6 },
      { hpAbove:0.0, speed:45, attacks:['spiralShot','aimedTwin','burst3'], rate:0.4 },
    ], scoreReward:1900, goldReward:360, diamondReward:11 },

  { id:'bs06', name:'Thần Hộ Vệ Vũ Trụ', waveMin:60, baseHp:6500,
    cfg:{bodyType:'crystal', arms:4, spikes:8, c1:'#8f8f2a', c2:'#ffff8a', c3:'#fffecf'}, size:80,
    phases:[
      { hpAbove:0.65,speed:40, attacks:['aimedTwin','spread5'], rate:0.8 },
      { hpAbove:0.3, speed:55, attacks:['spread5','spiralShot'], rate:0.55 },
      { hpAbove:0.0, speed:70, attacks:['spiralShot','aimedTwin','spread5'], rate:0.4 },
    ], scoreReward:2400, goldReward:430, diamondReward:13 },

  { id:'bs07', name:'Kẻ Hủy Diệt Ngân Hà', waveMin:65, baseHp:7200,
    cfg:{bodyType:'angular', arms:10, spikes:5, c1:'#2a2a8f', c2:'#8a8aff', c3:'#d2d2ff'}, size:88,
    phases:[
      { hpAbove:0.6, speed:35, attacks:['burst3','aimedTwin'], rate:0.75 },
      { hpAbove:0.0, speed:55, attacks:['spread5','spiralShot','aimedTwin'], rate:0.45 },
    ], scoreReward:2800, goldReward:480, diamondReward:14 },

  { id:'bs08', name:'Đại Đế Bóng Tối', waveMin:70, baseHp:8500,
    cfg:{bodyType:'round', arms:6, spikes:12, c1:'#1a1a2a', c2:'#8a4aff', c3:'#c0a0ff'}, size:92,
    phases:[
      { hpAbove:0.7, speed:30, attacks:['spiralShot','burst3'], rate:0.65 },
      { hpAbove:0.4, speed:45, attacks:['aimedTwin','spread5'], rate:0.5 },
      { hpAbove:0.0, speed:65, attacks:['spiralShot','spread5','aimedTwin'], rate:0.35, enraged:true },
    ], scoreReward:3400, goldReward:560, diamondReward:17 },

  { id:'bs09', name:'Titan Thép Gai', waveMin:73, baseHp:9200,
    cfg:{bodyType:'fortress', arms:0, spikes:14, c1:'#6b6b3a', c2:'#dcdc8a', c3:'#f0f0c0'}, size:95,
    phases:[
      { hpAbove:0.5, speed:20, attacks:['spread5','burst3'], rate:0.9 },
      { hpAbove:0.0, speed:30, attacks:['spread5','spiralShot'], rate:0.55 },
    ], scoreReward:3700, goldReward:600, diamondReward:18 },

  { id:'bs10', name:'Ảo Linh Lượng Tử', waveMin:76, baseHp:8800,
    cfg:{bodyType:'organic', arms:0, spikes:6, c1:'#2a8f6b', c2:'#6bffcf', c3:'#c2ffe8'}, size:80,
    phases:[
      { hpAbove:0.5, speed:60, attacks:['spiralShot','aimedTwin'], rate:0.5, teleports:true },
      { hpAbove:0.0, speed:80, attacks:['spiralShot','spread5'], rate:0.35, teleports:true },
    ], scoreReward:3900, goldReward:630, diamondReward:19 },

  { id:'bs11', name:'Chủ Tể Thiên Thạch', waveMin:80, baseHp:10500,
    cfg:{bodyType:'angular', arms:0, spikes:16, c1:'#6b4a2a', c2:'#dcae6b', c3:'#f5dcae'}, size:98,
    phases:[
      { hpAbove:0.6, speed:25, attacks:['burst3','spread5'], rate:0.8, meteors:true },
      { hpAbove:0.0, speed:40, attacks:['spread5','spiralShot'], rate:0.5, meteors:true },
    ], scoreReward:4300, goldReward:680, diamondReward:21 },

  { id:'bs12', name:'Nữ Thần Sét', waveMin:84, baseHp:9800,
    cfg:{bodyType:'crystal', arms:6, spikes:6, c1:'#2a4a8f', c2:'#6bbcff', c3:'#cfe8ff'}, size:84,
    phases:[
      { hpAbove:0.55,speed:50, attacks:['aimedTwin','spiralShot'], rate:0.55, chainLightning:true },
      { hpAbove:0.0, speed:65, attacks:['spiralShot','spread5'], rate:0.35, chainLightning:true },
    ], scoreReward:4500, goldReward:710, diamondReward:22 },

  { id:'bs13', name:'Vua Hắc Ám', waveMin:88, baseHp:12000,
    cfg:{bodyType:'round', arms:8, spikes:10, c1:'#2a1a1a', c2:'#ff4d4d', c3:'#ffb3b3'}, size:100,
    phases:[
      { hpAbove:0.65,speed:35, attacks:['burst3','aimedTwin'], rate:0.65 },
      { hpAbove:0.3, speed:50, attacks:['spread5','spiralShot'], rate:0.45 },
      { hpAbove:0.0, speed:70, attacks:['spiralShot','aimedTwin','spread5'], rate:0.3, enraged:true },
    ], scoreReward:5200, goldReward:820, diamondReward:25 },

  { id:'bs14', name:'Tổng Trấn Ngân Hà', waveMin:92, baseHp:14000,
    cfg:{bodyType:'fortress', arms:6, spikes:10, c1:'#4a2a6b', c2:'#c06bff', c3:'#e8cfff'}, size:104,
    phases:[
      { hpAbove:0.6, speed:30, attacks:['spread5','aimedTwin'], rate:0.6, summons:true },
      { hpAbove:0.3, speed:45, attacks:['spiralShot','spread5'], rate:0.4, summons:true },
      { hpAbove:0.0, speed:60, attacks:['spiralShot','aimedTwin','spread5'], rate:0.28, summons:true, enraged:true },
    ], scoreReward:5800, goldReward:900, diamondReward:28 },

  { id:'bs15', name:'Thiên Đế Hủy Diệt Tối Thượng', waveMin:98, baseHp:20000,
    cfg:{bodyType:'organic', arms:10, spikes:14, c1:'#1a0a2a', c2:'#ff5ad1', c3:'#ffd2f5'}, size:120,
    phases:[
      { hpAbove:0.75,speed:30, attacks:['burst3','aimedTwin'], rate:0.6 },
      { hpAbove:0.5, speed:45, attacks:['spread5','spiralShot'], rate:0.45, summons:true },
      { hpAbove:0.25,speed:60, attacks:['spiralShot','aimedTwin','spread5'], rate:0.32, summons:true, meteors:true },
      { hpAbove:0.0, speed:80, attacks:['spiralShot','spread5','aimedTwin','burst3'], rate:0.2, summons:true, meteors:true, chainLightning:true, enraged:true },
    ], scoreReward:10000, goldReward:2000, diamondReward:60 },
];

function getBossDef(id){ return BOSS_TYPES.find(b=>b.id===id); }
