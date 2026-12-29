#!/bin/sh
# Publica no Firebase Hosting (https://cavaleiro-mago.web.app) o último commit, e só os arquivos do app.
# Antes: npx firebase-tools@14 login. Some 1 no ?v= quando mudar algum .js ou .css.
set -e
cd "$(dirname "$0")"
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
git archive HEAD firebase.json index.html endereco.js fase.js fontes nucleo.js conta.js app.js estilo.css icone.svg icones manifest.webmanifest jogo | tar -x -C "$d"
cd "$d"
npx -y firebase-tools@14 deploy --only hosting --project cavaleiro-mago --non-interactive
