// Estradas limpas e reinos afastados (terreno 16): todo imóvel com estrada em volta; primeiro a construção, depois a estrada (casa futura sem lote, a volta de quem sai some); as estradas retas (sem escada); os santuários perto dos reinos, na estrada; a principal em volta de cada continente (vizinho a vizinho, caminho mínimo); acampamentos sem estrada; cada continente com uma rede de estradas só, que chega a todos os
// castelos dele; nenhuma ponta de estrada que não leva a nada; os castelos de um continente bem longe uns dos outros;
// a arrumação não muda nada na segunda vez, é rápida, e o jogo carregado continua com a rede limpa.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const net = tag => page.evaluate(tag => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(tag + ': ' + m); };
      const W = WORLD_W, N = W * WORLD_H, pier = World.pierMap && World._pierFor === World.tiles ? World.pierMap : null, isR = k => (World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE) && !(pier && pier[k]); // (o píer dos portos não é estrada)
      // os pedaços de estrada
      const comp = new Int32Array(N).fill(-1), size = []; let nc = 0;
      for (let k = 0; k < N; k++) if (isR(k) && comp[k] < 0) { const q = [k]; comp[k] = nc; for (let h = 0; h < q.length; h++) { const c = q[h], x = c % W; for (const m of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (m >= 0 && m < N && comp[m] < 0 && isR(m)) { comp[m] = nc; q.push(m); } } size.push(q.length); nc++; }
      const capC = World.capitals.map(cp => { for (const [dx, dy] of [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]]) { const k = World.idx(cp.door.x + dx, cp.door.y + dy); if (comp[k] >= 0) return comp[k]; } return -1; });
      ok(capC.every(c => c >= 0), 'há castelo sem estrada na porta');
      for (const is of World.isles) {
        const cs = new Set(capC.filter((c, i) => CIV_DEFS[i].isle === is.id));
        ok(cs.size === 1, `${ISLES[is.id - 1].name}: os castelos não estão na mesma rede de estradas (${cs.size} redes)`);
      }
      ok(nc <= World.isles.length + 2, `pedaços de estrada soltos: ${nc} redes (${size.sort((a, b) => b - a).slice(0, 8).join(' ')})`);
      // os acampamentos de bandidos ficam sem estrada (nenhum bloco de estrada na volta deles)
      { const bad2 = World.structs.filter(s => s && !s.removed && s.type === 'camp').filter(s => { for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) if (World.inb(i, j) && isR(World.idx(i, j))) return true; return false; });
        ok(!bad2.length, `acampamento de bandidos com estrada: ${bad2.map(s => s.x + ',' + s.y).join(' ')}`); }
      // a estrada principal dá a volta em cada continente: cada reino ligado aos vizinhos em volta (3 ou mais reinos:
      // um círculo; 2: uma estrada), e pela estrada a distância é quase a mínima (em L ou Z)
      { const P = Malha.pairs(), C = World.capitals;
        for (const is of World.isles) { const n = C.filter((c, i) => c && CIV_DEFS[i] && World.isleAt(c.x, c.y) === is.id).length, m = P.filter(p => World.isleAt(C[p[0]].x, C[p[0]].y) === is.id).length;
          ok(m === (n >= 3 ? n : n === 2 ? 1 : 0), `${ISLES[is.id - 1].name}: ${m} estradas principais para ${n} reinos`); }
        const dist = (a, b) => { const s0 = World.idx(a.x, a.y), e = World.idx(b.x, b.y), D = new Map([[s0, 0]]), q = [s0]; for (let h = 0; h < q.length; h++) { const k = q[h]; if (k === e) return D.get(k); for (const m of [k - 1, k + 1, k - W, k + W]) if (!D.has(m) && isR(m)) { D.set(m, D.get(k) + 1); q.push(m); } } return Infinity; };
        for (const [a, b] of P) { const A = C[a].door, B = C[b].door, mh = Math.abs(A.x - B.x) + Math.abs(A.y - B.y), d = dist(A, B);
          ok(d <= mh * 1.25 + 6, `${CIV_DEFS[a].short}–${CIV_DEFS[b].short}: a estrada tem ${d} blocos (o mínimo é ${mh})`); } }
      // estradas retas: longe das construções, quase nenhum bloco é uma quina (a estrada em escada tem uma quina a cada bloco)
      // (na linha do meio: a segunda faixa, ao lado, não conta)
      { const st0 = k => { const id = World.sgrid[k]; return id >= 0 && World.structs[id] && !World.structs[id].removed; }; let free = 0, corner = 0;
        const isC = k => isR(k) && !Faixas.isLane(k);
        for (let k = W; k < N - W; k++) { if (!isC(k)) continue; const nb = [k - 1, k + 1, k - W, k + W]; if (nb.some(st0) || [k - W - 1, k - W + 1, k + W - 1, k + W + 1].some(st0)) continue; const r = nb.map(isC); if (r.filter(Boolean).length !== 2) continue; free++; if (!((r[0] && r[1]) || (r[2] && r[3]))) corner++; }
        ok(free > 300 && corner / free < 0.06, `estradas tortas (em escada): ${corner} quinas em ${free} blocos`); }
      // pontas que não levam a nada
      const st = k => { const id = World.sgrid[k]; return id >= 0 && World.structs[id] && !World.structs[id].removed; };
      // (a estrada do porto pode chegar pela quina dele)
      const nearPort = k => { const x = k % W, y = (k / W) | 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const id = World.sgrid[World.idx(x + i, y + j)], s = id >= 0 && World.structs[id]; if (s && !s.removed && (s.type === 'port' || s.type === 'dock')) return true; } return false; };
      let dead = [];
      for (let k = W; k < N - W; k++) if (World.tiles[k] === T.ROAD) { const nb = [k - 1, k + 1, k - W, k + W]; if (nb.filter(isR).length <= 1 && !nb.some(st) && !nearPort(k)) dead.push((k % W) + ',' + ((k / W) | 0)); }
      ok(!dead.length, `pontas de estrada soltas: ${dead.length} (${dead.slice(0, 6).join(' ')})`);
      // todo imóvel (templos, santuários, prédios das vilas e dos castelos) com estrada em volta
      const ringOf = s => { let n = 0, t = 0; for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) { if (j !== s.y - 1 && j !== s.y + s.h && i !== s.x - 1 && i !== s.x + s.w) continue; if (!World.inb(i, j)) continue; t++; if (isR(World.idx(i, j))) n++; } return n / Math.max(1, t); };
      const noRing = World.structs.filter(s => Estradas.wantsRing(s) && ringOf(s) < 0.5);
      ok(!noRing.length, `imóveis sem estrada em volta: ${noRing.length} (${noRing.slice(0, 5).map(s => s.type + '@' + s.x + ',' + s.y).join(' ')})`);
      ok(World.structs.some(s => s && s.type === 'soc_lodge') && World.structs.filter(s => s && !s.removed && s.type === 'soc_lodge').every(s => ringOf(s) >= 0.6), 'templo das sociedades sem estrada em volta');
      return bad;
    }, tag);
    fails.push(...await net('jogo novo'));
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      ok(G.terrain >= 16, 'o jogo novo não usa o terreno 16: ' + G.terrain);
      const W = WORLD_W, N = W * WORLD_H, isR = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE;
      const st = k => { const id = World.sgrid[k]; return id >= 0 && World.structs[id] && !World.structs[id].removed; };
      // os castelos de cada continente bem afastados
      for (const is of World.isles) {
        const cs = World.capitals.filter((c, i) => CIV_DEFS[i].isle === is.id); let mn = 1e9;
        for (const a of cs) for (const b of cs) if (a !== b) mn = Math.min(mn, U.dist(a.x, a.y, b.x, b.y));
        if (cs.length > 1) ok(mn >= 100, `${ISLES[is.id - 1].name}: castelos perto demais (${Math.round(mn)} blocos)`);
      }
      // os santuários: três, perto de um reino (até 60 blocos de um castelo), em continentes diferentes, colados na estrada
      { const S = World.shrines || [];
        ok(S.length === 3, 'os santuários não são três: ' + S.length);
        for (const s of S) { let bd = 1e9; for (const cp of World.capitals) bd = Math.min(bd, U.dist(s.x, s.y, cp.x, cp.y)); ok(bd <= 60, `${s.sname} longe dos reinos (${Math.round(bd)} blocos)`); }
        ok(new Set(S.map(s => World.isleAt(s.x, s.y))).size === Math.min(3, World.isles.length), 'os santuários não estão um em cada continente'); }
      // a segunda arrumação não muda nada e é rápida
      Estradas.tidy(true); const t = Estradas.tidy(true);
      ok(t && t.changed === 0, 'a arrumação mudou estradas na segunda vez: ' + JSON.stringify(t));
      ok(t && t.ms < 30, 'a arrumação das estradas está lenta: ' + (t && t.ms) + ' ms');
      ok(Month.hooks.has('Estradas.tidy'), 'a arrumação das estradas não roda no mês');
      // um resto de estrada no meio do nada some; um vão de um bloco numa estrada é tapado
      const free = (x, y) => World.inb(x, y) && !isR(World.idx(x, y)) && !st(World.idx(x, y)) && ROAD_GROUND.includes(World.tiles[World.idx(x, y)]);
      let spot = null;
      for (let k = 0; k < 4000 && !spot; k++) { const x = 40 + Math.floor(Math.random() * (W - 80)), y = 40 + Math.floor(Math.random() * (WORLD_H - 80)); let okk = true; for (let j = -3; j <= 3 && okk; j++) for (let i = -6; i <= 6; i++) if (!free(x + i, y + j)) { okk = false; break; } if (okk) spot = { x, y }; }
      if (spot) {
        for (let i = -3; i <= 3; i++) World.tiles[World.idx(spot.x + i, spot.y)] = T.ROAD;
        Estradas.tidy(true); ok([-3, 0, 3].every(i => World.tiles[World.idx(spot.x + i, spot.y)] !== T.ROAD), 'o resto de estrada no meio do nada não sumiu');
      }
      // um pedaço comprido (mais de 40 blocos) longe de tudo também some: só fica estrada em volta de uma construção
      { let sp = null;
        for (let k = 0; k < 6000 && !sp; k++) { const x = 40 + Math.floor(Math.random() * (W - 120)), y = 40 + Math.floor(Math.random() * (WORLD_H - 80)); let okk = true; for (let j = -3; j <= 3 && okk; j++) for (let i = -3; i <= 52; i++) if (!free(x + i, y + j)) { okk = false; break; } if (okk) sp = { x, y }; }
        if (sp) { for (let i = 0; i < 50; i++) World.tiles[World.idx(sp.x + i, sp.y)] = T.ROAD; Estradas.tidy(true); ok([0, 25, 49].every(i => World.tiles[World.idx(sp.x + i, sp.y)] !== T.ROAD), 'o pedaço comprido de estrada solta não sumiu'); } }
      // vão: tira um bloco do meio de uma estrada reta
      let gap = null;
      for (let k = W * 2; k < N - W * 2 && !gap; k++) if (World.tiles[k] === T.ROAD && World.tiles[k - 1] === T.ROAD && World.tiles[k + 1] === T.ROAD && World.tiles[k - 2] === T.ROAD && World.tiles[k + 2] === T.ROAD && [-2, -1, 0, 1, 2].every(i => [-2, -1, 1, 2].every(j => !isR(k + i + j * W) && !st(k + i + j * W)))) gap = k;
      if (gap) { World.tiles[gap] = T.GRASS; Estradas.tidy(true); ok(World.tiles[gap] === T.ROAD, 'o vão de um bloco na estrada não foi tapado'); }
      return bad;
    });
    fails.push(...r);
    // primeiro a construção, depois a estrada: a casa que ainda vai surgir não ocupa lote; quando surge, ganha um lote
    // livre e a estrada em volta, sem mexer nas outras; e o imóvel que sai leva junto a estrada em volta dele
    fails.push(...await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push('lotes: ' + m); }, W = WORLD_W;
      const live = k => { const id = World.sgrid[k], s = id >= 0 && World.structs[id]; return !!s && !s.removed && !s.hidden; };
      const rd = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE;
      const ring = s => { const o = []; for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) if ((j === s.y - 1 || j === s.y + s.h || i === s.x - 1 || i === s.x + s.w) && World.inb(i, j)) o.push(World.idx(i, j)); return o; };
      const hid = World.structs.filter(s => s && !s.removed && s.hidden && s.type === 'vhouse');
      ok(hid.length > 0, 'nenhuma casa escondida para conferir');
      const grid = hid.filter(s => { for (let j = s.y; j < s.y + s.h; j++) for (let i = s.x; i < s.x + s.w; i++) if (World.inb(i, j) && World.sgrid[World.idx(i, j)] === s.id) return true; return false; });
      ok(!grid.length, `casas que ainda vão surgir ocupando lote: ${grid.length} de ${hid.length}`);
      // uma casa surge
      const h = hid.find(s => s.village !== undefined && World.villages[s.village] && !World.villages[s.village].ruin);
      if (h) {
        const v = World.villages[h.village], others = World.structs.filter(s => s && s !== h && !s.removed && !s.hidden && s.village === h.village).map(s => [s, s.x, s.y]);
        h.growth = 0; Towns.show(v);
        if (!h.removed) {
          let own = 0; for (let j = h.y; j < h.y + h.h; j++) for (let i = h.x; i < h.x + h.w; i++) if (World.sgrid[World.idx(i, j)] === h.id) own++;
          ok(!h.hidden && own === h.w * h.h, 'a casa que surgiu não ocupou o lote');
          const rg = ring(h); ok(rg.filter(rd).length >= rg.length - 2, `a casa que surgiu ficou sem estrada em volta (${rg.filter(rd).length} de ${rg.length})`);
          ok(others.every(([s, x, y]) => s.x === x && s.y === y), 'outras casas mudaram de lugar quando uma surgiu');
        }
      }
      // um imóvel sai: a volta dele some (fica só o trecho que é a passagem entre duas estradas)
      const s = World.structs.find(q => q && !q.removed && !q.hidden && q.type === 'vhouse' && q.village !== undefined && ring(q).every(rd));
      ok(!!s, 'nenhuma casa com estrada em volta para conferir');
      if (s) {
        const rg = ring(s); s.removed = true; for (let j = s.y; j < s.y + s.h; j++) for (let i = s.x; i < s.x + s.w; i++) World.sgrid[World.idx(i, j)] = -1;
        Estradas.tidy(true);
        const near = k => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (live(k + dy * W + dx)) return true; return false; };
        const left = rg.filter(k => World.tiles[k] === T.ROAD && !near(k) && !Estradas.mine(k) && !Faixas.isLane(k)); // (a segunda faixa da volta da vizinha fica)
        // o que ficou tem de ser passagem: sem ele, as estradas dos lados se desligam
        const pass = k => { const ns = [k - 1, k + 1, k - W, k + W].filter(rd); if (ns.length < 2) return false; const seen = new Set([k, ns[0]]), q = [ns[0]]; for (let i = 0; i < q.length && q.length < 4000; i++) for (const m of [q[i] - 1, q[i] + 1, q[i] - W, q[i] + W]) if (!seen.has(m) && rd(m)) { seen.add(m); q.push(m); } return !ns.every(n => seen.has(n)); };
        ok(left.every(pass), `a estrada em volta do imóvel que saiu ficou: ${left.filter(k => !pass(k)).length} blocos`);
      }
      return bad;
    }));
    // o jogo salvo de antes (sem a malha nova): a malha é refeita uma vez e continua ligada e limpa
    { const m = await page.evaluate(() => { Urban.E().malha = 0; G.npcRoads = [1, 2, 3]; Estradas.tidy(true); return Urban.E().malha === MALHA_V && !G.npcRoads.length; });
      if (!m) fails.push('a malha não foi refeita no jogo salvo de antes');
      fails.push(...await net('malha refeita')); }
    // salvar e carregar: a rede continua limpa e ligada, e a arrumação não acha mais nada para fazer
    await page.evaluate(() => Game.save()); await page.evaluate(() => Game.load(3));
    await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    fails.push(...await net('depois de carregar'));
    const again = await page.evaluate(() => Estradas.tidy(true));
    if (!again || again.changed) fails.push('depois de carregar, a arrumação ainda mudou estradas: ' + JSON.stringify(again));
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
