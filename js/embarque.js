'use strict';
// Transportes e vagas no píer.
//  • Três tipos de transporte: 🛶 Canoa a Remo (rios, lagos e costa; no Zarpar só vai aos portos do mesmo continente),
//    ⛵ Barco à Vela (atravessa o mar aberto, porão pequeno) e os navios (Caravela e Galeão).
//  • Cada transporte ocupa uma vaga no píer. A vaga se compra uma vez (no Estaleiro de qualquer porto) e vale em todos
//    os portos: o transporte fica amarrado no píer onde você desceu dele, até você voltar para pegá-lo.
//  • Embarca-se pelo píer (na ponta dele, Interagir) e só se desce num píer — o de qualquer porto, de qualquer reino.
//  • No Zarpar, a viagem é feita no transporte que está naquele píer (ou numa passagem de mercante); ao chegar, ele
//    fica no píer do porto de destino.
// Estado: G.fleet = { slots, seq, list: [{ id, kind, name, hull, hold, at }] } (at = okey do porto onde está; null =
// em uso). G.ship é o transporte em uso (a bordo, na viagem) ou o escolhido no porto.
{
  const cv = SHIPS.caravel, gl = SHIPS.galleon; delete SHIPS.caravel; delete SHIPS.galleon; // (a ordem: do menor ao maior)
  SHIPS.canoe = { name: 'Canoa a Remo', icon: '🛶', price: 160, hold: 10, hull: 40, speed: 1, power: 1, row: true, desc: 'Leve e barata: rios, lagos e a costa (o mar aberto ela não aguenta). No Zarpar, só vai aos portos do mesmo continente.' };
  SHIPS.sloop = { name: 'Barco à Vela', icon: '⛵', price: 750, hold: 40, hull: 70, speed: 1.25, power: 3, desc: 'Uma vela e uma cabine: atravessa o mar aberto e chega aos outros continentes, com porão pequeno.' };
  SHIPS.caravel = cv; SHIPS.galleon = gl;
  if (ITEMS.boat) ITEMS.boat.name = 'Canoa a Remo';
  const i = PORT_SELLS.findIndex(x => x[0] === 'boat'); if (i >= 0) PORT_SELLS.splice(i, 1); // (a canoa se compra no Estaleiro)
}
const BERTH_PRICE = 250;

const Cais = {
  F() { const F = G.fleet || (G.fleet = { slots: 0, seq: 0, list: [] }); F.list = F.list || []; return F; },
  list() { return this.F().list; },
  free() { return this.F().slots - this.list().length; },
  port(t) { return t && t.at ? Ports.list().find(s => s.okey === t.at) || null : null; },
  here(s) { return s ? this.list().filter(t => t.at === s.okey) : []; },
  portName(s) { return s && CIV_DEFS[s.owner] ? CIV_DEFS[s.owner].short : 'mar aberto'; },
  where(t) { const p = this.port(t); return p ? this.portName(p) : t === G.ship && P.sailing ? 'navegando' : 'em viagem'; },
  // o transporte escolhido neste porto (é o que o Porão e o Zarpar usam)
  pick(s) {
    if (G.voyage || P.sailing) return G.ship;
    const L = this.here(s), t = L.find(x => x.id === UI.sel.ptShip) || L[0] || null;
    G.ship = t; return t;
  },
  make(kind, at, from) {
    const F = this.F(), d = SHIPS[kind];
    const t = Object.assign({ id: ++F.seq, kind, name: U.pick(SHIP_NAMES), hull: d.hull, hold: {}, at }, from || {}, { id: F.seq, kind, at });
    t.hold = t.hold || {}; F.list.push(t); return t;
  },
  nearestPort(x, y) { let b = null, bd = 1e9; for (const s of Ports.list()) { const d = U.dist(x, y, s.x + 2, s.y + 1.5); if (d < bd) { bd = d; b = s; } } return b; },
  // ------------------------------------------------------------ estaleiro: vagas e transportes
  buySlot() {
    if (P.gold < BERTH_PRICE) { UI.msg(`A vaga no píer custa ${BERTH_PRICE} 🪙.`, 'bad'); return; }
    P.gold -= BERTH_PRICE; if (typeof Money !== 'undefined') Money.toMarket(BERTH_PRICE);
    this.F().slots++; Sound.play('coin');
    UI.msg(`⚓ Vaga comprada! Agora você tem ${this.F().slots} vaga(s): vale em todos os portos — o transporte fica no píer onde você descer.`, 'gold');
  },
  buy(kind, s) {
    const d = SHIPS[kind]; if (!d || !s) return;
    if (this.free() <= 0) { UI.msg(`⚓ Cada transporte ocupa uma vaga no píer: compre uma vaga (${BERTH_PRICE} 🪙) primeiro.`, 'bad'); return; }
    if (P.gold < d.price) { UI.msg(`${d.icon} ${d.name}: ${d.price} 🪙.`, 'bad'); return; }
    P.gold -= d.price; if (typeof Money !== 'undefined') Money.toMarket(d.price);
    const t = this.make(kind, s.okey); UI.sel.ptShip = t.id; G.ship = t;
    Sound.play('coin'); UI.banner(`${d.icon} ${d.name} ${t.name}!`);
    UI.msg(`${d.icon} Comprado: ${d.name} "${t.name}", no píer do porto de ${this.portName(s)}. Vá até a ponta do píer e aperte Interagir para embarcar.`, 'gold', true);
    if (kind !== 'canoe') Progress.add('ships');
    Progress.diary(`${d.icon} Comprou: ${d.name} "${t.name}".`);
  },
  // a canoa feita na bancada (ou comprada de um estaleiro) vai da mochila para o píer
  launch(s) {
    if (Inv.count('boat') <= 0 || !s) return;
    if (this.free() <= 0) { UI.msg(`⚓ A canoa precisa de uma vaga no píer (${BERTH_PRICE} 🪙).`, 'bad'); return; }
    Inv.add('boat', -1); const t = this.make('canoe', s.okey); UI.sel.ptShip = t.id; G.ship = t;
    UI.msg(`🛶 A Canoa a Remo "${t.name}" está amarrada no píer de ${this.portName(s)}.`, 'gold');
  },
  sell(id, s) {
    const t = this.list().find(x => x.id === id); if (!t || t.at !== s.okey) return;
    if (Object.values(t.hold || {}).some(n => n > 0)) { UI.msg('Venda a carga do porão primeiro.', 'bad'); return; }
    const d = SHIPS[t.kind], g = Math.round(d.price * 0.5 * t.hull / d.hull);
    P.gold += g; this.F().list = this.list().filter(x => x !== t); if (G.ship === t) G.ship = null;
    UI.msg(`⚓ Vendido: ${d.icon} ${d.name} ${t.name}, por ${g} 🪙. A vaga no píer continua sua.`, 'gold');
  },
  // ------------------------------------------------------------ o píer no mapa
  // um ponto do píer em coordenadas do porto (u ao longo do lado do mar, v para fora a partir da parede) → blocos
  local(s, u, v) { const d = s.dir || 'S'; return d === 'S' ? { x: s.x + u, y: s.y + 3 + v } : d === 'N' ? { x: s.x + u, y: s.y - v } : d === 'E' ? { x: s.x + 4 + v, y: s.y + u } : { x: s.x - v, y: s.y + u }; },
  // onde os barcos ficam amarrados (dos dois lados da ponta do píer)
  berths(s) {
    const d = s.dir || 'S', L = Ports.PIER_L, ns = d === 'S' || d === 'N';
    const spots = ns ? [[-0.25, L - 0.6, -1], [4.25, L - 0.6, 1], [-0.25, 1.3, -1], [4.25, 1.3, 1]]
      : [[0.55, L - 1.1, d === 'E' ? 1 : -1], [3.95, L - 1.1, d === 'E' ? 1 : -1], [0.55, L - 2.9, d === 'E' ? 1 : -1], [3.95, L - 2.9, d === 'E' ? 1 : -1]];
    return spots.map(([u, v, dir]) => Object.assign(this.local(s, u, v), { dir }));
  },
  // quem fica em qual vaga: os barcos menores na frente (mais perto de quem olha) e os maiores atrás, para um não
  // esconder o outro; a canoa só fica em água rasa. Devolve [{ t, kind, b }] (t = o seu transporte; sem t = o pescador)
  layout(s) {
    const mine = this.here(s), boats = mine.map(t => ({ t, kind: t.kind }));
    if (boats.length < 2) boats.push({ kind: 'canoe' }); // (a canoa de um pescador, para o porto não ficar vazio)
    const size = k => ({ canoe: 0, sloop: 1, caravel: 2, galleon: 3 })[k] || 0;
    const B = this.berths(s).sort((a, b) => b.y - a.y), used = new Set(), out = [];
    boats.sort((a, b) => (a.t ? 0 : 1) - (b.t ? 0 : 1) || size(a.kind) - size(b.kind));
    for (const o of boats) {
      const i = B.findIndex((b, n) => !used.has(n) && this.berthOk(b, o.kind === 'canoe')); if (i < 0) continue;
      used.add(i); out.push(Object.assign(o, { b: B[i] }));
    }
    return out;
  },
  // a vaga está na água (e não no píer nem em terra)? (a canoa não fica no mar fundo)
  berthOk(b, row) { const tx = Math.floor(b.x), ty = Math.floor(b.y); return World.inb(tx, ty) && World.isWater(World.tile(tx, ty)) && !World.blocked(tx, ty, row ? true : 'ship'); },
  // os blocos do píer de cada porto (índice do bloco → porto e distância da parede)
  pierIndex() {
    const key = Ports.list().map(s => s.id + (s.dir || '')).join(',');
    if (this._pk === key && this._pi) return this._pi;
    const M = new Map();
    for (const s of Ports.list()) if (s.dir) for (let v = 0; v < Ports.PIER_L; v++) for (const u of [1, 2]) { const [i, j] = Ports.at(s.x, s.y, s.dir, u, v); if (World.inb(i, j)) M.set(World.idx(i, j), { s, v, x: i, y: j }); }
    this._pk = key; this._pi = M; return M;
  },
  // o herói está no píer (da metade para a ponta)?
  onPier() { const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE); if (!World.inb(tx, ty)) return null; const p = this.pierIndex().get(World.idx(tx, ty)); return p && p.v >= 1 && World.tiles[World.idx(tx, ty)] === T.BRIDGE ? p : null; },
  // o bloco de píer mais perto (para atracar navegando)
  nearPier(x, y, r) { let b = null, bd = r; for (const p of this.pierIndex().values()) { const d = U.dist(x, y, p.x + 0.5, p.y + 0.5); if (d < bd) { bd = d; b = p; } } return b; },
  // ------------------------------------------------------------ embarcar e atracar
  board(t, s) {
    if (!t || !s || t.at !== s.okey) return;
    const row = t.kind === 'canoe', ok = b => this.berthOk(b, row), m = this.layout(s).find(o => o.t === t);
    let b = m ? m.b : this.berths(s).find(ok) || null;
    if (!b) { // (a água em volta do píer está tomada: o barco sai pela ponta)
      const tp = Ports.tip(s), dd = { S: [0, 1.4], N: [0, -1.4], E: [1.4, 0], W: [-1.4, 0] }[s.dir || 'S']; b = { x: tp.x + dd[0], y: tp.y + dd[1] };
      if (!ok(b)) { UI.msg('A água em volta do píer está bloqueada agora.', 'bad'); return; }
    }
    P.sailing = row ? true : 'ship'; P.fishing = null; P.mounted = false; P.x = b.x * TILE; P.y = b.y * TILE;
    t.at = null; G.ship = t;
    UI.msg(`${SHIPS[t.kind].icon} A bordo: ${SHIPS[t.kind].name} ${t.name}! Para descer, encoste num píer (de qualquer porto) e aperte Interagir.`, 'gold');
    Sound.play('splash');
  },
  dock(p) {
    const t = G.ship, s = p.s;
    P.sailing = false; P.x = (p.x + 0.5) * TILE; P.y = (p.y + 0.7) * TILE;
    if (t) { t.at = s.okey; if (!this.list().includes(t)) this.list().push(t); }
    G.ship = null;
    UI.msg(t ? `⚓ ${SHIPS[t.kind].icon} ${SHIPS[t.kind].name} ${t.name}: ficou no píer do porto de ${this.portName(s)}.` : '⚓ Você desceu no píer.', 'gold');
  },
  chooseWin(s) {
    const L = this.here(s);
    UI.open('⚓ Embarcar', `<div class="card"><div class="sec">Seus transportes no píer de ${UI.esc(this.portName(s))}</div>${L.map(t => { const d = SHIPS[t.kind];
      return `<div class="pt-row"><span class="pt-ic">${d.icon}</span><span class="pt-t"><b>${d.name} ${UI.esc(t.name)}</b><small>casco ${t.hull}/${d.hull}${d.row ? ' · rios, lagos e costa' : ' · vai ao mar aberto'}</small></span><span class="act-row"><button class="primary" data-act="cais" data-op="board" data-t="${t.id}" data-s="${s.id}">Embarcar</button></span></div>`; }).join('')}</div>`, 'caisBoard', [s.id], 'Escolha em qual transporte embarcar');
  },
  // ------------------------------------------------------------ jogos salvos
  fix() {
    const F = this.F();
    for (const t of F.list) {
      if (t.at && this.port(t)) continue;
      const s = this.nearestPort(P.x / TILE, P.y / TILE); t.at = s ? s.okey : null;
    }
    F.slots = Math.max(F.slots || 0, F.list.length);
  },
};

{
  // ---------------------------------------------------------------- embarcar pelo píer, descer só num píer
  Game.boatAction = function () {
    if (G.place || G.dungeon) return null;
    if (P.sailing) {
      const p = Cais.nearPier(P.x / TILE, P.y / TILE, 2.2);
      if (p) return { label: `Atracar no píer de ${Cais.portName(p.s)}`, run: () => Cais.dock(p) };
      const land = this.findNearTile((x, y) => !World.isWater(World.tile(x, y)) && !World.blocked(x, y, false));
      return land ? { label: 'Desembarcar só num píer', run: () => UI.msg('⚓ Só dá para descer do barco num píer — o de qualquer porto, de qualquer reino. O seu transporte fica amarrado lá.', 'bad') } : null;
    }
    const at = Cais.onPier(); if (!at) return null;
    const L = Cais.here(at.s);
    if (!L.length) return { label: 'Píer — nenhum transporte seu aqui', run: () => UI.msg(`⚓ Nenhum transporte seu está no píer de ${Cais.portName(at.s)}. Compre um no Estaleiro do porto (cada um ocupa uma vaga) ou venha com o seu.`, 'bad') };
    if (L.length === 1) { const t = L[0]; return { label: `Embarcar: ${SHIPS[t.kind].name} ${t.name}`, run: () => Cais.board(t, at.s) }; }
    return { label: 'Embarcar — escolher o transporte', run: () => Cais.chooseWin(at.s) };
  };
  // no píer (da metade para a ponta), Interagir é para o barco, não para a casa do porto
  const ni0 = Game.nearestInteract.bind(Game);
  Game.nearestInteract = function (...a) {
    const s = ni0(...a);
    if (s && s.type === 'port' && (P.sailing ? Cais.nearPier(P.x / TILE, P.y / TILE, 2.2) : Cais.onPier())) return null;
    return s;
  };
  // o barco não passa por cima do píer (as pontes dos rios, sim: por baixo)
  const bl0 = World.blocked.bind(World);
  World.blocked = function (tx, ty, sail) {
    if (sail && this.pierMap && this._pierFor === this.tiles && tx >= 0 && ty >= 0 && tx < WORLD_W && ty < WORLD_H && this.pierMap[ty * WORLD_W + tx]) return true;
    return bl0(tx, ty, sail);
  };
  UI.caisBoard = function (sid) { const s = World.structs[sid]; if (s) Cais.chooseWin(s); };
  // o salão do porto: o barco do cais leva até o píer (e embarca, se houver um transporte seu ali)
  Places.sailOut = function (s) {
    this.exit(true);
    const tp = Ports.tip(s); P.x = tp.x * TILE; P.y = (tp.y + 0.2) * TILE; P.mounted = false;
    const L = Cais.here(s);
    if (L.length === 1) Cais.board(L[0], s);
    else if (L.length > 1) Cais.chooseWin(s);
    else UI.msg(`⚓ Você está no píer. Nenhum transporte seu está aqui: compre um no Estaleiro (cada um ocupa uma vaga) ou venha com o seu.`, 'gold');
  };

  // ---------------------------------------------------------------- os barcos amarrados nos píeres
  // (entram na lista do desenho pela linha d'água: quem está na frente cobre quem está atrás, como as pessoas)
  const sp0 = Game.sprites;
  Game.sprites = function (list, cx, cy, cw, ch) {
    if (sp0) sp0(list, cx, cy, cw, ch);
    if (G.dungeon || G.place) return;
    try {
      for (const s of Ports.list()) {
        if (!s.dir) continue;
        const sx = s.x * TILE - cx, sy = s.y * TILE - cy; if (sx < -400 || sy < -400 || sx > cw + 400 || sy > ch + 400) continue;
        Cais.layout(s).forEach(({ kind: k, b }, n) => {
          const a = n * 1.7 + s.id;
          list.push({ y: b.y * TILE, k: 6, draw(ctx, cx, cy) {
            const x = b.x * TILE - cx, y = b.y * TILE - cy, an = (G.realTime + a) * 0.4;
            for (const front of [false, true]) { if (k === 'canoe') Sea.drawRow(ctx, x, y, b.dir, an, false, front); else Sea.drawShip(ctx, x, y, b.dir, an, false, front, k); }
          } });
        });
      }
    } catch (e) { console.error(e); }
  };

  // ---------------------------------------------------------------- o Estaleiro, o Porão e o Zarpar do porto
  const ph0 = Sea.portHtml.bind(Sea);
  Sea.portHtml = function (s) {
    const esc = UI.esc.bind(UI), sid = s.id, F = Cais.F(), here = Cais.here(s), t = Cais.pick(s);
    const used = x => Object.values(x.hold || {}).reduce((a, n) => a + n, 0);
    const slots = `<div class="pt-row sea-slots"><span class="pt-ic">⚓</span><span class="pt-t"><b>Vagas no píer: ${F.slots} · ${Math.max(0, Cais.free())} livre(s)</b><small>Cada transporte ocupa uma vaga. A vaga vale em todos os portos: o transporte fica no píer onde você desceu.</small></span>
      <span class="act-row"><button data-act="sea" data-op="slot" data-s="${sid}" ${P.gold >= BERTH_PRICE ? '' : 'disabled'}>➕ Vaga · ${BERTH_PRICE} 🪙</button></span></div>`;
    const mine = Cais.list().map(x => { const d = SHIPS[x.kind], at = x.at === s.okey, rc = Math.round((d.hull - x.hull) * 3);
      return `<div class="pt-row ${x === t ? 'on' : ''}"><span class="pt-ic">${d.icon}</span><span class="pt-t"><b>${d.name} ${esc(x.name)}</b><small>${at ? 'aqui no píer' : `no píer de ${esc(Cais.where(x))}`} · casco ${x.hull}/${d.hull}${used(x) ? ` · porão ${used(x)}/${d.hold}` : ''}</small></span>
        <span class="act-row">${at ? `${here.length > 1 && x !== t ? `<button data-act="sea" data-op="use" data-t="${x.id}" data-s="${sid}">Usar</button>` : ''}${rc ? `<button data-act="sea" data-op="repair" data-t="${x.id}" data-s="${sid}" ${P.gold >= rc ? '' : 'disabled'}>🔨 ${rc} 🪙</button>` : ''}<button data-act="sea" data-op="sellship" data-t="${x.id}" data-s="${sid}">Vender</button>` : ''}</span></div>`; }).join('');
    const launch = Inv.count('boat') > 0 ? `<div class="pt-row"><span class="pt-ic">🛶</span><span class="pt-t"><b>Canoa a Remo na mochila (${Inv.count('boat')})</b><small>Ponha no píer para usar (ocupa uma vaga).</small></span><span class="act-row"><button data-act="sea" data-op="launch" data-s="${sid}" ${Cais.free() > 0 ? '' : 'disabled'}>Pôr no píer</button></span></div>` : '';
    const yard = Object.entries(SHIPS).map(([k, d]) => `<div class="pt-row"><span class="pt-ic">${d.icon}</span><span class="pt-t"><b>${d.name} · ${d.price} 🪙</b><small>${d.desc} Porão ${d.hold} · casco ${d.hull}</small></span>
      <span class="act-row"><button data-act="sea" data-op="buy" data-k="${k}" data-s="${sid}" ${Cais.free() > 0 && P.gold >= d.price ? '' : 'disabled'}>${Cais.free() > 0 ? 'Comprar' : 'Sem vaga'}</button></span></div>`).join('');
    // o porão (do transporte escolhido aqui): o do Sea, como sempre
    let trade = '';
    if (t) { const d = document.createElement('div'); d.innerHTML = ph0(s); const c = d.querySelector('.sea-trade'); trade = c ? c.outerHTML : ''; }
    else trade = `<div class="card sea-trade"><div class="sec">📦 Porão</div><p class="dt-desc">Nenhum transporte seu está neste píer. O porão é o do transporte que está aqui.</p></div>`;
    // zarpar: no seu transporte (o que está aqui) ou numa passagem
    const mode = t && UI.sel.ptMode !== 'pass' ? 'own' : 'pass';
    const ds = this.dests(s), canoe = t && t.kind === 'canoe';
    const sw = t ? `<div class="act-row sea-mode"><button class="${mode === 'own' ? 'primary' : ''}" data-act="sea" data-op="mode" data-k="own" data-s="${sid}">${SHIPS[t.kind].icon} ${esc(t.name)}</button><button class="${mode === 'pass' ? 'primary' : ''}" data-act="sea" data-op="mode" data-k="pass" data-s="${sid}">🎟️ Passagem</button></div>` : '';
    const dests = ds.map((d, i) => { const off = mode === 'own' ? canoe && d.far : P.gold < this.fare(d);
      return `<button data-act="sea" data-op="sail" data-s="${sid}" data-i="${i}" ${off ? 'disabled' : ''}>${d.far ? '🌍' : '⚓'} ${esc(d.name)} <small>${d.dist} léguas${mode === 'pass' ? ` · ${this.fare(d)} 🪙` : canoe && d.far ? ' · a canoa não vai ao mar aberto' : ''}</small></button>`; }).join('');
    const goTitle = mode === 'own' ? `🧭 Zarpar: ${SHIPS[t.kind].icon} ${SHIPS[t.kind].name} <span>${canoe ? 'só o mesmo continente' : 'tempestades e piratas no caminho'}</span>` : '🎟️ Passagem num mercante <span>vá como passageiro; 🌍 = outro continente</span>';
    return `<div class="card sea-yard"><div class="sec">⛵ Estaleiro e as suas vagas</div>${slots}${mine}${launch}${yard}</div>${trade}<div class="card sea-go"><div class="sec">${goTitle}</div>${sw}<div class="act-row sea-dests">${dests}</div></div>`;
  };
  // zarpar: no transporte deste píer (ou de passagem); ao chegar, ele fica no píer do porto de destino
  const sl0 = Sea.sail.bind(Sea);
  Sea.sail = function (sid, di) {
    const from = World.structs[sid]; if (!from) return;
    const t = UI.sel.ptMode !== 'pass' ? Cais.pick(from) : null, d = this.dests(from)[di];
    if (t && d && t.kind === 'canoe' && d.far) { UI.msg('🛶 A canoa não aguenta o mar aberto: para o outro continente, vá de barco à vela, de navio ou de passagem.', 'bad'); return; }
    G.ship = t; if (t) t.voyFrom = from.okey;
    sl0(sid, di);
    if (G.voyage && t && !G.voyage.pass) { t.at = null; G.voyage.tid = t.id; } else if (t) { delete t.voyFrom; }
  };
  const ar0 = Sea.arrive.bind(Sea);
  Sea.arrive = function () {
    const V = G.voyage, t = V && !V.pass ? G.ship : null, s = V ? World.structs[V.d.sid] : null;
    const r = ar0();
    if (t) { t.at = s && !s.removed ? s.okey : t.voyFrom || null; delete t.voyFrom; if (V && V.log) V.log.push(`⚓ ${SHIPS[t.kind].icon} ${SHIPS[t.kind].name} ${t.name}: ficou no píer.`); }
    return r;
  };
  const wr0 = Sea.wreck.bind(Sea);
  Sea.wreck = function (...a) { const t = G.ship; const r = wr0(...a); if (t) { Cais.F().list = Cais.list().filter(x => x !== t); } return r; };
  const sel0 = Sea.sellShip.bind(Sea);
  Sea.sellShip = function () { const t = G.ship; if (!t) return sel0(); const s = Cais.port(t); if (s) Cais.sell(t.id, s); };
  Sea.buy = function (kind) { const s = UI.cur && UI.cur.fn === 'showPort' ? World.structs[UI.cur.args[0]] : null; Cais.buy(kind, s); };

  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'cais') {
      if (d.op === 'board') { const s = World.structs[+d.s], t = Cais.list().find(x => x.id === +d.t); UI.close(); Cais.board(t, s); }
      return;
    }
    if (a !== 'sea') return a0(a, d);
    const s = World.structs[+d.s];
    if (s && s.type === 'port' && !G.voyage && !P.sailing) Cais.pick(s);
    const re = () => { if (UI.cur && UI.cur.fn === 'showPort') UI.showPort(+d.s); };
    switch (d.op) {
      case 'slot': Cais.buySlot(); return re();
      case 'buy': Cais.buy(d.k, s); return re();
      case 'launch': Cais.launch(s); return re();
      case 'use': UI.sel.ptShip = +d.t; Cais.pick(s); return re();
      case 'mode': UI.sel.ptMode = d.k; return re();
      case 'sellship': Cais.sell(+d.t, s); return re();
      case 'repair': { const t = Cais.list().find(x => x.id === +d.t); if (t) { G.ship = t; Sea.repair(); Cais.pick(s); } return re(); }
    }
    return a0(a, d);
  };

  // ---------------------------------------------------------------- o jogo salvo guarda os transportes
  const sn0 = Game.snapshot.bind(Game);
  Game.snapshot = function (...a) { const s = sn0(...a); if (s && typeof s === 'object') { s.fleet = G.fleet || null; s.ship = null; } return s; };
  const ld0 = Game.load.bind(Game);
  Game.load = async function (slot, onProgress, data) {
    const s = data || Saves.read(slot);
    const r = await ld0(slot, onProgress, s);
    if (G.state === 'play') {
      try {
        G.fleet = s && s.fleet ? s.fleet : null; const F = Cais.F();
        if (!(s && s.fleet)) { // jogo antigo: o navio e o barco a remo da mochila vão para o píer mais perto, cada um com a sua vaga
          const p = Cais.nearestPort(P.x / TILE, P.y / TILE), at = p ? p.okey : null;
          if (s && s.ship && SHIPS[s.ship.kind]) { Cais.make(s.ship.kind, at, { name: s.ship.name, hull: s.ship.hull, hold: s.ship.hold || {} }); F.slots++; }
          if (Inv.count('boat') > 0) { Inv.add('boat', -1); Cais.make('canoe', at); F.slots++; }
        }
        Cais.fix(); G.ship = null;
        // salvo navegando: o herói desce no píer onde o transporte ficou
        const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE);
        if (World.inb(tx, ty) && World.isWater(World.tile(tx, ty)) && World.tile(tx, ty) !== T.BRIDGE) {
          const p = Cais.nearestPort(tx, ty); if (p) { const tp = Ports.tip(p); P.x = tp.x * TILE; P.y = (tp.y + 0.2) * TILE; }
        }
      } catch (e) { console.error(e); }
    }
    return r;
  };
  const ng0 = Game.newGame.bind(Game);
  Game.newGame = async function (...a) { G.fleet = { slots: 0, seq: 0, list: [] }; return ng0(...a); };
}
