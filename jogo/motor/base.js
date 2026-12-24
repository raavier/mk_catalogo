// Cenários competitivos do jogo base com objetivo próprio: Mines Liberation, Druid Nights e Dungeon Lords.
import { tx } from '../idioma.js?v=27'; import { vizinhos } from './mapa.js?v=27'; import { BASICAS } from './efeitos.js?v=27';
export const BASE = ['mines_liberation', 'druid_nights', 'dungeon_lords'];
const MINAS = ['crystal_mine', 'deep_mine'], TUNEIS = ['dungeon', 'tomb'], POVOADOS = ['village', 'refugee_camp', 'oasis', 'keep', 'mage_tower', 'city', 'volkares_camp'], FUNDO = ['lake', 'swamp'];
/** Quem dá o título: +5, ou +2 no empate. */
export const TITULOS_BASE = () => [tx('Greatest Liberator'), tx('Greatest Dungeon Crawler')];

/** Como funciona cada cenário, com palavras nossas. */
export const RESUMO_BASE = {
  mines_liberation: () => [tx('Toda mina revelada está ocupada por 2 inimigos: um à vista (verde nos tiles verdes, vermelho nos tiles Core) e um marrom escondido.'), tx('Pare na mina e use a ação para lutar contra os dois, com regras de noite. Suas Units podem ajudar. Quem não for derrotado continua lá.'), tx('Quem derrota o último liberta a mina: Reputation +1, ou +2 em tile Core. Ela já dá 1 cristal no mesmo turno e mais 1 no começo de cada Round, de qualquer lugar do mapa.'), tx('A city é amiga: todos podem entrar e interagir.'), tx('Com todos os tiles revelados e todas as minas livres, cada jogador tem um último turno. Cada mina vale 4 pontos, ou 7 em tile Core, e quem fizer mais pontos com elas ganha +5 (+2 no empate).')],
  druid_nights: () => [tx('Ao terminar o movimento em uma Magical Glade, você pode ativá-la com um Shield seu. Cabe um Shield de cada jogador.'), tx('Uma vez por noite, fora de local habitado, use a ação para fazer a invocação: aparece 1 inimigo por Shield seu nas glades, marrom na primeira noite e vermelho na segunda.'), tx('Os derrotados dão o dobro de Fame. Os outros somem depois do combate, mas os Wounds ficam.'), tx('No fim do turno você ganha cristais sorteados por inimigo invocado, derrotado ou não: 1 na primeira noite, 2 na segunda.'), tx('Os Shields saem das glades no fim da primeira noite. A city é amiga.'), tx('A partida acaba no fim da segunda noite, ou depois que todos fizerem a segunda invocação e mais um turno cada.')],
  dungeon_lords: () => [tx('Quem revela um tile com village escolhe um espaço vizinho dela, sem local e que não seja swamp: ali fica um Dungeon secreto. Com monastery é um Tomb secreto. Nos primeiros tiles, escolhe quem saiu primeiro no sorteio inicial.'), tx('Os secretos funcionam como os normais. Um Dungeon ou Tomb conquistado não pode ser enfrentado de novo.'), tx('Os conquistados, por qualquer jogador, ficam ligados por túneis: de um você vai a outro por 2 de Move, mais 1 por espaço de distância, sem contar caminhos por lake ou swamp.'), tx('A city é amiga: todos podem entrar e interagir.'), tx('Com todos os tiles revelados e todos os Dungeons e Tombs conquistados, cada jogador tem um último turno. Cada um vale 4 pontos, e o título de Greatest Dungeon Crawler vale +5 (+2 no empate).')],
};

export const METODOS_BASE = {
  preparaBase() { this.J.ba = { cen: this.config.cenario, invocou: {}, segredos: [] }; this.J.amigas = true; },
  /** Os tiles que o manual pede: `only` é só aquele; `remove_only_without` só tira os que não têm o local. */
  tilesBase(par, verdes, cid, sem) {
    const regra = b => this.def(`cenario:${this.J.ba.cen}`).tiles.find(t => t.back === b), num = x => +this.def(x).number, tem = (x, l) => Object.values(this.def(x).spaces).some(s => l.flatMap(y => y === 'mine' ? MINAS : [y]).includes(s.site));
    const pega = (l, back, n) => { const r = regra(back); if (!r) return l; const sim = l.filter(x => r.rule === 'only' ? r.numbers.includes(num(x)) : tem(x, r.site)), não = l.filter(x => !sim.includes(x)); return [...this.embaralha([...sim, ...não].slice(0, n)), ...sim.slice(n), ...não.slice(Math.max(0, n - sim.length))]; };
    return { verdes: pega(verdes, 'countryside', par.countryside), cid: pega(cid, 'core_city', par.core_city), sem: pega(sem, 'core_non_city', par.core_non_city) };
  },
  poeBase(h, p, e, t) {
    const B = this.J.ba; if (B.cen === 'mines_liberation' && MINAS.includes(e.site)) { h.ocupada = h.mina = true; h.inimigos.push({ ...this.ficha(t.back === 'brown' ? 'red' : 'green'), visivel: true }, { ...this.ficha('brown'), visivel: false }); }
    if (B.cen === 'dungeon_lords' && ['village', 'monastery'].includes(e.site)) B.segredos.push({ p, local: e.site === 'village' ? 'dungeon' : 'tomb' });
  },
  /** Dungeon Lords: quem revelou o tile esconde uma entrada ao lado de cada village e monastery dele. */
  *poeSegredos() {
    const J = this.J; for (const { p, local } of J.ba.segredos.splice(0)) {
      const l = vizinhos(p).filter(v => { const h = J.mapa[v]; return h && !h.local && !h.ruina && !h.mar && !h.destruido && h.terreno !== 'swamp' && J.custos[h.terreno]?.day != null; }), T = local === 'tomb'; if (!l.length) { this.diz(T ? tx('Não há espaço para um Tomb secreto') : tx('Não há espaço para um Dungeon secreto')); continue; }
      const v = (yield* this.escolhe(T ? tx`Onde fica o Tomb secreto, ao lado de ${this.nomeEspaco(p)}?` : tx`Onde fica o Dungeon secreto, ao lado de ${this.nomeEspaco(p)}?`, l.map(v => ({ texto: `${this.nomeEspaco(v)} ${this.rumo(p, v)}`, espaco: v, v })))).v, h = J.mapa[v];
      h.local = local; h.secreto = h.novo = true; h.inimigos = [{ ...this.ficha(T ? 'red' : 'brown'), visivel: false }]; this.trava(); this.diz(T ? tx('Um Tomb secreto apareceu') : tx('Um Dungeon secreto apareceu'));
    }
  },
  /** Seta de `a` para o vizinho `b`, no mapa. */
  rumo(a, b) { return ['→', '↘', '↙', '←', '↖', '↗'][[[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].findIndex(([q, r]) => { const [x, y] = a.split(',').map(Number); return b === `${x + q},${y + r}`; })] ?? ''; },
  roundBase() {
    const J = this.J, B = J.ba; if (B.cen === 'druid_nights' && J.round === 3) { for (const h of Object.values(J.mapa)) delete h.druidas; this.diz(tx('Os Shields saíram das glades'), true); }
  },
  /** Mines Liberation: cada mina libertada manda 1 cristal no começo do Round. */
  *cristaisDasMinas() {
    if (this.J.ba.cen !== 'mines_liberation') return; for (const [i, H] of this.J.herois.entries()) { if (H.fora) continue; this.H = H; for (const h of Object.values(this.J.mapa)) if (h.mina && !h.ocupada && h.dono === i) { const l = h.cores.filter(c => H.cristais[c] < 3); if (!l.length) continue; const c = yield* this.escolheCor(tx('Mina: qual cristal?'), l); H.cristais[c]++; this.diz(tx('Recebeu 1 cristal de uma mina')); } }
  },
  povoado(h) { return POVOADOS.includes(h.local) || (h.local === 'monastery' && !h.escudo); },
  glades(i = this.eu) { return Object.values(this.J.mapa).filter(h => h.druidas?.includes(i)).length; },
  /** Distância entre dois espaços só por terreno revelado, sem lake nem swamp; null = não há caminho. */
  peloTunel(de, para) {
    const M = this.J.mapa; let l = [de]; const visto = new Set(l); for (let n = 1; l.length; n++) { const prox = []; for (const p of l) for (const v of vizinhos(p)) { if (visto.has(v) || !M[v]) continue; if (v === para) return n; visto.add(v); if (!FUNDO.includes(M[v].terreno)) prox.push(v); } l = prox; } return null;
  },
  movesBase() {
    const J = this.J, T = this.T, aqui = J.mapa[this.H.pos], boca = h => TUNEIS.includes(h.local) && h.escudo; if (J.ba.cen !== 'dungeon_lords' || !T.podeMover || !boca(aqui)) return [];
    return Object.keys(J.mapa).filter(p => p !== this.H.pos && boca(J.mapa[p])).flatMap(p => { const n = this.peloTunel(this.H.pos, p), c = 2 + n; return n !== null && c <= T.move ? [{ tipo: 'mover', texto: tx`Pelo túnel, até ${this.nomeEspaco(p)} (${c})` + (this.ocupado(p) ? tx(': ocupado, só de passagem') : ''), espaco: p, custo: c, tunel: true }] : []; });
  },
  acoesBase(h, livre) {
    const J = this.J, B = J.ba, eu = this.eu, l = []; if (!livre) return l;
    if (h.ocupada) l.push({ tipo: 'acao', texto: tx('Lutar pela mina'), a: 'mina' });
    if (B.cen === 'druid_nights') {
      if (h.local === 'magical_glade' && !h.druidas?.includes(eu)) l.push({ tipo: 'ativa', texto: tx('Ativar esta glade (termina o movimento)') });
      const n = this.glades(); if (J.noite && n && B.invocou[eu] !== J.round && !this.povoado(h)) l.push({ tipo: 'acao', texto: J.round === 2 ? tx`Fazer a invocação: ${n} inimigo(s) marrom(ns)` : tx`Fazer a invocação: ${n} inimigo(s) vermelho(s)`, a: 'invocar' });
    }
    return l;
  },
  ativaGlade() { const h = this.J.mapa[this.H.pos], T = this.T; (h.druidas ??= []).push(this.eu); T.podeMover = false; T.move = 0; this.diz(tx`Ativou uma Magical Glade (${this.glades()} no total)`); },
  *fazAcaoBase(o) {
    const J = this.J, p = this.H.pos, h = J.mapa[p];
    if (o.a === 'mina') {
      for (const f of h.inimigos) if (!f.visivel) { f.visivel = true; this.trava(tx('um inimigo foi revelado')); }
      yield* this.combate({ inimigos: h.inimigos.map(f => this.monta(f, {})), p, noturno: true }); if (h.inimigos.length) return;
      h.ocupada = false; this.conquista(p); this.reputacao(this.def(h.tile).back === 'brown' ? 2 : 1);
    }
    if (o.a === 'invocar') {
      const n = this.glades(), dia = J.round === 2, l = Array.from({ length: n }, () => this.monta(this.ficha(dia ? 'brown' : 'red'), {})); J.ba.invocou[this.eu] = J.round; this.trava(); for (const i of l) i.fame *= 2;
      this.diz(tx`Fez a invocação: ${n} inimigo(s)`); for (const i of yield* this.combate({ inimigos: l })) this.devolve(i.f); this.T.premios.push({ item: 'crystal_random', count: n * (dia ? 1 : 2) });
    }
  },
  /** Um Dungeon ou Tomb secreto sempre tem um inimigo escondido à espera. */
  repoeSegredo(p) { const h = this.J.mapa[p]; if (h.secreto && !h.escudo && !h.inimigos.length) h.inimigos = [{ ...this.ficha(h.local === 'tomb' ? 'red' : 'brown'), visivel: false }]; },
  basePronto() {
    const J = this.J, B = J.ba, l = Object.values(J.mapa); if (B.cen === 'druid_nights') return J.round === 4 && J.herois.every((h, i) => h.fora || B.invocou[i] === 4);
    return !J.baralhoTiles.length && (B.cen === 'mines_liberation' ? l.every(h => !h.ocupada) : l.every(h => !TUNEIS.includes(h.local) || h.escudo));
  },
  /** Troca ou soma as linhas de pontos próprias do cenário. */
  feitosBase(H, F) {
    const J = this.J, eu = J.herois.indexOf(H), meus = Object.values(J.mapa).filter(h => h.escudo && h.dono === eu);
    if (J.ba.cen === 'mines_liberation') F.push([tx('Greatest Liberator'), meus.filter(h => h.mina).reduce((n, h) => n + (this.def(h.tile).back === 'brown' ? 7 : 4), 0)]);
    if (J.ba.cen === 'dungeon_lords') { const x = F.find(f => f[0] === tx('Greatest Adventurer')); x[0] = tx('Greatest Dungeon Crawler'); x[1] += 2 * meus.filter(h => TUNEIS.includes(h.local)).length; } return F;
  },
  progressoBase() {
    const J = this.J, B = J.ba, l = Object.values(J.mapa), faltam = J.baralhoTiles.length ? [tx`Tiles por revelar: ${J.baralhoTiles.length}.`] : [], porHeroi = f => J.herois.map((h, i) => `${h.nome} ${f(i)}`).join(', ');
    if (B.cen === 'mines_liberation') { const m = l.filter(h => h.mina); return [tx`Minas livres: ${m.filter(h => !h.ocupada).length} de ${m.length}.`, tx`Minas de cada um: ${porHeroi(i => m.filter(h => !h.ocupada && h.dono === i).length)}.`, ...faltam]; }
    if (B.cen === 'dungeon_lords') { const m = l.filter(h => TUNEIS.includes(h.local)); return [tx`Dungeons e Tombs conquistados: ${m.filter(h => h.escudo).length} de ${m.length}.`, tx`Conquistas de cada um: ${porHeroi(i => m.filter(h => h.escudo && h.dono === i).length)}.`, ...faltam]; }
    const fez = r => J.herois.filter((_, i) => B.invocou[i] === r).map(h => h.nome).join(', '); return [tx`Glades ativadas: ${porHeroi(i => this.glades(i))}.`, ...(J.round === 2 || J.round === 4 ? [fez(J.round) ? tx`Já fizeram a invocação desta noite: ${fez(J.round)}.` : tx('Ninguém fez a invocação desta noite.')] : [])];
  },
};
