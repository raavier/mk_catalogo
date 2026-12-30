// Expansões: o que só existe em The Lost Legion, Krang, Shades of Tezla e Apocalypse Dragon. Cada pacote de config.extras entra em qualquer cenário.
import { DIR, centro, distancia, k, vizinhos, xy } from './mapa.js?v=66';
import { danoTotal } from './contas.js?v=66';
import { BASICAS, COR_M, FEITOS, golpe } from './efeitos.js?v=66';
import { nome, tx } from '../idioma.js?v=66'; import { gira } from './quests.js?v=66';

export const PACOTES = ['cartas', 'units', 'inimigos', 'tiles', 'tezla', 'dragao', 'acampamento'];
export const HEROIS = ['arythea', 'tovak', 'norowas', 'goldyx', 'wolfhawk', 'krang', 'braevalar'];
/** Facção de cada ficha, como no verso dela. */
export const FACCOES = {
  dark_crusader: ['vial_of_toxin', 'vampiric_chalice', 'ghostly_elixir', 'staff_of_concealment', 'amulet_of_reawakening', 'orb_of_twilight'],
  elementalist: ['healing_herbs', 'ice_shard', 'fire_gem', 'mystical_map', 'cloak_of_shielding', 'tome_of_relearning'],
  council_of_the_void: ['aura_gauntlet', 'binding_contract', 'mask_of_impersonation', 'helm_of_mind_shielding', 'scroll_of_seeking', 'tome_of_trading'],
  apocalypse_cult: ['cloak_of_the_martyr', 'blood_fury_dagger', 'boots_of_charging', 'ring_of_shadows', 'mask_of_fear', 'blade_of_dominance'],
};
/** Fichas de possessão: [peça do catálogo, cópias, Armor, Attack, Fame, Psychic Attack]. */
export const POSSES = [[596, 1, 0, 0, 1, 4], [611, 1, 0, 1, 1, 3], [613, 3, 0, 0, 0, 1], [610, 1, 2, 0, 1, 2], [612, 1, 1, 0, 1, 3], [616, 1, 1, 0, 0, 0], [614, 2, -1, 0, -1, 0], [615, 1, 0, -1, -1, 0], [609, 1, 0, 1, 0, 0]];
const ANDARES = { ziggurat: ['green', 'violet', 'brown'], pyramid: ['gray', 'white', 'red'] };
/** Armadilhas do ziggurat; na pyramid todas valem 1 a mais. */
const ARMADILHAS = { blue: [2, 'ice', []], red: [2, 'fire', []], white: [3, 'physical', ['swift']], green: [3, 'physical', ['poison']], gold: [4, 'psychic', []], black: [4, 'physical', ['cumbersome', 'brutal']] };
const PREMIO_ANDAR = { ziggurat: [[{ item: 'crystal_random', count: 2 }], [{ item: 'spell', count: 1 }], [{ item: 'artifact', count: 1 }]], pyramid: [[{ item: 'crystal_choice', count: 2 }], [{ item: 'spell', count: 1 }, { item: 'crystal_choice', count: 2 }], [{ item: 'artifact', count: 1 }, { item: 'crystal_choice', count: 2 }]] };
const PREMIO_CAMINHO = { 2: { item: 'crystal_choice', count: 2 }, 4: { item: 'spell', count: 1 }, 6: { item: 'artifact', count: 1 } };
const PARES = { pair_green_red: ['green', 'red'], pair_green_blue: ['green', 'blue'], pair_white_red: ['white', 'red'], pair_white_blue: ['white', 'blue'] };
const HABITADOS = ['village', 'monastery', 'keep', 'mage_tower', 'city', 'oasis', 'refugee_camp', 'volkares_camp'];
const COM = { physical: { fire: 'fire', ice: 'ice' }, fire: { fire: 'fire', ice: 'cold_fire' }, ice: { fire: 'cold_fire', ice: 'ice' }, cold_fire: { fire: 'cold_fire', ice: 'cold_fire' } };
const soma = l => l.reduce((a, b) => a + b, 0), acao = d => /action/.test(d.type ?? '');

/** Verbos que só as expansões usam. */
export const NOVOS = {
  // ---------- combate: ataques inimigos ----------
  *reduce_one_attack(e, c) { yield* this.reduz(e.amount, c, e.target === 'same_enemy' ? c.alvo : null); },
  *reduce_two_attacks(e, c) { const a = yield* this.reduz(e.amount, c, null); if (a) yield* this.reduz(e.amount, c, null, a.a); },
  *increase_one_attack(e, c) { const o = yield* this.escolheAtaque(tx('Aumentar qual ataque?'), c); if (o) { o.a.value += e.amount; o.i.provocado = 0; } },
  *remove_enemy_ability(e, c) {
    const nomes = i => [...i.res.map(x => `${x}_resistance`), ...i.hab.filter(x => x !== 'unfortified')], l = this.vivos().filter(i => !this.arcano(i) && nomes(i).length); if (!l.length) return;
    const { i, h } = (yield* this.escolhe(tx('Ignorar qual habilidade?'), l.flatMap(i => nomes(i).map(h => ({ texto: `${i.nome}: ${this.nomeHab(h)}`, inimigo: i.id, v: { i, h } }))))).v;
    if (h.endsWith('_resistance')) i.res = i.res.filter(x => `${x}_resistance` !== h); else { i.hab = i.hab.filter(x => x !== h); for (const a of i.ataques) if (a.hab) a.hab = a.hab.filter(x => x !== h); if (h === 'elusive') this.baixaArmor(i); if (h === 'defend') i.defende = 0; } this.diz(tx`${i.nome}: ${this.nomeHab(h)} ignorado`);
  },
  *remove_attack_element(e, c) {
    const l = this.ataquesAbertos().filter(o => !this.arcano(o.i) && !['physical', 'psychic'].includes(o.a.element)).flatMap(o => (o.a.element === 'cold_fire' ? ['ice', 'fire'] : ['physical']).map(x => ({ o, x }))); if (!l.length) return;
    const { o, x } = (yield* this.escolhe(tx('Tirar o elemento de qual ataque?'), l.map(v => ({ texto: `${this.nomeAtaque(v.o)} → ${golpe('melee', v.x)}`, inimigo: v.o.i.id, v })))).v; o.a.element = x;
  },
  *gain_cumbersome(e, c) { const i = c.alvo; if (!i || this.arcano(i)) return; i.hab.push('cumbersome'); for (const a of i.ataques) if (a.hab && !a.hab.includes('cumbersome')) a.hab.push('cumbersome'); },
  *redirect_damage(e, c) { if (c.ataque) c.ataque.primeiro = c.unit; },
  *set_stat(e, c) { this.T.doenca = c; if (this.C.fase === 'attack') this.adoece(); },
  *excess_block_reduces_armor(e, c) { (c.aoBloquear ??= []).push({ do: 'excesso', minimum: e.minimum }); },
  *excesso(e, c) { for (const i of yield* this.alvos('enemy_blocked_by_this', c)) this.armor(i, -(c.sobra ?? 0), e.minimum, c); },
  *copy_enemy_attack(e, c) {
    const i = c.alvo, l = i?.ataques.filter(a => !a.invoca) ?? []; if (!l.length) return; const a = (yield* this.escolhe(tx('Copiar qual ataque?'), l.map(a => ({ texto: this.nomeAtaque({ i, a }), v: a })))).v;
    yield* this.naFaseDeAtaque({ do: 'ataque_pronto', value: a.value, element: a.element, nao: i }, c);
  },
  *ataque_pronto(e, c) { this.T.ataque.push({ kind: 'melee', element: e.element, value: e.value, so: e.so, nao: e.nao, c: e.solto ? {} : c }); },
  *attack_same_enemy(e, c) {
    if (this.C.duelo) { this.T.duelante = { unit: false }; yield* this.naFaseDeAtaque({ do: 'ataque_pronto', value: e.amount, element: 'physical' }, c); return; }
    const l = this.ataquesAbertos().map(o => o.i).filter((i, n, t) => t.indexOf(i) === n); if (!l.length) return; const i = c.alvo = (yield* this.escolhe(tx('Duelar com qual inimigo?'), l.map(i => ({ texto: i.nome, inimigo: i.id, v: i })))).v;
    for (const b of this.T.bloqueio) if (b.c === c) b.so = i; yield* this.naFaseDeAtaque({ do: 'ataque_pronto', value: e.amount, element: 'physical', so: i }, c);
  },
  *split_attack(e, c) { const lote = ++this.ids; for (let n = 0; n < e.count; n++) this.T.ataque.push({ kind: e.kind, element: e.element, value: e.amount, lote, c }); },
  *multi_block(e, c) { const lote = ++this.ids; for (let n = 0; n < e.count; n++) this.T.bloqueio.push({ element: e.element, value: n ? e.amount : this.soma('block', e.amount, c, e), lote, c }); },
  *psychic_block(e, c) { this.T.bloqueio.push({ element: 'psychic', value: e.amount, c }); }, *blocks_also_psychic() { this.T.bloqueioPsi = true; },
  *spend_attack_to_stop(e, c) {
    const T = this.T, n = soma(this.partes().map(p => p.value)), l = this.vivos().filter(i => this.dominavel(i, n)); if (!l.length) return; const i = (yield* this.escolhe(tx('Impedir qual inimigo de atacar?'), l.map(i => ({ texto: i.nome, inimigo: i.id, v: i })))).v; T.ataque = []; this.impede(i);
  },
  *no_regular_units() { this.T.semRegulares = true; }, *sacrifice_unit() { const l = this.H.units.filter(u => this.podeUnit(u)); if (l.length) this.T.martir = (yield* this.escolhe(tx('Qual Unit se sacrifica?'), l.map(u => ({ texto: this.nomeUnit(u), v: u })))).v; },
  *ignore_first_wound() { this.T.ignoraFerida++; },
  *attack_per_wound_taken(e, c) { const n = Math.max(0, ...this.C.inimigos.map(i => i.feriu ?? 0)); this.T.ataque.push({ kind: 'melee', element: 'physical', value: Math.min(e.max, e.each * n), c }); },
  *discard_wounds_per_defeated(e) {
    for (let n = Math.min(e.max, this.T.derrotados); n > 0; n--) { const w = this.H.mao.find(x => x.key === 'wound'); if (!w) return; if (!(yield* this.escolhe(tx`Descartar 1 Wound da mão? (até ${n})`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) return; this.H.descarte.push(this.tira('mao', w.id)); }
  },
  // ---------- combate: os seus Ataques e Bloqueios ----------
  *toxin(e, c) { const p = yield* this.escolheParte(this.T.ataque.filter(p => p.element === 'physical'), tx('Pôr veneno em qual Ataque?')); if (p) p.toxina = this.C.fase === 'ranged' ? (p.kind === 'siege' ? e.siege : e.ranged) : e.melee; },
  *card_attack_becomes_ranged() { this.T.fantasma = true; },
  *add_element(e) { const p = yield* this.escolheParte([...this.T.ataque, ...this.T.bloqueio].filter(p => p.c?.carta && !p.c.lado && COM[p.element]), tx('Pôr o elemento em qual carta?')); if (p) p.element = COM[p.element][e.element]; },
  *convert_attacks() { this.T.arco = true; },
  *add_to_block(e, c) { const p = yield* this.escolheParte(this.T.bloqueio.filter(b => typeof b.value === 'number'), tx('Somar +1 a qual Bloqueio?'), tx('Ao próximo Bloqueio')); if (p) p.value += e.amount; else this.T.maisBloco += e.amount; },
  *boost_attack_card(e) {
    const fase = e.phase === 'ranged_phase' ? 'ranged' : 'attack', p = yield* this.escolheParte(this.T.ataque.filter(p => p.c?.carta && (e.sideways || !p.c.lado)), tx`Somar +${e.amount} a qual carta?`, tx('À próxima carta de Ataque')); if (p) p.value += e.amount; else this.T.mira = { fase, amount: e.amount };
  },
  *discard_to_increase(e, c) {
    const max = e.count === 'any_number' ? 99 : e.count; let n = 0, w = 0;
    while (n < max && c.ult) {
      const l = this.H.mao.filter(x => x !== c.carta && (x.key === 'wound' ? !w : e.filter !== 'wound')); if (!l.length) return; const x = (yield* this.escolhe(tx`Descartar uma carta para aumentar o efeito em ${e.per_card}?`, [...l.map(x => ({ texto: this.nome(x), carta: x.key, v: x })), { texto: tx('Pronto'), v: null }])).v; if (!x) return;
      this.H.descarte.push(this.tira('mao', x.id)); n++; if (x.key === 'wound') w++; if (typeof c.ult === 'string') this.T[c.ult] += e.per_card; else c.ult.value += e.per_card;
    }
  },
  *crystal_from_defeated(e, c) { if (e.scope === 'each_this_phase') this.T.nestaFase.push({ e, c }); else this.T.porDerrota.push({ e, c }); },
  *crystals_to_mana(e) { const [a, b] = PARES[e.pair], H = this.H, n = Math.min(H.cristais[a], H.cristais[b]); for (const x of [a, b]) { H.cristais[x] -= n; H.manas[x] += n; } },
  // ---------- mapa ----------
  *jump(e) {
    const l = Object.keys(this.J.mapa).filter(p => p !== this.H.pos && distancia(p, this.H.pos) <= e.spaces && this.seguro(p)); if (!l.length) return;
    const p = (yield* this.escolhe(tx('Pular para onde?'), [...l.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })), { texto: tx('Ficar aqui'), v: null }])).v; if (p) { this.H.pos = p; this.T.caminho = []; yield* this.revelaVizinhos(); }
  },
  *forbid_terrain(e) { this.T.proibido.push(...e.terrains); }, *explore_cheaper(e, c) { if (c.skill?.key !== 'feral_allies') this.T.explorarMenos += e.amount; }, *explore_distance() { this.T.explorarLonge = true; },
  *explore_free(e) {
    const J = this.J, l = this.lugaresLivres(e.range); if (!l.length) return; const p = (yield* this.escolhe(tx('Revelar um tile onde?'), l.map(([a, b]) => ({ texto: tx('Revelar aqui'), espaco: centro(a, b), v: [a, b] })))).v; yield* this.explora(...p, 0);
  },
  *reveal_garrisons(e) { this.T.revela = e.range; yield* this.revelaVizinhos(); }, *enemies_ignore_you() { this.T.despista = true; }, *charge(e) { this.T.carga = e.attack; },
  *peek_token(e) {
    const J = this.J, l = Object.keys(J.mapa).filter(p => distancia(p, this.H.pos) <= e.range).flatMap(p => { const h = J.mapa[p]; return [...h.inimigos.filter(f => !f.visivel).map(f => ({ p, f })), ...(h.ruina && !h.ruina.visivel ? [{ p, f: h.ruina, ruina: true }] : [])]; });
    const v = (yield* this.escolhe(tx('Espiar qual ficha?'), [...l.map(v => ({ texto: this.nomeEspaco(v.p), espaco: v.p, v })), ...Object.keys(J.pilhas).filter(c => J.pilhas[c].length).map(cor => ({ texto: tx`Topo da pilha ${this.nomePilha(cor)}`, v: { cor } }))])).v;
    this.trava(tx('você espiou uma ficha')); const key = v.cor ? J.pilhas[v.cor][0] : v.f.key; if (v.cor) this.T.espiadaPilha = v.cor; else if (!v.ruina) this.T.espiada = v.f.id; yield* this.escolhe(tx`É ${this.nm(key)}. Só você viu.`, [{ texto: tx('Entendi'), carta: key, confirma: 1 }]);
  },
  // ---------- mana, cristais e cartas ----------
  *flip_source_die() { const d = yield* this.escolheDado(this.J.fonte.filter(d => !d.usado && ['gold', 'black'].includes(d.cor)), tx('Virar qual dado?')); if (d) d.cor = d.cor === 'gold' ? 'black' : 'gold'; },
  *mark_marca() {}, *use_marked_mana(e, c) { this.H.manas[c.marca]++; }, *first_basic_mana_costs_extra() {}, *their_units_weaker() {}, *enemies_attack_more() {}, // valem enquanto o token está no centro
  *crystal_from_marks(e, c) { const s = c.skill, l = [...new Set(s.marcas ?? [])]; s.marcas = []; this.cristal(yield* this.escolheCor(tx('Mana Suppression: qual cristal?'), l.length ? l : BASICAS)); },
  *use_common_skill(e, c) {
    const l = this.J.skillsComuns.filter(x => this.skillUsavel(x)); if (!l.length) return; const x = (yield* this.escolhe(tx('Usar qual Skill da oferta comum?'), l.map(x => ({ texto: this.nm(x), carta: x, v: x })))).v, d = this.def(x), s = { key: x };
    for (let n = d.usage === 'per_turn' ? 2 : 1; n > 0; n--) if (this.util(d.modes[0].effects, { skill: s, cores: [] })) yield* this.fazer(d.modes[0].effects, { skill: s, cores: [], regras: this.regrasDe(x) });
  },
  *gain_common_skill() { const J = this.J; if (!J.skillsComuns.length) return; const x = (yield* this.escolhe(tx('Ficar com qual Skill da oferta comum?'), J.skillsComuns.map(x => ({ texto: this.nm(x), skill: x, v: x })))).v; J.skillsComuns.splice(J.skillsComuns.indexOf(x), 1); yield* this.ganhaSkill(x); },
  *swap_skill() {
    const J = this.J, H = this.H; if (!H.skills.length || !J.skillsComuns.length) return; const s = (yield* this.escolhe(tx('Trocar qual Skill sua?'), H.skills.map(s => ({ texto: this.nm(s.key), v: s })))).v, x = (yield* this.escolhe(tx('Por qual da oferta comum?'), J.skillsComuns.map(x => ({ texto: this.nm(x), v: x })))).v;
    J.skillsComuns.splice(J.skillsComuns.indexOf(x), 1, s.key); H.skills.splice(H.skills.indexOf(s), 1); if (s.guardadas) for (const f of s.guardadas) this.devolve(f); yield* this.ganhaSkill(x);
  },
  *swap_with_offer() {
    const J = this.J, l = this.trocaveis(); if (!l.length) return; const { x, y, of } = (yield* this.escolhe(tx('Trocar qual carta?'), l.map(v => ({ texto: `${this.nome(v.x)} → ${this.nm(v.y)}`, carta: v.y, v })))).v; J[of].splice(J[of].indexOf(y), 1, x.key); this.tira('mao', x.id); this.H.mao.push(this.nova(y));
  },
  *choose_many(e, c) { const l = [...e.options]; for (let n = 0; n < e.count; n++) { const u = l.filter(o => this.util(o, c)); if (!u.length) return; const o = (yield* this.escolhe(tx('Escolha um efeito'), u.map(o => ({ texto: this.frase(o, c), v: o })))).v; l.splice(l.indexOf(o), 1); yield* this.fazer(o, { ...c }); } },
  *shapeshift(e, c) {
    const l = this.metamorfoses(); if (!l.length) return; const o = (yield* this.escolhe(tx('Mudar o efeito de qual carta?'), l.map(o => ({ texto: o.texto, carta: o.x.key, v: o })))).v, cc = { carta: o.x, cores: this.def(o.x.key).color };
    cc.pagou = yield* this.pagaCusto(o.m); this.tira('mao', o.x.id); this.H.jogo.push(o.x); this.T.jogou = true; if (this.C) this.C.comecou = true; this.diz(tx`Jogou ${o.texto}`); yield* this.fazer(o.l, cc);
  },
  // ---------- Units, Influence e Reputation ----------
  *recruit_discount(e, c) { this.T.descontos.push({ n: e.amount, depois: e.effects_if_recruited ?? [], c }); }, *recruit_anywhere() { this.T.qualquerUnit = true; },
  *attach_as_command_token(e, c) { this.T.bannerComando = c.carta; const u = this.T.novasUnits.find(u => !u.comando && !u.lealdade && this.H.units.includes(u)); if (u) yield* this.prendeComando(u); },
  *place_token(e, c) { c.unit.marca = c.cor; }, *throw_away_this_unit(e, c) { this.perdeUnit(c.unit); }, *pay_crystal_then() {},
  *pay_card_or_crystal_then(e, c) {
    const H = this.H, l = [...this.maoQf().filter(x => x.key !== 'wound').map(x => ({ texto: this.nome(x), carta: x.key, v: { x } })), ...BASICAS.filter(x => H.cristais[x]).map(cor => ({ texto: tx`Cristal ${COR_M[cor]}`, v: { cor } }))]; if (!l.length) return;
    const v = (yield* this.escolhe(tx('Descartar o quê?'), l)).v; if (v.x) H.descarte.push(this.tira('mao', v.x.id)); else H.cristais[v.cor]--; yield* this.fazer(e.effects, c);
  },
  *soften_reputation_loss(e) { this.T.mascara = { n: e.amount, para: null }; if (this.J.disputa) this.T.mascara.para = (yield* this.escolhe(tx('Se perder Reputation, quem também perde 1?'), [{ texto: tx('Ninguém'), v: null }, ...this.outros.map(o => ({ texto: o.nome, v: o }))])).v; },
  *ignore_reputation() { const T = this.T; T.semReputacao = true; if (T.interagindo) { T.influence = Math.max(0, T.influence - (T.repBonus ?? 0)); T.repBonus = 0; } },
  *sideways_per_command(e) { this.T.lado = { value: e.value + e.each * Math.max(0, this.comandos() - this.H.units.filter(u => this.ocupa(u)).length) }; },
  // ---------- tokens de Skill ----------
  *flip_this_token(e, c) { if (c.skill) c.skill.virada = true; }, *flip_back() {}, *ignore_damage() {}, *ignore_one_wound() {}, *ignore_enemy_wounds() {}, *ignore_that_wound() {}, // ver defende() e recebe()
  *chaos_start(e, c) { const s = c.skill; s.cor = this.rolaDado(); this.trava(); this.diz(tx`Master of Chaos começa no ${COR_M[s.cor]}`); },
  *chaos_advance(e, c) { const o = this.proximoCaos(c.skill, e); c.skill.cor = o.colors[0]; yield* this.fazer(o.effects, c); }, *chaos_idle() {},
  *keep_enemy_token(e, c) { const l = this.T.fichasDerrotadas; if (!l.length) return; const f = (yield* this.escolhe(tx('Guardar qual inimigo derrotado?'), l.map(f => ({ texto: this.nm(f.key), carta: f.key, v: f })))).v; l.splice(l.indexOf(f), 1); const d = this.descarteDe(f), n = d.indexOf(f.key); if (n >= 0) d.splice(n, 1); (c.skill.guardadas ??= []).push({ key: f.key, cor: f.cor, ...(f.fac ? { fac: f.fac } : {}) }); },
  *use_kept_token(e, c) {
    const s = c.skill, f = (yield* this.escolhe(tx('Usar qual inimigo guardado?'), s.guardadas.map(f => ({ texto: this.nm(f.key), carta: f.key, v: f })))).v; s.guardadas.splice(s.guardadas.indexOf(f), 1); this.devolve(f); let d = this.def(f.key); const meio = n => Math.ceil(n / 2);
    if (this.C.fase === 'block') { const r = d.resistances ?? [], q = r.includes('fire'), g = r.includes('ice'); this.T.bloqueio.push({ element: q && g ? 'cold_fire' : q ? 'ice' : g ? 'fire' : 'physical', value: meio(d.armor), c }); return; }
    const inv = d.attacks.find(a => a.summon); if (inv) { const x = this.fichaInvocada({ key: f.key }, inv.summon); this.trava(); this.devolve(x); this.diz(tx`${this.nm(f.key)} invocou ${this.nm(x.key)}`); d = this.def(x.key); } for (const a of d.attacks) this.T.ataque.push({ kind: 'melee', element: a.element, value: meio(a.value), c });
  },
};

/** Métodos que se somam aos da Partida. */
export const METODOS = {
  extra(x) { return (this.config.extras ?? []).includes(x); },
  nomeHab(h) { return nome(`habilidade:${h}`, this.C_.get(`habilidade:${h}`)?.estrutura.name ?? h); },
  nomePilha(c) { return { green: tx('verde'), red: tx('vermelha'), gray: tx('cinza'), violet: tx('violeta'), brown: tx('marrom'), white: tx('branca') }[c]; },
  arcano(i) { return i.hab.includes('arcane_immunity'); },
  /** Restrições escritas no texto: Curse, por exemplo, não alcança fortificados na primeira fase. */
  regrasDe(key) { return this.def(key).modes.flatMap(m => m.effects).filter(e => e.do === 'restriction').map(e => e.rule); },
  proibe(i, c) { return !!c?.regras?.includes('not_fortified_in_ranged') && this.C.fase === 'ranged' && this.camadas(i) > 0; },
  *naFaseDeAtaque(e, c, cond) { if (this.C?.fase === 'attack') yield* this.fazer([e], c); else this.T.naFase.push({ fase: 'attack_phase', efeitos: [e], c, cond }); },
  *escolheAtaque(texto, c, alvo, menos) {
    const l = this.ataquesAbertos().filter(o => !this.imune(o.i, c) && !this.proibe(o.i, c) && (!alvo || o.i === alvo) && o.a !== menos); if (!l.length) return null;
    const o = (yield* this.escolhe(texto, l.map(o => ({ texto: this.nomeAtaque(o), inimigo: o.i.id, v: o })))).v; if (c) { c.alvo = o.i; c.ataque = o.a; if (c.unit) o.i.unitUsada = true; } return o;
  },
  *reduz(n, c, alvo, menos) { const o = yield* this.escolheAtaque(tx`Reduzir qual ataque em ${n}?`, c, alvo, menos); if (o) yield* this.enfraquece(o, n); return o; },
  /** Tira pontos de um ataque; chegando a 0, ele conta como bloqueado. */
  *enfraquece({ i, a }, n) { a.value = Math.max(0, a.value - n); if (!a.value) { a.bloqueado = true; this.diz(tx`${a.nome ?? i.nome}: ataque reduzido a 0`); this.bloqueou(i); } },
  bloqueou(i) { if (i.derrotado || !i.ataques.every(a => a.bloqueado)) return; this.T.bloqueados++; if (i.destruir) this.derrota(i); },
  impede(i) { for (const a of i.ataques) a.fora = true; if (i.provocado) { i.armor += i.provocado; this.anotaArmor(i, tx('ataque impedido'), i.provocado); i.provocado = 0; } },
  baixaArmor(i) { if (i.baixo) { const antes = i.armor; i.armor = Math.max(1, i.armor - i.baixo); this.anotaArmor(i, tx('ataques bloqueados'), i.armor - antes); } i.baixo = 0; },
  adoece() { const c = this.T.doenca; for (const i of this.vivos()) if (i.ataques.length && i.ataques.every(a => a.bloqueado) && !this.arcano(i) && !this.imune(i, c)) { this.anotaArmor(i, this.deOnde(c), Math.min(i.armor, 1) - i.armor); i.armor = Math.min(i.armor, 1); i.baixo = 0; } },
  /** Começo da fase de Attack: Elusive bloqueado mostra o Armor menor, e entram os Ataques que esperavam. */
  comecaAtaque() {
    for (const i of this.vivos()) if (i.baixo && i.ataques.every(a => a.bloqueado)) this.baixaArmor(i); if (this.T.doenca) this.adoece();
    if (this.T.carga) { const so = this.vivos().find(i => i.errante); if (so) this.T.ataque.push({ kind: 'melee', element: 'physical', value: this.T.carga, so, c: {} }); this.T.carga = 0; }
  },
  dominavel(i, n) { const l = i.ataques.filter(a => !a.fora && !a.bloqueado); return !this.arcano(i) && l.length > 0 && l.every(a => !a.invoca) && soma(l.map(a => a.value)) <= n; },
  *escolheParte(l, texto, outra) { if (!l.length) return null; return (yield* this.escolhe(texto, [...l.map(p => ({ texto: `${p.c?.carta ? this.nome(p.c.carta) + ': ' : ''}${golpe(p.kind ?? 'block', p.element)} ${typeof p.value === 'function' ? '5+' : p.value}`, v: p })), ...(outra ? [{ texto: outra, v: null }] : [])])).v; },
  *escolheDado(l, texto) { return l.length ? (yield* this.escolhe(texto, l.map(d => ({ texto: tx`Dado ${COR_M[d.cor]}`, v: d })))).v : null; },
  /** Quais partes do Ataque valem contra este grupo. */
  selecao(g, fase, partes) {
    const lotes = {}; return partes.map((_, n) => n).filter(n => {
      const p = partes[n]; if (fase === 'ranged' && !(p.kind === 'siege' || (p.kind === 'ranged' && !g.some(i => this.camadas(i))))) return false;
      if ((p.so && !(g.length === 1 && g[0] === p.so)) || (p.nao && g.includes(p.nao))) return false; if (p.lote) { lotes[p.lote] = (lotes[p.lote] ?? 0) + 1; if (lotes[p.lote] > g.length) return false; } return true;
    });
  },
  /** De que carta, Skill ou Unit veio esta parte do Ataque. O que vem de um efeito só não se divide entre ataques; os lotes (split_attack) sim. */
  origemAtaque(p) { return p.lote ? p : p.c?.carta ?? p.c?.skill ?? p.c ?? p; },
  /** Regras 16 em diante: cada ataque tem as suas cartas (Ranged and Siege Attack Phase, 7 e 8). Quem derrota um grupo pode deixar fora as que sobram, para atacar outro inimigo. */
  *separa(g, fase, partes, sel) {
    if (this.config.v < 16 || g.some(i => i.lider)) return sel; const T = this.T, resto = this.vivos().filter(i => !g.includes(i) && this.alvejavel(i) && !(fase === 'ranged' && this.camadas(i) > 1)); if (!resto.length) return sel;
    const serve = n => resto.some(i => this.selecao([i], fase, [partes[n]]).length), origem = n => this.origemAtaque(T.ataque[n]), conta = l => this.contaAtaque(g, fase, l.map(n => partes[n]));
    const nomeia = l => { const { c } = T.ataque[l[0]], k = c?.carta ? this.nome(c.carta) : c?.unit ? this.nm(c.unit.key) : c?.skill ? this.nm(c.skill.key) : ''; return `${k ? `${k}: ` : ''}${l.map(n => `${golpe(partes[n].kind, partes[n].element)} ${partes[n].value}`).join(' + ')}`; };
    for (;;) {
      const lotes = [...new Set(sel.map(origem))].map(o => sel.filter(n => origem(n) === o)), livres = lotes.filter(l => l.length < sel.length && l.some(serve) && conta(sel.filter(n => !l.includes(n))).defeated); if (!livres.length) return sel;
      const r = conta(sel), fora = (yield* this.escolhe(tx`Quais cartas entram no ataque a ${g.map(i => i.nome).join(tx(' e '))}? As outras ficam para outro ataque nesta fase.`, [{ texto: tx`Atacar com ${lotes.map(nomeia).join(', ')} (${r.total} de ${r.needed})`, tipo: 'alvo', alvos: g.map(i => i.id), v: null }, ...livres.map(l => ({ texto: tx`Deixar fora: ${nomeia(l)}`, v: l }))])).v; if (!fora) return sel; sel = sel.filter(n => !fora.includes(n));
    }
  },
  /** Defend: cada defensor ainda de pé soma o seu valor ao Armor de um inimigo atacado, uma vez por combate. */
  defensores(g) { return this.vivos().filter(i => i.defende).sort((a, b) => a.defende - b.defende).slice(0, g.length); },
  blocos(o) {
    const lotes = new Set(); return this.T.bloqueio.filter(b => { if ((b.so && b.so !== o.i) || (b.element === 'psychic' && o.a.element !== 'psychic')) return false; if (b.lote) { if (lotes.has(b.lote)) return false; lotes.add(b.lote); } return true; });
  },
  cristaisDe(i) { const r = i.res0 ?? i.res; return ['white', r.includes('fire') && 'red', r.includes('ice') && 'blue', r.includes('physical') && 'green'].filter(Boolean); },
  *premiaDerrota(g, usadas) {
    const T = this.T, l = T.porDerrota.filter(x => usadas.some(p => p.c === x.c)); if (!l.length) return; T.porDerrota = T.porDerrota.filter(x => !l.includes(x));
    for (const { e, c } of l) { if (e.do === 'change_reputation') this.reputacao(e.amount.each * g.length); if (e.do === 'gain_fame') this.fama(e.amount.each * g.length); if (e.do === 'if') yield* this.fazer(e.effects, c); if (e.do === 'crystal_from_defeated') this.cristal(yield* this.escolheCor(tx('Qual cristal você ganha?'), [...new Set(g.flatMap(i => this.cristaisDe(i)))])); }
  },
  *fechaFase() { const T = this.T, g = this.C.derrotadosFase; for (const { e, c } of T.nestaFase.splice(0)) { if (e.do === 'gain_fame') this.fama(e.amount.each * g.length); else for (const i of g) this.cristal(yield* this.escolheCor(tx`${i.nome}: qual cristal você ganha?`, this.cristaisDe(i))); } T.porDerrota = []; },
  /** Token de cada inimigo derrotado: Reputation, ficha de facção e o que estava esperando por isso. */
  espolio(i) {
    const d = this.C_.get(i.key)?.estrutura ?? {}, T = this.T; if (i.soFama) { this.C?.derrotadosFase.push(i); return; } if (d.reputation) this.reputacao(d.reputation); if (d.faction) this.ganhaFicha(d.faction); if (i.f.posse) this.ganhaFicha(i.f.posseDe ?? 'apocalypse_cult');
    if (i.f.id === T.espiada) this.fama(1); if (i.duelo && !i.unitUsada) this.fama(i.duelo); if (i.f.cor || i.f.fac) T.fichasDerrotadas.push(i.f); this.C?.derrotadosFase.push(i);
  },
  ganhaFicha(f) { const p = this.J.pilhaFaccao ??= {}; if (!p[f]?.length) p[f] = this.embaralha([...FACCOES[f], ...FACCOES[f]]); const x = p[f].shift(); this.H.faccao.push(x); this.trava(tx('uma ficha de facção foi revelada')); this.diz(tx`Ganhou a ficha ${this.nm(x)}`); },
  usaFicha(x) { const l = this.H.faccao, c = this.H.compradas; l.splice(l.indexOf(x), 1); if (c?.includes(x)) c.splice(c.indexOf(x), 1); this.T.fichasUsadas.push(x); this.diz(tx`Usou a ficha ${this.nm(x)}`); },
  fichasLivres() { return [...new Set(this.H.faccao)].filter(x => !this.T.fichasUsadas.includes(x)); },
  /** Uma ficha desta cor que não seja de invocador; as que saírem antes dela voltam. */
  fichaSemInvocar(cor) { const fora = []; for (;;) { const f = this.ficha(cor); if (this.def(f.key).attacks.some(a => a.summon) && fora.length < 30) { fora.push(f); continue; } for (const x of fora) this.devolve(x); return f; } },
  /** Ficha que um inimigo invoca: nunca outro invocador e, para inimigos de facção, sempre da mesma facção. */
  fichaInvocada(i, cor) {
    const fac = this.C_.get(i.key)?.estrutura.faction, J = this.J; if (!fac && cor === 'brown') return this.ficha(cor);
    if (J.fac?.[fac]) return this.fichaFac(fac, cor, x => !this.def(x).attacks.some(a => a.summon), true); const serve = x => { const d = this.def(x); return !d.attacks.some(a => a.summon) && (!fac || d.faction === fac); }, p = J.pilhas[cor]; if (!p.some(serve)) p.push(...this.embaralha(J.descartadas[cor].splice(0))); const n = p.findIndex(serve); if (n < 0) return this.fichaSemInvocar(cor); return { id: ++this.ids, key: p.splice(n, 1)[0], cor, visivel: false };
  },
  /** O que os símbolos das expansões mudam num inimigo que entra em combate. */
  ajustaInimigo(i, f, d, o) {
    const b = i.armor - d.armor; if (d.armor_elusive) { i.armor = d.armor_elusive + b; i.ficha = d.armor_elusive; i.baixo = d.armor_elusive - d.armor; } if (d.abilities?.defend) i.defende = d.abilities.defend; if (o.muro) i.muro = true; if (i.hab.includes('unfortified')) { i.local = false; i.muro = false; }
    if (f.posse) { const [, , armor, attack, fame, psi] = POSSES.find(x => x[0] === f.posse); const antes = i.armor; i.armor = Math.max(1, i.armor + armor); this.anotaArmor(i, tx('possuído'), i.armor - antes); i.fame = Math.max(0, i.fame + fame); const a = i.ataques[0]; if (a.invoca) a.mais = attack; else a.value = Math.max(0, a.value + attack); if (psi) i.ataques.push({ value: psi, element: 'psychic', hab: [], nome: `${i.nome}, ${tx('mente')}` }); }
    i.res0 = [...i.res]; return i;
  },
  pegaPosse() { const J = this.J; if (!J.pilhaPosse?.length) J.pilhaPosse = this.embaralha(POSSES.flatMap(x => Array(x[1]).fill(x[0]))); return J.pilhaPosse.shift(); },

  // ---------- dano ----------
  defesas(o, resta) {
    const l = [], fis = o.a.element; for (const s of this.H.skills) { const e = this.def(s.key).modes[0].effects.find(x => x.do === 'ignore_damage'); if (e && !s.usada && !s.virada) { const n = (e.from === 'physical' ? fis === 'physical' : ['fire', 'ice'].includes(fis)) ? e.amount : e.other; l.push({ texto: tx`${this.nm(s.key)}: ignorar ${n} de dano`, v: { s, n } }); } }
    for (const x of this.fichasLivres()) { const v = this.def(x).modes[0].effects[0].do; if (v === 'ignore_one_wound') l.push({ texto: tx`${this.nm(x)}: ignorar 1 Wound`, v: { x, um: 1 } }); if (v === 'ignore_enemy_wounds') l.push({ texto: tx`${this.nm(x)}: ignorar tudo deste inimigo (sem Fame nem Reputation neste combate)`, v: { x, tudo: 1 } }); } return l;
  },
  /** O dano vai para o herói: devolve quantos Wounds ele recebe depois das defesas que quiser usar. */
  *defende(o, resta) {
    const T = this.T, C = this.C, A = this.nv.armor; if (C.anel === o.i) return 0; let evita = 0; if (T.ignoraFerida) { T.ignoraFerida = 0; evita = 1; this.diz(tx('Ignorou o primeiro Wound')); }
    for (;;) {
      const n = Math.ceil(Math.max(0, resta) / A) - evita; if (n <= 0) return 0; const l = this.defesas(o, resta); if (!l.length) return n; const v = (yield* this.escolhe(tx`${this.nomeAtaque(o)}: o herói vai receber ${n} Wound(s)`, [{ texto: tx('Receber'), v: null }, ...l])).v; if (!v) return n;
      if (v.s) { v.s.usada = true; resta -= v.n; this.diz(tx`Usou ${this.nm(v.s.key)}`); } else { this.usaFicha(v.x); if (v.um) evita++; else { C.anel = o.i; C.semFama = true; return 0; } }
    }
  },
  fortitude(u) { return u.banner && !u.banner.virado && this.bannerDe(u).some(e => e.timing === 'attached_unit_would_be_wounded'); },
  perdeUnit(u) { const H = this.H; if (!H.units.includes(u)) return; H.units.splice(H.units.indexOf(u), 1); if (u.ficha) this.devolve(u.ficha); for (const b of [u.banner, u.comando]) if (b) H.descarte.push(b); if (u.quest) { const Q = this.J.q.oferta.find(Q => Q.n === u.quest); u.quest = null; if (Q) this.falhaQuest(Q); } },

  // ---------- Units ----------
  ocupa(u) { return !u.lealdade && !u.comando && !u.comandoQuest; },
  regra(u, r) { return (this.def(u.key).always ?? []).some(e => e.do === 'restriction' && e.rule === r); },
  podeUnit(u) { const C = this.C; if (u.quest && !C?.resgate) return false; return !C || C.units === 'all' || !!u.lealdade || (Array.isArray(C.units) && C.units.includes(u.id)); },
  podeAtivar(u) { return this.podeUnit(u) && !(this.C && ((this.T.semRegulares && this.def(u.key).level < 3) || (this.C.assalto && this.regra(u, 'assault_needs_influence') && !this.C.pagos.includes(u.id)))); },
  precisaPagar(u) { const C = this.C; return !!C && this.podeUnit(u) && !u.feridas && !C.pagos.includes(u.id) && ((this.regra(u, 'damage_needs_influence') && C.fase !== 'attack') || (C.assalto && !u.gasta && this.regra(u, 'assault_needs_influence'))); },
  influenciaNaLuta() { return !!this.C && (this.T.juntando?.tipo === 'misto' || this.H.units.some(u => this.precisaPagar(u)) || (this.C.fase === 'block' && this.ataquesAbertos().some(o => o.a.element === 'psychic'))); },
  pagamentos() { return this.T.influence < 2 || !this.C ? [] : this.H.units.filter(u => this.precisaPagar(u)).map(u => ({ texto: tx`Pagar 2 de Influence a ${this.nm(u.key)}`, paga: u.id })); },
  repInfluencia() { return this.T.semReputacao ? 0 : this.influenciaReputation() ?? 0; },
  /** Preço de uma Unit neste local; null = aqui não dá. */
  precoUnit(x, h) {
    const r = this.def(x).recruit, T = this.T, ic = this.icones(h); let n = r.influence; if (!T.qualquerUnit) { if (h.local === 'refugee_camp') n += Math.min(...r.sites.map(s => ({ keep: 1, mage_tower: 1, monastery: 1, city: 3 }[s] ?? 0))); else if (ic && !r.sites.some(s => ic.includes(s))) return null; }
    if (r.mana && !BASICAS.some(c => this.podePagar([c]))) return null;
    if (r.reputation) { if (T.ajusteRep && T.ajusteRep !== r.reputation) return null; if (!T.ajusteRep && h.local !== 'magical_glade') n += (r.reputation === 'reversed' ? 2 : -1) * (T.repBonus ?? 0); } if (T.semRecrutar) n += 2; if (this.J.qf && this.H.qx.moinho && ['peasants', 'foresters'].includes(x)) n -= 2; return Math.max(0, n);
  },
  *recruta(x, leal, desc) {
    const T = this.T, r = this.def(x).recruit; let cor = null; if (r.mana) { const l = BASICAS.filter(c => this.podePagar([c])); if (!l.length) return false; cor = yield* this.escolheCor(tx('Pagar mana de qual cor?'), l); }
    if (!(yield* this.recebeUnit(x, leal))) return false; const u = this.H.units.at(-1); if (cor) { yield* this.pagar([cor]); u.marca = cor; }
    if (r.reputation) T.ajusteRep = r.reputation; T.qualquerUnit = false; T.semRecrutar = false; T.recrutouPagando = true; if (desc) { T.descontos.splice(T.descontos.indexOf(desc), 1); yield* this.fazer(desc.depois, desc.c); } return true;
  },
  *prendeComando(u) { const b = this.T.bannerComando; if (!b || !(yield* this.escolhe(tx`Prender ${this.nome(b)} em ${this.nomeUnit(u)}, no lugar de um Command token?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) return; for (const z of ['jogo', 'mao']) this.tira(z, b.id); u.comando = b; this.T.bannerComando = null; },
  /** Começo do Round: Banner of Command e Magic Familiars pedem uma decisão. */
  *unitsNoRound() {
    const H = this.H; for (const u of [...H.units]) {
      if (u.comando) { const livre = H.units.filter(x => this.ocupa(x)).length < this.comandos(); if (!(yield* this.escolhe(tx`${this.nome(u.comando)} continua em ${this.nomeUnit(u)}?`, [{ texto: tx('Sim'), v: 1 }, { texto: livre ? tx('Não: volta para o baralho') : tx('Não: volta para o baralho, e a Unit vai embora'), v: 0 }])).v) { H.deck.push(u.comando); u.comando = null; if (!livre) this.perdeUnit(u); } }
      if (!u.marca || !H.units.includes(u)) continue; const l = BASICAS.filter(c => H.cristais[c]), cor = (yield* this.escolhe(tx`${this.nomeUnit(u)}: pagar 1 cristal para ficar?`, [...l.map(c => ({ texto: tx`Cristal ${COR_M[c]}`, v: c })), { texto: tx('Não: a Unit vai embora'), v: null, confirma: 1 }])).v; if (cor) { H.cristais[cor]--; u.marca = cor; } else this.perdeUnit(u);
    }
  },

  // ---------- Skills ----------
  *ganhaSkill(x) { const s = { key: x, virada: false, usada: false }; this.H.skills.push(s); for (const m of this.def(x).modes) yield* this.fazer(m.effects.filter(e => e.event === 'on_gain_skill'), { evento: 'on_gain_skill', skill: s }); },
  skillUsavel(x) { const d = this.def(x), m = d.modes[0]; return !['interactive', 'permanent'].includes(d.usage) && !['puppet_master', 'master_of_chaos'].includes(x) && this.naHora(m) && this.util(m.effects, { skill: { key: x }, cores: [] }); },
  volta(s) { return this.def(s.key).modes[0].effects.find(e => e.do === 'flip_back')?.how; },
  proximoCaos(s, e) { const n = e.order.findIndex(o => o.colors.includes(s.cor)); return e.order[(n + 1) % e.order.length]; },
  *fimDasSkills() {
    for (const s of this.H.skills) { if (s.virada && this.T.descansou && this.volta(s) === 'rested') { s.virada = false; this.diz(tx`Desvirou ${this.nm(s.key)}`); } const e = this.def(s.key).modes[0].effects.find(e => e.do === 'chaos_advance'); if (e && s.cor && !s.usada) { const o = this.proximoCaos(s, e); if ((yield* this.escolhe(tx`${this.nm(s.key)}: avançar sem efeito, do ${COR_M[s.cor]} para o ${COR_M[o.colors[0]]}?`, [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) s.cor = o.colors[0]; } }
  },
  /** Mana Suppression: a primeira mana básica do turno custa outra igual. */
  comMulta(cores) { if (!this.varios || this.T.multas.has('supressao') || !cores.length || !this.noCentro('first_basic_mana_costs_extra').length) return cores; const c = cores.find(x => BASICAS.includes(x)); return c ? [...cores, c] : cores; },
  *reageMana(cor) {
    if (!BASICAS.includes(cor)) return; const s = this.H.skills.find(s => s.key === 'mana_enhancement' && !s.virada && !s.usada && !s.centro && !s.devolver); if (!s || !(yield* this.escolhe(tx`Usar ${this.nm(s.key)}: ganhar 1 cristal ${COR_M[cor]}?`, [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) return;
    s.usada = true; yield* this.fazer(this.def(s.key).modes[0].effects[0].effects, { skill: s, cor, cores: [] });
  },
  /** Shapeshift: as Basic Actions da mão com um valor fixo trocado para outro uso. */
  metamorfoses() {
    const F = this.C?.fase, saida = [], serve = { move: this.utilUm({ do: 'move' }, {}), attack: F === 'attack', block: F === 'block' }, vistas = new Set();
    for (const x of this.H.mao) { const d = this.def(x.key); if (d.type !== 'basic_action' || vistas.has(x.key)) continue; vistas.add(x.key);
      for (const m of d.modes) { if (!this.pagaModo(m)) continue; const listas = m.effects.flatMap((e, n) => e.do === 'choose_one' ? e.options.map(o => [...m.effects.slice(0, n), ...o, ...m.effects.slice(n + 1)]) : n ? [] : [m.effects]);
        for (const l of listas) l.forEach((e, n) => { const v = typeof e.amount === 'number' ? e.amount : e.amount?.base; if (!['move', 'attack', 'block'].includes(e.do) || !v) return;
          for (const para of ['move', 'attack', 'block']) if (para !== e.do && serve[para]) { const el = e.element ?? 'physical', y = para === 'move' ? { do: 'move', amount: v } : para === 'block' ? { do: 'block', element: el, amount: v } : { do: 'attack', kind: 'melee', element: el, amount: v }; saida.push({ x, m, l: l.map((z, i) => i === n ? y : z), texto: `${this.nome(x)}: ${this.frase([e])} → ${this.frase([y])}` }); } }); } }
    return saida;
  },
  trocaveis() { const J = this.J; return this.H.mao.flatMap(x => { const d = this.def(x.key), of = d.type === 'spell' ? 'ofertaSpells' : d.type === 'advanced_action' ? 'ofertaAcoes' : null; return of ? J[of].filter(y => this.def(y).color.some(c => d.color.includes(c))).map(y => ({ x, y, of })) : []; }); },

  // ---------- mapa ----------
  muro(a, b) { return this.J.muros.includes([a, b].sort().join('|')); },
  custoExplora() { return Math.max(0, 2 - this.T.explorarMenos - +this.H.skills.some(s => s.key === 'feral_allies')) * (this.J.explVezes ?? 1); },
  lugaresLivres(raio) { if (this.J.virados) return Object.keys(this.J.virados).map(xy).filter(([a, b]) => { const c = centro(a, b); return [c, ...vizinhos(c)].some(p => distancia(p, this.H.pos) <= raio); }); const J = this.J, extra = !J.baralhoTiles.length, prox = J.baralhoTiles[0] ?? J.reserva[0]; return prox ? this.lugares(this.def(prox).back, extra ? 3 : 2).filter(([a, b]) => { if (!this.cabeAlgum(a, b)) return false; const c = centro(a, b); return [c, ...vizinhos(c)].some(p => distancia(p, this.H.pos) <= raio); }) : []; },
  marcaTile(t, q, r, g = 0) { for (const [a, b] of t.walls ?? []) { const p = s => { const [x, y] = s === 'C' ? [0, 0] : DIR[gira(s, g)]; return k(q + x, r + y); }; this.J.muros.push([p(a), p(b)].sort().join('|')); } },
  *aoAndar() {
    for (const x of [...this.T.aoMover]) { const l = this.maoQf().filter(y => y.key !== 'wound'); if (!l.length) return; const y = (yield* this.escolhe(tx`${this.nome(x.c.carta)}: descartar uma carta por 1 cristal da cor dela?`, [{ texto: tx('Não'), v: null }, ...l.map(y => ({ texto: this.nome(y), carta: y.key, v: y }))])).v; if (!y) continue;
      this.H.descarte.push(this.tira('mao', y.id)); if (x.e.limit === 'once_this_turn') this.T.aoMover.splice(this.T.aoMover.indexOf(x), 1); yield* this.fazer(x.e.effects, { ...x.c, largada: y }); }
  },
  /** Ações que só existem com as expansões, na lista do turno. */
  acoesNovas(h, livre) {
    const l = [], eu = this.eu, H = this.H, jaFui = Object.values(h.marcas ?? {}).includes(eu); if (livre && ['maze', 'labyrinth'].includes(h.local) && !jaFui && Object.keys(h.marcas).length < 3) l.push({ tipo: 'acao', texto: tx`Entrar em ${this.site(h.local)}`, a: 'labirinto' });
    if (livre && ANDARES[h.local] && !jaFui && Object.keys(h.marcas).length < 3) l.push({ tipo: 'acao', texto: tx`Entrar em ${this.site(h.local)}`, a: 'andares' });
    if (livre && h.preso) l.push({ tipo: 'acao', texto: tx`Libertar: ${this.site(h.local)}`, a: 'libertar' }); if (livre && this.clareira(h) && this.J.ofertaUnits.includes('magic_familiars')) l.push({ tipo: 'acao', texto: tx`Recrutar ${this.nm('magic_familiars')} aqui`, a: 'familiares' });
    if (!HABITADOS.includes(h.local) && this.influenciaReputation() !== null && this.fichasLivres().includes('scroll_of_seeking')) l.push({ tipo: 'acao', texto: tx`${this.nm('scroll_of_seeking')}: recrutar como em uma village`, a: 'pergaminho' });
    for (const s of H.skills) if (s.virada && this.volta(s) === 'as_action') l.push({ tipo: 'acao', texto: tx`Desvirar ${this.nm(s.key)}`, a: 'desvirar', s }); return l;
  },
  *fazAcaoNova(o) {
    const H = this.H; if (o.a === 'labirinto') yield* this.labirinto(H.pos); if (o.a === 'andares') yield* this.andares(H.pos); if (o.a === 'desvirar') { o.s.virada = false; this.diz(tx`Desvirou ${this.nm(o.s.key)}`); }
    if (o.a === 'libertar') yield* this.liberta(H.pos); if (o.a === 'enfrentar') yield* this.enfrentaPerseguidores(); if (o.a === 'familiares') yield* this.interage('magical_glade'); if (o.a === 'pergaminho') { this.usaFicha('scroll_of_seeking'); yield* this.interage('village'); }
  },
  /** Maze e labyrinth: 1 Unit, um caminho de 2, 4 ou 6 Move, um inimigo. */
  *labirinto(p) {
    const J = this.J, h = J.mapa[p], T = this.T, H = this.H, maior = h.local === 'labyrinth', us = H.units.filter(u => !u.gasta && !u.feridas); let u = null; if (us.length) u = (yield* this.escolhe(tx('Levar qual Unit?'), [...us.map(u => ({ texto: this.nomeUnit(u), v: u })), { texto: tx('Nenhuma'), v: null }])).v;
    T.podeMover = true; T.labirinto = true; T.move = 0; let caminho = null;
    while (!caminho) { const l = [2, 4, 6].filter(n => h.marcas[n] === undefined && n <= T.move), o = yield* this.janela(tx`${this.site(h.local)}: jogue Move para abrir caminho. Move: ${T.move}`, [...l.map(n => ({ tipo: 'acao', texto: tx`Caminho de ${n}`, n })), { tipo: 'fim', texto: tx('Desistir'), n: 0 }]); if (o) { if (!o.n) break; caminho = o.n; } }
    T.podeMover = false; T.labirinto = false; T.move = 0; if (!caminho) return;
    const f = this.ficha(maior ? 'red' : 'brown'), sobrou = yield* this.combate({ inimigos: [this.monta(f, {})], units: u ? [u.id] : [] }); if (sobrou.length) return this.devolve(f);
    h.marcas[caminho] = this.eu; this.diz(tx`Conquistou: ${this.site(h.local)}`); T.premios.push(PREMIO_CAMINHO[caminho], ...(maior ? [{ item: 'advanced_action', count: 1 }] : []));
  },
  /** Ziggurat e pyramid: em cada andar uma armadilha; depois, lutar e sair, ou subir. */
  *andares(p) {
    const h = this.J.mapa[p], T = this.T, s = h.local, maior = s === 'pyramid'; T.feridasFora = 0;
    for (let n = 0; n < 3; n++) {
      const dados = Array.from({ length: 3 - n }, () => this.rolaDado()); this.trava(tx('dados foram rolados')); const cor = (yield* this.escolhe(tx`${this.site(s)}, andar ${n + 1}: qual armadilha?`, [...new Set(dados)].map(c => { const [v, el, hab] = ARMADILHAS[c]; return { texto: `${COR_M[c]}: ${golpe('melee', el, v + maior)}${hab.length ? ` [${hab.map(x => this.nomeHab(x)).join(', ')}]` : ''}`, v: c }; }))).v, [v, el, hab] = ARMADILHAS[cor];
      const arm = { id: ++this.ids, f: { id: this.ids, key: `local:${s}`, cor: null, visivel: true }, key: `local:${s}`, nome: tx`Armadilha (${COR_M[cor]})`, armadilha: cor, armor: 0, fame: 0, hab: ['arcane_immunity'], res: [], res0: [], ataques: [{ value: v + maior, element: el, hab: [...hab] }], local: false, errante: null, derrotado: false };
      yield* this.combate({ inimigos: [arm], units: 'none', armadilha: true });
      const pode = h.marcas[n + 1] === undefined, sobe = [2, 3].some(x => x > n + 1 && h.marcas[x] === undefined), cores = ANDARES[s], ops = []; if (pode) ops.push({ texto: tx`Lutar contra o inimigo possuído (${this.nomePilha(cores[n])}) e sair`, v: 1 }); if (sobe) ops.push({ texto: tx`Subir para o andar ${n + 2}`, v: 0 }); if (!ops.length) return; if (!(yield* this.escolhe(tx`${this.site(s)}, andar ${n + 1}`, ops)).v) continue;
      const f = this.ficha(cores[n]); f.posse = this.pegaPosse(); const sobrou = yield* this.combate({ inimigos: [this.monta(f, {})], units: 'none' }); if (sobrou.length) { this.devolve(f); return; } h.marcas[n + 1] = this.eu; this.diz(tx`Conquistou: ${this.site(s)}`); T.premios.push(...PREMIO_ANDAR[s][n]); return;
    }
  },

  // ---------- jogadas a mais ----------
  jogadasNovas(põe) {
    const T = this.T, H = this.H, C = this.C;
    for (const x of this.fichasLivres()) { const m = this.def(x).modes[0], c = { ficha: x, cores: [] }; if (this.naHora(m) && this.util(m.effects, c)) põe({ tipo: 'ficha', ficha: x, texto: tx`Ficha ${this.nm(x)}`, detalhe: this.texto(x, 0, m) }, function* () { this.usaFicha(x); if (C) C.comecou = true; yield* this.fazer(m.effects, c); }); }
    if (!C) for (const t of T.trocas) { const l = t.e.per_unit_level ? H.units.filter(u => u.gasta && this.def(u.key).level <= (t.e.effects[0].max_level ?? 9) && this.def(u.key).level * t.e.amount <= T.influence) : T.influence >= t.e.amount && this.util(t.e.effects, t.c) ? [null] : [];
      for (const u of l) põe({ tipo: 'compra', texto: u ? tx`Pagar Influence ${this.def(u.key).level * t.e.amount}: ${this.nomeUnit(u)} fica Ready` : tx`Pagar Influence ${t.e.amount}: ${this.frase(t.e.effects, t.c)}` }, function* () { T.influence -= t.e.amount * (u ? this.def(u.key).level : 1); if (t.e.times === 'once') T.trocas.splice(T.trocas.indexOf(t), 1); if (u) u.gasta = false; else yield* this.fazer(t.e.effects, t.c); }); }
    for (const s of H.skills) if (s.virada && this.volta(s) === 'pay_green' && this.podePagar(['green'])) põe({ tipo: 'skill', skill: s.key, texto: tx`Desvirar ${this.nm(s.key)} (1 mana ${COR_M.green})` }, function* () { yield* this.pagar(['green']); s.virada = false; });
    if (T.arco && C && ['ranged', 'attack'].includes(C.fase)) T.ataque.forEach(p => { if (p.arco || !['ranged', 'siege'].includes(p.kind)) return; const nome = `${golpe(p.kind, p.element)} ${p.value}`; põe({ tipo: 'arco', texto: tx`${nome}: dobrar${p.kind === 'siege' ? tx(' (vira à Distância)') : ''}` }, function* () { p.kind = 'ranged'; p.value *= 2; p.arco = true; }); if (p.kind === 'ranged') põe({ tipo: 'arco', texto: tx`${nome}: virar Ataque de Cerco` }, function* () { p.kind = 'siege'; p.arco = true; }); });
  },
  /** Bônus das expansões sobre um valor que acaba de ser somado. */
  somaNova(stat, n, c) {
    const T = this.T; if (stat === 'move' && c?.carta) for (const r of T.reforcoMove) if (r.resta > 0 && r.de !== c.carta) { n += r.amount; r.resta--; }
    if (stat === 'attack' && c?.carta && T.mira && T.mira.fase === this.C?.fase) { n += T.mira.amount; T.mira = null; } if (stat === 'block' && T.maisBloco) { n += T.maisBloco; T.maisBloco = 0; }
    if (c?.unit && this.varios && ['attack', 'block'].includes(stat)) n = Math.max(0, n - this.noCentro('their_units_weaker').length); return n;
  },
  extraLado(u, x) { const T = this.T; return u === 'move' ? soma(T.reforcoMove.filter(r => r.resta > 0).map(r => r.amount)) : u === 'attack' && T.mira?.fase === 'attack' ? T.mira.amount : u === 'block' ? T.maisBloco : 0; },
  /** O verbo novo serve para alguma coisa agora? undefined = não é um verbo das expansões. */
  utilNovo(e, c) {
    const F = this.C?.fase, T = this.T, H = this.H, abertos = () => this.ataquesAbertos().filter(o => !this.imune(o.i, c)), luta = F === 'ranged' || F === 'block';
    switch (e.do) {
      case 'reduce_one_attack': case 'reduce_two_attacks': return luta && abertos().some(o => !this.proibe(o.i, c)); case 'increase_one_attack': return F === 'block' && abertos().length > 0;
      case 'remove_enemy_ability': return !!this.C && this.vivos().some(i => !this.arcano(i) && (i.res.length || i.hab.some(x => x !== 'unfortified'))); case 'remove_attack_element': return luta && abertos().some(o => !this.arcano(o.i) && !['physical', 'psychic'].includes(o.a.element));
      case 'split_attack': return F === 'ranged' || F === 'attack'; case 'multi_block': case 'psychic_block': case 'add_to_block': return F === 'block'; case 'set_stat': return F === 'block' || (F === 'attack' && this.vivos().some(i => i.ataques.every(a => a.bloqueado)));
      case 'spend_attack_to_stop': return F === 'ranged' && T.ataque.length > 0 && this.vivos().some(i => this.dominavel(i, soma(this.partes().map(p => p.value)))); case 'sacrifice_unit': return luta && H.units.some(u => this.podeUnit(u)); case 'ignore_first_wound': return luta;
      case 'attack_per_wound_taken': return F === 'attack' && this.C.inimigos.some(i => i.feriu); case 'toxin': return T.ataque.some(p => p.element === 'physical'); case 'card_attack_becomes_ranged': return F === 'ranged' && H.mao.some(x => this.temAtaque(x)); case 'add_element': return [...T.ataque, ...T.bloqueio].some(p => p.c?.carta && !p.c.lado && COM[p.element]);
      case 'convert_attacks': return T.ataque.some(p => ['ranged', 'siege'].includes(p.kind)); case 'boost_attack_card': return F === (e.phase === 'ranged_phase' ? 'ranged' : 'attack'); case 'crystals_to_mana': return Math.min(...PARES[e.pair].map(x => H.cristais[x])) > 0;
      case 'jump': return true; case 'explore_free': return T.podeMover && !this.C && !T.labirinto && this.lugaresLivres(e.range).length > 0; case 'peek_token': return !this.C; case 'flip_source_die': return this.J.fonte.some(d => !d.usado && ['gold', 'black'].includes(d.cor));
      case 'use_common_skill': return this.J.skillsComuns.some(x => this.skillUsavel(x)); case 'gain_common_skill': return this.J.skillsComuns.length > 0; case 'swap_skill': return H.skills.length > 0 && this.J.skillsComuns.length > 0; case 'swap_with_offer': return this.trocaveis().length > 0; case 'choose_many': return e.options.some(o => this.util(o, c)); case 'shapeshift': return this.metamorfoses().length > 0;
      case 'recruit_discount': case 'recruit_anywhere': return T.interagindo; case 'pay_card_or_crystal_then': return this.util(e.effects, c) && (this.temCarta() || BASICAS.some(x => H.cristais[x])); case 'soften_reputation_loss': return !this.C && !T.mascara; case 'ignore_reputation': return !this.C && !T.semReputacao && H.reputation < 0; case 'sideways_per_command': return this.usosDeLado().length > 0;
      case 'chaos_advance': return !!c.skill?.cor && this.util(this.proximoCaos(c.skill, e).effects, c); case 'keep_enemy_token': return T.fichasDerrotadas.length > 0; case 'use_kept_token': return !!c.skill?.guardadas?.length && (F === 'block' || F === 'attack');
      case 'while_in_center': return this.varios && e.effects.some(x => x.do === 'first_basic_mana_costs_extra'); case 'by_color': return e.of === 'source_die' ? Object.entries(e.cases).some(([x, l]) => this.J.fonte.some(d => d.cor === x) && this.util(l, c)) : Object.values(e.cases).some(l => this.util(l, c));
      default: return this.utilFas(e, c);
    }
  },
  temAtaque(x) { const v = l => l.some(e => (e.do === 'attack' && e.kind === 'melee') || (e.do === 'choose_one' && e.options.some(v))); return x.key !== 'wound' && acao(this.def(x.key)) && this.def(x.key).modes.some(m => v(m.effects)); },
  fraseNova(e, c) {
    const lista = l => this.frase(l, c); switch (e.do) {
      case 'reduce_one_attack': return tx`ataque inimigo −${e.amount}`; case 'reduce_two_attacks': return tx`dois ataques inimigos −${e.amount}`; case 'increase_one_attack': return tx`ataque inimigo +${e.amount}`; case 'modify': return e.stats.includes('armor') && typeof e.amount === 'number' && e.amount < 0 ? tx`Armor do inimigo ${e.amount}` : e.target === 'other_own_units' ? tx`Attack +${e.amount} nas outras Units` : null;
      case 'remove_enemy_ability': return tx('ignorar uma habilidade'); case 'remove_attack_element': return tx('tirar o elemento de um ataque'); case 'boost_attack_card': return tx`Attack +${e.amount} em uma carta`; case 'multi_block': return `${e.count}× ${golpe('block', e.element)} ${e.amount}`; case 'split_attack': return `${e.count}× ${golpe(e.kind, e.element)} ${e.amount}`; case 'add_to_block': return tx`Bloqueio +${e.amount}`;
      case 'if': if (e.condition === 'least_fame_not_tied') return this.menorFame ? lista(e.effects) : ''; return e.condition === 'no_unit_recruited' ? tx('Influence 3 (sem recrutar)') : ['at_magical_glade', 'at_fortified_site'].includes(e.condition) ? lista(this.condicao(e.condition, c) ? e.effects : e.otherwise) : null; case 'flip_this_token': return tx('virar o token'); case 'ignore_reputation': return tx('ignorar a Reputation'); case 'throw_away_wounds': return tx('jogar fora Wound');
      case 'keep_enemy_token': return tx('guardar um inimigo derrotado'); case 'use_kept_token': return tx('usar um inimigo guardado'); case 'chaos_advance': return c?.skill?.cor ? lista(this.proximoCaos(c.skill, e).effects) : null; case 'recruit_discount': return tx`desconto de ${e.amount} em uma Unit`; case 'pay_card_or_crystal_then': return tx`descartar carta ou cristal: ${lista(e.effects)}`;
      case 'enemy_does_not_attack': return this.semAlvo(e, c) ? e.target === 'unfortified_enemy' ? tx('um inimigo não ataca (SEM EFEITO agora: não vale contra fortificado)') : tx('um inimigo não ataca (SEM EFEITO agora: nenhum pode ser alvo)') : tx('um inimigo não ataca'); case 'destroy': return tx('destruir'); case 'lose_fortification': return tx('tirar a fortificação'); case 'lose_resistance': return tx('tirar as resistências'); case 'gain_cumbersome': return this.nomeHab('cumbersome'); case 'peek_token': return tx('espiar uma ficha'); case 'gain_cristal': return null; case 'shapeshift': return tx('mudar o efeito de uma carta');
      case 'direct_move': return tx`mover direto até ${e.spaces} espaços`; case 'choose_color': return lista(e.effects); case 'when': return e.event === 'target_blocked' ? tx('destruir o inimigo se for bloqueado') : null; case 'redirect_damage': return tx('o dano vai primeiro para esta Unit'); case 'allow_terrain': return tx`entrar em ${nome(`terreno:${e.terrain}`, e.terrain)} por ${e.cost}`; default: return this.fraseFas(e, c);
    }
  },
};
