import test from 'node:test'; import assert from 'node:assert/strict';
import { CONTAS } from '../motor/contas.js'; import { centro, distancia, tilesVizinhos, vizinhos } from '../motor/mapa.js'; import { dados } from './dados.js';
let n = 0;
for (const c of dados.cartas) for (const x of c.estrutura.examples ?? []) { n++; test(`${c.name}: ${x.text}`, () => { const r = CONTAS[x.calc](x.in); for (const k in x.out) assert.deepEqual(r[k], x.out[k], k); }); }
test('há exemplos', () => assert.ok(n >= 20));
test('tiles se encaixam sem buraco nem sobreposição', () => {
  const de = (a, b) => [centro(a, b), ...vizinhos(centro(a, b))], todos = new Set();
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const h of de(a, b)) { assert.ok(!todos.has(h)); todos.add(h); }
  for (const [a, b] of tilesVizinhos(0, 0)) assert.equal(distancia(centro(0, 0), centro(a, b)), 3);
});
