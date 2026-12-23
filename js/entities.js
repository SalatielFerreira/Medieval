'use strict';
// Entidades: movimento, IA das criaturas e desenho de personagens e animais.

function moveEnt(e, dx, dy) {
  const r = e.r * 0.8;
  let moved = false;
  if (dx) { const nx = e.x + dx; if (!World.blockedAt(nx, e.y, r, e.sailing) && !Arena.keepsOut(e, nx, e.y)) { e.x = nx; moved = true; } }
  if (dy) { const ny = e.y + dy; if (!World.blockedAt(e.x, ny, r, e.sailing) && !Arena.keepsOut(e, e.x, ny)) { e.y = ny; moved = true; } }
  return moved;
}

// grade de quem pode se amontoar (moradores, capangas, vigias e bichos de estimação), refeita uma vez por quadro
const _crowd = { t: -1, n: -1, map: new Map() };
function crowdGrid() {
  if (_crowd.t === G.realTime && _crowd.n === G.ents.length) return _crowd.map;
  const m = _crowd.map; m.clear(); _crowd.t = G.realTime; _crowd.n = G.ents.length;
  for (const o of G.ents) {
    if (o.dead || o.sleeping || !(o.kind === 'villager' || o.faction === 'pet' || o.kind === 'ally' || o.kind === 'sentry')) continue;
    const k = Math.floor(o.x / 32) * 100003 + Math.floor(o.y / 32), c = m.get(k);
    if (c) c.push(o); else m.set(k, [o]);
  }
  return m;
}
function freeSpotNear(px, py, radiusPx) {
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * radiusPx;
    const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d;
    if (!World.blockedAt(x, y, 9) && !Arena.zoneAt(x, y)) return { x, y };
  }
  // sem lugar livre por perto: procura mais longe antes de desistir
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, d = radiusPx + Math.random() * Math.max(64, radiusPx * 2);
    const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d;
    if (!World.blockedAt(x, y, 9) && !Arena.zoneAt(x, y)) return { x, y };
  }
  return { x: px, y: py };
}

// Facção efetiva: guardas de um reino governado pelo jogador ficam do lado do jogador.
function fac(e) {
  if (e === P) return 'player';
  if (e.faction === 'civ') return e.civ < 0 || G.civs[e.civ].ruler === 'player' ? 'player' : 'civ' + e.civ;
  return e.faction;
}

// animais que fogem de você (não atacam)
const PREY_FLEE = ['deer', 'fox', 'rabbit', 'goat', 'camel'];
const PREDATORS = ['wolf', 'bear', 'croc'];
// a quer atacar b?
function hostile(a, b) {
  if (a.faction === 'pet' || b.faction === 'pet' || a.kind === 'caravan') return false;
  // quem resistiu à prisão: os guardas daquele reino atacam
  if (a.kind === 'guard' && b === P && Crime.hunting(a.civ)) return true;
  if (b.kind === 'guard' && a === P && Crime.hunting(b.civ)) return true;
  // no campo de batalha: cada lado ataca o outro
  if (a.battle && a.battle === b.battle) return a.civ !== b.civ && a.dmg > 0;
  if (a.faction === 'rebel' || b.faction === 'rebel') return Families.rebelHostile(a, b);
  // campeão da arena só luta com o jogador; máquinas de cerco não atacam ninguém
  if (a.faction === 'arena') return b === P;
  if (b.faction === 'arena') return a === P;
  if (a.faction === 'engine') return false;
  if (b.faction === 'engine') return b.side === 'player' ? (a.kind === 'guard' && a.civ >= 0 && G.civs[a.civ].ruler !== 'player' && G.civs[a.civ].atWar) : fac(a) === 'player' && a !== P ? true : a === P;
  // guardas da coroa numa revolta atacam quem apoia os rebeldes
  if (a.tag && a.tag.startsWith('crw') && (b === P || fac(b) === 'player')) { const r = Families.revolt(+a.tag.slice(3)); if (r && !r.done && r.side === 'rebel') return true; }
  if (b.tag && b.tag.startsWith('crw') && fac(a) === 'player') { const r = Families.revolt(+b.tag.slice(3)); if (r && !r.done && r.side === 'rebel') return true; }
  if (a.angry) return b === P || fac(b) === 'player';
  if (b.angry && fac(a) === 'player') return true;
  // (os bandidos de um bando são pessoas hostis, mas brigam como bando: contra você, os guardas e os soldados)
  if (a.npc && a.npc.hostile && a.kind !== 'bandit') return b === P || (b.npc && b.npc.capanga);
  if (b.npc && b.npc.hostile && fac(a) === 'player') return true;
  // soldados de lados opostos numa batalha em campo aberto
  if (a.battle && a.battle === b.battle && a.civ !== b.civ) return true;
  const fa = fac(a), fb = fac(b);
  // os seus capangas defendem você dos moradores de um reino em guerra que estão atacando
  if (b.kind === 'villager' && fa === 'player' && a !== P && b.dmg > 0 && (b.target === P || (b.target && fac(b.target) === 'player'))) return true;
  // predadores (lobo, urso, crocodilo) atacam moradores e viajantes, podendo matá-los (não dentro dos lugares fechados)
  if (PREDATORS.includes(a.kind) && b.kind === 'villager' && b.npc && !b.placeNpc) return true;
  if (fa === fb || a.dmg <= 0 || b.kind === 'villager') return false;
  if (a.kind === 'boar') return a.provoked && fb === 'player';
  if (b.kind === 'deer' || b.kind === 'boar' || PREY_FLEE.includes(b.kind)) return false;
  if (fa === 'wild') return fb === 'player' || (!!a.raid && b.kind === 'guard');
  if (fa === 'bandit') return fb === 'player' || fb.startsWith('civ');
  if (fa.startsWith('civ')) {
    if (fb === 'bandit' || fb === 'wild') return true;
    if (fb === 'player') return G.civs[a.civ].atWar;
    if (fb.startsWith('civ') && b.kind === 'guard' && a.kind === 'guard') return Diplo.atWar(a.civ, b.civ);
    return false;
  }
  if (fa === 'player') {
    if (fb === 'bandit' || fb === 'wild') return true;
    if (fb.startsWith('civ')) return G.civs[b.civ].atWar;
  }
  return false;
}

// O jogador pode golpear esta criatura?
function canHit(e) {
  if (e.faction === 'pet' || e.faction === 'duelist') return false;
  if (e.kind === 'guard' && Crime.hunting(e.civ)) return true;
  if (e.faction === 'arena') return true;
  if (e.faction === 'engine') return e.side === 'enemy';
  if (e.faction === 'rebel') return true;
  if (e.tag && e.tag.startsWith('crw')) { const r = Families.revolt(+e.tag.slice(3)); if (r && !r.done && r.side === 'rebel') return true; }
  if (e.angry || e.hostileToPlayer) return true;
  if (e.npc && e.npc.hostile) return true;
  if (e.npc && Court.enemyPerson(e.npc)) return true;
  if (e.kind === 'villager' && (e.target === P || hostile(e, P))) return true; // quem ataca você (ex.: os moradores de um reino em guerra) pode levar o troco
  if (e.kind === 'villager') return false;
  const f = fac(e);
  if (f === 'player') return false;
  if (f.startsWith('civ')) return G.civs[e.civ].atWar;
  return true;
}

// dentro de um imóvel, quem está lá dentro e quem está do lado de fora não se enxergam (o cômodo é montado num pedaço
// de mar longe de tudo: um dragão que voa até lá não pode entrar na loja)
function roomSide(o) {
  const K = G.place && G.place.kind === 'room' && G.place.keep; if (!K) return 0;
  return o.x >= K.x0 * TILE && o.x < (K.x0 + K.w) * TILE && o.y >= K.y0 * TILE && o.y < (K.y0 + K.h) * TILE ? 1 : 2;
}
function findTarget(e) {
  let best = null, bd = (e.aggroOv || e.def.aggro || 6) * TILE;
  const side = roomSide(e);
  if (side) {
    if (side === 1 && hostile(e, P)) { const d = U.dist(e.x, e.y, P.x, P.y); if (d < bd) { bd = d; best = P; } }
    for (const c of G.ents) { if (c === e || c.dead || roomSide(c) !== side) continue; const d = U.dist(e.x, e.y, c.x, c.y); if (d < bd && hostile(e, c)) { bd = d; best = c; } }
    return best;
  }
  if (hostile(e, P)) { const d = U.dist(e.x, e.y, P.x, P.y); if (d < bd) { bd = d; best = P; } }
  for (const c of G.ents) {
    if (c === e || c.dead) continue;
    const d = U.dist(e.x, e.y, c.x, c.y);
    if (d < bd && hostile(e, c)) { bd = d; best = c; }
  }
  return best;
}

class Creature {
  constructor(kind, x, y, opts = {}) {
    const d = CREATURES[kind];
    this.kind = kind; this.def = d;
    this.x = x; this.y = y; this.r = d.r;
    const hostileKind = ['wolf', 'boar', 'bandit', 'guard', 'lord', 'skeleton', 'spider', 'bat', 'troll', 'skel_king', 'spider_queen', 'dragon'].includes(kind);
    this.maxHp = this.hp = Math.round(d.hp * (opts.mult || 1) * (hostileKind && G.diff ? DIFFICULTY[G.diff].hp : 1));
    this.dmg = Math.round(d.dmg * (opts.mult ? Math.sqrt(opts.mult) : 1));
    this.faction = d.faction;
    this.civ = opts.civ !== undefined ? opts.civ : -1;
    this.home = { x, y };
    this.leash = (opts.leash || 10) * TILE;
    this.tag = opts.tag || null;
    this.camp = opts.camp || null;
    this.archer = !!opts.archer;
    this.siegeOf = opts.siegeOf !== undefined ? opts.siegeOf : -1;
    this.npc = opts.npc || null;
    this.name = opts.name || (this.npc ? People.full(this.npc) : d.name);
    if (this.npc) {
      const n = this.npc;
      if (n.age < 14) { this.dmg = 0; this.maxHp = this.hp = 25; }
      if (n.rank === 'knight') { this.dmg = 14; this.maxHp = this.hp = 110; }
      if (n.capanga) { const st = People.capangaStats(n); this.dmg = st.dmg; this.maxHp = this.hp = st.hp; }
    }
    this.look = opts.look || {};
    this.target = null; this.provoked = false; this.returning = false;
    this.atkCd = 0; this.hurt = 0; this.scanT = Math.random() * 0.4; this.wt = 0; this.wx = x; this.wy = y;
    this.dir = 1; this.aim = 0; this.swing = 0; this.anim = Math.random() * 10; this.moving = false;
    this.stuckT = 0; this.sx = 0; this.sy = 0; this.dead = false;
  }

  moveToward(tx, ty, sp, dt) {
    const dx = tx - this.x, dy = ty - this.y;
    const L = Math.hypot(dx, dy);
    if (L < 2) return;
    let vx = dx / L * sp * dt, vy = dy / L * sp * dt;
    if (this.stuckT > 0) { this.stuckT -= dt; vx = this.sx * sp * dt; vy = this.sy * sp * dt; }
    const ox = this.x, oy = this.y;
    moveEnt(this, vx, vy);
    if (Math.abs(this.x - ox) + Math.abs(this.y - oy) < 0.3 * sp * dt && this.stuckT <= 0) {
      this.stuckT = 0.5;
      const a = Math.atan2(dy, dx) + (Math.random() < 0.5 ? 1.6 : -1.6);
      this.sx = Math.cos(a); this.sy = Math.sin(a);
    }
    this.moving = true;
    if (Math.abs(dx) > 1) this.dir = dx < 0 ? -1 : 1;
  }

  wander(dt, sp) {
    this.wt -= dt;
    if (this.wt <= 0) {
      this.wt = U.rnd(2, 5);
      if (Math.random() < 0.35) { this.wx = this.x; this.wy = this.y; }
      else {
        const a = Math.random() * Math.PI * 2, d = Math.random() * this.leash * 0.7;
        this.wx = this.home.x + Math.cos(a) * d; this.wy = this.home.y + Math.sin(a) * d;
      }
    }
    if (U.dist(this.x, this.y, this.wx, this.wy) > 6) this.moveToward(this.wx, this.wy, sp * 0.45, dt);
  }

  update(dt) {
    const d = this.def;
    if (this.inRoom) return; // está lá dentro do lugar onde o herói entrou (sai com ele pela porta)
    // dormindo em casa (rotina dos moradores): só espera o dia chegar
    if (this.sleeping) { Routine.update(this, dt, 0); return; }
    // acompanhando o jogador (mercador perdido)
    if (this.escort) {
      this.anim += dt; this.hurt -= dt; this.moving = false;
      const dp = U.dist(this.x, this.y, P.x, P.y);
      if (dp > 20 * TILE) { const s = freeSpotNear(P.x, P.y, 60); this.x = s.x; this.y = s.y; }
      else if (dp > 46) this.moveToward(P.x - P.dir * 30, P.y + 8, 125, dt);
      return;
    }
    if (this.kind === 'caravan') { this.anim += dt; this.hurt -= dt; Caravans.move(this, dt); return; }
    if ((this.kind === 'ally' && Places.room() && Places.room().lay !== 'throne') || (this.kind === 'dog' && G.place)) { this.anim += dt; this.moving = false; return; } // os capangas esperam do lado de fora
    if (this.faction === 'engine') { if (this.battleCat) War.catUpdate(this, dt); else Sieges.engineUpdate(this, dt); return; }
    if (this.follow) { if (this.follow.dead) this.follow = null; else { this.home.x = this.follow.x - 24; this.home.y = this.follow.y + 14; } }
    // capangas: a ordem do grupo e a postura de cada um decidem de que distância eles atacam
    if ((this.kind === 'ally' || this.kind === 'sentry') && this.npc) {
      const ord = G.order || 'follow', st = STANCES[this.npc.stance] || STANCES.normal;
      const base = this.kind === 'sentry' ? 11 : ord === 'attack' ? 15 : ord === 'hold' ? 7 : 8;
      this.aggroOv = Math.max(3, base + st.aggro);
    }
    // moradores e animais não ficam amontoados: afastam-se uns dos outros
    if (this.kind === 'villager' || this.faction === 'pet' || this.kind === 'ally' || this.kind === 'sentry') {
      // só olha quem está nas casas vizinhas da grade (antes comparava com todo mundo: lento numa vila cheia)
      const H = crowdGrid(), gx = Math.floor(this.x / 32), gy = Math.floor(this.y / 32);
      for (let j = gy - 1; j <= gy + 1; j++) for (let i = gx - 1; i <= gx + 1; i++) {
        const cell = H.get(i * 100003 + j); if (!cell) continue;
        for (const o of cell) {
          if (o === this || o.dead || o.sleeping || (o.kind !== this.kind && !(this.faction === 'pet' && o.faction === 'pet'))) continue;
          const dx = this.x - o.x, dy = this.y - o.y, dd = dx * dx + dy * dy;
          if (dd < 900 && dd > 0.01) { const L = Math.sqrt(dd); moveEnt(this, dx / L * 40 * dt, dy / L * 40 * dt); }
        }
      }
    }
    this.atkCd -= dt; this.hurt -= dt; this.scanT -= dt; this.anim += dt; this.swing = Math.max(0, this.swing - dt);
    this.moving = false;
    const sp = d.speed * World.speedAt(this.x, this.y) * (this.spMul || 1);
    if (this.placeNpc && this.kind === 'villager' && Places.npcUpdate(this, dt, sp) !== 'fight') return;

    if (PREY_FLEE.includes(this.kind)) {
      let th = null, td = 5 * TILE;
      const dp = U.dist(this.x, this.y, P.x, P.y); if (dp < td) { td = dp; th = P; }
      if (th) {
        const a = Math.atan2(this.y - th.y, this.x - th.x);
        this.moveToward(this.x + Math.cos(a) * 60, this.y + Math.sin(a) * 60, sp * 1.3, dt);
      } else this.wander(dt, sp);
      return;
    }

    if (this.scanT <= 0) {
      this.scanT = 0.35 + Math.random() * 0.2;
      if (this.dmg > 0 && !this.returning) { const t = findTarget(this); if (t) this.target = t; }
    }
    const tg = this.target;
    if (tg && (tg.dead || !hostile(this, tg) || U.dist(this.x, this.y, tg.x, tg.y) > ((d.aggro || 6) + 6) * TILE || (G.place && roomSide(this) !== roomSide(tg)))) this.target = null;

    if (this.target) {
      const t = this.target;
      const dd = U.dist(this.x, this.y, t.x, t.y);
      const reach = this.r + (t.r || 10) + 10 + (this.reach || 0); // a lança alcança mais longe
      if (this.archer && dd > 2.5 * TILE && dd < 8 * TILE) {
        if (this.atkCd <= 0) { this.atkCd = 1.8; this.swing = 0.25; Ranged.fire(this, Math.atan2(t.y - 14 - (this.y - 16), t.x - this.x), this.dmg * 0.8, 'arrow'); Sound.play('bow', { vol: 0.6 }); }
      } else if (dd > reach) this.moveToward(t.x, t.y, sp * 1.1, dt);
      else if (this.atkCd <= 0) { this.atkCd = 1.1; this.swing = 0.25; Game.damage(t, this.unit === 'spear' && t.mounted ? this.dmg * 2 : this.dmg, this); } // lanceiro derruba cavaleiro
      this.dir = t.x < this.x ? -1 : 1;
      this.aim = Math.atan2(t.y - this.y, t.x - this.x);
      if (this.kind === 'ally') {
        const ord = G.order || 'follow';
        if (ord === 'hold' && G.holdPos ? U.dist(this.x, this.y, G.holdPos.x, G.holdPos.y) > 9 * TILE : U.dist(this.x, this.y, P.x, P.y) > ((this.npc && STANCES[this.npc.stance] ? STANCES[this.npc.stance].chase : 11) + (ord === 'attack' ? 7 : 0)) * TILE) this.target = null;
      } else if (this.siegeOf < 0 && U.dist(this.x, this.y, this.home.x, this.home.y) > this.leash * 1.8) {
        this.target = null; this.returning = true;
      }
      return;
    }

    if (this.kind === 'ally') {
      const allies = Game.allies(), si = Math.max(0, allies.indexOf(this)), ring = si < 5 ? 0 : 1;
      const ang = (ring ? (si - 5) / Math.max(1, allies.length - 5) : si / Math.min(5, allies.length)) * Math.PI * 2 + 0.6 + ring * 0.6;
      const hold = G.order === 'hold' && G.holdPos;
      const bx = hold ? G.holdPos.x : P.x, by = hold ? G.holdPos.y : P.y;
      const fx = bx + Math.cos(ang) * (44 + ring * 34), fy = by + Math.sin(ang) * (30 + ring * 24);
      if (hold) { if (U.dist(this.x, this.y, fx, fy) > 18) this.moveToward(fx, fy, sp * 0.8, dt); return; }
      const dp = U.dist(this.x, this.y, P.x, P.y);
      if (dp > 22 * TILE) { const s = freeSpotNear(P.x, P.y, 60); this.x = s.x; this.y = s.y; }
      else if (U.dist(this.x, this.y, fx, fy) > 18) this.moveToward(fx, fy, sp * (dp > 5 * TILE ? 1.1 : 0.75), dt);
      return;
    }
    if (this.kind === 'villager' && this.npc && (Routine.update(this, dt, sp) || NPCWork.update(this, dt, sp))) return;
    if (this.returning) {
      this.moveToward(this.home.x, this.home.y, sp * 0.8, dt);
      if (U.dist(this.x, this.y, this.home.x, this.home.y) < 2 * TILE) this.returning = false;
      return;
    }
    this.wander(dt, sp);
  }

  draw(ctx, cx, cy) {
    if (this.sleeping || this.inRoom) return;
    const x = this.x - cx, y = this.y - cy;
    const hurt = this.hurt > 0;
    switch (this.kind) {
      case 'deer': case 'wolf': case 'boar': case 'fox': case 'rabbit': case 'goat': case 'bear': case 'moose': case 'camel': case 'croc': drawAnimal(ctx, x, y, this.kind, this.dir, this.moving, this.anim, hurt); break;
      case 'dog': drawAnimal(ctx, x, y, 'wolf', this.dir, this.moving, this.anim, hurt); ctx.fillStyle = '#c8302a'; ctx.fillRect(Math.round(x + this.dir * 6) - 3, Math.round(y) - 15, 6, 2); break; // cão de guarda (coleira vermelha)
      case 'spider': drawSpider(ctx, x, y, 1, this.anim, hurt, '#2a2028'); break;
      case 'chicken': case 'cow': case 'sheep': drawFarmAnimal(ctx, x, y, this.kind, this.dir, this.moving, this.anim); break;
      case 'caravan': drawCaravan(ctx, x, y, this.dir, this.anim, this.moving, this.car && this.car.owner === 'player' ? PLAYER_COLOR : Game.civColor(this.civ), hurt); break;
      case 'ram_e': case 'catapult_e': drawEngine(ctx, x, y, this.kind, this.dir, this.anim, this.moving, hurt, this.swing, this.side); break;
      case 'champion':
        drawHuman(ctx, x, y, { scale: 1.12, body: this.body || '#7a1f2a', legs: '#2a2420', hair: '#2a1a12', armor: '#c8a040', helmet: '#d8b860', weapon: '#d8d8e0', wlen: 20, shield: '#8a1a1a',
          aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        break;
      case 'spider_queen': drawSpider(ctx, x, y, 2.1, this.anim, hurt, '#4a1f5a'); break;
      case 'bat': drawBat(ctx, x, y, this.anim, hurt); break;
      case 'dragon': drawDragon(ctx, x, y, this.dir, this.anim, hurt); break;
      case 'skeleton': case 'skel_king':
        drawHuman(ctx, x, y, { scale: this.kind === 'skel_king' ? 1.5 : 1, body: '#d8d4c8', legs: '#c8c4b8', skin: '#e8e4d8', hair: '#e8e4d8', crown: this.kind === 'skel_king',
          cape: this.kind === 'skel_king' ? '#4a1f5a' : null, weapon: this.archer ? '#8b5a2b' : '#9a9a9a', wlen: this.archer ? 10 : 18, aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        break;
      case 'troll':
        drawHuman(ctx, x, y, { scale: 1.9, body: '#5a6a3a', legs: '#3a4a2a', skin: '#7a8a5a', hair: '#3a4a2a', weapon: '#6a5a3a', wlen: 22, aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        break;
      case 'rebel':
        drawHuman(ctx, x, y, { body: this.famColor || '#7a3a2a', legs: '#2a2420', hair: '#2a1a12', cap: '#3a2a1a', armor: '#6a6a70', weapon: this.archer ? '#8b5a2b' : '#a0a0a8', wlen: this.archer ? 10 : 17,
          aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        break;
      case 'bandit':
        drawHuman(ctx, x, y, { body: '#3b2b2b', legs: '#2a1f1a', hair: this.npc ? this.npc.hair : '#1a1a1a', skin: this.npc ? this.npc.skin : undefined, fem: !!(this.npc && this.npc.sex === 'f'), hood: '#4a1f1f', weapon: '#9a9a9a', wlen: 16, aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        break;
      case 'guard': {
        const col = Game.civColor(this.civ);
        // cavaleiro montado (campo de batalha)
        if (this.mounted) { drawHorse(ctx, x, y, this.dir, this.anim, this.moving, '#5a3a22', false); drawHuman(ctx, x - this.dir * 2, y - 17, { body: col, legs: '#3a3a40', ...Armor.look(this.civ, 0.12), weapon: '#cfd6dd', wlen: 24, shield: col, seated: true, aim: this.aim, swing: this.swing, dir: this.dir, moving: false, anim: this.anim, hurt }); break; }
        const u = this.unit, base = { body: col, legs: '#3a3a40', ...Armor.look(this.civ), weapon: '#cfd6dd', wlen: 20, shield: col, skin: this.npc ? this.npc.skin : undefined, fem: this.npc && this.npc.sex === 'f', aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt };
        // lanceiro: lança comprida, sem escudo; escudeiro: escudo grande à frente do corpo
        if (u === 'spear') Object.assign(base, { weapon: '#b8bcc4', wlen: 36, shield: undefined, helmet: shd(base.helmet, -0.14) });
        if (u === 'shield') Object.assign(base, { wlen: 14, helmet: shd(base.helmet, 0.14), armor: shd(base.armor, 0.1) });
        drawHuman(ctx, x, y, base);
        if (u === 'shield') {
          const sx = x + this.dir * 8 - 6, sy = y - 27;
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx - 1, sy - 1, 13, 23);
          ctx.fillStyle = col; ctx.fillRect(sx, sy, 11, 21); ctx.fillStyle = U.shade(col, 0.25); ctx.fillRect(sx + 1, sy + 1, 9, 2);
          ctx.fillStyle = '#d8b860'; ctx.fillRect(sx + 4, sy + 7, 3, 7); ctx.fillRect(sx + 2, sy + 9, 7, 3);
        }
        break;
      }
      case 'lord': {
        const col = Game.civColor(this.civ);
        const lk = this.npc ? People.look(this.npc) : {};
        drawHuman(ctx, x, y, { scale: 1.3, body: col, legs: '#2a2a30', cape: U.shade(col, -0.2), crown: true, armor: '#d9dee3', weapon: '#ffd54a', wlen: 24,
          hair: lk.hair, hairStyle: lk.hairStyle, beard: lk.beard, beardStyle: lk.beardStyle, skirt: lk.skirt, skin: lk.skin, aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        break;
      }
      case 'villager': case 'ally': case 'sentry': {
        // moradores com cavalo e capangas montados (Equipar → Cavalo): fora dos imóveis andam a cavalo
        const capH = this.kind === 'ally' && this.npc && this.npc.capanga && this.npc.horse;
        if (this.npc && this.npc.horse && (this.kind === 'villager' || capH) && !G.place && !this.still && !this.sleeping) {
          if (!this._hs) { this._hs = 1; this._hsMul = capH && typeof CapMount !== 'undefined' ? CapMount.speed(this.npc) : 1.35; this.spMul = (this.spMul || 1) * this._hsMul; }
          const lk = People.look(this.npc);
          drawHorse(ctx, x, y, this.dir, this.anim, this.moving, this.npc.horse, false);
          drawHuman(ctx, x - this.dir * 2, y - 17, Object.assign(lk, { seated: true, aim: this.aim, swing: this.swing, dir: this.dir, moving: false, anim: this.anim, hurt }));
        } else if (this.npc) {
          const lk = People.look(this.npc);
          if (this.npc.capanga && !this.npc.equip.torso) lk.body = PLAYER_COLOR;
          // civis trabalhando: machado, picareta ou as mãos, e a carga nas costas
          const wt = this.kind === 'villager' ? NPCWork.toolOf(this) : null;
          const work = wt ? { weapon: '#7a5230', wlen: 12, tool: wt, toolCol: '#9a9a9a' } : {};
          drawHuman(ctx, x, y, Object.assign(lk, work, { aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt }));
          if (this.work && this.work.carry) { ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ITEMS[this.work.carry.k].icon, x - this.dir * 9, y - 30); }
        } else {
          drawHuman(ctx, x, y, { body: PLAYER_COLOR, legs: '#3a3a40', helmet: '#9aa0a8', armor: '#8d949c', weapon: '#cfd6dd', wlen: 20, shield: '#a8791a', aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt });
        }
        break;
      }
    }
    if ((this.hp < this.maxHp || this.kind === 'lord') && !this.def.boss && this.faction !== 'pet') {
      const bw = this.kind === 'lord' ? 50 : 26;
      const top = this.kind === 'lord' ? 52 : 42;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - bw / 2 - 1, y - top - 1, bw + 2, 5);
      ctx.fillStyle = fac(this) === 'player' ? '#5fd35f' : '#e04848';
      ctx.fillRect(x - bw / 2, y - top, bw * Math.max(0, this.hp / this.maxHp), 3);
    }
    if (this.kind === 'lord') {
      ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(this.name, x + 1, y - 57);
      ctx.fillStyle = '#ffd54a'; ctx.fillText(this.name, x, y - 58);
      ctx.textAlign = 'left';
    }
  }
}

// ------------------------------------------------------------------ desenho
// ---------------------------------------------------------------- desenho das pessoas e dos animais
// Formas arredondadas com luz e sombra (lado da frente mais claro, lado de trás mais escuro), rosto com
// olhos, sobrancelhas, nariz e boca, cabelo com volume, roupas com cinto e dobras, e animais com anatomia
// (pescoço, patas com juntas, focinho, orelhas e cauda). Tudo é desenhado olhando para +x e espelhado.
const SHADE_CACHE = new Map();
function shd(c, k) { const key = c + '|' + k; let v = SHADE_CACHE.get(key); if (v === undefined) { v = U.shade(c, k); if (SHADE_CACHE.size > 4000) SHADE_CACHE.clear(); SHADE_CACHE.set(key, v); } return v; }
function rrPath(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function rr(ctx, x, y, w, h, r, col) { ctx.fillStyle = col; rrPath(ctx, x, y, w, h, r); ctx.fill(); }
function ell(ctx, x, y, rx, ry, col, rot) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); ctx.fill(); }
// sombra no chão já pronta (uma imagem pequena por tamanho e zoom), em vez de duas elipses desenhadas a cada quadro
const GROUND_SHADOW = new Map();
function groundShadow(ctx, rx, ry, a, rx2, ry2, a2, res) {
  if (!res) { const tf = ctx.getTransform(); res = Math.max(1, Math.min(10, Math.round(Math.hypot(tf.a, tf.b) * 2) / 2)); }
  const key = rx + "|" + ry + "|" + a + "|" + (rx2 || 0) + "|" + (ry2 || 0) + "|" + (a2 || 0) + "|" + res;
  let c = GROUND_SHADOW.get(key);
  if (!c) {
    c = document.createElement("canvas"); c.width = Math.ceil((rx * 2 + 2) * res); c.height = Math.ceil((ry * 2 + 2) * res);
    const g = c.getContext("2d"); g.scale(res, res); g.translate(rx + 1, ry + 1);
    ell(g, 0, 0, rx, ry, "rgba(0,0,0," + a + ")"); if (rx2) ell(g, 0, 0, rx2, ry2, "rgba(0,0,0," + a2 + ")");
    if (GROUND_SHADOW.size > 300) GROUND_SHADOW.clear(); GROUND_SHADOW.set(key, c);
  }
  ctx.drawImage(c, -rx - 1, -ry - 1, c.width / res, c.height / res);
}
function poly(ctx, pts, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
function limb(ctx, x1, y1, x2, y2, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function limb2(ctx, x1, y1, x2, y2, x3, y3, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke(); }

// corpo da pessoa (tudo menos a arma e a sombra), já na origem: pés em (0, 0), olhando para +x e espelhado por dir.
// Rosto com íris, pálpebra, cílios e lábios; cabelo e barba com volume e mechas; roupas com gola, cadarço, barra,
// punhos e algibeira; armadura com cota de malha; botas com cano dobrado.
function humanBody(ctx, o, dir, t) {
  const hurt = o.hurt, fem = !!(o.fem || o.skirt);
  const C = c => hurt ? '#ff8a8a' : c, S = (c, k) => shd(C(c), k);
  const step = o.moving ? Math.sin(t * 12) : 0;
  const bob = o.moving ? -Math.abs(Math.sin(t * 12)) * 1.1 : Math.sin(t * 2.2) * 0.3;
  const body = o.body || '#7a6a50', legs = o.legs || '#3b2a1a', skin = o.skin || '#f0c896', hair = o.hair || '#5a3a1a';
  const sleeve = o.armor || body, holding = !!(o.weapon || o.swing > 0 || o.rod);
  const trim = S(body, fem ? 0.3 : -0.34), hc = C(hair), hd = shd(hc, -0.22), hl = shd(hc, 0.26);
  const seed = ((hair + skin).split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0);
  const eyeCol = ['#5a3a20', '#3a5a8a', '#4a7a3a', '#6a4a2a', '#2a2a2a'][seed % 5];

  ctx.save(); ctx.scale(dir, 1);
  // ---- capa (atrás de tudo), com forro e broche
  if (o.cape) {
    const sw = o.moving ? Math.sin(t * 12) * 1.2 : 0;
    poly(ctx, [-6, -23 + bob, 5, -23 + bob, 6 - sw, -3, -2 - sw, -1.5, -10 - sw, -3], S(o.cape, -0.18));
    poly(ctx, [-6, -23 + bob, 2, -23 + bob, -1 - sw, -3, -10 - sw, -3.5], C(o.cape));
    limb(ctx, -8 - sw, -10, -9.5 - sw, -4, 0.8, S(o.cape, -0.32)); limb(ctx, -4.5 - sw, -12, -5.4 - sw, -3.5, 0.7, S(o.cape, 0.14));
    ctx.fillStyle = S(o.cape, -0.4); ctx.fillRect(-10 - sw, -3.6, 9, 0.8);
  }
  // ---- escudo nas costas
  if (o.shield && !o.shieldUp) {
    poly(ctx, [-11.5, -22 + bob, -4.5, -22 + bob, -4.5, -15 + bob, -8, -9.5 + bob, -11.5, -15 + bob], S(o.shield, -0.4));
    poly(ctx, [-10.8, -21.2 + bob, -5.2, -21.2 + bob, -5.2, -15.3 + bob, -8, -10.8 + bob, -10.8, -15.3 + bob], C(o.shield));
    limb(ctx, -10.2, -20.4 + bob, -5.8, -20.4 + bob, 0.6, S(o.shield, 0.25));
    ell(ctx, -8, -16.5 + bob, 1.3, 1.3, S(o.shield, 0.35));
  }
  // ---- braço de trás (manga, punho e mão)
  const bArm = o.moving ? Math.sin(t * 12 + Math.PI) * 0.55 : 0.12;
  const bhx = -3.6 + Math.sin(bArm) * 5, bhy = -21 + bob + Math.cos(bArm) * 7;
  limb(ctx, -3.6, -21 + bob, bhx, bhy, 3.4, S(sleeve, -0.25));
  limb(ctx, -3.6 + (bhx + 3.6) * 0.78, -21 + bob + (bhy + 21 - bob) * 0.78, bhx, bhy - 0.4, 3.6, o.armor ? S(o.armor, -0.1) : S(sleeve, -0.34));
  ell(ctx, bhx, bhy + 0.7, 1.4, 1.5, S(skin, -0.18));
  // ---- pernas, joelhos e botas
  if (o.seated) {
    limb2(ctx, -2, -10, 6, -10, 6.5, -2, 4.2, S(legs, -0.15));
    limb2(ctx, 1, -10, 8, -10, 8.5, -2, 4.2, C(legs));
    rr(ctx, 6.5, -3, 4.6, 2.6, 1.2, C(o.boots || '#3b2a1e'));
  } else {
    const lift = k => Math.max(0, k) * 1.6;
    const bx = -1.6 - step * 2.2, fx = 1.4 + step * 2.2;
    rr(ctx, bx - 2.1, -10.5, 4.2, 10.5 - lift(-step), 1.6, S(legs, -0.22));
    rr(ctx, fx - 2.1, -10.5, 4.2, 10.5 - lift(step), 1.6, C(legs));
    rr(ctx, fx + 0.6, -10, 1.2, 8.5 - lift(step), 0.6, S(legs, 0.14));
    ell(ctx, fx + 0.4, -5.6 - lift(step) * 0.5, 1.4, 0.7, S(legs, -0.12));   // dobra do joelho
    const shoe = C(o.boots || '#3b2a1e'), bh = o.boots ? 5 : 2.8;
    for (const [lx, l, front] of [[bx, lift(-step), false], [fx, lift(step), true]]) {
      const sc = front ? shoe : shd(shoe, -0.18);
      rr(ctx, lx - 2.4, -bh - l, 5.8, bh, 1.2, sc);
      rr(ctx, lx + 1.6, -2.4 - l, 2.4, 2.4, 1.1, sc);                          // bico
      if (o.boots) { ctx.fillStyle = shd(sc, 0.22); ctx.fillRect(lx - 2.4, -bh - l, 5.8, 1.2); }   // cano dobrado
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(lx - 2.4, -0.9 - l, 6.4, 0.9);              // sola
      if (front) { ctx.fillStyle = shd(sc, 0.3); ctx.fillRect(lx + 0.4, -bh - l + (o.boots ? 1.6 : 0.4), 0.8, 0.6); }
    }
  }
  ctx.translate(0, bob);
  // ---- saia (vestido) ou aba da túnica
  if (o.skirt) {
    const sw = o.moving ? Math.sin(t * 12) * 0.9 : 0, hem = -1.6 - bob;
    const sk = () => { ctx.beginPath(); ctx.moveTo(-5.4, -12.6); ctx.lineTo(5.8, -12.6); ctx.quadraticCurveTo(8.6 + sw, -6, 9.2 + sw, hem);
      ctx.quadraticCurveTo(7, hem + 0.9, 4.6, hem); ctx.quadraticCurveTo(2.2, hem + 0.9, 0, hem); ctx.quadraticCurveTo(-2.4, hem + 0.9, -4.6, hem); ctx.quadraticCurveTo(-7, hem + 0.9, -9 + sw, hem);
      ctx.quadraticCurveTo(-8.4 + sw, -6, -5.4, -12.6); ctx.closePath(); };
    ctx.fillStyle = S(body, -0.05); sk(); ctx.fill();
    ctx.save(); sk(); ctx.clip();
    ctx.fillStyle = S(body, -0.2); ctx.beginPath(); ctx.moveTo(-5.4, -12.6); ctx.lineTo(-2.4, -12.6); ctx.lineTo(-3.4 + sw, hem + 1); ctx.lineTo(-10, hem + 1); ctx.closePath(); ctx.fill();
    for (const [x1, x2, k] of [[-0.6, -1.2, -0.24], [2.4, 3.4, -0.2], [4.8, 6.8, 0.14], [1, 1.2, 0.1]]) limb(ctx, x1, -11.8, x2 + sw, hem, 0.7, S(body, k));
    ctx.fillStyle = trim; ctx.fillRect(-10, hem - 1.7, 20, 1.1);
    ctx.fillStyle = shd(trim, 0.25); for (let x = -8; x < 8; x += 2.4) ctx.fillRect(x + sw * 0.5, hem - 1.5, 0.7, 0.7);
    ctx.restore();
  } else if (!o.seated) {
    poly(ctx, [-6.6, -12.2, 6.6, -12.2, 7.3, -6.4, -7.3, -6.4], S(body, -0.06));
    poly(ctx, [-6.6, -12.2, -3, -12.2, -3.4, -6.4, -7.3, -6.4], S(body, -0.2));
    ctx.fillStyle = trim; ctx.fillRect(-7.3, -7.4, 14.6, 1);
    limb(ctx, 1.2, -10.6, 1.4, -6.6, 0.6, S(body, -0.28));                     // abertura da túnica
  }
  // ---- tronco: luz, sombra, gola, cadarço e dobras
  if (fem) {
    // corpete justo: ombros estreitos, busto e cintura marcada
    const tp = () => { ctx.beginPath(); ctx.moveTo(-5.4, -23.8); ctx.quadraticCurveTo(-6.4, -23.6, -6.1, -21.2); ctx.quadraticCurveTo(-6.2, -17.4, -4.6, -14.6); ctx.lineTo(-5.4, -11.4);
      ctx.lineTo(5.8, -11.4); ctx.lineTo(4.9, -14.6); ctx.quadraticCurveTo(7.2, -16.8, 6.6, -20.6); ctx.quadraticCurveTo(6.6, -23.6, 5.4, -23.8); ctx.closePath(); };
    ctx.fillStyle = C(body); tp(); ctx.fill();
    ctx.save(); tp(); ctx.clip();
    ctx.fillStyle = S(body, -0.2); ctx.fillRect(-7, -24.5, 4, 14);
    ell(ctx, 3.4, -18.6, 3.4, 1.1, S(body, -0.2));                               // sombra sob o busto
    ell(ctx, 3.6, -20, 2.8, 1.9, S(body, 0.1)); ell(ctx, 4.6, -20.6, 1.1, 0.7, S(body, 0.24));
    ctx.fillStyle = S(body, -0.14); ctx.fillRect(-6, -15.6, 13, 0.6);              // costura da cintura
    ctx.restore();
  } else {
    rr(ctx, -7, -23.8, 14, 14.2, 3.2, C(body));
    rr(ctx, -7, -23.8, 4.4, 14.2, 3, S(body, -0.2));
    rr(ctx, 3.6, -22.4, 2.2, 11, 1.1, S(body, 0.16));
    limb(ctx, -0.8, -19, -0.2, -13.4, 0.6, S(body, -0.16)); limb(ctx, 3, -15.8, 4.6, -13.6, 0.5, S(body, -0.14));
  }
  if (fem) {
    rr(ctx, -0.8, -23.8, 5.6, 2.8, 1.3, S(skin, -0.04));                       // decote redondo
    ctx.fillStyle = trim; ctx.fillRect(-1, -21.4, 6, 0.8);
    ctx.strokeStyle = S(body, -0.22); ctx.lineWidth = 0.3; ctx.beginPath();     // cadarço do corpete
    for (let y = -20.2; y < -15.5; y += 1.6) { ctx.moveTo(0.8, y); ctx.lineTo(2.8, y + 1.2); ctx.moveTo(2.8, y); ctx.lineTo(0.8, y + 1.2); }
    ctx.stroke();
  } else {
    poly(ctx, [0, -23.6, 4.2, -23.6, 2, -20.2], S(skin, -0.05));               // decote em V
    limb(ctx, 0, -23.4, 2, -20.2, 0.7, trim); limb(ctx, 4.2, -23.4, 2, -20.2, 0.7, trim);
    ctx.strokeStyle = S(body, -0.24); ctx.lineWidth = 0.3; ctx.beginPath();
    for (let y = -19.6; y < -17; y += 1.4) { ctx.moveTo(1.2, y); ctx.lineTo(2.8, y + 1); ctx.moveTo(2.8, y); ctx.lineTo(1.2, y + 1); }
    ctx.stroke();
  }
  ctx.fillStyle = shd(trim, -0.1); ctx.fillRect(-6, -23.9, 6, 0.9);            // gola atrás
  // cinto com fivela e algibeira
  if (fem && !o.armor) {
    const sash = S(body, 0.34);
    ctx.fillStyle = sash; ctx.fillRect(-5.2, -13.4, 11, 1.6); ctx.fillStyle = shd(sash, -0.2); ctx.fillRect(-5.2, -12.2, 11, 0.4);
    ell(ctx, -5.2, -12.8, 1.3, 0.9, sash); limb(ctx, -5.6, -12.4, -6.6, -10.4, 0.8, sash); limb(ctx, -5, -12.4, -5.4, -10.8, 0.7, shd(sash, -0.15));   // laço nas costas
  } else {
    ctx.fillStyle = C('#4a3020'); ctx.fillRect(-6.6, -12.9, 13.2, 2);
    ctx.fillStyle = C('#6a4a2a'); ctx.fillRect(-6.6, -12.9, 13.2, 0.5);
    rr(ctx, -6.4, -12.4, 3, 3.6, 0.9, C('#6a4428')); ctx.fillStyle = C('#4a2e16'); ctx.fillRect(-6.4, -12.4, 3, 0.9);
    ctx.fillStyle = C('#d8b25a'); ctx.fillRect(2.2, -13.2, 2.2, 2.6); ctx.fillStyle = C('#8a6a2a'); ctx.fillRect(2.8, -12.6, 1, 1.4);
  }
  if (o.armor && Armor.torso(ctx, o, C, S)) {   // a armadura da cultura (js/armaduras.js)
    if (o.crest) { ctx.fillStyle = S(o.crest, -0.35); ctx.fillRect(-1.3, -22.4, 3, 8.6); ctx.fillRect(-3.8, -20.2, 8, 2.8); ctx.fillStyle = C(o.crest); ctx.fillRect(-0.9, -22, 2.2, 7.8); ctx.fillRect(-3.4, -19.8, 7.2, 2); }
  } else if (o.armor) {
    const a = o.armor;
    // cota de malha por baixo, aparecendo na cintura
    rr(ctx, -6.8, -13.4, 13.6, 4.8, 1.4, S(a, -0.18));
    ctx.fillStyle = S(a, 0.18); for (let y = -13; y < -9; y += 1.2) for (let x = -6.4 + ((y * 10) % 2 ? 0.6 : 0); x < 6.6; x += 1.3) ctx.fillRect(x, y, 0.6, 0.6);
    rr(ctx, -6.6, -23.6, 13.2, 10.6, 3.2, C(a));
    rr(ctx, -6.6, -23.6, 4, 10.6, 3, S(a, -0.22));
    rr(ctx, 1.6, -22.6, 3.2, 7.4, 1.6, S(a, 0.3));
    limb(ctx, 0.4, -22.8, 0.6, -14.2, 0.6, S(a, -0.3));                         // aresta do peitoral
    ctx.fillStyle = S(a, -0.35); ctx.fillRect(-6.4, -13.6, 12.8, 0.9);
    ctx.fillStyle = S(a, 0.45); for (const [rx, ry] of [[-4.5, -21.5], [4.5, -21.5], [-4.5, -15], [4.5, -15]]) ctx.fillRect(rx, ry, 0.9, 0.9);
    ell(ctx, -5.2, -22.6, 3.2, 2.3, S(a, -0.2)); ell(ctx, 4.8, -22.6, 3.3, 2.5, S(a, 0.06)); ell(ctx, 5.2, -23.6, 1.2, 0.55, S(a, 0.32));
    limb(ctx, 2, -21.4, 7.6, -21.4, 0.5, S(a, -0.25));                          // lâmina da ombreira
    if (o.crest) { ctx.fillStyle = S(o.crest, -0.35); ctx.fillRect(-1.3, -22.4, 3, 8.6); ctx.fillRect(-3.8, -20.2, 8, 2.8); ctx.fillStyle = C(o.crest); ctx.fillRect(-0.9, -22, 2.2, 7.8); ctx.fillRect(-3.4, -19.8, 7.2, 2); } // o símbolo da sociedade no peito
  }
  // ---- roupa do ofício (por cima da roupa comum)
  if (o.outfit && !o.armor) {
    const of = o.outfit, low = o.skirt ? -2.4 : -5.2;
    if (of === 'apron_leather' || of === 'apron_white') {
      const ap = of === 'apron_white' ? C('#efe9dc') : C('#6a4428'), apd = shd(ap, -0.18);
      ctx.fillStyle = ap; ctx.beginPath(); ctx.moveTo(-1.6, -21.4); ctx.lineTo(5.6, -21.4); ctx.lineTo(6.6, low); ctx.lineTo(-2.8, low); ctx.closePath(); ctx.fill();
      ctx.fillStyle = apd; ctx.fillRect(-2.8, low - 0.8, 9.4, 0.8); ctx.fillRect(-1.6, -14.2, 7.4, 0.5);
      rr(ctx, 0.6, -12.4, 3.6, 2.6, 0.5, apd);                                                          // bolso
      limb(ctx, -1.2, -21.4, -0.2, -24.2, 0.5, apd); limb(ctx, 5.2, -21.4, 4.2, -24.2, 0.5, apd);      // alças
      if (of === 'apron_white') { ctx.fillStyle = 'rgba(200,190,170,0.5)'; ctx.fillRect(2.6, -9, 1.2, 1); ctx.fillRect(0, -17, 0.9, 0.8); }   // manchas de farinha
      else { ctx.fillStyle = shd(ap, 0.18); ctx.fillRect(-1.2, -21, 6.4, 0.5); }
    }
    if (of === 'robe') {
      const rb = C(o.body || '#2a2a34');
      ctx.fillStyle = rb; ctx.beginPath(); ctx.moveTo(-6.4, -13); ctx.lineTo(6.8, -13); ctx.quadraticCurveTo(8, -6, 8.4, -1.2); ctx.lineTo(-8, -1.2); ctx.quadraticCurveTo(-7.4, -6, -6.4, -13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shd(rb, -0.25); ctx.fillRect(-8, -1.8, 16.4, 0.7); for (const x of [-3, 1.6, 5]) limb(ctx, x, -12, x + 0.4, -1.6, 0.5, shd(rb, -0.2));
      rr(ctx, -1.6, -24.6, 6.4, 1.8, 0.8, C('#f2efe6'));                                                // gola branca
      ctx.fillStyle = C('#d8b860'); ctx.fillRect(1.7, -21.6, 0.6, 3.2); ctx.fillRect(1, -20.8, 2, 0.6);  // cruz
    }
    if (of === 'coat') {
      const ct = C(o.body || '#6d7f4a'), gold = C('#d8b860');
      ctx.fillStyle = shd(ct, -0.12); ctx.beginPath(); ctx.moveTo(-6.6, -12.8); ctx.lineTo(6.8, -12.8); ctx.lineTo(7.6, -5.4); ctx.lineTo(-7.4, -5.4); ctx.closePath(); ctx.fill();   // abas do casaco
      limb(ctx, 1.4, -23.4, 1.6, -5.6, 0.7, gold);                                                       // debrum
      for (const y of [-20.4, -17.6, -14.8]) ell(ctx, 2.6, y, 0.55, 0.55, gold);                        // botões
      poly(ctx, [-0.6, -23.8, 3.6, -23.8, 1.6, -20.4], shd(ct, 0.2));                                    // lapela
    }
    if (of === 'noble') {
      const gold = C('#e8c050');
      ctx.strokeStyle = gold; ctx.lineWidth = 0.45; ctx.beginPath();
      for (const d of [-1, 1]) { ctx.moveTo(0.4, -22.6); ctx.quadraticCurveTo(2 + d * 2.4, -19, 0.8, -15.4); }
      ctx.stroke(); ctx.fillStyle = gold; ctx.fillRect(-6, -23.9, 12, 0.7);
      ell(ctx, 2, -19.6, 0.8, 0.8, C('#c03040')); ell(ctx, 1.8, -19.9, 0.25, 0.25, 'rgba(255,255,255,0.8)');   // joia
      for (let x = -5.6; x < 6; x += 1.6) ctx.fillRect(x, -13.6, 0.8, 0.5);                            // bordado no cinto
    }
    if (of === 'sailor') { ctx.fillStyle = 'rgba(240,240,240,0.85)'; for (let y = -22.4; y < -13; y += 2) ctx.fillRect(-5.8, y, 12, 0.7); rr(ctx, 0.2, -24.2, 4.4, 1.6, 0.6, C('#2a3a6a')); }
    if (of === 'fur') {
      const fu = C('#8a6a4a'), fl = C('#c8b8a0');
      for (const [x, y] of [[-5.6, -23], [-3.8, -23.6], [4.6, -23.4], [6, -22.6]]) ell(ctx, x, y, 1.5, 1.1, fu);
      for (let x = -6; x < 7; x += 1.6) ell(ctx, x, -12.6, 1, 0.8, x % 3 ? fu : fl);
      ctx.fillStyle = shd(fu, -0.25); ctx.fillRect(-2, -22, 0.8, 8);
    }
    if (of === 'patched') {
      rr(ctx, -4.6, -18.6, 2.6, 2.4, 0.4, S(o.body || '#8a6d4a', 0.18)); ctx.fillStyle = S(o.body || '#8a6d4a', -0.35); ctx.fillRect(-4.6, -18.6, 2.6, 0.3); ctx.fillRect(-4.6, -16.5, 2.6, 0.3);
      rr(ctx, 3.2, -9.8, 2.4, 2, 0.4, S(o.body || '#8a6d4a', -0.2));
    }
    if (of === 'scholar') { rr(ctx, -1.4, -24.6, 6, 1.6, 0.7, C('#f2efe6')); ctx.fillStyle = C('#3a2a1a'); ctx.fillRect(4.4, -15, 1.6, 2.4); ctx.fillStyle = C('#efe9dc'); ctx.fillRect(4.6, -14.8, 1.2, 0.5); }   // gola e livro
  }
  // ---- pescoço
  rr(ctx, -1.4, -25.5, 3.4, 3, 1, S(skin, -0.16));
  ell(ctx, 0.4, -23.6, 1.8, 0.6, S(skin, -0.25));
  // ---- cabelo de trás (antes da cabeça)
  const hs = o.hairStyle || 'short', bareHead = !o.hood && !o.helmet;
  const strand = (x1, y1, x2, y2, c, w) => limb(ctx, x1, y1, x2, y2, w || 0.5, c);
  if (bareHead && !o.cap) {
    if (hs === 'long') {
      rr(ctx, -6.2, -34.8, 7.8, 15.6, 3.4, hd); rr(ctx, -5.6, -34, 6.4, 14, 3, hc);
      for (const x of [-4.6, -2.8, -1]) strand(x, -31, x - 0.4, -21.6, hd, 0.5);
      strand(-3.6, -32, -4, -24, hl, 0.45);
      poly(ctx, [-6, -21.4, -4.6, -19.4, -3.4, -21, -2, -19.2, -0.6, -21.2, 1.2, -20.4, 1.2, -22, -6, -22], hc);   // pontas desfiadas
    }
    if (hs === 'braids') for (const bx of [-5.8, -2.8]) {
      rr(ctx, bx, -31.4, 2.6, 14, 1.3, hd);
      for (let k = -30.4; k < -18.4; k += 2.2) { ell(ctx, bx + 1.3, k + 0.8, 1.4, 1.1, hc); strand(bx + 0.5, k + 0.3, bx + 2, k + 1.4, hl, 0.4); }
      rr(ctx, bx + 0.4, -18.6, 1.8, 1, 0.4, C('#b03040'));
    }
    if (hs === 'ponytail') {
      const sw = o.moving ? Math.sin(t * 12) * 1.1 : 0;
      ctx.fillStyle = hd; ctx.beginPath(); ctx.moveTo(-5, -33); ctx.quadraticCurveTo(-10 - sw, -30, -8.4 - sw, -21.4); ctx.lineTo(-6.4 - sw, -21.8); ctx.quadraticCurveTo(-7.4, -28, -4, -31); ctx.fill();
      strand(-6.4, -30, -7.6 - sw, -23, hl, 0.45);
      rr(ctx, -6.4, -32.6, 2.2, 1.6, 0.6, C('#8a2a2a'));
    }
    if (hs === 'curly') { ell(ctx, -0.6, -31, 7.2, 6.4, hd); for (const [cx, cy] of [[-5.6, -28], [-5.8, -32], [-3.8, -35]]) ell(ctx, cx, cy, 2.4, 2.4, hc); }
    if (hs === 'wavy') {   // longo ondulado, até o meio das costas
      const sw = o.moving ? Math.sin(t * 12) * 0.6 : 0;
      ctx.fillStyle = hd; ctx.beginPath(); ctx.moveTo(-5.4, -35.4); ctx.quadraticCurveTo(-8.6, -30, -7.2 - sw, -24); ctx.quadraticCurveTo(-8.4 - sw, -20, -6.6 - sw, -16.6);
      ctx.quadraticCurveTo(-4.6, -18.4, -3, -16.8); ctx.quadraticCurveTo(-1.4, -18.6, 0.4, -17.4); ctx.quadraticCurveTo(1.8, -20.6, 1.4, -24); ctx.lineTo(1.6, -35); ctx.closePath(); ctx.fill();
      ctx.fillStyle = hc; ctx.beginPath(); ctx.moveTo(-4.8, -34.6); ctx.quadraticCurveTo(-7.6, -30, -6.2 - sw, -24.4); ctx.quadraticCurveTo(-7.2 - sw, -20.4, -5.6 - sw, -17.8);
      ctx.quadraticCurveTo(-3.8, -19.2, -2.6, -17.8); ctx.quadraticCurveTo(-1, -19.6, 0, -18.6); ctx.quadraticCurveTo(0.8, -21, 0.6, -24.4); ctx.lineTo(0.8, -34.4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hd; ctx.lineWidth = 0.5; ctx.lineCap = 'round';
      for (const x0 of [-4.6, -2.6, -0.8]) { ctx.beginPath(); ctx.moveTo(x0, -32); let k = 0; for (let y = -30; y <= -19; y += 2.2) { ctx.quadraticCurveTo(x0 + (k++ % 2 ? 1 : -1), y - 1.1, x0 - 0.2 - sw * 0.5, y); } ctx.stroke(); }
      strand(-3.6, -32.4, -4.6 - sw, -22, hl, 0.5);
    }
    if (hs === 'shoulder') {   // médio, até os ombros, com as pontas viradas
      rr(ctx, -6.2, -35, 7.8, 12.8, 3.4, hd); rr(ctx, -5.6, -34.2, 6.6, 11.6, 3, hc);
      poly(ctx, [-6.6, -23.4, -4.4, -21.6, -2.4, -22.8, -0.2, -21.8, 1, -23.6, -6.2, -24.4], hc);
      for (const x of [-4.4, -2.2]) strand(x, -31, x - 0.3, -23.4, hd, 0.45);
      strand(-3.4, -32, -3.8, -25, hl, 0.45);
    }
    if (hs === 'bob') { rr(ctx, -6.2, -35.2, 8.4, 10.6, 3.6, hd); rr(ctx, -5.8, -34.6, 7.6, 9.8, 3.2, hc); strand(-4.2, -33, -4.4, -25.6, hd, 0.45); }
    if (hs === 'tied') {   // rabo baixo na nuca, com fita
      const sw = o.moving ? Math.sin(t * 12) * 0.7 : 0;
      rr(ctx, -7 - sw * 0.5, -28.6, 2.6, 9.4, 1.2, hd); rr(ctx, -6.6 - sw * 0.5, -28.2, 1.8, 8.6, 0.9, hc); strand(-6 - sw * 0.5, -27.6, -6.2 - sw, -20.2, hl, 0.4);
      rr(ctx, -7.2, -29.4, 3, 1.4, 0.5, C(fem ? '#3a6ab0' : '#5a3a20'));
    }
    if (hs === 'pigtails') for (const [bx, sgn] of [[-6.2, 1], [-3.2, -1]]) {   // maria-chiquinha
      const sw = o.moving ? Math.sin(t * 12 + sgn) * 0.8 : 0;
      ctx.fillStyle = hd; ctx.beginPath(); ctx.moveTo(bx + 1, -32); ctx.quadraticCurveTo(bx - 2.4 - sw, -28, bx - 0.8 - sw, -23); ctx.lineTo(bx + 1.6 - sw, -23.4); ctx.quadraticCurveTo(bx + 0.6, -28, bx + 2.4, -31.4); ctx.fill();
      strand(bx + 0.4, -30, bx - 0.6 - sw, -24.4, hl, 0.4);
      ell(ctx, bx + 1.4, -31.6, 1.2, 0.9, C('#c0405a'));
    }
    if (hs === 'dreads') for (const [x, k] of [[-6.4, 0], [-4.6, 1], [-2.8, 0], [-1, 1]]) {
      rr(ctx, x, -33.4, 1.8, 13.6 - k * 1.6, 0.9, k ? hc : hd);
      ctx.fillStyle = shd(hc, -0.34); for (let y = -31; y < -21 - k * 1.6; y += 2.1) ctx.fillRect(x + 0.2, y, 1.4, 0.4);
      if (k) rr(ctx, x - 0.1, -24.6, 2, 1, 0.4, C('#c9a050'));
    }
    if (hs === 'afro') { ell(ctx, -0.6, -32, 8.4, 7.8, hd); ell(ctx, -1, -32.2, 7.6, 7, hc); }
    if (hs === 'sidebraid') { rr(ctx, -6.2, -34.8, 7.6, 10.4, 3.4, hd); rr(ctx, -5.6, -34.2, 6.4, 9.4, 3, hc); }   // trança lateral: o resto do cabelo até a nuca
    if (hs === 'ringlets') {   // cachos longos: colunas de cachos em espiral até o meio das costas
      rr(ctx, -6.4, -35, 8, 9, 3.4, hd);
      for (const [x, n] of [[-6, 6], [-4, 7], [-2, 6], [0, 5]]) for (let k = 0; k < n; k++) { const y = -29 + k * 1.8; ell(ctx, x, y, 1.3, 1.1, k % 2 ? hc : hd); ell(ctx, x + 0.3, y - 0.3, 0.5, 0.4, hl); }
    }
    if (hs === 'viking') {   // raspado com trança: uma trança comprida caindo da nuca, presa com anel de ouro
      for (let y = -32; y < -19; y += 1.8) { ell(ctx, -6.2, y, 1.3, 1, hd); ell(ctx, -6.1, y - 0.2, 0.95, 0.7, hc); strand(-6.8, y - 0.4, -5.6, y + 0.4, hl, 0.3); }
      rr(ctx, -7, -19.6, 1.7, 1, 0.4, C('#c9a050'));
    }
  }
  // ---- cabeça
  if (fem) {
    // rosto oval e delicado: testa larga, bochechas suaves e o queixo afinando
    const face = () => { ctx.beginPath(); ctx.moveTo(-4.6, -31); ctx.quadraticCurveTo(-4.8, -35.2, 0.4, -35.2); ctx.quadraticCurveTo(5.4, -35.2, 5.5, -31); ctx.quadraticCurveTo(5.6, -27.6, 4.2, -25.6);
      ctx.quadraticCurveTo(2.8, -24, 1.4, -24.2); ctx.quadraticCurveTo(-1.4, -24.4, -3.2, -26.2); ctx.quadraticCurveTo(-4.6, -28, -4.6, -31); ctx.closePath(); };
    ctx.fillStyle = C(skin); face(); ctx.fill();
    ctx.save(); face(); ctx.clip();
    ctx.fillStyle = S(skin, -0.11); ctx.fillRect(-5, -36, 3.4, 13);                               // lado na sombra
    ell(ctx, 2.2, -24.6, 3.2, 1, S(skin, -0.1));                                                    // sombra do queixo
    ctx.restore();
    ell(ctx, -3.9, -29.4, 1, 1.6, S(skin, -0.1)); ctx.fillStyle = S(skin, -0.3); ctx.fillRect(-4.1, -29.8, 0.45, 1.1);   // orelha
    // maquiagem escolhida pela heroína (MAKEUP_LOOK): muda o blush, a sombra, o delineado e o batom
    const mk = MAKEUP_LOOK[o.makeup] || MAKEUP_LOOK.none;
    // blush redondo e suave
    const br = mk.blushBig ? 2.9 : 2.2;
    ctx.save(); face(); ctx.clip();   // o blush não passa da borda do rosto
    for (const [bx, bk] of [[3.9, 1], [-1.3, 0.78]]) {   // as duas bochechas (a de trás um pouco menor)
      const bl = ctx.createRadialGradient(bx, -27.6, 0.2, bx, -27.6, br * bk); bl.addColorStop(0, hurt ? 'rgba(255,120,120,0.4)' : (mk.blush || 'rgba(235,110,120,0.42)')); bl.addColorStop(1, 'rgba(235,110,120,0)');
      ctx.fillStyle = bl; ctx.fillRect(bx - br - 0.2, -27.6 - br - 0.2, br * 2 + 0.4, br * 2 + 0.4);
    }
    ctx.restore();
    ell(ctx, 4.3, -28.9, 0.8, 0.45, 'rgba(255,255,255,0.18)');                                      // brilho na maçã do rosto
    if (mk.war) {   // pintura de guerra: faixa azul nos olhos e duas listras na bochecha
      ctx.save(); ctx.globalAlpha = 0.5; rr(ctx, -1.9, -31.4, 7.7, 2.9, 1.3, '#2a4aa8'); ctx.restore();
      for (const bx of [3.9, 4.8, -0.9, -1.8]) limb(ctx, bx, -28.2, bx - 0.25, -26.8, 0.4, 'rgba(40,70,170,0.8)');
    }
    // rosto quase de frente: os dois olhos do mesmo tamanho, o nariz entre eles e a boca puxada um pouco para o lado
    // para onde ela olha
    for (const ex of [3.6, 0]) {
      // sombra: um esfumado em volta da pálpebra, pintado antes do olho (o olho fica por cima, limpo)
      if (mk.shadow) { const sg = ctx.createRadialGradient(ex, -30.2, 0.3, ex, -30.2, mk.shadowBig ? 2.3 : 1.85); sg.addColorStop(0, mk.shadow); sg.addColorStop(0.65, mk.shadow); sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(ex, -30.25, mk.shadowBig ? 2.1 : 1.75, mk.shadowBig ? 1.55 : 1.25, 0, 0, Math.PI * 2); ctx.fill(); }
      drawEye(ctx, ex, -29.75, 1.2, 0.98, eyeCol, 0.14, '#2a160c', 0.5);
      // delineado: segue a pálpebra de cima, mais grosso; no gatinho, a ponta sai do canto de fora para cima
      if (mk.liner) {
        ctx.strokeStyle = '#120804'; ctx.lineCap = 'round'; ctx.lineWidth = 0.62; ctx.beginPath(); ctx.moveTo(ex - 1.26, -29.63); ctx.quadraticCurveTo(ex - 0.12, -31.86, ex + 1.25, -29.9); ctx.stroke();
        if (mk.liner === 'wing') { ctx.lineWidth = 0.5; ctx.beginPath(); if (ex > 1) { ctx.moveTo(ex + 1.15, -29.95); ctx.lineTo(ex + 2.05, -30.75); } else { ctx.moveTo(ex - 1.15, -29.7); ctx.lineTo(ex - 2.05, -30.5); } ctx.stroke(); }
      }
      ctx.strokeStyle = '#2a160c'; ctx.lineWidth = 0.3; ctx.lineCap = 'round'; ctx.beginPath();   // cílios no canto de fora
      if (ex > 1) { ctx.moveTo(ex + 1.2, -29.95); ctx.lineTo(ex + 1.7, -30.5); ctx.moveTo(ex + 0.75, -30.45); ctx.lineTo(ex + 1.0, -31); }
      else { ctx.moveTo(ex - 1.2, -29.85); ctx.lineTo(ex - 1.7, -30.4); ctx.moveTo(ex - 0.85, -30.4); ctx.lineTo(ex - 1.1, -30.95); }
      ctx.stroke();
      if (mk.glitter) { ctx.fillStyle = 'rgba(255,244,190,0.95)'; for (const [dx, dy] of [[-0.7, -31.1], [0.1, -31.45], [0.85, -31.05], [-0.2, -30.85]]) ctx.fillRect(ex + dx, dy, 0.26, 0.26); }
    }
    // sobrancelhas finas em arco, uma sobre cada olho
    ctx.strokeStyle = shd(hd, 0.1); ctx.lineWidth = 0.34; ctx.beginPath(); ctx.moveTo(2.5, -32.6); ctx.quadraticCurveTo(3.6, -33.5, 4.8, -33); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1.1, -32.6); ctx.quadraticCurveTo(0, -33.5, -1.2, -33); ctx.stroke();
    // nariz pequeno, entre os olhos
    ell(ctx, 1.9, -28.3, 0.5, 0.95, S(skin, -0.1)); ell(ctx, 2.05, -28.75, 0.2, 0.42, S(skin, 0.14));
    ctx.fillStyle = S(skin, -0.32); ctx.fillRect(1.5, -27.5, 0.35, 0.3); ctx.fillRect(2.15, -27.5, 0.35, 0.3);
    // lábios em coração
    const lip = C(mk.lip || '#c4485e'), lipD = shd(lip, -0.25), mx = 2.35;
    ell(ctx, mx - 0.55, -26.55, 0.75, 0.42, lip); ell(ctx, mx + 0.55, -26.55, 0.75, 0.42, lip);
    ell(ctx, mx, -25.95, 1.15, 0.55, shd(lip, 0.12)); ctx.fillStyle = lipD; ctx.fillRect(mx - 1.2, -26.25, 2.4, 0.28);
    ell(ctx, mx + 0.2, -25.85, 0.42, 0.18, 'rgba(255,255,255,0.55)');
    if (mk.mole) ell(ctx, 3.6, -27.2, 0.32, 0.32, '#3a1a10');                                         // pinta de beleza
  } else {
    // ---- cabeça: rosto de queixo e mandíbula marcados (o desenho masculino)
    const face = () => { ctx.beginPath(); ctx.moveTo(-4.8, -31.2); ctx.quadraticCurveTo(-5, -35.3, 0.4, -35.3); ctx.quadraticCurveTo(5.6, -35.3, 5.7, -31.2); ctx.lineTo(5.8, -27.4);
      ctx.quadraticCurveTo(5.6, -25.2, 3.8, -24.3); ctx.lineTo(1.2, -24); ctx.quadraticCurveTo(-1.8, -24.2, -3.6, -25.8); ctx.quadraticCurveTo(-4.8, -27.6, -4.8, -31.2); ctx.closePath(); };
    ctx.fillStyle = C(skin); face(); ctx.fill();
    ctx.save(); face(); ctx.clip();
    ctx.fillStyle = S(skin, -0.13); ctx.fillRect(-5.2, -36, 3.6, 13);                              // lado na sombra
    ell(ctx, 1.4, -24.4, 3.8, 1.1, S(skin, -0.14));                                                  // sombra sob o queixo
    ell(ctx, 4.6, -26.6, 1.4, 1, S(skin, -0.06));                                                    // canto da mandíbula
    ctx.restore();
    ell(ctx, 4.5, -28.8, 0.8, 0.5, 'rgba(255,255,255,0.1)');                                       // maçã do rosto
    ell(ctx, -4, -29.2, 1.15, 1.8, S(skin, -0.1)); ctx.fillStyle = S(skin, -0.32); ctx.fillRect(-4.25, -29.8, 0.5, 1.3);   // orelha
    // rosto quase de frente: os dois olhos do mesmo tamanho, o nariz entre eles e a boca puxada um pouco para o lado
    // para onde ele olha
    drawEye(ctx, 3.1, -29.75, 1.32, 0.96, eyeCol, 0.16, S(skin, -0.62), 0.5);
    drawEye(ctx, -0.1, -29.75, 1.32, 0.96, eyeCol, 0.16, S(skin, -0.62), 0.5);
    // sobrancelhas grossas, uma sobre cada olho
    poly(ctx, [1.7, -31.3, 3, -32.3, 4.7, -32.1, 4.7, -31.5, 3, -31.75, 1.8, -30.85], hd);
    poly(ctx, [1.3, -31.3, 0, -32.3, -1.7, -32.1, -1.7, -31.5, 0, -31.75, 1.2, -30.85], hd);
    // nariz com volume, entre os olhos
    ctx.fillStyle = S(skin, -0.12); ctx.beginPath(); ctx.moveTo(1.35, -30.4); ctx.quadraticCurveTo(2.7, -28.4, 2.55, -27.3); ctx.lineTo(1, -27.3); ctx.quadraticCurveTo(0.9, -28.6, 1.35, -30.4); ctx.closePath(); ctx.fill();
    ell(ctx, 1.9, -28.7, 0.26, 0.6, S(skin, 0.12));
    ctx.fillStyle = S(skin, -0.38); ctx.fillRect(1.05, -27.55, 0.5, 0.4); ctx.fillRect(2.05, -27.55, 0.5, 0.4);
    // boca: linha firme e o lábio de baixo (puxada um pouco para o lado do olhar)
    ctx.strokeStyle = S(skin, -0.48); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0.95, -26.5); ctx.quadraticCurveTo(2.15, -26.2, 3.35, -26.6); ctx.stroke();
    ell(ctx, 2.15, -25.85, 1, 0.35, S(skin, -0.18));
    ell(ctx, 4.2, -27.9, 1.1, 0.7, 'rgba(200,90,80,0.1)');
  }
  // ---- cabelo da frente, com mechas e brilho
  if (bareHead && !o.cap) {
    const cap = (yy, h) => {
      rr(ctx, -5.5, yy, 11.2, h, 3.3, hd); rr(ctx, -5.2, yy + 0.3, 10.6, h - 0.6, 3, hc);
      rr(ctx, -5.4, yy + 1.4, 3.6, 7, 1.7, hc); rr(ctx, -5.4, yy + 1.4, 1.4, 7, 0.7, hd);       // lado (costeleta)
      for (const x of [-2.4, 0.2, 2.6]) strand(x, yy + 0.8, x + 1.4, yy + h - 0.4, hd, 0.45);
      strand(-1.4, yy + 0.6, 2.8, yy + 0.9, hl, 0.6);
    };
    switch (hs) {
      case 'bald':
        ell(ctx, -0.6, -33.8, 2.8, 0.9, 'rgba(255,255,255,0.24)'); rr(ctx, -5.2, -31.4, 2.6, 5, 1.1, hc);
        ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(-4.4, -33.2, 8.6, 1.2); break;
      case 'mohawk':
        rr(ctx, -2.2, -39.4, 3.6, 6.6, 1.6, hd); rr(ctx, -1.8, -39, 2.8, 5.8, 1.3, hc); strand(-0.8, -38.6, -0.4, -34, hl, 0.6);
        ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(-4.6, -34, 9, 1.4); break;
      case 'curly':
        for (const [cx, cy] of [[-4.2, -33], [-1.8, -35.2], [1.2, -35.6], [3.8, -34], [-4.9, -30.6], [4.9, -32]]) { ell(ctx, cx, cy, 2.5, 2.3, hd); ell(ctx, cx + 0.2, cy - 0.2, 2.1, 1.9, hc); ell(ctx, cx + 0.6, cy - 0.8, 0.8, 0.5, hl); }
        break;
      case 'bun':
        cap(-36.2, 4.8); ell(ctx, -3.6, -37.6, 2.8, 2.5, hd); ell(ctx, -3.4, -37.8, 2.3, 2.1, hc); strand(-5, -38.4, -2, -36.8, hl, 0.5);
        rr(ctx, -4.6, -35.8, 2.4, 0.8, 0.3, C('#8a2a2a')); break;
      case 'long': cap(-36.4, 5.2); rr(ctx, 3.4, -33.8, 2.2, 3.4, 0.9, hc); strand(4, -33.4, 4.4, -30.8, hd, 0.4); break;
      case 'braids': case 'ponytail': case 'tied': case 'pigtails': cap(-36.2, 4.6); break;
      case 'wavy': case 'shoulder':
        cap(-36.6, 5.4); rr(ctx, 3.2, -34.2, 2.6, 3.8, 1.1, hc); strand(3.8, -33.8, 4.6, -30.8, hd, 0.4);
        ctx.fillStyle = hc; ctx.beginPath(); ctx.moveTo(-5.6, -32); ctx.quadraticCurveTo(-6.6, -27, -5, -24.4); ctx.lineTo(-3.6, -25); ctx.quadraticCurveTo(-4.4, -28, -3.6, -32); ctx.fill();   // mecha sobre a orelha
        break;
      case 'bob':
        cap(-36.6, 5.2); rr(ctx, -5.8, -33.4, 5.2, 8.6, 2.2, hc); rr(ctx, -5.8, -33.4, 1.6, 8.6, 0.8, hd); strand(-3.4, -32.8, -3.2, -25.4, hd, 0.4);
        rr(ctx, 1.4, -34.8, 4.8, 2.8, 1.2, hc); ctx.fillStyle = hd; ctx.fillRect(1.6, -32.3, 4.4, 0.4);   // franja reta
        break;
      case 'pixie':
        cap(-36.2, 4.2); poly(ctx, [-1, -35.6, 6, -33.4, 5.6, -31.8, 2.6, -32.8, 0.4, -32.4], hc); strand(0.6, -35, 5.4, -32.6, hl, 0.5);
        poly(ctx, [-5.4, -31.6, -5.8, -27.4, -4.2, -29.4], hc); break;
      case 'sidepart':
        cap(-36.4, 5); ctx.fillStyle = hd; ctx.fillRect(-1.6, -36.2, 0.5, 2.4);
        ctx.fillStyle = hc; ctx.beginPath(); ctx.moveTo(-1, -36.4); ctx.quadraticCurveTo(4.6, -37, 6, -32.6); ctx.lineTo(4.6, -33.6); ctx.quadraticCurveTo(2.6, -34.6, -1, -34); ctx.fill();
        strand(0, -35.8, 4.8, -34.2, hl, 0.5); break;
      case 'undercut':
        ctx.fillStyle = shd(hc, -0.1); ctx.globalAlpha = 0.45; ctx.fillRect(-4.8, -33.6, 7, 3.6); ctx.globalAlpha = 1;
        rr(ctx, -4.4, -38, 10.6, 4.2, 2.1, hd); rr(ctx, -4, -37.7, 9.8, 3.6, 1.8, hc); poly(ctx, [4.6, -37.4, 7, -35.4, 5.4, -34.2], hc);
        strand(-2.8, -37.2, 5.6, -36, hl, 0.6); break;
      case 'spiky':
        cap(-35.8, 3.8);
        for (const [x, h] of [[-4.4, 2.8], [-2.2, 3.6], [0.2, 4], [2.6, 3.4], [4.6, 2.6]]) poly(ctx, [x - 1.3, -35.2, x + 0.6, -35.6 - h, x + 1.4, -35.2], x < -1 ? hd : hc);
        strand(-0.4, -38.6, 0.6, -35.6, hl, 0.5); break;
      case 'afro':
        ell(ctx, -0.6, -35.8, 7.6, 4.4, hd); ell(ctx, -0.6, -36.2, 7, 3.9, hc); ell(ctx, -5, -31, 2.6, 4, hc);
        ctx.fillStyle = hl; for (let k = 0; k < 9; k++) ctx.fillRect(-5.6 + (k * 1.5), -38.4 + ((k * 7) % 3), 0.6, 0.6);
        ctx.fillStyle = hd; for (let k = 0; k < 8; k++) ctx.fillRect(-5 + (k * 1.5), -35.2 + ((k * 5) % 3) * 0.8, 0.5, 0.5); break;
      case 'dreads': cap(-36, 4.4); rr(ctx, -2.4, -37.4, 3, 1.4, 0.6, C('#8a5a2a')); break;
      case 'topknot':
        ctx.fillStyle = shd(hc, -0.1); ctx.globalAlpha = 0.4; ctx.fillRect(-4.8, -33.8, 9, 2.6); ctx.globalAlpha = 1;
        cap(-36, 3.2); rr(ctx, -2.2, -40.4, 3.6, 4, 1.6, hd); rr(ctx, -1.9, -40.1, 3, 3.4, 1.4, hc); rr(ctx, -2.4, -37.2, 4, 1, 0.4, C('#7a1a1a')); break;
      case 'crownbraid':
        cap(-36.2, 4.6);
        for (let k = 0; k <= 7; k++) { const a = Math.PI * (1.05 + k / 7 * 0.9), cx = 0.2 + Math.cos(a) * 5.4, cy = -32.6 + Math.sin(a) * 3.8; ell(ctx, cx, cy, 1.5, 1.1, hd, a); ell(ctx, cx + 0.2, cy - 0.2, 1.1, 0.7, hc, a); }
        ell(ctx, -3.8, -36.2, 0.9, 0.9, C('#f0f0f0')); ell(ctx, -3.8, -36.2, 0.4, 0.4, C('#e8c050')); break;
      case 'monk':
        ell(ctx, 0.2, -34.6, 3.4, 1, 'rgba(255,255,255,0.22)');
        rr(ctx, -5.4, -34, 11, 2.4, 1.2, hd); rr(ctx, -5.2, -33.8, 10.6, 1.8, 0.9, hc); rr(ctx, -5.2, -32.6, 2.6, 4.6, 1.1, hc); break;
      case 'sidebraid':   // a trança grossa sai de trás da orelha e cai sobre o ombro, com fita na ponta
        cap(-36.2, 4.8);
        for (let k = 0, y = -30; y < -18; y += 1.9, k++) { const x = -3.4 + k * 0.22; ell(ctx, x, y, 1.6, 1.15, hd); ell(ctx, x + 0.15, y - 0.15, 1.25, 0.85, hc); strand(x - 0.7, y - 0.4, x + 0.8, y + 0.5, hl, 0.35); }
        ell(ctx, -1.6, -17.2, 0.9, 1.3, hc); rr(ctx, -2.6, -18.6, 2, 0.9, 0.4, C('#3a6ab0')); break;
      case 'ringlets':
        cap(-36.4, 5);
        for (const [x, y] of [[-5.4, -31], [-5.6, -28.8], [-5.2, -26.6]]) { ell(ctx, x, y, 1.25, 1.1, hd); ell(ctx, x + 0.2, y - 0.2, 0.9, 0.8, hc); }
        ell(ctx, 4.4, -33.4, 1.3, 1, hd); ell(ctx, 4.5, -33.6, 0.95, 0.7, hc); break;   // um cacho solto na testa
      case 'viking':   // laterais raspadas e uma faixa de cabelo da testa até a nuca
        ctx.fillStyle = shd(hc, -0.1); ctx.globalAlpha = 0.4; ctx.fillRect(-4.8, -33.4, 8.6, 2.8); ctx.globalAlpha = 1;
        rr(ctx, -5.6, -37.6, 10.8, 3.6, 1.8, hd); rr(ctx, -5.2, -37.3, 10, 3, 1.5, hc);
        ctx.fillStyle = hd; for (let x = -4; x < 4.5; x += 1.6) ctx.fillRect(x, -36.6, 0.4, 2.2);
        strand(-3.8, -36.8, 3.8, -36.2, hl, 0.5); break;
      default: cap(-36.2, 4.8); rr(ctx, 3.2, -33.6, 2.6, 2, 0.9, hc); poly(ctx, [5.8, -33.4, 6.2, -32, 4.6, -32.6], hc);   // franja
    }
  }
  if (fem && bareHead && !o.cap && !o.helmet && !['bald', 'monk'].includes(hs)) {
    // brilho do cabelo: um arco de luz sobre a cabeça
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = shd(hc, 0.45); ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0.6, -31, 5, Math.PI * 1.22, Math.PI * 1.62); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(0.6, -31, 4.1, Math.PI * 1.3, Math.PI * 1.55); ctx.stroke(); ctx.restore();
  }
  // ---- braço da frente: manga, punho e mão com polegar (antes da barba: a barba longa cai na frente do braço)
  let fhx, fhy;
  if (holding) { fhx = 6.6; fhy = -15; }
  else { const fa = o.moving ? Math.sin(t * 12) * 0.55 : 0.05; fhx = 4.6 + Math.sin(fa) * 6; fhy = -21 + Math.cos(fa) * 8.6; }
  const ex = (3.8 + fhx) / 2 + 0.6, ey = (-21.2 + fhy) / 2 + 0.4;
  limb2(ctx, 3.8, -21.2, ex, ey, fhx, fhy, fem ? 3.1 : 3.6, C(sleeve));
  limb(ctx, 4.6, -20.6, ex + 0.2, ey, 1, S(sleeve, 0.18));
  if (fem && !o.armor) { ell(ctx, 4, -21.4, 2.6, 2.2, C(sleeve)); ell(ctx, 4.6, -22, 1.2, 0.8, S(sleeve, 0.2)); }   // ombro bufante
  limb(ctx, ex + (fhx - ex) * 0.62, ey + (fhy - ey) * 0.62, fhx, fhy - 0.3, 3.7, o.armor ? S(o.armor, 0.12) : trim);   // punho
  ell(ctx, fhx, fhy + 0.5, 1.45, 1.6, S(skin, -0.06)); ell(ctx, fhx + 0.4, fhy + 0.1, 0.6, 0.5, S(skin, 0.12));
  ell(ctx, fhx + 1.1, fhy - 0.2, 0.55, 0.75, S(skin, -0.12));                    // polegar
  // ---- barba e bigode, com textura — desenhados para o rosto quase de frente: simétricos em volta da boca (X = 2),
  // seguindo a mandíbula dos dois lados até o queixo
  const bs = o.beardStyle || (o.beard ? 'short' : 'none');
  if (bs !== 'none' && !o.hood) {
    const bc = shd(hc, -0.04), bd = shd(hc, -0.28), bl = shd(hc, 0.2), X = 2;
    // textura: fios curtos em fileiras desencontradas (nunca sobem acima da boca)
    const tex = (x0, y0, x1, y1) => { y0 = Math.max(y0, -25.9); if (y1 <= y0) return; ctx.save(); ctx.globalAlpha = 0.55; const h = Math.min(1.6, (y1 - y0) / 2);
      for (let y = y0, r = 0; y < y1 - 0.4; y += h, r++) for (let x = x0 + (r % 2) * 0.6; x < x1; x += 1.2) strand(x, y, x + 0.18, Math.min(y1, y + h * 0.85), bd, 0.32);
      ctx.restore(); };
    // a barba que cobre a mandíbula: das costeletas (alto) até o queixo (embaixo), com o recorte da boca no meio
    const jaw = (top, chin, side, mouthY) => poly(ctx, [-4.5, top, -4.3, -27.4, -3.3, -25.4, -1.2, chin + 0.9, X, chin, X + 2.6, chin + 0.7, 5, -25.3, 5.8, -27.4, 5.85, top + 0.3,
      5.2, top + 0.3, 4.6, mouthY - 0.6, X + 1.4, mouthY - 0.2, X, mouthY + 0.05, X - 1.5, mouthY - 0.2, -2.6, mouthY - 0.7, -3.7, top], bc);
    if (bs === 'short') { jaw(-30, -23.2, 0, -27.2); tex(-3.4, -25.9, 5, -23.6); }
    if (bs === 'full') { jaw(-30.8, -22.2, 0, -27.3); tex(-3.8, -25.9, 5.2, -22.6); ell(ctx, X, -22.9, 2.4, 0.45, shd(hc, -0.14)); }
    if (bs === 'long') {
      jaw(-30.4, -22.8, 0, -27.3);
      poly(ctx, [X - 2.6, -24.4, X + 2.6, -24.4, X + 1.9, -20.8, X + 0.6, -18.8, X - 0.6, -18.8, X - 1.9, -20.8], bc);
      tex(-3.4, -25.9, 5, -23.4); tex(X - 1.8, -24, X + 1.8, -19.4);
    }
    if (bs === 'bushy') {   // lenhador: cheia, larga e volumosa, com a borda em tufos
      poly(ctx, [-4.9, -31, -4.8, -27, -3.6, -23.6, -1, -21, X, -20.2, X + 3, -21, 5.5, -23.6, 6.3, -27, 6.2, -30.6, 5.2, -30.2, 4.8, -27.8, X + 1.4, -27.4, X, -27.1, X - 1.5, -27.4, -2.8, -28, -3.9, -31], bc);
      for (const [x, y] of [[-4.2, -24.6], [-2.4, -21.9], [X, -20.6], [X + 2.4, -21.6], [5.4, -24.4]]) ell(ctx, x, y, 1.3, 1.1, bc);
      tex(-3.8, -25.9, 5.6, -21.4); ell(ctx, X, -21.6, 2.6, 0.5, shd(hc, -0.14));
    }
    if (bs === 'forked') {
      jaw(-30.4, -22.8, 0, -27.3);
      poly(ctx, [X - 2.6, -24.4, X + 2.6, -24.4, X + 2.2, -18.6, X + 1.2, -21.4, X - 1.2, -21.4, X - 2.2, -18.6], bc);
      tex(-3.4, -25.9, 5, -23.4); tex(X - 2.2, -24, X + 2.2, -19.6);
    }
    if (bs === 'braided') {
      jaw(-30.2, -22.8, 0, -27.3); tex(-3.4, -25.9, 5, -23.4);
      for (let y = -22.8; y < -16.5; y += 1.6) { ell(ctx, X, y, 1.1, 0.9, bc); strand(X - 0.6, y - 0.4, X + 0.6, y + 0.4, bd, 0.35); }
      rr(ctx, X - 1, -17.6, 2, 1.1, 0.4, C('#c9a050')); ctx.fillStyle = C('#f0d890'); ctx.fillRect(X - 0.6, -17.4, 0.5, 0.6);
    }
    if (bs === 'stubble') {   // barba por fazer: sombra nos dois lados do rosto e pontinhos
      ctx.save(); ctx.globalAlpha = 0.3; jaw(-30.2, -23.4, 0, -27.2);
      ctx.globalAlpha = 0.5; ctx.fillStyle = bd; for (let k = 0; k < 22; k++) ctx.fillRect(-3.8 + ((k * 37) % 92) / 10, -28.4 + ((k * 13) % 44) / 10, 0.32, 0.32); ctx.restore();
    }
    if (bs === 'goatee') { rr(ctx, X - 1.2, -26.1, 2.4, 3.2, 1.1, bc); tex(X - 0.9, -25.6, X + 1, -23.4); }
    if (bs === 'vandyke') { poly(ctx, [X - 1.3, -25.7, X + 1.3, -25.7, X + 0.8, -22.6, X, -21.5, X - 0.8, -22.6], bc); tex(X - 0.9, -25.4, X + 0.8, -22.6); }
    if (bs === 'anchor') {   // âncora: barba pontuda no queixo, com um fio fino seguindo a mandíbula dos dois lados
      poly(ctx, [X - 1.6, -25.4, X + 1.6, -25.4, X + 1, -23.2, X, -21.3, X - 1, -23.2], bc); tex(X - 1.2, -25, X + 1, -22.6);
      limb(ctx, X - 1.5, -25.2, -2.4, -26.4, 0.55, bc); limb(ctx, X + 1.5, -25.2, 4.9, -26.6, 0.55, bc);
    }
    if (bs === 'chinstrap') {   // contorno: uma faixa fina seguindo a mandíbula, de uma costeleta à outra
      limb2(ctx, -4.4, -30.6, -3.6, -25.8, X, -23.5, 1.15, bc); limb2(ctx, X, -23.5, 5.4, -25.4, 5.75, -30.4, 1.15, bc);
    }
    if (bs === 'mutton') {   // costeletas: as duas descem largas até a boca e se juntam ao bigode
      poly(ctx, [-4.7, -31.2, -3.4, -31.2, -2.8, -28.2, X - 1.3, -26.6, X - 1.4, -25.4, -2.2, -25.8, -4.4, -27.6], bc);
      poly(ctx, [5.85, -31, 4.7, -31, 4.4, -28.2, X + 1.3, -26.6, X + 1.4, -25.4, 4.6, -25.8, 5.8, -27.6], bc);
      tex(-4.3, -30.6, -2.8, -27.4); tex(4.5, -30.4, 5.6, -27.4);
    }
    if (bs === 'handlebar') {   // bigode guidão: as duas pontas enroladas para cima
      ctx.strokeStyle = bc; ctx.lineCap = 'round'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(X + 1.7, -27); ctx.quadraticCurveTo(X + 3, -27.1, X + 2.9, -28.2); ctx.quadraticCurveTo(X + 2.7, -28.8, X + 2.3, -28.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X - 1.7, -27); ctx.quadraticCurveTo(X - 3, -27.1, X - 2.9, -28.2); ctx.quadraticCurveTo(X - 2.7, -28.8, X - 2.3, -28.4); ctx.stroke();
    }
    // bigode em arco (menos na barba por fazer e no contorno)
    if (bs !== 'stubble' && bs !== 'chinstrap') {
      ctx.fillStyle = bc; ctx.beginPath(); ctx.moveTo(X - 1.95, -26.6); ctx.quadraticCurveTo(X, -28.3, X + 1.95, -26.6); ctx.lineTo(X + 1.75, -26.1); ctx.quadraticCurveTo(X, -27.3, X - 1.75, -26.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = bd; ctx.fillRect(X - 0.12, -27.6, 0.24, 1.1);                                   // o risco do meio
      strand(X - 1.2, -27.2, X + 1.3, -27.2, bl, 0.3);
    }
    // a boca aparece no meio da barba
    if (!['stubble', 'chinstrap', 'mutton', 'handlebar', 'mustache'].includes(bs)) { ctx.fillStyle = S(skin, -0.42); ctx.fillRect(X - 0.85, -26.1, 1.7, 0.42); }
  }
  // ---- capuz, gorro, elmo e coroa
  if (o.hood) {
    rr(ctx, -6.4, -27, 13, 4.4, 2, S(o.hood, -0.12));
    rr(ctx, -6, -36.6, 8.6, 12.4, 4.4, C(o.hood));
    rr(ctx, -6, -36.6, 12, 4.4, 3, C(o.hood));
    rr(ctx, -6, -36.6, 3.4, 12.4, 3, S(o.hood, -0.2));
    limb(ctx, -3, -35, -2.4, -27, 0.5, S(o.hood, -0.28)); limb(ctx, 0.4, -36, 3.4, -33.6, 0.5, S(o.hood, 0.14));
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(1.6, -32.2, 4.4, 2.4);
  } else if (o.cap) {
    if (bareHead) { rr(ctx, -5.2, -33, 2.6, 6, 1.2, hc); strand(-4.4, -32.4, -4.6, -27.6, hd, 0.45); }
    rr(ctx, -5.6, -36.6, 11, 4.6, 2.6, C(o.cap)); rr(ctx, -5.6, -36.6, 3.4, 4.6, 2, S(o.cap, -0.2));
    rr(ctx, 2.6, -33.2, 4.2, 1.3, 0.6, S(o.cap, -0.25)); rr(ctx, -2, -36.2, 4.2, 1, 0.5, S(o.cap, 0.2));
    limb(ctx, -1, -36.4, 1.6, -32.6, 0.45, S(o.cap, -0.3));
  } else if (o.helmet && Armor.head(ctx, o, C, S)) {   // o elmo da cultura (js/armaduras.js)
    if (o.hcrest) limb(ctx, -3.6, -37.4, 3.8, -37.6, 1.6, C(o.hcrest));
  } else if (o.helmet) {
    const hm = o.helmet;
    rr(ctx, -5.8, -31.6, 2.8, 6, 1, S(hm, -0.3));
    rr(ctx, -5.8, -37.4, 11.6, 7.6, 4.4, C(hm));
    rr(ctx, -5.8, -37.4, 4, 7.6, 3.4, S(hm, -0.2));
    ctx.fillStyle = S(hm, -0.35); ctx.fillRect(-5.8, -31.9, 11.6, 1.5);
    ctx.fillStyle = S(hm, 0.3); for (const x of [-3.6, -0.6, 2.4]) ctx.fillRect(x, -31.6, 0.7, 0.7);
    rr(ctx, 3.6, -32, 1.3, 4.6, 0.5, S(hm, -0.1));
    limb(ctx, 0.4, -37.2, 0.6, -32.2, 0.6, S(hm, -0.18));                         // crista
    rr(ctx, -2.2, -36.6, 4.4, 1.3, 0.6, S(hm, 0.4)); ctx.fillStyle = S(hm, 0.55); ctx.fillRect(-1.4, -36.3, 1.4, 0.6);
    if (o.hcrest) { limb(ctx, -3.6, -37.4, 3.8, -37.6, 1.6, C(o.hcrest)); limb(ctx, 0.2, -38.8, 0.4, -32.4, 1.2, C(o.hcrest)); } // a crista nas cores da sociedade
  }
  if (o.crown) {
    const g = C('#e8b923'), gd = shd(g, -0.3);
    ctx.fillStyle = gd; ctx.fillRect(-5.2, -36.4, 10.4, 2.4);
    poly(ctx, [-5.2, -36, -4.4, -40, -3.2, -36.4], g); poly(ctx, [-1.4, -36.4, -0.2, -40.8, 1, -36.4], g); poly(ctx, [2.8, -36.4, 4, -40, 5.2, -36], g);
    ell(ctx, -4.4, -40.2, 0.6, 0.6, C('#f4f0e8')); ell(ctx, -0.2, -41, 0.7, 0.7, C('#f4f0e8')); ell(ctx, 4, -40.2, 0.6, 0.6, C('#f4f0e8'));
    ctx.fillStyle = g; ctx.fillRect(-5.2, -36.8, 10.4, 1.4);
    ctx.fillStyle = C('#d0303a'); ctx.fillRect(-0.7, -35.6, 1.4, 1.4); ctx.fillStyle = C('#3a6ad0'); ctx.fillRect(-4, -35.4, 1.1, 1.1); ctx.fillRect(3, -35.4, 1.1, 1.1);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-4.6, -36.6, 8, 0.4);
  }
  // ---- escudo erguido
  if (o.shieldUp && o.shield) {
    poly(ctx, [4.6, -26, 13.2, -26, 13.2, -17.4, 8.9, -9.4, 4.6, -17.4], S(o.shield, -0.4));
    poly(ctx, [5.4, -25.2, 12.4, -25.2, 12.4, -17.6, 8.9, -10.8, 5.4, -17.6], C(o.shield));
    rr(ctx, 6, -24.6, 1.4, 9, 0.7, 'rgba(255,255,255,0.3)');
    ell(ctx, 8.9, -19, 1.6, 1.6, S(o.shield, 0.35));
  }
  ctx.restore();
}
// O corpo é desenhado uma vez por visual e por quadro (8 quadros andando, 4 parado) numa imagem guardada,
// na resolução da tela; a cada quadro do jogo só se copia a imagem. A arma é desenhada ao vivo (segue a mira).
// Cidade cheia: a memória cresce com a quantidade de gente (até um teto) para as figuras não ficarem saindo e voltando,
// e cada quadro monta figuras novas só por alguns milissegundos — o resto usa outra figura pronta da mesma pessoa, e
// os outros passos ficam prontos aos poucos. Quem ainda não tem nenhuma figura ganha a primeira na hora.
// maquiagens da heroína (os nomes ficam em MAKEUP_STYLES, js/menu.js): batom, blush, sombra, delineado e enfeites
const MAKEUP_LOOK = {
  none: {},
  rouge: { lip: '#b8182e', liner: true },                                                            // batom vermelho
  rose: { lip: '#d86a86', blush: 'rgba(240,120,150,0.55)', shadow: 'rgba(230,140,170,0.35)' },      // rosado suave
  smoky: { lip: '#b07a72', shadow: 'rgba(52,36,52,0.42)', shadowBig: true, liner: true },             // olhos esfumados
  cat: { lip: '#c4485e', liner: 'wing' },                                                            // delineado gatinho
  wine: { lip: '#6e1630', shadow: 'rgba(110,30,60,0.45)' },                                          // lábios vinho
  gold: { lip: '#d8705a', shadow: 'rgba(230,180,60,0.6)', glitter: true },                           // dourada
  flush: { lip: '#e07a6a', blush: 'rgba(240,90,90,0.66)', blushBig: true },                          // bochechas coradas
  mark: { lip: '#b8182e', mole: true },                                                              // pinta de beleza
  woad: { lip: '#9a6a6a', war: true },                                                               // pintura de guerra
};
// Tempo livre: o navegador avisa quando sobra tempo entre um quadro e outro (requestIdleCallback). Os trabalhos que não
// precisam ficar prontos neste quadro (os outros passos de uma pessoa, a figura de um prédio que só envelheceu) entram
// numa fila e são feitos ali, um pedaço por vez, só enquanto sobra tempo de verdade: o quadro nunca espera por eles.
const Idle = {
  jobs: [], on: false, MIN: 8, // (ms livres para começar um pedaço: uma figura leva de 2 a 7 ms)
  add(job, first) { if (first) this.jobs.unshift(job); else this.jobs.push(job); this.kick(); },   // job(): faz um pedaço e devolve true quando acabou (first: passa na frente da fila)
  kick() { if (this.on || !this.jobs.length || typeof requestIdleCallback !== 'function') return; this.on = true; requestIdleCallback(dl => this.run(dl)); },
  run(dl) {
    this.on = false;
    // (cada trabalho pode pedir menos tempo livre para começar: job.min)
    while (this.jobs.length && dl.timeRemaining() > (this.jobs[0].min || this.MIN)) { let done = true; try { done = this.jobs[0](); } catch (e) { console.error(e); } if (done) this.jobs.shift(); }
    this.kick();
  },
};
const HUMAN_CACHE = new Map(), HUMAN_LAST = new Map(), HUMAN_SCRATCH = {};
const HUMAN_BUDGET = { start: 0, used: 0, ms: 3 };
function humanLimit() { return Math.max(1400, Math.min(3200, (typeof G !== 'undefined' && G.ents ? G.ents.length : 0) * 13)); }
// telas de rascunho reaproveitadas (criar tela nova a cada figura era o mais caro)
function humanScratch(name, w, h) {
  let c = HUMAN_SCRATCH[name]; if (!c) c = HUMAN_SCRATCH[name] = document.createElement('canvas');
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return c; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  return c;
}
function humanBuild(o, res, t) {
  const W = Math.ceil(44 * res), H = Math.ceil(54 * res);
  const cv = humanScratch('body', W, H), g = cv.getContext('2d'); g.scale(res, res); g.translate(22, 46);
  humanBody(g, o, 1, t);
  // contorno escuro e suave em volta da figura (deixa a pessoa nítida sobre qualquer chão)
  const sil = humanScratch('sil', W, H), sg = sil.getContext('2d'); sg.drawImage(cv, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgba(24,14,8,0.62)'; sg.fillRect(0, 0, W, H);
  // a figura vai para uma casa de uma folha compartilhada (todas do mesmo tamanho): a placa de vídeo junta as cópias
  // de várias pessoas seguidas numa só, em vez de uma imagem separada para cada figura
  const out = humanCell(W, H), og = out.pg.getContext('2d'), d1 = Math.max(1, Math.round(res * 0.5));
  og.save(); og.setTransform(1, 0, 0, 1, out.x, out.y); og.globalCompositeOperation = 'source-over'; og.clearRect(0, 0, W, H);
  og.beginPath(); og.rect(0, 0, W, H); og.clip(); // (o contorno deslocado não passa para a casa vizinha)
  // a sombra no chão vai junto, embaixo de tudo (antes era outra cópia, de outra imagem, para cada pessoa)
  og.save(); og.translate(22 * res, 46 * res); og.scale(res, res); groundShadow(og, 9.5, 3.2, 0.26, 6, 2, 0.12, res); og.restore();
  for (const [dx, dy] of [[d1, 0], [-d1, 0], [0, d1], [0, -d1]]) og.drawImage(sil, dx, dy);
  og.drawImage(cv, 0, 0);
  og.restore();
  return out;
}
// folhas de figuras: para cada tamanho de figura, folhas de até 1024×1024 divididas em casas (com 2 pontos vazios entre
// elas); a figura que sai da memória devolve a casa
const HUMAN_SHEETS = new Map();
function humanCell(W, H) {
  const k = W + 'x' + H; let S = HUMAN_SHEETS.get(k);
  if (!S) HUMAN_SHEETS.set(k, S = { free: [], pages: 0 });
  if (!S.free.length) {
    const cols = Math.max(1, Math.floor(1024 / (W + 2))), rows = Math.max(1, Math.floor(1024 / (H + 2)));
    const pg = document.createElement('canvas'); pg.width = cols * (W + 2); pg.height = rows * (H + 2); S.pages++;
    for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) S.free.push({ pg, x: c * (W + 2) + 1, y: r * (H + 2) + 1, w: W, h: H, k });
  }
  return S.free.pop();
}
function humanFree(cell) { const S = cell && HUMAN_SHEETS.get(cell.k); if (S) S.free.push(cell); }
// os 12 quadros de uma aparência (8 andando, 4 parada), na ordem em que o passo pede
const HUMAN_FRAMES = [...Array(8).keys()].map(f => ['m' + f, (f + 0.5) / 8 * Math.PI * 2 / 12]).concat([...Array(4).keys()].map(f => ['i' + f, (f + 0.5) / 4 * Math.PI * 2 / 2.2]));
const HUMAN_WANT = new Map(); // aparência → { o, res, k }: os quadros que faltam são montados no tempo livre
function humanPut(key, look, cv) {
  const lim = humanLimit();
  while (HUMAN_CACHE.size >= lim) { const k0 = HUMAN_CACHE.keys().next().value, c0 = HUMAN_CACHE.get(k0); HUMAN_CACHE.delete(k0); humanFree(c0); }
  HUMAN_CACHE.set(key, cv); HUMAN_LAST.set(look, key);
}
function humanWant(look, o, res) {
  if (HUMAN_WANT.has(look) || HUMAN_WANT.size > 400) return;
  const w = { o: Object.assign({}, o), res, k: 0 };
  HUMAN_WANT.set(look, w);
  Idle.add(() => {
    while (w.k < HUMAN_FRAMES.length) {
      const [fk, t] = HUMAN_FRAMES[w.k++], key = fk + '|' + look;
      if (HUMAN_CACHE.has(key)) continue;
      w.o.moving = fk[0] === 'm'; humanPut(key, look, humanBuild(w.o, w.res, t));
      return false; // uma figura por vez: o resto no próximo pedaço de tempo livre
    }
    HUMAN_WANT.delete(look); return true;
  });
}
function humanFrame(o) {
  const t = o.anim || 0;
  if (o.moving) { const f = ((Math.floor(t * 12 / (Math.PI * 2) * 8) % 8) + 8) % 8; return { key: 'm' + f, t: (f + 0.5) / 8 * Math.PI * 2 / 12 }; }
  const f = ((Math.floor(t * 2.2 / (Math.PI * 2) * 4) % 4) + 4) % 4; return { key: 'i' + f, t: (f + 0.5) / 4 * Math.PI * 2 / 2.2 };
}
// olho amendoado: o branco recortado no formato do olho, a íris redonda escondida em parte pela pálpebra de cima (olhar
// calmo, não arregalado), pupila, brilho e a linha da pálpebra. cx,cy: centro; w,h: meia largura e meia altura;
// look: quanto a íris vai para a frente (0 = centro); lid: cor da linha da pálpebra; lw: espessura dela
function drawEye(ctx, cx, cy, w, h, col, look, lid, lw) {
  const shape = () => { ctx.beginPath(); ctx.moveTo(cx - w, cy + h * 0.1); ctx.quadraticCurveTo(cx - w * 0.1, cy - h * 2.1, cx + w, cy - h * 0.15); ctx.quadraticCurveTo(cx + w * 0.05, cy + h * 1.75, cx - w, cy + h * 0.1); ctx.closePath(); };
  ctx.save(); ctx.fillStyle = '#f4efe6'; shape(); ctx.fill(); ctx.clip();
  const ix = cx + w * (look || 0.18), iy = cy + h * 0.02, ir = h * 0.86;
  ell(ctx, ix, iy, ir, ir, col); ell(ctx, ix, iy + ir * 0.35, ir * 0.78, ir * 0.5, shd(col, 0.22));   // íris com o fundo mais claro
  ell(ctx, ix, iy, ir * 0.46, ir * 0.46, '#0c0604');                                                   // pupila
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(ix - ir * 0.55, iy - ir * 0.6, ir * 0.42, ir * 0.42);   // brilho
  ctx.fillStyle = 'rgba(40,20,10,0.18)'; ctx.fillRect(cx - w - 1, cy - h * 1.4, w * 2 + 2, h * 0.5);   // sombra da pálpebra sobre o olho
  ctx.restore();
  ctx.strokeStyle = lid; ctx.lineCap = 'round'; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(cx - w * 1.05, cy + h * 0.12); ctx.quadraticCurveTo(cx - w * 0.1, cy - h * 2.15, cx + w * 1.04, cy - h * 0.15); ctx.stroke();   // pálpebra de cima
  ctx.globalAlpha = 0.35; ctx.lineWidth = lw * 0.55; ctx.beginPath(); ctx.moveTo(cx - w * 0.55, cy + h * 0.78); ctx.quadraticCurveTo(cx + w * 0.25, cy + h * 1.15, cx + w * 0.95, cy + h * 0.1); ctx.stroke(); ctx.globalAlpha = 1;   // pálpebra de baixo
}

function drawHuman(ctx, x, y, o) {
  const s = o.scale || 1, dir = o.dir < 0 ? -1 : 1, fr = humanFrame(o);
  const tf = ctx.getTransform(), res = Math.max(1, Math.min(10, Math.round(Math.hypot(tf.a, tf.b) * s * 2) / 2));
  // a figura é a mesma para as duas direções (a da esquerda é o espelho): metade das figuras na memória
  const look = [res, o.body, o.legs, o.skin, o.hair, o.hairStyle, o.beardStyle, o.beard, o.makeup, o.armor, o.helmet, o.cap, o.hood, o.crown, o.cape, o.outfit,
    o.skirt, o.fem, o.boots, o.shield, o.shieldUp, o.seated, o.hurt, o.regalia, !!(o.weapon || o.swing > 0 || o.rod), o.crest, o.hcrest, o.astyle].join('|'), key = fr.key + '|' + look;
  let cv = HUMAN_CACHE.get(key);
  if (cv) { HUMAN_CACHE.delete(key); HUMAN_CACHE.set(key, cv); } // a mais usada fica (as esquecidas saem primeiro)
  if (!cv) {
    const B = HUMAN_BUDGET, now = performance.now();
    if (now - B.start > 8) { B.start = now; B.used = 0; } // um quadro novo: o orçamento recomeça
    // sem tempo neste quadro: usa outra figura pronta da mesma pessoa (o passo certo fica para um quadro seguinte)
    // (e, se o passo já está na fila do tempo livre, também: ele fica pronto logo, sem pesar no quadro)
    if (B.used >= B.ms || HUMAN_WANT.has(look)) { const lk = HUMAN_LAST.get(look); cv = lk ? HUMAN_CACHE.get(lk) : null; }
    // monta a figura dentro do orçamento — ou já, se a pessoa ainda não tem nenhuma pronta: desenhar o corpo direto
    // custa quase o mesmo e se repetiria a cada quadro até a figura ficar pronta
    if (!cv) {
      cv = humanBuild(o, res, fr.t); B.used += performance.now() - now;
      humanPut(key, look, cv);
    }
    // os outros passos desta aparência ficam prontos no tempo livre (andando, cada passo novo era montado no quadro)
    humanWant(look, o, res);
  }
  const bob = o.moving ? -Math.abs(Math.sin(fr.t * 12)) * 1.1 : Math.sin(fr.t * 2.2) * 0.3;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(s, s);
  // (a sombra no chão já está na figura)
  if (dir < 0) ctx.scale(-1, 1);
  ctx.drawImage(cv.pg, cv.x, cv.y, cv.w, cv.h, -22, -46, cv.w / res, cv.h / res);
  if (dir < 0) ctx.scale(-1, 1);

  // ---- arma ou ferramenta (no mundo: a mira não é espelhada)
  const ang = o.swing > 0 ? o.aim - 1.3 + (1 - o.swing / 0.25) * 2.6 : (dir > 0 ? 0.9 : Math.PI - 0.9);
  if (o.rod) {
    ctx.save(); ctx.translate(dir * 6.6, -15 + bob); ctx.rotate(dir > 0 ? -0.6 : Math.PI + 0.6);
    limb(ctx, 0, 0, 26, 0, 1.6, '#6b4423'); limb(ctx, 14, 0, 26, 0, 1, '#8a5a30'); rr(ctx, 3, -1.6, 3.4, 3.2, 1, '#c9a050');
    ctx.restore();
  } else if (o.weapon || o.swing > 0) {
    ctx.save(); ctx.translate(dir * 6.6, -15 + bob); ctx.rotate(ang);
    const len = o.wlen || 8, wc = o.weapon || '#9a9a9a';
    rr(ctx, -1.5, -1.5, 6.5, 3, 1, '#4a2e16');
    ctx.fillStyle = '#2a1a0e'; for (let k = 0; k < 5; k += 1.6) ctx.fillRect(k, -1.5, 0.5, 3);
    ell(ctx, -1.8, 0, 1.4, 1.4, '#c9a050');
    if (o.tool === 'axe' || o.tool === 'pick' || o.tool === 'shovel') {
      limb(ctx, 4.5, 0, len + 3, 0, 2, '#6b4423');
      const tc = o.toolCol || '#9a9a9a';
      if (o.tool === 'axe') { poly(ctx, [len - 1, -1.2, len + 4, -6.5, len + 6, -5, len + 5, 1.5, len + 1, 1.5], tc); limb(ctx, len + 4.5, -5.8, len + 5.6, 0.8, 0.8, shd(tc, 0.35)); }
      if (o.tool === 'pick') { ctx.strokeStyle = tc; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(len + 1, -8); ctx.quadraticCurveTo(len + 4.5, 0, len + 1, 8); ctx.stroke(); }
      if (o.tool === 'shovel') { poly(ctx, [len + 2, -3.6, len + 8, -3, len + 9.5, 0, len + 8, 3, len + 2, 3.6], tc); limb(ctx, len + 3, -2.6, len + 7.6, -2.2, 0.8, shd(tc, 0.35)); }
    } else if (o.weapon) {
      ctx.fillStyle = shd(wc, -0.35); ctx.fillRect(4.6, -3.6, 1.8, 7.2);
      ctx.fillStyle = shd(wc, 0.2); ctx.fillRect(4.6, -3.6, 1.8, 1);
      poly(ctx, [6.4, -1.7, 6.4 + len, -0.5, 8.4 + len, 0, 6.4 + len, 0.5, 6.4, 1.7], wc);
      limb(ctx, 7, -1.1, 6 + len, -0.4, 0.7, 'rgba(255,255,255,0.65)');
      limb(ctx, 7.5, 0.2, 5 + len * 0.8, 0.1, 0.5, shd(wc, -0.25));
    }
    ctx.restore();
  }
  if (o.swing > 0) {
    const a = o.swing / 0.25;
    ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.45) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -15, 27, o.aim - 1.0, o.aim + 1.0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.2) + ')'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, -15, 24, o.aim - 0.7, o.aim + 0.7); ctx.stroke();
  }
  ctx.restore();
}

// animais: quadrúpedes com corpo, peito e quadril, pescoço, patas com joelho, cascos ou patas, focinho e cauda
const ANIMAL_LOOK = {
  //        corpo      barriga    escuro     focinho    patas  meio-comprimento altura  cabeça  pescoço(ângulo, comp.)
  deer:   { c: '#a8743e', b: '#e8d4b0', d: '#6e4a26', s: '#4a3020', leg: 11, bx: 11, bh: 8,  hr: 3.4, na: -1.1, nl: 8,  snout: 3.6, ear: 'deer',  tail: 'deer', hoof: '#2a1a10', lw: 2.2 },
  wolf:   { c: '#82858c', b: '#d0d2d6', d: '#55575c', s: '#2a2a2a', leg: 8,  bx: 11, bh: 8,  hr: 3.6, na: -0.5, nl: 5,  snout: 4.2, ear: 'wolf',  tail: 'wolf', hoof: '#3a3a3a', lw: 2.4 },
  boar:   { c: '#5e3f2c', b: '#7a5a44', d: '#3a2618', s: '#c99a8a', leg: 6,  bx: 11, bh: 10, hr: 4.2, na: -0.15, nl: 3, snout: 4.4, ear: 'boar',  tail: 'pig',  hoof: '#1a1208', lw: 2.6 },
  fox:    { c: '#d0682a', b: '#f6efe2', d: '#7a3a14', s: '#1a1a1a', leg: 6,  bx: 9,  bh: 6,  hr: 3,   na: -0.5, nl: 4,  snout: 3.8, ear: 'fox',   tail: 'fox',  hoof: '#2a1a10', lw: 1.8 },
  rabbit: { c: '#c9b99c', b: '#f2ece0', d: '#8a7a60', s: '#c08080', leg: 3,  bx: 7,  bh: 7,  hr: 3.2, na: -0.9, nl: 2,  snout: 1.6, ear: 'rabbit', tail: 'puff', hoof: '#8a7a60', lw: 2.2 },
  goat:   { c: '#cfc6b4', b: '#ece6d8', d: '#7e7464', s: '#5a4a3a', leg: 10, bx: 10, bh: 8,  hr: 3.2, na: -1.0, nl: 6,  snout: 3.4, ear: 'goat',  tail: 'goat', hoof: '#2a2420', lw: 2   },
  moose:  { c: '#5a3e2a', b: '#7a5a42', d: '#3a2618', s: '#2a1a10', leg: 14, bx: 13, bh: 11, hr: 3.8, na: -0.45, nl: 7, snout: 5.2, ear: 'goat', tail: 'stub', hoof: '#1a1208', lw: 2.8 },
  camel:  { c: '#c8a46a', b: '#e0c890', d: '#8a6a3a', s: '#4a3626', leg: 15, bx: 12, bh: 9,  hr: 3.2, na: -1.25, nl: 12, snout: 4, ear: 'goat', tail: 'goat', hoof: '#5a4228', lw: 2.4 },
  bear:   { c: '#5e3c24', b: '#7a5234', d: '#36220f', s: '#2a1a10', leg: 8,  bx: 13, bh: 12, hr: 4.6, na: -0.25, nl: 4, snout: 3.6, ear: 'bear',  tail: 'stub', hoof: '#1a1208', lw: 4   },
};
function drawAnimal(ctx, x, y, kind, dir, moving, anim, hurt) {
  if (kind === 'croc') { drawCroc(ctx, x, y, dir, moving, anim, hurt); return; }
  const L = ANIMAL_LOOK[kind] || ANIMAL_LOOK.deer;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(dir, 1);
  if (kind === 'bear') ctx.scale(1.25, 1.25);
  if (kind === 'moose') ctx.scale(1.2, 1.2);
  if (kind === 'rabbit') ctx.scale(0.62, 0.62);
  const H = c => hurt ? shd('#ff8a8a', c === L.d ? -0.2 : 0) : c;
  const body = H(L.c), dark = H(L.d), belly = H(L.b);
  const hop = kind === 'rabbit' && moving ? -Math.abs(Math.sin(anim * 10)) * 5 : 0;
  groundShadow(ctx, L.bx + 2, 3.6, 0.26);
  ctx.translate(0, hop);
  const by = -L.leg - L.bh / 2, top = by - L.bh / 2;
  const sw = k => moving ? Math.sin(anim * 14 + k) * 0.45 : 0;
  // patas: duas de trás e duas da frente, as do lado de lá mais escuras
  const leg = (lx, ph, far) => {
    const a = sw(ph), kx = lx + Math.sin(a) * L.leg * 0.45, ky = by + L.bh * 0.3 + L.leg * 0.5;
    const fx = kx + Math.sin(a * 1.2) * L.leg * 0.4, fy = -Math.max(0, Math.sin(anim * 14 + ph)) * (moving ? 1.6 : 0);
    const c = far ? shd(dark, -0.1) : (kind === 'fox' || kind === 'wolf' ? dark : body);
    limb2(ctx, lx, by + L.bh * 0.1, kx, ky, fx, fy - 0.8, L.lw, c);
    if (kind === 'bear' || kind === 'wolf' || kind === 'fox' || kind === 'rabbit') ell(ctx, fx + 0.6, fy - 0.6, L.lw * 0.7, L.lw * 0.45, far ? shd(dark, -0.2) : dark);
    else rr(ctx, fx - L.lw * 0.5, fy - 1.6, L.lw * 1.05, 1.6, 0.4, H(L.hoof));
  };
  leg(-L.bx * 0.62, Math.PI, true); leg(L.bx * 0.5, 0, true);
  // cauda (atrás do corpo)
  const tw = moving ? Math.sin(anim * 9) * 0.3 : Math.sin(anim * 3) * 0.15;
  ctx.save(); ctx.translate(-L.bx + 1, top + L.bh * 0.3); ctx.rotate(tw);
  if (L.tail === 'fox') { ell(ctx, -6, 2, 7, 3.2, body, -0.35); ell(ctx, -12, 4.2, 2.4, 2, H('#f6efe2'), -0.35); }
  else if (L.tail === 'wolf') { ell(ctx, -5, 3.4, 6, 2.4, body, -0.7); ell(ctx, -8.6, 6.6, 2, 1.6, dark, -0.7); }
  else if (L.tail === 'deer') { ell(ctx, -1.6, 1, 2.4, 1.6, body); ell(ctx, -2, 1.8, 1.6, 1.2, H('#f6f2ea')); }
  else if (L.tail === 'goat') { ell(ctx, -1.6, -0.6, 2.2, 1.3, body, -0.6); }
  else if (L.tail === 'puff') { ell(ctx, -0.8, 1, 2.6, 2.4, H('#f6f2ea')); }
  else if (L.tail === 'pig') { ctx.strokeStyle = dark; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(-1.6, 1.4, 1.4, 0, Math.PI * 1.6); ctx.stroke(); }
  else ell(ctx, -0.6, 0.6, 1.8, 1.4, body);
  ctx.restore();
  // corpo com peito e quadril
  ell(ctx, 0, by, L.bx, L.bh / 2, body);
  ell(ctx, -L.bx * 0.55, by - L.bh * 0.08, L.bh * 0.55, L.bh * 0.58, body);
  ell(ctx, L.bx * 0.55, by - L.bh * 0.05, L.bh * 0.58, L.bh * 0.6, body);
  if (kind === 'bear') ell(ctx, L.bx * 0.25, top + 1.4, L.bx * 0.45, L.bh * 0.3, body); // corcova
  if (kind === 'camel') { ell(ctx, -1, top - 1.6, L.bx * 0.5, L.bh * 0.62, body); ell(ctx, -1.6, top - 3.4, L.bx * 0.3, L.bh * 0.3, shd(body, 0.1)); }
  if (kind === 'moose') ell(ctx, L.bx * 0.45, top + 0.6, L.bx * 0.42, L.bh * 0.3, dark);
  ell(ctx, 0.5, by + L.bh * 0.24, L.bx * 0.72, L.bh * 0.24, belly);
  ell(ctx, -1, top + L.bh * 0.18, L.bx * 0.8, L.bh * 0.16, 'rgba(0,0,0,0.14)');
  ell(ctx, 1, top + L.bh * 0.08, L.bx * 0.5, L.bh * 0.08, 'rgba(255,255,255,0.12)');
  if (kind === 'deer') for (const [sx, sy] of [[-5, -2], [-2, -3.4], [1.5, -2.6], [-6.5, 0.5]]) ell(ctx, sx, top + L.bh * 0.4 + sy + 2, 0.8, 0.6, H('#f2e6cc'));
  if (kind === 'boar') { ctx.fillStyle = dark; for (let k = -L.bx + 2; k < L.bx - 1; k += 1.8) ctx.fillRect(k, top - 1.6 + Math.abs(k) * 0.05, 1, 2.6); }
  if (kind === 'wolf') ell(ctx, L.bx * 0.6, by - L.bh * 0.2, L.bh * 0.5, L.bh * 0.55, H('#9a9ca2'));
  // patas do lado de cá
  leg(-L.bx * 0.45, 0, false); leg(L.bx * 0.66, Math.PI, false);
  // pescoço e cabeça
  const nx = L.bx * 0.72, ny = top + L.bh * 0.35;
  const hx = nx + Math.cos(L.na) * L.nl, hy = ny + Math.sin(L.na) * L.nl;
  limb(ctx, nx - 1, ny + 1.5, hx, hy, L.hr * 1.5, body);
  if (kind === 'goat' || kind === 'deer') limb(ctx, nx, ny + 2.4, hx - 0.4, hy + 1, L.hr * 0.7, belly);
  ell(ctx, hx, hy, L.hr * 1.05, L.hr * 0.9, body);
  // focinho
  const sx = hx + L.hr * 0.75, sy = hy + L.hr * 0.3;
  ell(ctx, sx + L.snout * 0.45, sy, L.snout * 0.65, L.hr * (kind === 'boar' ? 0.62 : 0.48), kind === 'boar' ? H('#7a5444') : (kind === 'fox' || kind === 'goat' || kind === 'deer' ? shd(body, -0.06) : shd(body, 0.08)));
  if (kind === 'fox' || kind === 'wolf') ell(ctx, sx + L.snout * 0.2, sy + L.hr * 0.3, L.snout * 0.6, L.hr * 0.28, belly);
  if (kind === 'boar') { ell(ctx, sx + L.snout * 1.05, sy, 1.2, 1.6, H('#c99a8a')); ctx.fillStyle = '#2a1a10'; ctx.fillRect(sx + L.snout * 1.05, sy - 0.8, 0.5, 0.6); ctx.fillRect(sx + L.snout * 1.05, sy + 0.3, 0.5, 0.6);
    poly(ctx, [sx + L.snout * 0.6, sy + 1.2, sx + L.snout * 0.9, sy - 2.2, sx + L.snout * 0.45, sy + 1.4], H('#f2efe6')); }
  else ell(ctx, sx + L.snout * 1.02, sy - 0.2, kind === 'rabbit' ? 0.8 : 1.1, kind === 'rabbit' ? 0.7 : 0.9, H(L.s));
  if (kind === 'goat') ell(ctx, sx + 0.6, sy + L.hr * 0.9, 1, 2.2, H('#e9e2d2'));
  // olho
  const ex = hx + L.hr * 0.35, ey = hy - L.hr * 0.22;
  ell(ctx, ex, ey, 0.95, 0.9, kind === 'wolf' ? '#e8c040' : '#1a120a'); ctx.fillStyle = kind === 'wolf' ? '#1a120a' : 'rgba(255,255,255,0.8)';
  if (kind === 'wolf') ctx.fillRect(ex, ey - 0.5, 0.5, 1); else ctx.fillRect(ex + 0.2, ey - 0.6, 0.45, 0.45);
  // orelhas, chifres, galhada
  const ex2 = hx - L.hr * 0.35, ey2 = hy - L.hr * 0.7;
  if (L.ear === 'rabbit') { ell(ctx, ex2, ey2 - 4.6, 1.2, 4.4, body, -0.25); ell(ctx, ex2 + 0.2, ey2 - 4.6, 0.6, 3.4, H('#e8b0b0'), -0.25); ell(ctx, ex2 - 1.6, ey2 - 4, 1.1, 4, shd(body, -0.15), -0.45); }
  else if (L.ear === 'fox' || L.ear === 'wolf') { poly(ctx, [ex2 - 1.6, ey2 + 1, ex2 - 0.4, ey2 - 3.8, ex2 + 1.4, ey2 + 0.6], kind === 'fox' ? dark : body); poly(ctx, [ex2 - 0.9, ey2 + 0.6, ex2 - 0.3, ey2 - 2, ex2 + 0.6, ey2 + 0.4], kind === 'fox' ? H('#f6efe2') : dark); }
  else if (L.ear === 'bear') { ell(ctx, ex2, ey2, 1.6, 1.5, body); ell(ctx, ex2, ey2, 0.8, 0.8, dark); }
  else if (L.ear === 'boar') poly(ctx, [ex2 - 1.6, ey2 + 1.4, ex2 - 0.6, ey2 - 2.6, ex2 + 1.2, ey2 + 1], dark);
  else { ell(ctx, ex2 - 1.2, ey2 + 0.6, 2.2, 0.9, body, -0.5); ell(ctx, ex2 - 1.2, ey2 + 0.6, 1.2, 0.45, H('#d8b0a0'), -0.5); }
  if (kind === 'goat') { ctx.strokeStyle = H('#6a5a42'); ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx - 0.6, hy - L.hr * 0.8); ctx.quadraticCurveTo(hx - 5, hy - 7, hx - 5.6, hy - 2.4); ctx.stroke(); }
  if (kind === 'moose') {
    // galhada em pá
    const ac = H('#d8c49a');
    ell(ctx, hx - 3.4, hy - 5.4, 3.6, 1.6, ac, -0.35); ell(ctx, hx + 1.4, hy - 6, 3, 1.4, ac, 0.3);
    ctx.fillStyle = ac; for (const [ax, ay] of [[-6.4, -7], [-4.6, -7.6], [-2.6, -7.4], [0, -7.8], [2.6, -7.6], [4, -7]]) ctx.fillRect(hx + ax, hy + ay, 0.9, 1.6);
    limb(ctx, sx + L.snout * 0.4, sy + 1.2, sx + L.snout * 0.3, sy + 4.2, 1.4, dark); // barbela
  }
  if (kind === 'deer') {
    ctx.strokeStyle = H('#d9c39a'); ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(hx - 0.4, hy - L.hr * 0.8); ctx.lineTo(hx - 2, hy - 9); ctx.lineTo(hx - 4.6, hy - 12.4);
    ctx.moveTo(hx - 1.4, hy - 6.4); ctx.lineTo(hx + 1.4, hy - 9.2); ctx.moveTo(hx - 2, hy - 9); ctx.lineTo(hx - 0.6, hy - 12.6); ctx.moveTo(hx - 3.6, hy - 11); ctx.lineTo(hx - 6.6, hy - 11.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCroc(ctx, x, y, dir, moving, anim, hurt) {
  const body = hurt ? '#ff8a8a' : '#4f6030', dark = hurt ? shd('#ff8a8a', -0.2) : '#2e3a1a', belly = hurt ? '#ffb0b0' : '#b4b07a';
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir * 1.6, 1.6); // crocodilos são grandes
  groundShadow(ctx, 17, 3.2, 0.26);
  const sw = moving ? Math.sin(anim * 9) : Math.sin(anim * 1.5) * 0.3;
  // patas abertas
  for (const [lx, ph, far] of [[-6, 0, true], [6, Math.PI, true], [-5, Math.PI, false], [7, 0, false]]) {
    const a = moving ? Math.sin(anim * 9 + ph) * 2 : 0;
    limb2(ctx, lx, -3.5, lx + a - 1.5, -1.2, lx + a + 0.5, -0.2, 2.2, far ? shd(dark, -0.1) : body);
    ell(ctx, lx + a + 1, -0.3, 1.4, 0.7, dark);
  }
  // cauda (balança)
  ctx.beginPath(); ctx.moveTo(-8, -6.4); ctx.quadraticCurveTo(-15, -5 + sw * 2, -23, -2.4 + sw * 3); ctx.lineTo(-8, -2.2); ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.fillStyle = dark; for (let k = 0; k < 5; k++) { const tx = -10 - k * 2.6, ty = -6 + k * 0.7 + sw * (k * 0.5); ctx.fillRect(tx, ty - 0.8, 1.2, 1); }
  // corpo
  ell(ctx, 0, -4.2, 10, 3.2, body);
  ell(ctx, 0.5, -2.6, 8.4, 1.4, belly);
  ctx.fillStyle = dark; for (let k = -7; k <= 7; k += 2.2) ctx.fillRect(k, -7.4 + Math.abs(k) * 0.06, 1.3, 1.1); // escamas do dorso
  ctx.fillStyle = shd(body, 0.14); for (let k = -6; k <= 6; k += 3) ctx.fillRect(k + 1, -5.6, 1, 1);
  // cabeça e focinho
  ell(ctx, 10.4, -4.4, 3.6, 2.6, body);
  poly(ctx, [11, -5.8, 20.5, -4.6, 21, -3.2, 11, -2.4], body);
  poly(ctx, [11.5, -3.2, 20.6, -3.4, 20.2, -2.2, 11.5, -2], shd(body, -0.12));
  ctx.fillStyle = '#f2efe2'; for (let k = 13; k < 20.5; k += 1.6) { ctx.fillRect(k, -3.3, 0.6, 0.9); }
  ell(ctx, 11.6, -6.3, 1.3, 1, shd(body, 0.08)); ell(ctx, 11.9, -6.5, 0.6, 0.55, '#e8c040'); ctx.fillStyle = '#1a120a'; ctx.fillRect(11.8, -6.9, 0.3, 0.8);
  ell(ctx, 20.2, -5, 0.5, 0.35, dark);
  ctx.restore();
}

const TOOL_COLORS = ['#9a9a9a', '#8a8a80', '#cd8a4a', '#9aa0a8', '#e0e6ec'];

function playerLook() {
  const it = k => (P.equip[k] ? ITEMS[P.equip[k]] : null);
  const head = it('head'), torso = it('torso'), legs = it('legs'), feet = it('feet');
  const wep = it('weapon'), tool = it('tool');
  const kingOf = G.civs.some(c => c.ruler === 'player');
  const metalHead = head && !['linen_hood', 'leather_cap', 'silk_hood', 'fox_hood'].includes(P.equip.head);
  const gathering = !!P.toolAnim && P.swing > 0;
  const female = P.sex === 'f';
  return {
    body: torso ? torso.color : ((P.style && P.style.tunic) || (female ? '#8f3d5e' : '#3d6b8f')), legs: legs ? legs.color : ((P.style && P.style.pants) || '#4a3a2a'),
    hair: People.hairAt(P.hairBase || '#4a2a12', P.age || 25), hairStyle: (P.style && P.style.hair) || (female ? 'long' : 'short'),
    beardStyle: female ? 'none' : ((P.style && P.style.beard) || ((P.age || 25) >= 22 ? 'short' : 'none')), makeup: female ? ((P.style && P.style.makeup) || 'none') : 'none', fem: female, skirt: female && !legs && !(P.style && P.style.noSkirt), skin: P.skin || '#f0c896',
    shield: P.equip.shield ? ITEMS[P.equip.shield].color : null, shieldUp: !!P.blocking,
    armor: torso && torso.def >= 3 ? torso.color : null, crest: torso && torso.def >= 3 && torso.crest || null, hcrest: head && head.crest || null,
    boots: feet ? feet.color : null,
    helmet: metalHead && P.equip.head !== 'royal_helm' ? head.color : null,
    cap: head && !metalHead ? head.color : null,
    crown: kingOf || P.equip.head === 'royal_helm', cape: kingOf ? '#8e1f2a' : null,
    rod: !!P.fishing,
    weapon: gathering ? '#7a5230' : (wep ? wep.color : null), wlen: gathering ? 12 : (wep ? wep.len : 8),
    tool: gathering ? P.toolAnim : null, toolCol: tool ? TOOL_COLORS[tool.tier] : null,
    aim: P.aim, swing: P.swing, dir: P.dir, moving: P.moving, anim: P.anim, hurt: P.hurt > 0,
  };
}

function drawBoat(ctx, x, y, dir, anim, moving, front) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + Math.sin(anim * 3) * 1.5));
  ctx.scale(dir, 1);
  if (!front) {
    if (moving) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-26, 0, 9, 3, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.ellipse(0, -3, 23, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e1c0c'; ctx.beginPath(); ctx.ellipse(0, -4, 18, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#7a4f2a';
    ctx.beginPath(); ctx.moveTo(-23, -4); ctx.quadraticCurveTo(0, 9, 25, -6); ctx.lineTo(22, 1); ctx.quadraticCurveTo(0, 13, -21, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a6a3c'; ctx.fillRect(-15, 0, 30, 2);
    const a = Math.sin(anim * (moving ? 8 : 1.5)) * 0.5;
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(2 + Math.cos(1.1 + a) * 20, -12 + Math.sin(1.1 + a) * 16); ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, cx, cy) {
  const x = P.x - cx, y = P.y - cy;
  if (P.sailing) drawBoat(ctx, x, y, P.dir, P.anim, P.moving, false);
  if (P.mounted && P.horse) {
    drawHorse(ctx, x, y, P.dir, P.anim, P.moving, Horses.key(P.horse), P.cart);
    drawHuman(ctx, x - P.dir * 2, y - 17, Object.assign(playerLook(), { seated: true, moving: false, skirt: false }));
  } else
  drawHuman(ctx, x, y - (P.sailing ? 5 : 0), playerLook());
  if (P.sailing) drawBoat(ctx, x, y, P.dir, P.anim, P.moving, true);
  // linha e boia de pesca
  const f = P.fishing;
  if (f) {
    const bite = f.state === 'bite';
    const bx = f.x * TILE - cx, by = f.y * TILE - cy + (bite ? 3 : Math.sin(P.anim * 4) * 1.5);
    const tipX = x + P.dir * 27, tipY = y - 34 - (P.sailing ? 5 : 0);
    ctx.strokeStyle = 'rgba(240,240,240,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tipX, tipY); ctx.quadraticCurveTo((tipX + bx) / 2, Math.max(tipY, by) + 10, bx, by); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(bx, by + 2, 6 + (bite ? 4 : 0), 2.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e03030'; ctx.fillRect(bx - 2, by - 4, 4, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 2, by - 1, 4, 2);
    if (bite) {
      ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText('!', x + 1, y - 51);
      ctx.fillStyle = '#ffd54a'; ctx.fillText('!', x, y - 52);
      ctx.textAlign = 'left';
    }
  }
}

function drawFarmAnimal(ctx, x, y, kind, dir, moving, anim) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir, 1);
  const st = moving ? Math.sin(anim * 14) * 2 : 0;
  if (kind === 'chicken') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a030'; ctx.fillRect(-2, -3, 1, 3 - st); ctx.fillRect(1, -3, 1, 3 + st);
    ctx.fillStyle = '#f4f0e6'; ctx.beginPath(); ctx.ellipse(0, -7, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(3, -13, 4, 5); ctx.fillStyle = '#d83020'; ctx.fillRect(4, -15, 2, 2);
    ctx.fillStyle = '#e8a030'; ctx.fillRect(7, -11, 2, 1); ctx.fillStyle = '#000'; ctx.fillRect(5, -12, 1, 1);
  } else {
    const cow = kind === 'cow', w = cow ? 15 : 11, h = cow ? 8 : 7;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, w, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cow ? '#3a2a20' : '#6a5a4a';
    for (const lx of [-w + 3, -w + 7, w - 8, w - 4]) ctx.fillRect(lx, -9, 2, 9 + (lx % 2 ? st : -st));
    ctx.fillStyle = cow ? '#f2efe6' : '#ecebe2';
    if (cow) { ctx.fillRect(-w, -18, w * 2, h + 3); ctx.fillStyle = '#2a2018'; ctx.fillRect(-6, -17, 6, 5); ctx.fillRect(4, -14, 5, 4); }
    else { ctx.beginPath(); ctx.ellipse(0, -14, w, h, 0, 0, Math.PI * 2); ctx.fill(); for (let k = -8; k < 9; k += 4) { ctx.beginPath(); ctx.arc(k, -19, 3, 0, Math.PI * 2); ctx.fill(); } }
    ctx.fillStyle = cow ? '#f2efe6' : '#3a3028';
    ctx.fillRect(w - 2, cow ? -20 : -19, cow ? 8 : 6, cow ? 8 : 6);
    ctx.fillStyle = '#000'; ctx.fillRect(w + 2, cow ? -18 : -17, 1, 1);
    if (cow) { ctx.fillStyle = '#e8c8b0'; ctx.fillRect(w + 2, -15, 4, 3); ctx.fillStyle = '#c9b48a'; ctx.fillRect(w - 1, -22, 2, 2); ctx.fillRect(w + 4, -22, 2, 2); }
  }
  ctx.restore();
}
