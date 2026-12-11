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
        // pelo menu Construir (Muro de Pedra e Paliçada), de perto: sem o 'só o rei de lá constrói aqui'
        P.x = (p.x + 0.5) * TILE; P.y = (p.y + 3.5) * TILE;
        for (const k of ['wall_stone', 'wall_wood']) { const e = Game.canBuild(k, p.x, p.y); ok(e === null || /caminho/.test(e), k + ' barrado perto da outra vila do reino: ' + e); }
        { const e = Urban.placeErr(CIVIC.vwall, p.x, p.y, null, true); ok(e === null, 'a muralha (governador) barrada pelo menu: ' + e); }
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
      // portão perto da vila B: nenhuma regra de autoridade barra (só falta pô-lo entre muros)
      { const v = V[b]; let rd = null; for (let r = 2; r < 12 && !rd; r++) for (let dx = -r; dx <= r && !rd; dx++) for (const dy of [-r, r]) { const x = v.x + dx, y = v.y + dy; if (World.inb(x, y) && World.tiles[World.idx(x, y)] === T.ROAD && !World.blocker(World.idx(x, y)) && World.terr[World.idx(x, y)] === civ) { rd = { x, y }; break; } }
        if (rd) { P.x = (rd.x + 3.5) * TILE; P.y = (rd.y + 3.5) * TILE; const e = Gate.placeErr(rd.x, rd.y); ok(!e || !/governa|rei de lá|Só o/.test(e), 'o portão perto da outra vila do reino foi barrado: ' + e); const e2 = Urban.placeErr(CIVIC.vgate, rd.x, rd.y, null, true); ok(!e2 || !/governa|rei de lá|Só o/.test(e2), 'o portão foi barrado pelo menu: ' + e2); } }
      // em outro reino, perto de uma vila alheia: proibido
      const civ2 = +Object.keys(by).find(c => +c !== civ && G.civs[c].ruler !== 'player' && by[c].every(vi => V[vi].lord !== 'player'));
      if (civ2 >= 0) { const q = free(by[civ2][0], civ2); if (q) { ok(Gate.realmVillage(q.x, q.y) < 0, 'o reino vizinho contou como seu'); ok(Gate.wallErr(q.x, q.y), 'deixou erguer muralha na vila de outro reino'); } }
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
