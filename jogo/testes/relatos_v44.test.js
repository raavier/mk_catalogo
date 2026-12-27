// Relatos da versão 43: carta sem efeito, nome de inimigo confundido com Unit e recompensa que ora fica, ora volta.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { citadas } from '../citadas.js?v=46'; import { dados } from './dados.js';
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
