// O que mudou depois de uma jogada, contado em lances, e o palco que os mostra um de cada vez. Nada daqui altera a partida.
import { COR_M } from './motor/efeitos.js?v=65';
import { nome, tx } from './idioma.js?v=65';

const ZONAS = ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'], EM_JOGO = ['jogo', 'deLado', 'guardadas', 'estandarte'];
/** Retrato da área de um herói, para comparar antes e depois. */
export function retratoDe(P, eu) {
  const H = P.J.herois[eu], onde = new Map(); for (const z of ZONAS) for (const x of H[z] ?? []) onde.set(x.id, [z, x.key]); for (const u of H.units) for (const b of [u.banner, u.comando]) if (b) onde.set(b.id, ['estandarte', b.key]);
  return { onde, round: P.J.round, cristais: { ...H.cristais }, manas: { ...H.manas }, fonte: P.J.fonte.map(d => ({ id: d.id, cor: d.cor, usado: !!d.usado, n: d.n })), fame: H.fame, rep: H.reputation, units: new Map(H.units.map(u => [u.id, u.key])), feridas: H.units.reduce((s, u) => s + (u.feridas ?? 0), 0), C: P.C, mortos: new Set((P.C?.inimigos ?? []).filter(i => i.derrotado)), autos: (P.autos ?? []).length };
}
/** Os lances entre dois retratos, na ordem em que devem aparecer. `pesa` marca o que some ou machuca: esses seguram a tela. */
export function lances(a, b, autos = []) {
  const l = [], g = {}, põe = (t, key, id) => (g[t] ??= []).push({ key, id }), virou = b.round !== a.round, limpou = [...a.onde].some(([id, [z]]) => z === 'jogo' && b.onde.get(id)?.[0] !== 'jogo');
  for (const [id, [z, key]] of a.onde) {
    const d = b.onde.get(id)?.[0]; if (d === z || (EM_JOGO.includes(z) && EM_JOGO.includes(d))) continue;
    if (!d) põe(key === 'wound' ? 'curou' : 'saiu', key, id); else if (virou) { if (d === 'mao') põe('comprou', key, id); }
    else if (z === 'mao') põe(EM_JOGO.includes(d) ? 'jogou' : d === 'descarte' ? 'descartou' : 'devolveu', key, id);
    else if (EM_JOGO.includes(z) && d === 'descarte') põe('limpou', key, id); else if (z === 'deck' && d === 'mao') põe('comprou', key, id); else if (z === 'deck' && d === 'descarte') põe('virou', key, id); else if (d === 'mao') põe('voltou', key, id); else if (d === 'deck') põe('devolveu', key, id);
  }
  for (const [id, [z, key]] of b.onde) if (!a.onde.has(id)) põe(key === 'wound' ? z === 'mao' ? 'feriu' : 'feriuFora' : 'ganhou', key, id);
  const porque = key => autos.find(x => x.carta === key), bota = (t, x = {}) => { if (g[t]) l.push({ t, cartas: g[t], ...x }); };
  bota('jogou');
  const gasto = [], ganho = [], some = []; for (const d of a.fonte) if (!d.usado && b.fonte.find(x => x.id === d.id)?.usado) gasto.push({ cor: d.cor, de: 'dado' });
  for (const c in a.cristais) { const n = b.cristais[c] - a.cristais[c]; for (let i = 0; i < Math.abs(n); i++) (n < 0 ? gasto : ganho).push({ cor: c, de: 'cristal' }); } for (const c in a.manas) { const n = (b.manas[c] ?? 0) - a.manas[c]; for (let i = 0; i < Math.abs(n); i++) (n > 0 ? ganho : limpou ? some : gasto).push({ cor: c, de: 'ficha' }); }
  if (gasto.length) l.push({ t: 'gastou', manas: gasto }); if (ganho.length) l.push({ t: 'rendeu', manas: ganho });
  for (const x of g.descartou ?? []) l.push({ t: 'descartou', cartas: [x], pesa: true, auto: porque(x.key) }); if ((g.descartou ?? []).length > 3) { l.splice(-g.descartou.length); l.push({ t: 'descartou', cartas: g.descartou, pesa: true }); }
  bota('curou'); for (const x of g.saiu ?? []) l.push({ t: 'saiu', cartas: [x], pesa: true, auto: porque(x.key) }); bota('virou', { pesa: true });
  if (b.C && b.C !== a.C && !b.C.duelo) l.push({ t: 'luta', fichas: b.C.inimigos.map(i => i.key) }); const caiu = (a.C?.inimigos ?? []).filter(i => i.derrotado && !i.unidade && !a.mortos.has(i)); if (caiu.length) l.push({ t: 'derrotou', fichas: caiu.map(i => i.key) });
  bota('feriu', { pesa: true }); bota('feriuFora', { pesa: true }); if (b.feridas > a.feridas) l.push({ t: 'feriuUnit', n: b.feridas - a.feridas, pesa: true });
  const novas = [...b.units].filter(([id]) => !a.units.has(id)), foram = [...a.units].filter(([id]) => !b.units.has(id)); if (novas.length) l.push({ t: 'recrutou', cartas: novas.map(([id, key]) => ({ id, key })) }); if (foram.length) l.push({ t: 'perdeu', cartas: foram.map(([id, key]) => ({ id, key })), pesa: true });
  if (b.fame !== a.fame) l.push({ t: 'fama', n: b.fame - a.fame }); if (b.rep !== a.rep) l.push({ t: 'rep', n: b.rep - a.rep }); bota('ganhou'); bota('voltou'); if (!limpou) bota('devolveu', { pesa: true });
  if (limpou && !virou) bota('limpou'); if (some.length) l.push({ t: 'evaporou', manas: some });
  const rolou = b.fonte.filter(d => { const o = a.fonte.find(x => x.id === d.id); return !o || o.n !== d.n; }); if (virou && b.round) l.push({ t: 'rodada', n: b.round }); if (rolou.length) l.push({ t: 'rolou', dados: rolou.map(d => d.cor) }); bota('comprou'); return l;
}

/** Quanto cada lance dura, em ms: chegar, ficar parado e ir embora. */
export const RITMOS = { calmo: [450, 1700, 550, .7], normal: [340, 1050, 420, .85], direto: null };
const LEVE = { jogou: .15, gastou: .55, rendeu: .55, limpou: .4, evaporou: .6, rolou: .7, fama: .7, rep: .7, luta: .6 }, SOM = { jogou: 'carta', descartou: 'descarta', saiu: 'some', virou: 'descarta', limpou: 'descarta', gastou: 'mana', rendeu: 'cristal', evaporou: 'some', curou: 'cura', feriu: 'ferida', feriuFora: 'ferida', feriuUnit: 'ferida', luta: 'espada', derrotou: 'golpe', fama: 'fama', rep: 'fama', recrutou: 'fama', perdeu: 'some', ganhou: 'cristal', voltou: 'carta', devolveu: 'carta', rolou: 'dado', comprou: 'compra', rodada: 'turno' };
const VEM = { comprou: '#pBaralho', virou: '#pBaralho', limpou: '#pJogo', voltou: '#pDescarte', gastou: null, evaporou: '#sManas' }, VAI = { jogou: '#pJogo', descartou: '#pDescarte', virou: '#pDescarte', limpou: '#pDescarte', feriuFora: '#pDescarte', comprou: '#mao', feriu: '#mao', voltou: '#mao', ganhou: '#pBaralho', devolveu: '#pBaralho', rendeu: '#sCristais', fama: '#bQuadro', rep: '#bQuadro' };
const ORIGEM = { dado: '#sFonte', cristal: '#sCristais', ficha: '#sManas' };
export function frase1(e, nm) {
  const nomes = l => { const m = new Map(); for (const x of l) m.set(x.key ?? x, (m.get(x.key ?? x) ?? 0) + 1); return [...m].map(([k, n]) => (k === 'wound' ? nome('wound', 'Wound') : nm(k)) + (n > 1 ? ` ×${n}` : '')).join(', '); }, manas = () => { const m = new Map(); for (const x of e.manas) { const k = { dado: tx`dado ${COR_M[x.cor]}`, cristal: tx`cristal ${COR_M[x.cor]}`, ficha: tx`mana ${COR_M[x.cor]}` }[x.de]; m.set(k, (m.get(k) ?? 0) + 1); } return [...m].map(([k, n]) => k + (n > 1 ? ` ×${n}` : '')).join(', '); }, c = e.cartas && nomes(e.cartas), s = n => n > 0 ? `+${n}` : `−${-n}`;
  switch (e.t) {
    case 'jogou': return tx`Jogou: ${c}`; case 'descartou': return tx`Descartou: ${c}`; case 'saiu': return tx`Saiu do jogo: ${c}`; case 'virou': return tx`Do baralho para o descarte: ${c}`; case 'limpou': return tx`Fim do turno: ${e.cartas.length} carta(s) para o descarte`; case 'curou': return tx`Curou: ${c}`; case 'gastou': return tx`Usou: ${manas()}`; case 'rendeu': return tx`Ganhou: ${manas()}`; case 'evaporou': return tx`Sobrou e se perdeu: ${manas()}`;
    case 'feriu': return tx`Para a sua mão: ${c}`; case 'feriuFora': return tx`Para o descarte ou baralho: ${c}`; case 'feriuUnit': return tx`Unit ferida: ${e.n} Wound(s)`; case 'luta': return tx`Começa a luta: ${nomes(e.fichas)}`; case 'derrotou': return tx`Derrotou: ${nomes(e.fichas)}`; case 'fama': return tx`Fame ${s(e.n)}`; case 'rep': return tx`Reputation ${s(e.n)}`; case 'recrutou': return tx`Nova Unit: ${c}`; case 'perdeu': return tx`Perdeu a Unit: ${c}`;
    case 'ganhou': return tx`Carta nova: ${c}`; case 'voltou': return tx`Voltou para a mão: ${c}`; case 'devolveu': return tx`Voltou para o baralho: ${c}`; case 'rolou': return tx('Dados da Source rolados'); case 'comprou': return tx`Comprou ${e.cartas.length} carta(s)`; case 'rodada': return tx`Começa o Round ${e.n}`;
  }
}
/** O palco: uma faixa fixa sobre a tela. `foto(key)` dá a imagem, `som(nome)` toca o efeito. */
export function palco({ foto, nm, som, ritmo, rodada }) {
  const caixa = document.createElement('div'); caixa.id = 'palco'; caixa.hidden = true; document.body.append(caixa); const fala = document.createElement('p'); fala.id = 'palcoFala'; fala.setAttribute('role', 'status'); let vez = 0, solta = null; const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const lugar = s => { const r = typeof s === 'string' ? document.querySelector(s)?.getBoundingClientRect() : s; return r && r.width && r.bottom > 0 && r.top < innerHeight ? r : null; };
  const voa = (n, de, para, ms, some) => { const r = n.getBoundingClientRect(), t = p => p ? `translate(${p.left + p.width / 2 - r.left - r.width / 2}px,${p.top + p.height / 2 - r.top - r.height / 2}px) scale(${Math.max(.12, Math.min(1.4, p.width / r.width))})` : `translateY(${some ? -30 : 40}px) scale(.8)`; return n.animate(some ? [{ transform: 'none', opacity: 1 }, { transform: t(para), opacity: para ? .5 : 0 }] : [{ transform: t(de), opacity: de ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: some ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }); };
  const pausa = ms => new Promise(ok => { const t = setTimeout(ok, ms); solta = () => { clearTimeout(t); ok(); }; });
  function monta(e) {
    const cena = document.createElement('div'), fila = document.createElement('div'), txt = document.createElement('p'); cena.className = `lance ${e.t}`; fila.className = 'pecas'; const bota = (x, de) => { x.dataset.de = de ?? ''; fila.append(x); return x; };
    for (const x of (e.cartas ?? []).slice(0, 6)) { const n = foto(x.key); n._id = x.id; bota(n); }
    for (const k of (e.fichas ?? []).slice(0, 5)) { const n = foto(k); n.className = 'ficha'; bota(n); } for (const m of e.manas ?? []) { const n = document.createElement('i'); n.className = `gema ${m.cor} ${m.de}`; bota(n, ORIGEM[m.de]); } for (const c of e.dados ?? []) { const n = document.createElement('i'); n.className = `gema dado rola ${c}`; bota(n, '#sFonte'); }
    if (e.t === 'fama' || e.t === 'rep') { const n = document.createElement('b'); n.className = 'grande'; n.textContent = (e.n > 0 ? '+' : '−') + Math.abs(e.n); bota(n); } txt.textContent = frase1(e, nm); if (e.auto) { const s = document.createElement('small'); s.textContent = tx('Era a única opção, por isso foi automático.'); txt.append(s); } cena.append(fila, txt); return { cena, pecas: [...fila.children] };
  }
  async function toca(l, rects = new Map()) {
    para(); const eu = vez, R = RITMOS[ritmo()]; if (!l.length) return; if (!R) { for (const s of new Set(l.slice(0, 3).map(e => SOM[e.t]))) som(s); return; }
    const muitos = l.length > 5 ? .7 : 1; for (const e of l) {
      if (eu !== vez) return; const v = e.t === 'rodada' && rodada?.(e); if (v) { caixa.replaceChildren(v.no); caixa.className = 'segura vira'; caixa.hidden = false; som(SOM.rodada); v.comeca(); await pausa(calmo.matches ? 1700 : ritmo() === 'calmo' ? 4800 : 4000); if (eu !== vez) return; caixa.className = ''; continue; }
      const { cena, pecas } = monta(e); caixa.replaceChildren(cena); caixa.classList.toggle('segura', !!e.pesa); caixa.hidden = false; await Promise.all(pecas.filter(x => x.tagName === 'IMG').map(x => Promise.race([new Promise(ok => { x.addEventListener('load', ok, { once: true }); if (x.naturalWidth) ok(); }), new Promise(ok => setTimeout(ok, 500))]))); if (eu !== vez) return; som(SOM[e.t]);
      if (!calmo.matches) pecas.forEach((n, i) => { const a = voa(n, lugar(rects.get(n._id)) ?? lugar(n.dataset.de || VEM[e.t]), null, R[0]); a.currentTime = 0; a.effect.updateTiming({ delay: Math.min(90, 400 / pecas.length) * i }); });
      await pausa(R[0] + R[1] * (LEVE[e.t] ?? 1) * muitos + (e.auto ? 700 : 0)); if (eu !== vez) return;
      if (!calmo.matches) { const alvo = lugar(VAI[e.t]); for (const n of pecas) voa(n, null, alvo && VAI[e.t] === '#mao' ? { left: alvo.left + alvo.width / 2 - 40, top: alvo.top + 30, width: 80, height: 100 } : alvo, R[2], true); cena.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: R[2], fill: 'both' }); await pausa(R[2]); if (eu !== vez) return; const c = VAI[e.t] && document.querySelector(VAI[e.t]); if (c && VAI[e.t] !== '#mao') c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], 260); }
    } para();
  }
  function para() { vez++; solta?.(); solta = null; caixa.hidden = true; caixa.className = ''; caixa.replaceChildren(); }
  caixa.addEventListener('click', e => { e.stopPropagation(); para(); }); return { toca, para, ativo: () => !caixa.hidden };
}
