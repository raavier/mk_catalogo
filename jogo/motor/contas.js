// Contas do combate e da progressão. Precisam dar o mesmo resultado que calculos.py (ver testes/contas.test.js).
export const BLOQUEIO_FRACO = { physical: [], fire: ['physical', 'fire'], ice: ['physical', 'ice'], cold_fire: ['physical', 'fire', 'ice'], psychic: ['physical', 'fire', 'ice', 'cold_fire'] };
export const LINHAS_FAME = [0, 3, 8, 15, 24, 35, 48, 63, 80, 99, 120, 143];
const LEVEL = { 1: [2, 5, 1], 3: [3, 5, 2], 5: [3, 6, 3], 7: [4, 6, 4], 9: [4, 7, 5], 11: [5, 7, 6] };
const REPUTATION = [null, -5, -3, -2, -1, -1, 0, 0, 0, 1, 1, 2, 2, 3, 5];

export const ataqueFraco = (elemento, res) => elemento === 'cold_fire' ? res.includes('fire') && res.includes('ice') : res.includes(elemento);
const total = (partes, fraco) => {
  let inteiro = 0, meio = 0;
  for (const p of partes) fraco(p.element) ? meio += p.value : inteiro += p.value;
  return inteiro + Math.floor(meio / 2);
};
export function bloquear({ attack, blocks, move_spent = 0 }) {
  const h = attack.abilities ?? [], valor = Math.max(0, attack.value - (h.includes('cumbersome') ? move_spent : 0));
  const needed = valor * (h.includes('swift') ? 2 : 1), t = total(blocks, e => BLOQUEIO_FRACO[attack.element].includes(e));
  return { needed, total: t, blocked: t >= needed };
}
export function atacar({ enemies, attacks, phase = 'attack', site_fortified = false }) {
  const camadas = Math.max(...enemies.map(i => +(i.abilities ?? []).includes('fortified') + +(site_fortified && !(i.abilities ?? []).includes('unfortified'))));
  if (phase === 'ranged') { const pode = [['ranged', 'siege'], ['siege'], []][camadas]; attacks = attacks.filter(a => pode.includes(a.kind ?? 'melee')); }
  const res = enemies.flatMap(i => i.resistances ?? []), frio = enemies.some(i => ataqueFraco('cold_fire', i.resistances ?? []));
  const t = total(attacks, e => e === 'cold_fire' ? frio : res.includes(e)), needed = enemies.reduce((s, i) => s + i.armor, 0);
  return { needed, total: t, defeated: attacks.length > 0 && t >= needed };
}
/** Uma Unit recebe dano: devolve { resultado, resta }. */
export function danoUnit(attack, unit, resta) {
  const h = attack.abilities ?? [];
  if (ataqueFraco(attack.element, unit.resistances ?? []) && (resta -= unit.armor) <= 0) return { resultado: 'unharmed', resta: 0 };
  return { resultado: h.includes('paralyze') ? 'destroyed' : h.includes('poison') ? 'two_wounds' : 'wounded', resta: Math.max(0, resta - unit.armor) };
}
export const danoTotal = a => a.value * ((a.abilities ?? []).includes('brutal') ? 2 : 1);
export function dano({ attack, hero_armor, units = [], hand_limit = 5, wounds_before = 0 }) {
  const h = attack.abilities ?? []; let resta = danoTotal(attack); const saida = [];
  for (const u of h.includes('assassination') ? [] : units) { if (resta <= 0) break; const r = danoUnit(attack, u, resta); saida.push(r.resultado); resta = r.resta; }
  const mao = Math.ceil(Math.max(0, resta) / hero_armor), ko = mao > 0 && wounds_before + mao >= hand_limit;
  return { units: saida, hand_wounds: mao, discard_wounds: h.includes('poison') ? mao : 0, knocked_out: ko, discard_non_wounds: mao > 0 && (h.includes('paralyze') || ko) };
}
export function level({ fame }) {
  const n = LINHAS_FAME.filter(x => fame >= x).length, [armor, hand_limit, command_tokens] = LEVEL[n % 2 ? n : n - 1];
  return { level: n, armor, hand_limit, command_tokens };
}
export function reputation({ position }) {
  const v = REPUTATION[Math.max(-7, Math.min(7, position)) + 7];
  return { can_interact: v !== null, influence: v ?? 0 };
}
export const CONTAS = { block: bloquear, attack: atacar, damage: dano, level, reputation };
