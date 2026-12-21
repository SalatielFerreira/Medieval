// Os emojis dos textos das janelas viram desenhos do mesmo estilo dos ícones (sem o medalhão): nada de emoji à mostra nas
// janelas do Portfólio, o emoji continua no texto (invisível) e a página fica exatamente do mesmo tamanho.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  try {
    // todo emoji da tabela tem desenho, e o desenho como imagem é um svg sem erro
    fails.push(...await page.evaluate(() => {
      const bad = [];
      const miss = Object.entries(EMO_ICON).filter(([, n]) => !ICON_PATHS[n]).map(([e]) => e);
      if (miss.length) bad.push('emojis sem desenho: ' + miss.join(' '));
      return bad;
    }));
    const wins = [['x:painel', null], ['x:games', 'As provas'], ['x:outlaw', null], ['x:outlaw', 'Fora da lei'], ['x:ordens', null], ['families', null], ['families', 'Ranking'], ['tree', null], ['biz', null]];
    for (const [k, tab] of wins) {
      await page.evaluate((k, tab) => { UI.msg = () => {}; UI.close(); UI.sel.knav = k; UI.showKingdom();
        if (tab) { const b = [...UI.panel.querySelectorAll('.tabs .tab, .subtabs .tab')].find(b => b.textContent.trim().startsWith(tab)); b && b.click(); } }, k, tab);
      await wait(120);
      const r = await page.evaluate(() => {
        const keys = Object.keys(EMO_ICON), left = [];
        const w = document.createTreeWalker(UI.panel, NodeFilter.SHOW_TEXT);
        for (let t = w.nextNode(); t; t = w.nextNode()) {
          if (t.parentElement.closest('e-g, svg, textarea, option, select')) continue;
          const d = t.data.replace(/️/g, ''); const e = keys.find(x => d.includes(x)); if (e) left.push(e + ' em "' + t.data.trim().slice(0, 30) + '"');
        }
        const eg = [...UI.panel.querySelectorAll('e-g')], cs = eg[0] && getComputedStyle(eg[0]);
        return { left, n: eg.length, color: cs && cs.color, img: cs && cs.backgroundImage.slice(0, 30), tab: !!UI.panel.querySelector('.tabs .tgl, .snav-i .ico') };
      });
      const nm = k + (tab ? ' › ' + tab : '');
      if (r.left.length) fails.push(`${nm}: emoji à mostra: ${r.left.slice(0, 4).join(' · ')}`);
      if (!r.n) fails.push(`${nm}: nenhum desenho no lugar dos emojis`);
      else if (r.color !== 'rgba(0, 0, 0, 0)' || !/data:image\/svg/.test(r.img)) fails.push(`${nm}: o emoji não ficou invisível com o desenho por baixo (${r.color} · ${r.img})`);
      if (!r.tab) fails.push(`${nm}: as abas e o menu perderam os desenhos próprios`);
    }
    // o texto continua com o emoji (quem lê o texto lê igual) e o desenho da prova é o dela
    const prova = await page.evaluate(() => { UI.close(); UI.sel.knav = 'x:games'; UI.showKingdom(); const b = [...UI.panel.querySelectorAll('.tabs .tab')].find(b => b.textContent.includes('As provas')); b.click();
      const c = [...UI.panel.querySelectorAll('.og-ev')].find(c => c.textContent.includes('Arco e flecha')); return c && { txt: c.textContent.includes('🏹'), g: c.querySelector('e-g') && c.querySelector('e-g').getAttribute('g') }; });
    if (!prova || !prova.txt || prova.g !== 'c_bow') fails.push('prova do arco: o texto perdeu o emoji ou o desenho não é o do arco ' + JSON.stringify(prova));
    // a página fica do mesmo tamanho com e sem a troca (posição e tamanho de cada elemento da página)
    for (const [k, tab] of [['x:painel', null], ['families', 'Ranking'], ['x:outlaw', 'Fora da lei'], ['biz', null]]) {
      const boxes = await page.evaluate(async (k, tab) => {
        const post = I18N.post, emo = NavIcons.emo, res = [];
        for (const on of [false, true]) {
          I18N.post = on ? post : null; NavIcons.emo = on ? emo : () => {};
          UI.close(); UI.sel.knav = k; UI.showKingdom();
          if (tab) { const b = [...UI.panel.querySelectorAll('.tabs .tab')].find(b => b.textContent.trim().startsWith(tab)); b && b.click(); }
          await new Promise(r => setTimeout(r, 60));
          res.push([...UI.panel.querySelectorAll('*')].filter(e => e.tagName !== 'E-G' && e.tagName !== 'E-W' && !(e instanceof SVGElement)).map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.x * 2), Math.round(b.y * 2), Math.round(b.width * 2), Math.round(b.height * 2)].join(','); }));
        }
        I18N.post = post; NavIcons.emo = emo; return res;
      }, k, tab);
      const [a, b] = boxes, diff = a.findIndex((x, i) => x !== b[i]);
      if (a.length !== b.length || diff >= 0) fails.push(`${k}${tab ? ' › ' + tab : ''}: a página mudou de tamanho com os desenhos (elemento ${diff} de ${a.length}: ${a[diff]} → ${b[diff]})`);
    }
    // numa linha em flex, o texto com o desenho continua um item só (o espaço entre o desenho e a palavra não some)
    const flex = await page.evaluate(async () => {
      const post = I18N.post, w = [];
      for (const on of [false, true]) {
        I18N.post = on ? post : null; const d = document.createElement('div'); UI.panel.appendChild(d);
        d.innerHTML = '<span style="display:inline-flex;gap:0;position:absolute;left:0;top:0">⭐ texto</span>'; await new Promise(r => setTimeout(r, 0));
        w.push(Math.round(d.firstChild.getBoundingClientRect().width * 4) / 4); d.remove();
      }
      I18N.post = post; return w;
    });
    if (flex[0] !== flex[1]) fails.push('numa linha em flex o desenho mudou a largura do texto: ' + flex.join(' → '));
    // o que entra depois, por texto (não por HTML), também é trocado; campo de texto fica como está
    const late = await page.evaluate(async () => {
      UI.close(); UI.sel.knav = 'x:painel'; UI.showKingdom();
      const d = document.createElement('div'); d.className = 'emo-teste'; UI.panel.appendChild(d); d.textContent = '⭐ 12 · 💰 5';
      const ta = document.createElement('textarea'); ta.textContent = '⭐ nota'; UI.panel.appendChild(ta);
      await new Promise(r => setTimeout(r, 0));
      const r = { n: d.querySelectorAll('e-g').length, txt: d.textContent, ta: ta.querySelectorAll('e-g').length, tav: ta.value };
      d.remove(); ta.remove(); return r;
    });
    if (late.n !== 2 || late.txt !== '⭐ 12 · 💰 5') fails.push('texto posto depois não foi trocado direito: ' + JSON.stringify(late));
    if (late.ta || late.tav !== '⭐ nota') fails.push('o campo de texto foi mexido: ' + JSON.stringify(late));
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
