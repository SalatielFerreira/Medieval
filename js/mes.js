'use strict';
// O mês do mundo numa lista só, com a ordem escrita aqui. Antes, cada módulo embrulhava Lifesim.monthTick por fora do
// anterior, e a ordem dependia de qual arquivo carregava primeiro (e o código de alguns rodava fora das fatias da
// virada, de uma vez e antes do mês). Agora cada módulo só se inscreve (Month.on) e a ordem é esta:
//  • antes da vida: o clima do mês;
//  • depois da vida do povo (Lifesim): economia → pessoas e famílias → sociedade, política e reino → justiça → registros.
// Durante o jogo, cada item vira uma fatia própria da virada (perf.js); nos testes e ao passar meses, roda tudo seguido.
// Um item que der erro não para os outros.
const MONTH_ORDER = {
  antes: ['Clima.monthTick'],
  depois: [
    // economia
    'Bank.monthTick', 'Taxes.monthTick', 'NpcWorks.monthTick', 'ObrasPlus.monthTick', 'Oil.npcTick', 'TownPlan.monthTick', 'CastleRoads.ensure', 'Estradas.tidy',
    'Capital.monthTick', 'Shops.ensure', 'Horses.monthTick',
    // pessoas e famílias
    'Grown.monthTick', 'Lovers.monthTick', 'Games.monthTick', 'Heroes.monthTick', 'COMP.monthTick', 'Beasts.monthTick',
    // sociedade, política e reino
    'Society.monthTick', 'Politics.monthTick', 'VilaProd.monthTick', 'VilaGov.monthTick', 'Gov.monthTick', 'Patente.monthTick', 'Nobles.monthTick', 'Nobility.monthTick', 'Reign.monthTick', 'Laws.monthTick',
    'LawsPlus.monthTick', 'Pacts.monthTick', 'Envoy.warRel', 'Religion.monthTick', 'Secret.monthTick', 'Soc2.monthTick', 'Lodges.heads', 'KOrders.monthTick',
    'Mercs.monthTick', 'Contracts.monthTick', 'VillageDef.npcTick', 'RF.monthTick', 'Era.tick',
    // justiça
    'Justice.monthTick', 'OutLaw.monthTick', 'Bounty.monthTick', 'Hitmen.monthTick',
    // registros e conferência (por último)
    'InvPlus.ringFame', 'Nick.check', 'Board.record', 'Caixa.snap', 'Integrity.monthTick',
  ],
};
const Month = {
  hooks: new Map(), // nome → { fn, phase }
  on(name, fn, phase) { this.hooks.set(name, { fn, phase: phase || (MONTH_ORDER.antes.includes(name) ? 'antes' : 'depois') }); },
  // a ordem de uma fase: a da lista; quem não está na lista vai no fim, na ordem em que se inscreveu
  list(phase) {
    const L = MONTH_ORDER[phase] || [], out = L.filter(n => this.hooks.has(n) && this.hooks.get(n).phase === phase);
    for (const [n, h] of this.hooks) if (h.phase === phase && !L.includes(n)) out.push(n);
    return out;
  },
  call(name) { const h = this.hooks.get(name); if (!h) return; try { h.fn(); } catch (e) { console.error('mês: ' + name, e); } },
  // "antes" roda na hora; "depois", na virada ao vivo, vira uma fatia por item
  run(phase) {
    for (const n of this.list(phase)) {
      if (phase === 'depois' && typeof Perf !== 'undefined' && Perf.slicing) { const t = () => this.call(n); t.label = n; t.key = {}; Perf.queue.push(t); }
      else this.call(n);
    }
  },
};
{
  const mt0 = Lifesim.monthTick.bind(Lifesim);
  Lifesim.monthTick = function () { Month.run('antes'); mt0(); Month.run('depois'); };
}
