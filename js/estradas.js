'use strict';
// Estradas limpas: uma rede só em cada continente, ligada aos castelos, sem pedaços soltos no meio do nada.
// Roda no começo do jogo (depois de todos os módulos abrirem as estradas deles), ao carregar e uma vez por mês (as
// obras e a arrumação das vilas mudam prédios de lugar e deixam restos de estrada). Quatro passos:
//  1. o vão de um bloco no meio de uma estrada (um prédio que estava em cima dela e mudou de lugar) é tapado;
//  2. a ponta que não leva a nada (sem prédio, porto, caverna ou acampamento na ponta) é recolhida até o cruzamento;
//  3. o pedaço de estrada fora da rede principal: se serve a algum prédio, ganha a ligação mais curta até a rede
//     principal do continente; se não serve a nada, some;
//  4. as pontas de novo (o que sobrou dos pedaços apagados).
// Antes de tudo, cada imóvel (templos das sociedades, santuários, fortalezas, prédios das vilas e dos castelos...)
// ganha estrada na volta toda, onde o chão deixa, ligada à estrada mais próxima. Ficam de fora o que não é imóvel
// (muros, portões, torres, cavernas, acampamentos, peças de um bloco como o poço), o porto (que tem a estrada dele, da
// porta até a estrada principal), os lotes vazios das vilas e as suas construções (a sua base é você quem desenha).
// A estrada que você construiu e o bloco que você cortou nunca são mexidos. Cada mudança fica gravada como as obras
// (Urban.E().roads), e o jogo carregado volta igual.
const ESTRADAS_LINK_MAX = 140; // o caminho mais longo para ligar um pedaço à rede (blocos)
const ESTRADAS_SMALL = 40;     // pedaço sem prédio até este tamanho: some; maior, é ligado
const ESTRADAS_NORING = ['camp', 'cave', 'port', 'castle', 'dock', 'bridge'];

const Estradas = {
  R: null, // a máscara das estradas (e pontes) durante a arrumação: 1 = estrada
  isR(k) { return this.R ? this.R[k] === 1 : (World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE); },
  mask() { const t = World.tiles, N = t.length, R = this.R = new Uint8Array(N), a = T.ROAD, b = T.BRIDGE; for (let k = 0; k < N; k++) { const v = t[k]; if (v === a || v === b) R[k] = 1; } return R; },
  structAt(k) { const id = World.sgrid[k]; return id >= 0 && World.structs[id] && !World.structs[id].removed; },
  // o bloco serve a algum prédio (encostado num lado dele; só na diagonal não conta)
  anchored(k) {
    const W = WORLD_W, x = k % W, N = W * WORLD_H;
    if ((x > 0 && this.structAt(k - 1)) || (x < W - 1 && this.structAt(k + 1)) || (k >= W && this.structAt(k - W)) || (k < N - W && this.structAt(k + W))) return true;
    // o porto (e o cais): a estrada dele pode chegar pela quina ou parar a 2 blocos (a porta fica na terra em volta)
    const y = (k / W) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= WORLD_H) continue;
      const id = World.sgrid[ny * W + nx], s = id >= 0 ? World.structs[id] : null;
      if (s && !s.removed && (s.type === 'port' || s.type === 'dock')) return true;
    }
    return false;
  },
  deg(k) {
    const W = WORLD_W, x = k % W, R = this.R; let n = 0;
    if (R) { if (x > 0 && R[k - 1]) n++; if (x < W - 1 && R[k + 1]) n++; if (k >= W && R[k - W]) n++; if (k < R.length - W && R[k + W]) n++; return n; }
    if (x > 0 && this.isR(k - 1)) n++; if (x < W - 1 && this.isR(k + 1)) n++;
    if (k >= W && this.isR(k - W)) n++; if (k < W * (WORLD_H - 1) && this.isR(k + W)) n++;
    return n;
  },
  // as pontas (blocos de estrada com um vizinho de estrada ou nenhum), numa passada só
  endList() { const R = this.R, N = R.length, out = []; for (let k = 0; k < N; k++) if (R[k] && this.deg(k) <= 1) out.push(k); return out; },
  // estrada que não é sua (a sua e os blocos que você cortou ficam como você deixou)
  mine(k) { const E = Urban.E(); return (E.mine && E.mine[k] !== undefined) || !!(G.roadCut && G.roadCut[k]); },
  put(k, t, ch) {
    const E = Urban.E();
    World.tiles[k] = t; E.roads[k] = t; if (this.R) this.R[k] = t === T.ROAD || t === T.BRIDGE ? 1 : 0;
    if (t === T.ROAD) { World.obj[k] = 0; }
    else { if (World.roadLv) World.roadLv[k] = 0; if (E.rlv) delete E.rlv[k]; }
    ch.push(k);
  },
  unroad(k, ch) { this.put(k, Urban.groundOf(k), ch); },
  // 0. a estrada em volta de cada imóvel
  wantsRing(s) {
    return !!s && !s.removed && !s.hidden && s.w * s.h >= 2 && s.owner !== 'player' && !s.built && !ESTRADAS_NORING.includes(s.type) && !/wall|gate|tower|fence|palisade|pier/.test(s.type);
  },
  rings(ch) {
    const R = this.R, C = CastleRoads; let n = 0;
    for (const s of World.structs) {
      if (!this.wantsRing(s)) continue;
      const ring = []; let fresh = 0;
      for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) {
        if (j !== s.y - 1 && j !== s.y + s.h && i !== s.x - 1 && i !== s.x + s.w) continue;
        if (!World.inb(i, j)) continue; const k = World.idx(i, j);
        if (R[k]) { ring.push(k); continue; }
        if (this.mine(k) || !C.free(k) || !ROAD_GROUND.includes(World.tiles[k])) continue;
        this.put(k, T.ROAD, ch); ring.push(k); fresh++;
      }
      if (!fresh) continue;
      n++;
      // ligado à estrada mais próxima que não seja a dele
      const path = this.near(ring, new Set(ring));
      if (path) for (const k of path) if (!R[k]) this.put(k, T.ROAD, ch);
    }
    return n;
  },
  // o caminho mais curto (pela terra livre, até 4000 blocos de busca) de um anel até outra estrada
  near(starts, skip) {
    const W = WORLD_W, N = W * WORLD_H, R = this.R, prev = new Map(), q = [], cut = G.roadCut || {};
    for (const k of starts) { prev.set(k, -1); q.push(k); }
    for (let h = 0; h < q.length && q.length < 4000; h++) {
      const k = q[h];
      if (R[k] && !skip.has(k)) { const out = []; for (let c = k; c >= 0; c = prev.get(c)) out.push(c); return out; }
      const x = k % W;
      for (const m of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) {
        if (m < 0 || m >= N || prev.has(m)) continue;
        if (!R[m] && (this.structAt(m) || cut[m] || !ROAD_GROUND.includes(World.tiles[m]))) continue;
        prev.set(m, k); q.push(m);
      }
    }
    return null;
  },
  // 1. vãos de um bloco: chão livre entre duas pontas de estrada, uma de cada lado
  gaps(ch) {
    const W = WORLD_W, N = W * WORLD_H, cut = G.roadCut || {};
    let n = 0;
    const R = this.R, cand = new Set();
    // um vão fica entre duas pontas: só os blocos ao lado de uma ponta são olhados
    for (const e of this._ends) for (const d of [1, -1, W, -W]) { const k = e + d; if (k >= W && k < N - W && !R[k] && R[k + d]) cand.add(k); }
    for (const k of cand) {
      const h = R[k - 1] && R[k + 1] && !R[k - W] && !R[k + W], v = !h && R[k - W] && R[k + W] && !R[k - 1] && !R[k + 1];
      if (!h && !v) continue;
      const x = k % W; if (x === 0 || x === W - 1) continue;
      if (cut[k] || this.structAt(k) || !ROAD_GROUND.includes(World.tiles[k])) continue;
      const a = h ? k - 1 : k - W, b = h ? k + 1 : k + W;
      if (this.deg(a) > 1 || this.deg(b) > 1) continue; // as duas pontas morrem ali: era uma estrada só
      const lv = World.roadLv ? Math.max(World.roadLv[a] || 0, World.roadLv[b] || 0) : 0;
      this.put(k, T.ROAD, ch); if (lv && World.roadLv) { World.roadLv[k] = lv; const E = Urban.E(); E.rlv = E.rlv || {}; E.rlv[k] = lv; }
      n++;
    }
    return n;
  },
  // 2 e 4. pontas que não levam a nada, recolhidas até o cruzamento (ou até encostar num prédio)
  spurs(ch, only) {
    const W = WORLD_W, N = W * WORLD_H, q = [];
    const can = k => World.tiles[k] === T.ROAD && this.deg(k) <= 1 && !this.mine(k) && !this.anchored(k);
    for (const k of only || this._ends) if (can(k)) q.push(k);
    let n = 0;
    while (q.length) {
      const k = q.pop(); if (!can(k)) continue;
      this.unroad(k, ch); n++;
      for (const m of [k - 1, k + 1, k - W, k + W]) if (m >= 0 && m < N && World.tiles[m] === T.ROAD) q.push(m);
    }
    return n;
  },
  // 3. os pedaços fora da rede principal de cada continente
  pieces(ch) {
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
    // a rede principal de cada continente: o maior pedaço que chega à porta de um castelo
    const core = new Uint8Array(N), coreOf = {};
    for (const cp of World.capitals || []) {
      if (!cp || !cp.door) continue;
      let id = -1;
      for (const [dx, dy] of [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]]) { const x = cp.door.x + dx, y = cp.door.y + dy; if (World.inb(x, y) && comp[World.idx(x, y)] >= 0) { id = comp[World.idx(x, y)]; break; } }
      if (id < 0) continue; const P = info[id], il = P.isle;
      if (coreOf[il] === undefined || info[coreOf[il]].tiles.length < P.tiles.length) coreOf[il] = id;
    }
    for (const il in coreOf) for (const k of info[coreOf[il]].tiles) core[k] = 1;
    let linked = 0, gone = 0;
    // os maiores primeiro: um pedaço ligado vira parte da rede e os menores podem ligar nele
    const rest = info.filter(P => !Object.values(coreOf).includes(P.id)).sort((a, b) => b.tiles.length - a.tiles.length);
    for (const P of rest) {
      if (P.tiles.some(k => core[k])) continue;
      const keep = P.tiles.length > ESTRADAS_SMALL || P.tiles.some(k => this.anchored(k));
      const path = keep && coreOf[P.isle] !== undefined ? this.link(P.tiles, core) : null;
      if (path) { for (const k of path) if (!this.isR(k)) this.put(k, T.ROAD, ch); for (const k of P.tiles) core[k] = 1; for (const k of path) core[k] = 1; linked++; continue; }
      if (keep) continue; // serve a um prédio, mas não há caminho: fica como está
      if (P.tiles.some(k => this.mine(k) || World.tiles[k] === T.BRIDGE)) continue;
      for (const k of P.tiles) this.unroad(k, ch); gone++;
    }
    return { linked, gone, pieces: info.length };
  },
  // o caminho mais curto (pela terra livre) de um pedaço até a rede principal
  link(starts, core) {
    const W = WORLD_W, N = W * WORLD_H, prev = new Map(), q = [], cut = G.roadCut || {};
    for (const k of starts) { prev.set(k, -1); q.push(k); }
    for (let h = 0; h < q.length && q.length < 60000; h++) {
      const k = q[h];
      if (core[k]) { const out = []; for (let c = k; c >= 0; c = prev.get(c)) out.push(c); return out.length - 1 <= ESTRADAS_LINK_MAX ? out : null; }
      const x = k % W;
      for (const m of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) {
        if (m < 0 || m >= N || prev.has(m)) continue;
        const t = World.tiles[m];
        if (!(t === T.ROAD || t === T.BRIDGE) && (this.structAt(m) || cut[m] || !ROAD_GROUND.includes(t))) continue;
        prev.set(m, k); q.push(m);
      }
    }
    return null;
  },
  tidy(quiet) {
    if (G.dungeon || !World.tiles || !World.structs.length || typeof Urban === 'undefined') return null;
    const ch = [], t0 = performance.now();
    this.mask();
    const r = {};
    try {
      r.rings = this.rings(ch);
      this._ends = this.endList();
      r.gaps = this.gaps(ch);
      r.spurs = this.spurs(ch);
      Object.assign(r, this.pieces(ch));
      r.spurs += this.spurs(ch, ch.slice().flatMap(k => [k - 1, k + 1, k - WORLD_W, k + WORLD_W]));
    } finally { this.R = null; this._ends = null; }
    r.changed = ch.length; r.ms = +(performance.now() - t0).toFixed(1);
    if (ch.length) {
      if (ch.length > 300 || !World.chunks) { World.chunks = new Map(); if (World.mini) World.buildMinimap(); }
      else for (const k of ch) World.setTile(k, World.tiles[k]);
    }
    if (!quiet && ch.length) console.log('estradas arrumadas', r);
    return r;
  },
};

{
  // no começo do jogo e ao carregar: depois de todos (este arquivo é o último a embrulhar newGame e load)
  for (const k of ['newGame', 'load']) {
    const f0 = Game[k].bind(Game);
    Game[k] = async function (...a) { const r = await f0(...a); if (G.state === 'play') { try { Estradas.tidy(true); } catch (e) { console.error(e); } } return r; };
  }
  Month.on('Estradas.tidy', () => Estradas.tidy(true));
}
