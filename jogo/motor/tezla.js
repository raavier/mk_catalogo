// Shades of Tezla: líderes de facção, Necropolis, Graveyard, Hidden Valley, cities em ruínas, Ambush, Pursuit e começar no Level 3.
import { tx } from '../idioma.js?v=69'; import { centro, distancia, vizinhos } from './mapa.js?v=69'; import { BASICAS, COR_M } from './efeitos.js?v=69'; import { LINHAS_FAME } from './contas.js?v=69';
export const TEZLA = ['life_and_death', 'realm_of_the_dead', 'hidden_valley', 'lost_relic'];
/** Regras opcionais do mesmo manual, que valem em qualquer cenário. */
export const VARIANTES = ['emboscada', 'perseguicao', 'nivel3', 'cavalos', 'quests', 'quests_fas', 'duelo'];
const F = 'fire', G = 'ice', FF = 'cold_fire', N = 'physical', DC = 'dark_crusader', EL = 'elementalist';
/** Por level: [Armor, quanto cai se tudo for bloqueado, resistências, ataques, habilidades, fichas verdes/marrons/vermelhas]. */
export const LIDERES = {
  [DC]: { 1: [5, 0, [N], [[5, N]], ['brutal', 'vampiric'], [0, 1, 0]], 2: [4, 0, [N], [[6, N]], ['vampiric'], [0, 0, 1]], 3: [3, 0, [N], [[8, N]], ['vampiric'], [1, 0, 1]], 4: [4, 0, [], ['green', 'green'], [], [0, 1, 1]], 5: [4, 0, [], [[6, N]], ['poison'], [1, 1, 1]], 6: [4, 0, [], [[6, N]], ['assassination', 'paralyze'], [2, 1, 1]], 7: [4, 0, [], ['brown', 'brown'], [], [1, 2, 1]], 8: [4, 0, [], [[8, N]], ['poison'], [1, 1, 2]], 9: [4, 0, [], [[8, N]], ['assassination', 'paralyze'], [2, 1, 2]], 10: [4, 0, [], ['red', 'red'], [], [1, 2, 2]], 11: [4, 0, [], [[10, N]], ['poison'], [2, 2, 2]], 12: [4, 0, [], [[10, N]], ['assassination', 'paralyze'], [3, 2, 2]] },
  [EL]: { 1: [6, 3, [F], [[2, F], [2, G], [2, FF]], ['elusive'], [2, 0, 0]], 2: [5, 0, [G], [[4, G]], ['paralyze'], [1, 1, 0]], 3: [4, 0, [F, G], [[4, FF]], ['brutal'], [2, 1, 0]], 4: [4, 0, [F], [[4, F], [4, F]], [], [2, 0, 1]], 5: [6, 3, [], [[3, F], [3, G], [3, FF]], ['elusive'], [1, 1, 1]], 6: [4, 0, [F], [[5, F], [5, F]], [], [2, 1, 1]], 7: [4, 0, [F, G], [[6, FF]], ['brutal'], [3, 1, 1]], 8: [5, 0, [G], [[7, G]], ['paralyze'], [2, 2, 1]], 9: [6, 3, [], [[4, F], [4, G], [4, FF]], ['elusive', 'swift'], [2, 1, 2]], 10: [5, 0, [G], [[8, G]], ['paralyze'], [3, 1, 2]], 11: [4, 0, [F, G], [[8, FF]], ['brutal'], [2, 2, 2]], 12: [4, 0, [F], [[8, F], [8, F]], [], [3, 2, 2]] },
};
// Qual city vira a casa de qual líder, e como ele se chama em cada cenário.
const CASAS = { life_and_death: { green: 'hidden_valley', red: 'necropolis' }, realm_of_the_dead: { blue: 'necropolis' }, hidden_valley: { white: 'hidden_valley' }, lost_relic: {} }, DE = { necropolis: DC, hidden_valley: EL };
const TITULO = { life_and_death: { [DC]: 'Dark Tezla', [EL]: 'Tezla\'s Spirit' }, realm_of_the_dead: { [DC]: 'Necromancer' }, hidden_valley: { [EL]: 'High Priestess' } };
const GLADES = { life_and_death: { competitive: [0, 0, 3, 4, 5], coop: [0, 0, 3, 4, 5], solo: [0, 3] }, realm_of_the_dead: { competitive: [0, 0, 2, 3, 4], coop: [0, 0, 3, 4, 5], solo: [0, 2] } };
const FICHAS_CEM = [null, ['green', 'green'], ['green', 'brown'], ['red'], ['green', 'red'], ['brown', 'red']], PREMIO_CEM = [null, ['advanced_action'], ['spell'], ['any_unit'], ['artifact'], ['artifact', 'advanced_action']];
const SOLTOS = ['orc_marauders', 'draconum'], FORTES = ['keep', 'mage_tower', 'city', 'volkares_camp'], ABRIGOS = ['village', 'oasis', 'refugee_camp'];
/** Os tiles de city que cada cenário manda usar; os que faltarem são sorteados. */
const CERTAS = { life_and_death: [5, 8], realm_of_the_dead: [5, 6], hidden_valley: [5, 7] };
const temGlade = t => Object.values(t.spaces).some(s => s.site === 'magical_glade');

export const METODOS_TEZLA = {
  // ---------- preparação ----------
  /** Fichas de facção em pilhas próprias, líderes e o que falta para vencer. */
  preparaTezla(par) {
    const J = this.J, c = this.config.cenario, z = J.tz = { cen: c, lideres: {}, cemiterios: 0, selados: 0, partes: 0, alvo: c === 'lost_relic' ? par.core_city : GLADES[c]?.[par.mode][par.players] ?? 0 }, lv = +(/level (\d+)/.exec(par.note ?? '')?.[1] ?? 0);
    for (const [cor, local] of Object.entries(CASAS[c])) { const fac = DE[local], key = `lider:${fac}`, titulo = TITULO[c][fac]; z.lideres[fac] = { fac, key, cor, level: lv, tirados: 0, marcas: {}, pos: null, derrotado: false }; this.C_.set(key, { key, modos: [], estrutura: { get name() { return tx(titulo); }, faction: fac, color: 'red', armor: 0, fame: 3, attacks: [], abilities: {} } }); }
    if (c === 'lost_relic') { J.baralhoUnits.elite = J.baralhoUnits.elite.filter(x => this.def(x).recruit.sites.some(s => s !== 'city')); return; }
    J.explVezes = c === 'hidden_valley' ? 3 : 1; J.explInflu = c === 'hidden_valley'; if (c === 'hidden_valley') J.emboscada = true; if (c === 'realm_of_the_dead') J.perseguicao = true;
    J.fac = {}; J.facDesc = {}; for (const f of [DC, EL]) { J.fac[f] = {}; J.facDesc[f] = {}; for (const cor of ['green', 'brown', 'red']) { J.fac[f][cor] = this.embaralha(this.todasDe(f, cor)); J.facDesc[f][cor] = []; } }
    for (const cor in J.pilhas) J.pilhas[cor] = J.pilhas[cor].filter(x => !this.def(x).faction);
  },
  todasDe(fac, cor) { return this.dados.cartas.filter(c => c.grupo === 'Inimigos' && c.estrutura.faction === fac && c.estrutura.color === cor).flatMap(c => Array(c.estrutura.count).fill(c.key)); },
  /** Os tiles que o cenário pede: a conta exata de glades e as cities certas. */
  tilesTezla(par, verdes, cid) {
    const so = CERTAS[this.config.cenario], n = this.config.cenario === 'lost_relic' ? 0 : this.J.tz.alvo, com = verdes.filter(x => temGlade(this.def(x))), sem = verdes.filter(x => !temGlade(this.def(x))), certas = so ? cid.filter(x => so.includes(+this.def(x).number)) : [];
    const v = n ? this.embaralha([...com.slice(0, n), ...sem.slice(0, par.countryside - n)]) : verdes.slice(0, par.countryside), resto = (n ? sem : verdes).filter(x => !v.includes(x));
    return { verdes: [...v, ...resto], cid: [...certas, ...cid.filter(x => !certas.includes(x)), ...(this.config.cenario === 'lost_relic' && par.core_city > cid.length ? ['tile:core-v'] : [])] };
  },
  fichaFac(fac, cor, serve = () => true, invocada = false) {
    const J = this.J, p = J.fac[fac][cor]; if (!p.some(serve)) p.push(...this.embaralha(J.facDesc[fac][cor].splice(0))); if (!p.some(serve)) return invocada ? this.fichaSemInvocar(cor) : this.ficha(cor); // acabaram as da facção: entra uma comum da mesma cor
    return { id: ++this.ids, key: p.splice(p.findIndex(serve), 1)[0], cor, visivel: false, fac };
  },
  /** Life and Death: 1 = tile do norte, −1 = do sul, 0 = na linha do meio (desenhos da pág. 22). */
  ladoDe(a, b) { const f = this.J.forma; return f === 'open4' ? b < 0 ? -1 : a === 1 && b === 0 ? 0 : 1 : Math.sign(f === 'open' ? b : b - a); },
  faccaoEm(a, b) { const c = this.J.tz.cen; if (c === 'lost_relic') return null; if (c === 'realm_of_the_dead') return DC; if (c === 'hidden_valley') return EL; const l = this.ladoDe(a, b) || [1, -1][this.sorteia(2)]; return l > 0 ? DC : EL; },
  /** Green City não entra no norte, e Red City não entra no sul. */
  cabeAqui(key, a, b) { const t = this.def(key); if (this.J.tz?.cen !== 'life_and_death' || t.group !== 'core_city') return true; const l = this.ladoDe(a, b); return !((+t.number === 5 && l > 0) || (+t.number === 8 && l < 0)); },
  /** Próximo tile do baralho para este lugar. Uma city que não pode ficar ali volta para o meio dos que faltam. */
  tiraTile(l, a, b) { const n = l.findIndex(x => this.cabeAqui(x, a, b)), t = l.splice(Math.max(0, n), 1)[0]; if (n > 0) this.embaralha(l); return t; },
  /** O que os cenários de Tezla mudam num espaço recém-revelado. Devolve true se já resolveu o espaço. */
  poeTezla(h, p, e, t, a, b) {
    const J = this.J, z = J.tz, s = e.site, relic = z.cen === 'lost_relic', põe = (cor, fac, visivel) => h.inimigos.push(Object.assign(fac ? this.fichaFac(fac, cor) : this.ficha(cor), { visivel }));
    if (SOLTOS.includes(s)) { const verde = s === 'orc_marauders' || (relic && t.back === 'brown'); if (verde) h.local = 'orc_marauders'; põe(verde ? 'green' : 'red', this.faccaoEm(a, b), true); this.marcaErrante(h.inimigos[0]); return true; }
    if (s === 'magical_glade' && t.back === 'green' && ['life_and_death', 'realm_of_the_dead'].includes(z.cen)) {
      const fac = this.faccaoEm(a, b); h.preso = true; if (fac === DC) h.local = 'graveyard'; if (z.cen === 'realm_of_the_dead') { h.ordem = ++z.cemiterios; for (const cor of FICHAS_CEM[h.ordem]) põe(cor, fac, false); } else for (const cor of ['green', 'brown']) põe(cor, fac, true); return true;
    }
    if (s === 'keep' && t.group === 'core_city' && +t.number === 7 && z.cen === 'hidden_valley') { põe('green', EL, false); põe('green', EL, false); return true; }
    if (relic && ['city', 'volkares_camp'].includes(s)) { J.citiesReveladas++; J.cityNova = true; h.local = 'ruined_city'; h.guardado = true; põe('red', null, false); return true; }
    if (s !== 'city') return false; J.citiesReveladas++; J.cityNova = true; const casa = CASAS[z.cen][e.colors[0]];
    if (!casa) { h.amiga = h.escudo = true; h.fichas = this.config.herois.map((_, i) => i); return true; }
    const ld = z.lideres[DE[casa]]; h.local = casa; h.lider = ld.fac; h.guardado = true; ld.pos = p; LIDERES[ld.fac][ld.level][5].forEach((n, i) => { for (; n > 0; n--) põe(['green', 'brown', 'red'][i], ld.fac, true); }); return true;
  },

  // ---------- locais ----------
  sombrio(h) { return ['necropolis', 'graveyard'].includes(h?.local); },
  clareira(h) { return (h.local === 'magical_glade' && !h.preso) || (h.local === 'hidden_valley' && !h.guardado); },
  /** Num Necropolis ou Graveyard, ou para quem começou o turno em um, valem as regras da noite, mesmo de dia. O custo de Move não muda. */
  sombra() { return !!this.J.tz && (!!this.T?.sombrio || this.sombrio(this.J.mapa[this.H?.pos])); },
  /** Algum dos próximos tiles pode ficar neste lugar? */
  cabeAlgum(a, b) { const J = this.J; return !J.tz || (J.baralhoTiles.length ? J.baralhoTiles : J.reserva).some(x => this.cabeAqui(x, a, b)); },
  tezlaPronto() { const z = this.J.tz; return z.cen === 'lost_relic' ? z.partes >= z.alvo : Object.values(z.lideres).every(l => l.derrotado) && (z.cen !== 'realm_of_the_dead' || z.selados >= z.alvo); },
  *liberta(p) {
    const J = this.J, h = J.mapa[p], T = this.T; yield* this.combate({ inimigos: h.inimigos.map(f => this.monta(f, {})), p }); if (h.inimigos.length) return; h.preso = false; this.diz(tx`Libertou: ${this.site(h.local)}`);
    if (h.ordem) { T.premios.push(...PREMIO_CEM[h.ordem].map(item => ({ item, count: 1 }))); return; } h.escudo = true; h.dono = this.eu; if (J.qt) return this.premioQuatro(h); this.reputacao(1); T.premios.push({ item: h.local === 'graveyard' ? 'spell' : 'artifact', count: 1 });
  },
  jogadasTezla(põe) {
    const J = this.J, T = this.T, p = this.H.pos, h = J.mapa[p]; if (this.C || T.interagindo || T.labirinto || J.tz.cen !== 'realm_of_the_dead' || h?.local !== 'graveyard' || h.preso || h.selado || this.outros.some(o => o.pos === p)) return;
    const cores = [...BASICAS, 'black'].filter(c => this.podePagar([c])); if (cores.length) põe({ tipo: 'acao', texto: tx('Selar o Graveyard: 1 mana (não gasta a ação)') }, function* () { yield* this.pagar([yield* this.escolheCor(tx('Pagar qual cor?'), cores)]); h.selado = h.escudo = true; h.dono = this.eu; J.tz.selados++; this.diz(tx('Selou o Graveyard')); this.reputacao(1); });
  },

  // ---------- líderes ----------
  montaLider(ld, muro) {
    if (ld.derrotado || ld.tirados >= ld.level) return null; const [armor, baixo, res, at, hab] = LIDERES[ld.fac][ld.level], id = ++this.ids;
    return { id, f: { id, key: ld.key, visivel: true }, key: ld.key, nome: this.nm(ld.key), lider: ld, armor, ...(baixo ? { baixo } : {}), ...(muro ? { muro: true } : {}), fame: 0, hab: ['arcane_immunity', ...hab], res: [...res], res0: [...res], ataques: at.map(a => typeof a === 'string' ? { invoca: a } : { value: a[0], element: a[1], hab: [...hab] }), local: false, errante: null, derrotado: false };
  },
  /** Quantos levels este Ataque tira do líder que está no grupo: um para cada vez que alcança o Armor dele. */
  niveisDe(L, r) { return Math.min(L.lider.level - L.lider.tirados, Math.floor((r.total - (r.needed - L.armor)) / L.armor)); },
  fraseLider(g, L, k, r) { const o = g.filter(i => i !== L), t = `${r.needed + (k - 1) * L.armor}`; return o.length ? tx`Derrotar ${o.map(i => i.nome).join(tx(' e '))} e tirar ${k} level(s) de ${L.nome} (${r.total} de ${t})` : tx`Tirar ${k} level(s) de ${L.nome} (${r.total} de ${t})`; },
  fraseGrupo(g, r) { if (g.filter(i => i.lider).length > 1) return tx`Atingir juntos: ${g.map(i => i.nome).join(tx(' e '))} (${r.total} de ${r.needed})`; const L = g.find(i => i.lider); return L ? this.fraseLider(g, L, this.niveisDe(L, r), r) : null; },
  /** Um líder só pode ser alvo de um Ataque por fase; Volkare e as armadilhas, de nenhum. */
  alvejavel(i) { return !i.chefe && !i.intocavel && !(i.lider && i.atacado === this.C.fase); },
  tiraLevel(L, k) {
    const ld = L.lider; L.atacado = this.C.fase; for (let n = 0; n < k; n++) { let q = ld.level - ld.tirados++; while (ld.marcas[q] !== undefined) q += .001; /* level que já tinha caído e voltou */ ld.marcas[q] = this.eu; } this.diz(tx`${L.nome} perdeu ${k} level(s)`); this.fama((ld.fama ?? 3) * k);
    if (ld.tirados >= ld.level) { L.derrotado = true; this.T.derrotados++; this.abateu(null); this.C.derrotadosFase.push(L); this.diz(tx`Derrotou ${L.nome}`); }
  },
  /** O marcador só anda quando o combate inteiro acaba. */
  desceLider(ld) { if (!ld.tirados) return; ld.level -= ld.tirados; ld.tirados = 0; if (ld.level <= 0) { ld.derrotado = true; this.diz(tx`${this.nm(ld.key)} foi derrotado de vez`, true); } else this.diz(tx`${this.nm(ld.key)} agora está no level ${ld.level}`, true); },
  liderDe(h) { return h.lider ? this.J.tz.lideres[h.lider] : null; },
  livrou(p) { const h = this.J.mapa[p], ld = this.liderDe(h); if (h.inimigos.length || (ld && !ld.derrotado)) return false; h.guardado = false; this.conquista(p); if (h.local === 'ruined_city') { this.J.tz.partes++; this.diz(tx`Achou uma parte da relíquia (${this.J.tz.partes} de ${this.J.tz.alvo})`, true); } return true; },
  /** Luta por entrar na casa de um líder ou numa city em ruínas. */
  *lutaGuardada({ p, de, prov, muro }) {
    const h = this.J.mapa[p], ld = this.liderDe(h), l = h.inimigos.map(f => this.monta(f, { muro })), ja = [...prov], L = ld && this.montaLider(ld, muro); if (L) l.push(L); for (const x of prov) l.push(...this.montaErrantes(x)); yield* this.juntaPerseguidores(l, ja, true); yield* this.chama(l, ja);
    yield* this.combate({ inimigos: l, p }); if (ld) this.desceLider(ld); if (!this.livrou(p)) { this.H.pos = de; this.T.caminho.pop(); this.diz(tx('A luta não terminou: voltou ao espaço anterior')); } else if (this.J.qt) yield* this.virouLider(p);
  },
  /** Ataque conjunto a um líder: cada um enfrenta a sua parte das fichas, e todos enfrentam o líder. */
  *conjuntoLider(p) {
    const J = this.J, h = J.mapa[p], ld = this.liderDe(h), quem = this.nm(ld.key), eu = this.H, meuT = this.T, partes = []; let resta = h.inimigos.length;
    for (const o of this.convidaveis(p)) { const n = (yield* this.escolhe(tx`Ataque conjunto a ${quem} (level ${ld.level}), com ${h.inimigos.length} fichas. Quantas ficam com ${o.nome}?`, [...Array.from({ length: resta + 1 }, (_, i) => ({ texto: String(i), v: i })), { texto: tx`Não convidar ${o.nome}`, v: -1 }])).v; if (n >= 0) { partes.push([o, n]); resta -= n; } }
    if (!partes.length) return false; const resumo = [`${eu.nome} ${resta}`, ...partes.map(([o, n]) => `${o.nome} ${n}`)].join(', ');
    for (const [o] of partes) if (!(yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`${eu.nome} propõe um ataque conjunto a ${quem}. Fichas: ${resumo}. O líder ataca todos. Se aceitar, você luta agora e perde o seu próximo turno.`, [{ texto: tx('Aceitar'), v: 1 }, { texto: tx('Recusar'), v: 0 }])).v; }))) { this.diz(tx`${o.nome} recusou o assalto conjunto`, true); return false; }
    this.diz(tx`Ataque conjunto a ${quem}: ${resumo}`, true); for (const [o] of partes) o.ordemVirada = true;
    const fichas = this.embaralha([...h.inimigos]), pos = J.ordem.indexOf(this.eu), vem = i => (J.ordem.indexOf(J.herois.indexOf(i)) - pos + J.ordem.length) % J.ordem.length; this.trava();
    const gente = [[eu, resta], ...partes.sort((a, b) => vem(a[0]) - vem(b[0]))].map(([H, n]) => ({ H, de: H.pos, fichas: fichas.splice(0, n) }));
    for (const g of gente) {
      this.H = g.H; if (g.H === eu) this.T = meuT; else { this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); } const T = g.T = this.T; T.conjunto = true;
      let vai = false; for (;;) { const c = this.custo(p), o = yield* this.janela(tx`Ataque conjunto: chegar a ${quem} custa ${c}. Move: ${T.move}`, [...(T.move >= c ? [{ tipo: 'acao', texto: tx`Atacar ${quem}`, v: 1 }] : []), { tipo: 'fim', texto: tx('Desistir do assalto'), v: 0 }]); if (o) { vai = !!o.v; break; } }
      T.agiu = true; if (!vai) { T.podeMover = false; continue; } const prov = this.provoca(g.de, p), muro = this.muro(g.de, p), l = g.fichas.map(f => this.monta(f, { muro })), L = this.montaLider(ld, muro); if (L) l.push(L);
      T.move -= this.custo(p); g.entrou = true; g.H.pos = p; T.caminho.push(g.de); const ja = [...prov]; for (const x of prov) l.push(...this.montaErrantes(x)); yield* this.juntaPerseguidores(l, ja, true); yield* this.chama(l, ja); if (l.length) yield* this.combate({ inimigos: l, p }); else T.podeMover = false;
    }
    this.H = eu; this.T = meuT; this.desceLider(ld); const ficou = this.livrou(p); if (ficou && J.qt) yield* this.virouLider(p); for (const g of gente) if (g.entrou && !(ficou && g.H === eu)) { g.H.pos = g.de; g.T.caminho.pop(); }
    for (const g of gente) { this.H = g.H; this.T = g.T; yield* this.encerra(true); } this.H = eu; this.T = meuT; return true;
  },

  // ---------- Ambush e Pursuit ----------
  /** Marca um rampaging recém-revelado; os da preparação ficam como estão. */
  /** Fichas verdes, marrons e vermelhas de um líder neste level. */
  fichasDoLider(fac, level) { return LIDERES[fac][level][5]; },
  marcaErrante(f) { const J = this.J; if (!J.round || !f) return; if (J.emboscada) f.emboscada = true; if (J.perseguicao && this.explorador != null) { f.persegue = this.explorador; f.desde = J.herois[this.explorador].turnos; } },
  /** Quem embosca alguém que vai de um espaço a menos de 3 dele para outro, sem montanha, lago ou muralha no meio. */
  emboscadas(de, p) {
    const J = this.J; if (!J.emboscada) return []; const passa = m => J.mapa[m] && !['mountain', 'lake'].includes(J.mapa[m].terreno);
    return Object.keys(J.mapa).filter(x => J.mapa[x].inimigos[0]?.emboscada && this.errante(x) && x !== p && distancia(de, x) <= 2 && distancia(p, x) <= 2 && (distancia(p, x) === 1 ? !this.muro(x, p) : vizinhos(p).some(m => vizinhos(x).includes(m) && passa(m) && !this.muro(x, m) && !this.muro(m, p))));
  },
  perseguidores() { const J = this.J, H = this.H, eu = this.eu; return !J.perseguicao || this.T.despista ? [] : Object.keys(J.mapa).filter(p => { const f = J.mapa[p].inimigos[0]; return f?.persegue === eu && H.turnos > f.desde && this.errante(p); }); },
  /** Num local habitado ou fortificado ninguém é atacado por perseguidores. */
  exposto() { const h = this.J.mapa[this.H.pos]; return !FORTES.includes(h.local) && !ABRIGOS.includes(h.local) && !(h.local === 'monastery' && !h.escudo); },
  quemAtaca() { const v = vizinhos(this.H.pos); return this.exposto() ? this.perseguidores().filter(p => v.includes(p) && !this.J.mapa[p].inimigos[0].cansado) : []; },
  /** Perseguidores que entram na luta que está começando; os outros andam. */
  *juntaPerseguidores(l, ja, invade) {
    if (!this.J.perseguicao) return; const v = vizinhos(this.H.pos), t = this.perseguidores(), vem = t.filter(p => v.includes(p) && !this.J.mapa[p].inimigos[0].cansado && (invade || this.exposto())); yield* this.movePerseguidores(vem); for (const p of vem) if (!ja.includes(p)) { ja.push(p); l.push(...this.montaErrantes(p)); this.diz(tx`${this.nm(this.J.mapa[p].inimigos[0].key)} alcançou você`); }
  },
  *enfrentaPerseguidores() { const l = [], ja = []; yield* this.juntaPerseguidores(l, ja); yield* this.chama(l, ja); if (l.length) yield* this.combate({ inimigos: l }); },
  /** Cada perseguidor anda 1 espaço na direção do herói. Quem lutou e sobrou só se levanta. */
  *movePerseguidores(fora = []) {
    const J = this.J, H = this.H, l = this.perseguidores().filter(p => !fora.includes(p)); if (!l.length) return; const d = new Map([[H.pos, 0]]); for (const [p, n] of d) for (const v of vizinhos(p)) if (J.mapa[v] && !d.has(v)) d.set(v, n + 1);
    for (const p of l) {
      const f = J.mapa[p].inimigos[0]; if (f.cansado) { f.cansado = false; continue; } const agora = d.get(p) ?? 99; if (agora <= 1) continue;
      const v = vizinhos(p).filter(q => { const h = J.mapa[q]; return h && h.terreno !== 'ocean' && h.local !== 'portal' && !FORTES.includes(h.local) && !h.guardado && !h.inimigos.length && !this.volkEm(q) && !J.herois.some(o => o.pos === q) && d.get(q) < agora; }), m = Math.min(...v.map(q => d.get(q))), b = v.filter(q => d.get(q) === m); if (!b.length) continue;
      const q = (yield* this.escolhe(tx`${this.nm(f.key)} persegue você: para onde ele anda?`, b.map(q => ({ texto: this.nomeEspaco(q), espaco: q, v: q })))).v, a = J.mapa[p], z = J.mapa[q]; if (!a.solto) a.local = null; a.solto = false; a.inimigos = []; z.solto = true; z.inimigos = [f]; this.diz(tx`${this.nm(f.key)} se aproximou`);
    }
  },
  /** The Hidden Valley: cada rampaging derrotado deixa revelar um tile em qualquer lugar. */
  *tilesGanhos() { const T = this.T; for (; T.tilesGanhos > 0; T.tilesGanhos--) { const l = this.lugaresLivres(99); if (!l.length) { T.tilesGanhos = 0; return; } const v = (yield* this.escolhe(tx('Você derrotou um inimigo rampaging: revelar um tile?'), [...l.map(([a, b]) => ({ texto: tx('Revelar aqui'), espaco: centro(a, b), v: [a, b] })), { texto: tx('Não revelar'), v: null }])).v; if (v) yield* this.explora(...v, 0); } },

  // ---------- começar num level mais alto ----------
  *comecaNoLevel3(n = 3) {
    const J = this.J; for (const [o, b] of [['ofertaSpells', 'baralhoSpells'], ['ofertaAcoes', 'baralhoAcoes']]) J[b].unshift(...J[o].splice(0));
    const volta = []; for (const i of J.ordem) { const H = this.H = J.herois[i]; this.T = this.novoTurno(); H.fame = Math.max(H.fame, LINHAS_FAME[n - 1]); H.nivelFame = LINHAS_FAME[n - 1]; yield* this.montaPersonagem(H, volta, n); if (n > 3) for (const [b, l] of volta.splice(0)) this.embaralha(b.splice(0, 0, ...l) && b); }
    for (const [b, l] of volta) b.push(...l); for (const b of [J.baralhoSpells, J.baralhoAcoes, J.baralhoArtefatos, J.baralhoUnits.regular]) this.embaralha(b); J.ofertaSpells = J.baralhoSpells.splice(0, 3); J.ofertaAcoes = J.baralhoAcoes.splice(0, 3); this.trava(); this.H = J.herois[0]; this.T = this.novoTurno();
  },
  *montaPersonagem(H, volta, nivel = 3) {
    const J = this.J; for (let v = 2; v <= nivel; v += 2) { this.trava(); const duas = H.pilhaSkills.splice(0, 2), x = (yield* this.escolhe(nivel === 3 ? tx('Você começa no Level 3: escolha uma Skill') : tx`Você começa no Level ${nivel}: escolha uma Skill (${v / 2} de ${nivel / 2})`, duas.map(x => ({ texto: tx`Nova Skill: ${this.nm(x)}`, skill: x, v: [x, false] })))).v[0]; J.skillsComuns.push(...duas.filter(y => y !== x)); yield* this.ganhaSkill(x); }
    for (const c of new Set(this.def(`heroi:${H.nome.toLowerCase()}`).dummy_crystals)) this.cristal(c);
    const [A, U, S, R] = [[J.baralhoAcoes, nivel + 2], [J.baralhoUnits.regular, nivel + 1], [J.baralhoSpells, nivel], [J.baralhoArtefatos, nivel - 1]].map(([b, n]) => { const l = b.splice(0, n); volta.push([b, l]); return l; }), tira = (l, x) => l.splice(l.indexOf(x), 1), leva = (l, x) => { tira(l, x); H.deck.push(this.nova(x)); this.diz(tx`Ficou com ${this.nm(x)}`); };
    this.trava(); for (let n = Math.floor((nivel - 1) / 2); n > 0; n--) leva(A, (yield* this.escolhe(tx('Fique com uma Advanced Action de graça'), A.map(x => ({ texto: this.nm(x), carta: x, v: x })))).v);
    for (let I = 6 * nivel; ;) {
      const ops = [], põe = (custo, texto, compra, x) => { if (I >= custo) ops.push({ tipo: 'compra', texto: `${texto} (${custo})`, custo, compra, ...x }); };
      for (const x of new Set(A)) põe(6, tx`Aprender ${this.nm(x)}`, function* () { leva(A, x); }, { carta: x });
      for (const x of new Set(S)) { const c = this.def(x).color[0]; põe(9, tx`Aprender ${this.nm(x)}`, function* () { leva(S, x); }, { carta: x }); if (H.cristais[c]) põe(7, tx`Aprender ${this.nm(x)} com 1 cristal ${COR_M[c]}`, function* () { H.cristais[c]--; leva(S, x); }, { carta: x }); }
      for (const x of new Set(U)) { const r = this.def(x).recruit, cs = BASICAS.filter(c => H.cristais[c]); if (H.units.length < this.comandos() && (!r.mana || cs.length)) põe(r.influence, tx`Recrutar ${this.nm(x)}`, function* () { let marca; if (r.mana) { marca = yield* this.escolheCor(tx('Pagar mana de qual cor?'), cs); H.cristais[marca]--; } tira(U, x); H.units.push({ ...this.nova(x), gasta: false, feridas: 0, lealdade: false, ...(marca ? { marca } : {}) }); this.marco('recrutou', 1, H); this.diz(tx`Recrutou ${this.nm(x)}`); }, { carta: x }); }
      for (const x of new Set(R)) põe(12, tx`Comprar ${this.nm(x)}`, function* () { leva(R, x); }, { carta: x }); for (const c of BASICAS) if (H.cristais[c] < 3) põe(3, tx`Comprar 1 cristal ${COR_M[c]}`, function* () { this.cristal(c); });
      if (!ops.length) { if (I) this.fama(1); break; } const o = yield* this.escolhe(tx`Monte o seu herói. Influence para gastar: ${I}`, [...ops, { texto: I ? tx('Terminar: o que sobra vale Fame +1') : tx('Terminar'), fim: true, confirma: 1 }]); if (o.fim) { if (I) this.fama(1); break; } yield* o.compra.call(this); I -= o.custo;
    }
    this.embaralha(H.deck);
  },

  // ---------- pontos ----------
  /** Pontos iguais aos dos outros cenários; os que só existem aqui estão em pontosTezla. */
  pontosComuns() { const solo = !this.varios; return this.def(`cenario:${this.config.cenario === 'fury_of_the_dragon' ? 'against_the_dragon' : this.config.cenario}`).sections.find(x => x.when === 'scoring' && x.title === (solo ? 'solo' : 'cooperativo')).effects.filter(e => ['round_early', 'dummy_card', 'round_not_announced'].includes(e.per ?? e.if)); },
  partesDe(i) { return Object.values(this.J.mapa).filter(h => h.local === 'ruined_city' && h.escudo && h.dono === i).length; },
  /** Shields de um herói contra uma facção: nos locais dela e no líder. */
  shieldsContra(fac, i) { const ld = this.J.tz.lideres[fac], m = Object.entries(ld.marcas).filter(x => x[1] === i).map(x => +x[0]); return { n: m.length + Object.values(this.J.mapa).filter(h => h.preso === false && h.escudo && h.dono === i && (h.local === 'graveyard') === (fac === DC)).length, topo: Math.max(0, ...m) }; },
  premiaTezla(placar) {
    const z = this.J.tz; if (z.cen === 'lost_relic') { const v = placar.map(x => this.partesDe(x.heroi)), m = Math.max(...v), g = v.filter(n => n === m).length; placar.forEach((x, i) => { x.pontos.push([tx('Partes da relíquia'), 4 * v[i]]); if (m && v[i] === m) x.pontos.push([tx`Título: ${tx('Greatest Relic Hunter')}${g > 1 ? tx(' (empate)') : ''}`, g > 1 ? 2 : 4]); }); return; }
    for (const fac in z.lideres) { const v = placar.map(x => this.shieldsContra(fac, x.heroi)), m = Math.max(...v.map(x => x.n)); if (!m) continue; const t = Math.max(...v.filter(x => x.n === m).map(x => x.topo)), g = placar.filter((_, i) => v[i].n === m && v[i].topo === t); for (const x of g) x.pontos.push([tx`Título: ${fac === DC ? tx('Greatest Enemy dos Dark Crusaders') : tx('Greatest Enemy dos Elementalists')}${g.length > 1 ? tx(' (empate)') : ''}`, g.length > 1 ? 2 : 5]); }
  },
  pontosTezla() {
    const J = this.J, z = J.tz, ls = Object.values(z.lideres), mortos = ls.filter(l => l.derrotado), hs = J.herois.map((_, i) => i), feriu = (l, i) => Object.values(l.marcas).includes(i), tudo = this.tezlaPronto(), p = [], c = z.cen;
    if (c === 'lost_relic') { p.push([tx('Partes da relíquia'), 5 * z.partes]); if (J.coop) p.push([tx('Cada jogador achou uma parte'), hs.every(i => this.partesDe(i)) ? 5 : 0]); p.push([tx('Relíquia completa'), tudo ? 10 : 0]); return p; }
    for (const l of ls) p.push([tx`${this.nm(l.key)}: derrotado`, l.derrotado ? c === 'hidden_valley' ? 20 : 10 : 0]);
    if (c === 'life_and_death') { p.push([tx('Os dois líderes derrotados'), mortos.length === 2 ? 15 : 0]); if (J.coop) p.push([tx('Cada jogador marcou um dos líderes'), hs.every(i => ls.some(l => feriu(l, i))) ? 10 : 0], [tx('Cada jogador marcou os dois líderes'), hs.every(i => ls.every(l => feriu(l, i))) ? 10 : 0]); return p; }
    if (c === 'realm_of_the_dead') p.push([tx('Graveyards selados'), 5 * z.selados], [tx('Tudo cumprido'), tudo ? 10 : 0]); if (J.coop && !['ultimate_conquest', 'war_of_four'].includes(c)) p.push([tx('Cada jogador marcou o líder'), hs.every(i => feriu(ls[0], i)) ? 20 : 0]); return p;
  },
};
