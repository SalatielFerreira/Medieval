// Transportes e vagas no píer: a vaga se compra uma vez e vale em todos os portos; cada transporte (canoa, barco à
// vela, caravela, galeão) ocupa uma; embarca-se pela ponta do píer e só se desce num píer; o barco não passa por cima
// do píer; a canoa não vai ao outro continente; no Zarpar o transporte fica no píer do porto de destino; o jogo salvo
// guarda os transportes e o jogo antigo (navio e barco a remo da mochila) ganha as vagas.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, html = () => UI.panel ? UI.panel.innerHTML : '';
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true; P.gold = 50000;
      const A = Ports.of(0); if (!A) return ['sem porto no reino 0'];
      ok(['canoe', 'sloop', 'caravel', 'galleon'].every(k => SHIPS[k]) && Object.keys(SHIPS)[0] === 'canoe', 'faltam os transportes (canoa, barco à vela, navios)');
      ok(!PORT_SELLS.some(x => x[0] === 'boat'), 'a canoa ainda está no Equipamento (ela é do Estaleiro)');
      // sem vaga não se compra; a vaga é comprada uma vez
      UI.showPort(A.id); ok(html().includes('Vagas no píer'), 'o Estaleiro não mostra as vagas');
      Cais.buy('canoe', A); ok(!Cais.list().length, 'comprou a canoa sem vaga');
      const g0 = P.gold; Cais.buySlot(); ok(Cais.F().slots === 1 && P.gold === g0 - BERTH_PRICE, 'não comprou a vaga');
      Cais.buy('canoe', A); const c = Cais.list()[0];
      ok(c && c.kind === 'canoe' && c.at === A.okey, 'a canoa não ficou amarrada no píer do porto');
      Cais.buy('sloop', A); ok(Cais.list().length === 1, 'comprou dois transportes com uma vaga só');
      // o barco não passa por cima do píer
      { const [i, j] = Ports.at(A.x, A.y, A.dir, 1, 1); ok(World.blocked(i, j, true) && World.blocked(i, j, 'ship') && !World.blocked(i, j, false), 'o barco passa por cima do píer (ou a pé não se anda nele)'); }
      // no píer (na ponta): embarcar na canoa
      UI.close(); Places.exit && G.place && Places.exit(true);
      const tp = Ports.tip(A); P.x = tp.x * TILE; P.y = (tp.y + 0.2) * TILE; P.sailing = false;
      ok(Cais.onPier() && Cais.onPier().s === A, 'na ponta do píer o herói não está no píer');
      ok(!Game.nearestInteract() || Game.nearestInteract().type !== 'port', 'no píer o Interagir abre a casa do porto em vez do barco');
      let b = Game.boatAction(); ok(b && /Embarcar/.test(b.label), 'no píer não aparece o Embarcar: ' + (b && b.label));
      if (b) b.run();
      ok(P.sailing === true && c.at === null && G.ship === c, 'não embarcou na canoa');
      ok(!World.isWater(World.tile(Math.floor(P.x / TILE), Math.floor(P.y / TILE))) === false, 'a canoa saiu fora da água');
      // longe de píer: não se desce
      { const land = Game.findNearTile((x, y) => !World.isWater(World.tile(x, y)) && !World.blocked(x, y, false));
        const far = Cais.nearPier(P.x / TILE, P.y / TILE, 2.2);
        if (!far) { b = Game.boatAction(); ok(!b || !/Atracar/.test(b.label), 'atracou longe do píer'); }
        void land; }
      // perto do píer: atraca, e a canoa fica ali
      b = Game.boatAction(); ok(b && /Atracar/.test(b.label), 'perto do píer não aparece o Atracar: ' + (b && b.label));
      if (b) b.run();
      ok(!P.sailing && c.at === A.okey && !G.ship, 'a canoa não ficou no píer ao descer');
      // num lugar de água sem píer: só desce num píer
      { let w = null; for (let rr = 6; rr < 120 && !w; rr++) for (let k = 0; k < 64 && !w; k++) { const a = k / 64 * Math.PI * 2, x = Math.round(A.x + Math.cos(a) * rr), y = Math.round(A.y + Math.sin(a) * rr);
          if (World.inb(x, y) && World.tile(x, y) === T.WATER && !Cais.nearPier(x + 0.5, y + 0.5, 6) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !World.isWater(World.tile(x + dx, y + dy)) && !World.blocked(x + dx, y + dy, false))) w = { x, y }; }
        if (w) { P.sailing = true; G.ship = c; c.at = null; P.x = (w.x + 0.5) * TILE; P.y = (w.y + 0.8) * TILE; b = Game.boatAction(); ok(b && /só num píer/.test(b.label), 'longe do píer dá para descer do barco: ' + (b && b.label)); if (b) b.run(); ok(P.sailing === true, 'desceu do barco fora do píer');
          P.sailing = false; c.at = A.okey; G.ship = null; P.x = tp.x * TILE; P.y = (tp.y + 0.2) * TILE; } }
      // Zarpar: a canoa não vai ao outro continente, mas vai a um porto do mesmo
      const ds = Sea.dests(A), farI = ds.findIndex(d => d.far), nearI = ds.findIndex(d => !d.far);
      UI.showPort(A.id); UI.sel.ptMode = 'own';
      if (farI >= 0) { Sea.sail(A.id, farI); ok(!G.voyage && c.at === A.okey, 'a canoa zarpou para o outro continente'); }
      // a segunda vaga e o barco à vela; as duas aparecem no Estaleiro
      Cais.buySlot(); UI.showPort(A.id); Cais.buy('sloop', A); const sl = Cais.list().find(t => t.kind === 'sloop');
      ok(sl && sl.at === A.okey && Cais.here(A).length === 2, 'o barco à vela não ficou no píer');
      UI.showPort(A.id); ok(html().includes('Barco à Vela') && html().includes('Canoa a Remo'), 'o Estaleiro não lista os seus transportes');
      // dois transportes no píer: escolher
      UI.close(); P.x = tp.x * TILE; P.y = (tp.y + 0.2) * TILE; b = Game.boatAction(); ok(b && /escolher/.test(b.label), 'com dois transportes no píer não dá para escolher');
      if (b) { b.run(); ok(UI.cur && UI.cur.fn === 'caisBoard', 'a escolha do transporte não abriu'); UI.close(); }
      // zarpar na canoa até um porto do mesmo continente: ela fica no píer de lá
      let B = null;
      if (nearI >= 0) {
        B = ds[nearI].s; UI.showPort(A.id); UI.sel.ptShip = c.id; UI.sel.ptMode = 'own'; Cais.pick(A);
        const rnd = Math.random; Math.random = () => 0.9;
        try { Sea.sail(A.id, nearI); } finally { Math.random = rnd; }
        ok(!G.voyage && c.at === B.okey && sl.at === A.okey, `a canoa não ficou no píer do porto de destino (${c.at})`);
        ok(G.place && G.place.src === B, 'o herói não chegou dentro do porto de destino');
        // de dentro do porto, o barco do cais leva ao píer e embarca na canoa
        Places.sailOut(B); ok(P.sailing === true && G.ship === c && c.at === null, 'sair pelo cais não embarcou na canoa');
        b = Game.boatAction(); if (b && /Atracar/.test(b.label)) b.run(); ok(c.at === B.okey, 'não atracou de volta no píer de chegada');
      }
      // vender devolve dinheiro, mas a vaga fica
      UI.close(); const nSlots = Cais.F().slots; Cais.sell(sl.id, A); ok(!Cais.list().includes(sl) && Cais.F().slots === nSlots, 'vender o barco tirou a vaga (ou não vendeu)');
      // os barcos amarrados aparecem no mapa (sem erro)
      { const L = []; Game.sprites(L, A.x * TILE - 400, A.y * TILE - 300, 800, 600); ok(L.some(d => d.k === 6), 'os barcos amarrados não entram no desenho'); const cv = document.createElement('canvas').getContext('2d'); L.forEach(d => d.k === 6 && d.draw(cv, A.x * TILE - 400, A.y * TILE - 300)); }
      return bad;
    });
    fails.push(...r);
    // o jogo salvo guarda as vagas e onde cada transporte ficou
    const want = await page.evaluate(() => ({ slots: Cais.F().slots, at: Cais.list().map(t => t.kind + '@' + t.at).join() }));
    await page.evaluate(() => Game.save()); await page.evaluate(() => Game.load(G.slot || 1));
    await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    const got = await page.evaluate(() => ({ slots: Cais.F().slots, at: Cais.list().map(t => t.kind + '@' + t.at).join() }));
    if (got.slots !== want.slots || got.at !== want.at) fails.push(`as vagas e os transportes não voltaram ao carregar: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`);
    // jogo antigo: o navio e o barco a remo da mochila ganham vagas, amarrados no píer mais perto
    const old = await page.evaluate(async () => {
      const s = Game.snapshot(); delete s.fleet; s.ship = { kind: 'caravel', name: 'Velha', hull: 50, hold: {} }; s.player.inv = Object.assign({}, s.player.inv, { boat: 1 }); const S = JSON.parse(JSON.stringify(s));
      await Game.load(G.slot || 1, null, S);
      const L = Cais.list();
      return { slots: Cais.F().slots, kinds: L.map(t => t.kind).sort().join(), atOk: L.every(t => Cais.port(t)), boat: Inv.count('boat') };
    });
    if (old.slots !== 2 || old.kinds !== 'canoe,caravel' || !old.atOk || old.boat !== 0) fails.push('o jogo antigo não virou vagas e transportes no píer: ' + JSON.stringify(old));
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
