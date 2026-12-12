'use strict';
// Política das vilas e do trono.
//  • Vilas: o governador é eleito pelo povo e governa por um mandato de 5 meses (5 anos de vida). Ganha quem tem mais
//    feitos pela vila (obras, doações, festas, investimentos, bandidos derrotados, ofício bem feito), melhor
//    relacionamento com os moradores e mais fama. Os anciãos votam com peso 3. Você também precisa se reeleger.
//  • Trono: o rei passa a coroa de pai para filho, a não ser que alguém a tome. As únicas formas são matar o rei
//    (na guerra ou na sala do trono) ou comprar todos à volta dele (o conselho e o general) e atacar sem que ninguém
//    o proteja. Famílias descontentes tramam golpes nos reinos da IA e também contra você.

const POL_TERM = 5;
// o círculo do rei são os quatro cargos da corte (os mesmos que você pode assumir: cidadania.js e gabinete.js); quando
// você tem um cargo, fica com a cadeira dele no lugar de quem estava ali
const KING_CIRCLE = { advisor: ['Conselheiro do Rei', 'Conselheira do Rei', '📜'], treasurer: ['Secretário do Tesouro', 'Secretária do Tesouro', '💰'], general: ['General do Rei', 'Generala do Rei', '⚔️'], diplomat: ['Embaixador', 'Embaixadora', '🤝'] };
const KING_CIRCLE_OLD = { chamberlain: 'advisor', captain: 'diplomat' }; // as cadeiras de antes (camareiro e capitão da guarda)

const Politics = {
  S() { const u = G.urban || (G.urban = {}); const s = u.pol || (u.pol = { deeds: {}, circle: {}, bribes: {}, plots: [], log: [] }); return s; },
  log(t) { const L = this.S().log; L.unshift({ day: G.day, t }); if (L.length > 20) L.length = 20; },
  // ---------------------------------------------------------------- feitos pela vila
  deeds(vi, who) { const d = this.S().deeds[vi]; return d ? Math.round(d[who] || 0) : 0; },
  addDeed(vi, who, n, why) {
    if (vi === undefined || vi < 0 || !World.villages[vi] || !n) return;
    const D = this.S().deeds, d = D[vi] || (D[vi] = {}); d[who] = Math.min(250, (d[who] || 0) + n);
    if (who === 'player' && why) Game.note(`🏘️ ${why} (+${Math.round(n)} feitos por ${World.villages[vi].name}).`);
  },
  fame(who) {
    if (who === 'player') return Math.min(120, Court.fame() / 2);
    const p = G.people[who]; if (!p) return 0;
    return Math.min(120, (p.hero ? (p.hero.fame || 0) / 2 : 0) + ({ knight: 25, priest: 18, merchant: 12, smith: 10, innkeeper: 10, mason: 8, lumber: 8 }[p.rank] || 0) + Math.min(25, People.purse(p) / 40) + (p.age >= 50 ? 8 : 0));
  },
  // o que um morador acha de um candidato (−100 a 100)
  likes(r, who) {
    if (who === 'player') return r.aff || 0;
    const c = G.people[who]; if (!c) return 0; const t = Society.ties(r);
    return (t.friends.includes(c.id) ? 45 : 0) - (t.foes.includes(c.id) ? 45 : 0) + (r.fam === c.fam ? 35 : 0) + (r.rank === c.rank ? 8 : 0);
  },
  rel(vi, who) { const R = People.residents(vi).filter(p => p.age >= 16); return R.length ? Math.round(R.reduce((a, r) => a + this.likes(r, who), 0) / R.length) : 0; },
  score(vi, who) { const d = this.deeds(vi, who), f = Math.round(this.fame(who)), r = this.rel(vi, who); return { d, f, r }; },
  whoName(k) { return k === 'player' ? 'você' : G.people[+k] ? G.people[+k].name : '?'; },
  // empate: numa vila de um reino, o rei decide; numa vila livre, quem já governava fica no cargo, e entre dois novos
  // candidatos o governador anterior decide (sem ele, o ancião mais velho)
  tieBreak(vi, tied) {
    const v = World.villages[vi], c = !v.free && G.civs[v.civ] && !G.civs[v.civ].anarchy ? G.civs[v.civ] : null;
    if (c) {
      if (c.ruler === 'player') return { pending: true, by: 'rei' };
      const w = this.pick(c.rulerId !== null ? People.get(c.rulerId) : null, tied, vi, c);
      return { win: w, how: `${c.rulerName} desempatou a favor de ${this.whoName(w)}` };
    }
    const inc = v.lord === 'player' ? 'player' : v.chief !== undefined && v.chief !== 'player' ? String(v.chief) : null;
    if (inc && tied.includes(inc)) return { win: inc, how: `${inc === 'player' ? 'você já governava e ficou' : `${this.whoName(inc)} já governava e ficou`} no cargo` };
    if (inc === 'player') return { pending: true, by: 'governador' };
    const prev = inc ? G.people[+inc] : null, dec = prev && prev.alive ? prev : Society.elders(vi)[0] || null, w = this.pick(dec, tied, vi, null);
    return { win: w, how: `${dec ? dec === prev ? `o governador anterior, ${dec.name},` : `o ancião ${dec.name}` : 'a sorte'} desempatou a favor de ${this.whoName(w)}` };
  },
  // quem decide (um rei, o governador anterior ou um ancião) escolhe a família, os amigos e quem fez mais pela vila
  pick(dec, tied, vi, c) {
    const val = k => {
      const base = this.deeds(vi, k) * 0.3 + this.fame(k) * 0.3;
      if (k === 'player') return base + (dec ? dec.aff || 0 : 0) + (c ? (c.relation || 0) * 0.5 : 0);
      const p = G.people[+k]; if (!p) return -999;
      return base + (dec ? (p.fam === dec.fam ? 60 : 0) + this.likes(dec, p.id) : 0);
    };
    return tied.slice().sort((a, b) => val(b) - val(a))[0];
  },
  // a sua decisão no empate (como rei ou como governador anterior)
  decide(vi, who) {
    const E = Society.E(vi); if (!E.tie || !E.tie.ids.includes(who)) return;
    Society.finishElection(vi, who, E.tie.res, `você, ${E.tie.by === 'rei' ? 'como rei' : 'como governador anterior'}, desempatou a favor de ${who === 'player' ? 'si mesmo' : this.whoName(who)}`);
  },
  // inscrições nos 3 meses antes da eleição: o governador tenta a reeleição e quem tem feitos e fama se candidata
  pool(vi) { return People.residents(vi).filter(p => p.age >= 25 && (!p.kin || p.grown) && !p.capanga && p.spouse !== 'player' && p.rank !== 'child'); },
  val(vi, p) { const s = this.score(vi, p.id); return s.d * 1.2 + s.f + s.r * 0.3; },
  // o morador mais respeitado da vila (a maior nota), numa passada só
  best(vi) { let b = null, bv = -Infinity; for (const p of this.pool(vi)) { const x = this.val(vi, p); if (x > bv) { bv = x; b = p; } } return b; },
  registerTick(vi, force) {
    const v = World.villages[vi], E = Society.E(vi); if (!v || E.tie) return;
    if (!force && E.next - G.day > 3) return;
    Society.candidates(vi);
    const cur = v.chief !== undefined && v.chief !== 'player' ? G.people[v.chief] : null;
    const add = (p, why) => { if (!p || E.reg.includes(p.id) || E.reg.length >= 3) return; E.reg.push(p.id); if (why) Rumors.atV(vi, `${p.name} ${why}.`); };
    // cada nota uma vez só (a nota percorre a vila inteira; antes era recalculada em cada comparação da ordenação)
    const vm = new Map(), V = p => { let x = vm.get(p); if (x === undefined) vm.set(p, x = this.val(vi, p)); return x; };
    const dm = new Map(), DF = p => { let x = dm.get(p); if (x === undefined) dm.set(p, x = this.deeds(vi, p.id) + this.fame(p.id)); return x; };
    if (cur && cur.alive && cur.home.type === 'village' && cur.home.idx === vi && (force || Math.random() < 0.8)) add(cur, 'vai tentar a reeleição');
    for (const p of this.pool(vi).filter(p => p !== cur && !E.reg.includes(p.id)).sort((a, b) => DF(b) - DF(a)).slice(0, 6).sort((a, b) => V(b) - V(a)).slice(0, 4)) if (force ? E.reg.length < 2 : Math.random() < 0.3) add(p, `se candidatou a governador de ${v.name}`);
    // ninguém se inscreveu: o conselho da vila indica o morador com mais feitos e fama
    if (force && !E.reg.length && !(E.me || v.lord === 'player')) { const p = this.pool(vi).sort((a, b) => V(b) - V(a))[0]; add(p, 'foi indicado pelo conselho da vila'); }
  },
  ties() { return Object.keys(Society.S().elect).filter(vi => Society.S().elect[vi].tie && World.villages[vi]).map(Number); },
  // feitos dos moradores todo mês (ofício, governo e doações), e o tempo apaga um pouco
  monthTick() {
    // empate esperando a sua decisão há um mês: o conselho da vila escolhe
    for (const vi of this.ties()) { const E = Society.E(vi); if (G.day - E.tie.day >= 1) Society.finishElection(vi, this.pick(null, E.tie.ids, vi, null), E.tie.res, 'você não decidiu a tempo e o conselho da vila escolheu'); }
    World.villages.forEach((v, vi) => this.registerTick(vi));
    const D = this.S().deeds;
    for (const vi in D) for (const k in D[vi]) { D[vi][k] *= 0.97; if (D[vi][k] < 0.5) delete D[vi][k]; }
    World.villages.forEach((v, vi) => {
      for (const p of People.residents(vi)) {
        if (!People.isAdult(p) || p.capanga || (p.kin && !p.grown)) continue;
        let n = 0;
        if (p.shop) n += 1; if (['priest', 'knight'].includes(p.rank)) n += 1; if (v.chief === p.id) n += 1.5;
        if (People.purse(p) > 300 && Math.random() < 0.12) { const g = U.rint(30, 90); p.purse -= g; v.prosper = (v.prosper || 0) + g / 300; n += 4; if (Math.random() < 0.4) Rumors.atV(vi, `${p.name} ${U.pick(['pagou a reforma do poço', 'deu um banquete para a vila', 'consertou a ponte com o próprio dinheiro', 'doou trigo aos pobres'])}.`); }
        if (n) this.addDeed(vi, p.id, n);
      }
    });
    this.throneTick();
  },

  // ---------------------------------------------------------------- o círculo do rei (reinos da IA): os quatro cargos da corte
  circle(ci) {
    const C = this.S().circle, c = G.civs[ci]; if (!c || c.ruler === 'player') return {};
    const cc = C[ci] || (C[ci] = {});
    for (const [o, n] of Object.entries(KING_CIRCLE_OLD)) if (o in cc) { if (cc[n] === undefined) cc[n] = cc[o]; delete cc[o]; } // jogos salvos de antes
    for (const k of Object.keys(cc)) if (!KING_CIRCLE[k]) delete cc[k];
    for (const seat in KING_CIRCLE) {
      const p = cc[seat] !== undefined ? G.people[cc[seat]] : null;
      if (p && p.alive && p.civ === ci) continue;
      const knight = People.living().find(q => q.alive && q.civ === ci && q.rank === 'knight' && !Object.values(cc).includes(q.id) && !q.capanga && q.spouse !== 'player');
      const q = seat === 'general' && knight ? knight : People.create({ rank: 'knight', civ: ci, home: { type: 'castle', civ: ci }, age: U.rint(30, 58) });
      cc[seat] = q.id; delete q.bribed;
    }
    return cc;
  },
  circlePeople(ci) { return Object.entries(this.circle(ci)).map(([seat, id]) => ({ seat, p: G.people[id] })).filter(x => x.p && x.p.alive); },
  seatOf(p) { if (!p || p.civ < 0) return null; const cc = this.S().circle[p.civ]; if (!cc) return null; const e = Object.entries(cc).find(([, id]) => id === p.id); return e ? (KING_CIRCLE[e[0]] ? e[0] : KING_CIRCLE_OLD[e[0]] || null) : null; },
  bought(ci) { return this.circlePeople(ci).filter(x => x.p.bribed === 'player').length; },
  // todos comprados: ninguém protege o rei na sala do trono
  ready(ci) { const L = this.circlePeople(ci); return L.length > 0 && L.every(x => x.p.bribed === 'player'); },
  bribeCost(p) { return Math.round((180 + Math.max(0, 60 - (p.aff || 0)) * 4) * (this.seatOf(p) === 'general' ? 1.5 : 1)); },
  bribeChance(p) { return U.clamp(0.35 + (p.aff || 0) / 160 + (p.trait === 'ganancioso' ? 0.25 : p.trait === 'leal' ? -0.3 : 0) - (G.civs[p.civ].relation < 0 ? 0.1 : 0), 0.05, 0.9); },
  bribe(p) {
    const ci = p.civ, c = G.civs[ci], cost = this.bribeCost(p), seat = this.seatOf(p);
    if (!c || c.ruler === 'player' || !seat) return { text: 'Do que você está falando?', note: '' };
    if (p.bribed === 'player') return { text: 'Já disse: na hora certa, eu olho para o outro lado.', note: '' };
    if (P.gold < cost) return { text: 'Isso não paga nem o meu silêncio.', note: `Você precisa de ${cost} 🪙.` };
    if (Math.random() < this.bribeChance(p)) {
      P.gold -= cost; p.purse = People.purse(p) + cost; p.bribed = 'player'; People.addAff(p, 5);
      const n = this.bought(ci), tot = this.circlePeople(ci).length;
      this.log(`🤫 Você comprou ${People.full(p)} (${KING_CIRCLE[seat][p.sex === 'f' ? 1 : 0]} de ${CIV_DEFS[ci].short}).`);
      return { text: U.pick(['Ouro fala mais alto que juramento. Conte comigo.', 'Quando chegar a hora, a minha espada fica na bainha.', 'O rei nunca me pagou tão bem.']), note: `🤫 ${n} de ${tot} do círculo do rei comprados.${n === tot ? ' Ninguém mais protege o rei na sala do trono!' : ''}` };
    }
    P.gold -= Math.round(cost / 2); p.purse = People.purse(p) + Math.round(cost / 2); People.addAff(p, -15); // ele fica com o dinheiro
    if (Math.random() < 0.45) { Game.addRelation(ci, -20); this.log(`🚨 ${People.full(p)} contou ao rei de ${CIV_DEFS[ci].short} que você tentou suborná-lo.`); return { text: 'Traição? O rei vai saber disso!', note: `🚨 Recusou e contou ao rei (relação −20, perdeu ${Math.round(cost / 2)} 🪙).` }; }
    return { text: 'Guarde o seu ouro. Eu não vi nada, e você não disse nada.', note: `Recusou (perdeu ${Math.round(cost / 2)} 🪙).` };
  },

  // ---------------------------------------------------------------- golpes de estado
  throneTick() {
    const S = this.S();
    // famílias descontentes tramam nos reinos da IA
    for (const c of G.civs) {
      if (c.ruler !== 'npc' || c.anarchy || S.plots.some(x => x.ci === c.id)) continue;
      const royal = c.rulerId !== null && G.people[c.rulerId] ? G.people[c.rulerId].fam : -1;
      const f = Object.values(Families.F()).find(f => !f.player && f.id !== royal && f.civ === c.id && f.loyalty < 30 && f.wealth >= 350 && Families.adults(f).length >= 2 && Math.random() < 0.03 * (typeof Personas !== 'undefined' ? Personas.plotMul(c.id) : 1));
      if (f) S.plots.push({ ci: c.id, fam: f.id, day: G.day, bought: [], known: false });
    }
    for (const pl of S.plots.slice()) {
      const c = G.civs[pl.ci], f = Families.get(pl.fam);
      if (!c || c.ruler !== 'npc' || c.anarchy || !f || !Families.adults(f).length) { S.plots = S.plots.filter(x => x !== pl); continue; }
      // o boato chega até você (se estiver no reino ou tiver um espião lá)
      const here = World.inb(Math.floor(P.x / TILE), Math.floor(P.y / TILE)) && World.terr[World.idx(Math.floor(P.x / TILE), Math.floor(P.y / TILE))] === pl.ci;
      const spy = typeof Reign !== 'undefined' && Reign.R().spies && Reign.R().spies[pl.ci];
      if (!pl.known && (spy ? 0.6 : here ? 0.25 : 0.04) > Math.random()) { pl.known = true; UI.msg(`🗡️ Boato: a ${Families.name(f)} está comprando o círculo do rei de ${CIV_DEFS[pl.ci].short} para dar um golpe.`, 'gold', true); this.log(`🗡️ A ${Families.name(f)} trama um golpe em ${CIV_DEFS[pl.ci].short}.`); }
      // compra um do círculo por mês
      const left = this.circlePeople(pl.ci).filter(x => !pl.bought.includes(x.p.id) && x.p.bribed !== 'player');
      if (left.length) { const x = left[0]; if (f.wealth >= 80 && Math.random() < 0.5 + f.wealth / 3000 - (x.p.trait === 'leal' ? 0.3 : 0)) { f.wealth -= 80; pl.bought.push(x.p.id); } continue; }
      this.npcCoup(pl, f);
      S.plots = S.plots.filter(x => x !== pl);
    }
    // contra você: famílias do seu reino com pouca lealdade
    if (typeof Reign !== 'undefined' && Reign.isKing()) {
      const R = Reign.R(), m = Reign.main();
      if (m && !R.plots.some(x => x.kind === 'usurp')) {
        const f = Object.values(Families.F()).find(f => !f.player && f.civ === m.id && f.loyalty < 25 && f.wealth >= 300 && Families.adults(f).length >= 2 && Math.random() < 0.1);
        const h = f && Families.head(f);
        if (h) { const pl = Reign.newPlot(h.id, 'usurp', { ci: m.id }); if (pl) pl.fam = f.id; }
      }
      // os golpistas compram, um por mês, os conselheiros do reino (o conselho do reino, court.js)
      for (const pl of R.plots.filter(x => x.kind === 'usurp')) for (const mb of Reign.councilors(pl.ci)) { if (!mb.boughtBy && Math.random() < 0.5) { mb.boughtBy = pl.fam; mb.aff = Math.max(-100, (mb.aff || 0) - 25); break; } }
    }
  },
  npcCoup(pl, f) {
    const c = G.civs[pl.ci], king = c.rulerId !== null ? People.get(c.rulerId) : null, h0 = Families.head(f), head = h0 && h0 !== king ? h0 : Families.adults(f).find(p => p !== king) || null;
    const share = pl.bought.length / Math.max(1, this.circlePeople(pl.ci).length);
    const ok = head && Math.random() < U.clamp(0.4 + share * 0.45 - c.garrison / 80 + (typeof Personas !== 'undefined' ? Personas.coupMod(c.id) : 0) + (typeof Mercs !== 'undefined' ? Mercs.coupBonus(pl.fam) : 0), 0.1, 0.9);
    const old = c.rulerName;
    if (ok) {
      if (king && king.alive) People.die(king, 'assassinado num golpe de estado');
      for (const p of People.living()) if (p.alive && p.rank === 'ruler' && p.civ === pl.ci && p !== head) p.rank = 'knight';
      Succession.seat(c, head, 'ruler'); f.loyalty = 90; c.happy = Math.max(0, c.happy - 10);
      Heraldry.apply();
      for (const id of pl.bought) { const p = G.people[id]; if (p) delete p.bribed; }
      UI.msg(`🗡️👑 Golpe em ${CIV_DEFS[pl.ci].short}! A ${Families.name(f)} comprou o conselho e o general: ${old} foi morto e ${c.rulerName} tomou o trono.`, 'gold', true);
      Diplo.chronicle(`🗡️ Golpe de estado em ${CIV_DEFS[pl.ci].name}: a ${Families.name(f)} matou ${old} e ${c.rulerName} subiu ao trono.`, true);
    } else {
      if (head) People.die(head, 'executado por traição');
      f.loyalty = 40; f.wealth = Math.round(f.wealth * 0.3);
      if (pl.known || Math.random() < 0.3) UI.msg(`⛓️ O golpe da ${Families.name(f)} em ${CIV_DEFS[pl.ci].short} fracassou: o chefe da família foi executado.`, '', true);
      Diplo.chronicle(`⛓️ ${old} esmagou o golpe da ${Families.name(f)} em ${CIV_DEFS[pl.ci].name}.`, true);
    }
    this.log(ok ? `👑 A ${Families.name(f)} tomou o trono de ${CIV_DEFS[pl.ci].short}.` : `⛓️ O golpe da ${Families.name(f)} em ${CIV_DEFS[pl.ci].short} fracassou.`);
  },
  // o golpe contra você: soldados comprados atacam onde você estiver; a guarda não ajuda
  coupStrike(pl) {
    const m = Reign.main(), p = G.people[pl.pid], f = Families.get(pl.fam);
    if (!m || !p || !p.alive) return;
    if (G.place || G.dungeon || War.isBattle() || G.siege) { G.coupWait = pl; return; }
    const boughtN = Reign.councilors(m.id).filter(mb => mb.boughtBy === pl.fam).length;
    const n = 4 + boughtN + Math.min(4, Math.floor(((f && f.wealth) || 0) / 400));
    G.coup = { ci: m.id, pid: p.id, fam: pl.fam, t: 150 };
    const a0 = Math.random() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k - n / 2) * 0.35, s = freeSpotNear(P.x + Math.cos(a) * 7 * TILE, P.y + Math.sin(a) * 6 * TILE, 3 * TILE);
      const g = Game.spawn('guard', s.x, s.y, { civ: m.id, leash: 60, tag: 'coup' }); g.angry = true; g.target = P; g.aggroOv = 40; g.maxHp = g.hp = Math.round(g.maxHp * 1.3);
    }
    UI.banner('🗡️ Golpe de estado!');
    UI.msg(`🗡️ ${People.full(p)}${f ? ` e a ${Families.name(f)}` : ''} compraram o seu conselho: ${n} soldados traidores atacam você e a guarda não vem ajudar! Lute pela sua vida e pela coroa.`, 'bad', true);
    Reign.chron && Reign.chron(`🗡️ Golpe de estado de ${People.full(p)}.`);
  },
  coupUpdate(dt) {
    if (G.coupWait && !G.place && !G.dungeon && !War.isBattle() && !G.siege && G.state === 'play') { const pl = G.coupWait; G.coupWait = null; this.coupStrike(pl); }
    const C = G.coup; if (!C) return;
    C.t -= dt;
    const alive = G.ents.filter(e => !e.dead && e.tag === 'coup');
    if (alive.length && C.t > 0) return;
    for (const e of alive) e.dead = true;
    G.coup = null;
    const p = G.people[C.pid], f = Families.get(C.fam), c = G.civs[C.ci];
    if (!c || c.ruler !== 'player') return;
    if (f) { f.loyalty = 55; f.wealth = Math.round(f.wealth * 0.2); for (const q of Families.adults(f)) { q.home = { type: 'wild' }; People.addAff(q, -40); } }
    if (p && p.alive) p.jail = G.day + 12;
    for (const mb of Reign.councilors(C.ci)) if (mb.boughtBy === C.fam) { delete mb.boughtBy; mb.aff = Math.min(mb.aff || 0, -10); }
    UI.banner('⚔️ O golpe foi esmagado!');
    UI.msg(`⚔️ Você venceu os traidores! ${p ? People.full(p) : 'O chefe do golpe'} foi preso e a ${f ? Families.name(f) : 'família'} foi expulsa do reino. Os conselheiros que se venderam estão de olho baixo.`, 'gold', true);
    Court.addFame(15); this.log(`⚔️ Você esmagou o golpe da ${f ? Families.name(f) : 'família'}.`);
    Diplo.chronicle(`⚔️ ${G.name} ${G.surname || ''} esmagou um golpe de estado em ${CIV_DEFS[C.ci].name}.`, true);
  },

  // ---------------------------------------------------------------- ações do jogador nas vilas
  donate(vi, n) {
    const v = World.villages[vi]; if (!v || P.gold < n) { UI.msg(`Você precisa de ${n} 🪙.`, 'bad'); return; }
    P.gold -= n; v.prosper = (v.prosper || 0) + n / 200;
    const m0 = UI.msg; UI.msg = () => {}; try { for (const r of People.residents(vi)) People.addAff(r, 1); } finally { UI.msg = m0; }
    this.addDeed(vi, 'player', n / 25, `Você doou ${n} 🪙 para as obras de ${v.name}`); Sound.play('coin');
  },
  party(vi) {
    const v = World.villages[vi]; if (!v) return; if (P.gold < 150) { UI.msg('A festa custa 150 🪙.', 'bad'); return; }
    if (v.partyDay === G.day) { UI.msg('Já houve festa este mês.', 'bad'); return; }
    P.gold -= 150; v.partyDay = G.day;
    const m0 = UI.msg; UI.msg = () => {}; try { for (const r of People.residents(vi)) People.addAff(r, 3); } finally { UI.msg = m0; }
    this.addDeed(vi, 'player', 5, `🎉 Você deu uma festa em ${v.name}: música, comida e vinho para todos`);
  },

  // ---------------------------------------------------------------- a página de política
  villageCard(vi) {
    const v = World.villages[vi], E = Society.E(vi), C = Society.candidates(vi), res = Society.votes(vi), tot = Object.values(res).reduce((a, n) => a + n, 0) || 1;
    const chief = v.lord === 'player' ? 'Você' : v.chief !== undefined && G.people[v.chief] ? People.full(G.people[v.chief]) : '—';
    const rows = [...(E.me || v.lord === 'player' ? ['player'] : []), ...C.map(p => p.id)].map(who => {
      const sc = this.score(vi, who), nm = who === 'player' ? 'Você' : People.full(G.people[who]), pct = Math.round((res[who] || 0) / tot * 100);
      return `<div class="pol-c ${who === 'player' ? 'me' : ''}"><b>${UI.esc(nm)}</b><span class="pol-sc"><i title="Feitos pela vila">🏗️ ${sc.d}</i><i title="Relacionamento com os moradores">💞 ${sc.r}</i><i title="Fama">⭐ ${sc.f}</i></span>
        <span class="pol-bar"><i style="width:${pct}%"></i></span><small>${pct}% dos votos${who !== 'player' && E.support === who ? ' · você apoia' : ''}</small>
        ${who !== 'player' && E.support !== who && !(E.me || v.lord === 'player') ? `<button data-act="pol" data-op="support" data-v="${vi}" data-p="${who}">Apoiar</button>` : ''}</div>`;
    }).join('');
    const running = E.me || v.lord === 'player';
    const tie = E.tie ? `<div class="pol-tie"><b>⚖️ Empate: ${E.tie.by === 'rei' ? 'como rei' : 'como governador anterior'}, você decide quem governa</b><small>Se não decidir até ${Calendar.short(E.tie.day + 1)}, o conselho da vila escolhe.</small>
      <div class="act-row">${E.tie.ids.map(k => `<button class="primary" data-act="pol" data-op="tie" data-v="${vi}" data-p="${k}">${k === 'player' ? 'Eu mesmo' : UI.esc(People.full(G.people[+k]))} (${E.tie.res[k]} votos)</button>`).join('')}</div></div>` : '';
    return `<div class="card pol-v">${tie}<div class="sec">🏘️ ${UI.esc(v.name)} <span>${v.free ? 'vila livre' : CIV_DEFS[v.civ].short} · eleição em ${Calendar.short(E.next)}</span></div>
      <p class="dt-desc">Governador: <b>${UI.esc(chief)}</b>${v.lord === 'player' ? ' (você concorre à reeleição)' : ''} · mandato de ${POL_TERM} meses · anciãos: ${Society.elders(vi).map(p => UI.esc(p.name)).join(', ') || '—'}</p>
      <div class="pol-cands">${rows || `<p class="muted">Ninguém se inscreveu ainda — os moradores se inscrevem a partir de ${Calendar.short(Math.max(G.day, E.next - 3))}.</p>`}</div>
      <div class="act-row">${!running ? `<button class="primary" data-act="pol" data-op="run" data-v="${vi}" ${P.gold >= 50 ? '' : 'disabled'}>🗳️ Candidatar-se (50 🪙)</button>` : `<button data-act="pol" data-op="rally" data-v="${vi}" ${P.gold >= 40 ? '' : 'disabled'}>📣 Comício (40 🪙)</button>`}
        <button data-act="pol" data-op="donate" data-v="${vi}" ${P.gold >= 100 ? '' : 'disabled'} title="Doar 100 🪙 às obras da vila">🏗️ Doar 100 🪙</button><button data-act="pol" data-op="party" data-v="${vi}" ${P.gold >= 150 && v.partyDay !== G.day ? '' : 'disabled'}>🎉 Festa (150 🪙)</button></div></div>`;
  },
  // as famílias que podem tramar contra o seu trono (Reinado → Conselho, dentro do quadro dos complôs)
  throneCard() {
    if (typeof Reign === 'undefined' || !Reign.isKing()) return '';
    const m = Reign.main(), fams = Object.values(Families.F()).filter(f => !f.player && f.civ === m.id && Families.adults(f).length).sort((a, b) => a.loyalty - b.loyalty).slice(0, 4);
    const R = Reign.R(), bought = Reign.councilors(m.id).filter(mb => mb.boughtBy !== undefined && R.plots.some(x => x.found && x.fam === mb.boughtBy));
    return `<div class="pol-throne"><small class="muted">Quem pode tramar (famílias com pouca lealdade e dinheiro compram o conselho e mandam traidores; os complôs não descobertos atacam em 2 meses):</small>
      <div class="rn-fams">${fams.map(f => `<span>${Families.armsSvg(f, 14)} ${UI.esc(Families.name(f))} · lealdade <b class="${f.loyalty < 25 ? 'bad' : f.loyalty > 60 ? 'ok' : ''}">${Math.round(f.loyalty)}</b> · ${Math.round(f.wealth)} 🪙</span>`).join('') || '<span>ninguém</span>'}</div>
      ${bought.length ? `<p class="bad">🤫 Conselheiros comprados pelos golpistas: ${bought.map(mb => UI.esc(mb.name)).join(', ')}.</p>` : ''}</div>`;
  },
  // ---------------------------------------------------------------- financiar, desistir e retirar o apoio
  // financiar a campanha de um morador: cada 100 🪙 dá +5 de força a ele em todos os votos (até 3 vezes por eleição)
  FUND: 100, FUND_MAX: 3,
  funds(vi) { const E = Society.E(vi); return E.fund || (E.fund = {}); },
  fundN(vi, pid) { return Math.round((this.funds(vi)[pid] || 0) / this.FUND); },
  fund(vi, pid) {
    const v = World.villages[vi], p = G.people[pid], F = this.funds(vi);
    if (!v || !p || !Society.E(vi).reg.includes(pid)) return;
    if (this.fundN(vi, pid) >= this.FUND_MAX) { UI.msg(`💰 Você já financiou ${p.name} ${this.FUND_MAX} vezes nesta eleição.`, 'bad'); return; }
    if (P.gold < this.FUND) { UI.msg(`💰 Financiar a campanha custa ${this.FUND} 🪙.`, 'bad'); return; }
    P.gold -= this.FUND; F[pid] = (F[pid] || 0) + this.FUND; p.purse = People.purse(p) + this.FUND / 2; People.addAff(p, 4); Sound.play('coin');
    UI.msg(`💰 Você financiou a campanha de ${p.name} em ${v.name}: cartazes, comida e vinho para os eleitores.`, 'gold');
  },
  quit(vi) {
    const E = Society.E(vi), v = World.villages[vi]; if (!v || !E.me || v.lord === 'player') return;
    E.me = false; E.push = 0; UI.msg(`🗳️ Você retirou a candidatura em ${v.name} (a inscrição não é devolvida).`);
  },
  unsupport(vi) { const E = Society.E(vi); if (E.support === null) return; const p = G.people[E.support]; E.support = null; UI.msg(`🤝 Você retirou o apoio a ${p ? p.name : '?'} em ${World.villages[vi].name}.`); },
  // por que você não pode se candidatar (null: pode)
  runErr(vi) {
    const v = World.villages[vi], E = Society.E(vi);
    if (!v || v.lord === 'player' || E.me) return null;
    if (!v.free && G.civs[v.civ] && G.civs[v.civ].ruler === 'player') return 'É do seu reino: o rei não disputa a eleição das próprias vilas.';
    const e = typeof Patente !== 'undefined' ? Patente.govErr(vi) : null; if (e) return e;
    if (P.gold < 50) return `A inscrição custa 50 🪙 (faltam ${50 - Math.floor(P.gold)}).`;
    return null;
  },

  // ---------------------------------------------------------------- a página de política (Sociedade → Política)
  // quatro páginas: Resumo (as suas campanhas e o calendário), Vilas (por reino: a lista e a vila escolhida),
  // Tronos (cada rei e o círculo dele) e Notícias
  TABS: [['resumo', '🗳️', 'Resumo'], ['vilas', '🏘️', 'Vilas e eleições'], ['tronos', '👑', 'Tronos'], ['log', '📒', 'Notícias']],
  vils() { return World.villages.map((v, vi) => ({ v, vi })).filter(x => x.v && !x.v.ruin); },
  realmOf(v) { return v.free || !G.civs[v.civ] ? 'free' : v.civ; },
  when(vi) { const n = Society.E(vi).next - G.day; return n <= 0 ? 'este mês' : n === 1 ? 'no mês que vem' : `em ${n} meses`; },
  // as marcas da vila: empate, você governa, você concorre, você apoia, você financia
  marks(vi) {
    const v = World.villages[vi], E = Society.E(vi), out = [];
    if (E.tie) out.push('<em class="pol-m tie" title="Empate: você decide">⚖️</em>');
    if (v.lord === 'player') out.push('<em class="pol-m gov" title="Você governa">👑</em>');
    else if (E.me) out.push('<em class="pol-m me" title="Você é candidato">🗳️</em>');
    if (E.support !== null && E.support !== undefined) out.push('<em class="pol-m sup" title="Você apoia um candidato">🤝</em>');
    if (E.fund && Object.keys(E.fund).length) out.push('<em class="pol-m fund" title="Você financia uma campanha">💰</em>');
    return out.join('');
  },
  mine(vi) { const v = World.villages[vi], E = Society.E(vi); return !!(E.tie || v.lord === 'player' || E.me || (E.support !== null && E.support !== undefined) || (E.fund && Object.keys(E.fund).length)); },
  nav(t, extra) { return `data-act="polNav" data-t="${t}"${extra || ''}`; },
  page() {
    const S = UI.sel, tab = this.TABS.find(t => t[0] === S.polTab) ? S.polTab : 'resumo';
    const ties = this.ties().length, nav = `<div class="pol-nav">${this.TABS.map(([k, ic, l]) => `<button class="tab ${k === tab ? 'on' : ''}" ${this.nav(k)}>${ic} ${l}${k === 'resumo' && ties ? ' <span class="badge">!</span>' : ''}</button>`).join('')}
      <span class="pol-me">${typeof Patente !== 'undefined' && Patente.held().length ? `🎖️ ${Patente.held().slice(0, 2).map(x => UI.esc(Patente.label(x.ci))).join(' · ')}` : '🎖️ sem patente'} · <b>${Math.floor(P.gold).toLocaleString('pt-BR')} 🪙</b></span></div>`;
    const body = tab === 'vilas' ? this.pageVils() : tab === 'tronos' ? this.pageThrones() : tab === 'log' ? this.pageLog() : this.pageSummary();
    return `<div class="card pol-app" data-t="${tab}">${nav}<div class="pol-body">${body}</div></div>`;
  },
  // a sua posição na eleição de uma vila: "2º de 3 · 34%"
  standing(vi, who) {
    const res = Society.votes(vi), ids = Object.keys(res).sort((a, b) => res[b] - res[a]), tot = ids.reduce((a, k) => a + res[k], 0) || 1, i = ids.indexOf(String(who));
    return i < 0 ? '' : `${i + 1}º de ${ids.length} · ${Math.round(res[ids[i]] / tot * 100)}%`;
  },
  pageSummary() {
    const L = this.vils(), esc = UI.esc;
    const mine = L.filter(x => this.mine(x.vi)).sort((a, b) => (Society.E(b.vi).tie ? 1 : 0) - (Society.E(a.vi).tie ? 1 : 0) || Society.E(a.vi).next - Society.E(b.vi).next);
    const camp = mine.map(({ v, vi }) => {
      const E = Society.E(vi), sup = E.support !== null && E.support !== undefined ? G.people[E.support] : null, parts = [];
      if (E.tie) parts.push(`<b class="gold">⚖️ Empate: você decide quem governa</b>`);
      if (v.lord === 'player') parts.push(`👑 reeleição · você: ${this.standing(vi, 'player')}`);
      else if (E.me) parts.push(`🗳️ candidato · você: ${this.standing(vi, 'player')}`);
      if (sup) parts.push(`🤝 apoia ${esc(sup.name)} (${this.standing(vi, sup.id)})`);
      const fd = Object.entries(E.fund || {}).filter(([id]) => G.people[id]).map(([id, n]) => `💰 ${esc(G.people[id].name)} ${n} 🪙`); if (fd.length) parts.push(fd.join(' · '));
      return `<div class="pol-row ${E.tie ? 'tie' : ''}"><span class="pol-ri">${this.realmOf(v) === 'free' ? '🏳️' : Heraldry.armsSvg(v.civ, 20)}</span><span class="pol-rt"><b>${esc(v.name)}</b><small>${parts.join(' · ')}</small><small>Eleição em ${Calendar.short(E.next)} (${this.when(vi)})</small></span>
        <button ${this.nav('vilas', ` data-v="${vi}"`)}>${E.tie ? 'Decidir' : 'Abrir'} ▸</button></div>`;
    }).join('');
    const can = L.filter(x => { const v = x.v, E = Society.E(x.vi); return v.lord !== 'player' && !E.me && !(!v.free && G.civs[v.civ] && G.civs[v.civ].ruler === 'player') && !(typeof Patente !== 'undefined' && Patente.govErr(x.vi)); }).length;
    const next = L.slice().sort((a, b) => Society.E(a.vi).next - Society.E(b.vi).next).map(({ v, vi }) => {
      const E = Society.E(vi), n = (E.reg || []).length, open = E.next - G.day <= 3;
      return `<button class="pol-nx" ${this.nav('vilas', ` data-v="${vi}"`)}><span class="pol-d">${Calendar.short(E.next).replace(/ · ano \d+$/, '')}</span><b>${esc(v.name)}</b><small>${v.free ? 'livre' : esc(CIV_DEFS[v.civ].short)}</small><small class="pol-n">${open ? `${n} inscrito${n === 1 ? '' : 's'}` : 'inscrições fechadas'}</small>${this.marks(vi)}</button>`;
    }).join('');
    const how = [
      ['🗳️', 'Candidatar-se', `50 🪙, a qualquer hora antes da eleição. Nas vilas de um reino é preciso ser no mínimo ${typeof Patente !== 'undefined' ? Patente.name(PT_GOV, P.sex) : 'Marquês'} dele; nas vilas livres, qualquer um. O rei não disputa as vilas do próprio reino.`],
      ['📊', 'Os votos', 'Contam 🏗️ os feitos pela vila (obras, doações, festas, investimentos, bandidos), ⭐ a fama e 💞 o que cada morador acha de cada candidato. Os anciãos votam com peso 3 e candidato não vota.'],
      ['📣', 'Campanha', 'Comício (40 🪙): +4 de força e +2 de amizade com toda a vila. Doar às obras e dar festas aumentam os seus feitos.'],
      ['🤝', 'Apoiar e financiar', `Quem gosta de você segue o seu apoio; se o apoiado vencer, vira seu aliado (+25 de amizade). Financiar (${this.FUND} 🪙, até ${this.FUND_MAX} vezes) dá mais força à campanha dele.`],
      ['⚖️', 'Mandato e empate', `O mandato dura ${POL_TERM} meses e quem governa também precisa se reeleger. No empate, o rei decide (numa vila livre, o governador anterior ou o ancião).`],
    ].map(([ic, t, d]) => `<div class="pol-how"><i>${ic}</i><span><b>${t}</b><small>${d}</small></span></div>`).join('');
    return `<div class="pol-sum">
      <section class="pol-box"><div class="pol-h">🗳️ As suas campanhas <span>${mine.length}</span></div><div class="pol-scr kscroll" data-scroll="polcamp">${camp || `<p class="muted">Você não está em nenhuma eleição. Em <b>🏘️ Vilas e eleições</b>, escolha um reino e uma vila para se candidatar, apoiar ou financiar alguém.</p>`}</div>
        <div class="pol-foot">Você pode concorrer em <b>${can}</b> vila${can === 1 ? '' : 's'}${can ? '' : ' (suba de patente num reino ou tente uma vila livre)'}.</div></section>
      <section class="pol-box"><div class="pol-h">📅 Próximas eleições <span>${L.length} vilas</span></div><div class="pol-scr kscroll" data-scroll="polnext">${next}</div></section>
      <section class="pol-box"><div class="pol-h">📜 Como funciona</div><div class="pol-scr kscroll">${how}</div></section></div>`;
  },
  // ---------------------------------------------------------------- vilas: os reinos no alto, a lista à esquerda e a vila escolhida à direita
  pageVils() {
    const S = UI.sel, L = this.vils(), esc = UI.esc;
    const realms = [...new Set(L.map(x => this.realmOf(x.v)))].sort((a, b) => a === 'free' ? 1 : b === 'free' ? -1 : (G.civs[b].ruler === 'player') - (G.civs[a].ruler === 'player') || a - b);
    if (!realms.includes(S.polCiv)) {
      const tx = Math.floor(P.x / TILE), ty = Math.floor(P.y / TILE), here = World.inb(tx, ty) ? World.terr[World.idx(tx, ty)] : -1;
      S.polCiv = realms.includes(here) ? here : realms[0];
    }
    const chips = realms.map(r => {
      const n = L.filter(x => this.realmOf(x.v) === r), m = n.some(x => this.mine(x.vi));
      return `<button class="pol-chip ${r === S.polCiv ? 'on' : ''}" ${this.nav('vilas', ` data-c="${r}"`)}>${r === 'free' ? '🏳️ Vilas livres' : `${Heraldry.armsSvg(r, 16)} ${esc(CIV_DEFS[r].short)}${G.civs[r].ruler === 'player' ? ' <small>seu reino</small>' : ''}`} <small>${n.length}</small>${m ? '<em class="pol-dot"></em>' : ''}</button>`;
    }).join('');
    const here = L.filter(x => this.realmOf(x.v) === S.polCiv).sort((a, b) => (this.mine(b.vi) ? 1 : 0) - (this.mine(a.vi) ? 1 : 0) || Society.E(a.vi).next - Society.E(b.vi).next);
    if (!here.some(x => x.vi === S.polV)) S.polV = here.length ? here[0].vi : undefined;
    const list = here.map(({ v, vi }) => {
      const E = Society.E(vi), gov = v.lord === 'player' ? 'você' : v.chief !== undefined && G.people[v.chief] ? G.people[v.chief].name : 'ninguém';
      return `<button class="pol-vr ${vi === S.polV ? 'on' : ''}" ${this.nav('vilas', ` data-v="${vi}"`)}><span><b>${esc(v.name)}</b>${this.marks(vi)}</span><small>👤 ${esc(gov)} · 📅 ${Calendar.short(E.next).replace(/ · ano \d+$/, '')} (${this.when(vi)})</small></button>`;
    }).join('');
    let side = '';
    if (S.polCiv !== 'free') {
      const c = G.civs[S.polCiv], pt = typeof Patente !== 'undefined' ? Patente.mine(S.polCiv) : -1;
      side = c.ruler === 'player' ? '<small class="pol-rn">👑 Seu reino: você não concorre aqui, mas desempata as eleições e pode apoiar quem quiser.</small>'
        : `<small class="pol-rn">${pt >= PT_GOV ? `🎖️ Você é ${esc(Patente.myName(S.polCiv))}: pode concorrer em todas.` : `🎖️ Para concorrer aqui: ${typeof Patente !== 'undefined' ? Patente.name(PT_GOV, P.sex) : 'Marquês'} de ${esc(CIV_DEFS[S.polCiv].short)}${pt >= 0 ? ` (hoje: ${esc(Patente.myName(S.polCiv))})` : ''}.`}</small>`;
    } else side = '<small class="pol-rn">🏳️ Vilas sem rei: qualquer um pode concorrer.</small>';
    return `<div class="pol-chips">${chips}</div>
      <div class="pol-vils"><aside class="pol-vl">${side}<div class="kscroll pol-vls" data-scroll="polvl">${list || '<p class="muted">Nenhuma vila.</p>'}</div></aside>
      ${S.polV !== undefined ? this.detail(S.polV) : '<div class="pol-vd"><p class="muted">Escolha uma vila.</p></div>'}</div>`;
  },
  // a vila escolhida: governo, calendário, os candidatos (com o que você pode fazer por cada um) e as suas ações
  detail(vi) {
    const v = World.villages[vi], E = Society.E(vi), esc = UI.esc, C = Society.candidates(vi), res = Society.votes(vi), tot = Object.values(res).reduce((a, n) => a + n, 0) || 1;
    const gov = v.lord === 'player' ? 'Você' : v.chief !== undefined && G.people[v.chief] ? People.full(G.people[v.chief]) : 'ninguém';
    const open = E.next - G.day <= 3, mineGov = v.lord === 'player', own = !v.free && G.civs[v.civ] && G.civs[v.civ].ruler === 'player';
    const elders = Society.elders(vi).map(p => esc(p.name)).join(', ') || '—';
    const ids = [...(E.me || mineGov ? ['player'] : []), ...C.map(p => String(p.id))].sort((a, b) => (res[b] || 0) - (res[a] || 0));
    const lead = ids.length && res[ids[0]] > 0 ? ids[0] : null;
    const cards = ids.map(who => {
      const me = who === 'player', p = me ? null : G.people[+who], sc = this.score(vi, me ? 'player' : p.id), pct = Math.round((res[who] || 0) / tot * 100);
      const sup = !me && E.support === p.id, fn = me ? 0 : this.fundN(vi, p.id);
      const sub = me ? (mineGov ? 'governador · tenta a reeleição' : 'candidato') : `${People.title(p)} · ${p.age} anos${v.chief === p.id && !/^Governador/.test(People.title(p)) ? ' · governador' : ''}${p.aff ? ` · amizade ${Math.round(p.aff)}` : ''}`;
      let acts = '';
      if (me && !mineGov) acts = `<button data-act="pol" data-op="rally" data-v="${vi}" ${P.gold >= 40 ? '' : 'disabled'}>📣 Comício <small>40 🪙</small></button><button class="ghost" data-act="pol" data-op="quit" data-v="${vi}">Desistir</button>`;
      else if (me) acts = '<small class="muted">O comício fica na página da vila.</small>';
      else if (!mineGov) acts = `${sup ? `<button class="on" data-act="pol" data-op="unsupport" data-v="${vi}">✖ Retirar apoio</button>` : `<button data-act="pol" data-op="support" data-v="${vi}" data-p="${p.id}" ${E.me ? 'disabled title="Você também é candidato"' : ''}>🤝 Apoiar</button>`}
        <button data-act="pol" data-op="fund" data-v="${vi}" data-p="${p.id}" ${!E.me && P.gold >= this.FUND && fn < this.FUND_MAX ? '' : 'disabled'}>💰 Financiar <small>${this.FUND} 🪙</small></button>`;
      return `<div class="pol-cd ${me ? 'me' : ''} ${sup ? 'sup' : ''}">
        <div class="pol-ct"><b>${me ? 'Você' : esc(People.full(p))}</b>${me ? '' : `<button class="pol-talk" data-act="tk" data-op="open" data-id="${p.id}" title="Conversar">💬</button>`}${who === lead ? '<em class="pol-lead">👑 na frente</em>' : ''}${sup ? '<em class="pol-tag">🤝 seu apoio</em>' : ''}${fn ? `<em class="pol-tag">💰 ×${fn}</em>` : ''}</div>
        <small>${esc(sub)}</small>
        <div class="pol-chs"><span title="Feitos pela vila">🏗️ <b>${sc.d}</b></span><span title="Fama">⭐ <b>${sc.f}</b></span><span title="O que os moradores acham">💞 <b>${sc.r}</b></span></div>
        <div class="pol-vote"><span class="pol-bar"><i style="width:${pct}%"></i></span><b>${pct}%</b><small>${res[who] || 0} votos</small></div>
        <div class="pol-ca">${acts}</div></div>`;
    }).join('');
    const tie = E.tie ? `<div class="pol-tie"><b>⚖️ Empate: ${E.tie.by === 'rei' ? 'como rei' : 'como governador anterior'}, você decide quem governa</b><small>Se não decidir até ${Calendar.short(E.tie.day + 1)}, o conselho da vila escolhe.</small>
      <div class="act-row">${E.tie.ids.map(k => `<button class="primary" data-act="pol" data-op="tie" data-v="${vi}" data-p="${k}">${k === 'player' ? 'Eu mesmo' : esc(People.full(G.people[+k]))} (${E.tie.res[k]} votos)</button>`).join('')}</div></div>` : '';
    const err = this.runErr(vi);
    let bar;
    if (mineGov) bar = `<span class="pol-why">👑 Você governa ${esc(v.name)} e concorre à reeleição sem precisar se inscrever.</span><button class="primary" data-act="polGo" data-v="${vi}">🏘️ Abrir a página da vila</button>`;
    else bar = `${E.me ? `<span class="pol-why ok">🗳️ Você é candidato · ${this.standing(vi, 'player')}</span>` : `<button class="primary" data-act="pol" data-op="run" data-v="${vi}" ${err ? 'disabled' : ''}>🗳️ Candidatar-se <small>50 🪙</small></button>${err ? `<span class="pol-why bad">${esc(err)}</span>` : ''}`}
      <button data-act="pol" data-op="donate" data-v="${vi}" ${P.gold >= 100 ? '' : 'disabled'} title="+4 feitos e +1 de amizade com todos">🏗️ Doar às obras <small>100 🪙</small></button><button data-act="pol" data-op="party" data-v="${vi}" ${P.gold >= 150 && v.partyDay !== G.day ? '' : 'disabled'} title="${v.partyDay === G.day ? 'Já houve festa este mês' : '+5 feitos e +3 de amizade com todos'}">🎉 Festa <small>150 🪙</small></button>`;
    const regTxt = open ? `abertas até ${Calendar.short(E.next)}` : `os moradores se inscrevem a partir de ${Calendar.short(E.next - 3)}`;
    return `<div class="pol-vd">${tie}
      <div class="pol-vh"><span class="pol-ri">${v.free ? '🏳️' : Heraldry.armsSvg(v.civ, 30)}</span><span class="pol-vn"><b>${esc(v.name)}</b><small>${v.free ? 'Vila livre' : esc(CIV_DEFS[v.civ].name)}${own ? ' · seu reino' : ''} · ${People.residents(vi).length} moradores</small></span>
        <span class="pol-kv"><small>Governador</small><b>${esc(gov)}</b></span><span class="pol-kv"><small>Eleição</small><b>${Calendar.short(E.next)}</b><small>${this.when(vi)} · mandato de ${POL_TERM} meses</small></span><span class="pol-kv"><small>Anciãos (voto ×3)</small><b>${elders}</b></span></div>
      <div class="pol-h">🗳️ Candidatos <span>inscrições: ${regTxt}</span></div>
      <div class="pol-cds kscroll" data-scroll="polcd">${cards || `<p class="muted">Ninguém se inscreveu ainda. ${open ? '' : `Os moradores se inscrevem nos 3 meses antes da eleição (a partir de ${Calendar.short(E.next - 3)}); `}você pode se inscrever já.</p>`}</div>
      <div class="pol-act">${bar}</div></div>`;
  },
  // ---------------------------------------------------------------- tronos
  pageThrones() {
    const esc = UI.esc, S = this.S();
    const cards = G.civs.filter(c => c && !c.dead).map(c => {
      const pt = typeof Patente !== 'undefined' && Patente.mine(c.id) >= 0 ? Patente.label(c.id) : 'sem patente';
      const head = `<div class="pol-th"><span class="pol-ri">${Heraldry.armsSvg(c.id, 26)}</span><span><b>${esc(CIV_DEFS[c.id].name)}</b><small>${c.anarchy ? 'trono vago' : `${esc(c.rulerName || '—')}`}${c.ruler === 'player' ? ' · <b class="ok">você</b>' : ''}</small></span><em>🎖️ ${esc(pt)}</em></div>`;
      if (c.ruler === 'player') return `<div class="pol-tc mine">${head}<p class="dt-desc">Você reina aqui. As famílias com pouca lealdade e muito ouro podem comprar o seu conselho: os complôs ficam em Reinado → Conselho.</p></div>`;
      if (c.anarchy) return `<div class="pol-tc">${head}<p class="dt-desc">O reino está em anarquia: a nobreza ainda não pôs ninguém no trono.</p></div>`;
      const L = this.circlePeople(c.id), b = this.bought(c.id), plot = S.plots.find(x => x.ci === c.id && x.known);
      const seats = L.map(x => `<div class="pol-seat ${x.p.bribed === 'player' ? 'ok' : ''}"><i>${KING_CIRCLE[x.seat][2]}</i><span><b>${esc(x.p.name)}</b><small>${KING_CIRCLE[x.seat][x.p.sex === 'f' ? 1 : 0]}</small></span><small>${x.p.bribed === 'player' ? '✓ comprado' : `${this.bribeCost(x.p)} 🪙 · ${Math.round(this.bribeChance(x.p) * 100)}%`}</small></div>`).join('');
      return `<div class="pol-tc">${head}<div class="pol-seats">${seats}</div>
        <div class="pol-vote"><span class="pol-bar gold"><i style="width:${L.length ? Math.round(b / L.length * 100) : 0}%"></i></span><b>${b}/${L.length}</b><small>${b === L.length && b ? '<b class="ok">ninguém protege o rei</b>' : 'comprados'}</small></div>
        ${plot ? `<small class="bad">🗡️ A ${esc(Families.name(Families.get(plot.fam)) || '')} trama um golpe aqui.</small>` : ''}</div>`;
    }).join('');
    return `<div class="pol-thr"><p class="pol-intro">👑 A coroa passa de pai para filho, a não ser que alguém a tome: <b>mate o rei</b> na guerra ou na sala do trono, ou <b>compre o círculo dele</b> (os quatro cargos da corte; fale com eles no castelo) e ninguém vai protegê-lo. Sem herdeiro, a nobreza escolhe o novo rei entre os ${typeof Patente !== 'undefined' ? Patente.name(PT_THRONE, P.sex) : 'Duque'}s com boa relação com o reino.</p>
      <div class="pol-tcs kscroll" data-scroll="polthr">${cards}</div></div>`;
  },
  pageLog() {
    const L = this.S().log;
    return `<div class="pol-log kscroll" data-scroll="pollog">${L.map(l => `<div class="pol-li"><small>${Calendar.short(l.day)}</small><span>${UI.esc(l.t)}</span></div>`).join('') || '<p class="muted">Nada aconteceu na política ainda.</p>'}</div>`;
  },
};

// ------------------------------------------------------------------ ganchos
{
  // eleições: mandato de 5 meses, voto por feitos, relacionamento e fama; o governador também se reelege
  // só concorre quem se inscreveu (o governador costuma tentar a reeleição); sem ninguém, o conselho indica alguém
  Society.candidates = function (vi) {
    const E = this.E(vi), ok = p => p && p.alive && p.home.type === 'village' && p.home.idx === vi && !p.capanga && p.spouse !== 'player';
    E.reg = (E.reg || []).filter(id => ok(G.people[id]));
    E.cand = E.reg.slice(); return E.reg.map(id => G.people[id]);
  };
  Society.votes = function (vi) {
    const v = World.villages[vi], E = this.E(vi), C = this.candidates(vi), elders = this.elders(vi), res = {}, me = E.me || v.lord === 'player';
    for (const c of C) res[c.id] = 0; if (me) res.player = 0;
    // financiar a campanha de um morador: +5 de força por 100 🪙
    const base = {}, F = E.fund || {}; for (const c of C) base[c.id] = Politics.deeds(vi, c.id) * 0.6 + Politics.fame(c.id) * 0.4 + (F[c.id] || 0) / 20; if (me) base.player = Politics.deeds(vi, 'player') * 0.6 + Politics.fame('player') * 0.4 + E.push;
    const cands = new Set(C.map(c => c.id));
    for (const r of People.residents(vi).filter(p => p.age >= 16 && !cands.has(p.id))) { // candidato não vota (nem em si mesmo)
      const w = elders.includes(r) ? 3 : 1; let best = null, bs = -1e9;
      for (const who of Object.keys(res)) {
        const s = base[who] + Politics.likes(r, who === 'player' ? 'player' : +who) * 0.8 + (who !== 'player' && E.support === +who ? (r.aff || 0) * 0.25 : 0) + U.hash2(r.id, who === 'player' ? 999 : +who, G.day) * 18;
        if (s > bs) { bs = s; best = who; }
      }
      if (best !== null) res[best] += w;
    }
    return res;
  };
  Society.election = function (vi) {
    const v = World.villages[vi], E = this.E(vi); if (!v) return;
    E.next = G.day + POL_TERM;
    if (v.ruin >= 3 && !People.residents(vi).length) return;
    const wasMe = v.lord === 'player'; if (wasMe) E.me = true;
    if (!v.free && G.civs[v.civ] && G.civs[v.civ].ruler === 'player') E.me = false; // o rei não concorre contra si mesmo
    Politics.registerTick(vi, true);
    const res = this.votes(vi), ids = Object.keys(res); if (!ids.length) { E.me = false; return; }
    ids.sort((a, b) => res[b] - res[a]);
    const tied = ids.filter(k => res[k] === res[ids[0]]);
    let win = ids[0], how = '';
    if (tied.length > 1) {
      const t = Politics.tieBreak(vi, tied);
      if (t.pending) { E.tie = { ids: tied, res, day: G.day, by: t.by }; UI.banner('⚖️ Empate na eleição'); UI.msg(`⚖️ Empate na eleição de ${v.name} (${tied.map(k => Politics.whoName(k)).join(' × ')}): ${t.by === 'rei' ? 'como rei' : 'como governador anterior'}, você decide quem governa (Sociedade → Política).`, 'gold', true); return; }
      win = t.win; how = t.how;
    }
    this.finishElection(vi, win, res, how);
  };
  // fecha a eleição: quem venceu assume (ou você continua, ou perde o cargo)
  Society.finishElection = function (vi, win, res, how) {
    const v = World.villages[vi], E = this.E(vi), wasMe = v.lord === 'player', ids = Object.keys(res);
    const tot = ids.reduce((a, k) => a + res[k], 0);
    delete E.tie;
    if (how) { Politics.log(`⚖️ Empate em ${v.name}: ${how}.`); Rumors.atV(vi, `A eleição de ${v.name} empatou: ${how}.`); }
    const known = E.me || E.support !== null || U.dist(P.x / TILE, P.y / TILE, v.x, v.y) < 40 || (G.civs[v.civ] && G.civs[v.civ].ruler === 'player');
    if (win === 'player') {
      if (wasMe) { UI.msg(`🗳️ Reeleito em ${v.name} com ${res.player} de ${tot} votos${how ? ` (${how})` : ''}! Mais ${POL_TERM} meses de mandato.`, 'gold', true); Progress.diary(`🗳️ Reeleito governador de ${v.name}.`); }
      else Chiefdom.grant(vi, `🗳️ O povo de ${v.name} te elegeu com ${res.player} de ${tot} votos!`);
      this.rep('povo', 4); Politics.log(`🗳️ Você ${wasMe ? 'foi reeleito' : 'venceu a eleição'} em ${v.name}.`);
    } else {
      const p = G.people[+win];
      if (wasMe) { v.lord = undefined; UI.banner(`🗳️ Você perdeu ${v.name}`); UI.msg(`🗳️ ${p.name} venceu a eleição em ${v.name} (${res[win]} de ${tot} votos; você teve ${res.player}). Você deixou de ser governador.`, 'bad', true); Progress.diary(`🗳️ Perdeu a eleição em ${v.name}.`); Diplo.chronicle(`🗳️ ${People.full(p)} venceu ${G.name} ${G.surname || ''} na eleição de ${v.name}.`, true); }
      v.chief = p.id; v.elected = p.id; v.lordFam = p.fam;
      if (E.support === p.id) { People.addAff(p, 25); UI.msg(`🗳️ ${p.name}, que você apoiou, venceu a eleição de ${v.name}: agora é seu aliado (+25 de amizade).`, 'gold', true); }
      else if (known && !wasMe) UI.msg(`🗳️ ${p.name} venceu a eleição de ${v.name} (${res[win]} de ${tot} votos${how ? `; ${how}` : ''}).${E.me ? ` Você teve ${res.player}.` : ''}`, E.me ? 'bad' : '');
      Rumors.atV(vi, `${p.name} foi eleito governador de ${v.name} por ${POL_TERM} anos.`); Politics.log(`🗳️ ${People.full(p)} eleito em ${v.name}.`);
      Families.refresh();
    }
    if (win !== 'player' && E.fund && E.fund[+win] && G.people[+win]) { People.addAff(G.people[+win], 10); if (E.support !== +win) UI.msg(`💰 ${G.people[+win].name}, cuja campanha você financiou, venceu em ${v.name} e ficou grato (+10 de amizade).`, 'gold'); }
    E.me = false; E.push = 0; E.support = null; E.reg = []; E.fund = {};
  };
  // o eleito continua governando (as famílias não tiram o cargo dele); se morrer ou se mudar, há eleição no mês seguinte
  const fr0 = Families.refresh.bind(Families);
  Families.refresh = function () {
    fr0();
    World.villages.forEach((v, vi) => {
      if (v.lord === 'player' || v.elected === undefined) return;
      const p = G.people[v.elected];
      if (p && p.alive && p.home.type === 'village' && p.home.idx === vi) v.chief = p.id;
      else { delete v.elected; const E = Society.E(vi); E.next = Math.min(E.next, G.day + 1); }
    });
  };
  // ações de campanha
  Society.campaign = function (vi) {
    const E = this.E(vi), v = World.villages[vi]; if (!E.me && v.lord !== 'player') return; if (P.gold < 40) { UI.msg('Um comício custa 40 🪙.', 'bad'); return; }
    P.gold -= 40; E.push += 4; this.cascading = true; const m0 = UI.msg; UI.msg = () => {}; try { for (const r of People.residents(vi)) People.addAff(r, 2); } finally { UI.msg = m0; this.cascading = false; }
    UI.msg(`📣 Comício em ${v.name}: o povo gostou (+2 de amizade com todos os moradores).`, 'gold');
  };
  // os feitos do jogador: obras na vila, investimentos e bandidos derrotados por perto
  const ac0 = Urban.addCivic.bind(Urban);
  Urban.addCivic = function (type, tx, ty, vi, quiet) {
    const s = ac0(type, tx, ty, vi, quiet);
    if (!quiet && this.mode && CIVIC[type]) Politics.addDeed(vi, 'player', U.clamp(Order.costValue(CIVIC[type].cost) / 15, 3, 20), `🏗️ Você ergueu ${CIVIC[type].name} em ${World.villages[vi] ? World.villages[vi].name : ''}`);
    return s;
  };
  const iv0 = Fin.investVillage.bind(Fin);
  Fin.investVillage = function (vi, n) { const g0 = P.gold; iv0(vi, n); if (P.gold < g0) Politics.addDeed(vi, 'player', (g0 - P.gold) / 40); };
  const kl0 = Game.kill.bind(Game);
  Game.kill = function (e, src) {
    const r = kl0(e, src);
    if (e && e.kind === 'bandit' && (!src || src === P || src.kind === 'ally')) { const vi = World.villages.findIndex(v => U.dist(v.x, v.y, e.x / TILE, e.y / TILE) < 20); if (vi >= 0) Politics.addDeed(vi, 'player', 1.5); }
    return r;
  };
  // o círculo do rei: suborno pela conversa (só quem é do círculo de um rei da IA)
  const as0 = Lifesim.acts.bind(Lifesim);
  Lifesim.acts = function (p, acts) {
    as0(p, acts);
    const seat = Politics.seatOf(p);
    if (seat && G.civs[p.civ] && G.civs[p.civ].ruler === 'npc' && p.bribed !== 'player') acts.push(['pBribe', `🤫 Subornar (${Politics.bribeCost(p)} 🪙 · chance ${Math.round(Politics.bribeChance(p) * 100)}%)`]);
  };
  const ta0 = Lifesim.talkAct.bind(Lifesim);
  Lifesim.talkAct = function (p, op) { if (op === 'pBribe') return Politics.bribe(p); return ta0(p, op); };
  const ch0 = Lifesim.chips.bind(Lifesim);
  Lifesim.chips = function (p) {
    const out = ch0(p), seat = Politics.seatOf(p);
    if (seat) out.push(`<span class="tag" style="background:#5a3a1a">${KING_CIRCLE[seat][2]} ${KING_CIRCLE[seat][p.sex === 'f' ? 1 : 0]} de ${CIV_DEFS[p.civ].short}</span>`);
    if (p.bribed === 'player') out.push('<span class="tag" style="background:#3a2a5a">🤫 Comprado por você</span>');
    return out;
  };
  // o círculo do rei mora no castelo e aparece na sala do trono; comprado, ninguém protege o rei
  const pp0 = Places.people.bind(Places);
  Places.people = function (src, d, L) {
    if (d.lay === 'throne' && G.civs[src.owner] && G.civs[src.owner].ruler === 'npc') Politics.circle(src.owner);
    pp0(src, d, L);
    if (d.lay !== 'throne' || !Politics.ready(src.owner)) return;
    for (const e of G.ents) if (!e.dead && e.royalGuard) e.dead = true;
    const king = G.ents.find(e => !e.dead && e.npc && e.npc.rank === 'ruler' && e.placeNpc); if (king) { king.maxHp = king.hp = 260; king.dmg = 16; }
    UI.msg('🤫 O círculo do rei é seu: os guardas saíram da sala e ninguém vai proteger o rei.', 'gold', true);
  };
  const dr0 = Game.defendRoyal.bind(Game);
  Game.defendRoyal = function (ci, p) { if (Politics.ready(ci)) return; return dr0(ci, p); };
  // castelo dos outros: o círculo do rei
  const op0 = UI.open.bind(UI);
  UI.open = function (title, body, fn, args, sub) {
    if (fn === 'showCastle' && args && G.civs[args[0]] && G.civs[args[0]].ruler === 'npc') {
      const ci = args[0], L = Politics.circlePeople(ci), b = Politics.bought(ci), me = typeof Gab !== 'undefined' ? Gab.circleMe(ci) : null;
      body += `<div class="card"><div class="sec">🤫 O círculo do rei <span>${b}/${L.length} comprados</span></div>${me ? `<div class="crow pc-me"><span class="ri">${me.icon}</span><span><b>${UI.esc(`${G.name} ${G.surname || ''}`.trim())}</b><small>${UI.esc(me.name)} · <b class="ok">você</b>${me.seat ? ` (no lugar de ${UI.esc(me.was || 'quem ocupava o cargo')})` : ''}</small></span><span class="act-row"><button data-act="corte" data-t="cargo">${me.icon} Sua tarefa</button></span></div>` : ''}${L.map(x => `<div class="crow"><span class="ri">${KING_CIRCLE[x.seat][2]}</span><span><b>${UI.esc(People.full(x.p))}</b><small>${KING_CIRCLE[x.seat][x.p.sex === 'f' ? 1 : 0]}${x.p.bribed === 'player' ? ' · <b class="ok">comprado</b>' : ` · suborno ${Politics.bribeCost(x.p)} 🪙 · chance ${Math.round(Politics.bribeChance(x.p) * 100)}%`}</small></span><span class="act-row"><button data-act="tk" data-op="open" data-id="${x.p.id}">💬 Conversar</button></span></div>`).join('')}
        <p class="dt-desc">Compre todos (o conselho e o general) e, na sala do trono, ninguém vai proteger o rei. Se alguém recusar, pode contar ao rei.</p></div>`;
    }
    return op0(title, body, fn, args, sub);
  };
  // golpe contra você: o complô de uma família vira um ataque
  Reign.PLOT_TXT.usurp = 'compra o conselho e o general para tomar o trono';
  const ps0 = Reign.plotStrike.bind(Reign);
  Reign.plotStrike = function (pl) { if (pl.kind === 'usurp') return Politics.coupStrike(pl); return ps0(pl); };
  const rp0 = Reign.resolvePlot.bind(Reign);
  Reign.resolvePlot = function (i, how) {
    const pl = this.R().plots[i];
    if (pl && pl.kind === 'usurp') { for (const mb of this.councilors(pl.ci)) if (mb.boughtBy === pl.fam) delete mb.boughtBy; const f = Families.get(pl.fam); if (f) f.loyalty = how === 'pardon' ? 55 : 35; }
    return rp0(i, how);
  };
  // morreu no golpe: a coroa vai para a família golpista (o herdeiro fica com os outros reinos)
  const pd0 = Game.playerDie.bind(Game);
  Game.playerDie = function (cause) {
    const C = G.coup;
    if (C && !P.dead) {
      const c = G.civs[C.ci], p = G.people[C.pid], f = Families.get(C.fam);
      G.coup = null; for (const e of G.ents) if (e.tag === 'coup') e.dead = true;
      if (c && c.ruler === 'player' && p && p.alive) {
        Succession.seat(c, p, 'ruler'); c.relation = -50; c.atWar = false; if (f) f.loyalty = 95; // seat chama Game.onLoseRealm
        Heraldry.apply();
        UI.msg(`🗡️👑 Os golpistas venceram: ${c.rulerName}${f ? ` (${Families.name(f)})` : ''} tomou o trono de ${CIV_DEFS[C.ci].short}.`, 'bad', true);
        Diplo.chronicle(`🗡️ ${c.rulerName} derrubou ${G.name} ${G.surname || ''} num golpe e tomou ${CIV_DEFS[C.ci].name}.`, true);
        Politics.log(`🗡️ Você perdeu ${CIV_DEFS[C.ci].short} num golpe de estado.`);
      }
      return pd0(cause || 'assassinado num golpe de estado');
    }
    return pd0(cause);
  };
  Month.on('Politics.monthTick', () => Politics.monthTick());
  const cu0 = Content2.update.bind(Content2);
  Content2.update = function (dt) { cu0(dt); Politics.coupUpdate(dt); };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'pol') {
      const vi = +d.v;
      if (d.op === 'run') Society.run(vi);
      if (d.op === 'rally') Society.campaign(vi);
      if (d.op === 'donate') Politics.donate(vi, 100);
      if (d.op === 'party') Politics.party(vi);
      if (d.op === 'support') Society.support(vi, +d.p);
      if (d.op === 'tie') Politics.decide(vi, d.p);
      if (d.op === 'fund') Politics.fund(vi, +d.p);
      if (d.op === 'quit') Politics.quit(vi);
      if (d.op === 'unsupport') Politics.unsupport(vi);
      // a página continua onde estava: a vila que você governa (Reinado) ou a Política da Sociedade
      if (UI.cur && UI.cur.fn === 'showKingdom') UI.refresh(); else Society.show('politics'); return;
    }
    // as páginas da Política: a aba, o reino e a vila escolhidos
    if (a === 'polNav') { const S = UI.sel; S.polTab = d.t; if (d.c !== undefined) { S.polCiv = d.c === 'free' ? 'free' : +d.c; S.polV = undefined; } if (d.v !== undefined && World.villages[+d.v]) { S.polV = +d.v; S.polCiv = Politics.realmOf(World.villages[+d.v]); } if (UI.cur && UI.cur.fn === 'showKingdom') UI.refresh(); else Society.show('politics'); return; }
    if (a === 'polGo') { Reinado.go('v:' + (+d.v)); return; }
    return a0(a, d);
  };
}
