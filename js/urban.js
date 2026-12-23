'use strict';
// Obras: estradas abertas pelo jogador, o poder do governador de vila (na vila) e do rei (no reino todo) de criar,
// mudar de lugar e demolir estradas e imóveis, e as três formas de virar governador de uma vila:
// fundar, conquistar pela força ou pedir ao rei.

const VILLAGE_R = 16; // meio lado (em blocos) da área quadrada de uma vila
// distância "em quadrado": a área da vila é um quadrado de lado 2 × VILLAGE_R + 1, centrado na praça
const sqDist = (x1, y1, x2, y2) => Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
const ROAD_GROUND = [T.GRASS, T.FOREST, T.HILL, T.SAND, T.SNOW, T.SWAMP, T.DESERT, T.TUNDRA, T.STEPPE];
// imóveis públicos que governadores e reis podem erguer dentro das vilas
const CIVIC = {
  vhouse: { name: 'Casa',      icon: '🏠', w: 2, h: 2, cost: { wood: 30, stone: 15 },              desc: 'Moradia para os aldeões da vila.' },
  store:  { name: 'Armazém',   icon: '🧺', w: 3, h: 2, cost: { wood: 30, stone: 10 },              desc: 'Loja de comida, tecidos e sementes.', slot: 'store' },
  smith:  { name: 'Ferreiro',  icon: '⚒️', w: 2, h: 2, cost: { stone: 25, wood: 10, iron_bar: 2 }, desc: 'Oficina do ferreiro da vila.', slot: 'smith' },
  lumber: { name: 'Madeireira', icon: '🪵', w: 2, h: 2, cost: { wood: 25, stone: 8 },              desc: 'Loja de madeira e resina.', slot: 'lumber' },
  quarry: { name: 'Pedreira',  icon: '🪨', w: 2, h: 2, cost: { wood: 15, stone: 20 },              desc: 'Loja de pedra, argila e minérios.', slot: 'quarry' },
  tavern: { name: 'Taverna',   icon: '🍺', w: 3, h: 2, cost: { wood: 35, stone: 15 },              desc: 'Mercenários, cavalos, comida e boatos.', slot: 'tavern' },
  chapel: { name: 'Capela',    icon: '⛪', w: 2, h: 2, cost: { stone: 30, wood: 15 },              desc: 'Igreja da vila, com padre.', slot: 'chapel' },
  well:   { name: 'Poço',      icon: '🪣', w: 1, h: 1, cost: { stone: 12 },                        desc: 'Poço de água para a praça.' },
  vwall:  { name: 'Muralha',   icon: '🧱', w: 1, h: 1, cost: { stone: 1 }, chief: true,            desc: 'Trecho de muralha de pedra. Só o governador da vila ergue a muralha dela.' },
  field:  { name: 'Plantação', icon: '🌾', w: 3, h: 2, cost: { wood: 8 },                          desc: 'Campo de trigo da vila.' },
  port:   { name: 'Porto',     icon: '⚓', w: 4, h: 3, cost: { wood: 80, stone: 40 },              desc: 'Cais na beira da água (com a água logo abaixo dele): o mestre do porto compra peixes, polvos, tubarões e baleias.', coast: true },
};
// o porto precisa de água logo abaixo (o cais entra na água): pelo menos 4 blocos de água na fileira de baixo
const coastErr = (tx, ty, w, h) => {
  let water = 0;
  for (let i = tx - 1; i <= tx + w; i++) if (World.inb(i, ty + h) && World.isWater(World.tile(i, ty + h))) water++;
  return water >= 4 ? null : 'O porto precisa ficar na beira da água (com a água logo abaixo)';
};
// construções que nunca saem do lugar
const FIXED_STRUCTS = ['camp', 'cave', 'cave_exit', 'tchest', 'shrine', 'port']; // (o porto é fixo: cada reino tem o seu)

const Urban = {
  mode: null, pick: null, drag: false, last: null, warnT: 0,

  // mudanças guardadas no jogo salvo (o mundo é refeito pela semente; só as diferenças são salvas)
  E() {
    const e = G.urban || (G.urban = {});
    e.moved = e.moved || {}; e.removed = e.removed || []; e.added = e.added || []; e.roads = e.roads || {}; e.mine = e.mine || {}; e.rlv = e.rlv || {};
    return e;
  },

  // ------------------------------------------------------------ autoridade
  myVillages() { return World.villages.map((v, i) => ({ v, i })).filter(x => x.v.lord === 'player'); },
  villageNear(tx, ty, r) {
    let best = -1, bd = r || VILLAGE_R;
    World.villages.forEach((v, i) => { const d = sqDist(tx, ty, v.x, v.y); if (d <= bd) { bd = d; best = i; } });
    return best;
  },
  // quem manda neste lugar: o rei (todo o território do reino) ou o governador (a área da vila)
  authority(tx, ty) {
    if (G.dungeon || !World.inb(tx, ty)) return null;
    const t = World.terr[World.idx(tx, ty)];
    if (t >= 0 && G.civs[t] && G.civs[t].ruler === 'player') return { kind: 'king', civ: t };
    for (const { v, i } of this.myVillages()) if (sqDist(tx, ty, v.x, v.y) <= VILLAGE_R) return { kind: 'chief', vi: i, civ: v.civ };
    return null;
  },
  hasAny() { return G.civs.some(c => c.ruler === 'player') || this.myVillages().length > 0; },
  // construção de uma vila sua (governador) ou do seu reino (rei): perto dela você constrói à vontade (e emenda no muro)
  ownStruct(o) {
    if (!o) return false;
    if (o.village !== undefined && World.villages[o.village] && World.villages[o.village].lord === 'player') return true;
    return typeof o.owner === 'number' && !!G.civs[o.owner] && G.civs[o.owner].ruler === 'player';
  },
  // o reino (que não é o seu) dono deste chão: o índice dele, ou -1 (terra livre, vila independente, reino seu ou a vila
  // que você governa, mesmo dentro do reino de outro)
  foreignRealm(tx, ty, w, h) {
    if (this.authority(Math.floor(tx + w / 2), Math.floor(ty + h / 2))) return -1;
    for (const [x, y] of [[tx, ty], [tx + w - 1, ty], [tx, ty + h - 1], [tx + w - 1, ty + h - 1], [Math.floor(tx + w / 2), Math.floor(ty + h / 2)]]) {
      if (!World.inb(x, y)) continue;
      const t = World.terr[World.idx(x, y)], c = t >= 0 ? G.civs[t] : null;
      if (c && !c.dead && c.ruler !== 'player') return t;
    }
    return -1;
  },
  foreignErr(ci) { return `Aqui é terra de ${CIV_DEFS[ci].name}: só o rei de lá constrói aqui`; },
  // vila ou castelo de outra pessoa (onde só o governador ou o rei mexem)
  foreignTown(tx, ty) {
    if (this.authority(tx, ty)) return null;
    const vi = this.villageNear(tx, ty);
    if (vi >= 0) return World.villages[vi].name;
    const c = World.capitals.findIndex(cp => U.dist(tx, ty, cp.x, cp.y) <= 12);
    return c >= 0 ? 'Castelo de ' + CIV_DEFS[c].short : null;
  },

  // ------------------------------------------------------------ estradas
  roadKind(t) { return t === T.WATER ? T.BRIDGE : ROAD_GROUND.includes(t) ? T.ROAD : null; },
  roadErr(tx, ty) {
    if (G.dungeon) return 'Não dá para abrir estradas nas cavernas.';
    if (!World.inb(tx, ty)) return 'Fora do mapa';
    const i = World.idx(tx, ty), t = World.tiles[i];
    if (t === T.ROAD || t === T.BRIDGE) return 'Já tem estrada aqui';
    const k = this.roadKind(t); // embaixo de uma construção também pode (a estrada passa por baixo)
    if (k === null) return 'Não dá para abrir estrada aqui';
    if (World.obj[i]) return 'Remova a árvore ou a rocha primeiro';
    if (U.dist(tx + 0.5, ty + 0.5, P.x / TILE, P.y / TILE) > 10) return 'Longe demais';
    const town = this.foreignTown(tx, ty);
    if (town) return `Só o governador da vila ou o rei pode mexer nas estradas de ${town}`;


    return null;
  },
  buildRoad(tx, ty, quiet) {
    const err = this.roadErr(tx, ty);
    if (err) { if (!quiet || err !== 'Já tem estrada aqui') this.warn(err); return false; }
    const i = World.idx(tx, ty), orig = World.tiles[i], k = this.roadKind(orig);
    World.freeHidden(i);

    World.setTile(i, k);
    World.regrow = World.regrow.filter(r => r.i !== i);
    const E = this.E();
    E.roads[i] = k; E.mine[i] = orig;
    NpcRoads.rebuilt(i);
    Progress.add('roads');
    Game.burst((tx + 0.5) * TILE, (ty + 0.6) * TILE, '#a8885a', 5);
    Sound.play('chop', { vol: 0.4 });
    return true;
  },
  // evoluir um bloco de estrada para o nível lv — sempre um nível por vez (terra → cascalho → pedra → calçada → real)
  upgradeErr(tx, ty, lv) {
    if (G.dungeon || !World.inb(tx, ty)) return 'Fora do mapa';
    const i = World.idx(tx, ty), t = World.tiles[i], L = ROAD_LV[lv];
    const cur = World.roadLv ? World.roadLv[i] || 1 : 1;
    if (t === T.BRIDGE) return 'Pontes não mudam de nível';
    if (t !== T.ROAD) return 'Primeiro abra a estrada (de terra, grátis)';
    if (cur >= lv) return `Já é ${ROAD_LV[cur].name.toLowerCase()}`;
    if (lv > cur + 1) return `Primeiro faça ${ROAD_LV[cur + 1].name.toLowerCase()} (é ${ROAD_LV[cur].name.toLowerCase()})`;
    if (U.dist(tx + 0.5, ty + 0.5, P.x / TILE, P.y / TILE) > 10) return 'Longe demais';
    // evoluir pode em todo lugar (até perto de castelos alheios), menos dentro de uma vila que não é sua
    const vi = this.authority(tx, ty) ? -1 : this.villageNear(tx, ty);
    if (vi >= 0) return `Só o governador da vila ou o rei pode evoluir as estradas de ${World.villages[vi].name}`;
    if (!Inv.has(L.cost)) return `Faltam materiais: ${Object.entries(L.cost).map(([k, n]) => n + ' ' + ITEMS[k].name).join(', ')} por bloco`;
    return null;
  },
  upgradeRoad(tx, ty, lv, quiet) {
    const err = this.upgradeErr(tx, ty, lv);
    if (err) { if (!quiet || !/^Já é|^Primeiro|^Fora/.test(err)) this.warn(err); return false; }
    const i = World.idx(tx, ty), L = ROAD_LV[lv];
    Inv.pay(L.cost);
    if (!World.roadLv || World.roadLv.length !== WORLD_W * WORLD_H) World.roadLv = new Uint8Array(WORLD_W * WORLD_H);
    World.roadLv[i] = lv; this.E().rlv[i] = lv;
    World.setTile(i, T.ROAD);
    Game.burst((tx + 0.5) * TILE, (ty + 0.6) * TILE, '#9a9488', 6);
    Sound.play('mine', { vol: 0.3 });
    Progress.add('roadsUp');
    return true;
  },
  unroadErr(tx, ty) {
    if (G.dungeon || !World.inb(tx, ty)) return 'Fora do mapa';
    const i = World.idx(tx, ty), t = World.tiles[i];
    if (t !== T.ROAD && t !== T.BRIDGE) return 'Não há estrada aqui';
    if (U.dist(tx + 0.5, ty + 0.5, P.x / TILE, P.y / TILE) > 10) return 'Longe demais';
    // qualquer estrada ou ponte pode ser removida: as do mapa, as das vilas, as dos castelos e as que os outros abriram
    return null;
  },
  // terreno que volta no lugar de uma estrada antiga (a vizinhança decide)
  groundOf(i) {
    if (World.tiles[i] === T.BRIDGE) return T.WATER;
    const x = i % WORLD_W, y = (i / WORLD_W) | 0, n = {};
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const t = World.tile(x + dx, y + dy); if (ROAD_GROUND.includes(t)) n[t] = (n[t] || 0) + 1; }
    const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    return best !== undefined ? +best : T.GRASS;
  },
  removeRoad(tx, ty, quiet) {
    const err = this.unroadErr(tx, ty);
    if (err) { if (!quiet || err !== 'Não há estrada aqui') this.warn(err); return false; }
    const i = World.idx(tx, ty), E = this.E();
    const mine = E.mine[i] !== undefined;
    const ground = mine ? E.mine[i] : this.groundOf(i);
    World.setTile(i, ground);
    if (mine) { delete E.mine[i]; delete E.roads[i]; } else E.roads[i] = ground;
    if (World.roadLv) World.roadLv[i] = 0; delete E.rlv[i];
    NpcRoads.removed(i);

    Game.burst((tx + 0.5) * TILE, (ty + 0.6) * TILE, '#6e4f2e', 5);
    Sound.play('mine', { vol: 0.35 });
    return true;
  },

  // ------------------------------------------------------------ imóveis
  structAt(tx, ty) {
    if (!World.inb(tx, ty)) return null;
    const id = World.sgrid[World.idx(tx, ty)];
    const s = id >= 0 ? World.structs[id] : null;
    return s && !s.hidden && !s.removed ? s : null;
  },
  nameOf(s) {
    if (s.owner === 'player' && BUILDINGS[s.type]) return BUILDINGS[s.type].name;
    if (s.fam !== undefined && FAMILY_BIZ[s.type]) return Families.bizName(s);
    return (CIVIC[s.type] && CIVIC[s.type].name) || (CIV_STRUCTS[s.type] && CIV_STRUCTS[s.type].name) || s.type;
  },
  // o jogador pode mexer nesta construção?
  movable(s) {
    if (s.type === 'castle') {
      const a = this.authority(Math.floor(s.x + s.w / 2), Math.floor(s.y + s.h / 2));
      return a && a.kind === 'king' && a.civ === s.owner ? null : 'Só o rei deste reino pode mudar o castelo de lugar.';
    }
    if (FIXED_STRUCTS.includes(s.type)) return `${this.nameOf(s)} não pode ser mudado de lugar nem demolido.`;
    if (s.owner === 'player') return null;
    if (!this.authority(Math.floor(s.x + s.w / 2), Math.floor(s.y + s.h / 2))) return 'Só o governador da vila (dentro dela) ou o rei (no reino) pode mexer nos imóveis daqui.';
    return null;
  },
  // a construção (def com w, h, blocks) cabe em (tx, ty)?  s = a que está sendo mudada; civic = imóvel de vila
  // o castelo (7×7): árvores e pedras no lugar são retiradas; precisa de um portão livre e ficar dentro do reino
  castleErr(s, tx, ty) {
    for (let y = ty; y < ty + s.h; y++) for (let x = tx; x < tx + s.w; x++) {
      if (!World.inb(x, y)) return 'Fora do mapa';
      const i = World.idx(x, y), t = World.tiles[i];
      if (!TINFO[t].walk || t === T.WATER || t === T.BRIDGE) return 'Terreno inválido (água ou montanha)';
      { const b = World.blocker(i); if (b && b.id !== s.id) return 'Já há uma construção aqui'; }
    }
    const dx = tx + 3, dy = ty + 7;
    if (!World.inb(dx, dy) || World.isWater(World.tile(dx, dy)) || !TINFO[World.tile(dx, dy)].walk || (World.sgrid[World.idx(dx, dy)] >= 0 && World.sgrid[World.idx(dx, dy)] !== s.id)) return 'A frente do portão precisa ficar livre';
    if (P.x + P.r > tx * TILE && P.x - P.r < (tx + s.w) * TILE && P.y > ty * TILE && P.y - P.r < (ty + s.h) * TILE) return 'Você está no caminho';
    for (const [x, y] of [[tx, ty], [tx + 6, ty], [tx, ty + 6], [tx + 6, ty + 6], [tx + 3, ty + 3]]) {
      const a = this.authority(x, y);
      if (!a || a.kind !== 'king' || a.civ !== s.owner) return 'O castelo precisa ficar dentro do seu reino';
    }
    return null;
  },
  placeErr(def, tx, ty, s, civic) {
    if (s && s.type === 'castle') return this.castleErr(s, tx, ty);
    for (let y = ty; y < ty + def.h; y++) for (let x = tx; x < tx + def.w; x++) {
      if (!World.inb(x, y)) return 'Fora do mapa';
      const i = World.idx(x, y), t = World.tiles[i];
      if (!TINFO[t].walk || t === T.WATER || t === T.BRIDGE) return 'Terreno inválido';
      if (World.obj[i]) return 'Remova árvores/rochas primeiro';
      { const b = World.blocker(i); if (b && (!s || b.id !== s.id)) return 'Já há uma construção aqui'; }
    }
    if (def.coast || def.type === 'port') { const e = coastErr(tx, ty, def.w, def.h); if (e) return e; }
    if (def.blocks !== false && P.x + P.r > tx * TILE && P.x - P.r < (tx + def.w) * TILE && P.y > ty * TILE && P.y - P.r < (ty + def.h) * TILE) return 'Você está no caminho';
    const cx = Math.floor(tx + def.w / 2), cy = Math.floor(ty + def.h / 2), a = this.authority(cx, cy);
    if (civic) {
      if (!a) return 'Aqui você não é governador nem rei';
      const vi = s && s.village !== undefined ? s.village : this.villageNear(cx, cy, VILLAGE_R + 2);
      if (vi < 0 || !World.villages[vi]) return 'Imóveis de vila precisam ficar dentro de uma vila';
      const v = World.villages[vi];
      if (sqDist(cx, cy, v.x, v.y) > VILLAGE_R + 2) return `Precisa ficar dentro de ${v.name}`;
      if (a.kind === 'chief' && World.villages[a.vi] !== v) return 'Fora da sua vila';
      if (def.king && a.kind === 'chief') return 'Só o rei pode erguer uma arena';
      // a muralha é do governador da vila ou, nas vilas do reino (que não têm você como governador), do rei — a mesma regra
      // do muro e do portão (Gate.wallAuthErr)
      if (def.chief && !s && v.lord !== 'player' && !(a.kind === 'king' && !v.free && v.civ === a.civ)) return `Só o governador de ${v.name}${v.free ? '' : ` ou quem governa ${CIV_DEFS[v.civ].name}`} pode erguer a muralha`;
      return null;
    }
    // construções do jogador: em todo o mapa e nas vilas independentes, menos dentro de um reino que não é seu
    { const fr = this.foreignRealm(tx, ty, def.w, def.h); if (fr >= 0) return this.foreignErr(fr); }
    if (!a) for (const o of World.structs) {
      if (o === s || o.hidden || o.removed || o.mine || (typeof o.owner !== 'number' && o.owner !== 'bandit') || this.ownStruct(o)) continue;
      if (tx < o.x + o.w + 1 && tx + def.w > o.x - 1 && ty < o.y + o.h + 1 && ty + def.h > o.y - 1) return 'Encostado demais em outra construção';
    }
    return null;
  },
  isCivic(s) { return s.owner !== 'player'; },
  relocate(s, nx, ny, quiet) {
    const ox = s.x, oy = s.y;
    for (let j = oy; j < oy + s.h; j++) for (let i = ox; i < ox + s.w; i++) { const k = World.idx(i, j); if (World.sgrid[k] === s.id) World.sgrid[k] = -1; }
    World.structTouch({ x: ox, y: oy, w: s.w, h: s.h }); // o lugar antigo fica vazio no mapa
    s.x = nx; s.y = ny;
    for (let j = ny; j < ny + s.h; j++) for (let i = nx; i < nx + s.w; i++) { const k = World.idx(i, j); if (World.sgrid[k] !== s.id) World.freeHidden(k); }
    for (let j = ny; j < ny + s.h; j++) for (let i = nx; i < nx + s.w; i++) { const k = World.idx(i, j); World.sgrid[k] = s.id; World.obj[k] = 0; }
    World.structTouch(s);
    // o conteúdo do baú (e da casa) vai junto
    const ok = ox + ',' + oy, nk = nx + ',' + ny;
    if (G.storage && G.storage[ok]) { G.storage[nk] = G.storage[ok]; delete G.storage[ok]; }
    // empreendimento de família: a família guarda a posição
    // (e a chave dele, com a do responsável, acompanha: ao carregar, o negócio volta com a chave do lugar novo)
    if (s.fam !== undefined) {
      const f = Families.get(s.fam), b = f && f.biz.find(q => q.type === s.type && q.x === ox && q.y === oy);
      if (b) { b.x = nx; b.y = ny; const old = s.okey; s.okey = s.type + '@' + nx + ',' + ny; if (old !== s.okey) { for (const p of G.people) if (p.shop === old) p.shop = s.okey; if (typeof Shops !== 'undefined' && Shops._map) Shops._map = null; } }
    }
    // castelo: a capital, o portão e tudo que depende deles vão junto
    if (s.type === 'castle' && World.capitals[s.owner]) { const cp = World.capitals[s.owner]; cp.x = s.x + 3; cp.y = s.y + 3; cp.door = { x: cp.x, y: cp.y + 4 }; World.chunks.clear(); }
    if (!quiet) this.record('move', s, ox, oy);
  },
  // anota a mudança para o jogo salvo (construções do jogador e das famílias já são salvas pela posição)
  record(op, s, ox, oy) {
    if (s.npcBuilt) { if (op === 'move') Homes.moved(s); else Homes.removed(s); return; }
    if (s.built || s.fam !== undefined) return;
    const E = this.E();
    if (s.added) {
      const a = E.added.find(q => q.type === s.type && q.x === ox && q.y === oy);
      if (a && op === 'move') { a.x = s.x; a.y = s.y; }
      if (a && op === 'remove') E.added.splice(E.added.indexOf(a), 1);
      return;
    }
    if (op === 'move') E.moved[s.okey] = { x: s.x, y: s.y };
    else { delete E.moved[s.okey]; if (!E.removed.includes(s.okey)) E.removed.push(s.okey); }
  },
  demolish(s) {
    if (s.type === 'castle') { UI.msg('O castelo não pode ser demolido, só mudado de lugar (pelo rei).', 'bad'); return false; }
    const err = this.movable(s);
    if (err) { UI.msg(err, 'bad'); return false; }
    Dialog.confirm({ icon: '💥', title: 'Demolir', text: `Demolir ${this.nameOf(s)}? Você recebe de volta metade do material.`, ok: 'Demolir', danger: true }, () => this.doDemolish(s));
    return false;
  },
  doDemolish(s) {
    for (const p of G.people) if (p.job === s.id) Biz.fire(p);
    const box = G.storage && G.storage[s.x + ',' + s.y];
    if (box) { for (const k in box) Inv.add(k, box[k]); delete G.storage[s.x + ',' + s.y]; UI.msg('O que estava guardado foi para a sua mochila.'); }
    if (s.fam !== undefined) { const f = Families.get(s.fam); if (f) f.biz = f.biz.filter(b => !(b.type === s.type && b.x === s.x && b.y === s.y)); }
    const def = s.owner === 'player' ? BUILDINGS[s.type] : CIVIC[s.type];
    const back = [];
    if (def && def.cost) for (const k in def.cost) { const n = Math.floor(def.cost[k] / 2); if (n > 0) { Inv.add(k, n); back.push(`${n} ${ITEMS[k].name}`); } }
    this.record('remove', s, s.x, s.y);
    World.removeStruct(s);
    Game.burst((s.x + s.w / 2) * TILE, (s.y + s.h / 2) * TILE, '#9a9488', 18);
    Sound.play('build');
    UI.msg(`💥 ${this.nameOf(s)} foi demolid${['Casa', 'Muralha', 'Plantação', 'Taverna', 'Capela', 'Pedreira', 'Madeireira'].includes(this.nameOf(s)) ? 'a' : 'o'}.${back.length ? ' Recuperou: ' + back.join(', ') + '.' : ''}`, 'gold');
    return true;
  },
  // cria um imóvel de vila (também usado ao carregar o jogo)
  addCivic(type, tx, ty, vi, quiet) {
    const d = CIVIC[type], v = World.villages[vi];
    if (!quiet) World.freeArea(tx, ty, d.w, d.h);
    const s = World.addStruct(type, tx, ty, d.w, d.h, v ? v.civ : 0, { village: vi, added: true });
    // loja, taverna ou capela nova assume o lugar da que não existe mais
    if (d.slot && v && (!v[d.slot] || v[d.slot].removed)) v[d.slot] = s;
    if (!quiet && d.prosper && v) v.prosper = (v.prosper || 0) + d.prosper; // chafariz, estátua e feira fazem a vila prosperar
    if (!quiet) this.E().added.push({ type, x: tx, y: ty, village: vi });
    return s;
  },

  // ------------------------------------------------------------ jogo salvo
  restore() {
    const E = this.E();
    for (const k in E.terra || {}) World.tiles[+k] = E.terra[k]; // buracos e aterros feitos com a pá
    for (const k in E.roads) World.tiles[+k] = E.roads[k];
    for (const k in E.roads) if (E.roads[k] === T.ROAD || E.roads[k] === T.BRIDGE) World.obj[+k] = 0;
    World.roadLv = new Uint8Array(WORLD_W * WORLD_H);
    for (const k in E.rlv || {}) if (World.tiles[+k] === T.ROAD) World.roadLv[+k] = E.rlv[k];
    const byKey = new Map();
    for (const s of World.structs) if (s.okey && !s.removed && !s.built && !byKey.has(s.okey)) byKey.set(s.okey, s);
    // o porto é fixo (vem com o reino): portos erguidos pela janela de Construir em jogos antigos saem, e o do reino
    // não é demolido nem mudado de lugar por obras antigas
    E.added = E.added.filter(a => a.type !== 'port');
    for (const k of E.removed) { const s = byKey.get(k); if (s && s.type !== 'port') World.removeStruct(s); }
    for (const k in E.moved) { const s = byKey.get(k); if (s && !s.removed && s.type !== 'port') this.relocate(s, E.moved[k].x, E.moved[k].y, true); }
    for (const a of E.added) this.addCivic(a.type, a.x, a.y, a.village, true);
    World.chunks.clear();
    World.buildMinimap();
  },

  // ------------------------------------------------------------ modo de obras (clicar no mapa)
  start(mode) {
    if (G.dungeon) { UI.msg('Não dá para fazer obras dentro das cavernas.', 'bad'); return; }
    if (mode.startsWith('c:') && !this.hasAny()) { UI.msg('Só governadores de vila e reis podem erguer imóveis nas vilas.', 'bad'); return; }
    G.placing = null; this.mode = mode; this.pick = null; this.drag = false; this.last = null;
    const tips = {
      road: '🛣️ Clique (ou segure e arraste) para abrir estradas. Sobre rio raso vira ponte.',
      'u:unroad': '⛏️ Clique (ou arraste) sobre a estrada que quer remover.',
      'u:road2': '🪨 Clique (ou arraste) sobre a estrada para cascalhá-la.', 'u:road3': '🧱 Clique (ou arraste) sobre a estrada para calçá-la de pedra.',
      'u:road4': '🛤️ Clique (ou arraste) sobre a estrada para fazer a calçada.', 'u:road5': '👑 Clique (ou arraste) sobre a estrada para fazer a Estrada Real.',
      'u:move': '🔀 Clique na construção que quer mudar de lugar.',
      'u:demolish': '💥 Clique na construção que quer demolir.',
    };
    UI.msg((tips[mode] || `🏗️ Escolha o lugar para ${CIVIC[mode.slice(2)].name} dentro da vila.`) + ' Botão direito ou Esc encerra.', 'gold');
  },
  stop() { this.mode = null; this.pick = null; this.drag = false; this.last = null; },
  mouseTile() { return { x: Math.floor(G.mouse.wx / TILE), y: Math.floor(G.mouse.wy / TILE) }; },
  ghost(w, h) { return { x: Math.floor(G.mouse.wx / TILE - w / 2 + 0.5), y: Math.floor(G.mouse.wy / TILE - h / 2 + 0.5) }; },
  warn(text) {
    if (text === this.lastWarn && G.realTime - this.warnT < 1.5) return;
    this.lastWarn = text; this.warnT = G.realTime;
    UI.msg(text, 'bad');
  },
  // botão direito: solta a construção escolhida ou encerra o modo
  cancel() { if (this.pick) { this.pick = null; UI.msg('Mudança cancelada.'); } else this.stop(); },
  click() {
    const m = this.mode, t = this.mouseTile();
    if (m === 'road' || m === 'u:unroad' || /^u:road\d$/.test(m)) { this.drag = true; this.last = null; this.paint(false); return; }
    if (m === 'u:demolish') { const s = this.structAt(t.x, t.y); if (s) this.demolish(s); else this.warn('Clique numa construção.'); return; }
    if (m === 'u:move') {
      if (!this.pick) {
        const s = this.structAt(t.x, t.y);
        if (!s) { this.warn('Clique numa construção.'); return; }
        const err = this.movable(s);
        if (err) { UI.msg(err, 'bad'); return; }
        this.pick = s;
        UI.msg(`${this.nameOf(s)} escolhid${/a$/.test(this.nameOf(s)) ? 'a' : 'o'}. Agora clique no novo lugar.`);
        return;
      }
      const s = this.pick, p = this.ghost(s.w, s.h);
      const err = this.placeErr(s, p.x, p.y, s, this.isCivic(s));
      if (err) { this.warn(err); return; }
      this.relocate(s, p.x, p.y);
      this.pick = null;
      Game.burst((p.x + s.w / 2) * TILE, (p.y + s.h / 2) * TILE, '#c9a978', 16);
      Sound.play('build');
      UI.msg(`🔀 ${this.nameOf(s)} mudou de lugar.`, 'gold');
      Progress.add('moved');
      return;
    }
    if (m.startsWith('c:')) {
      const type = m.slice(2), d = CIVIC[type], p = this.ghost(d.w, d.h);
      const err = this.placeErr(Object.assign({ blocks: CIV_STRUCTS[type].blocks }, d), p.x, p.y, null, true);
      if (err) { this.warn(err); return; }
      if (!Inv.has(d.cost)) { this.warn(`Faltam materiais para ${d.name}.`); return; }
      Inv.pay(d.cost);
      const vi = this.villageNear(Math.floor(p.x + d.w / 2), Math.floor(p.y + d.h / 2), VILLAGE_R + 2);
      this.addCivic(type, p.x, p.y, vi);
      Game.burst((p.x + d.w / 2) * TILE, (p.y + d.h / 2) * TILE, '#c9a978', 18);
      Sound.play('build');
      UI.msg(`🏗️ ${d.name} construíd${/a$/.test(d.name) ? 'a' : 'o'} em ${World.villages[vi].name}.`, 'gold');
      Progress.add('built');
      if (!Inv.has(d.cost)) this.stop();
    }
  },
  // estradas: segurando o clique, abre (ou remove) cada bloco por onde o mouse passa
  paint(quiet) {
    const t = this.mouseTile(), from = this.last || t;
    const n = Math.max(Math.abs(t.x - from.x), Math.abs(t.y - from.y));
    for (let k = this.last ? 1 : 0; k <= n; k++) {
      const x = Math.round(from.x + (t.x - from.x) * (n ? k / n : 0)), y = Math.round(from.y + (t.y - from.y) * (n ? k / n : 0));
      if (this.mode === 'road') this.buildRoad(x, y, quiet || k > 0);
      else if (/^u:road\d$/.test(this.mode)) this.upgradeRoad(x, y, +this.mode.slice(6), quiet || k > 0);
      else this.removeRoad(x, y, quiet || k > 0);
    }
    this.last = t;
  },
  update() {
    if (!this.mode) return;
    if (G.dungeon) { this.stop(); return; }
    if (this.drag && (this.mode === 'road' || this.mode === 'u:unroad' || /^u:road\d$/.test(this.mode))) {
      const t = this.mouseTile();
      if (!this.last || t.x !== this.last.x || t.y !== this.last.y) this.paint(true);
    }
  },
  prompt() {
    const m = this.mode;
    if (m === 'road') return '🛣️ <b>Abrindo estradas</b> — clique e arraste · botão direito/Esc encerra';
    if (m === 'u:unroad') return '⛏️ <b>Removendo estradas</b> — clique e arraste · botão direito/Esc encerra';
    if (/^u:road\d$/.test(m)) { const L = ROAD_LV[+m.slice(6)]; return `${L.icon} <b>${L.name}</b> — clique e arraste sobre a estrada · ${Object.entries(L.cost).map(([k, n]) => n + ' ' + ITEMS[k].name).join(' + ')} por bloco · botão direito/Esc encerra`; }
    if (m === 'u:demolish') return '💥 <b>Demolir</b> — clique numa construção · botão direito/Esc encerra';
    if (m === 'u:move') return this.pick ? `🔀 Escolha o novo lugar para <b>${this.nameOf(this.pick)}</b> · botão direito solta` : '🔀 <b>Mudar de lugar</b> — clique numa construção · botão direito/Esc encerra';
    return `🏗️ Posicionando <b>${CIVIC[m.slice(2)].name}</b> — clique dentro da vila · botão direito/Esc encerra`;
  },
  draw(ctx, cx, cy, time) {
    if (!this.mode) return;
    const m = this.mode, t = this.mouseTile();
    const box = (x, y, w, h, ok) => { ctx.fillStyle = ok ? 'rgba(60,220,80,0.3)' : 'rgba(220,40,40,0.35)'; ctx.fillRect(x * TILE - cx, y * TILE - cy, w * TILE, h * TILE);
      ctx.strokeStyle = ok ? 'rgba(120,255,140,0.9)' : 'rgba(255,90,90,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(x * TILE - cx + 1, y * TILE - cy + 1, w * TILE - 2, h * TILE - 2); };
    const note = (x, y, text) => { ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#000'; ctx.fillText(text, x * TILE - cx + 1, y * TILE - cy - 5); ctx.fillStyle = '#fff'; ctx.fillText(text, x * TILE - cx, y * TILE - cy - 6); };
    // área onde você manda (vilas suas), contornada de dourado
    for (const { v } of this.myVillages()) {
      ctx.strokeStyle = 'rgba(255,213,74,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
      ctx.strokeRect((v.x - VILLAGE_R) * TILE - cx, (v.y - VILLAGE_R) * TILE - cy, (VILLAGE_R * 2 + 1) * TILE, (VILLAGE_R * 2 + 1) * TILE); ctx.setLineDash([]);
    }
    if (m === 'road' || m === 'u:unroad' || /^u:road\d$/.test(m)) {
      const err = m === 'road' ? this.roadErr(t.x, t.y) : m === 'u:unroad' ? this.unroadErr(t.x, t.y) : this.upgradeErr(t.x, t.y, +m.slice(6));
      box(t.x, t.y, 1, 1, !err);
      if (err) note(t.x, t.y, err);
      return;
    }
    if ((m === 'u:move' && !this.pick) || m === 'u:demolish') {
      const s = this.structAt(t.x, t.y);
      if (!s) { box(t.x, t.y, 1, 1, false); return; }
      const err = this.movable(s);
      box(s.x, s.y, s.w, s.h, !err);
      note(s.x, s.y, err ? '✖ ' + this.nameOf(s) : (m === 'u:move' ? '🔀 ' : '💥 ') + this.nameOf(s));
      return;
    }
    const s = m === 'u:move' ? this.pick : null;
    const type = s ? s.type : m.slice(2);
    const d = s || Object.assign({ blocks: CIV_STRUCTS[type].blocks }, CIVIC[type]);
    const p = this.ghost(d.w, d.h);
    const a = this.authority(Math.floor(p.x + d.w / 2), Math.floor(p.y + d.h / 2));
    const err = this.placeErr(d, p.x, p.y, s, s ? this.isCivic(s) : true);
    ctx.globalAlpha = 0.6;
    World.drawStruct(ctx, Object.assign({}, s || {}, { type, w: d.w, h: d.h, owner: s ? s.owner : (a ? a.civ : 0), x: p.x, y: p.y, id: s ? s.id : 0 }), p.x * TILE - cx, p.y * TILE - cy, time);
    ctx.globalAlpha = 1;
    box(p.x, p.y, d.w, d.h, !err);
    if (err) note(p.x, p.y, err);
  },

  // ------------------------------------------------------------ painel de construção
  info(k) {
    if (k === 'road') return { name: 'Estrada', icon: '🛣️', sub: 'Clique e arraste', can: true, btn: '🛣️ Abrir estradas',
      desc: 'Abre uma estrada de terra batida, onde se anda 25% mais rápido. Não gasta material. Sobre rio raso vira ponte. Dentro de vilas e castelos dos outros, só o governador da vila ou o rei pode abrir estradas.' };
    if (/^u:road\d$/.test(k)) {
      const lv = +k.slice(6), L = ROAD_LV[lv];
      return { name: `${L.name} (nível ${lv})`, icon: L.icon, cost: L.cost, sub: `+${Math.round((L.speed - 1) * 100)}% de velocidade · custo por bloco`, can: Inv.has(L.cost), btn: `${L.icon} Evoluir estradas`,
        desc: `Evolui as estradas para ${L.name.toLowerCase()}: quem anda por ela (você, os moradores e os animais) vai ${Math.round((L.speed - 1) * 100)}% mais rápido que no campo (a de terra dá +25%). Clique e arraste sobre estradas já abertas; cada bloco gasta o material mostrado. Vale em qualquer lugar, menos dentro de vilas que não são suas. Sobe um nível por vez: só vira ${L.name.toLowerCase()} a estrada que já é ${ROAD_LV[lv - 1].name.toLowerCase()}.` };
    }
    if (k === 'u:unroad') return { name: 'Remover estrada', icon: '⛏️', sub: 'reforma', can: true, btn: '⛏️ Remover estradas',
      desc: 'Remove qualquer estrada ou ponte que você quiser: as que já vêm no mapa, as das vilas e dos castelos e as que os outros abriram (o terreno volta a ser campo, floresta ou rio). Clique ou arraste sobre a estrada.' };
    if (k === 'u:move') return { name: 'Mudar de lugar', icon: '🔀', sub: 'reforma', can: true, btn: '🔀 Escolher a construção',
      desc: 'Clique numa construção e depois no novo lugar. As suas mudam em qualquer lugar; casas, lojas, muralhas e outros imóveis das vilas só como governador (dentro da vila) ou rei (no reino todo). O castelo e os templos das sociedades só o rei muda de lugar, sempre dentro do reino. Cavernas, acampamentos e santuários não saem do lugar.' };
    if (k === 'u:demolish') return { name: 'Demolir', icon: '💥', sub: 'reforma', can: true, btn: '💥 Escolher a construção',
      desc: 'Derruba uma construção e devolve metade do material. As suas podem ser demolidas em qualquer lugar; imóveis das vilas só pelo governador ou pelo rei.' };
    const d = CIVIC[k.slice(2)];
    if (d.chief) { const can = this.myVillages().length > 0 || G.civs.some(c => c.ruler === 'player');
      return { name: d.name, icon: d.icon, cost: d.cost, sub: `${d.w}×${d.h} · governador da vila ou rei`, can: Inv.has(d.cost) && can, btn: '📍 Construir na vila',
        desc: d.desc + (can ? ' Fica dentro de uma vila que você governa ou de uma vila do seu reino.' : ' Você não governa vila nem reino: só o governador da vila ou o rei podem erguer a muralha.') }; }
    return { name: d.name, icon: d.icon, cost: d.cost, sub: `${d.w}×${d.h} · imóvel da vila`, can: Inv.has(d.cost), btn: '📍 Construir na vila',
      desc: d.desc + ' Fica dentro de uma vila sua (governador) ou de qualquer vila do seu reino (rei).' };
  },
};

// ====================================================================== governo das vilas
const Chiefdom = {
  t: 0,
  vilOf(p) { return World.villages.findIndex(v => v.chief === p.id); },
  // pela diplomacia: pedir o governo ao rei
  askNeed(vi) {
    const v = World.villages[vi], noble = Court.levelIn(v.civ) >= 1;
    return { rel: noble ? 35 : 50, gold: Math.max(100, 250 + People.residents(vi).length * 15 - (noble ? 100 : 0)), noble };
  },
  ask(vi) {
    const v = World.villages[vi], c = G.civs[v.civ], need = this.askNeed(vi);
    G.askDay = G.askDay || {};
    if (v.lord === 'player') return;
    if (v.free || !c || c.anarchy) { UI.msg('Esta vila não tem rei a quem pedir.', 'bad'); return; }
    if (c.ruler === 'player') { UI.msg('Esta vila já é do seu reino: como soberano você manda nela pelo reino.', 'bad'); return; }
    if (c.atWar) { UI.msg('O rei não conversa com inimigos da coroa.', 'bad'); return; }
    if (c.relation < need.rel) { UI.msg(`Precisa de relação ${need.rel}+ com ${CIV_DEFS[v.civ].short}.`, 'bad'); return; }
    if (P.gold < need.gold) { UI.msg(`O governo de ${v.name} custa ${need.gold} 🪙.`, 'bad'); return; }
    if ((G.askDay[vi] || 0) > G.day) { UI.msg(`O rei já recusou. Tente de novo a partir de ${Calendar.text(G.askDay[vi])}.`, 'bad'); return; }
    const chance = U.clamp(0.45 + (c.relation - need.rel) / 80 + (need.noble ? 0.2 : 0), 0.1, 0.95);
    if (Math.random() < chance) {
      P.gold -= need.gold; c.treasury += need.gold;
      Game.addRelation(v.civ, 5);
      this.grant(vi, `${c.rulerName} entregou a você o governo de ${v.name}.`);
    } else {
      G.askDay[vi] = G.day + ECON_DAYS; Game.addRelation(v.civ, -3);
      UI.msg(`${c.rulerName} recusa: "Ainda não confio tanto em você." Tente de novo no próximo mês.`, 'bad');
    }
  },
  // pela força: desafiar o governador e derrotar a milícia da vila
  challenge(vi) {
    const v = World.villages[vi], c = G.civs[v.civ];
    if (!v || v.lord === 'player') return;
    if (c.ruler === 'player') { UI.msg('Você já é o rei desta vila.', 'bad'); return; }
    if (G.vwar) { UI.msg(`Você já está atacando ${World.villages[G.vwar.vi].name}.`, 'bad'); return; }
    const n = U.clamp(3 + Math.floor(People.residents(vi).length / 5) + ((v.level || 1) - 1), 3, 10);
    G.vwar = { vi, left: n, total: n };
    for (const p of People.residents(vi)) People.addAff(p, -10);
    UI.banner(`⚔️ Ataque a ${v.name}`);
    // o rei decide se o ataque é uma afronta à coroa ou se a vila se vira sozinha
    if (c.atWar) UI.msg(`Você já está em guerra com ${CIV_DEFS[v.civ].short}: a guarda real também vai lutar.`, 'bad');
    else {
      const ruler = c.rulerId !== null && c.rulerId !== undefined ? People.get(c.rulerId) : null, tr = ruler ? ruler.trait : '';
      const p = U.clamp(0.3 + (c.relation < 0 ? 0.25 : 0) - c.relation / 250 + ((v.level || 1) - 1) * 0.08
        + (['orgulhoso', 'desconfiado', 'corajoso'].includes(tr) ? 0.15 : 0) - (['gentil', 'alegre'].includes(tr) ? 0.1 : 0), 0.05, 0.9);
      if (Math.random() < p) {
        c.atWar = true; Game.addRelation(v.civ, -40);
        if (Court.levelIn(v.civ) >= 0) Court.loseTitle('você atacou uma vila do seu suserano', v.civ);
        UI.msg(`👑 ${c.rulerName} considera o ataque a ${v.name} uma afronta à coroa e declara guerra a você!`, 'bad');
        Diplo.chronicle(`⚔️ ${G.name} ${G.surname} atacou ${v.name} e ${c.rulerName} declarou guerra.`, true);
      } else {
        Game.addRelation(v.civ, -10);
        UI.msg(`👑 ${c.rulerName} decide que ${v.name} deve se defender sozinha. A coroa fica fora da briga (−10 de relação).`, 'gold');
        Diplo.chronicle(`⚔️ ${G.name} ${G.surname} atacou ${v.name}; a coroa de ${Diplo.name(v.civ)} não interveio.`);
      }
    }
    UI.msg(`Derrote os ${n} milicianos de ${v.name} para tomar o governo. Se você se afastar, o ataque termina.`, 'bad');
  },
  update(dt) {
    const w = G.vwar;
    if (!w || G.dungeon) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    const v = World.villages[w.vi];
    if (!v) { G.vwar = null; return; }
    const d = U.dist(P.x / TILE, P.y / TILE, v.x, v.y), tag = 'vmil' + w.vi;
    const alive = G.ents.filter(e => e.tag === tag && !e.dead);
    if (d > 45) {
      for (const e of alive) e.dead = true;
      G.vwar = null;
      UI.msg(`Você recuou e o ataque a ${v.name} terminou.`, 'bad');
      return;
    }
    if (w.left <= 0 && !alive.length) { this.win(w.vi); return; }
    if (d < 32 && alive.length < Math.min(5, w.left)) {
      const sp = freeSpotNear((v.x + U.rnd(-3, 3)) * TILE, (v.y + U.rnd(-2, 3)) * TILE, 3 * TILE);
      const e = Game.spawn('guard', sp.x, sp.y, { civ: v.civ, leash: 16, tag, archer: Math.random() < 0.25 });
      e.angry = true; e.militia = w.vi; e.aggroOv = 14; e.target = P;
      e.home = { x: v.x * TILE, y: v.y * TILE };
    }
  },
  killed(e) { const w = G.vwar; if (w && w.vi === e.militia) w.left = Math.max(0, w.left - 1); },
  win(vi) {
    G.vwar = null;
    this.grant(vi, `A milícia foi derrotada e ${World.villages[vi].name} se rendeu.`);
    Progress.add('villagesTaken');
  },
  grant(vi, why) {
    const v = World.villages[vi];
    // o rei não é governador de vila do próprio reino (mandaria duas vezes e o imposto iria para o bolso)
    if (!v.free && G.civs[v.civ] && G.civs[v.civ].ruler === 'player') { UI.msg(`🏘️ ${v.name} já é do seu reino: como soberano você manda nela pelo reino.`, 'gold'); return; }
    v.lord = 'player'; v.lordFam = undefined;
    Families.refresh();
    UI.banner(`🏘️ Governador de ${v.name}!`);
    UI.msg(`${why} Agora você é o governador da vila: administra o caixa dela (obras, defesa e o seu salário) e pode criar, mudar e demolir estradas e imóveis dentro dela (B → Obras).`, 'gold', true);
    Progress.diary(`🏘️ Tornou-se governador de ${v.name}.`);
    Diplo.chronicle(`🏘️ ${G.name} ${G.surname} ${P.sex === 'f' ? 'é a nova governadora' : 'é o novo governador'} de ${v.name} (${Diplo.name(v.civ)}).`, true);
    Sound.play('levelup');
  },
};

// ====================================================================== capangas de guarda
// O governador pode deixar capangas guardando a sua vila e o rei, o castelo. Eles patrulham o lugar,
// lutam contra quem ameaçar e reforçam a defesa quando um exército ataca. Não contam como seguidores.
const GUARD_CAP = { village: 6, castle: 12, spot: 99, away: 4 };
const Guards = {
  places() {
    return [...Urban.myVillages().map(({ i }) => ({ kind: 'village', vi: i })),
      ...G.civs.filter(c => c.ruler === 'player').map(c => ({ kind: 'castle', civ: c.id }))];
  },
  key(post) { return post.kind === 'spot' ? 's' + post.x + ',' + post.y : post.kind === 'village' ? 'v' + post.vi : 'c' + post.civ; },
  decode(k) {
    if (k[0] === 's') { const [x, y] = k.slice(1).split(',').map(Number); return { kind: 'spot', x, y }; }
    return k[0] === 'v' ? { kind: 'village', vi: +k.slice(1) } : { kind: 'castle', civ: +k.slice(1) };
  },
  // é seu (vila que você governa ou castelo do seu reino)? os outros lugares são só "esperar lá"
  mine(post) {
    if (post.kind === 'village') { const v = World.villages[post.vi]; return !!v && v.lord === 'player'; }
    if (post.kind === 'castle') return !!G.civs[post.civ] && G.civs[post.civ].ruler === 'player';
    return false;
  },
  // o lugar onde o jogador está agora
  here() { return { kind: 'spot', x: Math.floor(P.x / TILE), y: Math.floor(P.y / TILE) }; },
  // outros lugares para mandar o capanga esperar: as vilas e cidades mais perto de você
  nearPlaces(n) {
    const L = [...World.villages.map((v, i) => ({ post: { kind: 'village', vi: i }, x: v.x, y: v.y })), ...G.civs.map(c => ({ post: { kind: 'castle', civ: c.id }, x: World.capitals[c.id].x, y: World.capitals[c.id].y }))];
    return L.filter(x => !this.mine(x.post)).sort((a, b) => U.dist(a.x, a.y, P.x / TILE, P.y / TILE) - U.dist(b.x, b.y, P.x / TILE, P.y / TILE)).slice(0, n).map(x => x.post);
  },
  same(a, b) { return !!(a && b) && this.key(a) === this.key(b); },
  name(post) {
    if (post.kind === 'spot') { const pl = MapView.placeAt(post.x, post.y, 14); return pl ? 'perto de ' + pl.name : 'um posto no caminho'; }
    return post.kind === 'village' ? (World.villages[post.vi] || {}).name || '?' : (post.kind === 'castle' && this.mine(post) ? 'Castelo de ' : 'Cidade de ') + CIV_DEFS[post.civ].short;
  },
  valid(post) {
    if (post.kind === 'spot') return World.inb(post.x, post.y);
    if (post.mine && !this.mine(post)) return false; // era seu e você perdeu: o guarda volta
    if (post.kind === 'village') return !!World.villages[post.vi];
    return !!G.civs[post.civ];
  },
  cap(post) { return post.kind === 'spot' ? GUARD_CAP.spot : this.mine(post) ? GUARD_CAP[post.kind] : GUARD_CAP.away; },
  at(post) { return People.living().filter(p => p.alive && p.capanga && this.same(p.post, post)); },
  all() { return People.living().filter(p => p.alive && p.capanga && p.post); },
  // ponto de guarda (em blocos): a praça da vila ou a frente do portão do castelo
  spot(post) {
    if (post.kind === 'spot') return { x: post.x + 0.5, y: post.y + 0.5 };
    if (post.kind === 'village') { const v = World.villages[post.vi]; return { x: v.x + 0.5, y: v.y + 0.5 }; }
    const d = World.capitals[post.civ].door; return { x: d.x + 0.5, y: d.y + 2.5 };
  },
  despawn(p) { for (const e of G.ents) if (e.npc === p) e.dead = true; G.spawned.delete(p.id); },
  assign(p, post) {
    if (!p.capanga) return false;
    if (!this.valid(post)) { UI.msg('Você não manda mais neste lugar.', 'bad'); return false; }
    if (this.same(p.post, post)) return false;
    if (this.at(post).length >= this.cap(post)) { UI.msg(`${this.name(post)} já tem ${this.cap(post)} guardas, o máximo.`, 'bad'); return false; }
    this.despawn(p);
    p.post = post.kind === 'spot' ? { kind: 'spot', x: post.x, y: post.y } : { kind: post.kind, vi: post.vi, civ: post.civ, mine: this.mine(post) };
    const s = this.spot(post);
    if (U.dist(P.x / TILE, P.y / TILE, s.x, s.y) < 30) this.spawn(p);
    UI.msg(post.kind === 'spot' ? `🛡️ ${p.name} fica aqui de guarda. Volte e converse para ${p.sex === 'f' ? 'ela' : 'ele'} seguir você de novo.`
      : `🛡️ ${People.full(p)} vai ${this.mine(post) ? 'montar guarda' : 'esperar você'} em ${this.name(post)}.`, 'gold');
    return true;
  },
  recall(p) {
    if (!p.post) return false;
    if (Game.allies().length >= Game.followerCap()) { UI.msg('Você já tem seguidores demais. Dispense alguém ou consiga mais espaço (títulos, casas).', 'bad'); return false; }
    const where = this.name(p.post);
    this.despawn(p);
    p.post = null;
    Game.spawnCapanga(p);
    UI.msg(`👣 ${p.name} deixou a guarda de ${where} e voltou a seguir você.`, 'gold');
    return true;
  },
  spawn(p) {
    const s = this.spot(p.post), sp = freeSpotNear(s.x * TILE, s.y * TILE, 4 * TILE);
    const e = Game.spawn('sentry', sp.x, sp.y, { leash: 7, npc: p });
    e.aggroOv = 11;
    G.spawned.set(p.id, e);
    return e;
  },
  // os guardas aparecem no posto quando o jogador está por perto
  ambient() {
    if (G.dungeon) return;
    for (const p of this.all()) {
      if (G.spawned.has(p.id) || p.jail > G.day || !this.valid(p.post)) continue;
      const s = this.spot(p.post);
      if (U.dist(P.x / TILE, P.y / TILE, s.x, s.y) < 30) this.spawn(p);
    }
  },
  // força dos guardas no lugar atacado (para batalhas resolvidas longe do jogador)
  power(target) {
    const post = target.kind === 'gate' ? { kind: 'castle', civ: target.civ } : target.kind === 'village' ? { kind: 'village', vi: target.vi } : null;
    if (!post || !this.mine(post)) return 0;
    return this.at(post).reduce((s, p) => s + 2 + People.capangaStats(p).dmg / 12, 0);
  },
  // quem perdeu a vila ou o castelo volta a seguir o jogador
  dayTick() {
    for (const p of this.all()) {
      if (this.valid(p.post)) continue;
      const where = this.name(p.post);
      this.despawn(p); p.post = null;
      Game.spawnCapanga(p);
      UI.msg(`${p.name} não pode mais guardar ${where} e voltou para o seu lado.`, 'bad');
    }
  },
};

// ====================================================================== pá: cavar e aterrar
// Cavar: terra firme vira água rasa e água rasa vira mar aberto (cada buraco rende Terra e às vezes um achado).
// Aterrar: a Terra da mochila enche o mar aberto (vira água rasa) e a água rasa (vira terra firme).
// Serve para abrir canais e lagos, fossos de defesa (ninguém atravessa o mar aberto a pé), ligar ilhas,
// levar a água até uma vila para erguer um porto ou ganhar terreno do mar.
const DIG_LAND = [T.GRASS, T.FOREST, T.HILL, T.SAND, T.SNOW, T.SWAMP, T.DESERT, T.TUNDRA, T.STEPPE];
const Dig = {
  prog: {}, // esforço já feito em cada bloco (só enquanto joga)
  warnT: 0,
  held() { const k = P.equip.tool, it = k && ITEMS[k]; return it && it.tool === 'shovel' ? it : null; },
  // modos: cavar, aterrar com terra (vira gramado) e aterrar com areia (vira chão de areia)
  mode() { return P.digMode === 'fill' || P.digMode === 'fillsand' ? P.digMode : 'dig'; },
  filling() { return this.mode() !== 'dig'; },
  mat() { return this.mode() === 'fillsand' ? 'sand' : 'dirt'; },
  toggle() {
    const next = { dig: 'fill', fill: 'fillsand', fillsand: 'dig' };
    P.digMode = next[this.mode()];
    UI.msg(P.digMode === 'fill' ? `🟫 Pá: ATERRAR COM TERRA — a água vira gramado verde (você tem ${Inv.count('dirt')} de Terra).`
      : P.digMode === 'fillsand' ? `🟨 Pá: ATERRAR COM AREIA — a água vira chão de areia (você tem ${Inv.count('sand')} de Areia).`
      : '🪏 Pá: CAVAR — terra vira água rasa e água rasa vira mar aberto (areia e deserto dão Areia).', 'gold');
    if (Touch.on) Touch.update();
  },
  // bloco-alvo: o da frente, ou o do mouse quando ele está perto do herói
  target(useMouse, aim) {
    let fx = Math.floor((P.x + Math.cos(useMouse ? aim : (P.dir > 0 ? 0 : Math.PI)) * 26) / TILE), fy = Math.floor((P.y - 8) / TILE);
    if (useMouse) { const mx = Math.floor(G.mouse.wx / TILE), my = Math.floor(G.mouse.wy / TILE); if (U.dist(mx + 0.5, my + 0.5, P.x / TILE, (P.y - 8) / TILE) < 2.3) { fx = mx; fy = my; } }
    return { x: fx, y: fy };
  },
  // o que a pá faria neste bloco: { err } ou { op, to, need (golpes), cost (Terra) }
  plan(tx, ty) {
    if (G.dungeon) return { err: 'Não dá para cavar nas cavernas' };
    if (!World.inb(tx, ty) || tx < 1 || ty < 1 || tx >= WORLD_W - 1 || ty >= WORLD_H - 1) return { err: 'Fora do mapa' };
    const i = World.idx(tx, ty), t = World.tiles[i], fill = this.filling();
    if (t === T.ROAD || t === T.BRIDGE) return { err: 'Remova a estrada primeiro' };
    if (t === T.MOUNT || t === T.CWALL || t === T.CFLOOR) return { err: 'A pá não vence esta rocha' };
    if (World.blocker(i)) return { err: 'Há uma construção aqui' };
    if (World.obj[i]) return { err: 'Remova árvores/rochas primeiro' };
    if (Farm.plots()[i]) return { err: 'Aqui há uma plantação' };
    const town = Urban.foreignTown(tx, ty);
    if (town) return { err: `Só o governador da vila ou o rei pode cavar em ${town}` };
    if (fill) {
      if (t === T.DEEP) return World.isleOf ? { err: 'O mar aberto é fundo demais para aterrar: entre os continentes só se passa de navio' } : { op: 'fill', to: T.WATER, need: 2, cost: 1 };
      if (t === T.WATER) return { op: 'fill', to: this.mat() === 'sand' ? T.SAND : T.GRASS, need: 2, cost: 2 };
      return { err: 'Já é terra firme' };
    }
    if (DIG_LAND.includes(t)) return { op: 'dig', to: T.WATER, need: 3 };
    if (t === T.WATER) {
      // o mar aberto não se atravessa a pé: ninguém pode estar em cima
      if (Math.floor(P.x / TILE) === tx && Math.floor((P.y - 4) / TILE) === ty) return { err: 'Você está em cima' };
      if (G.ents.some(e => !e.dead && Math.floor(e.x / TILE) === tx && Math.floor(e.y / TILE) === ty)) return { err: 'Tem alguém aí' };
      return { op: 'dig', to: T.DEEP, need: 4 };
    }
    if (t === T.DEEP) return { err: 'Já é mar aberto' };
    return { err: 'Não dá para cavar aqui' };
  },
  // há água por perto? (o aterro vira areia de praia; longe da água vira campo)
  shore(tx, ty) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && World.isWater(World.tile(tx + dx, ty + dy))) return true;
    return false;
  },
  use(tx, ty) {
    const it = this.held(); if (!it) return false;
    const p = this.plan(tx, ty), px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE;
    const warn = m => { if (G.realTime - this.warnT > 1.2) { this.warnT = G.realTime; Game.addText(px, py - 12, '✖ ' + m, '#ff8a8a'); } };
    if (p.err) { warn(p.err); return true; }
    const mat = this.mat();
    if (p.op === 'fill' && Inv.count(mat) < p.cost) { warn(mat === 'sand' ? `Falta Areia (precisa de ${p.cost}) — cave na praia ou no deserto` : `Falta Terra (precisa de ${p.cost}) — cave em terra firme para juntar`); return true; }
    const i = World.idx(tx, ty), wet = World.isWater(World.tiles[i]);
    P.aim = Math.atan2(py - (P.y - 14), px - P.x); P.dir = px < P.x ? -1 : 1;
    this.prog[i] = (this.prog[i] || 0) + it.power;
    Game.burst(px, py, wet ? '#6ab0ff' : '#8a6a42', 6);
    Sound.play(wet ? 'splash' : 'chop', { vol: 0.5 });
    if (this.prog[i] < p.need) return true;
    delete this.prog[i];
    const from = World.tiles[i];
    this.set(i, p.to);
    if (p.op === 'dig') {
      const sandy = from === T.SAND || from === T.DESERT;
      Inv.add(sandy ? 'sand' : 'dirt', 1); Progress.add('dug');
      Game.addText(px, py - 14, sandy ? '+1 Areia' : '+1 Terra', sandy ? '#f0dc9a' : '#d8b98a');
      if (DIG_LAND.includes(from)) this.find(px, py, from, tx, ty);
    } else {
      Inv.add(mat, -p.cost); Progress.add('filled');
      Game.addText(px, py - 14, p.to === T.WATER ? 'Mar aberto → água rasa' : p.to === T.SAND ? 'Chão de areia!' : 'Gramado verde!', '#d8b98a');
    }
    return true;
  },
  // o que a terra esconde: pedras, argila na beira da água, raízes, ossos, moedas antigas e, raramente, um tesouro
  find(px, py, from, tx, ty) {
    const got = [], add = (k, n) => { Inv.add(k, n); got.push(`+${n} ${ITEMS[k].name}`); };
    if (Math.random() < (from === T.HILL ? 0.5 : 0.25)) add('stone', 1);
    if (Math.random() < (this.shore(tx, ty) ? 0.4 : 0.12)) add('clay', 1);
    if (from === T.FOREST && Math.random() < 0.3) add('fiber', 1);
    if (Math.random() < 0.05) add('bone', 1);
    if (Math.random() < 0.03) add('ancient_coin', 1);
    if (Math.random() < 0.012) {
      const g = U.rint(60, 180); P.gold += g; got.push(`+${g} Salin`);
      if (Math.random() < 0.35) add('gem', 1);
      UI.banner('💰 Tesouro enterrado!'); Sound.play('coin'); Progress.add('treasures');
    }
    got.forEach((t, k) => Game.addText(px, py - 28 - k * 14, t, '#ffe9a8'));
  },
  // muda o terreno e guarda a mudança no jogo salvo
  set(i, t) {
    World.freeHidden(i);
    World.setTile(i, t);
    World.regrow = World.regrow.filter(r => r.i !== i);
    const E = Urban.E();
    E.terra = E.terra || {};
    E.terra[i] = t; delete E.roads[i]; delete E.mine[i];
  },
  // marca no chão o bloco que a pá vai cavar ou aterrar
  draw(ctx, cx, cy) {
    if (!this.held() || G.dungeon || P.sailing || P.mounted || UI.isOpen() || Urban.mode || G.placing) return;
    const aim = Math.atan2(G.mouse.wy - (P.y - 14), G.mouse.wx - P.x), t = this.target(!Touch.on, aim), p = this.plan(t.x, t.y);
    const ok = !p.err && !(p.op === 'fill' && Inv.count(this.mat()) < p.cost), fill = this.filling();
    const X = t.x * TILE - cx, Y = t.y * TILE - cy, done = ok ? (this.prog[World.idx(t.x, t.y)] || 0) / p.need : 0;
    ctx.fillStyle = ok ? (fill ? 'rgba(170,120,60,0.28)' : 'rgba(80,160,255,0.25)') : 'rgba(220,60,60,0.18)';
    ctx.fillRect(X, Y, TILE, TILE);
    if (done > 0) { ctx.fillStyle = 'rgba(255,233,168,0.8)'; ctx.fillRect(X + 2, Y + TILE - 5, (TILE - 4) * done, 3); }
    ctx.strokeStyle = ok ? (fill ? '#e0b070' : '#9ad0ff') : 'rgba(255,120,120,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.strokeRect(X + 1, Y + 1, TILE - 2, TILE - 2); ctx.setLineDash([]);
  },
};
