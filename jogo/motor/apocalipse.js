// Apocalypse Dragon: cabeças do dragão, cavaleiros, locais destruídos e restaurados, e os lados de Council versus Apocalypse.
import { tx } from '../idioma.js?v=32'; import { centro, distancia, k, tilesVizinhos, vizinhos, xy } from './mapa.js?v=32'; import { BASICAS, COR_M } from './efeitos.js?v=32'; import { POSSES } from './expansoes.js?v=32';
export const APOC = ['against_the_apocalypse', 'against_the_horsemen', 'against_the_dragon', 'apocalypse_is_here', 'fury_of_the_dragon', 'council_vs_apocalypse'];
const F = 'fire', G = 'ice', N = 'physical', FG = [F, G], AP = 'against_the_apocalypse', CV = 'against_the_horsemen', DR = 'against_the_dragon', AQ = 'apocalypse_is_here', CO = 'council_vs_apocalypse', FU = 'fury_of_the_dragon';
export const QUATRO = ['death', 'famine', 'pestilence', 'war'];
/** Cor de mana de cada cabeça, para quem se protege numa glade. */
export const COR_CABECA = { death: 'blue', famine: 'white', pestilence: 'green', war: 'red' };
const NOMES = { death: ['Cabeça da Morte', 'Cavaleiro da Morte'], famine: ['Cabeça da Fome', 'Cavaleiro da Fome'], pestilence: ['Cabeça da Peste', 'Cavaleiro da Peste'], war: ['Cabeça da Guerra', 'Cavaleiro da Guerra'], control: ['Cabeça do Controle'] };
/** Por level, como nos discos: [Armor, resistências, valor de cada ataque, elemento, habilidade]. */
const cab = (l, el, hab) => l.map(([armor, res, v, e = el, h = hab]) => [armor, res, [].concat(v), e, h]);
export const CABECAS = {
  death: cab([[2, FG, 2, G], [1, [N], 3], [1, FG, 3, G], [1, FG, 4], [1, [N], 5], [1, FG, 5, G], [1, FG, 6], [1, [N], 7], [1, FG, 7, G], [1, FG, 8], [1, [N], 8], [1, FG, 8, G]], N, 'paralyze'),
  famine: cab([[2, FG, 2], [1, [F], 2, N, 'poison'], [1, FG, 3], [1, [F], 3, N, 'poison'], [1, [F], 4], [1, FG, 5], [1, [F], 5, N, 'poison'], [1, [F], 7], [1, FG, 8], [1, [F], 8, N, 'poison'], [1, [F], 10], [1, [F], 10, N, 'poison']], N, null).map(x => [...x.slice(0, 4), ['swift', ...(x[4] ? [x[4]] : [])]]),
  pestilence: cab([[2, FG, 2], [1, [G], 3, N, 'brutal'], [1, [G], [2, 2]], [1, FG, 5], [1, [G], 5, N, 'brutal'], [1, [G], [3, 3]], [1, FG, 7], [1, [G], 8, N, 'brutal'], [1, [G], [5, 5]], [1, FG, 11], [1, [G], 11, N, 'brutal'], [1, [G], [6, 6]]], N, 'poison'),
  war: cab([[2, [N], 2, F], [2, [], 2], [1, [N], 3, F], [1, [N], 4, N, 'paralyze'], [2, [], 4], [1, [N], 6, F], [1, [N], 7, N, 'paralyze'], [2, [], 7], [1, [N], 8, F], [1, [N], 8, N, 'paralyze'], [1, [N], 10, F], [1, [N], 12, F]], N, 'brutal'),
};
/** Control: número = Ataque Psíquico; lista = o que invoca, possuído; { mais } = bônus para os ataques das outras. */
export const CONTROLE = [2, 3, ['brown'], { mais: 1 }, 5, 6, ['red'], { mais: 2 }, 9, 10, ['brown', 'red'], { mais: 3 }];
const VILAS = ['village', 'monastery', 'oasis', 'refugee_camp'], TORRES = ['keep', 'mage_tower', 'crystal_mine', 'deep_mine'], SOLTOS = ['orc_marauders', 'draconum'];
/** Por level: [Attack, Armor, Fame]; e os locais que cada cavaleiro procura, na ordem. */
export const CAVALEIROS = {
  famine: { el: N, hab: 'swift', res: [F], v: [[6, 6, 4], [7, 7, 5], [8, 8, 6], [9, 9, 7], [10, 10, 8], [11, 11, 9]], busca: [VILAS, TORRES, SOLTOS] },
  pestilence: { el: N, hab: 'poison', res: [G], v: [[5, 5, 4], [5, 7, 5], [6, 8, 6], [7, 9, 7], [8, 10, 8], [9, 11, 9]], busca: [TORRES, VILAS, SOLTOS] },
  death: { el: G, hab: 'paralyze', res: FG, v: [[4, 4, 4], [4, 6, 5], [5, 7, 6], [6, 8, 7], [6, 10, 8], [7, 11, 9]], busca: [TORRES, SOLTOS, VILAS] },
  war: { el: F, hab: 'brutal', res: [N], v: [[4, 4, 4], [5, 5, 5], [6, 6, 6], [7, 7, 7], [8, 8, 8], [9, 9, 9]], busca: [SOLTOS, TORRES, VILAS] },
};
/** Linhas da carta Against the Apocalypse, de cima para baixo, e a linha de cada cor do dado. */
export const LINHAS = [['village'], ['oasis'], ['refugee_camp'], ['keep'], ['mage_tower'], ['magical_glade'], SOLTOS, ['crystal_mine', 'deep_mine'], ['monastery']];
const LINHA_DE = { white: 0, red: 3, blue: 4, green: 5, black: 6, gold: 8 };
/** O que restaurar pede: Bloqueio, Ataque, Influence e mana. */
export const CONSERTO = { village: { influence: 2, perto: true }, oasis: { influence: 2, perto: true }, refugee_camp: { influence: 2, perto: true }, keep: { block: 4 }, mage_tower: { block: 2, mana: 'spell' }, magical_glade: { mana: 'basica' }, crystal_mine: { attack: 2, influence: 2 }, deep_mine: { attack: 2, influence: 2 }, monastery: { block: 2, influence: 2 } };
/** O que o Dragon faz em cada turno do Round, pelo número de jogadores: L = destrói um local, H = ataca um herói. Do 5º em diante, L. */
const PLANO = { 1: 'L-H-', 2: '-HLH', 3: 'LHHH', 4: 'HHHH' };
/** Quantos tiles revelados trazem o 1º, 2º, 3º e 4º cavaleiro. */
const QUANDO = { 1: [1, 2, 4, 6], 2: [1, 2, 4, 6], 3: [1, 3, 5, 7], 4: [2, 4, 6, 8] };
// Mapa de Against the Horsemen (desenho da pág. 28), na grade de tiles.
const PERTO = [[0, 1], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1]], VERDES = [[1, 1], [1, -2], [-1, -1], [-1, 2]], CIDADES = [[2, 0], [2, -2], [-2, 0], [-2, 2]], MARRONS = [[0, 2], [2, -1], [0, -2], [-2, 1]];
const ACIMA = ['C', 'NW', 'NE'], FORTES = ['keep', 'mage_tower', 'city'], ANDARES = ['ziggurat', 'pyramid'], soma = l => l.reduce((a, b) => a + b, 0);
const temLocal = (t, l) => Object.values(t.spaces).some(s => l.includes(s.site));

// The Fury of the Apocalypse Dragon: para onde cada cor do dado o leva, na ordem de desempate, e a cabeça que cresce. Dourado: a de menor level.
const ALVOS = { blue: FORTES, white: ['village', 'refugee_camp', 'oasis', 'monastery'], green: ['monster_den', 'dungeon', 'maze', 'ziggurat', 'spawning_grounds', 'tomb', 'labyrinth', 'pyramid', 'ancient_ruins'], red: SOLTOS, gold: ['crystal_mine', 'deep_mine', 'magical_glade'] }, CRESCE = { blue: 'death', white: 'famine', green: 'pestilence', red: 'war' }, MENOR = ['famine', 'war', 'pestilence', 'death'], TODOS = Object.values(ALVOS).flat();
/** Mapas prontos, pelo número de jogadores: verdes virados para cima, verdes virados para baixo, Core 1, Cores sem city e cities. */
const FURIA = {
  2: { cima: [[1, 0], [0, 1]], baixo: [[1, 1], [2, 0], [0, 2], [0, 3], [3, 0]], um: [2, 2], sem: [[1, 2], [2, 1]], cid: [[1, 3], [3, 1]] },
  3: { cima: [[0, 1], [1, 0], [1, -1]], baixo: [[1, 1], [2, 0], [2, -1], [3, -1], [4, -1], [0, 2], [1, 2]], um: [3, 1], sem: [[2, 1], [3, 0]], cid: [[2, 2], [4, 0]] },
  4: { cima: [[0, 1], [1, 0], [1, -1]], baixo: [[1, 1], [2, 0], [2, -1], [3, -1], [4, -1], [0, 2], [1, 2], [0, 3], [1, 3]], um: [3, 1], sem: [[2, 1], [3, 0]], cid: [[2, 2], [4, 0]] },
};
export const RESUMO_FURIA = () => [
  tx('O mapa já começa montado, com todos os tiles marrons à vista. Explore os verdes a partir de um espaço vizinho.'),
  tx('O Dragon joga por último em cada Round e alterna dois turnos: num, sorteia o próximo alvo e levanta voo; no outro, pousa lá.'),
  tx('O dado decide o alvo mais próximo, no tile dele ou num vizinho. Azul: keep, mage tower ou city. Branco: lugar habitado. Verde: aventura. Vermelho: inimigo rampaging. Dourado: mina ou glade. Preto: qualquer um.'),
  tx('Quando pousa, ele destrói o que há ali e uma cabeça sobe de level: Morte (azul), Fome (branco), Peste (verde), Guerra (vermelho) ou a mais fraca (dourado). Uma cabeça derrotada pode voltar.'),
  tx('Se houver alguém no espaço, ele ataca em vez de destruir, e levanta voo logo depois.'),
  tx('Para atacá-lo, entre no espaço onde ele está pousado. No covil, ou numa city sem defensores, ele está fortificado.'),
  tx('As cities são amigas. Os defensores delas só servem contra o Dragon: ele tira um a cada pouso, e depois a city cai.'),
  tx('Derrotadas todas as cabeças ao mesmo tempo, cada jogador tem um último turno.'),
];

export const METODOS_APOC = {
  // ---------- preparação ----------
  preparaApoc(par) {
    const J = this.J, c = this.config.cenario, lv = re => +(re.exec(par.note ?? '')?.[1] ?? 0), a = J.ap = { cen: c, cabecas: {}, cavaleiros: [], dragao: null, turno: 0, atacados: [], revelados: 0, alvo: c === AP ? this.varios ? this.config.herois.length + (J.coop ? 2 : 1) : 2 : 0, linha: null, cavalos: (this.config.extras ?? []).includes('cavalos') && [CV, AQ].includes(c) };
    const carta = (key, i, n) => this.C_.set(key, { key, modos: [], estrutura: { get name() { return tx(NOMES[n][i]); }, color: 'red', armor: 0, fame: 1, attacks: [], abilities: {} } });
    if ([DR, AQ, FU].includes(c)) { const level = c === FU ? this.config.herois.length - +J.disputa : lv(/Dragon de level (\d+)/); for (const n of [...QUATRO, 'control']) { carta(`cabeca:${n}`, 0, n); if (n !== 'control') a.cabecas[n] = { n, key: `cabeca:${n}`, level, tirados: 0, marcas: {}, derrotado: false, fama: 1 }; } a.dragao = { pos: [], forte: null, atacado: false, derrotado: false }; }
    if ([CV, AQ].includes(c)) { const level = lv(/Horsemen de level (\d+)/); a.cavaleiros = this.embaralha([...QUATRO]).map(n => { carta(`cavaleiro:${n}`, 1, n); return { n, key: `cavaleiro:${n}`, level, pos: null, derrotado: false, saiu: false, por: null, destruiu: 0, cavalo: null }; }); }
    if (c === AP) { a.linha = LINHA_DE[this.rolaDado(false)]; }
    J.todasFichas = Object.fromEntries(Object.entries(J.pilhas).map(([x, l]) => [x, [...l]]));
  },
  /** Os tiles que cada cenário manda usar vêm primeiro; o que sobra vai para a reserva. */
  tilesApoc(par, verdes, cid, sem) {
    const c = this.config.cenario, frente = (l, certos, n, serve = () => true) => { const a = l.filter(certos), b = l.filter(x => !certos(x)); return [...a, ...b.filter(serve).slice(0, Math.max(0, n - a.length)), ...b.filter((x, i) => !b.filter(serve).slice(0, Math.max(0, n - a.length)).includes(x))]; }, num = x => +this.def(x).number, tem = (x, l) => temLocal(this.def(x), l);
    if (c === AP) { const z = verdes.filter(x => tem(x, ['ziggurat'])).slice(0, this.varios ? 2 : 1), p = sem.filter(x => tem(x, ['pyramid']))[0]; verdes = frente(verdes, x => z.includes(x), par.countryside, x => !tem(x, ['ziggurat'])); sem = frente(sem, x => x === p, par.core_non_city, x => !tem(x, ['pyramid'])); }
    if (c === FU) { const um = x => num(x) === 1; return { verdes, cid, sem: [...sem.filter(um), ...sem.filter(x => !um(x))] }; }
    if (c === DR) sem = frente(sem, x => num(x) === 3, par.core_non_city);
    if (c === CV) verdes = frente(verdes, x => num(x) === 1, par.countryside);
    if (c === CO) { const n = { 7: [4, 2], 9: [5, 3], 12: [6, 5] }[par.countryside], fortes = verdes.filter(x => num(x) !== 9 && tem(x, ['keep', 'mage_tower'])).slice(0, n[0]), livres = verdes.filter(x => !tem(x, ['keep', 'mage_tower'])).slice(0, n[1]), v = this.embaralha([...verdes.filter(x => num(x) === 9), ...fortes, ...livres]); verdes = [...v, ...verdes.filter(x => !v.includes(x))]; cid = [...cid.filter(x => [6, 7, 8].includes(num(x))), ...cid.filter(x => ![6, 7, 8].includes(num(x)))]; }
    else if (c !== CV) verdes = [...this.embaralha(verdes.slice(0, par.countryside)), ...verdes.slice(par.countryside)];
    return { verdes, cid, sem };
  },
  /** Against the Horsemen: Countryside 1 no centro e o resto virado para baixo. */
  mapaCavaleiros(verdes, cid, sem) {
    const J = this.J; J.baralhoTiles = []; J.reserva = []; J.virados = {}; const [um, ...v] = verdes; this.poeTile(um, 0, 0); J.mapa['0,0'].portal = true; const c = [...cid], m = [...sem];
    for (const [a, b] of [...PERTO, ...VERDES]) J.virados[k(a, b)] = v.shift(); for (const [a, b] of CIDADES) J.virados[k(a, b)] = c.shift(); for (const [a, b] of MARRONS) J.virados[k(a, b)] = m.shift();
    ['2,-6', '6,-1', '-2,6', '-6,1'].forEach((p, i) => { const cv = J.ap.cavaleiros[i]; cv.pos = p; if (J.ap.cavalos) cv.cavalo = this.ficha('brown'); });
  },
  /** The Fury of the Apocalypse Dragon: tudo na mesa, com os marrons à vista e parte dos verdes virada para baixo. */
  mapaFuria(verdes, cid, sem) {
    const J = this.J, n = this.config.herois.length, m = FURIA[Math.max(2, n)], v = [...verdes]; J.baralhoTiles = []; J.reserva = []; J.virados = {}; this.poeTile(`tile:starting-${n > 2 ? 'b' : 'a'}`, 0, 0);
    for (const x of m.cima) this.poeTile(v.shift(), ...x); for (const x of m.baixo) J.virados[k(...x)] = v.shift(); this.poeTile(sem[0], ...m.um); m.sem.forEach((x, i) => this.poeTile(sem[i + 1], ...x)); m.cid.forEach((x, i) => this.poeTile(cid[i], ...x));
  },
  /** Elite na oferta só depois que alguém entrou numa city, ou que um tile verde vizinho de uma apareceu. */
  eliteApoc() { const J = this.J; if (J.ap.cen !== FU) return; const t = J.tiles; J.elite = !!J.ap.cityVista || Object.keys(t).some(x => this.def(t[x]).group === 'core_city' && tilesVizinhos(...xy(x)).some(y => t[k(...y)] && this.def(t[k(...y)]).group === 'countryside')); },
  /** Council versus Apocalypse: cada um escolhe o seu lado antes da primeira Tactic. */
  *preparoApoc() {
    const J = this.J; for (const h of J.herois) h.restos = 0; if (J.ap.cen !== CO) return;
    for (const i of J.ordem) { this.H = J.herois[i]; this.T = this.novoTurno(); this.H.lado = (yield* this.escolhe(tx('De que lado você vai ficar?'), [{ texto: tx('Council of the Void: a city azul é sua aliada'), v: 'council' }, { texto: tx('Apocalypse: a city vermelha é sua aliada'), v: 'apocalypse' }, { texto: tx('Independente'), v: 'livre' }])).v; this.diz(tx`Lado: ${this.nomeLado(this.H.lado)}`); } this.H = J.herois[0]; this.T = this.novoTurno();
  },
  nomeLado(x) { return { council: tx('Council of the Void'), apocalypse: tx('Apocalypse'), livre: tx('Independente') }[x]; },

  // ---------- tiles ----------
  /** Antes de pôr um tile: que linha da carta acerta nele. Os tiles da preparação e os de depois do baralho não contam. */
  vaiPor(t) {
    const J = this.J, a = J.ap; a.agora = null; if (a.cen === AQ && t.group === 'core_city' && J.citiesReveladas > 0) a.agora = { dragao: true, city: true }; if (a.cen === DR && t.back === 'brown' && +t.number === 3 && t.group === 'core_non_city') a.agora = { dragao: true };
    if (a.cen !== AP || !J.round || this.excesso || !t.spaces) return; const x = s => s === 'C' ? 0 : { E: 2, NE: 1, SE: 1, W: -2, NW: -1, SW: -1 }[s];
    for (let n = 0; n < LINHAS.length; n++) { const l = LINHAS[a.linha], s = Object.keys(t.spaces).filter(s => l.includes(t.spaces[s].site)).sort((p, q) => x(p) - x(q))[0]; a.linha = (a.linha + 1) % LINHAS.length; if (s) { a.agora = { espaco: s, possui: l === SOLTOS }; return; } }
  },
  /** O que muda num espaço recém-revelado. Devolve true se já resolveu o espaço. */
  poeApoc(h, p, e, s) {
    const J = this.J, a = J.ap, x = a.agora; h.lugar = s;
    if (x?.dragao && ACIMA.includes(s)) { h.local = null; h.dragao = true; h.cores = undefined; if (x.city && s === 'C') { J.citiesReveladas++; J.cityNova = true; h.terreno = 'plains'; a.dragao.forte = p; } a.dragao.pos.push(p); return true; }
    if (x?.espaco === s && !x.possui) { h.destruido = e.site; h.local = null; this.diz(tx`Destruído ao ser revelado: ${this.site(e.site)}`, true); return true; }
    if (a.cen === FU && e.site === 'tomb' && h.tile === 'tile:core-1') { h.local = null; h.covil = true; a.dragao.pos = [p]; a.dragao.forte = p; a.dragao.covil = p; return true; }
    if (e.site === 'city' && a.cen !== CO && a.cen !== CV) { J.citiesReveladas++; J.cityNova = true; h.amiga = h.escudo = true; h.fichas = this.config.herois.map((_, i) => i); if (a.cen === FU) h.guarda = Object.entries(this.guarnicao(e.colors[0], J.niveis[J.citiesReveladas - 1])).flatMap(([cor, n]) => Array.from({ length: n }, () => ({ ...this.ficha(cor), visivel: true }))); return true; } return false;
  },
  /** Depois de pôr o tile inteiro. */
  pousTile(key, q, r) {
    const J = this.J, a = J.ap, x = a.agora, daqui = Object.keys(J.mapa).filter(p => J.mapa[p].tile === key); a.agora = null;
    if (x?.dragao) { this.diz(x.city ? tx('O Apocalypse Dragon destruiu esta city e pousou nela') : tx('O covil do Apocalypse Dragon foi revelado'), true); if (x.city) for (const p of daqui) if (this.errante(p)) this.possui(J.mapa[p].inimigos[0]); }
    if (x?.possui) { const p = daqui.find(p => J.mapa[p].lugar === x.espaco); this.possui(J.mapa[p].inimigos[0]); }
    if (a.cen === AQ && J.round) { a.revelados++; const n = a.cavaleiros.filter(c => c.visto).length; if (n < 4 && (this.forcado || a.revelados >= QUANDO[this.config.herois.length][n]) && !a.dragao.atacado) { const c = a.cavaleiros[n]; c.visto = true; c.pos = k(q, r); if (a.cavalos) c.cavalo = { ...this.ficha('brown'), visivel: true }; this.diz(tx`Surgiu: ${this.nm(c.key)} (level ${c.level})`, true); } }
  },
  possui(f) { f.posse = this.pegaPosse(); this.diz(tx`${this.nm(f.key)} está possuído`, true); },

  // ---------- onde estão ----------
  dragaoEm(p) { const d = this.J.ap?.dragao; return !!d && !d.derrotado && d.pos.includes(p); },
  ritualEm(p) { return !!this.J.ap && !!this.J.mapa[p]?.ritual; },
  apocEm(p) { return !!this.J.ap && (this.dragaoEm(p) || this.ritualEm(p)); },
  soltos() { return this.J.ap.cavaleiros.filter(c => c.pos && !c.derrotado && !c.saiu); },
  cavaleirosEm(p) { return this.J.ap ? this.soltos().filter(c => c.pos === p) : []; },
  vivas() { return Object.values(this.J.ap.cabecas).filter(c => !c.derrotado); },
  levelControle() { return Math.max(0, ...this.vivas().map(c => c.level)); },
  /** Quem tem a Tactic de menor número decide os empates. */
  decide() { const l = this.J.herois.filter(h => !h.fora); return l.reduce((a, b) => (this.def(b.tatica?.key ?? a.tatica.key).number < this.def(a.tatica.key).number ? b : a)); },
  *desempata(texto, l) { const a = this.H, t = this.T; if (l.length < 2) return l[0]?.v; this.H = this.decide(); const v = (yield* this.escolhe(texto, l)).v; this.H = a; this.T = t; return v; },
  /** Distância em espaços revelados, por qualquer terreno. */
  longe(de) { const J = this.J, d = new Map(de.map(p => [p, 0])); for (const [p, n] of d) for (const v of vizinhos(p)) if (J.mapa[v] && J.mapa[v].terreno !== 'ocean' && !d.has(v)) d.set(v, n + 1); return d; },
  /** Ainda dá para destruir o local deste espaço? */
  destrutivel(p, l) { const h = this.J.mapa[p]; return !this.dragaoEm(p) && (h.solto || SOLTOS.includes(h.local) ? l.includes('draconum') && this.errante(p) : l.includes(h.local) && !(h.local === 'monastery' && h.escudo)); },
  destroi(p) { const h = this.J.mapa[p]; for (const f of h.inimigos.splice(0)) this.devolve(f); if (h.solto) h.solto = false; else { if (!SOLTOS.includes(h.local)) h.destruido = h.local; h.local = null; } },

  // ---------- turnos ----------
  *comecoApoc() {
    const J = this.J, a = J.ap; a.turno = 0; a.atacados = []; if (a.cen !== AQ || J.round < 2 || a.cavaleiros.filter(c => c.visto).length >= Math.min(4, J.round - 1) || !J.baralhoTiles.length || a.dragao.atacado) return;
    const l = this.lugares(this.def(J.baralhoTiles[0]).back, 2), perto = ([x, y]) => Math.min(...J.herois.filter(h => !h.fora).map(h => distancia(centro(x, y), h.pos))), m = Math.max(...l.map(perto)); if (!l.length) return;
    const v = yield* this.desempata(tx('Um cavaleiro está chegando: onde revelar o próximo tile?'), l.filter(x => perto(x) === m).map(x => ({ texto: tx('Revelar aqui'), espaco: centro(...x), v: x }))), key = J.baralhoTiles.shift(); this.forcado = true; this.excesso = false; this.poeTile(key, ...v); this.forcado = false; this.trava(tx('um tile foi revelado')); this.diz(tx`Revelado no começo do Round: ${this.nm(key)}`, true);
  },
  *turnoApoc() { const a = this.J.ap; if (a.cen === FU) yield* this.turnoFuria(); else if (a.cen === DR) yield* this.turnoDragao(); else if (a.cen === AQ) for (const c of this.soltos().sort((x, y) => a.cavaleiros.indexOf(x) - a.cavaleiros.indexOf(y))) yield* this.turnoCavaleiro(c); },
  *turnoCavaleiro(c) {
    const J = this.J, d = this.longe([c.pos]); let l = []; for (const g of CAVALEIROS[c.n].busca) { l = [...d.keys()].filter(p => this.destrutivel(p, g)); if (l.length) break; } if (!l.length) return this.diz(tx`${this.nm(c.key)} não achou o que destruir`, true);
    const m = Math.min(...l.map(p => d.get(p))), alvo = yield* this.desempata(tx`${this.nm(c.key)}: para qual destes locais ele vai?`, l.filter(p => d.get(p) === m).map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p }))), t = this.longe([alvo]);
    for (let n = 0; n < 2 && c.pos !== alvo; n++) c.pos = vizinhos(c.pos).find(p => t.get(p) === t.get(c.pos) - 1); this.trava(tx('os cavaleiros andaram')); if (c.pos !== alvo) return this.diz(tx`${this.nm(c.key)} foi na direção de ${this.nomeEspaco(alvo)}`, true);
    const quem = this.nomeEspaco(alvo), cb = J.ap.cabecas[c.n]; this.destroi(alvo); c.destruiu++; if (!cb.derrotado) cb.level = Math.min(12, cb.level + 1); this.diz(tx`${this.nm(c.key)} destruiu ${quem}. ${this.nm(cb.key)}: level ${cb.level}`, true);
    if (c.destruiu === 4) { this.tiraCavaleiro(c); this.diz(tx`${this.nm(c.key)} terminou o que veio fazer e foi embora`, true); } else if (c.level > 1) c.level--;
  },
  /** Que alvo da Fury há neste espaço, se houver: o covil não conta como tomb. */
  alvoFuria(p) { const h = this.J.mapa[p]; if (this.errante(p)) return h.inimigos[0].cor === 'red' ? 'draconum' : 'orc_marauders'; return TODOS.includes(h.local) && !SOLTOS.includes(h.local) && !(h.local === 'monastery' && h.escudo) ? h.local : null; },
  *turnoFuria() {
    const J = this.J, dr = J.ap.dragao; if (dr.derrotado) return; this.trava(tx('o Dragon jogou')); if (dr.pos.length) return this.levantaVoo();
    const p = dr.alvo, t = dr.tipo, h = J.mapa[p]; dr.pos = [p]; dr.alvo = null; dr.forte = null; this.diz(tx`O Apocalypse Dragon pousou: ${p === dr.covil ? tx('covil') : this.nomeEspaco(p)}`, true);
    if (J.herois.some(x => !x.fora && x.pos === p)) { yield* this.furiaAtaca(p); if (!dr.derrotado) { this.trava(tx('o Dragon jogou')); this.levantaVoo(); } return; }
    if (t === 'covil') dr.forte = p; else if (h.local === 'city' && h.guarda?.length) {
      const f = x => this.def(x.key).fame, m = Math.min(...h.guarda.map(f)), l = h.guarda.filter(x => f(x) === m), x = l[this.sorteia(l.length)]; h.guarda.splice(h.guarda.indexOf(x), 1); this.devolve(x); this.diz(tx`A city perdeu um defensor: ${this.nm(x.key)}`, true); if (!h.guarda.length) dr.forte = p;
    } else { const quem = this.nomeEspaco(p), city = h.local === 'city'; if (SOLTOS.includes(t) ? this.errante(p) : h.local) { this.destroi(p); if (city) { h.escudo = h.amiga = false; h.fichas = undefined; h.terreno = 'plains'; } this.diz(tx`O Apocalypse Dragon destruiu ${quem}`, true); } }
    this.sobeCabeca(CRESCE[Object.keys(ALVOS).find(c => ALVOS[c].includes(t))] ?? this.menorCabeca());
  },
  menorCabeca() { const c = this.J.ap.cabecas, v = n => c[n].derrotado ? 0 : c[n].level; return MENOR.reduce((a, b) => (v(b) < v(a) ? b : a)); },
  sobeCabeca(n) { const c = this.J.ap.cabecas[n], volta = c.derrotado; c.level = volta ? 1 : Math.min(12, c.level + 1); c.derrotado = false; this.diz(volta ? tx`${this.nm(c.key)} voltou: level ${c.level}` : tx`${this.nm(c.key)}: level ${c.level}`, true); },
  /** Turno pousado: o dado marca o próximo alvo e o Dragon sai do mapa. */
  levantaVoo() {
    const J = this.J, a = J.ap, dr = a.dragao, de = dr.pos[0], cor = this.rolaDado(false), lista = cor === 'black' ? TODOS : ALVOS[cor], ab = xy(Object.keys(J.tiles).find(x => J.tiles[x] === J.mapa[de].tile)), perto = [ab, ...tilesVizinhos(...ab)].map(x => J.tiles[k(...x)]).filter(Boolean);
    const cheia = n => a.cabecas[n].level >= 12 && !a.cabecas[n].derrotado, demais = cor === 'black' ? QUATRO.some(cheia) : cheia(CRESCE[cor] ?? this.menorCabeca()), acabou = cor !== 'red' && Object.values(J.mapa).filter(h => h.destruido).length >= 16;
    let l = demais || acabou ? [] : Object.keys(J.mapa).filter(p => p !== de && perto.includes(J.mapa[p].tile)).map(p => ({ p, t: this.alvoFuria(p), d: distancia(de, p) })).filter(x => lista.includes(x.t));
    for (const f of [x => x.d, x => lista.indexOf(x.t)]) { const m = Math.min(...l.map(f)); l = l.filter(x => f(x) === m); } const x = l.length ? l[this.sorteia(l.length)] : { p: dr.covil, t: 'covil' };
    dr.pos = []; dr.forte = null; dr.alvo = x.p; dr.tipo = x.t; dr.dado = cor; this.diz(tx`O Apocalypse Dragon levantou voo. Dado ${COR_M[cor]}: vai pousar em ${x.t === 'covil' ? tx('covil') : this.nomeEspaco(x.p)}`, true);
  },
  /** O Dragon pousou onde há heróis. Numa city com vários, as cabeças são sorteadas, uma de cada vez, a partir do último na ordem do Round. */
  *furiaAtaca(p) {
    const J = this.J, l = J.ordem.map(i => J.herois[i]).filter(h => !h.fora && h.pos === p), partes = new Map(l.map(h => [h, []])), tras = [...l].reverse(); this.embaralha(this.vivas()).forEach((c, i) => partes.get(tras[i % l.length]).push(c));
    for (const H of l) {
      if (this.vivas().every(c => c.tirados >= c.level)) break; const antes = [this.H, this.T], alvos = partes.get(H); this.H = H; this.T = this.novoTurno(); this.diz(tx`O Apocalypse Dragon ataca ${H.nome}`, true);
      const v = (yield* this.escolhe(tx`O Apocalypse Dragon pousou no seu espaço e ataca você com: ${[...alvos.map(c => `${this.nm(c.key)} (${c.level})`), `${this.nm('cabeca:control')} (${this.levelControle()})`].join(', ')}. Como lutar?`, [...(!H.ordemVirada && H.mao.some(x => x.key !== 'wound') ? [{ tipo: 'acao', texto: tx('Lutar, jogando o seu próximo turno agora'), v: 2 }] : []), { tipo: 'acao', texto: tx('Lutar sem gastar o turno (sem dado da Source nem Skill de turno)'), v: 1, confirma: 1 }])).v;
      if (v === 2) { H.ordemVirada = true; this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); while (!(yield* this.janela(tx('O Dragon ataca: prepare-se para a luta'), [{ tipo: 'fase', texto: tx('Começar a luta'), fim: true }]))); } else { this.T.dados = 0; this.T.soDefesa = true; }
      this.T.podeMover = false; yield* this.combate({ inimigos: this.cabecasEm(p, alvos) }); if (v === 2) yield* this.encerra(true); else { H.descarte.push(...H.jogo.splice(0)); for (const x in H.manas) H.manas[x] = 0; } [this.H, this.T] = antes;
    }
    this.desceCabecas();
  },
  tiraCavaleiro(c) { c.saiu = true; c.pos = null; if (c.cavalo) { this.devolve(c.cavalo); c.cavalo = null; } },
  *turnoDragao() {
    const J = this.J, a = J.ap, dr = a.dragao; if (dr.atacado || dr.derrotado) return; const que = PLANO[this.config.herois.length][a.turno++] ?? 'L'; if (que === '-') return this.diz(tx('O Apocalypse Dragon só observa'), true); if (que === 'L') return yield* this.dragaoDestroi();
    const faltam = J.herois.filter((h, i) => !h.fora && !a.atacados.includes(i)); if (!faltam.length) return; const fora = h => !!J.mapa[h.pos] && (J.mapa[h.pos].local === 'portal' || J.mapa[h.pos].portal), l = faltam.filter(h => !fora(h));
    if (!l.length) { const h = yield* this.desempata(tx('O Dragon não achou ninguém: quem já conta como atacado neste Round?'), faltam.map(h => ({ texto: h.nome, v: h }))); a.atacados.push(J.herois.indexOf(h)); return yield* this.dragaoDestroi(); }
    const d = this.longe(dr.pos.length ? dr.pos : ['0,0']), n = h => d.get(h.pos) ?? 99, m = (dr.pos.length ? Math.min : Math.max)(...l.map(n)), alvo = yield* this.desempata(tx('Quem o Apocalypse Dragon ataca?'), l.filter(h => n(h) === m).map(h => ({ texto: h.nome, v: h }))); a.atacados.push(J.herois.indexOf(alvo)); yield* this.dragaoAtaca(alvo);
  },
  *dragaoDestroi() {
    const J = this.J, dr = J.ap.dragao, d = this.longe(dr.pos.length ? dr.pos : ['0,0']), l = [...d.keys()].filter(p => this.destrutivel(p, [...VILAS, ...TORRES, ...SOLTOS])); if (!l.length) return this.diz(tx('O Apocalypse Dragon não achou o que destruir'), true);
    const m = (dr.pos.length ? Math.min : Math.max)(...l.map(p => d.get(p))), p = yield* this.desempata(tx('Qual destes locais o Apocalypse Dragon destrói?'), l.filter(p => d.get(p) === m).map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p }))), quem = this.nomeEspaco(p); this.destroi(p); this.trava(tx('o Dragon jogou')); this.diz(tx`O Apocalypse Dragon destruiu ${quem}`, true);
  },
  /** Ataque do alto: as quatro cabeças, no level do Round, e ninguém consegue feri-las. */
  *dragaoAtaca(H) {
    const J = this.J, n = J.round, antes = [this.H, this.T]; this.H = H; this.T = this.novoTurno(); this.trava(tx('o Dragon jogou')); this.diz(tx`O Apocalypse Dragon ataca ${H.nome}`, true);
    const v = (yield* this.escolhe(tx`O Apocalypse Dragon ataca você: quatro cabeças no level ${n}, que não podem ser feridas. Como se defender?`, [...(!H.ordemVirada && H.mao.some(x => x.key !== 'wound') ? [{ tipo: 'acao', texto: tx('Lutar, jogando o seu próximo turno agora'), v: 2 }] : []), { tipo: 'acao', texto: tx('Lutar só com a defesa (sem dado da Source nem Skill de turno)'), v: 1, confirma: 1 }])).v;
    if (v === 2) { H.ordemVirada = true; this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); while (!(yield* this.janela(tx('O Dragon ataca: prepare-se para a luta'), [{ tipo: 'fase', texto: tx('Começar a luta'), fim: true }]))); } else { this.T.dados = 0; this.T.soDefesa = true; }
    const l = yield* this.abrigo([...QUATRO]); if (l.length) yield* this.combate({ inimigos: l.map(x => this.montaCabeca({ n: x, key: `cabeca:${x}`, level: n }, { voo: true })) }); else this.T.podeMover = false;
    if (l.length < 4) { const h = J.mapa[H.pos]; if (h.local !== 'city') { const quem = this.nomeEspaco(H.pos); this.destroi(H.pos); this.diz(tx`O Apocalypse Dragon destruiu ${quem}`, true); } }
    this.fama(n); if (v === 2) yield* this.encerra(true); else { H.descarte.push(...H.jogo.splice(0)); for (const x in H.manas) H.manas[x] = 0; } [this.H, this.T] = antes;
  },
  /** O local onde o herói está segura algumas cabeças, mas acaba destruído (menos a city). */
  *abrigo(l) {
    const h = this.J.mapa[this.H.pos], s = h.local, n = [...FORTES, 'crystal_mine', 'deep_mine'].includes(s) ? 2 : ['village', 'oasis', 'refugee_camp'].includes(s) || (s === 'monastery' && !h.escudo) ? 1 : 0, glade = s === 'magical_glade' && !h.portal, some = s === 'city' ? '' : tx(' (o local será destruído)');
    for (let i = 0; i < (glade ? 4 : n); i++) { const ops = l.filter(x => !glade || this.podePagar([COR_CABECA[x]])).map(x => ({ texto: `${this.nm(`cabeca:${x}`)}${glade ? tx`: 1 mana ${COR_M[COR_CABECA[x]]}` : ''}`, v: x })); if (!ops.length) break; const x = (yield* this.escolhe(tx`${this.site(s)}: impedir qual cabeça de atacar?${some}`, [...ops, { texto: i ? tx('Nenhuma outra') : tx('Nenhuma'), v: null, confirma: 1 }])).v; if (!x) break; if (glade) yield* this.pagar([COR_CABECA[x]]); l.splice(l.indexOf(x), 1); } return l;
  },
  /** Against the Horsemen: 2 espaços para o centro no fim de cada Round; no fim do terceiro, o ritual. */
  *fimDoRoundApoc() {
    const J = this.J, a = J.ap; if (a.cen !== CV || J.round >= J.rounds || this.acabou()) return; const O = '0,0', d = p => distancia(p, O);
    for (const c of this.soltos()) for (let n = 0; n < 2 && c.pos !== O; n++) c.pos = yield* this.desempata(tx`${J.mapa[c.pos] ? this.nm(c.key) : tx('Cavaleiro ainda não visto')} anda para o centro: por onde?`, vizinhos(c.pos).filter(p => d(p) < d(c.pos)).map(p => ({ texto: J.mapa[p] ? this.nomeEspaco(p) : tx('Espaço não revelado'), espaco: p, v: p })));
    this.trava(tx('os cavaleiros andaram')); this.diz(tx('Os cavaleiros se aproximaram do centro'), true); if (!this.soltos().some(c => c.pos === O)) return;
    J.mapa[O].portal = false; J.mapa[O].ritual = true; this.diz(tx('Os cavaleiros começaram o ritual e o portal se fechou'), true); for (const h of J.herois) if (h.pos === O && !h.fora) { h.fora = true; this.diz(tx`${h.nome} estava no portal e saiu do jogo`, true); }
    if (J.herois.every(h => h.fora)) { J.perdeu = tx('o portal fechou com todos dentro'); this.diz(J.perdeu, true); }
  },

  // ---------- combate ----------
  montaCabeca(c, { voo, forte } = {}) {
    const [armor, res, vs, el, h] = CABECAS[c.n][c.level - 1], hab = [].concat(h ?? []), ct = voo ? null : CONTROLE[this.levelControle() - 1], id = ++this.ids;
    return { id, f: { id, key: c.key, cor: null, visivel: true }, key: c.key, nome: this.nm(c.key), level: c.level, ...(voo ? { chefe: true } : { lider: c }), armor, fame: 0, hab: ['arcane_immunity', ...hab], res: [...res], res0: [...res], ataques: vs.map(v => ({ value: v + (ct?.mais ?? 0), element: el, hab: [...hab] })), local: !!forte, errante: null, derrotado: false };
  },
  /** A cabeça do Controle: ataca, invoca ou ajuda as outras, mas nunca é alvo. */
  montaControle() {
    const level = this.levelControle(), c = CONTROLE[level - 1], id = ++this.ids, key = 'cabeca:control';
    return { id, f: { id, key, cor: null, visivel: true }, key, nome: this.nm(key), level, chefe: true, controle: true, armor: 0, fame: 0, hab: ['arcane_immunity'], res: [], res0: [], ataques: typeof c === 'number' ? [{ value: c, element: 'psychic', hab: [] }] : Array.isArray(c) ? c.map(x => ({ invoca: x, possuida: true })) : [], local: false, errante: null, derrotado: false };
  },
  cabecasEm(p, l = this.vivas()) { return [...l.map(c => this.montaCabeca(c, { forte: p === this.J.ap.dragao.forte })), this.montaControle()]; },
  /** Com o level 1 das quatro marcado, a do Controle não ataca. */
  calaControle() { if (this.vivas().every(c => c.tirados >= c.level)) for (const i of this.C.inimigos) if (i.controle) i.derrotado = true; },
  montaCavaleiro(c, forte) {
    const { el, hab, res, v } = CAVALEIROS[c.n], [attack, armor, fame] = v[c.level - 1], id = ++this.ids, l = [{ id, f: { id, key: c.key, cor: null, visivel: true }, key: c.key, nome: this.nm(c.key), level: c.level, cavaleiro: c, armor, fame, hab: [hab], res: [...res], res0: [...res], ataques: [{ value: attack, element: el, hab: [hab] }], local: !!forte, errante: null, derrotado: false }];
    if (c.cavalo) l.push(Object.assign(this.monta(c.cavalo, { fortificado: forte }), { montaria: c })); return l;
  },
  caiuCavaleiro(i) { const c = i.cavaleiro; c.derrotado = true; c.por = this.eu; c.pos = null; this.ganhaFicha('apocalypse_cult'); },
  /** O cavalo que ficou sem cavaleiro vai embora. */
  soltaCavalos(l) { for (const i of l) if (i.montaria?.derrotado && i.montaria.cavalo) { this.devolve(i.montaria.cavalo); i.montaria.cavalo = null; } if (this.J.mapa['0,0'].ritual && !this.soltos().length) this.J.mapa['0,0'].ritual = false; },
  /** Um cavaleiro no mesmo espaço pode entrar em qualquer luta do herói ali. */
  *chamaCavaleiros(l) { for (const c of this.cavaleirosEm(this.H.pos)) if (!this.ritualEm(this.H.pos) && !l.some(i => i.cavaleiro === c) && (yield* this.escolhe(tx`Lutar também contra ${this.nm(c.key)} (level ${c.level})?`, [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) l.push(...this.montaCavaleiro(c)); },
  /** Quem é invocado pela cabeça do Controle vem possuído. */
  possuiInvocado(i, a) { const q = this.pegaPosse(), [, , , attack, , psi] = POSSES.find(x => x[0] === q); a.ficha.posse = q; a.value = Math.max(0, a.value + attack); if (psi) i.ataques.push({ eraInvocado: true, value: psi, element: 'psychic', hab: [], nome: `${a.nome}, ${tx('mente')}` }); },
  /** Vários alvos com level no mesmo Ataque: um level de cada, e o que sobrar vai para quem a pessoa escolher. */
  *reparteLevels(g, lids, r) {
    const m = new Map(lids.map(L => [L, 1])); let sobra = r.total - r.needed;
    for (;;) { const l = lids.filter(L => L.armor <= sobra && L.lider.level - L.lider.tirados > m.get(L)); if (!l.length) return m; const L = (yield* this.escolhe(tx`Sobram ${sobra} de Ataque: tirar mais 1 level de qual?`, l.map(L => ({ texto: tx`${L.nome} (já ${m.get(L)})`, inimigo: L.id, v: L })))).v; m.set(L, m.get(L) + 1); sobra -= L.armor; }
  },
  desceCabecas() {
    const J = this.J, d = J.ap.dragao; for (const c of this.vivas()) if (c.tirados) { c.level -= c.tirados; c.tirados = 0; if (c.level <= 0) { c.derrotado = true; this.diz(tx`${this.nm(c.key)}: derrotada de vez`, true); } else this.diz(tx`${this.nm(c.key)}: agora no level ${c.level}`, true); }
    if (!this.vivas().length && !d.derrotado) { d.derrotado = true; for (const p of d.pos) J.mapa[p].dragao = false; this.diz(tx('O Apocalypse Dragon foi derrotado'), true); }
  },
  primeiroAtaque() { const a = this.J.ap; if (!a.dragao || a.dragao.atacado || a.cen === FU) return; a.dragao.atacado = true; const l = this.soltos(); for (const c of l) this.tiraCavaleiro(c); if (l.length) this.diz(tx('Os cavaleiros que restavam foram embora'), true); },
  /** Entrou num espaço do Dragon ou na glade do ritual. */
  *lutaApoc({ p, prov }) {
    const dr = this.dragaoEm(p), ja = [...prov]; if (dr) this.primeiroAtaque(); const l = dr ? this.cabecasEm(p) : this.cavaleirosEm(p).flatMap(c => this.montaCavaleiro(c, true)); for (const x of prov) l.push(...this.montaErrantes(x)); yield* this.juntaPerseguidores(l, ja, true); yield* this.chama(l, ja);
    yield* this.combate({ inimigos: l, assalto: !dr }); if (dr) this.desceCabecas(); if (this.apocEm(p)) this.diz(tx('A luta não terminou: é preciso sair daí'));
  },
  portasDo(p, H) { const v = vizinhos(H.pos); return this.dragaoEm(p) ? this.J.ap.dragao.pos.filter(x => v.includes(x)) : v.includes(p) ? [p] : []; },
  convidaveisApoc(p) { return this.outros.filter(o => !o.fora && this.portasDo(p, o).length && !o.ordemVirada && o.mao.some(x => x.key !== 'wound')); },
  podeConjuntoApoc(p) { const c = this.custo(p); return c !== null && this.T.move >= c && (this.dragaoEm(p) ? this.vivas() : this.cavaleirosEm(p)).length > 1 && this.convidaveisApoc(p).length > 0; },
  /** Ataque conjunto ao Dragon ou aos cavaleiros do ritual: cada um enfrenta a sua parte, sorteada. */
  *conjuntoApoc(p) {
    const J = this.J, dr = this.dragaoEm(p), quem = dr ? tx('o Apocalypse Dragon') : tx('os cavaleiros'), alvos = dr ? this.vivas() : this.cavaleirosEm(p), eu = this.H, meuT = this.T, partes = []; let resta = alvos.length - 1;
    for (const o of this.convidaveisApoc(p)) { if (!resta) break; const n = (yield* this.escolhe(tx`Ataque conjunto contra ${quem}: ${alvos.length} para dividir. Quantos ficam com ${o.nome}?`, [...Array.from({ length: resta }, (_, i) => ({ texto: String(i + 1), v: i + 1 })), { texto: tx`Não convidar ${o.nome}`, v: 0 }])).v; if (n) { partes.push([o, n]); resta -= n; } }
    if (!partes.length) return false; const resumo = [`${eu.nome} ${resta + 1}`, ...partes.map(([o, n]) => `${o.nome} ${n}`)].join(', ');
    for (const [o] of partes) if (!(yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`${eu.nome} propõe um ataque conjunto contra ${quem}: ${resumo}. Se aceitar, você luta agora e perde o seu próximo turno.`, [{ texto: tx('Aceitar'), v: 1 }, { texto: tx('Recusar'), v: 0 }])).v; }))) { this.diz(tx`${o.nome} recusou o assalto conjunto`, true); return false; }
    this.diz(tx`Ataque conjunto contra ${quem}: ${resumo}`, true); for (const [o] of partes) o.ordemVirada = true; if (dr) this.primeiroAtaque();
    const l = this.embaralha([...alvos]), pos = J.ordem.indexOf(this.eu), vem = i => (J.ordem.indexOf(J.herois.indexOf(i)) - pos + J.ordem.length) % J.ordem.length; this.trava();
    const gente = [[eu, resta + 1], ...partes.sort((a, b) => vem(a[0]) - vem(b[0]))].map(([H, n]) => ({ H, de: H.pos, alvos: l.splice(0, n) }));
    for (const g of gente) {
      this.H = g.H; if (g.H === eu) this.T = meuT; else { this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); } const T = g.T = this.T; T.conjunto = true; let para = null;
      for (;;) { const ops = this.portasDo(p, g.H).filter(x => { const c = this.custo(x); return c !== null && c <= T.move; }), o = yield* this.janela(tx`Ataque conjunto: jogue Move para entrar. Seus alvos: ${g.alvos.map(x => this.nm(x.key)).join(', ')}. Move: ${T.move}`, [...ops.map(x => ({ tipo: 'acao', texto: tx`Atacar por ${this.nomeEspaco(x)} (${this.custo(x)})`, espaco: x, v: x })), { tipo: 'fim', texto: tx('Desistir do assalto'), v: null }]); if (o) { para = o.v; break; } }
      T.agiu = true; if (!para) { T.podeMover = false; continue; } const prov = this.provoca(g.de, para), ja = [...prov]; T.move -= this.custo(para); g.entrou = true; g.H.pos = para; T.caminho.push(g.de);
      const x = dr ? this.cabecasEm(para, g.alvos) : g.alvos.flatMap(c => this.montaCavaleiro(c, true)); for (const y of prov) x.push(...this.montaErrantes(y)); yield* this.juntaPerseguidores(x, ja, true); yield* this.chama(x, ja); yield* this.combate({ inimigos: x, assalto: !dr });
    }
    this.H = eu; this.T = meuT; if (dr) this.desceCabecas(); const ganhou = !this.apocEm(p); if (!ganhou) this.diz(tx('O assalto conjunto falhou: todos voltam'), true); for (const g of gente) if (g.entrou && !(ganhou && g.H === eu)) { g.H.pos = g.de; g.T.caminho.pop(); }
    for (const g of gente) { this.H = g.H; this.T = g.T; yield* this.encerra(true); } this.H = eu; this.T = meuT; return true;
  },

  // ---------- ações ----------
  acoesApoc(h) {
    const J = this.J, l = [], p = this.H.pos; for (const c of this.cavaleirosEm(p)) l.push({ tipo: 'acao', texto: tx`Lutar contra ${this.nm(c.key)} (level ${c.level})`, a: 'cavaleiro', c });
    if (J.ap.cen === AP) for (const q of [p, ...vizinhos(p)]) { const s = J.mapa[q]?.destruido; if (s && (q === p || CONSERTO[s].perto)) l.push({ tipo: 'acao', texto: tx`Restaurar: ${this.site(s)} (${this.pedeConserto(s)})`, a: 'restaurar', p: q, espaco: q }); } return l;
  },
  *fazAcaoApoc(o) { if (o.a === 'cavaleiro') { const l = this.montaCavaleiro(o.c); yield* this.chama(l, []); yield* this.combate({ inimigos: l }); } if (o.a === 'restaurar') yield* this.restaura(o.p); },
  pedeConserto(s) { const c = CONSERTO[s]; return [c.block && tx`Block ${c.block}`, c.attack && tx`Attack ${c.attack}`, c.influence && tx`Influence ${c.influence}`, c.mana === 'spell' && tx('1 mana da cor de uma Spell da oferta'), c.mana === 'basica' && tx('1 mana básica')].filter(Boolean).join(' + '); },
  /** Junta o que o conserto pede, uma coisa de cada vez, jogando cartas como sempre. */
  *restaura(p) {
    const J = this.J, H = this.H, T = this.T, h = J.mapa[p], s = h.destruido, c = CONSERTO[s], falta = { texto: tx('Desistir'), tipo: 'fim', sai: true }, um = v => typeof v === 'function' ? v({ i: { hab: [], res: [] }, a: { element: 'physical', value: 0 } }) : v; let ok = true;
    if (c.influence) { T.restaurando = true; for (;;) { const o = yield* this.janela(tx`Restaurar ${this.site(s)}: Influence ${T.influence} de ${c.influence}`, [...(T.influence >= c.influence ? [{ tipo: 'acao', texto: tx`Pagar ${c.influence} de Influence`, vai: true }] : []), falta]); if (o) { ok = !o.sai; break; } } T.restaurando = false; T.influence = 0; }
    if (ok && (c.block || c.attack)) {
      const bl = !!c.block, pede = c.block ?? c.attack; this.C = { inimigos: [], p: null, units: 'all', noturno: false, fase: bl ? 'block' : 'attack', feridas: 0, assalto: false, pagos: [], derrotadosFase: [], obra: true }; T.ataque = []; T.bloqueio = []; const tem = () => bl ? soma(T.bloqueio.map(b => um(b.value))) : soma(this.partes().map(x => x.value));
      for (;;) { const n = tem(), o = yield* this.janela(bl ? tx`Restaurar ${this.site(s)}: Block ${n} de ${pede}` : tx`Restaurar ${this.site(s)}: Attack ${n} de ${pede}`, [...(n >= pede ? [{ tipo: 'acao', texto: tx('Usar no conserto'), vai: true }] : []), falta]); if (o) { ok = !o.sai; break; } }
      this.C = null; T.ataque = []; T.bloqueio = []; T.move = 0; T.influence = 0; T.naFase = []; for (const x of T.fimCombate.splice(0)) yield* this.fazer(x.e.effects, x.c);
    }
    let cor = null; if (ok && c.mana) { const l = (c.mana === 'spell' ? [...new Set(J.ofertaSpells.flatMap(x => this.def(x).color))] : BASICAS).filter(x => this.podePagar([x])); if (!l.length) { ok = false; this.diz(tx('Faltou a mana para restaurar')); } else { cor = yield* this.escolheCor(tx('Pagar qual cor?'), l); yield* this.pagar([cor]); } }
    if (!ok) return; h.local = s; h.destruido = null; H.restos++; this.diz(tx`Restaurou: ${this.site(s)}`); if (c.perto) this.reputacao(1); if (['keep', 'mage_tower'].includes(s)) { this.conquista(p); this.fama(1); }
    if (s === 'magical_glade') this.cristal(cor); if (['crystal_mine', 'deep_mine'].includes(s)) this.cristal(yield* this.escolheCor(tx('Mina: qual cristal?'), h.cores));
    if (s === 'monastery') { this.poeAcaoNasUnits(); this.trava(); const l = [...new Set(J.ofertaUnits)].filter(x => this.def(x).type !== 'unit'); if (l.length) { const x = (yield* this.escolhe(tx('Escolha uma Advanced Action'), l.map(x => ({ texto: this.nm(x), carta: x, v: x })))).v; J.ofertaUnits.splice(J.ofertaUnits.indexOf(x), 1); H.deck.unshift(this.nova(x)); this.diz(tx`Ficou com ${this.nm(x)}`); } }
  },

  // ---------- Council versus Apocalypse ----------
  /** Este keep ou mage tower conquistado vale como meu? */
  meuForte(h) { return h.dono === this.eu || (this.J.ap?.cen === CO && this.H.lado !== 'livre' && h.lado === this.H.lado); },
  /** City da própria facção, ainda não conquistada, onde o herói não feriu ninguém. */
  aliada(h) { return this.J.ap?.cen === CO && h.local === 'city' && !h.escudo && ({ blue: 'council', red: 'apocalypse' }[h.cores[0]] ?? '') === this.H?.lado && !h.fichas.includes(this.eu); },
  /** Quem defende um keep ou mage tower de outra pessoa. */
  defensorDe(h) { const f = this.ficha(h.local === 'mage_tower' ? 'violet' : 'gray'), de = { council: 'council_of_the_void', apocalypse: 'apocalypse_cult' }[h.lado]; if (this.J.ap?.cen === CO && de) { f.posse = this.pegaPosse(); f.posseDe = de; } return f; },

  // ---------- fim e pontos ----------
  andaresFeitos() { return Object.values(this.J.mapa).filter(h => ANDARES.includes(h.local)).map(h => ({ h, n: Object.entries(h.marcas ?? {}) })); },
  restosTotal() { return soma(this.J.herois.map(h => h.restos ?? 0)); },
  apocPronto() {
    const J = this.J, a = J.ap; if (a.cen === CV) return a.cavaleiros.every(c => c.derrotado); if (a.dragao) return a.dragao.derrotado; if (a.cen === CO) return J.citiesConquistadas >= 2;
    const l = this.andaresFeitos().filter(x => x.n.length), z = l.filter(x => x.h.local === 'ziggurat').length, p = l.filter(x => x.h.local === 'pyramid').length; return this.restosTotal() >= a.alvo && p > 0 && z >= (this.varios ? 2 : 1) && (!this.varios || soma(l.map(x => x.n.length)) >= a.alvo);
  },
  /** Council versus Apocalypse: os Shields de cada lado saem da city do próprio lado antes da conta. */
  antesDosPontos() { const J = this.J; if (J.ap.cen === CO) for (const h of Object.values(J.mapa)) if (h.local === 'city' && h.fichas) { const l = { blue: 'council', red: 'apocalypse' }[h.cores[0]]; if (l) h.fichas = h.fichas.filter(i => J.herois[i].lado !== l); } },
  premiaApoc(placar) {
    const J = this.J, a = J.ap, titulo = (nome, v, ganha, empata) => { const m = Math.max(...v), g = placar.filter((_, i) => v[i] === m); if (m > 0) for (const x of g) x.pontos.push([tx`Título: ${nome}${g.length > 1 ? tx(' (empate)') : ''}`, g.length > 1 ? empata : ganha]); }, dá = (t, v) => placar.forEach((x, i) => x.pontos.push([t, v[i]]));
    if (a.cen === AP) { const r = placar.map(x => 3 * J.herois[x.heroi].restos), s = placar.map(x => soma(this.andaresFeitos().flatMap(({ h, n }) => n.filter(y => y[1] === x.heroi).map(y => +y[0] * (h.local === 'pyramid' ? 2 : 1))))); dá(tx('Locais restaurados'), r); titulo(tx('Greatest Restorer'), r, 5, 2); dá(tx('Andares conquistados'), s); titulo(tx('Greatest Ascender'), s, 5, 2); }
    if (a.cen === CV) { const v = placar.map(x => 6 * a.cavaleiros.filter(c => c.por === x.heroi).length); dá(tx('Cavaleiros derrotados'), v); titulo(tx('Greatest Horseman Slayer'), v, 6, 3); }
    if (a.dragao) for (const c of Object.values(a.cabecas)) { const cv = a.cavaleiros.find(x => x.n === c.n), l = placar.map(x => { const m = Object.entries(c.marcas).filter(y => y[1] === x.heroi).map(y => +y[0]); return { n: m.length + (cv?.por === x.heroi ? cv.level : 0), topo: Math.max(0, ...m) }; }); dá(this.nm(c.key), l.map(x => x.n)); titulo(tx`Matador: ${this.nm(c.key)}`, l.map(x => x.n * 100 + x.topo), 5, a.cen === FU ? 3 : 5); }
    if (a.cen === CO) for (const [cor, lado] of [['blue', 'apocalypse'], ['red', 'council']]) { if (!Object.values(J.mapa).some(h => h.local === 'city' && h.cores[0] === cor && h.escudo)) continue; const g = placar.filter(x => J.herois[x.heroi].lado === lado); for (const x of placar) { const v = g.includes(x) ? Math.floor(24 / g.length) : J.herois[x.heroi].lado === 'livre' ? 12 : 0; if (v) x.pontos.push([cor === 'blue' ? tx('A city azul caiu') : tx('A city vermelha caiu'), v]); } }
  },
  pontosApoc() {
    const J = this.J, a = J.ap, p = [], tudo = this.apocPronto(), todos = () => J.herois.every((_, i) => a.cavaleiros.some(c => c.por === i)), mortos = a.cavaleiros.filter(c => c.derrotado).length, aqui = a.cen === AQ;
    if (a.cen === AP) { const l = this.andaresFeitos(); p.push([tx('Locais restaurados'), 3 * this.restosTotal()], [tx('Andares conquistados'), 5 * (J.coop ? soma(l.map(x => x.n.length)) : l.filter(x => x.n.length).length)], [tx('Tudo cumprido'), tudo ? 15 : 0]); }
    if (a.cavaleiros.length) { p.push([tx('Cavaleiros derrotados'), (aqui ? 3 : 4) * mortos]); if (J.coop) p.push([tx('Cada jogador derrotou um cavaleiro'), todos() ? aqui ? 5 : 6 : 0]); if (!aqui) p.push([tx('Os quatro cavaleiros derrotados'), tudo ? 15 : 0]); }
    if (a.dragao) p.push([tx('Cabeças derrotadas'), 5 * Object.values(a.cabecas).filter(c => c.derrotado).length], [tx('O Apocalypse Dragon foi derrotado'), tudo ? 15 : 0]); return p;
  },
};
