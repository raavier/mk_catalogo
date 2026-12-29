// Aviso de fim: diz se este é o último turno, da Rodada ou da partida, e por quê. Só lê o estado.
import { tx } from '../idioma.js?v=54';

/** O que avisar ao herói `eu`: { nivel: 'ultimo' | 'perto', titulo, porque: [frases] }, ou null. */
export function avisoFim(P, eu) {
  const J = P.J, pd = P.pedido, H = J?.herois?.[eu]; if (!pd || !H || H.fora || !J.round || P.fechando) return null;
  const vez = pd.quem === eu && J.herois[eu] === P.H, acaba = J.round >= J.rounds, fecha = acaba ? [tx('Este é o último Round: com ele, a partida acaba.')] : [];
  if (J.finais) return !J.finais.has(eu) ? null : { nivel: 'ultimo', titulo: vez ? tx('Último turno da partida') : tx('Falta só um turno seu na partida'), porque: [tx('O objetivo foi cumprido. Cada jogador tem um último turno, e a partida acaba.')] };
  if (J.anunciado) {
    const quem = J.anunciado === 'dummy' ? null : J.herois[+J.anunciado.slice(1)], porque = [quem === H ? tx('Você anunciou o fim do Round. Os outros jogam mais um turno cada, e o Round acaba.') : quem ? tx`${quem.nome} anunciou o fim do Round. Os outros jogam mais um turno cada, e o Round acaba.` : tx('O baralho do Dummy acabou, e ele anunciou o fim do Round. Cada jogador tem só mais um turno.'), ...fecha];
    return vez && quem !== H ? { nivel: 'ultimo', titulo: acaba ? tx('Último turno da partida') : tx('Último turno do Round'), porque } : { nivel: 'perto', titulo: tx('Fim do Round anunciado'), porque };
  }
  if (!vez) return null;
  const longa = H.tatica && !H.tatica.virada && H.descarte.length && P.def(H.tatica.key).modes[0].effects[0]?.timing === 'deck_empty', semDeck = !H.deck.length && !longa, semDummy = J.dummy && !J.dummy.deck.length;
  if (semDeck && !H.mao.length) return { nivel: 'ultimo', titulo: acaba && !P.varios ? tx('Último turno da partida') : tx('Seu último turno neste Round'), porque: [tx('Seu Deed deck e sua mão acabaram. Se continuar assim, no próximo turno você só anuncia o fim do Round.'), ...fecha] };
  if (!semDeck && !semDummy) return null;
  return { nivel: 'perto', titulo: semDeck ? tx('Seu Deed deck acabou') : tx('Depois deste, só mais um turno'), porque: [semDeck ? tx('Se terminar este turno sem cartas na mão, ele é o seu último neste Round. Com cartas na mão, no próximo turno você escolhe entre jogar e anunciar o fim do Round.') : null, semDummy ? tx('O baralho do Dummy acabou: na vez dele, ele anuncia o fim do Round. Depois disso, cada jogador tem só mais um turno.') : null, ...fecha].filter(Boolean) };
}

/** Magic Familiars pede mana de cor básica além da Influence. Verdade quando dá para recrutar neste local e só a mana falta. */
export function faltaMana(P) {
  const pd = P.pedido, x = 'magic_familiars'; if (!P.T?.recrutando || P.C || !pd?.opcoes.some(o => o.fim) || !P.J.ofertaUnits.includes(x)) return false;
  const aqui = P.icones(P.J.mapa[P.H.pos]) ?? []; return P.def(x).recruit.sites.some(s => aqui.includes(s)) && !['red', 'blue', 'white', 'green'].some(c => P.podePagar([c]));
}
