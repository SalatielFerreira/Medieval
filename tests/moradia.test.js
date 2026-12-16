// A casa inicial fica fora dos reinos (terreno 17): o território de cada reino vem inteiro, sem o buraco em volta do
// começo, e a casa de cada continente fica na terra selvagem, longe das vilas e dos castelos.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      ok(G.terrain >= 17 && World.terrainV >= 17, 'o jogo novo não usa o terreno 17: ' + G.terrain);
      // o território: cada bloco de terra é do castelo mais perto do mesmo continente (até 84 blocos), sem buraco nenhum
      const NC = CIV_DEFS.length; let miss = 0, ex = '';
      for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
        const i = World.idx(x, y); if (World.tiles[i] === T.DEEP) continue;
        if (World.islands.some(is => is.ratio && U.dist(x, y, is.x, is.y) < is.r + 6)) continue;
        let bc = -1, bd = 84;
        for (let c = 0; c < NC; c++) { if (CIV_DEFS[c].isle !== World.isleOf[i]) continue; const d = U.dist(x, y, World.capitals[c].x, World.capitals[c].y); if (d < bd) { bd = d; bc = c; } }
        if (World.terr[i] !== bc) { miss++; if (!ex) ex = `${x},${y}: ${World.terr[i]} em vez de ${bc}`; }
      }
      ok(miss === 0, `o território dos reinos tem buraco: ${miss} blocos (${ex})`);
      // a casa de cada continente: na terra selvagem, no próprio continente, longe das vilas e castelos
      World.starts.forEach((s, k) => {
        let inK = 0; for (let y = s.y - 3; y < s.y + 6; y++) for (let x = s.x - 3; x < s.x + 5; x++) if (World.terr[World.idx(x, y)] >= 0) inK++;
        ok(!inK, `a casa do continente ${k + 1} fica dentro de um reino (${inK} blocos)`);
        ok(World.isleOf[World.idx(s.x, s.y)] === k + 1, `a casa do continente ${k + 1} ficou em outro continente`);
        ok(!World.villages.some(v => U.dist(s.x, s.y, v.x, v.y) < 14) && !World.capitals.some(c => U.dist(s.x, s.y, c.x, c.y) < 16), `a casa do continente ${k + 1} fica colada numa vila ou castelo`);
      });
      const cab = World.startCabin; ok(cab && cab.x === World.start.x && cab.y === World.start.y && !cab.removed, 'a cabana não está no lugar da casa');
      const px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE);
      ok(World.terr[World.idx(px, py)] < 0 && U.dist(px, py, World.start.x, World.start.y) < 8, `o herói não nasce na casa, fora dos reinos: ${px},${py}`);
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
