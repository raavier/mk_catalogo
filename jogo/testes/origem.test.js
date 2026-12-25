import test from 'node:test';
import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js';
import { dados } from './dados.js';
import { robo } from './joga.js';

test('as perguntas dizem de que peça vêm, e a origem some quando a jogada acaba', () => {
  let com = 0, sem = 0; const tipos = new Set();
  for (let s = 0; s < 6; s++) {
    const cfg = { cenario: 'solo_conquest', herois: ['goldyx'], semente: 40 + s, v: 14, treino: true }, a = new Partida(dados, cfg), p = new Partida(dados, cfg); robo(a, s + 1, 4000);
    for (const r of a.respostas) {
      const { fonte, texto, opcoes } = p.pedido;
      if (fonte) { com++; const d = p.def(fonte); assert.ok(d?.name, `${fonte}: ${texto}`); tipos.add(d.type); } else sem++;
      if (opcoes.some(o => o.fim) || opcoes.some(o => ['mover', 'explorar'].includes(o.tipo))) assert.equal(fonte, null, `${fonte} ficou para trás em "${texto}"`);
      p.responder(r);
    }
  }
  assert.ok(com > 30 && sem > 30, `${com} com origem, ${sem} sem`); assert.ok(tipos.has('basic_action') || tipos.size > 1, [...tipos].join());
});

test('voltar uma jogada no meio de uma carta não deixa origem antiga', () => {
  const cfg = { cenario: 'solo_conquest', herois: ['goldyx'], semente: 41, v: 14, treino: true }, a = new Partida(dados, cfg), p = new Partida(dados, cfg); robo(a, 2, 4000); let vistas = 0;
  for (const [n, r] of a.respostas.entries()) { if (n && p.pedido.fonte && vistas++ < 5) { const b = new Partida(dados, cfg, a.respostas.slice(0, n)), de = b.pedido.fonte; b.reinicia(b.respostas.slice(0, n - 1)); assert.equal(b.pedido.fonte, new Partida(dados, cfg, a.respostas.slice(0, n - 1)).pedido.fonte); b.responder(a.respostas[n - 1]); assert.equal(b.pedido.fonte, de); } p.responder(r); }
  assert.ok(vistas);
});
