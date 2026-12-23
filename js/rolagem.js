'use strict';
// Rolagem que não pula: ao apertar um botão, a janela é redesenhada e as listas internas voltavam ao topo.
// Antes de redesenhar, guarda a rolagem de toda área rolada da janela; depois, se ainda é a mesma janela e a mesma
// aba, devolve cada uma ao lugar. Fica por último na lista de carregamento para envolver todos os outros embrulhos
// de UI.act e UI.open (inclusive os que remontam a janela em colunas e páginas depois de abrir).
const Rolagem = {
  // só as áreas que de fato rolaram (anotadas pelo evento de rolagem): olhar a janela inteira obrigava o navegador a
  // calcular cada linha das listas compridas (as que só se desenham quando aparecem) e travava a troca de abas
  seen: new Set(),
  // e as áreas que rolam de costume (poucas: ler a rolagem delas é barato), para quando a rolagem muda por código
  BOXES: '.pb, .scroll, .kscroll, .list, .tp-clist, .tp-plist, .sv-pl, .bk3-list, .bk3-body, .snav-body, [data-scroll]',
  // a "vista": a janela, os argumentos e a aba escolhida (trocar de aba começa do topo)
  sig() {
    const c = UI.cur; if (!c) return '';
    let s = c.fn + '|' + JSON.stringify(c.args || []);
    for (const el of UI.panel.querySelectorAll('.tab.on, .bk3-tab.on, .snav-i.on')) s += '|' + (el.dataset.k || el.dataset.op || el.textContent.slice(0, 24));
    return s;
  },
  // nome de cada área: etiqueta + classes + posição entre as iguais (o mesmo nome acha a área nova depois de redesenhar)
  key(el) { return el.tagName + (el.classList.length ? '.' + [...el.classList].join('.') : ''); },
  sel(k) { return k.replace(/\.([^.]+)/g, (m, c) => '.' + CSS.escape(c)); },
  snap() {
    const out = []; if (!UI.cur || UI.panel.classList.contains('hidden')) return out;
    for (const el of this.seen) if (!el.isConnected || !UI.panel.contains(el)) this.seen.delete(el);
    for (const el of new Set([...this.seen, ...UI.panel.querySelectorAll(this.BOXES)])) {
      if (!el.scrollTop && !el.scrollLeft) continue;
      const k = this.key(el);
      out.push([k, [...UI.panel.querySelectorAll(this.sel(k))].indexOf(el), el.scrollTop, el.scrollLeft]);
    }
    return out;
  },
  put(list) {
    for (const [k, i, t, l] of list) {
      const el = UI.panel.querySelectorAll(this.sel(k))[i];
      if (!el) continue;
      if (t && el.scrollTop !== t) el.scrollTop = t;
      if (l && el.scrollLeft !== l) el.scrollLeft = l;
    }
  },
  // roda f guardando e devolvendo a rolagem (só se continuou na mesma vista)
  keep(f) {
    if (this.busy || !UI.cur) return f();
    const s0 = this.sig(), list = this.snap();
    if (!list.length) return f();
    this.busy = true; let r;
    try { r = f(); } finally { this.busy = false; }
    if (UI.cur && this.sig() === s0) { this.put(list); requestAnimationFrame(() => { if (UI.cur && this.sig() === s0) this.put(list); }); }
    return r;
  },
};
{
  document.addEventListener('scroll', e => { const t = e.target; if (t && t.nodeType === 1 && UI.panel && UI.panel.contains(t)) Rolagem.seen.add(t); }, { capture: true, passive: true });
  const act0 = UI.act.bind(UI);
  const LEAVE = new Set(['wnav', 'wback', 'close']); // (sair da janela: não há rolagem a devolver)
  UI.act = function (a, d) { return LEAVE.has(a) ? act0(a, d) : Rolagem.keep(() => act0(a, d)); };
  const open0 = UI.open.bind(UI);
  // (abrir OUTRA janela não guarda nada: a rolagem só volta na mesma vista — ler as áreas da janela velha só atrasava a troca)
  UI.open = function (...a) { if (UI.cur && a[2] !== UI.cur.fn) return open0(...a); return Rolagem.keep(() => open0(...a)); };
}
