// Os dados do jogo ficam no repositório privado; o motor não traz nenhum texto protegido.
import { readFileSync } from 'node:fs';
export const dados = JSON.parse(readFileSync(process.env.MK_DADOS ?? new URL('../../../mk_catalogo_dados/logica.json', import.meta.url), 'utf8'));
export const pecas = JSON.parse(readFileSync(process.env.MK_PECAS ?? new URL('../../../mk_catalogo_dados/pecas.json', import.meta.url), 'utf8'));
const conj = new Map(pecas.map(p => [p.id, p.conjunto]));
for (const c of dados.cartas) c.conjunto = conj.get(c.item) ?? c.conjunto;
