// De onde vem a Armor do inimigo na luta: só para a tela, sem mudar regra.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { dados } from './dados.js'; import { robo } from './joga.js';
function luta(inimigos, mao, { city = 'white', fase = 'attack' } = {}) {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v: 19 }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  p.T = p.novoTurno(); p.H.mao = mao.map((key, i) => ({ key, id: 900 + i })); p.H.manas.red = p.H.manas.green = p.H.manas.blue = 3; p.H.manas.black = 3; p.J.noite = true;
  p.C = { fase, comecou: true, inimigos: inimigos.map((k, i) => p.monta({ id: 990 + i, key: `inimigo:${k}`, cor: 'white', visivel: true }, { fortificado: true, city })) }; return p;
}
const joga = (p, key, modo = 0) => { const x = p.H.mao.find(x => x.key === key), d = p.def(key), g = p.jogaCarta(x, modo, d.modes[modo], { carta: x, cores: d.color }); let r = g.next(); while (!r.done) r = g.next(0); };
test('Cidade branca soma 1, Demolish tira 1, e quem resiste a Fogo fica com a dele', () => {
  const p = luta(['swordsmen', 'delphana-masters'], ['demolish']), [a, b] = p.C.inimigos; assert.deepEqual(p.contaArmor(a).partes.map(x => x[1]), [1]);
  assert.deepEqual(p.resistem('demolish').map(x => x[0]), [b.nome]); joga(p, 'demolish'); assert.equal(a.armor, 5); assert.deepEqual(p.contaArmor(a), { ficha: 5, partes: [[p.site('city'), 1], [p.nm('demolish', 0), -1]] });
  assert.equal(b.armor, 9); assert.deepEqual(b.resistiu, [[p.nm('demolish', 0), p.nm('habilidade:fire_resistance')]]); assert.equal(a.resistiu, undefined);
});
test('nada mudou: sem conta; todos resistem: a janela já diz isso de outro jeito', () => {
  const p = luta(['swordsmen'], ['demolish'], { city: 'red' }); assert.equal(p.contaArmor(p.C.inimigos[0]), null); assert.deepEqual(p.resistem('demolish'), []); assert.deepEqual(p.resistem('march'), []);
  assert.deepEqual(luta(['delphana-masters'], ['demolish']).resistem('demolish'), []);
});
test('o mínimo de 1 conta só o que saiu de verdade', () => {
  const p = luta(['swordsmen'], ['demolish'], { city: 'red' }), [a] = p.C.inimigos; a.armor = 1; a.ficha = 1; joga(p, 'demolish'); assert.equal(a.armor, 1); assert.equal(p.contaArmor(a), null);
});
test('partidas inteiras: a conta sempre fecha com a Armor', () => {
  let n = 0, outros = 0; const l = [['against_the_apocalypse', ['cartas', 'units', 'inimigos', 'tiles']], ['solo_blitz', ['cartas', 'units', 'inimigos', 'tiles']]];
  for (const [cenario, extras] of l) for (let s = 0; s < 6; s++) { const a = new Partida(dados, { cenario, herois: ['goldyx'], semente: 70 + s, v: 19, extras }); robo(a, s + 1, 9000); const p = new Partida(dados, a.config); for (const r of a.respostas) { for (const i of p.C?.inimigos ?? []) { const c = p.contaArmor(i); if (!c) { if (i.ficha != null) assert.equal(i.armor, i.ficha); continue; } n++; assert.equal(c.ficha + c.partes.reduce((n, x) => n + x[1], 0), i.armor); if (c.partes.some(x => /outros efeitos|other effects/.test(x[0]))) { outros++; } } p.responder(r); } }
  assert.ok(n > 20, `só ${n}`); assert.equal(outros, 0, `${outros} de ${n} sem explicação`);
});
