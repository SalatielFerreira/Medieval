'use strict';
// 🛡️ Brasões das famílias: o seu é montado ao criar o herói (Menu.armsCard) e pode ser mudado em Portfólio → Família;
// o de cada família do mundo é sorteado uma vez (Families.arms). Os desenhos e o editor estão em js/emblems.js.
// 🛡️ Uma janela de brasão para tudo o que é seu (Portfólio → Família, a janela do portão da fortaleza, Reinado → Brasão
// e a janela das religiões): a sua casa e a cor dela, a sua fortaleza (no começo, o brasão da casa) e a religião do seu
// reino (qual das 7 fés e a bandeira dela no reino; mudar de fé custa −15 de felicidade do povo).
const HOUSE_COLS = ARMS_TINCTURES.concat(['#e8e4dc', '#f2c45a']);
const ArmsWin = {
  pick(a) { return { field: a.field, metal: a.metal, division: a.division || 'plain', charge: a.charge, chargeCol: a.chargeCol || null }; },
  // o que cada janela edita: { title, sub, name, load(), save(a), extra(a, at), onKey(k, v, a) }
  def(kind, id) {
    if (kind === 'fort') {
      const f = Fort.get(id); if (!f) return null;
      return { title: '🛡️ Brasão da fortaleza', sub: Fort.name(f), name: Fort.name(f), saveTxt: 'Guardar o brasão',
        load: () => this.pick(Fort.arms(f)),
        save: a => { Fort.setArms(f, a); UI.msg(`🛡️ O brasão de ${Fort.name(f)} foi guardado: a bandeira nova já tremula nos portões.`, 'gold'); },
        extra: () => `<div class="aed-sec aed-x">A sua casa</div><button class="aed-house" data-ae="1" data-k="_house" data-v="1">🛡️ Usar o brasão da casa ${UI.esc(G.surname || '')}</button>`,
        onKey: (k, v, a) => { if (k !== '_house') return false; Object.assign(a, this.pick(Families.arms(Families.ensurePlayer()))); return true; } };
    }
    if (kind === 'faith') {
      const ci = +id, c = G.civs[ci]; if (!c || c.ruler !== 'player') return null;
      return { title: '⛪ Religião do reino', sub: CIV_DEFS[ci].name, name: CIV_DEFS[ci].short, saveTxt: 'Guardar a religião',
        load: () => Object.assign(this.pick(Religion.look(ci)), { _rel: Religion.of(ci) }),
        save: a => { const r = a._rel; if (r !== Religion.of(ci)) Religion.decree(ci, r); Religion.setLook(ci, a); if (r === Religion.of(ci)) UI.msg(`⛪ A bandeira do ${RELIGIONS[r].name} em ${CIV_DEFS[ci].short} foi guardada.`, 'gold'); },
        extra: (a, at) => { const cur = Religion.of(ci);
          return `<div class="aed-sec aed-x">Religião do reino</div><div class="aed-rel">${Object.entries(RELIGIONS).map(([k, r]) => `<button class="${a._rel === k ? 'on' : ''}" ${at('_rel', k)} title="${UI.esc(r.about)}">${Religion.flag(k, 24, 16)}<small>${r.name}</small></button>`).join('')}</div>
            <small class="aed-note ${a._rel !== cur ? 'bad' : ''}">${a._rel !== cur ? `Ao guardar, ${CIV_DEFS[ci].short} troca o ${RELIGIONS[cur].name} pelo ${RELIGIONS[a._rel].name}: o povo estranha (−15 de felicidade) e os reinos da mesma fé se aproximam.` : `Fé de hoje: ${RELIGIONS[cur].name}. Dom dos fiéis: ${RELIGIONS[cur].gift}`}</small>`; },
        onKey: (k, v, a) => { if (k !== '_rel' || !RELIGIONS[v]) return false; a._rel = v; Object.assign(a, Religion.defLook(v)); return true; } };
    }
    const fam = Families.ensurePlayer();
    return { title: '🛡️ Brasão e cor da sua casa', sub: 'Casa ' + G.surname, name: 'Casa ' + G.surname, saveTxt: 'Guardar o brasão',
      load: () => Object.assign(this.pick(Families.arms(fam)), { _col: EmbCol.hex(fam.color || '#a8791a') }),
      save: a => { fam.arms = this.pick(a); if (a._col) fam.color = a._col; UI.msg('🛡️ O brasão e a cor da sua casa foram guardados.', 'gold'); },
      extra: (a, at) => `<div class="aed-sec aed-x">Cor da casa <span>etiquetas da família, ranking e bandeiras dos negócios</span></div>${ArmsEdit.sw('_col', HOUSE_COLS, a._col, at)}` };
  },
};
UI.showArmsEdit = function (kind = 'house', id) {
  const S = UI.sel, T = ArmsWin.def(kind, id);
  if (!T) { UI.msg(kind === 'faith' ? 'Só o rei muda a religião do reino.' : 'Esse lugar não está mais todo fechado por muros e portões.', 'bad'); return; }
  if (!S.armsDraft || S.armsKind !== kind || S.armsId !== id) { S.armsDraft = T.load(); S.armsKind = kind; S.armsId = id; }
  UI.open(T.title, `<div class="aed aed-win" id="winArms"></div>
    <div class="act-row aed-save"><button class="primary" data-act="armsSave">✔ ${T.saveTxt}</button><button data-act="armsCancel">Voltar sem mudar</button></div>`, 'showArmsEdit', [kind, id], T.sub);
  ArmsEdit.mount(document.getElementById('winArms'), S.armsDraft, null, T.name, { extra: T.extra, onKey: T.onKey });
};
{
  // abrir, guardar e voltar para onde estava
  const back = () => { const b = UI.sel.armsBack; UI.sel.armsDraft = null; UI.sel.armsBack = null; if (b && typeof UI[b.fn] === 'function') UI[b.fn](...(b.args || [])); else UI.close(); };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'armsEdit') { const kind = d.kind || 'house', id = d.id !== undefined ? +d.id : undefined; UI.sel.armsBack = UI.cur && UI.cur.fn !== 'showArmsEdit' ? { fn: UI.cur.fn, args: UI.cur.args } : null; UI.sel.armsDraft = null; UI.showArmsEdit(kind, id); return; }
    if (a === 'armsSave') { const S = UI.sel, T = ArmsWin.def(S.armsKind, S.armsId); if (T && S.armsDraft) T.save(S.armsDraft); back(); return; }
    if (a === 'armsCancel') { back(); return; }
    return a0(a, d);
  };
}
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
