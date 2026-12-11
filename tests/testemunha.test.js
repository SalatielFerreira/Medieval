// A testemunha do caso: visto num encontro, surge alguém da vila que viu; subornar (na conversa com a testemunha)
// ou combinar um álibi com o amante resolve; o álibi pode falhar (estoura na hora); sem nada, na virada o cônjuge sabe.
// Vale também para o cônjuge do amante casado (aí é guerra).
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const rnd = Math.random, fix = v => { Math.random = () => v; };
      const vfree = p => p.alive && p.sex !== P.sex && p.age >= 20 && p.age <= 40 && p.spouse === null && !p.kin && !p.dating && !p.capanga && p.rank !== 'ruler' && p.home.type === 'village' && People.residents(p.home.idx).length >= 6;
      const free = G.people.filter(vfree), [sp, a] = free;
      sp.aff = 90; sp.rom = 95; sp.dating = true; Inv.add('silver_ring', 1); People.propose(sp);
      a.aff = 80; a.rom = 80; a.trait = 'romantico'; fix(0); try { Lovers.ask(a); } finally { Math.random = rnd; }
      ok(a.lover, 'não virou amante');
      const see = () => { a.meetDay = -1; fix(0); try { Lovers.meet(a); } finally { Math.random = rnd; } return Lovers.threats(a)[0]; };
      // 1. suborno
      let t = see(); ok(t && G.people[t.w], 'visto no encontro, não surgiu testemunha');
      const w = G.people[t.w]; UI.showTalk(w.id);
      ok(UI.panel.querySelector('[data-op="aBribeW"]'), 'a conversa com a testemunha não oferece suborno');
      P.gold = 5000; const g0 = P.gold, cost = Lovers.bribeCost(w); UI.talkAct({ id: w.id, op: 'aBribeW' });
      ok(!Lovers.threats(a).length && P.gold === g0 - cost, 'o suborno não calou a testemunha (ou não cobrou)');
      Lovers.settle(true); ok(sp.knowsLover === undefined, 'subornada, a testemunha contou mesmo assim');
      // 2. álibi que dá certo
      t = see(); UI.showTalk(a.id); ok(UI.panel.querySelector('[data-op="aAlibi"]'), 'a conversa com o amante não oferece álibi');
      fix(0); try { UI.talkAct({ id: a.id, op: 'aAlibi' }); } finally { Math.random = rnd; }
      ok(!Lovers.threats(a).length && sp.knowsLover === undefined, 'o álibi bom não resolveu');
      // 3. álibi que falha: estoura na hora
      t = see(); fix(0.99); try { Lovers.alibi(a); } finally { Math.random = rnd; }
      ok(!Lovers.threats(a).length && sp.knowsLover === a.id, 'o álibi que falhou não revelou o caso');
      // 4. sem fazer nada: na virada o cônjuge sabe
      sp.knowsLover = undefined; sp.rom = 90; t = see(); ok(t && t.until === G.day + 1, 'a testemunha não dá até o mês que vem');
      Lovers.settle(); ok(sp.knowsLover === undefined, 'estourou antes do prazo');
      G.day++; Lovers.settle(); ok(sp.knowsLover === a.id, 'sem suborno nem álibi, o cônjuge não ficou sabendo na virada');
      // 5. o cônjuge do amante casado: a testemunha conta e é guerra
      const m = G.people.find(q => q.alive && q.sex !== P.sex && q.age >= 20 && q.age <= 40 && typeof q.spouse === 'number' && G.people[q.spouse] && G.people[q.spouse].alive && !q.kin && !q.lover && q.home.type === 'village' && Families.of(G.people[q.spouse]) && People.residents(q.home.idx).length >= 6);
      if (m) {
        const ms = G.people[m.spouse]; m.aff = 80; m.rom = 90; m.trait = 'romantico'; fix(0); try { Lovers.ask(m); } finally { Math.random = rnd; }
        ok(m.lover, 'não virou amante (casada)');
        const n0 = Lovers.threats(m).length; Lovers.seen(m, 'cuck'); ok(Lovers.threats(m).some(x => x.kind === 'cuck') && !ms.cuckold && n0 === 0, 'não surgiu testemunha contra o casado');
        Lovers.settle(true); ok(ms.cuckold && Court.isEnemy(Families.of(ms)), 'a testemunha contou e não houve guerra');
      }
      UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
