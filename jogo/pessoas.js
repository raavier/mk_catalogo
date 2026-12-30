// O resumo no topo do painel Pessoas (conta.js), que só quem administra abre. `insights` é só conta, sem tela; `bloco` desenha.
import { tx } from './idioma.js?v=67';
export const DIA = 864e5;
const meiaNoite = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; }, soma = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const conta = l => { const m = new Map(); for (const x of l) if (x) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); };
/** Contas novas em cada dia (últimas 2 semanas) enquanto o app é novo; depois de 3 semanas, em cada semana (últimas 8), a partir da segunda-feira. */
export function novasContas(entradas, agora) {
  if (!entradas.length) return { por: 'dia', l: [] }; const hoje = meiaNoite(agora), primeira = meiaNoite(Math.min(...entradas)), porDia = hoje - primeira < 21 * DIA, passo = porDia ? 1 : 7;
  let de = porDia ? hoje : soma(hoje, -((hoje.getDay() + 6) % 7)); const l = [];
  for (let n = 0; n < (porDia ? 14 : 8); n++) { const ate = soma(de, passo); l.unshift({ de: +de, n: entradas.filter(t => t >= de && t < ate).length }); if (de <= primeira) break; de = soma(de, -passo); }
  return { por: porDia ? 'dia' : 'semana', l };
}
/** `pessoas`: { uid, apelido, quando, estado }, sem quem administra. `usos`: uid → { ts, dias }. `partidas`: { estado, ts, d }, com `d` igual ao que está gravado. */
export function insights({ pessoas, usos, partidas, agora }) {
  const gente = pessoas.filter(p => p.estado === 'aprovado').map(p => { const u = usos.get(p.uid) ?? {}; return { nome: p.apelido, entrou: Date.parse(p.quando), ts: u.ts ?? 0, dias: u.dias ?? 0 }; });
  const ha = n => agora - n * DIA, nomes = l => l.sort((a, b) => b.ts - a.ts).map(p => p.nome), nossos = new Set(gente.map(p => p.nome));
  const com1 = gente.filter(p => p.entrou <= ha(1)), com7 = gente.filter(p => p.entrou <= ha(7)), l = partidas.filter(p => p.estado !== 'aberta' && p.d?.jogadores?.some(j => nossos.has(j.login))), n = f => l.filter(f).length, fica = com7.filter(p => p.dias >= 2 && p.ts > ha(7));
  return {
    voltaram: { de: com1.length, n: com1.filter(p => p.dias >= 2).length }, ficaram: { de: com7.length, n: fica.length, nomes: nomes(fica) },
    sumiram: nomes(gente.filter(p => p.dias >= 2 && p.ts <= ha(14))), testaram: nomes(gente.filter(p => p.ts && p.dias <= 1 && p.ts <= ha(2))), semUso: nomes(gente.filter(p => !p.ts)), novas: novasContas(gente.map(p => p.entrou), agora),
    partidas: { total: l.length, fim: n(p => p.estado === 'fim'), desistiu: n(p => p.estado === 'encerrada'), agora: n(p => p.estado === 'jogando' && p.ts > ha(7)), paradas: n(p => p.estado === 'jogando' && p.ts <= ha(7)), grupo: n(p => p.d.jogadores.length > 1), desafio: n(p => p.d.desafio) },
    cenarios: conta(l.map(p => p.d.config?.cenario)), herois: conta(l.flatMap(p => p.d.jogadores.filter(j => nossos.has(j.login)).map(j => j.heroi))),
  };
}
const cria = (t, a = {}, ...f) => { const e = document.createElement(t); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...f.flat().filter(x => x != null)); return e; };
const pct = (n, de) => de ? `${n} ${tx('de')} ${de} (${Math.round(100 * n / de)}%)` : '–', curta = t => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };
const tabela = l => cria('dl', { class: 'uso' }, l.flatMap(([a, v, nomes]) => [cria('dt', {}, a, nomes?.length ? cria('div', { class: 'peq' }, nomes.slice(0, 12).join(', ') + (nomes.length > 12 ? ` +${nomes.length - 12}` : '')) : null), cria('dd', {}, String(v))]));
/** Barras deitadas, uma cor só: nome, barra e número. As que passam de `max` viram uma linha "Outros". */
function barras(l, nome, max = 6) {
  if (!l.length) return null; const resto = l.slice(max).reduce((n, x) => n + x[1], 0), v = l.slice(0, max).map(([k, n]) => [nome(k), n]), topo = Math.max(...v.map(x => x[1])); if (resto) v.push([tx('Outros'), resto]);
  return cria('ul', { class: 'barras' }, v.map(([t, n]) => cria('li', { title: `${t}: ${n}` }, cria('span', {}, t), cria('i', { 'aria-hidden': 'true' }, cria('b', { style: `width:${Math.min(100, 100 * n / topo)}%` })), cria('em', {}, String(n)))));
}
/** Colunas, uma por dia ou semana, com o número em cima das que não são zero. */
function colunas({ por, l }) {
  const topo = Math.max(1, ...l.map(x => x.n)), pula = l.length > 9 ? 2 : 1;
  return cria('ol', { class: 'colunas' }, l.map((x, i) => { const quando = por === 'dia' ? curta(x.de) : `${tx('semana de')} ${curta(x.de)}`; return cria('li', { title: `${quando}: ${x.n}`, 'aria-label': `${quando}: ${x.n}` }, cria('em', {}, x.n ? String(x.n) : ''), cria('i', { style: `height:${Math.round(64 * x.n / topo)}px` }), cria('span', {}, (l.length - 1 - i) % pula ? '' : curta(x.de))); }));
}
export function bloco(o, nome) {
  const p = o.partidas;
  return cria('section', { id: 'insights' }, cria('h3', {}, tx('Quem continua usando')), tabela([
    [tx('Voltaram em outro dia'), pct(o.voltaram.n, o.voltaram.de)], [tx('Com mais de 7 dias de conta e usaram nesta semana'), pct(o.ficaram.n, o.ficaram.de), o.ficaram.nomes],
    [tx('Sumiram: usavam e não abrem há 14 dias'), o.sumiram.length, o.sumiram], [tx('Só testaram: um dia de uso e não voltaram'), o.testaram.length, o.testaram], ...(o.semUso.length ? [[tx('Sem uso registrado'), o.semUso.length, o.semUso]] : [])]),
  o.ficaram.de ? null : cria('p', { class: 'peq' }, tx('Ainda ninguém tem mais de 7 dias de conta.')),
  o.novas.l.length ? [cria('h3', {}, o.novas.por === 'dia' ? tx('Contas novas por dia') : tx('Contas novas por semana')), colunas(o.novas)] : null,
  cria('h3', {}, tx('O que jogam')), tabela([[tx('Partidas começadas'), p.total], [tx('Chegaram ao fim'), pct(p.fim, p.total)], [tx('Desistências'), pct(p.desistiu, p.total)], [tx('Em andamento nesta semana'), p.agora], [tx('Paradas há mais de 7 dias'), p.paradas], [tx('Com mais de uma pessoa'), p.grupo], [tx('Do desafio da semana'), p.desafio]]),
  o.cenarios.length ? [cria('h4', {}, tx('Cenários')), barras(o.cenarios, x => nome(`cenario:${x}`))] : null, o.herois.length ? [cria('h4', {}, tx('Heróis')), barras(o.herois, x => nome(`heroi:${x}`), 9)] : null,
  cria('p', { class: 'peq' }, tx('Sem contar você. Uma partida com você e outra pessoa conta.')));
}
