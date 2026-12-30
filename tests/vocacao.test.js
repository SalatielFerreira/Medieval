// Vocação: você só orienta a profissão do filho; ele se prepara mês a mês e se torna aquilo por conta própria (cerca de
// um ano). Com amizade baixa vai mais devagar; saindo de casa com metade do preparo, segue a profissão orientada.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      Families.ensurePlayer();
      Game.birth('Rui', 'm'); Game.birth('Bia', 'f');
      const rui = G.people.find(p => p.name === 'Rui' && p.kin === 'child'), bia = G.people.find(p => p.name === 'Bia' && p.kin === 'child');
      rui.age = 12; rui.aff = 40; rui.trait = 'gentil'; bia.age = 12; bia.aff = -30; bia.trait = 'gentil';
      // a janela: orientar, não escolher
      UI.showProf(rui.id); ok(/Orientar/.test(UI.panel.innerHTML) && /depois é com/.test(UI.panel.innerHTML), 'a janela não fala em orientar');
      UI.act('tk', { op: 'setprof', k: 'smith', id: String(rui.id) });
      ok(rui.aim === 'smith' && !rui.prof, 'orientar já fez dele ferreiro (devia só orientar)');
      ok(UI.cur && UI.cur.fn === 'showTalk', 'depois de orientar não voltou para a conversa');
      // mês a mês, até se tornar ferreiro sozinho
      let m = 0; while (!rui.prof && m < 30) { Vocacao.monthTick(); m++; }
      ok(rui.prof === 'smith' && rui.rank === 'smith' && !rui.aim, `ele não virou ferreiro sozinho (${m} meses): ${rui.prof}`);
      ok(m >= 9 && m <= 14, 'o preparo não levou cerca de um ano: ' + m + ' meses');
      // brigada com você: bem mais devagar (e pode largar a orientação)
      Vocacao.orient(bia, 'scholar'); const was = Math.random; Math.random = () => 0.99;
      for (let i = 0; i < 12; i++) Vocacao.monthTick(); Math.random = was;
      ok(!bia.prof && bia.aimPts < 60, 'brigada com você, ela se preparou rápido demais: ' + Math.floor(bia.aimPts));
      // saindo de casa com metade do preparo: segue a profissão
      bia.aimPts = 55; bia.aim = 'merchant'; bia.age = 18; Grown.emancipate(bia);
      ok(bia.prof === 'merchant' && bia.rank === 'merchant', 'saiu de casa sem seguir a profissão orientada: ' + bia.prof + '/' + bia.rank);
      UI.close();
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
