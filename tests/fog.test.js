// O mapa vem inteiro descoberto: sem neblina no jogo novo e depois de salvar e carregar; a lista do mapa mostra todos
// os lugares; o mapa do tesouro marca um X e cavar nele dá o tesouro; a Carta do Reino não é mais vendida; a conquista
// Cartógrafo conta os reinos por onde você passou.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; P.god = true;
      ok(!G.fogOn && !Fog.on(), 'o jogo novo começou com neblina');
      const far = World.capitals.filter(Boolean).map(cp => [cp.x, cp.y]).concat([[2, 2], [WORLD_W - 3, WORLD_H - 3]]);
      ok(far.every(([x, y]) => Fog.seen(x, y)), 'algum canto do mapa está escondido');
      ok(MapView.places().length >= World.villages.filter(Boolean).length, 'a lista do mapa esconde lugares');
      // mapa do tesouro
      Inv.add('treasure_map', 1); Expansion.use('treasure_map'); const tr = G.treasures[0]; ok(tr, 'o mapa do tesouro não marcou um X');
      const g0 = P.gold; ok(tr && Fog.dig(tr.x, tr.y) && P.gold > g0 && !G.treasures.length, 'cavar no X não deu o tesouro');
      // a carta do reino saiu das lojas
      ok(!Object.values(SHOPS).some(s => (s.sells || []).includes('region_chart')), 'a Carta do Reino ainda é vendida');
      // Cartógrafo: os reinos por onde passou
      const A = ACHIEVEMENTS.find(a => a.id === 'explorer'); ok(A && /reinos/.test(A.desc), 'a conquista Cartógrafo não fala dos reinos');
      G.visitedCivs = []; ok(!A.t(), 'Cartógrafo sem ter passado pelos reinos');
      const ci = Clima.civAt(Math.floor(P.x / TILE), Math.floor(P.y / TILE)); Fog.tv = 0; Fog.update(0.1);
      if (ci >= 0) ok(G.visitedCivs.includes(ci), 'o reino onde o herói está não foi contado');
      G.visitedCivs = G.civs.filter(c => c && !c.dead).map(c => c.id); ok(A.t(), 'Cartógrafo não veio com todos os reinos');
      // desenho
      Game.drawMinimap(document.createElement('canvas').getContext('2d'), 1000);
      MapView.show && MapView.show(); MapView.hide && MapView.hide();
      Inv.add('treasure_map', 1); Expansion.use('treasure_map');
      return { bad, tr: G.treasures.length, vis: G.visitedCivs.length };
    });
    fails.push(...r.bad);
    await page.evaluate(() => Game.save()); await page.evaluate(() => Game.load(3));
    await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    const a = await page.evaluate(() => [G.fogOn, Fog.on(), G.treasures.length, (G.visitedCivs || []).length]);
    if (a[0] || a[1]) fails.push('a neblina voltou ao carregar');
    if (a[2] !== r.tr || a[3] !== r.vis) fails.push(`o tesouro ou os reinos visitados mudaram ao carregar: ${r.tr}/${r.vis} → ${a[2]}/${a[3]}`);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
