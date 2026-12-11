// Governador: muralha e portão em qualquer lugar do reino da vila que você governa, mesmo perto de outra vila do mesmo
// reino; o portão erguido ali continua seu (você configura e o pedágio vai para o caixa da sua vila). Em outro reino,
// perto de uma vila alheia, continua proibido.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const V = World.villages, by = {};
      V.forEach((v, vi) => { if (v && !v.ruin && !v.free && v.civ >= 0) (by[v.civ] = by[v.civ] || []).push(vi); });
      const civ = +Object.keys(by).find(c => by[c].length >= 2 && G.civs[c].ruler !== 'player');
      ok(civ >= 0, 'nenhum reino com duas vilas'); if (!(civ >= 0)) return bad;
      const [a, b] = by[civ]; V[a].lord = 'player'; V[b].lord = null;
      // um chão livre perto da vila B (dentro do reino), sem estrada nem construção
      const free = (vi, want) => { const v = V[vi]; for (let r = 4; r < GATE_REACH; r++) for (let dx = -r; dx <= r; dx++) for (const dy of [-r, r]) { const x = v.x + dx, y = v.y + dy; if (!World.inb(x, y)) continue; const i = World.idx(x, y), t = World.tiles[i]; if (!TINFO[t].walk || World.isWater(t) || t === T.ROAD || t === T.BRIDGE || World.blocker(i)) continue; if (World.terr[i] !== want) continue; World.obj[i] = 0; return { x, y }; } return null; };
      P.x = V[a].x * TILE; P.y = V[a].y * TILE;
      const p = free(b, civ); ok(p, 'sem chão livre perto da vila B');
      if (p) {
        ok(Gate.realmVillage(p.x, p.y) === a, 'o lugar perto da vila B não conta como do reino da sua vila: ' + Gate.realmVillage(p.x, p.y));
        ok(Gate.wallErr(p.x, p.y) === null, 'não deixou erguer muralha perto da outra vila do reino: ' + Gate.wallErr(p.x, p.y));
        ok(Gate.wallAuthErr(p.x, p.y) === null, 'o muro de pedra também é barrado perto da outra vila: ' + Gate.wallAuthErr(p.x, p.y));
        Inv.add('stone', 20); ok(Gate.buildWall(p.x, p.y, true), 'não ergueu o trecho de muralha');
        const w = World.blocker(World.idx(p.x, p.y)); ok(w && w.type === 'vwall' && w.village === a, 'a muralha não ficou com a sua vila: ' + (w && w.village));
        // portão ao lado do trecho: fica seu, mesmo perto da vila B
        const g = { x: p.x + 1, y: p.y }; const gi = World.idx(g.x, g.y);
        if (World.inb(g.x, g.y) && !World.blocker(gi) && TINFO[World.tiles[gi]].walk && !World.isWater(World.tiles[gi])) {
          World.obj[gi] = 0; const s = Urban.addCivic('vgate', g.x, g.y, Gate.realmVillage(g.x, g.y));
          ok(Gate.homeVillage(s) === a, 'o portão perto da vila B passou a ser da vila B: ' + Gate.homeVillage(s));
          ok(Gate.canConfig(s), 'você não configura o portão que pôs no seu reino');
        }
      }
      // em outro reino, perto de uma vila alheia: proibido
      const civ2 = +Object.keys(by).find(c => +c !== civ && G.civs[c].ruler !== 'player' && by[c].every(vi => V[vi].lord !== 'player'));
      if (civ2 >= 0) { const q = free(by[civ2][0], civ2); if (q) { ok(Gate.realmVillage(q.x, q.y) < 0, 'o reino vizinho contou como seu'); ok(Gate.wallErr(q.x, q.y), 'deixou erguer muralha na vila de outro reino'); } }
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
