// Regras 19: sozinho, o herói sempre conta como o de menor Fame (Motivation e Regenerate).
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { marcos } from '../relato.js?v=68'; import { dados } from './dados.js';
const skills = dados.cartas.filter(c => /least_fame/.test(JSON.stringify(c.estrutura ?? {}))).map(c => c.key);
/** Usa a skill numa partida nova e devolve o que mudou. `fame` é o Fame de cada herói; com um só, é solo. */
function usa(key, config, fame = [20], paga = 'blue', mostra = false) {
  const herois = ['goldyx', 'tovak', 'norowas'].slice(0, fame.length), p = new Partida(dados, { cenario: fame.length > 1 ? 'full_conquest' : 'solo_blitz', herois, semente: 5, ...config }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  const H = p.H; p.J.herois.forEach(h => { h.fame = fame[h === H ? 0 : 1 + p.J.herois.filter(x => x !== H).indexOf(h)]; }); H.skills = [{ key, virada: false, usada: false }]; H.mao = [{ key: 'wound', id: 900 }]; H.cristais = { red: 0, blue: 0, white: 0, green: 0 }; H.manas = Object.fromEntries(Object.keys(H.manas).map(c => [c, +(key.startsWith('regenerate') && c === paga)])); p.T.dados = 0;
  const o = p.jogadas().find(o => o.skill === key); assert.ok(o, `${key} não foi oferecida`); const texto = o.texto; const antes = H.deck.length, f = H.fame, g = o.exec.call(p); let r = g.next(); while (!r.done) r = g.next(0);
  return { mana: Object.entries(H.manas).filter(([, n]) => n > 0).map(([c]) => c), fame: H.fame - f, comprou: antes - H.deck.length, ...(mostra ? { texto } : {}) };
}
const COR = { motivation_arythea: 'red', motivation_tovak: 'blue', motivation_norowas: 'white', motivation_goldyx: 'green' };
test('as skills que olham a menor Fame são estas sete', () => assert.deepEqual([...skills].sort(), [...Object.keys(COR), 'motivation_wolfhawk', 'regenerate_braevalar', 'regenerate_krang'].sort()));
test('solo: Motivation sempre dá a mana, ou o Fame', () => {
  for (const [k, c] of Object.entries(COR)) assert.deepEqual(usa(k, { v: 19 }), { mana: [c], fame: 0, comprou: 2 }, k);
  assert.deepEqual(usa('motivation_wolfhawk', { v: 19 }), { mana: [], fame: 1, comprou: 2 });
});
test('partida solo antiga: como era, até a resposta config.v19', () => {
  assert.deepEqual(usa('motivation_goldyx', { v: 18 }).mana, []); assert.deepEqual(usa('motivation_goldyx', { v: 18, v19: 9999 }).mana, []); assert.deepEqual(usa('motivation_goldyx', { v: 18, v19: 0 }).mana, ['green']); assert.deepEqual(marcos({ config: { v: 18, v19: 7 } }), { v19: 7 });
});
test('com outros jogadores: só quem tem a menor Fame, sem empate', () => {
  assert.deepEqual(usa('motivation_goldyx', { v: 19 }, [3, 9, 9]).mana, ['green']); assert.deepEqual(usa('motivation_goldyx', { v: 19 }, [9, 9, 12]).mana, []); assert.deepEqual(usa('motivation_goldyx', { v: 19 }, [9, 3]).mana, []);
});
test('solo: Regenerate compra a carta com qualquer mana', () => {
  for (const k of ['regenerate_krang', 'regenerate_braevalar']) { assert.equal(usa(k, { v: 19 }).comprou, 1, k); assert.equal(usa(k, { v: 18 }).comprou, 0, k); assert.equal(usa(k, { v: 19 }, [9, 3]).comprou, 0, k); }
  assert.equal(usa('regenerate_krang', { v: 18 }, [20], 'red').comprou, 1);
});
test('o botão diz se a mana vem', () => {
  assert.match(usa('motivation_goldyx', { v: 19 }, [20], '', true).texto, /mana verde/); assert.doesNotMatch(usa('motivation_goldyx', { v: 18 }, [20], '', true).texto, /mana/); assert.doesNotMatch(usa('motivation_goldyx', { v: 19 }, [9, 3], '', true).texto, /mana/);
});
