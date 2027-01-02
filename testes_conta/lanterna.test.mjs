// Regras da Última Lanterna (coleções ul_) contra o emulador. Uso, na raiz do repositório:
// npx firebase-tools emulators:exec --only auth,firestore --project demo-mk "node --test testes_conta/lanterna.test.mjs"
import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const P = process.env.PROJETO_TESTE ?? 'demo-mk', AU = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1`, FS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1`, R = `projects/${P}/databases/(default)/documents`;
const j = async (u, m, b, t) => { const r = await fetch(u, { method: m, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => ({})) }; };
let n = 0; const nome = () => `t${Date.now().toString(36)}${n++}`, conta = async () => { const email = `l${Date.now()}${n++}@exemplo.test`, { d } = await j(`${AU}/accounts:signUp?key=x`, 'POST', { email, password: 'abcdef', returnSecureToken: true }); return { uid: d.localId, t: d.idToken, email }; };
const v = x => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === 'number' ? { integerValue: String(x) } : { stringValue: x }, f = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
const cheio = (c, o, pre) => ({ update: { name: `${R}/${c}`, fields: f(o) }, ...(pre ? { currentDocument: pre } : {}) }), muda = (c, o) => ({ update: { name: `${R}/${c}`, fields: f(o) }, updateMask: { fieldPaths: Object.keys(o) } });
const grava = (p, ...w) => j(`${FS}/${R}:commit`, 'POST', { writes: w }, p?.t).then(r => r.s), le = (p, c) => j(`${FS}/${R}/${c}`, 'GET', null, p?.t).then(r => r.s);
const pessoa = async () => { const p = await conta(); p.nome = nome(); assert.equal(await grava(p, cheio(`pessoas/${p.uid}`, { apelido: p.nome, email: p.email, estado: 'aprovado' }, { exists: false }), cheio(`apelidos/${p.nome}`, { uid: p.uid }, { exists: false })), 200); return p; };
const minhas = p => j(`${FS}/${R}:runQuery`, 'POST', { structuredQuery: { from: [{ collectionId: 'ul_campanhas' }], where: { fieldFilter: { field: { fieldPath: 'membros' }, op: 'ARRAY_CONTAINS', value: v(p.nome) } } } }, p.t).then(r => r.s === 200 ? r.d.filter(x => x.document).length : r.s);
let adm, robo;
before(async () => {
  adm = await conta(); robo = await conta(); const regras = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace(/request\.auth\.uid in \['[^']*'\]/, `request.auth.uid in ['${adm.uid}']`).replace(/(robo\(\) \{[^\n]*uid in \[')[^']*/, `$1${robo.uid}`);
  const r = await j(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${P}:securityRules`, 'PUT', { rules: { files: [{ name: 'firestore.rules', content: regras }] } }); assert.equal(r.s, 200, JSON.stringify(r.d));
});
const camp = (p, o = {}) => ({ nome: 'Teste', dono: p.nome, membros: [p.nome], entrada: '', estado: 'ativa', atual: '', ts: 1, json: '{}', ...o }), part = (c, o = {}) => ({ campanha: c, estado: 'jogando', ts: 1, json: '{}', ...o });
/** O app cria a campanha, o convite e o prólogo num envio só. */
const cria = async a => { const c = nome(), p = nome(), k = nome(); assert.equal(await grava(a, cheio(`ul_campanhas/${c}`, camp(a, { atual: p }), { exists: false }), cheio(`ul_convites/${c}`, { codigo: k }, { exists: false }), cheio(`ul_partidas/${p}`, part(c), { exists: false })), 200); return { c, p, k }; };
/** Entrar sem poder ler a campanha: junta o próprio nome à lista e mostra o código. */
const entra = (p, c, k, quem = p.nome) => grava(p, { ...muda(`ul_campanhas/${c}`, { entrada: k, ts: 2 }), updateTransforms: [{ fieldPath: 'membros', appendMissingElements: { values: [v(quem)] } }], currentDocument: { exists: true } });
test('convite: só entra quem tem conta e o código certo, e só a si mesmo', async () => {
  const [a, b, x] = [await pessoa(), await pessoa(), await pessoa()], { c, p, k } = await cria(a);
  for (const d of [`ul_campanhas/${c}`, `ul_partidas/${p}`, `ul_convites/${c}`]) { assert.equal(await le(a, d), 200, d); assert.equal(await le(b, d), 403, d); assert.equal(await le(null, d), 403, d); }
  assert.equal(await entra(b, c, 'codigoerrado'), 403); assert.equal(await entra(b, c, k, x.nome), 403); assert.equal(await entra(null ?? { t: '' , nome: 'z' }, c, k) === 200, false); assert.equal(await entra(b, c, k), 200); assert.equal(await entra(b, c, k), 200, 'de novo não muda nada'); assert.equal((await j(`${FS}/${R}/ul_campanhas/${c}`, 'GET', null, b.t)).d.fields.membros.arrayValue.values.length, 2);
  for (const d of [`ul_campanhas/${c}`, `ul_partidas/${p}`, `ul_convites/${c}`]) assert.equal(await le(b, d), 200, d); assert.equal(await minhas(b), 1); assert.equal(await minhas(x), 0);
  const fora = await pessoa(); await grava(adm, muda(`pessoas/${fora.uid}`, { estado: 'recusado' })); assert.equal(await entra(fora, c, k), 403);
});
test('partida: quem é do grupo joga, quem não é não lê nem grava; ela não muda de campanha', async () => {
  const [a, b, x] = [await pessoa(), await pessoa(), await pessoa()], { c, p, k } = await cria(a), o = await cria(x); await entra(b, c, k);
  assert.equal(await grava(b, cheio(`ul_partidas/${p}`, part(c, { ts: 5 }))), 200); assert.equal(await grava(x, cheio(`ul_partidas/${p}`, part(c))), 403); assert.equal(await grava(x, cheio(`ul_partidas/${p}`, part(o.c))), 403); assert.equal(await grava(b, cheio(`ul_partidas/${p}`, part(o.c))), 403);
  assert.equal(await grava(x, cheio(`ul_partidas/${nome()}`, part(c))), 403); assert.equal(await grava(b, cheio(`ul_partidas/${p}`, part(c, { extra: 'x' }))), 403); assert.equal(await grava(b, { delete: `${R}/ul_partidas/${p}` }), 403); assert.equal(await le(b, 'ul_partidas'), 403);
  const q = nome(); assert.equal(await grava(b, cheio(`ul_partidas/${q}`, part(c), { exists: false }), muda(`ul_campanhas/${c}`, { atual: q, ts: 6 })), 200, 'nova tentativa');
});
test('gravar por cima de uma versão velha não passa', async () => {
  const a = await pessoa(), { c, p } = await cria(a), t = await j(`${FS}/${R}/ul_partidas/${p}`, 'GET', null, a.t).then(r => r.d.updateTime); assert.equal(await grava(a, cheio(`ul_partidas/${p}`, part(c, { ts: 2 }), { updateTime: t })), 200); assert.notEqual(await grava(a, cheio(`ul_partidas/${p}`, part(c, { ts: 3 }), { updateTime: t })), 200);
});
test('o dono tira pessoas, troca o código e passa a vez; quem saiu não volta com o código velho', async () => {
  const [a, b, d] = [await pessoa(), await pessoa(), await pessoa()], { c, p, k } = await cria(a), C = `ul_campanhas/${c}`; await entra(b, c, k); await entra(d, c, k);
  assert.equal(await grava(b, muda(C, { membros: [a.nome, b.nome], ts: 3 })), 403, 'só o dono tira'); assert.equal(await grava(b, muda(C, { dono: b.nome })), 403); assert.equal(await grava(b, muda(C, { estado: 'apagada' })), 403); assert.equal(await grava(b, cheio(`ul_convites/${c}`, { codigo: 'abcdefgh12' })), 403); assert.equal(await grava(a, muda(C, { membros: [a.nome, b.nome, d.nome, 'intruso'] })), 403);
  const novo = nome(); assert.equal(await grava(a, muda(C, { membros: [a.nome, d.nome], ts: 3 }), cheio(`ul_convites/${c}`, { codigo: novo })), 200); assert.equal(await le(b, `ul_partidas/${p}`), 403); assert.equal(await grava(b, cheio(`ul_partidas/${p}`, part(c))), 403); assert.equal(await entra(b, c, k), 403); assert.equal(await entra(b, c, novo), 200);
  assert.equal(await grava(d, muda(C, { membros: [a.nome, b.nome], ts: 4 })), 200, 'sair sozinho'); assert.equal(await grava(a, muda(C, { membros: [b.nome], ts: 5 })), 403, 'o dono não some sem passar'); assert.equal(await grava(a, muda(C, { dono: b.nome, membros: [b.nome], ts: 5 })), 200); assert.equal(await grava(b, muda(C, { estado: 'apagada', ts: 6 })), 200); assert.equal(await entra(d, c, novo), 403, 'apagada');
});
test('limites: oito pessoas, nome e tamanho', async () => { const a = await pessoa(), { c, k } = await cria(a); for (let i = 0; i < 7; i++) assert.equal(await entra(await pessoa(), c, k), 200); assert.equal(await entra(await pessoa(), c, k), 403); assert.equal(await grava(a, muda(`ul_campanhas/${c}`, { nome: 'x'.repeat(41) })), 403); });
test('relatos: cada um lê e cria os seus; só quem cuida responde', async () => {
  const [a, b] = [await pessoa(), await pessoa()], id = nome(), r = o => ({ autor: a.nome, tipo: 'bug', partida: '', texto: 'oi', estado: 'novo', resposta: '', versao: '1', criado: 1, json: '{}', ...o }); assert.equal(await grava(a, cheio(`ul_relatos/${id}`, r())), 200); assert.equal(await le(b, `ul_relatos/${id}`), 403); assert.equal(await grava(b, cheio(`ul_relatos/${nome()}`, r())), 403); assert.equal(await grava(a, muda(`ul_relatos/${id}`, { resposta: 'x' })), 403); assert.equal(await grava(robo, muda(`ul_relatos/${id}`, { resposta: 'x', estado: 'vendo' })), 200);
});
test('o robô de ajuda e quem administra só leem as campanhas', async () => { const a = await pessoa(), { c, p } = await cria(a); for (const q of [robo, adm]) for (const d of [`ul_campanhas/${c}`, `ul_partidas/${p}`, 'ul_campanhas', 'ul_partidas']) assert.equal(await le(q, d), 200, d); assert.equal(await grava(robo, cheio(`ul_partidas/${p}`, part(c))), 403); });
