// Quests feitas por fãs: quatro baralhos de cartas compradas em villages, monasteries e cities, que ficam na mão até serem cumpridas. Nada disto é oficial.
import { DIR, centro, k, vizinhos, xy } from './mapa.js?v=65'; import { BASICAS, COR_M, golpe } from './efeitos.js?v=65'; import { gira } from './quests.js?v=65'; import { TEXTOS_QF } from './quests_fas_textos.js?v=65';
import { idioma, nome, tx } from '../idioma.js?v=65';
const soma = l => l.reduce((a, b) => a + b, 0), TODAS = [...BASICAS, 'gold', 'black'], CUSTO = { village: 2, monastery: 3, city: 5 }, LETRA = { v: 'village', m: 'monastery', c: 'city', u: 'unique' }, AGUA = ['lake', 'ocean'], RECRUTA = { swordsmen: 'utem_swordsmen', crossbowmen: 'utem_crossbowmen', guardsmen: 'utem_guardsmen', golems: 'guardian_golems', thugs: 'thugs', shocktroops: 'shocktroops' };
export const ehQf = key => key.startsWith('qf:');
/** As cartas, no formato das outras, para o motor e para a tela. */
export const CARTAS_QF = Object.entries(TEXTOS_QF).map(([id, [item, name]]) => ({ key: `qf:${id}`, name, item, conjunto: 'Criado por fãs', grupo: 'Cartas', modos: [], estrutura: { name, type: 'fan_quest', color: [], modes: [] } }));
/** O que a carta pede e o prêmio, no idioma da tela. */
export const textoQf = key => { const t = TEXTOS_QF[key.slice(3)]; return idioma() === 'en' ? [t[4], t[5]] : [t[2], t[3]]; };
export const tipoQf = key => LETRA[key[3]];

const paga = n => ({ *faz(x) { return yield* this.reuneQf(x, 'influence', n); } }), luta = (cores, o) => ({ luta: 1, *faz() { return (yield* this.lutaQf(cores, o)) ? true : 'falhou'; } }), some = l => ({ se() { return this.maoQf().length >= l; }, *faz() { return yield* this.descartaQf(l); } }), crista = n => ({ se() { return soma(Object.values(this.H.cristais)) >= n; }, *faz() { return yield* this.cristaisQf(n); } }), mana = (...cores) => ({ se() { return this.podePagar(cores); }, *faz() { yield* this.pagar(cores); return true; } });
const doma = cor => ({ luta: 1, acao: 1, *faz(x) { const r = yield* this.lutaQf([cor], { exato: true }); if (r) x.presa = r[0].f; return !!r; }, *premio(r, x) { yield* this.recrutaFicha(x.presa); } }), artefato = { *premio() { this.T.premios.push({ item: 'artifact', count: 1 }); } };
/**
 * Regras de cada carta. `ja`: imediata (sem isso, só vale em um local do tipo dela); `acao`: gasta a ação do turno; `luta`: não cabe dentro de uma interação;
 * `solta`: a própria condição diz onde; `se`: dá para tentar agora?; `faz`: devolve o que cumpriu, false se desistiu, ou 'falhou'; `premio`: o que se ganha.
 */
export const QF = {
  v01: { ja: 1, ...luta(['green']) },
  v02: { solta: 1, luta: 1, acao: 1, se(x) { return this.torresQf(x).includes(this.H.pos) && !!this.aqui().escudo; }, *faz() { return !!(yield* this.lutaQf(['violet'], { semForte: true })); }, sozinha(x) { return this.torresQf(x).some(p => this.T.conquistas.includes(p)); }, *premio() { this.fama(2); } },
  v03: { ja: 1, *faz(x) { return (yield* this.ouQf([tx`Block ${4}`, tx`Move ${7}`])) ? yield* this.reuneQf(x, 'move', 7) : yield* this.reuneQf(x, 'block', 4); }, *premio() { this.fama(2); } },
  v04: { se(x) { return x.palpite !== this.H.turnos && this.J.baralhoArtefatos.length > 0; }, *faz(x) { const J = this.J, l = this.artefatosQf(), v = (yield* this.escolhe(tx('Qual Artifact está no topo do baralho?'), l.map(a => ({ texto: this.nm(a), v: a })))).v, topo = J.baralhoArtefatos[0]; x.palpite = this.H.turnos; this.trava(); this.diz(tx`O Artifact do topo é ${this.nm(topo)}`, true); if (v === topo) return true; J.baralhoArtefatos.push(J.baralhoArtefatos.shift()); return false; }, *premio() { this.ganhaQf(this.J.baralhoArtefatos.shift()); } },
  v05: { ja: 1, luta: 1, se() { return this.unitsQf(['village']).length > 0; }, *faz() { const l = this.unitsQf(['village']), u = (yield* this.escolhe(tx('Pegar qual Unit?'), l.map(u => ({ texto: this.nm(u), carta: u, v: u })))).v, H = this.H, J = this.J, i = J.ofertaUnits.indexOf(u), vagas = J.volk && [...J.volk.vagas]; if (!(yield* this.recebeUnit(u))) return false; const nova = H.units.at(-1); if (yield* this.lutaQf(['brown'])) return true; if (H.units.includes(nova)) { this.perdeUnit(nova); J.ofertaUnits.splice(i, 0, u); if (J.volk) J.volk.vagas = vagas; } return 'falhou'; } },
  v06: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'attack', 4, { el: 'fire' }); }, ...artefato },
  v07: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'heal', 2); }, *premio() { const H = this.H; this.reputacao(1); const z = ['deck', 'descarte'].filter(z => H[z].some(x => x.key === 'wound')); if (!z.length) return; const v = z.length > 1 ? (yield* this.escolhe(tx('Jogar fora um Wound de onde?'), [{ texto: tx('Do Deed deck'), v: 'deck' }, { texto: tx('Do descarte'), v: 'descarte' }])).v : z[0]; this.tira(v, H[v].find(x => x.key === 'wound').id); if (v === 'deck') { this.embaralha(H.deck); this.trava(); } } },
  v08: { ja: 1, *faz(x) { if ((yield* this.ouQf([golpe('block', 'ice', 3), tx`receber ${2} Wounds`]))) { yield* this.ferir(2); return true; } return yield* this.reuneQf(x, 'block', 3, { el: 'ice' }); }, *premio() { this.reputacao(2); } },
  v09: { solta: 1, acao: 1, se() { return this.aqui().terreno === 'plains'; }, *faz(x) { return yield* this.reuneQf(x, 'move', 4); }, *premio() { yield* this.prontasQf(2, 2); } },
  v10: { acao: 1, *faz(x) { return (yield* this.reuneQf(x, 'attack', 3)) && (yield* this.reuneQf(x, 'block', 2)); }, *premio() { this.fama(2); this.cristal('green'); } },
  v11: { ja: 1, ...luta(['violet'], { units: 'none' }), *premio() { this.reputacao(2); } },
  v12: { ja: 1, ...some(1), *premio() { const H = this.H; this.fama(1); const n = Math.min(8, H.deck.length); this.compra(n); const l = []; for (let i = 0; i < n; i++) { const m = H.mao; l.push(this.tira('mao', (yield* this.escolhe(tx`Devolver ao topo do Deed deck (${i + 1} de ${n}): a última fica em cima`, m.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v.id)); } H.deck.unshift(...l.reverse()); } },
  v13: { acao: 1, se() { return this.feiticosQf().length > 0; }, *faz() { return yield* this.lancaQf({ ignora: true }); }, *premio() { this.fama(1); this.reputacao(1); } },
  v14: { solta: 1, se() { return false; }, *premio() { this.fama(1); this.reputacao(1); } },
  v15: { ja: 1, ...some(2), *premio() { yield* this.prontasQf(1, 9); } },
  v16: { ja: 1, ...some(1), *premio() { this.fama(1); this.H.qx.teatro = true; } },
  v17: { ja: 1, *faz(x) { const v = this.H.cristais.blue ? yield* this.ouQf([tx`Influence ${2}`, tx`Cristal ${COR_M.blue}`]) : 0; if (v) { this.H.cristais.blue--; return true; } return yield* this.reuneQf(x, 'influence', 2); }, *premio() { this.H.qx.navio = this.J.round; } },
  v18: { acao: 1, *faz(x) { for (const t of ['move', 'attack', 'block', 'influence']) if (!(yield* this.reuneQf(x, t, 2))) return false; return true; }, *premio() { yield* this.corQf(); yield* this.premio({ item: 'advanced_action', count: 1 }); } },
  v19: { solta: 1, se() { return false; }, anda(x, p) { x.visto ??= []; if (!x.visto.includes(p) && this.pertoQf(x, h => h.terreno === 'plains', 2).includes(p)) x.visto.push(p); }, sozinha(x) { return this.H.pos === x.onde && (x.visto?.length ?? 0) >= 2; }, *premio() { this.cristal('white'); this.cristal('red'); } },
  v20: { acao: 1, ...crista(2), *premio() { yield* this.corQf(); this.fama(1); } },
  v21: { solta: 1, acao: 1, se(x) { return this.veioQf(x, h => this.clareira(h)) && BASICAS.some(c => this.podePagar([c])); }, *faz(x) { if (!(yield* this.reuneQf(x, 'influence', 5)) || !BASICAS.some(c => this.podePagar([c]))) return false; const c = yield* this.escolheCor(tx('Pagar qual cor?'), BASICAS.filter(c => this.podePagar([c]))); yield* this.pagar([c]); return c; }, *premio(cor) { this.fama(1); yield* this.ofertaQf('spell', x => this.def(x).color.includes(cor)); } },
  v22: { acao: 1, *faz(x) { return (yield* this.ouQf([tx`Move ${7}`, tx`Ataque ${4}` + tx(' e ') + tx`Block ${4}`])) ? (yield* this.reuneQf(x, 'attack', 4)) && (yield* this.reuneQf(x, 'block', 4)) : yield* this.reuneQf(x, 'move', 7); }, ...artefato },
  v23: { acao: 1, ...paga(7), ...artefato },
  v24: { ja: 1, *faz(x) { return (yield* this.reuneQf(x, 'move', 3)) && (yield* this.reuneQf(x, 'attack', 2)); }, *premio() { const H = this.H; for (let i = 0; i < 2 && H.descarte.length; i++) H.deck.push(this.tira('descarte', (yield* this.escolhe(tx('Qual carta volta para o Deed deck?'), H.descarte.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v.id)); this.embaralha(H.deck); this.trava(); } },
  v25: { ja: 1, *faz() { yield* this.ferir(3); return true; }, *premio() { yield* this.skillQf(); } },
  v26: { ja: 1, ...luta(['gray']), *premio() { this.reputacao(-1); this.fama(2); } },
  v27: { se(x) { return !x.fica; }, *faz(x) { x.fica = { p: this.H.pos, turno: this.H.turnos + 1 }; this.diz(tx`${this.nm(x.key)}: fique aqui durante todo o próximo turno`); return false; }, *premio() { this.reputacao(3); } },
  v28: { ja: 1, se() { return this.maoQf().filter(x => x.key !== 'wound').length >= 3; }, *faz() { return yield* this.descartaQf(3, true); }, *premio() { const x = this.J.baralhoAcoes.shift(); if (x) this.ganhaQf(x); } },
  v29: { acao: 1, se() { return this.J.ofertaUnits.some(x => this.def(x).type !== 'unit'); }, ...paga(6), *premio() { const J = this.J; for (let i = 0; i < 2; i++) { const l = J.ofertaUnits.filter(x => this.def(x).type !== 'unit'); if (!l.length) return; const v = (yield* this.escolhe(tx('Aprender qual Advanced Action?'), [...l.map(x => ({ texto: this.nm(x), carta: x, v: x })), ...(i ? [{ texto: tx('Nenhuma'), v: null }] : [])])).v; if (!v) return; J.ofertaUnits.splice(J.ofertaUnits.indexOf(v), 1); this.ganhaQf(v); } } },
  v30: { ja: 1, *faz(x) {
    const b = this.J.qf.baralhos, l = []; for (let i = 0; i < 3; i++) { const tipos = ['village', 'monastery', 'city', 'unique'], n = this.sorteia(6) % 4, t = [...tipos.slice(n), ...tipos.slice(0, n)].find(t => b[t].length); if (t) l.push(this.nova(b[t].shift())); } this.trava(tx('uma Quest foi revelada')); if (!l.length) return 'sumiu';
    const v = (yield* this.escolhe(tx('Ficar com qual Quest?'), l.map(y => ({ texto: this.nome(y), carta: y.key, v: y, confirma: 1 })))).v; v.onde = x.onde ?? this.H.pos; this.H.mao.push(v); this.diz(tx`Quest de fãs: ${this.nome(v)}`); return 'sumiu';
  } },

  c01: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'attack', 4, { kind: 'ranged', de: 'swiftness', min: 3 }); }, *premio() { this.H.qx.swiftness = true; } },
  c02: { acao: 1, se() { return !this.J.virados && this.J.baralhoTiles.length + this.J.reserva.length > 0; }, *faz(x) { return yield* this.reuneQf(x, 'move', 5); }, *premio() { const l = [...this.J.baralhoTiles, ...this.J.reserva].slice(0, 2); this.trava(); yield* this.escolhe(tx('Os próximos tiles são estes, nesta ordem:'), l.map((t, i) => ({ texto: `${i + 1}. ${this.nm(t)}`, tile: t, giro: 0, v: t, confirma: 1 }))); } },
  c03: { ja: 1, *faz() { yield* this.ferir(1); this.H.descarte.push(this.ferida()); return true; }, *premio() { this.H.qx.fogo = true; } },
  c04: { luta: 1, acao: 1, *faz() { const pode = soma(Object.values(this.H.cristais)) >= 3; if (!pode || (yield* this.ouQf([tx`pagar ${3} cristais`, tx('lutar contra um inimigo branco')]))) return (yield* this.lutaQf(['white'])) ? true : 'falhou'; return yield* this.cristaisQf(3); },
    *premio() { for (const h of Object.values(this.J.mapa)) { for (const f of h.inimigos) f.visivel = true; if (h.ruina) h.ruina.visivel = true; } this.trava(); for (const o of this.outros) if (!o.fora) yield* this.escolhe(tx`Mão de ${o.nome}: ${o.mao.map(x => this.nome(x)).join(', ') || tx('nada')}`, [{ texto: tx('Certo'), confirma: 1 }]); } },
  c05: { ja: 1, *faz() { return true; }, *premio() { this.H.qx.gelo = this.J.round; } },
  c06: { acao: 1, se() { return soma(Object.values(this.H.cristais)) >= 2 || this.maoQf().some(x => this.def(x.key).type === 'artifact'); }, *faz() { const a = this.maoQf().some(x => this.def(x.key).type === 'artifact'), c = soma(Object.values(this.H.cristais)) >= 2; if (a && (!c || (yield* this.ouQf([tx`pagar ${2} cristais`, tx('jogar fora um Artifact')])))) return !!(yield* this.jogaForaQf(['artifact'])); return yield* this.cristaisQf(2); }, *premio() { this.H.qx.infiltrado = true; } },
  c07: { ja: 1, se() { return !!CUSTO[this.aqui().local]; }, *faz() { (this.aqui().qfFora ??= []).push(this.eu); this.T.qfFecha = true; return true; },
    *premio(r, x) { const f = yield* this.arcoQf(this.ficha('brown')), n = 2 * this.def(f.key).fame; this.trava(); if ((yield* this.escolhe(tx`Recrutar ${this.nm(f.key)} por ${n} de Influence?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v && (yield* this.reuneQf(x, 'influence', n))) yield* this.recrutaFicha(f); else this.devolve(f); } },
  c08: { solta: 1, acao: 1, se(x) { return this.podePagar(['blue']) && this.veioQf(x, h => h.terreno === 'lake', true) && this.outrosLagos(x).length > 0; }, *faz(x) { const l = this.outrosLagos(x); yield* this.pagar(['blue']); return l; }, *premio(l) { yield* this.vaiQf(l); } },
  c09: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'attack', 5, { de: 'rage', min: 4 }); }, *premio() { this.H.qx.rage = true; } },
  c10: { ja: 1, se() { return this.maoQf().some(x => ['spell', 'advanced_action'].includes(this.def(x.key).type)); }, *faz() { const x = yield* this.jogaForaQf(['spell', 'advanced_action']), b = this.def(x.key).type === 'spell' ? 'baralhoSpells' : 'baralhoAcoes'; this.J[b].push(x.key); this.embaralha(this.J[b]); return true; }, *premio() { const J = this.J, b = ['baralhoAcoes', 'baralhoSpells'].filter(b => J[b].length); if (!b.length) return; const v = (yield* this.escolhe(tx('Ganhar a carta do topo de qual baralho?'), b.map(b => ({ texto: b === 'baralhoAcoes' ? tx('Advanced Actions') : tx('Spells'), v: b })))).v; this.ganhaQf(J[v].shift()); } },
  c11: { acao: 1, se() { return BASICAS.every(c => this.H.cristais[c]); }, *faz() { for (const c of BASICAS) this.H.cristais[c]--; return true; }, ...artefato },
  c12: { ja: 1, se(x) { return !x.fica && this.podePagarQf(2); }, *faz(x) { yield* this.manasQf(2); x.fica = { p: this.H.pos, turno: this.H.turnos + 1 }; this.diz(tx`${this.nm(x.key)}: fique aqui durante todo o próximo turno`); return false; }, *premio() { this.H.qx.festa = true; } },
  c13: { ja: 1, se() { return this.maoQf().some(x => this.def(x.key).type === 'artifact') || this.H.units.some(u => u.banner); }, *faz() { const H = this.H, l = [...this.maoQf().filter(x => this.def(x.key).type === 'artifact').map(x => ({ texto: this.nome(x), carta: x.key, v: { x } })), ...H.units.filter(u => u.banner).map(u => ({ texto: tx`${this.nome(u.banner)}, de ${this.nomeUnit(u)}`, carta: u.banner.key, v: { u } }))], { x, u } = (yield* this.escolhe(tx('Devolver qual Artifact?'), l)).v; this.J.baralhoArtefatos.push((x ?? u.banner).key); if (x) this.tira('mao', x.id); else u.banner = null; return true; }, *premio() { this.H.qx.estrelas = true; } },
  c14: { acao: 1, se() { return this.podePagar(['white', 'white']) && this.J.skillsComuns.some(s => this.def(s).hero === this.H.nome); }, *faz() { yield* this.pagar(['white', 'white']); return true; }, *premio() { const J = this.J, H = this.H, s = (yield* this.escolhe(tx('Qual Skill volta para a sua pilha?'), J.skillsComuns.filter(s => this.def(s).hero === H.nome).map(s => ({ texto: this.nm(s), v: s })))).v; J.skillsComuns.splice(J.skillsComuns.indexOf(s), 1); H.pilhaSkills.push(s); this.embaralha(H.pilhaSkills); this.trava(); } },
  c15: { acao: 1, ...luta(['violet', 'violet'], { semFama: true }), *premio() { const l = this.J.baralhoAcoes.splice(0, 5); if (!l.length) return; this.trava(); const v = (yield* this.escolhe(tx('Ficar com qual Advanced Action?'), l.map(x => ({ texto: this.nm(x), carta: x, v: x })))).v; l.splice(l.indexOf(v), 1); this.J.baralhoAcoes.unshift(...l); this.ganhaQf(v); } },
  c16: doma('brown'),
  c17: { acao: 1, se() { return this.maoQf().some(x => ['spell', 'artifact'].includes(this.def(x.key).type)); }, *faz() { return !!(yield* this.jogaForaQf(['spell', 'artifact'])); }, *premio() { this.H.qx.cachoeira = true; } },
  c18: { acao: 1, se() { return this.vagaQf(); }, *faz() { this.H.qx.semComando = 1; return true; }, *premio() { this.H.qx.casado = 0; } },
  c19: { ja: 1, *faz() { yield* this.ferir(1); this.H.descarte.push(this.ferida()); return true; }, *premio() { this.H.qx.preto = (this.H.qx.preto ?? 0) + 1; } },

  u01: { solta: 1, acao: 1, se(x) { return this.veioQf(x, h => h.terreno === 'mountain', true); }, *faz(x) { return yield* this.reuneQf(x, 'block', 5, { el: 'ice' }); }, *premio() { this.reputacao(2); this.fama(6); } },
  u02: { acao: 1, se() { return this.tilesQf().length > 0 && ['green', 'white'].some(c => this.podePagar([c])); }, *faz(x) { if (!(yield* this.reuneQf(x, 'influence', 5))) return false; const l = ['green', 'white'].filter(c => this.podePagar([c])); if (!l.length) return false; yield* this.pagar([yield* this.escolheCor(tx('Pagar qual cor?'), l)]); return true; },
    *premio() { const J = this.J, ab = (yield* this.escolhe(tx('Girar qual tile?'), this.tilesQf().map(ab => ({ texto: this.nm(J.tiles[ab]), tile: J.tiles[ab], giro: J.giro?.[ab] ?? 0, v: ab })))).v, g = J.giro?.[ab] ?? 0, n = (yield* this.escolhe(tx('Para que lado?'), [1, 2, 3, 4, 5].map(n => ({ texto: tx`${n * 60}° para a esquerda`, tile: J.tiles[ab], giro: (g + n) % 6, v: n })))).v; this.giraTileQf(ab, n); this.diz(tx`Girou o tile ${this.nm(J.tiles[ab])}`, true); yield* this.revelaVizinhos(); } },
  u03: { ja: 1, ...crista(1), *premio() { this.H.qx.agente = true; } },
  u04: { acao: 1, se() { return !this.J.qf.portal && !!this.portalQf(); }, ...mana('blue', 'green'), *premio() { this.J.qf.portal = this.H.pos; this.diz(tx('Este espaço agora é vizinho do portal inicial'), true); } },
  u05: { ja: 1, *faz() { const l = [], H = this.H; for (let n = 1; ; n++) { yield* this.ferir(1); if (n >= this.nv.hand_limit) { this.diz(tx('Knock-out')); H.descarte.push(...H.mao.filter(x => x.key !== 'wound')); H.mao = H.mao.filter(x => x.key === 'wound'); break; } const c = this.rolaDado(); this.trava(tx('dados foram rolados')); this.diz(tx`Dado: ${COR_M[c]}`); if (c === 'red') break; if (c !== 'black') l.push(c); } return l; }, *premio(l) { for (const c of l) this.cristal(c === 'gold' ? yield* this.escolheCor(tx('Dado dourado: qual cristal?'), BASICAS) : c); } },
  u06: { ja: 1, ...mana('white'), *premio() { const seta = { E: '→', NE: '↗', NW: '↖', W: '←', SW: '↙', SE: '↘' }; this.H.qx.vento = (yield* this.escolhe(tx('Para onde o vento sopra? (no mapa sem girar)'), Object.keys(DIR).map(d => { const [q, r] = xy(this.H.pos), p = k(q + DIR[d][0], r + DIR[d][1]); return { texto: seta[d], ...(this.J.mapa[p] ? { espaco: p } : {}), v: d }; }))).v; } },
  u07: { solta: 1, acao: 1, se(x) { return this.veioQf(x, h => h.terreno === 'desert') && (this.jaLancou({ forte: true }) || this.feiticosQf({ forte: true }).length > 0); }, *faz() { return yield* this.lancaQf({ forte: true }); }, *premio() { this.fama(2); yield* this.vaiQf(Object.keys(this.J.mapa).filter(p => p !== this.H.pos && this.seguro(p))); } },
  u08: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'attack', 3, { kind: 'siege' }); }, *premio() { this.H.qx.medusa = true; } },
  u09: { ja: 1, ...luta(['red'], { morto: true }), *premio() { this.reputacao(2); } },
  u10: { acao: 1, *faz() { return true; }, *premio() { this.H.qx.ampulheta = true; } },
  u11: { acao: 1, se() { return this.fontes().length > 0; }, *faz() { const f = yield* this.arcoQf(this.ficha('violet')), n = this.def(f.key).fame; this.trava(); this.diz(tx`Sorteou ${this.nm(f.key)}: pagar ${n} manas`); this.devolve(f); if (!this.podePagarQf(n)) return this.diz(tx('Não há mana que chegue')) ?? 'nada'; if (!(yield* this.escolhe(tx`Pagar ${n} manas de qualquer cor?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) return 'nada'; yield* this.manasQf(n); return true; }, *premio() { this.J.qf.tremor = this.J.round; } },
  u12: { ja: 1, se() { return this.trocaQf(this.H).length > 0 && this.outros.some(o => !o.fora && this.trocaQf(o).length > 0); }, *faz() {
    const l = this.outros.filter(o => !o.fora && this.trocaQf(o).length), o = (yield* this.escolhe(tx('Propor a troca de cartas a quem?'), [...l.map(o => ({ texto: o.nome, v: o })), { texto: tx('Ninguém'), v: null }])).v; if (!o) return false; const eu = this.H.nome; this.trava();
    if (!(yield* this.noLugarDe(o, function* () { return (yield* this.escolhe(tx`${eu} propõe uma troca: cada um põe na oferta uma Advanced Action ou Spell do próprio baralho ou descarte, e depois os dois pegam uma carta da oferta. Você escolhe primeiro.`, [{ texto: tx('Aceitar'), v: 1 }, { texto: tx('Recusar'), v: 0 }])).v; }))) { this.diz(tx`${o.nome} recusou a troca`, true); return 'falhou'; }
    const larga = function* () { const x = (yield* this.escolhe(tx('Pôr qual carta sua na oferta?'), this.trocaQf(this.H).map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; this.tira('deck', x.id) ?? this.tira('descarte', x.id); this.embaralha(this.H.deck); this.J[this.def(x.key).type === 'spell' ? 'ofertaSpells' : 'ofertaAcoes'].unshift(x.key); }; yield* larga.call(this); yield* this.noLugarDe(o, larga); return o;
  }, *premio(o) { const pega = function* () { const J = this.J, x = (yield* this.escolhe(tx('Pegue uma carta da oferta'), [...J.ofertaAcoes, ...J.ofertaSpells].map(x => ({ texto: this.nm(x), carta: x, v: x })))).v, q = this.def(x).type === 'spell' ? 'ofertaSpells' : 'ofertaAcoes'; J[q].splice(J[q].indexOf(x), 1); this.ganhaQf(x); }; yield* this.noLugarDe(o, pega); yield* pega.call(this); } },
  u13: { solta: 1, acao: 1, se(x) { return this.H.deck.length >= 2 && this.veioQf(x, h => this.clareira(h)); }, *faz() { this.H.descarte.push(...this.H.deck.splice(0, 2)); this.trava(); return true; }, *premio() { const J = this.J; J.noite = !J.noite; if (!J.noite) for (const h of Object.values(J.mapa)) if (h.ruina) h.ruina.visivel = true; this.diz(J.noite ? tx('O dia virou noite') : tx('A noite virou dia'), true); yield* this.revelaVizinhos(); } },
  u14: { acao: 1, ...paga(5), *premio() { this.H.qx.pedreiro = true; } },
  u15: { solta: 1, acao: 1, se(x) { return this.veioQf(x, h => h.terreno === 'hills'); }, *faz(x) { if (this.maoQf().length >= 2 && (yield* this.ouQf([tx`Ataque ${4}`, tx`descartar ${2} cartas`]))) return (yield* this.descartaQf(2)) && 'viu'; return (yield* this.reuneQf(x, 'attack', 4)) && 'lutou'; }, *premio(r) { if (r === 'lutou') return this.fama(3); this.trava(); for (const b of ['baralhoSpells', 'baralhoAcoes', 'baralhoArtefatos']) { const l = this.J[b]; if (l.length && (yield* this.escolhe(tx`No topo está ${this.nm(l[0])}. Onde ela fica?`, [{ texto: tx('No topo'), v: 0 }, { texto: tx('No fundo do baralho'), v: 1 }])).v) l.push(l.shift()); } } },
  u16: doma('red'),
  u17: { solta: 1, acao: 1, se(x) { return this.veioQf(x, h => h.terreno === 'lake', true) && this.tilesQf(true).some(ab => this.J.tiles[ab] === this.aqui().tile); }, *faz() { return true; }, *premio() { for (let i = 0; i < 3; i++) this.cristal('blue'); yield* this.afundaQf(Object.keys(this.J.tiles).find(ab => this.J.tiles[ab] === this.aqui().tile)); } },
  u18: { acao: 1, se() { return BASICAS.some(c => this.H.cristais[c]); }, *faz(x) { const l = []; let fez = false; for (;;) { const cs = BASICAS.filter(c => this.H.cristais[c]); if (!cs.length) break; const v = (yield* this.escolhe(tx('Partir qual cristal?'), [...cs.map(c => ({ texto: tx`Cristal ${COR_M[c]}`, cor: c, v: c })), { texto: tx('Parar'), v: null, confirma: 1 }])).v; if (!v || !(yield* this.reuneQf(x, 'influence', 3))) break; this.H.cristais[v]--; fez = true; const c = this.rolaDado(); this.trava(tx('dados foram rolados')); this.diz(tx`Dado: ${COR_M[c]}`); if (c !== v && c !== 'black') l.push(c); } return fez && l; }, *premio(l) { for (const c of l) { const x = c === 'gold' ? yield* this.escolheCor(tx('Dado dourado: qual cristal?'), BASICAS) : c; this.cristal(x); this.cristal(x); } } },
  u19: { ja: 1, se() { return this.maoQf().some(x => this.def(x.key).type === 'advanced_action'); }, *faz() { return !!(yield* this.jogaForaQf(['advanced_action'])); }, *premio() { this.H.qx.saqueadora = true; } },
  u20: { acao: 1, *faz(x) { return (yield* this.reuneQf(x, 'move', 4)) && (yield* this.reuneQf(x, 'attack', 2, { kind: 'ranged' })); }, *premio() { this.H.qx.unicornio = true; } },
  u21: { ja: 1, ...luta(['white'], { morto: true, noite: true }), *premio() { for (const c of ['gray', 'brown']) { const f = yield* this.arcoQf(this.ficha(c)); this.trava(); yield* this.recrutaFicha(f, true); } } },

  m01: { solta: 1, se() { return false; }, anda(x, p) { if (this.pertoQf(x, h => h.terreno === 'swamp').includes(p)) x.visto = [p]; }, sozinha(x) { return this.H.pos === x.onde && !!x.visto?.length; }, *premio() { this.velhaQf(); } },
  m02: { ja: 1, se(x) { return !x.passo; }, *faz(x) { if (yield* this.reuneQf(x, 'influence', 5)) this.passoQf(x); return false; }, *premio() { this.fama(1); } },
  m03: { ja: 1, se(x) { return !x.passo; }, *faz(x) { if (yield* this.reuneQf(x, 'influence', 3)) this.passoQf(x); return false; }, sozinha(x) { return !!x.alvo && this.T.conquistas.includes(x.alvo); }, *premio() { this.reputacao(1); } },
  m04: { acao: 1, se() { return this.jaLancou({}) || this.feiticosQf().length > 0; }, *faz() { return yield* this.lancaQf({}); }, *premio() { this.reputacao(1); this.H.qx.aprendiz = { p: this.H.pos, round: this.J.round }; } },
  m05: { solta: 1, se() { return false; }, *premio(r, x) { this.reputacao(x.parado); } },
  m06: { acao: 1, ...paga(6), *premio() { yield* this.curar(6); } },
  m07: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'block', 6, { de: 'determination', min: 5 }); }, *premio() { this.H.qx.determination = true; } },
  m08: { ja: 1, luta: 1, *faz() { const u = this.J.qf.ultima; return (yield* this.lutaQf([u ? { id: ++this.ids, ...u, falsa: true } : 'green'], { morto: true, noite: true })) ? true : 'falhou'; }, *premio() { yield* this.premio({ item: 'crystal_random', count: 1 }); } },
  m09: { ja: 1, ...paga(3), *premio() { this.H.qx.sono = true; } },
  m10: { ja: 1, ...crista(1), *premio() { this.H.qx.tesouro = true; } },
  m11: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'attack', 5, { kind: 'ranged' }); }, ...artefato },
  m12: { acao: 1, se() { return this.vagaQf(); }, ...paga(6), *premio() { yield* this.recrutaFicha({ key: 'anao' }); } },
  m13: { acao: 1, se() { return this.maoQf().filter(x => this.def(x.key).type === 'advanced_action').length >= 3; }, *faz() { return true; }, *premio() { yield* this.premio({ item: 'spell', count: 1 }); } },
  m14: { ja: 1, ...paga(3), *premio() { yield* this.premio({ item: 'advanced_action', count: 1 }); } },
  m15: { solta: 1, se() { return false; }, sozinha(x) { const l = vizinhos(x.onde); return this.H.pos === x.onde && new Set(this.T.caminho.filter(p => l.includes(p))).size >= 3; }, *premio() { this.H.qx.festa = true; } },
  m16: { acao: 1, se() { return this.H.cristais.red > 0 && this.H.units.length > 0; }, *faz() { this.H.cristais.red--; return true; }, *premio() { (yield* this.escolhe(tx('Qual Unit ganha armas de fogo?'), this.H.units.map(u => ({ texto: this.nomeUnit(u), carta: u.key, v: u })))).v.chama = true; } },
  m17: { ja: 1, luta: 1, *faz() { const r = yield* this.lutaQf(['gray'], { semForte: true }); return r ? r[0].f : 'falhou'; }, *premio(f) { const J = this.J, n = f.key.slice(8), alvos = n.startsWith('heroes') ? ['heroes_blue', 'heroes_red', 'heroes_green', 'heroes_white'] : [RECRUTA[n]], u = alvos.find(u => ['regular', 'elite'].some(t => J.baralhoUnits[t].includes(u))); if (!u) return this.diz(tx('Não há Unit igual a ele no baralho')); const b = J.baralhoUnits[J.baralhoUnits.regular.includes(u) ? 'regular' : 'elite']; J.ofertaUnits.push(u); if (yield* this.recebeUnit(u)) b.splice(b.indexOf(u), 1); else J.ofertaUnits.pop(); this.embaralha(b); this.trava(); } },
  m18: { ja: 1, ...luta(['green', 'green', 'green'], { morto: true }), *premio() { this.reputacao(1); this.fama(1); } },
  m19: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'influence', 5, { de: 'promise', min: 4 }); }, *premio() { this.H.qx.promise = true; } },
  m20: { luta: 1, acao: 1, *faz() { const c = this.rolaDado(); this.trava(tx('dados foram rolados')); this.diz(tx`Dado: ${COR_M[c]}`); if (['gold', 'black'].includes(c)) return true; return (yield* this.lutaQf([['red', 'blue'].includes(c) ? 'green' : 'brown'])) ? true : 'nada'; }, *premio() { const d = this.longe([this.H.pos]), l = [...d].filter(([p]) => p !== this.H.pos && this.J.mapa[p].local === 'village' && this.seguro(p)), m = Math.min(...l.map(x => x[1])); yield* this.vaiQf(l.filter(x => x[1] === m).map(x => x[0])); } },
  m21: { acao: 1, ...mana('green'), *premio() { this.H.qx.jardim = true; } },
  m22: { acao: 1, se() { return this.jaLancou({ cores: ['blue', 'white'] }) || this.feiticosQf({ cores: ['blue', 'white'] }).length > 0; }, *faz() { return yield* this.lancaQf({ cores: ['blue', 'white'] }); }, *premio() { this.reputacao(1); this.H.qx.moinho = true; } },
  m23: { acao: 1, *faz(x) { return yield* this.reuneQf(x, 'attack', 1, { orbe: 1 }); }, *premio() { yield* this.skillQf(true); } },
  m24: doma('green'),
  m25: { solta: 1, acao: 1, se(x) { return this.pertoQf(x, h => h.terreno === 'plains').includes(this.H.pos); }, *faz() { const H = this.H; for (const x of H.mao.filter(x => !ehQf(x.key))) H.descarte.push(this.tira('mao', x.id)); return true; }, *premio() { this.velhaQf(); } },
  m26: { ja: 1, se() { return soma(Object.values(this.H.cristais)) > 0; }, *faz(x) { return (yield* this.reuneQf(x, 'influence', 2)) && (yield* this.cristaisQf(1)); }, *premio() { this.fama(2); this.H.qx.guia = true; this.guiaQf(); } },
  m27: { solta: 1, acao: 1, se(x) { return !x.passo && this.ladoQf(this.pertoQf(x, h => h.terreno === 'lake')).includes(this.H.pos); }, *faz(x) { if (yield* this.reuneQf(x, 'attack', 2, { kind: 'ranged' })) { this.passoQf(x); return 'feito'; } return false; }, sozinha(x) { return !!x.passo && this.H.pos === x.onde; }, *premio() { yield* this.premio({ item: 'spell', count: 1 }); } },
  m28: { ja: 1, ...some(3), *premio() { this.T.maoExtra -= 2; yield* this.corQf(); this.reputacao(1); } },
  m29: { ja: 1, *faz() { return true; }, *premio() { this.H.qx.arco = true; } },
  m30: { ja: 1, *faz(x) { return yield* this.reuneQf(x, 'block', 5, { dobra: 1 }); }, *premio() { this.fama(5); }, *castigo() { this.diz(tx`${this.nm('qf:m30')}: ${3} Wounds`); yield* this.ferir(3); } },
};

export const METODOS_QF = {
  // ---------- preparação e estado ----------
  preparaQf() {
    const J = this.J, fora = [...(this.varios ? [] : ['u12']), ...(J.ap || J.volk || J.tz || J.fa?.reliquia ? ['u02', 'u17'] : []), ...(J.fa?.reliquia ? ['v04', 'c06', 'c13', 'c17'] : [])], b = { village: [], monastery: [], city: [], unique: [] };
    for (const id of Object.keys(QF)) if (!fora.includes(id)) b[LETRA[id[0]]].push(`qf:${id}`); for (const t in b) this.embaralha(b[t]); J.qf = { baralhos: b, mar: [], arte: [...J.baralhoArtefatos].sort() }; for (const H of J.herois) { H.qf = []; H.qx = {}; }
  },
  nomeDeckQf(t) { return { village: tx('Village'), monastery: tx('Monastery'), city: tx('City'), unique: tx('Única') }[t]; },
  /** Quantas Quests de fãs deste tipo o herói já cumpriu. */
  feitasQf(t, H = this.H) { return H.qf.filter(x => tipoQf(x) === t).length; },
  /** Cartas da mão que podem pagar um custo: as Quests nunca servem para isso. */
  maoQf() { return this.H.mao.filter(x => !ehQf(x.key)); },
  vagaQf() { return this.H.units.filter(u => this.ocupa(u)).length < this.comandos(); },
  passoQf(x) { x.passo = 1; x.turno = this.H.turnos; this.diz(tx`${this.nm(x.key)}: primeira parte cumprida`); },
  portalQf() { return Object.keys(this.J.mapa).find(p => this.J.mapa[p].local === 'portal'); },
  /** Os efeitos guardados deste herói, em frases curtas, para a tela. */
  efeitosQf(H = this.H) {
    const q = H.qx, J = this.J, seta = { E: '→', NE: '↗', NW: '↖', W: '←', SW: '↙', SE: '↘' }, d = id => this.nm(`qf:${id}`), l = [];
    for (const [f, id] of [['teatro', 'v16'], ['swiftness', 'c01'], ['fogo', 'c03'], ['infiltrado', 'c06'], ['rage', 'c09'], ['festa', 'c12'], ['estrelas', 'c13'], ['cachoeira', 'c17'], ['agente', 'u03'], ['medusa', 'u08'], ['ampulheta', 'u10'], ['pedreiro', 'u14'], ['saqueadora', 'u19'], ['unicornio', 'u20'], ['determination', 'm07'], ['sono', 'm09'], ['tesouro', 'm10'], ['promise', 'm19'], ['jardim', 'm21'], ['moinho', 'm22'], ['guia', 'm26'], ['arco', 'm29']]) if (q[f]) l.push([`qf:${id}`, textoQf(`qf:${id}`)[1]]);
    if (q.navio === J.round) l.push(['qf:v17', textoQf('qf:v17')[1]]); if (q.gelo === J.round) l.push(['qf:c05', textoQf('qf:c05')[1]]); if (q.casado !== undefined) l.push(['qf:c18', q.casado === J.round ? tx('usada') : textoQf('qf:c18')[1]]); if (q.preto) l.push(['qf:c19', tx`Cristais pretos guardados: ${q.preto}`]); if (q.vento) l.push(['qf:u06', `${seta[q.vento]} −2 · ${seta[gira(q.vento, 3)]} +2`]);
    if (q.aprendiz?.round === J.round) l.push(['qf:m04', textoQf('qf:m04')[1]]); if (J.qf.tremor === J.round) l.push(['qf:u11', textoQf('qf:u11')[1]]); if (J.qf.portal) l.push(['qf:u04', textoQf('qf:u04')[1]]); return l.map(([key, t]) => ({ key, texto: t }));
  },

  // ---------- comprar ----------
  opsQf(põe, h) {
    const J = this.J, H = this.H, T = this.T, b = J.qf.baralhos, t = h.local, a = H.qx.aprendiz, põeDeck = (d, custo, marca) => { if (b[d].length) põe(tx`Comprar Quest de fãs: ${this.nomeDeckQf(d)}`, custo, function* () { return yield* this.compraQf(d, custo, marca && h); }, { carta: undefined, qf: d }); };
    if (a?.round === J.round && a.p === H.pos) for (const x of this.unitsQf(['mage_tower', 'monastery'])) põe(tx`${this.nm('qf:m04')}: recrutar ${this.nm(x)} de graça`, 0, function* () { if (yield* this.recebeUnit(x)) H.qx.aprendiz = null; return true; }, { carta: x });
    if (!CUSTO[t]) return; if (t === 'city' || !h.qf?.length) põeDeck(t, CUSTO[t], true);
    const l = Object.values(J.mapa), cid = l.filter(x => x.local === 'city'), minha = x => !!x.qf?.includes(this.eu);
    if (this.feitasQf(t)) for (const d of ['village', 'monastery', 'city']) if (d !== t && (d === 'city' ? (cid.some(minha) && cid.some(x => !minha(x))) || (cid.length > 0 && J.niveis.length > 0 && J.citiesReveladas >= J.niveis.length) : l.some(x => x !== h && x.local === d && !x.qf?.length))) põeDeck(d, CUSTO[d] + CUSTO[t]);
    if (['village', 'monastery', 'city'].every(d => this.feitasQf(d))) põeDeck('unique', t === 'city' ? minha(h) ? 5 : 7 : 6 + CUSTO[t]);
  },
  /** Revela uma carta de cada vez, enquanto houver Influence e vontade; fica com uma ou duas. */
  *compraQf(d, custo, h) {
    const b = this.J.qf.baralhos[d], I = this.T.influence, mesa = [], H = this.H; let gasto = 0, fica = null;
    do { gasto += custo; mesa.push(this.nova(b.shift())); this.trava(tx('uma Quest foi revelada')); this.diz(tx`Quest de fãs revelada: ${this.nome(mesa.at(-1))}`); fica = (yield* this.escolhe(tx('Quests reveladas: fique com uma'), [...mesa.map(x => ({ texto: this.nome(x), carta: x.key, v: x, confirma: 1 })), ...(b.length && I - gasto >= custo ? [{ texto: tx`Revelar mais uma (Influence ${custo})`, v: null }] : [])])).v; } while (!fica);
    const l = [fica], resto = mesa.filter(x => x !== fica), outra = resto.length ? (yield* this.escolhe(tx('Ficar também com outra?'), [...resto.map(x => ({ texto: this.nome(x), carta: x.key, v: x })), { texto: tx('Nenhuma'), v: null }])).v : null; if (outra) l.push(outra);
    for (const x of l) { x.onde = H.pos; H.mao.push(x); this.diz(tx`Quest de fãs: ${this.nome(x)}`); } if (h && !h.qf?.includes(this.eu)) (h.qf ??= []).push(this.eu); this.T.descontado = gasto - custo; return true;
  },
  /** Ao interagir: +1 de Influence por Quest cumprida deste tipo, e a entrega ao mosteiro. */
  *chegaQf(h) {
    const T = this.T, n = CUSTO[h.local] ? this.feitasQf(h.local) : 0; if (n) { T.influence += n; this.diz(tx`Influence +${n} pelas Quests de fãs cumpridas`); }
    const x = this.H.mao.find(x => x.key === 'qf:v14'); if (x && h.local === 'monastery' && this.veioQf(x, h => h.local === 'monastery' && !h.escudo)) { T.influence += 4; yield* this.cumpreQf(x, true); }
  },

  // ---------- onde cada uma vale ----------
  siteQf(x, p) { const l = this.J.mapa[p]?.local, t = tipoQf(x.key); return t === 'unique' ? !!CUSTO[l] : l === t; },
  /** Os espaços mais próximos de onde a carta foi comprada; `n` = os dois mais próximos. */
  pertoQf(x, f, n = 1, de = x.onde ?? this.H.pos) { const l = [...this.longe([de])].filter(([p, d]) => d > 0 && f.call(this, this.J.mapa[p], p)).sort((a, b) => a[1] - b[1]); if (!l.length) return []; const m = l[Math.min(n, l.length) - 1][1]; return l.filter(y => y[1] <= m).map(y => y[0]); },
  ladoQf(l) { return [...new Set(l.flatMap(vizinhos))].filter(p => this.J.mapa[p]); },
  /** Neste turno saiu de um local do tipo da carta (ou está nele) e chegou ao espaço mais próximo que serve; `lado`: ao lado dele. */
  veioQf(x, f, lado) { return [...new Set([...this.T.caminho, this.H.pos])].filter(p => this.siteQf(x, p)).some(s => { const l = this.pertoQf(x, f, 1, s); return (lado ? this.ladoQf(l) : l).includes(this.H.pos); }); },
  torresQf(x) { return this.pertoQf(x, h => h.local === 'mage_tower'); },
  fortesQf(x) { return this.pertoQf(x, h => h.local === 'keep' && !(h.escudo && this.meuForte(h))); },
  outrosLagos(x) { const l = Object.keys(this.J.mapa).filter(p => this.J.mapa[p].terreno === 'lake'), perto = vizinhos(this.H.pos); return this.ladoQf(l.filter(p => !perto.includes(p))).filter(p => p !== this.H.pos && this.seguro(p)); },
  unitsQf(sites) { return [...new Set(this.J.ofertaUnits)].filter(x => { const d = this.def(x); return d.type === 'unit' && !d.recruit.interaction_only && d.recruit.sites.some(s => sites.includes(s)); }); },
  /** Os Artifacts que ainda podem estar no baralho: fora os que este herói tem. */
  artefatosQf() { const H = this.H, tem = new Set([...['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => H[z]), ...H.units.map(u => u.banner).filter(Boolean)].map(x => x.key)), l = this.J.qf.arte.filter(x => !tem.has(x)); return l.length > 1 ? l : this.J.qf.arte; },

  // ---------- tentar, cumprir e falhar ----------
  jogadasQf(põe) {
    const H = this.H, T = this.T, C = this.C, J = this.J, q = H.qx; if (T.soDefesa) return;
    if (C) { if (q.fogo && !C.fogoQf && this.podePagar(['red', 'red']) && ['ranged', 'attack'].includes(C.fase)) põe({ tipo: 'qf', carta: 'qf:c03', texto: tx`${this.nm('qf:c03')}: ataques físicos viram de Fogo` }, function* () { yield* this.pagar(['red', 'red']); C.fogoQf = true; }); }
    if (q.preto && this.usavel('black')) põe({ tipo: 'qf', carta: 'qf:c19', texto: tx('Usar um cristal preto guardado') }, function* () { q.preto--; H.manas.black++; });
    if (q.casado !== undefined && q.casado !== J.round) põe({ tipo: 'qf', carta: 'qf:c18', texto: tx`${this.nm('qf:c18')}: mais um dado da Source neste turno` }, function* () { q.casado = J.round; T.dados++; });
    if (q.jardim) for (const x of H.mao) { const d = this.def(x.key); if (d.type !== 'spell') continue; d.modes.forEach((m, i) => { const custo = m.mode === 'strong' ? ['black'] : [], c = { carta: x, cores: d.color }; if (this.naHora(m) && this.podePagar(custo) && this.util(m.effects, c)) põe({ tipo: 'qf', carta: x.key, id: x.id, texto: custo.length ? tx`${this.nm(x.key, i)}, só com 1 mana preto` : tx`${this.nm(x.key, i)}, de graça`, detalhe: this.texto(x.key, i, m) }, function* () { q.jardim = false; yield* this.jogaCarta(x, i, m, c, custo); }); }); }
    if (C || T.juntando || T.labirinto || T.restaurando || (T.conjunto && !T.agiu) || this.errante(H.pos) || this.fortificado(H.pos)) return; const h = this.aqui();
    if (h.ruina && !h.escudo && !T.interagindo && J.ruinas.length) { const troca = () => { J.ruinas.push(h.ruina.key); h.ruina = { key: J.ruinas.shift(), visivel: true }; for (const f of h.inimigos.splice(0)) this.devolve(f); this.trava(); this.diz(tx`Ruína nova: ${this.nm(h.ruina.key)}`, true); };
      if (q.tesouro) põe({ tipo: 'qf', carta: 'qf:m10', texto: tx`${this.nm('qf:m10')}: trocar a ruína daqui` }, function* () { q.tesouro = false; troca(); });
      if (q.saqueadora && !T.agiu && this.def(h.ruina.key).enemies && this.def(h.ruina.key).reward && !this.ocupado(H.pos)) põe({ tipo: 'qf', carta: 'qf:u19', texto: tx`${this.nm('qf:u19')}: pegar o prêmio da ruína sem lutar` }, function* () { q.saqueadora = false; T.agiu = true; T.podeMover = false; T.move = 0; T.premios.push(...this.def(h.ruina.key).reward); troca(); }); }
    for (const x of H.mao) if (ehQf(x.key)) { const d = QF[x.key.slice(3)]; if (this.podeQf(x, d)) põe({ tipo: 'qf', carta: x.key, id: x.id, texto: tx`Quest: ${this.nome(x)}` }, function* () { yield* this.tentaQf(x, d); }); }
  },
  podeQf(x, d = QF[x.key.slice(3)]) { const T = this.T; if ((d.acao && (T.agiu || T.interagindo || T.conjunto)) || (d.luta && T.interagindo)) return false; return (d.ja || d.solta || this.siteQf(x, this.H.pos)) && (!d.se || !!d.se.call(this, x)); },
  *tentaQf(x, d) {
    const T = this.T; T.jogou = true; this.tira('mao', x.id); /* fora da mão enquanto é resolvida */ const r = d.faz ? yield* d.faz.call(this, x) : true; if (d.acao && r !== false) { T.agiu = true; T.podeMover = false; T.move = 0; }
    if (r === 'falhou') return yield* this.falhaQf(x); if (r === 'sumiu') return; if (r === false || r === 'nada' || r === 'feito') { this.H.mao.push(x); return; } yield* this.cumpreQf(x, r);
  },
  *cumpreQf(x, r) {
    const d = QF[x.key.slice(3)], H = this.H; this.tira('mao', x.id); H.qf.push(x.key); this.diz(tx`Quest de fãs cumprida: ${this.nome(x)}`); if (!d.ja && x.onde === H.pos) this.fama(3); if (d.premio) yield* d.premio.call(this, r, x);
  },
  *falhaQf(x) { const d = QF[x.key.slice(3)]; this.tira('mao', x.id); for (const c of ['passo', 'fica', 'alvo', 'visto', 'parado']) delete x[c]; this.H.descarte.push(x); this.diz(tx`Quest de fãs: ${this.nome(x)} falhou e foi para o descarte`); if (d.castigo) yield* d.castigo.call(this); },
  /** A cada espaço andado: viagens com volta. */
  *andouQf(p) { for (const x of this.H.mao.filter(x => ehQf(x.key))) { const d = QF[x.key.slice(3)]; d.anda?.call(this, x, p); if (d.sozinha && !this.T.lutar && d.sozinha.call(this, x)) yield* this.cumpreQf(x, true); } },
  /** Fim do turno: o que se cumpre sozinho e as imediatas que não foram cumpridas. */
  *fechaQf() {
    const H = this.H, T = this.T; for (const x of H.mao.filter(x => ehQf(x.key))) {
      if (!H.mao.includes(x)) continue; const d = QF[x.key.slice(3)]; if (d.sozinha?.call(this, x)) { yield* this.cumpreQf(x, true); continue; }
      if (x.fica && x.fica.turno <= H.turnos) { const ok = x.fica.turno === H.turnos && x.fica.p === H.pos && !T.moveu; delete x.fica; if (ok) { yield* this.cumpreQf(x, true); continue; } if (d.ja) { yield* this.falhaQf(x); continue; } this.diz(tx`${this.nome(x)}: você saiu do lugar`); }
      if (x.key === 'qf:m05') { x.parado = this.siteQf(x, H.pos) && !T.moveu ? (x.parado ?? 0) + 1 : 0; if (x.parado && (yield* this.escolhe(tx`${this.nome(x)}: concluir agora por Reputation +${x.parado}?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Esperar mais um turno'), v: 0 }])).v) yield* this.cumpreQf(x, true); continue; }
      if (d.ja && !x.passo && !x.fica) yield* this.falhaQf(x);
    }
  },

  // ---------- pagar ----------
  *ouQf(l) { return (yield* this.escolhe(tx('Cumprir de que jeito?'), l.map((texto, v) => ({ texto, v })))).v; },
  *descartaQf(n, semFerida) { for (let i = 0; i < n; i++) { const l = this.maoQf().filter(x => !semFerida || x.key !== 'wound'); if (!l.length) return false; this.H.descarte.push(this.tira('mao', (yield* this.escolhe(tx`Descartar qual carta? (${i + 1} de ${n})`, l.map(x => ({ texto: this.nome(x), carta: x.key, v: x, confirma: 1 })))).v.id)); } return true; },
  *jogaForaQf(tipos) { const l = this.maoQf().filter(x => tipos.includes(this.def(x.key).type)); if (!l.length) return null; return this.tira('mao', (yield* this.escolhe(tx('Tirar do seu baralho qual carta?'), l.map(x => ({ texto: this.nome(x), carta: x.key, v: x, confirma: 1 })))).v.id); },
  *cristaisQf(n) { const c = this.H.cristais; if (soma(Object.values(c)) < n) return false; for (let i = 0; i < n; i++) c[yield* this.escolheCor(tx`Pagar qual cristal? (${i + 1} de ${n})`, BASICAS.filter(x => c[x]))]--; return true; },
  /** Dá para pagar n manas de qualquer cor? */
  podePagarQf(n) { return this.manaTotal() >= n; },
  *manasQf(n) { for (; n > 0; n--) { const t = TODAS.filter(c => this.podePagar([c])); if (!t.length) return; yield* this.pagar([yield* this.escolheCor(tx('Pagar qual cor?'), t)]); } },
  *corQf() { this.cristal(yield* this.escolheCor(tx('Recompensa: qual cristal?'), BASICAS)); },
  ganhaQf(key) { this.H.deck.unshift(this.nova(key)); this.trava(); this.diz(tx`Ganhou ${this.nm(key)}: vai para o topo do Deed deck`); },
  velhaQf() { const x = this.J.ofertaAcoes.at(-1); if (!x) return; this.tiraOferta('acao', x); this.ganhaQf(x); },
  *ofertaQf(q, f) { const l = (q === 'spell' ? this.J.ofertaSpells : this.J.ofertaAcoes).filter(f); if (!l.length) return this.diz(tx('Não há carta dessa cor na oferta')); const x = (yield* this.escolhe(tx('Pegue uma carta da oferta'), l.map(x => ({ texto: this.nm(x), carta: x, v: x })))).v; this.tiraOferta(q, x); this.ganhaQf(x); },
  *prontasQf(n, nivel) { for (let i = 0; i < n; i++) { const l = this.H.units.filter(u => u.gasta && this.def(u.key).level <= nivel); if (!l.length) return; const u = (yield* this.escolhe(tx('Deixar qual Unit Ready?'), [...l.map(u => ({ texto: this.nomeUnit(u), v: u })), { texto: tx('Nenhuma'), v: null }])).v; if (!u) return; u.gasta = false; } },
  /** Como ao subir de Level: 2 da sua pilha, fica com 1. `troca`: a Orb of Terror devolve a outra e uma da oferta comum à pilha. */
  *skillQf(troca) {
    const H = this.H, J = this.J, duas = H.pilhaSkills.splice(0, 2); if (!duas.length) return; this.trava(); const v = (yield* this.escolhe(tx('Escolha uma Skill'), duas.map(x => ({ texto: tx`Nova Skill: ${this.nm(x)}`, skill: x, v: [x, false] })))).v[0], resto = duas.filter(x => x !== v); yield* this.ganhaSkill(v); if (!troca) { J.skillsComuns.push(...resto); return; }
    if (J.skillsComuns.length) { const c = (yield* this.escolhe(tx('Pôr na sua pilha qual Skill da oferta comum?'), J.skillsComuns.map(x => ({ texto: this.nm(x), v: x })))).v; J.skillsComuns.splice(J.skillsComuns.indexOf(c), 1); resto.push(c); } H.pilhaSkills.push(...resto); this.embaralha(H.pilhaSkills); this.trava();
  },
  trocaQf(H) { return [...H.deck, ...H.descarte].filter(x => ['spell', 'advanced_action'].includes(this.def(x.key).type)).sort((a, b) => a.key < b.key ? -1 : 1); },
  *vaiQf(l) { if (!l.length) return this.diz(tx('Não há para onde ir')); const p = (yield* this.escolhe(tx('Ir para onde?'), [...l.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })), { texto: tx('Ficar aqui'), v: null }])).v; if (!p) return; this.diz(tx`Foi para ${this.nomeEspaco(p)}`); yield* this.entra(p, true); },

  /** Joga cartas até juntar o que a Quest pede. `o`: el (elemento), kind (ranged ou siege), de/min (tanto vindo de uma carta), dobra (Block elemental em dobro), orbe. */
  *reuneQf(x, tipo, n, o = {}) {
    const T = this.T, luta = ['block', 'attack'].includes(tipo), antes = { naFase: T.naFase, ataque: T.ataque, bloqueio: T.bloqueio, fimCombate: T.fimCombate, influence: T.influence, podeMover: T.podeMover }, um = v => typeof v === 'function' ? v({ i: { hab: [], res: [] }, a: { element: 'physical', value: 0 } }) : v;
    T.juntando = { tipo, n, tem: tipo === 'heal' ? T.cura ?? 0 : 0, qf: true }; if (tipo === 'move') T.podeMover = true; if (luta) { T.ataque = []; T.bloqueio = []; T.naFase = []; T.fimCombate = []; this.C = { inimigos: [], p: null, units: 'all', noturno: false, fase: tipo === 'block' ? 'block' : 'attack', feridas: 0, assalto: false, pagos: [], derrotadosFase: [], obra: true }; }
    const serve = p => (!o.el || p.element === o.el || p.element === 'cold_fire') && (!o.kind || p.kind === 'siege' || (o.kind === 'ranged' && p.kind === 'ranged')), conta = () => {
      if (tipo === 'influence') return [T.influence, T.juntando.promessa ?? 0]; if (tipo === 'move') return [T.move, 0]; if (tipo === 'heal') return [T.juntando.tem, 0];
      if (tipo === 'block') { const l = T.bloqueio.filter(serve); return [soma(l.map(b => um(b.value) * (o.dobra && b.element !== 'physical' ? 2 : 1))), soma(T.bloqueio.filter(b => b.c?.carta?.key === o.de).map(b => um(b.value)))]; }
      const ps = this.partes(), e = t => soma(ps.filter(p => p.element === t).map(p => p.value)); if (o.orbe) return [+(e('cold_fire') >= 1 || (e('ice') >= 2 && e('fire') >= 2)), 0]; return [soma(ps.filter(serve).map(p => p.value)), soma(ps.filter((p, i) => T.ataque[i].c?.carta?.key === o.de && serve(p)).map(p => p.value))];
    }, pede = tipo === 'attack' ? o.orbe ? `${golpe('melee', 'cold_fire', 1)}${tx(' ou ')}${golpe('melee', 'ice', 2)} + ${golpe('melee', 'fire', 2)}` : golpe(o.kind ?? 'melee', o.el ?? 'physical', n) : tipo === 'block' ? golpe('block', o.el ?? 'physical', n) : { influence: tx`Influence ${n}`, move: tx`Move ${n}`, heal: tx`Heal ${n}` }[tipo], obs = o.de ? tx`, com ${o.min} de ${this.nm(o.de)}` : ''; let ok = false;
    for (;;) {
      const [v, deCarta] = conta(), pronto = v >= n && (!o.de || deCarta >= o.min), i0 = T.influence, j0 = this.H.jogo.length, e = yield* this.janela(tx`${this.nm(x.key)}, ${pede}${obs}: ${v} de ${n}`, [...(pronto ? [{ tipo: 'acao', texto: tx`Pagar ${pede}`, vai: true }] : []), { texto: tx('Desistir'), tipo: 'fim', sai: true }]); if (e) { ok = !o.sai && !e.sai; break; }
      if (tipo === 'influence' && o.de && this.H.jogo.length > j0 && this.H.jogo.at(-1).key === o.de) T.juntando.promessa = Math.max(T.juntando.promessa ?? 0, T.influence - i0);
    }
    if (tipo === 'heal' && this.guardaCura) T.cura = Math.max(0, T.juntando.tem - (ok ? n : 0)); if (tipo === 'influence') T.influence = Math.max(0, T.influence - (ok ? n : 0)); if (tipo === 'move') { if (ok) T.move -= n; T.podeMover = antes.podeMover; if (!antes.podeMover) T.move = 0; }
    T.juntando = null; if (luta) { this.C = null; const fim = T.fimCombate; Object.assign(T, { naFase: antes.naFase, ataque: antes.ataque, bloqueio: antes.bloqueio, fimCombate: antes.fimCombate, influence: antes.influence }); for (const y of fim) yield* this.fazer(y.e.effects, y.c); } return ok;
  },

  // ---------- Spells pedidas pelas cartas ----------
  jaLancou({ cores, forte }) { return this.T.magias.some(m => m.tipo === 'spell' && m.p === this.H.pos && (!forte || m.forte) && (!cores || this.def(m.key).color.some(c => cores.includes(c)))); },
  feiticosQf({ cores, forte } = {}) { return this.H.mao.flatMap(x => { const d = this.def(x.key); return d.type !== 'spell' || (cores && !d.color.some(c => cores.includes(c))) ? [] : d.modes.map((m, i) => ({ x, m, i })).filter(({ m }) => (!forte || m.mode === 'strong') && this.pagaModo(m)); }); },
  *lancaQf(o) {
    if (!o.ignora && this.jaLancou(o)) return true; const l = this.feiticosQf(o); if (!l.length) return false; const v = (yield* this.escolhe(tx('Lançar qual Spell?'), [...l.map(v => ({ texto: this.nm(v.x.key, v.i), carta: v.x.key, detalhe: this.texto(v.x.key, v.i, v.m), v })), { texto: tx('Desistir'), v: null }])).v; if (!v) return false;
    const c = { carta: v.x, cores: this.def(v.x.key).color }; yield* this.jogaCarta(v.x, v.i, v.m, c, undefined, o.ignora || !this.util(v.m.effects, c)); return true;
  },

  // ---------- lutas ----------
  /** Luta contra fichas novas. Devolve os inimigos se venceu, ou null. `exato`: falta 1 para derrotar, e a ficha fica viva. */
  *lutaQf(cores, o = {}) {
    const l = []; for (const c of cores) { const f = typeof c === 'string' ? yield* this.arcoQf({ ...this.ficha(c), visivel: true }) : c, i = this.monta(f, {}); if (o.morto) this.mortoVivo(i); if (o.semForte) i.hab = i.hab.filter(x => x !== 'fortified'); if (o.semFama) i.fame = 0; if (o.exato) { i.armor = Math.max(1, i.armor - 1); i.fame = 0; i.poupado = true; f.falsa = true; } l.push(i); }
    this.trava(); const sobrou = yield* this.combate({ inimigos: l, units: o.units ?? 'all', noturno: !!o.noite, quest: { exato: o.exato } }); for (const i of sobrou) { if (o.exato) i.f.falsa = false; this.devolve(i.f); } return sobrou.length ? null : l;
  },
  /** Versão morta-viva: metade de tudo, para cima, e nada de especial. Quem invoca ataca com 5. */
  mortoVivo(i) { const m = n => Math.ceil(n / 2); i.armor = m(i.armor - (i.baixo ?? 0)); delete i.ficha; delete i.baixo; delete i.defende; i.fame = m(i.fame); i.hab = []; i.res = []; i.res0 = []; i.ataques = i.ataques.some(a => a.invoca) ? [{ value: 5, element: 'physical', hab: [] }] : i.ataques.map(a => ({ value: m(a.value), element: 'physical', hab: [] })); i.nome = tx`${i.nome} (morto-vivo)`; return i; },
  /** Luta para domar: só serve a soma exata. Procura o conjunto de ataques que dá certo. */
  exataQf(i, fase, partes) { const n = Math.min(partes.length, 10); for (let m = (1 << n) - 1; m > 0; m--) { const l = partes.filter((_, j) => j < n && m >> j & 1), r = this.contaAtaque([i], fase, l); if (r.total === r.needed) return { ...r, l: partes.flatMap((_, j) => j < n && m >> j & 1 ? [j] : []) }; } return null; },
  /** Uma ficha de inimigo vira Unit de Level II: só Attack X ou Block X. */
  *recrutaFicha(f, morto) {
    const anao = f.key === 'anao', d = anao ? null : this.def(f.key), key = `ficha:${f.key}${morto ? ':m' : ''}`; if (!this.C_.has(key)) {
      const m = n => morto ? Math.ceil(n / 2) : n, v = anao ? 0 : d.attacks.some(a => a.summon) ? 5 : m(Math.max(...d.attacks.map(a => a.value))), nm = () => this.nm(f.key), modo = (texto, effects, x) => ({ mode: 'ability', get text() { return texto(); }, cost: 'spend_unit', timing: 'any', effects, ...x });
      this.C_.set(key, { key, conjunto: 'Criado por fãs', modos: [], estrutura: { get name() { return anao ? tx('Anão') : morto ? tx`${nm()} (morto-vivo)` : nm(); }, type: 'unit', color: 'none', level: anao ? 1 : 2, armor: anao ? 1 : m(d.armor), resistances: [], recruit: { influence: 0, sites: [], interaction_only: true }, modes: anao ? [modo(() => tx('Neste turno, atravesse Mountains por 3 de Move.'), [{ do: 'allow_terrain', terrain: 'mountain', cost: 3 }], { timing: 'moving' })] : [modo(() => `${golpe('melee', 'physical', v)}.`, [{ do: 'attack', kind: 'melee', element: 'physical', amount: v }]), modo(() => `${golpe('block', 'physical', v)}.`, [{ do: 'block', element: 'physical', amount: v }])] } });
    }
    this.J.ofertaUnits.push(key); f.falsa = false; if (yield* this.recebeUnit(key)) { if (!anao) this.H.units.at(-1).ficha = f; return true; } this.J.ofertaUnits.splice(this.J.ofertaUnits.lastIndexOf(key), 1); if (!anao) this.devolve(f); return false;
  },
  /** Rainbow: trocar um inimigo recém-sorteado por outro da mesma cor. */
  *arcoQf(f) {
    const q = this.H?.qx; if (!q?.arco || !f.cor || f.fac) return f; if (!(yield* this.escolhe(tx`${this.nm('qf:m29')}: trocar ${this.nm(f.key)} por outro inimigo da mesma cor?`, [{ texto: tx('Não'), v: 0 }, { texto: tx('Sim'), v: 1 }])).v) return f;
    q.arco = false; this.devolve(f); const { visivel, id, key, cor, ...x } = f, g = Object.assign(this.ficha(cor), x, { visivel: true }); this.trava(); this.diz(tx`Entrou no lugar dele: ${this.nm(g.key)}`); return g;
  },
  *antesQf(inimigos, p, assalto) {
    const C = this.C, H = this.H, J = this.J, q = H.qx; C.gastasQf = H.units.filter(u => u.gasta); if (!C.quest && q.arco) for (const [n, i] of inimigos.entries()) if (q.arco && !i.f.visivel && i.f.cor && !i.f.fac && !i.lider && !i.tropa) { this.trava(); const g = yield* this.arcoQf(i.f); if (g === i.f) { i.f.visivel = true; continue; } const h = J.mapa[i.errante ?? p], c = h?.local === 'city' && !i.errante ? h.cores[0] : null; if (h) h.inimigos = h.inimigos.map(f => f === i.f ? g : f); inimigos[n] = this.monta(g, { fortificado: i.local, muro: i.muro, errante: i.errante, city: c }); }
    if (!assalto || !p) return; const h = J.mapa[p]; const m = H.mao.find(x => x.key === 'qf:m03' && x.passo && this.fortesQf(x).includes(p)); if (m) { m.alvo = p; C.furtivo = true; this.diz(tx`${this.nm('qf:m03')}: sem fases de Block e de dano nesta luta`); } if (h.local !== 'city') return;
    if (q.pedreiro) { q.pedreiro = false; C.dobraQf = true; this.diz(tx`${this.nm('qf:u14')}: Siege Attacks em dobro nesta luta`); }
    if (q.infiltrado) { const l = inimigos.filter(i => i.local); if (l.length) { q.infiltrado = false; const i = (yield* this.escolhe(tx`${this.nm('qf:c06')}: qual inimigo perde a fortificação do local?`, l.map(i => ({ texto: i.nome, inimigo: i.id, v: i })))).v; i.local = false; } }
  },
  *depoisQf(C) {
    const H = this.H, q = H.qx; for (const u of H.units) if (u.chama && this.T.unitsQueLutaram.has(u)) delete u.chama; if (!q.festa) return; const l = H.units.filter(u => u.gasta && !C.gastasQf.includes(u)); if (!l.length) return; q.festa = false; yield* this.prontasQf(1, 9);
  },
  /** O que as cartas mudam em cada parte do Ataque. */
  parteQf(p, u) { const C = this.C; if (p.element === 'physical') { if (C.fogoQf || u?.chama) p.element = 'fire'; else if (this.H.qx.gelo === this.J.round) p.element = 'ice'; } if (C.dobraQf && p.kind === 'siege') p.value *= 2; return p; },
  /** Rage, Swiftness, Determination e Promise melhoradas, e o Theater. */
  extraQf(stat, v, c) { const q = this.H.qx, key = c?.carta?.key; let n = 0; if ((key === 'rage' && stat === 'attack' && v === 4) || (key === 'swiftness' && stat === 'attack' && v === 3) || (key === 'determination' && stat === 'block' && v === 5) || (key === 'promise' && stat === 'influence' && v === 4)) n += +!!q[key]; if (stat === 'influence' && c?.carta && q.teatro) { q.teatro = false; n += 4; } return n; },
  imuneQf(o) { return !!this.H.qx.medusa && (o.i.key === 'inimigo:medusa' || o.a.ficha?.key === 'inimigo:medusa'); },

  // ---------- mapa ----------
  custoQf(v, de, p, h) {
    const q = this.H.qx; if (q.estrelas && this.J.noite) v = Math.max(0, v - 1); if (q.unicornio && h.terreno === 'plains' && h.local !== 'city') v = Math.max(0, v - 1);
    if (q.vento) { const [a, b] = xy(de), [c, d] = xy(p), s = Object.keys(DIR).find(s => DIR[s][0] === c - a && DIR[s][1] === d - b); if (s === q.vento) v = Math.max(0, v - 2); else if (s && s === gira(q.vento, 3)) v += 2; } return v;
  },
  guiaQf() { if (this.H.qx.guia && !this.T.umEspaco.some(e => e.guia)) this.T.umEspaco.push({ reduce_by: 4, minimum: 0, so: ['wasteland', 'desert', 'swamp'], guia: true }); },
  /** O navio: entrar na água vizinha sem pagar Move. */
  naviosQf() { return this.H.qx.navio === this.J.round ? vizinhos(this.H.pos).filter(p => AGUA.includes(this.J.mapa[p]?.terreno) && !this.ocupado(p)).map(p => ({ tipo: 'mover', texto: tx`Embarcar: ${this.nomeEspaco(p)} (0)`, espaco: p, custo: 0, navio: true })) : []; },
  /** Tiles que podem ser girados ou, com `some`, afundados. */
  tilesQf(afunda) { const J = this.J; return Object.keys(J.tiles).filter(ab => { const c = centro(...xy(ab)), l = [c, ...vizinhos(c)], hs = l.map(p => J.mapa[p]); return !J.virados && !J.qf.mar.includes(ab) && hs.every(h => h && !h.lider && !h.guardado && h.local !== 'portal' && !h.portal) && !l.some(p => this.volkEm(p) || this.apocEm(p)) && !(afunda && (hs.some(h => h.local === 'city' || h.campo) || (J.q?.oferta ?? []).some(Q => Object.values(Q.m).some(p => l.includes(p))))); }); },
  giraTileQf(ab, n) {
    const J = this.J, c = centro(...xy(ab)), [q, r] = xy(c), pos = s => k(q + DIR[s][0], r + DIR[s][1]), para = new Map(Object.keys(DIR).map(s => [pos(s), pos(gira(s, n))])), antes = new Map([...para.keys()].map(p => [p, J.mapa[p]])), vai = p => para.get(p) ?? p; for (const [p, h] of antes) J.mapa[para.get(p)] = h;
    for (const H of J.herois) { H.pos = vai(H.pos); for (const z of ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas']) for (const x of H[z]) if (x.onde) { x.onde = vai(x.onde); if (x.visto) x.visto = x.visto.map(vai); if (x.fica) x.fica.p = vai(x.fica.p); } if (H.qx.aprendiz) H.qx.aprendiz.p = vai(H.qx.aprendiz.p); }
    if (J.qf.portal) J.qf.portal = vai(J.qf.portal); for (const Q of J.q?.oferta ?? []) for (const i in Q.m) Q.m[i] = vai(Q.m[i]); this.T.caminho = this.T.caminho.map(vai); const dentro = p => p === c || para.has(p); J.muros = J.muros.filter(m => !m.split('|').every(dentro)); const g = ((J.giro ??= {})[ab] ?? 0) + n; J.giro[ab] = g % 6; this.marcaTile(this.def(J.tiles[ab]), q, r, g % 6);
  },
  /** Deus dos mares: os sete espaços viram água, os Shields continuam valendo pontos, e quem estava ali vai para a margem. */
  *afundaQf(ab) {
    const J = this.J, c = centro(...xy(ab)), l = [c, ...vizinhos(c)]; for (const p of l) { const h = J.mapa[p]; for (const f of h.inimigos.splice(0)) this.devolve(f); if (h.escudo) h.destruido = h.local; Object.assign(h, { terreno: 'lake', local: null, solto: false, mar: true }); for (const x of ['cores', 'ruina', 'qf', 'qfFora', 'custo']) delete h[x]; }
    J.muros = J.muros.filter(m => !m.split('|').some(p => l.includes(p))); J.qf.mar.push(ab); if (l.includes(J.qf.portal)) delete J.qf.portal; if (J.reserva.length) J.baralhoTiles.push(J.reserva.shift()); this.trava(); this.diz(tx`O tile ${this.nm(J.tiles[ab])} virou água`, true);
    const margem = () => { const m = this.ladoQf(l).filter(p => !l.includes(p) && this.seguro(p)); if (m.length) return m; const d = this.longe([c]), s = [...d.keys()].filter(p => !l.includes(p) && this.seguro(p)); return s.length ? [s[0]] : ['0,0']; };
    for (const H of J.herois) if (l.includes(H.pos) && !H.fora) yield* this.noLugarDe(H, function* () { const m = margem(), p = (yield* this.escolhe(tx('O chão virou água: ir para qual margem?'), m.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })))).v; this.H.pos = p; }); this.T.caminho = [];
  },

  // ---------- turno e Round ----------
  *comecoQf() { const q = this.H.qx; this.guiaQf(); if (q.sono && this.H.deck.length) { q.sono = false; this.trava(tx('você viu o seu Deed deck')); const l = [...this.H.deck].sort((a, b) => a.key < b.key ? -1 : 1), x = (yield* this.escolhe(tx('Pegue uma carta do seu Deed deck'), l.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; this.tira('deck', x.id); this.H.mao.push(x); this.embaralha(this.H.deck); this.trava(); } },
  /** Strange Hourglass: o turno perdido. */
  *pulaQf() { const H = this.H; H.qx.ampulheta = false; H.turnos++; const z = H.deck.length < H.descarte.length ? 'deck' : 'descarte'; [H.mao, H[z]] = [H[z], H.mao]; if (z === 'deck') this.embaralha(H.deck); this.trava(); this.diz(tx`${this.nm('qf:u10')}: perdeu o turno e trocou a mão por ${H.mao.length} cartas`); },
  /** Mining Town: quantos cristais a mina rende no fim deste turno. */
  *minaQf() { const x = this.H.mao.find(x => x.key === 'qf:m02' && x.passo && x.turno < this.H.turnos && this.pertoQf(x, h => h.local === 'crystal_mine').includes(this.H.pos)); if (!x) return 1; yield* this.cumpreQf(x, true); return 3; },
  /** Recruitment Agent: escolher as Units da oferta nova. */
  *agenteQf() {
    const J = this.J, antes = this.H; for (const H of J.herois) if (H.qx.agente && !H.fora) { H.qx.agente = false; this.H = H; for (const [i, x] of J.ofertaUnits.entries()) { if (this.def(x).type !== 'unit') continue; const b = J.baralhoUnits[this.def(x).level >= 3 ? 'elite' : 'regular'], l = [...new Set([x, ...b])].sort(), v = (yield* this.escolhe(tx`${this.nm('qf:u03')}: qual Unit entra na vaga ${i + 1}?`, l.map(u => ({ texto: this.nm(u), carta: u, v: u })))).v; if (v === x) continue; b.splice(b.indexOf(v), 1); b.push(x); J.ofertaUnits[i] = v; if (J.volk && i < J.volk.vagas.length) J.volk.vagas[i] = v; } for (const b of Object.values(J.baralhoUnits)) this.embaralha(b); this.trava(); } this.H = antes;
  },
};
