// A arena e as Olimpíadas: prêmios fixos por adversário (10, 25, 50), as três apostas (10, 25, 50), os lugares do Grande
// Torneio (3º 100, 2º 250, 1º 500) e a janela da arena que volta sozinha depois da luta. Nas Olimpíadas: dezesseis
// provas (as seis novas jogadas até o fim), o pódio de cada prova (1.000, 750, 500), a página "Olimpíadas" na arena e
// a volta para ela depois de cada prova (também depois dos duelos), e o Espaço nas provas de mira.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(async () => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, wait = ms => new Promise(res => setTimeout(res, ms));
      UI.msg = () => {}; UI.banner = () => {}; P.god = true; P.level = 20;
      // ---------------------------------------------------------------- arena
      ok(ARENA_TIERS.map(t => t.prize).join() === '10,25,50', 'os prêmios da arena não são 10, 25 e 50');
      Places.enterRoom(Arena.arenaOf(0));
      UI.sel.atab = 'lutar'; UI.showArena(0);
      const lt = UI.panel.textContent;
      ok(!document.querySelector('#betAmt') && !document.querySelector('.ar-chip'), 'a barra de aposta antiga continua em Lutar');
      ok(/vitória: 10/.test(lt) && /vitória: 25/.test(lt) && /vitória: 50/.test(lt), 'Lutar não mostra os prêmios 10, 25 e 50');
      // vencer um Veterano paga 25, e a janela da arena volta sozinha
      P.gold = 1000; Arena.startDuel(0, 1); ok(G.duel && !G.duel.tourney, 'o duelo avulso não começou (ou virou torneio)');
      G.duel.ent.dead = true; Arena.update(); ok(P.gold === 1025, `vencer o Veterano pagou ${P.gold - 1000} (era 25)`);
      await wait(1700); ok(UI.cur && UI.cur.fn === 'showArena', 'depois da luta, a janela da arena não voltou');
      // apostar: só 10, 25 ou 50
      UI.sel.atab = 'apostar'; UI.showArena(0);
      const bets = [...document.querySelectorAll('[data-act="betfight"]')].map(b => +b.dataset.n);
      ok(bets.length === 6 && bets.join() === '10,25,50,10,25,50', `as apostas não são 10, 25 e 50 em cada lutador (${bets.join()})`);
      const card = Arena.fightCard(0); card.done = false; P.gold = 1000;
      Arena.bet(0, 'a', 30); ok(P.gold === 1000 && !card.done, 'aceitou uma aposta de 30');
      UI.act('betfight', { c: 0, s: 'a', n: '25' }); ok(P.gold === 975 && card.done, 'a aposta de 25 não saiu da carteira');
      if (Arena.show) { for (const e of [Arena.show.a, Arena.show.b]) e.dead = true; Arena.show = null; }
      // Grande Torneio: cair na semifinal = 3º (100), cair na final = 2º (250), vencer a final = 1º (500), cair na 1ª = nada
      const tour = (round, win) => {
        G.tourney = { ci: 0, until: G.day + 5, round: 0, out: false, won: false, entered: true }; G.duel = null;
        const g0 = P.gold; Arena.startDuel(0, round, round);
        if (win) { G.duel.ent.dead = true; Arena.update(); } else Arena.lose();
        return { d: P.gold - g0, t: G.tourney };
      };
      let x = tour(1, false); ok(x.d === 100 && x.t.place === 3 && x.t.out, `cair na semifinal pagou ${x.d} (era 100, 3º lugar)`);
      x = tour(2, false); ok(x.d === 250 && x.t.place === 2, `cair na final pagou ${x.d} (era 250, 2º lugar)`);
      x = tour(2, true); ok(x.d === 500 && x.t.place === 1 && x.t.won, `vencer a final pagou ${x.d} (era 500, 1º lugar)`);
      x = tour(0, false); ok(x.d === 0 && x.t.out && !x.t.place, `cair na 1ª luta pagou ${x.d}`);
      G.tourney = { ci: 0, until: G.day + 5, round: 0, out: false, won: false };
      G.duel = null; Arena.startDuel(0, 0, 0); G.duel.ent.dead = true; Arena.update();
      ok(!G.duel && !G.tourney.out, 'vencer a 1ª luta do torneio eliminou você');
      await wait(2000); ok(G.duel && G.duel.tourney && G.duel.round === 1, 'a semifinal do torneio não começou depois da 1ª luta');
      if (G.duel) G.duel.ent.dead = true; G.duel = null; G.tourney = null;
      UI.sel.atab = 'torneio'; UI.showArena(0); ok(document.querySelectorAll('.ar-tpod > div').length === 3, 'o Torneio não mostra os três prêmios');
      await wait(1700);
      // ---------------------------------------------------------------- Olimpíadas
      ok(GAMES_ORDER.length === 16 && GAMES_ORDER[GAMES_ORDER.length - 1] === 'masters', `as Olimpíadas têm ${GAMES_ORDER.length} provas (eram 16, com o Duelo dos Campeões no fim)`);
      for (const ev of PROVAS) ok(GAMES_ORDER.includes(ev), `a prova nova ${ev} não entrou nas Olimpíadas`);
      ok(GAMES_PRIZE.join() === '1000,750,500', `os prêmios do pódio são ${GAMES_PRIZE.join()} (eram 1000, 750 e 500)`);
      const S = Games.S(); S.year = 0; Games.start(); Places.enterRoom(Arena.arenaOf(S.host));
      UI.sel.atab = 'jogos'; UI.showArena(S.host);
      ok([...document.querySelectorAll('[data-act="anav"]')].some(b => b.textContent.includes('Olimpíadas')), 'a aba da arena não se chama Olimpíadas');
      ok(document.querySelectorAll('.og-tk').length === 16, 'a trilha das Olimpíadas não mostra as 16 provas');
      // o Espaço atira no arco e flecha
      Games.play('archery'); Game.onKey('Space'); ok(G.arch && G.arch.shots.length === 1, 'o Espaço não atirou no arco e flecha');
      Game.onKey('Space'); Game.onKey('Space'); Game.onKey('Space');
      ok(S.me.archery !== undefined && UI.cur.fn === 'showArena' && UI.sel.atab === 'jogos', 'terminar o arco e flecha não voltou para a página das Olimpíadas');
      const prep = ev => { for (const k of GAMES_ORDER) { if (k === ev) break; if (S.me[k] === undefined) S.me[k] = 70; } UI.close(); Games.play(ev); return G.mg; };
      const back = ev => ok(S.me[ev] !== undefined && UI.cur && UI.cur.fn === 'showArena' && UI.sel.atab === 'jogos', `depois de ${ev}, a nota não entrou ou não voltou para as Olimpíadas`);
      // 🔔 reflexo do sino: três rodadas de 300 ms; sacar antes do sino perde a rodada
      let M = prep('bell'); ok(M && UI.cur.fn === 'showMini', 'o reflexo do sino não abriu');
      Provas.act({ k: 'go' }); Provas.act({ k: 'hit' }); ok(M.r[0] === -1, 'sacar antes do sino não perdeu a rodada');
      for (let i = 0; i < 2; i++) { Provas.act({ k: 'go' }); M.st = 'ring'; M.tRing = performance.now() - 300; Provas.act({ k: 'hit' }); }
      ok(M.r.length === 3 && M.r[1] >= 300 && M.r[1] < 400, `o tempo do saque não foi medido (${M.r.join()})`);
      Provas.act({ k: 'end' }); back('bell'); ok(S.me.bell > 30 && S.me.bell < 70, `a nota do sino ficou ${S.me.bell}`);
      // 🏃 maratona: seis trechos trotando = a nota de quem só trota (35)
      M = prep('marathon'); for (let i = 0; i < 6; i++) Game.onKey('Digit2');
      ok(M.at === 6 && M.time === M.safe, 'a maratona não andou os seis trechos com as teclas');
      Provas.act({ k: 'end' }); back('marathon'); ok(S.me.marathon === 35, `trotar a maratona toda deu ${S.me.marathon} (era 35)`);
      // 🪵 tronco: sem corrigir, o vento derruba; a nota conta o tempo em pé
      M = prep('balance'); Provas.act({ k: 'go' }); M.w = 1.2;
      for (let i = 0; i < 400 && M.st === 'run'; i++) Provas.tick.balance.call(Provas, M, 0.05);
      ok(M.st === 'fell' || M.st === 'over', 'a travessia do tronco não terminou');
      Provas.act({ k: 'end' }); back('balance');
      // 🚩 memória: repetir a ordem certa passa de rodada; errar termina
      M = prep('memory'); Provas.act({ k: 'go' }); ok(M.seq.length === 3 && M.st === 'show', 'os arautos não mostraram três estandartes');
      await wait(500 + 3 * 700 + 150); ok(M.st === 'input', 'a vez do jogador não chegou depois dos estandartes');
      for (const b of M.seq) Game.onKey('Digit' + (b + 1));
      ok(M.done === 1, 'repetir a ordem certa com as teclas não passou de rodada');
      await wait(700 + 500 + 4 * 655 + 150); ok(M.st === 'input' && M.seq.length === 4, 'a 2ª rodada não teve quatro estandartes');
      Provas.act({ k: 'ban', n: (M.seq[0] + 1) % 4 }); ok(M.st === 'over', 'errar a ordem não terminou a prova');
      Provas.act({ k: 'end' }); back('memory'); ok(S.me.memory === 15, `uma rodada certa deu ${S.me.memory} pontos (eram 15)`);
      // 🍷 taças: parar na linha vale 34 por taça
      M = prep('cups');
      for (let c = 0; c < 3; c++) { Provas.act({ k: 'go' }); for (let i = 0; i < 3000 && M.lvl < M.target; i++) Provas.tick.cups.call(Provas, M, 0.005); Provas.act({ k: 'stop' }); }
      ok(M.res.length === 3 && M.res.every(r => r.pts >= 32), `as taças paradas na linha não valeram (${M.res.map(r => r.pts).join()})`);
      Provas.act({ k: 'end' }); back('cups'); ok(S.me.cups >= 96, `as três taças na linha deram ${S.me.cups}`);
      // 🐖 leitão: agarrar o leitão conta; o fardo vazio é escorregão
      M = prep('pig'); Provas.act({ k: 'go' }); M.at = 4; Game.onKey('Digit5'); Provas.act({ k: 'grab', n: 0 });
      ok(M.hits === 1 && M.miss === 1, `pegou ${M.hits} e escorregou ${M.miss} (era 1 e 1)`);
      M.el = M.dur; Provas.tick.pig.call(Provas, M, 0.02); ok(M.st === 'over', 'o tempo do leitão não acabou');
      Provas.act({ k: 'end' }); back('pig'); ok(S.me.pig === 5, `a nota do leitão foi ${S.me.pig} (era 8 − 3 = 5)`);
      // um duelo das Olimpíadas: não paga o prêmio da arena e volta para a página das Olimpíadas
      for (const k of GAMES_ORDER) { if (k === 'duel') break; if (S.me[k] === undefined) S.me[k] = 70; }
      UI.close(); P.gold = 500; Games.play('duel'); ok(G.duel && G.duel.games === 'duel', 'o duelo de espadas não começou');
      G.duel.ent.dead = true; Arena.update(); ok(P.gold === 500, `o duelo das Olimpíadas pagou ${P.gold - 500} da arena`);
      await wait(1700); back('duel');
      // a janela das Olimpíadas (Registros e medalhas): as 16 provas inteiras na tela, fora e dentro da época
      const fits = tag => { const box = UI.panel.querySelector('.sv-pg'), bb = box.getBoundingClientRect(), pb = UI.panel.querySelector('.pb').getBoundingClientRect(), evs = [...box.querySelectorAll('.og-ev')];
        ok(bb.bottom <= pb.bottom + 1 && evs.length === 16 && evs.every(e => e.offsetParent && e.getBoundingClientRect().bottom <= bb.bottom + 1), `${tag}: as 16 provas não cabem inteiras na janela das Olimpíadas (caixa ${Math.round(bb.bottom)}/${Math.round(pb.bottom)}, ${evs.length} provas, ${evs.filter(e => !e.offsetParent).length} escondidas, última em ${evs.length && Math.round(evs[evs.length - 1].getBoundingClientRect().bottom)}, ${UI.cur && UI.cur.fn})`); };
      (UI.sel.svSub || (UI.sel.svSub = {})).og = 'provas'; UI.showGames(); fits('na época');
      for (const ev of GAMES_ORDER) if (S.me[ev] === undefined) S.me[ev] = 90;
      G.day++; const rec = Games.resolve(); UI.showGames(); fits('fora da época');
      // os pódios das 16 provas: nenhum cartão cortado
      UI.showPodium(rec); UI.act('svsub', { g: 'ogp', t: 'provas' }); await wait(900);
      const pc = [...UI.panel.querySelectorAll('.pod-card')], pb2 = UI.panel.querySelector('.pb').getBoundingClientRect();
      ok(pc.length === 16 && pc.every(c => c.scrollHeight <= c.clientHeight + 1 && c.getBoundingClientRect().bottom <= pb2.bottom + 1), `os pódios das 16 provas não cabem inteiros na janela (${pc.length} cartões, sobras ${pc.map(c => c.scrollHeight - c.clientHeight).join(',')}, janela ${Math.round(pb2.bottom)}, último ${pc.length && Math.round(pc[pc.length - 1].getBoundingClientRect().bottom)})`);
      return bad;
    });
    fails.push(...r);
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
