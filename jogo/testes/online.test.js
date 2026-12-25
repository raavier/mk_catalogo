// Gravação das partidas contra um Firestore de mentira, com gente gravando ao mesmo tempo.
import test from 'node:test'; import assert from 'node:assert/strict';
const arq = new Map(), erro = cod => Object.assign(new Error(String(cod)), { cod }); let antes = null, n = 0, lidos = 0; // id → { versao, o }
const doc = id => { lidos++; return { id, versao: arq.get(id).versao, ...arq.get(id).o }; }, poe = d => arq.set(d.id, { versao: `v${++n}`, o: Conta.partidaDoc(d) });
globalThis.S = { login: 'ravi' };
globalThis.Conta = {
  partidaDoc: d => ({ logins: d.jogadores.map(j => j.login), ativos: ['aberta', 'jogando'].includes(d.estado) ? d.jogadores.map(j => j.login) : [], estado: d.estado, ts: d.ts, json: JSON.stringify(d) }),
  leDoc: async c => { const id = c.split('/')[1]; return arq.has(id) ? doc(id) : null; },
  consulta: async (c, campo, v, lista) => [...arq].filter(([, x]) => lista ? x.o[campo].includes(v) : x.o[campo] === v).map(([id]) => doc(id)),
  gravaDoc: async (c, o, versao) => { const id = c.split('/')[1]; if (antes) { const f = antes; antes = null; f(); } if ((arq.get(id)?.versao ?? null) !== versao) throw erro(409); arq.set(id, { versao: `v${++n}`, o }); return `v${n}`; },
};
const O = await import('../online.js'); const nova = (id, x) => ({ id, por: 'ravi', ts: 1, vagas: 2, estado: 'aberta', config: {}, jogadores: [{ login: 'ravi', heroi: 'goldyx' }], respostas: [], ...x }), prep = async d => O.inicia(d), lido = id => JSON.parse(arq.get(id).o.json);
test('sem nenhuma partida, a lista é vazia', async () => assert.deepEqual(await O.lista(), []));
test('a última vaga começa a partida', async () => { await O.cria(nova('a')); await O.entraNa('a', 'rubico', 'tovak', prep); assert.equal(lido('a').estado, 'jogando'); assert.deepEqual(lido('a').config.herois, ['goldyx', 'tovak']); await assert.rejects(O.entraNa('a', 'ana', 'arythea', prep), /completa/); });
test('dois entrando ao mesmo tempo: o segundo não toma o lugar nem o herói', async () => {
  await O.cria(nova('b', { vagas: 3 })); antes = () => { const d = lido('b'); d.jogadores.push({ login: 'ana', heroi: 'tovak' }); poe(d); };
  await assert.rejects(O.entraNa('b', 'rubico', 'tovak', prep), /acabou de ser escolhido/); await O.entraNa('b', 'rubico', 'arythea', prep); assert.deepEqual(lido('b').jogadores.map(j => j.login), ['ravi', 'ana', 'rubico']); });
test('conflito de gravação: junta com o que o outro gravou', async () => { await O.cria(nova('c')); antes = () => { const d = lido('c'); d.extra = 1; poe(d); }; await O.altera('c', d => { d.meu = 1; return d; }, 'x'); assert.equal(lido('c').extra, 1); assert.equal(lido('c').meu, 1); });
test('qual lista de jogadas vale', () => {
  assert.equal(O.junta([1, 2], [1, 2, 3], [1, 2]), 'minhas', 'ninguém mexeu'); assert.equal(O.junta([1, 2], [1], [1, 2]), 'minhas', 'desfiz uma já enviada'); assert.equal(O.junta([1], [1, 2, 3], [1, 2]), 'minhas', 'o envio anterior chegou'); assert.equal(O.junta([1, 2], [1, 2, 9], [1]), 'delas', 'o outro voltou atrás'); assert.equal(O.junta([1, 2], [1, 5], [1], [1]), 'minhas', 'o meu desfazer chegou, sem confirmação'); assert.equal(O.junta([1], [1, 2], [1, 3]), 'delas', 'outro aparelho jogou'); assert.equal(O.junta([1], [1, 2], [1, 2, 4]), 'delas'); });
test('sair de uma aberta: o criador cancela; depois de começar não se sai', async () => { await O.cria(nova('d')); await O.saiDa('d', 'ravi'); assert.equal(lido('d').estado, 'encerrada'); await assert.rejects(O.saiDa('a', 'rubico'), /já começou/); });
test('a lista traz as minhas e as abertas, e não lê de novo as terminadas', async () => {
  arq.clear(); const meu = [{ login: 'ravi', heroi: 'goldyx' }], outro = [{ login: 'ana', heroi: 'tovak' }]; poe(nova('m1', { estado: 'jogando', jogadores: meu })); poe(nova('m2', { estado: 'fim', jogadores: meu })); poe(nova('o1', { jogadores: outro })); poe(nova('o2', { estado: 'jogando', jogadores: outro }));
  const L = await import('../online.js?limpo'); const ids = async () => (await L.lista()).map(d => d.id).sort(); assert.deepEqual(await ids(), ['m1', 'm2', 'o1']);
  lidos = 0; assert.deepEqual(await ids(), ['m1', 'm2', 'o1']); assert.equal(lidos, 2, 'a terminada não é lida de novo');
  poe({ ...lido('m1'), estado: 'fim' }); assert.equal((await L.lista()).find(d => d.id === 'm1').estado, 'fim', 'acabou em outro aparelho'); arq.delete('o1'); assert.deepEqual(await ids(), ['m1', 'm2']);
});
test('perguntar se mudou não baixa a partida, e o intervalo cresce quando ela esfria', async () => {
  await O.cria(nova('z')); const { versao } = await O.le('z'); const pede = Conta.leDoc; let rota; Conta.leDoc = async c => { rota = c; return pede(c.split('?')[0]); };
  assert.equal(await O.versaoDe('z'), versao); assert.equal(rota, 'partidas/z?mask.fieldPaths=ts'); poe({ ...lido('z'), extra: 1 }); assert.notEqual(await O.versaoDe('z'), versao); assert.equal(await O.versaoDe('nada'), undefined); Conta.leDoc = pede;
  assert.deepEqual([-5000, 0, 299999, 300000, 1199999, 1200000].map(O.intervalo), [3000, 3000, 3000, 5000, 5000, 15000]);
});
