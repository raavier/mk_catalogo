// Estatísticas das partidas. Cada partida vira uma ficha no Firestore (estatisticas/<id>), com quem jogou e como acabou;
// os números da tela são somados aqui, a partir das fichas. A ficha não traz as jogadas nem nada do conteúdo do jogo.
const ACABOU = ['fim', 'encerrada'];
/** A ficha de uma partida, ou null se ela nunca começou. */
export function ficha(d) {
  if (!d.config?.herois || !['jogando', ...ACABOU].includes(d.estado)) return null; const F = d.estado === 'fim' ? d.fim : null, quem = d.jogadores.map(j => j.login), por = new Map(F?.placar ?? []);
  return { cenario: d.config.cenario, modo: d.modo, estado: d.estado, jogadores: quem, herois: d.jogadores.map(j => j.heroi), extras: d.config.extras ?? [], criada: d.criada, ts: d.ts, round: d.resumo?.round ?? 0, escolhas: d.respostas.length,
    vencedores: !F ? [] : F.placar ? F.vencedores : F.vitoria ? quem : [], pontos: !F ? [] : quem.map(l => F.placar ? por.get(l) ?? 0 : F.total), fama: F?.fama ?? [], nivel: F?.nivel ?? [], ...(d.estado === 'encerrada' && d.desistiu ? { desistiu: d.desistiu } : {}) };
}
/** Muda quando a ficha precisa ser gravada de novo. Uma partida em andamento só é gravada uma vez, no começo. */
export const marca = d => d.estado === 'jogando' ? 'jogando' : `${d.estado} ${d.ts}`;
/** Desistir é derrota: de todos quando jogavam juntos, só de quem desistiu numa disputa. */
const desistiu = x => !!x.p.desistiu && (x.p.modo !== 'disputa' || x.p.desistiu === x.l);
const maior = l => l.length ? Math.max(...l) : null;
function soma(ls) {
  const fim = ls.filter(x => x.p.estado === 'fim'), vitorias = fim.filter(x => x.p.vencedores.includes(x.l)).length, desistencias = ls.filter(desistiu).length; const pontos = fim.map(x => x.p.pontos[x.i]).filter(n => Number.isFinite(n));
  return { partidas: ls.length, andamento: ls.filter(x => x.p.estado === 'jogando').length, terminadas: fim.length, encerradas: ls.filter(x => x.p.estado === 'encerrada' && !desistiu(x)).length, vitorias, desistencias, derrotas: fim.length - vitorias + desistencias,
    melhor: maior(pontos), media: pontos.length ? Math.round(pontos.reduce((a, b) => a + b, 0) / pontos.length) : null, fama: maior(fim.map(x => x.p.fama[x.i]).filter(Number.isFinite)), nivel: maior(fim.map(x => x.p.nivel[x.i]).filter(Number.isFinite)) };
}
function grupos(ls, chave) { const m = new Map(); for (const x of ls) { const k = chave(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m].map(([nome, l]) => ({ nome, ...soma(l) })).sort((a, b) => b.partidas - a.partidas || b.vitorias - a.vitorias || (a.nome < b.nome ? -1 : 1)); }
export const pessoasDe = l => [...new Set(l.flatMap(p => p.jogadores))].sort();
/** Os números de uma pessoa, ou de todas quando `login` é null. Numa partida com vários, cada um conta a sua parte. */
export function conta(l, login = null) {
  const ls = l.flatMap(p => p.jogadores.map((j, i) => ({ p, i, l: j }))).filter(x => !login || x.l === login);
  return { ...soma(ls), pessoas: grupos(ls, x => x.l), herois: grupos(ls, x => x.p.herois[x.i]), cenarios: grupos(ls, x => x.p.cenario) };
}
