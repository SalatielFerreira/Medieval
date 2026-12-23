'use strict';
// Ordens de cavalaria (Portfólio → ⚜️ Ordens de cavalaria).
//  • Entre numa ordem (Templários, Ordem do Dragão, Ordem da Rosa, Hospitalários): cada uma pede nível e fama, e tem um
//    juramento — quebrar (crimes, matar inocentes; na Ordem do Dragão, fugir da caça às feras) pesa, e três quebras são
//    expulsão.
//  • Missões: todo mês a ordem dá uma (caçar bandidos, limpar acampamento, abater uma fera, vencer guardiões das
//    cavernas, piratas, doar ouro). Cumprir sobe de patente: Escudeiro → Cavaleiro → Comendador → Grão-Mestre.
//  • A partir de Cavaleiro: a armadura da ordem (gibão e elmo) e cavaleiros da ordem que obedecem a você (seguem como
//    capangas: 1 como Cavaleiro, 3 como Comendador, 5 como Grão-Mestre).
//  • Ou funde a sua própria ordem (fama 100, um reino ou título de Conde, 4.000 🪙): nome e cor à sua escolha, você é o
//    Grão-Mestre, e a ordem arma um cavaleiro novo por mês (até 6), com soldo.
const KORDERS = {
  templo: { name: 'Ordem do Templo',  icon: '✠', col: '#e8e4dc', cross: '#b8202a', mat: 'silver', lvl: 5, fame: 30, piety: 10, oath: 'Não cometer crimes e não tirar vidas inocentes.', likes: ['bandits', 'camp', 'donate'] },
  dragao: { name: 'Ordem do Dragão',  icon: '🐉', col: '#2a5a3a', cross: '#e0b040', mat: 'dragon', lvl: 6, fame: 40, oath: 'Nunca recusar a caça a uma fera.', likes: ['beast', 'guardians', 'camp'] },
  rosa:   { name: 'Ordem da Rosa',    icon: '🌹', col: '#7a1a3a', cross: '#f0d0d8', mat: 'gold', lvl: 4, fame: 50, oath: 'Proteger as vilas e não cometer crimes.', likes: ['bandits', 'donate', 'camp'] },
  hospital:{ name: 'Hospitalários',   icon: '✚', col: '#1a1a20', cross: '#f4f4f4', mat: 'iron', lvl: 3, fame: 20, oath: 'Socorrer os pobres, não roubar e não tirar vidas inocentes.', likes: ['donate', 'bandits', 'guardians'] },
};
const KO_RANKS = [['Escudeiro', 0, 0], ['Cavaleiro', 2, 1], ['Comendador', 5, 3], ['Grão-Mestre', 10, 5]]; // [nome, missões, cavaleiros]
const KO_MISSIONS = {
  bandits:   { icon: '🗡️', text: 'Derrote 8 bandidos.', stat: 'kill_bandit', need: 8 },
  camp:      { icon: '🏕️', text: 'Destrua um acampamento de bandidos.', stat: 'camps', need: 1 },
  beast:     { icon: '🐉', text: 'Abata uma fera errante.', stat: 'beasts', need: 1, when: () => typeof Beasts !== 'undefined' && Beasts.L().length > 0 },
  guardians: { icon: '🗝️', text: 'Vença 2 guardiões das cavernas.', stat: 'guardians', need: 2 },
  pirates:   { icon: '🏴‍☠️', text: 'Derrote 4 piratas.', stat: 'kill_pirate', need: 4, when: () => typeof Cais !== 'undefined' ? Cais.list().some(t => t.kind !== 'canoe') : !!G.ship },
  donate:    { icon: '💰', text: 'Doe 250 🪙 à ordem.', need: 250 },
};
const KO_COLORS = ['#b8202a', '#2a4a8a', '#2a6a3a', '#7a1a5a', '#c8a030', '#1a1a20'];

const KOrders = {
  S() { const u = G.urban || (G.urban = {}); return u.korder || (u.korder = { key: null, pts: 0, viol: 0, mission: null, own: null, left: {} }); },
  def() { const S = this.S(); return S.key === 'own' ? S.own : KORDERS[S.key] || null; },
  rank() { const S = this.S(); if (S.key === 'own') return 3; let r = 0; KO_RANKS.forEach(([, n], i) => { if (S.pts >= n && (i < 3 || (G.fame || 0) >= 120)) r = i; }); return r; },
  rankName() { return KO_RANKS[this.rank()][0]; },
  // pode entrar?
  why(k) {
    const d = KORDERS[k], S = this.S();
    if (S.key) return 'Você já é de uma ordem.';
    if ((S.left[k] || -99) > G.day - 12) return 'Esta ordem não aceita você de volta tão cedo.';
    if (P.level < d.lvl) return `Precisa do nível ${d.lvl}.`;
    if ((G.fame || 0) < d.fame) return `Precisa de ${d.fame} de fama.`;
    if (d.piety && (G.piety || 0) < d.piety) return `Precisa de ${d.piety} de fé (reze, doe à igreja).`;
    return null;
  },
  join(k) {
    const e = this.why(k); if (e) { UI.msg(e, 'bad'); return; }
    const S = this.S(); Object.assign(S, { key: k, pts: 0, viol: 0, mission: null, since: G.day });
    const d = KORDERS[k];
    UI.banner(`${d.icon} ${d.name}`);
    UI.msg(`${d.icon} Você jurou diante dos irmãos da ${d.name}: "${d.oath}" Agora é ${KO_RANKS[0][0]}. Cumpra as missões para subir.`, 'gold', true);
    Progress.diary(`${d.icon} Entrou para a ${d.name} como ${KO_RANKS[0][0]}.`); Diplo.chronicle(`${d.icon} ${G.name} ${G.surname || ''} entrou para a ${d.name}.`, true);
    this.newMission();
  },
  leave(why) {
    const S = this.S(), d = this.def(); if (!S.key) return;
    if (S.key !== 'own') S.left[S.key] = G.day;
    for (const p of this.knights()) this.release(p);
    Object.assign(S, { key: null, pts: 0, viol: 0, mission: null, own: null });
    UI.msg(`${d.icon} ${why || 'Você deixou a ordem'}. Os cavaleiros dela voltaram para casa.`, 'bad', true);
    Progress.diary(`${d.icon} Deixou a ${d.name}${why ? ` (${why})` : ''}.`);
  },
  // ---------------------------------------------------------------- missões
  newMission() {
    const S = this.S(), d = this.def(); if (!d || S.key === 'own') return;
    const opts = Object.keys(KO_MISSIONS).filter(m => !KO_MISSIONS[m].when || KO_MISSIONS[m].when());
    const liked = opts.filter(m => d.likes.includes(m)), k = Math.random() < 0.7 && liked.length ? U.pick(liked) : U.pick(opts);
    const M = KO_MISSIONS[k];
    S.mission = { k, until: G.day + 3, base: M.stat ? (Progress.S()[M.stat] || 0) : 0 };
  },
  progress() { const S = this.S(), m = S.mission; if (!m) return 0; const M = KO_MISSIONS[m.k]; return M.stat ? Math.max(0, (Progress.S()[M.stat] || 0) - m.base) : 0; },
  done() {
    const S = this.S(), d = this.def(), r0 = this.rank(); S.pts++; S.mission = null;
    Court.addFame(5); Game.gainXp(60);
    UI.msg(`${d.icon} Missão cumprida para a ${d.name}! (+5 de fama)`, 'gold', true);
    const r1 = this.rank();
    if (r1 > r0) this.promote(r1);
    this.newMission();
  },
  donate() { const S = this.S(); if (!S.mission || S.mission.k !== 'donate') return; if (P.gold < 250) { UI.msg('Você precisa de 250 🪙.', 'bad'); return; } P.gold -= 250; Sound.play('coin'); this.done(); },
  promote(r) {
    const d = this.def(), [name] = KO_RANKS[r];
    UI.banner(`${d.icon} ${name} da ${d.name}!`);
    UI.msg(`${d.icon} Você agora é ${name} da ${d.name}${r >= 1 ? ': já pode vestir o kit da sociedade e recrutar cavaleiros irmãos no templo' : ''}.`, 'gold', true);
    Progress.diary(`${d.icon} Subiu a ${name} da ${d.name}.`);
    if (r >= 1) this.armor();
  },
  // o kit da sociedade: elmo, gibão, grevas e botas, tudo na cor da sociedade (a cor principal), com o símbolo dela
  // (a cor da cruz) no peito e na crista do elmo; os ícones também saem nas cores da sociedade
  KIT: [['tabard', 'torso', 'Gibão', 400, 10, 'cuirass', 0], ['helm', 'head', 'Elmo', 260, 6, 'helm', 0], ['greaves', 'legs', 'Grevas', 220, 5, 'greaves', 0.16], ['boots', 'feet', 'Botas', 160, 3, 'iboots', 0.28]],
  kitKeys(k) { return k ? this.KIT.map(x => `ko_${x[0]}_${k}`) : []; },
  armorKeys() { return this.kitKeys(this.S().key); },
  mixCol(c, t, f) { const h = x => { x = String(x || '#777').replace('#', ''); if (x.length === 3) x = x.split('').map(q => q + q).join(''); return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16) || 0); }; const A = h(c), B = h(t); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); },
  // os desenhos do kit: gibão com a cruz da sociedade, elmo fechado com penacho, grevas com joelheiras e botas de placa
  // (m = cor da sociedade, d = sombra, l = brilho, x = cor da cruz)
  KIT_ART: {
    tabard: (x, emb) => (m, d, l) => `<path d="M9 4 L13 3 Q16 6.5 19 3 L23 4 L26 9 L23 11 L23 28 L9 28 L9 11 L6 9 Z" fill="${m}" stroke="${d}" stroke-width="1.4"/><path d="M6 9 L9 11 L9 15 L5.5 13 Z M26 9 L23 11 L23 15 L26.5 13 Z" fill="${d}"/><path d="M13 3 Q16 6.5 19 3" stroke="${l}" stroke-width="1.3" fill="none"/>${emb && typeof Emblem !== 'undefined' ? `<g transform="translate(10.4 7.2) scale(0.35)">${Emblem.inner(emb, x)}</g>` : `<rect x="14.5" y="8" width="3" height="12" fill="${x}"/><rect x="11" y="11.5" width="10" height="3" fill="${x}"/>`}<rect x="9" y="21" width="14" height="2.2" fill="${d}"/><rect x="14.8" y="20.6" width="2.6" height="3" rx=".5" fill="#d9b45a" stroke="#8a6a20" stroke-width=".6"/><path d="M11 24 L11 27 M21 24 L21 27" stroke="${l}" stroke-width="1" opacity=".6"/>`,
    helm: x => (m, d, l) => `<path d="M16 5 Q19 0.5 25 1.5 Q21 3 19.5 6.5 Z" fill="${x}" stroke="${d}" stroke-width=".8"/><path d="M7.5 13 Q7.5 5 16 5 Q24.5 5 24.5 13 L24.5 26 Q16 29.5 7.5 26 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="9.5" y="13" width="13" height="2.4" rx=".6" fill="#1a1410"/><rect x="15" y="15.4" width="2" height="11" fill="${x}"/><circle cx="11.5" cy="20" r=".9" fill="#1a1410"/><circle cx="11.5" cy="23" r=".9" fill="#1a1410"/><circle cx="20.5" cy="20" r=".9" fill="#1a1410"/><circle cx="20.5" cy="23" r=".9" fill="#1a1410"/><path d="M10.5 10 Q12.5 7 16 7" stroke="${l}" stroke-width="1.4" fill="none"/>`,
    greaves: x => (m, d, l) => `<path d="M8.5 3 L14.5 3 L14 27 L8 27 Z M17.5 3 L23.5 3 L24 27 L18 27 Z" fill="${m}" stroke="${d}" stroke-width="1.4"/><rect x="8.5" y="3" width="6" height="2.5" fill="${x}"/><rect x="17.5" y="3" width="6" height="2.5" fill="${x}"/><ellipse cx="11.3" cy="13.5" rx="3.6" ry="2.6" fill="${l}" stroke="${d}" stroke-width="1"/><ellipse cx="20.7" cy="13.5" rx="3.6" ry="2.6" fill="${l}" stroke="${d}" stroke-width="1"/><path d="M10 18 L10 25 M19.5 18 L19.5 25" stroke="${l}" stroke-width="1.2"/>`,
    boots: x => (m, d, l) => `<path d="M7 4 L15 4 L15 19 L25 20.5 Q29.5 26 25.5 28 L7 28 Z" fill="${m}" stroke="${d}" stroke-width="1.5"/><rect x="7" y="4" width="8" height="3.2" fill="${x}"/><path d="M7 12 L15 12 M15 20 L15 28 M19 20.6 L19 28 M22.5 21 L22.5 28" stroke="${d}" stroke-width="1.2"/><path d="M9 8 L9 26" stroke="${l}" stroke-width="1.3"/><path d="M7 26.3 L27.5 26.3" stroke="${d}" stroke-width="1.8"/>`,
  },
  makeItems(k, d) {
    if (!d) return;
    const col = d.col || '#5a4a8a', cr = d.cross || '#e8d8a0', icons = { tabard: d.icon || '🛡️', helm: '🪖', greaves: '🦵', boots: '🥾' };
    if (typeof MAT !== 'undefined') MAT['soc_' + k] = [col, this.mixCol(col, '#000000', 0.45), this.mixCol(col, '#ffffff', 0.4)];
    for (const [part, slot, nm, price, def, shape, dark] of this.KIT) {
      const id = `ko_${part}_${k}`, c = dark ? this.mixCol(col, '#000000', dark) : col;
      if (!ITEMS[id] || ITEMS[id].color !== c) ITEMS[id] = { name: `${nm} da ${d.name}`, icon: icons[part], cat: 'Armaduras', price, slot, def, color: c, korder: k, key: id, ...(part === 'tabard' || part === 'helm' ? { crest: cr } : {}) };
      if (typeof ART_SHAPES !== 'undefined') {
        // o emblema da sociedade também no elmo, nas grevas e nas botas (assim nenhuma peça repete a de outra sociedade)
        const emb = d.emb || Emblem.key(d.icon), base = this.KIT_ART[part](cr, emb), ov = { helm: [12.5, 5.6, 0.22], greaves: [9.1, 18.6, 0.15], boots: [8.2, 8.6, 0.19] }[part];
        ART_SHAPES[id] = ov ? (m, dd, l) => base(m, dd, l) + `<g transform="translate(${ov[0]} ${ov[1]}) scale(${ov[2]})">${Emblem.inner(emb, cr)}</g>` : base; ART_ITEMS[id] = [id, 'soc_' + k]; } else ART_ITEMS[id] = [shape, 'soc_' + k];
      if (typeof ART_CACHE !== 'undefined') delete ART_CACHE[id];
    }
  },
  // pega o kit que faltar (e, com wear, veste tudo)
  armor(wear) {
    const S = this.S(); if (!S.key) return; this.makeItems(S.key, this.def());
    for (const id of this.armorKeys()) { if (!Inv.count(id)) Inv.add(id, 1); if (wear && Inv.count(id) > 0) P.equip[ITEMS[id].slot] = id; }
  },
  // os cavaleiros da sociedade com o kit inteiro
  dress(p) { const k = p && p.korder; if (!k) return; this.makeItems(k, k === 'own' ? this.S().own : KORDERS[k]); for (const id of this.kitKeys(k)) if (ITEMS[id]) p.equip[ITEMS[id].slot] = id; },
  // cavaleiros irmãos que seguem você (recrutados no templo: aba Cavaleiros)
  knights() { return People.living().filter(p => p.alive && p.korder); },
  // devolve o cavaleiro à vida dele (a roupa de antes e a casa)
  release(p) {
    if (!p) return; p.korder = null; p.korderWait = false; if (p.koOld) { p.equip = p.koOld; delete p.koOld; }
    if (p.capanga) { p.capanga = false; for (const e of G.ents) if (e.npc === p) e.dead = true; G.spawned.delete(p.id); }
  },
  call(p) {
    if (p.capanga) return true;
    if (Game.allies().length >= Game.followerCap()) { p.korderWait = true; return false; }
    p.capanga = true; p.korderWait = false; Game.spawnCapanga(p);
    UI.msg(`${this.def().icon} ${People.full(p)}, cavaleir${p.sex === 'f' ? 'a' : 'o'} da sociedade, agora segue você.`, 'gold');
    return true;
  },
  // juramento quebrado
  violate(what) {
    const S = this.S(), d = this.def(); if (!S.key || S.key === 'own') return;
    S.viol++;
    if (S.viol >= 3) { this.leave(`expulso da ${d.name}: ${what}`); return; }
    UI.msg(`${d.icon} Você quebrou o juramento da ${d.name} (${what}). ${3 - S.viol === 1 ? 'Mais uma e você é expulso.' : `Mais ${3 - S.viol} e você é expulso.`}`, 'bad', true);
  },
  // ---------------------------------------------------------------- a sua própria ordem
  canFound() {
    if (this.S().key) return 'Deixe a sua ordem antes de fundar outra.';
    if ((G.fame || 0) < 100) return 'Precisa de 100 de fama.';
    if (!G.civs.some(c => c.ruler === 'player') && !Court.titledCivs().some(ci => Court.levelIn(ci) >= 2)) return 'Precisa governar um reino ou ter o título de Conde.';
    if (P.gold < 4000) return 'Custa 4.000 🪙.';
    return null;
  },
  found(name, col) {
    const e = this.canFound(); if (e) { UI.msg(e, 'bad'); return; }
    name = String(name || '').trim().slice(0, 40) || `Ordem de ${G.surname || G.name}`;
    P.gold -= 4000;
    const S = this.S(); Object.assign(S, { key: 'own', pts: 0, viol: 0, mission: null, own: { name, icon: '⚜️', col: KO_COLORS.includes(col) ? col : KO_COLORS[0], cross: '#f0e0b0', mat: 'gold', since: G.day, oath: 'A palavra do líder é a lei.' } });
    UI.banner(`⚜️ ${name}`); UI.msg(`⚜️ Você fundou a ${name} e é o líder dela. No templo você recruta cavaleiros irmãos para seguir você.`, 'gold', true);
    Progress.diary(`⚜️ Fundou a ${name}.`); Diplo.chronicle(`⚜️ ${G.name} ${G.surname || ''} fundou a ${name}.`, true);
    this.armor();
  },
  // ---------------------------------------------------------------- todo mês
  monthTick() {
    const S = this.S(), d = this.def(); if (!d) return;
    if (S.key === 'own') {
      Court.addFame(1);
      return;
    }
    const m = S.mission;
    if (m && m.k !== 'donate' && this.progress() >= KO_MISSIONS[m.k].need) this.done();
    else if (m && G.day > m.until) {
      S.pts = Math.max(0, S.pts - 1); S.mission = null;
      if (S.key === 'dragao' && m.k === 'beast') this.violate('fugiu da caça à fera');
      else UI.msg(`${d.icon} Você não cumpriu a missão da ${d.name} a tempo.`, 'bad');
      if (this.S().key) this.newMission();
    } else if (!m) this.newMission();
  },
  // ---------------------------------------------------------------- a página
  page() {
    const S = this.S(), d = this.def(), esc = UI.esc.bind(UI);
    if (d) {
      const r = this.rank(), next = KO_RANKS[r + 1], m = S.mission, M = m && KO_MISSIONS[m.k];
      const prog = m && M.stat ? `${Math.min(this.progress(), M.need)}/${M.need}` : '';
      return `<div class="card ko-me" style="--ko:${d.col};--kx:${d.cross}"><div class="ko-banner"><span>${Emblem.svg(Secret.embKey(d), d.cross, 28)}</span></div><div><h3>${esc(d.name)}</h3><small>${this.rankName()}${S.key !== 'own' ? ` · ${S.pts} missões${next ? ` · ${next[0]} com ${next[1]}${r + 1 === 3 ? ' e 120 de fama' : ''}` : ''}` : ` · fundada por você · ${this.knights().length} cavaleiros`}</small>
          <p class="dt-desc">⚖️ Juramento: ${esc(d.oath)}${S.key !== 'own' ? ` · quebras: ${S.viol}/3` : ''}</p></div></div>
        ${S.key !== 'own' ? `<div class="card"><div class="sec">📜 Missão do mês</div>${m ? `<div class="ko-mis"><span>${M.icon}</span><div><b>${M.text}</b><small>${prog ? `progresso ${prog} · ` : ''}até ${Calendar.short(m.until)}</small></div>${m.k === 'donate' ? `<button class="primary" data-act="ko" data-op="donate" ${P.gold >= 250 ? '' : 'disabled'}>Doar 250 🪙</button>` : ''}</div>` : '<p class="muted">Nenhuma missão agora.</p>'}</div>` : ''}
        <div class="act-row"><button class="danger" data-act="ko" data-op="leave">🏳️ Deixar a ordem</button></div>`;
    }
    const rows = Object.entries(KORDERS).map(([k, o]) => { const e = this.why(k); return `<div class="crow ko-row" style="--ko:${o.col};--kx:${o.cross}"><span class="ri ko-ic">${o.icon}</span><span><b>${o.name}</b><small>Juramento: ${o.oath} · nível ${o.lvl}, fama ${o.fame}${o.piety ? `, fé ${o.piety}` : ''}</small></span>
      <span class="act-row"><button class="primary" data-act="ko" data-op="join" data-k="${k}" ${e ? 'disabled' : ''} title="${e || ''}">${e ? esc(e) : 'Fazer o juramento'}</button></span></div>`; }).join('');
    const fe = this.canFound();
    return `<div class="card"><div class="sec">⚜️ As ordens dos Dez Reinos</div><p class="dt-desc">Cada ordem dá missões; cumprindo, você sobe de Escudeiro a Grão-Mestre, ganha a armadura dela e cavaleiros que seguem você. Quebrar o juramento três vezes é expulsão.</p>${rows}</div>
      <div class="card"><div class="sec">✨ Fundar a sua ordem <span>${fe ? esc(fe) : 'você pode'}</span></div>
        <div class="act-row ko-found"><input id="koName" maxlength="40" placeholder="Ordem de ${esc(G.surname || G.name)}">${KO_COLORS.map(c => `<button class="ko-col" data-act="ko" data-op="col" data-c="${c}" style="background:${c}" ${UI.sel.koCol === c ? 'data-on="1"' : ''}></button>`).join('')}
        <button class="primary" data-act="ko" data-op="found" ${fe ? 'disabled' : ''}>⚜️ Fundar — 4.000 🪙</button></div></div>`;
  },
};

{
  // juramento: crimes e vidas inocentes
  const cm0 = Crime.commit.bind(Crime);
  Crime.commit = function (...a) { const r = cm0(...a); if (r && ['templo', 'rosa', 'hospital'].includes(KOrders.S().key)) KOrders.violate(String(a[1] || 'um crime')); return r; };
  const as0 = Faith.addSin.bind(Faith);
  Faith.addSin = function (n, why) { const r = as0(n, why); if (/inocente/i.test(why || '') && ['templo', 'hospital'].includes(KOrders.S().key)) KOrders.violate('tirou uma vida inocente'); return r; };
  // as armaduras das ordens já conhecidas (jogo salvo)
  for (const [k, d] of Object.entries(KORDERS)) KOrders.makeItems(k, d);
  const ld0 = Game.load.bind(Game);
  Game.load = async function (...a) {
    const r = await ld0(...a);
    if (G.state === 'play') {
      const K = KOrders.S(); if (K.own) KOrders.makeItems('own', K.own);
      // sem a sociedade fundada, o kit dela não existe mais: sai da mochila e do corpo
      const gone = k => /^ko_[a-z]+_own$/.test(Inv.baseOf(k)) && !ITEMS[Inv.baseOf(k)];
      for (const k of Object.keys(P.inv || {})) if (gone(k)) delete P.inv[k];
      if (P.stacks) for (const k of Object.keys(P.stacks)) if (gone(k)) delete P.stacks[k];
      if (P.equip) for (const sl in P.equip) if (P.equip[sl] && gone(P.equip[sl])) P.equip[sl] = null;
      if (P.bag) P.bag = P.bag.map(k => k && gone(k) ? null : k);
      // a vestimenta das ordens de antes vira a da sociedade que ficou no lugar (Templo → Templários, Rosa → Rosa-Cruz...)
      if (typeof SECRET_FROM !== 'undefined') {
        const nw = k => { const b = Inv.baseOf(k), m = b.match(/^ko_([a-z]+)_([a-z]+)$/); return m && SECRET_FROM[m[2]] && ITEMS[`ko_${m[1]}_${SECRET_FROM[m[2]]}`] ? `ko_${m[1]}_${SECRET_FROM[m[2]]}` + k.slice(b.length) : null; };
        for (const k of Object.keys(P.inv || {})) { const n = nw(k); if (n) { P.inv[n] = (typeof P.inv[k] === 'number' ? (P.inv[n] || 0) + P.inv[k] : P.inv[k]); delete P.inv[k]; } }
        if (P.stacks) for (const k of Object.keys(P.stacks)) { const n = nw(k); if (n) { P.stacks[n] = P.stacks[k]; delete P.stacks[k]; } }
        if (P.equip) for (const sl in P.equip) { const n = P.equip[sl] && nw(P.equip[sl]); if (n) P.equip[sl] = n; }
        if (P.bag) P.bag = P.bag.map(k => (k && nw(k)) || k);
      }
    }
    return r;
  };
  Month.on('KOrders.monthTick', () => KOrders.monthTick());
  // Portfólio → Gestão
  const ni0 = Board.navItems.bind(Board);
  Board.navItems = function () { const d = KOrders.def(); return ni0().concat([['x:ordens', '⚜️', 'Ordens de cavalaria', d && KOrders.S().mission ? '!' : '']]); };
  const kp0 = UI.kPage.bind(UI);
  UI.kPage = function (nav) { if (nav === 'x:ordens') return UI.pageHead('⚜️', 'Ordens de cavalaria', 'Juramento, missões, patentes, armadura e cavaleiros') + KOrders.page(); return kp0(nav); };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a !== 'ko') return a0(a, d);
    switch (d.op) {
      case 'join': KOrders.join(d.k); break;
      case 'donate': KOrders.donate(); break;
      case 'armor': KOrders.armor(true); UI.msg('🛡️ Você vestiu o kit da sociedade: elmo, gibão, grevas e botas nas cores dela.', 'gold'); break;
      case 'leave': Dialog.confirm({ icon: '🏳️', title: 'Deixar a ordem', danger: true, ok: 'Deixar', text: 'Os cavaleiros dela voltam para o comando e você perde a patente.' }, () => { KOrders.leave(); UI.refresh(); }); return;
      case 'col': UI.sel.koCol = d.c; break;
      case 'found': { const el = document.getElementById('koName'); KOrders.found(el ? el.value : '', UI.sel.koCol); break; }
    }
    UI.refresh();
  };
  ACHIEVEMENTS.push({ id: 'knight_o', icon: '⚜️', name: 'Cavaleiro de uma Ordem', desc: 'Chegue a Cavaleiro numa ordem.', t: () => KOrders.S().key && KOrders.rank() >= 1 }, { id: 'grandmaster', icon: '👑', name: 'Líder de uma sociedade', desc: 'Chegue ao grau mais alto de uma sociedade (na Maçonaria, Grão-Mestre).', t: () => KOrders.S().key && KOrders.rank() >= 3 });
}
