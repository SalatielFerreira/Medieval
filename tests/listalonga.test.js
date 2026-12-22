// Listas compridas montadas aos poucos: o Ranking das Grandes Casas mostra as primeiras linhas e acrescenta as
// seguintes quando a rolagem chega perto do fim (montar as centenas de casas de uma vez travava a troca de aba).
// Depois de redesenhar a janela, as linhas já vistas continuam lá e a rolagem volta ao mesmo lugar; no fim, todas
// as casas aparecem. Na Construção, o "você tem" de cada linha confere com as construções do mundo.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const out = [], ok = (c, t) => { if (!c) out.push(t); };
      const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      UI.msg = () => {}; UI.banner = () => {};
      const total = Families.ranking().length;
      ok(total > 60, 'poucas casas para testar a lista comprida: ' + total);
      (UI.sel.svSub = UI.sel.svSub || {}).gc = 'ranking'; UI.sel.lazyN = {};
      UI.sel.knav = 'families'; UI.showKingdom();
      const L = () => UI.panel.querySelector('.hs2-rows[data-lz]'), rows = () => L() ? L().querySelectorAll('.hs2-row').length : 0;
      ok(L(), 'o Ranking não usa a lista montada aos poucos');
      ok(rows() === 40, 'o Ranking abriu com ' + rows() + ' linhas (o esperado: 40)');
      await frame(); await frame();
      ok(L().scrollHeight > L().clientHeight + 50, 'a lista do Ranking não rola por dentro');
      // rolar até o fim traz mais linhas, até todas
      for (let g = 0; g < 20 && rows() < total; g++) { L().scrollTop = L().scrollHeight; L().dispatchEvent(new Event('scroll')); await frame(); }
      ok(rows() === total, `rolando até o fim apareceram ${rows()} de ${total} casas`);
      const nums = [...L().querySelectorAll('.hs2-n')].map(e => parseInt(e.textContent, 10));
      ok(nums.every((n, i) => n === i + 1), 'as posições do Ranking saíram fora de ordem ou repetidas');
      // redesenhar a janela: as mesmas linhas e a mesma rolagem
      L().scrollTop = Math.round(L().scrollHeight / 2); const top = L().scrollTop;
      UI.refresh(); await frame();
      ok(rows() === total, 'depois de redesenhar a janela, a lista voltou a ter ' + rows() + ' linhas');
      ok(Math.abs(L().scrollTop - top) < 2, `a rolagem não voltou ao lugar: ${L().scrollTop} (era ${top})`);
      // a sua casa abre pela linha do Ranking
      const me = L().querySelector('.hs2-row.you'); ok(me && me.dataset.act, 'a linha da sua casa não abre a família');
      // Construção: o "você tem N" de cada linha é a contagem do mundo (contada uma vez por janela)
      // (uma construção sua que esteja na lista; se não houver, a primeira da lista, que você não tem)
      const count = k => World.structs.filter(s => s.owner === 'player' && s.type === k && !s.removed).length;
      let k = null, row = null;
      for (const t of new Set(World.structs.filter(s => s.owner === 'player' && !s.removed && BUILDINGS[s.type]).map(s => s.type))) {
        UI.close(); UI.sel.bcat = null; UI.sel.build = t; UI.showBuild(); row = UI.panel.querySelector(`.rrow[data-k="${t}"]`); if (row) { k = t; break; }
      }
      if (!k) { UI.close(); UI.sel.bcat = 'moradia'; UI.sel.build = null; UI.showBuild(); row = UI.panel.querySelector('.rrow[data-k]'); k = row && row.dataset.k; }
      // (sem nenhuma: ergue uma, perto da primeira vila, e abre a janela de novo)
      if (k && BUILDINGS[k] && !count(k)) {
        const v0 = World.villages[0], B = BUILDINGS[k];
        const free = (x, y, w, h) => World.areaOk(x, y, w, h) && World.areaFree(x, y, w, h) && [...Array(w)].every((_, i) => [...Array(h)].every((__, j) => !World.obj[World.idx(x + i, y + j)]));
        let done = false;
        for (let r = 0; r < 120 && !done; r++) for (let a = 0; a < 48 && !done; a++) { const x = Math.round(v0.x + Math.cos(a / 48 * 6.28) * (14 + r)), y = Math.round(v0.y + Math.sin(a / 48 * 6.28) * (14 + r)); if (free(x - 1, y - 1, B.w + 2, B.h + 2)) { World.addStruct(k, x, y, B.w, B.h, 'player', { built: true }); done = true; } }
        UI.close(); UI.sel.build = k; UI.showBuild(); row = UI.panel.querySelector(`.rrow[data-k="${k}"]`);
      }
      const n0 = count(k);
      ok(n0 > 0, 'o teste não conseguiu erguer uma construção sua para contar');
      ok(row && (n0 ? row.textContent.includes(`você tem ${n0}`) : !/você tem/.test(row.textContent)), `${k} mostra "${row && row.textContent.replace(/\s+/g, ' ').trim()}" (você tem ${n0})`);
      ok(UI._own === null, 'a contagem das suas construções ficou guardada depois de montar a janela');
      ok(UI.binfo(k).owned === n0, 'binfo fora da janela não conta as suas construções');
      // a coluna Lealdade da sua casa mostra a sua relação com o reino (cidadania; sendo rei, "rei")
      const myF = Families.F()[G.playerFam], cell = () => { const d = document.createElement('div'); d.innerHTML = Houses.loyCell(myF); return d.firstElementChild; };
      Cid.set(1); G.civs[1].relation = -30; let c = cell();
      ok(/🤝\s*−30/.test(c.textContent) && /Dorne/.test(c.title) && c.querySelector('i').style.width === '35%', 'a sua casa não mostra a relação com o reino: ' + c.textContent + ' · ' + c.title);
      G.civs[1].relation = 55; c = cell(); ok(/🤝\s*\+55/.test(c.textContent), 'a relação positiva não aparece: ' + c.textContent);
      Game.becomeRuler(1, 'teste'); c = cell(); ok(/👑\s*rei/.test(c.textContent), 'sendo rei, a coluna não diz "rei": ' + c.textContent);
      const other = Object.values(Families.F()).find(x => !x.player && x.civ >= 0); c = (() => { const d = document.createElement('div'); d.innerHTML = Houses.loyCell(other); return d.firstElementChild; })();
      ok(c.textContent.includes(String(Math.round(other.loyalty))) && /Lealdade à coroa/.test(c.title), 'a lealdade das outras casas mudou: ' + c.textContent);
      return out;
    });
    fails.push(...out);
  } finally { await close(); }
  if (errors.length) fails.push('erros no navegador: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
