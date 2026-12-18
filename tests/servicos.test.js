// Serviços (Portfólio) em três abas: Mercenários (contratar e dar a missão: defender um lugar, andar comigo ou guerra),
// Fora da lei (contratar um bandido para roubar ou assassinar alguém que você conhece, com busca pelo nome) e Procurados
// (o mural e o perdão da sua cabeça). Jogo salvo antigo: as ordens de antes viram as missões novas.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, r0 = Math.random;
      const seq = a => { let i = 0; Math.random = () => (i < a.length ? a[i++] : 0.5); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true; P.gold = 50000;
      try {
        // o menu e as três abas
        UI.sel.knav = 'x:outlaw'; UI.sel.olTab = 'merc'; UI.showKingdom();
        const nav = UI.panel.querySelector('[data-k="x:outlaw"]');
        ok(nav && /Serviços/.test(nav.textContent), 'o menu do Portfólio não tem Serviços');
        ok([...UI.panel.querySelectorAll('.svc-tabs .tab')].map(b => b.textContent.trim()).join('|').replace(/[^\wÀ-ú|]/g, '') === 'Mercenários|Foradalei|Procurados', 'as abas de Serviços não são Mercenários, Fora da lei e Procurados');
        ok(UI.panel.querySelectorAll('.svc-co').length === MERC_CO.length, 'os cartões das companhias');
        // contratar: a missão começa na guerra (soma ao exército)
        UI.act('mercHire', { k: 'lobo' }); ok(Mercs.co('lobo').emp === 'player' && Mercs.mission('lobo') === 'guerra', 'a companhia contratada não começou na guerra');
        ok(Mercs.soldiersOf('player') > 0 && UI.panel.querySelectorAll('[data-act="mercJob"][data-k="lobo"]').length === 3, 'a guerra não conta os homens ou o cartão não tem as três missões');
        // andar comigo: o capitão e dois homens seguem você, sem ocupar as vagas dos capangas
        const cap0 = Game.followerCap(), al0 = Game.allies().length;
        UI.act('mercJob', { k: 'lobo', o: 'escolta' });
        ok(Mercs.mission('lobo') === 'escolta' && MercJobs.escort('lobo').length === 3 && Game.allies().length === al0 + 3 && Game.followerCap() === cap0 + 3, 'andar comigo não pôs o capitão e dois homens seguindo você (fora das vagas)');
        ok(Mercs.soldiersOf('player') === 0, 'quem anda com você ainda conta na guerra');
        ok(!Contracts.agents().some(p => p.mercCo), 'os mercenários aparecem como matadores de aluguel');
        // defender um lugar: o seu castelo (a janela pequena escolhe o lugar)
        const ci = G.civs.find(c => c && !c.dead && c.ruler !== 'player').id; Game.becomeRuler(ci, 'teste'); UI.close();
        UI.act('mercJob', { k: 'lobo', o: 'defesa' }); ok(UI.cur && UI.cur.fn === 'showMercPost' && UI.panel.querySelectorAll('[data-act="mercPost"]').length >= 2, 'a janela de escolher o lugar não abriu');
        const castle = { kind: 'castle', civ: ci }, gp0 = Guards.power({ kind: 'gate', civ: ci });
        UI.act('mercPost', { k: 'lobo', p: Guards.key(castle) });
        ok(Mercs.mission('lobo') === 'defesa' && MercJobs.post('lobo') && Guards.same(MercJobs.post('lobo'), castle) && !MercJobs.escort('lobo').length && Game.allies().length === al0, 'defender o castelo não trocou a missão (ou a escolta continuou)');
        ok(UI.sel.knav === 'x:outlaw' && UI.panel.querySelector('.svc-co.mine .svc-job') && /Castelo de/.test(UI.panel.querySelector('.svc-co.mine .svc-job').textContent), 'depois de escolher, os Serviços não mostram o lugar defendido');
        ok(Guards.power({ kind: 'gate', civ: ci }) > gp0, 'os mercenários não entram na defesa do castelo');
        // os homens aparecem de guarda quando você passa por perto
        const s = Guards.spot(castle); P.x = (s.x + 3) * TILE; P.y = (s.y + 3) * TILE; UI.close(); Guards.ambient();
        const men = G.ents.filter(e => !e.dead && e.mercCo === 'lobo');
        ok(men.length === MercJobs.count('lobo') && men.every(e => e.kind === 'sentry' && U.dist(e.x / TILE, e.y / TILE, s.x, s.y) < 8), `os homens não apareceram de guarda (${men.length})`);
        Guards.ambient(); ok(G.ents.filter(e => !e.dead && e.mercCo === 'lobo').length === men.length, 'os homens de guarda foram criados de novo');
        // um homem de guarda morto é um a menos na companhia
        const sz = Mercs.co('lobo').size, anon = men.find(e => !e.npc); Game.kill(anon, P); ok(Mercs.co('lobo').size === sz - 1, 'o homem morto não saiu da companhia');
        // guerra de novo: os de guarda vão embora
        UI.act('mercJob', { k: 'lobo', o: 'guerra' }); ok(!G.ents.some(e => !e.dead && e.mercCo === 'lobo') && Mercs.soldiersOf('player') > 0, 'voltar para a guerra não tirou os homens de guarda');
        // dispensar desfaz a escolta
        UI.act('mercJob', { k: 'lobo', o: 'escolta' }); Mercs.dismiss('lobo');
        ok(Mercs.co('lobo').emp === null && !MercJobs.escort('lobo').length && Game.allies().length === al0, 'dispensar não desfez a escolta');

        // Fora da lei: roubar e assassinar quem você conhece
        G.people.filter(p => p.alive && p.age > 18 && !p.kin && Contracts.importance(p) === 1).slice(0, 60).forEach(p => { p.met = true; });
        G.people.filter(p => p.alive && p.age > 18).slice(0, 20).forEach(p => { p.met = true; });
        UI.act('oltab', { t: 'bando' });
        ok(UI.panel.querySelector('.svc-crime') && UI.panel.querySelectorAll('.svc-kind button').length === 2, 'a aba Fora da lei não tem Roubar e Assassinar');
        // a busca pelo nome filtra na hora
        const q = UI.panel.querySelector('.svc-q'), rows = [...UI.panel.querySelectorAll('.svc-row[data-n]')], nm = rows[2] && rows[2].querySelector('b').textContent;
        q.value = nm; q.dispatchEvent(new Event('input', { bubbles: true }));
        const vis = rows.filter(x => !x.hidden); ok(rows.length > 5 && vis.length >= 1 && vis.length < rows.length && vis.every(x => x.querySelector('b').textContent === nm || x.dataset.n.includes(Services.plain(nm))), 'a busca pelo nome não filtrou');
        q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); UI.sel.ctQ = '';
        // roubo: leva de quem tem (a família rica) e metade é sua
        const A = Contracts.agents(); ok(A.length >= 3, `faltam bandidos para contratar (${A.length})`);
        const rv = Contracts.targets('rob')[0], rf = Contracts.rich(rv), w0 = rf ? rf.wealth : People.purse(rv);
        UI.act('ct', { op: 'k', k: 'rob' }); UI.act('ct', { op: 't', i: rv.id }); UI.act('ct', { op: 'a', i: A[0].id });
        ok(UI.panel.querySelector('.svc-sum [data-op="go"]'), 'o resumo do serviço não apareceu');
        const g0 = P.gold; UI.act('ct', { op: 'go' }); ok(Contracts.S().list.length === 1 && P.gold < g0, 'não deu para contratar o roubo');
        const g1 = P.gold; G.day++; seq([0, 0.9]); Contracts.monthTick(); Math.random = r0;
        ok((rf ? rf.wealth : People.purse(rv)) < w0 && P.gold > g1 && !Contracts.S().list.length, 'o roubo não levou nada ou não trouxe a sua parte');
        // assassinato que dá certo
        const vic = Contracts.targets('kill').find(p => Contracts.importance(p) === 1);
        Contracts.order('kill', vic.id, A[1].id); G.day++; seq([0, 0.9]); Contracts.monthTick(); Math.random = r0;
        ok(!vic.alive, 'o assassinato não aconteceu');
        // deu errado: o contratado é preso e conta quem pagou
        const vic2 = Contracts.targets('kill').find(p => Contracts.importance(p) === 1 && Families.of(p) && !Families.of(p).player), f2 = Families.of(vic2);
        const ag = Contracts.agents().find(p => p !== A[0] && p !== A[1]);
        Contracts.order('kill', vic2.id, ag.id); G.day++; seq([0.99, 0.9, 0]); Contracts.monthTick(); Math.random = r0;
        ok(vic2.alive && (ag.jail > G.day || !ag.alive), 'o contratado que falhou não foi preso');
        ok(Families.members(f2).every(p => (p.aff || 0) <= -40) && Contracts.S().log.some(l => /descobriu/.test(l.t)), 'a família da vítima não descobriu quem pagou');
        // jogo salvo antigo: o roubo de uma família inteira ainda se resolve
        // (um bandido livre: o do passo anterior pode estar preso, e aí o dinheiro volta sem roubo)
        const fam = Object.values(G.fams).find(f => f && !f.player && (f.wealth || 0) > 200), fw = fam.wealth, a3 = Contracts.agents()[0];
        Contracts.S().list.push({ id: 99, kind: 'rob', tid: fam.id, aid: a3.id, day: G.day, cost: 100, ch: 0.9 });
        G.day++; seq([0, 0.9]); Contracts.monthTick(); Math.random = r0; ok(fam.wealth < fw, 'o roubo antigo (de uma família) não se resolveu');

        // Procurados: a sua cabeça a prêmio e o perdão
        Crime.commit(ci === 0 ? 1 : 0, 'teste', 200, null, null, true); const wci = Wanted.list()[0] && Wanted.list()[0].ci;
        UI.act('oltab', { t: 'procurados' });
        ok(wci !== undefined && UI.panel.querySelector('.bty-wrap') && UI.panel.querySelector(`[data-act="pardon"][data-c="${wci}"]`) && UI.panel.querySelector('.svc-tabs .svc-dot'), 'a aba Procurados não mostra o seu cartaz com o perdão');
        UI.act('pardon', { c: wci }); ok(!Crime.wanted(wci), 'o perdão não limpou o reino');
        // cada aba cabe na janela
        for (const t of ['merc', 'bando', 'procurados']) { UI.act('oltab', { t }); const b = UI.panel.querySelector('.snav-body'); ok(b.scrollHeight <= b.clientHeight + 1, `Serviços → ${t} não cabe na janela`); }
        // ordens de um jogo salvo antigo
        Mercs.hire('corvos'); Mercs.hire('pantano');
        const k = G.civs[ci]; k.garrison = 10; Object.assign(Mercs.co('corvos'), { order: 'guarda', gar: { ci, n: 4 } }); k.garrison += 4;
        Mercs.co('pantano').order = 'caca';
        Game.save();
      } finally { Math.random = r0; }
      return bad;
    });
    fails.push(...r);
    await page.evaluate(() => Game.load(G.slot || 1)); await page.waitForFunction(() => G.state === 'play', { timeout: 120000 });
    const m = await page.evaluate(() => { const ci = G.civs.find(c => c.ruler === 'player').id; return [Mercs.mission('corvos'), !!MercJobs.post('corvos') && MercJobs.post('corvos').kind, Mercs.co('pantano').order, G.civs[ci].garrison]; });
    if (m[0] !== 'defesa' || m[1] !== 'castle' || m[2] !== 'guerra' || m[3] !== 10) fails.push('as ordens antigas não viraram as missões novas: ' + JSON.stringify(m));
  } finally { await close(); }
  return fails.concat(errors.map(e => 'erro no jogo: ' + e));
};
