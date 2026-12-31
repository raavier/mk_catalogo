// Uma partida, de 1 a 4 jogadores. O estado é só { config, respostas }: refazer as respostas refaz a partida inteira.
import { atacar, bloquear, danoTotal, danoUnit, level, reputation, ataqueFraco } from './contas.js?v=69';
import { DIR, centro, k, tilesVizinhos, vizinhos, xy } from './mapa.js?v=69';
import { BASICAS, COR, COR_M, FEITOS, golpe } from './efeitos.js?v=69';
import { FACCOES, HEROIS, METODOS, NOVOS, PACOTES } from './expansoes.js?v=69'; import { METODOS_VOLKARE, VOLKARE } from './volkare.js?v=69'; import { METODOS_TEZLA, TEZLA, VARIANTES } from './tezla.js?v=69'; import { APOC, METODOS_APOC } from './apocalipse.js?v=69'; import { METODOS_QUEST, QUESTS_CEN, gira } from './quests.js?v=69';
import { CARTAS_FAS, EXIGE, FAS, METODOS_FAS } from './fas.js?v=69'; import { CARTAS_QF, METODOS_QF, ehQf } from './quests_fas.js?v=69'; import { GUERRA, METODOS_QUATRO } from './quatro.js?v=69';
import { BASE, METODOS_BASE, TITULOS_BASE } from './base.js?v=69'; import { COM_DUELO, METODOS_DUELO } from './duelo.js?v=69';
import { idioma, nome, tabela, textoCarta, tx } from '../idioma.js?v=69';

// Cópias de cada Unit no baralho (numeração impressa nas cartas e tabela do mod).
export const COPIAS = { peasants: 3, catapults: 3, altem_guardians: 3, northern_monks: 1, savage_monks: 1, red_cape_monks: 1, heroes_blue: 1, heroes_red: 1, heroes_green: 1, heroes_white: 1 };
export const FORA = ['mysterious_box']; // ainda sem execução: não entra no baralho
const SITE = tabela({ orc_marauders: 'Marauding Orcs', draconum: 'Draconum', village: 'Village', monastery: 'Monastery', keep: 'Keep', mage_tower: 'Mage Tower', city: 'City', crystal_mine: 'Crystal Mine', magical_glade: 'Magical Glade', monster_den: 'Monster Den', spawning_grounds: 'Spawning Grounds', dungeon: 'Dungeon', tomb: 'Tomb', ancient_ruins: 'Ancient Ruins', portal: 'Portal', deep_mine: 'Deep Mine', refugee_camp: 'Refugee Camp', maze: 'Maze', labyrinth: 'Labyrinth', oasis: 'Oasis', ziggurat: 'Ziggurat', pyramid: 'Pyramid', volkares_camp: "Volkare's Camp", hidden_valley: 'Hidden Valley', necropolis: 'Necropolis', graveyard: 'Graveyard', ruined_city: 'Ruined City' });
const TERR = tabela({ plains: 'Plains', hills: 'Hills', forest: 'Forest', wasteland: 'Wasteland', desert: 'Desert', swamp: 'Swamp', lake: 'Lake', mountain: 'Mountain', ocean: 'Ocean', city: 'City' });
const FORTES = ['keep', 'mage_tower', 'city'], AVENTURA = ['monster_den', 'spawning_grounds', 'dungeon', 'tomb', 'ancient_ruins'], MARCADOS = ['maze', 'labyrinth', 'ziggurat', 'pyramid'], ERRANTES = ['orc_marauders', 'draconum'];
const SOBRE_INIMIGO = ['chosen_enemy', 'same_enemy', 'another_enemy', 'other_enemies', 'all_enemies', 'unfortified_enemy', 'up_to_3_enemies'];
const soma = l => l.reduce((a, b) => a + b, 0);
Object.assign(FEITOS, NOVOS);
class Fim extends Error {}

const CQ = 'conquer_and_hold';
const barato = (m, p, x) => { if (!(m.get(p)?.custo <= x.custo)) m.set(p, x); };
export class Partida {
  constructor(dados, config, respostas = []) {
    this.dados = dados; this.config = { cenario: 'first_reconnaissance', heroi: 'goldyx', semente: 1, ...config }; this.config.herois ??= [this.config.heroi];
    this.C_ = new Map([...dados.cartas, ...CARTAS_FAS, ...CARTAS_QF].map(c => [c.key, c])); this.reinicia(respostas);
  }
  reinicia(respostas) {
    this.respostas = []; this.passos = []; this.autos = []; this.C = this.T = this.H = null; this.limite = 0; this.motivo = null; this.log = []; this.fim = null; this.pedido = undefined; this.s = this.config.semente >>> 0; this.ids = 0; this.nDado = 0; this.rolagens = []; this.vindo = null;
    this.gen = this.jogo(); this.avanca(); for (const r of respostas) this.responder(r);
  }
  avanca(v) { const r = this.gen.next(v); this.pedido = r.done ? null : r.value; }
  /** Quem precisa responder agora (posição em J.herois). */
  get eu() { return this.J.herois.indexOf(this.H); }
  get varios() { return this.config.herois.length > 1; }
  get outros() { return this.J.herois.filter(h => h !== this.H); }
  /** Faz uma conta do ponto de vista de outro herói (mão, Level, Units…), sem mudar de quem é a vez. */
  como(H, f) { const a = this.H; this.H = H; try { return f(); } finally { this.H = a; } }
  *noLugarDe(H, g) { const a = this.H; this.H = H; const r = yield* g.call(this); this.H = a; return r; }
  responder(i) {
    if (!this.pedido || !(i >= 0 && i < this.pedido.opcoes.length)) throw new RangeError(`resposta inválida: ${i}`);
    const { texto, opcoes, quem } = this.pedido; this.passos.push({ quem, pergunta: texto, texto: opcoes[i].texto, tipo: opcoes[i].tipo ?? null }); this.respostas.push(i); this.avanca(i);
  }
  /** Até qual resposta o herói `e` pode voltar: nada novo revelado depois dela, e nenhuma resposta de outro jogador. */
  limiteDe(e = this.passos.at(-1)?.quem) { let n = this.respostas.length; while (n > this.limite && this.passos[n - 1].quem === e) n--; return n; }
  podeDesfazer(e) { return this.respostas.length > this.limiteDe(e); }
  /** Volta a partida para quando só existiam as primeiras `n` respostas. */
  voltar(n, e) { if (!(n >= this.limiteDe(e) && n < this.respostas.length)) return false; for (const k of ['v13', 'v18', 'v19']) if (this.config[k] > n) this.config[k] = n; this.reinicia(this.respostas.slice(0, n)); return true; }
  desfazer(e) { return this.voltar(this.respostas.length - 1, e); }
  salvar() { return { config: this.config, respostas: [...this.respostas] }; }
  /** Algo novo apareceu: as respostas dadas até aqui não voltam mais. */
  trava(motivo = tx('algo novo foi revelado')) { this.limite = this.respostas.length; this.motivo = motivo; }
  diz(t, geral) { this.log.push(this.varios && !geral && this.H ? `${this.H.nome}: ${t}` : t); }

  // ---------- utilidades ----------
  sorteia(n) { this.s = (this.s + 0x6D2B79F5) >>> 0; let t = this.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n; }
  embaralha(l) { for (let i = l.length - 1; i > 0; i--) { const j = this.sorteia(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  /** Rola um dado de mana. Os que não são da Source ficam em `rolagens`, só para a tela mostrar. */
  rolaDado(avulso = true) { const c = ['red', 'blue', 'white', 'green', 'gold', 'black'][this.sorteia(6)]; if (avulso) this.rolagens.push(c); return c; }
  /** Dado novo da Source. `id` e `n` (quantas vezes foi rolado de novo) só servem para a tela. */
  dadoNovo() { return { cor: this.rolaDado(false), usado: false, id: ++this.nDado, n: 0 }; }
  rola(d) { d.cor = this.rolaDado(false); d.n++; }
  def(key) { return key === 'wound' ? { name: tx('Wound'), type: 'wound', color: [], modes: [] } : this.C_.get(key).estrutura; }
  nome(x) { return this.nm(x.key); }
  /** Nome no idioma da tela; `i`, a parte da carta que tem nome próprio (as duas metades de uma Spell). */
  nm(key, i) { const d = this.def(key), m = d.modes?.[i]; return m?.name ? nome(`${key}#${i}`, m.name) : nome(key, d.name); }
  /** O que o botão de confirmar diz (`faz` nas opções): escolher uma carta às vezes é ficar com ela e às vezes é devolver. */
  ficar(x) { return tx`Ficar com ${this.nm(x)}`; }
  nova(key) { return { id: ++this.ids, key }; }
  /** Um feito do herói da vez (derrotou um Draconum, conquistou uma city…), para as conquistas do perfil. A partida nunca lê isto. */
  marco(k, n = 1, H = this.H) { const m = H.marcos ??= {}; m[k] = Math.max(m[k] ?? 0, n); }
  /** Mais um derrotado: `cor` é a da ficha dele. */
  abateu(cor) { this.H.abatidos = (this.H.abatidos ?? 0) + 1; if (cor === 'red') this.marco('draconum'); if (this.C) this.marco('combate', this.C.abateu = (this.C.abateu ?? 0) + 1); }
  /** Um Wound novo para `H`. `sofridos` e `abatidos` só servem para o resumo da partida e as conquistas. */
  ferida(H = this.H) { H.sofridos = (H.sofridos ?? 0) + 1; return this.nova('wound'); }
  tira(zona, id) { const l = this.H[zona], i = l.findIndex(x => x.id === id); return i >= 0 ? l.splice(i, 1)[0] : null; }
  nomeUnit(u) { return `${this.nm(u.key)}${u.feridas ? tx(' (ferida)') : ''}`; }
  nomeEspaco(p) { const h = this.J.mapa[p]; return `${TERR[h.terreno]}${h.local ? tx` com ${SITE[h.local]}` : ''}`; }
  *escolhe(texto, opcoes) { if (!opcoes.length) throw new Error(`pergunta sem opções: ${texto}`); if (opcoes.length === 1 && !opcoes[0].confirma) { this.autos.push({ n: this.respostas.length, quem: this.eu, texto, opcao: opcoes[0].texto, carta: opcoes[0].carta }); return opcoes[0]; } return opcoes[yield { texto, opcoes, quem: this.eu, fonte: this.vindo }]; }
  *escolheCor(texto, cores) { return (yield* this.escolhe(texto, cores.map(x => ({ texto: COR_M[x], cor: x, v: x })))).v; }
  /** Enquanto `g` roda, as perguntas dizem de que peça elas vêm (`pedido.fonte`). Só serve para a tela. */
  *vemDe(key, g) { const a = this.vindo; this.vindo = key ?? a; try { return yield* g; } finally { this.vindo = a; } }
  fazer(l, c) { return this.vemDe(c?.carta?.key ?? c?.skill?.key ?? c?.unit?.key ?? c?.tatica, this.fazEfeitos(l, c)); }
  *fazEfeitos(l, c) { for (const e of l) { const f = FEITOS[e.do]; if (!f) throw new Error(`efeito sem execução: ${e.do}`); yield* f.call(this, e, c); } }
  /** Partida criada depois das expansões (regras 10 em diante). */
  get novo() { return this.config.v >= 10; }
  /** Os pontos de Heal que sobram ficam guardados até o próximo combate ou o fim do turno. Partida mais antiga passa a valer da resposta `config.v13` em diante. */
  get guardaCura() { return this.config.v >= 13 || this.respostas.length >= (this.config.v13 ?? Infinity); }
  /** Sozinho, o herói sempre conta como o de menor Fame: Motivation dá a mana (ou o Fame) e Regenerate compra a carta. Partida solo mais antiga passa a valer da resposta `config.v19` em diante. */
  get menorFame() { return this.varios ? this.outros.every(h => h.fame > this.H.fame) : this.config.v >= 19 || this.respostas.length >= (this.config.v19 ?? Infinity); }
  /** Underground Attack também ignora a fortificação do local, e não só as muralhas. Partida solo mais antiga passa a valer da resposta `config.v18` em diante. */
  get ignoraLocal() { return this.config.v >= 18 || this.respostas.length >= (this.config.v18 ?? Infinity); }
  site(x) { return SITE[x]; }
  nomeTerreno(x) { return TERR[x]; }
  get noite() { return this.J.noite || !!this.C?.noturno || this.sombra(); }
  get nv() { const x = level({ fame: this.H.nivelFame }); if (this.H.mithril === 'heroi') x.armor++; return x; }
  get podeInfluencia() { return (this.J.explInflu && this.T.podeMover && !this.T.labirinto) || this.T.interagindo || !!this.T.restaurando || this.T.juntando?.tipo === 'influence' || this.T.compraExtra.length > 0 || this.T.recrutando || this.T.trocas.length > 0 || this.H.mao.some(x => x.key === 'learning' || x.key === 'ruthless_coercion' || (x.key === 'peaceful_moment' && !this.T.agiu)); }

  // ---------- valores ----------
  valor(a, c) {
    if (typeof a === 'number') return a; if (!a) return 0;
    if (a.up_to !== undefined) return a.up_to; if (a.if_token !== undefined) return a.base + (c?.unit?.marca === a.if_token ? a.bonus : 0);
    if (a.equals === 'terrain_cost_of_your_space') { const h = this.J.mapa[this.H.pos]; return h.local === 'city' ? 2 : { mountain: 5, lake: 2 }[h.terreno] ?? this.J.custos[h.terreno]?.[this.J.noite ? 'night' : 'day'] ?? 2; }
    if (a.per === 'ability_or_attack_color_of_blocked_enemy') return at => a.base + a.each * (at.i.hab.length + at.i.res.length + (at.a.element === 'physical' ? 0 : at.a.element === 'cold_fire' ? 2 : 1));
    const n = this.conta(a.per, c); return (a.base ?? 0) + a.each * Math.min(n, a.max ?? Infinity);
  }
  conta(per, c) {
    const H = this.H, T = this.T;
    switch (per) {
      case 'ready_unwounded_unit': return H.units.filter(u => !u.gasta && !u.feridas).length;
      case 'crystal_color_owned': return BASICAS.filter(x => H.cristais[x]).length;
      case 'wound_in_hand_or_on_units': return H.mao.filter(x => x.key === 'wound').length + soma(H.units.map(u => u.feridas));
      case 'card_discarded_for_this': return c.largadas ?? 0;
      case 'enemy_faced': if (this.C?.duelo) return this.contaRival(); return this.C ? this.C.inimigos.length : 0;
      case 'unit_recruited': return T.recrutadas; case 'enemy_defeated': return T.derrotados; case 'heal_point_spent': return T.curas;
      case 'enemy_blocked': return T.bloqueados; case 'wound_received_this_combat': return this.C?.feridas ?? 0; case 'wound_healed_from_hand': return T.curadasMao;
      case 'pair_green_red': case 'pair_green_blue': case 'pair_white_red': case 'pair_white_blue': { const [a, b] = per.slice(5).split('_'); return Math.min(H.cristais[a], H.cristais[b]); }
      case 'own_unit_that_attacked_or_blocked': return T.unitsQueLutaram.size;
      default: if (per?.startsWith('spell_cast_')) return T.spells.filter(x => x.includes(per.slice(11))).length; throw new Error(`contagem sem execução: ${per}`);
    }
  }
  condicao(x, c) {
    switch (x) {
      case 'used_in_interaction': return this.T.interagindo; case 'not_in_combat': return !this.C; case 'is_night': return this.noite; case 'is_day': return !this.noite;
      case 'in_forest': return this.J.mapa[this.H.pos].terreno === 'forest'; case 'readied_a_unit': return !!c.prontaUnit; case 'least_fame_not_tied': return this.menorFame;
      case 'deck_not_empty': return this.H.deck.length > 0; case 'two_cards_in_hand': return this.H.mao.length >= 2;
      case 'no_wound_to_hand_this_combat': return !this.C?.feridas; case 'no_unit_recruited': return !this.T.recrutouPagando; case 'end_turn_in_hills': return this.J.mapa[this.H.pos].terreno === 'hills'; case 'end_turn_in_mountains': return this.J.mapa[this.H.pos].terreno === 'mountain';
      case 'paid_red_or_least_fame': case 'paid_green_or_least_fame': return c.cor === x.split('_')[1] || this.condicao('least_fame_not_tied', c); case 'at_magical_glade': return this.clareira(this.J.mapa[this.H.pos]); case 'at_fortified_site': return FORTES.includes(this.J.mapa[this.H.pos].local);
      case 'played_as_action': case 'recruited_this_turn': case 'defeat_that_enemy_alone': case 'this_attack_defeated_enemy': return false; // ver o efeito "if"
      default: throw new Error(`condição sem execução: ${x}`);
    }
  }
  bonusDe(stat, c) {
    let n = c?.bonus?.stats.includes(stat) ? c.bonus.amount : 0;
    if (c?.unit) { for (const e of this.T.bonusUnits) if (e.stats.includes(stat) && !(e.menos && e.menos === c.unit)) n += e.amount; n += this.doBanner(c.unit, stat); }
    return n;
  }
  soma(stat, v, c, e) {
    let n = v + this.bonusDe(stat, c); const T = this.T;
    if (c?.unit && T.lideranca) { const o = T.lideranca.find(o => o.stat === (stat === 'block' ? 'block' : e.kind === 'melee' ? 'attack' : e.kind)); if (o) { n += o.amount; T.lideranca = null; } }
    if (c?.carta && T.reforco && ['attack', 'block'].includes(stat)) { n += T.reforco.find(b => b.stat === stat).amount; T.reforco = null; }
    if (c?.pagou && T.sobrecarga?.cor === c.pagou) { n += T.sobrecarga.valor; T.sobrecarga = null; }
    if (this.J.qf) n += this.extraQf(stat, v, c); return this.somaNova(stat, n, c);
  }
  bannerDe(u) { return u.banner ? this.def(u.banner.key).modes[0].effects : []; }
  doBanner(u, stat) { return soma(this.bannerDe(u).filter(e => e.do === 'modify' && e.stats.includes(stat)).map(e => e.amount)); }
  armorUnit(u) { return this.def(u.key).armor + +(!!u.id && this.H.mithril === u.id) + this.doBanner(u, 'armor') + soma(this.T.bonusUnits.filter(e => e.stats.includes('armor')).map(e => e.amount)); }
  resUnit(u) { return [...(this.def(u.key).resistances ?? []), ...this.T.resUnits, ...this.T.resDaUnit.filter(x => x.u === u.id).flatMap(x => x.el), ...this.bannerDe(u).filter(e => e.do === 'gain_resistance').map(e => e.element)]; }
  marcaAtaque(c) {
    if (!c?.unit || !this.C) return; this.T.unitsQueLutaram.add(c.unit);
    if (!c.marcou && this.bannerDe(c.unit).some(e => e.event === 'attached_unit_attacks_or_blocks')) { c.marcou = true; this.fama(1); }
  }
  fama(n) {
    if (!n || this.C?.semFama) return; const antes = level({ fame: this.H.fame }).level; this.H.fame += n; const extra = this.J.famePorLinha * Math.max(0, level({ fame: this.H.fame }).level - antes); this.H.fame += extra;
    this.diz(tx`Fame ${n > 0 ? '+' : ''}${n}${extra ? tx` e +${extra} por cruzar a linha` : ''} (${this.H.fame})`);
  }
  reputacao(n) {
    if (this.C?.semFama) return; const m = this.T?.mascara; if (n < 0 && m) { n += m.n; this.T.mascara = null; if (m.para) { m.para.reputation = Math.max(-7, m.para.reputation - 1); this.diz(tx`${m.para.nome}: Reputation −1`, true); } }
    this.H.reputation = Math.max(-7, Math.min(7, this.H.reputation + n)); if (n) this.diz(tx`Reputation ${n > 0 ? '+' : ''}${n}`);
  }
  cristal(cor) { if (this.H.cristais[cor] < 3) this.H.cristais[cor]++; else this.H.manas[cor]++; }
  *corDe(color, c) {
    if (Array.isArray(color)) return [yield* this.escolheCor(tx('Qual cristal você ganha?'), color)];
    const H = this.H, tem = BASICAS.filter(x => H.cristais[x]), nao = BASICAS.filter(x => !H.cristais[x]);
    switch (color) {
      case 'same_as_paid': case 'chosen': case 'rolled': return [c.cor];
      case 'same_as_thrown_away': return [yield* this.escolheCor(tx('Qual cor?'), c.cor)];
      case 'each_not_matching_thrown_away': { const f = c.cor.length > 1 ? [yield* this.escolheCor(tx('A carta conta como qual cor?'), c.cor)] : c.cor; return BASICAS.filter(x => !f.includes(x)); }
      case 'one_you_own': return tem.length ? [yield* this.escolheCor(tx('Qual cristal?'), tem)] : [];
      case 'one_you_do_not_own': return nao.length ? [yield* this.escolheCor(tx('Qual cristal?'), nao)] : [];
      case 'in_source': { const l = BASICAS.filter(x => this.J.fonte.some(d => d.cor === x)); return l.length ? [yield* this.escolheCor(tx('Qual cristal?'), l)] : []; }
      case 'spell_in_offer': { const l = [...new Set(this.J.ofertaSpells.flatMap(x => this.def(x).color))]; return l.length ? [yield* this.escolheCor(tx('Qual cristal?'), l)] : []; }
      case 'two_different_spells_in_offer': { const l = this.J.ofertaSpells.filter(x => !(c.usadas ??= []).includes(x)); if (!l.length) return []; const x = (yield* this.escolhe(tx('Cristal da cor de qual Spell?'), l.map(x => ({ texto: `${this.nm(x)} (${this.def(x).color.map(y => COR_M[y]).join('/')})`, carta: x, v: x })))).v; c.usadas.push(x); return [yield* this.escolheCor(tx('Qual cristal?'), this.def(x).color)]; }
      case 'same_as_discarded_or_any_if_artifact': { const l = this.def(c.largada.key).color; return [yield* this.escolheCor(tx('Qual cristal?'), Array.isArray(l) && l.length ? l : BASICAS)]; }
      default: throw new Error(`cor sem execução: ${color}`);
    }
  }
  /** Wound na mão de outro jogador, fora do combate dele. */
  fereOutro(H) { H.mao.push(this.ferida(H)); this.diz(tx`${H.nome} recebeu 1 Wound`, true); }
  noCentro(faz) { return this.outros.flatMap(h => h.skills.filter(s => s.centro && this.def(s.key).modes[0].effects.some(e => e.do === 'while_in_center' && e.effects.some(x => x.do === faz)))); }
  /** Mana Exploit e Mana Curse: usar certas cores no seu turno dá Wound, 1 vez por cor. */
  *usouMana(cor) {
    if (!this.varios) return; for (const s of this.noCentro('wound_for_other_colors')) if (s.marca !== cor && !this.T.multas.has(cor)) { this.T.multas.add(cor); this.diz(tx('Mana Exploit: 1 Wound')); yield* this.ferir(1); }
    for (const h of this.outros) if (h.maldicao === cor && !this.T.multas.has('curse')) { this.T.multas.add('curse'); this.diz(tx('Mana Curse: 1 Wound')); yield* this.ferir(1); }
  }
  compra(n) { for (; n > 0 && this.H.deck.length; n--) { this.H.mao.push(this.H.deck.shift()); this.trava(tx('cartas foram compradas')); } return n; }
  /** Compra, e se o Deed deck acabar no meio oferece a Long Night e continua (manual, End of Turn, nota da compra). Das regras 17 em diante. */
  *compraMais(n) {
    const falta = this.compra(n), H = this.H, t = H.tatica, tat = t && !t.virada && this.def(t.key).modes[0].effects[0]; if (this.config.v < 17 || !this.config.v || !(falta > 0) || tat?.timing !== 'deck_empty' || !H.descarte.length) return;
    if (!(yield* this.escolhe(tx`O Deed deck acabou e ainda faltam cartas para comprar (${falta}). Usar Long Night e continuar?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) return; t.virada = true; yield* this.fazer(tat.effects, { tatica: t.key }); this.compra(falta);
  }
  *ferir(n) {
    for (; n > 0; n--) {
      const w = this.ferida(); this.H.mao.push(w); this.T.feridas.push(w.id); if (this.C) this.C.feridas++;
      for (const r of this.T.reacoes.filter(r => r.e.event === 'wound_to_hand')) { r.n++; const [a, b] = { first_three_this_turn: [1, 3], first_this_turn: [1, 1], second_to_fourth_this_turn: [2, 4] }[r.e.limit] ?? [1, 99]; if (r.n >= a && r.n <= b) yield* this.fazer(r.e.effects, r.c); }
    }
  }
  *curar(n) {
    if (this.T.juntando?.tipo === 'heal') { this.T.juntando.tem += n; this.T.curas += n; return; }
    if (this.guardaCura) { n += this.T.cura ?? 0; this.T.cura = 0; }
    for (; n > 0;) {
      const ops = []; if (this.H.mao.some(x => x.key === 'wound')) ops.push({ texto: tx('Curar 1 Wound da mão (1)'), v: 'mao', confirma: 1 });
      for (const u of this.H.units) if (u.feridas && this.def(u.key).level <= n) ops.push({ texto: tx`Curar ${this.nomeUnit(u)} (${this.def(u.key).level})`, v: u });
      if (!ops.length) return this.sobraCura(n); const v = (yield* this.escolhe(tx`Heal: restam ${n}`, [...ops, { texto: tx('Parar de curar'), v: null }])).v; if (!v) return this.sobraCura(n);
      const g = v === 'mao' ? 1 : this.def(v.key).level; n -= g; this.T.curas += g;
      if (v === 'mao') { this.T.curadasMao++; this.tira('mao', this.H.mao.find(x => x.key === 'wound').id); for (const r of this.T.reacoes) if (r.e.event === 'wound_healed_from_hand') yield* this.fazer(r.e.effects, r.c); } else { v.feridas--; this.T.unitsCuradas.push(v.id); if (this.T.prontaCuradas) v.gasta = false; }
    }
  }
  sobraCura(n) {
    if (!this.guardaCura) return; this.T.cura = n; const l = this.H.units.filter(u => u.feridas && this.def(u.key).level > n);
    this.diz(l.length ? tx`Heal guardado neste turno: ${n}. ${l.map(u => tx`Curar ${this.nm(u.key)} custa ${this.def(u.key).level}`).join('. ')}.` : tx`Heal guardado neste turno: ${n}`);
  }
  /** Cartas da oferta que `use_offer_card` pode usar agora com esta cor. */
  daOferta(e, cor, c = {}) {
    const daVez = m => (e.use === 'as_from_hand' || (m.mode ?? 'basic') === e.use) && (e.free || this.podePagar(m.cost.mana));
    return (e.from === 'advanced_action_offer' ? this.J.ofertaAcoes : this.J.ofertaSpells).filter(x => x !== c.carta?.key).filter(x => e.color === 'any' || this.def(x).color.some(y => [].concat(cor).includes(y))).flatMap(x => this.def(x).modes.filter(m => daVez(m) && (!e.free || e.even_by_day || this.noite || !m.cost?.mana?.includes('black')) && this.naHora(m) && this.util(m.effects, { cores: this.def(x).color })).map(m => ({ x, m })));
  }
  /** Ao descartar para usar uma carta da oferta: o que a cor desta carta permite. A tela mostra antes da escolha. */
  notaDescarte(e, c, key) { const u = e.effects?.find(x => x.do === 'use_offer_card' && x.color === 'same_as_discarded'); if (!u) return; const l = this.daOferta(u, this.def(key).color, c).map(({ x, m }) => this.nm(x, this.def(x).modes.indexOf(m))); return l.length ? tx`Usa: ${l.join(', ')}` : tx('Nada na oferta serve agora com esta cor'); }
  *largar(e, c, verbo) {
    const serve = x => { const d = this.def(x.key), w = x.key === 'wound'; return x !== c.carta && !ehQf(x.key) && { any_card: true, non_wound: !w, wound: w, action_card: /action/.test(d.type), colored_card: !w && Array.isArray(d.color) }[e.filter]; };
    const livre = e.count === 'any_number' || e.count?.up_to, max = e.count === 'any_number' ? 99 : e.count?.up_to ?? e.count; let n = 0, ult = null; const todas = [];
    while (n < max) {
      const l = this.H.mao.filter(serve); if (!l.length) break;
      const x = (yield* this.escolhe(tx`Qual carta ${tx(verbo)}?`, [...l.map(x => ({ texto: this.nome(x), carta: x.key, nota: this.notaDescarte(e, c, x.key), v: x })), ...(livre ? [{ texto: tx('Pronto'), v: null }] : [])])).v; if (!x) break;
      this.tira('mao', x.id); if (verbo === 'descartar') this.H.descarte.push(x); n++; ult = x; todas.push(x);
    }
    if (!livre && n < max) return;
    const cor = ult && Array.isArray(this.def(ult.key).color) ? this.def(ult.key).color : []; yield* this.fazer(e.effects, { ...c, largadas: n, largada: ult, largadasL: todas, cor });
  }

  // ---------- mana ----------
  usavel(cor) { return cor === 'gold' ? !this.noite || this.T.utilizavel.includes('gold') : cor === 'black' ? this.noite || this.T.utilizavel.includes('black') : true; }
  fontes() {
    const H = this.H, T = this.T, l = [];
    for (const cor of new Set(T.infinita)) if (this.usavel(cor)) l.push({ tipo: 'infinita', cor });
    for (const cor in H.manas) for (let n = 0; n < H.manas[cor]; n++) if (this.usavel(cor)) l.push({ tipo: 'ficha', cor, n });
    if (H.dadoGuardado && !H.dadoGuardado.usado) l.push({ tipo: 'guardado', cor: H.dadoGuardado.cor });
    for (const cor of BASICAS) for (let n = 0; n < H.cristais[cor]; n++) l.push({ tipo: 'cristal', cor, n });
    if (T.dados > 0) for (const d of this.J.fonte) if (!d.usado) { if (this.usavel(d.cor)) l.push({ tipo: 'dado', cor: d.cor, d }); for (const w of T.curinga) if (w.usos > 0 && w.de.includes(d.cor)) l.push({ tipo: 'dado', cor: d.cor, d, curinga: w }); }
    return l;
  }
  serve(f, cor) { return f.curinga ? f.curinga.para.includes(cor) && (BASICAS.includes(cor) || this.usavel(cor)) : f.cor === cor || (f.cor === 'gold' && BASICAS.includes(cor)); }
  podePagar(cores, usadas = []) {
    if (!usadas.length) cores = this.comMulta(cores);
    if (!cores.length) return true; const [cor, ...r] = cores, dados = usadas.filter(f => f.tipo === 'dado');
    const vistas = new Set();
    return this.fontes().some(f => {
      const id = `${f.tipo}${f.cor}${f.n ?? ''}${f.d ? this.J.fonte.indexOf(f.d) : ''}`; if (vistas.has(f.tipo + f.cor + !!f.curinga) && f.tipo !== 'infinita' && !usadas.length) return false;
      if (!this.serve(f, cor) || (f.tipo !== 'infinita' && usadas.some(u => u.id === id)) || (f.tipo === 'dado' && (dados.length >= this.T.dados || this.T.semDado)) || (f.curinga && this.config.v >= 11 && usadas.filter(u => u.curinga === f.curinga).length >= f.curinga.usos)) return false;
      vistas.add(f.tipo + f.cor + !!f.curinga); return this.podePagar(r, [...usadas, { ...f, id }]);
    });
  }
  nomeFonte(f) { return `${{ infinita: tx('Mana sem fim'), ficha: tx('Mana'), guardado: tx('Dado da Mana Steal'), cristal: tx('Cristal'), dado: tx('Dado da Source') }[f.tipo]} ${COR_M[f.cor]}`; }
  gasta(f) {
    const H = this.H, T = this.T; if (this.C?.duelo) this.C.mana++;
    if (f.tipo === 'ficha') H.manas[f.cor]--; if (f.tipo === 'cristal') { H.cristais[f.cor]--; T.cristaisGastos.push(f.cor); } if (f.tipo === 'guardado') H.dadoGuardado.usado = true;
    if (f.tipo === 'dado') { f.d.usado = true; T.dados--; T.usouDado = true; if (f.curinga) f.curinga.usos--; if (T.dadoAlimenta && BASICAS.includes(f.d.cor)) { const dono = T.dadoAlimenta; T.dadoAlimenta = false; this.como(dono, () => this.cristal(f.d.cor)); } }
  }
  *pagar(cores) {
    const multa = this.comMulta(cores); if (multa !== cores) { cores = multa; this.T.multas.add('supressao'); for (const h of this.outros) for (const s of h.skills) if (s.key === 'mana_suppression' && s.centro) (s.marcas ??= []).push(cores.at(-1)); this.diz(tx('Mana Suppression: pagou 1 mana a mais')); }
    for (let n = 0; n < cores.length; n++) {
      const cor = cores[n], vistas = new Set(), l = this.fontes().filter(f => {
        const g = f.tipo + f.cor + !!f.curinga; if (vistas.has(g) || !this.serve(f, cor)) return false; if (f.tipo === 'dado' && this.T.semDado) return false; vistas.add(g);
        const id = `${f.tipo}${f.cor}${f.n ?? ''}${f.d ? this.J.fonte.indexOf(f.d) : ''}`; return this.podePagar(cores.slice(n + 1), [{ ...f, id }]);
      });
      this.gasta((yield* this.escolhe(tx`Pagar mana ${COR_M[cor]} com o quê?`, l.map(f => ({ texto: this.nomeFonte(f), v: f })))).v); yield* this.usouMana(cor); yield* this.reageMana(cor);
    }
  }

  // ---------- o que dá para jogar agora ----------
  naHora(m) {
    const F = this.C?.fase, t = m.timing ?? 'any';
    return { any: true, your_turn: true, any_player_turn: true, not_in_combat: !this.C, in_combat: !!this.C, combat_start: F === 'ranged' && !this.C.comecou, block_phase: F === 'block', attack_phase: F === 'attack', during_interaction: this.T.interagindo, before_using_source: !this.T.usouDado, deck_empty: !this.H.deck.length, before_your_turn: false, as_action: !this.C && !this.T.agiu && !(this.J.pvp && this.ocupado(this.H.pos)) && !this.T.juntando?.qf && this.T.podeMover && !this.T.conjunto && !this.T.labirinto, moving: !this.C && this.T.podeMover && !this.T.labirinto, not_in_interaction: !this.T.interagindo }[t] ?? false;
  }
  /** O efeito serve para alguma coisa neste momento? Evita oferecer Ataque fora de combate, por exemplo. */
  util(l, c) { return l.some(e => this.utilUm(e, c)); }
  utilUm(e, c) {
    if (this.C?.duelo) { const r = this.utilDuelo(e); if (r !== undefined) return r; }
    const novo = this.utilNovo(e, c ?? {}); if (novo !== undefined && (e.do !== 'by_color' || this.novo)) return novo; const F = this.C?.fase, H = this.H, T = this.T, ferido = H.mao.some(x => x.key === 'wound') || H.units.some(u => u.feridas);
    switch (e.do) {
      case 'attack': return F === 'attack' || (F === 'ranged' && (e.kind !== 'melee' || T.vira.some(v => v.kind) || (T.fantasma && !!c?.carta)));
      case 'block': return F === 'block';
      case 'move': return T.podeMover && !this.C || (!!this.C && T.converteMove.length > 0 && F !== 'block') || (F === 'block' && this.lentos().length > 0);
      case 'direct_move': return T.podeMover && !this.C && !T.conjunto && !T.labirinto && T.juntando?.tipo !== 'move'; case 'move_cost': case 'allow_terrain': case 'extended_reach': case 'no_provoke': return T.podeMover && !this.C;
      case 'influence': return (!this.C && this.podeInfluencia) || (F === 'block' && T.influenciaBloqueio.length > 0) || this.influenciaNaLuta();
      case 'influence_as_block': return F === 'block'; case 'convert_move': return !!this.C && F !== 'block'; case 'spend_influence': return !this.C;
      case 'heal': return !this.C && (ferido || T.juntando?.tipo === 'heal'); case 'throw_away_wounds': return e.scope === 'discard_pile_one' ? H.descarte.some(x => x.key === 'wound') : H.mao.some(x => x.key === 'wound');
      case 'choose_one': return e.options.some(o => this.util(o, c)); case 'by_time': return this.util(this.noite ? e.night : e.day, c);
      case 'if': return e.condition === 'used_in_interaction' ? false : this.condicao(e.condition, c) ? this.util(e.effects, c) : this.util(e.otherwise ?? [], c);
      case 'pay_mana_then': return e.colors.some(x => this.podePagar([x])) && (e.effects.some(x => x.do === 'by_color') ? e.colors.some(x => this.podePagar([x]) && this.util(e.effects[0].cases[x] ?? [], c)) : this.util(e.effects, c));
      case 'pay_all_mana_then': return this.podePagar(e.colors) && this.util(e.effects, c);
      case 'discard_then': case 'throw_away_then': return H.mao.some(x => x !== c.carta && !ehQf(x.key) && { any_card: true, non_wound: x.key !== 'wound', wound: x.key === 'wound', action_card: /action/.test(this.def(x.key).type), colored_card: x.key !== 'wound' && Array.isArray(this.def(x.key).color) }[e.filter]) && (this.util(e.effects, c) || e.effects.some(x => ['gain_card', 'use_that_card', 'use_offer_card'].includes(x.do)));
      case 'gain_fame': return typeof e.amount === 'number'; case 'gain_mana_token': case 'gain_crystal': case 'draw_cards': case 'gain_card': case 'search_deck': return true;
      case 'ready': return e.target === 'attached_unit' ? c.unit?.gasta : H.units.some(u => u.gasta && u !== c.unit && this.def(u.key).level <= (e.max_level ?? 9)); case 'heal_unit': return H.units.some(u => u.feridas);
      case 'modify': case 'gain_resistance': case 'lose_resistance': case 'lose_fortification': case 'ignore_site_fortifications': case 'no_damage_to_units': case 'armor_per_resistance': case 'multiply': case 'all_attacks_become': return !!this.C && (e.target !== 'enemy_blocked_by_this') && !this.semInimigo(e, c);
      case 'enemy_does_not_attack': return (F === 'ranged' || F === 'block') && !(this.config.v >= 14 && this.semAlvo(e, c)); case 'attack_loses_abilities': case 'target_more_enemies': return F === 'ranged' || F === 'block'; case 'cancel_attack': return F === 'block'; case 'destroy': return !!this.C && e.target === 'chosen_enemy' && !this.semInimigo(e, c);
      case 'when': if (['attack_phase_start', 'target_blocked', 'you_move_a_space', 'end_of_combat'].includes(e.event)) return e.event === 'attack_phase_start' ? F === 'attack' && this.condicao(e.condition, c) : e.event === 'target_blocked' ? F === 'ranged' || F === 'block' : e.event === 'end_of_combat' && (!!this.C || (T.derrotados > 0 && H.mao.some(x => x.key === 'wound'))); return ['turn_start', 'your_next_turn', 'wound_to_hand', 'this_block_succeeded'].includes(e.event) || (e.event === 'turn_end' && e.effects.some(x => ['return_spent_crystals', 'throw_away_wounds', 'extra_turn'].includes(x.do)));
      case 'boost_cards': if (e.boosts[0].stat === 'move') return T.podeMover && !this.C; return !!this.C; case 'boost_activated_unit': return !!this.C; case 'play_another_card': return H.mao.some(x => x !== c.carta && /action/.test(this.def(x.key).type) && this.util(this.def(x.key).modes.at(-1).effects, { carta: x }));
      case 'extra_source_dice': case 'set_source_dice': case 'crystal_from_source_die': case 'reroll_source': case 'reroll_source_dice': case 'claim_source_die': return this.J.fonte.some(d => !d.usado);
      case 'roll_mana_dice': case 'endless_mana': case 'recover_cards': case 'choose_color': case 'use_offer_card': case 'use_offer_unit': case 'recruit_free': case 'extra_turn': case 'repeat_per': case 'ready_levels': case 'use_that_card': return true;
      case 'opposite_mana': return this.fontes().some(f => f.tipo !== 'infinita' && !f.curinga);
      case 'sideways_bonus': case 'wound_sideways': return this.usosDeLado().length > 0;
      default: return false;
    }
  }
  /** Na luta, nenhum inimigo pode ser alvo deste efeito: Illusionists contra quem está fortificado, por exemplo. */
  semAlvo(e, c) { return !!this.C && !this.vivos().some(i => !this.imune(i, c) && !this.arcano(i) && !this.proibe(i, c) && !(e.target === 'unfortified_enemy' && this.camadas(i))); }
  /** Regras 15 em diante: um efeito sobre inimigo não é oferecido quando todos resistem a ele. Antes, dava para jogar Chill à toa contra quem tem Ice Resistance. */
  semInimigo(e, c) { return this.config.v >= 15 && SOBRE_INIMIGO.includes(e.target) && this.semAlvo(e, c); }
  /** Para a tela avisar: nesta luta, o que a carta faz com um inimigo não pega em nenhum deles. */
  semEfeito(key) { const d = this.def(key); return !!this.C && !this.C.duelo && this.vivos().length > 0 && this.miraInimigo(key) && this.semAlvo({}, { cores: Array.isArray(d.color) ? d.color : [] }); }
  /** A carta faz alguma coisa com um inimigo, além de atacar ou bloquear? */
  miraInimigo(key) { const v = l => l.some(e => SOBRE_INIMIGO.includes(e.target) || (e.options ?? []).some(v) || (Array.isArray(e.effects) && v(e.effects))); return (this.def(key).modes ?? []).some(m => v(m.effects ?? [])); }
  /** Os modos da carta que serviriam agora, mas falta mana: [{ nome, texto }], para a janela da carta dizer o motivo. */
  semMana(key) {
    const d = this.def(key), x = this.H.mao.find(x => x.key === key), T = this.T; if (!x) return [];
    return (d.modes ?? []).flatMap((m, i) => {
      const cs = this.custoModo(m); if (m.attach_to || !cs?.length || !this.naHora(m) || this.pagaModo(m) || !this.util(m.effects, { carta: x, cores: Array.isArray(d.color) ? d.color : [] })) return [];
      const falta = [...new Set(cs)].filter(c => !this.podePagar([c])), noDado = c => this.J.fonte.some(f => !f.usado && this.usavel(f.cor) && this.serve({ cor: f.cor }, c)), t = [tx`custa mana ${cs.map(c => COR[c]).join(' + ')}.`];
      if (falta.includes('black') && !this.usavel('black')) t.push(tx('Mana preta só funciona à noite.')); const f = falta.filter(c => c !== 'black' || this.usavel(c)); if (f.length) t.push(tx`Falta a ${f.map(c => COR[c]).join(' + ')}.`);
      if (T.usouDado && !T.dados && f.some(noDado)) t.push(tx('Você já usou o dado da Source neste turno.')); if (!falta.length && T.dados === 1 && cs.every(noDado)) t.push(tx('As duas estão só nos dados da Source, e você usa 1 dado por turno.'));
      return [{ nome: `${this.nm(key, i)}${m.name ? '' : m.mode === 'strong' ? tx(' (forte)') : ''}`, texto: t.join(' ') }];
    });
  }
  /** Para onde um movimento direto pode ir agora. `livres` são os destinos sem olhar o Move que falta pagar. */
  destinosDiretos(e) {
    const livre = p => this.J.mapa[p] && !(e.forbidden ?? []).includes(this.J.mapa[p].terreno), ini = this.H.pos, d = { [ini]: 0 }, fila = [ini];
    while (fila.length) { const p = fila.shift(); if (d[p] < e.spaces) for (const v of vizinhos(p)) if (!(v in d) && livre(v)) { d[v] = d[p] + 1; fila.push(v); } }
    const custo = p => (e.cost_per_space ?? 0) * d[p] + (e.cost_total ?? 0), assalto = e.end === 'fortified_site_or_player';
    const livres = Object.keys(d).filter(p => p !== ini && (assalto ? this.J.pvp && this.ocupado(p) ? !!this.rivalEm(p) : this.fortificado(p) : this.seguro(p)));
    return { ini, custo, assalto, livres, l: livres.filter(p => custo(p) <= this.T.move) };
  }
  /** Aviso para a janela da carta quando o movimento direto dela não tem aonde chegar. A carta continua podendo ser jogada: a regra deixa. */
  semDestino(key, modo) {
    const acha = o => Array.isArray(o) ? o.flatMap(acha) : o && typeof o === 'object' ? o.do === 'direct_move' ? [o] : Object.values(o).flatMap(acha) : [];
    const es = acha((this.def(key).modes ?? []).find(m => m.mode === modo)?.effects), ds = es.map(e => this.destinosDiretos(e)); if (!es.length || ds.some(d => d.l.length)) return null;
    if (ds.some(d => d.livres.length)) return tx('Falta Move para esta carta levar você a algum lugar. Jogue Move antes.'); const n = Math.max(...es.map(e => e.spaces)), agua = es[0].forbidden ? ' ' + tx('Este movimento não entra em swamp nem lake, e também não passa por eles.') : '';
    return (ds[0].assalto ? tx`Agora não há local fortificado para atacar a até ${n} espaços.` : tx`Agora não há espaço seguro para onde ir a até ${n} espaços.`) + agua;
  }
  /** Ataques com Cumbersome ainda abertos: Move jogado na fase de Block tira pontos deles. */
  lentos() { return this.C?.fase === 'block' ? this.ataquesAbertos().filter(o => this.abil(o.a).includes('cumbersome')) : []; }
  usosDeLado() { const F = this.C?.fase, T = this.T; return [(this.C ? this.lentos().length > 0 : T.podeMover) && 'move', (this.C ? this.influenciaNaLuta() : this.podeInfluencia) && 'influence', F === 'attack' && 'attack', F === 'block' && 'block'].filter(Boolean); }
  frase(l, c) {
    const v = (n, stat) => { const x = this.valor(n, c ?? {}); return typeof x === 'function' ? `${n.base}+` : x + this.bonusDe(stat, c); };
    return l.map(e => {
      switch (e.do) {
        case 'attack': return `${golpe(e.kind, e.element)} ${v(e.amount, 'attack')}`; case 'block': return `${golpe('block', e.element)} ${v(e.amount, 'block')}`; case 'move': return tx`Move ${v(e.amount, 'move')}`; case 'influence': return tx`Influence ${v(e.amount, 'influence')}`;
        case 'heal': return tx`Heal ${v(e.amount)}`; case 'draw_cards': return tx`comprar ${v(e.amount)}`; case 'gain_fame': return typeof e.amount === 'number' ? tx`Fame +${e.amount}` : tx('Fame por feito'); case 'change_reputation': return typeof e.amount === 'number' ? tx`Reputation ${e.amount > 0 ? '+' : ''}${e.amount}` : tx('Reputation por feito');
        case 'take_wound': return tx('receber 1 Wound'); case 'choose_one': return e.options.map(o => this.frase(o, c)).join(tx(' ou ')); case 'by_time': return this.frase(this.noite ? e.night : e.day, c);
        case 'gain_mana_token': return tx`mana ${Array.isArray(e.color_choice) ? e.color_choice.map(x => COR_M[x]).join('/') : ''}${e.amount > 1 ? ` ×${e.amount}` : ''}`; case 'gain_crystal': return tx`cristal ${Array.isArray(e.color) ? e.color.map(x => COR_M[x]).join('/') : ''}`.trim();
        case 'ready': return tx('deixar Unit Ready'); case 'discard_then': return tx`descartar carta: ${this.frase(e.effects, { ...c, largadas: 0 })}`; case 'pay_mana_then': return tx`pagar mana: ${this.frase(e.effects, c)}`; case 'by_color': return Object.entries(e.cases).map(([x, y]) => `${COR_M[x]} ${this.frase(y, c)}`).join(', ');
        default: return this.fraseNova(e, c);
      }
    }).filter(Boolean).join(tx(' e ')) || tx('efeito especial');
  }
  custoModo(m) { return m.cost?.mana ?? m.cost?.spend_unit_and_mana ?? (m.cost?.mana_any_of ? null : []); }
  pagaModo(m) { return m.cost?.mana_any_of ? m.cost.mana_any_of.some(x => this.podePagar([x])) : this.podePagar(this.custoModo(m)); }
  *pagaCusto(m) {
    if (m.cost?.mana_any_of) { const cor = yield* this.escolheCor(tx('Pagar qual cor?'), m.cost.mana_any_of.filter(x => this.podePagar([x]))); yield* this.pagar([cor]); return cor; }
    const l = this.custoModo(m); yield* this.pagar(l); return l[0];
  }
  contaSpell(key) { if (this.def(key).type === 'spell') this.T.spells.push(this.def(key).color); }
  texto(key, i, m) { if (idioma()) return textoCarta(key, i, this.C_.get(key).modos[i] ?? { texto: m.text }); const f = this.C_.get(key).modos[i]?.frases?.filter(x => !x.startsWith('Custo')); return f?.join(' ') ?? m.text; }
  /** Joga uma carta da mão pelo modo `i`. `custo`: troca o preço em mana; `ignora`: paga e não aplica o efeito. */
  *jogaCarta(x, i, m, c, custo, ignora) {
    c.modoUsado = i; const T = this.T, H = this.H, d = this.def(x.key); if (custo) { yield* this.pagar(custo); c.pagou = custo[0]; } else c.pagou = yield* this.pagaCusto(m);
    this.tira('mao', x.id); const salva = m.cost === 'throw_away_this' && d.type === 'artifact' && this.J.qf && H.qx.cachoeira; if (salva) { H.qx.cachoeira = false; this.diz(tx`${this.nm('qf:c17')}: ${this.nome(x)} fica com você`); } if (m.cost !== 'throw_away_this' || salva) H.jogo.push(x); T.jogou = true; T.magias.push({ tipo: d.type, forte: m.mode === 'strong', p: H.pos, key: x.key }); if (m.timing === 'as_action') { T.agiu = true; T.move = 0; } this.contaSpell(x.key); if (this.C) this.C.comecou = true; this.diz(tx`Jogou ${this.nm(x.key, i)}${m.mode === 'strong' ? tx(' (forte)') : ''}`); if (!ignora) yield* this.fazer(m.effects, c); if (m.timing === 'as_action') T.podeMover = false;
  }
  jogadas() {
    const l = [], H = this.H, T = this.T, põe = (o, exec) => l.push({ ...o, exec });
    if (T.cura > 0 && !this.C && !T.juntando && (H.mao.some(x => x.key === 'wound') || H.units.some(u => u.feridas && this.def(u.key).level <= T.cura))) põe({ tipo: 'acao', texto: tx`Usar o Heal guardado (${T.cura})` }, function* () { yield* this.curar(0); });
    const vistas = new Set();
    for (const x of H.mao) {
      if (vistas.has(x.key)) continue; vistas.add(x.key); const d = this.def(x.key);
      d.modes.forEach((m, i) => {
        const c = { carta: x, cores: Array.isArray(d.color) ? d.color : [] };
        if (m.attach_to) { if (!this.C) for (const u of H.units) põe({ tipo: 'carta', carta: x.key, id: x.id, texto: tx`${this.nm(x.key)}: prender em ${this.nomeUnit(u)}`, detalhe: this.texto(x.key, i, m) }, function* () { if (u.banner) H.descarte.push(u.banner); u.banner = this.tira('mao', x.id); T.jogou = true; }); return; }
        if (!this.naHora(m) || !this.pagaModo(m) || !this.util(m.effects, c)) return;
        põe({ tipo: 'carta', carta: x.key, id: x.id, modo: m.mode, texto: `${this.nm(x.key, i)}${m.name ? '' : m.mode === 'strong' ? tx(' (forte)') : ''}`, detalhe: this.texto(x.key, i, m) }, function* () {
          yield* this.jogaCarta(x, i, m, c);
        });
      });
      if (ehQf(x.key)) { for (const u of this.usosDeLado()) if (u !== 'influence') põe({ tipo: 'lado', carta: x.key, id: x.id, texto: tx`${this.nm(x.key)} de lado: ${{ move: tx('Move'), attack: tx('Ataque'), block: tx('Bloqueio') }[u]} ${1}` }, function* () { this.tira('mao', x.id); H.jogo.push(x); T.jogou = true; const c = { carta: x, lado: true }; if (u === 'move') T.move++; else T[u === 'attack' ? 'ataque' : 'bloqueio'].push({ ...(u === 'attack' ? { kind: 'melee' } : {}), element: 'physical', value: 1, c }); }); continue; }
      const w = x.key === 'wound'; if (w && !T.feridaDeLado) continue;
      const L = T.lado, melhor = L && ({ advanced_spell_or_artifact: ['advanced_action', 'spell', 'artifact'].includes(d.type), no_source_die: !T.usouDado, action_or_spell_of_paid_color: Array.isArray(d.color) && d.color.includes(L.cor) }[L.better?.condition]);
      const n = w ? T.feridaDeLado : L ? (melhor ? L.better.value : L.value) : 1;
      for (const u of this.usosDeLado()) põe({ tipo: 'lado', carta: x.key, id: x.id, texto: tx`${this.nm(x.key)} de lado: ${{ move: tx('Move'), influence: tx('Influence'), attack: tx('Ataque'), block: tx('Bloqueio') }[u]} ${n + this.extraLado(u, x)}` }, function* () {
        const n2 = n + this.extraLado(u, x); if (u === 'move') for (const r of T.reforcoMove) if (r.resta > 0) r.resta--; if (u === 'attack' && T.mira?.fase === 'attack') T.mira = null; if (u === 'block') T.maisBloco = 0;
        this.tira('mao', x.id); H.jogo.push(x); T.jogou = true; if (w) T.feridaDeLado = 0; else if (L) { if (melhor && L.better.condition === 'no_source_die') T.semDado = true; T.lado = null; }
        const c = { carta: x, lado: true }; if (u === 'move') T.move += n2; if (u === 'influence') T.influence += n2; if (u === 'attack') T.ataque.push({ kind: 'melee', element: 'physical', value: n2, c }); if (u === 'block') T.bloqueio.push({ element: 'physical', value: n2, c });
      });
    }
    for (const u of H.units) {
      const d = this.def(u.key), podeUsar = this.podeAtivar(u), varias = this.regra(u, 'many_abilities') ? T.multi[u.id] ??= [] : null;
      const fear = this.bannerDe(u).find(e => e.do === 'activated' && e.timing !== 'attached_unit_would_be_wounded');
      if (fear && podeUsar) { const c = { unit: u }; if ((fear.timing === 'block_phase' ? this.C?.fase === 'block' && !u.gasta && !u.feridas && this.ataquesAbertos().length : !this.C && !u.banner.virado && u.gasta)) põe({ tipo: 'unit', unit: u.key, texto: tx`${this.nome(u.banner)} em ${this.nm(u.key)}` }, function* () { if (fear.limit === 'once_per_round') u.banner.virado = true; yield* this.fazer(fear.cost.filter(x => x.do !== 'flip_this_card'), c); yield* this.fazer(fear.effects, c); }); }
      if ((u.gasta && !varias?.length) || u.feridas || !podeUsar) continue;
      d.modes.forEach((m, i) => { const c = { unit: u, cores: m.cost?.spend_unit_and_mana ?? [] }; if (varias?.includes(i)) return; if (this.naHora(m) && this.pagaModo(m) && this.util(m.effects, c)) põe({ tipo: 'unit', unit: u.key, id: u.id, texto: `${this.nm(u.key)}: ${this.frase(m.effects, c)}`, detalhe: this.texto(u.key, i, m) }, function* () { yield* this.pagaCusto(m); u.gasta = true; if (u.quest) T.resgatou = true; varias?.push(i); if (this.C) this.C.comecou = true; this.diz(tx`Usou ${this.nm(u.key)}`); yield* this.fazer(m.effects, c); if (d.modes.length) T.lideranca = null; }); });
    }
    for (const s of T.soDefesa ? H.skills.filter(s => this.def(s.key).usage !== 'per_turn') : H.skills) {
      const d = this.def(s.key), m = d.modes[0], c = { skill: s, cores: [], regras: this.regrasDe(s.key) };
      if (s.devolver && !s.virada) { põe({ tipo: 'skill', skill: s.key, texto: tx`${this.nm(s.key)}: devolver o token` }, function* () { const e = s.devolver; s.devolver = null; s.virada = true; yield* this.fazer(e.effects, { ...c, marca: s.marca, dono: H }); }); continue; }
      if (s.centro || (T.parcial && !d.modes.some(m => m.timing === 'any_player_turn')) || (s.key === 'dueling' && this.C?.duelo && !this.C.duelo.corpo)) continue;
      if (d.usage === 'permanent' || s.virada || s.usada || (s.key.startsWith('motivation') && (H.motivacaoAte ?? -1) >= H.turnos)) continue;
      if (this.naHora(m) && this.util(m.effects, c)) põe({ tipo: 'skill', skill: s.key, texto: `${this.nm(s.key)}: ${this.frase(m.effects, c)}`, detalhe: this.texto(s.key, 0, m) }, function* () { s.usada = true; if (d.usage === 'per_round') s.virada = true; this.diz(tx`Usou ${this.nm(s.key)}`); yield* this.fazer(m.effects, c); if (d.usage === 'interactive' && !s.devolver && !s.centro) s.virada = true; });
    }
    if (!T.parcial) for (const h of this.outros) for (const s of h.skills) if (s.devolver && !s.virada && this.util(s.devolver.effects, {})) põe({ tipo: 'skill', skill: s.key, texto: tx`${this.nm(s.key)}, de ${h.nome}: devolver o token` }, function* () { const e = s.devolver; s.devolver = null; s.virada = true; this.diz(tx`Devolveu ${this.nm(s.key)} a ${h.nome}`); yield* this.fazer(e.effects, { skill: s, cores: [], marca: s.marca, dono: h }); });
    const t = H.tatica; if (t && !t.virada && !T.parcial) for (const m of this.def(t.key).modes) {
      if (m.timing === 'before_using_source' && !T.usouDado && !T.buscouMana && this.J.fonte.some(d => !d.usado)) põe({ tipo: 'tatica', tatica: t.key, texto: this.nm(t.key), detalhe: this.texto(t.key, 0, m) }, function* () { T.buscouMana = true; yield* this.fazer(m.effects, {}); });
      for (const e of m.effects) if (e.do === 'activated' && this.naHora(e) && (e.timing !== 'deck_empty' || H.descarte.length)) põe({ tipo: 'tatica', tatica: t.key, texto: this.nm(t.key), detalhe: this.texto(t.key, 0, m) }, function* () { t.virada = true; yield* this.fazer(e.effects, {}); });
    }
    for (const x of T.compraExtra) if (T.influence >= x.e.amount && this.J.ofertaAcoes.length) põe({ tipo: 'compra', texto: tx`Pagar Influence ${x.e.amount}: Advanced Action da oferta` }, function* () { T.influence -= x.e.amount; T.compraExtra.splice(T.compraExtra.indexOf(x), 1); yield* this.fazer(x.e.effects, x.c); });
    this.jogadasNovas(põe); if (this.J.fa) this.jogadasFas(põe); if (this.J.tz) this.jogadasTezla(põe); if (this.J.q) this.jogadasQuest(põe); if (this.J.qf) this.jogadasQf(põe); return l;
  }
  *janela(texto, outras) { const o = yield* this.escolhe(texto, [...outras.map(x => ({ confirma: 1, ...x })), ...this.jogadas()]); if (o.exec) { yield* this.vemDe(o.carta ?? o.skill ?? o.unit ?? o.tatica ?? o.ficha, o.exec.call(this)); return null; } return o; }

  // ---------- mapa ----------
  /** Há outro herói neste espaço? No portal e em city conquistada cabem vários. */
  ocupado(p) { const h = this.J.mapa[p]; return !!h && h.local !== 'portal' && !h.portal && !((h.local === 'city' || h.campo) && (h.escudo || this.aliada(h))) && this.outros.some(o => o.pos === p && !o.fora); }
  keepAlheio(h) { if (this.J.ba?.cen === CQ) return ['keep', 'mage_tower'].includes(h.local) && !!h.escudo && h.dono !== this.eu && !this.aliadoN(h.dono); if (this.J.ap?.cen === 'council_vs_apocalypse') return ['keep', 'mage_tower'].includes(h.local) && !!h.escudo && !this.meuForte(h); return h.local === 'keep' && h.escudo && this.varios && !this.J.coop && h.dono !== this.eu; }
  fortificado(p) { const h = this.J.mapa[p]; return !!h && (this.volkEm(p) || !!h.guardado || (h.campo && !h.escudo) || this.apocEm(p) || (FORTES.includes(h.local) && (!h.escudo || this.keepAlheio(h)) && !this.aliada(h))); }
  provoca(de, p) { if (this.J.emboscada && !this.T.naoProvoca) return [...new Set([...this.provocaPerto(de, p), ...this.emboscadas(de, p)])]; return this.provocaPerto(de, p); }
  provocaPerto(de, p) { return this.T.naoProvoca ? [] : vizinhos(de).filter(x => this.errante(x) && ((x === p && this.volkEm(p)) || (vizinhos(p).includes(x) && !this.muro(x, p)))); }
  meusEscudos(h) { return (h.fichas ?? []).filter(x => x === this.eu).length; }
  lider(h) { if (h.amiga) return null; const n = i => h.fichas.filter(x => x === i).length; return h.fichas?.length ? [...new Set(h.fichas)].reduce((a, b) => n(b) > n(a) ? b : a) : null; }
  errante(p) { const h = this.J.mapa[p]; return !!h && (h.solto || ERRANTES.includes(h.local)) && h.inimigos.length > 0 && !this.seguidor(h); }
  custo(p, de = this.H.pos) {
    const h = this.J.mapa[p], T = this.T; if (this.J.qt && this.volkEm(p) && !T.jogou && this.H.mao.length && this.H.mao.every(x => x.key === 'wound')) return null; if (!h || (this.errante(p) && !this.volkEm(p)) || (h.local === 'city' && this.J.cityFechada) || (this.keepAlheio(h) && this.ocupado(p) && !this.rivalEm(p)) || this.cercado(p)) return null;
    let v = h.local === 'city' ? 2 : h.custo ?? this.J.custos[h.terreno]?.[this.J.noite ? 'night' : 'day'] ?? null;
    if (T.proibido.includes(h.terreno)) return null; if (T.permitido[h.terreno] !== undefined) v = Math.min(v ?? 9, T.permitido[h.terreno]); if (v === null) return null; if (h.local !== 'city' && v < 5 && this.noCentro('raise_move_cost').length) v++;
    const vale = T.custos.filter(e => e.terrains === 'all_terrains' || e.terrains.includes(h.terreno));
    for (const e of vale) if (e.set_to !== undefined) v = Math.min(v, e.set_to);
    for (const e of vale) if (e.reduce_by) v = Math.min(v, Math.max(e.minimum, v - e.reduce_by));
    if (this.J.qf) v = this.custoQf(v, de, p, h); return v + this.muro(de, p);
  }
  seguro(p) { const h = this.J.mapa[p]; return !!h && (this.J.custos[h.local === 'city' ? 'city' : h.terreno] != null || this.T.seguros.includes(h.terreno)) && !this.errante(p) && !this.fortificado(p) && !this.ocupado(p) && !(h.local === 'city' && this.J.cityFechada); }
  noAlcance(p) { const v = vizinhos(p), a = this.J.qf?.portal; if (a) { const b = this.portalQf(); if (p === a && !v.includes(b)) v.push(b); if (p === b && !v.includes(a)) v.push(a); } return this.T.alcance === 2 ? [...new Set([...v, ...v.flatMap(vizinhos)])].filter(x => x !== p) : v; }
  *revelaVizinhos() {
    for (const p of this.T?.revela === 2 ? [...new Set(vizinhos(this.H.pos).flatMap(p => [p, ...vizinhos(p)]))] : vizinhos(this.H.pos)) { const h = this.J.mapa[p]; if (h && (h.local === 'ruined_city' ? h.guardado : h.local === 'city' || h.campo ? !this.J.cityFechada : FORTES.includes(h.local) && (!this.J.noite || this.T?.revelaComoDia))) for (const i of h.inimigos) if (!i.visivel) { i.visivel = true; this.trava(tx('um inimigo foi revelado')); this.diz(tx`Revelado: ${this.nm(i.key)}`); } }
  }
  ficha(cor) {
    const p = this.J.pilhas[cor]; if (!p.length) p.push(...this.embaralha(this.J.descartadas[cor].splice(0))); if (!p.length && this.J.todasFichas) p.push(...this.embaralha([...this.J.todasFichas[cor]])); // exércitos enormes: usa um segundo jogo de fichas if (!p.length) throw new Error(`acabaram as fichas ${cor}`);
    const f = { id: ++this.ids, key: p.shift(), cor, visivel: false }; if (this.T?.espiadaPilha === cor) { this.T.espiada = f.id; this.T.espiadaPilha = null; } return f;
  }
  descarteDe(f) { return f.fac ? this.J.facDesc[f.fac][f.cor] : this.J.descartadas[f.cor]; }
  devolve(i) { if (i.cor && !i.falsa) this.descarteDe(i).push(i.key); }
  /** `g`: quantas vezes o tile foi girado 60° para a esquerda. */
  poeTile(key, a, b, g = 0) {
    const t = this.def(key), [q, r] = xy(centro(a, b)), J = this.J; J.tiles[k(a, b)] = key; if (g) (J.giro ??= {})[k(a, b)] = g; this.marcaTile(t, q, r, g); if (J.ap) this.vaiPor(t);
    for (const s in t.spaces) {
      const e = t.spaces[s], [x, y] = s === 'C' ? [0, 0] : DIR[gira(s, g)], h = J.mapa[k(q + x, r + y)] = { terreno: e.terrain, local: e.site ?? null, cores: e.colors, inimigos: [], tile: key };
      const nova = (cor, visivel) => h.inimigos.push({ ...this.ficha(cor), visivel });
      if (J.fa) { if (this.poeFas(h, k(q + x, r + y), e, t, s, a, b)) continue; } else if (J.tz && this.poeTezla(h, k(q + x, r + y), e, t, a, b)) continue; if (J.ap && this.poeApoc(h, k(q + x, r + y), e, s)) continue;
      if (e.site === 'orc_marauders') nova('green', true); if (e.site === 'draconum') nova('red', true); if (ERRANTES.includes(e.site)) this.marcaErrante(h.inimigos[0]); if (e.site === 'keep') nova('gray', false); if (e.site === 'mage_tower') nova('violet', false);
      if (e.site === 'ancient_ruins') h.ruina = { key: J.ruinas.shift(), visivel: !J.noite };
      if (J.ba) this.poeBase(h, k(q + x, r + y), e, t); if (MARCADOS.includes(e.site)) h.marcas = {};
      if (e.site === 'monastery') this.poeAcaoNasUnits();
      if (J.amigas && e.site === 'city') { J.citiesReveladas++; J.cityNova = true; h.amiga = h.escudo = true; h.fichas = this.config.herois.map((_, i) => i); continue; }
      if (e.site === 'city') { J.citiesReveladas++; J.cityNova = true; h.level = J.niveis[J.citiesReveladas - 1]; h.fichas = []; if (h.level) for (const [cor, n] of Object.entries(this.guarnicao(e.colors[0], h.level))) for (let i = 0; i < n; i++) nova(cor, false); }
      if (e.site === 'volkares_camp' && J.campo) { J.citiesReveladas++; J.cityNova = true; h.campo = true; h.level = J.niveis[J.citiesReveladas - 1]; h.fichas = []; for (const cor of this.exercitoDe(h.level)) nova(cor, false); }
    }
    if (t.back === 'brown' && (t.group !== 'volkares_camp' || J.campo || (J.tz && !J.qt))) J.coreRevelado = true; if (J.ap) this.pousTile(key, q, r);
  }
  /** Posições livres onde o próximo tile pode entrar. */
  lugares(cor, minimo) {
    const J = this.J, tem = (a, b) => J.tiles[k(a, b)] !== undefined, viz = (a, b) => tilesVizinhos(a, b).filter(p => tem(...p)), l = [], [b0, b1] = { open: [-2, 2], open4: [-2, 1], open3: [-1, 1] }[J.forma] ?? [0, 12];
    // Mapa aberto: a costa se abre para os dois lados e o mapa tem no máximo 5 (ou 4, ou 3) colunas de tiles.
    if (J.forma === 'predefined') return [[Object.keys(J.tiles).length, 0]]; // The Gauntlet: uma linha reta
    for (let a = 0; a <= 12; a++) for (let b = b0; b <= b1; b++) {
      if (tem(a, b) || a + b < 0) continue; const v = viz(a, b), costa = a === 0 || a + b === 0 || (b0 === 0 && b === 0);
      if (cor === 'brown' && costa && J.forma !== 'wedge_free') continue;
      if (minimo === 3 ? v.length >= 3 : v.length >= 2 || (cor === 'green' && v.length === 1 && viz(...v[0]).length >= 2)) l.push([a, b]);
    }
    return l;
  }
  explorar(pos = this.H.pos, move = this.T.move) {
    const J = this.J, T = this.T; if (move + (J.explInflu ? T.influence : 0) < this.custoExplora() || !T.podeMover || T.labirinto) return [];
    if (J.virados) { const v = this.noAlcance(pos), perto = new Set(T.explorarLonge ? [...v, ...v.flatMap(vizinhos)] : v); return Object.keys(J.virados).map(xy).filter(([a, b]) => { const c = centro(a, b); return [c, ...vizinhos(c)].some(p => perto.has(p)); }); }
    const extra = !J.baralhoTiles.length, prox = J.baralhoTiles[0] ?? J.reserva[0]; if (!prox) return []; const v = this.noAlcance(pos), perto = new Set(T.explorarLonge ? [...v, ...v.flatMap(vizinhos)] : v);
    return this.lugares(this.def(prox).back, extra ? 3 : 2).filter(([a, b]) => { if (!this.cabeAlgum(a, b)) return false; const c = centro(a, b); return [c, ...vizinhos(c)].some(p => perto.has(p)); });
  }
  /**
   * Até onde o Move já acumulado leva, sem mexer em nada. `livres` e `lutas`: espaço → { custo, de, ... }, com o caminho mais barato.
   * Em `lutas` o movimento termina ali (assalto ou inimigo provocado); `passagem` = ocupado por outro herói, não dá para parar.
   */
  alcance() {
    const T = this.T, exploras = new Map(); if (this.C || !T.podeMover || T.agiu || T.conjunto || T.labirinto) return { livres: new Map(), lutas: new Map(), exploras };
    return { ...this.varre(T.move, (p, x) => { for (const [a, b] of this.explorar(p, T.move - x.custo)) barato(exploras, centro(a, b), { custo: x.custo + this.custoExplora(), de: p }); }), exploras };
  }
  /** Todos os espaços a até `max` de Move de onde o herói está. `ve(p, x)` é chamado em cada espaço livre. Com `fura`, a luta não para o caminho: só fica anotada em `luta`. */
  varre(max, ve = () => {}, fura = false) {
    const ini = this.H.pos, livres = new Map(), lutas = new Map(), aberto = new Map([[ini, { custo: 0, de: null }]]);
    while (aberto.size) {
      const [p, x] = [...aberto].reduce((a, b) => b[1].custo < a[1].custo ? b : a); aberto.delete(p); livres.set(p, x); ve(p, x);
      for (const v of this.noAlcance(p)) {
        const c = this.custo(v, p); if (c === null || x.custo + c > max) continue; const prov = this.provoca(p, v), passagem = this.ocupado(v), n = { custo: x.custo + c, de: p, passagem }; if (passagem && this.J.pvp) n.rival = this.rivalEm(v)?.nome; if (fura) n.luta = !!x.luta || this.fortificado(v) || !!prov.length;
        if (!fura && (this.fortificado(v) || prov.length)) { if (!(passagem && prov.length)) barato(lutas, v, { ...n, assalto: this.fortificado(v), prov }); } else if (!livres.has(v)) barato(aberto, v, n);
      }
    }
    livres.delete(ini); return { livres, lutas };
  }
  /**
   * Quanto custa levar o herói `H` até `p` pelo caminho mais barato, mesmo sem ter o Move agora e sem mexer em nada. null: não há caminho.
   * `luta`: chegar assim causa combate (`assalto`, ou `prov` com quem é provocado). `calma`: quanto custa o caminho sem luta, quando é outro. `meio`: não há como chegar sem lutar antes, no caminho.
   * Fora da vez de `H`, vale o custo desta Rodada, sem os efeitos do turno de ninguém.
   */
  rota(p, H = this.H) {
    const eu = this.H, T = this.T; if (H !== eu || !T) { this.H = H; this.T = this.novoTurno(); }
    try {
      if (p === H.pos || !this.J.mapa[p]) return null; const { livres, lutas } = this.varre(Infinity), a = livres.get(p), b = lutas.get(p);
      if (b && !(a?.custo <= b.custo)) return { custo: b.custo, luta: true, assalto: b.assalto, prov: b.prov, rival: b.rival, calma: a?.custo ?? null }; if (a) return { custo: a.custo, luta: false, prov: [], rival: a.rival, passagem: a.passagem, calma: null };
      const c = this.varre(Infinity, undefined, true).livres.get(p); return c ? { custo: c.custo, luta: true, meio: true, prov: [], calma: null } : null;
    } finally { this.H = eu; this.T = T; }
  }
  *explora(a, b, custo = this.custoExplora()) {
    const J = this.J, l = J.baralhoTiles.length ? J.baralhoTiles : J.reserva; this.excesso = l === J.reserva && !J.virados; const inf = J.explInflu ? Math.min(this.T.influence, custo) : 0; this.T.influence -= inf; this.T.move -= custo - inf; const vk = J.virados && k(a, b), key = vk ? J.virados[vk] : J.tz ? this.tiraTile(l, a, b) : l.shift(); if (vk) delete J.virados[vk]; this.T.explorou = true; const giro = this.config.cenario === 'fractured_lands' ? yield* this.orienta(key, centro(a, b)) : 0; this.explorador = this.eu; this.poeTile(key, a, b, giro); this.explorador = null; this.trava(tx('um tile foi revelado')); this.diz(tx`Explorou: ${this.nm(key)}`); if (J.ba) yield* this.poeSegredos(); this.fama(J.fameExplorar + +(J.tz?.cen === 'lost_relic' && ['core_city', 'volkares_camp'].includes(this.def(key).group))); yield* this.revelaVizinhos();
  }
  *entra(p, voo) {
    const H = this.H, T = this.T, de = H.pos; H.pos = p; T.moveu = true; T.caminho.push(de); if (this.J.q) this.saiuDoCerco(de); const h = this.J.mapa[p]; if (this.J.ap && h.local === 'city') this.J.ap.cityVista = true; if (!voo && T.aoMover.length) yield* this.aoAndar();
    if (h.ruina && !h.ruina.visivel) { h.ruina.visivel = true; this.trava(); }
    const prov = voo ? [] : this.provoca(de, p); if (this.J.emboscada && prov.length) { const perto = this.provocaPerto(de, p); for (const x of prov) if (!perto.includes(x)) this.diz(tx`Emboscada: ${this.nm(this.J.mapa[x].inimigos[0].key)} ataca a até 2 espaços, e não há muralha, montanha nem lago fechando o caminho até onde você chegou.`); }
    const invade = !!this.J.ap && this.aliada(h) && (yield* this.escolhe(tx('Esta city é aliada do seu lado.'), [{ texto: tx('Entrar em paz'), v: 0 }, { texto: tx('Invadir a city'), v: 1 }])).v;
    if (this.J.pvp && (T.assaltoDireto || this.fortificado(p)) && this.rivalEm(p)) { T.lutar = { tipo: 'duelo', p, de }; if (this.fortificado(p) && this.J.ba?.cen !== CQ) this.reputacao(-1); } else if (this.apocEm(p)) T.lutar = { tipo: 'apoc', p, de, prov, muro: !T.assaltoDireto && this.muro(de, p) }; else if (this.volkEm(p)) T.lutar = { tipo: 'volkare', p, de, prov, muro: !T.assaltoDireto && this.muro(de, p) }; else if (h.guardado) T.lutar = { tipo: 'guardado', p, de, prov, muro: !T.assaltoDireto && this.muro(de, p) }; else if (this.fortificado(p) || invade) { T.lutar = { tipo: 'assalto', p, de, prov, muro: !T.assaltoDireto && this.muro(de, p) }; if (!h.campo && this.J.ba?.cen !== CQ) this.reputacao(-1); } else if (prov.length) T.lutar = { tipo: 'provocado', prov, de }; else yield* this.revelaVizinhos(); if (this.J.fa) this.chegouFas(h); if (this.J.qf) yield* this.andouQf(p);
  }

  // ---------- combate ----------
  vivos() { return !this.C ? [] : this.C.inimigos.filter(i => !i.derrotado); }
  camadas(i) { return +i.hab.includes('fortified') + +i.local + +!!i.muro; }
  imune(i, c) { return (c?.cores ?? []).some(x => (x === 'red' && i.res.includes('fire')) || (x === 'blue' && i.res.includes('ice'))); }
  armor(i, n, min, c) { const antes = i.armor; i.armor = Math.min(i.armor, Math.max(min, i.armor + n)) + Math.max(0, n); this.anotaArmor(i, this.deOnde(c), i.armor - antes); }
  /** Nome da peça de onde vem o efeito `c`, com o lado da carta que foi usado. */
  deOnde(c) { const k = c?.carta?.key ?? c?.skill?.key ?? c?.unit?.key ?? this.vindo; return k && this.C_.has(k) ? this.nm(k, c?.carta ? c.modoUsado : undefined) : null; }
  /** Só para a tela: guarda no inimigo quem mudou a Armor dele, e quanto. Não muda regra nenhuma. */
  anotaArmor(i, de, n) { if (!n || !de) return; const l = i.contas ??= [], x = l.find(x => x[0] === de); if (x) x[1] += n; else l.push([de, n]); }
  /** A conta da Armor de um inimigo na luta: { ficha, partes: [[de onde, quanto]] }, ou null se nada mudou. */
  contaArmor(i) {
    if (i.ficha == null) return null; const partes = (i.contas ?? []).filter(x => x[1]), resto = i.armor - i.ficha - partes.reduce((n, x) => n + x[1], 0);
    if (resto) partes.push([tx('outros efeitos'), resto]); return partes.length ? { ficha: i.ficha, partes } : null;
  }
  /** Só para a tela: um efeito em todos os inimigos não pegou neste, e por quê. */
  anotaResistiu(i, c) { const de = this.deOnde(c); if (de && !(i.resistiu ??= []).some(x => x[0] === de)) i.resistiu.push([de, this.porQueResiste(i, c)]); }
  porQueResiste(i, c) { return this.nm(`habilidade:${this.arcano(i) ? 'arcane_immunity' : (c?.cores ?? []).includes('red') && i.res.includes('fire') ? 'fire_resistance' : 'ice_resistance'}`); }
  /** Quem não sente o que esta carta faz com inimigos, quando ela pega em algum outro: [[nome, por quê]]. */
  resistem(key) { const d = this.def(key), c = { cores: Array.isArray(d.color) ? d.color : [] }; return !this.C || this.C.duelo || !this.miraInimigo(key) || this.semEfeito(key) ? [] : this.vivos().filter(i => !i.armadilha && (this.imune(i, c) || this.arcano(i))).map(i => [i.nome, this.porQueResiste(i, c)]); }
  *alvos(t, c, noAtaque) {
    if (t === 'same_enemy') return c.alvo ? [c.alvo] : []; if (t === 'enemy_blocked_by_this') return c.bloqueou && !c.bloqueou.derrotado && !this.imune(c.bloqueou, c) && !this.arcano(c.bloqueou) ? [c.bloqueou] : [];
    let l = this.vivos().filter(i => !this.imune(i, c) && (noAtaque || !this.arcano(i)) && !this.proibe(i, c)); if (t === 'all_enemies') return l; if (t === 'other_enemies' || t === 'another_enemy') l = l.filter(i => i !== c.alvo); if (t === 'other_enemies') return l;
    if (t === 'unfortified_enemy') l = l.filter(i => !this.camadas(i)); if (!l.length) return [];
    const max = t === 'up_to_3_enemies' ? 3 : 1, r = [];
    while (r.length < max && l.length) { const i = (yield* this.escolhe(tx('Qual inimigo?'), [...l.map(i => ({ texto: i.nome, inimigo: i.id, v: i })), ...(max > 1 ? [{ texto: tx('Pronto'), v: null }] : [])])).v; if (!i) break; r.push(i); l.splice(l.indexOf(i), 1); }
    if (c.unit) for (const i of r) i.unitUsada = true; c.alvo = r[0]; return r;
  }
  monta(f, o) {
    const d = this.def(f.key), hab = Object.keys(d.abilities ?? {}), b = o.city ? this.def(`city:${o.city}`).defense[o.city] : {}; let armor = d.armor + (b.armor ?? 0);
    const ataques = d.attacks.map(a => a.summon ? { invoca: a.summon } : { value: a.value + (b.attack?.[a.element] ?? 0), element: a.element, hab: [...hab, ...(b.physical_gains && a.element === 'physical' ? [b.physical_gains] : [])] });
    return this.ajustaInimigo({ id: f.id, f, key: f.key, nome: this.nm(f.key), armor, ficha: d.armor, contas: b.armor ? [[this.site('city'), b.armor]] : [], fame: d.fame, hab, res: [...(d.resistances ?? [])], ataques, local: !!o.fortificado, errante: o.errante ?? null, derrotado: false }, f, d, o);
  }
  derrota(i) {
    if (i.unidade) return this.abateUnit(i); if (i.derrotado || i.intocavel) return; i.derrotado = true; this.T.abates.push({ nome: i.nome, cor: i.f.cor ?? null, errante: !!i.errante, fame: this.C?.semFama ? 0 : i.fame, luta: this.C }); this.T.derrotados++; this.abateu(i.f.cor); this.diz(tx`Derrotou ${i.nome}`); this.fama(i.fame); if (i.cavaleiro) { this.caiuCavaleiro(i); this.C.derrotadosFase.push(i); return; } if (this.J.qf && i.f.cor && !i.poupado) this.J.qf.ultima = { key: i.f.key, cor: i.f.cor }; this.devolve(i.f); if (i.montaria) { i.montaria.cavalo = null; this.espolio(i); return; }
    if (i.errante) { const h = this.J.mapa[i.errante]; if (i.f.posse && this.J.ap?.cen === 'against_the_apocalypse') { this.H.restos += i.f.cor === 'red' ? 2 : 1; this.diz(tx`Fichas de local destruído: ${this.H.restos}`); } this.reputacao(i.f.cor === 'red' ? 2 : 1); if (this.J.fa) this.escudoGauntlet(i.f.cor); h.inimigos = this.J.fa ? h.inimigos.filter(x => x.id !== i.id) : []; if (h.inimigos.length); else if (h.solto) h.solto = false; else h.local = null; if (this.J.tz?.cen === 'hidden_valley') this.T.tilesGanhos = (this.T.tilesGanhos ?? 0) + 1; }
    else if (this.C.p) { const h = this.J.mapa[this.C.p]; h.inimigos = h.inimigos.filter(x => x.id !== i.id); if (h.local === 'city') h.fichas.push(this.eu); }
    this.espolio(i); if (i.tropa) this.caiuTropa(i);
  }
  abil(a) { const h = a.hab ?? [], s = this.T?.semHab; return s?.length ? h.filter(x => !s.includes(x)) : h; }
  ataquesAbertos() { return this.vivos().flatMap(i => i.ataques.filter(a => !a.fora && !a.bloqueado && !a.invoca).map(a => ({ i, a }))); }
  nomeAtaque({ i, a }) { return `${a.nome ?? i.nome} (${golpe('melee', a.element, a.value)})`; }
  partes() {
    const T = this.T, g = T.vira;
    return T.ataque.map(p => { let q = { kind: p.kind, element: p.element, value: p.value }; for (const x of ['so', 'nao', 'lote']) if (p[x]) q[x] = p[x]; for (const e of g) { if (e.element) q.element = e.element; if (e.kind) q.kind = e.kind; } if (T.dobraFisico && q.element === 'physical' && this.C.fase === 'attack') q.value *= T.dobraFisico; if (this.J.qf) this.parteQf(q, p.c?.unit); if (p.toxina && q.element === 'physical') q.value += p.toxina; return q; });
  }
  contaAtaque(g, fase = this.C.fase, partes = this.partes()) {
    const extra = soma(this.defensores(g).map(i => i.defende));
    return atacar({ enemies: g.map((i, n) => ({ armor: i.armor + (n ? 0 : extra), resistances: i.res, abilities: i.hab })), attacks: this.selecao(g, fase, partes).map(n => partes[n]) });
  }
  contaBloqueio(o) {
    const h = this.abil(o.a); return bloquear({ attack: { value: o.a.value + (o.a.extra ?? 0), element: o.a.element, abilities: h }, blocks: this.blocos(o).map(b => ({ element: this.T.bloqueioPsi && o.a.element === 'psychic' && !b.c?.unit ? 'psychic' : b.element, value: (typeof b.value === 'function' ? b.value(o) : b.value) * (b.dobra && h.includes(b.dobra) ? 2 : 1) })) });
  }
  /** Quanto falta para derrotar cada inimigo ou bloquear cada ataque com o que já foi acumulado, e o que acontece se nada for feito. */
  previa() {
    if (this.C?.duelo) return null;
    const F = this.C?.fase, v = this.vivos().filter(i => this.alvejavel(i));
    if (F === 'ranged' || F === 'attack') {
      const partes = this.partes(), de = g => { const r = this.contaAtaque(g), vale = this.selecao(g, F, partes).map(n => partes[n]); const impossivel = F === 'ranged' && g.some(i => this.camadas(i) > 1); return { ...r, defeated: r.defeated && !impossivel, impossivel, metade: r.total < soma(vale.map(p => p.value)), fora: soma(partes.map(p => p.value)) > soma(vale.map(p => p.value)) }; };
      return { tipo: 'ataque', alvos: v.map(i => ({ id: i.id, ...de([i]) })), todos: v.length > 1 ? de(v) : null };
    }
    if (F === 'block') { const alvos = this.ataquesAbertos().map(o => { const r = this.contaBloqueio(o), h = this.abil(o.a), bruto = soma(this.blocos(o).map(b => (typeof b.value === 'function' ? b.value(o) : b.value) * (b.dobra && h.includes(b.dobra) ? 2 : 1))); return { id: o.i.id, ataque: o.a, ...r, metade: r.total < bruto, wounds: Math.ceil(danoTotal({ value: o.a.value, abilities: h }) / this.nv.armor), hab: h }; }); return { tipo: 'bloqueio', alvos, todos: alvos.length > 1 ? { needed: soma(alvos.map(x => x.needed)), partes: alvos.map(x => x.needed) } : null }; } // `todos` é só a soma: cada bloqueio gasta tudo o que foi acumulado, e a sobra se perde
    return null;
  }
  *ataca(fase) { this.C.derrotadosFase = []; yield* this.faseDeAtaque(fase); if (this.C.fase) yield* this.fechaFase(); }
  *faseDeAtaque(fase) {
    this.C.fase = fase; this.T.ataque = []; for (const x of this.T.naFase.filter(x => x.fase === 'attack_phase' && fase === 'attack')) if (!x.cond || this.condicao(x.cond, x.c)) yield* this.fazer(x.efeitos, x.c); if (fase === 'attack') this.comecaAtaque();
    for (;;) {
      if (this.C.direto && this.ignoraLocal) for (const i of this.vivos()) i.local = false;
      const v = this.vivos().filter(i => this.alvejavel(i)); if (!v.length) return; const ops = [], partes = this.partes(), muitos = !!(this.J.volk || this.J.campo || this.J.tz || this.J.ap) && v.length > 6;
      if (this.C.quest?.exato) { const r = partes.length && !(fase === 'ranged' && this.camadas(v[0]) > 1) && this.exataQf(v[0], fase, partes); if (r) ops.push({ tipo: 'alvo', texto: tx`Domar ${v[0].nome} (${r.total} de ${r.needed})`, alvos: [v[0].id], v: [v[0]], sel: r.l }); }
      else if (muitos && partes.length) { for (const i of v) { if (fase === 'ranged' && this.camadas(i) > 1) continue; const r = this.contaAtaque([i], fase, partes); if (r.defeated) ops.push({ tipo: 'alvo', texto: this.fraseGrupo([i], r) ?? tx`Derrotar ${i.nome} (${r.total} de ${r.needed})`, alvos: [i.id], v: [i] }); } ops.push({ texto: tx('Atacar vários juntos'), junta: 1 }); }
      else if (partes.length) for (let m = 1; m < 1 << v.length; m++) {
        const g = v.filter((_, i) => m >> i & 1); if (fase === 'ranged' && g.some(i => this.camadas(i) > 1)) continue;
        const r = this.contaAtaque(g, fase, partes);
        if (r.defeated) ops.push({ tipo: 'alvo', texto: this.fraseGrupo(g, r) ?? tx`Derrotar ${g.map(i => i.nome).join(tx(' e '))} (${r.total} de ${r.needed})`, alvos: g.map(i => i.id), v: g });
      }
      const T = this.T; for (const x of T.converteMove) if (T.move >= x.spend && (fase === 'attack' || x.get.kind !== 'melee')) ops.push({ texto: tx`${x.spend} de Move → ${golpe(x.get.kind, 'physical')} ${x.get.amount}`, conv: x }); ops.push(...this.pagamentos());
      const o = yield* this.janela(tx`${fase === 'ranged' ? tx('Ranged and Siege Attack') : tx('Attack')}: ${v.map(i => tx`${i.nome} (Armor ${i.armor}${this.camadas(i) ? tx(', fortificado') : ''})`).join(', ')}. Acumulado: ${partes.map(p => `${golpe(p.kind, p.element)} ${p.value}`).join(' + ') || tx('nada')}`, [...ops, { texto: fase === 'ranged' ? tx('Ir para a fase de Block') : tx('Terminar o combate'), tipo: 'fase', fim: true }]);
      if (o?.junta) { o.v = yield* this.juntaAlvos(v, fase, partes); if (!o.v) continue; } if (!o) continue; if (o.fim) return; if (o.conv) { T.move -= o.conv.spend; T.ataque.push({ ...o.conv.get, value: o.conv.get.amount, c: {} }); continue; } if (o.paga) { T.influence -= 2; this.C.pagos.push(o.paga); continue; }
      const lids = o.v.filter(i => i.lider), conta = lids.length ? this.contaAtaque(o.v, fase, partes) : null, niveis = lids.length > 1 ? yield* this.reparteLevels(o.v, lids, conta) : new Map(lids.map(L => [L, this.niveisDe(L, conta)])), sel = o.sel ?? (yield* this.separa(o.v, fase, partes, this.selecao(o.v, fase, partes))), usadas = sel.map(n => T.ataque[n]); for (const i of this.defensores(o.v)) i.defende = 0; if (usadas.some(p => p.c?.unit)) for (const i of o.v) i.unitUsada = true;
      const separado = this.config.v >= 16; T.ataque = T.ataque.filter((p, n) => !sel.includes(n) && (separado || p.so || p.nao || p.lote)); const deOutro = separado ? T.aoDerrotar.filter(x => !usadas.some(p => this.origemAtaque(p) === this.origemAtaque(x)) && T.ataque.some(p => this.origemAtaque(p) === this.origemAtaque(x))) : []; for (const i of o.v) if (i.lider) this.tiraLevel(i, niveis.get(i)); else this.derrota(i); if (lids.length) o.v = o.v.filter(i => !i.lider || i.derrotado); yield* this.premiaDerrota(o.v, usadas); for (const x of T.aoDerrotar.splice(0).filter(x => !deOutro.includes(x))) for (const _ of o.v) if (this.vivos().length) yield* this.fazer(x.efeitos, { ...x.c, alvo: null }); T.aoDerrotar.unshift(...deOutro);
    }
  }
  *bloqueia() {
    const C = this.C, T = this.T; C.fase = 'block'; T.bloqueio = C.quest?.bloqueio ? [{ element: 'physical', value: C.quest.bloqueio, c: {} }] : []; if (this.J.ap) this.calaControle();
    for (const i of this.vivos()) for (const a of [...i.ataques]) if (a.invoca && !a.fora) { const f = this.fichaInvocada(i, a.invoca), d = this.def(f.key), x = d.attacks[0]; for (const y of d.attacks.slice(1)) i.ataques.push({ eraInvocado: true, nome: this.nm(f.key), value: y.value + +this.maldito(), element: y.element, hab: Object.keys(d.abilities ?? {}) }); this.trava(); this.diz(tx`${i.nome} invocou ${this.nm(f.key)}`); this.devolve(f); Object.assign(a, { invoca: null, eraInvocado: true, ficha: { key: f.key, cor: a.invoca }, nome: this.nm(f.key), value: Math.max(0, x.value + (a.mais ?? 0)), element: x.element, hab: Object.keys(d.abilities ?? {}) }); if (a.possuida) this.possuiInvocado(i, a); }
    const mais = this.varios ? this.noCentro('enemies_attack_more').length : 0; if (mais) for (const o of this.ataquesAbertos()) o.a.extra = mais; yield* this.faseDeBloqueio(); if (!this.ataquesAbertos().length && C.inimigos.filter(i => i.ataques.some(a => a.bloqueado)).length >= 3) this.marco('muralha'); if (mais) for (const i of C.inimigos) for (const a of i.ataques) a.extra = 0;
  }
  *faseDeBloqueio() {
    const T = this.T;
    while (this.ataquesAbertos().length) {
      const ops = [];
      for (const o of this.ataquesAbertos()) {
        const r = this.contaBloqueio(o);
        if (T.bloqueio.length && r.blocked) ops.push({ tipo: 'alvo', texto: tx`Bloquear ${this.nomeAtaque(o)} (${r.total} de ${r.needed})`, alvos: [o.i.id], v: o });
      }
      for (const el of new Set(T.influenciaBloqueio)) if (T.influence > 0) ops.push({ texto: tx`Influence ${T.influence} → ${golpe('block', el)}`, inf: el });
      for (const o of this.lentos()) for (const n of new Set([Math.min(T.move, o.a.value), 1])) if (T.move >= n) ops.push({ texto: tx`${n} de Move: ${this.nomeAtaque(o)} −${n}`, lento: o, n });
      for (const o of this.ataquesAbertos()) if (o.a.element === 'psychic') { const r = this.contaBloqueio(o), n = r.needed - r.total; if (n > 0 && T.influence >= n) ops.push({ texto: tx`${n} de Influence: completar o Bloqueio Psíquico contra ${this.nomeAtaque(o)}`, psi: n, alvos: [o.i.id], v: o }); }
      ops.push(...this.pagamentos());
      const o = yield* this.janela(tx`Block: ${this.ataquesAbertos().map(o => `${this.nomeAtaque(o)}${this.abil(o.a).length ? ` [${this.abil(o.a).map(x => idioma() ? nome(`habilidade:${x}`, x) : x).join(', ')}]` : ''}`).join('; ')}. Acumulado: ${T.bloqueio.map(b => `${golpe('block', b.element)} ${typeof b.value === 'function' ? '5+' : b.value}`).join(' + ') || tx('nada')}`, [...ops, { texto: tx('Receber o dano do que sobrou'), tipo: 'fase', fim: true }]);
      if (!o) continue; if (o.fim) return; if (o.inf) { T.bloqueio.push({ element: o.inf, value: T.influence, c: {} }); T.influence = 0; continue; }
      if (o.lento) { T.move -= o.n; yield* this.enfraquece(o.lento, o.n); continue; } if (o.paga) { T.influence -= 2; this.C.pagos.push(o.paga); continue; } if (o.psi) { T.influence -= o.psi; T.bloqueio.push({ element: 'psychic', value: o.psi, c: {} }); }
      const { i, a } = o.v, usados = this.blocos(o.v), conta = this.contaBloqueio(o.v); T.bloqueio = T.bloqueio.filter(b => !usados.includes(b)); if (usados.some(b => b.c?.unit)) i.unitUsada = true; a.bloqueado = true; this.diz(tx`Bloqueou ${this.nomeAtaque(o.v)}`);
      for (const b of usados) { b.c.bloqueou = i; b.c.sobra = conta.total - conta.needed; }
      for (const x of T.aoBloquear.filter(x => usados.some(b => b.c === x.c))) if (i.ataques.every(y => y.bloqueado) || !x.e.effects.some(y => y.do === 'destroy')) yield* this.fazer(x.e.effects, x.c);
      for (const c of new Set(usados.map(b => b.c))) yield* this.fazer(c.aoBloquear ?? [], c); this.bloqueou(i);
    }
  }
  *recebe() {
    const C = this.C, H = this.H; C.fase = 'damage'; const poupadas = new Set();
    for (let l = this.ataquesAbertos(); l.length; l = this.ataquesAbertos()) {
      const o = (yield* this.escolhe(tx('Receber o dano de qual ataque primeiro?'), l.map(o => ({ texto: this.nomeAtaque(o), v: o })))).v, h = this.abil(o.a), at = { value: o.a.value, element: o.a.element, abilities: h }; o.a.fora = true; let resta = danoTotal(at), forcada = H.units.find(u => u === o.a.primeiro && !u.feridas && !poupadas.has(u)); const psi = at.element === 'psychic', vampiro = h.includes('vampiric') && !o.a.eraInvocado, armorDe = u => psi ? this.def(u.key).level : this.armorUnit(u);
      while (resta > 0 && (forcada || (!this.T.unitsProtegidas && !h.includes('assassination')))) {
        const us = forcada ? [forcada] : H.units.filter(u => ((!u.feridas && !poupadas.has(u)) || u === this.T.martir) && this.podeUnit(u) && !(this.regra(u, 'damage_needs_influence') && !C.pagos.includes(u.id))); if (!us.length) break;
        const u = forcada ?? (yield* this.escolhe(tx`${this.nomeAtaque(o)}: restam ${resta} de dano`, [{ texto: tx`O herói recebe (${Math.ceil(resta / this.nv.armor)} Wounds)`, v: null }, ...us.map(u => ({ texto: tx`${this.nomeUnit(u)} (Armor ${armorDe(u)}) recebe`, v: u }))])).v; if (!u) break;
        const r = danoUnit(at, { armor: armorDe(u), resistances: psi && this.resUnit(u).length >= 3 ? ['psychic'] : this.resUnit(u) }, resta); resta = r.resta; forcada = null; o.i.unitUsada = true; if (u.quest) this.T.resgatou = true;
        if (r.resultado !== 'unharmed' && this.fortitude(u) && (yield* this.escolhe(tx`Virar ${this.nome(u.banner)} para ignorar o Wound de ${this.nomeUnit(u)}?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) { u.banner.virado = true; r.resultado = 'unharmed'; } if (vampiro && r.resultado !== 'unharmed') { o.i.armor++; this.anotaArmor(o.i, this.nm('habilidade:vampiric'), 1); } this.diz(`${this.nm(u.key)}: ${{ unharmed: tx('absorveu o dano'), wounded: 'ferida', two_wounds: tx('2 Wounds'), destroyed: tx('destruída') }[r.resultado]}`);
        if (r.resultado === 'unharmed') poupadas.add(u); else if (r.resultado === 'destroyed') this.perdeUnit(u); else u.feridas += r.resultado === 'two_wounds' ? 2 : 1; if (u === this.T.martir) { this.T.martir = null; this.perdeUnit(u); this.diz(tx`${this.nm(u.key)} se sacrificou`); }
      }
      if (resta > 0) {
        const n = yield* this.defende(o, resta); if (!n) continue; o.i.feriu = (o.i.feriu ?? 0) + n; if (vampiro) { o.i.armor += n; this.anotaArmor(o.i, this.nm('habilidade:vampiric'), n); } this.diz(tx`${n} Wound(s) na mão`); yield* this.ferir(n); if (h.includes('poison')) for (let i = 0; i < n; i++) { const w = this.ferida(); H.descarte.push(w); this.T.feridas.push(w.id); }
        const ko = C.feridas >= this.nv.hand_limit; if (ko && !C.ko) { C.ko = true; this.diz(tx('Knock-out')); } if ((h.includes('paralyze') && !(this.J.qf && this.imuneQf(o))) || ko) { H.descarte.push(...H.mao.filter(x => x.key !== 'wound')); H.mao = H.mao.filter(x => x.key === 'wound'); }
      }
    }
  }
  *combate({ inimigos, p = null, units = 'all', noturno = false, assalto = false, armadilha = false, quest = null }) {
    if (this.J.q && !armadilha) yield* this.antesDaLuta(inimigos, units); this.T.cura = 0;
    this.C = { inimigos, p, units, noturno, fase: 'ranged', feridas: this.T.feridasFora ?? 0, assalto, direto: !!this.T.assaltoDireto && !quest && !armadilha, pagos: [], derrotadosFase: [], quest, resgate: assalto && !!this.J.q && this.emResgate(p) }; const T = this.T; T.podeMover = false; T.move = 0; T.influence = 0; T.agiu = true; T.lutou = true; this.diz(tx`Combate: ${inimigos.map(i => i.nome).join(', ')}`);
    const CC = this.C; if (this.J.qf && !armadilha) yield* this.antesQf(inimigos, p, assalto); for (const i of inimigos) if (!i.f.visivel) { i.f.visivel = true; this.trava(); }
    if (armadilha) { yield* this.bloqueia(); yield* this.recebe(); } else if (!quest?.semDistancia) yield* this.ataca('ranged'); if (!armadilha && this.vivos().length) { if (!CC.furtivo) { yield* this.bloqueia(); yield* this.recebe(); } yield* this.ataca('attack'); }
    const sobrou = this.vivos(); if (this.J.ap) this.soltaCavalos(inimigos); if (T.feridasFora !== undefined) T.feridasFora = this.C.feridas; this.C = null; if (!armadilha) { for (const x of T.fimCombate.splice(0)) yield* this.fazer(x.e.effects, x.c); T.semRegulares = false; T.martir = null; T.carga = 0; T.naFase = []; } T.ataque = []; T.bloqueio = []; T.move = 0; T.influence = 0; for (const i of sobrou) if (i.errante && i.f.persegue != null) i.f.cansado = true; if (T.tilesGanhos) yield* this.tilesGanhos(); if (this.J.qf && !armadilha) yield* this.depoisQf(CC); return sobrou;
  }
  errantesPerto() { return vizinhos(this.H.pos).filter(p => this.errante(p)); }
  montaErrante(p) { return this.monta(this.J.mapa[p].inimigos[0], { errante: p, muro: this.muro(this.H.pos, p) }); }
  /** Rampaging que ainda podem entrar no combate, à escolha de quem joga. */
  *chama(l, ja) { if (this.J.ap) yield* this.chamaCavaleiros(l); for (;;) { const o = this.errantesPerto().filter(p => !ja.includes(p)); if (!o.length) return; const p = (yield* this.escolhe(tx('Desafiar também um inimigo rampaging vizinho?'), [{ texto: tx('Não'), v: null }, ...o.map(p => ({ texto: this.nm(this.J.mapa[p].inimigos[0].key), espaco: p, v: p }))])).v; if (!p) return; ja.push(p); l.push(...this.montaErrantes(p)); } }
  *lutaDoMovimento() {
    if (this.T.lutar.tipo === 'duelo') { const { p, de } = this.T.lutar, r = this.rivalEm(p); this.T.lutar = null; yield* this.lutaPvp(r, p, de, !!this.T.assaltoDireto); return; }
    if (this.T.lutar.tipo === 'apoc') { const l = this.T.lutar; this.T.lutar = null; yield* this.lutaApoc(l); return; }
    if (this.T.lutar.tipo === 'volkare') { const l = this.T.lutar; this.T.lutar = null; yield* this.assaltaVolkare(l); return; } if (this.T.lutar.tipo === 'guardado') { const l = this.T.lutar; this.T.lutar = null; yield* this.lutaGuardada(l); return; }
    const { tipo, p, de, prov, muro } = this.T.lutar, T = this.T; T.lutar = null; const l = [], ja = [...prov], alheio = tipo === 'assalto' && this.keepAlheio(this.J.mapa[p]);
    if (alheio) this.J.mapa[p].inimigos = Array.from({ length: this.J.ba?.cen === CQ ? Math.ceil(this.J.round / 2) : 1 }, () => this.defensorDe(this.J.mapa[p]));
    if (tipo === 'assalto' && this.J.mapa[p].campo) { this.rolaVolkare(); l.push(...this.tropas(this.J.mapa[p].inimigos, { muro })); } else if (tipo === 'assalto') { const h = this.J.mapa[p]; for (const f of h.inimigos) l.push(this.monta(f, { fortificado: !(h.local === 'city' && this.J.fa?.cen === 'chaos_rift'), city: h.local === 'city' ? h.cores[0] : null, muro })); }
    if (alheio) { let s = 0, dada = 0; for (const i of l) { s += i.fame; i.fame = Math.ceil(s / 2) - dada; dada += i.fame; } } for (const x of prov) l.push(...this.montaErrantes(x)); yield* this.juntaPerseguidores(l, ja, tipo === 'assalto'); yield* this.chama(l, ja);
    yield* this.combate({ inimigos: l, p: tipo === 'assalto' ? p : null, assalto: tipo === 'assalto' });
    if (tipo !== 'assalto') return; const h = this.J.mapa[p]; if (h.campo) this.escudosCampo(h, l);
    if (h.inimigos.length) { if (alheio) for (const f of h.inimigos.splice(0)) this.devolve(f); this.H.pos = de; T.caminho.pop(); this.diz(tx('O assalto falhou: voltou ao espaço anterior')); return; }
    this.conquista(p); if (this.J.q) this.fimDoResgate(); if (h.local === 'mage_tower' && !alheio && this.J.ba?.cen !== CQ) T.premios.push({ item: 'spell', count: 1 }); if (h.local === 'city' || h.campo) { this.J.citiesConquistadas++; if (this.J.fa && h.local === 'city') yield* this.saqueiaCity(h); }
  }
  conquista(p) { this.T.conquistas.push(p); if (this.J.mapa[p].local === 'city' || this.J.mapa[p].campo) this.marco('cidade'); if (this.J.qt && this.J.mapa[p].local === 'city') this.J.qt.cities.push(p); this.J.mapa[p].escudo = true; this.J.mapa[p].dono = this.eu; if (this.J.ap) this.J.mapa[p].lado = this.H.lado; this.diz(tx`Conquistou: ${SITE[this.J.mapa[p].local]}`); if (this.J.fa?.reliquia && this.J.mapa[p].ruina && !this.def(this.J.mapa[p].ruina.key).reward?.some(x => x.item === 'artifact')) this.T.pistas = (this.T.pistas ?? 0) + 1; }
  *aventura(p) {
    const h = this.J.mapa[p], s = h.local, noturno = ['dungeon', 'tomb'].includes(s), T = this.T; let cores;
    if (s === 'ancient_ruins') cores = Object.entries(this.def(h.ruina.key).enemies).flatMap(([c, n]) => Array(n).fill(c)); else cores = { monster_den: ['brown'], spawning_grounds: ['brown', 'brown'], dungeon: ['brown'], tomb: ['red'] }[s];
    if (!h.inimigos.length) h.inimigos = cores.map(c => this.ficha(c)); const antes = h.inimigos.length;
    const sobrou = yield* this.combate({ inimigos: h.inimigos.map(f => this.monta(f, {})), p, units: noturno ? 'none' : 'all', noturno });
    if (noturno && sobrou.length) { for (const i of sobrou) this.devolve(i.f); h.inimigos = []; }
    if (sobrou.length) { if (s === 'spawning_grounds' && sobrou.length < antes) h.inimigos.push(this.ficha('brown')); return; }
    if (h.escudo) return; this.conquista(p);
    if (s === 'dungeon') { const c = this.rolaDado(); this.trava(); T.premios.push({ item: ['gold', 'black'].includes(c) ? 'spell' : 'artifact', count: 1 }); }
    else T.premios.push(...{ monster_den: [{ item: 'crystal_random', count: 2 }], spawning_grounds: [{ item: 'artifact', count: 1 }, { item: 'crystal_random', count: 3 }], tomb: [{ item: 'spell', count: 1 }, { item: 'artifact', count: 1 }] }[s] ?? this.def(h.ruina.key).reward);
  }

  // ---------- ofertas ----------
  poeUnit(tipo) { const x = this.J.baralhoUnits[tipo].shift(); if (x) this.J.ofertaUnits.push(x); }
  poeAcaoNasUnits() { const x = this.J.baralhoAcoes.shift(); if (x) this.J.ofertaUnits.push(x); }
  tiraOferta(q, x) { const [o, b] = q === 'spell' ? ['ofertaSpells', 'baralhoSpells'] : ['ofertaAcoes', 'baralhoAcoes'], J = this.J; J[o].splice(J[o].indexOf(x), 1); if (J[b].length) J[o].unshift(J[b].shift()); }
  renovaUnits() {
    const J = this.J; for (const x of J.ofertaUnits) if (this.def(x).type === 'unit') J.baralhoUnits[this.def(x).level >= 3 ? 'elite' : 'regular'].push(x); else J.baralhoAcoes.push(x); J.ofertaUnits = [];
    for (let i = 0; i < J.nUnits; i++) this.poeUnit(J.coreRevelado && J.elite && i % 2 === 0 ? 'elite' : 'regular');
    if (J.volk) J.volk.vagas = J.volk.marcas.map((_, i) => J.ofertaUnits[i] ?? null); for (const h of Object.values(J.mapa)) if (h.local === 'monastery' && !h.escudo) this.poeAcaoNasUnits();
  }
  /** Influence que a Reputation dá ao interagir; null = não pode interagir. */
  influenciaReputation() { const r = reputation({ position: this.H.reputation }); return r.can_interact ? r.influence : null; }
  comandos() { return this.nv.command_tokens - (this.J.qf ? this.H.qx.semComando ?? 0 : 0); }
  *recebeUnit(key, leal) {
    const H = this.H; let comando = null; if (!leal && H.units.filter(u => this.ocupa(u)).length >= this.comandos()) { const b = this.T.bannerComando; if (b && (yield* this.escolhe(tx`Usar ${this.nome(b)} no lugar de um Command token?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) comando = b; else {
      const u = (yield* this.escolhe(tx('Sem Command token livre: dispensar qual Unit?'), [...H.units.filter(u => this.ocupa(u)).map(u => ({ texto: this.nomeUnit(u), v: u })), { texto: tx('Desistir'), v: null }])).v; if (!u) return false; this.perdeUnit(u);
    } }
    this.J.ofertaUnits.splice(this.J.ofertaUnits.indexOf(key), 1); this.liberaVaga(key); H.units.push({ ...this.nova(key), gasta: false, feridas: 0, lealdade: !!leal }); const nova = H.units.at(-1); this.T.novasUnits.push(nova); if (comando) { for (const z of ['jogo', 'mao']) this.tira(z, comando.id); nova.comando = comando; this.T.bannerComando = null; } this.T.recrutadas++; this.marco('recrutou'); this.diz(tx`Recrutou ${this.nm(key)}`); return true;
  }
  *recrutaGratis() { const l = this.J.ofertaUnits.filter(x => this.def(x).type === 'unit' && !this.def(x).recruit.interaction_only); if (!l.length) return; const x = (yield* this.escolhe(tx('Pegue uma Unit da oferta, de graça'), [...l.map(x => ({ texto: this.nm(x), carta: x, v: x })), { texto: tx('Nenhuma'), v: null }])).v; if (x) yield* this.recebeUnit(x); }
  icones(h) { if (this.J.ba?.cen === CQ && ['keep', 'mage_tower'].includes(h.local)) return h.local === 'keep' ? ['keep', 'village'] : ['mage_tower', 'monastery']; if (h.local === 'volkares_camp') return ['keep', 'village']; if (h.local === 'city') return h.cores[0] === 'white' ? null : ['city']; if (h.local === 'refugee_camp') return null; if (h.local === 'keep' && this.J.fa?.cen === 'chaos_rift') return ['keep', 'village']; return { village: ['village'], oasis: ['village'], magical_glade: ['magical_glade'], monastery: ['monastery'], keep: ['keep'], mage_tower: ['mage_tower'] }[h.local]; }
  podeInteragir() { const h = this.J.mapa[this.H.pos]; if (this.campoPerto() && !this.ocupado(this.H.pos) && !this.errante(this.H.pos)) return reputation({ position: this.H.reputation }).can_interact || this.T.semReputacao; return this.habitado(h); }
  habitado(h) { h = this.comoCity(h); return !h.qfFora?.includes(this.eu) && (reputation({ position: this.H.reputation }).can_interact || this.T.semReputacao) && (['village', 'refugee_camp', 'oasis'].includes(h.local) || (h.facQ && this.comandaAqui(h)) || (h.local === 'monastery' && !h.escudo) || (FORTES.includes(h.local) && (h.escudo || this.aliada(h)) && !h.saqueada && !(h.local === 'city' && this.J.fa?.cen === 'chaos_rift') && !(h.sede && !this.comandaAqui(h)) && !this.keepAlheio(h))) && !this.ocupado(this.H.pos); }
  /** `modo`: recrutar fora de um local habitado (Magic Familiars na glade, Scroll of Seeking). */
  *interage(modo) {
    const J = this.J, H = this.H, T = this.T, campo = modo ? null : this.campoPerto(), h = modo ? { local: modo } : campo && !this.habitado(J.mapa[H.pos]) ? campo : this.comoCity(J.mapa[H.pos]); T.podeMover = false; T.move = 0; T.agiu = true; T.interagindo = modo !== 'magical_glade'; T.recrutando = true; T.repBonus = T.interagindo ? this.repInfluencia() : 0; T.influence = T.repBonus + (h.local === 'city' ? this.meusEscudos(h) : 0) + (campo ? this.meusEscudos(campo) : 0);
    const onde = modo === 'quest' ? tx('Quest') : SITE[h.local]; this.diz(tx`Interagiu em ${onde}`); if (J.qf && !modo) yield* this.chegaQf(h);
    for (;;) {
      const ops = [], I = T.influence, põe = (texto, custo, exec, x) => { if (I >= custo) ops.push({ tipo: 'compra', texto: `${texto} (${custo})`, ...x, compra: exec }); };
      for (const x of modo === 'quest' ? [] : new Set(J.ofertaUnits)) { const d = this.def(x); if (d.type !== 'unit') { if (h.local === 'monastery') põe(tx`Aprender ${this.nm(x)}`, 6, function* () { J.ofertaUnits.splice(J.ofertaUnits.indexOf(x), 1); H.deck.unshift(this.nova(x)); return true; }, { carta: x }); continue; }
        if (modo === 'magical_glade' && x !== 'magic_familiars') continue; const preco = this.precoUnit(x, h) ?? (campo && h !== campo ? this.precoUnit(x, campo) : null); if (preco === null) continue; põe(tx`Recrutar ${this.nm(x)}`, preco, function* () { return yield* this.recruta(x); }, { carta: x, recruta: 1 });
        for (const ds of T.descontos) põe(tx`Recrutar ${this.nm(x)} com desconto de ${ds.n}`, Math.max(0, preco - ds.n), function* () { return yield* this.recruta(x, false, ds); }, { carta: x, recruta: 1 });
        if (H.skills.some(s => s.key === 'bonds_of_loyalty') && !H.units.some(u => u.lealdade)) põe(tx`Recrutar ${this.nm(x)} com ${this.nm('bonds_of_loyalty')}`, Math.max(0, preco - 5), function* () { return yield* this.recruta(x, true); }, { carta: x }); }
      const ferido = H.mao.some(x => x.key === 'wound') || H.units.some(u => u.feridas), cura = !modo && { village: 3, monastery: 2, oasis: 3 }[h.local]; if (cura && ferido) põe(tx('Heal 1'), cura, function* () { yield* this.curar(1); return true; });
      const spell = h.local === 'mage_tower' || h.cores?.[0] === 'blue' && h.local === 'city'; if (spell) for (const x of J.ofertaSpells) if (this.podePagar([this.def(x).color[0]])) põe(tx`Aprender ${this.nm(x)}`, 7, function* () { yield* this.pagar([this.def(x).color[0]]); this.tiraOferta('spell', x); if (J.fa && (yield* this.trocaPorRitual(x))) return true; H.deck.unshift(this.nova(x)); this.trava(); return true; }, { carta: x });
      if (h.local === 'city') { const c = h.cores[0];
        if (c === 'red') põe(tx('Comprar 1 Artifact'), 12, function* () { T.premios.push({ item: 'artifact', count: 1 }); if (J.fa && h.local === 'city') J.fa.comprou = true; return true; });
        if (c === 'green') { for (const x of J.ofertaAcoes) põe(tx`Aprender ${this.nm(x)}`, 6, function* () { this.tiraOferta('acao', x); H.deck.unshift(this.nova(x)); this.trava(); return true; }, { carta: x }); if (J.baralhoAcoes.length) põe(tx('Advanced Action do topo do baralho'), 6, function* () { H.deck.unshift(this.nova(J.baralhoAcoes.shift())); this.trava(); return true; }); }
        if (c === 'white' && J.baralhoUnits.elite.length) põe(tx('Pôr mais 1 Elite Unit na oferta'), 2, function* () { this.poeUnit('elite'); this.trava(); return true; }); }
      if (campo && J.baralhoUnits.regular.length) põe(tx('Pôr mais 1 Regular Unit na oferta'), 1, function* () { this.poeUnit('regular'); this.trava(); return true; });
      if (h.local === 'oasis') { põe(tx('Comprar 1 cristal'), 4, function* () { this.cristal(yield* this.escolheCor(tx('Qual cristal?'), BASICAS)); return true; }); for (const x of BASICAS) if (H.cristais[x]) ops.push({ tipo: 'compra', texto: tx`Vender 1 cristal ${COR_M[x]}: Influence +2 (0)`, ganho: 2, compra: function* () { H.cristais[x]--; return true; } }); }
      if (J.qt && !modo) this.opsQuatro(põe, h); if (T.interagindo) for (const x of new Set(this.vendaveis())) { ops.push({ tipo: 'ficha', ficha: x, texto: tx`Entregar ${this.nm(x)}: Influence +3 (0)`, ganho: 3, compra: function* () { H.faccao.splice(H.faccao.indexOf(x), 1); return true; } }, { tipo: 'ficha', ficha: x, texto: tx`Entregar ${this.nm(x)}: Fame +1 (0)`, compra: function* () { H.faccao.splice(H.faccao.indexOf(x), 1); this.fama(1); return true; } }); }
      if (J.q && (!modo || modo === 'quest')) this.opsQuest(põe); if (J.fa && !modo) this.opsFas(põe, h); if (J.qf && !modo) this.opsQf(põe, h);
      const o = yield* this.janela(tx`Interação em ${onde}. Influence: ${I}`, [...ops, { texto: tx('Terminar a interação'), fim: true }]); if (T.qfFecha) { T.qfFecha = false; break; } if (!o) continue; if (o.fim) break;
      const n = Number(/\((\d+)\)$/.exec(o.texto)[1]), antes = T.influence; if (yield* o.compra.call(this)) { T.influence = antes - n + (o.ganho ?? 0) - (T.descontado ?? 0); T.descontado = 0; if (o.recruta && modo === 'village') break; }
    }
    T.interagindo = false; T.recrutando = false; T.influence = 0; T.compraExtra = [];
  }

  // ---------- turno ----------
  novoTurno() { return { move: 0, influence: 0, ataque: [], bloqueio: [], podeMover: true, moveu: false, agiu: false, jogou: false, interagindo: false, caminho: [], custos: [], permitido: {}, dados: 1, curinga: [], infinita: [], utilizavel: [], cristaisGastos: [], bonusUnits: [], resUnits: [], premios: [], fim: [], depois: [], reacoes: [], naFase: [], aoBloquear: [], aoDerrotar: [], vira: [], converteMove: [], influenciaBloqueio: [], compraExtra: [], spells: [], feridas: [], unitsQueLutaram: new Set(), multas: new Set(), roubaveis: [], recrutadas: 0, derrotados: 0, curas: 0, maoExtra: 0, fameInicio: this.H.fame,
    trocas: [], descontos: [], novasUnits: [], proibido: [], seguros: [], umEspaco: [], reforcoMove: [], resDaUnit: [], porDerrota: [], nestaFase: [], fimSe: [], aoMover: [], fimCombate: [], fichasUsadas: [], fichasDerrotadas: [], unitsCuradas: [], multi: {}, bloqueados: 0, curadasMao: 0, ignoraFerida: 0, explorarMenos: 0, maisBloco: 0, abates: [], magias: [], aventuras: [], conquistas: [], semHab: [] }; }
  /** Volta os tokens do centro, e o que mais vale desde o começo do turno. */
  abreTurno() {
    const H = this.H; H.turnos++; this.T = this.novoTurno(); for (const s of H.skills) { s.usada = false; if (s.devolver || s.centro) { s.devolver = null; s.centro = false; s.virada = true; } }
    if (this.varios && this.noCentro('no_normal_source_die').length) this.T.dados = 0; this.abreFas();
  }
  *inicioTurno() {
    const H = this.H, J = this.J; for (const x of H.proximo.splice(0)) yield* this.fazer(x.e.effects, x.c); for (const x of H.porTurno) yield* this.fazer(x.e.effects, x.c);
    const aqui = J.mapa[H.pos]; if (this.clareira(aqui)) H.manas[J.noite ? 'black' : 'gold']++; if (this.sombrio(aqui)) { this.T.sombrio = true; if (J.noite && !aqui.preso && !aqui.guardado) H.manas.black++; } if (J.mapa[H.pos].local === 'oasis') this.T.move += 2; if (J.ba) this.manaDasTorres(); yield* this.revelaVizinhos(); if (J.qf) yield* this.comecoQf();
  }
  *turno() {
    const H = this.H, J = this.J; this.abreTurno(); const T = this.T; if (J.q) yield* this.inicioQuest();
    const tat = H.tatica && this.def(H.tatica.key).modes[0].effects[0];
    if (tat && !H.tatica.virada) { if (tat.timing === 'before_your_turn' && H.mao.length && (yield* this.escolhe(tx('Usar Midnight Meditation agora?'), [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) { H.tatica.virada = true; yield* this.fazer(tat.effects, { tatica: H.tatica.key }); }
      if (tat.event === 'before_each_turn') { const [guarda, pega] = tat.effects[0].options, o = []; if (H.deck.length) o.push({ texto: tx('Guardar a carta do topo na Sparing Power'), v: guarda }); if (H.guardadas.length) o.push({ texto: tx`Pegar as ${H.guardadas.length} cartas guardadas`, v: pega }); if (o.length) yield* this.fazer((yield* this.escolhe(tx('Sparing Power'), o)).v, { tatica: H.tatica.key }); }
      if (tat.timing === 'deck_empty' && !H.deck.length && H.descarte.length && (yield* this.escolhe(tx('Deed deck vazio: usar Long Night?'), [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) { H.tatica.virada = true; yield* this.fazer(tat.effects, { tatica: H.tatica.key }); } }
    if (!H.deck.length) {
      if (!H.mao.length) { if (!J.anunciado) { J.anunciado = `h${this.eu}`; this.diz(tx('Fim do Round anunciado')); } return; }
      if (!J.anunciado && (yield* this.escolhe(tx('Seu Deed deck está vazio.'), [{ texto: tx('Jogar o turno'), v: 0 }, { texto: tx('Anunciar o fim do Round (perde o turno)'), v: 1 }])).v) { J.anunciado = `h${this.eu}`; this.diz(tx('Fim do Round anunciado')); return; }
    }
    const tinhaMao = H.mao.length > 0; yield* this.inicioTurno();
    while (!T.agiu) {
      const ops = [], h = J.mapa[H.pos], alc = this.noAlcance(H.pos), livre = !this.ocupado(H.pos), rival = this.rivalEm(H.pos);
      if (J.ba && !T.podeMover) alc.length = 0; if (J.ba) ops.push(...this.movesBase()); for (const p of alc) { const c = this.custo(p), oc = this.ocupado(p); if (c !== null && c <= T.move && !(oc && this.provoca(H.pos, p).length)) ops.push({ tipo: 'mover', texto: tx`Mover para ${this.nomeEspaco(p)} (${c})${this.fortificado(p) ? tx(': ASSALTO') : ''}${!this.fortificado(p) && this.provoca(H.pos, p).length ? tx(': provoca luta') : ''}${oc ? this.rivalEm(p) ? tx`: parar aqui é atacar ${this.rivalEm(p).nome}` : tx(': ocupado, só de passagem') : ''}`, espaco: p, custo: c });
        for (const e of T.umEspaco) { if (e.so && !e.so.includes(J.mapa[p]?.terreno)) continue; const m = +this.muro(H.pos, p), d = c === null ? null : Math.max(Math.min(c - m, e.minimum), c - m - e.reduce_by) + m; if (d !== null && d < c && d <= T.move && !(oc && this.provoca(H.pos, p).length)) { ops.push({ tipo: 'mover', texto: tx`Mover para ${this.nomeEspaco(p)} (${d}), com o desconto`, espaco: p, custo: d, usa: e }); break; } } }
      if (J.qf && T.podeMover && !T.conjunto) ops.push(...this.naviosQf()); for (const [a, b] of this.explorar()) ops.push({ tipo: 'explorar', texto: this.custoExplora() === 2 ? tx('Explorar (2)') : tx`Explorar (${this.custoExplora()})`, lugar: [a, b], espaco: centro(a, b) });
      if (this.podeInteragir()) ops.push({ tipo: 'acao', texto: tx`Interagir: ${SITE[h.local]}`, a: 'interagir' });
      for (const p of this.podeConjunto()) ops.push({ tipo: 'acao', texto: this.apocEm(p) ? this.dragaoEm(p) ? tx('Propor ataque conjunto ao Apocalypse Dragon') : tx('Propor ataque conjunto aos cavaleiros') : J.mapa[p].lider ? tx`Propor ataque conjunto a ${this.nm(this.liderDe(J.mapa[p]).key)}` : this.volkEm(p) || J.mapa[p].campo ? tx('Propor assalto conjunto a Volkare') : tx('Propor assalto conjunto à city'), a: 'conjunto', p });
      if (livre && AVENTURA.includes(h.local) && (!h.escudo || (['dungeon', 'tomb'].includes(h.local) && J.ba?.cen !== 'dungeon_lords'))) { const r = h.ruina && this.def(h.ruina.key); if (!r?.mana) ops.push({ tipo: 'acao', texto: tx`Entrar em ${SITE[h.local]}`, a: 'aventura' }); else if (this.podePagar(r.mana)) ops.push({ tipo: 'acao', texto: tx`Altar: pagar ${r.mana.map(x => COR_M[x]).join(', ')} por Fame +${r.fame}`, a: 'altar' }); }
      if (livre && h.local === 'monastery' && !h.escudo) ops.push({ tipo: 'acao', texto: tx('Queimar o monastery (Reputation −3)'), a: 'queimar' });
      if (livre && this.errantesPerto().length) ops.push({ tipo: 'acao', texto: tx('Desafiar inimigo rampaging vizinho'), a: 'desafiar' });
      ops.push(...this.acoesNovas(h, livre)); if (J.fa) ops.push(...this.acoesFas(h, livre)); if (J.ba) ops.push(...this.acoesBase(h, livre)); if (J.ap) ops.push(...this.acoesApoc(h)); if (livre && this.campoPerto() && h.perseguido == null && !this.errante(H.pos)) ops.push({ tipo: 'acao', texto: tx('Perseguir os que fugiram do acampamento'), a: 'perseguir' });
      if (J.q) ops.push(...this.acoesQuest(livre), ...this.teleportes());
      if (!T.moveu && H.mao.length && !T.jogou) ops.push({ tipo: 'acao', texto: tx('Descansar'), a: 'descansar' });
      if (J.ba) ops.push(...this.desisteBase()); if (rival) ops.push({ tipo: 'acao', texto: tx`Atacar ${rival.nome}`, a: 'duelo' }); else ops.push({ tipo: 'fim', texto: tx('Terminar sem ação'), a: 'nada' });
      if (J.perseguicao && this.quemAtaca().length) ops.splice(0, 99, ...ops.filter(o => ['mover', 'explorar'].includes(o.tipo) || o.a === 'conjunto'), { tipo: 'acao', texto: tx('Enfrentar quem persegue você'), a: 'enfrentar' }); else if (J.q) ops.splice(0, 99, ...this.soObrigado([...ops]));
      const o = yield* this.janela(tx`Seu turno (${J.noite ? tx('noite') : tx('dia')}, Round ${J.round}). Move: ${T.move}` + (J.explInflu && T.influence ? tx`, Influence: ${T.influence}` : ''), ops); if (T.lutar) { yield* this.lutaDoMovimento(); break; } if (!o) continue;
      if (o.tipo === 'mover') { T.move -= o.custo; if (o.usa) { T.umEspaco.splice(T.umEspaco.indexOf(o.usa), 1); if (o.usa.guia) H.qx.guia = false; } if (o.navio) H.qx.navio = 0; yield* this.entra(o.espaco, o.tunel); if (T.lutar) yield* this.lutaDoMovimento(); continue; } if (o.tipo === 'explorar') { yield* this.explora(...o.lugar); continue; }
      if (o.tipo === 'teleporte') { yield* this.teleporta(o); continue; } if (o.a === 'abandona') { this.abandona(o.Q); continue; } if (o.tipo === 'ativa') { this.ativaGlade(); continue; } if (o.a === 'desistir') { if (yield* this.reconhece()) return; continue; }
      if (o.a === 'conjunto') { if (yield* this.conjunto(o.p)) return; continue; }
      const antes = J.q ? this.antesDaAcao() : null; T.podeMover = false; T.move = o.x?.s.move ?? 0; T.agiu = true; if (J.perseguicao && o.a !== 'enfrentar') yield* this.movePerseguidores();
      if (o.a === 'duelo') { yield* this.lutaPvp(rival, H.pos, T.caminho.at(-1) ?? H.pos); break; } yield* this.fazAcaoNova(o); if (J.fa) yield* this.fazAcaoFas(o); if (J.ba) yield* this.fazAcaoBase(o); if (J.ap) yield* this.fazAcaoApoc(o); if (o.a === 'perseguir') yield* this.persegue(); if (o.a === 'interagir') yield* this.interage(); if (o.a === 'aventura') { yield* this.aventura(H.pos); if (J.ba) this.repoeSegredo(H.pos); } if (o.a === 'descansar') { yield* this.descansa(); T.descansou = true; }
      if (o.a === 'altar') { const r = this.def(h.ruina.key); yield* this.pagar(r.mana); this.conquista(H.pos); this.fama(r.fame); }
      if (o.a === 'queimar') { this.reputacao(-3); const s = yield* this.combate({ inimigos: [this.monta(this.ficha('violet'), {})], units: 'none' }); if (s.length) this.devolve(s[0].f); else { this.conquista(H.pos); T.premios.push({ item: 'artifact', count: 1, ...(h.buscado ? { um: true } : {}) }); } }
      if (o.a === 'desafiar') { const l = [], ja = [], e = this.errantesPerto(), p = (yield* this.escolhe(tx('Desafiar qual inimigo?'), e.map(p => ({ texto: this.nm(J.mapa[p].inimigos[0].key), espaco: p, v: p })))).v; ja.push(p); l.push(...this.montaErrantes(p)); yield* this.chama(l, ja); yield* this.combate({ inimigos: l }); }
      if (J.q) { yield* this.fazQuest(o); this.depoisDaAcao(o, antes); }
    }
    yield* this.encerra(tinhaMao);
  }
  *encerra(tinhaMao) {
    const H = this.H, T = this.T; T.podeMover = false; for (;;) { const l = this.jogadas(); if (!l.length) break; const o = yield* this.janela(tx('Antes de terminar o turno'), [{ texto: tx('Terminar o turno'), tipo: 'fim', fim: true }]); if (o) break; }
    if (this.J.q) yield* this.cobraObrigado();
    if (!T.jogou && !T.descansou && tinhaMao && H.mao.length) { const l = H.mao.filter(x => x.key !== 'wound'), x = (yield* this.escolhe(tx('Você não jogou nenhuma carta: descarte uma'), (l.length ? l : H.mao).map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; H.descarte.push(this.tira('mao', x.id)); }
    if (this.J.qf) yield* this.fechaQf(); yield* this.fimDoTurno();
  }
  // ---------- assalto conjunto (cooperativo) ----------
  podeConjunto() {
    const J = this.J; if (!this.varios || J.anunciado || J.finais || J.cityFechada || this.T.agiu || this.ocupado(this.H.pos)) return [];
    return vizinhos(this.H.pos).filter(p => { if (this.apocEm(p)) return this.podeConjuntoApoc(p); if (this.volkEm(p)) { const c = this.custo(p); return c !== null && this.J.volk.exercito.length > 1 && this.T.move >= c && this.convidaveis(p).length; } const h = J.mapa[p], c = h?.local === 'city' || h?.campo || (h?.lider && h.guardado) ? this.custo(p) : null; return c !== null && !h.escudo && (h.inimigos.length > 1 || h.lider) && this.T.move >= c && this.convidaveis(p).length; });
  }
  convidaveis(p) { return this.outros.filter(o => !o.fora && vizinhos(p).includes(o.pos) && !o.ordemVirada && o.mao.some(x => x.key !== 'wound')); }
  *conjunto(p) {
    if (this.apocEm(p)) return yield* this.conjuntoApoc(p); if (this.volkEm(p) || this.J.mapa[p].campo) return yield* this.conjuntoVolkare(p); if (this.J.mapa[p].lider) return yield* this.conjuntoLider(p);
    const J = this.J, h = J.mapa[p], eu = this.H, meuT = this.T, partes = []; let resta = h.inimigos.length - 1;
    for (const o of this.convidaveis(p)) { if (!resta) break; const n = (yield* this.escolhe(tx`Assalto conjunto: a city tem ${h.inimigos.length} defensores. Quantos ficam com ${o.nome}?`, [...Array.from({ length: resta }, (_, i) => ({ texto: String(i + 1), v: i + 1 })), { texto: tx`Não convidar ${o.nome}`, v: 0 }])).v; if (n) { partes.push([o, n]); resta -= n; } }
    if (!partes.length) return false; const minha = resta + 1, resumo = [`${eu.nome} ${minha}`, ...partes.map(([o, n]) => `${o.nome} ${n}`)].join(', ');
    for (const [o] of partes) if (!(yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`${eu.nome} propõe um assalto conjunto à city. Defensores: ${resumo}. Se aceitar, você luta agora e perde o seu próximo turno.`, [{ texto: tx('Aceitar'), v: 1 }, { texto: tx('Recusar'), v: 0 }])).v; }))) { this.diz(tx`${o.nome} recusou o assalto conjunto`, true); return false; }
    this.diz(tx`Assalto conjunto à city: ${resumo}`, true); for (const [o] of partes) o.ordemVirada = true;
    const fichas = this.embaralha([...h.inimigos]), pos = J.ordem.indexOf(this.eu), vem = i => (J.ordem.indexOf(J.herois.indexOf(i)) - pos + J.ordem.length) % J.ordem.length; this.trava();
    const gente = [[eu, minha], ...partes.sort((a, b) => vem(a[0]) - vem(b[0]))].map(([H, n]) => ({ H, de: H.pos, fichas: fichas.splice(0, n) }));
    for (const g of gente) {
      this.H = g.H; if (g.H === eu) this.T = meuT; else { this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); } const T = g.T = this.T; T.conjunto = true;
      let vai = false; for (;;) { const c = this.custo(p), o = yield* this.janela(tx`Assalto conjunto: entrar na city custa ${c}. Move: ${T.move}`, [...(T.move >= c ? [{ tipo: 'acao', texto: tx('Entrar na city'), v: 1 }] : []), { tipo: 'fim', texto: tx('Desistir do assalto'), v: 0 }]); if (o) { vai = !!o.v; break; } }
      T.agiu = true; if (!vai) { T.podeMover = false; continue; } const prov = this.provoca(g.de, p), muro = this.muro(g.de, p), l = g.fichas.map(f => this.monta(f, { fortificado: true, city: h.cores[0], muro }));
      T.move -= this.custo(p); g.entrou = true; g.H.pos = p; T.caminho.push(g.de); this.reputacao(-1); const ja = [...prov]; for (const x of prov) l.push(...this.montaErrantes(x)); yield* this.juntaPerseguidores(l, ja, true); yield* this.chama(l, ja); yield* this.combate({ inimigos: l, p, assalto: true });
    }
    this.H = eu; this.T = meuT; if (!h.inimigos.length) { this.conquista(p); J.citiesConquistadas++; for (const g of gente) if (g.entrou) this.marco('cidade', 1, g.H); } else { this.diz(tx('O assalto conjunto falhou: todos voltam'), true); for (const g of gente) if (g.entrou) { g.H.pos = g.de; g.T.caminho.pop(); } }
    for (const g of gente) { this.H = g.H; this.T = g.T; yield* this.encerra(true); } this.H = eu; this.T = meuT; return true;
  }
  *descansa() {
    const H = this.H, boas = H.mao.filter(x => x.key !== 'wound'); this.diz(tx('Descansou')); if (!boas.length) { H.descarte.push(this.tira('mao', H.mao[0].id)); return; }
    const x = (yield* this.escolhe(tx('Descanso: descarte 1 carta que não seja Wound'), boas.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; H.descarte.push(this.tira('mao', x.id));
    const w = H.mao.filter(x => x.key === 'wound'); if (!w.length) return; const n = (yield* this.escolhe(tx('Descartar quantos Wounds?'), Array.from({ length: w.length + 1 }, (_, i) => ({ texto: `${w.length - i}`, v: w.length - i })))).v; for (const y of w.slice(0, n)) H.descarte.push(this.tira('mao', y.id));
  }
  *fimDoTurno() {
    const H = this.H, J = this.J, T = this.T;
    for (const x of T.fim) {
      const { e, c } = x, de = c.carta ?? c.skill ?? c.unit; if (e.event !== 'turn_end') continue; if (e.condition && !this.condicao(e.condition, c)) continue;
      if (e.cost?.some(y => y.do === 'discard' && !H.mao.some(z => y.filter === 'any_card' || z.key !== 'wound'))) continue;
      if (e.optional && !(yield* this.vemDe(de?.key, this.escolhe(tx`${de ? this.nome(de) : tx('Efeito')}: usar o efeito de fim de turno?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }]))).v) continue; yield* this.fazer(e.cost ?? [], c); yield* this.fazer(e.effects, c);
    }
    for (const { e, c } of T.fimSe) if (this.condicao(e.condition, c)) yield* this.fazer(e.effects, c); yield* this.fimDasSkills();
    for (const { e, c } of T.depois) { const n = this.valor(e.amount, c); if (e.do === 'gain_fame') this.fama(n); else this.reputacao(n); }
    for (const d of J.fonte) { if (d.usado === true) { this.rola(d); this.trava(tx('dados foram rolados')); } else if (J.qf?.tremor === J.round) { this.rola(d); this.trava(tx('dados foram rolados')); } d.usado = false; } if (H.dadoGuardado?.usado) { this.trava(tx('dados foram rolados')); J.fonte.push(this.dadoNovo()); H.dadoGuardado = null; }
    if (!this.seguro(H.pos)) while (!this.seguro(H.pos) && T.caminho.length) { H.pos = T.caminho.pop(); yield* this.ferir(1); this.diz(tx('Forced Withdrawal')); }
    for (const x in H.manas) H.manas[x] = 0; H.descarte.push(...H.jogo.splice(0)); if (J.q) yield* this.fimDoTurnoQuest();
    const h = J.mapa[H.pos]; if (['crystal_mine', 'deep_mine'].includes(h.local) && !h.ocupada) { const n = J.qf ? yield* this.minaQf() : 1, c = yield* this.escolheCor(tx('Mina: qual cristal?'), h.cores); H.cristais[c] = Math.max(H.cristais[c], Math.min(3, H.cristais[c] + n)); }
    if (this.clareira(h) || this.curaQuatro(h)) { const m = H.mao.find(x => x.key === 'wound'), d = H.descarte.find(x => x.key === 'wound'), o = []; if (m) o.push({ texto: tx('Da mão'), v: ['mao', m] }); if (d) o.push({ texto: tx('Do descarte'), v: ['descarte', d] }); if (o.length) { const [z, w] = (yield* this.escolhe(this.sombrio(h) ? tx`${SITE[h.local]}: jogar fora 1 Wound` : tx('Magical glade: jogar fora 1 Wound'), o)).v; this.tira(z, w.id); } }
    if (J.fa) this.confereGraal(); if (T.pistas) yield* this.pistasNasRuins(); for (const p of T.premios) yield* this.premio(p); yield* this.sobeLevel();
    if (H.mao.length && !T.naoCompra) for (;;) { const l = H.mao.filter(x => x.key !== 'wound'); if (!l.length) break; const x = (yield* this.escolhe(tx('Descartar cartas antes de comprar?'), [{ texto: tx('Pronto'), v: null, confirma: 1 }, ...l.map(x => ({ texto: this.nome(x), carta: x.key, v: x }))])).v; if (!x) break; H.descarte.push(this.tira('mao', x.id)); }
    const tat = H.tatica && this.def(H.tatica.key).modes[0].effects[0]; if (tat?.event === 'turn_end' && this.condicao(tat.condition)) yield* this.fazer(tat.effects, { tatica: H.tatica.key });
    if (this.novo && J.anunciado) H.maoProxima = T.maoExtra; // no último turno do Round, o aumento vale na próxima compra
    if (!T.naoCompra) yield* this.compraMais(this.limiteMao() - H.mao.length); if (J.fa) this.confereGraal();
    if ((J.q || this.config.v >= 12) && !T.outroTurno && !H.fora) yield* this.saque();
    if (T.outroTurno) { this.diz(tx('Outro turno em seguida')); yield* this.turno(); }
  }
  limiteMao() {
    const J = this.J, eu = this.eu, perto = [this.H.pos, ...vizinhos(this.H.pos)].map(p => J.mapa[p]).filter(h => h?.escudo), meus = Object.values(J.mapa).filter(h => h.local === 'keep' && h.escudo && this.meuForte(h)).length, campo = perto.find(h => h.campo), keeps = meus + +Object.values(J.mapa).some(h => h.campo && h.escudo && this.lider(h) === eu);
    return this.nv.hand_limit - (J.qf && this.H.qx.gelo === J.round ? 2 : 0) + this.T.maoExtra + Math.max(perto.some(h => h.local === 'keep' && (this.meuForte(h) || J.coop || this.aliadoN(h.dono))) ? keeps : 0, campo ? this.lider(campo) === eu ? keeps : this.meusEscudos(campo) ? meus : 0 : 0, ...perto.filter(h => (h.local === 'city' || h.sede) && !h.saqueada).map(h => this.lider(h) === eu ? 2 : this.meusEscudos(h) ? 1 : 0));
  }
  *premio({ item, count, um, de }) {
    const J = this.J, H = this.H; if (item === 'artifact' && (J.fa?.reliquia || this.config.v >= 15)) return yield* this.premioArtefatos({ count, um, de });
    if (item === 'artifact') { const l = J.baralhoArtefatos.splice(0, count + 1); if (!l.length) return; this.trava(); if (l.length > count) { const x = (yield* this.escolhe(tx('Artifacts: devolver qual ao fundo do baralho?'), l.map(x => ({ texto: this.nm(x), carta: x, faz: tx`Devolver ${this.nm(x)} ao fundo do baralho`, v: x })))).v; l.splice(l.indexOf(x), 1); J.baralhoArtefatos.push(x); } H.deck.unshift(...l.map(x => this.nova(x))); return; }
    for (let n = 0; n < count; n++) {
      if (J.fa && item === 'spell') { yield* this.premioSpell(); continue; }
      if (item === 'spell' || item === 'advanced_action') { const s = item === 'spell', o = s ? J.ofertaSpells : J.ofertaAcoes; if (!o.length) return; const x = (yield* this.escolhe(tx`Recompensa: escolha ${s ? tx('uma Spell') : tx('uma Advanced Action')}`, o.map(x => ({ texto: this.nm(x), carta: x, faz: this.ficar(x), v: x })))).v; this.tiraOferta(s ? 'spell' : 'acao', x); H.deck.unshift(this.nova(x)); this.trava(); }
      if (item === 'crystal_choice') { const c = yield* this.escolheCor(tx('Recompensa: qual cristal?'), BASICAS); H.cristais[c] = Math.min(3, H.cristais[c] + 1); }
      if (item === 'any_unit') yield* this.recrutaGratis(); if (item === 'crystal_each_color') for (const c of BASICAS) H.cristais[c] = Math.min(3, H.cristais[c] + 1);
      if (item === 'crystal_random') { let c = this.rolaDado(); this.trava(); if (c === 'black') { this.fama(1); continue; } if (c === 'gold') c = yield* this.escolheCor(tx('Dado dourado: qual cristal?'), BASICAS); H.cristais[c] = Math.min(3, H.cristais[c] + 1); }
    }
  }
  *sobeLevel() {
    const H = this.H, J = this.J;
    while (level({ fame: H.fame }).level > this.nv.level) {
      const n = this.nv.level + 1; H.nivelFame = [0, 3, 8, 15, 24, 35, 48, 63, 80, 99, 120, 143][n - 1]; this.diz(tx`Level ${n}`); if (n % 2) continue;
      const duas = H.pilhaSkills.splice(0, 2); this.trava(); const ops = [...duas.map(x => ({ texto: tx`Nova Skill: ${this.nm(x)}`, skill: x, v: [x, false] })), ...J.skillsComuns.filter(x => !this.config.v || this.def(x).hero !== H.nome).map(x => ({ texto: tx`Da oferta comum: ${this.nm(x)} (com a Advanced Action mais baixa)`, skill: x, v: [x, true] }))];
      let comum = false; if (ops.length) { const [x, c] = (yield* this.escolhe(tx`Level ${n}: escolha uma Skill`, ops)).v; comum = c; if (c) J.skillsComuns.splice(J.skillsComuns.indexOf(x), 1); J.skillsComuns.push(...duas.filter(y => y !== x)); yield* this.ganhaSkill(x); }
      if (J.skillsDummy.length) { J.skillsComuns.push(J.skillsDummy.shift()); this.trava(); }
      const o = J.ofertaAcoes; if (o.length) { const x = comum ? o.at(-1) : (yield* this.escolhe(tx('Escolha uma Advanced Action'), o.map(x => ({ texto: this.nm(x), carta: x, faz: this.ficar(x), v: x })))).v; this.tiraOferta('acao', x); H.deck.unshift(this.nova(x)); this.trava(); }
    }
  }

  // ---------- Dummy ----------
  turnoDummy() {
    const D = this.J.dummy; if (!D.deck.length) { if (!this.J.anunciado) { this.J.anunciado = 'dummy'; this.diz(tx('O Dummy anunciou o fim do Round'), true); } return; }
    const v = D.deck.splice(0, 3), cor = this.def(v.at(-1)).color; let n = v.length === 3 ? soma([].concat(cor).map(c => D.cristais[c] ?? 0)) : 0; const m = D.deck.splice(0, n); D.descarte.push(...v, ...m); this.trava(tx('o Dummy virou cartas')); this.diz(tx`Dummy virou ${v.length + m.length} cartas`, true);
  }

  // ---------- partida ----------
  *jogo() {
    // Cada pacote escolhido põe as suas peças junto com as do jogo base. Skills e baralhos seguem o herói, seja qual for o pacote.
    const fa = FAS.includes(this.config.cenario), XV = fa ? [...new Set([...(this.config.extras ?? []), ...(EXIGE[this.config.cenario] ?? [])])] : this.config.extras ?? [], X = XV.filter(x => !VARIANTES.includes(x)), LL = 'The Lost Legion', AD = 'Apocalypse Dragon', dono = c => c.conjunto ?? this.dados.conjuntos?.[c.key] ?? 'Jogo base'; if (X.some(x => !PACOTES.includes(x))) throw new Error('esta partida usa um pacote que esta versão não conhece');
    const doBase = c => { const j = dono(c), t = c.estrutura.type; if (j === 'Jogo base') return true; if (t === 'skill') return X.length > 0 || TEZLA.includes(this.config.cenario) || APOC.includes(this.config.cenario) || QUESTS_CEN.includes(this.config.cenario) || this.config.herois.includes(c.estrutura.hero.toLowerCase()); if (c.grupo === 'Cartas') return j === LL && X.includes(t === 'unit' ? 'units' : ['spell', 'advanced_action', 'artifact'].includes(t) ? 'cartas' : ''); if (c.grupo === 'Inimigos') return X.includes(j === LL ? 'inimigos' : 'tezla'); if (c.grupo === 'Ruin tokens') return X.includes('tiles'); return c.grupo === 'Tiles de mapa' && (X.includes(j === AD ? 'dragao' : 'tiles') || (j === AD && (APOC.includes(this.config.cenario) || QUESTS_CEN.includes(this.config.cenario)))); }, todas = (this.config.herois.includes('ymirgh') ? [...this.dados.cartas, ...CARTAS_FAS] : this.dados.cartas).filter(doBase), tipo = t => todas.filter(c => c.grupo === 'Cartas' && c.estrutura.type === t && !FORA.includes(c.key)).map(c => c.key), grupo = g => todas.filter(c => c.grupo === g);
    const cen = this.def(`cenario:${this.config.cenario}`), hs = this.config.herois, nH = hs.length, blitz = this.config.versao === 'blitz', par = cen.games.find(g => g.players === nH && (g.mode === 'solo') === (nH === 1) && (!blitz || g.version === 'blitz') && (!this.config.modo || nH === 1 || g.mode === this.config.modo)), mud = blitz ? { ...cen.changes, ...cen.changes_by_mode?.blitz } : cen.changes, comVolkare = [...VOLKARE, GUERRA].includes(this.config.cenario), tez = TEZLA.includes(this.config.cenario), apo = APOC.includes(this.config.cenario), qc = QUESTS_CEN.includes(this.config.cenario); if (!par) throw new Error(`este cenário não aceita ${nH} jogador(es)`); const coop = par.mode === 'coop', disputa = nH > 1 && !coop;
    const J = this.J = { round: 0, noite: true, coop, disputa, finais: null, famePorLinha: mud.fame_per_level_line ?? 0, nDados: nH + (mud.source_dice ?? 2), mapa: {}, tiles: {}, fonte: [], citiesReveladas: 0, citiesConquistadas: 0, coreRevelado: false, anunciado: null, forma: par.shape, niveis: par.city_levels ?? [], cityFechada: mud.city === 'locked', elite: mud.elite_units !== 'never', fameExplorar: mud.explore_fame ?? 0, rounds: par.rounds, nUnits: nH + (mud.unit_offer ?? 2), ofertaUnits: [], skillsComuns: [], muros: [],
      custos: Object.fromEntries(this.dados.cartas.filter(c => c.grupo === 'Terrenos').map(c => [c.key.slice(8), c.estrutura.move_cost])), pilhas: {}, descartadas: {} };
    for (const c of ['green', 'red', 'gray', 'violet', 'brown', 'white']) { J.descartadas[c] = []; J.pilhas[c] = this.embaralha(grupo('Inimigos').filter(x => x.estrutura.color === c).flatMap(x => Array(x.estrutura.count).fill(x.key))); }
    J.campo = X.includes('acampamento') && !['the_gauntlet', 'golden_grail', 'chaos_rift', 'crusader_temple'].includes(this.config.cenario) && !comVolkare && !tez && !apo && mud.city !== 'locked' && mud.city !== 'friendly' ? { dado: null } : null; if (J.campo) J.todasFichas = Object.fromEntries(Object.entries(J.pilhas).map(([c, l]) => [c, [...l]]));
    if (comVolkare) { J.volk = null; J.niveisN = par.core_city; J.todasFichas = Object.fromEntries(Object.entries(J.pilhas).map(([c, l]) => [c, [...l]])); }
    J.ruinas = this.embaralha(grupo('Ruin tokens').map(c => c.key));
    J.baralhoSpells = this.embaralha(tipo('spell').filter(x => disputa || !(this.def(x).number >= 109 && this.def(x).number <= 112))); J.baralhoAcoes = this.embaralha(tipo('advanced_action')); J.baralhoArtefatos = this.embaralha(tipo('artifact'));
    const us = tipo('unit').flatMap(x => Array(COPIAS[x] ?? 2).fill(x)); J.baralhoUnits = { regular: this.embaralha(us.filter(x => this.def(x).level < 3)), elite: this.embaralha(us.filter(x => this.def(x).level >= 3)) };
    J.ofertaSpells = J.baralhoSpells.splice(0, 3); J.ofertaAcoes = J.baralhoAcoes.splice(0, 3);
    /* os cenários do Volkare pedem mais tiles do que o jogo base tem */ const tl = g => (comVolkare ? [...new Set([...grupo('Tiles de mapa'), ...this.dados.cartas.filter(c => c.grupo === 'Tiles de mapa' && c.conjunto === 'The Lost Legion')])] : grupo('Tiles de mapa')).filter(c => c.estrutura.group === g && c.estrutura.spaces).sort((a, b) => a.estrutura.number - b.estrutura.number).map(c => c.key), ordenado = cen.tiles?.some(t => t.rule === 'sorted_by_number') && !X.includes('tiles') && !X.includes('dragao');
    if (tez) this.preparaTezla(par); if (fa) { J.todasFichas = Object.fromEntries(Object.entries(J.pilhas).map(([c, l]) => [c, [...l]])); this.preparaFas(par, X); } if (apo) this.preparaApoc(par); J.pvp = disputa && (COM_DUELO.includes(this.config.cenario) || XV.includes('duelo')); if (XV.includes('emboscada')) J.emboscada = true; if (XV.includes('perseguicao')) J.perseguicao = true; if (qc && mud.city === 'friendly') J.amigas = true; const ba = BASE.includes(this.config.cenario); if (ba) this.preparaBase();
    let verdes = ordenado ? tl('countryside') : this.embaralha(tl('countryside')), cid = this.embaralha([...tl('core_city'), ...(J.campo ? ['tile:core-v'] : [])]); let sem = this.embaralha(tl('core_non_city'));
    if (tez) ({ verdes, cid } = this.tilesTezla(par, verdes, cid)); if (apo) ({ verdes, cid, sem } = this.tilesApoc(par, verdes, cid, sem)); if (ba) ({ verdes, cid, sem } = this.tilesBase(par, verdes, cid, sem));
    if (qc || (XV.includes('quests') && !ordenado && !tez && !apo && !comVolkare && !fa)) { // uma village à vista desde o começo
      const n = verdes.findIndex(x => Object.values(this.def(x).spaces).some(s => s.site === 'village')); if (n >= (this.config.cenario === 'for_the_council' ? 1 : J.forma.startsWith('open') ? 3 : 2)) verdes.unshift(verdes.splice(n, 1)[0]); }
    J.baralhoTiles = [...verdes.slice(0, par.countryside), ...this.embaralha([...cid.slice(0, par.core_city), ...sem.slice(0, par.core_non_city)])]; J.reserva = [...this.embaralha(verdes.slice(par.countryside)), ...sem.slice(par.core_non_city)]; if (fa) this.tilesFas(par, verdes, cid, sem);
    const baralho = d => Object.entries(d.deck).flatMap(([x, n]) => Array(n).fill(x)), skills = n => this.embaralha(tipo('skill').filter(x => this.def(x).hero === n && this.def(x).version !== (disputa ? 'cooperative' : 'competitive')));
    const zero = () => ({ red: 0, blue: 0, white: 0, green: 0 }); J.dummy = null; J.skillsDummy = [];
    if (!disputa) { const hd = this.def(`heroi:${this.embaralha((X.length || comVolkare || tez || apo || qc || nH > 3 ? HEROIS : HEROIS.slice(0, 4)).filter(x => !hs.includes(x)))[0]}`); J.dummy = { heroi: hd.name, deck: this.embaralha(baralho(hd)), descarte: [], cristais: zero() }; for (const c of hd.dummy_crystals) J.dummy.cristais[c]++; if (nH === 1) J.skillsDummy = skills(hd.name); }
    const doVolkare = comVolkare ? J.dummy.deck : null; if (comVolkare) J.dummy = null;
    J.herois = hs.map(x => this.def(`heroi:${x}`)).map(h => ({ nome: h.name, pos: '0,0', mao: [], deck: this.embaralha(baralho(h)).map(x => this.nova(x)), descarte: [], jogo: [], deLado: [], guardadas: [], units: [], skills: [], pilhaSkills: skills(h.name), cristais: zero(), manas: { ...zero(), gold: 0, black: 0 }, fame: mud.start_fame ?? 0, nivelFame: 0, reputation: mud.start_reputation ?? 0, tatica: null, porTurno: [], proximo: [], turnos: 0, ordemVirada: false, faccao: [], maoProxima: 0 }));
    const H = this.H = J.herois[0]; J.ordem = J.herois.map((_, i) => i); if (this.varios) this.embaralha(J.ordem); const reta = J.forma === 'predefined' && !ba, aberto = reta || this.config.cenario === CQ || J.forma.startsWith('open');
    this.T = this.novoTurno(); J.noite = !!J.fa?.noite; if (J.qt) this.mapaQuatro(verdes, cid, sem, doVolkare); else if (comVolkare) this.preparaVolkare(cen, blitz, { verdes: verdes.slice(0, par.countryside), cid: cid.slice(0, par.core_city), sem: sem.slice(0, par.core_non_city), reserva: J.reserva }, doVolkare); else if (J.ap?.cen === 'fury_of_the_dragon') this.mapaFuria(verdes, cid, sem); else if (J.ap?.cen === 'against_the_horsemen') this.mapaCavaleiros(verdes.slice(0, par.countryside), cid, sem); else { this.poeTile(`tile:starting-${aberto ? 'b' : 'a'}`, 0, 0); for (const [a, b] of reta ? [[1, 0]] : aberto ? [[0, 1], [1, 0], [1, -1]] : [[1, 0], [0, 1]]) this.poeTile(J.baralhoTiles.shift(), a, b); } if (ba) this.mapaBase(); J.taticas = tipo('tactic'); if (ba) { this.H = J.herois[J.ordem[0]]; yield* this.poeSegredos(); this.H = H; }
    if (this.config.cenario === 'lost_relic' || (XV.includes('nivel3') && !J.fa?.noite)) yield* this.comecaNoLevel3(); else if (J.fa?.noite) yield* this.comecaNoLevel3(6); if (fa) yield* this.prontoFas();
    if (this.config.treino) for (const H of J.herois) { // herói já forte, com um pouco de tudo: serve para testes
      const pega = (l, n) => this.embaralha([...l]).slice(0, n); for (const x of [...pega(tipo('spell'), 5), ...pega(tipo('artifact'), 5), ...pega(tipo('advanced_action'), 5)]) H.deck.push(this.nova(x)); this.embaralha(H.deck);
      H.units = pega(tipo('unit'), 3).map(x => ({ ...this.nova(x), gasta: false, feridas: 0 })); H.skills = pega(tipo('skill').filter(x => this.def(x).version !== 'competitive'), 4).map(key => ({ key, virada: false, usada: false })); for (const c of BASICAS) H.cristais[c] = 3; H.fame = H.nivelFame = 48;
      if (X.length) { H.faccao = pega(Object.values(FACCOES).flat(), 8); H.skills = pega(tipo('skill').filter(x => this.def(x).version !== (disputa ? 'cooperative' : 'competitive')), 8).map(key => ({ key, virada: false, usada: false, ...(key === 'master_of_chaos' ? { cor: 'blue' } : {}) })); H.deck.push(...pega(['stout_resolve', 'shapeshift', 'one_with_the_land', 'druidic_paths', 'savage_harvesting', 'ruthless_coercion', 'tirelessness', 'swift_reflexes'].filter(x => /action/.test(this.def(x).type)), 5).map(x => this.nova(x))); this.embaralha(H.deck); for (const u of H.units) if (u.key === 'magic_familiars') u.marca = 'red'; }
    }
    if (J.ap) yield* this.preparoApoc(); if (qc || XV.includes('quests')) this.preparaQuests(); if (XV.includes('quests_fas')) this.preparaQf();
    while (J.round < J.rounds) { if (yield* this.rodada()) break; } if (J.volk && !J.volk.derrotado) J.perdeu ??= tx('o último Round acabou com Volkare em jogo'); this.H = H; this.termina(); return this.fim;
  }
  *rodada() {
    const J = this.J, solo = !this.varios; this.fechando = false; this.trava(tx('começou outro Round')); J.round++; J.noite = (J.round % 2 === 0) !== !!J.fa?.noite; J.anunciado = null; this.diz(tx`— Round ${J.round} (${J.noite ? tx('noite') : tx('dia')}) —`, true);
    for (const p in J.mapa) if (J.mapa[p].ruina && !J.noite) J.mapa[p].ruina.visivel = true;
    if (J.round > 1) {
      const a = J.ofertaAcoes.pop(); if (a) { (J.dummy ? J.dummy.deck : J.baralhoAcoes).push(a); if (J.baralhoAcoes.length) J.ofertaAcoes.unshift(J.baralhoAcoes.shift()); }
      const s = J.ofertaSpells.pop(); if (s) { if (J.dummy) J.dummy.cristais[this.def(s).color[0]]++; J.baralhoSpells.push(s); J.ofertaSpells.unshift(J.baralhoSpells.shift()); }
      if (J.dummy) { J.dummy.deck.push(...J.dummy.descarte.splice(0)); this.embaralha(J.dummy.deck); }
      if (J.q) this.rodaQuests();
      for (const H of J.herois) {
        this.H = H; const ficam = J.qf ? H.mao.filter(x => ehQf(x.key) && (x.fica || x.passo)) : []; H.mao = H.mao.filter(x => !ficam.includes(x)); H.deck.push(...['mao', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => H[z].splice(0)));
        for (const u of H.units) { u.gasta = false; if (u.banner) u.banner.virado = false; } for (const x of H.skills) { x.virada = false; x.usada = false; x.devolver = null; x.centro = false; } H.porTurno = []; H.proximo = []; H.ordemVirada = false; if (H.viradas) H.viradas = 0; H.maldicao = null; H.mao.push(...ficam);
        for (const u of H.units) if (u.banner && (yield* this.escolhe(tx`${this.nome(u.banner)} continua em ${this.nomeUnit(u)}?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não: volta para o baralho'), v: 0 }])).v === 0) { H.deck.push(u.banner); u.banner = null; } this.embaralha(H.deck);
      }
    }
    for (const H of J.herois) H.dadoTomado = H.dadoGuardado = null; J.fonte = Array.from({ length: J.nDados }, () => this.dadoNovo()); for (;;) { const r = J.fonte.filter(d => !BASICAS.includes(d.cor)); if (r.length * 2 <= J.fonte.length) break; for (const d of r) this.rola(d); }
    // No começo do Round o Hand limit também conta keep e city vizinhos; o solo antigo (sem config.v) ficou como era.
    if (J.ba) this.eliteBase(); if (J.ap) this.eliteApoc(); this.renovaUnits(); if (J.qf) yield* this.agenteQf(); for (const H of J.herois) { this.H = H; const extra = this.config.v ? this.T : null; this.compra(extra ? (this.T = this.novoTurno(), this.T.maoExtra = H.maoProxima, H.maoProxima = 0, this.limiteMao() - H.mao.length) : this.nv.hand_limit); H.tatica = null; }
    for (const H of J.herois) { this.H = H; this.T = this.novoTurno(); yield* this.unitsNoRound(); if (H.nome === 'Ymirgh' || H.skills.some(s => s.runa !== undefined || s.key === 'mithril_armour')) yield* this.roundFas(); }
    if (J.ba) { this.roundBase(); if (J.ba.fim) return true; yield* this.cristaisDasMinas(); } if (J.qt) yield* this.ordensDoRound(); yield* this.escolheTactics(); if (J.ap) yield* this.comecoApoc();
    const num = e => this.def(e === 'dummy' ? (J.dummy ?? J.volk).tatica : J.herois[e].tatica.key).number, ordem = [...[...J.herois.keys()].filter(i => !J.herois[i].fora), ...(J.dummy || J.volk ? ['dummy'] : [])].sort((a, b) => num(a) - num(b)); J.ordem = ordem.filter(e => e !== 'dummy'); if (J.ap?.dragao) ordem.push('apoc');
    // Fim do Round: quem anuncia não joga mais, e os outros têm 1 turno. Objetivo cumprido: todos têm mais 1 turno.
    J.finais = null; const pulaDummy = this.config.cenario !== 'first_reconnaissance';
    for (let i = 0; ; i = (i + 1) % ordem.length) {
      const e = ordem[i], id = e === 'dummy' || e === 'apoc' ? e : `h${e}`; if (J.anunciado === id) break;
      if (e === 'apoc') { if (!J.finais && !J.anunciado) { yield* this.turnoApoc(); if (J.ap.cen === 'fury_of_the_dragon' && this.acabou()) { J.finais = new Set([...J.herois.keys()]); this.diz(tx('Objetivo cumprido: último turno'), true); } } continue; }
      if (e === 'dummy' && J.volk) { if (!J.finais && !J.anunciado) { yield* (J.qt ? this.turnoQuatro() : this.turnoVolkare()); if (J.perdeu || (J.qt && J.volk.derrotado)) return true; if (J.volk.derrotado) J.finais = new Set([...J.herois.keys()].filter(i => !J.herois[i].fora)); } continue; }
      if (J.herois[e]?.fora) continue; if (e === 'dummy') { if (!(J.finais && pulaDummy)) this.turnoDummy(); continue; }
      const H = this.H = J.herois[e]; this.T = this.novoTurno();
      if (H.ordemVirada) { if (H.viradas > 0) H.viradas--; else H.ordemVirada = false; this.diz(H.viradaPor === 'duelo' ? tx('Perde este turno: já o usou na defesa completa') : tx('Perde este turno: já lutou no assalto conjunto')); H.viradaPor = null; } else if (J.qf && H.qx.ampulheta) yield* this.pulaQf(); else { if (!solo) this.diz(tx`começa o turno`); yield* this.turno(); }
      if ((J.fa && this.acabaJa()) || J.ba?.fim) return true;
      if (J.finais) { J.finais.delete(e); if (!J.finais.size) return true; } else if (this.acabou() && !J.anunciado) { J.finais = new Set([...J.herois.keys()].filter(i => !J.herois[i].fora)); this.diz(tx('Objetivo cumprido: último turno'), true); }
      if (this.acabou() && solo && J.anunciado) return true;
    }
    this.fechando = true; // o Round já acabou: avisoFim não tem o que dizer
    if (J.coop && !J.volk && !J.tz && !J.fa?.semDescarte && !['apocalypse_is_here', 'fury_of_the_dragon'].includes(J.ap?.cen) && J.rounds - J.round >= 2 && !this.acabou()) { this.H = J.herois[J.ordem[0]]; const x = (yield* this.escolhe(tx('Escolham uma Tactic usada neste Round para sair do jogo'), J.herois.map(h => ({ texto: this.nm(h.tatica.key), carta: h.tatica.key, v: h.tatica.key })))).v; J.taticas = J.taticas.filter(t => t !== x); this.diz(tx`${this.nm(x)} saiu do jogo`, true); }
    if (J.ap) yield* this.fimDoRoundApoc(); return this.acabou() || !!(J.ap && J.perdeu);
  }
  *escolheTactics() {
    const J = this.J, disp = J.taticas.filter(x => this.def(x).period === (J.noite ? 'night' : 'day')).sort((a, b) => this.def(a).number - this.def(b).number), ops = l => l.map(x => ({ texto: `${this.def(x).number}. ${this.nm(x)}`, detalhe: this.texto(x, 0, this.def(x).modes[0]), carta: x, v: x }));
    const pega = function* (t) { for (const m of this.def(t).modes) yield* this.fazer(m.effects.filter(e => e.event === 'on_take_tactic'), { evento: 'on_take_tactic', tatica: t }); };
    if (J.fa?.cen === 'ultimate_conquest') return yield* this.tacticsUltimate(disp, ops, pega);
    if (!this.varios) {
      const H = this.H, t = (yield* this.escolhe(tx('Escolha a sua Tactic'), ops(disp))).v, td = disp.filter(x => x !== t)[this.sorteia(disp.length - 1)]; this.trava(); if (!J.qt) J.taticas = J.taticas.filter(x => x !== t && (x !== td || J.volk || J.fa?.cen === 'the_gauntlet')); H.tatica = { key: t, virada: false }; (J.dummy ?? J.volk).tatica = td; this.diz(J.volk ? tx`Tactics: você, ${this.nm(t)}; Volkare, ${this.nm(td)}` : tx`Tactics: você, ${this.nm(t)}; Dummy, ${this.nm(td)}`); yield* pega.call(this, t); return;
    }
    if (J.dummy) { J.dummy.tatica = disp.splice(this.sorteia(disp.length), 1)[0]; this.diz(tx`Dummy ficou com a Tactic ${this.nm(J.dummy.tatica)}`, true); }
    // Menos Fame escolhe primeiro; no empate, quem está mais embaixo na ordem do Round.
    for (const e of [...J.ordem].filter(e => !J.herois[e].fora).reverse().sort((a, b) => J.herois[a].fame - J.herois[b].fame)) { this.H = J.herois[e]; this.T = this.novoTurno(); const t = (yield* this.escolhe(tx('Escolha a sua Tactic'), ops(disp))).v; disp.splice(disp.indexOf(t), 1); this.H.tatica = { key: t, virada: false }; this.diz(tx`Tactic: ${this.nm(t)}`); yield* pega.call(this, t); }
    if (J.volk) { J.volk.tatica = disp[this.sorteia(disp.length)]; this.diz(tx`Volkare ficou com a Tactic ${this.nm(J.volk.tatica)}`, true); }
  }
  acabou() { return this.J.ba ? this.basePronto() : this.J.fa ? this.fasPronto() : QUESTS_CEN.includes(this.config.cenario) ? false : this.J.ap ? this.apocPronto() : this.J.tz ? this.tezlaPronto() : this.J.volk ? this.J.volk.derrotado : this.J.cityFechada ? this.J.citiesReveladas > 0 : this.J.niveis.length > 0 && this.J.citiesConquistadas >= this.J.niveis.length; }
  /** Pontos de Achievements de um herói, sem os títulos. */
  feitos(H) { const F = this.feitosComuns(H); return this.J.ba ? this.feitosBase(H, F) : F; }
  feitosComuns(H) {
    const J = this.J, eu = J.herois.indexOf(H), todas = ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => H[z]).concat(H.units.map(u => u.banner).filter(Boolean)), n = t => todas.filter(x => this.def(x.key).type === t).length, esc = l => Object.values(J.mapa).filter(h => h.escudo && h.dono === eu && l.includes(h.local ?? h.destruido)).length + (l === AVENTURA ? Object.values(J.mapa).filter(h => h.marcas && Object.values(h.marcas).includes(eu)).length : 0);
    return [[tx('Greatest Knowledge'), 2 * n('spell') + n('advanced_action')], [tx('Greatest Loot'), 2 * n('artifact') + Math.floor(soma(Object.values(H.cristais)) / 2)], [tx('Greatest Leader'), soma(H.units.map(u => u.feridas ? Math.floor(this.def(u.key).level / 2) : this.def(u.key).level))], [tx('Greatest Conqueror'), 2 * esc(['keep', 'mage_tower', 'monastery']) + Object.values(J.mapa).filter(h => h.perseguido === eu).length], [tx('Greatest Adventurer'), 2 * esc(AVENTURA)], [tx('Greatest Beating'), -2 * n('wound')], ...(J.q ? [[tx('Greatest Quester'), H.qp]] : [])];
  }
  termina() {
    this.trava(tx('a partida terminou')); if (this.J.ap) this.antesDosPontos(); for (const H of this.J.herois) if (this.vendaveis(H).length) { const n = this.vendaveis(H).length; H.fame += n; this.diz(tx`${H.nome}: Fame +${n} pelas fichas de facção que sobraram`, true); }
    if (this.config.cenario === 'for_the_council') return this.terminaConselho(); if (COM_DUELO.includes(this.config.cenario)) return this.terminaBase();
    const J = this.J, hs = J.herois, tudo = this.acabou(), s = J.fa ? this.regraPontos() : this.def(`cenario:${this.config.cenario}`).sections.find(x => x.when === 'scoring')?.effects ?? [], F = hs.map(h => this.feitos(h)), cities = Object.values(J.mapa).filter(h => (h.local === 'city' || h.campo) && h.escudo);
    if (J.disputa) {
      const cid = s.some(e => e.per === 'city_led'); if (cid) F.forEach((f, i) => f.push([tx('Greatest City Conqueror'), soma(cities.map(h => this.lider(h) === i ? 7 : h.fichas.includes(i) ? 4 : 0))]));
      const placar = hs.map((h, i) => ({ heroi: i, nome: h.nome, pontos: [[tx('Fame'), h.fame], ...F[i]] }));
      F[0].forEach(([titulo], k) => { const v = F.map(f => Math.abs(f[k][1])), m = Math.max(...v), g = v.flatMap((x, i) => x === m ? [i] : []); if (!m) return; const neg = titulo === tx('Greatest Beating'), city = titulo === tx('Greatest City Conqueror') || (!!J.ba && TITULOS_BASE().includes(titulo)), b = g.length > 1 ? (city ? 2 : 1) : city ? 5 : 3; for (const i of g) placar[i].pontos.push([tx`Título: ${titulo}${g.length > 1 ? tx(' (empate)') : ''}`, neg ? -b : b]); });
      if (J.tz) this.premiaTezla(placar); if (J.ap) this.premiaApoc(placar); for (const x of placar) x.total = soma(x.pontos.map(p => p[1])); const m = Math.max(...placar.map(x => x.total)); this.fim = { placar, vencedores: placar.filter(x => x.total === m).map(x => x.heroi), vitoria: tudo };
      this.diz(tx`Fim: ${placar.map(x => `${x.nome} ${x.total}`).join(', ')}`, true); return;
    }
    // Solo e cooperativo: uma pontuação só. No cooperativo vale o menor Fame e, em cada categoria, o melhor resultado (no Beating, a maior perda).
    const p = [[tx('Fame'), Math.min(...hs.map(h => h.fame))], ...F[0].map(([t], k) => [t, (t === tx('Greatest Beating') ? Math.min : Math.max)(...F.map(f => f[k][1]))])]; if (J.volk) p.push(...this.pontosVolkare()); if (J.tz) p.push(...this.pontosTezla()); if (J.ap) p.push(...this.pontosApoc()); if (J.fa) p.push(...this.pontosFas()); for (const e of J.volk ? [] : (J.tz && !J.fa) || J.ap ? this.pontosComuns() : s) {
      if (e.do === 'score_per') p.push([{ city_conquered: tx('Cities conquistadas'), round_early: tx('Rounds adiantados'), dummy_card: tx('Cartas do Dummy') }[e.per], e.points * { city_conquered: J.citiesConquistadas, round_early: tudo ? J.rounds - J.round : 0, dummy_card: tudo ? J.dummy.deck.length : 0 }[e.per]]);
      if (e.do === 'score_if') p.push([{ all_cities: tx('Todas as cities'), round_not_announced: tx('Fim do Round não anunciado'), every_player_leads: tx('Cada jogador lidera uma city') }[e.if], (e.if === 'every_player_leads' ? hs.every((_, i) => cities.some(h => this.lider(h) === i)) : tudo && (e.if === 'all_cities' || !J.anunciado)) ? e.points : 0]);
    }
    this.fim = { pontos: p, total: soma(p.map(x => x[1])), vitoria: tudo, ...(J.perdeu ? { motivo: J.perdeu } : {}) }; this.diz(tx`Fim: ${this.fim.total} pontos`, true);
  }
}
Object.assign(Partida.prototype, METODOS, METODOS_VOLKARE, METODOS_TEZLA, METODOS_APOC, METODOS_QUEST, METODOS_FAS, METODOS_QF, METODOS_BASE, METODOS_DUELO, METODOS_QUATRO);
