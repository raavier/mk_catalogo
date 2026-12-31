// Desafio da semana: calendário, classificação e medalhas; e cada desafio da lista precisa começar e chegar ao fim.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Partida } from '../motor/partida.js'; import { dados } from './dados.js'; import { robo } from './joga.js';
import { atualiza, classifica, desafio, fimDe, medalhas, melhor, ROBO, SEMANA, semanaDe } from '../desafio.js';
const cfg = n => { const { cenario, heroi, extras, versao, combate, corrida } = desafio(n); return { cenario, herois: [heroi], semente: n * 7, v: 14, ...(extras.length ? { extras } : {}), ...(cenario.startsWith('volkares_') ? { combate, corrida, ...(versao === 'blitz' ? { versao } : {}) } : {}) }; };
const d = (o = {}) => ({ id: 'a', desafio: 1, estado: 'fim', ts: 10, jogadores: [{ login: 'ana' }], fim: { total: 50, vitoria: false }, ...o });
test('as semanas viram na segunda-feira, 0h de Brasília', () => {
  assert.equal(new Date(fimDe(1)).toISOString(), '2027-01-04T03:00:00.000Z'); assert.equal(semanaDe(Date.UTC(2026, 11, 25)), 1); assert.equal(semanaDe(0), 1);
  for (const n of [1, 2, 3, 60]) assert.deepEqual([semanaDe(fimDe(n) - 1), semanaDe(fimDe(n)), fimDe(n + 1) - fimDe(n)], [n, n + 1, SEMANA]); });
test('cada desafio da lista começa e chega ao fim, com pontos', () => {
  for (let n = 1; n <= 16; n++) { const P = new Partida(dados, cfg(n)); robo(P, n, 20000); assert.ok(P.fim, `semana ${n}`); assert.equal(typeof P.fim.vitoria, 'boolean', `semana ${n}`); assert.ok(Number.isInteger(P.fim.total) && P.fim.total > -500 && P.fim.total < 1000, `semana ${n}: ${P.fim.total}`); } });
test('na volta da lista, os heróis mudam; o sorteio não vem do desafio', () => { assert.equal(desafio(17).cenario, desafio(1).cenario); assert.notEqual(desafio(17).heroi, desafio(1).heroi); assert.ok(!('semente' in desafio(1))); assert.deepEqual([desafio(1).cenario, desafio(1).heroi], ['solo_blitz', 'goldyx']); });
test('vale o melhor de cada um: vitória primeiro, depois pontos', () => {
  const l = [d(), d({ id: 'b', fim: { total: 30, vitoria: true } }), d({ id: 'c', fim: { total: 25, vitoria: true } }), d({ id: 'd', estado: 'encerrada', fim: undefined, desistiu: 'ana', parcial: 90 }), d({ id: 'e', estado: 'jogando', fim: undefined }), d({ id: 'f', desafio: 2, fim: { total: 99, vitoria: true } }), d({ id: 'g', desafio: undefined, fim: { total: 99, vitoria: true } }), d({ id: 'h', ts: fimDe(1), fim: { total: 99, vitoria: true } })];
  assert.deepEqual(melhor(l, 1, 'ana'), { venceu: 1, pontos: 30, partida: 'b', ts: 10 }); assert.equal(melhor(l, 1, 'bia'), null); assert.equal(melhor(l, 3, 'ana'), null); assert.deepEqual(melhor([l[3]], 1, 'ana'), { venceu: 0, pontos: 90, partida: 'd', ts: 10 }); });
test('um resultado pior nunca toma o lugar do gravado', () => {
  const a = { venceu: 1, pontos: 30, partida: 'b', ts: 1 }, r = o => ({ venceu: 1, pontos: 30, partida: 'z', ts: 9, ...o });
  assert.deepEqual(atualiza(null, a), a); assert.equal(atualiza(a, r()), null, 'empate fica com o primeiro'); assert.equal(atualiza(a, r({ pontos: 20 })), null); assert.equal(atualiza(a, r({ venceu: 0, pontos: 99 })), null); assert.deepEqual(atualiza(a, r({ pontos: 31 })), r({ pontos: 31 })); });
test('classificação e medalhas: empate divide o lugar', () => {
  const x = (login, venceu, pontos, ts = 1) => ({ login, venceu, pontos, ts }), q = [x('a', 0, 99), x('b', 1, 10), x('c', 1, 40, 5), x('d', 1, 40, 2), x('e', 0, 12)];
  assert.deepEqual(classifica(q).map(r => [r.login, r.lugar]), [['d', 1], ['c', 1], ['b', 3], ['a', 4], ['e', 5]]);
  const ms = l => medalhas([[1, q], [2, [x('b', 1, 3), x('a', 0, 1)]], [3, []]], l); assert.deepEqual(ms('b'), [{ semana: 2, lugar: 1 }, { semana: 1, lugar: 3 }]); assert.deepEqual(ms('a'), [], 'derrota não dá medalha'); assert.deepEqual(ms('e'), []); });
test('o robô aparece na altura dos pontos dele, mas não tira o lugar nem a medalha de ninguém', () => {
  const x = (login, venceu, pontos) => ({ login, venceu, pontos, ts: 1 }), q = [x('a', 1, 10), x(ROBO, 1, 40), x('b', 1, 50), x('c', 1, 5), x(ROBO + '2', 0, 9)];
  assert.deepEqual(classifica(q).map(r => [r.login, r.lugar]), [['b', 1], [ROBO, 0], ['a', 2], ['c', 3], [ROBO + '2', 4]]); assert.deepEqual(medalhas([[1, q]], ROBO), []); assert.deepEqual(medalhas([[1, q]], 'c'), [{ semana: 1, lugar: 3 }]); });
