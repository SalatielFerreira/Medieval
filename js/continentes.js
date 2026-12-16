'use strict';
// Os três continentes nas janelas (terreno 15). As janelas que mostram todos os reinos um por linha (Corte e reinos,
// Lideranças...) ganham abas por continente — Hiperbórea (5), Akkad (3) e Tianxia (2) —, assim cada página mostra no
// máximo cinco reinos e cabe sem rolar. A aba começa no continente do seu reino (ou onde o herói nasceu).
const Isles = {
  on() { return !!World.isleOf; },
  // o continente de um reino (1 a 3)
  of(ci) { return World.civIsle(ci) || (CIV_DEFS[ci] && CIV_DEFS[ci].isle) || 1; },
  def(id) { return ISLES[id - 1] || null; },
  // o continente "da casa": o do seu reino principal, ou onde o herói nasceu
  home() {
    const mine = (G.civs || []).find(c => c && !c.dead && c.ruler === 'player' && (G.mainRealm === undefined || G.mainRealm === null || c.id === G.mainRealm)) || (G.civs || []).find(c => c && !c.dead && c.ruler === 'player');
    return mine ? this.of(mine.id) : (G.startIsle || 1);
  },
  // a aba escolhida numa janela (key = nome da janela)
  cur(key) { const S = UI.sel.isleTab || (UI.sel.isleTab = {}), v = S[key]; return ISLES.some(d => d.id === v) ? v : this.home(); },
  // os reinos (objetos de G.civs) da aba escolhida
  pick(key, civs) { if (!this.on()) return civs; const il = this.cur(key); return civs.filter(c => this.of(c.id) === il); },
  // as abas (com quantos reinos cada continente tem na lista)
  tabs(key, civs) {
    if (!this.on()) return '';
    const il = this.cur(key);
    return `<div class="tabs subtabs isle-tabs">${ISLES.map(d => { const n = civs.filter(c => this.of(c.id) === d.id).length;
      return `<button class="tab ${d.id === il ? 'on' : ''}" data-act="isleTab" data-k="i${d.id}" data-w="${key}" title="${UI.esc(d.title)}: ${UI.esc(d.motto)}">${d.icon} ${UI.esc(d.name)} <small>${n}</small></button>`; }).join('')}</div>`;
  },
};

{
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a !== 'isleTab') return a0(a, d);
    (UI.sel.isleTab || (UI.sel.isleTab = {}))[d.w] = +String(d.k).slice(1);
    if (UI.cur && typeof UI[UI.cur.fn] === 'function') UI[UI.cur.fn](...(UI.cur.args || []));
  };
}
