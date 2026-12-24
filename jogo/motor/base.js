// Cenários competitivos do jogo base com objetivo próprio: Mines Liberation, Druid Nights e Dungeon Lords.
import { tx } from '../idioma.js?v=34'; import { vizinhos } from './mapa.js?v=34'; import { BASICAS } from './efeitos.js?v=34';
export const BASE = ['mines_liberation', 'druid_nights', 'dungeon_lords', 'conquer_and_hold', 'one_to_return'];
const CQ = 'conquer_and_hold', OR = 'one_to_return'; const MINAS = ['crystal_mine', 'deep_mine'], TUNEIS = ['dungeon', 'tomb'], POVOADOS = ['village', 'refugee_camp', 'oasis', 'keep', 'mage_tower', 'city', 'volkares_camp'], FUNDO = ['lake', 'swamp'];
/** Quem dá o título: +5, ou +2 no empate. */
export const TITULOS_BASE = () => [tx('Greatest Liberator'), tx('Greatest Dungeon Crawler')];

/** Como funciona cada cenário, com palavras nossas. */
export const RESUMO_BASE = {
  mines_liberation: () => [tx('Toda mina revelada está ocupada por 2 inimigos: um à vista (verde nos tiles verdes, vermelho nos tiles Core) e um marrom escondido.'), tx('Pare na mina e use a ação para lutar contra os dois, com regras de noite. Suas Units podem ajudar. Quem não for derrotado continua lá.'), tx('Quem derrota o último liberta a mina: Reputation +1, ou +2 em tile Core. Ela já dá 1 cristal no mesmo turno e mais 1 no começo de cada Round, de qualquer lugar do mapa.'), tx('A city é amiga: todos podem entrar e interagir.'), tx('Com todos os tiles revelados e todas as minas livres, cada jogador tem um último turno. Cada mina vale 4 pontos, ou 7 em tile Core, e quem fizer mais pontos com elas ganha +5 (+2 no empate).')],
  druid_nights: () => [tx('Ao terminar o movimento em uma Magical Glade, você pode ativá-la com um Shield seu. Cabe um Shield de cada jogador.'), tx('Uma vez por noite, fora de local habitado, use a ação para fazer a invocação: aparece 1 inimigo por Shield seu nas glades, marrom na primeira noite e vermelho na segunda.'), tx('Os derrotados dão o dobro de Fame. Os outros somem depois do combate, mas os Wounds ficam.'), tx('No fim do turno você ganha cristais sorteados por inimigo invocado, derrotado ou não: 1 na primeira noite, 2 na segunda.'), tx('Os Shields saem das glades no fim da primeira noite. A city é amiga.'), tx('A partida acaba no fim da segunda noite, ou depois que todos fizerem a segunda invocação e mais um turno cada.')],
  dungeon_lords: () => [tx('Quem revela um tile com village escolhe um espaço vizinho dela, sem local e que não seja swamp: ali fica um Dungeon secreto. Com monastery é um Tomb secreto. Nos primeiros tiles, escolhe quem saiu primeiro no sorteio inicial.'), tx('Os secretos funcionam como os normais. Um Dungeon ou Tomb conquistado não pode ser enfrentado de novo.'), tx('Os conquistados, por qualquer jogador, ficam ligados por túneis: de um você vai a outro por 2 de Move, mais 1 por espaço de distância, sem contar caminhos por lake ou swamp.'), tx('A city é amiga: todos podem entrar e interagir.'), tx('Com todos os tiles revelados e todos os Dungeons e Tombs conquistados, cada jogador tem um último turno. Cada um vale 4 pontos, e o título de Greatest Dungeon Crawler vale +5 (+2 no empate).')],
  conquer_and_hold: () => [tx('Vence quem tiver mais pontos no fim: cada keep seu vale 3 e cada mage tower sua vale 2. Fame não conta. No empate, ninguém vence. Com 4 jogadores são duas equipes: o primeiro e o terceiro a entrar contra o segundo e o quarto.'), tx('Mage tower conquistada passa a ser sua, como um keep, e não dá Spell. Assaltar keep ou mage tower não tira Reputation.'), tx('Para tomar um local de outro jogador, você enfrenta 1 inimigo no primeiro Day e Night, 2 no segundo e 3 no terceiro, por metade da Fame somada. Se o dono estiver lá, a luta é contra ele, e quem o expulsar fica com o local.'), tx('Começar o turno na sua mage tower, ou ao lado dela, dá 1 mana por mage tower sua: dourada de dia, preta de noite.'), tx('Keeps também recrutam Units de village, e mage towers, Units de monastery. Elite Units só aparecem na segunda metade da partida.'), tx('O mapa tem posições fixas e a city está fechada: ninguém entra.'), tx('No seu turno, você pode reconhecer a vitória do outro lado e encerrar a partida.')],
  one_to_return: () => [tx('Vence quem estiver no portal quando a segunda Night acabar. Se não houver ninguém lá, ninguém vence. Fame não conta.'), tx('O portal fecha no fim do primeiro Day, e quem estiver nele é eliminado. Se sobrar um só herói, ele vence na hora.'), tx('Depois de fechado, o portal vira um espaço comum de plains: cabe um herói só, e dá para lutar por ele.'), tx('Depois de anunciado o fim da segunda Night, ninguém pode atacar ninguém: quem já está no portal não sai mais.')],
};

export const METODOS_BASE = {
  preparaBase() { this.J.ba = { cen: this.config.cenario, invocou: {}, segredos: [] }; const J = this.J, c = this.config.cenario; J.amigas = ![CQ, OR].includes(c); if (c !== CQ) return; J.cityFechada = true; J.campo = null; J.todasFichas ??= Object.fromEntries(Object.entries(J.pilhas).map(([c, l]) => [c, [...l]])); J.equipes = this.config.herois.length === 4; J.baralhoUnits.elite = J.baralhoUnits.elite.filter(x => this.def(x).recruit.sites.some(s => s !== 'city')); },
  /** Os tiles que o manual pede: `only` é só aquele; `remove_only_without` só tira os que não têm o local. */
  tilesBase(par, verdes, cid, sem) {
    const regra = b => (this.def(`cenario:${this.J.ba.cen}`).tiles ?? []).find(t => t.back === b), num = x => +this.def(x).number, tem = (x, l) => Object.values(this.def(x).spaces).some(s => l.flatMap(y => y === 'mine' ? MINAS : [y]).includes(s.site));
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
  /** Conquer and Hold: 2 tiles verdes e 4 Core virados para baixo, em posições fixas. */
  mapaBase() { const J = this.J; if (J.ba.cen !== CQ) return; const l = J.baralhoTiles; J.virados = Object.fromEntries(['1,1', '2,-1', '2,0', '3,0', '2,1', '3,-1'].map((p, i) => [p, l[i]])); J.baralhoTiles = []; J.reserva = []; },
  eliteBase() { const J = this.J; if (J.ba.cen !== CQ) return; J.elite = J.round > J.rounds / 2; if (J.elite) J.coreRevelado = true; },
  manaDasTorres() { const J = this.J, eu = this.eu, M = J.mapa; if (J.ba.cen !== CQ || ![this.H.pos, ...vizinhos(this.H.pos)].some(p => M[p]?.local === 'mage_tower' && M[p].escudo && (M[p].dono === eu || this.aliadoN(M[p].dono)))) return; const n = this.locais('mage_tower', eu); if (!n) return; this.H.manas[J.noite ? 'black' : 'gold'] += n; this.diz(tx`Mana das suas mage towers: ${n}`); },
  locais(l, i) { return Object.values(this.J.mapa).filter(h => h.local === l && h.escudo && h.dono === i).length; },
  lado(i) { return this.J.equipes ? i % 2 : i; },
  pontosDoLado(x) { return this.J.herois.reduce((n, _, i) => this.lado(i) === x ? n + 3 * this.locais('keep', i) + 2 * this.locais('mage_tower', i) : n, 0); },
  desisteBase() { const J = this.J; return J.ba.cen === CQ && (J.equipes || J.herois.length === 2) && !this.T.moveu && !this.T.jogou ? [{ tipo: 'acao', texto: tx('Reconhecer a vitória do outro lado'), a: 'desistir' }] : []; },
  *reconhece() { const J = this.J; if (!(yield* this.escolhe(tx('Encerrar a partida e dar a vitória ao outro lado?'), [{ texto: tx('Não: continuar jogando'), v: 0 }, { texto: tx('Sim: encerrar'), v: 1 }])).v) return false; J.ba.fim = { perde: this.lado(this.eu) }; this.diz(tx('Reconheceu a vitória do outro lado')); return true; },
  /** One to Return: o portal fecha no fim do primeiro Day. */
  fechaRetorno() {
    const J = this.J, B = J.ba, p = B.portal = Object.keys(J.mapa).find(p => J.mapa[p].local === 'portal'); for (const o of J.herois) if (o.pos === p) { o.fora = true; o.units = []; this.diz(tx`${o.nome} estava no portal quando ele fechou: eliminado`, true); }
    Object.assign(J.mapa[p], { local: null, portal: false, terreno: 'plains', retorno: true }); this.diz(tx('O portal fechou'), true); if (J.herois.filter(o => !o.fora).length < 2) B.fim = {};
  },
  noRetorno() { const J = this.J, vivos = J.herois.filter(o => !o.fora); return vivos.length === 1 ? J.herois.indexOf(vivos[0]) : J.herois.findIndex(o => !o.fora && J.ba.portal && o.pos === J.ba.portal); },
  /** Conquer and Hold e One to Return não contam Fame: vence um lado, ou ninguém. */
  terminaBase() {
    const J = this.J, B = J.ba, n = J.herois.length; let vencedores, porque; if (B.cen === OR) { const i = this.noRetorno(); vencedores = i < 0 ? [] : [i]; }
    else { const lados = [...new Set(J.herois.map((_, i) => this.lado(i)))], v = lados.map(x => this.pontosDoLado(x)), m = Math.max(...v), g = B.fim ? lados.filter(x => x !== B.fim.perde) : lados.filter((_, i) => v[i] === m); vencedores = g.length === 1 ? J.herois.flatMap((_, i) => this.lado(i) === g[0] ? [i] : []) : []; }
    const placar = J.herois.map((h, i) => { const pontos = B.cen === OR ? [[tx('No portal'), +vencedores.includes(i)]] : [[tx('Keeps'), 3 * this.locais('keep', i)], [tx('Mage towers'), 2 * this.locais('mage_tower', i)]]; return { heroi: i, nome: h.nome, pontos, total: pontos.reduce((s, x) => s + x[1], 0) }; });
    this.fim = { placar, vencedores, vitoria: vencedores.length > 0 }; this.diz(vencedores.length ? tx`Fim: venceu ${vencedores.map(i => J.herois[i].nome).join(tx(' e '))}` : tx('Fim: ninguém venceu'), true);
  },
  roundBase() {
    const J = this.J, B = J.ba; if (B.cen === OR && J.round === 2) this.fechaRetorno(); if (B.cen === 'druid_nights' && J.round === 3) { for (const h of Object.values(J.mapa)) delete h.druidas; this.diz(tx('Os Shields saíram das glades'), true); }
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
    const J = this.J, B = J.ba, l = Object.values(J.mapa); if ([CQ, OR].includes(B.cen)) return false; if (B.cen === 'druid_nights') return J.round === 4 && J.herois.every((h, i) => h.fora || B.invocou[i] === 4);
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
    if (B.cen === CQ) return [J.equipes ? tx`Pontos: ${[0, 1].map(x => `${J.herois.filter((_, i) => i % 2 === x).map(h => h.nome).join(tx(' e '))} ${this.pontosDoLado(x)}`).join(' · ')}.` : tx`Pontos: ${porHeroi(i => this.pontosDoLado(i))}.`, tx`Keeps de cada um: ${porHeroi(i => this.locais('keep', i))}.`, tx`Mage towers de cada um: ${porHeroi(i => this.locais('mage_tower', i))}.`];
    if (B.cen === OR) { const i = B.portal ? this.noRetorno() : -1; return [!B.portal ? tx('O portal fecha no fim deste Day: quem estiver nele será eliminado.') : i < 0 ? tx('O portal está vazio.') : tx`No portal: ${J.herois[i].nome}.`]; }
    if (B.cen === 'mines_liberation') { const m = l.filter(h => h.mina); return [tx`Minas livres: ${m.filter(h => !h.ocupada).length} de ${m.length}.`, tx`Minas de cada um: ${porHeroi(i => m.filter(h => !h.ocupada && h.dono === i).length)}.`, ...faltam]; }
    if (B.cen === 'dungeon_lords') { const m = l.filter(h => TUNEIS.includes(h.local)); return [tx`Dungeons e Tombs conquistados: ${m.filter(h => h.escudo).length} de ${m.length}.`, tx`Conquistas de cada um: ${porHeroi(i => m.filter(h => h.escudo && h.dono === i).length)}.`, ...faltam]; }
    const fez = r => J.herois.filter((_, i) => B.invocou[i] === r).map(h => h.nome).join(', '); return [tx`Glades ativadas: ${porHeroi(i => this.glades(i))}.`, ...(J.round === 2 || J.round === 4 ? [fez(J.round) ? tx`Já fizeram a invocação desta noite: ${fez(J.round)}.` : tx('Ninguém fez a invocação desta noite.')] : [])];
  },
};
