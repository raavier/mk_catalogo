// Regras do Firestore contra o emulador. Uso, na raiz do repositório:
// npx firebase-tools emulators:exec --only auth,firestore --project demo-mk "node --test testes_conta/regras.test.mjs"
import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const P = 'demo-mk', AU = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1`, FS = `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1`, R = `projects/${P}/databases/(default)/documents`;
const j = async (u, m, b, t) => { const r = await fetch(u, { method: m, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => ({})) }; };
let n = 0; const conta = async () => { const email = `p${Date.now()}${n++}@exemplo.test`, { d } = await j(`${AU}/accounts:signUp?key=x`, 'POST', { email, password: 'abcdef', returnSecureToken: true }); return { uid: d.localId, t: d.idToken, email }; };
const f = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }]));
const novo = (c, o) => ({ update: { name: `${R}/${c}`, fields: f(o) }, currentDocument: { exists: false } }), muda = (c, o) => ({ update: { name: `${R}/${c}`, fields: f(o) }, updateMask: { fieldPaths: Object.keys(o) } });
const grava = (p, ...w) => j(`${FS}/${R}:commit`, 'POST', { writes: w }, p?.t).then(r => r.s), le = (p, c) => j(`${FS}/${R}/${c}`, 'GET', null, p?.t).then(r => r.s);
const pede = (p, ap, o = {}) => grava(p, novo(`pessoas/${p.uid}`, { apelido: ap, email: p.email, estado: 'aprovado', ...o }), novo(`apelidos/${ap}`, { uid: p.uid }));
let adm, ana, robo; const nome = () => `t${Date.now().toString(36)}${n++}`;
before(async () => {
  adm = await conta(); robo = await conta(); const regras = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace(/request\.auth\.uid in \['[^']*'\]/, `request.auth.uid in ['${adm.uid}']`).replace(/(robo\(\) \{[^\n]*uid in \[')[^']*/, `$1${robo.uid}`); assert.ok(regras.includes(adm.uid) && regras.includes(robo.uid));
  const r = await j(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${P}:securityRules`, 'PUT', { rules: { files: [{ name: 'firestore.rules', content: regras }] } }); assert.equal(r.s, 200, JSON.stringify(r.d));
  assert.equal(await grava(adm, muda('segredos/github', { repo: 'r', token: 'x' })), 200); ana = await conta(); ana.nome = nome(); assert.equal(await pede(ana, ana.nome), 200);
});
test('quem cria a conta já lê a chave; bloqueado deixa de ler', async () => {
  assert.equal(await le(ana, 'segredos/github'), 200);
  assert.equal(await grava(ana, muda('segredos/github', { token: 'y' })), 403); assert.equal(await j(`${FS}/${R}/pessoas`, 'GET', null, ana.t).then(r => r.s), 403);
  assert.equal(await grava(adm, muda(`pessoas/${ana.uid}`, { estado: 'recusado' })), 200); assert.equal(await le(ana, 'segredos/github'), 403);
});
test('o apelido de quem administra é só dele; bloqueado não se desbloqueia; ninguém se dá a edição', async () => {
  const p = await conta(); assert.equal(await pede(p, 'ravi'), 403); assert.equal(await pede(p, nome(), { papel: 'edita' }), 403); assert.equal(await pede(p, nome(), { estado: 'pendente' }), 403); assert.equal(await pede(p, nome()), 200); await grava(adm, muda(`pessoas/${p.uid}`, { estado: 'recusado' })); assert.equal(await le(p, 'segredos/github'), 403); assert.equal(await le(p, 'partidas'), 403);
  assert.equal(await grava(p, muda(`pessoas/${p.uid}`, { papel: 'edita' })), 403); assert.equal(await grava(p, muda(`pessoas/${p.uid}`, { estado: 'aprovado' })), 403); assert.equal(await grava(p, { delete: `${R}/pessoas/${p.uid}` }), 403); assert.equal(await grava(ana, muda(`pessoas/${p.uid}`, { estado: 'aprovado' })), 403);
});
test('sem login não se lê nem se grava nada', async () => { for (const c of ['segredos/github', `pessoas/${ana.uid}`, `apelidos/${ana.nome}`]) assert.equal(await le(null, c), 403); assert.equal(await grava(null, novo('pessoas/x', { apelido: 'xx', email: 'a', estado: 'aprovado' })), 403); });
test('apelido: um dono só, formato certo, sem e-mail de outro nem cadastro alheio', async () => {
  const p = await conta(); assert.equal(await pede(p, ana.nome) === 200, false); assert.equal(await pede(p, 'claude'), 403); assert.equal(await pede(p, 'A B'), 403); assert.equal(await pede(p, nome(), { email: ana.email }), 403); assert.equal(await pede(p, nome(), { extra: '1' }), 403);
  assert.equal(await grava(p, novo(`pessoas/${p.uid}`, { apelido: 'solto', email: p.email, estado: 'aprovado' })), 403); assert.equal(await grava(p, novo('apelidos/solto', { uid: p.uid })), 403);
  assert.equal(await grava(p, novo('pessoas/outro', { apelido: 'zz9', email: p.email, estado: 'aprovado' }), novo('apelidos/zz9', { uid: 'outro' })), 403); assert.equal(await le(p, `pessoas/${ana.uid}`), 403);
  assert.equal(await pede(p, nome()), 200); assert.equal(await grava(p, novo(`apelidos/${nome()}`, { uid: p.uid })), 403);
});
test('quem administra só mexe no estado, e pode excluir', async () => {
  const p = await conta(), a = nome(); await pede(p, a); assert.equal(await grava(adm, muda(`pessoas/${p.uid}`, { apelido: 'novo' })), 403); assert.equal(await grava(adm, muda(`pessoas/${p.uid}`, { estado: 'rei' })), 403);
  assert.equal(await grava(adm, { delete: `${R}/pessoas/${p.uid}` }, { delete: `${R}/apelidos/${a}` }), 200); const q = await conta(); assert.equal(await pede(q, a), 200);
});
const v = x => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === 'number' ? { integerValue: String(x) } : { stringValue: x };
const fic = (id, o) => ({ update: { name: `${R}/estatisticas/${id}`, fields: Object.fromEntries(Object.entries({ cenario: 'c', modo: 'disputa', estado: 'jogando', herois: ['a', 'b'], extras: [], criada: 1, ts: 2, round: 1, escolhas: 0, vencedores: [], pontos: [], fama: [], nivel: [], ...o }).map(([k, x]) => [k, v(x)])) } });
test('estatísticas: quem tem acesso lê; só quem jogou grava', async () => {
  const novoAp = async () => { const p = await conta(); p.nome = nome(); await pede(p, p.nome); await grava(adm, muda(`pessoas/${p.uid}`, { estado: 'aprovado' })); return p; }; const [a, b, c] = [await novoAp(), await novoAp(), await novoAp()], js = [a.nome, b.nome], id = nome(), pend = await conta(); pend.nome = nome(); await pede(pend, pend.nome); await grava(adm, muda(`pessoas/${pend.uid}`, { estado: 'recusado' }));
  assert.equal(await grava(a, fic(id, { jogadores: js })), 200); assert.equal(await grava(b, fic(id, { jogadores: js, estado: 'fim', vencedores: [b.nome], pontos: [3, 4] })), 200);
  assert.equal(await grava(c, fic(id, { jogadores: js })), 403); assert.equal(await grava(c, fic(id, { jogadores: [c.nome] })), 403, 'não toma a ficha dos outros'); assert.equal(await grava(c, fic(nome(), { jogadores: js })), 403);
  assert.equal(await grava(a, fic(nome(), { jogadores: js, vencedores: ['x'] })), 403); assert.equal(await grava(a, fic(nome(), { jogadores: js, extra: 'x' })), 403); assert.equal(await grava(a, fic(nome(), { jogadores: js, estado: 'encerrada', desistiu: js[0] })), 200); assert.equal(await grava(a, fic(nome(), { jogadores: js, estado: 'encerrada', desistiu: 'x' })), 403); assert.equal(await grava(a, { delete: `${R}/estatisticas/${id}` }), 403);
  assert.equal(await grava(pend, fic(nome(), { jogadores: [pend.nome] })), 403); for (const [p, s] of [[c, 200], [pend, 403], [null, 403]]) { assert.equal(await le(p, `estatisticas/${id}`), s); assert.equal(await le(p, 'estatisticas'), s); }
  });
const nova = async () => { const p = await conta(); p.nome = nome(); assert.equal(await pede(p, p.nome), 200); return p; }, cheio = (c, o, pre) => ({ update: { name: `${R}/${c}`, fields: Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)])) }, ...(pre ? { currentDocument: pre } : {}) });
const part = (id, logins, estado, o = {}) => cheio(`partidas/${id}`, { logins, estado, ativos: ['aberta', 'jogando'].includes(estado) ? logins : [], ts: 1, json: '{}', ...o });
test('partida: cada um só se põe ou se tira; depois de começar, só quem está nela grava', async () => {
  const [a, b, c] = [await nova(), await nova(), await nova()], id = nome();
  assert.equal(await grava(a, part(id, [a.nome, b.nome], 'aberta')), 403, 'não inscreve o outro'); assert.equal(await grava(a, part(id, [a.nome], 'aberta')), 200); assert.equal(await le(c, `partidas/${id}`), 200);
  assert.equal(await grava(c, part(id, [a.nome], 'encerrada')), 403, 'de fora não cancela'); assert.equal(await grava(c, part(id, [c.nome], 'aberta')), 403, 'não tira o outro'); assert.equal(await grava(c, part(id, [a.nome, b.nome], 'aberta')), 403);
  assert.equal(await grava(b, part(id, [a.nome, b.nome], 'jogando')), 200); assert.equal(await grava(a, part(id, [a.nome, b.nome], 'jogando', { ts: 2 })), 200);
  assert.equal(await grava(c, part(id, [a.nome, b.nome], 'jogando')), 403); assert.equal(await grava(c, part(id, [a.nome, b.nome, c.nome], 'jogando')), 403); assert.equal(await grava(a, part(id, [a.nome], 'jogando')), 403); assert.equal(await grava(a, part(id, [a.nome, b.nome], 'aberta')), 403);
  assert.equal(await grava(a, part(id, [a.nome, b.nome], 'fim', { ativos: [a.nome] })), 403); assert.equal(await grava(a, { delete: `${R}/partidas/${id}` }), 403); assert.equal(await grava(a, part(id, [a.nome, b.nome], 'fim')), 200); assert.equal(await grava(b, part(id, [a.nome, b.nome], 'jogando')), 200, 'voltar atrás no fim');
  assert.equal(await grava(null, part(nome(), ['x'], 'aberta')), 403); await grava(adm, muda(`pessoas/${b.uid}`, { estado: 'recusado' })); assert.equal(await grava(b, part(id, [a.nome, b.nome], 'fim')), 403); assert.equal(await le(b, `partidas/${id}`), 403);
  const d = nome(); await grava(a, part(d, [a.nome], 'aberta')); assert.equal(await grava(a, part(d, [], 'encerrada')), 200, 'criador cancela');
});
test('gravar por cima de uma versão velha não passa', async () => {
  const a = await nova(), id = nome(); await grava(a, part(id, [a.nome], 'jogando')); const lê = () => j(`${FS}/${R}/partidas/${id}`, 'GET', null, a.t).then(r => r.d.updateTime), t = await lê();
  const com = (t, ts) => grava(a, { ...part(id, [a.nome], 'jogando', { ts }), currentDocument: { updateTime: t } }); assert.equal(await com(t, 2), 200); assert.equal(await com(t, 3), 400); assert.equal(await grava(a, { ...part(id, [a.nome], 'jogando'), currentDocument: { exists: false } }), 409);
});
test('catálogo: todos leem, só quem foi liberado grava, e só o seu', async () => {
  const [a, b] = [await nova(), await nova()], e = p => cheio(`edicoes/${p}`, { json: '{}', ts: 1 }); assert.equal(await grava(a, e(a.nome)), 403); assert.equal(await grava(adm, muda(`pessoas/${a.uid}`, { papel: 'edita' })), 200); assert.equal(await grava(a, e(a.nome)), 200); assert.equal(await grava(a, e(b.nome)), 403);
  assert.equal(await le(b, `edicoes/${a.nome}`), 200); assert.equal(await grava(b, e(a.nome)), 403); assert.equal(await grava(adm, e('claude')), 200); assert.equal(await grava(adm, muda(`pessoas/${a.uid}`, { papel: 'rei' })), 403); assert.equal(await grava(adm, muda(`pessoas/${a.uid}`, { papel: '' })), 200); assert.equal(await grava(a, e(a.nome)), 403);
});
test('uso do app: cada um grava só o seu, e só quem administra vê o de todos', async () => {
  const [a, b] = [await nova(), await nova()], uso = (p, o = {}) => cheio(`acessos/${p.uid}`, { ts: 1, dia: '2026-12-24', visitas: 1, dias: 1, logins: 1, login: 1, ...o });
  assert.equal(await grava(a, uso(a)), 200); assert.equal(await grava(a, uso(a, { visitas: 2 })), 200); assert.equal(await grava(b, uso(a)), 403); assert.equal(await grava(a, uso(a, { extra: 'x' })), 403); assert.equal(await grava(a, uso(a, { visitas: 'x' })), 403);
  for (const [p, s] of [[a, 200], [b, 403], [robo, 403], [adm, 200]]) assert.equal(await le(p, `acessos/${a.uid}`), s); for (const [p, s] of [[a, 403], [adm, 200]]) assert.equal(await le(p, 'acessos'), s); assert.equal(await grava(a, { delete: `${R}/acessos/${a.uid}` }), 403);
});
test('relatos: cada um cria e vê os seus; o robô vê e responde todos, e só isso', async () => {
  const [a, b] = [await nova(), await nova()], id = nome(), bug = (id, autor, o = {}) => cheio(`bugs/${id}`, { autor, partida: 'abcd', texto: 'x', estado: 'novo', resposta: '', versao: '34', criado: 1, json: '{}', ...o }, { exists: false });
  assert.equal(await grava(a, bug(id, a.nome)), 200); for (const o of [{ autor: b.nome }, { estado: 'corrigido' }, { resposta: 'x' }, { texto: '' }, { texto: 'x'.repeat(2001) }, { extra: 'x' }, { tipo: 'outro' }, { tipo: '' }]) assert.equal(await grava(a, bug(nome(), a.nome, o)), 403, JSON.stringify(o).slice(0, 40));
  for (const [p, s] of [[a, 200], [b, 403], [null, 403], [adm, 200], [robo, 200]]) assert.equal(await le(p, `bugs/${id}`), s); for (const [p, s] of [[a, 403], [adm, 200], [robo, 200]]) assert.equal(await le(p, 'bugs'), s);
  for (const tipo of ['melhoria', 'elogio']) assert.equal(await grava(b, bug(nome(), b.nome, { tipo, partida: '' })), 200, tipo);
  const busca = (p, autor) => j(`${FS}/${R}:runQuery`, 'POST', { structuredQuery: { select: { fields: [{ fieldPath: 'texto' }] }, from: [{ collectionId: 'bugs' }], where: { fieldFilter: { field: { fieldPath: 'autor' }, op: 'EQUAL', value: { stringValue: autor } } } } }, p.t); let r = await busca(a, a.nome); assert.equal(r.s, 200); assert.equal(r.d.filter(x => x.document).length, 1); assert.equal((await busca(b, a.nome)).s, 403);
  const resp = o => muda(`bugs/${id}`, o); assert.equal(await grava(a, resp({ estado: 'corrigido' })), 403); assert.equal(await grava(robo, resp({ texto: 'outro' })), 403); assert.equal(await grava(robo, resp({ estado: 'xx' })), 403); assert.equal(await grava(robo, resp({ estado: 'corrigido', resposta: 'pronto' })), 200); assert.equal(await grava(robo, { delete: `${R}/bugs/${id}` }), 403);
  for (const c of ['partidas', 'pessoas', 'edicoes', 'segredos/github', 'estatisticas']) assert.equal(await le(robo, c), 403, c); await grava(adm, muda(`pessoas/${a.uid}`, { estado: 'recusado' })); assert.equal(await grava(a, bug(nome(), a.nome)), 403);
});
test('desafio da semana: cada um grava só o seu, com partida acabada, na semana certa, e nunca pior', async () => {
  const { semanaDe } = await import('../jogo/desafio.js'), [a, b] = [await nova(), await nova()], w = semanaDe(Date.now()), des = (p, o = {}, id) => { const d = { semana: w, login: p.nome, venceu: 0, pontos: 30, ts: 1, ...o }; return cheio(`desafios/${id ?? `${d.semana}_${d.login}`}`, d); };
  const [fim, meio, des1, dela] = [nome(), nome(), nome(), nome()]; for (const [p, i, e] of [[a, fim, 'fim'], [a, meio, 'jogando'], [a, des1, 'jogando'], [b, dela, 'fim']]) { assert.equal(await grava(p, part(i, [p.nome], e === 'fim' ? 'jogando' : e)), 200); if (e === 'fim') assert.equal(await grava(p, part(i, [p.nome], 'fim')), 200); } assert.equal(await grava(a, part(des1, [a.nome], 'encerrada')), 200);
  for (const [o, id] of [[{ partida: meio }], [{ partida: dela }], [{ partida: 'naoexiste' }], [{ partida: des1, venceu: 1 }], [{ partida: fim, semana: w + 1 }], [{ partida: fim, semana: 0 }], [{ partida: fim, pontos: 5000 }], [{ partida: fim, venceu: 2 }], [{ partida: fim, extra: 1 }], [{ partida: fim, login: b.nome }], [{ partida: fim }, `${w}_${b.nome}`]]) assert.equal(await grava(a, des(a, o, id)), 403, JSON.stringify([o, id]));
  if (w > 1) assert.equal(await grava(a, des(a, { partida: fim, semana: w - 1 })), 403, 'semana que já acabou');
  assert.equal(await grava(a, des(a, { partida: des1, pontos: 50 })), 200); assert.equal(await grava(a, des(a, { partida: fim, pontos: 40 })), 403, 'pior não entra'); assert.equal(await grava(a, des(a, { partida: fim, pontos: 50 })), 403, 'igual não troca');
  assert.equal(await grava(a, des(a, { partida: fim, pontos: 10, venceu: 1 })), 200, 'vitória passa derrota'); assert.equal(await grava(a, des(a, { partida: fim, pontos: 99 })), 403, 'derrota não passa vitória');
  assert.equal(await grava(b, des(a, { partida: fim, venceu: 1, pontos: 90 })), 403); for (const [p, s] of [[b, 200], [robo, 403], [null, 403]]) assert.equal(await le(p, `desafios/${w}_${a.nome}`), s); assert.equal(await grava(a, { delete: `${R}/desafios/${w}_${a.nome}` }), 403);
});
test('conquistas: todos com conta leem; cada um grava só as suas, e nenhuma some', async () => {
  const [a, b] = [await nova(), await nova()], c = (p, feitas, o = {}) => cheio(`conquistas/${p}`, { feitas, numeros: ['elenco:1'], ts: 1, ...o }); assert.equal(await grava(a, c(a.nome, ['santo:1:abcd'])), 200); assert.equal(await grava(b, c(a.nome, ['santo:1:abcd', 'lobo:1:x'])), 403);
  assert.equal(await grava(a, c(a.nome, ['santo:1:abcd', 'lobo:2:efgh'])), 200); assert.equal(await grava(a, c(a.nome, ['lobo:2:efgh'])), 403, 'não some'); assert.equal(await grava(a, c(a.nome, ['santo:1:abcd', 'lobo:2:efgh'], { extra: 1 })), 403); assert.equal(await grava(a, c(a.nome, Array.from({ length: 61 }, (_, i) => `x${i}`))), 403);
  for (const [p, s] of [[b, 200], [robo, 403], [null, 403]]) assert.equal(await le(p, `conquistas/${a.nome}`), s); assert.equal(await grava(a, { delete: `${R}/conquistas/${a.nome}` }), 403);
});
test('o robô lê só partidas terminadas, e não muda nenhuma', async () => {
  const a = await conta(); a.nome = nome(); assert.equal(await pede(a, a.nome), 200); const viva = nome(), fim = nome(); await grava(a, part(viva, [a.nome], 'jogando')); await grava(a, part(fim, [a.nome], 'jogando')); assert.equal(await grava(a, part(fim, [a.nome], 'fim')), 200);
  assert.equal(await le(robo, `partidas/${viva}`), 403); assert.equal(await le(robo, `partidas/${fim}`), 200);
  const busca = estado => j(`${FS}/${R}:runQuery`, 'POST', { structuredQuery: { from: [{ collectionId: 'partidas' }], ...(estado ? { where: { fieldFilter: { field: { fieldPath: 'estado' }, op: 'EQUAL', value: { stringValue: estado } } } } : {}) } }, robo.t);
  const r = await busca('fim'); assert.equal(r.s, 200); assert.ok(r.d.some(x => x.document?.name.endsWith(fim))); assert.equal((await busca('jogando')).s, 403); assert.equal((await busca()).s, 403);
  assert.equal(await grava(robo, muda(`partidas/${fim}`, { json: '{"x":1}' })), 403); assert.equal(await grava(robo, { delete: `${R}/partidas/${fim}` }), 403); assert.equal(await le(robo, `pessoas/${a.uid}`), 403); assert.equal(await le(robo, `apelidos/${a.nome}`), 200);
});
