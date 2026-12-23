// Partidas no repositório privado: um arquivo por partida, em partidas/<id>.json.
// Cada arquivo guarda a configuração e a lista de respostas; refazer as respostas refaz a partida em qualquer aparelho.
/* global gh, S, b64, te */
const PASTA = 'partidas', visto = new Map(); // nome → { sha, d }
const nomeArq = id => `/contents/${PASTA}/${id}.json`;
export const TERMINADA = ['fim', 'encerrada'];
const espera = ms => new Promise(r => setTimeout(r, ms));
export const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const comeca = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);

async function blob(sha) { return (await gh(`/git/blobs/${sha}`, { cru: true })).json(); }
/** Todas as partidas. Só baixa de novo os arquivos que mudaram. */
export async function lista() {
  let l; try { l = await gh(`/contents/${PASTA}`); } catch (e) { if (e.cod === 404) return []; throw e; }
  return (await Promise.all(l.filter(f => f.name.endsWith('.json')).map(async f => { const id = f.name.slice(0, -5), v = visto.get(id); if (v?.sha !== f.sha) visto.set(id, { sha: f.sha, d: await blob(f.sha) }); return visto.get(id).d; }))).sort((a, b) => b.ts - a.ts);
}
/** Lê uma partida. Devolve { sha, d }. */
export async function le(id) { const f = await gh(nomeArq(id)), v = visto.get(id); if (v?.sha !== f.sha) visto.set(id, { sha: f.sha, d: await blob(f.sha) }); return visto.get(id); }
async function grava(d, sha, msg) { const r = await gh(nomeArq(d.id), { metodo: 'PUT', corpo: { message: msg, content: b64(te.encode(JSON.stringify(d))), ...(sha ? { sha } : {}) } }); visto.set(d.id, { sha: r.content.sha, d }); return visto.get(d.id); }
export const cria = d => grava(d, null, `Partida ${d.id}: criada por ${S.login}`);
/** Lê a versão mais nova, aplica `f` e grava. Se outra pessoa gravou no meio, tenta de novo com a versão dela. */
export async function altera(id, f, msg) {
  for (let n = 0; ; n++) {
    const { sha, d } = await le(id), novo = await f(structuredClone(d)); if (!novo) return { sha, d };
    try { return await grava({ ...novo, ts: Date.now() }, sha, `Partida ${id}: ${msg}`); } catch (e) { if (![409, 422].includes(e.cod) || n > 5) throw e; await espera(400 * (n + 1)); }
  }
}
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(36).padStart(2, '0')).join('');

/** Entra numa partida aberta. Quando a última vaga é ocupada, ela começa. */
export const entraNa = (id, login, heroi, prepara) => altera(id, async d => {
  if (d.jogadores.some(j => j.login === login)) return null;
  if (d.estado !== 'aberta' || d.jogadores.length >= d.vagas) throw new Error('Esta partida já está completa.');
  if (d.jogadores.some(j => j.heroi === heroi)) throw new Error('Este herói acabou de ser escolhido. Escolha outro.');
  d.jogadores.push({ login, heroi }); if (d.jogadores.length === d.vagas) await prepara(d); return d;
}, `${login} entrou`);
export function inicia(d) { d.estado = 'jogando'; d.config.herois = d.jogadores.map(j => j.heroi); d.vez = null; return d; }
export const saiDa = (id, login) => altera(id, d => { if (d.estado !== 'aberta') throw new Error('A partida já começou.'); d.jogadores = d.jogadores.filter(j => j.login !== login); if (!d.jogadores.length || d.por === login) d.estado = 'encerrada'; return d; }, `${login} saiu`);
export const encerra = (id, login) => altera(id, d => { if (TERMINADA.includes(d.estado)) return null; d.estado = 'encerrada'; d.encerradaPor = login; return d; }, `encerrada por ${login}`);

/**
 * Decide o que vale quando o arquivo mudou desde a última leitura deste aparelho.
 * `base` = respostas que este aparelho sabe que foram gravadas; `minhas` = as de agora; `delas` = as do arquivo;
 * `mandou` = o último envio sem confirmação. Arquivo menor que a base = alguém voltou atrás, e isso vale.
 */
export function junta(base, minhas, delas, mandou = null) {
  if (iguais(delas, base) || (mandou && iguais(delas, mandou)) || (comeca(base, delas) && comeca(delas, minhas))) return 'minhas';
  return 'delas';
}
