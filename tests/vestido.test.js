// Mochila: equipar um item com mais de um igual põe só um no corpo; o resto continua na mochila (na mesma casa). Tirar
// devolve; descartar a pilha da mochila não leva o vestido; o baú recebe só o que não está vestido.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; Dialog.autoYes = true;
      for (const s in P.equip) P.equip[s] = null;
      Inv.add('club', 3); Inv.add('linen_hood', 1);
      Game.equip('club'); Game.equip('linen_hood');
      const b = Inv.bag();
      ok(P.equip.weapon === 'club' && P.inv.club === 3, 'o porrete não foi equipado (ou sumiu da conta)');
      ok(b.includes('club') && Inv.cellN('club') === 2, `a mochila não ficou com os outros 2 porretes: ${b.includes('club')} ${Inv.cellN('club')}`);
      ok(!b.includes('linen_hood'), 'o capuz único equipado continuou na mochila');
      UI.showInventory();
      const tile = UI.panel.querySelector('.tile[data-k="club"] .tn'); ok(tile && tile.textContent.trim() === '2', 'a casa do porrete não mostra 2: ' + (tile && tile.textContent));
      const slot = UI.panel.querySelector('.pd-slot[data-slot="weapon"]'); ok(slot && !slot.querySelector('.tn'), 'o encaixe da arma mostra uma pilha (devia ser um só)');
      // baú: só o que não está vestido
      const chest = World.addStruct('chest', Math.floor(P.x / TILE) + 2, Math.floor(P.y / TILE), 1, 1, 'player', { built: true });
      Store.move(chest, 'club', 'all', true);
      ok(P.equip.weapon === 'club' && P.inv.club === 1 && Store.box(chest).club === 2, `o baú levou o porrete vestido: inv ${P.inv.club} baú ${Store.box(chest).club}`);
      ok(!Inv.bag().includes('club'), 'com só o vestido, o porrete continuou na mochila');
      Store.move(chest, 'club', 'all', false); ok(P.inv.club === 3 && Inv.cellN('club') === 2, 'tirar do baú não voltou para a mochila');
      // descartar a pilha da mochila: o vestido fica
      UI.sel.inv = 'club'; UI.sel.cell = 'club'; UI.discard('club', 'club');
      ok(P.equip.weapon === 'club' && P.inv.club === 1, `descartar a pilha levou o porrete vestido: ${P.inv.club} ${P.equip.weapon}`);
      // tirar: volta para a mochila
      Inv.add('club', 2); P.equip.weapon = null; ok(Inv.bag().includes('club') && Inv.cellN('club') === 3, 'tirar não devolveu o porrete à mochila');
      UI.close();
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
