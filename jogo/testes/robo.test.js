// Um robô joga partidas inteiras ao acaso; a cada passo o estado precisa continuar coerente.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida, FORA } from '../motor/partida.js'; import { FEITOS } from '../motor/efeitos.js?v=8'; import { dados } from './dados.js';
const N = +(process.env.PARTIDAS ?? 15);
function confere(p) {
  const H = p.H, J = p.J;
  for (const c in H.cristais) assert.ok(H.cristais[c] >= 0 && H.cristais[c] <= 3, `cristais ${c}: ${H.cristais[c]}`);
  for (const c in H.manas) assert.ok(H.manas[c] >= 0, 'mana negativa'); assert.ok(H.units.filter(u => !u.lealdade).length <= p.comandos(), 'Units demais');
  const ids = ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => H[z]).map(x => x.id); assert.equal(new Set(ids).size, ids.length, 'carta duplicada');
  assert.equal(J.fonte.length + +!!H.dadoGuardado + +!!H.dadoTomado, 3, 'dados da Source'); assert.ok(p.T.move >= 0, 'Move negativo'); assert.ok(J.mapa[H.pos], 'herói fora do mapa');
}
export function robo(p, semente, max = 6000) {
  let s = semente, n = 0; const r = m => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % m);
  while (p.pedido) { assert.ok(n++ < max, 'partida sem fim'); const o = p.pedido.opcoes, bons = o.map((x, i) => i).filter(i => !(o[i].fim || o[i].a === 'nada' || o[i].a === 'descansar') || r(6) === 0); p.responder(bons.length ? bons[r(bons.length)] : r(o.length)); confere(p); }
  return n;
}
for (const cenario of ['first_reconnaissance', 'solo_conquest']) for (const heroi of ['arythea', 'tovak', 'norowas', 'goldyx']) test(`${cenario}, ${heroi}: ${N} partidas até o fim`, () => {
  for (let i = 1; i <= N; i++) { const p = new Partida(dados, { cenario, heroi, semente: i, treino: i % 3 > 0 }); try { robo(p, i * 7919); } catch (e) { e.message = `semente ${i}, resposta ${p.respostas.length}: ${e.message}`; throw e; } assert.ok(p.fim); }
});
test('mesma semente e mesmas respostas dão a mesma partida', () => { const a = new Partida(dados, { semente: 5 }); robo(a, 99); const b = new Partida(dados, a.config, a.salvar().respostas); assert.deepEqual(b.fim, a.fim); assert.deepEqual(b.log, a.log); });
test('todo efeito das cartas do jogo base tem execução', () => {
  const falta = new Set(), v = x => { if (Array.isArray(x)) x.forEach(v); else if (x && typeof x === 'object') { if (x.do && !FEITOS[x.do]) falta.add(x.do); Object.values(x).forEach(v); } };
  for (const c of dados.cartas) if (c.grupo === 'Cartas' && c.conjunto === 'Jogo base' && !FORA.includes(c.key) && c.estrutura.version !== 'competitive') v(c.estrutura.modes); assert.deepEqual([...falta], []);
});
