// Combate entre jogadores: quem ataca e quem defende se alternam em duas fases, até alguém recuar ou os dois passarem.
import { tx } from '../idioma.js?v=31'; import { vizinhos } from './mapa.js?v=31'; import { BLOQUEIO_FRACO, ataqueFraco } from './contas.js?v=31'; import { golpe } from './efeitos.js?v=31';
/** Cenários em que este combate vale sempre. Nos outros competitivos ele é a regra opcional 'duelo'. */
export const COM_DUELO = ['conquer_and_hold', 'one_to_return'];
const soma = l => l.reduce((a, b) => a + b, 0), MUROS = ['keep', 'mage_tower'], num = (v, o) => typeof v === 'function' ? v(o) : v;
/** Efeitos que mexem no ataque de um inimigo: aqui só alcançam Units que entraram no golpe. */
const NO_ATAQUE = ['enemy_does_not_attack', 'target_more_enemies', 'reduce_one_attack', 'reduce_two_attacks', 'remove_attack_element', 'cancel_attack', 'copy_enemy_attack', 'gain_cumbersome'];

/** Como funciona, com palavras nossas. */
export const COMO_DUELO = () => [
  tx('Parar no espaço de outro jogador é atacá-lo, e essa é a sua ação do turno. Não vale no portal nem em city.'),
  tx('Quem é atacado escolhe: defesa completa, que usa o próximo turno agora; defesa parcial, sem dado da Source nem Skills, que não gasta o turno; ou não reagir.'),
  tx('Primeiro a fase Ranged/Siege, começando por quem defende. Cada 2 de Block tiram 1 do golpe. Contra quem está em keep ou mage tower, só vale Siege.'),
  tx('Depois a fase corpo a corpo, começando por quem atacou. Vale qualquer Attack, e cada 1 de Block tira 1.'),
  tx('Quem acerta escolhe onde o dano cai e paga o Armor inteiro de cada alvo. Unit que resiste a algum elemento do golpe custa o dobro.'),
  tx('Na fase corpo a corpo, 5 de dano roubam um Artifact já usado, e dano igual ao custo de um espaço seguro vizinho expulsa o outro para lá e encerra a luta.'),
  tx('Expulsar alguém de Level maior dá Fame 1, mais 2 por Level de diferença. Com o mesmo Level e menos Fame, dá 1. Se ninguém recuar, é empate, e quem atacou volta.'),
  tx('Depois de anunciado o fim do Round, ou no último turno da partida, ninguém ataca ninguém. Quem fez a defesa completa também não pode ser atacado até a vez dele.'),
];

export const METODOS_DUELO = {
  aliadoN(i, eu = this.eu) { const J = this.J; return !!J.equipes && i != null && i !== eu && i % 2 === eu % 2; },
  aliadoDe(o) { return this.aliadoN(this.J.herois.indexOf(o)) || (this.J.ap?.cen === 'council_vs_apocalypse' && this.H.lado !== 'livre' && o.lado === this.H.lado); },
  /** Quem está em `p` e pode ser atacado agora; null = não há ninguém ou não é permitido. */
  rivalEm(p) {
    const J = this.J; if (!J.pvp || this.C || J.anunciado || J.finais || this.T.conjunto || !this.ocupado(p)) return null;
    return this.outros.find(o => o.pos === p && !o.fora && !o.ordemVirada && !this.aliadoDe(o)) ?? null;
  },

  // ---------- os dois lados ----------
  emLado(L, f) { const { H, T, C } = this; Object.assign(this, { H: L.H, T: L.T, C: L.C }); try { return f(); } finally { Object.assign(this, { H, T, C }); } },
  *noLado(L, g) { const { H, T, C } = this; Object.assign(this, { H: L.H, T: L.T, C: L.C }); const r = yield* g.call(this); L.T = this.T; Object.assign(this, { H, T, C }); return r; },
  /** As Units do outro aparecem como alvos. O que já foi mudado nelas durante a luta continua valendo. */
  veUnits(L) {
    const O = L.outro, l = L.C.inimigos; for (const u of O.H.units) {
      const [armor, res] = this.emLado(O, () => [this.armorUnit(u), [...new Set(this.resUnit(u))]]); let i = l.find(i => i.unidade === u);
      if (!i) l.push(i = { id: u.id, key: u.key, nome: this.nm(u.key), f: { id: u.id, key: u.key, visivel: true }, unidade: u, armor, fame: 0, hab: [], res: [...res], res0: [...res], ataques: [], local: false, derrotado: false, base: armor, tinha: res });
      i.armor = Math.max(1, i.armor + armor - i.base); i.base = armor; i.res.push(...res.filter(x => !i.tinha.includes(x))); i.tinha = res;
    }
    for (const i of l) i.derrotado = i.unidade.feridas > 0 || !O.H.units.includes(i.unidade);
  },
  muroDuelo() { const D = this.C.duelo; return this.C.lado.agride && !this.C.semForte && !D.direto && MUROS.includes(this.J.mapa[D.p].local); },
  /** As partes do Ataque acumulado que valem nesta fase. */
  partesDuelo() {
    const corpo = this.C.duelo.corpo, muro = this.muroDuelo(); return this.partes().map((p, n) => ({ kind: p.kind, element: p.element, value: p.value, u: this.T.ataque[n].c?.unit ?? null })).filter(p => p.value > 0 && (corpo || p.kind === 'siege' || (p.kind === 'ranged' && !muro)));
  },
  /** O que ainda resta do golpe, já com o que o bloqueador tirou das Units. */
  golpeVivo(g) { return [...g.heroi, ...g.units.flatMap(({ a }) => a.fora || a.bloqueado ? [] : [a])]; },
  contaDuelo(g) {
    const D = this.C.duelo, l = this.golpeVivo(g), E = [...new Set(l.map(p => p.element))], fraco = el => E.every(e => (BLOQUEIO_FRACO[e] ?? []).includes(el)), lotes = new Set(), o = { i: { hab: Array(g.mana).fill(0), res: [] }, a: { element: 'physical' } };
    let inteiro = 0, meio = 0; for (const b of this.T.bloqueio) { if (b.element === 'psychic' || (b.lote && lotes.has(b.lote))) continue; if (b.lote) lotes.add(b.lote); const v = num(b.value, o) * (!D.corpo && b.dobra === 'swift' ? 2 : 1); if (fraco(b.element)) meio += v; else inteiro += v; }
    const bloqueio = inteiro + Math.floor(meio / 2), tira = D.corpo ? bloqueio : Math.floor(bloqueio / 2), ataque = soma(l.map(p => p.value)); return { ataque, bloqueio, tira, dano: Math.max(0, ataque - tira), elementos: E, meio: meio > 0 };
  },
  contaRival() { const O = this.C.lado.outro; return 1 + O.H.units.filter(u => !u.feridas && (!u.gasta || this.C.inimigos.some(i => i.unidade === u && i.ataques.length))).length; },
  utilDuelo(e) {
    const F = this.C.fase, abertos = this.ataquesAbertos().length > 0; if (NO_ATAQUE.includes(e.do)) return F === 'block' && abertos;
    switch (e.do) {
      case 'attack_same_enemy': return F === 'block' && this.C.duelo.corpo; case 'attack_loses_abilities': case 'increase_one_attack': case 'spend_attack_to_stop': case 'sacrifice_unit': case 'set_stat': case 'lose_fortification': return false;
      case 'ignore_first_wound': return F === 'block'; case 'ignore_site_fortifications': return F === 'ranged' && this.muroDuelo(); case 'extra_turn': return this.T.parcial ? false : undefined;
      case 'modify': return /enem/.test(e.target ?? '') ? (e.target === 'enemy_blocked_by_this' ? F === 'block' && abertos : this.vivos().length > 0) && e.stats.includes('armor') : undefined;
      case 'destroy': case 'lose_resistance': case 'armor_per_resistance': return this.vivos().length > 0; case 'when': return this.T.parcial && e.event === 'turn_end' ? false : undefined; default: return undefined;
    }
  },
  /** "Destruir" uma Unit de outro jogador é só ferir. */
  abateUnit(i) { if (i.derrotado) return; i.derrotado = true; i.unidade.feridas++; this.diz(tx`Feriu ${i.nome}`); },

  // ---------- a luta ----------
  *lutaPvp(o, p, de, direto = false) {
    const J = this.J, A = { H: this.H, T: this.T, agride: true }, D = { H: o }, Du = { A, D, p, corpo: false, direto, golpe: null, fim: null }; A.outro = D; D.outro = A;
    Object.assign(A.T, { podeMover: false, move: 0, influence: 0, cura: 0, agiu: true, lutou: true, ataque: [], bloqueio: [], naFase: [] }); this.diz(tx`Atacou ${o.nome}`); const pode = o.mao.some(x => x.key !== 'wound');
    const v = yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`${A.H.nome} ataca você em ${this.nomeEspaco(p)}. Como se defender?`, [...(pode ? [{ tipo: 'acao', texto: tx('Defesa completa: jogar o seu próximo turno agora'), v: 2 }] : []), { tipo: 'acao', texto: tx('Defesa parcial: sem dado da Source nem Skills, e o seu turno continua valendo'), v: 1 }, { tipo: 'fim', texto: tx('Não reagir nesta luta'), v: 0 }])).v; });
    this.H = o; this.diz([tx('Não vai reagir'), tx('Defesa parcial'), tx('Defesa completa: perde o próximo turno')][v]); const T0 = this.T;
    if (v === 2) { o.ordemVirada = true; o.viradaPor = 'duelo'; this.abreTurno(); this.T.conjunto = true; yield* this.inicioTurno(); } else { this.T = this.novoTurno(); this.T.dados = 0; this.T.parcial = true; D.auto = !v; }
    Object.assign(this.T, { podeMover: false, move: 0, influence: 0, agiu: true, conjunto: true }); D.T = this.T; this.H = A.H; this.T = T0;
    for (const L of [A, D]) L.C = { duelo: Du, lado: L, inimigos: [], p, units: 'all', noturno: false, fase: 'ranged', feridas: 0, assalto: !!L.agride, pagos: [], derrotadosFase: [], mana: 0 };
    yield* this.faseDuelo(D); if (!Du.fim) { Du.corpo = true; this.diz(tx('Começou a fase corpo a corpo'), true); yield* this.faseDuelo(A); }
    for (const L of [A, D]) { L.C = null; yield* this.noLado(L, function* () { const T = this.T; for (const x of T.fimCombate.splice(0)) yield* this.fazer(x.e.effects, x.c); Object.assign(T, { semRegulares: false, martir: null, carga: 0, naFase: [], aoBloquear: [], aoDerrotar: [], porDerrota: [], nestaFase: [], ataque: [], bloqueio: [], move: 0, influence: 0, duelante: null }); }); }
    yield* this.resultadoDuelo(Du, de); if (v === 2) yield* this.noLado(D, function* () { yield* this.encerra(true); });
  },
  *faseDuelo(L) { const Du = L.C.duelo; for (let passes = 0; passes < 2 && !Du.fim; L = L.outro) passes = !L.auto && (yield* this.golpeia(L)) ? 0 : passes + 1; },
  /** Um lado monta o golpe, o outro bloqueia, e o dano é repartido por quem golpeou. Devolve false se passou a vez. */
  *golpeia(L) {
    const O = L.outro, Du = L.C.duelo, g = yield* this.noLado(L, function* () { return yield* this.montaGolpe(L); }); if (!g) return false;
    Du.golpe = g; this.emLado(L, () => this.diz(tx`Golpe: ${this.fraseGolpe([...g.heroi, ...g.units.map(x => x.a)])}`)); const r = yield* this.noLado(O, function* () { return yield* this.bloqueiaGolpe(O, g); }); Du.golpe = null;
    this.emLado(O, () => this.diz(r.dano && r.dano === r.ataque ? tx`Não bloqueou: ${r.dano} de dano` : r.dano ? tx`Bloqueou ${r.ataque - r.dano}: passam ${r.dano} de dano` : tx('Bloqueou o golpe inteiro')));
    yield* this.noLado(L, function* () { this.C.fase = 'damage'; const d = this.T.duelante; if (Du.corpo && d) { this.T.duelante = null; if (!d.unit && !g.units.length) this.fama(1); } if (r.dano) yield* this.reparteDano(L, r); }); return true;
  },
  fraseGolpe(l) { return l.map(p => `${golpe('melee', p.element)} ${p.value}`).join(' + '); },
  sobreGolpe(corpo) { return corpo ? tx('Corpo a corpo') : tx('Ranged/Siege'); },
  *montaGolpe(L) {
    const C = this.C, T = this.T, Du = C.duelo, O = L.outro; C.fase = Du.corpo ? 'attack' : 'ranged'; T.ataque = []; C.mana = 0; if (Du.corpo) for (const x of T.naFase.splice(0)) if (!x.cond || this.condicao(x.cond, x.c)) yield* this.fazer(x.efeitos, x.c);
    for (;;) {
      this.veUnits(L); const l = this.partesDuelo(), n = soma(l.map(p => p.value)), ops = []; if (n) ops.push({ tipo: 'alvo', texto: tx`Golpear ${O.H.nome} com ${n}`, golpe: 1 });
      for (const x of T.converteMove) if (T.move >= x.spend && (Du.corpo || x.get.kind !== 'melee')) ops.push({ texto: tx`${x.spend} de Move → ${golpe(x.get.kind, 'physical')} ${x.get.amount}`, conv: x }); ops.push(...this.pagamentos());
      if (!ops.length && !this.jogadas().length) return null; const muro = !Du.corpo && this.muroDuelo();
      const o = yield* this.janela(tx`${this.sobreGolpe(Du.corpo)}: sua vez de golpear ${O.H.nome}. Acumulado: ${this.partes().map(p => `${golpe(p.kind, p.element)} ${p.value}`).join(' + ') || tx('nada')}` + (muro ? tx('. Local fortificado: só vale Siege') : ''), [...ops, { texto: tx('Passar sem golpear'), tipo: 'fase', passa: 1 }, ...this.opAuto(L)]);
      if (!o) continue; if (o.passa) return null; if (o.auto) { L.auto = true; return null; } if (o.conv) { T.move -= o.conv.spend; T.ataque.push({ ...o.conv.get, value: o.conv.get.amount, c: {} }); continue; } if (o.paga) { T.influence -= 2; C.pagos.push(o.paga); continue; }
      T.ataque = []; return { heroi: l.filter(p => !p.u), units: l.filter(p => p.u).map(p => ({ u: p.u, a: { element: p.element, value: p.value, hab: [] } })), mana: C.mana };
    }
  },
  /** Só quem defende pode desistir de responder até o fim: assim a luta não para a cada golpe. */
  opAuto(L) { return L.agride ? [] : [{ texto: tx('Não reagir mais nesta luta'), tipo: 'fase', auto: 1 }]; },
  *bloqueiaGolpe(L, g) {
    const C = this.C, T = this.T, Du = C.duelo, O = L.outro; C.fase = 'block'; T.bloqueio = []; this.veUnits(L); for (const x of g.units) C.inimigos.find(i => i.unidade === x.u)?.ataques.push(x.a);
    while (!L.auto) {
      this.veUnits(L); const r = this.contaDuelo(g), ops = []; if (!r.ataque) break;
      for (const el of new Set(T.influenciaBloqueio)) if (T.influence > 0) ops.push({ texto: tx`Influence ${T.influence} → ${golpe('block', el)}`, inf: el }); for (const o of this.lentos()) for (const n of new Set([Math.min(T.move, o.a.value), 1])) if (T.move >= n) ops.push({ texto: tx`${n} de Move: ${this.nomeAtaque(o)} −${n}`, lento: o, n }); ops.push(...this.pagamentos());
      if (!ops.length && !this.jogadas().length) break;
      const o = yield* this.janela(tx`${this.sobreGolpe(Du.corpo)}: ${O.H.nome} golpeia você com ${this.fraseGolpe(this.golpeVivo(g))}. ${Du.corpo ? tx('Cada 1 de Block tira 1') : tx('Cada 2 de Block tiram 1')}. Acumulado: ${T.bloqueio.map(b => `${golpe('block', b.element)} ${typeof b.value === 'function' ? '5+' : b.value}`).join(' + ') || tx('nada')}`, [...ops, { texto: r.dano ? tx`Receber ${r.dano} de dano` : tx('Pronto: golpe anulado'), tipo: 'fase', fim: 1 }, ...this.opAuto(L)]);
      if (!o) continue; if (o.fim) break; if (o.auto) { L.auto = true; break; } if (o.inf) { T.bloqueio.push({ element: o.inf, value: T.influence, c: {} }); T.influence = 0; continue; } if (o.lento) { T.move -= o.n; yield* this.enfraquece(o.lento, o.n); continue; } if (o.paga) { T.influence -= 2; C.pagos.push(o.paga); }
    }
    const r = this.contaDuelo(g), usados = T.bloqueio, cs = new Set(usados.map(b => b.c).filter(Boolean)), l = C.inimigos.filter(i => i.ataques.length && !i.derrotado), depois = T.aoBloquear.filter(x => cs.has(x.c)); if (T.duelante && usados.some(b => b.c?.unit)) T.duelante.unit = true; T.bloqueio = [];
    if (l.length && [...cs].some(c => c.aoBloquear?.length || depois.some(x => x.c === c))) { const i = (yield* this.escolhe(tx('O efeito do Block vale para qual Unit do golpe?'), l.map(i => ({ texto: i.nome, inimigo: i.id, v: i })))).v; for (const c of cs) { c.bloqueou = i; c.sobra = Math.max(0, r.tira - r.ataque); } for (const c of cs) yield* this.fazer(c.aoBloquear ?? [], c); }
    if (!r.dano) for (const x of depois) yield* this.fazer(x.e.effects, x.c); T.aoBloquear = T.aoBloquear.filter(x => !depois.includes(x)); for (const i of C.inimigos) i.ataques = []; return r;
  },
  /** Espaços seguros vizinhos para onde o outro pode ser empurrado, com o custo de Move sem modificações. */
  saidas(O, p) { const J = this.J; return this.emLado({ H: O.H, T: O.T, C: null }, () => vizinhos(p).filter(v => this.seguro(v)).map(v => { const h = J.mapa[v]; return { v, n: h.local === 'city' ? 2 : h.custo ?? J.custos[h.terreno]?.[J.noite ? 'night' : 'day'] }; }).filter(x => x.n != null)); },
  roubaveisDe(H) { const art = x => x && this.def(x.key).type === 'artifact'; return [...['descarte', 'jogo'].flatMap(z => H[z].filter(art).map(x => ({ x, tira: () => H[z].splice(H[z].indexOf(x), 1) }))), ...H.units.filter(u => u.feridas && art(u.banner)).map(u => ({ x: u.banner, tira: () => { u.banner = null; } }))]; },
  *reparteDano(L, r) {
    const O = L.outro, Du = this.C.duelo, quem = { nome: this.H.nome }; let resta = r.dano;
    while (resta > 0) {
      this.veUnits(L); const A = this.emLado(O, () => this.nv.armor), k = Math.floor(resta / A), ops = []; if (k) ops.push({ tipo: 'alvo', texto: tx`Ferir ${O.H.nome}: 1 Wound (${A})`, n: A, heroi: 1 }); if (k > 1) ops.push({ tipo: 'alvo', texto: tx`Ferir ${O.H.nome}: ${k} Wounds (${k * A})`, n: k * A, heroi: k });
      if (!O.T.unitsProtegidas) for (const i of this.vivos()) { const n = i.armor * (r.elementos.some(e => ataqueFraco(e, i.res)) ? 2 : 1); if (n <= resta) ops.push({ tipo: 'alvo', texto: tx`Ferir ${i.nome} (${n})`, alvos: [i.id], n, i }); }
      if (Du.corpo) { if (resta >= 5) for (const a of this.roubaveisDe(O.H)) ops.push({ tipo: 'alvo', texto: tx`Roubar ${this.nm(a.x.key)} (5)`, n: 5, a }); for (const { v, n } of this.saidas(O, Du.p)) if (n <= resta) ops.push({ tipo: 'alvo', texto: tx`Expulsar ${O.H.nome} para ${this.nomeEspaco(v)} (${n})`, espaco: v, n, sai: v }); }
      if (!ops.length) return; const o = yield* this.escolhe(tx`Seu golpe passou: reparta ${resta} de dano`, [...ops, { tipo: 'fim', texto: tx('Não usar o resto do dano'), para: 1 }]); if (o.para) return; resta -= o.n;
      if (o.heroi) yield* this.noLado(O, function* () { yield* this.feridoNoDuelo(quem, r, o.n); });
      if (o.i) this.emLado(O, () => { const u = o.i.unidade; if (this.fortitude(u)) { u.banner.virado = true; this.diz(tx`${this.nome(u.banner)} evitou o Wound de ${this.nm(u.key)}`); } else { u.feridas++; this.diz(tx`${this.nm(u.key)}: ferida`); } });
      if (o.a) { o.a.tira(); this.H.descarte.push(o.a.x); this.diz(tx`Roubou ${this.nm(o.a.x.key)} de ${O.H.nome}`); }
      if (o.sai) { O.H.pos = o.sai; const h = this.J.mapa[o.sai]; if (h.ruina && !h.ruina.visivel) { h.ruina.visivel = true; this.trava(); } O.T.caminho = []; Du.fim = { venceu: L, saiu: O }; return; }
    }
  },
  *feridoNoDuelo(quem, r, dano) {
    const C = this.C, H = this.H, n = yield* this.defende({ i: quem, a: { element: r.elementos.includes('physical') ? 'physical' : r.elementos[0], value: dano } }, dano); C.anel = null; if (!n) return; this.diz(tx`${n} Wound(s) na mão`); yield* this.ferir(n);
    if (C.feridas >= this.nv.hand_limit) { if (!C.ko) { C.ko = true; this.diz(tx('Knock-out')); } H.descarte.push(...H.mao.filter(x => x.key !== 'wound')); H.mao = H.mao.filter(x => x.key === 'wound'); }
  },
  *resultadoDuelo(Du, de) {
    const { A, fim, p } = Du; if (!fim) { this.H.pos = de; if (this.T.caminho.at(-1) === de) this.T.caminho.pop(); this.diz(tx('Empate: voltou ao espaço de onde atacou')); return; }
    const { venceu: W, saiu: S } = fim, dif = this.como(S.H, () => this.nv.level) - this.como(W.H, () => this.nv.level), f = dif > 0 ? 1 + 2 * dif : dif === 0 && S.H.fame > W.H.fame ? 1 : 0;
    this.emLado(W, () => { this.diz(tx`Venceu: expulsou ${S.H.nome}`); this.fama(f); if (W === A && this.keepAlheio(this.J.mapa[p])) this.conquista(p); });
  },
};
