// 💰 Finanças (Portfólio): cada mudança no seu ouro vira um lançamento, com a categoria certa (empréstimo,
// investimento, política, banco, pessoas...) e a descrição da mensagem do jogo; o mês soma entradas e saídas por
// categoria; carregar o jogo não conta; as quatro páginas cabem na janela.
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, w = () => new Promise(r => setTimeout(r, 5));
      Dialog.autoYes = true; P.gold = 5000; await w();
      const S = Caixa.S(), n0 = S.log.length, vi = World.villages.findIndex(v => v && !v.ruin);
      const last = () => S.log[0];
      Politics.donate(vi, 100); await w(); ok(last().c === 'politica' && last().n === -100 && /doou/.test(last().t), 'a doação não virou um lançamento de política com a descrição');
      Fin.investVillage(vi, 200); await w(); ok(last().c === 'invest' && last().n === -200, 'o investimento não foi anotado como investimento');
      const lender = People.living().find(p => p.alive && p.age > 30 && !p.kin);
      Loans.take('merchant', 0, lender.id, 150); await w(); ok(last().c === 'emprest' && last().n === 150, 'o empréstimo não entrou como empréstimo');
      const ci = G.civs.find(c => c.ruler === 'npc').id; Bank.deposit(ci, 250); await w(); ok(last().c === 'banco' && last().n === -250 && last().t === 'Depósito no banco', 'o depósito não foi anotado');
      People.giveGold(lender, 30); await w(); ok(last().c === 'gente' && last().n === -30, 'o presente em dinheiro não foi anotado');
      ok(S.log.length >= n0 + 5, 'faltam lançamentos');
      // o mês soma por categoria
      const m = Caixa.month(G.day); ok(m.o >= 580 && m.i >= 150 && m.M.politica && m.M.politica[1] >= 100, 'o mês não somou entradas e saídas por categoria');
      // a mensagem de outra parte do jogo no mesmo instante não vira descrição
      People.giveGold(lender, 11); Politics.donate(vi, 100); await w();
      const gift = S.log.find(e => e.n === -11); ok(gift && gift.c === 'gente' && !/doou/.test(gift.t), 'a mensagem da doação virou a descrição do presente');
      ok(S.log[0].c === 'politica' && /doou/.test(S.log[0].t), 'a doação no mesmo instante perdeu a descrição');
      // carregar o jogo não é ganho nem gasto
      Caixa.mute++; P.gold = 99999; Caixa.mute--; ok(last().n !== 99999 - (P.gold - 0) && !S.log.some(e => e.n > 90000), 'mudar o ouro em silêncio foi anotado');
      // as páginas
      for (const t of ['mes', 'extrato', 'hist', 'patr']) {
        UI.sel.svSub = UI.sel.svSub || {}; UI.sel.svSub.cx = t; UI.sel.knav = 'fin'; UI.showKingdom(); await new Promise(r => setTimeout(r, 60));
        const pg = UI.panel.querySelector('.kpg'); ok(pg && pg.scrollHeight <= pg.clientHeight + 1, `a página ${t} das Finanças não cabe`);
        ok(UI.panel.querySelector('.snav-i[data-k="fin"], [data-act="knav"][data-k="fin"]'), 'Finanças não está no menu do Portfólio');
      }
      UI.sel.svSub.cx = 'extrato'; UI.act('cxF', { f: 'out' }); ok([...UI.panel.querySelectorAll('.cx-li > b')].every(b => b.classList.contains('bad')), 'o filtro de saídas mostrou entradas');
      UI.act('cxF', { f: 'all', c: 'emprest' }); ok(UI.panel.querySelectorAll('.cx-li').length >= 1 && [...UI.panel.querySelectorAll('.cx-ic')].every(i => i.textContent === '📜'), 'o filtro de categoria não filtrou');
      UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
