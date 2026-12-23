// Gravação das partidas contra um GitHub de mentira, com gente gravando ao mesmo tempo.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto';
const arq = new Map(), h = s => createHash('sha1').update(s).digest('hex'), erro = cod => Object.assign(new Error(String(cod)), { cod }); let antes = null;
globalThis.S = { login: 'ravi' }; globalThis.te = new TextEncoder(); globalThis.b64 = u => Buffer.from(u).toString('base64');
globalThis.gh = async (rota, { metodo = 'GET', corpo } = {}) => {
  if (rota === '/contents/partidas') { if (!arq.size) throw erro(404); return [...arq].map(([n, t]) => ({ name: n, sha: h(t) })); }
  if (rota.startsWith('/git/blobs/')) return { json: async () => JSON.parse([...arq.values()].find(t => h(t) === rota.slice(11))) };
  const n = rota.split('/').pop(); if (metodo === 'PUT') { if (antes) { const f = antes; antes = null; f(); } if ((arq.has(n) ? h(arq.get(n)) : undefined) !== corpo.sha) throw erro(409); arq.set(n, Buffer.from(corpo.content, 'base64').toString()); }
  if (!arq.has(n)) throw erro(404); return metodo === 'PUT' ? { content: { sha: h(arq.get(n)) } } : { sha: h(arq.get(n)) };
};
const O = await import('../online.js'); const nova = (id, x) => ({ id, por: 'ravi', ts: 1, vagas: 2, estado: 'aberta', config: {}, jogadores: [{ login: 'ravi', heroi: 'goldyx' }], respostas: [], ...x }), prep = async d => O.inicia(d), lido = id => JSON.parse(arq.get(`${id}.json`));
test('sem nenhuma partida, a lista é vazia', async () => assert.deepEqual(await O.lista(), []));
test('a última vaga começa a partida', async () => { await O.cria(nova('a')); await O.entraNa('a', 'rubico', 'tovak', prep); assert.equal(lido('a').estado, 'jogando'); assert.deepEqual(lido('a').config.herois, ['goldyx', 'tovak']); await assert.rejects(O.entraNa('a', 'ana', 'arythea', prep), /completa/); });
test('dois entrando ao mesmo tempo: o segundo não toma o lugar nem o herói', async () => {
  await O.cria(nova('b', { vagas: 3 })); antes = () => { const d = lido('b'); d.jogadores.push({ login: 'ana', heroi: 'tovak' }); arq.set('b.json', JSON.stringify(d)); };
  await assert.rejects(O.entraNa('b', 'rubico', 'tovak', prep), /acabou de ser escolhido/); await O.entraNa('b', 'rubico', 'arythea', prep); assert.deepEqual(lido('b').jogadores.map(j => j.login), ['ravi', 'ana', 'rubico']); });
test('conflito de gravação: junta com o que o outro gravou', async () => { await O.cria(nova('c')); antes = () => { const d = lido('c'); d.extra = 1; arq.set('c.json', JSON.stringify(d)); }; await O.altera('c', d => { d.meu = 1; return d; }, 'x'); assert.equal(lido('c').extra, 1); assert.equal(lido('c').meu, 1); });
test('qual lista de jogadas vale', () => {
  assert.equal(O.junta([1, 2], [1, 2, 3], [1, 2]), 'minhas', 'ninguém mexeu'); assert.equal(O.junta([1, 2], [1], [1, 2]), 'minhas', 'desfiz uma já enviada'); assert.equal(O.junta([1], [1, 2, 3], [1, 2]), 'minhas', 'o envio anterior chegou'); assert.equal(O.junta([1, 2], [1, 2, 9], [1]), 'delas', 'o outro voltou atrás'); assert.equal(O.junta([1, 2], [1, 5], [1], [1]), 'minhas', 'o meu desfazer chegou, sem confirmação'); assert.equal(O.junta([1], [1, 2], [1, 3]), 'delas', 'outro aparelho jogou'); assert.equal(O.junta([1], [1, 2], [1, 2, 4]), 'delas'); });
test('sair de uma aberta: o criador cancela; depois de começar não se sai', async () => { await O.cria(nova('d')); await O.saiDa('d', 'ravi'); assert.equal(lido('d').estado, 'encerrada'); await assert.rejects(O.saiDa('a', 'rubico'), /já começou/); });
