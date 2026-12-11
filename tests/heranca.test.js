// ⚰️ A herança: todo o dinheiro (bolsa, banco, aplicações, ações, fundo, poupança) é dividido entre os filhos; itens,
// casas e negócios ficam com o escolhido; e você vive a vida dele: nível, ofício (cavaleiro → patente), título, cargo
// na corte, governo da vila, cidadania, cônjuge e filhos. O que era só do herói que morreu acaba com ele.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.banner = () => {}; Dialog.autoYes = true; P.god = true; P.level = 30;
      Families.ensurePlayer();
      Game.birth('Ana', 'f'); Game.birth('Beto', 'm');
      const kids = G.people.filter(p => p.kin === 'child'), ana = kids.find(p => p.name === 'Ana'), beto = kids.find(p => p.name === 'Beto');
      ana.age = 19; beto.age = 26; beto.prof = 'knight'; ana.rank = beto.rank = 'peasant';
      Grown.monthTick();
      // a vida do Beto: cavaleiro de um reino com rei, Conde, conselheiro do rei, governador de uma vila, casado, com um filho
      const civ = G.civs.find(c => c && !c.dead && c.ruler !== 'player' && c.rulerId != null && World.villages.filter(v => v && !v.free && !v.ruin && v.civ === c.id).length >= 2);
      const vs = World.villages.map((v, i) => i).filter(i => { const v = World.villages[i]; return v && !v.free && !v.ruin && v.civ === civ.id; });
      const vBeto = vs[0], vOld = vs[1];
      beto.home = { type: 'village', idx: vBeto }; beto.civ = civ.id; beto.rank = 'knight'; beto.nt = 2; beto.ntCiv = civ.id; beto.purse = 300;
      World.villages[vBeto].chief = beto.id; World.villages[vBeto].lord = undefined;
      const cc = Politics.circle(civ.id); cc.advisor = beto.id;
      const w = People.create({ name: 'Clara', sex: 'f', age: 24, rank: 'peasant', civ: civ.id, home: { type: 'village', idx: vBeto } });
      People.marry(beto, w); const neto = People.child(w, beto, {}); neto.age = 3;
      // a vida do herói que morre: governador de outra vila do reino, um título e um cargo na corte de outro reino
      World.villages[vOld].lord = 'player'; G.titles = { [civ.id]: 1 }; Court.syncPrincipal();
      const civ2 = G.civs.find(c => c && !c.dead && c.ruler !== 'player' && c.id !== civ.id); G.courtier = { civ: civ2.id, office: 'general', since: 0, lastVisit: 0, audience: -99 };
      // o dinheiro: 1000 na bolsa, 2000 no banco, 500 aplicados, ações e a poupança
      P.gold = 10000; const ci = G.civs.find(c => c.ruler === 'npc').id;
      Bank.deposit(ci, 2000); Bank.B().terms.push({ ci, n: 500, m: 6, r: 0.05, due: G.day + 6, day: G.day });
      const sid = Object.keys(Bolsa.X().mkt)[0]; Bolsa.X().own[sid] = 3; const stock = 3 * Bolsa.price(sid);
      Fin.D().save = 400; P.gold = 1000;
      const total = 1000 + 2000 + 500 + stock + 400;
      // a escolha mostra a vida de cada filho
      UI.showGameOver('em combate');
      const life = document.querySelector(`#gameover button[data-id="${beto.id}"] .go-life`);
      ok(life && /Nível/.test(life.textContent) && /Governador/.test(life.textContent) && /Clara/.test(life.textContent), 'a escolha do herdeiro não mostra a vida do filho');
      const lvl = Heranca.level(beto);
      Inv.add('iron_bar', 3); const bars = Inv.count('iron_bar');
      Game.continueAs(beto.id); UI.close();
      const share = Math.floor(total / 2);
      ok(P.gold === share + 300, `o dinheiro não foi dividido por igual (tem ${P.gold}, esperado ${share + 300})`);
      ok(ana.purse >= share, 'a irmã não recebeu a parte dela');
      ok(Bank.totalAcc() === 0 && !Bank.B().terms.length && !Object.keys(Bolsa.X().own).length && Fin.D().save === 0, 'sobrou dinheiro investido fora da divisão');
      ok(Inv.count('iron_bar') === bars, 'os itens da mochila não ficaram com o herdeiro');
      ok(P.level === lvl && lvl < 30, `o nível não é o do filho (${P.level}, dele ${lvl})`);
      ok(Court.levelIn(civ.id) === 2, 'o título de Conde do filho não passou para você');
      ok(G.courtier && G.courtier.civ === civ.id && G.courtier.office === 'advisor', 'o cargo na corte do filho não passou para você');
      ok(!Object.values(Politics.circle(civ.id)).includes(beto.id), 'o filho continua na corte como morador');
      ok(World.villages[vBeto].lord === 'player', 'o governo da vila do filho não passou para você');
      ok(World.villages[vOld].lord !== 'player', 'o governo da vila do herói morto continuou');
      ok(Cid.get() === civ.id, 'a cidadania não é a do reino do filho');
      ok(G.family.spouse === w.id && w.spouse === 'player', 'a esposa do filho não é a sua');
      ok(neto.kin === 'child' && neto.parents.includes('player'), 'o filho do filho não virou seu filho');
      ok(ana.kin === 'sibling', 'a irmã não virou sua irmã');
      ok(G.name === 'Beto', 'o nome não é o do filho');
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
