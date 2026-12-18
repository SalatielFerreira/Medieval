'use strict';
// Serviços (Portfólio): três abas simples.
//  ⚔️ Mercenários: as seis companhias. Contrate e dê a missão: defender um lugar, andar com você ou ir para a guerra.
//  🗡️ Fora da lei: contrate um bandido para roubar ou assassinar alguém que você conhece (contratos.js).
//  📜 Procurados: o mural de recompensas (procurados.js) e o cartaz com a sua cabeça, com o perdão de cada reino.
// Services.subs (as abas de dentro de uma página) e Services.paginate também servem a outras janelas.
const MERC_COLORS = { lobo: '#6a7480', lancas: '#3a3a4a', corvos: '#4a3a5a', leao: '#b8862a', pantano: '#4a6a3a', errantes: '#7a3a2a' };

// a sua cabeça a prêmio: em que reinos, quanto e o perdão
const Wanted = {
  list() { return Object.entries(Crime.W()).filter(([ci]) => Crime.wanted(+ci)).map(([ci, w]) => ({ ci: +ci, w })); },
  total() { return this.list().reduce((a, x) => a + x.w.bounty, 0); },
  pardonCost(ci) { const w = Crime.W()[ci]; return w ? w.bounty * 2 + 300 : 0; },
  pardon(ci) {
    const c = this.pardonCost(ci); if (!c) return; if (P.gold < c) { UI.msg(`O perdão de ${CIV_DEFS[ci].short} custa ${c} 🪙.`, 'bad'); return; }
    P.gold -= c; G.civs[ci].treasury += c; Crime.clear(ci); Game.addRelation(ci, 5);
    UI.msg(`📜 ${G.civs[ci].rulerName} assinou o seu perdão: ${CIV_DEFS[ci].short} não procura mais você.`, 'gold', true);
    Progress.diary(`📜 Comprou o perdão de ${CIV_DEFS[ci].name}.`);
  },
};

const Services = {
  esc(s) { return UI.esc(s); },
  plain(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); },
  TABS: [['merc', '⚔️', 'Mercenários'], ['bando', '🗡️', 'Fora da lei'], ['procurados', '📜', 'Procurados']],
  // o cartaz de procurado (a sua cabeça)
  poster() {
    const W = Wanted.list(), tb = Wanted.total();
    if (!W.length) return `<div class="sv-poster calm"><div class="sv-ph">Ninguém procura você</div><div class="sv-pface">🕊️</div><small>O seu nome está limpo em todos os reinos. Um crime e a cabeça vai a prêmio.</small></div>`;
    return `<div class="sv-poster"><div class="sv-ph">PROCURADO</div><div class="sv-pname">${this.esc(G.name)}</div><div class="sv-preward">${tb.toLocaleString('pt-BR')} 🪙</div><small>pela sua cabeça${tb > 300 ? ' · caçadores de recompensa estão atrás de você' : ''}</small>
      <div class="sv-plist">${W.map(x => `<div class="sv-prow"><span>${Heraldry.armsSvg(x.ci, 18)}</span><span><b>${CIV_DEFS[x.ci].short}</b><small>paga ${x.w.bounty.toLocaleString('pt-BR')} 🪙</small></span>
        <button data-act="pardon" data-c="${x.ci}" ${P.gold >= Wanted.pardonCost(x.ci) ? '' : 'disabled'}>📜 Perdão — ${Wanted.pardonCost(x.ci)} 🪙</button></div>`).join('')}</div></div>`;
  },
  page() {
    const t = (this.TABS.find(x => x[0] === UI.sel.olTab) || this.TABS[0])[0];
    const tabs = `<div class="tabs subtabs sv-sub svc-tabs">${this.TABS.map(([k, ic, l]) => `<button class="tab ${k === t ? 'on' : ''}" data-act="oltab" data-t="${k}">${ic} ${l}${k === 'procurados' && Wanted.list().length ? ' <i class="svc-dot">!</i>' : ''}</button>`).join('')}</div>`;
    return `<div class="sv-root svc svc-${t}">${tabs}<div class="sv-pg svc-body">${t === 'merc' ? this.mercs() : t === 'bando' ? this.crime() : Bounty.page()}</div></div>`;
  },
  // ⚔️ as companhias
  mercs() {
    const mine = Mercs.mine(), men = mine.reduce((a, d) => a + Mercs.co(d.id).size, 0), fee = mine.reduce((a, d) => a + Mercs.fee(d.id), 0);
    const strip = `<div class="sv-strip"><span>🏳️ <b>${mine.length}</b> ${mine.length === 1 ? 'companhia sua' : 'companhias suas'}</span><span>👥 <b>${men}</b> homens</span><span>🪙 <b>${fee}</b> de soldo por mês</span>
      <span class="muted">O soldo sai do seu bolso (ou do tesouro do seu reino). Dois meses sem pagar, a companhia troca de lado.</span></div>`;
    return `${strip}<div class="svc-cos">${MERC_CO.map(d => this.coCard(d)).join('')}</div>`;
  },
  coCard(d) {
    const esc = this.esc.bind(this), c = Mercs.co(d.id), L = Mercs.leader(d.id), my = c.emp === 'player', free = c.emp === null, fee = Mercs.fee(d.id);
    const st = my ? ['mine', '⚔️ Sua'] : free ? ['free', 'Livre'] : ['taken', 'Serve a ' + esc(Mercs.empName(c.emp))];
    let foot;
    if (my) {
      const o = Mercs.mission(d.id), post = MercJobs.post(d.id), J = MERC_JOBS[o];
      foot = `<div class="svc-job"><small>Missão: <b>${J.icon} ${J.name}</b>${post ? ` · ${esc(Guards.name(post))}` : ''}</small>
          <div class="svc-jobs">${Object.entries(MERC_JOBS).map(([k, j]) => `<button class="${k === o ? 'on' : ''}" data-act="mercJob" data-k="${d.id}" data-o="${k}" title="${esc(j.desc)}">${j.icon} ${j.short}</button>`).join('')}</div></div>
        <div class="svc-ca"><button data-act="tk" data-op="open" data-id="${L.id}">💬 ${L.sex === 'f' ? 'A capitã' : 'O capitão'}</button><button data-act="mercOut" data-k="${d.id}">Dispensar</button></div>`;
    } else foot = `<div class="svc-ca">${free ? `<button class="primary" data-act="mercHire" data-k="${d.id}" ${P.gold >= fee ? '' : 'disabled'}>Contratar · ${fee} 🪙 por mês</button>` : '<small class="muted">Não está livre agora.</small>'}</div>`;
    return `<div class="svc-co ${st[0]}" style="--c:${MERC_COLORS[d.id] || '#5a4a3a'}">
      <div class="svc-ch"><span class="svc-flag">${d.icon}</span><span class="svc-cn"><b>${esc(d.name)}</b><i>"${esc(d.motto)}"</i></span><em class="svc-st">${st[1]}</em></div>
      <div class="svc-cs"><span>${L.sex === 'f' ? 'Capitã' : 'Capitão'} <b>${esc(L.name)}</b></span><span>👥 <b>${c.size}</b> homens</span><span>⚔️ força <b>${Mercs.power(d.id)}</b></span><span>🤝 lealdade <b class="${c.loyal < 40 ? 'bad' : ''}">${Math.round(c.loyal)}</b></span>${my || free ? '' : `<span>🪙 <b>${fee}</b> por mês</span>`}</div>
      ${my && c.unpaid ? `<div class="svc-warn">⚠️ ${c.unpaid} ${c.unpaid === 1 ? 'mês' : 'meses'} sem soldo: com 2, trocam de lado</div>` : ''}${foot}</div>`;
  },
  // 🗡️ contratar um bandido
  crime() {
    const esc = this.esc.bind(this), S = Contracts.S(), sel = UI.sel, kind = CONTRACT_KINDS[sel.ctK] ? sel.ctK : 'rob';
    const T = Contracts.targets(kind), A = Contracts.agents(), t = T.find(x => x.id === sel.ctT) || null, a = A.find(x => x.id === sel.ctA) || null;
    const qq = this.plain(sel.ctQ || ''), icon = p => Contracts.isKing(p) ? '👑' : NOBLE_RANKS.includes(p.rank) ? '🎖️' : p.rank === 'knight' ? '🛡️' : Chiefdom.vilOf(p) >= 0 ? '🏘️' : p.sex === 'f' ? '👩' : '🧔';
    let shown = 0;
    const tRows = T.map(x => {
      const n = this.plain(People.full(x)), on = !qq || n.includes(qq); if (on) shown++;
      return `<button class="svc-row ${t === x ? 'on' : ''}" data-act="ct" data-op="t" data-i="${x.id}" data-n="${esc(n)}" ${on ? '' : 'hidden'}><span class="svc-ri">${icon(x)}</span>
        <span><b>${esc(People.full(x))}</b><small>${esc(People.title(x))} · ${esc(People.homeName(x))}${kind === 'rob' ? ` · tem ${Contracts.loot(x).toLocaleString('pt-BR')} 🪙` : ''}</small></span><em>${Contracts.cost(kind, x).toLocaleString('pt-BR')} 🪙</em></button>`;
    }).join('');
    const aRows = A.map(x => `<button class="svc-row ${a === x ? 'on' : ''}" data-act="ct" data-op="a" data-i="${x.id}"><span class="svc-ri">${x.band ? '🏴' : '🗡️'}</span>
      <span><b>${esc(People.full(x))}</b><small>${x.band ? 'bandido' : esc(People.title(x))} · ${t ? `chance ${Math.round(Contracts.chance(kind, t, x) * 100)}%` : `${x.age} anos`} · se for pego, ${Contracts.talkName(x)}</small></span></button>`).join('');
    const go = t && a ? `<div class="svc-sum"><span>${CONTRACT_KINDS[kind].icon} ${CONTRACT_KINDS[kind].name} <b>${esc(People.full(t))}</b></span><span>Quem faz: <b>${esc(People.full(a))}</b></span>
        <span>Chance <b>${Math.round(Contracts.chance(kind, t, a) * 100)}%</b> · custa <b>${Contracts.cost(kind, t).toLocaleString('pt-BR')} 🪙</b></span>
        <button class="primary" data-act="ct" data-op="go" ${P.gold >= Contracts.cost(kind, t) ? '' : 'disabled'}>Contratar o serviço</button></div>`
      : `<p class="muted svc-hint">${!t ? '1. Escolha o alvo na lista.' : '2. Escolha quem vai fazer o serviço.'}</p>`;
    const run = S.list.map(c => { const x = Contracts.target(c), y = People.get(c.aid); return `<div class="svc-run"><span>${CONTRACT_KINDS[c.kind].icon}</span><span><b>${x ? esc(Contracts.tName(c, x)) : '?'}</b><small>${y ? esc(People.full(y)) : '?'} · fica pronto no mês que vem</small></span></div>`; }).join('');
    return `<div class="svc-crime">
      <div class="card svc-c"><div class="sec">1. O serviço e o alvo <span class="svc-qn">${qq ? `${shown} de ${T.length}` : T.length}</span></div>
        <div class="svc-kind">${Object.entries(CONTRACT_KINDS).map(([k, d]) => `<button class="${k === kind ? 'on' : ''}" data-act="ct" data-op="k" data-k="${k}">${d.icon} ${d.name}</button>`).join('')}</div>
        <input class="svc-q" type="search" maxlength="30" placeholder="🔍 Buscar pelo nome" value="${esc(sel.ctQ || '')}" aria-label="Buscar pelo nome">
        <div class="svc-list kscroll">${tRows || `<p class="muted">${kind === 'kill' ? 'Converse com as pessoas para conhecê-las: só dá para mandar matar quem você conhece.' : 'Ninguém que você conhece tem o que roubar.'}</p>`}<p class="muted svc-qnone" ${qq && T.length && !shown ? '' : 'hidden'}>Ninguém com esse nome.</p></div></div>
      <div class="card svc-c"><div class="sec">2. Quem faz <span>bandidos e matadores de aluguel</span></div>
        <div class="svc-list kscroll">${aRows || '<p class="muted">Ninguém aceita agora. Chegue perto de um acampamento de bandidos ou volte no mês que vem.</p>'}</div></div>
      <div class="card svc-c"><div class="sec">3. Contratar</div>${go}
        <div class="sec svc-sub">Em andamento <span>${S.list.length}</span></div><div class="svc-list sm kscroll">${run || '<p class="muted">Nenhum serviço encomendado.</p>'}
          ${S.log.slice(0, 6).map(l => `<div class="svc-log"><em>${Calendar.short(l.day)}</em> ${esc(l.t)}</div>`).join('')}</div>
        <small class="muted">O serviço acontece no mês seguinte. Se der errado, o contratado é preso ou morto e pode contar quem pagou: a família da vítima vira sua inimiga e a sua cabeça vai a prêmio.</small></div></div>`;
  },
};

Object.assign(Services, {
  // as páginas de uma aba: os botões no alto e a página escolhida embaixo
  subs(g, list) {
    const S = UI.sel.svSub || (UI.sel.svSub = {}), cur = list.find(x => x[0] === S[g]) || list[0];
    return `<div class="sv-root" data-g="${g}" data-t="${cur[0]}"><div class="tabs subtabs sv-sub">${list.map(([k, ic, l]) => `<button class="tab ${k === cur[0] ? 'on' : ''}" data-act="svsub" data-g="${g}" data-t="${k}">${ic} ${l}</button>`).join('')}</div>
      <div class="sv-pg">${typeof cur[3] === 'function' ? cur[3]() : cur[3]}</div></div>`; // (a página pode vir como função: só a aberta é montada)
  },
  // o que não cabe na página vira partes (◀ 1/2 ▶), sem cortar nenhum quadro
  paginate() {
    const root = UI.panel && UI.panel.querySelector('.sv-root'), box = root && root.querySelector('.sv-pg'), list = box && box.querySelector('.sv-pl');
    if (!list) return;
    UI.pageList({ items: [...list.children], over: () => box.scrollHeight > box.clientHeight + 1, key: root.dataset.g + ':' + root.dataset.t, store: UI.sel.svPg || (UI.sel.svPg = {}), act: 'svpg', host: root.querySelector('.sv-sub') });
  },
});

{
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'svsub') { (this.sel.svSub || (this.sel.svSub = {}))[d.g] = d.t; this.refresh(); return; }
    if (a === 'svpg') { const P0 = this.sel.svPg || (this.sel.svPg = {}); P0[d.k] = Math.max(0, (P0[d.k] || 0) + +d.d); this.refresh(); return; }
    if (a === 'pardon') { Wanted.pardon(+d.c); this.refresh(); return; }
    return a0(a, d);
  };
  // o item Serviços no menu do Portfólio (o ! quando a sua cabeça está a prêmio)
  const ni0 = Board.navItems.bind(Board);
  Board.navItems = function () { const w = Wanted.list().length; return ni0().concat([['x:outlaw', '🗡️', 'Serviços', w ? '!' : '', w > 0]]); };
  ACHIEVEMENTS.push({ id: 'pardoned', icon: '📜', name: 'Perdoado', desc: 'Compre o perdão de um rei.', t: () => (G.diary || []).some(d => /perdão de/.test(d.text)) });
}

// a busca do alvo (Serviços → Fora da lei): filtra na hora, sem redesenhar (o campo não perde o foco)
document.addEventListener('input', e => {
  const el = e.target; if (!el || !el.matches || !el.matches('.svc-q')) return;
  UI.sel.ctQ = el.value; const qq = Services.plain(el.value), card = el.closest('.svc-c'); if (!card) return;
  let n = 0; const rows = card.querySelectorAll('.svc-row[data-n]');
  for (const r of rows) { const on = !qq || r.dataset.n.includes(qq); r.hidden = !on; if (on) n++; }
  const c = card.querySelector('.svc-qn'); if (c) c.textContent = qq ? `${n} de ${rows.length}` : String(rows.length);
  const none = card.querySelector('.svc-qnone'); if (none) none.hidden = !(qq && rows.length && !n);
});
