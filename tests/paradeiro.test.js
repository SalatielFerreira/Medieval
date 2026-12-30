// Paradeiro: ninguém está em dois lugares ao mesmo tempo.
//  1. A sua família mora na casa principal (a maior): aparece nela e não nas outras casas.
//  2. Quem anda na rua perto da porta não aparece dentro da loja (só quem trabalha ali vai para o posto).
//  3. No dia das Olimpíadas o rei está nos Jogos: não está no trono; no dia seguinte volta.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      Families.ensurePlayer();
      const inside = () => G.ents.filter(e => !e.dead && e.placeNpc && e.npc).map(e => e.npc);
      // 1. a família na casa principal
      const ci = G.civs.findIndex(c => c && !c.dead && c.ruler !== 'player' && c.rulerId != null && World.capitals[c.id]);
      const spots = [];
      for (let r = 6; r < 200 && spots.length < 2; r += 4) for (let a = 0; a < 32 && spots.length < 2; a++) {
        const x = Math.round(World.capitals[ci].x + Math.cos(a / 32 * 6.28) * r), y = Math.round(World.capitals[ci].y + Math.sin(a / 32 * 6.28) * r);
        if (World.areaOk(x, y, 5, 4) && World.areaFree(x, y, 5, 4) && !spots.some(s => Math.abs(s.x - x) < 8 && Math.abs(s.y - y) < 8)) spots.push({ x, y });
      }
      ok(spots.length === 2, 'sem lugar para as duas casas do teste');
      if (spots.length === 2) {
        const small = World.addStruct('cabin', spots[0].x, spots[0].y, 2, 2, 'player'), big = World.addStruct('manor', spots[1].x, spots[1].y, 4, 3, 'player');
        const wife = People.create({ name: 'Helena', sex: 'f', age: 30, rank: 'peasant', civ: -1, home: { type: 'player' } });
        G.family.spouse = wife.id; wife.spouse = 'player';
        ok(Where.familyHome() === big, 'a casa principal da família não é a maior');
        Places.enterRoom(small); ok(!inside().includes(wife), 'a esposa apareceu na casa pequena (ela mora na casa principal)'); Places.exit(true);
        Places.enterRoom(big); ok(inside().includes(wife), 'a esposa não está na casa principal'); Places.exit(true);
        ok(!G.ents.some(e => !e.dead && e.placeNpc), 'sobrou gente de dentro depois de sair');
      }
      // 2. quem anda na rua não está dentro da loja
      const shop = World.structs.find(s => Shops.isShop(s) && Shops.keeper(s) && Places.enterable && Places.enterable(s));
      ok(!!shop, 'sem loja com dono para o teste');
      if (shop) {
        const keeper = Shops.keeper(shop), vi = shop.village;
        const walker = People.residents(vi).find(p => p.alive && People.isAdult(p) && !p.capanga && !p.kin && p !== keeper && p.shop !== shop.okey && !People.isCourt(p));
        const door = { x: (shop.x + shop.w / 2) * TILE, y: (shop.y + shop.h + 0.5) * TILE };
        const outW = Game.spawn('villager', door.x + TILE * 2, door.y + TILE, { npc: walker, civ: walker.civ }); G.spawned.set(walker.id, outW);
        const outK = Game.spawn('villager', door.x - TILE * 2, door.y + TILE, { npc: keeper, civ: keeper.civ }); G.spawned.set(keeper.id, outK);
        Places.enterRoom(shop);
        const ins = inside();
        ok(!ins.includes(walker), 'quem anda na rua apareceu também dentro da loja');
        ok(G.spawned.get(walker.id) === outW && !outW.inRoom, 'quem anda na rua não continuou lá fora');
        ok(ins.includes(keeper), 'o dono da loja não foi para o balcão');
        Places.exit(true);
        ok(!outW.dead && G.spawned.get(walker.id) === outW, 'quem estava na rua sumiu depois que você saiu');
      }
      // 3. o rei nas Olimpíadas
      const castle = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci), king = People.get(G.civs[ci].rulerId);
      Places.enterRoom(castle); ok(inside().includes(king), 'o rei não está no trono num dia comum'); Places.exit(true);
      const S = Games.S(); S.year = 0; Games.start();
      ok(Where.spot(king) === 'games', 'no dia dos Jogos o rei não está nas Olimpíadas');
      Places.enterRoom(castle); ok(!inside().includes(king), 'no dia das Olimpíadas o rei está no trono'); Places.exit(true);
      Places.enterRoom(Arena.arenaOf(S.host));
      const kings = inside().filter(p => Where.kingOf(p));
      ok(kings.includes(king) || !Oly.guests(S.host).includes(ci) && ci !== S.host, 'o rei convidado não está nos Jogos');
      Places.exit(true);
      S.on = false;
      Places.enterRoom(castle); ok(inside().includes(king), 'depois dos Jogos o rei não voltou ao trono'); Places.exit(true);
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
