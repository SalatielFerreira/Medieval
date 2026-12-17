'use strict';
// ⚰️ A herança e a vida do filho escolhido (quando o herói morre e você continua com um filho):
//  • 💰 Todo o dinheiro é dividido em partes iguais entre os filhos vivos: o da bolsa e o investido — as contas no banco,
//    as aplicações a prazo (o reino devolve o valor aplicado), as ações da Bolsa (pelo preço do dia), o fundo e a
//    poupança. Os outros filhos recebem a parte deles; o escolhido fica com a dele (e com o dinheiro que já tinha).
//    Expedições, rendas dos reinos e o dinheiro posto em vilas e famílias são negócios: ficam com o escolhido.
//  • 🎒 Os itens da mochila, as casas, as construções e os negócios ficam com o filho escolhido.
//  • 👤 Você passa a viver a vida DELE: o nível dele, o ofício (cavaleiro vira a patente de Cavaleiro), o título de
//    nobreza, o cargo na corte do rei, o governo da vila, o trono que ele tiver, o cônjuge e os filhos dele (que viram
//    os seus filhos), e a cidadania do reino onde ele mora.
//  • O que era só do herói que morreu acaba com ele: os títulos, o cargo na corte e o governo das vilas de um reino
//    (a vila escolhe outro governador). As vilas livres são suas: ficam. O trono do seu reino segue a sucessão de sempre.
const Heranca = {
  // o nível de um filho (os moradores não sobem de nível como o herói: a idade, o ofício e os cargos contam)
  level(p) {
    if (!p) return 1;
    let l = 1 + Math.floor(Math.max(0, p.age - 14) / 2);
    l += { knight: 4, ruler: 6, consort: 3, heir: 3, merchant: 2, smith: 2 }[p.rank] || 0;
    if (p.prof === 'scholar') l += 4;
    if (p.nt >= 0) l += p.nt + 1;
    if (Chiefdom.vilOf(p) >= 0) l += 2;
    if (Politics.seatOf(p)) l += 3;
    return Math.min(40, l);
  },
  // o que o filho faz da vida: [ícone, texto]
  life(p) {
    const out = [], sp = typeof p.spouse === 'number' ? G.people[p.spouse] : null, posts = People.posts(p), trade = People.trade(p);
    out.push(['⭐', 'Nível ' + this.level(p)]);
    if (!posts.length || !People.plain(p)) out.push(['💼', trade]);
    for (const x of posts) out.push([x[0], x[2]]);
    if (sp && sp.alive) out.push(['💍', `${p.sex === 'f' ? 'casada' : 'casado'} com ${sp.name}`]);
    const kids = (p.children || []).map(id => G.people[id]).filter(q => q && q.alive);
    if (kids.length) out.push(['👶', kids.length === 1 ? '1 filho' : kids.length + ' filhos']);
    return out;
  },
  // a cadeira dele no círculo de um rei: { ci, k }
  seat(p) {
    const C = Politics.S().circle || {};
    for (const ci in C) for (const k in C[ci]) if (C[ci][k] === p.id && COURT_OFFICES[k]) return { ci: +ci, k };
    return null;
  },
  // ---------------------------------------------------------------- o dinheiro: tudo vira ouro para dividir
  cashOut() {
    let n = 0;
    if (typeof Bank !== 'undefined') {
      const B = Bank.B();
      for (const ci in B.acc) { const a = B.acc[ci] || 0; if (G.civs[ci]) Bank.K(+ci).reserve = Math.max(0, Bank.K(+ci).reserve - a); n += a; }
      B.acc = {};
      for (const t of B.terms || []) { n += t.n; if (G.civs[t.ci] && !G.civs[t.ci].dead) G.civs[t.ci].treasury -= t.n; }
      B.terms = [];
    }
    if (typeof Bolsa !== 'undefined') {
      const X = Bolsa.X();
      for (const [id, q] of Object.entries(X.own || {})) if (X.mkt[id]) n += q * Bolsa.price(id);
      X.own = {}; X.paid = {}; n += X.fund || 0; X.fund = 0;
    }
    if (typeof Fin !== 'undefined') { const D = Fin.D(); n += D.save || 0; D.save = 0; }
    return Math.round(n);
  },
  // ---------------------------------------------------------------- o que acaba com o herói que morreu
  endOldLife() {
    G.courtier = null; G.courtInvite = null;
    G.titles = {}; G.title = { lvl: -1, civ: -1 };
    World.villages.forEach((v, vi) => {
      if (!v || v.lord !== 'player' || v.free) return;
      const p = Politics.best(vi);
      v.lord = undefined; if (p) { v.chief = p.id; v.elected = p.id; v.lordFam = p.fam; }
      const E = Society.E(vi); E.next = G.day + 1; E.me = false;
    });
  },
  // ---------------------------------------------------------------- a vida do filho passa a ser a sua
  takeLife(c, was) {
    // o título de nobreza e a patente de cavaleiro
    if (was.nt >= 0 && G.civs[was.ntCiv] && !G.civs[was.ntCiv].dead) G.titles[was.ntCiv] = was.nt;
    if (was.rank === 'knight' && was.civ >= 0 && G.civs[was.civ] && !G.civs[was.civ].dead && !(G.titles[was.civ] >= 0)) G.titles[was.civ] = 0;
    Court.syncPrincipal();
    // a cidadania: o reino onde ele morava
    if (was.civ >= 0 && G.civs[was.civ] && !G.civs[was.civ].dead) { const S = Cid.S(); S.civ = was.civ; S.since = G.day; }
    // o cargo na corte do rei
    if (was.seat && G.civs[was.seat.ci] && G.civs[was.seat.ci].ruler !== 'player') {
      const cc = Politics.S().circle[was.seat.ci]; if (cc) delete cc[was.seat.k];
      G.courtier = { civ: was.seat.ci, office: was.seat.k, since: G.day, lastVisit: G.day, audience: -99 };
    }
    // o governo da vila
    if (was.vi >= 0) { const v = World.villages[was.vi]; if (v && !(G.civs[v.civ] && G.civs[v.civ].ruler === 'player' && !v.free)) { v.lord = 'player'; v.lordFam = undefined; v.chief = undefined; delete v.elected; } }
    // o cônjuge
    const sp = was.spouse;
    if (sp && sp.alive) {
      sp.spouse = 'player'; sp.kin = null; sp.dating = false; sp.engaged = false; sp.fam = G.playerFam;
      if (sp.rank !== 'consort') sp.home = { type: 'player' };
      G.family.spouse = sp.id;
    }
    // os filhos dele viram os seus
    for (const q of was.kids) {
      if (!q.alive) continue;
      q.kin = 'child'; q.parents = (q.parents || []).map(id => id === c.id ? 'player' : id); q.heroGen = Parentes.gen(); q.aff = Math.max(q.aff || 0, 80); q.met = true;
      if (q.age >= Grown.AGE) q.grown = true; else if (q.home && q.home.type !== 'castle') q.home = { type: 'player' };
    }
    // o trono dele
    if (was.king >= 0 && G.civs[was.king] && !G.civs[was.king].dead) {
      Game.becomeRuler(was.king, `${G.name} já era ${P.sex === 'f' ? 'rainha' : 'rei'}.`);
      if (sp && sp.alive) { sp.rank = 'consort'; sp.home = { type: 'castle', civ: was.king }; }
    }
    Families.refresh();
  },
  // a sociedade secreta do filho: você continua nela (e não na do herói que morreu), no grau que ele já tinha
  takeSociety(k, g) {
    const d = SECRET_SOC[k], K = KOrders.S(); if (!d || K.key === k) return;
    if (K.key) KOrders.leave(`${G.name} não herdou a sociedade de quem morreu: segue a ${d.name}`);
    const S = Secret.S(); S.joinOk = k;
    try { KOrders.join(k); } finally { S.joinOk = null; }
    if (K.key !== k) return;
    S.invites = {}; if (typeof Commerce !== 'undefined' && !Commerce.st().myGuild) Commerce.st().member = k;
    const r = U.clamp(g | 0, 0, KO_RANKS.length - 1); K.pts = Math.max(K.pts || 0, KO_RANKS[r][1]);
    if (KOrders.rank() > 0) UI.msg(`${d.icon} ${G.name} já era ${KOrders.rankName()} da ${d.name}: continua no mesmo grau.`, 'gold');
  },
};

// 🌳 A família do herói da vez. Os filhos de cada geração têm 'player' entre os pais e a geração anotada (heroGen):
// depois que você assume a vida de um filho, os irmãos dele (os filhos da geração anterior) deixam de contar como seus.
// Os pais são o herói anterior e o outro pai ou mãe da pessoa que você era; os sobrinhos, os filhos dos irmãos.
const Parentes = {
  gen() { return (G.dynasty || []).length; },
  byAge(L) { return L.sort((a, b) => b.age - a.age); },
  // um filho seu: marcado como filho, ou com você entre os pais nesta geração (os bastardos também)
  kid(p) { return !!p && !p.becamePlayer && (p.kin === 'child' || ((p.parents || []).includes('player') && p.kin !== 'sibling' && (p.heroGen === undefined || p.heroGen === this.gen()))); },
  kids() { return this.byAge(G.people.filter(p => this.kid(p))); },
  // a pessoa que você era antes de virar herói (o filho que assumiu a vida)
  self() { if (!this.gen()) return null; let me = null; for (const p of G.people) if (p.becamePlayer && (!me || p.id > me.id)) me = p; return me; },
  // os pais: o herói anterior (já morto) e o outro pai ou mãe
  parents() {
    const dyn = G.dynasty || []; if (!dyn.length) return { hero: null, other: null };
    const me = this.self(), o = me && typeof me.parents[1] === 'number' ? G.people[me.parents[1]] : null;
    return { hero: dyn[dyn.length - 1], other: o || G.people.find(p => p.kin === 'parent') || null };
  },
  sibs() { const me = this.self(), g = this.gen() - 1; return this.byAge(G.people.filter(p => p !== me && !p.becamePlayer && (p.kin === 'sibling' || (g >= 0 && (p.parents || []).includes('player') && p.heroGen === g)))); },
  childrenOf(L) { const ids = new Set(L.map(p => p.id)); return ids.size ? this.byAge(G.people.filter(q => (q.parents || []).some(id => ids.has(id)))) : []; },
  // anota a geração de quem tem você entre os pais e ainda não tem (antes de passar a vez)
  mark(g) { for (const p of G.people) if (p.heroGen === undefined && !p.becamePlayer && (p.parents || []).includes('player')) p.heroGen = g; },
};

{
  const ca0 = Game.continueAs.bind(Game);
  Game.continueAs = function (id) {
    const c = People.get(id); if (!c) return ca0(id);
    const kids = this.heirs(), oldName = G.name, mute = typeof Caixa !== 'undefined';
    // os filhos desta geração ficam anotados como dela (viram os seus irmãos); a sociedade secreta do filho, se tiver
    Parentes.mark(Parentes.gen());
    const soc = typeof Secret !== 'undefined' ? Secret.socOf(c) : null, socG = soc && c.socRankK === soc ? c.socRank || 0 : 0;
    // a vida dele, antes que a troca a apague
    const kng = Grown.king(c), was = {
      rank: c.rank, civ: Families.civOf(c), nt: c.nt >= 0 ? c.nt : -1, ntCiv: c.ntCiv, seat: Heranca.seat(c), vi: Chiefdom.vilOf(c),
      king: kng ? kng.id : -1, spouse: typeof c.spouse === 'number' ? G.people[c.spouse] : null,
      kids: (c.children || []).map(k => G.people[k]).filter(Boolean), purse: c.purse || 0, level: Heranca.level(c), life: Heranca.life(c),
    };
    // todo o dinheiro (o da bolsa e o investido) vira ouro para a divisão em partes iguais (Game.continueAs divide)
    if (mute) Caixa.mute++;
    let total;
    try { const inv = Heranca.cashOut(); P.gold += inv; total = P.gold; } finally { if (mute) Caixa.mute--; }
    const r = ca0(id);
    if (mute) Caixa.mute++;
    try {
      Heranca.endOldLife();
      Heranca.takeLife(c, was);
      // os outros filhos de quem morreu (também os bastardos) são os seus irmãos
      for (const p of G.people) if (p !== c && !p.becamePlayer && p.heroGen === Parentes.gen() - 1 && (p.parents || []).includes('player') && p.kin !== 'sibling') p.kin = 'sibling';
      if (soc && soc !== 'own') Heranca.takeSociety(soc, socG);
      // o nível dele (e a vida cheia)
      P.level = Math.max(1, was.level); P.xp = 0; P.maxHp = 100 + (P.level - 1) * 10; P.hp = P.maxHp; P.statPts = 0;
      // o dinheiro que ele já tinha continua dele
      P.gold += was.purse; c.purse = 0;
    } finally { if (mute) Caixa.mute--; }
    const share = Math.floor(total / Math.max(1, kids.length));
    UI.msg(`⚰️ Todo o dinheiro de ${UI.esc(oldName)} (${total.toLocaleString('pt-BR')} 🪙, contando o banco e os investimentos) foi dividido entre ${kids.length} ${kids.length === 1 ? 'filho' : 'filhos'}: ${share.toLocaleString('pt-BR')} 🪙 para cada.${was.purse ? ` Você ainda tinha ${was.purse.toLocaleString('pt-BR')} 🪙 seus.` : ''}`, 'gold', true);
    UI.msg(`👤 Agora você vive a vida de ${G.name}: ${was.life.map(x => x[1]).join(' · ')}.`, 'gold', true);
    this.save(null);
    return r;
  };

  // a escolha do herdeiro mostra a vida de cada filho
  const go0 = UI.showGameOver.bind(UI);
  UI.showGameOver = function (cause) {
    go0(cause);
    for (const b of document.querySelectorAll('#gameover button[data-go="heir"]')) {
      const p = People.get(+b.dataset.id), sp = b.querySelector('span'); if (!p || !sp) continue;
      sp.insertAdjacentHTML('beforeend', `<small class="go-life">${Heranca.life(p).map(x => `${x[0]} ${UI.esc(x[1])}`).join(' · ')}</small>`);
    }
  };
}

// 👤 Os cargos de verdade de um morador, do mais alto ao mais baixo: [ícone, cargo, cargo com o lugar] — o trono, a
// cadeira no círculo do rei, o governo das vilas e o título de nobreza. O título de cada um (People.title, na ficha, na
// conversa e nas listas) passa a ser o cargo mais alto; sem cargo, o ofício de sempre (People.trade).
People.posts = function (p) {
  const out = [];
  if (!p || !p.alive) return out;
  const f = p.sex === 'f', at = ci => CIV_DEFS[ci] ? ' de ' + CIV_DEFS[ci].short : '';
  const king = G.civs.find(c => c && !c.dead && c.rulerId === p.id && c.ruler !== 'player');
  if (king) { const t = CIV_DEFS[king.id].title[f ? 1 : 0]; out.push(['👑', t, t + at(king.id)]); }
  const C = typeof Politics !== 'undefined' ? Politics.S().circle || {} : {};
  for (const ci in C) for (const k0 in C[ci]) if (C[ci][k0] === p.id) {
    const o = KING_CIRCLE[k0] || KING_CIRCLE[KING_CIRCLE_OLD[k0]];
    if (o) out.push([o[2], o[f ? 1 : 0], o[f ? 1 : 0] + at(+ci)]);
  }
  for (const v of World.villages) if (v && v.chief === p.id) { const t = f ? 'Governadora' : 'Governador'; out.push(['🏘️', t, `${t} de ${v.name}`]); }
  if (!king && p.nt >= 0 && PATENTES[p.nt] && G.civs[p.ntCiv]) { const t = Patente.name(p.nt, p.sex); out.push([PATENTES[p.nt].icon, t, t + at(p.ntCiv)]); }
  return out;
};
{
  const tt = People.title.bind(People);
  People.trade = p => tt(p);
  // o ofício é só o de camponês (quem tem cargo e não tem outro ofício: a ficha mostra o cargo no lugar)
  People.plain = p => !!p && tt(p) === RANKS.peasant[p.sex === 'f' ? 'f' : 'm'];
  People.title = function (p) {
    if (p && p.alive && !p.hero && !(p.jail > G.day)) { const ps = People.posts(p); if (ps.length) return ps[0][1]; }
    return tt(p);
  };
}
{
  // jogos salvos antes desta regra: quem tinha um herói anterior entre os pais ganha a geração (Lineage.genOf deduz)
  const ld0 = Game.load.bind(Game);
  Game.load = async function (...a) {
    const r = await ld0(...a);
    try {
      if (G.state === 'play' && Parentes.gen()) { const hp = Lineage.heroPeople(); for (const p of G.people) if (p.heroGen === undefined && !p.becamePlayer && p.kin !== 'child' && (p.parents || []).includes('player')) p.heroGen = Lineage.genOf(p, hp); }
    } catch (e) { console.error(e); }
    return r;
  };
}
