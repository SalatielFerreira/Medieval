// 🛡️ Uma janela de brasão para tudo o que é seu: a sua casa (brasão e cor), a sua fortaleza (brasão próprio, que
// começa igual ao da casa; a bandeira nos portões e a cor no mapa e no canto da tela) e a religião do seu reino (qual das
// 7 fés e a bandeira dela; trocar de fé custa −15 de felicidade). Guardar volta para a janela de antes; tudo continua
// depois de salvar e carregar.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const out = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      const click = sel => { const b = document.querySelector(sel); ok(b, 'não achei ' + sel); if (b) b.click(); return !!b; };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const fam = Families.ensurePlayer();
      // ---- a casa: brasão e cor, e volta para a página da família
      UI.sel.knav = 'family'; UI.showKingdom(); const nav0 = UI.sel.knav;
      click('#panel [data-act="armsEdit"]');
      ok(UI.cur.fn === 'showArmsEdit' && document.getElementById('winArms'), 'a janela do brasão da casa não abriu');
      click('#winArms [data-k="_col"][data-v="#8e44c4"]'); click('#winArms [data-k="charge"][data-v="owl"]');
      UI.act('armsSave', {});
      ok(fam.color === '#8e44c4' && fam.arms.charge === 'owl' && fam.arms._col === undefined, 'guardar não mudou a cor e o brasão da casa: ' + fam.color + ' ' + JSON.stringify(fam.arms));
      ok(UI.cur.fn === 'showKingdom' && UI.sel.knav === nav0, 'guardar não voltou à página da família');
      UI.act('armsEdit', {}); click('#winArms [data-k="charge"][data-v="bear"]'); UI.act('armsCancel', {});
      ok(fam.arms.charge === 'owl', 'voltar sem mudar mudou o brasão');
      // ---- a fortaleza
      const N = 9, inV = (x, y) => World.villages.some(v => v && Math.abs(x - v.x) <= PLAN_HX + 4 && Math.abs(y - v.y) <= PLAN_HY + 4);
      const freeSq = (x, y) => { for (let j = y; j < y + N; j++) for (let i = x; i < x + N; i++) { if (!World.inb(i, j)) return false; const k = World.idx(i, j), t = World.tiles[k]; if (!TINFO[t].walk || World.isWater(t) || t === T.ROAD || World.sgrid[k] >= 0 || inV(i, j)) return false; } return true; };
      const c0 = World.capitals[0]; let at = null;
      for (let r = 12; r < 70 && !at; r += 2) for (let a = 0; a < 24 && !at; a++) { const x = Math.round(c0.x + Math.cos(a / 24 * 6.283) * r), y = Math.round(c0.y + Math.sin(a / 24 * 6.283) * r); if (freeSq(x, y)) at = { x, y }; }
      ok(at, 'não achei lugar para a fortaleza'); if (!at) return bad;
      const gx = at.x + 4, gy = at.y + N - 1;
      for (let j = at.y; j < at.y + N; j++) for (let i = at.x; i < at.x + N; i++) World.obj[World.idx(i, j)] = 0;
      const wall = (x, y) => World.addStruct('wall_stone', x, y, 1, 1, 'player', { built: true });
      for (let i = at.x; i < at.x + N; i++) { wall(i, at.y); if (i !== gx) wall(i, at.y + N - 1); }
      for (let j = at.y + 1; j < at.y + N - 1; j++) { wall(at.x, j); wall(at.x + N - 1, j); }
      const g = Urban.addCivic('vgate', gx, gy, Gate.anyVillage(gx, gy)); g.pgate = true; const E = Urban.E(); E.added[E.added.length - 1].pgate = true; E.added[E.added.length - 1].byP = true; g.byP = true;
      const f = Fort.of(at.x + 4, at.y + 4); ok(f, 'o cercado não virou fortaleza'); if (!f) return bad;
      ok(Fort.arms(f).charge === 'owl', 'a fortaleza não começa com o brasão da casa');
      Gate.open(g.id);
      ok(UI.panel.querySelector('.gt-place .fort-arms svg'), 'a janela da fortaleza não mostra o brasão');
      const pb = UI.panel.querySelector('.pb'); ok(pb.scrollHeight <= pb.clientHeight + 2, 'a janela da fortaleza passou a rolar');
      click('.gt-place .fort-arms');
      ok(UI.cur.fn === 'showArmsEdit' && UI.cur.args[0] === 'fort', 'o brasão da fortaleza não abre o editor');
      click('#winArms [data-k="charge"][data-v="dragon"]'); click('#winArms [data-k="field"][data-v="#3fae4a"]');
      UI.act('armsSave', {});
      ok(Fort.arms(f).charge === 'dragon' && Fort.color(f) === '#3fae4a', 'guardar não mudou o brasão da fortaleza');
      ok(fam.arms.charge === 'owl', 'mudar a fortaleza mudou o brasão da casa');
      ok(UI.cur.fn === 'showGate', 'guardar não voltou à janela do portão');
      P.x = (at.x + 4.5) * TILE; P.y = (at.y + 3.5) * TILE; UI.updateHUD();
      ok(/3fae4a/i.test(document.getElementById('clkZone').innerHTML.replace(/rgb\(63, 174, 74\)/, '#3fae4a')), 'o canto da tela não usa a cor da fortaleza');
      ok(MapView.places().some(p => p.sub === 'Sua fortaleza' && p.color === '#3fae4a'), 'o mapa não usa a cor da fortaleza');
      // a bandeira é desenhada sobre o portão
      const cv = document.createElement('canvas'); cv.width = cv.height = 200; const cx = cv.getContext('2d'); let drew = 0; const fr = cx.fillRect.bind(cx), di = cx.drawImage.bind(cx);
      cx.fillRect = (...a) => { drew++; return fr(...a); }; cx.drawImage = (...a) => { drew++; return di(...a); };
      Fort.flagImg(f); await new Promise(r => setTimeout(r, 120)); drew = 0; World.drawStruct(cx, g, 80, 120, 1);
      const d1 = drew; drew = 0; const g2 = World.structs.find(s => s && !s.removed && s.type === 'vgate' && s !== g && !(Fort.gring.get(s.id))); if (g2) World.drawStruct(cx, g2, 80, 120, 1);
      ok(!g2 || d1 > drew, 'o portão da fortaleza não tem bandeira');
      // o nome não apaga o brasão; "usar o brasão da casa"
      document.getElementById('fortName').value = 'Rocha Alta'; UI.act('fort', { op: 'name', i: String(f.id) });
      ok(Fort.name(f) === 'Rocha Alta' && Fort.arms(f).charge === 'dragon', 'dar nome apagou o brasão');
      UI.act('armsEdit', { kind: 'fort', id: String(f.id) }); click('#winArms [data-k="_house"]');
      ok(UI.sel.armsDraft.charge === 'owl', '"Usar o brasão da casa" não trouxe o brasão da casa'); UI.act('armsCancel', {});
      ok(Fort.arms(f).charge === 'dragon', 'voltar sem mudar mudou a fortaleza');
      // ---- a religião do reino
      const civ = G.civs.find(c => c && !c.dead && c.ruler === 'npc'), ci = civ.id;
      Religion.show(ci); ok(!UI.panel.querySelector('[data-kind="faith"]'), 'quem não é rei vê o botão de mudar a religião');
      UI.act('armsEdit', { kind: 'faith', id: String(ci) }); ok(UI.cur.fn !== 'showArmsEdit', 'quem não é rei abre o editor da religião');
      civ.ruler = 'player'; civ.happy = 70;
      UI.close(); UI.sel.knav = 'x:reign'; UI.sel.rnRole = 'k:' + ci; UI.sel.rnTab = 'brasao'; UI.showKingdom();
      ok(UI.panel.querySelector('.hp-faith svg'), 'Reinado → Brasão não mostra a bandeira da fé');
      const old = Religion.of(ci), to = Object.keys(RELIGIONS).find(k => k !== old);
      click('#panel [data-act="armsEdit"][data-kind="faith"]');
      ok(UI.cur.fn === 'showArmsEdit' && document.querySelectorAll('#winArms .aed-rel button').length === 7, 'o editor da religião não mostra as 7 fés');
      click(`#winArms [data-k="_rel"][data-v="${to}"]`);
      ok(UI.sel.armsDraft.charge === RELIGIONS[to].emb, 'escolher a fé não trouxe a bandeira dela');
      ok(/−15/.test(document.querySelector('#winArms .aed-note').textContent), 'o aviso do custo não aparece');
      click('#winArms [data-k="charge"][data-v="sun"]');
      const wa = document.getElementById('winArms'); ok(wa.querySelector('.aed-opts').scrollHeight <= wa.querySelector('.aed-opts').clientHeight + 2, 'as opções da religião não cabem');
      UI.act('armsSave', {});
      ok(Religion.of(ci) === to && civ.happy === 55, 'guardar não trocou a fé (ou não custou −15): ' + Religion.of(ci) + ' ' + civ.happy);
      ok(Religion.look(ci).charge === 'sun' && /sun|<g/.test(Religion.civFlag(ci)), 'a bandeira da fé do reino não foi guardada');
      ok(Religion.flag(to) !== Religion.civFlag(ci), 'mudar a bandeira no reino mudou a fé em todo o mundo');
      ok(UI.cur.fn === 'showKingdom' && UI.sel.rnTab === 'brasao', 'guardar não voltou ao Reinado');
      // só a bandeira (mesma fé): sem custo
      UI.act('armsEdit', { kind: 'faith', id: String(ci) }); click('#winArms [data-k="charge"][data-v="moon"]'); UI.act('armsSave', {});
      ok(civ.happy === 55 && Religion.look(ci).charge === 'moon', 'mudar só a bandeira custou felicidade');
      Religion.show(ci); ok(UI.panel.querySelector('[data-act="armsEdit"][data-kind="faith"]'), 'a janela das religiões não tem o botão do rei');
      // ---- salvar e carregar
      Game.save(); await Game.load(3);
      const f2 = Fort.of(at.x + 4, at.y + 4), fam2 = Families.ensurePlayer();
      ok(f2 && Fort.arms(f2).charge === 'dragon' && Fort.name(f2) === 'Rocha Alta', 'o brasão da fortaleza não voltou depois de carregar');
      ok(fam2.color === '#8e44c4' && fam2.arms.charge === 'owl', 'a cor da casa não voltou depois de carregar');
      ok(Religion.of(ci) === to && Religion.look(ci).charge === 'moon', 'a religião do reino não voltou depois de carregar');
      return bad;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
