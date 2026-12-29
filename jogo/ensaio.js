// Ensaia uma jogada numa cópia da partida, para avisar antes do que não tem volta. A partida de verdade não muda.
/** `faz(Q)` joga na cópia. `semVolta`: algo novo apareceria, e nem esta jogada nem as anteriores voltariam. `acabaLuta`: o combate terminaria. */
export function ensaia(P, faz) {
  const Q = new P.constructor(P.dados, P.config, P.respostas), n = Q.respostas.length, luta = !!Q.C; faz(Q); return { semVolta: Q.limite > n, acabaLuta: luta && !Q.C };
}
/** Anda por uma lista de espaços, passo a passo, e para se algo novo aparecer. `joga(i)` responde em `X`. Devolve true se parou no meio. */
export function percorre(X, l, joga) {
  const lim = X.limite, quem = X.pedido?.quem; for (const [n, p] of l.entries()) { const i = X.pedido.opcoes.findIndex(o => o.espaco === p && ['mover', 'explorar'].includes(o.tipo)); if (i < 0) return true; joga(i); if (X.limite !== lim && n < l.length - 1) return true; if (X.pedido?.quem !== quem) return false; } return false;
}
