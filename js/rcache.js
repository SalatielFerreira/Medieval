'use strict';
// Construções desenhadas uma vez e copiadas depois. Antes, cada prédio na tela era refeito forma por forma 60 vezes por
// segundo (o maior gasto do jogo depois das pessoas). Agora cada um vira uma figura pronta, na resolução da tela:
// - os prédios parados são copiados (e refeitos a cada 2 segundos, para mudanças como portão fechado, obra andando ou
//   dano aparecerem logo) — cada um no seu tempo (com um sorteio, para não vencerem todos juntos), só enquanto sobra
//   tempo no quadro e na mesma tela (sem criar outra): numa cidade cheia, era o que travava a tela de tempos em tempos;
// - cada figura é recortada no tamanho do que tem desenhado (a folga para telhados e bandeiras é quase toda vazia): um
//   trecho de muro é copiado como um quadradinho, não como uma imagem dez vezes maior (o recorte é medido uma vez por
//   tipo e aparência, não para cada prédio);
// - andando pelo mapa, os prédios que aparecem são montados poucos por quadro: os outros são desenhados direto até
//   chegar a vez deles (antes, entrar numa área nova montava todos de uma vez e a tela parava);
// - toda construção é estática: é desenhada sempre no mesmo instante (fogo, fumaça, bandeiras, água, peixes e pássaros
//   dos prédios ficam parados), e por isso nenhuma precisa ser refeita o tempo todo;
// - prévias de construção (meio transparentes) e qualquer coisa que não seja um prédio do mundo são desenhadas ao vivo.
const RCACHE_PAD = { l: 64, r: 64, t: 128, b: 48 }; // folga: telhados, torres e bandeiras passam do quadrado do prédio
const RCACHE_TTL = 2;                               // segundos até refazer a figura de um prédio parado
const RCACHE_ANIM = 0.1;                            // (sem uso: as construções não se mexem mais)
const RCACHE_STILL = 0.5;                           // o instante em que toda construção é desenhada (fica parada nele)
const RCache = {
  map: new WeakMap(),   // prédio → { key, cv, res, born } ou { live: true, key }
  on: true,
  stats: { hit: 0, draw: 0, live: 0 },
  budget: { start: 0, used: 0, ms: 4 },   // tempo por quadro para montar e refazer figuras
  boxes: new Map(),                       // aparência (sem a posição) → o retângulo com desenho
  anySeason: new Map(),                   // aparência sem a estação → a chave de um recorte medido (de qualquer estação)
  res(ctx) { const tf = ctx.getTransform(); return Math.max(1, Math.min(4, Math.round(Math.hypot(tf.a, tf.b) * 2) / 2)); },
  // o que, se mudar, pede uma figura nova na hora
  key(s, res) { return [res, s.type, s.w, s.h, s.x, s.y, s.owner, s.progress, s.ruined, s.ruin, s.gateClosed, s.gateBroken, s.blocks, s.level, s.lv, G.season, World.season].join('|'); },
  render(draw, s, w, h, res, time, into) {
    const W = Math.ceil(w * res), H = Math.ceil(h * res);
    const cv = into || document.createElement('canvas');
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.imageSmoothingEnabled = false; g.scale(res, res);
    draw(g, s, RCACHE_PAD.l, RCACHE_PAD.t, time);
    return cv;
  },
  same(a, b) {
    const da = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, db = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) + Math.abs(da[i + 3] - db[i + 3]) > 6) return false;
    return true;
  },
  // o retângulo que tem desenho (nas duas figuras), com uma folga de 3 pontos
  box(a, b) {
    const W = a.width, H = a.height, da = a.getContext('2d').getImageData(0, 0, W, H).data, db = b && b !== a ? b.getContext('2d').getImageData(0, 0, W, H).data : da;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0, i = y * W * 4 + 3; x < W; x++, i += 4) if (da[i] || db[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { x: 0, y: 0, w: 1, h: 1 };
    x0 = Math.max(0, x0 - 6); y0 = Math.max(0, y0 - 6); x1 = Math.min(W - 1, x1 + 6); y1 = Math.min(H - 1, y1 + 6);
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  },
  // o recorte medido sempre na escala 1 (numa tela pequena, até 16 vezes menos pontos para ler que no zoom maior; o
  // castelo de perto chegava a 1400×1600 pontos e a leitura travava a tela por 100–250 ms) e só ampliado para o zoom
  boxes1: new Map(),
  measure(draw, s, w, h, time, res, key1, full) {
    let b1 = this.boxes1.get(key1);
    if (!b1) {
      if (!this.meas) { this.meas = document.createElement('canvas'); this.meas.getContext('2d', { willReadFrequently: true }); }
      this.meas = this.render(draw, s, w, h, 1, time, this.meas);
      b1 = this.box(this.meas); this.boxes1.set(key1, b1);
    }
    const W = full.width, H = full.height, x = Math.max(0, Math.floor((b1.x - 1) * res)), y = Math.max(0, Math.floor((b1.y - 1) * res));
    return { x, y, w: Math.max(1, Math.min(W - x, Math.ceil((b1.w + 2) * res))), h: Math.max(1, Math.min(H - y, Math.ceil((b1.h + 2) * res))) };
  },
  // copia só o retângulo com desenho para a figura guardada (reaproveita a tela, se já for desse tamanho)
  crop(src, bx, into) {
    const cv = into && into.width === bx.w && into.height === bx.h ? into : document.createElement('canvas');
    if (cv !== into) { cv.width = bx.w; cv.height = bx.h; }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bx.w, bx.h); g.drawImage(src, bx.x, bx.y, bx.w, bx.h, 0, 0, bx.w, bx.h);
    return cv;
  },
  wrap(draw) {
    return (ctx, s, X, Y, time) => {
      // só prédios de verdade do mundo, desenhados opacos e fora das salas
      if (!this.on || !s || s.id === undefined || World.structs[s.id] !== s || ctx.globalAlpha !== 1 || G.place || G.dungeon) return draw(ctx, s, X, Y, time);
      // trechos de muro são poucos retângulos: desenhados direto, emendam sem fresta (a cópia recortada no tamanho do
      // quadrado deixava ver o chão entre um trecho e outro em alguns zooms)
      if (s.w === 1 && s.h === 1 && World.wallAt(s.x, s.y)) return draw(ctx, s, X, Y, time);
      time = RCACHE_STILL; // construção parada: sempre o mesmo instante
      const res = this.res(ctx), key = this.key(s, res), now = G.realTime || 0;
      let c = this.map.get(s);
      const ttl = c && c.live ? RCACHE_ANIM : (c && c.ttl) || RCACHE_TTL;
      const B = this.budget, t0 = performance.now();
      if (t0 - B.start > 8) { B.start = t0; B.used = 0; } // um quadro novo: o orçamento recomeça
      // aparência nova: na hora; figura que só envelheceu (ou animada): se sobrar tempo neste quadro
      const fresh = !c || c.key !== key;
      // sem tempo neste quadro para montar a figura nova: a antiga (se houver) ou o desenho direto, e fica para depois
      if (fresh && B.used >= B.ms) { if (!c) { draw(ctx, s, X, Y, time); B.used += performance.now() - t0; return; } }
      else if (fresh) {
        const w = s.w * TILE + RCACHE_PAD.l + RCACHE_PAD.r, h = s.h * TILE + RCACHE_PAD.t + RCACHE_PAD.b;
        if (fresh) {
          // monta na tela de rascunho e guarda só o retângulo com desenho (medido uma vez por tipo e aparência)
          // a tela de rascunho fica no processador (ler os pixels dela para medir o recorte é rápido; numa tela da placa
          // de vídeo, a leitura chegava a 230 ms e travava a tela)
          if (!this.scratch) { this.scratch = document.createElement('canvas'); this.scratch.getContext('2d', { willReadFrequently: true }); }
          this.scratch = this.render(draw, s, w, h, res, time, this.scratch);
          const bk0 = [res, s.type, s.w, s.h, s.level, s.lv, s.progress, s.ruined, s.ruin, s.gateClosed, s.gateBroken, s.blocks].join('|'), bk = bk0 + '|' + G.season + '|' + World.season;
          let bx = this.boxes.get(bk);
          // estação nova: medir o recorte de cada tipo de prédio lendo os pixels travava a troca de estação. A neve e as
          // folhas mudam pouco o contorno: vale o recorte de outra estação com mais folga (os de antes nunca são cortados)
          if (!bx) { const o = this.boxes.get(this.anySeason.get(bk0)); if (o) { const W = this.scratch.width, H = this.scratch.height, x = Math.max(0, o.x - 10), y = Math.max(0, o.y - 10); bx = { x, y, w: Math.min(W - x, o.w + 20), h: Math.min(H - y, o.h + 20), wide: true }; this.boxes.set(bk, bx); } }
          if (!bx) { bx = this.measure(draw, s, w, h, time, res, bk.replace(/^[^|]*\|/, ''), this.scratch); if (this.boxes.size > 3000) { this.boxes.clear(); this.anySeason.clear(); this.boxes1.clear(); } this.boxes.set(bk, bx); this.anySeason.set(bk0, bk); }
          c = { key, cv: this.crop(this.scratch, bx, c && c.cv), bx, res, born: now, live: false, ttl: RCACHE_TTL + Math.random() * 2 }; this.map.set(s, c); this.stats.draw++;
        }
        B.used += performance.now() - t0;
      } else {
        this.stats.hit++;
        // figura que só envelheceu: é refeita no tempo livre entre os quadros (antes, no meio do quadro: numa cidade, a
        // cada poucos segundos um prédio grande pesava no passo)
        if (now - c.born > ttl && !c.q && typeof Idle !== 'undefined') {
          const cc = c; cc.q = true;
          Idle.add(() => {
            cc.q = false;
            if (World.structs[s.id] !== s || this.map.get(s) !== cc || G.place || G.dungeon) return true;
            const w = s.w * TILE + RCACHE_PAD.l + RCACHE_PAD.r, h = s.h * TILE + RCACHE_PAD.t + RCACHE_PAD.b;
            this.scratch = this.render(draw, s, w, h, cc.res, RCACHE_STILL, this.scratch);
            cc.cv = this.crop(this.scratch, cc.bx, cc.cv); cc.born = G.realTime || 0; this.stats.draw++;
            return true;
          });
        }
      }
      ctx.drawImage(c.cv, Math.round(X) - RCACHE_PAD.l + c.bx.x / c.res, Math.round(Y) - RCACHE_PAD.t + c.bx.y / c.res, c.cv.width / c.res, c.cv.height / c.res);
    };
  },
};
World.drawStruct = RCache.wrap(World.drawStruct.bind(World));

// ---------------------------------------------------------------- cavalos: os quadros do passo ficam prontos
// O desenho do cavalo só depende da cor, do lado, da carroça e da fase do passo: 16 quadros no galope (o ciclo inteiro das
// patas, da cauda e da cabeça) e 12 parado, guardados na resolução da tela.
{
  const HC = new Map(), BOX = { l: 64, r: 44, t: 60, b: 14 }, TAU = Math.PI * 2;
  const dh0 = drawHorse;
  // eslint-disable-next-line no-global-assign
  drawHorse = function (ctx, x, y, dir, anim, moving, col, cart) {
    if (!RCache.on || ctx.globalAlpha !== 1) return dh0(ctx, x, y, dir, anim, moving, col, cart);
    const per = moving ? TAU / 3 : TAU * 2, n = moving ? 16 : 12;
    const f = ((Math.floor((anim || 0) / per * n) % n) + n) % n, a = (f + 0.5) / n * per;
    const res = RCache.res(ctx), d = dir < 0 ? -1 : 1, key = [res, d, f, moving ? 1 : 0, col, cart ? 1 : 0].join('|');
    let cv = HC.get(key);
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = Math.ceil((BOX.l + BOX.r) * res); cv.height = Math.ceil((BOX.t + BOX.b) * res);
      const g = cv.getContext('2d'); g.scale(res, res);
      // o desenho original vira o lado sozinho: aqui o ponto de apoio fica no meio, com folga para a carroça atrás
      dh0(g, d > 0 ? BOX.l : BOX.r, BOX.t, d, a, moving, col, cart);
      if (HC.size > 600) HC.delete(HC.keys().next().value);
      HC.set(key, cv);
    }
    ctx.drawImage(cv, Math.round(x) - (d > 0 ? BOX.l : BOX.r), Math.round(y) - BOX.t, cv.width / res, cv.height / res);
  };
}

// ---------------------------------------------------------------- chão: os pedaços do mapa ficam prontos antes
// Pintar um pedaço do chão (16×16 blocos) leva de 5 a 20 ms: andando, cada pedaço novo que entrava na tela era pintado
// dentro do quadro, e o passo dava uma travadinha. Agora os pedaços em volta da vista (dois à frente na direção em que
// você anda) são pintados no tempo livre entre os quadros, duas fileiras de blocos por vez, numa tela à parte; quando
// o pedaço fica pronto ele entra na memória do chão — se nada mudou ali enquanto era pintado — e, quando aparece na
// tela, já está pronto.
const ChunkAhead = {
  job: null, lx: 0, ly: 0, dx: 0, dy: 0,
  // a "assinatura" do pedaço: o que a pintura lê (terreno, nível da estrada, território e construções, com a borda)
  sig(gx, gy) {
    let h = 2166136261 ^ World.season ^ (World.structs.length << 8);
    const x0 = gx * CH - 1, y0 = gy * CH - 1, rl = World.roadLv, tr = World.terr, sg = World.sgrid;
    for (let y = y0; y <= y0 + CH + 1; y++) for (let x = x0; x <= x0 + CH + 1; x++) {
      if (!World.inb(x, y)) continue; const i = World.idx(x, y);
      h = Math.imul(h ^ World.tiles[i], 16777619); h = Math.imul(h ^ (rl ? rl[i] : 0), 16777619); h = Math.imul(h ^ (tr ? tr[i] + 2 : 0), 16777619); h = Math.imul(h ^ (sg ? sg[i] + 2 : 0), 16777619);
    }
    return h;
  },
  // o pedaço que mais falta: perto do meio da vista, puxado para a frente do passo
  pick() {
    const CPX = CH * TILE, z = Game.zoom || 1, cw = Game.canvas.width / z, ch = Game.canvas.height / z;
    const mx = Math.max(0, this.dx) * 2, nx = Math.min(0, this.dx) * 2, my = Math.max(0, this.dy) * 2, ny = Math.min(0, this.dy) * 2;
    const gx0 = Math.floor(G.cam.x / CPX) - 1 + nx, gx1 = Math.floor((G.cam.x + cw) / CPX) + 1 + mx;
    const gy0 = Math.floor(G.cam.y / CPX) - 1 + ny, gy1 = Math.floor((G.cam.y + ch) / CPX) + 1 + my;
    const n = Math.ceil(WORLD_W / CH), m = Math.ceil(WORLD_H / CH), cx = (G.cam.x + cw / 2) / CPX + this.dx * 1.5, cy = (G.cam.y + ch / 2) / CPX + this.dy * 1.5;
    let best = null, bd = Infinity;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      if (gx < 0 || gy < 0 || gx >= n || gy >= m || World.chunks.has(gx + ',' + gy)) continue;
      const d = (gx + 0.5 - cx) ** 2 + (gy + 0.5 - cy) ** 2; if (d < bd) { bd = d; best = [gx, gy]; }
    }
    return best;
  },
  // depois de cada quadro: anota a direção do passo e, se nada está sendo pintado, escolhe o próximo pedaço
  frame() {
    if (G.state !== 'play' || G.place || G.dungeon || World.busy || !World.chunks || !G.cam || !Game.canvas) return;
    const ddx = P.x - this.lx, ddy = P.y - this.ly; this.lx = P.x; this.ly = P.y;
    if (Math.abs(ddx) + Math.abs(ddy) > 0.01) { this.dx = Math.abs(ddx) > 0.3 ? Math.sign(ddx) : 0; this.dy = Math.abs(ddy) > 0.3 ? Math.sign(ddy) : 0; }
    if (this.job || typeof Idle === 'undefined') return;
    const b = this.pick(); if (!b) return;
    const [gx, gy] = b, key = gx + ',' + gy, tiles = World.tiles, sig = this.sig(gx, gy);
    const c = document.createElement('canvas'); c.width = c.height = CH * HALF;
    const g = c.getContext('2d'); let row = 0;
    const job = this.job = () => {
      // o mundo mudou de lugar (caverna, batalha, mundo novo) ou o pedaço já foi pintado no quadro: desiste
      if (World.tiles !== tiles || World.chunks.has(key) || G.place || G.dungeon) { this.job = null; return true; }
      for (let k = 0; k < 2 && row < CH; k++, row++) for (let tx = 0; tx < CH; tx++) World.paintTile(g, gx * CH + tx, gy * CH + row, tx * HALF, row * HALF);
      if (row < CH) return false;
      this.job = null;
      if (this.sig(gx, gy) !== sig) return true; // mudou algo ali enquanto pintava: fica para a próxima vez
      if (World.chunks.size > 220) World.chunks.delete(World.chunks.keys().next().value);
      World.chunks.set(key, c);
      if (World.chunkOld) { World.chunkOld.delete(key); World.chunkOld.set(key, c); if (World.chunkOld.size > 260) World.chunkOld.delete(World.chunkOld.keys().next().value); }
      return true;
    };
    job.min = 3; // (duas fileiras levam de 0,5 a 2,5 ms)
    Idle.add(job, true); // (o chão passa na frente: ele aparece primeiro)
  },
};
{
  const rd0 = Game.render.bind(Game);
  Game.render = function (...a) {
    const r = rd0(...a);
    try { ChunkAhead.frame(); } catch (e) { console.error(e); }
    return r;
  };
}

// ---------------------------------------------------------------- recortes medidos antes de jogar
// Medir o contorno de um prédio é ler os pixels dele. No meio do jogo, com as figuras de gente já guardadas na placa de
// vídeo, a leitura de um prédio cheio delas (a arena com a plateia) chegava a 230 ms de uma vez. Logo depois de carregar
// o mundo, a medida é rápida: o jogo mede uma vez cada aparência de prédio e, jogando, só reaproveita.
RCache.prewarm = function () {
  if (!this.on || !World.structs) return 0;
  const B = this.budget, ms0 = B.ms, cv = document.createElement('canvas'); cv.width = cv.height = 4;
  const g = cv.getContext('2d'), seen = new Set(); let n = 0;
  B.ms = Infinity;
  try {
    for (const s of World.structs) {
      if (!s || s.removed || s.hidden) continue;
      const k = [s.type, s.w, s.h, s.level, s.lv, s.progress, s.ruined, s.ruin, s.gateClosed, s.gateBroken, s.blocks].join('|');
      if (seen.has(k)) continue; seen.add(k);
      try { World.drawStruct(g, s, 0, 0, 0); n++; } catch (e) { /* um prédio que não desenha fora da tela */ }
    }
  } finally { B.ms = ms0; B.used = 0; }
  return n;
};
{
  const ng0 = Game.newGame.bind(Game);
  Game.newGame = async function (...a) { const r = await ng0(...a); try { if (G.state === 'play') RCache.prewarm(); } catch (e) { console.error(e); } return r; };
  const ld0 = Game.load.bind(Game);
  Game.load = async function (...a) { const r = await ld0(...a); try { if (G.state === 'play') RCache.prewarm(); } catch (e) { console.error(e); } return r; };
}
