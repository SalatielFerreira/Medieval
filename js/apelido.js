'use strict';
// O apelido do herói: quando a fama chega a 30, o povo passa a chamar você por um apelido, como os heróis dos reinos
// ("Salatiel o Construtor", "Helena a Sanguinária"). O apelido vem do que você mais fez: guerras, inimigos derrubados,
// feras, construções, ofícios, riqueza, mar, campo, caridade, filhos, amantes... Cada vez que a fama dobra, o povo
// pode trocar o apelido (se outra façanha passou na frente). Aparece no ranking dos heróis, no Portfólio e nas
// saudações do povo. Cada herói da dinastia ganha o seu.
// Estado: G.urban.nick = { k, name (o herói), fame (a fama quando o apelido veio), day }.
const NICK_MIN = 30;
// [chave, apelido m, apelido f, valor, quanto vale 1 ponto] — vence a maior razão valor/limite (≥ 1)
const NICKS = () => {
  const s = Progress.S(), n = k => s[k] || 0, kills = Court.kills(s), realms = G.civs.filter(c => c && c.ruler === 'player' && !c.dead).length;
  const kids = G.people.filter(q => q.alive && (q.parents || []).includes('player')).length;
  const lovers = typeof Lovers !== 'undefined' ? Lovers.list().length + (typeof Bastards !== 'undefined' ? Bastards.list().length : 0) : 0;
  return [
    ['conq', 'o Conquistador', 'a Conquistadora', n('villagesTaken') + realms * 2, 3],
    ['rei', 'o Grande', 'a Grande', realms, 1],
    ['guerra', 'o Invicto', 'a Invicta', n('battlesWon') + n('wars_won'), 4],
    ['sangue', 'o Sanguinário', 'a Sanguinária', kills, 120],
    ['ferro', 'Mão de Ferro', 'Mão de Ferro', kills < 120 ? kills : 0, 40], // de 120 em diante, Sanguinário
    ['feras', 'Matador de Feras', 'Matadora de Feras', n('bosses') * 3 + n('kill_bear') + n('kill_wolf') / 2, 12],
    ['campeao', 'o Campeão', 'a Campeã', n('joustsWon') + n('tourneys') + n('raceWins'), 3],
    ['piratas', 'Terror dos Piratas', 'Terror dos Piratas', n('pirateWins') * 3 + n('kill_pirate'), 10],
    ['salteador', 'o Salteador', 'a Salteadora', n('caravansRobbed') + n('sacks'), 3],
    ['construtor', 'o Construtor', 'a Construtora', n('built') + n('roads') / 10, 30],
    ['artesao', 'Mãos de Ouro', 'Mãos de Ouro', n('crafted'), 120],
    ['rico', 'o Rico', 'a Rica', P.gold + n('caravanProfit'), 15000],
    ['mar', 'o Navegador', 'a Navegadora', n('voyages') + n('seaTrade') + n('ships') * 3 + n('islands') * 2, 10],
    ['campo', 'o Lavrador', 'a Lavradora', n('harvested') + n('planted'), 400],
    ['pesca', 'o Pescador', 'a Pescadora', n('fish'), 150],
    ['bondoso', 'o Bondoso', 'a Bondosa', n('soc_charity') + n('pilgrimages') * 2, 6],
    ['familia', 'o Pai de Muitos', 'a Mãe de Muitos', kids, 6],
    ['amante', 'o Galanteador', 'a Sedutora', lovers, 3],
    ['tesouro', 'Caçador de Tesouros', 'Caçadora de Tesouros', n('treasures') + n('gems') / 5, 5],
  ];
};
const Nick = {
  S() { const u = G.urban || (G.urban = {}); return u.nick && u.nick.name === G.name ? u.nick : null; },
  // o apelido de agora ('' quando o povo ainda não deu um)
  get() { const s = this.S(); if (!s) return ''; const d = NICKS().find(x => x[0] === s.k); return d ? (P.sex === 'f' ? d[2] : d[1]) : (P.sex === 'f' ? 'a Viajante' : 'o Viajante'); },
  full() { const n = this.get(); return n ? `${G.name} ${n}` : G.name; },
  best() {
    const L = NICKS().map(x => [x[0], x[3] / x[4]]).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]);
    return L.length ? L[0][0] : 'viajante';
  },
  check() {
    const fame = G.fame || 0; if (fame < NICK_MIN) return;
    const s = this.S();
    if (s && fame < s.fame * 2) return;
    const k = this.best();
    if (s && s.k === k) { s.fame = fame; return; }
    const old = s ? this.get() : '';
    G.urban.nick = { k, name: G.name, fame, day: G.day };
    const nk = this.get();
    Progress.diary(`🗣️ O povo passou a chamar você de ${G.name} ${nk}.`);
    UI.banner(`🗣️ ${G.name} ${nk}`);
    UI.msg(old ? `🗣️ Novas histórias correm as vilas: o povo não te chama mais de "${old}", agora você é ${G.name} ${nk}.` : `🗣️ A sua fama correu as vilas: o povo agora te chama de ${G.name} ${nk}.`, 'gold', true);
  },
};

{
  // todo mês (e logo que a fama sobe muito numa batalha) o povo pensa no apelido
  const mt0 = Lifesim.monthTick.bind(Lifesim);
  Lifesim.monthTick = function () { mt0(); try { Nick.check(); } catch (e) { console.error(e); } };
  // ao carregar o jogo (quem já é famoso não espera o mês virar)
  const ld0 = Game.load.bind(Game);
  Game.load = function (...a) { const r = ld0(...a); setTimeout(() => { try { if (G.state === 'play') Nick.check(); } catch (e) { console.error(e); } }, 1500); return r; };
  // o povo cumprimenta pelo apelido
  const say0 = People.say.bind(People);
  People.say = function (p, ...a) {
    const nk = Nick.get();
    if (nk && p && p.alive && !p.kin && p.spouse !== 'player' && Math.random() < 0.18) return U.pick([`Salve, ${G.name} ${nk}!`, `Olha só quem chegou: ${G.name} ${nk}!`, `Então é você, ${nk}? Já ouvi muitas histórias.`, `Dizem por aí que você é ${G.name} ${nk}. É verdade?`]);
    return say0(p, ...a);
  };
}
