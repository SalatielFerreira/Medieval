'use strict';
// Malha de estradas retas e sem pedaços soltos.
//  • As estradas principais dão a volta em cada continente: os reinos em volta do meio dele, cada um ligado ao vizinho
//    (fechando o círculo), pelo caminho mais curto (só para a frente, em L ou Z; curva custa caro, não sai escada) e,
//    entre os caminhos do mesmo tamanho, o mais perto da beira; ponte para atravessar rio.
//  • Toda outra estrada é a volta de uma construção ou a ligação dela até a malha — também reta, pelo caminho mais
//    curto. O que não está em volta de nada (e não é sua) some.
//  • Uma vez em cada jogo (novo ou salvo de antes): as estradas que não são a volta de uma construção, nem suas, nem o
//    píer, saem; as principais são refeitas retas; e a arrumação de sempre (Estradas.tidy) liga o resto. Cada mudança
//    fica gravada como as obras (Urban.E().roads).
//  • Daí em diante, todo caminho novo (a volta de um prédio novo, uma vila fundada, a rua de uma casa) sai reto.
//  • Os santuários ficam na beira da estrada principal, perto de um reino (um em cada continente).
const MALHA_V = 2; // (2: as principais em volta de cada continente, de vizinho a vizinho, pelo caminho mais curto; acampamentos sem estrada)
const MALHA_LINK = 300; // a ligação mais longa de um pedaço até a malha (blocos)

const Malha = {
  GC: null,
  gcost() {
    if (this.GC) return this.GC;
    const c = new Float32Array(64).fill(Infinity);
    for (const t of ROAD_GROUND) c[t] = 1;
    c[T.FOREST] = 1.1; c[T.HILL] = 1.25; c[T.SWAMP] = 1.5;
    return (this.GC = c);
  },
  // o mar (ponte só em rio e lago)
  sea() { if (this._seaFor === World.tiles && this._sea) return this._sea; this._sea = (G.terrain || 0) >= 15 && World.oceanMask ? World.oceanMask() : null; this._seaFor = World.tiles; return this._sea; },
  // onde não passa estrada: a baía e o píer dos portos, e a volta dos acampamentos de bandidos (eles ficam sem estrada)
  bay() {
    const L = typeof Ports !== 'undefined' ? Ports.list() : [], camps = World.structs.filter(s => s && !s.removed && s.type === 'camp');
    const key = L.map(s => s.id + (s.dir || '')).join(',') + '|' + camps.map(s => s.id).join(',');
    if (this._bk === key && this._bayFor === World.tiles && this._bay) return this._bay;
    const B = new Uint8Array(WORLD_W * WORLD_H);
    for (const s of L) if (s.dir) { const n = Ports.side(s.dir); for (let v = 0; v <= Ports.BAY_D; v++) for (let u = -2; u < n + 2; u++) { const [i, j] = Ports.at(s.x, s.y, s.dir, u, v); if (World.inb(i, j)) B[World.idx(i, j)] = 1; } }
    for (const s of camps) for (let j = s.y - 2; j <= s.y + s.h + 1; j++) for (let i = s.x - 2; i <= s.x + s.w + 1; i++) if (World.inb(i, j)) B[World.idx(i, j)] = 1;
    this._bk = key; this._bay = B; this._bayFor = World.tiles; return B;
  },
  opts(o) { return Object.assign({ turn: 4, road: 1, water: 6, max: 20000 }, o, { sea: this.sea(), bay: this.bay() }); },
  // o custo de abrir estrada num bloco (Infinity = não passa)
  cost(k, o) {
    const id = World.sgrid[k]; if (id >= 0) { const s = World.structs[id]; if (s && !s.removed) return Infinity; }
    if (o.bay[k] || (G.roadCut && G.roadCut[k])) return Infinity;
    const t = World.tiles[k];
    if (t === T.ROAD || t === T.BRIDGE) return World.pierMap && World._pierFor === World.tiles && World.pierMap[k] ? Infinity : o.road;
    if (t === T.WATER) return o.water && !(o.sea && o.sea[k]) ? o.water : Infinity;
    return o.flat && this.GC[t] < Infinity ? 1 : this.GC[t];
  },
  // a busca: de vários blocos de saída até o primeiro que é destino; cada curva custa `turn` (o caminho sai reto).
  // Devolve os blocos do destino até a saída, ou null.
  search(starts, isGoal, o) {
    this.gcost(); o = this.opts(o);
    const W = WORLD_W, N = W * WORLD_H, D = [1, -1, W, -W], S = new Set(starts), g = new Map(), prev = new Map(), done = new Set(), heap = new MinHeap();
    const to = o.to, h = to ? k => Math.abs(k % W - to.x) + Math.abs(((k / W) | 0) - to.y) : null;
    for (const k of S) { const st = k * 5 + 4; g.set(st, 0); prev.set(st, -1); heap.push(st, h ? h(k) : 0); }
    let n = 0;
    while (heap.size) {
      const st = heap.pop(); if (done.has(st)) continue; done.add(st);
      const k = (st / 5) | 0, d0 = st % 5, gs = g.get(st);
      if (!S.has(k) && isGoal(k)) { const out = []; for (let s = st; s >= 0; s = prev.get(s)) out.push((s / 5) | 0); return out; }
      if (++n > o.max || (o.maxCost && gs > o.maxCost)) return null;
      const x = k % W;
      for (let d = 0; d < 4; d++) {
        if ((d === 0 && x === W - 1) || (d === 1 && x === 0) || (d0 < 4 && d === (d0 ^ 1))) continue;
        const m = k + D[d]; if (m < 0 || m >= N || S.has(m)) continue;
        let c = this.cost(m, o);
        if (!isFinite(c)) { if (!isGoal(m)) continue; c = 1; }
        if (d0 < 4 && d !== d0) c += o.turn;
        // (só para a frente: o passo que volta ou sai de lado custa caro — o caminho fica do tamanho mínimo, em L ou Z)
        if (o.dir) { const mx = d === 0 ? 1 : d === 1 ? -1 : 0, my = d === 2 ? 1 : d === 3 ? -1 : 0; if ((mx && mx !== o.dir.sx) || (my && my !== o.dir.sy)) c += o.dir.back; }
        // (entre caminhos do mesmo tamanho, o que fica longe do meio do continente: a estrada vai pela beira)
        if (o.bias) { const B = o.bias, bx = m % W - B.x, by = ((m / W) | 0) - B.y; c += B.w * Math.max(0, 1 - Math.sqrt(bx * bx + by * by) / B.r); }
        const ns = m * 5 + d, ng = gs + c, old = g.get(ns);
        if (old !== undefined && old <= ng) continue;
        g.set(ns, ng); prev.set(ns, st); heap.push(ns, ng + (h ? h(m) : 0));
      }
    }
    return null;
  },
  // um caminho reto de um ponto a outro (a estrada de uma vila fundada, por exemplo); no formato de World.findPath
  line(sx, sy, ex, ey, o) {
    if (!World.inb(sx, sy) || !World.inb(ex, ey)) return null;
    if (World.isleOf && World.isleOf[World.idx(sx, sy)] !== World.isleOf[World.idx(ex, ey)]) return null;
    const e = World.idx(ex, ey), R = T.ROAD;
    // (para na primeira estrada que encontrar perto do destino: não refaz o que já existe)
    return this.search([World.idx(sx, sy)], k => k === e || (o && o.anyRoad && World.tiles[k] === R && Math.abs(k % WORLD_W - ex) + Math.abs(((k / WORLD_W) | 0) - ey) < 3), Object.assign({ to: { x: ex, y: ey }, turn: 6, road: 0.8, max: 400000 }, o));
  },
  // abre a estrada nos blocos do caminho (ponte na água); `put` = Estradas.put durante a arrumação
  lay(path, ch) {
    let n = 0; const E = Urban.E();
    for (const k of path) {
      const t = World.tiles[k]; if (t === T.ROAD || t === T.BRIDGE || World.sgrid[k] >= 0) continue;
      const nt = t === T.WATER ? T.BRIDGE : T.ROAD;
      if (ch) Estradas.put(k, nt, ch);
      else if (nt === T.ROAD) { if (!CastleRoads.carve(k % WORLD_W, (k / WORLD_W) | 0)) continue; }
      else { World.tiles[k] = nt; World.obj[k] = 0; E.roads[k] = nt; }
      n++;
    }
    return n;
  },
  // ---------------------------------------------------------------- uma vez por jogo: refazer a malha
  // as estradas que ficam: a volta de cada construção (o que encosta nela), as suas, o píer e as que estão debaixo
  // de uma construção (a ponte, o portão)
  keepMask() {
    const W = WORLD_W, N = W * WORLD_H, K = new Uint8Array(N), E = Urban.E();
    for (const s of World.structs) {
      if (!s || s.removed || s.hidden || !s.w || !s.h || s.type === 'camp' || /wall|fence|palisade/.test(s.type)) continue;
      for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) {
        if (!World.inb(i, j)) continue; const k = j * W + i;
        const t = World.tiles[k]; if (t === T.ROAD || t === T.BRIDGE) K[k] = 1;
      }
    }
    for (const k in E.mine || {}) K[+k] = 1;
    if (World.pierMap && World._pierFor === World.tiles) for (let k = 0; k < N; k++) if (World.pierMap[k]) K[k] = 1;
    return K;
  },
  // o meio e o raio de cada continente (pelos blocos dele)
  isles() {
    if (this._isFor === World.tiles && this._is) return this._is;
    const W = WORLD_W, M = new Map(), O = World.isleOf;
    if (O) for (let k = 0; k < O.length; k++) { const il = O[k]; if (!il || World.isWater(World.tiles[k])) continue; const q = M.get(il) || M.set(il, { x: 0, y: 0, n: 0 }).get(il); q.x += k % W; q.y += (k / W) | 0; q.n++; }
    for (const q of M.values()) { q.x /= q.n; q.y /= q.n; q.r = Math.sqrt(q.n / Math.PI); }
    this._isFor = World.tiles; return (this._is = M);
  },
  // os pares de castelos ligados pela estrada principal: em cada continente, os reinos em volta do meio dele (pelo
  // ângulo), cada um ligado ao vizinho, fechando o círculo (dois reinos: uma estrada só)
  pairs() {
    const C = World.capitals || [], by = new Map(), out = [], I = this.isles();
    C.forEach((c, i) => { if (!c || !c.door || !CIV_DEFS[i]) return; const il = World.isleAt(c.x, c.y); (by.get(il) || by.set(il, []).get(il)).push(i); });
    for (const [il, L] of [...by.entries()].sort((a, b) => a[0] - b[0])) {
      if (L.length < 2) continue;
      const q = I.get(il) || { x: L.reduce((a, i) => a + C[i].x, 0) / L.length, y: L.reduce((a, i) => a + C[i].y, 0) / L.length };
      L.sort((a, b) => Math.atan2(C[a].y - q.y, C[a].x - q.x) - Math.atan2(C[b].y - q.y, C[b].x - q.x));
      if (L.length === 2) { out.push([L[0], L[1]]); continue; }
      for (let n = 0; n < L.length; n++) out.push([L[n], L[(n + 1) % L.length]]);
    }
    return out;
  },
  // a estrada principal de uma porta a outra: do tamanho mínimo (só para a frente, em L ou Z), pela beira do continente
  direct(A, B) {
    const I = this.isles().get(World.isleAt(A.x, A.y)), e = World.idx(B.x, B.y);
    const o = { to: { x: B.x, y: B.y }, turn: 6, road: 1, water: 8, flat: true, max: 600000,
      dir: { sx: Math.sign(B.x - A.x), sy: Math.sign(B.y - A.y), back: 6 }, bias: I ? { x: I.x, y: I.y, r: I.r, w: 0.3 } : null };
    return this.search([World.idx(A.x, A.y)], k => k === e, o) || this.line(A.x, A.y, B.x, B.y, { turn: 8, road: 0.7, water: 5 });
  },
  // ---------------------------------------------------------------- os santuários
  shrineOf(a, b) { return (World.shrines || []).find(s => s && !s.removed && s.pair && ((s.pair[0] === a && s.pair[1] === b) || (s.pair[0] === b && s.pair[1] === a))) || null; },
  // o bloco colado no santuário por onde a estrada principal passa (o lado virado para o caminho entre os dois castelos)
  beside(s, A, B) {
    let best = null, bd = 1e9;
    for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) {
      if ((j !== s.y - 1 && j !== s.y + s.h) && (i !== s.x - 1 && i !== s.x + s.w)) continue;
      if ((j === s.y - 1 || j === s.y + s.h) && (i === s.x - 1 || i === s.x + s.w)) continue; // (a quina não encosta)
      if (!World.inb(i, j)) continue; const k = World.idx(i, j);
      if (World.sgrid[k] >= 0 || !(ROAD_GROUND.includes(World.tiles[k]) || World.tiles[k] === T.ROAD)) continue;
      const d = U.dist(i, j, A.x, A.y) + U.dist(i, j, B.x, B.y); if (d < bd) { bd = d; best = { x: i, y: j }; }
    }
    return best;
  },
  // dá para pôr o santuário (2×2, com a volta) aqui? Só o chão de sempre conta (a estrada não, e as árvores saem):
  // assim ele fica no mesmo lugar no jogo novo e no carregado
  shrineOk(x, y) {
    for (let j = y - 1; j <= y + 2; j++) for (let i = x - 1; i <= x + 2; i++) {
      if (!World.inb(i, j)) return false; const k = World.idx(i, j), t = World.tiles[k];
      if (World.sgrid[k] >= 0 || !(ROAD_GROUND.includes(t) || t === T.ROAD)) return false;
    }
    if (World.villages.some(v => v && Math.abs(x - v.x) <= PLAN_HX + 5 && Math.abs(y - v.y) <= PLAN_HY + 5)) return false;
    // (fora da área dos prédios do castelo: ali eles se juntam em volta dele)
    if ((World.capitals || []).some(c => c && U.dist(c.x, c.y, x, y) < 32)) return false;
    return !(World.shrines || []).some(s => U.dist(s.x, s.y, x, y) < 40);
  },
  rebuild() {
    const t0 = performance.now(), ch = [], W = WORLD_W;
    Estradas.mask();
    let gone = 0, main = 0;
    try {
      // 1. sai o que não é a volta de uma construção, nem seu, nem o píer
      const K = this.keepMask(), R = Estradas.R;
      for (let k = 0; k < R.length; k++) if (R[k] && !K[k]) { Estradas.unroad(k, ch); gone++; }
      // 2. a porta de cada castelo e o lado de terra de cada porto ficam com o seu bloco de estrada
      const door = (x, y) => { if (!World.inb(x, y)) return; const k = World.idx(x, y); if (World.sgrid[k] < 0 && ROAD_GROUND.includes(World.tiles[k])) Estradas.put(k, T.ROAD, ch); };
      for (const cp of World.capitals || []) if (cp && cp.door) door(cp.door.x, cp.door.y);
      if (typeof Ports !== 'undefined') for (const s of Ports.list()) if (s.dir) { const f = Ports.front(s); door(Math.floor(f.x), Math.floor(f.y)); }
      // 3. as estradas principais, retas, de porta a porta (a que tem santuário no caminho passa colada nele)
      for (const [a, b] of this.pairs()) {
        const A = World.capitals[a].door, B = World.capitals[b].door, sh = this.shrineOf(a, b), w = sh ? this.beside(sh, A, B) : null;
        const legs = w ? [[A, w], [w, B]] : [[A, B]];
        for (const [p0, p1] of legs) { const p = this.direct(p0, p1); if (p) main += this.lay(p, ch); }
      }
    } finally { Estradas.R = null; }
    // os caminhos abertos pelos moradores (eles voltavam ao carregar) agora são a volta das casas
    G.npcRoads = [];
    if (ch.length) { World.chunks = new Map(); if (World.mini) World.buildMinimap(); }
    console.log('malha refeita', { gone, main, changed: ch.length, ms: Math.round(performance.now() - t0) });
    return ch.length;
  },
};

{
  // ---------------------------------------------------------------- toda ligação nova sai reta
  // a volta de um prédio do castelo ou de uma vila até a estrada mais próxima (CastleRoads.link)
  CastleRoads.link = function (starts, skip, dry) {
    const p = Malha.search(starts, k => World.tiles[k] === T.ROAD && !skip.has(k), { turn: 4, max: 16000 });
    if (!p) return dry ? Infinity : 0;
    if (dry) return p.length;
    return Malha.lay(p);
  };
  // a volta de um imóvel até a estrada mais próxima (durante a arrumação)
  Estradas.near = function (starts, skip) {
    const R = this.R;
    return Malha.search(starts, k => R[k] === 1 && !skip.has(k), { turn: 4, max: 16000 });
  };
  // um pedaço fora da malha até a malha principal do continente
  Estradas.link = function (starts, core) {
    const p = Malha.search(starts, k => core[k] === 1, { turn: 5, max: 250000, maxCost: MALHA_LINK * 1.6 });
    return p && p.length - 1 <= MALHA_LINK ? p : null;
  };
  // as pontas da vila até as ruas dela
  Ruas.join = function (from, target) {
    const p = Malha.search([from], k => k !== from && target.has(k), { turn: 4, max: 24000 });
    if (!p) return false;
    Malha.lay(p); return true;
  };
  // os moradores não abrem mais caminhos soltos até as casas: cada casa tem a estrada em volta, ligada à malha
  NpcRoads.build = function (s) { s.noRoad = G.day; return false; };

  // a estrada que encosta num acampamento de bandidos não serve a ele (o acampamento fica sem estrada): a ponta que
  // leva até lá é recolhida
  const an0 = Estradas.anchored.bind(Estradas);
  Estradas.anchored = function (k) {
    if (!an0(k)) return false;
    const W = WORLD_W, x = k % W, N = W * WORLD_H, real = m => { const id = World.sgrid[m], s = id >= 0 ? World.structs[id] : null; return s && !s.removed && s.type !== 'camp'; };
    if ((x > 0 && real(k - 1)) || (x < W - 1 && real(k + 1)) || (k >= W && real(k - W)) || (k < N - W && real(k + W))) return true;
    const y = (k / W) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= WORLD_H) continue; const id = World.sgrid[ny * W + nx], s = id >= 0 ? World.structs[id] : null; if (s && !s.removed && (s.type === 'port' || s.type === 'dock')) return true; }
    return false;
  };

  // o píer não é estrada: fica fora da máscara da arrumação (não vira pedaço solto a ser ligado)
  const mk0 = Estradas.mask.bind(Estradas);
  Estradas.mask = function () {
    const R = mk0(), M = World.pierMap && World._pierFor === World.tiles ? World.pierMap : null;
    if (M) for (const s of Ports.list()) if (s.dir) for (let v = 0; v < Ports.PIER_L; v++) for (const u of [1, 2]) { const [i, j] = Ports.at(s.x, s.y, s.dir, u, v); if (World.inb(i, j) && M[World.idx(i, j)]) R[World.idx(i, j)] = 0; }
    return R;
  };

  // ---------------------------------------------------------------- os pedaços: o que não está em volta de nada some
  // (como Estradas.pieces, mas sem o "pedaço grande fica": só fica o que encosta numa construção, e ele é ligado
  // à malha; uma ligação que não dá certo não é procurada de novo a cada arrumação)
  Estradas.pieces = function (ch) {
    const W = WORLD_W, H = WORLD_H, N = W * H, comp = new Int32Array(N).fill(-1), info = [], R = this.R;
    for (let k = 0; k < N; k++) {
      if (!R[k] || comp[k] >= 0) continue;
      const id = info.length, tiles = [k]; comp[k] = id;
      for (let h = 0; h < tiles.length; h++) {
        const c = tiles[h], x = c % W;
        if (x > 0 && R[c - 1] && comp[c - 1] < 0) { comp[c - 1] = id; tiles.push(c - 1); }
        if (x < W - 1 && R[c + 1] && comp[c + 1] < 0) { comp[c + 1] = id; tiles.push(c + 1); }
        if (c >= W && R[c - W] && comp[c - W] < 0) { comp[c - W] = id; tiles.push(c - W); }
        if (c < N - W && R[c + W] && comp[c + W] < 0) { comp[c + W] = id; tiles.push(c + W); }
      }
      info.push({ id, tiles, isle: World.isleOf ? World.isleOf[k] : 0 });
    }
    // a malha principal de cada continente: o maior pedaço que chega à porta de um castelo
    const core = new Uint8Array(N), coreOf = {};
    for (const cp of World.capitals || []) {
      if (!cp || !cp.door) continue;
      let id = -1;
      for (const [dx, dy] of [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]]) { const x = cp.door.x + dx, y = cp.door.y + dy; if (World.inb(x, y) && comp[World.idx(x, y)] >= 0) { id = comp[World.idx(x, y)]; break; } }
      if (id < 0) continue; const P = info[id], il = P.isle;
      if (coreOf[il] === undefined || info[coreOf[il]].tiles.length < P.tiles.length) coreOf[il] = id;
    }
    for (const il in coreOf) for (const k of info[coreOf[il]].tiles) core[k] = 1;
    const cores = Object.values(coreOf), fail = Malha.fail || (Malha.fail = new Set());
    let linked = 0, gone = 0;
    const rest = info.filter(P => !cores.includes(P.id)).sort((a, b) => b.tiles.length - a.tiles.length);
    for (const P of rest) {
      if (P.tiles.some(k => core[k])) continue;
      if (P.tiles.some(k => this.anchored(k))) {
        const sig = P.tiles[0] + ':' + P.tiles.length;
        const path = coreOf[P.isle] !== undefined && !fail.has(sig) ? this.link(P.tiles, core) : null;
        if (!path) { fail.add(sig); continue; } // (serve a um prédio, mas não há caminho: fica como está)
        for (const k of path) if (!this.isR(k)) this.put(k, World.tiles[k] === T.WATER ? T.BRIDGE : T.ROAD, ch);
        for (const k of P.tiles) core[k] = 1; for (const k of path) core[k] = 1; linked++; continue;
      }
      if (P.tiles.some(k => this.mine(k) || (World.pierMap && World._pierFor === World.tiles && World.pierMap[k]))) continue;
      for (const k of P.tiles) this.unroad(k, ch); gone++;
    }
    return { linked, gone, pieces: info.length };
  };

  // ---------------------------------------------------------------- os santuários: na beira da estrada principal
  // Um em cada continente (até três), entre dois reinos vizinhos, a 34–56 blocos da porta de um deles (fora da área
  // dos prédios do castelo), ao lado do
  // caminho até o outro; a estrada principal desses dois reinos passa colada nele (Malha.rebuild). Antes ficavam no
  // meio do mato, a mais de 100 blocos de qualquer castelo.
  Faith.placeShrines = function () {
    World.shrines = [];
    const names = ['Santuário da Montanha Branca', 'Santuário das Três Fontes', 'Santuário do Eremita'];
    const rng = U.mulberry32(World.seed + 777), C = World.capitals || [], byIsle = new Map();
    for (const p of Malha.pairs()) { const il = World.isleAt(C[p[0]].x, C[p[0]].y); (byIsle.get(il) || byIsle.set(il, []).get(il)).push(p); }
    const isles = [...byIsle.keys()].sort((a, b) => a - b), pick = [];
    for (let i = 0; pick.length < 3 && i < 24 && isles.length; i++) {
      const L = byIsle.get(isles[i % isles.length]), p = L[Math.floor(rng() * L.length)];
      if (!pick.some(q => q[0] === p[0] && q[1] === p[1])) pick.push(rng() < 0.5 ? p : [p[1], p[0]]);
    }
    const add = (x, y, pair) => {
      for (let j = y - 1; j <= y + 2; j++) for (let i = x - 1; i <= x + 2; i++) World.obj[World.idx(i, j)] = 0;
      const n = World.shrines.length, s = World.addStruct('shrine', x, y, 2, 2, -1, { shrine: n, sname: names[n], pair });
      World.shrines.push(s); return s;
    };
    // na direção do outro castelo (ou, sem par, em volta do castelo), a 20–40 blocos da porta, 3 a 5 para o lado
    const near = (A, dirs, pair) => {
      for (let d = 34; d <= 56; d += 2) for (const [ux, uy] of dirs) for (const off of [3, -3, 4, -4, 5, -5]) {
        const x = Math.round(A.x + ux * d - uy * off), y = Math.round(A.y + uy * d + ux * off);
        if (World.sameIsle(x, y, A.x, A.y) && Malha.shrineOk(x, y)) return add(x, y, pair);
      }
      return null;
    };
    for (const [a, b] of pick) {
      if (World.shrines.length >= 3) break;
      const A = C[a].door, B = C[b].door, L = Math.max(1, U.dist(A.x, A.y, B.x, B.y));
      near(A, [[(B.x - A.x) / L, (B.y - A.y) / L]], [a, b]);
    }
    // (sobrou santuário sem lugar: perto de um castelo qualquer)
    const ring = []; for (let k = 0; k < 16; k++) ring.push([Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);
    for (let i = 0; World.shrines.length < 3 && i < C.length; i++) { const c = C[Math.floor(rng() * C.length)]; if (c && c.door) near(c.door, ring, null); }
  };
  // o jogo salvo que estava em peregrinação: o destino vai para o lugar novo do santuário
  { const ld0 = Game.load.bind(Game);
    Game.load = async function (...a) {
      const r = await ld0(...a);
      if (G.state === 'play' && G.ping) { const s = (World.shrines || []).find(q => q && q.sname === G.ping.name); if (s) G.ping = Object.assign({}, G.ping, { x: s.x + 1, y: s.y + 1 }); }
      return r;
    }; }

  // ---------------------------------------------------------------- a primeira arrumação de cada jogo refaz a malha
  const td0 = Estradas.tidy.bind(Estradas);
  Estradas.tidy = function (quiet) {
    if (G.dungeon || !World.tiles || !World.structs.length || typeof Urban === 'undefined') return td0(quiet);
    const E = Urban.E();
    if ((E.malha | 0) < MALHA_V) { try { Malha.rebuild(); } catch (e) { console.error(e); } E.malha = MALHA_V; Malha.fail = null; }
    return td0(quiet);
  };
  // um jogo novo (ou carregado) começa sem as ligações que falharam no outro
  for (const k of ['newGame', 'load']) { const f0 = Game[k].bind(Game); Game[k] = async function (...a) { Malha.fail = null; return f0(...a); }; }
}
