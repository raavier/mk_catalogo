// Quais peças um texto cita pelo nome. Sem tela, para dar para testar.

/**
 * `pares` = [[nome, chave]…] das peças que podem ser citadas; `outros` = nomes que só ocupam lugar, como os dos inimigos.
 * Vale o nome mais comprido: "Golens de Fogo" não vira "Fogo", e "Batedores Centauros" (inimigo) não vira "Batedores" (Unit).
 * Com nomes iguais, `outros` ganha. Devolve as chaves na ordem em que aparecem.
 */
export function citadas(t, pares, outros = []) {
  const letra = /[\p{L}\p{N}]/u, l = []; let resta = t;
  for (const [n, k] of [...outros.map(n => [n, null]), ...pares].filter(([n]) => n && t.includes(n)).sort((a, b) => b[0].length - a[0].length)) {
    const i = resta.indexOf(n); if (i < 0 || letra.test(resta[i - 1] ?? ' ') || letra.test(resta[i + n.length] ?? ' ')) continue;
    if (k) l.push([i, k]); resta = resta.slice(0, i) + '\0'.repeat(n.length) + resta.slice(i + n.length);
  }
  return [...new Set(l.sort((a, b) => a[0] - b[0]).map(x => x[1]))];
}
