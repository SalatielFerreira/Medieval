// 🧒 O herdeiro criança: você assume o filho com a idade que ele tiver (sem pular o tempo), com a fama, a casa e os
// amigos dele. Até os 16: figura pequena e passo lento, não luta (nem é atacado), não namora, não assume cargo nem
// trono (há regente) e um tutor cuida dos negócios. Aos 16, acabou.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open({ width: 1366, height: 720 }), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.banner = () => {}; Dialog.autoYes = true;
      Families.ensurePlayer();
      // 1) o filho adulto: a fama, a casa que construiu e os amigos dele
      Game.birth('Davi', 'm'); Game.birth('Lia', 'f');
      const kids = G.people.filter(p => p.kin === 'child'), davi = kids.find(p => p.name === 'Davi'), lia = kids.find(p => p.name === 'Lia');
      davi.age = 30; davi.rank = 'peasant'; davi.grown = true; davi.fame = 7; lia.age = 1;
      const vi = World.villages.findIndex(v => v && !v.ruin && !v.free);
      davi.home = { type: 'village', idx: vi };
      const hs = Homes.startBuild(vi, davi.fam); Homes.finish(Homes.B().find(e => e.id === hs.hid), hs);
      Homes.H()[Homes.household(davi)] = Homes.key(hs);
      ok(Homes.houseOf(davi) === hs, 'preparo: a casa do Davi não ficou dele');
      const friend = People.create({ name: 'Amigo', sex: 'm', age: 30, rank: 'peasant', civ: World.villages[vi].civ, home: { type: 'village', idx: vi } });
      davi.ties = { v: 1, friends: [friend.id], foes: [], best: friend.id, conf: null };
      const stranger = People.create({ name: 'Velho', sex: 'm', age: 50, rank: 'peasant', civ: -1, home: { type: 'wild' } }); stranger.aff = 80; stranger.met = true;
      G.fame = 300;
      const hx = hs.x, hy = hs.y;
      Game.continueAs(davi.id);
      ok(G.name === 'Davi' && P.age === 30, 'não assumiu o Davi com a idade dele: ' + P.age);
      ok(G.fame === 7, 'a fama não é a do Davi: ' + G.fame);
      ok(hs.removed && World.structs.some(s => s.type === 'house' && s.owner === 'player' && s.built && !s.removed && s.x === hx && s.y === hy), 'a casa do Davi não virou sua');
      ok(friend.aff >= 65 && friend.met, 'o amigo do Davi não é seu amigo: ' + friend.aff);
      ok(stranger.aff < 80 * 0.5, 'quem só conhecia o herói que morreu ainda gosta igual: ' + stranger.aff);
      ok(!Menor.on() && !('tutor' in (G.urban || {})), 'adulto ficou com tutor');

      // 2) a filha bebê: assume com 1 ano, sem pular o tempo
      G.family.spouse = null;
      const mom = People.create({ name: 'Mãe', sex: 'f', age: 40, rank: 'peasant', civ: -1, home: { type: 'player' } });
      const baby = People.create({ name: 'Bebê', sex: 'f', age: 1, rank: 'child', civ: -1, home: { type: 'player' }, surname: G.surname, parents: ['player', mom.id], kin: 'child' }); baby.kin = 'child';
      const day0 = G.day;
      Game.continueAs(baby.id);
      ok(P.age === 1 && G.day === day0, `o tempo pulou: idade ${P.age}, dias +${G.day - day0}`);
      ok(Menor.on(), 'a criança não está com os limites');
      ok(Menor.tutor() === mom, 'a mãe não é a tutora');
      ok(playerLook().scale < 0.7, 'a figura não é de criança: ' + playerLook().scale);
      ok(Ride.speed() < 0.75, 'o passo não é de criança: ' + Ride.speed());
      // não luta
      const wolf = Game.spawn('wolf', P.x + 30, P.y);
      ok(!canHit(wolf), 'a criança pode bater');
      ok(!hostile(wolf, P), 'o lobo é hostil à criança');
      const hp = P.hp; Game.damage(P, 20, wolf); ok(P.hp === hp, 'a criança levou dano');
      wolf.dead = true;
      // não namora, não assume cargo
      const crush = People.create({ name: 'Paixão', sex: 'm', age: 20, rank: 'peasant', civ: -1, home: { type: 'wild' } }); crush.aff = 90; crush.rom = 90;
      People.date(crush); ok(!crush.dating, 'a criança começou a namorar');
      const v2 = World.villages.findIndex(v => v && !v.ruin && v.free && v.lord !== 'player');
      if (v2 >= 0) { Chiefdom.grant(v2, 'teste'); ok(World.villages[v2].lord !== 'player', 'a criança virou governadora'); }
      // o tutor cuida dos negócios: recolhe o caixa todo mês
      const sb = World.addStruct('biz_bakery', 5, 5, 2, 2, 'player', { built: true }); sb.till = 120;
      const g0 = P.gold; Menor.monthTick();
      ok(P.gold === g0 + 120 && sb.till === 0, 'o tutor não recolheu o caixa');
      World.removeStruct(sb);
      // aos 16, acabou
      P.age = 16; Menor.monthTick();
      ok(!Menor.on() && !('tutor' in G.urban), 'aos 16 os limites não acabaram');
      ok(playerLook().scale === undefined || playerLook().scale === 1, 'aos 16 a figura ainda é pequena');

      // 3) o rei morre e a herdeira tem 3 anos, sem pai nem mãe: o irmão adulto é o regente
      const A = G.civs.findIndex(c => c && !c.dead && c.ruler !== 'player'); Game.becomeRuler(A, 'teste.');
      for (const p of G.people) if (p.kin === 'child') p.kin = null;
      G.family.spouse = null;
      const mk = (age, name) => { const p = People.create({ name, age, rank: age < 14 ? 'child' : 'peasant', civ: -1, home: { type: 'player' }, surname: G.surname, parents: ['player', null] }); p.kin = 'child'; return p; };
      const big = mk(25, 'Irmão'), tiny = mk(3, 'Pequena');
      Reign.R().heir = tiny.id;
      Game.continueAs(tiny.id);
      ok(G.civs[A].ruler !== 'player' && G.civs[A].rulerId === big.id, 'a criança sentou no trono sem regente');
      ok((G.regency || []).some(x => x.ci === A && x.heir === 'player'), 'a regência não espera a criança fazer 16');
      return bad;
    });
    fails.push(...r);
  } catch (e) { fails.push('erro: ' + e.message); }
  finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
