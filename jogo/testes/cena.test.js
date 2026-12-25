// Os lances que a tela mostra: nada some da mão, do baralho ou dos cristais sem aparecer em algum lance.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Partida } from '../motor/partida.js'; import { HEROIS, PACOTES } from '../motor/expansoes.js?v=42'; import { dados } from './dados.js'; import { robo } from './joga.js'; import { frase1, lances, retratoDe } from '../cena.js?v=42'; import { compassoDe, EFEITOS } from '../som.js?v=42';
test('cada mudança vira lance, com frase, em partidas inteiras', () => {
  const vistos = {}; let autos = 0; for (let i = 0; i < 24; i++) {
    const cfg = { cenario: ['solo_conquest', 'full_conquest', 'against_the_dragon'][i % 3], herois: i % 3 === 1 ? ['tovak', 'goldyx'] : [HEROIS[i % 7]], semente: 700 + i, v: 11, treino: i % 2 > 0, extras: i % 4 > 1 ? [...PACOTES] : [] }, a = new Partida(dados, cfg); robo(a, i * 31 + 5, 20000);
    const p = new Partida(dados, cfg); for (const r of a.respostas) {
      const antes = retratoDe(p, 0); p.responder(r); const depois = retratoDe(p, 0), meus = p.autos.slice(antes.autos).filter(x => x.quem === 0), l = lances(antes, depois, meus); autos += l.filter(e => e.auto).length;
      for (const e of l) { vistos[e.t] = (vistos[e.t] ?? 0) + 1; const f = frase1(e, k => k); assert.ok(f && !/undefined|NaN|\[object/.test(f), `${e.t}: ${f}`); }
      const ids = new Set(l.flatMap(e => e.cartas ?? []).map(x => x.id)); if (depois.round === antes.round) for (const [id, [z]] of antes.onde) if (z === 'mao' && depois.onde.get(id)?.[0] !== 'mao') assert.ok(ids.has(id), `carta ${id} saiu da mão sem lance`);
      for (const [id, [z]] of depois.onde) if (z === 'mao' && antes.onde.get(id)?.[0] !== 'mao') assert.ok(ids.has(id), `carta ${id} chegou sem lance`);
      const nm = t => l.filter(e => e.t === t).flatMap(e => e.manas).filter(m => m.de === 'cristal').length, soma = o => Object.values(o).reduce((s, n) => s + n, 0); assert.equal(soma(depois.cristais) - soma(antes.cristais), nm('rendeu') - nm('gastou'));
    }
  } console.log(JSON.stringify({ autos, ...vistos })); for (const t of ['jogou', 'descartou', 'gastou', 'rendeu', 'evaporou', 'feriu', 'derrotou', 'luta', 'fama', 'rep', 'limpou', 'rolou', 'comprou', 'rodada', 'saiu', 'curou', 'recrutou']) assert.ok(vistos[t], t); assert.ok(autos > 0);
});
test('escolha com uma opção só fica registrada, sem mudar a partida', () => { const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['tovak'], semente: 3, v: 11 }); robo(p, 9, 20000); assert.ok(p.autos.length > 5); assert.ok(p.autos.every(x => x.texto && x.opcao && x.n <= p.respostas.length)); p.config; });
test('sons: todos agendam sem erro', () => {
  const nos = []; const par = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime(v) { assert.ok(Number.isFinite(v)); }, exponentialRampToValueAtTime(v) { assert.ok(v > 0); } }), no = () => { const n = { frequency: par(), gain: par(), detune: par(), Q: par(), connect: x => x, start(t) { assert.ok(t >= 0); nos.push(1); }, stop() {} }; return n; };
  const c = { sampleRate: 8000, createOscillator: no, createGain: no, createBiquadFilter: no, createBufferSource: no, createBuffer: (a, n) => ({ getChannelData: () => new Float32Array(n) }) }; for (const f of Object.values(EFEITOS)) { const n = nos.length; f(c, no(), 0); assert.ok(nos.length > n); } for (const q of ['dia', 'noite', 'luta']) for (let i = 0; i < 4; i++) compassoDe(c, no(), 0, q, i);
});
