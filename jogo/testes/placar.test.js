// Estatísticas: a ficha de cada partida e as somas.
import test from 'node:test'; import assert from 'node:assert/strict'; import { conta, ficha, marca, pessoasDe } from '../placar.js';
const d = (o = {}) => ({ id: 'a', modo: 'solo', estado: 'fim', criada: 1, ts: 2, respostas: [1, 2, 3], resumo: { round: 4, rounds: 4 }, config: { cenario: 'solo_blitz', herois: ['tovak'] }, jogadores: [{ login: 'ana', heroi: 'tovak' }], fim: { total: 50, vitoria: true, fama: [30], nivel: [5] }, ...o });
const dois = o => d({ modo: 'disputa', config: { cenario: 'blitz_conquest', herois: ['tovak', 'goldyx'] }, jogadores: [{ login: 'ana', heroi: 'tovak' }, { login: 'bia', heroi: 'goldyx' }], fim: { vencedores: ['bia'], placar: [['bia', 70], ['ana', 40]], fama: [20, 41], nivel: [4, 6] }, ...o });
test('a ficha segue a ordem dos jogadores e não leva as jogadas', () => { const f = ficha(dois()); assert.deepEqual(f.pontos, [40, 70]); assert.deepEqual(f.vencedores, ['bia']); assert.equal(f.escolhas, 3); assert.ok(!('respostas' in f) && !('semente' in f)); });
test('partida que nunca começou não tem ficha; em andamento e encerrada não têm resultado', () => {
  assert.equal(ficha(d({ estado: 'aberta', config: { cenario: 'x' } })), null); assert.equal(ficha(d({ estado: 'encerrada', config: { cenario: 'x' } })), null);
  for (const estado of ['jogando', 'encerrada']) { const f = ficha(d({ estado, fim: undefined })); assert.deepEqual([f.pontos, f.vencedores], [[], []]); } });
test('cooperativo: todos vencem ou perdem juntos', () => { const c = v => ficha(dois({ modo: 'coop', fim: { total: 33, vitoria: v } })); assert.deepEqual(c(true).vencedores, ['ana', 'bia']); assert.deepEqual(c(false).vencedores, []); assert.deepEqual(c(true).pontos, [33, 33]); assert.deepEqual(c(true).fama, []); });
test('a marca muda quando a partida acaba, não a cada jogada', () => { assert.equal(marca(d({ estado: 'jogando', ts: 1 })), marca(d({ estado: 'jogando', ts: 9 }))); assert.notEqual(marca(d()), marca(d({ ts: 3 }))); });
test('somas por pessoa e de todos', () => {
  const l = [d(), dois(), d({ estado: 'encerrada', fim: undefined }), dois({ estado: 'jogando', fim: undefined })].map(ficha), a = conta(l, 'ana'), t = conta(l);
  assert.deepEqual([a.partidas, a.andamento, a.terminadas, a.encerradas, a.vitorias, a.melhor, a.media, a.fama, a.nivel], [4, 1, 2, 1, 1, 50, 45, 30, 5]);
  assert.equal(t.partidas, 6); assert.deepEqual(t.pessoas.map(x => [x.nome, x.partidas, x.vitorias]), [['ana', 4, 1], ['bia', 2, 1]]); assert.deepEqual(t.herois.find(x => x.nome === 'goldyx').melhor, 70); assert.deepEqual(pessoasDe(l), ['ana', 'bia']);
  const z = conta([], 'ana'); assert.deepEqual([z.partidas, z.melhor, z.media], [0, null, null]); });

test('desistir é derrota: de todos no solo e no cooperativo, só de quem desistiu na disputa', () => {
  const f = o => ficha(o), x = { estado: 'encerrada', fim: undefined, desistiu: 'ana' }, l = [d(x), dois({ ...x, modo: 'coop' }), dois(x), d({ estado: 'encerrada', fim: undefined })].map(f);
  assert.deepEqual(l.map(p => p.desistiu), ['ana', 'ana', 'ana', undefined]); assert.ok(!('desistiu' in l[3]) && !('desistiu' in f(d())));
  const a = conta(l, 'ana'), b = conta(l, 'bia'); assert.deepEqual([a.derrotas, a.desistencias, a.encerradas, a.vitorias], [3, 3, 1, 0]); assert.deepEqual([b.derrotas, b.desistencias, b.encerradas], [1, 1, 1]);
  const c = conta([dois()].map(f), 'ana'); assert.deepEqual([c.derrotas, c.vitorias, c.desistencias], [1, 0, 0]); });
