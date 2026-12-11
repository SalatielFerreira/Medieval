// O balcão do seu empreendimento: com funcionários contratados, de dia fica aberto (comprar e vender, quem atende é um
// deles); à noite fecha até de manhã; sem ninguém contratado, fica fechado e diz para contratar. O balcão e o
// "Negociar" com o funcionário abrem a mesma loja: sem acabar, com os preços que você define.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, said = [];
      UI.msg = t => said.push(t); UI.banner = () => {}; P.god = true; P.gold = 50000;
      const v0 = World.villages[0];
      const free = (x, y, w, h) => World.areaOk(x, y, w, h) && World.areaFree(x, y, w, h) && [...Array(w)].every((_, i) => [...Array(h)].every((__, j) => !World.obj[World.idx(x + i, y + j)]));
      const build = k => { const b = BUILDINGS[k]; for (let rr = 0; rr < 120; rr++) for (let a = 0; a < 48; a++) { const x = Math.round(v0.x + Math.cos(a / 48 * 6.28) * (14 + rr)), y = Math.round(v0.y + Math.sin(a / 48 * 6.28) * (14 + rr)); if (free(x - 1, y - 1, b.w + 2, b.h + 2)) return World.addStruct(k, x, y, b.w, b.h, 'player', { built: true }); } return null; };
      const s = build('biz_glass'), place0 = G.place;
      const use = () => { said.length = 0; UI.cur = null; Places.use({ act: 'work' }); return { fn: UI.cur && UI.cur.fn, msg: said.join(' ') }; };
      G.place = { src: s };
      try {
        G.time = NIGHT_LEN + DAYLIGHT_LEN * 0.3;
        ok(/contrate/.test(Places.furnLabel({ act: 'work' })) && /contrate/i.test(use().msg), 'sem funcionários o balcão não diz para contratar');
        for (const c of Biz.candidates(s).slice(0, 2)) { c.p.aff = 40; Biz.hire(c.p, s); }
        ok(Biz.workerCount(s) === 2, 'não contratou os dois');
        const w = Biz.workers(s)[0];
        ok(Places.furnLabel({ act: 'work' }).includes('comprar e vender') && Places.furnLabel({ act: 'work' }).includes(w.name), 'de dia o balcão não está aberto com o funcionário atendendo: ' + Places.furnLabel({ act: 'work' }));
        const u = use(); ok(u.fn === 'showBizShop' && !/Ninguém/.test(u.msg), 'de dia o balcão não abriu a loja: ' + JSON.stringify(u));
        UI.close();
        G.time = 0.05;
        ok(Routine.phase() === 'night' && /fechado/.test(Places.furnLabel({ act: 'work' })), 'à noite o balcão não fecha');
        const n = use(); ok(n.fn !== 'showBizShop' && /manhã/.test(n.msg), 'à noite o balcão abriu ou não explicou: ' + JSON.stringify(n));
      // a mesma loja no balcão e no "Negociar" com o funcionário; você define os preços; não acaba
      {
        const w = Biz.workers(s)[0], names = () => [...UI.panel.querySelectorAll('.trd-col[data-col="bshelf"] .trd-name, [data-col="bshelf"] b')].map(e => e.textContent.trim()).filter(Boolean);
        G.time = NIGHT_LEN + DAYLIGHT_LEN * 0.3; use(); const viaBalcao = UI.panel.innerHTML.match(/data-act="bzbuy" data-s="\d+" data-k="(\w+)" data-n="1"/g) || [];
        UI.close(); UI.showTalk(w.id);
        ok(UI.panel.innerHTML.includes('data-op="shopnpc"') || UI.panel.innerHTML.includes("shopnpc"), 'na conversa com o funcionário não há Negociar');
        UI.talkAct({ op: 'shopnpc', id: w.id });
        ok(UI.cur && UI.cur.fn === 'showBizShop', 'Negociar com o funcionário não abriu a sua loja: ' + (UI.cur && UI.cur.fn));
        const viaConversa = UI.panel.innerHTML.match(/data-act="bzbuy" data-s="\d+" data-k="(\w+)" data-n="1"/g) || [];
        ok(viaBalcao.length > 3 && viaBalcao.join() === viaConversa.join(), `o balcão e o Negociar mostram listas diferentes (${viaBalcao.length} × ${viaConversa.length})`);
        const shopKey = RANKS[BIZ_JOBS[s.type]].shop, list = Biz.catalog(s);
        ok(SHOPS[shopKey].sells.every(k => !ITEMS[k] || list.includes(k)), 'a lista não é a da loja do ofício do funcionário');
        ok(!/prateleira/i.test(UI.panel.textContent) && UI.panel.textContent.includes('∞'), 'a loja ainda fala de prateleira ou não mostra estoque sem fim');
        // preço: + sobe e o balcão cobra o seu preço; dá para comprar quanto quiser
        const k = list[0], p0 = Biz.itemPrice(s, k); UI.act('bzp', { s: s.id, k, d: '0.1' }); ok(Biz.itemPrice(s, k) > p0, 'o + não subiu o preço');
        const pr = Biz.itemPrice(s, k), g0 = P.gold, n0 = Inv.count(k);
        for (let i = 0; i < 3; i++) Biz.ownerBuy(s, k, 10);
        ok(Inv.count(k) - n0 === 30 && g0 - P.gold <= 30 * pr && g0 - P.gold > 0, `comprar 3×10 não funcionou (sem acabar): ${Inv.count(k) - n0} itens, ${g0 - P.gold} 🪙`);
        // vender para a loja paga como as lojas da vila
        const sk = Object.keys(ITEMS).find(x => Biz.trade(s).buys(ITEMS[x]) && !ITEMS[x].equip) || k; Inv.add(sk, 2); const g1 = P.gold; Biz.ownerSell(s, sk, 2);
        ok(P.gold - g1 === 2 * Biz.buyPrice(s, sk), 'vender para a loja não pagou o preço da vila');
        // o mês: vende sem prateleira e entrega o lucro
        const m0 = Biz.earn(s).months; Biz.dayTick(); const e = Biz.earn(s);
        ok(e.months === m0 + 1 && e.cur.rev > 0 && !s.shelf, 'o mês não vendeu na loja: ' + JSON.stringify(e.cur));
        UI.close();
      }
      // um ofício sem loja própria (o curtidor) também negocia: abre a loja do seu curtume
      {
        const t = build('biz_tannery'); for (const c of Biz.candidates(t).slice(0, 1)) { c.p.aff = 40; Biz.hire(c.p, t); }
        const w = Biz.workers(t)[0]; ok(!!w, 'não contratou para o curtume');
        if (w) { UI.showTalk(w.id); ok(UI.panel.innerHTML.includes('shopnpc'), 'o curtidor não tem Negociar'); UI.talkAct({ op: 'shopnpc', id: w.id }); ok(UI.cur && UI.cur.fn === 'showBizShop' && +UI.cur.args[0] === t.id, 'o Negociar do curtidor não abriu o curtume'); UI.close(); }
      }
      } finally { G.place = place0; }
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
