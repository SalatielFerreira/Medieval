// 💰 Finanças (Portfólio): uma página só — entrou, saiu e o saldo dos últimos 3 meses; quanto você tem agora
// (na bolsa, investido, o que deve); os investimentos e quanto renderam ou perderam. Sem extrato nem histórico.
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, w = () => new Promise(r => setTimeout(r, 5));
      Dialog.autoYes = true; P.gold = 5000; await w();
      const S = Caixa.S(), d = G.day, vi = World.villages.findIndex(v => v && !v.ruin);
      ok(!S.log, 'o extrato (lista de lançamentos) ainda é guardado');
      const m0 = Caixa.month(d);
      Politics.donate(vi, 100); await w();
      const lender = People.living().find(p => p.alive && p.age > 30 && !p.kin);
      Loans.take('merchant', 0, lender.id, 150); await w();
      let m = Caixa.month(d); ok(m.o - m0.o >= 100 && m.i - m0.i >= 150, 'o mês não somou o que entrou e o que saiu');
      ok(m.M.politica && m.M.emprest, 'as origens do dinheiro não foram anotadas');
      // depositar no banco não é rendimento: o investido sobe e o ganho do mês não muda
      const ci = G.civs.find(c => c.ruler === 'npc').id, g0 = Caixa.gain(d) || 0, v0 = Caixa.invTotal();
      Bank.deposit(ci, 250); await w();
      ok(Caixa.invTotal() - v0 === 250, 'o depósito não entrou nos investimentos');
      ok(Math.abs((Caixa.gain(d) || 0) - g0) < 1, 'depositar contou como ganho ou perda');
      // juros: o valor sobe sem dinheiro sair da bolsa → é ganho
      Bank.B().acc[ci] += 40; ok(Math.round((Caixa.gain(d) || 0) - g0) === 40, 'os juros não contaram como ganho');
      // mudar o ouro em silêncio (carregar o jogo) não conta
      const i0 = Caixa.month(d).i; Caixa.mute++; P.gold += 99999; Caixa.mute--; ok(Caixa.month(d).i === i0, 'mudar o ouro em silêncio foi anotado');
      // a virada do mês guarda o valor investido
      Caixa.snap(); ok(S.v[G.day] === Caixa.invTotal(), 'a virada do mês não guardou o valor investido');
      // a página
      // (uma aba de Empreendimentos; o atalho antigo leva até ela)
      UI.sel.knav = 'fin'; UI.showKingdom(); await new Promise(r => setTimeout(r, 60));
      const pn = UI.panel, pg = pn.querySelector('.kpg'), b = pn.querySelector('.snav-body');
      ok(UI.sel.knav === 'biz' && UI.sel.bzTab === 'financas' && pn.querySelector('.bzb-tabs .tab.on[data-t="financas"]') && pn.querySelector('.bzb-fin .cx-simple'), 'Finanças não abriu dentro de Empreendimentos');
      ok(pg && pg.scrollHeight <= pg.clientHeight + 1 && b.scrollHeight <= b.clientHeight + 1, 'a página das Finanças não cabe');
      ok(!pn.querySelector('[data-act="knav"][data-k="fin"]'), 'Finanças ainda está no menu do Portfólio');
      const rows = [...pn.querySelectorAll('.cx-box:first-child .cx-tr:not(.cx-th)')];
      ok(rows.length === 4 && /Este mês/.test(rows[0].textContent) && /3 meses/.test(rows[3].textContent), 'não mostra os 3 meses e o total');
      ok(/Investido/.test(pn.textContent) && /Contas no banco/.test(pn.textContent) && /Quanto rendeu/.test(pn.textContent), 'faltam os investimentos e o rendimento');
      ok(!pn.querySelector('.cx-li, .cx-filt, .cx-chart, .cx-mnav'), 'ainda há extrato, filtros, histórico ou navegação de meses');
      for (const b of pn.querySelectorAll('.cx-tr b, .cx-chip b, .cx-wr > b')) ok(b.scrollWidth <= b.clientWidth + 1, 'um valor está cortado: ' + b.textContent);
      UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
