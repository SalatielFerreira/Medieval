// O porto é fixo e vem com o reino: todo reino do começo tem um (e só um), na costa mais perto do castelo, no próprio
// continente e com o mar logo abaixo; ele não aparece na janela de Construir, não é demolido nem mudado de lugar, e o
// porto erguido à mão num jogo antigo sai ao carregar. A aba Zarpar leva a todos os outros reinos.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const sea = (G.terrain || 0) >= 15 ? World.oceanMask() : null;
      for (let ci = 0; ci < CIV_DEFS.length; ci++) {
        const cp = World.capitals[ci]; if (!cp) continue;
        const L = Ports.list().filter(s => s.owner === ci);
        ok(L.length === 1, `${CIV_DEFS[ci].name} tem ${L.length} portos`); if (L.length !== 1) continue;
        const s = L[0]; let water = 0;
        for (let i = s.x - 1; i <= s.x + 4; i++) { const k = World.idx(i, s.y + 3); if (World.isWater(World.tiles[k]) && (!sea || sea[k])) water++; }
        ok(water >= 4, `o porto de ${CIV_DEFS[ci].name} não tem o mar logo abaixo`);
        ok(World.sameIsle(s.x, s.y, cp.x, cp.y), `o porto de ${CIV_DEFS[ci].name} está em outro continente`);
      }
      // Zarpar: de um porto, todos os outros reinos
      const A = Ports.of(0); if (!A) return bad;
      ok(Sea.dests(A).filter(d => d.kind === 'port').length === CIV_DEFS.length - 1, 'Zarpar não leva a todos os outros reinos');
      // a janela de Construir não tem o porto (nem em Obras nas vilas), e o porto não sai do lugar
      Game.becomeRuler(0, 'teste'); UI.showBuild();
      ok((UI.buildCats || []).length && !UI.buildCats.some(c => c[3].includes('c:port')), 'o porto ainda aparece na janela de Construir');
      UI.close();
      ok(/não pode ser mudado de lugar nem demolido/.test(Urban.movable(A) || ''), 'o porto pode ser demolido ou mudado de lugar');
      // jogo antigo com um porto erguido à mão (e o do reino demolido): ao carregar, o erguido sai e o do reino fica
      const E = Urban.E(); E.added.push({ type: 'port', x: A.x + 30, y: A.y, village: 0 }); E.removed.push(A.okey);
      Game.save(); await Game.load(G.slot || 1);
      ok(!Urban.E().added.some(a => a.type === 'port'), 'o porto erguido à mão continuou no jogo antigo');
      ok(Ports.list().filter(s => s.owner === 0).length === 1 && Ports.of(0).okey === A.okey, 'o porto do reino saiu ou mudou depois de carregar');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
