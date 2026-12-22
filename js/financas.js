'use strict';
// 💰 Finanças (Portfólio → Empreendimentos → Finanças): uma página simples — o que entrou, o que saiu e o saldo dos últimos 3 meses, quanto você
// tem agora (na bolsa, investido e o que deve) e quanto os investimentos renderam ou perderam em cada mês.
//  • Cada mudança no seu ouro soma no mês, com a origem (a parte do jogo que mexeu no ouro). O banco e os
//    investimentos entram na conta do rendimento: depositar e sacar não contam, juros, dividendos e perdas contam.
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
  'finance:dayTick': ['negocios', 'Lucro e salários dos empreendimentos'], 'finance:ownerBuy': ['negocios', 'Compra na sua loja'], 'finance:ownerSell': ['negocios', 'Venda na sua loja'],
  'people:giveGold': ['gente', 'Presente em dinheiro'], 'people:recruit': ['capangas', 'Recrutou um capanga'], 'people:bribe': ['gente', 'Suborno'],
  'bank:give': ['reino', 'Dinheiro posto no tesouro do reino'], 'bank:take': ['reino', 'Dinheiro tirado do tesouro do reino'], 'bank:rob': ['crime', 'Roubo ao banco'], 'bank:deposit': ['banco', 'Depósito no banco'], 'bank:withdraw': ['banco', 'Saque do banco'], 'bank:apply': ['banco', 'Aplicação a prazo'], 'bank:redeemEarly': ['banco', 'Resgate antecipado (10% de multa)'],
  'lifesim:take': ['emprest', 'Empréstimo recebido'], 'lifesim:pay': ['emprest', 'Parcela de empréstimo'], 'lifesim:monthTick': ['emprest', 'Parcela de empréstimo'],
};
// as ações das janelas que mexem no ouro direto (ui.js): [categoria, descrição]
const CX_ACT = { buyfood: ['comercio', 'Comida na taverna'], ptcollect: ['negocios', 'Caixa da taverna'], famfavor: ['politica', 'Favor de uma família'] };
// arquivos gerais: a origem está numa chamada mais de fora
const CX_PASS = new Set(['game:pay', 'game:payCost']);
const CX_GENERIC = new Set(['game', 'ui', 'uiplus', 'util', 'perf', 'mes', 'windows', 'janelas2', 'janelas3', 'portfolio', 'portfolio2', 'umapagina', 'molduras', 'ajustes2', 'dialog', 'input', 'content', 'content2', 'families', 'lifesim', 'financas']);
const CX_MONTHS = 6; // (a janela mostra 3 meses; guarda um pouco mais para o mês que acabou de virar)

const Caixa = {
  mute: 0, act: null,
  S() { const u = G.urban || (G.urban = {}); const s = u.caixa || (u.caixa = { m: {}, v: {} }); if (s.log) delete s.log; s.v = s.v || {}; return s; },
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
      if (CX_FN[k]) return { c: CX_FN[k][0], k };
      if (CX_PASS.has(k)) continue;
      if (CX_FILES[f.file]) return { c: CX_FILES[f.file], k };
      if (CX_GENERIC.has(f.file)) { if (f.file === 'ui' && this.act && CX_ACT[this.act]) return { c: CX_ACT[this.act][0], k }; continue; }
      return { c: 'outros', k };
    }
    return { c: 'outros', k: '' };
  },
  // cada mudança no ouro soma no mês, pela categoria
  record(n) {
    if (!n || this.mute || !G || G.day === undefined) return;
    const S = this.S(), d = G.day, M = S.m[d] || (S.m[d] = {}), r = M[this.origin().c] || (M[this.origin().c] = [0, 0]);
    if (n > 0) r[0] += n; else r[1] -= n;
    if (S.v[d] === undefined) S.v[d] = this.invTotal(); // (o primeiro mês do registro começa aqui)
    const ks = Object.keys(S.m); if (ks.length > CX_MONTHS) for (const k of ks.map(Number).sort((a, b) => a - b).slice(0, ks.length - CX_MONTHS)) { delete S.m[k]; delete S.v[k]; }
  },
  month(d) { const M = this.S().m[d] || {}; let i = 0, o = 0; for (const r of Object.values(M)) { i += r[0]; o += r[1]; } return { M, i, o, net: i - o }; },
  // ---------------------------------------------------------------- os investimentos
  // onde está o dinheiro investido: [ícone, nome, valor]
  invest() {
    const out = [], add = (ic, l, n) => { n = Math.round(n || 0); if (n > 0) out.push([ic, l, n]); }, sum = (L, k) => (L || []).reduce((a, x) => a + (x[k] || 0), 0);
    if (typeof Bank !== 'undefined') { const B = Bank.B(); add('🏦', 'Contas no banco', Bank.totalAcc()); add('📜', 'Aplicações a prazo', sum(B.terms, 'n')); add('🧭', 'Expedições financiadas', sum(B.exp, 'n')); }
    if (typeof Bolsa !== 'undefined') { const X = Bolsa.X(); add('📈', 'Ações da Bolsa', Object.entries(X.own || {}).reduce((a, [id, q]) => a + (X.mkt[id] ? q * Bolsa.price(id) : 0), 0)); add('🧺', 'Fundo de investimento', X.fund); add('🏰', 'Rendas dos reinos', sum(X.rendas, 'n')); }
    if (typeof Fin !== 'undefined') { const D = Fin.D(); add('🏘️', 'Investido em vilas', Object.values(D.vinv || {}).reduce((a, n) => a + n, 0)); add('👪', 'Investido em famílias', sum(D.inv, 'amount')); add('💰', 'Poupança', D.save); }
    return out;
  },
  invTotal() { return this.invest().reduce((a, r) => a + r[2], 0); },
  // o valor investido no fim de cada mês (Month: depois de tudo virar)
  snap() { this.S().v[G.day] = this.invTotal(); },
  // quanto os investimentos renderam (ou perderam) no mês: o valor no fim − o do começo + o que voltou para a bolsa − o
  // que saiu dela para investir (assim depositar e sacar não contam; juros, dividendos e perdas contam)
  flow(d) { const M = this.S().m[d] || {}; let n = 0; for (const c of ['banco', 'invest']) if (M[c]) n += M[c][0] - M[c][1]; return n; },
  gain(d) { const V = this.S().v, v0 = V[d - 1] !== undefined ? V[d - 1] : V[d]; if (v0 === undefined) return null; const v1 = d === G.day ? this.invTotal() : V[d]; return v1 === undefined ? null : Math.round(v1 - v0 + this.flow(d)); },
  debt() { return typeof Loans !== 'undefined' ? Loans.L().filter(l => l.left > 0).reduce((a, l) => a + l.left, 0) : 0; },

  // ---------------------------------------------------------------- a janela: uma página só
  fmt(n) { return Math.round(n).toLocaleString('pt-BR'); },
  sig(n, cls) { return `<b class="${cls === false ? '' : n > 0 ? 'ok' : n < 0 ? 'bad' : ''}">${n > 0 ? '+' : n < 0 ? '−' : ''}${this.fmt(Math.abs(n))} 🪙</b>`; },
  html() {
    const ds = [G.day, G.day - 1, G.day - 2], name = d => d === G.day ? 'Este mês' : d === G.day - 1 ? 'Mês passado' : 'Retrasado';
    const ms = ds.map(d => ({ d, ...this.month(d), g: this.gain(d) })), T = ms.reduce((a, m) => ({ i: a.i + m.i, o: a.o + m.o }), { i: 0, o: 0 });
    const inv = this.invest(), it = this.invTotal(), debt = this.debt(), gs = ms.filter(m => m.g !== null), gt = gs.reduce((a, m) => a + m.g, 0);
    const chip = (ic, l, v, cls) => `<div class="cx-chip ${cls || ''}"><i>${ic}</i><small>${l}</small><b>${v}</b></div>`;
    const bag = Coin.total(); // (todas as moedas, pelo valor em Salin)
    const top = `<div class="cx-top cx-now">${chip('🪙', 'Na bolsa', this.fmt(bag) + ' 🪙')}${chip('📈', 'Investido', this.fmt(it) + ' 🪙')}${debt ? chip('📜', 'Você deve', this.fmt(debt) + ' 🪙', 'out') : ''}${chip('💎', 'Tudo somado', this.fmt(bag + it - debt) + ' 🪙', bag + it - debt >= 0 ? 'in' : 'out')}</div>`;
    const months = `<section class="cx-box"><div class="cx-h">📅 Os últimos 3 meses</div>
        <div class="cx-tr cx-th"><span></span><b>Entrou</b><b>Saiu</b><b>Saldo</b></div>
        ${ms.map(m => `<div class="cx-tr"><span>${name(m.d)} <small>${m.d >= 0 ? Calendar.short(m.d) : 'antes do jogo'}</small></span>${this.sig(m.i)}${this.sig(-m.o)}${this.sig(m.net)}</div>`).join('')}
        <div class="cx-tr cx-tt"><span>Nos 3 meses</span>${this.sig(T.i)}${this.sig(-T.o)}${this.sig(T.i - T.o)}</div>
        <p class="cx-note">Entrou = tudo o que chegou à sua bolsa (vendas, salários, aluguéis, saques...). Saiu = tudo o que você pagou ou guardou (compras, obras, impostos, depósitos...).</p></section>`;
    const invs = `<section class="cx-box"><div class="cx-h">📈 Seus investimentos <span>${this.fmt(it)} 🪙</span></div>
        ${inv.length ? inv.map(([ic, l, n]) => `<div class="cx-wr"><i>${ic}</i><span><b>${l}</b></span><b>${this.fmt(n)} 🪙</b></div>`).join('') : '<p class="muted">Nada investido. No banco dá para abrir conta, aplicar e comprar ações; no Portfólio, investir em vilas e famílias.</p>'}
        <div class="cx-h cx-h2">Quanto rendeu</div>
        ${ms.map(m => `<div class="cx-tr cx-g"><span>${name(m.d)}</span>${m.g === null ? '<b class="muted">—</b>' : this.sig(m.g)}</div>`).join('')}
        <div class="cx-tr cx-g cx-tt"><span>${gt >= 0 ? 'Ganhou' : 'Perdeu'} nos 3 meses</span>${gs.length ? this.sig(gt) : '<b class="muted">—</b>'}</div>
        <p class="cx-note">Juros, dividendos e lucros contam; perdas também. Pôr ou tirar dinheiro não conta como ganho.</p></section>`;
    return `<div class="cx-simple">${top}<div class="cx-cols">${months}${invs}</div></div>`;
  },
};

{
  // o ouro passa a ser anotado: cada mudança soma no mês
  let gold = typeof P.gold === 'number' ? P.gold : 0;
  Object.defineProperty(P, 'gold', { configurable: true, enumerable: true,
    get() { return gold; },
    set(v) { const d = (+v || 0) - gold; gold = +v || 0; if (d) try { Caixa.record(d); } catch (e) { console.error(e); } } });
  // começar, carregar e o herdeiro assumir não são ganho nem gasto
  for (const n of ['newGame', 'load', 'resetPlayer']) {
    const f = Game[n]; if (typeof f !== 'function') continue;
    Game[n] = function (...a) { Caixa.mute++; let r; try { r = f.apply(this, a); } catch (e) { Caixa.mute--; throw e; } if (r && typeof r.then === 'function') return r.finally(() => { Caixa.mute--; }); Caixa.mute--; return r; };
  }
  // a ação em curso (para as ações das janelas que mexem no ouro direto)
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) { const p = Caixa.act; Caixa.act = a; try { return a0(a, d); } finally { Caixa.act = p; } };
  // o valor investido no fim de cada mês
  Month.on('Caixa.snap', () => Caixa.snap());
  // a página: a última aba de Empreendimentos (o atalho antigo do Portfólio, Você → Finanças, leva até ela)
  BizBoard.TABS.push(['financas', '💰', 'Finanças']);
  const bh0 = BizBoard.html.bind(BizBoard);
  BizBoard.html = function () {
    const h = bh0(); if (UI.sel.bzTab !== 'financas') return h;
    const i = h.indexOf('<div class="bzb-page'); return i < 0 ? h : h.slice(0, i) + `<div class="bzb-page bzb-fin">${Caixa.html()}</div>`;
  };
  PF_GONE.fin = 'biz';
  const sk0 = UI.showKingdom.bind(UI);
  UI.showKingdom = function (...a) { if (this.sel.knav === 'fin') this.sel.bzTab = 'financas'; return sk0(...a); };
}
