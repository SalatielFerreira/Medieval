'use strict';
// 🏯 Fortalezas dos ricos: moradores poderosos e com dinheiro (que não são da realeza) erguem, com o andar do jogo, a
// fortaleza deles no campo — muros e um portão em volta de uma casa do tamanho da riqueza (cabana, casa ou casarão),
// baús com o tesouro (moedas, lingotes de ouro, prata e mithril, gemas e itens raros), soldados com a cor da família e,
// nas maiores, uma torre com arqueiro.
//  • Nenhuma vem pronta: todo mês cada rico junta vontade (mais rápido quanto mais rico e poderoso) e, quando chega a hora,
//    escolhe um lugar livre perto da vila dele e constrói (no máximo uma nova por mês).
//  • O portão fica trancado para estranhos; os amigos do senhor (amizade 45+) entram. No portão: atacar a fortaleza.
//  • Quem matar todos os soldados e o arqueiro fica com ela: você (ou os seus capangas) → a fortaleza vira sua de verdade
//    (muros, portão, casa, baús com o tesouro e a torre: dá para demolir e fazer o que quiser); outro senhor → passa a ser
//    dele. Sem herdeiro, ela fica abandonada e o primeiro que chegar toma.
const RF_TIERS = [
  { n: 'Fortim', w: 9, h: 8, house: ['rf_cabin', 4, 2, 2, 2], chests: [[2, 2]], sold: 3, tower: null, gate: [4, 7], yard: [4, 6] },
  { n: 'Fortaleza', w: 11, h: 9, house: ['rf_house', 5, 2, 2, 2], chests: [[2, 2], [2, 4]], sold: 5, tower: null, gate: [5, 8], yard: [4, 7] },
  { n: 'Grande fortaleza', w: 13, h: 10, house: ['rf_manor', 5, 2, 3, 3], chests: [[2, 2], [2, 4], [2, 6]], sold: 7, tower: [9, 2], gate: [6, 9], yard: [5, 8] },
];
const RF_AS = { rf_cabin: 'cabin', rf_house: 'house', rf_manor: 'manor', rf_chest: 'chest', rf_tower: 'archer_tower' };
const RF_MAX = 8, RF_MIN = 800, RF_WANT = 4, RF_PAY = 12, RF_NEAR = 34;
const RF_RARE = ['ancient_blade', 'crystal_crown', 'royal_sword', 'royal_helm', 'silk_hood', 'silver_ring', 'gold_ring', 'gem_ring', 'brooch', 'amber'];
// as peças da fortaleza (as dos ricos têm tipo próprio; na hora de desenhar viram a casa, o baú e a torre de sempre)
Object.assign(CIV_STRUCTS, {
  rf_cabin: { name: 'Casa da fortaleza', blocks: true }, rf_house: { name: 'Casa da fortaleza', blocks: true }, rf_manor: { name: 'Casarão da fortaleza', blocks: true },
  rf_chest: { name: 'Baú do tesouro', blocks: true }, rf_tower: { name: 'Torre do arqueiro', blocks: true },
});
// os soldados e o arqueiro (do lado da fortaleza: só brigam com quem atacar)
Object.assign(CREATURES, {
  fguard: { name: 'Soldado da fortaleza', hp: 78, dmg: 11, speed: 86, r: 10, faction: 'fort', gold: [6, 16], xp: 28, aggro: 9 },
  farcher: { name: 'Arqueiro da torre', hp: 64, dmg: 12, speed: 80, r: 10, faction: 'fort', gold: [10, 22], xp: 34, aggro: 10 },
});
// lingote de mithril: o metal raro dos tesouros
// (a expansão já traz o lingote, com preço e receita: só cria se faltar, sem mudar o valor que ordena as receitas)
if (!ITEMS.mithril_bar) ITEMS.mithril_bar = { name: 'Lingote de Mithril', icon: '💠', cat: 'Materiais', price: 160 };
ITEMS.mithril_bar.key = 'mithril_bar';
if (typeof MAT !== 'undefined' && !MAT.mithril) MAT.mithril = ['#a9dcec', '#4f8299', '#effcff'];
if (typeof ART_ITEMS !== 'undefined' && !ART_ITEMS.mithril_bar) ART_ITEMS.mithril_bar = ['bar', 'mithril'];

const RF = {
  st: new Map(), // id → as peças no mapa { walls, gate, house, chests, tower }
  t: 0,
  S() { const u = G.urban || (G.urban = {}); const r = u.rf || (u.rf = { list: [], seq: 1, taken: [] }); r.taken = r.taken || []; return r; },
  list() { return this.S().list; },
  get(id) { return this.list().find(r => r.id === id) || null; },
  tier(r) { return RF_TIERS[r.tier] || RF_TIERS[0]; },
  lord(r) { const p = r.lord !== null && r.lord !== undefined ? People.get(r.lord) : null; return p && p.alive ? p : null; },
  fam(r) { return r.fam !== null && r.fam !== undefined ? Families.get(r.fam) : null; },
  color(r) { const f = this.fam(r); return (f && f.color) || '#7a6a58'; },
  abandoned(r) { return !this.lord(r); },
  name(r) { const p = this.lord(r); return p ? `${this.tier(r).n} de ${People.full(p)}` : `${this.tier(r).n} abandonada${r.nm ? ` (dos ${r.nm})` : ''}`; },
  box(r) { const T0 = this.tier(r); return { x0: r.x, y0: r.y, x1: r.x + T0.w - 1, y1: r.y + T0.h - 1 }; },
  center(r) { const T0 = this.tier(r); return { x: r.x + T0.w / 2, y: r.y + T0.h / 2 }; },
  inside(r, tx, ty) { const b = this.box(r); return tx > b.x0 && tx < b.x1 && ty > b.y0 && ty < b.y1; },
  ofStruct(s) { return s && s.rf ? this.get(s.rf) : null; },
  ofGate(s) { const r = this.ofStruct(s); return r && s.type === 'vgate' ? r : null; },

  // ---------------------------------------------------------------- quem pode
  royal(p) {
    if (G.civs.some(c => c && !c.dead && c.rulerId === p.id)) return true;
    if (['ruler', 'consort', 'heir', 'prince'].includes(p.rank) || p.royal) return true;
    const f = Families.of(p); return !!(f && f.seat === 'castle');
  },
  money(p) { const f = Families.of(p); return Math.round(People.purse(p) + ((f && f.wealth) || 0)); },
  // o poder: o dinheiro mais os cargos (governador, conselheiro, cavaleiro, fidalgo) e os negócios da família
  score(p) {
    const f = Families.of(p);
    let s = this.money(p);
    if (Urban.vilOf && Urban.vilOf(p) >= 0) s += 300;
    if (p.council) s += 200;
    if (p.rank === 'knight' || p.rank === 'captain') s += 150;
    if (p.gentry) s += 150;
    if (f && f.biz) s += f.biz.length * 100;
    return s;
  },
  eligible(p) {
    if (!p || !p.alive || p.age < 25 || p.age > 75 || p.capanga || p.hostile || p.spouse === 'player' || p.kin) return false;
    const f = Families.of(p); if (!f || f.player || this.royal(p)) return false;
    if (typeof Court !== 'undefined' && Court.relLabel && Court.relLabel(p)) return false; // a sua família não
    return !this.list().some(r => r.fam === f.id || r.lord === p.id);
  },
  tierFor(score) { return score >= 1500 ? 2 : score >= 1050 ? 1 : 0; },
  homeOf(p) {
    const h = p.home || {};
    if (h.type === 'village' && World.villages[h.idx]) return World.villages[h.idx];
    if (h.type === 'castle' && World.capitals[h.idx]) return World.capitals[h.idx];
    const v = World.villages.find(v => v && !v.ruin && v.civ === p.civ); return v || World.capitals[0];
  },

  // ---------------------------------------------------------------- o lugar
  okTile(i) {
    const t = World.tiles[i];
    if (!TINFO[t] || !TINFO[t].walk || World.isWater(t)) return false;
    if (t === T.ROAD || t === T.BRIDGE || t === T.SWAMP || t === T.MOUNT) return false;
    return World.sgrid[i] < 0; // (árvores, pedras e veios: o construtor limpa o terreno)
  },
  fits(x, y, T0) {
    // a área toda, com um bloco de folga em volta (e dois na frente do portão)
    for (let j = y - 1; j < y + T0.h + 2; j++) for (let i = x - 1; i < x + T0.w + 1; i++) { if (!World.inb(i, j) || !this.okTile(World.idx(i, j))) return false; }
    return true;
  },
  spot(p, T0) {
    const home = this.homeOf(p), px = P.x / TILE, py = P.y / TILE;
    for (let tries = 0; tries < 700; tries++) {
      const a = Math.random() * Math.PI * 2, d = U.rnd(22, 58);
      const x = Math.round(home.x + Math.cos(a) * d - T0.w / 2), y = Math.round(home.y + Math.sin(a) * d - T0.h / 2);
      const cx = x + T0.w / 2, cy = y + T0.h / 2;
      if (x < 3 || y < 3 || x + T0.w > WORLD_W - 3 || y + T0.h > WORLD_H - 3) continue;
      if (U.dist(cx, cy, px, py) < 30) continue; // não nasce na frente do herói
      if (World.villages.some(v => v && U.dist(cx, cy, v.x, v.y) < 23)) continue;
      if (World.capitals.some(c => U.dist(cx, cy, c.x, c.y) < 26)) continue;
      if ((World.camps || []).some(c => U.dist(cx, cy, c.x, c.y) < 14)) continue;
      if ((World.islands || []).some(is => U.dist(cx, cy, is.x, is.y) < is.r * 1.3)) continue;
      if (this.list().some(r => { const c = this.center(r); return U.dist(cx, cy, c.x, c.y) < 20; })) continue;
      if (!this.fits(x, y, T0)) continue;
      let near = false; // longe das suas construções
      for (const s of World.structs) if (s && !s.removed && s.owner === 'player' && Math.abs(s.x - cx) < 10 && Math.abs(s.y - cy) < 10) { near = true; break; }
      if (near) continue;
      return { x, y };
    }
    return null;
  },

  // ---------------------------------------------------------------- as peças no mapa
  pieces(r) {
    const T0 = this.tier(r), out = [], [gx, gy] = T0.gate;
    for (let j = 0; j < T0.h; j++) for (let i = 0; i < T0.w; i++) {
      if (i > 0 && i < T0.w - 1 && j > 0 && j < T0.h - 1) continue;
      out.push(i === gx && j === gy ? { t: 'vgate', x: r.x + i, y: r.y + j, w: 1, h: 1 } : { t: 'vwall', x: r.x + i, y: r.y + j, w: 1, h: 1 });
    }
    const [ht, hx, hy, hw, hh] = T0.house; out.push({ t: ht, x: r.x + hx, y: r.y + hy, w: hw, h: hh, house: true });
    for (const [cx, cy] of T0.chests) out.push({ t: 'rf_chest', x: r.x + cx, y: r.y + cy, w: 1, h: 1 });
    if (T0.tower) out.push({ t: 'rf_tower', x: r.x + T0.tower[0], y: r.y + T0.tower[1], w: 2, h: 2 });
    return out;
  },
  // o terreno limpo (árvores, pedras e veios saem; refeito a cada carregamento)
  clear(x, y, w, h) { for (let j = y - 1; j < y + h + 2; j++) for (let i = x - 1; i < x + w + 1; i++) if (World.inb(i, j)) World.obj[World.idx(i, j)] = 0; },
  place(r) {
    this.clear(r.x, r.y, this.tier(r).w, this.tier(r).h);
    const map = { walls: [], gate: null, house: null, chests: [], tower: null };
    for (const q of this.pieces(r)) {
      let ok = true; for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) if (World.sgrid[World.idx(i, j)] >= 0) ok = false;
      if (!ok) continue; // (algo ocupou o lugar: fica o vão)
      const s = World.addStruct(q.t, q.x, q.y, q.w, q.h, 'rico', { rf: r.id, village: -1 });
      if (q.t === 'vwall') map.walls.push(s); else if (q.t === 'vgate') map.gate = s; else if (q.t === 'rf_chest') map.chests.push(s); else if (q.t === 'rf_tower') map.tower = s; else map.house = s;
    }
    this.st.set(r.id, map);
    if (map.gate) { this.gateRules(r); Gate.apply(map.gate); }
    Fort.dirty = true; World.chunks.clear();
    if (World.touchArea) World.touchArea(r.x - 1, r.y - 1, this.tier(r).w + 2, this.tier(r).h + 2);
    return map;
  },
  placeAll() { this.st.clear(); for (const t of this.S().taken) if (t.w) this.clear(t.x, t.y, t.w, t.h); for (const r of this.list()) this.place(r); },
  gateRules(r) {
    const m = this.st.get(r.id); if (!m || !m.gate) return;
    const d = Gate.data(m.gate);
    d.toll = 0; d.fee = 0; d.search = false; d.curfew = false; d.warBlock = false; d.auto = true;
    d.manual = r.broken || this.abandoned(r) ? 'open' : 'closed';
    Gate.apply(m.gate);
  },

  // ---------------------------------------------------------------- construir
  build(p, reuse) {
    const sc = this.score(p), f = Families.of(p);
    if (reuse) { // toma a fortaleza abandonada
      const r = reuse; r.fam = f.id; r.lord = p.id; r.nm = p.surname; r.sold = Math.min(this.tier(r).sold, 2); r.archer = !!this.tier(r).tower; r.broken = false; r.angry = false;
      this.pay(p, Math.round(this.money(p) * 0.25));
      this.gateRules(r); World.chunks.clear();
      this.news(`🏯 ${People.full(p)} tomou para si a fortaleza abandonada perto de ${this.near(r)}.`);
      return r;
    }
    const tier = this.tierFor(sc), T0 = RF_TIERS[tier], sp = this.spot(p, T0);
    if (!sp) return null;
    const spend = this.pay(p, Math.round(this.money(p) * 0.55));
    const S = this.S(), r = { id: S.seq++, fam: f.id, lord: p.id, nm: p.surname, tier, x: sp.x, y: sp.y, sold: T0.sold, archer: !!T0.tower, gold: Math.round(spend * 0.5) + (tier + 1) * 80, angry: false, broken: false, day: G.day, months: 0 };
    S.list.push(r);
    this.place(r);
    this.fill(r);
    this.news(`🏯 ${People.full(p)}, ${People.title(p).toLowerCase()}, ergueu ${T0.n === 'Fortim' ? 'um fortim' : 'uma ' + T0.n.toLowerCase()} perto de ${this.near(r)}, com ${T0.sold} soldados${T0.tower ? ' e uma torre de arqueiro' : ''}.`);
    return r;
  },
  // o dinheiro sai da família e depois da bolsa (sempre sobra um pouco)
  pay(p, n) {
    const f = Families.of(p); let left = n;
    if (f) { const a = Math.max(0, Math.min(left, (f.wealth || 0) - 60)); f.wealth -= a; left -= a; }
    const b = Math.max(0, Math.min(left, People.purse(p) - 60)); p.purse = People.purse(p) - b; left -= b;
    return n - left;
  },
  near(r) { const c = this.center(r), vi = Urban.villageNear ? Urban.villageNear(c.x, c.y, 90) : -1, v = World.villages[vi]; return v ? v.name : 'as terras livres'; },
  news(t) { if (typeof Diplo !== 'undefined' && Diplo.chronicle) Diplo.chronicle(t); },
  // o tesouro nos baús
  fill(r) {
    const m = this.st.get(r.id); if (!m || !m.chests.length) return;
    const t = r.tier, put = [], add = (k, n) => { if (ITEMS[k] && n > 0) put.push([k, n]); };
    add('gold_bar', U.rint(1, 2) + t); add('silver_bar', U.rint(2, 3) + t * 2);
    add('mithril_bar', t === 0 ? U.rint(0, 1) : t === 1 ? U.rint(1, 2) : U.rint(2, 4));
    add('gem', U.rint(0, 1) + t); add('ancient_coin', U.rint(1, 3) + t);
    const rare = RF_RARE.filter(k => ITEMS[k]);
    const nr = t === 2 ? 1 + (Math.random() < 0.4 ? 1 : 0) : Math.random() < (t ? 0.5 : 0.25) ? 1 : 0;
    for (let k = 0; k < nr && rare.length; k++) add(U.pick(rare), 1);
    put.forEach(([k, n], i) => { const box = Store.box(m.chests[i % m.chests.length]); box[k] = (box[k] || 0) + n; });
  },
  treasure(r) {
    const m = this.st.get(r.id), tot = {};
    for (const c of (m && m.chests) || []) { const b = G.storage[Store.key(c)] || {}; for (const k in b) tot[k] = (tot[k] || 0) + b[k]; }
    return tot;
  },

  // ---------------------------------------------------------------- todo mês
  monthTick() {
    if (!World.structs) return;
    const S = this.S();
    for (const r of S.list.slice()) {
      r.months = (r.months || 0) + 1;
      const T0 = this.tier(r), far = this.far(r);
      // o senhor morreu: herda o chefe da família; sem ninguém, fica abandonada
      if (!this.lord(r) && r.lord !== null) {
        const f = this.fam(r), h = f ? Families.head(f) : null;
        if (h && h.alive && h.age >= 16 && !this.royal(h)) { r.lord = h.id; this.news(`🏯 ${People.full(h)} herdou a fortaleza da família.`); }
        else { r.lord = null; r.fam = null; r.sold = 0; r.archer = false; this.gateRules(r); this.news(`🏯 A fortaleza perto de ${this.near(r)} ficou abandonada: não sobrou ninguém da família.`); continue; }
      }
      if (this.abandoned(r)) continue;
      const f = this.fam(r), p = this.lord(r);
      // a raiva passa (se você está longe): o portão é consertado
      if (far && (r.angry || r.broken)) { r.angry = false; r.broken = false; this.gateRules(r); }
      // contrata de volta os soldados e o arqueiro
      if (far && r.sold < T0.sold && f && f.wealth >= RF_PAY) { f.wealth -= RF_PAY; r.sold++; }
      if (far && T0.tower && !r.archer && f && f.wealth >= RF_PAY * 2) { f.wealth -= RF_PAY * 2; r.archer = true; }
      // o tesouro cresce
      r.gold = (r.gold || 0) + Math.round(this.score(p) * 0.012) + U.rint(5, 20) * (r.tier + 1);
      if (r.months % 4 === 0) { const m = this.st.get(r.id); if (m && m.chests.length) { const k = U.pick(['gold_bar', 'silver_bar', 'silver_bar', 'mithril_bar', 'gem']); const b = Store.box(U.pick(m.chests)); b[k] = (b[k] || 0) + 1; } }
      // outro senhor ataca (longe de você: a briga é contada)
      if (far && Math.random() < 0.05) this.raid(r);
    }
    // a vontade de ter a fortaleza (mais rápido quanto mais rico e poderoso) e quem constrói este mês
    const alive = S.list.filter(r => !this.abandoned(r)).length;
    let best = null;
    for (const p of People.living()) {
      if (!this.eligible(p)) { if (p.rfWant) p.rfWant = 0; continue; }
      const sc = this.score(p);
      if (sc < RF_MIN) { p.rfWant = Math.max(0, (p.rfWant || 0) - 0.5); continue; }
      p.rfWant = (p.rfWant || 0) + sc / 1000 * U.rnd(0.6, 1.4);
      if (p.rfWant >= RF_WANT && (!best || p.rfWant > best.rfWant)) best = p;
    }
    if (best) {
      const ab = S.list.find(r => this.abandoned(r) && this.far(r));
      if (ab) { this.build(best, ab); best.rfWant = 0; }
      else if (alive < RF_MAX && this.build(best)) best.rfWant = 0;
    }
  },
  far(r) { const c = this.center(r), A = Game.anchor(); return U.dist(c.x, c.y, A.x / TILE, A.y / TILE) > 60; },
  raid(r) {
    const c = this.center(r);
    const rv = this.list().filter(o => o !== r && !this.abandoned(o) && o.fam !== r.fam && o.sold >= 2 && U.dist(c.x, c.y, this.center(o).x, this.center(o).y) < 100).sort((a, b) => b.sold - a.sold)[0];
    if (!rv) return;
    const att = rv.sold * U.rnd(0.6, 1.4), def = (r.sold + (r.archer ? 2 : 0)) * U.rnd(0.8, 1.5);
    if (att > def) {
      const won = Math.max(1, Math.floor(rv.sold / 2)), old = this.lord(r), nl = this.lord(rv);
      rv.sold -= won; r.sold = won; r.archer = false; r.fam = rv.fam; r.lord = rv.lord; r.nm = nl ? nl.surname : r.nm; r.angry = false; r.broken = false;
      this.gateRules(r); World.chunks.clear();
      this.news(`⚔️ Os soldados de ${nl ? People.full(nl) : 'um senhor rival'} tomaram a fortaleza de ${old ? People.full(old) : 'um rival'}.`);
    } else { rv.sold = Math.max(0, rv.sold - U.rint(1, 2)); r.sold = Math.max(1, r.sold - U.rint(0, 1)); }
  },

  // ---------------------------------------------------------------- os soldados (perto de você)
  ents(r) { return G.ents.filter(e => !e.dead && e.rf === r.id); },
  yardSpot(r) {
    const T0 = this.tier(r), [y0, y1] = T0.yard;
    for (let k = 0; k < 30; k++) {
      const tx = r.x + U.rint(1, T0.w - 2), ty = r.y + U.rint(y0, y1), i = World.idx(tx, ty);
      if (World.sgrid[i] < 0) return { x: (tx + 0.5) * TILE, y: (ty + 0.8) * TILE };
    }
    const c = this.center(r); return { x: c.x * TILE, y: (r.y + y1 + 0.8) * TILE };
  },
  archerHome(r) { const m = this.st.get(r.id), t = m && m.tower; return t ? { x: (t.x + 1) * TILE, y: (t.y + t.h) * TILE + 8 } : null; },
  tick(dt) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.5;
    if (G.state !== 'play' || G.dungeon || G.place || !World.sgrid) return;
    const A = Game.anchor();
    for (const r of this.list()) {
      const c = this.center(r), d = U.dist(c.x, c.y, A.x / TILE, A.y / TILE);
      if (d > RF_NEAR || this.abandoned(r)) continue;
      const L = this.ents(r), sold = L.filter(e => e.kind === 'fguard'), arc = L.find(e => e.kind === 'farcher');
      if (sold.length < r.sold) { const sp = this.yardSpot(r), e = Game.spawn('fguard', sp.x, sp.y, { leash: r.angry ? 14 : 4 }); e.rf = r.id; e.famColor = this.color(r); e.name = `Soldado de ${this.lord(r) ? this.lord(r).surname : 'fortaleza'}`; if (r.angry) e.angry = true; e.home = { x: sp.x, y: sp.y }; }
      const ah = this.archerHome(r);
      if (r.archer && ah && !arc) { const e = Game.spawn('farcher', ah.x, ah.y, { leash: 1 }); e.rf = r.id; e.rfArcher = true; e.famColor = this.color(r); e.name = `Arqueiro de ${this.lord(r) ? this.lord(r).surname : 'fortaleza'}`; if (r.angry) e.angry = true; }
      if (arc && r.angry) this.shoot(r, arc, dt);
    }
  },
  // o arqueiro atira de cima da torre por cima dos muros (a flecha sai do lado de fora, na direção do alvo)
  shoot(r, e) {
    e.shotT = (e.shotT || 0) - 0.5; if (e.shotT > 0) return;
    let tg = null, bd = 9.5 * TILE;
    const cand = [P, ...Game.allies()];
    for (const t of cand) { if (t.dead || (t === P && P.hp <= 0)) continue; const dd = U.dist(t.x, t.y, e.x, e.y); if (dd < bd) { bd = dd; tg = t; } }
    if (!tg) return;
    const a = Math.atan2(tg.y - e.y, tg.x - e.x), b = this.box(r), outT = !this.inside(r, Math.floor(tg.x / TILE), Math.floor(tg.y / TILE));
    let sx = e.x, sy = e.y, ok = false;
    for (let k = 0; k < 90; k++) {
      sx += Math.cos(a) * 6; sy += Math.sin(a) * 6;
      if (U.dist(sx, sy, tg.x, tg.y) < 22) { ok = true; break; }
      const tx = Math.floor(sx / TILE), ty = Math.floor(sy / TILE); if (!World.inb(tx, ty)) break;
      const i = World.idx(tx, ty), blk = World.sgrid[i] >= 0 && World.structs[World.sgrid[i]].blocks;
      const out = tx < b.x0 || tx > b.x1 || ty < b.y0 || ty > b.y1;
      if (!blk && (!outT || out)) { ok = true; break; }
    }
    if (!ok) return;
    Ranged.fire(e, a, e.dmg, 'arrow');
    const pr = Ranged.projs[Ranged.projs.length - 1]; if (pr) { pr.x = sx; pr.y = sy - 14; }
    e.swing = 0.25; e.aim = a; e.dir = Math.cos(a) < 0 ? -1 : 1; e.shotT = 1.7;
    Sound.play('bow', { vol: 0.55 });
  },
  // atacar: os soldados e o arqueiro brigam, o portão é arrombado e o senhor vira seu inimigo
  anger(r, gate) {
    if (!r || this.abandoned(r)) return;
    const first = !r.angry;
    r.angry = true; if (gate) r.broken = true;
    for (const e of this.ents(r)) { e.angry = true; e.leash = 14 * TILE; }
    if (gate) this.gateRules(r);
    if (first) {
      const p = this.lord(r); if (p) { People.addAff(p, -40); p.rfFoe = true; }
      UI.msg(`⚔️ Os soldados ${p ? `de ${People.full(p)}` : 'da fortaleza'} vão lutar! Quem matar todos${r.archer ? ' (o arqueiro da torre também)' : ''} fica com a fortaleza.`, 'bad', true);
    }
  },
  // um soldado ou o arqueiro caiu
  killed(e, src) {
    const r = this.get(e.rf); if (!r) return;
    if (e.kind === 'farcher') r.archer = false; else r.sold = Math.max(0, r.sold - 1);
    const byPlayer = src === P || (src && fac(src) === 'player');
    if (byPlayer && !r.angry) this.anger(r, false);
    if (r.sold > 0 || r.archer) { if (byPlayer && this.ents(r).length) UI.msg(`🏯 Faltam ${r.sold} ${r.sold === 1 ? 'soldado' : 'soldados'}${r.archer ? ' e o arqueiro da torre' : ''}.`); return; }
    if (byPlayer) this.capture(r, 'player');
    else if (src && src.npc && src.npc.alive && Families.of(src.npc) && Families.of(src.npc).id !== r.fam && this.eligible(src.npc)) this.capture(r, src.npc);
  },

  // ---------------------------------------------------------------- tomar
  capture(r, who) {
    const m = this.st.get(r.id), old = this.lord(r), name = this.name(r);
    if (who !== 'player') { // outro senhor
      const f = Families.of(who); r.fam = f.id; r.lord = who.id; r.nm = who.surname; r.sold = 1; r.archer = false; r.angry = false; r.broken = false;
      this.gateRules(r); World.chunks.clear(); this.news(`⚔️ ${People.full(who)} tomou a fortaleza de ${old ? People.full(old) : 'um rival'}.`);
      return;
    }
    // a fortaleza vira sua: muros e portão (como os que você ergue), casa, baús e torre (como as suas construções)
    if (m) {
      for (const s of [...m.walls, m.gate].filter(Boolean)) {
        if (s.removed) continue;
        const vi = Urban.villageNear ? Urban.villageNear(s.x, s.y, 200) : -1;
        delete s.rf; s.byP = true; s.added = true; s.village = vi; s.owner = vi >= 0 && World.villages[vi] ? World.villages[vi].civ : 0;
        Urban.E().added.push({ type: s.type, x: s.x, y: s.y, village: vi, byP: true });
      }
      if (m.gate && !m.gate.removed) { const d = Gate.data(m.gate); d.manual = null; d.fee = 0; d.toll = 0; d.auto = true; d.broken = false; d.alarm = 0; Gate.apply(m.gate); }
      for (const s of [m.house, ...m.chests, m.tower].filter(Boolean)) {
        if (s.removed) continue;
        const as = RF_AS[s.type]; if (!as || !BUILDINGS[as]) continue;
        delete s.rf; s.type = as; s.owner = 'player'; s.built = true; s.blocks = BUILDINGS[as].blocks; s.okey = as + '@' + s.x + ',' + s.y;
      }
    }
    for (const e of G.ents) if (e.rf === r.id && !e.dead) e.dead = true;
    const gold = Math.round(r.gold || 0), tr = this.treasure(r);
    P.gold += gold;
    if (old) { People.addAff(old, -30); old.rfFoe = true; }
    const S = this.S(); S.list.splice(S.list.indexOf(r), 1); S.taken.push({ name, day: G.day, by: 'player', x: r.x, y: r.y, w: this.tier(r).w, h: this.tier(r).h });
    this.st.delete(r.id);
    Fort.dirty = true; World.chunks.clear(); if (World.buildMinimap) World.buildMinimap();
    const items = Object.entries(tr).map(([k, n]) => `${n} ${ITEMS[k] ? ITEMS[k].name : k}`).join(', ');
    Sound.play('chest'); Sound.play('coin');
    UI.banner('🏯 Fortaleza tomada!');
    UI.msg(`Você tomou ${name}: ${gold.toLocaleString('pt-BR')} 🪙 do tesouro${items ? ` e, nos baús, ${items}` : ''}. Muros, portão, casa, baús${m && m.tower ? ' e torre' : ''} agora são seus (o portão abre a janela da fortaleza).`, 'gold', true);
    this.news(`🏯 ${G.name} tomou ${name}.`);
    if (typeof Progress !== 'undefined') Progress.add('rforts');
  },

  // ---------------------------------------------------------------- a janela (no portão)
  show(id) {
    const r = this.get(id); if (!r) { UI.msg('Essa fortaleza não existe mais.', 'bad'); return; }
    const T0 = this.tier(r), p = this.lord(r), f = this.fam(r), esc = UI.esc.bind(UI), tr = this.treasure(r);
    const aff = p ? Math.round(p.aff || 0) : 0, friend = p && aff >= 45 && !r.angry;
    const arms = f && Families.armsSvg ? `<span class="rf-arms">${Families.armsSvg(f, 46)}</span>` : '<span class="rf-arms rf-none">🏯</span>';
    const bars = ['gold_bar', 'silver_bar', 'mithril_bar', 'gem'].filter(k => tr[k]).map(k => `${ITEMS[k].name.replace('Lingote de ', '')}`).join(', ');
    const status = this.abandoned(r) ? ['Abandonada', 'sem senhor e sem soldados: o primeiro que chegar toma'] : r.angry ? ['Em combate', `faltam ${r.sold} ${r.sold === 1 ? 'soldado' : 'soldados'}${r.archer ? ' e o arqueiro da torre' : ''}`] : friend ? ['Portão aberto para você', `você é amigo de ${p.name} (amizade ${aff})`] : ['Portão trancado', 'os soldados não deixam estranhos entrarem'];
    const btns = this.abandoned(r) ? `<button class="primary" data-act="rf" data-op="claim" data-i="${r.id}">🏯 Tomar a fortaleza abandonada</button>`
      : r.angry ? `<small class="muted">Derrote todos os soldados${r.archer ? ' e o arqueiro lá em cima da torre' : ''}: a fortaleza passa a ser sua.</small>`
        : `<button class="danger" data-act="rf" data-op="attack" data-i="${r.id}">⚔️ Atacar a fortaleza</button>`;
    const kv = (k, v) => `<div class="gt-kv"><span>${k}</span><b>${v}</b></div>`;
    const body = `<div class="rf">
      <div class="rf-top">${arms}<div><small>${T0.n} · perto de ${esc(this.near(r))}</small><h3>${esc(status[0])}</h3><i>${esc(status[1])}</i></div>
        <div class="gt-who"><small>Senhor</small><b>${p ? esc(People.full(p)) : '—'}</b><i>${p ? esc(People.title(p)) + (aff ? ` · amizade ${aff}` : '') : 'ninguém'}</i></div></div>
      <div class="rf-cols"><div class="card gt-c"><div class="sec">🛡️ A defesa</div>
          ${kv('⚔️ Soldados', `${r.sold}/${T0.sold}`)}${kv('🏹 Arqueiro na torre', T0.tower ? (r.archer ? 'sim' : 'caiu') : 'sem torre')}
          ${kv('🏠 Casa', BUILDINGS[RF_AS[T0.house[0]]].name)}${kv('📦 Baús', T0.chests.length)}</div>
        <div class="card gt-c"><div class="sec">💰 O tesouro (o que dizem)</div>
          ${kv('🪙 Moedas', `~${(Math.round((r.gold || 0) / 50) * 50).toLocaleString('pt-BR')}`)}${kv('🥇 Nos baús', bars || 'pouca coisa')}
          <small class="muted">Quem tomar a fortaleza leva as moedas, e os baús (com tudo dentro) passam a ser dele.</small></div></div>
      <div class="rf-act">${btns}</div></div>`;
    UI.open(this.name(r), body, 'showRFort', [id], p ? `Senhor: ${People.full(p)}` : 'Abandonada');
  },
  act(d) {
    const r = this.get(+d.i); if (!r) return;
    if (d.op === 'attack') {
      const p = this.lord(r);
      Dialog.confirm({ icon: '⚔️', title: 'Atacar a fortaleza', text: `O portão vai abaixo e os ${r.sold} soldados${r.archer ? ' e o arqueiro da torre' : ''} de ${p ? People.full(p) : 'lá'} vão lutar. Quem matar todos fica com a fortaleza e o tesouro. ${p ? p.name + ' vira seu inimigo.' : ''}`, ok: 'Atacar', danger: true },
        () => { this.anger(r, true); UI.close(); });
      return;
    }
    if (d.op === 'claim' && this.abandoned(r)) { UI.close(); this.capture(r, 'player'); return; }
    UI.refresh();
  },
};

{
  UI.showRFort = id => RF.show(id);
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) { if (a === 'rf') return RF.act(d); return a0(a, d); };
  // jogo salvo: as peças voltam ao mapa ao carregar (os dados ficam em G.urban); jogo novo: nenhuma
  const rs0 = Urban.restore.bind(Urban);
  Urban.restore = function (...a) { const r = rs0(...a); try { RF.placeAll(); } catch (e) { console.error('fortalezas', e); } return r; };
  const ng0 = Game.newGame.bind(Game);
  Game.newGame = async function (...a) { RF.st.clear(); return ng0(...a); };
  // as peças da fortaleza não entram na lista de obras removidas
  const rec0 = Urban.record.bind(Urban);
  Urban.record = function (op, s, ...a) { if (s && s.rf) return; return rec0(op, s, ...a); };
  const mv0 = Urban.movable.bind(Urban);
  Urban.movable = function (s) { const r = RF.ofStruct(s); if (r) return `É de ${RF.name(r)}: tome a fortaleza para mexer nela.`; return mv0(s); };
  // todo mês
  Month.on('RF.monthTick', () => RF.monthTick(), 'depois');
  const up0 = Game.update.bind(Game);
  Game.update = function (dt, ...a) { const r = up0(dt, ...a); try { RF.tick(dt || 0); } catch (e) { console.error(e); } return r; };
  // desenho: a casa, o baú e a torre de sempre, com o estandarte da família na casa
  const ds0 = World.drawStruct.bind(World);
  World.drawStruct = function (ctx, s, X, Y, time) {
    const as = RF_AS[s.type]; if (!as) return ds0(ctx, s, X, Y, time);
    const t = s.type; s.type = as;
    try { ds0(ctx, s, X, Y, time); } finally { s.type = t; }
    const r = RF.ofStruct(s);
    if (r && /^rf_(cabin|house|manor)$/.test(t)) {
      const f = RF.fam(r), col = RF.color(r), fx = X + s.w * TILE - 10, fy = Y - 6;
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(fx, fy - 22, 2, 26);
      ctx.fillStyle = col; ctx.fillRect(fx + 2, fy - 22, 16, 12); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(fx + 2, fy - 11, 16, 1);
      if (f && typeof Emblem !== 'undefined') { const a = Families.arms(f), img = Emblem.img(a.charge, Arms.chargeCol(a)); if (img && img.complete && img.naturalWidth) ctx.drawImage(img, fx + 5, fy - 21, 10, 10); }
    }
  };
  // os soldados com a cor da família; o arqueiro aparece lá em cima da torre
  const dr0 = Creature.prototype.draw;
  Creature.prototype.draw = function (ctx, cx, cy) {
    if (this.kind !== 'fguard' && this.kind !== 'farcher') return dr0.call(this, ctx, cx, cy);
    if (this.sleeping || this.inRoom) return;
    const x = this.x - cx, y = this.y - cy - (this.kind === 'farcher' ? 46 : 0), hurt = this.hurt > 0, col = this.famColor || '#6a4a3a';
    const base = { body: col, legs: '#2e2a26', helmet: '#8a9098', armor: '#7d848c', weapon: '#cfd6dd', wlen: 18, shield: col, aim: this.aim, swing: this.swing, dir: this.dir, moving: this.moving, anim: this.anim, hurt };
    if (this.kind === 'farcher') Object.assign(base, { helmet: undefined, hood: U.shade(col, -0.25), armor: undefined, shield: undefined, weapon: '#8b5a2b', wlen: 10 });
    drawHuman(ctx, x, y, base);
  };
  // o arqueiro não sai da torre
  const cu0 = Creature.prototype.update;
  Creature.prototype.update = function (...a) { const r = cu0.apply(this, a); if (this.rfArcher && this.home) { this.x = this.home.x; this.y = this.home.y; this.moving = false; } return r; };
  // bater num soldado (você ou um capanga) é atacar a fortaleza
  const dm0 = Game.damage.bind(Game);
  Game.damage = function (target, amount, src, ...a) {
    if (target && target.rf && src && (src === P || fac(src) === 'player')) { const r = RF.get(target.rf); if (r && !r.angry) RF.anger(r, false); }
    return dm0(target, amount, src, ...a);
  };
  const k0 = Game.kill.bind(Game);
  Game.kill = function (e, src, ...a) { const r = k0(e, src, ...a); if (e && e.rf) { try { RF.killed(e, src); } catch (er) { console.error(er); } } return r; };
  // as voltas de muro das fortalezas dos ricos: um cercado "rico" (manda o senhor)
  const fc0 = Fort.compute.bind(Fort);
  Fort.compute = function () {
    fc0();
    for (const r of RF.list()) {
      const m = RF.st.get(r.id); if (!m || !m.gate || m.gate.removed || m.walls.some(w => w.removed)) continue;
      const ring = { kind: 'rico', rf: r.id, gates: [m.gate], id: 'r' + r.id };
      this.rings.push(ring); this.gring.set(m.gate.id, ring);
      const b = RF.box(r); for (let y = b.y0 + 1; y < b.y1; y++) for (let x = b.x0 + 1; x < b.x1; x++) this.rmap.set(World.idx(x, y), ring);
    }
  };
  const boss0 = Cerc.boss.bind(Cerc), free0 = Cerc.free.bind(Cerc), name0 = Cerc.name.bind(Cerc), enter0 = Cerc.enter.bind(Cerc), open0 = Cerc.open.bind(Cerc), ai0 = Cerc.ai.bind(Cerc);
  const ricoOf = s => { const r = Cerc.of(s); return r && r.kind === 'rico' ? RF.get(r.rf) : null; };
  Cerc.boss = function (s) { const rr = ricoOf(s); if (!rr) return boss0(s); const p = RF.lord(rr); return { r: this.of(s), mine: false, who: p ? People.full(p) : 'ninguém', how: p ? 'senhor da fortaleza' : 'fortaleza abandonada' }; };
  Cerc.free = function (s) { const rr = ricoOf(s); if (!rr) return free0(s); const p = RF.lord(rr); return !p || rr.broken || (!rr.angry && (p.aff || 0) >= 45); };
  Cerc.name = function (s) { const rr = ricoOf(s); return rr ? '🏯 ' + RF.name(rr) : name0(s); };
  Cerc.enter = function (s, from) { const rr = ricoOf(s); if (!rr) return enter0(s, from); if (this.free(s)) return true; UI.msg(`🚪 Os soldados de ${RF.lord(rr) ? People.full(RF.lord(rr)) : 'lá'} não deixam estranhos entrarem.`, 'bad'); return false; };
  Cerc.open = function (sid) { const s = World.structs[sid], rr = s && ricoOf(s); if (rr) return RF.show(rr.id); return open0(sid); };
  Cerc.ai = function (s) { const rr = ricoOf(s); if (rr) return RF.gateRules(rr); return ai0(s); };
  const pay0 = Gate.pay.bind(Gate); Gate.pay = function (s, n) { if (s && s.rf) return; return pay0(s, n); };
  const mine0 = Gate.mine.bind(Gate); Gate.mine = function (s) { return s && s.rf ? false : mine0(s); };
  const vil0 = Gate.village.bind(Gate); Gate.village = function (s) { return s && s.rf ? null : vil0(s); };
  // o que aparece ao chegar perto
  const il0 = Game.interactLabel.bind(Game);
  Game.interactLabel = function (s) {
    const r = RF.ofStruct(s); if (!r) return il0(s);
    const p = RF.lord(r), who = p ? p.surname : 'ninguém';
    if (s.type === 'vgate') return `${RF.tier(r).n} de ${p ? People.full(p) : 'ninguém'} — ${RF.abandoned(r) ? 'tomar' : r.angry ? 'em combate' : 'falar com os guardas'}`;
    if (s.type === 'rf_chest') return `Baú do tesouro dos ${who} — trancado`;
    if (s.type === 'rf_tower') return `Torre do arqueiro dos ${who}`;
    return `Casa dos ${who} — da fortaleza`;
  };
  const us0 = Game.useStruct.bind(Game);
  Game.useStruct = function (s) {
    const r = RF.ofStruct(s); if (!r || s.type === 'vgate') return us0(s);
    if (s.type === 'rf_chest') { UI.msg(`🔒 O baú do tesouro de ${RF.name(r)}: derrote os soldados${r.archer ? ' e o arqueiro' : ''} para tomar a fortaleza e abrir.`, 'bad'); return; }
    UI.msg(`🏯 É de ${RF.name(r)}. ${RF.abandoned(r) ? 'Está abandonada: no portão, tome para você.' : 'Os soldados não deixam ninguém mexer.'}`);
  };
  const en0 = Places.enterable.bind(Places);
  Places.enterable = function (s) { return s && s.rf ? false : en0(s); };
  // no mapa: a fortaleza com o nome e a cor da família (a casa vira o selo 🏯; baús e torre ficam de fora)
  MAP_SKIP.add('rf_chest'); MAP_SKIP.add('rf_tower');
  const ml0 = MapPlus.list.bind(MapPlus);
  MapPlus.list = function (...a) { return ml0(...a).filter(x => !(x.s.rf && x.s.type === 'vgate')); }; // o portão do rico não é "Portão da Vila"
  const mpn = MapPlus.name.bind(MapPlus), mpi = MapPlus.icon.bind(MapPlus), mpc = MapPlus.cat.bind(MapPlus);
  MapPlus.name = function (s) { const r = RF.ofStruct(s); return r && s.type !== 'vgate' ? RF.name(r) : mpn(s); };
  MapPlus.icon = function (s) { return s && /^rf_/.test(s.type) ? '🏯' : mpi(s); };
  MapPlus.cat = function (s) { return s && /^rf_/.test(s.type) ? 'power' : mpc(s); };
  const pl0 = MapView.places.bind(MapView);
  MapView.places = function (...a) {
    const out = pl0(...a);
    for (const r of RF.list()) { const c = RF.center(r), p = RF.lord(r); out.push({ kind: 'rfort', x: c.x, y: c.y, name: RF.name(r), sub: p ? `${r.sold} soldados${r.archer ? ' e arqueiro' : ''}` : 'Abandonada', color: RF.color(r) }); }
    return out;
  };
  const rside0 = MapView.renderSide.bind(MapView);
  MapView.renderSide = function (...a) {
    const r = rside0(...a);
    if (this.side && !this.side.querySelector('.mv-rf')) {
      const L = this.places().filter(p => p.kind === 'rfort');
      if (L.length) {
        const sec = document.createElement('div'); sec.className = 'mv-sec mv-rf';
        sec.innerHTML = '<h4>Fortalezas dos ricos</h4>' + L.map(p => `<div class="mv-row" data-goto="${p.x},${p.y}" data-name="${UI.esc(p.name)}"><span class="dot" style="background:${p.color}"></span><div class="t"><b>${UI.esc(p.name)}</b><small>${UI.esc(p.sub)} · ${this.distText(p.x, p.y)}</small></div></div>`).join('');
        const leg = [...this.side.querySelectorAll('.mv-sec')].find(x => /Legenda/.test(x.textContent));
        if (leg) leg.before(sec); else this.side.appendChild(sec);
      }
    }
    return r;
  };
}
