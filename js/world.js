'use strict';
// Mundo: geração procedural, colisão, recursos e desenho de terreno/construções.

const T = { DEEP: 0, WATER: 1, SAND: 2, GRASS: 3, FOREST: 4, HILL: 5, MOUNT: 6, SNOW: 7, ROAD: 8, BRIDGE: 9, CFLOOR: 10, CWALL: 11, WFLOOR: 12, SFLOOR: 13, IWALL: 14, VOID: 15,
  SWAMP: 16, DESERT: 17, TUNDRA: 18, STEPPE: 19 };
const TINFO = [
  { name: 'Mar Profundo', walk: false, speed: 0,    c: '#1d4e89' },
  { name: 'Água Rasa',    walk: true,  speed: 0.45, c: '#3a7bc8' },
  { name: 'Areia',        walk: true,  speed: 0.9,  c: '#d9c58b' },
  { name: 'Campo',        walk: true,  speed: 1,    c: '#5d9e3f' },
  { name: 'Floresta',     walk: true,  speed: 0.9,  c: '#3f7a2e' },
  { name: 'Colinas',      walk: true,  speed: 0.85, c: '#8a8a5c' },
  { name: 'Montanha',     walk: false, speed: 0,    c: '#6b6b6b' },
  { name: 'Neve',         walk: true,  speed: 0.8,  c: '#e3eaf0' },
  { name: 'Estrada',      walk: true,  speed: 1.25, c: '#a8885a' },
  { name: 'Ponte',        walk: true,  speed: 1.2,  c: '#8b5a2b' },
  { name: 'Chão de Caverna', walk: true, speed: 0.95, c: '#3d362e' },
  { name: 'Rocha da Caverna', walk: false, speed: 0, c: '#1c1815' },
  { name: 'Assoalho', walk: true, speed: 1, c: '#8a5f38' },
  { name: 'Piso de Pedra', walk: true, speed: 1, c: '#7d766c' },
  { name: 'Parede', walk: false, speed: 0, c: '#2a1d14' },
  { name: 'Escuro', walk: false, speed: 0, c: '#0b0806' },
  { name: 'Pântano',      walk: true,  speed: 0.7,  c: '#56693c' },
  { name: 'Deserto',      walk: true,  speed: 0.85, c: '#e0c07c' },
  { name: 'Tundra',       walk: true,  speed: 0.9,  c: '#93a488' },
  { name: 'Estepe',       walk: true,  speed: 1,    c: '#a9a45c' },
];
// terra firme onde os biomas se encontram (nas bordas, as cores se misturam aos poucos)
const LAND_BLEND = [T.GRASS, T.FOREST, T.SAND, T.SNOW, T.HILL, T.SWAMP, T.DESERT, T.TUNDRA, T.STEPPE];
// cores da estação: mistura a cor base do terreno com o tom da estação
function mixHex(a, b, t) { const x = U.hexRgb(a), y = U.hexRgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

// min: nível de ferramenta exigido (0 = mãos, 1 = pedra, 2 = bronze, 3 = ferro, 4 = aço)
// altitude a partir da qual o terreno vira montanha. Versão 2 do terreno = metade das montanhas da versão 1 (0.735).
// Jogos salvos antigos continuam usando o corte antigo, para o mundo deles não mudar.
// Versão 3: mesmo continente, com uma faixa larga de mar aberto em volta (mapa maior, para navegar) e portos.
// Versão 4: sem montanhas (viram colinas e neve, com os minérios) e só 2 vilas por reino no começo.
// Versão 5: sem as ilhas dos cantos; 7 ilhas grandes no mar em volta, deixando livre o caminho do barco.
// Versão 6: ilhas em lugares sorteados (sem padrão), de tamanhos e formatos diferentes, fora de qualquer reino.
// Versão 7: mar mais largo e ilhas maiores, todas fora do alcance dos reinos.
// Versão 8: ilhas ainda maiores, em volta do continente com equilíbrio (uma por setor, com variação).
// Versão 9: mais campo verde — a maior parte das colinas (o terreno marrom) vira campo; ficam só as colinas mais altas.
// Versão 10: as 7 ilhas rodeiam a terra firme em espaços quase iguais (tamanhos continuam diferentes).
// Versão 11: bem menos lagos no meio do continente (ficam os 3 maiores e os rios) e nenhuma colina: o mapa sem montanhas.
// Versão 12: mapa 20% maior e biomas: tundra entre a neve e o campo, estepe e deserto ao sul, pântanos nas baixadas
// úmidas perto de rios e lagos (com recursos e animais próprios); a passagem de um bioma para o outro é gradual.
// Versão 14: cada reino começa com uma vila só (as outras surgem com o tempo, fundadas pelas famílias e pelos reis).
// Versão 15: três continentes no mar aberto (Asgard, Sodoma e Ratanabá) e dez reinos; entre eles só se passa de
// navio. Jogos salvos das versões anteriores não abrem mais.
// Versão 16: os reinos de cada continente bem afastados uns dos outros (espalhados pelo continente, longe do mar
// aberto e do começo); os jogos salvos da versão 15 continuam abrindo com o mapa deles.
// Versão 17: o território dos reinos não tem mais o buraco em volta do começo; a casa inicial (de cada continente)
// fica na terra selvagem, fora de todos os reinos, a mais perto do meio do continente.
const TERRAIN_CUTS = { 1: 0.735, 2: 0.7626, 3: 0.7626, 4: 0.7626, 5: 0.7626, 6: 0.7626, 7: 0.7626, 8: 0.7626, 9: 0.7626, 10: 0.7626, 11: 0.7626, 12: 0.7626, 13: 0.7626, 14: 0.7626, 15: 0.7626, 16: 0.7626, 17: 0.7626 };
const TERRAIN_V = 17, MOUNT_CUT = TERRAIN_CUTS[TERRAIN_V];

// níveis das estradas (Construção → Infraestrutura): quanto mais alto, mais rápido se anda; o custo é por bloco
const ROAD_LV = [null,
  { name: 'Estrada de terra', icon: '🟫', speed: 1.25, cost: {} },
  { name: 'Estrada de cascalho', icon: '🪨', speed: 1.35, cost: { stone: 1 } },
  { name: 'Estrada de pedra', icon: '🧱', speed: 1.45, cost: { stone: 2, clay: 1 } },
  { name: 'Calçada', icon: '🛤️', speed: 1.6, cost: { brick: 1, stone: 1 } },
  { name: 'Estrada Real', icon: '👑', speed: 1.75, cost: { brick: 1, mortar: 1, stone: 1 } },
];

const OBJ = [null,
  /* 1 */ { name: 'Carvalho',          tree: true, blocks: true,  tool: 'axe',  min: 0, hp: 6,  drops: { wood: [3, 5] },                     regrow: 240,  pc: '#3d7a2a' },
  /* 2 */ { name: 'Pinheiro',          tree: true, blocks: true,  tool: 'axe',  min: 0, hp: 6,  drops: { wood: [2, 4], resin: [0, 2] },     regrow: 240,  pc: '#2d5e3a' },
  /* 3 */ { name: 'Rocha',                         blocks: true,  tool: 'pick', min: 0, hp: 8,  drops: { stone: [3, 5] },                    regrow: 400,  pc: '#9a9a9a' },
  /* 4 */ { name: 'Veio de Ferro',                 blocks: true,  tool: 'pick', min: 2, hp: 10, drops: { iron_ore: [2, 4], stone: [0, 1] },  regrow: 600,  pc: '#c27a45' },
  /* 5 */ { name: 'Veio de Ouro',                  blocks: true,  tool: 'pick', min: 3, hp: 12, drops: { gold_ore: [1, 3] },                 regrow: 900,  pc: '#f2c94c' },
  /* 6 */ { name: 'Arbusto de Frutas',             blocks: false, tool: null,   min: 0, hp: 1,  drops: { berries: [2, 4] },                  regrow: 180,  pc: '#5a3c8c' },
  /* 7 */ { name: 'Bétula',            tree: true, blocks: true,  tool: 'axe',  min: 0, hp: 4,  drops: { wood: [2, 3] },                     regrow: 200,  pc: '#9cc06a' },
  /* 8 */ { name: 'Teixo',             tree: true, blocks: true,  tool: 'axe',  min: 1, hp: 8,  drops: { wood: [1, 2], yew_wood: [2, 3] },  regrow: 400,  pc: '#244f2a' },
  /* 9 */ { name: 'Macieira',          tree: true, blocks: true,  tool: 'axe',  min: 0, hp: 5,  drops: { wood: [1, 2], apple: [2, 4] },     regrow: 260,  pc: '#4f8f30' },
  /* 10 */{ name: 'Carvalho Ancião',   tree: true, blocks: true,  tool: 'axe',  min: 3, hp: 16, drops: { hardwood: [4, 6], wood: [3, 5] },  regrow: 1200, pc: '#2a5a24' },
  /* 11 */{ name: 'Coqueiro',          tree: true, blocks: true,  tool: 'axe',  min: 0, hp: 5,  drops: { wood: [1, 2], coconut: [1, 3] },   regrow: 300,  pc: '#5a9a3a' },
  /* 12 */{ name: 'Veio de Carvão',                blocks: true,  tool: 'pick', min: 1, hp: 8,  drops: { coal: [2, 4], stone: [0, 1] },      regrow: 500,  pc: '#2a2a2a' },
  /* 13 */{ name: 'Veio de Cobre',                 blocks: true,  tool: 'pick', min: 1, hp: 9,  drops: { copper_ore: [2, 4] },               regrow: 500,  pc: '#c8743a' },
  /* 14 */{ name: 'Veio de Estanho',               blocks: true,  tool: 'pick', min: 1, hp: 9,  drops: { tin_ore: [2, 3] },                  regrow: 500,  pc: '#b8c4cc' },
  /* 15 */{ name: 'Veio de Prata',                 blocks: true,  tool: 'pick', min: 3, hp: 12, drops: { silver_ore: [1, 3] },               regrow: 900,  pc: '#e8eef5' },
  /* 16 */{ name: 'Cristais de Gema',              blocks: true,  tool: 'pick', min: 4, hp: 14, drops: { gem: [1, 2] },                      regrow: 1500, pc: '#b06cff' },
  /* 17 */{ name: 'Depósito de Argila',            blocks: false, tool: null,   min: 0, hp: 2,  drops: { clay: [2, 4] },                     regrow: 300,  pc: '#b5653a' },
  /* 18 */{ name: 'Linho',                         blocks: false, tool: null,   min: 0, hp: 1,  drops: { fiber: [2, 3] },                    regrow: 150,  pc: '#6a8fd0' },
  /* 19 */{ name: 'Erva Medicinal',                blocks: false, tool: null,   min: 0, hp: 1,  drops: { herb: [1, 2] },                     regrow: 200,  pc: '#7ac070' },
];
// tudo que se coleta no mapa (árvores, arbustos, linho, ervas, argila, rochas e minérios) só volta 1 ano (do calendário) depois
for (const o of OBJ) if (o) o.regrow = YEAR_DAYS * DAY_LEN;

const CH = 16; // tiles por chunk
const CHUNK_BUDGET = 4; // ms por quadro para repintar pedaços do chão que já têm uma versão antiga na tela
const HALF = TILE / 2; // resolução interna (pixel art 2x)

const World = {
  idx(x, y) { return y * WORLD_W + x; },
  inb(x, y) { return x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H; },
  tile(x, y) { return this.inb(x, y) ? this.tiles[y * WORLD_W + x] : T.DEEP; },

  // ---------------------------------------------------------------- geração
  generate(seed) {
    const N = WORLD_W * WORLD_H;
    const rng = U.mulberry32(seed);
    this.seed = seed;
    this.tiles = new Uint8Array(N);
    this.obj = new Uint8Array(N);
    this.objHp = new Uint8Array(N);
    this.terr = new Int8Array(N).fill(-1);
    this.sgrid = new Int16Array(N).fill(-1);
    this.elev = new Float32Array(N);
    this.structs = []; this.regrow = []; this.chunks = new Map(); this.shakes = new Map();
    this.villages = []; this.capitals = []; this.camps = [];

    const nE = U.makeNoise(seed), nM = U.makeNoise(seed ^ 0x5bd1), nD = U.makeNoise(seed ^ 0x2c3a);

    // versão 15: três ilhas grandes no mar aberto (a elevação vem de isleElev; sem as ilhas pequenas)
    const V15 = (this.terrainV || 0) >= 15;
    this.isles = null; this.isleOf = null;
    if (V15) this.isleElev(seed);
    // elevação bruta: continente que ocupa quase todo o mapa, caindo para o mar só nas bordas
    const PAD = WORLD_PAD, IN = WORLD_W - PAD * 2;
    if (!V15) for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const nx = (x - PAD) / IN - 0.5, ny = (y - PAD) / IN - 0.5;
      const d = Math.sqrt(nx * nx + ny * ny) * 2 * 0.55 + Math.max(Math.abs(nx), Math.abs(ny)) * 2 * 0.45;
      this.elev[y * WORLD_W + x] = (U.fbm(nE, (x - PAD) / 24, (y - PAD) / 24, 5) - 0.5) * 1.25 + 0.56 - Math.pow(d, 6) * 0.8;
    }
    // nível do mar por percentil (medido só no quadrado do continente): garante ~74% de terra ali
    const inner = []; if (!V15) for (let y = PAD; y < WORLD_H - PAD; y++) for (let x = PAD; x < WORLD_W - PAD; x++) inner.push(this.elev[y * WORLD_W + x]);
    const sorted = Float32Array.from(inner).sort(), NI = sorted.length;
    const pc = p => sorted[Math.floor(NI * p)];
    const knots = [[sorted[0] - 1e-6, 0], [pc(0.2), 0.27], [pc(0.26), 0.33], [pc(0.29), 0.36], [pc(0.8), 0.635], [pc(0.91), 0.735], [sorted[NI - 1] + 1e-6, 0.9]];
    const remap = v => {
      for (let k = 1; k < knots.length; k++) if (v <= knots[k][0]) {
        const [a, ea] = knots[k - 1], [b, eb] = knots[k];
        return ea + (v - a) / (b - a) * (eb - ea);
      }
      return 0.9;
    };
    if (!V15) for (let i = 0; i < N; i++) this.elev[i] = Math.max(0, remap(this.elev[i]));
    // ilhas no mar aberto, longe de qualquer costa: só alcançáveis de barco
    const openSea = (cx, cy, r) => {
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++)
        if (!this.inb(x, y) || this.elev[this.idx(x, y)] >= 0.29) return false;
      return true;
    };
    this.islands = [];
    if (V15) { /* as três ilhas grandes já estão na elevação */ }
    else if ((this.terrainV || 0) >= 10) {
      // anel: 7 ilhas em ângulos iguais em volta da terra firme, todas com a mesma folga até a costa;
      // as ilhas maiores vão para os setores com mais mar (assim ninguém precisa sair do lugar)
      const ir = U.mulberry32(seed ^ 0x7c15), cx = WORLD_W / 2, cy = WORLD_H / 2, a0 = ir() * Math.PI * 2, slot = Math.PI * 2 / 7;
      const spot = (a, r) => { for (let dist = 150; dist < WORLD_W; dist += 2) { const x = Math.round(cx + Math.cos(a) * dist), y = Math.round(cy + Math.sin(a) * dist);
        if (x < r + 10 || y < r + 10 || x > WORLD_W - r - 11 || y > WORLD_H - r - 11) return null; if (openSea(x, y, r + 24)) return { x, y }; } return null; };
      const angs = Array.from({ length: 7 }, (_, k) => a0 + k * slot + (ir() - 0.5) * slot * 0.06);
      const room = angs.map(a => { let r = 36; while (r > 10 && !spot(a, r)) r -= 2; return r; });
      const sizes = [18, 20, 22, 24, 27, 30, 33];
      const order = angs.map((a, k) => k).sort((p, q) => room[q] - room[p]);
      const given = []; order.forEach((k, j) => { given[k] = Math.min(sizes[sizes.length - 1 - j], room[k]); });
      angs.forEach((a, k) => { const r = given[k], p = spot(a, r); if (p) this.islands.push({ x: p.x, y: p.y, r, ratio: 0.62 + ir() * 0.3, ang: ir() * Math.PI }); });
      this.islands.sort((a, b) => b.r - a.r);
    } else if ((this.terrainV || 0) >= 8) {
      // equilíbrio: o mar em volta é dividido em 7 setores, uma ilha em cada; dentro do setor o ângulo, a distância
      // da costa, o tamanho e o formato variam (fica espalhado, mas sem buracos nem amontoados)
      const ir = U.mulberry32(seed ^ 0x9e37), cx = WORLD_W / 2, cy = WORLD_H / 2, a0 = ir() * Math.PI * 2;
      const sizes = [18, 20, 22, 24, 27, 30, 33].sort(() => ir() - 0.5);
      for (let k = 0; k < 7; k++) {
        const r = sizes[k], slot = Math.PI * 2 / 7, base = a0 + k * slot + (ir() - 0.5) * slot * 0.5;
        let placed = null;
        for (const da of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36]) {
          const a = base + da, ok = [];
          for (let dist = 150; dist < WORLD_W; dist += 2) {
            const x = Math.round(cx + Math.cos(a) * dist), y = Math.round(cy + Math.sin(a) * dist);
            if (x < r + 10 || y < r + 10 || x > WORLD_W - r - 11 || y > WORLD_H - r - 11) break;
            if (!openSea(x, y, r + 24)) continue;
            if (this.islands.some(o => U.dist(x, y, o.x, o.y) < o.r + r + 20)) continue;
            ok.push({ x, y });
          }
          if (ok.length) { const p = ok[Math.min(ok.length - 1, Math.floor(ir() * Math.min(ok.length, 6)))]; placed = { x: p.x, y: p.y, r, ratio: 0.6 + ir() * 0.35, ang: ir() * Math.PI }; break; }
        }
        if (placed) this.islands.push(placed);
      }
      this.islands.sort((a, b) => b.r - a.r);
    } else if ((this.terrainV || 0) >= 6) {
      // 7 ilhas sorteadas pelo mar: tamanhos diferentes, formatos alongados, longe da borda (o barco passa por fora)
      // e da costa (passa por dentro), e longe umas das outras
      // versão 7: bem longe do continente (fora do alcance de qualquer reino, que vai até ~60 blocos do castelo)
      const farFromRealms = (x, y, r) => openSea(x, y, r + 28);
      const ir = U.mulberry32(seed ^ 0x51a7), sizes = ((this.terrainV || 0) >= 7 ? [12, 14, 16, 18, 20, 22, 25] : [6, 7, 8, 10, 11, 13, 15]).sort(() => ir() - 0.5);
      for (const r of sizes) {
        // sorteia vários lugares possíveis e fica com o mais afastado das outras ilhas (espalhadas, mas sem padrão)
        let best = null, bd = -1;
        for (let tries = 0, ok = 0; tries < 1500 && ok < 12; tries++) {
          const x = Math.round(r + 12 + ir() * (WORLD_W - 2 * r - 24)), y = Math.round(r + 12 + ir() * (WORLD_H - 2 * r - 24));
          if (!openSea(x, y, r + 7)) continue;
          if (this.islands.some(o => U.dist(x, y, o.x, o.y) < o.r + r + 16)) continue;
          if ((this.terrainV || 0) >= 7 && farFromRealms && !farFromRealms(x, y, r)) continue;
          ok++;
          const md = this.islands.reduce((m, o) => Math.min(m, U.dist(x, y, o.x, o.y)), 400) * (0.75 + ir() * 0.5);
          if (md > bd) { bd = md; best = { x, y, r, ratio: 0.55 + ir() * 0.45, ang: ir() * Math.PI }; }
        }
        if (best) this.islands.push(best);
      }
      this.islands.sort((a, b) => b.r - a.r); // as maiores primeiro (masmorras do dragão)
    } else if ((this.terrainV || 0) >= 5) {
      // 7 ilhas grandes espalhadas em volta do continente (uma a cada 1/7 de volta), no meio do mar:
      // longe da borda do mapa e da costa, para o barco sempre conseguir dar a volta por fora e por dentro
      const cx = WORLD_W / 2, cy = WORLD_H / 2, a0 = U.mulberry32(seed ^ 0x17a5)() * Math.PI * 2;
      for (let k = 0; k < 7; k++) {
        const r = 9 + (k % 3);
        let best = null, bd = 1e9;
        for (let da = -0.32; da <= 0.32; da += 0.04) for (let dist = 120; dist < WORLD_W; dist += 3) {
          const a = a0 + k / 7 * Math.PI * 2 + da, x = Math.round(cx + Math.cos(a) * dist), y = Math.round(cy + Math.sin(a) * dist);
          if (x < r + 16 || y < r + 16 || x > WORLD_W - r - 17 || y > WORLD_H - r - 17) break;
          if (!openSea(x, y, r + 9)) continue;
          if (this.islands.some(o => U.dist(x, y, o.x, o.y) < o.r + r + 18)) continue;
          const sc = Math.abs(da) * 60 + dist * 0.05;
          if (sc < bd) { bd = sc; best = { x, y, r }; }
          break;
        }
        if (best) this.islands.push(best);
      }
    } else for (const r of [7, 6, 6, 5, 5, 5, 4, 4]) {
      let best = null, bd = -1;
      for (let y = 4; y < WORLD_H - 4; y += 2) for (let x = 4; x < WORLD_W - 4; x += 2) {
        if (!openSea(x, y, r + 2)) continue;
        const md = this.islands.reduce((m, o) => Math.min(m, U.dist(x, y, o.x, o.y)), 999);
        if (md > bd) { bd = md; best = { x, y, r }; }
      }
      if (best && bd > 45) this.islands.push(best);
    }
    const islandBump = (x, y) => {
      let best = 0;
      for (const is of this.islands) {
        let dd = U.dist(x, y, is.x, is.y);
        if (is.ratio) { const c = Math.cos(is.ang), s = Math.sin(is.ang), dx = x - is.x, dy = y - is.y; dd = Math.hypot(dx * c + dy * s, (-dx * s + dy * c) / is.ratio); } // ilha alongada
        if (dd > is.r + 3) continue;
        best = Math.max(best, 1 - dd / is.r + (U.hash2(x >> 1, y >> 1, seed + 99) - 0.5) * 0.5);
      }
      return best;
    };
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const i = y * WORLD_W + x;
      let e = this.elev[i];
      const bump = islandBump(x, y);
      if (bump > 0) e = Math.max(e, 0.3 + bump * 0.42);
      this.elev[i] = e;
      const m = U.fbm(nM, x / 18, y / 18, 4);
      // (versão 15: a neve fica só no norte da Ilha da Coroa, a de Winterfel)
      const north = V15 ? this.isleOf[i] === 1 && y + (U.fbm(nD, x / 15, y / 15, 3) - 0.5) * 30 < this.isleN.y0 + this.isleN.h * 0.24
        : y + (U.fbm(nD, x / 15, y / 15, 3) - 0.5) * 30 < WORLD_H * 0.24;
      let t;
      if (e < 0.27) t = T.DEEP;
      else if (e < 0.33) t = T.WATER;
      else if (e < 0.36) t = north ? T.SNOW : T.SAND;
      else if (e < 0.635) t = north ? T.SNOW : (m > 0.53 ? T.FOREST : T.GRASS);
      else if (e < (this.mountCut || MOUNT_CUT)) t = north ? T.SNOW : T.HILL;
      else t = T.MOUNT;
      this.tiles[i] = t;
    }

    if (this.onProgress) this.onProgress(0.2, 'Erguendo montanhas e cavando rios');
    // rios
    for (let r = 0; r < (V15 ? 30 : 18); r++) {
      let sx = 0, sy = 0, ok = false;
      for (let k = 0; k < 400 && !ok; k++) {
        sx = Math.floor(rng() * WORLD_W); sy = Math.floor(rng() * WORLD_H);
        const e = this.elev[this.idx(sx, sy)];
        ok = e > 0.64 && e < 0.73;
      }
      if (!ok) continue;
      const seen = new Set();
      let x = sx, y = sy;
      for (let s = 0; s < 520; s++) {
        const i = this.idx(x, y);
        if (this.tiles[i] === T.DEEP) break;
        this.tiles[i] = T.WATER; seen.add(i);
        if (this.elev[i] < 0.33 && s > 2) break;
        let best = null, be = 1e9;
        for (const [dx, dy] of DIRS4) {
          const nx = x + dx, ny = y + dy;
          if (!this.inb(nx, ny)) continue;
          const ni = this.idx(nx, ny);
          if (seen.has(ni)) continue;
          const ev = this.elev[ni] + rng() * 0.02;
          if (ev < be) { be = ev; best = [nx, ny]; }
        }
        if (!best) break;
        [x, y] = best;
      }
    }

    if (this.onProgress) this.onProgress(0.35, 'Plantando florestas e escondendo minérios');
    // recursos
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const i = this.idx(x, y), h = U.hash2(x, y, seed + 7), h2 = U.hash2(x, y, seed + 13), t = this.tiles[i], e = this.elev[i];
      const wet = DIRS4.some(([dx, dy]) => this.tile(x + dx, y + dy) === T.WATER);
      // tabela [limite, objeto]: o primeiro limite maior que h vence
      const pickFrom = table => { for (const [lim, id] of table) if (h < lim) return id; return 0; };
      let o = 0;
      if (t === T.GRASS) {
        o = pickFrom([[0.035, 1], [0.05, 7], [0.058, 9], [0.078, 6], [0.1, 18], [0.11, 3]]);
        if (!o && wet && h2 < 0.15) o = 17;
      } else if (t === T.FOREST) {
        o = pickFrom([[0.3, 1], [0.38, 7], [0.41, 8], [0.416, 10], [0.45, 6], [0.475, 19], [0.485, 3]]);
      } else if (t === T.HILL) {
        o = pickFrom([[0.09, 3], [0.12, 12], [0.145, 13], [0.168, 14], [0.198, 4], [0.208, e > 0.67 ? 5 : 0], [0.218, e > 0.68 ? 15 : 0], [0.223, e > 0.69 ? 16 : 0], [0.24, 2]]);
      } else if (t === T.SNOW) {
        o = pickFrom([[0.15, 2], [0.19, 3], [0.21, 4], [0.225, 12], [0.233, e > 0.6 ? 15 : 0], [0.238, e > 0.62 ? 16 : 0]]);
      } else if (t === T.SAND) {
        o = pickFrom([[wet ? 0.07 : 0.03, 11], [0.04, 3]]);
        if (!o && wet && h2 < 0.12) o = 17;
      }
      if (o) { this.obj[i] = o; this.objHp[i] = OBJ[o].hp; }
    }

    // riquezas das ilhas
    for (const is of this.islands) {
      const loot = [10, 15, 15, 5, 5, 16, 13, 14];
      let k = 0;
      for (let tries = 0; tries < 200 && k < loot.length; tries++) {
        const x = is.x + Math.round((rng() - 0.5) * is.r * 1.6), y = is.y + Math.round((rng() - 0.5) * is.r * 1.6);
        if (!this.inb(x, y)) continue;
        const t = this.tile(x, y), i = this.idx(x, y);
        if (t === T.DEEP || t === T.WATER || t === T.MOUNT || this.obj[i]) continue;
        this.obj[i] = loot[k]; this.objHp[i] = OBJ[loot[k]].hp; k++;
      }
    }

    // ponto inicial: campo perto do centro, de preferência perto de água (para pescar e navegar). Versão 15: um em
    // cada continente (perto do meio dele); o herói nasce no que escolheu (World.startIsle) e os outros dois ficam
    // como terra livre, sem reino (o mundo é o mesmo, seja qual for a escolha)
    const findStart = (isle, c) => {
      let best = null, sd = 1e9;
      for (let y = 8; y < WORLD_H - 8; y++) for (let x = 8; x < WORLD_W - 8; x++) {
        if (this.tiles[this.idx(x, y)] !== T.GRASS) continue;
        if (isle && this.isleOf[this.idx(x, y)] !== isle) continue;
        let d = U.dist(x, y, c.x, c.y);
        if (d >= sd || !this.areaOk(x - 2, y - 2, 6, 7)) continue;
        let water = false;
        for (let j = y - 9; j <= y + 9 && !water; j++) for (let k = x - 9; k <= x + 9; k++) if (this.tile(k, j) === T.WATER) { water = true; break; }
        if (!water) d += 30;
        if (d < sd) { sd = d; best = { x, y }; }
      }
      return best;
    };
    const starts = V15 ? this.isles.map(is => findStart(is.id, is)) : [findStart(0, { x: WORLD_W / 2, y: WORLD_H / 2 })];
    if (starts.some(s => !s)) return false;
    const startIsle = V15 ? Math.max(1, Math.min(3, this.startIsle || 1)) : 1;
    const start = starts[startIsle - 1];
    this.start = start; this.starts = starts;

    // alcançabilidade a partir do início (versão 15: a partir do começo de cada continente — entre eles só de navio)
    const reach = new Uint8Array(N);
    const q = starts.map(s => this.idx(s.x, s.y)); for (const i of q) reach[i] = 1;
    while (q.length) {
      const c = q.pop(), cx = c % WORLD_W, cy = (c / WORLD_W) | 0;
      for (const [dx, dy] of DIRS4) {
        const nx = cx + dx, ny = cy + dy;
        if (!this.inb(nx, ny)) continue;
        const ni = this.idx(nx, ny);
        if (reach[ni] || !TINFO[this.tiles[ni]].walk) continue;
        reach[ni] = 1; q.push(ni);
      }
    }

    if (this.onProgress) this.onProgress(0.5, V15 ? 'Fundando os dez reinos' : 'Fundando os dez reinos');
    // capitais: amostragem de pontos bem distantes entre si
    const NC = CIV_DEFS.length;
    const cands = [];
    for (let k = 0; k < 14000; k++) {
      const x = 8 + Math.floor(rng() * (WORLD_W - 16)), y = 8 + Math.floor(rng() * (WORLD_H - 16));
      if (reach[this.idx(x, y)] && this.areaOk(x - 4, y - 4, 9, 10)) cands.push({ x, y });
    }
    if (cands.length < 20) return false;
    const chosen = [start], caps = [];
    // versão 15: por ilha — os castelos dela bem espaçados entre si, longe da costa e (na Coroa) do começo
    const groups = [];
    // versão 16: a distância de cada bloco até o mar fundo; os castelos ficam a uma boa distância da costa e o mais
    // longe possível uns dos outros (vários sorteios; fica o que tem a menor distância entre dois castelos maior)
    const V16 = V15 && (this.terrainV || 0) >= 16, V17 = V15 && (this.terrainV || 0) >= 17;
    let cdist = null;
    if (V16) {
      cdist = new Uint16Array(N).fill(65535); const q2 = [];
      for (let i = 0; i < N; i++) if (this.tiles[i] === T.DEEP) { cdist[i] = 0; q2.push(i); }
      for (let h = 0; h < q2.length; h++) {
        const i = q2[h], x = i % WORLD_W, d = cdist[i] + 1;
        if (x > 0 && cdist[i - 1] > d) { cdist[i - 1] = d; q2.push(i - 1); }
        if (x < WORLD_W - 1 && cdist[i + 1] > d) { cdist[i + 1] = d; q2.push(i + 1); }
        if (i >= WORLD_W && cdist[i - WORLD_W] > d) { cdist[i - WORLD_W] = d; q2.push(i - WORLD_W); }
        if (i < N - WORLD_W && cdist[i + WORLD_W] > d) { cdist[i + WORLD_W] = d; q2.push(i + WORLD_W); }
      }
    }
    if (V16) for (const is of this.isles) {
      const st = starts[is.id - 1], n = CIV_DEFS.filter(d => d.isle === is.id).length;
      let pool = [];
      for (let M = 26; M >= 10; M -= 4) {
        pool = cands.filter(c => { const i = this.idx(c.x, c.y); return this.isleOf[i] === is.id && cdist[i] >= M && U.dist(c.x, c.y, st.x, st.y) >= 36; });
        if (pool.length >= n * 12) break;
      }
      if (pool.length < n) return false;
      let best = null, bs = -1;
      for (let t = 0; t < 48; t++) {
        const got = [pool[Math.floor(rng() * pool.length)]];
        while (got.length < n) {
          let b = null, bd = -1;
          for (const c of pool) { let md = 1e9; for (const o of got) md = Math.min(md, U.dist(c.x, c.y, o.x, o.y)); if (md > bd) { bd = md; b = c; } }
          got.push(b);
        }
        let mn = 1e9; for (let a = 0; a < got.length; a++) for (let b = a + 1; b < got.length; b++) mn = Math.min(mn, U.dist(got[a].x, got[a].y, got[b].x, got[b].y));
        if (n === 1) mn = U.dist(got[0].x, got[0].y, st.x, st.y);
        if (mn > bs) { bs = mn; best = got; }
      }
      if (!best || bs < 40) return false;
      groups.push({ isle: is.id, left: best.slice() });
    }
    else if (V15) for (const is of this.isles) {
      const ring = Array.from({ length: 20 }, (_, k) => { const a = k / 20 * Math.PI * 2, lx = Math.cos(a) * is.rx * 0.97, ly = Math.sin(a) * is.ry * 0.97; return { x: is.x + lx * is.c - ly * is.s, y: is.y + lx * is.s + ly * is.c }; });
      const pool = cands.filter(c => this.isleOf[this.idx(c.x, c.y)] === is.id), near = [starts[is.id - 1], ...ring], got = [];
      const n = CIV_DEFS.filter(d => d.isle === is.id).length;
      for (let k = 0; k < n; k++) {
        let best = null, bd = -1;
        for (const c of pool) { let md = 1e9; for (const o of near) md = Math.min(md, U.dist(c.x, c.y, o.x, o.y)); if (md > bd) { bd = md; best = c; } }
        if (!best || bd < 20) return false;
        got.push(best); near.push(best);
      }
      groups.push({ isle: is.id, left: got });
    }
    else for (let k = 0; k < NC; k++) {
      let best = null, bd = -1;
      for (const c of cands) {
        let md = 1e9;
        for (const o of chosen) md = Math.min(md, U.dist(c.x, c.y, o.x, o.y));
        if (md > bd) { bd = md; best = c; }
      }
      if (bd < 20) return false;
      caps.push(best); chosen.push(best);
    }

    // identidade de cada civilização conforme o terreno ao redor
    const around = (c, types) => {
      let n = 0;
      for (let y = c.y - 14; y <= c.y + 14; y++) for (let x = c.x - 14; x <= c.x + 14; x++)
        if (types.includes(this.tile(x, y))) n++;
      return n;
    };
    const pick = (left, fn) => { let bi = 0; for (let i = 1; i < left.length; i++) if (fn(left[i]) > fn(left[bi])) bi = i; return left.splice(bi, 1)[0]; };
    if (V15) for (const g of groups) {
      const L = g.left;
      if (g.isle === 1) {
        this.capitals[2] = pick(L, c => -c.y);                          // Winterfel: no norte gelado
        this.capitals[3] = pick(L, c => around(c, [T.FOREST]));         // Valáquia: florestas
        this.capitals[4] = pick(L, c => around(c, [T.HILL, T.MOUNT]));  // Olympus: colinas
        this.capitals[6] = pick(L, c => around(c, [T.HILL]));           // Gondor: colinas suaves
        this.capitals[0] = L[0];                                        // Midgard
      } else if (g.isle === 2) {
        this.capitals[5] = pick(L, c => around(c, [T.SAND, T.WATER]));  // Babilônia: a costa e os portos
        this.capitals[1] = pick(L, c => around(c, [T.HILL, T.SAND]));   // Dorne
        this.capitals[7] = L[0];                                        // Kemet: o vale do rio
      } else {
        this.capitals[8] = pick(L, c => c.x);                           // Yamato: a ponta leste (o sol nasce lá)
        this.capitals[9] = L[0];                                        // Otomano
      }
    } else {
      const left = caps.slice();
      const take = fn => pick(left, fn);
      this.capitals[2] = take(c => -c.y);                           // Winterfel: mais ao norte
      this.capitals[3] = take(c => around(c, [T.FOREST]));          // Valáquia: florestas
      this.capitals[4] = take(c => around(c, [T.HILL, T.MOUNT]));   // Olympus: colinas
      this.capitals[1] = take(c => around(c, [T.HILL, T.SAND]));    // Dorne
      this.capitals[6] = take(c => around(c, [T.HILL]));            // Gondor: colinas suaves
      this.capitals[5] = take(c => around(c, [T.SAND, T.WATER]));   // Babilônia: costa
      this.capitals[0] = left[0];                                   // Midgard
    }
    // terreno 13: Valáquia fica no norte, entre Winterfel e Olympus; onde ela ficaria vira terra selvagem
    let wildSpot = null;
    if ((this.terrainV || 0) >= 13 && !V15) {
      const W = this.capitals[2], O = this.capitals[4], mx = (W.x + O.x) / 2, my = (W.y + O.y) / 2;
      const others = [start, ...this.capitals.filter((c, i) => i !== 3)];
      let best = null, bd = 1e9;
      for (const c of cands) {
        if (others.some(o => U.dist(c.x, c.y, o.x, o.y) < 26)) continue;
        const d = U.dist(c.x, c.y, mx, my); if (d < bd) { bd = d; best = c; }
      }
      if (best) { wildSpot = this.capitals[3]; this.capitals[3] = best; }
    }

    // territórios
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const i = this.idx(x, y);
      if (this.tiles[i] === T.DEEP) continue;
      if (!V17 && starts.some(s => U.dist(x, y, s.x, s.y) < 24)) continue; // (versão 17: sem o buraco; a casa vai para a terra selvagem)
      if (wildSpot && U.dist(x, y, wildSpot.x, wildSpot.y) < 34) continue; // o antigo lugar de Valáquia fica sem dono
      if (this.islands.some(is => is.ratio && U.dist(x, y, is.x, is.y) < is.r + 6)) continue; // ilhas não são de reino nenhum
      let bc = -1, bd = V16 ? 84 : 62; // (versão 16: os reinos, mais longe uns dos outros, dividem o continente entre si)
      for (let c = 0; c < NC; c++) {
        if (V15 && CIV_DEFS[c].isle !== this.isleOf[i]) continue; // o reino não passa do mar da ilha dele
        const d = U.dist(x, y, this.capitals[c].x, this.capitals[c].y);
        if (d < bd) { bd = d; bc = c; }
      }
      this.terr[i] = bc;
    }

    // castelos
    for (let c = 0; c < NC; c++) {
      const cp = this.capitals[c];
      const s = this.addStruct('castle', cp.x - 3, cp.y - 3, 7, 7, c);
      cp.door = { x: cp.x, y: cp.y + 4 };
      cp.struct = s;
    }

    // vilas: 3 por reino (2 a partir da versão 4 do terreno, 1 a partir da 14), bem espaçadas
    const VPER = (this.terrainV || 0) >= 14 ? 1 : (this.terrainV || 0) >= 4 ? 2 : 3;
    let vn = Math.floor(rng() * VILLAGE_NAMES.length);
    for (let c = 0; c < NC; c++) {
      const cp = this.capitals[c];
      let made = 0;
      for (let tries = 0; tries < 4000 && made < VPER; tries++) {
        const a = rng() * Math.PI * 2, r = 16 + rng() * (tries < 2000 ? 22 : 34);
        const vx = Math.round(cp.x + Math.cos(a) * r), vy = Math.round(cp.y + Math.sin(a) * r);
        if (!this.inb(vx, vy) || this.terr[this.idx(vx, vy)] !== c) continue;
        if (!this.areaOk(vx - 7, vy - 5, 15, 12) || !this.areaFree(vx - 8, vy - 6, 17, 14)) continue;
        if (this.villages.some(v => U.dist(v.x, v.y, vx, vy) < 24)) continue;
        const vi = this.villages.length;
        const v = { civ: c, x: vx, y: vy, name: CIV_DEFS[c].vnames && CIV_DEFS[c].vnames[made] ? CIV_DEFS[c].vnames[made] : VILLAGE_NAMES[vn++ % VILLAGE_NAMES.length] }; // (os reinos novos: nomes da terra deles)
        // praça no centro (vx, vy-1); casas e lojas espalhadas em volta
        v.store = this.addStruct('store', vx - 7, vy - 4, 3, 2, c, { village: vi });
        v.tavern = this.addStruct('tavern', vx + 5, vy - 4, 3, 2, c, { village: vi });
        this.addStruct('vhouse', vx - 1, vy - 5, 2, 2, c, { village: vi });
        v.smith = this.addStruct('smith', vx - 7, vy + 1, 2, 2, c, { village: vi });
        v.lumber = this.addStruct('lumber', vx - 3, vy + 2, 2, 2, c, { village: vi });
        v.quarry = this.addStruct('quarry', vx + 2, vy + 2, 2, 2, c, { village: vi });
        this.addStruct('vhouse', vx + 6, vy + 1, 2, 2, c, { village: vi });
        this.addStruct('field', vx - 7, vy + 5, 3, 2, c);
        this.addStruct('vhouse', vx - 1, vy + 5, 2, 2, c, { village: vi });
        this.addStruct('field', vx + 5, vy + 5, 3, 2, c);
        this.villages.push(v); made++;
      }
    }

    // versão 17: a casa inicial de cada continente vai para a terra selvagem (fora de todos os reinos), no campo mais
    // perto do meio do continente, longe das vilas e castelos; de preferência perto de água (pescar e navegar). Sem
    // terra selvagem que sirva, fica onde estava e o reino abre o círculo em volta dela, como antes.
    if (V17) for (const st of starts) {
      const id = this.isleOf[this.idx(st.x, st.y)];
      const wild = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (!this.inb(x, y)) return false; const i = this.idx(x, y); if (this.terr[i] >= 0 || this.sgrid[i] >= 0) return false; } return true; };
      const far = (x, y) => !this.villages.some(v => U.dist(x, y, v.x, v.y) < 14) && !this.capitals.some(c => c && U.dist(x, y, c.x, c.y) < 16);
      let best = null, sd = 1e9;
      for (let y = 8; y < WORLD_H - 8; y++) for (let x = 8; x < WORLD_W - 8; x++) {
        const i = this.idx(x, y);
        if (this.tiles[i] !== T.GRASS || this.isleOf[i] !== id || !reach[i] || this.terr[i] >= 0) continue;
        let d = U.dist(x, y, st.x, st.y);
        if (d >= sd || !this.areaOk(x - 2, y - 2, 6, 7) || !wild(x - 3, y - 3, 8, 9) || !far(x, y)) continue;
        let water = false;
        for (let j = y - 9; j <= y + 9 && !water; j++) for (let k = x - 9; k <= x + 9; k++) if (this.tile(k, j) === T.WATER) { water = true; break; }
        if (!water) d += 30;
        if (d < sd) { sd = d; best = { x, y }; }
      }
      if (best) { st.x = best.x; st.y = best.y; continue; }
      for (let y = st.y - 24; y <= st.y + 24; y++) for (let x = st.x - 24; x <= st.x + 24; x++) if (this.inb(x, y) && U.dist(x, y, st.x, st.y) < 24) this.terr[this.idx(x, y)] = -1;
    }

    // cabana inicial
    for (let y = start.y - 3; y <= start.y + 5; y++) for (let x = start.x - 3; x <= start.x + 4; x++)
      if (this.inb(x, y)) this.obj[this.idx(x, y)] = 0;
    this.startCabin = this.addStruct('cabin', start.x, start.y, 2, 2, 'player');
    this.start.door = { x: start.x, y: start.y + 2 };

    if (this.onProgress) this.onProgress(0.68, 'Abrindo estradas entre as vilas');
    // estradas
    const pairs = new Set();
    const road = (a, b) => { const p = this.findPath(a.x, a.y, b.x, b.y); if (p) this.carveRoad(p); };
    for (const v of this.villages) road({ x: v.x, y: v.y - 1 }, this.capitals[v.civ].door);
    for (let c = 0; c < NC; c++) {
      const others = CIV_DEFS.map((_, i) => i).filter(o => o !== c && (!V15 || CIV_DEFS[o].isle === CIV_DEFS[c].isle)) // (versão 15: só os da mesma ilha)
        .sort((a, b) => U.dist(this.capitals[c].x, this.capitals[c].y, this.capitals[a].x, this.capitals[a].y) -
                        U.dist(this.capitals[c].x, this.capitals[c].y, this.capitals[b].x, this.capitals[b].y));
      for (const o of others.slice(0, 2)) {
        const key = Math.min(c, o) + '-' + Math.max(c, o);
        if (pairs.has(key)) continue;
        pairs.add(key);
        road(this.capitals[c].door, this.capitals[o].door);
      }
    }
    let nc = 0;
    nc = V15 ? CIV_DEFS.findIndex(d => d.isle === startIsle) : 0;
    for (let c = 1; c < NC; c++) if ((!V15 || CIV_DEFS[c].isle === startIsle) && U.dist(start.x, start.y, this.capitals[c].x, this.capitals[c].y) < U.dist(start.x, start.y, this.capitals[nc].x, this.capitals[nc].y)) nc = c;
    road(this.start.door, this.capitals[nc].door);

    // acampamentos de bandidos
    for (let tries = 0; tries < 12000 && this.camps.length < (V15 ? 20 : 14); tries++) {
      const x = 4 + Math.floor(rng() * (WORLD_W - 8)), y = 4 + Math.floor(rng() * (WORLD_H - 8));
      if (!reach[this.idx(x, y)]) continue;
      if (starts.some(s => U.dist(x, y, s.x, s.y) < 28)) continue;
      if (this.capitals.some(c => U.dist(x, y, c.x, c.y) < 22)) continue;
      if (this.villages.some(v => U.dist(x, y, v.x, v.y) < 16)) continue;
      if (this.camps.some(c => U.dist(x, y, c.x, c.y) < 30)) continue;
      if (!this.areaOk(x - 1, y - 1, 5, 5) || !this.areaFree(x - 1, y - 1, 5, 5)) continue;
      const s = this.addStruct('camp', x, y, 3, 3, 'bandit', { cleared: false, left: 4, respawnDay: 0 });
      this.camps.push(s);
    }

    if (this.onProgress) this.onProgress(0.9, 'Escavando cavernas e masmorras');
    Dungeon.placeCaves(this, rng, reach);
    this.buildMinimap();
    return true;
  },

  // versão 15: a elevação das três ilhas (ISLES). Cada ilha é uma elipse girada, com a costa entortada por ruído (baías
  // e cabos); entre duas ilhas o mar é sempre aberto (fundo: só navio passa) e em volta de cada uma há uma faixa de
  // água rasa (barco). Na terra o relevo segue a mesma distribuição do continente antigo (as mesmas faixas de campo,
  // colina e minério). Guarda this.isleOf: a ilha de cada bloco (a do mar em volta também), 1 a 3.
  isleElev(seed) {
    const W = WORLD_W, H = WORLD_H, N = W * H, S = W;
    const nE = U.makeNoise(seed), nC = U.makeNoise(seed ^ 0x6a2b), nW = U.makeNoise(seed ^ 0x3f19), nV = U.makeNoise(seed ^ 0x7d01);
    const I = ISLES.map(d => ({ id: d.id, cx: d.cx * S, cy: d.cy * S, rx: d.rx * S, ry: d.ry * S, c: Math.cos(d.ang), s: Math.sin(d.ang) }));
    this.isles = I.map(d => ({ id: d.id, x: Math.round(d.cx), y: Math.round(d.cy), rx: Math.round(d.rx), ry: Math.round(d.ry), c: d.c, s: d.s }));
    const main = I[0]; this.isleN = { y0: main.cy - main.ry, h: main.ry * 2 };
    const isleOf = this.isleOf = new Uint8Array(N), raw = new Float32Array(N), coast = new Float32Array(N);
    const land = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      // a costa entortada: o ponto anda (penínsulas largas e enseadas) e o raio cresce ou encolhe (baías e cabos)
      const u = x + (U.fbm(nW, x / 96, y / 96, 3) - 0.5) * 70 + (U.fbm(nW, x / 26 + 9.1, y / 26 + 4.7, 2) - 0.5) * 14;
      const v = y + (U.fbm(nW, x / 96 + 31.7, y / 96 + 17.3, 3) - 0.5) * 70 + (U.fbm(nW, x / 26 + 51.3, y / 26 + 23.9, 2) - 0.5) * 14;
      const wob = 1 + (U.fbm(nC, x / 60, y / 60, 3) - 0.5) * 0.5 + (U.fbm(nC, x / 16 + 7.7, y / 16 + 3.3, 2) - 0.5) * 0.12;
      let s1 = -9, s2 = -9, k1 = 0;
      for (let k = 0; k < I.length; k++) {
        const d = I[k], dx = u - d.cx, dy = v - d.cy;
        const s = 1 - Math.hypot((dx * d.c + dy * d.s) / d.rx, (-dx * d.s + dy * d.c) / d.ry) * wob;
        if (s > s1) { s2 = s1; s1 = s; k1 = k; } else if (s > s2) s2 = s;
      }
      // entre duas ilhas o mar fica fundo; e também perto da borda do mapa (o navio dá a volta por fora)
      let sv = Math.min(s1, (s1 - s2) * 0.6 - 0.12);
      const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
      sv = Math.min(sv, (edge - 26) / 120);
      isleOf[i] = I[k1].id; coast[i] = sv;
      if (sv > 0) { raw[i] = sv * 1.1 + (U.fbm(nE, x / 24, y / 24, 5) - 0.5) * 1.25; land.push(i); }
      else this.elev[i] = Math.max(0, Math.min(0.329, 0.33 + sv * 0.88 + (U.fbm(nV, x / 20, y / 20, 2) - 0.5) * 0.03));
    }
    // a terra: a praia (os primeiros blocos depois da água) e, para dentro, o relevo pela posição de cada bloco entre
    // todos (as mesmas faixas do continente antigo: ~70% campo e floresta, o resto colinas com os minérios)
    const order = Float32Array.from(land.map(i => raw[i])).sort(), L = order.length;
    const knots = [[0, 0.36], [0.70, 0.635], [0.85, 0.735], [1, 0.9]];
    const rank = v => { let a = 0, b = L - 1; while (a < b) { const m = (a + b) >> 1; if (order[m] < v) a = m + 1; else b = m; } return L > 1 ? a / (L - 1) : 0; };
    const lerp = q => { for (let k = 1; k < knots.length; k++) if (q <= knots[k][0]) { const [a, ea] = knots[k - 1], [b, eb] = knots[k]; return ea + (q - a) / (b - a) * (eb - ea); } return 0.9; };
    for (const i of land) {
      const sv = coast[i];
      this.elev[i] = sv < 0.022 ? 0.33 + sv / 0.022 * 0.03 : Math.max(0.36, lerp(rank(raw[i])));
    }
  },

  // o mar aberto: toda água ligada à borda do mapa (os lagos ficam de fora); 1 = mar
  oceanMask() {
    const W = WORLD_W, H = WORLD_H, m = new Uint8Array(W * H), q = [];
    const push = i => { if (!m[i] && (this.tiles[i] === T.DEEP || this.tiles[i] === T.WATER)) { m[i] = 1; q.push(i); } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < W * (H - 1)) push(i + W); }
    return m;
  },
  // terreno 15: o continente de um bloco (1 a 3; 0 nos mundos antigos) e se dois lugares ficam no mesmo continente
  isleAt(x, y) { return this.isleOf && this.inb(Math.round(x), Math.round(y)) ? this.isleOf[this.idx(Math.round(x), Math.round(y))] : 0; },
  sameIsle(ax, ay, bx, by) { return !this.isleOf || this.isleAt(ax, ay) === this.isleAt(bx, by); },
  // o continente de um reino (pelo castelo; os reinos fundados depois ficam onde nasceram)
  civIsle(ci) { const c = this.capitals[ci]; return c ? this.isleAt(c.x, c.y) : (CIV_DEFS[ci] && CIV_DEFS[ci].isle) || 0; },
  sameIsleCiv(a, b) { return !this.isleOf || this.civIsle(a) === this.civIsle(b); },
  areaOk(x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const t = this.tile(i, j);
      if (!this.inb(i, j) || t === T.DEEP || t === T.WATER || t === T.MOUNT) return false;
    }
    return true;
  },
  areaFree(x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++)
      if (this.inb(i, j) && this.sgrid[this.idx(i, j)] >= 0) return false;
    return true;
  },

  // novo esconderijo para um acampamento de bandidos: terra selvagem (fora de qualquer reino), longe de cidades,
  // de outros acampamentos, das ilhas e do herói
  campSpot(camp) {
    const px = P.x / TILE, py = P.y / TILE;
    for (let tries = 0; tries < 6000; tries++) {
      const x = 4 + Math.floor(Math.random() * (WORLD_W - 8)), y = 4 + Math.floor(Math.random() * (WORLD_H - 8));
      if (U.dist(x, y, camp.x, camp.y) < 30 || U.dist(x, y, px, py) < 30) continue;
      if (!this.areaOk(x - 1, y - 1, 5, 5)) continue;
      let wild = true;
      for (let j = y - 2; j < y + 5 && wild; j++) for (let i = x - 2; i < x + 5; i++) if (this.terr[this.idx(i, j)] >= 0) { wild = false; break; }
      if (!wild) continue;
      if (this.islands.some(is => U.dist(x, y, is.x, is.y) < is.r * 1.3)) continue;
      if (this.capitals.some(c => U.dist(x, y, c.x, c.y) < 22) || this.villages.some(v => U.dist(x, y, v.x, v.y) < 16)) continue;
      if (this.camps.some(c => c !== camp && U.dist(x, y, c.x, c.y) < 30)) continue;
      let free = true;
      for (let j = y - 1; j < y + 4 && free; j++) for (let i = x - 1; i < x + 4; i++) { const id = this.sgrid[this.idx(i, j)]; if (id >= 0 && id !== camp.id) { free = false; break; } }
      if (!free) continue;
      const t = this.tile(x + 1, y + 1);
      if (t === T.ROAD || t === T.BRIDGE) continue;
      return { x, y };
    }
    return null;
  },
  // construção que ocupa este bloco de verdade (as escondidas — lugares que a vila reserva para crescer — e as demolidas não contam)
  blocker(i) {
    const id = this.sgrid[i]; if (id < 0) return null;
    const s = this.structs[id];
    return s && !s.hidden && !s.removed ? s : null;
  },
  // libera um bloco ocupado por uma construção escondida (ela é descartada de vez, e isso fica no jogo salvo)
  freeHidden(i) {
    const id = this.sgrid[i]; if (id < 0) return;
    const s = this.structs[id];
    if (!s) { this.sgrid[i] = -1; return; }
    if (s.removed) { this.sgrid[i] = -1; return; }
    if (!s.hidden) return;
    if (typeof Urban !== 'undefined' && s.owner !== 'player') Urban.record('remove', s, s.x, s.y);
    this.removeStruct(s);
  },
  freeArea(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.inb(i, j)) this.freeHidden(this.idx(i, j)); },
  // tira uma construção do mapa (o número dela continua reservado)
  removeStruct(s) {
    s.hidden = true; s.blocks = false; s.removed = true;
    for (let j = s.y; j < s.y + s.h; j++) for (let i = s.x; i < s.x + s.w; i++) { const k = this.idx(i, j); if (this.sgrid[k] === s.id) this.sgrid[k] = -1; }
    this.chunks.clear();
    this.structTouch(s);
  },
  addStruct(type, x, y, w, h, owner, extra) {
    const info = BUILDINGS[type] && owner === 'player' ? BUILDINGS[type] : CIV_STRUCTS[type];
    // okey: tipo e posição de origem, iguais em todo carregamento (usado para guardar obras de governadores e reis)
    const s = Object.assign({ id: this.structs.length, okey: type + '@' + x + ',' + y, type, x, y, w, h, owner, blocks: info.blocks }, extra || {});
    this.structs.push(s);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const k = this.idx(i, j);
      this.sgrid[k] = s.id; this.obj[k] = 0;
    }
    if (this.mini && this.structTouch) this.structTouch(s);
    return s;
  },

  findPath(sx, sy, ex, ey) {
    const N = WORLD_W * WORLD_H;
    const g = new Float32Array(N).fill(Infinity);
    const from = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    // (16 a 19 = pântano, deserto, tundra e estepe: antes ficavam fora da lista e viravam parede)
    const COST = [Infinity, 6, 1.5, 1, 2.2, 2.5, 25, 1.8, 0.4, 0.5, 1, Infinity, 1, 1, Infinity, Infinity, 3, 1.6, 1.6, 1.2];
    const s = this.idx(sx, sy), e = this.idx(ex, ey);
    // terreno 15: de um continente para outro não há caminho por terra (só de navio); não procura à toa
    if (this.isleOf && this.isleOf[s] !== this.isleOf[e]) return null;
    const heap = new MinHeap();
    g[s] = 0; heap.push(s, 0);
    while (heap.size) {
      const cur = heap.pop();
      if (cur === e) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % WORLD_W, cy = (cur / WORLD_W) | 0;
      for (const [dx, dy] of DIRS4) {
        const nx = cx + dx, ny = cy + dy;
        if (!this.inb(nx, ny)) continue;
        const ni = this.idx(nx, ny);
        if (closed[ni]) continue;
        let c = COST[this.tiles[ni]];
        if (!isFinite(c)) continue;
        const sid = this.sgrid[ni];
        if (sid >= 0 && ni !== e) { if (this.structs[sid].blocks) continue; c += 2; }
        const ng = g[cur] + c;
        if (ng < g[ni]) {
          g[ni] = ng; from[ni] = cur;
          heap.push(ni, ng + (Math.abs(nx - ex) + Math.abs(ny - ey)) * 0.5);
        }
      }
    }
    if (from[e] < 0) return null;
    const path = [];
    for (let c = e; c !== -1; c = from[c]) path.push(c);
    return path;
  },
  carveRoad(path) {
    for (const i of path) {
      if (this.sgrid[i] >= 0) continue;
      const t = this.tiles[i];
      this.tiles[i] = (t === T.WATER || t === T.BRIDGE) ? T.BRIDGE : T.ROAD;
      this.obj[i] = 0;
      if (this.mini && this.touchTile) this.touchTile(i);
    }
  },
  // um bloco mudou: redesenha o pedaço do chão e o ponto do mapa
  touchTile(i) {
    const x = i % WORLD_W, y = (i / WORLD_W) | 0;
    if (this.chunks) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.chunks.delete(Math.floor((x + dx) / CH) + ',' + Math.floor((y + dy) / CH));
    this.miniPixel(i);
    if (typeof MapView !== 'undefined' && MapView.chunkCache) MapView.chunkCache.delete(Math.floor(x / CH) + ',' + Math.floor(y / CH));
  },
  // uma área mudou (árvores retiradas, obra nova): redesenha só os pedaços do chão dela, não o mapa inteiro
  // esquece só o desenho guardado de um retângulo (o cômodo montado no mar reservado), sem mexer no minimapa
  dropChunks(x, y, w, h) {
    for (let cy = Math.floor((y - 1) / CH); cy <= Math.floor((y + h) / CH); cy++) for (let cx = Math.floor((x - 1) / CH); cx <= Math.floor((x + w) / CH); cx++) { const k = cx + ',' + cy; this.chunks.delete(k); this.chunkOld.delete(k); }
  },
  touchArea(x, y, w, h) {
    if (this.chunks) for (let cy = Math.floor((y - 1) / CH); cy <= Math.floor((y + h) / CH); cy++) for (let cx = Math.floor((x - 1) / CH); cx <= Math.floor((x + w) / CH); cx++) this.chunks.delete(cx + ',' + cy);
    this.miniArea(x, y, w, h);
  },
  // uma construção apareceu, sumiu ou mudou de lugar: o mapa mostra na hora
  structTouch(s) {
    if (!this.mini || !s) return;
    this.miniArea(s.x, s.y, s.w, s.h);
  },
  // repinta uma área do minimapa de uma vez só (as estradas em volta de um templo mexiam em ~4 mil pontos, um por um:
  // abrir as do jogo novo levava ~2 s); áreas pequenas continuam ponto a ponto
  miniArea(x, y, w, h) {
    if (!this.mini) return;
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(WORLD_W, x + w), y1 = Math.min(WORLD_H, y + h);
    if (x1 <= x0 || y1 <= y0) return;
    if ((x1 - x0) * (y1 - y0) < 16) { for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.miniPixel(this.idx(i, j)); return; }
    if (typeof Perf !== 'undefined' && Perf.miniJob) Perf.miniDirty = true; // (o minimapa que está sendo refeito em fatias pega a mudança)
    const g = this.mini.getContext('2d'), img = g.createImageData(x1 - x0, y1 - y0), d = img.data;
    let o = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++, o += 4) { const c = this.miniColor(this.idx(i, j)); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    g.putImageData(img, x0, y0);
  },

  // ---------------------------------------------------------------- consultas
  isWater(t) { return t === T.WATER || t === T.DEEP || t === T.BRIDGE; },
  // sail = verdadeiro quando se navega: só a água é passável. Terreno 15: o barco a remo (sail === true) fica na água
  // rasa (rios, lagos e a costa); o navio ('ship'), os piratas e os bichos do mar ('sea') vão ao mar aberto
  blocked(tx, ty, sail) {
    if (!this.inb(tx, ty)) return true;
    const i = this.idx(tx, ty);
    const s = this.sgrid[i];
    if (s >= 0 && this.structs[s].blocks) return true;
    if (this.solid && this.solid[i]) return true; // móveis dos lugares fechados
    if (sail) { const t = this.tiles[i]; return !this.isWater(t) || (sail === true && t === T.DEEP && !!this.isleOf); }
    if (!TINFO[this.tiles[i]].walk) return true;
    const o = this.obj[i];
    return !!(o && OBJ[o].blocks);
  },
  blockedAt(px, py, r, sail) {
    const y0 = py - r, y1 = py - 1;
    return this.blocked(Math.floor((px - r) / TILE), Math.floor(y0 / TILE), sail) ||
           this.blocked(Math.floor((px + r) / TILE), Math.floor(y0 / TILE), sail) ||
           this.blocked(Math.floor((px - r) / TILE), Math.floor(y1 / TILE), sail) ||
           this.blocked(Math.floor((px + r) / TILE), Math.floor(y1 / TILE), sail);
  },
  speedAt(px, py) {
    const t = this.tile(Math.floor(px / TILE), Math.floor((py - 2) / TILE));
    if (t === T.WATER && this.season === 3) return 0.9; // gelo
    if (t === T.ROAD && this.roadLv) { const lv = this.roadLv[this.idx(Math.floor(px / TILE), Math.floor((py - 2) / TILE))]; if (lv > 1) return ROAD_LV[lv].speed; }
    return TINFO[t].speed || 1;
  },
  terrAt(px, py) {
    const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
    return this.inb(x, y) ? this.terr[this.idx(x, y)] : -1;
  },

  removeObj(i) {
    const t = this.obj[i];
    if (!t) return;
    this.obj[i] = 0;
    this.regrow.push({ i, t, time: OBJ[t].regrow });
  },
  updateRegrow(dt, px, py) {
    for (let k = this.regrow.length - 1; k >= 0; k--) {
      const r = this.regrow[k];
      r.time -= dt;
      if (r.time > 0) continue;
      const tt = this.tiles[r.i];
      if (this.sgrid[r.i] >= 0 || tt === T.ROAD || tt === T.BRIDGE) { this.regrow.splice(k, 1); continue; }
      const x = r.i % WORLD_W, y = (r.i / WORLD_W) | 0;
      if (U.dist((x + 0.5) * TILE, (y + 0.5) * TILE, px, py) < TILE * 3) { r.time = 10; continue; }
      this.obj[r.i] = r.t; this.objHp[r.i] = OBJ[r.t].hp;
      this.regrow.splice(k, 1);
    }
  },
  shake(i) { this.shakes.set(i, 0.2); },

  // ---------------------------------------------------------------- minimapa
  buildMinimap() {
    const c = document.createElement('canvas');
    c.width = WORLD_W; c.height = WORLD_H;
    const g = c.getContext('2d');
    const img = g.createImageData(WORLD_W, WORLD_H);
    for (let i = 0; i < WORLD_W * WORLD_H; i++) {
      const [r, gg, b] = this.miniColor(i);
      img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.mini = c;
  },
  miniColor(i) {
    const sid = this.sgrid ? this.sgrid[i] : -1, st = sid >= 0 && this.structs[sid];
    if (st && !st.hidden && !st.removed && st.type !== 'cave_exit') {
      const o = st.owner === 'player' && (st.type === 'wall_stone' || st.type === 'wall_wood') ? this.terr[i] : st.owner, col = o === 'player' ? '#d8a840' : typeof o === 'number' && CIV_DEFS[o] ? (st.type === 'castle' ? (G.civs && G.civs[o] ? Game.civColor(o) : CIV_DEFS[o].color) : CIV_DEFS[o].roof) : st.type === 'camp' ? '#6a5034' : st.type === 'cave' ? '#3a3430' : '#8a7a60';
      const [r, gg, b] = U.hexRgb(col); return [r, gg, b];
    }
    // (o cômodo de um imóvel, montado num pedaço de mar, não aparece no mapa: ali continua o mar de antes)
    let tl = this.tiles[i], ob = this.obj[i];
    const K = typeof G !== 'undefined' && G.place && G.place.keep;
    if (K) { const x = i % WORLD_W - K.x0, y = ((i / WORLD_W) | 0) - K.y0; if (x >= 0 && y >= 0 && x < K.w && y < K.h) { tl = K.tiles[y * K.w + x]; ob = K.obj[y * K.w + x]; } }
    let [r, gg, b] = U.hexRgb(TINFO[tl].c);
    if (ob && OBJ[ob] && OBJ[ob].tree) { r *= 0.75; gg *= 0.8; b *= 0.75; }
    const t = this.terr[i];
    if (t >= 0 && tl !== T.WATER && tl !== T.DEEP) {
      const cr = U.hexRgb(CIV_DEFS[t].color);
      r = r * 0.7 + cr[0] * 0.3; gg = gg * 0.7 + cr[1] * 0.3; b = b * 0.7 + cr[2] * 0.3;
    }
    return [Math.round(r), Math.round(gg), Math.round(b)];
  },
  // repinta um único ponto do minimapa (ao abrir ou remover uma estrada)
  miniPixel(i) {
    if (!this.mini) return;
    const [r, g, b] = this.miniColor(i);
    const cx = this.mini.getContext('2d');
    cx.fillStyle = `rgb(${r},${g},${b})`; cx.fillRect(i % WORLD_W, (i / WORLD_W) | 0, 1, 1);
  },
  // metade das montanhas vira colina (as mais baixas). Roda depois da geração, então castelos, vilas e cavernas
  // continuam no mesmo lugar e os jogos salvos antigos também ficam com menos montanhas.
  thinMountains() {
    const N = WORLD_W * WORLD_H, el = [];
    for (let i = 0; i < N; i++) if (this.tiles[i] === T.MOUNT) el.push(this.elev[i]);
    this.mountStats = { before: el.length, after: el.length };
    if (el.length < 2) return;
    el.sort((a, b) => a - b);
    // versão 4: nenhuma montanha fica (todas viram colina ou neve); antes, só a metade mais baixa
    const cut = (this.terrainV || 0) >= 4 ? Infinity : el[Math.floor(el.length / 2)];
    const hillOres = e => [[0.09, 3], [0.12, 12], [0.145, 13], [0.168, 14], [0.198, 4], [0.208, e > 0.67 ? 5 : 0], [0.218, e > 0.68 ? 15 : 0], [0.223, e > 0.69 ? 16 : 0], [0.24, 2]];
    const snowOres = e => [[0.15, 2], [0.19, 3], [0.21, 4], [0.225, 12], [0.233, e > 0.6 ? 15 : 0], [0.238, e > 0.62 ? 16 : 0]];
    const change = [];
    for (let i = 0; i < N; i++) if (this.tiles[i] === T.MOUNT && this.elev[i] < cut && this.sgrid[i] < 0) change.push(i);
    for (const i of change) {
      const x = i % WORLD_W, y = (i / WORLD_W) | 0;
      // no norte gelado vira neve; no resto, colina
      let snow = 0, other = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const t = this.tile(x + dx, y + dy); if (t === T.SNOW) snow++; else if (t === T.HILL || t === T.GRASS || t === T.FOREST) other++; }
      const t = snow > other ? T.SNOW : T.HILL;
      this.tiles[i] = t;
      if (!this.obj[i]) {
        const h = U.hash2(x, y, this.seed + 7), e = this.elev[i];
        let o = 0;
        for (const [lim, id] of (t === T.SNOW ? snowOres : hillOres)(e)) if (h < lim) { o = id; break; }
        if (o) { this.obj[i] = o; this.objHp[i] = OBJ[o].hp; }
      }
    }
    this.mountStats.after = el.length - change.length;
    if ((this.terrainV || 0) >= 9) this.greenHills();
    if ((this.terrainV || 0) >= 11) this.fewerLakes();
    if ((this.terrainV || 0) >= 12) this.biomes();
    this.chunks = new Map();
  },
  // versão 12: biomas por região (grandes e contínuos, sem retalhos espalhados):
  // norte gelado (neve e uma faixa larga de tundra), um grande deserto no sul cercado de estepe (com as margens
  // dos rios verdes, como oásis), uma região de pântanos no meio do continente, do lado oposto ao deserto,
  // e campos e florestas no centro. As bordas ondulam devagar e as cores se misturam no desenho.
  biomes() {
    const N = WORLD_W * WORLD_H, seed = this.seed, IN = WORLD_W - 2 * WORLD_PAD;
    const nB = U.makeNoise(seed ^ 0x1f3b), nD = U.makeNoise(seed ^ 0x2c3a), nS = U.makeNoise(seed ^ 0x3e77);
    const wob = (x, y, s) => U.fbm(nB, x / s, y / s, 2) - 0.5;
    // distância até a água rasa (rios e lagos), até 5 blocos
    const wd = new Uint8Array(N).fill(9), q = [];
    for (let i = 0; i < N; i++) if (this.tiles[i] === T.WATER) { wd[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % WORLD_W, y = (i / WORLD_W) | 0;
      if (wd[i] >= 5) continue;
      for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy; if (!this.inb(nx, ny)) continue; const j = ny * WORLD_W + nx; if (wd[j] > wd[i] + 1) { wd[j] = wd[i] + 1; q.push(j); } }
    }
    // centros das regiões (sempre os mesmos para a mesma semente)
    const rr = U.mulberry32(seed ^ 0x2d71);
    const dc = { x: WORLD_PAD + IN * (0.28 + rr() * 0.44), y: WORLD_PAD + IN * 0.88 }, dR = IN * 0.19, sR = IN * 0.29;
    const mside = dc.x > WORLD_W / 2 ? 0.22 : 0.78;
    const mc = { x: WORLD_PAD + IN * (mside + (rr() - 0.5) * 0.08), y: WORLD_PAD + IN * (0.46 + rr() * 0.12) };
    let mR = IN * 0.115, marshes = [mc], dRs = dR, sRs = sR;
    // terreno 15 (três continentes): o frio só no norte de Asgard; o deserto e a estepe em Sodoma (o lado sul e leste
    // dele); um pântano em Asgard e as várzeas (arrozais) no sul de Ratanabá
    const V15 = !!this.isleOf, IS = V15 ? this.isles : null;
    if (V15) {
      const at = (is, fx, fy) => ({ x: is.x + is.rx * fx * is.c - is.ry * fy * is.s, y: is.y + is.rx * fx * is.s + is.ry * fy * is.c });
      Object.assign(dc, at(IS[1], 0.22 + rr() * 0.1, 0.28)); dRs = IS[1].rx * 0.5; sRs = IS[1].rx * 0.82;
      marshes = [at(IS[0], -0.5 + rr() * 0.12, 0.5), at(IS[2], 0.1, 0.62)]; mR = IN * 0.085;
    }
    this.regions = { desert: dc, marsh: marshes[0] };
    // o pântano não chega nas vilas, nos castelos nem no começo
    const nearTown = (x, y, r) => this.villages.some(v => U.dist(x, y, v.x, v.y) < r) || this.capitals.some(c => c && U.dist(x, y, c.x, c.y) < r + 2) || (this.starts || [this.start]).some(st => st && U.dist(x, y, st.x, st.y) < r);
    const KEEP_OBJ = [3, 4, 5, 12, 13, 14, 15, 16]; // pedras e minérios continuam onde estão
    const objFor = (t, x, y, i) => {
      const h = U.hash2(x, y, seed + 71), wet = wd[i] <= 1;
      const pick = table => { for (const [lim, id] of table) if (h < lim) return id; return 0; };
      if (t === T.SWAMP) return pick([[0.12, 24], [0.2, 25], [0.26, 26], [0.3, 27], [0.31, 19]]);
      if (t === T.DESERT) return wet ? pick([[0.25, 21], [0.32, 20]]) : pick([[0.035, 20], [0.05, 22], [0.058, 23], [0.06, 3], [0.064, 21]]);
      if (t === T.STEPPE) return pick([[0.03, 31], [0.075, 29], [0.085, 18], [0.095, 3], [0.1, wet ? 21 : 20]]);
      if (t === T.TUNDRA) return pick([[0.07, 2], [0.13, 28], [0.15, 3], [0.152, 30], [0.16, 6]]);
      return 0;
    };
    const set = (i, t, x, y, pond) => {
      this.tiles[i] = t;
      if (pond) { this.obj[i] = 0; return; }
      if (this.obj[i] && KEEP_OBJ.includes(this.obj[i])) return;
      const o = objFor(t, x, y, i); this.obj[i] = o; this.objHp[i] = o ? OBJ[o].hp : 0;
    };
    for (let i = 0; i < N; i++) {
      const t0 = this.tiles[i];
      if (this.sgrid[i] >= 0 || !(t0 === T.GRASS || t0 === T.FOREST || t0 === T.SAND || t0 === T.SNOW)) continue;
      const x = i % WORLD_W, y = (i / WORLD_W) | 0;
      const isl = V15 ? this.isleOf[i] : 0;
      const lat = V15 ? (isl === 1 ? (y - this.isleN.y0 + (U.fbm(nD, x / 15, y / 15, 3) - 0.5) * 30) / this.isleN.h * 0.75 + wob(x, y, 70) * 0.05 : 1)
        : (y - WORLD_PAD + (U.fbm(nD, x / 15, y / 15, 3) - 0.5) * 30) / IN + wob(x, y, 70) * 0.05;
      let t = t0;
      if (t0 === T.SNOW) { if (lat > 0.075) t = T.TUNDRA; }                                     // a borda da neve vira tundra
      else if (lat < 0.21) t = t0 === T.SAND ? T.SAND : T.TUNDRA;                                // norte frio
      else {
        const dd = !V15 || isl === 2 ? U.dist(x, y, dc.x, dc.y) / (1 + wob(x, y, 45) * 0.5) : 1e9;
        if (dd < sRs) t = dd < dRs && wd[i] > 1 ? T.DESERT : (t0 === T.SAND && wd[i] <= 1 ? T.SAND : T.STEPPE);   // deserto, estepe e margens de rio
        else {
          let md = 1e9; for (const m of marshes) md = Math.min(md, U.dist(x, y, m.x, m.y) / (1 + wob(x, y, 30) * 0.6));
          if (md < mR && t0 !== T.SAND && !nearTown(x, y, 11)) {
            const pond = md < mR * 0.18 || (md < mR * 0.8 && U.fbm(nS, x / 7, y / 7, 2) > 0.62);
            set(i, pond ? T.WATER : T.SWAMP, x, y, pond); continue;
          }
        }
      }
      if (t !== t0) set(i, t, x, y, false);
    }
    this.chunks = new Map();
  },
  // versão 9: 80% das colinas (as mais baixas) viram campo verde; os minérios e as cavernas continuam onde estão
  greenHills() {
    const N = WORLD_W * WORLD_H, hills = [];
    for (let i = 0; i < N; i++) if (this.tiles[i] === T.HILL) hills.push(this.elev[i]);
    if (!hills.length) return;
    hills.sort((a, b) => a - b);
    // versão 11: nenhuma colina fica (o mapa sem montanhas); os minérios e as pedras continuam no lugar
    const keep = (this.terrainV || 0) >= 11 ? Infinity : hills[Math.floor(hills.length * 0.8)];
    for (let i = 0; i < N; i++) if (this.tiles[i] === T.HILL && this.elev[i] < keep) this.tiles[i] = T.GRASS;
  },
  // versão 11: os lagos do meio do continente viram campo. Agora fica só o lago maior (e o mar; as poças do pântano
  // nascem depois, em biomes): os rios e os lagos menores secam; as pontes que sobravam sobre o leito seco viram estrada e a beira do que restou de água vira areia.
  fewerLakes() {
    const W = WORLD_W, H = WORLD_H, N = W * H, t = this.tiles;
    const wet = k => k === T.WATER || k === T.DEEP || k === T.BRIDGE;
    const nb = (c, f) => { const x = c % W, y = (c / W) | 0; for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H) f(ny * W + nx); } };
    // o mar aberto: o fundo do mar ligado à borda do mapa
    const ocean = new Uint8Array(N), q = [];
    for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0; if (t[i] === T.DEEP && (x === 0 || y === 0 || x === W - 1 || y === H - 1)) { ocean[i] = 1; q.push(i); } }
    for (let h = 0; h < q.length; h++) nb(q[h], j => { if (!ocean[j] && t[j] === T.DEEP) { ocean[j] = 1; q.push(j); } });
    // a água rasa do mar: ligada ao mar aberto e baixa como o mar (os rios correm mais alto; a foz baixa fica com o mar)
    const sea = new Uint8Array(N), q3 = [];
    for (let i = 0; i < N; i++) if (ocean[i]) { sea[i] = 1; q3.push(i); }
    for (let h = 0; h < q3.length; h++) nb(q3[h], j => { if (!sea[j] && wet(t[j]) && this.elev[j] < 0.335) { sea[j] = 1; q3.push(j); } });
    // versão nova: terra firme no continente — só o mar e o lago maior ficam (rios e lagos menores secam)
    const inland = i => wet(t[i]) && !ocean[i] && !sea[i];
    // lago = parte larga da água do continente (os rios, finos, continuam)
    const lake = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (!inland(i)) continue;
      const x = i % W, y = (i / W) | 0; let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.inb(x + dx, y + dy) && inland((y + dy) * W + x + dx)) n++;
      if (n >= 5) lake[i] = 1;
    }
    for (let i = 0; i < N; i++) if (lake[i] === 1) nb(i, j => { if (!lake[j] && inland(j)) lake[j] = 2; }); // a beira do lago também
    const comp = new Int32Array(N).fill(-1), lakes = [];
    for (let i = 0; i < N; i++) {
      if (comp[i] >= 0 || !lake[i]) continue;
      const id = lakes.length, list = [i]; comp[i] = id;
      for (let k = 0; k < list.length; k++) nb(list[k], j => { if (comp[j] < 0 && lake[j]) { comp[j] = id; list.push(j); } });
      lakes.push(list);
    }
    lakes.sort((a, b) => b.length - a.length);
    const dry = new Uint8Array(N);
    const keep = new Uint8Array(N); if (lakes[0]) for (const i of lakes[0]) keep[i] = 1;
    for (let i = 0; i < N; i++) if (inland(i) && !keep[i] && this.sgrid[i] < 0) dry[i] = 1;
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (!dry[i]) continue;
      const x = i % W, y = (i / W) | 0;
      let snow = 0, land = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const k = this.tile(x + dx, y + dy); if (k === T.SNOW) snow++; else if (k === T.GRASS || k === T.FOREST || k === T.SAND || k === T.HILL) land++; }
      t[i] = t[i] === T.BRIDGE ? T.ROAD : snow > land ? T.SNOW : (U.hash2(x, y, 5) < 0.35 ? T.FOREST : T.GRASS);
      this.elev[i] = Math.max(this.elev[i], 0.4); this.obj[i] = 0; n++;
    }
    // margem de areia onde o campo novo encosta na água que ficou
    for (let i = 0; i < N; i++) if (dry[i] && (t[i] === T.GRASS || t[i] === T.FOREST)) { const x = i % W, y = (i / W) | 0; if (DIRS4.some(([dx, dy]) => { const k = this.tile(x + dx, y + dy); return k === T.WATER || k === T.DEEP; })) t[i] = T.SAND; }
    this.lakeStats = { lakes: lakes.length, kept: Math.min(1, lakes.length), dried: n };
  },
  // troca o terreno de um bloco (estradas) e redesenha o pedaço do mapa
  setTile(i, t) {
    this.tiles[i] = t;
    if (t === T.ROAD || t === T.BRIDGE) this.obj[i] = 0;
    const x = i % WORLD_W, y = (i / WORLD_W) | 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) this.chunks.delete(Math.floor((x + dx) / CH) + ',' + Math.floor((y + dy) / CH));
    this.miniPixel(i);
  },

  // ---------------------------------------------------------------- desenho do terreno
  // Repintar aos poucos: quando a estação muda ou uma obra apaga os pedaços guardados (World.chunks), a tela inteira
  // precisaria ser repintada num quadro só (meio segundo parado). Por isso cada pedaço pintado também fica em chunkOld,
  // que ninguém apaga: durante o desenho do jogo (chunkLazy), passado o tempo do quadro (CHUNK_BUDGET ms), o pedaço
  // antigo aparece mais um quadro e o novo é pintado no seguinte. chunkOld só vale no mesmo mapa e lugar (ao entrar
  // numa caverna ou numa batalha, ou ao gerar o mundo, ele é esquecido; num cômodo, só o pedaço do cômodo).
  chunkOld: new Map(), chunkOldCtx: null, chunkLazy: false, chunkSpent: 0,
  chunkCtx() {
    // (os cômodos ficam no mar reservado: o chão de fora continua valendo dentro deles)
    const pl = typeof G !== 'undefined' ? (G.place && G.place.kind !== 'room' ? 'p' : '') + (G.dungeon ? 'd' : '') : '';
    if (this.chunkOldCtx && this.chunkOldCtx.tiles === this.tiles && this.chunkOldCtx.pl === pl) return;
    this.chunkOld = new Map(); this.chunkOldCtx = { tiles: this.tiles, pl };
  },
  getChunk(cx, cy) {
    const key = cx + ',' + cy;
    let c = this.chunks.get(key);
    if (c) { this.chunks.delete(key); this.chunks.set(key, c); return c; }
    this.chunkCtx();
    const old = this.chunkOld.get(key);
    if (old && this.chunkLazy && this.chunkSpent >= CHUNK_BUDGET) return old;
    const t0 = performance.now();
    if (this.chunks.size > 220) this.chunks.delete(this.chunks.keys().next().value);
    c = document.createElement('canvas');
    c.width = c.height = CH * HALF;
    const g = c.getContext('2d');
    for (let ty = 0; ty < CH; ty++) for (let tx = 0; tx < CH; tx++) {
      const x = cx * CH + tx, y = cy * CH + ty;
      this.paintTile(g, x, y, tx * HALF, ty * HALF);
    }
    this.chunks.set(key, c);
    this.chunkOld.delete(key); this.chunkOld.set(key, c);
    if (this.chunkOld.size > 260) this.chunkOld.delete(this.chunkOld.keys().next().value);
    this.chunkSpent += performance.now() - t0;
    return c;
  },
  // cor do terreno na estação atual
  tileBase(t) {
    let base = TINFO[t].c;
    const sn = this.season, land = t === T.GRASS || t === T.FOREST || t === T.HILL || t === T.STEPPE || t === T.TUNDRA || t === T.SWAMP;
    if (sn === 0 && land && t !== T.TUNDRA) base = mixHex(base, '#6ec04a', t === T.STEPPE ? 0.15 : 0.25);
    if (sn === 2 && land) base = mixHex(base, t === T.HILL ? '#9a7a4a' : '#b08a3a', t === T.SWAMP ? 0.25 : 0.38);
    if (sn === 3 && (land || t === T.SAND)) base = mixHex(base, '#e6edf2', t === T.SWAMP ? 0.55 : 0.78);
    if (sn === 3 && t === T.WATER) base = '#b9d8ea';
    return base;
  },
  paintTile(g, x, y, px, py) {
    const t = this.tile(x, y);
    const r = U.mulberry32(((x * 73856093) ^ (y * 19349663) ^ this.seed) >>> 0);
    const sn = this.season, base = this.tileBase(t);
    g.fillStyle = U.shade(base, (r() - 0.5) * 0.05);
    g.fillRect(px, py, HALF, HALF);
    // transição suave: pontos da cor do bioma vizinho, mais densos junto da borda
    if (LAND_BLEND.includes(t)) for (const [dx, dy] of DIRS4) {
      const n = this.tile(x + dx, y + dy);
      if (n === t || !LAND_BLEND.includes(n)) continue;
      const nc = this.tileBase(n);
      for (let k = 0; k < 14; k++) {
        const depth = Math.floor(Math.pow(r(), 2) * 7), along = Math.floor(r() * HALF);
        const ix = dx === 1 ? HALF - 1 - depth : dx === -1 ? depth : along, iy = dy === 1 ? HALF - 1 - depth : dy === -1 ? depth : along;
        g.fillStyle = U.shade(nc, (r() - 0.5) * 0.08); g.fillRect(px + ix, py + iy, 1 + (r() < 0.3 ? 1 : 0), 1);
      }
    }
    const dot = (col, n, w = 1, h = 1) => { g.fillStyle = col; for (let k = 0; k < n; k++) g.fillRect(px + Math.floor(r() * (HALF - w + 1)), py + Math.floor(r() * (HALF - h + 1)), w, h); };
    switch (t) {
      case T.GRASS:
        dot(U.shade(base, -0.08), 5, 1, 2); dot(U.shade(base, 0.07), 3);
        if (r() < 0.06) dot(r() < 0.5 ? '#f4e36b' : '#f5f5f5', 1);
        break;
      case T.FOREST: dot(U.shade(base, -0.07), 7, 1, 2); dot(U.shade(base, 0.05), 3); break;
      case T.SAND: dot(U.shade(base, -0.08), 4); dot(U.shade(base, 0.06), 3); break;
      case T.WATER: if (sn === 3) { dot('#ffffff', 2, 4, 1); dot('#9ac0d8', 2, 3, 1); } else dot(U.shade(base, 0.1), 2, 3, 1); break;
      case T.DEEP: dot(U.shade(base, -0.05), 2, 4, 1); dot(U.shade(base, 0.06), 1, 3, 1); break;
      case T.HILL: dot(U.shade(base, -0.1), 2, 4, 1); dot(U.shade(base, 0.08), 3, 2, 1); break;
      case T.MOUNT: {
        g.fillStyle = U.shade(base, -0.08); g.fillRect(px, py + 10, HALF, 6);
        g.fillStyle = U.shade(base, 0.1);
        g.beginPath(); g.moveTo(px + 1, py + 14); g.lineTo(px + 8, py + 2); g.lineTo(px + 15, py + 14); g.fill();
        g.fillStyle = U.shade(base, -0.12);
        g.beginPath(); g.moveTo(px + 8, py + 2); g.lineTo(px + 15, py + 14); g.lineTo(px + 9, py + 14); g.fill();
        if (this.elev[this.idx(x, y)] > 0.74 || sn === 3) { g.fillStyle = '#f4f7f9'; g.beginPath(); g.moveTo(px + 5, py + 7); g.lineTo(px + 8, py + 2); g.lineTo(px + 11, py + 7); g.fill(); }
        break;
      }
      case T.SNOW: dot('#c9d6e2', 4); dot('#ffffff', 3); break;
      case T.SWAMP: {
        dot(U.shade(base, -0.16), 5, 2, 1); dot(U.shade(base, 0.08), 3);
        if (r() < 0.45) { const ox = Math.floor(r() * 10), oy = Math.floor(r() * 12); g.fillStyle = sn === 3 ? '#cfe0ea' : '#4f6f6a'; g.fillRect(px + ox, py + oy, 5, 2); g.fillStyle = sn === 3 ? '#ffffff' : '#7a9a90'; g.fillRect(px + ox + 1, py + oy, 2, 1); }
        g.fillStyle = U.shade(base, -0.25); for (let k = 0; k < 3; k++) { const ox = Math.floor(r() * 14); g.fillRect(px + ox, py + 9 + Math.floor(r() * 5), 1, 3); }
        break;
      }
      case T.DESERT: {
        // dunas: ondas de areia
        g.fillStyle = U.shade(base, 0.08); for (let k = 0; k < 2; k++) { const oy = 3 + k * 7 + Math.floor(r() * 3); for (let i = 0; i < HALF; i++) g.fillRect(px + i, py + oy + Math.round(Math.sin((x * HALF + i) * 0.35) * 1.2), 1, 1); }
        g.fillStyle = U.shade(base, -0.1); for (let k = 0; k < 2; k++) { const oy = 5 + k * 7 + Math.floor(r() * 3); for (let i = 0; i < HALF; i += 2) g.fillRect(px + i, py + oy + Math.round(Math.sin((x * HALF + i) * 0.35) * 1.2), 1, 1); }
        if (r() < 0.12) dot('#9a8a6a', 1, 2, 1);
        break;
      }
      case T.TUNDRA: dot(U.shade(base, -0.12), 4, 1, 2); dot('#c9c48e', 2); dot('#8a8f86', 1, 2, 1); if (r() < 0.3) dot('#e8eef2', 2); break;
      case T.STEPPE: dot(U.shade(base, 0.12), 4, 1, 2); dot(U.shade(base, -0.12), 4, 1, 2); if (r() < 0.08) dot('#d8c070', 1); break;
      case T.CFLOOR: dot(U.shade(base, -0.06), 5); dot(U.shade(base, 0.06), 3); if (r() < 0.05) dot('#6a5a48', 1, 2, 1); break;
      case T.CWALL:
        dot(U.shade(base, 0.06), 4, 2, 1); dot('#0e0c0a', 3);
        if (this.tile(x, y + 1) === T.CFLOOR) { g.fillStyle = '#2e2822'; g.fillRect(px, py + 11, HALF, 5); g.fillStyle = '#4a4036'; g.fillRect(px, py + 11, HALF, 1); }
        break;
      case T.ROAD: {
        const lv = this.roadLv ? this.roadLv[this.idx(x, y)] || 1 : 1;
        if (lv <= 1) { dot(U.shade(base, -0.12), 4); dot(U.shade(base, 0.08), 3); break; }
        if (lv === 2) { g.fillStyle = '#9a9286'; g.fillRect(px, py, HALF, HALF); dot('#7d766c', 9); dot('#b8b0a4', 6); dot('#6a645c', 3, 2, 1); break; }
        // pedra, calçada e estrada real: lajes (maiores e mais claras a cada nível)
        const c = lv === 3 ? '#8e8a84' : lv === 4 ? '#857f78' : '#c8bca4', m = lv === 5 ? '#8a7a5a' : '#5d5a54', sz = lv === 3 ? 8 : lv === 4 ? 4 : 8;
        g.fillStyle = m; g.fillRect(px, py, HALF, HALF);
        for (let j = 0; j < HALF; j += sz) for (let i = 0; i < HALF; i += sz) {
          const off = ((j / sz) & 1) && lv === 4 ? 2 : 0;
          g.fillStyle = U.shade(c, ((x * 3 + y * 7 + i + j) % 5 - 2) * 0.03); g.fillRect(px + i + off, py + j, sz - 1, sz - 1);
        }
        if (lv === 5) { const n = DIRS4.map(([dx, dy]) => this.tile(x + dx, y + dy) === T.ROAD); g.fillStyle = '#d8b860'; if (!n[2]) g.fillRect(px, py + HALF - 1, HALF, 1); if (!n[3]) g.fillRect(px, py, HALF, 1); if (!n[0]) g.fillRect(px + HALF - 1, py, 1, HALF); if (!n[1]) g.fillRect(px, py, 1, HALF); }
        break;
      }
      case T.WFLOOR: {
        // tábuas corridas: quatro por bloco, com emendas desencontradas
        const th = U.shade(this.roomTheme === 'castle' ? '#8a5a36' : base, 0.2); // madeira clara (interiores bem iluminados)
        for (let k = 0; k < 4; k++) { g.fillStyle = U.shade(th, ((x * 7 + y * 3 + k * 5) % 5 - 2) * 0.035); g.fillRect(px, py + k * 4, HALF, 4); g.fillStyle = U.shade(th, -0.2); g.fillRect(px, py + k * 4 + 3, HALF, 1); g.fillRect(px + ((x * 5 + k * 7 + y) % 4) * 4 + 1, py + k * 4, 1, 3); }
        dot(U.shade(th, 0.1), 2);
        break;
      }
      case T.SFLOOR: {
        // lajotas de pedra com rejunte (a catedral e o castelo têm lajotas mais claras)
        const sb = U.shade(this.roomTheme === 'castle' ? '#8e8a84' : this.roomTheme === 'chapel' ? '#a8a29a' : base, 0.16);
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.fillStyle = U.shade(sb, (((x * 2 + i) * 13 + (y * 2 + j) * 7) % 7 - 3) * 0.03); g.fillRect(px + i * 8, py + j * 8, 8, 8); }
        g.fillStyle = U.shade(sb, -0.3); g.fillRect(px, py + 7, HALF, 1); g.fillRect(px, py + 15, HALF, 1); g.fillRect(px + 7 + ((y & 1) ? 0 : 0), py, 1, HALF); g.fillRect(px + 15, py, 1, HALF);
        if (this.roomTheme === 'chapel' && ((x + y) & 1)) { g.fillStyle = 'rgba(40,30,20,0.12)'; g.fillRect(px, py, HALF, HALF); }
        break;
      }
      case T.IWALL: {
        const below = this.tile(x, y + 1), face = below === T.WFLOOR || below === T.SFLOOR;
        const stone = this.roomTheme === 'stone' || this.roomTheme === 'castle' || this.roomTheme === 'chapel';
        if (face) {
          // a parede do fundo vista de frente: reboco (ou pedra) em cima, lambri de madeira embaixo
          const up = stone ? (this.roomTheme === 'chapel' ? '#d8d0bc' : '#8f8a80') : '#c9b48e';
          g.fillStyle = up; g.fillRect(px, py, HALF, HALF);
          if (stone) { g.fillStyle = U.shade(up, -0.18); g.fillRect(px, py + 4, HALF, 1); g.fillRect(px, py + 9, HALF, 1); g.fillRect(px + ((x & 1) ? 4 : 11), py, 1, 4); g.fillRect(px + ((x & 1) ? 11 : 4), py + 5, 1, 4); }
          else { g.fillStyle = U.shade(up, -0.1); g.fillRect(px + (x % 3) * 5, py + 2, 1, 7); }
          g.fillStyle = stone ? '#5d5a54' : '#6b4a2e'; g.fillRect(px, py + 10, HALF, 6); g.fillStyle = stone ? '#77736c' : '#8a6040'; g.fillRect(px, py + 10, HALF, 1); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(px, py + 15, HALF, 1);
        } else {
          g.fillStyle = stone ? '#4a4540' : '#4a3424'; g.fillRect(px, py, HALF, HALF);
          g.fillStyle = stone ? '#6a655e' : '#6a4c34';
          if (below === T.IWALL || below === T.VOID) g.fillRect(px, py + HALF - 2, HALF, 2);
          const l = this.tile(x - 1, y), rr = this.tile(x + 1, y);
          if (l === T.WFLOOR || l === T.SFLOOR) g.fillRect(px, py, 2, HALF);
          if (rr === T.WFLOOR || rr === T.SFLOOR) g.fillRect(px + HALF - 2, py, 2, HALF);
        }
        break;
      }
      case T.VOID: break;
      case T.BRIDGE:
        g.fillStyle = U.shade(base, -0.15);
        for (let k = 0; k < HALF; k += 4) g.fillRect(px + k, py, 1, HALF);
        g.fillStyle = '#5a3a1a'; g.fillRect(px, py, HALF, 1); g.fillRect(px, py + HALF - 1, HALF, 1);
        break;
    }
    // espuma nas margens
    if ((t === T.WATER && sn !== 3) || t === T.DEEP) {
      g.fillStyle = 'rgba(220,240,255,0.55)';
      const land = n => n !== T.WATER && n !== T.DEEP && n !== T.BRIDGE;
      if (land(this.tile(x, y - 1))) g.fillRect(px, py, HALF, 1);
      if (land(this.tile(x, y + 1))) g.fillRect(px, py + HALF - 1, HALF, 1);
      if (land(this.tile(x - 1, y))) g.fillRect(px, py, 1, HALF);
      if (land(this.tile(x + 1, y))) g.fillRect(px + HALF - 1, py, 1, HALF);
    }
    // fronteiras dos territórios
    const tr = this.inb(x, y) ? this.terr[this.idx(x, y)] : -1;
    if (tr >= 0 && TINFO[t].walk && t !== T.CFLOOR && !this.nearPort(x, y)) { // (sem a linha em volta dos portos)
      g.fillStyle = U.rgba(CIV_DEFS[tr].color, 0.8);
      const other = (nx, ny) => this.inb(nx, ny) && this.terr[this.idx(nx, ny)] !== tr && this.tiles[this.idx(nx, ny)] !== T.DEEP;
      if (other(x, y - 1)) { g.fillRect(px + 1, py, 5, 1); g.fillRect(px + 9, py, 5, 1); }
      if (other(x, y + 1)) { g.fillRect(px + 1, py + HALF - 1, 5, 1); g.fillRect(px + 9, py + HALF - 1, 5, 1); }
      if (other(x - 1, y)) { g.fillRect(px, py + 1, 1, 5); g.fillRect(px, py + 9, 1, 5); }
      if (other(x + 1, y)) { g.fillRect(px + HALF - 1, py + 1, 1, 5); g.fillRect(px + HALF - 1, py + 9, 1, 5); }
    }
  },

  // o chão em volta de um porto (até 4 passos do prédio): a linha da fronteira não é desenhada ali
  nearPort(x, y) {
    const n = this.structs.length;
    if (this._portN !== n) { this._portN = n; this._ports = this.structs.filter(s => s && s.type === 'port' && !s.removed); }
    return this._ports.some(s => x >= s.x - 4 && x < s.x + s.w + 4 && y >= s.y - 4 && y < s.y + s.h + 4);
  },
  // ---------------------------------------------------------------- sprites dos recursos
  sprites: null,
  makeSprites() {
    const mk = (fn, w = 24, h = 32) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; };
    const circ = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    const shadow = g => { g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(12, 30, 8, 2.5, 0, 0, Math.PI * 2); g.fill(); };
    const S = [];
    S[1] = ['#2f7d32', '#3a8a3a', '#2b6e2b'].map(col => mk(g => {
      shadow(g);
      g.fillStyle = '#5b3a1e'; g.fillRect(10, 18, 4, 12); g.fillStyle = '#3f2814'; g.fillRect(12, 18, 2, 12);
      circ(g, 12, 13, 8, U.shade(col, -0.08)); circ(g, 7, 16, 5, U.shade(col, -0.1)); circ(g, 17, 16, 5, U.shade(col, -0.1));
      circ(g, 12, 11, 7, col); circ(g, 9, 9, 3, U.shade(col, 0.1));
    }));
    S[2] = ['#2d5e3a', '#335f40', '#28533a'].map(col => mk(g => {
      shadow(g);
      g.fillStyle = '#4a2f18'; g.fillRect(11, 24, 3, 6);
      for (let k = 0; k < 3; k++) {
        const y = 24 - k * 6, w = 10 - k * 2.5;
        g.fillStyle = U.shade(col, -0.05 + k * 0.04);
        g.beginPath(); g.moveTo(12 - w, y); g.lineTo(12, y - 10); g.lineTo(12 + w, y); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(12 - w + 2, y - 1, 3, 1);
      }
    }));
    const rock = (spots) => mk(g => {
      shadow(g);
      g.fillStyle = '#6e6e6e'; g.beginPath(); g.moveTo(3, 30); g.lineTo(5, 21); g.lineTo(11, 17); g.lineTo(18, 19); g.lineTo(21, 30); g.fill();
      g.fillStyle = '#9b9b9b'; g.beginPath(); g.moveTo(5, 22); g.lineTo(11, 17); g.lineTo(18, 19); g.lineTo(15, 23); g.lineTo(8, 24); g.fill();
      g.fillStyle = '#545454'; g.fillRect(13, 25, 6, 1);
      if (spots) { g.fillStyle = spots; [[8, 25], [14, 21], [11, 27], [17, 26], [7, 21]].forEach(([x, y]) => g.fillRect(x, y, 2, 2)); }
    });
    S[3] = [rock(null)]; S[4] = [rock('#d0763a')]; S[5] = [rock('#ffd84a')];
    S[6] = ['#5a3c8c', '#b2283a'].map(col => mk(g => {
      shadow(g);
      circ(g, 12, 25, 6, '#3f7d2a'); circ(g, 8, 26, 4, '#356b23'); circ(g, 16, 26, 4, '#356b23');
      g.fillStyle = col; [[9, 23], [13, 22], [15, 26], [10, 27], [12, 25]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
    }));
    // bétula: tronco branco com manchas e copa clara
    S[7] = ['#8fbf5a', '#a3c96a'].map(col => mk(g => {
      shadow(g);
      g.fillStyle = '#ecebe2'; g.fillRect(10, 15, 4, 15);
      g.fillStyle = '#2a2a2a'; g.fillRect(10, 18, 2, 1); g.fillRect(12, 22, 2, 1); g.fillRect(10, 26, 2, 1);
      circ(g, 12, 12, 7, U.shade(col, -0.1)); circ(g, 8, 14, 4, U.shade(col, -0.06)); circ(g, 16, 14, 4, U.shade(col, -0.06));
      circ(g, 12, 10, 5, col); g.fillStyle = '#e8f0a0'; g.fillRect(9, 8, 2, 2); g.fillRect(14, 11, 2, 2);
    }));
    // teixo: copa escura e densa, tronco avermelhado
    S[8] = [mk(g => {
      shadow(g);
      g.fillStyle = '#7a3a22'; g.fillRect(10, 20, 4, 10);
      g.fillStyle = '#1f4524'; g.beginPath(); g.ellipse(12, 15, 9, 11, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a5a2e'; g.beginPath(); g.ellipse(11, 12, 6, 8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c0283a'; [[8, 16], [15, 12], [13, 20], [10, 9]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    })];
    // macieira
    S[9] = [mk(g => {
      shadow(g);
      g.fillStyle = '#6b4423'; g.fillRect(10, 18, 4, 12);
      circ(g, 12, 13, 8, '#3f7f2a'); circ(g, 7, 15, 5, '#3a7526'); circ(g, 17, 15, 5, '#3a7526'); circ(g, 12, 10, 6, '#4f8f30');
      g.fillStyle = '#e0302a'; [[8, 12], [14, 9], [16, 15], [11, 16], [6, 16], [12, 6]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
    })];
    // carvalho ancião: maior, com musgo
    S[10] = [mk(g => {
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(16, 38, 13, 3.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#4a2e16'; g.fillRect(12, 22, 8, 16); g.fillRect(9, 34, 14, 4);
      g.fillStyle = '#3a2410'; g.fillRect(16, 22, 3, 16);
      g.fillStyle = '#6a8a3a'; g.fillRect(12, 26, 2, 4);
      circ(g, 16, 16, 12, '#1f4a1c'); circ(g, 7, 20, 7, '#1f4a1c'); circ(g, 25, 20, 7, '#1f4a1c');
      circ(g, 15, 13, 9, '#2a5a24'); circ(g, 11, 10, 4, '#3a6e2e'); circ(g, 21, 15, 4, '#346a2a');
      g.fillStyle = '#c9e07a'; [[10, 9], [20, 13], [14, 18], [6, 19]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
    }, 32, 40)];
    // coqueiro
    S[11] = [mk(g => {
      shadow(g);
      g.fillStyle = '#8a6a3a';
      for (let k = 0; k < 8; k++) g.fillRect(11 + Math.round(Math.sin(k * 0.35) * 2), 29 - k * 2.4, 3, 3);
      g.fillStyle = '#6a4a26'; for (let k = 0; k < 8; k++) g.fillRect(11 + Math.round(Math.sin(k * 0.35) * 2), 30 - k * 2.4, 3, 1);
      g.strokeStyle = '#4f9a36'; g.lineWidth = 2.5; g.lineCap = 'round';
      for (const [dx, dy] of [[-9, 3], [9, 4], [-6, -4], [6, -5], [0, -7]]) { g.beginPath(); g.moveTo(13, 10); g.quadraticCurveTo(13 + dx * 0.6, 6 + dy * 0.4, 13 + dx, 10 + dy); g.stroke(); }
      circ(g, 12, 12, 1.8, '#6b4a22'); circ(g, 15, 12, 1.8, '#6b4a22');
    })];
    S[12] = [rock('#1a1a1a')]; S[13] = [rock('#3fae8a')]; S[14] = [rock('#c8d4dc')]; S[15] = [rock('#f4f8ff')];
    // gemas: cristais roxos e azuis
    S[16] = [mk(g => {
      shadow(g);
      g.fillStyle = '#6e6e6e'; g.beginPath(); g.moveTo(3, 30); g.lineTo(6, 23); g.lineTo(18, 22); g.lineTo(21, 30); g.fill();
      const cr = (x, h, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - 2.5, 27); g.lineTo(x, 27 - h); g.lineTo(x + 2.5, 27); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - 1, 27 - h + 3, 1, h - 5); };
      cr(8, 10, '#a05cf0'); cr(12, 14, '#c07cff'); cr(16, 9, '#4ec0f0');
    })];
    // argila: monte baixo e liso
    S[17] = [mk(g => {
      g.fillStyle = '#8a4a26'; g.beginPath(); g.ellipse(12, 28, 9, 3.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b5653a'; g.beginPath(); g.ellipse(12, 27, 8, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d08454'; g.fillRect(8, 26, 4, 1); g.fillRect(13, 27, 3, 1);
    })];
    // linho: tufos altos com flores azuis
    S[18] = [mk(g => {
      g.strokeStyle = '#5a8f3a'; g.lineWidth = 1;
      for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(7 + k * 2, 30); g.lineTo(6 + k * 2.4, 20 + (k % 3) * 2); g.stroke(); }
      g.fillStyle = '#6a8fd0'; [[6, 19], [10, 21], [13, 19], [17, 22], [8, 23]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
    })];
    // erva medicinal
    S[19] = [mk(g => {
      circ(g, 12, 27, 4, '#4f9a3a'); circ(g, 9, 28, 3, '#468c32'); circ(g, 15, 28, 3, '#468c32');
      g.fillStyle = '#f2f2f2'; [[10, 24], [13, 23], [15, 26]].forEach(([x, y]) => g.fillRect(x, y, 2, 2));
      g.fillStyle = '#ffd84a'; g.fillRect(13, 23, 1, 1);
    })];
    if (this.biomeSprites) this.biomeSprites(S, this.season); // recursos dos biomas (biomes.js)
    const sn = this.season;
    if (sn === 2 || sn === 3) for (const k of [1, 2, 6, 7, 8, 9, 10, 11]) S[k] = S[k].map(c => this.seasonize(c, sn, k));
    if (sn === 0) for (const k of [1, 7, 9]) S[k] = S[k].map(c => this.seasonize(c, sn, k));
    this.sprites = S;
  },
  // pinta folhas de laranja no outono, flores na primavera e neve no inverno
  seasonize(src, sn, kind) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    const img = g.getImageData(0, 0, c.width, c.height), d = img.data, w = c.width;
    const autumn = [[200, 112, 42], [216, 150, 40], [168, 72, 40], [190, 90, 30]];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2], a = d[i + 3];
      if (a < 200 || gg < r + 8 || gg < b) continue; // só as folhas verdes
      const px = (i / 4) % w, py = Math.floor(i / 4 / w);
      if (sn === 2 && kind !== 2) { const p = autumn[(px * 7 + py * 3) % 4]; const l = gg / 160; d[i] = p[0] * l; d[i + 1] = p[1] * l; d[i + 2] = p[2] * l; }
      if (sn === 3) {
        const above = py > 0 ? d[i - w * 4 + 3] : 0;
        if (above < 100 || (py > 1 && d[i - w * 8 + 3] < 100)) { d[i] = 240; d[i + 1] = 246; d[i + 2] = 250; }
        else if (kind !== 2) { const m = (r + gg + b) / 3; d[i] = m * 0.75 + 30; d[i + 1] = m * 0.8 + 30; d[i + 2] = m * 0.75 + 30; }
      }
      if (sn === 0) {
        const h = U.hash2(px, py, kind * 31 + 7);
        if (kind === 9 && h < 0.07) { d[i] = 255; d[i + 1] = 205; d[i + 2] = 225; }       // flores de macieira
        else if (kind === 7 && h < 0.05) { d[i] = 236; d[i + 1] = 214; d[i + 2] = 96; }   // amentilhos da bétula
        else if (kind === 1 && h < 0.04) { d[i] = 150; d[i + 1] = 214; d[i + 2] = 96; }   // brotos claros do carvalho
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  },
  drawObj(ctx, i, sx, sy) {
    if (!this.sprites) this.makeSprites();
    const t = this.obj[i];
    const vars = this.sprites[t];
    const v = vars[i % vars.length];
    let ox = 0;
    const sh = this.shakes.get(i);
    if (sh > 0) ox = Math.sin(sh * 60) * 2;
    const w = v.width * 2, h = v.height * 2;
    // as árvores, pedras e plantas saem todas da mesma folha (atlas): a placa de vídeo junta as cópias seguidas numa
    // só, em vez de uma cópia por desenhinho (numa floresta eram centenas por quadro)
    const A = this.objAtlas(this.sprites), r = A && A.at.get(v);
    if (r) ctx.drawImage(A.cv, r.x, r.y, v.width, v.height, sx + 16 - w / 2 + ox, sy + 32 - h, w, h);
    else ctx.drawImage(v, sx + 16 - w / 2 + ox, sy + 32 - h, w, h);
  },
  // a folha com todos os desenhos de uma estação (prateleiras de 1024 pontos de largura, 2 pontos vazios entre eles)
  objAtlas(S) {
    const M = this._atlas || (this._atlas = new WeakMap());
    if (M.has(S)) return M.get(S);
    const list = []; for (const vars of S) if (vars) for (const v of vars) if (v && v.width && !list.includes(v)) list.push(v);
    const W = 1024, PAD = 2, at = new Map(); let x = PAD, y = PAD, rowH = 0;
    for (const v of list.slice().sort((a, b) => b.height - a.height)) {
      if (x + v.width + PAD > W) { x = PAD; y += rowH + PAD; rowH = 0; }
      at.set(v, { x, y }); x += v.width + PAD; rowH = Math.max(rowH, v.height);
    }
    const H = y + rowH + PAD;
    if (!list.length || H > 4096) { M.set(S, null); return null; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); for (const [v, r] of at) g.drawImage(v, r.x, r.y);
    const A = { cv, at }; M.set(S, A); return A;
  },

  // ---------------------------------------------------------------- construções
  // é muro (de qualquer tipo) nesta casa?
  wallAt(x, y) {
    if (!this.inb(x, y)) return false;
    const id = this.sgrid[this.idx(x, y)], o = id >= 0 && this.structs[id];
    if (this.tiles[this.idx(x, y)] === T.CWALL) return true; // o muro da cidade (capital) também emenda
    return !!o && !o.removed && !o.hidden && (o.type === 'wall_wood' || o.type === 'wall_stone' || o.type === 'vwall');
  },
  // muro que se liga aos vizinhos: cada lado com muro ganha um "braço" até a borda; onde um muro horizontal
  // encontra um vertical (canto de 90°, T ou cruz) nasce uma torrezinha
  drawWall(ctx, s, X, Y, stone) {
    const has = s.x !== undefined, n = has && this.wallAt(s.x, s.y - 1), so = has && this.wallAt(s.x, s.y + 1), w = has && this.wallAt(s.x - 1, s.y), e = has && this.wallAt(s.x + 1, s.y);
    const vert = n || so, hor = w || e || !vert;
    const R = (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(X + x), Math.round(Y + y), ww, hh); };
    // com vizinho, o trecho avança 1 pixel sobre ele: sem fresta clara entre um bloco e outro
    const L = hor ? (w ? -1 : !e ? 0 : 10) : 10, Rt = hor ? (e ? 33 : !w ? 32 : 22) : 22; // trecho horizontal (de L a Rt)
    const T = n ? -1 : 6, B = so ? 33 : 26; // trecho vertical (de T a B)
    if (!stone) {
      // paliçada: estacas lado a lado (horizontal) ou empilhadas (vertical)
      if (vert) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(X + 25, Y + T, 3, B - T);
        for (let y = T; y < B; y += 6) R(7, y, 18, 5, (y / 6) % 2 ? '#7a5230' : '#8b5f38');
        R(7, T, 2, B - T, '#5a3a1e'); R(23, T, 2, B - T, '#5a3a1e');
        if (!n) { ctx.fillStyle = '#6b4420'; ctx.beginPath(); ctx.moveTo(X + 7, Y + T); ctx.lineTo(X + 16, Y + T - 6); ctx.lineTo(X + 25, Y + T); ctx.fill(); }
      }
      if (hor) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(X + L, Y + 28, Rt - L, 4);
        for (let x = L; x < Rt; x += 7) {
          const ww = Math.min(6, Rt - x);
          R(x, 4, ww, 26, (x / 7 | 0) % 2 ? '#7a5230' : '#8b5f38');
          ctx.fillStyle = '#6b4420'; ctx.beginPath(); ctx.moveTo(X + x, Y + 4); ctx.lineTo(X + x + ww / 2, Y - 2); ctx.lineTo(X + x + ww, Y + 4); ctx.fill();
        }
        R(L, 14, Rt - L, 3, '#5a3a1e');
      }
    } else {
      // muro de pedra: face com fiadas de pedra e ameias no alto
      const face = (x, y, ww, hh) => { R(x, y, ww, hh, '#8b8d93'); for (let k = y + 8; k < y + hh; k += 8) R(x, k, ww, 1, '#6e7076'); R(x, y + hh - 3, ww, 3, '#5f6167'); };
      if (vert) { face(8, T, 16, B - T); R(8, T, 2, B - T, '#a5a7ad'); R(22, T, 2, B - T, '#6e7076'); if (!n) { R(8, T - 4, 6, 4, '#a5a7ad'); R(18, T - 4, 6, 4, '#a5a7ad'); } }
      if (hor) { face(L, 6, Rt - L, 24); R(L, 6, Rt - L, 3, '#a5a7ad'); for (let x = L; x < Rt; x += 8) R(x, 1, Math.min(5, Rt - x), 5, '#a5a7ad'); }
    }
    if (vert && (w || e)) this.drawWallTower(ctx, X, Y, stone);
  },
  // torrezinha na emenda dos muros
  drawWallTower(ctx, X, Y, stone) {
    const R = (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(X + x), Math.round(Y + y), ww, hh); };
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X + 5, Y + 28, 24, 5);
    if (stone) {
      R(5, -8, 22, 38, '#8b8d93'); R(5, -8, 3, 38, '#a5a7ad'); R(24, -8, 3, 38, '#6e7076');
      for (let k = 0; k < 30; k += 8) R(5, k, 22, 1, '#6e7076');
      for (let x = 4; x < 28; x += 6) R(x, -14, 4, 6, '#a5a7ad');
      R(14, 6, 4, 8, '#2a2622');
    } else {
      R(6, -6, 20, 36, '#7a5230'); for (let k = -6; k < 30; k += 6) R(6, k, 20, 1, '#5a3a1e');
      R(6, -6, 2, 36, '#8b5f38'); R(24, -6, 2, 36, '#5a3a1e');
      ctx.fillStyle = '#8a3a22'; ctx.beginPath(); ctx.moveTo(X + 3, Y - 6); ctx.lineTo(X + 16, Y - 22); ctx.lineTo(X + 29, Y - 6); ctx.fill();
      ctx.fillStyle = '#6a2a18'; ctx.fillRect(X + 3, Y - 7, 26, 2);
      R(14, 6, 4, 7, '#2a1a0e');
    }
  },
  drawStruct(ctx, s, X, Y, time) {
    const w = s.w * TILE, h = s.h * TILE;
    const civ = typeof s.owner === 'number' ? s.owner : -1;
    const ruledByPlayer = civ >= 0 && G.civs[civ] && G.civs[civ].ruler === 'player';
    const ccol = civ >= 0 ? Game.civColor(civ) : PLAYER_COLOR;
    const roofCol = civ >= 0 ? (ruledByPlayer && !Heraldry.customColor(civ) ? '#a8791a' : CIV_DEFS[civ].roof) : '#8a5a1a';
    const AR = Arch.of(civ); // o estilo da cultura do reino dono (js/arquitetura.js)
    // bandeira do reino num mastro (castelos e arenas)
    const banner = (fx, fy, bw) => { if (civ < 0) { flag(fx, fy, ccol); return; } R(fx, fy - 20, 2, 20, '#3a2a1a'); Heraldry.drawFlag(ctx, X + fx + 2, Y + fy - 20, bw || 15, (bw || 15) * 0.66, civ, time); };
    const R = (x, y, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(X + x), Math.round(Y + y), ww, hh); };
    const shadow = () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + 4, Y + h - 6, w - 4, 8); };
    const roof = (x, y, ww, hh, col) => Arch.roof(ctx, X, Y, x, y, ww, hh, col, AR);
    const flame = (fx, fy, sc) => {
      const f = Math.sin(time * 18 + fx) * 1.5;
      ctx.fillStyle = '#ff7b1c'; ctx.beginPath(); ctx.moveTo(X + fx - 5 * sc, Y + fy); ctx.lineTo(X + fx + f, Y + fy - 13 * sc); ctx.lineTo(X + fx + 5 * sc, Y + fy); ctx.fill();
      ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.moveTo(X + fx - 2.5 * sc, Y + fy); ctx.lineTo(X + fx - f * 0.5, Y + fy - 7 * sc); ctx.lineTo(X + fx + 2.5 * sc, Y + fy); ctx.fill();
    };
    const flag = (fx, fy, col) => {
      R(fx, fy - 18, 2, 18, '#3a2a1a');
      const wv = Math.sin(time * 4 + fx) * 2;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(X + fx + 2, Y + fy - 18); ctx.lineTo(X + fx + 14, Y + fy - 15 + wv); ctx.lineTo(X + fx + 2, Y + fy - 10); ctx.fill();
    };
    const house = (wallCol, rc) => {
      shadow();
      const lit = G.darkness > 0.2 && ((s.type !== 'vhouse' && s.type !== 'tavern') || Routine.lit(s));
      Arch.house(ctx, X, Y, w, h, wallCol, rc, AR, lit, 0.85 + Math.sin(time * 3 + s.id) * 0.15);
      roof(4, 2, w - 8, 24, rc);
    };

    switch (s.type) {
      case 'port': {
        // a casa do porto: igual de todos os lados (o píer, de tábuas sobre a água, sai do lado do mar — js/life.js
        // Ports.carve — e é desenhado no chão). Armazém de madeira sobre base de pedra, portão duplo no meio com a
        // âncora em cima, janelas dos dois lados, barris e caixotes nas pontas e a bandeira do reino no telhado.
        shadow();
        R(6, 76, w - 12, 16, '#6e6a62'); for (let k = 10; k < w - 10; k += 14) R(k, 78 + (k % 28 ? 6 : 0), 12, 1, '#56524b');
        R(10, 30, w - 20, 48, '#9a7444'); for (let k = 36; k < 76; k += 8) R(10, k, w - 20, 1, '#7a5a30');
        R(10, 30, 3, 48, '#6a4a26'); R(w - 13, 30, 3, 48, '#6a4a26'); R(w / 2 - 2, 30, 4, 22, '#6a4a26');
        roof(4, 6, w - 8, 28, roofCol);
        const dx = w / 2 - 13; R(dx, 54, 26, 36, '#3e2712'); R(dx + 2, 56, 10, 34, '#5a3a1c'); R(dx + 14, 56, 10, 34, '#5a3a1c');
        R(dx + 11, 70, 1.5, 3, '#c9a24a'); R(dx + 13.5, 70, 1.5, 3, '#c9a24a');
        for (const wx of [22, w - 38]) { R(wx, 44, 16, 12, '#2a1a0e'); R(wx + 7, 44, 2, 12, '#6a4a26'); R(wx, 49, 16, 2, '#6a4a26'); R(wx - 1, 56, 18, 2, '#5a3a1c'); }
        ctx.font = '15px serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f2e6c8'; ctx.fillText('⚓', X + w / 2, Y + 50); ctx.textAlign = 'left';
        // barris (à esquerda) e caixotes (à direita)
        for (const [bx, by] of [[12, 80], [24, 82]]) { R(bx, by, 10, 12, '#7a4f26'); R(bx, by + 3, 10, 1.5, '#3a2a1a'); R(bx, by + 8, 10, 1.5, '#3a2a1a'); }
        for (const [cx, cy] of [[w - 34, 80], [w - 22, 82]]) { R(cx, cy, 11, 11, '#a07a46'); R(cx, cy, 11, 1.5, '#6a4a26'); R(cx + 5, cy, 1.5, 11, '#6a4a26'); }
        banner(w / 2 - 1, 6);
        break;
      }
      case 'cemetery': {
        R(4, 6, w - 8, h - 10, 'rgba(30,50,25,0.28)');
        // cipreste
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X + w - 18, Y + 40, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        R(w - 20, 26, 4, 14, '#4a3420');
        ctx.fillStyle = '#24402a'; ctx.beginPath(); ctx.ellipse(X + w - 18, Y + 14, 8, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2f5534'; ctx.beginPath(); ctx.ellipse(X + w - 20, Y + 10, 4, 13, 0, 0, Math.PI * 2); ctx.fill();
        // lápides: as da família primeiro, depois as antigas
        const fam = civ >= 0 ? Graves.inCiv(civ) : [], slots = [];
        for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) slots.push([18 + c * 26 + (r % 2) * 8, 24 + r * 30]);
        const n = Math.min(slots.length, Math.max(6, fam.length + 4));
        for (let k = 0; k < n; k++) {
          const [gx, gy] = slots[k]; if (gx > w - 34 && gy < 50) continue;
          const mine = k < fam.length, gr = mine ? fam[fam.length - 1 - k] : null, old = !mine;
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + gx - 1, Y + gy + 16, 16, 3);
          R(gx + 1, gy + 14, 12, 4, '#5a4632');                                 // terra do túmulo
          const sc = gr && gr.kind === 'hero' ? '#c8c2b4' : old ? '#7e8078' : '#a8aaa4';
          R(gx + 2, gy + 3, 10, 12, sc); ctx.fillStyle = sc; ctx.beginPath(); ctx.arc(X + gx + 7, Y + gy + 4, 5, Math.PI, 0); ctx.fill();
          R(gx + 10, gy + 3, 2, 12, U.shade(sc, -0.2));
          ctx.fillStyle = U.shade(sc, -0.35); ctx.fillRect(X + gx + 6, Y + gy + 3, 2, 7); ctx.fillRect(X + gx + 4, Y + gy + 5, 6, 2);
          if (old) { ctx.fillStyle = '#5a7a3a'; ctx.fillRect(X + gx + 2, Y + gy + 12, 4, 2); ctx.fillRect(X + gx + 9, Y + gy + 9, 2, 3); }
          if (gr && gr.kind === 'hero') { ctx.fillStyle = '#e8b923'; ctx.fillRect(X + gx + 4, Y + gy - 2, 6, 2); }
          if (gr && gr.flowers !== undefined && G.day - gr.flowers < 3) { ctx.fillStyle = '#d0304a'; ctx.fillRect(X + gx + 3, Y + gy + 15, 2, 2); ctx.fillStyle = '#f0e040'; ctx.fillRect(X + gx + 8, Y + gy + 15, 2, 2); }
        }
        // cerca de ferro com portão no meio, embaixo
        const post = (px, py) => { R(px, py - 8, 2, 10, '#2e2e34'); R(px - 1, py - 10, 4, 2, '#4a4a52'); };
        for (let x = 2; x <= w - 4; x += 12) { post(x, 10); if (Math.abs(x + 1 - w / 2) > 12) post(x, h - 2); }
        for (let y = 10; y <= h - 2; y += 12) { post(2, y); post(w - 4, y); }
        R(2, 4, w - 4, 2, '#2e2e34'); R(2, h - 8, w / 2 - 14, 2, '#2e2e34'); R(w / 2 + 12, h - 8, w / 2 - 14, 2, '#2e2e34');
        R(2, 4, 2, h - 6, '#2e2e34'); R(w - 4, 4, 2, h - 6, '#2e2e34');
        ctx.strokeStyle = '#2e2e34'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X + w / 2, Y + h - 10, 12, Math.PI, 0); ctx.stroke();
        R(w / 2 - 1, h - 26, 2, 6, '#2e2e34'); R(w / 2 - 3, h - 24, 6, 2, '#2e2e34');
        break;
      }
      case 'pcastle': case 'castle': {
        shadow();
        const [stone, dark, keepCol, towerCol] = Arch.stone(AR);
        R(10, 34, w - 20, h - 44, '#9c8f74');                        // pátio
        R(10, 26, w - 20, 12, stone); R(10, 36, w - 20, 4, dark);     // muralha norte
        R(10, 26, 12, h - 36, stone); R(w - 22, 26, 12, h - 36, stone);
        R(10, h - 26, w - 20, 16, stone); R(10, h - 12, w - 20, 4, dark); // muralha sul
        for (let k = 12; k < w - 12; k += 10) { R(k, 21, 6, 5, stone); R(k, h - 31, 6, 5, stone); }
        // torre de menagem
        const kx = w / 2 - 38;
        R(kx, 40, 76, 70, keepCol); R(kx, 104, 76, 6, dark);
        R(kx + 30, 80, 16, 30, '#4a3220');
        R(kx + 10, 58, 8, 12, '#2a2a3a'); R(kx + 58, 58, 8, 12, '#2a2a3a');
        roof(kx, 14, 76, 30, roofCol);
        banner(w / 2 - 1, 16, 20);
        // torres
        for (const [tx, ty] of [[4, 18], [w - 32, 18], [4, h - 48], [w - 32, h - 48]]) {
          R(tx, ty + 10, 28, 34, towerCol); R(tx, ty + 40, 28, 4, dark);
          R(tx + 11, ty + 22, 6, 8, '#2a2a3a');
          Arch.tower(ctx, X, Y, tx, ty, roofCol, AR);
          banner(tx + 13, ty - 8);
        }
        // portão
        R(w / 2 - 16, h - 30, 32, 26, '#2d2014');
        ctx.fillStyle = '#6b5a3a'; for (let k = 0; k < 4; k++) ctx.fillRect(X + w / 2 - 14 + k * 8, Y + h - 30, 2, 26);
        R(w / 2 - 16, h - 18, 32, 2, '#6b5a3a');
        if (s.gateBroken) {
          // portão arrombado: buraco escuro, tábuas e pedras pelo chão
          R(w / 2 - 18, h - 32, 36, 28, '#120c06');
          ctx.fillStyle = '#6b5a3a'; ctx.save(); ctx.translate(X + w / 2 - 8, Y + h - 6); ctx.rotate(0.5); ctx.fillRect(-12, -2, 24, 4); ctx.restore();
          ctx.save(); ctx.translate(X + w / 2 + 10, Y + h - 4); ctx.rotate(-0.3); ctx.fillRect(-10, -2, 20, 4); ctx.restore();
          for (const [ox, oy] of [[-24, -2], [20, 0], [-6, 2], [28, -6]]) R(w / 2 + ox, h + oy - 4, 6, 4, '#7d7f86');
        }
        // tochas
        flame(w / 2 - 22, h - 20, 0.6); flame(w / 2 + 22, h - 20, 0.6);
        // brasão do reino sobre o portão
        if (civ >= 0) Heraldry.drawArms(ctx, X + w / 2, Y + h - 42, 18, civ);
        break;
      }
      case 'vhouse':
        if (s.ruined) {
          shadow();
          R(6, 30, w - 12, h - 34, '#7a6a52'); R(10, 26, 14, 8, '#6a5a42'); R(w - 22, 34, 12, 6, '#5a4a36');
          ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(X + 6, Y + 30); ctx.lineTo(X + 20, Y + 14); ctx.lineTo(X + 30, Y + 30); ctx.fill();
          R(w / 2 - 5, h - 20, 10, 16, '#1a120a'); R(8, h - 8, 10, 4, '#8a8a8a'); R(w - 18, h - 6, 8, 3, '#6a6a6a');
        } else house('#d8c39a', roofCol);
        break;
      case 'well': {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + 3, Y + 26, 26, 5);
        R(5, 14, 22, 14, '#8b8d93'); R(5, 14, 22, 3, '#a5a7ad'); R(9, 17, 14, 4, '#2a4a6a');
        R(5, 0, 3, 16, '#6b4423'); R(24, 0, 3, 16, '#6b4423'); R(3, -2, 26, 4, roofCol);
        break;
      }
      case 'vwall': this.drawWall(ctx, s, X, Y, true); break; // muralha da vila: igual ao muro de pedra
      case 'oven': {
        shadow();
        R(4, 10, w - 8, 20, '#9a6a4a'); R(4, 10, w - 8, 3, '#b07a5a');
        for (let k = 14; k < 30; k += 5) R(4, k, w - 8, 1, '#7a4a32');
        ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(X + w / 2, Y + 26, 9, Math.PI, 0); ctx.fill();
        ctx.fillStyle = U.rgba('#ff7a1c', 0.6 + Math.sin(time * 8) * 0.2); ctx.beginPath(); ctx.arc(X + w / 2, Y + 27, 6, Math.PI, 0); ctx.fill();
        R(w - 14, -4, 8, 14, '#7a4a32');
        break;
      }
      case 'brewery': {
        shadow();
        R(4, 22, w - 8, h - 26, '#8a6a42'); roof(2, 6, w - 4, 18, '#5a3a1e');
        for (const bx of [10, 34]) { R(bx, h - 22, 16, 18, '#7a4a22'); R(bx, h - 18, 16, 2, '#4a2a12'); R(bx, h - 9, 16, 2, '#4a2a12'); }
        break;
      }
      case 'coop': {
        shadow();
        R(6, 26, w - 12, h - 30, '#b08a5a'); roof(4, 10, w - 8, 18, '#8a3a2a');
        R(w / 2 - 6, h - 16, 12, 12, '#3a2410'); R(w / 2 - 2, h - 26, 4, 4, '#3a2410');
        for (let k = 8; k < w - 6; k += 6) R(k, h - 6, 2, 4, '#e8d8a0');
        break;
      }
      case 'pen': {
        R(2, 2, w - 4, h - 4, '#7a9a4a');
        for (let k = 4; k < w; k += 9) R(k, h - 30, 3, 26, '#7a5230');
        ctx.strokeStyle = '#8b5f38'; ctx.lineWidth = 3; ctx.strokeRect(X + 3, Y + 3, w - 6, h - 6);
        R(w - 26, h - 22, 20, 12, '#d8b84a'); R(w - 26, h - 22, 20, 2, '#b8983a');
        break;
      }
      case 'beehive': {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + 6, Y + 26, 20, 4);
        R(14, 16, 4, 12, '#6b4423');
        ctx.fillStyle = '#d8a83a'; ctx.beginPath(); ctx.ellipse(X + 16, Y + 12, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b8882a'; for (let k = 6; k < 20; k += 4) ctx.fillRect(X + 7, Y + k, 18, 1);
        ctx.fillStyle = '#2a1a0a'; ctx.fillRect(X + 14, Y + 15, 4, 3);
        const bz = time * 6;
        ctx.fillStyle = '#ffd34a'; for (let k = 0; k < 3; k++) ctx.fillRect(X + 16 + Math.cos(bz + k * 2) * 12, Y + 8 + Math.sin(bz * 1.3 + k) * 8, 2, 2);
        break;
      }
      case 'ptavern': {
        house('#c9a978', '#a8791a');
        R(w - 26, 30, 18, 12, '#5a3a1e'); R(w - 24, 32, 14, 8, '#ffd54a');
        ctx.font = '9px sans-serif'; ctx.fillText('🍺', X + w - 23, Y + 40);
        flag(w / 2 - 1, 4, PLAYER_COLOR);
        break;
      }
      case 'house': house('#efe6d2', '#b07d22'); break;
      case 'manor': {
        house('#a8553a', '#5a3a2a');
        for (let k = 30; k < h - 8; k += 6) R(6, k, w - 12, 1, '#8a4430');
        for (let k = 30, o = 0; k < h - 8; k += 6, o ^= 1) for (let j = 10 + o * 6; j < w - 8; j += 12) R(j, k, 1, 6, '#8a4430');
        R(w / 2 - 6, h - 24, 12, 20, '#3e2612'); R(w / 2 - 8, h - 26, 16, 3, '#d9c39a');
        R(w - 22, 0, 8, 16, '#6b4a3a'); flag(w / 2 - 1, 4, PLAYER_COLOR);
        break;
      }
      case 'tavern': {
        house('#c9a978', '#7b3b22');
        R(w - 26, 30, 18, 12, '#5a3a1e'); R(w - 24, 32, 14, 8, '#d9b25a');
        ctx.font = '9px sans-serif'; ctx.fillText('🍺', X + w - 23, Y + 40);
        break;
      }
      case 'fforge': case 'biz_smithy': case 'smith': {
        shadow();
        R(4, 18, w - 8, h - 22, '#6f7177'); R(4, h - 8, w - 8, 4, '#4f5156');
        for (let k = 22; k < h - 8; k += 7) R(4, k, w - 8, 1, '#5d5f64');
        roof(2, 4, w - 4, 18, '#3a3a40');
        R(w - 16, -2, 8, 14, '#55575c');
        const gl = 0.7 + Math.sin(time * 9 + s.id) * 0.2;
        R(10, 32, 16, 14, '#2a1a10'); R(12, 35, 12, 11, U.rgba('#ff7a1c', gl));
        R(34, 48, 18, 5, '#2e2e32'); R(38, 53, 10, 8, '#2e2e32');
        R(36, 26, 14, 12, '#5a3a1e'); ctx.font = '10px sans-serif'; ctx.fillText('⚒️', X + 37, Y + 36);
        break;
      }
      case 'biz_lumber': case 'lumber': {
        shadow();
        R(6, 26, w - 12, h - 30, '#8a5a30'); for (let k = 28; k < h - 6; k += 5) R(6, k, w - 12, 1, '#6a4220');
        roof(4, 8, w - 8, 20, '#5a3a1e');
        for (let k = 0; k < 3; k++) { ctx.fillStyle = '#9a6a3a'; ctx.beginPath(); ctx.arc(X + 14 + k * 9, Y + h - 8, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d9b07a'; ctx.beginPath(); ctx.arc(X + 14 + k * 9, Y + h - 8, 2, 0, Math.PI * 2); ctx.fill(); }
        R(w - 22, 34, 14, 10, '#5a3a1e'); ctx.font = '10px sans-serif'; ctx.fillText('🪓', X + w - 21, Y + 43);
        break;
      }
      case 'biz_quarry': case 'quarry': {
        shadow();
        R(6, 26, w - 12, h - 30, '#9a9488'); for (let k = 28; k < h - 6; k += 6) R(6, k, w - 12, 1, '#7a7468');
        roof(4, 8, w - 8, 20, '#6a6458');
        R(8, h - 14, 12, 10, '#b0aaa0'); R(22, h - 12, 10, 8, '#8f8a80'); R(12, h - 22, 9, 8, '#a5a095');
        R(w - 22, 34, 14, 10, '#5a3a1e'); ctx.font = '10px sans-serif'; ctx.fillText('⛏️', X + w - 21, Y + 43);
        break;
      }
      case 'fshop': case 'biz_shop': case 'store': {
        shadow();
        R(8, 30, w - 16, 26, '#8b5a2b'); R(8, 52, w - 16, 4, '#5e3c1c');
        R(10, 16, 3, 40, '#5e3c1c'); R(w - 13, 16, 3, 40, '#5e3c1c');
        for (let k = 0; k < 6; k++) R(4 + k * ((w - 8) / 6), 8, Math.ceil((w - 8) / 6), 14, k % 2 ? '#f2efe6' : ccol);
        R(4, 22, w - 8, 3, 'rgba(0,0,0,0.25)');
        const goods = ['#e2b23a', '#c24b3a', '#6aa84f', '#b07d4a', '#e6e6e6'];
        for (let k = 0; k < 5; k++) { R(16 + k * 14, 28, 10, 6, goods[k]); }
        R(w / 2 - 10, 58, 9, 6, '#7a5230'); R(w / 2 + 4, 58, 9, 6, '#7a5230');
        break;
      }
      case 'ffarm': case 'biz_farm': case 'field': case 'farm': {
        R(2, 2, w - 4, h - 4, '#6e4f2e');
        for (let k = 6; k < h - 4; k += 6) {
          R(4, k, w - 8, 2, '#5a3f22');
          for (let j = 6; j < w - 6; j += 5) {
            const sway = Math.sin(time * 2 + j * 0.3 + k) * 1;
            R(j + sway, k - 4, 2, 4, '#d8b84a');
          }
        }
        if (s.type === 'farm' || s.type === 'biz_farm' || s.type === 'ffarm') {
          ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2; ctx.strokeRect(X + 1, Y + 1, w - 2, h - 2);
          for (let k = 0; k < w; k += 16) R(k, -2, 3, 6, '#7a5230');
        }
        break;
      }
      case 'camp': {
        if (!s.cleared) {
          for (const [tx, ty, col] of [[4, 22, '#7b5e3b'], [52, 30, '#6a5034']]) {
            ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(X + tx, Y + ty + 24); ctx.lineTo(X + tx + 18, Y + ty); ctx.lineTo(X + tx + 36, Y + ty + 24); ctx.fill();
            R(tx + 14, ty + 12, 8, 12, '#2a1d10');
          }
          R(40, 70, 12, 4, '#4a3a2a'); flame(46, 70, 0.9);
          R(14, 66, 12, 10, '#6b4a2a'); R(16, 68, 8, 1, '#3a2a18');
          flag(84, 30, '#2a2a2a');
        } else {
          R(40, 68, 14, 6, '#5a5a5a');
          ctx.fillStyle = '#5e4a32'; ctx.beginPath(); ctx.moveTo(X + 8, Y + 48); ctx.lineTo(X + 20, Y + 36); ctx.lineTo(X + 30, Y + 48); ctx.fill();
        }
        break;
      }
      case 'cabin': {
        shadow();
        R(6, 24, w - 12, h - 28, '#7a4f2a');
        for (let k = 26; k < h - 4; k += 5) R(6, k, w - 12, 1, '#5a3618');
        R(w / 2 - 5, h - 22, 10, 18, '#3e2612');
        R(12, 32, 8, 7, G.darkness > 0.2 ? '#ffd36b' : '#2a2a3a');
        R(w - 18, 4, 7, 14, '#6b6b6b');
        roof(4, 4, w - 8, 22, '#4a2e16');
        break;
      }
      case 'campfire': {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X + 16, Y + 26, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; R(14 + Math.cos(a) * 10, 22 + Math.sin(a) * 4, 4, 3, '#7d7d7d'); }
        R(8, 22, 16, 3, '#5a3618'); flame(16, 24, 1);
        break;
      }
      case 'workbench': {
        shadow();
        R(4, 12, w - 8, 10, '#a06a35'); R(4, 20, w - 8, 3, '#6b4420');
        R(6, 22, 4, 8, '#6b4420'); R(w - 10, 22, 4, 8, '#6b4420');
        R(14, 8, 14, 4, '#9a9a9a'); R(36, 6, 3, 8, '#6b4420'); R(33, 5, 9, 3, '#7d7d7d');
        break;
      }
      case 'forge': {
        shadow();
        R(4, 18, w - 8, h - 22, '#77797f'); R(4, h - 8, w - 8, 4, '#55575c');
        for (let k = 22; k < h - 8; k += 7) R(4, k, w - 8, 1, '#63656a');
        R(w - 20, 0, 12, 20, '#5d5f64');
        const glow = 0.7 + Math.sin(time * 9) * 0.2;
        R(14, 34, 22, 16, '#2a1a10'); R(16, 38, 18, 12, U.rgba('#ff7a1c', glow));
        R(40, 44, 16, 6, '#3a3a3e'); R(44, 50, 8, 8, '#3a3a3e');
        break;
      }
      case 'barracks': {
        shadow();
        R(6, 30, w - 12, h - 34, '#8f8a80'); R(6, h - 8, w - 12, 4, '#66625a');
        for (let k = 0; k < 3; k++) R(16 + k * 26, 44, 10, 10, '#2a2a3a');
        R(w / 2 - 6, h - 24, 12, 20, '#4a3220');
        roof(4, 6, w - 8, 28, '#a8791a');
        flag(w / 2 - 1, 8, PLAYER_COLOR);
        break;
      }
      case 'wall_wood': case 'wall_stone': this.drawWall(ctx, s, X, Y, s.type === 'wall_stone'); break;
      case 'chest': {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X + 3, Y + 26, 26, 5);
        R(4, 12, 24, 16, '#8b5a2b'); R(4, 10, 24, 6, '#a06a35'); R(4, 16, 24, 2, '#5a3a1e');
        R(4, 12, 2, 16, '#c9a050'); R(26, 12, 2, 16, '#c9a050'); R(14, 15, 4, 5, '#ffd54a');
        break;
      }
      case 'tchest': {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(X + 2, Y + 26, 28, 5);
        R(3, 12, 26, 16, s.opened ? '#5a3a1e' : '#7a3a1e'); R(3, 9, 26, 6, s.opened ? '#4a2a12' : '#a0482a');
        R(3, 12, 26, 2, '#ffd54a'); R(3, 22, 26, 2, '#ffd54a'); R(14, 14, 4, 6, '#ffe9a8');
        if (!s.opened) { const gl = 0.4 + Math.sin(time * 4) * 0.25; ctx.fillStyle = `rgba(255,220,100,${gl})`; ctx.fillRect(X + 6, Y + 4, 2, 2); ctx.fillRect(X + 24, Y + 6, 2, 2); }
        break;
      }
      case 'vbuild': {
        // casa em obras: alicerce, paredes subindo, andaime e telhado no fim
        const pr = s.progress || 0;
        shadow();
        R(4, h - 12, w - 8, 8, '#7a6a52'); R(4, h - 12, w - 8, 2, '#9a8a72');
        const top = h - 12 - Math.round(34 * Math.min(1, pr * 1.5));
        if (top < h - 12) { R(8, top, w - 16, h - 12 - top, '#d8c39a'); for (let k = top + 5; k < h - 12; k += 6) R(8, k, w - 16, 1, 'rgba(0,0,0,0.12)'); }
        for (const px of [5, w / 2 - 2, w - 9]) R(px, h - 52, 4, 42, '#6b4423');
        R(3, h - 52, w - 6, 3, '#7a5230'); R(3, h - 32, w - 6, 2, '#7a5230');
        if (pr > 0.66) { const k = Math.min(1, (pr - 0.66) / 0.34); roof(4, 26 - 24 * k, w - 8, 24 * k, roofCol); }
        ctx.font = '12px sans-serif'; ctx.fillText('🔨', X + w - 18, Y + 10);
        R(6, h - 3, w - 12, 3, 'rgba(0,0,0,0.5)'); R(6, h - 3, Math.round((w - 12) * pr), 3, '#ffd54a');
        break;
      }
      case 'cave': {
        ctx.fillStyle = '#3a3530'; ctx.beginPath(); ctx.ellipse(X + 16, Y + 22, 18, 14, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#0a0806'; ctx.beginPath(); ctx.ellipse(X + 16, Y + 26, 11, 13, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(X + 5, Y + 26, 22, 6);
        R(2, 20, 4, 12, '#6b6b6b'); R(26, 18, 4, 14, '#5a5a5a');
        if (s.theme === 'dragon') { ctx.fillStyle = 'rgba(255,90,40,0.5)'; ctx.fillRect(X + 10, Y + 24, 12, 3); }
        break;
      }
      case 'cave_exit': {
        const gl = ctx.createRadialGradient(X + 16, Y + 16, 2, X + 16, Y + 16, 30);
        gl.addColorStop(0, 'rgba(255,230,170,0.55)'); gl.addColorStop(1, 'rgba(255,230,170,0)');
        ctx.fillStyle = gl; ctx.fillRect(X - 14, Y - 14, 60, 60);
        R(10, 4, 3, 26, '#6b4a2a'); R(19, 4, 3, 26, '#6b4a2a'); for (let k = 8; k < 30; k += 6) R(10, k, 12, 2, '#8b6a3a');
        break;
      }
      case 'stable': {
        shadow();
        R(4, 22, w - 8, h - 26, '#8a5a30'); for (let k = 26; k < h - 4; k += 6) R(4, k, w - 8, 1, '#6a4220');
        roof(2, 4, w - 4, 20, '#6b3a1e');
        R(w / 2 - 12, h - 26, 24, 22, '#3a2410'); R(w / 2 - 12, h - 26, 24, 2, '#c9a050');
        R(8, h - 12, 14, 6, '#d9b25a'); R(w - 22, h - 12, 14, 6, '#d9b25a');
        break;
      }
      case 'fmill': case 'biz_mill': {
        shadow();
        R(14, 22, w - 28, h - 26, '#d8c39a'); R(14, h - 8, w - 28, 4, '#b8a37a');
        ctx.fillStyle = '#7b3b22'; ctx.beginPath(); ctx.moveTo(X + 10, Y + 24); ctx.lineTo(X + w / 2, Y + 6); ctx.lineTo(X + w - 10, Y + 24); ctx.fill();
        R(w / 2 - 4, h - 18, 8, 14, '#5a3a1e');
        const a0 = Math.PI / 4; // pás paradas (moinho estático: não precisa ser redesenhado o tempo todo)
        ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3;
        for (let k = 0; k < 4; k++) {
          const a = a0 + k * Math.PI / 2, ex = X + w / 2 + Math.cos(a) * 26, ey = Y + 14 + Math.sin(a) * 26;
          ctx.beginPath(); ctx.moveTo(X + w / 2, Y + 14); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.fillStyle = 'rgba(240,232,210,0.9)'; ctx.save(); ctx.translate(X + w / 2, Y + 14); ctx.rotate(a); ctx.fillRect(8, 1, 17, 6); ctx.restore();
        }
        R(w / 2 - 2, 12, 4, 4, '#3a2a1a');
        break;
      }
      case 'fvine': {
        R(2, 2, w - 4, h - 4, '#6a5a2e');
        for (let k = 8; k < h - 4; k += 12) {
          R(4, k, w - 8, 2, '#7a5230');
          for (let j = 8; j < w - 6; j += 9) { R(j, k - 9, 2, 10, '#5a3a1e'); R(j - 3, k - 8, 8, 5, '#4f8a36'); ctx.fillStyle = '#6a2a6a'; ctx.beginPath(); ctx.arc(X + j + 1, Y + k - 3, 2.5, 0, Math.PI * 2); ctx.fill(); }
        }
        break;
      }
      case 'biz_mine': {
        shadow();
        R(2, 10, w - 4, h - 12, '#7a7468'); R(2, 10, w - 4, 4, '#9a9488');
        R(10, 22, w - 20, h - 24, '#1a1410'); R(8, 18, 4, h - 20, '#6b4423'); R(w - 12, 18, 4, h - 20, '#6b4423'); R(6, 16, w - 12, 5, '#6b4423');
        R(w - 18, h - 10, 12, 6, '#3a3a3a'); R(w - 17, h - 13, 10, 3, '#2a2a2a');
        for (const [ox, c] of [[w - 15, '#c87a3a'], [w - 11, '#9aa0a8']]) R(ox, h - 15, 3, 3, c);
        break;
      }
      case 'chapel': case 'cathedral': {
        const big = s.type === 'cathedral';
        shadow();
        R(6, 26, w - 12, h - 30, '#e6dfcc'); R(6, h - 8, w - 12, 4, '#c8bfa8');
        ctx.fillStyle = big ? '#5a5a6a' : '#7b3b22'; ctx.beginPath(); ctx.moveTo(X + 2, Y + 28); ctx.lineTo(X + w / 2, Y + 8); ctx.lineTo(X + w - 2, Y + 28); ctx.fill();
        const tx = big ? w / 2 - 9 : w - 18;
        R(tx, -18, 14, 34, '#ddd5c0'); ctx.fillStyle = big ? '#5a5a6a' : '#7b3b22'; ctx.beginPath(); ctx.moveTo(X + tx - 2, Y - 16); ctx.lineTo(X + tx + 7, Y - 34); ctx.lineTo(X + tx + 16, Y - 16); ctx.fill();
        R(tx + 6, -44, 2, 12, '#d4b14a'); R(tx + 3, -40, 8, 2, '#d4b14a');
        R(w / 2 - 6, h - 22, 12, 18, '#5a3a1e'); ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(X + w / 2, Y + h - 22, 6, Math.PI, 0); ctx.fill();
        const glow = G.darkness > 0.2 ? '#ffd36b' : '#6a8ab0';
        R(12, 34, 6, 10, glow); R(w - 18, 34, 6, 10, glow);
        if (big) { ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(X + w / 2, Y + 40, 7, 0, Math.PI * 2); ctx.fill(); }
        break;
      }
      case 'shrine': {
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(X + 6, Y + h - 10, w - 12, 6);
        R(8, h - 18, w - 16, 12, '#a5a7ad'); R(8, h - 18, w - 16, 3, '#c5c7cd');
        R(w / 2 - 5, 8, 10, h - 26, '#c5c7cd'); R(w / 2 - 14, 18, 28, 6, '#c5c7cd');
        const vis = G.shrines && G.shrines[s.shrine];
        ctx.fillStyle = U.rgba(vis ? '#9ad65a' : '#ffd36b', 0.5 + Math.sin(time * 3) * 0.3);
        ctx.beginPath(); ctx.arc(X + w / 2, Y + 4, 5, 0, Math.PI * 2); ctx.fill();
        flame(w / 2 - 14, h - 18, 0.4); flame(w / 2 + 14, h - 18, 0.4);
        break;
      }
      default: if (typeof drawStructExtra === 'function') drawStructExtra(ctx, s, X, Y, time, { R, roof, house, flame, flag, shadow, w, h }); break;
      case 'arena': {
        R(2, 6, w - 4, h - 8, '#c9b07a');
        ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4; ctx.strokeRect(X + 4, Y + 8, w - 8, h - 12);
        for (let k = 8; k < w - 6; k += 12) { R(k, 2, 4, 10, '#7a5230'); R(k, h - 8, 4, 8, '#7a5230'); }
        for (let k = 0; k < 5; k++) R(10 + k * ((w - 30) / 4), -2, 10, 6, ['#8e1f2a', '#f2efe6', '#2a4a8a', '#f2efe6', '#8e1f2a'][k]);
        R(w / 2 - 2, 10, 4, h - 18, 'rgba(255,255,255,0.35)');
        banner(10, 4); banner(w - 14, 4);
        break;
      }
    }
    // bandeira da família dona do empreendimento (ou do jogador)
    if (s.fam !== undefined && FAMILY_BIZ[s.type]) { const f = Families.get(s.fam); if (f) flag(w - 6, 6, f.color); }
    else if (s.owner === 'player' && BIZ_TYPES[s.type] && s.type !== 'ptavern') flag(w - 6, 6, PLAYER_COLOR);
  },
};
