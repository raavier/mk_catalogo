// Regras que só existem com mais de um jogador.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { vizinhos } from '../motor/mapa.js?v=10'; import { dados } from './dados.js';
const GLADE = '3,-2', VILA = '4,-2';
const textos = p => p.pedido.opcoes.map(o => o.texto), tem = (p, re) => textos(p).some(t => re.test(t));
function faz(p, ...res) { for (const re of res) { const i = textos(p).findIndex(t => re.test(t)); assert.ok(i >= 0, `não achei ${re} em: ${p.pedido.texto} → ${textos(p).join(' | ')}`); p.responder(i); } return p; }
/** Partida de 2 já no primeiro turno; `A` é quem joga agora, `B` é o outro. */
function duo(cfg = {}) { const p = new Partida(dados, { v: 9, semente: 4, herois: ['goldyx', 'tovak'], cenario: 'full_conquest', ...cfg }); while (/Tactic/.test(p.pedido.texto)) p.responder(0); const A = p.H, B = p.outros[0]; A.mao = []; B.mao = []; return { p, A, B }; }
const mao = (p, H, l) => { H.mao = l.map(x => p.nova(x)); };
function passa(p) { const q = p.pedido.quem; for (let n = 0; p.pedido && p.pedido.quem === q && n < 20; n++) { const i = textos(p).findIndex(t => /^Terminar|^Pronto|^Não/.test(t)); p.responder(Math.max(0, i)); } }

test('a ordem do Round segue o número da Tactic, e cada um responde pelo seu herói', () => {
  const p = new Partida(dados, { v: 9, semente: 4, herois: ['goldyx', 'tovak'], cenario: 'full_conquest' }); const um = p.pedido.quem; faz(p, /^4\./); assert.notEqual(p.pedido.quem, um); assert.ok(!tem(p, /^4\./), 'a Tactic já saiu'); faz(p, /^1\./); assert.notEqual(p.pedido.quem, um, 'quem ficou com a 1 começa'); assert.equal(p.J.dummy, null); assert.equal(p.J.fonte.length, 4); assert.equal(p.J.ofertaUnits.filter(x => p.def(x).type === 'unit').length, 4); });
test('no cooperativo o Dummy pega Tactic antes de todos', () => { const p = new Partida(dados, { v: 9, semente: 4, herois: ['goldyx', 'tovak'], cenario: 'full_cooperation' }); assert.ok(p.J.dummy.tatica); assert.equal(p.pedido.opcoes.length, 5); assert.equal(Object.keys(p.J.tiles).length, 4, 'mapa aberto começa com 3 tiles vizinhos'); });
test('a vez passou sem revelar nada: dá para voltar até o outro jogar', () => {
  const p = new Partida(dados, { v: 9, semente: 4, herois: ['goldyx', 'tovak'], cenario: 'full_conquest' }), q = p.pedido.quem; faz(p, /^6\./); assert.notEqual(p.pedido.quem, q); assert.equal(p.podeDesfazer(1 - q), false, 'ninguém desfaz a jogada do outro');
  assert.equal(p.desfazer(q), true); assert.equal(p.pedido.quem, q); faz(p, /^6\./, /^5\./); assert.equal(p.podeDesfazer(q), false, 'o outro já jogou'); });
test('fim de turno que compra cartas não volta', () => {
  const p = new Partida(dados, { v: 9, semente: 4, herois: ['goldyx', 'tovak'], cenario: 'full_conquest' }); faz(p, /^6\./, /^1\./); const eu = p.pedido.quem, H = p.H, n = H.deck.length; faz(p, /de lado: Move/); assert.equal(p.podeDesfazer(eu), true); faz(p, /^Terminar sem/);
  while (p.pedido.quem === eu) faz(p, /^Terminar o turno|^Pronto|^Não/); assert.ok(H.deck.length < n, 'comprou'); assert.equal(p.podeDesfazer(eu), false); });
test('espaço de outro herói: dá para passar, não para agir nem para ficar', () => {
  const { p, A, B } = duo(); B.pos = VILA; A.pos = VILA; assert.equal(p.podeInteragir(), false); assert.equal(p.seguro(VILA), false); B.pos = '0,0'; assert.equal(p.seguro(VILA), true); A.pos = '0,0'; assert.equal(p.seguro('0,0'), true, 'no portal cabem todos'); });
test('keep de outro jogador é assaltado; no cooperativo é seguro', () => {
  const { p, A, B } = duo(); p.J.mapa[VILA] = { terreno: 'plains', local: 'keep', inimigos: [], escudo: true, dono: p.J.herois.indexOf(B) }; assert.equal(p.fortificado(VILA), true); assert.equal(p.seguro(VILA), false); A.pos = GLADE; B.pos = '0,0';
  assert.equal(p.como(A, () => p.limiteMao()), 5); assert.equal(p.como(Object.assign(B, { pos: GLADE }), () => p.limiteMao()), 6); p.J.coop = true; assert.equal(p.fortificado(VILA), false); assert.equal(p.podeInteragir(), false); A.pos = VILA; assert.equal(p.podeInteragir(), true); });
test('city: o líder tem mais Shields, e no empate quem pôs o primeiro', () => {
  const { p, A } = duo(), a = p.J.herois.indexOf(A), b = 1 - a, h = { terreno: 'plains', local: 'city', cores: ['red'], inimigos: [], escudo: true, fichas: [b, a, a, b] }; p.J.mapa[VILA] = h; A.pos = GLADE; assert.equal(p.lider(h), b); assert.equal(p.limiteMao(), 6); h.fichas.push(a); assert.equal(p.lider(h), a); assert.equal(p.limiteMao(), 7); });
test('mapa aberto tem no máximo 5 colunas, e tile marrom não vai na costa', () => {
  const p = new Partida(dados, { v: 9, semente: 4, herois: ['goldyx', 'tovak'], cenario: 'full_cooperation' }), J = p.J; for (const [a, b] of [[0, 2], [2, -2], [1, 1], [2, -1], [2, 0], [1, 2]]) J.tiles[`${a},${b}`] = 'x';
  const v = p.lugares('green', 2), m = p.lugares('brown', 2); assert.ok(v.length); assert.ok(v.every(([a, b]) => b >= -2 && b <= 2 && a >= 0 && a + b >= 0)); assert.ok(m.every(([a, b]) => a > 0 && a + b > 0)); });
function assalto(resposta) {
  const { p, A, B } = duo({ cenario: 'full_cooperation' }), c = VILA, [x, y] = vizinhos(c); for (const q of vizinhos(c)) p.J.mapa[q] = { terreno: 'plains', local: null, inimigos: [] };
  p.J.mapa[c] = { terreno: 'plains', local: 'city', cores: ['white'], level: 1, fichas: [], inimigos: ['diggers', 'prowlers'].map((k, i) => ({ id: 900 + i, key: `inimigo:${k}`, cor: 'green', visivel: true })) };
  A.pos = x; B.pos = y; mao(p, A, ['march', 'march']); mao(p, B, ['march', 'march']); p.J.anunciado = null; p.T.move = 2; return { p, A, B, c, resposta };
}
test('assalto conjunto: o convidado decide, luta com a parte dele e perde o próximo turno', () => {
  const { p, A, B, c } = assalto(); assert.deepEqual(p.podeConjunto(), [c]); const g = p.conjunto(c); let r = g.next(); assert.match(r.value.texto, /Quantos ficam/); assert.equal(r.value.quem, p.J.herois.indexOf(A)); r = g.next(0);
  assert.equal(r.value.quem, p.J.herois.indexOf(B)); assert.match(r.value.texto, /propõe um assalto conjunto/); r = g.next(0); assert.equal(B.ordemVirada, true); assert.equal(r.value.quem, p.J.herois.indexOf(A)); assert.match(r.value.texto, /entrar na city custa 2/);
  for (let n = 0; n < 200 && !r.done; n++) { const o = r.value.opcoes, i = o.findIndex(x => /Entrar na city|^March$/.test(x.texto)), f = o.findIndex(x => x.fim || /Não|Pronto/.test(x.texto)); if (p.C) assert.equal(p.C.inimigos.length, 1); r = g.next(i >= 0 && !p.C ? i : Math.max(0, f)); }
  assert.equal(r.done, true); assert.equal(A.reputation, -1); assert.equal(B.reputation, -1); assert.notEqual(A.pos, c); assert.notEqual(B.pos, c); assert.equal(p.J.mapa[c].inimigos.length, 2); });
test('assalto conjunto recusado: nada acontece', () => { const { p, B, c } = assalto(), g = p.conjunto(c); g.next(); g.next(0); const r = g.next(1); assert.equal(r.done, true); assert.equal(r.value, false); assert.equal(B.ordemVirada, false); assert.equal(p.T.agiu, false); });
test('Skills de disputa: Prayer of Weather encarece, Source Freeze tira o dado, Mana Exploit fere', () => {
  const { p, A, B } = duo(); A.pos = GLADE; const antes = p.custo(VILA), põe = (key, x = {}) => { B.skills = [{ key, centro: true, ...x }]; }; põe('prayer_of_weather'); assert.equal(p.custo(VILA), antes + 1); põe('source_freeze'); p.abreTurno(); assert.equal(p.T.dados, 0);
  põe('mana_exploit', { marca: 'red' }); p.T = p.novoTurno(); const w = () => A.mao.filter(x => x.key === 'wound').length, n = w(); [...p.usouMana('red')]; assert.equal(w(), n); [...p.usouMana('blue')]; [...p.usouMana('blue')]; assert.equal(w(), n + 1, 'uma vez por cor'); [...p.usouMana('white')]; assert.equal(w(), n + 2); });
test('token cooperativo no centro pode ser usado pelo outro jogador', () => { const { p, A, B } = duo({ cenario: 'full_cooperation' }); const s = { key: 'calming_the_weather', devolver: p.def('calming_the_weather').modes[0].effects.find(e => e.do === 'return_token') }; B.skills = [s]; const o = p.jogadas().find(o => /Calming/.test(o.texto)); assert.ok(o); [...o.exec.call(p)]; assert.equal(s.virada, true); assert.equal(p.T.custos.length, 1); assert.ok(A); });
test('Mind Read faz o outro escolher o descarte; Mind Steal fica com a carta', () => {
  const { p, A, B } = duo(); mao(p, B, ['rage', 'determination', 'determination']); mao(p, A, []); const g = p.fazer([{ do: 'others_discard_chosen' }], { cor: 'blue' }); let r = g.next(); assert.equal(r.value.quem, p.J.herois.indexOf(B)); r = g.next(0); assert.equal(r.done, true); assert.equal(B.mao.length, 2); assert.equal(p.H, A);
  const s = p.fazer([{ do: 'steal_discarded_action' }], {}); s.next(); s.next(0); assert.deepEqual(A.mao.map(x => x.key), ['determination']); });
test('Blitz: começa com Fame 1 e Reputation +2, e cruzar a linha dá +1', () => { const { p, A } = duo({ cenario: 'blitz_conquest' }); assert.equal(A.fame, 1); assert.equal(A.reputation, 2); assert.equal(p.J.fonte.length, 5); p.fama(2); assert.equal(A.fame, 4); });
test('pontuação da disputa: títulos, empate e vitória dividida', () => {
  const { p, A, B } = duo(); for (const h of [A, B]) { h.deck = []; h.mao = []; h.descarte = []; h.jogo = []; } p.termina(); assert.equal(p.fim.vencedores.length, 2); assert.ok(!p.fim.placar[0].pontos.some(x => /Título/.test(x[0])), 'sem nada, não há título');
  A.deck = [p.nova('fireball')]; B.descarte = [p.nova('wound')]; p.termina(); const a = p.fim.placar[p.J.herois.indexOf(A)], b = p.fim.placar[p.J.herois.indexOf(B)]; assert.equal(a.total, 5); assert.equal(b.total, -5); assert.deepEqual(p.fim.vencedores, [a.heroi]); });
test('pontuação cooperativa: menor Fame e o melhor de cada categoria', () => { const { p, A, B } = duo({ cenario: 'full_cooperation' }); for (const h of [A, B]) { h.deck = []; h.mao = []; } A.fame = 10; B.fame = 4; A.deck = [p.nova('fireball')]; p.termina(); const v = Object.fromEntries(p.fim.pontos); assert.equal(v.Fame, 4); assert.equal(v['Greatest Knowledge'], 2); });
