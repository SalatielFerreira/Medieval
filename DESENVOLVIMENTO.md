# MEDIEVAL — guia de desenvolvimento

Este guia é para quem mexe no código. O **LEIAME.md** é o guia do jogador.

## Como o jogo é feito

- **HTML, CSS e JavaScript puros**, sem etapa de compilação: o que está no repositório é o que roda no navegador.
- **Publicação:** o GitHub Pages publica o ramo `main` a cada envio (`.github/workflows/pages.yml`). Antes de publicar, o
  GitHub roda `node scripts/check.js`; se houver erro de sintaxe ou a lista de carregamento estiver errada, **nada é
  publicado** e o jogo que está no ar continua funcionando.
- **Atualização dos jogadores:** cada commit grava uma versão nova em `version.json` (pelo gancho do Git). O `index.html`
  carrega os scripts com `?v=versão`, e o menu do jogo oferece o botão "Atualizar" quando há versão nova.
- **Offline e instalação:** `sw.js` (service worker) e `manifest.webmanifest` deixam instalar o jogo como app e jogar sem
  internet (sempre tenta a rede primeiro).
- **Desenho:** tudo é desenhado no `<canvas>` por código (personagens, animais, construções, ícones), sem imagens.
  As janelas são HTML por cima do canvas (`js/ui.js` e `css/style.css`).

## Primeiros passos numa máquina nova

```sh
git clone <repositório> && cd MEDIEVAL
node scripts/install-hooks.js   # uma vez: gancho que grava version.json a cada commit
npm install                     # só para os testes (instala o puppeteer-core)
npm run serve                   # joga em http://localhost:8080
npm test                        # verificação + testes no Chrome sem janela
```

O jogo em si não precisa de `npm install`: basta abrir pelo servidor local (abrir o `index.html` direto do disco não
funciona por causa do service worker e dos caminhos).

## Ordem de carregamento

Os scripts são carregados **em ordem**, um depois do outro, pela lista `FILES` do `index.html`. Cada arquivo cria
objetos globais (`World`, `Game`, `UI`, `People`...) que os seguintes usam. Regras:

1. Um arquivo novo precisa entrar na lista `FILES` — o `scripts/check.js` avisa se esquecer.
2. Quem **usa** um objeto na hora de carregar (por exemplo, para envolver uma função) precisa vir **depois** de quem o
   cria. Os módulos de expansão (`workplaces` em diante) ficam no fim por isso.
3. Funções chamadas só durante o jogo podem usar objetos de arquivos carregados depois.

## Como os módulos novos se encaixam

Os sistemas mais novos ficam em arquivos próprios e **envolvem** funções existentes em vez de reescrevê-las:

```js
const original = Biz.dayTick.bind(Biz);
Biz.dayTick = function (...a) {
  const r = original(...a);   // o que já existia continua acontecendo
  Rivalry.monthTick();        // e o módulo novo acrescenta o dele
  return r;
};
```

Assim cada sistema fica num lugar só e dá para tirar um módulo da lista sem quebrar os outros. Ao envolver, sempre
chame a função original e devolva o resultado dela.

## Jogo salvo

- `Game.snapshot()` (em `js/game.js`) monta o objeto salvo e `Game.load()` o restaura. Os campos salvos são listados
  um a um.
- **Dados novos de módulos de expansão** ficam dentro de `G.urban` (que já é salvo), cada módulo na sua chave:
  `G.urban.fin` (finanças), `G.urban.arsenal`, `G.urban.gates`, `G.urban.news` (notícias)... Assim não é preciso mexer no `snapshot`.
- As pessoas vivas são salvas por inteiro (`G.people`): campos novos numa pessoa (`p.debt`, `p.fame`...) já vão junto.
- Construções do jogador são salvas pela posição; obras de vila feitas pelo governador e pelo rei ficam em
  `Urban.E()` (adicionadas, removidas, mudadas de lugar) e são refeitas ao carregar.
- **Um dia do calendário é um mês da economia** (`ECON_DAYS = 1`): prazos em "meses" somam `G.day`.
- **Terreno 15 (três continentes):** o jogo salvo guarda `terrain` e `startIsle` (o continente onde o herói nasceu, 1 a 3), e o
  mundo é refeito com os dois (`WorldGen.run(seed, prog, terrain, isle)`). Jogos com `terrain < 15` não abrem: `Saves.old(s)`
  barra em `Game.load`, e o menu mostra o espaço com o selo "Versão antiga" (`Saves.info(n).old`).
- **Terreno 16 (reinos afastados):** em `World.generate`, com `terrainV >= 16`, os castelos de cada continente saem de
  uma busca por distância (o mais longe possível uns dos outros, a pelo menos 26 blocos do mar fundo e 36 do começo;
  48 sorteios, fica o de maior menor distância), e o território vai até 84 blocos do castelo. Jogos do terreno 15
  continuam abrindo com o mapa deles (a regra antiga fica no `else`).
- **Estradas limpas (`estradas.js`):** `Estradas.tidy()` roda no fim de `newGame` e de `load` (é o último arquivo a
  embrulhar os dois) e no mês (`'Estradas.tidy'` em `MONTH_ORDER`, depois de `CastleRoads.ensure`). Ela tapa vãos de um
  bloco, recolhe pontas sem prédio, liga à rede do continente os pedaços que servem a prédios e apaga os outros. Grava
  tudo em `Urban.E().roads` e nunca mexe na estrada do jogador (`E.mine`) nem nos blocos cortados (`G.roadCut`). Leva
  uns 15 ms. Antes de tudo, `Estradas.rings` abre a estrada em volta de cada imóvel (`Estradas.wantsRing(s)`: não é do
  jogador, não está escondido, tem 2 blocos ou mais e não é muro, portão, torre, caverna, acampamento, porto nem castelo)
  e liga o anel à estrada mais próxima (`Estradas.near`). Teste: `tests/estradas.test.js`.

## Mapa dos arquivos (pasta `js/`)

| Área | Arquivos |
|---|---|
| Base | `util` (aleatoriedade, matemática), `data` (itens, receitas, construções, criaturas, reinos), `dialog` (janelas de confirmação) |
| Ícones | `icons`, `icons2` (itens), `bicons` (construções), `heraldry` (bandeiras e brasões) |
| Mundo | `world` (geração, colisão, terreno e construções), `biomes`, `dungeon` (cavernas), `features` (arcos, cavalo, peso, estações e clima), `ambience` (luzes e clima visual), `mapview` (mapa grande) |
| Pessoas | `people` (identidade, relações, conversa, lojas), `families` (casas, empreendimentos, vilas fundadas, reino fundado), `homes` (casas dos moradores), `lifesim` (gravidez, luto, herança, boatos, carreiras, dívidas, crime), `heroes` (heróis dos reinos), `progress` (estatísticas, conquistas, diário) |
| Personagens e animais | `entities` (movimento, IA, desenho de pessoas e animais), `beasts` (animais da fazenda e dragão), `combat2` (bloqueio, golpe forte, esquiva, ordens) |
| Reinos e política | `diplomacy` (relações, guerras, alianças), `court` (títulos, o conselho único de cada reino — `c.council`, quatro cadeiras —, rivalidades), `crown` (decretos sem os de nome igual às leis, ações do soberano com o Grande Torneio, sagrar cavaleiros, Grandes Obras), `royalcourt`, `statecraft` (mensageiro de paz, renúncia), `faith` (religião) |
| Guerra | `war` (campo de batalha), `siege` (cercos), `arsenal` (máquinas e equipamento da tropa), `arena` |
| Vilas e cidades | `life` (crescimento das vilas, caravanas, estradas dos moradores), `urban` (obras do governador e do rei, estradas), `villageworks` (obras das vilas), `gate` (portão, porteiro, muralhas), `defense` (ataques vindos de fora dos muros), `graves` (cemitérios) |
| Economia | `market` (preços), `farming` (lavoura e animais), `content`/`content2` (mais construções e empreendimentos), `workplaces` (interiores e responsáveis de todos os prédios), `economy` (poder econômico das vilas, itens e lojas próprias, administração da vila), `finance` (poupança, empréstimos, investimentos, lojas do jogador), `rivalry` (concorrência e destaques) |
| Expansão | `expansion` (itens, receitas, lojas, origens das matérias-primas, ferramentas, magia), `expbuild` (as construções novas e o que fazem), `expdraw` (desenho delas no mapa e ícones), `assault` (assalto e defesa de castelo, guarnição 30, 10 catapultas), `favorites` (pessoas favoritas com estrela), `religion` (religiões e culturas dos reinos), `commerce` (insumos, oferta e procura, encomendas, riscos, funcionários, guildas, feiras, leilões, sócios e o painel), `society` (rede de amizades, reputação por grupo, níveis de amizade, romance, eventos, segredos, honra, política local e visitas), `reign` (o reinado: dilemas do conselho do reino, audiências, feudos, a lista única de complôs `R.plots` e o julgamento, espionagem, herdeiros, não agressão e vassalagem, economia de Estado e a moeda, generais e o baile), `bank` (o banco de cada reino: conta, títulos, empréstimos, expedições, cofre, tesouro nacional, crise, falência e anarquia), `politics` (eleições das vilas com mandato de 5 meses, círculo do rei e suborno, golpes de estado), `integrity` (regras que nunca podem quebrar: um rei por reino, governador vivo, tesouro nunca negativo, todo reino com banco; caminhos pelas estradas; carregue-o depois de `perf`), `perf` (desempenho: a virada do mês roda em fatias durante o jogo, índices de famílias e moradores, minimapa refeito aos poucos, cores e rotas guardadas; carregue-o depois dos outros, antes de `order`), `personas` (personalidade dos reis da IA), `laws` (leis e tribunal), `mercs` (companhias de mercenários), `games` (Jogos dos Dez Reinos), `travel` (viajantes entre vilas e reinos), `book` (o livro da crônica da dinastia), `uiplus` (sino e central de avisos, ficha do item, lucro nas oficinas, rendimento das construções, conversa organizada, camadas do mapa, chance na guerra e o grupo Gestão do Portfólio; Negócios abre como página do Portfólio; o Reinado é de `reinado`), `order` (todas as listas do mais barato ao mais caro; carregue-o por último), `treasury` (`Treasury.month(c)`: o mês do tesouro de um reino com todas as entradas e saídas — a mesma conta no Resumo, nas Finanças, em `Bank.health` e na crise do banco) |
| Reino em ordem (outubro) | `townplan` (vilas em quarteirões: lotes alinhados, estrada em volta de cada imóvel, avenida e estrada de volta; reorganiza na primeira vez e põe no lote, todo mês, o que nasce fora do traçado), `nobility` (poderes de cada título no reino; renunciar a título e deixar o governo), `bank2` (Bolsa dos Reinos, Fundo das Guildas, renda vitalícia, seguro das expedições, títulos de 1 e 24 meses), `regalia` (peças de leilão com forma própria no herói e moldura na mochila) |
| Estações e tratados (outubro) | `clima` (o tempo de cada mês, reino por reino: preço da comida no inverno, na colheita e na seca, estradas lentas na neve, colheita no outono, chuva atrapalha quem ataca), `pacts` (os tratados do jogo: casamento entre dinastias — com direito ao trono em `Reign.R().claims` —, comércio, tributos e reféns; as linhas, casamentos e reféns da aba Diplomacia do Reinado), `lineage` (árvore da dinastia no livro e no Portfólio), `realmboard` (Painel do reino: histórico mensal de cada reino, gráficos e ameaças) |
| Inventário e construções (outubro) | `invplus` (efeito dos anéis, balão com o nome do item, limpeza de itens que saíram do jogo), `buildroles` (o que cada categoria de construção faz: produção só fabrica e mostra o que produz, fazenda com loja do responsável que anda livre, cultura e obras com interior/responsável/loja, Defesa nas Obras, infraestrutura retirada, Estrebaria com cavalos, muro emendado no portão) |
| Mar, profundezas e legado (outubro) | `fog` (neblina do mapa, tesouros e carta do reino), `depths` (andares das cavernas, guardiões, lendários), `cavalry` (galope e carga a cavalo; companheiros com lealdade, pedidos, partida e amor — `COMP`), `music` (temas por lugar), `legacy` (conquistas novas e placar da dinastia), `sea` (navios, porão e comércio por mar, viagens com tempestades e piratas, piratas em alto-mar) |
| Feras, ordens e fora da lei (outubro) | `wildbeasts` (feras errantes: `Beasts`, recompensas e troféus — atenção: `beasts.js` é outro arquivo, dos animais da fazenda), `orders` (ordens de cavalaria: `KOrders`), `lawsplus` (multas na rua, contrabando, mercado negro, espiões: `LawsPlus`), `outlaw` (vida de fora da lei: `OutLaw`), `horses` (raças, haras, cruzamento e Grande Prêmio: `Horses`) |
| Obras da IA (outubro) | `npcworks` (`NpcWorks`: os governadores e reis da IA erguem as Obras nas vilas — caixa de obras de cada vila em `G.urban.npcw`, gosto pelo ofício do governador, regras em `NW_SKIP`, `NW_REQ`, `NW_MINLVL`; a obra vai para um lote do `TownPlan` com `Urban.addCivic`) |
| Obras em qualquer lugar (outubro) | `obrasplus` (`ObrasPlus`: obra erguida fora de onde você governa fica sua — `s.mine`, sem `village`, renda no mês; `Urban.foreignRealm` barra só o território de outro reino) |
| Caminho do dinheiro (outubro) | `moneyflow` (`Money.toPerson/toVillage/toRealm/toFamily/toChurch` e `Money.wrap`, que manda para quem recebe o que uma função tirou da sua bolsa; caixa da vila em `NpcWorks.addFund/fundOf`) · classes de Produção, Fazenda e Empreendimentos em `BR_CLASSES` (`buildroles`) · uma música só (`music`: `Sound.TUNES.alegre`) |
| Prisão e Portfólio (outubro) | `prison` (a Prisão de cada castelo: interior com celas, pena decidida pelo rei, `Crime.prison`; criada no fim de `Game.newGame`/`load`), `portfolio` (`PF_GONE`: páginas que saíram do menu e para onde vão; `Portfolio.paginate`/`pageAdv` dividem em partes o que não cabe em Títulos e corte; `Portfolio.outlaw` junta Fora da lei e Mercenários em abas `UI.sel.olTab`; `bizboard` (`BizBoard`: Empreendimentos em abas `UI.sel.bzTab`, histórico de 12 meses em `s.earn.hist` = [entrou, salários, mês], gravado antes de `Biz.dayTick` zerar o mês)) |
| Haras e assassinos (outubro) | `horses` (cavalos, raças e corridas; a construção `haras` com `LAYOUTS.haras` e os móveis `hsbreed`/`hsrace`/`hsbook` que abrem `UI.showHaras`; `Horses.market()` no Estábulo), `hitmen` (`Hitmen`: os assassinos e caçadores de recompensa são pessoas de `G.people` com `p.hit = { kind, by, why }`; troca o `Game.spawn('bandit')` marcado por um morador), `bands` (`Bands`: todo `Game.spawn('bandit')` ganha uma pessoa do bando — `G.urban.bands`, `p.band`, rank `bandit`; recruta moradores pobres da região ou forasteiros; `Bands.rob` dá nome ao ladrão do caixa; acampamento calmo até ser atacado: `camp.angryT`), `services` (`OutLaw.page` e `Mercs.page` redesenhados), `realmview` (`Board.page` redesenhado: faixa, saúde do reino e abas `UI.sel.rvTab`), `secret` (`Secret`: Sociedades secretas — troca `KORDERS` pelas sete sociedades com as chaves de `Commerce.GUILDS`, graus em `KO_RANKS`, irmãos em `p.soc` ou pelo ofício, convites e segredos em `G.urban.secret`; proteção em `Crime.commit`/`Prison.sentence`, investimentos em `Biz.forecast`, exército em `War.armyOf`, votos em `Politics.likes`; `Services.subs`/`paginate` deixam as páginas cabendo na janela), `justice` (`Justice`: prisões com `JAIL_CELLS`×`JAIL_PER_CELL` em `G.urban.justice.jail`, presos com `p.jail`; reis da IA prendem e abrem vaga; procurados em `.wanted`; assaltos encomendados; ações na conversa `jb*`; prisão e procurados na aba Leis e justiça do Reinado, `Justice.page(cs)`), `portfolio2` (`NegBoard` troca `UIP._raw.board` — Negócios em páginas; `Houses` — Grandes Casas em páginas; `Lines` — Linhagens em páginas), `olympics` (`Games.page` em páginas: evento, provas, registros, medalhas e lendas; classificação ao vivo em `Games.S().live`; página Jogos na Arena), `mapplus` (`MapPlus`: ícones e categorias das construções no mapa — `MAP_CATS`, `MAP_ICON`; filtros em `UI.sel.mapOff`), `castleroads` (`CastleRoads`: estrada em volta dos prédios do castelo e a do porto, gravadas em `Urban.E().roads`; feitos em `G.urban.croads`), `diaryview` (`DiaryView`: as páginas do Diário com `Services.subs`; troca o conteúdo de `UI.showDiaryM`)) |
| Vida à vista | `chronicle` (o Pregoeiro: notícias do mês, balões sobre os moradores, subida na vida), `profile` (Ficha do morador na conversa e passatempos) |
| Reinado (novembro) | `reinado` (`Reinado`: a janela Reinado do Portfólio, `knav = 'x:reign'`; papéis em `UI.sel.rnRole` — `'k:<reino>'`, `'v:<vila>'` ou `'t'` —, abas do rei em `UI.sel.rnTab` (`RN_TABS`, geradores em `Reinado.T`), Títulos e corte em `UI.sel.crTab`; `Reinado.route()` leva os atalhos antigos ao lugar novo e `Reinado.go(onde, aba)` abre; carregue-o por último) |
| Interface e controles | `ui` (HUD e janelas), `windows` (cenas de abertura das janelas: tabela WIN_SCENES), `interior` (lugares fechados), `input` (gamepad e toque), `audio`, `menu` |
| Três continentes (dezembro) | Mundo em `world` (`isleElev`: as três ilhas grandes de `ISLES` em `data`; `World.isleOf` = o continente de cada bloco; `isleAt`, `sameIsle`, `civIsle`, `sameIsleCiv`, `oceanMask`; `findPath` e `World.roadPath` devolvem `null` entre continentes sem procurar); `continentes` (`Isles`: abas por continente nas janelas com todos os reinos — `Isles.tabs(chave, civs)` e `Isles.pick(chave, civs)`, escolha em `UI.sel.isleTab`); `frota` (`Frota`: guerra entre continentes por navio — o estado da frota fica na própria guerra, `w.fleet = { st: 'port' / 'sea' / 'land', by, n, day }`; `Frota.turn(w)` para as guerras da IA, `War.monthWar` só chama o Conselho depois do desembarque, `Sieges.dayTick` atrasa os ataques vindos do mar); barco a remo × navio em `World.blocked(x, y, sail)` (`true` = barco a remo, só água rasa; `'ship'` = navio; `'sea'` = piratas e feras do mar) |
| Viagem por mar (dezembro) | `sea` (`Sea.dests` = um porto por reino de `CIV_DEFS`, sem o reino de partida e sem ilhas; `Sea.travel(again)` mostra `UI.loading(texto, fn, after, 'c_ship')` e faz a viagem por baixo dela na hora (`Sea.go` devolve a janela a abrir depois: piratas, diário de bordo ou naufrágio); `Sea.arrive` sai do imóvel de partida com `Places.exit(true)` e entra no porto de destino com `Places.enterRoom`). `UI.loading` ganhou `after` (roda quando a tela some) e `ic` (o desenho do medalhão); `Trans.show` não mostra a cortina enquanto a tela de carregamento está aberta |
| Imóveis isolados e desempenho (dezembro) | `WorldEvents.update` não roda com `G.place`; `roomSide(o)` em `entities` (0 fora de imóvel, 1 dentro do salão, 2 fora) filtra alvos e solta o alvo de quem está do outro lado; `drawPing` e a chegada do marcador param dentro do imóvel; `MapView.me()` (= `Game.anchor()`) no lugar de `P` no mapa; `mapChunk` e `World.miniColor` desenham o terreno original no lugar do salão escavado. Desempenho: `Idle` (fila de `requestIdleCallback`) em `entities`; pessoas em folhas (`humanCell`, sombra já na figura, quadros que faltam feitos com `humanWant` no tempo livre); árvores/objetos de um atlas (`World.objAtlas`); `ChunkAhead` (rcache) pinta os pedaços do chão à frente aos poucos no tempo livre; `RCache` renova no tempo livre; minimapa com a camada fixa guardada (`Game.miniLayer`); `fluido` não repinta o mundo parado atrás de janela aberta (`Game._frozen`, `caes` respeita); `MapView.resize` mantém a tela do mesmo tamanho; `Rolagem` não guarda rolagem ao trocar de janela. Teste: `imovel` |
| Porto fixo de cada reino (dezembro) | `Ports.place` (life) cria só os portos que faltam, um por reino (`Ports.of(ci)`), no lugar de cais mais perto do castelo, sem limite de distância (`Ports.spots(sea)` varre o mundo uma vez: 4×3 de terra firme com 4 blocos de água abaixo; terreno 15 só mar aberto e mesmo continente; 16 blocos de folga entre portos; `Ports.none` guarda o reino sem lugar). `Realm.found` chama `Ports.place` (sea). O porto entrou em `FIXED_STRUCTS`, saiu da janela de Construir (`ui` e `OBRAS_CLASSES`) e `Urban.restore` ignora portos em `added`/`removed`/`moved`. Testes: `portofixo`, `fundarreino` |
| Castelo em abas (dezembro) | `castelo`: `CastleTabs.html(court, cards, ci)` separa os cartões da janela por tipo (`kind`: `tit` títulos, `vil` governo das vilas, `cir` círculo do rei, `fe` fé, `mais` o resto; a corte vira `corte`) e monta abas `.cs3-tab`/`.cs3-pane` (só a escolhida aparece; as outras ficam no DOM com `hidden`). `CastleTabs.pane` transforma o `.sec` de cada cartão no cabeçalho (`.cs3-ph`, números curtos em `.cs3-meta`, frase comprida em `.cs3-lead`). A ação `cs3tab` troca de aba sem redesenhar (`UI.sel.cs3Tab`). `CastleTabs.faith` leva a fé para a primeira coluna. Estilos no fim de `style.css` (`.cs3-pane`, `.cs3-p-vil`, `.cs3-faith`). Teste: `pacote10` |
| Portos, transportes e malha de estradas (dezembro) | `life`: `Ports.find/fits/carve` põem o porto dentro do território, virado para `N/S/E/W` (`s.dir`, guardado em `G.portPos`); `Ports.at(x,y,d,u,v)` mapeia coordenadas do porto (u ao longo do lado do mar, v para fora); o píer é `T.BRIDGE` marcado em `World.pierMap` e a baía é `T.WATER`; `Ports.front/tip/foot` dão o lado de terra, a ponta e o pé do píer. `cais`: desenho das tábuas do píer (`World.paintTile`) e `Ports.recarve` depois de `Urban.restore`/`Estradas.tidy`. `embarque`: `SHIPS` ganha `canoe` e `sloop`; `G.fleet = {slots, seq, list:[{id,kind,name,hull,hold,at}]}` (`at` = okey do porto; `null` = em uso); `Cais.buySlot/buy/launch/sell/board/dock/layout`; `Game.boatAction` só embarca na ponta do píer e só desce num píer; `World.blocked` barra o barco sobre o píer; `Game.sprites` (gancho novo na lista ordenada do desenho, `k: 6`) desenha os barcos amarrados; `Sea.sail/arrive/wreck` movem o transporte de píer em píer; o save guarda `s.fleet` e migra `s.ship` e o item `boat`. `malha`: `Malha.search` (busca com custo de curva, estados bloco×direção) substitui as buscas em largura de `CastleRoads.link`, `Estradas.near/link` e `Ruas.join`; `Malha.rebuild` roda uma vez por jogo (`Urban.E().malha = MALHA_V`): tira o que não é volta de construção, seu ou píer, refaz as principais (`Malha.pairs`) e deixa `Estradas.tidy` ligar o resto; `Estradas.pieces` só mantém pedaço que encosta numa construção; `NpcRoads.build` não abre mais caminho. `Faith.placeShrines`: um santuário por continente entre dois reinos (`s.pair`), e a principal passa colada nele (`Malha.beside`). Testes: `portofixo`, `embarque`, `sea`, `estradas` |
| Recorte do brasão (dezembro) | `emblems`: `Arms.svg(a, size, cls, stable)` dá ao `clipPath` um id único a cada desenho na página (dois escudos iguais usavam o mesmo id, e com o primeiro escondido a partição vazava para fora do escudo); `stable = true` mantém o id fixo onde a imagem é guardada pelo texto do SVG (`Arms.img`, `Heraldry.img`). Teste: `brasao` (nenhum id de recorte repetido com o editor aberto) |
| Estrada principal em volta do continente (dezembro) | `malha` (`MALHA_V = 2`, refaz a malha uma vez): `Malha.pairs` ordena os reinos de cada continente pelo ângulo em volta do meio dele (`Malha.isles`: centro e raio pelos blocos) e liga vizinho a vizinho, fechando o círculo (2 reinos: um par). `Malha.direct` faz a principal com `search` em `o.dir` (passo para trás ou de lado custa `back`: o caminho tem o tamanho de Manhattan, em L ou Z), `o.flat` (chão com custo 1) e `o.bias` (custo pequeno perto do meio do continente: vai pela beira); sem caminho assim, cai em `Malha.line`. A volta dos acampamentos (`camp`) entra na máscara de onde não passa estrada (`Malha.bay`), sai de `keepMask` e não conta em `Estradas.anchored` (a ponta até o acampamento é recolhida). Santuário a 32+ blocos do castelo (`shrineOk`), fora do arranjo dos prédios do castelo (`Pack.castle`). Teste: `estradas` (pares em volta, distância pela estrada ≤ 1,25 × a mínima, acampamentos sem estrada) |
| Primeiro a construção, depois a estrada (dezembro) | `malha`: `Estradas.vacated` compara o lugar de cada imóvel com anel (`ringType`) com a última olhada (`Estradas._pos`, refeito em jogo novo e carregado) e devolve os lugares que ficaram vazios (mudou, saiu ou foi escondido); `Estradas.dropOld` apaga o anel desses lugares, menos o bloco que encosta (nas 8 direções) numa construção visível e o caminho mais curto entre estradas que, sem ele, ficariam desligadas (busca curta por fora do pedaço); a ligação solta é recolhida por `spurs`. Roda antes de `Estradas.rings` (arrumação do mês) e logo depois de `TownPlan.organize` (`Estradas.dropNow`). `Lotes`: em `organize`, as casas escondidas saem da grade (`Lotes.park`: `sgrid` limpo, `s._park`) e `members` as ignora; em `Towns.show`, a casa que surge vai para fora do traçado por um instante (`x = -10000`) e a arrumação a põe no lote livre mais perto do centro sem mexer nas outras (`Lotes.place`, que a descarta se não houver lote) e chama `TownPlan.roads`. `LOTES_V` (em `TownPlan.S().lotes`) rearruma cada vila uma vez nos jogos salvos; `MALHA_V = 3`. Testes: `estradas` (casa futura fora da grade; a que surge ocupa o lote, tem estrada e não muda as outras; a volta de quem sai some) e `kingdoms` (a ocupação ignora as escondidas) |
| Cargo na corte e alas do Reinado (dezembro) | `cidadania`: `COURT_KEEP = { aff: 50, rel: 80, grace: YEAR_DAYS }` e `Cid.keep(ci)` (`ok` = amizade do rei 50+ ou relação 80+; `grace` = primeiro ano desde `courtier.since`, com `until`); o `RoyalCourt.tick` embrulhado tira da corte só com `!ok && !grace`. `royalcourt`: saíram a saída por relação < 10 e a expulsão por ausência (`COURT_ABSENCE` ficou sem uso); a guerra continua. Textos: o convite, o cartão da corte (`ui.js courtCard`), o aviso do primeiro ano (lista de avisos de `ui.js`) e a linha `.cd-keep` em `Gab.courtPage`. Teste `corte` (6b). `reinado`: `RN_GROUPS` ([chave, ícone, nome, abas]) e `Reinado.groupOf(t)` (aba fora das alas vai para a Coroa); a fileira `.rn-tabs.rn-nav` mostra a ala aberta (`.rn-grp.on`: nome `.rn-gh` e as abas `.tab`) e as outras como `button.rn-grp` (`data-act="rnTab"`, para a última aba usada, `UI.sel.rnLast`, com a soma dos avisos). Computador: uma linha só (altura de antes). Celular: rola de lado, a ala aberta com `order: -1` e a altura de antes (42 px: os quadros de Leis contam com ela) |
| Nome da sociedade (dezembro) | `soclore`: `SocNames` — `SOC_BASE_NAMES` guarda os nomes de sempre; `SocNames.apply()` (em `newGame` e `load`) põe por cima os escolhidos (`G.urban.socNames`) em `SECRET_SOC[k].name` (o mesmo objeto de `KORDERS[k]`) e nas peças `ko_<parte>_<k>`; `SocNames.rename` só para `Soc2.leader()` (a sua: `own.name`). Botão `data-act="ko" data-op="rename"` no quadro do líder (`Soc2.memberPage`). Teste `socnome`. (`templos`: o lugar novo do templo é procurado sem construções e a mudança confere x ou y) |
| Paradeiro (dezembro) | `paradeiro` (carregado por último): `Where.spot(p)` diz onde a pessoa está (`'games'` para os reis no dia das Olimpíadas, quando `Games.S().on`; `familySpot()` para o cônjuge e os filhos: `castle:<reino principal>` ou `home:<casa maior>`; `castle:<ci>` para o rei, a rainha e os herdeiros dos outros reinos); `Where.here()` diz a sala em que você está. `Where.sweep()`, chamado depois de `Places.people` e `Places.enterRoom`, tira de dentro quem está em outro lugar ou quem foi puxado da rua (`e.outside`) sem trabalhar ali (`worksHere`: loja, emprego, porto, castelo, capela). A pessoa de fora volta a ser ela (`G.spawned`, `inRoom = false`). Teste: `paradeiro`. |
| Estradas de 2 (dezembro) | `faixas` (antes de `paradeiro`): o traçado de sempre desenha a linha do meio; `Faixas.want` dá a cada bloco da linha a segunda faixa — o primeiro quadrado 2 × 2 em volta dele (direita/baixo, depois os outros lados) todo em chão livre (ponte ao lado de ponte, na água), fora da volta de acampamento, caverna, porto e cais (`noLane`). As faixas ficam em `Urban.E().lane`. O `Estradas.mask` sai sem elas (pontas e pedaços olham só a linha), mas a faixa que liga duas linhas e a porta do castelo voltam a ser linha (`joins`). O `Malha.lay` promove a faixa que está no caminho, e o `Estradas.spurs` não recolhe faixa. O `Faixas.all()` roda no fim de `Estradas.tidy` (até 3 passadas, até assentar) e o `Faixas.area()` depois de `TownPlan.roads`. Vilas: `PLAN_HX/HY` 18 × 15, `PLAN_ROW = 4` (também em `agrupar` e `npcworks`), `span` 2/6/10, 2 blocos livres em volta do lote (`fits`, `placedOk`); vizinhos a 2 (rua dividida) ou a 5 ou mais (`ruas`). `PLAN_V = 2` rearruma as vilas dos jogos salvos. `VilaGov.ring` a 3 blocos dos lotes. Testes: `estradas` (escada medida na linha do meio), `gate` e `fortaleza` ajustados. |
| Muralha em quadrado (dezembro) | `vilagov`: `vbox(vi)` (os imóveis da vila e o que está nos lotes dela; fora o castelo e `PACK_CASTLE`) e `castleBox(ci)` dão o retângulo, e `bestSquare` escolhe o quadrado (3 a 6 blocos para fora, o lado menor crescendo para um lado ou o outro) de menor `lineCost`. Construção pesa 1000, árvore 10, cruzar o muro de outro cercado (`s.village !== own`) 1000; a parede comum na mesma linha não pesa, e a volta toda murada vale -1. `square(b)` lista muros, `block` (árvore/planta/pedra/construção: `enclose` e `castleEnclose` recusam, avisam e marcam `G.ping`) e travessias (estrada dos dois lados da linha). `mainRoad` escolhe a travessia que chega, por fora, mais perto da porta de outro castelo: o portão tem no máximo 2 blocos, e as outras travessias e a estrada que corre na linha viram muro. Sem travessia, o portão vai no trecho de estrada da linha (ou no bloco mais perto de um castelo). `build` ergue e roda `Estradas.tidy` para religar por fora. `undoOld()` (uma vez, `Urban.E().cerca < CERCA_V`) tira as peças da volta antiga (vila: 15 a 19 × 12 a 16 blocos do centro; castelo: a faixa da caixa antiga) e devolve o custo (`VG_WALL_COST`/`VG_GATE_COST`) ao caixa ou ao tesouro. Testes: `vilagov`, `fortaleza`, `muralhavelha`. |
| Um vestido, o resto na mochila (dezembro) | `game.js`: `Inv.eqN(k)` (quantos encaixes estão com o item) e `Inv.free(k)` (o total menos os vestidos). `Inv.cellN(k)` da pilha principal desconta os vestidos, e `Inv.bag()` mostra a casa enquanto sobrar algum (as partes separadas não se juntam mais ao equipar). `UI.discard` descarta só a pilha escolhida quando há um igual vestido; `Store.move` para o baú, `showChest` e `showGift` usam `Inv.free`. O encaixe não mostra mais a pilha, e a ficha da mochila (`janelas3`) mostra "N na mochila · 1 vestido". `P.inv[k]` continua sendo o total. Teste: `vestido`. |
| Vocação (dezembro) | `vocacao` (antes de `paradeiro`): `Vocacao.orient(p, k)` guarda `p.aim`/`p.aimPts` (mudar de orientação guarda metade). `monthTick` (Month) soma `rate(p)` (100/`VOC_MONTHS`, ×1,4 com o traço de `VOC_FIT`, rabugento ×0,7, amizade 60+ ×1,25, abaixo de 0 ×0,3) e, aos 100, chama `Progress.setProf` (governador espera você ter um reino). Com amizade abaixo de 0, 10% por mês de trocar para `ownWay(p)`. `UI.showProf` foi refeita (orientar, preparo e meses); `setprof` na conversa orienta; `Grown.emancipate` aos 18 segue `p.aim` com 50%+. Teste: `vocacao`. |
| Herdeiro criança (dezembro) | `menor` (depois de `paradeiro`): `Game.continueAs` não pula mais o tempo (antes ia até os 14). O wrapper guarda antes da troca `Menor.before(c)` (fama, `Homes.houseOf` só se o domicílio é dele, `Society.ties`) e depois aplica `Menor.after`: `G.fame = c.fame` (`G.genStart.fame = 0`), a `vhouse` vira `house` do jogador com `built: true` (some de `G.npcHouses` por `Homes.removed`), afeto de quem só conhecia o herói ×0,3, amigos 50 / melhor 65 / confidente 80, desafetos −25, namoros e amantes do herói acabam. `Menor.on()` = `P.age < 16`: `playerLook` com `scale` de criança, `Ride.speed` × `pace()`, `canHit`/`hostile`/`Game.damage` sem luta, `War.start` → `War.simulate`, bloqueios (Assault, Arena, Society, `startSiege`, `declareWar`, `Chiefdom.challenge/grant`, `RoyalCourt.join`, `Court.requestTitle`, `People.date/propose`, `Biz.hire/fire`). `Succession.pass` sem cônjuge escolhe regente (`pickRegent`: irmão adulto ou conselho; `r.was` devolve o posto no `tick`). Tutor em `G.urban.tutor`; `Month` `Menor.monthTick` recolhe o caixa dos `Biz.list()` e encerra aos 16. Teste: `menor`. |
| Núcleo | `game` (estado, laço principal, salvar e carregar) — carregado quase por último |

## Desempenho: o que evita travadas

- **Chão aos poucos:** apagar `World.chunks` (estação, obras, estradas) não repinta mais a tela num quadro só. Cada pedaço
  pintado também fica em `World.chunkOld`; durante o desenho do jogo (`World.chunkLazy`), passado `CHUNK_BUDGET` ms no
  quadro, o pedaço antigo aparece e o novo fica para o quadro seguinte. `chunkOld` é esquecido ao trocar de mapa (caverna)
  ou ao entrar e sair de um cômodo. O mapa grande (`mapview`) sempre pinta na hora.
- **Desenhos das estações:** `World.makeSprites` guarda um conjunto por estação em `Perf.sprites`; `Perf.prepSeason`
  prepara a próxima com o jogo pausado ou uma janela aberta (`perf.js`).
- **Recorte dos prédios:** `RCache.anySeason` reaproveita o recorte de outra estação com 10 pontos de folga.
- **Cópia de segurança:** `Resume.write(true)` compacta com `LZ.compressAsync` (Web Worker); `Resume.write()` sem argumento
  (ao fechar ou trocar de aba) continua compactando na hora. `Resume.seq` impede que uma cópia antiga sobrescreva a nova.

## Ganhar e perder um trono

- **`Game.onGainRealm(ci)`** (em `game.js`) roda sempre que um reino passa a ser seu: é chamado por `Game.becomeRuler`
  (conquista, usurpação, reivindicação, fundação em `Realm.found`, herança por casamento, fim da regência). Tira o título
  de nobreza do próprio reino (`Court.holdings`, `syncPrincipal`), o procurado (`Crime.clear`), a corte de outro rei
  (`RoyalCourt.leave`), o governo de vila do reino (`Game.syncRealmVillages`), guerras, vassalagem, tratados e
  tributos e reféns (dos Tratados) entre dois reinos seus, e espiões e reivindicações do reino ganho.
- **`Game.onLoseRealm(ci)`** roda depois de `c.ruler` deixar de ser `'player'`, em todos os caminhos: `Game.rebellion`,
  `Bank.collapse`, revolta das famílias (`families.js`), cerco perdido (`siege.js`), rendição (`War.cede`),
  `Abdicate.go`, golpe (`politics.js`, via `Succession.seat`) e `Succession.seat` (sucessão e regência). Limpa decretos,
  inflação, `tradeBonus`, conselho (`c.council`, `p.council`), os complôs do reino (`R.plots` com aquele `ci`),
  `G.warCall`, vassalos, `G.mainRealm`, feudos e o dilema do Reinado; sem nenhum reino, zera complôs, generais, espiões e
  moeda do Reinado (a dívida é do banco do reino e fica com ele).
- Caminho novo de ganhar ou perder um trono: chame o gancho (perder: só se o reino era do jogador).
- Regras que valem a qualquer hora: `Crime.wanted` não vale no reino do jogador; `Court.titleLive(ci)` (sem título no
  próprio reino e vantagens suspensas com `Court.atOdds`, guerra com um reino seu) é usado por `Court.discount`,
  `Court.stipendTick` e `Nobility.power`; `Game.syncRealmVillages` também roda todo mês (vila que entra num reino seu).
- `Game.fixRealms()` acerta jogos salvos antigos no `Game.load` (idempotente).

## Um sistema de cada (fusão dos duplicados)

- **Conselho:** só o do Court (`Court.council(ci)`, cadeiras `COUNCIL`). `Reign.member(k, ci)` e `Reign.councilors(ci)` leem
  essas cadeiras; os dilemas (`Reign.DILEMMAS`, `who` = cadeira) vêm do conselho do reino principal; `spySkill(ci)` usa o
  espião-mor. Lealdade = `p.aff`; ambição = `p.amb` (criada em `Court.traits`).
- **Complôs:** uma lista, `Reign.R().plots` (`{ pid, kind, ci, ripe, found, seat?, fam? }`). O `Court.dayTick` cria os do
  conselho com `Reign.newPlot(..., { ci, seat })`; o `Reign.monthTick` descobre e faz atacar (`Court.strike` para quem tem
  `seat`); julgar é `Reign.resolvePlot` (Reinado → Conselho). `Court.plotsOf(ci)` só lê essa lista.
- **Tratados:** `Pacts` (casamento, comércio, tributo, reféns). No Reinado só `nonagg` em `R.treaties` e a vassalagem.
- **Justiça:** tribunal = `Laws` (casos e leis) + `Justice` (prisão); audiências = `R.aud` (o `Reign.dispute` abre a briga
  de herança). Decretos com o nome de uma lei saíram (`DECREES` não tem feira, toque, caça, escolas).
- **Moeda:** `Reign.debase/strongCoin`, com `c.inflation` em meses (o `Crown.monthCiv` desconta).
- **Exército:** `Game.kRecruit(ci, n)`; `Game.maxGarrison()` = `GARRISON_MAX` (30, em `game.js`).
- **Tesouro:** `Treasury.month(c)` → `{ inc, exp, tin, tout, net, netMust }` (cada linha `[rótulo, valor, opcional]`; o
  opcional para sem ouro). Caminho novo de ouro mensal num reino do jogador: acrescente a linha lá. A dívida é a do banco
  (`Bank.K(ci).debt`); o histórico é o do `Board`; sacar e depositar só com `Bank.take/give`.
- **Jogos salvos:** `Game.migrateFusion(s)` (no `Game.load`, depois do `fixRealms`, idempotente) converte o conselho e os
  complôs antigos, os tratados/reféns do Reinado, os decretos repetidos e a dívida da coroa, e descarta tribunal e
  audiência pendentes da coroa.

## Testes

- `npm run check` — sintaxe de todos os scripts e lista de carregamento (rápido, sem navegador).
- `npm test` — o check e depois os testes de `tests/*.test.js`, cada um num Chrome sem janela com um jogo novo.
- `node tests/run.js soak` — o teste longo: 10 anos com o mês em fatias e sustos (reis e governadores que morrem, tesouro que some); confere todo mês um rei por reino, nenhum governador morto, tesouro nunca negativo e quadros abaixo de 40 ms, e salva e carrega a cada 40 meses (tudo tem que voltar igual).
- `node tests/run.js gate` — só os testes com "gate" no nome.
- Para usar outro navegador, defina a variável `CHROME` com o caminho do executável.
- **Acompanhar a rodada:** no terminal aparece uma barra que anda a cada teste
  (`▕████░░░░▏ 62/146 42%  ✔ 61  ✖ 1  ⏱ 06:12  ⌛ ~08:30  ▶ testes rodando agora`); a previsão do que falta usa quanto
  cada teste levou na última rodada (`tests/.run/tempos.json`). Com a saída indo para um arquivo, cada teste sai numa
  linha com `[feitos/total]`. Enquanto roda, `tests/.run/progresso.txt` tem o andamento; no fim, `tests/.run/ultima.log`
  guarda a rodada inteira com o detalhe de cada falha (a pasta `tests/.run/` não vai para o git).
- **Velocidade:** 4 testes por vez (`JOBS=n` muda), os mais demorados da última rodada começam primeiro (nenhum sobra
  sozinho no fim) e os que medem tempo rodam um de cada vez no fim. O Chrome abre com `--disable-gpu`: sem janela ele
  emula a placa de vídeo no processador, e com vários testes juntos a emulação engasgava (até 0,5 quadro por segundo).
  A maior parte do tempo de cada teste é o jogo novo (uns 5 s sozinho; com 4 juntos, bem mais).

- `node tests/run.js paginas` — percorre todo o menu do Portfólio e todas as abas e sub-abas (clicando os botões de aba),
  no computador e no celular, com o herói rei e governador, três empreendimentos e seis meses de jogo; falha se uma aba
  rolar, tiver página ou quadro cortado, quadro que rola por dentro, página vazia ou meio vazia (menos de 35%) antes de
  outra, ou passar do limite de páginas da tabela `LIMITES` (computador: 1 por aba; Leis e justiça 3 — o tribunal com até
  5 casos; a vila do governador 3. Celular: 4 por aba, com folga maior para as listas que crescem — Leis 10, vila 8,
  ranking das Grandes Casas 16, Por reino e Rival 8, Inquietas 8, meses do Painel 6, Títulos 6, Painel dos empreendimentos
  7). As partes ◀ 1/2 ▶ das listas não contam.

Cada teste exporta uma função que devolve a lista de falhas (vazia = passou). Use `open()` do `tests/harness.js` para
abrir o jogo e `page.evaluate(...)` para mexer no jogo por dentro.

## Convenções

- Textos do jogo em **português**; nomes de código em inglês. Comentários em português, explicando o porquê.
- Quebras de linha **LF** e codificação **UTF-8** (`.gitattributes` e `.editorconfig` cuidam disso).
- A moeda do jogo é o **Salin** (🪙).
- Cada mudança para o jogador entra no **LEIAME.md**.

## Janelas

- **Tamanho das janelas:** as principais (`WIDE_PANELS`), as de negociar e o baú ocupam a tela inteira; as de pouco conteúdo
  têm, no computador, o tamanho do conteúdo (centralizadas, até a altura da tela). No celular, todas ocupam a tela inteira.
- **Cena de abertura:** `UI.scene({ ic, title, kicker, line, chips, theme })` monta a faixa colorida com medalhão;
  `UI.personScene(p, frase)` faz o mesmo com o retrato da pessoa. Temas: gold, green, red, blue, earth, purple, amber,
  stone.
- **Cartões de ação:** `UI.tiles([{ ic, label, sub, attrs, cls, off }])` (o mesmo visual dos cartões da Casa).
- Para dar cena a uma janela sem mexer nela, acrescente uma linha em `WIN_SCENES` (`js/windows.js`).
- O menu do Portfólio é filtrado em `js/portfolio.js` (as páginas antigas continuam em `UI.kPage` e são reaproveitadas).
- As páginas do Portfólio já aprovadas (Visão geral, Família, Empreendimentos, Reino e Grandes Casas) não devem mudar; o
  visual de Coroa e títulos continua no papel Títulos e corte do Reinado.
- **Menu inicial (layout fixo, aprovado em dezembro):** em toda tela deitada o título fica à esquerda e a janela do menu
  inicial (Continuar, Novo jogo, Jogos salvos) à direita, centralizados na altura; só o celular em pé põe o título em cima.
  Novo jogo (criar herói) e Jogos salvos cobrem a tela toda (8 px de folga), sem o título e sem o botão de idioma
  (`.menu-wrap.compact ~ .lang-pick`), que só aparece no menu inicial. CSS no fim do bloco do menu em
  `css/style.css` ("menu inicial: layout fixo"); a altura vem de `Menu.fit()` em `js/menu.js` (`side` = título ao lado,
  `full` = tela cheia). Não mude sem pedir.
- **Visual do menu (dezembro):** as três janelas usam classes `mx-*` (`js/menu.js`) e o bloco "menu: visual novo" no
  `css/style.css`, preso em `#menu` para vencer as regras antigas de `.menu-card`. Ícones em `MENU_ICONS`/`mxi()`.
  Cores: bolinhas (`cset`) no computador e `‹ ● ›` (`ccyc`) em `body.small`/`body.touchui` (padrão de toque de 40px).
  O fundo (`Menu.layers`) pinta as partes paradas uma vez por tamanho de tela em camadas (céu, longe, meio, perto,
  vinheta, nuvens) e `drawBg` só desenha o que se mexe; paralaxe pelo mouse, desligada com `prefers-reduced-motion`.
  Sem atalhos de teclado nas três janelas (decisão de dezembro).
- **Tela de carregamento:** HTML fixo no `index.html` (`#loading`: estrelas, brasas, o SVG do castelo `.ld-land`, o selo
  `.ld-seal`, a barra `.ld-bar` com `.ld-pct`, a etapa `.ld-step` e a dica `.ld-tip`); `UI.loading(texto, fn)` cria as
  brasas uma vez, troca as dicas de `LOADING_TIPS` (`js/ui.js`) e some com a classe `out`. Só animações de transform e
  opacidade (seguem suaves com o jogo ocupado gerando o mundo).
- **Caixas de diálogo:** `js/dialog.js` (e o aviso de versão em `Menu.showUpdate`) usam `.dlg-box` com medalhão `.dlg-ic`,
  `.dlg-orn` e `.dlg-btns` (`primary` em ouro, `danger` em vermelho); estilo no bloco "caixas de diálogo: visual novo",
  no fim do `css/style.css`. Nenhum texto de tecla na tela; Enter confirma e Esc cancela continuam funcionando.
- **Visual do herói:** penteados em `HAIR_STYLES` (25), barbas em `BEARD_STYLES` (15) e maquiagens em `MAKEUP_STYLES` (10,
  só a heroína, no lugar da barba) — todas em `js/menu.js`, com `MENU_LOOKS` ligando cada chave à lista. O desenho fica em
  `humanBody` (`js/entities.js`): cabelo de trás, cabelo da frente (o `switch`), barba e, no rosto feminino,
  `MAKEUP_LOOK[o.makeup]` (batom, blush, sombra, delineado, pinta, brilho, pintura de guerra). A escolha vai para
  `P.style.makeup` (salvo com o jogo), entra no `playerLook()` e na chave do cache das figuras; o espelho de casa
  (`UI.showMirror`) troca a maquiagem no lugar da barba.
- **Reinado** (`js/reinado.js`): reúne Seus reinos (`k:`), Suas vilas (`v:`), Finanças do reino (`x:finance`), Coroa e
  títulos (`crown`), Vilas e guardas (`villages`), Sociedade (`x:society`) e Tratados (`x:pacts`). Esses atalhos, `ksub`,
  `crtab`, `Reign.show(aba)`, `UIP.goPage('x:reign', aba)` e `UI.showKingdom(ci)` passam por `Reinado.route()`/`Reinado.go()`
  (tabelas `RN_KSUB` e `RN_RG`). Regra da casa: **cada número, quadro e ação aparece num lugar só** — tesouro, saldo, povo e
  guarnição só na faixa do rei; a renúncia na aba Reino; o banco e o bolso ⇄ tesouro no Tesouro (a janela do banco não tem
  mais depositar/sacar); os guardas de cada posto no lugar dele (`UI.guardsHtml(post)`, `'away'` para os de fora) e as lojas
  sem dono na vila ou no reino delas (`UI.vacancyHtml(filtro)`). Os quadros vêm de funções pequenas: `Reign.*Html`
  (dilema, complôs, espiões, audiências, feudos, herdeiros, orçamento e moeda, tropa, generais, baile, bobo, castelo,
  crônica), `Laws.lawTiles`/`casesHtml`, `Justice.page(cs)`, `Pacts.rowFor/wedCard/hostCard/worldCard`, `Bank.kingCard`,
  `Politics.villageCard/throneCard`, `VillageAdmin.cards`, `UI.titlesPairHtml/courtInvHtml/relCardHtml/villageWaysHtml`.
- **Páginas do Reinado:** papéis de rei e de governador são divididos por `UI.fitReino('x:reign')` (veja "Paginador do
  Portfólio" abaixo); Títulos e corte usa o modo `kdesk` com `data-nav="crown"` e `Portfolio.paginate` no computador.

### Paginador do Portfólio (Portfólio em menos páginas)

Meta: cada aba numa página só no computador (1366×720); quando não cabe de verdade (listas que crescem), o mínimo de
páginas, sem página meio vazia antes de outra, sem quadro cortado e sem quadro que role por dentro. No celular deitado
(844×390, `body.small`) o mesmo, com páginas inteiras lado a lado.

- **Dois paginadores, um para cada caso:**
  1. `UI.fitReino(nav, pkey)` (`ui.js`) — páginas inteiras lado a lado (`.kpages > .kpg`, trocadas arrastando, pelos pontinhos,
     pelas setas ‹ › e pela roda do mouse no computador). Vale no celular para TODAS as páginas do Portfólio (inclusive as
     de Gestão: Avisos, Painel, Sociedades, Serviços e Jogos — `uiplus.js` manda essas para cá só no celular) e, no
     computador, só para o Reinado (`x:reign`). As outras páginas do computador usam o modo `kdesk` (uma grade que enche a
     janela) ou o desenho próprio delas.
  2. `UI.pageList({ items, over, key, host, store, act })` (`ui.js`) — lista que cresce com o jogo, no computador: o que não
     cabe vira partes ◀ 1/2 ▶ no `host` (as abas). É o único laço; `Portfolio.paginate/pageAdv` (`crpg`),
     `Services.paginate` (`svpg`, listas `.sv-pl`), `BizBoard.paginate` (`bzbpg`, listas `.bzb-pg`) e o Painel do reino
     (meses) e os Avisos (`lppg`, em `realmview.js`) só dizem qual é a lista, onde guardar a parte aberta e onde pôr o ◀ ▶.
- **Como o `fitReino` monta as páginas:** o conteúdo da `.kpg` é achatado em "unidades" (os quadros; os invólucros
  `.kbody`, `.sv-root`, `.sv-pg`, `.cr-page`, `.soc`, `.tpair`, `.nb-k2`, `.ln2-two`... são abertos no celular) e o começo
  (`.pg-head`, `.tabs`, `.rg-top`, `.rn-roles`) se repete no alto de cada página. Cada unidade entra na página atual; se
  não cabe: (a) se é grande (mais da metade da página; dois terços no computador) e ainda sobra 30% da página, ela **escorre**
  — começa aqui e continua na próxima; (b) se cabe inteira numa página nova, vai para a próxima — antes disso, no Reinado,
  um quadro menor que vem depois pode ocupar o espaço que sobrou (até 8 à frente); (c) maior que uma página, escorre.
  **Escorrer** (`flow`): o quadro é desmontado em peças (os filhos dele; um filho grande que é lista — filhos parecidos — ou
  que não cabe numa página é desmontado nas linhas dele; uma peça que não cabe sozinha é desmontada de novo) e remontado
  página a página numa cópia vazia do quadro, com o título `.sec` repetido (`.kcont`); um subtítulo nunca fica sozinho no
  pé da página. Nunca são desmontados: `select, svg, canvas, button, .ju-cells, .seg, .chips, .tabs, .act-row, .rn-it,
  .rn-row, .rn-dip, .law, .rn-seat` (`solid`) e os desenhos da lista `keep` (mapa, árvore, pódio...), que vão inteiros
  para uma página deles. `.kalone` fica sozinho na página.
- **Reinado (`x:reign`):** grade de duas colunas "em tijolos" (`.kmas`): linhas de 2px, cada quadro ocupa as linhas da altura
  dele (`grid-row-end: span`) e `grid-auto-flow: dense` faz um quadro baixo subir para o buraco ao lado de um alto. `.wide`
  ocupa a largura toda. No celular os quadros ocupam a largura toda e os baixos (menos de 42% da página) ficam dois a dois
  (`.khalf`); os papéis e a faixa do rei dividem a primeira linha; abaixo vêm as abas.
- **Textos longos:** linhas cortadas (uma ou duas, com `text-overflow`/`-webkit-line-clamp`) ganham o texto inteiro no
  `title` sozinhas (fim do `fitReino`).
- **Como escrever um quadro novo para caber:** um `<div class="card">` com `<div class="sec">título <span>resumo</span></div>`
  e o conteúdo; listas como um elemento com os itens como filhos diretos e parecidos (mesma classe) — assim o paginador
  divide a lista e não o item; linhas baixas (`.rn-it`, `.rn-row`: ícone, nome, uma ou duas linhas de texto, botão); texto
  explicativo curto (o detalhe vai no `title`); `.wide` só se o quadro precisa da largura toda; nada de altura fixa,
  `flex: 1` com `min-height: 0` ou `overflow: auto` no celular (o quadro encolheria e rolaria por dentro — o paginador mede
  a altura de verdade). Regra de CSS que valha durante a montagem deve usar `.kpg.kpage[...]`, não `.kpages > .kpage`
  (a página só entra na trilha `.kpages` depois de montada).
- **Medir:** `node tests/run.js paginas` (abaixo) e, para olhar, as fotos de cada aba (veja o teste).


