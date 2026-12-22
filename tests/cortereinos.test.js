// Corte e reinos: o convite mostra as cinco exigências de verdade (relação, amizade com o rei, reconhecimento,
// cidadania e paz) do reino mais perto, e cada reino diz quantas cumpre e o que falta; em guerra com você, a relação de
// um reino não passa de −20 (nada a sobe até a paz). Cada reino tem os recados: Guerra (o mensageiro de guerra), Paz
// (em guerra, o mensageiro de paz com a oferta em ouro; em paz, uma carta de amizade por mês) e Presente (ouro ou algo de valor: sobe a
// relação e a amizade do soberano, rendendo menos a cada presente no mesmo mês; é também o tributo do castelo).
// Lideranças: os reis e os governadores de cada reino; clicar abre a conversa. Tudo cabe na página.
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const wait = () => new Promise(r => setTimeout(r, 80));
      const c = G.civs.find(x => x.ruler === 'npc');
      c.atWar = true; c.relation = 88; Envoy.warRel(); ok(c.relation === -20, 'em guerra, a relação alta não caiu para −20');
      Game.addRelation(c.id, 50); ok(c.relation === -20, 'em guerra, a relação subiu');
      ok(Month.hooks.has('Envoy.warRel'), 'a regra da guerra não roda no mês');
      c.atWar = false; Game.addRelation(c.id, 50); ok(c.relation === 30, 'em paz, a relação não sobe');
      c.relation = 0;
      const open = async () => { UI.sel.knav = 'x:reign'; UI.sel.rnRole = 't'; UI.sel.crTab = 'corte'; UI.sel.krTab = 'rel'; UI.showKingdom(); await wait(); };
      await open();
      // uma fileira só: Relação com os reinos, Cidadania e Corte (sem a subjanela Corte e cidadania nem os quadros do alto)
      const krt = () => [...UI.panel.querySelectorAll('[data-act="krTab"]')].map(b => b.dataset.t + ':' + b.textContent.replace(/^[^\p{L}]+/u, '').trim()).join();
      ok(krt() === 'rel:Relação com os reinos,cid:Cidadania,corte:Corte' && !UI.panel.querySelector('.kr-top, .court-inv, .kr-sum, .cd-tabs, [data-act="cdnav"]'), 'Corte e reinos não tem só Relação com os reinos, Cidadania e Corte: ' + krt());
      const alive = G.civs.filter(x => !x.dead), tabsOf = (sel, w) => { let n = 0; for (const d of ISLES) { UI.sel.isleTab = Object.assign(UI.sel.isleTab || {}, { [w]: d.id }); UI.showKingdom(); n += UI.panel.querySelectorAll(sel).length; } delete UI.sel.isleTab[w]; UI.showKingdom(); return n; };
      // três continentes: cada aba mostra os reinos de um continente; somadas, todos os reinos
      ok(tabsOf('.kr-row:not(.kr-head)', 'corte') === alive.length, 'faltam reinos nas abas dos continentes');
      const rows = [...UI.panel.querySelectorAll('.kr-row:not(.kr-head)')];
      ok(rows.length === Isles.pick('corte', alive).length && rows.some(x => x.querySelector(`[data-c="${c.id}"]`)), 'faltam reinos na lista: ' + rows.length);
      ok(rows.filter(x => /\d\/5/.test(x.querySelector('.kr-i').textContent)).length === rows.length, 'os reinos não dizem quantas exigências do convite cumprem');
      ok(rows.every(x => x.querySelector('[data-op="war"]') && x.querySelector('[data-op="peace"]') && x.querySelector('[data-op="gift"]')), 'falta Guerra, Paz ou Presente em algum reino');
      ok(rows.every(x => x.querySelector('[data-act="tk"]')), 'o soberano não abre a conversa');
      const pg = UI.panel.querySelector('.kpg'); ok(pg.scrollHeight <= pg.clientHeight + 1, 'Corte e reinos não cabe na página');
      // Cidadania e Corte: abas ao lado de Relação com os reinos (UI.showCorte, do título do herói e do castelo, leva para elas)
      UI.act('krTab', { t: 'cid' }); ok(UI.sel.krTab === 'cid' && UI.panel.querySelector('.kr-cd .cdk-hero') && UI.panel.querySelectorAll('.cd-k').length === alive.length, 'a aba Cidadania não mostra a cidadania');
      UI.act('krTab', { t: 'corte' }); ok(UI.panel.querySelectorAll('.kr-cd .cd-of').length === 4 && UI.cur.fn === 'showKingdom' && UI.panel.querySelector('[data-act="krTab"][data-t="corte"].on'), 'a aba Corte não abre dentro de Corte e reinos');
      UI.showCorte('cid'); ok(UI.cur.fn === 'showKingdom' && UI.sel.crTab === 'corte' && UI.sel.krTab === 'cid' && UI.panel.querySelector('.kr-cd .cdk-hero'), 'o título do herói não leva para a aba Cidadania');
      UI.sel.krTab = 'rel'; await open();
      const last = rows[rows.length - 1], lst = UI.panel.querySelector('.kr-list');
      ok(last.getBoundingClientRect().bottom <= lst.getBoundingClientRect().bottom + 1 && lst.scrollHeight <= lst.clientHeight + 1, 'o último reino fica cortado');
      // Guerra: o mensageiro de guerra (declaração ou ultimato)
      UI.act('kr', { op: 'war', c: String(c.id) }); ok(UI.cur && UI.cur.fn === 'showWarEnvoy', 'Guerra não abre o mensageiro de guerra');
      // Paz em paz: carta de amizade (uma por mês)
      const k = People.get(c.rulerId), a0 = k.aff || 0;
      await open(); UI.act('kr', { op: 'peace', c: String(c.id) }); ok(c.relation === 4 && (k.aff || 0) === a0 + 2, 'a carta de amizade não subiu a relação e a amizade: ' + c.relation);
      UI.act('kr', { op: 'peace', c: String(c.id) }); ok(c.relation === 4, 'deu para mandar duas cartas no mesmo mês');
      ok(UI.panel.querySelector(`.kr-row [data-op="peace"][data-c="${c.id}"]`).disabled, 'o botão da carta não fica desligado depois de usar');
      // Presente: ouro e algo de valor
      P.gold = 2000; UI.act('kr', { op: 'gift', c: String(c.id) }); ok(UI.cur && UI.cur.fn === 'showKGift', 'Presente não abre a janela do presente');
      ok(UI.panel.querySelectorAll('[data-op="give"][data-g]').length === 4, 'a janela do presente não tem as quantias de ouro');
      UI.act('kr', { op: 'give', c: String(c.id), g: '100' }); ok(c.relation === 12 && P.gold === 1900, '100 🪙 não deram +8 de relação: ' + c.relation);
      UI.act('kr', { op: 'give', c: String(c.id), g: '100' }); ok(c.relation === 15, 'o segundo presente do mês não rendeu menos: ' + c.relation);
      Inv.add('gold_bar', 1); UI.showKGift(c.id); ok(UI.panel.querySelector('[data-op="give"][data-k="gold_bar"]'), 'o lingote da mochila não aparece para presentear');
      const r1 = c.relation; UI.act('kr', { op: 'give', c: String(c.id), k: 'gold_bar' }); ok(c.relation > r1 && !Inv.count('gold_bar'), 'presentear um item não subiu a relação');
      ok((k.aff || 0) > a0 + 2, 'o presente não subiu a amizade do soberano');
      // o tributo do castelo abre a mesma janela
      UI.act('tribute', { c: String(c.id) }); ok(UI.cur && UI.cur.fn === 'showKGift', 'o tributo do castelo não abre a janela do presente');
      // em guerra: Presente desligado; Paz abre o mensageiro de paz
      c.atWar = true; await open();
      ok(UI.panel.querySelector(`.kr-row [data-op="gift"][data-c="${c.id}"]`).disabled, 'em guerra dá para presentear');
      UI.act('kr', { op: 'peace', c: String(c.id) }); ok(UI.cur && UI.cur.fn === 'showEnvoy', 'a Paz em guerra não abre o mensageiro de paz'); c.atWar = false;
      // Lideranças
      UI.sel.crTab = 'lider'; UI.showKingdom(); await wait();
      ok(tabsOf('.ld-k:not(.ld-tip):not(.ld-free)', 'lider') === alive.length, 'Lideranças não mostra todos os reinos nas abas');
      const nv = World.villages.filter(v => v && !v.ruin && !v.free).length;
      ok(tabsOf('.ld-k .ld-vs [data-act="tk"], .ld-k .ld-vs .ld-you, .ld-k .ld-vs .ld-none', 'lider') === nv, 'faltam governadores');
      const cards = UI.panel.querySelectorAll('.ld-k:not(.ld-tip):not(.ld-free)');
      ok(cards.length === Isles.pick('lider', alive).length, 'Lideranças não mostra todos os reinos: ' + cards.length);
      const kb = UI.panel.querySelector(`.ld-k [data-act="tk"][data-id="${c.rulerId}"]`); ok(kb, 'o rei não aparece em Lideranças');
      const lpg = UI.panel.querySelector('.kpg'); ok(lpg.scrollHeight <= lpg.clientHeight + 1, 'Lideranças não cabe na página');
      ok([...UI.panel.querySelectorAll('.ld-k')].every(x => x.getBoundingClientRect().bottom <= lpg.getBoundingClientRect().bottom + 1), 'um quadro de Lideranças fica cortado');
      if (kb) { kb.click(); ok(UI.cur && UI.cur.fn === 'showTalk' && UI.cur.args[0] === c.rulerId, 'clicar no rei não abre a conversa com ele'); }
      UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
