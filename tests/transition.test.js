// Tela de passagem e cavalo: ao entrar e sair de um imóvel a tela só escurece um instante (sem o cartão da cortina) e
// clareia em menos de 0,4 s; o chão de fora continua desenhado enquanto você está lá dentro (a volta não repinta a tela);
// quem entra montado sai montado (e quem entra a pé sai a pé); no menu a cortina não aparece.
'use strict';
const { open } = require('./harness');
const wait = ms => new Promise(r => setTimeout(r, ms));
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  const shown = () => page.evaluate(() => { const el = document.getElementById('trans'); return !!el && !el.classList.contains('hidden') && !el.classList.contains('out'); });
  try {
    // o primeiro quadro do jogo novo monta os caches (minimapa...) e leva quase 1 s; no jogo de verdade ele fica atrás da
    // tela de carregamento: espera o jogo aquecer para medir só a cortina
    await page.evaluate(() => new Promise(res => { let n = 0; const f = () => (++n < 4 ? requestAnimationFrame(f) : res()); requestAnimationFrame(f); }));
    await page.evaluate(() => {
      P.god = true; P.horse = { name: 'Trovão', color: '#7a4a26' }; P.mounted = true;
      const s = World.structs.find(x => x && !x.removed && x.type === 'tavern' && Places.def(x));
      P.x = (s.x + s.w / 2) * TILE; P.y = (s.y + s.h + 1) * TILE; window._s = s;
      // o chão de fora já desenhado (os pedaços em volta do herói)
      window._out = [...World.chunks.keys()];
      Places.enterRoom(s);
    });
    if (!(await shown())) fails.push('a tela não escureceu ao entrar no imóvel');
    if (!(await page.evaluate(() => document.getElementById('trans').classList.contains('quick')))) fails.push('o imóvel ainda usa a cortina com o cartão (e não o escurecer rápido)');
    await wait(400);
    if (await shown()) fails.push('o escurecer não sumiu em 0,4 s');
    const kept = await page.evaluate(() => _out.filter(k => World.chunks.has(k)).length / Math.max(1, _out.length));
    if (kept < 0.9) fails.push(`entrar no imóvel apagou o chão de fora (${Math.round(kept * 100)}% guardado)`);
    const inside = await page.evaluate(() => ({ place: !!G.place, mounted: P.mounted }));
    if (!inside.place) fails.push('não entrou no imóvel');
    if (inside.mounted) fails.push('dentro do imóvel continua montado');
    await page.evaluate(() => Places.exit());
    if (!(await shown())) fails.push('a tela não escureceu ao sair');
    await wait(400);
    if (await shown()) fails.push('o escurecer da saída não sumiu em 0,4 s');
    await wait(600);
    const out = await page.evaluate(() => ({ mounted: P.mounted }));
    if (!out.mounted) fails.push('entrou montado e saiu a pé');
    // a pé entra, a pé sai
    await page.evaluate(() => { P.mounted = false; Places.enterRoom(_s); });
    await wait(800);
    await page.evaluate(() => Places.exit());
    await wait(800);
    if (await page.evaluate(() => P.mounted)) fails.push('entrou a pé e saiu montado');
    // indo para o menu de dentro de um imóvel: sem cortina
    await page.evaluate(() => { Places.enterRoom(_s); });
    await wait(800);
    await page.evaluate(() => Game.toMenu());
    await wait(100);
    if (await shown()) fails.push('a cortina apareceu ao voltar para o menu');
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
