// Armaduras de cada cultura: o elmo e a armadura de quem é de um reino seguem a cultura dele, como as construções
// (js/arquitetura.js usa a mesma chave). drawHuman recebe astyle (a chave) e desenha aqui o elmo e o peito; sem astyle,
// ou no estilo feudal, fica o desenho de sempre (js/entities.js). As cores de cada estilo vestem os guardas e os
// cavaleiros que não têm peça própria; quem veste uma peça da mochila mantém a cor dela e só a forma muda.
const ARMOR_STYLES = {
  feudal: { name: 'Feudal', helmet: '#9aa0a8', armor: '#8d949c' },
  pedra: {
    name: 'Cavaleiro da fé', helmet: '#b8bec6', armor: '#a8aeb6', plume: '#c8202a',
    // elmo fechado de topo chato, com a fresta dos olhos, os furos de respirar e a pluma
    head(ctx, hm, C, S, o) {
      const pl = C(o.plume || this.plume);
      ell(ctx, -1.6, -39.2, 3.6, 1.7, S(pl, -0.25), -0.25); ell(ctx, -1, -39.6, 3, 1.3, pl, -0.25);
      rr(ctx, -5.9, -38.2, 11.8, 11.8, 1.8, C(hm)); rr(ctx, -5.9, -38.2, 4, 11.8, 1.6, S(hm, -0.22));
      ctx.fillStyle = S(hm, 0.35); ctx.fillRect(-5.6, -37.9, 11.2, 0.8);
      ctx.fillStyle = S(hm, -0.6); ctx.fillRect(0.2, -32.9, 5.7, 1.1);                                   // fresta dos olhos
      ctx.fillStyle = S(hm, -0.45); for (const x of [2.2, 3.6, 5]) for (const y of [-29.6, -28.2]) ctx.fillRect(x, y, 0.6, 0.6);
      limb(ctx, 3.3, -37.4, 3.3, -27, 0.7, S(hm, 0.3)); limb(ctx, 1.4, -34.4, 5.4, -34.4, 0.6, S(hm, 0.3)); // a cruz da frente
      ctx.fillStyle = S(hm, -0.35); ctx.fillRect(-5.9, -27.2, 11.8, 0.8);
    },
    // a placa por baixo e a sobreveste na cor do reino, com a cruz
    torso(ctx, a, C, S, o) {
      plateTorso(ctx, a, C, S);
      const b = C(o.body || '#e8e0d0');
      poly(ctx, [-4.8, -22.6, 4.6, -22.6, 5.6, -8.8, -5.8, -8.8], b); poly(ctx, [-4.8, -22.6, -2.6, -22.6, -3, -8.8, -5.8, -8.8], S(b, -0.2));
      ctx.fillStyle = S(b, -0.35); ctx.fillRect(-5.8, -9.6, 11.4, 0.8);
      const x = EmbCol.lum(b) > 0.6 ? '#b0202a' : '#f0e6c8';
      ctx.fillStyle = C(x); ctx.fillRect(-0.4, -21, 1.8, 9); ctx.fillRect(-3, -18.4, 7, 1.8);
    },
  },
  nordico: {
    name: 'Nórdico', helmet: '#8a8e94', armor: '#7a6448', band: '#a87a3a', fur: '#6a4a2a',
    // elmo de gomos com a tira de bronze, o protetor do nariz e a malha na nuca
    head(ctx, hm, C, S) {
      rr(ctx, -6, -31.4, 3.4, 6.6, 1, S(hm, -0.35)); mailDots(ctx, -5.8, -31, 3, 6, S(hm, 0.15));
      ctx.fillStyle = C(hm); ctx.beginPath(); ctx.moveTo(-5.6, -31.2); ctx.quadraticCurveTo(-5.8, -38, 0.2, -39.4); ctx.quadraticCurveTo(5.8, -38, 5.6, -31.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = S(hm, -0.22); ctx.beginPath(); ctx.moveTo(-5.6, -31.2); ctx.quadraticCurveTo(-5.8, -37.4, -1.6, -38.8); ctx.lineTo(-2.4, -31.2); ctx.closePath(); ctx.fill();
      const bd = C(this.band);
      for (const [x1, x2] of [[0.2, 0.2], [-3.6, -4.6], [3.8, 4.6]]) limb(ctx, x1, -38.6, x2, -31.8, 0.9, bd);
      ctx.fillStyle = bd; ctx.fillRect(-5.8, -32.2, 11.6, 1.4); ctx.fillStyle = S(this.band, 0.3); ctx.fillRect(-5.8, -32.2, 11.6, 0.4);
      rr(ctx, 1.7, -31.6, 1.3, 4.8, 0.5, C(hm)); ctx.fillStyle = S(hm, 0.35); ctx.fillRect(1.9, -31.4, 0.4, 4.2);   // protetor do nariz
    },
    // couro com malha e a pele sobre os ombros
    torso(ctx, a, C, S) {
      rr(ctx, -6.8, -13.6, 13.6, 5.2, 1.4, S('#8d949c', -0.2)); mailDots(ctx, -6.4, -13.2, 12.8, 4.4, S('#8d949c', 0.2));
      rr(ctx, -6.6, -23, 13.2, 10, 3, C(a)); rr(ctx, -6.6, -23, 4, 10, 2.6, S(a, -0.22));
      ctx.fillStyle = S(a, -0.3); for (const y of [-19.6, -16.4]) ctx.fillRect(-6.4, y, 12.8, 0.5);
      rr(ctx, -6.8, -14.6, 13.6, 1.8, 0.6, C('#4a3020')); rr(ctx, 1.4, -14.9, 2.6, 2.4, 0.5, C(this.band));
      const f = C(this.fur);
      ell(ctx, 0, -22.6, 7.6, 2.6, S(this.fur, -0.2)); ell(ctx, 0.2, -23, 7, 2.1, f);
      ctx.fillStyle = S(this.fur, 0.25); for (let x = -6; x < 6.6; x += 1.5) ctx.fillRect(x, -21.2 + (x * 7 % 2 ? 0.5 : 0), 0.6, 1.4);
    },
  },
  eslava: {
    name: 'Eslavo', helmet: '#a0a4aa', armor: '#7a7e86', band: '#c8962a', plume: '#b8202a',
    // elmo alto e curvo, com a ponta e a fita, e a cortina de malha nas costas e nos lados
    head(ctx, hm, C, S, o) {
      rr(ctx, -6.6, -31.6, 4.6, 7.6, 1.2, S(hm, -0.3)); mailDots(ctx, -6.3, -31.2, 4, 7, S(hm, 0.2));
      ctx.fillStyle = C(hm); ctx.beginPath(); ctx.moveTo(-5.6, -31.4); ctx.quadraticCurveTo(-5.4, -37.6, 0.2, -41.2); ctx.quadraticCurveTo(5.8, -37.6, 5.8, -31.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = S(hm, -0.22); ctx.beginPath(); ctx.moveTo(-5.6, -31.4); ctx.quadraticCurveTo(-5.4, -37.6, 0.2, -41.2); ctx.lineTo(-2, -31.4); ctx.closePath(); ctx.fill();
      limb(ctx, 1.4, -39.6, 4.2, -33, 0.5, S(hm, 0.35));
      const bd = C(this.band);
      ctx.fillStyle = bd; ctx.fillRect(-5.8, -32.4, 11.6, 1.5);
      limb(ctx, 0.2, -41, 0.2, -43.6, 0.9, bd); ell(ctx, 0.2, -43.8, 0.8, 0.8, bd);
      const pl = C(o.plume || this.plume); poly(ctx, [0.4, -43.4, -3.6, -44.6, -3.2, -42.6, 0.4, -42.8], pl);   // a fita na ponta
    },
    // lamelas em fileiras, gola dourada
    torso(ctx, a, C, S) {
      rr(ctx, -6.8, -13.4, 13.6, 4.8, 1.4, S(a, -0.18)); mailDots(ctx, -6.4, -13, 12.8, 4, S(a, 0.2));
      rr(ctx, -6.6, -23.6, 13.2, 10.6, 3, C(a)); rr(ctx, -6.6, -23.6, 4, 10.6, 2.6, S(a, -0.22));
      ctx.fillStyle = S(a, -0.4);
      for (let y = -21.6, r = 0; y < -13.4; y += 1.6, r++) { ctx.fillRect(-6.4, y, 12.8, 0.4); for (let x = -6 + (r % 2) * 0.9; x < 6.4; x += 1.8) ctx.fillRect(x, y - 1.2, 0.35, 1.2); }
      ctx.fillStyle = C(this.band); ctx.fillRect(-4, -23.8, 8, 1.2); ctx.fillRect(-0.3, -23, 0.9, 9.4);
      ell(ctx, -5.2, -22.6, 3.2, 2.3, S(a, -0.2)); ell(ctx, 4.8, -22.6, 3.3, 2.5, S(a, 0.06));
    },
  },
  grego: {
    name: 'Grego', helmet: '#c8963c', armor: '#c08a38', plume: '#b02020',
    // elmo de bronze que fecha o rosto (só a abertura em T) e a crista de crina
    head(ctx, hm, C, S, o) {
      const pl = C(o.plume || this.plume);
      ctx.fillStyle = S(pl, -0.3); ctx.beginPath(); ctx.moveTo(-7.2, -32.6); ctx.quadraticCurveTo(-3.6, -45.6, 5.4, -38); ctx.lineTo(3.6, -37.4); ctx.quadraticCurveTo(-2.4, -41.6, -5, -33.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pl; ctx.beginPath(); ctx.moveTo(-6.6, -33); ctx.quadraticCurveTo(-3.4, -44.6, 4.8, -38.2); ctx.lineTo(3.6, -37.8); ctx.quadraticCurveTo(-2.4, -42, -5, -33.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = S(pl, 0.25); ctx.lineWidth = 0.4; for (const k of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(-5.8 + k * 9.6, -40.6 + Math.abs(k - 0.4) * 6); ctx.lineTo(-5 + k * 8.8, -38.8 + Math.abs(k - 0.4) * 6); ctx.stroke(); }
      rr(ctx, -5.9, -37.8, 11.8, 12.4, 3.8, C(hm)); rr(ctx, -5.9, -37.8, 4.2, 12.4, 3.4, S(hm, -0.22));
      ctx.fillStyle = S(hm, 0.4); ctx.fillRect(-3, -37.2, 6, 0.8);
      rr(ctx, 0.4, -31.2, 5.6, 1.5, 0.7, S(hm, -0.62));                                                  // a abertura dos olhos
      rr(ctx, 2.6, -31, 1.7, 5.8, 0.7, S(hm, -0.62));                                                    // e a da boca
    },
    // couraça de músculos e as tiras de couro na cintura
    torso(ctx, a, C, S) {
      const lt = '#7a4a22';
      for (let i = 0; i < 7; i++) { const x = -6.4 + i * 1.86; rr(ctx, x, -13.8, 1.7, 5.6, 0.5, C(i % 2 ? lt : shd(lt, 0.18))); ctx.fillStyle = C('#d8b25a'); ctx.fillRect(x + 0.4, -8.8, 0.9, 0.6); }
      rr(ctx, -6.6, -23.6, 13.2, 10.4, 3.4, C(a)); rr(ctx, -6.6, -23.6, 4, 10.4, 3, S(a, -0.22));
      ctx.strokeStyle = S(a, -0.35); ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(-3.6, -19.4); ctx.quadraticCurveTo(-1, -17.6, 0.6, -19.6); ctx.quadraticCurveTo(2.6, -17.4, 5.2, -19.6); ctx.stroke();   // o peito
      ctx.beginPath(); ctx.moveTo(0.6, -17.6); ctx.lineTo(0.6, -14); ctx.moveTo(-1.6, -16.2); ctx.lineTo(2.8, -16.2); ctx.stroke();
      ell(ctx, 2.4, -21.2, 2, 1, S(a, 0.35));
      ctx.fillStyle = S(a, -0.4); ctx.fillRect(-6.4, -13.6, 12.8, 0.8);
      ell(ctx, 4.8, -22.6, 3.2, 2.2, S(a, 0.12)); limb(ctx, 2.4, -21.4, 7.4, -21.4, 0.5, S(a, -0.25));
    },
  },
  mesopotamico: {
    name: 'Mesopotâmico', helmet: '#b08a40', armor: '#8a7a5a', band: '#d8b04a',
    // cone alto e reto, com a aba que cobre a orelha
    head(ctx, hm, C, S) {
      poly(ctx, [-5.6, -31.4, -0.6, -44, 5.6, -31.4], C(hm)); poly(ctx, [-5.6, -31.4, -0.6, -44, -1.8, -31.4], S(hm, -0.22));
      limb(ctx, -0.6, -43.4, 0.6, -32, 0.6, S(hm, 0.3));
      ctx.fillStyle = C(this.band); ctx.fillRect(-5.9, -32.4, 11.8, 1.6); ctx.fillStyle = S(this.band, -0.35); for (let x = -5.4; x < 5.8; x += 1.4) ctx.fillRect(x, -32, 0.6, 0.8);
      rr(ctx, -5.4, -31.6, 3.2, 4.6, 1.2, S(hm, -0.1)); ctx.fillStyle = S(hm, -0.4); ctx.fillRect(-4.4, -30.2, 1.2, 1.2);   // aba da orelha
    },
    // escamas da cintura ao pescoço, a franja embaixo
    torso(ctx, a, C, S) {
      rr(ctx, -6.8, -23.6, 13.6, 14.4, 2.6, C(a)); rr(ctx, -6.8, -23.6, 4.2, 14.4, 2.4, S(a, -0.2));
      for (let y = -22.4, r = 0; y < -10; y += 1.5, r++) for (let x = -6 + (r % 2) * 0.8; x < 6.4; x += 1.6) { ell(ctx, x + 0.7, y + 0.6, 0.75, 0.7, S(a, -0.32)); ell(ctx, x + 0.6, y + 0.35, 0.55, 0.45, S(a, 0.18)); }
      ctx.fillStyle = C(this.band); ctx.fillRect(-6.8, -10, 13.6, 1); ctx.fillStyle = S(this.band, -0.2); for (let x = -6.6; x < 6.8; x += 1.1) ctx.fillRect(x, -9, 0.5, 1.4);
      ctx.fillStyle = C(this.band); ctx.fillRect(-4.4, -23.8, 8.8, 1);
    },
  },
  egipcio: {
    name: 'Egípcio', helmet: '#2a4a9a', armor: '#e8dcc0', gold: '#d8a830',
    // o lenço listrado (nemes) que cai atrás das orelhas até os ombros
    head(ctx, hm, C, S) {
      const g = C(this.gold), b = C(hm);
      poly(ctx, [-5.4, -32, -7.4, -23.2, -3.2, -23.2, -3.2, -30.6], b);
      ctx.fillStyle = g; for (let y = -30.4; y < -23.4; y += 1.6) ctx.fillRect(-6.8 + (y + 30.4) * -0.06, y, 3.8, 0.6);
      ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(-5.8, -30.8); ctx.quadraticCurveTo(-6, -37.8, 0.2, -38); ctx.quadraticCurveTo(5.8, -37.6, 5.4, -32); ctx.lineTo(-3, -32); ctx.lineTo(-3.4, -30.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = g; for (let y = -36.6; y < -32.6; y += 1.4) ctx.fillRect(-5.4, y, 10.6, 0.55);
      ctx.fillStyle = g; ctx.fillRect(-3.2, -32.8, 8.8, 1.1); ctx.fillStyle = S(this.gold, -0.3); ctx.fillRect(-3.2, -31.9, 8.8, 0.3);
      ell(ctx, 4.6, -33.6, 0.8, 1.2, g); ell(ctx, 4.8, -34.4, 0.5, 0.5, C('#3a8a5a'));                 // a serpente na testa
    },
    // linho branco, o colar largo de contas e o avental dourado
    torso(ctx, a, C, S) {
      poly(ctx, [-6, -13.4, 6.4, -13.4, 7, -7.6, -6.4, -7.6], C(a)); poly(ctx, [-0.6, -13, 3.4, -13, 2.6, -7.6, 0.2, -7.6], C(this.gold));
      ctx.fillStyle = S(a, -0.18); for (let x = -5.4; x < 6.6; x += 1.4) ctx.fillRect(x, -12.8, 0.4, 5);
      rr(ctx, -6.4, -23.4, 12.8, 10.4, 3, C(a)); rr(ctx, -6.4, -23.4, 4, 10.4, 2.6, S(a, -0.16));
      rr(ctx, -6.6, -14.6, 13.2, 1.6, 0.6, C(this.gold));
      const cols = [this.gold, '#2a5ab0', '#b02a2a', this.gold];
      cols.forEach((c, i) => { ctx.fillStyle = C(c); ctx.beginPath(); ctx.ellipse(0, -23.6, 7 - i * 0.1, 4.2 - i * 0.9, 0, 0, Math.PI); ctx.fill(); });
      ctx.fillStyle = C(a); ctx.beginPath(); ctx.ellipse(0, -23.6, 4.4, 1.2, 0, 0, Math.PI); ctx.fill();
    },
  },
  japones: {
    name: 'Japonês', helmet: '#2a2a30', armor: '#8a2a24', gold: '#d8a830', cord: '#e8d8b0',
    // elmo de gomos, a proteção da nuca em camadas abertas e o enfeite de chifres dourados na frente
    head(ctx, hm, C, S) {
      const h = C(hm), g = C(this.gold);
      for (let i = 2; i >= 0; i--) { const y = -31.6 + i * 1.7; poly(ctx, [-5.8 + i * 0.2, y, 1 - i * 0.6, y, 0.4 - i * 0.6, y + 2, -7.6 - i * 0.9, y + 2.4], S(hm, i * 0.08)); ctx.fillStyle = C(this.cord); ctx.fillRect(-7 - i * 0.9, y + 1.7, 7 - i * 0.2, 0.35); }
      rr(ctx, -5.6, -37.6, 11.2, 6.8, 4.6, h); rr(ctx, -5.6, -37.6, 4, 6.8, 3.6, S(hm, 0.12));
      ctx.fillStyle = S(hm, 0.3); for (const x of [-3, -0.6, 1.8, 4]) ctx.fillRect(x, -37, 0.4, 5.6);
      ctx.fillStyle = g; ctx.fillRect(-5.8, -31.6, 11.6, 0.9);
      rr(ctx, 3.6, -32.6, 2.6, 2.4, 0.6, C(this.cord)); rr(ctx, 3.9, -32.3, 2, 1.8, 0.5, S(hm, 0.1));      // abas da frente
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(2.4, -35.6); ctx.quadraticCurveTo(7.6, -37, 6.6, -42.8); ctx.quadraticCurveTo(6, -38.6, 2.2, -36.8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(1.8, -35.8); ctx.quadraticCurveTo(-1.6, -38.2, -0.6, -42.8); ctx.quadraticCurveTo(0, -38.8, 2.6, -36.8); ctx.closePath(); ctx.fill();
      ell(ctx, 2.2, -35.9, 0.9, 0.9, S(this.gold, 0.25));
    },
    // placas laqueadas amarradas em fileiras, a ombreira quadrada e as abas da cintura
    torso(ctx, a, C, S) {
      for (const [x, w] of [[-6.6, 4.2], [-2.2, 4.4], [2.4, 4.2]]) { rr(ctx, x, -13.8, w, 5.6, 0.5, C(a)); ctx.fillStyle = C(this.cord); for (let y = -12.4; y < -8.4; y += 1.4) ctx.fillRect(x + 0.2, y, w - 0.4, 0.35); }
      rr(ctx, -6.6, -23.6, 13.2, 10.6, 2, C(a)); rr(ctx, -6.6, -23.6, 4, 10.6, 1.8, S(a, -0.25));
      ctx.fillStyle = C(this.cord); for (let y = -21.8; y < -13.6; y += 1.5) ctx.fillRect(-6.4, y, 12.8, 0.35);
      ctx.fillStyle = S(a, -0.4); for (let x = -5.6; x < 6.4; x += 2.2) ctx.fillRect(x, -22.8, 0.35, 9.4);
      ctx.fillStyle = C(this.gold); ctx.fillRect(-6.6, -14.4, 13.2, 0.8);
      rr(ctx, 3, -23.4, 5.2, 6.6, 0.6, S(a, 0.08)); ctx.fillStyle = C(this.cord); for (let y = -22.2; y < -17; y += 1.3) ctx.fillRect(3.2, y, 4.8, 0.35);
    },
  },
  otomano: {
    name: 'Otomano', helmet: '#b8bcc4', armor: '#9aa0a8', gold: '#c8a040', sash: '#a82a2a', plume: '#f0ece0',
    // elmo bojudo de gomos, a ponta com a pluma, a pala, o protetor do nariz e a placa da nuca
    head(ctx, hm, C, S, o) {
      for (let i = 0; i < 3; i++) rr(ctx, -6.4 - i * 0.3, -31.4 + i * 1.9, 4.4, 2, 0.6, S(hm, -0.12 - i * 0.08));   // placa da nuca
      ctx.fillStyle = C(hm); ctx.beginPath(); ctx.moveTo(-5.8, -31.6); ctx.bezierCurveTo(-6.6, -37, -2, -38.6, 0.2, -41.4); ctx.bezierCurveTo(2.4, -38.6, 6.8, -37, 5.8, -31.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = S(hm, -0.22); ctx.beginPath(); ctx.moveTo(-5.8, -31.6); ctx.bezierCurveTo(-6.6, -37, -2, -38.6, 0.2, -41.4); ctx.lineTo(-2.2, -31.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = S(hm, 0.35); ctx.lineWidth = 0.4; for (const k of [-2.6, 0.2, 3]) { ctx.beginPath(); ctx.moveTo(0.2, -40.4); ctx.quadraticCurveTo(k * 1.2, -36, k * 1.6, -32); ctx.stroke(); }
      const g = C(this.gold); ctx.fillStyle = g; ctx.fillRect(-5.9, -32.6, 11.8, 1.3);
      limb(ctx, 0.2, -41, 0.2, -43.4, 0.8, g);
      ell(ctx, -1.2, -43.8, 2.2, 0.9, C(o.plume || this.plume), -0.35);
      rr(ctx, 4.4, -32.2, 2.8, 0.9, 0.4, S(hm, -0.1));                                                    // a pala
      rr(ctx, 1.9, -32.2, 1.1, 5.6, 0.5, C(hm)); ctx.fillStyle = g; ctx.fillRect(1.9, -27, 1.1, 0.8);     // o protetor do nariz
    },
    // malha por baixo do cafetã, o espelho redondo no peito e a faixa na cintura
    torso(ctx, a, C, S) {
      rr(ctx, -6.8, -13.6, 13.6, 5.4, 1.4, S(a, -0.2)); mailDots(ctx, -6.4, -13.2, 12.8, 4.6, S(a, 0.2));
      rr(ctx, -6.6, -23.6, 13.2, 10.6, 3.2, C(a)); rr(ctx, -6.6, -23.6, 4, 10.6, 3, S(a, -0.22)); mailDots(ctx, -6.2, -23, 12.4, 9.6, S(a, -0.12));
      const g = C(this.gold);
      ctx.fillStyle = g; for (let y = -22.4; y < -14.6; y += 1.8) ctx.fillRect(-0.2, y, 1.8, 0.5);
      ell(ctx, 2.8, -19.6, 2.8, 2.8, g); ell(ctx, 2.8, -19.6, 2.2, 2.2, S(a, 0.35)); ell(ctx, 2.2, -20.2, 0.8, 0.6, 'rgba(255,255,255,0.6)');
      rr(ctx, -6.8, -14.8, 13.6, 2, 0.6, C(this.sash)); ctx.fillStyle = S(this.sash, 0.3); ctx.fillRect(-6.8, -14.6, 13.6, 0.4);
    },
  },
  mourisco: {
    name: 'Mourisco', helmet: '#9aa0a8', armor: '#8d949c', cloth: '#ece4d2', sash: '#a83a2a',
    // o turbante enrolado num gorro de aço com ponta, a cauda do pano e o véu sobre a boca
    head(ctx, hm, C, S) {
      const cl = C(this.cloth);
      poly(ctx, [-5.4, -32.6, -7.8, -24.4, -5.6, -24.2, -3.6, -31.6], S(this.cloth, -0.16));                // a cauda do pano
      poly(ctx, [-2.8, -36.6, 0.6, -41.4, 3.8, -36.6], C(hm)); poly(ctx, [-2.8, -36.6, 0.6, -41.4, -0.2, -36.6], S(hm, -0.22));
      ell(ctx, 0, -34.2, 6.4, 3.4, S(this.cloth, -0.12)); ell(ctx, 0.2, -34.6, 6, 3, cl);
      ctx.strokeStyle = S(this.cloth, -0.28); ctx.lineWidth = 0.5;
      for (const k of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(k - 2.6, -32); ctx.quadraticCurveTo(k, -34.6, k + 2.8, -37); ctx.stroke(); }
      poly(ctx, [0.6, -28.4, 5.8, -28.6, 5.6, -24.8, 0.4, -25.2], S(this.cloth, -0.06));                   // o véu
      ctx.fillStyle = S(this.cloth, -0.25); ctx.fillRect(0.6, -28.6, 5.2, 0.5);
    },
    // a malha longa, a capa clara nas costas e a faixa vermelha
    torso(ctx, a, C, S) {
      poly(ctx, [-6, -23, -9.4, -9.4, -5.6, -9.6, -3.6, -22.6], C(this.cloth)); poly(ctx, [-6, -23, -9.4, -9.4, -8.2, -9.4, -5.4, -22.6], S(this.cloth, -0.2));
      rr(ctx, -6.8, -23.6, 13.6, 15.2, 3, C(a)); rr(ctx, -6.8, -23.6, 4, 15.2, 2.6, S(a, -0.22)); mailDots(ctx, -6.4, -23, 12.8, 14.4, S(a, 0.22));
      ctx.fillStyle = S(a, -0.4); ctx.fillRect(-6.8, -9.2, 13.6, 0.8);
      poly(ctx, [-6.6, -15.6, 6.8, -15.6, 6.8, -13.4, -6.6, -13.4], C(this.sash)); poly(ctx, [3.6, -13.6, 5.4, -13.6, 5.8, -9.6, 4.2, -10.2], S(this.sash, -0.15));
    },
  },
};

// pontinhos da cota de malha num retângulo
function mailDots(ctx, x0, y0, w, h, col) {
  ctx.fillStyle = col;
  for (let y = y0 + 0.3, r = 0; y < y0 + h; y += 1.2, r++) for (let x = x0 + (r % 2 ? 0.6 : 0); x < x0 + w; x += 1.3) ctx.fillRect(x, y, 0.6, 0.6);
}
// o peitoral de placa de sempre (usado pelo cavaleiro da fé por baixo da sobreveste)
function plateTorso(ctx, a, C, S) {
  rr(ctx, -6.8, -13.4, 13.6, 4.8, 1.4, S(a, -0.18)); mailDots(ctx, -6.4, -13, 12.8, 4, S(a, 0.18));
  rr(ctx, -6.6, -23.6, 13.2, 10.6, 3.2, C(a)); rr(ctx, -6.6, -23.6, 4, 10.6, 3, S(a, -0.22));
  ell(ctx, -5.2, -22.6, 3.2, 2.3, S(a, -0.2)); ell(ctx, 4.8, -22.6, 3.3, 2.5, S(a, 0.06)); ell(ctx, 5.2, -23.6, 1.2, 0.55, S(a, 0.32));
}

const Armor = {
  // o estilo e as cores de um reino (fora de reino: feudal)
  of(civ) { const st = typeof Arch !== 'undefined' ? Arch.of(civ) : 'feudal'; return ARMOR_STYLES[st] ? st : 'feudal'; },
  def(st) { return ARMOR_STYLES[st] || ARMOR_STYLES.feudal; },
  // as cores de quem não tem peça própria: tom (+/-) clareia ou escurece um pouco (lanceiro, escudeiro, cavaleiro)
  look(civ, tom = 0) { const st = this.of(civ), d = this.def(st); return { astyle: st, helmet: tom ? shd(d.helmet, tom) : d.helmet, armor: tom ? shd(d.armor, tom) : d.armor }; },
  // desenha o elmo ou o peito no estilo; false = fica o desenho de sempre
  head(ctx, o, C, S) { const d = o.astyle && ARMOR_STYLES[o.astyle]; if (!d || !d.head) return false; d.head(ctx, o.helmet, C, S, o); return true; },
  torso(ctx, o, C, S) { const d = o.astyle && ARMOR_STYLES[o.astyle]; if (!d || !d.torso) return false; d.torso(ctx, o.armor, C, S, o); return true; },
};
