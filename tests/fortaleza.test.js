// Fortaleza: um cercado todo fechado por muros e portão que você ergueu vira a sua fortaleza — aparece no canto da
// tela e no mapa, lá dentro você constrói mesmo dentro de um reino, os capangas montam guarda nela, o portão abre a
// janela dela, a vida volta mais rápido; com um vão na volta deixa de ser. A volta da vila e a do castelo não viram
// fortaleza; o rei cerca o castelo (com os prédios dele) sem desligar as vilas. Continua depois de salvar e carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      // um quadrado livre de 9×9 dentro de um reino, longe das vilas
      const N = 9, inV = (x, y) => World.villages.some(v => v && Math.abs(x - v.x) <= PLAN_HX + 4 && Math.abs(y - v.y) <= PLAN_HY + 4);
      const freeSq = (x, y) => { for (let j = y; j < y + N; j++) for (let i = x; i < x + N; i++) { if (!World.inb(i, j)) return false; const k = World.idx(i, j), t = World.tiles[k]; if (!TINFO[t].walk || World.isWater(t) || t === T.ROAD || t === T.BRIDGE || World.blocker(k) || World.terr[k] < 0 || inV(i, j)) return false; } return true; };
      const c0 = World.capitals[0]; let at = null;
      for (let r = 12; r < 70 && !at; r += 2) for (let a = 0; a < 24 && !at; a++) { const x = Math.round(c0.x + Math.cos(a / 24 * 6.283) * r), y = Math.round(c0.y + Math.sin(a / 24 * 6.283) * r); if (freeSq(x, y)) at = { x, y }; }
      ok(at, 'não achei um lugar livre para o cercado'); if (!at) return bad;
      const gx = at.x + 4, gy = at.y + N - 1;
      for (let j = at.y; j < at.y + N; j++) for (let i = at.x; i < at.x + N; i++) World.obj[World.idx(i, j)] = 0;
      const wall = (x, y) => World.addStruct('wall_stone', x, y, 1, 1, 'player', { built: true });
      for (let i = at.x; i < at.x + N; i++) { wall(i, at.y); if (i !== gx) wall(i, at.y + N - 1); }
      for (let j = at.y + 1; j < at.y + N - 1; j++) { wall(at.x, j); wall(at.x + N - 1, j); }
      ok(!Fort.all().length, 'virou fortaleza sem portão');
      const g = Urban.addCivic('vgate', gx, gy, Gate.anyVillage(gx, gy)); g.pgate = true; const E = Urban.E(); E.added[E.added.length - 1].pgate = true; E.added[E.added.length - 1].byP = true; g.byP = true;
      const f = Fort.of(at.x + 4, at.y + 4);
      ok(f && f.n === (N - 2) * (N - 2) && f.gates.length === 1, 'o cercado fechado não virou fortaleza: ' + JSON.stringify(f && { n: f.n, g: f.gates.length }));
      if (!f) return bad;
      // lá dentro: constrói mesmo dentro do reino de outro
      P.x = (at.x + 4.5) * TILE; P.y = (at.y + 2.5) * TILE;
      ok(Urban.foreignRealm(at.x + 2, at.y + 2, 2, 2) === -1, 'dentro da fortaleza ainda vale o "só o rei de lá constrói aqui"');
      ok(Urban.foreignRealm(at.x - 6, at.y - 6, 2, 2) >= 0 || World.terr[World.idx(at.x - 6, at.y - 6)] < 0, 'fora da fortaleza a regra do reino sumiu');
      // canto da tela, mapa e janela
      UI.updateHUD(); ok(/SUA FORTALEZA/.test(document.getElementById('clkZone').innerHTML), 'o canto da tela não mostra a fortaleza');
      ok(MapView.places().some(p => p.sub === 'Sua fortaleza'), 'a fortaleza não aparece no mapa');
      Gate.open(g.id); ok(UI.cur && UI.cur.fn === 'showFort', 'o portão não abre a janela da fortaleza');
      document.getElementById('fortName').value = 'Rocha Negra'; UI.act('fort', { op: 'name', i: String(f.id) }); ok(Fort.name(f) === 'Rocha Negra', 'não deu nome à fortaleza');
      const pb = UI.panel.querySelector('.pb'); ok(pb.scrollHeight <= pb.clientHeight + 2, 'a janela da fortaleza rola');
      UI.act('fort', { op: 'gate', i: String(f.id), v: String(g.id) }); ok(UI.cur.fn === 'showGate', 'o "Ajustar" não abre o portão');
      UI.close();
      // guardas
      ok(Guards.places().some(p => p.kind === 'fort' && p.id === f.id), 'a fortaleza não aparece para mandar guardas');
      const cap = People.living().find(p => p.age >= 18 && !p.capanga && !p.kin); if (cap) { cap.capanga = true; ok(Guards.assign(cap, { kind: 'fort', id: f.id }) && Guards.at({ kind: 'fort', id: f.id }).includes(cap), 'o capanga não montou guarda na fortaleza'); }
      // descanso
      P.hp = 10; for (let i = 0; i < 3; i++) Game.update(1.01); ok(P.hp > 10, 'a vida não volta mais rápido lá dentro');
      // vão na volta: deixa de ser fortaleza; fechando de novo, volta
      const w = World.blocker(World.idx(at.x, at.y + 3)); World.removeStruct(w); ok(!Fort.of(at.x + 4, at.y + 4), 'com um vão na volta ainda é fortaleza');
      wall(at.x, at.y + 3); ok(Fort.of(at.x + 4, at.y + 4), 'fechando de novo não voltou a ser fortaleza');
      // vila cercada e castelo: não viram fortaleza
      const vi = World.villages.findIndex((v, i) => v && !v.free && !v.ruin && !Capital.isCap(i)); World.villages[vi].lord = 'player'; NpcWorks.addFund(vi, 6000); VilaGov.enclose(vi);
      ok(!Fort.of(World.villages[vi].x, World.villages[vi].y), 'a vila cercada virou fortaleza');
      // o rei cerca o castelo
      const ci = World.villages[vi].civ; Game.becomeRuler(ci, 'teste'); G.civs[ci].treasury = 20000; const net0 = Pack.nets();
      const R = VilaGov.castleRing(ci); ok(R.walls.length > 10 && R.gates.length >= 1, 'a volta do castelo não tem muro ou portão: ' + R.walls.length + '/' + R.gates.length);
      ok(VilaGov.castleEnclose(ci), 'o rei não cercou o castelo'); const R2 = VilaGov.castleRing(ci);
      ok(!R2.walls.length && !R2.gates.length, 'o castelo não ficou cercado'); ok(Pack.nets() === net0, 'cercar o castelo desligou vilas');
      const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); ok(!Fort.of(cs.x - 1, cs.y - 1), 'a volta do castelo virou fortaleza');
      UI.sel.knav = 'x:reign'; UI.sel.rnRole = 'k:' + ci; UI.sel.rnTab = 'exercito'; UI.showKingdom(); ok(UI.panel.querySelector('.vg-castle'), 'a aba Exército não tem o "Cercar o castelo"'); UI.close();
      // salvar e carregar
      Game.save(); await Game.load(3);
      const f2 = Fort.of(at.x + 4, at.y + 4); ok(f2 && Fort.name(f2) === 'Rocha Negra', 'a fortaleza (ou o nome) não voltou depois de carregar');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
