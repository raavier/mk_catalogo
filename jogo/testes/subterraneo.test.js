// Regras 18: Underground Attack ignora a fortificação do local, e não só as muralhas do mapa.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { marcos } from '../relato.js?v=64'; import { dados } from './dados.js';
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
test('aviso antes de gastar a carta: cercado por lago não há aonde ir, e a carta continua podendo ser jogada', () => {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v: 18 }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  const h = (terreno, local = null) => ({ terreno, local, tile: 'x', inimigos: [] }); p.T = p.novoTurno(); p.H.pos = '0,0';
  p.J.mapa = { '0,0': h('plains'), '1,0': h('lake'), '2,0': h('plains', 'keep') }; assert.match(p.semDestino('underground_travel', 'strong'), /fortificado.*3.*(lago|lake)/); assert.match(p.semDestino('underground_travel', 'basic'), /seguro/);
  p.J.mapa['1,0'] = h('forest'); assert.equal(p.semDestino('underground_travel', 'strong'), null); assert.equal(p.semDestino('underground_travel', 'basic'), null);
  p.T.move = 0; assert.match(p.semDestino('wings_of_wind', 'basic'), /Falta/); p.T.move = 1; assert.equal(p.semDestino('wings_of_wind', 'basic'), null); assert.equal(p.semDestino('march', 'basic'), null);
});
test('a janela da carta diz por que falta mana', () => {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v: 18 }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  p.T = p.novoTurno(); p.H.mao = [{ key: 'energy_flow', id: 900 }, { key: 'march', id: 901 }]; p.H.units = [{ key: 'peasants', id: 902, gasta: true, feridas: 0 }]; p.H.cristais = { red: 0, blue: 0, white: 0, green: 0 }; p.H.manas = {}; p.T.dados = 1;
  const fonte = (...l) => { p.J.fonte = l.map((cor, id) => ({ cor, id, n: 0, usado: false })); }, forte = () => p.semMana('energy_flow').at(-1)?.texto ?? '';
  p.J.noite = true; fonte('green', 'black'); assert.equal(p.semMana('energy_flow').length, 1); assert.match(forte(), /verde \+ preta.*1 dado por turno/);
  p.H.cristais.green = 1; assert.deepEqual(p.semMana('energy_flow'), []); p.H.cristais.green = 0;
  fonte('black', 'red'); assert.match(forte(), /Falta a verde/); assert.doesNotMatch(forte(), /1 dado por turno/); p.J.noite = false; fonte('green', 'black'); assert.match(forte(), /só funciona à noite/); assert.doesNotMatch(forte(), /Falta a/);
  p.T.dados = 0; p.T.usouDado = true; assert.match(p.semMana('energy_flow')[0].texto, /já usou o dado/); assert.deepEqual(p.semMana('demolish'), []);
});
