// O painel da partida: em que ordem as opções aparecem e o que fica em destaque. Só contas, sem tela.
const NA_CARTA = ['carta', 'lado'], ANDA = ['mover', 'explorar'], ACAO = ['aventura', 'interagir', 'altar', 'desafiar', 'familiares'];
/** Separa as opções em `frente` (o botão grande), `meio` (os outros) e `mapa` (as que também se fazem tocando no mapa e só atrapalham a lista). São os números das opções; as que se jogam tocando na carta ficam de fora. */
export function arruma(opcoes) {
  const l = opcoes.map((o, i) => [o, i]).filter(([o]) => !NA_CARTA.includes(o.tipo)), n = f => l.filter(([o]) => f(o)).map(([, i]) => i), noMapa = o => !!o.espaco && !['acao', 'alvo'].includes(o.tipo);
  const mapa = l.filter(([o]) => noMapa(o)).length > 4 ? n(noMapa) : n(o => ANDA.includes(o.tipo)), resto = l.filter(([, i]) => !mapa.includes(i)), acha = f => resto.find(([o]) => f(o))?.[1];
  let frente = resto.filter(([o]) => o.tipo === 'alvo').map(([, i]) => i); if (!frente.length) { const i = acha(o => o.tipo === 'fase') ?? acha(o => o.tipo === 'acao' && ACAO.includes(o.a)) ?? acha(o => o.tipo === 'fim' && o.a !== 'nada'); if (i !== undefined) frente = [i]; }
  const peso = o => o.tipo === 'acao' ? 0 : ['fase', 'fim'].includes(o.tipo) ? 1 : 2, meio = resto.filter(([, i]) => !frente.includes(i)).sort(([a, i], [b, j]) => peso(a) - peso(b) || i - j).map(([, i]) => i); return { frente, meio, mapa };
}
/** As quatro fases do combate e a de agora; null quando a luta não passa por elas (armadilha, Quest sem inimigo, duelo). */
export const fasesDe = C => !C || C.duelo || !C.inimigos.length || C.inimigos.some(i => i.armadilha) ? null : ['ranged', 'block', 'damage', 'attack'].map(f => [f, f === C.fase]);
/** Na mão, brilha o que serve agora. Se tudo serve, ou nada serve, ninguém brilha. */
export const brilho = l => l.some(Boolean) && !l.every(Boolean);
