// Governo das vilas: lealdade de cada vila ao reino (e a separação), o repasse do rei ao caixa das vilas, o caixa da
// vila que você governa (salário, defesa, sem imposto no bolso), as ações do rei (verba, soldados, nomear, negociar),
// jurar lealdade a outro reino e declarar a vila livre, os feudos antigos virando governadores, as três abas da vila
// (uma página cada) e o salvar/carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; UI.msg = () => {}; UI.banner = () => {};
      const civOf = ci => World.villages.map((v, vi) => vi).filter(vi => Gov.realmVillage(World.villages[vi]) && World.villages[vi].civ === ci && !World.villages[vi].ruin);
      // 1. a lealdade de todas as vilas de reino, entre 0 e 100
      ok(World.villages.every((v, vi) => !Gov.realmVillage(v) || (Gov.loyal(vi) >= 0 && Gov.loyal(vi) <= 100)), 'lealdade fora de 0–100');
      // 2. você governa uma vila de um reino da IA: o dinheiro passa pelo caixa
      const nonCap = ci => civOf(ci).filter(vi => !(Capital.isCap && Capital.isCap(vi))), A = G.civs.find(c => c && !c.dead && nonCap(c.id).length).id, vg = nonCap(A)[0];
      Chiefdom.grant(vg, 'teste'); const v = World.villages[vg]; ok(v.lord === 'player', 'não virou governador');
      const g0 = P.gold; Families.dayTick(); ok(P.gold === g0, 'o imposto ainda vai direto para o bolso do governador');
      NpcWorks.state(vg).fund = 400; Gov.S().sal[vg] = 1; const want = Gov.salary(vg);
      const g1 = P.gold; Gov.money(); ok(P.gold - g1 === Math.min(want, 400 + 9999) || P.gold - g1 > 0, 'o salário não saiu do caixa');
      ok(Gov.rec(vg).last && Gov.rec(vg).last.exp.some(x => /salário/.test(x[0])), 'o mês passado não mostra o salário');
      // 3. a defesa sai do caixa (não do bolso)
      NpcWorks.state(vg).fund = 5000; const g2 = P.gold, D0 = VillageDef.D(v).towers;
      VillageDef.upgrade(vg, 'towers'); ok(VillageDef.D(v).towers === D0 + 1 && P.gold === g2 && NpcWorks.fundOf(vg) === 5000 - VDEF.towers.cost[D0 + 1], 'a defesa não foi paga com o caixa');
      // 4. as três abas da vila (Infraestrutura, Produção e Militar), uma página cada
      for (const t of ['infra', 'prod', 'mil']) {
        UI.sel.rnVTab = t; Reinado.go('v:' + vg);
        const sel = t === 'infra' ? '.gv-fund' : t === 'prod' ? '.vp-card' : '.gv-realm';
        ok(UI.panel.querySelector(sel), `a aba ${t} não mostrou ${sel}`);
        ok(UI.panel.querySelectorAll('.rn-tabs .tab').length === 3, 'a vila não tem as três abas');
        ok(UI.panel.querySelectorAll('.kpg.kpage').length === 1, `a aba ${t} passou de uma página: ${UI.panel.querySelectorAll('.kpg.kpage').length}`);
        UI.close();
      }
      // 5. jurar lealdade a outro reino e declarar a vila livre
      const B = G.civs.filter(c => c && !c.dead && c.id !== A && !c.anarchy).sort((a, b) => U.dist(World.capitals[a.id].x, World.capitals[a.id].y, v.x, v.y) - U.dist(World.capitals[b.id].x, World.capitals[b.id].y, v.x, v.y))[0].id;
      Gov.rec(vg).loyal = 70; ok(Gov.swearErr(vg, B), 'deixou trocar de reino com o povo leal');
      Gov.rec(vg).loyal = 30; G.civs[B].relation = 50; delete Gov.rec(vg).moved;
      ok(Gov.swearErr(vg, B) && /Marqu/.test(Gov.swearErr(vg, B)), 'jurou a outro reino sem ser Marquês de lá');
      Court.holdings()[B] = 3; Court.syncPrincipal(); // governar no outro reino pede Marquês (patentes.js)
      Gov.swear(vg, B); ok(v.civ === B && !v.free && v.lord === 'player', 'a vila não jurou lealdade ao outro reino (ou você perdeu o governo)');
      ok(Gov.freeErr(vg), 'deixou mudar de novo logo em seguida');
      delete Gov.rec(vg).moved; Gov.rec(vg).loyal = 30; Gov.free(vg); ok(v.free && v.lord === 'player', 'a vila não virou livre');
      // 6. você rei: repasse, verba, soldados, nomear, negociar
      const K = G.civs.find(c => c && !c.dead && c.id !== A && c.id !== B && nonCap(c.id).length).id;
      Game.becomeRuler(K, 'teste'); UI.close(); const c = G.civs[K]; c.treasury = 50000; c.garrison = 30;
      const vk = civOf(K).find(vi => Gov.canAppoint(vi)); ok(vk !== undefined, 'nenhuma vila do reino para governar');
      Gov.S().share[K] = 0.15; Gov.setShare(K, 0.05); ok(Math.abs(Gov.share(K) - 0.2) < 1e-9, 'o botão do repasse não somou 5%'); const cost = Gov.shareCost(K), t0 = c.treasury, f0 = civOf(K).reduce((a, vi) => a + NpcWorks.fundOf(vi), 0);
      Gov.money(); ok(cost > 0 && t0 - c.treasury === cost && civOf(K).reduce((a, vi) => a + NpcWorks.fundOf(vi), 0) > f0, 'o repasse não saiu do tesouro para o caixa das vilas');
      ok(Treasury.month(c).exp.some(x => /Repasse/.test(x[0])), 'o repasse não aparece no mês do tesouro');
      const fk = NpcWorks.fundOf(vk); Gov.aid(vk, 100); ok(NpcWorks.fundOf(vk) === fk + 100 && Gov.rec(vk).aid > 0, 'a verba não foi para o caixa');
      const s0 = VillageDef.soldiers(vk), gar = c.garrison; Gov.troops(vk); ok(c.garrison === gar - GOV_TROOPS && VillageDef.soldiers(vk) === s0 + GOV_TROOPS, 'os soldados não foram para a vila');
      Gov.troops(vk); ok(c.garrison === gar && !Gov.rec(vk).troops, 'os soldados não voltaram');
      const nb = People.create({ age: 35, rank: 'knight', civ: K, home: { type: 'castle', civ: K } });
      Gov.appoint(vk, nb.id); ok(World.villages[vk].chief === nb.id && nb.home.idx === vk && Gov.rec(vk).appt === nb.id, 'o nobre não virou governador');
      ok(Gov.levy() >= 0 && Reign.levy() === Gov.levy(), 'os soldados das vilas não vêm do governo das vilas');
      // a vila insatisfeita ameaça sair, a negociação segura
      Gov.rec(vk).loyal = 5; Gov.rec(vk).unrest = 1; ok(Reinado.kingAlerts(K).some(a => a[0] === '🏴'), 'o alerta da vila insatisfeita não apareceu');
      Gov.negotiate(vk); ok(Gov.rec(vk).loyal === 50 && !Gov.rec(vk).unrest, 'negociar não segurou a vila');
      // a aba Vilas e audiências
      UI.sel.rnTab = 'vassalos'; Reinado.go('k:' + K); ok(UI.panel.querySelector('.rn-vils .gv-row') && UI.panel.querySelector('[data-act="gvShare"]'), 'a aba do rei não mostra as vilas do reino'); UI.close();
      // 7. feudo de jogo antigo vira governador nomeado
      const nb2 = People.create({ age: 40, rank: 'knight', civ: K, home: { type: 'castle', civ: K } });
      Reign.R().fiefs = { [vk]: { pid: nb2.id, loyal: 33, rank: 0 } }; Gov.migrate(); ok(!Object.keys(Reign.R().fiefs).length && World.villages[vk].chief === nb2.id && Math.round(Gov.loyal(vk)) >= 33, 'o feudo antigo não virou governador nomeado');
      // 8. a separação: imposto altíssimo e povo infeliz, a vila sai depois de 3 meses (a do castelo, não)
      const cap = civOf(K).find(vi => Capital.isCap && Capital.isCap(vi));
      Gov.rec(vk).loyal = 5; Gov.rec(vk).unrest = 0; if (cap !== undefined) Gov.rec(cap).loyal = 5;
      for (let k = 0; k < 4; k++) { c.tax = 0.5; c.happy = 0; Gov.monthTick(); }
      ok(World.villages[vk].civ !== K || World.villages[vk].free, 'a vila infeliz não deixou o reino');
      if (cap !== undefined) ok(World.villages[cap].civ === K && !World.villages[cap].free, 'a vila do castelo deixou o reino');
      c.tax = 0.1; c.happy = 60;
      window.__gv = { vg, vk, share: Gov.share(K) };
      Gov.S().share[K] = 0.1;
      Game.save(); return bad;
    });
    fails.push(...r);
    await page.evaluate(() => Game.load(3));
    const s = await page.evaluate(() => ({ free: World.villages[window.__gv.vg].free, lord: World.villages[window.__gv.vg].lord, share: Gov.share(Reign.main().id), appt: Gov.rec(window.__gv.vk).appt }));
    if (!s.free || s.lord !== 'player') fails.push('a vila livre não voltou ao carregar: ' + JSON.stringify(s));
    if (s.share !== 0.1) fails.push('o repasse não voltou ao carregar: ' + s.share);
    if (s.appt === undefined) fails.push('o governador nomeado sumiu ao carregar');
    if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  return fails;
};
