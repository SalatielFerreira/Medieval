'use strict';
// O cais de cada porto: o píer de tábuas que sai do porto para o lado do mar, numa baía (js/life.js, Ports.carve).
// Aqui: o desenho do deque no chão (as tábuas atravessadas, as bordas e os postes) e a baía refeita depois de tudo que
// mexe no chão ao carregar e a cada mês (as estradas guardadas e a arrumação das estradas).
{
  const pt0 = World.paintTile.bind(World);
  World.paintTile = function (g, x, y, px, py) {
    pt0(g, x, y, px, py);
    const k = y * WORLD_W + x, m = this.pierMap && this._pierFor === this.tiles ? this.pierMap[k] : 0;
    if (!m || this.tiles[k] !== T.BRIDGE) return;
    const H = HALF, on = (i, j) => this.inb(i, j) && this.pierMap[j * WORLD_W + i] && this.tiles[j * WORLD_W + i] === T.BRIDGE;
    const v = m === 1; // píer em pé (norte ou sul): as tábuas deitadas
    g.fillStyle = '#93693a'; g.fillRect(px, py, H, H);
    g.fillStyle = '#a77b47'; for (let q = 0; q < H; q += 4) v ? g.fillRect(px, py + q, H, 1) : g.fillRect(px + q, py, 1, H);
    g.fillStyle = '#6a4724'; for (let q = 3; q < H; q += 4) v ? g.fillRect(px, py + q, H, 1) : g.fillRect(px + q, py, 1, H);
    // pregos
    g.fillStyle = '#3a2a1a'; for (let q = 1; q < H; q += 4) v ? (g.fillRect(px + 2, py + q, 1, 1), g.fillRect(px + H - 3, py + q, 1, 1)) : (g.fillRect(px + q, py + 2, 1, 1), g.fillRect(px + q, py + H - 3, 1, 1));
    // as bordas (vigas) e os postes onde o píer acaba
    g.fillStyle = '#4a2e16';
    const L = !on(x - 1, y), Rr = !on(x + 1, y), Up = !on(x, y - 1), D = !on(x, y + 1);
    if (v) { if (L) g.fillRect(px, py, 2, H); if (Rr) g.fillRect(px + H - 2, py, 2, H); }
    else { if (Up) g.fillRect(px, py, H, 2); if (D) g.fillRect(px, py + H - 2, H, 2); }
    const post = (qx, qy) => { g.fillStyle = '#3a2412'; g.fillRect(qx, qy, 3, 3); g.fillStyle = '#6a4a2a'; g.fillRect(qx, qy, 3, 1); };
    if (v) { if (L) post(px - 1, py + H - 4); if (Rr) post(px + H - 2, py + H - 4); }
    else { if (Up) post(px + H - 4, py - 1); if (D) post(px + H - 4, py + H - 2); }
    // a ponta do píer (do lado do mar): uma viga atravessada
    const land = (i, j) => this.inb(i, j) && !this.isWater(this.tiles[j * WORLD_W + i]);
    g.fillStyle = '#4a2e16';
    if (v) { if (Up && !land(x, y - 1)) g.fillRect(px, py, H, 2); if (D && !land(x, y + 1)) g.fillRect(px, py + H - 2, H, 2); }
    else { if (L && !land(x - 1, y)) g.fillRect(px, py, 2, H); if (Rr && !land(x + 1, y)) g.fillRect(px + H - 2, py, 2, H); }
  };
  // as estradas guardadas e a arrumação das estradas podem passar por cima da baía: ela volta logo depois
  const ur0 = Urban.restore.bind(Urban);
  Urban.restore = function (...a) { const r = ur0(...a); try { Ports.recarve(); } catch (e) { console.error(e); } return r; };
  const et0 = Estradas.tidy.bind(Estradas);
  Estradas.tidy = function (...a) { const r = et0(...a); try { Ports.recarve(); } catch (e) { console.error(e); } return r; };
}
