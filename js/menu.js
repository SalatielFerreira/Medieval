'use strict';
// Menu principal: fundo animado com o tema do jogo e criação do herói.

// computador: altura máxima da janela do menu inicial (novo jogo e jogos salvos cobrem a tela toda)
const MENU_DESK_MQ = '(min-width: 1101px)', MENU_DESK_H = 520;
const SKIN_TONES = ['#f5d3ae', '#f0c896', '#d9a676', '#b07a4c', '#7a4e2e'];
const HAIR_STYLES = [['short', 'Curto'], ['long', 'Longo'], ['wavy', 'Longo ondulado'], ['shoulder', 'Médio'], ['bob', 'Chanel'], ['pixie', 'Joãozinho'], ['sidepart', 'Repartido de lado'],
  ['ponytail', 'Rabo de cavalo'], ['tied', 'Rabo baixo'], ['pigtails', 'Maria-chiquinha'], ['braids', 'Tranças'], ['crownbraid', 'Trança coroa'], ['bun', 'Coque'], ['topknot', 'Coque no alto'],
  ['sidebraid', 'Trança lateral'], ['curly', 'Cacheado'], ['ringlets', 'Cachos longos'], ['afro', 'Black power'], ['dreads', 'Dreadlocks'], ['spiky', 'Espetado'], ['undercut', 'Raspado dos lados'],
  ['viking', 'Raspado com trança'], ['mohawk', 'Moicano'], ['monk', 'Tonsura de monge'], ['bald', 'Careca']];
const BEARD_STYLES = [['none', 'Sem barba'], ['stubble', 'Por fazer'], ['short', 'Curta'], ['full', 'Cheia'], ['long', 'Longa'], ['bushy', 'Lenhador'], ['forked', 'Bifurcada'], ['braided', 'Trançada'],
  ['mustache', 'Bigode'], ['handlebar', 'Bigode guidão'], ['goatee', 'Cavanhaque'], ['vandyke', 'Pera'], ['anchor', 'Âncora'], ['chinstrap', 'Contorno'], ['mutton', 'Costeletas']];
// a heroína escolhe a maquiagem no lugar da barba (o desenho de cada uma fica em MAKEUP_LOOK, js/entities.js)
const MAKEUP_STYLES = [['none', 'Natural'], ['rouge', 'Batom vermelho'], ['rose', 'Rosado suave'], ['smoky', 'Olhos esfumados'], ['cat', 'Delineado gatinho'],
  ['wine', 'Lábios vinho'], ['gold', 'Dourada'], ['flush', 'Bochechas coradas'], ['mark', 'Pinta de beleza'], ['woad', 'Pintura de guerra']];
const MENU_LOOKS = { hairStyle: HAIR_STYLES, beardStyle: BEARD_STYLES, makeup: MAKEUP_STYLES };
const TUNIC_COLORS = ['#3d6b8f', '#8f3d5e', '#4a7a3a', '#8e1f2a', '#6a4a8a', '#a8791a', '#5a5a62', '#2a4a6a', '#e0d4b8', '#c8642a'];
const PANTS_COLORS = ['#4a3a2a', '#2a2a30', '#3a4a2a', '#5a2a2a', '#6b5a45', '#2a3a5a', '#8a7a5a', '#4a2a4a', '#2a4a4a', '#a89880'];
// ícones das janelas do menu (traço na cor do texto, 24×24)
const MENU_ICONS = {
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="M14.5 6.5 18 3h3v3l-3.5 3.5"/><path d="m5 14 4 4"/><path d="m7 17-3 3"/><path d="m3 19 2 2"/>',
  scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  go: '<path d="m9 18 6-6-6-6"/>',
  crown: '<path d="m2.5 7 4.5 10h10l4.5-10-5.5 4L12 4l-4 7z"/><path d="M6.5 20.5h11"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1.2" fill="currentColor"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.6-.7 1.6-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.7 1.7-1.7h2c3 0 5.5-2.5 5.5-5.6C22 6 17.5 2 12 2z"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
  sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
  skull: '<circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><path d="M8 20v2h8v-2"/><path d="M16 20a2 2 0 0 0 1.6-3.2 8 8 0 1 0-11.2 0A2 2 0 0 0 8 20"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
};
const mxi = (k, cls) => `<svg class="mx-i ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MENU_ICONS[k] || ''}</svg>`;

const Menu = {
  hero: { name: 'Aventureiro', sex: 'm', age: 22, hair: HAIR_COLORS.castanho, skin: '#f0c896', hairStyle: 'short', beardStyle: 'short', makeup: 'none', tunic: '#3d6b8f', pants: '#4a3a2a', diff: 'normal' },
  running: false,

  show() {
    G.state = 'menu';
    Sound.music('menu');
    const m = document.getElementById('menu');
    m.classList.remove('hidden');
    if (!this.built) this.build();
    this.mainCard();
    if (!this.running) { this.running = true; this.t0 = performance.now(); requestAnimationFrame(t => this.loop(t)); }
    this.checkUpdate();
    clearInterval(this.updTimer);
    this.updTimer = setInterval(() => { if (G.state === 'menu') this.checkUpdate(); }, 60000);
  },
  hide() {
    document.getElementById('menu').classList.add('hidden');
    this.running = false;
    clearInterval(this.updTimer);
  },
  build() {
    const m = document.getElementById('menu');
    m.innerHTML = `<canvas id="menuBg"></canvas>
      <div class="menu-wrap" id="menuWrap">
        <div class="menu-title"><h1>MED<span class="mt-i">I</span>EVAL</h1><div class="mt-line"></div><h4>O Último Reino</h4></div>
        <div class="menu-card" id="menuCard"></div>
      </div>
      <div class="upd-modal hidden" id="updModal"></div>`;
    I18N.mount(m);
    m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) this.act(b.dataset.m, b.dataset); });
    m.addEventListener('input', e => {
      if (e.target.id === 'heroName') { this.hero.name = e.target.value; this.nameTag(); }
      if (e.target.id === 'heroSurname') { this.hero.surname = e.target.value; this.nameTag(); }
      if (e.target.id === 'heroAge') {
        this.hero.age = +e.target.value; document.getElementById('ageVal').textContent = this.hero.age + ' anos'; this.ageNote();
        e.target.style.setProperty('--p', ((this.hero.age - 16) / 64 * 100).toFixed(1) + '%'); // trilho dourado até o botão
      }
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && G.state === 'menu') this.checkUpdate(); });
    window.addEventListener('resize', () => { if (G.state === 'menu') this.fit(); });
    // o fundo anda um pouco com o mouse (paralaxe)
    this.px = 0; this.py = 0; this.sx = 0; this.sy = 0;
    window.addEventListener('pointermove', e => { this.px = e.clientX / window.innerWidth * 2 - 1; this.py = e.clientY / window.innerHeight * 2 - 1; }, { passive: true });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.bg = document.getElementById('menuBg');
    // estrelas e montanhas fixas
    const r = U.mulberry32(777);
    this.stars = Array.from({ length: 160 }, () => ({ x: r(), y: r() * 0.45, s: r() * 1.6 + 0.4, p: r() * 6 }));
    const ridge = (n, amp, base, seed) => { const nz = U.makeNoise(seed); return Array.from({ length: n + 1 }, (_, i) => base - U.fbm(nz, i / 9, 0.5, 4) * amp); };
    this.far2 = ridge(90, 0.2, 0.74, 5); // a cordilheira mais distante, clara de névoa
    this.far = ridge(120, 0.26, 0.8, 11);
    this.mid = ridge(120, 0.1, 0.9, 23);
    this.trees = Array.from({ length: 70 }, () => ({ x: r(), h: 0.03 + r() * 0.04 }));
    this.birds = Array.from({ length: 6 }, () => ({ x: r(), y: 0.15 + r() * 0.2, v: 0.008 + r() * 0.01, p: r() * 6 }));
    this.clouds = Array.from({ length: 6 }, (_, i) => ({ x: r(), y: 0.12 + i * 0.055 + r() * 0.04, w: 0.16 + r() * 0.16, v: 0.004 + r() * 0.006, s: Math.floor(r() * 1e6) }));
    this.flies = Array.from({ length: 28 }, () => ({ x: r(), y: 0.84 + r() * 0.13, p: r() * 6, v: 0.4 + r() * 0.8 }));
    this.shoot = null; this.nextShoot = 4;
    this.embers = [];
    this.built = true;
  },
  // o tamanho da janela vem da tela: é medido quando ela abre (ou a tela muda) e fica fixo enquanto se mexe nela;
  // redesenhar o conteúdo (trocar o sexo, apagar um jogo...) não muda o tamanho, o conteúdo se ajusta por dentro
  setCard(html, kind) {
    this.card = kind;
    const card = document.getElementById('menuCard'), wrap = document.getElementById('menuWrap');
    const fx = this.fixed, same = fx && fx.kind === kind && fx.vw === window.innerWidth && fx.vh === window.innerHeight;
    card.className = 'menu-card mc-' + kind;
    wrap.className = 'menu-wrap ' + (kind === 'main' ? '' : 'compact');
    card.innerHTML = html;
    if (same) { card.style.height = fx.h + 'px'; card.style.marginBottom = fx.mb || ''; card.style.zoom = fx.z < 0.999 ? fx.z.toFixed(3) : ''; this.fit(); return; }
    this.fixed = null;
    card.style.zoom = ''; card.style.height = ''; card.style.marginBottom = '';
    this.fit();
  },
  // nunca rolar: se a tela for pequena demais, a janela inteira é reduzida para caber
  fit() {
    const card = document.getElementById('menuCard'), wrap = document.getElementById('menuWrap');
    if (!card) return;
    const measure = () => {
      const kind = (card.className.match(/mc-(\w+)/) || [])[1];
      card.style.zoom = ''; card.style.height = '';
      card.classList.add('measuring');
      const title = wrap.querySelector('.menu-title');
      const ws = getComputedStyle(wrap), gap = parseFloat(ws.rowGap) || 0, pad = (parseFloat(ws.paddingTop) || 0) + (parseFloat(ws.paddingBottom) || 0);
      // título ao lado do cartão (menu inicial em toda tela deitada: layout fixo) ou em cima dele (celular em pé,
      // novo jogo e jogos salvos)
      const side = getComputedStyle(wrap).flexDirection === 'row', tr = title ? title.getBoundingClientRect() : { width: 0, height: 0 };
      // novo jogo e jogos salvos: a janela cobre a tela toda (o título some), em qualquer tela
      const full = kind !== 'main', padX = (parseFloat(ws.paddingLeft) || 0) + (parseFloat(ws.paddingRight) || 0);
      const mt = parseFloat(getComputedStyle(card).marginTop) || 0; // espaço do medalhão em cima da janela inicial
      const avail = window.innerHeight - (side || full ? 0 : tr.height + gap) - pad - mt - (full ? 0 : 4);
      const availW = full ? window.innerWidth - padX : window.innerWidth - 24 - (side ? tr.width + (parseFloat(ws.columnGap) || 0) : 0);
      const r = card.getBoundingClientRect();
      card.classList.remove('measuring');
      if (r.height < 20 || r.width < 20) return; // menu ainda escondido: mede de novo quando aparecer
      // mesma janela na mesma tela: pode crescer (ex.: as fontes terminaram de carregar), nunca encolher
      const prev = this.fixed && this.fixed.kind === kind && this.fixed.vw === window.innerWidth && this.fixed.vh === window.innerHeight ? this.fixed.h : 0;
      const nat = Math.max(r.height, prev);
      // computador: menu inicial na altura do próprio conteúdo (sem buraco quando não há jogo para continuar),
      // reduzido se passar de MENU_DESK_H
      const desk = matchMedia(MENU_DESK_MQ).matches, deskH = Math.min(avail, MENU_DESK_H);
      const own = desk && kind === 'main';
      const z = Math.max(0.3, Math.min(1, (own ? deskH : avail) / nat, availW / r.width));
      if (z < 0.999) card.style.zoom = z.toFixed(3);
      // novo jogo e jogos salvos ocupam toda a altura da tela; o menu inicial fica na altura do conteúdo
      const h = full ? Math.max(nat, avail / z) : nat;
      // título em cima: o espaço que sobra fica embaixo da janela e o título continua no mesmo lugar das outras telas;
      // título ao lado: nada embaixo, a janela fica centrada na altura, alinhada com o título
      card.style.marginBottom = own && !side ? Math.max(0, deskH / z - nat) + 'px' : '';
      // guarda o tamanho: daqui em diante a janela não muda mais enquanto a tela for a mesma
      card.style.height = h + 'px';
      this.fixed = { kind, vw: window.innerWidth, vh: window.innerHeight, h, z, mb: card.style.marginBottom };
    };
    requestAnimationFrame(measure);
    clearTimeout(this.fitT); this.fitT = setTimeout(measure, 350);
    if (document.fonts && !this.fontHook) { this.fontHook = true; document.fonts.ready.then(() => this.fit()); }
  },
  // cabeçalho de Novo jogo e Jogos salvos: medalhão ⚜, título dourado, subtítulo e, à direita, o que vier em `right`
  head(title, sub, right) {
    return `<div class="mx-head"><div class="mx-ht"><span class="mx-orn" aria-hidden="true">⚜</span><div><h2>${title}</h2><p>${sub}</p></div></div>${right ? `<div class="mx-hr">${right}</div>` : ''}</div>`;
  },
  // as cores de cada parte do herói, com um nome curto para o seletor
  colorList(key) {
    const num = (arr, w) => arr.map((c, i) => [c, `${w} ${i + 1}`]);
    if (key === 'hair') return Object.entries(HAIR_COLORS).map(([n, c]) => [c, n]).concat([['#e8e4dc', 'branco']]);
    if (key === 'skin') return num(SKIN_TONES, 'tom');
    return num(key === 'tunic' ? TUNIC_COLORS : PANTS_COLORS, 'cor');
  },
  versionText() { const v = window.GAME_VERSION || 'local'; return v === 'local' ? 'versão local' : 'versão ' + v; },

  // ------------------------------------------------------------ cartões
  // janela inicial: medalhão ⚜ preso na borda de cima, a frase e os três caminhos em cartões (o principal em ouro)
  mainCard() {
    const info = Saves.list().filter(x => x && !x.old).sort((a, b) => b.savedAt - a.savedAt)[0] || null, used = Saves.list().filter(Boolean).length;
    const opt = (m, ic, title, sub, cls, extra) => `<button class="mx-opt ${cls || ''}" data-m="${m}" ${extra || ''}><span class="mx-ic">${mxi(ic)}</span><span class="mx-tx"><b>${title}</b><small>${sub}</small></span><span class="mx-go">${mxi('go')}</span></button>`;
    const cont = info ? `${UI.esc(info.name)}${info.age ? ` · ${info.age} anos` : ''} · ${Calendar.short(info.day)} · nível ${info.level || 1}` : '';
    this.setCard(`
      <div class="mx-crest" aria-hidden="true"><span>⚜</span></div>
      <div class="mx-lead"><h2>Sua história começa agora</h2><p>Explore e conquiste seu destino</p></div>
      <div class="mx-opts">
        ${info ? opt('load', 'play', 'Continuar a jornada', cont, 'pri', `data-n="${info.slot}"`) : ''}
        ${opt('create', 'swords', 'Novo jogo', 'Crie seu herói', info ? '' : 'pri')}
        ${opt('slots', 'scroll', 'Jogos salvos', used ? `${used} de ${Saves.SLOTS} espaços em uso` : 'Carregar dados')}
      </div>
      <div class="mc-foot mx-foot"><span>${this.versionText()}</span><button class="mc-install hidden" id="mcInstall" data-m="install">${icon('plus')}<span>Instalar o jogo</span></button></div>`, 'main');
    this.refreshInstall();
  },
  // app instalável: o botão aparece quando o navegador permite instalar (ou no iPhone/iPad, com as instruções)
  installed() { return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; },
  ios() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  refreshInstall() {
    const b = document.getElementById('mcInstall');
    if (b) b.classList.toggle('hidden', this.installed() || !(window.installPrompt || this.ios()));
  },
  install() {
    const p = window.installPrompt;
    if (p) { p.prompt(); p.userChoice.then(() => { window.installPrompt = null; this.refreshInstall(); }).catch(() => {}); return; }
    Dialog.alert({ icon: '📲', title: 'Instalar o jogo', text: 'No Safari, toque em Compartilhar (o quadrado com a seta para cima) e depois em "Adicionar à Tela de Início". O MEDIEVAL vira um app na sua tela.' });
  },
  // jogos salvos: os três espaços lado a lado, cada um num cartão (o herói, os números da jornada e as ações);
  // o mais recente ganha o selo; espaço vazio oferece começar um jogo novo ali ou importar um arquivo
  slotsCard() {
    const fmt = t => t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    const list = Saves.list(), used = list.filter(Boolean).length, ROM = ['I', 'II', 'III', 'IV', 'V'];
    const latest = list.filter(Boolean).sort((a, b) => b.savedAt - a.savedAt)[0];
    const cards = list.map((inf, i) => {
      const n = i + 1, top = `<div class="mx-sl-top"><span class="mx-sn">${ROM[i] || n}</span><span class="mx-sl-lb">Espaço ${n}</span>${inf && inf === latest && used > 1 ? '<span class="mx-tag">Mais recente</span>' : ''}</div>`;
      const imp = `<button class="mx-tool" data-m="import" data-n="${n}" title="Importar um arquivo .json para o espaço ${n}">${mxi('upload')}<span>Importar</span></button>`;
      if (!inf) return `<div class="mx-slot empty">${top}
        <div class="mx-empty"><span class="mx-plus">${mxi('plus')}</span><b>Espaço livre</b><small>Comece uma nova história aqui ou traga um jogo de um arquivo</small></div>
        <div class="mx-sl-acts"><button class="mx-btn pri" data-m="newin" data-n="${n}">${mxi('swords')}Novo jogo aqui</button><div class="mx-sl-tools">${imp}</div></div></div>`;
      const kb = Saves.size(n);
      if (inf.old) return `<div class="mx-slot old">${top.replace('</div>', '<span class="mx-tag old">Versão antiga</span></div>')}
        <div class="mx-sl-hero"><div class="mx-av">${UI.esc((inf.name || '?').trim().charAt(0).toUpperCase())}</div><div class="mx-sl-who"><b>${UI.esc(inf.name)}</b><small>${inf.sex === 'f' ? 'Heroína' : 'Herói'} · ${inf.age} anos</small></div></div>
        <div class="mx-old">${mxi('scroll')}<span>Salvo antes dos três continentes: este mundo não existe mais e o jogo não abre. Apague para liberar o espaço ou comece um jogo novo aqui.</span></div>
        <div class="mx-sl-acts"><button class="mx-btn pri" data-m="newin" data-n="${n}">${mxi('swords')}Novo jogo aqui</button>
          <div class="mx-sl-tools"><button class="mx-tool" data-m="export" data-n="${n}" title="Baixar o jogo num arquivo .json">${mxi('download')}<span>Exportar</span></button><button class="mx-tool del" data-m="del" data-n="${n}" title="Apagar este jogo salvo" aria-label="Apagar">${mxi('trash')}<span>Apagar</span></button></div></div></div>`;
      return `<div class="mx-slot ${inf === latest ? 'last' : ''}">${top}
        <div class="mx-sl-hero"><div class="mx-av">${UI.esc((inf.name || '?').trim().charAt(0).toUpperCase())}</div><div class="mx-sl-who"><b>${UI.esc(inf.name)}</b><small>${inf.sex === 'f' ? 'Heroína' : 'Herói'} · ${inf.age} anos</small></div></div>
        <div class="mx-chips"><span>${mxi('star')}Nível ${inf.level || 1}</span><span>${mxi('clock')}${Calendar.short(inf.day)}</span>${inf.ruled ? `<span>${mxi('crown')}${inf.ruled} ${inf.ruled === 1 ? 'reino' : 'reinos'}</span>` : ''}</div>
        <div class="mx-sl-meta">Salvo em ${fmt(inf.savedAt)}${kb ? ` · ${kb} KB` : ''}</div>
        <div class="mx-sl-acts"><button class="mx-btn pri" data-m="load" data-n="${n}">${mxi('play')}Carregar</button>
          <div class="mx-sl-tools"><button class="mx-tool" data-m="export" data-n="${n}" title="Baixar o jogo num arquivo .json">${mxi('download')}<span>Exportar</span></button>${imp}<button class="mx-tool del" data-m="del" data-n="${n}" title="Apagar este jogo salvo" aria-label="Apagar">${mxi('trash')}<span>Apagar</span></button></div></div></div>`;
    }).join('');
    this.setCard(`${this.head('Jogos salvos', 'Continue de onde parou', `<span class="mx-count">${mxi('save')}${used} de ${list.length} em uso</span>`)}
      <div class="mx-slots">${cards}</div>
      <div class="mx-bar"><button class="mx-btn" data-m="back">${mxi('back')}Voltar</button>
        <p class="mx-tip">${mxi('download')}Exportar baixa um arquivo .json para guardar ou levar a outro computador · ${mxi('upload')}Importar coloca o arquivo no espaço · Dormir em casa salva sozinho</p></div>`, 'slots');
  },
  // criar herói: o herói num palco iluminado à esquerda, Identidade no meio e Aparência à direita; as cores são
  // bolinhas (um clique escolhe), penteado e barba passam com ‹ ›; "Surpreenda-me" sorteia a aparência e o sobrenome
  createCard() {
    const h = this.hero, female = h.sex === 'f';
    if (h.surname === undefined) h.surname = U.pick(SURNAMES);
    if (h.name === 'Aventureiro') h.name = I18N.t('Aventureiro'); // o nome sugerido no idioma do jogo
    const field = (label, body, extra, id) => `<div class="mx-f"${id ? ` id="${id}"` : ''}><div class="mx-fl"><span>${label}</span>${extra || ''}</div>${body}</div>`;
    // cores: bolinhas no computador (um clique escolhe); no celular e no tablet, ‹ ● nome › com botões do tamanho do dedo
    // (o CSS mostra um ou o outro: padrão de toque de 40px em body.small/body.touchui)
    const sws = key => {
      const list = this.colorList(key), cur = list.find(c => c[0] === h[key]) || list[0];
      return `<div class="mx-sws">${list.map(([c, n]) => `<button class="mx-sw ${c === h[key] ? 'on' : ''}" data-m="cset" data-k="${key}" data-v="${c}" style="--c:${c}" title="${n}" aria-label="${n}"></button>`).join('')}</div>
        <div class="mx-cyc mx-ccyc"><button data-m="ccyc" data-k="${key}" data-d="-1" aria-label="Cor anterior">${mxi('back')}</button><span class="mx-cdot"><i id="cd_${key}" style="background:${cur[0]}"></i><b id="cl_${key}">${cur[1]}</b></span><small></small><button data-m="ccyc" data-k="${key}" data-d="1" aria-label="Próxima cor">${mxi('go')}</button></div>`;
    };
    const cyc = (key, list) => {
      const i = Math.max(0, list.findIndex(x => x[0] === h[key]));
      return `<div class="mx-cyc"><button data-m="cyc" data-k="${key}" data-d="-1" aria-label="Anterior">${mxi('back')}</button><b id="pk_${key}">${list[i][1]}</b><small id="pn_${key}">${i + 1}/${list.length}</small><button data-m="cyc" data-k="${key}" data-d="1" aria-label="Próximo">${mxi('go')}</button></div>`;
    };
    const hairName = (this.colorList('hair').find(c => c[0] === h.hair) || ['', ''])[1];
    const slot = h.slot || Saves.firstFree() || 1, DIFF_IC = { easy: 'leaf', normal: 'sword', hard: 'skull' };
    this.setCard(`
      ${this.head('Crie seu herói', 'Quem vai escrever esta história?', `<button class="mx-btn ghost" data-m="rlook" title="Sorteia cabelo, barba, pele, roupa e sobrenome">${mxi('dice')}Surpreenda-me</button>`)}
      <div class="mx-cr">
        <div class="mx-stage">
          <div class="mx-stage-c"><canvas id="heroPrev" width="300" height="360"></canvas></div>
          <div class="mx-plate"><b id="heroTag"></b><small id="ageNote"></small></div>
        </div>
        <div class="mx-pan">
          <div class="mx-ph">${mxi('user')}<span>Identidade</span></div>
          <div class="mx-names">
            ${field('Nome', `<input class="mx-in" id="heroName" maxlength="18" placeholder="Nome" value="${UI.esc(h.name)}">`)}
            ${field('Sobrenome da família', `<div class="mx-inb"><input class="mx-in" id="heroSurname" maxlength="16" placeholder="Sobrenome da família" value="${UI.esc(h.surname || '')}"><button class="mx-dice" data-m="rsur" title="Sortear um sobrenome" aria-label="Sortear um sobrenome">${mxi('dice')}</button></div>`)}
          </div>
          ${field('Sexo', `<div class="mx-seg"><button class="${female ? '' : 'on'}" data-m="set" data-k="sex" data-v="m"><i>♂</i>Masculino</button><button class="${female ? 'on' : ''}" data-m="set" data-k="sex" data-v="f"><i>♀</i>Feminino</button></div>`)}
          ${field('Idade', `<input class="mx-range" type="range" id="heroAge" min="16" max="80" value="${h.age}" style="--p:${((h.age - 16) / 64 * 100).toFixed(1)}%"><div class="mx-ticks"><span>16</span><span>30</span><span>45</span><span>60</span><span>80</span></div>`, `<b id="ageVal">${h.age} anos</b>`)}
          ${field('Dificuldade', `<div class="mx-seg">${Object.entries(DIFFICULTY).map(([k, d]) => `<button class="${h.diff === k ? 'on' : ''}" data-m="set" data-k="diff" data-v="${k}" title="${UI.esc(d.desc)}">${mxi(DIFF_IC[k] || 'sword')}${d.name}</button>`).join('')}</div>`)}
          ${field('Espaço de salvamento', `<div class="mx-seg slots">${Saves.list().map((inf, i) => `<button class="${slot === i + 1 ? 'on' : ''} ${inf ? 'occ' : ''}" data-m="set" data-k="slot" data-v="${i + 1}" title="${inf ? 'Ocupado: ' + UI.esc(inf.name) + ' (será substituído ao salvar)' : 'Vazio'}"><b>${i + 1}</b><small>${inf ? UI.esc(inf.name.split(' ')[0]) : 'livre'}</small></button>`).join('')}</div>`)}
        </div>
        <div class="mx-pan">
          <div class="mx-ph">${mxi('palette')}<span>Aparência</span></div>
          ${field('Cor do cabelo', sws('hair'), `<small id="cn_hair">${hairName}</small>`)}
          ${field('Penteado', cyc('hairStyle', HAIR_STYLES))}
          ${female ? field('Maquiagem', cyc('makeup', MAKEUP_STYLES), '', 'beardRow') : field('Barba', cyc('beardStyle', BEARD_STYLES), '', 'beardRow')}
          ${field('Tom de pele', sws('skin'))}
          ${field('Cor da túnica', sws('tunic'))}
          ${field('Cor da calça', sws('pants'))}
        </div>
      </div>
      <div class="mx-bar"><button class="mx-btn" data-m="back">${mxi('back')}Voltar</button><button class="mx-btn pri big" data-m="start">Começar a jornada${mxi('go')}</button></div>`, 'create');
    this.ageNote(); this.nameTag();
  },
  // onde o herói nasce: os três continentes lado a lado, cada um com o mapa do mundo (o dele aceso), o lema, a
  // descrição e os reinos dele; um clique escolhe
  isleMap(id) {
    // o contorno de cada continente: a elipse dele com a costa ondulada (baías e cabos), sempre o mesmo desenho
    const shape = d => { const pts = []; for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, w = 1 + 0.1 * Math.sin(3 * a + d.id * 1.7) + 0.06 * Math.sin(7 * a + d.id * 2.3) + 0.035 * Math.sin(13 * a + d.id), ex = Math.cos(a) * d.rx * 100 * w, ey = Math.sin(a) * d.ry * 100 * w;
      pts.push(`${(d.cx * 100 + ex * Math.cos(d.ang) - ey * Math.sin(d.ang)).toFixed(1)},${(d.cy * 100 + ex * Math.sin(d.ang) + ey * Math.cos(d.ang)).toFixed(1)}`); } return pts.join(' '); };
    const el = ISLES.map(d => `<polygon class="${d.id === id ? 'on' : ''}" points="${shape(d)}"/>`).join('');
    const ships = '<path class="mx-cn-route" d="M38 48 Q47 60 52 64 M52 40 Q62 34 66 32 M70 48 Q66 58 62 64"/>';
    return `<svg class="mx-cn-map" viewBox="0 0 100 100" aria-hidden="true">${ships}${el}</svg>`;
  },
  continentCard() {
    const h = this.hero, cur = h.isle || 1;
    const cards = ISLES.map(d => {
      const civs = CIV_DEFS.filter(c => c.isle === d.id);
      return `<button class="mx-cn ${d.id === cur ? 'on' : ''}" data-m="isle" data-v="${d.id}" aria-pressed="${d.id === cur}">
        <div class="mx-cn-top">${this.isleMap(d.id)}<span class="mx-cn-ic">${d.icon}</span>${d.id === cur ? `<span class="mx-tag">${mxi('star')}Sua terra</span>` : ''}</div>
        <div class="mx-cn-nm"><b>${UI.esc(d.name)}</b><i>${UI.esc(d.motto)}</i></div>
        <p class="mx-cn-ds">${UI.esc(d.desc)}</p>
        <div class="mx-cn-rl"><small>${civs.length} ${civs.length === 1 ? 'reino' : 'reinos'}</small>${civs.map(c => `<span style="--c:${c.color}"><i></i><b>${UI.esc(c.short)}</b><em>${UI.esc(c.ruler)}</em></span>`).join('')}</div>
      </button>`;
    }).join('');
    this.setCard(`${this.head('Onde você nasce?', 'Três continentes no mar aberto. Entre eles só se passa de navio: escolha a terra da sua cabana')}
      <div class="mx-cns">${cards}</div>
      <div class="mx-bar"><button class="mx-btn" data-m="cnBack">${mxi('back')}Voltar ao herói</button><p class="mx-tip">Os outros continentes ficam do outro lado do mar: dá para chegar lá de navio, saindo dos portos.</p><button class="mx-btn pri big" data-m="cnGo">Escolher o brasão${mxi('go')}</button></div>`, 'cont');
  },
  // o brasão da sua família: o escudo, a bandeira, as cores e o símbolo (vale para a casa toda no jogo)
  armsCard() {
    const h = this.hero;
    if (!h.arms || !h.arms.charge) h.arms = Arms.random(Math.floor(Math.random() * 1e6));
    this.setCard(`${this.head('Brasão da família', 'O escudo da Casa ' + UI.esc(h.surname || h.name) + ': aparece na sua casa, na lista das famílias e na ficha dos seus parentes')}
      <div class="mx-arms aed" id="menuArms"></div>
      <div class="mx-bar"><button class="mx-btn" data-m="armsBack">${mxi('back')}Voltar ao continente</button><p class="mx-tip">Dá para mudar depois, em Portfólio → Família.</p><button class="mx-btn pri big" data-m="armsGo">Começar a jornada${mxi('go')}</button></div>`, 'arms');
    ArmsEdit.mount(document.getElementById('menuArms'), h.arms, null, 'Casa ' + (h.surname || h.name));
  },
  nameTag() {
    const el = document.getElementById('heroTag');
    if (el) el.textContent = `${(this.hero.name || '').trim() || 'Sem nome'} ${(this.hero.surname || '').trim()}`;
  },
  ageNote() {
    const a = this.hero.age, el = document.getElementById('ageNote');
    if (!el) return;
    el.textContent = a < 25 ? 'Jovem e cheio de energia' : a < 40 ? 'No auge da vida' : a < 55 ? 'Os primeiros fios brancos aparecem' : a < 68 ? 'Cabelos grisalhos de experiência' : 'Cabelos brancos de um ancião';
  },

  // ------------------------------------------------------------ atualização (GitHub Pages)
  // procura sozinho (ao abrir, a cada minuto no menu e ao voltar para a aba) e avisa quando há versão nova
  checkUpdate() {
    const cur = window.GAME_VERSION || 'local';
    if (location.protocol === 'file:' || cur === 'local') return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
      if (j && j.version && j.version !== cur) this.showUpdate(j.version);
    }).catch(() => {});
  },
  showUpdate(v) {
    const el = document.getElementById('updModal');
    if (!el || this.dismissed === v) return;
    // no mesmo estilo das caixas de diálogo (js/dialog.js): medalhão, título, ornamento, as duas versões e os botões
    el.innerHTML = `<div class="dlg-box upd" role="dialog" aria-modal="true" aria-labelledby="updT"><div class="dlg-ic" aria-hidden="true">🔄</div>
      <h3 id="updT">Nova versão disponível!</h3>
      <div class="dlg-orn" aria-hidden="true"><span></span><i>⚜</i><span></span></div>
      <p>O jogo foi atualizado. Clique em <b>Atualizar o jogo</b> para carregar a versão nova, sem nada guardado do cache.</p>
      <div class="upd-vers"><span><small>Aberta</small>${UI.esc(window.GAME_VERSION)}</span><i aria-hidden="true">${mxi('go')}</i><span class="new"><small>Nova</small>${UI.esc(v)}</span></div>
      <p class="upd-safe">${mxi('save')}Seus jogos salvos continuam intactos.</p>
      <div class="dlg-btns"><button data-m="upddismiss" data-v="${UI.esc(v)}">Depois</button><button class="primary" data-m="updnow" data-v="${UI.esc(v)}">Atualizar o jogo</button></div></div>`;
    el.classList.remove('hidden');
  },
  // recarrega a página com a versão no endereço: o navegador busca tudo de novo
  updateNow(v) {
    try { if (window.caches) caches.keys().then(ks => ks.forEach(k => caches.delete(k))); } catch (e) { /* sem cache de service worker */ }
    location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash);
  },

  act(a, d) {
    if (a === 'create') this.createCard();
    else if (a === 'back') this.mainCard();
    else if (a === 'slots') this.slotsCard();
    else if (a === 'install') this.install();
    else if (a === 'langMenu') document.getElementById('langList').classList.toggle('hidden');
    else if (a === 'lang') I18N.set(d.v);
    else if (a === 'updnow') this.updateNow(d.v);
    else if (a === 'upddismiss') { if (d.v) this.dismissed = d.v; document.getElementById('updModal').classList.add('hidden'); }
    else if (a === 'export') Saves.exportSlot(+d.n);
    else if (a === 'del') Dialog.confirm({ icon: '🗑️', title: 'Apagar jogo salvo', text: `Apagar o jogo salvo do espaço ${d.n}? Isso não pode ser desfeito.`, ok: 'Apagar', danger: true }, () => { Saves.remove(+d.n); this.slotsCard(); });
    else if (a === 'import') {
      const go = () => Saves.importFile(+d.n, ok => { if (ok) this.slotsCard(); });
      if (Saves.info(+d.n)) Dialog.confirm({ icon: '⬆️', title: 'Importar jogo', text: `O espaço ${d.n} já tem um jogo. Substituir pelo arquivo importado?`, ok: 'Substituir', danger: true }, go);
      else go();
    }
    else if (a === 'load') {
      const n = +d.n, inf = Saves.info(n);
      if (inf && inf.old) { Dialog.alert({ icon: '🗺️', title: 'Jogo de uma versão antiga', text: Saves.OLD_MSG }); return; }
      this.hide();
      UI.loading('Carregando sua jornada...', async prog => { if (!(await Game.load(n, prog))) { this.show(); Dialog.alert({ icon: '⚠️', title: 'Não foi possível carregar', text: 'Este jogo salvo não pôde ser aberto.' }); } });
    }
    else if (a === 'set') {
      this.hero[d.k] = d.k === 'slot' ? +d.v : d.v;
      const card = document.getElementById('menuCard');
      for (const b of card.querySelectorAll(`[data-k="${d.k}"]`)) b.classList.toggle('on', b.dataset.v === d.v);
      if (d.k === 'sex') {
        if (d.v === 'f' && this.hero.tunic === '#3d6b8f') this.hero.tunic = '#8f3d5e';
        if (d.v === 'm' && this.hero.tunic === '#8f3d5e') this.hero.tunic = '#3d6b8f';
        if (d.v === 'f' && this.hero.hairStyle === 'short') this.hero.hairStyle = 'long';
        if (d.v === 'm' && this.hero.hairStyle === 'long') this.hero.hairStyle = 'short';
        this.createCard();
      }
    } else if (a === 'cset' || a === 'ccyc') { // cor: bolinha (escolhe na hora) ou ‹ › (passa para a próxima)
      const list = this.colorList(d.k);
      if (a === 'ccyc') { const i = Math.max(0, list.findIndex(c => c[0] === this.hero[d.k])); d = { k: d.k, v: list[(i + +d.d + list.length) % list.length][0] }; }
      this.hero[d.k] = d.v;
      for (const b of document.querySelectorAll(`#menuCard [data-m="cset"][data-k="${d.k}"]`)) b.classList.toggle('on', b.dataset.v === d.v);
      const name = (list.find(c => c[0] === d.v) || ['', ''])[1];
      const nm = document.getElementById('cn_' + d.k); if (nm) nm.textContent = name;
      const dot = document.getElementById('cd_' + d.k); if (dot) dot.style.background = d.v;
      const cl = document.getElementById('cl_' + d.k); if (cl) cl.textContent = name;
    } else if (a === 'cyc') {
      const list = MENU_LOOKS[d.k]; if (!list) return;
      const i = Math.max(0, list.findIndex(x => x[0] === this.hero[d.k])), j = (i + +d.d + list.length) % list.length;
      this.hero[d.k] = list[j][0];
      document.getElementById('pk_' + d.k).textContent = list[j][1];
      const pn = document.getElementById('pn_' + d.k); if (pn) pn.textContent = `${j + 1}/${list.length}`;
    } else if (a === 'rsur') { // sortear só o sobrenome
      this.hero.surname = U.pick(SURNAMES);
      const el = document.getElementById('heroSurname'); if (el) el.value = this.hero.surname;
      this.nameTag();
    } else if (a === 'rlook') { // Surpreenda-me: aparência e sobrenome sorteados (o nome, o sexo e a idade ficam)
      const h = this.hero, f = h.sex === 'f';
      h.hair = U.pick(this.colorList('hair').filter(c => c[1] !== 'branco' || h.age >= 55))[0];
      h.hairStyle = U.pick(HAIR_STYLES.filter(s => !f || !['bald', 'monk', 'mohawk', 'undercut'].includes(s[0])))[0];
      if (f) h.makeup = U.pick(MAKEUP_STYLES)[0]; else h.beardStyle = U.pick(BEARD_STYLES)[0];
      h.skin = U.pick(SKIN_TONES); h.tunic = U.pick(TUNIC_COLORS); h.pants = U.pick(PANTS_COLORS); h.surname = U.pick(SURNAMES);
      this.createCard();
    } else if (a === 'newin') { // jogos salvos → espaço vazio → "Novo jogo aqui"
      this.hero.slot = +d.n; this.createCard();
    } else if (a === 'start') {
      const name = (this.hero.name || '').trim();
      this.hero.surname = (this.hero.surname || '').trim().replace(/^./, c => c.toUpperCase());
      if (!name) { document.getElementById('heroName').focus(); return; }
      const slot = this.hero.slot || Saves.firstFree() || 1;
      if (Saves.info(slot) && !d.sure) {
        Dialog.confirm({ icon: '📜', title: 'Espaço ocupado', text: `O espaço ${slot} já tem um jogo salvo. Ele será substituído quando você salvar. Continuar?`, ok: 'Começar mesmo assim', danger: true }, () => this.act('start', { sure: true }));
        return;
      }
      this.hero.name = name; this.hero.slot = slot;
      this.continentCard(); // depois do herói, o continente onde ele nasce e o brasão da família; só então o jogo começa
    } else if (a === 'isle') { this.hero.isle = +d.v; this.continentCard(); }
    else if (a === 'cnBack') this.createCard();
    else if (a === 'cnGo') { this.hero.isle = this.hero.isle || 1; this.armsCard(); }
    else if (a === 'armsBack') this.continentCard();
    else if (a === 'armsGo') {
      this.hide();
      const h = this.hero, name = h.name, slot = h.slot;
      const hero = Object.assign({}, h, { name, slot, diff: h.diff, arms: Object.assign({}, h.arms), style: { hair: h.hairStyle, beard: h.sex === 'f' ? 'none' : h.beardStyle, makeup: h.sex === 'f' ? h.makeup || 'none' : 'none', tunic: h.tunic, pants: h.pants } });
      UI.loading('Gerando o mundo...', prog => Game.newGame(hero, prog));
    }
  },

  // ------------------------------------------------------------ animação
  loop(now) {
    if (!this.running) return;
    const t = (now - this.t0) / 1000;
    this.drawBg(t);
    const prev = document.getElementById('heroPrev');
    if (prev) this.drawHero(prev, t);
    requestAnimationFrame(n => this.loop(n));
  },
  // o herói num palco: facho de luz de cima, piso de pedra com aro dourado e faíscas subindo devagar
  drawHero(cv, t) {
    const g = cv.getContext('2d'), h = this.hero, W = cv.width, H = cv.height, fy = H - 46;
    g.clearRect(0, 0, W, H);
    // facho de luz
    const beam = g.createLinearGradient(0, 0, 0, fy);
    beam.addColorStop(0, 'rgba(255,214,140,0.0)'); beam.addColorStop(0.35, 'rgba(255,214,140,0.10)'); beam.addColorStop(1, 'rgba(255,200,120,0.26)');
    g.fillStyle = beam; g.beginPath(); g.moveTo(W * 0.38, 0); g.lineTo(W * 0.62, 0); g.lineTo(W * 0.86, fy); g.lineTo(W * 0.14, fy); g.closePath(); g.fill();
    // piso
    const fl = g.createRadialGradient(W / 2, fy, 4, W / 2, fy, W * 0.42);
    fl.addColorStop(0, 'rgba(255,205,130,0.55)'); fl.addColorStop(0.55, 'rgba(160,110,60,0.25)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fl; g.beginPath(); g.ellipse(W / 2, fy, W * 0.42, 22, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(242,196,90,0.75)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(W / 2, fy + 2, W * 0.3, 14, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(242,196,90,0.25)'; g.beginPath(); g.ellipse(W / 2, fy + 2, W * 0.36, 18, 0, 0, Math.PI * 2); g.stroke();
    // faíscas
    for (let k = 0; k < 14; k++) {
      const p = (t * (0.06 + (k % 5) * 0.012) + k * 0.137) % 1, x = W / 2 + Math.sin(k * 7.3 + t * 0.8) * W * 0.26, y = fy - p * fy * 0.9;
      g.globalAlpha = Math.sin(p * Math.PI) * 0.8; g.fillStyle = k % 3 ? '#ffd27a' : '#fff2c8'; g.fillRect(x, y, 2, 2);
    }
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    const female = h.sex === 'f';
    drawHuman(g, W / 2, fy + Math.sin(t * 2) * 1.5, {
      scale: 6, body: h.tunic, legs: h.pants, skin: h.skin,
      hair: People.hairAt(h.hair, h.age), hairStyle: h.hairStyle, beardStyle: female ? 'none' : h.beardStyle, makeup: female ? h.makeup : 'none', fem: female, skirt: female,
      dir: 1, moving: false, swing: 0, aim: 0, anim: t,
    });
  },

  // ------------------------------------------------------------ fundo
  // O que fica parado (céu, montanhas, castelos, florestas e chão) é pintado uma vez por tamanho de tela, em camadas;
  // a cada quadro só o que se mexe vai por cima: estrelas, estrela cadente, raios do sol, nuvens, pássaros, o brilho do
  // lago, as luzes e bandeiras dos castelos, névoa, tochas, brasas e vaga-lumes. As camadas andam um pouco com o mouse
  // (as de perto mais que as de longe), o que dá profundidade.
  layers(W, H) {
    const M = Math.round(Math.min(W, H) * 0.035) + 10; // folga da paralaxe em volta de cada camada
    const mk = paint => { const c = document.createElement('canvas'); c.width = W + M * 2; c.height = H + M * 2; const g = c.getContext('2d'); g.translate(M, M); paint(g); return c; };
    const S = Math.min(W, H), sunX = W * 0.5, sunY = H * 0.7;
    const ridge = (g, pts, top, bottom, x0 = -M, x1 = W + M) => {
      const yMin = Math.min(...pts) * H, gr = g.createLinearGradient(0, yMin, 0, H);
      gr.addColorStop(0, top); gr.addColorStop(1, bottom);
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, H + M);
      pts.forEach((v, i) => g.lineTo(x0 + i / (pts.length - 1) * (x1 - x0), v * H));
      g.lineTo(x1, H + M); g.fill();
    };
    const pine = (g, x, y, h, col) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(x, y - h);
      for (let k = 1; k <= 4; k++) { const yy = y - h + h * k / 4.4, w = h * (0.1 + k * 0.075); g.lineTo(x + w, yy); g.lineTo(x + w * 0.45, yy); }
      g.lineTo(x + h * 0.05, y); g.lineTo(x - h * 0.05, y);
      for (let k = 4; k >= 1; k--) { const yy = y - h + h * k / 4.4, w = h * (0.1 + k * 0.075); g.lineTo(x - w * 0.45, yy); g.lineTo(x - w, yy); }
      g.closePath(); g.fill();
    };
    const L = { W, H, M };
    // céu: crepúsculo do anil ao dourado, a faixa da via láctea, a lua crescente e o sol se pondo
    L.sky = mk(g => {
      const sky = g.createLinearGradient(0, 0, 0, H);
      [[0, '#05071a'], [0.2, '#11113a'], [0.38, '#33204f'], [0.52, '#743255'], [0.62, '#b9504c'], [0.7, '#e88444'], [0.78, '#fbbd66'], [1, '#fcd08a']].forEach(([s, c]) => sky.addColorStop(s, c));
      g.fillStyle = sky; g.fillRect(-M, -M, W + M * 2, H + M * 2);
      const r = U.mulberry32(99);
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 9; k++) { // via láctea: manchas suaves numa diagonal
        const p = k / 8, x = W * (0.02 + p * 0.98), y = H * (0.04 + p * 0.3) + (r() - 0.5) * H * 0.06, rad = S * (0.12 + r() * 0.1);
        const neb = g.createRadialGradient(x, y, 0, x, y, rad);
        neb.addColorStop(0, k % 2 ? 'rgba(150,110,220,0.10)' : 'rgba(220,140,200,0.07)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = neb; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let k = 0; k < 700; k++) { // poeira de estrelas da faixa
        const p = r(), x = W * p, y = H * (0.04 + p * 0.3) + (r() + r() - 1) * H * 0.09;
        g.globalAlpha = 0.15 + r() * 0.45; g.fillStyle = r() < 0.15 ? '#ffd9b0' : '#dfe4ff'; g.fillRect(x, y, r() < 0.9 ? 1 : 1.6, 1);
      }
      g.globalAlpha = 1;
      // sol: halo largo e o disco atrás das montanhas
      const halo = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, H * 0.5);
      halo.addColorStop(0, 'rgba(255,226,160,0.85)'); halo.addColorStop(0.1, 'rgba(255,190,110,0.55)'); halo.addColorStop(0.4, 'rgba(255,140,80,0.16)'); halo.addColorStop(1, 'rgba(255,120,80,0)');
      g.fillStyle = halo; g.fillRect(sunX - H * 0.5, sunY - H * 0.5, H, H);
      g.globalCompositeOperation = 'source-over';
      const disc = g.createRadialGradient(sunX, sunY - S * 0.02, 0, sunX, sunY, S * 0.075);
      disc.addColorStop(0, '#fff8de'); disc.addColorStop(0.7, '#ffd37a'); disc.addColorStop(1, 'rgba(255,190,100,0)');
      g.fillStyle = disc; g.beginPath(); g.arc(sunX, sunY, S * 0.075, 0, Math.PI * 2); g.fill();
      // lua crescente com halo (o recorte é feito numa tela à parte para não furar o céu)
      const mx = W * 0.17, my = H * 0.16, mr = S * 0.034;
      const mh = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5);
      mh.addColorStop(0, 'rgba(255,240,210,0.22)'); mh.addColorStop(1, 'rgba(255,240,210,0)');
      g.fillStyle = mh; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
      const mc = document.createElement('canvas'); mc.width = mc.height = Math.ceil(mr * 2 + 4);
      const m = mc.getContext('2d'), c0 = mc.width / 2;
      const mg = m.createRadialGradient(c0 - mr * 0.3, c0 - mr * 0.3, 0, c0, c0, mr);
      mg.addColorStop(0, '#fffaf0'); mg.addColorStop(1, '#f0dcb0');
      m.fillStyle = mg; m.beginPath(); m.arc(c0, c0, mr, 0, Math.PI * 2); m.fill();
      m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(c0 + mr * 0.55, c0 - mr * 0.25, mr * 0.92, 0, Math.PI * 2); m.fill();
      g.drawImage(mc, mx - c0, my - c0);
    });
    // longe: a cordilheira clara de névoa e as montanhas nevadas, com um castelo distante no alto
    L.far = mk(g => {
      ridge(g, this.far2, '#9a5a6e', '#6a3a5a');
      const haze = g.createLinearGradient(0, H * 0.5, 0, H * 0.8);
      haze.addColorStop(0, 'rgba(255,170,130,0)'); haze.addColorStop(1, 'rgba(255,170,130,0.28)');
      g.fillStyle = haze; g.fillRect(-M, H * 0.5, W + M * 2, H * 0.3);
      ridge(g, this.far, '#5e3258', '#2e1834');
      g.fillStyle = 'rgba(255,214,214,0.38)'; // neve nos picos, acesa pelo pôr do sol
      this.far.forEach((v, i) => {
        if (v > 0.66 || i % 2) return;
        const x = -M + i / (this.far.length - 1) * (W + M * 2), y = v * H, w = S * 0.018;
        g.beginPath(); g.moveTo(x - w, y + w * 1.3); g.lineTo(x, y); g.lineTo(x + w, y + w * 1.3); g.lineTo(x + w * 0.3, y + w * 0.9); g.lineTo(x - w * 0.2, y + w * 1.2); g.fill();
      });
      const i = Math.round(0.86 * (this.far.length - 1)), cx = -M + i / (this.far.length - 1) * (W + M * 2);
      this.drawCastle(g, cx, this.far[i] * H + 6, S / 2600, 0, 'body', '#2a1630');
    });
    // meio: colinas, pinheiros pequenos e os dois castelos (luzes e bandeiras são desenhadas ao vivo)
    L.mid = mk(g => {
      ridge(g, this.mid, '#2e1a2e', '#1a0d18');
      for (const tr of this.trees) {
        const x = -M + tr.x * (W + M * 2), i = Math.floor(tr.x * (this.mid.length - 1)), y = this.mid[i] * H + 4;
        pine(g, x, y, tr.h * H, '#170b15');
      }
      for (const c of this.castles(W, H)) this.drawCastle(g, c.x, c.y, c.s, 0, 'body', '#1a0d18');
    });
    // perto: o chão, a grama e os pinheiros grandes que emolduram os cantos
    L.near = mk(g => {
      g.fillStyle = '#0c060a'; g.beginPath(); g.moveTo(-M, H + M); g.lineTo(-M, H * 0.94); g.quadraticCurveTo(W * 0.5, H * 0.895, W + M, H * 0.95); g.lineTo(W + M, H + M); g.fill();
      const r = U.mulberry32(41);
      g.strokeStyle = '#0c060a'; g.lineWidth = 1.4;
      for (let x = -M; x < W + M; x += 4 + r() * 5) { // grama no alto do chão
        const q = (x + M) / (W + M * 2), yb = H * ((1 - q) * (1 - q) * 0.94 + 2 * q * (1 - q) * 0.895 + q * q * 0.95) + 2, hh = 4 + r() * 9; // na curva do chão
        g.beginPath(); g.moveTo(x, yb); g.lineTo(x + (r() - 0.5) * 5, yb - hh); g.stroke();
      }
      const ph = H * 0.5;
      for (const [x, k] of [[-0.02, 1], [0.035, 0.78], [0.075, 0.6], [0.93, 0.66], [0.97, 0.86], [1.02, 1.04]]) pine(g, W * x, H * 1.01, ph * k, '#0a0408');
    });
    // vinheta
    L.vig = (() => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const vg = g.createRadialGradient(W / 2, H * 0.55, S * 0.35, W / 2, H / 2, Math.max(W, H) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.62)');
      g.fillStyle = vg; g.fillRect(0, 0, W, H); return c;
    })();
    // nuvens: cada uma pronta numa imagem (topo frio, base acesa pelo sol)
    L.clouds = this.clouds.map(cl => {
      const w = Math.round(W * cl.w), h = Math.round(w * 0.34), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'), r = U.mulberry32(cl.s), lit = Math.min(1, cl.y / 0.42);
      g.filter = `blur(${Math.max(2, Math.round(w * 0.01))}px)`; // bordas macias
      for (let k = 0; k < 16; k++) { // os gomos ficam longe das bordas da imagem: nada sai cortado reto
        const x = w * (0.24 + r() * 0.52), y = h * (0.52 + (r() - 0.5) * 0.18), rx = w * (0.06 + r() * 0.1), ry = h * (0.1 + r() * 0.1);
        const gr = g.createLinearGradient(0, y - ry, 0, y + ry);
        gr.addColorStop(0, `rgba(${90 + lit * 40},${60 + lit * 20},${120 - lit * 20},0.5)`); gr.addColorStop(1, `rgba(255,${150 + lit * 40},${110 + lit * 20},${0.35 + lit * 0.25})`);
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
      }
      return c;
    });
    return L;
  },
  // onde ficam os castelos: o grande à esquerda, embaixo do título, e um menor à direita
  castles(W, H) {
    const S = Math.min(W, H);
    return [{ x: W * 0.2, y: H * 0.93, s: S / 860 }, { x: W * 0.9, y: H * 0.95, s: S / 1350 }];
  },
  drawBg(t) {
    const cv = this.bg, W = window.innerWidth, H = window.innerHeight;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (!this.L || this.L.W !== W || this.L.H !== H) this.L = this.layers(W, H);
    const L = this.L, M = L.M, g = cv.getContext('2d'), calm = this.calm;
    // paralaxe suave: o alvo é o mouse, a câmera vai chegando devagar
    const k = calm ? 0 : 0.06; this.sx += ((calm ? 0 : this.px) - this.sx) * k; this.sy += ((calm ? 0 : this.py) - this.sy) * k;
    const off = d => [-this.sx * M * d, -this.sy * M * 0.5 * d];
    const layer = (img, d) => { const [dx, dy] = off(d); g.drawImage(img, -M + dx, -M + dy); };
    const at = (d, fn) => { const [dx, dy] = off(d); g.save(); g.translate(dx, dy); fn(); g.restore(); };
    const S = Math.min(W, H), sunX = W * 0.5, sunY = H * 0.7;
    layer(L.sky, 0.05);
    // estrelas que piscam
    at(0.05, () => {
      for (const s of this.stars) { g.globalAlpha = 0.3 + Math.sin(t * 1.5 + s.p) * 0.3 + 0.1; g.fillStyle = '#fff'; g.fillRect(s.x * W, s.y * H, s.s, s.s); }
      g.globalAlpha = 1;
    });
    // estrela cadente de vez em quando
    if (!calm) {
      if (!this.shoot && t > this.nextShoot) this.shoot = { t0: t, x: W * (0.35 + Math.random() * 0.55), y: H * (0.04 + Math.random() * 0.18), a: Math.PI * (0.78 + Math.random() * 0.1) };
      const sh = this.shoot;
      if (sh) {
        const p = (t - sh.t0) / 0.9, len = S * 0.2;
        if (p >= 1) { this.shoot = null; this.nextShoot = t + 5 + Math.random() * 8; } else {
          const hx = sh.x + Math.cos(sh.a) * len * 1.6 * p, hy = sh.y + Math.sin(sh.a) * len * 1.6 * p;
          const tx = hx - Math.cos(sh.a) * len * 0.6, ty = hy - Math.sin(sh.a) * len * 0.6;
          const gr = g.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,248,230,${0.9 * Math.sin(p * Math.PI)})`);
          g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
        }
      }
    }
    // raios do sol, girando bem devagar
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k2 = 0; k2 < 9; k2++) {
      const a = Math.PI + (k2 + 0.5) / 9 * Math.PI + Math.sin(t * 0.05 + k2) * 0.04, w = 0.045 + (k2 % 3) * 0.015, R = H * 0.9;
      const gr = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, R); gr.addColorStop(0, 'rgba(255,210,140,0.10)'); gr.addColorStop(1, 'rgba(255,210,140,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(sunX, sunY); g.arc(sunX, sunY, R, a - w, a + w); g.closePath(); g.fill();
    }
    g.restore();
    // nuvens
    at(0.12, () => {
      this.clouds.forEach((cl, i) => {
        const img = L.clouds[i], span = W + img.width * 2, x = ((cl.x * span + t * cl.v * W * (calm ? 0.3 : 1)) % span) - img.width;
        g.globalAlpha = 0.85; g.drawImage(img, x, cl.y * H - img.height / 2);
      });
      g.globalAlpha = 1;
    });
    // pássaros
    g.strokeStyle = 'rgba(30,15,25,0.7)'; g.lineWidth = 2;
    for (const b of this.birds) {
      const x = ((b.x + t * b.v) % 1.2 - 0.1) * W, y = b.y * H + Math.sin(t + b.p) * 8, f = Math.sin(t * 8 + b.p) * 4;
      g.beginPath(); g.moveTo(x - 8, y - f); g.lineTo(x, y); g.lineTo(x + 8, y - f); g.stroke();
    }
    layer(L.far, 0.25);
    // lago no vale, refletindo o pôr do sol
    at(0.38, () => {
      const y0 = H * 0.775, y1 = H * 0.875;
      const lk = g.createLinearGradient(0, y0, 0, y1);
      lk.addColorStop(0, 'rgba(250,180,100,0)'); lk.addColorStop(0.12, 'rgba(250,180,100,0.7)'); lk.addColorStop(0.5, 'rgba(190,90,90,0.55)'); lk.addColorStop(1, 'rgba(50,25,55,0.9)');
      g.fillStyle = lk; g.fillRect(-M, y0, W + M * 2, y1 - y0);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let k2 = 0; k2 < 26; k2++) { // o caminho de luz do sol na água
        const p = k2 / 26, y = y0 + 2 + p * (y1 - y0 - 4), w = W * 0.07 * (1 - p * 0.6) * (0.55 + 0.45 * Math.sin(t * 1.7 + k2 * 1.9));
        g.fillStyle = `rgba(255,230,170,${0.42 * (1 - p)})`; g.fillRect(sunX - w / 2 + Math.sin(t + k2) * 4, y, w, 1.6);
      }
      for (let k2 = 0; k2 < 34; k2++) { // ondinhas pelo lago todo
        const x = ((k2 * 0.137 + t * 0.008 * (k2 % 3 + 1)) % 1) * W, y = y0 + ((k2 * 0.61) % 1) * (y1 - y0), w = 10 + (k2 % 5) * 6;
        g.fillStyle = `rgba(255,220,180,${0.1 + 0.08 * Math.sin(t * 2 + k2)})`; g.fillRect(x, y, w, 1);
      }
      g.restore();
    });
    layer(L.mid, 0.55);
    at(0.55, () => { for (const c of this.castles(W, H)) this.drawCastle(g, c.x, c.y, c.s, t, 'live'); });
    // névoa rasteira
    at(0.7, () => {
      for (let k2 = 0; k2 < 3; k2++) {
        const y = H * (0.8 + k2 * 0.045), o = (t * (5 + k2 * 4)) % W;
        const fog = g.createLinearGradient(0, y - 26, 0, y + 26);
        fog.addColorStop(0, 'rgba(255,200,180,0)'); fog.addColorStop(0.5, 'rgba(255,200,180,0.1)'); fog.addColorStop(1, 'rgba(255,200,180,0)');
        g.fillStyle = fog; g.fillRect(-o - M, y - 26, W * 2 + M * 2, 52);
      }
    });
    layer(L.near, 1);
    at(1, () => {
      for (const tx of [0.3, 0.7]) this.torch(g, W * tx, H * 0.925, t);
      for (const e of this.embers) { e.y -= e.v; e.x += Math.sin(e.y / 20) * 0.4; e.l -= 0.012; }
      this.embers = this.embers.filter(e => e.l > 0);
      for (const e of this.embers) { g.globalAlpha = e.l; g.fillStyle = '#ffb04a'; g.fillRect(e.x, e.y, 2, 2); }
      // vaga-lumes
      for (const f of this.flies) {
        const x = (f.x + Math.sin(t * 0.3 * f.v + f.p) * 0.03) * W, y = (f.y + Math.cos(t * 0.5 * f.v + f.p) * 0.015) * H, a = 0.35 + 0.45 * Math.max(0, Math.sin(t * 1.6 * f.v + f.p * 3));
        const gl = g.createRadialGradient(x, y, 0, x, y, 7); gl.addColorStop(0, `rgba(255,236,140,${a})`); gl.addColorStop(1, 'rgba(255,236,140,0)');
        g.globalAlpha = 1; g.fillStyle = gl; g.fillRect(x - 7, y - 7, 14, 14);
      }
      g.globalAlpha = 1;
    });
    g.drawImage(L.vig, 0, 0);
  },
  torch(g, x, y, t) {
    const f = Math.sin(t * 13 + x) * 3;
    const glow = g.createRadialGradient(x, y - 70, 0, x, y - 70, 130);
    glow.addColorStop(0, 'rgba(255,170,70,0.45)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y - 70, 130, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a1608'; g.fillRect(x - 4, y - 66, 8, 66);
    g.fillStyle = '#4a3020'; g.fillRect(x - 8, y - 70, 16, 8);
    g.fillStyle = '#ff7b1c'; g.beginPath(); g.moveTo(x - 9, y - 70); g.quadraticCurveTo(x + f, y - 112, x + 9, y - 70); g.fill();
    g.fillStyle = '#ffd34a'; g.beginPath(); g.moveTo(x - 5, y - 70); g.quadraticCurveTo(x - f * 0.5, y - 95, x + 5, y - 70); g.fill();
    if (!this.calm && Math.random() < 0.3) this.embers.push({ x: x + U.rnd(-4, 4), y: y - 85, v: U.rnd(0.6, 1.4), l: 1 });
  },
  // castelo em silhueta: 'body' (a pedra, pintada uma vez na camada) ou 'live' (janelas que tremulam, portão aceso e
  // bandeiras ao vento, desenhados a cada quadro por cima)
  drawCastle(g, cx, base, s, t, part, col) {
    const R = (x, y, w, h) => g.fillRect(cx + x * s, base - y * s, w * s, h * s);
    if (part === 'body') {
      g.fillStyle = col || '#1a0d18';
      g.beginPath(); g.moveTo(cx - 200 * s, base + 30 * s); g.quadraticCurveTo(cx, base - 30 * s, cx + 200 * s, base + 30 * s); g.fill();
      R(-110, 60, 220, 60);
      for (let k = -110; k < 110; k += 16) R(k, 70, 9, 10);
      for (const x of [-130, 100]) { R(x, 120, 30, 120); for (let k = 0; k < 30; k += 10) R(x + k, 130, 6, 10); }
      R(-40, 150, 80, 150); for (let k = -40; k < 40; k += 14) R(k, 160, 8, 10);
      R(-10, 210, 20, 60);
      g.beginPath(); g.moveTo(cx - 14 * s, base - 210 * s); g.lineTo(cx, base - 250 * s); g.lineTo(cx + 14 * s, base - 210 * s); g.fill();
      for (const [x, y] of [[-118, 120], [112, 120], [-2, 250]]) R(x, y + 34, 2, 34); // mastros
      return;
    }
    for (const [x, y] of [[-25, 120], [15, 120], [-5, 175], [-120, 95], [110, 95], [-60, 40], [50, 40]]) {
      const a = 0.65 + Math.sin(t * 3 + x) * 0.25;
      g.fillStyle = `rgba(255,190,90,${a})`; R(x, y, 7, 11);
    }
    g.fillStyle = 'rgba(255,150,60,0.35)'; R(-14, 34, 28, 34);
    const cols = CIV_DEFS.map(c => c.color);
    [[-118, 120], [112, 120], [-2, 250]].forEach(([x, y], i) => {
      const w = Math.sin(t * 3 + i) * 3;
      g.fillStyle = cols[i];
      g.beginPath(); g.moveTo(cx + (x + 2) * s, base - (y + 34) * s); g.lineTo(cx + (x + 26) * s, base - (y + 28 + w) * s); g.lineTo(cx + (x + 2) * s, base - (y + 20) * s); g.fill();
    });
  },
};
