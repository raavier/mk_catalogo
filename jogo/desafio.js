// Desafio da semana: o calendário, quem ganha de quem e as medalhas. Só contas; a tela está em jogo.js e a gravação em desafios/<semana>_<apelido>.
// Toda semana sai daqui, sem ninguém precisar publicar nada: cenário, opções e herói são os mesmos para todos. O mapa e as cartas são sorteados em cada partida, como em qualquer outra.
import { HEROIS } from './motor/expansoes.js?v=68';
export const SEMANA = 6048e5, FIM_1 = Date.UTC(2027, 0, 4, 3); // a semana vira na segunda-feira, 0h de Brasília. O mesmo número está em firestore.rules
export const semanaDe = ts => Math.max(1, Math.floor((ts - FIM_1) / SEMANA) + 2), fimDe = n => FIM_1 + (n - 1) * SEMANA;
const LISTA = [
  ['solo_blitz', 'goldyx', ['cartas', 'units', 'inimigos', 'tiles']],
  ['first_reconnaissance', 'norowas', ['cartas', 'units']],
  ['solo_conquest', 'arythea'],
  ['realm_of_the_dead', 'goldyx', ['tezla']],
  ['volkares_return', 'wolfhawk', ['units', 'inimigos'], { versao: 'blitz' }],
  ['hidden_valley', 'krang', ['cartas', 'units', 'tezla']],
  ['against_the_dragon', 'braevalar', ['dragao']],
  ['solo_blitz', 'tovak', ['cartas', 'units', 'emboscada']],
  ['fractured_lands', 'tovak', ['cartas']],
  ['lost_relic', 'arythea', ['tezla']],
  ['for_the_council', 'norowas', ['cartas', 'units']],
  ['solo_conquest', 'krang', ['cartas', 'units', 'inimigos', 'tiles', 'perseguicao']],
  ['against_the_apocalypse', 'wolfhawk', ['dragao']],
  ['volkares_quest', 'goldyx', ['cartas', 'units']],
  ['life_and_death', 'braevalar', ['cartas', 'units', 'tezla']],
  ['against_the_horsemen', 'tovak', ['dragao', 'cavalos']],
];
/** O desafio da semana `n`, no formato de criaPartida. Quando a lista acaba, recomeça com outros heróis. */
export function desafio(n) {
  const [cenario, heroi, extras = [], mais = {}] = LISTA[(n - 1) % LISTA.length], volta = Math.floor((n - 1) / LISTA.length);
  return { modo: 'solo', n: 1, cenario, heroi: HEROIS[(HEROIS.indexOf(heroi) + volta) % HEROIS.length], extras, versao: 'epic', combate: 0, corrida: 0, ...mais };
}
/** Vitória primeiro, depois pontos. Negativo quando `a` está na frente. */
export const compara = (a, b) => b.venceu - a.venceu || b.pontos - a.pontos;
/** Como uma tentativa acabou, ou null se ainda não acabou. Desistir é derrota, com os pontos que a partida daria ali. */
const fecho = d => d.estado === 'fim' && d.fim ? { venceu: d.fim.vitoria ? 1 : 0, pontos: d.fim.total } : d.estado === 'encerrada' && d.desistiu ? { venceu: 0, pontos: d.parcial ?? 0 } : null;
/** O melhor resultado de `login` na semana, entre as partidas `l` que acabaram a tempo. */
export function melhor(l, n, login) {
  const t = l.filter(d => d.desafio === n && d.jogadores[0]?.login === login && d.ts < fimDe(n)).map(d => ({ ...fecho(d), partida: d.id, ts: d.ts })).filter(x => 'venceu' in x).sort((a, b) => compara(a, b) || a.ts - b.ts);
  return t[0] ?? null;
}
/** O que gravar: `a` = o que já está gravado. Um resultado pior nunca toma o lugar de um melhor. null = nada mudou. */
export const atualiza = (a, m) => a && compara(a, m) <= 0 ? null : m;
/** A conta do robô que treina. Ele aparece na classificação, na altura dos pontos dele, mas não ocupa lugar (lugar 0) nem ganha medalha. */
export const ROBO = 'cavaleiro_bot';
/** A classificação, com o lugar de cada um. Resultados iguais dividem o lugar. */
export function classifica(l) { const o = [...l].sort((a, b) => compara(a, b) || a.ts - b.ts), gente = o.filter(x => x.login !== ROBO); return o.map(x => ({ ...x, lugar: x.login === ROBO ? 0 : gente.findIndex(y => !compara(x, y)) + 1 })); }
export const MEDALHA = { 1: '🥇', 2: '🥈', 3: '🥉' };
/** A medalha de uma linha da classificação. Derrota não dá medalha. */
export const medalhaDe = x => x.venceu && MEDALHA[x.lugar] || null;
/** As medalhas de alguém. `quadros` = [semana, resultados] das semanas que já acabaram. */
export const medalhas = (quadros, login) => quadros.flatMap(([semana, l]) => classifica(l).filter(x => x.login === login && medalhaDe(x)).map(x => ({ semana, lugar: x.lugar }))).sort((a, b) => a.lugar - b.lugar || b.semana - a.semana);
