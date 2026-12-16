// Construção demolida, queimada ou em ruína: a estrada em volta dela some (e o caminho que só levava a ela), sem
// desligar as vilas nem as outras construções; a estrada colada em outra construção fica; e continua assim depois de
// salvar e carregar. Trecho de muralha que vira portão não leva a estrada junto.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true;
      const road = (x, y) => World.inb(x, y) && World.tiles[World.idx(x, y)] === T.ROAD;
      const ring = s => { const o = []; for (let j = s.y - 1; j <= s.y + s.h; j++) for (let i = s.x - 1; i <= s.x + s.w; i++) if (!(i >= s.x && i < s.x + s.w && j >= s.y && j < s.y + s.h)) o.push([i, j]); return o; };
      const near = (s, i, j) => { for (let y = j - 1; y <= j + 1; y++) for (let x = i - 1; x <= i + 1; x++) { if (!World.inb(x, y)) continue; const t = World.structs[World.sgrid[World.idx(x, y)]]; if (t && t !== s && !t.removed && !t.hidden && !t.ruined) return true; } return false; };
      // quem tem estrada colada (para ver que ninguém ficou sem)
      const access = () => { const m = new Map(); for (const s of World.structs) if (s && !s.removed && !s.hidden && !s.ruined && s.w >= 2) m.set(s, ring(s).some(([i, j]) => road(i, j))); return m; };
      const net0 = Pack.nets();
      // 1) demolir um prédio do castelo que tenha estrada em volta
      const s = World.structs.find(q => q && !q.removed && !q.hidden && ['cathedral', 'arena', 'cemetery', 'prison'].includes(q.type) && ring(q).filter(([i, j]) => road(i, j)).length >= 6);
      ok(s, 'nenhum prédio de castelo com estrada em volta'); if (!s) return bad;
      const acc0 = access(), r0 = ring(s).filter(([i, j]) => road(i, j)).length;
      World.removeStruct(s);
      const left = ring(s).filter(([i, j]) => road(i, j)), stray = left.filter(([i, j]) => !near(s, i, j) && !Pack.street(i, j));
      ok(left.length < r0, `a estrada em volta não saiu (${left.length} de ${r0})`);
      console.log(`estrada em volta do prédio demolido: ${r0} → ${left.length} (${stray.length} ficaram para não desligar ninguém)`);
      ok(stray.length <= 4, `ficou estrada demais em volta do prédio demolido: ${stray.length} blocos soltos`);
      ok(Pack.nets() === net0, 'a demolição desligou vilas da malha de estradas');
      const acc1 = access(); for (const [q, had] of acc0) if (had && q !== s && !acc1.get(q)) ok(false, `${q.type} ficou sem estrada colada`);
      const gone = ring(s).filter(([i, j]) => !road(i, j) && World.inb(i, j)).map(([i, j]) => World.idx(i, j));
      // 2) casa de vila que vira ruína (cerco)
      const vi = World.villages.findIndex(v => v && !v.ruin && !v.free), v = World.villages[vi];
      const h = World.structs.find(q => q && q.type === 'vhouse' && !q.hidden && !q.removed && q.village === vi && ring(q).some(([i, j]) => road(i, j) && !near(q, i, j) && !Pack.street(i, j)));
      if (h) { h.ruined = true; v.ruin = 1; Towns.show(v); const st = ring(h).filter(([i, j]) => road(i, j) && !near(h, i, j) && !Pack.street(i, j)); ok(st.length <= 2, `a casa em ruína ficou com estrada solta em volta: ${st.length}`); v.ruin = 0; h.ruined = false; ok(Pack.nets() === net0, 'a ruína desligou vilas'); }
      else console.log('nenhuma casa com estrada solta em volta para virar ruína');
      // 3) trecho de muralha que vira portão: a estrada do portão fica
      const g = World.structs.find(q => q && !q.removed && q.type === 'vwall' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => road(q.x + dx, q.y + dy)));
      if (g) { const rr = ring(g).filter(([i, j]) => road(i, j)).length; World.removeStruct(g); ok(ring(g).filter(([i, j]) => road(i, j)).length === rr, 'tirar um trecho de muralha apagou a estrada em volta'); }
      // 4) salvar e carregar: continua sem a estrada
      Game.save(); await Game.load(3);
      // (o prédio do castelo que o reino refaz ao carregar volta com a estrada em volta, como todo imóvel)
      const back = World.structs.some(q => q && !q.removed && q.type === s.type && q.x === s.x && q.y === s.y);
      if (back) ok(ring(s).filter(([i, j]) => road(i, j)).length >= 6, 'o prédio refeito ao carregar voltou sem estrada em volta');
      else ok(gone.length && gone.every(k => World.tiles[k] !== T.ROAD), 'a estrada voltou depois de carregar');
      ok(Pack.nets() === net0, 'depois de carregar as vilas não estão ligadas como antes');
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
