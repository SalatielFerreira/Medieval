// 🏘️ Tudo agrupado: os prédios do castelo colados nele (só 1 bloco de estrada entre eles), os templos das sociedades
// dentro dos quarteirões das vilas do reino, sem estradas soltas levando aos lugares antigos — e tudo continua no
// lugar novo depois de salvar e carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const snap = () => page.evaluate(() => World.structs.filter(s => s && !s.removed && ['cemetery', 'arena', 'prison', 'cathedral', 'bank', 'soc_lodge'].includes(s.type)).map(s => s.type + ':' + s.owner + ':' + (s.soc || '') + '>' + s.x + ',' + s.y).sort().join('|'));
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      ok(TownPlan.S().pack === PACK_V, 'o arranjo não rodou no jogo novo');
      const gap = (a, b) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
      let n = 0, one = 0;
      for (const c of G.civs) {
        if (!c || c.dead) continue;
        const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === c.id); if (!cs) continue;
        const L = World.structs.filter(s => s && !s.removed && !s.hidden && PACK_CASTLE.includes(s.type) && s.owner === c.id && U.dist(s.x, s.y, cs.x, cs.y) < 50);
        // todos ligados ao castelo por vizinhos a 1 bloco (onde passa uma estrada do mapa original, até 3)
        const chain = lim => { const seen = new Set([cs]); let grew = true; while (grew) { grew = false; for (const s of L) if (!seen.has(s) && [...seen].some(a => gap(a, s) <= lim)) { seen.add(s); grew = true; } } return seen; };
        const c1 = chain(1), c3 = chain(3);
        for (const s of L) { n++; if (c1.has(s)) one++; ok(c3.has(s), `${s.type} de ${CIV_DEFS[c.id].short} longe do castelo (a mais de 3 blocos do castelo e dos outros prédios dele)`); }
        for (const s of L) ok(L.concat([cs]).every(o => o === s || gap(o, s) >= 1), `${s.type} de ${CIV_DEFS[c.id].short} encostado em outro prédio, sem a estrada`);
        // a estrada em volta do castelo
        const ring = []; for (let i = cs.x; i < cs.x + cs.w; i++) ring.push(World.tile(i, cs.y - 1));
        ok(ring.filter(t => t === T.ROAD).length >= cs.w - 1, `o castelo de ${CIV_DEFS[c.id].short} não tem estrada em volta`);
      }
      ok(n >= 20, 'poucos prédios de castelo conferidos: ' + n);
      ok(one / n >= 0.85, `só ${one} de ${n} prédios de castelo a 1 bloco`);
      console.log(`prédios de castelo a 1 bloco: ${one} de ${n}`);
      // os templos dentro das vilas
      const lodges = World.structs.filter(s => s && !s.removed && s.type === 'soc_lodge');
      ok(lodges.length >= 20, 'poucos templos: ' + lodges.length);
      for (const s of lodges) ok(World.villages.some(v => v && !v.ruin && TownPlan.inBox(v, s.x, s.y) && TownPlan.inBox(v, s.x + 2, s.y + 2) && v.civ === s.owner), `templo ${s.soc} de ${CIV_DEFS[s.owner].short} fora das vilas do reino`);
      // nenhuma estrada do jogo sem saída fora das vilas
      const E = Urban.E(), W = WORLD_W; let loose = 0;
      for (const k of Object.keys(E.roads).map(Number)) {
        if (E.roads[k] !== T.ROAD || E.mine[k] !== undefined || World.tiles[k] !== T.ROAD) continue;
        const x = k % W, y = (k / W) | 0;
        if (World.villages.some(v => v && Math.abs(x - v.x) <= PLAN_HX + 2 && Math.abs(y - v.y) <= PLAN_HY + 2)) continue;
        let near = false; for (let j = y - 1; j <= y + 1; j++) for (let i = x - 1; i <= x + 1; i++) if (World.inb(i, j) && World.sgrid[World.idx(i, j)] >= 0) near = true;
        if (near) continue;
        let deg = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = World.tile(x + dx, y + dy); if (t === T.ROAD || t === T.BRIDGE) deg++; }
        if (deg <= 1) loose++;
      }
      ok(loose === 0, `${loose} pontas de estrada soltas no campo`);
      return bad;
    });
    fails.push(...r);
    // salvar e carregar: tudo no mesmo lugar, e o arranjo não roda de novo
    const before = await snap();
    await page.evaluate(() => { UI.close(); Game.save(); });
    await page.evaluate(() => Game.load(3));
    const after = await snap();
    if (before !== after) { const a = new Set(before.split('|')), b = after.split('|').filter(x => !a.has(x)); fails.push('depois de carregar, mudou de lugar: ' + b.slice(0, 4).join(' ')); }
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
