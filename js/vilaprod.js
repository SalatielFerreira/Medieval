'use strict';
// A produção da vila que você governa: como o reino tem os armazéns dele, cada vila tem o seu — e produz TODOS os
// materiais que as obras da vila pedem (a lista sai das próprias obras: um material novo numa obra ganha produção
// sozinho). Os comuns saem aos montes; os raros (vidro, mármore, ferro, ouro...) devagar, alguns um a cada vários meses.
//  • Cada produção tem nível 1 a 5: o nível multiplica o que ela produz e aumenta o armazém dela (paga com o caixa).
//  • As obras da vila gastam primeiro o armazém da vila; o que faltar, o caixa compra pelo preço do mercado; e só o que
//    o caixa não cobrir sai dos seus materiais (governo.js: Urban.click).
//  • O que passa do limite do armazém é vendido pela metade do preço e o dinheiro vai para o caixa.
//  • Você pode pôr e tirar material do armazém (±10), como nos armazéns do reino.
// A página: Reinado → a vila → 📦 Produção.

// a produção de cada material: [ícone, nome, quanto por mês no nível 1]
const VPROD_DEF = {
  wood: ['🪓', 'Lenhadores', 10], stone: ['⛏️', 'Pedreira', 10], clay: ['🏺', 'Barreiro', 4], dirt: ['🪣', 'Escavação', 4],
  nails: ['🔩', 'Fábrica de pregos', 3], herb: ['🌿', 'Horta de ervas', 2], rope: ['🪢', 'Cordoaria', 1],
  glass: ['🫙', 'Vidraria', 1], iron_bar: ['⚒️', 'Forja', 1], marble: ['🏛️', 'Marmoraria', 1], cloth: ['🧵', 'Tecelagem', 1],
  leather: ['🐄', 'Curtume', 1], gold_bar: ['💰', 'Mina de ouro', 0.2],
};
const VPROD_MAX = 5;
const VPROD_COST = [0, 0, 300, 600, 1000, 1600]; // do caixa da vila, para chegar a cada nível (× a raridade do material)
const VPROD_RARE = 5; // preço a partir do qual o material é raro (o quadro de baixo)

const VilaProd = {
  _L: null,
  // as produções: todo material das obras da vila, dos comuns para os raros
  lines() {
    if (this._L) return this._L;
    const need = {};
    for (const d of Object.values(CIVIC)) for (const [k, n] of Object.entries(d.cost || {})) if (ITEMS[k]) need[k] = Math.max(need[k] || 0, n);
    const price = k => (ITEMS[k] && ITEMS[k].price) || 1;
    this._L = Object.keys(need).map(k => {
      const d = VPROD_DEF[k] || ['🏭', `Oficina de ${ITEMS[k].name.toLowerCase()}`, Math.max(0.2, Math.round(20 / price(k) * 5) / 10)];
      return { k, ic: d[0], name: d[1], rate: d[2], need: need[k], price: price(k), rare: price(k) >= VPROD_RARE };
    }).sort((a, b) => a.price - b.price || b.need - a.need);
    return this._L;
  },
  def(k) { return this.lines().find(x => x.k === k); },
  // o estado de uma vila: { lv: {item: nível}, st: {item: quantidade}, frac: {item: resto}, last: {item: produzido}, used: {} }
  S(vi) {
    const r = Gov.rec(vi), s = r.vp || (r.vp = { lv: {}, st: {}, frac: {}, last: {}, used: {}, sold: 0 });
    for (const x of this.lines()) if (!(s.lv[x.k] >= 1)) s.lv[x.k] = 1; // toda produção começa funcionando
    return s;
  },
  has(vi) { return Gov.govFund(vi); },
  per(vi, k) { const d = this.def(k); return d ? Math.round(d.rate * (this.S(vi).lv[k] || 1) * 10) / 10 : 0; },
  // o armazém de cada material guarda pelo menos o da maior obra, e cresce com o nível
  cap(vi, k) { const d = this.def(k); return d ? Math.max(20, d.need) * (1 + (this.S(vi).lv[k] || 1)) : 0; },
  stock(vi, k) { return this.S(vi).st[k] || 0; },
  upCost(vi, k) { const l = this.S(vi).lv[k] || 1, d = this.def(k); return !d || l >= VPROD_MAX ? 0 : Math.round(VPROD_COST[l + 1] * (1 + d.price / 20) / 10) * 10; },
  // "+10/mês" ou "1/5 meses" (um a cada 5 meses)
  rateTxt(n) { return n >= 1 ? `+${Math.round(n * 10) / 10}/mês` : `1/${Math.round(1 / n)} meses`; },
  // o mês: cada produção põe o seu no armazém; o que passa do limite é vendido pela metade do preço e vai para o caixa
  monthTick() {
    World.villages.forEach((v, vi) => {
      if (!this.has(vi)) return;
      const s = this.S(vi); let sold = 0;
      for (const { k, price } of this.lines()) {
        const x = this.per(vi, k) + (s.frac[k] || 0), n = Math.floor(x + 1e-9); s.frac[k] = Math.max(0, x - n); s.last[k] = n;
        const room = Math.max(0, this.cap(vi, k) - (s.st[k] || 0)), keep = Math.min(room, n);
        s.st[k] = (s.st[k] || 0) + keep;
        if (n > keep) sold += Math.round((n - keep) * price / 2);
      }
      s.sold = sold; s.used = {};
      if (sold) Gov.toFund(vi, sold, 'prod');
    });
  },
  // subir o nível de uma produção: o caixa da vila paga
  upgrade(vi, k) {
    const s = this.S(vi), d = this.def(k), n = this.upCost(vi, k), v = World.villages[vi];
    if (!d || !this.has(vi) || !n) return;
    if (NpcWorks.fundOf(vi) < n) { UI.msg(`🏦 O caixa de ${v.name} não tem ${n} 🪙 para ampliar ${d.name}.`, 'bad'); return; }
    NpcWorks.addFund(vi, -n); Gov.spent(vi, '📦 Produção', n); s.lv[k]++;
    UI.msg(`${d.ic} ${d.name} de ${v.name} agora no nível ${s.lv[k]}: ${this.rateTxt(this.per(vi, k))} de ${ITEMS[k].name}.`, 'gold');
  },
  // pôr (+) ou tirar (−) material do armazém
  move(vi, k, n) {
    const s = this.S(vi); if (!this.def(k) || !this.has(vi)) return;
    if (n > 0) { n = Math.min(n, Inv.count(k), this.cap(vi, k) - (s.st[k] || 0)); if (n <= 0) return; Inv.add(k, -n); s.st[k] = (s.st[k] || 0) + n; }
    else { n = Math.min(-n, s.st[k] || 0); if (n <= 0) return; s.st[k] -= n; Inv.add(k, n); }
  },
  // como uma obra será paga: { st: do armazém, gold: o caixa compra, mine: dos seus materiais, ok, miss: o que falta }
  plan(vi, cost) {
    const st = {}, rest = {}, s = this.S(vi);
    for (const [k, n] of Object.entries(cost || {})) { const a = Math.min(n, s.st[k] || 0); if (a) st[k] = a; if (n - a > 0) rest[k] = n - a; }
    const val = Object.keys(rest).length ? Math.max(1, Math.round(Order.costValue(rest))) : 0;
    if (!val) return { st, gold: 0, mine: {}, ok: true };
    if (NpcWorks.fundOf(vi) >= val) return { st, gold: val, mine: {}, ok: true };
    if (Inv.has(rest)) return { st, gold: 0, mine: rest, ok: true };
    const miss = {}; for (const [k, n] of Object.entries(rest)) if (Inv.count(k) < n) miss[k] = n - Inv.count(k);
    return { st, gold: 0, mine: rest, ok: false, miss, val };
  },
  pay(vi, pl) {
    const s = this.S(vi);
    for (const [k, n] of Object.entries(pl.st)) { s.st[k] -= n; s.used[k] = (s.used[k] || 0) + n; }
    if (pl.gold) { NpcWorks.addFund(vi, -pl.gold); Gov.spent(vi, '🏗️ Obras', pl.gold); }
    if (Object.keys(pl.mine).length) Inv.pay(pl.mine);
  },
  list(o) { return Object.entries(o).map(([k, n]) => `${n} ${ITEMS[k] ? ITEMS[k].name : k}`).join(', '); },
  // o texto curto de quem paga (no cartão da obra)
  planTxt(pl) {
    const a = [];
    if (Object.keys(pl.st).length) a.push(`📦 armazém: ${this.list(pl.st)}`);
    if (pl.gold) a.push(`🏦 caixa compra o resto: ${pl.gold} 🪙`);
    if (Object.keys(pl.mine).length) a.push(`${pl.ok ? '🎒 seus materiais' : '❌ faltam'}: ${this.list(pl.ok ? pl.mine : pl.miss)}`);
    return a.join(' · ') || 'sem custo';
  },

  // ---------------------------------------------------------------- a página 📦 Produção
  // dois quadros (os materiais comuns e os raros), uma produção por linha: nível, armazém, ampliar e ±10
  row(vi, d) {
    const s = this.S(vi), k = d.k, lv = s.lv[k] || 1, st = s.st[k] || 0, cap = this.cap(vi, k), up = this.upCost(vi, k), fund = NpcWorks.fundOf(vi), esc = UI.esc.bind(UI);
    const next = lv < VPROD_MAX ? Math.round(d.rate * (lv + 1) * 10) / 10 : 0;
    return `<div class="vp-row">
      <div class="vp-n"><span class="vp-ic">${UI.ii(k)}</span><span><b><span>${esc(ITEMS[k].name)}</span><i class="ok">${this.rateTxt(this.per(vi, k))}</i></b><small>${d.ic} ${esc(d.name)}</small></span></div>
      <div class="vp-lv" title="Nível ${lv} de ${VPROD_MAX}"><span class="vp-pips">${Array.from({ length: VPROD_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div>
      <div class="vp-st" title="No armazém: ${st} de ${cap} (a maior obra pede ${d.need})"><span class="vp-bar ${st >= d.need ? 'full' : ''}"><i style="width:${Math.min(100, st / cap * 100)}%"></i></span><b>${st}<small>/${cap}</small></b></div>
      <div class="vp-up">${lv < VPROD_MAX ? `<button class="primary" data-act="vpUp" data-v="${vi}" data-k="${k}" ${fund >= up ? '' : 'disabled'} title="Nível ${lv + 1}: ${this.rateTxt(next)} e armazém para ${Math.max(20, d.need) * (lv + 2)}">⬆️ ${up} 🪙</button>` : '<span class="ok">✔ máx.</span>'}</div>
      <div class="vp-mv"><button data-act="vpMove" data-v="${vi}" data-k="${k}" data-n="-10" ${st >= 10 ? '' : 'disabled'} title="Tirar 10 do armazém para a sua mochila">−10</button><button data-act="vpMove" data-v="${vi}" data-k="${k}" data-n="10" ${Inv.count(k) >= 10 && st + 10 <= cap ? '' : 'disabled'} title="Pôr 10 da sua mochila no armazém (você tem ${Inv.count(k)})">+10</button></div></div>`;
  },
  page(vi) {
    const v = World.villages[vi], s = this.S(vi), esc = UI.esc.bind(UI), fund = NpcWorks.fundOf(vi), L = this.lines();
    const made = L.filter(d => s.last[d.k]).map(d => `${s.last[d.k]} ${ITEMS[d.k].name}`).join(', ') || 'nada ainda';
    const used = Object.keys(s.used || {}).length ? this.list(s.used) : 'nada ainda';
    const card = (cls, title, sub, list, foot) => `<div class="vj-col"><div class="card vp-card vj-fill ${cls}"><div class="sec">${title} <span>${sub}</span></div><div class="vp-list kscroll">${list.map(d => this.row(vi, d)).join('')}</div>${foot || ''}</div></div>`;
    // (as duas colunas numa página só, como a Infraestrutura: .vj não se divide em páginas)
    return '<div class="vj vp-page">' + card('vp-com', `📦 Armazém de ${esc(v.name)}`, `materiais comuns · 🏦 caixa ${fund.toLocaleString('pt-BR')} 🪙 paga a ampliação`, L.filter(d => !d.rare),
        `<div class="vp-foot">🏗️ As obras gastam: <b>📦 o armazém</b> → <b>🏦 o caixa compra o que faltar</b> → <b>🎒 os seus materiais</b>.</div>`)
      + card('vp-rar', '💎 Materiais raros', 'saem devagar; ampliar acelera', L.filter(d => d.rare),
        `<div class="vp-foot"><span>Mês passado: <b>${esc(made)}</b></span><span>Gasto em obras: <b>${esc(used)}</b>${s.sold ? ` · sobra vendida <b class="ok">+${s.sold} 🪙</b>` : ''}</span></div>`) + '</div>';
  },
};

{
  Month.on('VilaProd.monthTick', () => VilaProd.monthTick());
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) {
    if (a === 'vpUp') { VilaProd.upgrade(+d.v, d.k); Reinado.refresh(); return; }
    if (a === 'vpMove') { VilaProd.move(+d.v, d.k, +d.n); Reinado.refresh(); return; }
    return a0(a, d);
  };
}
