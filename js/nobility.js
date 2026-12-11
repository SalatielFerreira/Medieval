'use strict';
// Poder da nobreza e deixar o poder.
//  • Cada título vale mais dentro do reino que o concedeu (as vantagens se somam, do Cavaleiro ao Duque):
//      voz nas eleições das vilas do reino, a parte dos impostos do reino (patentes.js: de Barão para cima),
//      relação com a coroa que cresce sozinha, multas menores (o Duque não paga multa no reino) e, para o Duque,
//      o direito de erguer muralha e portão em qualquer vila do reino.
//  • Deixar o poder (Portfólio → Reinado): renunciar ao trono fica na aba Reino do reino, deixar o governo de uma vila
//    na página da vila (o morador mais respeitado assume até a próxima eleição) e renunciar a um título de nobreza
//    junto das vantagens dele, em Títulos e corte.
const NOBLE_POWERS = [
  // por título: [voz nas eleições, relação por mês, desconto nas multas, ergue muralha nas vilas do reino]
  { voice: 8,  fiefs: 0, rel: 0, fine: 0,    walls: false },
  { voice: 16, rel: 0, fine: 0,    walls: false },
  { voice: 24, rel: 1, fine: 0.25, walls: false },
  { voice: 32, rel: 1, fine: 0.5,  walls: false },
  { voice: 40, rel: 2, fine: 1,    walls: true },
];

const Nobility = {
  // nada no próprio reino (o rei não é nobre de si mesmo) nem num reino em guerra com você (suspenso até a paz)
  power(ci) { const l = Court.levelIn(ci); return l >= 0 && Court.titleLive(ci) ? NOBLE_POWERS[Math.min(l, NOBLE_POWERS.length - 1)] : null; },
  // o que o título dá, em palavras (para as janelas)
  lines(lvl) {
    const p = NOBLE_POWERS[lvl], t = NOBLE_TITLES[lvl], out = [];
    out.push(`🛒 ${Math.round((0.05 + lvl * 0.02) * 100)}% de desconto nas lojas do reino`);
    out.push(`🗳️ Voz nas eleições das vilas do reino (+${p.voice} de prestígio)`);
    if (t.caps) out.push(`⚔️ +${t.caps} capangas`);
    if (typeof PATENTES !== 'undefined' && PATENTES[lvl] && PATENTES[lvl].share) out.push(`💰 ${Math.round(PATENTES[lvl].share * 100)}% dos impostos que o reino cobra das vilas, todo mês`);
    if (typeof PT_GOV !== 'undefined' && lvl >= PT_GOV) out.push('🏘️ Pode governar vilas do reino');
    if (typeof PT_THRONE !== 'undefined' && lvl >= PT_THRONE) out.push('👑 Pode ser indicado ao trono se o rei morrer sem filhos');
    if (p.rel) out.push(`🤝 +${p.rel} de relação com a coroa por mês`);
    if (p.fine >= 1) out.push('⚖️ Foro de nobreza: não paga multa no reino'); else if (p.fine) out.push(`⚖️ Multas ${Math.round(p.fine * 100)}% menores no reino`);
    if (p.walls) out.push('🧱 Ergue muralha e portão em qualquer vila do reino');
    if (t.k === 'duke') out.push('⚔️ Pode reivindicar o trono');
    return out;
  },
  monthTick() {
    for (const ci of Court.titledCivs()) {
      const c = G.civs[ci], p = this.power(ci); if (!c || !p || c.ruler === 'player') continue;
      if (p.rel && !c.atWar) c.relation = Math.min(100, (c.relation || 0) + p.rel);
    }
  },
  // ---------------------------------------------------------------- deixar o poder
  leaveVillage(vi) {
    const v = World.villages[vi]; if (!v || v.lord !== 'player') return;
    const pool = Politics.pool(vi), p = pool.sort((a, b) => Politics.val(vi, b) - Politics.val(vi, a))[0];
    v.lord = undefined;
    if (p) { v.chief = p.id; v.elected = p.id; v.lordFam = p.fam; }
    const E = Society.E(vi); E.next = G.day + 1; E.me = false;
    Families.refresh();
    UI.banner(`🏘️ Você deixou ${v.name}`);
    UI.msg(`🏘️ Você deixou o governo de ${v.name}.${p ? ` ${People.full(p)}, o morador mais respeitado, governa até a eleição do mês que vem.` : ' O conselho da vila governa até a eleição do mês que vem.'}`, 'gold', true);
    Progress.diary(`🏘️ Deixou o governo de ${v.name}.`);
    Diplo.chronicle(`🏘️ ${G.name} ${G.surname || ''} deixou o governo de ${v.name}.`, true);
    if (p) Rumors.atV(vi, `${p.name} assumiu o governo de ${v.name} depois que ${G.name} deixou o cargo.`);
    UI.refresh();
  },
  askVillage(vi) {
    const v = World.villages[vi]; if (!v || v.lord !== 'player') return;
    Dialog.confirm({ icon: '🏘️', title: `Deixar o governo de ${v.name}`, danger: true, ok: 'Deixar o cargo',
      text: `Você deixa de ser governador de ${v.name}: não administra mais o caixa da vila (nem recebe o salário) nem pode mexer nas obras e muralhas dela. O morador mais respeitado assume até a eleição do mês que vem (você pode se candidatar de novo).` }, () => this.leaveVillage(vi));
  },
  askTitle(ci) {
    const l = Court.levelIn(ci); if (l < 0) return;
    Dialog.confirm({ icon: NOBLE_TITLES[l].icon, title: `Renunciar ao título de ${Court.titleName(l, ci)}`, danger: true, ok: 'Renunciar',
      text: `Você devolve o título a ${G.civs[ci].ruler === 'player' ? 'você mesmo' : G.civs[ci].rulerName} e perde todos os poderes dele em ${CIV_DEFS[ci].name} (a parte dos impostos, voz e desconto). Para tê-lo de novo, será preciso pedir outra vez, do começo.` },
      () => { Court.loseTitle('você renunciou', ci); Game.addRelation(ci, -3); UI.refresh(); });
  },
};

{
  // voz nas eleições: o título no reino da vila soma prestígio
  const sc0 = Politics.score.bind(Politics);
  Politics.score = function (vi, who) {
    const r = sc0(vi, who), v = World.villages[vi];
    if (who === 'player' && v && !v.free) { const p = Nobility.power(v.civ); if (p) r.f += p.voice; }
    return r;
  };
  // multas menores (e nenhuma para o Duque) no reino do título
  const cm0 = Crime.commit.bind(Crime);
  Crime.commit = function (ci, what, fine, ...rest) {
    const p = ci !== undefined && ci >= 0 ? Nobility.power(ci) : null;
    if (p && p.fine >= 1) { Game.note(`⚖️ Foro de nobreza: como ${Court.titleName(Court.levelIn(ci), ci)}, ninguém em ${CIV_DEFS[ci].short} ousa cobrar multa de você.`); return false; }
    return cm0(ci, what, p && p.fine ? Math.round(fine * (1 - p.fine)) : fine, ...rest);
  };
  // o Duque ergue muralha e portão em qualquer vila do reino
  const wa0 = Gate.wallAuthErr.bind(Gate);
  Gate.wallAuthErr = function (tx, ty, what) {
    const e = wa0(tx, ty, what); if (!e) return e;
    const v = World.villages[Urban.villageNear(tx, ty, GATE_REACH)];
    const p = v && !v.free ? Nobility.power(v.civ) : null;
    return p && p.walls ? null : e;
  };
  const mt0 = Lifesim.monthTick.bind(Lifesim);
  Lifesim.monthTick = function () { mt0(); Nobility.monthTick(); };
  // o cartão do título no castelo mostra o que o próximo título dá
  const tc0 = UI.titleCard.bind(UI);
  UI.titleCard = function (ci) {
    const h = tc0(ci), r = Court.nextReq(ci); if (!r) return h;
    return h.replace(`<p class="dt-desc">Vantagens: ${r.t.perks}.</p>`, `<p class="dt-desc">Poderes no reino como ${P.sex === 'f' ? r.t.f : r.t.m}:</p><ul class="nb-ul">${Nobility.lines(r.lvl).map(x => `<li>${x}</li>`).join('')}</ul>`);
  };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'nbLeaveV') { Nobility.askVillage(+d.v); return; }
    if (a === 'nbLeaveT') { Nobility.askTitle(+d.c); return; }
    return a0(a, d);
  };
}
// os textos dos títulos acompanham os poderes novos
NOBLE_TITLES.forEach((t, l) => { t.perks = Nobility.lines(l).join(' · '); });
