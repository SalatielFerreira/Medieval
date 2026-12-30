// O líder muda o nome da sociedade: só o Grão-Mestre (ou quem fundou a sua); o nome vale no jogo todo (as peças do
// uniforme também), fica no jogo salvo e um jogo novo volta aos nomes de sempre.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const out = [], ok = (c, t) => { if (!c) out.push(t); };
      UI.msg = () => {}; UI.banner = () => {}; P.god = true; P.gold = 50000; Secret.seed();
      const k = 'merchants', base = SECRET_SOC[k].name, K = KOrders.S();
      Object.assign(K, { key: k, pts: 0, viol: 0, mission: null, since: G.day }); G.fame = 0;
      Dialog.prompt = (o, y) => y && y('Ordem do Sol Nascente');
      ok(!Soc2.leader() && !SocNames.rename('Ordem do Sol Nascente') && SECRET_SOC[k].name === base, 'quem não é líder mudou o nome da sociedade');
      ok(!Soc2.memberPage().includes('data-op="rename"'), 'o botão de renomear aparece para quem não é líder');
      K.pts = 1e6; G.fame = 500; ok(Soc2.leader(), 'o Grão-Mestre não é o líder');
      ok(Soc2.memberPage().includes('data-op="rename"'), 'o líder não tem o botão de renomear');
      UI.act('ko', { op: 'rename' });
      ok(SECRET_SOC[k].name === 'Ordem do Sol Nascente' && KOrders.def().name === 'Ordem do Sol Nascente', 'o nome da sociedade não mudou');
      ok(!ITEMS['ko_tabard_' + k] || ITEMS['ko_tabard_' + k].name.endsWith('Ordem do Sol Nascente'), 'o uniforme ficou com o nome antigo');
      ok(!SocNames.rename('ab'), 'aceitou um nome curto demais');
      await Game.save(); SECRET_SOC[k].name = base; await Game.load(3);
      ok(SECRET_SOC[k].name === 'Ordem do Sol Nascente', 'o nome novo não voltou ao carregar o jogo');
      await Game.newGame({ name: 'Teste', surname: 'Silva', sex: 'm', age: 25, hair: '#5a3a1a', skin: '#f0c896', slot: 3, diff: 'normal' });
      ok(G.state === 'play', 'o jogo novo não começou');
      ok(SECRET_SOC[k].name === base, 'o jogo novo ficou com o nome que o líder escolheu no outro jogo');
      return out;
    });
    fails.push(...out);
    if (errors.length) fails.push('erros: ' + errors.slice(0, 3).join(' | '));
  } finally { await close(); }
  return fails;
};
