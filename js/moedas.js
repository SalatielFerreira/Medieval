'use strict';
// 🪙 As moedas dos reinos e a Casa de Câmbio.
//  • Cada reino tem a sua moeda. O rei escolhe o nome e o que fica gravado nela (Reinado → o seu reino → Moeda); os
//    reinos da IA usam o nome da cultura (Coroa, Dinar, Marco...). Fora dos reinos (a terra livre e o que
//    estiver nela) vale o Salin, a moeda livre, que serve de medida para todas.
//  • A bolsa do herói tem uma parte para cada moeda, e o ouro do jogo (P.gold) é a moeda de onde você está: num reino
//    só vale a moeda dele. Dentro de um prédio ou de uma caverna conta o lugar da porta. A renda do mês (aluguéis,
//    negócios, soldos...) entra na moeda da sua cidadania, ou do seu reino se você for rei.
//  • Todas começam valendo 1 Salin. Todo mês o valor anda um pouco para o que o reino merece: tesouro, renda, povo e
//    vilas acima da média dos reinos, e povo feliz, valorizam; guerra, anarquia, inflação e moeda desvalorizada (Tesouro
//    do rei → Desvalorizar) derrubam. O metal da moeda mostra o valor: ouro (forte), eletro, bronze (fraca).
//  • A Casa de Câmbio fica junto do castelo de cada reino, com os outros prédios dele: troca uma moeda por outra (taxa
//    de 3%, que fica no tesouro do reino) e compra joias, pedras e lingotes pagando na moeda do reino. Joias e pedras
//    valem em cada moeda o preço em Salin dividido pelo valor dela (também nas lojas).
//  • Herança: antes da divisão entre os filhos, todas as bolsas viram uma só (pelo valor de cada moeda).
// Tudo fica em G.urban.coins: { v: valor de cada reino, hist: os últimos 12 meses, def: nome e gravação, pos: lugar da
// casa de câmbio, purse: a bolsa de cada moeda ('s' = Salin), sk: a moeda do
// ouro gravado no jogo salvo }.

const COIN_NAMES = ['Coroa', 'Dinar', 'Marco', 'Leu', 'Dracma', 'Siclo', 'Florim', 'Deben', 'Mon', 'Akçe']; // pela cultura
const COIN_MARK0 = ['king', 'sun', 'ship', 'tower', 'eagle', 'lion', 'sword', 'star', 'tree', 'moon'];
const COIN_MARKS = [['king', 'Rosto do rei'], ['crown', 'Coroa'], ['arms', 'Escudo'], ['eagle', 'Águia'], ['lion', 'Leão'], ['tower', 'Torre'],
  ['sword', 'Espada'], ['ship', 'Navio'], ['sun', 'Sol'], ['moon', 'Lua'], ['star', 'Estrela'], ['tree', 'Árvore'], ['scales', 'Balança']];
const COIN_FEE = 0.03, COIN_JEWEL_CUT = 0.9, CAMBIO_W = 4, CAMBIO_H = 3;
// o que a Casa de Câmbio compra: joias, pedras, pérolas, moedas antigas e lingotes de metal nobre
const COIN_JEWELS = ['gem', 'amber', 'amethyst', 'emerald', 'sapphire', 'ruby', 'pearl', 'ancient_coin', 'silver_bar', 'gold_bar', 'electrum_bar', 'mithril_bar',
  'silver_brooch', 'amber_amulet', 'pearl_necklace', 'silver_ring', 'gold_ring', 'gem_ring'];
const COIN_JEWEL_SET = new Set(COIN_JEWELS);

// as gravações (num quadrado de 40, a moeda no meio): partes vazadas com evenodd
const COIN_ART = (() => {
  const poly = (n, r1, r2, rot) => { let d = ''; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + Math.PI * i / n; d += (i ? 'L' : 'M') + (20 + r * Math.cos(a)).toFixed(2) + ' ' + (20 + r * Math.sin(a)).toFixed(2); } return d + 'z'; };
  const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  let rays = ''; for (let i = 0; i < 12; i++) { const a = Math.PI * i / 6, b = 0.16; const p = (r, t) => (20 + r * Math.cos(t)).toFixed(2) + ' ' + (20 + r * Math.sin(t)).toFixed(2); rays += `M${p(7.2, a - b)}L${p(11.5, a)}L${p(7.2, a + b)}z`; }
  return {
    king: 'M15 31c.5-2.4 1.3-3.8 1.2-5.3-1.7-1.5-2.7-3.6-2.7-6.1 0-4.3 3.1-7.2 7-7.2 3.4 0 5.9 2.2 6.4 5.2l2.1 3.6c.2.4 0 .8-.4.9l-1.3.3.2 1.6c.1.7-.2 1.1-.8 1.2l-.6.1.4.9c.2.6-.1 1.1-.7 1.2l-2.3.4-.4 2.8z'
      + 'M14.4 12.6l.5-4.6 2.6 2.4 2.2-3.7 2.2 3.7 2.6-2.4.5 4.6z' + circ(23.4, 18.6, 0.8),
    crown: 'M11 26 9.6 14.6l5.6 4.6L20 11l4.8 8.2 5.6-4.6L29 26z M10.6 27.6h18.8v3H10.6z' + circ(9.6, 13.4, 1.5) + circ(20, 9.6, 1.5) + circ(30.4, 13.4, 1.5) + circ(20, 22, 1.6),
    arms: 'M11.5 9.5h17v9c0 6.2-3.8 9.6-8.5 11.8-4.7-2.2-8.5-5.6-8.5-11.8z M19 12.5h2v5.5h5.5v2H21V27h-2v-7h-5.5v-2H19z',
    eagle: 'M18.6 16.2 8.4 11.8l1.6 3.3-2.2.5 2.7 2.7-1.6 1.1 3.8 1.6 5.9-.4z M21.4 16.2l10.2-4.4-1.6 3.3 2.2.5-2.7 2.7 1.6 1.1-3.8 1.6-5.9-.4z'
      + 'M18.4 14.8h3.2v9.4l1.8 4.4-3.4-1.6-3.4 1.6 1.8-4.4z' + circ(20, 13, 2.1) + 'M21.9 12.6l2.2.9-2.2.7z',
    lion: poly(12, 10.5, 7.6, -Math.PI / 2) + circ(20, 20.4, 6) + circ(17.6, 18.8, 0.9) + circ(22.4, 18.8, 0.9) + 'M18.6 21.6h2.8L20 23.4z M17.6 24.6c1.4 1 3.4 1 4.8 0l.3.6c-1.6 1.2-3.8 1.2-5.4 0z',
    tower: 'M12 30.5V17h2v-4.5h3V15h2v-2.5h2V15h2v-2.5h3V17h2v13.5z M18 30.5v-4.6a2 2 0 0 1 4 0v4.6z M19.2 18.2h1.6v3.4h-1.6z',
    sword: 'M19 8.6 20 5.6l1 3V23h-2z M13.8 23h12.4v2.3H13.8z M19.1 25.3h1.8v3.7h-1.8z' + circ(20, 30.6, 1.6),
    ship: 'M9.4 24.4h21.2l-3.6 5.6H13z M19.4 8.6h1.2v15.8h-1.2z M21.2 10.2c4.3 3 5.5 7.7 4.7 12.6h-4.7z M18.8 12.4c-3.5 2.8-4.5 6.5-3.9 10.4h3.9z',
    sun: circ(20, 20, 6) + rays,
    moon: 'M24.6 9.8a10.4 10.4 0 1 0 0 20.4 8 8 0 1 1 0-20.4z' + poly(5, 3.4, 1.4, -Math.PI / 2).replace(/(\d+\.\d+) (\d+\.\d+)/g, (m, x, y) => (+x + 7).toFixed(2) + ' ' + (+y - 1).toFixed(2)),
    star: poly(5, 11, 4.4, -Math.PI / 2),
    tree: 'M18.8 21.5h2.4v8h-2.4z M14.6 29.6h10.8v1.4H14.6z M20 8.6a5 5 0 0 1 4.8 3.7 4.6 4.6 0 0 1 2.8 8.5 4.4 4.4 0 0 1-5 2.8h-5.2a4.4 4.4 0 0 1-5-2.8 4.6 4.6 0 0 1 2.8-8.5A5 5 0 0 1 20 8.6z',
    scales: 'M11 13h18v1.4H11z M19.3 10.2h1.4v18.6h-1.4z M15 28.6h10v1.8H15z' + circ(20, 9.6, 1.5) + 'M8.8 22.4h8a4 2.6 0 0 1-8 0z M23.2 22.4h8a4 2.6 0 0 1-8 0z'
      + 'M12.4 14.4 8.9 22.4h.9l2.9-6.6 2.9 6.6h.9l-3.5-8z M27.6 14.4l-3.5 8h.9l2.9-6.6 2.9 6.6h.9l-3.5-8z',
  };
})();
// o metal pelo valor: [brilho, meio, sombra, a linha da gravação]
const COIN_METAL = { gold: ['#fff2bd', '#e0b445', '#8a6416', '#553a08'], electrum: ['#fbf4da', '#cfc08a', '#7e7044', '#4a4124'], bronze: ['#f7cfa2', '#b8763a', '#6c3d16', '#40230a'], silver: ['#ffffff', '#c8cdd5', '#7a818b', '#434951'] };

const Coin = {
  single: false, // (os testes antigos: uma bolsa só, como antes das moedas)
  hold: true, pend: 0, holdRec: false, ctx: [], ver: 0, _n: 0,
  S() {
    const u = G.urban || (G.urban = {}), c = u.coins || (u.coins = {});
    for (const k of ['v', 'hist', 'def', 'pos', 'purse']) c[k] = c[k] || {};
    return c;
  },
  live(ci) { ci = +ci; return ci >= 0 && !!G.civs[ci] && !!CIV_DEFS[ci] && !G.civs[ci].dead; },
  civs() { return G.civs.filter(c => c && this.live(c.id)).map(c => c.id); },
  key(ci) { return this.live(ci) ? String(+ci) : 's'; },
  ci(k) { return k === 's' ? -1 : +k; },
  // ---------------------------------------------------------------- onde você está e a moeda daqui
  pos() {
    if (G.place && G.place.back) return [Math.floor(G.place.back.x / TILE), Math.floor(G.place.back.y / TILE)];
    if (G.dungeon && G.dungeon.cave) return [G.dungeon.cave.x, G.dungeon.cave.y];
    return [Math.floor(P.x / TILE), Math.floor(P.y / TILE)];
  },
  keyAt(x, y) { if (!World.terr || !World.inb(x, y)) return 's'; return this.key(World.terr[World.idx(x, y)]); },
  here() {
    if (this.single) return 's';
    if (this.ctx.length) return this.ctx[this.ctx.length - 1];
    const [x, y] = this.pos(); return this.keyAt(x, y);
  },
  // a moeda de casa: a do seu reino (se você for rei), senão a da sua cidadania, senão o Salin
  home() {
    if (this.single) return 's';
    const mine = G.civs.filter(c => c && c.ruler === 'player' && this.live(c.id));
    if (mine.length) { const m = mine.find(c => c.id === G.mainRealm) || mine[0]; return String(m.id); }
    const ci = typeof Cid !== 'undefined' ? Cid.get() : -1;
    return this.key(ci);
  },
  // roda fn com o ouro de uma moeda certa (presente a um reino, o tesouro do rei, o banco do reino)
  at(k, fn) { this.ctx.push(k); try { return fn(); } finally { this.ctx.pop(); } },
  // ---------------------------------------------------------------- as bolsas
  get(k) { return this.S().purse[k] || 0; },
  put(k, v) { const p = this.S().purse; v = +v || 0; if (v) p[k] = v; else delete p[k]; this.ver++; },
  val(k) { if (k === 's') return 1; const v = this.S().v[k]; return typeof v === 'number' ? v : 1; },
  total() { const p = this.S().purse; let t = 0; for (const k in p) t += p[k] * this.val(k); return Math.floor(t); },
  // ---------------------------------------------------------------- nome e gravação
  def(k) {
    if (k === 's') return { name: 'Salin', mark: 'scales' };
    const ci = +k, d = this.S().def[ci] || {}, cu = typeof Religion !== 'undefined' ? Religion.cultureIdx(ci) : ci % 10;
    return { name: d.name || COIN_NAMES[cu % COIN_NAMES.length], mark: d.mark || COIN_MARK0[cu % COIN_MARK0.length] };
  },
  name(k) { return this.def(k).name; },
  full(k) { return k === 's' ? 'Salin' : `${this.def(k).name} de ${CIV_DEFS[+k].short}`; },
  metal(k) { if (k === 's') return COIN_METAL.silver; const v = this.val(k); return v >= 1.15 ? COIN_METAL.gold : v < 0.85 ? COIN_METAL.bronze : COIN_METAL.electrum; },
  metalName(k) { if (k === 's') return 'prata'; const v = this.val(k); return v >= 1.15 ? 'ouro' : v < 0.85 ? 'bronze' : 'eletro'; },
  svg(k, size, mark) {
    const m = this.metal(k), id = 'cgr' + (++this._n), p = COIN_ART[mark || this.def(k).mark] || COIN_ART.crown;
    return `<svg class="coin-svg" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${id}" cx="34%" cy="28%" r="78%"><stop offset="0" stop-color="${m[0]}"/><stop offset=".55" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></radialGradient></defs>`
      + `<circle cx="20" cy="20" r="19.4" fill="${m[3]}"/><circle cx="20" cy="20" r="18.1" fill="url(#${id})"/><circle cx="20" cy="20" r="15.7" fill="none" stroke="${m[3]}" stroke-opacity=".5" stroke-width=".8" stroke-dasharray="1 1.25"/>`
      + `<g fill-rule="evenodd"><path d="${p}" fill="${m[0]}" opacity=".65" transform="translate(.55 .65)"/><path d="${p}" fill="${m[3]}" opacity=".88"/></g></svg>`;
  },
  // ---------------------------------------------------------------- o valor de cada moeda
  metrics(ci) {
    const c = G.civs[ci], vs = World.villages.filter(v => v && !v.ruin && !v.free && v.civ === ci);
    let inc = 1; try { inc = Game.civForecast(c).income; } catch (e) { /* (reino sem dados) */ }
    return { t: Math.max(0, c.treasury || 0), i: Math.max(1, inc || 0), p: Math.max(1, c.pop || 0), d: Math.max(1, vs.reduce((a, v) => a + 1 + (v.level || 0), 0)) };
  },
  debase(ci) { const c = G.civs[ci]; if (!c || c.ruler !== 'player' || typeof Reign === 'undefined') return 0; return +Reign.R().debase || 0; },
  // o valor que cada reino merece agora (a moeda anda um pouco para lá todo mês) e o porquê
  targets() {
    const L = this.civs(), M = L.map(ci => this.metrics(ci)), out = {};
    if (!L.length) return out;
    const mean = k => M.reduce((a, m) => a + m[k], 0) / M.length || 1, mt = mean('t'), mi = mean('i'), mp = mean('p'), md = mean('d');
    L.forEach((ci, j) => {
      const m = M[j], c = G.civs[ci], r = { t: m.t / mt, i: m.i / mi, p: m.p / mp, d: m.d / md };
      let t = Math.pow(0.3 * r.t + 0.25 * r.i + 0.2 * r.p + 0.25 * r.d, 0.9) * (0.8 + (c.happy || 0) / 300);
      const war = !!c.atWar, an = !!c.anarchy, inf = !!c.inflation, deb = this.debase(ci);
      if (war) t *= 0.88; if (an) t *= 0.6; if (inf) t *= 0.85; if (deb) t *= 1 - 0.1 * deb;
      out[ci] = { t: U.clamp(t, 0.5, 2.2), r, happy: c.happy || 0, war, an, inf, deb };
    });
    return out;
  },
  tick() {
    if (!G.civs) return;
    const S = this.S(), T = this.targets();
    for (const ci in T) {
      const v0 = this.val(ci), v = U.clamp(v0 + (T[ci].t - v0) * 0.1 + (Math.random() - 0.5) * 0.02, 0.4, 2.5);
      S.v[ci] = Math.round(v * 1000) / 1000;
      const h = S.hist[ci] || (S.hist[ci] = [v0]); h.push(S.v[ci]); while (h.length > 13) h.shift();
    }
    // reino que acabou: a moeda dele vira Salin na sua bolsa
    for (const k of Object.keys(S.purse)) if (k !== 's' && !this.live(+k)) { S.purse.s = (S.purse.s || 0) + Math.floor(S.purse[k] * this.val(k)); delete S.purse[k]; this.ver++; }
    this.ver++;
  },
  tlabel(t) { const p = Math.round(t * 100); return p > 0 ? `▲ ${p}% no ano` : p < 0 ? `▼ ${-p}% no ano` : 'estável no ano'; },
  trend(k) { const h = this.S().hist[k]; if (!h || h.length < 2) return 0; return (this.val(k) - h[0]) / h[0]; },
  spark(k, w, h) {
    const H = (this.S().hist[k] || []).slice(); if (H.length < 2) return `<svg class="cb-spark" width="${w}" height="${h}"></svg>`;
    const lo = Math.min(...H, 0.9), hi = Math.max(...H, 1.1), x = i => (i / (H.length - 1) * (w - 4) + 2).toFixed(1), y = v => (h - 3 - (v - lo) / (hi - lo) * (h - 6)).toFixed(1);
    const up = H[H.length - 1] >= H[0];
    return `<svg class="cb-spark ${up ? 'up' : 'down'}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><line x1="0" x2="${w}" y1="${y(1)}" y2="${y(1)}" class="cb-one"/><polyline points="${H.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/></svg>`;
  },
  fmtV(v) { return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
  // ---------------------------------------------------------------- trocar
  // n unidades de "from" viram "to" (menos a taxa, que fica no tesouro do reino ci); devolve quanto entrou
  swap(from, to, n, ci) {
    n = Math.floor(+n || 0); if (n <= 0 || from === to || this.get(from) < n) return 0;
    const gross = n * this.val(from) / this.val(to), out = Math.floor(gross * (1 - COIN_FEE));
    if (out <= 0) return 0;
    this.put(from, this.get(from) - n); this.put(to, this.get(to) + out);
    const c = G.civs[ci]; if (c) c.treasury = (c.treasury || 0) + Math.round((gross - out) * this.val(to) / this.val(String(ci)));
    try { Caixa.record(-(n * this.val(from) - out * this.val(to))); } catch (e) { console.error(e); } // (só a taxa conta como gasto)
    return out;
  },
  // quanto a Casa de Câmbio paga por uma joia, na moeda k
  jewel(it, k) { const p = (ITEMS[it] && ITEMS[it].price) || 0; return Math.max(1, Math.floor(p * COIN_JEWEL_CUT / this.val(k))); },
  sellJewel(it, n, ci) {
    const k = String(ci); n = Math.min(Math.floor(+n || 0), P.inv[it] || 0); if (n <= 0 || !COIN_JEWEL_SET.has(it)) return 0;
    const got = this.jewel(it, k) * n;
    Inv.add(it, -n); this.at(k, () => { P.gold += got; });
    return got;
  },
  // ---------------------------------------------------------------- a Casa de Câmbio junto de cada castelo
  struct(ci) { return World.structs.find(s => s && !s.removed && s.type === 'cambio' && s.owner === ci); },
  spot(ci) {
    const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); if (!cs) return null;
    const near = World.structs.filter(s => s && !s.removed && !s.hidden && s.owner === ci && (s === cs || PACK_CASTLE.includes(s.type)) && U.dist(s.x, s.y, cs.x, cs.y) < 50);
    const cx = cs.x + cs.w / 2, cy = cs.y + cs.h / 2, me = { w: CAMBIO_W, h: CAMBIO_H, id: -1 };
    const door = World.capitals[ci] && World.capitals[ci].door, px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE);
    const keep = (i, j) => (door && Math.abs(i - door.x) <= 1 && j > cs.y + cs.h - 1 && j <= cs.y + cs.h + 2) || (i === px && j === py);
    let best = null, bs = 1e9;
    // colada nos prédios do castelo (só a estrada entre eles), o mais perto do castelo que couber
    for (let y = Math.floor(cy) - 30; y <= cy + 30; y++) for (let x = Math.floor(cx) - 34; x <= cx + 34; x++) {
      let g = 1e9; for (const a of near) { const b = Pack.between(a, x, y, me.w, me.h); if (b < g) g = b; }
      const sc = Math.max(0, g - 1) * 1000 + U.dist(x + me.w / 2, y + me.h / 2, cx, cy); if (sc >= bs) continue;
      if (!Pack.fits(me, x, y, ci, keep) || Pack.inVillage(x, y, me.w, me.h) || !Pack.dry(x, y, me.w, me.h)) continue;
      bs = sc; best = { x, y };
    }
    if (best) return best;
    // sem lugar colado: o primeiro chão livre em volta (como o banco)
    const cp = World.capitals[ci]; let bd = 1e9;
    for (let y = cp.y - 40; y <= cp.y + 40; y++) for (let x = cp.x - 40; x <= cp.x + 40; x++) {
      const d = U.dist(x + 2, y + 1.5, cp.x, cp.y); if (d < 6 || d >= bd) continue;
      if (Graves.spotErr(null, x, y, true, CAMBIO_W, CAMBIO_H)) continue;
      bd = d; best = { x, y };
    }
    return best;
  },
  place() {
    const S = this.S(); let n = 0;
    World.capitals.forEach((cp, ci) => {
      if (!cp || !this.live(ci) || this.struct(ci)) return;
      const K = S.pos[ci] || {}; if (K.gone) return;
      const best = K.x !== undefined && !Graves.spotErr(null, K.x, K.y, true, CAMBIO_W, CAMBIO_H) ? { x: K.x, y: K.y } : this.spot(ci);
      if (!best) return;
      for (let j = best.y; j < best.y + CAMBIO_H; j++) for (let i = best.x; i < best.x + CAMBIO_W; i++) World.obj[World.idx(i, j)] = 0;
      World.addStruct('cambio', best.x, best.y, CAMBIO_W, CAMBIO_H, ci);
      S.pos[ci] = { x: best.x, y: best.y }; n++;
    });
    if (n && World.chunks) World.chunks = new Map();
    return n;
  },
  // ---------------------------------------------------------------- o canto do ouro na tela
  hud(el, big) {
    const k = this.hold ? 's' : this.here(), n = P.gold, box = el.parentElement;
    const t = big(n); if (el.textContent !== t) el.textContent = t;
    if (this._hk !== k || this._hv !== this.ver) {
      if (this._hk !== k) {
        let ic = box.querySelector('.hud-coin');
        if (!ic) { ic = document.createElement('span'); ic.className = 'hud-coin'; const old = box.firstElementChild; if (old && old !== el) box.replaceChild(ic, old); else box.insertBefore(ic, el); }
        ic.innerHTML = this.svg(k, 18);
        if (this._hk !== undefined && !this.hold && G.state === 'play') this.arrive(k);
      }
      this._hk = k; this._hv = this.ver;
      const others = Object.keys(this.S().purse).filter(x => x !== k && this.get(x) >= 1).map(x => `${Math.floor(this.get(x)).toLocaleString('pt-BR')} ${this.full(x)}`);
      box.title = `${this.full(k)} (a moeda daqui): ${Math.floor(n).toLocaleString('pt-BR')}` + (others.length ? `\nOutras moedas: ${others.join(' · ')}` : '') + `\nTudo somado: ${this.total().toLocaleString('pt-BR')} Salin`;
    }
  },
  // chegou num lugar de outra moeda e não tem nenhuma dela: avisa (uma vez por dia em cada moeda)
  arrive(k) {
    if (this.single || this.get(k) >= 1 || this.total() < 1) return;
    const seen = this._seen || (this._seen = {}); if (seen[k] === G.day) return; seen[k] = G.day;
    if (k === 's') UI.msg('🪙 Fora dos reinos vale o Salin, e você não tem nenhum. Troque numa Casa de Câmbio.', '');
    else UI.msg(`🪙 Em ${CIV_DEFS[+k].short} só vale a ${this.full(k)}, e você não tem nenhuma. A Casa de Câmbio fica junto do castelo.`, '');
  },
  // ---------------------------------------------------------------- a janela da Casa de Câmbio
  html(ci) {
    const k = String(ci), esc = UI.esc.bind(UI), fmt = n => Math.floor(n).toLocaleString('pt-BR'), v = this.val(k), tr = this.trend(k);
    const mk = (COIN_MARKS.find(m => m[0] === this.def(k).mark) || ['', ''])[1];
    const top = `<div class="cb-top">
        <span class="cb-big">${this.svg(k, 64)}</span>
        <div class="cb-id"><b>${esc(this.full(k))}</b><small>a moeda de ${esc(CIV_DEFS[ci].name)} · ${esc(mk.toLowerCase())} gravado em ${this.metalName(k)}</small></div>
        <div class="cb-st"><small>vale</small><b>${this.fmtV(v)} Salin</b><em class="${tr > 0.005 ? 'up' : tr < -0.005 ? 'down' : ''}">${this.tlabel(tr)}</em></div>
        <div class="cb-sp">${this.spark(k, 110, 34)}</div>
        <div class="cb-st cb-have"><small>você tem</small><b>${fmt(this.get(k))}</b><em>tudo somado: ${fmt(this.total())} Salin</em></div>
      </div>`;
    const keys = ['s'].concat(this.civs().map(String)).filter(x => x !== k);
    const rows = keys.map(x => {
      const have = Math.floor(this.get(x)), rate = this.val(x) / v, t = this.trend(x);
      return `<div class="cb-row ${have >= 1 ? 'mine' : ''}"><span class="cb-c">${this.svg(x, 30)}</span>
        <span class="cb-n"><b>${esc(this.name(x))}</b><small>${x === 's' ? 'moeda livre' : esc(CIV_DEFS[+x].short)}</small></span>
        <span class="cb-q" title="1 ${esc(this.name(x))} vale ${this.fmtV(this.val(x))} Salin">${this.fmtV(rate)}<small class="${t > 0.005 ? 'up' : t < -0.005 ? 'down' : ''}">${t > 0.005 ? '▲' : t < -0.005 ? '▼' : '='}</small></span>
        <span class="cb-h">${have ? fmt(have) : '<small>—</small>'}</span>
        <span class="cb-b"><button data-act="cambio" data-op="sell" data-k="${x}" data-c="${ci}" ${have >= 1 ? '' : 'disabled'}>Trocar</button><button data-act="cambio" data-op="buy" data-k="${x}" data-c="${ci}" ${this.get(k) >= 1 ? '' : 'disabled'}>Comprar</button></span></div>`;
    }).join('');
    const coins = `<section class="card cb-box"><div class="sec">Trocar moedas <span>taxa de ${Math.round(COIN_FEE * 100)}% para o tesouro do reino</span></div>
        <div class="cb-row cb-th"><span></span><span>Moeda</span><span title="Quanto 1 dela vale em ${esc(this.name(k))}">em ${esc(this.name(k))}</span><span>Você tem</span><span></span></div>
        <div class="cb-list kscroll" data-scroll="cbc">${rows}</div></section>`;
    const own = COIN_JEWELS.filter(it => ITEMS[it] && (P.inv[it] || 0) > 0);
    const jrow = it => { const n = P.inv[it], each = this.jewel(it, k); return `<div class="cb-jr"><span class="ri">${UI.ii(it)}</span><span class="cb-n"><b>${esc(ITEMS[it].name)}</b><small>×${n} · ${fmt(each)} cada</small></span>
        <span class="cb-b"><button data-act="cambio" data-op="jew" data-i="${it}" data-n="1" data-c="${ci}">Vender 1</button>${n > 1 ? `<button data-act="cambio" data-op="jew" data-i="${it}" data-n="${n}" data-c="${ci}">Todas · ${fmt(each * n)}</button>` : ''}</span></div>`; };
    const ref = ['ruby', 'sapphire', 'emerald', 'pearl', 'gold_bar', 'mithril_bar'].filter(it => ITEMS[it]).map(it => `<span>${UI.ii(it)} ${esc(ITEMS[it].name)} <b>${fmt(this.jewel(it, k))}</b></span>`).join('');
    const jewels = `<section class="card cb-box"><div class="sec">Vender joias e pedras <span>pagas em ${esc(this.name(k))}</span></div>
        <div class="cb-list kscroll" data-scroll="cbj">${own.length ? own.map(jrow).join('') : `<p class="cb-none">Nenhuma joia, pedra, pérola ou lingote na mochila.</p>`}</div>
        <div class="cb-ref"><small>O que vale aqui, em ${esc(this.name(k))}:</small>${ref}</div></section>`;
    return `<div class="cb">${top}<div class="cb-cols">${coins}${jewels}</div>
      <p class="cb-foot">Num reino só vale a moeda dele; fora dos reinos vale o Salin. A moeda de um reino rico, com povo feliz e em paz, vale mais. Joias e pedras valem o mesmo em Salin em qualquer lugar: numa moeda forte, saem por menos.</p></div>`;
  },
  num(t) { return Math.floor(+String(t).replace(/\s/g, '').replace(/\./g, '').replace(',', '.')); },
  act(d) {
    const ci = +d.c, k = String(ci), esc = UI.esc.bind(UI), fmt = n => Math.floor(n).toLocaleString('pt-BR');
    if (!this.live(ci)) return;
    if (d.op === 'jew') {
      const got = this.sellJewel(d.i, +d.n, ci); if (!got) return;
      UI.msg(`💎 Vendeu ${+d.n > 1 ? d.n + '× ' : ''}${ITEMS[d.i].name}: +${fmt(got)} ${this.name(k)}.`, 'gold'); Sound.play('coin'); UI.refresh(); return;
    }
    const x = d.k, sell = d.op === 'sell', from = sell ? x : k, to = sell ? k : x, have = Math.floor(this.get(from));
    if (have < 1) return;
    const each = this.val(from) / this.val(to) * (1 - COIN_FEE);
    const sug = [10, 100, 1000].filter(n => n < have).map(String).concat([String(have)]);
    Dialog.prompt({ icon: '🪙', title: sell ? `Trocar ${this.full(x)}` : `Comprar ${this.full(x)}`, max: 12, value: String(have), suggestions: sug,
      text: `Quanto de ${this.full(from)} você entrega? Você tem ${fmt(have)}. Cada 1 rende ${this.fmtV(each)} ${this.name(to)} (já com a taxa).`,
      check: t => { const n = this.num(t); return !(n >= 1) ? 'Escreva um número.' : n > have ? `Você só tem ${fmt(have)}.` : Math.floor(n * each) < 1 ? 'É pouco demais para trocar.' : ''; } },
    t => {
      const n = this.num(t), got = this.swap(from, to, n, ci); if (!got) return;
      UI.msg(`🪙 ${fmt(n)} ${this.name(from)} → ${fmt(got)} ${this.name(to)}.`, 'gold'); Sound.play('coin'); UI.refresh();
    });
  },
  // ---------------------------------------------------------------- a aba Moeda do rei
  page(ci) {
    const k = String(ci), esc = UI.esc.bind(UI), D = this.def(k), v = this.val(k), tr = this.trend(k), T = this.targets()[ci] || { t: 1, r: { t: 1, i: 1, p: 1, d: 1 } };
    const c = G.civs[ci], ruler = c && c.rulerId !== undefined && c.ruler !== 'player' ? People.get(c.rulerId) : null;
    const face = D.mark === 'king' ? `<canvas class="cm-face" width="64" height="64" data-face="${ruler ? ruler.id : 'p'}"></canvas>` : '';
    const prev = `<div class="card cm-prev"><div class="sec">A moeda <span>${esc(CIV_DEFS[ci].name)}</span></div>
        <div class="cm-row"><span class="cm-coin">${this.svg(k, 112, D.mark === 'king' ? 'scales' : null).replace('<g fill-rule', D.mark === 'king' ? '<g style="display:none" fill-rule' : '<g fill-rule')}${face}</span>
          <div class="cm-id"><b>${esc(D.name)}</b><small>${esc(this.full(k))} · cunhada em ${this.metalName(k)}</small>
            <div class="cm-v"><span>1 ${esc(D.name)} = <b>${this.fmtV(v)} Salin</b></span><em class="${tr > 0.005 ? 'up' : tr < -0.005 ? 'down' : ''}">${this.tlabel(tr)}</em></div>
            ${this.spark(k, 190, 40)}
            <div class="act-row"><button data-act="coinName" data-c="${ci}">✏️ Mudar o nome</button></div></div></div></div>`;
    const marks = `<div class="card cm-marks"><div class="sec">O que fica gravado</div><div class="cm-grid">${COIN_MARKS.map(([m, l]) => `<button class="hpick ${D.mark === m ? 'on' : ''}" data-act="coinMark" data-c="${ci}" data-v="${m}" title="${l}">${this.svg(k, 38, m)}<small>${l}</small></button>`).join('')}</div></div>`;
    const pct = x => { const p = Math.round((x - 1) * 100); return `<b class="${p > 2 ? 'up' : p < -2 ? 'down' : ''}">${p > 0 ? '+' : ''}${p}%</b>`; };
    const f = (ic, l, val) => `<div class="cm-f"><span>${ic}</span><span>${l}</span>${val}</div>`;
    const why = `<div class="card cm-why"><div class="sec">O que mexe no valor <span>perto da média dos reinos, a moeda vale 1 Salin</span></div>
        <div class="cm-fs">${f('💰', 'Tesouro', pct(T.r.t))}${f('📈', 'Renda do reino', pct(T.r.i))}${f('👪', 'Povo', pct(T.r.p))}${f('🏘️', 'Vilas e o nível delas', pct(T.r.d))}
        ${f('🙂', 'Felicidade do povo', `<b class="${(T.happy || 0) >= 60 ? 'up' : (T.happy || 0) < 45 ? 'down' : ''}">${Math.round(T.happy || 0)}</b>`)}
        ${f('⚔️', 'Guerra', T.war ? '<b class="down">em guerra</b>' : '<b>em paz</b>')}${f('🔥', 'Anarquia', T.an ? '<b class="down">sim</b>' : '<b>não</b>')}
        ${f('🪙', 'Moeda desvalorizada', T.deb ? `<b class="down">nível ${T.deb}</b>` : T.inf ? '<b class="down">inflação</b>' : '<b>não</b>')}</div>
        <div class="cm-goal">Para onde ela vai: <b>${this.fmtV(T.t)} Salin</b> <small>(anda um pouco a cada mês)</small></div></div>`;
    return prev + marks + why;
  },
};

// ---------------------------------------------------------------- o ouro do herói passa a ser a bolsa da moeda daqui
{
  Coin.pend = +P.gold || 0;
  Object.defineProperty(P, 'gold', { configurable: true, enumerable: true,
    get() { return Coin.hold ? Coin.pend : Coin.get(Coin.here()); },
    set(v) {
      v = +v || 0;
      if (Coin.hold) { const d = v - Coin.pend; Coin.pend = v; if (Coin.holdRec && d) try { Caixa.record(d); } catch (e) { console.error(e); } return; }
      const k = Coin.here(), d = v - Coin.get(k); Coin.put(k, v);
      if (d) try { Caixa.record(d * Coin.val(k)); } catch (e) { console.error(e); }
    } });
  // (o arquivo da moeda não é a origem do gasto: as Finanças olham quem chamou)
  CX_GENERIC.add('moedas'); CX_ACT.cambio = ['comercio', 'Casa de Câmbio'];
  // começar e carregar: o ouro é um número só até o mundo estar pronto; depois vira a bolsa da moeda daqui
  const done = () => {
    const had = !!(G.urban && G.urban.coins && G.urban.coins.purse);
    Coin.hold = false; Coin.ctx = []; Coin._hk = undefined;
    const S = Coin.S(), sk = had && S.sk; if (!had) S.purse = {};
    Coin.put(sk && (sk === 's' || Coin.live(+sk)) ? sk : Coin.here(), Coin.pend);
  };
  // ao salvar: de que moeda é o ouro salvo (o jogo pode salvar no meio da virada do mês, com a moeda de casa)
  const sn0 = Game.snapshot.bind(Game);
  Game.snapshot = function (...a) { if (!Coin.hold && G.urban) Coin.S().sk = Coin.here(); return sn0(...a); };
  for (const n of ['newGame', 'load']) {
    const f = Game[n].bind(Game);
    Game[n] = async function (...a) { Coin.hold = true; Coin.holdRec = false; try { return await f(...a); } finally { if (G.state === 'play') done(); } };
  }
  // o herdeiro: todas as bolsas viram uma só (pelo valor) antes da divisão; a parte dele fica na moeda de onde ele está
  const ca0 = Game.continueAs.bind(Game);
  Game.continueAs = function (...a) {
    const tot = Coin.total(); Coin.S().purse = {}; Coin.ver++;
    Coin.hold = true; Coin.holdRec = true; Coin.pend = tot;
    try { return ca0(...a); } finally { const v = Coin.pend; Coin.hold = false; Coin.holdRec = false; const k = Coin.here(); Coin.put(k, Math.floor(v / Coin.val(k))); }
  };
  // a renda do mês (e as fatias dele) entra na moeda de casa
  for (const n of ['onNewDay', 'econTick']) { const f = Game[n].bind(Game); Game[n] = function (...a) { return Coin.at(Coin.home(), () => f(...a)); }; }
  const rt0 = Perf.runTask.bind(Perf);
  Perf.runTask = function (t) { return Coin.at(Coin.home(), () => rt0(t)); };
  Month.on('Coin.tick', () => Coin.tick());
  // joias e pedras: o preço em Salin dividido pelo valor da moeda do reino (também nas lojas)
  const pf0 = Game.priceFor.bind(Game);
  Game.priceFor = function (ci, k, owner) {
    const r = pf0(ci, k, owner);
    if (Coin.single || !COIN_JEWEL_SET.has(k) || !(ci >= 0) || !Coin.live(ci)) return r;
    const v = Coin.val(String(ci)); if (v === 1) return r;
    return Object.assign({}, r, { buy: Math.max(1, Math.round(r.buy / v)), sell: Math.max(1, Math.round(r.sell / v)) });
  };
  // ---------------------------------------------------------------- o prédio
  CIV_STRUCTS.cambio = { name: 'Casa de Câmbio', blocks: true };
  PACK_CASTLE.push('cambio'); CROAD_RING.push('cambio'); CROAD_TYPES.push('cambio');
  const gp0 = Graves.place.bind(Graves);
  Graves.place = function (...a) { const r = gp0(...a); try { Coin.place(); } catch (e) { console.warn('câmbio', e); } return r; };
  const rf0 = Realm.found.bind(Realm);
  Realm.found = function (...a) { const r = rf0(...a); try { Coin.place(); } catch (e) { console.warn('câmbio', e); } return r; };
  const rl0 = Urban.relocate.bind(Urban);
  Urban.relocate = function (s, ...r) { const res = rl0(s, ...r); if (s && s.type === 'cambio' && typeof s.owner === 'number') Coin.S().pos[s.owner] = { x: s.x, y: s.y }; return res; };
  const dd0 = Urban.doDemolish.bind(Urban);
  Urban.doDemolish = function (s) { if (s && s.type === 'cambio' && typeof s.owner === 'number') Coin.S().pos[s.owner] = Object.assign({}, Coin.S().pos[s.owner], { gone: true }); return dd0(s); };
  const il0 = Game.interactLabel.bind(Game);
  Game.interactLabel = function (s) { if (s && s.type === 'cambio') return 'Casa de Câmbio — trocar moedas e vender joias'; return il0(s); };
  const in0 = Game.interactName.bind(Game);
  Game.interactName = function (s) { if (s && s.type === 'cambio') return 'Casa de Câmbio de ' + CIV_DEFS[s.owner].short; return in0(s); };
  const us0 = Game.useStruct.bind(Game);
  Game.useStruct = function (s) { if (s && s.type === 'cambio') { UI.showCambio(s.owner); return; } return us0(s); };
  // o desenho: a casa no estilo do reino, com toldo nas cores dele, o balcão e a placa da moeda
  const ds0 = drawStructExtra;
  // eslint-disable-next-line no-global-assign
  drawStructExtra = function (ctx, s, X, Y, time, H) {
    if (s.type !== 'cambio') return ds0(ctx, s, X, Y, time, H);
    const { R, house, flag, w, h } = H, ci = typeof s.owner === 'number' ? s.owner : 0, cc = Game.civColor(ci), roofC = CIV_DEFS[ci] ? CIV_DEFS[ci].roof : '#8a5a1a';
    house('#e6d8b8', roofC);
    const aw = w - 24, n = 6, sw = aw / n;
    for (let i = 0; i < n; i++) R(12 + i * sw, h - 40, Math.ceil(sw), 8, i % 2 ? '#f1e8d4' : cc);
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#f1e8d4' : cc; ctx.beginPath(); ctx.arc(X + 12 + i * sw + sw / 2, Y + h - 32, sw / 2, 0, Math.PI); ctx.fill(); }
    R(12, h - 41, aw, 2, 'rgba(0,0,0,.3)');
    R(18, h - 22, w - 36, 10, '#6a4424'); R(18, h - 22, w - 36, 2, '#9a6c3c'); R(18, h - 13, w - 36, 2, '#3e2614');
    const coin = (x, y, r) => { ctx.fillStyle = '#7a5a14'; ctx.beginPath(); ctx.arc(X + x, Y + y + 0.8, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#e8c25a'; ctx.beginPath(); ctx.arc(X + x, Y + y, r, 0, Math.PI * 2); ctx.fill(); };
    coin(28, h - 25, 2.6); coin(33, h - 25.5, 2.6); coin(30.5, h - 28, 2.6); coin(w - 30, h - 25, 2.6);
    // a balança no balcão
    R(w / 2 - 1, h - 33, 2, 11, '#5a4520'); R(w / 2 - 9, h - 33, 18, 2, '#8a6a2a');
    ctx.fillStyle = '#c9a44a'; ctx.beginPath(); ctx.ellipse(X + w / 2 - 8, Y + h - 25, 4, 1.6, 0, 0, Math.PI * 2); ctx.ellipse(X + w / 2 + 8, Y + h - 25, 4, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    // a placa pendurada com a moeda
    R(w - 26, 30, 14, 2, '#3a2a1a'); R(w - 21, 32, 1, 4, '#3a2a1a'); R(w - 16, 32, 1, 4, '#3a2a1a');
    coin(w - 18.5, 43, 7.5); ctx.strokeStyle = '#8a6416'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(X + w - 18.5, Y + 43, 5, 0, Math.PI * 2); ctx.stroke();
    flag(6, 10, cc);
  };
  // ---------------------------------------------------------------- as janelas
  if (!WIDE_PANELS.includes('showCambio')) WIDE_PANELS.push('showCambio');
  UI.showCambio = function (ci) {
    if (!Coin.live(ci)) return;
    UI.open(`🪙 Casa de Câmbio de ${UI.esc(CIV_DEFS[ci].short)}`, Coin.html(ci), 'showCambio', [ci], 'Trocar moedas e vender joias, pedras e lingotes');
  };
  // as janelas de um reino certo usam a moeda dele: o presente ao soberano, o banco, o tesouro do rei
  const COIN_WIN = { showKGift: a => a[0], showBank: a => a[0] };
  for (const fn of Object.keys(COIN_WIN)) { const f = UI[fn]; if (typeof f !== 'function') continue; UI[fn] = function (...a) { return Coin.live(+a[0]) ? Coin.at(String(+a[0]), () => f.apply(this, a)) : f.apply(this, a); }; }
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'cambio') { Coin.act(d); return; }
    if (a === 'coinMark' || a === 'coinName') {
      const ci = +d.c; if (!G.civs[ci] || G.civs[ci].ruler !== 'player') return;
      const S = Coin.S(), D = S.def[ci] || (S.def[ci] = {});
      if (a === 'coinMark') { if (COIN_MARKS.some(m => m[0] === d.v)) { D.mark = d.v; UI.refresh(); } return; }
      const cu = Religion.cultureIdx(ci);
      Dialog.prompt({ icon: '🪙', title: 'O nome da moeda', text: `Como se chama a moeda de ${CIV_DEFS[ci].name}?`, value: Coin.name(String(ci)), max: 16,
        suggestions: [COIN_NAMES[cu % COIN_NAMES.length], 'Real', 'Ducado', 'Escudo', 'Soldo', 'Áureo'].filter((x, i, L) => L.indexOf(x) === i),
        check: t => !t ? 'Escreva um nome.' : t.length < 2 ? 'Nome curto demais.' : '' },
      t => { D.name = t.charAt(0).toUpperCase() + t.slice(1); Coin.ver++; UI.msg(`🪙 A moeda de ${CIV_DEFS[ci].short} agora se chama ${D.name}.`, 'gold'); UI.refresh(); });
      return;
    }
    const cur = UI.cur && COIN_WIN[UI.cur.fn] ? COIN_WIN[UI.cur.fn](UI.cur.args || []) : null;
    if (a === 'kgold' || a === 'kr') { const ci = +d.c; if (Coin.live(ci)) return Coin.at(String(ci), () => a0(a, d)); }
    if (cur !== null && cur !== undefined && Coin.live(+cur)) return Coin.at(String(+cur), () => a0(a, d));
    return a0(a, d);
  };
  // a aba Moeda do rei (e o Tesouro mostra o ouro na moeda do reino)
  RN_TABS.push(['moeda', '🪙', 'Moeda']);
  if (typeof TAB_ICON !== 'undefined') TAB_ICON['Moeda'] = 'g_coins';
  Reinado.T.moeda = ci => Coin.page(ci);
  const tz0 = Reinado.T.tesouro;
  if (typeof tz0 === 'function') Reinado.T.tesouro = function (ci, ...r) { return Coin.at(Coin.key(ci), () => tz0.call(this, ci, ...r)); };
  // o rosto do rei gravado na moeda (o retrato de verdade, em relevo)
  const sk0 = UI.showKingdom.bind(UI);
  UI.showKingdom = function (...a) {
    const r = sk0(...a);
    try {
      for (const cv of this.panel.querySelectorAll('canvas.cm-face')) {
        const p = cv.dataset.face === 'p' ? null : People.get(+cv.dataset.face), g = cv.getContext('2d');
        g.clearRect(0, 0, cv.width, cv.height);
        if (p) UI.drawPersonPortrait(cv, p, 2.2); else Game.drawPortrait(cv);
      }
    } catch (e) { console.error(e); }
    return r;
  };
}
