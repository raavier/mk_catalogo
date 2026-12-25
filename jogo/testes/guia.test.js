// Conhecendo juntos: a ordem dos passos, o que fica guardado e onde o balão cabe.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { conta, lugarDoBalao, marca, PARTES, PASSOS, quantoRolar, uniao, vistas, vizinho } from '../guia.js';
import { usaIdioma } from '../idioma.js?v=36';
const existe = (...fora) => p => !fora.includes(p.id);
test('cada parte guarda o seu "não mostrar mais"', () => {
  assert.deepEqual(vistas(null), []); assert.deepEqual(vistas('jogo lixo lista jogo'), PARTES); assert.equal(marca(null, 'lista', true), 'lista'); assert.equal(marca('lista', 'jogo', true), 'lista jogo');
  assert.equal(marca('lista jogo', 'lista', false), 'jogo'); assert.equal(marca('lista', 'lista', true), 'lista'); assert.equal(marca('', 'jogo', false), '');
});
test('avança e volta pulando o que não está na tela', () => {
  const l = PASSOS.lista, k = id => l.findIndex(p => p.id === id), sem = existe('partida', 'instala');
  assert.equal(vizinho(l, k('nova'), 1, sem), k('estat')); assert.equal(vizinho(l, k('estat'), -1, sem), k('nova')); assert.equal(vizinho(l, 0, -1, sem), -1); assert.equal(vizinho(l, l.length - 1, 1, sem), -1);
  assert.deepEqual(conta(l, 0, sem), [1, l.length - 2]); assert.deepEqual(conta(l, l.length - 1, sem), [l.length - 2, l.length - 2]); assert.deepEqual(conta(l, k('partida'), sem), [3, l.length - 1]);
});
test('todas as partes começam no oi, acabam no fim e têm texto nas duas línguas', () => {
  for (const p of PARTES) { const l = PASSOS[p]; assert.equal(l[0].id, 'oi'); assert.ok(l.at(-1).fim); assert.equal(l.filter(x => x.fim).length, 1); assert.equal(new Set(l.map(x => x.id)).size, l.length);
    for (const x of l.slice(0, -1)) { const t = ['pt', 'en'].map(i => { usaIdioma(i); return [x.titulo(), x.texto()]; }); usaIdioma(null); assert.ok(t.flat().every(s => s.length > 2 && s.length < 170), x.id); assert.notEqual(t[0][1], t[1][1]); } }
});
test('os alvos existem na página ou no código da tela', () => {
  const s = ['index.html', 'jogo.js'].map(f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('');
  for (const x of PARTES.flatMap(p => PASSOS[p]).flatMap(p => p.alvos ?? [])) for (const [, id] of x.matchAll(/#(\w+)/g)) assert.ok(new RegExp(`id(=|: )["']${id}["']|\\b${id}: \\[`).test(s), `${x}: ${id}`);
});
test('o balão fica abaixo, acima ou no canto livre, sempre dentro da tela', () => {
  const r = (top, bottom) => ({ left: 0, right: 100, top, bottom }); assert.equal(lugarDoBalao(null, 200, 0, 800), 300); assert.equal(lugarDoBalao(r(50, 90), 200, 0, 800), 104); assert.equal(lugarDoBalao(r(700, 760), 200, 0, 800), 486);
  assert.equal(lugarDoBalao(r(20, 700), 200, 0, 800), 600); assert.equal(lugarDoBalao(r(300, 1500), 200, 0, 800), 86); assert.equal(lugarDoBalao(r(100, 1500), 200, 0, 800), 0);
  for (let a = -300; a < 1100; a += 37) for (let h = 10; h < 900; h += 61) { const y = lugarDoBalao(r(a, a + h), 220, 20, 780); assert.ok(y >= 20 && y + 220 <= 780, `${a} ${h} ${y}`); }
});
test('rola só quando precisa, e o alvo para logo abaixo do cabeçalho', () => {
  const r = (top, bottom) => ({ left: 0, right: 100, top, bottom }); assert.equal(quantoRolar(r(200, 300), 200, 100, 800), 0); assert.equal(quantoRolar(r(900, 1000), 200, 100, 800), 786); assert.equal(quantoRolar(r(-50, 20), 200, 100, 800), -164);
  assert.deepEqual(uniao([r(1, 2), { left: -5, right: 7, top: 0, bottom: 1 }]), { left: -5, right: 100, top: 0, bottom: 2 }); assert.equal(uniao([]), null);
});
