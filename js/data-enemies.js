// ============ 20 ENEMY TYPES ============
// Each enemy has: id, name, shape (silhouette generator id + palette), baseHp, speed, damage,
// movement pattern fn, attack pattern fn, scoreValue, goldValue, size, tier (normal/elite)
// Movement/attack are REAL functions executed every frame - not decorative.

const ENEMY_SHAPES = {
  // Each draws a distinct silhouette into local coords centered at (0,0), facing down (+y = toward player)
  dart(ctx,s,c1,c2){
    ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(s*0.6,s*0.7); ctx.lineTo(0,s*0.35); ctx.lineTo(-s*0.6,s*0.7); ctx.closePath();
    ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  diamond(ctx,s,c1,c2){
    ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(s*0.75,0); ctx.lineTo(0,s); ctx.lineTo(-s*0.75,0); ctx.closePath();
    ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  hex(ctx,s){
    ctx.beginPath();
    for(let i=0;i<6;i++){ const a=Math.PI/3*i-Math.PI/2; const x=Math.cos(a)*s,y=Math.sin(a)*s; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
    ctx.closePath();
  },
  saucer(ctx,s,c1,c2){
    ctx.beginPath(); ctx.ellipse(0,0,s,s*0.5,0,0,Math.PI*2); ctx.fillStyle=c1; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0,-s*0.15,s*0.45,s*0.3,0,0,Math.PI*2); ctx.fillStyle=c2; ctx.fill();
  },
  spike(ctx,s,c1,c2){
    ctx.beginPath();
    for(let i=0;i<8;i++){ const a=Math.PI/4*i; const r=i%2?s:s*0.45; const x=Math.cos(a)*r,y=Math.sin(a)*r; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
    ctx.closePath(); ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  cross(ctx,s,c1,c2){
    const w=s*0.35;
    ctx.beginPath();
    ctx.rect(-w/2,-s,w,s*2); ctx.rect(-s,-w/2,s*2,w);
    ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  blob(ctx,s,c1,c2){
    ctx.beginPath();
    for(let i=0;i<10;i++){ const a=Math.PI*2/10*i; const r=s*(0.8+0.2*Math.sin(i*2.1)); const x=Math.cos(a)*r,y=Math.sin(a)*r; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
    ctx.closePath(); ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  arrowwing(ctx,s,c1,c2){
    ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(s,s*0.6); ctx.lineTo(s*0.3,s*0.3); ctx.lineTo(0,s*0.9); ctx.lineTo(-s*0.3,s*0.3); ctx.lineTo(-s,s*0.6); ctx.closePath();
    ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  stinger(ctx,s,c1,c2){
    ctx.beginPath(); ctx.moveTo(0,-s*1.1); ctx.quadraticCurveTo(s*0.8,0,s*0.35,s*0.9); ctx.lineTo(0,s*0.55); ctx.lineTo(-s*0.35,s*0.9); ctx.quadraticCurveTo(-s*0.8,0,0,-s*1.1);
    ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  tankoid(ctx,s,c1,c2){
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s*0.8,-s*0.9,s*1.6,s*1.8,8) : ctx.rect(-s*0.8,-s*0.9,s*1.6,s*1.8);
    ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=3; ctx.stroke();
  },
  pod(ctx,s,c1,c2){
    ctx.beginPath(); ctx.ellipse(0,0,s*0.6,s,0,0,Math.PI*2); ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke();
  },
  wraith(ctx,s,c1,c2){
    ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(s*0.9,s*0.2); ctx.lineTo(s*0.4,s); ctx.lineTo(0,s*0.5); ctx.lineTo(-s*0.4,s); ctx.lineTo(-s*0.9,s*0.2); ctx.closePath();
    ctx.fillStyle=c1; ctx.globalAlpha=0.85; ctx.fill(); ctx.globalAlpha=1; ctx.strokeStyle=c2; ctx.lineWidth=1.5; ctx.stroke();
  },
};
function drawHex(ctx,s,c1,c2){ ENEMY_SHAPES.hex(ctx,s); ctx.fillStyle=c1; ctx.fill(); ctx.strokeStyle=c2; ctx.lineWidth=2; ctx.stroke(); }

// ---- movement patterns: fn(enemy, dt, t) mutates enemy.x/.y ----
const MOVE = {
  straight(e,dt){ e.y += e.speed*dt; },
  fastStraight(e,dt){ e.y += e.speed*1.6*dt; },
  zigzag(e,dt,t){ e.y += e.speed*dt; e.x += Math.sin(t*3 + e.seed)*e.speed*1.1*dt; },
  sine(e,dt,t){ e.y += e.speed*0.9*dt; e.x = e.baseX + Math.sin(t*2+e.seed)*60; },
  dive(e,dt,t){
    if (e.phase===undefined) e.phase=0;
    if (e.phase===0){ e.y += e.speed*0.6*dt; if (e.y > e.diveAtY) e.phase=1; }
    else { e.y += e.speed*2.2*dt; e.x += (e.targetX-e.x)*0.02; }
  },
  circle(e,dt,t){ e.y += e.speed*0.5*dt; e.x = e.baseX + Math.cos(t*2.4+e.seed)*50; },
  evasive(e,dt,t,world){
    e.y += e.speed*0.8*dt;
    if (world && world.playerBullets){
      for (const b of world.playerBullets){
        if (Math.abs(b.x-e.x) < 40 && b.y < e.y && b.y > e.y-160){ e.x += (e.x > b.x ? 1 : -1) * e.speed*2*dt; break; }
      }
    }
  },
  formationHold(e,dt,t){ e.y += e.speed*0.7*dt; e.x = e.baseX + Math.sin(t*1.5+e.seed)*20; },
  hover(e,dt,t){ if (e.y < e.hoverY) e.y += e.speed*dt; else e.x += Math.sin(t*2+e.seed)*e.speed*0.6*dt; },
  slowCreep(e,dt){ e.y += e.speed*0.45*dt; },
  spiral(e,dt,t){ const r=40+t*6; e.y += e.speed*0.6*dt; e.x = e.baseX + Math.cos(t*3+e.seed)*Math.min(r,90); },
};

// ---- attack patterns: fn(enemy, world) returns bullets to spawn (array of {x,y,vx,vy,dmg,color}) ----
const ATTACK = {
  none(){ return []; },
  singleDown(e){ return [{x:e.x,y:e.y+e.size*0.6,vx:0,vy:260,dmg:e.damage,color:'#ff6b6b',r:5}]; },
  singleAimed(e,world){ const d=aimVec(e,world); return [{x:e.x,y:e.y,vx:d.x*260,vy:d.y*260,dmg:e.damage,color:'#ff9d4d',r:5}]; },
  burst3(e){ const out=[]; for(let i=-1;i<=1;i++) out.push({x:e.x,y:e.y+e.size*0.6,vx:i*90,vy:240,dmg:e.damage,color:'#ffd24d',r:5}); return out; },
  spread5(e){ const out=[]; for(let i=-2;i<=2;i++) out.push({x:e.x,y:e.y+e.size*0.6,vx:i*70,vy:230,dmg:e.damage,color:'#ff6bd8',r:5}); return out; },
  laserBeam(e,world){ return [{x:e.x,y:e.y,vx:0,vy:400,dmg:e.damage,color:'#7dffea',r:3,isLaser:true}]; },
  aimedTwin(e,world){ const d=aimVec(e,world); const perp={x:-d.y,y:d.x}; const out=[];
    [-6,6].forEach(off=>out.push({x:e.x+perp.x*off,y:e.y+perp.y*off,vx:d.x*280,vy:d.y*280,dmg:e.damage,color:'#ff4d4d',r:5})); return out; },
  spiralShot(e){ e._ang=(e._ang||0)+0.6; return [{x:e.x,y:e.y,vx:Math.cos(e._ang)*160,vy:Math.sin(e._ang)*160+200,dmg:e.damage,color:'#c06bff',r:5}]; },
};
function aimVec(e, world){
  const px = world && world.player ? world.player.x : e.x;
  const py = world && world.player ? world.player.y : e.y+300;
  const dx=px-e.x, dy=py-e.y; const len=Math.hypot(dx,dy)||1;
  return {x:dx/len,y:dy/len};
}

const ENEMY_TYPES = [
  { id:'en01', name:'Tiểu Binh Thẳng',      shape:'dart',      c1:'#5d6bb0', c2:'#aeb8ff', hp:18,  speed:70,  damage:8,  move:'straight',      attack:'none',       atkRate:0,   score:10,  gold:2,  size:16, tier:'normal' },
  { id:'en02', name:'Chiến Cơ Tốc Độ',      shape:'arrowwing',  c1:'#36a8c9', c2:'#bdf4ff', hp:14,  speed:150, damage:10, move:'fastStraight',  attack:'none',       atkRate:0,   score:14,  gold:2,  size:15, tier:'normal' },
  { id:'en03', name:'Du Kích Zigzag',       shape:'diamond',    c1:'#c97a36', c2:'#ffd9ad', hp:22,  speed:95,  damage:10, move:'zigzag',        attack:'none',       atkRate:0,   score:16,  gold:3,  size:16, tier:'normal' },
  { id:'en04', name:'Xạ Thủ Đơn',           shape:'diamond',    c1:'#4a9c5c', c2:'#b6ffcb', hp:26,  speed:65,  damage:10, move:'sine',          attack:'singleDown', atkRate:1.4, score:18,  gold:3,  size:17, tier:'normal' },
  { id:'en05', name:'Pháo Thủ Chùm',        shape:'hex',        c1:'#b04a4a', c2:'#ffb3b3', hp:34,  speed:55,  damage:9,  move:'formationHold', attack:'burst3',     atkRate:1.8, score:24,  gold:4,  size:18, tier:'normal' },
  { id:'en06', name:'Giáp Hạm Nhỏ',         shape:'tankoid',    c1:'#6b6b7a', c2:'#d8d8e8', hp:70,  speed:40,  damage:14, move:'slowCreep',     attack:'singleDown', atkRate:2.0, score:34,  gold:6,  size:19, tier:'normal' },
  { id:'en07', name:'Tự Sát Lôi',           shape:'spike',      c1:'#e0433d', c2:'#ffd0cc', hp:12,  speed:120, damage:28, move:'dive',          attack:'none',       atkRate:0,   score:20,  gold:3,  size:15, tier:'normal', isSuicide:true },
  { id:'en08', name:'Phân Thân Giả',        shape:'blob',       c1:'#7a4ac9', c2:'#e3d2ff', hp:30,  speed:60,  damage:10, move:'sine',          attack:'none',       atkRate:0,   score:22,  gold:4,  size:17, tier:'normal', splitsInto:2, splitHpFrac:0.4 },
  { id:'en09', name:'Né Đạn Linh Hoạt',     shape:'wraith',     c1:'#4ac9b0', c2:'#d2fff5', hp:28,  speed:80,  damage:9,  move:'evasive',       attack:'none',       atkRate:0,   score:26,  gold:4,  size:16, tier:'normal' },
  { id:'en10', name:'Đội Hình Cánh Trái',   shape:'arrowwing',  c1:'#4a7ac9', c2:'#cfe3ff', hp:20,  speed:75,  damage:9,  move:'formationHold', attack:'singleDown', atkRate:1.6, score:16,  gold:3,  size:15, tier:'normal' },
  { id:'en11', name:'Đội Hình Cánh Phải',   shape:'arrowwing',  c1:'#c94a8e', c2:'#ffcfe8', hp:20,  speed:75,  damage:9,  move:'formationHold', attack:'singleDown', atkRate:1.6, score:16,  gold:3,  size:15, tier:'normal' },
  { id:'en12', name:'Laser Giáp',           shape:'hex',        c1:'#2fb3b3', c2:'#a9ffff', hp:60,  speed:45,  damage:16, move:'hover',         attack:'laserBeam',  atkRate:2.4, score:40,  gold:7,  size:19, tier:'elite' },
  { id:'en13', name:'Tiếp Tế Vật Phẩm',     shape:'pod',        c1:'#c9c04a', c2:'#fff7b3', hp:24,  speed:85,  damage:5,  move:'sine',          attack:'none',       atkRate:0,   score:12,  gold:10, size:16, tier:'normal', guaranteedDrop:true },
  { id:'en14', name:'Elite Song Đạn',       shape:'saucer',     c1:'#d64aa0', c2:'#ffd2ef', hp:90,  speed:55,  damage:14, move:'circle',        attack:'aimedTwin',  atkRate:1.6, score:55,  gold:9,  size:20, tier:'elite' },
  { id:'en15', name:'Elite Giáp Dày',       shape:'tankoid',    c1:'#4a4a6b', c2:'#c9c9ff', hp:140, speed:35,  damage:18, move:'slowCreep',     attack:'spread5',    atkRate:2.2, score:65,  gold:11, size:21, tier:'elite', armor:0.2 },
  { id:'en16', name:'Elite Xoáy Đạn',       shape:'spike',      c1:'#8a4ac9', c2:'#e8d2ff', hp:110, speed:50,  damage:14, move:'spiral',        attack:'spiralShot', atkRate:0.35, score:60,  gold:10, size:20, tier:'elite' },
  { id:'en17', name:'Elite Truy Kích',      shape:'wraith',     c1:'#c96b4a', c2:'#ffdccb', hp:95,  speed:100, damage:15, move:'evasive',       attack:'singleAimed',atkRate:1.3, score:58,  gold:9,  size:19, tier:'elite' },
  { id:'en18', name:'Elite Chỉ Huy',        shape:'hex',        c1:'#4ac97a', c2:'#cfffe0', hp:160, speed:45,  damage:17, move:'formationHold', attack:'burst3',     atkRate:1.1, score:80,  gold:14, size:22, tier:'elite', buffsNearby:true },
  { id:'en19', name:'Elite Pháo Đài Bay',   shape:'tankoid',    c1:'#c9974a', c2:'#ffe8c2', hp:220, speed:30,  damage:20, move:'hover',         attack:'spread5',    atkRate:1.6, score:95,  gold:16, size:23, tier:'elite', armor:0.3 },
  { id:'en20', name:'Elite Vệ Binh Thần',   shape:'saucer',     c1:'#ffd24d', c2:'#fff6d2', hp:260, speed:50,  damage:22, move:'spiral',        attack:'aimedTwin',  atkRate:1.0, score:120, gold:20, size:24, tier:'elite', armor:0.25 },
];

function getEnemyDef(id){ return ENEMY_TYPES.find(e=>e.id===id); }
