// Dia ou noite: a cor de todas as telas. Fora da partida vale o relógio do aparelho; dentro dela, a Rodada.
// Carrega no <head>, antes dos estilos, para a página já nascer na cor certa.
'use strict';
globalThis.Fase = (() => {
  const h = document.documentElement; let atual = null, giro = 0, aMao = null, funda = false;
  const doRelogio = (d = new Date()) => d.getHours() >= 6 && d.getHours() < 18 ? 'dia' : 'noite';
  const barra = () => document.querySelector('meta[name=theme-color]')?.setAttribute('content', funda ? '#0a0809' : atual === 'noite' ? '#0b0f20' : '#17110e');
  function poe(f) {
    if (f === atual) return; if (atual) giro -= 180; else if (f === 'noite') giro = -180; // sol e lua são as duas pontas de uma roda, que gira sempre para o mesmo lado
    atual = f; h.classList.toggle('noite', f === 'noite'); h.classList.toggle('dia', f === 'dia'); h.style.setProperty('--giro', `${giro}deg`);
    barra(); dispatchEvent(new Event('mk_fase'));
  }
  poe(doRelogio());
  return {
    /** Dentro de uma masmorra, só a luz da tocha: vale por cima do dia e da noite. */
    masmorra(sim) { if (sim === funda) return; funda = sim; h.classList.toggle('masmorra', sim); barra(); },
    poe, doRelogio, get atual() { return atual; },
    /** Volta ao relógio, a não ser que a pessoa tenha trocado com um toque no céu. */
    relogio() { this.masmorra(false); poe(aMao ?? doRelogio()); },
    troca() { const f = atual === 'noite' ? 'dia' : 'noite'; aMao = f === doRelogio() ? null : f; poe(f); },
  };
})();
