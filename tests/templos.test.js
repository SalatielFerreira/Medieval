// Rei: muda de lugar os templos das sociedades do reino dele (dentro do reino; ninguém demole) e a posição nova volta ao
// carregar. Banco: a lista de investir nas vilas mostra todas as vilas.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; UI.msg = () => {}; UI.banner = () => {};
      Game.becomeRuler(1, 'teste'); UI.close();
      const s = World.structs.find(x => x && !x.removed && x.type === 'soc_lodge' && x.owner === 1), other = World.structs.find(x => x && !x.removed && x.type === 'soc_lodge' && x.owner === 2);
      ok(s && Urban.movable(s) === null, 'o rei não pode mudar o templo de lugar');
      ok(other && Urban.movable(other), 'deu para mudar o templo de outro reino');
      ok(Urban.demolish(s) === false && !s.removed, 'o templo foi demolido');
      // um lugar livre dentro do reino
      let to = null;
      for (let d = 4; d < 40 && !to; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const x = s.x + dx, y = s.y + dy; let clear = true; for (let j = y; j < y + 3; j++) for (let i = x; i < x + 3; i++) if (!World.inb(i, j) || World.obj[World.idx(i, j)] || World.blocker(World.idx(i, j))) clear = false; P.x = (s.x + dx + 12) * TILE; P.y = (s.y + dy + 12) * TILE; if (clear && !Urban.placeErr(s, x, y, s, false)) { to = { x, y }; break; } }
      ok(to, 'nenhum lugar livre para o templo'); if (!to) return bad;
      const k = s.soc, x0 = s.x, y0 = s.y;
      Urban.start('u:move'); G.mouse.wx = (s.x + 1.5) * TILE; G.mouse.wy = (s.y + 1.5) * TILE; Urban.click();
      G.mouse.wx = (to.x + 1.5) * TILE; G.mouse.wy = (to.y + 1.5) * TILE; Urban.click(); Urban.stop();
      ok(s.x !== x0 || s.y !== y0, 'o templo não mudou de lugar (ghost ' + JSON.stringify(Urban.ghost ? Urban.ghost(3, 3) : null) + ')');
      const e = Lodges.L().list.find(q => q.k === k && q.ci === 1); ok(e && e.x === s.x && e.y === s.y, 'a lista dos templos não guardou o lugar novo');
      // fora do reino, não
      const out = (() => { for (let y = 5; y < WORLD_H - 5; y += 3) for (let x = 5; x < WORLD_W - 5; x += 3) if (World.terr[World.idx(x, y)] !== 1) return { x, y }; })();
      ok(Urban.placeErr(s, out.x, out.y, s, false), 'deixou pôr o templo fora do reino');
      // banco: todas as vilas
      UI.sel.fsub = 'vilas'; Fin.open();
      const n = new Set([...UI.panel.querySelectorAll('[data-op="vinv"]')].map(b => b.dataset.v)).size, all = World.villages.filter(v => v && !v.removed).length;
      ok(n === all, `a lista de investir nas vilas não tem todas as vilas: ${n} de ${all}`);
      UI.close(); window.__tp = { k, x: s.x, y: s.y };
      Game.save(); return bad;
    });
    fails.push(...r);
    await page.evaluate(() => Game.load(3));
    const ok2 = await page.evaluate(() => { const t = window.__tp, s = World.structs.find(x => x && !x.removed && x.type === 'soc_lodge' && x.owner === 1 && x.soc === t.k); return !!s && s.x === t.x && s.y === t.y; });
    if (!ok2) fails.push('o templo voltou ao lugar antigo ao carregar');
    if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  return fails;
};
