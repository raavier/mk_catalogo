// A Mesa em partes. No computador, um trilho de ícones à esquerda do mapa: passar o mouse espia, clicar deixa aberto. No celular, as mesmas partes viram abas da janela Mesa.
import { icone } from './icones.js?v=69';
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e[k] = v : v != null && v !== false && e.setAttribute(k, v); e.append(...f.flat().filter(x => x != null)); return e; };
/** A parte que abre primeiro: a última vista, se ainda existe; senão, a primeira que tem algo. */
export const escolhe = (l, ultima) => (l.find(s => s.id === ultima) ?? l.find(s => s.n) ?? l[0])?.id ?? null;
/** Largura de cada carta para `n` cartas lado a lado em `L` pixels. */
export const largura = (L, n) => Math.max(132, Math.min(230, (L - 12 * (n - 1)) / n));
/** `trilho` e `painel` são do computador, `folha` é a janela do celular. Cada parte: { id, icone, nome, n, grupo, corpo() }. */
export function vitrine({ trilho, painel, folha }) {
  let partes = [], aberta = null, fixa = false, ultima = null, espera = 0; const acha = id => partes.find(s => s.id === id), titulo = s => el('h2', {}, s.nome), mouse = e => e.pointerType === 'mouse';
  const botao = (s, onclick, ligado) => el('button', { type: 'button', 'data-s': s.id, 'aria-label': s.nome, title: null, class: `${ligado ? 'on' : ''}${s.n === 0 ? ' vazia' : ''}`, onclick }, icone(s.icone), s.n ? el('b', {}, String(s.n)) : null);
  function pintaPainel() {
    const s = acha(aberta); painel.hidden = !s; for (const b of trilho.querySelectorAll('button')) { b.classList.toggle('on', b.dataset.s === aberta); b.setAttribute('aria-expanded', b.dataset.s === aberta); } if (!s) return;
    painel.classList.toggle('fixa', fixa); painel.replaceChildren(titulo(s), el('div', { class: 'conteudo' }, s.corpo())); poe(); }
  /** Até cinco cartas numa fila só, o maior que couber; e a caixa ao lado do ícone, sem cobrir os dados de mana quando há espaço. */
  function poe() {
    const t = trilho.querySelector(`[data-s="${aberta}"]`); if (!t || painel.hidden) return; const pai = painel.parentElement.getBoundingClientRect(), r = t.getBoundingClientRect(), n = Math.max(1, Math.min(5, painel.querySelector('.tira')?.children.length ?? 1)); painel.style.setProperty('--w', `${Math.floor(largura(pai.width - r.width - 122, n))}px`);
    const h = painel.offsetHeight, chao = pai.height - h - 34, teto = Math.max(8, (document.querySelector('#recursos')?.getBoundingClientRect().bottom ?? 0) - pai.top + 8); painel.style.top = `${Math.max(Math.min(teto, Math.max(8, chao)), Math.min(chao, r.top + r.height / 2 - pai.top - Math.min(h / 2, 90)))}px`;
  }
  new ResizeObserver(poe).observe(painel);
  function abre(id, fica) { clearTimeout(espera); if (id === aberta && fica === fixa) return; const muda = id !== aberta; aberta = id; fixa = !!id && fica; if (id) ultima = id; if (muda) { pintaPainel(); painel.scrollTop = 0; } else painel.classList.toggle('fixa', fixa); }
  const depois = (f, ms) => { clearTimeout(espera); espera = setTimeout(f, ms); };
  function pintaFolha() { const s = acha(ultima = escolhe(partes, ultima)); if (!s) return; folha.replaceChildren(el('div', { class: 'abas', role: 'group' }, partes.map(x => botao(x, () => { ultima = x.id; pintaFolha(); }, x === s))), titulo(s), el('div', { class: 'conteudo' }, s.corpo())); }
  trilho.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && mouse(e) && !fixa) depois(() => abre(b.dataset.s, false), aberta ? 60 : 160); });
  for (const x of [trilho, painel]) { x.addEventListener('pointerleave', e => { if (mouse(e) && !fixa) depois(() => abre(null), 280); }); x.addEventListener('pointerenter', e => { if (mouse(e) && x === painel) clearTimeout(espera); }); }
  painel.addEventListener('pointerdown', () => { if (aberta) abre(aberta, true); });
  document.addEventListener('pointerdown', e => { if (aberta && !e.target.closest('dialog') && !trilho.contains(e.target) && !painel.contains(e.target)) abre(null); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && aberta && !document.querySelector('dialog[open]')) abre(null); });
  return {
    /** Refaz os ícones e o que estiver aberto. */
    pinta(l) { partes = l; if (aberta && !acha(aberta)) { aberta = null; fixa = false; } let g = partes[0]?.grupo; trilho.replaceChildren(...partes.flatMap(s => { const novo = s.grupo !== g; g = s.grupo; return [novo ? el('i') : null, botao(s, () => abre(fixa && aberta === s.id ? null : s.id, true), s.id === aberta)]; }).filter(Boolean)); if (aberta || !painel.hidden) pintaPainel(); if (folha.closest('dialog')?.open) pintaFolha(); },
    folha: pintaFolha, fecha: () => abre(null),
  };
}
