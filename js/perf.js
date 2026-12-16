'use strict';
// Desempenho: a virada do mês não pode travar o jogo.
//  • Cores: cada cor "#rrggbb" é convertida uma vez só (o minimapa e o desenho pedem a mesma cor milhares de vezes).
//  • Famílias: um índice família → pessoas, refeito quando alguém nasce, casa ou entra numa casa (e a cada quadro, por
//    segurança). Antes, cada consulta percorria todas as pessoas do mundo.
//  • Minimapa: durante o jogo ele é refeito aos poucos (alguns milissegundos por quadro) em vez de tudo de uma vez.
//  • Moradores das vilas: um índice vila → pessoas, válido enquanto ninguém nasce, morre ou muda de casa.

{
  const hx = new Map(), h0 = U.hexRgb;
  U.hexRgb = hex => { let v = hx.get(hex); if (!v) { v = h0(hex); if (hx.size < 5000) hx.set(hex, v); } return v; };
}

const Perf = {
  // ---------------------------------------------------------------- famílias
  famIdx: null, famN: -1, famArr: null,
  famIndex() {
    if (this.famIdx && this.famN === G.people.length && this.famArr === G.people) return this.famIdx;
    const m = new Map(); for (const p of G.people) { let a = m.get(p.fam); if (!a) m.set(p.fam, a = []); a.push(p); }
    this.famIdx = m; this.famN = G.people.length; this.famArr = G.people; return m;
  },
  famDirty() { this.famIdx = null; },
  // ---------------------------------------------------------------- moradores
  resIdx: null, resN: -1, resArr: null,
  resIndex() {
    if (this.resIdx && this.resN === G.people.length && this.resArr === G.people) return this.resIdx;
    const m = new Map(); for (const p of G.people) { if (!p.alive || !p.home || p.home.type !== 'village') continue; let a = m.get(p.home.idx); if (!a) m.set(p.home.idx, a = []); a.push(p); }
    this.resIdx = m; this.resN = G.people.length; this.resArr = G.people; return m;
  },
  resDirty() { this.resIdx = null; },
  dirty() { this.famIdx = null; this.resIdx = null; this.memo.clear(); },
  // consultas por vila que percorrem todos os prédios do mundo: o resultado vale até a próxima mudança
  memo: new Map(),
  remember(o, name) {
    const f = o[name]; if (typeof f !== 'function') return;
    o[name] = function (...a) {
      const k = name + '|' + a.map(x => typeof x === 'object' && x !== null ? World.villages.indexOf(x) : x).join(',');
      let v = Perf.memo.get(k);
      if (v === undefined) { v = f.apply(this, a); Perf.memo.set(k, v); }
      return Array.isArray(v) ? v.slice() : v;
    };
  },
  // ---------------------------------------------------------------- minimapa aos poucos
  miniJob: null, miniDirty: false,
  miniStep(budget) {
    if (!this.miniJob) { if (!this.miniDirty || !World.mini) return; this.miniDirty = false; const c = document.createElement('canvas'); c.width = WORLD_W; c.height = WORLD_H; const g = c.getContext('2d'); this.miniJob = { c, g, img: g.createImageData(WORLD_W, WORLD_H), y: 0 }; }
    const J = this.miniJob, t0 = performance.now(), d = J.img.data;
    while (J.y < WORLD_H && performance.now() - t0 < budget) {
      for (let r = 0; r < 2 && J.y < WORLD_H; r++, J.y++) for (let x = 0, i = J.y * WORLD_W; x < WORLD_W; x++, i++) { const [rr, gg, bb] = World.miniColor(i); d[i * 4] = rr; d[i * 4 + 1] = gg; d[i * 4 + 2] = bb; d[i * 4 + 3] = 255; }
    }
    if (J.y >= WORLD_H) { J.g.putImageData(J.img, 0, 0); World.mini = J.c; this.miniJob = null; }
  },
  // ---------------------------------------------------------------- o mês em fatias
  // Durante o jogo, a virada do mês faz na hora só o essencial; os sistemas pesados entram numa fila e rodam nos quadros
  // seguintes, poucos milissegundos por quadro. Testes, dormir e passar meses preso continuam de uma vez.
  queue: [], live: false, slicing: false, notes: null,
  // Um sistema que vira fatia: chamado durante a virada, entra na fila; chamado de dentro da própria fatia (o embrulho
  // de fora, ver redefer), roda na hora.
  deferred: [], running: null,
  defer(o, name, label, key) {
    const f = o[name]; if (typeof f !== 'function') return;
    const k = key || {}, L = label || name;
    const w = o[name] = function (...a) { if (Perf.slicing && Perf.running !== k) { const t = () => f.apply(o, a); t.label = L; t.key = k; Perf.queue.push(t); return; } return f.apply(this, a); };
    if (!key) this.deferred.push({ o, name, label: L, key: k, w }); else { const e = this.deferred.find(x => x.key === k); if (e) e.w = w; }
  },
  // Os módulos carregados depois deste arquivo embrulham por fora os sistemas que viram fatia (ex.: Lifesim.monthTick, com
  // os casos, o governo das vilas e as patentes): sem isso, o código deles rodava de uma vez na virada, e antes do mês.
  // Com o jogo carregado, o embrulho de fora vira a fatia (e o de dentro roda junto, na ordem certa).
  redefer() { for (const e of this.deferred) if (e.o[e.name] !== e.w) this.defer(e.o, e.name, e.label, e.key); },
  runTask(t) {
    const led = Game.ledger, run0 = this.running; Game.ledger = this.notes || (this.notes = []); this.slicing = true; this.running = t.key || null;
    const t0 = performance.now();
    try { t(); } catch (e) { console.warn('mês em fatias', e); } finally { this.slicing = false; this.running = run0; Game.ledger = led; const d = performance.now() - t0; this.cost.set(t.label, Math.max(d, (this.cost.get(t.label) || 0) * 0.7)); if (this.stats) this.stats[t.label] = Math.max(this.stats[t.label] || 0, d); }
  },
  // quanto cada tipo de pedaço costuma levar: um pedaço pesado não começa no fim do tempo do quadro (fica para o próximo)
  cost: new Map(),
  drain(budget) {
    const t0 = performance.now();
    for (let first = true; this.queue.length; first = false) {
      const el = performance.now() - t0; if (el >= budget || (!first && el + (this.cost.get(this.queue[0].label) || 0) > budget * 1.5)) break;
      this.runTask(this.queue.shift()); this.dirty();
    }
    if (!this.queue.length && this.month) {
      const M = this.month; this.month = null; const dg = P.gold - M.gold, notes = this.notes || []; this.notes = null;
      if (dg || notes.length) { G.ledger = G.ledger || []; let e = G.ledger.find(x => x.day === M.day); if (!e) { e = { day: M.day, gold: 0, got: [], notes: [] }; G.ledger.unshift(e); if (G.ledger.length > 30) G.ledger.length = 30; } e.gold += dg; e.notes.push(...notes); if (dg) UI.msg(`📒 Fim do mês: ${dg > 0 ? '+' : ''}${dg} 🪙 em negócios, banco, soldos e prêmios (Diário → Contas).`, dg < 0 ? 'bad' : ''); }
    } else if (!this.queue.length && this.notes) this.notes = null;
  },
  flush() { let n = 0; while (this.queue.length && n++ < 500) this.drain(1e9); },
  update(dt) { this.dirty(); this.miniStep(3); if (this.queue.length) this.drain(6); },
};

{
  Families.members = function (f, all) { const a = Perf.famIndex().get(f.id); return a ? a.filter(p => p.fam === f.id && (all || p.alive)) : []; };
  for (const [o, names] of [[Families, ['wed', 'attach', 'settle', 'found', 'makeVillage', 'restore']], [People, ['create', 'die', 'propose', 'appoint', 'dismiss', 'tickYear']]]) {
    for (const n of names) { const f = o[n]; if (typeof f !== 'function') continue; o[n] = function (...a) { Perf.dirty(); try { return f.apply(this, a); } finally { Perf.dirty(); } }; }
  }
  for (const [o, n] of [[World, 'addStruct'], [World, 'removeStruct'], [Urban, 'addCivic'], [Urban, 'doDemolish'], [Urban, 'relocate'], [Families, 'buildBiz'], [Gate, 'monthTick']]) {
    const f = o[n]; if (typeof f !== 'function') continue; o[n] = function (...a) { Perf.memo.clear(); try { return f.apply(this, a); } finally { Perf.memo.clear(); } };
  }
  Perf.remember(VillageEcon, 'parts'); Perf.remember(VillageWorks, 'of'); Perf.remember(VillageWorks, 'capOf'); Perf.remember(Families, 'bizIn'); Perf.remember(Shops, 'list');
  // moradores: o índice dá a lista curta; a condição completa continua sendo conferida em cada pessoa
  People.residents = function (vi) { const a = Perf.resIndex().get(vi); return a ? a.filter(p => p.alive && p.home.type === 'village' && p.home.idx === vi && !p.capanga && (p.job === undefined || p.job === null)) : []; };
  // o minimapa durante o jogo: refeito aos poucos (o primeiro, no carregamento, continua de uma vez)
  const bm0 = World.buildMinimap.bind(World);
  World.buildMinimap = function () {
    if (!this.mini || typeof G === 'undefined' || G.state !== 'play' || Perf.syncMini) { Perf.miniJob = null; return bm0(); }
    Perf.miniDirty = true; Perf.miniJob = null;
  };
  // caravanas: a rota entre dois castelos é a mesma por um bom tempo (as estradas mudam pouco)
  //  • pelas estradas: menos de 1 ms; refeita a cada 36 dias (pega as estradas novas)
  //  • castelos sem estrada que os ligue: a busca pelo mapa todo leva até 50 ms (travaria o quadro); o terreno quase
  //    não muda, então ela vale por muito mais tempo, e todas ficam prontas logo depois de o jogo começar ou carregar
  //  • no máximo uma rota nova por dia: a segunda caravana do dia, sem rota guardada, sai amanhã
  const fp0 = World.findPath.bind(World), routes = Perf.routes = new Map(), ROUTE_ROAD = 36, ROUTE_LAND = 360;
  const route = (ax, ay, bx, by, rest) => {
    const rp = World.roadPath ? World.roadPath(ax, ay, bx, by) : null, road = !!(rp && rp.length >= 20), p = road ? rp : fp0(ax, ay, bx, by, ...rest);
    if (p) routes.set([ax, ay, bx, by].join(','), { day: G.day, path: p.slice(), life: road ? ROUTE_ROAD : ROUTE_LAND });
    return p;
  };
  Caravans.dayTick = (dt0 => function (...a) {
    let fresh = 0;
    World.findPath = function (ax, ay, bx, by, ...rest) {
      const r = routes.get([ax, ay, bx, by].join(','));
      if (r && r.day <= G.day && G.day - r.day < (r.life || ROUTE_ROAD)) return r.path.slice();
      if (!World.sameIsle(ax, ay, bx, by)) return null; // outro continente: só de navio
      if (fresh++) return null;
      return route(ax, ay, bx, by, rest);
    };
    try { return dt0.apply(this, a); } finally { World.findPath = fp0; }
  })(Caravans.dayTick);
  Perf.warmRoutes = function () {
    routes.clear();
    const C = World.capitals || [];
    for (let a = 0; a < C.length; a++) for (let b = 0; b < C.length; b++) {
      if (a === b || !C[a] || !C[b] || !C[a].door || !C[b].door || !World.sameIsle(C[a].x, C[a].y, C[b].x, C[b].y)) continue;
      try { route(C[a].door.x, C[a].door.y, C[b].door.x, C[b].door.y, []); } catch (e) { console.error(e); }
    }
  };
  // depois de o jogo começar ou carregar (e de os outros módulos arrumarem estradas e prédios em volta dos castelos)
  for (const k of ['newGame', 'load']) {
    const f0 = Game[k].bind(Game);
    Game[k] = async function (...a) { const r = await f0(...a); if (G.state === 'play') setTimeout(() => { if (G.state === 'play') Perf.warmRoutes(); }, 0); return r; };
  }
  // estradas melhorando: algumas vilas por fatia (o laço pula as vilas que não estão na fatia)
  const ug0 = NpcRoads.upgradeTick.bind(NpcRoads);
  NpcRoads.upgradeTick = function (per) {
    if (!Perf.slicing) return ug0(per);
    const n = World.villages.length;
    for (let k0 = 0; k0 < n; k0 += 6) Perf.queue.push(Object.assign(() => { const all = World.villages, caps = World.capitals, part = new Array(all.length); for (let k = k0; k < Math.min(all.length, k0 + 6); k++) part[k] = all[k]; World.villages = part; World.capitals = []; try { ug0(per); } finally { World.villages = all; World.capitals = caps; } }, { label: 'NpcRoads.upgradeTick(vilas)' }));
    Perf.queue.push(Object.assign(() => { const all = World.villages; World.villages = []; try { ug0(per); } finally { World.villages = all; } }, { label: 'NpcRoads.upgradeTick(castelos)' }));
  };
  const mp0 = World.miniPixel.bind(World);
  World.miniPixel = function (i) { if (Perf.miniJob) Perf.miniDirty = true; return mp0(i); };
  // a cada mês e a cada quadro os índices se refazem (mudanças de casa feitas em qualquer lugar entram na hora certa)
  const et0 = Game.econTick.bind(Game);
  Game.econTick = function () {
    if (!Perf.slicing) Perf.flush(); Perf.dirty();
    const was = Perf.slicing; Perf.slicing = was || Perf.live; let r; try { r = et0(); } finally { Perf.slicing = was; }
    if (Perf.queue.length) Perf.month = { day: G.day, gold: P.gold };
    Perf.dirty(); return r;
  };
  // (o mês de cada módulo é uma fatia própria pela lista do mês, mes.js)
  window.addEventListener('gameloaded', () => Perf.redefer());
  for (const [o, n] of [[Towns, 'dayTick'], [Families, 'dayTick'], [Lifesim, 'monthTick'], [Diplo, 'tickDay'], [Caravans, 'dayTick'], [Battles, 'dayTick'], [Biz, 'dayTick'], [Market, 'dayTick'], [Content, 'monthTick'], [Commerce, 'monthTick'], [VillageWorks, 'monthTick'], [News, 'monthTick']]) if (o) Perf.defer(o, n, (Object.entries({ Towns, Families, Lifesim, Diplo, Caravans, Battles, Biz, Market, Content, Commerce, VillageWorks, News }).find(([, v]) => v === o) || ['?'])[0] + '.' + n);
  // dentro das vilas e das famílias, cada subsistema vira uma fatia própria
  for (const [o, n, l] of [[Towns, 'settle', 'Towns.settle'], [NpcRoads, 'tick', 'NpcRoads.tick'], [NpcRoads, 'upgradeTick', 'NpcRoads.upgradeTick'], [NpcRoads, 'travelTick', 'NpcRoads.travelTick'],
    [NPCWork, 'monthTick', 'NPCWork.monthTick'], [NPCWork, 'clearTick', 'NPCWork.clearTick'], [Faith, 'monthTick', 'Faith.monthTick'], [People, 'purseTick', 'People.purseTick'], [Ports, 'monthTick', 'Ports.monthTick'],
    [Shops, 'ensure', 'Shops.ensure'], [Trips, 'monthTick', 'Trips.monthTick'], [Families, 'crownTick', 'Families.crownTick'],
    [Mind, 'monthTick', 'Mind.monthTick'], [Birth, 'monthTick', 'Birth.monthTick'], [Careers, 'monthTick', 'Careers.monthTick'], [Loans, 'monthTick', 'Loans.monthTick'], [Crime, 'monthTick', 'Crime.monthTick']]) Perf.defer(o, n, l);
  // a virada do mês "ao vivo" é a que acontece no laço do jogo
  // a virada inteira (envelhecer, guardas, arena, casas) também entra em fatias
  const nd0 = Game.onNewDay.bind(Game);
  Game.onNewDay = function () { if (!Perf.live) return nd0(); Perf.flush(); Perf.slicing = true; try { return nd0(); } finally { Perf.slicing = false; } };
  for (const [o, n, l] of [[People, 'tickYear', 'People.tickYear'], [Homes, 'dayTick', 'Homes.dayTick'], [Guards, 'dayTick', 'Guards.dayTick'], [Arena, 'dayTick', 'Arena.dayTick'], [Progress, 'dayTick', 'Progress.dayTick']]) Perf.defer(o, n, l);
  const gu0 = Game.update.bind(Game);
  Game.update = function (dt) { Perf.live = true; try { return gu0(dt); } finally { Perf.live = false; } };
  // antes de salvar (ou de carregar outro jogo), o mês termina de rodar
  const sn0 = Game.snapshot.bind(Game);
  Game.snapshot = function (...a) { Perf.flush(); return sn0(...a); };
  const ld0 = Game.load.bind(Game);
  Perf.reset = () => { Perf.queue = []; Perf.notes = null; Perf.month = null; Perf.slicing = false; Perf.miniJob = null; Perf.miniDirty = false; Perf.routes.clear(); Perf.dirty(); };
  Game.load = function (...a) { Perf.reset(); return ld0(...a); };
  for (const n of ['newGame', 'toMenu']) { const f = Game[n].bind(Game); Game[n] = function (...a) { Perf.reset(); return f(...a); }; }
  const cu0 = Content2.update.bind(Content2);
  Content2.update = function (dt) { try { cu0(dt); } finally { Perf.update(dt); } };
}

// ---------------------------------------------------------------- desenhos das estações prontos antes
// Na troca de estação, as árvores, pedras e plantas eram redesenhadas de uma vez (de 100 a 170 ms parado, com folhas de
// outono e neve pintadas pixel a pixel). Agora cada estação é desenhada uma vez só e guardada; e a próxima estação é
// preparada antes, num momento em que a tela está parada (jogo pausado ou com uma janela aberta).
{
  const SPR = Perf.sprites = new Map(), mk0 = World.makeSprites.bind(World);
  World.makeSprites = function () {
    const s = this.season, got = SPR.get(s);
    if (got) { this.sprites = got; return; }
    mk0(); SPR.set(s, this.sprites);
  };
  // prepara a estação s sem trocar a que está na tela
  Perf.prepSeason = function (s) {
    if (SPR.has(s)) return false;
    const cur = World.season, spr = World.sprites;
    World.season = s;
    try { World.makeSprites(); } finally { World.season = cur; World.sprites = spr; }
    return true;
  };
  setInterval(() => {
    if (typeof G === 'undefined' || G.state !== 'play' || G.dungeon || World.busy || World.season < 0) return;
    const calm = G.paused || (UI.panel && !UI.panel.classList.contains('hidden'));
    if (calm) Perf.prepSeason((World.season + 1) % 4);
  }, 2000);
}
