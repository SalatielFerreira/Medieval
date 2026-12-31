'use strict';
// 🧒 O herdeiro criança: quando o herói morre, você assume o filho escolhido com a idade que ele tiver (até com 1 ano),
// sem pular o tempo, e leva o que era dele:
//  • ⭐ a fama dele (a fama do herói que morreu fica na história da dinastia);
//  • 🏠 a casa que ele construiu numa vila vira uma casa sua;
//  • 🤝 os relacionamentos dele: os amigos dele são seus amigos, os desafetos também; quem só conhecia o herói que
//    morreu guarda uma lembrança pequena dele. Os namoros e os amantes do herói que morreu acabam com ele.
// Enquanto você tiver menos de 16 anos:
//  • a figura é pequena e anda mais devagar (o passo cresce com a idade); você anda, conversa, coleta e cresce;
//  • não luta: ninguém ataca uma criança e ela não bate em ninguém; nas guerras os generais lutam no seu lugar;
//    nada de duelos, torneios, justas, cercos ou ataques a vilas;
//  • não namora nem casa, não aceita cargo (corte, governo de vila, título de nobreza) e não senta no trono: quem
//    governa é um regente — o pai ou a mãe viva; sem eles, o irmão adulto mais velho ou alguém do conselho;
//  • 🧑‍🏫 um tutor da família cuida dos negócios: recolhe o caixa dos empreendimentos todo mês e decide quem
//    contratar ou dispensar.
// Aos 16, tudo isso acaba e a vida de adulto começa.
const MENOR_AGE = 16;
const Menor = {
  on() { return (P.age | 0) < MENOR_AGE && !P.dead; },
  // o tutor (guardado em G.urban, que vai inteiro no jogo salvo)
  tutor() { const id = G.urban && G.urban.tutor; const p = id !== undefined && id !== null ? G.people[id] : null; return p && p.alive ? p : null; },
  tutorName() { const t = this.tutor(); return t ? t.name : 'o tutor da família'; },
  // a figura: do tamanho de uma criança da mesma idade (como os moradores)
  scale() { return P.age < 14 ? 0.55 + Math.max(0, P.age) * 0.03 : 1; },
  // o passo: um bebê anda bem devagar; aos 14, quase como um adulto
  pace() { return this.on() ? Math.min(1, 0.6 + Math.max(0, P.age) * 0.028) : 1; },
  say(what) { UI.msg(`🧒 ${what} Você ainda é uma criança: só depois dos ${MENOR_AGE} anos.`, 'bad'); return false; },
  // quem cuida de você: o pai ou a mãe viva, o irmão adulto mais velho, alguém adulto da família
  pickTutor(c, kids) {
    const ok = q => q && q.alive && q !== c && !q.becamePlayer && !q.capanga && q.age >= 18 && !(q.jail > G.day);
    const par = (c.parents || []).map(id => typeof id === 'number' ? G.people[id] : null).find(ok);
    if (par) return par;
    const sib = (kids || []).filter(ok).sort((a, b) => b.age - a.age)[0];
    if (sib) return sib;
    return G.people.filter(q => ok(q) && q.fam === G.playerFam).sort((a, b) => b.age - a.age)[0] || null;
  },
  // o regente de um reino sem o pai ou a mãe: o irmão adulto mais velho, depois alguém do conselho do rei
  pickRegent(ci, chosen) {
    const ok = q => q && q.alive && q !== chosen && !q.becamePlayer && q.age >= 18 && !(q.jail > G.day) && !G.civs.some(c => c && !c.dead && c.rulerId === q.id);
    const sib = G.people.filter(q => ok(q) && (q.kin === 'sibling' || q.kin === 'child') && (q.parents || []).includes('player')).sort((a, b) => b.age - a.age)[0];
    if (sib) return sib;
    const C = G.civs[ci] && G.civs[ci].council || {};
    for (const k of Object.keys(C)) { const q = typeof C[k] === 'number' ? G.people[C[k]] : null; if (ok(q)) return q; }
    return null;
  },
  // ---------------------------------------------------------------- o que vem com o filho
  // antes da troca (depois ele some da lista dos vivos)
  before(c) {
    let house = null;
    try {
      const hh = Homes.household(c), mine = hh !== null && (hh === c.id || (typeof c.spouse === 'number' && hh === Math.min(c.id, c.spouse)));
      if (mine) house = Homes.houseOf(c);
    } catch (e) { house = null; }
    let ties = null;
    try { if (c.home && c.home.type === 'village') ties = Society.ties(c); } catch (e) { ties = null; }
    return { fame: c.fame || 0, house, ties, spouse: typeof c.spouse === 'number' ? c.spouse : null };
  },
  after(c, b, kids) {
    // a fama: a dele
    G.fame = Math.max(0, Math.round(b.fame)); if (G.genStart) G.genStart.fame = 0;
    // a casa que ele construiu
    const s = b.house;
    if (s && !s.removed && s.type === 'vhouse') {
      const x = s.x, y = s.y, vi = s.village;
      World.removeStruct(s); Homes.removed(s);
      const h = World.addStruct('house', x, y, 2, 2, 'player', { built: true });
      World.touchArea(x, y, 2, 2);
      const v = World.villages[vi];
      if (h) UI.msg(`🏠 A casa que ${c.name} construiu${v ? ' em ' + v.name : ''} agora é sua.`, 'gold');
    }
    // os relacionamentos
    const sp = b.spouse, T = b.ties || { friends: [], foes: [] };
    const near = new Set([...(T.friends || []), ...(T.foes || [])]);
    for (const q of G.people) {
      if (!q || !q.alive || q === c || q.becamePlayer || q.capanga || q.kin || q.id === sp || q.spouse === 'player') continue;
      // os namoros e os amantes do herói que morreu acabam com ele
      if (q.dating || q.engaged) { q.dating = false; q.engaged = false; q.rom = Math.min(q.rom || 0, 20); }
      if (q.lover) { q.lover = false; q.rom = Math.min(q.rom || 0, 20); }
      if (!near.has(q.id) && q.aff) q.aff = Math.round(q.aff * 0.3); // lembra um pouco do herói que morreu
    }
    const set = (id, v, up) => { const q = G.people[id]; if (!q || !q.alive || q.kin || q.capanga) return; q.met = true; q.aff = up ? Math.max(q.aff || 0, v) : Math.min(q.aff || 0, v); };
    for (const id of T.friends || []) set(id, 50, true);
    if (T.best !== null && T.best !== undefined) set(T.best, 65, true);
    if (T.conf !== null && T.conf !== undefined && T.conf !== sp) set(T.conf, 80, true);
    for (const id of T.foes || []) set(id, -25, false);
    // os irmãos continuam gostando de você
    for (const q of kids || []) if (q !== c && q.alive) { q.aff = Math.max(q.aff || 0, 60); q.met = true; }
    // criança: um tutor da família cuida dos negócios
    G.urban = G.urban || {};
    if (this.on()) {
      const t = this.pickTutor(c, kids);
      G.urban.tutor = t ? t.id : null;
      UI.msg(`🧒 Até os ${MENOR_AGE} anos, ${c.name} não luta, não casa e não assume cargo nem trono.`, 'gold', true);
      UI.msg(t ? `🧑‍🏫 ${t.name} é ${t.sex === 'f' ? 'a tutora' : 'o tutor'} e cuida dos negócios.` : '🧑‍🏫 Um tutor da família cuida dos negócios.', 'gold');
    } else delete G.urban.tutor;
  },
  // ---------------------------------------------------------------- todo mês: o tutor recolhe o caixa; aos 16, acabou
  monthTick() {
    if (!G.urban || !('tutor' in G.urban)) return;
    if (!this.on()) {
      delete G.urban.tutor;
      UI.banner(`🎉 ${G.name} fez ${MENOR_AGE} anos!`);
      UI.msg(`🎉 Você fez ${MENOR_AGE} anos: agora pode lutar, namorar, casar, aceitar cargos e cuidar dos seus negócios.`, 'gold', true);
      return;
    }
    let n = 0;
    for (const s of Biz.list()) if (s.till > 0) { n += s.till; s.till = 0; }
    if (n > 0) { P.gold += n; UI.msg(`🧑‍🏫 ${this.tutorName()} recolheu ${n.toLocaleString('pt-BR')} 🪙 do caixa dos seus negócios.`, 'gold'); }
  },
};

{
  // a figura e o passo de criança
  const pl0 = playerLook;
  playerLook = function () { const o = pl0(); if (P.age < 14) { o.scale = Menor.scale(); o.weapon = o.tool ? o.weapon : null; o.shield = null; } return o; };
  const sp0 = Ride.speed.bind(Ride);
  Ride.speed = function () { return sp0() * (P.mounted ? 1 : Menor.pace()); };

  // não luta: não bate em ninguém e ninguém a ataca
  const ch0 = canHit;
  canHit = function (e) { return Menor.on() ? false : ch0(e); };
  const ho0 = hostile;
  hostile = function (a, b) { if ((a === P || b === P) && Menor.on()) return false; return ho0(a, b); };
  const dm0 = Game.damage.bind(Game);
  Game.damage = function (target, amount, src) {
    if (target === P && src && src !== P && Menor.on()) { if (src.target === P) src.target = null; return; }
    return dm0(target, amount, src);
  };
  // na guerra, os generais lutam no seu lugar (a batalha é decidida sem você)
  const ws0 = War.start.bind(War);
  War.start = function () {
    if (Menor.on() && G.warCall) { UI.close(); UI.msg('🧒 Uma criança não vai à guerra: os generais lutaram no seu lugar.', 'gold'); return War.simulate(G.warCall); }
    return ws0();
  };
  const block = (obj, fn, what) => {
    if (!obj || typeof obj[fn] !== 'function') return;
    const f0 = obj[fn].bind(obj);
    obj[fn] = function (...a) { return Menor.on() ? Menor.say(what) : f0(...a); };
  };
  block(Assault, 'start', 'Nada de ataques.');
  block(Arena, 'startDuel', 'Nada de lutas na arena.');
  block(Arena, 'enterTourney', 'Nada de torneios.');
  block(Arena, 'joustStart', 'Nada de justas.');
  block(Society, 'challenge', 'Nada de duelos.');
  block(Society, 'startDuel', 'Nada de duelos.');
  block(Game, 'startSiege', 'Nada de cercos.');
  block(Game, 'declareWar', 'Quem declara guerra é o regente.');
  block(Chiefdom, 'challenge', 'Nada de ataques a vilas.');
  // não aceita cargo
  block(RoyalCourt, 'join', 'A corte não aceita crianças.');
  block(Court, 'requestTitle', 'Títulos de nobreza só para adultos.');
  block(Chiefdom, 'grant', 'O governo de uma vila só para adultos.');
  // não namora nem casa
  for (const k of ['date', 'propose']) {
    const f0 = People[k].bind(People);
    People[k] = function (p, ...a) { return Menor.on() ? { text: 'Você ainda é uma criança!', note: `Namoro e casamento só depois dos ${MENOR_AGE} anos.` } : f0(p, ...a); };
  }
  // o tutor decide quem trabalha nos negócios
  for (const k of ['hire', 'fire']) {
    const f0 = Biz[k].bind(Biz);
    Biz[k] = function (...a) { if (Menor.on()) { UI.msg(`🧑‍🏫 Quem contrata e dispensa é ${Menor.tutorName()}, até você fazer ${MENOR_AGE} anos.`, 'bad'); return false; } return f0(...a); };
  }
  // sem trono: sem o pai ou a mãe para reinar, o regente é o irmão adulto mais velho ou alguém do conselho
  const ps0 = Succession.pass.bind(Succession);
  Succession.pass = function (realms, chosen, eldest, spouse, picked) {
    const age = p => p === chosen ? P.age : p.age;
    if (spouse || !eldest || age(eldest) >= MENOR_AGE || !realms.length) return ps0(realms, chosen, eldest, spouse, picked);
    const reg = Menor.pickRegent(realms[0], chosen);
    if (!reg) return ps0(realms, chosen, eldest, spouse, picked);
    const was = reg.rank, n0 = (G.regency || []).length;
    const out = ps0(realms, chosen, eldest, reg, picked);
    for (const r of (G.regency || []).slice(n0)) r.was = was; // ao fim da regência, volta a ser o que era
    return out;
  };
  const tk0 = Succession.tick.bind(Succession);
  Succession.tick = function () {
    const back = (G.regency || []).filter(r => r.was !== undefined);
    const out = tk0();
    for (const r of back) if (!(G.regency || []).includes(r)) { const q = G.people[r.regent]; if (q && q.alive && q.rank === 'consort') q.rank = r.was; }
    return out;
  };

  // a troca: sem pular o tempo, e com a fama, a casa e os amigos do filho
  const ca0 = Game.continueAs.bind(Game);
  Game.continueAs = function (id) {
    const c = People.get(id); if (!c) return ca0(id);
    const kids = this.heirs(), b = Menor.before(c);
    const r = ca0(id);
    try { Menor.after(c, b, kids); } catch (e) { console.error(e); }
    this.save(null);
    return r;
  };
  Month.on('Menor.monthTick', () => Menor.monthTick());
}
