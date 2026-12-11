'use strict';
// Diário redesenhado (computador), no mesmo estilo dos Ajustes: painéis escuros com o fio dourado, ícones em
// quadradinhos coloridos e cartões. Cada página ocupa a janela inteira e o que cresce com o jogo (conquistas, notícias,
// rankings, heróis) rola dentro do próprio quadro — nada fica cortado. As subpáginas (Services.subs), as classes que o
// resto do jogo usa (nw-item, nw-top, data-cat) e as ações (conversar, categorias) são as de antes.
const DZ_CAT = { life: '236,110,180', biz: '255,210,80', fam: '196,150,255', vil: '96,222,96', realm: '255,140,70', war: '255,92,72' };
const DZ = {
  esc(s) { return UI.esc(s); },
  ic: (e, c) => AX.ic(e, c),
  box: (cls, e, c, t, hint, inner) => AX.box(cls, e, c, t, hint, inner),
  bar(v, c) { return `<i class="dz-bar" style="--c:${c || '240,200,96'}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></i>`; },
  talk(id) { return id !== null && id !== undefined && G.people[id] && G.people[id].alive ? ` data-act="tk" data-op="open" data-id="${id}"` : ''; },
  wrap(html) { return `<div class="dz">${html}</div>`; },
  // ---------------------------------------------------------------- 🏆 Conquistas
  ach() {
    const esc = this.esc.bind(this), got = ACHIEVEMENTS.filter(a => G.ach[a.id]), pct = Math.round(got.length / ACHIEVEMENTS.length * 100);
    const tit = DY_TITLES.filter(t => pct >= t[0]).pop(), nextT = DY_TITLES.find(t => t[0] > pct);
    const card = (a, on) => `<div class="dz-a ${on ? 'got' : ''}"><span class="dz-medal">${a.icon}</span><div><b>${esc(a.name)}</b><small>${on ? `✔ conquistada em ${Calendar.short(G.ach[a.id])}` : esc(a.desc)}</small></div></div>`;
    const last = got.slice().sort((a, b) => G.ach[b.id] - G.ach[a.id]), next = ACHIEVEMENTS.filter(a => !G.ach[a.id]);
    const hero = `<div class="aj-box ax-box dz-hero"><div class="ax-hbg"></div>
      <div class="dz-ring" style="--p:${pct}"><div><b>${got.length}</b><small>de ${ACHIEVEMENTS.length}</small></div></div>
      <small class="dz-kick">o seu título</small><h3 class="dz-tit">${tit[1]} ${tit[2]}</h3>
      <p class="dz-sub">${pct}% das conquistas${nextT ? ` · faltam <b>${Math.ceil(nextT[0] / 100 * ACHIEVEMENTS.length) - got.length}</b> para ${nextT[1]} ${nextT[2]}` : ' · não há título acima!'}</p>
      <div class="dz-ladder">${DY_TITLES.map(t => `<span class="${pct >= t[0] ? 'on' : ''} ${t === tit ? 'cur' : ''}"><i>${t[1]}</i><small>${t[2]}</small></span>`).join('')}</div></div>`;
    const resumo = this.wrap(`<div class="ax-cols" style="grid-template-columns:0.9fr 1fr 1fr">${hero}
      ${this.box('dz-list', '✨', '96,222,96', 'Últimas conquistas', `${got.length}`, `<div class="dz-scroll kscroll">${last.slice(0, 12).map(a => card(a, true)).join('') || '<div class="dz-none">🏆<small>Nenhuma ainda: comece pelas da direita.</small></div>'}</div>`)}
      ${this.box('dz-list', '🎯', '255,170,70', 'Para buscar agora', `${next.length} restantes`, `<div class="dz-scroll kscroll">${next.slice(0, 12).map(a => card(a, false)).join('') || '<div class="dz-none">👑<small>Você conquistou tudo!</small></div>'}</div>`)}</div>`);
    const grid = (L, on, e, c, t) => this.wrap(this.box('dz-full', e, c, t, `${L.length}`, L.length ? `<div class="dz-agrid kscroll">${L.map(a => card(a, on)).join('')}</div>` : `<div class="dz-none">🏆<small>Nenhuma conquista ainda.</small></div>`));
    return Services.subs('dyach', [['resumo', '🏆', 'Resumo', resumo], ['got', '✅', `Conquistadas (${got.length})`, grid(last, true, '✅', '96,222,96', 'Conquistadas')], ['todo', '🔒', `A conquistar (${next.length})`, grid(next, false, '🔒', '255,170,70', 'A conquistar')]]);
  },
  // ---------------------------------------------------------------- 📰 Notícias
  news() {
    const esc = this.esc.bind(this), cat = NEWS_CATS.some(c => c[0] === UI.sel.ncat) ? UI.sel.ncat : 'all', all = News.L(), list = cat === 'all' ? all : all.filter(n => n.cat === cat);
    const ico = c => (NEWS_CATS.find(x => x[0] === c) || NEWS_CATS[0])[1];
    const item = n => { const m = n.text.match(/^(\S+)\s+(.*)$/s), lead = m && !/[A-Za-zÀ-ú0-9]/.test(m[1]) ? m : null;
      return `<div class="nw-item dz-n ${this.talk(n.pid) ? 'link' : ''}" data-cat="${n.cat}" style="--c:${DZ_CAT[n.cat] || '214,174,96'}"${this.talk(n.pid)}><span class="dz-ni">${lead ? lead[1] : ico(n.cat)}</span><span class="dz-nt">${esc(lead ? lead[2] : n.text)}</span><em>${Calendar.short(n.day)}</em></div>`; };
    const recent = all.filter(n => G.day - n.day <= 1), top = (recent.length ? recent : all).slice().sort((a, b) => b.w - a.w || b.day - a.day)[0];
    const counts = NEWS_CATS.filter(c => c[0] !== 'all').map(([k, ic, lab]) => `<button class="dz-cnt" style="--c:${DZ_CAT[k] || '214,174,96'}" data-act="ncat" data-k="${k}"><span>${ic}</span><b>${all.filter(x => x.cat === k).length}</b><small>${lab}</small></button>`).join('');
    let fam = News.famous().slice(0, 8); const pop = new Map();
    // ninguém com fama nas notícias ainda: os de mais prestígio do mundo (o mesmo cálculo do Ranking)
    if (fam.length < 3) { const seen = new Set(fam.map(p => p.id)); fam = fam.concat(People.living().filter(p => p.alive && !p.kin && !seen.has(p.id)).map(p => ({ p, v: Ranking.popularity(p) })).sort((a, b) => b.v - a.v).slice(0, 8 - fam.length).map(x => (pop.set(x.p.id, x.v), x.p))); }
    const manchetes = this.wrap(`${top ? `<div class="nw-top dz-head"${this.talk(top.pid)}><span class="dz-hk">📯 ${top.day === G.day ? 'Manchete do mês' : 'Última manchete'} · ${Calendar.short(top.day)}</span><b>${esc(top.text)}</b></div>` : ''}
      <div class="dz-cnts">${counts}</div>
      <div class="ax-cols" style="grid-template-columns:1fr 1.3fr">
        ${this.box('dz-list', '⭐', '255,210,80', 'Gente em destaque', 'clique para conversar', `<div class="dz-scroll kscroll">${fam.map((p, i) => `<div class="dz-row"${this.talk(p.id)}><span class="dz-pos">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="dz-rn"><b>${esc(People.full(p))}</b><small>${esc(People.title(p))} · ${esc(People.homeName(p))}</small></span><span class="dz-rv">${p.fame ? `⭐ ${p.fame}` : pop.get(p.id) ? `🌟 ${pop.get(p.id)}` : ''}</span></div>`).join('') || '<div class="dz-none">⭐<small>Ninguém em destaque ainda.</small></div>'}</div>`)}
        ${this.box('dz-list', '🕰️', '112,128,255', 'As mais recentes', `${all.length} no total`, `<div class="dz-scroll kscroll">${all.slice(0, 30).map(item).join('') || '<div class="dz-none">📰<small>Nada ainda.</small></div>'}</div>`)}</div>`);
    const todas = this.wrap(`<div class="dz-chips">${NEWS_CATS.map(([k, ic, lab]) => { const n = k === 'all' ? all.length : all.filter(x => x.cat === k).length; return `<button class="nw-cat dz-chip ${k === cat ? 'on' : ''}" style="--c:${DZ_CAT[k] || '214,174,96'}" data-act="ncat" data-k="${k}">${ic} ${lab} <small>${n}</small></button>`; }).join('')}</div>
      ${this.box('dz-full', '📰', '214,174,96', NEWS_CATS.find(c => c[0] === cat)[2], `${list.length} notícias`, list.length ? `<div class="nw-list dz-feed kscroll">${list.map(item).join('')}</div>` : '<div class="dz-none">📰<small>Nada por aqui ainda.</small></div>')}`);
    return Services.subs('dynews', [['manchetes', '📯', 'Manchetes', manchetes], ['todas', '📰', `Todas as notícias (${all.length})`, todas]]);
  },
  // ---------------------------------------------------------------- 📊 Estatísticas
  stats() {
    const st = G.stats || {}, kills = Object.keys(st).filter(k => k.startsWith('kill_')).reduce((a, k) => a + st[k], 0);
    const W = [['🪓', 'árvores cortadas', st.trees, '160,110,60'], ['⛏️', 'rochas quebradas', st.ores, '112,128,255'], ['🌿', 'plantas colhidas', st.plants, '96,222,96'], ['🎣', 'peixes pescados', st.fish, '70,214,232'], ['🌱', 'sementes plantadas', st.planted, '140,200,80'], ['🌾', 'alimentos colhidos', st.harvested, '255,210,80'], ['🔨', 'itens criados', st.crafted, '255,140,70'], ['🏗️', 'construções', st.built, '255,92,72']];
    const C = [['⚔️', 'abatidos', kills, '255,92,72'], ['🗡️', 'bandidos derrotados', st.kill_bandit, '196,150,255'], ['☠️', 'governadores derrotados', st.bosses, '236,110,180'], ['🏕️', 'acampamentos destruídos', st.camps, '255,140,70'], ['🛡️', 'golpes bloqueados', st.blocks, '112,128,255'], ['🏆', 'batalhas vencidas', st.battlesWon, '255,210,80'], ['🐫', 'caravanas salvas', st.caravansSaved, '70,214,232'], ['🏴', 'caravanas saqueadas', st.caravansRobbed, '160,150,140']];
    const V = [['💰', 'baús abertos', st.chests, '255,210,80'], ['🍺', 'bebidas tomadas', st.drinks, '255,170,70'], ['🍻', 'lucro da taverna', st.tavernGold, '200,150,60'], ['💍', 'casamentos', st.marriages, '236,110,180'], ['👶', 'filhos', st.children, '255,170,200'], ['🌟', 'nível', P.level, '196,150,255'], ['📅', 'meses vividos', G.day, '112,128,255'], ['🪙', 'ouro agora', P.gold, '255,210,80']];
    const tile = ([e, l, v, c]) => `<div class="dz-tile" style="--c:${c}"><span class="dz-te">${e}</span><b>${(v || 0).toLocaleString('pt-BR')}</b><small>${l}</small></div>`;
    const grid = (L, e, c, t) => this.wrap(this.box('dz-full', e, c, t, 'tudo o que você já fez nesta vida', `<div class="dz-tiles">${L.map(tile).join('')}</div>`));
    const best = W.concat(C, V.slice(0, 5)).filter(x => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 8), mx = Math.max(1, ...best.map(x => x[2]));
    const xp = U.clamp(P.xp / Game.xpNext() * 100, 0, 100);
    const fact = (e, c, v, l) => `<div class="ax-fact">${this.ic(e, c)}<span><b>${v}</b><small>${l}</small></span></div>`;
    const hero = `<div class="aj-box ax-box dz-hero"><div class="ax-hbg"></div>
      <div class="dz-ring lv" style="--p:${xp}"><div><small>nível</small><b>${P.level}</b></div></div>
      <small class="dz-kick">${P.xp.toLocaleString('pt-BR')} / ${Game.xpNext().toLocaleString('pt-BR')} XP para o próximo nível</small>
      <div class="ax-facts">${fact('📅', '112,128,255', G.day, G.day === 1 ? 'mês vivido' : 'meses vividos')}${fact('🪙', '255,210,80', P.gold.toLocaleString('pt-BR'), 'ouro')}${fact('🏆', '96,222,96', Object.keys(G.ach || {}).length, 'conquistas')}${fact('⚔️', '255,92,72', kills, 'abatidos')}${fact('⭐', '255,170,70', (G.fame || 0).toLocaleString('pt-BR'), 'fama')}${fact('👶', '236,110,180', st.children || 0, 'filhos')}</div></div>`;
    const feats = this.box('dz-list', '🏅', '255,210,80', 'Os seus maiores feitos', '', best.length ? `<div class="dz-scroll kscroll">${best.map(([e, l, v, c]) => `<div class="dz-feat" style="--c:${c}">${this.ic(e, c)}<span><b>${v.toLocaleString('pt-BR')}</b><small>${l}</small></span>${this.bar(v / mx * 100, c)}</div>`).join('')}</div>` : '<div class="dz-none">🏅<small>Nada ainda: corte árvores, pesque, lute, construa!</small></div>');
    const resumo = this.wrap(`<div class="ax-cols" style="grid-template-columns:0.85fr 1.15fr">${hero}${feats}</div>`);
    return Services.subs('dystats', [['resumo', '🌟', 'Resumo', resumo], ['trab', '⚒️', 'Trabalho', grid(W, '⚒️', '255,140,70', 'Trabalho')], ['comb', '⚔️', 'Combate', grid(C, '⚔️', '255,92,72', 'Combate')], ['vida', '🍻', 'Vida', grid(V, '🍻', '236,110,180', 'Vida')]]);
  },
  // ---------------------------------------------------------------- 🏅 Ranking
  rank() {
    const rows = Ranking.rows(), you = Ranking.hero(), esc = this.esc.bind(this), medal = ['🥇', '🥈', '🥉'], n = rows.length;
    const mine = [['💰', '255,210,80', 'Ouro', you.wealth.toLocaleString('pt-BR'), 'wealth'], ['🌟', '255,170,70', 'Prestígio', you.popularity, 'popularity'], ['⚔️', '255,92,72', 'Inimigos derrotados', you.kills, 'kills'], ['👶', '236,110,180', 'Filhos', you.children, 'children'],
      ['💪', '255,140,70', 'Força', you.str, 'str'], ['🧠', '196,150,255', 'Inteligência', you.int, 'int'], ['⭐', '112,128,255', 'Nível', you.level, 'level']];
    const voce = this.wrap(this.box('dz-full', '👤', '255,210,80', 'Você no mundo', `entre ${n} pessoas vivas`, `<div class="dz-me">${mine.map(([e, c, l, v, k]) => { const pos = Ranking.place(rows, k), pct = Math.round((1 - (pos - 1) / Math.max(1, n - 1)) * 100);
      return `<div class="dz-mr" style="--c:${c}">${this.ic(e, c)}<span class="dz-ml"><b>${l}</b><small>${v}</small></span><span class="dz-mp ${pos <= 3 ? 'top' : ''}">${pos <= 3 ? medal[pos - 1] + ' ' : ''}${pos}º<small> de ${n}</small></span>${this.bar(pct, c)}<small class="dz-mpct">melhor que ${Math.max(0, pct)}% do mundo</small></div>`; }).join('')}</div>`));
    const CC = { wealth: '255,210,80', popularity: '255,170,70', kills: '255,92,72', children: '236,110,180', str: '255,140,70', int: '196,150,255', level: '112,128,255', age: '160,150,140', friend: '96,222,96' };
    const cards = Ranking.CATS.map(([key, e, title, fmt]) => { const top = Ranking.top(rows, key), pos = key === 'friend' ? 0 : Ranking.place(rows, key);
      return this.box('dz-rk', e, CC[key] || '214,174,96', title, pos ? `você: ${pos}º` : '', top.map((r, i) => `<div class="dz-row ${r.you ? 'you' : ''}" ${r.p ? `data-act="tk" data-op="open" data-id="${r.p.id}"` : ''}><span class="dz-pos">${medal[i]}</span><span class="dz-rn"><b>${esc(r.name)}</b><small>${esc(r.sub)}${r.p && r.p.civ >= 0 && CIV_DEFS[r.p.civ] ? ' · ' + CIV_DEFS[r.p.civ].short : ''}</small></span><span class="dz-rv">${fmt(r[key])}</span></div>`).join('') || '<div class="dz-none"><small>Ninguém ainda.</small></div>'); }).join('');
    const rankings = this.wrap(`<div class="dz-rkgrid kscroll">${cards}</div>`);
    return Services.subs('dyrank', [['voce', '👤', 'Você no mundo', voce], ['rankings', '🏆', 'Os melhores do mundo', rankings]]);
  },
  // ---------------------------------------------------------------- ⚔️ Heróis
  heroes() {
    Heroes.ensure();
    const esc = this.esc.bind(this), npc = Heroes.all(), PS = Progress.S();
    const you = { you: true, id: -1, name: `${G.name}${G.surname ? ' ' + G.surname : ''}`, civ: typeof Cid !== 'undefined' ? Cid.get() : G.civs.findIndex(c => c && c.ruler === 'player'), age: P.age,
      hero: { fame: G.fame || 0, epi: (typeof Nick !== 'undefined' && Nick.get()) || 'você', wins: PS.battles || PS.wars_won || 0, kills: (PS.kill_guard || 0) + (PS.kill_lord || 0) + (PS.kill_knight || 0), deeds: [] } };
    const all = [...npc, you].sort((a, b) => b.hero.fame - a.hero.fame), yourPos = all.indexOf(you) + 1, max = Math.max(150, ...all.map(q => q.hero.fame));
    const act = p => p.you ? 'data-you="1"' : `data-act="tk" data-op="open" data-id="${p.id}"`;
    const civN = ci => ci >= 0 && CIV_DEFS[ci] ? CIV_DEFS[ci].short : '';
    const arms = (ci, s) => ci >= 0 && CIV_DEFS[ci] ? Heraldry.armsSvg(ci, s) : '';
    const row = (p, i) => `<div class="dz-row dz-hr dv-hr ${p.you ? 'you' : ''}" ${act(p)}><span class="dz-pos">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>${arms(p.civ, 18)}<span class="dz-rn"><b>${esc(p.name)} <i>${esc(p.hero.epi)}</i></b><small>${[civN(p.civ), `${p.hero.wins} vitórias`, `${p.hero.kills} derrubados`].filter(Boolean).join(' · ')}</small></span>${this.bar(p.hero.fame / max * 100)}<span class="dz-rv">${p.hero.fame}</span></div>`;
    const pod = [1, 0, 2].map(i => all[i]).map((p, k) => p ? `<div class="dz-pod dv-pod p${[2, 1, 3][k]} ${p.you ? 'you' : ''}" ${act(p)}><span class="dz-pm">${['🥈', '🥇', '🥉'][k]}</span>${arms(p.civ, [30, 40, 28][k])}<b>${esc(p.name)}</b><i>${esc(p.hero.epi)}</i><em>${p.hero.fame} de fama</em><div class="dz-pb"></div></div>` : '').join('');
    const famosos = this.wrap(`<div class="ax-cols" style="grid-template-columns:1fr 1.05fr">
      <div class="aj-box ax-box dz-podbox"><div class="ax-h">${this.ic('🏆', '255,210,80')}<b>Os mais famosos</b><small>dos sete reinos</small></div><div class="dz-pods">${pod}</div>
        <div class="dz-you">${this.ic('🌟', '255,210,80')}<div><b>A sua fama: ${(G.fame || 0).toLocaleString('pt-BR')} · ${yourPos}º lugar entre ${all.length}</b><small>Vencer batalhas e derrubar heróis inimigos aumenta a sua fama. Os heróis do seu reino lutam ao seu lado.</small></div></div></div>
      ${this.box('dz-list', '📜', '214,174,96', 'Os heróis por fama', yourPos > 10 ? `você: ${yourPos}º` : '', `<div class="dz-scroll kscroll">${all.map(row).join('')}</div>`)}</div>`);
    // por reino: você entra no reino que governa (ou no da sua cidadania), na ordem da fama; sem reino, num quadro à parte
    const hc = p => `<div class="dz-hc ${p.you ? 'you' : ''}" ${act(p)}><span>${p.you ? '⭐' : p.hero.fame >= 150 ? '👑' : p.hero.fame >= 80 ? '🥇' : '🏅'}</span><div><b>${esc(p.name)} <i>${esc(p.hero.epi)}</i></b>${this.bar(p.hero.fame / max * 100)}<small>${p.you ? `${p.hero.wins} vitórias · ${p.hero.kills} derrubados` : p.hero.deeds[0] ? esc(p.hero.deeds[0].t) : 'ainda sem feitos'}</small></div><em>${p.hero.fame}</em></div>`;
    const reinos = this.wrap(`<div class="dz-civs kscroll">${G.civs.filter(c => CIV_DEFS[c.id]).map(c => { const L0 = Heroes.of(c.id), war = Diplo.warsOf(c.id).length, col = Game.civColor(c.id);
      const L = you.civ === c.id ? [...L0, you].sort((a, b) => b.hero.fame - a.hero.fame) : L0;
      return `<div class="aj-box ax-box dz-civ" style="--cc:${col}"><div class="ax-h">${arms(c.id, 24)}<b>${esc(CIV_DEFS[c.id].short)}</b><small>${war ? '⚔️ em guerra' : '🕊️ em paz'} · ${you.civ === c.id ? `${L0.length} + você` : `${L0.length} ${L0.length === 1 ? 'herói' : 'heróis'}`}</small></div><div class="ax-in">
        ${L.map(hc).join('') || '<div class="dz-none"><small>Nenhum herói agora.</small></div>'}</div></div>`; }).join('')}${you.civ >= 0 && CIV_DEFS[you.civ] ? '' : `<div class="aj-box ax-box dz-civ" style="--cc:#6a5a44"><div class="ax-h"><span>🏕️</span><b>Sem reino</b><small>sem cidadania</small></div><div class="ax-in">${hc(you)}</div></div>`}</div>`);
    const F = Heroes.fallen();
    const lendas = this.wrap(this.box('dz-full', '⚰️', '160,150,140', 'Lendas caídas', `${F.length}`, F.length ? `<div class="dz-fallen kscroll">${F.map(f => `<div class="dz-f">${this.ic('✝', '160,150,140')}<div><b>${esc(f.name)} <i>${esc(f.epi)}</i></b><small>${esc(Heroes.civName(f.civ))} · caiu ${esc(f.cause)}${f.by ? ' diante de ' + esc(f.by) : ''} · ${Calendar.short(f.day)} · ${f.wins} vitórias</small></div><em>${f.fame}<small>fama</small></em></div>`).join('')}</div>` : '<div class="dz-none">⚰️<small>Nenhum herói caiu ainda.</small></div>'));
    return Services.subs('dyher', [['famosos', '🏆', 'Os mais famosos', famosos], ['reinos', '🏰', 'Por reino', reinos], ['lendas', '⚰️', `Lendas caídas${F.length ? ` (${F.length})` : ''}`, lendas]]);
  },
};

{
  // no computador, as páginas do Diário usam o desenho novo
  for (const k of ['ach', 'news', 'stats', 'rank', 'heroes']) {
    const f0 = DiaryView[k].bind(DiaryView);
    DiaryView[k] = function () { if (document.body.classList.contains('small')) return f0(); try { return DZ[k](); } catch (e) { console.error(e); return f0(); } };
  }
}
