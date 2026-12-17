'use strict';
// Serviços, o que acontece por trás da página (a página é services.js):
//  • 🗡️ Fora da lei: contratar um bandido (dos bandos perto de você) ou um matador de aluguel das vilas para roubar ou
//    assassinar alguém que você conhece. O serviço acontece no mês seguinte. Deu certo: a vítima morre (ou perde parte
//    do que tem e metade vem para você). Deu errado: o contratado é preso ou morto e pode contar quem pagou (os leais
//    calam; os gananciosos e os tímidos falam): a família da vítima vira sua inimiga e o reino põe a sua cabeça a prêmio.
//  • ⚔️ As missões das companhias de mercenários que você contratou:
//     🛡️ Defender um lugar: a sua vila, o seu castelo, a sua fortaleza ou o lugar onde você está. Os homens ficam de
//        guarda lá (aparecem quando você passa por perto) e entram na defesa quando um exército ataca o lugar.
//     🚶 Andar comigo: o capitão e dois homens seguem você, sem ocupar as vagas dos capangas.
//     ⚔️ Guerra: somam ao seu exército nas guerras e, num golpe, seguram a guarda real.
const CONTRACT_KINDS = { rob: { icon: '💰', name: 'Roubar', verb: 'roubar' }, kill: { icon: '🗡️', name: 'Assassinar', verb: 'matar' } };
const MERC_JOBS = {
  defesa: { icon: '🛡️', name: 'Defender um lugar', short: 'Defender', desc: 'ficam de guarda no lugar que você escolher e defendem quando atacarem' },
  escolta: { icon: '🚶', name: 'Andar comigo', short: 'Comigo', desc: 'o capitão e dois homens seguem você (não ocupam as vagas dos capangas)' },
  guerra: { icon: '⚔️', name: 'Guerra', short: 'Guerra', desc: 'somam ao seu exército nas guerras' },
};

const Contracts = {
  S() { const u = G.urban || (G.urban = {}); return u.contracts || (u.contracts = { list: [], log: [], seq: 1 }); },
  log(t) { const L = this.S().log; L.unshift({ day: G.day, t }); if (L.length > 14) L.length = 14; },
  isKing(p) { return G.civs.some(c => c && !c.dead && c.rulerId === p.id); },
  importance(p) { return this.isKing(p) ? 4 : NOBLE_RANKS.includes(p.rank) ? 3 : (p.rank === 'knight' || Chiefdom.vilOf(p) >= 0) ? 2 : 1; },
  // quão difícil é chegar até a vítima (guardas, escolta)
  guard(p) { return [0, 0, 0.12, 0.22, 0.4][this.importance(p)]; },
  killCost(p) { return [0, 250, 700, 1600, 5000][this.importance(p)]; },
  // de onde sai o roubo: a riqueza da família (se ela tem) ou a bolsa da pessoa
  rich(p) { const f = Families.of(p); return f && !f.player && (f.wealth || 0) > 60 ? f : null; },
  loot(p) { const f = this.rich(p); return Math.round(f ? f.wealth : People.purse(p)); },
  robCost(p) { return Math.round(120 + Math.min(1500, this.loot(p) * 0.08)); },
  busy() { return new Set(this.S().list.flatMap(c => ['p' + c.tid, 'a' + c.aid])); },
  // as vítimas: quem você conhece (para roubar, só quem tem o que levar)
  targets(kind) {
    const B = this.busy();
    const L = People.living().filter(p => p.alive && p.age >= 16 && p.met && !p.kin && p.spouse !== 'player' && !p.capanga && !(p.jail > G.day) && !B.has('p' + p.id) && (kind !== 'rob' || this.loot(p) > 40));
    return (kind === 'rob' ? L.sort((a, b) => this.loot(b) - this.loot(a)) : L.sort((a, b) => this.importance(b) - this.importance(a) || (a.aff || 0) - (b.aff || 0))).slice(0, 150);
  },
  // quem aceita: bandidos dos acampamentos mais perto de você e matadores de aluguel das vilas
  agents() {
    const B = this.busy(), px = P.x / TILE, py = P.y / TILE, out = [];
    const ok = p => p && p.alive && !(p.jail > G.day) && !p.capanga && !p.kin && p.spouse !== 'player' && !p.hit && !p.mercCo && !B.has('a' + p.id) && p.age >= 18;
    if (typeof Bands !== 'undefined') World.camps.map((c, i) => ({ c, i, d: U.dist(px, py, c.x, c.y) })).filter(x => !x.c.cleared).sort((a, b) => a.d - b.d).slice(0, 3)
      .forEach(x => { for (const p of Bands.members('camp' + x.i)) if (ok(p)) out.push(p); });
    const hit = G.people.filter(p => ok(p) && !p.band && ['mercenary', 'hunter', 'wanderer', 'beggar', 'soldier'].includes(p.rank) && (p.job === undefined || p.job === null) && !People.isCourt(p) && !(G.spawned.get(p.id) && !G.spawned.get(p.id).dead))
      .map(p => ({ p, s: (p.rank === 'mercenary' ? 3 : 1) + (p.trait === 'ganancioso' ? 2 : 0) + ((TRAITS[p.trait] || {}).fights ? 1 : 0) + U.hash2(p.id, G.day, 5) * 2 })).sort((a, b) => b.s - a.s).slice(0, 4).map(x => x.p);
    return [...new Set([...out.slice(0, 6), ...hit])].slice(0, 10);
  },
  skill(p) { const st = typeof Progress !== 'undefined' && Progress.stats ? Progress.stats(p) || {} : {}; return U.clamp(((st.str || 40) - 40) / 200 + (p.band ? 0.08 : 0) + (p.rank === 'mercenary' ? 0.12 : 0) + ((TRAITS[p.trait] || {}).fights ? 0.05 : 0), -0.05, 0.3); },
  // se for pego, conta quem pagou?
  talks(p) { return p.trait === 'leal' ? 0.2 : p.trait === 'ganancioso' ? 0.7 : p.trait === 'timido' ? 0.65 : 0.45; },
  talkName(p) { const t = this.talks(p); return t < 0.3 ? 'cala a boca' : t > 0.6 ? 'fala fácil' : 'pode falar'; },
  chance(kind, t, a) { const g = kind === 'kill' ? this.guard(t) : Math.min(0.25, this.loot(t) / 25000) + this.guard(t) / 2; return U.clamp((kind === 'kill' ? 0.5 : 0.6) + this.skill(a) - g, 0.05, 0.9); },
  cost(kind, t) { return kind === 'kill' ? this.killCost(t) : this.robCost(t); },
  // a vítima de um serviço (jogo salvo antigo: o roubo era de uma família inteira)
  oldRob(c) { return c.kind === 'rob' && !c.pp; },
  target(c) { return this.oldRob(c) ? Families.get(c.tid) : People.get(c.tid); },
  tName(c, t) { return this.oldRob(c) ? Families.name(t) : People.full(t); },
  order(kind, tid, aid) {
    const t = People.get(tid), a = People.get(aid);
    if (!CONTRACT_KINDS[kind] || !t || !a) { UI.msg('Escolha a vítima e quem vai fazer o serviço.', 'bad'); return false; }
    const B = this.busy(); if (B.has('a' + a.id)) { UI.msg(`${People.full(a)} já tem um serviço seu.`, 'bad'); return false; }
    const cost = this.cost(kind, t); if (P.gold < cost) { UI.msg(`O serviço custa ${cost.toLocaleString('pt-BR')} 🪙.`, 'bad'); return false; }
    P.gold -= cost; Sound.play('coin');
    const S = this.S(); S.list.push({ id: S.seq++, kind, tid, aid, pp: 1, day: G.day, cost, ch: this.chance(kind, t, a) });
    this.log(`${CONTRACT_KINDS[kind].icon} Você pagou ${cost.toLocaleString('pt-BR')} 🪙 a ${People.full(a)} para ${CONTRACT_KINDS[kind].verb} ${People.full(t)}.`);
    UI.msg(`${CONTRACT_KINDS[kind].icon} ${People.full(a)} pegou as moedas: "No mês que vem está feito."`, 'gold', true);
    return true;
  },
  monthTick() {
    const S = this.S(), left = [];
    for (const c of S.list) { if (c.day >= G.day) { left.push(c); continue; } try { this.resolve(c); } catch (e) { console.error(e); } }
    S.list = left;
  },
  resolve(c) {
    const t = this.target(c), a = People.get(c.aid);
    if (!t || (!this.oldRob(c) && !t.alive)) { if (a && a.alive) a.purse = People.purse(a) + Math.round(c.cost * 0.5); P.gold += Math.round(c.cost * 0.5); this.log(`↩️ O alvo sumiu antes do serviço: metade do dinheiro voltou.`); return; }
    if (!a || !a.alive || a.jail > G.day) { P.gold += c.cost; this.log(`↩️ ${a ? People.full(a) : 'O contratado'} não pôde fazer o serviço: o dinheiro voltou.`); return; }
    const name = this.tName(c, t), fam = this.oldRob(c) ? t : Families.of(t);
    if (Math.random() < c.ch) {
      a.purse = People.purse(a) + Math.round(c.cost * 0.5);
      if (c.kind === 'kill') {
        People.die(t, 'assassinado por um matador de aluguel');
        const m = `🗡️ Serviço feito: ${name} foi encontrad${t.sex === 'f' ? 'a' : 'o'} morto${t.sex === 'f' ? 'a' : ''}. Ninguém sabe quem pagou.`;
        this.log(m); UI.msg(m, 'gold', true); Progress.diary(`🗡️ Mandou matar ${name}.`);
        if (t.home && t.home.type === 'village') Rumors.atV(t.home.idx, `${name} foi assassinad${t.sex === 'f' ? 'a' : 'o'}! Procuram quem fez isso.`);
      } else {
        // leva da família rica (ou da bolsa de quem não tem)
        const f = this.oldRob(c) ? t : this.rich(t), base = f ? f.wealth || 0 : People.purse(t), loss = Math.round(base * U.rnd(0.2, 0.35));
        if (f) f.wealth = Math.max(0, (f.wealth || 0) - loss); else t.purse = Math.max(0, People.purse(t) - loss);
        const mine = Math.round(loss * 0.5); P.gold += mine;
        const m = `💰 Serviço feito: ${People.full(a)} roubou ${loss.toLocaleString('pt-BR')} 🪙 de ${name}. A sua parte: ${mine.toLocaleString('pt-BR')} 🪙.`;
        this.log(m); UI.msg(m, 'gold', true);
        const vi = f && typeof f.seat === 'number' ? f.seat : !this.oldRob(c) && t.home && t.home.type === 'village' ? t.home.idx : -1;
        if (vi >= 0) Rumors.atV(vi, `Roubaram ${name}: levaram ${loss} 🪙!`);
      }
      if (Math.random() < 0.08) this.expose(c, a, fam, 'gastou demais na taverna e se gabou do serviço');
      return;
    }
    // deu errado: preso ou morto — e pode contar quem pagou
    const ci = fam && fam.civ >= 0 ? fam.civ : Justice.civOf(a);
    const dies = c.kind === 'kill' && Math.random() < 0.35;
    if (dies) People.die(a, `morto tentando ${CONTRACT_KINDS[c.kind].verb} ${name}`);
    else if (ci >= 0) Justice.toJail(a, ci, `tentou ${CONTRACT_KINDS[c.kind].verb} ${name}`, 8);
    const m = `${CONTRACT_KINDS[c.kind].icon} O serviço contra ${name} deu errado: ${People.full(a)} ${dies ? 'morreu na tentativa' : 'foi pego e está preso'}.`;
    this.log(m); UI.msg(m, 'bad', true);
    if (Math.random() < (dies ? 0.25 : this.talks(a))) this.expose(c, a, fam, dies ? 'acharam com ele a bolsa das suas moedas' : 'arrancaram dele quem pagou');
  },
  // a família da vítima descobre que foi você
  expose(c, a, fam, how) {
    const t = this.target(c), name = t ? this.tName(c, t) : '?';
    const m = `🗣️ A ${fam && !fam.player ? Families.name(fam) : 'família da vítima'} descobriu (${how}): foi você quem mandou ${CONTRACT_KINDS[c.kind].verb} ${name}.`;
    this.log(m); UI.msg(m, 'bad', true); Progress.diary(m);
    if (fam && !fam.player) {
      for (const p of Families.members(fam)) p.aff = Math.max(-100, (p.aff || 0) - 60);
      const h = Families.head(fam) || Families.adults(fam)[0]; if (h) Court.npcWar(h);
    }
    const ci = fam && fam.civ >= 0 ? fam.civ : -1;
    if (ci >= 0) Crime.commit(ci, `mandar ${CONTRACT_KINDS[c.kind].verb} ${name}`, c.kind === 'kill' ? 400 : 180, null, null, true);
    const king = c.kind === 'kill' ? G.civs.find(k => k && k.rulerId === c.tid) : null; if (king) Game.addRelation(king.id, -60);
  },
};

// ---------------------------------------------------------------- as missões dos mercenários
const MercJobs = {
  live: {}, // companhias com homens de guarda na tela agora (só enquanto joga)
  // o lugar que a companhia defende (se ainda é seu)
  post(id) { const c = Mercs.co(id); return c.order === 'defesa' && c.post && Guards.valid(c.post) ? c.post : null; },
  // os dois homens que andam com o capitão
  men(id) {
    const c = Mercs.co(id); c.men = (c.men || []).filter(i => { const p = People.get(i); return p && p.alive; });
    while (c.men.length < 2) {
      const p = People.create({ rank: 'mercenary', civ: -1, home: { type: 'wild' }, age: U.rint(20, 45), trait: U.pick(['corajoso', 'leal', 'ganancioso', 'rabugento']) });
      p.mercCo = id; p.equip.weapon = 'iron_sword'; c.men.push(p.id);
    }
    return c.men.map(i => People.get(i));
  },
  // quem da companhia está seguindo você agora
  escort(id) { const c = Mercs.co(id); return [c.leader, ...(c.men || [])].map(i => i !== null && i !== undefined ? People.get(i) : null).filter(p => p && p.alive && p.capanga && p.mercEscort === id); },
  escorts() { return MERC_CO.reduce((n, d) => n + this.escort(d.id).length, 0); },
  set(id, o, post) {
    const c = Mercs.co(id), d = Mercs.def(id); if (c.emp !== 'player' || !MERC_JOBS[o]) return false;
    if (o === 'defesa' && (!post || !Guards.valid(post))) { UI.msg('Escolha um lugar seu para a companhia defender.', 'bad'); return false; }
    this.undo(id);
    if (o === 'escolta') for (const p of [Mercs.leader(id), ...this.men(id)]) { if (p.capanga) continue; p.capanga = true; p.mercEscort = id; p.loyal = Math.max(p.loyal || 0, 60); Game.spawnCapanga(p); }
    if (o === 'defesa') c.post = post.kind === 'spot' ? { kind: 'spot', x: post.x, y: post.y } : Object.assign({}, post, { mine: Guards.mine(post) });
    c.order = o;
    UI.msg(`${d.icon} ${d.name}: ${MERC_JOBS[o].icon} ${MERC_JOBS[o].name}${o === 'defesa' ? ' — ' + Guards.name(c.post) : ''}.`, 'gold');
    return true;
  },
  // desfaz a missão de antes (volta para a guerra)
  undo(id) {
    const c = Mercs.co(id);
    if (c.gar) { const k = G.civs[c.gar.ci]; if (k) k.garrison = Math.max(0, k.garrison - c.gar.n); c.gar = null; } // (a guarnição de antes)
    for (const p of this.escort(id)) { p.capanga = false; p.mercEscort = null; Guards.despawn(p); }
    this.recall(id);
    c.order = 'guerra'; c.post = null;
  },
  // os homens de guarda saem da tela
  recall(id) { for (const e of G.ents) if (!e.dead && e.mercCo === id) { e.dead = true; if (e.npc && G.spawned.get(e.npc.id) === e) G.spawned.delete(e.npc.id); } this.live[id] = false; },
  // quantos aparecem de guarda (o resto fica no acampamento deles)
  count(id) { return U.clamp(Math.ceil(Mercs.power(id) / 4), 2, 6); },
  // os homens aparecem no lugar quando você passa por perto (e somem quando vai embora)
  ambient() {
    if (G.dungeon || G.place) return;
    const px = P.x / TILE, py = P.y / TILE;
    for (const d of MERC_CO) {
      if (Mercs.co(d.id).emp !== 'player') continue;
      const post = this.post(d.id); if (!post) continue;
      const s = Guards.spot(post), dd = U.dist(px, py, s.x, s.y);
      if (this.live[d.id]) { if (dd > 46) this.live[d.id] = false; continue; }
      if (dd < 30) this.spawn(d.id, s);
    }
  },
  spawn(id, s) {
    const d = Mercs.def(id), n = this.count(id), L = Mercs.leader(id), busy = G.spawned.get(L.id);
    this.live[id] = true;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, r = k ? 2.6 : 0.8, sp = freeSpotNear((s.x + Math.cos(a) * r) * TILE, (s.y + Math.sin(a) * r) * TILE, 2 * TILE);
      const cap = !k && !(busy && !busy.dead), e = Game.spawn('sentry', sp.x, sp.y, cap ? { leash: 7, npc: L } : { leash: 7 });
      e.aggroOv = 11; e.mercCo = id;
      if (cap) G.spawned.set(L.id, e); else e.name = `Mercenário · ${d.name}`;
    }
  },
  // força dos mercenários que defendem o lugar atacado (batalhas resolvidas longe de você)
  power(post) { let n = 0; for (const d of MERC_CO) { const pp = Mercs.co(d.id).emp === 'player' ? this.post(d.id) : null; if (pp && Guards.same(pp, post)) n += Mercs.power(d.id) * 0.6; } return n; },
  monthTick() {
    for (const d of MERC_CO) {
      const c = Mercs.co(d.id);
      if (c.emp !== 'player') { if (c.order && c.order !== 'guerra' || c.gar || c.post || this.escort(d.id).length) this.undo(d.id); continue; }
      const o = Mercs.mission(d.id);
      if (o === 'defesa' && !this.post(d.id)) { this.undo(d.id); UI.msg(`${d.icon} ${d.name} perdeu o lugar que defendia e voltou para a guerra.`, 'bad'); }
      if (o === 'escolta' && !this.escort(d.id).length) this.undo(d.id);
    }
  },
};

{
  // a companhia dispensada (ou que trocou de lado) larga a missão
  const dm0 = Mercs.dismiss.bind(Mercs);
  Mercs.dismiss = function (id) { try { MercJobs.undo(id); } catch (e) { console.error(e); } return dm0(id); };
  // os capitães e os homens das companhias não aparecem como matadores de aluguel
  const ld0 = Mercs.leader.bind(Mercs);
  Mercs.leader = function (id) { const p = ld0(id); p.mercCo = id; return p; };
  // quem anda com você não ocupa a vaga de um capanga
  const fc0 = Game.followerCap.bind(Game);
  Game.followerCap = function () { return fc0() + MercJobs.escorts(); };
  // os homens de guarda aparecem junto com os capangas de guarda
  const am0 = Guards.ambient.bind(Guards);
  Guards.ambient = function (...a) { am0(...a); try { MercJobs.ambient(); } catch (e) { console.error(e); } };
  // e entram na defesa quando um exército ataca o lugar
  const gp0 = Guards.power.bind(Guards);
  Guards.power = function (target) {
    const post = target.kind === 'gate' ? { kind: 'castle', civ: target.civ } : target.kind === 'village' ? { kind: 'village', vi: target.vi } : null;
    return gp0(target) + (post ? MercJobs.power(post) : 0);
  };
  // cada homem de guarda que morre é um a menos na companhia
  const kl0 = Game.kill.bind(Game);
  Game.kill = function (e, src) { if (e && !e.dead && e.mercCo && !e.npc) { const c = Mercs.co(e.mercCo); if (c) c.size = Math.max(3, c.size - 1); } return kl0(e, src); };
  Month.on('Contracts.monthTick', () => { Contracts.monthTick(); MercJobs.monthTick(); });
  // jogo salvo antigo: as ordens de antes (reserva, caçar bandidos, saquear) viram guerra; a guarnição vira defender o castelo
  const lo0 = Game.load.bind(Game);
  Game.load = async function (...a) {
    const r = await lo0(...a); if (G.state !== 'play') return r;
    for (const d of MERC_CO) {
      const c = Mercs.co(d.id), ci = c.gar ? c.gar.ci : -1;
      if (c.order === 'guarda') { MercJobs.undo(d.id); if (c.emp === 'player' && G.civs[ci] && G.civs[ci].ruler === 'player') { c.order = 'defesa'; c.post = { kind: 'castle', civ: ci, mine: true }; } }
      else if (c.order && !MERC_JOBS[c.order]) c.order = 'guerra';
    }
    MercJobs.live = {};
    return r;
  };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'mercJob') { if (d.o === 'defesa') { this.showMercPost(d.k); return; } MercJobs.set(d.k, d.o); this.refresh(); return; }
    if (a === 'mercPost') { if (MercJobs.set(d.k, 'defesa', Guards.decode(d.p))) { this.sel.olTab = 'merc'; this.sel.knav = 'x:outlaw'; this.showKingdom(); } return; }
    if (a !== 'ct') return a0(a, d);
    const S = this.sel;
    if (d.op === 'k') { S.ctK = d.k; S.ctT = null; }
    if (d.op === 't') S.ctT = +d.i;
    if (d.op === 'a') S.ctA = +d.i;
    if (d.op === 'go') { if (Contracts.order(CONTRACT_KINDS[S.ctK] ? S.ctK : 'rob', S.ctT, S.ctA)) { S.ctT = null; S.ctA = null; } }
    this.refresh();
  };
  // a janela pequena: onde a companhia vai defender
  UI.showMercPost = function (id) {
    const d = Mercs.def(id), cur = MercJobs.post(id);
    const row = (post, sub, ic) => `<button class="rrow" data-act="mercPost" data-k="${id}" data-p="${Guards.key(post)}" ${cur && Guards.same(cur, post) ? 'disabled' : ''}><span class="ri">${ic}</span>
      <span><b>${post.kind === 'spot' ? 'Aqui, onde você está' : this.esc(Guards.name(post))}</b><small>${sub}</small></span><span class="rs ok">${cur && Guards.same(cur, post) ? 'Defendendo' : 'Escolher'}</span></button>`;
    const mine = Guards.places().map(post => row(post, post.kind === 'village' ? 'sua vila · entram na defesa se a vila for atacada' : post.kind === 'fort' ? 'sua fortaleza' : 'seu castelo · entram na defesa se o castelo for atacado', post.kind === 'village' ? '🏘️' : '🏰')).join('');
    this.open(`${d.icon} Onde ${d.name} vai defender?`, `<p class="dt-desc">${MercJobs.count(id)} homens ficam de guarda no lugar (aparecem quando você passa por perto) e enfrentam bandidos, rebeldes e soldados inimigos.</p>
      <div class="list">${row(Guards.here(), 'ficam de guarda neste ponto do mapa', '📍')}${mine || '<p class="muted">Você não tem vila, castelo nem fortaleza. Escolha o lugar onde está.</p>'}</div>
      <div class="btns"><button data-act="mercs">← Voltar aos mercenários</button></div>`, 'showMercPost', [id]);
  };
}
