// Relato de problema: a descrição da pessoa e um retrato da partida naquele momento, em bugs/<id> no Firestore.
// Com a configuração e as respostas, ferramentas/bugs.mjs refaz a partida no mesmo ponto; a `marca` confere se ficou igual.
export const ERROS = []; // os últimos erros do app neste aparelho
export function anotaErro(e) { ERROS.push({ ts: Date.now(), erro: String(e?.stack ?? e?.message ?? e).slice(0, 1500) }); if (ERROS.length > 5) ERROS.shift(); }
globalThis.addEventListener?.('error', e => anotaErro(e.error ?? e.message)); globalThis.addEventListener?.('unhandledrejection', e => anotaErro(e.reason));
const tenta = f => { try { return f(); } catch (e) { return `erro: ${e.message}`; } };
/** O que dá para comparar entre duas montagens da mesma partida, em qualquer língua. */
export const marca = P => tenta(() => ({ round: P.J.round, noite: P.J.noite, quem: P.pedido?.quem ?? null, opcoes: P.pedido?.opcoes.length ?? 0, luta: !!P.C, fim: !!P.fim, herois: P.J.herois.map(h => ({ pos: h.pos, fame: h.fame, rep: h.reputation, mao: h.mao.map(c => c.key).sort(), deck: h.deck.length, descarte: h.descarte.length, units: h.units.map(u => u.key) })) }));
/** De que resposta em diante valem as regras que entraram numa partida já começada. */
export const marcos = P => Object.fromEntries(['v13', 'v18', 'v19'].filter(k => P?.config[k] != null).map(k => [k, P.config[k]]));
/** `d` = o documento da partida; `P` = o motor, ou null se ela nem abriu. */
export function retrato(d, P, { eu = null, respostas = P?.respostas, enviadas = null, aparelho = {} } = {}) {
  return { partida: d.id, modo: d.modo, vagas: d.vagas, estado: d.estado, dados: d.dados, jogadores: d.jogadores, config: { ...d.config, ...marcos(P) }, respostas: [...respostas], enviadas, eu,
    ...(P ? { marca: marca(P), pedido: tenta(() => P.pedido && { texto: P.pedido.texto, opcoes: P.pedido.opcoes.slice(0, 60).map(o => o.texto) }), log: tenta(() => P.log.slice(-60)) } : {}), erros: [...ERROS], aparelho };
}
