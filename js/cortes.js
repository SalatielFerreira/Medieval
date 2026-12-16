'use strict';
// Reinado → Títulos e corte: as páginas "Corte e reinos" e "Lideranças".
//  • Corte e reinos: no alto a corte (o convite com aceitar/recusar, a corte em que você está ou as cinco exigências do
//    reino mais perto de convidar) e um resumo; embaixo os 10 reinos, cada um numa linha com o que importa — o soberano
//    (clique para conversar) e a amizade dele, a relação com você, a sua posição lá (título, cidadania, corte), o convite
//    (quantas exigências e o que falta), a força deles perto da sua — e os três recados:
//      ⚔️ Guerra   → o mensageiro de guerra (declaração ou ultimato em ouro), o mesmo do castelo;
//      🕊️ Paz      → em guerra, o mensageiro de paz (uma oferta em ouro pela paz), o mesmo do castelo; em paz, uma carta
//                    de amizade (uma por mês a cada reino: a relação e a amizade com o soberano sobem um pouco);
//      🎁 Presente → ouro ou algo de valor da mochila ao soberano: quanto mais valioso, mais sobe (no mesmo mês, cada
//                    presente a mais rende menos). É também o "Oferecer tributo" do castelo.
//  • Lideranças: os reis e os governadores de cada reino e as vilas livres; clique em quem quiser para conversar.
const Cortes = {
  S() { const u = G.urban || (G.urban = {}); const s = u.kr || (u.kr = { letter: {}, gm: -1, gv: {} }); if (s.gm !== G.day) { s.gm = G.day; s.gv = {}; } return s; },
  live() { return G.civs.filter(c => c && !c.dead); },
  ruler(ci) { const c = G.civs[ci]; if (!c || c.ruler === 'player') return null; const p = c.rulerId !== undefined && c.rulerId !== null ? People.get(c.rulerId) : null; return p && p.alive ? p : null; },
  relCol(r) { return r >= 40 ? '#5fd35f' : r >= 10 ? '#9be37a' : r > -20 ? '#c9b48a' : r > -60 ? '#e8944a' : '#e05a4a'; },
  // quanto um presente sobe a relação (o mês todo conta: 100 🪙 → +8, 400 → +16, 1000 → +25)
  curve(v) { return 8 * Math.sqrt(Math.max(0, v) / 100); },
  gain(ci, v) { const cum = this.S().gv[ci] || 0; return Math.max(1, Math.round(this.curve(cum + v) - this.curve(cum))); },
  // o convite da corte de cada reino (as exigências de verdade, de cidadania.js)
  inv(ci) {
    if (typeof Cid === 'undefined' || !Cid.king(ci)) return null;
    const ck = Cid.checks(ci, 'advisor'), ok = ck.filter(x => x[1]).length;
    const prog = ck.reduce((a, x) => a + (x[1] ? 1 : typeof x[2] === 'number' && x[3] ? U.clamp(x[2] / x[3], 0, 0.99) : 0), 0);
    return { ck, ok, n: ck.length, prog, miss: ck.find(x => !x[1]) || null };
  },
  missTxt(x) { return x ? `${x[0].replace(/^\S+ /, '').toLowerCase()}${typeof x[2] === 'number' && x[3] ? ` (${Math.max(0, x[2])}/${x[3]})` : ''}` : ''; },

  // ---------------------------------------------------------------- a página Corte e reinos
  page() {
    const esc = UI.esc.bind(UI), mine = this.live().filter(c => c.ruler === 'player').map(c => c.id), cit = typeof Cid !== 'undefined' ? Cid.get() : -1;
    const others = this.live().filter(c => c.ruler !== 'player');
    // a corte
    const inv = G.courtInvite, cur = RoyalCourt.C();
    let court;
    if (inv && !RoyalCourt.isMember(inv.civ)) {
      const c = G.civs[inv.civ], o = COURT_OFFICES.advisor;
      court = `<div class="kr-cs">${Heraldry.armsSvg(inv.civ, 40)}<div><b>${esc(c.rulerName)} convida você para a corte de ${esc(CIV_DEFS[inv.civ].short)}</b><small>${o.icon} ${RoyalCourt.officeName('advisor')} · ~${o.pay} 🪙 por mês${cur ? ` · você deixa a corte de ${CIV_DEFS[cur.civ].short}` : ''}</small></div>
        <div class="act-row"><button class="primary" data-act="cjoin" data-c="${inv.civ}">✔ Aceitar</button><button data-act="cdecline" data-c="${inv.civ}">Recusar</button></div></div>`;
    } else if (cur) {
      const o = COURT_OFFICES[cur.office];
      court = `<div class="kr-cs">${Heraldry.armsSvg(cur.civ, 40)}<div><b>Você está na corte de ${esc(CIV_DEFS[cur.civ].short)}</b><small>${o.icon} ${RoyalCourt.officeName(cur.office)} · troque de cargo e peça audiências no castelo do rei</small></div></div>`;
    } else if (mine.length) {
      court = `<div class="kr-cs"><span class="kr-seal">👑</span><div><b>Você é soberano</b><small>quem tem coroa não serve na corte de outro rei</small></div></div>`;
    } else {
      const L = others.map(c => ({ c, x: this.inv(c.id) })).filter(o => o.x).sort((a, b) => b.x.prog - a.x.prog), best = L[0];
      const bar = (v, max) => `<span class="ci-bar"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i></span>`;
      const row = x => typeof x[2] === 'number' && x[3] ? `<div class="ci-row ${x[1] ? 'ok' : ''}"><span>${x[0]}</span>${bar(x[2], x[3])}<b>${Math.max(0, x[2])}/${x[3]}</b></div>`
        : `<div class="ci-row ci-yn ${x[1] ? 'ok' : ''}"><span>${x[0]}</span><b class="${x[1] ? 'ok' : 'bad'}">${x[1] ? '✔' : '✖'} ${esc(String(x[2]))}</b></div>`;
      court = best ? `<div class="kr-cs kr-near"><div class="kr-nh"><b>Nenhum convite agora</b> · mais perto de convidar: <b>${CIV_DEFS[best.c.id].short}</b> (${best.x.ok}/${best.x.n} exigências${best.x.ok === best.x.n ? ' — o convite chega numa das próximas viradas de mês' : ''})</div><div class="ci-near">${best.x.ck.map(row).join('')}</div></div>`
        : `<div class="kr-cs"><span class="kr-seal">📜</span><div><b>Nenhum rei para convidar você agora.</b></div></div>`;
    }
    const wars = others.filter(c => c.atWar).length, friends = others.filter(c => !c.atWar && c.relation >= 25).length, tit = Court.titledCivs().length;
    const sum = `<div class="kr-sum"><div class="${wars ? 'bad' : ''}"><b>${wars}</b><small>em guerra com você</small></div><div class="${friends ? 'ok' : ''}"><b>${friends}</b><small>amigos (relação 25+)</small></div>
      <div><b>${tit}</b><small>${tit === 1 ? 'título de nobreza' : 'títulos de nobreza'}</small></div><div><b>${cit >= 0 ? esc(CIV_DEFS[cit].short) : '—'}</b><small>sua cidadania</small></div></div>`;
    // os reinos
    const myStr = Math.round(WarEnvoy.myStr(null)), S = this.S(), envoy = ci => Envoy.list().some(e => e.other === ci);
    // (dez reinos: uma aba por continente, js/continentes.js)
    const rows = Isles.pick('corte', this.live()).map(c => {
      const ci = c.id, own = c.ruler === 'player', p = this.ruler(ci), r = own ? 100 : Math.round(c.relation || 0), lv = Court.levelIn(ci), x = own ? null : this.inv(ci);
      const pos = [lv >= 0 ? `<span class="kr-chip">${NOBLE_TITLES[lv].icon} ${esc(Court.titleName(lv, ci))}</span>` : '', cit === ci ? '<span class="kr-chip">🪪 cidadão</span>' : '', RoyalCourt.isMember(ci) ? `<span class="kr-chip">🏛️ ${RoyalCourt.officeName(cur.office)}</span>` : ''].join('');
      const who = own ? '<b class="kr-you">👑 Você</b><small>o seu reino</small>' : p ? `<button class="kr-who" data-act="tk" data-op="open" data-id="${p.id}" title="Conversar com ${esc(People.full(p))}"><b>${esc(People.full(p))}</b><small>💛 amizade ${Math.round(p.aff || 0)}</small></button>` : `<b>${esc(c.rulerName || '—')}</b><small>trono vago</small>`;
      const sent = S.letter[ci] === G.day;
      const acts = own ? '<span class="muted">—</span>' : `
        <button class="danger" data-act="kr" data-op="war" data-c="${ci}" ${c.atWar || envoy(ci) ? 'disabled' : ''} title="${c.atWar ? 'Já em guerra' : envoy(ci) ? 'O mensageiro ainda está a caminho' : 'Mensageiro de guerra: declaração ou ultimato em ouro'}">⚔️ Guerra</button>
        <button data-act="kr" data-op="peace" data-c="${ci}" ${(!c.atWar && sent) || (c.atWar && envoy(ci)) ? 'disabled' : ''} title="${c.atWar ? (envoy(ci) ? 'O mensageiro ainda está a caminho' : 'Mensageiro de paz: uma oferta em ouro para acabar a guerra') : sent ? 'A carta de amizade deste mês já foi' : 'Carta de amizade: a relação e a amizade do soberano sobem um pouco (uma por mês)'}">🕊️ ${c.atWar ? 'Pedir a paz' : 'Paz'}</button>
        <button class="primary" data-act="kr" data-op="gift" data-c="${ci}" ${c.atWar ? 'disabled' : ''} title="${c.atWar ? 'Em guerra a relação não sobe: mande a paz primeiro' : 'Ouro ou algo de valor ao soberano'}">🎁 Presente</button>`;
      const invTxt = own ? '' : x ? `<b class="${x.ok === x.n ? 'ok' : ''}">${x.ok}/${x.n}</b><small>${x.miss ? 'falta: ' + esc(this.missTxt(x.miss)) : 'pronto para o convite'}</small>` : '<small class="muted">sem rei</small>';
      return `<div class="kr-row ${own ? 'own' : ''} ${c.atWar && !own ? 'war' : ''}" style="--c:${Game.civColor(ci)}">
        <div class="kr-k">${Heraldry.armsSvg(ci, 30)}<div><b>${esc(CIV_DEFS[ci].short)}</b><small>${own ? '' : c.atWar ? '<span class="bad">⚔️ em guerra</span>' : '🕊️ em paz'}${own ? '' : ` · força ${Math.round(Diplo.strength(ci))}`}</small></div></div>
        <div class="kr-p">${who}</div>
        <div class="kr-r"><span class="rm-bar"><i style="width:${(r + 100) / 2}%;background:${own ? '#e8c06a' : this.relCol(r)}"></i><em></em></span><b>${own ? '—' : (r > 0 ? '+' : '') + r}</b><small>${own ? '' : UI.relWord(r)}</small></div>
        <div class="kr-pos">${pos || '<small class="muted">—</small>'}</div>
        <div class="kr-i">${invTxt}</div>
        <div class="kr-a">${acts}</div></div>`;
    }).join('');
    return `<div class="cr-page kr">
      <div class="kr-top"><div class="card court-inv kr-court"><div class="sec">👑 Corte <span><button data-act="corte">🏛️ Corte e cidadania</button></span></div>${court}</div>
        <div class="card kr-sumc"><div class="sec">🧭 Você e os reinos</div>${sum}</div></div>
      <div class="card kr-list"><div class="sec">🤝 Sua relação com os ${this.live().length} reinos <span>−100 inimigo · +100 aliado · sua força ${myStr}</span></div>${Isles.tabs('corte', this.live())}
        <div class="kr-row kr-head"><span>Reino</span><span>Soberano</span><span>Relação</span><span>Sua posição</span><span>Convite da corte</span><span>Recados</span></div>${rows}</div></div>`;
  },

  // ---------------------------------------------------------------- os recados
  act(d) {
    const ci = +d.c, c = G.civs[ci]; if (!c || c.ruler === 'player') return;
    const p = this.ruler(ci), name = CIV_DEFS[ci].short;
    if (d.op === 'war') { WarEnvoy.open(null, ci); return; }
    if (d.op === 'peace') {
      if (c.atWar) { Envoy.open(undefined, ci); return; } // o mensageiro de paz (a oferta em ouro)
      const S = this.S(); if (S.letter[ci] === G.day) { UI.msg('🕊️ A carta de amizade deste mês já foi.', 'bad'); return; }
      S.letter[ci] = G.day;
      const g = c.relation >= 50 ? 2 : 4; Game.addRelation(ci, g); if (p) People.addAff(p, 2);
      UI.msg(`🕊️ ${c.rulerName} recebeu a sua carta de amizade: +${g} de relação com ${name}${p ? ' e +2 de amizade' : ''}.`, 'gold');
      UI.refresh(); return;
    }
    if (d.op === 'gift') { this.showGift(ci); return; }
  },
  // a janela do presente: ouro ou algo de valor da mochila
  gifts() {
    return Object.keys(P.inv).filter(k => ITEMS[k] && !k.startsWith('ko_') && (ITEMS[k].price || 0) >= 20 && P.inv[k] > 0 && (!Object.values(P.equip).includes(k) || P.inv[k] > 1))
      .sort((a, b) => ITEMS[b].price - ITEMS[a].price || ITEMS[a].name.localeCompare(ITEMS[b].name, 'pt'));
  },
  value(k) { return Math.round((ITEMS[k].price || 0) * 1.2); }, // feito com as suas mãos (ou achado): vale um pouco mais que o preço
  showGift(ci) {
    const c = G.civs[ci]; if (!c || c.ruler === 'player') return;
    if (c.atWar) { UI.msg('🎁 Em guerra a relação não sobe: mande a paz primeiro.', 'bad'); return; }
    const p = this.ruler(ci), esc = UI.esc.bind(UI), r = Math.round(c.relation || 0), cum = this.S().gv[ci] || 0;
    const gold = [100, 250, 500, 1000].map(n => `<button class="${P.gold >= n ? '' : 'off'}" data-act="kr" data-op="give" data-c="${ci}" data-g="${n}" ${P.gold >= n ? '' : 'disabled'}><b>${n} 🪙</b><small>+${this.gain(ci, n)} relação</small></button>`).join('');
    const L = this.gifts();
    const items = L.length ? L.map(k => `<div class="kg-it"><span class="ri">${UI.ii(k)}</span><span><b>${esc(ITEMS[k].name)}</b><small>×${P.inv[k]} · vale ${this.value(k)} 🪙</small></span><em>+${this.gain(ci, this.value(k))}</em><button data-act="kr" data-op="give" data-c="${ci}" data-k="${k}">Dar 1</button></div>`).join('')
      : '<p class="muted">Nada de valor na mochila (joias, lingotes, gemas, armas e armaduras boas servem).</p>';
    const body = `<div class="kg">
      <div class="kg-top">${Heraldry.armsSvg(ci, 44)}<div><b>${p ? esc(People.full(p)) : esc(c.rulerName)}</b><small>${p && p.sex === 'f' ? 'soberana' : 'soberano'} de ${esc(CIV_DEFS[ci].name)}</small></div>
        <div class="kg-st"><span>Relação <b>${(r > 0 ? '+' : '') + r}</b></span>${p ? `<span>Amizade <b>${Math.round(p.aff || 0)}</b></span>` : ''}${cum ? `<span>Já deu este mês <b>${cum} 🪙</b></span>` : ''}</div></div>
      <div class="card"><div class="sec">🪙 Ouro <span>você tem ${P.gold.toLocaleString('pt-BR')} 🪙</span></div><div class="kg-gold">${gold}</div></div>
      <div class="card"><div class="sec">💎 Algo de valor da mochila</div><div class="kg-list kscroll">${items}</div></div>
      <small class="muted">Quanto mais valioso, mais a relação sobe (até +100); no mesmo mês, cada presente a mais rende menos. O soberano também fica mais seu amigo.</small></div>`;
    UI.open(`🎁 Presente para ${esc(CIV_DEFS[ci].short)}`, body, 'showKGift', [ci], 'Ouro ou algo de valor ao soberano');
  },
  give(d) {
    const ci = +d.c, c = G.civs[ci]; if (!c || c.ruler === 'player' || c.atWar) return;
    let v = 0, what = '';
    if (d.g) { const n = +d.g; if (P.gold < n) { UI.msg('Você não tem esse ouro.', 'bad'); return; } P.gold -= n; c.treasury += n; v = n; what = `${n} 🪙`; }
    else if (d.k && Inv.count(d.k) > 0 && ITEMS[d.k]) { Inv.add(d.k, -1); v = this.value(d.k); c.treasury += Math.round(v / 2); what = ITEMS[d.k].name; }
    if (!v) return;
    const g = this.gain(ci, v), S = this.S(); S.gv[ci] = (S.gv[ci] || 0) + v;
    Game.addRelation(ci, g); Court.addService(ci, Math.min(30, v * 0.03));
    const p = this.ruler(ci), a = Math.max(1, Math.round(g / 2)); if (p) People.addAff(p, a);
    Sound.play('coin');
    UI.msg(`🎁 ${c.rulerName} aceitou ${what}: +${g} de relação com ${CIV_DEFS[ci].short}${p ? ` e +${a} de amizade` : ''}.`, 'gold');
    this.showGift(ci);
  },

  // ---------------------------------------------------------------- a página Lideranças
  leaders() {
    const esc = UI.esc.bind(UI);
    const person = (p, role, extra) => `<button class="ld-p" data-act="tk" data-op="open" data-id="${p.id}" title="Conversar com ${esc(People.full(p))}"><canvas data-pid="${p.id}" width="38" height="38"></canvas><span><b>${esc(People.full(p))}</b><small title="${role}">💛 ${Math.round(p.aff || 0)} · ${role}${extra || ''}</small></span><i>💬</i></button>`;
    const you = (role) => `<div class="ld-p ld-you"><span class="ld-ic">⭐</span><span><b>Você</b><small>${role}</small></span></div>`;
    const none = (txt) => `<div class="ld-p ld-none"><span class="ld-ic">—</span><span><b>${txt}</b></span></div>`;
    const person0 = person; void person0;
    const gov = (v, vi) => {
      const ch = v.chief === 'player' || v.lord === 'player' ? 'player' : v.chief !== undefined && v.chief !== null ? People.get(v.chief) : null;
      const f = ch && ch !== 'player' && ch.sex === 'f';
      return ch === 'player' ? you(`governa ${esc(v.name)}`) : ch && ch.alive ? person(ch, `${f ? 'governadora' : 'governador'} de ${esc(v.name)}`) : none(`${esc(v.name)}: sem governador`);
    };
    const cards = Isles.pick('lider', this.live()).map(c => {
      const ci = c.id, own = c.ruler === 'player', p = this.ruler(ci), vils = World.villages.map((v, vi) => ({ v, vi })).filter(o => o.v && !o.v.ruin && !o.v.free && o.v.civ === ci);
      const king = own ? you(P.sex === 'f' ? 'rainha do reino' : 'rei do reino') : p ? person(p, p.sex === 'f' ? 'rainha' : 'rei') : none('trono vago');
      return `<div class="card ld-k" style="--c:${Game.civColor(ci)}"><div class="ld-h">${Heraldry.armsSvg(ci, 26)}<b>${esc(CIV_DEFS[ci].short)}</b>${c.atWar && !own ? '<span class="badge">GUERRA</span>' : ''}<small>${vils.length} ${vils.length === 1 ? 'vila' : 'vilas'}</small></div>
        <div class="ld-sec">👑 Soberano</div>${king}<div class="ld-sec">🏘️ Governadores</div><div class="ld-vs kscroll">${vils.length ? vils.map(o => gov(o.v, o.vi)).join('') : '<p class="muted">Nenhuma vila.</p>'}</div></div>`;
    });
    const free = World.villages.map((v, vi) => ({ v, vi })).filter(o => o.v && !o.v.ruin && o.v.free && (!Isles.on() || World.isleAt(o.v.x, o.v.y) === Isles.cur('lider')));
    if (free.length) cards.push(`<div class="card ld-k ld-free"><div class="ld-h"><span class="ld-ic">🏞️</span><b>Vilas livres</b><small>${free.length} ${free.length === 1 ? 'vila' : 'vilas'}</small></div><div class="ld-sec">🏘️ Governadores</div><div class="ld-vs kscroll">${free.map(o => gov(o.v, o.vi)).join('')}</div></div>`);
    if (cards.length % 4) cards.push(`<div class="card ld-k ld-tip"><div class="ld-h"><span class="ld-ic">💬</span><b>Conversar</b></div><p>Clique em um soberano ou governador para abrir a conversa.</p><p>💛 é a amizade com você: ela pesa no convite da corte, nos cargos, nas eleições e nos pedidos.</p><p>Para a relação com o reino inteiro, use os recados em <b>Corte e reinos</b>.</p></div>`);
    return `<div class="cr-page ld">${Isles.tabs('lider', this.live())}<div class="ld-grid">${cards.join('')}</div></div>`;
  },
};

{
  UI.showKGift = ci => Cortes.showGift(ci);
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'kr') { if (d.op === 'give') Cortes.give(d); else Cortes.act(d); return; }
    if (a === 'tribute') { Cortes.showGift(+d.c); return; } // o "Oferecer tributo" do castelo: a mesma janela do presente
    return a0(a, d);
  };
  // os retratos da página Lideranças
  const sk0 = UI.showKingdom.bind(UI);
  UI.showKingdom = function (...a) { const r = sk0(...a); try { const pg = this.panel && this.panel.querySelector('.ld'); if (pg) for (const cv of pg.querySelectorAll('canvas[data-pid]')) { const p = People.get(+cv.dataset.pid); if (p) this.drawPersonPortrait(cv, p, 1.5); } } catch (e) { console.error(e); } return r; };
}
