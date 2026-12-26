// Interpretador dos efeitos: um caso por verbo ("do") do vocabulário do catálogo.
import { distancia, vizinhos } from './mapa.js?v=45';
import { idioma, tabela, tx } from '../idioma.js?v=45';
export const BASICAS = ['red', 'blue', 'white', 'green'];
const CORES = { red: 'vermelha', blue: 'azul', white: 'branca', green: 'verde', gold: 'dourada', black: 'preta' };
export const COR = tabela(CORES);
export const COR_M = tabela({ ...CORES, red: 'vermelho', white: 'branco', gold: 'dourado', black: 'preto' });
const ELEM = tabela({ physical: '', fire: ' de Fogo', ice: ' de Gelo', cold_fire: ' de Fogo Frio', psychic: ' Psíquico' });
const TIPO = tabela({ block: 'Bloqueio', melee: 'Ataque', ranged: 'Ataque à Distância', siege: 'Ataque de Cerco' });
/** “Ataque de Fogo à Distância”, “Ranged Fire Attack”… com o valor junto, se houver. */
export function golpe(tipo, elemento, n) {
  const e = ELEM[elemento], v = n === undefined ? '' : ` ${n}`, i = idioma(); if (!i) return tipo === 'melee' && n !== undefined ? `Ataque${v}${e}` : `${TIPO[tipo]}${e}${v}`;
  if (i === 'en') return `${{ ranged: 'Ranged ', siege: 'Siege ' }[tipo] ?? ''}${e}${tipo === 'block' ? 'Block' : 'Attack'}${v}`;
  return `${tipo === 'block' ? 'Bloqueio' : 'Ataque'}${e}${{ ranged: ' à Distância', siege: ' de Cerco' }[tipo] ?? ''}${v}`;
}
const OPOSTA = { red: 'blue', blue: 'red', green: 'white', white: 'green', gold: 'black', black: 'gold' };

/** Nomes dos verbos que o motor sabe executar; o teste de cobertura compara com os que as cartas usam. */
export const FEITOS = {
  *attack(e, c) {
    let kind = e.kind; if (this.T.fantasma && kind === 'melee' && c?.carta) { kind = 'ranged'; this.T.fantasma = false; }
    const p = { kind, element: e.element, value: this.soma('attack', this.valor(e.amount, c), c, e), c }; this.T.ataque.push(p); if (c) c.ult = p; this.marcaAtaque(c);
  },
  *block(e, c) { const v = this.valor(e.amount, c); this.T.bloqueio.push({ element: e.element, value: typeof v === 'function' ? a => this.bonusDe('block', c) + v(a) : this.soma('block', v, c, e), dobra: e.double_against, c }); if (c) c.ult = this.T.bloqueio.at(-1); this.marcaAtaque(c); },
  *move(e, c) { this.T.move += this.soma('move', this.valor(e.amount, c), c, e); if (c) c.ult = 'move'; },
  *influence(e, c) { this.T.influence += this.soma('influence', this.valor(e.amount, c), c, e); if (c) c.ult = 'influence'; },
  *heal(e, c) { if (!this.C) yield* this.curar(this.valor(e.amount, c)); },
  *draw_cards(e, c) { this.compra(this.valor(e.amount, c)); if (e.amount?.per === 'wound_healed_from_hand') this.T.reacoes.push({ e: { event: 'wound_healed_from_hand', effects: [{ do: 'draw_cards', amount: e.amount.each }] }, c, n: 0 }); },
  *gain_fame(e, c) { if (e.amount?.per === 'enemy_defeated_by_this_attack') this.T.porDerrota.push({ e, c }); else if (e.amount?.window === 'this_phase') this.T.nestaFase.push({ e, c }); else if (e.amount?.window === 'this_turn') this.T.depois.push({ e, c }); else this.fama(this.valor(e.amount, c)); },
  *change_reputation(e, c) { if (e.amount?.per === 'enemy_defeated_by_this_attack') this.T.porDerrota.push({ e, c }); else if (e.amount?.window === 'this_turn') this.T.depois.push({ e, c }); else this.reputacao(this.valor(e.amount, c)); },
  *take_wound(e) { if (e.to === 'hand_or_discard_pile' && (yield* this.escolhe(tx('Pôr o Wound onde?'), [{ texto: tx('Na mão'), v: 1 }, { texto: tx('No descarte'), v: 0 }])).v) yield* this.ferir(1); else if (e.to === 'hand' || !e.to) yield* this.ferir(1); else this.H.descarte.push(this.ferida()); },
  *choose_one(e, c) {
    const uteis = e.options.filter(o => this.util(o, c)), l = uteis.length ? uteis : e.options;
    yield* this.fazer((yield* this.escolhe(tx('Escolha um efeito'), l.map(o => ({ texto: this.frase(o, c), v: o })))).v, c);
  },
  *by_time(e, c) { yield* this.fazer(this.noite ? e.night : e.day, c); },
  *if(e, c) {
    const T = this.T; switch (e.condition) { // condições que só se resolvem depois
      case 'end_turn_in_hills': case 'end_turn_in_mountains': T.fimSe.push({ e, c }); return; case 'this_attack_defeated_enemy': T.porDerrota.push({ e: { ...e, do: 'if' }, c }); return;
      case 'defeat_that_enemy_alone': if (c.alvo) c.alvo.duelo = 1; return; case 'recruited_this_turn': yield* this.fazer(e.effects, c); return;
      case 'played_as_action': if (!this.C && !T.agiu && !T.conjunto && (yield* this.escolhe(tx('Jogar como a ação do turno?'), [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) { T.agiu = true; T.podeMover = false; T.move = 0; yield* this.fazer(e.effects, c); } return;
      case 'no_unit_recruited': if (!T.recrutouPagando) T.semRecrutar = true;
    }
    yield* this.fazer((this.condicao(e.condition, c) ? e.effects : e.otherwise) ?? [], c);
  },
  *by_color(e, c) {
    if (e.of === 'source_die') { const l = BASICAS.filter(x => this.J.fonte.some(d => d.cor === x) && this.util(e.cases[x], c)); if (l.length) yield* this.fazer(e.cases[yield* this.escolheCor(tx('Qual cor da Source?'), l)], c); return; }
    if (Array.isArray(c.cor) && c.cor.length > 1 && this.novo) c = { ...c, cor: yield* this.escolheCor(tx('A carta conta como qual cor?'), c.cor) }; yield* this.fazer(e.cases[c.cor] ?? [], c);
  },
  *nothing() {},
  *in_phase(e, c) { this.T.naFase.push({ fase: e.phase, efeitos: e.effects, c }); },
  *gain_crystal(e, c) { for (let n = this.valor(e.amount, c); n > 0; n--) for (const cor of yield* this.corDe(e.color, c)) this.cristal(cor); },
  *gain_mana_token(e, c) {
    let cores = e.color_choice; const n = this.valor(e.amount, c);
    if (cores === 'chosen') cores = [c.cor]; if (cores === 'claimed_die' && !this.H.dadoTomado) return; if (cores === 'claimed_die') cores = [this.H.dadoTomado.cor];
    if (cores === 'each_basic') { for (const x of BASICAS) this.H.manas[x] += n; return; }
    let cor = null;
    for (let i = 0; i < n; i++) { if (!cor || e.each_may_differ) cor = yield* this.escolheCor(tx('Qual mana você ganha?'), cores); this.H.manas[cor]++; }
  },
  *pay_mana_then(e, c) {
    const da = e.colors.filter(x => this.podePagar([x]));
    if (!da.length) return;
    const ops = da.map(x => ({ texto: tx`Pagar mana ${COR_M[x]}`, v: x })); if (e.optional) ops.push({ texto: tx('Não pagar'), v: null });
    const cor = (yield* this.escolhe(tx('Pagar 1 mana?'), ops)).v; if (!cor) return;
    yield* this.pagar([cor]); yield* this.fazer(e.effects, { ...c, cor });
  },
  *pay_all_mana_then(e, c) { if (this.podePagar(e.colors)) { yield* this.pagar(e.colors); yield* this.fazer(e.effects, c); } },
  *discard_then(e, c) { yield* this.largar(e, c, 'descartar'); },
  *throw_away_then(e, c) { yield* this.largar(e, c, 'jogar fora'); },
  *discard(e, c) { yield* this.largar({ ...e, effects: [] }, c, 'descartar'); },
  *throw_away_wounds(e, c) {
    if (e.scope === 'received_this_turn') { for (const id of this.T.feridas) for (const z of ['mao', 'descarte']) this.tira(z, id); return; }
    if (e.scope === 'discard_pile_one') { const w = this.H.descarte.find(x => x.key === 'wound'); if (w) this.tira('descarte', w.id); return; }
    const n = e.scope === 'hand_up_to_two' ? 2 : e.scope === 'hand_one' ? 1 : Infinity; let i = 0;
    for (; i < n; i++) { const w = this.H.mao.find(x => x.key === 'wound'); if (!w) break; this.tira('mao', w.id); if (c) c.feridasFora = i + 1; }
  },
  *gain_card(e, c) {
    const spell = e.from === 'spell_offer', of = spell ? this.J.ofertaSpells : this.J.ofertaAcoes;
    const cor = e.color === 'any' ? null : [].concat(c.cor), l = of.filter(x => !cor || this.def(x).color.some(y => cor.includes(y)));
    if (!l.length) return; const x = (yield* this.escolhe(tx('Pegue uma carta da oferta'), l.map(x => ({ texto: this.nm(x), carta: x, faz: this.ficar(x), v: x })))).v;
    this.tiraOferta(spell ? 'spell' : 'acao', x); this.H[{ hand: 'mao', discard_pile: 'descarte' }[e.to]].push(this.nova(x)); this.trava();
  },
  *extra_source_dice(e) {
    this.T.dados += e.count;
    if (e.wild_dice) this.T.curinga.push({ de: e.wild_dice, para: e.wild_colors, usos: e.wild_scope === 'all_dice' ? Infinity : 1 });
  },
  *set_source_dice(e) {
    for (let n = 0; n < e.dice; n++) {
      const l = this.J.fonte.filter(d => !d.usado); if (!l.length) return;
      const d = (yield* this.escolhe(tx('Pegue um dado da Source'), l.map(d => ({ texto: tx`Dado ${COR_M[d.cor]}`, v: d })))).v;
      d.cor = yield* this.escolheCor(tx('Vire o dado para qual cor?'), e.colors); d.usado = 'fixo'; this.H.manas[d.cor] += e.tokens_per_die;
    }
  },
  *reroll_source() { for (const d of this.J.fonte) if (!d.usado) this.rola(d); this.trava(); },
  *reroll_source_dice(e) {
    for (let n = 0; n < e.max; n++) {
      let l = this.J.fonte.filter(d => !d.usado && !d.rolado); if (e.gold_first && l.some(d => d.cor === 'gold')) l = l.filter(d => d.cor === 'gold');
      const d = (yield* this.escolhe(tx('Rolar de novo um dado da Source?'), [...l.map(d => ({ texto: tx`Dado ${COR_M[d.cor]}`, v: d })), { texto: tx('Nenhum'), v: null }])).v;
      if (!d) break; this.rola(d); d.rolado = true; this.trava();
    }
    for (const d of this.J.fonte) delete d.rolado;
  },
  *crystal_from_source_die() {
    const l = this.J.fonte.filter(d => !d.usado && BASICAS.includes(d.cor)); if (!l.length) return;
    const d = (yield* this.escolhe(tx('Pegue um dado: você ganha um cristal da cor dele'), l.map(d => ({ texto: tx`Dado ${COR_M[d.cor]}`, v: d })))).v; d.usado = true; this.cristal(d.cor);
  },
  *store_source_die(e) { yield* FEITOS.claim_source_die.call(this, e, null, 'dadoGuardado'); },
  *claim_source_die(e, c, onde = 'dadoTomado') {
    const l = this.J.fonte.filter(d => !d.usado && e.colors.includes(d.cor)); if (!l.length || this.H[onde]) return;
    const d = (yield* this.escolhe(tx('Tome um dado da Source'), l.map(d => ({ texto: tx`Dado ${COR_M[d.cor]}`, v: d })))).v; this.J.fonte.splice(this.J.fonte.indexOf(d), 1); this.H[onde] = d;
  },
  *endless_mana(e) { this.T.infinita.push(...e.colors); },
  *mana_usable(e) { this.T.utilizavel.push(e.color); },
  *opposite_mana() {
    const l = this.fontes().filter(f => f.tipo !== 'infinita' && !f.curinga);
    if (!l.length) return; const f = (yield* this.escolhe(tx('Qual mana vira a cor oposta?'), l.map(f => ({ texto: `${this.nomeFonte(f)} → ${COR_M[OPOSTA[f.cor]]}`, v: f })))).v;
    this.gasta(f); const cor = OPOSTA[f.cor]; this.H.manas[cor]++; if (['gold', 'black'].includes(cor)) this.T.utilizavel.push(cor);
  },
  *choose_color(e, c) { const cor = yield* this.escolheCor(tx('Escolha uma cor'), e.colors); yield* this.fazer(e.effects, { ...c, cor }); },
  *throw_away_that_wound() { for (const z of ['mao', 'descarte']) this.tira(z, this.T.feridas.at(-1)); },
  *spend_attached_unit(e, c) { c.unit.gasta = true; },
  *move_cost(e, c) {
    if (e.terrains === 'one_space') { this.T.umEspaco.push(e); return; }
    if (e.terrains === 'one_terrain_type') { const l = ['plains', 'hills', 'forest', 'wasteland', 'desert', 'swamp'].filter(t => (this.J.custos[t]?.[this.J.noite ? 'night' : 'day'] ?? 0) > e.minimum), t = (yield* this.escolhe(tx('Desconto em qual terreno?'), l.map(t => ({ texto: this.nm(`terreno:${t}`), v: t })))).v; this.T.custos.push({ ...e, terrains: [t] }); return; }
    this.T.custos.push(e);
  },
  *allow_terrain(e) { this.T.permitido[e.terrain] = Math.min(e.cost, this.T.permitido[e.terrain] ?? 9); if (e.safe) this.T.seguros.push(e.terrain); },
  *extended_reach(e) { this.T.alcance = e.spaces; },
  *no_provoke() { this.T.naoProvoca = true; },
  *reveal_as_day() { this.T.revelaComoDia = true; yield* this.revelaVizinhos(); },
  *direct_move(e) {
    const livre = p => this.J.mapa[p] && !(e.forbidden ?? []).includes(this.J.mapa[p].terreno), ini = this.H.pos, d = { [ini]: 0 }, fila = [ini];
    while (fila.length) { const p = fila.shift(); if (d[p] < e.spaces) for (const v of vizinhos(p)) if (!(v in d) && livre(v)) { d[v] = d[p] + 1; fila.push(v); } }
    const custo = p => (e.cost_per_space ?? 0) * d[p] + (e.cost_total ?? 0), assalto = e.end === 'fortified_site_or_player';
    const l = Object.keys(d).filter(p => p !== ini && custo(p) <= this.T.move && (assalto ? this.J.pvp && this.ocupado(p) ? !!this.rivalEm(p) : this.fortificado(p) : this.seguro(p)));
    if (!l.length) return; const p = (yield* this.escolhe(tx('Mover direto para onde?'), [...l.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })), { texto: tx('Não mover'), v: null }])).v; if (!p) return;
    this.T.move -= custo(p); if (assalto) { this.T.assaltoDireto = ini; } yield* this.entra(p, !assalto);
  },
  *start_assault() { if (this.T.assaltoDireto) this.T.assaltar = true; },
  *modify(e, c) {
    if (e.target === 'enemy_blocked_by_this' && !c.bloqueou) { (c.aoBloquear ??= []).push(e); return; }
    if (e.target === 'other_own_units') { this.T.bonusUnits.push({ ...e, menos: c.unit }); return; }
    if (e.target === 'all_own_units' || e.target === 'attached_unit') { if (e.target === 'all_own_units') this.T.bonusUnits.push(e); return; }
    for (const i of yield* this.alvos(e.target, c, c.unit?.key === 'shocktroops')) if (e.stats.includes('armor') && !this.arcano(i)) { const antes = i.armor; this.armor(i, e.amount_if_fortified !== undefined && this.camadas(i) ? e.amount_if_fortified : e.amount, e.minimum ?? 1); if (i.provocado === 0) i.provocado = antes - i.armor; }
  },
  *armor_per_resistance(e, c) { for (const i of yield* this.alvos('chosen_enemy', c)) this.armor(i, e.amount * i.res.length, e.minimum); },
  *lose_resistance(e, c) { for (const i of yield* this.alvos(e.target, c)) i.res = e.element === 'all' ? [] : i.res.filter(x => x !== e.element); },
  *lose_fortification(e, c) { for (const i of yield* this.alvos(e.target, c)) { i.hab = i.hab.filter(x => x !== 'fortified'); i.local = false; i.muro = false; } },
  *ignore_site_fortifications() { if (this.C.duelo) this.C.semForte = true; for (const i of this.vivos()) if (!this.arcano(i)) i.local = false; },
  *gain_resistance(e, c) { if (e.target === 'chosen_unit') { const l = this.H.units.filter(u => this.podeUnit(u)); if (l.length) this.T.resDaUnit.push({ u: (yield* this.escolhe(tx('Qual Unit ganha a resistência?'), l.map(u => ({ texto: this.nomeUnit(u), v: u })))).v.id, el: e.element }); return; }
    if (e.target === 'all_own_units') this.T.resUnits.push(...(e.element === 'all' ? ['physical', 'fire', 'ice'] : [e.element])); },
  *enemy_does_not_attack(e, c) { for (const i of yield* this.alvos(e.target, c)) this.impede(i); },
  *attack_loses_abilities(e, c) { for (const i of yield* this.alvos(e.target, c, true)) { i.hab = i.hab.filter(x => !['swift', 'brutal', 'poison', 'paralyze', 'assassination', 'vampiric', 'cumbersome'].includes(x)); for (const a of i.ataques) if (a.hab) a.hab = []; } },
  *cancel_attack() { const l = this.ataquesAbertos(); if (l.length) (yield* this.escolhe(tx('Cancelar qual ataque?'), l.map(a => ({ texto: this.nomeAtaque(a), v: a })))).v.a.fora = true; },
  *target_more_enemies(e, c) {
    for (let custo = e.first_cost; custo <= this.T.move; custo += e.increase) {
      const l = this.vivos().filter(i => i.ataques.some(a => !a.fora) && !this.imune(i, c) && !this.arcano(i)); if (!l.length) return;
      const i = (yield* this.escolhe(tx`Pagar ${custo} de Move para outro inimigo não atacar?`, [...l.map(i => ({ texto: i.nome, v: i })), { texto: tx('Parar'), v: null }])).v; if (!i) return;
      this.T.move -= custo; this.impede(i);
    }
  },
  *destroy(e, c) { for (const i of yield* this.alvos(e.target, c)) this.derrota(i); },
  *no_damage_to_units() { this.T.unitsProtegidas = true; },
  *influence_as_block(e) { this.T.influenciaBloqueio.push(...e.elements); },
  *convert_move(e) { this.T.converteMove.push(...e.rates); },
  *multiply(e) { this.T.dobraFisico = e.factor; },
  *all_attacks_become(e) { this.T.vira.push(e); },
  *boost_cards(e, c) { if (e.boosts[0].stat === 'move') this.T.reforcoMove.push({ resta: e.scope === 'next_card' ? 1 : Infinity, amount: e.boosts[0].amount, de: c.carta }); else this.T.reforco = e.boosts; },
  *boost_activated_unit(e) { this.T.lideranca = e.options; },
  *powered_card_bonus(e, c) { this.T.sobrecarga = { cor: c.marca, valor: e.amount }; },
  *repeat_per(e, c) {
    if (e.per === 'crystal_set_of_four') { for (let n = Math.min(...BASICAS.map(x => this.H.cristais[x])); n > 0; n--) yield* this.fazer(e.effects, c); }
    else if (e.per === 'card_discarded_for_this') for (const x of c.largadasL ?? []) yield* this.fazer(e.effects, { ...c, largada: x });
    else this.T.aoDerrotar.push({ efeitos: e.effects, c });
  },
  *when(e, c) {
    if (e.event === 'attack_phase_start') { if (this.C?.fase !== 'attack') this.T.naFase.push({ fase: 'attack_phase', efeitos: e.effects, c, cond: e.condition }); else if (!e.condition || this.condicao(e.condition, c)) yield* this.fazer(e.effects, c); }
    else if (e.event === 'target_blocked') { for (const i of yield* this.alvos('chosen_enemy', c)) i.destruir = true; }
    else if (e.event === 'you_move_a_space') this.T.aoMover.push({ e, c });
    else if (e.event === 'end_of_combat') { if (this.C) this.T.fimCombate.push({ e, c }); else yield* this.fazer(e.effects, c); }
    else if (e.event === 'your_next_turn') this.H.proximo.push({ e, c });
    else if (e.event === 'other_player_uses_claimed_color') this.H.maldicao = this.H.dadoTomado?.cor ?? null;
    else if (e.event === 'turn_end') this.T.fim.push({ e, c });
    else if (e.event === 'turn_start') this.H.porTurno.push({ e, c });
    else if (e.event === 'this_block_succeeded') this.T.aoBloquear.push({ e, c });
    else if (['wound_to_hand', 'wound_healed_from_hand'].includes(e.event)) this.T.reacoes.push({ e, c, n: 0 });
    else if (['on_take_tactic', 'on_gain_skill'].includes(e.event) && c.evento === e.event) yield* this.fazer(e.effects, c);
  },
  *activated() {}, *hand_limit(e) { this.T.maoExtra += e.amount; },
  *move_this_card(e, c) {
    if (e.to === 'aside_until_round_end') { this.tira('jogo', c.carta.id); this.H.deLado.push(c.carta); return; }
    if (!this.tira('jogo', c.carta.id)) return;
    if (e.to === 'hand') this.H.mao.push(c.carta); else if (e.to === 'deck_top') this.H.deck.unshift(c.carta); else this.H.deck.push(c.carta);
  },
  *return_played_cards() { this.H.mao.push(...this.H.jogo.splice(0)); }, *skip_draw() { this.T.naoCompra = true; }, *extra_turn() { this.T.outroTurno = true; },
  *return_spent_crystals() { for (const x of this.T.cristaisGastos) this.H.cristais[x] = Math.min(3, this.H.cristais[x] + 1); this.T.cristaisGastos = []; },
  *ready(e, c) {
    if (e.target === 'units_healed') { this.T.prontaCuradas = true; for (const u of this.H.units) if (this.T.unitsCuradas.includes(u.id)) u.gasta = false; return; }
    if (e.target === 'all_own_units') { for (const u of this.H.units) u.gasta = false; return; }
    if (e.target === 'attached_unit') { c.unit.gasta = false; return; }
    const l = this.H.units.filter(u => u.gasta && u !== c.unit && this.def(u.key).level <= (e.max_level ?? 9)); if (!l.length) return;
    const u = (yield* this.escolhe(tx('Deixar qual Unit Ready?'), l.map(u => ({ texto: this.nomeUnit(u), v: u })))).v; u.gasta = false; c.prontaUnit = u;
  },
  *ready_levels(e) {
    let n = e.levels;
    for (;;) { const l = this.H.units.filter(u => u.gasta && this.def(u.key).level <= n); if (!l.length) return; const u = (yield* this.escolhe(tx`Deixar Units Ready (restam ${n} Levels)`, [...l.map(u => ({ texto: this.nomeUnit(u), v: u })), { texto: tx('Parar'), v: null }])).v; if (!u) return; u.gasta = false; n -= this.def(u.key).level; }
  },
  *heal_unit(e, c) {
    if (e.target === 'all_own_units') { for (const u of this.H.units) u.feridas = 0; return; }
    const l = e.target === 'that_unit' ? [c.prontaUnit].filter(u => u?.feridas) : this.H.units.filter(u => u.feridas); if (!l.length) return;
    (yield* this.escolhe(tx('Curar 1 Wound de qual Unit?'), l.map(u => ({ texto: this.nomeUnit(u), v: u })))).v.feridas--;
  },
  *wound_this_unit(e, c) { c.unit.feridas++; },
  *recover_cards(e) {
    const n = Math.min(e.count, this.H.descarte.length), l = [];
    for (let i = 0; i < n; i++) l.push(...this.H.descarte.splice(e.pick === 'choose' ? (yield* this.escolhe(tx('Recupere uma carta do descarte'), this.H.descarte.map((x, j) => ({ texto: this.nome(x), carta: x.key, v: j })))).v : this.sorteia(this.H.descarte.length), 1));
    if (e.pick !== 'choose' && n) this.trava();
    if (e.to === 'deck_bottom') this.H.deck.push(...l); else if (e.to === 'deck_shuffled') this.embaralha(this.H.deck.splice(0, 0, ...l) && this.H.deck);
    else if (l.length) (yield* this.escolhe(tx('Pôr as cartas onde?'), [{ texto: tx('Em cima do Deed deck'), v: 1 }, { texto: tx('Embaixo do Deed deck'), v: 0 }])).v ? this.H.deck.unshift(...l) : this.H.deck.push(...l);
  },
  *shuffle_discard_into_deck() { this.H.deck.push(...this.H.descarte.splice(0)); this.embaralha(this.H.deck); },
  *shuffle_hand_then_draw(e) {
    let n = 0;
    while (n < e.max && this.H.mao.length) { const x = (yield* this.escolhe(tx('Devolver qual carta ao Deed deck?'), [...this.H.mao.map(x => ({ texto: this.nome(x), carta: x.key, v: x })), { texto: tx('Pronto'), v: null }])).v; if (!x) break; this.tira('mao', x.id); this.H.deck.push(x); n++; }
    this.embaralha(this.H.deck); this.compra(n);
  },
  *search_deck() { if (!this.H.deck.length) return; this.trava(tx('você viu o seu Deed deck')); const x = (yield* this.escolhe(tx('Pegue uma carta do seu Deed deck'), this.H.deck.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; this.tira('deck', x.id); this.H.mao.push(x); this.embaralha(this.H.deck); this.trava(); },
  *stash_top_card() { const x = this.H.deck.shift(); if (x) this.H.guardadas.push(x); }, *take_stash() { this.H.mao.push(...this.H.guardadas.splice(0)); this.H.tatica.virada = true; this.trava(); },
  *flip_this_card() {},
  *play_another_card(e, c) {
    const l = this.H.mao.filter(x => /action/.test(this.def(x.key).type ?? '') && x !== c.carta); if (!l.length) return;
    const x = (yield* this.escolhe(tx('Jogue outra carta de Ação com ela'), l.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v;
    this.tira('mao', x.id); this.H.jogo.push(x); yield* this.fazer(this.def(x.key).modes.find(m => m.mode === e.use).effects, { carta: x, cores: this.def(x.key).color, bonus: e.bonus });
  },
  *use_that_card(e, c) { for (let n = 0; n < e.times; n++) yield* this.fazer(this.def(c.largada.key).modes.find(m => m.mode === e.use).effects, { ...c, cores: this.def(c.largada.key).color, bonus: null }); },
  *use_offer_card(e, c) {
    const daVez = m => (e.use === 'as_from_hand' || (m.mode ?? 'basic') === e.use) && (e.free || this.podePagar(m.cost.mana)), l = (e.from === 'advanced_action_offer' ? this.J.ofertaAcoes : this.J.ofertaSpells).filter(x => x !== c.carta?.key).filter(x => e.color === 'any' || this.def(x).color.some(y => [].concat(c.cor).includes(y))).flatMap(x => this.def(x).modes.filter(m => daVez(m) && (!e.free || e.even_by_day || this.noite || !m.cost?.mana?.includes('black')) && this.naHora(m) && this.util(m.effects, { cores: this.def(x).color })).map(m => ({ x, m }))); if (!l.length) return;
    const { x, m } = (yield* this.escolhe(e.from === 'advanced_action_offer' ? tx('Use qual Advanced Action da oferta?') : tx('Lance uma Spell da oferta'), l.map(o => ({ texto: this.nm(o.x, this.def(o.x).modes.indexOf(o.m)), carta: o.x, v: o })))).v; if (!e.free) yield* this.pagar(m.cost.mana); this.contaSpell(x); yield* this.fazer(m.effects, { ...c, cores: this.def(x).color });
  },
  *use_offer_unit() {
    const l = this.J.ofertaUnits.filter(x => this.def(x).type === 'unit' && !this.def(x).recruit.interaction_only).flatMap(x => this.def(x).modes.filter(m => this.pagaModo(m) && this.naHora(m) && this.util(m.effects, {})).map(m => ({ x, m }))); if (!l.length) return;
    const { x, m } = (yield* this.escolhe(tx('Use uma habilidade de Unit da oferta'), l.map(o => ({ texto: `${this.nm(o.x)}: ${this.frase(o.m.effects)}`, carta: o.x, v: o })))).v;
    if (m.cost.spend_unit_and_mana) yield* this.pagar(m.cost.spend_unit_and_mana); yield* this.fazer(m.effects, { cores: m.cost.spend_unit_and_mana ?? [], unit: { key: x, feridas: 0 } });
  },
  *recruit_free() { yield* this.recrutaGratis(); },
  *spend_influence(e, c) { if (!e.effects.some(x => x.do === 'gain_card')) this.T.trocas.push({ e, c }); else this.T.compraExtra.push({ e, c }); },
  *sideways_bonus(e, c) { this.T.lado = { ...e, cor: c.cor }; }, *wound_sideways(e) { this.T.feridaDeLado = e.value; },
  *roll_mana_dice(e, c) { for (let n = 0; n < e.count; n++) { const cor = this.rolaDado(); this.diz(tx`Dado: ${COR_M[cor]}`); this.trava(); for (const r of e.results) if (r.colors.includes(cor)) yield* this.fazer(r.effects, { ...c, cor }); } },
  *push_attack(e, c) {
    const alvo = this.T.ataque.at(-1), n = (yield* this.escolhe(tx('Aumentar o Ataque em quanto? (1 dado para cada +1)'), [0, 1, 2, 3, 4, 5].filter(x => x <= e.max).map(x => ({ texto: `+${x}`, v: x })))).v;
    if (alvo) alvo.value += n; yield* FEITOS.roll_mana_dice.call(this, { count: n, results: e.results }, c);
  },
  *all_wounds_per_crystal(e, c) { const n = this.H.cristais[c.cor]; for (const o of this.outros) for (let i = o.cristais[c.cor]; i > 0; i--) this.fereOutro(o); yield* this.ferir(n); },
  *must_spend_now() { this.T.gastarJa = true; }, *lock_motivation() { this.H.motivacaoAte = this.H.turnos + 1; }, *restriction() {},
  *mark_center_token(e, c) { c.skill.marca = c.cor; }, *return_token(e, c) { c.skill.devolver = e; }, *while_in_center(e, c) { if (this.varios) c.skill.centro = true; }, *wound_for_other_colors() {}, *raise_move_cost() {}, *no_normal_source_die() {}, // valem enquanto o token está no centro: ver usouMana, custo e abreTurno
  *extra_die_feeds_owner(e, c) { this.T.dados++; this.T.dadoAlimenta = c.dono ?? this.H; },
  *add_units_to_offer(e) { for (let n = 0; n < e.count; n++) this.poeUnit('regular'); this.trava(); }, *bonds_token() {},
  // ---------- efeitos sobre os outros jogadores ----------
  *others_lose_crystal() {
    const perdidos = []; for (const o of this.outros) { const l = BASICAS.flatMap(x => Array(o.cristais[x]).fill(x)); if (!l.length) { this.fereOutro(o); continue; } const cor = l[this.sorteia(l.length)]; o.cristais[cor]--; perdidos.push(cor); this.diz(tx`${o.nome} perdeu 1 cristal ${COR_M[cor]}`, true); }
    this.trava(); if (perdidos.length) { const cor = (yield* this.escolhe(tx('Ficar com um dos cristais perdidos?'), [...[...new Set(perdidos)].map(x => ({ texto: tx`Cristal ${COR_M[x]}`, v: x })), { texto: tx('Nenhum'), v: null }])).v; if (cor) this.cristal(cor); }
  },
  *others_discard_chosen(e, c) {
    for (const o of this.outros) {
      const l = o.mao.filter(x => { const d = this.def(x.key); return (d.type === 'spell' || /action/.test(d.type)) && d.color.includes(c.cor); }); if (!l.length) { this.diz(tx`${o.nome} não tem carta ${COR[c.cor]}`, true); continue; }
      const x = yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`Descarte uma carta ${COR[c.cor]} da sua mão (Mind Read)`, l.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; }); o.mao.splice(o.mao.indexOf(x), 1); o.descarte.push(x); this.T.roubaveis.push({ o, x }); this.diz(tx`${o.nome} descartou ${this.nome(x)}`, true);
    }
    this.trava();
  },
  *steal_discarded_action() {
    const l = this.T.roubaveis.splice(0).filter(({ x }) => /action/.test(this.def(x.key).type)); if (!l.length) return;
    const v = (yield* this.escolhe(tx('Ficar com uma das cartas descartadas?'), [...l.map(v => ({ texto: tx`${this.nome(v.x)}, de ${v.o.nome}`, carta: v.x.key, v })), { texto: tx('Nenhuma'), v: null }])).v; if (v) { v.o.descarte.splice(v.o.descarte.indexOf(v.x), 1); this.H.mao.push(v.x); this.diz(tx`Ficou com ${this.nome(v.x)}`); }
  },
  *spend_others_units(e) {
    for (const o of this.outros) { const l = o.units.filter(u => !u.gasta && this.def(u.key).level <= e.max_level); if (!l.length) continue; const u = (yield* this.escolhe(tx`Deixar Spent qual Unit de ${o.nome}?`, [...l.map(u => ({ texto: this.nomeUnit(u), v: u })), { texto: tx('Nenhuma'), v: null }])).v; if (u) { u.gasta = true; this.diz(tx`${this.nm(u.key)}, de ${o.nome}, ficou Spent`); } }
  },
  *wound_to_closest_hero(e, c) {
    if (!c.feridasFora) return; const d = this.outros.map(o => distancia(o.pos, this.H.pos)), m = Math.min(...d), l = this.outros.filter((_, i) => d[i] === m); if (l.length) this.fereOutro((yield* this.escolhe(tx('Qual herói recebe o Wound?'), l.map(o => ({ texto: o.nome, v: o })))).v);
  },
};
