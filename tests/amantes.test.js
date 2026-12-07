// Amantes: casado, o herói propõe um caso a alguém solteiro (amizade e romance 50+); o amante ganha "Encontro às
// escondidas" e "Terminar o caso"; ser descoberto tira romance do cônjuge, que pode pedir o divórcio; prometer largar
// os casos termina todos; amante esquecido termina sozinho; o caso sobrevive a salvar e carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const rnd = Math.random, fix = v => { Math.random = () => v; };
      const free = G.people.filter(p => p.alive && p.age >= 20 && p.age <= 40 && p.spouse === null && !p.kin && !p.dating && !p.capanga && p.rank !== 'ruler' && p.home.type === 'village');
      const [sp, a, b] = free;
      // casar com sp
      sp.aff = 90; sp.rom = 95; sp.dating = true; Inv.add('silver_ring', 1); People.propose(sp);
      ok(sp.spouse === 'player' && Lovers.partner() === sp, 'não casou');
      // a conversa troca "Pedir em namoro" por "Propor um caso"
      a.aff = 80; a.rom = 80; a.trait = 'romantico';
      let acts = []; Lifesim.acts(a, acts); UI.showTalk(a.id);
      const btn = UI.panel.querySelector('[data-op="aCase"]');
      ok(btn && !UI.panel.querySelector('[data-op="date"]'), 'a conversa não mostra "Propor um caso" no lugar do namoro');
      ok(btn && btn.closest('.tk2-g.g-heart'), '"Propor um caso" fora do grupo Coração');
      // aceitar (sem ser descoberto)
      fix(0); try { UI.talkAct({ id: a.id, op: 'aCase' }); } finally { Math.random = rnd; }
      ok(a.lover && sp.knowsLover === undefined, 'não virou amante');
      ok(People.relation(a).text.includes('amante'), 'o rótulo não diz amante: ' + People.relation(a).text);
      UI.showTalk(a.id); ok(UI.panel.querySelector('[data-op="aMeet"]') && UI.panel.querySelector('[data-op="aEnd"]'), 'o amante não tem encontro e terminar');
      ok(!UI.panel.querySelector('[data-op="date"]'), 'casado, a conversa com o amante ainda oferece namoro');
      // encontro sem ser visto
      a.meetDay = -1; const r0 = a.rom; fix(0.99); try { UI.talkAct({ id: a.id, op: 'aMeet' }); } finally { Math.random = rnd; }
      ok(a.rom > r0 && sp.knowsLover === undefined, 'o encontro não subiu o romance (ou foi descoberto)');
      // dois amantes ao mesmo tempo
      b.aff = 80; b.rom = 80; b.trait = 'romantico'; fix(0); try { Lovers.ask(b); } finally { Math.random = rnd; }
      ok(b.lover && Lovers.list().length === 2, 'não dá para ter dois amantes');
      // descoberto num encontro: o cônjuge perde romance e sabe
      a.meetDay = -1; const sr = sp.rom; fix(0); try { Lovers.meet(a); } finally { Math.random = rnd; }
      ok(sp.knowsLover === a.id && sp.rom === sr - 30, 'o cônjuge não descobriu: ' + sp.rom);
      acts = []; Lifesim.acts(sp, acts); ok(acts.some(x => x[0] === 'aSorry'), 'o cônjuge que sabe não tem "Prometer largar os casos"');
      // prometer largar: termina os dois
      UI.talkAct({ id: sp.id, op: 'aSorry' });
      ok(!a.lover && !b.lover && sp.knowsLover === undefined && sp.spouse === 'player', 'prometer largar não terminou os casos');
      // descoberto com o casamento frio: divórcio
      a.aff = 80; a.rom = 80; fix(0); try { Lovers.ask(a); } finally { Math.random = rnd; }
      sp.rom = 25; a.meetDay = -1; fix(0); try { Lovers.meet(a); } finally { Math.random = rnd; }
      ok(sp.spouse !== 'player' && !G.family.spouse, 'o cônjuge traído com o casamento frio não pediu o divórcio');
      // sem ninguém: o amante pode virar namoro
      ok(!Lovers.canAsk(b), 'sem cônjuge ainda oferece caso');
      a.aff = 80; a.rom = 80; People.date(a); ok(a.dating && !a.lover, 'o amante não virou namoro');
      // amante esquecido termina sozinho
      People.breakUp(a); b.aff = 80; b.rom = 80; b.dating = false; a.aff = 80; a.rom = 80; a.dating = true;
      fix(0); try { Lovers.ask(b); } finally { Math.random = rnd; }
      ok(b.lover, 'namorando, não deu para ter amante');
      b.rom = 32; b.meetDay = G.day - 40; fix(0.99); try { Lovers.monthTick(); } finally { Math.random = rnd; }
      ok(!b.lover, 'o amante esquecido não terminou o caso');
      UI.close();
      return { bad, a: a.id };
    });
    fails.push(...r.bad);
    // salvar e carregar mantém o caso
    const s = await page.evaluate(id => { const a = G.people[id], b = G.people.find(p => p.alive && p.age >= 20 && p.spouse === null && !p.kin && !p.dating && !p.lover && p !== a && p.home.type === 'village');
      b.aff = 80; b.rom = 90; b.trait = 'romantico'; const rnd = Math.random; Math.random = () => 0; try { Lovers.ask(b); } finally { Math.random = rnd; }
      Game.save(); return b.id; }, r.a);
    await page.evaluate(() => Game.load(3));
    const kept = await page.evaluate(id => G.people[id].lover === true && Lovers.list().some(p => p.id === id), s);
    if (!kept) fails.push('o caso sumiu ao carregar o jogo');
    if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  return fails;
};
