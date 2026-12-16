'use strict';
// 👑 Fundar o reino: antes de erguer o castelo (Construção → Moradia → Castelo), o jogo pergunta a cultura e a
// religião do reino novo. A cultura dá a arquitetura das casas e do castelo (js/arquitetura.js), o título do soberano
// (Rei, Faraó, Sultão, Imperador...), se ele é Reino ou Império, os nomes das vilas e o gosto do povo; a religião vale
// para o reino todo (templo e dom da fé). O material só é gasto quando você confirma.
const FoundRealm = {
  // a cultura do castelo mais perto (o ponto de partida da escolha)
  near(tx, ty) {
    let best = 0, bd = 1e9;
    for (let c = 0; c < BASE_CIVS; c++) { const cp = World.capitals[c]; if (!cp) continue; const d = U.dist(cp.x, cp.y, tx, ty); if (d < bd) { bd = d; best = c; } }
    return Religion.cultureIdx(best);
  },
  kind(cu) { return /^Império/.test(CIV_DEFS[cu].name) ? 'Império' : 'Reino'; },
  title(cu) { return CIV_DEFS[cu].title[P.sex === 'f' ? 1 : 0]; },
  ask(tx, ty) {
    UI.sel.realmPick = { tx, ty, cu: this.near(tx, ty), rel: Religion.mine() || 'sol' };
    G.placing = null;
    this.show();
  },
  show() {
    const S = UI.sel.realmPick; if (!S) return;
    const cu = S.cu, C = CULTURES[cu], st = CULTURE_ARCH[cu], A = ARCH[st], R = RELIGIONS[S.rel], esc = UI.esc;
    const name = `${this.kind(cu)} ${G.surname}`;
    const cults = CULTURES.map((c, i) => `<button class="fr-cu ${i === cu ? 'on' : ''}" data-act="realmCu" data-k="${i}" title="${esc(c.value)}">
      <img src="${Arch.preview(CULTURE_ARCH[i], '#a8791a')}" alt=""><b>${esc(c.people)}</b><small>${esc(ARCH[CULTURE_ARCH[i]].name)} · ${esc(this.title(i))}</small></button>`).join('');
    const rels = Object.keys(RELIGIONS).map(k => `<button class="fr-rel ${k === S.rel ? 'on' : ''}" data-act="realmRel" data-k="${k}" title="${esc(RELIGIONS[k].about)}">${Religion.flag(k, 36, 24)}<span>${esc(RELIGIONS[k].name)}</span></button>`).join('');
    const trad = CIV_RELIGION[cu] && RELIGIONS[CIV_RELIGION[cu]] ? RELIGIONS[CIV_RELIGION[cu]].name : '';
    UI.open('👑 Fundar o reino', `<div class="fr-win">
      <div class="fr-head"><b>${esc(name)}</b><span>${esc(this.title(cu))} ${esc(G.name)}</span><small>A cultura dá a arquitetura das casas e do castelo, o título do soberano e o gosto do povo; a religião vale para o reino todo.</small></div>
      <div class="fr-sec">Cultura</div><div class="fr-cults">${cults}</div>
      <div class="fr-sec">Religião</div><div class="fr-rels">${rels}</div>
      <div class="fr-info"><p><b>${esc(C.icon)} ${esc(C.people)}</b> — ${esc(C.value)}. Arquitetura ${esc(A.name.toLowerCase())}: ${esc(A.desc.toLowerCase())}.${trad ? ` <i>Fé de costume: ${esc(trad)}.</i>` : ''}</p>
        <p><b>${esc(R.name)}</b> — ${esc(R.about)} ${esc(R.gift)}</p></div>
      <div class="act-row"><button class="primary" data-act="realmGo">👑 Fundar o ${esc(name)}</button><button data-act="close">Cancelar</button></div>
    </div>`, 'showFoundRealm', [], 'O material do castelo só é gasto quando você confirma');
  },
  go() {
    const S = UI.sel.realmPick; if (!S) return;
    const b = BUILDINGS.pcastle, err = Game.canBuild('pcastle', S.tx, S.ty);
    if (err) { UI.msg(err, 'bad'); return; }
    if (!Inv.has(b.cost)) { UI.msg('Recursos insuficientes para ' + b.name + '.', 'bad'); return; }
    Inv.pay(b.cost); P.gold -= REALM_GOLD;
    UI.sel.realmPick = null; UI.close();
    Realm.found(S.tx, S.ty, { cu: S.cu, rel: S.rel });
  },
};
UI.showFoundRealm = () => FoundRealm.show();
{
  // erguer o castelo abre a escolha (nada é gasto antes de confirmar)
  const pb0 = Game.placeBuilding.bind(Game);
  Game.placeBuilding = function () {
    if (G.placing !== 'pcastle') return pb0();
    const b = BUILDINGS.pcastle, tx = Math.floor(G.mouse.wx / TILE - b.w / 2 + 0.5), ty = Math.floor(G.mouse.wy / TILE - b.h / 2 + 0.5);
    const err = this.canBuild('pcastle', tx, ty);
    if (err) { UI.msg(err, 'bad'); return; }
    if (!Inv.has(b.cost)) { UI.msg('Recursos insuficientes para ' + b.name + '.', 'bad'); G.placing = null; return; }
    FoundRealm.ask(tx, ty);
  };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    const S = UI.sel.realmPick;
    if (a === 'realmCu' && S) { S.cu = +d.k; FoundRealm.show(); return; }
    if (a === 'realmRel' && S) { if (RELIGIONS[d.k]) S.rel = d.k; FoundRealm.show(); return; }
    if (a === 'realmGo') { FoundRealm.go(); return; }
    return a0(a, d);
  };
}
