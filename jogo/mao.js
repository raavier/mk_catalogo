// A mão em leque: a carta sob o dedo (ou o mouse) cresce, endireita e sobe, e as vizinhas abrem espaço. Passar pelas cartas nunca joga nada.
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
/** O lugar de cada carta em repouso: o centro da primeira, o passo entre elas e a faixa que cada uma ocupa. Toda a mão cabe na largura. */
export function vagas(n, L, W, folga = .8) { const passo = n > 1 ? Math.max(6, Math.min(W * folga, (L - 16 - W) / (n - 1))) : 0; return { passo, x0: (L - passo * (n - 1)) / 2 }; }
/** Qual carta está sob o ponto x. Conta pelos lugares em repouso, e não pelas cartas já afastadas: senão elas fugiriam do dedo. `atual` segura um pouco a carta de antes, para não tremer na divisa. */
export function sob(x, n, L, W, folga, atual = -1) {
  if (!n) return -1; const { passo, x0 } = vagas(n, L, W, folga), v = (x - (x0 - W / 2)) / (passo || W), i = limita(Math.floor(v), 0, n - 1); if (x < x0 - W / 2 - 12 || x > x0 + passo * (n - 1) + W / 2 + 12) return -1;
  const beira = Math.min(.25, 5 / (passo || W)); return atual >= 0 && atual < n && Math.abs(i - atual) === 1 && v > atual - beira && v < atual + 1 + beira ? atual : i;
}
/** Onde desenhar cada carta: { x, y } do meio de baixo, giro em graus, escala e ordem. `foco` é a carta erguida, ou -1. `sobe` é quanto ela passa da faixa, para o dedo não a cobrir. */
export function leque({ n, L, W, H, alto, foco = -1, escala = 1.9, sobe = 0, folga = .8 }) {
  const { passo, x0 } = vagas(n, L, W, folga), m = (n - 1) / 2, giro = Math.min(3.2, 16 / Math.max(1, n)), empurra = foco < 0 ? 0 : Math.max(0, W * escala / 2 + W * .5 - passo) * .62;
  return Array.from({ length: n }, (_, i) => {
    const d = i - foco; if (d === 0 && foco >= 0) { const meia = W * escala / 2 + 6; return { x: L > 2 * meia ? limita(x0 + passo * i, meia, L - meia) : L / 2, y: alto - 8 - sobe, giro: 0, escala, z: 99 }; }
    const x = x0 + passo * i + (foco < 0 ? 0 : Math.sign(d) * empurra * .58 ** (Math.abs(d) - 1)); return { x: limita(x, W * .18, L - W * .18), y: 14 + 12 * (m ? ((i - m) / m) ** 2 : 0) + H, giro: (i - m) * giro, escala: 1, z: foco >= 0 && d > 0 ? n - i : i + 1 };
  });
}
/** Quanto puxar a carta para cima, em pixels: `sai` é quanto passar da borda da mão e `sobe` quanto subir para ela sair do leque; `vale` é a altura em que soltar abre a carta. Com o dedo é bem mais, para não abrir sem querer. */
export const PUXAO = { mouse: { sai: 14, sobe: 34, vale: 46 }, dedo: { sai: 40, sobe: 70, vale: 125 } };
/** Liga os gestos na faixa `e`. `grande(botao, sim)` troca a foto pela nítida; `som()` toca ao mudar de carta. Devolve `arruma()`, que põe cada carta no lugar. */
export function mao(e, { grande, som }) {
  let foco = null, preso = false, puxa = null, ini = null, toque = false, abre = null, ultimo = 0; const cartas = () => [...e.querySelectorAll('[data-id]')], larga = matchMedia('(min-width:900px),(min-width:600px) and (max-height:560px)');
  const mede = () => { const c = e.querySelector('[data-id]'); return { L: e.clientWidth, W: c?.offsetWidth ?? 0, H: c?.offsetHeight ?? 0, alto: e.clientHeight, folga: larga.matches ? .94 : .8 }; };
  function arruma() {
    const l = cartas(), M = mede(); if (!l.length || !M.L || !M.W) return; const f = l.indexOf(foco); if (f < 0) { foco = null; preso = false; } const pos = leque({ ...M, n: l.length, foco: f, escala: M.W < 120 ? 190 / M.W : 1.5, sobe: toque && f >= 0 ? Math.min(48, M.alto * .4) : 0 });
    l.forEach((b, i) => { let { x, y, giro, escala, z } = pos[i]; if (b === foco && puxa) { x = puxa.x; y = puxa.y + M.H * .7; escala = Math.min(escala, 1.35); } else if (b !== foco && b.classList.contains('boa')) y -= 8;
      b.style.transform = `translate(${(x - M.W / 2).toFixed(1)}px,${(y - M.H).toFixed(1)}px) rotate(${giro.toFixed(2)}deg) scale(${escala.toFixed(3)})`; b.style.zIndex = z; b.classList.toggle('foco', b === foco); b.classList.toggle('presa', b === foco && preso); b.classList.toggle('puxada', b === foco && !!puxa); b.classList.toggle('solta', b === foco && !!puxa?.vale); });
  }
  function poe(b, fica = false) { if (b === foco && fica === preso) return; if (b !== foco) { if (foco) grande(foco, false); if (b) { grande(b, true); const t = performance.now(); if (t - ultimo > 45) { ultimo = t; som(); } } } foco = b; preso = !!b && fica; arruma(); }
  const ponto = ev => { const r = e.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }, acha = x => { const l = cartas(), M = mede(); return l[sob(x, l.length, M.L, M.W, M.folga, l.indexOf(foco))] ?? null; }, joga = b => { puxa = null; poe(null); b.click(); };
  e.addEventListener('pointerdown', ev => { if (ev.button || ini) return; toque = ev.pointerType !== 'mouse'; abre = null; const p = ponto(ev), b = ev.target.closest?.('.presa') ?? acha(p.x); ini = { ...p, id: ev.pointerId, t: ev.timeStamp, b, andou: 0 }; try { e.setPointerCapture(ev.pointerId); } catch { /* o ponteiro já saiu */ } poe(b, preso && b === foco); });
  e.addEventListener('pointermove', ev => {
    const p = ponto(ev); if (!ini) { if (ev.pointerType === 'mouse') { toque = false; poe(p.y >= 0 ? acha(p.x) : null); } return; } if (ev.pointerId !== ini.id) return;
    ini.andou = Math.max(ini.andou, Math.hypot(p.x - ini.x, p.y - ini.y)); if (ini.andou < 8) return; const L = PUXAO[toque ? 'dedo' : 'mouse'], alta = p.y < -L.sai && ini.y - p.y > L.sobe;
    if (foco && (puxa || alta)) { puxa = p.y > 4 ? null : { x: p.x, y: p.y, vale: p.y < -L.vale }; if (puxa) return arruma(); } poe(acha(p.x) ?? foco); arruma();
  });
  const larga1 = ev => { if (!ini || ev.pointerId !== ini.id) return; const i = ini, b = foco, vale = puxa?.vale; ini = null; puxa = null; if (ev.type === 'pointercancel') return poe(null); if (vale && b) return joga(b); if (i.andou < 8 && ev.timeStamp - i.t < 450) { abre = b; return; } if (toque) { poe(b, true); arruma(); } else { const p = ponto(ev); poe(p.y >= 0 && p.y <= e.clientHeight ? acha(p.x) : null); arruma(); } };
  e.addEventListener('pointerup', larga1); e.addEventListener('pointercancel', larga1); e.addEventListener('pointerleave', ev => { if (!ini && ev.pointerType === 'mouse') poe(null); });
  // O toque curto só abre no `click`: assim o clique do navegador não cai na janela que acabou de aparecer. Pelo teclado, o clique chega direto no botão.
  e.addEventListener('click', ev => { const b = abre; abre = null; if (!b || !b.isConnected || !ev.isTrusted) return; ev.stopPropagation(); ev.preventDefault(); joga(b); }, true);
  e.addEventListener('focusin', ev => { if (!ini && ev.target.matches?.(':focus-visible')) { toque = false; poe(ev.target.closest('[data-id]')); } }); e.addEventListener('focusout', () => { if (!ini && !preso) poe(null); });
  document.addEventListener('pointerdown', ev => { if (preso && !e.contains(ev.target)) poe(null); }, true); new ResizeObserver(arruma).observe(e); return arruma;
}
