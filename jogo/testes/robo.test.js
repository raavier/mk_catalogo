// Um robô joga partidas inteiras ao acaso; a cada passo o estado precisa continuar coerente.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida, FORA } from '../motor/partida.js'; import { FEITOS } from '../motor/efeitos.js?v=12'; import { dados } from './dados.js';
const N = +(process.env.PARTIDAS ?? 15);
function confere(p) {
  for (const H of p.J.herois) confereHeroi(p, H); const J = p.J, h = J.herois;
  assert.equal(J.fonte.length + h.filter(x => x.dadoGuardado).length + h.filter(x => x.dadoTomado).length, J.nDados, 'dados da Source'); assert.ok(p.T.move >= 0, 'Move negativo');
  if (p.pedido) assert.equal(p.pedido.quem, p.eu, 'quem responde');
}
function confereHeroi(p, H) {
  for (const c in H.cristais) assert.ok(H.cristais[c] >= 0 && H.cristais[c] <= 3, `cristais ${c}: ${H.cristais[c]}`);
  for (const c in H.manas) assert.ok(H.manas[c] >= 0, 'mana negativa'); assert.ok(H.units.filter(u => !u.lealdade).length <= p.como(H, () => p.comandos()), 'Units demais');
  const ids = ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => H[z]).map(x => x.id); assert.equal(new Set(ids).size, ids.length, 'carta duplicada');
  assert.ok(p.J.mapa[H.pos], 'herói fora do mapa');
}
export function robo(p, semente, max = 6000) {
  let s = semente, n = 0; const r = m => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % m);
  while (p.pedido) { assert.ok(n++ < max, 'partida sem fim'); const o = p.pedido.opcoes, bons = o.map((x, i) => i).filter(i => !(o[i].fim || o[i].a === 'nada' || o[i].a === 'descansar') || r(6) === 0); const calmo = n > 2500 ? o.findIndex(x => x.a === 'descansar' || /Anunciar|^Terminar sem/.test(x.texto)) : -1; p.responder(calmo >= 0 ? calmo : bons.length ? bons[r(bons.length)] : r(o.length)); confere(p); }
  return n;
}
for (const cenario of ['first_reconnaissance', 'solo_conquest']) for (const heroi of ['arythea', 'tovak', 'norowas', 'goldyx']) test(`${cenario}, ${heroi}: ${N} partidas até o fim`, () => {
  for (let i = 1; i <= N; i++) { const p = new Partida(dados, { cenario, heroi, semente: i, treino: i % 3 > 0 }); try { robo(p, i * 7919); } catch (e) { e.message = `semente ${i}, resposta ${p.respostas.length}: ${e.message}`; throw e; } assert.ok(p.fim); }
});
const TODOS = ['arythea', 'tovak', 'norowas', 'goldyx'];
for (const [cenario, ns] of Object.entries({ first_reconnaissance: [2, 3, 4], full_conquest: [2, 3, 4], blitz_conquest: [2, 3, 4], full_cooperation: [2, 3], blitz_cooperation: [2, 3] })) for (const n of ns) test(`${cenario} com ${n}: ${N} partidas até o fim`, () => {
  for (let i = 1; i <= N; i++) { const herois = [...TODOS.slice(i % 4), ...TODOS.slice(0, i % 4)].slice(0, n), p = new Partida(dados, { cenario, herois, semente: i, v: 9, treino: i % 3 > 0 }); try { robo(p, i * 7919, 20000); } catch (e) { e.message = `semente ${i}, resposta ${p.respostas.length}: ${e.message}`; throw e; } assert.ok(p.fim); if (p.J.disputa) assert.equal(p.fim.placar.length, n); }
});
test('mesma semente e mesmas respostas dão a mesma partida', () => { const a = new Partida(dados, { semente: 5 }); robo(a, 99); const b = new Partida(dados, a.config, a.salvar().respostas); assert.deepEqual(b.fim, a.fim); assert.deepEqual(b.log, a.log); });
test('todo efeito das cartas do jogo base tem execução', () => {
  const falta = new Set(), v = x => { if (Array.isArray(x)) x.forEach(v); else if (x && typeof x === 'object') { if (x.do && !FEITOS[x.do]) falta.add(x.do); Object.values(x).forEach(v); } };
  for (const c of dados.cartas) if (c.grupo === 'Cartas' && c.conjunto === 'Jogo base' && !FORA.includes(c.key) && c.estrutura.hero !== 'Krang' && c.estrutura.hero !== 'Wolfhawk' && c.estrutura.hero !== 'Braevalar') v(c.estrutura.modes); assert.deepEqual([...falta], []);
});
