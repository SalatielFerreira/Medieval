#!/usr/bin/env node
// Roda os testes do jogo em Chrome sem janela, vários ao mesmo tempo (cada um com o seu navegador e a sua porta).
// Uso:
//   npm test                         → todos (4 por vez; os que medem tempo rodam sozinhos no fim)
//   node tests/run.js porto          → só os que têm "porto" no nome
//   node tests/run.js porto capmount → vários nomes de uma vez
//   JOBS=1 node tests/run.js         → um de cada vez
// Acompanhamento:
//   • no terminal, uma barra que anda a cada teste: quantos já foram, quantos falharam, o tempo e quanto falta (a
//     previsão usa quanto cada teste levou da última vez);
//   • com a saída indo para um arquivo, cada teste sai numa linha com [feitos/total];
//   • tests/.run/progresso.txt mostra o andamento atual (dá para abrir enquanto roda) e tests/.run/ultima.log guarda
//     tudo da última rodada, com o detalhe de cada falha.
// Mais rápido: os testes mais demorados (pela última rodada) começam primeiro, para nenhum sobrar sozinho no fim.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
// testes que medem tempo (quadros, virada do mês): com a máquina ocupada dariam falso alarme, então rodam sozinhos
const TIMED = /performance\.now|ms por quadro|pior quadro/;
const RUN = path.join(__dirname, '.run'), TIMES = path.join(RUN, 'tempos.json'), PROG = path.join(RUN, 'progresso.txt'), LOG = path.join(RUN, 'ultima.log');

const fmt = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const short = f => f.replace(/\.test\.js$/, '');

(async () => {
  const filters = process.argv.slice(2);
  const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && (!filters.length || filters.some(x => f.includes(x)))).sort();
  if (!files.length) { console.log('Nenhum teste com esse nome.'); process.exit(1); }
  const jobs = Math.max(1, +process.env.JOBS || Math.min(4, Math.max(1, Math.floor(os.cpus().length / 2))));
  fs.mkdirSync(RUN, { recursive: true });
  let times = {}; try { times = JSON.parse(fs.readFileSync(TIMES, 'utf8')); } catch (e) { /* primeira rodada */ }
  const timed = files.filter(f => TIMED.test(fs.readFileSync(path.join(__dirname, f), 'utf8')));
  // os mais demorados primeiro (os que nunca rodaram também, para a previsão aprender logo)
  const free = files.filter(f => !timed.includes(f)).sort((a, b) => (times[b] ?? 1e9) - (times[a] ?? 1e9) || a.localeCompare(b));

  // ------------------------------------------------------------------ andamento
  const tty = !!process.stdout.isTTY, t00 = Date.now(), bad = [], took = {}, running = new Map(); // arquivo → início
  let done = 0, shown = false;
  fs.writeFileSync(LOG, `Rodada de ${new Date().toLocaleString('pt-BR')} — ${files.length} teste(s), ${jobs} por vez\n\n`);
  const log = s => fs.appendFileSync(LOG, s + '\n');
  // quanto falta: o que ainda não começou + o que falta dos que estão rodando, dividido pelos que rodam juntos; os que
  // medem tempo rodam um de cada vez no fim. Sem histórico, cada teste vale a média dos que já terminaram.
  const est = f => times[f] ?? (Object.keys(took).length ? Object.values(took).reduce((a, b) => a + b, 0) / Object.keys(took).length : 30);
  const eta = () => {
    const now = Date.now();
    let par = 0, ser = 0;
    for (const f of free) if (!(f in took) && !running.has(f)) par += est(f);
    for (const [f, t0] of running) { const left = Math.max(2, est(f) - (now - t0) / 1000); if (timed.includes(f)) ser += left; else par += left; }
    for (const f of timed) if (!(f in took) && !running.has(f)) ser += est(f);
    return par / jobs + ser;
  };
  const bar = () => {
    const n = files.length, pct = done / n, W = 26, full = Math.round(pct * W);
    const run = [...running.keys()].map(short).join(', ');
    const s = `▕${'█'.repeat(full)}${'░'.repeat(W - full)}▏ ${done}/${n} ${String(Math.round(pct * 100)).padStart(3)}%  ✔ ${done - bad.length}  ✖ ${bad.length}  ⏱ ${fmt((Date.now() - t00) / 1000)}  ⌛ ~${fmt(eta())}${run ? '  ▶ ' + run : ''}`;
    return s;
  };
  const cols = () => (process.stdout.columns || 120) - 1;
  const draw = () => { if (!tty) return; const s = bar(); process.stdout.write('\r\x1b[2K' + (s.length > cols() ? s.slice(0, cols() - 1) + '…' : s)); shown = true; };
  const clear = () => { if (tty && shown) { process.stdout.write('\r\x1b[2K'); shown = false; } };
  const saveProg = () => { try { fs.writeFileSync(PROG, bar() + '\n' + (bad.length ? '\nFalharam até agora: ' + bad.map(short).join(', ') + '\n' : '')); } catch (e) { /* sem disco: só a tela */ } };
  // o que os testes escrevem (medidas, avisos) sai acima da barra, e vai para o registro também
  for (const k of ['log', 'warn', 'error']) {
    const f0 = console[k].bind(console);
    console[k] = (...a) => { clear(); f0(...a); try { log(a.map(x => typeof x === 'string' ? x : String(x)).join(' ')); } catch (e) { /* idem */ } draw(); };
  }
  const tick = tty ? setInterval(draw, 1000) : null;
  saveProg(); draw();

  // ------------------------------------------------------------------ os testes
  const run = async f => {
    const t0 = Date.now(); running.set(f, t0); draw(); saveProg();
    let line;
    try {
      const fails = await require(path.join(__dirname, f))();
      const s = ((Date.now() - t0) / 1000).toFixed(0);
      if (fails.length) { bad.push(f); line = `✖ ${f} (${s} s)\n   - ${fails.join('\n   - ')}`; }
      else line = `✔ ${f} (${s} s)`;
    } catch (e) { bad.push(f); line = `✖ ${f}: ${e.stack || e.message}`; }
    running.delete(f); took[f] = (Date.now() - t0) / 1000; done++;
    console.log(tty ? line : `[${String(done).padStart(String(files.length).length)}/${files.length}] ${line}`);
    saveProg();
  };
  // os livres: vários ao mesmo tempo
  const queue = [...free];
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => { while (queue.length) await run(queue.shift()); }));
  // os que medem tempo: um de cada vez, com a máquina livre
  for (const f of timed) await run(f);

  // ------------------------------------------------------------------ resumo
  if (tick) clearInterval(tick);
  clear();
  try { fs.writeFileSync(TIMES, JSON.stringify(Object.assign(times, Object.fromEntries(Object.entries(took).map(([f, s]) => [f, Math.round(s)]))), null, 1)); } catch (e) { /* idem */ }
  const tt = (Date.now() - t00) / 1000;
  const slow = Object.entries(took).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, s]) => `${short(f)} ${s.toFixed(0)} s`).join(', ');
  const end = bad.length ? `\n${bad.length} de ${files.length} teste(s) falharam (${fmt(tt)}): ${bad.join(', ')}` : `\nTodos os ${files.length} testes passaram (${fmt(tt)}).`;
  console.log(end + (files.length > 5 ? `\nOs mais demorados: ${slow}` : '') + `\nRegistro completo: tests/.run/ultima.log`);
  try { fs.writeFileSync(PROG, (bad.length ? `Terminou com ${bad.length} falha(s): ${bad.map(short).join(', ')}` : `Terminou: todos os ${files.length} passaram`) + ` (${fmt(tt)}).\n`); } catch (e) { /* idem */ }
  process.exit(bad.length ? 1 : 0);
})();
