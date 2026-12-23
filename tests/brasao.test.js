// Brasões: os emblemas desenhados (pelo menos 30, todos diferentes, cor editável), o brasão de cada família, a janela
// de montar o seu brasão depois de criar o herói (antes do jogo começar) e a de mudar depois; o brasão dos reinos e das
// sociedades com os emblemas desenhados (sem letras nem emojis), o kit da sociedade com o emblema dela no gibão.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const fails = [];
  // 1) o menu: criar o herói → montar o brasão → começar
  {
    const { page, errors, close } = await open({ width: 1366, height: 720, newGame: false });
    try {
      const out = await page.evaluate(() => {
        const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
        // a biblioteca de emblemas
        const keys = Emblem.keys(); ok(keys.length >= 30, 'menos de 30 emblemas: ' + keys.length);
        const svgs = keys.map(k => Emblem.svg(k, '#c8322f', 32)), dp = new DOMParser();
        ok(new Set(svgs).size === keys.length, 'há emblemas repetidos');
        const broken = keys.filter((k, i) => dp.parseFromString(svgs[i], 'image/svg+xml').querySelector('parsererror')); ok(!broken.length, 'emblemas com desenho quebrado: ' + broken);
        ok(Emblem.svg('lion', '#c8322f') !== Emblem.svg('lion', '#2f6fd6'), 'a cor do emblema não muda o desenho');
        ok(!/<text/.test(Arms.svg({ field: '#2f6fd6', metal: '#f2c45a', division: 'pale', charge: 'eagle' }, 40)), 'o escudo ainda usa letra');
        // a janela do brasão vem depois de "Começar a jornada"
        Menu.act('create'); Menu.hero.name = 'Teste'; Menu.hero.slot = 3; Menu.act('start', { sure: true });
        ok(Menu.card === 'cont' && document.querySelectorAll('#menuCard [data-m="isle"]').length === ISLES.length, 'a escolha do continente não veio depois do herói');
        Menu.act('cnGo', {});
        const el = document.getElementById('menuArms'); ok(el && Menu.card === 'arms', 'a janela do brasão não abriu depois de criar o herói');
        if (!el) return bad;
        ok(el.querySelectorAll('.aed-embs button').length === keys.length, 'a janela não mostra todos os emblemas');
        el.querySelector('[data-k="charge"][data-v="dragon"]').click();
        el.querySelector('[data-k="division"][data-v="quarterly"]').click();
        el.querySelector('[data-k="field"][data-v="#3fae4a"]').click();
        el.querySelector('[data-k="chargeCol"][data-v="#c8322f"]').click();
        const a = Menu.hero.arms; ok(a.charge === 'dragon' && a.division === 'quarterly' && a.field === '#3fae4a' && a.chargeCol === '#c8322f', 'os cliques não mudam o brasão: ' + JSON.stringify(a));
        const fr = document.getElementById('aedFree'); fr.value = '#123456'; fr.dispatchEvent(new Event('input', { bubbles: true }));
        ok(Menu.hero.arms.chargeCol === '#123456', 'a cor livre do símbolo não muda o brasão');
        const card = document.getElementById('menuCard').getBoundingClientRect(), bar = document.querySelector('#menuCard .mx-bar').getBoundingClientRect();
        ok(bar.bottom <= card.bottom + 1 && bar.bottom <= innerHeight, 'a barra com "Começar a jornada" ficou fora da janela');
        Menu.act('armsBack'); ok(Menu.card === 'cont', 'Voltar não volta ao continente');
        Menu.act('cnBack'); ok(Menu.card === 'create', 'Voltar não volta ao herói');
        Menu.act('start', { sure: true }); Menu.act('cnGo', {}); ok(Menu.hero.arms.charge === 'dragon', 'voltar ao herói perdeu o brasão');
        return bad;
      });
      fails.push(...out);
      await page.evaluate(() => Menu.act('armsGo', {}));
      await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
      const out2 = await page.evaluate(() => {
        const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
        const f = Families.ensurePlayer();
        ok(f.arms && f.arms.charge === 'dragon' && f.arms.chargeCol === '#123456', 'o brasão montado não foi para a sua casa: ' + JSON.stringify(f.arms));
        return bad;
      });
      fails.push(...out2);
    } finally { await close(); }
    fails.push(...errors.map(e => 'erro no jogo (menu): ' + e));
  }
  // 2) no jogo: famílias, reino, sociedade e salvar
  {
    const { page, errors, close } = await open({ width: 1366, height: 720 });
    try {
      const out = await page.evaluate(async () => {
        const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
        UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste');
        // cada família com o seu brasão, sempre o mesmo
        const fams = Object.values(G.fams);
        ok(fams.every(f => Families.arms(f) && EMBLEMS[f.arms.charge]), 'há família sem brasão');
        const f1 = fams.find(f => !f.player), a1 = JSON.stringify(Families.arms(f1)); ok(JSON.stringify(Families.arms(f1)) === a1, 'o brasão da família muda');
        ok(new Set(fams.map(f => JSON.stringify(f.arms))).size > fams.length * 0.8, 'muitas famílias com o mesmo brasão');
        UI.sel.knav = 'families'; UI.showKingdom();
        ok(UI.panel.querySelector('.gc-crest svg') && !/>[A-Z]<\/span>/.test(UI.panel.querySelector('.gc-crest').outerHTML), 'Grandes Casas ainda mostra letra no lugar do brasão');
        UI.close(); UI.showFamily(f1.id); ok(UI.panel.querySelector('.hc-arms svg'), 'a janela da família não mostra o brasão');
        // mudar o brasão da sua casa no jogo
        UI.close(); UI.act('armsEdit', {});
        const w = document.getElementById('winArms'); ok(w, 'a janela de mudar o brasão não abriu');
        if (w) {
          w.querySelector('[data-k="charge"][data-v="owl"]').click(); UI.act('armsSave', {});
          ok(Families.ensurePlayer().arms.charge === 'owl', 'guardar não mudou o brasão da casa');
        }
        // o brasão da casa (no canto da tela) igual ao da prévia: cada escudo da página tem o seu recorte (com o mesmo id,
        // a prévia usava o recorte do outro escudo, escondido, e a partição vazava para fora do escudo)
        UI.close(); UI.act('armsEdit', {});
        { const w2 = document.getElementById('winArms'); if (w2) w2.querySelector('[data-k="division"][data-v="quarterly"]').click();
          const ids = [...document.querySelectorAll('clipPath[id]')].map(c => c.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
          ok(ids.length >= 1 && !dup.length, 'dois escudos da página usam o mesmo recorte: ' + dup.slice(0, 3).join(' '));
          const big = document.querySelector('#winArms .aed-big svg'), cp = big && big.querySelector('g[clip-path]');
          ok(cp && big.querySelector('clipPath#' + CSS.escape(cp.getAttribute('clip-path').slice(5, -1))), 'a prévia grande não usa o recorte dela'); }
        UI.act('armsCancel', {});
        UI.close(); UI.act('armsEdit', {}); document.querySelector('#winArms [data-k="charge"][data-v="bear"]').click(); UI.act('armsCancel', {});
        ok(Families.ensurePlayer().arms.charge === 'owl', 'voltar sem mudar mudou o brasão');
        // o reino: emblema desenhado, a cor do símbolo e os brasões antigos (com emoji) viram desenho
        Heraldry.set(1, { charge: '♛' }); ok(Heraldry.get(1).charge === 'crown', 'o símbolo antigo do reino não virou o desenho: ' + Heraldry.get(1).charge);
        UI.close(); UI.sel.knav = 'x:reign'; UI.sel.rnRole = 'k:1'; UI.sel.rnTab = 'brasao'; UI.showKingdom();
        const eb = UI.panel.querySelector('.rn-harms [data-k="charge"][data-v="griffin"]'); ok(eb, 'o editor do reino não tem os emblemas');
        if (eb) { eb.click(); ok(Heraldry.get(1).charge === 'griffin', 'escolher o emblema do reino não muda o brasão'); }
        const cb = UI.panel.querySelector('.rn-harms [data-k="chargeCol"][data-v="#c8322f"]'); if (cb) cb.click();
        ok(Heraldry.get(1).chargeCol === '#c8322f', 'a cor do símbolo do reino não muda');
        ok(!/<text/.test(Heraldry.flagSvg(1, 60, 40, { flag: 'plain' }) + Heraldry.armsSvg(1, 40)), 'a bandeira ou o brasão do reino ainda usam letra');
        // as sociedades: o brasão com o emblema desenhado; o gibão com o emblema; a janela de fundar com os desenhos
        ok(Object.keys(SECRET_SOC).every(k => Secret.emblem(SECRET_SOC[k], 40).includes('<svg') && !Secret.emblem(SECRET_SOC[k], 40).includes(SECRET_SOC[k].icon)), 'brasão de sociedade ainda com emoji');
        const tab = Object.keys(SECRET_SOC).map(k => { KOrders.makeItems(k, SECRET_SOC[k]); delete ART_CACHE['ko_tabard_' + k]; return itemArt('ko_tabard_' + k); });
        ok(new Set(tab).size === tab.length, 'gibões de sociedades iguais');
        UI.close(); SocLore.foundForm();
        const g = UI.panel.querySelector('.sf-ic'); ok(g && g.querySelectorAll('button').length === Emblem.keys().length, 'a janela de fundar não mostra os emblemas desenhados');
        UI.act('sf', { op: 'ic', v: 'wolf' }); UI.act('sf', { op: 'x', v: '#ffffff' });
        UI.panel.querySelector('#koName').value = 'Ordem do Lobo'; UI.act('sf', { op: 'go' });
        const own = KOrders.S().own; ok(own && own.emb === 'wolf', 'a sociedade fundada não guardou o emblema: ' + (own && own.emb));
        // as religiões: cada fé com a sua bandeira e o símbolo desenhado, todos diferentes
        const rf = Object.keys(RELIGIONS).map(k => Religion.flag(k)); ok(rf.every(x => x.includes('<svg') && !/<text/.test(x)) && new Set(Object.values(RELIGIONS).map(r => r.emb)).size === rf.length && Object.values(RELIGIONS).every(r => EMBLEMS[r.emb]), 'religião sem bandeira desenhada própria');
        UI.close(); Religion.show(1); ok(UI.panel.querySelectorAll('.hflag').length >= 7, 'a janela das religiões não mostra as bandeiras');
        // a bandeira repete o brasão: a mesma partição e o mesmo símbolo (e não mais a faixa embaixo)
        for (const [k] of ARMS_PARTS) {
          const a = { field: '#c8322f', metal: '#fffaf0', division: k, charge: 'compass', chargeCol: '#e08a2a' }, fl = Arms.flag(a);
          ok((k === 'plain' || fl.includes(Arms.flagPart(k, '#fffaf0'))) && fl.includes(Emblem.inner('compass', '#e08a2a')) && !fl.includes('y="16.5"'), 'a bandeira não segue o brasão na partição ' + k);
        }
        // salvar e carregar: o brasão das famílias e da sociedade continuam
        const myArms = JSON.stringify(Families.ensurePlayer().arms), fa = JSON.stringify(f1.arms), fid = f1.id;
        Game.save(); await Game.load(G.slot || 1);
        ok(JSON.stringify(Families.ensurePlayer().arms) === myArms, 'o brasão da sua casa não ficou salvo');
        ok(JSON.stringify(Families.get(fid).arms) === fa, 'o brasão da família não ficou salvo');
        ok(KOrders.S().own && KOrders.S().own.emb === 'wolf', 'o emblema da sociedade não ficou salvo');
        ok(Heraldry.get(1).charge === 'griffin' && Heraldry.get(1).chargeCol === '#c8322f', 'o brasão do reino não ficou salvo');
        return bad;
      });
      fails.push(...out);
      // o editor do reino e a janela de fundar cabem na tela (sem a janela rolar)
      const fit = await page.evaluate(() => {
        const bad = [];
        UI.close(); UI.act('armsEdit', {});
        const pb = UI.panel.querySelector('.pb'), w = document.getElementById('winArms').getBoundingClientRect();
        if (pb.scrollHeight > pb.clientHeight + 2) bad.push('a janela de mudar o brasão rola');
        if (w.bottom > innerHeight) bad.push('o editor de brasão passa da tela');
        UI.act('armsCancel', {});
        return bad;
      });
      fails.push(...fit);
    } finally { await close(); }
    fails.push(...errors.map(e => 'erro no jogo: ' + e));
  }
  return fails;
};
