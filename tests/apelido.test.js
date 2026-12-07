// Apelido do herói: com fama 30+ o povo dá um apelido pelo que você mais fez; ele troca quando a fama dobra e outra
// façanha passou na frente; aparece no ranking dos heróis e no Portfólio; volta ao carregar o jogo.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }; UI.msg = () => {}; UI.banner = () => {};
      const S = Progress.S(); G.fame = 10; Nick.check(); ok(!Nick.get(), 'deu apelido sem fama');
      G.fame = 60; S.built = 45; Nick.check(); ok(Nick.get() === 'o Construtor', 'o apelido não veio das construções: ' + Nick.get());
      S.kill_bandit = 200; G.fame = 90; Nick.check(); ok(Nick.get() === 'o Construtor', 'trocou o apelido antes da fama dobrar');
      G.fame = 130; Nick.check(); ok(Nick.get() === 'o Sanguinário', 'não trocou para o feito maior: ' + Nick.get());
      // no ranking dos heróis e no Portfólio
      UI.sel.dtab = 'heroes'; UI.sel.svSub = Object.assign(UI.sel.svSub || {}, { dyher: 'famosos' }); UI.showDiary();
      ok(UI.panel.querySelector('.dz-pod.you i, .dz-row.you i') && /Sanguinário/.test(UI.panel.querySelector('.dz-row.you').textContent), 'o apelido não aparece no ranking dos heróis');
      UI.close(); UI.sel.knav = 'overview'; UI.showKingdom(); ok(/Sanguinário/.test((UI.panel.querySelector('.pf3-nick') || {}).textContent || ''), 'o apelido não aparece no Portfólio');
      UI.close(); Game.save(); return bad;
    });
    fails.push(...r);
    await page.evaluate(() => Game.load(3));
    if (!(await page.evaluate(() => Nick.get() === 'o Sanguinário'))) fails.push('o apelido sumiu ao carregar');
    if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  return fails;
};
