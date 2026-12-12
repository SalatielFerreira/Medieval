// 👤 A ficha aderente ao que o morador faz: um filho adulto que governa uma vila aparece como governador (não como
// camponês) na ficha, no alto da conversa, na lista de moradores e na escolha do herdeiro; o círculo do rei e o título
// de nobreza também entram; sem cargo, continua o ofício de sempre.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => { try {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      const wait = (ms = 60) => new Promise(res => setTimeout(res, ms));
      UI.banner = () => {}; Dialog.autoYes = true;
      Families.ensurePlayer();
      Game.birth('Murilo', 'm');
      const mu = G.people.find(p => p.kin === 'child' && p.name === 'Murilo');
      mu.age = 27; mu.rank = 'peasant'; Grown.monthTick();
      // sem cargo: camponês
      ok(People.title(mu) === 'Camponês', 'sem cargo, o filho não é mais camponês: ' + People.title(mu));
      // governa uma vila do reino
      const vi = World.villages.findIndex(v => v && !v.free && !v.ruin);
      const v = World.villages[vi]; v.chief = mu.id; mu.home = { type: 'village', idx: vi }; mu.civ = v.civ;
      ok(People.title(mu) === 'Governador', 'o título não virou Governador: ' + People.title(mu));
      UI.showTalk(mu.id); await wait();
      const head = document.querySelector('#panel .ph-sub, #panel .panel-sub, #panel header small');
      const all = document.querySelector('#panel').textContent;
      ok(!/Camponês/.test(all), 'a conversa ainda mostra Camponês');
      ok(/Governador/.test(all), 'a conversa não mostra Governador');
      // a ficha
      const tab = [...document.querySelectorAll('#panel button')].find(b => /Ficha de/.test(b.textContent)); tab && tab.click(); await wait();
      const rows = [...document.querySelectorAll('#panel .pf-r')].map(x => [x.querySelector('span').textContent, x.querySelector('b').textContent]);
      const cargo = rows.find(x => /^Cargo/.test(x[0]));
      ok(cargo && cargo[1].includes('Governador de ' + v.name), 'a ficha não tem o cargo de governador: ' + JSON.stringify(rows.map(x => x[0])));
      ok(!rows.some(x => x[0] === 'Ofício' && /Camponês/.test(x[1])), 'a ficha ainda diz que o ofício é camponês');
      // o círculo do rei e o título: os dois cargos aparecem, o mais alto vira o título
      Politics.circle(v.civ).general = mu.id; mu.nt = 2; mu.ntCiv = v.civ;
      ok(/^General/.test(People.title(mu)), 'o cargo mais alto não é o do círculo do rei: ' + People.title(mu));
      const ps = People.posts(mu).map(x => x[2]).join(' | ');
      ok(/General do Rei de/.test(ps) && /Governador de/.test(ps) && /Conde de/.test(ps), 'faltam cargos na lista: ' + ps);
      UI.showTalk(mu.id); await wait(); const tab2 = [...document.querySelectorAll('#panel button')].find(b => /Ficha de/.test(b.textContent)); tab2 && tab2.click(); await wait();
      const c2 = [...document.querySelectorAll('#panel .pf-r')].find(x => x.querySelector('span').textContent === 'Cargos');
      ok(c2 && /General/.test(c2.textContent) && /Governador/.test(c2.textContent) && /Conde/.test(c2.textContent), 'a ficha não lista os três cargos');
      // a escolha do herdeiro: sem "Camponês"
      const life = Heranca.life(mu).map(x => x[1]).join(' · ');
      ok(!/Camponês/.test(life) && /Governador de/.test(life), 'a escolha do herdeiro ainda mostra camponês: ' + life);
      // um ferreiro que governa: o ofício continua na ficha
      const sm = G.people.find(p => p.alive && p.rank === 'smith' && !World.villages.some(w => w && w.chief === p.id));
      if (sm) { const vj = World.villages.findIndex((w, i) => w && !w.free && !w.ruin && i !== vi); World.villages[vj].chief = sm.id;
        ok(People.posts(sm).length && !People.plain(sm), 'o ferreiro governador perdeu o ofício'); }
      // preso: o título é o de preso
      mu.jail = G.day + 3; ok(/Preso/.test(People.title(mu)), 'o governador preso não aparece como preso'); mu.jail = 0;
      // a lista de cargos não pesa: 500 títulos em pouco tempo
      const t0 = performance.now(); for (const p of G.people.slice(0, 500)) People.title(p); const ms = performance.now() - t0;
      ok(ms < 60, '500 títulos levaram ' + ms.toFixed(1) + ' ms');
      return bad; } catch (e) { return [String(e.stack).slice(0, 600)]; }
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
