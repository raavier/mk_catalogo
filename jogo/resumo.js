// Resumo da partida: como acabou, de onde vieram os pontos e os números de cada um. Também vira um texto para mandar aos amigos.
// Só faz contas em cima da partida refeita; não mexe nela nem na tela.
import { tx } from './idioma.js?v=43';

const FERIDA = 'wound';
export const zonasDe = h => ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => h[z] ?? []), feridasDe = h => zonasDe(h).filter(x => x.key === FERIDA).length + h.units.reduce((s, u) => s + (u.feridas || 0), 0);
/** Os pontos: os do fim ou, se alguém desistiu, os que a partida daria se acabasse agora. A conta é feita em uma cópia. */
export function pontosDe(dados, P) {
  if (P.fim) return P.fim;
  try { const p = new P.constructor(dados, P.config, P.respostas); if (!p.fim) p.termina(); return p.fim; } catch (e) { console.warn('resumo', e.message); return null; }
}
/** Como a partida acabou para o jogador `eu`: vitoria, dividida, derrota, desistiu, parou (outro desistiu de uma disputa), encerrada ou null se ela continua. */
export function resultado(d, F, eu) {
  if (d.estado === 'encerrada') return !d.desistiu ? 'encerrada' : d.modo === 'disputa' && d.jogadores[eu]?.login !== d.desistiu ? 'parou' : 'desistiu';
  if (!F) return null; if (!F.placar) return F.vitoria ? 'vitoria' : 'derrota';
  return !F.vencedores.includes(eu) ? 'derrota' : F.vencedores.length > 1 ? 'dividida' : 'vitoria';
}
/** Tudo o que o resumo mostra. */
export function resumo(dados, P, d, eu) {
  const F = pontosDe(dados, P), J = P.J;
  return {
    como: resultado(d, P.fim, eu), motivo: P.fim?.motivo ?? null, desistiu: d.desistiu ?? null, round: J.round, rounds: J.rounds >= 99 ? null : J.rounds, jogadas: P.respostas.length,
    juntos: F && !F.placar ? { total: F.total, pontos: F.pontos } : null,
    herois: J.herois.map((h, i) => { const x = F?.placar?.find(x => x.heroi === i); return { i, nome: h.nome, eu: i === eu, total: x?.total ?? null, pontos: x?.pontos ?? null, fama: h.fame, reputacao: h.reputation, nivel: P.como(h, () => P.nv).level, feridas: feridasDe(h), sofridos: h.sofridos ?? 0, abatidos: h.abatidos ?? 0, locais: Object.values(J.mapa).filter(e => e.escudo && e.dono === i).length, units: h.units.length }; }),
  };
}
export const TITULO = { vitoria: () => `🏆 ${tx('Vitória!')}`, dividida: () => `🏆 ${tx('Vitória dividida')}`, derrota: () => `☠️ ${tx('Derrota')}`, desistiu: () => `🏳️ ${tx('Desistência')}`, parou: () => `🏳️ ${tx('O outro lado desistiu')}`, encerrada: () => tx('Partida encerrada') };
const sinal = n => `${n > 0 ? '+' : ''}${n}`;
/** Os números de um herói, em pares para a tabela. */
export const numeros = h => [[tx('Fama'), h.fama], [tx('Reputação'), sinal(h.reputacao)], [tx('Nível'), h.nivel], [tx('Ferimentos no fim'), h.feridas], [tx('Ferimentos recebidos'), h.sofridos], [tx('Inimigos derrotados'), h.abatidos], [tx('Locais conquistados'), h.locais], [tx('Unidades no fim'), h.units]];
export const rodadas = r => r.rounds ? tx`Rodada ${r.round} de ${r.rounds}` : tx`Rodada ${r.round}`;
/** O texto para mandar. Os asteriscos viram negrito no WhatsApp. `nomes` = quem jogou com cada herói. */
export function texto(r, { cenario, modo, nomes, endereco }) {
  const conta = l => l.filter(x => x[1]).map(([t, n]) => `• ${t}: ${n}`), l = [`⚔️ *${cenario}* (${modo})`, `*${TITULO[r.como ?? 'encerrada']()}*`, rodadas(r)];
  if (r.motivo) l.push(r.motivo);
  if (r.juntos) l.push('', `*${tx`Pontuação: ${r.juntos.total}`}*`, ...conta(r.juntos.pontos));
  for (const h of r.herois) l.push('', `*${nomes[h.i]} · ${h.nome}*`, ...(h.pontos ? [tx`Pontuação: ${h.total}`, ...conta(h.pontos)] : []), tx`Fama ${h.fama}, Reputação ${sinal(h.reputacao)}, Nível ${h.nivel}`, tx`Ferimentos: ${h.feridas} no fim, ${h.sofridos} recebidos`, tx`Inimigos derrotados: ${h.abatidos}`);
  return [...l, '', endereco].join('\n');
}
