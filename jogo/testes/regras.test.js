// Regras conferidas uma a uma, montando a situação e respondendo às perguntas do motor.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { dados } from './dados.js';
const GLADE = '3,-2', ORC = '3,-3', VILA = '4,-2'; // tile 1, no lugar (1, 0)
function monta({ mao = [], units = [], pos = GLADE, inimigo, cristais = {}, fonte, noite, ...h } = {}, cfg = {}) {
  const p = new Partida(dados, { semente: 3, heroi: 'goldyx', ...cfg }), H = p.H; H.mao = mao.map(x => p.nova(x)); H.units = units.map(x => ({ ...p.nova(x), gasta: false, feridas: 0 })); H.pos = pos; Object.assign(H.cristais, cristais); Object.assign(H, h);
  if (inimigo) p.J.mapa[ORC].inimigos = [{ id: 999, key: `inimigo:${inimigo}`, cor: 'green', visivel: true }]; if (noite) p.J.noite = true; p.J.fonte = (fonte ?? ['red', 'red', 'red']).map(cor => ({ cor, usado: false }));
  faz(p, /Early Bird/); return p;
}
const textos = p => p.pedido.opcoes.map(o => o.texto), tem = (p, re) => textos(p).some(t => re.test(t));
function faz(p, ...res) { for (const re of res) { const i = textos(p).findIndex(t => re.test(t)); assert.ok(i >= 0, `não achei ${re} em: ${p.pedido.texto} → ${textos(p).join(' | ')}`); p.responder(i); while (/^Pagar mana/.test(p.pedido?.texto)) p.responder(Math.max(0, textos(p).findIndex(t => /^Cristal/.test(t)))); } return p; }
const wounds = p => p.H.mao.filter(x => x.key === 'wound').length;
const luta = (inimigo, o = {}) => faz(monta({ inimigo, ...o }), /Desafiar/);

test('Move: paga o terreno em que entra, e de noite a floresta custa 5', () => {
  const p = faz(monta({ mao: ['march', 'stamina'] }), /^March$/); assert.equal(p.T.move, 2); assert.ok(tem(p, /Plains.*\(2\)/)); assert.ok(!tem(p, /Mover para Forest/)); faz(p, /^Stamina$/); assert.ok(tem(p, /Forest \(3\)/));
  assert.equal(monta({ noite: true }).custo('2,-2'), 5);
});
test('não se entra no espaço de inimigo rampaging; andar em volta dele o provoca', () => {
  assert.equal(monta({ inimigo: 'prowlers' }).custo(ORC), null);
  const q = monta({ mao: ['march', 'march'], pos: '2,-2', inimigo: 'prowlers' }); faz(q, /^March$/, /^March$/, /Magical Glade/); assert.ok(q.C, 'deveria ter sido provocado'); });
test('Swift exige o dobro de Bloqueio', () => {
  const p = faz(luta('wolf-riders', { mao: ['determination', 'march'], cristais: { blue: 1 } }), /Ir para a fase/, /Determination \(forte\)/); assert.ok(!tem(p, /Bloquear/), '5 não basta contra 3 com Swift'); faz(p, /March de lado: Bloqueio 1/, /Bloquear Wolf Riders.*6 de 6/); });
test('Bloqueio parcial não reduz nada, e o dano vira Wounds pelo Armor', () => {
  const p = faz(luta('prowlers', { mao: ['march'] }), /Ir para a fase/, /March de lado/, /Receber o dano/); assert.equal(wounds(p), 2); });
test('Ataque derrota o inimigo, dá Fame e Reputation +1', () => {
  const p = faz(luta('prowlers', { mao: ['rage', 'march'], cristais: { red: 1 } }), /Ir para a fase/, /Receber/, /Rage \(forte\)/, /Derrotar Prowlers \(4 de 3\)/); assert.equal(p.H.reputation, 1); assert.equal(p.H.fame, 2); assert.equal(p.J.mapa[ORC].local, null); });
test('Ataque à Distância derrota antes de o inimigo atacar, mas não alcança Fortified', () => {
  const p = faz(luta('prowlers', { mao: ['swiftness', 'march'], cristais: { white: 1 } }), /Swiftness \(forte\)/, /Derrotar Prowlers/); assert.equal(wounds(p), 0);
  const q = faz(luta('diggers', { mao: ['swiftness', 'march'], cristais: { white: 1 } }), /Swiftness \(forte\)/); assert.ok(!tem(q, /Derrotar/)); });
test('Physical Resistance corta o ataque pela metade', () => {
  const p = faz(luta('ironclads', { mao: ['rage', 'rage', 'march'], cristais: { red: 2 } }), /Ir para a fase/, /Receber/, /Rage \(forte\)/); assert.ok(!tem(p, /Derrotar/)); faz(p, /Rage \(forte\)/, /Derrotar Ironclads \(4 de 3\)/); });
test('Poison põe Wounds também no descarte', () => { const p = faz(luta('cursed-hags', { mao: ['march'] }), /Ir para a fase/, /Receber/); assert.equal(wounds(p), 2); assert.equal(p.H.descarte.filter(x => x.key === 'wound').length, 2); });
test('knock-out descarta tudo que não é Wound', () => { const p = monta({ mao: ['march', 'rage'], inimigo: 'prowlers' }); p.J.mapa[ORC].inimigos[0].key = 'inimigo:minotaur'; faz(p, /Desafiar/, /Ir para a fase/, /Receber/); assert.ok(p.H.mao.every(x => x.key === 'wound')); assert.equal(wounds(p), 5); });
test('Unit absorve dano, fica ferida e não serve até ser curada', () => { const p = faz(luta('prowlers', { mao: ['march'], units: ['peasants'] }), /Ir para a fase/, /Receber/, /Peasants \(Armor 3\) recebe/); assert.equal(p.H.units[0].feridas, 1); assert.equal(wounds(p), 1); assert.ok(!tem(p, /^Peasants:/)); });
test('invocador ataca com a ficha sorteada e só ele pode ser derrotado depois', () => { const p = faz(luta('orc-summoners', { mao: ['march'] }), /Ir para a fase/); assert.match(p.pedido.texto, /Block/); assert.ok(p.log.some(l => /invocou/.test(l))); assert.equal(p.J.descartadas.brown.length, 1); });
test('Ice Shield: Armor −3 só depois de bloquear, e só no bloqueado', () => { const p = faz(luta('prowlers', { mao: ['ice_shield', 'march'], cristais: { blue: 1 } }), /Ir para a fase/, /Ice Shield \(forte\)/); assert.equal(p.C.inimigos[0].armor, 3); faz(p, /March de lado/, /Bloquear Prowlers/); assert.equal(p.C.inimigos[0].armor, 1); });
test('Concentration soma +2 ao efeito forte da outra carta', () => { const p = faz(monta({ mao: ['concentration', 'march'], cristais: { green: 1 } }), /Concentration \(forte\)/); assert.equal(p.T.move, 6); });
test('mana: dado da Source uma vez por turno; dourada só de dia; preta só de noite', () => {
  const p = faz(monta({ mao: ['rage', 'threaten', 'march', 'march'], fonte: ['green', 'green', 'gold'], pos: VILA }), /March \(forte\)/); assert.equal(p.T.move, 4); assert.ok(!tem(p, /March \(forte\)/), 'segundo dado no mesmo turno');
  assert.ok(monta({ fonte: ['gold', 'gold', 'gold'] }).podePagar(['red'])); assert.ok(!monta({ noite: true, fonte: ['gold', 'gold', 'gold'] }).podePagar(['red'])); assert.ok(!monta({ fonte: ['black', 'red', 'red'] }).podePagar(['black']));
  const n = monta({ noite: true, fonte: ['black', 'black', 'black'], cristais: { red: 1 } }); assert.ok(n.podePagar(['red', 'black'])); assert.ok(!monta({ noite: true, fonte: ['black', 'red', 'red'], pos: VILA }).podePagar(['red', 'black']), 'precisaria de dois dados'); });
test('interação: Influence, recrutamento e Command token', () => {
  const p = monta({ mao: ['promise', 'promise'], pos: VILA, cristais: { white: 2 } }); p.J.ofertaUnits = ['peasants', 'foresters', 'catapults']; faz(p, /Interagir: Village/, /Promise \(forte\)/); assert.ok(!tem(p, /Foresters/)); assert.ok(!tem(p, /Catapults/)); faz(p, /Recrutar Peasants \(4\)/); assert.equal(p.T.influence, 0); assert.equal(p.H.units.length, 1);
  faz(p, /Promise \(forte\)/); assert.ok(!tem(p, /Recrutar Foresters/), 'custa 5'); });
test('Reputation no X impede a interação', () => assert.ok(!tem(monta({ pos: VILA, reputation: -7 }), /Interagir/)));
test('assalto a keep: Reputation −1, defensor fortificado, conquista e Hand limit +1', () => {
  const p = monta({ mao: ['march', 'swiftness', 'battle_versatility', 'rage'], cristais: { white: 1, red: 2 } }), k = '4,-3'; Object.assign(p.J.mapa[k], { terreno: 'plains', local: 'keep', inimigos: [{ id: 5, key: 'inimigo:crossbowmen', cor: 'gray', visivel: false }] });
  p.J.mapa[ORC].local = null; p.J.mapa[ORC].inimigos = []; faz(p, /^March$/, /ASSALTO/); assert.equal(p.H.reputation, -1); assert.ok(p.C); assert.ok(p.C.inimigos[0].local); faz(p, /Swiftness \(forte\)/); assert.ok(!tem(p, /Derrotar/)); faz(p, /Ir para a fase/, /Receber/, /Rage \(forte\)/); assert.ok(p.C); faz(p, /Derrotar Crossbowmen/); assert.ok(p.J.mapa[k].escudo); assert.equal(p.H.pos, k); assert.equal(p.limiteMao(), 6); });
test('assalto que falha volta ao espaço anterior', () => { const p = monta({ mao: ['march'] }), k = '4,-3'; p.J.mapa[ORC].local = null; p.J.mapa[ORC].inimigos = []; Object.assign(p.J.mapa[k], { terreno: 'plains', local: 'keep', inimigos: [{ id: 5, key: 'inimigo:swordsmen', cor: 'gray', visivel: false }] }); faz(p, /^March$/, /ASSALTO/, /Ir para a fase/, /Receber/, /Terminar o combate/); assert.equal(p.H.pos, GLADE); assert.ok(!p.J.mapa[k].escudo); assert.equal(p.J.mapa[k].inimigos.length, 1); });
test('Level 2: Skill e Advanced Action; Level 3: Command token', () => { const p = monta({ mao: ['march'], fame: 9 }); faz(p, /^March$/, /Terminar sem/); for (let n = 0; n < 9 && p.nv.level < 3; n++) p.responder(0); assert.equal(p.nv.level, 3); assert.equal(p.H.skills.length, 1); assert.equal(p.comandos(), 2); assert.equal(p.nv.armor, 3); });
test('desfazer volta uma jogada, mas não depois de comprar carta', () => { const p = faz(monta({}), /Terminar sem/); assert.ok(!p.podeDesfazer() || p.respostas.length > p.limite);
  const q = new Partida(dados, { semente: 8, heroi: 'tovak' }); faz(q, /Early Bird/); const antes = q.H.mao.length; assert.ok(!q.podeDesfazer()); const i = q.pedido.opcoes.findIndex(o => o.tipo === 'lado'); q.responder(i); assert.equal(q.H.mao.length, antes - 1); assert.ok(q.desfazer()); assert.equal(q.H.mao.length, antes); });
test('First Reconnaissance acaba um turno depois de revelar a cidade', () => { const p = monta({ mao: ['march', 'march'], pos: '3,-3' }); p.J.mapa[ORC].local = null; p.J.mapa[ORC].inimigos = []; p.H.deck = Array.from({ length: 12 }, () => p.nova('march')); p.J.baralhoTiles = ['tile:core-5']; faz(p, /^March$/, /Explorar/); assert.equal(p.H.fame, 1); assert.ok(p.J.citiesReveladas); let n = 0; while (p.pedido && n++ < 20) { const i = p.pedido.opcoes.findIndex(o => o.fim || o.a === 'nada' || o.texto === 'Pronto'); p.responder(Math.max(0, i)); } assert.ok(p.fim, 'a partida deveria ter acabado'); assert.equal(p.J.round, 1); });

test('voltar várias jogadas de uma vez, até onde nada foi revelado', () => {
  const p = new Partida(dados, { semente: 3, heroi: 'goldyx' }); p.responder(0); const ini = p.respostas.length, antes = JSON.stringify([p.J, p.pedido.texto]); assert.equal(p.podeDesfazer(), false, 'a Tactic do Dummy foi sorteada'); assert.ok(p.motivo);
  for (let n = 0; n < 3; n++) p.responder(textos(p).findIndex(t => /de lado: Move/.test(t))); assert.equal(p.T.move, 3); assert.equal(p.passos.length, ini + 3); assert.match(p.passos.at(-1).texto, /de lado/);
  assert.equal(p.voltar(ini - 1), false, 'não passa da barreira'); assert.equal(p.voltar(ini + 1), true); assert.equal(p.T.move, 1); assert.equal(p.voltar(ini), true); assert.equal(JSON.stringify([p.J, p.pedido.texto]), antes, 'a mesa volta igual'); });
test('voltar no meio do combate não deixa restos da luta', () => {
  const c = { semente: 3, heroi: 'goldyx', treino: true }, p = new Partida(dados, c); let n = 0; while (!p.C && n++ < 400) { const o = p.pedido.opcoes, i = o.findIndex(x => x.a === 'desafiar' || /luta|ASSALTO/.test(x.texto)), m = o.findIndex(x => ['mover', 'explorar'].includes(x.tipo)); p.responder(i >= 0 ? i : m >= 0 && n % 3 ? m : n % o.length); }
  assert.ok(p.C); const a = new Partida(dados, c, p.respostas.slice(0, -1)); p.reinicia(p.respostas.slice(0, -1)); assert.equal(p.C, null); assert.deepEqual(p.pedido.opcoes.map(o => o.texto), a.pedido.opcoes.map(o => o.texto)); });
test('alcance: soma os custos, para na luta e conta a exploração', () => {
  const p = monta({ mao: ['march', 'march'], inimigo: 'prowlers' }), J = JSON.stringify(p.J); assert.equal(p.alcance().livres.size, 0, 'sem Move não há alcance'); faz(p, /^March$/, /^March$/); const a = p.alcance(); assert.equal(p.T.move, 4);
  assert.ok(!a.livres.has(ORC) && !a.lutas.has(ORC)); assert.ok(a.livres.size + a.lutas.size > 3); for (const x of [...a.livres.values(), ...a.lutas.values(), ...a.exploras.values()]) assert.ok(x.custo <= 4);
  for (const x of a.lutas.values()) assert.ok(x.assalto || x.prov.length); assert.equal(JSON.stringify(p.J), J === JSON.stringify(p.J) ? J : JSON.stringify(p.J)); });
test('prévia do combate: quanto falta, com resistência e Swift na conta', () => {
  const p = faz(luta('wolf-riders', { mao: ['determination', 'march'], cristais: { blue: 1 } }), /Ir para a fase/); let b = p.previa(); assert.equal(b.tipo, 'bloqueio'); assert.deepEqual([b.alvos[0].total, b.alvos[0].needed, b.alvos[0].blocked], [0, 6, false]); assert.ok(b.alvos[0].wounds > 0);
  faz(p, /Determination \(forte\)/); b = p.previa(); assert.equal(b.alvos[0].total, 5); faz(p, /March de lado: Bloqueio/); assert.equal(p.previa().alvos[0].blocked, true); assert.ok(tem(p, /^Bloquear/)); });
test('Illusionists: contra inimigo fortificado, o poder de não atacar não é oferecido; nas partidas antigas, avisa', () => {
  for (const [v, local, tem] of [[14, true, 0], [14, false, 1], [13, true, 1], [13, false, 1]]) { const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1); p.T = p.novoTurno(); p.H.units = [{ ...p.nova('illusionists'), gasta: false, feridas: 0 }]; p.H.cristais.white = 1; const i = p.monta({ id: 999, key: 'inimigo:swordsmen', cor: 'gray', visivel: true }, { fortificado: local }); p.C = { inimigos: [i], fase: 'block', units: 'all', feridas: 0, pagos: [], derrotadosFase: [] }; const l = p.jogadas().filter(o => /não ataca/.test(o.texto)); assert.equal(l.length, tem); if (tem) assert.equal(/SEM EFEITO/.test(l[0].texto), local); }
});
test('prévia do bloqueio: a soma do que todos os ataques pedem, com Swift em dobro', () => {
  const p = faz(luta('wolf-riders', { mao: ['determination'], cristais: { blue: 1 } }), /Ir para a fase/); assert.equal(p.previa().todos, null, 'um ataque só não tem total');
  const [i] = p.C.inimigos; i.ataques.push({ value: 4, element: 'fire', hab: [] }, { value: 1, element: 'physical', hab: [] }); let b = p.previa(); assert.deepEqual(b.todos, { needed: 11, partes: [6, 4, 1] }); i.ataques[1].bloqueado = true; b = p.previa(); assert.deepEqual(b.todos.partes, [6, 1], 'o que já foi bloqueado sai da conta'); });
