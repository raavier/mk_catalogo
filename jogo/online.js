// Partidas no Firestore: um documento por partida, em partidas/<id>. As regras (firestore.rules) só deixam gravar quem está nela.
// O texto `json` guarda a configuração e a lista de respostas; refazer as respostas refaz a partida em qualquer aparelho.
/* global Conta, S */
const visto = new Map(); // id → { versao, d }
const nomeDoc = id => `partidas/${id}`;
export const TERMINADA = ['fim', 'encerrada'];
const espera = ms => new Promise(r => setTimeout(r, ms));
export const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const comeca = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);

const anota = x => { const v = { versao: x.versao, d: JSON.parse(x.json) }; visto.set(x.id, v); return v; };
let tudo = false;
/** As minhas partidas e as abertas de todos. As terminadas só são lidas uma vez: cada leitura conta no limite grátis. */
export async function lista() {
  const meu = v => v.d.jogadores.some(j => j.login === S.login), eram = tudo ? [...visto].filter(([, v]) => meu(v) && !TERMINADA.includes(v.d.estado)).map(([id]) => id) : [];
  const [minhas, abertas] = await Promise.all([Conta.consulta('partidas', tudo ? 'ativos' : 'logins', S.login, true), Conta.consulta('partidas', 'estado', 'aberta', false, 50)]); tudo = true;
  const vieram = new Map([...abertas, ...minhas].map(x => [x.id, anota(x)])); await Promise.all(eram.filter(id => !vieram.has(id)).map(id => le(id).catch(e => { if (e.cod !== 404) throw e; })));
  return [...visto].filter(([id, v]) => vieram.has(id) || (meu(v) && TERMINADA.includes(v.d.estado))).map(([, v]) => v.d).sort((a, b) => b.ts - a.ts);
}
/** Lê uma partida. Devolve { versao, d }. */
export async function le(id) { const x = await Conta.leDoc(nomeDoc(id)); if (!x) { visto.delete(id); throw Object.assign(new Error('Esta partida não existe mais.'), { cod: 404 }); } return visto.get(id)?.versao === x.versao ? visto.get(id) : anota(x); }
/** Só a versão que está gravada, sem baixar a partida: é o que se pergunta de poucos em poucos segundos. */
export const versaoDe = async id => (await Conta.leDoc(`${nomeDoc(id)}?mask.fieldPaths=ts`))?.versao;
async function grava(d, versao) { const v = { versao: await Conta.gravaDoc(nomeDoc(d.id), Conta.partidaDoc(d), versao), d }; visto.set(d.id, v); return v; }
export const cria = d => grava(d, null);
/** Lê a versão mais nova, aplica `f` e grava. Se outra pessoa gravou no meio, tenta de novo com a versão dela. */
export async function altera(id, f) {
  for (let n = 0; ; n++) {
    const { versao, d } = await le(id), novo = await f(structuredClone(d)); if (!novo) return { versao, d };
    // 403: as regras olham a versão de agora, então também acontece quando alguém entrou no meio.
    try { return await grava({ ...novo, ts: Date.now() }, versao); } catch (e) { if (!(e.cod === 409 && n <= 5) && !(e.cod === 403 && n < 2)) throw e; await espera(400 * (n + 1)); }
  }
}
/** De quanto em quanto tempo procurar jogadas (ms), pelo tempo desde a última mudança: rápido com todos jogando juntos, espaçado quando esfria. */
export const intervalo = parada => parada < 3e5 ? 3000 : parada < 12e5 ? 5000 : 15000;
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(36).padStart(2, '0')).join('');

/** Entra numa partida aberta. Quando a última vaga é ocupada, ela começa. */
export const entraNa = (id, login, heroi, prepara) => altera(id, async d => {
  if (d.jogadores.some(j => j.login === login)) return null;
  if (d.estado !== 'aberta' || d.jogadores.length >= d.vagas) throw new Error('Esta partida já está completa.');
  if (d.jogadores.some(j => j.heroi === heroi)) throw new Error('Este herói acabou de ser escolhido. Escolha outro.');
  d.jogadores.push({ login, heroi }); if (d.jogadores.length === d.vagas) await prepara(d); return d;
});
export function inicia(d) { d.estado = 'jogando'; d.config.herois = d.jogadores.map(j => j.heroi); d.vez = null; return d; }
export const saiDa = (id, login) => altera(id, d => { if (d.estado !== 'aberta') throw new Error('A partida já começou.'); d.jogadores = d.jogadores.filter(j => j.login !== login); if (!d.jogadores.length || d.por === login) d.estado = 'encerrada'; return d; });
/** Desistir acaba a partida para todos. `desistiu` diz quem foi; as encerradas antes da versão 40 não têm. `parcial` = os pontos de uma tentativa do desafio da semana. */
export const desiste = (id, login, parcial = null) => altera(id, d => { if (TERMINADA.includes(d.estado)) return null; d.estado = 'encerrada'; d.encerradaPor = d.desistiu = login; if (parcial != null) d.parcial = parcial; return d; });

/**
 * Decide o que vale quando a partida mudou desde a última leitura deste aparelho.
 * `base` = respostas que este aparelho sabe que foram gravadas; `minhas` = as de agora; `delas` = as gravadas;
 * `mandou` = o último envio sem confirmação. Lista menor que a base = alguém voltou atrás, e isso vale.
 */
export function junta(base, minhas, delas, mandou = null) {
  if (iguais(delas, base) || (mandou && iguais(delas, mandou)) || (comeca(base, delas) && comeca(delas, minhas))) return 'minhas';
  return 'delas';
}
