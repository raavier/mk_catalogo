// General Volkare: exército, turno dele, ataque, assalto e defesa. Vale nos cenários Volkare's Return e Volkare's Quest.
import { tx } from '../idioma.js?v=43'; import { centro, DIR, distancia, k, vizinhos, xy } from './mapa.js?v=43';
const BASICAS = ['red', 'blue', 'white', 'green'], RODA = ['E', 'NE', 'NW', 'W', 'SW', 'SE'], ELITE = ['white', 'red'], CORES = { cinza: 'gray', branco: 'white', vermelho: 'red', verde: 'green' };
// A carta de cada cenário fica encaixada girada 60° em relação ao mapa (ver os desenhos das págs. 12 e 15): as setas dela, já no mapa, são estas.
export const SETAS = { volkares_return: { green: 'SE', blue: 'E', white: 'NE' }, volkares_quest: { green: 'W', blue: 'SW', white: 'SW' } }; SETAS.war_of_four = SETAS.volkares_quest;
// Volkare's Quest: tiles virados para baixo, por número de jogadores (pág. 15). Os três ao lado do portal já começam revelados.
const VERDES = [[1, 1], [2, 1], [2, 0], [3, -1], [2, -1]], MARRONS = [[4, 1], [3, 1], [4, 0], [5, -1], [4, -1]], QUEST = { 1: [VERDES, [...MARRONS, [3, 0]]], 2: [[...VERDES, [3, 0]], MARRONS], 3: [[...VERDES, [3, 0], [3, -2], [2, -2]], [...MARRONS, [5, -2], [4, -2]]], 4: [[...VERDES, [3, 0], [3, -2], [2, -2], [4, -2]], [...MARRONS, [5, -2]]] };
const ATAQUE = { red: [3, 'fire'], blue: [3, 'ice'], green: [4, 'physical', 'poison'], white: [3, 'physical', 'swift'], black: [3, 'physical', 'paralyze'], gold: [3, 'cold_fire'] };
export const VOLKARE = ['volkares_return', 'volkares_quest'];
const giro = (a, b) => { const d = Math.abs(RODA.indexOf(a) - RODA.indexOf(b)); return Math.min(d, 6 - d); }, anda = (p, d) => { const [q, r] = xy(p); return k(q + DIR[d][0], r + DIR[d][1]); };
const parcelas = (n, max) => { const p = Math.ceil(n / max); return Array.from({ length: p }, (_, i) => Math.floor((n + i) / p)); };

export const METODOS_VOLKARE = {
  volkEm(p) { const V = this.J.volk; return !!V && !V.derrotado && V.pos === p; },
  emJogo() { return this.J.herois.filter(h => !h.fora); },
  /** Level acima da tabela: reparte em partes iguais e junta as fichas. */
  guarnicao(cor, lv) { const g = this.def(`city:${cor}`).garrison; if (g[lv]) return g[lv]; const r = {}; for (const n of parcelas(lv, 11)) for (const c in g[n]) r[c] = (r[c] ?? 0) + g[n][c]; return r; },
  exercitoDe(lv) {
    const t = {}; for (const e of this.def('auto:volkare').sections.find(s => s.when === 'difficulty').effects) { const m = /^Level (\d+): (.*)\.$/.exec(e.text); if (m) t[m[1]] = m[2].split(', ').map(x => x.split(' ')).map(([n, c]) => [CORES[c.replace(/s$/, '')], +n]); }
    return parcelas(Math.max(4, lv), 15).flatMap(n => t[n] ?? t[4]).flatMap(([c, n]) => Array(n).fill(c));
  },
  /** Mapa, baralho e exército dele. `tiles`: baralhos de tiles já embaralhados. */
  preparaVolkare(cen, blitz, tiles, baralho) {
    const J = this.J, n = this.config.herois.length, quest = this.config.cenario === 'volkares_quest', com = this.config.combate ?? 0, cor = this.config.corrida ?? 0, [tc, tr] = cen.tables.slice(blitz ? 2 : 0), L = tc.rows[com], R = tr.rows[cor];
    J.niveis = Array(J.niveisN).fill(+L[n]); const marcas = [...this.embaralha([...BASICAS]), 'gold', 'black'].slice(0, Math.min(+R[1 + n], J.nUnits));
    const compet = this.dados.cartas.filter(c => c.estrutura.type === 'spell' && c.estrutura.number >= 109 && c.estrutura.number <= 112).map(c => c.key), carta = key => ({ key, cor: this.def(key).color?.[0] ?? null, spell: this.def(key).type === 'spell' });
    J.volk = { quest, level: +L[4 + n], combate: com, corrida: cor, pos: null, exercito: [], deck: this.embaralha([...baralho, ...compet, ...Array(+R[1]).fill('wound')].map(carta)), descarte: [], dado: null, marcas, vagas: [], saques: 0, virado: false, mortos: 0, derrotado: false, tatica: null };
    J.volk.exercito = this.exercitoDe(J.volk.level).map(c => this.ficha(c)); this.poeTile('tile:starting-b', 0, 0);
    if (quest) { const [v, m] = QUEST[n]; for (const [a, b] of [[1, 0], [0, 1], [1, -1]]) this.poeTile(tiles.verdes.shift(), a, b); J.virados = {}; for (const [a, b] of v) J.virados[k(a, b)] = tiles.verdes.shift(); const l = this.embaralha([...tiles.cid, ...tiles.sem]); for (const [a, b] of m) J.virados[k(a, b)] = l.shift(); J.baralhoTiles = []; J.reserva = []; this.poeTile('tile:core-v', 5, 0); J.volk.pos = centro(5, 0); }
    else { J.baralhoTiles = [...tiles.verdes, ...tiles.sem, ...tiles.cid]; J.reserva = tiles.reserva; this.poeTile('tile:core-v', 0, 1); J.volk.pos = centro(0, 1); for (const [a, b] of [[1, 0], [1, -1]]) this.poeTile(J.baralhoTiles.shift(), a, b); }
  },
  liberaVaga(x) { const V = this.J.volk, n = V ? V.vagas.indexOf(x) : -1; if (n >= 0) V.vagas[n] = null; },

  // ---------- turno dele ----------
  *turnoVolkare() {
    const J = this.J, V = J.volk; V.mortos = 0; if (V.virado) { V.virado = false; this.diz(tx('Volkare foi atrasado e perde este turno'), true); return; }
    const c = V.deck.shift() ?? { key: null, cor: 'blue', spell: true, frenesi: true }; if (!c.frenesi) V.descarte.push(c); this.trava(tx('Volkare virou uma carta')); this.diz(c.frenesi ? tx('Volkare está em frenesi: anda duas vezes') : tx`Volkare virou ${this.nm(c.key)}`, true);
    if (c.key === 'wound') return this.volkareDescansa();
    if (!c.frenesi) { const d = J.fonte.find(d => d.cor === c.cor) ?? (J.noite ? null : J.fonte.find(d => d.cor === 'gold')); if (d) this.rola(d); }
    let veio = null; for (let n = c.spell ? 2 : 1; n > 0 && !J.perdeu && !V.derrotado; n--) {
      const city = V.quest ? null : Object.keys(J.mapa).find(p => J.mapa[p].local === 'city');
      if (c.cor === 'red' && !city) { yield* this.volkareCaca(c.spell ? 2 : 1); break; }
      const cor = c.cor === 'red' ? 'blue' : c.cor;
      if (city && distancia(V.pos, city) === 1) { yield* this.volkareNaCity(city); continue; }
      if (V.quest && J.mapa[V.pos]?.tile === 'tile:starting-b' && V.pos === '0,0') { J.perdeu = tx('Volkare atravessou o portal'); this.diz(J.perdeu, true); break; }
      veio = V.pos; V.pos = this.passoDele(SETAS[this.config.cenario][cor], city ?? (V.quest ? '0,0' : null)); this.diz(tx`Volkare andou${J.mapa[V.pos] ? tx` para ${this.nomeEspaco(V.pos)}` : ''}`, true);
      if (V.quest && !V.fechado && distancia(V.pos, '0,0') <= 3) this.fechaPortal(); if (J.perdeu) break;
      const aqui = this.emJogo().filter(h => h.pos === V.pos); if (aqui.length) yield* this.volkareAtaca(aqui);
    }
    if (!V.derrotado && !J.perdeu) for (const h of this.emJogo().filter(h => h.pos === V.pos)) yield* this.recuaDele(h, veio);
  },
  volkareDescansa() {
    const J = this.J, V = J.volk; V.dado = this.rolaDado(); const n = V.marcas.indexOf(V.dado), x = V.vagas[n]; if (n < 0 || !x) { this.diz(tx('Volkare descansou'), true); return; }
    J.ofertaUnits.splice(J.ofertaUnits.indexOf(x), 1); V.vagas[n] = null; this.diz(V.quest ? tx`Volkare descansou: ${this.nm(x)} fugiu e saiu do jogo` : tx`Volkare descansou: ${this.nm(x)} se juntou a ele, e o exército ganhou 1 ficha cinza`, true); if (!V.quest) V.exercito.push(this.ficha('gray'));
  },
  /** O tile que contém um espaço, exista ele ou não. */
  tileDe(p) { for (let a = -2; a <= 40; a++) for (let b = -8; b <= 8; b++) if (distancia(centro(a, b), p) <= 1) return [a, b]; return null; },
  noFormato(p) { const J = this.J, t = this.tileDe(p); if (!t) return false; const [a, b] = t, x = k(a, b); return J.tiles[x] !== undefined || (J.virados ? J.virados[x] !== undefined : a >= 0 && b >= -2 && b <= 1 && a + b >= 0); },
  /** Um passo na direção da seta. Com `alvo` à vista, só chega mais perto; sem ele, desvia o mínimo para não sair do mapa e revela o tile que faltar. */
  passoDele(seta, alvo) {
    const J = this.J, V = J.volk, perto = d => distancia(anda(V.pos, d), alvo) < distancia(V.pos, alvo), ordem = [...RODA].sort((a, b) => giro(a, seta) - giro(b, seta) || giro(a, 'E') - giro(b, 'E'));
    if (V.quest) { if (distancia(V.pos, alvo) === 1) return alvo; return anda(V.pos, this.noFormato(anda(V.pos, seta)) ? seta : ordem.find(d => perto(d) && this.noFormato(anda(V.pos, d))) ?? ordem.find(perto)); }
    if (alvo) return anda(V.pos, ordem.find(perto));
    const p = anda(V.pos, ordem.find(d => this.noFormato(anda(V.pos, d)))); if (!J.mapa[p] && J.baralhoTiles.length) { const key = J.baralhoTiles.shift(); this.poeTile(key, ...this.tileDe(p)); this.diz(tx`Volkare revelou: ${this.nm(key)}`, true); } return p;
  },
  fechaPortal() {
    const J = this.J; J.volk.fechado = true; J.mapa['0,0'].local = null; this.diz(tx('O portal se fechou'), true); for (const h of this.emJogo()) if (h.pos === '0,0') { h.fora = true; this.diz(tx`${h.nome} estava no portal e saiu do jogo`, true); }
    if (!this.emJogo().length) { J.perdeu = tx('o portal fechou com todos dentro'); this.diz(J.perdeu, true); }
  },
  *volkareCaca(raio) {
    const V = this.J.volk, ordem = this.J.ordem.map(i => this.J.herois[i]); for (let r = 1; r <= raio; r++) { const l = ordem.filter(h => !h.fora && distancia(h.pos, V.pos) === r); if (l.length) { const alvo = l.reduce((a, b) => b.fame > a.fame ? b : a); yield* this.volkareAtaca([alvo]); return; } } this.diz(tx('Volkare procurou, mas não achou ninguém por perto'), true);
  },
  /** Quem divide o espaço com ele no fim do turno vai para um espaço seguro vizinho, menos aquele de onde ele veio. */
  *recuaDele(H, veio) {
    this.H = H; this.T = this.novoTurno(); let l = vizinhos(H.pos).filter(p => p !== veio && this.seguro(p)); for (let vistos = new Set([H.pos, ...vizinhos(H.pos)]), n = 0; !l.length && n < 8; n++) { const mais = [...vistos].flatMap(vizinhos).filter(p => !vistos.has(p)); for (const p of mais) vistos.add(p); l = [...new Set(mais)].filter(p => this.seguro(p)); } if (!l.length) return;
    H.pos = (yield* this.escolhe(tx('Volkare tomou o seu espaço: recuar para onde?'), l.map(p => ({ tipo: 'recuo', texto: this.nomeEspaco(p), espaco: p, v: p })))).v; this.diz(tx`Recuou para ${this.nomeEspaco(H.pos)}`); yield* this.revelaVizinhos();
  },

  // ---------- combate com ele ----------
  chefe() { const [value, element, ...hab] = ATAQUE[(this.J.volk ?? this.J.campo).dado], id = ++this.ids; return { id, f: { id, key: 'auto:volkare', visivel: true }, key: 'auto:volkare', nome: 'Volkare', chefe: true, armor: 0, fame: 0, hab: ['arcane_immunity'], res: [], res0: [], ataques: [{ value, element, hab: ['brutal', 'assassination', ...hab] }], local: false, errante: null, derrotado: false }; },
  tropas(l, o = {}) { return [...l.map(f => Object.assign(this.monta(f, o), { tropa: true })), this.chefe()]; },
  /** Uma ficha do exército caiu. Sem nenhuma de pé nesta luta, Volkare também sai dela. */
  caiuTropa(i) { const V = this.J.volk, C = this.C; if (V) { const n = V.exercito.indexOf(i.f); if (n >= 0) V.exercito.splice(n, 1); V.mortos++; } if (!C.inimigos.some(x => x.tropa && !x.derrotado)) for (const x of C.inimigos) if (x.chefe) x.derrotado = true; },
  confereVolkare() { const V = this.J.volk; if (!V || V.derrotado) return; if (!V.exercito.length) { V.derrotado = true; V.pos = null; this.diz(tx('O exército de Volkare foi destruído'), true); } else if (V.quest && V.mortos >= 2 * this.config.herois.length && !V.virado) { V.virado = true; this.diz(tx('Volkare perdeu tropas demais: vai perder o próximo turno'), true); } },
  rolaVolkare() { const V = this.J.volk ?? this.J.campo; V.dado = this.rolaDado(); this.trava(tx('Volkare rolou o ataque dele')); },
  /** Escolha de quem é atacado: fugir (null), só se defender (1) ou jogar o turno agora (2). */
  *respondeAtaque(texto, fuga) {
    const H = this.H; if (this.J.qt && H.mao.length && H.mao.every(x => x.key === 'wound')) return (yield* this.escolhe(texto, [{ texto: fuga, v: 0 }])).v; return (yield* this.escolhe(texto, [...(!H.ordemVirada && H.mao.some(x => x.key !== 'wound') ? [{ tipo: 'acao', texto: tx('Lutar, jogando o seu próximo turno agora'), v: 2 }] : []), { tipo: 'acao', texto: tx('Lutar só com a defesa (sem dado da Source nem Skill de turno)'), v: 1 }, { texto: fuga, v: 0 }])).v;
  },
  *volkareAtaca(hs) {
    const J = this.J, V = J.volk, n = 2 + Math.floor((J.round - 1) / 2), lutam = [];
    for (const h of hs) { this.H = h; this.T = this.novoTurno(); this.diz(tx`Volkare ataca ${h.nome}`, true); const v = yield* this.respondeAtaque(tx`Volkare ataca você com ${V.exercito.length} tropas. O que fazer?`, tx`Fugir: ${n} Wounds na mão`); if (v) lutam.push([h, v]); else { this.diz(tx('Fugiu de Volkare')); yield* this.ferir(n); } }
    if (lutam.length) yield* this.defendeDele(lutam);
  },
  /** Defesa de um ou mais heróis contra o exército inteiro. */
  *defendeDele(lutam, so) {
    if (this.J.qt && !so) { yield* this.faseExercito(lutam[0][0]); if (this.J.volk.derrotado) return; }
    const V = this.J.volk, partes = so ?? (yield* this.reparte(lutam.map(([h]) => h), tx('Defesa conjunta'))); this.rolaVolkare(); lutam.forEach(([h, v], i) => { if (v === 2 && partes[i].length) h.ordemVirada = true; });
    for (const [i, [h, v]] of lutam.entries()) {
      if (!partes[i].length) continue; this.H = h; if (v === 2) { this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); while (!(yield* this.janela(tx('Volkare ataca: prepare-se para a luta'), [{ tipo: 'fase', texto: tx('Começar a luta'), fim: true }]))); } else { this.T = this.novoTurno(); this.T.dados = 0; this.T.soDefesa = true; }
      yield* this.combate({ inimigos: this.tropas(partes[i]) }); if (v === 2) yield* this.encerra(true); else { h.descarte.push(...h.jogo.splice(0)); for (const x in h.manas) h.manas[x] = 0; }
    }
    this.confereVolkare();
  },
  /** Divide o exército: tropas de elite (brancas e vermelhas) e comuns, quantas para cada um. O primeiro decide e fica com o resto. */
  *reparte(hs, titulo, tropas = this.J.volk.exercito) {
    const E = this.embaralha(tropas.filter(f => ELITE.includes(f.cor))), C = this.embaralha(tropas.filter(f => !ELITE.includes(f.cor))); if (hs.length === 1) return [[...E, ...C]];
    let e = E.length, c = C.length; const q = []; this.H = hs[0]; const pede = function* (h, n, qual) { return !n ? 0 : (yield* this.escolhe(tx`${titulo}: ${n} tropas ${qual} para dividir. Quantas ficam com ${h.nome}?`, Array.from({ length: n + 1 }, (_, i) => ({ texto: String(i), v: i })))).v; };
    for (const h of hs.slice(1)) { const a = yield* pede.call(this, h, e, tx('de elite')); e -= a; const b = yield* pede.call(this, h, c, tx('comuns')); c -= b; q.push([a, b]); } q.unshift([e, c]);
    this.diz(`${titulo}: ${hs.map((h, i) => `${h.nome} ${q[i][0] + q[i][1]}`).join(', ')}`, true); return q.map(([a, b]) => [...E.splice(0, a), ...C.splice(0, b)]);
  },
  *volkareNaCity(p) {
    const J = this.J, V = J.volk, h = J.mapa[p]; if (!h.escudo) { V.pos = p; J.perdeu = tx('Volkare entrou na city antes de vocês'); this.diz(J.perdeu, true); return; }
    const lutam = []; for (const H of J.ordem.map(i => J.herois[i]).filter(x => !x.fora && x.pos === p)) { this.H = H; this.T = this.novoTurno(); const v = yield* this.respondeAtaque(tx`Volkare ataca a city com ${V.exercito.length} tropas. Defender?`, tx('Não defender agora')); if (v) lutam.push([H, v]); }
    if (!lutam.length) { V.saques++; if (V.saques > 1) { J.perdeu = tx('Volkare tomou a city'); this.diz(J.perdeu, true); } else { h.saqueada = true; this.diz(tx('Volkare saqueou a city: da próxima vez ele a toma'), true); } return; }
    const antes = V.exercito.length; yield* this.defendeDele(lutam); if (V.derrotado) return; if (antes - V.exercito.length < J.herois.length) { V.pos = p; J.perdeu = tx('a defesa falhou e Volkare tomou a city'); this.diz(J.perdeu, true); return; }
    const [q, r] = xy(V.pos), [a, b] = xy(p); V.pos = k(2 * q - a, 2 * r - b); this.diz(tx('A defesa segurou: Volkare recuou 1 espaço'), true);
  },
  noForte(p) { const h = this.J.mapa[p]; return ['keep', 'mage_tower', 'city'].includes(h?.local) || !!(this.J.qt && h?.guardado); },
  /** Ataque de um herói: entrou no espaço dele. */
  *assaltaVolkare({ p, de, prov, muro }) {
    if (this.J.qt) { yield* this.faseExercito(this.H); if (this.J.volk.derrotado) return; }
    const l = this.J.volk.exercito, T = this.T; this.rolaVolkare(); const g = this.tropas(l, { fortificado: this.noForte(p), muro }); const ja = [...prov]; for (const x of prov) g.push(...this.montaErrantes(x)); yield* this.juntaPerseguidores(g, ja, true); yield* this.chama(g, ja);
    yield* this.combate({ inimigos: g, assalto: true }); this.confereVolkare(); if (!this.J.volk.derrotado) { this.H.pos = de; T.caminho.pop(); this.diz(tx('O assalto falhou: voltou ao espaço anterior')); }
  },
  *conjuntoVolkare(p) {
    const J = this.J, V = J.volk, h = J.mapa[p], total = () => h?.campo ? h.inimigos : V.exercito, eu = this.H, meuT = this.T, gente = [eu]; for (const o of this.convidaveis(p)) if ((yield* this.escolhe(tx`Convidar ${o.nome} para o assalto a Volkare (${total().length} tropas)?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) gente.push(o); if (gente.length < 2) return false;
    for (const o of gente.slice(1)) if (!(yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`${eu.nome} propõe um assalto conjunto a Volkare (${total().length} tropas). Se aceitar, você luta agora e perde o seu próximo turno.`, [{ texto: tx('Aceitar'), v: 1 }, { texto: tx('Recusar'), v: 0 }])).v; }))) { this.diz(tx`${o.nome} recusou o assalto conjunto`, true); return false; }
    if (J.qt && !h?.campo) { yield* this.faseExercito(eu); this.H = eu; if (V.derrotado) { yield* this.encerra(true); return true; } }
    const partes = yield* this.reparte(gente, tx('Assalto conjunto a Volkare'), total()); this.H = eu; this.rolaVolkare(); const l = []; for (const [i, H] of gente.entries()) {
      if (!partes[i].length) continue; if (H !== eu) H.ordemVirada = true; this.H = H; if (H === eu) this.T = meuT; else { this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); } const T = this.T, g = { H, T, de: H.pos }; T.conjunto = true; l.push(g);
      let vai = false; for (;;) { const c = this.custo(p), o = yield* this.janela(tx`Assalto conjunto: chegar a Volkare custa ${c}. Move: ${T.move}`, [...(T.move >= c ? [{ tipo: 'acao', texto: tx('Atacar Volkare'), v: 1 }] : []), { tipo: 'fim', texto: tx('Desistir do assalto'), v: 0 }]); if (o) { vai = !!o.v; break; } }
      T.agiu = true; if (!vai) { T.podeMover = false; continue; } const prov = this.provoca(g.de, p), muro = this.muro(g.de, p); T.move -= this.custo(p); g.entrou = true; H.pos = p; T.caminho.push(g.de); const x = this.tropas(partes[i], { fortificado: !h?.campo && this.noForte(p), muro }); for (const y of prov) x.push(...this.montaErrantes(y)); yield* this.chama(x, [...prov]); yield* this.combate({ inimigos: x, p: h?.campo ? p : null, assalto: true }); if (h?.campo) this.escudosCampo(h, x);
    }
    this.confereVolkare(); const ganhou = h?.campo ? !h.inimigos.length : V.derrotado; if (ganhou && h?.campo) { this.H = eu; this.conquista(p); J.citiesConquistadas++; for (const g of l) if (g.entrou) this.marco('cidade', 1, g.H); } if (!ganhou) this.diz(tx('O assalto conjunto falhou: todos voltam'), true); for (const g of l) if (g.entrou && !(ganhou && g.H === eu)) { g.H.pos = g.de; g.T.caminho.pop(); }
    for (const g of l) { this.H = g.H; this.T = g.T; yield* this.encerra(true); } this.H = eu; this.T = meuT; if (!l.some(g => g.H === eu)) yield* this.encerra(true); if (J.qt && !V.derrotado) { yield* this.vitoriosos(gente, partes); this.H = eu; this.T = meuT; } return true;
  },
  /** Muitos inimigos de uma vez: em vez de listar todos os grupos possíveis, a pessoa monta o grupo. */
  *juntaAlvos(v, fase, partes) {
    const g = []; for (;;) { const r = g.length ? this.contaAtaque(g, fase, partes) : null, o = (yield* this.escolhe(g.length ? tx`Grupo: ${g.map(i => i.nome).join(', ')} (${r.total} de ${r.needed})` : tx('Quais inimigos atacar juntos?'), [...(r?.defeated ? [{ tipo: 'alvo', texto: this.fraseGrupo(g, r) ?? tx`Derrotar os ${g.length}`, alvos: g.map(i => i.id), v: 1 }] : []), ...v.filter(i => !g.includes(i) && !(fase === 'ranged' && this.camadas(i) > 1)).map(i => ({ texto: `+ ${i.nome} (${i.armor})`, inimigo: i.id, v: i })), { texto: tx('Desistir do grupo'), v: 0, confirma: 1 }])).v; if (!o) return null; if (o === 1) return g; g.push(o); }
  },
  // ---------- acampamento no lugar de uma city ----------
  /** Acampamento já conquistado neste espaço ou num vizinho. */
  campoPerto() { if (!this.J.campo) return null; return [this.H.pos, ...vizinhos(this.H.pos)].map(p => this.J.mapa[p]).find(h => h?.campo && h.escudo) ?? null; },
  /** Shields do combate que acabou: 1 por tropa branca ou vermelha, 1 a cada duas cinzas ou verdes. Quem conquista sem ter ganhado nenhum fica com 1, para o acampamento ter líder. */
  escudosCampo(h, l) {
    const m = l.filter(i => i.tropa && i.derrotado), e = m.filter(i => ELITE.includes(i.f.cor)).length, n = e + Math.floor((m.length - e) / 2); for (let i = 0; i < n; i++) h.fichas.push(this.eu); if (n) this.diz(tx`Pôs ${n} Shield token(s) no acampamento`); if (!h.inimigos.length && !h.fichas.length) h.fichas.push(this.eu);
  },
  *persegue() {
    const cores = (yield* this.escolhe(tx('Perseguir quem? Você só ganha a Fame.'), [{ texto: tx('1 ficha verde'), v: ['green'] }, { texto: tx('1 ficha vermelha'), v: ['red'] }, { texto: tx('As duas'), v: ['green', 'red'] }])).v, l = cores.map(c => Object.assign(this.monta(this.ficha(c), {}), { soFama: true })); this.trava();
    const s = yield* this.combate({ inimigos: l }); for (const i of s) this.devolve(i.f); if (s.length < l.length) { this.J.mapa[this.H.pos].perseguido = this.eu; this.diz(tx('Marcou este espaço: ninguém mais persegue aqui')); }
  },
  /** Pontos por derrotar Volkare. */
  pontosVolkare() { const V = this.J.volk, n = this.J.citiesConquistadas, p = [[tx('Volkare derrotado'), V.derrotado ? Math.floor((30 + 10 * V.combate + 2 * V.deck.length) * [1, 1.5, 2][V.corrida]) : 0]]; p.push([tx('Cities conquistadas'), V.quest ? 5 * n : n ? 20 : 0]); return p; },
};
