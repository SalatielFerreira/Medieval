'use strict';
// Redesenho do miolo das janelas principais (computador), no estilo e nas cores do jogo:
//  🎒 Mochila em três colunas — o herói (boneco, equipamento ao redor e os números), a mochila (com o ouro e a barra de
//     carga no alto) e o item escolhido numa ficha grande (ícone, categoria, números em selos, valor e as ações).
//  🏗️ Construção: a lista com o ícone, o nome e o custo (css "Construção em lista") e a ficha ao lado.
//  🗺️ Mapa, 💬 Conversa, 🏦 Banco, Portfólio e as outras janelas: o mesmo painel escuro com o fio dourado e as cores de
//     cada janela (css "Miolo das janelas").
{
  // ---------------------------------------------------------------- 🎒 Mochila
  const ig0 = UI.showInventoryGrid.bind(UI);
  UI.showInventoryGrid = function (...a) {
    const r = ig0(...a);
    if (document.body.classList.contains('small')) return r;
    try {
      const root = this.panel.querySelector('.ldi'); if (!root) return r;
      root.classList.add('inv3');
      const w = a[4], cap = a[5], pct = Math.min(100, Math.round(w / Math.max(1, cap) * 100));
      const sec = root.querySelector('.ldi-sec');
      const used = Inv.bag().filter(Boolean).length, total = Inv.bag().length;
      if (sec) sec.insertAdjacentHTML('afterbegin', `<div class="inv3-top"><span class="inv3-t">🎒 Mochila <small>${used}/${total} casas</small></span>
        <span class="inv3-gold">🪙 <b>${P.gold.toLocaleString('pt-BR')}</b></span>
        <span class="inv3-load ${w > cap ? 'over' : pct > 85 ? 'warn' : ''}" title="Carga: ${w} de ${cap}"><small>carga</small><i><i style="width:${pct}%"></i></i><b>${w}/${cap}</b></span></div>`);
      // a ficha do item escolhido
      const act = root.querySelector('.ldi-act'), k = this.sel.inv, it = k && ITEMS[k];
      if (act) {
        const btns = act.querySelector('.ldi-btns');
        const stats = it ? (this.itemDesc(it) || '').split(' · ').filter(Boolean) : [];
        const price = it && it.price ? it.price : 0, n = it ? Inv.free(k) : 0, worn = it ? Inv.eqN(k) : 0;
        const head = it ? `<div class="inv3-card"><div class="inv3-big">${UI.ii(it)}</div><b class="inv3-name">${this.esc(it.name)}</b><span class="inv3-cat">${this.esc(it.cat || '')}</span>
          <div class="inv3-chips"><span>📦 ${n} na mochila</span>${worn ? `<span>🧍 ${worn === 1 ? '1 vestido' : worn + ' vestidos'}</span>` : ''}${price ? `<span>🪙 vale ~${price}</span>` : ''}${stats.map(s => `<span>${this.esc(s)}</span>`).join('')}</div></div>`
          : `<div class="inv3-card empty"><div class="inv3-big">${NavIcons.inv('')}</div><b class="inv3-name">Nenhum item</b><span class="inv3-cat">Clique num item da mochila para ver o que dá para fazer com ele</span></div>`;
        act.innerHTML = head; if (btns) act.appendChild(btns);
      }
    } catch (e) { console.error(e); }
    return r;
  };
}

// ---------------------------------------------------------------- Portfólio → Visão geral: o estandarte do herói
{
  const sk0 = UI.showKingdom.bind(UI);
  UI.showKingdom = function (...a) {
    const r = sk0(...a);
    if (document.body.classList.contains('small') || this.sel.knav !== 'overview' || !this.panel) return r;
    try {
      const head = this.panel.querySelector('.kpg > .pg-head'); if (!head) return r;
      const t = Game.playerTitle(), xp = U.clamp(P.xp / Game.xpNext() * 100, 0, 100), cd = Calendar.of(G.day);
      const fact = (e, c, v, l) => `<div class="pf3-f" style="--c:${c}"><span>${NavIcons.ax('pf3:' + l) || e}</span><b>${v}</b><small>${l}</small></div>`;
      head.outerHTML = `<div class="pf3-hero"><div class="pf3-bg"></div>
        <div class="pf3-por"><canvas class="pf3-pc" width="120" height="120"></canvas><span>${P.level}</span></div>
        <div class="pf3-id"><small>o seu portfólio</small><h3>${this.esc(G.name)} ${this.esc(G.surname || '')}</h3>${typeof Nick !== 'undefined' && Nick.get() ? `<span class="pf3-nick">🗣️ o povo te chama de <b>${this.esc(Nick.full())}</b></span>` : ''}<span class="pf3-title">${t.king ? '👑 ' : ''}${this.esc(t.text)}</span>
          <div class="pf3-xp"><i style="width:${xp}%"></i></div><small class="pf3-xpt">nível ${P.level} · ${P.xp} / ${Game.xpNext()} XP</small></div>
        <div class="pf3-facts">${fact('🪙', '255,210,80', P.gold.toLocaleString('pt-BR'), 'ouro')}${fact('⭐', '255,170,70', (G.fame || 0).toLocaleString('pt-BR'), 'fama')}${fact('🎂', '236,110,180', P.age, 'anos')}${fact('📅', '112,128,255', `${MONTHS[cd.month][0].slice(0, 3)} · ${cd.year}`, 'mês e ano')}</div></div>`;
      const cv = this.panel.querySelector('canvas.pf3-pc');
      if (cv) { const g = cv.getContext('2d'), k = cv.width / 60; g.imageSmoothingEnabled = false; drawHuman(g, cv.width / 2, cv.height + 30 * k, Object.assign({}, playerLook(), { scale: 2.1 * k, dir: 1, moving: false, swing: 0, aim: 0, weapon: null, tool: null, shield: null, rod: false, hurt: false })); }
    } catch (e) { console.error(e); }
    return r;
  };
}

// ---------------------------------------------------------------- Como jogar: as teclas viram teclas desenhadas
{
  const h0 = UI.showHelp.bind(UI);
  UI.showHelp = function (...a) {
    const r = h0(...a);
    try { for (const td of this.panel.querySelectorAll('table.keys td:first-child')) td.innerHTML = td.textContent.split(/\s*\/\s*/).map(k => `<kbd class="hk">${UI.esc(k)}</kbd>`).join('<i class="hk-or">ou</i>'); } catch (e) { console.error(e); }
    return r;
  };
}
