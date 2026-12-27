// O histórico de versões: em dia com o app, em ordem e nas duas línguas.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { NOVIDADES } from '../novidades.js?v=48';
test('a primeira entrada é a versão do app, e a ordem não falha', () => {
  const v = /jogo\.js\?v=(\d+)/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))[1]; assert.equal(NOVIDADES[0].v, v, 'falta a entrada desta versão em novidades.js');
  const n = NOVIDADES.map(x => x.v.split('–').map(Number)); for (let i = 1; i < n.length; i++) assert.equal(n[i].at(-1), n[i - 1][0] - 1, `pulou depois da ${NOVIDADES[i - 1].v}`);
  for (const x of NOVIDADES) { assert.match(x.data, /^\d{4}-\d\d-\d\d$/); const l = [...x.novo ?? [], ...x.corrigido ?? []]; assert.ok(l.length); for (const p of l) { assert.equal(p.length, 2); assert.ok(p.every(t => t.trim())); assert.doesNotMatch(p[1], /[ãõçáéíóúâêô]/); } }
});
