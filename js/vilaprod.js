'use strict';
// A produção da vila que você governa: como o reino tem os armazéns dele, cada vila tem o seu — madeira, pedra, barro e
// ferro, produzidos todo mês conforme o nível de cada produção (que você sobe com o caixa da vila).
//  • As obras da vila gastam primeiro o armazém da vila; o que faltar, o caixa compra pelo preço do mercado; e só o que
//    o caixa não cobrir sai dos seus materiais (governo.js: Urban.click).
//  • O armazém tem limite (sobe com o nível); o que passa do limite é vendido e o dinheiro vai para o caixa.
//  • Você pode pôr e tirar material do armazém (±10), como nos armazéns do reino.
// A página: Reinado → a vila → 📦 Produção.

// [item, ícone da produção, nome da produção, por nível por mês, nível inicial]
const VPROD = [
  ['wood', '🪓', 'Lenhadores', 10, 1],
  ['stone', '⛏️', 'Pedreira', 8, 1],
  ['clay', '🏺', 'Barreiro', 4, 0],
  ['iron_bar', '⚒️', 'Forja', 1, 0],
];
const VPROD_MAX = 5;
const VPROD_COST = [0, 120, 300, 600, 1000, 1600]; // do caixa da vila, para chegar a cada nível

const VilaProd = {
  // o estado de uma vila: { lv: {item: nível}, st: {item: quantidade}, frac: {item: resto}, last: {item: produzido}, used: {} }
  S(vi) {
    const r = Gov.rec(vi), s = r.vp || (r.vp = { lv: {}, st: {}, frac: {}, last: {}, used: {}, sold: 0 });
    for (const [k, , , , l0] of VPROD) if (s.lv[k] === undefined) s.lv[k] = l0;
    return s;
  },
  def(k) { return VPROD.find(x => x[0] === k); },
  has(vi) { return Gov.govFund(vi); },
  per(vi, k) { const d = this.def(k); return d ? d[3] * (this.S(vi).lv[k] || 0) : 0; },
  cap(vi, k) { return 100 + 100 * (this.S(vi).lv[k] || 0); },
  stock(vi, k) { return this.S(vi).st[k] || 0; },
  upCost(vi, k) { const l = this.S(vi).lv[k] || 0; return l >= VPROD_MAX ? 0 : VPROD_COST[l + 1]; },
  // o mês: cada produção põe o seu no armazém; o que passa do limite é vendido pela metade do preço e vai para o caixa
  monthTick() {
    World.villages.forEach((v, vi) => {
      if (!this.has(vi)) return;
      const s = this.S(vi); let sold = 0;
      for (const [k] of VPROD) {
        const x = this.per(vi, k) + (s.frac[k] || 0), n = Math.floor(x); s.frac[k] = x - n; s.last[k] = n;
        const room = Math.max(0, this.cap(vi, k) - (s.st[k] || 0)), keep = Math.min(room, n);
        s.st[k] = (s.st[k] || 0) + keep;
        if (n > keep) sold += Math.round((n - keep) * ((ITEMS[k] && ITEMS[k].price) || 1) / 2);
      }
      s.sold = sold; s.used = {};
      if (sold) Gov.toFund(vi, sold, 'prod');
    });
  },
  // subir o nível de uma produção: o caixa da vila paga
  upgrade(vi, k) {
    const s = this.S(vi), d = this.def(k), n = this.upCost(vi, k), v = World.villages[vi];
    if (!d || !this.has(vi) || !n) return;
    if (NpcWorks.fundOf(vi) < n) { UI.msg(`🏦 O caixa de ${v.name} não tem ${n} 🪙 para ampliar ${d[2]}.`, 'bad'); return; }
    NpcWorks.addFund(vi, -n); Gov.spent(vi, '📦 Produção', n); s.lv[k]++;
    UI.msg(`${d[1]} ${d[2]} de ${v.name} agora no nível ${s.lv[k]}: ${this.per(vi, k)} ${ITEMS[k].name} por mês.`, 'gold');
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
  page(vi) {
    const v = World.villages[vi], s = this.S(vi), esc = UI.esc.bind(UI), fund = NpcWorks.fundOf(vi);
    const rows = VPROD.map(([k, ic, nm]) => {
      const lv = s.lv[k] || 0, st = s.st[k] || 0, cap = this.cap(vi, k), per = this.per(vi, k), up = this.upCost(vi, k), it = ITEMS[k];
      const nextPer = lv < VPROD_MAX ? this.def(k)[3] * (lv + 1) : 0;
      return `<div class="vp-row ${lv ? '' : 'off'}">
        <div class="vp-n"><span class="vp-ic">${UI.ii(k)}</span><span><b>${ic} ${nm}</b><small>${esc(it.name)} · ${lv ? `<b class="ok">+${per}/mês</b>` : '<b class="muted">parada</b>'}</small></span></div>
        <div class="vp-lv"><small>Nível</small><span class="vp-pips">${Array.from({ length: VPROD_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span><b>${lv}/${VPROD_MAX}</b></div>
        <div class="vp-st"><small>No armazém</small><span class="vp-bar"><i style="width:${Math.min(100, st / cap * 100)}%"></i></span><b>${st} <small>/ ${cap}</small></b></div>
        <div class="vp-up">${lv < VPROD_MAX ? `<button class="primary" data-act="vpUp" data-v="${vi}" data-k="${k}" ${fund >= up ? '' : 'disabled'} title="${lv ? 'Ampliar' : 'Abrir'}: ${nextPer} por mês e armazém para ${100 + 100 * (lv + 1)}">⬆️ ${lv ? 'Ampliar' : 'Abrir'} <small>${up} 🪙</small></button>` : '<span class="ok">✔ nível máximo</span>'}</div>
        <div class="vp-mv act-row"><button data-act="vpMove" data-v="${vi}" data-k="${k}" data-n="-10" ${st >= 10 ? '' : 'disabled'} title="Tirar 10 do armazém para a sua mochila">−10</button><button data-act="vpMove" data-v="${vi}" data-k="${k}" data-n="10" ${Inv.count(k) >= 10 && st + 10 <= cap ? '' : 'disabled'} title="Pôr 10 da sua mochila no armazém">+10</button><small>você: ${Inv.count(k)}</small></div></div>`;
    }).join('');
    const used = Object.keys(s.used || {}).length ? this.list(s.used) : 'nada ainda';
    const made = VPROD.filter(([k]) => s.last[k]).map(([k]) => `${s.last[k]} ${ITEMS[k].name}`).join(', ') || 'nada ainda';
    return `<div class="card vp-card"><div class="sec">📦 Produção e armazém de ${esc(v.name)} <span>🏦 caixa: ${fund.toLocaleString('pt-BR')} 🪙 · paga a ampliação das produções</span></div>
        <div class="vp-list">${rows}</div></div>
      <div class="card vp-how"><div class="sec">🏗️ Como as obras da vila são pagas</div>
        <ol class="vp-steps"><li><b>📦 O armazém da vila</b> entrega o material que tiver.</li><li><b>🏦 O caixa da vila</b> compra o que faltar pelo preço do mercado.</li><li><b>🎒 Os seus materiais</b> cobrem só o que o caixa não puder pagar.</li></ol>
        <div class="kv vp-kv"><div>Produzido no mês passado<b>${esc(made)}</b></div><div>Gasto em obras neste mês<b>${esc(used)}</b></div><div>Sobra vendida (vai para o caixa)<b>${s.sold ? `+${s.sold} 🪙` : '—'}</b></div></div>
        <small class="muted">Cada nível aumenta a produção e o tamanho do armazém. O que passa do limite do armazém é vendido pela metade do preço.</small></div>`;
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
