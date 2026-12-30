'use strict';
// 🏘️ O poder do governador na vila que ele governa (Reinado → a vila):
//  • 💰 Economia (aba Infraestrutura): o imposto da vila (até o teto que o rei libera: mais lealdade e mais relação com o
//    reino, teto maior; vila livre ou do seu reino, até 25%) enche o caixa, mas pesa no poder econômico e na eleição; o
//    incentivo ao comércio sai do caixa e aquece a economia.
//  • 🪖 Guarda própria e patrulha (aba Militar): soldados pagos pelo caixa (somam na defesa da vila quando ela é atacada)
//    e a ronda pelas ruas; os dois (e a vila cercada) dão chance de expulsar os saqueadores.
//  • 🧱 Cercar a vila: a muralha em volta dos quarteirões de uma vez só, com um portão em cada estrada que cruza; os
//    portões da vila (aberto, fechado, pedágio, revista e toque de recolher) se decidem todos juntos ali.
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
  // ---------------------------------------------------------------- cercar a vila
  // a volta dos quarteirões (3 blocos para fora: a estrada em volta dos imóveis tem 2): muro no chão livre, portão em cada estrada que cruza
  ring(vi) { const v = World.villages[vi]; return v ? this.ringBox(v.x - PLAN_HX - 3, v.y - PLAN_HY - 3, v.x + PLAN_HX + 3, v.y + PLAN_HY + 3) : { walls: [], gates: [], done: 0, total: 0 }; },
  // a volta de um retângulo (a vila ou o castelo com os prédios dele)
  // construção que se atravessa a pé (acampamento, roça...) na linha da volta: a volta passa por fora dela
  widen(x0, y0, x1, y1) {
    const nb = b => b && !Gate.wallPiece(b) && b.type !== 'vgate' && (b.blocks === false || (CIV_STRUCTS[b.type] && CIV_STRUCTS[b.type].blocks === false));
    for (let it = 0; it < 6; it++) {
      let hit = null;
      const at = (x, y) => { if (hit || !World.inb(x, y)) return; const b = World.blocker(World.idx(x, y)); if (nb(b)) hit = b; };
      for (let x = x0; x <= x1; x++) { at(x, y0); at(x, y1); }
      for (let y = y0; y <= y1; y++) { at(x0, y); at(x1, y); }
      if (!hit) break;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = hit.w || 1, h = hit.h || 1;
      if (hit.x + w / 2 < cx) x0 = Math.min(x0, hit.x - 1); else x1 = Math.max(x1, hit.x + w);
      if (hit.y + h / 2 < cy) y0 = Math.min(y0, hit.y - 1); else y1 = Math.max(y1, hit.y + h);
    }
    return [x0, y0, x1, y1];
  },
  ringBox(x0, y0, x1, y1) {
    [x0, y0, x1, y1] = this.widen(x0, y0, x1, y1);
    const out = { walls: [], gates: [], done: 0, total: 0 };
    const road = (x, y) => World.inb(x, y) && (World.tiles[World.idx(x, y)] === T.ROAD || World.tiles[World.idx(x, y)] === T.BRIDGE);
    const seen = new Set();
    // um bloco da volta: já murado conta; chão livre vira muro; estrada que cruza vira portão; estrada que corre junto da
    // linha empurra o muro 1 ou 2 blocos para fora (a estrada continua livre)
    const look = (x, y, ox, oy, push) => {
      if (!World.inb(x, y)) return;
      const i = World.idx(x, y); if (seen.has(i)) return; seen.add(i);
      const t = World.tiles[i], b = World.blocker(i);
      if (b && (Gate.wallPiece(b) || b.type === 'vgate')) { out.done++; out.total++; return; }
      if (t === T.BRIDGE || World.isWater(t) || !TINFO[t].walk || b) return; // ponte, água, montanha ou construção: fica o vão
      if (t === T.ROAD) {
        if (road(x + ox, y + oy) || !push) { out.total++; out.gates.push({ x, y, ox, oy }); return; } // a estrada sai da vila: portão
        if (road(x - ox, y - oy)) { out.total++; out.walls.push({ x, y, road: true }); return; } // rua de dentro que acaba na linha: o fim dela vira muro
        for (let k = 1; k <= 2; k++) { const nx = x + ox * k, ny = y + oy * k; if (!World.inb(nx, ny)) break; const j = World.idx(nx, ny), tt = World.tiles[j], bb = World.blocker(j); if (bb && (Gate.wallPiece(bb) || bb.type === 'vgate')) { if (!seen.has(j)) { seen.add(j); out.done++; out.total++; } return; } if (tt !== T.ROAD && TINFO[tt].walk && !World.isWater(tt) && tt !== T.BRIDGE && !bb) { look(nx, ny, ox, oy, false); return; } }
        return;
      }
      out.total++; out.walls.push({ x, y });
    };
    for (let x = x0; x <= x1; x++) { look(x, y0, 0, -1, x > x0 && x < x1); look(x, y1, 0, 1, x > x0 && x < x1); }
    for (let y = y0 + 1; y < y1; y++) { look(x0, y, -1, 0, true); look(x1, y, 1, 0, true); }
    // portões vizinhos que dão na mesma estrada de fora (correndo colada na linha): fica um, os outros viram muro
    const keep = [], byLine = {};
    for (const g of out.gates) { const k = g.ox ? 'x' + g.x : 'y' + g.y; (byLine[k] = byLine[k] || []).push(g); }
    for (const L of Object.values(byLine)) {
      L.sort((a, b) => (a.ox ? a.y - b.y : a.x - b.x));
      let grp = [L[0]];
      const flush = () => { const m = grp[Math.floor(grp.length / 2)]; keep.push(m); for (const g of grp) if (g !== m) out.walls.push({ x: g.x, y: g.y, road: true }); };
      for (let i = 1; i < L.length; i++) {
        const a = grp[grp.length - 1], b = L[i]; let joined = true;
        if (a.ox) { for (let y = a.y; y <= b.y; y++) if (!road(a.x + a.ox, y)) { joined = false; break; } } else { for (let x = a.x; x <= b.x; x++) if (!road(x, a.y + a.oy)) { joined = false; break; } }
        if (joined) grp.push(b); else { flush(); grp = [b]; }
      }
      flush();
    }
    out.gates = keep;
    return out;
  },
  encloseCost(vi) { const r = this.ring(vi); return r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST; },
  enclose(vi) {
    const v = World.villages[vi]; if (!v || !this.mine(vi)) return false;
    const r = this.ring(vi), cost = r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST;
    if (!r.walls.length && !r.gates.length) { UI.msg(`🧱 ${v.name} já está cercada.`); return false; }
    if (NpcWorks.fundOf(vi) < cost) { UI.msg(`🧱 Cercar ${v.name} custa ${cost.toLocaleString('pt-BR')} 🪙 do caixa (tem ${Math.floor(NpcWorks.fundOf(vi)).toLocaleString('pt-BR')}).`, 'bad'); return false; }
    return this.build(r, vi, cost => { if (NpcWorks.fundOf(vi) < cost) { UI.msg(`🧱 Cercar ${v.name} custa ${cost.toLocaleString('pt-BR')} 🪙 do caixa.`, 'bad'); return false; } NpcWorks.addFund(vi, -cost); Gov.spent(vi, '🧱 Muralha em volta', cost); return true; }, [v.x - PLAN_HX - 3, v.y - PLAN_HY - 3, PLAN_HX * 2 + 7, PLAN_HY * 2 + 7], v.name);
  },
  // ergue a volta: o fim de rua que vira muro não pode desligar as vilas (se desligar, ali vai um portão); pay(custo) cobra
  build(r, vi, pay, area, name) {
    const px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE); // o muro não vai onde você está parado
    if (r.walls.some(p => p.road)) {
      const E = Urban.E(), net0 = Pack.nets();
      for (const p of r.walls.filter(q => q.road)) {
        const i = World.idx(p.x, p.y), t0 = World.tiles[i], e0 = E.roads[i]; World.tiles[i] = Urban.groundOf(i);
        const cut = Pack.nets() !== net0; World.tiles[i] = t0; if (e0 === undefined) delete E.roads[i]; else E.roads[i] = e0;
        if (cut) { r.walls.splice(r.walls.indexOf(p), 1); r.gates.push(p); }
      }
    }
    const cost2 = r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST;
    if (!pay(cost2)) return false;
    for (const p of r.walls) { if (p.x === px && p.y === py) continue; const i = World.idx(p.x, p.y); if (p.road) { const g = Urban.groundOf(i); World.tiles[i] = g; Urban.E().roads[i] = g; if (World.roadLv) World.roadLv[i] = 0; } World.obj[i] = 0; World.freeHidden(i); Urban.addCivic('vwall', p.x, p.y, vi); }
    for (const p of r.gates) { const s = Urban.addCivic('vgate', p.x, p.y, vi); if (s) { const d = Gate.data(s); d.auto = true; Gate.apply(s); } }
    World.touchArea(...area); World.chunks.clear(); if (typeof Fort !== 'undefined') Fort.dirty = true;
    Sound.play('build'); UI.msg(`🧱 ${name} foi cercad${/^Castelo/.test(name) ? 'o' : 'a'}: ${r.walls.length} trechos de muralha e ${r.gates.length} ${r.gates.length === 1 ? 'portão' : 'portões'}.`, 'gold');
    return true;
  },
  // ---------------------------------------------------------------- o rei cerca o castelo (com os prédios dele)
  castleBox(ci) {
    const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); if (!cs) return null;
    let x0 = cs.x, y0 = cs.y, x1 = cs.x + cs.w - 1, y1 = cs.y + cs.h - 1;
    for (const s of World.structs) if (s && !s.removed && !s.hidden && s.owner === ci && PACK_CASTLE.includes(s.type) && U.dist(s.x, s.y, cs.x, cs.y) < 50) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + s.w - 1); y1 = Math.max(y1, s.y + s.h - 1); }
    return { x0: x0 - 2, y0: y0 - 2, x1: x1 + 2, y1: y1 + 2 };
  },
  castleRing(ci) { const b = this.castleBox(ci); return b ? this.ringBox(b.x0, b.y0, b.x1, b.y1) : { walls: [], gates: [], done: 0, total: 0 }; },
  castleEnclose(ci) {
    const c = G.civs[ci]; if (!c || c.ruler !== 'player') return false;
    const r = this.castleRing(ci), b = this.castleBox(ci); if (!r.walls.length && !r.gates.length) { UI.msg('🧱 O castelo já está cercado.'); return false; }
    const vi = c.capVi !== undefined && World.villages[c.capVi] ? c.capVi : -1;
    return this.build(r, vi, cost => { if (c.treasury < cost) { UI.msg(`🧱 Cercar o castelo custa ${cost.toLocaleString('pt-BR')} 🪙 do tesouro.`, 'bad'); return false; } c.treasury -= cost; return true; }, [b.x0 - 1, b.y0 - 1, b.x1 - b.x0 + 3, b.y1 - b.y0 + 3], 'Castelo de ' + CIV_DEFS[ci].short);
  },
  castleCard(ci) {
    const c = G.civs[ci], r = this.castleRing(ci), cost = r.walls.length * VG_WALL_COST + r.gates.length * VG_GATE_COST, pct = r.total ? Math.round(r.done / r.total * 100) : 0;
    return `<div class="card vg-walls vg-castle"><div class="sec">🧱 Muralha do castelo <span>${pct}% cercado</span></div><div class="vg-bar"><i style="width:${pct}%"></i></div>
      <div class="vg-row"><b>🏰 Cercar o castelo e os prédios dele</b><small>${r.walls.length || r.gates.length ? `catedral, banco, cemitério, arena e prisão ficam dentro · faltam ${r.walls.length} trechos e ${r.gates.length} ${r.gates.length === 1 ? 'portão' : 'portões'} (um em cada estrada que sai) · do tesouro` : 'o castelo já está todo cercado'}</small>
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
      <div class="vg-row"><b>🧱 Cercar ${esc(v.name)}</b><small>${r.walls.length || r.gates.length ? `faltam ${r.walls.length} trechos de muralha e ${r.gates.length} ${r.gates.length === 1 ? 'portão' : 'portões'} (um em cada estrada) · ${VG_WALL_COST} 🪙 o trecho, ${VG_GATE_COST} 🪙 o portão` : 'a volta dos quarteirões já está fechada'}</small>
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
