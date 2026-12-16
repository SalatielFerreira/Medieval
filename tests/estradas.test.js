// Estradas limpas e reinos afastados (terreno 16): todo imóvel com estrada em volta; cada continente com uma rede de estradas só, que chega a todos os
// castelos dele; nenhuma ponta de estrada que não leva a nada; os castelos de um continente bem longe uns dos outros;
// a arrumação não muda nada na segunda vez, é rápida, e o jogo carregado continua com a rede limpa.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const net = tag => page.evaluate(tag => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(tag + ': ' + m); };
      const W = WORLD_W, N = W * WORLD_H, isR = k => World.tiles[k] === T.ROAD || World.tiles[k] === T.BRIDGE;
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
      // vão: tira um bloco do meio de uma estrada reta
      let gap = null;
      for (let k = W * 2; k < N - W * 2 && !gap; k++) if (World.tiles[k] === T.ROAD && World.tiles[k - 1] === T.ROAD && World.tiles[k + 1] === T.ROAD && World.tiles[k - 2] === T.ROAD && World.tiles[k + 2] === T.ROAD && [-2, -1, 0, 1, 2].every(i => [-2, -1, 1, 2].every(j => !isR(k + i + j * W) && !st(k + i + j * W)))) gap = k;
      if (gap) { World.tiles[gap] = T.GRASS; Estradas.tidy(true); ok(World.tiles[gap] === T.ROAD, 'o vão de um bloco na estrada não foi tapado'); }
      return bad;
    });
    fails.push(...r);
    // salvar e carregar: a rede continua limpa e ligada, e a arrumação não acha mais nada para fazer
    await page.evaluate(() => Game.save()); await page.evaluate(() => Game.load(3));
    await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    fails.push(...await net('depois de carregar'));
    const again = await page.evaluate(() => Estradas.tidy(true));
    if (!again || again.changed) fails.push('depois de carregar, a arrumação ainda mudou estradas: ' + JSON.stringify(again));
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
