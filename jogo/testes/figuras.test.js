// Todo herói que dá para escolher aparece no mapa 3D: com figura ou com retrato.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { HEROIS } from '../motor/expansoes.js'; import { HEROIS_FAS } from '../motor/fas.js';
const DADOS = new URL('../../../mk_catalogo_dados/img/', import.meta.url), fonte = readFileSync(new URL('../mapa3d.js', import.meta.url), 'utf8');
test('todo herói tem figura ou retrato', { skip: !existsSync(DADOS) }, () => {
  const l = Object.fromEntries([...fonte.match(/RETRATO = \{([^}]*)\}/)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], m[2]]));
  for (const h of [...HEROIS, ...HEROIS_FAS]) for (const f of l[h] ? [`${l[h]}_m.webp`] : [`m3d1_${h}.bin`, `m3d1_${h}.webp`]) assert.ok(existsSync(new URL(f, DADOS)), `${h}: falta ${f}`);
});
test('a ficha de ruína é recortada: frente à esquerda, verso à direita', () => { const s = readFileSync(new URL('../jogo.js', import.meta.url), 'utf8'); assert.match(s, /key === 'verso:ruina' \? fichaRuina\(key, VERSO\.ruina, 1\)/); assert.match(s, /fichaRuina\(key, cartas\.get\(key\)\.item, 0\)/); });
test('as artes de mana usadas na tela e no mapa 3D existem, na ordem das cores do CSS', () => {
  const le = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), css = le('jogo.css'), m3 = le('mapa3d.js'); assert.match(le('jogo.js'), /\['dado', 'cristal', 'ficha'\]/); assert.match(m3, /blobDe\('mana1_dado\.webp'\)/);
  const cores = Object.keys(Object.fromEntries([.../MANA = \{([^}]*)\}/.exec(m3)[1].matchAll(/(\w+):/g)].map(x => [x[1], 1]))); assert.deepEqual(cores, ['red', 'blue', 'white', 'green', 'gold', 'black']); cores.forEach((c, i) => assert.ok(css.includes(`.${c}{--n:${i};`), c));
  const D = process.env.MK_REPO_DADOS ?? new URL('../../../mk_catalogo_dados', import.meta.url).pathname; if (existsSync(D)) for (const n of ['dado', 'cristal', 'ficha']) assert.ok(existsSync(`${D}/img/mana1_${n}.webp`), n);
});
