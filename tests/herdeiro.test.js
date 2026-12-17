// 🌳 Depois de assumir a vida de um filho: a Árvore da casa mostra os seus pais (o herói que morreu e o outro pai ou
// mãe), os irmãos (também o bastardo), os seus filhos (só os do filho escolhido), os sobrinhos e os netos — e os irmãos
// não aparecem mais como filhos. Se o filho era de uma sociedade secreta, você continua na dele (no grau que ele
// tinha) e não na do herói que morreu; se não era de nenhuma, fica a de antes.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      Families.ensurePlayer();
      const [k1, k2] = Object.keys(SECRET_SOC);
      Secret.S().joinOk = k1; KOrders.join(k1); Secret.S().joinOk = null;
      ok(KOrders.S().key === k1, 'o herói não entrou na primeira sociedade');
      const oldName = G.name;
      const mom = People.create({ name: 'Helena', sex: 'f', age: 40, rank: 'peasant', civ: -1, home: { type: 'player' } });
      G.family.spouse = mom.id; mom.spouse = 'player';
      Game.birth('Ana', 'f'); Game.birth('Beto', 'm');
      const ana = G.people.find(p => p.name === 'Ana' && p.kin === 'child'), beto = G.people.find(p => p.name === 'Beto' && p.kin === 'child');
      ana.age = 24; beto.age = 26;
      // um bastardo do herói (vira meio-irmão)
      const lover = People.create({ name: 'Rosa', sex: 'f', age: 35, rank: 'peasant', civ: -1, home: { type: 'wild' } });
      const bast = People.create({ name: 'Caio', sex: 'm', age: 15, rank: 'peasant', civ: -1, home: { type: 'wild' }, parents: ['player', lover.id] }); bast.bastard = true;
      // Ana casada com um filho (o sobrinho); Beto casado com um filho (que vira seu filho)
      const ga = People.create({ name: 'Rui', sex: 'm', age: 27, rank: 'peasant', civ: -1, home: { type: 'wild' } });
      People.marry(ga, ana); const sob = People.child(ana, ga, {}); sob.name = 'Sobrinho'; sob.age = 4;
      const gb = People.create({ name: 'Clara', sex: 'f', age: 24, rank: 'peasant', civ: -1, home: { type: 'wild' } });
      People.marry(beto, gb); const neto = People.child(gb, beto, {}); neto.name = 'Netinho'; neto.age = 5;
      // Beto é de outra sociedade, no 3º grau
      beto.ssoc = k2; beto.socRank = 2; beto.socRankK = k2;
      ok(Parentes.kids().map(p => p.name).sort().join() === 'Ana,Beto,Caio', 'antes da troca os filhos do herói não são Ana, Beto e Caio');
      UI.showGameOver('em combate');
      Game.continueAs(beto.id); UI.close();
      // a família
      const kids = Parentes.kids().map(p => p.name), sibs = Parentes.sibs().map(p => p.name), par = Parentes.parents();
      ok(kids.join() === 'Netinho', `os seus filhos não são só o filho do Beto (${kids.join()})`);
      ok(sibs.includes('Ana') && sibs.includes('Caio') && !sibs.includes('Beto'), `os irmãos não são Ana e Caio (${sibs.join()})`);
      ok(par.hero && par.hero.name === oldName && par.other === mom, 'os pais não são o herói que morreu e a mãe');
      ok(Parentes.childrenOf(Parentes.sibs()).includes(sob), 'o filho da Ana não aparece como sobrinho');
      const html = Arvore.html(''), tier = lab => { const d = document.createElement('div'); d.innerHTML = html; const t = [...d.querySelectorAll('.av-tier')].find(x => x.querySelector('.av-lab').textContent.startsWith(lab)); return t ? t.textContent : ''; };
      ok(tier('Pais').includes(oldName) && tier('Pais').includes('Helena'), 'a árvore não mostra os pais');
      ok(tier('Irmãos').includes('Ana') && tier('Irmãos').includes('Caio'), 'a árvore não mostra os irmãos');
      ok(tier('Filhos').includes('Netinho') && !tier('Filhos').includes('Ana') && !tier('Filhos').includes('Caio'), 'a árvore ainda mostra os irmãos como filhos');
      ok(tier('Sobrinhos').includes('Sobrinho'), 'a árvore não mostra os sobrinhos');
      ok(G.people.filter(p => p.kin === 'child' && p.alive).every(p => p === neto), 'algum irmão continua marcado como filho');
      // a sociedade: a do Beto, no grau dele
      ok(KOrders.S().key === k2, `você não ficou na sociedade do filho (${KOrders.S().key})`);
      ok(KOrders.rank() === 2, `o grau não é o que o filho tinha (${KOrders.rank()})`);
      // a página Linhagens abre com a árvore nova
      UI.sel.knav = 'tree'; UI.showKingdom();
      ok(UI.panel.querySelector('.av-tier.sibs'), 'a página Linhagens não mostra os irmãos');
      UI.close();
      // a geração seguinte: o Netinho cresce e assume; ele não é de nenhuma sociedade, então a de antes continua
      neto.age = 20;
      const gen3 = G.name;
      UI.showGameOver('em combate'); Game.continueAs(neto.id); UI.close();
      ok(KOrders.S().key === k2, 'sem sociedade, o filho perdeu a de antes');
      ok(!Parentes.kids().length, `a nova geração herdou filhos que não são dela (${Parentes.kids().map(p => p.name)})`);
      ok(!Parentes.sibs().some(p => p.name === 'Ana' || p.name === 'Caio'), 'os tios aparecem como irmãos');
      ok(Parentes.parents().hero.name === gen3 && Parentes.parents().other === gb, 'os pais da 3ª geração não são Beto e Clara');
      // salvar e carregar mantém tudo
      Game.save(); await Game.load(G.slot || 1);
      ok(!Parentes.kids().length && Parentes.parents().other && Parentes.parents().other.id === gb.id, 'depois de carregar a família mudou');
      return bad;
    });
    fails.push(...r);
  } catch (e) { fails.push('erro: ' + e.message); }
  fails.push(...errors.map(e => 'erro na página: ' + e));
  await close();
  return fails;
};
