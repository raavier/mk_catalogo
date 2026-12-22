# Catálogo

App pessoal, de acesso restrito. Este repositório tem só o código: os dados ficam num repositório privado.

- `index.html`, `estilo.css`, `app.js`, `nucleo.js`: o app, sem dependências.
- `acesso.json`: acessos cifrados (PBKDF2-SHA512 + AES-256-GCM), um por pessoa.
- `acesso.mjs`: administra os acessos (`adicionar`, `remover`, `token`, `listar`).
