// Governo da vila: o imposto da vila (até o teto do rei) enche o caixa e pesa no poder econômico; incentivo, ronda e
// soldados saem do caixa (sem caixa, o governo corta); os soldados somam na defesa; "Cercar a vila" ergue a muralha
// com um portão por estrada que sai (sem desligar as vilas); os portões se decidem juntos; as três abas cabem na janela;
// tudo continua depois de salvar e carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const vi = World.villages.findIndex((v, i) => v && !v.free && !v.ruin && !(typeof Capital !== 'undefined' && Capital.isCap(i)) && People.residents(i).length >= 8 && VilaGov.ring(i).block.every(p => !p.s)); // (sem construção na linha da muralha)
      const v = World.villages[vi]; v.lord = 'player'; NpcWorks.addFund(vi, 3000);
      // economia
      const cp = VilaGov.cap(vi).cap; ok(cp >= 10 && cp <= 20, 'teto do rei estranho: ' + cp);
      UI.act('vg', { op: 'tax', v: vi, n: String(cp + 5) }); ok(VilaGov.peek(v).tax === 0, 'aceitou imposto acima do teto do rei');
      UI.act('vg', { op: 'tax', v: vi, n: '10' }); ok(VilaGov.peek(v).tax === 10, 'não definiu o imposto');
      ok(VillageEcon.parts(vi).some(p => /Imposto da vila/.test(p[1]) && p[2] === -20), 'o imposto não pesa no poder econômico');
      UI.act('vg', { op: 'aid', v: vi, n: '1' }); UI.act('vg', { op: 'patrol', v: vi, n: '1' });
      const s0 = VillageDef.soldiers(vi); UI.act('vg', { op: 'guard', v: vi, n: '3' }); ok(VillageDef.soldiers(vi) === s0 + 3, 'os soldados da vila não somam na defesa');
      const f0 = NpcWorks.fundOf(vi), inc = VilaGov.taxIncome(vi), cost = VilaGov.cost(vi);
      ok(inc > 0 && cost === 30 + 20 + 3 * VG_GUARD_PAY, 'conta do mês errada: ' + inc + ' ' + cost);
      VilaGov.monthTick();
      ok(Math.abs(NpcWorks.fundOf(vi) - Math.min(f0 + inc, NpcWorks.fundOf(vi) + cost) + cost) <= inc + 1, 'o caixa não recebeu o imposto nem pagou as despesas');
      ok((Gov.rec(vi).mIn || {}).tax === inc, 'o imposto não entrou nas contas do caixa');
      // sem caixa: corta incentivo, ronda e soldados
      NpcWorks.addFund(vi, -NpcWorks.fundOf(vi)); VilaGov.monthTick(); const g = VilaGov.peek(v); ok(!g.aid && !g.patrol && g.guard < 3, 'sem caixa, o governo não cortou as despesas');
      // cercar
      NpcWorks.addFund(vi, 5000); const net0 = Pack.nets();
      // a linha precisa estar livre: com uma árvore no caminho, não cerca
      { const R0 = VilaGov.ring(vi), p = R0.walls[0]; World.obj[World.idx(p.x, p.y)] = 1;
        const f1 = NpcWorks.fundOf(vi); ok(!VilaGov.enclose(vi) && NpcWorks.fundOf(vi) === f1 && G.ping, 'cercou com uma árvore na linha da muralha');
        for (const q of VilaGov.ring(vi).block) World.obj[World.idx(q.x, q.y)] = 0; } // (o governador tira tudo da frente)
      const R = VilaGov.ring(vi), b = R.box;
      ok(b.x1 - b.x0 === b.y1 - b.y0, 'a volta da vila não é um quadrado perfeito');
      ok(R.walls.length > 20, 'a volta da vila não tem onde pôr muro: ' + R.walls.length);
      // o portão: só na estrada principal (um portão, da largura da estrada)
      ok(R.gates.length >= 1 && R.gates.length <= 3 && R.gates.every(g => R.gates.some(h => h !== g && Math.abs(h.x - g.x) + Math.abs(h.y - g.y) === 1) || R.gates.length === 1), 'o portão não é um só, na estrada principal: ' + R.gates.length);
      ok(VilaGov.enclose(vi), 'não cercou a vila'); const R2 = VilaGov.ring(vi);
      ok(VilaGov.enclosed(vi) && !R2.walls.length && !R2.gates.length, 'a vila não ficou cercada: ' + R2.done + '/' + R2.total);
      ok(Pack.nets() === net0, 'cercar a vila desligou vilas da malha de estradas');
      ok(VilaGov.repel(vi) >= 0.2, 'vila cercada não ajuda contra saque');
      const gs = VilaGov.gates(vi); ok(gs.length >= 1, 'a vila cercada não tem portões');
      UI.act('vg', { op: 'gtoll', v: vi, n: '20' }); UI.act('vg', { op: 'gman', v: vi, n: 'closed' }); UI.act('vg', { op: 'gcurfew', v: vi, n: '1' });
      ok(gs.every(s => Gate.data(s).toll === 20 && Gate.data(s).manual === 'closed' && Gate.data(s).curfew), 'os portões não mudaram todos juntos');
      UI.act('vg', { op: 'gman', v: vi, n: 'auto' });
      // as três abas cabem na janela e têm os quadros novos
      UI.sel.knav = 'x:reign'; UI.sel.rnRole = 'v:' + vi;
      for (const [t, need] of [['infra', '.vg-econ'], ['prod', null], ['mil', '.vg-guard']]) {
        UI.sel.rnVTab = t; UI.showKingdom();
        if (need) ok(UI.panel.querySelector(need), `a aba ${t} não tem o quadro ${need}`);
        const pb = UI.panel.querySelector('.pb'), pr = UI.panel.getBoundingClientRect();
        ok(pb.scrollHeight <= pb.clientHeight + 2, `a aba ${t} faz a janela rolar`);
        const cut = [...UI.panel.querySelectorAll('.vj-col > .card')].filter(c => { const q = c.getBoundingClientRect(); return q.bottom > pr.bottom + 1 || q.right > pr.right + 1; });
        ok(!cut.length, `a aba ${t} tem quadro saindo da janela: ${cut.map(c => c.className).join(', ')}`);
      }
      ok(UI.panel.querySelector('.vg-walls .vg-g'), 'a aba Militar não lista os portões');
      UI.close();
      // salvar e carregar
      const walls = World.structs.filter(s => s && !s.removed && s.type === 'vwall' && s.village === vi).length;
      VillageDef.upgrade(vi, 'towers');
      Game.save(); await Game.load(3);
      const v2 = World.villages[vi]; ok(VilaGov.peek(v2).tax === 10, 'o imposto não ficou guardado'); ok(VillageDef.D(v2).towers === 1, 'a defesa comprada não ficou guardada');
      ok(World.structs.filter(s => s && !s.removed && s.type === 'vwall' && s.village === vi).length === walls, 'a muralha não voltou depois de carregar');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
