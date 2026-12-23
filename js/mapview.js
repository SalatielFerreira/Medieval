'use strict';
// Mapa do mundo em tela cheia: zoom, arrastar, marcação de destino e lista de locais.

const MAP_MAX_ZOOM = 28;   // pixels por tile
const METERS_PER_TILE = 5;

const MapView = {
  isOpen: false, z: 0, ox: 0, oy: 0, drag: null, inited: false,

  init() {
    this.el = document.getElementById('mapView');
    this.el.innerHTML = `
      <div class="mv-head ph">
        <div class="ph-ic">${icon('map')}</div><div class="ph-t"><h2>Mapa</h2><small id="mvSub">Os dez reinos e o seu destino</small></div>
        <div class="mv-tools">
          <button data-mv="out" title="Afastar (−)">${icon('minus')}</button>
          <div class="mv-zoom" id="mvZoom">100%</div>
          <button data-mv="in" title="Aproximar (+)">${icon('plus')}</button>
          <span class="sep"></span>
          <button data-mv="me" title="Centralizar em mim (Espaço)">${icon('locate')}<span>Minha posição</span></button>
          <button data-mv="fit" title="Ver o mundo inteiro">${icon('layers')}<span>Mundo inteiro</span></button>
          <button data-mv="goping" title="Mostrar a marcação">${icon('pin')}<span>Marcação</span></button>
          <button data-mv="clear" title="Remover a marcação">${icon('trash')}</button>
          <button data-mv="places" title="Lugares">${icon('castle')}<span>Lugares</span></button>
          <span class="sep"></span>
          ${UI.winNavHtml('showMap', 'data-mv="wnav"')}<button data-mv="close" class="mv-close" title="Fechar (M ou Esc)">${icon('x')}</button>
        </div>
      </div>
      <div class="mv-body">
        <div class="mv-canvas" id="mvWrap">
          <canvas id="mvCanvas"></canvas>
          <div class="mv-tip" id="mvTip"></div>
          <div class="mv-hint">${icon('pin')} Clique para marcar um destino · Clique no pino para tirar · Arraste para mover · Roda do mouse ou clique duplo para zoom</div>
          <div class="mv-thint" id="mvTHint"><span>☝️ Toque para marcar</span><span>📍 Toque no pino para tirar</span><span>🤏 Dois dedos para zoom</span></div>
          <div class="mv-thint mv-mhint" id="mvMHint"><span>${icon('g_mouseL')}Clique para marcar</span><span>${icon('pin')}Clique no pino para tirar</span><span>${icon('g_wheel')}Roda do mouse ou clique duplo para zoom</span></div>
          <div class="mv-card hidden" id="mvCard"></div>
        </div>
        <aside class="mv-side" id="mvSide"></aside>
      </div>`;
    this.cv = document.getElementById('mvCanvas');
    this.wrap = document.getElementById('mvWrap');
    this.tip = document.getElementById('mvTip');
    this.side = document.getElementById('mvSide');
    this.card = document.getElementById('mvCard');
    this.touchInit();

    this.el.addEventListener('click', e => {
      const b = e.target.closest('[data-mv]');
      if (b && b.dataset.mv === 'wnav') { UI.wnav(+b.dataset.d); return; }
      if (b) this.tool(b.dataset.mv);
      const r = e.target.closest('[data-goto]');
      if (r) {
        const [x, y] = r.dataset.goto.split(',').map(Number);
        if (e.target.closest('.pinbtn')) this.setPing(x, y, r.dataset.name);
        else this.centerOn(x, y, Math.max(this.z, 8));
        this.el.classList.remove('side-open');
      }
    });
    const cv = this.cv;
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      this.zoomAt(e.deltaY < 0 ? 1.25 : 1 / 1.25, e.offsetX, e.offsetY);
    }, { passive: false });
    cv.addEventListener('mousedown', e => {
      if (e.button !== 0 || document.body.classList.contains('small')) return;
      this.drag = { x: e.clientX, y: e.clientY, ox: this.ox, oy: this.oy, moved: false, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0 };
      this.vel = null; this.zAnim = null;
    });
    window.addEventListener('mousemove', e => {
      if (!this.isOpen) return;
      if (this.drag) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) { this.drag.moved = true; this.wrap.classList.add('dragging'); }
        if (this.drag.moved) {
          this.ox = this.drag.ox - dx / this.z; this.oy = this.drag.oy - dy / this.z;
          this.clamp();
          const d = this.drag, now = performance.now(), dt = Math.max(1, now - d.lt);
          d.vx = d.vx * 0.5 + (e.clientX - d.lx) / dt * 0.5; d.vy = d.vy * 0.5 + (e.clientY - d.ly) / dt * 0.5; d.lx = e.clientX; d.ly = e.clientY; d.lt = now;
        }
      }
      const r = cv.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      this.hover = mx >= 0 && my >= 0 && mx < r.width && my < r.height ? { mx, my } : null;
      this.updateTip();
    });
    window.addEventListener('mouseup', e => {
      if (!this.isOpen || !this.drag) return;
      const d = this.drag;
      this.drag = null; this.wrap.classList.remove('dragging');
      if (!d.moved && e.target === cv) {
        const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now(), lc = this.lastClick;
        if (lc && now - lc.t < 300 && Math.hypot(x - lc.x, y - lc.y) < 12) { clearTimeout(lc.timer); this.lastClick = null; this.zoomTo(this.z * 2, x, y); }
        else this.lastClick = { t: now, x, y, timer: setTimeout(() => { this.lastClick = null; this.tapAt(x, y); }, 260) };
      } else if (d.moved && performance.now() - d.lt < 90) this.vel = { x: d.vx, y: d.vy };
    });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); this.clearPing(); });
    cv.addEventListener('mouseleave', () => { this.hover = null; this.updateTip(); });
    window.addEventListener('resize', () => { if (this.isOpen) { this.resize(); this.clamp(); } });
    this.inited = true;
  },

  // ------------------------------------------------------------ abrir / fechar
  show() {
    if (!this.inited) this.init();
    this.el.classList.remove('hidden');
    this.isOpen = true;
    document.body.classList.add('win-open');
    this.chunkCache = new Map(); this._lay = null; // o mundo pode ter mudado (estação, construções) desde a última vez
    this.resize();
    const fit = this.fitZoom();
    if (!this.z) this.centerOn(this.me().x, this.me().y, Math.min(MAP_MAX_ZOOM, fit * 2.2));
    else this.centerOn(this.me().x, this.me().y, this.z);
    this.renderSide();
    this.vel = null; this.zAnim = null; this.taps = [];
    const zone = G.zone >= 0 && CIV_DEFS[G.zone] ? (G.zone === G.civs.findIndex(c => c.ruler === 'player') ? 'no seu reino, ' : 'em ') + CIV_DEFS[G.zone].name : 'nas Terras Selvagens';
    document.getElementById('mvSub').textContent = `Você está ${zone} · marque seu destino`;
    this.el.classList.remove('side-open');
    const ths = [document.getElementById('mvTHint'), document.getElementById('mvMHint')];
    ths.forEach(h => h.classList.remove('gone')); clearTimeout(this._th); this._th = setTimeout(() => ths.forEach(h => h.classList.add('gone')), 4500);
    const loop = () => { if (!this.isOpen) return; this.step(); this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  },
  hide() {
    if (!this.isOpen) return;
    this.isOpen = false; this.drag = null; this.hover = null;
    this.el.classList.add('hidden');
    if (UI.panel.classList.contains('hidden')) document.body.classList.remove('win-open');
  },

  resize() {
    const r = this.wrap.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    this.cw = r.width; this.ch = r.height;
    // (mesmo tamanho: a tela de desenho é mantida — refazer a cada abertura custava mais que o próprio desenho)
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (this.cv.width !== W) this.cv.width = W;
    if (this.cv.height !== H) this.cv.height = H;
  },
  fitZoom() { return Math.min(this.cw / WORLD_W, this.ch / WORLD_H) * 0.95; },
  clamp() {
    const vw = this.cw / this.z, vh = this.ch / this.z, m = 12;
    this.ox = vw >= WORLD_W ? (WORLD_W - vw) / 2 : U.clamp(this.ox, -m, WORLD_W - vw + m);
    this.oy = vh >= WORLD_H ? (WORLD_H - vh) / 2 : U.clamp(this.oy, -m, WORLD_H - vh + m);
  },
  centerOn(tx, ty, z) {
    this.z = U.clamp(z || this.z, this.fitZoom(), MAP_MAX_ZOOM);
    this.ox = tx - this.cw / this.z / 2; this.oy = ty - this.ch / this.z / 2;
    this.clamp();
  },
  zoomAt(f, sx, sy) {
    const wx = this.ox + sx / this.z, wy = this.oy + sy / this.z;
    this.z = U.clamp(this.z * f, this.fitZoom(), MAP_MAX_ZOOM);
    this.ox = wx - sx / this.z; this.oy = wy - sy / this.z;
    this.clamp();
  },
  tool(a) {
    switch (a) {
      case 'in': this.zoomAt(1.4, this.cw / 2, this.ch / 2); break;
      case 'out': this.zoomAt(1 / 1.4, this.cw / 2, this.ch / 2); break;
      case 'me': this.centerOn(this.me().x, this.me().y, Math.max(this.z, this.fitZoom() * 2.5)); break;
      case 'fit': this.centerOn(WORLD_W / 2, WORLD_H / 2, this.fitZoom()); break;
      case 'goping': if (G.ping) this.centerOn(G.ping.x, G.ping.y, Math.max(this.z, 8)); break;
      case 'clear': this.clearPing(); break;
      case 'places': this.el.classList.toggle('side-open'); break;
      case 'goto': if (G.ping) { this.zAnim = { tx: G.ping.x, ty: G.ping.y, z: Math.max(this.z, 8), t0: performance.now(), z0: this.z, ox0: this.ox, oy0: this.oy }; } break;
      case 'close': UI.close(); break;
    }
  },

  // ------------------------------------------------------------ marcação
  setPing(x, y, name) {
    const place = name || (this.placeAt(x, y, 3) || {}).name || 'Destino marcado';
    G.ping = { x, y, name: place };
    UI.msg(`📍 Destino: ${place} — a ${this.distText(x, y)}. Siga a seta na tela.`, 'gold');
    this.renderSide();
  },
  clearPing() {
    if (!G.ping) return;
    G.ping = null;
    this.renderSide();
  },

  // ------------------------------------------------------------ telas pequenas: dedos
  // um dedo arrasta (e o mapa continua deslizando um pouco ao soltar), dois dedos dão zoom (pinça),
  // toque duplo aproxima; um toque marca o destino — no pino, tira a marcação; em outro ponto, muda para lá
  touchInit() {
    const cv = this.cv, pts = new Map();
    let gest = null, lastTap = null;
    const small = () => document.body.classList.contains('small');
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pinch = () => { const [a, b] = [...pts.values()]; return { d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
    const pan = (p, moved) => ({ kind: 'pan', sx: p.x, sy: p.y, ox: this.ox, oy: this.oy, moved, t: performance.now(), lx: p.x, ly: p.y, lt: performance.now(), vx: 0, vy: 0 });
    const finger = e => small() || e.pointerType === 'touch';
    cv.addEventListener('pointerdown', e => {
      if (!finger(e)) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      pts.set(e.pointerId, pos(e)); this.vel = null; this.zAnim = null;
      if (pts.size === 1) gest = pan(pos(e), false);
      else if (pts.size === 2) { const q = pinch(); gest = { kind: 'pinch', d: q.d, z: this.z, wx: this.ox + q.mx / this.z, wy: this.oy + q.my / this.z }; }
    });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      const p = pos(e); pts.set(e.pointerId, p);
      if (gest && gest.kind === 'pan' && pts.size === 1) {
        const dx = p.x - gest.sx, dy = p.y - gest.sy;
        if (!gest.moved && Math.abs(dx) + Math.abs(dy) > 8) { gest.moved = true; this.wrap.classList.add('dragging'); }
        if (gest.moved) {
          this.ox = gest.ox - dx / this.z; this.oy = gest.oy - dy / this.z; this.clamp();
          const now = performance.now(), dt = Math.max(1, now - gest.lt);
          gest.vx = gest.vx * 0.5 + (p.x - gest.lx) / dt * 0.5; gest.vy = gest.vy * 0.5 + (p.y - gest.ly) / dt * 0.5; gest.lx = p.x; gest.ly = p.y; gest.lt = now;
        }
      } else if (gest && gest.kind === 'pinch' && pts.size >= 2) {
        const q = pinch();
        this.z = U.clamp(gest.z * q.d / gest.d, this.fitZoom(), MAP_MAX_ZOOM);
        this.ox = gest.wx - q.mx / this.z; this.oy = gest.wy - q.my / this.z; this.clamp();
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      const p = pos(e); pts.delete(e.pointerId);
      this.wrap.classList.remove('dragging');
      if (gest && gest.kind === 'pan' && pts.size === 0) {
        const now = performance.now();
        if (!gest.moved && now - gest.t < 450) {
          if (lastTap && now - lastTap.t < 300 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 36) {
            clearTimeout(lastTap.timer); lastTap = null; this.zoomTo(this.z * 2, p.x, p.y); // toque duplo: aproxima
          } else lastTap = { t: now, x: p.x, y: p.y, timer: setTimeout(() => { lastTap = null; this.tapAt(p.x, p.y); }, 270) };
        } else if (gest.moved && now - gest.lt < 90) this.vel = { x: gest.vx, y: gest.vy }; // continua deslizando
      }
      if (pts.size === 1) gest = pan([...pts.values()][0], true);
      else if (!pts.size) gest = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  },
  // um toque no mapa (telas pequenas)
  tapAt(sx, sy) {
    if (G.ping) {
      const gx = (G.ping.x - this.ox) * this.z, gy = (G.ping.y - this.oy) * this.z;
      if (Math.hypot(gx - sx, gy - 20 - sy) < 30 || Math.hypot(gx - sx, gy - sy) < 22) {
        this.clearPing(); this.taps.push({ x: gx, y: gy, t: performance.now(), off: true });
        UI.msg('📍 Marcação removida.');
        return;
      }
    }
    const tx = this.ox + sx / this.z, ty = this.oy + sy / this.z;
    if (!World.inb(Math.floor(tx), Math.floor(ty))) return;
    const near = this.placeAt(tx, ty, Math.max(1.5, 22 / this.z)); // tocar perto de um lugar conhecido marca o próprio lugar
    if (near) this.setPing(near.x, near.y, near.name); else this.setPing(Math.floor(tx) + 0.5, Math.floor(ty) + 0.5);
    this.taps.push({ x: (G.ping.x - this.ox) * this.z, y: (G.ping.y - this.oy) * this.z, t: performance.now() });
  },
  // zoom suave até z, mantendo parado o ponto (sx, sy) da tela
  zoomTo(z, sx, sy) {
    const wx = this.ox + sx / this.z, wy = this.oy + sy / this.z, z1 = U.clamp(z, this.fitZoom(), MAP_MAX_ZOOM);
    this.zAnim = { tx: wx + (this.cw / 2 - sx) / z1, ty: wy + (this.ch / 2 - sy) / z1, z: z1, t0: performance.now(), z0: this.z, ox0: this.ox, oy0: this.oy, keep: { wx, wy, sx, sy } };
  },
  // a cada quadro: deslizar depois de soltar e animações de zoom
  step() {
    if (this.vel) {
      this.ox -= this.vel.x * 16 / this.z; this.oy -= this.vel.y * 16 / this.z; this.clamp();
      this.vel.x *= 0.92; this.vel.y *= 0.92;
      if (Math.abs(this.vel.x) + Math.abs(this.vel.y) < 0.02) this.vel = null;
    }
    const a = this.zAnim;
    if (a) {
      const k = Math.min(1, (performance.now() - a.t0) / 260), e = 1 - Math.pow(1 - k, 3);
      this.z = a.z0 + (a.z - a.z0) * e;
      if (a.keep) { this.ox = a.keep.wx - a.keep.sx / this.z; this.oy = a.keep.wy - a.keep.sy / this.z; }
      else { const cx0 = a.ox0 + this.cw / a.z0 / 2, cy0 = a.oy0 + this.ch / a.z0 / 2, cx = cx0 + (a.tx - cx0) * e, cy = cy0 + (a.ty - cy0) * e; this.ox = cx - this.cw / this.z / 2; this.oy = cy - this.ch / this.z / 2; }
      this.clamp();
      if (k >= 1) this.zAnim = null;
    }
  },
  // cartão do destino (telas pequenas): nome, distância e direção
  renderCard() {
    if (!this.card) return;
    if (!G.ping) { this.card.classList.add('hidden'); return; }
    const dx = G.ping.x - this.me().x, dy = G.ping.y - this.me().y;
    const dirs = ['leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte', 'nordeste'];
    const dir = dirs[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
    this.card.innerHTML = `<span class="mvc-pin">${icon('pin')}</span><div class="mvc-t"><b>${UI.esc(G.ping.name)}</b><small>${this.distText(G.ping.x, G.ping.y)} a ${dir} · ${document.body.classList.contains('small') ? 'toque' : 'clique'} no pino para tirar</small></div>
      <button data-mv="goto">${icon('locate')}<span>Ver</span></button>`;
    this.card.classList.remove('hidden');
  },
  // onde você está no mundo: dentro de um imóvel, a porta dele (o cômodo é montado num pedaço de mar longe dali)
  me() { const A = typeof Game !== 'undefined' && Game.anchor ? Game.anchor() : P; return { x: A.x / TILE, y: A.y / TILE }; },
  distText(x, y) {
    const m = Math.round(U.dist(this.me().x, this.me().y, x, y) * METERS_PER_TILE);
    return m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : m + ' m';
  },

  // ------------------------------------------------------------ locais
  places() {
    const out = [];
    for (let c = 0; c < CIV_DEFS.length; c++) {
      const cp = World.capitals[c];
      out.push({ kind: 'castle', x: cp.x + 0.5, y: cp.y + 0.5, name: 'Castelo de ' + CIV_DEFS[c].short, sub: CIV_DEFS[c].name, color: Game.civColor(c), civ: c });
    }
    for (const v of World.villages) out.push({ kind: 'village', x: v.x + 0.5, y: v.y - 0.5, name: v.name, sub: v.free ? 'Vila livre' : 'Vila de ' + CIV_DEFS[v.civ].short, color: '#f2efe6', civ: v.civ });
    for (let c = 0; c < CIV_DEFS.length; c++) { const a = World.capitals[c].arena; if (a) out.push({ kind: 'arena', x: a.x + a.w / 2, y: a.y + a.h / 2, name: 'Arena de ' + CIV_DEFS[c].short, sub: Arena.tourney() && Arena.tourney().ci === c ? 'Grande Torneio!' : 'Duelos e justas', color: '#ffd54a', civ: c }); }
    for (const s of World.shrines || []) out.push({ kind: 'shrine', x: s.x + 1, y: s.y + 1, name: s.sname, sub: G.shrines && G.shrines[s.shrine] ? 'Visitado' : 'Peregrinação', color: '#e8e0ff' });
    for (const s of World.camps) if (!s.cleared) out.push({ kind: 'camp', x: s.x + 1.5, y: s.y + 1.5, name: 'Acampamento de Bandidos', sub: 'Perigo', color: '#e04848' });
    for (const s of World.structs) {
      if (s.owner !== 'player' || s.removed || s.hidden || !['cabin', 'house', 'forge', 'barracks', 'farm'].includes(s.type)) continue;
      out.push({ kind: 'mine', x: s.x + s.w / 2, y: s.y + s.h / 2, name: (s === World.startCabin ? 'Sua Cabana' : BUILDINGS[s.type].name), sub: 'Sua construção', color: PLAYER_COLOR });
    }
    return out;
  },
  placeAt(x, y, r) {
    let best = null, bd = r;
    for (const p of this.places()) { const d = U.dist(x, y, p.x, p.y); if (d < bd) { bd = d; best = p; } }
    return best;
  },

  renderSide() {
    this.renderCard();
    if (!this.side) return;
    const row = (p, extra) => `<div class="mv-row" data-goto="${p.x},${p.y}" data-name="${UI.esc(p.name)}">
        <span class="dot" style="background:${p.color}"></span>
        <div class="t"><b>${UI.esc(p.name)}</b><small>${extra || p.sub} · ${this.distText(p.x, p.y)}</small></div>
        <button class="pinbtn" title="Marcar como destino">${icon('pin')}</button></div>`;
    let h = '';
    if (G.ping) h += `<div class="mv-sec"><h4>Destino atual</h4><div class="mv-ping">${icon('pin')} <b>${UI.esc(G.ping.name)}</b><br><small>a ${this.distText(G.ping.x, G.ping.y)} de você</small></div></div>`;
    h += '<div class="mv-sec"><h4>Reinos</h4>';
    const places = this.places();
    for (const p of places.filter(p => p.kind === 'castle')) {
      const c = G.civs[p.civ];
      h += row(p, `${UI.esc(c.rulerName)}${c.ruler === 'player' ? ' 👑' : ''}${c.atWar ? ' · <span class="bad">em guerra</span>' : ''}`);
    }
    h += '</div><div class="mv-sec"><h4>Vilas</h4>' + places.filter(p => p.kind === 'village').map(p => row(p)).join('') + '</div>';
    const mine = places.filter(p => p.kind === 'mine');
    if (mine.length) h += '<div class="mv-sec"><h4>Suas construções</h4>' + mine.map(p => row(p)).join('') + '</div>';
    const special = places.filter(p => p.kind === 'arena' || p.kind === 'shrine');
    if (special.length) h += '<div class="mv-sec"><h4>Arenas e santuários</h4>' + special.map(p => row(p)).join('') + '</div>';
    const camps = places.filter(p => p.kind === 'camp');
    if (camps.length) h += '<div class="mv-sec"><h4>Perigos</h4>' + camps.map(p => row(p)).join('') + '</div>';
    h += `<div class="mv-sec"><h4>Legenda</h4>
      <div class="legend-row"><span class="lg-me"></span> Você</div>
      <div class="legend-row"><span class="lg-castle"></span> Castelo (cor do reino)</div>
      <div class="legend-row"><span class="lg-village"></span> Vila</div>
      <div class="legend-row"><span class="lg-mine"></span> Suas construções</div>
      <div class="legend-row"><span class="lg-camp">✕</span> Acampamento de bandidos</div>
      <div class="legend-row"><span class="lg-road"></span> Estrada</div></div>`;
    this.side.innerHTML = h;
  },

  updateTip() {
    const h = this.hover;
    if (!h || (this.drag && this.drag.moved)) { this.tip.style.display = 'none'; return; }
    const tx = this.ox + h.mx / this.z, ty = this.oy + h.my / this.z;
    const ix = Math.floor(tx), iy = Math.floor(ty);
    if (!World.inb(ix, iy)) { this.tip.style.display = 'none'; return; }
    const p = this.placeAt(tx, ty, Math.max(2, 10 / this.z));
    const t = World.terr[World.idx(ix, iy)];
    const terr = t >= 0 ? `<span style="color:${Game.civColor(t)}">●</span> ${CIV_DEFS[t].name}` : 'Terras Selvagens';
    this.tip.innerHTML = `${p ? `<b>${UI.esc(p.name)}</b><br>` : ''}${TINFO[World.tile(ix, iy)].name} · ${terr}<br><span class="muted2">a ${this.distText(tx, ty)} · clique para marcar</span>`;
    this.tip.style.display = 'block';
    const w = this.tip.offsetWidth, hh = this.tip.offsetHeight;
    this.tip.style.left = Math.min(h.mx + 16, this.cw - w - 8) + 'px';
    this.tip.style.top = Math.min(h.my + 16, this.ch - hh - 8) + 'px';
  },

  // cópia leve (8 px por bloco) dos pedaços do mundo, só para o mapa; não disputa o cache do jogo
  mapChunk(gx, gy, canMake) {
    const key = gx + ',' + gy, M = this.chunkCache || (this.chunkCache = new Map());
    const c = M.get(key);
    if (c) return c;
    if (!canMake) return null;
    const cv = document.createElement('canvas');
    cv.width = cv.height = CH * 8;
    const cg = cv.getContext('2d'); cg.imageSmoothingEnabled = true;
    // o pedaço onde está montado o cômodo de um imóvel é desenhado com o mar de antes (e o do jogo fica como estava)
    const K = G.place && G.place.keep;
    if (K && gx * CH < K.x0 + K.w && (gx + 1) * CH > K.x0 && gy * CH < K.y0 + K.h && (gy + 1) * CH > K.y0) {
      const swap = () => { for (let y = 0; y < K.h; y++) for (let x = 0; x < K.w; x++) { const i = World.idx(K.x0 + x, K.y0 + y), j = y * K.w + x; let a = World.tiles[i]; World.tiles[i] = K.tiles[j]; K.tiles[j] = a; a = World.obj[i]; World.obj[i] = K.obj[j]; K.obj[j] = a; } };
      const th = World.roomTheme; swap(); World.roomTheme = null; World.chunks.delete(key); World.chunkOld.delete(key);
      try { cg.drawImage(World.getChunk(gx, gy), 0, 0, cv.width, cv.height); }
      finally { World.chunks.delete(key); World.chunkOld.delete(key); swap(); World.roomTheme = th; }
    } else cg.drawImage(World.getChunk(gx, gy), 0, 0, cv.width, cv.height);
    M.set(key, cv);
    return 'new';
  },
  // ------------------------------------------------------------ desenho
  // o pé de cada continente: a última linha de terra de cada coluna (uma vez por mapa)
  isleFeet() {
    if (this._feet && this._feet.src === World.isleOf) return this._feet.m;
    const W = WORLD_W, m = new Map(), io = World.isleOf, tl = World.tiles;
    for (const is of World.isles) m.set(is.id, new Int16Array(W).fill(-1));
    for (let y = 0; y < WORLD_H; y++) for (let x = 0, i = y * W; x < W; x++, i++) { const id = io[i]; if (id && !World.isWater(tl[i])) { const a = m.get(id); if (a) a[x] = y; } }
    this._feet = { src: io, m }; return m;
  },
  draw() {
    const g = this.cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
    const z = this.z, ox = this.ox, oy = this.oy, cw = this.cw, ch = this.ch, t = performance.now() / 1000;
    const X = tx => (tx - ox) * z, Y = ty => (ty - oy) * z;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    // (no meio de um zoom, desenha só a tela; parado ou arrastando, usa o terreno pronto)
    if (this.zAnim || this._zPrev !== z) { this._zPrev = z; this.base(g, z, ox, oy, cw, ch); }
    else { const L = this.layer(z, ox, oy, cw, ch); g.drawImage(L.cv, (L.ox - ox) * z, (L.oy - oy) * z, L.cw, L.ch); }

    // vinheta
    this.vignette(g, cw, ch);
    g.imageSmoothingEnabled = true;
    g.textAlign = 'center'; g.textBaseline = 'middle';

    const label = (txt, x, y, font, col, stroke) => {
      g.font = font; g.lineJoin = 'round';
      g.strokeStyle = stroke || 'rgba(0,0,0,0.85)'; g.lineWidth = 3.5; g.strokeText(txt, x, y);
      g.fillStyle = col; g.fillText(txt, x, y);
    };

    // os continentes (terreno 15): o nome no mar, abaixo de cada um, com um espaço da costa (fica fácil de ler)
    if (World.isles) {
      const feet = this.isleFeet();
      for (const is of World.isles) {
        const d = ISLES[is.id - 1]; if (!d) continue;
        const fs = U.clamp(z * 4.2, 16, 46), txt = d.name.toUpperCase();
        g.save();
        if ('letterSpacing' in g) g.letterSpacing = Math.round(fs * 0.32) + 'px';
        g.font = `italic 700 ${fs}px Georgia, serif`;
        // a costa mais baixa embaixo da largura do nome (a ilha é torta: o nome não pode encostar em nenhuma ponta)
        const half = g.measureText(txt).width / 2 / z + 2, a = feet.get(is.id);
        let foot = -1;
        if (a) for (let x = Math.max(0, Math.floor(is.x - half)); x <= Math.min(WORLD_W - 1, Math.ceil(is.x + half)); x++) if (a[x] > foot) foot = a[x];
        if (foot < 0) foot = is.y + is.ry;
        label(txt, X(is.x), Y(foot + 1) + Math.max(14, fs * 0.6) + fs / 2, g.font, 'rgba(255, 238, 200, 0.78)');
        g.restore();
      }
    }
    // nomes dos reinos
    for (let c = 0; c < CIV_DEFS.length; c++) {
      const cp = World.capitals[c];
      const fs = U.clamp(z * 2.4, 12, 30);
      g.save();
      if ('letterSpacing' in g) g.letterSpacing = Math.round(fs * 0.18) + 'px';
      label(CIV_DEFS[c].short.toUpperCase(), X(cp.x + 0.5), Y(cp.y - 5.5), `700 ${fs}px Georgia, serif`, U.rgba(Game.civColor(c), 0.95));
      g.restore();
    }
    // acampamentos
    for (const s of World.camps) {
      if (s.cleared) continue;
      const x = X(s.x + 1.5), y = Y(s.y + 1.5), r = U.clamp(z * 1.1, 5, 12);
      g.fillStyle = 'rgba(40,0,0,0.75)'; g.beginPath(); g.arc(x, y, r + 3, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ff4a4a'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.6); g.lineTo(x + r * 0.6, y + r * 0.6); g.moveTo(x + r * 0.6, y - r * 0.6); g.lineTo(x - r * 0.6, y + r * 0.6); g.stroke();
    }
    // construções do jogador
    for (const s of World.structs) {
      if (s.owner !== 'player' || s.removed || s.hidden) continue; // demolida: some do mapa
      if (s.type === 'wall_stone' || s.type === 'wall_wood') continue; // os seus muros aparecem como a muralha da vila
      const w = Math.max(5, s.w * z), h = Math.max(5, s.h * z);
      g.fillStyle = '#000'; g.fillRect(X(s.x + s.w / 2) - w / 2 - 1.5, Y(s.y + s.h / 2) - h / 2 - 1.5, w + 3, h + 3);
      g.fillStyle = PLAYER_COLOR; g.fillRect(X(s.x + s.w / 2) - w / 2, Y(s.y + s.h / 2) - h / 2, w, h);
    }
    // vilas
    for (const v of World.villages) {
      const x = X(v.x + 0.5), y = Y(v.y), r = U.clamp(z * 0.9, 3.5, 8);
      g.fillStyle = '#1a1208'; g.beginPath(); g.arc(x, y, r + 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      if (z >= 3.2) label(v.name, x, y - r - 10, `600 ${U.clamp(z * 1.3, 11, 15)}px "Segoe UI", sans-serif`, '#fff8e6');
    }
    // castelos
    for (let c = 0; c < CIV_DEFS.length; c++) {
      const cp = World.capitals[c];
      const x = X(cp.x + 0.5), y = Y(cp.y + 0.5), s = U.clamp(z * 3, 14, 34);
      const col = Game.civColor(c);
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - s / 2 - 2, y - s / 2 + 2, s + 4, s + 2);
      g.fillStyle = '#1a1208'; g.fillRect(x - s / 2 - 1.5, y - s / 2 - 1.5, s + 3, s + 3);
      g.fillStyle = col; g.fillRect(x - s / 2, y - s / 2 + s * 0.25, s, s * 0.75);
      for (let k = 0; k < 3; k++) g.fillRect(x - s / 2 + k * s * 0.4, y - s / 2, s * 0.2, s * 0.3);
      g.fillStyle = '#1a1208'; g.fillRect(x - s * 0.12, y + s * 0.1, s * 0.24, s * 0.4);
      if (G.civs[c].ruler === 'player') label('👑', x, y - s / 2 - 10, `${s * 0.6}px sans-serif`, '#ffd54a');
      if (G.civs[c].atWar) label('⚔', x + s / 2 + 8, y - s / 2, `bold ${s * 0.5}px sans-serif`, '#ff6b6b');
    }

    // as construções identificadas (lojas, serviços, templos...: mapplus.js)
    if (typeof MapPlus !== 'undefined') MapPlus.draw(g, X, Y, z, cw, ch);
    // neblina: o que você ainda não viu fica escuro; os X dos mapas do tesouro aparecem por cima
    if (typeof Fog !== 'undefined') { Fog.drawOver(g, X(0), Y(0), WORLD_W * z, WORLD_H * z); Fog.drawX(g, X, Y, U.clamp(z * 1.2, 5, 12)); }
    // marcação e rota
    const px = X(this.me().x), py = Y(this.me().y);
    if (G.ping) {
      const gx = X(G.ping.x), gy = Y(G.ping.y);
      g.save();
      g.setLineDash([8, 6]); g.lineDashOffset = -t * 30;
      g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 5; g.beginPath(); g.moveTo(px, py); g.lineTo(gx, gy); g.stroke();
      g.strokeStyle = '#ffd54a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(px, py); g.lineTo(gx, gy); g.stroke();
      g.restore();
      const pr = (t * 1.2) % 1;
      g.strokeStyle = `rgba(255,213,74,${1 - pr})`; g.lineWidth = 2.5;
      g.beginPath(); g.arc(gx, gy, 6 + pr * 22, 0, Math.PI * 2); g.stroke();
      this.drawPin(g, gx, gy, 1.15);
      label(`${G.ping.name} · ${this.distText(G.ping.x, G.ping.y)}`, gx, gy - 44, '600 13px "Segoe UI", sans-serif', '#ffe9a8');
    }
    // toques (telas pequenas)
    const now = performance.now();
    this.taps = (this.taps || []).filter(q => now - q.t < 500);
    for (const q of this.taps) { const k = (now - q.t) / 500; g.strokeStyle = q.off ? `rgba(255,110,90,${1 - k})` : `rgba(255,213,74,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, 8 + k * 34, 0, Math.PI * 2); g.stroke(); }
    // jogador
    const pr = (t * 1.5) % 1;
    g.strokeStyle = `rgba(120,200,255,${1 - pr})`; g.lineWidth = 2;
    g.beginPath(); g.arc(px, py, 7 + pr * 16, 0, Math.PI * 2); g.stroke();
    g.save(); g.translate(px, py); g.rotate(P.mdx || P.mdy ? Math.atan2(P.mdy || 0, P.mdx || 0) : (P.dir > 0 ? 0 : Math.PI));
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1b4f8a'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -7.5); g.lineTo(-3, 0); g.lineTo(-7, 7.5); g.closePath(); g.fill(); g.stroke();
    g.restore();

    // bússola e escala
    g.save(); g.translate(cw - 34, 34);
    g.fillStyle = 'rgba(14,10,6,0.8)'; g.strokeStyle = 'rgba(214,174,96,0.8)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#e04848'; g.beginPath(); g.moveTo(0, -15); g.lineTo(5, 0); g.lineTo(-5, 0); g.fill();
    g.fillStyle = '#f1e4c6'; g.beginPath(); g.moveTo(0, 15); g.lineTo(5, 0); g.lineTo(-5, 0); g.fill();
    label('N', 0, -27, 'bold 11px "Segoe UI", sans-serif', '#f1e4c6');
    g.restore();
    const steps = [10, 20, 50, 100, 200, 500, 1000];
    const meters = steps.find(m => m / METERS_PER_TILE * z >= 70) || 1000;
    const bw = meters / METERS_PER_TILE * z;
    g.fillStyle = 'rgba(14,10,6,0.75)'; g.fillRect(cw - bw - 30, ch - 38, bw + 18, 26);
    g.fillStyle = '#f1e4c6'; g.fillRect(cw - bw - 21, ch - 22, bw, 3);
    g.fillRect(cw - bw - 21, ch - 27, 2, 8); g.fillRect(cw - 23, ch - 27, 2, 8);
    g.font = '600 11px "Segoe UI", sans-serif'; g.fillText(meters >= 1000 ? '1 km' : meters + ' m', cw - bw / 2 - 21, ch - 31);

    document.getElementById('mvZoom').textContent = Math.round(this.z / this.fitZoom() * 100) + '%';
  },

  // o terreno do mapa (imagem do mundo, pedaços detalhados, árvores, rochas e construções) desenhado em g, com a
  // tela começando no bloco (ox, oy); devolve true se algum pedaço ainda não estava pronto
  base(g, z, ox, oy, cw, ch) {
    const X = tx => (tx - ox) * z, Y = ty => (ty - oy) * z; let partial = false;
    g.fillStyle = TINFO[T.DEEP].c; g.fillRect(0, 0, cw, ch); // fora do mundo, o mesmo mar fundo: o mapa parece não ter fim

    if (z >= 9) {
      const tx0 = Math.max(0, Math.floor(ox / CH)), tx1 = Math.min(WORLD_W / CH - 1, Math.floor((ox + cw / z) / CH));
      const ty0 = Math.max(0, Math.floor(oy / CH)), ty1 = Math.min(WORLD_H / CH - 1, Math.floor((oy + ch / z) / CH));
      // por baixo, a imagem do mundo inteiro; por cima, os pedaços detalhados que já ficaram prontos
      this.drawMini(g, z, ox, oy, cw, ch);
      let budget = 4; // pedaços novos por quadro: monta aos poucos em vez de travar
      for (let gy = ty0; gy <= ty1; gy++) for (let gx = tx0; gx <= tx1; gx++) {
        const c = this.mapChunk(gx, gy, budget > 0); if (!c) partial = true;
        if (c === 'new') { budget--; partial = true; continue; }
        if (c) g.drawImage(c, Math.floor(X(gx * CH)), Math.floor(Y(gy * CH)), Math.ceil(CH * z) + 1, Math.ceil(CH * z) + 1);
      }
      // árvores e rochas como pontos
      const a0 = Math.max(0, Math.floor(ox)), a1 = Math.min(WORLD_W - 1, Math.ceil(ox + cw / z));
      const b0 = Math.max(0, Math.floor(oy)), b1 = Math.min(WORLD_H - 1, Math.ceil(oy + ch / z));
      const s = Math.max(2, z * 0.45);
      for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) {
        const o = World.obj[y * WORLD_W + x];
        if (!o) continue;
        g.fillStyle = OBJ[o].tree ? 'rgba(20,60,20,0.85)' : OBJ[o].pc;
        g.fillRect(X(x + 0.5) - s / 2, Y(y + 0.5) - s / 2, s, s);
      }
      // construções das vilas e acampamentos vistos de cima
      for (const st of World.structs) {
        // só construções de reinos (santuários e outras sem dono ficam de fora) e visíveis
        if (st.type === 'castle' || st.type === 'cave_exit' || st.hidden || st.removed) continue;
        const pwall = st.owner === 'player' && (st.type === 'wall_stone' || st.type === 'wall_wood'); // os seus muros: a cor da muralha da vila
        const civ = typeof st.owner === 'number' && CIV_DEFS[st.owner] ? st.owner : pwall && CIV_DEFS[World.terr[World.idx(st.x, st.y)]] ? World.terr[World.idx(st.x, st.y)] : -1;
        const col = st.type === 'field' || st.type === 'farm' ? '#c9a24a' : st.type === 'camp' ? '#6a5034' : st.type === 'cave' ? '#3a3430' : st.type === 'cemetery' ? '#7a8a6a'
          : st.owner === 'player' && !pwall ? '#d8a840' : civ < 0 ? '#8a7a60' : st.type === 'store' ? Game.civColor(civ) : U.shade(CIV_DEFS[civ].roof, 0.05);
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(X(st.x) + 1, Y(st.y) + 2, st.w * z - 2, st.h * z - 2);
        g.fillStyle = col; g.fillRect(X(st.x) + 1, Y(st.y) + 1, st.w * z - 2, st.h * z - 2);
      }
    } else this.drawMini(g, z, ox, oy, cw, ch);
    return partial;
  },
  // o terreno fica pronto numa imagem com folga em volta da tela: arrastar só desliza a imagem (refeita quando o zoom
  // muda, quando a tela sai da folga ou quando faltava algum pedaço)
  layer(z, ox, oy, cw, ch) {
    const dpr = window.devicePixelRatio || 1, L = this._lay, mx = cw / 2, my = ch / 2;
    const ok = L && L.z === z && L.dpr === dpr && L.cw === cw + 2 * mx && L.ch === ch + 2 * my && !L.partial && performance.now() - L.t < 4000
      && ox >= L.ox && oy >= L.oy && ox + cw / z <= L.ox + L.cw / z && oy + ch / z <= L.oy + L.ch / z;
    if (ok) return L;
    const W = cw + 2 * mx, H = ch + 2 * my, N = L && L.cv.width === Math.round(W * dpr) && L.cv.height === Math.round(H * dpr) ? L : { cv: document.createElement('canvas') };
    if (N !== L) { N.cv.width = Math.round(W * dpr); N.cv.height = Math.round(H * dpr); }
    const g = N.cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
    Object.assign(N, { z, dpr, cw: W, ch: H, ox: ox - mx / z, oy: oy - my / z, t: performance.now() });
    N.partial = this.base(g, z, N.ox, N.oy, W, H);
    this._lay = N; return N;
  },
  // a imagem do mundo: só o pedaço que aparece na tela (esticar a imagem inteira para 17 mil pixels no zoom máximo
  // pesava em cada quadro)
  drawMini(g, z, ox, oy, cw, ch) {
    const m = World.mini, k = m.width / WORLD_W;
    const x0 = Math.max(0, Math.floor(ox)), y0 = Math.max(0, Math.floor(oy));
    const x1 = Math.min(WORLD_W, Math.ceil(ox + cw / z) + 1), y1 = Math.min(WORLD_H, Math.ceil(oy + ch / z) + 1);
    if (x1 <= x0 || y1 <= y0) return;
    g.drawImage(m, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, (x0 - ox) * z, (y0 - oy) * z, (x1 - x0) * z, (y1 - y0) * z);
  },
  // a vinheta: o degradê é o mesmo enquanto o tamanho da tela não muda
  vignette(g, cw, ch) {
    if (!this._vg || this._vgk !== cw + 'x' + ch) {
      const vg = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); this._vg = vg; this._vgk = cw + 'x' + ch;
    }
    g.fillStyle = this._vg; g.fillRect(0, 0, cw, ch);
  },
  drawPin(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd54a'; g.strokeStyle = '#3a2606'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4, -8, -11, -14, -11, -22); g.arc(0, -22, 11, Math.PI, 0); g.bezierCurveTo(11, -14, 4, -8, 0, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3a2606'; g.beginPath(); g.arc(0, -22, 4.5, 0, Math.PI * 2); g.fill();
    g.restore();
  },
};
