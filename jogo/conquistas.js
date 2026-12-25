// Conquistas: a lista, o que se tira de cada partida e a conta de quem ganhou o quê. Só contas; a tela está em jogo.js e a gravação em conquistas/<apelido>.
import { HEROIS } from './motor/expansoes.js?v=43'; import { feridasDe, zonasDe } from './resumo.js?v=43'; import { tx } from './idioma.js?v=43';
const v = f => x => x.venceu && f(x), distintos = (l, f) => new Set(l.map(f)).size;
/** Quantas semanas seguidas, no melhor trecho. */
const seguidas = l => { let m = 0, n = 0, a = null; for (const s of [...new Set(l)].sort((x, y) => x - y)) { n = s === a + 1 ? n + 1 : 1; a = s; m = Math.max(m, n); } return m; };
/**
 * `ok` olha uma partida que acabou; `viva: true` também vale com ela em andamento, mesmo que depois venha a derrota.
 * `conta` soma todas as partidas até `alvo`.
 */
export const LISTA = [
  { id: 'intocavel', icone: '🛡️', nome: () => tx('Intocável'), texto: () => tx('Vencer sem o herói receber nenhum Ferimento'), ok: v(x => x.sofridos === 0) },
  { id: 'cacador', icone: '🏹', nome: () => tx('Caçador'), texto: () => tx('Vencer derrotando 10 inimigos na partida'), ok: v(x => x.abatidos >= 10) },
  { id: 'terras', icone: '🚩', nome: () => tx('Senhor das terras'), texto: () => tx('Vencer com 6 locais conquistados'), ok: v(x => x.locais >= 6) },
  { id: 'torres', icone: '🗼', nome: () => tx('Torre por torre'), texto: () => tx('Vencer com 3 torres de mago conquistadas'), ok: v(x => x.torres >= 3) },
  { id: 'santo', icone: '😇', nome: () => tx('Santo'), texto: () => tx('Vencer com a Reputação no máximo'), ok: v(x => x.rep === 7) },
  { id: 'vilao', icone: '😈', nome: () => tx('Vilão'), texto: () => tx('Vencer com a Reputação no mínimo'), ok: v(x => x.rep === -7) },
  { id: 'lobo', icone: '🐺', nome: () => tx('Lobo solitário'), texto: () => tx('Vencer sem recrutar nenhuma Unidade'), ok: v(x => x.recrutou === 0) },
  { id: 'comandante', icone: '🎖️', nome: () => tx('Comandante'), texto: () => tx('Vencer com 4 Unidades sem Ferimento'), ok: v(x => x.sas >= 4) },
  { id: 'apressado', icone: '⏱️', nome: () => tx('Apressado'), texto: () => tx('Vencer com pelo menos uma Rodada de sobra'), ok: v(x => x.sobra >= 1) },
  { id: 'fio', icone: '🩸', nome: () => tx('Por um fio'), texto: () => tx('Vencer com 5 ou mais Ferimentos no fim'), ok: v(x => x.feridas >= 5) },
  { id: 'centenario', icone: '💯', nome: () => tx('Centenário'), texto: () => tx('Vencer com 100 pontos'), ok: v(x => x.total >= 100) },
  { id: 'colecionador', icone: '🏺', nome: () => tx('Colecionador'), texto: () => tx('Vencer com 4 Artefatos'), ok: v(x => x.artefatos >= 4) },
  { id: 'arquimago', icone: '🔮', nome: () => tx('Arquimago'), texto: () => tx('Vencer com 5 Feitiços'), ok: v(x => x.feiticos >= 5) },
  { id: 'volkare', icone: '⚔️', nome: () => tx('Fim de Volkare'), texto: () => tx('Vencer derrotando o General Volkare'), ok: v(x => x.volkare) },
  { id: 'companhia', icone: '🤝', nome: () => tx('Em boa companhia'), texto: () => tx('Vencer uma partida cooperativa'), ok: v(x => x.modo === 'coop') },
  { id: 'dragoes', icone: '🐉', viva: true, nome: () => tx('Matador de dragões'), texto: () => tx('Derrotar um Draconum'), ok: x => x.draconum >= 1 },
  { id: 'sozinho', icone: '💥', viva: true, nome: () => tx('Sozinho contra todos'), texto: () => tx('Derrotar 3 inimigos no mesmo combate'), ok: x => x.combate >= 3 },
  { id: 'muralha', icone: '🧱', viva: true, nome: () => tx('Muralha'), texto: () => tx('Bloquear todos os ataques de 3 ou mais inimigos no mesmo combate'), ok: x => x.muralha >= 1 },
  { id: 'porta', icone: '🏰', viva: true, nome: () => tx('Porta arrombada'), texto: () => tx('Conquistar uma Cidade'), ok: x => x.cidade >= 1 },
  { id: 'lenda', icone: '🌟', viva: true, nome: () => tx('Lenda'), texto: () => tx('Chegar ao Nível 10'), ok: x => x.nivel >= 10 },
  { id: 'primeira', icone: '🏆', nome: () => tx('Primeira vitória'), texto: () => tx('Vencer uma partida'), alvo: 1, conta: l => l.filter(x => x.venceu).length },
  { id: 'exterminador', icone: '☠️', nome: () => tx('Exterminador'), texto: () => tx('Derrotar 100 inimigos, somando todas as partidas'), alvo: 100, conta: l => l.reduce((s, x) => s + (x.abatidos ?? 0), 0) },
  { id: 'elenco', icone: '🎭', nome: () => tx('Elenco completo'), texto: () => tx('Vencer com todos os heróis oficiais'), alvo: HEROIS.length, conta: l => distintos(l.filter(x => x.venceu && HEROIS.includes(x.heroi)), x => x.heroi) },
  { id: 'viajante', icone: '🧭', nome: () => tx('Viajante'), texto: () => tx('Vencer em 10 cenários diferentes'), alvo: 10, conta: l => distintos(l.filter(x => x.venceu), x => x.cenario) },
  { id: 'assiduo', icone: '📅', nome: () => tx('Assíduo'), texto: () => tx('Terminar o desafio da semana 4 semanas seguidas, sem contar desistência'), alvo: 4, conta: l => seguidas(l.filter(x => x.semana).map(x => x.semana)) },
  { id: 'triplice', icone: '👑', nome: () => tx('Tríplice coroa'), texto: () => tx('Ganhar 3 medalhas de ouro no desafio da semana'), alvo: 3, conta: (l, { ouros = 0 } = {}) => ouros },
];
const POR_ID = new Map(LISTA.map(c => [c.id, c])); export const conquista = id => POR_ID.get(id);
/** O que a partida `P` diz do herói `eu`. Serve para uma que acabou e para uma em andamento. */
export function fatos(P, eu) {
  const J = P.J, h = J.herois[eu], F = P.fim, m = h.marcos ?? {}, meus = Object.values(J.mapa).filter(e => e.escudo && e.dono === eu), n = t => zonasDe(h).concat(h.units.map(u => u.banner).filter(Boolean)).filter(c => P.def(c.key)?.type === t).length;
  return { venceu: !!F && (F.placar ? F.vencedores.includes(eu) : !!F.vitoria), total: !F ? 0 : F.placar ? F.placar.find(x => x.heroi === eu)?.total ?? 0 : F.total, rep: h.reputation, nivel: P.como(h, () => P.nv).level, sofridos: h.sofridos ?? 0, feridas: feridasDe(h), abatidos: h.abatidos ?? 0, locais: meus.length, torres: meus.filter(e => e.local === 'mage_tower').length,
    recrutou: m.recrutou ?? 0, sas: h.units.filter(u => !u.feridas).length, sobra: J.rounds < 99 ? J.rounds - J.round : 0, artefatos: n('artifact'), feiticos: n('spell'), volkare: !!J.volk?.derrotado, draconum: m.draconum ?? 0, combate: m.combate ?? 0, muralha: m.muralha ?? 0, cidade: m.cidade ?? 0 };
}
/** As que já valem no meio da partida. */
export const vivas = f => LISTA.filter(c => c.viva && c.ok(f)).map(c => c.id);
/** `l` = os fatos de cada partida que acabou, com `partida` e `ts`. Devolve o que foi ganho, em que partida, e os números das que somam. */
export function avalia(l, extra = {}) {
  const o = [...l].sort((a, b) => a.ts - b.ts), feitas = [], numeros = {};
  for (const c of LISTA) {
    if (c.ok) { const x = o.find(c.ok); if (x) feitas.push({ id: c.id, ts: x.ts, partida: x.partida }); continue; }
    const n = c.conta(o, extra); numeros[c.id] = Math.min(n, c.alvo); if (n < c.alvo) continue; const i = o.findIndex((_, i) => c.conta(o.slice(0, i + 1), {}) >= c.alvo); feitas.push({ id: c.id, ts: o[i]?.ts ?? Date.now(), partida: o[i]?.partida ?? '' });
  }
  return { feitas, numeros };
}
// No Firestore, cada conquista é um texto `id:quando:partida` e cada número, `id:valor`.
export const grava = ({ feitas, numeros }) => ({ feitas: feitas.map(x => `${x.id}:${x.ts}:${x.partida}`), numeros: Object.entries(numeros).map(([k, n]) => `${k}:${n}`) });
export function le(d) {
  const feitas = new Map(), numeros = {}; for (const t of d?.feitas ?? []) { const [id, ts, partida] = String(t).split(':'); if (POR_ID.has(id) && !feitas.has(id)) feitas.set(id, { id, ts: +ts || 0, partida: partida ?? '' }); }
  for (const t of d?.numeros ?? []) { const [id, n] = String(t).split(':'); if (POR_ID.get(id)?.alvo && +n >= 0) numeros[id] = Math.min(+n, POR_ID.get(id).alvo); } return { feitas: [...feitas.values()], numeros };
}
/** Junta o que já estava gravado com o de agora: nada do que foi ganho se perde. `novas` = o que ainda não estava. */
export function junta(a, b) {
  const tem = new Set(a.feitas.map(x => x.id)), novas = b.feitas.filter(x => !tem.has(x.id)), numeros = { ...a.numeros }; for (const [k, n] of Object.entries(b.numeros ?? {})) numeros[k] = Math.max(n, numeros[k] ?? 0);
  return { feitas: [...a.feitas, ...novas], numeros, novas, mudou: novas.length > 0 || Object.entries(numeros).some(([k, n]) => n !== (a.numeros[k] ?? 0)) };
}
