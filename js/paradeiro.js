'use strict';
// Paradeiro: ninguém está em dois lugares ao mesmo tempo.
//  • Quem anda lá fora (na rua, no campo, seguindo você) não aparece dentro do lugar em que você entra — a não ser que
//    trabalhe ali (o dono no balcão, os trabalhadores, o padre na capela, a corte e o rei no castelo): esses vão para o
//    posto deles.
//  • A sua família está num lugar só: sendo rei, no castelo do seu reino principal; senão, na sua casa principal (a maior).
//    Ela não aparece nas outras casas nem na sala do trono de outro castelo.
//  • A família real dos outros reinos mora no castelo: fora dos Jogos, não aparece no camarote da arena.
//  • No dia das Olimpíadas, todos os reis estão nos Jogos: nenhum está no trono.
// Cada sala chama quem deve estar lá dentro (interior.js, olimpiada.js...); no fim, Where.sweep tira quem está em outro
// lugar (a pessoa de fora volta a ser ela, onde estava).
const Where = {
  gamesOn() { if (typeof Games === 'undefined') return false; const S = Games.S(); return !!(S && S.on && S.host >= 0); },
  // os reis de agora (de reinos que não são seus)
  kingOf(p) { return p ? G.civs.find(c => c && !c.dead && c.ruler !== 'player' && c.rulerId === p.id) || null : null; },
  isFamily(p) { return !!p && !p.capanga && (p.spouse === 'player' || (p.kin === 'child' && !p.grown) || (p.home && p.home.type === 'player')); },
  // a casa da família: a maior das suas casas (a de número menor, no empate)
  familyHome() {
    let best = null, ba = -1;
    for (const s of World.structs) {
      if (!s || s.removed || s.hidden || s.owner !== 'player') continue;
      const d = typeof ROOM_TYPES !== 'undefined' && ROOM_TYPES[s.type]; if (!d || d.lay !== 'home') continue;
      const a = s.w * s.h; if (a > ba || (a === ba && best && s.id < best.id)) { best = s; ba = a; }
    }
    return best;
  },
  familySpot() {
    const m = typeof Reign !== 'undefined' ? Reign.main() : null;
    if (m && World.capitals[m.id]) return 'castle:' + m.id;
    const h = this.familyHome(); return h ? 'home:' + h.id : null;
  },
  // onde a pessoa está agora (null: em lugar nenhum fixo — pode ser encontrada onde fizer sentido)
  spot(p) {
    if (!p || !p.alive) return null;
    if (this.gamesOn() && this.kingOf(p)) return 'games';
    if (this.isFamily(p)) return this.familySpot();
    // a família real dos outros reinos mora no castelo (o rei, a rainha e os herdeiros)
    if (p.home && p.home.type === 'castle' && ['ruler', 'consort', 'heir'].includes(p.rank)) return 'castle:' + p.home.civ;
    if (this.kingOf(p)) return 'castle:' + p.civ;
    return null;
  },
  // o lugar em que você está
  here() {
    const pl = G.place; if (!pl || !pl.src) return 'street';
    if (pl.lay === 'coliseum' && typeof Oly !== 'undefined' && Oly.on(pl.src.owner)) return 'games';
    if (pl.lay === 'throne') return 'castle:' + pl.src.owner;
    if (pl.lay === 'home') return 'home:' + pl.src.id;
    return 'room:' + pl.src.id;
  },
  // trabalha neste lugar? (o posto dele é aqui)
  worksHere(p, src) {
    if (!p || !src) return false;
    if ((src.okey && p.shop === src.okey) || p.job === src.id || (src.okey && p.port === src.okey)) return true;
    if (src.type === 'castle') {
      if ((p.home && p.home.type === 'castle' && p.home.civ === src.owner) || this.kingOf(p)) return true;
      const c = G.civs[src.owner]; if (!c) return false;
      if (c.ruler === 'player') return typeof Court !== 'undefined' && Object.values(Court.council(src.owner) || {}).includes(p.id);
      return typeof Politics !== 'undefined' && Politics.circlePeople(src.owner).some(x => x.p === p);
    }
    if ((src.type === 'chapel' || src.type === 'cathedral') && p.rank === 'priest') return true;
    try { if (typeof Shops !== 'undefined' && Shops.keeper(src) === p) return true; } catch (e) { /* (lugar sem dono) */ }
    return false;
  },
  // por que a pessoa não pode estar aqui dentro (null: pode)
  elsewhere(p, e) {
    const pl = G.place, sp = this.spot(p), h = this.here();
    if (sp && sp !== h) return sp === 'games' ? 'games' : 'away';
    // andando lá fora: só entra quem trabalha aqui (a família, que tem o lugar dela, conta como "aqui")
    if (e && e.outside && !e.outside.dead && !(sp && sp === h) && !this.worksHere(p, pl && pl.src)) return 'street';
    return null;
  },
  // tira de dentro da sala quem está em outro lugar (a pessoa de fora volta a ser ela)
  sweep() {
    if (!G.place) return 0;
    let n = 0, king = null;
    for (const e of G.ents) {
      if (e.dead || !e.placeNpc || !e.npc) continue;
      const why = this.elsewhere(e.npc, e); if (!why) continue;
      if (why === 'games' && G.place.lay === 'throne') king = e.npc;
      e.dead = true; n++;
      const id = e.npc.id;
      if (G.spawned.get(id) === e) { G.spawned.delete(id); if (e.outside && !e.outside.dead) { e.outside.inRoom = false; G.spawned.set(id, e.outside); } }
      else if (e.outside && !e.outside.dead) e.outside.inRoom = false;
    }
    if (n) G.ents = G.ents.filter(e => !e.dead);
    if (king && typeof Games !== 'undefined') { const hs = Games.S().host; UI.msg(`👑 ${People.full ? People.full(king) : king.name} não está no trono: foi às Olimpíadas${CIV_DEFS[hs] ? ` em ${CIV_DEFS[hs].short}` : ''}.`); }
    return n;
  },
};
{
  // depois de cada sala chamar quem está lá dentro
  const pp0 = Places.people.bind(Places);
  Places.people = function (...a) { const r = pp0(...a); try { Where.sweep(); } catch (e) { console.error(e); } return r; };
  const er0 = Places.enterRoom.bind(Places);
  Places.enterRoom = function (...a) { const r = er0(...a); try { Where.sweep(); } catch (e) { console.error(e); } return r; };
}
