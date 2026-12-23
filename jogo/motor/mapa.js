// Hexágonos em coordenadas axiais (q, r), com vizinhos a leste e a oeste, como nos tiles.
export const DIR = { E: [1, 0], NE: [1, -1], NW: [0, -1], W: [-1, 0], SW: [-1, 1], SE: [0, 1] };
// Encaixe dos tiles medido no desenho do manual base, pág. 2: vizinhos a 41° e 101° do tile inicial.
export const TILE_A = [3, -2], TILE_B = [1, -3];
export const k = (q, r) => `${q},${r}`;
export const xy = s => s.split(',').map(Number);
export const vizinhos = s => { const [q, r] = xy(s); return Object.values(DIR).map(([a, b]) => k(q + a, r + b)); };
export const distancia = (a, b) => { const [q, r] = xy(a), [s, t] = xy(b); return (Math.abs(q - s) + Math.abs(r - t) + Math.abs(q + r - s - t)) / 2; };
export const centro = (a, b) => k(a * TILE_A[0] + b * TILE_B[0], a * TILE_A[1] + b * TILE_B[1]);
/** Vizinhos de um tile na grade de tiles (a, b). */
export const tilesVizinhos = (a, b) => [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([x, y]) => [a + x, b + y]);
