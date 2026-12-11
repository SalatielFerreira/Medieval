// O balcão do seu empreendimento: com funcionários contratados, de dia fica aberto (comprar e vender, quem atende é um
// deles); à noite fecha até de manhã; sem ninguém contratado, fica fechado e diz para contratar.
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
      } finally { G.place = place0; }
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
