// Instalar o jogo como app. O Android oferece a instalação por um evento, que chega cedo: por isso este arquivo carrega antes do jogo.
// No iPhone não há evento, só o passo a passo do botão Compartilhar.
'use strict';
globalThis.Instalar = (() => {
  let convite = null, instalado = false; const muda = () => dispatchEvent(new Event('mk_instalar'));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; muda(); });
  addEventListener('appinstalled', () => { convite = null; instalado = true; muda(); });
  const u = navigator.userAgent, iphone = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), android = /Android/.test(u);
  const noApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return {
    /** Vale a pena mostrar o botão neste aparelho? */
    cabe: () => !instalado && !noApp() && (!!convite || iphone || android),
    /** Abre a janela do próprio celular, se houver. Devolve o passo a passo a mostrar, ou null. */
    async pede() { if (!convite) return iphone ? 'iphone' : 'android'; const c = convite; convite = null; await c.prompt(); await c.userChoice; muda(); return null; },
  };
})();
