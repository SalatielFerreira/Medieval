'use strict';
// Diário do herói redesenhado: Conquistas, Ranking e Heróis em páginas que cabem na janela (o
// que não couber vira partes ◀ 1/2 ▶, com Services.subs/paginate). Os dados e as ações são os de antes.
const DY_TITLES = [[0, '🌱', 'Novato'], [10, '🗡️', 'Aventureiro'], [25, '🛡️', 'Veterano'], [45, '⚔️', 'Campeão'], [70, '👑', 'Lenda'], [95, '🌟', 'Imortal']];

const DiaryView = {
  esc(s) { return UI.esc(s); },
  bar(v, cls) { return `<i class="dv-bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></i>`; },
  // 🏆 conquistas
  ach() {
    const got = ACHIEVEMENTS.filter(a => G.ach[a.id]), pct = Math.round(got.length / ACHIEVEMENTS.length * 100), esc = this.esc.bind(this);
    const tit = DY_TITLES.filter(t => pct >= t[0]).pop(), nextT = DY_TITLES.find(t => t[0] > pct);
    const last = got.slice().sort((a, b) => G.ach[b.id] - G.ach[a.id]).slice(0, 4), next = ACHIEVEMENTS.filter(a => !G.ach[a.id]).slice(0, 4);
    const card = (a, on) => `<div class="dv-a ${on ? 'got' : ''}"><span class="dv-medal">${a.icon}</span><div><b>${esc(a.name)}</b><small>${on ? `✔ ${Calendar.short(G.ach[a.id])}` : esc(a.desc)}</small></div></div>`;
    const resumo = `<div class="dv-achtop"><div class="dv-ring" style="--p:${pct}"><div><b>${got.length}</b><small>de ${ACHIEVEMENTS.length}</small></div></div>
        <div class="dv-title"><small>O seu título</small><h3>${tit[1]} ${tit[2]}</h3><p>${pct}% das conquistas.${nextT ? ` Faltam ${Math.ceil(nextT[0] / 100 * ACHIEVEMENTS.length) - got.length} para ${nextT[1]} ${nextT[2]}.` : ' Não há título acima!'}</p>${this.bar(pct, 'gold')}
          <div class="dv-steps">${DY_TITLES.map(t => `<span class="${pct >= t[0] ? 'on' : ''}">${t[1]}<small>${t[2]}</small></span>`).join('')}</div></div></div>
      <div class="dv-two"><div class="card"><div class="sec">✨ Últimas conquistas</div>${last.map(a => card(a, true)).join('') || '<small class="muted">Nenhuma ainda: comece pelas da direita.</small>'}</div>
        <div class="card"><div class="sec">🎯 Para buscar agora</div>${next.map(a => card(a, false)).join('') || '<small class="muted">Você conquistou tudo!</small>'}</div></div>`;
    return Services.subs('dyach', [['resumo', '🏆', 'Resumo', resumo],
      ['got', '✅', `Conquistadas (${got.length})`, got.length ? `<div class="dv-agrid sv-pl">${got.slice().sort((a, b) => G.ach[b.id] - G.ach[a.id]).map(a => card(a, true)).join('')}</div>` : '<div class="sv-none">🏆<small>Nenhuma conquista ainda.</small></div>'],
      ['todo', '🔒', `A conquistar (${ACHIEVEMENTS.length - got.length})`, `<div class="dv-agrid sv-pl">${ACHIEVEMENTS.filter(a => !G.ach[a.id]).map(a => card(a, false)).join('')}</div>`]]);
  },
  // 🏅 ranking
  rank() {
    const rows = Ranking.rows(), you = Ranking.hero(), esc = this.esc.bind(this), medal = ['🥇', '🥈', '🥉'], n = rows.length;
    const mine = [['💰', 'Ouro', you.wealth.toLocaleString('pt-BR'), 'wealth'], ['🌟', 'Prestígio', you.popularity, 'popularity'], ['⚔️', 'Inimigos derrotados', you.kills, 'kills'], ['👶', 'Filhos', you.children, 'children'], ['💪', 'Força', you.str, 'str'], ['🧠', 'Inteligência', you.int, 'int'], ['⭐', 'Nível', you.level, 'level']];
    const voce = `<div class="dv-me">${mine.map(([ic, l, v, k]) => { const pos = Ranking.place(rows, k), pct = Math.round((1 - (pos - 1) / Math.max(1, n - 1)) * 100);
        return `<div class="dv-mr"><span class="dv-mi">${ic}</span><div><b>${l}</b><small>${v}</small></div><em class="${pos <= 3 ? 'top' : ''}">${pos <= 3 ? medal[pos - 1] : ''} ${pos}º <small>de ${n}</small></em>${this.bar(pct, pos <= 10 ? 'gold' : '')}<small class="dv-pct">melhor que ${Math.max(0, pct)}% do mundo</small></div>`; }).join('')}</div>`;
    const cards = Ranking.CATS.map(([key, ic, title, fmt]) => { const top = Ranking.top(rows, key), pos = key === 'friend' ? 0 : Ranking.place(rows, key);
      return `<div class="card rk-card"><div class="sec">${ic} ${title}${pos ? ` <span>você: ${pos}º</span>` : ''}</div>${top.map((r, i) => `<div class="rk-row ${r.you ? 'you' : ''}" ${r.p ? `data-act="tk" data-op="open" data-id="${r.p.id}"` : ''}><span class="rk-m">${medal[i]}</span>
        <span class="rk-n"><b>${esc(r.name)}</b><small>${esc(r.sub)}${r.p && r.p.civ >= 0 && CIV_DEFS[r.p.civ] ? ' · ' + CIV_DEFS[r.p.civ].short : ''}</small></span><span class="rk-v">${fmt(r[key])}</span></div>`).join('') || '<p class="muted">Ninguém ainda.</p>'}</div>`; }).join('');
    return Services.subs('dyrank', [['voce', '👤', 'Você no mundo', voce], ['rankings', '🏆', 'Os melhores do mundo', `<div class="rk-grid dv-rk sv-pl">${cards}</div>`]]);
  },
  // ⚔️ heróis
  heroes() {
    Heroes.ensure();
    const esc = this.esc.bind(this), npc = Heroes.all();
    // você também entra no ranking da fama (e pode chegar ao primeiro lugar)
    const PS = Progress.S(), you = { you: true, id: -1, name: `${G.name}${G.surname ? ' ' + G.surname : ''}`, civ: G.civs.findIndex(c => c && c.ruler === 'player'), age: P.age,
      hero: { fame: G.fame || 0, epi: 'você', wins: PS.battles || PS.wars_won || 0, kills: (PS.kill_guard || 0) + (PS.kill_lord || 0) + (PS.kill_knight || 0), deeds: [] } };
    const all = [...npc, you].sort((a, b) => b.hero.fame - a.hero.fame), yourPos = all.indexOf(you) + 1, max = Math.max(150, ...all.map(q => q.hero.fame));
    const act = p => p.you ? 'data-you="1"' : `data-act="tk" data-op="open" data-id="${p.id}"`;
    const civN = ci => ci >= 0 && CIV_DEFS[ci] ? CIV_DEFS[ci].short : '';
    const row = (p, i) => { const h = p.hero; return `<div class="dv-hr ${p.you ? 'you' : ''}" ${act(p)}><em>${i + 1}</em>${p.civ >= 0 && CIV_DEFS[p.civ] ? Heraldry.armsSvg(p.civ, 16) : ''}<span><b>${esc(p.name)} <i>${esc(h.epi)}</i></b><small>${civN(p.civ)} · ${h.wins} vitórias · ${h.kills} derrubados</small></span>${this.bar(h.fame / max * 100, 'gold')}<b class="dv-fame">${h.fame}</b></div>`; };
    const pod = [1, 0, 2].map(i => all[i]).map((p, k) => p ? `<div class="dv-pod p${[2, 1, 3][k]} ${p.you ? 'you' : ''}" ${act(p)}><span>${['🥈', '🥇', '🥉'][k]}</span>${p.civ >= 0 && CIV_DEFS[p.civ] ? Heraldry.armsSvg(p.civ, [26, 34, 24][k]) : ''}<b>${esc(p.name)}</b><i>${esc(p.hero.epi)}</i><em>${p.hero.fame} de fama</em><u></u></div>` : '<span></span>').join('');
    const famosos = `<div class="dv-two wide"><div class="card dv-podc"><div class="sec">🏆 Os mais famosos dos dez reinos</div><div class="dv-pods">${pod}</div>
        <div class="dv-you"><span>🌟</span><div><b>A sua fama: ${G.fame || 0} · ${yourPos}º lugar entre ${all.length}</b><small>Vencer batalhas e derrubar heróis inimigos aumenta a sua fama. Os heróis do seu reino lutam ao seu lado.</small></div></div></div>
      <div class="card"><div class="sec">📜 Top 10${yourPos > 10 ? ` <span>você: ${yourPos}º</span>` : ''}</div>${all.slice(0, 10).map(row).join('')}${yourPos > 10 ? row(you, yourPos - 1) : ''}</div></div>`;
    const reinos = `<div class="dv-civs sv-pl">${G.civs.filter(c => CIV_DEFS[c.id]).map(c => { const L = Heroes.of(c.id), war = Diplo.warsOf(c.id).length;
      return `<div class="dv-civ" style="--c:${Game.civColor(c.id)}"><div class="dv-ch">${Heraldry.armsSvg(c.id, 24)}<b>${esc(CIV_DEFS[c.id].short)}</b><small>${war ? '⚔️ em guerra' : '🕊️ em paz'}</small></div>
        ${L.map(p => `<div class="dv-hc" data-act="tk" data-op="open" data-id="${p.id}"><span>${p.hero.fame >= 150 ? '👑' : p.hero.fame >= 80 ? '🥇' : '🏅'}</span><div><b>${esc(p.name)} <i>${esc(p.hero.epi)}</i></b>${this.bar(p.hero.fame / max * 100, 'gold')}<small>${p.hero.deeds[0] ? esc(p.hero.deeds[0].t.length > 60 ? p.hero.deeds[0].t.slice(0, 59) + '…' : p.hero.deeds[0].t) : `${p.age} anos`}</small></div><em>${p.hero.fame}</em></div>`).join('') || '<small class="muted">Nenhum herói.</small>'}</div>`; }).join('')}</div>`;
    const F = Heroes.fallen();
    const lendas = F.length ? `<div class="dv-fallen sv-pl">${F.map(f => `<div class="dv-f"><span>✝</span><div><b>${esc(f.name)} <i>${esc(f.epi)}</i></b><small>${esc(Heroes.civName(f.civ))} · caiu ${esc(f.cause)}${f.by ? ' diante de ' + esc(f.by) : ''} · ${Calendar.short(f.day)} · ${f.wins} vitórias</small></div><em>${f.fame}<small>fama</small></em></div>`).join('')}</div>` : '<div class="sv-none">⚰️<small>Nenhum herói caiu ainda.</small></div>';
    return Services.subs('dyher', [['famosos', '🏆', 'Os mais famosos', famosos], ['reinos', '🏰', 'Por reino', reinos], ['lendas', '⚰️', `Lendas caídas${F.length ? ` (${F.length})` : ''}`, lendas]]);
  },
};

{
  const HEADS = { ach: ['🏆', 'Conquistas', () => `${Object.keys(G.ach || {}).length} de ${ACHIEVEMENTS.length} desbloqueadas`], news: ['📰', 'O Pregoeiro', () => `${News.L().length} notícias · a gente, os negócios, as famílias, as vilas e os reinos`],
    stats: ['📊', 'Estatísticas', () => 'Tudo o que você já fez nesta vida'], rank: ['🏅', 'Ranking do mundo', () => `${Ranking.rows().length - 1} pessoas vivas · clique numa pessoa para conversar`], heroes: ['⚔️', 'Heróis dos reinos', () => `${Heroes.all().length} heróis vivos · clique num herói para conversar`] };
  // escolher um assunto das notícias abre a lista de todas
  const ac0 = UI.act.bind(UI);
  UI.act = function (a, d) { if (a === 'ncat') (this.sel.svSub || (this.sel.svSub = {})).dynews = 'todas'; return ac0(a, d); };
  const sd0 = UI.showDiaryM.bind(UI);
  UI.showDiaryM = function (...a) {
    const op = this.open; let got = null;
    this.open = (...x) => { got = x; };
    try { sd0(...a); } finally { this.open = op; }
    if (!got) return;
    const tab = ['ach', 'rank', 'heroes'].includes(this.sel.dtab) ? this.sel.dtab : 'ach', H = HEADS[tab];
    const t = document.createElement('template'); t.innerHTML = got[1];
    const body = t.content.querySelector('.snav-body');
    if (body) body.innerHTML = `<div class="kpg">${this.pageHead(H[0], H[1], H[2]()).replace('<span class="pg-ic">' + H[0], '<span class="pg-ic gl">' + (NavIcons.nav('dnav', tab) || H[0]))}${DiaryView[tab]()}</div>`;
    const r = this.open(got[0], t.innerHTML, got[2], got[3], got[4]);
    this.fitReino('d:' + tab, 'diary/' + tab);
    try { Services.paginate(); } catch (e) { console.error(e); }
    return r;
  };
}
