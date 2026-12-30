// Quests do Apocalypse Dragon: as 30 cartas, a oferta, os pagamentos fora de combate, e os cenários For the Council e The Fractured Lands.
// Aqui só há números e o que cada etapa pede; nomes, imagens e textos das cartas vêm do repositório privado.
import { DIR, k, vizinhos, xy } from './mapa.js?v=65';
import { BASICAS, COR_M } from './efeitos.js?v=65';
import { FACCOES } from './expansoes.js?v=65';
import { nome, tx } from '../idioma.js?v=65';

export const QUESTS_CEN = ['for_the_council', 'fractured_lands'];
const TODAS = ['red', 'blue', 'white', 'green', 'gold', 'black'], GIRO = ['E', 'NE', 'NW', 'W', 'SW', 'SE'];
const HABITADOS = ['village', 'monastery', 'keep', 'mage_tower', 'city', 'oasis', 'refugee_camp'], AVENTURA = ['monster_den', 'spawning_grounds', 'dungeon', 'tomb', 'ancient_ruins'], MARCADOS = ['maze', 'labyrinth', 'ziggurat', 'pyramid'];
const MINAS = ['crystal_mine', 'deep_mine'], CONSELHO = 'council_of_the_void', CULTO = 'apocalypse_cult', soma = l => l.reduce((a, b) => a + b, 0);
const PRACA = ['village', 'keep', 'mage_tower', 'oasis'], POVO = ['village', 'monastery', 'oasis', 'refugee_camp'], ESTUDO = ['mage_tower', 'monastery', 'city'];
/** Lado do espaço depois de girar o tile `n` vezes 60° para a esquerda. */
export const gira = (s, n) => s === 'C' || !n ? s : GIRO[(GIRO.indexOf(s) + n) % 6];
const alinhados = (a, b) => { const [q, r] = xy(a), [s, t] = xy(b); return a !== b && (q === s || r === t || q + r === s + t); };
const degrau = (n, ...l) => l.findIndex(x => n <= x); // em que faixa de level cai

/**
 * tipo: S simples, P pessoal, I independente, C coletiva. Cada etapa: `p`, a ordem; `modo`, 'inter' (dentro de uma interação), 'acao' (gasta a ação) ou nada (livre);
 * `em`, os locais; `marca`: põe a ficha da Quest aqui, ou exige estar nela; `naMarca`: só na ficha. `custo`: Influence na interação. `paga`: o que juntar fora dela.
 * `se` diz se dá agora; `faz` devolve false quando a etapa não foi cumprida.
 */
export const QUESTS = {
  1: { tipo: 'S', ini: true, passos: [
    { id: '1a', p: 1, modo: 'inter', em: PRACA, custo: 4, *faz() { this.fama(1); this.reputacao(1); yield* this.premio({ item: 'crystal_random', count: 1 }); } },
    { id: '1b', p: 1, modo: 'acao', em: PRACA, falha: true, *faz() { if (!(yield* this.duelo(['gray']))) return false; this.fama(1); yield* this.premio({ item: 'crystal_random', count: 1 }); } },
    { id: '1c', p: 1, em: PRACA, paga: { attack: 1 }, *faz() { this.fama(1); this.reputacao(-1); } }] },
  2: { tipo: 'P', ini: true, passos: [
    { id: '1', p: 1, modo: 'inter', em: HABITADOS, marca: true, custo: 0 },
    { id: '2', p: 2, em: HABITADOS, se(Q) { return Q.m[''] && Q.m[''] !== this.H.pos; }, *faz(Q) { const d = this.longe([Q.m['']]).get(this.H.pos) ?? 99; yield* this.premio(d <= 3 ? { item: 'crystal_random', count: 1 } : d <= 6 ? { item: 'crystal_random', count: 2 } : { item: 'crystal_choice', count: 2 }); } }] },
  3: { tipo: 'P', ini: true, passos: [
    { id: '1', p: 1, modo: 'inter', em: HABITADOS, custo: 4 },
    { id: '2', p: 2, se(Q) { return this.abatesDe(Q).some(x => x.errante); }, *faz(Q) { const l = this.abatesDe(Q).filter(x => x.errante); ((l.find(x => x.cor !== 'brown') ?? l[0]).usos ??= []).push(Q.n); } },
    { id: '3', p: 3, se(Q) { return this.abatesDe(Q).some(x => x.cor === 'brown'); } },
    { id: '4', p: 4, se() { return this.clareira(this.aqui()) && TODAS.some(c => this.podePagar([c])); }, *faz() { yield* this.pagaUmMana(); yield* this.premioLogo('artifact'); } }] },
  4: { tipo: 'I', ini: true, passos: [
    { id: '1', p: 1, modo: 'inter', em: POVO, marca: true, custo: 0 },
    { id: '2', p: 2, se() { return this.semLocal(this.H.pos) && ERVA[this.aqui().terreno] && this.T.move >= 1 && !this.T.agiu; }, *faz(Q) { this.T.move--; (Q.manas ??= {})[this.eu] = ERVA[this.aqui().terreno]; } },
    { id: '3', p: 3, naMarca: true, *faz(Q) { const a = Q.manas[this.eu], b = this.rolaDado(); this.trava(tx('dados foram rolados')); this.lembra(Q, { cores: BASICAS.includes(b) && b !== a ? [a, b] : [a] }); } }] },
  5: { tipo: 'I', ini: true, vale(Q) { return this.modRep() >= 0; }, ao(Q) { const l = this.J.baralhoUnits.regular, n = l.findIndex(x => this.def(x).level === 2 && x !== 'magic_familiars'); if (n < 0) return; const fora = l.splice(0, n + 1); Q.carta = fora.pop(); Q.de = 'regular'; l.push(...fora); }, passos: [
    { id: '1', p: 1, em: HABITADOS, se() { return this.temCarta() || TODAS.some(c => this.podePagar([c])); }, *faz() { const c = this.temCarta(), m = TODAS.some(x => this.podePagar([x])); if ((yield* this.escolhe(tx('O que você entrega?'), [...(c ? [{ texto: tx('Descartar uma carta'), v: 1 }] : []), ...(m ? [{ texto: tx('Pagar um mana'), v: 0 }] : [])])).v) yield* this.descartaUma(); else yield* this.pagaUmMana(); } },
    { id: '2', p: 2, segue: true, se(Q) { return this.abatesDe(Q).some(x => !x.abriuMao); }, *faz(Q) { const l = this.abatesDe(Q).filter(x => !x.abriuMao), x = (yield* this.escolhe(tx('Abrir mão da Fame de qual inimigo?'), l.map(x => ({ texto: `${x.nome} (${x.fame})`, v: x })))).v; x.abriuMao = true; if (x.fame) this.fama(-x.fame); } },
    { id: '3', p: 3, se(Q) { return !!Q.carta && this.famaNumaLuta(Q) >= 4; }, *faz(Q) { const key = Q.carta; Q.carta = null; this.H.units.push({ ...this.nova(key), gasta: false, feridas: 0, lealdade: false, comandoQuest: Q.n }); this.T.novasUnits.push(this.H.units.at(-1)); this.T.recrutadas++; this.marco('recrutou'); this.diz(tx`Recrutou ${this.nm(key)}`); } }] },
  6: { tipo: 'I', ini: true, passos: [
    { id: '1', p: 1, modo: 'acao', marca: true, se() { return this.aqui().terreno === 'hills' && this.semLocal(this.H.pos); }, *faz() {
      const n = (yield* this.escolhe(tx('Contra quantos goblins você quer lutar?'), [1, 2, 3].map(n => ({ texto: String(n), v: n })))).v, c = this.rolaDado(), total = n + ({ red: 1, green: 1, black: 2 }[c] ?? 0); this.trava(tx('dados foram rolados')); this.diz(tx`Dado ${COR_M[c]}: ${total} goblin(s)`);
      return !(yield* this.combate({ inimigos: Array.from({ length: total }, () => this.monstro('quest:goblin', tx('Goblin'), { armor: 1, fame: 1, ataques: [{ value: 1, element: 'physical', hab: [] }] })) })).length;
    } },
    { id: '2', p: 2, naMarca: true, paga: { influence: 4 }, se(Q) { return this.J.herois.every((h, i) => h.fora || Q.feito[i] >= 1); }, *faz() { Object.assign(this.aqui(), { local: 'crystal_mine', cores: [...BASICAS], novo: true }); this.diz(tx('As colinas agora têm uma mina de qualquer cor')); } }] },
  7: { tipo: 'P', ini: true, passos: [
    ...[['1', 'hills'], ['2', 'plains'], ['3', 'forest']].map(([id, t], i) => ({ id, p: i + 1, marca: id, se() { return this.aqui().terreno === t; } })),
    { id: '4', p: 4, se(Q) { const l = Object.values(Q.m); return l.length === 3 && l.every(p => alinhados(p, this.H.pos)); }, *faz() { yield* this.premio({ item: 'crystal_random', count: 2 }); } }] },
  8: { tipo: 'C', ini: true, ao(Q) { Q.carta = this.J.baralhoSpells.shift() ?? null; Q.de = 'spell'; }, passos: [
    { id: '1', p: 1, em: HABITADOS, se(Q) { return this.pistas(Q).length > 0; }, *faz(Q) { yield* this.poeMarca(Q, this.pistas(Q)); } },
    { id: '2', p: 2, modo: 'inter', naMarca: true, custo: 2, se(Q) { return this.fugas(Q).length > 0; }, *faz(Q) { yield* this.poeMarca(Q, this.fugas(Q)); this.poeInimigo(Q, ['gray', 'violet', 'white'][degrau(this.nivel(), 3, 6, 99)]); } },
    { id: '3', p: 3, modo: 'acao', naMarca: true, *faz(Q) { if (!(yield* this.lutaDaCarta(Q))) return false; if (Q.carta) { this.H.deck.unshift(this.nova(Q.carta)); this.diz(tx`Ganhou ${this.nm(Q.carta)}`); Q.carta = null; } } }] },
  9: { tipo: 'C', ini: true, passos: [
    { id: '1', p: 1, em: ['village'], marca: true, *faz(Q) { this.poeInimigo(Q, 'gray'); this.poeInimigo(Q, 'gray'); } },
    { id: '2', p: 2, modo: 'acao', naMarca: true, *faz(Q) { if (!(yield* this.lutaDaCarta(Q, true))) return false; yield* this.premio({ item: 'crystal_choice', count: 1 }); } },
    { id: '3', p: 3, modo: 'acao', naMarca: true, *faz(Q) { if (!(yield* this.lutaDaCarta(Q))) return false; yield* this.premio({ item: 'crystal_random', count: 2 }); } }] },
  10: { tipo: 'S', passos: [
    { id: '1a', p: 1, modo: 'acao', em: POVO, falha: true, se() { return this.temCarta() && this.keepsPerto(true).length > 0; }, *faz() { return yield* this.vinhoDrogado(); } },
    { id: '1b', p: 1, em: POVO, paga: { influence: 2 }, se() { return this.keepsPerto().length > 0; }, *faz() { yield* this.premio({ item: 'crystal_random', count: 1 }); } }] },
  11: { tipo: 'S', passos: [{ id: '1', p: 1, modo: 'acao', em: MINAS, marca: true, *faz() {
    const cs = this.aqui().cores, c = yield* this.escolheCor(tx('Lutar pela cor de qual cristal?'), cs);
    if (!(yield* this.duelo({ blue: ['violet', 'violet'], red: ['red'], green: ['green', 'green', 'green'], white: ['gray', 'white'] }[c], { posse: CONSELHO, mais: cs.length > 1 ? 1 : 0 }))) return false; yield* this.premioLogo('artifact');
  } }] },
  12: { tipo: 'P', passos: [
    { id: '1', p: 1, modo: 'inter', em: HABITADOS, custo: 0, se() { return this.modRep() >= 0 && this.recrutaveis().length > 0; }, *faz(Q) { const x = (yield* this.escolhe(tx('Pegue uma Unit da oferta, de graça'), this.recrutaveis().map(x => ({ texto: this.nm(x), carta: x, v: x })))).v; if (!(yield* this.recebeUnit(x))) return false; this.H.units.at(-1).quest = Q.n; } },
    { id: '2', p: 2, nunca: true }] }, // a etapa 2 é o próprio assalto: ver fimDoResgate
  13: { tipo: 'P', vale() { return !this.H.queimou; }, passos: [
    { id: '1', p: 1, marca: true, se() { const h = this.aqui(); return (h.local === 'monastery' && !!h.escudo) || h.destruido === 'monastery'; } },
    { id: '2a', p: 2, ponto: false, em: [...POVO, 'magical_glade'], *faz(Q) { const h = this.J.mapa[Q.m['']]; h.local = 'monastery'; h.destruido = null; h.escudo = false; h.dono = undefined; this.poeAcaoNasUnits(); this.trava(); this.reputacao(1); this.diz(tx('O mosteiro foi restaurado')); } },
    { id: '2b', p: 2, modo: 'inter', em: ['village', 'monastery', 'magical_glade', 'oasis'], custo: 0, se() { return this.irmaos(!this.T.interagindo).length > 0; }, *faz() { const l = this.irmaos(), o = (yield* this.escolhe(tx('Recrutar qual Unit, com desconto de 2?'), [...l.map(([x, n]) => ({ texto: `${this.nm(x)}: ${n}`, carta: x, v: [x, n] })), { texto: tx('Desistir'), v: null }])).v; if (!o || !(yield* this.recruta(o[0]))) return false; this.T.descontado = o[1]; } },
    { id: '2c', p: 2, modo: 'acao', em: ['village', 'monastery', 'magical_glade', 'oasis'], falha: true, *faz() { return yield* this.duelo(['violet']); } }] },
  14: { tipo: 'P', passos: [
    { id: '1', p: 1, em: ['village', 'monastery', 'city', 'refugee_camp', 'oasis'] },
    ...[['2a', 'green', x => !['red', 'brown'].includes(x.cor)], ['2b', 'blue', x => x.cor === 'brown'], ['2c', 'red', x => x.cor === 'red']].map(([id, cor, f]) => ({ id, p: 2, se(Q) { return this.abatesDe(Q).some(x => x.cor && f(x)); }, *faz(Q) { Q.mana = cor; } })),
    { id: '3', p: 3, em: ['village', 'monastery', 'city', 'oasis'], *faz(Q) { this.reputacao(1); this.fama({ green: 1, blue: 2, red: 3 }[Q.mana]); } }] },
  15: { tipo: 'P', passos: [
    { id: '1', p: 1, em: ['keep', 'mage_tower'], marca: true, se() { return this.T.conquistas.includes(this.H.pos); }, *faz(Q) { this.poeInimigo(Q, 'gray'); this.poeInimigo(Q, 'violet'); Q.turno = this.H.turnos; } },
    { id: '2a', p: 2, modo: 'acao', naMarca: true, se(Q) { return (Q.turno < this.H.turnos || Q.dono !== this.eu) && !this.T.moveu && !this.T.explorou; }, *faz(Q) { Q.turno = this.H.turnos; return yield* this.lutaDaCarta(Q, false, { semFort: true, bloqueio: 5 }); } }] },
  16: { tipo: 'P', passos: [
    { id: '1', p: 1, ponto: false, em: ['village', 'keep', 'city', 'refugee_camp', 'oasis'], marca: true, se() { return this.modRep() >= 1; } },
    { id: '2', p: 2, se(Q) { return this.abatesDe(Q).some(x => x.cor); }, *faz(Q) { const de = x => ['green', 'white', 'blue', 'red'][degrau(x.fame + this.nivel(), 4, 9, 14, 999)], l = [...new Set(this.abatesDe(Q).filter(x => x.cor).map(de))]; Q.mana = yield* this.escolheCor(tx('Qual ficha de mana vai na carta?'), l); } },
    { id: '3a', p: 3, naMarca: true, *faz(Q) { for (let n = PESO[Q.mana]; n > 0; n--) { const c = this.rolaDado(); this.H.manas[c]++; this.diz(tx`Ganhou mana ${COR_M[c]}`); } this.trava(tx('dados foram rolados')); } },
    { id: '3b', p: 3, ponto: false, se(Q) { return this.deGraca(PESO[Q.mana]).length > 0; }, *faz(Q) { const x = (yield* this.escolhe(tx('Pegue uma Unit da oferta, de graça'), [...this.deGraca(PESO[Q.mana]).map(x => ({ texto: this.nm(x), carta: x, v: x })), { texto: tx('Desistir'), v: null }])).v; return !!x && (yield* this.recebeUnit(x)); } }] },
  17: { tipo: 'P', passos: [
    { id: '1', p: 1, nunca: true }, // é o saque da vila: ver saque
    { id: '2', p: 2, modo: 'acao', falha: true, se(Q) { return (Q.turno < this.H.turnos || Q.dono !== this.eu) && !this.T.moveu && !this.T.explorou; }, *faz() { return yield* this.duelo(['gray']); } }] },
  18: { tipo: 'I', passos: [
    { id: '1', p: 1, se(Q) { return !Object.keys(Q.feito).length && this.abatesDe(Q).length > 0; }, *faz(Q) { Q.maldito = this.eu; } },
    { id: '2a', p: 2, segue: true, se(Q) { return Q.maldito === this.eu && this.vitimas(Q).length > 0; }, *faz(Q) { const h = (yield* this.escolhe(tx('Passar a maldição para quem?'), this.vitimas(Q).map(h => ({ texto: h.nome, v: h })))).v; Q.maldito = this.J.herois.indexOf(h); Q.feito[Q.maldito] = 1; this.diz(tx`${h.nome} agora carrega a maldição`, true); } },
    { id: '2b', p: 2, paga: { heal: 2 }, se(Q) { return Q.maldito === this.eu; }, *faz() { this.reputacao(1); } }] },
  19: { tipo: 'I', passos: [
    { id: '1', p: 1, nunca: true }, // no fim do turno: ver fimDoTurnoQuest
    { id: '2', p: 2, modo: 'acao', naMarca: true, falha: true, move: 2, *faz() {
      const us = this.H.units.filter(u => !u.gasta && !u.feridas && this.podeUnit(u)), u = us.length ? (yield* this.escolhe(tx('Levar qual Unit?'), [...us.map(u => ({ texto: this.nomeUnit(u), v: u })), { texto: tx('Nenhuma'), v: null }])).v : null, n = degrau(this.nivel(), 4, 8, 99);
      if (!(yield* this.duelo([['brown', 'white', 'red'][n]], { units: u ? [u.id] : [] }))) return false; yield* this.premioLogo(['advanced_action', 'spell', 'artifact'][n]);
    } }] },
  20: { tipo: 'I', passos: [
    { id: '1', p: 1, em: ['monastery'], se() { return this.temCarta(); }, *faz() { yield* this.descartaUma(); } },
    { id: '2', p: 2, modo: 'inter', em: ['village'], custo: 2, *faz(Q) { if (!Q.inimigos.length) Q.inimigos.push(this.ficha('white')); this.T.espiaQuest = Q; } },
    { id: '3', p: 3, modo: 'acao', marca: true, se() { return this.aqui().terreno === 'wasteland'; }, *faz(Q) { if (!(yield* this.lutaDaCarta(Q))) return false; yield* this.premioLogo('artifact'); } }] },
  21: { tipo: 'I', passos: [
    { id: '1', p: 1, em: ESTUDO, marca: true, *faz(Q) { const c = this.rolaDado(); (Q.manas ??= {})[this.eu] = c; this.trava(tx('dados foram rolados')); this.diz(tx`O destino mostrou mana ${COR_M[c]}`); } },
    { id: '2', p: 2, nunca: true, todos: true }] }, // ver destinos
  22: { tipo: 'I', ao(Q) { Q.mana = this.rolaDado(); }, passos: [{ id: '1', p: 1, marca: true, segue: true, denovo: true, se(Q) { return !this.T.mercador && this.seguro(this.H.pos) && (Q.mana === 'black' ? this.podeJuntar('influence', 3) : (Q.mana === 'gold' ? BASICAS : [Q.mana]).some(c => this.H.cristais[c])); }, *faz(Q) { return yield* this.mercador(Q); } }] },
  23: { tipo: 'C', passos: [
    { id: '1', p: 1, modo: 'inter', ponto: false, custo: 4, se(Q) { return this.longeDaqui(Q).length > 0; }, *faz(Q) { yield* this.poeMarca(Q, this.longeDaqui(Q)); } },
    { id: '2a', p: 2, modo: 'acao', naMarca: true, falha: true, *faz() { const n = degrau(this.nivel(), 4, 8, 99); if (!(yield* this.duelo([['gray', 'violet', 'white'][n]], { posse: CONSELHO }))) return false; if (n) yield* this.premioLogo([, 'advanced_action', 'spell'][n]); else yield* this.premio({ item: 'crystal_random', count: 1 }); } },
    { id: '2b', p: 2, modo: 'acao', naMarca: true, *faz() { const n = degrau(this.nivel(), 2, 6, 99); if (!(yield* this.duelo([['gray', 'violet', 'white'][n]], { posse: CONSELHO, metade: true }))) return false; yield* this.premioLogo(['advanced_action', 'spell', 'artifact'][n]); } }] },
  24: { tipo: 'C', passos: [
    { id: '1', p: 1, marca: true, se() { return this.porConquistar(this.H.pos); } },
    { id: '2', p: 2, se(Q) { return this.aventurasDe(Q).some(x => x.conquistou && x.p === Q.m['']); } },
    { id: '3', p: 3, naMarca: true, paga: { influence: 2 }, *faz(Q) { this.lembra(Q, { virado: false }); } }] },
  25: { tipo: 'C', passos: [
    { id: '1', p: 1, em: ['village', 'city', 'refugee_camp'], se() { return this.temCarta(); }, *faz(Q) { yield* this.descartaUma(); this.lembra(Q, { hab: 'swift' }); } },
    { id: '2', p: 2, em: ['keep', 'mage_tower'], paga: { heal: 2 }, *faz(Q) { this.lembra(Q, { hab: 'poison' }); } },
    { id: '3', p: 3, em: ['village', 'monastery', 'city'], paga: { block: 6 }, *faz(Q) { this.lembra(Q, { hab: 'brutal' }); } },
    { id: '4', p: 4, se(Q) { return this.H.units.length > 0 && this.aventurasDe(Q).some(x => x.nova); }, *faz(Q) { const u = (yield* this.escolhe(tx('Destruir qual Unit?'), this.H.units.map(u => ({ texto: this.nomeUnit(u), carta: u.key, v: u, confirma: 1 })))).v; this.diz(`${this.nm(u.key)}: ${tx('destruída')}`); this.perdeUnit(u); this.lembra(Q, { hab: 'paralyze' }); } }] },
  26: { tipo: 'C', passos: [
    { id: '1', p: 1, se(Q) { return this.magiasDe(Q).some(x => x.tipo === 'spell'); } },
    { id: '2', p: 2, se(Q) { return this.magiasDe(Q).some(x => x.tipo === 'artifact'); } },
    { id: '3', p: 3, se(Q) { return ['plains', 'hills', 'forest', 'wasteland', 'desert', 'swamp'].includes(this.aqui().terreno) && this.semLocal(this.H.pos) && !this.marcaEm(this.H.pos) && this.magiasDe(Q).some(x => x.forte && x.p === this.H.pos); }, *faz() { const n = Math.max(...this.J.herois.map(h => this.como(h, () => this.nivel()))), s = n <= 5 ? 'monster_den' : 'spawning_grounds'; Object.assign(this.aqui(), { local: s, escudo: false, dono: undefined, inimigos: [], novo: true }); this.diz(tx`Surgiu aqui: ${this.site(s)}`); } }] },
  27: { tipo: 'C', vale(Q, s) { return s.p !== 1 || this.modRep() >= 1; }, passos: [
    { id: '1', p: 1, em: ['village'], marca: true, se() { return this.perto(this.H.pos, 2).some(p => ['dungeon', 'tomb'].includes(this.J.mapa[p].local)); } },
    { id: '2', p: 2, se(Q) { const l = this.perto(Q.m[''], 2); return this.aventurasDe(Q).some(x => x.venceu && ['dungeon', 'tomb'].includes(x.local) && l.includes(x.p)); }, *faz(Q) { this.lembra(Q, { mana: 1 }); } }] },
  28: { tipo: 'C', passos: [
    { id: '1', p: 1, em: ['village'], marca: true, se() { return this.naCosta(this.H.pos); }, *faz() { yield* this.nevoa(); } },
    { id: '2', p: 2, modo: 'acao', naMarca: true, *faz(Q) { const f = { ...this.ficha('brown'), visivel: true }; this.trava(); const i = this.monta(f, {}); i.intocavel = true; yield* this.combate({ inimigos: [i], quest: { semDistancia: true } }); f.posse = this.pegaPosse(); f.posseDe = CULTO; Q.inimigos.push(f); this.diz(tx`${this.nm(f.key)} está possuído`, true); } },
    { id: '3', p: 3, modo: 'acao', naMarca: true, *faz(Q) { if (!(yield* this.lutaDaCarta(Q, false, { semDistancia: true }))) return false; yield* this.premioLogo('artifact'); } }] },
  29: { tipo: 'C', passos: [
    { id: '1', p: 1, em: ESTUDO, marca: true },
    { id: '2', p: 2, em: MINAS, paga: { influence: 2 }, se(Q) { return this.aqui().cores.some(c => !(Q.cores ?? []).includes(c)); }, *faz(Q) { const c = yield* this.escolheCor(tx('Qual ficha de mana vai na carta?'), this.aqui().cores.filter(c => !(Q.cores ?? []).includes(c))); (Q.cores ??= []).push(c); if (Q.cores.length < 3) return { passo: 1 }; } },
    { id: '3', p: 3, naMarca: true, *faz(Q) { this.lembra(Q, { mana: 2 }); } }] },
  30: { tipo: 'C', passos: [
    { id: '1a', p: 1, em: ['village'], marca: true, paga: { influence: 6 } },
    { id: '1b', p: 1, em: ['village'], marca: true, paga: { misto: 6 }, *faz(Q) { this.reputacao(-1); Q.mana = 'black'; } },
    { id: '2', p: 2, modo: 'acao', naMarca: true, falha: true, *faz(Q) { const i = this.monta({ id: ++this.ids, key: 'inimigo:werewolf', cor: 'brown', visivel: true, falsa: true }, {}); if (Q.mana === 'black' && !this.J.noite) { i.hab = i.hab.filter(x => x !== 'swift'); for (const a of i.ataques) a.hab = a.hab.filter(x => x !== 'swift'); } if ((yield* this.combate({ inimigos: [i] })).length) return false; yield* this.premioLogo('artifact'); } }] },
};
const ERVA = { plains: 'white', forest: 'green', wasteland: 'red', swamp: 'blue' }, PESO = { green: 1, white: 2, blue: 3, red: 4 };
/** Quantas etapas a carta tem. */
export const etapas = n => Math.max(...QUESTS[n].passos.map(s => s.p));

export const METODOS_QUEST = {
  // ---------- ajudas ----------
  aqui() { return this.J.mapa[this.H.pos]; },
  nivel() { return this.nv.level; },
  /** Modificador da Reputation; o X conta como menos que tudo. */
  modRep() { return this.influenciaReputation() ?? -99; },
  temCarta() { return this.maoQf().some(x => x.key !== 'wound'); },
  *descartaUma() { const l = this.maoQf().filter(x => x.key !== 'wound'); if (!l.length) return; const x = (yield* this.escolhe(tx`Qual carta ${tx('descartar')}?`, l.map(x => ({ texto: this.nome(x), carta: x.key, v: x })))).v; this.H.descarte.push(this.tira('mao', x.id)); },
  *pagaUmMana() { yield* this.pagar([yield* this.escolheCor(tx('Pagar qual cor?'), TODAS.filter(c => this.podePagar([c])))]); },
  /** Cartas de prêmio chegam no fim do turno, como as dos outros locais. */
  *premioLogo(item) { this.T.premios.push({ item, count: 1 }); },
  semLocal(p) { const h = this.J.mapa[p]; return !!h && !h.local && !h.destruido && !h.dragao && !h.ritual; },
  porConquistar(p) { const h = this.J.mapa[p]; return !!h && ((AVENTURA.includes(h.local) && !h.escudo) || (MARCADOS.includes(h.local) && Object.keys(h.marcas).length < 3 && !Object.values(h.marcas).includes(this.eu))); },
  /** Um local da lista, em condições de uso: monastery de pé, keep, mage tower ou city onde dá para interagir. */
  localVale(h, l) { return l.includes(h.local) && !h.saqueada && (h.local === 'monastery' ? !h.escudo : ['keep', 'mage_tower', 'city'].includes(h.local) ? (!!h.escudo || this.aliada(h)) && !this.keepAlheio(h) : h.local === 'magical_glade' ? this.clareira(h) : true); },
  perto(p, n) { return [...this.longe([p])].filter(([, d]) => d <= n).map(([q]) => q); },
  marcaEm(p) { return this.J.q.oferta.some(Q => Object.values(Q.m).includes(p)); },
  *poeMarca(Q, l) { const p = (yield* this.escolhe(tx('Pôr a ficha da Quest onde?'), l.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })))).v; Q.m[''] = p; },
  livrePara(Q, p) { return !this.J.q.oferta.some(x => x !== Q && Object.values(x.m).includes(p)); },
  pistas(Q) { const d = this.longe([this.H.pos]); return [...d].filter(([p, n]) => n === 3 && this.semLocal(p) && this.seguro(p) && this.livrePara(Q, p) && this.perto(p, 2).some(q => q !== p && [...AVENTURA, ...MARCADOS].includes(this.J.mapa[q].local))).map(([p]) => p); },
  fugas(Q) { return this.perto(this.H.pos, 2).filter(p => [...AVENTURA, ...MARCADOS].includes(this.J.mapa[p].local) && this.livrePara(Q, p)); },
  longeDaqui(Q) { return [...this.longe([this.H.pos])].filter(([p, n]) => n >= 3 && this.seguro(p) && this.livrePara(Q, p)).map(([p]) => p); },
  /** Keeps a até 3 espaços que não são meus. Para invadir, a keep também não pode ser de um aliado nem ter alguém dentro. */
  keepsPerto(invadir) { return this.perto(this.H.pos, 3).filter(p => { const h = this.J.mapa[p]; return h.local === 'keep' && !(h.escudo && this.meuForte(h)) && (!invadir || (this.fortificado(p) && !this.ocupado(p) && !this.volkEm(p) && !this.apocEm(p) && !h.guardado)); }); },
  recrutaveis() { const h = this.aqui(); return [...new Set(this.J.ofertaUnits)].filter(x => this.def(x).type === 'unit' && x !== 'magic_familiars' && this.precoUnit(x, h) !== null); },
  /** Units com o ícone de monastery e o preço com 2 de desconto, dentro da Influence que já existe. */
  irmaos(todas) { return [...new Set(this.J.ofertaUnits)].filter(x => this.def(x).type === 'unit' && this.def(x).recruit.sites.includes('monastery')).map(x => { const n = this.precoUnit(x, { local: 'monastery' }); return n === null ? null : [x, Math.max(0, n - 2)]; }).filter(x => x && (todas || x[1] <= this.T.influence)); },
  deGraca(n) { return [...new Set(this.J.ofertaUnits)].filter(x => this.def(x).type === 'unit' && !this.def(x).recruit.interaction_only && this.def(x).level <= n); },
  vitimas(Q) { return this.outros.filter(h => !h.fora && Q.feito[this.J.herois.indexOf(h)] === undefined && (h.pos === this.H.pos || vizinhos(this.H.pos).includes(h.pos))); },
  /** Espaço de um tile da linha da costa (ou da borda, no mapa aberto). */
  naCosta(p) { const J = this.J, ab = Object.keys(J.tiles).find(x => J.tiles[x] === J.mapa[p].tile); if (!ab) return false; const [a, b] = xy(ab), [b0, b1] = { open: [-2, 2], open4: [-2, 1], open3: [-1, 1] }[J.forma] ?? [0, 99]; return a === 0 || a + b === 0 || b === b0 || b === b1; },
  maldito() { return !!this.J.q?.oferta.some(Q => Q.n === 18 && Q.maldito === this.eu); },
  /** Under Siege: ninguém entra no espaço de quem está cercado. */
  cercado(p) { return !!this.J.q?.oferta.some(Q => Q.n === 15 && Q.dono != null && Q.dono !== this.eu && this.J.herois[Q.dono].pos === p); },

  // ---------- o que aconteceu neste turno, sem contar o que já valeu para a mesma Quest ----------
  desde(Q, lista) { const c = Q.corte?.[this.eu]; return this.T[lista].slice(c?.T === this.T ? c[lista] : 0); },
  /** Cada inimigo derrotado conta uma vez por Quest. */
  abatesDe(Q) { return this.desde(Q, 'abates').filter(x => !x.usos?.includes(Q.n)); }, magiasDe(Q) { return this.desde(Q, 'magias'); }, aventurasDe(Q) { return this.desde(Q, 'aventuras'); },
  famaNumaLuta(Q) { const m = new Map(); for (const x of this.abatesDe(Q)) if (!x.abriuMao) m.set(x.luta, (m.get(x.luta) ?? 0) + x.fame); return Math.max(0, ...m.values()); },
  corta(Q) { const T = this.T; (Q.corte ??= {})[this.eu] = { T, abates: T.abates.length, magias: T.magias.length, aventuras: T.aventuras.length }; },
  /** Retrato do espaço antes da ação, para saber depois se um adventure site foi conquistado. */
  antesDaAcao() { const h = this.aqui(); return { h, local: h.local, porConquistar: this.porConquistar(this.H.pos), marcas: Object.keys(h.marcas ?? {}).length, abates: this.T.abates.length, p: this.H.pos }; },
  depoisDaAcao(o, a) {
    if (o.a === 'queimar' && a.h.escudo) this.H.queimou = true; if (!['aventura', 'labirinto', 'andares'].includes(o.a)) return;
    this.T.aventuras.push({ p: a.p, local: a.local, nova: a.porConquistar, venceu: this.T.abates.length > a.abates, conquistou: a.porConquistar && (a.h.marcas ? Object.keys(a.h.marcas).length > a.marcas : !!a.h.escudo) });
  },

  // ---------- a oferta ----------
  limiteQuests() { return this.varios ? this.J.herois.length + 2 : 4; },
  preparaQuests() {
    const J = this.J, ini = this.embaralha(Object.keys(QUESTS).map(Number).filter(n => QUESTS[n].ini)), topo = ini.splice(0, this.limiteQuests());
    J.q = { deck: [...topo, ...this.embaralha([...ini, ...Object.keys(QUESTS).map(Number).filter(n => !QUESTS[n].ini)])], descarte: [], oferta: [] }; for (const H of J.herois) { H.qp = 0; H.lembra = []; } this.novaQuest(); this.novaQuest();
  },
  novaQuest() {
    const q = this.J.q; if (!q.deck.length) q.deck = this.embaralha(q.descarte.splice(0)); if (!q.deck.length) return; const n = q.deck.shift(), Q = { n, passo: 0, dono: null, neutro: false, feito: {}, m: {}, inimigos: [] };
    q.oferta.unshift(Q); this.trava(tx('uma Quest foi revelada')); this.diz(tx`Quest nova: ${this.nomeQuest(n)}`, true); QUESTS[n].ao?.call(this, Q);
  },
  nomeQuest(n) { return nome(`quest:${n}`, `Quest ${n}`); },
  nomeEtapa(n, id) { return nome(`quest:${n}#${id}`, id); },
  *inicioQuest() { if (this.J.q.oferta.length < this.limiteQuests()) this.novaQuest(); },
  /** Começo do Round: as duas da direita saem. */
  rodaQuests() {
    const q = this.J.q; for (const H of this.J.herois) for (const l of H.lembra) if (l.virado) l.virado = false;
    for (const Q of q.oferta.slice(-2).reverse()) { if (Q.dono != null) this.multa(Q.dono); this.diz(tx`Saiu da oferta: ${this.nomeQuest(Q.n)}`, true); this.guardaQuest(Q, true); }
  },
  multa(i) { const H = this.J.herois[i]; H.reputation = Math.max(-7, H.reputation - 1); this.diz(tx`${H.nome}: Reputation −1`, true); },
  /** Tira a carta da oferta com tudo o que está nela. `volta`: a carta que estava embaixo volta para o fundo do baralho dela. */
  guardaQuest(Q, volta) {
    const J = this.J, q = J.q; if (!q.oferta.includes(Q)) return; q.oferta.splice(q.oferta.indexOf(Q), 1); for (const f of Q.inimigos.splice(0)) this.devolve(f);
    if (Q.carta && volta) (Q.de === 'spell' ? J.baralhoSpells : J.baralhoUnits.regular).push(Q.carta); Q.carta = null;
    for (const H of J.herois) for (const u of H.units.filter(u => u.quest === Q.n)) { u.quest = null; if (Q.fim) continue; this.como(H, () => this.perdeUnit(u)); this.diz(tx`${H.nome}: ${this.nm(u.key)} foi embora`, true); } this.largaCarta(Q.n);
  },
  /** A carta só vai para o descarte quando ninguém mais guarda ficha dela. */
  largaCarta(n) { const J = this.J; if (!J.herois.some(H => H.lembra.some(l => l.n === n)) && !J.q.oferta.some(Q => Q.n === n) && !J.q.descarte.includes(n)) J.q.descarte.push(n); },
  lembra(Q, x) { this.H.lembra.push({ n: Q.n, ...x }); delete Q.m['']; },
  falhaQuest(Q) { if (!this.J.q.oferta.includes(Q)) return; this.diz(tx`Falhou: ${this.nomeQuest(Q.n)}`); this.reputacao(-1); this.guardaQuest(Q); },
  abandona(Q) { this.diz(tx`Abandonou: ${this.nomeQuest(Q.n)}`); this.reputacao(-1); Q.dono = null; Q.neutro = Q.passo > 0; if (Q.n === 12) for (const u of this.H.units.filter(u => u.quest === 12)) { u.quest = null; this.perdeUnit(u); } this.frente(Q); },
  frente(Q) { const o = this.J.q.oferta; if (o.includes(Q)) { o.splice(o.indexOf(Q), 1); o.unshift(Q); } },

  // ---------- etapas ----------
  passoDe(Q) { return QUESTS[Q.n].tipo === 'I' ? Q.feito[this.eu] ?? 0 : Q.passo; },
  /** Este herói pode tentar esta carta? */
  minhaQuest(Q) { return QUESTS[Q.n].tipo !== 'P' || Q.dono === this.eu || (Q.dono == null && !this.J.q.oferta.some(x => x !== Q && x.dono === this.eu)); },
  cumprivel(Q, s) {
    const d = QUESTS[Q.n], h = this.aqui(), pos = this.H.pos; if (!this.minhaQuest(Q)) return false; const passo = this.passoDe(Q); if (s.p !== passo + 1 && !(s.denovo && s.p === passo)) return false; if (d.vale && !d.vale.call(this, Q, s)) return false;
    if (s.em && !this.localVale(h, s.em)) return false; if (s.naMarca && Q.m[''] !== pos) return false;
    if (s.marca) { const id = s.marca === true ? '' : s.marca; if (Q.m[id] ? Q.m[id] !== pos : this.marcaEm(pos)) return false; }
    if (s.move && this.T.move < s.move) return false; return !s.se || !!s.se.call(this, Q);
  },
  /** Todas as etapas possíveis agora, num dos três modos. */
  etapasAgora(modo) { return this.J.q.oferta.flatMap(Q => QUESTS[Q.n].passos.filter(s => (s.modo ?? '') === modo && !s.nunca && this.cumprivel(Q, s)).map(s => ({ Q, s }))); },
  textoEtapa({ Q, s }) { const t = `${this.nomeQuest(Q.n)}, ${this.nomeEtapa(Q.n, s.id)}`; return s.paga ? tx`${t} (pagar ${this.pedido1(s.paga)})` : t; },
  pedido1(p) { const [t, n] = Object.entries(p)[0]; return { influence: () => tx`Influence ${n}`, attack: () => tx`Ataque ${n}`, block: () => tx`Block ${n}`, heal: () => tx`Heal ${n}`, misto: () => tx`Influence e Ataque, ${n} no total` }[t](); },
  *cumpre(Q, s) {
    const H = this.H; if (s.move) this.T.move -= s.move;
    if (s.paga && !this.T.pagoNaHora && !(yield* this.junta(this.textoEtapa({ Q, s }), s.paga))) return false;
    const r = s.faz ? yield* s.faz.call(this, Q) : true; if (r === false) { if (s.falha) this.falhaQuest(Q); return false; }
    if (s.marca) Q.m[s.marca === true ? '' : s.marca] ??= H.pos; this.cumprida(Q, s, r?.passo); return true;
  },
  /** Ponto, progresso e, se acabou, a carta sai. */
  cumprida(Q, s, passo) {
    const eu = this.eu, d = QUESTS[Q.n], ja = d.tipo === 'I' && s.denovo && Q.feito[eu]; if (s.ponto !== false && !ja) { this.H.qp++; this.diz(tx`Ponto de Quest: ${this.nomeQuest(Q.n)} (${this.H.qp})`); } else this.diz(tx`Quest: ${this.nomeQuest(Q.n)}, ${this.nomeEtapa(Q.n, s.id)}`);
    if (d.tipo === 'I') Q.feito[eu] = passo ?? s.p; else Q.passo = passo ?? s.p; if (d.tipo === 'P') { Q.dono = eu; Q.neutro = false; } if (!([3, 5].includes(Q.n) && s.p === 2)) this.corta(Q);
    const acabou = s.todos ? this.J.herois.every((h, i) => h.fora || Q.feito[i] >= s.p) : !s.segue && passo === undefined && s.p === etapas(Q.n); if (!acabou) return this.frente(Q); Q.fim = true; this.diz(tx`Quest cumprida: ${this.nomeQuest(Q.n)}`); this.guardaQuest(Q);
  },
  /** Jogadas que não gastam a ação: etapas livres, fichas guardadas e destinos. */
  jogadasQuest(põe) {
    const T = this.T, C = this.C; this.jogadasLembradas(põe); if (T.juntando || C?.obra) return; this.destinos(põe); if (C || T.interagindo || T.recrutando || T.restaurando || T.labirinto || (T.conjunto && !T.agiu) || this.errante(this.H.pos) || this.fortificado(this.H.pos)) return;
    for (const x of this.etapasAgora('')) { if (x.s.paga && !this.podeJuntar(...Object.entries(x.s.paga)[0])) continue; põe({ tipo: 'quest', quest: x.Q.n, etapa: x.s.id, texto: this.textoEtapa(x) }, function* () { yield* this.cumpre(x.Q, x.s); }); }
  },
  /** Dentro de uma interação: as etapas que pedem interação e as livres que só pedem Influence ou nada. */
  opsQuest(põe) {
    for (const { Q, s } of this.etapasAgora('inter')) põe(this.textoEtapa({ Q, s }), s.custo, function* () { this.T.descontado = 0; if (!(yield* this.cumpre(Q, s))) return false; return true; }, { quest: Q.n, etapa: s.id });
    for (const x of this.etapasAgora('')) { const n = x.s.paga ? x.s.paga.influence : x.Q.n === 22 && x.Q.mana === 'black' ? undefined : 0; if (n === undefined) continue; põe(`${this.nomeQuest(x.Q.n)}, ${this.nomeEtapa(x.Q.n, x.s.id)}`, n, function* () { this.T.pagoNaHora = true; const ok = yield* this.cumpre(x.Q, x.s); this.T.pagoNaHora = false; return ok; }, { quest: x.Q.n, etapa: x.s.id }); }
    const Q = this.T.espiaQuest, f = Q?.inimigos[0]; if (f && !f.visivel) põe(tx`${this.nomeQuest(Q.n)}: olhar a ficha do inimigo`, 2, function* () { this.T.espiaQuest = null; this.trava(); yield* this.escolhe(tx`A ficha é: ${this.nm(f.key)}`, [{ texto: tx('Certo'), confirma: 1 }]); return true; }, { quest: Q.n });
    const s = this.sinaDe('wealth'); if (s) põe(tx`${this.nomeQuest(21)}: ganhar um cristal`, 0, function* () { yield* this.cumpreDestino(s, 'wealth', false); return true; }, { quest: 21 });
  },
  /** Ações do turno. */
  acoesQuest(livre) {
    const l = []; for (const x of this.etapasAgora('acao')) if (livre) l.push({ tipo: 'acao', texto: this.textoEtapa(x), a: 'quest', x, quest: x.Q.n, etapa: x.s.id });
    if (livre && !this.habitado(this.aqui()) && this.modRep() > -99 && this.etapasAgora('inter').some(x => x.s.naMarca || x.s.em?.includes(this.aqui().local))) l.push({ tipo: 'acao', texto: tx('Interagir por uma Quest'), a: 'quest_inter' });
    const Q = this.J.q.oferta.find(Q => Q.dono === this.eu); if (Q) l.push({ tipo: 'abandona', texto: tx`Abandonar a Quest: ${this.nomeQuest(Q.n)} (Reputation −1)`, a: 'abandona', Q, quest: Q.n }); return l;
  },
  *fazQuest(o) { if (o.a === 'quest') yield* this.cumpre(o.x.Q, o.x.s); if (o.a === 'quest_inter') yield* this.interage('quest'); },
  /** Quem tem uma etapa obrigatória neste turno: só ela, ou sair daqui. */
  obrigado() { return this.J.q.oferta.find(Q => Q.dono === this.eu && [15, 17].includes(Q.n) && Q.passo === 1 && Q.turno < this.H.turnos && (Q.n === 17 || Q.m[''] === this.H.pos)); },
  soObrigado(ops) { const Q = this.obrigado(); if (!Q) return ops; const l = ops.filter(o => o.quest === Q.n || (Q.n === 15 && ['mover', 'explorar', 'teleporte'].includes(o.tipo))); return Q.n === 17 && l.length ? l : [...l, ops.find(o => o.a === 'nada')]; },

  // ---------- pagar fora de combate e de interação ----------
  /** Ainda dá para tentar juntar isto? Evita oferecer o que não tem como pagar. */
  podeJuntar(tipo, n) {
    const H = this.H, T = this.T, tem = l => { const s = JSON.stringify(l); return tipo === 'heal' ? s.includes('"do":"heal"') : true; };
    if (tipo === 'influence' && T.influence >= n) return true; const usa = [...this.maoQf().filter(x => x.key !== 'wound').map(x => this.def(x.key).modes), ...H.units.filter(u => !u.gasta && !u.feridas && this.podeUnit(u)).map(u => this.def(u.key).modes), ...(tipo === 'heal' ? H.skills.filter(s => !s.virada && !s.usada).map(s => this.def(s.key).modes) : [])];
    return usa.some(tem);
  },
  /** Joga cartas até juntar o que se pede. Devolve false se desistir; o que já foi jogado não volta sozinho. */
  *junta(titulo, pede, units = 'all') {
    const T = this.T, [tipo, n] = Object.entries(pede)[0], luta = ['block', 'attack', 'misto'].includes(tipo), antes = { naFase: T.naFase, ataque: T.ataque, bloqueio: T.bloqueio, influence: T.influence, fimCombate: T.fimCombate }, um = v => typeof v === 'function' ? v({ i: { hab: [], res: [] }, a: { element: 'physical', value: 0 } }) : v;
    T.juntando = { tipo, n, tem: tipo === 'heal' ? T.cura ?? 0 : 0 }; if (luta) { T.ataque = []; T.bloqueio = []; T.naFase = []; T.fimCombate = []; this.C = { inimigos: [], p: null, units, noturno: false, fase: tipo === 'block' ? 'block' : 'attack', feridas: 0, assalto: false, pagos: [], derrotadosFase: [], obra: true }; }
    const tem = () => ({ influence: () => T.influence, heal: () => T.juntando.tem, block: () => soma(T.bloqueio.map(b => um(b.value))), attack: () => soma(this.partes().map(x => x.value)), misto: () => T.influence + soma(this.partes().map(x => x.value)) })[tipo](); let ok = false;
    for (;;) { const v = tem(), o = yield* this.janela(tx`${titulo}: ${v} de ${n}`, [...(v >= n ? [{ tipo: 'acao', texto: tx`Pagar ${this.pedido1(pede)}`, vai: true }] : []), { texto: tx('Desistir'), tipo: 'fim', sai: true }]); if (o) { ok = !o.sai; break; } }
    if (tipo === 'heal' && this.guardaCura) T.cura = Math.max(0, tem() - (ok ? n : 0));
    const sobra = tipo === 'influence' ? T.influence - (ok ? n : 0) : tipo === 'misto' ? 0 : antes.influence; if (luta) { this.C = null; const fim = T.fimCombate; Object.assign(T, { naFase: antes.naFase, ataque: antes.ataque, bloqueio: antes.bloqueio, fimCombate: antes.fimCombate }); T.juntando = null; for (const x of fim) yield* this.fazer(x.e.effects, x.c); } T.juntando = null; T.influence = Math.max(0, sobra); return ok;
  },

  // ---------- lutas das cartas ----------
  /** Luta contra fichas novas destas cores. Vence quem derrota todas; as que sobram são descartadas. */
  *duelo(cores, o = {}) {
    const l = cores.map(c => { const f = { ...this.ficha(c), visivel: true }; if (o.posse) { f.posse = this.pegaPosse(); f.posseDe = o.posse; } return this.monta(f, {}); }); this.trava(); if (o.mais) for (const i of l) this.enfurece(i, o.mais); if (o.metade) for (const i of l) i.fame = Math.ceil(i.fame / 2);
    const sobrou = yield* this.combate({ inimigos: l, units: o.units ?? 'all' }); for (const i of sobrou) this.devolve(i.f); return !sobrou.length;
  },
  /** Luta contra o que está na carta; `uma`: escolhe só uma das fichas. O que sobra continua na carta. */
  *lutaDaCarta(Q, uma, quest = {}) {
    let l = Q.inimigos; if (uma && l.length > 1) l = [(yield* this.escolhe(tx('Lutar contra qual inimigo?'), l.map(f => ({ texto: this.nm(f.key), v: f })))).v]; if (!l.length) return true;
    const is = l.map(f => { const i = this.monta(f, {}); if (quest.semFort) i.hab = i.hab.filter(x => x !== 'fortified'); return i; }), sobrou = (yield* this.combate({ inimigos: is, quest })).map(i => i.f.id); Q.inimigos = Q.inimigos.filter(f => !l.includes(f) || sobrou.includes(f.id)); return !sobrou.length;
  },
  poeInimigo(Q, cor) { const f = { ...this.ficha(cor), visivel: true }; Q.inimigos.push(f); this.trava(); this.diz(tx`Na carta: ${this.nm(f.key)}`, true); },
  enfurece(i, n) { for (const a of i.ataques) if (a.invoca) a.mais = (a.mais ?? 0) + n; else if (a.value > 0) a.value += n; },
  monstro(key, nome, o) { const id = ++this.ids; return { id, f: { id, key, cor: null, visivel: true }, key, nome, armor: 0, fame: 0, hab: [], res: [], res0: [], local: false, errante: null, derrotado: false, ...o }; },
  /** Antes de todo combate: Guard Duty cobra Block 2, e a maldição fortalece os inimigos. */
  *antesDaLuta(inimigos, units) {
    const G = this.J.q.oferta.find(Q => Q.n === 2 && Q.dono === this.eu && Q.passo === 1); if (G && !(this.podeJuntar('block', 2) && (yield* this.junta(tx`${this.nomeQuest(2)}: proteger o mercador`, { block: 2 }, units)))) this.falhaQuest(G);
    if (this.maldito()) { this.diz(tx('A maldição fortalece os inimigos')); for (const i of inimigos) if (!i.controle && !i.armadilha) { i.armor++; this.anotaArmor(i, tx('maldição'), 1); if (i.baixo) i.baixo++; this.enfurece(i, 1); } }
  },
  /** The Fog, etapa 1: um ataque psíquico, como em combate, mas sem gastar a ação. */
  *nevoa() {
    const T = this.T, a = { agiu: T.agiu, podeMover: T.podeMover, move: T.move, influence: T.influence, lutou: T.lutou, naFase: T.naFase }; T.naFase = [];
    yield* this.combate({ inimigos: [this.monstro('quest:nevoa', this.nomeQuest(28), { hab: ['arcane_immunity'], armadilha: 'gold', intocavel: true, ataques: [{ value: 2, element: 'psychic', hab: [] }] })], armadilha: true }); Object.assign(T, a);
  },
  /** Free Wine!, etapa 1a: acordar dentro de um keep e lutar para ficar com ele. */
  *vinhoDrogado() {
    const J = this.J, H = this.H, T = this.T, l = this.keepsPerto(true), p = (yield* this.escolhe(tx('Você acorda em qual keep?'), l.map(p => ({ texto: this.nomeEspaco(p), espaco: p, v: p })))).v, de = H.pos, h = J.mapa[p], alheio = this.keepAlheio(h);
    H.mao.push(this.ferida()); this.diz(tx`${1} Wound(s) na mão`); yield* this.descartaUma(); H.pos = p; T.caminho = []; if (alheio) h.inimigos = [this.defensorDe(h)]; const is = h.inimigos.map(f => this.monta(f, {})); if (alheio) is[0].fame = Math.ceil(is[0].fame / 2);
    yield* this.combate({ inimigos: is, p, assalto: true }); if (!h.inimigos.length) { this.conquista(p); return true; }
    if (alheio) for (const f of h.inimigos.splice(0)) this.devolve(f); const viz = vizinhos(p).filter(x => this.seguro(x) && this.custo(x, p) !== null); H.pos = viz.length ? (yield* this.escolhe(tx('Recuar para onde?'), viz.map(x => ({ texto: this.nomeEspaco(x), espaco: x, v: x })))).v : de; return false;
  },
  /** Traveling Merchant: paga, recebe, e ele segue viagem. */
  *mercador(Q) {
    const H = this.H, J = this.J, cor = Q.mana; if (cor === 'black') { if (!(yield* this.junta(this.nomeQuest(22), { influence: 3 }))) return false; } else H.cristais[yield* this.escolheCor(tx('Entregar qual cristal?'), (cor === 'gold' ? BASICAS : [cor]).filter(c => H.cristais[c]))]--;
    this.T.mercador = true; const fs = this.faccoesEmJogo(), o = (yield* this.escolhe(tx('O que você quer em troca?'), [...BASICAS.filter(c => c !== cor).map(c => ({ texto: tx`Cristal ${COR_M[c]}`, cor: c, v: { c } })), ...fs.map(f => ({ texto: tx`Uma ficha de facção: ${NOME_FAC[f]()}`, v: { f } }))])).v; if (o.f) this.ganhaFicha(o.f); else this.cristal(o.c);
    const d = this.longe([H.pos]), l = [...d].filter(([p, n]) => n === 3 && this.seguro(p) && this.livrePara(Q, p)).map(([p]) => p); if (l.length) yield* this.poeMarca(Q, l); else Q.m[''] = H.pos; Q.mana = this.rolaDado(); this.trava(tx('dados foram rolados')); this.diz(tx`O mercador agora quer: ${COR_M[Q.mana]}`, true);
  },
  faccoesEmJogo() { const X = this.config.extras ?? [], l = new Set([CONSELHO, CULTO]); if (X.includes('tezla') || this.J.tz) { l.add('dark_crusader'); l.add('elementalist'); } return Object.keys(FACCOES).filter(f => l.has(f)); },

  // ---------- fichas guardadas e destinos ----------
  jogadasLembradas(põe) {
    const H = this.H, T = this.T, C = this.C, F = C?.fase, ferido = H.mao.some(x => x.key === 'wound') || H.units.some(u => u.feridas) || T.juntando?.tipo === 'heal', usa = l => { H.lembra.splice(H.lembra.indexOf(l), 1); this.largaCarta(l.n); };
    for (const l of H.lembra) {
      const nm = this.nomeQuest(l.n), op = (texto, exec) => põe({ tipo: 'quest', quest: l.n, texto: `${nm}: ${texto}` }, exec);
      if (l.cores) for (const c of l.cores) { if (c === 'white' && !C && this.podeInfluencia) op(tx`Influence ${3}`, function* () { usa(l); T.influence += 3; }); if (c === 'green' && !C && ferido) op(tx`Heal ${2}`, function* () { usa(l); yield* this.curar(2); }); if (c === 'red' && F === 'attack') op(tx`Ataque ${4}`, function* () { usa(l); T.ataque.push({ kind: 'melee', element: 'physical', value: 4, c: {} }); }); if (c === 'blue' && F === 'block') op(tx`Block ${6}`, function* () { usa(l); T.bloqueio.push({ element: 'physical', value: 6, c: {} }); }); }
      if (l.virado === false) { const v = function* () { l.virado = true; }; if (!C && T.podeMover && !T.labirinto) op(tx`Move ${1}`, function* () { yield* v(); T.move++; }); if (!C && this.podeInfluencia) op(tx`Influence ${1}`, function* () { yield* v(); T.influence++; }); if (F === 'attack') op(tx`Ataque ${1}`, function* () { yield* v(); T.ataque.push({ kind: 'melee', element: 'physical', value: 1, c: {} }); }); if (F === 'block') op(tx`Block ${1}`, function* () { yield* v(); T.bloqueio.push({ element: 'physical', value: 1, c: {} }); }); }
      if (l.mana && (C || !T.agiu || T.interagindo || T.juntando)) op(l.mana === 2 ? tx('dois manas de uma cor básica') : tx('um mana de qualquer cor'), function* () { usa(l); H.manas[yield* this.escolheCor(tx('Qual cor?'), l.mana === 2 ? BASICAS : TODAS)] += l.mana; });
      if (l.hab && ['ranged', 'block'].includes(F) && !T.semHab.includes(l.hab) && this.vivos().some(i => i.hab.includes(l.hab) || i.ataques.some(a => a.invoca || a.hab?.includes(l.hab)))) op(tx`ignorar ${this.nomeHab(l.hab)} neste turno`, function* () { usa(l); T.semHab.push(l.hab); });
    }
  },
  /** The Child Seer: a Quest, se este herói já conhece o destino dele e ele é (ou, pagando, pode virar) este. */
  sinaDe(d) { const Q = this.J.q.oferta.find(Q => Q.n === 21 && Q.feito[this.eu] === 1), h = this.aqui(); return Q && SINA[Q.manas[this.eu]] === d && { wealth: () => this.localVale(h, ['village']), life: () => !!this.T.descansou && this.localVale(h, ['monastery']), death: () => this.localVale(h, ['keep']) || (h.local === 'keep' && this.C?.p === this.H.pos) }[d]() ? Q : null; },
  destinos(põe) {
    const Q = this.J.q.oferta.find(Q => Q.n === 21 && Q.feito[this.eu] === 1), C = this.C; if (!Q || (C && C.fase !== 'attack')) return; const cor = Q.manas[this.eu], paga = this.podePagar([cor]);
    for (const d of C ? ['death'] : ['life', 'wealth']) { const t = { life: () => tx`Heal ${2}`, wealth: () => tx('um cristal à escolha'), death: () => tx`Ataque ${4}` }[d](), de = pago => function* () { yield* this.cumpreDestino(Q, d, pago); }; if (this.sinaDe(d) && !(d === 'wealth')) põe({ tipo: 'quest', quest: 21, texto: `${this.nomeQuest(21)}: ${t}` }, de(false)); else if (paga && !(d === 'life' && this.T.interagindo)) põe({ tipo: 'quest', quest: 21, texto: tx`${this.nomeQuest(21)}: pagar mana ${COR_M[cor]} por ${t}` }, de(true)); }
  },
  *cumpreDestino(Q, d, pago) { if (pago) yield* this.pagar([Q.manas[this.eu]]); if (d === 'life') yield* this.curar(2); if (d === 'wealth') yield* this.premio({ item: 'crystal_choice', count: 1 }); if (d === 'death') this.T.ataque.push({ kind: 'melee', element: 'physical', value: 4, c: {} }); this.cumprida(Q, QUESTS[21].passos[1]); },

  // ---------- momentos do turno ----------
  /** A Personal Quest, etapa 2: a mage tower caiu com a Unit em ação? */
  fimDoResgate() { const Q = this.J.q.oferta.find(Q => Q.n === 12 && Q.dono === this.eu && Q.passo === 1), u = this.H.units.find(u => u.quest === 12); if (Q && u && this.T.resgatou) this.cumprida(Q, QUESTS[12].passos[1]); },
  emResgate(p) { const h = this.J.mapa[p]; return h?.local === 'mage_tower' && !h.escudo && this.H.units.some(u => u.quest === 12); },
  /** Under Siege: quem sai deixa o local com a multidão. */
  caiuCerco(Q) { const h = this.J.mapa[Q.m['']]; h.escudo = false; h.dono = undefined; if (h.lado) h.lado = undefined; h.inimigos.push(...Q.inimigos.splice(0)); this.diz(tx`${this.site(h.local)}: a multidão tomou o local`, true); this.falhaQuest(Q); },
  saiuDoCerco(de) { const Q = this.J.q.oferta.find(Q => Q.n === 15 && Q.dono === this.eu && Q.passo === 1 && (de === null || Q.m[''] === de)); if (Q && this.H.pos !== Q.m['']) this.caiuCerco(Q); },
  /** Fim do turno obrigatório sem ter cumprido: no cerco, recua à força; com o mercador, a Quest falha. */
  *cobraObrigado() {
    this.saiuDoCerco(null); const Q = this.obrigado(); if (!Q) return; if (Q.n === 17) return this.falhaQuest(Q); const H = this.H, de = H.pos, l = vizinhos(de).filter(p => this.seguro(p)); if (l.length) { H.pos = (yield* this.escolhe(tx('Recuar para onde?'), l.map(x => ({ texto: this.nomeEspaco(x), espaco: x, v: x })))).v; this.T.caminho = []; yield* this.ferir(1); this.diz(tx('Forced Withdrawal')); } this.caiuCerco(Q);
  },
  /** A Mysterious Island, etapa 1: terminar o turno ao lado de um lago. */
  *fimDoTurnoQuest() {
    const p = this.H.pos; for (const Q of [...this.J.q.oferta]) { const s = QUESTS[19].passos[0]; if (Q.n !== 19 || !this.minhaQuest(Q) || this.passoDe(Q) || (Q.m[''] ? Q.m[''] !== p : this.marcaEm(p)) || !this.seguro(p) || !vizinhos(p).some(x => this.J.mapa[x]?.terreno === 'lake')) continue; if ((yield* this.escolhe(tx`${this.nomeQuest(19)}: esperar a ilha aqui?`, [{ texto: tx('Sim'), v: 1 }, { texto: tx('Não'), v: 0 }])).v) { Q.m[''] ??= p; this.cumprida(Q, s); } }
  },
  /** Saquear a village onde o turno terminou: Reputation −1 e 2 cartas. Vale entre o seu turno e o próximo. */
  *saque() {
    const H = this.H, J = this.J, h = J.mapa[H.pos], q = J.q?.oferta ?? []; if (h.local !== 'village' || h.saqueada || q.some(Q => Q.n === 9 && Q.m[''] === H.pos)) return; const Q = q.find(Q => Q.n === 17 && this.minhaQuest(Q) && Q.passo === 0 && (Q.m[''] ? Q.m[''] === H.pos : !this.marcaEm(H.pos)));
    if (!Q && (!H.deck.length || J.anunciado || J.finais)) return; const o = (yield* this.escolhe(tx('Saquear a village? Reputation −1 e compre 2 cartas.'), [{ texto: tx('Não'), v: 0 }, { texto: tx('Saquear'), v: 1 }, ...(Q ? [{ texto: tx`Saquear, pela Quest ${this.nomeQuest(17)}`, v: 2 }] : [])])).v; if (!o) return; this.diz(tx('Saqueou a village')); this.reputacao(-1); yield* this.compraMais(2); if (o !== 2) return;
    Q.m[''] ??= H.pos; let c = this.rolaDado(); this.trava(); const preto = c === 'black'; if (preto) this.fama(1); else { if (c === 'gold') c = yield* this.escolheCor(tx('Dado dourado: qual cristal?'), BASICAS); H.cristais[c] = Math.min(3, H.cristais[c] + 1); }
    Q.turno = H.turnos; this.cumprida(Q, QUESTS[17].passos[0]); if (!preto) { Q.fim = true; this.diz(tx`Quest cumprida: ${this.nomeQuest(17)}`); this.guardaQuest(Q); }
  },

  // ---------- The Fractured Lands ----------
  /** Espaços para onde dá para teleportar: seguros, sem local, do mesmo terreno, 1 Move por espaço. */
  teleportes() {
    const T = this.T, J = this.J, de = this.H.pos; if (this.config.cenario !== 'fractured_lands' || !T.podeMover || T.labirinto || T.conjunto) return [];
    return [...this.longe([de])].filter(([p, n]) => { const h = J.mapa[p]; return n > 0 && n <= T.move && h.terreno === J.mapa[de].terreno && this.seguro(p) && (!h.local || h.local === 'portal' || (h.local === 'monastery' && h.escudo)); }).map(([p, n]) => ({ tipo: 'teleporte', texto: tx`Teleportar para ${this.nomeEspaco(p)} (${n})`, espaco: p, custo: n }));
  },
  *teleporta(o) { const T = this.T, m = T.moveu; T.move -= o.custo; this.diz(tx`Teleportou para ${this.nomeEspaco(o.espaco)}`); yield* this.entra(o.espaco, true); T.moveu = m; },
  /** Quem revela o tile escolhe para que lado ele fica. */
  *orienta(key, c) {
    const t = this.def(key), J = this.J, [q, r] = xy(c); this.trava(tx('um tile foi revelado')); const perto = n => Object.keys(t.spaces).filter(s => { const [x, y] = s === 'C' ? [0, 0] : DIR[gira(s, n)]; return vizinhos(this.H.pos).includes(k(q + x, r + y)); }).map(s => { const e = t.spaces[s]; return this.nomeTerreno(e.terrain) + (e.site ? tx` com ${this.site(e.site)}` : ''); });
    return (yield* this.escolhe(tx`${this.nm(key)}: para que lado?`, [0, 1, 2, 3, 4, 5].map(n => ({ texto: (l => l.length ? tx`Ao seu lado: ${l.join(', ')}` : tx`Girar ${n * 60}°`)(perto(n)), tile: key, giro: n, v: n })))).v;
  },

  // ---------- pontos ----------
  /** For the Council: só pontos de Quest, títulos e Reputation. */
  terminaConselho() {
    const J = this.J, hs = J.herois, F = hs.map(h => this.feitos(h)), rep = hs.map(h => this.como(h, () => this.influenciaReputation())), lim = J.disputa || this.varios ? 1 : 2, vitoria = rep.every(r => r !== null && r >= lim), base = i => [[tx('Pontos de Quest'), hs[i].qp], [tx('Reputation'), rep[i] ?? -10]];
    if (J.disputa) {
      const placar = hs.map((h, i) => ({ heroi: i, nome: h.nome, pontos: base(i) })), titulo = (t, v, neg) => { const m = Math.max(...v), g = v.flatMap((x, i) => x === m ? [i] : []), b = g.length > 1 ? 1 : 3; for (const i of g) placar[i].pontos.push([tx`Título: ${t}${g.length > 1 ? tx(' (empate)') : ''}`, neg ? -b : b]); };
      F[0].forEach(([t], n) => { const v = F.map(f => Math.abs(f[n][1])); if (Math.max(...v)) titulo(t, v, t === tx('Greatest Beating')); }); titulo(tx('Greatest Esteem'), hs.map(h => h.reputation)); titulo(tx('Greatest Renown'), hs.map(h => h.fame));
      for (const x of placar) x.total = soma(x.pontos.map(p => p[1])); const m = Math.max(...placar.map(x => x.total)); this.fim = { placar, vencedores: placar.filter(x => x.total === m).map(x => x.heroi), vitoria }; return this.diz(tx`Fim: ${placar.map(x => `${x.nome} ${x.total}`).join(', ')}`, true);
    }
    const l = hs.map((_, i) => base(i)), t = l.map(p => soma(p.map(x => x[1]))), i = t.indexOf(Math.min(...t)); this.fim = { pontos: this.varios ? hs.map((h, n) => [h.nome, t[n]]) : l[i], total: t[i], vitoria }; this.diz(tx`Fim: ${this.fim.total} pontos`, true);
  },
};
const SINA = { green: 'life', gold: 'life', blue: 'wealth', white: 'wealth', red: 'death', black: 'death' };
const NOME_FAC = { dark_crusader: () => tx('Dark Crusaders'), elementalist: () => tx('Elementalists'), council_of_the_void: () => tx('Council of the Void'), apocalypse_cult: () => tx('Apocalypse Cult') };
