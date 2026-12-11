// Corte e reinos: o convite mostra as cinco exigências de verdade (relação, amizade com o rei, reconhecimento,
// cidadania e paz) do reino mais perto e o que falta nos outros; em guerra com você, a relação de um reino não passa
// de −20 (nada a sobe até a paz).
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {};
      const c = G.civs.find(x => x.ruler === 'npc');
      c.atWar = true; c.relation = 88; Envoy.warRel(); ok(c.relation === -20, 'em guerra, a relação alta não caiu para −20');
      Game.addRelation(c.id, 50); ok(c.relation === -20, 'em guerra, a relação subiu');
      ok(Month.hooks.has('Envoy.warRel'), 'a regra da guerra não roda no mês');
      c.atWar = false; Game.addRelation(c.id, 50); ok(c.relation === 30, 'em paz, a relação não sobe');
      UI.sel.knav = 'x:reign'; UI.sel.rnRole = 't'; UI.sel.crTab = 'corte'; UI.showKingdom(); await new Promise(r => setTimeout(r, 80));
      ok(UI.panel.querySelectorAll('.ci-near .ci-row').length === 5, 'o convite não mostra as cinco exigências');
      ok(UI.panel.querySelectorAll('.ci-k').length >= 1, 'faltam os outros reinos');
      const pg = UI.panel.querySelector('.kpg'), card = UI.panel.querySelector('.court-inv'), btn = card.querySelector('[data-act="corte"]');
      ok(pg.scrollHeight <= pg.clientHeight + 1 && btn && btn.getBoundingClientRect().bottom <= card.getBoundingClientRect().bottom + 1, 'Corte e reinos não cabe na página');
      UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
