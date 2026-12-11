'use strict';
// Patentes da realeza: uma escada só, a mesma para você e para o povo de cada reino.
//   0 Cavaleiro · 1 Barão · 2 Conde · 3 Marquês · 4 Duque · 5 Príncipe · 6 Rei
//  • Você: os títulos de Cavaleiro a Duque o rei concede (Títulos e corte); casar com a princesa (ou o príncipe) herdeira
//    faz de você Príncipe(sa) do reino dela, e casar com a rainha (ou o rei) que reina faz de você Rei (Rainha) consorte;
//    ser o soberano do reino é Rei.
//  • O povo: o soberano é Rei, o cônjuge e os herdeiros que moram no castelo são Príncipes, o círculo do rei (os 4 cargos)
//    são Duques, o governador de uma vila é Marquês (o cargo vem com o título) e o cavaleiro é Cavaleiro — e os títulos
//    que o rei concede (nobreza.js). O cônjuge de um nobre leva a patente dele (consorte), também você.
//  • A parte dos impostos: todo mês, de Barão para cima, você recebe no bolso uma parte do imposto que o reino cobra
//    das vilas dele (Barão 2%, Conde 3%, Marquês 4%, Duque 6%, Príncipe 8%, Rei 12%). Sai do tesouro do reino (no seu
//    próprio reino também: é a sua parte de Rei). Num reino em guerra com você, nada. (Antes eram a renda diária do título
//    e os feudos: viraram esta parte.)
//  • Governar uma vila de um reino exige ser no mínimo Marquês daquele reino: para pedir o governo ao rei, para se
//    candidatar na eleição e para jurar a vila a outro reino. Tomada pela força sem a patente, a vila rompe com o reino e
//    fica livre sob o seu governo. Vilas livres não têm rei: não pedem patente.
//  • O trono sem filhos: quando o rei morre sem filho que herde (ou cai pelas mãos de uma sociedade secreta), a coroa vai
//    para quem tem a patente mais alta do reino, no mínimo Duque — o cônjuge (Príncipe), depois os Duques do círculo do
//    rei. Você entra na disputa sendo Duque ou mais do reino com relação 60+ (no empate, a nobreza indica você). Sem
//    nenhum Duque, um nobre de uma casa distante assume. O candidato de uma sociedade secreta ao trono também precisa ser
//    Duque ou mais.
const PATENTES = [
  { m: 'Cavaleiro', f: 'Dama',       icon: '🛡️', share: 0 },
  { m: 'Barão',     f: 'Baronesa',   icon: '🏰', share: 0.02 },
  { m: 'Conde',     f: 'Condessa',   icon: '⚜️', share: 0.03 },
  { m: 'Marquês',   f: 'Marquesa',   icon: '🎖️', share: 0.04 },
  { m: 'Duque',     f: 'Duquesa',    icon: '👑', share: 0.06 },
  { m: 'Príncipe',  f: 'Princesa',   icon: '🤴', share: 0.08 },
  { m: 'Rei',       f: 'Rainha',     icon: '👑', share: 0.12 },
];
const PT_GOV = 3, PT_THRONE = 4; // Marquês para governar, Duque para o trono

const Patente = {
  name(l, sex) { const t = PATENTES[l]; return t ? (sex === 'f' ? t.f : t.m) : ''; },
  // o cônjuge do herói (vivo)
  spouse() { const s = typeof Society !== 'undefined' ? Society.spouse() : null; return s && s.alive && s.spouse === 'player' ? s : null; },
  // a sua patente no reino ci (−1: nenhuma)
  mine(ci) {
    const c = G.civs[ci]; if (!c || c.dead) return -1;
    if (c.ruler === 'player') return 6;
    const sp = this.spouse();
    if (sp && c.rulerId === sp.id) return 6;
    if (sp && sp.rank === 'heir' && sp.home && sp.home.type === 'castle' && sp.home.civ === ci) return 5;
    return Court.levelIn(ci);
  },
  myName(ci) { const l = this.mine(ci); if (l < 0) return ''; const c = G.civs[ci], sp = this.spouse(); return this.name(l, P.sex) + (l === 6 && c.ruler !== 'player' && sp && c.rulerId === sp.id ? ' consorte' : ''); },
  label(ci) { return `${this.myName(ci)} de ${CIV_DEFS[ci].short}`; },
  // as suas patentes, da mais alta para a mais baixa: [{ ci, l }]
  held() { return G.civs.filter(c => c && !c.dead && this.mine(c.id) >= 0).map(c => ({ ci: c.id, l: this.mine(c.id) })).sort((a, b) => b.l - a.l || a.ci - b.ci); },
  // a patente de alguém do povo no reino ci
  of(p, ci) {
    if (!p || !p.alive) return -1;
    const c = G.civs[ci]; if (!c) return -1;
    if (c.rulerId === p.id && c.ruler !== 'player') return 6;
    if ((p.rank === 'consort' || p.rank === 'heir') && p.home && p.home.type === 'castle' && p.home.civ === ci) return 5;
    const cc = typeof Politics !== 'undefined' ? Politics.S().circle[ci] : null;
    if (cc && Object.values(cc).includes(p.id)) return 4;
    if (World.villages.some(v => v && !v.free && v.civ === ci && v.chief === p.id && v.lord !== 'player')) return 3;
    if (p.rank === 'knight' && p.civ === ci) return 0;
    return -1;
  },
  // o imposto que o reino cobra das vilas no mês, e a sua parte
  base(ci) { const c = G.civs[ci]; return c ? Math.max(0, Game.civForecast(c).income) : 0; },
  share(ci) {
    const l = this.mine(ci); if (l < 1) return 0;
    const c = G.civs[ci]; if (!c || c.anarchy || (c.ruler !== 'player' && Court.atOdds(ci))) return 0;
    return Math.round(this.base(ci) * PATENTES[l].share);
  },
  realms() { return G.civs.filter(c => c && !c.dead && this.mine(c.id) >= 1).map(c => c.id); },
  monthTick() {
    const out = [];
    for (const ci of this.realms()) {
      const c = G.civs[ci], due = this.share(ci), g = Math.min(due, Math.max(0, Math.floor(c.treasury - (c.ruler === 'player' ? 0 : 50))));
      if (g <= 0) continue;
      c.treasury -= g; P.gold += g; out.push(`${this.myName(ci)} de ${CIV_DEFS[ci].short} +${g}`);
    }
    if (out.length) Game.note(`👑 A sua parte dos impostos: ${out.join(' · ')} 🪙.`);
  },
  // pode governar uma vila deste reino?
  govErr(vi) {
    const v = World.villages[vi]; if (!v || v.free) return null;
    const c = G.civs[v.civ]; if (!c || c.dead || c.ruler === 'player') return null;
    if (this.mine(v.civ) >= PT_GOV) return null;
    return `Para governar uma vila de ${CIV_DEFS[v.civ].short} você precisa ser no mínimo ${this.name(PT_GOV, P.sex)} de ${CIV_DEFS[v.civ].short}${this.mine(v.civ) >= 0 ? ` (hoje: ${this.myName(v.civ)})` : ''}.`;
  },
  // quem a nobreza indica ao trono vago (sem filho que herde): a patente mais alta, no mínimo Duque
  throneCand(ci, old) {
    const c = G.civs[ci], L = [];
    if (old && typeof old.spouse === 'number') { const s = G.people[old.spouse]; if (s && s.alive) L.push({ p: s, l: Math.max(5, this.of(s, ci)) }); }
    const cc = typeof Politics !== 'undefined' ? Politics.S().circle[ci] : null;
    if (cc) for (const id of Object.values(cc)) { const p = G.people[id]; if (p && p.alive && p !== old && !L.some(x => x.p === p) && !G.civs.some(o => o.rulerId === p.id && o.ruler !== 'player')) L.push({ p, l: 4 }); }
    const me = this.mine(ci);
    if (me >= PT_THRONE && (c.relation || 0) >= 60 && !Court.atOdds(ci)) L.push({ p: 'player', l: me });
    // a rainha (ou o rei) casada com você morreu sem filhos: o Rei (Rainha) consorte herda
    if (old && old.spouse === 'player') { const i = L.findIndex(x => x.p === 'player'); if (i >= 0) L.splice(i, 1); L.push({ p: 'player', l: 6 }); }
    L.sort((a, b) => b.l - a.l || (b.p === 'player') - (a.p === 'player'));
    return L.find(x => x.l >= PT_THRONE) || null;
  },
};

{
  // o título no HUD: Príncipe(sa) ou Rei (Rainha) consorte aparecem acima dos títulos pedidos
  const pt0 = Game.playerTitle.bind(Game);
  Game.playerTitle = function () { const r = pt0(); if (r && r.king) return r; const h = Patente.held()[0]; return h && h.l >= 5 ? { king: false, text: `${PATENTES[h.l].icon} ${Patente.label(h.ci)}` } : r; };
  // o mês: a sua parte dos impostos
  Month.on('Patente.monthTick', () => Patente.monthTick());
  // os textos dos títulos (Cavaleiro a Duque) com a parte dos impostos e o que a patente permite
  NOBLE_TITLES.forEach((t, l) => { t.perks = Nobility.lines(l).join(' · '); });
  // a previsão do tesouro do seu reino mostra a sua parte de Rei
  const tm0 = Treasury.month.bind(Treasury);
  Treasury.month = function (c) {
    const r = tm0(c);
    if (c && c.ruler === 'player' && r && Array.isArray(r.exp)) { const g = Patente.share(c.id); if (g > 0) { r.exp.push(['👑 A sua parte dos impostos (Rei)', g, true]); r.tout += g; r.net -= g; } }
    return r;
  };
  // governar exige Marquês: pedir ao rei, candidatar-se, jurar a outro reino; tomada à força, a vila rompe com o reino
  const ask0 = Chiefdom.ask.bind(Chiefdom);
  Chiefdom.ask = function (vi) { const e = Patente.govErr(vi); if (e) { UI.msg(e, 'bad'); return; } return ask0(vi); };
  const win0 = Chiefdom.win.bind(Chiefdom);
  Chiefdom.win = function (vi) {
    const v = World.villages[vi];
    if (v && Patente.govErr(vi)) { const k = CIV_DEFS[v.civ].short; Gov.makeFree(vi, `rompeu com ${k}: tomada pela força por quem não é ${Patente.name(PT_GOV, P.sex)} do reino, ficou livre`); UI.msg(`🏳️ Sem a patente de ${Patente.name(PT_GOV, P.sex)} de ${k}, a coroa não reconhece o seu governo: ${v.name} rompe com o reino e fica livre sob você.`, 'gold', true); }
    return win0(vi);
  };
  const run0 = Society.run.bind(Society);
  Society.run = function (vi) { const v = World.villages[vi], e = v && v.lord !== 'player' ? Patente.govErr(vi) : null; if (e) { UI.msg(`🗳️ ${e}`, 'bad'); return; } return run0(vi); };
  const sw0 = Gov.swearErr.bind(Gov);
  Gov.swearErr = function (vi, ci) {
    const e = sw0(vi, ci); if (e) return e;
    const c = G.civs[ci]; if (c && c.ruler !== 'player' && Patente.mine(ci) < PT_GOV) return `Para continuar governando a vila em ${CIV_DEFS[ci].short} você precisa ser no mínimo ${Patente.name(PT_GOV, P.sex)} de lá.`;
    return null;
  };
  // Príncipe e Rei consorte têm no mínimo os poderes do Duque (voz, foro, muralha e desconto) no reino
  const royal = ci => { const c = G.civs[ci]; return !!c && c.ruler !== 'player' && Patente.mine(ci) >= 5 && !Court.atOdds(ci); };
  const pw0 = Nobility.power.bind(Nobility);
  Nobility.power = function (ci) { return royal(ci) ? NOBLE_POWERS[NOBLE_POWERS.length - 1] : pw0(ci); };
  const dc0 = Court.discount.bind(Court);
  Court.discount = function (ci) { return Math.max(dc0(ci), royal(ci) ? 0.05 + 4 * 0.02 : 0); };
  // o cartão "Governo das vilas" do reino: a patente entra nas exigências
  const cc0 = UI.chiefCard.bind(UI);
  UI.chiefCard = function (ci) {
    const h = cc0(ci); if (!h || !Patente.govErr(World.villages.findIndex(v => v && !v.free && v.civ === ci))) return h;
    const nm = Patente.name(PT_GOV, P.sex);
    return h.replace(/exige relação/g, `exige ${nm} e relação`).replace(/data-act="vask" data-v="(\d+)"(?! disabled)/g, 'data-act="vask" data-v="$1" disabled')
      .replace('ou pela força:', `ou pela força (sem ser ${nm} do reino, a vila tomada rompe com o reino e fica livre sob você):`);
  };
  // o trono vago sem filho que herde: a nobreza indica a patente mais alta (Duque ou mais)
  const su0 = People.succeed.bind(People);
  People.succeed = function (ci, heir, old) {
    const c = G.civs[ci]; if (!c || c.ruler === 'player' || heir) return su0(ci, heir, old);
    const x = Patente.throneCand(ci, old);
    if (x && x.p === 'player') {
      Game.becomeRuler(ci, `Sem filhos que herdassem, a nobreza de ${CIV_DEFS[ci].name} indicou ${P.sex === 'f' ? 'a' : 'o'} ${Patente.name(x.l, P.sex)} ${G.name} ao trono.`);
      Diplo.chronicle(`👑 Sem herdeiros, a coroa de ${CIV_DEFS[ci].name} passou a ${G.name} ${G.surname || ''}.`, true);
      Progress.diary(`👑 Indicad${P.sex === 'f' ? 'a' : 'o'} ao trono de ${CIV_DEFS[ci].name}.`);
      return;
    }
    if (x) return su0(ci, x.p, old);
    // nenhum Duque no reino: um nobre de uma casa distante
    const p = People.create({ rank: 'ruler', civ: ci, home: { type: 'castle', civ: ci }, age: U.rint(30, 50) });
    return su0(ci, p, old);
  };
  // casar com a realeza: Príncipe(sa) ou Rei (Rainha) consorte
  const pr0 = People.propose.bind(People);
  People.propose = function (p) {
    const r = pr0(p);
    if (p && p.spouse === 'player' && r) {
      const ci = G.civs.findIndex(c => c && c.rulerId === p.id && c.ruler !== 'player'), hc = p.rank === 'heir' && p.home && p.home.type === 'castle' ? p.home.civ : -1;
      const k = ci >= 0 ? ci : hc;
      if (k >= 0) {
        const l = Patente.mine(k), nm = Patente.myName(k);
        r.note += ` 👑 Você entra para a realeza: ${nm} de ${CIV_DEFS[k].short} (${Math.round(PATENTES[l].share * 100)}% dos impostos do reino todo mês, governa vilas do reino e é ${l === 6 ? 'quem herda a coroa se não houver filhos' : 'candidat' + (P.sex === 'f' ? 'a' : 'o') + ' ao trono'}).`;
        UI.banner(`${PATENTES[l].icon} ${nm} de ${CIV_DEFS[k].short}`);
        Progress.diary(`${PATENTES[l].icon} Pelo casamento, virou ${nm} de ${CIV_DEFS[k].name}.`);
      }
    }
    return r;
  };
}
