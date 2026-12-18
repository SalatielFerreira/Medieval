'use strict';
// Ícones desenhados dos botões das subjanelas: o menu lateral de cada janela (Construção, Portfólio, Ajustes, Diário,
// Igreja e Arena), o título da página aberta, os quadros e botões dos Ajustes e os botões da Mochila. Traço fino,
// gravado em ouro velho sobre um medalhão de ferro (css "Ícones desenhados dos menus"), como a barra do HUD.
// Cada botão tem o seu desenho — nenhum se repete. Quem não está na lista continua com o emoji.
{
  // pintados como os ícones das construções: cada forma fechada (círculo, retângulo, caminho terminado em z) é cheia na
  // cor do desenho com o contorno escuro da mesma cor; cada traço aberto vira uma linha clara da cor com a borda escura
  // (duas passadas: a borda larga e a linha fina por cima). A ordem dos traços é mantida, então o que vem depois fica por
  // cima, com o seu contorno. A cor de cada desenho vem de GLYPH_COLOR (css "Ícones pintados")
  // a área de um caminho aberto (cada trecho fechado por uma reta, os pontos de controle das curvas e a barriga dos arcos
  // entram no polígono): traço que forma figura (telhado, parede, escudo) é pintado como forma; linha reta fica linha
  const pathArea = d => {
    const t = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g) || []; let i = 0, cmd = 'M', x = 0, y = 0, sx = 0, sy = 0, pts = [], tot = 0;
    const num = () => parseFloat(t[i++]), shut = () => { if (pts.length > 2) { let a = 0; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } tot += Math.abs(a) / 2; } pts = []; };
    while (i < t.length) {
      if (/[a-zA-Z]/.test(t[i])) cmd = t[i++];
      const C = cmd.toUpperCase(), ox = cmd === C ? 0 : x, oy = cmd === C ? 0 : y;
      if (C === 'Z') { shut(); x = sx; y = sy; continue; }
      if (i >= t.length || /[a-zA-Z]/.test(t[i])) continue;
      if (C === 'M') { shut(); x = ox + num(); y = oy + num(); sx = x; sy = y; pts.push([x, y]); cmd = cmd === C ? 'L' : 'l'; continue; }
      if (C === 'L' || C === 'T') { x = ox + num(); y = oy + num(); }
      else if (C === 'H') x = ox + num(); else if (C === 'V') y = oy + num();
      else if (C === 'C') { pts.push([ox + num(), oy + num()], [ox + num(), oy + num()]); x = ox + num(); y = oy + num(); }
      else if (C === 'S' || C === 'Q') { pts.push([ox + num(), oy + num()]); x = ox + num(); y = oy + num(); }
      else if (C === 'A') { const r = Math.abs(num()); num(); num(); const big = num(), sw = num(), x1 = ox + num(), y1 = oy + num(), dx = x1 - x, dy = y1 - y, c = Math.hypot(dx, dy);
        if (c > 0) { const h = Math.sqrt(Math.max(0, r * r - c * c / 4)), sg = big ? r + h : r - h, k = (sw ? 1 : -1) * sg / c; pts.push([x + dx / 2 + dy * k, y + dy / 2 - dx * k]); }
        x = x1; y = y1; }
      else { i++; continue; }
      pts.push([x, y]);
    }
    shut(); return tot;
  };
  const EL = /<(path|circle|rect|ellipse|line|polyline|polygon)\b([^>]*?)\/>/g;
  const g = s => s.replace(EL, (m, tag, at) => {
    if (/\bfill="currentColor"/.test(at)) return `<${tag} class="gdot"${at}/>`;
    const closed = !/\bfill=/.test(at) && (!/^(path|line|polyline)$/.test(tag) || /[zZ]\s*"/.test(at) || (tag === 'path' && pathArea((at.match(/\bd="([^"]*)"/) || [])[1] || '') >= 8));
    return closed ? `<${tag} class="gf"${at}/>` : `<${tag} class="gk"${at}/><${tag} class="gl"${at}/>`;
  }), dot = (x, y, r = 0.9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
  // estrela de cinco pontas e coração (caminhos), para os desenhos que os usam
  const star = (cx, cy, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return (cx + q * Math.cos(a)).toFixed(2) + ' ' + (cy + q * Math.sin(a)).toFixed(2); }).join('L') + 'z';
  const gear = (cx, cy, r1, r2, n) => 'M' + Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, d1 = Math.PI / n * 0.62, d2 = Math.PI / n * 0.4; return [[r2, a - d1], [r1, a - d2], [r1, a + d2], [r2, a + d1]].map(([r, t]) => (cx + r * Math.cos(t)).toFixed(2) + ' ' + (cy + r * Math.sin(t)).toFixed(2)).join('L'); }).join('L') + 'z';
  const heart = (cx, cy, s) => `M${cx} ${cy + s * 0.85}C${cx - s * 1.5} ${cy - s * 0.1} ${cx - s * 0.85} ${cy - s * 1.25} ${cx} ${cy - s * 0.45}C${cx + s * 0.85} ${cy - s * 1.25} ${cx + s * 1.5} ${cy - s * 0.1} ${cx} ${cy + s * 0.85}z`;
  Object.assign(ICON_PATHS, {
    // ---- Construção
    g_cottage: g('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10.5h13V10"/><path d="M15.5 6.5V4h2.5v4.6"/><path d="M10 20.5v-4.5a2 2 0 0 1 4 0v4.5"/><path d="M7.5 12.5h2.3M14.2 12.5h2.3"/>'),
    g_anvil: g('<path d="M3 7.5h12.5A4.5 4.5 0 0 0 20 12h-4l-1.5 2.5h2V18h-9v-3.5h2L8 12H5.5A2.5 2.5 0 0 1 3 9.5z"/><path d="M5.5 21h13"/><path d="M18.5 4.5 20.5 3M17 3.5l.4-2M20 6.5l2-.3"/>'),
    g_barn: g('<path d="M2.5 10.5 6.2 5h11.6l3.7 5.5"/><path d="M4 9v11.5h16V9"/><path d="M9 20.5V14h6v6.5"/><path d="M9 14l6 6.5M15 14l-6 6.5"/><path d="M10.5 8.5h3"/>'),
    g_stall: g('<path d="M4 4h16l1.5 5h-19z"/><path d="M2.5 9a2.4 2.4 0 0 0 4.8 0 2.4 2.4 0 0 0 4.7 0 2.4 2.4 0 0 0 4.7 0 2.4 2.4 0 0 0 4.8 0"/><path d="M8 4 7.3 9M16 4l.7 5M12 4v5"/><path d="M4.5 11.5v9h15v-9"/><path d="M9 20.5v-4h6v4"/>'),
    g_chest: g('<path d="M3.5 11h17v8a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z"/><path d="M3.5 11V9.5A5.5 5.5 0 0 1 9 4h6a5.5 5.5 0 0 1 5.5 5.5V11"/><path d="M8 4.3V11M16 4.3V11"/><rect x="10.3" y="9.5" width="3.4" height="4.5" rx=".8"/><path d="M3.5 15.5H10M14 15.5h6.5"/>'),
    g_road: g('<path d="M8.5 21 11 3M15.5 21 13 3"/><path d="M12 5.5v1.5M12 10v2M12 15v3"/><path d="M2.5 21v-4.5a1.75 1.75 0 0 1 3.5 0V21"/><path d="M18.5 21v-5.5M16.5 17.5l2-2 2 2"/>'),
    g_crane: g('<path d="M6 21V3.5"/><path d="M6 4h14.5"/><path d="M6 8.5 10.5 4M6 13l4.5-4.5M6 17.5l4.5-4.5"/><path d="M16.5 4v5.5"/><path d="M15 9.5h3l-.7 2.5h-1.6z"/><path d="M2.5 21h8"/><path d="M6 4 2.5 7.5H6"/>'),
    // ---- Portfólio
    g_scroll: g('<path d="M8.5 3.5h9a2.5 2.5 0 0 1 2.5 2.5v1.5h-3.5"/><path d="M17 6v12a2.5 2.5 0 0 1-2.5 2.5"/><path d="M14.5 20.5H6A2.5 2.5 0 0 1 3.5 18v-1.5H12V18a2.5 2.5 0 0 0 2.5 2.5"/><path d="M6 16.5V6a2.5 2.5 0 0 1 2.5-2.5A2.5 2.5 0 0 1 11 6"/><path d="M9.5 9.5h4.5M9.5 13h4.5"/>'),
    g_purse: g('<path d="M9 3.5h6l-1.6 3h-2.8z"/><path d="M10.6 6.5C6 8.5 4 12.5 4 15.5a5 5 0 0 0 5 5h6a5 5 0 0 0 5-5c0-3-2-7-6.6-9"/><path d="M8.5 9.5h7"/><circle cx="12" cy="14.8" r="2.6"/>'),
    g_portico: g('<path d="M3 9 12 4l9 5z"/><path d="M5.2 9v9M9.7 9v9M14.3 9v9M18.8 9v9"/><path d="M3.5 18h17M2.5 21h19"/>'),
    g_lineage: g('<circle cx="12" cy="18.5" r="2.2"/><circle cx="5" cy="5.5" r="2.2"/><circle cx="12" cy="5.5" r="2.2"/><circle cx="19" cy="5.5" r="2.2"/><path d="M5 7.7V10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7.7M12 7.7v8.6"/>'),
    g_kin: g('<circle cx="8" cy="7" r="2.6"/><circle cx="16" cy="7" r="2.6"/><circle cx="12" cy="13.6" r="2"/><path d="M3.5 20v-1.5A4.5 4.5 0 0 1 8 14M20.5 20v-1.5A4.5 4.5 0 0 0 16 14"/><path d="M9 20.5v-.5a3 3 0 0 1 6 0v.5"/>'),
    g_ledger: g('<path d="M4 3.5v17h16.5"/><path d="M8 17v-3.5M12 17V10M16 17v-5.5"/><path d="M7.5 9.5 11 6l3 2.5 4.5-4.5"/><path d="M16 4h2.5v2.5"/>'),
    g_eye: g('<path d="M12 3 21.5 20h-19z"/><path d="M7.4 14.6Q12 9.6 16.6 14.6 12 19.6 7.4 14.6z"/>' + dot(12, 14.6, 1.4)),
    g_mask: g('<path d="M2.5 9.5c3.5-2 6.5-2 9.5-.5 3-1.5 6-1.5 9.5.5-.3 4-2.6 7-5.3 7-1.8 0-3.2-1.2-4.2-3-1 1.8-2.4 3-4.2 3-2.7 0-5-3-5.3-7z"/><path d="M5.8 11.6c1 .8 2.1 1 3.4.6M18.2 11.6c-1 .8-2.1 1-3.4.6"/>'),
    g_laurel: g('<path d="M9 20.5C4.5 18.5 3 13.5 4.6 8"/><path d="M15 20.5c4.5-2 6-7 4.4-12.5"/><path d="M4.4 11.6C3 11 2 10 2 8.6c1.4.1 2.4.9 2.8 2"/><path d="M5.7 15.4c-1.5 0-2.7-.8-3.3-2.2 1.4-.3 2.6.2 3.3 1.3"/><path d="M5.3 8.3C4.7 7 4.9 5.7 5.9 4.7c.6 1.3.5 2.6-.4 3.7"/><path d="M19.6 11.6c1.4-.6 2.4-1.6 2.4-3-1.4.1-2.4.9-2.8 2"/><path d="M18.3 15.4c1.5 0 2.7-.8 3.3-2.2-1.4-.3-2.6.2-3.3 1.3"/><path d="M18.7 8.3c.6-1.3.4-2.6-.6-3.6-.6 1.3-.5 2.6.4 3.7"/><path d="M9 20.5 12 19l3 1.5"/><path d="M12 7l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 9.1l2-.3z"/>'),
    g_throne: g('<path d="M7 21v-3M17 21v-3"/><path d="M5.5 18h13v-4.5h-13z"/><path d="M7 13.5V6l2.5-2.5L12 5.5l2.5-2L17 6v7.5"/><path d="M10 9.5h4"/><path d="M5.5 13.5V11M18.5 13.5V11"/>'),
    g_scales: g('<path d="M12 4.5v16M8 20.5h8M4.5 7h15"/><path d="M10.5 4.5 12 3l1.5 1.5"/><path d="M4.5 7 2 13.5a2.5 2 0 0 0 5 0z"/><path d="M19.5 7 17 13.5a2.5 2 0 0 0 5 0z"/>'),
    g_bell: g('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/><path d="M12 3v2"/>'),
    // ---- Ajustes (menu)
    g_knight: g('<path d="M6.5 20.5h11"/><path d="M8 20.5c0-2.6.8-4.4 2.5-6.2L7.6 13.5 6.5 11 10 6.2 9.5 3.5c3 .3 4.3 1.3 5.3 2.6 1.9 2.4 2.7 5.5 2.7 9v5.4"/>' + dot(11.6, 8.7, 0.8)),
    g_window: g('<path d="M5.5 21V10a6.5 6.5 0 0 1 13 0v11z"/><path d="M12 3.5V21M5.5 13.5h13"/><path d="M8.5 13.5 12 10l3.5 3.5"/><path d="M3.5 21h17"/>'),
    g_horn: g('<path d="M3.5 12.5c6.5.8 11.8-2.2 15.5-8"/><path d="M5 19c7 .2 12.6-4.2 15.5-12.5"/><path d="M3.5 12.5 5 19"/><path d="M19 4.5l1.5 2"/><path d="M19.5 4.8 21.5 3"/><path d="M9.5 14.5l1.3 3.6M13 12.8l1.6 3.4"/>'),
    g_key: g('<circle cx="7.5" cy="15.5" r="4.5"/><circle cx="7.5" cy="15.5" r="1.4"/><path d="M10.7 12.3 20.5 2.5"/><path d="M17 6l2.5 2.5M14.5 8.5l2 2"/>'),
    // ---- Diário
    g_goblet: g('<path d="M6.5 3.5h11V7a5.5 5.5 0 0 1-11 0z"/><path d="M12 12.5v5"/><path d="M8 20.5h8M9.5 17.5h5"/><path d="M6.5 5H4.2a2.5 2.5 0 0 0 2.6 3.6M17.5 5h2.3a2.5 2.5 0 0 1-2.6 3.6"/>'),
    g_podium: g('<path d="M2.5 20.5h19"/><path d="M4 20.5v-6h5v6M9 20.5v-10h6v10M15 20.5V13h5v7.5"/><path d="M12 3.2l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z"/>'),
    g_helm: g('<path d="M5.5 20.5V7.5Q5.5 4 9 4h6q3.5 0 3.5 3.5v13z"/><path d="M5.5 10.5h5.2M13.3 10.5h5.2"/><path d="M12 10.5v10"/><path d="M12 4V2.5h3"/>' + dot(9, 15.5, 0.7) + dot(15, 15.5, 0.7) + dot(9, 17.8, 0.7) + dot(15, 17.8, 0.7)),
    // ---- Arena
    g_swords: g('<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>'),
    g_dice: g('<rect x="2.5" y="8.5" width="11" height="11" rx="2"/><path d="M13.5 11 18 9.4a2 2 0 0 1 2.5 1.2l2 5.6a2 2 0 0 1-1.2 2.6L17 20.5"/>' + dot(5.5, 11.5) + dot(8, 14) + dot(10.5, 16.5) + dot(18.4, 14.6)),
    g_lance: g('<path d="M3 21 16 8"/><path d="M16 8l5-5-1.2 4.4z"/><path d="M4.6 16.4 7.6 19.4"/><path d="M14.2 9.8 12.4 4l5.4 1.7"/>'),
    // ---- Igreja
    g_pray: g('<path d="M12 21V8.5L10 4c-.9-1.4-2.5-.6-2.5.8V12l-3 4v5"/><path d="M12 21V8.5L14 4c.9-1.4 2.5-.6 2.5.8V12l3 4v5"/><path d="M4.5 21h15"/>'),
    g_rings: g('<circle cx="9" cy="14.5" r="5" fill="none"/><circle cx="15" cy="14.5" r="5" fill="none"/><path d="M12 3.5l1.8 2-1.8 2-1.8-2z"/>'),
    g_alms: g('<path d="M2.5 14.5H6l3.5 2.5h5a1.8 1.8 0 0 0 0-3.5H11"/><path d="M6 14.5V21H2.5"/><path d="M15 16.5l4.2-3.1a1.6 1.6 0 0 1 2.3 2.2L16.5 20h-8"/><circle cx="14.5" cy="6.5" r="3.5"/><path d="M14.5 5v3"/>'),
    g_shell: g('<path d="M5.5 21V3"/><path d="M5.5 4.5c2.5-1 4 0 4 2.5"/><path d="M13 18 9.6 12a5.4 5.4 0 0 1 9.8 0L16 18z"/><path d="M14.5 18 13 11.2M14.5 18l1.5-6.8"/>'),
    // ---- Ajustes (quadros e botões)
    g_play: g('<path d="M7 4.5v15l12.5-7.5z"/><path d="M10 9.6v4.8l4-2.4z"/>'),
    g_seal: g('<path d="M14.5 2.5h-9v19h6"/><path d="M14.5 2.5l4 4v6"/><path d="M14.5 2.5v4h4"/><path d="M8 8.5h4M8 12h3"/><circle cx="16" cy="17" r="3.2"/><path d="M14.3 19.7 13.5 22l2.5-1 2.5 1-.8-2.3"/>'),
    g_export: g('<path d="M12 3v11M7.5 10l4.5 4.5 4.5-4.5"/><path d="M4 16.5v2a2.5 2.5 0 0 0 2.5 2.5h11a2.5 2.5 0 0 0 2.5-2.5v-2"/>'),
    g_door: g('<path d="M5 20.5v-16a1 1 0 0 1 1-1h8.5v17"/><path d="M3 20.5h15"/><path d="M14.5 3.5l5 2v13.5l-5 1.5"/>' + dot(12, 12.5)),
    g_hourglass: g('<path d="M6 3h12M6 21h12"/><path d="M7.5 3c0 4.5 4.5 6 4.5 9s-4.5 4.5-4.5 9M16.5 3c0 4.5-4.5 6-4.5 9s4.5 4.5 4.5 9"/><path d="M9.5 18.5h5"/>'),
    g_flail: g('<path d="M3.5 20.5 8.5 15.5"/><path d="M9.6 14.4l1 -1M11.7 12.3l.9-.9"/><circle cx="16" cy="8" r="3.6"/><path d="M16 2.2v2.2M16 11.6v2.2M10.2 8h2.2M19.6 8h2.2M12 4l1.4 1.4M18.6 10.6 20 12M20 4l-1.4 1.4"/>'),
    g_feather: g('<path d="M20.5 3.5c-8 0-14 5-15 15"/><path d="M20.5 3.5c0 7-4.5 12-11 13"/><path d="M5.5 18.5 3 21"/><path d="M9 14.5l5-5M12 15l3.5-3.5"/>'),
    g_blade: g('<path d="M12 2.5 14 5v10.5h-4V5z"/><path d="M6.5 15.5h11"/><path d="M12 15.5V20"/><circle cx="12" cy="21" r="1.1"/>'),
    g_skull: g('<path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.4 4.6 3.3 5.7v3.3h8.4v-3.3c1.9-1.1 3.3-3.1 3.3-5.7A7.5 7.5 0 0 0 12 3z"/><circle cx="9.3" cy="10.8" r="1.7"/><circle cx="14.7" cy="10.8" r="1.7"/><path d="M12 13.5l-.9 1.6h1.8z"/><path d="M10 19.5v2M14 19.5v2M12 19.5v2"/>'),
    g_calendar: g('<rect x="3.5" y="5" width="17" height="15.5" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2"/>'),
    g_coins: g('<ellipse cx="9" cy="6.5" rx="5.5" ry="2.5"/><path d="M3.5 6.5v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4"/><path d="M3.5 10.5v4c0 1.4 2.5 2.5 5.5 2.5"/><ellipse cx="15" cy="15" rx="5.5" ry="2.5"/><path d="M9.5 15v3.5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V15"/>'),
    g_herald: g('<path d="M3 13.5 16 8"/><path d="M16 8l4.5-3.5v11L16 13"/><path d="M3 13.5l.9 2"/><path d="M6.5 12.2 9 18.5h4.2l-1.7-4.3"/>'),
    g_castle: g('<path d="M3 20.5h18"/><path d="M4.5 20.5v-11h3v2h3v-2h3v2h3v-2h3v11"/><path d="M10 20.5v-4a2 2 0 0 1 4 0v4"/><path d="M12 9.5V4l3 1.2-3 1.3"/>'),
    g_tongues: g('<path d="M3.5 4.5h11v8h-6l-3 3v-3h-2z"/><path d="M14.5 8.5h6v8h-2v3l-3-3h-5v-4"/><path d="M6.5 8.5h5"/>'),
    g_lens: g('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 21 21"/><path d="M10.5 8v5M8 10.5h5"/>'),
    g_chart: g('<path d="M3.5 5.5 9 3.5l6 2 5.5-2v15l-5.5 2-6-2-5.5 2z"/><path d="M9 3.5v15M15 5.5v15"/><path d="M11 10.5l2 2M13 10.5l-2 2"/>'),
    g_list: g('<path d="M9 6.5h11.5M9 12h11.5M9 17.5h11.5"/><path d="M4.5 5 6 6.5 4.5 8 3 6.5zM4.5 10.5 6 12l-1.5 1.5L3 12zM4.5 16 6 17.5 4.5 19 3 17.5z"/>'),
    g_crowd: g('<circle cx="12" cy="7" r="2.6"/><circle cx="5.5" cy="9.5" r="2.1"/><circle cx="18.5" cy="9.5" r="2.1"/><path d="M7.5 20v-1.5a4.5 4.5 0 0 1 9 0V20"/><path d="M2 19v-1a3.5 3.5 0 0 1 4.5-3.3M22 19v-1a3.5 3.5 0 0 0-4.5-3.3"/>'),
    g_one: g('<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5v7.5M8 11h8M12 15l-3 6M12 15l3 6"/>'),
    g_pair: g('<circle cx="8" cy="5.5" r="2.3"/><circle cx="16" cy="5.5" r="2.3"/><path d="M8 8v6.5M5 11h6M8 14.5 6 20M8 14.5l2 5.5"/><path d="M16 8v6.5M13 11h6M16 14.5 14 20M16 14.5l2 5.5"/>'),
    g_hamlet: g('<path d="M2.5 12.5 7 8.5l4.5 4v8h-9z"/><path d="M11.5 15 16.5 10.5l5 4.5v5.5h-10"/><path d="M6 20.5v-3h2v3M15.5 20.5v-3h2v3"/><path d="M9.5 6.5 13 3.5l3.5 3"/>'),
    g_eyeopen: g('<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + dot(12, 12, 1.1)),
    g_rose: g('<path d="M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5-7.5-2 7.5-2z"/><circle cx="12" cy="12" r="1.3"/>'),
    g_keys: g('<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><path d="M7.5 14.5h9"/>' + dot(6, 10) + dot(9.5, 10) + dot(13, 10) + dot(16.5, 10)),
    g_tally: g('<path d="M5.5 5v14M9.5 5v14M13.5 5v14M17.5 5v14"/><path d="M3 15.5 20.5 8"/>'),
    g_sliders: g('<path d="M6 3v18M12 3v18M18 3v18"/><rect x="4" y="13" width="4" height="3" rx="1"/><rect x="10" y="7" width="4" height="3" rx="1"/><rect x="16" y="15" width="4" height="3" rx="1"/>'),
    g_lute: g('<path d="M13.5 10.5c2.2 2.2 2 6.3-.6 8.9s-6.7 2.8-8.9.6-2-6.3.6-8.9 6.7-2.8 8.9-.6z"/><path d="M13.5 10.5 20 4"/><path d="M18.8 2.6l2.6 2.6"/><circle cx="8.7" cy="15.3" r="1.5"/><path d="M6 18l1.6-1.6"/>'),
    g_lyre: g('<path d="M6 4.5c-2 3-1.5 9 2.5 11.5V20.5h7V16c4-2.5 4.5-8.5 2.5-11.5"/><path d="M6 4.5h2M16 4.5h2"/><path d="M8 7h8"/><path d="M10 7v8.5M12 7v8.5M14 7v8.5"/>'),
    g_drum: g('<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8"/><path d="M4 9.5l4 9M20 9.5l-4 9M12 11v8"/><path d="M15 2.5l3 4.5M9 2.5 6 7"/>'),
    g_notes: g('<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path d="M9 9.5l11-2"/>'),
    g_note: g('<path d="M10 18V3.5l7 3"/><circle cx="7.5" cy="18" r="2.5"/><path d="M10 7.5l5 2"/>'),
    g_handbell: g('<path d="M12 2.5v3"/><path d="M10.5 2.5h3"/><path d="M6.5 16.5V12a5.5 5.5 0 0 1 11 0v4.5l1.5 2h-14z"/><circle cx="12" cy="20.5" r="1.3"/>'),
    g_lull: g('<path d="M14 4a8.5 8.5 0 1 0 6.5 13 7 7 0 0 1-6.5-13z"/><path d="M16.5 3.5h4l-4 4.5h4"/>'),
    g_mute: g('<path d="M3 9.5h4l5-4.5v14l-5-4.5H3z"/><path d="M16 9l5 6M21 9l-5 6"/>'),
    g_wind: g('<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 12.5h15a3 3 0 1 1-3 3"/><path d="M3 17h7"/>'),
    g_boot: g('<path d="M7 3.5h5v9.5l6.5 2.5a2.5 2.5 0 0 1 1.5 2.3v2.7H5V15l2-2z"/><path d="M5 17.5h15M7 7h5"/>'),
    g_buckler: g('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3.5v6M12 14.5v6M3.5 12h6M14.5 12h6"/>'),
    g_tools: g('<path d="M4 20l9-9"/><path d="M11 9l4-4 4 4-4 4z"/><path d="M20 20l-6.5-6.5"/><path d="M5.5 4.5 10 9"/><path d="M3.5 6.5l3-3"/>'),
    g_panes: g('<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M12 3.5v17M3.5 12h17"/>'),
    g_mouse: g('<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M12 2.5v7M6 9.5h12"/>'),
    g_mouseL: g('<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M12 2.5v7M6 9.5h12"/><path d="M6.6 9h4.9V3a5.5 5.5 0 0 0-4.9 6z" fill="currentColor" stroke="none"/>'),
    g_mouseR: g('<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M12 2.5v7M6 9.5h12"/><path d="M17.4 9h-4.9V3a5.5 5.5 0 0 1 4.9 6z" fill="currentColor" stroke="none"/>'),
    g_wheel: g('<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M6 11.5h12"/><rect x="10.8" y="5" width="2.4" height="4.5" rx="1.2" fill="currentColor" stroke="none"/>'),
    g_speech: g('<path d="M4 4.5h16v11H10.5l-4.5 4v-4H4z"/><path d="M8 8.5h8M8 11.5h5"/>'),
    g_esc: g('<path d="M14 3.5h6.5V10"/><path d="M20.5 3.5 12 12"/><path d="M18 14v5.5a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10"/>'),
    g_arrows: g('<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
    // ---- Portfólio → Visão geral (cartões e o estandarte do herói)
    g_crown2: g('<path d="M3.5 17.5 2.5 7l5 4L12 4.5l4.5 6.5 5-4-1 10.5z"/><path d="M4 20.5h16"/>' + dot(2.5, 6, 1) + dot(12, 3.3, 1) + dot(21.5, 6, 1)),
    g_village: g('<path d="M2.5 20.5h19"/><path d="M4 20.5v-6l3.5-3 3.5 3v6"/><path d="M13 20.5V10l3-2.5 3 2.5v10.5"/><path d="M16 7.5V3M14.5 4.5h3"/><path d="M6.5 20.5V18h2v2.5M15 13h2"/>'),
    g_acctbook: g('<path d="M5 3.5h12.5v17H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5z"/><path d="M7 3.5v17"/><circle cx="12.3" cy="10" r="3"/><path d="M12.3 8.7v2.6M10 16h5"/><path d="M17.5 6h2v4h-2"/>'),
    g_halberd: g('<path d="M7.5 21 16.5 3.5"/><path d="M14.2 7.8c-2.6-1.2-4.8-.8-6.5.8l4.6 3.1"/><path d="M15.4 9.5c2.6 0 4.4 1.2 5.1 3.3l-5.9-.4"/><path d="M16.5 3.5l.9-1.8"/>'),
    g_fleur: g('<path d="M12 2.5c-2 2.5-2 6 0 9 2-3 2-6.5 0-9z"/><path d="M12 11.5C10 8 5.5 7.5 4.5 10.5c-.7 2.2 1.3 3.8 3.3 2.8"/><path d="M12 11.5c2-3.5 6.5-4 7.5-1 .7 2.2-1.3 3.8-3.3 2.8"/><path d="M7.5 13.5h9M12 13.5v7M9.5 20.5 12 17l2.5 3.5"/>'),
    g_ingots: g('<path d="M3 19.5 5 15h6l2 4.5z"/><path d="M11 19.5 13 15h6l2 4.5z"/><path d="M7 14.5 9 10h6l2 4.5"/><path d="M12 3.5v3M8.5 5l1.3 1.5M15.5 5l-1.3 1.5"/>'),
    g_signet: g('<circle cx="12" cy="15" r="5.5"/><path d="M9 10.3 8 5.5h8l-1 4.8"/><path d="M10.2 5.5 12 3.5l1.8 2"/>'),
    g_hood: g('<path d="M12 3c-4 0-6.5 3.5-6.5 8 0 2-.8 4.2-2 6.5h17c-1.2-2.3-2-4.5-2-6.5 0-4.5-2.5-8-6.5-8z"/><path d="M9 11.5c0-2 1.3-3.5 3-3.5s3 1.5 3 3.5c0 1.5-1.3 2.5-3 2.5s-3-1-3-2.5z"/><path d="M3.5 21h17"/>'),
    g_star8: g('<path d="M12 2.5l2.2 5.2 5.3-1.7-1.7 5.3 3.7 2.2-5 1.6.3 5.4-4.8-3-4.8 3 .3-5.4-5-1.6 3.7-2.2L4.5 6l5.3 1.7z"/>'),
    g_chapel: g('<path d="M4.5 20.5v-9L12 5l7.5 6.5v9z"/><path d="M12 5V1.5M10.5 3h3"/><path d="M10 20.5v-4a2 2 0 0 1 4 0v4"/><path d="M2.5 20.5h19"/><circle cx="12" cy="11.5" r="1.5"/>'),
    g_wagon: g('<path d="M3 13.5h13v-5H5z"/><path d="M16 11h3.5l1.5 2.5V16h-2"/><circle cx="7" cy="17" r="2.5"/><circle cx="16.5" cy="17" r="2.5"/><path d="M9.5 17h4.5M3 13.5V16h1.5"/><path d="M8 8.5 9 5h5l1 3.5"/>'),
    g_coin1: g('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="6"/><path d="M9 14 8.5 9.8l2 1.5L12 8.8l1.5 2.5 2-1.5L15 14z"/>'),
    g_pennant: g('<path d="M5 21V3"/><path d="M5 4h14l-3.5 4 3.5 4H5"/>'),
    g_candle: g('<path d="M9.5 21v-9.5h5V21"/><path d="M12 11.5v-2"/><path d="M12 9.5c-1.5-1-1.5-3 0-5.5 1.5 2.5 1.5 4.5 0 5.5z"/><path d="M6 21h12"/>'),
    g_sundial: g('<path d="M3.5 16.5a8.5 8.5 0 0 1 17 0z"/><path d="M12 16.5 15 9.5"/><path d="M12 16.5V7M5.5 13.5l1.5 1M18.5 13.5l-1.5 1M7 9.2l1 1.2M17 9.2l-1 1.2"/><path d="M2.5 20.5h19"/>'),
    // ---- As abas dentro das páginas (Empreendimentos, Grandes Casas, Linhagens, Painel do reino, Serviços, Olimpíadas,
    //      Reinado, Corte e reinos, Sociedade, Diário, o seu reino, a sua vila, o Templo, o Haras e o Banco)
    g_gauge: g('<path d="M3.5 16.5a8.5 8.5 0 0 1 17 0"/><path d="M12 16.5l4-5.5"/><circle cx="12" cy="16.5" r="1.4"/><path d="M5.6 11.6l1.2.8M12 8v1.5M18.4 11.6l-1.2.8"/><path d="M3.5 20h17"/>'),
    g_workshop: g('<path d="M3.5 20.5V10L12 4l8.5 6v10.5"/><path d="M2 20.5h20"/><circle cx="12" cy="14" r="2.6"/><path d="M12 10v1.4M12 16.6V18M8 14h1.4M14.6 14H16M9.2 11.2l1 1M13.8 15.8l1 1M14.8 11.2l-1 1M10.2 15.8l-1 1"/>'),
    g_crate: g('<path d="M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/><path d="M7.8 5.3l8.5 4.5"/>'),
    g_parcel: g('<rect x="3.5" y="9" width="13" height="11.5" rx="1"/><path d="M10 9v11.5M3.5 14.5h13"/><path d="M10 9C8 6 5.5 5.8 5.5 7.3S7.8 9 10 9s4.5-.2 4.5-1.7S12 6 10 9z"/><path d="M16.5 12h2.8l1.2 1.6-1.2 1.6h-2.8"/>'),
    g_gavel: g('<path d="M9.5 6.5l4-4 6 6-4 4z"/><path d="M12.5 9.5 4.5 17.5"/><path d="M3 21.5h10.5M5 21.5v-2.2h6.5v2.2"/>'),
    g_abacus: g('<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M3.5 9h17M3.5 15h17"/>' + dot(7, 9, 1.4) + dot(10.2, 9, 1.4) + dot(16.5, 9, 1.4) + dot(8, 15, 1.4) + dot(13.2, 15, 1.4) + dot(16.5, 15, 1.4)),
    g_shields3: g('<path d="M2.5 20.5h19"/><path d="M3.5 11h5v2.6c0 2-1.1 3.3-2.5 3.9-1.4-.6-2.5-1.9-2.5-3.9z"/><path d="M9 5h6v3.1c0 2.4-1.3 4-3 4.7-1.7-.7-3-2.3-3-4.7z"/><path d="M15.5 12.5h5v2.4c0 1.9-1.1 3.1-2.5 3.6-1.4-.5-2.5-1.7-2.5-3.6z"/>'),
    g_ranks: g('<path d="M8.5 6h12M8.5 12h8.5M8.5 18h5"/>' + dot(4.5, 6, 1.9) + dot(4.5, 12, 1.4) + dot(4.5, 18, 1)),
    g_flags3: g('<path d="M4 21 14 4M20 21 10 4"/><path d="M14 4l7 1-2 2.5 2 2.5-8.7-3M10 4 3 5l2 2.5L3 10l8.7-3"/><path d="M2.5 21h5M16.5 21h5"/>'),
    g_oak: g('<path d="M12 21v-6.5"/><path d="M12 15.5 9 13M12 16.5l2.8-2.4"/><path d="M8 14C5 14 3.2 12 3.6 9.8 4 7.8 5.8 7 6.6 7.1 6.6 4.6 9 3 11.5 3.5 13.2 2.5 16 3 17 5.2c2.2 0 3.8 1.9 3.4 4 1.2 1.6.4 4.1-2 4.6-.9.2-1.6.1-2.2 0"/><path d="M8 21h8"/>'),
    g_chain: g('<rect x="2" y="8.6" width="11.5" height="6.8" rx="3.4" transform="rotate(-35 7.75 12)"/><rect x="10.5" y="8.6" width="11.5" height="6.8" rx="3.4" transform="rotate(-35 16.25 12)"/>'),
    g_spyglass: g('<path d="M3 15.2l11.5-5.8 1.8 3.6-11.5 5.8z"/><path d="M15.5 8.6l3.8-1.9 1.6 3.2-3.8 1.9"/><path d="M9.2 16.2 7 21.5M9.2 16.2l3 5.3"/>'),
    g_graph: g('<path d="M3.5 3.5v17h17"/><path fill="none" d="M6.5 16l4-5 3.5 3 5.5-7.5"/><path d="M16.5 6.5h3v3"/>'),
    g_moons: g('<circle cx="4.8" cy="11" r="2.8"/><path d="M12.6 8.2a2.8 2.8 0 1 0 0 5.6 3.6 3.6 0 0 1 0-5.6z"/><path d="M19.2 8.2a2.8 2.8 0 0 1 0 5.6z"/><circle cx="19.2" cy="11" r="2.8"/><path d="M3 17.5h18"/>'),
    g_merc: g('<path d="M12 3l7.5 2.5v6c0 4.5-3.2 7.8-7.5 9.5-4.3-1.7-7.5-5-7.5-9.5v-6z"/><circle cx="12" cy="11.5" r="3.4"/><path d="M12 9.8v3.4"/>'),
    g_dagger: g('<path d="M20 4l-1 4.5-7.2 7.2-3-3L16 5.5z"/><path d="M7 11.5l5.5 5.5"/><path d="M9.8 14.2 5 19"/><circle cx="4.2" cy="19.8" r="1.2"/>'),
    g_wanted: g('<path d="M5 3.5h14v17H5z"/><circle cx="12" cy="10.2" r="2.8"/><path d="M7.5 17.5c.8-2.2 2.5-3.3 4.5-3.3s3.7 1.1 4.5 3.3"/>' + dot(12, 5.4, 0.8)),
    g_tent: g('<path d="M2.5 20.5 12 6.5l9.5 14z"/><path d="M12 6.5V2.5l3 1.1-3 1.1"/><path d="M9.3 20.5 12 13l2.7 7.5"/>'),
    g_torch: g('<path d="M9.5 11.5h5l-1.6 9.5h-1.8z"/><path d="M12 11.5c-3 0-3.8-2.5-2.5-4.5.5 1 1.2 1.3 1.6.8C10.6 5.5 11.5 3.5 13.5 2.5c-.5 2.5 2.5 3.5 1.5 6.5-.4 1.4-1.5 2.5-3 2.5z"/>'),
    g_quill: g('<path d="M4.5 20.5h7.5l-.8-4.5H5.3z"/><path d="M5.8 16v-1.5h5V16"/><path d="M9.5 14.5 19.5 3c1 2.5.5 6-2 8.5s-5 2.5-6.5 2"/><path d="M13 9.5l2 1.5"/>'),
    g_medal: g('<path d="M7.5 3 11 10M16.5 3 13 10M7.5 3h3M13.5 3h3"/><circle cx="12" cy="15" r="5"/><circle cx="12" cy="15" r="2.4"/>'),
    g_patent: g('<path d="M5 3.5h14v12H5z"/><path d="M8 7h8M8 10h8M8 13h3.5"/><circle cx="15.5" cy="16.8" r="2.6"/><path d="M14.2 19 13.4 22l2.1-1 2.1 1-.8-3"/>'),
    g_scepter: g('<path d="M12 9v12"/><path d="M9.8 21.2h4.4M10 11.2h4"/><circle cx="12" cy="6.2" r="2.6"/><path d="M12 3.6V1.6M9.4 6.2H7.6M14.6 6.2h1.8"/>'),
    g_signpost: g('<path d="M12 21.5V3"/><path d="M5 5h11l2.5 2L16 9H5z"/><path d="M19 11H8l-2.5 2L8 15h11z"/><path d="M9 21.5h6"/>'),
    g_toast: g('<g transform="rotate(-16 7 12)"><path d="M4 4.5h6l-.5 4a2.5 2.5 0 0 1-5 0z"/><path d="M7 11v7M4.6 18h4.8"/></g><g transform="rotate(16 17 12)"><path d="M14 4.5h6l-.5 4a2.5 2.5 0 0 1-5 0z"/><path d="M17 11v7M14.6 18h4.8"/></g><path d="M12 1.8v1.6M10.4 3.2l.8.8M13.6 3.2l-.8.8"/>'),
    g_kingpiece: g('<path d="M12 2.5v3.6M10.2 4.2h3.6"/><path d="M8.5 9.5c0-1.7 1.6-3.2 3.5-3.2s3.5 1.5 3.5 3.2c0 1.2-.7 2-1.5 2.5h-4c-.8-.5-1.5-1.3-1.5-2.5z"/><path d="M10 12l-1 6h6l-1-6"/><path d="M6.5 21.5h11l-1-3.5h-9z"/>'),
    g_peaks: g('<path d="M2 20l6.5-11 3.5 5.6 3-4.6L21.5 20z"/><path d="M6.3 12.7l2.2-.9 1.5 1.4M13.6 12.6l1.4-1 1.6 1.1"/>'),
    g_dunes: g('<circle cx="16.5" cy="7" r="3"/><path d="M2 16c3-3 6-3 9 0 2.5-2.2 6-2.6 11-.5"/><path d="M2 20.5c4-2.2 8-2.2 11 0 2.5-1.6 5-1.6 9 0"/>'),
    g_steppyr: g('<path d="M2.5 20.5h19M4.5 20.5V17h15v3.5M6.5 17v-3.5h11V17M8.5 13.5V10h7v3.5M10.5 10V7h3v3"/><path d="M12 7V4.5"/>'),
    g_mirror: g('<circle cx="13.5" cy="9" r="6"/><path d="M9.3 13.3 3.5 19.5l1 1 6.2-5.8"/><path d="M10.8 7.2c.6-1.3 1.7-2.1 3-2.3"/>'),
    g_clasp: g('<path d="M2.5 12.5 6.5 8.5h3.2l2.6 1.8"/><path d="M21.5 12.5l-4-4h-4l-4.2 3.8a1.3 1.3 0 0 0 1.8 1.9l2.4-1.8 5.5 5"/><path d="M2.5 12.5l4.4 4.4 1.6.4M7.8 14.5l1.8 1.8M9.8 13.6l2.2 2.2M12.4 14l1.6 1.6"/>'),
    g_ballot: g('<path d="M4 11.5h16v9H4z"/><path d="M8.5 11.5h7"/><path d="M9 11.5V4h6v7.5"/><path d="M10.8 6.5h2.4M10.8 8.8h2.4"/>'),
    g_tablets: g('<path d="M3.5 20.5V6.5a3.2 3.2 0 0 1 6.4 0v14zM14.1 20.5V6.5a3.2 3.2 0 0 1 6.4 0v14z"/><path d="M5.5 9h2.4M5.5 12h2.4M5.5 15h2.4M16.1 9h2.4M16.1 12h2.4M16.1 15h2.4"/>'),
    g_sealok: g('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.8"/><path d="M9.6 12l1.7 1.7 3.2-3.4"/>'),
    g_padlock: g('<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.3"/><path d="M12 16.3V18"/>'),
    g_bust: g('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.2-2.4 3.2-3.5 5.5-3.5s4.3 1.1 5.5 3.5"/>'),
    g_stars3: g(['<path d="' + star(12, 7, 4.2) + '"/>', '<path d="' + star(6, 16, 3.2) + '"/>', '<path d="' + star(18, 16, 3.2) + '"/>'].join('')),
    g_banner: g('<path d="M4.5 3.5h15"/><path d="M6.5 3.5v16l5.5-3.2 5.5 3.2v-16"/><path d="' + star(12, 9.5, 2.8) + '"/>'),
    g_tomb: g('<path d="M6 21V10a6 6 0 0 1 12 0v11"/><path d="M12 8v7M9.5 10.5h5"/><path d="M3.5 21h17"/>'),
    g_keep: g('<path d="M6 21V8h12v13"/><path d="M6 8V4.5h2.4v2h2.2v-2h2.8v2h2.2v-2H18V8"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M11 11h2"/><path d="M4 21h16"/>'),
    g_treasury: g('<path d="M4 12.5h16v8H4z"/><path d="M4 12.5c0-2.5 1.5-4 4-4h8c2.5 0 4 1.5 4 4"/><path d="M11 14.5h2v2h-2z"/><path d="M8.5 6.5 9 3l1.8 1.6L12 2.5l1.2 2.1L15 3l.5 3.5z"/>'),
    g_justice: g('<path d="M12 2.5v12M9.3 11.6h5.4"/><path d="M10.8 4.2 12 2.5l1.2 1.7v7.4h-2.4z"/><path d="M3 15.5c3-1 6-1 9 1 3-2 6-2 9-1v5c-3-1-6-1-9 1-3-2-6-2-9-1z"/>'),
    g_table: g('<circle cx="12" cy="12" r="4.6"/>' + [0, 60, 120, 180, 240, 300].map(a => '<circle cx="' + (12 + 8.2 * Math.cos(a * Math.PI / 180)).toFixed(2) + '" cy="' + (12 + 8.2 * Math.sin(a * Math.PI / 180)).toFixed(2) + '" r="1.6"/>').join('')),
    g_knocker: g('<path d="M8 3h8v5.5H8z"/>' + dot(12, 5.7, 1) + '<path d="M10.2 8.5v2.4M13.8 8.5v2.4"/><circle cx="12" cy="15.8" r="5"/>'),
    g_dove: g('<path d="M3 12.5c2.8.3 5.2-.6 7-2.8l1.8-3.4c1.4-2.1 4-2.1 5.2-.2l.9 1.4 2.6.6-2.5 1.4c-.2 5.4-4.2 9.3-10 9.3-1.8 0-3.4-.5-4.6-1.6l2.4-2.2z"/><path d="M19.5 11.5l1.5 2.5M20.4 13l-1.8.6"/>' + dot(15.6, 7.3, 0.7)),
    g_spears: g('<path d="M6 21V8M12 21V5.5M18 21V8"/><path d="M6 3.5l1.5 3L6 8.5l-1.5-2zM12 1.5l1.5 3-1.5 2-1.5-2zM18 3.5l1.5 3-1.5 2-1.5-2z"/><path d="M3.5 17.5h17"/>'),
    g_bricks: g('<path d="M3 5.5h18v14H3z"/><path d="M3 10.2h18M3 14.8h18M8 5.5v4.7M15 5.5v4.7M11.5 10.2v4.6M5.5 14.8v4.7M18 14.8v4.7"/>'),
    g_masks: g('<path d="M2.5 4c2.7 1.1 5.8 1.1 8.5 0v6.3c0 3.2-1.9 5.3-4.25 5.9C4.4 15.6 2.5 13.5 2.5 10.3z"/><path d="M4.6 8.2h1.4M7.5 8.2h1.4M4.8 11.4c1.1 1.1 2.8 1.1 3.9 0"/><path d="M13 7.8c2.7 1.1 5.8 1.1 8.5 0v6.3c0 3.2-1.9 5.3-4.25 5.9-2.35-.6-4.25-2.7-4.25-5.9z"/><path d="M15.1 12h1.4M18 12h1.4M15.3 16.4c1.1-1.1 2.8-1.1 3.9 0"/>'),
    g_arms: g('<path d="M4.5 3.5h15V11c0 5-3.5 8.5-7.5 10-4-1.5-7.5-5-7.5-10z"/><path d="M4.5 14.2 12 8.2l7.5 6"/>'),
    g_bridge: g('<path d="M2 10.5h20"/><path d="M2 14.5h3a7 7 0 0 1 14 0h3"/><path d="M2 10.5v10M22 10.5v10M5 14.5v6M19 14.5v6"/><path d="M8.5 19.5c1-.7 2-.7 3.5 0s2.5.7 3.5 0"/>'),
    g_mill: g('<path d="M9 21.5l1.4-9.5h3.2L15 21.5z"/><path d="M11 21.5v-2.5h2v2.5"/><path d="M12 8.5 6 2.5M12 8.5l6-6M12 8.5l-6 6M12 8.5l6 6"/><path d="M6 2.5 4.6 3.9l2.9 2.9M18 2.5l1.4 1.4-2.9 2.9M6 14.5l-1.4-1.4 2.9-2.9M18 14.5l1.4-1.4-2.9-2.9"/>'),
    g_tower: g('<path d="M8 21l1-11h6l1 11"/><path d="M7 10h10V7.5h-2V9h-2V7.5h-2V9H9V7.5H7z"/><path d="M12 7.5V3l3 1-3 1"/><path d="M11 21v-3h2v3"/><path d="M5.5 21h13"/>'),
    g_lodge: g('<path d="M12 4.5 6.2 19M12 4.5 17.8 19"/><circle cx="12" cy="3.5" r="1.1"/><path d="M3.5 13.5 12 20l8.5-6.5"/><path d="M8.2 14h7.6"/>'),
    g_robes: g('<path d="M15.2 5.6c.5-.4 1.1-.6 1.8-.6 2.3 0 3.8 2 3.8 4.6 0 1.1-.2 2.1-.7 2.9 1.6.8 2.7 2.3 2.7 4.2V20h-6.5"/><path d="M8.5 3.5c-2.6 0-4.3 2.3-4.3 5.2 0 1.3.3 2.4.8 3.3-1.8.9-3 2.6-3 4.7V20h13v-3.3c0-2.1-1.2-3.8-3-4.7.5-.9.8-2 .8-3.3 0-2.9-1.7-5.2-4.3-5.2z"/><ellipse cx="8.5" cy="9.2" rx="1.9" ry="2.4"/>'),
    g_web: g('<circle cx="12" cy="4.8" r="2.3"/><circle cx="4.8" cy="18.2" r="2.3"/><circle cx="19.2" cy="18.2" r="2.3"/><circle cx="12" cy="13" r="1.8"/><path d="M12 7.1v4.1M10.6 14.2 6.7 16.9M13.4 14.2l3.9 2.7M7.1 18.2h9.8"/>'),
    g_spur: g('<path d="M2.5 9.5c2.5 2.5 6 3.2 9.5 2.5"/><path d="M2.5 14.5c2.5-1.5 6-2 9.5-1.5"/><path d="M12 12.5h3"/><circle cx="17.8" cy="12.5" r="2.4"/><path d="M17.8 7.6v2.1M17.8 15.3v2.1M22.7 12.5h-2.1M21.3 9l-1.5 1.5M21.3 16l-1.5-1.5"/>'),
    g_mace: g('<path d="M4 20.5l8.6-8.6"/><circle cx="15.5" cy="8.5" r="3.5"/><path d="M15.5 3v2M21 8.5h-2M19.4 4.6 18 6M19.4 12.4 18 11M15.5 14v-2"/><path d="M3 19.5l1.5 1.5"/>'),
    g_stairs: g('<path d="M2.5 20.5h4v-4h4v-4h4v-4h4v-4h3"/><path d="M2.5 20.5h19"/><path d="' + star(7, 7, 3) + '"/>'),
    g_horseshoe: g('<path d="M7.2 20.5H4.5C3.5 17 3 14 3 11.5a9 9 0 0 1 18 0c0 2.5-.5 5.5-1.5 9h-2.7c.8-3 1.2-6 1.2-9a6 6 0 0 0-12 0c0 3 .4 6 1.2 9z"/>' + dot(4.6, 11.2, .7) + dot(5.4, 6.8, .7) + dot(19.4, 11.2, .7) + dot(18.6, 6.8, .7)),
    g_palette: g('<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2-.6-1.4.3-2.5 1.8-2.5H18a3 3 0 0 0 3-3c0-5.5-4-10.5-9-10.5z"/>' + dot(7.2, 11.5, 1.3) + dot(9.2, 7, 1.3) + dot(14.5, 6.6, 1.3) + dot(17.6, 10.2, 1.3)),
    g_hearts2: g('<path d="' + heart(9, 10.5, 5) + '"/><path d="' + heart(15.5, 13.5, 4.4) + '"/>'),
    g_finish: g('<path d="M5 21.5V3"/><path d="M5 4h14v9H5"/><path fill="currentColor" stroke="none" d="M5 4h3.5v3H5zM12 4h3.5v3H12zM8.5 7H12v3H8.5zM15.5 7H19v3h-3.5zM5 10h3.5v3H5zM12 10h3.5v3H12z"/>'),
    g_moneybag: g('<path d="M9 6.5h6l-1.5-3h-3z"/><path d="M9 6.5C5 9 4 13 4 16a4.5 4.5 0 0 0 4.5 4.5h7A4.5 4.5 0 0 0 20 16c0-3-1-7-5-9.5"/><circle cx="12" cy="14.5" r="2.6"/>'),
    g_sprout: g('<ellipse cx="12" cy="17" rx="6.5" ry="2"/><path d="M5.5 17v2.5c0 1.1 2.9 2 6.5 2s6.5-.9 6.5-2V17"/><path d="M12 15V9"/><path d="M12 11.2c-3 0-4.5-2-4.5-4.5 3 0 4.5 2 4.5 4.5zM12 9.5c0-2.5 1.5-4.5 4.5-4.5 0 2.5-1.5 4.5-4.5 4.5z"/>'),
    g_loan: g('<circle cx="15.5" cy="6.5" r="3.5"/><path d="M15.5 5v3"/><path d="M2.5 14.5h3.5l3.5 1.8h4a1.4 1.4 0 0 1 0 2.8H10"/><path d="M13.5 19.1l5.2-2.6a1.5 1.5 0 0 1 1.7 2.4l-4.4 3.1H8.5L6 21"/><path d="M2.5 13.5v8"/>'),
    g_lend: g('<circle cx="12" cy="12" r="3.8"/><path d="M4 12a8 8 0 0 1 13.6-5.7M20 12a8 8 0 0 1-13.6 5.7"/><path d="M17.8 2.6v3.8H14M6.2 21.4v-3.8H10"/>'),
    g_growth: g('<path d="M3 20.5h18"/><path d="M5.5 17.5v3M10 15v5.5M14.5 16v4.5M19 11v9.5"/><path fill="none" d="M4 12.5l5-4.5 4 3 6.5-6.5M15.5 4.5h4v4"/>'),
    g_exchange: g('<path d="M3.5 8h15.5l-3.5-3.5M20.5 16H5l3.5 3.5"/><path d="M8 11.5v1.5M12 10.5v3.5M16 11v2"/>'),
    g_hive: g('<path d="M4.5 20h15"/><path d="M6 20C5 15.5 5 9 12 3.8c7 5.2 7 11.7 6 16.2"/><path d="M6.3 15.8h11.4M6.8 11.6h10.4M8.8 7.6h6.4"/><path d="M10.5 20v-2a1.5 1.5 0 0 1 3 0v2"/>'),
    g_cog: g('<path d="M2.5 15.5h19l-2.6 4.8H5.1z"/><path d="M12 15.5V2.5"/><path d="M12 3.5c3.6 1 5.8 4.2 5.8 9.4H12"/><path d="M12 5.2c-3 1-4.7 3.6-4.7 7.7H12"/>'),
    g_vault: g('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="12" r="5"/><path d="M12 7v10M7 12h10"/><path d="M3 8h1.6M3 16h1.6"/>' + dot(12, 12, 1.2)),
    // ---- O mapa: as categorias do "O que mostrar"
    g_shopsign: g('<path d="M5 21V3.5"/><path d="M5 5h13.5"/><path d="M9 5v2.5M16 5v2.5"/><rect x="7.5" y="7.5" width="10" height="7.5" rx="1"/><circle cx="12.5" cy="11.25" r="2"/><path d="M3 21h5"/>'),
    g_portcullis: g('<path d="M4 21V8l8-4.5L20 8v13"/><path d="M8 21v-8a4 4 0 0 1 8 0v8"/><path d="M10.7 9.4V21M13.3 9.4V21M8 15h8M8 18h8"/><path d="M2.5 21h19"/>'),
    g_lamp: g('<path d="M4 15c1.5 2.5 5 3.5 8.5 3.5s6-1.5 7.5-4L16 13H7z"/><path d="M20 14.5l1.8-1.6"/><path d="M8.5 18.5 7.5 21h10l-1-2.5"/><path d="M5 12.2c-1.2-1-1.2-2.6 0-4.5 1.2 1.9 1.2 3.5 0 4.5z"/><path d="M10 13V11h4v2"/>'),
    g_anchor: g('<circle cx="12" cy="4.5" r="2"/><path d="M12 6.5V21M8 10h8"/><path fill="none" d="M4 13.5c0 4.5 3.5 7.5 8 7.5s8-3 8-7.5M4 13.5l-1.5 2M4 13.5l2 1.3M20 13.5l1.5 2M20 13.5l-2 1.3"/>'),
    g_wheat: g('<path d="M12 21.5V7.5"/><path d="M12 7.5c-1.6-1.2-1.9-3-1-5 1.8 1 2.1 3 1 5zM12 11.5c-2.2-.2-3.5-2-3.2-4.2 2.2.2 3.5 2 3.2 4.2zM12 11.5c2.2-.2 3.5-2 3.2-4.2-2.2.2-3.5 2-3.2 4.2zM12 15.5c-2.2-.2-3.5-2-3.2-4.2 2.2.2 3.5 2 3.2 4.2zM12 15.5c2.2-.2 3.5-2 3.2-4.2-2.2.2-3.5 2-3.2 4.2z"/>'),
    g_keyhouse: g('<path d="M3.5 20.5V10.5L12 3.5l8.5 7v10z"/><circle cx="12" cy="12.8" r="2"/><path d="M11 14.3l-.8 3.7h3.6l-.8-3.7"/><path d="M2 20.5h20"/>'),
    g_chimney: g('<path d="M4 20.5V11l8-6.5 8 6.5v9.5"/><path d="M15.5 7.3V4h2.5v5.4"/><path d="M17 2.6c-.9-.5-.9-1.3 0-1.8"/><path d="M10 20.5v-5h4v5"/><path d="M2.5 20.5h19"/>'),
    g_claws: g('<path d="M4.5 18.5 12.5 3.5M9 20.5l7.5-14M13.5 21.5l7-12.5"/>'),
    // ---- A barra de botões do HUD (Mochila, Construir, Portfólio, Mapa, Diário e Ajustes)
    g_tbBag: g('<path d="M8.5 7V5.5A2.5 2.5 0 0 1 11 3h2a2.5 2.5 0 0 1 2.5 2.5V7"/><path d="M4.5 9.5A2.5 2.5 0 0 1 7 7h10a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 17 21H7a2.5 2.5 0 0 1-2.5-2.5z"/><path d="M4.5 11.5c2.5 2 5 2.7 7.5 2.7s5-.7 7.5-2.7"/><rect x="10.2" y="12.6" width="3.6" height="3.2" rx=".6"/>'),
    g_tbBuild: g('<path d="M2.5 21h19"/><path d="M4 21v-4.5h7.5V21zM11.5 21v-4.5H20V21z"/><path d="M7.5 16.5V12h8.5v4.5"/><path d="M11.2 3.6l3.4-1.6 3.8 3.8-1.6 3.4z"/><path d="M14.6 7.2 10.5 11.3"/>'),
    g_tbCrown: g('<path d="M4 16.5 3 7.5l4.6 3.6L12 5l4.4 6.1L21 7.5l-1 9z"/><path d="M4 16.5h16v3.5H4z"/><path d="M12 5V1.8M10.5 3.2h3"/>' + dot(8, 18.25, 0.9) + dot(12, 18.25, 0.9) + dot(16, 18.25, 0.9)),
    g_tbMap: g('<path d="M5.5 4.5h13v15h-13z"/><path d="M5.5 4.5a1.8 1.8 0 0 0-3.6 0v15a1.8 1.8 0 0 0 3.6 0M18.5 4.5a1.8 1.8 0 0 1 3.6 0v15a1.8 1.8 0 0 1-3.6 0"/><path d="M8 16c1-2 2.5-2.6 4-1.6s2.6.4 3.6-1.2" stroke-dasharray="1.6 1.4"/><path d="M13.8 7.4l2.6 2.6M16.4 7.4l-2.6 2.6"/>' + dot(8, 16, 1.1)),
    g_tbBook: g('<path d="M5 3h13.5v17.5H5z"/><path d="M8 3v17.5"/><path d="M13.2 7.6l2.6 3.4-2.6 3.4-2.6-3.4z"/><path d="M15.5 20.5v2.3l1.2-1 1.2 1v-2.3"/>'),
    // ---- Corte e cidadania: a carta de cidadania, a sala do trono e os quatro cargos
    g_passport: g('<path d="M5.5 3h10.5l3 3v15h-13.5z"/><path d="M16 3v3h3"/><path d="M9.5 8.5h6v3.5c0 2.2-1.4 3.6-3 4.3-1.6-.7-3-2.1-3-4.3z"/><path d="M8.5 19h8"/>'),
    g_audience: g('<path d="M7.5 9.5 6.5 4l3 2.5L12 3l2.5 3.5 3-2.5-1 5.5z"/><path d="M8 12.5h8"/><path d="M6 16h12"/><path d="M4 19.5h16"/><path d="M8 12.5 6 16M16 12.5l2 3.5M6 16l-2 3.5M18 16l2 3.5"/>'),
    g_owl: g('<path d="M6 4.5 8.5 7a6 6 0 0 1 7 0L18 4.5V14a6 6 0 0 1-12 0z"/><circle cx="9.5" cy="11" r="2"/><circle cx="14.5" cy="11" r="2"/><path d="M11.2 14.2 12 15.5l.8-1.3"/><path d="M4 21h16"/>'),
    g_keyring: g('<circle cx="12" cy="6" r="3"/><path d="M10 8.3 6.5 13"/><circle cx="5.5" cy="14.5" r="2"/><path d="M5 16.5 4 21.5M4.5 19h2"/><path d="M14 8.3l3.5 4.7"/><circle cx="18.5" cy="14.5" r="2"/><path d="M19 16.5l1 5M19.5 19h-2"/>'),
    g_baton: g('<path d="M5 19 17 7"/><path d="M15 5l4 4-1.5 1.5-4-4z"/><path d="M3.5 20.5 5 19l1 1-1.5 1.5z"/><path d="' + star(7.5, 6.5, 2.6) + '"/><path d="' + star(17.5, 17.5, 2.6) + '"/>'),
    g_letter: g('<path d="M3 6.5h18v12H3z"/><path d="M3 6.5 12 13l9-6.5"/><circle cx="12" cy="13.5" r="2.4"/><path d="M11 16l-1 3.5M13 16l1 3.5"/>'),
    g_tbGear: g('<path d="' + gear(12, 12, 9.6, 7.4, 8) + '"/><circle cx="12" cy="12" r="3.2"/>'),
    // ---- Mochila
    g_bowl: g('<path d="M3 11.5h18a9 9 0 0 1-18 0z"/><path d="M8 3.5c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3M16 3.5c0 1.5 1 1.5 1 3"/><path d="M9 20.5h6"/>'),
    g_flask: g('<path d="M9.5 3h5M10.5 3v5.5L5 18a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 18l-5.5-9.5V3"/><path d="M7.5 14h9"/>'),
    g_cuirass: g('<path d="M8 3.5 5 5v6l2 1v8.5h10V12l2-1V5l-3-1.5"/><path d="M8 3.5c1 1.5 2.3 2.5 4 2.5s3-1 4-2.5"/><path d="M12 6v14.5M7 12h10"/>'),
    g_unequip: g('<path d="M3 12h11M10 8l4 4-4 4"/><path d="M14 4h5.5A1.5 1.5 0 0 1 21 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/>'),
    g_pick: g('<path d="M5 19.5 13.5 11"/><path d="M4 9c3-4.5 9-6 14-4-2.6.3-5 1.2-7 2.7"/><path d="M15 20c4.5-3 6-9 4-14-.3 2.6-1.2 5-2.7 7"/><path d="M11 7.7l5.3 5.3"/>'),
    g_sow: g('<path d="M3 19c3-1.5 6-1.5 9 0s6 1.5 9 0"/><path d="M12 16V10"/><path d="M12 12c-2.6 0-4.2-1.6-4.2-4.2 2.6 0 4.2 1.6 4.2 4.2zM12 11c0-2.5 1.6-4.2 4.2-4.2 0 2.5-1.6 4.2-4.2 4.2z"/>'),
    g_palm: g('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11.5V4a1.5 1.5 0 0 1 3 0v7.5"/><path d="M14 11.5V5.5a1.5 1.5 0 0 1 3 0V14c0 4-3 7-6.5 7S5 19 4 16l-1.5-3.5a1.4 1.4 0 0 1 2.4-1.4L8 14"/>'),
    g_split: g('<path d="M12 3.5v17"/><path d="M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4"/>'),
    g_tome: g('<path d="M2.5 5h6A3.5 3.5 0 0 1 12 8.5v12A2.5 2.5 0 0 0 9.5 18h-7z"/><path d="M21.5 5h-6A3.5 3.5 0 0 0 12 8.5v12a2.5 2.5 0 0 1 2.5-2.5h7z"/>'),
  });
  // a cor de cada desenho, pelo que ele representa (quem não está aqui fica no ouro)
  const GLYPH_COLOR = {
    '#e05f4e': 'baton mask swords flail skull lance halberd hood merc dagger wanted spears mace claws bell buckler tent tbBuild',
    '#5d9ee6': 'passport letter window tongues lens chart rose wind panes mouse mouseL mouseR wheel esc arrows keys calendar spyglass graph moons anchor cog exchange peaks bust ranks list dove tbBook',
    '#68bb5e': 'barn lineage oak sprout wheat sow village hamlet crowd growth clasp play feather steppyr alms tbMap',
    '#a985e6': 'audience owl eye portico pray rings chapel lamp candle lodge robes web mirror masks stairs justice scales tbGear',
    '#45c2b3': 'shell quill sliders lute lyre drum notes note handbell lull horn mute tally hourglass sealok ballot',
    '#e38d46': 'keyring cottage anvil stall chest crane workshop crate parcel gavel bricks bridge mill tower shopsign portcullis keyhouse chimney door export horseshoe spur boot wagon tools pick knocker road signpost table dunes torch bowl scroll tome tbBag',
    '#b9c5d2': 'helm cuirass knight key unequip split palm one pair speech tablets tomb padlock chain vault finish gauge flags3 blade dice',
    '#e47fae': 'kin hearts2 palette flask eyeopen',
  };
  for (const [c, names] of Object.entries(GLYPH_COLOR)) for (const n of names.split(' ')) if (ICON_PATHS['g_' + n]) ICON_PATHS['g_' + n] = `<g style="--gc:${c}">${ICON_PATHS['g_' + n]}</g>`;
}
// o menu lateral: chave = ação do menu + ':' + item
const NAV_ICON = {
  'bcat:moradia': 'g_cottage', 'bcat:producao': 'g_anvil', 'bcat:fazenda': 'g_barn', 'bcat:negocios': 'g_stall', 'bcat:guarda': 'g_chest', 'bcat:infra': 'g_road', 'bcat:obras': 'g_crane',
  'knav:overview': 'g_scroll', 'knav:biz': 'g_purse', 'knav:families': 'g_portico', 'knav:tree': 'g_lineage', 'knav:x:painel': 'g_ledger', 'knav:x:ordens': 'g_eye',
  'knav:x:outlaw': 'g_mask', 'knav:x:games': 'g_laurel', 'knav:x:reign': 'g_throne', 'knav:x:board': 'g_scales', 'knav:x:alerts': 'g_bell',
  'stab:jogo': 'g_knight', 'stab:tela': 'g_window', 'stab:som': 'g_horn', 'stab:controles': 'g_key',
  'dnav:ach': 'g_goblet', 'dnav:rank': 'g_podium', 'dnav:heroes': 'g_helm',
  'anav:lutar': 'g_swords', 'anav:apostar': 'g_dice', 'anav:torneio': 'g_lance',
  'cdnav:cid': 'g_passport', 'cdnav:corte': 'g_audience',
  'chnav:oracao': 'g_pray', 'chnav:sacr': 'g_rings', 'chnav:carid': 'g_alms', 'chnav:pereg': 'g_shell',
};
const OFFICE_ICON = { advisor: 'g_owl', treasurer: 'g_keyring', general: 'g_baton', diplomat: 'g_letter' };
// os quadros, botões, chaves e cartões dos Ajustes (pelo nome; os cartões pela chave:valor)
const AX_ICON = {
  'Partida': 'g_hourglass', 'Dificuldade': 'g_flail', 'Continuar jogando': 'g_play', 'Salvar agora': 'g_seal', 'Exportar arquivo': 'g_export', 'Sair para o menu': 'g_door',
  'diff:easy': 'g_feather', 'diff:normal': 'g_blade', 'diff:hard': 'g_skull',
  'data no jogo': 'g_calendar', 'Salin': 'g_coins', 'fama': 'g_herald', 'reino': 'g_castle', 'reinos': 'g_castle',
  'Idioma': 'g_tongues', 'Tamanho da interface': 'g_lens', 'Minimapa': 'g_chart', 'Na tela': 'g_list', 'Pessoas nas ruas': 'g_crowd', 'Prévia': 'g_eyeopen',
  'streets:few': 'g_one', 'streets:normal': 'g_pair', 'streets:all': 'g_hamlet',
  'Mostrar minimapa': 'g_rose', 'Barra de atalhos': 'g_keys', 'Números nas barras': 'g_tally', 'Efeitos de ambiente': 'g_wind', 'Silenciar tudo': 'g_mute',
  'Mesa de som': 'g_sliders', 'Jeitos de ouvir': 'g_lute', 'Música': 'g_lyre', 'Efeitos': 'g_drum', 'Tudo': 'g_notes', 'Só música': 'g_note', 'Só efeitos': 'g_handbell', 'Baixinho': 'g_lull',
  'Andar': 'g_boot', 'Lutar': 'g_buckler', 'Fazer': 'g_tools', 'Janelas': 'g_panes', 'Mouse': 'g_mouse',
  // Portfólio → Visão geral: os cartões (ov:) e o estandarte do herói (pf3:)
  'ov:Reinos governados': 'g_crown2', 'ov:Vilas que você governa': 'g_village', 'ov:Empreendimentos': 'g_acctbook', 'ov:Guardas': 'g_halberd', 'ov:Família': 'g_kin', 'ov:Título': 'g_fleur',
  'ov:Ouro': 'g_ingots', 'ov:Influência': 'g_signet', 'ov:Capangas': 'g_hood', 'ov:Fama': 'g_star8', 'ov:Devoção': 'g_chapel', 'ov:Caravanas na estrada': 'g_wagon',
  'pf3:ouro': 'g_coin1', 'pf3:fama': 'g_pennant', 'pf3:anos': 'g_candle', 'pf3:mês e ano': 'g_sundial',
  'Clique esquerdo': 'g_mouseL', 'Botão direito': 'g_mouseR', 'Roda': 'g_wheel', 'Clicar em alguém': 'g_speech', 'Esc': 'g_esc', 'Setas': 'g_arrows',
};
// os botões da Mochila: a ação principal (conforme o item), dividir e a ficha
const INV_ICON = { Comer: 'g_bowl', Usar: 'g_flask', Equipar: 'g_cuirass', Tirar: 'g_unequip', Empunhar: 'g_pick', Plantar: 'g_sow', '': 'g_palm', Dividir: 'g_split', Ficha: 'g_tome' };
// as abas dentro das páginas, pelo rótulo (sem o emoji, as contagens e os avisos). O mesmo rótulo tem sempre o mesmo desenho
const TAB_ICON = {
  'Painel': 'g_gauge', 'Seus empreendimentos': 'g_workshop', 'Negócios': 'g_crate', 'Encomendas': 'g_parcel', 'Feiras e leilões': 'g_gavel', 'Finanças': 'g_abacus',
  'Pódio': 'g_shields3', 'Pódio dos reinos': 'g_shields3', 'Ranking': 'g_ranks', 'Por reino': 'g_flags3', 'Árvore da casa': 'g_oak', 'Laços e relações': 'g_chain',
  'Visão geral': 'g_spyglass', 'Gráficos': 'g_graph', 'Meses': 'g_moons', 'Mercenários': 'g_merc', 'Fora da lei': 'g_dagger', 'Procurados': 'g_wanted',
  'O evento': 'g_tent', 'As provas': 'g_torch', 'Registros': 'g_quill', 'Medalhas e lendas': 'g_medal',
  'Reinado': 'g_throne', 'Títulos': 'g_patent', 'Corte e reinos': 'g_scepter', 'Vilas': 'g_signpost', 'Sociedade': 'g_toast', 'Lideranças': 'g_kingpiece',
  'Asgard': 'g_peaks', 'Sodoma': 'g_dunes', 'Ratanabá': 'g_steppyr', 'Reputação': 'g_mirror', 'Amigos': 'g_clasp', 'Política': 'g_ballot',
  'Resumo': 'g_tablets', 'Conquistadas': 'g_sealok', 'A conquistar': 'g_padlock', 'Você no mundo': 'g_bust', 'Os melhores do mundo': 'g_stars3', 'Os mais famosos': 'g_banner', 'Lendas caídas': 'g_tomb',
  'Reino': 'g_keep', 'Tesouro': 'g_treasury', 'Leis e justiça': 'g_justice', 'Conselho': 'g_table', 'Vilas e audiências': 'g_knocker', 'Diplomacia': 'g_dove', 'Exército': 'g_spears', 'Obras': 'g_bricks', 'Corte': 'g_masks', 'Brasão': 'g_arms',
  'Infraestrutura': 'g_bridge', 'Produção': 'g_mill', 'Militar': 'g_tower',
  'A loja': 'g_lodge', 'Irmãos': 'g_robes', 'Rede e cargos': 'g_web', 'Cavaleiros': 'g_spur', 'Poder': 'g_mace', 'Missões e graus': 'g_stairs',
  'Meus cavalos': 'g_horseshoe', 'Personalizar': 'g_palette', 'Cruzamento': 'g_hearts2', 'Grande Prêmio': 'g_finish',
  'Conta': 'g_moneybag', 'Aplicações': 'g_sprout', 'Empréstimos': 'g_loan', 'Emprestar': 'g_lend', 'Investir': 'g_growth', 'Bolsa': 'g_exchange', 'Fundos e renda': 'g_hive', 'Expedições': 'g_cog', 'Cofre': 'g_vault',
};
// as abas de papel do Reinado têm o nome da vila: o desenho vem pelo emoji
const ROLE_EMO = { '🏘️': 'g_village', '🏘': 'g_village', '⚜️': 'g_fleur', '⚜': 'g_fleur' };
const TAB_SEL = '.tab, .tabs > button, .subtabs > button, button[data-act$="tab"], button[data-act$="Tab"], .rn-role, .rn-title';
const TAB_EMO = /^\s*(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u20E3|\u200D\p{Extended_Pictographic}\uFE0F?)*\s*/u;
const tabLabel = s => s.replace(TAB_EMO, '').replace(/\(.*?\)/g, '').replace(/[\d!·]+/g, ' ').replace(/\s+/g, ' ').trim();
// em inglês e espanhol a aba chega traduzida: a tabela de volta (rótulo traduzido → desenho) é montada na primeira vez
let tabBack = null;
const tabGlyph = l => TAB_ICON[l] || (typeof I18N !== 'undefined' && I18N.on() ? (tabBack || (tabBack = Object.fromEntries(Object.entries(TAB_ICON).map(([k, n]) => [tabLabel(I18N.t(k)), n]))))[l] : null);
const NavIcons = {
  // troca o emoji do começo de cada aba pelo desenho (só onde o rótulo está na lista); pode rodar de novo à vontade
  paint(root) {
    for (const b of root.querySelectorAll(TAB_SEL)) {
      if (b.classList.contains('snav-i')) continue;
      const t = b.firstChild;
      if (!t || t.nodeType !== 3) continue;
      const m = t.data.match(TAB_EMO); if (!m || !m[0].trim()) continue;
      const n = tabGlyph(tabLabel(b.textContent)) || ((b.classList.contains('rn-role') || b.classList.contains('rn-title')) && ROLE_EMO[m[0].trim()]);
      if (!n) continue;
      t.data = t.data.slice(m[0].length);
      const sp = document.createElement('span'); sp.className = 'tgl'; sp.innerHTML = icon(n); b.insertBefore(sp, t);
    }
    // as abas grandes do Templo e do Banco: o emoji fica num quadrinho próprio
    for (const ti of root.querySelectorAll('.bk3-tab .bk3-ti:not(.gl), .bk3-top .bk3-pi:not(.gl)')) {
      const l = ti.parentNode.querySelector('.bk3-tl b, .bk3-pt b'), n = l && tabGlyph(tabLabel(l.textContent));
      if (n) { ti.innerHTML = icon(n); ti.classList.add('gl'); }
    }
  },
  nav(act, k) { const n = NAV_ICON[act + ':' + k] || (act === 'cdnav' && k === 'cargo' && typeof RoyalCourt !== 'undefined' && RoyalCourt.C() ? OFFICE_ICON[RoyalCourt.C().office] : null); return n ? icon(n) : ''; },
  // os quatro cargos da corte do rei
  office(k) { const n = OFFICE_ICON[k]; return n ? icon(n) : ''; },
  ax(name) { const n = name && AX_ICON[name]; return n ? icon(n) : ''; },
  inv(name) { return icon(INV_ICON[name] || INV_ICON['']); },
  // as categorias do mapa (O que mostrar)
  cat(k) { const n = { shop: 'g_shopsign', power: 'g_portcullis', faith: 'g_lamp', travel: 'g_anchor', biz: 'g_acctbook', farm: 'g_wheat', mine: 'g_keyhouse', home: 'g_chimney', danger: 'g_claws' }[k]; return n ? icon(n) : ''; },
};
// o painel das janelas é sempre o mesmo: o que entra nele é pintado antes de a tela ser desenhada
(function watch() {
  const p = document.getElementById('panel');
  if (!p) { setTimeout(watch, 200); return; }
  new MutationObserver(() => NavIcons.paint(p)).observe(p, { childList: true, subtree: true });
  NavIcons.paint(p);
})();
