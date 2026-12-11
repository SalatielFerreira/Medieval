// Medidor de desempenho e a lista dos vivos: a chave está em Ajustes → Tela; ligada, o quadrinho mostra fps, o pior
// quadro e o tempo do jogo; desligada, some. People.living() bate com a busca completa depois de mortes e nascimentos.
'use strict';
const { open, wait } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const a = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.showSettings('tela');
      ok(UI.panel.querySelector('[data-set="fps"]'), 'falta a chave do medidor em Ajustes → Tela');
      UI.close(); Game.setSetting('fps', true);
      // os vivos
      UI.msg = () => {}; UI.banner = () => {};
      const same = () => People.living().map(p => p.id).join() === G.people.filter(p => p && p.alive).map(p => p.id).join();
      ok(same(), 'a lista dos vivos não bate no começo');
      const v = People.living().find(p => p.age > 30 && !p.kin && p.rank === 'peasant'); People.die(v, 'teste');
      ok(same() && !People.living().includes(v), 'a lista dos vivos não tirou quem morreu');
      People.create({ name: 'Novo', sex: 'm', age: 20, rank: 'peasant', civ: 0, home: { type: 'wild' } });
      ok(same(), 'a lista dos vivos não pegou quem nasceu');
      return bad;
    });
    fails.push(...a);
    await wait(2500);
    const t = await page.evaluate(() => { const el = document.getElementById('fpsMeter'); return el ? el.textContent : null; });
    if (!t || !/\d+ fps · pior \d+ ms · jogo [\d.]+ ms/.test(t)) fails.push('o medidor não aparece ligado: ' + t);
    await page.screenshot({ path: process.env.SHOT || require('os').tmpdir() + '/medidor.png' }).catch(() => {});
    const off = await page.evaluate(() => { Game.setSetting('fps', false); return !document.getElementById('fpsMeter'); });
    if (!off) fails.push('desligado, o medidor continua na tela');
  } finally { await close(); }
  if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
