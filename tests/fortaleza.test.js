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
      Gate.open(g.id); ok(UI.cur && UI.cur.fn === 'showGate' && UI.panel.querySelector('.gt-place #fortName'), 'o portão não abre a janela única (portão + fortaleza)');
      ok(Cerc.boss(g).mine && Cerc.free(g), 'na sua fortaleza você não manda ou paga a entrada');
      document.getElementById('fortName').value = 'Rocha Negra'; UI.act('fort', { op: 'name', i: String(f.id) }); ok(Fort.name(f) === 'Rocha Negra', 'não deu nome à fortaleza');
      const pb = UI.panel.querySelector('.pb'); ok(pb.scrollHeight <= pb.clientHeight + 2, 'a janela da fortaleza rola');
      UI.act('gate', { s: String(g.id), k: 'fee', v: '5' }); ok(Gate.data(g).fee === 5 && UI.cur.fn === 'showGate', 'não mudou a entrada pela janela da fortaleza');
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
      const farC = v => World.structs.every(s => !s || s.removed || s.type !== 'castle' || Math.abs(s.x - v.x) > PLAN_HX + 12 || Math.abs(s.y - v.y) > PLAN_HY + 12); // (longe dos castelos: a volta da vila não fecha o castelo junto)
      const vi = World.villages.findIndex((v, i) => v && !v.free && !v.ruin && !Capital.isCap(i) && farC(v) && VilaGov.ring(i).block.every(p => !p.s)); World.villages[vi].lord = 'player'; NpcWorks.addFund(vi, 6000);
      for (const q of VilaGov.ring(vi).block) World.obj[World.idx(q.x, q.y)] = 0; // (o governador tira as árvores da frente)
      ok(VilaGov.enclose(vi), 'o governador não cercou a vila');
      ok(!Fort.of(World.villages[vi].x, World.villages[vi].y), 'a vila cercada virou fortaleza');
      // a volta da vila é um cercado só: as ordens valem para todos os portões; manda o governador
      const vg = VilaGov.gates(vi).filter(s => Cerc.of(s).kind === 'vila'); ok(vg.length >= 2 && Cerc.of(vg[0]).gates.length === vg.length, 'os portões da volta da vila não formam um cercado só: ' + vg.length);
      if (vg.length) {
        Gate.open(vg[0].id); ok(UI.cur.fn === 'showGate' && /cercada/.test(UI.panel.textContent), 'a janela da vila cercada não abriu');
        const pb2 = UI.panel.querySelector('.pb'); ok(pb2.scrollHeight <= pb2.clientHeight + 2, 'a janela da vila cercada rola');
        UI.act('gate', { s: String(vg[0].id), k: 'fee', v: '10' }); ok(vg.every(s => Gate.data(s).fee === 10), 'a entrada não mudou em todos os portões da vila');
        ok(Cerc.free(vg[0]), 'o governador paga para entrar na própria vila');
        // outro governador: você paga ao atravessar o portão (sair é de graça); sem dinheiro, não entra
        const v = World.villages[vi]; v.lord = null; const ch = People.residents(vi).find(p => p.age >= 20); v.chief = ch ? ch.id : null;
        ok(!Gate.canConfig(vg[0]) && Cerc.boss(vg[0]).who === People.full(ch), 'quem manda na vila não é o governador dela');
        const gt = vg[0], D = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: gt.x + x, y: gt.y + y })).filter(p => !World.blocker(World.idx(p.x, p.y)) && TINFO[World.tiles[World.idx(p.x, p.y)]].walk);
        const out = D.find(p => Fort.rmap.get(World.idx(p.x, p.y)) !== Cerc.of(gt)), inn = D.find(p => Fort.rmap.get(World.idx(p.x, p.y)) === Cerc.of(gt));
        ok(out && inn, 'não achei os lados de fora e de dentro do portão');
        if (out && inn) {
          const walk = (a) => { P.x = (a.x + 0.5) * TILE; P.y = (a.y + 0.5) * TILE; Cerc.step(0.05); P.x = (gt.x + 0.5) * TILE; P.y = (gt.y + 0.5) * TILE; Cerc.step(0.05); };
          Gate.data(gt).manual = 'open'; Gate.apply(gt); Cerc.paid = {};
          P.gold = 100; const fund0 = NpcWorks.fundOf(vi); walk(out); ok(P.gold === 90 && NpcWorks.fundOf(vi) >= fund0 + 10, 'entrar na vila de outro governador não cobrou (ou não foi para o caixa): ' + P.gold);
          Cerc.paid = {}; P.gold = 100; walk(inn); ok(P.gold === 100, 'cobrou para sair da vila');
          Cerc.paid = {}; P.gold = 3; walk(out); ok(P.gold === 3 && Math.floor(P.x / TILE) === out.x && Math.floor(P.y / TILE) === out.y, 'sem dinheiro entrou mesmo assim');
          P.gold = 100;
        }
        v.lord = 'player'; v.chief = null; UI.close();
      }
      // o rei cerca o castelo
      const ci = World.villages[vi].civ; Game.becomeRuler(ci, 'teste'); G.civs[ci].treasury = 20000; const net0 = Pack.nets();
      for (let t = 0; t < 4 && VilaGov.castleRing(ci).block.length; t++) for (const q of VilaGov.castleRing(ci).block) { if (q.s) World.removeStruct(q.s); else World.obj[World.idx(q.x, q.y)] = 0; } // (o rei tira tudo da frente)
      const R = VilaGov.castleRing(ci); ok(R.box.x1 - R.box.x0 === R.box.y1 - R.box.y0, 'a volta do castelo não é um quadrado perfeito'); ok(R.walls.length > 10 && R.gates.length >= 1 && R.gates.length <= 3, 'a volta do castelo não tem muro ou portão: ' + R.walls.length + '/' + R.gates.length);
      ok(VilaGov.castleEnclose(ci), 'o rei não cercou o castelo'); const R2 = VilaGov.castleRing(ci);
      ok(!R2.walls.length && !R2.gates.length, 'o castelo não ficou cercado'); ok(Pack.nets() === net0, 'cercar o castelo desligou vilas');
      const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); ok(!Fort.of(cs.x - 1, cs.y - 1), 'a volta do castelo virou fortaleza');
      const cg = Gate.list().filter(s => Cerc.of(s).kind === 'castelo' && Cerc.of(s).ci === ci); ok(cg.length >= 1 && Cerc.boss(cg[0]).mine && Cerc.free(cg[0]), 'na muralha do castelo não manda o rei: ' + cg.length);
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
