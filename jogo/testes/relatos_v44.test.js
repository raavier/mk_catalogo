// Relatos da versão 43: carta sem efeito, nome de inimigo confundido com Unit e recompensa que ora fica, ora volta.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { citadas } from '../citadas.js?v=66'; import { PACOTES } from '../motor/expansoes.js'; import { dados } from './dados.js'; import { robo } from './joga.js';
/** Uma luta contra `inimigos`, na fase `fase`, com estas cartas na mão. */
function luta(v, inimigos, mao, fase = 'ranged') {
  const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(p.pedido.opcoes.length - 1);
  p.T = p.novoTurno(); p.H.units = []; p.H.mao = mao.map(x => p.nova(x)); Object.assign(p.H.cristais, { red: 3, blue: 3, green: 3, white: 3 });
  p.C = { inimigos: inimigos.map((k, i) => p.monta({ id: 990 + i, key: `inimigo:${k}`, cor: 'red', visivel: true }, {})), fase, units: 'all', feridas: 0, pagos: [], derrotadosFase: [] }; return p;
}
const oferece = (p, key) => p.jogadas().some(o => o.tipo === 'carta' && o.carta === key);
test('Chill não é oferecido se todos têm Ice Resistance; nas partidas antigas continua, e a tela avisa', () => {
  for (const [v, tem] of [[14, true], [15, false]]) { const p = luta(v, ['lightning-dragon'], ['chill']); assert.equal(oferece(p, 'chill'), tem, `regras ${v}`); assert.ok(p.semEfeito('chill')); }
  for (const l of [['prowlers'], ['lightning-dragon', 'prowlers']]) { const p = luta(15, l, ['chill']); assert.ok(oferece(p, 'chill')); assert.ok(!p.semEfeito('chill')); }
});
test('Chill para mesmo o ataque de quem pode ser alvo', () => {
  const p = luta(15, ['prowlers'], ['chill']), o = p.jogadas().find(o => o.carta === 'chill'), g = o.exec.call(p); let r = g.next(); while (!r.done) r = g.next(0);
  assert.ok(p.C.inimigos[0].ataques.every(a => a.fora)); assert.equal(p.ataquesAbertos().length, 0);
});
test('carta com Ataque ou Bloqueio próprio continua valendo contra quem resiste à cor', () => { assert.ok(oferece(luta(15, ['lightning-dragon'], ['ice_shield'], 'block'), 'ice_shield')); assert.ok(!luta(15, ['lightning-dragon'], ['march']).semEfeito('march')); });
test('recompensa de Artifact: das regras 15 em diante escolhe-se o que fica', () => {
  for (const [v, count] of [[14, 1], [15, 1], [15, 2]]) {
    const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['norowas'], semente: 5, v }), l = p.J.baralhoArtefatos.slice(0, count + 1), n = p.J.baralhoArtefatos.length, deck = p.H.deck.length, g = p.premio({ item: 'artifact', count });
    const quis = l.slice(0, v === 14 ? 1 : count), feito = []; let r = g.next(); while (!r.done) { const i = r.value.opcoes.findIndex(o => o.carta === quis[feito.length]); feito.push(r.value.opcoes[i]); r = g.next(i); }
    assert.equal(feito.length, quis.length); assert.ok(feito.every(o => (v === 14 ? /^Devolver/ : /^Ficar com/).test(o.faz)));
    const veio = p.H.deck.slice(0, p.H.deck.length - deck).map(x => x.key).sort(), fica = v === 14 ? l.slice(1) : quis; assert.deepEqual(veio, [...fica].sort()); assert.equal(p.J.baralhoArtefatos.length, n - count); assert.ok(l.filter(x => !fica.includes(x)).every(x => p.J.baralhoArtefatos.at(-1) === x));
  }
});
test('citar peças: o nome comprido do inimigo não vira a Unit de nome curto', () => {
  const pares = [['Batedores', 'scouts'], ['Magos de Fogo', 'fire_mages'], ['Fúria', 'rage']], inim = ['Batedores Centauros', 'Magos de Fogo'];
  assert.deepEqual(citadas('Ataque: Batedores Centauros (Armadura 5)', pares, inim), []); assert.deepEqual(citadas('Recrutar Batedores com Fúria', pares, inim), ['scouts', 'rage']); assert.deepEqual(citadas('Batedores Centauros; Batedores: Ataque 2', pares, inim), ['scouts']);
});
test('Tome of All Spells: o descarte diz antes qual Spell lança, e o diário conta o que foi usado', () => {
  const p = luta(15, ['prowlers'], ['tome_of_all_spells', 'rage', 'agility', 'march']); p.J.ofertaSpells = ['fireball', 'wings_of_wind']; const x = p.jogadas().find(o => o.carta === 'tome_of_all_spells'), g = x.exec.call(p), r = g.next().value, i = r.opcoes.findIndex(o => o.carta === 'rage');
  assert.match(r.opcoes[i].nota, /Fireball/); for (const k of ['agility', 'march']) assert.match(r.opcoes.find(o => o.carta === k).nota, /^Nada/); // Wings of Wind não vale em combate
  let f = g.next(i); while (!f.done) f = g.next(0); assert.ok(p.log.some(t => /^Usou da oferta: Fireball/.test(t)));
});
/** Catapulta (fortificada) e Familiares numa fase à distância, com estes Ataques já feitos: [tipo, elemento, valor, carta]. */
function separada(v, inimigos, ataques, fase = 'ranged', alvo = /^Derrotar Fire Catapult \(/) {
  const p = luta(v, inimigos, [], fase), cartas = {}, h = p.faseDeAtaque(fase), janela = p.janela;
  p.janela = function* () { p.janela = janela; p.T.ataque.push(...ataques.map(([kind, element, value, k]) => ({ kind, element, value, c: { carta: cartas[k] ??= p.nova(k) } }))); return null; }; let r = h.next(); // na primeira janela, "joga" estes Ataques
  const toca = re => { const i = r.value.opcoes.findIndex(o => re.test(o.texto)); assert.ok(i >= 0, `${re}: ${r.value.opcoes.map(o => o.texto).join(' / ')}`); r = h.next(i); return r.value; }; toca(alvo); return { p, toca, get pede() { return r.value; } };
}
const caiu = p => p.C.inimigos.filter(i => i.derrotado).map(i => i.nome).sort(), restam = p => p.T.ataque.map(x => x.value), LUTA = [['siege', 'physical', 10, 'horn_of_wrath'], ['ranged', 'fire', 5, 'fireball'], ['ranged', 'physical', 2, 'swiftness']];
test('regras 16: o Ataque que não serve para o fortificado fica para o outro inimigo; nas antigas, some', () => {
  const a = separada(15, ['fire-catapult', 'magic-familiars'], LUTA); assert.deepEqual(restam(a.p), []);
  const b = separada(16, ['fire-catapult', 'magic-familiars'], LUTA); assert.deepEqual(restam(b.p), [5, 2]); b.toca(/^Derrotar Magic Familiars \(7 de 7\)/); assert.deepEqual(caiu(b.p), ['Fire Catapult', 'Magic Familiars']);
});
test('regras 16: escolhe as cartas que entram; o excesso de uma carta se perde', () => {
  const a = separada(16, ['fire-catapult', 'magic-familiars'], LUTA, 'ranged', /^Derrotar Magic Familiars \(/); assert.match(a.pede.texto, /^Quais cartas entram/); assert.ok(a.pede.opcoes.some(o => /^Deixar fora: Horn of Wrath/.test(o.texto)));
  a.toca(/^Deixar fora: Horn of Wrath/); assert.deepEqual(restam(a.p), [10]); a.toca(/^Derrotar Fire Catapult \(10 de 7\)/); assert.deepEqual(restam(a.p), []); assert.equal(caiu(a.p).length, 2);
  const b = separada(16, ['fire-catapult', 'magic-familiars'], LUTA, 'ranged', /^Derrotar Magic Familiars \(/); b.toca(/^Atacar com/); assert.deepEqual(restam(b.p), []);
});
test('regras 16: as partes de uma carta só não se dividem, e sem outro alvo não há pergunta', () => {
  const l = [['melee', 'physical', 8, 'rage'], ['melee', 'fire', 8, 'rage']], a = separada(16, ['prowlers', 'freezers'], l, 'attack', /^Derrotar Prowlers \(/); assert.doesNotMatch(a.pede?.texto ?? '', /^Quais cartas/); assert.deepEqual(restam(a.p), []);
  const b = separada(16, ['prowlers'], [['melee', 'physical', 8, 'rage'], ['melee', 'fire', 8, 'fireball']], 'attack', /^Derrotar Prowlers/); assert.deepEqual(caiu(b.p), ['Prowlers']);
});
test('regras 16: robôs jogam partidas inteiras, e as mesmas respostas refazem a mesma partida', () => {
  for (const [i, [cenario, herois]] of [['solo_conquest', ['goldyx']], ['solo_blitz', ['tovak']], ['full_conquest', ['arythea', 'norowas']], ['life_and_death', ['wolfhawk']], ['solo_conquest', ['krang']], ['volkares_return', ['braevalar']]].entries()) for (let n = 1; n <= 4; n++) {
    const c = { cenario, herois, semente: n * 31 + i, v: 16, extras: [...PACOTES], treino: n % 2 > 0 }, p = new Partida(dados, c); robo(p, n * 7919 + i, 20000); assert.ok(p.fim); assert.deepEqual(new Partida(dados, p.config, p.salvar().respostas).fim, p.fim);
  }
});
