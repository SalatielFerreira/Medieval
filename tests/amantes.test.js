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
      const free = G.people.filter(p => p.alive && p.sex !== P.sex && p.age >= 20 && p.age <= 40 && p.spouse === null && !p.kin && !p.dating && !p.capanga && p.rank !== 'ruler' && p.home.type === 'village');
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
      ok(Lovers.threats(a).length === 1 && sp.knowsLover === undefined, 'visto no encontro, o cônjuge soube na hora (devia surgir uma testemunha)');
      Lovers.settle(true); // ninguém subornou nem combinou álibi: na virada o cônjuge fica sabendo
      ok(sp.knowsLover === a.id && sp.rom === sr - 30, 'o cônjuge não descobriu: ' + sp.rom);
      acts = []; Lifesim.acts(sp, acts); ok(acts.some(x => x[0] === 'aSorry'), 'o cônjuge que sabe não tem "Prometer largar os casos"');
      // prometer largar: termina os dois
      UI.talkAct({ id: sp.id, op: 'aSorry' });
      ok(!a.lover && !b.lover && sp.knowsLover === undefined && sp.spouse === 'player', 'prometer largar não terminou os casos');
      // descoberto com o casamento frio: divórcio
      a.aff = 80; a.rom = 80; fix(0); try { Lovers.ask(a); } finally { Math.random = rnd; }
      sp.rom = 25; a.meetDay = -1; fix(0); try { Lovers.meet(a); } finally { Math.random = rnd; } Lovers.settle(true);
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
    const s = await page.evaluate(id => { const a = G.people[id], b = G.people.find(p => p.alive && p.sex !== P.sex && p.age >= 20 && p.spouse === null && !p.kin && !p.dating && !p.lover && p !== a && p.home.type === 'village');
      b.aff = 80; b.rom = 90; b.trait = 'romantico'; const rnd = Math.random; Math.random = () => 0; try { Lovers.ask(b); } finally { Math.random = rnd; }
      Game.save(); return b.id; }, r.a);
    await page.evaluate(() => Game.load(3));
    const kept = await page.evaluate(id => G.people[id].lover === true && Lovers.list().some(p => p.id === id), s);
    if (!kept) fails.push('o caso sumiu ao carregar o jogo');
    // bastardos: a amante engravida, o bebê nasce na casa dela e pode ser reconhecido
    const bs = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; UI.msg = () => {}; UI.banner = () => {};
      const f = G.people.find(p => p.alive && p.sex === 'f' && p.age >= 18 && p.age <= 35 && p.spouse === null && !p.kin && !p.dating && !p.preg && p.home.type === 'village');
      f.lover = true; f.aff = 80; f.rom = 80;
      const rnd = Math.random; Math.random = () => 0; let note; try { note = Bastards.tryConceive(f); } finally { Math.random = rnd; }
      ok(f.preg && f.preg.bastard && f.preg.father === 'player' && note, 'a amante não engravidou');
      const acts0 = []; ok(Lifesim.chips(f).some(c => /Grávida de você/.test(c)), 'falta a etiqueta "grávida de você"');
      f.preg.due = G.day; const n0 = G.people.length; Birth.monthTick();
      const c = G.people.slice(n0).find(q => (q.parents || []).includes('player') && q.parents.includes(f.id));
      ok(c && c.bastard && !c.kin && c.surname === f.surname && !f.preg && f.children.includes(c.id), 'o bastardo não nasceu na casa da amante');
      if (c) {
        ok(/bastard/.test(People.relation(c).text), 'o rótulo não diz bastardo: ' + People.relation(c).text);
        const acts = []; Lifesim.acts(c, acts); ok(acts.some(x => x[0] === 'aRecog'), 'a conversa com o bastardo não tem "Reconhecer"');
        UI.talkAct({ id: c.id, op: 'aRecog' });
        ok(c.kin === 'child' && c.surname === G.surname && c.home.type === 'player' && c.fam === G.playerFam, 'reconhecer não pôs a criança na família');
        acts.length = 0; Lifesim.acts(c, acts); ok(!acts.some(x => x[0] === 'aRecog'), 'reconhecido ainda oferece reconhecer');
      }
      UI.close(); return bad;
    });
    fails.push(...bs);
    if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  // a heroína grávida do amante: o bebê nasce com ela, e o pai é o amante (não o marido)
  const g = await open({ width: 1366, height: 720, hero: { sex: 'f', name: 'Teste', hair: '#5a3a1a' } });
  try {
    const r2 = await g.page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; UI.msg = () => {}; UI.banner = () => {};
      const free = G.people.filter(p => p.alive && p.sex === 'm' && p.age >= 20 && p.age <= 40 && p.spouse === null && !p.kin && !p.dating && p.home.type === 'village');
      const [sp, lv] = free; sp.aff = 90; sp.rom = 95; sp.dating = true; Inv.add('silver_ring', 1); People.propose(sp);
      lv.lover = true; lv.aff = 80; lv.rom = 80;
      const rnd = Math.random; Math.random = () => 0; try { Bastards.tryConceive(lv); } finally { Math.random = rnd; }
      ok(G.family.dueDay && G.family.bastardOf === lv.id, 'a heroína não engravidou do amante');
      Math.random = () => 0.99; try { Game.birth('Teo', 'm'); } finally { Math.random = rnd; }
      const c = G.people.find(q => q.name === 'Teo' && (q.parents || []).includes('player'));
      ok(c && c.parents.includes(lv.id) && !c.parents.includes(sp.id) && c.bastard && c.kin === 'child' && !sp.children.includes(c.id) && lv.children.includes(c.id), 'o pai do bebê não é o amante');
      ok(G.family.bastardOf === undefined, 'a marca do amante ficou para o próximo bebê');
      return bad;
    });
    fails.push(...r2);
    if (g.errors.length) fails.push('erros no console (heroína): ' + g.errors.slice(0, 3).join(' | '));
  } finally { await g.close(); }
  return fails;
};
