'use strict';
// A Prisão: cada castelo tem a sua (aparece sozinha perto da capital, como a arena e o cemitério). Quem é pego por um guarda
// e escolhe ir preso cumpre a pena que o rei daquele reino decide — o tamanho vem da multa e do jeito do rei (um rei
// rabugento ou desconfiado é duro; um gentil, brando). O herói fica numa cela trancada lá dentro até cumprir a pena:
// a cama de palha passa um mês e a tigela dá a ração. Lá dentro: o corredor com o carcereiro, guardas, braseiros e as
// celas gradeadas, com os moradores que estão presos de verdade.
CIV_STRUCTS.prison = { name: 'Prisão', blocks: true };
ROOM_TYPES.prison = { lay: 'jail', theme: 'stone', name: s => `Prisão de ${CIV_DEFS[s.owner] ? CIV_DEFS[s.owner].short : ''}` };
SHOP_KEEPER.prison = 'jailer';
if (!RANKS.jailer) RANKS.jailer = { m: 'Carcereiro', f: 'Carcereira', order: 6 };
if (!RANK_LOOK.jailer) RANK_LOOK.jailer = '#4a4a52';
if (typeof PEOPLE_OUTFIT !== 'undefined' && !PEOPLE_OUTFIT.jailer) PEOPLE_OUTFIT.jailer = 'apron_leather';
// a prisão é do reino: quem governa muda de lugar (Construir → Reformas → Mover), como o banco, a catedral e a arena
MOVE_ANYWHERE.push('prison'); ANY_NAME.prison = 'na prisão';
{ // guarda o lugar novo da prisão (é montada depois de o jogo salvo ser aplicado: o registro comum da mudança não a acha)
  const rl0 = Urban.relocate.bind(Urban);
  Urban.relocate = function (s, nx, ny, ...r) { const res = rl0(s, nx, ny, ...r); if (s && s.type === 'prison' && typeof s.owner === 'number') { const u = G.urban || (G.urban = {}); (u.prisonAt = u.prisonAt || {})[s.owner] = { x: nx, y: ny }; } return res; };
}
Object.assign(FURN, { bars: { block: true }, straw: { block: true }, chains: {}, bowl: { block: true } });

// a cela do herói (meio da direita) e as celas dos outros presos
const PRISON_CELL = [13, 5], PRISON_OTHERS = [[2, 1], [2, 5], [2, 9], [13, 1], [13, 9], [3, 1], [3, 9]];
// o jeito do rei pesa na pena
const PRISON_HARSH = { rabugento: 1.5, desconfiado: 1.4, ganancioso: 1.3, corajoso: 1.1, gentil: 0.7, alegre: 0.8, leal: 0.9 };

LAYOUTS.jail = function () {
  const items = [
    // corredor: a mesa do carcereiro, a parede de armas, braseiros e tochas
    ['desk', 6, 0, 2, 1], ['weaponrack', 9, 0, 1, 1], ['brazier', 6, 5, 1, 1, { light: 1 }], ['brazier', 9, 5, 1, 1, { light: 1 }],
    ['lamp', 7, -1], ['lamp', 2, -1], ['lamp', 13, -1], ['barrel', 9, 9], ['crate', 6, 9],
    // grades das celas (esquerda e direita)
    ['bars', 5, 0, 1, 3], ['bars', 5, 4, 1, 3], ['bars', 5, 8, 1, 3], ['bars', 10, 0, 1, 3], ['bars', 10, 4, 1, 3], ['bars', 10, 8, 1, 3],
    // palha e correntes nas celas dos outros presos
    ['straw', 0, 0, 2, 1], ['straw', 0, 4, 2, 1], ['straw', 0, 8, 2, 1], ['straw', 14, 0, 2, 1], ['straw', 14, 8, 2, 1],
    ['chains', 4, -1], ['chains', 4, 3], ['chains', 11, 7], ['chains', 11, -1],
    // a cela do herói: cama de palha (passa um mês) e a tigela da ração
    ['straw', 14, 4, 2, 1, { act: 'jailbed' }], ['bowl', 11, 6, 1, 1, { act: 'jailfood' }],
  ];
  return { w: 16, h: 11, doorX: 7.5, items,
    // paredes de pedra entre as celas
    tiles: [[T.IWALL, 0, 3, 6, 1], [T.IWALL, 0, 7, 6, 1], [T.IWALL, 10, 3, 6, 1], [T.IWALL, 10, 7, 6, 1]],
    keeper: [7, 1.3], wander: [[7, 4], [8, 7]] };
};

const Prison = {
  S() { const u = G.urban || (G.urban = {}); return u; },
  cur() { return this.S().prison || null; },               // { ci, until, months, king } enquanto você cumpre a pena
  of(ci) { return World.structs.find(s => s && !s.removed && s.type === 'prison' && s.owner === ci) || null; },
  // uma prisão perto de cada castelo (o mesmo lugar sempre que o mundo é montado)
  init() {
    // o lugar que o rei escolheu (Mover) vale ao carregar: a prisão é montada (ou levada) direto para lá
    const at = this.S().prisonAt || {};
    World.capitals.forEach((cp, c) => {
      if (!cp) return;
      let pr = this.of(c); const w = at[c];
      if (w && !pr && World.areaOk(w.x, w.y, 4, 3)) { pr = World.addStruct('prison', w.x, w.y, 4, 3, c); for (let j = w.y; j < w.y + 3; j++) for (let i = w.x; i < w.x + 4; i++) World.obj[World.idx(i, j)] = 0; }
      else if (w && pr && (pr.x !== w.x || pr.y !== w.y)) Urban.relocate(pr, w.x, w.y, true);
      if (!pr) pr = Arena.place('prison', cp.x, cp.y, 4, 3, c, 9, 20, c * 1.7 + 3.1);
      if (pr) cp.prison = pr;
    });
  },
  // a pena que o rei decide: a multa e o jeito dele
  sentence(ci, bounty) {
    const c = G.civs[ci], k = c && c.ruler === 'npc' ? G.people[c.rulerId] : null, harsh = (k && PRISON_HARSH[k.trait]) || 1;
    return { months: U.clamp(Math.round((1 + bounty / 150) * harsh), 1, 12), king: k, harsh };
  },
  jailed() { return !!this.cur(); },
  // entra na cela (também ao carregar um jogo salvo no meio da pena)
  lockUp() {
    const J = this.cur(), s = J && this.of(J.ci); if (!s) return false;
    if (G.place) Places.exit(true, true);
    if (!Places.enterRoom(s)) return false;
    const pl = G.place; P.x = (pl.fx0 + PRISON_CELL[0] + 0.5) * TILE; P.y = (pl.fy0 + PRISON_CELL[1] + 0.8) * TILE;
    P.mounted = false; P.sailing = false;
    return true;
  },
  // cumpriu a pena: sai pela porta da prisão
  release() {
    const J = this.cur(); if (!J) return;
    this.S().prison = null;
    if (G.place && G.place.type === 'prison') Places.exit(true, true);
    UI.banner('⛓️ Você está livre');
    UI.msg(`⛓️ Você cumpriu ${J.months} ${J.months === 1 ? 'mês' : 'meses'} na Prisão de ${CIV_DEFS[J.ci].short} e foi solto.`, 'gold', true);
    Rumors.add(`${G.name} cumpriu ${J.months} ${J.months === 1 ? 'mês' : 'meses'} de prisão em ${CIV_DEFS[J.ci].short}.`, P.x / TILE, P.y / TILE, { about: 'player' });
  },
  // dormir na palha: passa um mês
  sleep() {
    const J = this.cur(); if (!J) return;
    Game.onNewDay(); P.hp = P.maxHp; P.stamina = Game.maxSt(); P.hunger = Math.max(0, P.hunger - 25);
    if (G.day >= J.until) { this.release(); return; }
    const left = J.until - G.day;
    UI.msg(`🌙 Mais um mês na cela. Faltam ${left} ${left === 1 ? 'mês' : 'meses'}.`, 'bad');
  },
  eat() {
    const J = this.cur(); if (!J) return;
    if (J.fed === G.day) { UI.msg('🥣 A tigela está vazia: a ração vem uma vez por mês.'); return; }
    J.fed = G.day; P.hunger = Math.min(Game.maxHu ? Game.maxHu() : 100, Math.max(P.hunger, 60));
    UI.msg('🥣 Pão duro e água. Melhor que nada.');
  },
  // os presos de verdade nas celas e os guardas no corredor
  fill(src, pl) {
    const inJail = typeof Justice !== 'undefined' ? Justice.jail(src.owner).map(x => G.people[x.pid]) : [];
    const loose = G.people.filter(p => p && p.alive && p.jail > G.day && !inJail.includes(p) && (typeof Justice === 'undefined' || Justice.jailedIn(p) < 0) && (p.civ === src.owner || (p.home && p.home.type === 'village' && World.villages[p.home.idx] && World.villages[p.home.idx].civ === src.owner)));
    const prisoners = [...inJail, ...loose].filter(p => p && p.alive && p.jail > G.day);
    Game.jailOk = true; try { prisoners.slice(0, PRISON_OTHERS.length).forEach((p, i) => {
      const [x, y] = PRISON_OTHERS[i], old = G.spawned.get(p.id);
      const e = Game.spawn('villager', (pl.fx0 + x + 0.5) * TILE, (pl.fy0 + y + 0.85) * TILE, { civ: src.owner, npc: p, leash: 0.3 });
      e.placeNpc = true; e.still = true; e.outside = old && !old.dead && !old.placeNpc ? old : null; if (e.outside) e.outside.inRoom = true;
      G.spawned.set(p.id, e);
    }); } finally { Game.jailOk = false; }
    for (const [x, y] of [[7, 3], [8, 8]]) { const g = Game.spawn('guard', (pl.fx0 + x + 0.5) * TILE, (pl.fy0 + y + 0.8) * TILE, { civ: src.owner, leash: 1.2 }); g.placeNpc = true; }
  },
};

{
  // a prisão aparece junto com o castelo — por último, depois da arena, da catedral, do cemitério e do porto (para não
  // tomar o lugar de nenhum deles)
  const ng0 = Game.newGame.bind(Game);
  Game.newGame = async function (...a) { const r = await ng0(...a); if (G.state === 'play') { try { Prison.init(); } catch (e) { console.error(e); } } return r; };
  // quem cuida dela: o carcereiro, da vila mais perto
  const is0 = Shops.isShop.bind(Shops);
  Shops.isShop = function (s) { if (s && s.type === 'prison') return !s.removed && Work.vi(s) >= 0; return is0(s); };
  // ir preso: a pena do rei, na cela
  const pr0 = Crime.prison.bind(Crime);
  Crime.prison = function (ci) {
    const w = this.wanted(ci), s = Prison.of(ci); if (!w || !s) return pr0(ci);
    const st = Prison.sentence(ci, w.bounty);
    this.clear(ci); UI.close();
    Prison.S().prison = { ci, until: G.day + st.months, months: st.months, king: st.king ? People.full(st.king) : null };
    Prison.lockUp();
    const who = st.king ? `${People.title(st.king)} ${People.full(st.king)}` : `O rei de ${CIV_DEFS[ci].short}`;
    const how = st.harsh > 1.15 ? ', conhecido pela mão pesada,' : st.harsh < 0.95 ? ', conhecido pela clemência,' : '';
    UI.banner(`⛓️ ${st.months} ${st.months === 1 ? 'mês' : 'meses'} de prisão`);
    UI.msg(`⚖️ ${who}${how} sentenciou você a ${st.months} ${st.months === 1 ? 'mês' : 'meses'} na Prisão de ${CIV_DEFS[ci].short}. Durma na palha para os meses passarem.`, 'bad', true);
  };
  // a cela está trancada: ninguém sai antes de cumprir a pena (a não ser o jogo, ao soltar)
  const ex0 = Places.exit.bind(Places);
  Places.exit = function (quiet, force) {
    if (Prison.jailed() && G.place && G.place.type === 'prison' && !force) { UI.msg('🔒 A cela está trancada. Cumpra a pena (durma na palha para os meses passarem).', 'bad'); return; }
    return ex0(quiet);
  };
  const us0 = Places.use.bind(Places);
  Places.use = function (f) {
    if (f && f.act === 'jailbed') { if (Prison.jailed()) Prison.sleep(); else UI.msg('Uma cama de palha de cela.'); return; }
    if (f && f.act === 'jailfood') { if (Prison.jailed()) Prison.eat(); else UI.msg('Uma tigela de ração.'); return; }
    return us0(f);
  };
  const fl0 = Places.furnLabel.bind(Places);
  Places.furnLabel = function (f) {
    if (f && f.act === 'jailbed') return Prison.jailed() ? `Palha da cela — dormir (passa um mês; faltam ${Math.max(0, Prison.cur().until - G.day)})` : 'Palha da cela';
    if (f && f.act === 'jailfood') return 'Tigela — a ração do mês';
    return fl0(f);
  };
  // os presos e os guardas lá dentro
  const pe0 = Places.people.bind(Places);
  Places.people = function (src, d, L) { const r = pe0(src, d, L); if (d && d.lay === 'jail' && G.place) { try { Prison.fill(src, G.place); } catch (e) { console.error(e); } } return r; };
  // o tempo passa sozinho também: cumpriu, sai
  const cu0 = Content2.update.bind(Content2);
  Content2.update = function (dt) { cu0(dt); const J = Prison.cur(); if (J && G.day >= J.until && G.state === 'play') Prison.release(); };
  // jogo salvo no meio da pena: volta para a cela
  const ld0 = Game.load.bind(Game);
  Game.load = async function (...a) {
    const r = await ld0(...a);
    // (a prisão é montada agora, depois de os responsáveis serem distribuídos: o carcereiro de antes volta para ela)
    if (G.state === 'play') { try { Prison.init(); Shops.ensure(); if (Prison.jailed()) Prison.lockUp(); } catch (e) { console.error(e); } }
    return r;
  };

  // ---------------------------------------------------------------- desenho
  const df0 = drawFurn;
  // eslint-disable-next-line no-global-assign
  drawFurn = function (ctx, f, X, Y, time) {
    const w = f.w * TILE, h = f.h * TILE, R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(X + x), Math.round(Y + y), ww, hh); };
    switch (f.k) {
      case 'bars': { // grades de ferro de alto a baixo
        R(w / 2 - 6, 0, 12, h, 'rgba(0,0,0,0.18)');
        for (let k = 3; k < h; k += 7) { R(w / 2 - 7, k, 14, 2, '#3a3a42'); }
        for (const dx of [-6, -1, 4]) { R(w / 2 + dx, -6, 3, h + 4, '#4a4a54'); R(w / 2 + dx, -6, 1, h + 4, '#7a7a86'); }
        return;
      }
      case 'straw': { // monte de palha
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(X + 2, Y + h - 6, w - 4, 5);
        R(2, h / 2 - 2, w - 4, h / 2 - 2, '#b8943a'); R(4, h / 2 - 6, w - 10, 6, '#d0ac4a');
        ctx.strokeStyle = '#8a6a22'; ctx.lineWidth = 1; for (let k = 6; k < w - 6; k += 5) { ctx.beginPath(); ctx.moveTo(X + k, Y + h / 2 - 4); ctx.lineTo(X + k + 3, Y + h - 4); ctx.stroke(); }
        if (f.act === 'jailbed') R(w - 14, h / 2 - 8, 10, 6, '#7a6a5a'); // a manta do herói
        return;
      }
      case 'chains': { // correntes presas na parede
        ctx.strokeStyle = '#6a6a72'; ctx.lineWidth = 2;
        for (const x0 of [10, 22]) { ctx.beginPath(); for (let k = 0; k < 6; k++) { ctx.ellipse(X + x0, Y + 6 + k * 4, 2, 2.5, 0, 0, Math.PI * 2); } ctx.stroke(); R(x0 - 3, 28, 6, 3, '#4a4a52'); }
        return;
      }
      case 'bowl': { // tigela com pão e caneca
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(X + 16, Y + 26, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.ellipse(X + 14, Y + 22, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c89a5a'; ctx.beginPath(); ctx.ellipse(X + 14, Y + 20, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        R(22, 14, 5, 8, '#8a8a92'); R(23, 15, 3, 2, '#5a8ab0');
        return;
      }
    }
    return df0(ctx, f, X, Y, time);
  };
  // por fora: um prédio de pedra com ameias, janelas gradeadas, porta de ferro, torre e a bandeira do reino
  const ds0 = drawStructExtra;
  // eslint-disable-next-line no-global-assign
  drawStructExtra = function (ctx, s, X, Y, time, H) {
    if (s.type !== 'prison') return ds0(ctx, s, X, Y, time, H);
    const { R, shadow, flag, w, h } = H;
    shadow();
    R(6, 14, w - 12, h - 16, '#7a7670'); R(6, 14, w - 12, 5, '#8e8a83'); R(6, h - 6, w - 12, 4, '#5e5a54');
    for (let y = 22; y < h - 8; y += 9) for (let x = 8 + (y % 2 ? 0 : 6); x < w - 10; x += 14) R(x, y, 10, 1, '#6a6660');
    for (let x = 6; x < w - 6; x += 10) R(x, 6, 6, 8, '#7a7670'); // ameias
    // torre no canto
    R(w - 30, -18, 22, h - 2, '#6e6a64'); for (let x = w - 30; x < w - 8; x += 7) R(x, -24, 4, 6, '#6e6a64');
    R(w - 22, -6, 6, 9, '#1e1c22'); for (let k = 0; k < 2; k++) R(w - 21 + k * 3, -6, 1, 9, '#5a5a62');
    flag(w - 20, -40, Game.civColor(typeof s.owner === 'number' ? s.owner : 0));
    // janelas gradeadas
    for (const x of [16, 40]) { R(x, 28, 12, 10, '#1e1c22'); for (let k = 0; k < 3; k++) R(x + 2 + k * 4, 28, 1.5, 10, '#6a6a72'); }
    // porta de ferro com rebites e a placa
    R(w / 2 - 12, h - 30, 18, 26, '#3a3a42'); R(w / 2 - 12, h - 30, 18, 3, '#55555e');
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) R(w / 2 - 9 + j * 10, h - 25 + k * 7, 2, 2, '#8a8a92');
    R(w / 2 - 14, h - 40, 22, 8, '#5a3a1e'); ctx.font = '7px sans-serif'; ctx.fillStyle = '#efe6d2'; ctx.fillText('⛓', X + w / 2 - 6, Y + h - 33);
  };
}

// ---------------------------------------------------------------- subornar o carcereiro
// Na conversa com o carcereiro da prisão de um reino que não é seu: "🔓 Subornar para soltar um preso" abre a lista dos
// presos, cada um com o preço; e, se quem está na cela é você, "🗝️ Subornar para sair da cela" (o dobro).
//  • O preço cresce com a pena que falta (sem data: conta como 12 meses); a amizade com o carcereiro barateia (até −40%).
//  • A chance de ele aceitar: 55% + amizade/200 + a sua relação com o reino/400 (entre 15% e 95%).
//  • Recusou: −10 de amizade e, uma vez em três, ele chama os guardas: você vira procurado no reino (tentativa de suborno).
//  • Aceitou: o ouro vai para o bolso dele, a cela abre e o preso sai grato (+30 de amizade com você). Uma vez em
//    sete a fuga chega ao rei: −15 de relação com o reino.
//  • No seu reino não há suborno: quem decide quem sai é você (Reinado → Leis e justiça).
const JB_LIST = 8, JB_REPORT = 0.35, JB_FOUND = 0.15;
Object.assign(Prison, {
  // o reino da prisão onde a pessoa é carcereira (−1: não é)
  jailOf(p) { const s = p && p.alive && p.rank === 'jailer' ? Shops.workOf(p) : null; return s && s.type === 'prison' && typeof s.owner === 'number' ? s.owner : -1; },
  bribable(p) { const ci = this.jailOf(p), c = G.civs[ci]; return c && !c.dead && c.ruler !== 'player' ? ci : -1; },
  left(x) { return x.until ? Math.max(1, x.until - G.day) : 12; },
  bribeCost(jl, months, self) { return Math.round((60 + 30 * Math.min(12, months)) * (self ? 2 : 1) * (1 - U.clamp(jl.aff || 0, 0, 100) / 250) / 10) * 10; },
  bribeChance(jl, ci) { return U.clamp(0.55 + (jl.aff || 0) / 200 + (G.civs[ci].relation || 0) / 400, 0.15, 0.95); },
  prisoners(ci) { return Justice.jail(ci).map(x => ({ x, p: G.people[x.pid] })).filter(o => o.p && o.p.alive); },
  // a tentativa: paga e abre a cela, ou recusa (e às vezes denuncia)
  bribeTry(jl, ci, cost, open) {
    if (P.gold < cost) return { text: `Por menos de ${cost} 🪙 eu não arrisco o meu pescoço.`, note: `Você tem ${P.gold} 🪙.` };
    const k = CIV_DEFS[ci].short;
    if (Math.random() >= this.bribeChance(jl, ci)) {
      People.addAff(jl, -10);
      if (Math.random() < JB_REPORT) { Crime.commit(ci, 'tentar subornar o carcereiro', 150, null, null, true); return { text: 'Guardas! Este aqui quer comprar a chave das celas!', note: `Recusou e denunciou você: agora você é procurado em ${k}.` }; }
      return { text: 'Não, não... eu gosto do meu emprego. Vou fingir que não ouvi isso.', note: 'Recusou (−10 de amizade). Mais amizade com ele ajuda a aceitar e barateia.' };
    }
    P.gold -= cost; jl.purse = People.purse(jl) + cost; People.addAff(jl, 5);
    const r = open();
    if (Math.random() < JB_FOUND) { const c = G.civs[ci]; c.relation = Math.max(-100, (c.relation || 0) - 15); r.note += ` A fuga chegou aos ouvidos do rei de ${k}: −15 de relação com o reino.`; }
    return r;
  },
  bribeFree(jl, pid) {
    const ci = this.bribable(jl); if (ci < 0) return null;
    const o = this.prisoners(ci).find(o => o.p.id === pid); if (!o) return { text: 'Esse aí não está mais aqui.' };
    const q = o.p;
    return this.bribeTry(jl, ci, this.bribeCost(jl, this.left(o.x)), () => {
      Justice.release(q, ci, true); People.addAff(q, 30); q.met = true;
      const e = G.spawned.get(q.id); if (e && e.placeNpc) { e.dead = true; G.spawned.delete(q.id); if (e.outside && !e.outside.dead) { e.outside.inRoom = false; G.spawned.set(q.id, e.outside); } }
      Rumors.add(`${People.full(q)} sumiu da prisão de ${CIV_DEFS[ci].short} durante a noite.`, P.x / TILE, P.y / TILE, { tone: 0 });
      return { text: 'Shh... Hoje à noite a porta da cela fica sem tranca. Eu não vi nada.', note: `🔓 ${People.full(q)} saiu da prisão de ${CIV_DEFS[ci].short} e ficou grat${q.sex === 'f' ? 'a' : 'o'} a você (+30 de amizade).` };
    });
  },
  bribeSelf(jl) {
    const J = this.cur(), ci = this.bribable(jl); if (!J || ci !== J.ci) return null;
    return this.bribeTry(jl, ci, this.bribeCost(jl, Math.max(1, J.until - G.day), true), () => {
      this.S().prison = null;
      if (G.place && G.place.type === 'prison') Places.exit(true, true);
      UI.banner('🗝️ Fora da cela');
      return { text: 'A porta dos fundos dá para o beco. Suma daqui antes da troca da guarda.', note: `🗝️ Você saiu da Prisão de ${CIV_DEFS[ci].short} antes de cumprir a pena.`, out: true };
    });
  },
});
{
  // a conversa com o carcereiro
  const ac0 = Lifesim.acts.bind(Lifesim);
  Lifesim.acts = function (p, acts) {
    ac0(p, acts);
    const ci = Prison.bribable(p); if (ci < 0) return;
    const J = Prison.cur();
    if (J && J.ci === ci) acts.push(['jbSelf', `🗝️ Subornar para sair da cela — ${Prison.bribeCost(p, Math.max(1, J.until - G.day), true)} 🪙`]);
    const L = Prison.prisoners(ci); if (!L.length) return;
    if (UI.sel.jbOpen !== p.id) { acts.push(['jbList', `🔓 Subornar para soltar um preso (${L.length} na prisão)`]); return; }
    acts.push(['jbList', '🔓 Fechar a lista dos presos']);
    for (const { x, p: q } of L.slice(0, JB_LIST)) acts.push([`jbFree:${q.id}`, `🔓 Soltar ${UI.esc(People.full(q))} — ${Prison.bribeCost(p, Prison.left(x))} 🪙<small class="jb-why">${UI.esc(x.why || 'ordem do rei')}${x.until ? ` · faltam ${Prison.left(x)} ${Prison.left(x) === 1 ? 'mês' : 'meses'}` : ' · sem data para sair'}</small>`]);
  };
  const tk0 = UI.talkAct.bind(UI);
  UI.talkAct = function (d) {
    const op = (d && d.op) || '';
    if (op !== 'jbList' && op !== 'jbSelf' && !op.startsWith('jbFree:')) return tk0(d);
    const p = People.get(+d.id); if (!p) return;
    if (op === 'jbList') { this.sel.jbOpen = this.sel.jbOpen === p.id ? null : p.id; return this.showTalk(p.id, this.sel.jbOpen ? { text: 'Fale baixo. Quem você quer ver do lado de fora?', note: `A chance de ${p.name} aceitar: ~${Math.round(Prison.bribeChance(p, Prison.bribable(p)) * 100)}%.` } : null); }
    this.sel.jbOpen = null;
    const r = op === 'jbSelf' ? Prison.bribeSelf(p) : Prison.bribeFree(p, +op.slice(7));
    this.showTalk(p.id, r);
  };
}
