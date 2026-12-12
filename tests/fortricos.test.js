// Fortalezas dos ricos: nenhuma vem pronta; um morador rico e poderoso (que não é da realeza) junta vontade e ergue a
// dele (muros, portão, casa, baús com ouro, prata e mithril, soldados e, nas grandes, a torre com arqueiro). O portão é
// trancado para estranhos e abre para os amigos do senhor; atacar arromba o portão e os soldados brigam; o arqueiro atira
// por cima dos muros; quem mata todos (com o arqueiro) fica com ela — a sua vira fortaleza sua de verdade (casa, baús e
// torre seus, com o tesouro). Outro senhor também toma; sem herdeiro ela fica abandonada. Tudo volta depois de carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const step = n => { for (let k = 0; k < n; k++) Game.update(0.05); };
      // no começo não há nenhuma; um mês sem ninguém pronto também não cria
      ok(RF.list().length === 0, 'já começa com fortaleza: ' + RF.list().length);
      RF.monthTick(); ok(RF.list().length === 0, 'no primeiro mês já apareceu uma fortaleza');
      // o mais rico e poderoso fica pronto
      const L = People.living().filter(p => RF.eligible(p)).sort((a, b) => RF.score(b) - RF.score(a));
      ok(L.length > 5, 'quase ninguém pode ter fortaleza: ' + L.length);
      ok(!L.some(p => RF.royal(p)), 'gente da realeza na lista');
      const p = L[0]; Families.of(p).wealth = 2600; p.rfWant = 9;
      RF.monthTick();
      const r = RF.list()[0]; ok(r, 'o rico não ergueu a fortaleza'); if (!r) return bad;
      ok(r.lord === p.id && r.fam === p.fam, 'a fortaleza não é do rico que construiu');
      ok(r.tier === 2 && r.archer && r.sold === 7, 'a fortaleza do mais rico não é a grande com torre: ' + JSON.stringify(r));
      const m = RF.st.get(r.id), T0 = RF.tier(r);
      ok(m && m.gate && m.house && m.tower && m.chests.length === 3 && m.walls.length === 2 * (T0.w + T0.h) - 5, 'faltam peças: ' + (m && [m.walls.length, !!m.gate, !!m.house, !!m.tower, m.chests.length].join('/')));
      const tr = RF.treasure(r); ok(tr.gold_bar > 0 && tr.silver_bar > 0 && tr.mithril_bar > 0, 'o tesouro não tem ouro, prata e mithril: ' + JSON.stringify(tr));
      ok(r.gold > 0, 'sem moedas no tesouro');
      ok(UI.ii('mithril_bar').includes('<svg'), 'o lingote de mithril não tem desenho');
      Fort.dirty = true; Fort.all();
      const ring = Fort.rings.find(x => x.kind === 'rico' && x.rf === r.id); ok(ring, 'a volta de muro da fortaleza não fecha');
      ok(!Fort.all().some(f => f.gates.includes(m.gate)), 'a fortaleza do rico virou sua antes de tomar');
      // o portão: trancado para estranhos, aberto para amigos do senhor
      p.aff = 0; Gate.apply(m.gate); ok(m.gate.blocks && !Cerc.free(m.gate), 'o portão não está trancado para estranhos');
      p.aff = 60; ok(Cerc.free(m.gate), 'o amigo do senhor não entra'); p.aff = 0;
      ok(/Grande fortaleza de/.test(Game.interactLabel(m.gate)), 'o portão não diz de quem é a fortaleza: ' + Game.interactLabel(m.gate));
      ok(Urban.movable(m.house), 'dá para mexer na casa do rico');
      // o mapa
      ok(MapView.places().some(q => q.kind === 'rfort' && q.name === RF.name(r)), 'a fortaleza não aparece no mapa');
      // a janela (no portão)
      Gate.open(m.gate.id);
      ok(UI.cur && UI.cur.fn === 'showRFort', 'o portão não abre a janela da fortaleza');
      ok(UI.panel.querySelector('[data-op="attack"]'), 'a janela não tem o Atacar');
      const body = UI.panel.querySelector('.pb') || UI.panel; ok(body.scrollHeight <= body.clientHeight + 2, 'a janela da fortaleza rola');
      UI.close();
      // chegar perto: os soldados e o arqueiro aparecem
      const c = RF.center(r); P.x = c.x * TILE; P.y = (r.y + T0.h + 3) * TILE; step(160);
      const E = () => RF.ents(r);
      ok(E().filter(e => e.kind === 'fguard').length === 7 && E().some(e => e.kind === 'farcher'), 'os soldados ou o arqueiro não apareceram: ' + E().map(e => e.kind));
      ok(!E().some(e => hostile(e, P)), 'os soldados atacam sem motivo');
      // atacar
      UI.act('rf', { op: 'attack', i: String(r.id) });
      ok(r.angry && r.broken && !m.gate.blocks, 'atacar não arrombou o portão');
      ok(E().every(e => hostile(e, P)), 'os soldados não brigam depois do ataque');
      ok((p.aff || 0) < 0, 'o senhor não virou inimigo');
      // o arqueiro atira por cima dos muros (a flecha nasce fora)
      const arc = E().find(e => e.kind === 'farcher'); const n0 = Ranged.projs.length; arc.shotT = 0; RF.shoot(r, arc);
      const pr = Ranged.projs[n0]; ok(pr, 'o arqueiro não atirou');
      if (pr) { const tx = Math.floor(pr.x / TILE), ty = Math.floor((pr.y + 14) / TILE), i = World.idx(tx, ty), sid = World.sgrid[i]; ok(!(sid >= 0 && World.structs[sid].blocks), 'a flecha nasce dentro do muro'); ok(!RF.inside(r, tx, ty), 'a flecha não passou do muro'); }
      // matar todos (o arqueiro também): a fortaleza vira sua
      const g0 = P.gold, gold = r.gold, chest = m.chests[0], ck = Store.key(chest), box0 = JSON.stringify(G.storage[ck]), hx = m.house.x, hy = m.house.y;
      for (let k = 0; k < 20 && RF.get(r.id); k++) { for (const e of E()) Game.kill(e, P); step(12); }
      ok(!RF.get(r.id), 'matar todos não tomou a fortaleza');
      ok(P.gold >= g0 + gold, 'as moedas do tesouro não vieram: ' + (P.gold - g0) + ' de ' + gold);
      const house = World.structs.find(s => s && !s.removed && s.x === hx && s.y === hy);
      ok(house && house.type === 'manor' && house.owner === 'player' && house.built, 'a casa não virou sua: ' + (house && house.type + '/' + house.owner));
      const ch = World.structs.find(s => s && !s.removed && s.x === chest.x && s.y === chest.y);
      ok(ch && ch.type === 'chest' && ch.owner === 'player' && JSON.stringify(G.storage[ck]) === box0, 'o baú (com o tesouro) não virou seu');
      ok(World.structs.some(s => s && !s.removed && s.type === 'archer_tower' && s.owner === 'player' && s.x === r.x + 9), 'a torre não virou sua');
      Fort.dirty = true; const F = Fort.all().find(f => f.gates.includes(m.gate)); ok(F, 'virou sua, mas não é uma fortaleza sua');
      ok(!Urban.movable(house), 'não dá para mexer (demolir) na casa tomada');
      ok(Cerc.boss(m.gate).mine, 'no portão da fortaleza tomada não manda você');
      // outro rico ergue a dele; outro senhor toma; sem herdeiro fica abandonada e você toma sem lutar
      const q = People.living().filter(x => RF.eligible(x)).sort((a, b) => RF.score(b) - RF.score(a))[0];
      Families.of(q).wealth = 900; q.rfWant = 9; RF.monthTick(); const r2 = RF.list().find(x => x.lord === q.id); ok(r2, 'o segundo rico não ergueu a fortaleza'); if (!r2) return bad;
      const w = People.living().filter(x => RF.eligible(x))[0]; RF.capture(r2, w); ok(r2.lord === w.id && r2.fam === w.fam, 'outro senhor não tomou a fortaleza');
      const tr2 = JSON.stringify(RF.treasure(r2)), x2 = r2.x, y2 = r2.y, id2 = r2.id;
      // salvar e carregar: a tomada continua sua, a outra volta com as peças e o tesouro
      Game.save(); await Game.load(G.slot || 1);
      const R2 = RF.get(id2); ok(R2 && R2.x === x2 && R2.y === y2, 'a fortaleza do rico sumiu depois de carregar'); if (!R2) return bad;
      const m2 = RF.st.get(id2); ok(m2 && m2.gate && m2.house && m2.chests.length, 'as peças da fortaleza não voltaram depois de carregar');
      ok(JSON.stringify(RF.treasure(R2)) === tr2, 'o tesouro mudou depois de carregar');
      const h2 = World.structs.find(s => s && !s.removed && s.x === hx && s.y === hy); ok(h2 && h2.type === 'manor' && h2.owner === 'player', 'a casa tomada não continua sua depois de carregar');
      Fort.dirty = true; ok(Fort.all().some(f => f.box.x0 >= r.x && f.box.x1 <= r.x + T0.w), 'a fortaleza tomada deixou de ser sua depois de carregar');
      // o senhor morre sem ninguém da família: abandonada → você toma no portão
      const lord2 = People.get(R2.lord); Families.members(Families.get(R2.fam), true).forEach(x => { x.alive = false; }); lord2.alive = false;
      People.living().forEach(x => { x.rfWant = 0; }); P.x = 5 * TILE; P.y = 5 * TILE; RF.monthTick(); ok(RF.abandoned(R2) && R2.sold === 0, 'sem família a fortaleza não ficou abandonada');
      ok(!m2.gate.blocks, 'a fortaleza abandonada continua trancada');
      UI.act('rf', { op: 'claim', i: String(id2) }); ok(!RF.get(id2), 'não deu para tomar a abandonada');
      // os muros tomados são seus em qualquer lugar, até dentro de um reino em que você não governa a vila: demolir (clique e arrasto)
      const walls = World.structs.filter(s => s && !s.removed && s.type === 'vwall' && s.byP && s.x >= r.x && s.x < r.x + T0.w && s.y >= r.y && s.y < r.y + T0.h), w0 = walls[0], wv = w0 && World.villages[w0.village];
      const gt = World.structs.find(s => s && !s.removed && s.type === 'vgate' && s.x === m.gate.x && s.y === m.gate.y);
      // (a fortaleza cai num lugar sorteado: se ficou fora de um reino, o terreno dela passa a ser do reino da vila mais perto, como na foto)
      if (w0 && World.terr[World.idx(w0.x, w0.y)] < 0) for (let j = r.y; j < r.y + T0.h; j++) for (let i = r.x; i < r.x + T0.w; i++) World.terr[World.idx(i, j)] = wv && !wv.free ? wv.civ : 0;
      ok(w0 && w0.village >= 0 && wv && wv.lord !== 'player' && World.terr[World.idx(w0.x, w0.y)] >= 0 && !Urban.authority(w0.x, w0.y), 'o teste não pôs a fortaleza dentro de um reino em que você não manda: ' + (w0 && [w0.village, wv && wv.lord, World.terr[World.idx(w0.x, w0.y)], walls.length]));
      ok(walls.length > 8 && walls.every(s => !Urban.movable(s)), 'não dá para demolir os muros da fortaleza tomada: ' + (w0 && Urban.movable(w0)));
      ok(gt && !Urban.movable(gt), 'não dá para demolir o portão da fortaleza tomada: ' + (gt && Urban.movable(gt)));
      const other = World.structs.find(s => s && !s.removed && s.type === 'vwall' && !s.byP && World.villages[s.village] && World.villages[s.village].lord !== 'player');
      ok(!other || Urban.movable(other), 'dá para demolir a muralha de uma vila que não é sua');
      const hit = (x, y) => { G.mouse.wx = (x + 0.5) * TILE; G.mouse.wy = (y + 0.5) * TILE; };
      const row = walls.filter(s => s.y === r.y && s.x > r.x && s.x < r.x + 4).sort((a, b) => a.x - b.x);
      Urban.mode = 'u:demolish'; hit(row[0].x, row[0].y); Urban.click(); hit(row[row.length - 1].x, row[0].y); Urban.update(); Urban.drag = false; Urban.mode = null;
      ok(row.length >= 2 && row.every(s => s.removed), 'clicar e arrastar no modo Demolir não derrubou os muros da fortaleza: ' + row.map(s => s.removed));
      const gone = row.map(s => s.x + ',' + s.y);
      Game.save(); await Game.load(G.slot || 1);
      ok(!World.structs.some(s => s && !s.removed && s.type === 'vwall' && gone.includes(s.x + ',' + s.y)), 'os muros demolidos voltaram depois de carregar');
      const wl = World.structs.find(s => s && !s.removed && s.type === 'vwall' && s.byP && s.y === r.y + T0.h - 1 && s.x > r.x && s.x < r.x + T0.w - 1);
      ok(wl && !Urban.movable(wl), 'depois de carregar não dá mais para demolir os muros tomados: ' + (wl ? Urban.movable(wl) : 'sem muro'));
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
