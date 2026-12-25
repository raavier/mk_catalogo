// O resumo da partida e o texto para compartilhar.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Partida } from '../motor/partida.js'; import { dados } from './dados.js'; import { robo } from './joga.js'; import { resumo, resultado, texto } from '../resumo.js';
const cfg = (cenario, herois, semente, o = {}) => ({ cenario, herois, semente, v: 14, treino: true, ...o }), doc = (P, modo, o = {}) => ({ modo, estado: P.fim ? 'fim' : 'jogando', jogadores: P.config.herois.map((h, i) => ({ login: `p${i}`, heroi: h })), ...o });
const soma = l => l.reduce((s, x) => s + x[1], 0);
test('solo até o fim: a tabela soma o total e os números batem com a partida', () => {
  const P = new Partida(dados, cfg('solo_blitz', ['goldyx'], 5)); robo(P, 3, 20000); assert.ok(P.fim); const r = resumo(dados, P, doc(P, 'solo'), 0), h = r.herois[0];
  assert.equal(r.como, P.fim.vitoria ? 'vitoria' : 'derrota'); assert.equal(r.juntos.total, P.fim.total); assert.equal(soma(r.juntos.pontos), P.fim.total); assert.equal(h.fama, P.J.herois[0].fame);
  assert.equal(h.sofridos >= h.feridas - P.J.herois[0].units.reduce((s, u) => s + (u.feridas || 0), 0), true, 'não pode terminar com mais do que recebeu'); assert.ok(h.abatidos >= 0);
  const t = texto(r, { cenario: 'Blitz', modo: 'Solo', nomes: ['Ana'], endereco: 'https://exemplo.test/' }); assert.ok(t.includes('Ana · ') && t.includes(String(P.fim.total)) && t.endsWith('https://exemplo.test/')); assert.doesNotMatch(t, /undefined|null|NaN|\[object/); });
test('desistir no meio: mostra os pontos até ali sem mexer na partida', () => {
  for (const [cen, hs, modo, m] of [['solo_conquest', ['tovak'], 'solo'], ['full_cooperation', ['tovak', 'goldyx'], 'coop'], ['blitz_conquest', ['tovak', 'goldyx'], 'disputa'], ['volkares_return', ['tovak'], 'solo', { combate: 0, corrida: 0 }], ['one_to_return', ['tovak', 'goldyx'], 'disputa', { modo: 'competitive' }]]) {
    const a = new Partida(dados, cfg(cen, hs, 9, m)); robo(a, 4, 20000); const P = new Partida(dados, a.config, a.respostas.slice(0, 40)), antes = JSON.stringify([P.log, P.J.herois.map(h => [h.fame, h.mao.length]), P.pedido?.texto]);
    const r = resumo(dados, P, doc(P, modo, { estado: 'encerrada', desistiu: 'p0' }), 0); assert.equal(r.como, 'desistiu', cen); assert.ok(r.juntos || r.herois.every(h => h.pontos && h.total === soma(h.pontos)), cen); assert.equal(JSON.stringify([P.log, P.J.herois.map(h => [h.fame, h.mao.length]), P.pedido?.texto]), antes); assert.equal(P.fim, null); } });
test('como acabou, para cada um', () => {
  const d = (o = {}) => ({ modo: 'disputa', estado: 'fim', jogadores: [{ login: 'a' }, { login: 'b' }], ...o }), F = v => ({ placar: [], vencedores: v });
  assert.deepEqual([resultado(d(), F([0]), 0), resultado(d(), F([0]), 1), resultado(d(), F([0, 1]), 1), resultado(d(), F([]), 0), resultado(d({ estado: 'jogando' }), null, 0)], ['vitoria', 'derrota', 'dividida', 'derrota', null]);
  const q = { estado: 'encerrada', desistiu: 'a' }; assert.deepEqual([resultado(d(q), null, 0), resultado(d(q), null, 1), resultado(d({ ...q, modo: 'coop' }), null, 1), resultado(d({ estado: 'encerrada' }), null, 0)], ['desistiu', 'parou', 'desistiu', 'encerrada']); });
