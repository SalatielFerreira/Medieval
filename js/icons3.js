'use strict';
// 🎨 Ícones próprios para os itens que repetiam o desenho de outro (pato e coelho com a carne de vaca, espada longa com a
// espada de ferro, os pergaminhos de magia todos iguais...). Mesmo estilo dos outros: quadro 32 × 32, contorno escuro,
// m = cor do material, d = sombra, l = brilho. Os pergaminhos de magia levam o selo com o emblema da magia (js/emblems.js).
const IC3 = {
  ln: (dd, c, w = 1.2) => `<path d="${dd}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  sh: (dd, f, s, w = 1.2) => `<path d="${dd}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`,
};
Object.assign(ART_SHAPES, {
  // ---- potes, frascos e bebidas
  sapcup: (m, d, l) => IC3.sh('M9 9 H23 L22 27 Q16 29.5 10 27 Z', '#f2efe6', '#6a6458') + `<ellipse cx="16" cy="9" rx="7" ry="2" fill="${m}" stroke="${d}" stroke-width="1"/>` +
    IC3.ln('M11 14 H13.5 M17 17 H20.5 M11.5 21 H14 M18 24 H20', '#2a2620', 1.4) + IC3.sh('M23 12 Q27 13 26.5 17 Q25 15 23 15 Z', '#d8d2c2', '#6a6458', 1) + `<path d="M26.5 18.5 Q27.5 20.5 26.5 21.5 Q25.5 20.5 26.5 18.5 Z" fill="${m}"/>`,
  jellyhex: (m, d, l) => { const hx = (x, y) => `<path d="M${x - 5} ${y} L${x - 2.5} ${y - 4.3} L${x + 2.5} ${y - 4.3} L${x + 5} ${y} L${x + 2.5} ${y + 4.3} L${x - 2.5} ${y + 4.3} Z" fill="${m}" stroke="${d}" stroke-width="1.2"/>`;
    return hx(9, 12) + hx(23, 12) + hx(16, 20) + hx(9, 26) + hx(23, 26) + `<ellipse cx="16" cy="20" rx="3.4" ry="2.6" fill="#fff8e6" stroke="#c8b890" stroke-width=".7"/><circle cx="15" cy="19.2" r=".8" fill="#fff"/>` + IC3.sh('M12.5 5 L14 2.5 L16 4.5 L18 2.5 L19.5 5 Z', '#f2c45a', '#8a6420', .8); },
  milkpail: (m, d, l) => IC3.ln('M7 12 Q16 1 25 12', '#5a5a64', 1.4) + IC3.sh('M6 12 H26 L24 28 H8 Z', '#a8763c', '#5a3618') + `<ellipse cx="16" cy="12" rx="10" ry="2.4" fill="${m}" stroke="#5a3618" stroke-width="1"/>` +
    IC3.ln('M6.8 18 H25.2 M7.4 24 H24.6', '#5a5a64', 1.6) + IC3.ln('M12 14 V26 M20 14 V26', '#8a5a2e', .8),
  hopale: (m, d, l) => IC3.sh('M8 8 H19 L18 28 H9 Z', m, d) + `<path d="M7.5 8 Q9 4 12 6 Q14 3.5 16 6 Q19 4 19.5 8 Z" fill="#fffaf0" stroke="#c8c0a8" stroke-width=".8"/>` + IC3.ln('M10 11 V25', l, 1.3) +
    `<path d="M24 14 Q28 18 24 25 Q20 18 24 14 Z" fill="#7ab040" stroke="#3a6a1a" stroke-width="1"/>` + IC3.ln('M22 17.5 L26 17.5 M21.6 20.5 L26.4 20.5 M22.4 23 L25.6 23', '#3a6a1a', .8) + IC3.ln('M24 14 Q24 11 26 10', '#3a6a1a', 1),
  spiceflask: (m, d, l) => IC3.sh('M13 3 H19 V8 Q26 11 26 19 Q26 28 16 28 Q6 28 6 19 Q6 11 13 8 Z', m, d) + `<rect x="12" y="1.5" width="8" height="3" rx="1" fill="#8a5a2e"/>` + IC3.ln('M10 15 Q10 12 13 11', l, 1.6) +
    `<path d="M24 23 L30 17" stroke="#8a4a1a" stroke-width="2.4" stroke-linecap="round"/><path d="M23 25 L29 19" stroke="#a8622a" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M16 16 L17 19 L20 19.5 L17.6 21.4 L18.4 24.5 L16 22.8 L13.6 24.5 L14.4 21.4 L12 19.5 L15 19 Z" fill="#6a3a1a" stroke="#3a1a08" stroke-width=".6"/>`,
  vial: (m, d, l) => IC3.sh('M13 6 H19 V11 L21 13 V27 Q21 29 19 29 H13 Q11 29 11 27 V13 L13 11 Z', '#dde8ec', '#5a6a70') + IC3.sh('M11.6 17 H20.4 V27 Q20.4 28.3 19 28.3 H13 Q11.6 28.3 11.6 27 Z', m, d, .6) +
    `<rect x="12.5" y="2.5" width="7" height="4" rx="1" fill="#8a5a2e"/><rect x="12" y="19" width="8" height="5" fill="#f0e2bc" stroke="#a8946a" stroke-width=".6"/>` + IC3.ln('M13.5 21.5 H18.5', '#8a7a5a', .7) + IC3.ln('M13.2 13.5 V16', '#ffffff', 1),
  agedbottle: (m, d, l) => IC3.sh('M4 13 H17 Q20 11 23 13 H26 V19 H23 Q20 21 17 19 H4 Q2 19 2 17 V15 Q2 13 4 13 Z', '#2e4a2e', '#152015') + IC3.sh('M26 13.5 H30 V18.5 H26 Z', '#8a1a1a', '#4a0a0a', 1) +
    IC3.ln('M5 14.6 H15', '#ffffff', .8) + `<rect x="7" y="14.4" width="7" height="3.2" fill="${m}" opacity=".9"/>` + IC3.ln('M3 24 Q8 21 13 24 M5 27 Q10 25 15 27 M17 24 Q22 22 28 25', '#c8c0a8', .6) + IC3.ln('M2 8 L8 12 M2 8 L5 13 M2 8 L9 9', '#d8d0c0', .5),
  mulledcup: (m, d, l) => IC3.sh('M6 13 H22 V24 Q22 28 18 28 H10 Q6 28 6 24 Z', '#b8582a', '#5a2a10') + IC3.ln('M22 16 Q27 16 27 20 Q27 24 22 24', '#5a2a10', 2) + `<ellipse cx="14" cy="13" rx="8" ry="2" fill="${m}" stroke="#5a2a10" stroke-width="1"/>` +
    `<circle cx="18" cy="12.2" r="3" fill="#f0a030" stroke="#a85a10" stroke-width=".8"/>` + IC3.ln('M18 9.6 V14.8 M15.4 12.2 H20.6', '#ffd070', .6) + `<path d="M9 12.5 L14 9.5" stroke="#8a4a1a" stroke-width="1.8" stroke-linecap="round"/>` +
    IC3.ln('M10 8 Q8 5.5 10 3 M15 7.5 Q13 5 15 2.5', '#e8e0d0', 1),
  // ---- comidas
  candyapple: (m, d, l) => IC3.ln('M16 2 V12', '#c8a060', 1.8) + IC3.sh('M16 11 Q10 8 7 13 Q5 20 9 25 Q12 28 16 26.5 Q20 28 23 25 Q27 20 25 13 Q22 8 16 11 Z', m, d) +
    `<path d="M7.2 17 Q8 21 10 21.5 Q11 24 12.5 22 Q14 24.5 16 22.5 Q18 24.5 19.5 22 Q21 24 22 21.5 Q24 21 24.8 17 Q20 15 16 16 Q12 15 7.2 17 Z" fill="#c87a20" opacity=".85"/>` + IC3.ln('M10 14 Q11 12 13 12', '#ffffff', 1.6),
  drumraw: (m, d, l) => IC3.sh('M14 18 Q6 22 5 15 Q4 7 12 6 Q20 6 19 13 Q18.5 16 14 18 Z', m, d) + IC3.ln('M8 10 Q10 8 13 8.5', l, 1.4) +
    `<path d="M15 16 L24 25" stroke="#f2ead8" stroke-width="3.4" stroke-linecap="round"/><circle cx="24.5" cy="24" r="2.1" fill="#f2ead8" stroke="#b8ac90" stroke-width=".8"/><circle cx="23" cy="26" r="2.1" fill="#f2ead8" stroke="#b8ac90" stroke-width=".8"/>`,
  haunch: (m, d, l) => IC3.sh('M7 20 Q4 12 10 8 Q16 5 20 10 L22 15 Q20 21 14 23 Q9 24 7 20 Z', m, d) + IC3.sh('M9 12 Q13 9 17 12 Q15 16 10 16 Z', '#f6d8d0', d, .6) +
    `<path d="M20 15 L27 9" stroke="#f2ead8" stroke-width="3" stroke-linecap="round"/><circle cx="27.5" cy="9.5" r="1.8" fill="#f2ead8" stroke="#b8ac90" stroke-width=".8"/>` + IC3.ln('M10 19 Q14 20 17 18', d, .8),
  rawsteak: (m, d, l) => IC3.sh('M5 15 Q5 7 14 6.5 Q25 6 27 13 Q28.5 21 22 25 Q14 28.5 8 24 Q5 21 5 15 Z', m, d) + `<path d="M5.6 14 Q5 7.5 14 7.2 Q24.5 6.8 26.6 13 Q24 9.5 14 9.6 Q7 10 5.6 14 Z" fill="#fff0e8"/>` +
    IC3.ln('M10 16 Q13 14 16 17 Q19 19 22 16 M11 21 Q15 19 19 22', '#f6d8d0', 1.1) + `<circle cx="20" cy="14" r="1.6" fill="#fff0e8"/>`,
  roastbird: (m, d, l) => `<ellipse cx="16" cy="25" rx="13" ry="3.6" fill="#e8e4dc" stroke="#9a9488" stroke-width="1"/>` + IC3.sh('M6 22 Q5 13 15 12 Q25 11.5 26 20 Q26 24 16 24.5 Q7 24.5 6 22 Z', m, d) +
    IC3.ln('M10 17 Q14 14.5 19 16', l, 1.4) + `<path d="M8 15 L4.5 9.5" stroke="#f2ead8" stroke-width="2.4" stroke-linecap="round"/><path d="M23 14 L27 9" stroke="#f2ead8" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="4.2" cy="9" r="1.5" fill="#f2ead8"/><circle cx="27.3" cy="8.5" r="1.5" fill="#f2ead8"/><path d="M5 24 Q3 22 4 20 M27 24 Q29 22 28 20" stroke="#4a8a3a" stroke-width="1.4" fill="none"/>`,
  grillsteak: (m, d, l) => `<ellipse cx="16" cy="24" rx="13" ry="4" fill="#e8e4dc" stroke="#9a9488" stroke-width="1"/>` + IC3.sh('M5 17 Q5 10 14 9.5 Q25 9 27 15 Q28 21 21 23.5 Q13 26 8 22.5 Q5 20.5 5 17 Z', m, d) +
    IC3.ln('M9 13 L13 21 M14 11.5 L18 22 M19 11 L23 20', '#3a1a08', 1.4) + `<path d="M23 8 Q26 5 28 7 Q26 8 25 10 Z" fill="#4a8a3a"/><path d="M24.5 9.5 L22 12" stroke="#2e6a2e" stroke-width=".8"/>`,
  cookies: (m, d, l) => { const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${m}" stroke="${d}" stroke-width="1.2"/><circle cx="${x - r * .35}" cy="${y - r * .2}" r="${r * .14}" fill="#5a3618"/><circle cx="${x + r * .3}" cy="${y + r * .25}" r="${r * .14}" fill="#5a3618"/><circle cx="${x + r * .1}" cy="${y - r * .45}" r="${r * .12}" fill="#5a3618"/>`;
    return c(11, 20, 7.5) + c(22, 22, 6.5) + c(17, 10, 6.5); },
  garlicbread: (m, d, l) => { const sl = (x, y, a) => `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="6" ry="4.2" fill="${d}"/><ellipse cx="${x}" cy="${y - .5}" rx="5.2" ry="3.4" fill="#f6e2a8"/><circle cx="${x - 2}" cy="${y - 1}" r=".7" fill="#4a8a3a"/><circle cx="${x + 1.5}" cy="${y}" r=".7" fill="#4a8a3a"/><circle cx="${x}" cy="${y - 2}" r=".6" fill="#4a8a3a"/></g>`;
    return sl(10, 13, -20) + sl(18, 19, -20) + sl(10.5, 25, -20) + `<path d="M24 4 Q29 5 28 10 Q27 13 24 12.5 Q21 13 20 10 Q19 5 24 4 Z" fill="#f6f2e6" stroke="#a89c80" stroke-width="1"/>` + IC3.ln('M24 4.5 V12 M22 6 Q21.5 10 22.5 12 M26 6 Q26.5 10 25.5 12', '#c8bca0', .7) + IC3.ln('M24 4 L24.5 2', '#8a9a5a', 1.2); },
  mandrake: (m, d, l) => `<path d="M16 9 Q12 4 9 3 Q13 7 14 9 M16 9 Q16 3 16 1.5 M16 9 Q20 4 23 3 Q19 7 18 9" stroke="#3a7a2a" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    IC3.sh('M12 10 Q16 8 20 10 Q22 15 20 19 L22 27 L19.5 27 L17 21 L15 21 L12.5 27 L10 27 L12 19 Q10 15 12 10 Z', '#b8946a', '#5a3a1a') + IC3.ln('M12 15 L7 18 M20 15 L25 17.5', '#8a6a42', 1.6) +
    `<circle cx="14.5" cy="13.5" r=".9" fill="#2a1a08"/><circle cx="17.5" cy="13.5" r=".9" fill="#2a1a08"/>` + IC3.ln('M14.5 16.5 Q16 15.6 17.5 16.5', '#2a1a08', .8),
  turnip: (m, d, l) => `<path d="M16 10 Q13 4 9 3 M16 10 Q16 4 17 1.5 M16 10 Q19 5 24 4" stroke="#3a8a2a" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
    IC3.sh('M16 10 Q25 11 25 19 Q25 26 16 26.5 Q7 26 7 19 Q7 11 16 10 Z', '#f4eef0', '#8a6a7a') + `<path d="M7.2 17.5 Q7.5 11 16 10.4 Q24.5 11 24.8 17.5 Q20 15 16 15.4 Q12 15 7.2 17.5 Z" fill="${m}"/>` + IC3.ln('M16 26.5 V30', '#8a6a7a', 1) + IC3.ln('M10 19 Q10.5 22 12.5 23.5', '#ffffff', 1.4),
  speckegg: (m, d, l) => IC3.sh('M16 4 Q24 4.5 25 17 Q25.5 28 16 28 Q6.5 28 7 17 Q8 4.5 16 4 Z', '#cfe6e0', '#6a8a84') + IC3.ln('M11 11 Q12.5 8 15 7.4', '#ffffff', 1.6) +
    [[13, 15], [19, 12], [18, 20], [12, 22], [21, 24], [15, 25], [20, 16.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#5a6a5a"/>`).join(''),
  claypot: (m, d, l) => IC3.sh('M7 14 H25 Q27 22 23 26 Q16 29 9 26 Q5 22 7 14 Z', '#9a5a32', '#4a2410') + `<ellipse cx="16" cy="14" rx="9.5" ry="2.8" fill="${m}" stroke="#4a2410" stroke-width="1.1"/>` +
    `<circle cx="13" cy="13.6" r="1.2" fill="#e88a2a"/><circle cx="18.5" cy="14.2" r="1.1" fill="#e88a2a"/><circle cx="16" cy="13" r="1" fill="#4a8a3a"/>` + IC3.ln('M5 17 H7 M25 17 H27', '#4a2410', 2.4) + IC3.ln('M11 10 Q9 7 11 4 M16 9 Q14 6 16 3 M21 10 Q19 7 21 4', '#e8e0d0', 1) + IC3.ln('M9 19 Q9.5 23 12 24.5', '#c87a4a', 1.2),
  omelettet: (m, d, l) => `<ellipse cx="16" cy="24" rx="13" ry="4" fill="#e8e4dc" stroke="#9a9488" stroke-width="1"/>` + IC3.sh('M4 21 Q5 10 16 9 Q27 10 28 21 Q16 24 4 21 Z', '#f2c84a', '#a8781a') +
    IC3.ln('M7 18 Q10 13 15 12', '#ffe890', 1.4) + [[12, 16], [17, 14.5], [21, 17.5], [15, 19.5]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="1.1" fill="#2a2018" stroke="#5a4a38" stroke-width=".4"/>`).join(''),
  bakedish: (m, d, l) => IC3.sh('M3 15 H29 L27 26 Q27 27.5 25.5 27.5 H6.5 Q5 27.5 5 26 Z', '#b8582a', '#5a2a10') + IC3.ln('M2 15 H30', '#5a2a10', 2) +
    [6.5, 11.5, 16.5, 21.5, 26].map(x => `<path d="M${x - 2.6} 15 Q${x - 2.6} 10.5 ${x} 9 Q${x + 2.6} 10.5 ${x + 2.6} 15 Z" fill="#f2d888" stroke="#a8781a" stroke-width=".8"/><path d="M${x} 9.4 Q${x + 1.2} 11 ${x - .4} 12.6" stroke="#c89a3a" stroke-width=".6" fill="none"/>`).join('') + IC3.ln('M7 21 H25', '#d87a4a', .8),
  pancakes: (m, d, l) => { let s = `<ellipse cx="16" cy="27" rx="13" ry="3" fill="#e8e4dc" stroke="#9a9488" stroke-width="1"/>`; for (let i = 0; i < 4; i++) { const y = 23 - i * 4; s += `<ellipse cx="16" cy="${y}" rx="11" ry="3.2" fill="${m}" stroke="${d}" stroke-width="1"/>`; }
    return s + `<path d="M5.4 11 Q6 15 7.4 13 Q8.5 17 9.6 13.6 M24 11.6 Q24.6 15.5 26 13 Q26.8 16.5 27 12" stroke="#a8561a" stroke-width="1.5" fill="none" stroke-linecap="round"/><rect x="13" y="8" width="6" height="3.2" rx=".8" fill="#fff2a8" stroke="#c8a838" stroke-width=".7"/>`; },
  skewer: (m, d, l) => `<path d="M3 29 L29 3" stroke="#c8a060" stroke-width="1.6" stroke-linecap="round"/>` + [[9, 23], [16, 16], [23, 9]].map(([x, y]) => `<path d="M${x - 4} ${y} Q${x - 4} ${y - 5} ${x} ${y - 5} Q${x + 5} ${y - 4} ${x + 4} ${y + 1} Q${x + 1} ${y + 1} ${x} ${y - 1} Q${x - 1} ${y + 2} ${x - 4} ${y} Z" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M${x - 2} ${y - 3} L${x + 1} ${y - 1}" stroke="#5a2a10" stroke-width=".9"/>`).join(''),
  fishplate: (m, d, l) => `<ellipse cx="16" cy="20" rx="14.5" ry="6.5" fill="#e8e4dc" stroke="#9a9488" stroke-width="1"/>` + IC3.sh('M4 18 Q11 11 20 14 L27 10 L26.5 18 L27 25 L20 21 Q11 24 4 18 Z', m, d) +
    IC3.ln('M9 14.5 L11 21 M13 13.5 L15 21.6 M17 13.6 L18.8 21', '#3a1a08', 1.2) + `<circle cx="7.5" cy="17" r="1" fill="#1a1a1a"/><path d="M22 23 Q25 21 28 23 Q25 26 22 23 Z" fill="#f2e04a" stroke="#a89818" stroke-width=".6"/>`,
  beanpile: (m, d, l) => IC3.sh('M4 18 H28 Q27 27 16 28 Q5 27 4 18 Z', '#8a5a32', '#4a2a10') + [[9, 16], [13, 14.5], [17.5, 15], [22, 16], [11, 18], [15.5, 18.5], [20, 18.2], [14, 12], [19, 12.5], [16.5, 10]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.6" transform="rotate(${i * 37 % 90 - 30} ${x} ${y})" fill="${m}" stroke="${d}" stroke-width=".8"/>`).join('') + IC3.ln('M8 22 Q12 25 16 25', '#b8865a', 1.1),
  jamjar: (m, d, l) => IC3.sh('M9 11 H23 L24 14 Q26 20 24 25 Q22 28.5 16 28.5 Q10 28.5 8 25 Q6 20 8 14 Z', m, d) + `<path d="M6.5 11 Q16 4 25.5 11 Q24 13.5 16 13 Q8 13.5 6.5 11 Z" fill="#f2f2f2" stroke="#9a9a9a" stroke-width=".8"/>` +
    [[10, 9.5], [14, 8], [18, 8], [22, 9.5], [12, 11], [16, 10.6], [20, 11]].map(([x, y]) => `<rect x="${x - .9}" y="${y - .9}" width="1.8" height="1.8" fill="#d83a3a"/>`).join('') + IC3.ln('M7.5 12.4 Q16 15 24.5 12.4', '#8a5a2e', 1.1) +
    `<rect x="10.5" y="17" width="11" height="7" rx="1" fill="#f6eedc" stroke="#a8946a" stroke-width=".6"/><path d="M16 18.5 Q18.5 18.5 18 21 Q17 23 16 23 Q15 23 14 21 Q13.5 18.5 16 18.5 Z" fill="#d83a3a"/>`,
  squid: (m, d, l) => IC3.sh('M16 2 Q23 8 22 17 L10 17 Q9 8 16 2 Z', m, d) + IC3.sh('M8.5 15.5 L4 12 L10 15 Z M23.5 15.5 L28 12 L22 15 Z', m, d, .8) +
    [10.5, 13, 15.5, 18, 21.5].map((x, i) => `<path d="M${x} 17 Q${x + (i % 2 ? 2 : -2)} 23 ${x + (i % 2 ? -1 : 1)} 29" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M${x} 17 Q${x + (i % 2 ? 2 : -2)} 23 ${x + (i % 2 ? -1 : 1)} 29" stroke="${m}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`).join('') +
    `<circle cx="13.5" cy="13" r="1.4" fill="#1a1a1a"/><circle cx="18.5" cy="13" r="1.4" fill="#1a1a1a"/>` + IC3.ln('M13 6 Q14 4.5 16 4', l, 1.2),
  lobster: (m, d, l) => IC3.sh('M13 9 Q16 6 19 9 L19.5 20 Q16 22 12.5 20 Z', m, d) + IC3.sh('M13 20 L12 25 L16 27 L20 25 L19 20 Z', m, d, 1) + IC3.sh('M11 27 L16 30 L21 27 L16 26 Z', d, d, .6) +
    `<path d="M13 11 L8 8 L7 4" stroke="${d}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M19 11 L24 8 L25 4" stroke="${d}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    IC3.sh('M7 4 Q3 0.5 4 4.5 Q2 5 3.5 7.5 Q6 8.5 8 6 Z', m, d, 1) + IC3.sh('M25 4 Q29 0.5 28 4.5 Q30 5 28.5 7.5 Q26 8.5 24 6 Z', m, d, 1) +
    IC3.ln('M13 14 L8.5 16 M13 17 L8.5 19.5 M19 14 L23.5 16 M19 17 L23.5 19.5', d, 1.1) + IC3.ln('M14.5 8.5 Q12 3 9.5 1.5 M17.5 8.5 Q20 3 22.5 1.5', d, .7) + IC3.ln('M16 10 V19', l, 1),
  oyster: (m, d, l) => IC3.sh('M3 18 Q4 8 16 7 Q28 8 29 18 Q22 15 16 15 Q10 15 3 18 Z', m, d) + IC3.ln('M8 11 Q12 13 16 12 M24 11 Q20 13 16 12 M5.5 14.5 Q11 13 16 14', d, .8) +
    IC3.sh('M3 18 Q9 15 16 15 Q23 15 29 18 Q27 27 16 28 Q5 27 3 18 Z', '#f6eee8', d) + IC3.ln('M7 21 Q11 25 16 25.5', '#e0d0d8', 1.4) + `<circle cx="17" cy="20" r="3.2" fill="#fbf7ff" stroke="#a8a0b8" stroke-width=".8"/><circle cx="16" cy="19" r="1" fill="#ffffff"/>`,
  // ---- materiais e coisas da casa
  saddle: (m, d, l) => IC3.sh('M4 13 Q7 7.5 12 11 Q16 13.5 20 11 Q25 7 28.5 11.5 L27.5 16 Q22 14 19 17 Q16 20 13 17 Q9.5 14 5 17 Z', m, d) + IC3.sh('M10 16 Q16 22 22 16 L23 23 Q16 27 9 23 Z', d, d, .8) +
    IC3.ln('M16 18 V24', '#3a2410', 1.2) + `<path d="M16 24 L13.5 28.5 H18.5 Z" fill="none" stroke="#9a9aa2" stroke-width="1.6" stroke-linejoin="round"/>` + IC3.ln('M8 11.5 Q11 10.5 13 12.5', l, 1.2),
  antlerhelm: (m, d, l) => IC3.sh('M8 25 V18 Q8 9 16 9 Q24 9 24 18 V25 Q16 28 8 25 Z', '#9aa2aa', '#3a4248') + IC3.ln('M8.5 20 H23.5', '#3a4248', 1.2) + IC3.ln('M16 9.5 V26.5', '#d8dee4', 1.2) +
    `<path d="M10 12 Q6 9 5 4 M7 8.5 L3 8 M6 6 L8 2.5 M22 12 Q26 9 27 4 M25 8.5 L29 8 M26 6 L24 2.5" stroke="${m}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
    `<path d="M10 12 Q6 9 5 4 M22 12 Q26 9 27 4" stroke="${d}" stroke-width=".6" fill="none"/>`,
  fangcord: (m, d, l) => IC3.ln('M4 4 Q16 16 28 4', '#6a4424', 1.4) + `<circle cx="16" cy="10" r="1.6" fill="#a87a3a" stroke="#5a3a18" stroke-width=".6"/>` +
    IC3.sh('M14 11.5 Q19 11 18.5 13.5 Q19 22 13 29 Q15 21 14 11.5 Z', m, d) + IC3.ln('M15.4 14 Q16 19 14.6 24', l, 1),
  skein: (m, d, l) => `<path d="M8 8 Q16 14 24 8 Q29 5 28 11 Q26 16 16 16 Q6 16 4 11 Q3 5 8 8 Z" fill="none" stroke="${d}" stroke-width="4.4"/><path d="M8 24 Q16 18 24 24 Q29 27 28 21 Q26 16 16 16 Q6 16 4 21 Q3 27 8 24 Z" fill="none" stroke="${d}" stroke-width="4.4"/>` +
    `<path d="M8 8 Q16 14 24 8 Q29 5 28 11 Q26 16 16 16 Q6 16 4 11 Q3 5 8 8 Z" fill="none" stroke="${m}" stroke-width="2.6"/><path d="M8 24 Q16 18 24 24 Q29 27 28 21 Q26 16 16 16 Q6 16 4 21 Q3 27 8 24 Z" fill="none" stroke="${m}" stroke-width="2.6"/>` +
    `<rect x="13.5" y="13" width="5" height="6" rx="1" fill="${l}" stroke="${d}" stroke-width=".8"/>` + IC3.ln('M7 9.5 Q12 12 15 12.5 M7 22.5 Q12 20 15 19.5', l, .8),
  spool: (m, d, l) => `<rect x="7" y="3" width="18" height="4" rx="1.5" fill="#a8763c" stroke="#5a3618" stroke-width="1.1"/><rect x="7" y="25" width="18" height="4" rx="1.5" fill="#a8763c" stroke="#5a3618" stroke-width="1.1"/>` +
    `<rect x="9" y="7" width="14" height="18" fill="${m}" stroke="${d}" stroke-width="1"/>` + [9.5, 12, 14.5, 17, 19.5, 22].map(y => IC3.ln(`M9 ${y} L23 ${y + 1.4}`, d, .6)).join('') + IC3.ln('M11 8 V24', l, 1.2) + IC3.ln('M23 18 Q28 20 27 27', m, 1.2),
  chain: (m, d, l) => { const lk = (x, y, a) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 6}" y="${y - 3.4}" width="12" height="6.8" rx="3.4" fill="none" stroke="${d}" stroke-width="3.6"/><rect x="${x - 6}" y="${y - 3.4}" width="12" height="6.8" rx="3.4" fill="none" stroke="${m}" stroke-width="2"/><path d="M${x - 4} ${y - 2.6} H${x + 3}" stroke="${l}" stroke-width=".8"/></g>`;
    return lk(8.5, 23.5, -45) + lk(16, 16, 45) + lk(23.5, 8.5, -45); },
  onesie: (m, d, l) => IC3.sh('M11 4 L13.5 4 Q16 7 18.5 4 L21 4 L27 9 L24 13 L22 11.5 V20 L24 26 Q24 28 22 28 H18.5 L16 24.5 L13.5 28 H10 Q8 28 8 26 L10 20 V11.5 L8 13 L5 9 Z', m, d) +
    `<circle cx="16" cy="12" r=".9" fill="${d}"/><circle cx="16" cy="15.5" r=".9" fill="${d}"/><path d="M16 21 Q14 19 14.5 18 Q15.3 17.2 16 18.3 Q16.7 17.2 17.5 18 Q18 19 16 21 Z" fill="#e86a8a"/>` + IC3.ln('M13.5 4 Q16 7 18.5 4', l, 1.2),
  foldcloth: (m, d, l) => [0, 1, 2].map(i => { const y = 22 - i * 6; return `<path d="M5 ${y} H25 Q28 ${y} 28 ${y + 2.5} Q28 ${y + 5} 25 ${y + 5} H5 Z" fill="${i === 1 ? l : m}" stroke="${d}" stroke-width="1"/><path d="M25 ${y + 1} Q27 ${y + 1} 27 ${y + 2.5}" stroke="${d}" stroke-width=".7" fill="none"/>`; }).join('') + IC3.ln('M8 24 H20 M8 18 H22 M8 12 H18', d, .5),
  rooftile: (m, d, l) => [[3, 20], [11, 20], [19, 20], [7, 13], [15, 13], [23, 13], [11, 6], [19, 6]].map(([x, y]) => `<path d="M${x} ${y + 7} V${y + 2} Q${x + 4} ${y - 2} ${x + 8} ${y + 2} V${y + 7} Q${x + 4} ${y + 4} ${x} ${y + 7} Z" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M${x + 1.5} ${y + 2.4} Q${x + 4} ${y} ${x + 6.5} ${y + 2.4}" stroke="${l}" stroke-width=".8" fill="none"/>`).join(''),
  chair: (m, d, l) => IC3.sh('M9 3 H12 V15 H9 Z M20 3 H23 V15 H20 Z', m, d, 1) + IC3.sh('M9 5 H23 V8 H9 Z M9 10 H23 V12.5 H9 Z', l, d, .9) + IC3.sh('M7 15 H25 V18.5 H7 Z', m, d) +
    IC3.sh('M8 18.5 H11 V29 H8 Z M21 18.5 H24 V29 H21 Z', m, d, 1) + IC3.ln('M11 24 H21', d, 1.6),
  papers: (m, d, l) => IC3.sh('M9 5 L25 7 L23 28 L7 26 Z', '#e8dcc0', '#9a8a68') + IC3.sh('M7 4 H23 V26 H7 Z', '#fbf7ee', '#9a8a68') + IC3.ln('M10 9 H20 M10 12.5 H20 M10 16 H18 M10 19.5 H20 M10 23 H16', '#b8ac90', .9) + IC3.sh('M19 4 H23 V8 Z', '#e8dcc0', '#9a8a68', .7),
  treasuremap: (m, d, l) => IC3.sh('M4 6 L12 4 L20 6 L28 4 V26 L20 28 L12 26 L4 28 Z', '#e8d6a8', '#8a7448') + IC3.ln('M12 4 V26 M20 6 V28', '#c8b080', .8) +
    `<path d="M6 22 Q10 16 14 18 Q18 20 20 14" stroke="#7a4a1a" stroke-width="1.2" fill="none" stroke-dasharray="1.6 1.4"/>` + IC3.ln('M21 9 L25 13 M25 9 L21 13', '#c0302a', 2) + IC3.ln('M5 9 Q7 8 9 9.5 Q8 12 6 11', '#5a8a9a', 1),
  regionchart: (m, d, l) => IC3.sh('M3 7 H29 V27 H3 Z', '#efe2bc', '#8a7448') + `<path d="M3 15 Q8 12 11 16 Q14 20 18 17 Q21 14 22 19 Q23 24 29 23 V27 H3 Z" fill="#9ac8d8" opacity=".8"/>` + IC3.ln('M3 15 Q8 12 11 16 Q14 20 18 17 Q21 14 22 19 Q23 24 29 23', '#4a7a8a', 1) +
    `<g transform="translate(21 10)"><path d="M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2 Z" fill="#c0302a" stroke="#5a1a10" stroke-width=".5"/><circle r="1" fill="#fff"/></g>` + `<rect x="5" y="9" width="8" height="3" fill="#d8c898"/>`,
  // ---- armas, armaduras e escudos
  bolts: (m, d, l) => { const b = (y) => `<path d="M4 ${y} H22" stroke="#8a5a2e" stroke-width="2.4" stroke-linecap="round"/><path d="M22 ${y - 2.6} L28 ${y} L22 ${y + 2.6} Z" fill="${m}" stroke="${d}" stroke-width="1"/><path d="M4 ${y - 3} L8.5 ${y} L4 ${y + 3} Z" fill="${l}" stroke="${d}" stroke-width=".8"/>`;
    return `<g transform="rotate(-20 16 16)">${b(10)}${b(17)}${b(24)}</g>`; },
  buckler: (m, d, l) => `<circle cx="16" cy="16" r="12.5" fill="${m}" stroke="${d}" stroke-width="1.4"/><circle cx="16" cy="16" r="10" fill="none" stroke="${d}" stroke-width=".8"/><circle cx="16" cy="16" r="4.4" fill="${l}" stroke="${d}" stroke-width="1.1"/><circle cx="15" cy="15" r="1.4" fill="#ffffff"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map(k => `<circle cx="${(16 + Math.cos(k * Math.PI / 4) * 11.3).toFixed(1)}" cy="${(16 + Math.sin(k * Math.PI / 4) * 11.3).toFixed(1)}" r=".9" fill="${l}"/>`).join(''),
  kiteshield: (m, d, l) => IC3.sh('M16 2 Q25 3 26 9 Q26 20 16 30 Q6 20 6 9 Q7 3 16 2 Z', m, d, 1.4) + `<path d="M16 3.5 V28 M7 10.5 H25" stroke="#c0302a" stroke-width="3.2"/>` + IC3.ln('M9 6 Q12 4 15 4', l, 1.2),
  darkblade: (m, d, l) => `<path d="M24 3 Q29 6 26 11 L13 21 L10.5 18.5 Z" fill="#3a3448" stroke="#14101c" stroke-width="1.2"/>` + IC3.ln('M23.5 5.5 L13 18.5', '#b878f0', 1.2) + `<path d="M20 9 L21 10 M17 12 L18 13 M14.5 14.8 L15.5 15.8" stroke="#e0b8ff" stroke-width="1.1"/>` +
    `<path d="M8 15 L16 23" stroke="#5a5a64" stroke-width="3" stroke-linecap="round"/><path d="M11 21 L6.5 25.5" stroke="#2a1a28" stroke-width="3" stroke-linecap="round"/>` + `<circle cx="5" cy="27" r="2.6" fill="#e8e4dc" stroke="#5a5a64" stroke-width=".7"/><circle cx="4.2" cy="26.6" r=".6" fill="#14101c"/><circle cx="5.8" cy="26.6" r=".6" fill="#14101c"/>`,
  greatsword: (m, d, l) => `<path d="M16 1 L19 4 V20 H13 V4 Z" fill="${m}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/>` + IC3.ln('M16 3 V19', l, 1.1) + `<path d="M7 20 H25 L24 22.5 H8 Z" fill="#b8862a" stroke="#6a4a10" stroke-width="1"/>` +
    `<path d="M16 22.5 V28.5" stroke="#5a3618" stroke-width="3.2"/><path d="M14.4 24 H17.6 M14.4 26.5 H17.6" stroke="#8a5a2e" stroke-width=".8"/><circle cx="16" cy="29.6" r="2" fill="#b8862a" stroke="#6a4a10" stroke-width=".8"/>`,
  longsword: (m, d, l) => `<path d="M5 3 L8 4 L21 17 L18.5 19.5 L5.5 6.5 Z" fill="${m}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/>` + IC3.ln('M6.5 5 L19 17.5', l, 1) +
    `<path d="M16 22.5 L23 15.5" stroke="#8a8a94" stroke-width="2.6" stroke-linecap="round"/><path d="M20.5 20.5 L27 27" stroke="#3a2410" stroke-width="3" stroke-linecap="round"/><path d="M22.5 22.5 L23.6 21.4 M24.5 24.5 L25.6 23.4" stroke="#6a4424" stroke-width=".8"/>` +
    `<circle cx="28" cy="28" r="2.1" fill="none" stroke="#8a8a94" stroke-width="1.4"/>`,
  greathelm: (m, d, l) => IC3.sh('M7 7 Q7 4 16 4 Q25 4 25 7 V26 Q16 29 7 26 Z', m, d, 1.4) + `<rect x="8.5" y="12" width="15" height="2" fill="#14100c"/><path d="M16 4.5 V27.5" stroke="${d}" stroke-width="1.8"/>` +
    IC3.ln('M8.5 13 H23.5', '#14100c', 2) + [[11, 19], [11, 22], [21, 19], [21, 22], [13, 20.5], [19, 20.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".75" fill="#14100c"/>`).join('') + IC3.ln('M9 8 Q12 6 15 6', l, 1.2),
  morningstar: (m, d, l) => `<path d="M7 27 L17 17" stroke="#6a4420" stroke-width="3.4" stroke-linecap="round"/><path d="M6 28 L9 25" stroke="#2a1a0a" stroke-width="3.6" stroke-linecap="round"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * Math.PI / 4; return `<path d="M${(21 + Math.cos(a - .28) * 5).toFixed(1)} ${(11 + Math.sin(a - .28) * 5).toFixed(1)} L${(21 + Math.cos(a) * 9.5).toFixed(1)} ${(11 + Math.sin(a) * 9.5).toFixed(1)} L${(21 + Math.cos(a + .28) * 5).toFixed(1)} ${(11 + Math.sin(a + .28) * 5).toFixed(1)} Z" fill="${l}" stroke="${d}" stroke-width=".7"/>`; }).join('') +
    `<circle cx="21" cy="11" r="5.6" fill="${m}" stroke="${d}" stroke-width="1.2"/><circle cx="19.4" cy="9.4" r="1.4" fill="${l}"/>`,
  dagger: (m, d, l) => `<path d="M26 3 L28 5 L16 19 L13 16 Z" fill="${m}" stroke="${d}" stroke-width="1.1" stroke-linejoin="round"/>` + IC3.ln('M26.6 4 L15 17.6', l, .9) +
    `<path d="M10.5 13.5 L18.5 21.5" stroke="#b8862a" stroke-width="2.6" stroke-linecap="round"/><path d="M13.5 18.5 L7.5 24.5" stroke="#4a2a14" stroke-width="2.8" stroke-linecap="round"/><circle cx="6.4" cy="25.6" r="2" fill="#b8862a" stroke="#6a4a10" stroke-width=".7"/>`,
  // ---- presas, garras, penas
  croctooth: (m, d, l) => IC3.sh('M10 6 Q16 3 22 6 Q22 14 18.5 22 Q16 29 13.5 22 Q10 14 10 6 Z', m, d) + IC3.sh('M10 6 Q16 3 22 6 Q20 9 16 9 Q12 9 10 6 Z', '#c8a878', d, .8) + IC3.ln('M13 11 Q14 18 15.5 23', l, 1.3),
  serpentfang: (m, d, l) => IC3.sh('M7 4 Q12 3 12 6 Q11 16 6 24 Q8 14 7 4 Z', m, d) + IC3.sh('M20 4 Q25 3 25 6 Q24 16 19 24 Q21 14 20 4 Z', m, d) + IC3.ln('M8.3 7 Q9 13 7.5 19 M21.3 7 Q22 13 20.5 19', l, .9) +
    `<path d="M19 26 Q20.5 28.5 19 30 Q17.5 28.5 19 26 Z" fill="#7ad83a" stroke="#3a7a1a" stroke-width=".6"/><path d="M6 26.5 Q7.3 28.6 6 30 Q4.7 28.6 6 26.5 Z" fill="#7ad83a" stroke="#3a7a1a" stroke-width=".6"/>`,
  griffinfeather: (m, d, l) => IC3.sh('M6 29 Q5 16 14 7 Q20 2 28 2 Q27 9 22 15 Q15 24 6 29 Z', m, d) + IC3.ln('M5 30 L22 9', '#5a3a18', 1.3) +
    IC3.ln('M9 22 L6.5 19 M12 18.5 L9.5 15 M15 15 L13 11 M18 11.5 L16.5 8 M11 22.5 L15 24 M14 19 L18.5 19.5 M17 15.5 L21.5 15', d, 1.1) + `<circle cx="22.5" cy="7.5" r="2.4" fill="#2a4a8a" stroke="#f2e8c8" stroke-width="1"/>`,
  // ---- poções, velas, livros, joias
  bigpotion: (m, d, l) => IC3.sh('M13 2 H19 V7 Q28 10 28 19 Q28 29 16 29 Q4 29 4 19 Q4 10 13 7 Z', '#e4eef2', '#5a6a70') + IC3.sh('M4.6 17 Q16 14 27.4 17 Q28 28.4 16 28.4 Q4 28.4 4.6 17 Z', m, d, .6) +
    `<rect x="12" y="0.8" width="8" height="3.4" rx="1" fill="#8a5a2e"/>` + `<path d="M16 26 C10.5 22 9.5 19.5 10.5 18 C11.5 16.5 14 16.8 16 19 C18 16.8 20.5 16.5 21.5 18 C22.5 19.5 21.5 22 16 26 Z" fill="#fff4f4" stroke="${d}" stroke-width=".8"/>` + IC3.ln('M8 12 Q9 10 11.5 9.4', '#ffffff', 1.4),
  swiftvial: (m, d, l) => IC3.sh('M14 3 H18 V9 L20 11 V27 Q20 29.5 16 29.5 Q12 29.5 12 27 V11 L14 9 Z', '#e4eef2', '#5a6a70') + IC3.sh('M12.6 15 H19.4 V27 Q19.4 28.8 16 28.8 Q12.6 28.8 12.6 27 Z', m, d, .6) +
    `<rect x="13.5" y="1" width="5" height="3.2" rx="1" fill="#8a5a2e"/>` + `<path d="M12 19 Q6 15 3 16 Q6 17.5 5 19 Q8 19 7 21 Q10 20.5 12 21.5 Z M20 19 Q26 15 29 16 Q26 17.5 27 19 Q24 19 25 21 Q22 20.5 20 21.5 Z" fill="#f6f2e6" stroke="#8a8478" stroke-width=".8"/>`,
  wisdomflask: (m, d, l) => IC3.sh('M13 3 H19 V9 L26 24 Q27 28 23 28 H9 Q5 28 6 24 L13 9 Z', '#e4eef2', '#5a6a70') + IC3.sh('M9.2 17 H22.8 L25.6 24 Q26.3 27.2 23 27.2 H9 Q5.7 27.2 6.4 24 Z', m, d, .6) +
    `<rect x="12" y="1.4" width="8" height="3.2" rx="1" fill="#8a5a2e"/>` + `<path d="M10.5 22 Q16 17 21.5 22 Q16 27 10.5 22 Z" fill="#fffaf0" stroke="${d}" stroke-width=".8"/><circle cx="16" cy="22" r="2" fill="${d}"/><circle cx="16.6" cy="21.4" r=".6" fill="#fff"/>` + IC3.ln('M16 12 V14.5 M12.6 13.6 L13.6 15.4 M19.4 13.6 L18.4 15.4', '#f2c45a', 1),
  censer: (m, d, l) => IC3.ln('M16 1 V8 M10 12 L16 8 L22 12', '#8a8a94', 1) + IC3.sh('M8 13 H24 Q24 22 16 23 Q8 22 8 13 Z', m, d) + IC3.sh('M7 13 Q16 8.5 25 13 Z', l, d, 1) +
    IC3.sh('M13 23 H19 L20 26 H12 Z', d, d, .6) + `<circle cx="12.5" cy="17" r="1" fill="#2a1a08"/><circle cx="16" cy="18" r="1" fill="#2a1a08"/><circle cx="19.5" cy="17" r="1" fill="#2a1a08"/>` +
    IC3.ln('M5 10 Q3 6 6 4 Q8 2 6 0.5 M27 11 Q29 7 26.5 5 Q24.5 3 26.5 1', '#c8c0e0', 1.1),
  tome: (m, d, l) => IC3.sh('M7 4 H24 Q26 4 26 6 V27 Q26 29 24 29 H7 Z', m, d, 1.3) + IC3.sh('M7 4 H9.5 V29 H7 Q5 29 5 27 V6 Q5 4 7 4 Z', d, d, .8) + `<path d="M26 7 H27.5 V26 H26" fill="#f6eedc" stroke="#9a8a68" stroke-width=".8"/>` +
    `<rect x="12" y="8" width="11" height="15" rx="1" fill="none" stroke="#f2c45a" stroke-width="1"/><path d="M17.5 11 L21 15.5 L17.5 20 L14 15.5 Z" fill="#6ad0e8" stroke="#2a6a8a" stroke-width=".7"/>` +
    `<path d="M24 14 H28.5 V18 H24" fill="#d8b45a" stroke="#8a6420" stroke-width=".8"/>`,
  amberdrop: (m, d, l) => IC3.ln('M5 3 Q16 14 27 3', '#c8a050', 1.2) + `<circle cx="16" cy="9" r="1.6" fill="none" stroke="#c8a050" stroke-width="1.1"/>` +
    IC3.sh('M16 10.5 Q23 19 22 23 Q21 28.5 16 28.5 Q11 28.5 10 23 Q9 19 16 10.5 Z', m, d) + IC3.ln('M13 21 Q13 18 15 16', l, 1.4) + IC3.ln('M17 22 L19 21 M17 23.5 L19.4 23.6 M17.4 22.6 L18 25', '#4a2a0a', .7),
  charm: (m, d, l) => `<path d="M8 6 V16 Q8 25 16 25 Q24 25 24 16 V6" stroke="#5a5a64" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M8 6 V16 Q8 25 16 25 Q24 25 24 16 V6" stroke="#c8ccd4" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    [[8, 9], [8, 15], [10.5, 21], [21.5, 21], [24, 15], [24, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#5a5a64"/>`).join('') +
    `<g transform="translate(16 13) scale(.32) translate(-16 -16)">${typeof Emblem !== 'undefined' ? Emblem.inner('clover', m) : ''}</g>`,
  gemring: (m, d, l) => `<circle cx="16" cy="20" r="8.5" fill="none" stroke="${d}" stroke-width="4.4"/><circle cx="16" cy="20" r="8.5" fill="none" stroke="${m}" stroke-width="2.8"/>` + IC3.ln('M10 15 Q12.5 12.5 16 12', l, 1) +
    IC3.sh('M11 9 L13.5 5 H18.5 L21 9 L16 15 Z', '#d83a5a', '#6a0a20', 1) + `<path d="M11 9 H21 M13.5 5 L15 9 L16 15 L17 9 L18.5 5" stroke="#ffd0d8" stroke-width=".6" fill="none"/>`,
  brooch: (m, d, l) => `<path d="M16 4.5 A11.5 11.5 0 1 1 9 7" fill="none" stroke="${d}" stroke-width="4.8" stroke-linecap="round"/><path d="M16 4.5 A11.5 11.5 0 1 1 9 7" fill="none" stroke="${m}" stroke-width="3.2" stroke-linecap="round"/>` +
    `<circle cx="16" cy="4.5" r="2.6" fill="${l}" stroke="${d}" stroke-width="1"/><circle cx="9" cy="7" r="2.6" fill="${l}" stroke="${d}" stroke-width="1"/>` + `<path d="M5 27 L27 5" stroke="${d}" stroke-width="2.2" stroke-linecap="round"/><path d="M5 27 L27 5" stroke="${l}" stroke-width="1" stroke-linecap="round"/>` +
    `<circle cx="16" cy="27.5" r="1.8" fill="#4a7ad0" stroke="${d}" stroke-width=".6"/>`,
  // ---- minerais e ferramentas
  crystals: (m, d, l) => [[10, 28, 4, 14, -14], [16, 29, 4.6, 20, 0], [22, 28, 4, 13, 16], [6, 29, 3, 8, -30], [26, 29, 3, 8, 30]].map(([x, y, w, h, a]) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x - w / 2} ${y} V${y - h + w / 2} L${x} ${y - h} L${x + w / 2} ${y - h + w / 2} V${y} Z" fill="#f4f6f8" stroke="#8a929a" stroke-width="1"/><path d="M${x} ${y - h} V${y}" stroke="#c8d0d8" stroke-width=".8"/></g>`).join('') + IC3.ln('M14.6 14 V24', '#ffffff', 1),
  limebucket: (m, d, l) => IC3.sh('M6 14 H26 L24 28 H8 Z', '#8a8a94', '#3a3a44') + IC3.ln('M7 19 H25 M7.6 24 H24.4', '#5a5a64', 1.2) + IC3.ln('M6 14 Q16 4 26 14', '#5a5a64', 1.2) +
    [[10, 13], [14.5, 11.5], [19, 12.5], [23, 13.5], [12.5, 14.5], [17, 14.6], [21, 15]].map(([x, y], i) => `<path d="M${x - 2.4} ${y + 1} L${x - 1.6} ${y - 1.6} L${x + 1} ${y - 2} L${x + 2.4} ${y} L${x + 1} ${y + 1.8} Z" fill="${i % 2 ? '#f6f6f2' : '#e6e4dc'}" stroke="#9a988c" stroke-width=".7"/>`).join(''),
  bellows: (m, d, l) => IC3.sh('M8 6 Q2 16 8 26 L22 18 V14 Z', m, d) + IC3.ln('M7 10 L20 15 M5.4 16 L20 16 M7 22 L20 17', d, .8) + IC3.sh('M22 14 H25 L30 15.4 V16.6 L25 18 H22 Z', '#8a8a94', '#3a3a44', 1) +
    `<path d="M8 6 L4 3.5 M8 26 L4 28.5" stroke="#6a4424" stroke-width="2.4" stroke-linecap="round"/>` + IC3.ln('M8.5 9 Q6 12 6.4 16', l, 1.2),
});
// cada item com o seu desenho [forma, material]
Object.assign(ART_ITEMS, {
  birch_sap: ['sapcup', 'resin'], royal_jelly: ['jellyhex', 'honey'], goat_milk: ['milkpail', 'milk'], hop_ale: ['hopale', 'beer'], spiced_mead: ['spiceflask', 'mead'],
  tonic: ['vial', 'potiong'], aged_wine: ['agedbottle', 'wine'], mulled_wine: ['mulledcup', 'wine'],
  candied_apple: ['candyapple', 'red'], duck_meat: ['drumraw', 'rawmeat'], rabbit_meat: ['haunch', 'rawmeat'], venison: ['rawsteak', 'rawmeat'],
  roast_duck: ['roastbird', 'cooked'], venison_steak: ['grillsteak', 'cooked'], biscuit: ['cookies', 'bread'], garlic_bread: ['garlicbread', 'bread'],
  mandrake: ['mandrake', 'bark'], turnip: ['turnip', 'potionp'], duck_egg: ['speckegg', 'egg'], rabbit_stew: ['claypot', 'cooked'], truffle_omelette: ['omelettet', 'egg'],
  shepherd_pie: ['bakedish', 'cooked'], pancakes: ['pancakes', 'bread'], grilled_shrimp: ['skewer', 'orange'], grilled_trout: ['fishplate', 'trout'],
  beans: ['beanpile', 'bean'], jam: ['jamjar', 'red'], squid: ['squid', 'octo'], lobster: ['lobster', 'red'], oyster: ['oyster', 'shell'],
  saddle: ['saddle', 'leather'], antler_helm: ['antlerhelm', 'bone'], wolf_fang: ['fangcord', 'bone'], silk_thread: ['skein', 'silkc'], gold_thread: ['spool', 'gold'], chain_links: ['chain', 'iron'],
  layette: ['onesie', 'woolc'], linen_cloth: ['foldcloth', 'linenc'], roof_tile: ['rooftile', 'brickc'], wooden_chair: ['chair', 'oak'],
  paper: ['papers', 'paper'], treasure_map: ['treasuremap', 'paper'], region_chart: ['regionchart', 'paper'],
  bolt: ['bolts', 'iron'], buckler: ['buckler', 'iron'], kite_shield: ['kiteshield', 'steel'], deathless_blade: ['darkblade', 'ancient'], greatsword: ['greatsword', 'iron'], longsword: ['longsword', 'steel'],
  great_helm: ['greathelm', 'steel'], morning_star: ['morningstar', 'iron'], dagger: ['dagger', 'steel'],
  croc_tooth: ['croctooth', 'bone'], serpent_fang: ['serpentfang', 'bone'], griffin_feather: ['griffinfeather', 'gold'],
  greater_healing: ['bigpotion', 'potionr'], swift_potion: ['swiftvial', 'potiony'], wisdom_potion: ['wisdomflask', 'potionb'], incense: ['censer', 'bronze'], tome: ['tome', 'mage'],
  amber_amulet: ['amberdrop', 'amber'], lucky_charm: ['charm', 'emerald'], gem_ring: ['gemring', 'gold'], silver_brooch: ['brooch', 'silver'],
  saltpeter: ['crystals', 'white'], quicklime: ['limebucket', 'white'], bellows: ['bellows', 'leather'],
});
// os pergaminhos de magia: o pergaminho com o selo de cera e o emblema da magia
{
  const SEALS = { scroll_fireball: ['flame', '#c8322f'], scroll_heal: ['heart', '#3fae4a'], scroll_recall: ['hourglass', '#2f6fd6'], scroll_haste: ['wings', '#e0a526'], scroll_shield: ['shield', '#5a6a8a'], scroll_storm: ['bolt', '#8e44c4'] };
  for (const [k, [emb, wax]] of Object.entries(SEALS)) {
    ART_SHAPES['seal_' + k] = () => `<path d="M8 4 H24 V25 H8 Z" fill="#f0e2bc" stroke="#a8946a" stroke-width="1.2"/><rect x="6" y="2.5" width="20" height="4" rx="2" fill="#d8c898" stroke="#a8946a"/>` +
      `<path d="M11 9.5 H21 M11 12.5 H21" stroke="#8a7a5a" stroke-width=".9"/><path d="M13 23 L11 30 L14 28.5 L16 30.5 L16 24 Z M19 23 L21 30 L18 28.5 L16 30.5 L16 24 Z" fill="${wax}" stroke="#2a1a10" stroke-width=".6"/>` +
      `<circle cx="16" cy="20" r="6" fill="${wax}" stroke="#2a1a10" stroke-width="1"/><g transform="translate(11.4 15.4) scale(.29)">${Emblem.inner(emb, '#f6e6c0')}</g>`;
    ART_ITEMS[k] = ['seal_' + k, 'paper'];
  }
}
// desenhos já guardados antes destes (se houver) são refeitos
for (const k in ART_ITEMS) if (/^(seal_|)/.test(k)) delete ART_CACHE[k];
