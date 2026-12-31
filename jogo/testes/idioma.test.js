// O jogo nas duas línguas: a mesma partida, sem texto faltando e sem uma língua dentro da outra.
import { avisoFim } from '../motor/aviso.js?v=68';
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Partida } from '../motor/partida.js'; import { TEXTOS } from '../idioma_textos.js?v=68'; import { faltas, frase, nome, textoCarta, usaIdioma } from '../idioma.js?v=68'; import { dados } from './dados.js'; import { robo } from './joga.js'; import { HEROIS, PACOTES } from '../motor/expansoes.js?v=68';
const I = JSON.parse(readFileSync(process.env.MK_IDIOMAS ?? new URL('../../../mk_catalogo_dados/idiomas.json', import.meta.url), 'utf8'));
// Palavras do jogo que são só de uma das línguas. Nomes de heróis e "Draconum", "Brutal", "Portal" valem nas duas.
const SO_EN = /\b(Rounds?|Moves?|Fame|Skills?|Spells?|tiles?|tokens?|Wounds?|Units?|city|cities|[Ll]evels?|[Kk]eep|Influence|Reputation|Block|Attack|Armor|Heal|[Dd]eck|Core|Greatest|Dummy|Artifacts?|Tactics?|offer|[Vv]illage|[Mm]onastery|Source|Ready|Spent|Swift|Poison|Paralyze|Fire|Ice|Cold|Ranged|Siege|Resistance|rampaging|the|The|of|with|your)\b/;
const SO_PT = /[ãõçáéíóúâêôà]|\b([Dd]e|[Dd]a|com|que|uma?|[Rr]odadas?|[Pp]oder(es)?|[Ff]ama|[Aa]taque|[Bb]loqueio|[Cc]arta|[Mm]ovimento|[Cc]ura|[Ff]erimentos?|[Uu]nidades?|[Ff]orte|[Cc]idade|[Ff]onte|ou|para|sem|seu|sua)\b/;
const limpo = { pt: t => t.replace(/Mana Pull|Shades of Tezla/g, ''), en: t => t };
function confere(l, x, onde) { const re = l === 'pt' ? SO_EN : SO_PT, ruins = [...new Set(x)].filter(t => re.test(limpo[l](t))); assert.deepEqual(ruins.slice(0, 12), [], `${onde}: ${ruins.length} textos com a outra língua no meio (${l})`); }
const lados = v => typeof v === 'string' ? [v] : v;
test('dicionário: as duas línguas, sem mistura e com as mesmas marcas', () => {
  const m = t => [...t.matchAll(/\{\d\}/g)].map(x => x[0]).sort().join(); for (const [k, [p, e]] of Object.entries(TEXTOS)) assert.ok(m(k) === m(p) && m(k) === m(e), k);
  confere('pt', Object.values(TEXTOS).map(x => x[0]), 'dicionário'); confere('en', Object.values(TEXTOS).map(x => x[1]), 'dicionário'); confere('pt', Object.values(I.frases).map(x => x[0]), 'regras'); confere('en', Object.values(I.frases).map(x => x[1]), 'regras');
});
test('nomes e textos das cartas, com as expansões', () => {
  const base = dados.cartas.filter(c => c.grupo === 'Cartas' && !['axe_throw', 'battle_rage', 'mysterious_box'].includes(c.key)); assert.ok(base.length > 250);
  for (const c of base) { assert.ok(I.nomes[c.key], `sem nome: ${c.key}`); usaIdioma('pt', I); const p = c.modos.map((m, i) => m.texto ? textoCarta(c.key, i, m) : '').join(' '); confere('pt', [p, nome(c.key, c.estrutura.name)], c.key); usaIdioma('en', I); confere('en', c.modos.map((m, i) => m.texto ? textoCarta(c.key, i, m) : ''), c.key); usaIdioma(null); }
});
const estado = p => JSON.stringify([p.J, p.C, p.T], (k, v) => ['nome', 'exec', 'fora'].includes(k) || typeof v === 'function' || typeof v === 'string' && k !== 'key' ? undefined : v);
test('a mesma partida em qualquer língua, sem texto faltando nem misturado', () => {
  const cfgs = [['first_reconnaissance', ['arythea']], ['solo_conquest', ['tovak']], ['solo_conquest', ['norowas']], ['solo_conquest', ['goldyx']], ['full_conquest', ['goldyx', 'tovak']], ['blitz_conquest', ['arythea', 'norowas', 'goldyx']], ['full_cooperation', ['tovak', 'norowas']], ['blitz_cooperation', ['arythea', 'goldyx']], ...HEROIS.map((h, i) => [['solo_conquest', 'first_reconnaissance'][i % 2], [h], 1]), ['volkares_return', ['tovak']], ['volkares_quest', ['goldyx']], ['volkares_return', ['arythea', 'norowas', 'tovak'], 1], ['volkares_quest', ['goldyx', 'arythea'], 1], ['blitz_conquest', ['krang', 'wolfhawk'], 1], ['full_cooperation', ['braevalar', 'krang'], 1], ['full_conquest', ['wolfhawk', 'braevalar', 'krang'], 1]];
  const vistos = { pt: new Set(), en: new Set() };
  for (const [n, [cenario, herois, tudo]] of cfgs.entries()) for (let s = 1; s <= +(process.env.PARTIDAS ?? 4); s++) {
    const cfg = { cenario, herois, semente: 40 * n + s, v: tudo ? 10 : 9, treino: s % 2 > 0, ...(tudo ? { extras: [...PACOTES] } : {}) }; usaIdioma(null); const a = new Partida(dados, cfg); robo(a, s * 7919 + n, 20000);
    for (const l of ['pt', 'en']) {
      usaIdioma(l, I); const b = new Partida(dados, cfg), v = vistos[l];
      for (const r of a.respostas) { v.add(b.pedido.texto); for (const o of b.pedido.opcoes) { v.add(o.texto); if (o.detalhe) v.add(o.detalhe); } if (b.motivo) v.add(b.motivo); b.responder(r); }
      assert.equal(b.pedido, null, 'a partida tem de acabar no mesmo ponto'); assert.equal(estado(b), estado(a), `${cenario} ${s} em ${l}`); for (const x of b.log) v.add(x); for (const x of b.fim.placar?.flatMap(y => y.pontos) ?? b.fim.pontos) v.add(x[0]);
    }
  }
  usaIdioma(null); assert.ok(vistos.pt.size > 1500); assert.deepEqual([...faltas], []); confere('pt', vistos.pt, 'partidas'); confere('en', vistos.en, 'partidas');
});
/** Os cenários do Apocalypse Dragon, com um robô que persegue o objetivo num mapa facilitado: as mesmas respostas nas duas línguas. */
test('cenários do Apocalypse Dragon nas duas línguas', async () => {
  process.env.SO_CACADOR = '1'; const { cacador, facilita } = await import('./apocalipse.test.js'), vistos = { pt: new Set(), en: new Set() };
  const cfgs = [['against_the_apocalypse', ['goldyx']], ['against_the_apocalypse', ['tovak', 'arythea'], 'coop'], ['against_the_horsemen', ['goldyx']], ['against_the_horsemen', ['tovak', 'norowas'], 'coop'], ['against_the_dragon', ['goldyx']], ['against_the_dragon', ['tovak', 'norowas'], 'coop'], ['apocalypse_is_here', ['arythea']], ['apocalypse_is_here', ['goldyx', 'norowas'], 'coop'], ['council_vs_apocalypse', ['goldyx', 'tovak'], 'competitive'], ['solo_blitz', ['tovak']]];
  for (const [n, [cenario, herois, modo]] of cfgs.entries()) for (let s = 1; s <= +(process.env.PARTIDAS ?? 3); s++) {
    const cfg = { cenario, herois, semente: 90 * n + s, v: 11, treino: true, ...(modo ? { modo } : {}), ...(/horsemen|is_here/.test(cenario) ? { extras: ['cavalos'] } : {}) }, monta = () => { const p = new Partida(dados, cfg); if (p.J.ap && s > 1) { while (!p.J.round || p.pedido.opcoes[0]?.tipo === 'tatica' || !p.T) p.responder(0); facilita(p); } return p; }; usaIdioma(null); const a = monta(); if (a.J.ap) cacador(a, s, { max: 2500 }); else robo(a, s * 7919, 20000);
    for (const l of ['pt', 'en']) { usaIdioma(l, I); const b = monta(), v = vistos[l]; for (const r of a.respostas.slice(b.respostas.length)) { v.add(b.pedido.texto); for (const o of b.pedido.opcoes) { v.add(o.texto); if (o.detalhe) v.add(o.detalhe); } if (b.motivo) v.add(b.motivo); b.responder(r); } if (!a.pedido) assert.equal(estado(b), estado(a), `${cenario} ${s} em ${l}`); assert.equal(b.pedido?.opcoes.length, a.pedido?.opcoes.length); for (const x of b.log) v.add(x); for (const x of b.fim?.placar?.flatMap(y => y.pontos) ?? b.fim?.pontos ?? []) v.add(x[0]); }
  }
  usaIdioma(null); assert.deepEqual([...faltas], []); confere('pt', vistos.pt, 'partidas'); confere('en', vistos.en, 'partidas');
});
test('Quests nas duas línguas', () => {
  const vistos = { pt: new Set(), en: new Set() }, cfgs = [['for_the_council', ['goldyx']], ['for_the_council', ['tovak', 'arythea'], 'competitive'], ['fractured_lands', ['norowas']], ['fractured_lands', ['goldyx', 'wolfhawk'], 'coop'], ['full_conquest', ['krang', 'tovak'], null, ['quests', ...PACOTES]], ['solo_conquest', ['arythea'], null, ['quests']]];
  for (const [n, [cenario, herois, modo, extras]] of cfgs.entries()) for (let s = 1; s <= 2 * +(process.env.PARTIDAS ?? 3); s++) {
    const cfg = { cenario, herois, semente: 70 * n + s, v: 12, treino: s % 2 > 0, ...(modo ? { modo } : {}), ...(extras ? { extras } : {}) }; usaIdioma(null); const a = new Partida(dados, cfg); robo(a, s * 7919 + n, 20000);
    for (const l of ['pt', 'en']) { usaIdioma(l, I); const b = new Partida(dados, cfg), v = vistos[l]; for (const r of a.respostas) { for (let i = 0; i < b.J.herois.length; i++) { const w = avisoFim(b, i); if (w) for (const t of [w.titulo, ...w.porque]) v.add(t); } v.add(b.pedido.texto); for (const o of b.pedido.opcoes) { v.add(o.texto); if (o.detalhe) v.add(o.detalhe); } if (b.motivo) v.add(b.motivo); b.responder(r); } assert.equal(b.pedido, null); assert.equal(estado(b), estado(a), `${cenario} ${s} em ${l}`); for (const x of b.log) v.add(x); for (const x of b.fim.placar?.flatMap(y => y.pontos) ?? b.fim.pontos) v.add(x[0]); }
  }
  usaIdioma(null); assert.deepEqual([...faltas], []); confere('pt', vistos.pt, 'Quests'); confere('en', vistos.en, 'Quests');
});

test('Quests de fãs nas duas línguas', async () => {
  const { CARTAS_QF, textoQf } = await import('../motor/quests_fas.js?v=68'); for (const l of ['pt', 'en']) { usaIdioma(l, I); confere(l, CARTAS_QF.flatMap(c => [nome(c.key, '?'), ...textoQf(c.key)]), 'cartas'); assert.ok(CARTAS_QF.every(c => I.nomes[c.key])); }
  const vistos = { pt: new Set(), en: new Set() }, cfgs = [['solo_conquest', ['goldyx'], null, []], ['full_conquest', ['krang', 'tovak'], 'competitive', ['quests', ...PACOTES]]];
  for (const [n, [cenario, herois, modo, x]] of cfgs.entries()) for (let s = 1; s <= 2 * +(process.env.PARTIDAS ?? 3); s++) {
    const cfg = { cenario, herois, semente: 170 * n + s, v: 13, treino: s % 2 > 0, extras: [...x, 'quests_fas'], ...(modo ? { modo } : {}) }, monta = () => { const p = Object.create(Partida.prototype), pre = p.preparaQf; p.preparaQf = function () { pre.call(this); const l = Object.values(this.J.qf.baralhos).flat(); for (const H of this.J.herois) { for (let i = 0; i < 20; i++) { const c = Object.assign(this.nova(l[this.sorteia(l.length)]), { onde: H.pos }); if (!H.deck.some(y => y.key === c.key)) H.deck.push(c); } this.embaralha(H.deck); } }; const Q = class extends Partida {}; Q.prototype.preparaQf = p.preparaQf; return new Q(dados, cfg); };
    usaIdioma(null); const a = monta(); robo(a, s * 7919 + n, 30000); for (const l of ['pt', 'en']) { usaIdioma(l, I); const b = monta(), v = vistos[l]; for (const r of a.respostas) { for (let i = 0; i < b.J.herois.length; i++) { const w = avisoFim(b, i); if (w) for (const t of [w.titulo, ...w.porque]) v.add(t); } v.add(b.pedido.texto); for (const o of b.pedido.opcoes) { v.add(o.texto); if (o.detalhe) v.add(o.detalhe); } b.responder(r); } assert.equal(b.pedido, null); for (const x of b.log) v.add(x); for (const H of b.J.herois) for (const e of b.efeitosQf(H)) v.add(e.texto); }
  }
  usaIdioma(null); assert.deepEqual([...faltas], []); confere('pt', vistos.pt, 'Quests de fãs'); confere('en', vistos.en, 'Quests de fãs');
});

test('cenários de objetivo próprio do jogo base nas duas línguas', async () => {
  const { BASE, RESUMO_BASE } = await import('../motor/base.js?v=68'), vistos = { pt: new Set(), en: new Set() }; for (const l of ['pt', 'en']) { usaIdioma(l, I); confere(l, BASE.flatMap(c => [nome(`cenario:${c}`, '?'), ...RESUMO_BASE[c]()]), 'resumos'); }
  for (const [n, cenario] of BASE.entries()) for (let s = 1; s <= +(process.env.PARTIDAS ?? 3); s++) {
    const cfg = { cenario, herois: ['goldyx', 'tovak', 'arythea'].slice(0, 2 + s % 2), modo: 'competitive', semente: 60 * n + s, v: 13, treino: true }; usaIdioma(null); const a = new Partida(dados, cfg); robo(a, s * 7919 + n, 40000);
    for (const l of ['pt', 'en']) { usaIdioma(l, I); const b = new Partida(dados, cfg), v = vistos[l]; for (const r of a.respostas) { v.add(b.pedido.texto); for (const o of b.pedido.opcoes) v.add(o.texto); for (const x of b.progressoBase()) v.add(x); b.responder(r); } assert.equal(b.pedido, null); for (const x of b.log) v.add(x); for (const x of b.fim.placar) for (const [t] of x.pontos) v.add(t); }
  }
  usaIdioma(null); assert.deepEqual([...faltas], []); confere('pt', vistos.pt, 'cenários do base'); confere('en', vistos.en, 'cenários do base');
});

test('cartas em português: cada carta com texto tem a imagem no repositório de dados, e só em português', async () => {
  const { existsSync } = await import('node:fs'), { prefixoImagem } = await import('../idioma.js?v=68'), T = new Set(['basic_action', 'advanced_action', 'artifact', 'spell', 'unit', 'tactic']);
  const cs = JSON.parse(readFileSync(process.env.MK_LOGICA ?? new URL('../../../mk_catalogo_dados/logica.json', import.meta.url), 'utf8')).cartas.filter(c => c.grupo === 'Cartas' && T.has(c.estrutura.type)); assert.equal(cs.length, 163);
  usaIdioma('pt', I); for (const c of cs) { const p = prefixoImagem(c.item); assert.ok(p, `sem imagem: ${c.key}`); for (const t of 'mp') assert.ok(existsSync(new URL(`../../../mk_catalogo_dados/img/${p}${c.item}_${t}.webp`, import.meta.url)), `${c.key} ${t}`); }
  assert.equal(prefixoImagem(194), '', 'o Ferimento não tem texto e fica como está'); usaIdioma('en', I); assert.ok(cs.every(c => !prefixoImagem(c.item)));
});

test('locais e Poderes em português: cada um com a imagem no repositório de dados, menos os que não têm fonte', async () => {
  const { existsSync } = await import('node:fs'), { prefixoImagem } = await import('../idioma.js?v=68'), ha = f => existsSync(new URL(`../../../mk_catalogo_dados/img/${f}`, import.meta.url));
  const cs = JSON.parse(readFileSync(process.env.MK_LOGICA ?? new URL('../../../mk_catalogo_dados/logica.json', import.meta.url), 'utf8')).cartas; usaIdioma('pt', I);
  const locais = cs.filter(c => c.key.startsWith('local:') && c.item), sem = locais.filter(c => !prefixoImagem(c.item)).map(c => c.key).sort(); assert.deepEqual(sem, ['local:oasis', 'local:pyramid', 'local:ziggurat']);
  const poderes = cs.filter(c => c.estrutura?.type === 'skill'); assert.equal(poderes.length, 77); assert.deepEqual(poderes.filter(c => !prefixoImagem(`poder_${c.key}`)).map(c => c.key), []);
  for (const x of I.imagens.ids) for (const t of typeof x === 'string' ? 'm' : 'mp') assert.ok(ha(`${I.imagens.prefixo}${x}_${t}.webp`), `${x} ${t}`);
  assert.equal(I.imagens.ids.length, 163 + new Set(locais.map(c => c.item)).size - 3 + 77); usaIdioma('en', I); assert.ok(poderes.every(c => !prefixoImagem(`poder_${c.key}`)));
});

test('nomes da edição brasileira: a carta e as metades do Feitiço dizem o mesmo', () => {
  assert.equal(I.nomes.blood_ritual, 'Ritual Sangrento'); assert.equal(I.nomes.thugs, 'Criminosos');
  for (const [k, v] of Object.entries(I.nomes)) if (typeof v === 'string' && v.includes(' / ') && I.nomes[`${k}#0`]) assert.equal([0, 1].map(j => [I.nomes[`${k}#${j}`]].flat()[0]).join(' / '), v, k);
});
