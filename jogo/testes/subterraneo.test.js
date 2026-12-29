// Regras 18: Underground Attack ignora a fortificação do local, e não só as muralhas do mapa.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { marcos } from '../relato.js?v=53'; import { dados } from './dados.js';
/** Assalto a um keep, com `inimigos` na guarnição, por Underground Attack ou a pé. Devolve a partida na primeira janela da luta. */
function assalto(config, inimigos, { direto = true, muro = false } = {}) {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, ...config }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  p.T = p.novoTurno(); const de = p.H.pos, para = Object.keys(p.J.mapa).find(x => x !== de); p.J.mapa[para] = { terreno: 'plains', local: 'keep', tile: 'x', inimigos: inimigos.map((k, i) => ({ id: 990 + i, key: `inimigo:${k}`, cor: 'gray', visivel: true })) };
  if (direto) p.T.assaltoDireto = de; p.H.pos = para; p.T.lutar = { tipo: 'assalto', p: para, de, prov: [], muro }; const g = p.lutaDoMovimento(); return { p, g, r: g.next() };
}
const camadas = p => p.C.inimigos.map(i => p.camadas(i));
test('a fortificação do local cai, e o Ranged Attack derrota', () => {
  const { p } = assalto({ v: 18 }, ['crossbowmen', 'gunners']); assert.deepEqual(camadas(p), [0, 0]);
  p.T.ataque.push({ kind: 'ranged', element: 'physical', value: 4, c: {} }); assert.ok(p.contaAtaque([p.C.inimigos[0]]).defeated);
});
test('a pé, o local continua fortificado; a fortificação do próprio inimigo nunca cai', () => {
  assert.deepEqual(camadas(assalto({ v: 18 }, ['crossbowmen'], { direto: false }).p), [1]);
  const { p } = assalto({ v: 18 }, ['guardsmen']); assert.ok(p.C.inimigos[0].hab.includes('fortified')); assert.deepEqual(camadas(p), [1]);
});
test('partida antiga: fica como era, até a resposta config.v18', () => {
  assert.deepEqual(camadas(assalto({ v: 17 }, ['crossbowmen']).p), [1]); assert.deepEqual(camadas(assalto({ v: 17, v18: 0 }, ['crossbowmen']).p), [0]); assert.deepEqual(camadas(assalto({ v: 17, v18: 9999 }, ['crossbowmen']).p), [1]);
  assert.deepEqual(marcos({ config: { v: 17, v18: 3 } }), { v18: 3 }); assert.deepEqual(marcos(null), {});
});
test('voltar uma jogada traz junto o começo da regra nova', () => {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v: 17 }); p.responder(0); p.config.v18 = 99; p.responder(p.pedido.opcoes.length - 1); if (p.podeDesfazer(0)) { p.desfazer(0); assert.equal(p.config.v18, p.respostas.length); }
});
