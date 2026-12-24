// Relato de problema: o retrato precisa bastar para refazer a partida no mesmo ponto.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Partida } from '../motor/partida.js'; import { dados } from './dados.js'; import { anotaErro, ERROS, marca, retrato } from '../relato.js'; import { refaz } from '../../ferramentas/bugs.mjs';
const monta = (config, n, semente = 5) => { const P = new Partida(dados, config, []); let s = semente; for (let i = 0; i < n && P.pedido; i++) { s = (s * 1103515245 + 12345) % 2147483648; P.responder(s % P.pedido.opcoes.length); } return P; };
const doc = (config, js) => ({ id: 'abcd', modo: 'solo', vagas: js.length, estado: 'jogando', dados: '0'.repeat(40), config, jogadores: js.map(h => ({ login: h, heroi: h })) });
test('o retrato refaz a partida no mesmo ponto, depois de passar por JSON', async () => {
  for (const [cenario, herois] of [['solo_conquest', ['tovak']], ['blitz_conquest', ['arythea', 'goldyx']], ['war_of_four', ['norowas']]]) {
    const config = { cenario, herois, semente: 77, v: 14, combate: 0, corrida: 0, extras: ['cartas', 'units'], ...(cenario === 'war_of_four' ? {} : {}) }, P = monta(config, 90), r = JSON.parse(JSON.stringify(retrato(doc(config, herois), P, { eu: 0, enviadas: 80 })));
    const x = await refaz(r, dados); assert.equal(x.erro, null, cenario); assert.equal(x.igual, true, cenario); assert.deepEqual(x.P.pedido?.opcoes.map(o => o.texto), P.pedido?.opcoes.map(o => o.texto)); assert.equal(r.respostas.length, P.respostas.length); assert.ok(r.log.length <= 60 && r.pedido.texto);
    P.pedido && P.responder(0); assert.notDeepEqual(P.respostas, r.respostas, 'a partida segue sem mexer no retrato'); r.respostas.pop(); assert.equal((await refaz(r, dados)).igual, false, `${cenario}: percebe diferença`);
  } });
test('partida que nem abriu também dá retrato, com o erro', async () => {
  const c = { cenario: 'solo_conquest', herois: ['tovak'], semente: 1, v: 14 }; for (let i = 0; i < 7; i++) anotaErro(new Error(`falha ${i}`)); assert.equal(ERROS.length, 5); const r = retrato(doc(c, ['tovak']), null, { respostas: [9999] }); assert.match(r.erros.at(-1).erro, /falha 6/); assert.ok(!('marca' in r));
  const x = await refaz(r, dados); assert.ok(x.erro); assert.equal(x.n, 0); });
test('um motor quebrado no meio da jogada não impede o relato', () => { const P = monta({ cenario: 'solo_conquest', herois: ['tovak'], semente: 1, v: 14 }, 5); P.J.herois[0].mao = null; assert.match(retrato(doc({}, ['tovak']), P, {}).marca, /^erro/); assert.match(marca({}), /^erro/); });
