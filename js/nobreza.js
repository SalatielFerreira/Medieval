'use strict';
// A nobreza viva: o povo também tem títulos de verdade (p.nt: 0 Cavaleiro … 4 Duque, no reino p.ntCiv), além dos que
// vêm do cargo (patentes.js: governador é Marquês, o círculo do rei são Duques, a família real são Príncipes).
//  • No começo, os chefes das casas mais influentes de cada reino já são nobres: um Duque, dois Condes e três Barões.
//  • Todo janeiro, o rei promove quem o serve (o círculo do rei, os governadores e os cavaleiros): um título a mais para
//    o mais capaz. No reino há no máximo 2 Duques, 3 Marqueses, 4 Condes e 6 Barões por título concedido.
//  • O título passa ao filho mais velho (adulto) quando o nobre morre; sem filho adulto, o título se perde.
//  • O cônjuge leva a patente do outro: casar com um Duque faz da esposa Duquesa consorte — e vale para você também
//    (casar com um nobre do reino faz de você nobre consorte: a parte dos impostos, governar vilas, o trono).
//  • Todo janeiro, em cada reino, uma casa nobre casa um filho com o filho de uma casa de título mais alto.
//  • Golpe do Duque: com o rei impopular (povo abaixo de 40% de felicidade), um Duque ambicioso pode tentar tomar o
//    trono (3% por mês; um golpe a cada 5 anos por reino). Dando certo, o rei cai e o Duque é coroado; dando errado, o
//    Duque é executado. No seu reino, o Duque ambicioso que não gosta de você arma um complô (Reinado → complôs).
//  • A casa real (👑) é a família de quem reina e muda com a coroa (herança, golpe, trono tomado, nova dinastia).
//  • No seu reino (Reinado → Vilas e audiências → Nobreza do reino) você promove e rebaixa os nobres: promover agrada
//    (+15 de amizade) mas aumenta a ambição; rebaixar ofende (−30) e a nobreza não gosta.
const NOB_SEED = [4, 2, 2, 1, 1, 1];
const NOB_CAP = { 1: 6, 2: 4, 3: 3, 4: 2 };
const NOB_COUP_GAP = 60, NOB_COUP_CH = 0.03, NOB_AMB = 65;

const Nobles = {
  S() { const u = G.urban || (G.urban = {}); return u.nob || (u.nob = { seeded: false, coup: {}, yr: -1 }); },
  title(p, ci) { return p && p.alive && p.ntCiv === ci && p.nt >= 0 ? p.nt : -1; },
  of(ci) { return People.living().filter(p => p.alive && p.ntCiv === ci && p.nt >= 0); },
  count(ci, l) { return this.of(ci).filter(p => p.nt === l).length; },
  // pode receber título? (adulto, do povo, fora da sua casa e sem coroa)
  fit(p) { return !!p && p.alive && p.age >= 18 && !p.kin && !p.capanga && p.spouse !== 'player' && !['ruler', 'consort', 'heir', 'child'].includes(p.rank); },
  grant(p, ci, l) { p.nt = l; p.ntCiv = ci; },
  strip(p) { delete p.nt; delete p.ntCiv; },
  // os primeiros nobres: os chefes das casas mais influentes de cada reino
  seed() {
    const S = this.S(); if (S.seeded) return; S.seeded = true;
    for (const c of G.civs) {
      if (!c || c.dead) continue;
      let k = 0;
      for (const { f } of Families.ranking(c.id)) {
        if (k >= NOB_SEED.length) break; if (f.player) continue;
        const h = Families.head(f); if (!this.fit(h) || h.nt >= 0) continue;
        this.grant(h, c.id, NOB_SEED[k++]);
      }
    }
  },
  // quem serve à coroa: o círculo do rei, os governadores e os cavaleiros do reino
  servants(ci) {
    const out = new Set(), cc = typeof Politics !== 'undefined' ? Politics.S().circle[ci] : null;
    if (cc) for (const id of Object.values(cc)) out.add(G.people[id]);
    for (const v of World.villages) if (v && !v.free && v.civ === ci && v.chief !== undefined && v.chief !== 'player') out.add(G.people[v.chief]);
    for (const p of People.living()) if (p.rank === 'knight' && p.civ === ci) out.add(p);
    return [...out].filter(p => this.fit(p));
  },
  inCircle(p, ci) { const cc = typeof Politics !== 'undefined' ? Politics.S().circle[ci] : null; return !!cc && Object.values(cc).includes(p.id); },
  // o próximo título de alguém (−1: não pode subir)
  next(p, ci) {
    const cur = this.title(p, ci), n = cur < 1 ? 1 : cur + 1;
    if (n > 4 || this.count(ci, n) >= NOB_CAP[n]) return -1;
    if (n === 4 && cur < 3) return -1; // Duque só quem já é Marquês
    return n;
  },
  // janeiro: o rei promove quem o serve
  promote(ci) {
    const c = G.civs[ci]; if (!c || c.dead || c.anarchy || c.ruler === 'player') return null;
    const L = this.servants(ci).map(p => ({ p, n: this.next(p, ci) })).filter(x => x.n > 0 && (x.n < 4 || this.inCircle(x.p, ci)))
      .map(x => ({ ...x, s: Court.traits(x.p).comp * 2 + (this.title(x.p, ci) + 1) * 3 + (this.inCircle(x.p, ci) ? 4 : 0) })).sort((a, b) => b.s - a.s);
    const x = L[0]; if (!x) return null;
    this.grant(x.p, ci, x.n);
    Diplo.chronicle(`🎖️ ${c.rulerName} fez de ${People.full(x.p)} ${Patente.name(x.n, x.p.sex)} de ${CIV_DEFS[ci].short}.`);
    return x.p;
  },
  // janeiro: uma casa nobre casa um filho com o de uma casa de título mais alto
  wed(ci) {
    const single = p => p.alive && p.age >= 16 && p.age <= 32 && p.spouse === null && !p.kin && !p.capanga && !p.dating && !p.engaged && p.rank !== 'ruler';
    const kids = n => (n.children || []).map(id => G.people[id]).filter(q => q && single(q));
    const ns = this.of(ci).sort((a, b) => b.nt - a.nt);
    for (let i = ns.length - 1; i > 0; i--) {
      for (const a of kids(ns[i])) for (let j = 0; j < i; j++) {
        if (ns[j].nt <= ns[i].nt || ns[j].fam === ns[i].fam) continue;
        const b = kids(ns[j]).find(q => q.sex !== a.sex); if (!b) continue;
        People.marry(a, b);
        Diplo.chronicle(`💍 Casamento nobre em ${CIV_DEFS[ci].short}: ${People.full(a)}, da casa ${UI.esc(ns[i].surname || '')}, casou-se com ${People.full(b)}, filho${b.sex === 'f' ? 'a' : ''} de ${Patente.name(ns[j].nt, ns[j].sex)} ${ns[j].name}.`);
        return [a, b];
      }
    }
    return null;
  },
  // o título passa ao filho mais velho (adulto); sem ele, se perde
  died(p) {
    if (!p || !(p.nt >= 0)) return null;
    const ci = p.ntCiv, l = p.nt, h = (p.children || []).map(id => G.people[id]).filter(q => q && q.alive && q.age >= 16 && this.fit(q) && !(q.nt >= l && q.ntCiv === ci)).sort((a, b) => b.age - a.age)[0];
    this.strip(p);
    if (!h) return null;
    this.grant(h, ci, Math.max(l, this.title(h, ci)));
    return h;
  },
  // golpe do Duque (reinos da IA) e o complô do Duque no seu reino
  coupTick() {
    const S = this.S();
    for (const c of G.civs) {
      if (!c || c.dead || c.anarchy) continue;
      const dukes = this.of(c.id).filter(p => p.nt === 4 && p.age >= 20 && c.rulerId !== p.id);
      if (!dukes.length) continue;
      if (c.ruler === 'player') {
        for (const d of dukes) if ((Court.traits(d).amb || 0) >= NOB_AMB && (d.aff || 0) < 0 && Math.random() < NOB_COUP_CH) Reign.newPlot(d.id, 'coup', { ci: c.id });
        continue;
      }
      if ((c.happy || 50) >= 40 || (S.coup[c.id] !== undefined && G.day - S.coup[c.id] < NOB_COUP_GAP)) continue;
      const d = dukes.find(x => (Court.traits(x).amb || 0) >= NOB_AMB); if (!d || Math.random() >= NOB_COUP_CH) continue;
      this.coup(c, d);
    }
  },
  coup(c, d) {
    const S = this.S(), ci = c.id, king = c.rulerId !== null && c.rulerId !== undefined ? G.people[c.rulerId] : null, old = c.rulerName;
    S.coup[ci] = G.day;
    const ch = U.clamp(0.35 + (40 - (c.happy || 50)) / 100 - (c.garrison || 0) / 200, 0.1, 0.8);
    if (king && Math.random() < ch) {
      People.die(king, `deposto num golpe d${d.sex === 'f' ? 'a Duquesa' : 'o Duque'} ${d.name}`);
      for (const p of People.living()) if (p.rank === 'ruler' && p.civ === ci && p !== d) p.rank = 'knight';
      Succession.seat(c, d, 'ruler'); d.amb = Math.max(0, (d.amb || 50) - 30);
      if (typeof Heraldry !== 'undefined') Heraldry.apply();
      Diplo.chronicle(`🗡️ ${old} caiu num golpe: ${People.full(d)} tomou o trono de ${CIV_DEFS[ci].name}.`, true);
      UI.msg(`🗡️ Golpe em ${CIV_DEFS[ci].short}: ${People.full(d)} derrubou ${old} e foi coroad${d.sex === 'f' ? 'a' : 'o'}.`, 'gold', true);
      return true;
    }
    People.die(d, 'executado por traição');
    Diplo.chronicle(`⚖️ ${People.full(d)} tentou tomar o trono de ${CIV_DEFS[ci].name} e foi executad${d.sex === 'f' ? 'a' : 'o'}.`, true);
    return false;
  },
  // a casa real de cada reino é a família de quem reina (a sua, se for você): muda com a coroa (herança, golpe, trono
  // tomado, nova dinastia) — antes só a casa do primeiro rei ficava marcada
  royalHouses() {
    const roy = new Set();
    for (const c of G.civs) { if (!c || c.dead || c.anarchy) continue;
      const f = c.ruler === 'player' ? G.playerFam : (G.people[c.rulerId] || {}).fam; if (f !== undefined && f !== null) roy.add(f); }
    for (const f of Object.values(G.fams || {})) if (f) f.noble = roy.has(f.id);
  },
  monthTick() {
    this.seed(); this.royalHouses();
    const S = this.S(), cd = Calendar.of(G.day);
    if (cd.month === 0 && S.yr !== cd.year) { S.yr = cd.year; for (const c of G.civs) if (c && !c.dead) { this.promote(c.id); this.wed(c.id); } }
    this.coupTick();
  },
  // ---------------------------------------------------------------- você, rei: promover e rebaixar
  mineKing(ci) { const c = G.civs[ci]; return !!c && c.ruler === 'player'; },
  up(ci, id) {
    const p = G.people[id]; if (!this.mineKing(ci) || !this.fit(p)) return;
    const n = this.next(p, ci); if (n < 1) { UI.msg('Não há vaga para esse título no reino.', 'bad'); return; }
    this.grant(p, ci, n); People.addAff(p, 15); Court.traits(p); p.amb = Math.min(100, (p.amb || 50) + 5);
    UI.msg(`🎖️ ${People.full(p)} agora é ${Patente.name(n, p.sex)} de ${CIV_DEFS[ci].short} (+15 de amizade, mais ambição).`, 'gold');
    Diplo.chronicle(`🎖️ ${G.name} fez de ${People.full(p)} ${Patente.name(n, p.sex)} de ${CIV_DEFS[ci].short}.`);
  },
  down(ci, id) {
    const p = G.people[id]; if (!this.mineKing(ci) || !p || !(this.title(p, ci) >= 1)) return;
    const n = p.nt - 1; if (n < 1) this.strip(p); else this.grant(p, ci, n);
    People.addAff(p, -30); if (typeof Reign !== 'undefined' && Reign.rep) Reign.rep('nobreza', -3);
    UI.msg(`⬇️ ${People.full(p)} ${n < 1 ? 'perdeu o título' : `agora é ${Patente.name(n, p.sex)}`} (−30 de amizade; a nobreza não gostou).`, 'bad');
  },
  card(ci) {
    if (!this.mineKing(ci)) return '';
    this.seed();
    const esc = UI.esc.bind(UI), seen = new Set();
    const L = this.of(ci).concat(this.servants(ci)).filter(p => p && !seen.has(p.id) && seen.add(p.id))
      .map(p => ({ p, l: Patente.of(p, ci), t: this.title(p, ci), n: this.next(p, ci) })).sort((a, b) => b.l - a.l || b.t - a.t).slice(0, 14);
    // o título próprio (o que se promove e rebaixa) e, se for maior, a patente que vem do cargo ou do casamento
    const via = (p, l, t) => { if (l <= Math.max(0, t)) return '';
      const v = World.villages.find(v => v && !v.free && v.civ === ci && v.chief === p.id), s = typeof p.spouse === 'number' ? G.people[p.spouse] : null;
      const src = this.inCircle(p, ci) ? 'pelo conselho do rei' : v ? `por governar ${esc(v.name)}` : s && this.title(s, ci) === l ? `consorte de ${esc(s.name)}` : '';
      return ` · ${Patente.name(l, p.sex)} ${src}`; };
    const rows = L.map(({ p, l, t, n }) => `<div class="rn-row"><span><b>${esc(People.full(p))}</b><small>${t >= 1 ? Patente.name(t, p.sex) : l === 0 && t < 1 ? Patente.name(0, p.sex) : 'sem título próprio'}${via(p, l, t)} · amizade ${Math.round(p.aff || 0)}${(p.amb || 0) >= NOB_AMB ? ' · ambicios' + (p.sex === 'f' ? 'a' : 'o') : ''}</small></span>
      <span class="act-row"><button data-act="nobUp" data-c="${ci}" data-id="${p.id}" ${n > 0 ? '' : 'disabled'} title="${n > 0 ? 'Promover a ' + Patente.name(n, p.sex) : 'sem vaga'}">⬆️</button><button data-act="nobDown" data-c="${ci}" data-id="${p.id}" ${t >= 1 ? '' : 'disabled'} title="Rebaixar">⬇️</button></span></div>`).join('');
    return `<div class="card rn-nob"><div class="sec">🎖️ Nobreza do reino <span>Duques: ${this.count(ci, 4)}/${NOB_CAP[4]} · Marqueses ${this.count(ci, 3)}/${NOB_CAP[3]}</span></div>
      <p class="dt-desc">⬆️ ⬇️ mudam o título próprio de cada um. Promover agrada (+15) e aumenta a ambição; rebaixar ofende (−30). Um Duque ambicioso que não gosta de você arma um golpe.</p>${rows || '<p class="muted">Ninguém na corte ainda.</p>'}</div>`;
  },
};

{
  // a patente do povo e a sua contam os títulos (e o do cônjuge, como consorte)
  const of0 = Patente.of.bind(Patente);
  Patente.of = function (p, ci) {
    const l = of0(p, ci); if (!p || !p.alive || l >= 5) return l;
    const s = typeof p.spouse === 'number' ? G.people[p.spouse] : null;
    return Math.max(l, Nobles.title(p, ci), s ? Nobles.title(s, ci) : -1);
  };
  const mi0 = Patente.mine.bind(Patente);
  Patente.mine = function (ci) { const l = mi0(ci), sp = this.spouse(); return sp ? Math.max(l, Nobles.title(sp, ci)) : l; };
  const mn0 = Patente.myName.bind(Patente);
  Patente.myName = function (ci) {
    const r = mn0(ci), sp = this.spouse(), l = this.mine(ci);
    return sp && l < 5 && Nobles.title(sp, ci) === l && Court.levelIn(ci) < l ? r + ' consorte' : r;
  };
  // o trono vago: os Duques com título também entram na disputa
  const tc0 = Patente.throneCand.bind(Patente);
  Patente.throneCand = function (ci, old) {
    const x = tc0(ci, old); if (x && x.l > 4) return x;
    const d = Nobles.of(ci).filter(p => p.nt === 4 && p !== old && !G.civs.some(o => o.rulerId === p.id && o.ruler !== 'player')).sort((a, b) => Court.traits(b).comp - Court.traits(a).comp)[0];
    if (!x) return d ? { p: d, l: 4 } : null;
    return x;
  };
  // a herança do título
  const die0 = People.die.bind(People);
  People.die = function (p, ...a) { const had = p && p.alive && p.nt >= 0; const r = die0(p, ...a); if (had) { try { Nobles.died(p); } catch (e) { console.error(e); } } return r; };
  // a casa real acompanha a coroa
  const sync = () => { try { Nobles.royalHouses(); } catch (e) { console.error(e); } };
  const st0 = Succession.seat.bind(Succession);
  Succession.seat = function (...a) { const r = st0(...a); sync(); return r; };
  const br0 = Game.becomeRuler.bind(Game);
  Game.becomeRuler = function (...a) { const r = br0(...a); sync(); return r; };
  window.addEventListener('gameloaded', sync);
  // o mês e o quadro no Reinado
  Month.on('Nobles.monthTick', () => Nobles.monthTick());
  // (entra junto do quadro das vilas, antes de a aba ser arrumada em colunas)
  const kc0 = Gov.kingCard.bind(Gov);
  Gov.kingCard = function (ci, ...a) { return kc0(ci, ...a) + Nobles.card(ci); };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'nobUp') { Nobles.up(+d.c, +d.id); UI.refresh(); return; }
    if (a === 'nobDown') { Nobles.down(+d.c, +d.id); UI.refresh(); return; }
    return a0(a, d);
  };
}
