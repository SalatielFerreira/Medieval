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
      ok(VilaProd.lines().every(d => s.lv[d.k] === 1), 'nem toda produção começa no nível 1');
      // todo material de toda obra da vila tem produção (os raros mais devagar)
      const mats = new Set(); for (const d of Object.values(CIVIC)) for (const k in d.cost || {}) if (ITEMS[k]) mats.add(k);
      ok([...mats].every(k => VilaProd.def(k) && VilaProd.per(vi, k) > 0), 'falta produção para algum material das obras: ' + [...mats].filter(k => !VilaProd.def(k)).join(', '));
      ok(VilaProd.per(vi, 'gold_bar') < VilaProd.per(vi, 'iron_bar') && VilaProd.per(vi, 'iron_bar') < VilaProd.per(vi, 'wood'), 'os raros não saem mais devagar');
      for (const d of VilaProd.lines()) if (VilaProd.cap(vi, d.k) < d.need) { bad.push('o armazém de ' + d.k + ' não cabe a maior obra'); break; }
      // o mês produz
      const w0 = VilaProd.stock(vi, 'wood'); Month.hooks.get('VilaProd.monthTick').fn();
      ok(VilaProd.stock(vi, 'wood') === w0 + 10 && VilaProd.stock(vi, 'stone') >= 8, 'o mês não produziu madeira e pedra');
      ok(VilaProd.stock(vi, 'clay') === 4, 'o barreiro não produziu');
      // ouro: um a cada 5 meses
      const g0 = VilaProd.stock(vi, 'gold_bar'); for (let m = 0; m < 4; m++) VilaProd.monthTick(); ok(VilaProd.stock(vi, 'gold_bar') === g0 + 1, 'o lingote de ouro não saiu em 5 meses');
      // subir o nível: o caixa paga
      NpcWorks.addFund(vi, 5000 - NpcWorks.fundOf(vi)); const f0 = NpcWorks.fundOf(vi);
      const c0 = VilaProd.upCost(vi, 'clay'), cap0 = VilaProd.cap(vi, 'clay');
      UI.act('vpUp', { v: vi, k: 'clay' }); ok(s.lv.clay === 2 && c0 > 0 && NpcWorks.fundOf(vi) === f0 - c0, 'ampliar o barreiro não cobrou do caixa');
      ok(VilaProd.per(vi, 'clay') === 8 && VilaProd.cap(vi, 'clay') > cap0, 'o nível não aumentou a produção e o armazém');
      ok(VilaProd.upCost(vi, 'gold_bar') > VilaProd.upCost(vi, 'wood'), 'ampliar um raro não custa mais');
      s.lv.iron_bar = VPROD_MAX; NpcWorks.addFund(vi, 5000); const f1 = NpcWorks.fundOf(vi); VilaProd.upgrade(vi, 'iron_bar');
      ok(s.lv.iron_bar === VPROD_MAX && NpcWorks.fundOf(vi) === f1, 'passou do nível máximo');
      // a sobra vai para o caixa
      s.st.wood = VilaProd.cap(vi, 'wood'); const f2 = NpcWorks.fundOf(vi); VilaProd.monthTick();
      ok(s.st.wood === VilaProd.cap(vi, 'wood') && s.sold > 0 && NpcWorks.fundOf(vi) === f2 + s.sold, 'a sobra do armazém não foi vendida para o caixa');
      // pôr e tirar
      s.st.stone = 50; Inv.add('stone', 30 - Inv.count('stone'));
      UI.act('vpMove', { v: vi, k: 'stone', n: 10 }); ok(s.st.stone === 60 && Inv.count('stone') === 20, 'pôr 10 no armazém não funcionou');
      UI.act('vpMove', { v: vi, k: 'stone', n: -10 }); ok(s.st.stone === 50 && Inv.count('stone') === 30, 'tirar 10 do armazém não funcionou');
      // as obras: só o armazém da vila
      s.st.wood = 100; s.st.stone = 100;
      let pl = VilaProd.plan(vi, { wood: 30, stone: 20 }); ok(pl.ok && pl.st.wood === 30 && pl.st.stone === 20 && !Object.keys(pl.miss).length, 'com o armazém cheio, a obra não usou só o armazém');
      VilaProd.pay(vi, pl); ok(s.st.wood === 70 && s.st.stone === 80 && s.used.wood === 30, 'pagar a obra não tirou do armazém');
      // falta no armazém: a obra não começa, mesmo com caixa cheio e com o material na sua mochila
      NpcWorks.addFund(vi, 5000); Inv.add('wood', 50 - Inv.count('wood'));
      s.st.wood = 10; pl = VilaProd.plan(vi, { wood: 30 }); ok(!pl.ok && pl.miss.wood === 20 && /falta no armazém/.test(VilaProd.planTxt(pl)), 'faltando no armazém, a obra não avisou o que falta');
      const f3 = NpcWorks.fundOf(vi); VilaProd.pay(vi, pl); ok(NpcWorks.fundOf(vi) === f3 && Inv.count('wood') === 50, 'a obra gastou o caixa ou os seus materiais');
      s.st.wood = 0; const k0 = Object.keys(CIVIC).find(t => !OP_KEEP.includes(t) && CIVIC[t].cost && CIVIC[t].cost.wood);
      { const vv = World.villages[vi]; P.x = vv.x * TILE; P.y = vv.y * TILE; } const i0 = Urban.info('c:' + k0); ok(i0 && !i0.can && /falta no armazém/.test(i0.sub), 'o cartão da obra deixa construir sem o material no armazém');
      // o cartão da obra mostra quem paga
      s.st.wood = 999; s.st.stone = 999; const k = Object.keys(CIVIC).find(t => !OP_KEEP.includes(t) && CIVIC[t].cost && Object.keys(CIVIC[t].cost).every(x => x === 'wood' || x === 'stone'));
      const vv = World.villages[vi]; P.x = vv.x * TILE; P.y = vv.y * TILE;
      const info = Urban.info('c:' + k); ok(info && /armazém/.test(info.sub) && info.can, 'o cartão da obra não mostra o armazém da vila');
      // a aba
      UI.sel.rnVTab = 'prod'; Reinado.go('v:' + vi); await wait();
      const pg = UI.panel.querySelector('.kpg'), rows = UI.panel.querySelectorAll('.vp-row');
      ok(rows.length === VilaProd.lines().length && rows.length >= 13 && UI.panel.querySelector('[data-act="vpUp"]') && UI.panel.querySelector('.vp-rar'), 'a aba Produção não mostrou as produções');
      ok(pg.scrollHeight <= pg.clientHeight + 1, 'a aba Produção não cabe na página');
      for (const r2 of rows) { const b = r2.getBoundingClientRect(), c = r2.closest('.vp-list').getBoundingClientRect(); if (b.right > c.right + 1) { bad.push('uma produção sai do quadro'); break; } }
      for (const l of UI.panel.querySelectorAll('.vp-list')) ok(l.scrollHeight <= l.clientHeight + 1, 'a lista de produções não cabe no quadro');
      UI.sel.rnVTab = 'infra'; UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
