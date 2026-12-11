'use strict';
// 🏰 Fortaleza: um lugar totalmente fechado por muros e portões (pelo menos um portão) que você ergueu — dentro de um reino
// ou nas terras livres — vira a sua fortaleza, um mini reino:
//  • lá dentro você constrói o que quiser (sem o "só o rei de lá constrói aqui"), descansa (a vida e o fôlego voltam
//    mais rápido) e os portões fecham sozinhos diante de inimigos;
//  • os capangas montam guarda nela ("Mandar fazer guarda" → a fortaleza);
//  • ela aparece no mapa e no canto da tela com o nome que você der (o portão abre a janela dela).
// A volta de uma vila é do governador (vila fechada) e a do castelo é do rei: nenhuma das duas vira fortaleza.
const FORT_MAX = 2500, FORT_MIN = 9, FORT_WALLS = ['wall_stone', 'wall_wood', 'vwall'];
const Fort = {
  dirty: true, list: [], map: new Map(), mark: false,
  S() { G.urban = G.urban || {}; return G.urban.forts || (G.urban.forts = {}); },
  piece(i) { const id = World.sgrid[i], s = id >= 0 ? World.structs[id] : null; return s && !s.removed && !s.hidden && (FORT_WALLS.includes(s.type) || s.type === 'vgate') ? s : null; },
  mineP(s) { return s.owner === 'player' || !!s.pgate || !!s.byP; },
  // as áreas fechadas: a partir de cada portão, os dois lados; se a área não vaza (até FORT_MAX blocos), está fechada
  compute() {
    this.dirty = false; this.list = []; this.map = new Map();
    if (!World.structs || !World.tiles) return;
    const W = WORLD_W, seen = new Set(), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const centers = new Set(World.villages.filter(v => v && !v.ruin).map(v => World.idx(v.x, v.y)));
    const castle = new Set(); for (const s of World.structs) if (s && !s.removed && s.type === 'castle') castle.add(World.idx(s.x + (s.w >> 1), s.y + (s.h >> 1)));
    for (const g of World.structs) {
      if (!g || g.removed || g.hidden || g.type !== 'vgate') continue;
      for (const [dx, dy] of D4) {
        const sx = g.x + dx, sy = g.y + dy; if (!World.inb(sx, sy)) continue;
        const s0 = World.idx(sx, sy); if (seen.has(s0) || this.piece(s0)) continue;
        const q = [s0], tiles = [], bound = new Set(); seen.add(s0); let leak = false;
        for (let h = 0; h < q.length; h++) {
          const k = q[h], x = k % W, y = (k / W) | 0; tiles.push(k);
          if (tiles.length > FORT_MAX) { leak = true; break; }
          for (const [ex, ey] of D4) {
            const nx = x + ex, ny = y + ey; if (!World.inb(nx, ny)) { leak = true; break; }
            const n = World.idx(nx, ny), p = this.piece(n);
            if (p) { bound.add(p); continue; }
            if (!seen.has(n)) { seen.add(n); q.push(n); }
          }
          if (leak) break;
        }
        if (leak || tiles.length < FORT_MIN) continue;
        if (tiles.some(k => centers.has(k) || castle.has(k))) continue; // a volta de uma vila ou do castelo
        const B = [...bound], gates = B.filter(s => s.type === 'vgate'), mine = B.filter(s => this.mineP(s)).length;
        if (!gates.length || mine * 2 < B.length) continue;
        let id = tiles[0], x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, sx2 = 0, sy2 = 0;
        for (const k of tiles) { if (k < id) id = k; const x = k % W, y = (k / W) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); sx2 += x; sy2 += y; }
        const f = { id, n: tiles.length, gates, walls: B.length - gates.length, box: { x0, y0, x1, y1 }, cx: sx2 / tiles.length, cy: sy2 / tiles.length };
        this.list.push(f); for (const k of tiles) this.map.set(k, f);
      }
    }
  },
  all() { if (this.dirty) this.compute(); return this.list; },
  of(tx, ty) { if (this.dirty) this.compute(); tx = Math.floor(tx); ty = Math.floor(ty); return World.inb(tx, ty) ? this.map.get(World.idx(tx, ty)) || null : null; },
  get(id) { return this.all().find(f => f.id === id) || null; },
  here() { return this.of(P.x / TILE, P.y / TILE); },
  name(f) { const d = this.S()[f.id]; return (d && d.name) || `Fortaleza de ${G.name}`; },
  ofGate(s) { return this.all().find(f => f.gates.includes(s)) || null; },
  // o que tem lá dentro
  inside(f) { const out = { builds: 0, chests: 0 }; for (const s of World.structs) { if (!s || s.removed || s.hidden || s.owner !== 'player') continue; if (this.of(s.x + s.w / 2, s.y + s.h / 2) !== f) continue; out.builds++; if (/chest|bau|storage/.test(s.type)) out.chests++; } return out; },
  // um bloco livre lá dentro (para os guardas)
  spot(f) {
    const x = Math.round(f.cx), y = Math.round(f.cy);
    for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = World.inb(x + i, y + j) && World.idx(x + i, y + j); if (k !== false && this.map.get(k) === f && !World.blocker(k)) return { x: x + i + 0.5, y: y + j + 0.5 }; }
    return { x: f.cx + 0.5, y: f.cy + 0.5 };
  },
  // ---------------------------------------------------------------- a janela
  show(id) {
    const f = this.get(id); if (!f) { UI.msg('Esse lugar não está mais todo fechado por muros e portões.', 'bad'); return; }
    const esc = UI.esc.bind(UI), ins = this.inside(f), post = { kind: 'fort', id: f.id };
    const guards = UI.guardsHtml(post) || `<div class="card rn-guards"><div class="sec">🛡️ Guardas</div><p class="muted">Converse com um capanga e escolha “Mandar fazer guarda” → ${esc(this.name(f))}.</p></div>`;
    UI.open('🏰 ' + this.name(f), `<div class="kgrid two fort-win">
      <div class="card"><div class="sec">🏰 A sua fortaleza <span>${f.n} blocos lá dentro</span></div>
        <div class="fort-name"><input id="fortName" maxlength="28" value="${esc(this.name(f))}" aria-label="Nome da fortaleza"><button class="primary" data-act="fort" data-op="name" data-i="${f.id}">✏️ Dar nome</button></div>
        <div class="kv"><div>🧱 Muros<b>${f.walls}</b></div><div>🚪 Portões<b>${f.gates.length}</b></div><div>🏠 Suas construções lá dentro<b>${ins.builds}</b></div><div>🛡️ Guardas<b>${Guards.at(post).length}/${Guards.cap(post)}</b></div></div>
        <ul class="glog fort-perks"><li>🏗️ Lá dentro você constrói o que quiser, mesmo dentro de um reino.</li><li>❤️ Descansando lá dentro, a vida e o fôlego voltam mais rápido.</li><li>🚪 Os portões fecham sozinhos diante de bandidos, feras e soldados inimigos.</li><li>🛡️ Os capangas montam guarda aqui.</li></ul>
        <small class="muted">Continua sendo fortaleza enquanto a volta estiver toda fechada por muros e portões.</small></div>
      <div class="card"><div class="sec">🚪 Portões <span>${f.gates.length}</span></div>
        <div class="act-row"><button data-act="fort" data-op="gman" data-i="${f.id}" data-v="open">🔓 Abertos</button><button data-act="fort" data-op="gman" data-i="${f.id}" data-v="auto">⚙️ Automático</button><button data-act="fort" data-op="gman" data-i="${f.id}" data-v="closed">🔒 Fechados</button></div>
        ${f.gates.map(s => { const d = Gate.peek(s) || {}; return `<div class="crow"><span class="ri">🚪</span><span><b>Portão</b><small>${d.manual === 'closed' ? '🔒 fechado' : d.manual === 'open' ? '🔓 aberto' : s.gateClosed ? '🔒 fechado agora' : '⚙️ automático'}</small></span><span class="act-row"><button data-act="fort" data-op="gate" data-i="${f.id}" data-v="${s.id}">⚙️ Ajustar</button></span></div>`; }).join('')}
        ${guards}</div></div>`, 'showFort', [id], 'Muros e portões fechados por você');
  },
  act(d) {
    const f = this.get(+d.i); if (!f) return;
    if (d.op === 'name') { const el = document.getElementById('fortName'), n = String(el ? el.value : '').replace(/[<>]/g, '').trim().slice(0, 28); if (n) { this.S()[f.id] = { name: n }; UI.msg(`🏰 Agora é ${n}.`, 'gold'); } }
    else if (d.op === 'gman') for (const s of f.gates) { const g = Gate.data(s); g.manual = d.v === 'auto' ? null : d.v; Gate.apply(s); }
    else if (d.op === 'gate') { Fort.raw = true; try { Gate.open(+d.v); } finally { Fort.raw = false; } return; }
    UI.refresh();
  },
};
{
  UI.showFort = id => Fort.show(id);
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) { if (a === 'fort') return Fort.act(d); return a0(a, d); };
  // muros e portões mudaram: refaz a conta (só quando alguém pedir)
  const ad0 = World.addStruct.bind(World);
  World.addStruct = function (type, ...a) { const s = ad0(type, ...a); if (FORT_WALLS.includes(type) || type === 'vgate') Fort.dirty = true; if (Fort.mark && s) s.byP = true; return s; };
  const rm0 = World.removeStruct.bind(World);
  World.removeStruct = function (s) { if (s && (FORT_WALLS.includes(s.type) || s.type === 'vgate')) Fort.dirty = true; return rm0(s); };
  // o que você ergue (muralha e portão) fica marcado como seu — também no jogo salvo
  const mark = f => function (...a) { const E = Urban.E(), n0 = E.added.length; Fort.mark = true; let r; try { r = f.apply(this, a); } finally { Fort.mark = false; } for (let i = n0; i < E.added.length; i++) E.added[i].byP = true; return r; };
  Gate.buildWall = mark(Gate.buildWall.bind(Gate));
  const ck0 = Urban.click.bind(Urban), ckM = mark(ck0);
  Urban.click = function (...a) { return this.mode === 'c:vgate' || this.mode === 'c:vwall' ? ckM.apply(this, a) : ck0(...a); };
  const rs0 = Urban.restore.bind(Urban);
  Urban.restore = function (...a) {
    const r = rs0(...a);
    for (const x of this.E().added) if (x.byP) { const s = World.structs.find(q => q && !q.removed && q.type === x.type && q.x === x.x && q.y === x.y); if (s) s.byP = true; }
    Fort.dirty = true; return r;
  };
  // lá dentro você constrói o que quiser
  const fr0 = Urban.foreignRealm.bind(Urban);
  Urban.foreignRealm = function (tx, ty, w, h) { if (Fort.of(tx + w / 2, ty + h / 2) && Fort.of(tx, ty) && Fort.of(tx + w - 1, ty + h - 1)) return -1; return fr0(tx, ty, w, h); };
  // o portão de uma fortaleza abre a janela dela (o "⚙️ Ajustar" abre o do portão)
  const go0 = Gate.open.bind(Gate);
  Gate.open = function (sid) { const s = World.structs[sid]; const f = !Fort.raw && s && Fort.ofGate(s); if (f) return Fort.show(f.id); return go0(sid); };
  // no canto da tela: o nome da fortaleza
  const hud0 = UI.updateHUD.bind(UI);
  UI.updateHUD = function (...a) {
    const r = hud0(...a);
    const f = !G.dungeon && Fort.here(), el = document.getElementById('clkZone');
    if (f && el) { const h = `<i class="clk-dot" style="background:${PLAYER_COLOR}"></i><span>🏰 ${UI.esc(Fort.name(f))}</span> <span class="badge" style="background:#a8791a">SUA FORTALEZA</span>`; if (el.innerHTML !== h) el.innerHTML = h; }
    return r;
  };
  // no mapa
  const pl0 = MapView.places.bind(MapView);
  MapView.places = function () { const out = pl0(); for (const f of Fort.all()) out.push({ kind: 'mine', x: f.cx + 0.5, y: f.cy + 0.5, name: Fort.name(f), sub: 'Sua fortaleza', color: PLAYER_COLOR }); return out; };
  // descansar lá dentro
  let acc = 0;
  const up0 = Game.update.bind(Game);
  Game.update = function (dt, ...a) {
    const r = up0(dt, ...a);
    acc += dt || 0;
    if (acc >= 1) { acc = 0; if (G.state === 'play' && !G.dungeon && !G.paused && Fort.here()) { if (P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + Math.max(1, P.maxHp * 0.02)); if (P.st !== undefined && P.st < (P.maxSt || 100)) P.st = Math.min(P.maxSt || 100, P.st + 3); } }
    return r;
  };
  // guarda de capangas na fortaleza
  GUARD_CAP.fort = 8;
  const G0 = { places: Guards.places.bind(Guards), key: Guards.key.bind(Guards), decode: Guards.decode.bind(Guards), mine: Guards.mine.bind(Guards), name: Guards.name.bind(Guards), valid: Guards.valid.bind(Guards), cap: Guards.cap.bind(Guards), spot: Guards.spot.bind(Guards) };
  Object.assign(Guards, {
    places() { return [...G0.places(), ...Fort.all().map(f => ({ kind: 'fort', id: f.id }))]; },
    key(p) { return p.kind === 'fort' ? 'f' + p.id : G0.key(p); },
    decode(k) { return k[0] === 'f' ? { kind: 'fort', id: +k.slice(1) } : G0.decode(k); },
    mine(p) { return p.kind === 'fort' ? !!Fort.get(p.id) : G0.mine(p); },
    name(p) { if (p.kind !== 'fort') return G0.name(p); const f = Fort.get(p.id); return f ? Fort.name(f) : 'a fortaleza'; },
    valid(p) { return p.kind === 'fort' ? !!Fort.get(p.id) : G0.valid(p); },
    cap(p) { return p.kind === 'fort' ? GUARD_CAP.fort : G0.cap(p); },
    spot(p) { if (p.kind !== 'fort') return G0.spot(p); const f = Fort.get(p.id); return f ? Fort.spot(f) : { x: P.x / TILE, y: P.y / TILE }; },
  });
  // o lugar de cada guarda dentro da fortaleza (espalhados pelo pátio)
  const sl0 = Guards.slot.bind(Guards);
  Guards.slot = function (p) { if (p.post && p.post.kind === 'fort') { const f = Fort.get(p.post.id); if (!f) return { x: P.x / TILE, y: P.y / TILE }; const list = this.at(p.post).sort((a, b) => a.id - b.id), k = Math.max(0, list.indexOf(p)), c = Fort.spot(f), r = Math.min(3, (f.box.x1 - f.box.x0) / 2 - 1, (f.box.y1 - f.box.y0) / 2 - 1); for (let j = 0; j < 6; j++) { const ang = (k + j * 0.37) * 2.4, x = Math.round(c.x - 0.5 + Math.cos(ang) * r), y = Math.round(c.y - 0.5 + Math.sin(ang) * r); if (Fort.of(x, y) === f) return { x: x + 0.5, y: y + 0.5 }; } return c; } return sl0(p); };
  const as0 = Guards.assign.bind(Guards);
  Guards.assign = function (p, post) { if (post && post.kind === 'fort') { if (!p.capanga || !Fort.get(post.id)) return false; if (this.same(p.post, post)) return false; if (this.at(post).length >= this.cap(post)) { UI.msg(`${this.name(post)} já tem ${this.cap(post)} guardas.`, 'bad'); return false; } this.despawn(p); p.post = { kind: 'fort', id: post.id, mine: true }; if (U.dist(P.x / TILE, P.y / TILE, this.spot(post).x, this.spot(post).y) < 30) this.spawn(p); UI.msg(`🛡️ ${People.full(p)} vai montar guarda em ${this.name(post)}.`, 'gold'); return true; } return as0(p, post); };
}
