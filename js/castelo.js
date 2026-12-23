'use strict';
// A janela do Castelo de outro reino, reorganizada (as ações e as regras são as mesmas): no alto o brasão, a bandeira,
// o lema e o soberano com a personalidade dele; embaixo três colunas — os números do reino, o que você pode fazer ali
// (cada ação com uma frase dizendo para que serve) e, na terceira, abas: Títulos, Vilas, Corte e Círculo do rei (cada
// uma com o seu espaço, sem rolar); a fé do reino fica na primeira coluna, embaixo dos números.
if (!WIDE_PANELS.includes('showCastle')) WIDE_PANELS.push('showCastle');
const CASTLE_ACTS = {
  bank: ['🏦', 'O banco do reino', 'Conta, aplicações, empréstimos e expedições.'],
  tribute: ['🎁', 'Oferecer tributo', 'Ouro ou algo de valor ao soberano: a relação com o reino sobe.'],
  claim: ['📜', 'Reivindicar o trono', 'Com relação 75 ou mais, o soberano pode passar a coroa a você, sem guerra.'],
  war: ['⚔️', 'Mensageiro de guerra', 'Declarar guerra ou mandar um ultimato em ouro.'],
  peace: ['🕊️', 'Mensageiro de paz', 'Oferecer ouro para acabar com a guerra.'],
};
// a terceira coluna em abas: cada cartão (títulos, governo das vilas, corte, círculo do rei) vira uma aba com o título
// e os números dele no alto, e o resto do cartão embaixo, com folga entre os textos e os botões
const CastleTabs = {
  kind(x) {
    if (x.querySelector('.titles, [data-act="title"]') || /Títulos de nobreza/.test(x.textContent.slice(0, 80))) return 'tit';
    if (x.querySelector('[data-act="vask"]') || /Governo das vilas/.test(x.textContent.slice(0, 80))) return 'vil';
    if (x.querySelector('[data-act="tk"], .pc-me') || /círculo do rei/i.test(x.textContent.slice(0, 80))) return 'cir';
    if (x.querySelector(':scope > .sec svg.hflag')) return 'fe';
    return 'mais';
  },
  // a fé e o povo do reino (o cartão da religião): vai para a coluna do reino
  faith(rest) { const x = rest.find(c => this.kind(c) === 'fe'); return x ? `<div class="cs3-faith">${x.innerHTML}</div>` : ''; },
  // o miolo de um cartão: o título (com os números à direita) vira o cabeçalho da aba
  pane(el) {
    const d = document.createElement('div'); d.innerHTML = el.innerHTML;
    const sec = d.querySelector(':scope > .sec'); let meta = '';
    if (sec) { const sp = sec.querySelector(':scope > span'); if (sp) { meta = sp.innerHTML; sp.remove(); } sec.classList.add('cs3-ph'); if (meta) { const parts = meta.split(' · ');
        // números curtos viram etiquetas no cabeçalho; uma frase comprida vira a linha de explicação logo abaixo
        if (parts.every(t => t.replace(/<[^>]+>/g, '').length <= 32)) sec.insertAdjacentHTML('beforeend', `<span class="cs3-meta">${parts.map(t => `<i>${t}</i>`).join('')}</span>`);
        else sec.insertAdjacentHTML('afterend', `<p class="dt-desc cs3-lead">${meta.charAt(0).toUpperCase() + meta.slice(1)}.</p>`); } }
    // a frase de quem você é aqui (o primeiro parágrafo) ganha destaque
    const now = d.querySelector(':scope > p:not(.dt-desc):not(.muted)'); if (now && /Aqui você é|ainda não tem título/.test(now.textContent)) now.classList.add('cs3-now');
    const open = d.querySelector(':scope > .cd-open'); if (open && sec) { open.remove(); sec.append(open); } // (o botão Corte vai para o cabeçalho)
    return d.innerHTML;
  },
  html(court, rest, ci) {
    const T = { tit: ['⚜️', 'Títulos'], vil: ['🏘️', 'Vilas'], corte: ['👑', 'Corte'], cir: ['🤫', 'Círculo do rei'], mais: ['📜', 'Mais'] };
    const panes = {};
    const add = (k, el) => { panes[k] = (panes[k] || '') + this.pane(el); };
    for (const x of rest) { const k = this.kind(x); if (k !== 'fe') add(k, x); }
    if (court) add('corte', court);
    const keys = ['tit', 'vil', 'corte', 'cir', 'mais'].filter(k => panes[k]);
    if (!keys.length) return '';
    const on = keys.includes(UI.sel.cs3Tab) ? UI.sel.cs3Tab : keys[0];
    const nVil = rest.filter(x => this.kind(x) === 'vil').reduce((n, x) => n + x.querySelectorAll('.crow2').length, 0);
    return `<div class="cs3-tabs">${keys.map(k => `<button class="cs3-tab ${k === on ? 'on' : ''}" data-act="cs3tab" data-k="${k}">${T[k][0]} ${T[k][1]}${k === 'vil' && nVil ? ` <small>${nVil}</small>` : ''}</button>`).join('')}</div>
      ${keys.map(k => `<div class="cs3-pane cs3-p-${k}" data-k="${k}" ${k === on ? '' : 'hidden'}>${panes[k]}</div>`).join('')}`;
  },
  // trocar de aba sem redesenhar a janela
  pick(k) {
    UI.sel.cs3Tab = k; const c = UI.panel && UI.panel.querySelector('.cs3-court'); if (!c) return;
    for (const b of c.querySelectorAll('.cs3-tab')) b.classList.toggle('on', b.dataset.k === k);
    for (const p of c.querySelectorAll('.cs3-pane')) p.hidden = p.dataset.k !== k;
  },
};
{
  const act0 = UI.act.bind(UI);
  UI.act = function (a, d) { if (a === 'cs3tab') { CastleTabs.pick(d.k); return; } return act0(a, d); };
}
{
  const sc0 = UI.showCastle.bind(UI);
  UI.showCastle = function (ci, ...rest) {
    const r = sc0(ci, ...rest);
    try {
      const pb = this.panel && this.panel.querySelector('.pb'); if (!pb || pb.querySelector('.cs3')) return r;
      const c = G.civs[ci], col = Game.civColor(ci), esc = this.esc.bind(this);
      const persona = pb.querySelector('.card.persona'), herald = pb.querySelector('.castle-herald'), stats = pb.querySelector(':scope > .stats'), btns = pb.querySelector(':scope > .btns');
      const court = pb.querySelector('.court-card'), rest2 = [...pb.querySelectorAll(':scope > .card')].filter(x => x !== persona && x !== court);
      const arms = herald ? herald.querySelector('svg.harms') : null, flag = herald ? herald.querySelector('svg.hflag') : null, motto = herald ? herald.querySelector('p') : null;
      const pTitle = persona ? persona.querySelector('.sec') : null, pDesc = persona ? persona.querySelector('.dt-desc') : null, pLaws = persona ? persona.querySelector('.persona-laws') : null;
      const tiles = stats ? [...stats.children].map(d => `<div class="cs3-tile">${d.innerHTML}</div>`).join('') : '';
      const acts = btns ? [...btns.querySelectorAll('button')].map(b => { const k = b.dataset.act, A = CASTLE_ACTS[k] || ['•', b.textContent.trim(), ''];
        b.classList.add('cs3-btn'); const cost = (b.textContent.match(/(\d[\d.]*)\s*(?:🪙|$)/) || b.textContent.match(/—\s*(\d[\d.]*)/) || [])[1];
        b.innerHTML = { bank: '🏦 Abrir o banco', tribute: '🎁 Escolher o presente', claim: `📜 Reivindicar — ${cost || 1500} 🪙`, war: '📜 Enviar o mensageiro', peace: '🕊️ Enviar o mensageiro' }[k] || b.innerHTML; return `<div class="cs3-act ${b.disabled ? 'off' : ''} ${k === 'war' ? 'war' : ''}"><span class="cs3-ai">${A[0]}</span><div><b>${esc(A[1])}</b><small>${esc(A[2])}</small></div>${b.outerHTML}</div>`; }).join('') : '';
      const rel = Math.round(c.relation || 0), relCls = rel >= 40 ? 'ok' : rel <= -30 ? 'bad' : '';
      const html = `<div class="cs3" style="--c:${col}">
        <div class="cs3-hero"><div class="cs3-arms">${arms ? arms.outerHTML : ''}${flag ? flag.outerHTML : ''}</div>
          <div class="cs3-name"><small>${esc(CIV_DEFS[ci].name)}</small><h3>Castelo de ${esc(CIV_DEFS[ci].short)}</h3>${motto ? `<i>${motto.textContent}</i>` : ''}</div>
          <div class="cs3-ruler"><small>Soberano · personalidade do rei</small><b>${pTitle ? esc(pTitle.childNodes[0] ? pTitle.childNodes[0].textContent.trim() : pTitle.textContent) : esc(c.rulerName)}</b>${pDesc ? `<i>${pDesc.innerHTML}</i>` : ''}${pLaws ? `<div class="cs3-laws">${pLaws.innerHTML}</div>` : ''}</div>
          <div class="cs3-rel ${relCls}"><small>Relação</small><b>${rel}</b><i>${c.atWar ? '⚔️ em guerra' : '🕊️ em paz'}</i></div></div>
        <div class="cs3-cols">
          <section class="card cs3-c"><div class="sec">📊 O reino</div><div class="cs3-tiles">${tiles}</div>${CastleTabs.faith(rest2)}</section>
          <section class="card cs3-c"><div class="sec">🎯 O que você pode fazer aqui</div>${acts}</section>
          <section class="card cs3-c cs3-court">${CastleTabs.html(court, rest2, ci)}</section>
        </div></div>`;
      pb.innerHTML = html;
      if (typeof NavIcons !== 'undefined' && NavIcons.paint) NavIcons.paint(pb); // (os desenhos das abas entram já)
    } catch (e) { console.error(e); }
    return r;
  };
}
