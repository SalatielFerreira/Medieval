'use strict';
// 🏛️ Arquitetura: cada cultura constrói do seu jeito. As casas, os telhados e o topo das torres dos castelos de um
// reino seguem o estilo da cultura dele (Medieval, Mourisca, Nórdica, Eslava, Grega, Mesopotâmica, de Pedra, Egípcia,
// Japonesa e Otomana); a cor do reino continua no telhado (ou na faixa de azulejo, nos terraços). O que é seu e das
// vilas livres fica no estilo Medieval. World.drawStruct chama Arch.roof, Arch.house, Arch.stone e Arch.tower.
const ARCH = {
  feudal:       { name: 'Medieval',     desc: 'Reboco e madeira, telhados de telha', wall: '#d8c39a', stone: ['#8b8d93', '#5f6167', '#9a9ca2', '#7f8187'] },
  mourisco:     { name: 'Mourisca',     desc: 'Paredes caiadas, arcos em ferradura e terraços com ameias', wall: '#efe6d4', stone: ['#cdb48a', '#9a8460', '#d8c098', '#bea677'] },
  nordico:      { name: 'Nórdica',      desc: 'Salões de troncos e telhados íngremes com cabeças de dragão', wall: '#7a5634', stone: ['#7d776c', '#56524a', '#8a8478', '#6e695f'] },
  eslava:       { name: 'Eslava',       desc: 'Enxaimel escuro sobre parede branca e torres pontudas', wall: '#ece4d4', stone: ['#86888c', '#5a5c60', '#96989c', '#7a7c80'] },
  grego:        { name: 'Grega',        desc: 'Mármore branco, colunas e frontões', wall: '#eeeae2', stone: ['#d4d0c6', '#a09c92', '#e2ded4', '#c6c2b8'] },
  mesopotamico: { name: 'Mesopotâmica', desc: 'Tijolo de barro, ameias em degraus e azulejo azul', wall: '#c9a46a', stone: ['#b8945a', '#8a6c3e', '#c6a266', '#a88650'] },
  pedra:        { name: 'De pedra',     desc: 'Pedra cinzenta, portas em arco e telhados de ardósia', wall: '#a9a8a2', stone: ['#7c7e84', '#505258', '#8a8c92', '#6e7076'] },
  egipcio:      { name: 'Egípcia',      desc: 'Arenito, paredes inclinadas e cornijas pintadas', wall: '#dcc48e', stone: ['#d2b87e', '#a08850', '#dec68e', '#c4aa70'] },
  japones:      { name: 'Japonesa',     desc: 'Madeira escura, painéis de papel e telhados curvos', wall: '#f0ece0', stone: ['#8c8e92', '#5c5e62', '#e8e4da', '#7e8084'] },
  otomano:      { name: 'Otomana',      desc: 'Paredes caiadas, arcos pontudos, cúpulas e minaretes', wall: '#f2ede4', stone: ['#d6d0c2', '#a49e90', '#e4dfd2', '#c8c2b4'] },
};
// o estilo de cada cultura (mesma ordem de CULTURES em js/religion.js)
const CULTURE_ARCH = ['feudal', 'mourisco', 'nordico', 'eslava', 'grego', 'mesopotamico', 'pedra', 'egipcio', 'japones', 'otomano'];

const Arch = {
  // o estilo das construções de um reino (fora de reino: Medieval)
  of(civ) { return typeof civ === 'number' && civ >= 0 && CIV_DEFS[civ] ? CULTURE_ARCH[Religion.cultureIdx(civ)] || 'feudal' : 'feudal'; },
  def(st) { return ARCH[st] || ARCH.feudal; },
  mix(a, b, k) { return EmbCol.mix(EmbCol.hex(a), EmbCol.hex(b), k); },
  // pincéis no quadro da construção (X, Y = canto de cima na tela)
  pen(ctx, X, Y) {
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(X + x), Math.round(Y + y), w, h); };
    const P = (pts, c, inside) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X + pts[0], Y + pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(X + pts[i], Y + pts[i + 1]); ctx.closePath(); ctx.fill(); if (inside) { ctx.save(); ctx.clip(); inside(); ctx.restore(); } };
    const C = (x, y, r, a0, a1, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X + x, Y + y); ctx.arc(X + x, Y + y, r, a0, a1); ctx.closePath(); ctx.fill(); };
    const L = (x0, y0, x1, y1, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw || 1; ctx.beginPath(); ctx.moveTo(X + x0, Y + y0); ctx.lineTo(X + x1, Y + y1); ctx.stroke(); };
    return { R, P, C, L };
  },

  // ---------------------------------------------------------------- o telhado (x, y, largura, altura; col = cor do reino)
  roof(ctx, X, Y, x, y, ww, hh, col, st) {
    const { R, P, C, L } = this.pen(ctx, X, Y), b = y + hh, mid = x + ww / 2;
    const lines = (c, step, x0 = x, w0 = ww, y0 = y + step) => { for (let k = y0; k < b; k += step) R(x0, k, w0, 1, c); };
    switch (st) {
      case 'pedra': {
        const c = this.mix(col, '#46505a', 0.5);
        P([x - 3, b, x + 10, y - 2, x + ww - 10, y - 2, x + ww + 3, b], c, () => lines(U.shade(c, -0.18), 4, x - 3, ww + 6, y + 2));
        R(x + ww - 18, y - 6, 6, 10, '#6a6a6e'); R(x + ww - 19, y - 7, 8, 2, '#505054');
        return;
      }
      case 'nordico': {
        const c = this.mix(col, '#4a3020', 0.45);
        P([x - 5, b + 2, mid - 3, y - 8, mid + 3, y - 8, x + ww + 5, b + 2], c, () => lines(U.shade(c, -0.15), 4, x - 5, ww + 10, y - 4));
        R(x - 5, b, ww + 10, 2, U.shade(c, -0.3));
        L(mid, y - 5, mid - 8, y - 15, '#3a2414', 2.5); L(mid, y - 5, mid + 8, y - 15, '#3a2414', 2.5);
        R(mid - 11, y - 17, 4, 3, '#3a2414'); R(mid + 7, y - 17, 4, 3, '#3a2414');
        return;
      }
      case 'eslava': {
        const c = this.mix(col, '#2e2a30', 0.35);
        P([x - 3, b, x + ww * 0.32, y - 4, x + ww * 0.68, y - 4, x + ww + 3, b], c, () => { ctx.fillStyle = U.shade(c, -0.2); for (let k = x - 1; k < x + ww + 2; k += 4) ctx.fillRect(Math.round(X + k), Math.round(Y + y - 4), 1, hh + 4); });
        R(mid - 0.5, y - 14, 1.5, 10, '#3a3030'); C(mid + 0.25, y - 9, 3.5, 0, Math.PI * 2, this.mix(col, '#d8b040', 0.65));
        return;
      }
      case 'grego': {
        const c = this.mix(col, '#b4583a', 0.5), top = y + hh * 0.3;
        P([x - 2, b - 4, x + 4, top + 4, x + ww - 4, top + 4, x + ww + 2, b - 4], U.shade(c, -0.1));
        P([x - 4, b - 4, mid, top, x + ww + 4, b - 4], '#e8e4da');
        P([x + 4, b - 6, mid, top + 4, x + ww - 4, b - 6], this.mix('#e8e4da', col, 0.35));
        R(x - 4, b - 4, ww + 8, 4, '#f2efe8'); R(x - 4, b - 1, ww + 8, 1, '#b8b4aa');
        return;
      }
      case 'mourisco': case 'mesopotamico': case 'egipcio': {
        const S = { mourisco: ['#e2d6bc', '#f2eadb'], mesopotamico: ['#b99560', '#c9a46a'], egipcio: ['#cfb27a', '#e2cc96'] }[st];
        R(x + 2, y + hh * 0.35, ww - 4, hh * 0.65 - 6, S[0]);                 // o terraço, visto de cima
        R(x + 2, y + hh * 0.35, ww - 4, 2, U.shade(S[0], -0.12)); R(x + 2, y + hh * 0.35, 2, hh * 0.65 - 6, U.shade(S[0], -0.08)); R(x + ww - 4, y + hh * 0.35, 2, hh * 0.65 - 6, U.shade(S[0], -0.08));
        if (st === 'egipcio') {                                              // a cornija côncava, listrada
          P([x - 2, b - 8, x + ww + 2, b - 8, x + ww, b, x, b], S[1]);
          for (let k = x; k < x + ww; k += 4) R(k, b - 8, 2, 3, (k / 4) % 2 ? col : '#2c6aa0');
          R(x, b - 1, ww, 1, U.shade(S[1], -0.3));
        } else {
          R(x, b - 6, ww, 6, S[1]); R(x, b - 1, ww, 1, U.shade(S[1], -0.25));
          if (st === 'mourisco') { for (let k = x + 1; k < x + ww - 4; k += 8) P([k, b - 6, k + 3, b - 11, k + 6, b - 6], S[1]); R(x, b - 3, ww, 2, col); }
          else { for (let k = x + 1; k < x + ww - 5; k += 9) { R(k, b - 8, 6, 2, S[1]); R(k + 1, b - 10, 4, 2, S[1]); R(k + 2, b - 12, 2, 2, S[1]); } R(x, b - 4, ww, 3, '#2c5fa8'); for (let k = x + 3; k < x + ww - 2; k += 6) R(k, b - 3, 1, 1, '#e8c040'); R(x, b - 6, ww, 1, col); }
        }
        return;
      }
      case 'japones': {
        const c = this.mix(col, '#34383f', 0.55);
        ctx.fillStyle = c; ctx.beginPath();
        ctx.moveTo(X + x - 9, Y + b - 7); ctx.quadraticCurveTo(X + x - 2, Y + b + 1, X + x + 8, Y + b);
        ctx.lineTo(X + x + ww - 8, Y + b); ctx.quadraticCurveTo(X + x + ww + 2, Y + b + 1, X + x + ww + 9, Y + b - 7);
        ctx.lineTo(X + x + ww - 12, Y + y + 4); ctx.lineTo(X + x + 12, Y + y + 4); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.clip(); lines(U.shade(c, -0.25), 4, x - 9, ww + 18, y + 7); ctx.restore();
        R(x + 10, y + 1, ww - 20, 4, U.shade(c, -0.35)); R(x + 8, y - 1, 3, 3, U.shade(c, -0.35)); R(x + ww - 11, y - 1, 3, 3, U.shade(c, -0.35));
        return;
      }
      case 'otomano': {
        const c = this.mix(col, '#7a8c9c', 0.55), r = Math.min(ww * 0.34, hh), cy = b - 7;
        R(x + 2, b - 7, ww - 4, 7, '#e6dfd0'); R(x + 2, b - 2, ww - 4, 2, col);
        R(mid - r - 1, cy - 2, 2 * r + 2, 3, '#d4ccbc');
        C(mid, cy - 1, r, Math.PI, Math.PI * 2, c);
        C(mid - r * 0.3, cy - r * 0.55, r * 0.28, 0, Math.PI * 2, U.rgba('#ffffff', 0.18));
        R(mid - 0.5, cy - r - 7, 1.5, 7, '#c89a2a'); C(mid + 0.25, cy - r - 9, 2.2, 0, Math.PI * 2, '#d4a830');
        return;
      }
    }
    // Medieval: o telhado de telhas de sempre
    P([x - 3, b, x + 6, y, x + ww - 6, y, x + ww + 3, b], col); lines(U.shade(col, -0.12), 5);
  },

  // ---------------------------------------------------------------- as paredes, a porta e as janelas de uma casa
  // (w × h = a casa; as paredes vão de y = 24 até h - 4; as janelas acesas ficam sempre no mesmo lugar)
  house(ctx, X, Y, w, h, wallCol, col, st, lit, glow) {
    const { R, P, C, L } = this.pen(ctx, X, Y);
    const win = (x, y, c) => R(x, y, 8, 8, c || '#2a2a3a');
    const arch = (x, y, ww, hh, c) => { R(x, y + ww / 2, ww, hh - ww / 2, c); C(x + ww / 2, y + ww / 2, ww / 2, Math.PI, Math.PI * 2, c); };
    const wall = st === 'feudal' ? wallCol : this.mix(this.def(st).wall, wallCol, 0.15);
    switch (st) {
      case 'pedra':
        R(6, 24, w - 12, h - 28, wall); for (let y = 28; y < h - 6; y += 6) { R(6, y, w - 12, 1, U.shade(wall, -0.15)); for (let x = 10 + (y % 12 ? 6 : 0); x < w - 8; x += 12) R(x, y - 5, 1, 5, U.shade(wall, -0.12)); }
        R(6, h - 8, w - 12, 4, U.shade(wall, -0.25)); arch(w / 2 - 6, h - 24, 12, 20, '#4a3220'); win(12, 32); win(w - 20, 32);
        break;
      case 'nordico':
        R(6, 24, w - 12, h - 28, wall); for (let y = 26; y < h - 6; y += 5) R(6, y, w - 12, 1, U.shade(wall, -0.25));
        for (let y = 27; y < h - 6; y += 5) { C(6, y, 2, 0, Math.PI * 2, U.shade(wall, 0.15)); C(w - 6, y, 2, 0, Math.PI * 2, U.shade(wall, 0.15)); }
        R(w / 2 - 6, h - 22, 12, 18, '#3a2414'); R(w / 2 - 7, h - 23, 14, 2, U.shade(col, -0.2)); win(12, 32, '#1e1a16'); win(w - 20, 32, '#1e1a16');
        R(11, 31, 1, 10, '#3a2414'); R(w - 13, 31, 1, 10, '#3a2414');
        break;
      case 'eslava': {
        R(6, 24, w - 12, h - 28, wall); const tb = '#3a2a22';
        R(6, 24, 3, h - 28, tb); R(w - 9, 24, 3, h - 28, tb); R(6, 24, w - 12, 3, tb); R(6, 42, w - 12, 2, tb); R(w / 2 - 9, 24, 2, h - 28, tb); R(w / 2 + 7, 24, 2, h - 28, tb);
        L(9, 42, w / 2 - 9, 27, tb, 2); L(w - 9, 42, w / 2 + 9, 27, tb, 2);
        R(w / 2 - 5, h - 22, 10, 18, '#5a3a1e'); win(12, 32); win(w - 20, 32); R(15, 32, 1, 8, wall); R(12, 35, 8, 1, wall); R(w - 17, 32, 1, 8, wall); R(w - 20, 35, 8, 1, wall);
        R(6, h - 8, w - 12, 4, U.shade(wall, -0.2));
        break;
      }
      case 'grego':
        R(6, 24, w - 12, h - 28, wall);
        for (const x of [7, 19, w - 23, w - 11]) { R(x, 26, 4, h - 34, '#fbf9f4'); R(x + 3, 26, 1, h - 34, '#c8c4ba'); R(x - 1, 24, 6, 2, '#d8d4ca'); }
        R(w / 2 - 5, h - 22, 10, 18, '#4a3a2a'); win(12, 32, '#3a3a44'); win(w - 20, 32, '#3a3a44');
        R(4, h - 8, w - 8, 2, '#dcd8ce'); R(2, h - 6, w - 4, 2, '#c8c4ba');
        break;
      case 'mourisco': case 'otomano':
        R(6, 24, w - 12, h - 28, wall); R(6, 24, w - 12, 2, col);
        if (st === 'otomano') { P([w / 2 - 6, h - 4, w / 2 - 6, h - 16, w / 2, h - 24, w / 2 + 6, h - 16, w / 2 + 6, h - 4], '#2e4a3a'); for (const x of [12, w - 20]) P([x, 40, x, 34, x + 4, 30, x + 8, 34, x + 8, 40], '#2a2a3a'); }
        else { // o arco em ferradura (mais largo em cima que a passagem), com moldura clara, e a barra de azulejo
          R(6, h - 11, w / 2 - 15, 3, this.mix(col, '#2a8a7a', 0.5)); R(w / 2 + 9, h - 11, w / 2 - 15, 3, this.mix(col, '#2a8a7a', 0.5));
          ctx.fillStyle = '#c8b894'; ctx.beginPath(); ctx.arc(X + w / 2, Y + h - 17, 9, Math.PI * 0.8, Math.PI * 2.2); ctx.lineTo(X + w / 2 + 7, Y + h - 4); ctx.lineTo(X + w / 2 - 7, Y + h - 4); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(X + w / 2, Y + h - 17, 7, Math.PI * 0.78, Math.PI * 2.22); ctx.lineTo(X + w / 2 + 5, Y + h - 4); ctx.lineTo(X + w / 2 - 5, Y + h - 4); ctx.closePath(); ctx.fill();
          for (const x of [12, w - 20]) arch(x, 30, 8, 10, '#2a2a3a'); }
        R(6, h - 6, w - 12, 2, U.shade(wall, -0.18));
        break;
      case 'mesopotamico':
        R(6, 24, w - 12, h - 28, wall); for (let y = 27; y < h - 6; y += 4) { R(6, y, w - 12, 1, U.shade(wall, -0.12)); for (let x = 8 + (y % 8 ? 4 : 0); x < w - 8; x += 8) R(x, y - 3, 1, 3, U.shade(wall, -0.1)); }
        arch(w / 2 - 6, h - 22, 12, 18, '#3a2614'); R(w / 2 - 7, h - 24, 14, 2, '#2c5fa8'); win(12, 32, '#2a2218'); win(w - 20, 32, '#2a2218');
        break;
      case 'egipcio': {
        P([6, h - 4, w - 6, h - 4, w - 9, 24, 9, 24], wall);
        for (let x = 14; x < w - 12; x += 7) R(x, 28, 1, h - 36, U.shade(wall, -0.1));
        R(w / 2 - 6, h - 24, 12, 3, '#2c6aa0'); R(w / 2 - 5, h - 21, 10, 17, '#4a3420'); R(13, 30, 5, 12, '#2a2418'); R(w - 18, 30, 5, 12, '#2a2418');
        R(6, h - 6, w - 12, 2, U.shade(wall, -0.2));
        break;
      }
      case 'japones': {
        const wood = '#4a3226';
        R(4, h - 8, w - 8, 4, '#7a7a78'); R(6, 24, w - 12, h - 32, wall);
        for (const x of [6, w / 2 - 1, w - 9]) R(x, 24, 3, h - 32, wood); R(6, 24, w - 12, 3, wood); R(6, h - 11, w - 12, 3, wood);
        for (let x = 10; x < w - 8; x += 5) R(x, 27, 1, h - 38, '#c8c2b0'); for (let y = 32; y < h - 12; y += 6) R(9, y, w - 18, 1, '#c8c2b0');
        R(w / 2 - 6, h - 22, 12, 11, lit ? '#f0d890' : '#e4dcc8'); R(w / 2 - 1, h - 22, 1, 11, wood);
        break;
      }
      default: // Medieval: a casa de sempre
        R(6, 24, w - 12, h - 28, wallCol); R(6, h - 8, w - 12, 4, U.shade(wallCol, -0.15));
        R(w / 2 - 5, h - 22, 10, 18, '#5a3a1e'); R(w / 2 + 2, h - 14, 2, 2, '#d4b14a');
        win(12, 32); win(w - 20, 32);
    }
    if (lit) { R(13, 33, 6, 6, U.rgba('#ffd36b', glow)); R(w - 19, 33, 6, 6, U.rgba('#ffd36b', glow)); }
  },

  // ---------------------------------------------------------------- castelos: as cores da pedra e o topo das torres
  // [muralha, sombra, torre de menagem, torres]
  stone(st) { return this.def(st).stone; },
  // o topo de uma torre de 28 de largura cujo corpo começa em ty + 10
  tower(ctx, X, Y, tx, ty, col, st) {
    const { R, P, C } = this.pen(ctx, X, Y), m = tx + 14, S = this.stone(st);
    switch (st) {
      case 'nordico': P([tx - 3, ty + 13, m, ty - 14, tx + 31, ty + 13], this.mix(col, '#4a3020', 0.45)); R(m - 6, ty - 16, 3, 3, '#3a2414'); R(m + 3, ty - 16, 3, 3, '#3a2414'); return;
      case 'eslava': P([tx - 1, ty + 12, m, ty - 20, tx + 29, ty + 12], this.mix(col, '#2e2a30', 0.35)); C(m, ty - 20, 4, 0, Math.PI * 2, this.mix(col, '#d8b040', 0.65)); return;
      case 'pedra': P([tx - 2, ty + 12, m, ty - 12, tx + 30, ty + 12], this.mix(col, '#46505a', 0.5)); return;
      case 'grego': R(tx - 2, ty + 8, 32, 4, '#f2efe8'); P([tx - 2, ty + 8, m, ty - 2, tx + 30, ty + 8], this.mix(col, '#b4583a', 0.5)); return;
      case 'mourisco': case 'mesopotamico': {
        R(tx - 2, ty + 6, 32, 6, S[2]); R(tx - 2, ty + 11, 32, 1, S[1]);
        for (let k = tx - 1; k < tx + 28; k += 7) { if (st === 'mourisco') P([k, ty + 6, k + 2.5, ty + 1, k + 5, ty + 6], S[2]); else { R(k, ty + 3, 5, 3, S[2]); R(k + 1, ty + 1, 3, 2, S[2]); } }
        R(tx - 2, ty + 8, 32, 2, st === 'mourisco' ? col : '#2c5fa8');
        return;
      }
      case 'egipcio': P([tx + 1, ty + 12, m, ty - 6, tx + 27, ty + 12], S[2]); P([m - 3, ty - 2, m, ty - 6, m + 3, ty - 2], '#d4a830'); R(tx, ty + 9, 28, 3, col); return;
      case 'japones': {
        const c = this.mix(col, '#34383f', 0.55);
        P([tx - 6, ty + 10, tx - 2, ty + 13, tx + 30, ty + 13, tx + 34, ty + 10, tx + 24, ty + 4, tx + 4, ty + 4], c);
        R(tx + 5, ty - 2, 18, 6, S[2]);
        P([tx - 1, ty - 1, tx + 2, ty + 1, tx + 26, ty + 1, tx + 29, ty - 1, tx + 21, ty - 6, tx + 7, ty - 6], c);
        R(m - 0.5, ty - 14, 1.5, 8, '#6a5a3a');
        return;
      }
      case 'otomano': R(tx, ty + 8, 28, 4, S[2]); C(m, ty + 9, 11, Math.PI, Math.PI * 2, this.mix(col, '#7a8c9c', 0.55)); R(m - 0.5, ty - 8, 1.5, 6, '#c89a2a'); C(m + 0.25, ty - 9, 2, 0, Math.PI * 2, '#d4a830'); return;
    }
    P([tx - 2, ty + 12, m, ty - 10, tx + 30, ty + 12], col); // Medieval: o cone de sempre
  },

  // ---------------------------------------------------------------- uma casa de amostra (para escolher a cultura)
  preview(st, col) {
    this.prev = this.prev || new Map(); const k = st + col; let u = this.prev.get(k); if (u) return u;
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 84; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(20, 74, 60, 8);
    this.house(g, 16, 14, 64, 64, '#d8c39a', col, st, false, 0); this.roof(g, 16, 14, 4, 2, 56, 24, col, st);
    u = cv.toDataURL(); this.prev.set(k, u); return u;
  },
};
