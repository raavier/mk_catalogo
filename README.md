# Catálogo

App pessoal, de acesso restrito. Este repositório tem só o código: os dados ficam num repositório privado.

- `index.html`, `estilo.css`, `app.js`, `nucleo.js`: o app, sem dependências.
- `acesso.json`: acessos cifrados (PBKDF2-SHA512 + AES-256-GCM), um por pessoa.
- `acesso.mjs`: administra os acessos (`adicionar`, `remover`, `token`, `listar`).

## Jogo (`jogo/`)

Partida solo no navegador, com o mesmo login. `jogo/motor/` lê a lógica das cartas do repositório privado e a executa; nenhum texto ou imagem do jogo fica aqui.

- O estado de uma partida é só `{config, respostas}`: refazer as respostas com a mesma semente refaz a partida.
- Testes: `cd jogo && npm test` (precisa de `mk_catalogo_dados` ao lado, ou de `MK_DADOS` e `MK_PECAS`). `PARTIDAS=200 npm test` joga mais partidas ao acaso.
- Ao mudar qualquer arquivo, suba o `?v=` em `index.html`, `jogo/index.html` e nos imports de `jogo/`.

## Voltar jogadas e prévias

- **Voltar:** `limiteDe(herói)` diz até onde dá para voltar: nada novo revelado (`trava(motivo)` no motor) e nenhuma resposta de outro jogador depois. Todo efeito novo que mostre algo escondido precisa chamar `trava`.
- **Prévias:** `alcance()` (Move) e `previa()` (Block e Attack) só leem o estado e usam as mesmas contas das jogadas.

## Partidas online

- Cada partida é um arquivo `partidas/<id>.json` no repositório privado, com a configuração, os jogadores e a lista de respostas. Refazer as respostas refaz a partida, então qualquer aparelho com o login continua de onde parou.
- As jogadas são enviadas alguns segundos depois da última, e na hora em que a vez passa. Sem conexão, ficam no aparelho e são enviadas depois.
- Modos: solo, cooperativo (Full e Blitz Cooperation) e competitivo (First Reconnaissance, Full e Blitz Conquest). Ainda não há combate entre jogadores.
- **Antes de mudar uma regra no motor** que altere partidas em andamento: copie `jogo/motor/` para `jogo/motores/<REGRAS atual>/` e some 1 em `REGRAS`, no `jogo.js`. Cada partida continua com as regras e os dados (`logica.json`) com que começou.
- O jogo confia em quem tem login: o aparelho de cada um conhece a semente da partida, e só a tela esconde a mão do outro.
