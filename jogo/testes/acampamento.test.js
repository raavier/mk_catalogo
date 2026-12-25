// O acampamento de Volkare no lugar de uma city, em cenários do jogo base.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Partida } from '../motor/partida.js'; import { HEROIS, PACOTES } from '../motor/expansoes.js?v=36'; import { DIR, distancia, vizinhos, xy } from '../motor/mapa.js?v=36'; import { dados } from './dados.js'; import { robo } from './joga.js';
const N = +(process.env.PARTIDAS ?? 3), nova = (o = {}) => { const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['goldyx'], semente: 5, v: 10, extras: ['acampamento'], ...o }); while (!/^Seu turno/.test(p.pedido.texto)) p.responder(0); return p; };
const cena = (p, g) => { p.gen = g.call(p); p.pedido = undefined; p.avanca(); return p; }, ficha = (p, key) => ({ id: ++p.ids, key: `inimigo:${key}`, cor: p.def(`inimigo:${key}`).color, visivel: false });
const cor = c => dados.cartas.find(x => x.grupo === 'Inimigos' && x.conjunto === 'Jogo base' && x.estrutura.color === c).key.slice(8);
const comCampo = o => { const p = nova(o); p.J.tiles = { ...p.J.tiles }; p.poeTile('tile:core-v', 9, 0); const c = Object.keys(p.J.mapa).find(x => p.J.mapa[x].campo); return { p, c, h: p.J.mapa[c] }; };
const viz = (c, d) => { const [q, r] = xy(c); return `${q + DIR[d][0]},${r + DIR[d][1]}`; };
/** Assalta `c` a partir de `de`, derrubando as `n` primeiras tropas sem luta. */
const assalta = (p, c, de, n) => { p.H.pos = de; p.J.mapa[de].inimigos = []; p.J.mapa[de].local = null; for (const v of vizinhos(c)) if (p.J.mapa[v]) { p.J.mapa[v].inimigos = []; } cena(p, function* () { yield* this.entra(c); this.combate = function* ({ inimigos, p: onde }) { this.C = { inimigos, p: onde, feridas: 0, derrotadosFase: [] }; p.vistos = inimigos.map(i => [i.nome, this.camadas(i)]); for (const i of inimigos.filter(i => i.tropa).slice(0, n)) this.derrota(i); this.C = null; delete this.combate; }; yield* this.lutaDoMovimento(); }); while (p.pedido) p.responder(0); };

test('entra no sorteio das cities, com o level da que ele substitui, e só quando pedido', () => {
  let com = 0; for (let s = 1; s <= 60; s++) { const p = new Partida(dados, { cenario: 'solo_conquest', herois: ['goldyx'], semente: s, v: 10, extras: ['acampamento'] }), n = p.J.baralhoTiles.filter(x => x === 'tile:core-v').length, cid = p.J.baralhoTiles.filter(x => /core-[5-8]$/.test(x)).length; assert.equal(n + cid, 2); com += n; } assert.ok(com > 10 && com < 45, String(com));
  assert.ok(!nova({ extras: [] }).J.baralhoTiles.concat(nova({ extras: [] }).J.reserva).includes('tile:core-v')); const r = nova({ cenario: 'first_reconnaissance' }); assert.equal(r.J.campo, null); assert.ok(!r.J.baralhoTiles.includes('tile:core-v'));
  const { p, h } = comCampo(); assert.equal(h.level, p.J.niveis[0]); assert.equal(h.inimigos.length, p.exercitoDe(h.level).length); assert.equal(p.J.citiesReveladas, 1);
});
test('assalto: sem perder Reputation, tropas só fortificadas através da muralha, Shields por cor', () => {
  for (const [d, muro] of [['NE', 0], ['SE', 1]]) { const { p, c, h } = comCampo(); h.inimigos = [ficha(p, cor('white')), ficha(p, cor('green')), ficha(p, cor('gray')), ficha(p, cor('green'))]; const rep = p.H.reputation; assalta(p, c, viz(c, d), 9); assert.ok(p.H.reputation >= rep, 'não perde Reputation'); assert.ok(p.vistos.some(x => x[0] === 'Volkare')); for (const [n, k] of p.vistos) if (n !== 'Volkare') assert.ok(k >= muro); assert.equal(h.fichas.length, 2, '1 da branca + 3 comuns = 1'); assert.ok(h.escudo); assert.equal(p.J.citiesConquistadas, 1); assert.equal(p.H.pos, c); assert.equal(p.lider(h), 0); }
  const { p, c, h } = comCampo(), de = viz(c, 'W'); h.inimigos = [ficha(p, cor('white')), ficha(p, cor('green'))]; assalta(p, c, de, 1); assert.equal(h.inimigos.length, 1); assert.ok(!h.escudo); assert.equal(h.fichas.length, 1); assert.equal(p.H.pos, de); assert.equal(p.J.citiesConquistadas, 0);
  const x = comCampo(); x.h.inimigos = [ficha(x.p, cor('green'))]; assalta(x.p, x.c, viz(x.c, 'W'), 1); assert.equal(x.p.lider(x.h), 0, 'sempre há um líder');
});
test('conquistado: recruta no acampamento e ao lado, põe Regular Unit por 1, ganha Influence por Shield', () => {
  const { p, c, h } = comCampo(); Object.assign(h, { escudo: true, dono: 0, inimigos: [], fichas: [0, 0, 0] }); for (const [pos, i] of [[c, 3], [viz(c, 'NE'), 3], [viz(c, 'SE'), 3]]) { p.H.pos = pos; p.J.ofertaUnits = ['peasants', 'utem_guardsmen', 'altem_mages'].filter(x => p.C_.has(x)); assert.ok(p.podeInteragir(), pos); cena(p, function* () { this.T = this.novoTurno(); yield* this.interage(); }); assert.match(p.pedido.texto, new RegExp(`Influence: ${i}`)); const n = p.J.ofertaUnits.length; const k = p.pedido.opcoes.findIndex(o => /Regular Unit na oferta \(1\)/.test(o.texto)); assert.ok(k >= 0); p.responder(k); assert.equal(p.J.ofertaUnits.length, n + 1); assert.match(p.pedido.texto, /Influence: 2/); }
  p.H.pos = '0,0'; assert.ok(!p.podeInteragir());
});
test('perseguição: só Fame, marca o espaço, vale 1 ponto de Conquistador', () => {
  const { p, c, h } = comCampo(); Object.assign(h, { escudo: true, dono: 0, inimigos: [], fichas: [0] }); p.H.pos = c; const rep = p.H.reputation, conq = p.feitos(p.H).find(x => x[0] === 'Greatest Conqueror')[1]; p.T = p.novoTurno(); const f = p.H.fame; cena(p, function* () { this.combate = function* ({ inimigos }) { this.C = { inimigos, p: null, feridas: 0, derrotadosFase: [] }; this.derrota(inimigos[0]); const s = this.vivos(); this.C = null; delete this.combate; return s; }; yield* this.persegue(); }); p.responder(2); assert.ok(p.H.fame > f); assert.equal(p.H.reputation, rep); assert.equal(h.perseguido, 0); assert.equal(p.feitos(p.H).find(x => x[0] === 'Greatest Conqueror')[1], conq + 1);
});
test('Hand limit: líder conta o acampamento como keep; com Shield sem liderar, só os keeps', () => {
  const { p, c, h } = comCampo({ cenario: 'full_conquest', herois: ['goldyx', 'tovak'] }); Object.assign(h, { escudo: true, dono: 0, inimigos: [], fichas: [0, 0, 1] }); const base = (e, pos) => { p.H = p.J.herois[e]; p.H.pos = pos; p.T = p.novoTurno(); return p.limiteMao() - p.nv.hand_limit; }; assert.equal(base(0, c), 1); assert.equal(base(1, c), 0); assert.equal(base(0, '0,0'), 0);
  const k = Object.keys(p.J.mapa).find(x => p.J.mapa[x].tile !== 'tile:core-v' && x !== '0,0'); Object.assign(p.J.mapa[k], { local: 'keep', escudo: true, dono: 0, inimigos: [] }); assert.equal(base(0, k), 2, 'keep com acampamento liderado'); assert.equal(base(0, viz(c, 'NE')), 2); p.J.mapa[k].dono = 1; assert.equal(base(1, c), 1);
});
test('robôs: com o acampamento ligado, todos os cenários terminam e se repetem iguais', () => {
  const cs = [['solo_conquest', 1], ['full_conquest', 2], ['blitz_conquest', 3], ['full_cooperation', 2], ['blitz_cooperation', 3], ['first_reconnaissance', 1]]; 
  for (let i = 0; i < N * 8; i++) { const [cenario, n] = cs[i % 6], c = { cenario, herois: [...HEROIS.slice(i % 7), ...HEROIS.slice(0, i % 7)].slice(0, n), semente: 900 + i, v: 10, treino: i % 2 === 0, extras: i % 3 ? ['acampamento'] : [...PACOTES] }, p = new Partida(dados, c); robo(p, i + 5, 25000); assert.ok(p.fim); assert.deepEqual(new Partida(dados, c, p.respostas).fim, p.fim); }
});
test('robô caçador: assalta, conquista, interage e persegue em partidas inteiras', () => {
  const conta = { conquista: 0, conjunto: 0, regular: 0, persegue: 0 }; for (let i = 0; i < 45; i++) {
    const n = 1 + i % 3, p = new Partida(dados, { cenario: n === 1 ? 'solo_conquest' : i % 2 ? 'full_cooperation' : 'full_conquest', herois: HEROIS.slice(0, n), semente: 40 + i, v: 10, treino: true, extras: ['acampamento'] }), J = p.J; let s = i + 9; const r = m => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % m);
    for (const l of [J.baralhoTiles, J.reserva]) if (l.includes('tile:core-v')) l.splice(l.indexOf('tile:core-v'), 1); J.baralhoTiles.unshift('tile:core-v'); let fraco = 0;
    for (let k = 0; p.pedido && k < 4000; k++) { const c = Object.keys(J.mapa).find(x => J.mapa[x].campo), h = J.mapa[c]; if (h && !fraco++) h.inimigos = [ficha(p, 'prowlers'), ficha(p, 'prowlers')]; const o = p.pedido.opcoes, l = o.map((_, i) => i), acha = re => l.find(i => re.test(o[i].texto) && o[i].junta !== 1); let v = acha(/^Derrotar|^Atacar Volkare|^Aceitar$|^Propor assalto conjunto a|^Pôr mais 1 Regular|^Perseguir os|^Interagir: Volkare/);
      if (v === undefined && /Convidar .* Volkare/.test(p.pedido.texto)) v = 0; if (v === undefined && /^Seu turno/.test(p.pedido.texto)) { const e = l.filter(i => o[i].tipo === 'explorar' && !c), m = c ? l.filter(i => o[i].tipo === 'mover' && distancia(o[i].espaco, c) < distancia(p.H.pos, c) && !(n > 1 && i % 2 === 0 && !h.escudo && o[i].espaco === c && J.round < 4)) : []; v = e[0] ?? (m.length ? m[r(m.length)] : undefined); }
      if (v === undefined) { const b = l.filter(i => !(o[i].fim || o[i].a === 'nada' || o[i].a === 'descansar') || !r(8)); v = b.length ? b[r(b.length)] : r(o.length); } p.responder(v); }
    const t = p.log.join('\n'); conta.conquista += Object.values(J.mapa).some(h => h.campo && h.escudo); conta.conjunto += /Assalto conjunto a Volkare/.test(t); conta.regular += p.passos.some(x => /^Pôr mais 1 Regular/.test(x.texto)); conta.persegue += /Marcou este espaço/.test(t);
  }
  console.log(JSON.stringify(conta)); for (const k in conta) assert.ok(conta[k] > 0, k);
});
