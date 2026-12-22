// As moedas dos reinos: cada reino tem a sua (e fora dos reinos vale o Salin); a bolsa do herói tem uma parte para cada
// moeda e o ouro do jogo é o da moeda de onde ele está. A Casa de Câmbio fica junto de cada castelo (com a estrada em
// volta): troca moedas (taxa de 3% para o tesouro) e compra joias pagando na moeda do reino (o preço em Salin dividido
// pelo valor dela). O valor anda todo mês com a riqueza do reino; a renda do mês entra na moeda de casa; o presente ao
// soberano sai da moeda dele; o rei escolhe o nome e a gravação (aba Moeda, numa página); a herança junta as bolsas pelo
// valor; tudo volta depois de carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720, coins: true }), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const msgs = []; const m0 = UI.msg.bind(UI); UI.msg = (t, ...r) => { msgs.push(String(t)); return m0(t, ...r); };
      const purse = () => JSON.stringify(Coin.S().purse);
      // o começo: na terra livre, 20 Salin
      ok(Coin.here() === 's' && P.gold === 20 && purse() === '{"s":20}', 'o começo não é 20 Salin na terra livre: ' + Coin.here() + ' ' + P.gold + ' ' + purse());
      // uma Casa de Câmbio junto de cada castelo, com a estrada em volta
      for (const c of G.civs) {
        const s = Coin.struct(c.id), cs = World.structs.find(x => x && !x.removed && x.type === 'castle' && x.owner === c.id);
        ok(s && cs && U.dist(s.x, s.y, cs.x, cs.y) < 20, `a Casa de Câmbio de ${CIV_DEFS[c.id].short} não está junto do castelo`);
        if (!s) continue;
        let road = 0, ring = 0;
        for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) { if (j !== s.y - 1 && j !== s.y + s.h && i !== s.x - 1 && i !== s.x + s.w) continue; ring++; if (World.tile(i, j) === T.ROAD || World.tile(i, j) === T.BRIDGE) road++; }
        ok(road >= ring * 0.6, `a Casa de Câmbio de ${CIV_DEFS[c.id].short} sem estrada em volta: ${road}/${ring}`);
      }
      // entrar em Midgard: lá só vale a Coroa (o aviso diz onde trocar)
      const s0 = Coin.struct(0); P.x = (s0.x + 2) * TILE; P.y = (s0.y + s0.h + 1) * TILE;
      UI.updateHUD();
      ok(Coin.here() === '0' && P.gold === 0, 'em Midgard o ouro não é a Coroa (vazia): ' + Coin.here() + ' ' + P.gold);
      ok(msgs.some(t => /só vale a Coroa de Midgard/.test(t)), 'sem o aviso ao chegar sem a moeda do reino: ' + msgs.slice(-2));
      const hud = document.getElementById('hudGold').parentElement;
      ok(hud.querySelector('.hud-coin svg') && /Coroa de Midgard/.test(hud.title) && /20 Salin/.test(hud.title), 'o canto do ouro não mostra a moeda daqui e as outras: ' + hud.title);
      P.gold += 50; ok(Coin.get('0') === 50 && Coin.get('s') === 20, 'ganhar em Midgard não entrou na Coroa: ' + purse());
      // a janela da Casa de Câmbio, pelo prédio
      ok(/Casa de Câmbio/.test(Game.interactLabel(s0) || ''), 'o prédio não tem a ação de câmbio');
      Game.useStruct(s0);
      ok(UI.cur && UI.cur.fn === 'showCambio', 'usar o prédio não abriu a Casa de Câmbio');
      const rows = [...UI.panel.querySelectorAll('.cb-list .cb-row')];
      ok(rows.length === G.civs.length, 'a lista de moedas não tem o Salin e as outras 9: ' + rows.length);
      // trocar os 20 Salin por Coroas (pela janela; o valor sugerido é tudo)
      Coin.S().v[0] = 1; const tr0 = G.civs[0].treasury;
      UI.panel.querySelector('button[data-op="sell"][data-k="s"]').click();
      ok(Coin.get('s') === 0 && Coin.get('0') === 69 && G.civs[0].treasury === tr0 + 1, 'trocar 20 Salin não deu 19 Coroas (3% para o tesouro): ' + purse() + ' tesouro +' + (G.civs[0].treasury - tr0));
      // comprar Leu de Valáquia com Coroa forte: 1 Coroa (1,5) rende mais de 1 Leu (1,0)
      Coin.S().v[0] = 1.5; Coin.S().v[3] = 1; UI.refresh();
      const dp = Dialog.prompt; Dialog.prompt = (o, f) => f('10');
      UI.panel.querySelector('button[data-op="buy"][data-k="3"]').click(); Dialog.prompt = dp;
      ok(Coin.get('0') === 59 && Coin.get('3') === 14, 'comprar Leu com 10 Coroas fortes não deu 14 Leus: ' + purse());
      // joias: o preço em Salin dividido pelo valor da moeda
      P.inv.ruby = 2; UI.refresh();
      const each = Coin.jewel('ruby', '0');
      ok(each === Math.floor(ITEMS.ruby.price * 0.9 / 1.5), 'o rubi não vale o preço em Salin dividido pela Coroa: ' + each);
      UI.panel.querySelector('button[data-op="jew"][data-i="ruby"][data-n="1"]').click();
      ok(P.inv.ruby === 1 && Coin.get('0') === 59 + each, 'vender o rubi não pagou em Coroa: ' + purse() + ' rubis ' + P.inv.ruby);
      const pr = Game.priceFor(0, 'ruby'), pr3 = Game.priceFor(3, 'ruby');
      ok(pr.sell < pr3.sell, 'na loja o rubi não vale menos Coroas (forte) que Leus: ' + pr.sell + ' / ' + pr3.sell);
      UI.close();
      // o valor anda com a riqueza: reino rico e feliz sobe; em guerra e anarquia, cai (o metal mostra)
      Coin.S().v[0] = 1; Coin.S().v[1] = 1; Coin.S().hist = {};
      const c0 = G.civs[0], c1 = G.civs[1];
      for (let i = 0; i < 12; i++) { c0.treasury = 6000; c0.happy = 95; c1.atWar = true; c1.anarchy = true; c1.treasury = 0; c1.happy = 15; Coin.tick(); }
      ok(Coin.val('0') > 1.15 && Coin.metalName('0') === 'ouro', 'a moeda do reino rico não subiu: ' + Coin.val('0'));
      ok(Coin.val('1') < 0.85 && Coin.metalName('1') === 'bronze', 'a moeda do reino em guerra e anarquia não caiu: ' + Coin.val('1'));
      ok(Coin.S().hist[0].length <= 13 && Coin.trend('0') > 0, 'o histórico do valor não anda: ' + JSON.stringify(Coin.S().hist[0]));
      c1.atWar = false; c1.anarchy = false;
      // a renda do mês entra na moeda de casa (a da cidadania), mesmo com você em Midgard
      Cid.set(2); ok(Coin.home() === '2', 'a moeda de casa não é a da cidadania: ' + Coin.home());
      const b0 = Coin.get('0'), b2 = Coin.get('2');
      Month.on('teste.coin', () => { P.gold += 7; });
      Game.econTick(); while (Perf.queue.length) Perf.runTask(Perf.queue.shift());
      Month.hooks.delete('teste.coin');
      ok(Coin.get('0') === b0 && Coin.get('2') - b2 >= 7, 'a renda do mês não entrou na moeda da cidadania: ' + purse());
      // o presente ao soberano sai da moeda dele
      Coin.put('1', 333); UI.showKGift(1);
      ok(/você tem 333/.test(UI.panel.textContent), 'a janela do presente não mostra o ouro na moeda do reino');
      const g1 = Coin.get('1'), g0 = Coin.get('0');
      const gb = UI.panel.querySelector('button[data-op="give"][data-g="100"]'); if (gb) gb.click();
      ok(Coin.get('1') === g1 - 100 && Coin.get('0') === g0, 'o presente não saiu da moeda do reino: ' + purse());
      UI.close();
      // o rei: nome e gravação na aba Moeda (numa página); a moeda desvalorizada baixa para onde ela vai
      Game.becomeRuler(3, 'teste');
      ok(Coin.home() === '3', 'a moeda de casa do rei não é a do reino dele');
      Reinado.go('k:3', 'moeda');
      ok(UI.panel.querySelector('.cm-prev') && UI.panel.querySelectorAll('.cm-marks .hpick').length === 13, 'a aba Moeda não mostra a moeda e as 13 gravações');
      ok(UI.panel.querySelectorAll('.kpages .kpage').length === 1, 'a aba Moeda não cabe numa página: ' + UI.panel.querySelectorAll('.kpages .kpage').length);
      UI.panel.querySelector('.cm-marks button[data-v="lion"]').click();
      ok(Coin.def('3').mark === 'lion', 'escolher a gravação não mudou a moeda');
      Dialog.prompt = (o, f) => f('ducado'); UI.act('coinName', { c: '3' }); Dialog.prompt = dp;
      ok(Coin.full('3') === 'Ducado de Valáquia', 'mudar o nome não mudou a moeda: ' + Coin.full('3'));
      const t0 = Coin.targets()[3].t; Reign.debase(); const t1 = Coin.targets()[3];
      ok(t1.deb === 1 && t1.t < t0, 'desvalorizar não baixou o valor da moeda do reino: ' + t0 + ' → ' + t1.t);
      UI.close();
      // salvar e carregar: as bolsas, os valores, o nome e o lugar das casas de câmbio
      const before = purse(), v0 = Coin.val('0'), pos3 = JSON.stringify(Coin.S().pos[3]), here = Coin.here(), gold = P.gold;
      Game.save(); await Game.load(G.slot || 1);
      ok(purse() === before, 'as bolsas mudaram depois de carregar: ' + before + ' → ' + purse());
      ok(Coin.here() === here && P.gold === gold, 'o ouro daqui mudou depois de carregar: ' + gold + ' → ' + P.gold);
      ok(Coin.val('0') === v0 && Coin.full('3') === 'Ducado de Valáquia' && JSON.stringify(Coin.S().pos[3]) === pos3 && Coin.struct(3), 'o valor, o nome ou a Casa de Câmbio mudaram depois de carregar');
      // a herança: as bolsas viram uma só (pelo valor) antes da divisão entre os filhos
      Families.ensurePlayer(); Game.birth('Ana', 'f'); Game.birth('Beto', 'm');
      const kids = G.people.filter(p => p.kin === 'child' && p.alive), beto = kids.find(p => p.name === 'Beto');
      for (const k of kids) { k.age = 22; k.purse = 0; }
      Coin.S().purse = { s: 100, 0: 60 }; Coin.S().v[0] = 1.5; Coin.ver++;
      const tot = Coin.total(), n = kids.length;
      Game.continueAs(beto.id); UI.close();
      const ks = Object.keys(Coin.S().purse);
      ok(ks.length === 1 && Math.abs(Coin.total() - Math.floor(tot / n)) <= 2, `a herança não juntou as bolsas (${tot} em ${n} filhos): ` + purse());
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
