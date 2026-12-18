'use strict';
// Ajustes redesenhados (computador): o mesmo estilo do quadro do herói — painéis escuros com o fio dourado no alto,
// ícones em quadradinhos coloridos, escolhas em cartões e controles segmentados. Os botões e as chaves continuam os
// mesmos (data-act / data-set), só a cara muda.
//  ▶ Jogo: a sua jornada (retrato do herói, título, nível com a barra de XP, data, ouro e reinos), a partida
//    (continuar, salvar, exportar, sair) e a dificuldade em três cartões.
//  🖥️ Tela: idioma numa lista com bandeiras grandes, tamanho da interface e do minimapa em barras segmentadas,
//    o que aparece na tela em chaves, pessoas nas ruas em cartões e a prévia da tela.
//  🔊 Som: a mesa de som (música e efeitos com barra, porcentagem e "ouvir"), silenciar tudo e os jeitos de ouvir
//    com as duas barrinhas de volume de cada um.
//  🎮 Controles: as teclas por assunto com teclas desenhadas e o mouse numa faixa.
const AX = {
  // o ícone desenhado pelo nome (js/navicons.js); sem desenho fica o emoji
  ic(e, c, name) { const d = NavIcons.ax(name); return `<span class="ax-ic ${d ? 'gl' : ''}" style="--c:${c}">${d || e}</span>`; },
  box(cls, e, c, title, hint, inner) {
    return `<div class="aj-box ax-box ${cls}"><div class="ax-h">${this.ic(e, c, title)}<b>${title}</b>${hint ? `<small>${hint}</small>` : ''}</div><div class="ax-in">${inner}</div></div>`;
  },
  sw(s, key, e, c, label, sub) {
    return `<label class="aj-sw ax-sw">${this.ic(e, c, label)}<span class="ax-st"><b>${label}</b><small>${sub}</small></span><span class="switch"><input type="checkbox" data-set="${key}" ${s[key] ? 'checked' : ''}><span></span></span></label>`;
  },
  seg(key, list, cur) {
    return `<div class="ax-seg">${list.map(([v, t, sub]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-act="setopt" data-k="${key}" data-v="${v}"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;
  },
  cards(key, list, cur, act) {
    return `<div class="ax-cards">${list.map(([v, e, c, t, sub]) => `<button class="ax-card ${String(cur) === String(v) ? 'on' : ''}" style="--c:${c}" data-act="${act || 'setopt'}" data-k="${key}" data-v="${v}"><span class="ax-ce">${NavIcons.ax(key + ':' + v) || e}</span><b>${t}</b><small>${sub}</small>${String(cur) === String(v) ? '<i class="ax-ok">✓</i>' : ''}</button>`).join('')}</div>`;
  },
  // ---------------------------------------------------------------- ▶ Jogo
  jogo(s) {
    const esc = UI.esc.bind(UI), inf = Saves.info(G.slot), blocked = G.dungeon ? 'Dentro de cavernas não dá para salvar.' : G.siege ? 'Durante um cerco não dá para salvar.' : '';
    const when = inf && inf.savedAt ? new Date(inf.savedAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'nunca';
    const ruled = G.civs.filter(c => c.ruler === 'player').length, title = Game.playerTitle(), xp = U.clamp(P.xp / Game.xpNext() * 100, 0, 100);
    const fact = (e, c, v, l) => `<div class="ax-fact">${this.ic(e, c, l)}<span><b>${v}</b><small>${l}</small></span></div>`;
    const act = (cls, a, e, c, label, sub, dis) => `<button class="aj-act ax-act ${cls}" style="--c:${c}" data-act="${a}" ${dis ? 'disabled' : ''}><span class="ax-ae">${NavIcons.ax(label) || e}</span><span class="ax-at"><b>${label}</b><small>${sub}</small></span><i>›</i></button>`;
    const hero = `<div class="aj-box ax-box ax-hero"><div class="ax-hbg"></div>
      <div class="ax-por"><canvas class="ax-pc" width="120" height="120"></canvas><span class="ax-lv">Nível ${P.level}</span></div>
      <div class="aj-name ax-name">${esc(G.name)} ${esc(G.surname || '')}</div>
      <div class="ax-title">${title.king ? '👑 ' : ''}${esc(title.text)}</div>
      <div class="ax-xp"><div><i style="width:${xp}%"></i></div><small>${P.xp.toLocaleString('pt-BR')} / ${Game.xpNext().toLocaleString('pt-BR')} XP</small></div>
      <div class="ax-facts">${fact('📅', '120,150,255', Calendar.full(G.day), 'data no jogo')}${fact('🪙', '255,210,80', P.gold.toLocaleString('pt-BR'), 'Salin')}${fact('⭐', '255,170,70', Court.fame().toLocaleString('pt-BR'), 'fama')}${fact('👑', '236,110,220', ruled || '—', ruled === 1 ? 'reino' : 'reinos')}</div></div>`;
    const part = this.box('ax-part', '⚔️', '214,174,96', 'Partida', `espaço ${G.slot} · último salvamento: ${when}`, `<div class="ax-acts">
      ${act('go', 'close', '▶', '96,222,96', 'Continuar jogando', 'Voltar para a aventura')}
      ${act('', 'savenow', '💾', '112,128,255', 'Salvar agora', blocked || 'Grava o jogo neste espaço', blocked)}
      ${act('', 'export', '⬇️', '70,214,232', 'Exportar arquivo', 'Um .json para guardar ou levar', G.dungeon)}
      ${act('quit', 'quit', '🚪', '255,92,72', 'Sair para o menu', 'O que não foi salvo se perde')}</div>`);
    const diff = this.box('ax-diff', '⚖️', '255,170,70', 'Dificuldade', 'pode mudar a qualquer hora', this.cards('diff', Object.entries(DIFFICULTY).map(([k, d]) => [k, k === 'easy' ? '🌱' : k === 'hard' ? '💀' : '⚔️', k === 'easy' ? '96,222,96' : k === 'hard' ? '255,92,72' : '255,210,80', d.name, k === 'easy' ? 'Inimigos mais fracos e mais perdão nas quedas' : k === 'hard' ? 'Inimigos fortes: cada luta pesa' : 'O jogo como foi pensado']), G.diff));
    return `<div class="ax-cols" style="grid-template-columns:0.9fr 1.1fr">${hero}<div class="ax-col">${part}${diff}</div></div>`;
  },
  // ---------------------------------------------------------------- 🖥️ Tela e interface
  tela(s) {
    const SUB = { pt: 'Português do Brasil', en: 'Inglês', es: 'Espanhol' };
    const lang = this.box('aj-lang ax-lang', '🌐', '70,214,232', 'Idioma', 'o jogo recarrega no idioma escolhido', `<div class="ax-langs">${I18N_LANGS.map(l => `<button class="ax-lg ${I18N.lang === l.k ? 'on' : ''}" data-act="ajlang" data-v="${l.k}"><span class="ax-flag">${i18nFlag(l.k, 26)}</span><span class="ax-lt"><b data-noi18n>${l.name}</b><small>${SUB[l.k] || ''}</small></span>${I18N.lang === l.k ? '<i class="ax-ok">✓</i>' : ''}</button>`).join('')}</div>`);
    const scale = this.box('ax-scale', '🔍', '112,128,255', 'Tamanho da interface', 'Auto se ajusta à tela', this.seg('uiScale', [['auto', 'Auto'], [0.85, '85%'], [1, '100%'], [1.15, '115%'], [1.3, '130%']], s.uiScale)
      + `<div class="ax-sdemo"><div class="ax-sd" style="--z:${s.uiScale === 'auto' ? 1 : +s.uiScale}"><span class="ax-sdp">🛡️</span><span class="ax-sdb"><b>${UI.esc(G.name)}</b><i class="hp"></i><i class="st"></i><i class="hu"></i></span></div><small>amostra do quadro do herói neste tamanho</small></div>`);
    const mini = this.box('ax-mini', '🗺️', '96,222,96', 'Minimapa', 'clique nele para abrir o mapa', this.sw(s, 'minimap', '👁️', '96,222,96', 'Mostrar minimapa', 'no canto direito, abaixo do relógio')
      + this.seg('miniSize', [[140, '<i class="ax-sq" style="--s:9px"></i>Pequeno'], [180, '<i class="ax-sq" style="--s:12px"></i>Médio'], [230, '<i class="ax-sq" style="--s:15px"></i>Grande']], s.miniSize));
    const show = this.box('ax-show', '📋', '255,210,80', 'Na tela', '', this.sw(s, 'numbers', '🔢', '255,92,72', 'Números nas barras', 'vida, energia e fome') + this.sw(s, 'keysbar', '⌨️', '112,128,255', 'Barra de atalhos', 'as teclas no rodapé') + this.sw(s, 'ambience', '✨', '236,110,220', 'Efeitos de ambiente', 'fumaça, nuvens, reflexos e pássaros'));
    const street = this.box('ax-street', '👥', '255,170,70', 'Pessoas nas ruas', 'menos gente deixa o jogo mais leve', this.cards('streets', [['few', '🧍', '96,222,96', 'Poucas', '~20 por vila'], ['normal', '👥', '255,210,80', 'Normal', '~60 por vila'], ['all', '🏘️', '255,92,72', 'Todas', 'sem limite']], s.streets || 'normal'));
    const prev = this.box('ax-prev', '👀', '70,214,232', 'Prévia', 'como a tela fica', `<div class="sp-screen ax-screen"><div class="sp-hud">${[['hp', 100], ['en', 80], ['fo', 60]].map(([k, v]) => `<div class="sp-bar ${k}"><i style="width:${v}%"></i>${s.numbers ? `<em>${v}</em>` : ''}</div>`).join('')}</div>${s.minimap ? `<div class="sp-mini" style="--m:${s.miniSize / 230}"></div>` : ''}<div class="sp-hero"></div>${s.keysbar ? '<div class="sp-keys"><i></i><i></i><i></i><i></i><i></i></div>' : ''}</div>`);
    return `<div class="ax-cols" style="grid-template-columns:1fr 1fr 1fr"><div class="ax-col">${lang}${scale}</div><div class="ax-col">${mini}${street}</div><div class="ax-col">${show}${prev}</div></div>`;
  },
  // ---------------------------------------------------------------- 🔊 Som
  som(s) {
    const ch = (key, e, c, label, sub, test) => `<div class="aj-vol ax-ch" style="--c:${c}">${this.ic(e, c, label)}<span class="ax-cht"><b>${label}</b><small>${sub}</small></span>
      <span class="range-box ax-range"><input type="range" min="0" max="1" step="0.05" data-set="${key}" value="${+s[key]}" style="--v:${Math.round(+s[key] * 100)}%"><span class="rv">${Math.round(+s[key] * 100)}%</span></span>
      <button class="aj-test ax-test" data-act="ajtest" data-v="${test}" title="Ouvir">🔈 Ouvir</button></div>`;
    const pre = [['all', '🎶', '255,210,80', 'Tudo', 0.5, 0.7], ['music', '🎵', '112,128,255', 'Só música', 0.6, 0], ['sfx', '🔔', '255,170,70', 'Só efeitos', 0, 0.8], ['calm', '🌙', '70,214,232', 'Baixinho', 0.2, 0.3]];
    const curPre = (pre.find(p => p[4] === +s.music && p[5] === +s.sfx) || [])[0];
    const mixer = this.box('aj-vols ax-mixer', '🎚️', '255,210,80', 'Mesa de som', 'todos os sons são criados pelo próprio jogo', ch('music', '🎵', '112,128,255', 'Música', 'flauta e alaúde, alegre e leve', 'music') + ch('sfx', '🔔', '255,170,70', 'Efeitos', 'passos, golpes, machado, fogueira, chuva...', 'sfx')
      + `<div class="ax-mute ${s.mute ? 'on' : ''}">${this.sw(s, 'mute', '🔇', '255,92,72', 'Silenciar tudo', s.mute ? 'o jogo está mudo agora' : 'desliga todo o áudio do jogo')}</div>`);
    const presets = this.box('aj-pre ax-pre', '✨', '236,110,220', 'Jeitos de ouvir', 'um toque acerta os dois volumes', `<div class="ax-pres">${pre.map(([k, e, c, t, m, f]) => `<button class="aj-opt ax-preset ${curPre === k && !s.mute ? 'on' : ''}" style="--c:${c}" data-act="ajpre" data-m="${m}" data-f="${f}"><span class="ax-ce">${NavIcons.ax(t) || e}</span><b>${t}</b>
      <span class="ax-eq"><span><i style="height:${Math.max(4, m * 100)}%"></i><small>música</small></span><span><i style="height:${Math.max(4, f * 100)}%"></i><small>efeitos</small></span></span></button>`).join('')}</div>`);
    return `<div class="ax-cols" style="grid-template-columns:1.25fr 1fr">${mixer}${presets}</div>`;
  },
  // ---------------------------------------------------------------- 🎮 Controles
  controles(s) {
    const esc = UI.esc.bind(UI);
    const KG = [['🚶', '96,222,96', 'Andar', ['up', 'down', 'left', 'right', 'run']], ['⚔️', '255,92,72', 'Lutar', ['attack', 'heavy', 'block', 'dodge', 'siege']],
      ['✋', '255,210,80', 'Fazer', ['interact', 'eat', 'tool', 'dig', 'ride', 'orders']], ['🪟', '112,128,255', 'Janelas', ['inventory', 'craft', 'build', 'kingdom', 'map', 'diary']]];
    const short = { interact: 'Interagir', heavy: 'Golpe forte (segurar)', siege: 'Aríete ou catapulta', eat: 'Comer', dig: 'Pá: cavar ou aterrar' };
    const row = a => { const k = KEY_ACTIONS.find(x => x[0] === a); if (!k) return ''; return `<button class="aj-key ax-key ${Keys.waiting === a ? 'wait' : ''}" data-act="keybind" data-a="${a}" title="${esc(k[1])}"><span>${short[a] || k[1]}</span><kbd>${Keys.waiting === a ? 'aperte…' : esc(Keys.name(Keys.get(a)))}</kbd></button>`; };
    const mouse = [['🖱️', '255,210,80', 'Clique esquerdo', 'atacar e coletar'], ['🛡️', '112,128,255', 'Botão direito', 'bloquear'], ['🔍', '70,214,232', 'Roda', 'zoom'], ['💬', '96,222,96', 'Clicar em alguém', 'conversar'], ['⎋', '255,92,72', 'Esc', 'fechar e pausar'], ['⬆️', '236,110,220', 'Setas', 'também andam']];
    const groups = KG.map(([e, c, t, list]) => this.box('aj-kg ax-kg', e, c, t, '', `<div class="aj-klist ax-klist">${list.map(row).join('')}</div>`)).join('');
    const ms = `<div class="aj-box ax-box ax-mouse"><div class="ax-h">${this.ic('🖱️', '214,174,96', 'Mouse')}<b>Mouse</b><small>${Keys.waiting ? 'aperte a tecla nova (Esc cancela)' : 'clique numa ação acima e aperte a tecla nova'}</small></div>
      <div class="ax-mrow">${mouse.map(([e, c, t, d]) => `<div class="ax-m">${this.ic(e, c, t)}<span><b>${t}</b><small>${d}</small></span></div>`).join('')}
      <button class="aj-reset ax-reset" data-act="keyreset" ${Object.keys(G.settings.keymap || {}).length ? '' : 'disabled'}>↺ Teclas padrão</button></div></div>`;
    return `<div class="ax-keys"><div class="ax-cols" style="grid-template-columns:repeat(4,1fr)">${groups}</div>${ms}</div>`;
  },
  draw(root) {
    const cv = root && root.querySelector('canvas.ax-pc'); if (!cv) return;
    const g = cv.getContext('2d'), k = cv.width / 60; g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    drawHuman(g, cv.width / 2, cv.height + 30 * k, Object.assign({}, playerLook(), { scale: 2.1 * k, dir: 1, moving: false, swing: 0, aim: 0, weapon: null, tool: null, shield: null, rod: false, hurt: false }));
  },
};

{
  const sm0 = UI.showSettingsM.bind(UI);
  UI.showSettingsM = function () {
    if (document.body.classList.contains('small')) return sm0();
    const S = this.sel, s = G.settings, tab = S.stab;
    const head = { jogo: ['▶', 'Jogo', 'Continuar, salvar e a dificuldade da partida'], tela: ['🖥️', 'Tela e interface', 'Idioma, tamanho, minimapa e o que aparece na tela'], som: ['🔊', 'Som', 'Música e efeitos'], controles: ['🎮', 'Controles', 'Clique numa ação e aperte a tecla nova (Esc cancela)'] }[tab];
    if (!head) return sm0();
    const page = this.pageHead(...head) + `<div class="card aj ax ax-${tab} kalone">${AX[tab](s)}</div>`;
    const groups = [[null, [['jogo', '▶', 'Jogo'], ['tela', '🖥️', 'Tela e interface'], ['som', '🔊', 'Som'], ['controles', '🎮', 'Controles']]]];
    this.open('Ajustes', `<div class="iconnav st">${this.navHtml(groups, tab, 'stab', `<div class="kpg">${page}</div>`)}</div>`, 'showSettings', [], 'Jogo, tela, som e controles');
    this.fitReino('s:' + tab, 'set/' + tab);
    AX.draw(this.panel);
  };
  // a barra de volume pinta até onde o valor chegou enquanto você arrasta
  document.addEventListener('input', e => { const el = e.target; if (el && el.matches && el.matches('.ax-range input[type=range]')) el.style.setProperty('--v', Math.round(el.value * 100) + '%'); });
}
