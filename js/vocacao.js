'use strict';
// 🧭 Vocação: você só orienta a profissão do seu filho (a partir dos 12 anos); daí em diante é com ele. Todo mês ele se
// dedica ao caminho que você apontou e, quando o preparo chega a 100%, ele mesmo se torna aquilo (o ferreiro na sua
// forja, o cavaleiro com a armadura que juntou...). O ritmo é dele:
//  • leva cerca de um ano; o jeito dele ajuda ou atrapalha (o corajoso e o leal nascem para cavaleiro, o ganancioso para
//    comerciante, o orgulhoso para governar, o tímido para os livros; o rabugento faz tudo de má vontade);
//  • com amizade alta ele se esforça mais; brigado com você (amizade abaixo de 0) quase não se dedica, e pode até
//    largar a orientação e seguir o próprio caminho;
//  • para governador, o caminho só termina se você governa um reino.
// Mudar a orientação no meio do caminho guarda só metade do preparo.
const VOC_MONTHS = 12;
const VOC_FIT = { knight: ['corajoso', 'leal'], merchant: ['ganancioso'], governor: ['orgulhoso'], scholar: ['timido', 'desconfiado'], smith: ['corajoso', 'rabugento'], farmer: ['gentil', 'alegre'] };
const Vocacao = {
  can(p) { return !!p && p.alive && p.kin === 'child' && !p.grown && p.age >= 12; },
  // o preparo de um mês (em pontos de 100)
  rate(p) {
    let r = 100 / VOC_MONTHS;
    if ((VOC_FIT[p.aim] || []).includes(p.trait)) r *= 1.4;
    if (p.trait === 'rabugento' && p.aim !== 'smith') r *= 0.7;
    const a = p.aff || 0; r *= a >= 60 ? 1.25 : a >= 20 ? 1 : a >= 0 ? 0.75 : 0.3;
    return r;
  },
  // o caminho que ele seguiria sozinho (pelo jeito dele)
  ownWay(p) { const k = Object.keys(VOC_FIT).find(q => VOC_FIT[q].includes(p.trait) && q !== 'governor') || 'farmer'; return k; },
  label(p, k) { const pr = PROFESSIONS[k]; return pr ? (p.sex === 'f' ? pr.f : pr.name) : ''; },
  orient(p, k) {
    if (!this.can(p) || !PROFESSIONS[k]) return false;
    if (p.prof === k) { UI.msg(`${PROFESSIONS[k].icon} ${p.name} já é ${this.label(p, k)}.`); return false; }
    if (p.aim !== k) { p.aimPts = p.aim ? Math.floor((p.aimPts || 0) / 2) : 0; p.aim = k; }
    UI.msg(`🧭 Você orientou ${p.name} a ser ${this.label(p, k)}. Agora é com ${p.name}.`, 'gold');
    return true;
  },
  months(p) { return Math.max(1, Math.ceil((100 - (p.aimPts || 0)) / this.rate(p))); },
  monthTick() {
    for (const p of People.living()) {
      if (!p.aim || !this.can(p)) continue;
      // brigado com você: pode largar a orientação e seguir o próprio caminho
      if ((p.aff || 0) < 0 && Math.random() < 0.1) {
        const own = this.ownWay(p);
        if (own !== p.aim) { const was = p.aim; p.aim = own; p.aimPts = Math.floor((p.aimPts || 0) / 2); Game.note(`🧭 ${p.name} largou o caminho de ${this.label(p, was)} e decidiu ser ${this.label(p, own)} por conta própria.`); continue; }
      }
      p.aimPts = Math.min(100, (p.aimPts || 0) + this.rate(p));
      if (p.aimPts < 100) continue;
      if (p.aim === 'governor' && !G.civs.some(c => c && !c.dead && c.ruler === 'player')) continue; // (espera você ter um reino)
      const k = p.aim; p.aim = null; p.aimPts = 0;
      Progress.setProf(p, k);
      Game.note(`${PROFESSIONS[k].icon} ${p.name} se esforçou e se tornou ${this.label(p, k)} por conta própria.`);
    }
  },
};
{
  Month.on('Vocacao.monthTick', () => Vocacao.monthTick());
  // a janela: orientar (e ver o preparo)
  UI.showProf = function (id) {
    const p = People.get(id), esc = this.esc.bind(this);
    const rows = Object.entries(PROFESSIONS).map(([k, pr]) => {
      const no = k === 'governor' && !G.civs.some(c => c && !c.dead && c.ruler === 'player'), cur = p.prof === k, aim = p.aim === k;
      const tag = cur ? 'Atual' : aim ? `${Math.floor(p.aimPts || 0)}%` : no ? 'Sem reino' : 'Orientar';
      return `<button class="rrow ${cur || aim ? 'on' : ''}" data-act="tk" data-op="setprof" data-k="${k}" data-id="${id}" ${no || cur ? `disabled ${no ? 'title="Você precisa governar um reino"' : ''}` : ''}>
        <span class="ri">${pr.icon}</span><span><b>${this.esc(p.sex === 'f' ? pr.f : pr.name)}</b><small>${pr.desc}</small></span><span class="rs ${no ? 'mat' : 'ok'}">${tag}</span></button>`;
    }).join('');
    const now = p.aim ? `${PROFESSIONS[p.aim].icon} A caminho de ${esc(Vocacao.label(p, p.aim))}: ${Math.floor(p.aimPts || 0)}% · ${(() => { const m = Vocacao.months(p); return m === 1 ? 'falta cerca de 1 mês' : `faltam cerca de ${m} meses`; })()}` : '';
    this.open('🧭 Profissão de ' + esc(p.name), `${this.personScene(p, `Que caminho ${esc(p.name)} deve seguir? Você só orienta: depois é com ${esc(p.name)}. Leva cerca de um ano; o jeito de ${esc(p.name)} e a amizade com você mudam o ritmo.`, 'blue')}
      ${now ? `<div class="card vc-now"><b>${now}</b>${this.bar(p.aimPts || 0, 100)}</div>` : ''}
      <div class="list">${rows}</div><div class="btns"><button data-act="tk" data-op="open" data-id="${id}">← Voltar à conversa</button></div>`, 'showProf', [id]);
  };
  // saiu de casa (18 anos) no meio do caminho: com metade do preparo, segue a profissão orientada
  if (typeof Grown !== 'undefined') {
    const em0 = Grown.emancipate.bind(Grown);
    Grown.emancipate = function (p, ...a) { if (p && !p.grown && !p.prof && p.aim && (p.aimPts || 0) >= 50) { p.prof = p.aim; p.aim = null; p.aimPts = 0; } return em0(p, ...a); };
  }
}
