// Subornar o carcereiro: na conversa com o carcereiro de uma prisão de outro reino, a lista dos presos com o preço de
// cada um; aceitou, o preso sai (grato) e o ouro vai para o bolso dele; recusou, às vezes denuncia (você vira procurado);
// preso, você mesmo pode comprar a saída; no seu reino não há suborno.
'use strict';
const { open } = require('./harness');

module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const rnd = Math.random, seq = L => { let i = 0; Math.random = () => (i < L.length ? L[i++] : 0.5); };
      const s = World.structs.find(x => x && !x.removed && x.type === 'prison' && G.civs[x.owner] && G.civs[x.owner].ruler !== 'player');
      if (!s) return ['nenhuma prisão no mundo'];
      const ci = s.owner, vi = Work.vi(s);
      let jl = Shops.keeper(s);
      if (!jl) { jl = People.residents(vi).find(p => p.age >= 20 && !p.kin && !p.shop); jl.rank = 'jailer'; jl.shop = s.okey; }
      ok(Prison.bribable(jl) === ci, 'o carcereiro não foi reconhecido como da prisão do reino');
      // um preso de verdade
      const q = People.living().find(p => p.age >= 18 && !p.kin && p !== jl && p.rank === 'peasant' && Justice.jailedIn(p) < 0);
      Justice.arrest(q, ci, 'roubo', 6, true);
      ok(Justice.jailedIn(q) === ci, 'o preso não foi para a prisão');
      // a conversa: o botão e a lista
      UI.showTalk(jl.id);
      ok(UI.panel.querySelector('[data-op="jbList"]'), 'falta "Subornar para soltar um preso" na conversa com o carcereiro');
      UI.talkAct({ op: 'jbList', id: jl.id });
      ok(UI.panel.querySelector(`[data-op="jbFree:${q.id}"]`), 'a lista dos presos não mostrou o preso');
      // aceitou
      P.gold = 5000; const cost = Prison.bribeCost(jl, 6), g0 = P.gold, pu0 = People.purse(jl), a0 = q.aff || 0;
      seq([0, 0.99]); try { UI.talkAct({ op: 'jbFree:' + q.id, id: jl.id }); } finally { Math.random = rnd; }
      ok(Justice.jailedIn(q) < 0 && !(q.jail > G.day), 'o suborno aceito não soltou o preso');
      ok(P.gold === g0 - cost && People.purse(jl) === pu0 + cost, 'o ouro não foi para o bolso do carcereiro');
      ok((q.aff || 0) >= a0 + 25, 'o preso solto não ficou grato');
      // recusou e denunciou
      const q2 = People.living().find(p => p.age >= 18 && !p.kin && p !== jl && p !== q && p.rank === 'peasant' && Justice.jailedIn(p) < 0);
      Justice.arrest(q2, ci, 'briga', 3, true); Crime.clear(ci);
      seq([0.99, 0.1]); let res; try { res = Prison.bribeFree(jl, q2.id); } finally { Math.random = rnd; }
      ok(Justice.jailedIn(q2) === ci, 'o suborno recusado soltou o preso');
      ok(Crime.wanted(ci), 'o carcereiro denunciou mas você não ficou procurado');
      ok(res && /procurado/.test(res.note), 'a resposta não avisou da denúncia');
      // sem ouro
      P.gold = 10; ok(/arrisco/.test(Prison.bribeFree(jl, q2.id).text) && Justice.jailedIn(q2) === ci, 'sem ouro, o suborno não foi recusado');
      // você preso: comprar a saída
      P.gold = 5000; Crime.clear(ci); Prison.S().prison = { ci, until: G.day + 5, months: 5, king: null };
      UI.showTalk(jl.id); ok(UI.panel.querySelector('[data-op="jbSelf"]'), 'preso, falta "Subornar para sair da cela"');
      seq([0, 0.99]); try { UI.talkAct({ op: 'jbSelf', id: jl.id }); } finally { Math.random = rnd; }
      ok(!Prison.jailed(), 'o suborno não tirou você da cela');
      // no seu reino não há suborno
      Game.becomeRuler(ci, 'teste.');
      ok(Prison.bribable(jl) < 0, 'no seu próprio reino o carcereiro aceita suborno');
      UI.close(); return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
