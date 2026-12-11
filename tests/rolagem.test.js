// Rolagem que não pula: apertar um botão numa janela rolada redesenha a janela, mas a lista continua onde estava.
// Trocar de aba começa do topo. Todas as barras de rolagem usam o mesmo estilo dourado.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const out = [], ok = (c, t) => { if (!c) out.push(t); }, frame = () => new Promise(r => requestAnimationFrame(() => r()));
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; Secret.seed();
      P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste'); KOrders.found('Ordem do Teste', KO_COLORS[0]);
      const free = People.living().filter(p => p.age >= 18 && !Secret.socOf(p)).slice(0, 30);
      for (const p of free) { p.met = true; p.aff = 100; const r0 = Math.random; Math.random = () => 0.999; Soc2.recruit(p.id); Math.random = r0; G.day++; }
      ok(Secret.brothers('own').length >= 25, 'poucos irmãos para rolar: ' + Secret.brothers('own').length);
      Soc2.show('irmaos'); await frame();
      const L = () => UI.panel.querySelector('.tp-bros .tp-clist');
      ok(L() && L().scrollHeight > L().clientHeight + 50, 'a lista dos irmãos não rola');
      L().scrollTop = 400; const top = L().scrollTop;
      const b = [...UI.panel.querySelectorAll('.tp-bros [data-op="grade"][data-d="1"]')].find(x => !x.disabled);
      b.click(); await frame();
      ok(Math.abs(L().scrollTop - top) < 2, `a lista voltou para o topo ao promover: ${L().scrollTop} (era ${top})`);
      // trocar de aba começa do topo
      Soc2.show('rede'); Soc2.show('irmaos'); await frame();
      ok(L().scrollTop === 0, 'a lista ficou rolada depois de trocar de aba');
      // a janela inteira (área de fora) também fica no lugar ao atualizar
      UI.refresh(); await frame(); ok(L().scrollTop === 0, 'a atualização mexeu na rolagem');
      L().scrollTop = 300; const t2 = L().scrollTop; UI.refresh(); await frame();
      ok(Math.abs(L().scrollTop - t2) < 2, 'atualizar a janela voltou a lista ao topo: ' + L().scrollTop);
      // barras iguais em todas as janelas: nenhuma área troca a barra dourada pela do sistema (lateral branca)
      for (const [fn] of MAIN_WINDOWS) { UI[fn](); for (const el of UI.panel.querySelectorAll('*')) { const cs = getComputedStyle(el); if ((cs.scrollbarWidth !== 'auto' && cs.scrollbarWidth !== 'none') || cs.scrollbarColor !== 'auto') { out.push(fn + ': barra fora do padrão em ' + el.className); break; } } }
      UI.close();
      return out;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors);
};
