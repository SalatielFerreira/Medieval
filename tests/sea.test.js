// Navegação: comprar navio no porto, carregar o porão e vender em outro porto, viajar (com tempestades e piratas),
// piratas em alto-mar, salvar o navio (ele volta amarrado num píer); música por lugar; placar da dinastia e conquistas novas.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, html = () => UI.panel ? UI.panel.innerHTML : '';
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true; P.gold = 20000;
      // dois portos (no mundo de teste pode não haver costa: põe na água mais perto de dois castelos)
      let ports = Ports.list();
      if (ports.length < 2) for (const ci of [0, 3]) { const cp = World.capitals[ci]; World.addStruct('port', cp.x + 6, cp.y + 6, 4, 3, ci); }
      ports = Ports.list(); const A = ports[0], B = ports[1];
      UI.showPort(A.id); ok(html().includes('Estaleiro'), 'o porto não tem estaleiro');
      Sea.buy('caravel'); ok(!G.ship, 'comprou o navio sem vaga no píer'); Cais.buySlot(); Sea.buy('caravel'); ok(G.ship && G.ship.kind === 'caravel', 'não comprou a caravela'); ok(Sea.speed() > 1, 'o navio não é mais rápido');
      UI.showPort(A.id); ok(html().includes('data-k="porao"') && html().includes('data-k="zarpar"'), 'o porto não mostra comércio (porão) e viagens (zarpar)');
      const k = Sea.goods()[0], g0 = P.gold; Sea.load(A.id, k, 10); ok(G.ship.hold[k] === 10 && P.gold < g0, 'não carregou o porão');
      const g1 = P.gold; Sea.unload(B.id, k, 1e9); ok(!G.ship.hold[k] && P.gold > g1, 'não vendeu a carga');
      // Zarpar: só os reinos que têm porto (um por reino, sem o reino de onde se sai) e nenhuma ilha
      { const ds = Sea.dests(A), civs = ds.map(d => d.ci);
        ok(ds.length && ds.every(d => d.kind === 'port' && typeof d.s.owner === 'number' && d.s.owner >= 0 && d.name.startsWith(CIV_DEFS[d.s.owner].name)), 'Zarpar mostra destino que não é reino com porto');
        ok(new Set(civs).size === civs.length && !civs.includes(A.owner), 'Zarpar repete reino ou mostra o próprio reino');
        ok(ds.length === new Set(Ports.list().filter(s => typeof s.owner === 'number' && s.owner >= 0 && s.owner !== A.owner).map(s => s.owner)).size, 'Zarpar não mostra todos os reinos com porto'); }
      // viagem sem acidentes: a tela de carregamento cobre a travessia e o herói aparece dentro do porto de destino
      const rnd = Math.random; Math.random = () => 0.9;
      try { const di = Sea.dests(A).findIndex(d => d.kind === 'port' && d.s === B); Sea.sail(A.id, di); } finally { Math.random = rnd; }
      ok(!document.getElementById('loading').classList.contains('hidden'), 'a viagem não mostrou a tela de carregamento');
      ok(!G.voyage && G.place && G.place.kind === 'room' && G.place.src === B, 'o herói não chegou dentro do porto de destino');
      ok((G.stats.voyages || 0) >= 1, 'a viagem não contou');
      return bad;
    });
    fails.push(...r);
    // o diário de bordo abre quando a tela some
    await page.waitForFunction(() => document.getElementById('loading').classList.contains('hidden') && UI.cur && UI.cur.fn === 'seaLog', { timeout: 15000 }).catch(() => fails.push('o diário de bordo não abriu depois da tela de carregamento'));
    const r2 = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, html = () => UI.panel ? UI.panel.innerHTML : '';
      const rnd = Math.random, ports = Ports.list(), B = G.place && G.place.src || ports[1], k = Sea.goods()[0];
      // zarpar de dentro do porto (sai dele e entra no de destino); piratas no caminho: aparecem quando a tela some; lutar e vencer
      G.ship.hull = 120; Math.random = () => 0.2;
      try { Sea.sail(B.id, Sea.dests(B).findIndex(d => d.kind === 'port')); } finally { Math.random = rnd; }
      ok(G.voyage && G.voyage.pirates, 'os piratas não apareceram');
      const t0 = performance.now(); while (!(UI.cur && UI.cur.fn === 'seaPirates') && performance.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100));
      ok(UI.cur && UI.cur.fn === 'seaPirates', 'a janela dos piratas não abriu depois da tela de carregamento');
      Math.random = () => 0.01; try { Sea.pirates('pfight'); } finally { Math.random = rnd; }
      ok((G.stats.kill_pirate || 0) > 0, 'a vitória contra os piratas não contou');
      ok(!G.voyage && G.place && G.place.type === 'port', 'depois dos piratas o herói não chegou dentro do porto');
      const t1 = performance.now(); while (!document.getElementById('loading').classList.contains('hidden') && performance.now() - t1 < 15000) await new Promise(r => setTimeout(r, 100));
      Places.exit(true);
      // naufrágio
      G.ship.hull = 1; G.ship.hold = { [k]: 5 }; Sea.wreck([]); ok(!G.ship, 'o navio sem casco não afundou');
      // piratas em alto-mar
      Cais.buy('galleon', B); G.ship = Cais.list().find(t => t.kind === 'galleon'); ok(G.ship, 'não comprou o galeão na vaga do navio afundado'); const n0 = G.ents.filter(e => e.kind === 'pirate').length; Sea.spawnPirates(); const pir = G.ents.filter(e => e.kind === 'pirate');
      if (pir.length > n0) { ok(pir[0].sailing, 'pirata sem barco'); const cv = document.createElement('canvas').getContext('2d'); pir[0].draw(cv, 0, 0); }
      // música por lugar
      // uma música só, alegre e leve, em todo lugar (sem tambor e sem bordão)
      ok(Object.keys(Sound.TUNES).join() === 'alegre', 'ainda há outras músicas: ' + Object.keys(Sound.TUNES).join());
      { const T0 = Sound.TUNES.alegre; ok(T0.drum.every(d => !d) && T0.jingle.every(d => !d) && T0.nodrone && T0.mel.reduce((a, m) => a + m[1], 0) % T0.bar === 0, 'a música alegre tem marcação ou compasso quebrado'); }
      for (const m of ['battle', 'cave', 'night', 'menu']) { Sound.music(m); ok(Sound.wantMode === 'alegre', `em ${m} toca outra música: ` + Sound.wantMode); }
      // placar da dinastia
      UI.showLegacy(); ok(html().includes('Placar') || html().includes('Pontos'), 'janela do placar');
      const n = Legacy.now(); ok(n.gold === Math.round(P.gold), 'placar da geração de agora');
      ok(ACHIEVEMENTS.filter(a => ['deep', 'legend', 'ship', 'pirates10', 'explorer', 'charges'].includes(a.id)).length === 6, 'conquistas novas faltando');
      Progress.check();
      return bad;
    });
    fails.push(...r2);
    await page.evaluate(() => Game.save()); await page.evaluate(() => Game.load(3));
    await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    const s = await page.evaluate(() => { const t = Cais.list().find(x => x.kind === 'galleon'); return t ? (Cais.port(t) ? 'ok' : 'sem porto') : 'sumiu'; });
    if (s !== 'ok') fails.push('o navio não voltou ao píer ao carregar: ' + s);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
