// Regras do Firestore contra o emulador. Uso, na raiz do repositório:
// npx firebase-tools emulators:exec --only auth,firestore --project demo-mk "node --test testes_conta/"
import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const P = 'demo-mk', AU = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1`, FS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1`, R = `projects/${P}/databases/(default)/documents`;
const j = async (u, m, b, t) => { const r = await fetch(u, { method: m, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => ({})) }; };
let n = 0; const conta = async () => { const email = `p${Date.now()}${n++}@exemplo.test`, { d } = await j(`${AU}/accounts:signUp?key=x`, 'POST', { email, password: 'abcdef', returnSecureToken: true }); return { uid: d.localId, t: d.idToken, email }; };
const f = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }]));
const novo = (c, o) => ({ update: { name: `${R}/${c}`, fields: f(o) }, currentDocument: { exists: false } }), muda = (c, o) => ({ update: { name: `${R}/${c}`, fields: f(o) }, updateMask: { fieldPaths: Object.keys(o) } });
const grava = (p, ...w) => j(`${FS}/${R}:commit`, 'POST', { writes: w }, p?.t).then(r => r.s), le = (p, c) => j(`${FS}/${R}/${c}`, 'GET', null, p?.t).then(r => r.s);
const pede = (p, ap, o = {}) => grava(p, novo(`pessoas/${p.uid}`, { apelido: ap, email: p.email, estado: 'pendente', ...o }), novo(`apelidos/${ap}`, { uid: p.uid }));
let adm, ana; const nome = () => `t${Date.now().toString(36)}${n++}`;
before(async () => {
  adm = await conta(); const regras = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace(/request\.auth\.uid in \['[^']*'\]/, `request.auth.uid in ['${adm.uid}']`); assert.ok(regras.includes(adm.uid));
  const r = await j(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${P}:securityRules`, 'PUT', { rules: { files: [{ name: 'firestore.rules', content: regras }] } }); assert.equal(r.s, 200, JSON.stringify(r.d));
  assert.equal(await grava(adm, muda('segredos/github', { repo: 'r', token: 'x' })), 200); ana = await conta(); ana.nome = nome(); assert.equal(await pede(ana, ana.nome), 200);
});
test('pendente não lê a chave; aprovado lê; bloqueado deixa de ler', async () => {
  assert.equal(await le(ana, 'segredos/github'), 403);
  assert.equal(await grava(adm, muda(`pessoas/${ana.uid}`, { estado: 'aprovado' })), 200); assert.equal(await le(ana, 'segredos/github'), 200);
  assert.equal(await grava(ana, muda('segredos/github', { token: 'y' })), 403); assert.equal(await j(`${FS}/${R}/pessoas`, 'GET', null, ana.t).then(r => r.s), 403);
  assert.equal(await grava(adm, muda(`pessoas/${ana.uid}`, { estado: 'recusado' })), 200); assert.equal(await le(ana, 'segredos/github'), 403);
});
test('ninguém se aprova sozinho', async () => {
  const p = await conta(); assert.equal(await pede(p, nome(), { estado: 'aprovado' }), 403); assert.equal(await le(p, 'segredos/github'), 403); assert.equal(await pede(p, nome()), 200);
  assert.equal(await grava(p, muda(`pessoas/${p.uid}`, { estado: 'aprovado' })), 403); assert.equal(await grava(p, { delete: `${R}/pessoas/${p.uid}` }), 403); assert.equal(await grava(ana, muda(`pessoas/${p.uid}`, { estado: 'aprovado' })), 403);
});
test('sem login não se lê nem se grava nada', async () => { for (const c of ['segredos/github', `pessoas/${ana.uid}`, `apelidos/${ana.nome}`]) assert.equal(await le(null, c), 403); assert.equal(await grava(null, novo('pessoas/x', { apelido: 'xx', email: 'a', estado: 'pendente' })), 403); });
test('apelido: um dono só, formato certo, sem e-mail de outro nem cadastro alheio', async () => {
  const p = await conta(); assert.equal(await pede(p, ana.nome) === 200, false); assert.equal(await pede(p, 'claude'), 403); assert.equal(await pede(p, 'A B'), 403); assert.equal(await pede(p, nome(), { email: ana.email }), 403); assert.equal(await pede(p, nome(), { extra: '1' }), 403);
  assert.equal(await grava(p, novo(`pessoas/${p.uid}`, { apelido: 'solto', email: p.email, estado: 'pendente' })), 403); assert.equal(await grava(p, novo('apelidos/solto', { uid: p.uid })), 403);
  assert.equal(await grava(p, novo('pessoas/outro', { apelido: 'zz9', email: p.email, estado: 'pendente' }), novo('apelidos/zz9', { uid: 'outro' })), 403); assert.equal(await le(p, `pessoas/${ana.uid}`), 403);
  assert.equal(await pede(p, nome()), 200); assert.equal(await grava(p, novo(`apelidos/${nome()}`, { uid: p.uid })), 403);
});
test('quem administra só mexe no estado, e pode excluir', async () => {
  const p = await conta(), a = nome(); await pede(p, a); assert.equal(await grava(adm, muda(`pessoas/${p.uid}`, { apelido: 'novo' })), 403); assert.equal(await grava(adm, muda(`pessoas/${p.uid}`, { estado: 'rei' })), 403);
  assert.equal(await grava(adm, { delete: `${R}/pessoas/${p.uid}` }, { delete: `${R}/apelidos/${a}` }), 200); const q = await conta(); assert.equal(await pede(q, a), 200);
});
const v = x => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === 'number' ? { integerValue: String(x) } : { stringValue: x };
const fic = (id, o) => ({ update: { name: `${R}/estatisticas/${id}`, fields: Object.fromEntries(Object.entries({ cenario: 'c', modo: 'disputa', estado: 'jogando', herois: ['a', 'b'], extras: [], criada: 1, ts: 2, round: 1, escolhas: 0, vencedores: [], pontos: [], fama: [], nivel: [], ...o }).map(([k, x]) => [k, v(x)])) } });
test('estatísticas: quem tem acesso lê; só quem jogou grava', async () => {
  const novoAp = async () => { const p = await conta(); p.nome = nome(); await pede(p, p.nome); await grava(adm, muda(`pessoas/${p.uid}`, { estado: 'aprovado' })); return p; }; const [a, b, c] = [await novoAp(), await novoAp(), await novoAp()], js = [a.nome, b.nome], id = nome(), pend = await conta(); pend.nome = nome(); await pede(pend, pend.nome);
  assert.equal(await grava(a, fic(id, { jogadores: js })), 200); assert.equal(await grava(b, fic(id, { jogadores: js, estado: 'fim', vencedores: [b.nome], pontos: [3, 4] })), 200);
  assert.equal(await grava(c, fic(id, { jogadores: js })), 403); assert.equal(await grava(c, fic(id, { jogadores: [c.nome] })), 403, 'não toma a ficha dos outros'); assert.equal(await grava(c, fic(nome(), { jogadores: js })), 403);
  assert.equal(await grava(a, fic(nome(), { jogadores: js, vencedores: ['x'] })), 403); assert.equal(await grava(a, fic(nome(), { jogadores: js, extra: 'x' })), 403); assert.equal(await grava(a, { delete: `${R}/estatisticas/${id}` }), 403);
  assert.equal(await grava(pend, fic(nome(), { jogadores: [pend.nome] })), 403); for (const [p, s] of [[c, 200], [pend, 403], [null, 403]]) { assert.equal(await le(p, `estatisticas/${id}`), s); assert.equal(await le(p, 'estatisticas'), s); }
  const ap = nome(); await pede(adm, ap); assert.equal(await grava(adm, fic(nome(), { jogadores: [ap] })), 200, 'quem administra também joga'); });
