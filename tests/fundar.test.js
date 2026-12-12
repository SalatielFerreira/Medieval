// Fundar a sua sociedade: a janela de fundar (nome, brasão, graus, templo, cargos e costumes, escolhidos uma vez só) —
// a aba Costumes não existe mais no Templo —, um templo da sociedade nasce em cada reino (e some se você a deixar), e o
// mapa mostra de qual sociedade é cada templo.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(() => {
      const out = [], ok = (c, t) => { if (!c) out.push(t); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste'); Secret.seed();
      // qualquer botão de fundar abre a janela de fundar
      UI.sel.knav = 'x:ordens'; UI.showKingdom(); UI.act('ko', { op: 'found' });
      ok(UI.cur && UI.cur.fn === 'showSocFound', 'o botão de fundar não abriu a janela de fundar');
      ok(UI.panel.querySelector('#koName') && UI.panel.querySelectorAll('.sf-ic button').length >= 12 && UI.panel.querySelector('.sf-col') && UI.panel.querySelector('#slr0') && UI.panel.querySelector('#slc'), 'a janela de fundar não tem nome, brasão, graus e costumes');
      UI.act('sf', { op: 'ic', v: 'dragon' }); UI.act('sf', { op: 'col', v: '#1a5a5a' }); UI.act('sf', { op: 'x', v: '#ffffff' });
      ok(UI.panel.querySelector('.sf-emb svg') && UI.panel.querySelector('.sf-emb').innerHTML.includes('dragon') && UI.panel.querySelector('.sf-ic button.on').dataset.v === 'dragon', 'o brasão não mudou na hora');
      const set = (id, v) => { UI.panel.querySelector('#' + id).value = v; };
      set('koName', 'Ordem do Dragão'); set('slr3', 'Doutor'); set('slm', 'primos'); set('slmo', 'Do fogo, a luz.'); set('slc', 'Capuz verde.');
      UI.act('sf', { op: 'go' });
      const K = KOrders.S(), own = K.own;
      ok(K.key === 'own' && own && own.name === 'Ordem do Dragão', 'não fundou a sociedade com o nome escolhido');
      ok(own && own.emb === 'dragon' && own.icon === '🐉' && own.col === '#1a5a5a' && own.cross === '#ffffff', 'o brasão escolhido não ficou na sociedade');
      ok(SocLore.of('own').ranks[3] === 'Doutor' && SocLore.of('own').member === 'primos' && own.motto === 'Do fogo, a luz.' && SocLore.of('own').custom === 'Capuz verde.', 'os nomes e costumes da janela não ficaram');
      ok(UI.cur && UI.cur.fn === 'showKingdom', 'depois de fundar não abriu o painel da sociedade');
      // um templo em cada reino
      const civs = G.civs.filter(c => c && !c.dead && World.capitals[c.id]).map(c => c.id), L = Lodges.L().list.filter(x => x.k === 'own');
      ok(civs.every(ci => L.some(x => x.ci === ci) && Lodges.struct('own', ci)), `faltam templos da sua sociedade: ${L.length} de ${civs.length}`);
      ok(L.every(x => Lodges.L().list.filter(y => y.ci === x.ci).every(y => y === x || U.dist(y.x, y.y, x.x, x.y) >= 3)), 'um templo nasceu em cima de outro');
      // o líder de cada templo já entrou: a contagem bate com o painel e o Templo
      ok(Secret.count() === Secret.brothers('own').length + 1 && Secret.brothers('own').length >= 1, 'os líderes dos templos não contam como membros');
      // o mapa diz de qual sociedade é cada templo
      const s1 = Lodges.struct('own', civs[0]), s2 = World.structs.find(s => s && !s.removed && s.type === 'soc_lodge' && s.soc === 'smiths');
      ok(/Ordem do Dragão/.test(MapPlus.name(s1)) && MapPlus.icon(s1) === '🐉', 'o mapa não mostra a sua sociedade no templo: ' + MapPlus.name(s1));
      ok(s2 && /Cavaleiros Templários/.test(MapPlus.name(s2)) && MapPlus.icon(s2) === SECRET_SOC.smiths.icon, 'o mapa não mostra a sociedade dos outros templos');
      ok(MapPlus.cat(s1) === 'faith', 'o templo não está no filtro de fé');
      // a interação com o seu templo: você é irmão
      ok(/entrar/i.test(Game.interactLabel(s1)), 'o templo da sua sociedade não deixa entrar: ' + Game.interactLabel(s1));
      // o Templo não tem mais a aba Costumes
      Soc2.show('costumes'); ok(UI.cur.fn === 'showTemple' && UI.cur.args[0] === 'loja', 'a aba Costumes ainda abre');
      ok(!UI.panel.querySelector('[data-k="costumes"]'), 'o Templo ainda mostra a aba Costumes');
      ok(/membro/.test(UI.panel.querySelector('.bk3-chips').textContent) && UI.panel.querySelector('.bk3-body').scrollHeight <= UI.panel.querySelector('.bk3-body').clientHeight + 2, 'A loja não mostra os membros ou rola');
      UI.close();
      // deixou a sociedade: os templos dela somem
      KOrders.leave('teste');
      ok(!Lodges.L().list.some(x => x.k === 'own') && !World.structs.some(s => s && !s.removed && s.type === 'soc_lodge' && s.soc === 'own'), 'os templos ficaram depois de deixar a sociedade');
      return out;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors);
};
