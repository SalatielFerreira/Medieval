'use strict';
// Medidor de desempenho (Ajustes → Tela → Na tela → "Medidor de desempenho"): um quadrinho no canto de baixo, à
// esquerda, com os quadros por segundo, o pior quadro do último segundo e quanto do quadro o jogo gasta (atualizar +
// desenhar). Serve para ver no seu computador onde o jogo engasga. Desligado, não mede nada.
const FpsMeter = {
  el: null, n: 0, worst: 0, work: 0, last: 0, t0: 0, upd: 0,
  on() { return !!(G.settings && G.settings.fps); },
  box() {
    if (!this.el) { this.el = document.createElement('div'); this.el.id = 'fpsMeter'; document.body.appendChild(this.el); }
    return this.el;
  },
  frame(start, end) {
    if (this.last) { const gap = start - this.last; this.n++; if (gap > this.worst) this.worst = gap; }
    this.last = start; this.work += end - start + this.upd; this.upd = 0;
    if (!this.t0) this.t0 = start;
    if (start - this.t0 >= 1000) {
      const fps = Math.round(this.n * 1000 / (start - this.t0)), w = this.n ? this.work / this.n : 0;
      const el = this.box(); el.classList.toggle('bad', fps < 45 || this.worst > 50);
      el.textContent = `${fps} fps · pior ${Math.round(this.worst)} ms · jogo ${w.toFixed(1)} ms`;
      this.n = 0; this.worst = 0; this.work = 0; this.t0 = start;
    }
  },
  sync() { const on = this.on(); if (!on && this.el) { this.el.remove(); this.el = null; } if (!on) { this.last = 0; this.t0 = 0; } },
};
{
  const up0 = Game.update.bind(Game);
  Game.update = function (dt) { if (!FpsMeter.on()) return up0(dt); const t = performance.now(); try { return up0(dt); } finally { FpsMeter.upd += performance.now() - t; } };
  const rd0 = Game.render.bind(Game);
  Game.render = function (...a) { if (!FpsMeter.on()) return rd0(...a); const t = performance.now(); try { return rd0(...a); } finally { FpsMeter.frame(t, performance.now()); } };
  const as0 = Game.applySettings.bind(Game);
  Game.applySettings = function (...a) { const r = as0(...a); FpsMeter.sync(); return r; };
  // a chave na aba Tela (quadro "Na tela")
  const tl0 = AX.tela.bind(AX);
  AX.tela = function (s) {
    const h = tl0(s), sw = this.sw(s, 'fps', '⏱️', '70,214,232', 'Medidor de desempenho', 'quadros por segundo e o pior quadro, no canto da tela');
    const i = h.indexOf('<div class="ax-in">', h.indexOf('ax-show')); if (i < 0) return h;
    const j = i + '<div class="ax-in">'.length; return h.slice(0, j) + sw + h.slice(j);
  };
}
