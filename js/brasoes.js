'use strict';
// 🛡️ Brasões das famílias: o seu é montado ao criar o herói (Menu.armsCard) e pode ser mudado em Portfólio → Família;
// o de cada família do mundo é sorteado uma vez (Families.arms). Os desenhos e o editor estão em js/emblems.js.
UI.showArmsEdit = function () {
  const f = Families.ensurePlayer(), a = UI.sel.armsDraft || (UI.sel.armsDraft = Object.assign({}, Families.arms(f)));
  UI.open('🛡️ Brasão da sua casa', `<div class="aed aed-win" id="winArms"></div>
    <div class="act-row aed-save"><button class="primary" data-act="armsSave">✔ Guardar o brasão</button><button data-act="armsCancel">Voltar sem mudar</button></div>`, 'showArmsEdit', [], 'Casa ' + G.surname);
  ArmsEdit.mount(document.getElementById('winArms'), a, null, 'Casa ' + G.surname);
};
{
  // o brasão montado no começo vai para a sua casa
  const ng0 = Game.newGame.bind(Game);
  Game.newGame = async function (opts, ...rest) {
    const r = await ng0(opts, ...rest);
    if (G.state === 'play' && opts && opts.arms && opts.arms.charge) Families.ensurePlayer().arms = Object.assign({}, opts.arms);
    return r;
  };
}
if (!WIDE_PANELS.includes('showArmsEdit')) WIDE_PANELS.push('showArmsEdit'); // o editor de brasão precisa de espaço
// os emblemas das sociedades já carregados (o templo é desenhado uma vez e guardado)
for (const k in SECRET_SOC) Emblem.img(Secret.embKey(SECRET_SOC[k]), SECRET_SOC[k].cross || '#e8d8a0');
