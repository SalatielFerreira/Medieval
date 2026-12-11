// Escrevendo num campo (o nome, o lema, o juramento e os costumes da janela de fundar a sociedade, a busca...), as letras
// são letras: I, M, B, K, J, E e espaço não abrem outra janela nem fazem nada no jogo, e o texto fica no campo. Esc sai
// do campo sem fechar a janela. Fora do campo, os atalhos continuam valendo.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  const ok = (c, m) => { if (!c) fails.push(m); };
  try {
    await page.evaluate(() => {
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste'); Secret.seed();
      UI.sel.knav = 'x:ordens'; UI.showKingdom(); UI.act('ko', { op: 'found' });
    });
    ok(await page.evaluate(() => UI.cur && UI.cur.fn === 'showSocFound'), 'a janela de fundar não abriu');
    const word = 'Irmandade BIKE JM';
    for (const sel of ['#koName', '#slmo', '#slo', '#slc']) {
      const has = await page.evaluate(s => !!document.querySelector(s), sel); if (!has) { fails.push('campo ' + sel + ' não existe'); continue; }
      await page.evaluate(s => { const el = document.querySelector(s); el.value = ''; el.focus(); }, sel);
      await page.keyboard.type(word);
      const st = await page.evaluate(s => ({ fn: UI.cur && UI.cur.fn, v: document.querySelector(s).value }), sel);
      ok(st.fn === 'showSocFound', `escrever em ${sel} abriu outra janela (${st.fn})`);
      ok(st.v.endsWith(word), `o texto não ficou em ${sel}: "${st.v}"`);
    }
    // Esc sai do campo e a janela continua aberta
    await page.evaluate(() => document.querySelector('#slo').focus());
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => UI.cur && UI.cur.fn === 'showSocFound' && document.activeElement && document.activeElement.id !== 'slo'), 'Esc no campo fechou a janela ou não saiu do campo');
    // fora do campo, o atalho vale: I abre a mochila
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); UI.close(); });
    await page.keyboard.press('KeyI');
    ok(await page.evaluate(() => UI.cur && UI.cur.fn === 'showInventory'), 'fora do campo, a tecla I não abriu a mochila');
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
