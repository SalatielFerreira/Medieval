// Casos com gente casada: o romance com quem é casado(a) vira "encanto"; com amizade 50+ e encanto 70+ sai o caso
// (sem o herói precisar ter alguém), sem "Pedir em namoro"; o caso não acaba por ela(e) ser casada(o); o cônjuge
// traído que descobre faz a casa dele(a) ir à guerra contra você — menos o amante; com tudo no máximo o amante
// larga o cônjuge e fica com você. Vale para herói e heroína.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const rnd = Math.random, fix = v => { Math.random = () => v; };
      const run = (sex) => {
        P.sex = sex;
        const p = G.people.find(q => q.alive && q.sex !== sex && q.age >= 20 && q.age <= 40 && typeof q.spouse === 'number' && G.people[q.spouse] && G.people[q.spouse].alive && !q.kin && !q.lover && q.rank !== 'ruler' && q.home.type === 'village' && Families.of(G.people[q.spouse]));
        if (!p) { bad.push(`${sex}: ninguém casado para testar`); return; }
        const sp = G.people[p.spouse], tag = sex === 'm' ? 'herói' : 'heroína';
        ok(!Lovers.partner(), `${tag}: começou com alguém`);
        // o encanto sobe com a paquera
        p.aff = 60; p.rom = 0; p.flirtDay = -1; fix(0); try { People.flirt(p); } finally { Math.random = rnd; }
        ok(p.rom > 0, `${tag}: paquerar quem é casado não sobe o encanto`);
        UI.showTalk(p.id);
        ok(!UI.panel.querySelector('[data-op="date"]'), `${tag}: casado(a) ainda oferece namoro`);
        ok([...UI.panel.querySelectorAll('.tk2 .rbar > span')].some(s => s.textContent === 'Encanto'), `${tag}: a barra não se chama Encanto`);
        // encanto baixo: recusa sem dar o caso
        p.rom = 60; fix(0); try { Lovers.ask(p); } finally { Math.random = rnd; }
        ok(!p.lover, `${tag}: encanto 60 já deu caso`);
        p.rom = 80; p.trait = 'romantico'; fix(0); try { UI.talkAct({ id: p.id, op: 'aCase' }); } finally { Math.random = rnd; }
        ok(p.lover && p.spouse === sp.id, `${tag}: não virou amante (ou deixou de ser casado)`);
        ok(People.relation(p).text.includes('amante'), `${tag}: o rótulo não diz amante`);
        // o mês não termina o caso por ser casado(a)
        p.meetDay = G.day; fix(0.99); try { Lovers.monthTick(); } finally { Math.random = rnd; }
        ok(p.lover, `${tag}: o mês terminou o caso com quem é casado`);
        // encontro sem ser descoberto (raro): nada acontece
        p.meetDay = -1; fix(0.5); try { Lovers.meet(p); } finally { Math.random = rnd; }
        ok(!sp.cuckold, `${tag}: com 50% de sorte o cônjuge já descobriu (devia ser raro)`);
        // o cônjuge descobre: a casa dele(a) em guerra, menos o amante
        const affP = p.aff; Lovers.cuckold(p, 'encontro');
        const f = Families.of(sp);
        ok(sp.cuckold && Court.isEnemy(f), `${tag}: a casa do cônjuge traído não foi à guerra`);
        ok(Court.enemyPerson(sp) && !Court.enemyPerson(p), `${tag}: o amante também virou inimigo`);
        ok(p.aff === affP && p.lover, `${tag}: o amante perdeu amizade ou o caso com a guerra`);
        // convencer a largar: precisa de tudo no máximo
        UI.showTalk(p.id); ok(UI.panel.querySelector('[data-op="aLeave"]'), `${tag}: sem "Convencer a largar"`);
        p.aff = 80; p.rom = 100; let x = Lovers.leave(p);
        ok(p.spouse === sp.id && /90\+/.test(x.note), `${tag}: largou o cônjuge sem amizade 90`);
        p.aff = 95; p.leaveDay = -1; fix(0); try { x = UI.talkAct({ id: p.id, op: 'aLeave' }); } finally { Math.random = rnd; }
        ok(p.spouse === null && sp.spouse === null, `${tag}: não se separou`);
        ok(p.dating && !p.lover && Lovers.partner() === p, `${tag}: sem ninguém, não passou a namorar você`);
        // limpa para o outro sexo
        People.breakUp(p); p.dating = false; p.lover = false;
        const pf = Families.ensurePlayer(); pf.enemies = []; if (f) f.warOn = null; G.assassins = 0;
      };
      run('m'); run('f'); P.sex = 'm';
      UI.close();
      return { bad };
    });
    fails.push(...r.bad);
  } finally { await close(); }
  if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
