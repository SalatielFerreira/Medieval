// Patentes: Barão a Rei recebem uma parte do imposto do reino; casar com a princesa é Príncipe, com a rainha é Rei
// consorte; governar uma vila de um reino pede Marquês (pedir ao rei, candidatar-se; à força, a vila rompe e fica livre);
// o trono sem filhos vai para a patente mais alta (Duque ou mais), que pode ser você; o candidato da sociedade ao trono
// também precisa ser Duque.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const rnd = Math.random, fix = v => { Math.random = () => v; };
      const civs = G.civs.filter(c => c && !c.dead && c.ruler !== 'player' && !c.atWar && World.villages.some(v => v && !v.free && v.civ === c.id));
      const B = civs[0].id, c = G.civs[B];
      const vOf = ci => World.villages.findIndex((v, vi) => v && !v.free && !v.ruin && v.civ === ci && v.lord !== 'player' && !(Capital.isCap && Capital.isCap(vi)));
      // 1. a parte dos impostos: Barão 2%, Duque 6%; nada sem título
      ok(Patente.mine(B) < 1 && Patente.share(B) === 0, 'sem título já recebe parte');
      Court.holdings()[B] = 1; Court.syncPrincipal(); c.treasury = 99999; c.relation = 80;
      const base = Patente.base(B); ok(base > 0, 'o reino não cobra imposto');
      let g0 = P.gold; Patente.monthTick(); ok(P.gold - g0 === Math.round(base * 0.02), `Barão não recebeu 2%: ${P.gold - g0} de ${base}`);
      Court.holdings()[B] = 4; Court.syncPrincipal(); g0 = P.gold; const t0 = c.treasury; Patente.monthTick();
      ok(P.gold - g0 === Math.round(base * 0.06) && t0 - c.treasury === P.gold - g0, 'Duque não recebeu 6% (saindo do tesouro)');
      ok(/6% dos impostos/.test(NOBLE_TITLES[4].perks) && !/por dia do rei|Feudo/.test(NOBLE_TITLES[4].perks), 'o texto do Duque não fala da parte dos impostos: ' + NOBLE_TITLES[4].perks);
      // 2. governar pede Marquês
      const vi = vOf(B), v = World.villages[vi];
      Court.holdings()[B] = 2; Court.syncPrincipal();
      ok(Patente.govErr(vi), 'Conde pode governar');
      { const h = UI.chiefCard(B); ok(/exige Marqu/.test(h) && !/data-act="vask" data-v="\d+"\s*>/.test(h), 'o cartão Governo das vilas não pede Marquês (ou deixa pedir)'); }
      fix(0); try { Chiefdom.ask(vi); } finally { Math.random = rnd; } ok(v.lord !== 'player', 'Conde ganhou o governo pedindo ao rei');
      const E = Society.E(vi); E.me = false; Society.run(vi); ok(!E.me, 'Conde se candidatou na eleição');
      Court.holdings()[B] = 3; Court.syncPrincipal(); ok(!Patente.govErr(vi), 'Marquês não pode governar');
      P.gold += 99999; fix(0); try { Chiefdom.ask(vi); } finally { Math.random = rnd; } ok(v.lord === 'player', 'Marquês não ganhou o governo');
      Nobility.leaveVillage(vi);
      // à força sem patente: a vila rompe com o reino e fica livre sob você
      const C2 = civs.find(x => x.id !== B && vOf(x.id) >= 0); if (C2) {
        const wi = vOf(C2.id); Chiefdom.win(wi);
        ok(World.villages[wi].free && World.villages[wi].lord === 'player', 'tomada à força sem patente não virou vila livre sua');
      }
      // 3. casar com a princesa: Príncipe; com a rainha: Rei consorte
      const heir = G.people.find(p => p.alive && p.rank === 'heir' && p.sex !== P.sex && p.age >= 18 && p.spouse === null && p.home.type === 'castle')
        || People.create({ rank: 'heir', sex: P.sex === 'm' ? 'f' : 'm', age: 22, civ: C2 ? C2.id : B, home: { type: 'castle', civ: C2 ? C2.id : B } });
      if (heir) {
        heir.aff = 95; heir.rom = 95; heir.dating = true; Inv.add('silver_ring', 1); const r = People.propose(heir);
        ok(Patente.mine(heir.home.civ) === 5 && /Príncipe|Princesa/.test(r.note), 'casar com a herdeira não fez de você Príncipe: ' + (r && r.note));
        People.breakUp(heir);
      } else bad.push('sem herdeira para testar');
      const q = G.people[c.rulerId];
      q.spouse = 'player'; G.family.spouse = q.id;
      ok(Patente.mine(B) === 6 && Patente.share(B) === Math.round(base * 0.12), 'casado com a soberana não é Rei com 12%');
      ok(!Patente.govErr(vi), 'Rei consorte não governa vilas do reino');
      ok(Math.abs(Court.discount(B) - 0.13) < 1e-9 && Nobility.power(B) && Nobility.power(B).walls, 'Rei consorte sem os poderes do Duque: ' + JSON.stringify([Court.discount(B), Nobility.power(B), Court.atOdds(B), Patente.mine(B)]));
      // 4. a rainha casada com você morre sem filhos: você herda
      q.children.forEach(id => { const k = G.people[id]; if (k) k.alive = false; });
      People.die(q, 'teste');
      ok(c.ruler === 'player', 'o Rei consorte não herdou a coroa da rainha sem filhos');
      // 5. outro reino, rei sem filhos: Duque com relação 60+ é indicado; sem você, o cônjuge/um Duque
      const D = civs.find(x => x.id !== B && x.ruler !== 'player' && x.id !== (C2 && C2.id)) || C2;
      if (D) {
        const k = G.people[D.rulerId]; k.children.forEach(id => { const x = G.people[id]; if (x) x.alive = false; });
        if (typeof k.spouse === 'number' && G.people[k.spouse]) G.people[k.spouse].alive = false;
        Court.holdings()[D.id] = 4; Court.syncPrincipal(); D.relation = 70;
        People.die(k, 'teste'); ok(D.ruler === 'player', 'o Duque com relação 70 não foi indicado ao trono vago');
      }
      // 6. candidato da sociedade ao trono precisa ser Duque
      const E2 = civs.find(x => x.ruler !== 'player');
      if (E2) {
        const nb = G.people.find(p => p.alive && p.age >= 25 && p.rank === 'peasant' && !p.kin);
        ok(/Duque|Duquesa/.test(Soc2.candWhy('k' + E2.id, nb) || ''), 'um camponês pode ser candidato ao trono');
      }
      return { bad };
    });
    fails.push(...r.bad);
  } finally { await close(); }
  if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
