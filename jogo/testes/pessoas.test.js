// As contas do resumo no painel Pessoas.
import test from 'node:test'; import assert from 'node:assert/strict'; import { DIA, insights, novasContas } from '../pessoas.js?v=68';
const agora = new Date(2026, 11, 30, 15).getTime(), ha = n => agora - n * DIA, pessoa = (apelido, entrou, estado = 'aprovado') => ({ uid: 'u' + apelido, apelido, quando: new Date(ha(entrou)).toISOString(), estado });
const jogo = (estado, ts, quem, cenario = 'solo_blitz', mais = {}) => ({ estado, ts: ha(ts), d: { config: { cenario }, jogadores: quem.map(([login, heroi]) => ({ login, heroi })), ...mais } });
const caso = () => insights({ agora, pessoas: [pessoa('ana', 30), pessoa('bia', 20), pessoa('leo', 40), pessoa('nova', 0.2), pessoa('eva', 9), pessoa('fora', 30, 'recusado'), pessoa('nada', 12)],
  usos: new Map([['uana', { ts: ha(1), dias: 12 }], ['ubia', { ts: ha(9), dias: 1 }], ['uleo', { ts: ha(15), dias: 5 }], ['unova', { ts: ha(0.1), dias: 1 }], ['ueva', { ts: ha(8), dias: 3 }], ['ufora', { ts: ha(20), dias: 9 }]]),
  partidas: [jogo('fim', 3, [['ana', 'goldyx']]), jogo('encerrada', 5, [['ana', 'goldyx']], 'solo_conquest', { desistiu: 'ana' }), jogo('jogando', 2, [['ana', 'tovak'], ['dono', 'arythea']], 'full_cooperation'), jogo('jogando', 9, [['bia', 'krang']]), jogo('fim', 1, [['dono', 'arythea']]), jogo('aberta', 1, [['ana', 'goldyx']]), { estado: 'fim', ts: 1, d: null }, jogo('fim', 1, [['eva', 'goldyx']], 'solo_blitz', { desafio: 1 })] });
test('quem voltou, quem ficou, quem sumiu e quem só testou', () => {
  const o = caso(); assert.deepEqual(o.voltaram, { de: 5, n: 3 }); assert.deepEqual(o.ficaram, { de: 5, n: 1, nomes: ['ana'] }); assert.deepEqual(o.sumiram, ['leo']); assert.deepEqual(o.testaram, ['bia']); assert.deepEqual(o.semUso, ['nada']);
});
test('partidas: só as de quem não administra, sem as abertas', () => {
  const o = caso(); assert.deepEqual(o.partidas, { total: 5, fim: 2, desistiu: 1, agora: 1, paradas: 1, grupo: 1, desafio: 1 }); assert.deepEqual(o.cenarios, [['solo_blitz', 3], ['full_cooperation', 1], ['solo_conquest', 1]]); assert.deepEqual(o.herois, [['goldyx', 3], ['krang', 1], ['tovak', 1]]);
});
test('contas novas: por dia no começo, por semana depois, e nenhuma se perde', () => {
  const d = novasContas([ha(5), ha(5), ha(0)], agora); assert.equal(d.por, 'dia'); assert.deepEqual(d.l.map(x => x.n), [2, 0, 0, 0, 0, 1]);
  const s = novasContas([ha(40), ha(3), ha(1), ha(0)], agora); assert.equal(s.por, 'semana'); assert.equal(s.l.reduce((n, x) => n + x.n, 0), 4); assert.ok(s.l.every(x => new Date(x.de).getDay() === 1)); assert.ok(s.l.length <= 8);
  assert.deepEqual(novasContas([], agora).l, []);
});
test('sem ninguém e sem partida: tudo zero, sem erro', () => { const o = insights({ pessoas: [], usos: new Map(), partidas: [], agora }); assert.equal(o.partidas.total, 0); assert.deepEqual(o.voltaram, { de: 0, n: 0 }); });
