// Dentro de um imóvel nada do lado de fora alcança o herói: os eventos do mundo (o dragão) não começam, as feras de
// fora não miram quem está lá dentro, a seta do destino some e o destino não é "alcançado"; o mapa põe você na porta
// do imóvel (não no cômodo montado no mar) e nem o mapa nem o minimapa desenham o cômodo.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; P.god = true;
      const s = World.structs.find(x => x && !x.removed && x.type === 'tavern' && Places.def(x));
      P.x = (s.x + s.w / 2) * TILE; P.y = (s.y + s.h + 1) * TILE;
      G.ping = { x: s.x + 40, y: s.y, name: 'Teste' };
      ok(Places.enterRoom(s) && G.place && G.place.kind === 'room', 'não entrou na taverna');
      const K = G.place.keep, back = G.place.back;
      // os eventos do mundo esperam
      G.wevent = null; WorldEvents.t = 0; const rnd = Math.random; Math.random = () => 0.99;
      try { for (let k = 0; k < 5; k++) { WorldEvents.t = 0; G.day = 10; WorldEvents.update(1); } } finally { Math.random = rnd; }
      ok(!G.wevent && !G.ents.some(e => e.kind === 'dragon' && !e.dead), 'um evento do mundo começou dentro do imóvel');
      // a fera de fora (que vinha atrás de você) larga o alvo e não machuca
      const d = Game.spawn('dragon', (K.x0 - 2) * TILE, (K.y0 + K.h / 2) * TILE, { leash: 40 }); d.target = P; d.aggroOv = 999;
      const hp = P.hp; P.god = false;
      for (let k = 0; k < 20; k++) d.update(0.1);
      ok(d.target !== P, 'a fera de fora continua mirando quem está dentro do imóvel');
      ok(P.hp === hp, 'a fera de fora machucou quem está dentro do imóvel');
      P.god = true; d.dead = true;
      // quem está lá dentro também não mira quem está fora
      const w = Game.spawn('wolf', (K.x0 - 2) * TILE, (K.y0 + 3) * TILE, { leash: 40 }); w.aggroOv = 999;
      for (let k = 0; k < 10; k++) w.update(0.1);
      ok(w.target !== P, 'o lobo de fora mirou quem está dentro');
      w.dead = true;
      // marcador: não é alcançado nem desenhado lá dentro
      ok(G.ping && G.ping.name === 'Teste', 'o destino sumiu ao entrar');
      { const cv = document.createElement('canvas').getContext('2d'); let drew = 0; const f0 = MapView.drawPin; MapView.drawPin = (...a) => { drew++; return f0.apply(MapView, a); };
        try { Game.drawPing(cv, P.x - 400, P.y - 300, 800, 600, 1); } finally { MapView.drawPin = f0; }
        ok(!drew, 'a seta do destino aparece dentro do imóvel'); }
      // o mapa: você está na porta do imóvel
      const me = MapView.me(); ok(Math.abs(me.x - back.x / TILE) < 0.01 && Math.abs(me.y - back.y / TILE) < 0.01, 'o mapa põe você no cômodo, não no imóvel');
      // o minimapa e o mapa grande mostram o mar de antes no lugar do cômodo
      const fl = World.idx(G.place.fx0 + 1, G.place.fy0 + 1), o = (G.place.fy0 + 1 - K.y0) * K.w + (G.place.fx0 + 1 - K.x0);
      ok(World.tiles[fl] !== K.tiles[o], 'o chão do cômodo não foi montado');
      const c1 = World.miniColor(fl).join(); const t0 = World.tiles[fl]; World.tiles[fl] = K.tiles[o]; G.place.keep = null; const c2 = World.miniColor(fl).join(); World.tiles[fl] = t0; G.place.keep = K;
      ok(c1 === c2, 'o minimapa pinta o cômodo');
      const gx = Math.floor((G.place.fx0 + 1) / CH), gy = Math.floor((G.place.fy0 + 1) / CH), tiles0 = World.tiles.slice(K.x0 + K.y0 * WORLD_W, K.x0 + K.y0 * WORLD_W + K.w);
      MapView.chunkCache = new Map(); ok(MapView.mapChunk(gx, gy, true) === 'new', 'o mapa não desenhou o pedaço');
      ok(tiles0.every((t, k) => World.tiles[K.x0 + K.y0 * WORLD_W + k] === t) && World.tiles[fl] === t0, 'desenhar o mapa mexeu no chão do cômodo');
      { const cv = World.getChunk(gx, gy), g = document.createElement('canvas'); g.width = cv.width; g.height = cv.height; const c = g.getContext('2d'); c.drawImage(cv, 0, 0);
        ok(c.getImageData(0, 0, 1, 1).data.length === 4, 'o pedaço do jogo sumiu'); }
      // ao sair, tudo volta: o destino continua marcado
      Places.exit(true);
      ok(!G.place && G.ping && G.ping.name === 'Teste', 'ao sair o destino não continuou');
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
