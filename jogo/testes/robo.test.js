// Um robô joga partidas inteiras ao acaso; a cada passo o estado precisa continuar coerente.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida, FORA } from '../motor/partida.js'; import { FEITOS } from '../motor/efeitos.js?v=40'; import { dados } from './dados.js'; import { robo } from './joga.js';
const N = +(process.env.PARTIDAS ?? 15);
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
