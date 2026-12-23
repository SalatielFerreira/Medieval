// Fundar o reino com cultura e religião: erguer o castelo abre a escolha (nada é gasto antes de confirmar); a
// cultura dá a arquitetura (casas e castelo), o título do soberano e Reino/Império; a religião vale para o reino.
// Os reinos do começo seguem a arquitetura da cultura deles. Tudo continua depois de salvar e carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      // os reinos do começo: cada um no estilo da sua cultura
      ok(Arch.of(0) === 'feudal' && Arch.of(2) === 'nordico' && Arch.of(4) === 'grego' && Arch.of(7) === 'egipcio' && Arch.of(8) === 'japones' && Arch.of(9) === 'otomano', 'a arquitetura dos reinos não segue a cultura: ' + CIV_DEFS.map((_, i) => Arch.of(i)));
      ok(Arch.of(-1) === 'feudal' && Arch.of('player') === 'feudal', 'fora dos reinos não é Medieval');
      ok(CIV_DEFS[9].title[0] === 'Sultão' && Religion.of(9) === 'islam' && Religion.culture(9).people === 'Otomanos', 'o Império Otomano não tem a cultura otomana');
      // um lugar livre perto do herói para o castelo
      const b = BUILDINGS.pcastle; let site = null;
      const px = Math.floor(P.x / TILE), py = Math.floor(P.y / TILE);
      for (let r = 2; r < 7 && !site; r++) for (let dy = -r; dy <= r && !site; dy++) for (let dx = -r; dx <= r && !site; dx++) { const tx = px + dx - 3, ty = py + dy - 3; if (!Game.canBuild('pcastle', tx, ty)) site = { tx, ty }; }
      ok(site, 'não achou lugar para o castelo perto do herói'); if (!site) return bad;
      for (const k in b.cost) Inv.add(k, b.cost[k] * 2);
      const have = () => Object.keys(b.cost).map(k => Inv.count(k)).join();
      const h0 = have(), n0 = CIV_DEFS.length;
      const aim = () => { G.placing = 'pcastle'; G.mouse.wx = (site.tx + b.w / 2) * TILE; G.mouse.wy = (site.ty + b.h / 2) * TILE; Game.placeBuilding(); };
      // erguer: abre a escolha e não gasta nada; cancelar também não
      aim();
      ok(UI.cur && UI.cur.fn === 'showFoundRealm', 'erguer o castelo não abriu a escolha da cultura e da religião');
      ok(have() === h0 && CIV_DEFS.length === n0, 'gastou material ou fundou antes de confirmar');
      ok(UI.panel.querySelectorAll('.fr-cu').length === 10 && UI.panel.querySelectorAll('.fr-rel').length === Object.keys(RELIGIONS).length, 'a janela não mostra as 10 culturas e as religiões');
      ok([...UI.panel.querySelectorAll('.fr-cu img')].every(im => /^data:image\/png/.test(im.src)), 'as culturas não mostram a casa de amostra');
      const pb = UI.panel.querySelector('.pb'); ok(pb.scrollHeight <= pb.clientHeight + 2, 'a janela de fundar rola');
      UI.act('close'); ok(have() === h0 && CIV_DEFS.length === n0, 'cancelar gastou material ou fundou');
      // escolher Otomano e Judaísmo, e fundar
      aim(); UI.act('realmCu', { k: '9' }); UI.act('realmRel', { k: 'jud' });
      ok(UI.panel.querySelector('.fr-cu.on b').textContent === 'Otomanos' && /Império/.test(UI.panel.querySelector('.fr-head b').textContent), 'a escolha da cultura não mudou a janela');
      ok(/Judaísmo/.test(UI.panel.querySelector('.fr-rel.on').textContent), 'a escolha da religião não mudou a janela');
      UI.act('realmGo');
      const ci = n0; ok(CIV_DEFS.length === n0 + 1 && G.civs[ci] && G.civs[ci].ruler === 'player', 'não fundou o reino'); if (CIV_DEFS.length !== n0 + 1) return bad;
      ok(have() !== h0, 'fundou sem gastar o material');
      const d = CIV_DEFS[ci];
      ok(d.culture === 9 && d.name === 'Império ' + G.surname && d.title[0] === 'Sultão' && /^Sult/.test(d.ruler), 'o reino não tem a cultura escolhida: ' + JSON.stringify([d.culture, d.name, d.title, d.ruler]));
      ok(Religion.of(ci) === 'jud' && Religion.culture(ci).people === 'Otomanos' && Arch.of(ci) === 'otomano', 'religião, cultura ou arquitetura do reino fundado erradas: ' + [Religion.of(ci), Arch.of(ci)]);
      const cs = World.structs.find(s => s && !s.removed && s.type === 'castle' && s.owner === ci); ok(cs, 'o castelo do reino novo não está no mapa');
      // o porto vem com o reino: na costa mais perto do castelo, no mesmo continente
      const pt = Ports.of(ci); ok(pt && World.sameIsle(pt.x, pt.y, cs.x, cs.y), 'o reino fundado não ganhou o porto dele');
      // salvar e carregar
      Game.save(); await Game.load(G.slot || 1);
      const d2 = CIV_DEFS[ci]; ok(d2 && d2.culture === 9 && d2.name === 'Império ' + G.surname && Religion.of(ci) === 'jud' && Arch.of(ci) === 'otomano', 'a cultura ou a religião do reino fundado sumiram depois de carregar');
      ok(Ports.list().filter(x => x.owner === ci).length === 1, 'depois de carregar o reino fundado não tem um porto (e só um)');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
