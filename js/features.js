'use strict';
// Sistemas de jogo: arcos e flechas, cavalo e carroça, peso e baús, estações e clima,
// espaços de salvamento (com exportar/importar) e geração do mundo em segundo plano.

// ====================================================================== arcos e flechas
const Ranged = {
  projs: [],
  ammo() { return Inv.count('iron_arrow') > 0 ? 'iron_arrow' : Inv.count('arrow') > 0 ? 'arrow' : null; },
  // disparo do jogador
  shoot(aim) {
    const a = this.ammo();
    if (!a) {
      if (G.realTime - (this.warn || 0) > 2.5) { this.warn = G.realTime; UI.msg('Sem flechas! Crie Flechas (madeira, sílex e pena) ou Flechas de Ferro na forja.', 'bad'); }
      P.atkCd = 0.5; return false;
    }
    Inv.add(a, -1);
    this.fire(P, aim, Game.pDmg() + ITEMS[a].adm, a);
    P.aim = aim; P.dir = Math.cos(aim) < 0 ? -1 : 1; P.swing = 0.25; P.atkCd = 0.62;
    Sound.play('bow');
    return true;
  },
  fire(src, aim, dmg, kind) {
    const sp = 540;
    this.projs.push({ x: src.x + Math.cos(aim) * 12, y: src.y - 16 + Math.sin(aim) * 12, vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, ang: aim, dmg, src, kind, life: 0.95 });
  },
  update(dt) {
    for (const p of this.projs) {
      for (let k = 0; k < 3 && p.life > 0; k++) {
        p.x += p.vx * dt / 3; p.y += p.vy * dt / 3;
        const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y + 14) / TILE);
        const t = World.tile(tx, ty), i = World.inb(tx, ty) ? World.idx(tx, ty) : -1;
        if (i < 0 || t === T.MOUNT || t === T.CWALL || (World.obj[i] && OBJ[World.obj[i]].blocks) || (World.sgrid[i] >= 0 && World.structs[World.sgrid[i]].blocks)) { p.life = 0; break; }
        const targets = p.src === P || fac(p.src) === 'player' ? G.ents.filter(e => !e.dead && (p.src === P ? canHit(e) : hostile(p.src, e))) : [P, ...G.ents.filter(e => !e.dead && hostile(p.src, e))];
        for (const e of targets) {
          if (U.dist(p.x, p.y, e.x, e.y - 14) < (e.r || 10) + 6) {
            Game.damage(e, p.dmg, p.src); Sound.play('arrowhit'); p.life = 0; break;
          }
        }
      }
      p.life -= dt;
    }
    this.projs = this.projs.filter(p => p.life > 0);
  },
  draw(ctx, cx, cy) {
    for (const p of this.projs) {
      ctx.save(); ctx.translate(p.x - cx, p.y - cy); ctx.rotate(p.ang);
      ctx.fillStyle = '#6b4423'; ctx.fillRect(-12, -1, 14, 2);
      ctx.fillStyle = p.kind === 'iron_arrow' ? '#cfd6dd' : '#9a9a9a'; ctx.beginPath(); ctx.moveTo(6, -3); ctx.lineTo(10, 0); ctx.lineTo(6, 3); ctx.fill();
      ctx.fillStyle = '#e8e0c8'; ctx.fillRect(-13, -3, 4, 2); ctx.fillRect(-13, 1, 4, 2);
      ctx.restore();
    }
  },
};

// ====================================================================== cavalo e carroça
const HORSE_NAMES = ['Relâmpago', 'Trovão', 'Estrela', 'Canela', 'Ventania', 'Faísca', 'Luar', 'Bravo'];
const HORSE_SELL = 120, CART_SELL = 90; // o que pagam pelo cavalo (e pela carroça, que vai junto)
const Ride = {
  // o cavalo está com você (e não esperando num estábulo)?
  here() { return !!P.horse && !this.stall(); },
  // estábulo onde o cavalo espera (se o estábulo sumiu, ele volta para você)
  stall() {
    if (!P.horse || P.horse.stall === undefined || P.horse.stall === null) return null;
    const s = World.structs[P.horse.stall];
    if (s && s.type === 'stable' && !s.removed && s.owner === 'player') return s;
    P.horse.stall = null; P.hx = P.x - 30; P.hy = P.y;
    UI.msg(`🐴 O estábulo não existe mais: ${P.horse.name} voltou para você.`);
    return null;
  },
  sellPrice() { return P.horse ? HORSE_SELL + (P.cart ? CART_SELL : 0) : 0; },
  // deixar o cavalo no estábulo, esperando
  leave(sid) {
    const s = World.structs[sid];
    if (!this.here() || !s || s.type !== 'stable') return;
    P.mounted = false; P.horse.stall = sid;
    UI.msg(`🏠 ${P.horse.name} ficou no estábulo, esperando por você.${Store.weight() > Store.capacity() ? ' Sem os alforjes, a mochila ficou pesada demais!' : ''}`, 'gold');
    Sound.play('neigh');
  },
  // buscar o cavalo no estábulo
  fetch(sid) {
    const s = this.stall();
    if (!s || s.id !== sid) return;
    P.horse.stall = null; P.hx = (s.x + s.w / 2) * TILE; P.hy = (s.y + s.h) * TILE + 14;
    UI.msg(`🐴 ${P.horse.name} saiu do estábulo e vai seguir você. R para montar.`, 'gold');
    Sound.play('neigh');
  },
  // vender o cavalo (com a carroça, se tiver): com você ou no estábulo onde você está
  sell(sid) {
    if (!P.horse) return;
    const s = this.stall();
    if (s && s.id !== sid) { UI.msg(`${P.horse.name} está em outro estábulo. Vá até lá para vendê-lo.`, 'bad'); return; }
    const name = P.horse.name, price = this.sellPrice(), cart = P.cart;
    Dialog.confirm({ icon: '🐴', title: 'Vender o cavalo', text: `Vender ${name}${cart ? ' e a carroça' : ''} por ${price} Salin? Ele não volta mais.`, ok: 'Vender' }, () => {
      if (!P.horse) return;
      P.horse = null; P.cart = false; P.mounted = false; P.gold += price;
      UI.msg(`💰 Você vendeu ${name}${cart ? ' e a carroça' : ''} por ${price} Salin.${Store.weight() > Store.capacity() ? ' Sem os alforjes, a mochila ficou pesada demais!' : ''}`, 'gold');
      Sound.play('coin'); UI.refresh();
    });
  },
  toggle() {
    if (!P.horse) { UI.msg('Você não tem cavalo. Compre um na taverna de qualquer vila ou no seu Estábulo.', 'bad'); return; }
    if (this.stall()) { UI.msg(`${P.horse.name} está esperando no estábulo (${this.stall().x}, ${this.stall().y}). Vá buscá-lo lá.`, 'bad'); return; }
    if (P.sailing) return;
    if (G.dungeon) { UI.msg('Não dá para montar dentro das cavernas.', 'bad'); return; }
    P.mounted = !P.mounted; P.fishing = null;
    if (P.mounted) { P.hx = P.x; P.hy = P.y; }
    UI.msg(P.mounted ? `Você montou ${P.horse.name}. R desmonta.` : `Você desmontou. ${P.horse.name} vai seguir você.`);
    Sound.play('neigh');
  },
  speed() { return P.mounted ? 1.9 : 1; },
  // o cavalo segue o jogador quando ele está a pé
  follow(dt) {
    if (!P.horse) return;
    const st = this.stall();
    if (st) { P.hx = (st.x + st.w / 2) * TILE; P.hy = (st.y + st.h) * TILE + 14; P.hmoving = false; P.hdir = 1; return; } // esperando na frente do estábulo
    if (P.mounted || G.dungeon || P.sailing || Places.room()) { if (P.mounted) { P.hx = P.x; P.hy = P.y; } return; } // dentro de um lugar o cavalo espera na porta
    if (P.hx === undefined) { P.hx = P.x - 30; P.hy = P.y; }
    const d = U.dist(P.hx, P.hy, P.x, P.y);
    if (d > 20 * TILE) { P.hx = P.x - 30; P.hy = P.y; return; }
    if (d > 48) { const k = Math.min(1, dt * 3 * (d - 48) / d); P.hx += (P.x - P.hx) * k; P.hy += (P.y - P.hy) * k; P.hmoving = true; } else P.hmoving = false;
    if (Math.abs(P.x - P.hx) > 4) P.hdir = P.x < P.hx ? -1 : 1;
  },
  buy(kind, price) {
    if (P.gold < price) return;
    if (kind === 'horse') {
      if (P.horse) return;
      P.gold -= price; P.horse = { name: U.pick(HORSE_NAMES), color: U.pick(['#7a4a26', '#3a2a1e', '#c9b08a', '#8a8a8a', '#f2efe6']) };
      P.hx = P.x - 30; P.hy = P.y;
      UI.banner(`🐴 ${P.horse.name} agora é seu!`); UI.msg('Aperte R para montar e desmontar. O cavalo também carrega peso nos alforjes.', 'gold');
    } else if (kind === 'cart') {
      if (!P.horse || P.cart) return;
      P.gold -= price; P.cart = true;
      UI.msg('🛒 Carroça comprada! Seu cavalo agora puxa muito mais carga.', 'gold');
    }
    Sound.play('coin');
  },
};
function drawHorse(ctx, x, y, dir, anim, moving, col, cart) {
  // a aparência personalizada vem junto da cor: "pelagem|crina|manta|marcas" (marcas: s = meias brancas, b = estrela na testa)
  let maneC = '', blanketC = '', socks = false, blaze = false;
  if (typeof col === 'string' && col.indexOf('|') >= 0) { const q = col.split('|'); col = q[0]; maneC = q[1] || ''; blanketC = q[2] || ''; socks = (q[3] || '').includes('s'); blaze = (q[3] || '').includes('b'); }
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir, 1);
  if (cart) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(-40, 0, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-28, -14); ctx.lineTo(-12, -16); ctx.stroke();
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(-54, -26, 28, 14); ctx.fillStyle = '#6b4220'; ctx.fillRect(-54, -26, 28, 3);
    ctx.fillStyle = '#c9a050'; ctx.fillRect(-50, -32, 8, 6); ctx.fillStyle = '#7a8a3a'; ctx.fillRect(-41, -31, 9, 5);
    const r = anim * (moving ? 6 : 0);
    ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-40, -8, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-40 + Math.cos(r) * 7, -8 + Math.sin(r) * 7); ctx.lineTo(-40 - Math.cos(r) * 7, -8 - Math.sin(r) * 7); ctx.stroke();
  }
  // cavalo no mesmo estilo dos outros animais: patas com joelho e casco, peito e garupa, crina, cauda solta, cabeça longa
  groundShadow(ctx, 19, 4.6, 0.28);
  const dark = shd(col, -0.2), mane = maneC || shd(col, -0.45), light = shd(col, 0.14), hoof = '#2a2018';
  const leg = 15, by = -leg - 6, top = by - 6, lw = 3.2;
  const sw = k => moving ? Math.sin(anim * 15 + k) * 0.5 : 0;
  const pata = (lx, ph, far) => {
    const a = sw(ph), kx = lx + Math.sin(a) * leg * 0.45, ky = by + 3 + leg * 0.5;
    const fx = kx + Math.sin(a * 1.25) * leg * 0.42, fy = -Math.max(0, Math.sin(anim * 15 + ph)) * (moving ? 2 : 0);
    const c = far ? shd(dark, -0.1) : col;
    limb2(ctx, lx, by + 1, kx, ky, fx, fy - 1.2, lw, c);
    if (!far) ell(ctx, kx, ky, lw * 0.6, lw * 0.5, shd(c, -0.06));
    rr(ctx, fx - lw * 0.6, fy - 2.4, lw * 1.25, 2.4, 0.5, hoof);
    ell(ctx, fx, fy - 3.2, lw * 0.55, 0.9, shd(c, 0.25)); // meia clara acima do casco
    if (socks) rr(ctx, fx - lw * 0.62, fy - 7.2, lw * 1.24, 4.6, 0.6, far ? '#d8d2c6' : '#f4f0e6'); // meias brancas
  };
  pata(-10, Math.PI, true); pata(9, 0, true);
  // cauda comprida (balança andando)
  const tw = moving ? Math.sin(anim * 9) * 0.25 : Math.sin(anim * 2.5) * 0.12;
  ctx.save(); ctx.translate(-15, top + 3); ctx.rotate(0.9 + tw);
  ell(ctx, 0, 6, 2.6, 7.5, mane, 0.15); ell(ctx, 1.2, 11, 2, 5, shd(mane, 0.1), 0.25); ctx.restore();
  // corpo: barriga, garupa e peito
  ell(ctx, 0, by, 15, 6.4, col);
  ell(ctx, -9, by - 0.6, 6.6, 7, col);
  ell(ctx, 9.5, by - 0.2, 6.6, 7.2, col);
  ell(ctx, 0.5, by + 3.4, 11, 2.6, dark);
  ell(ctx, -1, top + 1.6, 12, 1.8, 'rgba(0,0,0,0.12)');
  ell(ctx, 2, top + 0.8, 8, 1.1, light);
  pata(-7.5, 0, false); pata(11.5, Math.PI, false);
  // pescoço erguido e cabeça
  const nod = moving ? Math.sin(anim * 15) * 0.6 : Math.sin(anim * 2) * 0.3;
  const nx = 11, ny = top + 3, hx = 19, hy = top - 9 + nod;
  limb(ctx, nx, ny + 2, hx - 1, hy + 1, 7.5, col);
  limb(ctx, nx + 2, ny + 4, hx + 0.5, hy + 3, 3.2, light);
  ell(ctx, hx, hy, 4, 3.4, col, 0.25);
  ell(ctx, hx + 4.4, hy + 2.6, 3.2, 2.4, col, 0.55);       // focinho comprido
  ell(ctx, hx + 6.2, hy + 3.8, 1.9, 1.6, shd(col, -0.12), 0.5);
  ell(ctx, hx + 6.8, hy + 3.4, 0.6, 0.5, '#1a120a');           // narina
  ell(ctx, hx + 0.8, hy - 0.8, 1, 0.95, '#1a120a'); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(hx + 1, hy - 1.5, 0.5, 0.5);
  poly(ctx, [hx - 2.2, hy - 2, hx - 1.4, hy - 7, hx + 0.2, hy - 2.6], col); poly(ctx, [hx - 1.8, hy - 2.4, hx - 1.4, hy - 5.6, hx - 0.6, hy - 2.6], dark); // orelha
  // crina descendo pelo pescoço e topete
  for (let k = 0; k <= 5; k++) { const t = k / 5, mx = hx - 2.6 + (nx - 1 - (hx - 2.6)) * t, my = hy - 2 + (ny - 1 - (hy - 2)) * t; ell(ctx, mx - 1, my + 0.6, 2.2, 2.6, mane, -0.6); }
  ell(ctx, hx + 0.8, hy - 3.2, 1.6, 1.1, mane, 0.3);
  if (blaze) { ell(ctx, hx + 2.4, hy - 0.4, 1.1, 1.4, '#f4f0e6', 0.4); ell(ctx, hx + 4.6, hy + 1.8, 0.9, 1.4, '#f4f0e6', 0.6); } // estrela e listra na testa
  // rédea, sela e manta
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(hx + 4.6, hy + 3.4); ctx.lineTo(hx - 1.4, hy + 1.2); ctx.lineTo(4, top + 1); ctx.stroke();
  rr(ctx, -6, top - 0.6, 12, 5.4, 1.4, blanketC || '#7a1f2a'); rr(ctx, -6, top + 3.6, 12, 1.2, 0.4, '#d8b860');
  rr(ctx, -4, top - 2.4, 8, 3, 1.4, '#5a3a1e'); rr(ctx, -4.6, top - 3.2, 2.2, 2, 0.8, '#6b4423');
  ctx.restore();
}

// ====================================================================== peso e baús
const Store = {
  weight() { let w = 0; for (const k in P.inv) w += itemWeight(k) * P.inv[k]; return Math.round(w); },
  capacity() { const h = Ride.here(); return this.bag().cap + (h ? HORSE_CARRY : 0) + (h && P.cart ? CART_CARRY : 0); },
  bagLvl() { return U.clamp(P.bagLvl || 1, 1, BAG_LEVELS.length); },
  bag() { return BAG_LEVELS[this.bagLvl() - 1]; },
  nextBag() { return BAG_LEVELS[this.bagLvl()] || null; },
  // melhora a mochila na bancada
  upgradeBag() {
    const nb = this.nextBag();
    if (!nb) return false;
    if (!Game.nearStation('bancada')) { UI.msg('Melhore a mochila perto de uma Bancada de Trabalho.', 'bad'); return false; }
    if (!Inv.has(nb.cost)) { UI.msg('Faltam materiais para melhorar a mochila.', 'bad'); return false; }
    Inv.pay(nb.cost);
    P.bagLvl = this.bagLvl() + 1;
    UI.banner(`🎒 ${nb.name} (nível ${P.bagLvl})`);
    UI.msg(`Sua mochila agora carrega até ${nb.cap} de peso.`, 'gold');
    Sound.play('levelup');
    return true;
  },
  over() { return this.weight() > this.capacity(); },
  key(s) { return s.x + ',' + s.y; },
  box(s) { const k = this.key(s); if (!G.storage[k]) G.storage[k] = {}; return G.storage[k]; },
  move(s, k, n, toChest) {
    const box = this.box(s);
    const have = toChest ? Inv.free(k) : (box[k] || 0); // (o que está vestido fica no corpo)
    n = n === 'all' ? have : Math.min(+n, have);
    if (n <= 0) return;
    if (toChest) { Inv.add(k, -n); box[k] = (box[k] || 0) + n; }
    else { box[k] -= n; if (box[k] <= 0) delete box[k]; Inv.add(k, n); }
  },
  stashResources(s) {
    for (const k of Object.keys(P.inv)) if (['Recursos', 'Materiais'].includes(ITEMS[k].cat)) this.move(s, k, 'all', true);
  },
  // tudo o que está no baú vai para a mochila
  takeAll(s) {
    for (const k of Object.keys(this.box(s))) this.move(s, k, 'all', false);
    if (this.over()) UI.msg('🎒 A mochila passou da carga: você anda mais devagar.', 'bad');
  },
};

// ====================================================================== estações e clima
const Season = {
  idx(day) { return Calendar.season(day || G.day); },
  cur() { return SEASONS[this.idx()]; },
  winter() { return this.idx() === 3; },
  apply(announce) {
    const s = this.idx();
    if (World.season === s) return;
    World.season = s; World.chunks = new Map(); World.sprites = null;
    if (announce) {
      UI.banner(`${SEASONS[s].icon} Chegou o ${SEASONS[s].name}`);
      const tips = ['As plantações voltam a crescer e os rios correm cheios.', 'Dias longos e colheita farta.', 'Hora da grande colheita! As árvores ficam douradas.', 'Neve e frio: os lobos ficam famintos, a fome aperta e os rios congelam. Use roupas de pele!'];
      UI.msg(`${SEASONS[s].icon} ${SEASONS[s].name}: ${tips[s]}`, s === 3 ? 'bad' : 'gold');
    }
  },
  // clima muda algumas vezes por dia
  weather(dt) {
    const W = G.weather || (G.weather = { type: 'clear', t: 0, level: 0 });
    W.t -= dt;
    if (W.t <= 0) {
      const s = this.idx(), r = Math.random();
      const ck = typeof Clima !== 'undefined' ? Clima.rainHere(s) : null, storm = typeof Clima !== 'undefined' && (Clima.here() >= 0 && Clima.kind(Clima.here()) === 'tempestade') ? 0.45 : 0.06; // o tempo do mês no reino onde o herói está
      W.type = s === 3 ? (r < (ck === null ? 0.55 : ck) ? 'snow' : 'clear') : (r < (ck === null ? [0.3, 0.12, 0.38][s] : ck) ? (r < storm ? 'storm' : 'rain') : 'clear');
      // chuva e tempestade passam na metade do tempo do tempo bom
      W.t = W.type === 'clear' ? U.rnd(60, 160) : U.rnd(30, 80);
    }
    if (W.type === 'rain' || W.type === 'storm') G.rainedToday = true;
    const target = G.dungeon || W.type === 'clear' ? 0 : W.type === 'storm' ? 1 : 0.7;
    W.level += (target - W.level) * Math.min(1, dt * 0.5);
    // no deserto não chove nem neva: quanto mais deserto em volta do herói, menos chuva (ela some aos poucos ao entrar)
    let dsr = 0, tot = 0; const ptx = Math.floor(P.x / TILE), pty = Math.floor(P.y / TILE);
    if (!G.place) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { tot++; if (World.tile(ptx + i, pty + j) === T.DESERT) dsr++; }
    const want = tot ? U.clamp(1 - (dsr / tot - 0.15) / 0.5, 0, 1) : 1;
    W.local = W.local === undefined ? want : W.local + (want - W.local) * Math.min(1, dt * 1.2);
    Sound.setRain((W.type === 'snow' ? W.level * 0.15 : W.level) * W.local);
  },
  drawWeather(ctx, cw, ch) {
    const W = G.weather;
    if (!W || W.level * (W.local === undefined ? 1 : W.local) < 0.03 || G.dungeon || Places.room()) return;
    const t = G.realTime, lvl = W.level * (W.local === undefined ? 1 : W.local);
    ctx.save();
    if (W.type === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let k = 0; k < 220 * lvl; k++) {
        const x = (k * 97.3 + t * (18 + (k % 5) * 6) + Math.sin(t + k) * 12) % cw, y = (k * 61.7 + t * (40 + (k % 7) * 9)) % ch;
        ctx.fillRect(x, y, 2 + (k % 3 === 0), 2 + (k % 3 === 0));
      }
    } else {
      ctx.fillStyle = `rgba(20,30,50,${0.18 * lvl})`; ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = 'rgba(180,200,230,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 0; k < 260 * lvl; k++) {
        const x = (k * 89.1 + t * 120) % cw, y = (k * 53.3 + t * 900) % ch;
        ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14);
      }
      ctx.stroke();
      if (W.type === 'storm' && Math.random() < 0.004) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(0, 0, cw, ch); }
    }
    ctx.restore();
  },
};

// ====================================================================== espaços de salvamento
const Saves = {
  SLOTS: 3,
  key(n) { return 'medieval_slot_' + n; },
  metaKey(n) { return 'medieval_meta_' + n; },
  // os jogos ficam compactados (prefixo LZ1:); jogos antigos em JSON puro continuam abrindo
  read(n) {
    try {
      const raw = localStorage.getItem(this.key(n));
      if (!raw) return null;
      return JSON.parse(raw.startsWith('LZ1:') ? LZ.decompress(raw.slice(4)) : raw);
    } catch (e) { return null; }
  },
  infoOf(s, n) {
    return { slot: n, name: s.name + (s.surname ? ' ' + s.surname : ''), day: s.day, age: s.player.age, sex: s.player.sex, savedAt: s.savedAt || 0,
      ruled: (s.civs || []).filter(c => c.ruler === 'player').length, level: s.player.level, terrain: s.terrain || 1, isle: s.startIsle || 1,
      old: this.old(s) };
  },
  // terreno 15 (três continentes e dez reinos): os jogos de antes são de outro mundo e não abrem mais
  OLD_MSG: 'Este jogo foi salvo numa versão antiga do mundo (antes dos três continentes) e não pode mais ser aberto. Comece um jogo novo.',
  old(s) { return !s || (s.terrain || 1) < 15; },
  info(n) {
    try { const m = localStorage.getItem(this.metaKey(n)); if (m && localStorage.getItem(this.key(n))) { const o = JSON.parse(m); o.old = !(o.terrain >= 15); return o; } } catch (e) { /* sem resumo: lê o jogo inteiro */ }
    const s = this.read(n);
    if (!s || !s.player) return null;
    return this.infoOf(s, n);
  },
  // tamanho guardado (em KB) de cada espaço
  size(n) { try { const r = localStorage.getItem(this.key(n)); return r ? Math.round(r.length * 2 / 1024) : 0; } catch (e) { return 0; } },
  list() { return Array.from({ length: this.SLOTS }, (_, i) => this.info(i + 1)); },
  write(n, data) {
    const packed = 'LZ1:' + LZ.compress(JSON.stringify(data));
    localStorage.setItem(this.key(n), packed);
    this.persist();
    try { localStorage.setItem(this.metaKey(n), JSON.stringify(this.infoOf(data, n))); } catch (e) { /* o resumo é opcional */ }
    return packed.length;
  },
  // pede ao navegador para guardar os jogos como dados permanentes (não apagar sozinho quando falta espaço
  // ou o site fica um tempo sem ser aberto). Uma vez por sessão, quando há um jogo para guardar.
  persist() {
    if (this.persistAsked) return;
    this.persistAsked = true;
    try {
      const st = navigator.storage;
      if (!st || !st.persist) return;
      (st.persisted ? st.persisted() : Promise.resolve(false)).then(ok => ok ? true : st.persist()).then(ok => { this.persistent = !!ok; }).catch(() => {});
    } catch (e) { /* navegador sem esse recurso: os jogos continuam salvos normalmente */ }
  },
  remove(n) { localStorage.removeItem(this.key(n)); localStorage.removeItem(this.metaKey(n)); },
  firstFree() { const l = this.list(); const i = l.findIndex(x => !x); return i < 0 ? 0 : i + 1; },
  // jogos salvos da versão anterior vão para o espaço 1
  migrate() {
    try {
      const old = localStorage.getItem('medieval_save_v3');
      if (old && !localStorage.getItem(this.key(1))) localStorage.setItem(this.key(1), old);
      if (old) localStorage.removeItem('medieval_save_v3');
    } catch (e) { /* armazenamento indisponível */ }
  },
  download(data) {
    const name = `medieval_${String(data.name || 'heroi').replace(/[^\w]+/g, '_')}_dia${data.day}.json`;
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  exportSlot(n) { const d = this.read(n); if (d) this.download(d); },
  importFile(n, done) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const d = JSON.parse(rd.result);
          if (!d || !d.player || !d.seed || !d.obj) throw new Error('arquivo inválido');
          this.write(n, d);
          done(true);
        } catch (e) { Dialog.alert({ icon: '⚠️', title: 'Não foi possível importar', text: 'O arquivo não é um jogo salvo do MEDIEVAL.' }); done(false); }
      };
      rd.readAsText(f);
    };
    inp.click();
  },
};

// ====================================================================== geração do mundo em segundo plano
const WorldGen = {
  // monta o código do gerador dentro de um Web Worker para a tela de carregamento não travar
  workerSource() {
    const fnObj = (name, obj, keys) => `const ${name}={` + keys.map(k => typeof obj[k] === 'function' ? obj[k].toString() : `${k}:${JSON.stringify(obj[k])}`).join(',') + '};';
    return [
      `const TILE=${TILE},WORLD_W=${WORLD_W},WORLD_H=${WORLD_H},WORLD_PAD=${WORLD_PAD},DIRS4=${JSON.stringify(DIRS4)};`,
      `const T=${JSON.stringify(T)},TINFO=${JSON.stringify(TINFO)},OBJ=${JSON.stringify(OBJ)};`,
      `const CIV_DEFS=${JSON.stringify(CIV_DEFS)},VILLAGE_NAMES=${JSON.stringify(VILLAGE_NAMES)},BUILDINGS=${JSON.stringify(BUILDINGS)},CIV_STRUCTS=${JSON.stringify(CIV_STRUCTS)},CAVE_NAMES=${JSON.stringify(CAVE_NAMES)},ISLES=${JSON.stringify(ISLES)};`,
      fnObj('U', U, Object.keys(U)),
      MinHeap.toString() + ';',
      fnObj('Dungeon', Dungeon, ['placeCaves']),
      'const World={' + ['idx', 'inb', 'tile', 'generate', 'areaOk', 'areaFree', 'addStruct', 'findPath', 'carveRoad', 'isleElev'].map(k => World[k].toString()).join(',') + ',buildMinimap(){}};',
      `const MOUNT_CUT=${MOUNT_CUT};`,
      `onmessage=e=>{postMessage({hello:true});World.onProgress=(p,l)=>postMessage({progress:p,label:l});World.mountCut=e.data.cut;World.terrainV=e.data.terrain;World.startIsle=e.data.isle;
        const ok=World.generate(e.data.seed);
        if(!ok){postMessage({done:true,ok:false});return;}
        const W=World;
        postMessage({done:true,ok:true,seed:W.seed,tiles:W.tiles,obj:W.obj,objHp:W.objHp,terr:W.terr,sgrid:W.sgrid,elev:W.elev,structs:W.structs,
          villages:W.villages,capitals:W.capitals,camps:W.camps,islands:W.islands,caves:W.caves,start:W.start,startCabin:W.startCabin,
          isles:W.isles,isleOf:W.isleOf,isleN:W.isleN,starts:W.starts});};`,
    ].join('\n');
  },
  // terrain: versão do terreno (jogos salvos antigos guardam a versão 1); isle: o continente onde o herói nasce (1 a 3)
  run(seed, onProgress, terrain, isle) {
    World.startIsle = isle || 1;
    setWorldSize(terrain || TERRAIN_V); World.busy = true; World.terrainV = terrain || TERRAIN_V; // o mundo antigo não é desenhado enquanto o novo (de outro tamanho) é gerado
    const cut = TERRAIN_CUTS[terrain || TERRAIN_V];
    World.mountCut = cut;
    return new Promise(res => { const resolve = ok => { World.busy = false; res(ok); };
      let finished = false;
      const sync = () => {
        if (finished) return;
        finished = true;
        if (onProgress) onProgress(0.15, 'Erguendo montanhas, florestas e reinos'); // sem Web Worker (ex.: aberto do arquivo): tudo de uma vez
        // dá tempo de a tela de carregamento aparecer antes do trabalho pesado
        setTimeout(() => { World.onProgress = null; const ok = World.generate(seed); if (ok) { World.thinMountains(); World.buildMinimap(); } resolve(ok); }, 60);
      };
      let w, alive = false;
      if (this.forceSync || typeof Worker === 'undefined') { sync(); return; }
      try { w = new Worker(URL.createObjectURL(new Blob([this.workerSource()], { type: 'text/javascript' }))); } catch (e) { setTimeout(sync, 30); return; }
      // se o navegador bloquear o worker (alguns bloqueiam em arquivos locais), gera do jeito normal
      const watchdog = setTimeout(() => { if (!alive) { w.terminate(); sync(); } }, 2500);
      const timeout = setTimeout(() => { w.terminate(); sync(); }, 60000);
      w.onerror = () => { clearTimeout(timeout); clearTimeout(watchdog); w.terminate(); sync(); };
      w.onmessage = ev => {
        const d = ev.data;
        if (d.hello) { alive = true; return; }
        if (!d.done) { if (onProgress) onProgress(d.progress, d.label); return; }
        if (finished) return;
        finished = true;
        clearTimeout(timeout); clearTimeout(watchdog); w.terminate();
        if (!d.ok) { resolve(false); return; }
        delete d.hello;
        Object.assign(World, d);
        delete World.done; delete World.ok;
        World.regrow = []; World.chunks = new Map(); World.shakes = new Map(); World.sprites = null; World.season = -1;
        World.thinMountains(); World.buildMinimap();
        resolve(true);
      };
      w.postMessage({ seed, cut, terrain: terrain || TERRAIN_V, isle: World.startIsle });
    });
  },
};
