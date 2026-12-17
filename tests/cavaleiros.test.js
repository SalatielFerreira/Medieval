// Sociedade secreta: a vestimenta com desenhos próprios (na cor da sociedade) e no alto do painel; os cavaleiros que
// seguem você são cavaleiros irmãos recrutados no templo (aba Cavaleiros), não inventados pelo jogo; sem cartas com
// segredos. Janela Sociedade: só Reputação, Amigos e Política; Amigos mostra todos com amizade 45+ (rolando).
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, t) => { if (!c) bad.push(t); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste'); Secret.seed();
      UI.sel.knav = 'x:ordens'; UI.showKingdom(); UI.act('ko', { op: 'found' });
      UI.act('sf', { op: 'ic', v: '🐉' }); UI.act('sf', { op: 'col', v: '#1a5a5a' }); UI.act('sf', { op: 'x', v: '#ffffff' }); UI.panel.querySelector('#koName').value = 'Ordem do Dragão'; UI.act('sf', { op: 'go' });
      ok(KOrders.S().key === 'own', 'não fundou');
      ok(KOrders.knights().length === 0, 'fundar ainda inventa cavaleiros para seguir você');
      // a vestimenta: desenhos (não emoji), com a cruz na cor escolhida; o botão fica no alto do painel
      UI.sel.knav = 'x:ordens'; UI.showKingdom();
      const top = UI.panel.querySelector('.scx-top .scx-kit');
      ok(top && top.querySelectorAll('svg').length === 4, 'o botão da vestimenta não está no alto do painel com os 4 desenhos');
      ok(!/Cavaleiros que seguem você/.test(UI.panel.textContent) && !/Cartas lacradas/.test(UI.panel.textContent), 'o painel ainda tem a lista de cavaleiros ou as cartas com segredos');
      UI.act('ko', { op: 'armor' });
      for (const id of KOrders.armorKeys()) { const h = UI.ii(ITEMS[id]); ok(h.includes('<svg') && h.toLowerCase().includes('#ffffff'), `${ITEMS[id].name} sem o desenho da sociedade`); ok(P.equip[ITEMS[id].slot] === id, `${ITEMS[id].name} não foi vestido`); }
      // cavaleiros: só os irmãos cavaleiros, no templo
      const C = Soc2.knightCands(); ok(C.length >= 1 && C.every(p => p.rank === 'knight' && Secret.myBro(p)), 'a lista de cavaleiros não é só de cavaleiros irmãos');
      const k = C[0]; k.met = false; k.aff = 0; ok(!Soc2.knightWhy(k), 'cavaleiro irmão sem amizade não aceita: ' + Soc2.knightWhy(k));
      k.aff = 50; const eq0 = JSON.stringify(k.equip);
      Soc2.show('cav'); ok(UI.cur.fn === 'showTemple' && UI.panel.querySelector('[data-op="khire"]'), 'a aba Cavaleiros não abriu com o botão de recrutar');
      UI.act('tp', { op: 'khire', k: String(k.id) });
      ok(KOrders.knights().includes(k) && k.capanga && P.equip && k.equip.torso === 'ko_tabard_own', 'o cavaleiro irmão não passou a seguir você com o kit');
      ok(UI.panel.querySelector('[data-op="kfree"]'), 'quem segue você não aparece na aba');
      const g0 = P.gold; Soc2.knightPay(); ok(g0 - P.gold === Soc2.KNIGHT_PAY, 'o soldo não foi pago');
      UI.act('tp', { op: 'kfree', k: String(k.id) });
      ok(!k.korder && !k.capanga && JSON.stringify(k.equip) === eq0, 'dispensar não devolveu o cavaleiro à vida dele');
      ok(!Secret.secret && !('secretario' in SOC2_POSTS), 'as cartas com segredos ainda existem');
      // quantos cavaleiros quiser: 12 irmãos cavaleiros seguem você juntos, sem tirar a vaga dos capangas
      const base = Game.followerCap(), v0 = World.villages.findIndex(v => v && !v.ruin);
      for (let i = 0; i < 12; i++) { const q = People.create({ name: 'Sir ' + i, sex: 'm', age: 30, rank: 'knight', civ: 1, home: { type: 'village', idx: v0 } }); q.ssoc = 'own'; q.socRoll = true; }
      for (const q of Soc2.knightCands()) UI.act('tp', { op: 'khire', k: String(q.id) });
      const KN = KOrders.knights();
      ok(KN.length >= 12 && KN.every(q => q.capanga && !q.korderWait), `nem todos os cavaleiros seguem você (${KN.length}, esperando ${KN.filter(q => q.korderWait).length})`);
      ok(Game.followerCap() - KN.length === base, 'os cavaleiros tomaram a vaga dos capangas');
      for (const q of KOrders.knights()) KOrders.release(q);
      // os irmãos também convidam: um parente ou um vizinho sem sociedade entra (trazido por um irmão)
      const rnd = Math.random; Math.random = () => 0.01;
      let got = [];
      try { got = Soc2.broInviteTick(); } finally { Math.random = rnd; }
      ok(got.length >= 1 && got.every(q => Secret.socOf(q) === 'own' && q.socBy === 'bro' && G.people[q.socInv] && Secret.socOf(G.people[q.socInv]) === 'own'), 'os irmãos não trouxeram ninguém para a sociedade');
      // Sociedade: só Reputação, Amigos e Política; amigos 45+, todos
      const L = People.living().filter(p => !p.kin && !p.capanga && p.spouse !== 'player' && !p.dating && !p.engaged).slice(0, 60);
      L.forEach((p, i) => { p.met = true; p.aff = i < 40 ? 50 + (i % 40) : 30; });
      const want = People.living().filter(p => p.aff >= 45 && !p.kin && !p.capanga && p.spouse !== 'player' && !p.dating && !p.engaged).length;
      UI.close(); Society.show('friends');
      const tabs = [...UI.panel.querySelectorAll('[data-act="socTab"]')].map(b => b.dataset.t).join();
      ok(tabs === 'rep,friends,politics', 'as abas da Sociedade não são só Reputação, Amigos e Política: ' + tabs);
      const fl = UI.panel.querySelector('.soc-fr .soc-fl'), rows = fl ? fl.querySelectorAll('.item').length : 0;
      ok(rows === want, `a lista de amigos não mostra todos com amizade 45+ (${rows} de ${want})`);
      ok(fl && fl.scrollHeight > fl.clientHeight && getComputedStyle(fl).overflowY === 'auto', 'a lista de amigos não rola');
      const r1 = fl && fl.getBoundingClientRect(); ok(r1 && r1.bottom <= innerHeight && r1.height > 300, 'a lista de amigos não usa a página');
      return bad;
    });
    fails.push(...r);
    // jogo salvo antigo: o cavaleiro inventado (sem casa) vai embora ao carregar
    await page.evaluate(() => { const p = People.create({ rank: 'knight', age: 30, sex: 'm', trait: 'leal', civ: -1, home: { type: 'wild' } }); p.korder = KOrders.S().key; p.met = true; Game.save(); });
    await page.evaluate(() => Game.load(3));
    await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    const left = await page.evaluate(() => KOrders.knights().filter(p => p.home.type === 'wild').length);
    if (left) fails.push('o cavaleiro inventado continuou depois de carregar');
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
