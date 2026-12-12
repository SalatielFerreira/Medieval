'use strict';
// 🚪 Cercado: os portões de um lugar todo fechado por muros e portões são um só — uma janela, as mesmas regras em todos.
//  • Quem manda: na sua fortaleza, você; na volta de uma vila, o governador dela (sem governador, o rei); na muralha
//    do castelo, o rei. Um portão solto (que não fecha nenhum lugar) segue a regra antiga: o governador ou o rei de
//    lá, e nas terras livres você.
//  • Quem manda dá as ordens: aberto, automático ou trancado, pedágio das caravanas, entrada das pessoas, toque de
//    recolher, revista, barrar inimigos em guerra. Governador e rei da IA mudam as ordens com a guerra (fecham à noite,
//    cobram mais caro).
//  • A cobrança vale de verdade: quem não manda lá paga a entrada ao atravessar o portão (sair é de graça; quem entrou há
//    pouco não paga de novo). Sem dinheiro, ou inimigo do reino em guerra, ou portão trancado: não entra.
//    Você não paga onde manda (a sua fortaleza, a vila que governa, o castelo e as vilas do reino de que é rei) — e lá o
//    portão fechado se abre para você passar.
const CERC_RULES = ['manual', 'toll', 'fee', 'auto', 'curfew', 'search', 'allyFree', 'warBlock', 'onlyRealm'];
const Cerc = {
  // o cercado do portão: fortaleza, vila, castelo — ou o portão sozinho
  of(s) { Fort.all(); const r = s && Fort.gring.get(s.id); return r && r.gates.every(g => g && !g.removed) ? r : { kind: 'portao', gates: [s], id: 'g' + (s && s.id) }; },
  realm(s) { return Gate.realm(s); },
  // quem manda no cercado
  boss(s) {
    const r = this.of(s);
    if (r.kind === 'fort') return { r, mine: true, who: 'você', how: 'a fortaleza é sua' };
    if (r.kind === 'castelo') { const c = G.civs[r.ci], name = CIV_DEFS[r.ci] ? CIV_DEFS[r.ci].short : 'reino'; return c && c.ruler === 'player' ? { r, mine: true, who: 'você', how: `você é soberano de ${name}` } : { r, mine: false, who: c ? c.rulerName : 'o rei', how: `soberano de ${name}` }; }
    if (r.kind === 'vila') {
      const v = World.villages[r.vi]; if (!v) return { r, mine: false, who: '—', how: '' };
      if (v.lord === 'player') return { r, mine: true, who: 'você', how: `você governa ${v.name}` };
      const ch = v.chief !== undefined && v.chief !== null ? People.get(v.chief) : null;
      if (ch && ch.alive) return { r, mine: false, who: People.full(ch), how: `governador de ${v.name}` };
      const c = !v.free && G.civs[v.civ];
      if (c && c.ruler === 'player') return { r, mine: true, who: 'você', how: `${v.name} está sem governador: manda o rei` };
      return { r, mine: false, who: c ? c.rulerName : v.name, how: c ? `soberano de ${CIV_DEFS[v.civ].short}` : 'vila livre' };
    }
    const ru = this.r0(s); return { r, mine: this.c0(s), who: ru.who, how: ru.how };
  },
  // não paga: quem manda lá, e o rei nas terras do reino dele
  free(s) { if (this.boss(s).mine) return true; const ci = this.realm(s); return ci >= 0 && G.civs[ci].ruler === 'player'; },
  name(s) {
    const r = this.of(s);
    if (r.kind === 'fort') return '🏰 ' + Fort.name(r);
    if (r.kind === 'castelo') return `🏰 Muralha do castelo de ${CIV_DEFS[r.ci] ? CIV_DEFS[r.ci].short : 'reino'}`;
    if (r.kind === 'vila') return `🏘️ ${World.villages[r.vi] ? World.villages[r.vi].name : 'Vila'} cercada`;
    return `🚪 Portão de ${Gate.place(s)}`;
  },
  // inimigo do reino em guerra com um reino seu
  enemy(ci) { return ci >= 0 && G.civs.some(c => c && c.ruler === 'player' && Diplo.atWar(c.id, ci)); },

  // ---------------------------------------------------------------- atravessar o portão
  paid: {}, onGate: null, last: -1, lx: 0, ly: 0, t: 0,
  // você pisa no portão vindo de `from`: deixa passar (cobrando a entrada) ou não
  enter(s, from) {
    const r = this.of(s), d = Gate.data(s), ci = this.realm(s);
    if (this.free(s)) return true;
    if (r.kind !== 'portao' && Fort.rmap.get(from) === r) return true; // saindo: de graça
    if (typeof Crime !== 'undefined' && ci >= 0 && Crime.wanted(ci)) return true; // o porteiro dá voz de prisão (Gate.update)
    if ((d.warBlock || r.kind !== 'portao') && this.enemy(ci)) { UI.msg('🚪 "Inimigos do reino não passam!"', 'bad'); return false; }
    if (d.manual === 'closed') { UI.msg('🚪 O portão está trancado por ordem de quem manda.', 'bad'); return false; }
    const fee = d.fee || 0; if (!fee || (this.paid[r.id] || -1e9) > G.realTime - 120) return true;
    if (P.gold < fee) { UI.msg(`🚪 A entrada custa ${fee} 🪙 e você não tem.`, 'bad'); return false; }
    P.gold -= fee; Gate.pay(s, fee); d.month = (d.month || 0) + fee; this.paid[r.id] = G.realTime;
    Gate.log(s, `🚶 ${G.name} entrou e pagou ${fee} 🪙.`); UI.msg(`🚪 Entrada em ${this.name(s).replace(/^\S+ /, '')}: ${fee} 🪙.`, 'gold');
    return true;
  },
  step(dt) {
    if (G.state !== 'play' || G.dungeon || G.place || !World.sgrid) return;
    const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE); if (!World.inb(tx, ty)) return;
    const k = World.idx(tx, ty), id = World.sgrid[k], s = id >= 0 ? World.structs[id] : null;
    if (s && s.type === 'vgate' && !s.removed && !s.hidden) {
      if (this.onGate !== s) { this.onGate = s; if (this.last >= 0 && !this.enter(s, this.last)) { P.x = this.lx; P.y = this.ly; this.onGate = null; } }
    } else { this.onGate = null; this.last = k; this.lx = P.x; this.ly = P.y; }
    // quem manda chega perto do portão fechado: ele se abre para passar
    this.t -= dt || 0; if (this.t > 0) return; this.t = 0.2;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      if (!World.inb(tx + i, ty + j)) continue; const g = World.structs[World.sgrid[World.idx(tx + i, ty + j)]];
      if (g && g.type === 'vgate' && !g.removed && g.gateClosed && this.free(g)) { g.passUntil = G.realTime + 1.5; Gate.apply(g); }
    }
  },

  // ---------------------------------------------------------------- a janela
  open(sid) {
    const s = World.structs[sid]; if (!s || s.removed || s.type !== 'vgate') return;
    const b = this.boss(s), r = b.r, gs = r.gates, d = Gate.data(s), mine = b.mine, esc = UI.esc.bind(UI), ci = this.realm(s);
    const ds = gs.map(g => Gate.data(g)), closedN = gs.filter(g => Gate.closedNow(g, Gate.data(g))).length, closed = closedN === gs.length;
    const alarm = ds.some(x => x.alarm > G.realTime), night = d.curfew && Routine.phase() === 'night';
    const state = d.manual === 'closed' ? ['🔒', 'Trancado', 'fechado por ordem de quem manda'] : d.manual === 'open' ? ['🔓', 'Sempre aberto', 'ninguém fecha, nem diante de inimigos'] : alarm ? ['⚠️', 'Fechado', 'inimigos à vista'] : night ? ['🌙', 'Fechado', 'toque de recolher'] : ['🔓', 'Aberto', 'automático: fecha sozinho quando precisa'];
    const B = (k, v, lab, on) => `<button class="${on ? 'on' : ''}" data-act="gate" data-s="${s.id}" data-k="${k}" data-v="${v}" ${mine ? '' : 'disabled'}>${lab}</button>`;
    const T = (k, ic, lab, desc) => `<div class="gt-rule ${d[k] ? 'on' : ''}"><span>${ic}</span><div><b>${lab}</b><small>${desc}</small></div>${B(k, d[k] ? 0 : 1, d[k] ? 'Ligado' : 'Desligado', !!d[k])}</div>`;
    const sum = k => ds.reduce((a, x) => a + (x[k] || 0), 0);
    const you = this.free(s) ? 'você não paga: manda aqui' : d.fee ? `você paga ${d.fee} 🪙 ao entrar` : 'entrada de graça';
    const kind = r.kind === 'fort' ? 'Sua fortaleza' : r.kind === 'vila' ? 'Vila cercada' : r.kind === 'castelo' ? 'Muralha do castelo' : 'Portão';
    // o portão mais fraco (para consertar)
    const weak = gs.reduce((w, g) => { const h = Defense.hp(g); return !w || Gate.data(g).broken || h < w.h ? { g, h, br: !!Gate.data(g).broken } : w; }, null);
    const log = gs.flatMap(g => Gate.data(g).log || []).sort((a, z) => z.day - a.day).slice(0, 14);
    // o quadro de baixo: o que é o lugar
    let place = '';
    if (r.kind === 'fort') {
      const ins = Fort.inside(r), post = { kind: 'fort', id: r.id }, gu = Guards.at(post);
      place = `<div class="card gt-c gt-place"><div class="sec">🏰 A fortaleza <span>${r.n} blocos lá dentro</span></div>
        <div class="fort-id"><button class="fort-arms" data-act="armsEdit" data-kind="fort" data-id="${r.id}" title="Mudar o brasão e as cores da fortaleza">${Arms.svg(Fort.arms(r), 34)}<small>✏️ Brasão</small></button>
          <div class="fort-name"><input id="fortName" maxlength="28" value="${esc(Fort.name(r))}" aria-label="Nome da fortaleza"><button class="primary" data-act="fort" data-op="name" data-i="${r.id}" title="Dar nome à fortaleza" aria-label="Dar nome">✏️</button></div></div>
        <div class="gt-kv"><span>🧱 Muros</span><b>${r.walls}</b></div><div class="gt-kv"><span>🏠 Suas construções lá dentro</span><b>${ins.builds}</b></div>
        <div class="gt-kv"><span>🛡️ Guardas (capangas)</span><b>${gu.length}/${Guards.cap(post)}</b></div>
        <small class="muted">${gu.length ? esc(gu.map(p => p.name).join(', ')) + ' · ' : ''}converse com um capanga → “Mandar fazer guarda”. Lá dentro você constrói o que quiser e a vida volta mais rápido.</small></div>`;
    } else if (r.kind === 'vila' || r.kind === 'castelo') {
      const v = r.kind === 'vila' ? World.villages[r.vi] : null;
      place = `<div class="card gt-c gt-place"><div class="sec">${r.kind === 'vila' ? '🏘️ A vila' : '🏰 O castelo'} <span>${esc(v ? v.name : CIV_DEFS[r.ci].short)}</span></div>
        <div class="gt-kv"><span>🚪 Portões na volta</span><b>${gs.length}</b></div>
        <div class="gt-kv"><span>💰 A cobrança vai para</span><b>${r.kind === 'vila' ? 'o caixa da vila' : 'o tesouro do reino'}</b></div>
        <small class="muted">${mine ? 'As ordens valem para todos os portões da volta.' : `${esc(b.who)} decide as ordens; na guerra fecha à noite e cobra mais caro.`}</small></div>`;
    }
    const body = `<div class="gt">
      <div class="gt-top ${closed ? 'closed' : 'open'}"><div class="gt-ic">${state[0]}</div><div class="gt-tx"><small>${kind} · ${gs.length} ${gs.length === 1 ? 'portão' : 'portões'}${closedN && !closed ? ` · ${closedN} fechado${closedN > 1 ? 's' : ''}` : ''}</small><h3>${state[1]}</h3><i>${state[2]} · ${you}</i></div>
        <div class="gt-who"><small>Quem manda</small><b>${esc(b.who)}</b><i>${esc(b.how)}</i></div></div>
      <div class="gt-cols">
        <div class="gt-stack"><div class="card gt-c"><div class="sec">🚪 Funcionamento</div>
          <div class="gt-mode">${B('manual', 'open', '🔓 Sempre aberto', d.manual === 'open')}${B('manual', 'auto', '⚙️ Automático', !d.manual)}${B('manual', 'closed', '🔒 Trancado', d.manual === 'closed')}</div>
          <div class="gt-kv"><span>💰 Rendeu no total</span><b>${sum('earned').toLocaleString('pt-BR')} 🪙</b></div>
          <div class="gt-kv"><span>📅 Mês passado</span><b>${sum('lastMonth')} 🪙</b></div>
          <div class="gt-kv"><span>🐫 Caravanas neste mês</span><b>${sum('cars')}${sum('back') ? ` · ${sum('back')} voltaram` : ''}</b></div>
          <div class="gt-kv"><span>🛡️ ${gs.length > 1 ? 'Portão mais fraco' : 'Resistência'}</span><b>${weak.br ? 'arrombado' : `${weak.h} / ${GATE_HP}`}</b></div>
          ${(mine && (weak.br || weak.h < GATE_HP)) || (!mine && closed) ? '<div class="act-row" style="margin-top:6px">' : ''}${mine && (weak.br || weak.h < GATE_HP) ? `<button data-act="gate" data-s="${weak.g.id}" data-k="repair" data-v="1">🔨 Consertar (15 madeiras e 15 pedras)</button>` : ''}
            ${!mine && closed ? `<button class="primary" data-act="gate" data-s="${s.id}" data-k="pass" data-v="1">🙋 Pedir passagem${d.fee ? ` (${d.fee} 🪙)` : ''}</button>` : ''}${(mine && (weak.br || weak.h < GATE_HP)) || (!mine && closed) ? '</div>' : ''}</div>${place}</div>
        <div class="gt-stack">        <div class="card gt-c"><div class="sec">🪙 Cobranças</div>
          <div class="gt-charge"><div><b>🐫 Pedágio das caravanas</b><small>caro demais, elas dão meia-volta e o reino delas se irrita</small></div><div class="gt-seg">${GATE_TOLLS2.map(t => B('toll', t, t ? t + ' 🪙' : 'Grátis', d.toll === t)).join('')}</div></div>
          <div class="gt-charge"><div><b>🚶 Entrada das pessoas</b><small>paga por quem entra e não manda aqui; cara demais esfria a vila</small></div><div class="gt-seg">${GATE_FEES2.map(t => B('fee', t, t ? t + ' 🪙' : 'Grátis', d.fee === t)).join('')}</div></div>
          ${T('allyFree', '🤝', 'Isentar o reino e os aliados', 'caravanas do próprio reino e de reinos aliados não pagam')}</div>
          <div class="card gt-log"><div class="sec">📖 Livro ${gs.length > 1 ? 'dos portões' : 'do portão'}</div><div class="gt-ll">${log.length ? log.map(l => `<div><em>${Calendar.short(l.day)}</em> ${esc(l.text)}</div>`).join('') : '<p class="muted">Nada anotado ainda.</p>'}</div></div></div>
        <div class="card gt-c"><div class="sec">🛡️ Regras</div>
          ${T('auto', '⚔️', 'Fechar diante de inimigos', 'bandidos, feras ou soldados inimigos por perto: tranca na hora')}
          ${T('curfew', '🌙', 'Toque de recolher', 'fechado à noite')}
          ${T('search', '🔍', 'Revistar as cargas', 'multas de contrabando e ladrões barrados')}
          ${T('warBlock', '🏴', 'Barrar inimigos em guerra', 'caravanas e gente de reinos em guerra voltam')}
          ${T('onlyRealm', '🏰', 'Só caravanas do reino', 'as de fora dão meia-volta')}</div>
      </div>
    </div>`;
    void ci;
    UI.open(this.name(s), body, 'showGate', [sid], mine ? (gs.length > 1 ? 'Você manda: as ordens valem para todos os portões' : 'Você configura este portão') : `Quem manda: ${b.who}`);
  },
  // as ordens de quem manda valem para todos os portões do cercado
  set(s, k, v) {
    for (const g of this.of(s).gates) { const d = Gate.data(g); if (k === 'manual') d.manual = v === 'auto' ? null : v; else if (k === 'toll' || k === 'fee') d[k] = +v; else d[k] = v === '1'; Gate.apply(g); }
  },
  // governador e rei da IA: as ordens mudam com a guerra
  ai(s) {
    const r = this.of(s), d = Gate.data(s), ci = this.realm(s), war = ci >= 0 && !!(G.civs[ci] && G.civs[ci].atWar);
    d.manual = null; d.auto = true; d.search = true; d.warBlock = true; d.curfew = war;
    d.toll = war ? 20 : 10; d.fee = r.kind === 'castelo' ? (war ? 10 : 5) : war ? 5 : 2;
  },
};
{
  // quem configura e quem responde pelo portão: quem manda no cercado
  Cerc.c0 = Gate.canConfig.bind(Gate); Cerc.r0 = Gate.ruler.bind(Gate);
  Gate.canConfig = s => Cerc.boss(s).mine;
  Gate.ruler = s => { const b = Cerc.boss(s); return { who: b.who, how: b.how }; };
  // para onde vai a cobrança: castelo → tesouro do reino; fortaleza → a sua bolsa
  const pay0 = Gate.pay.bind(Gate);
  Gate.pay = function (s, n) {
    if (n <= 0) return; const r = Cerc.of(s), d = this.data(s);
    if (r.kind === 'castelo' && G.civs[r.ci]) { G.civs[r.ci].treasury += n; if (Cerc.boss(s).mine) d.earned = (d.earned || 0) + n; return; }
    if (r.kind === 'fort') { P.gold += n; d.earned = (d.earned || 0) + n; return; }
    return pay0(s, n);
  };
  // a janela: uma só para todos os portões do cercado (também a da fortaleza)
  Gate.open = sid => Cerc.open(sid);
  UI.showFort = id => Fort.show(id);
  const act0 = Gate.act.bind(Gate);
  Gate.act = function (dd) {
    const s = World.structs[+dd.s]; if (!s) return;
    if (dd.k === 'repair') { this.repair(s); this.open(s.id); return; }
    if (CERC_RULES.includes(dd.k)) { if (!this.canConfig(s)) { UI.msg(`Só ${this.ruler(s).who} manda neste portão.`, 'bad'); return; } Cerc.set(s, dd.k, dd.v); this.open(s.id); return; }
    return act0(dd);
  };
  // todo mês: as ordens da IA (antes da conta do mês)
  const mt0 = Gate.monthTick.bind(Gate);
  Gate.monthTick = function () { for (const s of this.list()) if (!this.canConfig(s)) Cerc.ai(s); return mt0(); };
  // atravessar o portão (a cada quadro: só olha o bloco em que você pisa)
  const up0 = Game.update.bind(Game);
  Game.update = function (dt, ...a) { const r = up0(dt, ...a); try { Cerc.step(dt); } catch (e) { console.error(e); } return r; };
  const il0 = Game.interactLabel.bind(Game);
  Game.interactLabel = function (s) { if (s && s.type === 'vgate') return `${Cerc.of(s).kind === 'fort' ? 'Fortaleza' : 'Portão'} — ${Gate.canConfig(s) ? 'dar as ordens' : s.gateClosed ? 'pedir passagem' : 'ver as regras'}`; return il0(s); };
}
