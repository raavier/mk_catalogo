// A Mesa em partes: qual abre primeiro no celular, e os ícones de cada uma.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { escolhe, largura } from '../vitrine.js';
const l = [{ id: 'unidades', n: 0 }, { id: 'poderes', n: 2 }, { id: 'feiticos', n: 3 }];
test('abre a última parte vista; na primeira vez, a primeira que tem algo', () => { assert.equal(escolhe(l, 'feiticos'), 'feiticos'); assert.equal(escolhe(l, null), 'poderes'); assert.equal(escolhe(l, 'sumiu'), 'poderes'); assert.equal(escolhe([{ id: 'a', n: 0 }], null), 'a'); assert.equal(escolhe([], 'a'), null); });
test('toda parte da Mesa tem desenho em icones.js', () => { const le = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), ic = le('icones.js'), usados = [...le('jogo.js').matchAll(/icone: '(\w+)'/g)].map(x => x[1]); assert.ok(usados.length >= 8); for (const n of usados) assert.match(ic, new RegExp(`\\n  ${n}: '`), n); });
test('cinco cartas cabem numa fila na tela de notebook, e poucas cartas não ficam gigantes', () => { assert.ok(largura(790, 5) * 5 + 48 <= 790); assert.ok(largura(790, 5) >= 145); assert.equal(largura(790, 2), 230); assert.equal(largura(1300, 5), 230); assert.equal(largura(400, 5), 132); });
