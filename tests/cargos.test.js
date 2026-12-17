// Os cargos da sociedade: além de Tesoureiro, Orador e Guarda, o Recrutador (traz um morador sem sociedade para a
// loja) e o Esmoler (fama para você e bondade para a irmandade). A lista de cargos cabe no quadro (rola por dentro) e a
// janela de fundar deixa dar nome aos cargos novos.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(() => {
      const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste'); Secret.seed();
      UI.sel.knav = 'x:ordens'; UI.showKingdom(); UI.act('ko', { op: 'found' });
      ok(UI.panel.querySelector('#slp_recrutador') && UI.panel.querySelector('#slp_esmoler'), 'a janela de fundar não deixa dar nome aos cargos novos');
      const fp = UI.panel.querySelector('.pb'); ok(fp.scrollHeight <= fp.clientHeight + 2, 'a janela de fundar rola');
      UI.act('sf', { op: 'col', v: '#1a5a5a' }); UI.panel.querySelector('#koName').value = 'Ordem do Dragão'; UI.act('sf', { op: 'go' });
      ok(Object.keys(SOC2_POSTS).length === 5 && SOC2_POSTS.recrutador && SOC2_POSTS.esmoler, 'faltam cargos: ' + Object.keys(SOC2_POSTS));
      // dois irmãos competentes para os cargos novos
      const c = People.living().filter(p => p.age >= 20 && !Secret.socOf(p) && !p.capanga).slice(0, 40);
      for (const p of c) { p.ssoc = 'own'; p.socBy = 'player'; p.socRoll = true; }
      const best = q => c.filter(p => Soc2.postWhy(p) === null).sort((a, b) => Soc2.skill(b, q) - Soc2.skill(a, q))[0];
      const rec = best('recrutador'), esm = c.filter(p => p !== rec).sort((a, b) => Soc2.skill(b, 'esmoler') - Soc2.skill(a, 'esmoler'))[0];
      ok(Soc2.appoint('recrutador', rec.id) && Soc2.appoint('esmoler', esm.id), 'não deu os cargos novos');
      const n0 = Secret.brothers('own').length, f0 = G.fame, k0 = Soc2.S().karma || 0;
      const r1 = Math.random; Math.random = () => 0.001; try { Soc2.monthTick(); } finally { Math.random = r1; }
      // (os irmãos também convidam: o número sobe mais; quem o Recrutador trouxe fica marcado como da loja)
      ok(G.people.some(p => p.socBy === 'lodge' && p.socDay === G.day && Secret.socOf(p) === 'own') && Secret.brothers('own').length > n0, 'o Recrutador não trouxe ninguém: ' + n0 + ' → ' + Secret.brothers('own').length);
      ok(G.fame > f0 && (Soc2.S().karma || 0) > k0, 'o Esmoler não deu fama nem bondade');
      // a lista de cargos no quadro: todos aparecem, rolando por dentro; a página não rola
      UI.close(); Soc2.show('rede');
      const L = UI.panel.querySelector('.tp-posts'); ok(L && L.querySelectorAll('.crow').length === 5, 'a lista não tem os 5 cargos');
      const pb = UI.panel.querySelector('.pb'); ok(pb.scrollHeight <= pb.clientHeight + 2, 'a página Rede e cargos rola');
      const nb = UI.panel.querySelector('.tp-net').getBoundingClientRect(), lb = L.getBoundingClientRect(); ok(lb.bottom <= nb.bottom + 1, 'a lista de cargos passa do quadro');
      UI.close();
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
