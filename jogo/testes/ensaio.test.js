// O ensaio que avisa antes do que não tem volta: acerta sempre, e nunca mexe na partida de verdade.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { Partida } from '../motor/partida.js?v=61'; import { ensaia, percorre } from '../ensaio.js'; import { dados } from './dados.js';
const acaso = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;
test('diz antes o que a jogada faz mesmo, e a partida fica intacta', () => {
  let lutas = 0, soltas = 0; for (const [cenario, herois, semente] of [['solo_blitz', ['goldyx'], 3], ['solo_blitz', ['tovak'], 8], ['blitz_conquest', ['arythea', 'norowas'], 5]]) {
    const P = new Partida(dados, { cenario, herois, semente, v: 18 }), r = acaso(semente + 1); for (let k = 0; k < 160 && P.pedido; k++) {
      const i = Math.floor(r() * P.pedido.opcoes.length), antes = JSON.stringify([P.J, P.respostas, P.limite]), e = ensaia(P, Q => Q.responder(i)); assert.equal(JSON.stringify([P.J, P.respostas, P.limite]), antes);
      const n = P.respostas.length, luta = !!P.C, quem = P.pedido.quem; P.responder(i); assert.equal(e.semVolta, P.limite > n); assert.equal(e.acabaLuta, luta && !P.C); if (e.semVolta) assert.equal(P.podeDesfazer(quem), false); else soltas++; if (e.semVolta && e.acabaLuta) lutas++;
    } } assert.ok(lutas > 2 && soltas > 50, `${lutas} lutas, ${soltas} soltas`);
});
test('andar por um caminho para onde algo novo aparece ou onde não dá mais para seguir', () => {
  const op = (...l) => l.map(espaco => ({ tipo: 'mover', espaco })), X = { limite: 0, pedido: { quem: 0, opcoes: op('a') } }, feitas = []; const joga = i => { feitas.push(X.pedido.opcoes[i].espaco); X.pedido = { quem: 0, opcoes: op('b', 'c') }; if (feitas.length === 2) X.limite = 9; };
  assert.equal(percorre(X, ['a', 'c', 'b'], joga), true); assert.deepEqual(feitas, ['a', 'c']); X.limite = 0; assert.equal(percorre(X, ['z'], joga), true); assert.equal(percorre(X, ['b'], joga), false);
});
