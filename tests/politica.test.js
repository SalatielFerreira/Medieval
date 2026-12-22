// A página de Política (Reinado → Política): as vilas por reino (a lista e a vila escolhida), numa página só, sem
// sub-abas e sem cortar nada; candidatar-se (com o motivo quando não pode), desistir, apoiar,
// retirar o apoio e financiar a campanha de um morador (que dá votos a ele).
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, q = s => UI.panel.querySelector(s), wait = () => new Promise(r => setTimeout(r, 40));
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 5000;
      const go = async (t, extra) => { UI.act('polNav', Object.assign({ t }, extra || {})); await wait(); };
      Society.show('politics'); await wait();
      ok(q('.pol-app') && !q('.pol-nav') && q('.pol-chip') && q('.pol-vr'), 'a Política não abriu direto nas vilas e eleições (sem sub-abas)');
      ok(UI.sel.rnRole === 't' && UI.sel.crTab === 'politica', 'a Política não abriu como aba própria do Reinado');
      const rt = [...UI.panel.querySelectorAll('.cr-tabs .tab')].map(b => b.textContent.trim()); ok(rt.indexOf('Política') === rt.indexOf('Lideranças') + 1, 'a Política não fica ao lado de Lideranças: ' + rt.join(' | '));
      const fit = () => { const b = q('.cr-soc'); return b && b.scrollHeight <= b.clientHeight + 1; };
      ok(fit(), 'a Política não cabe na página');
      // uma vila de um reino da IA, com moradores inscritos
      const vi = World.villages.findIndex((v, i) => v && !v.ruin && !v.free && G.civs[v.civ].ruler === 'npc' && People.residents(i).filter(p => p.age >= 25).length >= 3);
      const v = World.villages[vi], E = Society.E(vi); E.next = G.day + 2; Politics.registerTick(vi, true);
      ok(E.reg.length >= 1, 'ninguém se inscreveu na vila');
      await go('vilas', { v: vi });
      ok(UI.sel.polCiv === v.civ && UI.sel.polV === vi, 'abrir a vila não escolheu o reino dela');
      ok(q(`.pol-chip.on`) && q('.pol-vr.on') && q('.pol-vd'), 'faltam os reinos, a lista ou a vila escolhida');
      ok(q('.pol-cd') && q('[data-op="support"]') && q('[data-op="fund"]'), 'os candidatos não mostram Apoiar e Financiar');
      ok(fit(), 'Vilas e eleições não cabe na página');
      // sem patente: Candidatar-se fica desligado e diz por quê
      const run = q('[data-op="run"]');
      ok(run && run.disabled && /Marqu/.test(q('.pol-why').textContent), 'sem patente, Candidatar-se não explica o que falta');
      // apoiar, retirar o apoio
      const pid = E.reg[0]; UI.act('pol', { op: 'support', v: vi, p: pid }); await wait();
      ok(E.support === pid && q('.pol-cd.sup'), 'apoiar não marcou o candidato');
      UI.act('pol', { op: 'unsupport', v: vi }); ok(E.support === null, 'retirar o apoio não funcionou');
      // financiar dá votos
      const C = E.reg.slice(), base = Society.votes(vi)[pid] || 0, g0 = P.gold;
      for (let k = 0; k < 4; k++) UI.act('pol', { op: 'fund', v: vi, p: pid });
      ok(Politics.fundN(vi, pid) === Politics.FUND_MAX && P.gold === g0 - Politics.FUND * Politics.FUND_MAX, 'financiar não parou no limite ou cobrou errado');
      Politics.funds(vi)[pid] = 20000; ok((Society.votes(vi)[pid] || 0) >= base, 'o financiamento não deu votos'); Politics.funds(vi)[pid] = 300;
      // com a patente: candidatar-se e desistir
      Court.holdings()[v.civ] = 3; Court.syncPrincipal(); await go('vilas', { v: vi });
      ok(!q('[data-op="run"]').disabled, 'com Marquês, Candidatar-se continua desligado');
      UI.act('pol', { op: 'run', v: vi }); await wait();
      ok(E.me && q('.pol-cd.me') && q('[data-op="rally"]') && q('[data-op="quit"]'), 'candidato, faltam o seu quadro, o Comício e Desistir');
      ok(q('[data-op="fund"]').disabled, 'candidato, ainda dá para financiar outro');
      ok(/candidato/.test(q('.pol-vr.on') ? q('.pol-vr.on').textContent + q('.pol-why').textContent : ''), 'a vila não mostra a sua campanha');
      // o aviso de empate ou de campanha abre a vila certa
      UI.sel.polV = undefined; Politics.open(vi); await wait(); ok(UI.sel.crTab === 'politica' && UI.sel.polV === vi && q('.pol-vr.on'), 'o atalho não abriu a vila na Política');
      await go('vilas', { v: vi }); UI.act('pol', { op: 'quit', v: vi }); ok(!E.me, 'desistir não tirou a candidatura');
      // a eleição: o financiado venceu e ficou grato; o financiamento zera
      const p = G.people[pid], a0 = p.aff || 0; Society.finishElection(vi, String(pid), { [pid]: 5 }, '');
      ok((p.aff || 0) >= a0 + 10 && !Object.keys(E.fund || {}).length, 'o financiado que venceu não ficou grato ou o financiamento não zerou');
      // a Política é uma página só (sem Resumo nem a aba Vilas e eleições; os Tronos foram para Lideranças; a aba Notícias saiu, sem o registro, e o jogo salvo antigo perde a lista)
      ok(!('TABS' in Politics) && typeof Politics.pageSummary === 'undefined' && typeof Politics.log === 'undefined' && typeof Politics.pageLog === 'undefined', 'a Política ainda tem sub-abas, o Resumo ou as notícias');
      UI.sel.ldTab = 'cargos'; Reinado.go('t', 'lider'); await wait(); ok(q('.ld-thr .pol-tc') && q('.ld-thr .pol-seat') && /Cargos/.test(q('[data-act="ldTab"][data-t="cargos"].on').textContent), 'a aba Cargos não aparece em Lideranças');
      ok([...UI.panel.querySelectorAll('.pol-tc')].every(c => c.getBoundingClientRect().bottom <= q('.kpg').getBoundingClientRect().bottom + 1) && q('.kpg').scrollHeight <= q('.kpg').clientHeight + 1, 'os Tronos não cabem em Lideranças');
      { const b = q('.ld-thr button.pol-seat[data-act="tk"]'), id = b && +b.dataset.id; b.click(); ok(UI.cur.fn === 'showTalk' && UI.cur.args[0] === id, 'clicar num cargo não abre a conversa com ele'); }
      UI.sel.ldTab = 'lideres'; Society.show('politics'); await wait();
      ok(![...UI.panel.querySelectorAll('[data-act="polNav"]')].some(b => /Notícias/.test(b.textContent)), 'o botão Notícias ainda aparece na Política');
      Politics.S().log = [{ day: 1, t: 'x' }]; ok(!('log' in Politics.S()), 'o jogo salvo antigo guardou as notícias da política');
      // a vila que você governa: abre a página da vila (a reeleição fica lá)
      v.lord = 'player'; await go('vilas', { v: vi }); ok(q('[data-act="polGo"]') && !q('[data-op="run"]'), 'na vila que você governa falta o atalho para a página dela');
      UI.act('polGo', { v: vi }); ok(UI.sel.rnRole === 'v:' + vi, 'o atalho não abriu a página da vila');
      // a página da vila governada: com três adversários, os botões da eleição continuam à vista (a lista rola)
      E.next = G.day + 1; for (const p2 of Politics.pool(vi)) if (E.reg.length < 3 && !E.reg.includes(p2.id)) E.reg.push(p2.id);
      Reinado.go('v:' + vi); await wait(); const pv = q('.vj .pol-v'), row = pv && pv.querySelector(':scope > .act-row');
      ok(pv && row && row.getBoundingClientRect().bottom <= pv.getBoundingClientRect().bottom + 1, 'a eleição na página da vila governada corta os botões');
      UI.close(); return bad.filter(Boolean);
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
