// O app mudou do GitHub Pages para o Firebase Hosting: quem abre o endereço antigo vai para a mesma página no novo.
if (['raavier.github.io', 'cavaleiro-mago.firebaseapp.com'].includes(location.hostname)) location.replace('https://cavaleiro-mago.web.app' + location.pathname.replace(/^\/mk_catalogo(?=\/|$)/, '') + location.search + location.hash);
