// Conteúdo criado por fãs: o herói Ymirgh (Planszowy Dobromir) e os cenários da comunidade. Nada disto é oficial.
// Os textos são resumos nossos; os nomes traduzidos vêm de idiomas.json, no repositório privado.
import { nome, tx } from '../idioma.js?v=46'; import { centro, distancia, k, tilesVizinhos, xy } from './mapa.js?v=46'; import { BASICAS, COR_M, FEITOS } from './efeitos.js?v=46'; import { GUERRA } from './quatro.js?v=46';
export const FAS = ['first_conquest', 'the_gauntlet', 'golden_grail', 'chaos_rift', 'fast_forwarded_conquest', 'ultimate_conquest', 'crusader_temple', 'war_of_four'];
/** Cenários de fãs que só existem no solo e no cooperativo, por enquanto. */
export const SEM_DISPUTA = [GUERRA];
export const HEROIS_FAS = ['ymirgh'], CARTAS_DE_FAS = ['axe_throw', 'battle_rage'];
export const AUTOR = { ymirgh: 'Planszowy Dobromir', the_gauntlet: 'Trevin', fast_forwarded_conquest: 'Gene Selfish', ultimate_conquest: 'ArthurDent', crusader_temple: 'Gabik', war_of_four: 'Jesse Stern' };
export const FEITO_POR_FAS = 'Criado por fãs';
/** Pacotes que o cenário sempre usa. */
export const EXIGE = { ultimate_conquest: ['tiles', 'acampamento'] };
const CONQUISTA = ['first_conquest', 'fast_forwarded_conquest', 'ultimate_conquest'], BUSCA = ['golden_grail', 'chaos_rift'], DC = 'dark_crusader', EL = 'elementalist';
const GRUPO = { red: ['red', 'green'], green: ['red', 'green'], white: ['white', 'blue'], blue: ['white', 'blue'] };

/** Como cada cenário funciona nesta versão, em poucas frases nossas. */
export const RESUMO = {
  first_conquest: () => [tx('Uma ponte entre a primeira partida e a conquista completa: 5 Rounds e uma city só.'), tx('Os pontos são contados como na Solo Conquest.')],
  the_gauntlet: () => [tx('O mapa é uma linha reta: atravesse até a city vermelha, no último tile, e compre um Artifact nela.'), tx('A city é amiga. Cada dois orcs rampaging derrotados, e cada draconum, põem um Shield seu nela, o que ajuda na hora de comprar.'), tx('A Tactic do Dummy volta para a oferta; só a sua sai do jogo.'), tx('A partida acaba no fim do turno da compra. Valem Fame e títulos, 10 por entrar na city, 10 pela compra, 40 por Round adiantado, 2 por carta no baralho do Dummy e 5 se o fim do Round não foi anunciado.')],
  golden_grail: () => [tx('O Golden Grail está no fundo do baralho de Artifacts. Ache-o e volte ao portal com ele na mão.'), tx('Em um monastery, uma vez por local: 4 de Influence para ver 3 Artifacts. Em uma mage tower: 4 de Influence para ver 2, mais 1 por mana pago (até 3); se pagar mana, pode revelar também um tile vizinho.'), tx('Nos dois casos, você põe uma carta no topo do baralho e as outras no fundo. Queimar um monastery já pesquisado rende só o Artifact do topo.'), tx('Ruins completadas sem prêmio de Artifact dão pistas: veja 2 Artifacts; a relíquia, se aparecer, fica no topo.'), tx('Ao conquistar uma city você pode saqueá-la: vê 4 Artifacts e fica com 1, mas ela deixa de ser útil.'), tx('Sem o pacote Cartas novas, 8 Wounds entram no baralho de Artifacts. Um Wound ganho como prêmio vale uma Spell da oferta.')],
  chaos_rift: () => [tx('Uma fenda se abriu na city vermelha, no último tile. Conquiste a city e, à noite, faça nela o ritual de selamento como a ação do turno.'), tx`O ritual pede ${nome('space_bending#1', 'Time Bending')} na mão e 13 de mana: 1 preto, 1 dourado e 11 de qualquer tipo, com pelo menos 1 de cada cor básica.`, tx('Time Bending está no fundo do baralho de Spells. Ao ganhar ou comprar uma Spell, você pode jogá-la fora para achar Time Bending, que fica à parte até o seu próximo prêmio de Spell.'), tx('O Amulet of the Sun, que deixa usar mana dourado à noite, está no fundo do baralho de Artifacts. Monasteries, mage towers e ruins ajudam a achá-lo.'), tx('Todos os villages foram queimados: há monstros marrons rampaging neles, 1 nos tiles verdes e 2 nos marrons. Os keeps recrutam também as Units de village.'), tx('De dia, ao lado de um keep e com Move para entrar, você pode negociar: com 8 de Influence, ele é seu sem luta e uma Unit vem de graça.'), tx('A city não é fortificada, tem 1 monstro marrom a mais e não aceita interação. Os inimigos em volta dela têm ataque físico Brutal. A Source tem 1 dado a mais.')],
  fast_forwarded_conquest: () => [tx('Pula o começo da partida: são 3 Rounds, o primeiro é uma noite, e cada um já começa no Level 6.'), tx('Cada um escolhe 3 Skills, ganha 2 Advanced Actions e 2 cristais, e monta o resto com 36 de Influence.'), tx('Algumas Tactics já saíram do jogo antes do começo.'), tx('Os pontos são contados como na conquista oficial do mesmo modo.')],
  ultimate_conquest: () => [tx('A partida mais longa: 12 Rounds e todos os tiles do mapa, sempre com os da Lost Legion e o acampamento de Volkare.'), tx('Cada um usa cada Tactic uma vez só na partida inteira.'), tx('Com o pacote Shades of Tezla ligado, dois líderes esperam nos tiles 3 e 10: Dark Tezla e Tezla’s Spirit. O level deles é o da última city revelada, e é preciso derrotar os dois também.'), tx('Sem esse pacote, basta conquistar todas as cities.')],
  crusader_temple: () => [tx('Complete todas as ruins do mapa. Quando a última for completada, cada um ainda joga um turno.'), tx('Os tiles com ruins entram primeiro no sorteio. A city vermelha é amiga: não tem defensores, e todos podem interagir nela.'), tx('Valem Fame e os títulos de sempre, sem os das cities. No cooperativo, nenhuma Tactic sai do jogo.')],
  war_of_four: () => [tx('Volkare marcha do outro lado do mapa para o portal, com um exército enorme. Derrotem-no antes: se ele entrar no portal, todos perdem. Não há limite de Rounds.'), tx('O norte é dos Dark Crusaders e o sul, dos Elementalists. Na borda do mapa, mais inimigos rampaging são deles. Dois líderes de facção guardam a Necropolis e o Hidden Valley.'), tx('Quem mais ferir um líder até ele cair passa a comandar a facção. As fichas dela no mapa viram seguidores: ninguém mais luta com elas, e elas não atrapalham o caminho.'), tx('No começo de cada Round, o comandante dá ordens: perseguir Volkare ou armar uma emboscada. Quando Volkare topa com seguidores, eles se infiltram no exército dele.'), tx('Na próxima luta com Volkare, os infiltrados se revelam: viram tropas dele ao acaso e as derrubam, enquanto a Fame delas couber na força deles. Uma das viradas pode ser da cor que você quiser. Ninguém ganha Fame por isso.'), tx('O comandante interage na sede da facção, como na city que está embaixo dela, e nos Graveyards do norte ou nas glades do sul. Ali ele recruta seguidores por 3, 5 ou 7 de Influence (um por local e por turno) e compra fichas de facção por 4 (até 3).'), tx('Há duas cities perto do portal. Quando uma é conquistada, Volkare vai até ela antes de ir para o portal. Se ele a atacar e perder menos tropas do que o número de jogadores, a city é destruída; com o triplo, ele ainda recua 1 espaço.'), tx('Se um assalto conjunto não derrubar todas as tropas, quem venceu a sua parte pode assumir a de quem não venceu.'), tx('Graveyards libertados e a Necropolis conquistada também tiram 1 Wound no fim do turno.'), tx('O manual dos fãs não diz como contar pontos. Aqui usamos os de Volkare’s Quest, mais 10 por líder derrotado; vale mesmo é vencer ou perder.')],
};

// ---------- Ymirgh ----------
const um = (do_, x) => [{ do: do_, amount: 1, ...x }], fis = { element: 'physical' }, corpo = { kind: 'melee' };
/** chave: [nome, uso, quando, efeitos, texto, versão]. */
const SKILLS = {
  blood_for_blood: ['Blood for Blood', 'per_round', 'not_in_combat', [{ do: 'sangue_por_sangue' }], 'Uma vez por Round, fora de combate: deixe Ready quantas Units gastas quiser. Receba 1 Wound por Regular Unit e 2 por Elite Unit.'],
  rune_of_fission: ['Rune of Fission', 'per_round', 'any', [{ do: 'parte_cristal' }], 'Uma vez por Round: parta 1 cristal seu em 2 do mesmo grupo. Vermelho e verde formam um grupo; branco e azul, o outro.'],
  mithril_armour: ['Mithril Armour', 'permanent', 'any', [{ do: 'mithril' }], 'Sempre vale: no começo de cada Round, ponha este token em você ou em uma Unit sua. Quem fica com ele tem Armor +1.'],
  cheers_for_our_failures: ['Cheers, for our Failures!', 'per_round', 'any', [{ do: 'brinde' }], 'Uma vez por Round: você e cada outro jogador escolhem uma carta do próprio descarte e a põem no topo do Deed deck. No solo, a Advanced Action do topo do baralho também vai para o topo do baralho do Dummy, a não ser que ele já tenha anunciado o fim do Round.', 'cooperative'],
  master_rune: ['Master Rune of Quebrith the Mad', 'per_round', 'any', [{ do: 'runa_mestra' }], 'Uma vez por Round: use a Skill de outro jogador como se fosse sua, mesmo já usada. Não vale para Skills interativas nem para Bonds of Loyalty. O dono fica sem ela até o começo do seu próximo turno; aí ela volta pronta para uso.', 'competitive'],
  dwarven_trails: ['Dwarven Trails', 'per_turn', 'moving', [{ do: 'move_cost', terrains: ['hills'], set_to: 2, duration: 'this_turn' }, { do: 'allow_terrain', terrain: 'mountain', cost: 3, safe: true }, { do: 'if', condition: 'end_turn_in_mountains', effects: [{ do: 'gain_crystal', color: BASICAS, amount: 1 }] }], 'Uma vez por turno: entre em Hills por 2 de Move e em Mountains por 3. Se terminar o turno em uma Mountain, ganhe 1 cristal básico. Mountains são sempre seguras para você.'],
  unyielding_will: ['Unyielding Will', 'per_round', 'any_player_turn', [{ do: 'draw_cards', amount: 1 }, { do: 'gain_crystal', color: ['red', 'white'], amount: 1 }], 'Uma vez por Round: compre 1 carta e ganhe 1 cristal vermelho ou branco.'],
  runic_force: ['Runic Force', 'per_round', 'not_in_combat', [{ do: 'choose_one', options: [[{ do: 'heal', amount: 1 }], [{ do: 'pay_mana_then', colors: ['green'], effects: [{ do: 'heal', amount: 2 }] }]] }, { do: 'flip_back', how: 'as_action' }], 'Uma vez por Round: Heal 1, ou pague 1 mana verde por Heal 2. Você pode desvirar esta Skill como a ação do turno, mas não curar com ela duas vezes no mesmo turno.'],
  brawn: ['Brawn', 'per_turn', 'any', [{ do: 'choose_one', options: [um('move'), um('influence'), um('block', fis), um('attack', { ...fis, ...corpo })] }], 'Uma vez por turno: Move 1, Influence 1, Bloqueio 1 ou Ataque 1.'],
  death_to_runes: ['Death to…', 'per_turn', 'in_combat', [{ do: 'choose_one', options: [[{ do: 'block', amount: 2, ...fis }], [{ do: 'attack', amount: 2, ...fis, ...corpo }], ...[['blue', 'ice'], ['red', 'fire']].flatMap(([cor, element]) => [[{ do: 'pay_mana_then', colors: [cor], effects: [{ do: 'block', amount: 2, element }] }], [{ do: 'pay_mana_then', colors: [cor], effects: [{ do: 'attack', amount: 2, element, ...corpo }] }]])] }], 'Uma vez por turno: Bloqueio 2 ou Ataque 2. Pague 1 mana azul para ele ser de Gelo, ou 1 vermelho para ser de Fogo.'],
  dwarven_craft: ['Dwarven Craft', 'one_time', 'any', [{ do: 'forja' }], 'Uma vez na partida: pague 1 mana dourado de dia, ou 1 preto à noite, e descarte uma carta da mão que não seja Wound. Compre 2 Artifacts, ponha 1 no topo do seu Deed deck e devolva o outro. Depois este token sai do jogo.'],
};
export const CARTAS_FAS = [
  { key: 'heroi:ymirgh', name: 'Ymirgh', item: 34, grupo: 'Heróis', conjunto: FEITO_POR_FAS, modos: [], estrutura: { key: 'heroi:ymirgh', kind: 'hero', name: 'Ymirgh', dummy_crystals: ['white', 'white', 'red'], deck: { rage: 1, battle_rage: 1, determination: 1, swiftness: 1, axe_throw: 1, march: 2, stamina: 2, tranquility: 1, promise: 1, threaten: 1, crystallize: 1, mana_draw: 1, concentration: 1, improvisation: 1 } } },
  ...Object.entries(SKILLS).map(([key, [name, usage, timing, effects, texto, version]]) => ({ key, name, grupo: 'Cartas', conjunto: FEITO_POR_FAS, modos: [{ titulo: '', get texto() { return tx(texto); }, get texto_pt() { return tx(texto); } }], estrutura: { key, name, type: 'skill', hero: 'Ymirgh', usage, color: 'none', ...(version ? { version } : {}), modes: [{ mode: 'ability', get text() { return tx(texto); }, cost: 'free', timing, effects }] } })),
];
Object.assign(FEITOS, {
  *sangue_por_sangue() {
    for (;;) { const l = this.H.units.filter(u => u.gasta), n = u => this.def(u.key).level >= 3 ? 2 : 1; if (!l.length) return; const u = (yield* this.escolhe(tx('Deixar qual Unit Ready?'), [...l.map(u => ({ texto: tx`${this.nomeUnit(u)}: receber ${n(u)} Wound(s)`, carta: u.key, v: u })), { texto: tx('Parar'), v: null }])).v; if (!u) return; u.gasta = false; yield* this.ferir(n(u)); }
  },
  *parte_cristal() {
    const C = this.H.cristais, l = BASICAS.filter(c => C[c]); if (!l.length) return; const c = yield* this.escolheCor(tx('Partir qual cristal?'), l), [a, b] = GRUPO[c];
    const v = (yield* this.escolhe(tx('Em quais cristais?'), [[a, a], [b, b], [a, b]].map(v => ({ texto: v.map(x => COR_M[x]).join(' + '), v })))).v; C[c]--; for (const x of v) this.cristal(x);
  },
  *mithril() {},
  *brinde() {
    const J = this.J; for (const o of [this.H, ...this.outros.filter(o => !o.fora)]) { if (!o.descarte.length) continue; yield* this.noLugarDe(o, function* () { const x = (yield* this.escolhe(tx('Cheers, for our Failures!: qual carta do seu descarte vai para o topo do Deed deck?'), o.descarte.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; this.tira('descarte', x.id); o.deck.unshift(x); }); }
    if (!this.varios && J.dummy && J.anunciado !== 'dummy' && J.baralhoAcoes.length) { const x = J.baralhoAcoes.shift(); J.dummy.deck.unshift(x); this.trava(); this.diz(tx`${this.nm(x)} foi para o topo do baralho do Dummy`); }
  },
  *runa_mestra() {
    const l = this.runaveis(); if (!l.length) return; const { h, s } = (yield* this.escolhe(tx('Usar a Skill de quem?'), l.map(v => ({ texto: `${v.h.nome}: ${this.nm(v.s.key)}`, skill: v.s.key, v })))).v;
    s.virada = true; s.runa = this.eu; this.diz(tx`Usou ${this.nm(s.key)}, de ${h.nome}`); yield* this.fazer(this.def(s.key).modes[0].effects, { skill: { key: s.key }, cores: [], regras: this.regrasDe(s.key) });
  },
  *forja(e, c) {
    const l = this.maoQf().filter(x => x.key !== 'wound'); if (!l.length) return; yield* this.pagar([this.noite ? 'black' : 'gold']); const x = (yield* this.escolhe(tx('Descartar qual carta?'), l.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; this.H.descarte.push(this.tira('mao', x.id));
    yield* this.premio({ item: 'artifact', count: 1 }); const s = this.H.skills; if (s.includes(c.skill)) s.splice(s.indexOf(c.skill), 1);
  },
});

export const METODOS_FAS = {
  runaveis() { return this.outros.flatMap(h => h.skills.filter(s => !['bonds_of_loyalty', 'master_rune'].includes(s.key) && this.def(s.key).usage !== 'one_time' && this.skillUsavel(s.key)).map(s => ({ h, s }))); },
  utilFas(e) {
    const H = this.H; switch (e.do) {
      case 'sangue_por_sangue': return H.units.some(u => u.gasta); case 'parte_cristal': return BASICAS.some(c => H.cristais[c]); case 'brinde': return H.descarte.length > 0; case 'runa_mestra': return this.runaveis().length > 0;
      case 'forja': return this.temCarta() && this.podePagar([this.noite ? 'black' : 'gold']) && this.J.baralhoArtefatos.length > 0; default: return undefined;
    }
  },
  fraseFas(e) { return { sangue_por_sangue: tx('deixar Units Ready, com Wounds'), parte_cristal: tx('partir 1 cristal em 2'), brinde: tx('carta do descarte para o topo do Deed deck'), runa_mestra: tx('usar a Skill de outro jogador'), forja: tx('forjar um Artifact') }[e.do] ?? null; },
  /** Começo de cada turno: a Master Rune volta para o dono, e as montanhas são seguras para quem conhece as trilhas. */
  abreFas() { for (const h of this.outros) for (const s of h.skills) if (s.runa === this.eu) { delete s.runa; s.virada = s.usada = false; } if (this.H.skills.some(s => s.key === 'dwarven_trails')) this.T.seguros.push('mountain'); if (this.J.fa) this.confereGraal(); },
  *roundFas() {
    const H = this.H; for (const s of H.skills) delete s.runa; H.mithril = null; if (!H.skills.some(s => s.key === 'mithril_armour')) return;
    H.mithril = (yield* this.escolhe(tx`${this.nm('mithril_armour')}: Armor +1 para quem neste Round?`, [{ texto: tx('Para o herói'), v: 'heroi' }, ...H.units.map(u => ({ texto: this.nomeUnit(u), carta: u.key, v: u.id }))])).v;
  },

  // ---------- preparação dos cenários ----------
  preparaFas(par, X) {
    const J = this.J, cen = this.config.cenario, fa = J.fa = { cen, noite: cen === 'fast_forwarded_conquest', semDescarte: ['ultimate_conquest', 'crusader_temple'].includes(cen) || (cen === 'fast_forwarded_conquest' && par.players === 4), orcs: 0, guardados: 0 };
    if (cen === GUERRA) return this.preparaQuatro();
    if (['the_gauntlet', 'crusader_temple'].includes(cen)) J.amigas = true; if (cen === 'chaos_rift') J.nDados++;
    fa.reliquia = { golden_grail: 'golden_grail', chaos_rift: 'amulet_of_the_sun' }[cen]; if (fa.reliquia) { fa.feridas = J.baralhoArtefatos.length < 20; J.baralhoArtefatos = J.baralhoArtefatos.filter(x => x !== fa.reliquia); }
    if (cen === 'chaos_rift') { const n = J.ofertaSpells.indexOf('space_bending'); if (n >= 0) J.ofertaSpells.splice(n, 1); J.baralhoSpells = J.baralhoSpells.filter(x => x !== 'space_bending'); if (n >= 0) J.ofertaSpells.push(J.baralhoSpells.shift()); }
    if (cen === 'ultimate_conquest' && X.includes('tezla')) {
      const z = J.tz = { cen, lideres: {}, cemiterios: 0, selados: 0, partes: 0, alvo: 0 };
      for (const [fac, cor, titulo] of [[DC, 'red', 'Dark Tezla'], [EL, 'green', 'Tezla\'s Spirit']]) { const key = `lider:${fac}`; z.lideres[fac] = { fac, key, cor, level: J.niveis[0], tirados: 0, marcas: {}, pos: null, derrotado: false }; this.C_.set(key, { key, modos: [], estrutura: { get name() { return tx(titulo); }, faction: fac, color: 'red', armor: 0, fame: 3, attacks: [], abilities: {} } }); }
    }
  },
  /** O baralho de tiles de cada cenário; null = a regra comum serve. */
  tilesFas(par, verdes, cid, sem) {
    if (this.J.qt) return; const J = this.J, cen = J.fa.cen, tem = (x, l) => Object.values(this.def(x).spaces).some(s => l.includes(s.site)), num = x => +this.def(x).number, prefere = (l, f) => [...l.filter(f), ...l.filter(x => !f(x))]; let fim = null;
    if (BUSCA.includes(cen)) { const f = x => tem(x, ['monastery', 'mage_tower']), a = verdes.filter(f), b = verdes.filter(x => !f(x)), v = this.embaralha([...a.slice(0, 4), ...b.slice(0, 3)]); verdes = [...v, ...verdes.filter(x => !v.includes(x))]; }
    if (cen === 'the_gauntlet') { verdes = verdes.filter(x => num(x) !== 11); const l = sem.filter(x => [2, 4, 9, 10].includes(num(x))); sem = [...l, ...sem.filter(x => !l.includes(x))]; }
    if (cen === 'crusader_temple') { const f = x => tem(x, ['ancient_ruins']); verdes = prefere(verdes, f); verdes = [...this.embaralha(verdes.slice(0, par.countryside)), ...verdes.slice(par.countryside)]; sem = prefere(sem, f); }
    if (['the_gauntlet', 'chaos_rift', 'crusader_temple'].includes(cen)) cid = prefere(cid, x => x === 'tile:core-8'); if (['the_gauntlet', 'chaos_rift'].includes(cen)) fim = cid[0];
    if (cen === 'ultimate_conquest') { J.baralhoTiles = [...verdes.slice(0, par.countryside), ...this.embaralha([...verdes.slice(par.countryside), ...sem, ...cid])]; J.reserva = []; return; }
    J.baralhoTiles = [...verdes.slice(0, par.countryside), ...this.embaralha([...(fim ? [] : cid.slice(0, par.core_city)), ...sem.slice(0, par.core_non_city)]), ...(fim ? [fim] : [])]; J.reserva = cen === 'the_gauntlet' ? [] : [...this.embaralha(verdes.slice(par.countryside)), ...sem.slice(par.core_non_city)];
    if (cen === 'crusader_temple') J.fa.alvo = J.baralhoTiles.flatMap(x => Object.values(this.def(x).spaces)).filter(s => s.site === 'ancient_ruins').length;
  },
  /** Depois do mapa e do começo em Level alto: Tactics que já saíram, relíquias no fundo dos baralhos e o que se decide antes do primeiro Round. */
  *prontoFas() {
    const J = this.J, fa = J.fa, tira = (periodo, n) => { const l = this.embaralha(J.taticas.filter(x => this.def(x).period === periodo)).slice(0, n); J.taticas = J.taticas.filter(x => !l.includes(x)); };
    if (fa.cen === 'fast_forwarded_conquest') { const [d, n] = !this.varios ? [4, 2] : J.coop && !fa.semDescarte ? [2, 1] : [0, 0]; if (d) { tira('day', d); tira('night', n); } }
    if (fa.reliquia) J.baralhoArtefatos = [...this.embaralha([...J.baralhoArtefatos, ...Array(fa.feridas ? 8 : 0).fill('wound')]), fa.reliquia];
    if (fa.cen !== 'chaos_rift') return; J.baralhoSpells.push('space_bending'); this.H = J.herois[0]; this.T = this.novoTurno();
    const l = this.lugares('green', 2), [a, b] = (yield* this.escolhe(tx('Você já explorou a região: revelar mais um tile onde?'), l.map(v => ({ texto: tx('Revelar aqui'), espaco: centro(...v), v })))).v; this.poeTile(J.baralhoTiles.shift(), a, b); this.trava(tx('um tile foi revelado'));
    if ((yield* this.escolhe(tx('Ouvir os refugiados? Você vê 4 Artifacts, põe 1 no topo do baralho e os outros no fundo.'), [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) yield* this.pesquisa(4);
  },
  /** O que os cenários mudam num espaço recém-revelado. Devolve true se já resolveu o espaço. */
  poeFas(h, p, e, t, s, a, b) {
    if (this.J.qt) return this.poeQuatro(h, p, e, t, a, b);
    const J = this.J, fa = J.fa, põe = (cor, visivel, x) => { const f = Object.assign(this.ficha(cor), { visivel }, x); h.inimigos.push(f); return f; }, solta = (cor, x) => { this.marcaErrante(põe(cor, true, x)); };
    if (fa.cen === 'the_gauntlet' && e.site === 'city') { J.citiesReveladas++; J.cityNova = true; h.amiga = h.escudo = true; h.fichas = Array(fa.guardados).fill(0); fa.guardados = 0; return true; }
    if (fa.cen === 'ultimate_conquest' && J.tz && s === 'C' && t.group === 'core_non_city' && [3, 10].includes(+t.number)) {
      const fac = +t.number === 3 ? DC : EL, ld = J.tz.lideres[fac]; ld.level = J.niveis[Math.max(0, Math.min(J.niveis.length, J.citiesReveladas) - 1)]; ld.pos = p; Object.assign(h, { local: fac === DC ? 'necropolis' : 'hidden_valley', lider: fac, guardado: true, custo: 2 });
      this.fichasDoLider(fac, ld.level).forEach((n, i) => { for (; n > 0; n--) põe(['green', 'brown', 'red'][i], true); }); return true;
    }
    if (fa.cen !== 'chaos_rift') return false;
    if (e.site === 'village') { h.local = null; h.queimada = true; h.solto = true; for (let n = t.back === 'brown' ? 2 : 1; n > 0; n--) solta('brown'); return true; }
    if (t.group !== 'core_city') return false;
    if (e.site === 'city') { J.citiesReveladas++; J.cityNova = true; h.level = J.niveis[0]; h.fichas = []; for (const [cor, n] of [...Object.entries(this.guarnicao(e.colors[0], h.level)), ['brown', 1]]) for (let i = 0; i < n; i++) põe(cor, false); return true; }
    if (e.site === 'draconum') { solta('red', { brutal: true }); return true; } if (e.site === 'crystal_mine') { h.solto = true; solta('red', { brutal: true }); return true; } if (!e.site) { h.solto = true; solta('brown', { brutal: true }); return true; } return false;
  },
  /** Todos os inimigos rampaging de um espaço. Só na Chaos Rift um espaço pode ter mais de um. */
  montaErrantes(p) {
    const J = this.J; if (J.fa?.cen !== 'chaos_rift') return [this.montaErrante(p)]; const muro = this.muro(this.H.pos, p);
    return J.mapa[p].inimigos.map(f => { const i = this.monta(f, { errante: p, muro }); if (f.brutal) for (const a of i.ataques) if (a.element === 'physical' && !a.hab.includes('brutal')) a.hab.push('brutal'); return i; });
  },

  // ---------- durante a partida ----------
  confereGraal() { const fa = this.J.fa, H = this.H; if (fa.cen === 'golden_grail' && !fa.venceu && this.J.mapa[H.pos].local === 'portal' && H.mao.some(x => x.key === 'golden_grail')) { fa.venceu = true; this.diz(tx('Voltou ao portal com o Golden Grail!'), true); } },
  chegouFas(h) { const fa = this.J.fa; if (fa.cen === 'the_gauntlet' && h.local === 'city') fa.entrou = true; this.confereGraal(); },
  /** Gauntlet: a cada dois orcs rampaging, e a cada draconum, um Shield seu na city. */
  escudoGauntlet(cor) {
    const J = this.J, fa = J.fa; if (fa.cen !== 'the_gauntlet') return; if (cor !== 'red' && ++fa.orcs % 2) return; const c = Object.values(J.mapa).find(h => h.local === 'city'); if (c) c.fichas.push(0); else fa.guardados++; this.diz(tx('Um Shield seu vai para a city vermelha'));
  },
  /** Vê as cartas do topo do baralho de Artifacts: uma volta para o topo e as outras vão para o fundo. */
  *pesquisa(n) { const d = this.J.baralhoArtefatos, l = d.splice(0, n); if (!l.length) return; this.trava(tx('você viu Artifacts do baralho')); const x = (yield* this.escolhe(tx('Qual Artifact fica no topo do baralho?'), l.map(x => ({ texto: this.nm(x), carta: x, confirma: 1, v: x })))).v; l.splice(l.indexOf(x), 1); d.unshift(x); d.push(...l); },
  *pistasNasRuins() {
    const T = this.T, d = this.J.baralhoArtefatos, r = this.J.fa.reliquia; for (; T.pistas > 0; T.pistas--) {
      if (!d.length || !(yield* this.escolhe(tx('Procurar pistas nas ruins? Você vê 2 Artifacts: a relíquia, se estiver entre eles, fica no topo do baralho; o resto vai para o fundo.'), [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) continue;
      const l = d.splice(0, 2), achou = l.includes(r); this.trava(); d.push(...l.filter(x => x !== r)); if (achou) d.unshift(r); this.diz(tx`Pistas nas ruins: ${l.map(x => this.nm(x)).join(', ')}`);
    }
  },
  /** Recompensa em Artifacts nos cenários de busca: um Wound no baralho vale um Spell da oferta. */
  *premioArtefatos({ count, um, de }) {
    const J = this.J, d = J.baralhoArtefatos, l = d.splice(0, um ? 1 : de ?? count + 1); if (!l.length) return; this.trava();
    for (let n = Math.min(um ? 1 : count, l.length); n > 0; n--) { const x = (yield* this.escolhe(tx('Recompensa: ficar com qual?'), l.map(x => ({ texto: x === 'wound' ? tx('Wound: vale uma Spell da oferta') : this.nm(x), carta: x, faz: x === 'wound' ? undefined : this.ficar(x), v: x })))).v; if (x !== 'wound') { l.splice(l.indexOf(x), 1); this.H.deck.unshift(this.nova(x)); } else { yield* this.premio({ item: 'spell', count: 1 }); if (l.every(x => x === 'wound')) break; l.splice(l.indexOf(x), 1); d.push(x); } }
    d.push(...l);
  },
  *premioSpell() {
    const J = this.J, fa = J.fa, o = [...J.ofertaSpells, ...(fa.ritual ? ['space_bending'] : [])]; if (!o.length) return; const x = (yield* this.escolhe(tx`Recompensa: escolha ${tx('uma Spell')}`, o.map(x => ({ texto: this.nm(x), carta: x, faz: this.ficar(x), v: x })))).v;
    if (fa.ritual && x === 'space_bending') fa.ritual = false; else { this.tiraOferta('spell', x); if (yield* this.trocaPorRitual(x)) return; } this.H.deck.unshift(this.nova(x)); this.trava();
  },
  /** Chaos Rift: a Spell ganha pode ser jogada fora para achar Time Bending no baralho. */
  *trocaPorRitual(x) {
    const J = this.J, d = J.baralhoSpells; if (J.fa?.cen !== 'chaos_rift' || x === 'space_bending' || !d.includes('space_bending')) return false;
    if (!(yield* this.escolhe(tx`Jogar fora ${this.nm(x)} para procurar ${this.nm('space_bending', 1)}? Ela fica à parte, e você pode pegá-la na próxima vez que ganhar uma Spell como recompensa.`, [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) return false;
    d.splice(d.indexOf('space_bending'), 1); J.fa.ritual = true; this.diz(tx`Achou ${this.nm('space_bending', 1)}`, true); return true;
  },
  opsFas(põe, h) {
    if (!BUSCA.includes(this.J.fa.cen) || h.buscado) return;
    if (h.local === 'monastery') põe(tx('Procurar nos textos antigos: ver 3 Artifacts'), 4, function* () { h.buscado = true; yield* this.pesquisa(3); return true; });
    if (h.local === 'mage_tower') põe(tx('Ritual de vidência: ver 2 Artifacts, mais 1 por mana (até 3)'), 4, function* () {
      h.buscado = true; let n = 0; for (; n < 3; n++) { const l = [...BASICAS, 'gold', 'black'].filter(c => this.podePagar([c])); if (!l.length) break; const c = (yield* this.escolhe(tx`Pagar 1 mana para ver mais 1 Artifact? (já pagou ${n})`, [...l.map(c => ({ texto: tx`Pagar mana ${COR_M[c]}`, cor: c, v: c })), { texto: tx('Não pagar'), v: null }])).v; if (!c) break; yield* this.pagar([c]); }
      yield* this.pesquisa(2 + n); if (n) yield* this.exploraAoLado(); return true;
    });
  },
  *exploraAoLado() {
    const J = this.J, t = Object.keys(J.tiles).map(xy).find(([a, b]) => distancia(centro(a, b), this.H.pos) <= 1), viz = new Set(tilesVizinhos(...t).map(x => k(...x))), l = this.lugaresLivres(99).filter(x => viz.has(k(...x))); if (!l.length) return;
    const v = (yield* this.escolhe(tx('O ritual mostra o caminho: revelar um tile vizinho?'), [...l.map(v => ({ texto: tx('Revelar aqui'), espaco: centro(...v), v })), { texto: tx('Não revelar'), v: null }])).v; if (v) yield* this.explora(...v, 0);
  },
  *saqueiaCity(h) {
    if (this.J.fa.cen !== 'golden_grail') return; if (!(yield* this.escolhe(tx('Saquear a city? Você vê 4 Artifacts e fica com 1, mas não poderá interagir aqui, e ela não aumenta a sua mão. A escolha é definitiva.'), [{ texto: tx('Não'), v: 0 }, { texto: tx('Saquear'), v: 1 }])).v) return;
    h.saqueada = true; this.T.premios.push({ item: 'artifact', count: 1, de: 4 }); this.diz(tx('Saqueou a city'));
  },
  // ---------- Chaos Rift ----------
  jogadasFas(põe) {
    const J = this.J; if (J.fa.cen !== 'chaos_rift' || this.C || !J.baralhoUnits.regular.length) return;
    for (const x of new Set(J.ofertaUnits)) { const d = this.def(x); if (d.type !== 'unit' || !d.recruit.sites.length || !d.recruit.sites.every(s => s === 'city')) continue; põe({ tipo: 'acao', texto: tx`Trocar ${this.nm(x)} da oferta por uma Regular Unit` }, function* () { J.ofertaUnits.splice(J.ofertaUnits.indexOf(x), 1); J.baralhoUnits[d.level >= 3 ? 'elite' : 'regular'].push(x); this.poeUnit('regular'); this.trava(); }); }
  },
  /** Quanto mana dá para gastar de uma vez agora. */
  manaTotal() { const l = this.fontes(), n = t => l.filter(f => f.tipo === t).length, d = this.T.semDado ? 0 : Math.min(Math.max(0, this.T.dados), new Set(l.filter(f => f.tipo === 'dado').map(f => f.d)).size); return n('infinita') ? 99 : n('ficha') + n('guardado') + n('cristal') + d; },
  podeSelar() { const J = this.J, h = J.mapa[this.H.pos]; return h.local === 'city' && !!h.escudo && J.noite && this.H.mao.some(x => x.key === 'space_bending') && this.manaTotal() >= 13 && this.podePagar(['black', 'gold', ...BASICAS]); },
  acoesFas(h, livre) {
    const J = this.J, T = this.T, l = []; if (J.fa.cen !== 'chaos_rift' || !livre) return l; if (this.podeSelar()) l.push({ tipo: 'acao', texto: tx('Ritual de selamento: fechar a fenda (13 de mana)'), a: 'selar' });
    if (!J.noite && this.influenciaReputation() !== null) for (const p of this.noAlcance(this.H.pos)) { const v = J.mapa[p], c = v?.local === 'keep' && !v.escudo ? this.custo(p) : null; if (c !== null && c <= T.move && !this.provoca(this.H.pos, p).length) l.push({ tipo: 'acao', texto: tx`Negociar com ${this.nomeEspaco(p)}: 8 de Influence (entrar custa ${c})`, a: 'negociar', p, espaco: p }); } return l;
  },
  *fazAcaoFas(o) { if (o.a === 'selar') yield* this.sela(); if (o.a === 'negociar') yield* this.negocia(o.p); },
  *sela() {
    const T = this.T; yield* this.pagar(['black', 'gold', ...BASICAS]); const ordem = ['infinita', 'ficha', 'guardado', 'dado', 'cristal'];
    for (let n = 0; n < 7; n++) { const l = this.fontes().filter(f => !f.curinga && (f.tipo !== 'dado' || (T.dados > 0 && !T.semDado))).sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo)); if (!l.length) break; this.gasta(l[0]); }
    const x = this.H.mao.find(x => x.key === 'space_bending'); this.tira('mao', x.id); this.H.jogo.push(x); T.jogou = true; this.J.fa.selou = true; this.diz(tx('A fenda foi selada!'), true);
  },
  *negocia(p) {
    const J = this.J, H = this.H, T = this.T, de = H.pos, h = J.mapa[p]; H.pos = p; T.move = 0; T.interagindo = T.recrutando = true; T.influence = T.repBonus = this.repInfluencia(); this.diz(tx('Começou a negociar com o keep')); let fez = false;
    for (;;) { const o = yield* this.janela(tx`Negociação: junte 8 de Influence. Influence: ${T.influence}`, [...(T.influence >= 8 ? [{ tipo: 'acao', texto: tx('Fechar o acordo (8)'), v: 1 }] : []), { tipo: 'fim', texto: tx('Desistir e voltar'), v: 0 }]); if (o) { fez = !!o.v; break; } }
    T.influence = 0; T.interagindo = false; if (!fez) { T.recrutando = false; H.pos = de; this.diz(tx('A negociação falhou: voltou ao espaço anterior')); return; } h.inimigos = []; T.caminho.push(de); T.moveu = true; this.conquista(p); yield* this.revelaVizinhos();
    const l = J.ofertaUnits.filter(x => { const d = this.def(x); return d.type === 'unit' && !d.recruit.interaction_only && d.recruit.sites.some(s => ['keep', 'village'].includes(s)); }); if (l.length) { const x = (yield* this.escolhe(tx('Uma Unit quer ajudar você, de graça'), [...l.map(x => ({ texto: this.nm(x), carta: x, v: x })), { texto: tx('Nenhuma'), v: null }])).v; if (x) yield* this.recebeUnit(x); } T.recrutando = false;
  },
  // ---------- Tactics da Ultimate Conquest ----------
  /** Cada herói usa cada Tactic uma vez só na partida; o Dummy fica com uma das que sobrarem. */
  *tacticsUltimate(disp, ops, pega) {
    const J = this.J; for (const e of [...J.ordem].filter(e => !J.herois[e].fora).reverse().sort((a, b) => J.herois[a].fame - J.herois[b].fame)) {
      const H = this.H = J.herois[e]; this.T = this.novoTurno(); H.taticasUsadas ??= []; const novas = disp.filter(x => !H.taticasUsadas.includes(x)), t = (yield* this.escolhe(tx('Escolha a sua Tactic'), ops(novas.length ? novas : disp))).v; disp.splice(disp.indexOf(t), 1); H.taticasUsadas.push(t); H.tatica = { key: t, virada: false }; this.diz(tx`Tactic: ${this.nm(t)}`); yield* pega.call(this, t);
    }
    if (J.dummy) { J.dummy.tatica = disp[this.sorteia(disp.length)]; this.diz(tx`Dummy ficou com a Tactic ${this.nm(J.dummy.tatica)}`, true); this.trava(); }
  },

  // ---------- fim ----------
  ruinasProntas() { return Object.values(this.J.mapa).filter(h => h.ruina && h.escudo).length; },
  fasPronto() {
    const J = this.J, fa = J.fa, c = fa.cen; if (J.qt) return !!J.volk?.derrotado; if (c === 'the_gauntlet') return !!fa.comprou; if (c === 'golden_grail') return !!fa.venceu; if (c === 'chaos_rift') return !!fa.selou; if (c === 'crusader_temple') return this.ruinasProntas() >= fa.alvo;
    return J.citiesConquistadas >= J.niveis.length && (!J.tz || this.tezlaPronto());
  },
  /** Nestes cenários não há último turno: a partida acaba no fim do turno em que o objetivo é cumprido. */
  acabaJa() { return ['the_gauntlet', GUERRA, ...BUSCA].includes(this.J.fa.cen) && this.fasPronto(); },
  /** Sem tabela própria de pontos, valem as do cenário oficial mais parecido. */
  regraPontos() {
    const J = this.J, c = J.fa.cen; if (['the_gauntlet', GUERRA, ...BUSCA].includes(c)) return []; const l = this.def(`cenario:${J.disputa ? 'full_conquest' : J.coop ? 'full_cooperation' : 'solo_conquest'}`).sections.find(x => x.when === 'scoring').effects;
    return CONQUISTA.includes(c) ? l : l.filter(e => !['city_conquered', 'city_led', 'all_cities', 'every_player_leads'].includes(e.per ?? e.if));
  },
  pontosFas() {
    const J = this.J, fa = J.fa; if (fa.cen !== 'the_gauntlet') return []; const ok = !!fa.comprou;
    return [[tx('Entrou na city vermelha'), fa.entrou ? 10 : 0], [tx('Comprou um Artifact nela'), ok ? 10 : 0], [tx('Rounds adiantados'), ok ? 40 * (J.rounds - J.round) : 0], [tx('Cartas do Dummy'), ok ? 2 * J.dummy.deck.length : 0], [tx('Fim do Round não anunciado'), ok && !J.anunciado ? 5 : 0]];
  },
  /** Como vai o objetivo, para a tela. */
  progressoFas() {
    if (this.J.qt) return this.progressoQuatro(); const J = this.J, fa = J.fa, H = this.H, c = fa.cen, l = []; if (CONQUISTA.includes(c)) l.push(tx`Cities conquistadas: ${J.citiesConquistadas} de ${J.niveis.length}.`);
    if (c === 'the_gauntlet') l.push(tx('Chegue à city vermelha, no fim da linha, e compre um Artifact nela.'), tx`Orcs rampaging derrotados: ${fa.orcs}. Shields na city: ${fa.guardados + (Object.values(J.mapa).find(h => h.local === 'city')?.fichas.length ?? 0)}.`);
    const zonas = { mao: tx('na sua mão'), deck: tx('no seu Deed deck'), descarte: tx('no seu descarte'), jogo: tx('em jogo'), deLado: tx('à parte'), guardadas: tx('à parte') }, onde = key => Object.entries(zonas).find(([z]) => H[z].some(x => x.key === key))?.[1];
    if (c === 'golden_grail') l.push(tx('Ache o Golden Grail e volte ao portal com ele na mão.'), tx`Golden Grail: ${onde('golden_grail') ?? tx('ainda não está com você')}.`);
    if (c === 'chaos_rift') l.push(tx('Tome a city vermelha e, à noite, faça nela o ritual como a sua ação: Time Bending na mão, 1 mana preto, 1 dourado e mais 11, com pelo menos 1 de cada cor básica.'), tx`Time Bending: ${onde('space_bending') ?? (fa.ritual ? tx('achada, pegue como recompensa de Spell') : tx('ainda não está com você'))}.`, tx`Amulet of the Sun: ${onde('amulet_of_the_sun') ?? tx('ainda não está com você')}.`, tx`Mana para gastar agora: ${Math.min(99, this.manaTotal())} de 13.`);
    if (c === 'crusader_temple') l.push(tx`Ruins completadas: ${this.ruinasProntas()} de ${fa.alvo}.`); if (c === 'ultimate_conquest' && H.taticasUsadas?.length) l.push(tx`Tactics que você já usou: ${H.taticasUsadas.map(x => this.def(x).number).sort((a, b) => a - b).join(', ')}.`); return l;
  },
};
