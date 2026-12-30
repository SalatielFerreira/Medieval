'use strict';
// 🏘️ Tudo agrupado: entre uma construção e a outra, só 1 bloco (a estrada). As vilas já são quarteirões (townplan.js);
// aqui entram o resto:
//  • 🏰 Os prédios do castelo (catedral, banco, cemitério, arena e prisão) ficam colados nele, um ao lado do outro, com
//    só a estrada entre eles (o maior primeiro, o mais perto do castelo que couber, dentro do reino e fora das vilas).
//    O porto continua na água.
//  • 🕯️ Os templos das sociedades entram nos quarteirões das vilas do reino (a capital primeiro, um por vila de cada vez),
//    em vez de soltos pelo campo. Os templos novos (a sua sociedade, quando você funda) também.
//  • 🛣️ As estradas que levavam aos lugares antigos e ficaram sem saída saem do mapa.
// Feito uma vez em cada jogo (jogo novo ou jogo salvo antigo); as mudanças ficam guardadas como as do rei.
const PACK_V = 1;
const PACK_CASTLE = ['cemetery', 'arena', 'prison', 'cathedral', 'bank'];

const Pack = {
  S() { const S = TownPlan.S(); S.pack = S.pack || 0; return S; },
  // um bloco ocupado por outra construção
  taken(k, self) { const id = World.sgrid[k]; return id >= 0 && id !== self && World.structs[id] && !World.structs[id].removed; },
  // um bloco das ruas do traçado de uma vila (a avenida do centro e a rua principal)
  street(i, j) {
    return World.villages.some(v => v && !v.ruin && Math.abs(i - v.x) <= PLAN_HX + 1 && Math.abs(j - v.y) <= PLAN_HY + 1
      && (i === v.x || j === v.y - 1));
  },
  // o retângulo cai numa rua do traçado de alguma vila?
  inVillage(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.street(i, j)) return true; return false; },
  // cabe aqui? chão bom e do reino por dentro; em volta, 1 bloco livre de construções (vira a estrada) e sem água
  fits(s, x, y, ci, keep) {
    for (let j = y - 1; j <= y + s.h; j++) for (let i = x - 1; i <= x + s.w; i++) {
      if (!World.inb(i, j)) return false;
      const k = World.idx(i, j); if (this.taken(k, s.id)) return false;
      if (keep && keep(i, j)) return false;
      const inner = i >= x && i < x + s.w && j >= y && j < y + s.h, t = World.tiles[k];
      if (inner) { if (!ROAD_GROUND.includes(t)) return false; if (World.terr && World.terr[k] !== ci) return false; }
      else if (t === T.WATER || t === T.DEEP || t === T.MOUNT) return false;
    }
    return true;
  },
  // sem estrada por baixo (um prédio em cima da estrada cortaria o caminho entre as vilas)
  dry(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const t = World.tile(i, j); if (t === T.ROAD || t === T.BRIDGE) return false; } return true; },
  // uma estrada posta pelo jogo (não a do mapa original nem a sua)
  ours(k) { const E = Urban.E(); return E.roads[k] === T.ROAD && E.mine[k] === undefined && World.tiles[k] === T.ROAD; },
  revert(k) { const E = Urban.E(), g = Urban.groundOf(k); World.tiles[k] = g; E.roads[k] = g; if (World.roadLv) World.roadLv[k] = 0; if (E.rlv) delete E.rlv[k]; },
  // quantos blocos livres entre dois retângulos (0 = encostados)
  between(a, x, y, w, h) { return Math.max(a.x - (x + w), x - (a.x + a.w), a.y - (y + h), y - (a.y + a.h)); },
  move(s, x, y, olds) {
    if (s.x === x && s.y === y) return false;
    olds.push({ x: s.x, y: s.y, w: s.w, h: s.h });
    TownPlan.busy = true; try { Urban.relocate(s, x, y, false); } finally { TownPlan.busy = false; }
    return true;
  },
  // ---------------------------------------------------------------- o castelo e os prédios dele
  castle(ci, olds) {
    const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); if (!cs) return 0;
    const cx = cs.x + cs.w / 2, cy = cs.y + cs.h / 2, px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE);
    const list = World.structs.filter(s => s && !s.removed && !s.hidden && PACK_CASTLE.includes(s.type) && s.owner === ci && U.dist(s.x, s.y, cs.x, cs.y) < 50 && !TownPlan.userPlaced(s))
      .sort((a, b) => b.w * b.h - a.w * a.h || PACK_CASTLE.indexOf(a.type) - PACK_CASTLE.indexOf(b.type));
    // a frente do castelo fica livre (a porta e a saída), e ninguém é posto em cima do herói
    const door = World.capitals[ci] && World.capitals[ci].door;
    const keep = (i, j) => (door && Math.abs(i - door.x) <= 1 && j > cs.y + cs.h - 1 && j <= cs.y + cs.h + 2) || (i === px && j === py);
    // as estradas que o jogo pôs em volta (as voltas e os acessos antigos) saem: o arranjo novo faz as dele
    const CR = CastleRoads.S();
    for (const s of World.structs) if (s && !s.removed && CROAD_TYPES.includes(s.type) && s.owner === ci) delete CR[CastleRoads.key(s)];
    for (let j = cs.y - 24; j <= cs.y + cs.h + 24; j++) for (let i = cs.x - 26; i <= cs.x + cs.w + 26; i++) {
      if (!World.inb(i, j)) continue; const k = World.idx(i, j);
      if (this.ours(k) && !this.street(i, j) && !World.villages.some(v => v && !v.ruin && TownPlan.inBox(v, i, j))) this.revert(k);
    }
    const near = [cs]; let n = 0;
    const score = (s, x, y) => Math.min(...near.map(a => this.between(a, x, y, s.w, s.h))) * 1000 + Math.max(0, this.between(cs, x, y, s.w, s.h) - 1) * 40 + U.dist(x + s.w / 2, y + s.h / 2, cx, cy);
    for (const s of list) {
      let best = null, bs = this.fits(s, s.x, s.y, ci, keep) && !this.inVillage(s.x, s.y, s.w, s.h) ? score(s, s.x, s.y) : 1e9;
      for (let y = Math.floor(cy) - 30; y <= cy + 30; y++) for (let x = Math.floor(cx) - 34; x <= cx + 34; x++) {
        const sc = score(s, x, y); if (sc >= bs) continue;
        if (!this.fits(s, x, y, ci, keep) || this.inVillage(x, y, s.w, s.h)) continue;
        bs = sc; best = { x, y };
      }
      if (best && this.move(s, best.x, best.y, olds)) n++;
      near.push(s);
    }
    for (let j = cs.y - 1; j <= cs.y + cs.h; j++) for (let i = cs.x - 1; i <= cs.x + cs.w; i++) if (j === cs.y - 1 || j === cs.y + cs.h || i === cs.x - 1 || i === cs.x + cs.w) CastleRoads.carve(i, j);
    return n;
  },
  // ---------------------------------------------------------------- os templos nos quarteirões das vilas
  // um lote livre no traçado da vila (as fileiras de 4 em 4, fora da avenida do centro), o mais perto do centro
  lot(vi, s) {
    const v = World.villages[vi]; if (!v || v.ruin) return null;
    const occ = new Map(), x0 = v.x - PLAN_HX - 3, x1 = v.x + PLAN_HX + 3, y0 = v.y - PLAN_HY - 3, y1 = v.y + PLAN_HY + 3;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { if (!World.inb(i, j)) continue; const k = World.idx(i, j), id = World.sgrid[k]; if (id >= 0 && World.structs[id] && !World.structs[id].removed) occ.set(k, id); }
    const hh = TownPlan.span(s.h), px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE);
    let best = null, bs = 1e9;
    for (let k = -4; k <= 4; k++) {
      const top = v.y + PLAN_ROW * k; if (top < v.y - PLAN_HY || top + hh - 1 > v.y + PLAN_HY) continue;
      for (let x = v.x - PLAN_HX; x + s.w - 1 <= v.x + PLAN_HX; x++) {
        if (x <= v.x && x + s.w - 1 >= v.x) continue;
        const sc = Math.abs(x + s.w / 2 - v.x - 0.5) + Math.abs(top + hh / 2 - v.y) * 1.6; if (sc >= bs) continue;
        if (World.terr && World.terr[World.idx(x, top)] !== s.owner) continue;
        if (this.inVillage(x, top, s.w, s.h) || !this.dry(x, top, s.w, s.h)) continue;
        if (TownPlan.fits(s, x, top, hh, vi, occ, px, py)) { bs = sc; best = { x, y: top }; }
      }
    }
    return best;
  },
  // as vilas do reino, a capital primeiro (os templos se dividem entre elas)
  villagesOf(ci) {
    return World.villages.map((v, i) => ({ v, i })).filter(x => x.v && !x.v.ruin && !x.v.free && x.v.civ === ci)
      .sort((a, b) => (b.v.capital ? 1 : 0) - (a.v.capital ? 1 : 0) || a.i - b.i).map(x => x.i);
  },
  inLot(s) { return World.villages.some((v, vi) => v && !v.ruin && TownPlan.inBox(v, s.x, s.y) && TownPlan.inBox(v, s.x + s.w - 1, s.y + s.h - 1)); },
  lodges(olds) {
    let n = 0; const turn = {};
    for (const s of World.structs) {
      if (!s || s.removed || s.type !== 'soc_lodge' || typeof s.owner !== 'number' || this.inLot(s)) continue;
      const vs = this.villagesOf(s.owner); if (!vs.length) continue;
      const t = turn[s.owner] || 0;
      for (let k = 0; k < vs.length; k++) { const vi = vs[(t + k) % vs.length], p = this.lot(vi, s); if (p) { if (this.move(s, p.x, p.y, olds)) n++; turn[s.owner] = t + k + 1; break; } }
    }
    return n;
  },
  // quais vilas estão na mesma malha de estradas (um texto: muda se alguma vila ficou isolada)
  nets() {
    const W = WORLD_W, road = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE, comp = new Map(); let id = 0;
    const out = [];
    for (const v of World.villages) {
      if (!v || v.ruin || v.free) continue;
      let start = -1; for (let r = 0; r < 10 && start < 0; r++) for (let j = -r; j <= r && start < 0; j++) for (let i = -r; i <= r; i++) { if (!World.inb(v.x + i, v.y + j)) continue; const k = World.idx(v.x + i, v.y + j); if (road(k)) { start = k; break; } }
      if (start < 0) { out.push(-1); continue; }
      if (!comp.has(start)) {
        const q = [start]; comp.set(start, id);
        for (let h = 0; h < q.length; h++) { const x = q[h] % W, y = (q[h] / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!World.inb(nx, ny)) continue; const k = World.idx(nx, ny); if (road(k) && !comp.has(k)) { comp.set(k, id); q.push(k); } } }
        id++;
      }
      out.push(comp.get(start));
    }
    // o nome de cada malha é o da primeira vila dela (assim duas contagens iguais dão o mesmo texto)
    const first = new Map(); return out.map((c, i) => { if (c < 0) return -1; if (!first.has(c)) first.set(c, i); return first.get(c); }).join(',');
  },
  // ---------------------------------------------------------------- as estradas que ficaram sem saída
  prune(olds) {
    const E = Urban.E(), W = WORLD_W;
    const ours = k => E.roads[k] === T.ROAD && E.mine[k] === undefined && World.tiles[k] === T.ROAD;
    const road = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE;
    const byStruct = (x, y) => { for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (World.inb(i, j) && this.taken(World.idx(i, j), -1)) return true; return false; };
    const inV = (x, y) => World.villages.some(v => v && Math.abs(x - v.x) <= PLAN_HX + 2 && Math.abs(y - v.y) <= PLAN_HY + 2);
    const revert = k => { const g = Urban.groundOf(k); World.tiles[k] = g; E.roads[k] = g; if (World.roadLv) World.roadLv[k] = 0; if (E.rlv) delete E.rlv[k]; };
    let n = 0;
    // a volta dos lugares antigos (menos quando ela é a passagem entre duas estradas: as vilas continuam ligadas)
    let net = this.nets();
    for (const o of olds) {
      const gone = [];
      for (let j = o.y - 1; j <= o.y + o.h; j++) for (let i = o.x - 1; i <= o.x + o.w; i++) {
        if (!World.inb(i, j)) continue; const k = World.idx(i, j);
        if (ours(k) && !byStruct(i, j) && !this.street(i, j)) { gone.push([k, World.tiles[k], E.roads[k], World.roadLv ? World.roadLv[k] : 0, E.rlv ? E.rlv[k] : undefined]); revert(k); }
      }
      if (!gone.length) continue;
      const now = this.nets();
      if (now === net) n += gone.length;
      else for (const [k, t, r, lv, rl] of gone) { World.tiles[k] = t; E.roads[k] = r; if (World.roadLv) World.roadLv[k] = lv; if (E.rlv && rl !== undefined) E.rlv[k] = rl; }
    }
    // os caminhos que agora não levam a lugar nenhum (pontas soltas), até não sobrar nenhuma
    let todo = Object.keys(E.roads).map(Number).filter(k => ours(k));
    for (let pass = 0; pass < 400 && todo.length; pass++) {
      const next = [];
      for (const k of todo) {
        if (!ours(k)) continue; const x = k % W, y = (k / W) | 0;
        if (inV(x, y) || byStruct(x, y)) continue;
        let deg = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (World.inb(x + dx, y + dy) && road(World.idx(x + dx, y + dy))) deg++;
        if (deg <= 1) { revert(k); n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (World.inb(x + dx, y + dy)) next.push(World.idx(x + dx, y + dy)); }
      }
      todo = next;
    }
    return n;
  },
  // ao carregar: quem nasceu no lugar antigo porque o novo ainda estava ocupado (o banco procura o lugar antes de os
  // outros prédios do castelo mudarem) vai para o lugar guardado
  restore() {
    const E = Urban.E(); let n = 0;
    for (const s of World.structs) {
      if (!s || s.removed || !PACK_CASTLE.includes(s.type)) continue;
      const m = E.moved && E.moved[s.okey]; if (!m || (m.x === s.x && m.y === s.y)) continue;
      if (Graves.spotErr(s, m.x, m.y, true, s.w, s.h)) continue;
      TownPlan.busy = true; try { Urban.relocate(s, m.x, m.y, true); } finally { TownPlan.busy = false; } n++;
    }
    if (n) World.chunks.clear();
    return n;
  },
  // alguma vila ficou fora da malha de estradas de antes? abre o caminho mais curto (pela terra livre) da malha dela até a
  // malha onde ela estava
  reconnect(target) {
    const W = WORLD_W, N = W * WORLD_H, road = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const vs = World.villages.filter(v => v && !v.ruin && !v.free), b = target.split(',');
    for (let tries = 0; tries < 20; tries++) {
      if (this.nets() === target) return true;
      // as malhas de todas as estradas
      const comp = new Int32Array(N).fill(-1); let id = 0;
      for (let k = 0; k < N; k++) { if (comp[k] >= 0 || !road(k)) continue; const q = [k]; comp[k] = id; for (let h = 0; h < q.length; h++) { const x = q[h] % W, y = (q[h] / W) | 0; for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (!World.inb(nx, ny)) continue; const n = World.idx(nx, ny); if (comp[n] < 0 && road(n)) { comp[n] = id; q.push(n); } } } id++; }
      const at = v => { for (let r = 0; r < 10; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (!World.inb(v.x + i, v.y + j)) continue; const k = World.idx(v.x + i, v.y + j); if (comp[k] >= 0) return comp[k]; } return -1; };
      const a = vs.map(at);
      let pi = -1, pj = -1;
      for (let i = 0; i < vs.length && pi < 0; i++) for (let j = 0; j < vs.length; j++) if (b[i] === b[j] && a[i] !== a[j] && a[i] >= 0 && a[j] >= 0) { pi = i; pj = j; break; }
      if (pi < 0) return false;
      const from = a[pi], to = a[pj], prev = new Int32Array(N).fill(-2), q = [];
      for (let k = 0; k < N; k++) if (comp[k] === from) { prev[k] = -1; q.push(k); }
      let hit = -1;
      for (let h = 0; h < q.length && hit < 0; h++) {
        const k = q[h], x = k % W, y = (k / W) | 0;
        for (const [dx, dy] of D4) {
          const nx = x + dx, ny = y + dy; if (!World.inb(nx, ny)) continue; const n = World.idx(nx, ny); if (prev[n] !== -2) continue;
          if (comp[n] === to) { prev[n] = k; hit = n; break; }
          if (!road(n) && (!ROAD_GROUND.includes(World.tiles[n]) || !CastleRoads.free(n))) continue;
          prev[n] = k; q.push(n);
        }
      }
      if (hit < 0) return false;
      for (let k = prev[hit]; k >= 0 && comp[k] !== from; k = prev[k]) if (!road(k)) CastleRoads.carve(k % W, (k / W) | 0);
      World.touchArea(0, 0, 1, 1);
    }
    return this.nets() === target;
  },
  // ---------------------------------------------------------------- uma vez por jogo
  ensure() {
    const S = this.S(); if (S.pack >= PACK_V) return 0;
    const olds = [], net0 = this.nets(); let n = 0;
    for (const c of G.civs) if (c && !c.dead && World.capitals[c.id]) n += this.castle(c.id, olds);
    n += this.lodges(olds);
    CastleRoads.ensure(); if (typeof SocX !== 'undefined') SocX.ensure();
    this.prune(olds);
    this.reconnect(net0);
    S.pack = PACK_V;
    World.chunks.clear(); if (World.mini) World.buildMinimap();
    return n;
  },
};

{
  // os templos novos (a sua sociedade, a Thule nos jogos antigos) já nascem num lote de uma vila do reino
  const sp0 = Lodges.spread.bind(Lodges);
  Lodges.spread = function (ci, taken) {
    const vs = Pack.villagesOf(ci), probe = { id: -1, w: 3, h: 3, owner: ci };
    const n = World.structs.filter(s => s && !s.removed && s.type === 'soc_lodge' && s.owner === ci).length;
    for (let k = 0; k < vs.length; k++) { const p = Pack.lot(vs[(n + k) % vs.length], probe); if (p) return p; }
    return sp0(ci, taken);
  };
  for (const k of ['newGame', 'load']) {
    const f0 = Game[k].bind(Game);
    Game[k] = async function (...a) { const r = await f0(...a); if (G.state === 'play') { try { if (k === 'load') Pack.restore(); Pack.ensure(); } catch (e) { console.error(e); } } return r; };
  }
}

// ------------------------------------------------------------------ a estrada de quem saiu
// Construção demolida, queimada ou em ruína: a estrada em volta dela sai junto (e os caminhos que só levavam a ela).
// Ficam: os blocos que encostam em outra construção, as ruas do traçado da vila, as estradas que você fez e qualquer
// bloco cuja saída desligaria outra construção ou as vilas (a ligação de quem está em volta continua a mesma).
const PACK_NOROAD = ['vwall', 'wall_stone', 'wall_wood', 'vgate'];
Object.assign(Pack, {
  RB: 12, // até onde se olha em volta (fora desse quadro nada muda, então a ligação de longe continua igual)
  clearAround(o) {
    if (!o || PACK_NOROAD.includes(o.type) || TownPlan.busy || this.restoring || G.state !== 'play') return 0;
    const E = Urban.E(), W = WORLD_W, R = this.RB, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const x0 = Math.max(0, o.x - R), y0 = Math.max(0, o.y - R), x1 = Math.min(WORLD_W - 1, o.x + o.w - 1 + R), y1 = Math.min(WORLD_H - 1, o.y + o.h - 1 + R);
    const road = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE;
    const live = id => { const s = World.structs[id]; return s && s !== o && !s.removed && !s.hidden && !s.ruined; };
    const byStruct = (x, y) => { for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (World.inb(i, j) && live(World.sgrid[World.idx(i, j)])) return true; return false; };
    const edge = (x, y) => x <= x0 || y <= y0 || x >= x1 || y >= y1;
    const can = (x, y) => { const k = World.idx(x, y); return World.tiles[k] === T.ROAD && !(E.mine && E.mine[k] !== undefined) && !edge(x, y) && !byStruct(x, y) && !this.street(x, y); };
    // as "pontas" que precisam continuar ligadas entre si: a estrada colada nas construções e a que sai do quadro
    const anchors = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = World.idx(x, y); if (road(k) && (edge(x, y) || byStruct(x, y))) anchors.push(k); }
    const label = () => {
      const c = new Map(); let id = 0;
      for (const a of anchors) { if (c.has(a)) continue; const q = [a]; c.set(a, id);
        for (let h = 0; h < q.length; h++) { const x = q[h] % W, y = (q[h] / W) | 0; for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (nx < x0 || ny < y0 || nx > x1 || ny > y1) continue; const k = World.idx(nx, ny); if (road(k) && !c.has(k)) { c.set(k, id); q.push(k); } } }
        id++; }
      return anchors.map(a => c.get(a));
    };
    const before = label(), same = () => { const now = label(), m = new Map(); for (let i = 0; i < anchors.length; i++) { const b = before[i], n = now[i]; if (m.has(b) && m.get(b) !== n) return false; m.set(b, n); } return true; };
    const revert = k => { const g = Urban.groundOf(k), keep = [World.tiles[k], E.roads[k], World.roadLv ? World.roadLv[k] : 0, E.rlv ? E.rlv[k] : undefined]; World.tiles[k] = g; E.roads[k] = g; if (World.roadLv) World.roadLv[k] = 0; if (E.rlv) delete E.rlv[k]; return keep; };
    const undo = (k, [t, r, lv, rl]) => { World.tiles[k] = t; if (r === undefined) delete E.roads[k]; else E.roads[k] = r; if (World.roadLv) World.roadLv[k] = lv; if (E.rlv && rl !== undefined) E.rlv[k] = rl; };
    let n = 0; const seed = [];
    // 1) a volta da construção, bloco a bloco (só sai se ninguém perder a ligação)
    for (let j = o.y - 1; j <= o.y + o.h; j++) for (let i = o.x - 1; i <= o.x + o.w; i++) {
      if (!World.inb(i, j) || (i >= o.x && i < o.x + o.w && j >= o.y && j < o.y + o.h) || !can(i, j)) continue;
      const k = World.idx(i, j), keep = revert(k);
      if (same()) { n++; seed.push(k); } else undo(k, keep);
    }
    // 2) os caminhos que levavam só a ela e ficaram sem saída, até a primeira esquina
    let todo = seed;
    for (let pass = 0; pass < 200 && todo.length; pass++) {
      const next = [];
      for (const k0 of todo) { const x = k0 % W, y = (k0 / W) | 0;
        for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (!World.inb(nx, ny) || !can(nx, ny)) continue; const k = World.idx(nx, ny);
          let deg = 0; for (const [ex, ey] of D4) if (World.inb(nx + ex, ny + ey) && road(World.idx(nx + ex, ny + ey))) deg++;
          if (deg <= 1) { revert(k); n++; next.push(k); } } }
      todo = next;
    }
    if (n) { World.touchArea(x0, y0, x1 - x0 + 1, y1 - y0 + 1); World.chunks.clear(); }
    return n;
  },
});
{
  // demolida, queimada, sumida do mapa (menos quando ela só muda de lugar, ao carregar o jogo e quando era invisível)
  const rm0 = World.removeStruct.bind(World);
  World.removeStruct = function (s) { const was = s && !s.hidden && !s.removed; const r = rm0(s); if (was) try { Pack.clearAround(s); } catch (e) { console.error(e); } return r; };
  const rs0 = Urban.restore.bind(Urban);
  Urban.restore = function (...a) { Pack.restoring = true; try { return rs0(...a); } finally { Pack.restoring = false; } };
  // casas que viraram ruína (cerco, vila em decadência)
  const sh0 = Towns.show.bind(Towns);
  Towns.show = function (v) {
    const r = sh0(v);
    if (v && v.ruin > 0 && G.state === 'play' && !Pack.restoring) for (const s of World.structs) if (s && s.ruined && !s.roadGone && !s.removed && s.type === 'vhouse' && U.dist(s.x, s.y, v.x, v.y) < 12) { s.roadGone = true; try { Pack.clearAround(s); } catch (e) { console.error(e); } }
    return r;
  };
}
