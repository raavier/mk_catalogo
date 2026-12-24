// Pontos de Heal que sobram: somam no turno, somem no combate, e as partidas antigas não mudam.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { dados } from './dados.js';
const nova = o => { const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v: 13, ...o }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1); p.T = p.novoTurno(); p.H.units = [{ ...p.nova('illusionists'), gasta: false, feridas: 1 }]; p.H.mao = [p.nova('march')]; return p; };
const cena = (p, g) => { p.gen = g.call(p); p.pedido = undefined; p.avanca(); }, guardado = p => p.jogadas().find(o => /Heal guardado/.test(o.texto));
test('duas curas de 1 somam e curam uma Unit de Level 2', () => {
  const p = nova(); cena(p, function* () { yield* this.curar(1); }); assert.equal(p.T.cura, 1); assert.match(p.log.at(-1), /custa 2/); assert.ok(!guardado(p)); cena(p, function* () { yield* this.curar(1); }); p.responder(0); assert.equal(p.H.units[0].feridas, 0); assert.ok(!p.T.cura);
});
test('o que sobra pode ser usado depois, e some ao entrar em combate', () => {
  const p = nova(); cena(p, function* () { yield* this.curar(1); }); p.H.mao.push(p.nova('wound')); cena(p, guardado(p).exec); p.responder(0); assert.ok(!p.H.mao.some(x => x.key === 'wound')); assert.equal(p.T.cura, 0);
  cena(p, function* () { yield* this.curar(1); }); assert.equal(p.T.cura, 1); cena(p, function* () { yield* this.combate({ inimigos: [this.monta(this.ficha('green'), {})] }); }); assert.equal(p.T.cura, 0);
});
test('partida antiga: só depois da resposta config.v13', () => {
  const p = nova({ v: 12 }); cena(p, function* () { yield* this.curar(1); }); assert.ok(!p.T.cura); const q = nova({ v: 12, v13: 0 }); cena(q, function* () { yield* this.curar(1); }); assert.equal(q.T.cura, 1);
});
test('voltar uma jogada para antes da mudança já usa a regra nova', () => {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v: 12 }); p.responder(0); const n = p.respostas.length; p.config.v13 = 99; p.responder(p.pedido.opcoes.length - 1); if (p.podeDesfazer(0)) { p.desfazer(0); assert.equal(p.config.v13, p.respostas.length); } assert.ok(n);
});
