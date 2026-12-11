// A lista do mês (mes.js): todo módulo se inscreve com Month.on e está na ordem escrita; ninguém mais embrulha
// Lifesim.monthTick; a ordem é respeitada; um item com erro não para os outros; na virada ao vivo cada item vira uma fatia.
'use strict';
const { open } = require('./harness');
module.exports = async () => {
  const { page, errors, close } = await open(), fails = [];
  try {
    const r = await page.evaluate(() => {
      const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
      UI.msg = () => {}; UI.banner = () => {}; Dialog.autoYes = true; P.god = true;
      const all = [...MONTH_ORDER.antes, ...MONTH_ORDER.depois];
      ok(Month.hooks.size >= 40, 'poucos itens no mês: ' + Month.hooks.size);
      const loose = [...Month.hooks.keys()].filter(n => !all.includes(n)); ok(!loose.length, 'itens fora da ordem escrita: ' + loose.join(', '));
      const missing = all.filter(n => !Month.hooks.has(n)); ok(!missing.length, 'itens da ordem que ninguém inscreveu: ' + missing.join(', '));
      // a ordem e o erro isolado (troca as funções por espiões)
      const seen = [], keep = new Map();
      for (const [n, h] of Month.hooks) { keep.set(n, h.fn); h.fn = () => { seen.push(n); if (n === 'Bank.monthTick') throw new Error('teste'); }; }
      const ce = console.error; console.error = () => {};
      try { Lifesim.monthTick(); } finally { console.error = ce; for (const [n, h] of Month.hooks) h.fn = keep.get(n); }
      ok(seen[0] === 'Clima.monthTick', 'o clima não veio antes: ' + seen[0]);
      ok(seen.join() === all.join(), 'a ordem do mês não é a escrita');
      // ao vivo: cada item é uma fatia
      Perf.live = true; Game.onNewDay(); Perf.live = false;
      const labels = []; let g = 0; while (Perf.queue.length && g++ < 500) { labels.push(Perf.queue[0].label); Perf.runTask(Perf.queue.shift()); }
      ok(['Politics.monthTick', 'Gov.monthTick', 'Lovers.monthTick', 'Integrity.monthTick'].every(n => labels.includes(n)), 'os itens do mês não viraram fatias');
      ok(labels.indexOf('Lifesim.monthTick') < labels.indexOf('Politics.monthTick'), 'a vida do povo não veio antes da política');
      return { bad };
    });
    fails.push(...r.bad);
  } finally { await close(); }
  if (errors.length) fails.push('erros no console: ' + errors.slice(0, 3).join(' | '));
  return fails;
};
