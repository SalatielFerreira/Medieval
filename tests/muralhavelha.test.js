// As muralhas de antes da regra do quadrado (a volta de 16 × 13 blocos com um portão em cada estrada) são desfeitas uma
// vez, e o que custaram volta para o caixa da vila; depois de salvar e carregar, não voltam. A muralha nova é um quadrado
// perfeito, com o portão só na estrada principal.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      let msg = ''; UI.msg = m => { msg += m; }; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const vi = World.villages.findIndex((v, i) => v && !v.free && !v.ruin && !Capital.isCap(i)), v = World.villages[vi]; v.lord = 'player';
      // a volta antiga: trechos na linha de 16 blocos do centro (e um portão)
      const old = [];
      for (let x = v.x - 10; x <= v.x + 10; x++) { const y = v.y - 13; if (!World.inb(x, y)) continue; const k = World.idx(x, y); if (World.sgrid[k] >= 0 || !TINFO[World.tiles[k]].walk || World.isWater(World.tiles[k])) continue; World.obj[k] = 0; old.push(Urban.addCivic(x === v.x ? 'vgate' : 'vwall', x, y, vi)); }
      ok(old.length > 5, 'não montei a volta antiga: ' + old.length);
      const nG = old.filter(s => s.type === 'vgate').length, nW = old.length - nG, f0 = NpcWorks.fundOf(vi);
      Urban.E().cerca = 0; const n = VilaGov.undoOld();
      ok(n === old.length && old.every(s => s.removed), `a volta antiga não saiu toda: ${n} de ${old.length}`);
      ok(Math.abs(NpcWorks.fundOf(vi) - f0 - (nW * VG_WALL_COST + nG * VG_GATE_COST)) < 1, 'o que a muralha custou não voltou para o caixa');
      ok(/desfeitas/.test(msg), 'o governador não foi avisado: ' + msg);
      Urban.E().cerca = CERCA_V;
      Game.save(); await Game.load(3);
      ok(!World.structs.some(s => s && !s.removed && s.village === vi && (s.type === 'vwall' || s.type === 'vgate') && s.y === v.y - 13), 'a muralha antiga voltou depois de carregar');
      // a muralha nova: quadrado perfeito, um portão (da largura da estrada) só na estrada principal
      const R = VilaGov.ring(vi), b = R.box;
      ok(b.x1 - b.x0 === b.y1 - b.y0, 'a volta da vila não é um quadrado perfeito');
      ok(R.gates.length >= 1 && R.gates.length <= 2, 'portões na volta da vila: ' + R.gates.length);
      // o castelo também: quadrado perfeito
      const cb = VilaGov.castleBox(v.civ); ok(cb && cb.x1 - cb.x0 === cb.y1 - cb.y0, 'a volta do castelo não é um quadrado perfeito');
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
