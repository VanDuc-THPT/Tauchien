// ============ ENTITIES: Player, Bullets, Enemies, Boss, Items, Particles ============

function circleHit(ax,ay,ar,bx,by,br){
  const dx=ax-bx, dy=ay-by; const rr=ar+br;
  return dx*dx+dy*dy <= rr*rr;
}

class Particle {
  constructor(x,y,vx,vy,color,life,size,kind){
    this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.color=color;this.life=life;this.maxLife=life;this.size=size||3;this.kind=kind||'spark';
  }
  update(dt){ this.x+=this.vx*dt; this.y+=this.vy*dt; this.life-=dt; this.vx*=0.98; this.vy*=0.98; return this.life>0; }
  draw(ctx){
    const a = Math.max(0, this.life/this.maxLife);
    ctx.globalAlpha = a;
    if (this.kind==='ring'){
      ctx.strokeStyle=this.color; ctx.lineWidth=2; ctx.beginPath();
      ctx.arc(this.x,this.y,this.size*(1-a)*3+this.size,0,Math.PI*2); ctx.stroke();
    } else {
      ctx.fillStyle=this.color; ctx.beginPath(); ctx.arc(this.x,this.y,this.size*a,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

class Bullet {
  constructor(x,y,vx,vy,dmg,color,r,opts={}){
    this.x=x;this.y=y;this.vx=vx;this.vy=vy;this.dmg=dmg;this.color=color;this.r=r||4;
    this.friendly = !!opts.friendly;
    this.pierce = opts.pierce||0;
    this.isLaser = !!opts.isLaser;
    this.homing = !!opts.homing;
    this.ignoreArmor = !!opts.ignoreArmor;
    this.dead=false;
    this.hitIds = new Set();
  }
  update(dt, world){
    if (this.homing && world.enemies && world.enemies.length){
      let target=null, best=1e9;
      for (const e of world.enemies){ const d=(e.x-this.x)**2+(e.y-this.y)**2; if (d<best){best=d;target=e;} }
      if (target){
        const dx=target.x-this.x, dy=target.y-this.y; const len=Math.hypot(dx,dy)||1;
        const speed = Math.hypot(this.vx,this.vy);
        this.vx += (dx/len*speed - this.vx)*0.08;
        this.vy += (dy/len*speed - this.vy)*0.08;
      }
    }
    this.x += this.vx*dt; this.y += this.vy*dt;
  }
  draw(ctx){
    ctx.save();
    ctx.shadowColor=this.color; ctx.shadowBlur=8;
    ctx.fillStyle=this.color;
    ctx.beginPath();
    if (this.isLaser){ ctx.ellipse(this.x,this.y,this.r*0.7,this.r*2.2,0,0,Math.PI*2); }
    else ctx.arc(this.x,this.y,this.r,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }
}

class Item {
  constructor(x,y,kind,value){ this.x=x;this.y=y;this.kind=kind;this.value=value;this.vy=90;this.dead=false;this.t=0; }
  update(dt){ this.y+=this.vy*dt; this.t+=dt; }
  draw(ctx){
    const bob = Math.sin(this.t*6)*3;
    ctx.save(); ctx.translate(this.x,this.y+bob);
    const colors = { gold:'#ffcf4d', diamond:'#5be3ff', energy:'#b980ff', hp:'#ff5a7a', shield:'#4dd8ff' };
    ctx.fillStyle = colors[this.kind] || '#fff';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur=10;
    ctx.beginPath();
    if (this.kind==='diamond'){ ctx.moveTo(0,-9);ctx.lineTo(7,0);ctx.lineTo(0,9);ctx.lineTo(-7,0);ctx.closePath(); }
    else { ctx.arc(0,0,8,0,Math.PI*2); }
    ctx.fill();
    ctx.restore();
  }
}

class Enemy {
  constructor(def, x, y, diffMult){
    this.def = def;
    this.id = def.id;
    this.x = x; this.baseX = x; this.y = y;
    this.hp = Math.round(def.hp * diffMult);
    this.maxHp = this.hp;
    this.speed = def.speed;
    this.damage = Math.round(def.damage * (0.85 + diffMult*0.3));
    this.size = def.size;
    this.seed = Math.random()*10;
    this.armor = def.armor || 0;
    this.scoreValue = def.score;
    this.goldValue = def.gold;
    this.atkTimer = Math.random()*1.5;
    this.atkRate = def.atkRate || 0;
    this.dead = false;
    this.flashT = 0;
    this.hasSplit = false;
    this.diffMult = diffMult;
  }
  update(dt, t, world){
    (MOVE[this.def.move]||MOVE.straight)(this, dt, t, world);
    if (this.flashT>0) this.flashT -= dt;
    if (this.atkRate>0){
      this.atkTimer -= dt;
      if (this.atkTimer<=0 && this.y>0 && this.y<world.playAreaH*0.85){
        this.atkTimer = this.atkRate;
        const bullets = (ATTACK[this.def.attack]||ATTACK.none)(this, world);
        for (const b of bullets) world.spawnEnemyBullet(b);
      }
    }
  }
  takeDamage(dmg, ignoreArmor){
    const real = ignoreArmor ? dmg : dmg*(1-this.armor);
    this.hp -= real;
    this.flashT = 0.08;
    if (this.hp <= 0) this.dead = true;
    return real;
  }
  draw(ctx){
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.flashT>0){ ctx.filter='brightness(2.2)'; }
    const fn = ENEMY_SHAPES[this.def.shape] || ENEMY_SHAPES.diamond;
    fn(ctx, this.size, this.def.c1, this.def.c2);
    ctx.restore();
    // hp bar for elites
    if (this.def.tier==='elite' && this.hp < this.maxHp){
      const w=this.size*1.6;
      ctx.fillStyle='#00000088'; ctx.fillRect(this.x-w/2, this.y-this.size-10, w, 4);
      ctx.fillStyle='#ff5a5a'; ctx.fillRect(this.x-w/2, this.y-this.size-10, w*Math.max(0,this.hp/this.maxHp), 4);
    }
  }
}

class Boss {
  constructor(def, x, y, diffMult){
    this.def = def;
    this.x = x; this.y = y; this.targetY = 140;
    this.hp = Math.round(def.baseHp * diffMult);
    this.maxHp = this.hp;
    this.size = def.size;
    this.phaseIdx = 0;
    this.phase = def.phases[0];
    this.atkTimer = 1.5;
    this.dead = false;
    this.flashT = 0;
    this.t = 0;
    this.introT = 2.2; // intro animation duration
    this.enraged = false;
    this.summonTimer = 4;
    this.meteorTimer = 3;
    this.lightningTimer = 2.5;
    this.vx = 1;
  }
  update(dt, world){
    this.t += dt;
    if (this.introT > 0){ this.introT -= dt; this.y += (this.targetY-this.y)*dt*1.5; return; }
    // phase transition: pick the first phase (in listed order) whose hpAbove threshold we're still above.
    const frac = this.hp/this.maxHp;
    let newIdx = this.def.phases.findIndex(p=>frac > p.hpAbove);
    if (newIdx === -1) newIdx = this.def.phases.length-1;
    if (newIdx !== this.phaseIdx){ this.phaseIdx = newIdx; this.phase = this.def.phases[newIdx]; world.onBossPhaseChange && world.onBossPhaseChange(this); }

    // horizontal patrol movement
    this.x += this.vx * this.phase.speed * dt;
    if (this.x > world.playAreaW*0.78){ this.x = world.playAreaW*0.78; this.vx=-1; }
    if (this.x < world.playAreaW*0.22){ this.x = world.playAreaW*0.22; this.vx=1; }

    if (this.flashT>0) this.flashT -= dt;

    this.atkTimer -= dt;
    if (this.atkTimer <= 0){
      this.atkTimer = this.phase.rate;
      const atkId = this.phase.attacks[Math.floor(Math.random()*this.phase.attacks.length)];
      const pseudoSelf = { x:this.x, y:this.y, size:this.size, damage:Math.round(14*(1+this.phaseIdx*0.3)), seed:0, _ang:this._ang||0 };
      const bullets = (ATTACK[atkId]||ATTACK.none)(pseudoSelf, world);
      this._ang = pseudoSelf._ang;
      for (const b of bullets) world.spawnEnemyBullet(b);
    }
    if (this.phase.summons){
      this.summonTimer -= dt;
      if (this.summonTimer<=0){ this.summonTimer = 5; world.bossSummonAdds && world.bossSummonAdds(this); }
    }
    if (this.phase.meteors){
      this.meteorTimer -= dt;
      if (this.meteorTimer<=0){ this.meteorTimer = 3.2; world.bossMeteor && world.bossMeteor(this); }
    }
    if (this.phase.chainLightning){
      this.lightningTimer -= dt;
      if (this.lightningTimer<=0){ this.lightningTimer = 2.6; world.bossLightning && world.bossLightning(this); }
    }
  }
  takeDamage(dmg){
    if (this.introT>0) return 0;
    this.hp -= dmg; this.flashT=0.06;
    if (this.hp<=0){ this.hp=0; this.dead=true; }
    return dmg;
  }
  draw(ctx){
    ctx.save(); ctx.translate(this.x,this.y);
    if (this.introT>0){ ctx.globalAlpha = Math.max(0,1-this.introT/2.2); }
    if (this.flashT>0){ ctx.filter='brightness(2.2)'; }
    drawBossBody(ctx, this.size, this.def.cfg, this.t);
    ctx.restore();
  }
}
