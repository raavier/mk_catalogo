// Regras 17: a Long Night no meio da compra, quando o Deed deck acaba. E o que a Emboscada enxerga por causa de uma muralha.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { PACOTES } from '../motor/expansoes.js'; import { dados } from './dados.js'; import { robo } from './joga.js';
function fim(v, { deck = 2, descarte = 6, virada = false, tatica = 'long_night' } = {}) {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  p.T = p.novoTurno(); const H = p.H, c = n => Array.from({ length: n }, () => p.nova('march')); H.mao = []; H.jogo = []; H.deck = c(deck); H.descarte = c(descarte); H.tatica = { key: tatica, virada }; return { p, H, g: p.fimDoTurno() };
}
const ate = (r, g) => { while (!r.done && !/Long Night/.test(r.value.texto)) r = g.next(0); return r; };
test('mão vazia e 2 cartas no deck: com a Long Night, a mão fica completa', () => {
  const { p, H, g } = fim(17); let r = ate(g.next(), g); assert.match(r.value.texto, /\(3\)/); assert.equal(H.mao.length, 2); r = g.next(0); while (!r.done && p.H.mao.length < 5) r = g.next(0);
  assert.equal(H.mao.length, 5); assert.ok(H.tatica.virada); assert.equal(H.deck.length, 0); assert.equal(H.descarte.length, 3);
});
test('dizer não guarda a Tactic; sem precisar, já usada, sem descarte ou nas regras antigas, não pergunta', () => {
  const a = fim(17), r = ate(a.g.next(), a.g); a.g.next(1); assert.ok(!r.done); assert.equal(a.H.mao.length, 2); assert.ok(!a.H.tatica.virada);
  for (const [v, o] of [[16, {}], [17, { deck: 9 }], [17, { deck: 5 }], [17, { virada: true }], [17, { descarte: 0 }], [17, { tatica: 'from_the_dusk' }]]) { const { H, g } = fim(v, o); assert.ok(ate(g.next(), g).done, JSON.stringify([v, o])); assert.equal(H.mao.length, Math.min(5, o.deck ?? 2)); }
});
test('também quando uma carta manda comprar', () => {
  const { p, H } = fim(17, { deck: 1 }), g = p.fazer([{ do: 'draw_cards', amount: 3 }], {}), r = g.next(); assert.match(r.value.texto, /\(2\)/); let x = g.next(0); while (!x.done) x = g.next(0); assert.equal(H.mao.length, 3); assert.equal(H.deck.length, 1);
});
test('Emboscada: a muralha conta no caminho até onde o herói chega, e o diário explica', () => {
  const p = fim(17).p, J = p.J; J.mapa = {}; for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) J.mapa[`${q},${r}`] = { terreno: 'plains', local: null, inimigos: [], tile: 'x' };
  J.emboscada = true; J.mapa['0,0'].inimigos = [{ id: 1, key: 'inimigo:prowlers', cor: 'green', visivel: true, emboscada: true }]; J.mapa['0,0'].solto = true;
  const de = '-2,0', para = '-1,-1', w = (...l) => { J.muros = l.map(x => [...x].sort().join('|')); }; // para o destino, os caminhos passam por -1,0 e 0,-1
  w([de, '-1,0']); assert.deepEqual(p.provoca(de, para), ['0,0']); w([para, '-1,0'], [para, '0,-1']); assert.deepEqual(p.provoca(de, para), []); w(['0,0', '-1,0'], [para, '0,-1']); assert.deepEqual(p.provoca(de, para), []);
  w([de, '-1,0']); p.H.pos = de; const g = p.entra(para); while (!g.next(0).done); assert.ok(p.log.some(t => /^Emboscada: Prowlers/.test(t)));
});
test('regras 17: robôs com Long Night jogam até o fim, e as mesmas respostas refazem a mesma partida', () => {
  let usou = 0; const o = Partida.prototype.compraMais; Partida.prototype.compraMais = function* (n) { const antes = this.H.tatica?.virada; yield* o.call(this, n); if (!antes && this.H.tatica?.virada) usou++; };
  try { for (const [i, [cenario, herois]] of [['solo_conquest', ['goldyx']], ['hidden_valley', ['krang']], ['full_conquest', ['arythea', 'norowas']], ['solo_blitz', ['tovak']]].entries()) for (let n = 1; n <= 5; n++) {
    const p = new Partida(dados, { cenario, herois, semente: n * 41 + i, v: 17, extras: [...PACOTES] }); robo(p, n * 6151 + i, 20000); assert.ok(p.fim); assert.deepEqual(new Partida(dados, p.config, p.salvar().respostas).fim, p.fim);
  } } finally { Partida.prototype.compraMais = o; } assert.ok(usou > 0, 'nenhum robô usou');
});
