// A Guerra dos Quatro (The War of Four, de Jesse Stern): cenário feito por fãs que junta Volkare's Quest e Life and Death. Solo e cooperativo.
// Volkare (J.volk) e os líderes de facção (J.tz) são os mesmos dos outros cenários; aqui fica só o que muda quando os dois se encontram.
import { tx } from '../idioma.js?v=40'; import { DIR, centro, distancia, k, tilesVizinhos, vizinhos, xy } from './mapa.js?v=40'; import { SETAS } from './volkare.js?v=40'; import { BASICAS, COR_M } from './efeitos.js?v=40';
export const GUERRA = 'war_of_four';
const DC = 'dark_crusader', EL = 'elementalist', SOLTOS = ['orc_marauders', 'draconum'], CUSTO = { green: 3, brown: 5, red: 7 }, soma = l => l.reduce((a, b) => a + b, 0);
/** Levels por dificuldade (Daring, Heroic, Legendary) e número de jogadores. */
export const NIVEIS_GUERRA = { avatar: { 1: [2, 3, 4], 2: [4, 5, 6], 3: [6, 8, 10], 4: [8, 10, 12] }, city: { 1: [4, 6, 8], 2: [6, 9, 12], 3: [8, 12, 16], 4: [10, 15, 20] }, volkare: { 1: [16, 18, 22], 2: [32, 36, 44], 3: [46, 52, 64], 4: [58, 66, 72] } };
/** O mapa do desenho do manual, em posições de tile (a, b): b positivo é o norte. */
const ABERTOS = [[1, 0], [0, 1], [1, -1]], VERDES = [[0, 2], [2, 1], [2, 0], [1, 2], [3, -1], [3, 0], [2, -2], [3, -2], [4, 1], [5, -1]], CIDADES = [[1, 1], [2, -1]], SEDES = { [DC]: [[2, 2], [3, 1]], [EL]: [[4, -1], [4, -2]] }, MARRONS = [[3, 2], [4, 0], [5, -2]], CAMPO = [5, 0];
const NO_MAPA = new Set([[0, 0], ...ABERTOS, ...VERDES, ...CIDADES, ...SEDES[DC], ...SEDES[EL], ...MARRONS, CAMPO].map(t => k(...t))), NA_BORDA = (a, b) => !ABERTOS.some(t => k(...t) === k(a, b)) && tilesVizinhos(a, b).some(t => !NO_MAPA.has(k(...t)));
/** Cores do dado que põem um inimigo de facção no lugar do comum: perto do meio e na borda do mapa. */
const DADO = { [DC]: [['black', 'red'], ['black', 'red', 'white', 'gold']], [EL]: [['gold', 'green'], ['gold', 'green', 'blue', 'black']] };
/** Locais por onde os seguidores andam sem atrapalhar o que existe ali. */
const PASSAM = ['village', 'monastery', 'oasis', 'refugee_camp', 'crystal_mine', 'deep_mine', 'magical_glade', 'graveyard', 'necropolis', 'hidden_valley', 'volkares_camp'];
/** O terreno desenhado embaixo de cada city, que volta quando ela é destruída. */
const CHAO = { green: 'swamp', blue: 'plains', white: 'plains', red: 'wasteland' };

export const METODOS_QUATRO = {
  // ---------- preparação ----------
  preparaQuatro() {
    const J = this.J, n = this.config.herois.length, com = this.config.combate ?? 0, lv = NIVEIS_GUERRA.avatar[n][com]; J.qt = { donos: {}, cities: [] }; J.niveis = Array(2).fill(NIVEIS_GUERRA.city[n][com]); J.tz = { cen: GUERRA, lideres: {}, cemiterios: 0, selados: 0, partes: 0, alvo: 0 }; J.fac = {}; J.facDesc = {};
    for (const [fac, cor, titulo] of [[DC, 'red', 'Dark Tezla'], [EL, 'green', 'Tezla\'s Spirit']]) {
      const key = `lider:${fac}`; J.tz.lideres[fac] = { fac, key, cor, level: lv, tirados: 0, marcas: {}, pos: null, derrotado: false }; this.C_.set(key, { key, modos: [], estrutura: { get name() { return tx(titulo); }, faction: fac, color: 'red', armor: 0, fame: 3, attacks: [], abilities: {} } });
      J.fac[fac] = {}; J.facDesc[fac] = {}; for (const c in CUSTO) { J.fac[fac][c] = this.embaralha(this.todasDe(fac, c)); J.facDesc[fac][c] = []; }
    }
    for (const c in J.pilhas) J.pilhas[c] = J.pilhas[c].filter(x => !this.def(x).faction); J.todasFichas = Object.fromEntries(Object.entries(J.pilhas).map(([c, l]) => [c, [...l]]));
  },
  /** Mapa, baralho e exército de Volkare: sempre 12 Wounds e nenhuma Unit medrosa. */
  mapaQuatro(verdes, cid, sem, baralho) {
    const J = this.J, n = this.config.herois.length, com = this.config.combate ?? 0, compet = this.dados.cartas.filter(c => c.estrutura.type === 'spell' && c.estrutura.number >= 109 && c.estrutura.number <= 112).map(c => c.key), carta = key => ({ key, cor: this.def(key).color?.[0] ?? null, spell: this.def(key).type === 'spell' });
    J.volk = { quest: true, level: NIVEIS_GUERRA.volkare[n][com], combate: com, corrida: 0, pos: null, exercito: [], seguidores: [], deck: this.embaralha([...baralho, ...compet, ...Array(12).fill('wound')].map(carta)), descarte: [], dado: null, marcas: [], vagas: [], saques: 0, virado: false, mortos: 0, derrotado: false, tatica: null };
    J.volk.exercito = this.exercitoDe(J.volk.level).map(c => this.ficha(c)); this.poeTile('tile:starting-b', 0, 0); for (const [a, b] of ABERTOS) this.poeTile(verdes.shift(), a, b);
    J.virados = {}; const vira = (l, t) => { J.virados[k(...t)] = l.shift(); }; for (const t of VERDES) vira(verdes, t); for (const t of CIDADES) vira(cid, t); for (const f of [DC, EL]) { const [x, y] = this.embaralha([...SEDES[f]]); vira(cid, x); vira(sem, y); } for (const t of MARRONS) vira(sem, t);
    J.baralhoTiles = []; J.reserva = []; this.poeTile('tile:core-v', ...CAMPO); J.volk.pos = centro(...CAMPO);
  },
  /** De qual facção é este tile. Na linha do meio, sorteia. */
  ladoQuatro(b) { return b > 0 ? DC : b < 0 ? EL : [DC, EL][this.sorteia(2)]; },
  /** O que o cenário muda num espaço recém-revelado. Devolve true se já resolveu o espaço. */
  poeQuatro(h, p, e, t, a, b) {
    const s = e.site, z = this.J.tz, põe = (cor, fac) => h.inimigos.push(Object.assign(fac ? this.fichaFac(fac, cor) : this.ficha(cor), { visivel: true, ...(fac ? { de: fac } : {}) })); // `de`: quando as fichas da facção acabam, entra uma comum no lugar
    if (SOLTOS.includes(s)) { const fac = this.ladoQuatro(b); põe(s === 'orc_marauders' ? 'green' : 'red', DADO[fac][+(b !== 0 && NA_BORDA(a, b))].includes(this.rolaDado()) ? fac : null); this.marcaErrante(h.inimigos[0]); return true; }
    if (s === 'magical_glade') { const fac = h.facQ = this.ladoQuatro(b); if (fac === DC) h.local = 'graveyard'; for (const cor of t.back === 'brown' ? ['brown', 'red'] : ['green', 'brown']) põe(cor, fac); h.preso = this.J.qt.donos[fac] === undefined; return true; }
    const fac = s === 'city' && Object.keys(SEDES).find(f => SEDES[f].some(t => k(...t) === k(a, b))); if (!fac) return false;
    const ld = z.lideres[fac]; ld.pos = p; Object.assign(h, { local: fac === DC ? 'necropolis' : 'hidden_valley', lider: fac, guardado: true, custo: 2 }); this.fichasDoLider(fac, ld.level).forEach((n, i) => { for (; n > 0; n--) põe(['green', 'brown', 'red'][i], fac); }); return true;
  },

  // ---------- turno de Volkare ----------
  /** Para onde ele vai: a primeira city conquistada que ainda está de pé, ou o portal. */
  alvoQuatro() { return this.J.qt.cities.find(p => this.J.mapa[p].local === 'city') ?? null; },
  *turnoQuatro() {
    const J = this.J, V = J.volk; V.mortos = 0; this.marchaSeguidores(); if (V.virado) { V.virado = false; this.diz(tx('Volkare foi atrasado e perde este turno'), true); return; }
    const c = V.deck.shift() ?? null; if (c) V.descarte.push(c); this.trava(tx('Volkare virou uma carta')); this.diz(c ? tx`Volkare virou ${this.nm(c.key)}` : tx('O baralho de Volkare acabou: ele anda duas vezes pelo caminho mais curto'), true); if (c?.key === 'wound') return this.volkareDescansa();
    if (c) { const d = J.fonte.find(d => d.cor === c.cor) ?? (J.noite ? null : J.fonte.find(d => d.cor === 'gold')); if (d) this.rola(d); }
    let veio = null; for (let n = !c || c.spell ? 2 : 1; n > 0 && !J.perdeu && !V.derrotado; n--) {
      const city = this.alvoQuatro(); if (c?.cor === 'red' && !city) { yield* this.volkareCaca(c.spell ? 2 : 1); break; }
      if (city && distancia(V.pos, city) === 1) { veio = V.pos; if (yield* this.volkareNaCidade(city)) continue; veio = null; break; }
      veio = V.pos; V.pos = this.passoQuatro(c, city); this.diz(tx`Volkare andou${J.mapa[V.pos] ? tx` para ${this.nomeEspaco(V.pos)}` : ''}`, true); this.provocouSeguidores(veio, V.pos);
      if (V.pos === '0,0') { J.perdeu = tx('Volkare atravessou o portal'); this.diz(J.perdeu, true); break; }
      const aqui = this.emJogo().filter(h => h.pos === V.pos); if (aqui.length) yield* this.volkareAtaca(aqui);
    }
    if (!V.derrotado && !J.perdeu) for (const h of this.emJogo().filter(h => h.pos === V.pos)) yield* this.recuaDele(h, veio);
  },
  /** Com uma city como alvo, ou já perto do portal, só chega mais perto; no resto, segue as setas de Volkare's Quest. */
  passoQuatro(c, city) {
    const V = this.J.volk, alvo = city ?? '0,0', perto = vizinhos(V.pos).filter(p => distancia(p, alvo) < distancia(V.pos, alvo)), seta = c && SETAS[city ? 'volkares_return' : 'volkares_quest'][c.cor === 'red' ? 'blue' : c.cor], t = this.tileDe(V.pos);
    if (c && !city && !(t && distancia(centro(...t), '0,0') <= 3)) return this.passoDele(seta, alvo); const [q, r] = xy(V.pos), x = c && k(q + DIR[seta][0], r + DIR[seta][1]); return perto.includes(x) ? x : perto[this.sorteia(perto.length)];
  },
  /** Volkare entra numa city conquistada: quem está nela a defende, ou ela é destruída. Devolve true se ele ficou com o espaço. */
  *volkareNaCidade(p) {
    const J = this.J, V = J.volk, n = J.herois.length, h = J.mapa[p], fuga = 2 + Math.floor((J.round - 1) / 2), lutam = []; this.diz(tx`Volkare ataca: ${this.nomeEspaco(p)}`, true);
    for (const H of J.ordem.map(i => J.herois[i]).filter(x => !x.fora && x.pos === p)) { this.H = H; this.T = this.novoTurno(); const v = yield* this.respondeAtaque(tx`Volkare ataca a city com ${V.exercito.length} tropas. Se ele perder menos de ${n}, ela é destruída. O que fazer?`, tx`Fugir: ${fuga} Wounds na mão`); if (v) lutam.push([H, v]); else { this.diz(tx('Fugiu de Volkare')); yield* this.ferir(fuga); yield* this.recuaDele(H, null); } }
    const antes = V.mortos; if (lutam.length) yield* this.defendeDele(lutam); if (V.derrotado) return true; const caiu = V.mortos - antes;
    if (lutam.length && caiu >= n) { this.diz(tx('A city resistiu a Volkare'), true); if (caiu >= 3 * n) { const [q, r] = xy(V.pos), [a, b] = xy(p), z = k(2 * q - a, 2 * r - b); if (this.noFormato(z)) { V.pos = z; this.diz(tx('Volkare recuou 1 espaço'), true); } } return false; }
    V.pos = p; h.terreno = CHAO[h.cores[0]]; Object.assign(h, { local: null, destruido: 'city', escudo: false, fichas: [] }); delete h.cores; delete h.level; this.diz(tx('Volkare destruiu a city'), true); return true;
  },

  // ---------- seguidores ----------
  /** As fichas deste espaço obedecem a um jogador? */
  facDe(h) { const f = h?.inimigos[0]; return f?.fac ?? f?.de; },
  seguidor(h) { return !!this.J.qt && !!h?.inimigos.length && !h.guardado && this.J.qt.donos[this.facDe(h)] !== undefined; },
  pilhasDe(fac) { return Object.keys(this.J.mapa).filter(p => { const h = this.J.mapa[p]; return this.seguidor(h) && this.facDe(h) === fac; }); },
  nomeOrdem(h) { return { persegue: tx('perseguindo Volkare'), embosca: tx('emboscada contra Volkare') }[h.ordemQ] ?? tx('sem ordem'); },
  forcaDe(l) { return soma(l.map(f => this.def(f.key).fame)); },
  /** O líder caiu: quem mais o feriu passa a comandar a facção, e todas as fichas dela viram seguidores. */
  *virouLider(p) {
    const J = this.J, h = J.mapa[p], fac = h.lider, m = {}; if (!fac || J.qt.donos[fac] !== undefined) return; for (const [lv, i] of Object.entries(J.tz.lideres[fac].marcas)) { const x = m[i] ??= { i, n: 0, topo: 0 }; x.n++; x.topo = Math.max(x.topo, +lv); }
    const dono = Object.values(m).sort((a, b) => b.n - a.n || b.topo - a.topo)[0]?.i ?? this.eu; J.qt.donos[fac] = dono; h.sede = true; h.fichas = Object.values(J.tz.lideres[fac].marcas).sort((a, b) => (b === dono) - (a === dono)); if (!h.fichas.length) h.fichas = [dono];
    for (const x of Object.values(J.mapa)) if (x.facQ === fac) x.preso = false; this.diz(tx`${J.herois[dono].nome} agora comanda: ${this.nomeFaccao(fac)}`, true); yield* this.daOrdens(fac);
  },
  nomeFaccao(fac) { return fac === DC ? tx('Dark Crusaders') : tx('Elementalists'); },
  *ordensDoRound() { for (const fac in this.J.qt.donos) yield* this.daOrdens(fac); },
  *daOrdens(fac) {
    const J = this.J; yield* this.noLugarDe(J.herois[J.qt.donos[fac]], function* () {
      for (;;) {
        const l = this.pilhasDe(fac); if (!l.length) return; const todos = v => l.some(p => J.mapa[p].ordemQ !== v) && l.length > 1;
        const o = (yield* this.escolhe(tx`${this.nomeFaccao(fac)}: dar ordens aos seus seguidores?`, [{ texto: tx('Pronto'), v: null, confirma: 1 }, ...(todos('persegue') ? [{ texto: tx('Todos perseguem Volkare'), v: { todos: 'persegue' } }] : []), ...(todos('embosca') ? [{ texto: tx('Todos preparam emboscada'), v: { todos: 'embosca' } }] : []), ...l.map(p => ({ texto: `${J.mapa[p].inimigos.map(f => this.nm(f.key)).join(' + ')}: ${this.nomeOrdem(J.mapa[p])}`, espaco: p, v: { p } }))])).v;
        if (!o) return; if (o.todos) for (const p of l) J.mapa[p].ordemQ = o.todos; else yield* this.daOrdem(o.p);
      }
    });
  },
  *daOrdem(p) { const h = this.J.mapa[p]; h.ordemQ = (yield* this.escolhe(tx('Qual ordem?'), [{ texto: tx('Perseguir Volkare: anda 1 espaço por turno dele'), v: 'persegue' }, { texto: tx('Emboscar: ataca se ele passar a até 2 espaços'), v: 'embosca' }, { texto: tx('Nenhuma: só ataca se ele passar ao lado'), v: null }])).v; },
  /** Fichas deste espaço entram no exército de Volkare, à espera da próxima luta. */
  infiltra(p) { const h = this.J.mapa[p], V = this.J.volk, l = h.inimigos.splice(0); V.seguidores.push(...l); if (SOLTOS.includes(h.local)) h.local = null; h.solto = false; h.ordemQ = null; this.diz(tx`Infiltrados no exército de Volkare: ${l.map(f => this.nm(f.key)).join(', ')}`, true); },
  provocouSeguidores(de, p) { for (const x of Object.keys(this.J.mapa)) { const h = this.J.mapa[x], d = Math.max(distancia(de, x), distancia(p, x)); if (this.seguidor(h) && (x === p || d <= (h.ordemQ === 'embosca' ? 2 : 1))) this.infiltra(x); } },
  /** No começo do turno de Volkare, quem o persegue ataca, se estiver ao lado, ou anda 1 espaço. */
  marchaSeguidores() {
    const J = this.J, V = J.volk, l = Object.keys(J.mapa).filter(p => this.seguidor(J.mapa[p]) && J.mapa[p].ordemQ === 'persegue'), d = new Map([[V.pos, 0]]); for (const [p, n] of d) for (const v of vizinhos(p)) if (J.mapa[v] && !d.has(v)) d.set(v, n + 1);
    for (const p of l) {
      if (distancia(p, V.pos) <= 1) { this.infiltra(p); continue; } const longe = q => d.get(q) ?? 99 + distancia(q, V.pos), v = vizinhos(p).filter(q => { const h = J.mapa[q]; return h && h.terreno !== 'ocean' && (!h.local || PASSAM.includes(h.local)) && !h.guardado && !h.inimigos.length && longe(q) < longe(p); }); if (!v.length) continue;
      const m = Math.min(...v.map(longe)), b = v.filter(q => longe(q) === m), a = J.mapa[p], z = J.mapa[b[this.sorteia(b.length)]]; z.inimigos = a.inimigos; z.ordemQ = a.ordemQ; z.solto = true; a.inimigos = []; a.ordemQ = null; a.solto = false; if (SOLTOS.includes(a.local)) a.local = null;
    }
  },
  /** Antes da luta, os infiltrados derrubam tropas ao acaso até onde a Fame deles alcança, e saem do jogo. */
  *faseExercito(H) {
    const V = this.J.volk; if (!V.seguidores.length) return; this.H = H; const forca = this.forcaDe(V.seguidores); let s = 0, n = 0, cor = true; this.diz(tx`Os infiltrados se revelam: força ${forca}`, true);
    while (V.exercito.length) {
      const cs = [...new Set(V.exercito.map(f => f.cor))]; let c = null; if (cor && cs.length > 1) { const v = (yield* this.escolhe(tx`Infiltrados: ${s} de ${forca} de Fame já derrubados. Qual tropa eles enfrentam agora? Só uma vez você escolhe a cor.`, [{ texto: tx('Uma ao acaso'), v: null }, { texto: tx('Todas ao acaso até o fim'), v: 0 }, ...cs.map(c => ({ texto: tx`Uma da cor: ${COR_M[c] ?? { gray: tx('cinza') }[c]}`, v: c }))])).v; if (v !== null) cor = false; c = v || null; }
      const l = V.exercito.filter(f => !c || f.cor === c), f = l[this.sorteia(l.length)], x = this.def(f.key).fame; f.visivel = true; this.trava(tx('uma tropa de Volkare foi revelada')); if (s + x > forca) { this.diz(tx`${this.nm(f.key)} resistiu aos infiltrados`, true); break; } s += x; n++; V.exercito.splice(V.exercito.indexOf(f), 1); this.devolve(f); this.diz(tx`Os infiltrados derrubaram ${this.nm(f.key)}`, true);
    }
    for (const f of V.seguidores.splice(0)) this.devolve(f); this.diz(tx`Tropas derrubadas antes da luta: ${n}`, true); this.confereVolkare();
  },

  // ---------- comandar a facção ----------
  /** A facção que este herói comanda e pode chamar deste espaço. */
  comandaAqui(h) { const f = h?.sede ? h.lider : h?.facQ; return f && this.J.qt?.donos[f] === this.eu ? f : null; },
  /** A sede conquistada funciona como a city que está embaixo dela, para quem comanda a facção. */
  comoCity(h) { return h?.sede ? new Proxy(h, { get: (t, x) => x === 'local' ? 'city' : t[x] }) : h; },
  sitiosDe(fac) { return Object.keys(this.J.mapa).filter(p => { const h = this.J.mapa[p]; return h.facQ === fac || (h.sede && h.lider === fac); }); },
  opsQuatro(põe, h) {
    const J = this.J, fac = this.comandaAqui(h), T = this.T, H = this.H; if (!fac) return; T.sitiosQ ??= []; const livres = this.sitiosDe(fac).filter(p => !T.sitiosQ.includes(p));
    if (livres.length) for (const cor in CUSTO) if (J.fac[fac][cor].length + J.facDesc[fac][cor].length) põe(tx`Recrutar um seguidor ${COR_M[cor] ?? tx('marrom')}`, CUSTO[cor], function* () {
      const f = Object.assign(this.fichaFac(fac, cor), { visivel: true }); this.trava(tx('um inimigo foi revelado')); const p = (yield* this.escolhe(tx`${this.nm(f.key)}: pôr em qual local?`, livres.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })))).v; J.mapa[p].inimigos.push(f); T.sitiosQ.push(p); this.diz(tx`Recrutou ${this.nm(f.key)}`); yield* this.daOrdem(p); return true;
    });
    if ((H.compradas ?? []).length < 3) põe(tx('Comprar uma ficha de facção'), 4, function* () { this.ganhaFicha(fac); (H.compradas ??= []).push(H.faccao.at(-1)); return true; });
  },
  /** Fichas de facção que valem Influence ou Fame: as compradas pelo líder não valem. */
  vendaveis(H = this.H) { const l = [...H.faccao]; for (const x of H.compradas ?? []) if (l.includes(x)) l.splice(l.indexOf(x), 1); return l; },
  premioQuatro(h) { const T = this.T, põe = (item, count) => T.premios.push({ item, count }); if (this.def(h.tile).back === 'brown') { this.reputacao(2); for (const x of ['artifact', 'spell', 'advanced_action']) põe(x, 1); return; } this.reputacao(1); if (h.facQ === DC) { põe('spell', 1); põe('crystal_choice', 2); } else põe('artifact', 1); },
  /** Graveyard e Necropolis também tiram Wounds do baralho, como uma glade. */
  curaQuatro(h) { return !!this.J.qt && this.sombrio(h) && !h.preso && !h.guardado; },

  // ---------- assalto conjunto ----------
  /** Quem venceu a sua parte pode assumir a de quem não venceu, na ordem do assalto. */
  *vitoriosos(gente, partes) {
    const V = this.J.volk, falta = i => partes[i].filter(f => V.exercito.includes(f)), fila = gente.map((_, i) => i).filter(i => partes[i].length && !falta(i).length);
    for (const i of fila) {
      if (V.derrotado) return; const H = gente[i], pega = []; if (H.mao.length && H.mao.every(x => x.key === 'wound')) continue; this.H = H; this.T = this.novoTurno();
      for (;;) { const l = gente.map((_, j) => j).filter(j => falta(j).length && !pega.includes(j)); if (!l.length) break; const j = (yield* this.escolhe(tx('Você venceu a sua parte. Assumir a luta de quem não conseguiu?'), [{ texto: pega.length ? tx('Começar a luta') : tx('Não'), v: null, confirma: 1 }, ...l.map(j => ({ texto: tx`${gente[j].nome}: ${falta(j).length} tropas`, v: j }))])).v; if (j === null) break; pega.push(j); }
      if (!pega.length) continue; const v = (yield* this.escolhe(tx('Como lutar?'), [{ tipo: 'acao', texto: tx('Lutar, gastando mais um turno seu'), v: 2 }, { tipo: 'acao', texto: tx('Lutar só com a defesa (sem dado da Source nem Skill de turno)'), v: 1 }])).v;
      partes[i] = pega.flatMap(falta); for (const j of pega) partes[j] = []; if (v === 2 && H.ordemVirada) H.viradas = (H.viradas ?? 0) + 1; yield* this.defendeDele([[H, v]], [partes[i]]);
    }
  },

  // ---------- fim ----------
  progressoQuatro() {
    const J = this.J, V = J.volk, qt = J.qt, alvo = this.alvoQuatro(), l = [V.derrotado ? tx('Volkare foi derrotado.') : alvo ? tx`Volkare vai para a city em ${this.nomeEspaco(alvo)}, a ${distancia(V.pos, alvo)} espaços dele.` : tx`Volkare vai para o portal, a ${distancia(V.pos, '0,0')} espaços dele. Se entrar, a partida está perdida.`];
    for (const fac of [DC, EL]) { const i = qt.donos[fac], n = this.pilhasDe(fac).length; l.push(i === undefined ? tx`${this.nomeFaccao(fac)}: ninguém comanda. Derrote o líder para comandar.` : tx`${this.nomeFaccao(fac)}: ${J.herois[i].nome} comanda. Grupos de seguidores no mapa: ${n}.`); } if (V.seguidores.length) l.push(tx`Infiltrados com Volkare: ${V.seguidores.length}, força ${this.forcaDe(V.seguidores)}.`); return l;
  },
};
