// A mão em leque: onde cada carta fica, qual está sob o dedo e o espaço que as vizinhas abrem.
import test from 'node:test'; import assert from 'node:assert/strict';
import { leque, sob, vagas } from '../mao.js';
const T = [[320, 96], [360, 96], [390, 96], [430, 96], [554, 88], [956, 134], [1510, 164]];
test('de 1 a 16 cartas, a mão toda cabe na largura e fica no meio', () => { for (const [L, W] of T) for (let n = 1; n <= 16; n++) { const { passo, x0 } = vagas(n, L, W), fim = x0 + passo * (n - 1); assert.ok(x0 - W / 2 >= 7.9 && fim + W / 2 <= L - 7.9, `${L} ${n}`); assert.ok(Math.abs(x0 + fim - L) < .01); assert.ok(n < 2 || passo >= 13, `${L} ${n} ${passo}`); } });
test('passando o dedo de ponta a ponta, todas as cartas aparecem, em ordem e sem pular', () => { for (const [L, W] of T) for (const n of [1, 2, 5, 8, 12, 15]) { let a = -1; const l = []; for (let x = 10; x < L - 8; x++) { const i = sob(x, n, L, W, .8, a); if (i !== a && i >= 0) l.push(i); a = i; } assert.deepEqual(l, Array.from({ length: n }, (_, i) => i), `${L} ${n}`); } });
test('na divisa entre duas cartas, a escolha não treme', () => { const { passo, x0 } = vagas(5, 390, 96), x = x0 - 48 + passo * 2; assert.equal(sob(x + 1, 5, 390, 96, .8, 1), 1); assert.equal(sob(x - 1, 5, 390, 96, .8, 2), 2); assert.equal(sob(x + 12, 5, 390, 96, .8, 1), 2); assert.equal(sob(-40, 2, 390, 96), -1); assert.equal(sob(50, 0, 390, 96), -1); });
test('a carta em foco cresce, endireita, sobe e não sai da tela; as vizinhas se afastam', () => {
  for (const [L, W] of T) for (const n of [1, 3, 6, 12]) for (let f = 0; f < n; f++) { const o = { n, L, W, H: W * 1.4, alto: 130 }, a = leque(o), b = leque({ ...o, foco: f, sobe: 40 }), c = b[f]; assert.equal(c.giro, 0); assert.equal(c.escala, 1.9); assert.ok(c.y < a[f].y); assert.ok(c.x - W * .95 >= 0 && c.x + W * .95 <= L); assert.ok(b.every((x, i) => i === f || c.z > x.z));
    b.forEach((x, i) => { if (i < f) assert.ok(x.x <= a[i].x + .01); if (i > f) assert.ok(x.x >= a[i].x - .01); }); }
});
