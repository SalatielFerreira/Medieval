'use strict';
// As seis provas novas das Olimpíadas dos Dez Reinos, cada uma com um jeito diferente de jogar:
//  🔔 Reflexo do sino: espere o sino e saque a espada na hora (quem se adianta perde a rodada)
//  🏃 Maratona do mensageiro: seis trechos; escolha o passo de cada um e guarde fôlego para o fim
//  🪵 Travessia do tronco: equilíbrio em cima do tronco sobre o rio, corrigindo com ◀ ▶ (ou A e D, ou as setas)
//  🚩 Memória dos arautos: os arautos erguem os estandartes numa ordem; repita a ordem, cada vez mais longa
//  🍷 Taças do banquete: encha cada taça até a linha dourada sem derramar
//  🐖 Pega do leitão: o leitão ensebado aparece entre os fardos de feno; agarre-o antes que fuja
// Todas valem de 0 a 100 pontos, como as outras provas. G.mg guarda a prova em andamento (fechar a janela pausa).

const PROVAS = ['bell', 'marathon', 'balance', 'memory', 'cups', 'pig'];
// maratona: o passo (custo de fôlego, segundos por trecho) e o terreno (multiplica o custo e o tempo)
const MG_PACE = [['walk', '🚶', 'Caminhar', -12, 80], ['trot', '👟', 'Trotar', 8, 58], ['run', '🏃', 'Correr', 18, 46], ['sprint', '⚡', 'Disparar', 30, 36]];
const MG_LAND = {
  plano:   ['🌾', 'Plano', 1, 1],
  subida:  ['⛰️', 'Subida', 1.8, 1.25],
  descida: ['🏞️', 'Descida', 0.5, 0.85],
  lama:    ['🟫', 'Lama', 1.3, 1.4],
  ponte:   ['🌉', 'Ponte', 1, 1.1],
  fonte:   ['⛲', 'Fonte', 1, 1],
};
const MG_BELL = '<svg viewBox="0 0 40 40"><path d="M20 4c-7 0-11 6-11 13v8l-4 5h30l-4-5v-8c0-7-4-13-11-13z" fill="currentColor"/><circle cx="20" cy="34" r="3.5" fill="currentColor"/><rect x="18.5" y="1" width="3" height="4" rx="1" fill="currentColor"/></svg>';
const MG_BANNERS = [['#b8322a', 'vermelho'], ['#2a5aa8', 'azul'], ['#3a8a3a', 'verde'], ['#d0a030', 'dourado']];

const Provas = {
  has(ev) { return PROVAS.includes(ev); },
  start(ev) { G.mg = this.init[ev](); G.mg.ev = ev; this.show(); },
  // a janela da prova (fechar no meio pausa; competir de novo volta para ela)
  show() {
    const M = G.mg; if (!M) return;
    const [ic, nm] = GAMES_EVENTS[M.ev];
    M.last = performance.now();
    UI.open(`${ic} ${nm}`, `<div class="arch mg mg-${M.ev}">${this.html[M.ev].call(this, M)}</div>`, 'showMini', [], `Olimpíadas dos Dez Reinos · ${Games.hostName()}`);
    this.loop();
  },
  on() { return !!(G.mg && UI.cur && UI.cur.fn === 'showMini'); },
  end(pts, text, good) {
    const M = G.mg; if (!M) return;
    for (const t of M.timers || []) clearTimeout(t);
    G.mg = null;
    Games.done(M.ev, U.clamp(Math.round(pts), 0, 100), text, good);
    Games.back();
  },
  later(M, ms, fn) { (M.timers || (M.timers = [])).push(setTimeout(() => { if (G.mg === M) fn(); }, ms)); },
  el(sel) { return UI.panel && UI.panel.querySelector(sel); },
  // as provas com tempo correm num laço próprio, só com a janela aberta (o tempo conta pelo laço: fechar pausa)
  loop() {
    const M = G.mg, tok = this._tok = (this._tok || 0) + 1, tick = this.tick[M.ev];
    if (!tick) return;
    const step = () => {
      if (this._tok !== tok || G.mg !== M || !this.on()) return;
      const now = performance.now(), dt = Math.min(0.05, (now - M.last) / 1000); M.last = now;
      if (tick.call(this, M, dt) !== false) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  // as teclas da prova: Espaço é o botão principal; setas, A e D no tronco; 1 a 4 nos estandartes; 1 a 9 nos fardos
  key(code) {
    const M = G.mg; if (!M || !this.on()) return false;
    const n = /^(Digit|Numpad)([1-9])$/.exec(code);
    if (M.ev === 'memory' && n && +n[2] <= 4) { this.act({ k: 'ban', n: +n[2] - 1 }); return true; }
    if (M.ev === 'pig' && n) { this.act({ k: 'grab', n: +n[2] - 1 }); return true; }
    if (M.ev === 'marathon' && n && +n[2] <= MG_PACE.length) { this.act({ k: 'pace', n: +n[2] - 1 }); return true; }
    if (M.ev === 'balance' && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(code)) return true; // seguradas: o laço lê
    if (code !== 'Space') return false;
    const b = UI.panel && UI.panel.querySelector('.mg [data-act="mg"].primary:not([disabled])');
    if (b) this.act({ k: b.dataset.k, n: b.dataset.n !== undefined ? +b.dataset.n : undefined });
    return true;
  },
  act(d) {
    const M = G.mg; if (!M) return;
    const f = this.acts[M.ev][d.k];
    if (f) f.call(this, M, d.n);
  },

  // ---------------------------------------------------------------- o começo de cada prova
  init: {
    bell: () => ({ r: [], st: 'ready', tRing: 0 }),
    marathon: () => {
      const keys = Object.keys(MG_LAND).filter(k => k !== 'plano'), stages = [];
      for (let i = 0; i < 6; i++) stages.push(i === 5 ? 'plano' : U.pick(['plano', 'plano', ...keys]));
      if (!stages.includes('fonte')) stages[U.rint(1, 3)] = 'fonte';
      const M = { stages, at: 0, breath: 100, time: 0, log: [] };
      // o melhor tempo possível e o de quem só trota: a nota sai entre os dois
      const run = (picks) => { let b = 100, t = 0; picks.forEach((p, i) => { const r = Provas.leg(stages[i], p, b); b = r.b; t += r.t; }); return t; };
      let best = Infinity;
      for (let c = 0; c < Math.pow(MG_PACE.length, 6); c++) { const picks = []; let x = c; for (let i = 0; i < 6; i++) { picks.push(x % MG_PACE.length); x = Math.floor(x / MG_PACE.length); } best = Math.min(best, run(picks)); }
      M.best = best; M.safe = run([1, 1, 1, 1, 1, 1]);
      return M;
    },
    balance: () => ({ x: 0, v: 0, w: 0, t: 0, zone: 0, dur: 15, st: 'ready' }),
    memory: () => ({ seq: [], inp: 0, done: 0, st: 'ready' }),
    cups: () => ({ res: [], st: 'ready', lvl: 0, el: 0, target: U.rint(55, 85) }),
    pig: () => ({ st: 'ready', el: 0, dur: 15, hits: 0, miss: 0, at: -1, left: 0 }),
  },
  // um trecho da maratona: o tempo e o fôlego que sobra (sem fôlego, câimbra: o trecho demora bem mais)
  leg(land, p, b) {
    const [, , , cost, sec] = MG_PACE[p], L = MG_LAND[land];
    let c = cost > 0 ? cost * L[2] : cost, t = sec * L[3];
    if (b - c < 0) { t += 40; b = 0; } else b = Math.min(100, b - c);
    if (land === 'fonte') b = Math.min(100, b + 20);
    return { t: Math.round(t), b: Math.round(b), cramp: t > sec * L[3] };
  },
  score: {
    bell: M => M.r.reduce((a, x) => a + (x > 0 ? U.clamp(Math.round(34 * (750 - x) / 520), 0, 34) : 0), 0),
    marathon: M => M.safe > M.best ? 35 + 65 * (M.safe - M.time) / (M.safe - M.best) : 70,
    balance: M => (M.t / M.dur) * 60 + (M.zone / M.dur) * 40,
    memory: M => M.done * 15 + (M.done >= 6 ? 10 : M.inp * 2),
    cups: M => M.res.reduce((a, r) => a + r.pts, 0),
    pig: M => M.hits * 8 - M.miss * 3,
  },

  // ---------------------------------------------------------------- as janelas
  html: {
    bell(M) {
      const pts = Math.min(100, this.score.bell(M)), left = 3 - M.r.length;
      const big = M.st === 'wait' ? 'Espere o sino...' : M.st === 'ring' ? 'AGORA!' : left ? 'Pronto?' : 'Fim das rodadas';
      return `<p class="dt-desc">Quando o sino tocar, saque a espada (botão ou Espaço) o mais rápido que puder. Quem sacar antes do sino perde a rodada. ${left} rodada(s).</p>
        <div class="mg-bell ${M.st}"><i class="mg-bic">${MG_BELL}</i><b>${big}</b></div>
        <div class="arch-shots">${M.r.map(x => `<span class="${x > 0 && x < 380 ? 'ok' : x < 0 || x > 620 ? 'bad' : ''}">${x === -1 ? 'adiantou' : x === -2 ? 'demorou' : `${x} ms`}</span>`).join('')}</div><p><b>${pts}</b> de 100 pontos</p>
        <div class="act-row">${!left ? '<button class="primary" data-act="mg" data-k="end">Terminar</button>' : M.st === 'ready' ? '<button class="primary" data-act="mg" data-k="go">🔔 Começar a rodada</button>' : '<button class="primary mg-big" data-act="mg" data-k="hit">⚔️ Sacar!</button>'}</div>`;
    },
    marathon(M) {
      const done = M.at >= M.stages.length, fmt = s => `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s`;
      const track = M.stages.map((k, i) => { const L = MG_LAND[k]; return `<div class="mg-leg ${i < M.at ? 'done' : i === M.at ? 'cur' : ''}"><span>${L[0]}</span><small>${L[1]}</small></div>`; }).join('');
      const land = !done && MG_LAND[M.stages[M.at]];
      const paces = done ? '' : MG_PACE.map(([, ic, nm, cost, sec], i) => {
        const r = this.leg(M.stages[M.at], i, M.breath);
        return `<button class="${i === 1 ? 'primary' : ''} mg-pace" data-act="mg" data-k="pace" data-n="${i}"><b>${ic} ${nm}</b><small>${r.t} s · ${cost < 0 ? `+${-cost}` : `−${Math.round(cost * land[2])}`} fôlego${r.cramp ? ' · câimbra!' : ''}</small></button>`;
      }).join('');
      return `<p class="dt-desc">Leve a mensagem pelos seis trechos no menor tempo. Correr gasta fôlego; subida gasta mais, descida menos; a fonte devolve fôlego. Sem fôlego, dá câimbra e o trecho demora muito mais.</p>
        <div class="mg-legs">${track}</div>
        <div class="mg-mrow"><span>Fôlego</span><i class="mg-br"><i style="width:${M.breath}%"></i></i><b>${M.breath}</b><span>Tempo: <b>${fmt(M.time)}</b></span></div>
        <div class="mg-log">${M.log.slice(-3).map(l => `<small>${l}</small>`).join('')}</div>
        ${done ? `<p>Chegada! Tempo final <b>${fmt(M.time)}</b> (o melhor possível neste percurso: ${fmt(M.best)}) · <b>${U.clamp(Math.round(this.score.marathon(M)), 0, 100)}</b> pontos</p><div class="act-row"><button class="primary" data-act="mg" data-k="end">Terminar</button></div>`
          : `<p class="mg-now">Trecho ${M.at + 1} de 6: <b>${land[0]} ${land[1]}</b> — escolha o passo (teclas 1 a 4)</p><div class="act-row mg-paces">${paces}</div>`}`;
    },
    balance(M) {
      const over = M.st === 'fell' || M.st === 'over';
      return `<p class="dt-desc">Atravesse o rio em cima do tronco por ${M.dur} segundos. O vento empurra: corrija com ◀ ▶ (ou segure A e D, ou as setas). Ficar no meio vale mais; se chegar na ponta, você cai na água.</p>
        <div class="mg-log2"><i class="mg-zone"></i><i class="mg-man" style="left:${50 + M.x * 50}%"></i><span class="mg-wind">${M.w < -0.2 ? '◀ vento' : M.w > 0.2 ? 'vento ▶' : ''}</span></div>
        <p><span class="mg-tt">${M.st === 'ready' ? `${M.dur} s` : `${Math.max(0, M.dur - M.t).toFixed(1)} s`}</span> · no meio: <b class="mg-tz">${M.zone.toFixed(1)} s</b></p>
        ${over ? `<p>${M.st === 'fell' ? `💦 Você caiu no rio depois de ${M.t.toFixed(1)} s.` : '🏁 Você chegou ao outro lado!'} <b>${U.clamp(Math.round(this.score.balance(M)), 0, 100)}</b> pontos</p><div class="act-row"><button class="primary" data-act="mg" data-k="end">Terminar</button></div>`
          : M.st === 'ready' ? '<div class="act-row"><button class="primary" data-act="mg" data-k="go">🪵 Subir no tronco</button></div>'
          : '<div class="act-row mg-lr"><button data-act="mg" data-k="push" data-n="-1">◀</button><button data-act="mg" data-k="push" data-n="1">▶</button></div>'}`;
    },
    memory(M) {
      const len = M.seq.length || 3;
      const ban = MG_BANNERS.map(([c, nm], i) => `<button class="mg-ban" data-act="mg" data-k="ban" data-n="${i}" style="--c:${c}" title="${nm}" ${M.st === 'input' ? '' : 'disabled'}><i></i><small>${i + 1}</small></button>`).join('');
      const msg = M.st === 'show' ? 'Os arautos erguem os estandartes: guarde a ordem...' : M.st === 'input' ? `Sua vez: repita a ordem (${M.inp} de ${len}) — clique ou use as teclas 1 a 4` : M.st === 'over' ? (M.done >= 6 ? '🏆 Você repetiu todas as ordens!' : `❌ Errou a ordem de ${len} estandartes.`) : `Rodada ${M.done + 1} de 6: uma ordem de ${M.done + 3} estandartes`;
      return `<p class="dt-desc">Os arautos erguem os estandartes um de cada vez. Depois, repita a mesma ordem. Cada rodada tem um estandarte a mais (de 3 até 8).</p>
        <div class="mg-bans">${ban}</div><p class="mg-now">${msg}</p><p>Rodadas certas: <b>${M.done}</b> de 6 · <b>${Math.min(100, this.score.memory(M))}</b> pontos</p>
        <div class="act-row">${M.st === 'over' ? '<button class="primary" data-act="mg" data-k="end">Terminar</button>' : M.st === 'ready' ? '<button class="primary" data-act="mg" data-k="go">🚩 Ver os estandartes</button>' : ''}</div>`;
    },
    cups(M) {
      const left = 3 - M.res.length;
      return `<p class="dt-desc">Sirva o vinho e pare quando chegar na linha dourada. O vinho cai cada vez mais rápido; passar da borda derrama tudo. ${left} taça(s).</p>
        <div class="mg-cupw"><div class="mg-cup"><i class="mg-wine" style="height:${Math.min(100, M.lvl)}%"></i><i class="mg-line" style="bottom:${M.target}%"></i></div></div>
        <div class="arch-shots">${M.res.map(r => `<span class="${r.pts >= 28 ? 'ok' : r.pts <= 10 ? 'bad' : ''}">🍷 ${r.spill ? 'derramou' : `${r.diff > 0 ? '+' : ''}${r.diff}%`}</span>`).join('')}</div><p><b>${Math.round(this.score.cups(M))}</b> de 100 pontos</p>
        <div class="act-row">${!left ? '<button class="primary" data-act="mg" data-k="end">Terminar</button>' : M.st === 'pour' ? '<button class="primary mg-big" data-act="mg" data-k="stop">✋ Parar</button>' : '<button class="primary" data-act="mg" data-k="go">🍷 Servir</button>'}</div>`;
    },
    pig(M) {
      const bales = Array.from({ length: 9 }, (_, i) => `<button class="mg-bale ${i === M.at ? 'pig' : ''}" data-act="mg" data-k="grab" data-n="${i}" ${M.st === 'run' ? '' : 'disabled'}><i></i><small>${i + 1}</small></button>`).join('');
      return `<p class="dt-desc">O leitão ensebado aparece entre os fardos de feno e foge logo. Clique nele (ou aperte o número do fardo) antes que fuja. Agarrar o fardo vazio faz você escorregar.</p>
        <div class="mg-bales">${bales}</div>
        <p><span class="mg-tt">${M.st === 'ready' ? `${M.dur} s` : `${Math.max(0, M.dur - M.el).toFixed(1)} s`}</span> · pegou <b class="mg-hits">${M.hits}</b> · escorregou <b class="mg-miss">${M.miss}</b></p>
        <div class="act-row">${M.st === 'over' ? `<b>${U.clamp(this.score.pig(M), 0, 100)} pontos</b><button class="primary" data-act="mg" data-k="end">Terminar</button>` : M.st === 'ready' ? '<button class="primary" data-act="mg" data-k="go">🐖 Soltar o leitão</button>' : ''}</div>`;
    },
  },

  // ---------------------------------------------------------------- os botões
  acts: {
    bell: {
      go(M) {
        if (M.st !== 'ready' || M.r.length >= 3) return;
        M.st = 'wait'; const n = M.r.length; this.show();
        this.later(M, U.rint(1200, 3400), () => {
          if (M.st !== 'wait' || M.r.length !== n) return;
          M.st = 'ring'; this.show(); M.tRing = performance.now(); Sound.play('bell');
          this.later(M, 1300, () => { if (M.st === 'ring' && M.r.length === n) { M.r.push(-2); M.st = 'ready'; this.show(); } });
        });
      },
      hit(M) {
        if (M.st === 'ready') return this.acts.bell.go.call(this, M);
        if (M.st === 'wait') { M.r.push(-1); M.st = 'ready'; Sound.play('block'); }
        else if (M.st === 'ring') { M.r.push(Math.round(performance.now() - M.tRing)); M.st = 'ready'; Sound.play('hit', { vol: 0.5 }); }
        this.show();
      },
      end(M) { const p = this.score.bell(M), ok = M.r.filter(x => x > 0); this.end(p, `Reflexo do sino: ${ok.length ? `o saque mais rápido foi de ${Math.min(...ok)} ms` : 'nenhum saque na hora certa'}`, p >= 60); },
    },
    marathon: {
      pace(M, p) {
        if (M.at >= M.stages.length || !MG_PACE[p]) return;
        const land = M.stages[M.at], r = this.leg(land, p, M.breath);
        M.time += r.t; M.breath = r.b;
        M.log.push(`Trecho ${M.at + 1} (${MG_LAND[land][1]}): ${MG_PACE[p][2].toLowerCase()} · ${r.t} s${r.cramp ? ' · câimbra!' : ''}${land === 'fonte' ? ' · bebeu na fonte' : ''}`);
        M.at++; Sound.play(r.cramp ? 'hurt' : 'step', { vol: 0.4 });
        this.show();
      },
      end(M) { const p = this.score.marathon(M); this.end(p, `Maratona do mensageiro em ${Math.floor(M.time / 60)}min ${M.time % 60}s`, p >= 60); },
    },
    balance: {
      go(M) { if (M.st !== 'ready') return; M.st = 'run'; M.w = U.rnd(-0.6, 0.6); this.show(); },
      push(M, n) { if (M.st === 'run') M.v += n * 0.32; },
      end(M) { const p = this.score.balance(M); this.end(p, M.st === 'fell' ? `Você caiu do tronco depois de ${M.t.toFixed(1)} s` : 'Você atravessou o rio no tronco', p >= 60); },
    },
    memory: {
      go(M) {
        if (M.st !== 'ready') return;
        while (M.seq.length < M.done + 3) M.seq.push(U.rint(0, 3));
        M.st = 'show'; M.inp = 0; this.show();
        const gap = Math.max(420, 700 - M.done * 45);
        M.seq.forEach((b, i) => {
          this.later(M, 500 + i * gap, () => this.flash(b, gap * 0.65));
        });
        this.later(M, 500 + M.seq.length * gap, () => { M.st = 'input'; this.show(); });
      },
      ban(M, n) {
        if (M.st !== 'input' || !(n >= 0 && n < 4)) return;
        this.flash(n, 220);
        if (M.seq[M.inp] !== n) { M.st = 'over'; Sound.play('block'); this.show(); return; }
        M.inp++; Sound.play('pickup', { vol: 0.5 });
        if (M.inp < M.seq.length) { const t = this.el('.mg-now'); if (t) t.textContent = `Sua vez: repita a ordem (${M.inp} de ${M.seq.length}) — clique ou use as teclas 1 a 4`; return; }
        M.done++; M.inp = 0;
        if (M.done >= 6) { M.st = 'over'; Sound.play('levelup'); this.show(); return; }
        M.st = 'ready'; this.show();
        this.later(M, 700, () => this.acts.memory.go.call(this, M));
      },
      end(M) { const p = this.score.memory(M); this.end(p, `Memória dos arautos: ${M.done} de 6 ordens certas`, p >= 60); },
    },
    cups: {
      // a linha nova aparece um instante antes de o vinho começar a cair
      go(M) { if (M.st === 'pour' || M.res.length >= 3) return; if (M.res.length) M.target = U.rint(55, 85); M.st = 'pour'; M.lvl = 0; M.el = -0.6; this.show(); },
      stop(M) {
        if (M.st !== 'pour') return;
        const diff = Math.round(M.lvl - M.target), pts = Math.max(0, Math.round(34 - (diff > 0 ? diff * 2.6 : -diff * 1.6)));
        M.res.push({ diff, pts }); M.st = 'ready'; Sound.play(pts >= 28 ? 'coin' : 'ui');
        this.show();
      },
      end(M) { const p = this.score.cups(M); this.end(p, `Taças do banquete: ${M.res.filter(r => r.pts >= 28).length} taça(s) na linha`, p >= 60); },
    },
    pig: {
      go(M) { if (M.st !== 'ready') return; M.st = 'run'; M.at = -1; M.left = 0.3; this.show(); },
      grab(M, n) {
        if (M.st !== 'run' || !(n >= 0 && n < 9)) return;
        if (n === M.at) { M.hits++; M.at = -1; M.left = 0.18; Sound.play('pig'); }
        else { M.miss++; Sound.play('swing', { vol: 0.4 }); }
        this.pigDraw(M);
      },
      end(M) { const p = this.score.pig(M); this.end(p, `Pega do leitão: ${M.hits} leitão(ões) agarrado(s)`, p >= 60); },
    },
  },
  // um estandarte se ergue (a classe some sozinha)
  flash(n, ms) {
    const b = this.el(`.mg-ban[data-n="${n}"]`); if (!b) return;
    b.classList.add('up'); setTimeout(() => b.classList.remove('up'), ms);
  },
  pigDraw(M) {
    const p = UI.panel; if (!p) return;
    p.querySelectorAll('.mg-bale').forEach((b, i) => b.classList.toggle('pig', i === M.at));
    const h = p.querySelector('.mg-hits'), m = p.querySelector('.mg-miss'), t = p.querySelector('.mg-tt');
    if (h) h.textContent = M.hits; if (m) m.textContent = M.miss; if (t) t.textContent = `${Math.max(0, M.dur - M.el).toFixed(1)} s`;
  },

  // ---------------------------------------------------------------- os laços das provas com tempo
  tick: {
    balance(M, dt) {
      if (M.st !== 'run') return false;
      const k = G.keys, L = k.KeyA || k.ArrowLeft, R = k.KeyD || k.ArrowRight;
      M.t += dt;
      M.w = U.clamp(M.w + U.rnd(-1, 1) * dt * 1.8, -1.2, 1.2);
      M.v += (M.x * (1.4 + M.t * 0.08) + M.w * 0.9) * dt + ((R ? 1 : 0) - (L ? 1 : 0)) * 2.6 * dt;
      M.v *= 1 - 0.6 * dt; M.x += M.v * dt;
      if (Math.abs(M.x) < 0.3) M.zone += dt;
      if (Math.abs(M.x) >= 1) { M.x = Math.sign(M.x); M.st = 'fell'; Sound.play('splash'); this.show(); return false; }
      if (M.t >= M.dur) { M.t = M.dur; M.st = 'over'; Sound.play('levelup'); this.show(); return false; }
      const man = this.el('.mg-man'), tt = this.el('.mg-tt'), tz = this.el('.mg-tz'), w = this.el('.mg-wind');
      if (man) man.style.left = (50 + M.x * 50) + '%';
      if (tt) tt.textContent = `${Math.max(0, M.dur - M.t).toFixed(1)} s`;
      if (tz) tz.textContent = `${M.zone.toFixed(1)} s`;
      if (w) w.textContent = M.w < -0.2 ? '◀ vento' : M.w > 0.2 ? 'vento ▶' : '';
    },
    cups(M, dt) {
      if (M.st !== 'pour') return false;
      M.el += dt; M.lvl = M.el > 0 ? 18 * M.el + 9 * M.el * M.el : 0;
      if (M.lvl >= 100) { M.lvl = 100; M.res.push({ diff: 100 - M.target, pts: 0, spill: true }); M.st = 'ready'; Sound.play('splash'); this.show(); return false; }
      const w = this.el('.mg-wine'); if (w) w.style.height = M.lvl + '%';
    },
    pig(M, dt) {
      if (M.st !== 'run') return false;
      M.el += dt; M.left -= dt;
      if (M.el >= M.dur) { M.st = 'over'; M.at = -1; Sound.play('horn'); this.show(); return false; }
      if (M.left <= 0) {
        if (M.at >= 0) { M.at = -1; M.left = 0.15; } // fugiu: um instante sem leitão
        else { let n; do n = U.rint(0, 8); while (n === M.last9); M.at = M.last9 = n; M.left = Math.max(0.52, 0.95 - M.hits * 0.03); }
      }
      this.pigDraw(M);
    },
  },
};

{
  UI.showMini = function () { Provas.show(); };
  const a0 = UI.act.bind(UI);
  UI.act = function (a, d) { if (a === 'mg') { Provas.act({ k: d.k, n: d.n !== undefined ? +d.n : undefined }); return; } return a0(a, d); };
  // durante a travessia do tronco, as teclas de andar são do equilíbrio (o herói não sai andando)
  const up0 = Game.updatePlayer.bind(Game);
  Game.updatePlayer = function (dt) {
    if (!(G.mg && G.mg.ev === 'balance' && Provas.on())) return up0(dt);
    const k = G.keys, keep = {};
    for (const c of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) { keep[c] = k[c]; k[c] = false; }
    try { return up0(dt); } finally { Object.assign(k, keep); }
  };
}
