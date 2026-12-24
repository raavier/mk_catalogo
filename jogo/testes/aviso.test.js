// Aviso de último turno: nunca erra num turno que ainda terá outro depois, nem se cala no último.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { avisoFim } from '../motor/aviso.js?v=28'; import { dados } from './dados.js'; import { robo } from './joga.js';
/** Joga com o robô, refaz passo a passo e devolve os turnos em ordem: quem, Round, e os avisos vistos neles. */
const turnos = cfg => {
  const a = new Partida(dados, cfg); robo(a, cfg.semente * 31, 30000); assert.equal(a.pedido, null);
  const conta = { n: 0 }, Q = class extends Partida { *turno() { const n = ++conta.n; lista[n] = { eu: this.eu, round: this.J.round, avisos: [], extra: !!aberto, anunciou: false }; const antes = aberto; aberto = n; const sem = this.J.anunciado; yield* super.turno(); lista[n].anunciou = !sem && this.J.anunciado === `h${lista[n].eu}`; aberto = antes; } }; let aberto = 0; const lista = {};
  const b = new Q(dados, cfg); for (const r of a.respostas) { const w = avisoFim(b, b.pedido.quem); if (aberto && b.pedido.quem === lista[aberto].eu) lista[aberto].avisos.push(w); b.responder(r); } assert.equal(avisoFim(b, 0), null); return Object.values(lista);
};
for (const [nome, cfg] of [['solo', { cenario: 'solo_conquest', herois: ['goldyx'] }], ['competitivo', { cenario: 'full_conquest', herois: ['goldyx', 'tovak', 'arythea'], modo: 'competitive' }], ['cooperativo', { cenario: 'full_cooperation', herois: ['goldyx', 'tovak'], modo: 'coop' }]])
  test(`o aviso bate com o que acontece: ${nome}`, () => {
    let ultimos = 0; for (let s = 1; s <= 6; s++) { const l = turnos({ ...cfg, semente: s, v: 13, treino: s % 2 > 0 });
      l.forEach((t, i) => { if (t.extra || !t.avisos.length) return; const depois = l.slice(i + 1).some(x => x.eu === t.eu && x.round === t.round && !x.extra && x.avisos.length), forte = t.avisos.some(w => w?.nivel === 'ultimo' && !/^Seu último/.test(w.titulo) && !/sua mão acabaram/.test(w.porque[0]));
        if (forte) { ultimos++; assert.ok(!depois, `semente ${s}, turno ${i}: avisou, mas houve outro turno`); } else if (!depois && !t.anunciou && l.slice(i + 1).some(x => x.round > t.round)) assert.ok(t.avisos.some(w => w), `semente ${s}, turno ${i}: último sem aviso nenhum`); }); }
    assert.ok(ultimos > 5, `só ${ultimos} avisos`);
  });
const nova = o => { const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['goldyx'], semente: 5, v: 13, ...o }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1); return p; };
test('cada motivo tem o seu aviso', () => {
  const p = nova(); assert.equal(avisoFim(p, 0), null);
  p.J.dummy.deck = []; assert.match(avisoFim(p, 0).titulo, /só mais um turno/);
  p.H.deck = []; let a = avisoFim(p, 0); assert.equal(a.nivel, 'perto'); assert.equal(a.porque.length, 2); p.H.mao = []; assert.equal(avisoFim(p, 0).nivel, 'ultimo');
  p.J.anunciado = 'dummy'; assert.equal(avisoFim(p, 0).titulo, 'Último turno do Round'); p.J.round = p.J.rounds; assert.equal(avisoFim(p, 0).titulo, 'Último turno da partida');
  p.J.anunciado = null; p.J.finais = new Set([0]); assert.match(avisoFim(p, 0).porque[0], /objetivo/);
});
test('a Long Night ainda pode encher o baralho: não avisa', () => { const p = nova(); p.H.deck = []; p.H.descarte = [p.nova('march')]; p.H.tatica = { key: dados.cartas.find(c => /long.night/.test(c.key)).key, virada: false }; assert.equal(avisoFim(p, 0), null); p.H.tatica.virada = true; assert.ok(avisoFim(p, 0)); });
