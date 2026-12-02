'use strict';
// O estilo novo em todas as janelas: cada janela ganha a cor do seu botão na barra (Mochila turquesa, Construir vermelho,
// Portfólio ouro, Mapa verde, Diário azul, Ajustes magenta; lojas âmbar, conversa rosa, banco ouro...). A cor vai no
// ícone do cabeçalho, no fio de luz embaixo dele e nos detalhes; os quadros de dentro usam o mesmo painel escuro com o
// fio dourado dos Ajustes e do Diário (css "Janelas no estilo novo").
const WIN_COLOR = {
  showInventory: '70,214,232', showCrafting: '70,214,232', showChest: '70,214,232', showEquipC: '70,214,232',
  showBuild: '255,92,72', showKingdom: '255,210,80', showBank: '255,210,80', showCorte: '255,210,80',
  showMap: '96,222,96', showDiary: '112,128,255', showSettings: '236,110,220',
  showTalk: '236,110,180', showShop: '255,170,70', showTrade: '255,170,70', showLevelUp: '255,210,80', showMirror: '196,150,255',
};
{
  const op0 = UI.open.bind(UI);
  UI.open = function (title, body, fn, ...r) {
    const res = op0(title, body, fn, ...r);
    const c = WIN_COLOR[fn] || (/shop|trade|market/i.test(fn || '') ? '255,170,70' : '214,174,96');
    this.panel.dataset.win = fn || ''; this.panel.style.setProperty('--wc', c);
    return res;
  };
  if (typeof MapView !== 'undefined' && MapView.show) {
    const ms0 = MapView.show.bind(MapView);
    MapView.show = function (...a) { const r = ms0(...a); const el = document.getElementById('mapView'); if (el) el.style.setProperty('--wc', WIN_COLOR.showMap); return r; };
  }
}
