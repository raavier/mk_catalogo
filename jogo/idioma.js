// Idioma do jogo. O texto escrito no código é a chave; o dicionário (idioma_textos.js) traz a frase em português e em inglês.
// Nomes, textos de cartas e frases das regras vêm de idiomas.json, no repositório privado.
// Sem idioma escolhido (nos testes do motor), tudo sai como está escrito no código.
import { TEXTOS } from './idioma_textos.js?v=68';
let atual = null, D = { nomes: {}, textos: {}, frases: {} };
export const faltas = new Set();
export const idioma = () => atual;
export function usaIdioma(x, dados) { atual = x; if (dados) D = dados; }
const lado = l => typeof l === 'string' ? l : l[atual === 'en' ? 1 : 0];
const chaves = new WeakMap(), chave = s => { let k = chaves.get(s); if (k === undefined) chaves.set(s, k = s.reduce((a, x, i) => `${a}{${i - 1}}${x}`)); return k; };
/** tx`Mover para ${x}` ou tx('Fechar'): a frase no idioma atual. */
export function tx(s, ...v) {
  const k = typeof s === 'string' ? s : chave(s); let f = k;
  if (atual) { const d = TEXTOS[k]; if (d) f = lado(d); else faltas.add(k); }
  return v.length ? f.replace(/\{(\d+)\}/g, (_, n) => String(v[n])) : f;
}
/** Tabela de nomes: o valor sai no idioma atual na hora em que é lido. */
export const tabela = o => new Proxy(o, { get: (a, k) => a[k] && typeof a[k] === 'string' ? tx(a[k]) : a[k] });
/** Nome de uma carta, ficha, local…; `padrao` é o nome original, em inglês. */
export function nome(key, padrao) { const n = D.nomes[key]; if (!atual) return padrao; if (atual === 'en') return Array.isArray(n) ? n[1] : padrao; return n ? lado(n) : padrao; }
/** Começo do nome do arquivo da carta impressa no idioma atual; vazio quando só há a original, em inglês. */
export const prefixoImagem = id => atual === 'pt' && D.imagens?.ids.includes(id) ? D.imagens.prefixo : '';
/** O nome impresso na carta, em inglês. */
export const nomeEn = key => Array.isArray(D.nomes[key]) ? D.nomes[key][1] : key;
export const temFrase = f => !!D.frases[f]?.length;
/** Frase das regras (locais, inimigos, cenários). */
export function frase(f) { if (!atual) return f; const d = D.frases[f]; if (d) return lado(d); if (/[A-Za-zÀ-ú]{2}/.test(f)) faltas.add(`frase: ${f}`); return f; }
/** Texto de uma parte de carta: o oficial em inglês ou a tradução revista pelo glossário. */
export const textoCarta = (key, i, m) => atual === 'en' ? m.texto ?? m.texto_pt : D.textos[key]?.[i] ?? m.texto_pt ?? m.texto;
