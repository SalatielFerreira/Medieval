// A produção da vila que você governa: cada produção põe o seu no armazém da vila todo mês, o nível sobe com o caixa,
// a sobra passa para o caixa, você põe e tira material (±10) e as obras gastam primeiro o armazém, depois o caixa e só
// por último os seus materiais. A aba 📦 Produção cabe na página.
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, wait = () => new Promise(r => setTimeout(r, 60));
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; Game.note = () => {};
      const vi = World.villages.findIndex(v => v && !v.free && !v.ruin && G.civs[v.civ].ruler === 'npc');
      Chiefdom.grant(vi, 'teste'); UI.close();
      ok(Gov.govFund(vi), 'a vila não ficou com você');
      const s = VilaProd.S(vi);
      ok(s.lv.wood === 1 && s.lv.stone === 1 && s.lv.clay === 0, 'os níveis iniciais estão errados');
      // o mês produz
      const w0 = VilaProd.stock(vi, 'wood'); Month.hooks.get('VilaProd.monthTick').fn();
      ok(VilaProd.stock(vi, 'wood') === w0 + 10 && VilaProd.stock(vi, 'stone') >= 8, 'o mês não produziu madeira e pedra');
      ok(VilaProd.stock(vi, 'clay') === 0, 'uma produção parada produziu');
      // subir o nível: o caixa paga
      NpcWorks.addFund(vi, 5000 - NpcWorks.fundOf(vi)); const f0 = NpcWorks.fundOf(vi);
      UI.act('vpUp', { v: vi, k: 'clay' }); ok(s.lv.clay === 1 && NpcWorks.fundOf(vi) === f0 - VPROD_COST[1], 'abrir o barreiro não cobrou do caixa');
      ok(VilaProd.per(vi, 'clay') === 4 && VilaProd.cap(vi, 'clay') === 200, 'o nível não aumentou a produção e o armazém');
      s.lv.iron_bar = VPROD_MAX; NpcWorks.addFund(vi, 5000); const f1 = NpcWorks.fundOf(vi); VilaProd.upgrade(vi, 'iron_bar');
      ok(s.lv.iron_bar === VPROD_MAX && NpcWorks.fundOf(vi) === f1, 'passou do nível máximo');
      // a sobra vai para o caixa
      s.st.wood = VilaProd.cap(vi, 'wood'); const f2 = NpcWorks.fundOf(vi); VilaProd.monthTick();
      ok(s.st.wood === VilaProd.cap(vi, 'wood') && s.sold > 0 && NpcWorks.fundOf(vi) === f2 + s.sold, 'a sobra do armazém não foi vendida para o caixa');
      // pôr e tirar
      s.st.stone = 50; Inv.add('stone', 30 - Inv.count('stone'));
      UI.act('vpMove', { v: vi, k: 'stone', n: 10 }); ok(s.st.stone === 60 && Inv.count('stone') === 20, 'pôr 10 no armazém não funcionou');
      UI.act('vpMove', { v: vi, k: 'stone', n: -10 }); ok(s.st.stone === 50 && Inv.count('stone') === 30, 'tirar 10 do armazém não funcionou');
      // as obras: o armazém primeiro
      s.st.wood = 100; s.st.stone = 100;
      let pl = VilaProd.plan(vi, { wood: 30, stone: 20 }); ok(pl.ok && pl.st.wood === 30 && pl.st.stone === 20 && !pl.gold && !Object.keys(pl.mine).length, 'com o armazém cheio, a obra não usou só o armazém');
      VilaProd.pay(vi, pl); ok(s.st.wood === 70 && s.st.stone === 80 && s.used.wood === 30, 'pagar a obra não tirou do armazém');
      // o que falta, o caixa compra
      s.st.wood = 10; pl = VilaProd.plan(vi, { wood: 30 }); ok(pl.ok && pl.st.wood === 10 && pl.gold > 0, 'o caixa não comprou o que faltou');
      const f3 = NpcWorks.fundOf(vi); VilaProd.pay(vi, pl); ok(NpcWorks.fundOf(vi) === f3 - pl.gold && s.st.wood === 0, 'o caixa não pagou o resto');
      // sem caixa: os seus materiais
      NpcWorks.addFund(vi, -NpcWorks.fundOf(vi)); Inv.add('wood', 50 - Inv.count('wood'));
      pl = VilaProd.plan(vi, { wood: 30 }); ok(pl.ok && pl.mine.wood === 30 && !pl.gold, 'sem caixa, a obra não usou os seus materiais');
      VilaProd.pay(vi, pl); ok(Inv.count('wood') === 20, 'os seus materiais não foram gastos');
      Inv.add('wood', -Inv.count('wood')); pl = VilaProd.plan(vi, { wood: 30 }); ok(!pl.ok && pl.miss.wood === 30, 'sem nada, a obra não avisou o que falta');
      // o cartão da obra mostra quem paga
      s.st.wood = 999; s.st.stone = 999; const k = Object.keys(CIVIC).find(t => !OP_KEEP.includes(t) && CIVIC[t].cost && Object.keys(CIVIC[t].cost).every(x => x === 'wood' || x === 'stone'));
      const vv = World.villages[vi]; P.x = vv.x * TILE; P.y = vv.y * TILE;
      const info = Urban.info('c:' + k); ok(info && /armazém/.test(info.sub) && info.can, 'o cartão da obra não mostra o armazém da vila');
      // a aba
      UI.sel.rnVTab = 'prod'; Reinado.go('v:' + vi); await wait();
      const pg = UI.panel.querySelector('.kpg'), rows = UI.panel.querySelectorAll('.vp-row');
      ok(rows.length === 4 && UI.panel.querySelector('[data-act="vpUp"]') && UI.panel.querySelector('.vp-how'), 'a aba Produção não mostrou as produções');
      ok(pg.scrollHeight <= pg.clientHeight + 1, 'a aba Produção não cabe na página');
      for (const r2 of rows) { const b = r2.getBoundingClientRect(), c = r2.closest('.card').getBoundingClientRect(); if (b.right > c.right + 1 || b.bottom > c.bottom + 1) { bad.push('uma produção sai do quadro'); break; } }
      UI.sel.rnVTab = 'infra'; UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
