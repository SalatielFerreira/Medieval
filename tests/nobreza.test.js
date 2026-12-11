// A nobreza viva: os chefes das casas mais influentes começam com títulos; o título passa ao filho mais velho; o rei
// promove quem o serve; casar com um nobre faz de você nobre consorte; o Duque ambicioso dá golpe (certo: vira rei;
// errado: executado); casas nobres casam os filhos; no seu reino você promove e rebaixa, e o Duque que não gosta de
// você arma complô.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const rnd = Math.random, fix = v => { Math.random = () => v; };
      Nobles.seed();
      const civs = G.civs.filter(c => c && !c.dead && c.ruler !== 'player');
      ok(civs.filter(c => Nobles.count(c.id, 4) >= 1).length >= Math.ceil(civs.length / 2), 'poucos reinos com Duque no começo');
      // 1. a patente do Duque com título, e o trono
      const B = civs.find(c => Nobles.count(c.id, 4) >= 1).id, d = Nobles.of(B).find(p => p.nt === 4);
      ok(Patente.of(d, B) === 4, 'o Duque com título não tem patente de Duque');
      ok(!/Duque|Duquesa/.test(Soc2.candWhy('k' + B, d) || ''), 'o Duque com título não serve de candidato ao trono');
      // 2. herança: o filho mais velho adulto
      const n = Nobles.of(B).find(p => (p.children || []).some(id => G.people[id] && G.people[id].alive && G.people[id].age >= 16 && Nobles.fit(G.people[id])))
        || (() => { const x = Nobles.of(B).find(p => p.nt < 4); const k = People.create({ name: 'Herdeiro', sex: 'm', age: 20, rank: 'peasant', civ: B, home: Object.assign({}, x.home), parents: [x.id] }); x.children.push(k.id); return x; })();
      const l = n.nt, heir = n.children.map(id => G.people[id]).filter(q => q && q.alive && q.age >= 16 && Nobles.fit(q)).sort((a, b) => b.age - a.age)[0];
      People.die(n, 'teste'); ok(Nobles.title(heir, B) >= l, 'o título não passou ao filho mais velho');
      // 3. promoção de quem serve
      const before = Nobles.of(B).length + Nobles.of(B).reduce((a, p) => a + p.nt, 0); const pr = Nobles.promote(B);
      ok(pr && Nobles.of(B).length + Nobles.of(B).reduce((a, p) => a + p.nt, 0) > before, 'o rei não promoveu ninguém');
      // 4. casar com um nobre: nobre consorte
      const f = Nobles.of(B).find(p => p.sex !== P.sex && p.spouse === null && p.age >= 18) || (() => { const x = People.create({ name: 'Nobre', sex: P.sex === 'm' ? 'f' : 'm', age: 25, rank: 'peasant', civ: B, home: { type: 'wild' } }); Nobles.grant(x, B, 2); return x; })();
      f.aff = 95; f.rom = 95; f.dating = true; Inv.add('silver_ring', 1); People.propose(f);
      ok(Patente.mine(B) === f.nt && /consorte/.test(Patente.myName(B)), 'casar com um nobre não fez de você nobre consorte: ' + Patente.myName(B));
      People.breakUp(f);
      // 5. golpe do Duque: dá certo
      const C = civs.find(c => c.id !== B && Nobles.count(c.id, 4) >= 1) || civs.find(c => c.id !== B);
      let dk = Nobles.of(C.id).find(p => p.nt === 4) || (() => { const x = People.create({ name: 'Duque', sex: 'm', age: 40, rank: 'peasant', civ: C.id, home: { type: 'wild' } }); Nobles.grant(x, C.id, 4); return x; })();
      C.happy = 20; C.garrison = 0; dk.amb = 90; fix(0); try { Nobles.coup(C, dk); } finally { Math.random = rnd; }
      ok(C.rulerId === dk.id && dk.rank === 'ruler', 'o golpe que deu certo não coroou o Duque');
      // dá errado: executado
      const E = civs.find(c => c.id !== B && c.id !== C.id);
      if (E) { const x = People.create({ name: 'Traidor', sex: 'm', age: 40, rank: 'peasant', civ: E.id, home: { type: 'wild' } }); Nobles.grant(x, E.id, 4); E.happy = 20; fix(0.99); try { Nobles.coup(E, x); } finally { Math.random = rnd; } ok(!x.alive && E.rulerId !== x.id, 'o golpe que falhou não executou o Duque'); }
      // 6. casamento nobre
      const mk = (nt, sex, kidSex) => { const a = People.create({ name: 'Pai', sex, age: 45, rank: 'peasant', civ: B, home: { type: 'wild' } }); a.fam = Families.create(Families.newSurname()).id; Nobles.grant(a, B, nt); const k = People.create({ name: 'Filho', sex: kidSex, age: 20, rank: 'peasant', civ: B, home: { type: 'wild' }, parents: [a.id] }); k.fam = a.fam; a.children.push(k.id); return k; };
      const k1 = mk(1, 'm', 'm'), k2 = mk(3, 'm', 'f'); const w = Nobles.wed(B);
      ok(w && k1.spouse !== null && (k1.spouse === k2.id || w[0].spouse === w[1].id), 'as casas nobres não casaram os filhos');
      // 7. o seu reino: promover, rebaixar e o complô do Duque
      const A = civs.find(c => c.id !== B && c.id !== C.id && (!E || c.id !== E.id)) || civs[civs.length - 1];
      Game.becomeRuler(A.id, 'teste.');
      UI.sel.knav = 'x:reign'; UI.sel.rnRole = 'k:' + A.id; UI.sel.rnTab = 'vassalos'; UI.showKingdom();
      ok(UI.panel.querySelector('.rn-nob [data-act="nobUp"]'), 'falta o quadro Nobreza do reino na aba Vilas e audiências');
      ok(UI.panel.querySelectorAll('.kpg.kpage').length === 1, 'a aba Vilas e audiências passou de uma página');
      const sv = Nobles.servants(A.id).find(p => Nobles.next(p, A.id) > 0) || (() => { const x = People.create({ name: 'Servo', sex: 'm', age: 30, rank: 'knight', civ: A.id, home: { type: 'castle', civ: A.id } }); return x; })();
      const t0 = Nobles.title(sv, A.id), a0 = sv.aff; UI.act('nobUp', { c: A.id, id: sv.id });
      ok(Nobles.title(sv, A.id) > t0 && sv.aff > a0, 'promover não deu título (ou não agradou)');
      UI.act('nobDown', { c: A.id, id: sv.id }); ok(Nobles.title(sv, A.id) < Nobles.next(sv, A.id) || Nobles.title(sv, A.id) === t0, 'rebaixar não tirou o título');
      const dd = People.create({ name: 'Ambicioso', sex: 'm', age: 40, rank: 'peasant', civ: A.id, home: { type: 'wild' } }); Nobles.grant(dd, A.id, 4); Court.traits(dd); dd.amb = 90; dd.aff = -20;
      fix(0); try { Nobles.coupTick(); } finally { Math.random = rnd; }
      ok(Reign.R().plots.some(p => p.pid === dd.id && p.kind === 'coup'), 'o Duque ambicioso do seu reino não armou complô');
      // 8. a casa real acompanha a coroa: a sua no reino que você tomou, a do novo rei depois do golpe
      ok(Families.get(G.playerFam).noble, 'a sua casa não virou casa real ao subir ao trono');
      ok(!Object.values(G.fams).some(f => f && f.noble && !f.player && G.civs.every(c => !c || c.dead || c.anarchy || c.ruler === 'player' || (G.people[c.rulerId] || {}).fam !== f.id)), 'ficou marcada como real uma casa que não reina');
      if (C.rulerId !== undefined && G.people[C.rulerId]) ok(Families.get(G.people[C.rulerId].fam) && Families.get(G.people[C.rulerId].fam).noble, 'a casa do Duque que tomou o trono não virou casa real');
      // 9. Títulos e corte: sendo rei, a escada vai até Rei e diz que você é Rei
      UI.sel.rnRole = 't'; UI.sel.crTab = 'titulos'; UI.showKingdom();
      const tt = UI.panel.querySelector('.cr-tit'); ok(tt && /Você é .*Rei de/.test(tt.textContent), 'a aba Títulos não diz que você é Rei');
      ok(tt && tt.querySelectorAll('.tladder .tstep').length === 7 && tt.querySelector('.tladder .tstep.cur') === tt.querySelectorAll('.tladder .tstep')[6], 'a escada dos títulos não vai até Rei (ou não marca Rei)');
      UI.close(); return bad;
    });
    fails.push(...r);
    // salvar e carregar mantém os títulos
    const kept = await page.evaluate(async () => { const p = Nobles.of(G.civs.find(c => c && Nobles.of(c.id).length).id)[0], id = p.id, nt = p.nt; Game.save(); await Game.load(3); return G.people[id].nt === nt && Nobles.S().seeded; });
    if (!kept) fails.push('os títulos sumiram ao carregar o jogo');
  } finally { await close(); }
  if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
