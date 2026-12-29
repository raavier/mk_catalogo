// Dia ou noite: a cor de todas as telas. Fora da partida vale o relógio do aparelho; dentro dela, a Rodada.
// Carrega no <head>, antes dos estilos, para a página já nascer na cor certa.
'use strict';
globalThis.Fase = (() => {
  const h = document.documentElement; let atual = null, giro = 0, aMao = null;
  const doRelogio = (d = new Date()) => d.getHours() >= 6 && d.getHours() < 18 ? 'dia' : 'noite';
  function poe(f) {
    if (f === atual) return; if (atual) giro -= 180; else if (f === 'noite') giro = -180; // sol e lua são as duas pontas de uma roda, que gira sempre para o mesmo lado
    atual = f; h.classList.toggle('noite', f === 'noite'); h.classList.toggle('dia', f === 'dia'); h.style.setProperty('--giro', `${giro}deg`);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', f === 'noite' ? '#0b0f20' : '#17110e'); dispatchEvent(new Event('mk_fase'));
  }
  poe(doRelogio());
  return {
    poe, doRelogio, get atual() { return atual; },
    /** Volta ao relógio, a não ser que a pessoa tenha trocado com um toque no céu. */
    relogio() { poe(aMao ?? doRelogio()); },
    troca() { const f = atual === 'noite' ? 'dia' : 'noite'; aMao = f === doRelogio() ? null : f; poe(f); },
  };
})();
