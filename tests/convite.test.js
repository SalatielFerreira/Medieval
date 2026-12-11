// Sociedade secreta na ficha e na conversa: a ficha do morador mostra a sociedade dele (ou "nenhuma"); quem é de uma
// sociedade convida conversando ("🕯️ Convidar para a ..."), e a pessoa aceita pela amizade (100 sempre, abaixo de 20
// nunca), uma vez por mês; quem já é de outra sociedade recusa. O Templo usa a mesma regra (Soc2.recruit).
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const out = await page.evaluate(() => {
      const out = [], ok = (c, t) => { if (!c) out.push(t); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; Secret.seed();
      const r0 = Math.random, roll = v => { Math.random = () => v; };
      const free = () => People.living().find(p => p.alive && p.age >= 18 && !p.capanga && !p.kin && !Secret.socOf(p) && p.home.type === 'village');
      const acts = p => { const a = []; Lifesim.acts(p, a); return a; };
      const ficha = p => Social.html(p);
      const panel = () => { const t = document.createElement('div'); t.innerHTML = Secret.page(); return [...t.querySelectorAll('.scx-c .scx-row')]; };
      const listed = p => { const L = panel(), i = L.findIndex(b => +b.querySelector('.scx-bt').dataset.id === p.id); return i < 0 ? -1 : /recrutad/.test(L[i].textContent) ? i : -2; };
      // sem sociedade: a ficha diz "nenhuma" e não há convite
      const p = free(); p.met = true;
      ok(/Sociedade/.test(ficha(p)) && /nenhuma/.test(ficha(p)), 'a ficha não mostra que a pessoa não é de sociedade');
      ok(!acts(p).some(a => a[0] === 'scinv'), 'convite oferecido por quem não é de sociedade');
      // você entra nos Templários
      const k = 'smiths'; Secret.S().invites[k] = { by: (Secret.brothers(k)[0] || {}).id || 0, until: G.day + 3 }; Secret.accept(k);
      ok(Secret.key() === k, 'não entrou na sociedade');
      // amizade baixa: recusa sempre
      p.aff = 10; let a = acts(p).find(x => x[0] === 'scinv');
      ok(a && /Convidar para a Cavaleiros Templários · chance 0%/.test(a[1]), 'o convite não aparece com a chance: ' + (a && a[1]));
      roll(0); let r = Soc2.recruit(p.id); Math.random = r0;
      ok(!Secret.socOf(p) && /Mal conheço/.test(r.text), 'aceitou com amizade 10');
      // no mesmo mês não ouve de novo
      p.aff = 100; r = Soc2.recruit(p.id);
      ok(!Secret.socOf(p) && /neste mês/.test(r.text), 'ouviu a proposta duas vezes no mesmo mês');
      ok(/já ouviu neste mês/.test((acts(p).find(x => x[0] === 'scinv') || [])[1] || ''), 'o convite não avisa que já ouviu neste mês');
      // mês seguinte, amizade 100: aceita sempre
      G.day++; roll(0.999); r = Soc2.recruit(p.id); Math.random = r0;
      ok(Secret.socOf(p) === k && Secret.isBro(p, k), 'não entrou com amizade 100');
      ok(/Cavaleiros Templários/.test(ficha(p)) && /(seu irmão|sua irmã)/.test(ficha(p)), 'a ficha não mostra a sociedade do novo irmão');
      ok(!acts(p).some(x => x[0] === 'scinv'), 'convite oferecido a quem já é seu irmão');
      ok(Lifesim.chips(p).some(c => /Cavaleiros Templários/.test(c)), 'a etiqueta da conversa não mostra a sociedade');
      ok(listed(p) === 0, 'o recrutado não aparece no topo do painel da sociedade, marcado: ' + listed(p));
      // amizade 60: a chance é (60 − 20) / 80 = 50%
      const q = free(); q.met = true; q.aff = 60;
      ok(Math.abs(Soc2.recruitChance(q) - 0.5) < 1e-9, 'chance errada com amizade 60: ' + Soc2.recruitChance(q));
      roll(0.4); Soc2.recruit(q.id); Math.random = r0; ok(Secret.socOf(q) === k, 'não aceitou dentro da chance');
      // quem já é de outra sociedade recusa (mesmo com amizade 100) e a tentativa não gasta o mês
      const o = free(); o.met = true; o.aff = 100; o.ssoc = 'merchants';
      ok(/Illuminati/.test(ficha(o)) && !/(seu irmão|sua irmã)/.test(ficha(o)), 'a ficha não mostra a sociedade de outra pessoa');
      roll(0); r = Soc2.recruit(o.id); Math.random = r0;
      ok(Secret.socOf(o) === 'merchants' && /duas sociedades/.test(r.text), 'quem é de outra sociedade aceitou');
      ok(!(Soc2.S().tried || {})[o.id], 'a recusa por já ser de outra sociedade gastou o mês');
      // o ofício também conta: um ferreiro (Templário pelo ofício) já é seu irmão; um mercador (Illuminati) recusa
      const smith = People.living().find(x => x.alive && x.age >= 18 && !Secret.ssoc(x) && Commerce.guildOf(x) === 'smiths' && !x.socOut);
      if (smith) ok(Secret.socOf(smith) === k && !acts(smith).some(x => x[0] === 'scinv'), 'o ferreiro não conta como Templário');
      // pela conversa
      const t = free(); t.met = true; t.aff = 100; UI.showTalk(t.id);
      ok(UI.panel.querySelector('[data-op="scinv"]'), 'a conversa não mostra o botão de convidar');
      UI.talkAct({ op: 'scinv', id: t.id }); ok(Secret.socOf(t) === k, 'o convite pela conversa não funcionou');
      ok(/Conte comigo/.test(UI.panel.textContent), 'a conversa não mostra a resposta');
      ok([t, q, p].every(x => listed(x) >= 0 && listed(x) < 3), 'os recrutados não aparecem no topo do painel, marcados: ' + [t, q, p].map(listed));
      ok(listed(o) === -1, 'quem é de outra sociedade aparece no painel');
      UI.close();
      // a sociedade que você fundou
      KOrders.leave('teste'); G.day++; P.gold = 50000; G.fame = 200; Game.becomeRuler(1, 'teste'); KOrders.found('Ordem do Teste', KO_COLORS[0]);
      ok(KOrders.S().key === 'own', 'não fundou a sociedade');
      ok(Secret.socOf(p) === k, 'o irmão dos Templários deixou de ser Templário quando você saiu');
      const w = free(); w.met = true; w.aff = 100; roll(0.999); r = Soc2.recruit(w.id); Math.random = r0;
      ok(Secret.socOf(w) === 'own' && /Ordem do Teste/.test(ficha(w)), 'o convite para a sua sociedade não funcionou');
      ok(listed(w) === 0 && listed(p) === -1, 'o painel da sociedade fundada não mostra os membros certos: ' + listed(w) + ' ' + listed(p));
      // contar: você e o irmão = 2 membros (no painel e no Templo); dar um cargo e graduar (você é o líder)
      ok(Secret.count() === Secret.brothers('own').length + 1 && Secret.brothers('own').includes(w), 'a contagem da sociedade fundada não inclui o irmão e você: ' + Secret.count());
      { const t2 = document.createElement('div'); t2.innerHTML = Secret.page(); const n = Secret.brothers('own').length + 1; ok(new RegExp(n + ' membros? · você e mais ' + (n - 1)).test(t2.textContent), 'o painel não conta você e os irmãos: ' + (t2.querySelector('.scx-c .sec') || {}).textContent); ok(t2.querySelector('.scx-me'), 'o painel não mostra você entre os membros'); }
      w.age = Math.max(w.age, 20); w.aff = Math.max(w.aff, 60);
      ok(Soc2.pickList().includes(w), 'o irmão da sociedade fundada não aparece para receber cargo');
      ok(Soc2.appoint('tesoureiro', w.id) && Soc2.holder('tesoureiro') === w, 'não deu o cargo ao irmão da sociedade fundada');
      ok(/Tesoureiro/.test(Social.html(w)), 'a ficha não mostra o cargo do irmão');
      ok(Soc2.canGrade() && Soc2.gradeOf(w) === 0, 'o líder não pode graduar ou o irmão não começa no 1º grau');
      ok(Soc2.grade(w.id, 1) && Soc2.gradeOf(w) === 1, 'não graduou o irmão');
      Soc2.grade(w.id, 1); ok(!Soc2.grade(w.id, 1) && Soc2.gradeOf(w) === 2, 'graduou acima do grau logo abaixo do líder: ' + Soc2.gradeOf(w));
      ok(Soc2.grade(w.id, -1) && Soc2.gradeOf(w) === 1, 'não rebaixou o irmão');
      { const t2 = document.createElement('div'); t2.innerHTML = Secret.page(); ok(t2.querySelector('.scx-all'), 'o painel não leva à janela dos irmãos'); ok(!t2.querySelector('[data-op="grade"]'), 'o painel ainda tem os botões de graduar apertados'); }
      // janela Irmãos no Templo: todos os membros, cargo e graduar
      Soc2.show('irmaos'); { const rows = UI.panel.querySelectorAll('.tp-bros .tp-cand'); ok(rows.length === Secret.brothers('own').length, 'a janela Irmãos não lista todos: ' + rows.length + '/' + Secret.brothers('own').length); ok(UI.panel.querySelector(`[data-op="grade"][data-k="${w.id}"]`), 'a janela Irmãos não tem os botões de graduar'); ok(/Tesoureiro/.test(UI.panel.querySelector('.tp-bros').textContent), 'a janela Irmãos não mostra o cargo'); }
      UI.act('tp', { op: 'grade', k: String(w.id), d: '1' }); ok(Soc2.gradeOf(w) === 2 && UI.cur.fn === 'showTemple', 'graduar pela janela Irmãos não funcionou ou trocou de janela'); UI.close();
      // cargo para qualquer irmão, pela competência (sem precisar conhecer)
      { const z = Secret.brothers('own').find(p => p !== w && p.age >= 16); if (z) { z.met = false; z.aff = 0; ok(!Soc2.postWhy(z) && Soc2.appoint('orador', z.id) && Soc2.holder('orador') === z, 'não deu cargo a um irmão desconhecido'); const sk = Soc2.skill(z, 'orador'); ok(sk >= 0 && sk <= 100 && Math.abs(Soc2.postPow('orador') - sk / 100) < 1e-9, 'a competência não define a força do cargo'); } }
      // os irmãos no poder não aparecem para derrubar; quem entrou na sua sociedade não é sorteado de novo ao virar rei
      { const x = Soc2.govTargets().find(y => !Secret.socOf(y.p)); if (x) { /* quem já é de outra sociedade recusa: pega um governador sem nenhuma */ x.p.met = true; x.p.aff = 100; const r1 = Math.random; Math.random = () => 0.999; Soc2.recruit(x.p.id); Math.random = r1; ok(Secret.myBro(x.p) && !Soc2.govTargets().some(y => y.p === x.p), 'o governador irmão aparece para ser derrubado'); Soc2.show('poder'); ok(UI.panel.querySelector('.tp-mine') && UI.panel.querySelector('.tp-mine').textContent.includes(x.p.name), 'a aba Poder não diz quais irmãos estão no poder'); UI.close(); const c = G.civs.find(q => q && !q.dead && q.ruler !== 'player' && q.rulerId != null), r0 = c.rulerId; c.rulerId = x.p.id; x.p.socRoll = false; for (let i = 0; i < 20; i++) { x.p.id === c.rulerId && Secret.seed(); x.p.socRoll = false; } ok(Secret.myBro(x.p), 'o sorteio dos reis tirou o irmão da sua sociedade'); c.rulerId = r0; } }
      ok(Object.keys(SOC2_FUNDS).length >= 9, 'poucas opções de investimento: ' + Object.keys(SOC2_FUNDS).length);
      Soc2.show('loja'); ok(/membros/.test(UI.panel.querySelector('.bk3-chips').textContent), 'o Templo não mostra quantos membros'); UI.close();
      return out;
    });
    fails.push(...out);
  } finally { await close(); }
  return fails.concat(errors);
};
