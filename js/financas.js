'use strict';
// 💰 Finanças (Portfólio): o livro-caixa de tudo o que entra e sai da sua bolsa.
//  • Cada mudança no seu ouro é anotada na hora em que acontece, com a origem (a parte do jogo que mexeu no ouro:
//    comércio, banco, empréstimos, investimentos, salários, impostos, obras, saques...) e a descrição (a mensagem que o
//    jogo mostra junto, como "Salário de governador de Lago Prata: +60").
//  • Páginas: 📊 O mês (entradas e saídas por categoria, mês a mês) · 📒 Extrato (cada lançamento, com filtros) ·
//    📈 Histórico (os últimos 12 meses) · 🏦 Patrimônio (bolsa, banco, aplicações, investimentos e dívidas).
// Carregado por último: o registro fica do lado de fora de todos os ganchos.

// as categorias: [ícone, nome]
const CX_CATS = {
  comercio: ['🛒', 'Comércio'], negocios: ['💼', 'Empreendimentos'], banco: ['🏦', 'Banco'], emprest: ['📜', 'Empréstimos'],
  invest: ['📈', 'Investimentos'], cargos: ['👑', 'Cargos e salários'], reino: ['🏰', 'Reino e impostos'], politica: ['🗳️', 'Política e sociedade'],
  igreja: ['⛪', 'Igreja'], familia: ['👪', 'Família e vida'], gente: ['🤝', 'Pessoas (presentes, subornos, recrutas)'], capangas: ['⚔️', 'Capangas e mercenários'],
  combate: ['🗡️', 'Combate e saques'], crime: ['⚖️', 'Crime e justiça'], jogos: ['🎲', 'Jogos, arena e torneios'], viagem: ['🐎', 'Viagem, animais e mar'],
  obras: ['🏗️', 'Construção e obras'], outros: ['📦', 'Outros'],
};
// o arquivo do jogo que mexeu no ouro diz a categoria
const CX_FILES = {
  commerce: 'comercio', market: 'comercio', interior: 'comercio', conversa: 'comercio',
  workplaces: 'negocios', workplaces2: 'negocios', oficinas: 'negocios', bizboard: 'negocios', farming: 'negocios', predios: 'negocios', haras: 'negocios', campo: 'negocios',
  bank: 'banco', bank2: 'banco', bankplus: 'banco', bankview: 'banco',
  finance: 'invest',
  court: 'cargos', royalcourt: 'cargos', gabinete: 'cargos', cidadania: 'cargos', patentes: 'cargos', nobility: 'cargos', nobreza: 'cargos', regalia: 'cargos',
  governo: 'reino', reign: 'reino', reinado: 'reino', treasury: 'reino', impostos: 'reino', crown: 'reino', capital: 'reino', realmview: 'reino', laws: 'reino', lawsplus: 'reino',
  pacts: 'reino', diplomacy: 'reino', statecraft: 'reino', vilaprod: 'reino', expansion: 'reino',
  society: 'politica', politics: 'politica', socextra: 'politica', soclore: 'politica', secret: 'politica', templo: 'politica',
  faith: 'igreja', religion: 'igreja',
  lifesim: 'familia', life: 'familia', familia: 'familia', filhos: 'familia', amantes: 'familia', homes: 'familia', dinastia: 'familia', lineage: 'familia', legacy: 'familia', arvore: 'familia',
  people: 'gente',
  mercs: 'capangas', orders: 'capangas', contratos: 'capangas', bands: 'capangas', cavalry: 'capangas', caes: 'capangas',
  war: 'combate', combat2: 'combate', depths: 'combate', dungeon: 'combate', features: 'combate', entities: 'combate', assault: 'combate', siege: 'combate', beasts: 'combate',
  wildbeasts: 'combate', heroes: 'combate', arsenal: 'combate', armascerco: 'combate', queda: 'combate',
  outlaw: 'crime', procurados: 'crime', justice: 'crime', prison: 'crime', hitmen: 'crime',
  arena: 'jogos', games: 'jogos', olimpiada: 'jogos', olympics: 'jogos',
  sea: 'viagem', travel: 'viagem', horses: 'viagem', portplus: 'viagem', lugares: 'viagem',
  expbuild: 'obras', urban: 'obras', obrasplus: 'obras', obras2: 'obras', buildroles: 'obras', gate: 'obras', portao: 'obras', npcworks: 'obras', ruas: 'obras', murosfora: 'obras',
  murosinfra: 'obras', cercovila: 'obras', townplan: 'obras', castleroads: 'obras', castelo: 'obras',
};
// funções dos arquivos gerais (game.js, families.js...): [categoria, descrição quando o jogo não diz nada]
const CX_FN = {
  'game:placeBuilding': ['reino', 'Fundou um reino'], 'game:kill': ['combate', 'Saque de inimigo'], 'game:campCleared': ['combate', 'Acampamento de bandidos limpo'],
  'game:playerDie': ['outros', 'Perdeu ouro ao morrer'], 'game:continueAs': ['familia', 'Herança dividida entre os filhos'], 'game:tribute': ['reino', 'Tributo a um reino'],
  'game:makePeace': ['reino', 'Paz comprada'], 'game:conquer': ['combate', 'Espólio de conquista'], 'game:claimThrone': ['reino', 'Reivindicação do trono'],
  'game:trade': ['comercio', 'Comércio com o reino'], 'game:hire': ['capangas', 'Contratou um soldado'], 'game:econTick': ['capangas', 'Soldo dos capangas'],
  'families:endRevolt': ['combate', 'Recompensa pela revolta'], 'families:hire': ['negocios', 'Adiantamento de contratado'], 'families:ownerBuy': ['negocios', 'Compra para o empreendimento'],
  'families:ownerSell': ['negocios', 'Venda do empreendimento'], 'families:dayTick': ['negocios', 'Salários dos empreendimentos'], 'families:cashOut': ['negocios', 'Fechou o empreendimento'],
  'families:collect': ['negocios', 'Recolheu o caixa do empreendimento'],
  'people:giveGold': ['gente', 'Presente em dinheiro'], 'people:recruit': ['capangas', 'Recrutou um capanga'], 'people:bribe': ['gente', 'Suborno'],
  'bank:deposit': ['banco', 'Depósito no banco'], 'bank:withdraw': ['banco', 'Saque do banco'], 'bank:apply': ['banco', 'Aplicação a prazo'], 'bank:redeemEarly': ['banco', 'Resgate antecipado (10% de multa)'],
  'lifesim:take': ['emprest', 'Empréstimo recebido'], 'lifesim:pay': ['emprest', 'Parcela de empréstimo'], 'lifesim:monthTick': ['emprest', 'Parcela de empréstimo'],
};
// as ações das janelas que mexem no ouro direto (ui.js): [categoria, descrição]
const CX_ACT = { buyfood: ['comercio', 'Comida na taverna'], ptcollect: ['negocios', 'Caixa da taverna'], famfavor: ['politica', 'Favor de uma família'] };
// arquivos gerais: a origem está numa chamada mais de fora
const CX_PASS = new Set(['game:pay', 'game:payCost']);
const CX_GENERIC = new Set(['game', 'ui', 'uiplus', 'util', 'perf', 'mes', 'windows', 'janelas2', 'janelas3', 'portfolio', 'portfolio2', 'umapagina', 'molduras', 'ajustes2', 'dialog', 'input', 'content', 'content2', 'families', 'lifesim', 'financas']);
const CX_LOG = 400, CX_MONTHS = 36;

const Caixa = {
  mute: 0, turn: 0, pend: [], lastMsg: null,
  S() { const u = G.urban || (G.urban = {}); const s = u.caixa || (u.caixa = { m: {}, log: [] }); return s; },
  // a origem de uma mudança: o arquivo e a função de quem mexeu no ouro
  origin() {
    const lim = Error.stackTraceLimit; Error.stackTraceLimit = 24; const st = new Error().stack || ''; Error.stackTraceLimit = lim;
    const fr = [];
    for (const ln of st.split('\n')) {
      const m = /at (?:async )?(?:new )?([\w$.<>\[\] ]*?)\s*\(?(?:[^()\s]*\/)?([\w-]+)\.js(?:\?[^:]*)?:\d+:\d+\)?\s*$/.exec(ln.trim()); if (!m) continue;
      const fn = (m[1] || '').split('.').pop().replace(/[^\w$]/g, ''); fr.push({ file: m[2], fn });
    }
    for (const f of fr) {
      if (f.file === 'financas') continue;
      const k = f.file + ':' + f.fn;
      if (CX_FN[k]) return { c: CX_FN[k][0], t: CX_FN[k][1], k };
      if (CX_PASS.has(k)) continue;
      if (CX_FILES[f.file]) return { c: CX_FILES[f.file], t: '', k };
      if (CX_GENERIC.has(f.file)) { if (f.file === 'ui' && this.act && CX_ACT[this.act]) return { c: CX_ACT[this.act][0], t: CX_ACT[this.act][1], k }; continue; }
      return { c: 'outros', t: '', k };
    }
    return { c: 'outros', t: this.act ? `ação ${this.act}` : '', k: '' };
  },
  // a mensagem que o jogo mostra logo depois, no mesmo instante e vinda da mesma parte do jogo, vira a descrição
  clean(t) { return String(t || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 140); },
  tick() { if (this._q) return; this._q = true; queueMicrotask(() => { this._q = false; this.turn++; this.pend = []; }); },
  heard(t) {
    if (!this.pend.length) return;
    const s = this.clean(t); if (!s) return;
    const c = this.origin().c, e = this.pend.find(x => x.c === c); if (!e) return;
    e.t = s; this.pend.splice(this.pend.indexOf(e), 1);
  },
  record(n) {
    if (!n || this.mute || !G || G.day === undefined) return;
    const o = this.origin(), S = this.S(), d = G.day, M = S.m[d] || (S.m[d] = {}), r = M[o.c] || (M[o.c] = [0, 0]);
    if (n > 0) r[0] += n; else r[1] -= n;
    const e = { d, n, c: o.c, t: o.t };
    const L = S.log, top = L[0];
    // o mesmo lançamento várias vezes seguidas no mesmo instante (ex.: comprar 10 itens um a um) vira um só
    if (top && top.turn === this.turn && top.c === e.c && top.k === o.k && top.d === d && Math.sign(top.n) === Math.sign(n)) top.n += n;
    else { e.turn = this.turn; e.k = o.k; L.unshift(e); if (L.length > CX_LOG) L.length = CX_LOG; this.pend.push(e); }
    this.tick();
    const ks = Object.keys(S.m); if (ks.length > CX_MONTHS) for (const k of ks.map(Number).sort((a, b) => a - b).slice(0, ks.length - CX_MONTHS)) delete S.m[k];
  },
  // ---------------------------------------------------------------- contas
  month(d) { const M = this.S().m[d] || {}; let i = 0, o = 0; for (const r of Object.values(M)) { i += r[0]; o += r[1]; } return { M, i, o, net: i - o }; },
  months() { return Object.keys(this.S().m).map(Number).sort((a, b) => b - a); },
  worth() {
    const out = [['🪙', 'Ouro na bolsa', Math.floor(P.gold), '']];
    if (typeof Bank !== 'undefined') {
      out.push(['🏦', 'Contas no banco', Math.round(Bank.totalAcc()), 'rende juros todo mês']);
      const T = Bank.B().terms || []; if (T.length) out.push(['📜', 'Aplicações a prazo', T.reduce((a, t) => a + (t.n || 0), 0), `${T.length} aplicaç${T.length === 1 ? 'ão' : 'ões'}`]);
    }
    if (typeof Fin !== 'undefined') {
      const D = Fin.D(), vi = Object.values(D.vinv || {}).reduce((a, n) => a + n, 0), fi = (D.inv || []).reduce((a, x) => a + (x.amount || 0), 0);
      if (vi) out.push(['🏘️', 'Investido em vilas', Math.round(vi), 'volta 80% se retirar']);
      if (fi) out.push(['📈', 'Investido em famílias', Math.round(fi), 'paga dividendos']);
      if (D.save) out.push(['💰', 'Poupança', Math.round(D.save), '']);
    }
    const L = typeof Loans !== 'undefined' ? Loans.L().filter(l => l.left > 0) : [];
    const debt = L.reduce((a, l) => a + l.left, 0);
    return { rows: out, debt, loans: L, total: out.reduce((a, r) => a + r[2], 0) - debt };
  },

  // ---------------------------------------------------------------- a janela
  fmt(n) { return Math.round(n).toLocaleString('pt-BR'); },
  sel() { const S = UI.sel; if (!this.months().includes(S.cxM)) S.cxM = G.day; return S.cxM; },
  bars(M, side, tot) {
    const L = Object.entries(M).map(([c, r]) => [c, r[side]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (!L.length) return `<p class="muted">${side ? 'Nenhum gasto' : 'Nenhuma entrada'} neste mês.</p>`;
    return L.map(([c, n]) => { const d = CX_CATS[c] || CX_CATS.outros; return `<div class="cx-bar ${side ? 'out' : 'in'}"><span>${d[0]} ${d[1]}</span><span class="cx-b"><i style="width:${Math.max(2, n / tot * 100)}%"></i></span><b>${side ? '−' : '+'}${this.fmt(n)}</b><small>${Math.round(n / tot * 100)}%</small></div>`; }).join('');
  },
  pageMonth() {
    const d = this.sel(), m = this.month(d), ks = this.months(), i = ks.indexOf(d);
    const nav = `<span class="cx-mnav"><button data-act="cxM" data-d="${ks[i + 1] !== undefined ? ks[i + 1] : ''}" ${ks[i + 1] !== undefined ? '' : 'disabled'}>◀</button><b>${Calendar.short(d)}${d === G.day ? ' <small>(este mês)</small>' : ''}</b><button data-act="cxM" data-d="${i > 0 ? ks[i - 1] : ''}" ${i > 0 ? '' : 'disabled'}>▶</button></span>`;
    const chip = (ic, l, v, cls) => `<div class="cx-chip ${cls || ''}"><i>${ic}</i><small>${l}</small><b>${v}</b></div>`;
    return `<div class="cx-top">${nav}${chip('▲', 'Entrou', '+' + this.fmt(m.i) + ' 🪙', 'in')}${chip('▼', 'Saiu', '−' + this.fmt(m.o) + ' 🪙', 'out')}${chip('=', 'Saldo do mês', (m.net >= 0 ? '+' : '−') + this.fmt(Math.abs(m.net)) + ' 🪙', m.net >= 0 ? 'in' : 'out')}${chip('🪙', 'Na bolsa agora', this.fmt(P.gold))}</div>
      <div class="cx-cols"><section class="cx-box"><div class="cx-h">▲ Entradas por categoria <span>${this.fmt(m.i)} 🪙</span></div><div class="cx-sc kscroll" data-scroll="cxin">${this.bars(m.M, 0, m.i || 1)}</div></section>
        <section class="cx-box"><div class="cx-h">▼ Saídas por categoria <span>${this.fmt(m.o)} 🪙</span></div><div class="cx-sc kscroll" data-scroll="cxout">${this.bars(m.M, 1, m.o || 1)}</div></section></div>`;
  },
  pageLog() {
    const S = UI.sel, f = S.cxF || 'all', c = S.cxC || '', L = this.S().log.filter(e => (f === 'all' || (f === 'in' ? e.n > 0 : e.n < 0)) && (!c || e.c === c));
    const used = [...new Set(this.S().log.map(e => e.c))];
    const fb = (k, l) => `<button class="${f === k ? 'on' : ''}" data-act="cxF" data-f="${k}">${l}</button>`;
    const cb = (k, l) => `<button class="${c === k ? 'on' : ''}" data-act="cxF" data-c="${k}">${l}</button>`;
    let day = null;
    const rows = L.map(e => { const d = CX_CATS[e.c] || CX_CATS.outros, h = e.d !== day ? `<div class="cx-day">${Calendar.short(e.d)}</div>` : ''; day = e.d;
      return `${h}<div class="cx-li"><span class="cx-ic" title="${d[1]}">${d[0]}</span><span class="cx-t"><b>${UI.esc(e.t || d[1])}</b><small>${d[1]}</small></span><b class="${e.n > 0 ? 'ok' : 'bad'}">${e.n > 0 ? '+' : '−'}${this.fmt(Math.abs(e.n))} 🪙</b></div>`; }).join('');
    return `<div class="cx-filt"><span class="cx-seg">${fb('all', 'Tudo')}${fb('in', '▲ Entradas')}${fb('out', '▼ Saídas')}</span><span class="cx-cats">${cb('', 'Todas')}${used.map(k => cb(k, (CX_CATS[k] || CX_CATS.outros)[0] + ' ' + (CX_CATS[k] || CX_CATS.outros)[1].replace(/ \(.*\)$/, ''))).join('')}</span></div>
      <div class="cx-log kscroll" data-scroll="cxlog">${rows || '<p class="muted">Nenhum lançamento ainda. Tudo o que entrar ou sair da sua bolsa aparece aqui.</p>'}</div>`;
  },
  pageHist() {
    const ks = this.months().slice(0, 12).reverse(), D = ks.map(d => ({ d, ...this.month(d) })), max = Math.max(1, ...D.map(x => Math.max(x.i, x.o)));
    const tot = {}; for (const x of D) for (const [c, r] of Object.entries(x.M)) { const t = tot[c] || (tot[c] = [0, 0]); t[0] += r[0]; t[1] += r[1]; }
    const ti = D.reduce((a, x) => a + x.i, 0), to = D.reduce((a, x) => a + x.o, 0);
    const chart = D.map(x => `<div class="cx-mo" title="${Calendar.short(x.d)}: +${this.fmt(x.i)} / −${this.fmt(x.o)}"><div class="cx-pair"><i class="in" style="height:${x.i / max * 100}%"></i><i class="out" style="height:${x.o / max * 100}%"></i></div><b class="${x.net >= 0 ? 'ok' : 'bad'}">${x.net >= 0 ? '+' : '−'}${this.fmt(Math.abs(x.net))}</b><small>${Calendar.short(x.d).replace(/ · ano (\d+)$/, ' $1')}</small></div>`).join('');
    const rows = Object.entries(tot).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])).map(([c, t]) => { const d = CX_CATS[c] || CX_CATS.outros; const n = t[0] - t[1];
      return `<div class="cx-tr"><span>${d[0]} ${d[1]}</span><b class="ok">${t[0] ? '+' + this.fmt(t[0]) : '—'}</b><b class="bad">${t[1] ? '−' + this.fmt(t[1]) : '—'}</b><b class="${n >= 0 ? 'ok' : 'bad'}">${n >= 0 ? '+' : '−'}${this.fmt(Math.abs(n))}</b></div>`; }).join('');
    return `<div class="cx-hist"><section class="cx-box"><div class="cx-h">📈 Últimos ${D.length} meses <span><i class="cx-k in"></i> entrou · <i class="cx-k out"></i> saiu</span></div><div class="cx-chart">${chart || '<p class="muted">Ainda não há meses registrados.</p>'}</div></section>
      <section class="cx-box"><div class="cx-h">Por categoria, somando os ${D.length} meses</div><div class="cx-tr cx-th"><span>Categoria</span><b>Entrou</b><b>Saiu</b><b>Saldo</b></div><div class="cx-sc kscroll" data-scroll="cxhist">${rows}</div>
        <div class="cx-tr cx-tt"><span>Total</span><b class="ok">+${this.fmt(ti)}</b><b class="bad">−${this.fmt(to)}</b><b class="${ti - to >= 0 ? 'ok' : 'bad'}">${ti - to >= 0 ? '+' : '−'}${this.fmt(Math.abs(ti - to))}</b></div></section></div>`;
  },
  pageWorth() {
    const W = this.worth();
    const rows = W.rows.map(([ic, l, n, s]) => `<div class="cx-wr"><i>${ic}</i><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span><b class="ok">${this.fmt(n)} 🪙</b></div>`).join('');
    const loans = W.loans.map(l => `<div class="cx-wr"><i>📜</i><span><b>${UI.esc(Loans.lenderName(l))}</b><small>${l.monthly} 🪙 por mês${l.missed ? ` · <b class="bad">${l.missed} parcela${l.missed === 1 ? '' : 's'} atrasada${l.missed === 1 ? '' : 's'}</b>` : ''}</small></span><b class="bad">−${this.fmt(l.left)} 🪙</b></div>`).join('');
    const rec = this.month(G.day - 1), avg = (() => { const ks = this.months().filter(d => d < G.day).slice(0, 3); return ks.length ? Math.round(ks.reduce((a, d) => a + this.month(d).net, 0) / ks.length) : null; })();
    return `<div class="cx-cols cx-w"><section class="cx-box"><div class="cx-h">🏦 O que você tem</div><div class="cx-sc kscroll">${rows}</div>
        <div class="cx-wr cx-tt"><i>💎</i><span><b>Patrimônio líquido</b><small>tudo o que você tem menos o que deve</small></span><b class="${W.total >= 0 ? 'ok' : 'bad'}">${W.total < 0 ? '−' : ''}${this.fmt(Math.abs(W.total))} 🪙</b></div></section>
      <section class="cx-box"><div class="cx-h">💸 O que você deve <span>${W.debt ? `${this.fmt(W.debt)} 🪙` : 'nada'}</span></div><div class="cx-sc kscroll">${loans || '<p class="muted">Você não deve a ninguém.</p>'}</div>
        <div class="cx-foot">${rec.i || rec.o ? `Mês passado: <b class="ok">+${this.fmt(rec.i)}</b> / <b class="bad">−${this.fmt(rec.o)}</b> 🪙. ` : ''}${avg !== null ? `Média dos últimos meses: <b class="${avg >= 0 ? 'ok' : 'bad'}">${avg >= 0 ? '+' : '−'}${this.fmt(Math.abs(avg))} 🪙 por mês</b>.` : 'Os meses aparecem aqui assim que fecharem.'}</div></section></div>`;
  },
  html() {
    return UI.pageHead('💰', 'Finanças', 'Tudo o que entra e sai da sua bolsa, mês a mês')
      + Services.subs('cx', [['mes', '📊', 'O mês', this.pageMonth()], ['extrato', '📒', 'Extrato', this.pageLog()], ['hist', '📈', 'Histórico', this.pageHist()], ['patr', '🏦', 'Patrimônio', this.pageWorth()]]);
  },
};

{
  // o ouro passa a ser anotado: cada mudança vira um lançamento
  let gold = typeof P.gold === 'number' ? P.gold : 0;
  Object.defineProperty(P, 'gold', { configurable: true, enumerable: true,
    get() { return gold; },
    set(v) { const d = (+v || 0) - gold; gold = +v || 0; if (d) try { Caixa.record(d); } catch (e) { console.error(e); } } });
  // começar, carregar e o herdeiro assumir não são ganho nem gasto (a herança dividida é anotada pela função dela)
  for (const n of ['newGame', 'load', 'resetPlayer']) {
    const f = Game[n]; if (typeof f !== 'function') continue;
    Game[n] = function (...a) { Caixa.mute++; let r; try { r = f.apply(this, a); } catch (e) { Caixa.mute--; throw e; } if (r && typeof r.then === 'function') return r.finally(() => { Caixa.mute--; }); Caixa.mute--; return r; };
  }
  // a mensagem que o jogo mostra junto com o dinheiro é a descrição
  for (const [o, n] of [[UI, 'msg'], [Game, 'note'], [UI, 'banner']]) { const f = o[n]; if (typeof f !== 'function') continue; o[n] = function (t, ...a) { try { Caixa.heard(t); } catch (e) { /* nada */ } return f.call(this, t, ...a); }; }
  // a ação em curso (para as ações das janelas que mexem no ouro direto)
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'cxM') { if (d.d !== '') UI.sel.cxM = +d.d; UI.refresh(); return; }
    if (a === 'cxF') { if (d.f) UI.sel.cxF = d.f; if (d.c !== undefined) UI.sel.cxC = d.c; UI.refresh(); return; }
    const p = Caixa.act; Caixa.act = a; try { return a0(a, d); } finally { Caixa.act = p; }
  };
  // a página no Portfólio (Você → Finanças)
  const kp0 = UI.kPage.bind(UI);
  UI.kPage = function (nav) { return nav === 'fin' ? Caixa.html() : kp0(nav); };
}
