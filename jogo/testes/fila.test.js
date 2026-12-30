// A tela promete que a última carta das ofertas em fila sai no fim da Rodada e que a nova entra pela esquerda: o motor tem de cumprir.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Partida } from '../motor/partida.js'; import { dados } from './dados.js';
test('a última Ação Avançada e o último Feitiço da oferta saem quando a Rodada vira', () => {
  let viradas = 0; for (const [cenario, herois] of [['solo_conquest', ['tovak']], ['blitz_conquest', ['arythea', 'norowas']], ['full_conquest', ['goldyx', 'tovak', 'arythea']]]) for (let s = 1; s <= 3; s++) {
    const p = new Partida(dados, { cenario, herois, semente: s * 31, v: 19 }); let k = s * 7919; for (let n = 0; p.pedido && n < 6000; n++) {
      const J = p.J, a = [J.round, [...J.ofertaAcoes], [...J.ofertaSpells]], u = [...J.ofertaUnits]; p.responder((k = k * 16807 % 2147483647) % p.pedido.opcoes.length); if (J !== p.J || J.round === a[0] || a[0] < 1) continue; viradas++;
      for (const [l, d, nome] of [[a[1], J.ofertaAcoes, 'ação'], [a[2], J.ofertaSpells, 'feitiço']]) { assert.ok(!d.includes(l.at(-1)), `${cenario} ${s}: ${nome} ${l.at(-1)} deveria ter saído`); assert.ok(!l.includes(d[0]), `${nome} nova à esquerda`); assert.equal(d.length, l.length); }
      assert.ok(J.ofertaUnits.length >= 1 && (!u.length || J.ofertaUnits.some(x => !u.includes(x)) || u.length < 3));
    } } assert.ok(viradas >= 15, `só ${viradas} viradas`);
});
