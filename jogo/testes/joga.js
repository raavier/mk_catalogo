// O robô: joga ao acaso até o fim e confere o estado a cada passo.
import assert from 'node:assert/strict';
function confere(p) {
  for (const H of p.J.herois) confereHeroi(p, H); const J = p.J, h = J.herois;
  if (J.round) assert.equal(J.fonte.length + h.filter(x => x.dadoGuardado).length + h.filter(x => x.dadoTomado).length, J.nDados, 'dados da Source'); assert.ok(p.T.move >= 0, 'Move negativo');
  if (p.pedido) assert.equal(p.pedido.quem, p.eu, 'quem responde');
  for (const o of p.pedido?.opcoes ?? []) for (const c of ['texto', 'detalhe', 'nota', 'faz']) if (o[c] != null) assert.ok(typeof o[c] === 'string' && !/function|undefined|\[object/.test(o[c]), `${c} da opção não é texto: ${o[c]}`); // a tela mostra estes campos
}
function confereHeroi(p, H) {
  for (const c in H.cristais) assert.ok(H.cristais[c] >= 0 && H.cristais[c] <= 3, `cristais ${c}: ${H.cristais[c]}`);
  for (const c in H.manas) assert.ok(H.manas[c] >= 0, 'mana negativa'); assert.ok(H.units.filter(u => p.ocupa(u)).length <= p.como(H, () => p.comandos()), 'Units demais');
  const ids = ['mao', 'deck', 'descarte', 'jogo', 'deLado', 'guardadas'].flatMap(z => H[z]).map(x => x.id); assert.equal(new Set(ids).size, ids.length, 'carta duplicada');
  assert.ok(p.J.mapa[H.pos], 'herói fora do mapa');
}
export function robo(p, semente, max = 6000) {
  let s = semente, n = 0; const r = m => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % m);
  while (p.pedido) { assert.ok(n++ < max, 'partida sem fim'); const o = p.pedido.opcoes, bons = o.map((x, i) => i).filter(i => o[i].a !== 'desistir' && !(o[i].fim || o[i].a === 'nada' || o[i].a === 'descansar') || r(6) === 0); const calmo = n > 2500 ? o.findIndex(x => x.a === 'descansar' || /Anunciar|^Terminar sem/.test(x.texto)) : -1; p.responder(calmo >= 0 ? calmo : bons.length ? bons[r(bons.length)] : r(o.length)); confere(p); }
  return n;
}
