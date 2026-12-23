'use strict';
// Frotas de guerra (terreno 15: três continentes no mar aberto). Entre reinos de continentes diferentes não se marcha:
// o rei manda a tropa de navio.
//  • A travessia leva dias (pela distância entre os portos) e custa ao tesouro do rei: navios, marinheiros e
//    mantimentos (uma parte da guarnição embarca e deixa o castelo).
//  • No mar: tempestades afundam navios (soldados perdidos) e a frota do reino atacado pode sair ao encontro; quem perde
//    a batalha no mar volta para casa.
//  • Em terra: as tropas descem no porto do reino atacado e saqueiam as vilas da costa; longe de casa lutam sem
//    reforços e, se perderem, são empurradas de volta ao mar.
//  • Guerra do seu reino contra um reino de outro continente: a batalha (Conselho de Guerra) só acontece depois do
//    desembarque — a sua frota leva o exército (se foi você quem declarou a guerra) ou a deles chega à sua costa.
//  • Ataques ao seu castelo ou às suas vilas vindos do outro lado do mar chegam mais tarde: a frota precisa atravessar.
const FLEET_COST = 120, FLEET_PER = 8; // custo da frota: base + por soldado embarcado

const Frota = {
  // dois reinos em continentes diferentes (só no terreno 15)
  cross(a, b) { return !!World.isleOf && !!World.capitals[a] && !!World.capitals[b] && !World.sameIsleCiv(a, b); },
  port(ci) { return Ports.list().find(s => s.owner === ci) || null; },
  // onde as tropas descem: no porto do reino atacado (sem porto, perto do castelo dele)
  landing(ci) { const p = this.port(ci); if (p) { const f = Ports.front(p); return { x: Math.round(f.x), y: Math.round(f.y) }; } const c = World.capitals[ci]; return { x: c.x, y: c.y }; }, // (o lado de terra do porto)
  // tempo da travessia (de 1 a 3 meses do jogo) pela distância entre os portos
  span(ax, ay, bx, by) { return U.clamp(Math.round(U.dist(ax, ay, bx, by) / 150) + 1, 1, 3); },
  days(a, b) { const A = this.port(a) || World.capitals[a], B = this.port(b) || World.capitals[b]; return this.span(A.x, A.y, B.x, B.y); },
  cost(n) { return FLEET_COST + n * FLEET_PER; },
  isle(ci) { const il = World.civIsle(ci); return ISLES[il - 1] || null; },
  // a frota de uma guerra (guardada na própria guerra: vai no jogo salvo com a diplomacia)
  of(w) { return w.fleet || (w.fleet = { st: 'port', by: w.a }); },
  war(a, b) { return (Diplo.D().wars || []).find(w => Diplo.pairKey(w.a, w.b) === Diplo.pairKey(a, b)) || null; },
  // a frota mais perto do desembarque, para as janelas (null quando não há travessia)
  status(a, b) {
    const w = this.war(a, b); if (!w || !w.fleet || !this.cross(a, b)) return null;
    const f = w.fleet, tgt = f.by === w.a ? w.b : w.a;
    return { by: f.by, to: tgt, st: f.st, n: f.n || 0, left: f.st === 'sea' ? Math.max(0, f.day - G.day) : 0 };
  },

  // ---------------------------------------------------------------- guerra entre dois reinos da IA
  turn(w) {
    const f = this.of(w), A = G.civs[f.by], tgt = f.by === w.a ? w.b : w.a, B = G.civs[tgt];
    if (!A || !B) return;
    const loud = Diplo.involves(f.by, tgt);
    if (f.st === 'port') {
      // quem tem mais força prepara a frota (o atacado pode virar o jogo)
      if (Diplo.strength(tgt) > Diplo.strength(f.by) * 1.25 && Math.random() < 0.2) { f.by = tgt; return; }
      if (A.garrison < 4 || Math.random() > 0.4) return;
      const n = Math.max(3, Math.round(A.garrison * 0.6)), cost = this.cost(n);
      if (A.treasury < cost) return;
      A.treasury -= cost; A.garrison -= n;
      Object.assign(f, { st: 'sea', n, day: G.day + this.days(f.by, tgt) });
      Diplo.chronicle(`⛵ A frota de ${Diplo.name(f.by)} zarpou com ${n} soldados rumo a ${Diplo.name(tgt)}, do outro lado do mar.`, loud);
    } else if (f.st === 'sea') {
      if (Math.random() < 0.07 && f.n > 2) { const lost = Math.min(f.n - 2, U.rint(1, 3)); f.n -= lost; Diplo.chronicle(`⛈️ Uma tempestade afundou navios da frota de ${Diplo.name(f.by)}: ${lost} soldados perdidos no mar.`, loud); }
      if (G.day < f.day) return;
      // a frota do atacado sai ao encontro (tem mais chance quem tem porto e guarnição grande)
      const navy = B.garrison * 0.5 + (this.port(tgt) ? 3 : 0) + U.rnd(0, 6), fleet = f.n + U.rnd(0, 6);
      if (Math.random() < 0.35 && navy > fleet) {
        const back = Math.round(f.n * 0.5); A.garrison += back; B.garrison = Math.max(0, B.garrison - U.rint(0, 2));
        Diplo.chronicle(`⚓ A frota de ${Diplo.name(tgt)} venceu a de ${Diplo.name(f.by)} em alto-mar: ${back} invasores voltaram para casa, o resto ficou no fundo do mar.`, loud);
        Object.assign(f, { st: 'port', n: 0 });
      } else {
        f.st = 'land';
        Diplo.chronicle(`⚓ As tropas de ${Diplo.name(f.by)} desembarcaram em ${Diplo.name(tgt)} (${f.n} soldados).`, loud);
      }
    } else if (f.st === 'land') {
      const at = this.landing(tgt);
      const sa = f.n * 1.15 + U.rnd(0, 8) * (typeof Clima !== 'undefined' ? Clima.atk(tgt) : 1), sb = Diplo.strength(tgt) * 0.85 + U.rnd(0, 8);
      if (sa >= sb) {
        B.garrison = Math.max(0, B.garrison - U.rint(1, 3)); f.n = Math.max(1, f.n - U.rint(0, 1));
        const loot = Math.min(B.treasury, U.rint(40, 140)); B.treasury -= loot; A.treasury += loot; B.happy = Math.max(0, B.happy - 4);
        const targets = Diplo.villagesOf(tgt).filter(v => World.sameIsle(v.x, v.y, at.x, at.y));
        if (targets.length) {
          const v = targets.reduce((b, x) => U.dist(x.x, x.y, at.x, at.y) < U.dist(b.x, b.y, at.x, at.y) ? x : b, targets[0]);
          v.raid = { by: f.by, until: G.day + ECON_DAYS };
          if (Diplo.involves(tgt)) UI.msg(`🔥 As tropas de ${Diplo.name(f.by)}, vindas do mar, atacam ${v.name}!`, 'bad');
          if (B.garrison < 3 && targets.length > 1 && Math.random() < 0.35) Diplo.captureVillage(v, f.by);
        }
      } else {
        const lost = U.rint(1, 3); f.n = Math.max(0, f.n - lost);
        if (f.n <= 1 || Math.random() < 0.4) {
          A.garrison += f.n;
          Diplo.chronicle(`🌊 ${Diplo.name(tgt)} empurrou os invasores de ${Diplo.name(f.by)} de volta ao mar.`, loud);
          Object.assign(f, { st: 'port', n: 0 });
        }
      }
    }
    // a paz: guerras do outro lado do mar cansam (a travessia é cara)
    const dur = G.day - w.since;
    if ((dur > 8 * ECON_DAYS && Math.random() < 0.25) || (B.garrison <= 0 && B.ruler !== 'player') || (f.st === 'port' && A.treasury < this.cost(3) && dur > 3 && Math.random() < 0.3)) {
      const lose = f.st === 'land' ? tgt : f.by, win = lose === tgt ? f.by : tgt, L = G.civs[lose], Wn = G.civs[win];
      const tribute = Math.min(L.treasury, 200); L.treasury -= tribute; Wn.treasury += tribute;
      Diplo.makePeace(w.a, w.b, tribute ? `${Diplo.name(lose)} pagou ${tribute} moedas de tributo` : 'o mar separa os dois reinos');
    }
  },

  // ---------------------------------------------------------------- guerra do seu reino
  // a cada dia da guerra: se foi você quem declarou, a sua frota leva o exército; se não, a deles vem até a sua costa.
  // Só depois do desembarque o Conselho de Guerra é chamado. Volta verdadeiro quando o desembarque já aconteceu.
  mine(w, mine) {
    const f = this.of(w), enemy = mine === w.a ? w.b : w.a;
    if (f.st === 'land') return true;
    const ours = f.by === mine, A = G.civs[f.by], tgt = ours ? enemy : mine;
    if (f.st === 'port') {
      const n = Math.max(3, Math.round(A.garrison * 0.6)), cost = this.cost(n);
      if (A.treasury < cost || A.garrison < 3) {
        if (ours && G.day - (f.warned || -99) > 6) { f.warned = G.day; UI.msg(`⛵ ${CIV_DEFS[enemy].short} fica em ${(this.isle(enemy) || {}).name || 'outro continente'}: para atacar, o seu reino precisa de uma frota (${cost} 🪙 do tesouro e ao menos 3 soldados).`, 'bad', true); }
        else if (!ours && Math.random() < 0.15 && Diplo.strength(mine) < Diplo.strength(enemy)) f.by = enemy;
        return false;
      }
      if (!ours && Math.random() > 0.4) return false; // o inimigo escolhe a hora de zarpar
      A.treasury -= cost;
      Object.assign(f, { st: 'sea', n, day: G.day + this.days(f.by, tgt) });
      const d = f.day - G.day;
      if (ours) { UI.banner(`⛵ A frota de ${CIV_DEFS[mine].short} zarpou!`); UI.msg(`⛵ O exército de ${CIV_DEFS[mine].short} embarcou (${cost} 🪙 do tesouro): chega a ${CIV_DEFS[enemy].short} em ${daysText(d)}. A batalha será no desembarque.`, 'gold', true); }
      else { UI.banner(`⛵ Velas de ${CIV_DEFS[enemy].short} no horizonte!`); UI.msg(`⛵ Espiões avisam: a frota de ${CIV_DEFS[enemy].name} zarpou com ${n} soldados e chega à sua costa em ${daysText(d)}.`, 'bad', true); }
      Diplo.chronicle(`⛵ A frota de ${Diplo.name(f.by)} zarpou rumo a ${Diplo.name(tgt)}.`, true);
      return false;
    }
    // no mar
    if (Math.random() < 0.06 && f.n > 2) { const lost = Math.min(f.n - 2, U.rint(1, 3)); f.n -= lost; if (ours) G.civs[mine].garrison = Math.max(0, G.civs[mine].garrison - lost); UI.msg(`⛈️ Uma tempestade afundou navios da frota de ${CIV_DEFS[f.by].short}: ${lost} soldados perdidos.`, ours ? 'bad' : 'gold'); }
    if (G.day < f.day) return false;
    // a frota de quem é atacado sai ao encontro (a sua também, quando eles vêm)
    const B = G.civs[tgt], navy = B.garrison * 0.5 + (this.port(tgt) ? 3 : 0) + U.rnd(0, 6), fleet = f.n + U.rnd(0, 6);
    if (Math.random() < 0.3 && navy > fleet) {
      Object.assign(f, { st: 'port', n: 0 });
      UI.banner(ours ? '🌊 A sua frota foi derrotada no mar' : '🌊 A sua frota venceu no mar!');
      UI.msg(ours ? `🌊 A frota de ${CIV_DEFS[enemy].short} saiu ao encontro da sua e venceu em alto-mar: o exército voltou para casa.` : `🌊 A frota de ${CIV_DEFS[mine].short} afundou parte da frota de ${CIV_DEFS[enemy].short} em alto-mar: os invasores voltaram para casa.`, ours ? 'bad' : 'gold', true);
      Diplo.chronicle(`🌊 Batalha no mar: a frota de ${Diplo.name(tgt)} repeliu a de ${Diplo.name(f.by)}.`, true);
      return false;
    }
    f.st = 'land';
    UI.msg(ours ? `⚓ O seu exército desembarcou em ${CIV_DEFS[enemy].short}: o Conselho de Guerra está reunido.` : `⚓ As tropas de ${CIV_DEFS[enemy].short} desembarcaram na sua costa, perto do porto!`, ours ? 'gold' : 'bad', true);
    Diplo.chronicle(`⚓ As tropas de ${Diplo.name(f.by)} desembarcaram em ${Diplo.name(tgt)}.`, true);
    return true;
  },
};

{
  // as guerras do seu reino com outro continente: a batalha só depois do desembarque
  const mw0 = War.monthWar.bind(War);
  War.monthWar = function (w) {
    const mine = this.mySide(w);
    if (mine === null || !Frota.cross(w.a, w.b)) return mw0(w);
    if (G.warCall || (G.place && G.place.kind === 'battle')) return;
    if (G.warRest && G.warRest[Diplo.pairKey(w.a, w.b)] > G.day) return;
    if (Frota.mine(w, mine)) mw0(w);
  };
  // a paz traz a frota de volta: quem estava no mar ou em terra volta para a guarnição
  const mp0 = Diplo.makePeace.bind(Diplo);
  Diplo.makePeace = function (a, b, why) {
    const w = Frota.war(a, b), f = w && w.fleet;
    if (f && (f.st === 'sea' || f.st === 'land') && f.n > 0 && G.civs[f.by]) G.civs[f.by].garrison += f.n;
    return mp0(a, b, why);
  };
  // ataques ao seu castelo ou às suas vilas vindos de outro continente: a frota leva dias para atravessar
  const sd0 = Sieges.dayTick.bind(Sieges);
  Sieges.dayTick = function (...a) {
    const r = sd0(...a);
    if (World.isleOf) for (const as of G.assaults || []) {
      if (as.state !== 'march' || as.sea !== undefined) continue;
      const cp = World.capitals[as.att], tc = this.targetCenter(as);
      as.sea = !!(cp && tc && !World.sameIsle(cp.x, cp.y, tc.x, tc.y));
      if (!as.sea) continue;
      const d = Frota.span(cp.x, cp.y, tc.x, tc.y);
      as.day += d;
      if (Math.random() < 0.15) { const lost = U.rint(1, 3); as.str = Math.max(1, as.str - lost); }
      UI.msg(`⛵ O exército de ${Diplo.name(as.att)} vem do outro lado do mar: a frota desembarca em ${daysText(as.day - G.day)} perto de ${this.targetName(as)}.`, 'bad', true);
    }
    return r;
  };
}
