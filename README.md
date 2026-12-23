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
