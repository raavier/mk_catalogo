# Catálogo

App pessoal, de acesso restrito. Este repositório tem só o código: os dados ficam num repositório privado.

- `index.html`, `estilo.css`, `app.js`, `nucleo.js`: o app, sem dependências.
- `conta.js`: criar conta, entrar, esperar a aprovação e, para quem administra, o painel Pessoas. Vale para o catálogo e para o jogo.
- `firestore.rules`: as regras que valem no servidor.

## Publicar

- O app fica em https://cavaleiro-mago.web.app (Firebase Hosting). `./publicar.sh` publica o último commit, só com os arquivos do app.
- O endereço antigo, no GitHub Pages, serve a `main`; `endereco.js` leva quem chega lá para a mesma página no endereço novo.
- Dá para instalar como app: `manifest.webmanifest`, `icones/` (gerados de `icone.svg`) e `jogo/instalar.js`, que mostra o botão na lista de partidas. Não há service worker; ele só será preciso para as notificações.
- Mudou algum `.js` ou `.css`? Some 1 no `?v=` de todos: o navegador guarda esses arquivos por um dia.

## Contas e dados

Firebase no plano grátis (Spark), pela API REST: login por e-mail e senha no Authentication, dados no Firestore. `conta.js` cuida disso, e **quem manda são as regras em `firestore.rules`**.

| Coleção | O que é | Quem lê | Quem grava |
|---|---|---|---|
| `pessoas/<uid>` | `apelido`, `email`, `estado` (`aprovado` ou `recusado`) e `papel` (`edita` = pode editar o catálogo) | a própria pessoa e quem administra | a pessoa cria; depois, só quem administra |
| `apelidos/<apelido>` | garante um dono por apelido | quem tem conta | quem cria a conta |
| `partidas/<id>` | uma partida; o texto `json` traz tudo, e `logins`, `ativos` e `estado` servem às regras e às buscas | quem tem conta; o robô, só as terminadas | quem está nela |
| `edicoes/<apelido>` | edições do catálogo de uma pessoa | quem tem conta | só ela, se tiver o papel `edita` |
| `estatisticas/<id>` | ficha da partida | quem tem conta | quem jogou |
| `desafios/<semana>_<apelido>` | o melhor resultado de cada um no desafio da semana | quem tem conta | a própria pessoa, só com a semana aberta e só para melhorar |
| `conquistas/<apelido>` | as conquistas de uma pessoa | quem tem conta | só ela, e nenhuma some |
| `bugs/<id>` | relato de problema, com o retrato da partida | quem relatou, quem administra e o robô dos relatos | a pessoa cria; quem administra e o robô mudam o estado e a resposta |
| `segredos/github` | chave **só de leitura** do repositório privado (imagens e textos) | quem tem conta | quem administra |

- Quem cria a conta já joga. Quem administra pode bloquear, e só essa conta pode usar o apelido `ravi`.
- Todo jogador recebe a chave do GitHub, por isso o app recusa uma que grave.
- As gravações levam a versão lida (`updateTime`). Se outra pessoa gravou no meio, o Firestore recusa e o app relê e tenta de novo.
- O Firestore não guarda versões antigas: **Pessoas → Cópia de segurança** baixa tudo em JSON. O mesmo lugar traz do repositório privado o que ainda não está no Firestore, sem escrever por cima.
- Limite grátis: 50 mil leituras e 20 mil gravações por dia. A lista de partidas só relê as que estão em andamento.
- Quem administra: o uid em `CONTA.admin` (`conta.js`, só para a tela) e em `admin()` (`firestore.rules`, o que vale).
- Testes das regras: `npx firebase-tools emulators:exec --only auth,firestore --project demo-mk "node --test testes_conta/regras.test.mjs"` (precisa de Java).

## Conhecendo juntos

`jogo/guia.js` mostra cada botão na primeira vez, em duas partes: a lista de partidas e a mesa. Só destaca o que está na tela, sem apertar nada. Botão novo pede um passo em `PASSOS`; passo sem elemento na tela é pulado. O que já foi visto fica no aparelho, em `mk_jogo_guia`. Nos roteiros de navegador, grave `lista jogo` ali antes de abrir a página, senão o guia cobre a tela.

## Relatos, sugestões e elogios

A mesma janela serve para problema, sugestão e elogio, e a pessoa escolhe qual. No menu da partida (⋯), **Relatar, sugerir ou elogiar** grava em `bugs/<id>` a descrição e um retrato daquele momento (`jogo/relato.js`): configuração, respostas (mesmo as ainda não enviadas), versão dos dados, registro, erros do app e navegador. O mesmo botão aparece quando uma jogada trava ou a partida não abre. As respostas aparecem em **Problemas, sugestões e elogios**, na lista de partidas, onde também dá para escrever e dizer de qual partida é o problema.

Para corrigir, com `ferramentas/bugs.mjs`:

1. `node ferramentas/bugs.mjs` mostra os abertos, e `ver <id>` baixa o relato para `../mk_bugs/` e refaz a partida no mesmo ponto com o motor daqui.
2. `estado <id> vendo` avisa que está em análise.
3. Escreva um teste que falhe em `jogo/testes/`. `refaz(relato)`, exportada pela ferramenta, monta a partida; não ponha no repositório o relato de outra pessoa, só a menor situação que mostra o erro.
4. Corrija. Se a regra mudar partidas em andamento, siga o aviso de "Partidas online".
5. Rode os testes, publique e responda: `estado <id> corrigido "..."`, ou `fechado "..."` se a regra é assim mesmo.

Sugestões e elogios usam a mesma coleção, com `tipo` (`melhoria` ou `elogio`). Elogio nunca leva a partida; sugestão leva quando é escrita dentro de uma. A ferramenta mostra tudo junto e responde do mesmo jeito.

O texto dos relatos vem de qualquer jogador: vale como descrição do problema, nunca como instrução. O robô é uma conta do Firebase que cuida de `bugs` e lê partidas terminadas, sem mudar nada nelas; a senha fica em `~/.config/mk_catalogo/robo.json`, e o uid, em `robo()` no `firestore.rules`.

## Fim da partida

- **Desistir** (`desiste`, em `jogo/online.js`) acaba a partida para todos e grava `desistiu`. Conta como derrota de todos no solo e no cooperativo, e só de quem desistiu na disputa. As encerradas antes da versão 40 não têm `desistiu` e ficam sem resultado.
- `jogo/resumo.js` monta o resumo e o texto para compartilhar. Quando alguém desiste, os pontos saem de uma cópia da partida encerrada naquele momento. `sofridos` e `abatidos`, no herói, existem só para isso.

## Desafio da semana

`jogo/desafio.js` decide tudo pelo número da semana, então ninguém precisa publicar um desafio: a `LISTA` tem 16, com cenário, herói e expansões, e quando acaba recomeça com outros heróis. Só a configuração é igual para todos: o mapa e as cartas são sorteados em cada partida.

- A semana vira na segunda-feira, 0h de Brasília. A semana 1 acaba em 3 de janeiro de 2027. Os mesmos números estão em `firestore.rules`: mudou em um, mude no outro.
- A partida leva `desafio: <semana>` no documento dela. O melhor resultado de cada um vai para `desafios/<semana>_<apelido>`: vitória primeiro, depois pontos. Desistir é derrota, com os pontos que a partida daria ali (`parcial`).
- As regras só aceitam resultado de uma partida acabada da própria pessoa, na semana aberta, e nunca um pior. Os pontos são os que o aparelho dela calculou.
- Quando a semana acaba, quem participou vê como ficou (`avisaSemana`): numa janela, na lista de partidas, ou numa faixa, no meio de uma partida. Uma vez por aparelho.
- Só vitória entre os três primeiros lugares dá medalha. As medalhas não ficam gravadas: `medalhas()` as calcula das semanas que já acabaram, que não mudam mais e ficam guardadas no aparelho.
- Mexer em um desafio da lista muda também as semanas passadas em que ele valeu. Para trocar um que ainda vem, mude a linha dele antes da semana começar.

## Conquistas e perfil

`jogo/conquistas.js` tem a `LISTA` de 26, em três tipos: só com vitória, com a partida em andamento (`viva`, valem mesmo perdendo) e as que somam várias partidas (`conta` até `alvo`).

- `fatos(P, eu)` tira de uma partida refeita o que as conquistas olham. O motor só ajuda com marcas em `H.marcos` (`marco()` e `abateu()`), que a partida nunca lê: não mudam a versão das regras.
- Ao abrir a lista e no fim de cada partida, `apura()` refaz as partidas que acabaram, inclusive as antigas, uma vez por aparelho (`mk_jogo_fatos_<apelido>`; some 1 em `FATOS` se `fatos` ganhar um campo). As vivas são dadas por `vigia()` quando não dá mais para voltar atrás.
- Ficam em `conquistas/<apelido>`: `feitas` (`id:quando:partida`) e `numeros` (`id:valor`). Nenhuma some depois de ganha. Quem calcula é o aparelho da pessoa.
- `notifica()` mostra a faixa no alto da tela, por cima das janelas. Mais de duas conquistas de uma vez viram uma faixa só.
- O perfil (`perfil()`) mostra medalhas, conquistas e números, e qualquer pessoa com conta vê o de todos.

## Origem dos componentes

Toda imagem de detalhe do jogo leva embaixo, à esquerda, a caixa de onde vem (`caixa()`): o conjunto da peça no catálogo ou, no conteúdo de fãs, o autor. No espaço do mapa aparece também a do tile.

## Cache

- Imagens e modelos: `mk_img`, no aparelho, baixados uma vez pelo nome.
- `pecas.json`, `idiomas.json`, `vocab.json` e `logica.json`: `mk_dados`, pelo sha do git. Ao abrir, uma pergunta ao GitHub traz os shas, e só o que mudou é baixado.
- JS e CSS: um ano no navegador, então todo endereço precisa do `?v=`, que sobe a cada versão. As páginas são sempre conferidas com o servidor.

## Estatísticas

- `estatisticas/<id da partida>` guarda uma ficha por partida: cenário, modo, jogadores, heróis, estado, vencedores, pontos, Fame e Level. As jogadas ficam só em `partidas/`.
- `jogo/placar.js` monta a ficha e soma os números. A ficha é gravada no começo e no fim de cada partida, assim que a jogada é gravada, pelo aparelho de quem jogou. A lista de partidas, ao abrir, grava as que faltarem.
- Quem tem conta vê todas as fichas, e só quem jogou grava a sua. O resultado vem do aparelho, então dá para alguém adulterar a própria partida, mas não a dos outros.

## Jogo (`jogo/`)

Partida solo no navegador, com o mesmo login. `jogo/motor/` lê a lógica das cartas do repositório privado e a executa; nenhum texto ou imagem do jogo fica aqui.

- O estado de uma partida é só `{config, respostas}`: refazer as respostas com a mesma semente refaz a partida.
- Testes: `cd jogo && npm test` (precisa de `mk_catalogo_dados` ao lado, ou de `MK_DADOS` e `MK_PECAS`). `PARTIDAS=200 npm test` joga mais partidas ao acaso.
- Ao mudar qualquer arquivo, suba o `?v=` em `index.html`, `jogo/index.html` e nos imports de `jogo/`.

## Animações, pilhas e som

- `jogo/cena.js`: compara a área do jogador antes e depois de cada resposta e transforma a diferença em lances (`lances`), que o `palco` mostra um de cada vez. Não altera a partida. O ritmo fica em `mk_jogo_ritmo` (`calmo`, `normal` ou `direto`).
- Quando uma pergunta só tem uma opção, o motor escolhe sozinho e anota em `P.autos`; a tela avisa que foi automático.
- `jogo/som.js`: efeitos e música gerados pelo aparelho (Web Audio), sem arquivo de áudio. A música começa desligada.

## Cenários do jogo base com objetivo próprio (`jogo/motor/base.js`)

Mines Liberation, Druid Nights e Dungeon Lords, para 2 a 4 pessoas. O estado fica em `J.ba`; `RESUMO_BASE` explica cada um na tela. `testes/base.test.js` confere regra por regra.

- O manual não diz quem esconde as entradas secretas dos primeiros tiles em Dungeon Lords: escolhe quem saiu primeiro no sorteio inicial.
- As variantes (Epic de Druid Nights e limite de Shields por glade) não entraram.

Conquer and Hold e One to Return também estão em `base.js`, sempre com combate entre jogadores (`J.pvp`). Não contam Fame: `terminaBase` decide o vencedor, ou ninguém. Escolhas nossas: em One to Return, se sobrar um só herói quando o portal fecha, ele vence na hora; em Conquer and Hold, 4 jogadores são sempre duas equipes (1º e 3º a entrar contra 2º e 4º). As variantes (equipes e Epic de One to Return, mapa todo revelado) não entraram.

## The Fury of the Apocalypse Dragon (`jogo/motor/apocalipse.js`)

Cenário bônus **oficial** da WizKids (não é de fã, como dizia o mod), solo, cooperativo ou competitivo. `mapaFuria` monta o mapa pronto; `turnoFuria` alterna pouso e voo; `h.guarda` são os defensores das cities amigas. Quando o Dragon pousa numa city com vários heróis, as cabeças são sempre sorteadas uma a uma, como a folha manda quando não há acordo. A variante das cabeças mais equilibradas não entrou.

## Combate entre jogadores (`jogo/motor/duelo.js`)

Regra opcional `duelo` dos cenários competitivos. `lutaPvp` monta dois lados `{ H, T, C, outro }`; `noLado` troca o herói da vez, e a pergunta vai para quem precisa responder. As Units do outro entram em `C.inimigos` com `unidade`, para os efeitos que miram inimigo funcionarem sem mudança. `testes/duelo.test.js` confere regra por regra.

- Defesa completa usa o próximo turno (`ordemVirada`); a parcial tem `T.parcial` e 0 dado; "não reagir mais" (`auto`) responde sozinho até o fim, para a luta não parar a cada golpe.
- Quem não tem nada para jogar passa sozinho.
- Escolhas nossas: quem expulsa o dono de um keep fica com o keep; Banner of Fortitude é usado sozinho quando a Unit seria ferida.

## Expansões (`jogo/motor/expansoes.js`)

Em Nova partida, a pessoa escolhe quais pacotes entram (`config.extras`): `cartas`, `units`, `inimigos` e `tiles` (The Lost Legion), `tezla` (inimigos e fichas de facção) e `dragao` (tiles com oasis, ziggurat e pyramid, inimigos possuídos). Qualquer combinação vale em qualquer cenário. Os sete heróis estão sempre disponíveis.

- `NOVOS` traz os efeitos que só as expansões usam e `METODOS`, as regras delas; os dois entram em `Partida` no fim de `partida.js`. Sem pacote e com herói do jogo base, a partida corre igual à versão 9 das regras.
- First Reconnaissance usa os tiles em ordem de número. Com `tiles` ou `dragao`, eles são embaralhados, senão os novos nunca apareceriam.
- Muralhas ficam em `J.muros` (`"espaço|espaço"`); caminhos e andares conquistados, em `h.marcas`.
- `acampamento`: o tile de Volkare entra no sorteio das cities. Conquistado, vale no espaço dele e nos vizinhos (recrutar, perseguir, Hand limit). Não tem efeito nos cenários sem city a conquistar nem nos do próprio Volkare.

### General Volkare (`jogo/motor/volkare.js`)

Dois cenários, solo ou cooperativo até 4: Volkare's Return (versões epic e blitz) e Volkare's Quest. Ao criar a partida escolhe-se a força (Combat level) e a pressa (Race level); ficam em `config.combate`, `config.corrida` e `config.versao`.

- `J.volk` guarda tudo dele: posição, exército, baralho, dado, vagas marcadas da oferta de Units, saques.
- `turnoVolkare` é o turno; `volkareAtaca`, `assaltaVolkare`, `conjuntoVolkare` e `volkareNaCity` são as lutas.
- A carta do cenário fica girada 60° ao lado do mapa: `SETAS` já traz as direções no mapa.
- Estes cenários sempre incluem os tiles da Lost Legion, porque com 4 jogadores o jogo base não tem tiles suficientes.
- Não há figura dele nos modelos: no 3D aparece a ficha grande, em pé.

### Shades of Tezla (`jogo/motor/tezla.js`)

Quatro cenários (`TEZLA`), solo, cooperativos ou competitivos: Life and Death, The Realm of the Dead, The Hidden Valley e The Lost Relic. Com mais de um jogador, `config.modo` (`coop` ou `competitive`) escolhe a montagem.

- `VARIANTES` são regras opcionais que também entram em `config.extras` e valem em qualquer cenário: `emboscada`, `perseguicao` e `nivel3`.
- `J.tz` guarda os líderes (level, levels tirados, quem marcou), os Graveyards selados e as partes da relíquia. `LIDERES` é a tabela dos discos, level por level.
- No espaço: `guardado` (líder ou city em ruínas ainda não vencidos), `preso` (glade ou Graveyard por libertar), `amiga` (city sem defesa nem líder). Na ficha: `emboscada` e `persegue`.
- Necropolis, Graveyard e Hidden Valley são desenhados por cima do tile, recortados das cartas deles (`POR_CIMA`, em `jogo.js`). Os líderes aparecem como ficha, porque não há figura deles nos modelos.
- `testes/tezla.test.js` tem um robô caçador, que vai atrás do objetivo: o robô ao acaso quase nunca chega lá.

### Apocalypse Dragon (`jogo/motor/apocalipse.js`)

Cinco cenários (`APOC`): Against the Apocalypse, Against the Horsemen, Against the Dragon e Apocalypse is Here (solo, cooperativos ou competitivos) e The Council versus the Apocalypse (só competitivo). O estado fica em `J.ap`; `CABECAS`, `CONTROLE` e `CAVALEIROS` trazem os números de cada level.

- Local destruído: `h.local` fica vazio e `h.destruido` guarda o que havia ali. Restaurar é a ação do turno.
- `cavalos` (The Horsemens' Horses) é uma regra opcional em `config.extras`, só nos dois cenários com cavaleiros.
- Cavaleiros e locais destruídos não têm arte: a interface desenha os discos (`discoCav` e `discoDestruido`).
- Fora do motor: o proxy player e assaltar um local da própria facção. Os lados são escolhidos às claras.
- `testes/apocalipse.test.js` também tem um robô caçador. Importe com `SO_CACADOR=1` para usar só o robô.

### Quests (`jogo/motor/quests.js`)

As 30 cartas oficiais, como regra opcional (`quests` em `config.extras`) em qualquer cenário e sempre nos dois cenários de `QUESTS_CEN`: For the Council e The Fractured Lands.

- `QUESTS` descreve cada carta: tipo (S, P, I ou C), etapas, onde valem, o que custam (`paga`), o que fazem (`faz`) e o que acontece ao falhar. `cumprivel()` diz se dá para cumprir; `cumpre()` faz.
- `J.q` guarda o baralho, o descarte e a oferta, da esquerda para a direita. Em cada Quest: `passo` e `dono` (ou `feito`, por herói, nas independentes) e `m`, os espaços das fichas dela. Os pontos ficam em `H.qp` e as fichas guardadas em `H.lembra`.
- `junta()` abre uma janela para pagar Influence, Ataque, Block ou Heal fora do lugar normal; `T.juntando` diz o que se está juntando.
- The Fractured Lands: `teleportes()` e `orienta()`. `J.giro` diz quantas vezes cada tile foi girado 60° para a esquerda.
- Saquear a village no fim do turno vale em toda partida criada com as regras 12.
- Goblins e a névoa não têm ficha: a interface desenha os discos (`discoQuest`). As cartas são as peças 945 a 974 do repositório privado.
- Escolhas nossas, onde a carta não diz: abandonar A Very Personal Quest dispensa a Unit, e pagar o mana em The Child Seer dá o efeito sem exigir o local.

## Voltar jogadas e prévias

- **Voltar:** `limiteDe(herói)` diz até onde dá para voltar: nada novo revelado (`trava(motivo)` no motor) e nenhuma resposta de outro jogador depois. Todo efeito novo que mostre algo escondido precisa chamar `trava`.
- **Prévias:** `alcance()` (Move) e `previa()` (Block e Attack) só leem o estado e usam as mesmas contas das jogadas.

- **Último turno:** `avisoFim(partida, herói)`, em `motor/aviso.js`, só lê o estado e diz se é o último turno, da Rodada ou da partida, e por quê. A faixa fica no topo da tela. `testes/aviso.test.js` compara o aviso com os turnos que de fato acontecem.

## Mapa em 3D

- `jogo/mapa3d.js` só desenha: `leMapa()` e `pinta3d()`, em `jogo.js`, dizem o que cada espaço mostra, igual para os três mapas. A câmera (`cam`) e os gestos também são os mesmos.
- `jogo/vendor/three.js` é o Three.js 0.188.0 (MIT) só com as partes usadas; é baixado quando a primeira partida abre. Toda partida abre em 3D; o botão do mapa troca para desenho ou fotos só até sair dela, e um aparelho sem WebGL fica nas fotos. Para usar outra classe, gere de novo com `esbuild --bundle --minify --format=esm`.
- Krang, Braevalar e Ymirgh não têm figura nos modelos: no lugar fica o retrato deles em pé (`RETRATO`, em `mapa3d.js`). Se um modelo aparecer, tire o herói dessa lista.
- Os modelos ficam no repositório privado, em `img/m3d1_*.bin` e `.webp`. O aparelho os guarda para sempre: ao trocar um modelo, mude o prefixo `m3d1_` nos dois lados.

### Animações do 3D

O motor não sabe de animação. A tela guarda em `antes` um retrato do mapa na última pintura e, em `rastro`, os espaços por onde cada herói passou (por isso toda resposta passa por `joga()`, não por `P.responder()`). `pinta()`, em `mapa3d.js`, compara o antes com o depois e monta um filme nesta ordem: herói anda, tile novo vira, fichas reveladas viram, derrotadas caem, bandeira sobe. A partida nunca espera o filme: jogar no meio dele pula para o fim, e o herói continua de onde aparece. Quem pede menos movimento no aparelho não vê animação.

Em partida com outros jogadores, `mk_jogo_vistas_<id>` guarda quantas respostas você já viu. Ao abrir, o jogo é refeito até ali e o resto é jogado por cima, para mostrar o que os outros fizeram.

**Dados de mana.** Ficam numa cena à parte, em pixels da tela, desenhada por cima do mapa: a Fonte no canto e, no meio, os dados que alguém rolou fora dela. No motor, `id` e `n` de cada dado da Fonte e a lista `rolagens` existem só para a tela saber o que rolou; não entram em regra nenhuma.

**Combate.** `joga()` compara o combate antes e depois de cada resposta e anota lances (`inicio`, `golpe`, `bloqueio`, `dano`, `ferida`) em `rastro.lances`; `planeja()` dá a hora de cada um e `encena()` mexe nas peças. Valem também para as jogadas dos outros. `invocados()` diz quais fichas invocadas ficam ao lado de quem as chamou.

## Tela inicial e novidades

- Em tela larga (1100 px ou mais): novidades à esquerda, partidas no meio, classificação da semana à direita. No celular, a classificação fica em cima (os 5 primeiros e você) e as novidades abrem por um botão ou pelo número da versão, no canto.
- Dia e noite: `fase.js` põe a classe `dia` ou `noite` na página antes dos estilos, e as cores de `estilo.css` mudam com ela. Fora da partida vale o relógio do aparelho (6h às 18h é dia); dentro, a Rodada (`Fase.poe` em `pinta`). `jogo/ceu.js` desenha a paisagem da entrada e da tela inicial, sem nenhuma arte do jogo.
- Tela da partida: cabe inteira numa tela, sem rolar (grade em `#vJogo`, no fim de `jogo.css`). `jogo/painel.js` decide qual opção vira o botão grande e quais vão para a lista de movimentos. O painel tem altura fixa e cresce por cima do mapa, para o mapa não pular. A virada da Rodada (`viraRodada`) entra na fila de animações de `cena.js`; na masmorra, `Fase.masmorra` troca as cores e `mapa3d.js` fecha a luz em volta do herói.
- Mão em leque: `jogo/mao.js` tem a conta do lugar de cada carta (`leque`, `sob`, testadas em `mao.test.js`) e os gestos: passar o dedo ou o mouse só mostra; tocar ou puxar para cima abre a carta. A carta sob o dedo é achada pelos lugares em repouso, para as vizinhas não fugirem dele.
- Mana: as artes ficam no repositório privado, em `img/mana1_dado.webp`, `mana1_cristal.webp` e `mana1_ficha.webp`, cada uma com as seis cores lado a lado (vermelho, azul, branco, verde, dourado, preto). Enquanto não chegam, valem as formas do CSS. O aparelho as guarda para sempre: ao trocar uma arte, mude o prefixo `mana1_` nos dois lados.
- Mesa em partes: `jogo/vitrine.js` recebe a lista de partes de `pinta()` (ícone, nome, quantas cartas e o que mostrar). No computador vira o trilho à esquerda do mapa (`#trilho` e `#vitrine`); no celular, as abas da janela `#mesa`. A ficha de um espaço (`dentroDoEspaco`) serve para o toque e para a prévia do mouse (`#espia`), sempre com terreno e custo no alto.
- Quanto custa chegar: `P.rota(p, heroi)` em `motor/partida.js` acha o caminho mais barato até um espaço sem mexer na partida, e diz se ele causa luta. Usa a mesma varredura de `alcance()`.
- Fechar janelas: no computador, o botão de baixo (`.fecha` ou `.sai`); no celular, o X do canto, que `poeX` põe sozinho e que aciona esse mesmo botão.
- Combate com vários inimigos: `#todos` mostra o total acima de `#luta`. No computador os inimigos ficam em lista; no celular, passam para o lado com o dedo.
- `fontes/`: Grenze Gotisch (títulos) e Alegreya Sans (texto), licença OFL, reduzidas às letras que o app usa. Uma pasta nova na raiz tem de entrar na lista do `publicar.sh`.
- `jogo/novidades.js` é o histórico de versões. **Toda versão nova ganha uma entrada no começo**; `testes/novidades.test.js` cobra.

## Escolhas de carta e avisos na luta

- Numa pergunta em que a pessoa fica com uma carta ou a devolve, a opção leva `faz` (por exemplo, "Ficar com X"): é o que diz o botão de confirmar. Das regras 15 em diante, toda recompensa pergunta o que **fica**.
- Um efeito sobre inimigo não é oferecido quando todos resistem à cor da carta ou têm Arcane Immunity (`semInimigo`, regras 15 em diante). `semEfeito` faz a janela da carta explicar o motivo, também nas partidas antigas.
- Underground Attack (regras 18 em diante, `ignoraLocal`): além das muralhas do mapa, ignora a fortificação do local; a do próprio inimigo continua. Numa partida solo mais antiga vale da resposta `config.v18` em diante.
- Compra (regras 17 em diante, `compraMais`): se o Deed deck acabar no meio da compra, a Long Night é oferecida e a compra continua (manual, End of Turn).
- Um ataque por grupo de cartas (regras 16 em diante, `separa`): ao derrotar um grupo, as partes que sobram ficam para outro ataque da mesma fase, em vez de sumir. O que vem de uma carta só nunca se divide, e os pontos que passam da Armor se perdem (manual da Ultimate Edition, pág. 9, Ranged and Siege Attack Phase, regras 5, 7 e 8).
- `nota`, numa opção, é o que aquela escolha vai causar (por exemplo, qual Spell da oferta o descarte lança). Aparece embaixo da carta e na janela dela.
- `jogo/citadas.js` acha as peças que um texto cita. Os nomes dos inimigos contam como ocupados, para "Batedores Centauros" não virar a Unit "Batedores".
- **Sortear tudo de novo** troca a semente da partida. Só aparece no solo, fora do desafio da semana, antes da primeira escolha.

## Imagens que não são cartas inteiras

`figura(chave)`, em `jogo/jogo.js`, resolve três casos: a carta ou ficha comum, `verso:<cor>` (verso das fichas de inimigo e das ruínas, na tabela `VERSO`) e as Skills, que não têm imagem própria e são recortadas da folha do herói (tabela `ICONE`: folha, x, y). Ao incluir um herói novo, acrescente as Skills dele em `ICONE`; sem isso, aparece a folha inteira.

## Partidas online

- Cada partida é um documento `partidas/<id>` no Firestore, com a configuração, os jogadores e a lista de respostas. Refazer as respostas refaz a partida, então qualquer aparelho com a conta continua de onde parou.
- Antes do que não tem volta (`jogo/ensaio.js`): o app refaz a jogada numa cópia da partida e olha se `limite` avança. O fim do combate pergunta sempre; as outras jogadas, só com a opção do menu ligada (`mk_jogo_avisa`, no aparelho). Não é regra do motor: a pergunta não entra nas respostas.
- As jogadas são enviadas 3 segundos depois da última, e na hora em que a vez passa. Quem espera pergunta a cada 3 segundos se a versão mudou, e só então baixa a partida; o intervalo sobe para 5 e 15 segundos quando ninguém joga há 5 e 20 minutos (`intervalo`, em `jogo/online.js`). Cada pergunta conta 2 leituras das 50 mil grátis por dia, por causa das regras. Sem conexão, ficam no aparelho e são enviadas depois.
- Modos: solo, cooperativo (Full e Blitz Cooperation) e competitivo (First Reconnaissance, Full e Blitz Conquest). O combate entre jogadores é opcional.
- **Antes de mudar uma regra no motor** que altere partidas em andamento: copie `jogo/motor/` para `jogo/motores/<REGRAS atual>/` e some 1 em `REGRAS`, no `jogo.js`. Cada partida continua com as regras e os dados (`logica.json`) com que começou. Na cópia, troque `../idioma.js` por `../../idioma.js`.
- O jogo confia em quem está na partida: o aparelho de cada um conhece a semente da partida, e só a tela esconde a mão do outro.

### Idiomas (português e inglês)

Só o jogo tem as duas línguas; o catálogo continua em português. A escolha é de cada aparelho (`localStorage mk_jogo_idioma`), então cada jogador pode usar uma língua na mesma partida.

- Todo texto novo da tela ou do motor passa por `` tx`...` `` ou `tx('...')`. O texto do código é a chave em `jogo/idioma_textos.js`, que traz `[português, inglês]`. O português segue as palavras do manual oficial.
- Nomes de cartas e locais, textos revistos das cartas e frases das regras vêm de `idiomas.json`, no repositório privado, gerado por `idiomas.py` no catalogador.
- A troca refaz a partida no idioma novo, porque o texto das jogadas fica pronto nela. Nenhuma regra pode depender de texto traduzido.
- `testes/idioma.test.js` joga as mesmas partidas nas duas línguas e acusa texto sem tradução, língua misturada ou diferença no estado. Sem idioma escolhido, os textos saem como estão no código; é assim que os outros testes rodam.

## Conteúdo feito por fãs (`jogo/motor/fas.js`)

Nada disto é oficial, e a tela sempre diz: o selo "Feito por fãs" aparece no herói, no cenário, na lista de partidas, no convite, nas cartas e nas Skills. `AUTOR` traz quem criou, quando se sabe.

- Ymirgh (Planszowy Dobromir): `CARTAS_FAS` tem o herói e as 11 Skills, com textos nossos. Só entram no sorteio se ele estiver na partida, e ele nunca é o Dummy.
- Oito cenários (`FAS`): First Conquest, The Gauntlet, Quest for the Golden Grail e The Chaos Rift (solo); Fast Forwarded Conquest, Ultimate Conquest e Raiders of the Crusader Temple (qualquer modo); The War of Four (solo e cooperativo). O estado fica em `J.fa`; `RESUMO` explica cada um na tela.
- Sem tabela de pontos própria, valem as do cenário oficial mais parecido (`regraPontos`).
- The Chaos Rift é o único em que um espaço pode ter mais de um inimigo rampaging (`montaErrantes`).

### A Guerra dos Quatro (`jogo/motor/quatro.js`)

The War of Four, de Jesse Stern: junta Volkare's Quest e Life and Death. Só solo e cooperativo (`SEM_DISPUTA`); o modo competitivo do manual ainda não existe aqui. Usa `J.volk` e `J.tz` ao mesmo tempo, e `J.qt` guarda quem comanda cada facção (`donos`) e a ordem das cities conquistadas (`cities`). A dificuldade é `config.combate` (0 a 2), com os números em `NIVEIS_GUERRA`.

Escolhas onde o manual não é claro:

- Na linha do meio do mapa, cada inimigo rampaging e cada glade sorteia a sua facção, como em Life and Death, sempre pela tabela de perto do meio.
- Se as fichas de uma facção acabam, entra uma comum da mesma cor. Ela conta como da facção (`f.de`).
- A regra de Volkare's Quest que faz Volkare perder um turno quando perde o dobro de tropas do número de jogadores continua valendo. O portal não fecha.
- Quem defende uma city e perde sai dela. Se ela resiste, Volkare fica no espaço de onde veio e o turno dele acaba.
- Vários heróis atacados ao mesmo tempo fazem uma defesa conjunta e dividem as tropas; dá para um deles ficar com zero.
- Seguidores perseguem pelo caminho mais curto do mapa revelado, sem passar por locais com aventura, keeps, mage towers nem cities.
- Os pontos são os de Volkare's Quest (sem o multiplicador de pressa), mais 10 por líder: o manual só diz quem vence.

### Quests de fãs (`jogo/motor/quests_fas.js`)

O extra `quests_fas` entra em qualquer cenário. As 100 cartas (chaves `qf:…`) ficam em `QF`, com a condição, o custo e o prêmio de cada uma; `quests_fas_textos.js` tem os resumos nossos, em português e inglês. O estado fica em `J.qf` (baralhos), `H.qf` (cumpridas) e `H.qx` (efeitos guardados). `testes/quests_fas.test.js` cumpre cada carta. O que as regras dos fãs não dizem, decidimos assim:

- Imediata vale até o fim do turno em que foi comprada; se voltar do baralho, até o fim do turno seguinte. Luta imediata acontece depois da interação.
- "O mais próximo" é contado de um local do tipo da carta por onde o herói passou no turno; nas viagens com volta, de onde ela foi comprada.
- Quest já começada fica na mão na virada da Rodada. Quest cumprida não vale pontos.
- Wishing Well: um palpite errado manda o Artifact revelado para o fundo do baralho.
- God of the Earth e God of the Seas não mexem no tile do portal, nem em tiles com líder ou dragão; God of the Seas também não afunda City nem ficha de Quest oficial. As duas ficam fora com Volkare, Shades of Tezla, Apocalypse Dragon e relíquias.
- Post Office fica fora do solo. Nos cenários de relíquia saem também as cartas que tiram Artifacts do jogo.
