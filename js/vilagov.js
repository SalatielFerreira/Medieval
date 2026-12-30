'use strict';
// 🏘️ O poder do governador na vila que ele governa (Reinado → a vila):
//  • 💰 Economia (aba Infraestrutura): o imposto da vila (até o teto que o rei libera: mais lealdade e mais relação com o
//    reino, teto maior; vila livre ou do seu reino, até 25%) enche o caixa, mas pesa no poder econômico e na eleição; o
//    incentivo ao comércio sai do caixa e aquece a economia.
//  • 🪖 Guarda própria e patrulha (aba Militar): soldados pagos pelo caixa (somam na defesa da vila quando ela é atacada)
//    e a ronda pelas ruas; os dois (e a vila cercada) dão chance de expulsar os saqueadores.
//  • 🧱 Cercar a vila: a muralha em volta dos quarteirões de uma vez só, num quadrado perfeito, com o portão só na estrada
//    principal (a linha precisa estar livre de árvores, plantas, pedras e construções); os portões da vila
//    (aberto, fechado, pedágio, revista e toque de recolher) se decidem todos juntos ali.
//  • As muralhas de antes da regra do quadrado (uma volta torta, portão em cada estrada) são desfeitas uma vez, e o
//    que custaram volta para o caixa da vila (ou o tesouro, no castelo).
const VG_TAX = [0, 5, 10, 15, 20, 25];
const VG_AID = [[0, 'Nenhum', 0], [30, 'Pequeno', 10], [80, 'Grande', 25]];      // custo por mês · poder econômico
const VG_PATROL = [[0, 'Sem ronda', 0], [20, 'Ronda', 15], [50, 'Ronda reforçada', 30]]; // custo por mês · chance contra saque (%)
const VG_GUARD_PAY = 12, VG_WALL_COST = 4, VG_GATE_COST = 80;
const VilaGov = {
  G(v) { return v.gv || (v.gv = { tax: 0, aid: 0, patrol: 0, guard: 0 }); },
  peek(v) { return (v && v.gv) || { tax: 0, aid: 0, patrol: 0, guard: 0 }; },
  mine(vi) { return VillageDef.mine(vi); },
  // ---------------------------------------------------------------- economia
  // o teto do imposto que o rei libera (e por quê)
  cap(vi) {
    const v = World.villages[vi], c = !v.free && G.civs[v.civ];
    if (!c || c.dead) return { cap: 25, why: ['vila livre: você decide sozinho'] };
    if (c.ruler === 'player') return { cap: 25, why: ['o reino é seu'] };
    const loyal = typeof Gov !== 'undefined' && Gov.realmVillage(v) ? Gov.loyal(vi) : 50, rel = c.relation || 0;
    const why = [`${CIV_DEFS[v.civ].short} libera 10%`]; let cap = 10;
    if (loyal >= 60) { cap += 5; why.push(`+5% pela lealdade do povo (${Math.round(loyal)})`); } else why.push(`lealdade ${Math.round(loyal)}: com 60+, +5%`);
    if (rel >= 50) { cap += 5; why.push(`+5% pela relação com você (${Math.round(rel)})`); } else why.push(`relação ${Math.round(rel)}: com 50+, +5%`);
    return { cap, why };
  },
  adults(vi) { return People.residents(vi).filter(p => p.age >= 16).length; },
  taxIncome(vi, t) { const v = World.villages[vi], tax = t === undefined ? this.peek(v).tax : t; return Math.round(this.adults(vi) * tax / 100 * 8); },
  // ---------------------------------------------------------------- guarda e defesa
  guardMax(vi) { const v = World.villages[vi]; return Math.min(12, 2 + 2 * (v.level || 1)); },
  costs(vi) { const g = this.peek(World.villages[vi]); return { aid: VG_AID[g.aid][0], patrol: VG_PATROL[g.patrol][0], guard: g.guard * VG_GUARD_PAY }; },
  cost(vi) { const c = this.costs(vi); return c.aid + c.patrol + c.guard; },
  enclosed(vi) { const r = this.ring(vi); return r.total > 0 && (r.done / r.total) >= 0.8; },
  // chance (0–0,9) de a vila expulsar quem vem saquear
  repel(vi) { const v = World.villages[vi], g = this.peek(v); return Math.min(0.9, g.guard * 0.05 + VG_PATROL[g.patrol][2] / 100 + (this.enclosed(vi) ? 0.2 : 0)); },
  // ---------------------------------------------------------------- cercar a vila (e o castelo)
  // A muralha é um quadrado perfeito: na vila, 3 blocos para fora dos imóveis (a estrada em volta deles tem 2); no
  // castelo, 3 blocos para fora do castelo e dos prédios dele. Na linha não pode haver árvore, planta, pedra nem
  // construção: é preciso tirar tudo da frente antes de erguer. A água e o penhasco fecham o lado sozinhos. O portão vai
  // só na estrada principal (a que leva aos outros reinos, um portão da largura da estrada); as outras estradas que
  // cruzam a linha são fechadas pelo muro e religadas por fora até o portão.
  ringOf(b) { return b ? this.square(b) : { walls: [], gates: [], block: [], done: 0, total: 0 }; },
  // a vila: os imóveis construídos dela, 3 blocos para fora, e o lado menor cresce até virar quadrado
  vbox(vi) {
    const v = World.villages[vi]; if (!v) return null;
    let x0 = v.x - 1, y0 = v.y - 1, x1 = v.x + 1, y1 = v.y + 1;
    // (os imóveis dela e o que está nos lotes dela, como os templos das sociedades; o castelo e os prédios dele, não)
    const near = s => TownPlan.inBox(v, s.x, s.y) && TownPlan.nearestV(s.x, s.y) === vi;
    for (const s of World.structs) {
      if (!s || s.removed || s.hidden || !s.w || !s.h || s.owner === 'player' || s.rf !== undefined || /wall|gate|tower|fence|pier|dock/.test(s.type)) continue;
      if (s.type === 'castle' || PACK_CASTLE.includes(s.type) || ['port', 'camp', 'bandit_camp', 'cave', 'bridge'].includes(s.type)) continue;
      if (s.village !== vi && !near(s)) continue;
      x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + s.w - 1); y1 = Math.max(y1, s.y + s.h - 1);
    }
    return this.bestSquare(x0, y0, x1, y1, vi);
  },
  // o quadrado que cerca o retângulo (3 a 6 blocos para fora; o lado menor cresce para um lado ou para o outro): o que
  // tem menos coisas no caminho (construção pesa mais que árvore); empatado, o menor e mais centrado
  bestSquare(x0, y0, x1, y1, own) {
    let best = null, bs = Infinity;
    for (let m = 3; m <= 6; m++) {
      const a = { x0: x0 - m, y0: y0 - m, x1: x1 + m, y1: y1 + m }, w = a.x1 - a.x0, h = a.y1 - a.y0, d = Math.abs(w - h);
      for (let off = 0; off <= d; off++) {
        const b = Object.assign({}, a);
        if (w > h) { b.y0 -= off; b.y1 += d - off; } else if (h > w) { b.x0 -= off; b.x1 += d - off; }
        const sc = this.lineCost(b, own) + (m - 3) * 2 + Math.abs(off - d / 2) * 0.1;
        if (sc < bs) { bs = sc; best = b; b.own = own; }
      }
    }
    return best;
  },
  // o custo da linha: construção e outro cercado pesam muito, árvore pesa pouco; a volta já toda murada é a preferida
  lineCost(b, own) {
    let n = 0, open = 0; const rm = typeof Fort !== 'undefined' ? (Fort.all(), Fort.rmap) : null, W = WORLD_W;
    for (const p of this.line(b)) {
      if (!World.inb(p.x, p.y)) { n += 1000; open++; continue; }
      const i = World.idx(p.x, p.y), s = World.blocker(i), t = World.tiles[i];
      if (rm && rm.has(i)) { n += 1000; open++; continue; } // (por dentro de outro cercado: cortaria a muralha dele)
      // a muralha de outro cercado: correndo na mesma linha, é parede comum (vale); atravessando a linha, cortaria o outro
      if (s && (Gate.wallPiece(s) || s.type === 'vgate')) { if (s.village !== own || s.rf !== undefined) { const wp = (x, y) => { const q = World.inb(x, y) && World.blocker(World.idx(x, y)); return !!q && (Gate.wallPiece(q) || q.type === 'vgate'); }; if (wp(p.x + p.ox, p.y + p.oy) || wp(p.x - p.ox, p.y - p.oy)) n += 1000; } continue; }
      if (t === T.BRIDGE || World.isWater(t) || !TINFO[t].walk) continue;
      open++;
      if (s) n += 1000; else if (World.obj[i]) n += 10;
    }
    return open ? n : -1;
  },
  ring(vi) { return this.ringOf(this.vbox(vi)); },
  // a volta, bloco a bloco (cada canto uma vez), com o lado de fora de cada um
  line(b) {
    const out = [];
    for (let x = b.x0; x <= b.x1; x++) out.push({ x, y: b.y0, ox: 0, oy: -1 });
    for (let y = b.y0 + 1; y <= b.y1; y++) out.push({ x: b.x1, y, ox: 1, oy: 0 });
    for (let x = b.x1 - 1; x >= b.x0; x--) out.push({ x, y: b.y1, ox: 0, oy: 1 });
    for (let y = b.y1 - 1; y > b.y0; y--) out.push({ x: b.x0, y, ox: -1, oy: 0 });
    return out;
  },
  square(b) {
    const out = { walls: [], gates: [], block: [], done: 0, total: 0, box: b }, L = this.line(b), cross = [], own = b.own;
    let gate = false;
    L.forEach((p, n) => {
      if (!World.inb(p.x, p.y)) return;
      const i = World.idx(p.x, p.y), t = World.tiles[i], s = World.blocker(i);
      if (s && (Gate.wallPiece(s) || s.type === 'vgate')) { out.done++; out.total++; if (s.type === 'vgate' && (own === undefined || s.village === own)) gate = true; return; } // (o portão de outro cercado na parede comum liga um ao outro: não é o nosso)
      if (t === T.BRIDGE || World.isWater(t) || !TINFO[t].walk) return; // água, ponte e penhasco: o lado já está fechado
      out.total++;
      if (s) { out.block.push({ x: p.x, y: p.y, s }); return; }
      if (World.obj[i]) { out.block.push({ x: p.x, y: p.y }); return; }
      // a estrada que atravessa (estrada dos dois lados da linha) pede portão; a que corre junto da linha vira muro
      if (t === T.ROAD) { const rd = (x, y) => { const q = World.tile(x, y); return q === T.ROAD || q === T.BRIDGE; }; if (rd(p.x + p.ox, p.y + p.oy) && rd(p.x - p.ox, p.y - p.oy)) cross.push(Object.assign({ n }, p)); else out.walls.push({ x: p.x, y: p.y, road: true }); return; }
      out.walls.push({ x: p.x, y: p.y });
    });
    // as estradas que cruzam: cada travessia é um trecho seguido da linha (a estrada de 2 dá 2 blocos)
    const groups = [];
    for (const c of cross) { const g = groups[groups.length - 1]; if (g && c.n === g[g.length - 1].n + 1) g.push(c); else groups.push([c]); }
    if (groups.length > 1 && cross[0].n === 0 && cross[cross.length - 1].n === L.length - 1) groups[0] = groups.pop().concat(groups[0]); // (a volta fecha no canto)
    let main = gate ? null : this.mainRoad(groups, b);
    if (main && main.length > 2) { const m = (main.length - 1) >> 1, keep = main.slice(m, m + 2); for (const c of main) if (!keep.includes(c)) out.walls.push({ x: c.x, y: c.y, road: true }); groups.splice(groups.indexOf(main), 1, keep); main = keep; } // (o portão tem a largura da estrada: 2)
    for (const g of groups) for (const c of g) (g === main ? out.gates : out.walls).push(g === main ? { x: c.x, y: c.y, ox: c.ox, oy: c.oy } : { x: c.x, y: c.y, road: true });
    // nenhuma estrada atravessa a linha: o portão vai no trecho de estrada da linha que leva mais perto de outro reino
    // (ou, sem estrada nenhuma, no bloco da linha mais perto da porta de um castelo de fora)
    if (!gate && !out.gates.length && out.walls.length) {
      const pos = new Map(L.map(p => [p.x + ',' + p.y, p]));
      const rw = out.walls.filter(p => p.road).map(p => [Object.assign({}, pos.get(p.x + ',' + p.y), { w: p })]);
      let pick = rw.length ? this.mainRoad(rw, b) : null;
      if (!pick) {
        const doors = (World.capitals || []).filter(c => c && c.door && !(c.door.x >= b.x0 && c.door.x <= b.x1 && c.door.y >= b.y0 && c.door.y <= b.y1));
        let bd = Infinity; for (const p of out.walls) { const d = Math.min(...doors.map(c => Math.abs(c.door.x - p.x) + Math.abs(c.door.y - p.y)), 1e9); if (d < bd) { bd = d; pick = [Object.assign({}, pos.get(p.x + ',' + p.y), { w: p })]; } }
      }
      if (pick) { const c = pick[0], w = c.w || out.walls.find(p => p.x === c.x && p.y === c.y); out.walls.splice(out.walls.indexOf(w), 1); out.gates.push({ x: c.x, y: c.y, ox: c.ox, oy: c.oy }); }
    }
    return out;
  },
  // a estrada principal: a travessia de onde, por fora, se chega mais perto pela estrada à porta de um castelo (de outro
  // reino, na volta de um castelo); empatado, a que leva à rede maior
  mainRoad(groups, b) {
    if (!groups.length) return null;
    const W = WORLD_W, inBox = (x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
    const doors = new Set(); (World.capitals || []).forEach(c => { if (c && c.door && !inBox(c.door.x, c.door.y)) doors.add(World.idx(c.door.x, c.door.y)); });
    let best = null, bd = Infinity, bn = -1;
    for (const g of groups) {
      const D = new Map(), q = [];
      for (const c of g) { const nx = c.x + c.ox, ny = c.y + c.oy; if (!World.inb(nx, ny)) continue; const k = World.idx(nx, ny); const t = World.tiles[k]; if ((t === T.ROAD || t === T.BRIDGE) && !D.has(k)) { D.set(k, 1); q.push(k); } }
      let d = Infinity;
      for (let h = 0; h < q.length && q.length < 30000; h++) {
        const k = q[h]; if (doors.has(k)) { d = D.get(k); break; }
        const x = k % W, y = (k / W) | 0;
        for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy; if (!World.inb(nx, ny) || inBox(nx, ny)) continue; const m = World.idx(nx, ny); if (D.has(m)) continue; const t = World.tiles[m]; if (t !== T.ROAD && t !== T.BRIDGE) continue; D.set(m, D.get(k) + 1); q.push(m); }
      }
      if (d < bd || (d === bd && q.length > bn)) { best = g; bd = d; bn = q.length; }
    }
    return best;
  },
  encloseCost(vi) { const r = this.ring(vi); return r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST; },
  // o que está no caminho da muralha (e um aviso apontando o mais perto de você)
  blockMsg(r, name) {
    const objs = r.block.filter(p => !p.s).length, sts = r.block.length - objs;
    const px = P.x / TILE, py = P.y / TILE, near = r.block.slice().sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py))[0];
    if (near) G.ping = { x: near.x + 0.5, y: near.y + 0.5, name: 'Muralha: tire isto da frente' };
    return `🌳 A muralha de ${name} é um quadrado perfeito e a linha precisa estar livre: tire da frente ${[objs ? `${objs} ${objs === 1 ? 'árvore, planta ou pedra' : 'árvores, plantas ou pedras'}` : '', sts ? `${sts} ${sts === 1 ? 'bloco de construção' : 'blocos de construção'}` : ''].filter(Boolean).join(' e ')} (o mais perto está marcado no mapa).`;
  },
  enclose(vi) {
    const v = World.villages[vi]; if (!v || !this.mine(vi)) return false;
    const r = this.ring(vi), cost = r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST;
    if (r.block.length) { UI.msg(this.blockMsg(r, v.name), 'bad'); return false; }
    if (!r.walls.length && !r.gates.length) { UI.msg(`🧱 ${v.name} já está cercada.`); return false; }
    if (NpcWorks.fundOf(vi) < cost) { UI.msg(`🧱 Cercar ${v.name} custa ${cost.toLocaleString('pt-BR')} 🪙 do caixa (tem ${Math.floor(NpcWorks.fundOf(vi)).toLocaleString('pt-BR')}).`, 'bad'); return false; }
    return this.build(r, vi, cost => { if (NpcWorks.fundOf(vi) < cost) { UI.msg(`🧱 Cercar ${v.name} custa ${cost.toLocaleString('pt-BR')} 🪙 do caixa.`, 'bad'); return false; } NpcWorks.addFund(vi, -cost); Gov.spent(vi, '🧱 Muralha em volta', cost); return true; }, v.name);
  },
  // ergue a volta; pay(custo) cobra. As estradas fechadas pelo muro são religadas por fora até o portão.
  build(r, vi, pay, name) {
    const px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE); // o muro não vai onde você está parado
    if (!pay(r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST)) return false;
    for (const p of r.walls) {
      if (p.x === px && p.y === py) continue;
      const i = World.idx(p.x, p.y);
      if (p.road) { const g = Urban.groundOf(i); World.tiles[i] = g; Urban.E().roads[i] = g; if (World.roadLv) World.roadLv[i] = 0; if (G.urban && G.urban.lane) delete G.urban.lane[i]; }
      World.obj[i] = 0; World.freeHidden(i); Urban.addCivic('vwall', p.x, p.y, vi);
    }
    for (const p of r.gates) { const s = Urban.addCivic('vgate', p.x, p.y, vi); if (s) { const d = Gate.data(s); d.auto = true; Gate.apply(s); } }
    const b = r.box; World.touchArea(b.x0 - 1, b.y0 - 1, b.x1 - b.x0 + 3, b.y1 - b.y0 + 3); World.chunks.clear(); if (typeof Fort !== 'undefined') Fort.dirty = true;
    if (r.walls.some(p => p.road)) { try { Estradas.tidy(true); } catch (e) { console.error(e); } }
    Sound.play('build');
    const ng = r.gates.length ? 1 : 0;
    UI.msg(`🧱 ${name} foi cercad${/^Castelo/.test(name) ? 'o' : 'a'}: ${r.walls.length} trechos de muralha${ng ? ' e o portão na estrada principal' : ''}.`, 'gold');
    return true;
  },
  // ---------------------------------------------------------------- o rei cerca o castelo (com os prédios dele)
  castleBox(ci) {
    const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); if (!cs) return null;
    let x0 = cs.x, y0 = cs.y, x1 = cs.x + cs.w - 1, y1 = cs.y + cs.h - 1;
    for (const s of World.structs) if (s && !s.removed && !s.hidden && s.owner === ci && PACK_CASTLE.includes(s.type) && U.dist(s.x, s.y, cs.x, cs.y) < 50) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + s.w - 1); y1 = Math.max(y1, s.y + s.h - 1); }
    const c = G.civs[ci]; return this.bestSquare(x0, y0, x1, y1, c && c.capVi !== undefined && World.villages[c.capVi] ? c.capVi : -1);
  },
  castleRing(ci) { return this.ringOf(this.castleBox(ci)); },
  castleEnclose(ci) {
    const c = G.civs[ci]; if (!c || c.ruler !== 'player') return false;
    const r = this.castleRing(ci), name = 'Castelo de ' + CIV_DEFS[ci].short;
    if (r.block.length) { UI.msg(this.blockMsg(r, 'o castelo'), 'bad'); return false; }
    if (!r.walls.length && !r.gates.length) { UI.msg('🧱 O castelo já está cercado.'); return false; }
    const vi = c.capVi !== undefined && World.villages[c.capVi] ? c.capVi : -1;
    return this.build(r, vi, cost => { if (c.treasury < cost) { UI.msg(`🧱 Cercar o castelo custa ${cost.toLocaleString('pt-BR')} 🪙 do tesouro.`, 'bad'); return false; } c.treasury -= cost; return true; }, name);
  },
  // o aviso do que está no caminho da muralha (no cartão)
  blockNote(r) {
    if (!r.block.length) return '';
    const objs = r.block.filter(p => !p.s).length, sts = r.block.length - objs;
    return `<br><b class="vg-block">🌳 Na linha da muralha: ${[objs ? `${objs} ${objs === 1 ? 'árvore, planta ou pedra' : 'árvores, plantas ou pedras'}` : '', sts ? `${sts} ${sts === 1 ? 'bloco de construção' : 'blocos de construção'}` : ''].filter(Boolean).join(' e ')}: tire da frente para poder cercar</b>`;
  },
  castleCard(ci) {
    const c = G.civs[ci], r = this.castleRing(ci), cost = r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST, pct = r.total ? Math.round(r.done / r.total * 100) : 0;
    return `<div class="card vg-walls vg-castle"><div class="sec">🧱 Muralha do castelo <span>${pct}% cercado</span></div><div class="vg-bar"><i style="width:${pct}%"></i></div>
      <div class="vg-row"><b>🏰 Cercar o castelo e os prédios dele</b><small>${r.walls.length || r.gates.length ? `um quadrado perfeito: catedral, banco, cemitério, arena e prisão ficam dentro · faltam ${r.walls.length} trechos${r.gates.length ? ' e o portão (só na estrada principal)' : ''} · do tesouro${VilaGov.blockNote(r)}` : 'o castelo já está todo cercado'}</small>
        <div class="vg-opts"><button class="primary" data-act="vg" data-op="castle" data-c="${ci}" ${cost > 0 && c.treasury >= cost ? '' : 'disabled'}>🧱 Cercar o castelo${cost ? ` · ${cost.toLocaleString('pt-BR')} 🪙` : ''}</button></div></div></div>`;
  },
  side(vi, s) { const v = World.villages[vi], dx = s.x - v.x, dy = (s.y - v.y) * 1.25; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'leste' : 'oeste') : (dy > 0 ? 'sul' : 'norte'); },
  gates(vi) { return Gate.list().filter(s => (Gate.homeVillage ? Gate.homeVillage(s) : s.village) === vi); },
  // os portões da vila todos de uma vez
  gatesAll(vi, k, val) {
    if (!this.mine(vi)) return;
    for (const s of this.gates(vi)) { if (s.pgate) continue; const d = Gate.data(s); if (k === 'manual') d.manual = val === 'auto' ? null : val; else if (k === 'toll') d.toll = +val; else d[k] = val === '1'; Gate.apply(s); }
  },
  // ---------------------------------------------------------------- o mês
  monthTick() {
    World.villages.forEach((v, vi) => {
      if (!v || !v.gv || v.ruin >= 3) return;
      const g = v.gv;
      if (!this.mine(vi)) { g.tax = Math.min(g.tax, this.cap(vi).cap); return; }
      const c = this.cap(vi).cap; if (g.tax > c) { g.tax = VG_TAX.filter(t => t <= c).pop(); UI.msg(`🧾 O teto do imposto de ${v.name} caiu: agora ${g.tax}%.`, 'bad'); }
      const inc = this.taxIncome(vi);
      if (inc > 0 && typeof Gov !== 'undefined') Gov.toFund(vi, inc, 'tax');
      if (typeof Politics !== 'undefined' && Politics.addDeed) Politics.addDeed(vi, 'player', g.tax === 0 ? 1 : g.tax >= 20 ? -3 : g.tax >= 15 ? -1 : 0);
      // as despesas: sem caixa, sai primeiro o incentivo, depois a ronda, depois os guardas um a um
      let cut = false;
      while (this.cost(vi) > NpcWorks.fundOf(vi)) { cut = true; if (g.aid) g.aid = 0; else if (g.patrol) g.patrol = 0; else if (g.guard) g.guard--; else break; }
      if (cut) UI.msg(`🏦 O caixa de ${v.name} não cobriu tudo: o governo cortou despesas (incentivo, ronda ou guardas).`, 'bad');
      const k = this.costs(vi);
      for (const [lab, n] of [['🎁 Incentivo ao comércio', k.aid], ['🔦 Ronda', k.patrol], ['🪖 Guarda da vila', k.guard]]) if (n) { NpcWorks.addFund(vi, -n); Gov.spent(vi, lab, n); }
    });
  },
  // ---------------------------------------------------------------- os quadros
  econCard(vi) {
    const v = World.villages[vi], g = this.peek(v), cp = this.cap(vi), mine = this.mine(vi), esc = UI.esc.bind(UI);
    const B = (op, val, label, on, ok = true, tip = '') => `<button class="${on ? 'on' : ''}" data-act="vg" data-op="${op}" data-v="${vi}" data-n="${val}" ${mine && ok ? '' : 'disabled'} ${tip ? `title="${esc(tip)}"` : ''}>${label}</button>`;
    return `<div class="card vg-econ"><div class="sec">💰 Economia da vila <span>teto do rei: ${cp.cap}%</span></div>
      <div class="vg-row"><b>🧾 Imposto da vila: ${g.tax}%</b><small>${this.adults(vi)} adultos · +${this.taxIncome(vi)} 🪙/mês no caixa · pesa no poder econômico (−${g.tax * 2}) e na eleição</small>
        <div class="vg-opts">${VG_TAX.map(t => B('tax', t, t + '%', g.tax === t, t <= cp.cap, t > cp.cap ? `Acima do teto liberado pelo rei (${cp.cap}%)` : `+${this.taxIncome(vi, t)} 🪙/mês`)).join('')}</div>
        <small class="vg-why" title="${esc(cp.why.join(' · '))}">👑 ${esc(cp.why.join(' · '))}</small></div>
      <div class="vg-row"><b>🎁 Incentivo ao comércio: ${VG_AID[g.aid][1]}</b><small>sai do caixa todo mês · aquece as lojas e as feiras (+poder econômico)</small>
        <div class="vg-opts">${VG_AID.map(([c, l, p], i) => B('aid', i, `${l}${c ? ` · ${c} 🪙` : ''}`, g.aid === i, true, p ? `+${p} de poder econômico` : '')).join('')}</div></div>
      <div class="vg-sum"><span>📥 imposto <b>+${this.taxIncome(vi)}</b></span><span>📤 despesas do governo <b>−${this.cost(vi)}</b></span><span>🏦 caixa <b>${Math.floor(NpcWorks.fundOf(vi)).toLocaleString('pt-BR')}</b></span></div></div>`;
  },
  guardCard(vi) {
    const v = World.villages[vi], g = this.peek(v), mine = this.mine(vi), max = this.guardMax(vi);
    const B = (op, val, label, on, ok = true) => `<button class="${on ? 'on' : ''}" data-act="vg" data-op="${op}" data-v="${vi}" data-n="${val}" ${mine && ok ? '' : 'disabled'}>${label}</button>`;
    return `<div class="card vg-guard"><div class="sec">🪖 Guarda da vila <span>chance de expulsar saqueadores: ${Math.round(this.repel(vi) * 100)}%</span></div>
      <div class="vg-row"><b>🪖 Soldados da vila: ${g.guard}/${max}</b><small>${VG_GUARD_PAY} 🪙 por mês cada, do caixa · lutam na defesa da vila (+${g.guard} defensores) · cada um +5% contra saque</small>
        <div class="vg-opts vg-num">${B('guard', g.guard - 1, '−', false, g.guard > 0)}<i>${g.guard}</i>${B('guard', g.guard + 1, '+', false, g.guard < max)}<small>${g.guard * VG_GUARD_PAY} 🪙/mês</small></div></div>
      <div class="vg-row"><b>🔦 Ronda pelas ruas: ${VG_PATROL[g.patrol][1]}</b><small>o povo dorme tranquilo e os ladrões pensam duas vezes</small>
        <div class="vg-opts">${VG_PATROL.map(([c, l, p], i) => B('patrol', i, `${l}${c ? ` · ${c} 🪙` : ''}`, g.patrol === i)).join('')}</div></div>
      <small class="muted">Sem caixa no fim do mês, o governo corta: primeiro o incentivo, depois a ronda, depois os soldados.</small></div>`;
  },
  wallCard(vi) {
    const v = World.villages[vi], mine = this.mine(vi), r = this.ring(vi), cost = r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST, esc = UI.esc.bind(UI);
    const gs = this.gates(vi), pct = r.total ? Math.round(r.done / r.total * 100) : 0;
    const d0 = gs.length ? Gate.data(gs[0]) : null, same = k => gs.length && gs.every(s => (Gate.peek(s) || {})[k] === (Gate.peek(gs[0]) || {})[k]);
    const B = (op, n, label, on, ok = true) => `<button class="${on ? 'on' : ''}" data-act="vg" data-op="${op}" data-v="${vi}" data-n="${n}" ${mine && ok ? '' : 'disabled'}>${label}</button>`;
    const state = s => { const d = Gate.peek(s) || {}; return d.manual === 'closed' ? '🔒 fechado' : d.manual === 'open' ? '🔓 aberto' : s.gateClosed ? '🔒 fechado agora' : '⚙️ automático'; };
    return `<div class="card vg-walls"><div class="sec">🧱 Muralha e portões <span>${pct}% cercada · ${gs.length} ${gs.length === 1 ? 'portão' : 'portões'}</span></div>
      <div class="vg-bar"><i style="width:${pct}%"></i></div>
      <div class="vg-row"><b>🧱 Cercar ${esc(v.name)}</b><small>${r.walls.length || r.gates.length ? `um quadrado perfeito em volta dos quarteirões · faltam ${r.walls.length} trechos de muralha${r.gates.length ? ' e o portão (só na estrada principal)' : ''} · ${VG_WALL_COST} 🪙 o trecho, ${VG_GATE_COST} 🪙 cada bloco do portão${this.blockNote(r)}` : 'a volta dos quarteirões já está fechada'}</small>
        <div class="vg-opts"><button class="primary" data-act="vg" data-op="enclose" data-v="${vi}" ${mine && cost > 0 && NpcWorks.fundOf(vi) >= cost ? '' : 'disabled'}>🧱 Cercar a vila${cost ? ` · ${cost.toLocaleString('pt-BR')} 🪙` : ''}</button><button data-act="vbuild">🏗️ Erguer à mão</button></div>
        <small class="muted">Vila cercada (80%+): +20% contra saque e o portão da vila mais forte num ataque. Em qualquer lugar do reino você também ergue muros e portões pelo Construir.</small></div>
      ${gs.length ? `<div class="vg-row"><b>🚪 Todos os portões</b>
        <div class="vg-opts">${B('gman', 'open', '🔓 Abertos', same('manual') && d0.manual === 'open')}${B('gman', 'auto', '⚙️ Automático', same('manual') && !d0.manual)}${B('gman', 'closed', '🔒 Fechados', same('manual') && d0.manual === 'closed')}</div>
        <div class="vg-opts"><small>🐫 Pedágio:</small>${GATE_TOLLS.map(t => B('gtoll', t, t + ' 🪙', same('toll') && d0.toll === t)).join('')}</div>
        <div class="vg-opts">${B('gcurfew', d0.curfew && same('curfew') ? 0 : 1, `🌙 Toque de recolher${same('curfew') && d0.curfew ? ' ✓' : ''}`, same('curfew') && d0.curfew)}${B('gsearch', d0.search && same('search') ? 0 : 1, `🔍 Revistar cargas${same('search') && d0.search ? ' ✓' : ''}`, same('search') && d0.search)}</div></div>
      <div class="vg-gl kscroll">${gs.map(s => { const d = Gate.peek(s) || {}; return `<div class="vg-g"><span>🚪</span><span><b>Portão ${this.side(vi, s)}</b><small>${state(s)} · pedágio ${d.toll || 0} 🪙 · ${d.lastMonth || 0} 🪙 no mês passado</small></span><button data-act="vg" data-op="gopen" data-v="${vi}" data-n="${s.id}">⚙️ Abrir</button></div>`; }).join('')}</div>`
        : '<p class="muted">A vila ainda não tem portão: cerque a vila ou erga um pelo Construir (sobre a estrada, entre muros).</p>'}</div>`;
  },
  act(d) {
    if (d.op === 'castle') { this.castleEnclose(+d.c); Sound.play('ui'); UI.refresh(); return; }
    const vi = +d.v, v = World.villages[vi], g = v && this.G(v); if (!v || !this.mine(vi)) return;
    const n = d.n;
    if (d.op === 'tax') { const t = +n; if (t > this.cap(vi).cap) { UI.msg(`🧾 O rei só libera até ${this.cap(vi).cap}%.`, 'bad'); return; } g.tax = t; }
    else if (d.op === 'aid') g.aid = U.clamp(+n, 0, VG_AID.length - 1);
    else if (d.op === 'patrol') g.patrol = U.clamp(+n, 0, VG_PATROL.length - 1);
    else if (d.op === 'guard') g.guard = U.clamp(+n, 0, this.guardMax(vi));
    else if (d.op === 'enclose') this.enclose(vi);
    else if (d.op === 'gman') this.gatesAll(vi, 'manual', n);
    else if (d.op === 'gtoll') this.gatesAll(vi, 'toll', n);
    else if (d.op === 'gcurfew') this.gatesAll(vi, 'curfew', n === '1' ? '1' : '0');
    else if (d.op === 'gsearch') this.gatesAll(vi, 'search', n === '1' ? '1' : '0');
    else if (d.op === 'gopen') { Gate.open(+n); return; }
    Sound.play('ui'); UI.refresh();
  },
};
{
  Month.on('VilaGov.monthTick', () => VilaGov.monthTick());
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) { if (a === 'vg') return VilaGov.act(d); return a0(a, d); };
  // o rei cerca o castelo (aba Exército)
  const ex0 = Reinado.T.exercito.bind(Reinado.T);
  Reinado.T.exercito = function (ci, ...a) { return ex0(ci, ...a) + VilaGov.castleCard(ci); };
  // o imposto e o incentivo entram no poder econômico (aparecem na lista, com o resto)
  const pa0 = VillageEcon.parts.bind(VillageEcon);
  VillageEcon.parts = function (vi) {
    const out = pa0(vi), v = World.villages[vi], g = VilaGov.peek(v);
    if (g.aid) out.push(['🎁', 'Incentivo do governador ao comércio', VG_AID[g.aid][2]]);
    if (g.patrol) out.push(['🔦', 'Ruas seguras (ronda)', g.patrol * 3]);
    if (g.tax) out.push(['🧾', `Imposto da vila (${g.tax}%)`, -g.tax * 2]);
    return out;
  };
  // os soldados da vila lutam na defesa dela
  const so0 = VillageDef.soldiers.bind(VillageDef);
  VillageDef.soldiers = function (vi) { return so0(vi) + (VilaGov.peek(World.villages[vi]).guard || 0); };
  // saque: a guarda, a ronda e a muralha podem expulsar os saqueadores (a vila não perde o crescimento do mês)
  const de0 = VillageEcon.delta.bind(VillageEcon);
  VillageEcon.delta = function (v, vi, happy, rich, raided) {
    if (raided && VilaGov.mine(vi) && Math.random() < VilaGov.repel(vi)) { raided = false; v.raid = null; UI.msg(`🛡️ A guarda de ${v.name} expulsou os saqueadores!`, 'gold'); }
    return de0(v, vi, happy, rich, raided);
  };
}

// ---------------------------------------------------------------- as muralhas de antes: desfeitas e devolvidas
// A volta de antes (vila: 16 × 13 blocos do centro, empurrada para fora pelas estradas e construções; castelo: 2 blocos
// em volta do castelo e dos prédios dele) não é um quadrado perfeito e tinha um portão em cada estrada. Uma vez em cada
// jogo salvo, os trechos e portões dela saem e o que custaram volta para quem pagou (o caixa da vila ou o tesouro).
const CERCA_V = 1;
Object.assign(VilaGov, {
  oldCastleBox(ci) {
    const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); if (!cs) return null;
    let x0 = cs.x, y0 = cs.y, x1 = cs.x + cs.w - 1, y1 = cs.y + cs.h - 1;
    for (const s of World.structs) if (s && !s.removed && !s.hidden && s.owner === ci && PACK_CASTLE.includes(s.type) && U.dist(s.x, s.y, cs.x, cs.y) < 50) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + s.w - 1); y1 = Math.max(y1, s.y + s.h - 1); }
    return { x0: x0 - 2, y0: y0 - 2, x1: x1 + 2, y1: y1 + 2 };
  },
  undoOld() {
    const pieces = World.structs.filter(s => s && !s.removed && (s.type === 'vwall' || s.type === 'vgate') && s.rf === undefined && typeof s.village === 'number' && s.village >= 0);
    if (!pieces.length) return 0;
    const band = (s, b) => s.x >= b.x0 - 3 && s.x <= b.x1 + 3 && s.y >= b.y0 - 3 && s.y <= b.y1 + 3 && !(s.x > b.x0 + 1 && s.x < b.x1 - 1 && s.y > b.y0 + 1 && s.y < b.y1 - 1);
    const civs = {}, vils = {}, gone = [];
    G.civs.forEach((c, ci) => { if (!c || c.dead) return; const b = this.oldCastleBox(ci); if (b) civs[ci] = b; });
    for (const s of pieces) {
      const v = World.villages[s.village]; if (!v) continue;
      const dx = Math.abs(s.x - v.x), dy = Math.abs(s.y - v.y);
      const onV = (dx >= 15 && dx <= 19 && dy <= 16) || (dy >= 12 && dy <= 16 && dx <= 19);
      const cb = !v.free && civs[v.civ], onC = cb && band(s, cb);
      if (!onV && !onC) continue;
      const cost = s.type === 'vgate' ? VG_GATE_COST : VG_WALL_COST;
      if (onC && !onV) civs['$' + v.civ] = (civs['$' + v.civ] || 0) + cost; else vils[s.village] = (vils[s.village] || 0) + cost;
      gone.push(s);
    }
    for (const s of gone) { Urban.record('remove', s, s.x, s.y); World.removeStruct(s); }
    const lines = [];
    for (const vi in vils) { NpcWorks.addFund(+vi, vils[vi]); const v = World.villages[vi]; if (v && v.lord === 'player') lines.push(`${v.name}: ${vils[vi].toLocaleString('pt-BR')} 🪙 de volta ao caixa`); }
    for (const k in civs) if (k[0] === '$') { const c = G.civs[+k.slice(1)]; if (c) { c.treasury = (c.treasury || 0) + civs[k]; if (c.ruler === 'player') lines.push(`Castelo de ${CIV_DEFS[+k.slice(1)].short}: ${civs[k].toLocaleString('pt-BR')} 🪙 de volta ao tesouro`); } }
    if (gone.length) { World.chunks.clear(); if (typeof Fort !== 'undefined') Fort.dirty = true; }
    if (lines.length) UI.msg(`🧱 As muralhas de antes foram desfeitas (agora a muralha é um quadrado perfeito, com o portão só na estrada principal): ${lines.join(' · ')}. Cerque de novo pelo Reinado.`, 'gold');
    return gone.length;
  },
});
{
  for (const k of ['newGame', 'load']) {
    const f0 = Game[k].bind(Game);
    Game[k] = async function (...a) {
      const r = await f0(...a);
      if (G.state === 'play') { const E = Urban.E(); if ((E.cerca | 0) < CERCA_V) { try { VilaGov.undoOld(); } catch (e) { console.error(e); } E.cerca = CERCA_V; } }
      return r;
    };
  }
}
