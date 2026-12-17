'use strict';
// Governo das vilas: o governador cuida do micro da vila (o caixa, as obras, a defesa e a relação com o reino) e o rei,
// do macro (o imposto, o repasse às vilas, a verba e os soldados que manda, as leis e as guerras). Um sistema só para
// todas as vilas do mapa — no lugar dos antigos feudos e barões (o rei agora nomeia o governador de uma vila).
//  • 🤝 Lealdade (0–100) de cada vila de um reino ao reino dela. Sobe com o povo do reino feliz, imposto baixo, repasse
//    e verba do rei, soldados do rei na vila e um governador amigo do rei; cai com imposto alto, saque, guerra e reino
//    sem rei. Abaixo de 20 por 3 meses a vila se separa (a vila do castelo, nunca): jura lealdade ao reino vizinho mais atraente ou vira livre
//    (vale para os reinos da IA também; o seu reino pode ganhar vilas assim). Onde você é o governador, quem decide é
//    você (Militar: declarar a vila livre ou jurar lealdade a outro reino).
//  • 🏦 Dinheiro: os moradores pagam o imposto ao reino; o rei devolve uma parte (o repasse) ao caixa das vilas. O caixa
//    da vila que você governa também recebe a renda da vila, os aluguéis das obras e o pedágio dos portões, e paga as
//    obras que você ergue nela (o que o caixa não cobre sai dos seus materiais), a defesa e o seu salário de governador.
//    Acabou o imposto que ia direto para o bolso do governador.
//  • Governador: Reinado → a vila → 🏗️ Infraestrutura (caixa, salário, crescimento, lojas, eleição, obras) e ⚔️ Militar
//    (o reino, a lealdade, mudar de lado, a defesa e os guardas).
//  • Rei: Reinado → 🏘️ Vilas e audiências → Vilas do reino: o repasse e, vila a vila, a lealdade, o caixa e o governador,
//    com verba, honrarias, soldados, nomear governador e negociar ou esmagar a revolta.
const GOV_SAL = [['🚫', 'Sem salário', 'o povo gosta: + feitos pela vila'], ['🪙', 'Normal', ''], ['💰', 'Dobrado', 'o povo não gosta: − feitos pela vila']];
const GOV_TROOPS = 4;    // soldados que o rei destaca para uma vila
const GOV_UNREST = 3;    // meses de lealdade abaixo de 20 até a vila se separar
const GOV_SHARE = 0.15;  // repasse padrão: parte dos impostos do reino que volta ao caixa das vilas

const Gov = {
  S() { const u = G.urban || (G.urban = {}); const s = u.gov || (u.gov = { v: {}, share: {}, sal: {}, moved: -99 }); return s; },
  rec(vi) { const S = this.S(); return S.v[vi] || (S.v[vi] = { loyal: null, unrest: 0, aid: 0, troops: 0 }); },
  // vila de um reino (não livre, não arruinada de vez)
  realmVillage(v) { return !!v && !v.removed && !v.free && !!G.civs[v.civ] && !G.civs[v.civ].dead; },
  mineKing(v) { return this.realmVillage(v) && G.civs[v.civ].ruler === 'player'; },
  share(ci) { const s = this.S().share[ci]; return s === undefined ? GOV_SHARE : s; },
  sal(vi) { const s = this.S().sal[vi]; return s === undefined ? 1 : s; },
  // o salário do governador: por morador, pela patente no reino da vila (Duque ou mais: 4 🪙; Marquês e vila livre: 3 🪙)
  rate(vi) { const v = World.villages[vi]; return v && !v.free && typeof Patente !== 'undefined' && Patente.mine(v.civ) >= 4 ? 4 : 3; },
  salary(vi, lvl) { return People.residents(vi).length * this.rate(vi) * (lvl === undefined ? this.sal(vi) : lvl); },
  gov(vi) { const v = World.villages[vi]; if (!v) return null; if (v.lord === 'player') return 'player'; const p = v.chief !== undefined && v.chief !== 'player' ? G.people[v.chief] : null; return p && p.alive ? p : null; },
  // o que pesa na lealdade, linha por linha (base 50)
  target(vi) {
    const v = World.villages[vi], c = G.civs[v.civ], ci = v.civ, rec = this.rec(vi), L = [];
    const add = (l, n) => { n = Math.round(n); if (n) L.push([l, n]); };
    add('😊 Humor do povo do reino', (c.happy - 50) * 0.5);
    add(`👪 Imposto do rei (${Math.round((c.tax || 0) * 100)}%)`, -((c.tax || 0) - 0.1) * 120);
    if (c.ruler === 'player') add(`🏦 Repasse às vilas (${Math.round(this.share(ci) * 100)}%)`, (this.share(ci) - GOV_SHARE) * 100);
    else if (typeof NpcWorks !== 'undefined' && NpcWorks.grant(v, NpcWorks.realm(v)) > 0) add('🏦 Verba do rei', 5);
    add('💰 Ajuda do rei', rec.aid || 0);
    if (rec.troops) add('🛡️ Soldados do rei na vila', 8);
    const g = this.gov(vi);
    if (g === 'player' && c.ruler === 'player') add('👑 Você é rei e governador', 25);
    else if (g && g !== 'player' && c.ruler === 'player') add(`🏛️ Governador ${g.name} (amizade ${Math.round(g.aff || 0)})`, U.clamp(((g.aff || 0) - 10) / 3, -15, 15));
    if (v.raid && v.raid.until >= G.day - 1) add('🔥 Saqueada sem proteção', -15);
    if (Diplo.warsOf(ci).length) add('⚔️ O reino está em guerra', -6);
    if (c.anarchy) add('🏴 O reino está sem rei', -25);
    if (v.ruin) add('🏚️ A vila está em ruínas', -10);
    const t = U.clamp(50 + L.reduce((a, x) => a + x[1], 0), 0, 100);
    return { t, L };
  },
  loyal(vi) { const r = this.rec(vi); if (r.loyal === null || r.loyal === undefined) r.loyal = U.clamp(this.target(vi).t + 15, 35, 90); return r.loyal; },
  // muda a lealdade de todas as vilas dos seus reinos (bailes, golpes, impostos sobre a nobreza...)
  shake(n) { World.villages.forEach((v, vi) => { if (this.mineKing(v) && v.lord !== 'player') { const r = this.rec(vi); r.loyal = U.clamp(this.loyal(vi) + n, 0, 100); } }); },
  // soldados que as vilas leais mandam para as suas guerras (o governador nomeado manda mais)
  levy() {
    let n = 0;
    World.villages.forEach((v, vi) => { if (!this.mineKing(v) || v.lord === 'player') return; const r = this.rec(vi); if (this.loyal(vi) >= 50) n += 1 + (r.appt !== undefined && v.chief === r.appt ? 1 : 0); });
    return Math.min(15, n);
  },
  villagesOf(ci) { return World.villages.map((v, vi) => ({ v, vi })).filter(x => this.realmVillage(x.v) && x.v.civ === ci && !(x.v.ruin >= 3)); },
  // o repasse do mês: a parte dos impostos do reino que volta ao caixa das vilas
  shareCost(ci) { const c = G.civs[ci]; if (!c || c.ruler !== 'player' || c.anarchy || !this.villagesOf(ci).length) return 0; return Math.round(Game.civForecast(c).income * this.share(ci)); },
  // o caixa da vila que você governa (sem você ser o rei dela): o dinheiro do governador vai para lá
  govFund(vi) { const v = World.villages[vi]; return !!v && v.lord === 'player' && !this.mineKing(v); },
  toFund(vi, n, key) { if (vi === undefined || vi < 0 || !this.govFund(vi) || !(n > 0)) return false; NpcWorks.addFund(vi, n); const r = this.rec(vi), k = key || 'toll'; r.mIn = r.mIn || {}; r.mIn[k] = (r.mIn[k] || 0) + Math.round(n); return true; },
  price(type) { const d = CIVIC[type]; return d ? Math.max(1, Math.round(Order.costValue(d.cost))) : 0; },
  hereVi() { const vi = Money.villageHere(); return vi >= 0 && this.govFund(vi) ? vi : -1; },

  // ------------------------------------------------------------ o mês
  monthTick() {
    this.migrate();
    const S = this.S();
    World.villages.forEach((v, vi) => {
      if (!v || v.removed) return;
      if (!this.realmVillage(v) || v.ruin >= 3) { const r = S.v[vi]; if (r) { r.unrest = 0; if (r.troops) this.recall(vi, true); } if (v.free) this.freeTick(v, vi); return; }
      const r = this.rec(vi), t = this.target(vi).t;
      r.loyal = U.clamp(this.loyal(vi) + (t - this.loyal(vi)) * 0.25 + U.rnd(-2, 2), 0, 100);
      r.aid = Math.round((r.aid || 0) * 0.75 * 10) / 10; if (r.aid < 0.5) r.aid = 0;
      if (r.troops && (!G.civs[v.civ] || G.civs[v.civ].ruler !== 'player')) this.recall(vi, true);
      const cap = typeof Capital !== 'undefined' && Capital.isCap && Capital.isCap(vi); // a vila do castelo fica com a coroa
      r.unrest = r.loyal < 20 && !cap ? (r.unrest || 0) + 1 : Math.max(0, (r.unrest || 0) - 1);
      if (!r.unrest) return;
      const c = G.civs[v.civ], mine = c.ruler === 'player';
      if (v.lord === 'player') { // onde você governa, quem decide é você: o povo cobra
        Politics.addDeed(vi, 'player', -4);
        if (r.unrest === 1) UI.msg(`🏴 O povo de ${v.name} quer deixar ${CIV_DEFS[v.civ].short} (lealdade ${Math.round(r.loyal)}): decida na aba Militar da vila.`, 'bad', true);
        return;
      }
      // o governador insatisfeito com você arma a vila contra a coroa (um complô do Conselho)
      const g = this.gov(vi); if (mine && g && g !== 'player' && (g.aff || 0) < 0 && typeof Reign !== 'undefined' && Math.random() < 0.3) Reign.newPlot(g.id, 'baron', { ci: v.civ });
      if (r.unrest < GOV_UNREST) { if (mine) UI.msg(`🏴 ${v.name} ameaça deixar o reino (lealdade ${Math.round(r.loyal)}, ${r.unrest}/${GOV_UNREST} meses): Reinado → Vilas e audiências.`, 'bad', true); return; }
      // reinos da IA: no máximo uma vila muda de lado a cada 3 meses, e nunca no primeiro ano
      if (!mine && (G.day < 12 || G.day - (S.moved || -99) < 3)) return;
      this.secede(vi);
    });
    this.money();
  },
  // vila livre da IA: um reino vizinho bem governado pode atraí-la
  freeTick(v, vi) {
    const S = this.S();
    if (v.lord === 'player' || v.ruin || G.day < 12 || G.day - (S.moved || -99) < 3 || Math.random() > 0.03) return;
    const b = this.bestRealm(vi); if (b.ci < 0 || b.score < 35) return;
    this.join(vi, b.ci, 'pediu para entrar');
  },
  // o reino que mais atrai a vila (perto, povo feliz, imposto baixo, repasse)
  appeal(ci) { const c = G.civs[ci]; return c.happy * 0.6 - (c.tax || 0) * 100 + (c.ruler === 'player' ? this.share(ci) * 40 : 5); },
  bestRealm(vi, skip) {
    const v = World.villages[vi]; let ci = -1, score = -1e9;
    for (const c of G.civs) {
      if (!c || c.dead || c.anarchy || c.id === skip || !World.capitals[c.id]) continue;
      const d = U.dist(World.capitals[c.id].x, World.capitals[c.id].y, v.x, v.y); if (d > 120 || !World.sameIsle(v.x, v.y, World.capitals[c.id].x, World.capitals[c.id].y)) continue;
      const s = this.appeal(c.id) - d * 0.15; if (s > score) { score = s; ci = c.id; }
    }
    return { ci, score };
  },
  secede(vi) {
    const v = World.villages[vi], old = v.civ, b = this.bestRealm(vi, old);
    if (b.ci >= 0 && b.score > 20) this.join(vi, b.ci, 'se separou de ' + CIV_DEFS[old].short + ' e jurou lealdade a');
    else this.makeFree(vi, 'se separou de ' + CIV_DEFS[old].short + ' e virou vila livre');
  },
  // a vila passa para outro reino (pela lealdade, não pela guerra)
  join(vi, ci, how) {
    const v = World.villages[vi], old = v.civ, wasFree = !!v.free, r = this.rec(vi);
    if (r.troops) this.recall(vi, true);
    v.free = false;
    const spec = (G.founded || []).find(x => x.x === v.x && x.y === v.y); if (spec) { spec.free = false; spec.civ = ci; }
    if (old !== ci) Diplo.captureVillage(v, ci, true);
    for (const p of People.residents(vi)) p.civ = ci;
    if (typeof Towns !== 'undefined' && Towns.syncOwners) Towns.syncOwners();
    World.chunks = new Map(); if (World.mini) World.buildMinimap();
    r.loyal = 65; r.unrest = 0; r.aid = 0; r.moved = G.day; this.S().moved = G.day;
    if (!wasFree && G.civs[old] && old !== ci) Diplo.addRel(old, ci, -10);
    const txt = `${v.name} ${how} ${CIV_DEFS[ci].short}.`;
    Diplo.chronicle(`🏳️ ${txt}`, G.civs[ci].ruler === 'player' || (G.civs[old] && G.civs[old].ruler === 'player') || v.lord === 'player');
    if (G.civs[ci].ruler === 'player' && v.lord !== 'player') { UI.banner(`🏘️ ${v.name} entrou no seu reino!`); UI.msg(`🏘️ ${txt} A vila confia mais na sua coroa do que no rei de antes.`, 'gold', true); if (typeof Reign !== 'undefined') Reign.chron(`🏘️ ${v.name} entrou no reino por vontade própria.`); }
    else if (!wasFree && G.civs[old] && G.civs[old].ruler === 'player') { UI.banner(`🏴 ${v.name} deixou o seu reino`); UI.msg(`🏴 ${txt} O povo perdeu a confiança na coroa (Reinado → Vilas e audiências).`, 'bad', true); if (typeof Reign !== 'undefined') Reign.chron(`🏴 ${v.name} deixou o reino.`); }
  },
  makeFree(vi, how) {
    const v = World.villages[vi], old = v.civ, r = this.rec(vi);
    if (r.troops) this.recall(vi, true);
    v.free = true; delete v.anarch;
    const spec = (G.founded || []).find(x => x.x === v.x && x.y === v.y); if (spec) spec.free = true;
    r.unrest = 0; r.aid = 0; r.moved = G.day; this.S().moved = G.day;
    World.chunks = new Map(); if (World.mini) World.buildMinimap();
    Diplo.chronicle(`🏳️ ${v.name} ${how}.`, (G.civs[old] && G.civs[old].ruler === 'player') || v.lord === 'player');
    if (G.civs[old] && G.civs[old].ruler === 'player') { UI.banner(`🏴 ${v.name} deixou o seu reino`); UI.msg(`🏴 ${v.name} ${how}: o povo perdeu a confiança na coroa.`, 'bad', true); if (typeof Reign !== 'undefined') Reign.chron(`🏴 ${v.name} virou vila livre.`); }
  },
  // o dinheiro do mês: o repasse dos seus reinos, o caixa da vila que você governa e o seu salário
  money() {
    const S = this.S();
    for (const c of G.civs) {
      if (!c || c.dead || c.ruler !== 'player' || c.anarchy) continue;
      const vs = this.villagesOf(c.id); if (!vs.length) continue;
      const due = this.shareCost(c.id), pay = Math.min(due, Math.max(0, Math.floor(c.treasury)));
      if (pay <= 0) continue;
      const w = vs.map(x => Math.max(1, People.residents(x.vi).length)), tot = w.reduce((a, b) => a + b, 0);
      c.treasury -= pay;
      vs.forEach((x, k) => { const n = Math.round(pay * w[k] / tot); NpcWorks.addFund(x.vi, n); const r = this.rec(x.vi); r.got = n; });
      if (pay < due) Game.note(`🏦 O tesouro de ${CIV_DEFS[c.id].short} só cobriu ${pay} de ${due} 🪙 do repasse às vilas.`);
    }
    World.villages.forEach((v, vi) => {
      if (!this.govFund(vi)) return;
      const r = this.rec(vi), st = NpcWorks.state(vi), inc = [], exp = [];
      const room = Math.max(0, NpcWorks.fundMax(v) - st.fund), own = Math.round(Math.min(room, NpcWorks.income(v, vi)));
      if (own) { st.fund += own; inc.push(['🏘️ Renda da vila', own]); }
      if (r.mIn && r.mIn.rent) inc.push(['🏛️ Aluguéis das obras', r.mIn.rent]);
      if (r.mIn && r.mIn.toll) inc.push(['🚪 Pedágio dos portões', r.mIn.toll]);
      if (r.mIn && r.mIn.tax) inc.push(['🧾 Imposto da vila', r.mIn.tax]);
      if (r.mIn && r.mIn.prod) inc.push(['📦 Sobras do armazém vendidas', r.mIn.prod]);
      const R = NpcWorks.realm(v), gr = R.npc ? Math.min(NpcWorks.grant(v, R), Math.max(0, Math.floor(R.c.treasury))) : 0;
      if (gr) { R.c.treasury -= gr; st.fund += gr; inc.push([`👑 Verba de ${CIV_DEFS[v.civ].short}`, gr]); }
      const lvl = this.sal(vi), want = this.salary(vi, lvl), sal = Math.min(want, Math.max(0, Math.floor(st.fund)));
      if (sal > 0) { st.fund -= sal; P.gold += sal; exp.push(['👤 Seu salário', sal]); Game.note(`🏘️ Salário de governador de ${v.name}: +${sal} 🪙 do caixa da vila.`); }
      if (lvl === 0) Politics.addDeed(vi, 'player', 2); else if (lvl === 2) Politics.addDeed(vi, 'player', -3);
      if (sal < want) Game.note(`🏦 O caixa de ${v.name} não cobriu o seu salário inteiro.`);
      if (r.mOut) for (const [k, n] of Object.entries(r.mOut)) exp.push([k, n]);
      r.last = { day: G.day, inc, exp }; r.mIn = {}; r.mOut = {};
    });
  },
  spent(vi, label, n) { const r = this.rec(vi); r.mOut = r.mOut || {}; r.mOut[label] = (r.mOut[label] || 0) + Math.round(n); },

  // ------------------------------------------------------------ o rei
  canAppoint(vi) { const v = World.villages[vi]; return this.mineKing(v) && v.lord !== 'player' && !v.ruin && !(typeof Capital !== 'undefined' && Capital.isCap && Capital.isCap(vi)); },
  appoint(vi, pid) {
    const v = World.villages[vi], p = G.people[pid];
    if (!v || !p || !p.alive) return false;
    if (!this.canAppoint(vi)) { UI.msg(`🏘️ ${v.name} não é uma vila do seu reino onde você possa nomear o governador.`, 'bad'); return false; }
    const prev = this.gov(vi); if (prev && prev !== 'player' && prev !== p) People.addAff(prev, -15);
    // o nomeado vem morar na vila com a família
    for (const q of People.living()) if (q.alive && !q.capanga && q.spouse !== 'player' && (q === p || q.id === p.spouse || ((q.parents || []).includes(p.id) && q.age < 16))) { q.home = { type: 'village', idx: vi }; q.civ = v.civ; }
    if (typeof Perf !== 'undefined' && Perf.resDirty) Perf.resDirty();
    v.chief = p.id; v.elected = p.id; v.lordFam = p.fam;
    const r = this.rec(vi); r.appt = p.id; r.loyal = U.clamp(this.loyal(vi) + 10, 0, 100);
    People.addAff(p, 20); Politics.addDeed(vi, p.id, 20); if (typeof Reign !== 'undefined') { Reign.rep('nobreza', 3); Reign.chron(`🏘️ ${People.full(p)} nomeado governador de ${v.name}.`); }
    UI.msg(`🏘️ ${People.full(p)} é o novo governador de ${v.name}, nomeado pela coroa (até a próxima eleição, em que ele concorre com o seu apoio).`, 'gold');
    Rumors.atV(vi, `O rei nomeou ${p.name} governador de ${v.name}.`);
    return true;
  },
  // nobres e cavaleiros que podem governar uma vila (quem já governa uma não entra)
  nobles() { return People.living().filter(p => p.alive && p.age >= 20 && !p.kin && !p.capanga && p.spouse !== 'player' && (p.rank === 'knight' || (typeof NOBLE_RANKS !== 'undefined' && NOBLE_RANKS.includes(p.rank) && p.rank !== 'ruler')) && !Families.isChief(p)); },
  aid(vi, n) {
    const v = World.villages[vi], c = v && G.civs[v.civ]; if (!this.mineKing(v)) return;
    if (c.treasury < n) { UI.msg(`A verba custa ${n} 🪙 do tesouro.`, 'bad'); return; }
    c.treasury -= n; NpcWorks.addFund(vi, n); const r = this.rec(vi); r.aid = Math.min(30, (r.aid || 0) + n / 100 * 6); r.loyal = U.clamp(this.loyal(vi) + 3, 0, 100);
    UI.msg(`💰 ${n} 🪙 do tesouro foram para o caixa de ${v.name}: a vila agradece.`, 'gold');
  },
  honor(vi) {
    const v = World.villages[vi], c = v && G.civs[v.civ], g = this.gov(vi); if (!this.mineKing(v) || !g || g === 'player') return;
    if (c.treasury < 100) { UI.msg('Honrarias custam 100 🪙 do tesouro.', 'bad'); return; }
    c.treasury -= 100; Money.toPerson(g, 100); People.addAff(g, 10); const r = this.rec(vi); r.loyal = U.clamp(this.loyal(vi) + 5, 0, 100);
    UI.msg(`🎖️ ${People.full(g)}, governador de ${v.name}, recebeu honrarias da coroa (+10 de amizade).`, 'gold');
  },
  troops(vi) {
    const v = World.villages[vi], c = v && G.civs[v.civ], r = this.rec(vi); if (!this.mineKing(v)) return;
    if (r.troops) { this.recall(vi); return; }
    if (c.garrison < GOV_TROOPS + 2) { UI.msg(`A guarnição precisa de ${GOV_TROOPS + 2} soldados para destacar ${GOV_TROOPS}.`, 'bad'); return; }
    c.garrison -= GOV_TROOPS; r.troops = GOV_TROOPS;
    UI.msg(`🛡️ ${GOV_TROOPS} soldados da guarnição foram guardar ${v.name}: defendem a vila e o povo se sente protegido.`, 'gold');
  },
  recall(vi, quiet) {
    const v = World.villages[vi], r = this.rec(vi), n = r.troops || 0; if (!n) return;
    r.troops = 0;
    const c = G.civs.find(x => x && !x.dead && x.ruler === 'player' && x.id === (v && v.civ)) || null;
    if (c) c.garrison += n;
    if (!quiet) UI.msg(`🛡️ Os soldados voltaram de ${v.name} para a guarnição.`, 'gold');
  },
  negotiate(vi) {
    const v = World.villages[vi], c = v && G.civs[v.civ], r = this.rec(vi); if (!this.mineKing(v)) return;
    if (c.treasury < 300) { UI.msg('Negociar custa 300 🪙 do tesouro (vão para o caixa da vila).', 'bad'); return; }
    c.treasury -= 300; NpcWorks.addFund(vi, 300); r.loyal = 50; r.unrest = 0;
    UI.msg(`🤝 ${v.name} aceitou o acordo: 300 🪙 para o caixa da vila e a vila fica no reino.`, 'gold');
  },
  crush(vi) {
    const v = World.villages[vi], c = v && G.civs[v.civ], r = this.rec(vi); if (!this.mineKing(v)) return;
    if (c.garrison < 10) { UI.msg('Você precisa de 10 soldados na guarnição.', 'bad'); return; }
    c.garrison -= 4; c.happy = Math.max(0, c.happy - 5); r.loyal = 40; r.unrest = 0;
    const g = this.gov(vi);
    if (g && g !== 'player') { People.addAff(g, -30); delete v.elected; v.chief = undefined; r.appt = undefined; const E = Society.E(vi); E.next = Math.min(E.next || G.day + 1, G.day + 1); }
    if (typeof Reign !== 'undefined') { Reign.rep('nobreza', -4); Reign.chron(`⚔️ A revolta de ${v.name} foi esmagada.`); }
    Court.addFame(2);
    UI.msg(`⚔️ A revolta de ${v.name} foi esmagada: o governador caiu e a vila escolhe outro no mês que vem (o povo do reino não gostou: −5).`, 'gold');
  },
  setShare(ci, d) { const c = G.civs[ci]; if (!c || c.ruler !== 'player') return; this.S().share[ci] = U.clamp(Math.round((this.share(ci) + d) * 100) / 100, 0, 0.5); },

  // ------------------------------------------------------------ você, governador
  // reinos a quem a vila pode jurar lealdade (os mais perto primeiro)
  realmsFor(vi) {
    const v = World.villages[vi];
    return G.civs.filter(c => c && !c.dead && !c.anarchy && World.capitals[c.id] && (v.free || c.id !== v.civ))
      .map(c => ({ c, d: U.dist(World.capitals[c.id].x, World.capitals[c.id].y, v.x, v.y) })).sort((a, b) => a.d - b.d).slice(0, 4);
  },
  swearErr(vi, ci) {
    const v = World.villages[vi], c = G.civs[ci], r = this.rec(vi);
    if (!v || v.lord !== 'player' || !c) return 'Só o governador decide.';
    if (r.moved !== undefined && G.day - r.moved < 12) return `A vila mudou de lado há pouco: espere até ${Calendar.short(r.moved + 12)}.`;
    if (!v.free && this.loyal(vi) >= 50) return `O povo ainda é leal a ${CIV_DEFS[v.civ].short} (lealdade ${Math.round(this.loyal(vi))}): precisa ficar abaixo de 50.`;
    if (c.ruler !== 'player' && (c.relation || 0) < 10) return `${c.rulerName} não aceita a vila: precisa de relação 10+ com ${CIV_DEFS[ci].short}.`;
    if (c.ruler !== 'player' && Court.atOdds && Court.atOdds(ci)) return `${CIV_DEFS[ci].short} está em guerra com você.`;
    return null;
  },
  freeErr(vi) {
    const v = World.villages[vi], r = this.rec(vi);
    if (!v || v.lord !== 'player' || v.free) return 'Só o governador decide.';
    if (r.moved !== undefined && G.day - r.moved < 12) return `A vila mudou de lado há pouco: espere até ${Calendar.short(r.moved + 12)}.`;
    if (this.loyal(vi) >= 40) return `O povo ainda é leal a ${CIV_DEFS[v.civ].short} (lealdade ${Math.round(this.loyal(vi))}): precisa ficar abaixo de 40.`;
    return null;
  },
  // o rei que perde a vila para você não gosta; se já não gostava, manda saquear
  angerOld(vi, old) {
    const v = World.villages[vi], c = G.civs[old]; if (!c || c.dead || c.ruler === 'player') return;
    Game.addRelation(old, -30);
    if ((c.relation || 0) < -20 && Math.random() < 0.5) { v.raid = { by: old, until: G.day + ECON_DAYS }; v.prosper = Math.max(0, (v.prosper || 0) - 5); UI.msg(`🔥 ${c.rulerName} mandou soldados saquear ${v.name} como castigo!`, 'bad', true); }
    else UI.msg(`👑 ${c.rulerName} não perdoa: −30 de relação com ${CIV_DEFS[old].short}.`, 'bad');
  },
  swear(vi, ci) {
    const err = this.swearErr(vi, ci); if (err) { UI.msg(err, 'bad'); return; }
    const v = World.villages[vi], old = v.free ? -1 : v.civ, c = G.civs[ci];
    if (c.ruler === 'player' && v.free && Borders.annexTarget(vi) === ci) { Borders.annex(vi); const r = this.rec(vi); r.loyal = 65; r.unrest = 0; r.moved = G.day; }
    else this.join(vi, ci, v.free ? 'deixou de ser livre e jurou lealdade a' : `deixou ${CIV_DEFS[old].short} e jurou lealdade a`);
    if (old >= 0 && old !== ci) this.angerOld(vi, old);
    if (c.ruler !== 'player') Game.addRelation(ci, 5);
    UI.msg(c.ruler === 'player' ? `👑 ${v.name} agora é do seu reino: a coroa passa a governar a vila (o caixa dela fica com a vila).` : `🤝 ${v.name} agora é de ${CIV_DEFS[ci].short}. Você continua governador.`, 'gold', true);
    Progress.diary(`🤝 ${v.name} jurou lealdade a ${CIV_DEFS[ci].short}.`);
  },
  free(vi) {
    const err = this.freeErr(vi); if (err) { UI.msg(err, 'bad'); return; }
    const v = World.villages[vi], old = v.civ;
    this.makeFree(vi, `se separou de ${CIV_DEFS[old].short}: o governador ${G.name} declarou a vila livre`);
    this.angerOld(vi, old);
    UI.banner(`🏳️ ${v.name} é livre!`);
    UI.msg(`🏳️ ${v.name} agora é uma vila livre: sem rei, sem imposto do reino e sem verba; a defesa é só a da vila. Você continua governador.`, 'gold', true);
    Progress.diary(`🏳️ Declarou ${v.name} livre.`);
  },

  // ------------------------------------------------------------ jogos salvos com os feudos antigos
  migrate() {
    if (typeof Reign === 'undefined' || !G.urban || !G.urban.reign) return;
    const R = Reign.R(), F = R.fiefs; if (!F || !Object.keys(F).length) return;
    const m0 = UI.msg; UI.msg = () => {};
    try {
      for (const [vi, f] of Object.entries(F)) {
        const p = G.people[f.pid]; if (p) p.baron = undefined;
        if (p && p.alive && this.canAppoint(+vi)) { const RR = Reign.rep; Reign.rep = () => {}; const ch = Reign.chron; Reign.chron = () => {}; try { this.appoint(+vi, p.id); } finally { Reign.rep = RR; Reign.chron = ch; } }
        const r = this.rec(+vi); if (typeof f.loyal === 'number') r.loyal = U.clamp(f.loyal, 0, 100);
      }
    } finally { UI.msg = m0; }
    R.fiefs = {};
  },

  // ------------------------------------------------------------ janelas
  bar(n) { const c = n < 25 ? 'bad' : n < 50 ? 'warn' : 'ok'; return `<span class="gv-bar ${c}"><i style="width:${Math.round(n)}%"></i></span>`; },
  // 🏗️ Infraestrutura: o caixa da vila
  fundCard(vi) {
    const v = World.villages[vi], r = this.rec(vi), fund = NpcWorks.fundOf(vi), esc = UI.esc.bind(UI);
    if (!this.govFund(vi)) return '';
    const lv = this.sal(vi), L = r.last;
    const line = ([l, n], cls) => `<div>${l}<b class="${cls}">${cls === 'ok' ? '+' : '−'}${n} 🪙</b></div>`;
    const last = L && (L.inc.length || L.exp.length) ? `<div class="kv gv-last">${L.inc.map(x => line(x, 'ok')).join('')}${L.exp.map(x => line(x, 'bad')).join('')}</div>` : '<p class="muted">O primeiro mês ainda não fechou.</p>';
    const sal = GOV_SAL.map(([ic, n, hint], k) => `<button class="${lv === k ? 'primary' : ''}" data-act="gvSal" data-v="${vi}" data-k="${k}" title="${hint || `${this.rate(vi)} 🪙 por morador (4 se você for Duque ou mais do reino)`}">${ic} ${n}${k ? ` · ${this.salary(vi, k)} 🪙` : ''}</button>`).join('');
    return `<div class="card gv-fund"><div class="sec">🏦 Caixa de ${esc(v.name)} <span>${fund.toLocaleString('pt-BR')} 🪙 · a renda da vila junta até ${NpcWorks.fundMax(v).toLocaleString('pt-BR')}</span></div>
      <p class="dt-desc">Entram: renda da vila, aluguéis das obras, pedágio, ${v.free ? '' : 'verba do reino, '}doações e festas. Saem: a ampliação das produções (📦 Produção), a defesa e o seu salário. As obras gastam só o armazém da vila.</p>
      <div class="sec va-sub">👤 Seu salário de governador <span>por mês, do caixa</span></div><div class="act-row gv-sal">${sal}</div>
      <div class="sec va-sub">📒 O mês passado</div>${last}</div>`;
  },
  // ⚔️ Militar: o reino da vila e a lealdade
  realmCard(vi) {
    const v = World.villages[vi], esc = UI.esc.bind(UI);
    if (!this.realmVillage(v)) return `<div class="card gv-realm"><div class="sec">🏳️ Vila livre</div><p class="dt-desc">${esc(v.name)} não pertence a nenhum reino: não paga imposto a rei nenhum e não recebe verba nem soldados de ninguém. A defesa é só a da vila (muralha, torres e milícia) e os guardas que você deixar aqui.</p></div>`;
    const c = G.civs[v.civ], T = this.target(vi), r = this.rec(vi), n = Math.round(this.loyal(vi));
    const king = c.ruler === 'player' ? `${Reign.titleName ? Reign.titleName() : 'Rei'} ${esc(G.name)} (você)` : esc(c.rulerName || '—');
    const R = NpcWorks.realm(v), gr = R.npc ? NpcWorks.grant(v, R) : 0;
    return `<div class="card gv-realm"><div class="sec">${Heraldry.armsSvg(v.civ, 16)} ${esc(CIV_DEFS[v.civ].name)} <span>rei: ${king}</span></div>
      <div class="kv"><div>👪 Imposto do rei sobre os moradores<b>${Math.round((c.tax || 0) * 100)}%</b></div><div>😊 Povo do reino<b>${Math.round(c.happy)}%</b></div><div>🏦 Verba do rei para o caixa<b>${gr ? `~${gr} 🪙/mês` : 'nenhuma agora'}</b></div><div>⚔️ Guerras do reino<b>${Diplo.warsOf(v.civ).length || 'nenhuma'}</b></div></div>
      <div class="sec va-sub">🤝 Lealdade do povo ao reino <span>${n}/100 · tende a ${Math.round(T.t)}</span></div>${this.bar(n)}
      <div class="kv gv-why">${T.L.map(([l, x]) => `<div>${esc(l)}<b class="${x > 0 ? 'ok' : 'bad'}">${x > 0 ? '+' : ''}${x}</b></div>`).join('') || '<div>Nada pesa agora<b>—</b></div>'}</div>
      ${r.unrest ? `<p class="bad">🏴 O povo quer deixar o reino há ${r.unrest} ${r.unrest === 1 ? 'mês' : 'meses'} e cobra uma decisão de você.</p>` : `<small class="muted">Abaixo de 20 por ${GOV_UNREST} meses o povo quer sair do reino (nas vilas da IA, a vila se separa sozinha).</small>`}</div>`;
  },
  // ⚔️ Militar: mudar de lado
  sideCard(vi) {
    const v = World.villages[vi], esc = UI.esc.bind(UI);
    const rows = this.realmsFor(vi).map(({ c, d }) => {
      const err = this.swearErr(vi, c.id), mine = c.ruler === 'player';
      return `<div class="rn-row"><span><b>${Heraldry.armsSvg(c.id, 16)} ${esc(CIV_DEFS[c.id].short)}${mine ? ' <i class="ok">seu reino</i>' : ''}</b><small>imposto ${Math.round((c.tax || 0) * 100)}% · povo ${Math.round(c.happy)}% · ${Math.round(d)} blocos${mine ? '' : ` · relação com você ${Math.round(c.relation || 0)}`}</small></span>
        <span class="act-row"><button class="primary" data-act="gvSwear" data-v="${vi}" data-c="${c.id}" ${err ? `disabled title="${esc(err)}"` : ''}>🤝 Jurar lealdade</button></span></div>`;
    }).join('');
    const fe = v.free ? null : this.freeErr(vi);
    return `<div class="card gv-side"><div class="sec">🏳️ Mudar de lado <span>${v.free ? 'a vila é livre' : `hoje: ${esc(CIV_DEFS[v.civ].short)}`}</span></div>
      <p class="dt-desc">${v.free ? 'Uma vila livre pode jurar lealdade a um reino: passa a pagar o imposto dele e a receber verba e proteção.' : 'Com o povo descontente (lealdade abaixo de 50), a vila pode jurar lealdade a outro reino; abaixo de 40, pode se declarar livre. O rei que perde a vila não perdoa (−30 de relação) e, se já não gostava de você, pode mandar saquear.'}</p>
      ${v.free ? '' : `<div class="act-row"><button class="danger" data-act="gvFree" data-v="${vi}" ${fe ? `disabled title="${esc(fe)}"` : ''}>🏳️ Declarar ${esc(v.name)} livre</button></div>${fe ? `<small class="muted">${esc(fe)}</small>` : ''}`}
      <div class="gv-realms">${rows || '<p class="muted">Nenhum reino por perto.</p>'}</div></div>`;
  },
  // 👑 o rei: as vilas do reino
  kingCard(ci) {
    const c = G.civs[ci], esc = UI.esc.bind(UI), S = UI.sel, vs = this.villagesOf(ci).filter(x => x.v.lord !== 'player').sort((a, b) => this.loyal(a.vi) - this.loyal(b.vi));
    const sh = Math.round(this.share(ci) * 100), cost = this.shareCost(ci);
    const rows = vs.map(({ v, vi }) => {
      const r = this.rec(vi), n = Math.round(this.loyal(vi)), g = this.gov(vi), appt = g && g !== 'player' && r.appt === g.id, cap = typeof Capital !== 'undefined' && Capital.isCap && Capital.isCap(vi);
      const who = g && g !== 'player' ? `${appt ? '👑 nomeado' : '🗳️ eleito'}: ${esc(People.full(g))} (amizade ${Math.round(g.aff || 0)})` : 'sem governador';
      const acts = r.unrest ? `<button class="primary" data-act="gvNego" data-v="${vi}" ${c.treasury >= 300 ? '' : 'disabled'} title="300 🪙 do tesouro para o caixa da vila: a lealdade volta a 50">🤝 Negociar 300</button><button class="danger" data-act="gvCrush" data-v="${vi}" ${c.garrison >= 10 ? '' : 'disabled'} title="Precisa de 10 soldados (perde 4): o governador cai e o povo do reino não gosta">⚔️ Esmagar</button>`
        : `<button data-act="gvAid" data-v="${vi}" ${c.treasury >= 100 ? '' : 'disabled'} title="100 🪙 do tesouro para o caixa da vila">💰 Verba 100</button>${g && g !== 'player' ? `<button data-act="gvHonor" data-v="${vi}" ${c.treasury >= 100 ? '' : 'disabled'} title="100 🪙 do tesouro para o governador: +10 de amizade">🎖️ Honrar</button>` : ''}`;
      const tr = `<button data-act="gvTroops" data-v="${vi}" ${r.troops || c.garrison >= GOV_TROOPS + 2 ? '' : 'disabled'} title="${r.troops ? 'Os soldados voltam para a guarnição' : `${GOV_TROOPS} soldados da guarnição defendem a vila (+8 de lealdade)`}">${r.troops ? '↩️ Soldados' : `🛡️ +${GOV_TROOPS} soldados`}</button>`;
      const ap = !cap ? `<button data-act="gvPick" data-v="${S.gvPick === vi ? '' : vi}" title="Um nobre ou cavaleiro passa a governar a vila (até a próxima eleição)">👤 Nomear</button>` : '';
      let h = `<div class="rn-row gv-row ${r.unrest ? 'bad' : ''}"><span><b>🏘️ ${esc(v.name)} <i class="${n < 25 ? 'bad' : n < 50 ? '' : 'ok'}">lealdade ${n}</i>${r.unrest ? ` <i class="bad">quer sair ${r.unrest}/${GOV_UNREST}</i>` : ''}${r.troops ? ' <i>🛡️</i>' : ''}</b>${this.bar(n)}<small>${who} · caixa ${NpcWorks.fundOf(vi)} 🪙 · 👪 ${People.residents(vi).length}</small></span>
        <span class="act-row">${acts}${tr}${ap}</span></div>`;
      if (S.gvPick === vi) {
        const nb = this.nobles().slice(0, 5);
        h += `<div class="gv-pick">${nb.map(p => `<div class="rn-row"><span><b>${esc(People.full(p))}</b><small>${esc(People.title(p))} · ${p.age} anos · amizade ${Math.round(p.aff || 0)} · ${esc(People.homeName(p))}</small></span><span class="act-row"><button class="primary" data-act="gvAppoint" data-v="${vi}" data-p="${p.id}">Nomear</button></span></div>`).join('') || '<p class="muted">Nenhum nobre ou cavaleiro livre no momento.</p>'}</div>`;
      }
      return h;
    }).join('');
    return `<div class="card rn-vils"><div class="sec">🏘️ Vilas do reino <span>${vs.length} vila(s) · ${this.levy()} soldados nas guerras</span></div>
      <div class="rn-row gv-share"><span><b>🏦 Repasse às vilas: ${sh}%</b><small>~${cost} 🪙/mês dos impostos voltam ao caixa das vilas · cada 5% acima de ${Math.round(GOV_SHARE * 100)}% dá +5 de lealdade</small></span>
        <span class="act-row"><button data-act="gvShare" data-c="${ci}" data-d="-0.05" ${sh <= 0 ? 'disabled' : ''}>−5%</button><button data-act="gvShare" data-c="${ci}" data-d="0.05" ${sh >= 50 ? 'disabled' : ''}>+5%</button></span></div>
      ${rows || '<p class="muted">O reino não tem vilas além das que você governa.</p>'}
      <small class="muted">A lealdade segue o humor do povo, o imposto, o repasse, a ajuda do rei e a amizade do governador com você. Abaixo de 20 por ${GOV_UNREST} meses a vila deixa o reino. Vilas leais (50+) mandam soldados nas guerras.</small></div>`;
  },
  // alertas do rei (Reinado)
  alerts(ci) { return this.villagesOf(ci).filter(x => x.v.lord !== 'player' && this.rec(x.vi).unrest).map(x => ['🏴', `${x.v.name} ameaça deixar o reino (lealdade ${Math.round(this.loyal(x.vi))}, ${this.rec(x.vi).unrest}/${GOV_UNREST} meses).`, 'vassalos']); },
};

{
  // o mês
  Month.on('Gov.monthTick', () => Gov.monthTick());
  // jogos salvos com feudos: viram vilas com governador nomeado
  const ld0 = Game.load.bind(Game);
  Game.load = async function (...a) { const r = await ld0(...a); try { Gov.migrate(); } catch (e) { console.error(e); } return r; };
  // os soldados do rei na vila defendem o portão
  const so0 = VillageDef.soldiers.bind(VillageDef);
  VillageDef.soldiers = function (vi) { const r = Gov.S().v[vi]; return so0(vi) + ((r && r.troops) || 0); };
  // obras na vila que você governa: só o armazém da vila paga (vilaprod.js); sem o material lá, a obra não começa
  const in0 = Urban.info.bind(Urban);
  Urban.info = function (k) {
    const r = in0(k);
    if (r && typeof k === 'string' && k.startsWith('c:') && CIVIC[k.slice(2)] && !OP_KEEP.includes(k.slice(2))) {
      const vi = Gov.hereVi();
      if (vi >= 0) { const pl = VilaProd.plan(vi, CIVIC[k.slice(2)].cost); r.sub += ` · ${VilaProd.planTxt(pl)}`; r.can = pl.ok; }
    }
    return r;
  };
  const ck0 = Urban.click.bind(Urban);
  Urban.click = function () {
    const type = this.mode && this.mode.startsWith('c:') ? this.mode.slice(2) : null;
    if (!type || !CIVIC[type] || OP_KEEP.includes(type)) return ck0();
    const d = CIVIC[type], p = this.ghost(d.w, d.h), vi = this.villageNear(Math.floor(p.x + d.w / 2), Math.floor(p.y + d.h / 2), VILLAGE_R + 2);
    if (vi < 0 || !Gov.govFund(vi) || ObrasPlus.home(p.x, p.y, d.w, d.h).mine) return ck0();
    const pl = VilaProd.plan(vi, d.cost);
    if (!pl.ok) { UI.msg(`📦 O armazém de ${World.villages[vi].name} não tem o material: falta ${VilaProd.list(pl.miss)}. Amplie a produção ou ponha da sua mochila (Reinado → a vila → 📦 Produção).`, 'bad'); return; }
    // o armazém da vila paga a obra inteira
    const h0 = Inv.has, p0 = Inv.pay, n0 = World.structs.length;
    Inv.has = function (c) { return c === d.cost ? true : h0.call(Inv, c); };
    Inv.pay = function (c) { if (c !== d.cost) return p0.call(Inv, c); };
    try { ck0(); } finally { Inv.has = h0; Inv.pay = p0; }
    if (World.structs.length > n0) { VilaProd.pay(vi, pl); UI.msg(`🏗️ ${d.name} em ${World.villages[vi].name}: ${VilaProd.planTxt(pl)}.`, 'gold'); }
  };
  // ações
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (!a.startsWith('gv')) return a0(a, d);
    const vi = +d.v;
    switch (a) {
      case 'gvSal': Gov.S().sal[vi] = U.clamp(+d.k, 0, 2); break;
      case 'gvShare': Gov.setShare(+d.c, +d.d); break;
      case 'gvAid': Gov.aid(vi, 100); break;
      case 'gvHonor': Gov.honor(vi); break;
      case 'gvTroops': Gov.troops(vi); break;
      case 'gvPick': UI.sel.gvPick = d.v === '' ? null : vi; break;
      case 'gvAppoint': Gov.appoint(vi, +d.p); UI.sel.gvPick = null; break;
      case 'gvNego': Gov.negotiate(vi); break;
      case 'gvCrush': Dialog.confirm({ icon: '⚔️', title: `Esmagar a revolta de ${World.villages[vi].name}`, danger: true, ok: 'Esmagar', text: 'A guarnição entra na vila: o governador cai (a vila elege outro no mês que vem), você perde 4 soldados e o povo do reino não gosta (−5). A lealdade volta a 40.' }, () => { Gov.crush(vi); Reinado.refresh(); }); return;
      case 'gvSwear': { const ci = +d.c, v = World.villages[vi], c = G.civs[ci];
        Dialog.confirm({ icon: '🤝', title: `Jurar lealdade a ${CIV_DEFS[ci].short}`, ok: 'Jurar lealdade', text: `${v.name} passa a ser de ${CIV_DEFS[ci].name}${c.ruler === 'player' ? ' (o seu reino): a coroa passa a governar a vila' : `: paga o imposto de ${Math.round((c.tax || 0) * 100)}% e recebe a verba e a proteção de ${c.rulerName}. Você continua governador`}.${v.free ? '' : ` ${G.civs[v.civ].rulerName} perde a vila e não perdoa.`}` }, () => { Gov.swear(vi, ci); Reinado.refresh(); }); return; }
      case 'gvFree': { const v = World.villages[vi];
        Dialog.confirm({ icon: '🏳️', title: `Declarar ${v.name} livre`, danger: true, ok: 'Declarar livre', text: `${v.name} deixa ${CIV_DEFS[v.civ].name}: sem rei, sem imposto do reino, sem verba e sem soldados do rei. ${G.civs[v.civ].rulerName} não perdoa (−30 de relação) e pode mandar saquear a vila.` }, () => { Gov.free(vi); Reinado.refresh(); }); return; }
    }
    Reinado.refresh();
  };
}
