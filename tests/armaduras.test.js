// Armaduras de cada cultura: cada uma das 10 culturas tem o seu elmo e a sua armadura (js/armaduras.js), com a mesma
// chave da arquitetura; os guardas e os cavaleiros de um reino vestem a da cultura dele; quem veste uma peça da mochila
// mantém a cor dela; o herói continua com o desenho de sempre.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const out = {};
      // 1) uma armadura por cultura, a mesma chave das construções
      out.styles = CULTURE_ARCH.filter(k => ARMOR_STYLES[k]).length;
      out.civMatch = CIV_DEFS.map((d, ci) => Armor.of(ci) === Arch.of(ci)).every(Boolean);
      out.freeLand = Armor.of(-1);
      // 2) cada estilo dá uma figura diferente (e diferente da de sempre)
      const pic = st => { const c = document.createElement('canvas'); c.width = 60; c.height = 70; const g = c.getContext('2d'); g.translate(30, 64); g.scale(1.5, 1.5);
        drawHuman(g, 0, 0, { body: '#7a2a2a', legs: '#3a3a40', astyle: st, helmet: '#9aa0a8', armor: '#8d949c', dir: 1, anim: 0 }); return c.toDataURL(); };
      const plain = pic(undefined), seen = new Set([plain]);
      out.distinct = CULTURE_ARCH.filter(k => k !== 'feudal').every(k => { const p = pic(k); const nw = !seen.has(p); seen.add(p); return nw; });
      out.feudalSame = pic('feudal') === plain;
      // 3) cavaleiro de um reino japonês e de um grego: a forma e as cores da cultura
      const civOf = st => CIV_DEFS.findIndex((d, ci) => Arch.of(ci) === st);
      const jp = civOf('japones'), gr = civOf('grego');
      const kn = G.people.find(p => p.alive && p.rank === 'knight' && p.age >= 18);
      out.hasKnight = !!kn;
      if (kn) {
        const civ0 = kn.civ, eq0 = Object.assign({}, kn.equip);
        kn.equip = {}; kn.civ = jp; const a = People.look(kn);
        out.jp = { st: a.astyle, h: a.helmet === ARMOR_STYLES.japones.helmet, ar: a.armor === ARMOR_STYLES.japones.armor };
        kn.civ = gr; const b = People.look(kn); out.gr = b.astyle;
        const item = Object.keys(ITEMS).find(k => ITEMS[k].slot === 'torso' && ITEMS[k].def >= 3);
        kn.equip = { torso: item }; const c = People.look(kn); out.item = { st: c.astyle, col: c.armor === ITEMS[item].color };
        kn.civ = civ0; kn.equip = eq0;
      }
      // camponês sem armadura: nada muda (nenhum estilo)
      const pe = G.people.find(p => p.alive && p.rank === 'peasant' && !p.equip.torso && !p.equip.head);
      out.peasant = pe ? People.look(pe).astyle : null;
      // 4) guardas do reino: desenhados com a armadura da cultura (sem erro)
      const gd = G.ents.find(e => !e.dead && e.kind === 'guard' && e.civ >= 0);
      out.guard = !!gd;
      if (gd) { let used = null; const f0 = Armor.look; Armor.look = function (civ, t) { used = civ; return f0.call(this, civ, t); };
        const c = document.createElement('canvas').getContext('2d'); try { gd.draw(c, 0, 0); } catch (e) { out.gErr = e.message; } Armor.look = f0;
        out.guardCiv = used === gd.civ; }
      return out;
    });
    if (r.styles !== 10) fails.push(`só ${r.styles} das 10 culturas têm armadura`);
    if (!r.civMatch) fails.push('a armadura de algum reino não segue a cultura das construções');
    if (r.freeLand !== 'feudal') fails.push(`fora de reino a armadura devia ser a feudal (${r.freeLand})`);
    if (!r.distinct) fails.push('duas culturas desenham a mesma armadura');
    if (!r.feudalSame) fails.push('a armadura feudal mudou o desenho de sempre');
    if (!r.hasKnight) fails.push('nenhum cavaleiro no mundo para conferir');
    else {
      if (r.jp.st !== 'japones' || !r.jp.h || !r.jp.ar) fails.push(`cavaleiro de reino japonês sem a armadura dele: ${JSON.stringify(r.jp)}`);
      if (r.gr !== 'grego') fails.push(`cavaleiro de reino grego com ${r.gr}`);
      if (!r.item.col || !r.item.st) fails.push(`quem veste uma peça devia manter a cor dela na forma da cultura: ${JSON.stringify(r.item)}`);
    }
    if (r.peasant) fails.push(`camponês sem armadura ganhou estilo ${r.peasant}`);
    if (r.guard) { if (r.gErr) fails.push('erro ao desenhar o guarda: ' + r.gErr); if (!r.guardCiv) fails.push('o guarda não usa a armadura do reino dele'); }
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
