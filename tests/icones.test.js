// Ícones dos itens: todo item tem desenho próprio (nada de emoji no lugar) e nenhum desenho se repete entre dois itens
// (comidas, bebidas, ferramentas, armas, armaduras, pergaminhos, joias e a vestimenta de cada sociedade).
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720, newGame: false }), fails = [];
  try {
    const out = await page.evaluate(() => {
      const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
      const keys = Object.keys(ITEMS), none = keys.filter(k => !itemArt(k));
      ok(!none.length, `itens sem desenho (${none.length}): ${none.slice(0, 12).join(', ')}`);
      const by = new Map(); for (const k of keys) { const s = itemArt(k); if (!s) continue; if (!by.has(s)) by.set(s, []); by.get(s).push(k); }
      const rep = [...by.values()].filter(a => a.length > 1);
      ok(!rep.length, `itens com o mesmo desenho (${rep.length}): ${rep.slice(0, 8).map(a => a.join('=')).join(', ')}`);
      const dp = new DOMParser(), broken = keys.filter(k => itemArt(k) && dp.parseFromString(itemArt(k), 'image/svg+xml').querySelector('parsererror'));
      ok(!broken.length, 'desenhos quebrados: ' + broken.slice(0, 10).join(', '));
      ok(/<svg/.test(UI.ii('dagger')) && /<svg/.test(UI.ii('scroll_heal')), 'a interface não usa o desenho do item');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
