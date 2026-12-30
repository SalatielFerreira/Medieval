'use strict';
// Estradas com 2 de largura: a principal, a ligação de uma construção para outra e a volta de cada imóvel.
// O traçado de sempre continua desenhando a linha do meio (a "linha" da estrada: anéis, ligações, principais, pontes);
// em cima dela, cada bloco ganha a segunda faixa ao lado: o primeiro quadrado de 2 × 2 em volta dele (para a direita e
// para baixo, depois para os outros lados) que esteja todo em chão livre. Na volta de um imóvel, a faixa fica do lado de
// fora (o lado de dentro é o prédio). Ponte ganha ponte ao lado, na água do rio. Onde não cabe (entre dois prédios
// colados, na beira da água, junto de uma muralha), a estrada fica com 1.
// As faixas ficam anotadas (Urban.E().lane): a arrumação das estradas (Estradas.tidy) olha só a linha do meio (as
// faixas não contam como pontas nem como pedaços soltos) e, no fim, refaz as faixas: a que perdeu a linha some, a que
// falta aparece. As ruas de uma vila ganham as faixas assim que são abertas. A estrada que você construiu fica com a
// largura que você deu.
const Faixas = {
  L() { const E = Urban.E(); return E.lane || (E.lane = {}); },
  isLane(k) { const E = G.urban; return !!(E && E.lane && E.lane[k]); },
  road(k) { const t = World.tiles[k]; return t === T.ROAD || t === T.BRIDGE; },
  // imóvel com estrada em volta encostado (a faixa ali vira linha do meio: é a volta dele)
  ringNext(k) {
    const W = WORLD_W, x = k % W, y = (k / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (!World.inb(nx, ny)) continue;
      const id = World.sgrid[ny * W + nx], s = id >= 0 ? World.structs[id] : null;
      if (s && Estradas.wantsRing(s)) return true;
    }
    return false;
  },
  // a faixa que liga duas linhas (uma ligação aberta por cima dela, ou duas estradas paralelas) é linha do meio:
  // tirá-la cortaria a estrada. Na quina de uma curva (as duas linhas vizinhas se tocam pelo canto de dentro), não.
  joins(k, center) {
    if (this.door(k)) return true; // (a porta do castelo é sempre estrada)
    const W = WORLD_W, x = k % W, l = x > 0 && center(k - 1), r = x < W - 1 && center(k + 1), u = k >= W && center(k - W), d = center(k + W);
    if ((l && r) || (u && d)) return true;
    const cnr = (a, b, c) => a && b && !center(c);
    return cnr(l, u, k - W - 1) || cnr(l, d, k + W - 1) || cnr(r, u, k - W + 1) || cnr(r, d, k + W + 1);
  },
  door(k) { for (const c of World.capitals || []) if (c && c.door && World.inb(c.door.x, c.door.y) && World.idx(c.door.x, c.door.y) === k) return true; return false; },
  // perto do que não tem estrada em volta (acampamento, caverna, porto, cais): sem faixa
  noLane() {
    const out = new Set(), W = WORLD_W;
    for (const s of World.structs) {
      if (!s || s.removed || s.hidden || !/^(camp|bandit_camp|cave|cave_exit|port|dock|pier)$/.test(s.type)) continue;
      for (let j = s.y - 1; j <= s.y + (s.h || 1); j++) for (let i = s.x - 1; i <= s.x + (s.w || 1); i++) if (World.inb(i, j)) out.add(j * W + i);
    }
    return out;
  },
  // as faixas que o traçado quer, a partir da linha do meio (center(k) = é linha) — só as linhas na caixa
  want(center, x0, y0, x1, y1, list) {
    const W = WORLD_W, H = WORLD_H, L = this.L(), cut = G.roadCut || {}, E = Urban.E(), out = new Map(), NO = this.noLane();
    const free = (k, bridge) => {
      if (center(k)) return 1;
      if (cut[k] || E.mine[k] !== undefined || NO.has(k) || !CastleRoads.free(k)) return 0;
      const t = World.tiles[k];
      if (ROAD_GROUND.includes(t) || (L[k] && (t === T.ROAD || t === T.BRIDGE))) return 1;
      return bridge && t === T.WATER ? 1 : 0;
    };
    const BLK = [[0, 0], [-1, 0], [0, -1], [-1, -1]]; // o canto de cima à esquerda do quadrado 2 × 2
    const one = k => {
      const x = k % W, y = (k / W) | 0;
      const bridge = World.tiles[k] === T.BRIDGE;
      for (const [ox, oy] of BLK) {
        const bx = x + ox, by = y + oy; if (bx < 0 || by < 0 || bx + 1 >= W || by + 1 >= H) continue;
        const q = [by * W + bx, by * W + bx + 1, (by + 1) * W + bx, (by + 1) * W + bx + 1];
        if (!q.every(m => free(m, bridge))) continue;
        for (const m of q) if (!center(m) && !out.has(m)) out.set(m, { t: World.tiles[m] === T.WATER || World.tiles[m] === T.BRIDGE ? T.BRIDGE : T.ROAD, from: k });
        break;
      }
    };
    if (list) { for (const k of list) if (center(k) && E.mine[k] === undefined) one(k); }
    else for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) { const k = y * W + x; if (center(k) && E.mine[k] === undefined) one(k); }
    return out;
  },
  // refaz as faixas na caixa (ou no mundo todo); devolve os blocos mudados
  redo(center, box, list) {
    const W = WORLD_W, H = WORLD_H, L = this.L(), ch = [];
    const [x0, y0, x1, y1] = box || [0, 0, W - 1, H - 1];
    const inBox = k => { const x = k % W, y = (k / W) | 0; return x >= x0 && x <= x1 && y >= y0 && y <= y1; };
    // a faixa encostada num imóvel com estrada em volta é a volta dele: vira linha do meio
    const E = Urban.E();
    const prom = [];
    for (const ks in L) { const k = +ks; if (!inBox(k)) continue; if (!this.road(k) || E.mine[k] !== undefined) { delete L[k]; continue; } if (this.ringNext(k)) { delete L[k]; prom.push(k); } }
    if (list && prom.length) { const P = new Set(prom), c0 = center; center = k => c0(k) || P.has(k); list = list.concat(prom); }
    // (as linhas logo fora da caixa também pedem faixa dentro dela)
    const D = this.want(center, x0 - 1, y0 - 1, x1 + 1, y1 + 1, list);
    for (const ks in L) {
      const k = +ks; if (!inBox(k) || D.has(k)) continue;
      delete L[k]; if (this.road(k) && !center(k) && !this.joins(k, center)) Estradas.put(k, Urban.groundOf(k), ch);
    }
    for (const [k, d] of D) {
      if (!inBox(k) || L[k] || center(k)) continue;
      if (this.road(k)) { L[k] = 1; continue; } // (já era estrada: só passa a contar como faixa)
      Estradas.put(k, d.t, ch); L[k] = 1;
      const lv = World.roadLv ? World.roadLv[d.from] || 0 : 0;
      if (lv && d.t === T.ROAD) { World.roadLv[k] = lv; const E = Urban.E(); E.rlv = E.rlv || {}; E.rlv[k] = lv; }
    }
    return ch;
  },
  // redesenha o que mudou
  touch(ch) {
    if (!ch.length) return;
    if (ch.length > 300 || !World.chunks) { World.chunks = new Map(); if (World.mini) World.buildMinimap(); }
    else for (const k of ch) World.setTile(k, World.tiles[k]);
  },
  // o mundo todo (no fim da arrumação das estradas)
  all() {
    if (G.dungeon || !World.tiles || typeof Urban === 'undefined') return 0;
    const ch = [];
    // (a faixa nova encostada num imóvel vira a volta dele e pede a sua faixa: mais uma passada, até assentar)
    for (let pass = 0; pass < 3; pass++) {
      const C = Estradas.mask(); Estradas.R = null; // (a máscara já sai sem as faixas)
      const list = []; for (let k = 0; k < C.length; k++) if (C[k] === 1) list.push(k);
      const c = this.redo(k => C[k] === 1, null, list);
      ch.push(...c); if (!c.length) break;
    }
    this.touch(ch);
    return ch.length;
  },
  // uma área (as ruas de uma vila recém-abertas)
  area(x0, y0, x1, y1) {
    if (G.dungeon || !World.tiles) return 0;
    const L = this.L(), ch = this.redo(k => this.road(k) && !L[k], [x0, y0, x1, y1]);
    this.touch(ch);
    return ch.length;
  },
};
{
  // a arrumação olha só a linha do meio
  const mk0 = Estradas.mask.bind(Estradas);
  Estradas.mask = function () {
    const R = mk0(), E = G.urban; if (!E || !E.lane) return R;
    const mine = E.mine || {}, L = E.lane, cen = k => R[k] === 1 && !L[k];
    for (const ks in L) { const k = +ks; if (!R[k] || mine[k] !== undefined) { delete L[k]; continue; } R[k] = 0; }
    // (a faixa que virou ligação entre duas linhas fica: é estrada de verdade)
    for (const ks in L) { const k = +ks; if (Faixas.joins(k, cen)) { delete L[k]; R[k] = 1; } }
    return R;
  };
  // bloco que vira estrada (ou deixa de ser) pelo traçado: deixa de ser faixa
  const pt0 = Estradas.put.bind(Estradas);
  Estradas.put = function (k, t, ch) { const E = G.urban; if (E && E.lane) delete E.lane[k]; return pt0(k, t, ch); };
  // as pontas recolhidas não levam as faixas junto (elas são refeitas no fim)
  const sp0 = Estradas.spurs.bind(Estradas);
  Estradas.spurs = function (ch, only) {
    const m0 = this.mine;
    this.mine = k => Faixas.isLane(k) || m0.call(this, k);
    try { return sp0(ch, only); } finally { this.mine = m0; }
  };
  // no fim de cada arrumação (depois do porto e de tudo), as faixas
  const td0 = Estradas.tidy.bind(Estradas);
  Estradas.tidy = function (...a) {
    const r = td0(...a);
    try { const n = Faixas.all(); if (r) r.lanes = n; } catch (e) { console.error(e); }
    return r;
  };
  // o caminho de uma estrada nova que passa por uma faixa: a faixa vira linha do meio (é parte do caminho)
  const ly0 = Malha.lay.bind(Malha);
  Malha.lay = function (path, ch) {
    const E = G.urban;
    if (E && E.lane && path) for (const k of path) if (E.lane[k]) { delete E.lane[k]; if (Estradas.R) Estradas.R[k] = 1; }
    return ly0(path, ch);
  };
  // as ruas de uma vila: faixas na hora
  const rd0 = TownPlan.roads.bind(TownPlan);
  TownPlan.roads = function (vi, ...a) {
    const r = rd0(vi, ...a), v = World.villages[vi];
    if (v) { try { Faixas.area(v.x - PLAN_HX - 4, v.y - PLAN_HY - 4, v.x + PLAN_HX + 4, v.y + PLAN_HY + 4); } catch (e) { console.error(e); } }
    return r;
  };
  // as pontas soltas perto da vila: a faixa não é ponta nem conta como vizinha
  if (typeof Ruas !== 'undefined' && Ruas.ends) {
    Ruas.ends = function (vi) {
      const v = World.villages[vi], out = [], R = 12, lane = k => Faixas.isLane(k);
      for (let j = v.y - PLAN_HY - R; j <= v.y + PLAN_HY + R; j++) for (let i = v.x - PLAN_HX - R; i <= v.x + PLAN_HX + R; i++) {
        if (!World.inb(i, j) || (Math.abs(i - v.x) <= PLAN_HX + 1 && Math.abs(j - v.y) <= PLAN_HY + 1)) continue;
        const k = World.idx(i, j); if ((World.tiles[k] !== T.ROAD && World.tiles[k] !== T.BRIDGE) || lane(k)) continue;
        let n = 0; for (const [dx, dy] of DIRS4) { if (!World.inb(i + dx, j + dy)) continue; const m = World.idx(i + dx, j + dy), t = World.tiles[m]; if ((t === T.ROAD || t === T.BRIDGE) && !lane(m)) n++; }
        if (n <= 1) out.push(k);
      }
      return out;
    };
  }
}
