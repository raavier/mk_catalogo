// O painel da partida: ordem das opções, fases do combate, brilho da mão e as peças da tela.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { arruma, brilho, fasesDe } from '../painel.js?v=67';
const le = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const todas = (l, r) => assert.deepEqual([...r.frente, ...r.meio, ...r.mapa].sort((a, b) => a - b), l.map((o, i) => [o, i]).filter(([o]) => !['carta', 'lado'].includes(o.tipo)).map(([, i]) => i), 'nenhuma opção some nem repete');
test('no turno, a ação do local vem na frente e os movimentos vão para a lista', () => {
  const l = [{ tipo: 'mover', espaco: '1,0' }, { tipo: 'carta' }, { tipo: 'fim', a: 'nada' }, { tipo: 'unit' }, { tipo: 'acao', a: 'descansar' }, { tipo: 'acao', a: 'interagir' }, { tipo: 'explorar', espaco: '2,0' }], r = arruma(l);
  assert.deepEqual(r, { frente: [5], meio: [4, 2, 3], mapa: [0, 6] }); todas(l, r);
});
test('descansar, queimar e terminar sem ação nunca são o botão grande', () => {
  for (const o of [{ tipo: 'acao', a: 'descansar' }, { tipo: 'acao', a: 'queimar' }, { tipo: 'acao', a: 'duelo' }, { tipo: 'fim', a: 'nada' }]) assert.deepEqual(arruma([o, { tipo: 'skill' }]).frente, []);
  assert.deepEqual(arruma([{ tipo: 'skill' }, { tipo: 'fim' }]).frente, [1]);
});
test('no combate, derrotar ou bloquear vem antes de mudar de fase', () => {
  const l = [{ tipo: 'unit' }, { tipo: 'alvo', espaco: '0,0' }, { tipo: 'alvo' }, { tipo: 'fase' }]; assert.deepEqual(arruma(l), { frente: [1, 2], meio: [3, 0], mapa: [] }); assert.deepEqual(arruma([{ tipo: 'fase' }, { tipo: 'unit' }]).frente, [0]);
});
test('escolha de espaço: poucos ficam à vista, muitos vão para a lista', () => {
  const e = n => [...Array.from({ length: n }, (_, i) => ({ espaco: `${i},0` })), {}]; assert.deepEqual(arruma(e(2)).mapa, []); assert.deepEqual(arruma(e(9)).meio, [9]); for (const n of [0, 1, 4, 5, 12]) todas(e(n), arruma(e(n)));
});
test('as fases só aparecem na luta que passa por elas', () => {
  const C = { inimigos: [{}], fase: 'block' }; assert.deepEqual(fasesDe(C).filter(([, on]) => on), [['block', true]]); assert.equal(fasesDe(C).length, 4);
  for (const x of [null, { ...C, duelo: {} }, { ...C, inimigos: [] }, { ...C, inimigos: [{ armadilha: true }] }]) assert.equal(fasesDe(x), null);
});
test('a mão só brilha quando há diferença entre as cartas', () => { assert.equal(brilho([1, 0]), true); assert.equal(brilho([1, 1]), false); assert.equal(brilho([0, 0]), false); assert.equal(brilho([]), false); });
test('o Ferimento usa a carta original, sem o quadro vermelho de antes', () => { assert.match(le('jogo.js'), /key === 'wound' \? pecas\.get\(194\)/); for (const f of ['jogo.js', 'cena.js']) assert.doesNotMatch(le(f), /class: 'w'|className = 'w'/); });
test('todo ícone pedido existe', () => { const t = le('icones.js'); for (const [, n] of le('jogo.js').matchAll(/icone\('(\w+)'\)/g)) assert.match(t, new RegExp(`\\b${n}: '`), n); });
