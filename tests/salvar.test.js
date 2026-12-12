// Salvar e carregar: a vestimenta da sociedade que você fundou continua no corpo e na mochila; os empreendimentos
// continuam com o seguro, o sócio e a conservação; o nome da fortaleza e as ordens dos portões também.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 50000; G.fame = 200; P.god = true;
      Game.becomeRuler(1, 'teste'); Secret.seed();
      // fundar a sociedade e vestir o kit
      UI.sel.knav = 'x:ordens'; UI.showKingdom(); UI.act('ko', { op: 'found' });
      UI.act('sf', { op: 'col', v: '#1a5a5a' }); UI.panel.querySelector('#koName').value = 'Ordem do Dragão'; UI.act('sf', { op: 'go' });
      ok(KOrders.S().key === 'own', 'não fundou');
      UI.act('ko', { op: 'armor' }); UI.close();
      const kit = KOrders.armorKeys(), worn = kit.filter(id => P.equip[ITEMS[id].slot] === id);
      ok(worn.length === 4, 'não vestiu o kit: ' + worn.length);
      for (const id of kit) { if (!Inv.count(id)) Inv.add(id, 1); }
      // um empreendimento com seguro, sócio e conservação
      const v0 = World.villages[0];
      const free = (x, y, w, h) => World.areaOk(x, y, w, h) && World.areaFree(x, y, w, h) && [...Array(w)].every((_, i) => [...Array(h)].every((__, j) => !World.obj[World.idx(x + i, y + j)]));
      let s = null;
      for (let rr = 0; rr < 120 && !s; rr++) for (let a = 0; a < 48 && !s; a++) { const b = BUILDINGS.biz_glass, x = Math.round(v0.x + Math.cos(a / 48 * 6.28) * (14 + rr)), y = Math.round(v0.y + Math.sin(a / 48 * 6.28) * (14 + rr)); if (free(x, y, b.w, b.h)) s = World.addStruct('biz_glass', x, y, b.w, b.h, 'player', { built: true }); }
      ok(s, 'não ergueu a vidraria'); if (!s) return bad;
      UI.act('bbins', { s: String(s.id) }); ok(s.insured, 'não pôs no seguro');
      const cand = People.living().find(p => p.age >= 25 && !p.kin && !p.capanga && p.rank === 'merchant'); if (cand) { cand.aff = 40; cand.purse = 99999; Commerce.takePartner(s, cand.id); }
      ok(s.partner, 'não arrumou sócio'); const pid = s.partner && s.partner.pid;
      s.cond = 73; const x = s.x, y = s.y;
      // salvar e carregar
      Depths.L().forest = 12; G.usurper = { 1: 5 }; World.villages[0].grow = { d: 1.5, econ: 1, mood: 0.5, raided: false, day: 9 };
      Game.save();
      for (const id of kit) { if (P.equip[ITEMS[id].slot] === id) P.equip[ITEMS[id].slot] = null; delete P.inv[id]; delete ITEMS[id]; } // como ao abrir o jogo do zero: as peças da sociedade fundada ainda não existem
      await Game.load(G.slot || 1);
      const kit2 = KOrders.armorKeys();
      ok(kit2.every(id => ITEMS[id]), 'as peças da sociedade sumiram do jogo depois de carregar');
      ok(kit2.filter(id => P.equip[ITEMS[id] && ITEMS[id].slot] === id).length === 4, 'a vestimenta da sociedade saiu do corpo depois de carregar: ' + JSON.stringify(P.equip));
      ok(kit2.every(id => Inv.count(id) > 0), 'as peças da sociedade sumiram da mochila depois de carregar');
      const s2 = World.structs.find(q => q && !q.removed && q.type === 'biz_glass' && q.x === x && q.y === y);
      ok(s2, 'a vidraria sumiu'); if (!s2) return bad;
      ok(s2.insured === true, 'o seguro não ficou salvo');
      ok(s2.partner && s2.partner.pid === pid, 'o sócio não ficou salvo');
      ok(s2.cond === 73, 'a conservação não ficou salva: ' + s2.cond);
      ok(Depths.L().forest === 12, 'o tesouro lendário já achado não ficou salvo (dava para pegar de novo)');
      ok(G.usurper && G.usurper[1] === 5, 'a usurpação do trono não ficou salva');
      ok(World.villages[0].grow && World.villages[0].grow.d === 1.5, 'o crescimento da vila no mês passado não ficou salvo');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
