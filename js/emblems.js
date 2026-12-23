'use strict';
// 🛡️ Emblemas: os símbolos dos brasões e bandeiras (reinos, famílias, sociedades secretas e a religião), todos desenhados
// aqui, num quadro de 32 × 32. Cada um usa três tons da cor escolhida (m = a cor, d = a sombra, l = o brilho), então
// qualquer emblema fica em qualquer cor. Emblem.svg(chave, cor) dá a imagem; Arms.svg(...) monta o escudo.

const EMB_TAU = Math.PI * 2;
const embPt = (cx, cy, r, a) => `${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)}`;
// estrela de n pontas (raio de fora R, de dentro r)
const embStar = (cx, cy, n, R, r, rot = -Math.PI / 2) => { let p = ''; for (let i = 0; i < n * 2; i++) p += (i ? 'L' : 'M') + embPt(cx, cy, i % 2 ? r : R, rot + i * Math.PI / n); return p + 'Z'; };
// contorno só por fora de um grupo de formas iguais: primeiro todas com a borda grossa, depois todas sem borda por cima
const embUnion = (shapes, m, d, w = 2.2) => `<g fill="${d}" stroke="${d}" stroke-width="${w}" stroke-linejoin="round">${shapes}</g><g fill="${m}">${shapes}</g>`;
const embMir = (inner) => `${inner}<g transform="translate(32 0) scale(-1 1)">${inner}</g>`; // espelhado (desenhos simétricos)

const EMBLEMS = {
  // ------------------------------------------------------------------ animais
  lion: { n: 'Leão', f: (m, d, l) => embUnion(`<path d="${embStar(16, 16, 14, 14.5, 10.5)}"/>`, m, d) +
    `<path d="M16 7.5 C21 7.5 23.5 11 23.5 15.5 C23.5 21 20 25.5 16 25.5 C12 25.5 8.5 21 8.5 15.5 C8.5 11 11 7.5 16 7.5 Z" fill="${l}" stroke="${d}" stroke-width="1"/>` +
    `<circle cx="10" cy="9" r="2.3" fill="${l}" stroke="${d}" stroke-width=".9"/><circle cx="22" cy="9" r="2.3" fill="${l}" stroke="${d}" stroke-width=".9"/>` +
    `<path d="M11.5 14.5 L14.5 15.4 L13.5 16.6 Z M20.5 14.5 L17.5 15.4 L18.5 16.6 Z" fill="${d}"/><path d="M14 19 H18 L16 21.2 Z" fill="${d}"/>` +
    `<path d="M16 21.2 V22.6 M13.5 23 Q16 24.6 18.5 23" stroke="${d}" stroke-width="1" fill="none" stroke-linecap="round"/>` },
  eagle: { n: 'Águia', f: (m, d, l) => embMir(`<path d="M13.5 12 C11 9 7.5 6 4 2 L5.5 6.5 L1.8 6 L4 10 L1.2 11 L4.4 14 L2.2 16.2 L7 17.6 C9.5 18 11.8 17.6 13.6 16.8 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M12.5 13 Q8.5 10 5.5 6.8 M12.6 15 Q8 13.5 4.2 10.4 M12.8 16.5 Q8.5 16.3 4.6 14.2" stroke="${l}" stroke-width=".8" fill="none" stroke-linecap="round"/>`) +
    `<path d="M13 21 L10.5 28.5 L13.8 26.8 L16 29.5 L18.2 26.8 L21.5 28.5 L19 21 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M13.5 20 L10 22.8 M10 22.8 L8.6 22.4 M10 22.8 L9.6 24.3 M18.5 20 L22 22.8 M22 22.8 L23.4 22.4 M22 22.8 L22.4 24.3" stroke="${d}" stroke-width="1.1" stroke-linecap="round"/>` +
    `<ellipse cx="16" cy="15.5" rx="3.6" ry="7" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M16 11.5 V20.5" stroke="${l}" stroke-width="1.1" stroke-linecap="round"/>` +
    `<circle cx="16" cy="7" r="3.3" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M18.6 5.8 L22.6 7.2 Q22.4 9 20.8 8.8 L18.8 8.6 Z" fill="${l}" stroke="${d}" stroke-width=".8" stroke-linejoin="round"/><circle cx="16.9" cy="6.3" r=".8" fill="${d}"/>` },
  wolf: { n: 'Lobo', f: (m, d, l) => `<path d="M16 29.5 L11 24 L6.5 20.5 L4.5 12 L5.5 2.5 L12 9 H20 L26.5 2.5 L27.5 12 L25.5 20.5 L21 24 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M7 5.5 L11 9.5 L7.5 11 Z M25 5.5 L21 9.5 L24.5 11 Z" fill="${d}"/><path d="M12.5 17 L16 27 L19.5 17 L16 14.5 Z" fill="${l}" stroke="${d}" stroke-width=".8" stroke-linejoin="round"/>` +
    `<path d="M9.5 13.5 L14 15.2 L12.5 16.6 Z M22.5 13.5 L18 15.2 L19.5 16.6 Z" fill="${d}"/><path d="M14.3 23 H17.7 L16 25 Z" fill="${d}"/>` },
  bear: { n: 'Urso', f: (m, d, l) => embUnion(`<circle cx="8.5" cy="8.5" r="4.6"/><circle cx="23.5" cy="8.5" r="4.6"/><ellipse cx="16" cy="17" rx="12" ry="11.5"/>`, m, d) +
    `<circle cx="8.5" cy="8.5" r="2.2" fill="${d}"/><circle cx="23.5" cy="8.5" r="2.2" fill="${d}"/><ellipse cx="16" cy="21.5" rx="6.5" ry="5" fill="${l}" stroke="${d}" stroke-width=".9"/>` +
    `<path d="M13.5 19.5 Q16 18 18.5 19.5 Q18 22 16 22.3 Q14 22 13.5 19.5 Z" fill="${d}"/><path d="M16 22.3 V24 M14 25 Q16 26.2 18 25" stroke="${d}" stroke-width="1" fill="none" stroke-linecap="round"/>` +
    `<circle cx="11.5" cy="14.5" r="1.4" fill="${d}"/><circle cx="20.5" cy="14.5" r="1.4" fill="${d}"/>` },
  boar: { n: 'Javali', f: (m, d, l) => `<path d="M16 29 Q9 28 7 22 L4 18 L5 9 L3.5 3 L10 7 Q16 5 22 7 L28.5 3 L27 9 L28 18 L25 22 Q23 28 16 29 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M16 6.5 L14.5 2.5 L16 4 L17.5 2.5 Z" fill="${d}"/><ellipse cx="16" cy="23" rx="5.5" ry="4.2" fill="${l}" stroke="${d}" stroke-width=".9"/>` +
    `<ellipse cx="14" cy="23" rx="1" ry="1.4" fill="${d}"/><ellipse cx="18" cy="23" rx="1" ry="1.4" fill="${d}"/>` +
    `<path d="M10.5 22 Q7.5 20 8 15.5 Q9.5 19 11.8 20 Z M21.5 22 Q24.5 20 24 15.5 Q22.5 19 20.2 20 Z" fill="#fffaf0" stroke="${d}" stroke-width=".8"/>` +
    `<path d="M10 13 L13.5 14.6 L12.3 15.8 Z M22 13 L18.5 14.6 L19.7 15.8 Z" fill="${d}"/>` },
  stag: { n: 'Cervo', f: (m, d, l) => `<path d="M12 12 L8 6 L4 7 L7 4 L6 1 L9 4.5 L11 2 L11 6.5 L14 11 Z M20 12 L24 6 L28 7 L25 4 L26 1 L23 4.5 L21 2 L21 6.5 L18 11 Z" fill="${l}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/>` +
    `<path d="M16 29.5 Q12.5 29 11.5 24 L10 15 Q9 11.5 12 10.5 L14 10 Q16 9 18 10 L20 10.5 Q23 11.5 22 15 L20.5 24 Q19.5 29 16 29.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M10.5 12 L5.5 13 L9.5 15.5 Z M21.5 12 L26.5 13 L22.5 15.5 Z" fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/>` +
    `<circle cx="13" cy="16" r="1.2" fill="${d}"/><circle cx="19" cy="16" r="1.2" fill="${d}"/><ellipse cx="16" cy="27" rx="2.4" ry="1.6" fill="${d}"/><path d="M16 18 V25" stroke="${l}" stroke-width="1.4" stroke-linecap="round"/>` },
  horse: { n: 'Cavalo', f: (m, d, l) => `<path d="M10 30 V25.5 Q10 20 13.5 16 Q9.5 16.5 7.5 18.5 L5 15 Q7.5 7.5 14 5.5 L15.5 1.5 L17.5 5 Q25.5 7 26.5 17.5 Q27 24.5 24 30 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M17.5 5 Q25 8 25.5 17 Q26 24 23.5 29.5 L21.5 29.5 Q23.5 23 22.5 16 Q21.5 9.5 16.5 7 Z" fill="${d}"/><circle cx="13" cy="10.5" r="1.3" fill="${d}"/>` +
    `<ellipse cx="7" cy="16.3" rx=".9" ry=".7" fill="${d}"/><path d="M12 7.5 Q10 9.5 9.5 12" stroke="${l}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` },
  unicorn: { n: 'Unicórnio', f: (m, d, l) => EMBLEMS.horse.f(m, d, l) + `<path d="M12.5 6 L5.5 0.5 L14.5 4.2 Z" fill="${l}" stroke="${d}" stroke-width=".8" stroke-linejoin="round"/><path d="M8 2.5 L9.5 3.9 M10.5 3.7 L11.7 4.8" stroke="${d}" stroke-width=".6"/>` },
  dragon: { n: 'Dragão', f: (m, d, l) => `<path d="M3.5 23 Q5.5 13.5 13 10.5 L10.5 3.5 L16.5 8.5 L20.5 4.5 L21 10.5 Q26 11.5 29.5 16 L27.5 19.5 L21.5 18.5 L25.5 22 Q20 26.5 13 24.5 Q7.5 27 3.5 23 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M3.5 23 L1.5 26.5 L5.5 25.5 L5 28.5 L8.5 25.8 Z" fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/><path d="M22 18.6 L23 20.3 L24 19.2 L25 20.8" stroke="#fffaf0" stroke-width=".9" fill="none"/>` +
    `<circle cx="18" cy="13.2" r="1.9" fill="${l}" stroke="${d}" stroke-width=".7"/><ellipse cx="18.3" cy="13.2" rx=".6" ry="1.3" fill="${d}"/><circle cx="27" cy="15.5" r=".7" fill="${d}"/>` +
    `<path d="M7 20 Q11 16 15.5 16.5 M8.5 23 Q12 20.5 17 21" stroke="${l}" stroke-width="1" fill="none" stroke-linecap="round"/>` },
  owl: { n: 'Coruja', f: (m, d, l) => `<path d="M7.5 9 L6 2.5 L11.5 6.5 Q16 5 20.5 6.5 L26 2.5 L24.5 9 Q27.5 14 26.5 21 Q25 28.5 16 29.5 Q7 28.5 5.5 21 Q4.5 14 7.5 9 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<circle cx="11.5" cy="13" r="4.4" fill="${l}" stroke="${d}" stroke-width="1"/><circle cx="20.5" cy="13" r="4.4" fill="${l}" stroke="${d}" stroke-width="1"/><circle cx="11.5" cy="13" r="1.9" fill="${d}"/><circle cx="20.5" cy="13" r="1.9" fill="${d}"/>` +
    `<path d="M14.5 16.5 L16 20 L17.5 16.5 Z" fill="${d}"/><path d="M11 22 Q13 23.5 12 26 M16 22.5 Q18 24 17 26.5 M21 22 Q23 23.5 22 26" stroke="${d}" stroke-width=".9" fill="none" stroke-linecap="round"/>` },
  raven: { n: 'Corvo', f: (m, d, l) => `<path d="M5 27.5 Q16 25 29 26.5" stroke="#6a4424" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M16.5 21 L15.5 26.2 M19.5 21 L19.5 26.2" stroke="${d}" stroke-width="1.1" stroke-linecap="round"/>` +
    embUnion(`<circle cx="12.5" cy="9" r="4.4"/><ellipse cx="18.5" cy="16" rx="8" ry="5.4" transform="rotate(32 18.5 16)"/><path d="M23 18 L30.5 25.5 L22 22.5 Z"/>`, m, d) +
    `<path d="M9 7.6 L3 10.4 L9.4 11.2 Z" fill="${d}" stroke="${d}" stroke-width=".6" stroke-linejoin="round"/><circle cx="12" cy="8.2" r="1.1" fill="${l}"/>` +
    `<path d="M14 12.5 Q21 11 25.5 19.5 Q20.5 21 15.5 18.5 Q13 16 14 12.5 Z" fill="${d}" opacity=".75"/><path d="M16 14.5 Q20 14.5 22.5 18" stroke="${l}" stroke-width=".8" fill="none" stroke-linecap="round"/>` },
  bull: { n: 'Touro', f: (m, d, l) => `<path d="M9 9 Q4.5 9 2.5 4 Q6 6.5 10 6 Z M23 9 Q27.5 9 29.5 4 Q26 6.5 22 6 Z" fill="${l}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/>` +
    `<path d="M16 29 Q11 29 10.5 24 L8.5 14 Q7.5 7.5 16 7 Q24.5 7.5 23.5 14 L21.5 24 Q21 29 16 29 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M8.5 11 L4 12.5 L8.5 15 Z M23.5 11 L28 12.5 L23.5 15 Z" fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/><ellipse cx="16" cy="25" rx="4.6" ry="3.6" fill="${l}" stroke="${d}" stroke-width=".9"/>` +
    `<circle cx="14.2" cy="25" r=".9" fill="${d}"/><circle cx="17.8" cy="25" r=".9" fill="${d}"/><circle cx="12.5" cy="14.5" r="1.3" fill="${d}"/><circle cx="19.5" cy="14.5" r="1.3" fill="${d}"/>` +
    `<path d="M14 9 Q16 11.5 18 9" stroke="${d}" stroke-width=".9" fill="none"/>` },
  fish: { n: 'Golfinho', f: (m, d, l) => `<path d="M3 17 Q8 6.5 18 7.5 Q25 8.5 27 15 L30 12 L29 18 L31 23 L26.5 20.5 Q22 26 14 25 Q8 24 3 17 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M14 7.8 L16 3 L19.5 8" fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/><path d="M13 22 L11 28 L17 24.5" fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/>` +
    `<path d="M5.5 17.5 Q12 21.5 22 18.5" stroke="${l}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="8.5" cy="14" r="1.2" fill="${d}"/>` },
  serpent: { n: 'Serpente', f: (m, d, l) => { const p = 'M7 28.5 C1.5 23 8 18.5 15.5 18.5 C24 18.5 28 12.5 23 8 C19.5 5 13.5 6.5 13 10'; return `<path d="${p}" stroke="${d}" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="${p}" stroke="${m}" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="${p}" stroke="${l}" stroke-width="1" fill="none" stroke-dasharray="1.5 2.5"/>` +
    `<path d="M9.5 11 Q10 6.5 14 6.8 Q17.5 7.5 16.5 11 Q15.5 13.5 12 13.3 Q9.5 13 9.5 11 Z" fill="${m}" stroke="${d}" stroke-width="1"/><circle cx="13.2" cy="9.2" r=".9" fill="${d}"/><path d="M10 12 L7 13.5 M7 13.5 L5.8 12.8 M7 13.5 L6.2 14.8" stroke="#c0302a" stroke-width=".8" stroke-linecap="round"/>`; } },
  dove: { n: 'Pomba', f: (m, d, l) => `<path d="M3 19 Q8 17.5 11 13 Q12 6 18 3 Q16.5 8 18 12 Q22 9 30 8.5 Q25 14 20.5 17.5 Q20 23 13.5 25 L9.5 29 L9.5 24.5 Q5 23 3 19 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M18 12 Q16 15 13 16 M20.5 17.5 Q17.5 18.5 14.5 18.5" stroke="${d}" stroke-width=".8" fill="none"/><circle cx="6.5" cy="18" r=".8" fill="${d}"/><path d="M3 19 L1 18.6 L3 18" fill="${l}" stroke="${d}" stroke-width=".5"/>` +
    `<path d="M2.5 19.5 Q1 23 3.5 25" stroke="#4a8a3a" stroke-width="1" fill="none"/><ellipse cx="2.4" cy="22.5" rx="1" ry=".55" fill="#6aa84f"/><ellipse cx="3.6" cy="24.6" rx="1" ry=".55" fill="#6aa84f"/>` },
  // ------------------------------------------------------------------ coisas
  crown: { n: 'Coroa', f: (m, d, l) => `<path d="M5 24.5 L3.5 10.5 L10 16 L16 6.5 L22 16 L28.5 10.5 L27 24.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<rect x="4.6" y="22" width="22.8" height="5" rx="1" fill="${l}" stroke="${d}" stroke-width="1"/><circle cx="10" cy="24.5" r="1.3" fill="${d}"/><circle cx="16" cy="24.5" r="1.5" fill="#c0302a" stroke="${d}" stroke-width=".6"/><circle cx="22" cy="24.5" r="1.3" fill="${d}"/>` +
    `<circle cx="3.5" cy="10.5" r="1.9" fill="${l}" stroke="${d}" stroke-width=".8"/><circle cx="16" cy="6.5" r="2.1" fill="${l}" stroke="${d}" stroke-width=".8"/><circle cx="28.5" cy="10.5" r="1.9" fill="${l}" stroke="${d}" stroke-width=".8"/>` },
  tower: { n: 'Torre', f: (m, d, l) => `<path d="M9 29.5 V12 H23 V29.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1"/><path d="M7 12.5 V4.5 H11 V7.5 H14 V4.5 H18 V7.5 H21 V4.5 H25 V12.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M13.3 29.5 V23 Q16 20 18.7 23 V29.5 Z" fill="${d}"/><rect x="15" y="14.5" width="2" height="4" rx="1" fill="${d}"/><path d="M9 17 H13 M19 17 H23 M9 22 H12 M20 22 H23 M11 12.5 V17 M21 12.5 V17" stroke="${l}" stroke-width=".8"/>` },
  castle: { n: 'Castelo', f: (m, d, l) => `<path d="M3 29.5 V9 H5 V6 H7 V9 H9 V6 H11 V9 H12 V29.5 Z M20 29.5 V9 H21 V6 H23 V9 H25 V6 H27 V9 H29 V29.5 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M12 29.5 V15 H13.5 V12.5 H15.5 V15 H16.5 V12.5 H18.5 V15 H20 V29.5 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M13.5 29.5 V24 Q16 21 18.5 24 V29.5 Z" fill="${d}"/>` +
    `<rect x="6.5" y="13" width="2" height="3.5" rx="1" fill="${d}"/><rect x="23.5" y="13" width="2" height="3.5" rx="1" fill="${d}"/><path d="M7.5 2 V6 M7.5 2 L11 3.2 L7.5 4.4" stroke="${d}" stroke-width=".8" fill="${l}"/>` },
  swords: { n: 'Espadas', f: (m, d, l) => { const s = `<path d="M16 1.5 L18 5 V20 H14 V5 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M16 4 V19" stroke="${d}" stroke-width=".6"/><rect x="10.5" y="19.5" width="11" height="2.6" rx="1.2" fill="${m}" stroke="${d}" stroke-width=".9"/><rect x="14.9" y="22" width="2.2" height="5" fill="${d}"/><circle cx="16" cy="28.6" r="2" fill="${m}" stroke="${d}" stroke-width=".9"/>`;
    return `<g transform="rotate(-40 16 16)">${s}</g><g transform="rotate(40 16 16)">${s}</g>`; } },
  axe: { n: 'Machado', f: (m, d, l) => `<path d="M15 3 H17 V30 H15 Z" fill="#8a5a30" stroke="${d}" stroke-width=".9"/>` +
    `<path d="M17 6 Q24 4 28 8 Q30.5 13 28 18 Q24 21.5 17 19 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M15 7.5 Q9 6.5 5.5 9.5 Q4 13 5.5 16 Q9 18.5 15 17.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M26 8.5 Q28.3 13 26 17.5 M6.8 10.5 Q5.8 13 6.8 15.3" stroke="${l}" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="16" cy="3" r="1.6" fill="${m}" stroke="${d}" stroke-width=".8"/>` },
  hammer: { n: 'Martelo', f: (m, d, l) => `<path d="M14.6 11 H17.4 L17.8 30 H14.2 Z" fill="#8a5a30" stroke="${d}" stroke-width=".9"/>` +
    `<path d="M5 4.5 H27 Q28.5 4.5 28.5 6 V11 Q28.5 12.5 27 12.5 H5 Q3.5 12.5 3.5 11 V6 Q3.5 4.5 5 4.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1"/><path d="M6 6.5 H26" stroke="${l}" stroke-width="1.3" stroke-linecap="round"/>` +
    `<path d="M3.5 6 H6.5 V11 H3.5 M28.5 6 H25.5 V11 H28.5" fill="${d}"/>` },
  anchor: { n: 'Âncora', f: (m, d, l) => `<circle cx="16" cy="5.5" r="3" fill="none" stroke="${d}" stroke-width="3.4"/><circle cx="16" cy="5.5" r="3" fill="none" stroke="${m}" stroke-width="1.8"/>` +
    `<rect x="14.6" y="8" width="2.8" height="19" fill="${m}" stroke="${d}" stroke-width="1"/><rect x="9.5" y="10.5" width="13" height="2.8" rx="1.4" fill="${m}" stroke="${d}" stroke-width="1"/>` +
    `<path d="M4.5 17.5 Q5.5 27.5 16 29 Q26.5 27.5 27.5 17.5 L24.6 19.8 Q23.6 25.4 16 26 Q8.4 25.4 7.4 19.8 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M4.5 17.5 L2.5 22.5 L8.2 20.6 Z M27.5 17.5 L29.5 22.5 L23.8 20.6 Z" fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/><path d="M15.4 10 V24" stroke="${l}" stroke-width=".9"/>` },
  key: { n: 'Chave', f: (m, d, l) => `<path d="M16 2 A6.5 6.5 0 1 1 15.99 2 Z M16 5.5 A3 3 0 1 0 16.01 5.5 Z" fill="${m}" stroke="${d}" stroke-width="1" fill-rule="evenodd"/>` +
    `<rect x="14.7" y="14.2" width="2.6" height="15.3" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M17.3 21.5 H22 V24 H20 V25.6 H22 V28.2 H17.3 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M11.2 6 Q10.5 9 12 11.5" stroke="${l}" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M15.4 16 V28" stroke="${l}" stroke-width=".8"/>` },
  chalice: { n: 'Cálice', f: (m, d, l) => `<path d="M7.5 4.5 H24.5 Q24.5 15.5 16 17.5 Q7.5 15.5 7.5 4.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<ellipse cx="16" cy="4.6" rx="8.5" ry="1.6" fill="${l}" stroke="${d}" stroke-width=".8"/><rect x="14.8" y="17" width="2.4" height="6.5" fill="${m}" stroke="${d}" stroke-width=".9"/><ellipse cx="16" cy="20" rx="2.6" ry="1.4" fill="${l}" stroke="${d}" stroke-width=".8"/>` +
    `<path d="M9 29 Q9.5 24 16 23.5 Q22.5 24 23 29 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M10.5 8 Q11 13 14 15" stroke="${l}" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="16" cy="11" r="1.6" fill="#c0302a" stroke="${d}" stroke-width=".5"/>` },
  tree: { n: 'Carvalho', f: (m, d, l) => `<path d="M14 18 H18 L18.5 27 L22 30 H10 L13.5 27 Z" fill="${d}"/>` +
    embUnion(`<circle cx="16" cy="9" r="7"/><circle cx="9" cy="13.5" r="5.6"/><circle cx="23" cy="13.5" r="5.6"/><circle cx="16" cy="16" r="6"/><circle cx="11" cy="7.5" r="4"/><circle cx="21" cy="7.5" r="4"/>`, m, d) +
    `<path d="M12 6 Q14 4 17 4.5 M6.5 12 Q7.5 10 9.5 9.5" stroke="${l}" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="20" cy="12" r="1.1" fill="${l}"/><circle cx="12" cy="15" r="1.1" fill="${l}"/><circle cx="17" cy="18" r="1.1" fill="${l}"/>` },
  wheat: { n: 'Trigo', f: (m, d, l) => { const st = a => { let g = `<path d="M16 30 L16 6" stroke="${d}" stroke-width="1.2"/>`; for (let i = 0; i < 5; i++) { const y = 8 + i * 3.6; g += `<ellipse cx="14.2" cy="${y}" rx="1.6" ry="2.6" transform="rotate(-28 14.2 ${y})" fill="${m}" stroke="${d}" stroke-width=".7"/><ellipse cx="17.8" cy="${y}" rx="1.6" ry="2.6" transform="rotate(28 17.8 ${y})" fill="${m}" stroke="${d}" stroke-width=".7"/>`; } g += `<ellipse cx="16" cy="5" rx="1.4" ry="2.6" fill="${l}" stroke="${d}" stroke-width=".7"/>`; return `<g transform="rotate(${a} 16 30)">${g}</g>`; };
    return st(-24) + st(24) + st(0) + `<path d="M11 24 Q16 27 21 24" stroke="${l}" stroke-width="1.6" fill="none"/>`; } },
  rose: { n: 'Rosa', f: (m, d, l) => { let s = '', p = ''; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * EMB_TAU / 5, b = a + Math.PI / 5; s += `<path d="M${embPt(16, 16, 6, b - 0.25)} L${embPt(16, 16, 14.5, b)} L${embPt(16, 16, 6, b + 0.25)} Z" fill="#4a8a3a" stroke="${d}" stroke-width=".7"/>`; p += `<circle cx="${(16 + Math.cos(a) * 6.5).toFixed(2)}" cy="${(16 + Math.sin(a) * 6.5).toFixed(2)}" r="6"/>`; }
    return s + embUnion(p, m, d, 2) + `<circle cx="16" cy="16" r="4.2" fill="${l}" stroke="${d}" stroke-width=".9"/>` + [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${(16 + Math.cos(i) * 2).toFixed(2)}" cy="${(16 + Math.sin(i) * 2).toFixed(2)}" r=".6" fill="${d}"/>`).join(''); } },
  fleur: { n: 'Flor-de-lis', f: (m, d, l) => `<g fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round">` +
    `<path d="M16 1.5 C19.5 6 20.5 10.5 18.2 15 L16 18.5 L13.8 15 C11.5 10.5 12.5 6 16 1.5 Z"/>` +
    `<path d="M14.5 17.5 C10 17.5 5.5 15.5 4.5 11 C3.8 7.6 6.2 5.6 8.6 6.8 C6.6 9 7.4 12.2 10.4 13.4 C12.4 14.2 13.6 15.4 14.5 17.5 Z"/>` +
    `<path d="M17.5 17.5 C22 17.5 26.5 15.5 27.5 11 C28.2 7.6 25.8 5.6 23.4 6.8 C25.4 9 24.6 12.2 21.6 13.4 C19.6 14.2 18.4 15.4 17.5 17.5 Z"/>` +
    `<path d="M12.5 20.5 Q12.5 26 9 28.5 Q13.5 28.8 16 25 Q18.5 28.8 23 28.5 Q19.5 26 19.5 20.5 Z"/></g>` +
    `<rect x="8.5" y="17.5" width="15" height="3.2" rx="1.2" fill="${l}" stroke="${d}" stroke-width="1"/><path d="M16 4.5 C17.5 7.5 17.5 11 16.4 14" stroke="${l}" stroke-width="1" fill="none" stroke-linecap="round"/>` },
  clover: { n: 'Trevo', f: (m, d, l) => { const h = `<path d="M16 15.5 C12 13 8.5 9.5 10.5 6 C12 3.6 15 4 16 6.5 C17 4 20 3.6 21.5 6 C23.5 9.5 20 13 16 15.5 Z"/>`;
    return `<path d="M16 16 Q17 23 21 29" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M16 16 Q17 23 21 29" stroke="${m}" stroke-width="1" fill="none" stroke-linecap="round"/>` + embUnion(h + `<g transform="rotate(120 16 16)">${h}</g><g transform="rotate(240 16 16)">${h}</g>`, m, d, 2) +
      `<path d="M16 6.5 V13 M8.4 18.4 L13.8 15.6 M23.6 18.4 L18.2 15.6" stroke="${l}" stroke-width=".9" stroke-linecap="round"/>`; } },
  star: { n: 'Estrela', f: (m, d, l) => { const o = [], ii = []; for (let i = 0; i < 5; i++) { o.push(embPt(16, 16.5, 13.5, -Math.PI / 2 + i * EMB_TAU / 5)); ii.push(embPt(16, 16.5, 5.6, -Math.PI / 2 + Math.PI / 5 + i * EMB_TAU / 5)); }
    return `<path d="${embStar(16, 16.5, 5, 13.5, 5.6)}" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` + o.map((p, i) => `<path d="M16 16.5 L${p} L${ii[(i + 4) % 5]} Z" fill="${l}"/>`).join('') + `<path d="${embStar(16, 16.5, 5, 13.5, 5.6)}" fill="none" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>`; } },
  sun: { n: 'Sol', f: (m, d, l) => { let r = ''; for (let k = 0; k < 16; k++) { const a = k * EMB_TAU / 16, R = k % 2 ? 11.5 : 15; r += `<path d="M${embPt(16, 16, 7.5, a - 0.16)} L${embPt(16, 16, R, a)} L${embPt(16, 16, 7.5, a + 0.16)} Z"/>`; }
    return `<g fill="${m}" stroke="${d}" stroke-width=".9" stroke-linejoin="round">${r}</g><circle cx="16" cy="16" r="7.6" fill="${m}" stroke="${d}" stroke-width="1.1"/><circle cx="16" cy="16" r="5.4" fill="${l}"/>` +
      `<circle cx="14" cy="15" r=".9" fill="${d}"/><circle cx="18" cy="15" r=".9" fill="${d}"/><path d="M13.6 18 Q16 20 18.4 18" stroke="${d}" stroke-width=".9" fill="none" stroke-linecap="round"/>`; } },
  moon: { n: 'Lua', f: (m, d, l) => `<path d="M19 3.5 A12.5 12.5 0 1 0 19 28.5 A13.5 13.5 0 0 1 19 3.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M10 9 Q6.5 14 8.5 20.5" stroke="${l}" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="${embStar(24.5, 11, 4, 3.6, 1.1)}" fill="${l}" stroke="${d}" stroke-width=".6"/><path d="${embStar(26, 21, 4, 2.4, .8)}" fill="${l}" stroke="${d}" stroke-width=".5"/>` },
  cross: { n: 'Cruz pátea', f: (m, d, l) => `<path d="M10.5 2.5 H21.5 L18.2 13.8 L29.5 10.5 V21.5 L18.2 18.2 L21.5 29.5 H10.5 L13.8 18.2 L2.5 21.5 V10.5 L13.8 13.8 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M12.5 4.5 H16 L15 13.5 Z M4.5 12.5 V16 L13.5 15 Z" fill="${l}"/><circle cx="16" cy="16" r="2" fill="${d}"/>` },
  crossl: { n: 'Cruz', f: (m, d, l) => `<path d="M13.8 2.5 H18.2 V9.5 H25.5 V13.9 H18.2 V29.5 H13.8 V13.9 H6.5 V9.5 H13.8 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M15 4 V28 M8 11 H24" stroke="${l}" stroke-width="1" stroke-linecap="round"/><circle cx="16" cy="11.7" r="3.2" fill="${m}" stroke="${d}" stroke-width="1"/><circle cx="16" cy="11.7" r="1.4" fill="${l}"/>` },
  flame: { n: 'Chama', f: (m, d, l) => `<path d="M16 1.5 C18 7.5 25.5 10 25.5 19 C25.5 25.5 21 29.5 16 29.5 C11 29.5 6.5 25.5 6.5 19 C6.5 14 9.5 11 10.8 6.5 C12 10.5 13 12 14.3 12.3 C14.2 8 15 5 16 1.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M16 12.5 C17 16.8 21.2 18 21.2 22.4 C21.2 26 18.6 27.8 16 27.8 C13.4 27.8 10.8 26 10.8 22.4 C10.8 19.2 13.4 18 14 16 C15 17.6 16 16.2 16 12.5 Z" fill="${l}"/><path d="M16 20 C17 22 18.4 22.6 18.4 24.6 C18.4 26 17.2 26.8 16 26.8 C14.8 26.8 13.6 26 13.6 24.6 C13.6 23 15.2 22.4 16 20 Z" fill="#fffaf0" opacity=".85"/>` },
  book: { n: 'Livro', f: (m, d, l) => `<path d="M16 7.5 Q10 4 3 5.5 V25 Q10 23.5 16 27 Q22 23.5 29 25 V5.5 Q22 4 16 7.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M16 8.5 Q11 5.6 5 6.8 V23.4 Q11 22.4 16 25 Z M16 8.5 Q21 5.6 27 6.8 V23.4 Q21 22.4 16 25 Z" fill="#f6eedc" stroke="${d}" stroke-width=".8" stroke-linejoin="round"/>` +
    `<path d="M7 10.5 Q11 9.8 14 11.2 M7 13.5 Q11 12.8 14 14.2 M7 16.5 Q11 15.8 14 17.2 M18 11.2 Q21 9.8 25 10.5 M18 14.2 Q21 12.8 25 13.5 M18 17.2 Q21 15.8 25 16.5" stroke="${l === '#ffffff' ? d : m}" stroke-width=".8" fill="none" stroke-linecap="round"/><path d="M16 8.5 V25" stroke="${d}" stroke-width="1"/>` },
  hourglass: { n: 'Ampulheta', f: (m, d, l) => `<path d="M9 5 H23 Q23 12 17.4 16 Q23 20 23 27 H9 Q9 20 14.6 16 Q9 12 9 5 Z" fill="#eef6fa" stroke="${d}" stroke-width="1" stroke-linejoin="round" opacity=".95"/>` +
    `<path d="M11.2 8.5 H20.8 Q19.5 12.5 16 14.8 Q12.5 12.5 11.2 8.5 Z M10.8 26 Q11 22 16 20.5 Q21 22 21.2 26 Z" fill="${l}" stroke="${d}" stroke-width=".6"/><path d="M16 14.8 V20.5" stroke="${l}" stroke-width=".8"/>` +
    `<rect x="6" y="2" width="20" height="3.4" rx="1.2" fill="${m}" stroke="${d}" stroke-width="1"/><rect x="6" y="26.6" width="20" height="3.4" rx="1.2" fill="${m}" stroke="${d}" stroke-width="1"/>` +
    `<path d="M7.5 5.4 V26.6 M24.5 5.4 V26.6" stroke="${m}" stroke-width="1.6"/><path d="M7.5 5.4 V26.6 M24.5 5.4 V26.6" stroke="${d}" stroke-width=".5"/>` },
  quill: { n: 'Pena', f: (m, d, l) => `<path d="M6 28 Q9 14 19 6.5 Q24 3 28.5 2.5 Q28 7 24.5 12 Q17.5 22 6 28 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M5 29.5 L21 10.5" stroke="${d}" stroke-width="1.2" stroke-linecap="round"/><path d="M11 21 L8.5 19.5 M14 17.5 L12 15 M17 14 L15.5 11 M20 10.8 L19 8.2 M13 20.5 L15.5 21.8 M16 17 L19 17.5 M19 13.5 L22 13.2" stroke="${l}" stroke-width=".8" stroke-linecap="round"/>` +
    `<path d="M4 31 L5.5 28 L7 29.5 Z" fill="${d}"/>` },
  heart: { n: 'Coração', f: (m, d, l) => `<path d="M16 28.5 C6 21.5 2.5 15.5 2.5 10.5 C2.5 6.3 5.6 3.5 9.4 3.5 C12.4 3.5 14.5 5.4 16 8 C17.5 5.4 19.6 3.5 22.6 3.5 C26.4 3.5 29.5 6.3 29.5 10.5 C29.5 15.5 26 21.5 16 28.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M7 8 Q8.5 6 11 6.5" stroke="${l}" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="7" cy="11" r="1" fill="${l}"/>` },
  bolt: { n: 'Raio', f: (m, d, l) => `<path d="M19 1.5 L6.5 18 H14 L11.5 30.5 L25.5 12 H18 L21.5 1.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M18.8 3.5 L9.5 16.5 H12" stroke="${l}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
  mountain: { n: 'Montanha', f: (m, d, l) => `<path d="M1.5 28.5 L11.5 9 L16 16 L21 6 L30.5 28.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M21 6 L24.5 14 L22.5 12.8 L21 15 L19 12.5 L17.6 13.6 Z M11.5 9 L14.2 13.6 L12.6 12.9 L11.2 14.6 L9.8 12.6 L8.6 13.3 Z" fill="#fffaf0" stroke="${d}" stroke-width=".6" stroke-linejoin="round"/>` +
    `<path d="M21 6 L26 28.5 M11.5 9 L14 28.5" stroke="${d}" stroke-width=".7" opacity=".6"/><path d="M5 28.5 L11.5 15 M17 28.5 L21 18" stroke="${l}" stroke-width="1" stroke-linecap="round"/>` },
  ship: { n: 'Navio', f: (m, d, l) => `<path d="M3 20 H29 L25 27.5 H7 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M5 22.5 H27" stroke="${l}" stroke-width="1"/>` +
    `<path d="M15.2 3 H16.8 V20 H15.2 Z" fill="#8a5a30" stroke="${d}" stroke-width=".7"/><path d="M8 6 Q16 4.5 24 6 Q25 11.5 24 17 Q16 15.5 8 17 Q7 11.5 8 6 Z" fill="#f6eedc" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M16 6 V16" stroke="${d}" stroke-width=".7"/><path d="M12 10 L16 7.5 L20 10 L16 12.5 Z" fill="${m}"/><path d="M16.8 3 L21 4.2 L16.8 5.4 Z" fill="${m}" stroke="${d}" stroke-width=".5"/>` +
    `<path d="M2 29.5 Q5 28 8 29.5 Q11 31 14 29.5 Q17 28 20 29.5 Q23 31 26 29.5 Q29 28 31 29.5" stroke="${d}" stroke-width="1" fill="none"/>` },
  bell: { n: 'Sino', f: (m, d, l) => `<path d="M16 3 Q23.5 3 24 13 L25 21 Q27 23.5 28.5 25 H3.5 Q5 23.5 7 21 L8 13 Q8.5 3 16 3 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M5 25 H27" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="27.8" r="2.4" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M13 1.5 H19 V3.8 H13 Z" fill="${d}"/>` +
    `<path d="M11 8 Q10 13 10.5 20" stroke="${l}" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M8.6 17 H23.4" stroke="${d}" stroke-width=".7"/>` },
  eye: { n: 'Olho', f: (m, d, l) => `<path d="M16 2.5 L30 28 H2 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M16 6.5 L26.6 26 H5.4 Z" fill="none" stroke="${l}" stroke-width=".8"/>` +
    `<path d="M7.5 19.5 Q16 11 24.5 19.5 Q16 28 7.5 19.5 Z" fill="#fffaf0" stroke="${d}" stroke-width="1"/><circle cx="16" cy="19.5" r="3.6" fill="${l}" stroke="${d}" stroke-width=".8"/><circle cx="16" cy="19.5" r="1.7" fill="${d}"/><circle cx="17" cy="18.5" r=".6" fill="#fffaf0"/>` +
    `<path d="M16 7.5 V11 M11.5 10.5 L12.8 13 M20.5 10.5 L19.2 13" stroke="${l}" stroke-width=".8" stroke-linecap="round"/>` },
  skull: { n: 'Caveira', f: (m, d, l) => `<path d="M16 2.5 C23.5 2.5 27.5 7.5 27.5 13.5 C27.5 18 25 20 23 21 V25.5 Q23 27.5 21 27.5 H11 Q9 27.5 9 25.5 V21 C7 20 4.5 18 4.5 13.5 C4.5 7.5 8.5 2.5 16 2.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M10 12 Q12 10 14 12 Q14.3 16 11.2 16.5 Q9 16 10 12 Z M22 12 Q20 10 18 12 Q17.7 16 20.8 16.5 Q23 16 22 12 Z" fill="${d}"/><path d="M16 17.5 L14.3 21 H17.7 Z" fill="${d}"/>` +
    `<path d="M12.5 23.5 V27.5 M15 23.5 V27.5 M17.5 23.5 V27.5 M20 23.5 V27.5 M10.5 23.5 H21.5" stroke="${d}" stroke-width=".8"/><path d="M8 9 Q10 5 15 4.5" stroke="${l}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` },
  compass: { n: 'Esquadro e compasso', f: (m, d, l) => `<path d="M3 27 L16 13.5 L29 27 L25.5 29.5 L16 19.5 L6.5 29.5 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M16 6 L8.5 25 L10.8 25.8 L16 12.2 L21.2 25.8 L23.5 25 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><circle cx="16" cy="5.2" r="2.6" fill="${m}" stroke="${d}" stroke-width="1"/><circle cx="16" cy="5.2" r=".9" fill="${d}"/>` +
    `<path d="M16 1 V2.6" stroke="${d}" stroke-width="1.2" stroke-linecap="round"/>` },
  snowflake: { n: 'Floco de neve', f: (m, d, l) => { let a = ''; for (let k = 0; k < 6; k++) { const t = k * 60; a += `<g transform="rotate(${t} 16 16)"><path d="M16 16 V2.5 M16 7 L12.5 4 M16 7 L19.5 4 M16 11.5 L12 8.5 M16 11.5 L20 8.5"/></g>`; }
    return `<g stroke="${d}" stroke-width="3.6" stroke-linecap="round" fill="none">${a}</g><g stroke="${m}" stroke-width="2" stroke-linecap="round" fill="none">${a}</g><path d="${embStar(16, 16, 6, 4.6, 2.6, 0)}" fill="${l}" stroke="${d}" stroke-width=".8"/>`; } },
  helm: { n: 'Elmo', f: (m, d, l) => `<path d="M6 27 V14 Q6 4 16 3.5 Q26 4 26 14 V27 Q16 30.5 6 27 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M8.5 14 H23.5 V16.5 H8.5 Z" fill="${d}"/><path d="M16 4 V27.8" stroke="${l}" stroke-width="1.2"/><circle cx="11" cy="21" r=".8" fill="${d}"/><circle cx="11" cy="24" r=".8" fill="${d}"/><circle cx="21" cy="21" r=".8" fill="${d}"/><circle cx="21" cy="24" r=".8" fill="${d}"/>` +
    `<path d="M16 3.5 Q20 0 26 1.5 Q21.5 2.5 20 6" fill="#c0302a" stroke="${d}" stroke-width=".7"/><path d="M8.5 9.5 Q10 6.5 13.5 5.8" stroke="${l}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` },
  arrows: { n: 'Flechas', f: (m, d, l) => { const a = `<path d="M16 6 V24" stroke="${d}" stroke-width="2.8" stroke-linecap="round"/><path d="M16 6 V24" stroke="#a8763c" stroke-width="1.3" stroke-linecap="round"/><path d="M16 1 L19.6 7.6 H12.4 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M16 22 L12.6 25 V30 L16 27.4 L19.4 30 V25 Z" fill="${l}" stroke="${d}" stroke-width=".9" stroke-linejoin="round"/><path d="M16 23 V28" stroke="${d}" stroke-width=".6"/>`;
    return `<g transform="rotate(-38 16 16)">${a}</g><g transform="rotate(38 16 16)">${a}</g><circle cx="16" cy="16" r="2.2" fill="${m}" stroke="${d}" stroke-width=".9"/>`; } },
  candle: { n: 'Vela', f: (m, d, l) => `<path d="M11 13 H21 V27 H11 Z" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M11 13 Q13 16 13 18 Q14 16 15 13.5" fill="${l}"/><path d="M13 14 V26" stroke="${l}" stroke-width="1.2"/>` +
    `<path d="M6.5 27 H25.5 Q27 27 27 28.5 V29.5 H5 V28.5 Q5 27 6.5 27 Z" fill="${d}"/><path d="M16 13 V10.5" stroke="${d}" stroke-width=".9"/>` +
    `<path d="M16 2 C17.5 5 19 6.5 19 8.5 C19 10.3 17.6 11 16 11 C14.4 11 13 10.3 13 8.5 C13 6.5 14.5 5 16 2 Z" fill="#f7a838" stroke="#a8580a" stroke-width=".7"/><path d="M16 6 C16.8 7.4 17.4 8 17.4 9 C17.4 9.8 16.8 10.2 16 10.2 C15.2 10.2 14.6 9.8 14.6 9 C14.6 8 15.2 7.4 16 6 Z" fill="#fff4c0"/>` },
  wings: { n: 'Asas', f: (m, d, l) => embMir(`<path d="M15 12 Q9 5 2 4.5 Q3.5 8 5.5 9 Q2.5 10 2 13 Q5 13.5 6.5 14 Q3.5 16 4 19 Q7.5 18.5 9 18 Q8 21 9.5 23.5 Q13 20 15 17 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M14 13 Q9 9 4 7.5 M14 15 Q9 13 4.5 12.5 M14 16.5 Q10 16 6 17" stroke="${l}" stroke-width=".8" fill="none"/>`) +
    `<ellipse cx="16" cy="15" rx="1.8" ry="5" fill="${d}"/>` },
  lyre: { n: 'Lira', f: (m, d, l) => `<path d="M9 4 Q4 8 6 16 Q7.5 22 11 25 H21 Q24.5 22 26 16 Q28 8 23 4 Q25 9 23.5 15 Q22 20 19.5 21.5 H12.5 Q10 20 8.5 15 Q7 9 9 4 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` +
    `<rect x="7" y="6" width="18" height="2.4" rx="1.2" fill="${l}" stroke="${d}" stroke-width=".8"/><path d="M12.5 8.4 V21.5 M14.8 8.4 V21.5 M17.2 8.4 V21.5 M19.5 8.4 V21.5" stroke="${d}" stroke-width=".6"/>` +
    `<path d="M10 25 H22 L23 28.5 H9 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` },
  wheel: { n: 'Roda', f: (m, d, l) => { let s = ''; for (let k = 0; k < 8; k++) s += `<path d="M${embPt(16, 16, 3.5, k * EMB_TAU / 8)} L${embPt(16, 16, 11, k * EMB_TAU / 8)}"/>`;
    return `<circle cx="16" cy="16" r="13" fill="none" stroke="${d}" stroke-width="5"/><circle cx="16" cy="16" r="13" fill="none" stroke="${m}" stroke-width="3"/><g stroke="${d}" stroke-width="2.6" stroke-linecap="round">${s}</g><g stroke="${m}" stroke-width="1.2" stroke-linecap="round">${s}</g>` +
      `<circle cx="16" cy="16" r="4" fill="${m}" stroke="${d}" stroke-width="1"/><circle cx="16" cy="16" r="1.6" fill="${l}"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(k => `<circle cx="${(16 + Math.cos(k * EMB_TAU / 8 + 0.4) * 13).toFixed(2)}" cy="${(16 + Math.sin(k * EMB_TAU / 8 + 0.4) * 13).toFixed(2)}" r=".7" fill="${l}"/>`).join(''); } },
  scales: { n: 'Balança', f: (m, d, l) => `<path d="M15 4 H17 V27 H15 Z" fill="${m}" stroke="${d}" stroke-width=".8"/><path d="M10 29.5 Q11 26.5 16 26.5 Q21 26.5 22 29.5 Z" fill="${m}" stroke="${d}" stroke-width="1"/>` +
    `<path d="M4 8 H28" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/><path d="M4 8 H28" stroke="${m}" stroke-width="1.1" stroke-linecap="round"/><circle cx="16" cy="4" r="2" fill="${l}" stroke="${d}" stroke-width=".8"/>` +
    `<path d="M5 8 L2 17 M5 8 L8 17 M27 8 L24 17 M27 8 L30 17" stroke="${d}" stroke-width=".7"/>` +
    `<path d="M1 17 H9 Q8.5 21 5 21 Q1.5 21 1 17 Z M23 17 H31 Q30.5 21 27 21 Q23.5 21 23 17 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` },
  sword: { n: 'Espada', f: (m, d, l) => `<path d="M16 1 L18.6 5 V21 H13.4 V5 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M16 3.5 V20" stroke="${d}" stroke-width=".7"/>` +
    `<path d="M7 20.5 Q16 23 25 20.5 L24 23.5 Q16 25 8 23.5 Z" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><rect x="14.7" y="23.5" width="2.6" height="4.6" fill="${d}"/><circle cx="16" cy="29.2" r="2.2" fill="${m}" stroke="${d}" stroke-width=".9"/>` },
  shield: { n: 'Escudo', f: (m, d, l) => `<path d="M16 2.5 L27.5 6.5 Q27.5 21 16 29.5 Q4.5 21 4.5 6.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M16 5.5 L24.5 8.5 Q24.5 19.5 16 26 Z" fill="${l}"/><path d="M16 2.5 V29.5 M4.8 12 H27.2" stroke="${d}" stroke-width="1"/><circle cx="16" cy="12" r="2.6" fill="${m}" stroke="${d}" stroke-width="1"/>` },
  gem: { n: 'Gema', f: (m, d, l) => `<path d="M9 4 H23 L29 11 L16 29 L3 11 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M3 11 H29 M9 4 L12.5 11 L16 4 L19.5 11 L23 4 M12.5 11 L16 29 L19.5 11" stroke="${d}" stroke-width=".8" fill="none" stroke-linejoin="round"/><path d="M9 4 L12.5 11 H3 Z M16 4 L19.5 11 H12.5 Z" fill="${l}"/><path d="M12.5 11 L16 29 L3 11 Z" fill="${l}" opacity=".45"/>` },
  laurel: { n: 'Louros', f: (m, d, l) => { const br = () => { let g = `<path d="M11 28 A12 12 0 0 1 9.2 5" stroke="${d}" stroke-width="1.2" fill="none"/>`; for (let i = 0; i < 8; i++) { const a = Math.PI * (0.62 + i * 0.118), side = i % 2 ? 1 : -1, r = 12.2 + side * 1.9, x = 16 + Math.cos(a) * r, y = 16.5 + Math.sin(a) * r, rot = a * 180 / Math.PI + side * 32; g += `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="1.6" ry="3.4" transform="rotate(${rot.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})" fill="${m}" stroke="${d}" stroke-width=".7"/>`; } g += `<ellipse cx="9.4" cy="3.6" rx="1.4" ry="3" transform="rotate(20 9.4 3.6)" fill="${l}" stroke="${d}" stroke-width=".7"/>`; return g; };
    return br() + `<g transform="translate(32 0) scale(-1 1)">${br()}</g><path d="M10.5 26.5 Q16 24.5 21.5 26.5 L20.5 30 L16 28.4 L11.5 30 Z" fill="${l}" stroke="${d}" stroke-width=".8" stroke-linejoin="round"/><circle cx="16" cy="27" r="1.6" fill="${m}" stroke="${d}" stroke-width=".7"/>`; } },
  griffin: { n: 'Grifo', f: (m, d, l) => `<path d="M12 18 Q4.5 15.5 2.5 5 Q5.5 8.5 8.5 9 Q6 5.5 6.5 1.5 Q9.5 7 13 8.5 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M11 16 Q6.5 13 4.8 8.5 M12 12.5 Q9.5 9.5 8.4 5.5" stroke="${d}" stroke-width=".7" fill="none"/>` +
    `<path d="M9.5 30 Q8 22.5 11.5 17 Q9.5 11.5 13 7.5 Q16 4.5 20.5 5.2 L23 2.5 L22.8 6.3 Q24.6 7.4 25.3 9.4 L30.2 12.6 Q29.4 15.6 27.4 16.2 Q27.6 14.4 25.4 13.6 L23.6 14.6 Q21 18 22 22.5 Q23 26.5 25 30 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<path d="M25.3 9.4 L30.2 12.6 Q29.4 15.6 27.4 16.2 Q27.6 14.4 25.4 13.6 Z" fill="${l}" stroke="${d}" stroke-width=".8" stroke-linejoin="round"/><circle cx="21" cy="9.6" r="1.4" fill="${l}" stroke="${d}" stroke-width=".6"/><circle cx="21.2" cy="9.6" r=".6" fill="${d}"/>` +
    `<path d="M13 19.5 L15.5 21.5 L13.5 22.5 M12.6 24 L15.4 25.6 L13.2 26.8 M14.5 14 L17 16.5 L14.8 17.4" stroke="${l}" stroke-width=".9" fill="none" stroke-linejoin="round"/>` },
  crescent: { n: 'Crescente e estrela', f: (m, d, l) => `<path d="M18 3.5 A12.5 12.5 0 1 0 18 28.5 A13.2 13.2 0 0 1 18 3.5 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M8 10 Q5.5 15 7.5 21" stroke="${l}" stroke-width="1.3" fill="none" stroke-linecap="round"/>` +
    `<path d="${embStar(23, 16, 5, 6, 2.5, -Math.PI / 2 + 0.3)}" fill="${m}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/>` },
  hexagram: { n: 'Estrela de seis pontas', f: (m, d, l) => { const up = 'M16 2.5 L28.2 23.5 H3.8 Z', dn = 'M16 29.5 L3.8 8.5 H28.2 Z';
    return `<g fill="none" stroke-linejoin="round"><path d="${up}" stroke="${d}" stroke-width="4.4"/><path d="${dn}" stroke="${d}" stroke-width="4.4"/><path d="${up}" stroke="${m}" stroke-width="2.4"/><path d="${dn}" stroke="${m}" stroke-width="2.4"/></g><path d="M12.4 8.5 L16 2.5 L19.6 8.5" stroke="${l}" stroke-width=".8" fill="none"/>`; } },
  lotus: { n: 'Lótus', f: (m, d, l) => { const pet = (a, rx, ry) => `<ellipse cx="16" cy="${22 - ry}" rx="${rx}" ry="${ry}" transform="rotate(${a} 16 22)" fill="${m}" stroke="${d}" stroke-width="1"/>`;
    return pet(-72, 3, 7.5) + pet(72, 3, 7.5) + pet(-38, 3.4, 9) + pet(38, 3.4, 9) + pet(0, 3.8, 10.5) + `<path d="M16 14 V21" stroke="${l}" stroke-width="1" stroke-linecap="round"/><path d="M4 24 Q16 29 28 24 Q16 26.5 4 24 Z" fill="${l}" stroke="${d}" stroke-width="1" stroke-linejoin="round"/><path d="M7 27.5 Q16 31 25 27.5" stroke="${d}" stroke-width="1" fill="none"/>`; } },
  mjolnir: { n: 'Martelo dos deuses', f: (m, d, l) => `<path d="M4 4 H28 L26.5 7 L28 13 H4 L5.5 7 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/><path d="M7 6.5 H25 M7 10.5 H25" stroke="${l}" stroke-width=".8"/>` +
    `<path d="M13.8 13 H18.2 V25 H13.8 Z" fill="#8a5a30" stroke="${d}" stroke-width="1"/><path d="M13.8 15.5 L18.2 17.5 M13.8 18.5 L18.2 20.5 M13.8 21.5 L18.2 23.5" stroke="${d}" stroke-width=".8"/>` +
    `<circle cx="16" cy="27.5" r="2.6" fill="none" stroke="${d}" stroke-width="2.6"/><circle cx="16" cy="27.5" r="2.6" fill="none" stroke="${m}" stroke-width="1.2"/><path d="M12 8.5 L16 7 L20 8.5 L16 10 Z" fill="${d}"/>` },
};

// cores: aceita #rgb, #rrggbb e hsl(...); mistura com preto ou branco; brilho de 0 a 1
const EmbCol = {
  hex(c) {
    c = String(c || '#d6ae60').trim();
    if (c[0] === '#') { if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; return c.slice(0, 7).toLowerCase(); }
    const h = c.match(/hsla?\(\s*([\d.]+)[^\d.]+([\d.]+)%[^\d.]+([\d.]+)%/);
    if (h) { const H = +h[1] / 360, S = +h[2] / 100, L = +h[3] / 100; const q = L < 0.5 ? L * (1 + S) : L + S - L * S, p = 2 * L - q;
      const t = x => { x = (x + 1) % 1; return x < 1 / 6 ? p + (q - p) * 6 * x : x < 0.5 ? q : x < 2 / 3 ? p + (q - p) * (2 / 3 - x) * 6 : p; };
      return '#' + [t(H + 1 / 3), t(H), t(H - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
    return '#d6ae60';
  },
  rgb(c) { const n = parseInt(this.hex(c).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; },
  mix(c, to, k) { const a = this.rgb(c), b = this.rgb(to); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); },
  lum(c) { const [r, g, b] = this.rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; },
};

const Emblem = {
  keys() { return Object.keys(EMBLEMS); },
  has(k) { return !!EMBLEMS[k]; },
  name(k) { return EMBLEMS[k] ? EMBLEMS[k].n : ''; },
  // os três tons de uma cor (a sombra e o brilho saem dela)
  tones(c) { c = EmbCol.hex(c); const L = EmbCol.lum(c); return [c, EmbCol.mix(c, '#140c04', L < 0.25 ? 0.45 : 0.62), EmbCol.mix(c, '#ffffff', L > 0.8 ? 0.6 : 0.45)]; },
  // o desenho para pôr dentro de outro SVG (num quadro de 32 × 32)
  inner(k, col) { const E = EMBLEMS[k] || EMBLEMS.star, [m, d, l] = this.tones(col); this.cache = this.cache || new Map(); const key = k + col; let s = this.cache.get(key); if (!s) { s = E.f(m, d, l); this.cache.set(key, s); } return s; },
  // imagem para desenhar no mapa (guardada)
  img(k, col) { this.imgs = this.imgs || new Map(); const id = k + col; let im = this.imgs.get(id); if (!im) { im = new Image(); im.onload = () => { if (typeof World !== 'undefined' && World.chunks && World.chunks.size) World.chunks = new Map(); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(this.svg(k, col, 64)); this.imgs.set(id, im); } return im.complete && im.naturalWidth ? im : null; },
  // a imagem sozinha
  svg(k, col, size = 22, cls = 'emb') { return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-label="${this.name(k)}">${this.inner(k, col)}</svg>`; },
};

// ------------------------------------------------------------------ o escudo (reinos, famílias, sociedades e a religião)
// a = { field: cor do campo, metal: a segunda cor, division: a partição, charge: o emblema, chargeCol: a cor do emblema }
const ARMS_PARTS = [['plain', 'Liso'], ['pale', 'Partido'], ['fess', 'Cortado'], ['quarterly', 'Esquartelado'], ['bend', 'Banda'], ['chief', 'Chefe'], ['saltire', 'Aspa'], ['chevron', 'Asna'], ['bordure', 'Bordadura'], ['cross', 'Cruz']];
const ARMS_TINCTURES = ['#2f6fd6', '#2a4a8a', '#3fb7c9', '#3fae4a', '#2e6a2e', '#5a6a2a', '#c8322f', '#7a1f2a', '#d14f9a', '#8e44c4', '#4a2a6a', '#e08a2a', '#a8791a', '#6a4a2a', '#2a2a30', '#5a5a64'];
const ARMS_METALS = ['#f2c45a', '#e8eef4', '#1e1e24', '#d8b070', '#c8302a', '#fffaf0'];
const Arms = {
  // o desenho da partição no quadro 40 × 48
  part(div, m) {
    switch (div) {
      case 'pale': return `<rect x="20" width="20" height="48" fill="${m}"/>`;
      case 'fess': return `<rect y="22" width="40" height="26" fill="${m}"/>`;
      case 'quarterly': return `<rect x="20" width="20" height="22" fill="${m}"/><rect y="22" width="20" height="26" fill="${m}"/>`;
      case 'bend': return `<path d="M-2 4 L6 -2 L42 40 L34 48 Z" fill="${m}"/>`;
      case 'chief': return `<rect width="40" height="14" fill="${m}"/>`;
      case 'saltire': return `<path d="M0 0 L40 48 M40 0 L0 48" stroke="${m}" stroke-width="7"/>`;
      case 'chevron': return `<path d="M0 40 L20 18 L40 40 V30 L20 8 L0 30 Z" fill="${m}"/>`;
      case 'bordure': return `<path d="M3 3 H37 V22 C37 35 28 42 20 45.5 C12 42 3 35 3 22 Z" fill="none" stroke="${m}" stroke-width="7"/>`;
      case 'cross': return `<rect x="16.5" width="7" height="48" fill="${m}"/><rect y="16" width="40" height="7" fill="${m}"/>`;
    }
    return '';
  },
  // a cor do emblema: a escolhida ou a que mais contrasta com o campo
  chargeCol(a) { if (a.chargeCol) return a.chargeCol; const m = EmbCol.hex(a.metal || '#f2c45a'); return m === '#1e1e24' && EmbCol.lum(a.field || '#2f6fd6') < 0.35 ? '#f2c45a' : m; },
  // o escudo como uma imagem só (um elemento, em vez das ~25 peças do desenho), guardada pelo texto do desenho (o mesmo
  // escudo serve em qualquer tamanho). Pintar a imagem custa mais na primeira vez: só para poucos escudos repetidos.
  img(a, size = 40, cls = 'harms') {
    const svg = this.svg(a, 40, cls, true), m = this.uris || (this.uris = new Map());
    let u = m.get(svg); if (!u) { u = 'data:image/svg+xml,' + encodeURIComponent(svg); m.set(svg, u); if (m.size > 800) m.delete(m.keys().next().value); }
    return `<img class="${cls}" src="${u}" width="${size}" height="${Math.round(size * 1.2)}" alt="">`;
  },
  // (stable = o id do recorte fixo, para a imagem guardada de img(); no desenho dentro da página o id é único: dois
  // escudos iguais na página — o da casa no canto da tela e o da prévia — usavam o mesmo recorte, e quando o primeiro
  // estava escondido o desenho da partição vazava para fora do escudo)
  svg(a, size = 40, cls = 'harms', stable) {
    a = a || {}; const f = EmbCol.hex(a.field || '#2f6fd6'), m = EmbCol.hex(a.metal || '#f2c45a'), ch = Emblem.key(a.charge), cc = this.chargeCol(a);
    const id = ['ar', a.division || 'plain', ch, f.slice(1), m.slice(1), EmbCol.hex(cc).slice(1)].join('_') + (stable ? '' : '_' + (this._n = ((this._n || 0) + 1) % 1e9));
    const sh = 'M3 3 H37 V22 C37 35 28 42 20 45.5 C12 42 3 35 3 22 Z', h = Math.round(size * 1.2);
    const cy = a.division === 'chief' ? 26 : a.division === 'fess' ? 20 : 23, sc = a.division === 'chief' ? 0.62 : 0.72;
    return `<svg class="${cls}" width="${size}" height="${h}" viewBox="0 0 40 48" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}"><path d="${sh}"/></clipPath>` +
      `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>` +
      `<g clip-path="url(#${id})"><rect width="40" height="48" fill="${f}"/>${this.part(a.division, m)}</g>` +
      `<g transform="translate(${20 - 16 * sc} ${cy - 16 * sc}) scale(${sc})">${Emblem.inner(ch, cc)}</g>` +
      `<path d="${sh}" fill="url(#${id}g)"/><path d="${sh}" fill="none" stroke="#1a1208" stroke-width="2.2"/><path d="${sh}" fill="none" stroke="#d6ae60" stroke-width="0.9" transform="translate(20 24) scale(0.9) translate(-20 -24)"/></svg>`;
  },
  // a partição do escudo na bandeira (quadro 30 × 20): o mesmo desenho do brasão, deitado
  flagPart(div, m) {
    switch (div) {
      case 'pale': return `<rect x="15" width="15" height="20" fill="${m}"/>`;
      case 'fess': return `<rect y="10" width="30" height="10" fill="${m}"/>`;
      case 'quarterly': return `<rect x="15" width="15" height="10" fill="${m}"/><rect y="10" width="15" height="10" fill="${m}"/>`;
      case 'bend': return `<path d="M-2 2.5 L3.5 -2 L32 17.5 L26.5 22 Z" fill="${m}"/>`;
      case 'chief': return `<rect width="30" height="6" fill="${m}"/>`;
      case 'saltire': return `<path d="M0 0 L30 20 M30 0 L0 20" stroke="${m}" stroke-width="4.5"/>`;
      case 'chevron': return `<path d="M0 20 L15 9 L30 20 V14 L15 3 L0 14 Z" fill="${m}"/>`;
      case 'bordure': return `<rect x="1.75" y="1.75" width="26.5" height="16.5" fill="none" stroke="${m}" stroke-width="3.5"/>`;
      case 'cross': return `<rect x="12.75" width="4.5" height="20" fill="${m}"/><rect y="7.75" width="30" height="4.5" fill="${m}"/>`;
    }
    return '';
  },
  // bandeira 30 × 20: o campo, a partição e o emblema do brasão (no meio; abaixo do chefe quando há chefe)
  flag(a, w = 30, h = 20) {
    a = a || {}; const f = EmbCol.hex(a.field || '#2f6fd6'), m = EmbCol.hex(a.metal || '#f2c45a'), sc = a.division === 'chief' ? 0.36 : 0.42, cy = a.division === 'chief' ? 13 : 10;
    return `<svg class="hflag" width="${w}" height="${h}" viewBox="0 0 30 20" xmlns="http://www.w3.org/2000/svg"><rect width="30" height="20" fill="${f}"/>${this.flagPart(a.division, m)}` +
      `<g transform="translate(${15 - 16 * sc} ${cy - 16 * sc}) scale(${sc})">${Emblem.inner(Emblem.key(a.charge), this.chargeCol(a))}</g><rect width="30" height="20" fill="none" stroke="rgba(0,0,0,0.45)" stroke-width="0.8"/></svg>`;
  },
  // um brasão sorteado (sempre o mesmo para a mesma semente)
  random(seed) {
    let s = (seed * 9301 + 49297) % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const keys = Emblem.keys(), field = ARMS_TINCTURES[Math.floor(r() * ARMS_TINCTURES.length)];
    let metal = ARMS_METALS[Math.floor(r() * 3)]; if (metal === '#1e1e24' && EmbCol.lum(field) < 0.3) metal = '#f2c45a';
    return { field, metal, division: ARMS_PARTS[Math.floor(r() * ARMS_PARTS.length)][0], charge: keys[Math.floor(r() * keys.length)], chargeCol: null };
  },
};

// emojis antigos (jogos salvos e símbolos de antes) → o emblema desenhado
const EMB_FROM_OLD = { '⚜': 'fleur', '⚜️': 'fleur', '♛': 'crown', '👑': 'crown', '⚔': 'swords', '⚔️': 'swords', '✠': 'cross', '☀': 'sun', '☀️': 'sun', '✦': 'star', '☾': 'moon', '🌙': 'moon',
  '♞': 'horse', '♜': 'tower', '⚓': 'anchor', '✿': 'rose', '🌹': 'rose', '♣': 'clover', '❄': 'snowflake', '❄️': 'snowflake', '✚': 'crossl', '🦁': 'lion', '🦅': 'eagle', '🐉': 'dragon', '🗝️': 'key',
  '👁️': 'eye', '🔥': 'flame', '🐺': 'wolf', '💀': 'skull', '🌿': 'laurel', '🕯️': 'candle', '📐': 'compass', '🐍': 'serpent', '🛡️': 'shield' };
Emblem.key = c => EMBLEMS[c] ? c : (EMB_FROM_OLD[c] || 'star');

// ------------------------------------------------------------------ o editor de brasão (reino, família e sociedade)
// As partes devolvem botões; attr(k, v) diz o que cada botão faz (data-act do jogo ou data-ae do próprio editor).
const ARMS_FIELD_COLS = ARMS_TINCTURES.concat(['#e8e4dc', '#f2c45a']);
const ARMS_CHARGE_COLS = ['#f2c45a', '#e8eef4', '#fffaf0', '#1e1e24', '#c8322f', '#2f6fd6', '#3fae4a', '#8e44c4', '#e08a2a', '#7a4a2a', '#d14f9a', '#3fb7c9'];
const ArmsEdit = {
  sw(k, list, cur, attr) { cur = cur ? EmbCol.hex(cur) : ''; return `<div class="aed-sw">${list.map(c => `<button class="${EmbCol.hex(c) === cur ? 'on' : ''}" ${attr(k, c)} style="--c:${c}" title="${c}"></button>`).join('')}</div>`; },
  parts(a, attr, size = 30) { return `<div class="aed-grid aed-parts">${ARMS_PARTS.map(([k, n]) => `<button class="${a.division === k ? 'on' : ''}" ${attr('division', k)} title="${n}">${Arms.svg(Object.assign({}, a, { division: k }), size)}<small>${n}</small></button>`).join('')}</div>`; },
  emblems(a, attr, size = 30) { const c0 = Arms.chargeCol(a), col = EmbCol.lum(c0) < 0.3 ? '#e8d8a0' : c0; return `<div class="aed-grid aed-embs">${Emblem.keys().map(k => `<button class="${a.charge === k ? 'on' : ''}" ${attr('charge', k)} title="${Emblem.name(k)}">${Emblem.svg(k, col, size)}</button>`).join('')}</div>`; },
  // a cor do símbolo: as bolinhas e uma escolha livre
  chargeCols(a, attr, inputId) { const cur = Arms.chargeCol(a); return `<div class="aed-cc">${this.sw('chargeCol', ARMS_CHARGE_COLS, cur, attr)}${inputId ? `<label class="aed-free" title="Outra cor"><input type="color" id="${inputId}" value="${EmbCol.hex(cur)}"><span>outra</span></label>` : ''}</div>`; },
  // o editor inteiro, que cuida de si mesmo (no menu de começo e na janela da família)
  // opts.extra(a): mais opções na coluna do meio (botões data-ae); opts.onKey(k, v, a): trata uma chave própria
  full(a, title, opts) {
    const at = (k, v) => `data-ae="1" data-k="${k}" data-v="${v}"`;
    return `<div class="aed-prev"><div class="aed-big">${Arms.svg(a, 132)}</div><div class="aed-flag">${Arms.flag(a, 120, 80)}</div>${title ? `<b class="aed-t">${UI.esc(title)}</b>` : ''}
        <button class="aed-rnd" data-ae="1" data-k="rnd" data-v="1">${icon('g_dice')}<span>Sortear outro</span></button></div>
      <div class="aed-opts"><div class="aed-sec">Partição do escudo</div>${this.parts(a, at, 34)}
        <div class="aed-sec">Cor do campo</div>${this.sw('field', ARMS_FIELD_COLS, a.field, at)}
        <div class="aed-sec">Segunda cor</div>${this.sw('metal', ARMS_METALS.concat(ARMS_TINCTURES.slice(0, 8)), a.metal, at)}
        <div class="aed-sec">Cor do símbolo</div>${this.chargeCols(a, at, 'aedFree')}${opts && opts.extra ? opts.extra(a, at) : ''}</div>
      <div class="aed-sym"><div class="aed-sec">Símbolo <span>${Emblem.name(a.charge)}</span></div>${this.emblems(a, at, 36)}</div>`;
  },
  // põe o editor num elemento; onChange recebe o brasão a cada mudança
  mount(el, a, onChange, title, opts) {
    if (!el) return;
    const st = el._aed = { a, onChange, title, opts };
    const draw = () => { const sc = el.querySelector('.aed-embs'), top = sc ? sc.scrollTop : 0; el.innerHTML = this.full(st.a, st.title, st.opts); const s2 = el.querySelector('.aed-embs'); if (s2) s2.scrollTop = top; };
    draw();
    if (el._aedBound) return; el._aedBound = true;
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ae]'); if (!b || !el.contains(b)) return;
      const S = el._aed, k = b.dataset.k, v = b.dataset.v;
      if (S.opts && S.opts.onKey && S.opts.onKey(k, v, S.a)) { /* chave própria de quem abriu */ }
      else if (k === 'rnd') { const r = Arms.random(Math.floor(Math.random() * 1e6)); Object.assign(S.a, r); }
      else S.a[k] = v;
      const sc = el.querySelector('.aed-embs'), top = sc ? sc.scrollTop : 0;
      el.innerHTML = this.full(S.a, S.title, S.opts); const s2 = el.querySelector('.aed-embs'); if (s2) s2.scrollTop = top; if (S.onChange) S.onChange(S.a);
    });
    el.addEventListener('input', e => {
      if (e.target.id !== 'aedFree') return;
      const S = el._aed; S.a.chargeCol = e.target.value;
      const big = el.querySelector('.aed-big'), fl = el.querySelector('.aed-flag');
      if (big) big.innerHTML = Arms.svg(S.a, 132); if (fl) fl.innerHTML = Arms.flag(S.a, 120, 80);
      if (S.onChange) S.onChange(S.a);
    });
    el.addEventListener('change', e => { if (e.target.id === 'aedFree') { const S = el._aed; el.innerHTML = this.full(S.a, S.title, S.opts); } });
  },
};
