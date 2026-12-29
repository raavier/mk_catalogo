// Desenhos de linha dos botões, feitos aqui. Seguem a cor do texto.
const TRACO = {
  jogar: '<path d="M5 19L16.5 7.5M14 4.5l5.5 5.5M16.5 7.5l3-3M4 16l4 4"/>',
  trofeu: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 5.500h-3c0 3 1.200 4.500 3.300 4.700M16.500 5.500h3c0 3-1.200 4.500-3.300 4.700M12 13.500V17M8.500 20h7M10 17h4"/>',
  numeros: '<path d="M4 20h16M6.500 16.500v-5M12 16.500v-10M17.500 16.500V9"/>',
  perfil: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.800 20c.8-4 3.600-5.800 7.200-5.800s6.400 1.800 7.200 5.800"/>',
  mais: '<path d="M5 7h14M5 12h14M5 17h9"/>',
  seta: '<path d="M9 5l7 7-7 7"/>',
};
export function icone(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = TRACO[n]; return s; }
