// Baú: os itens guardados aparecem em ordem alfabética e "Pegar tudo do baú" traz tudo para a mochila.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; UI.msg = () => {};
      const s = World.addStruct('chest', Math.floor(P.x / TILE) + 3, Math.floor(P.y / TILE), 1, 1, 'player', {}), sid = World.structs.indexOf(s);
      const box = Store.box(s); Object.assign(box, { wood: 5, apple: 3, bread: 2, stone: 4 });
      UI.showChest(sid);
      const names = [...UI.panel.querySelectorAll('[data-scroll="cbox"] .crow b')].map(b => b.textContent);
      ok(names.length === 4 && names.every((n, i) => !i || names[i - 1].localeCompare(n, 'pt') <= 0), 'o baú não está em ordem alfabética: ' + names.join(', '));
      ok(UI.panel.querySelector('[data-act="ctakeall"]'), 'falta o botão Pegar tudo do baú');
      const w0 = Inv.count('wood'), a0 = Inv.count('apple');
      UI.act('ctakeall', { s: sid });
      ok(!Object.keys(Store.box(s)).length && Inv.count('wood') === w0 + 5 && Inv.count('apple') === a0 + 3, 'Pegar tudo não esvaziou o baú na mochila');
      ok(UI.panel.querySelector('[data-act="ctakeall"]').disabled, 'o botão não ficou desligado com o baú vazio');
      return bad;
    });
    fails.push(...r);
    if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  return fails;
};
