// Tela do jogo. As regras estão em motor/ e a gravação das partidas em online.js; aqui só se mostra o pedido atual e se devolve a opção escolhida.
import { BASE, RESUMO_BASE } from './motor/base.js?v=69'; import { COMO_DUELO, COM_DUELO } from './motor/duelo.js?v=69';
import { avisoFim, faltaMana } from './motor/aviso.js?v=69'; import { ceu } from './ceu.js?v=69'; import { icone } from './icones.js?v=69';
import { arruma, brilho, fasesDe } from './painel.js?v=69'; import { mao } from './mao.js?v=69'; import { vitrine } from './vitrine.js?v=69';
import { Partida } from './motor/partida.js?v=69';
import { centro, vizinhos, xy } from './motor/mapa.js?v=69'; import { HEROIS, PACOTES, POSSES } from './motor/expansoes.js?v=69'; import { SETAS } from './motor/volkare.js?v=69'; import { LIDERES, TEZLA, VARIANTES } from './motor/tezla.js?v=69'; import { APOC, CABECAS, CAVALEIROS, CONTROLE, LINHAS, QUATRO, RESUMO_FURIA } from './motor/apocalipse.js?v=69'; import { QUESTS, QUESTS_CEN, etapas } from './motor/quests.js?v=69'; import { AUTOR, CARTAS_FAS, EXIGE, FAS, FEITO_POR_FAS, HEROIS_FAS, RESUMO, SEM_DISPUTA } from './motor/fas.js?v=69'; import { GUERRA, NIVEIS_GUERRA } from './motor/quatro.js?v=69'; import { CARTAS_QF, QF, ehQf, textoQf, tipoQf } from './motor/quests_fas.js?v=69';
import { NOVIDADES } from './novidades.js?v=69'; import { ensaia, percorre } from './ensaio.js?v=69'; import { citadas as citadasEm } from './citadas.js?v=69'; import { COR, COR_M, golpe } from './motor/efeitos.js?v=69';
import * as O from './online.js?v=69'; import * as Placar from './placar.js?v=69'; import * as Relato from './relato.js?v=69'; import * as Resumo from './resumo.js?v=69'; import * as Desafio from './desafio.js?v=69'; import * as Conquistas from './conquistas.js?v=69'; import { frase1, lances, palco, retratoDe, RITMOS } from './cena.js?v=69'; import * as Som from './som.js?v=69'; import * as Guia from './guia.js?v=69';
import { faltas, frase, idioma, nome, nomeEn, prefixoImagem, tabela, temFrase, textoCarta, tx, usaIdioma } from './idioma.js?v=69';
/* global blobDe, S, entrar, lerBlob, lerDados, urlImagem */
// Versão das regras. Se uma mudança no motor alterar partidas em andamento: copie motor/ para motores/<versão antiga>/ e some 1 aqui.
const REGRAS = 19, motorDe = async v => !v || [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, REGRAS].includes(v) ? Partida : (await import(`./motores/${v}/partida.js`)).Partida;
const $ = s => document.querySelector(s), SALVO = 'mk_jogo_v1', IDIOMA = 'mk_jogo_idioma';
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e[k] = v : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...f.flat().filter(x => x != null)); return e; };
const troca = (e, ...f) => e.replaceChildren(...f.flat().filter(x => x != null));
const bolas = (l, d, c) => el('span', { class: 'mana', role: 'img', 'aria-label': l.map(x => COR_M[x.cor ?? x] + (x.usado ? tx(' (usado)') : '')).join(', ') || tx('nenhuma') }, l.map(x => el('i', { class: `${x.cor ?? x}${d ? ' d' : ''}${c ? ' c' : ''}${x.usado ? ' x' : ''}` })));
/** As artes de mana vêm das peças originais (repositório privado): cada arquivo tem as seis cores lado a lado. Até chegarem, valem as formas do CSS. */
const artesDeMana = () => Promise.all(['dado', 'cristal', 'ficha'].map(async n => document.documentElement.style.setProperty(`--${n}`, `url(${URL.createObjectURL(await blobDe(`mana1_${n}.webp`))})`))).then(() => document.documentElement.classList.add('arte'), () => {});
const lista = o => Object.entries(o).flatMap(([c, n]) => Array(n).fill(c));
const TERRENO = { plains: '#b9cf7c', hills: '#c79b62', forest: '#4d8450', wasteland: '#a9785a', desert: '#e6cf86', swamp: '#7c8763', lake: '#4d87b8', mountain: '#8a8d96', ocean: '#27435e', city: '#cfcfd6' };
const LOCAL = tabela({ village: 'Village', monastery: 'Monast.', keep: 'Keep', mage_tower: 'Tower', city: 'CITY', crystal_mine: 'Mine', magical_glade: 'Glade', monster_den: 'Den', spawning_grounds: 'Spawn', dungeon: 'Dungeon', tomb: 'Tomb', ancient_ruins: 'Ruins', portal: 'Portal', deep_mine: 'Deep M.', refugee_camp: 'Camp', maze: 'Maze', labyrinth: 'Labyr.', volkares_camp: 'Camp', oasis: 'Oasis', ziggurat: 'Zigg.', pyramid: 'Pyram.', hidden_valley: 'Valley', necropolis: 'Necrop.', graveyard: 'Grave', ruined_city: 'Ruined' });
/** Peças que ficam por cima do espaço, recortadas da ficha ou da carta delas: [folha, x, y, largura, altura]. */
const POR_CIMA = { necropolis: [350, .0857, .085, .169, .267], graveyard: [350, .1, .4245, .142, .1645], hidden_valley: [679, 0, 0, .5, 1] };
const FICHA = { green: '#4f9a4f', red: '#b5402f', gray: '#83868f', violet: '#8356b0', brown: '#8a6238', white: '#e6e6e6', volkare: '#a3202b' };
let dados, pecas, cartas, P;
/** As cartas oficiais, de logica.json, mais as definições do conteúdo feito por fãs. */
const mapaCartas = l => new Map([...l, ...CARTAS_FAS, ...CARTAS_QF].map(x => [x.key, x]));
/** Fichas de inimigo que viraram Units: o motor cria a carta quando alguém recruta uma. */
function sincFichas() { for (const [key, c] of P.C_) if (key.startsWith('ficha:') && !cartas.has(key)) cartas.set(key, { key, get name() { return c.estrutura.name; }, conjunto: c.conjunto, grupo: 'Cartas', modos: [], estrutura: c.estrutura, item: key === 'ficha:anao' ? cartas.get('qf:m12').item : cartas.get(key.slice(6).replace(/:m$/, ''))?.item }); }
/** Marca de tudo que não é oficial. */
const seloFas = autor => el('span', { class: 'fas' }, autor ? tx`Feito por fãs · ${autor}` : tx('Feito por fãs')), ehDeFas = key => cartas.get(key)?.conjunto === FEITO_POR_FAS, avisoFas = c => el('p', {}, seloFas(AUTOR[c]), ' ', tx('Cenário criado pela comunidade: não faz parte do jogo oficial.'));
/** Nome no idioma da tela. */
const nm = key => key === 'quest:goblin' ? tx('Goblin') : nome(key === 'quest:nevoa' ? 'quest:28' : key, cartas.get(key)?.name ?? key);
const peca = key => pecas.get(cartas.get(key)?.item);
// Ficha de cada Skill dentro da folha do herói: [folha, x, y], em fração da imagem.
const ICONE = { dark_paths: [35, 0.037, 0.034], burning_power: [35, 0.037, 0.194], hot_swordsmanship: [35, 0.037, 0.353], dark_negotiation: [35, 0.037, 0.512], dark_fire_magic: [35, 0.037, 0.674], power_of_pain: [35, 0.037, 0.831], invocation: [36, 0.053, 0.034], polarization: [36, 0.053, 0.268], motivation_arythea: [36, 0.053, 0.559], ritual_of_pain: [36, 0.053, 0.781], healing_ritual: [37, 0.05, 0.781], double_time: [56, 0.036, 0.033], night_sharpshooting: [56, 0.036, 0.187], cold_swordsmanship: [56, 0.036, 0.344], shield_mastery: [56, 0.036, 0.503], resistance_break: [56, 0.036, 0.662], i_feel_no_pain: [56, 0.036, 0.823], i_dont_give_a_damn: [57, 0.05, 0.039], who_needs_magic: [57, 0.05, 0.248], motivation_tovak: [57, 0.05, 0.446], mana_overload: [57, 0.05, 0.674], mana_exploit: [58, 0.05, 0.59], forward_march: [42, 0.04, 0.026], day_sharpshooting: [42, 0.04, 0.182], inspiration: [42, 0.04, 0.342], bright_negotiation: [42, 0.04, 0.5], leaves_in_the_wind: [42, 0.04, 0.66], whisper_in_the_treetops: [42, 0.04, 0.82], leadership: [43, 0.047, 0.03], bonds_of_loyalty: [43, 0.047, 0.214], motivation_norowas: [43, 0.047, 0.488], calming_the_weather: [43, 0.047, 0.707], prayer_of_weather: [44, 0.046, 0.712], freezing_power: [52, 0.042, 0.038], potion_making: [52, 0.042, 0.196], white_crystal_craft: [52, 0.042, 0.356], green_crystal_craft: [52, 0.042, 0.515], red_crystal_craft: [52, 0.042, 0.674], glittering_fortune: [52, 0.042, 0.834], flight: [53, 0.047, 0.036], universal_power: [53, 0.047, 0.245], motivation_goldyx: [53, 0.047, 0.455], source_opening: [53, 0.047, 0.669], source_freeze: [54, 0.046, 0.669], spirit_guides: [45, 0.036, 0.034], battle_hardened: [45, 0.036, 0.196], battle_frenzy: [45, 0.036, 0.354], shamanic_ritual: [45, 0.036, 0.514], regenerate_krang: [45, 0.036, 0.673], arcane_disguise: [45, 0.036, 0.833], puppet_master: [46, 0.04, 0.034], master_of_chaos: [46, 0.04, 0.3], curse: [46, 0.04, 0.567], mana_enhancement: [46, 0.04, 0.774], mana_suppression: [47, 0.04, 0.774], blood_for_blood: [60, 0.037, 0.027], rune_of_fission: [60, 0.037, 0.183], mithril_armour: [60, 0.037, 0.364], cheers_for_our_failures: [60, 0.037, 0.537], master_rune: [60, 0.037, 0.747], dwarven_trails: [61, 0.03, 0.025], unyielding_will: [61, 0.03, 0.183], runic_force: [61, 0.03, 0.336], brawn: [61, 0.03, 0.494], death_to_runes: [61, 0.03, 0.65], dwarven_craft: [61, 0.03, 0.805] };
const skillDe = key => ICONE[key] && { id: `skill_${key}`, raiz: ICONE[key][0], f: [ICONE[key][1], ICONE[key][2], .304, .143] };
// Verso das fichas de inimigo, pela cor, e do token de ruína.
const VERSO = { gray: 618, violet: 619, green: 628, white: 617, red: 595, brown: 627, ruina: 672 }, verso = c => pecas.get(VERSO[c]);
/** Imagem de uma chave: carta, ficha, Skill recortada, `verso:<cor>` ou `posse:<id>` (ficha de inimigo possuído). */
/** Os cavaleiros não têm arte nas nossas peças: um disco desenhado aqui, com a cor da cabeça deles no Dragon. */
const COR_CAV = { death: '#2f5fa8', famine: '#e9e4d4', pestilence: '#3f8a4a', war: '#b0382c', oculto: '#4a4038' }, SINAL_CAV = { death: '☠', famine: '⚖', pestilence: '☣', war: '⚔', oculto: '?' };
const discoCav = n => { const c = document.createElement('canvas'), x = c.getContext('2d'), claro = n === 'famine'; c.width = c.height = 256; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fillStyle = COR_CAV[n]; x.fill(); x.lineWidth = 12; x.strokeStyle = '#14100c'; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.stroke(); x.fillStyle = claro ? '#1c1712' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '150px serif'; x.fillText('♞', 128, n === 'oculto' ? 132 : 108); if (n !== 'oculto') { x.font = '64px serif'; x.fillText(SINAL_CAV[n], 128, 204); } return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)))); }, discosCav = {};
/** Marca do local destruído no mapa 3D: também é desenho nosso. */
const discoDestruido = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.fillStyle = '#2b211b'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round'; for (const [l, cor] of [[44, '#120d0a'], [26, '#c9553a']]) { x.lineWidth = l; x.strokeStyle = cor; x.beginPath(); x.moveTo(74, 74); x.lineTo(182, 182); x.moveTo(182, 74); x.lineTo(74, 182); x.stroke(); } return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)))); };
/** Goblins e a névoa das Quests não têm ficha: também são desenhados aqui. */
const discoQuest = (cor, sinal) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fillStyle = cor; x.fill(); x.lineWidth = 12; x.strokeStyle = '#14100c'; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '140px serif'; x.fillText(sinal, 128, 138); return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)))); }, QUEST1 = 945;
/** A imagem da ficha de ruína traz a frente e o verso lado a lado: fica só o hexágono pedido, com os cantos vazios. */
const recorteRuina = (id, lado) => blobDe(`${id}_m.webp`).then(createImageBitmap).then(bm => { const L = bm.width / 2, A = bm.height, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = L; c.height = A; x.beginPath(); for (const [a, b] of [[.5, 0], [1, .25], [1, .75], [.5, 1], [0, .75], [0, .25]]) x.lineTo(a * L, b * A); x.clip(); x.drawImage(bm, -lado * L, 0); bm.close(); return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)))); });
const fichaRuina = (key, id, lado) => { const p = discosCav[key] ??= recorteRuina(id, lado); p.catch(() => { if (discosCav[key] === p) delete discosCav[key]; }); return { pronta: p }; };
const figura = key => key === 'verso:ruina' ? fichaRuina(key, VERSO.ruina, 1) : key.startsWith('ruin:') && cartas.get(key)?.item ? fichaRuina(key, cartas.get(key).item, 0) : key === 'wound' ? pecas.get(194) : key === 'quest:goblin' ? { pronta: discosCav[key] ??= discoQuest('#56713a', '👺') } : key === 'quest:nevoa' ? { pronta: discosCav[key] ??= discoQuest('#5b6675', '≋') } : /^quest:\d+$/.test(key) ? pecas.get(QUEST1 - 1 + +key.slice(6)) : key === 'marca:alvo' ? { pronta: discosCav[key] ??= discoQuest('#8a1c1c', '⌖') } : key === 'marca:destruido' ? { pronta: discosCav[key] ??= discoDestruido() } : key.startsWith('cavaleiro:') ? { pronta: discosCav[key] ??= discoCav(key.slice(10)) } : key.startsWith('cabeca:') ? pecas.get({ control: 700, death: 701, famine: 702, pestilence: 703, war: 704 }[key.slice(7)]) : key.startsWith('lider:') ? pecas.get({ dark_crusader: 442, elementalist: 443 }[key.slice(6)]) : key.startsWith('sobre:') ? (([raiz, ...f]) => ({ id: key.replace(':', '_'), raiz, f }))(POR_CIMA[key.slice(6)]) : key.startsWith('posse:') ? pecas.get(+key.slice(6)) : key.startsWith('verso:') ? verso(key.slice(6)) : skillDe(key) ?? peca(key);
function foto(key, t = 'p', alt) { const e = el('img', { alt: alt ?? (key === 'wound' ? nome('wound', 'Wound') : cartas.has(key) || key.startsWith('quest:') ? nm(key) : '') }), p = figura(key); if (skillDe(key)) e.className = 'skill'; if (t === 'm') e.dataset.peca = key; if (p) urlImagem(p, t).then(u => { e.src = u; }, () => {}); return e; }

/** De que caixa vem um componente, para o rodapé dos detalhes; null quando não se sabe (um verso, por exemplo). */
const CAIXA_DE = { posse: 'Apocalypse Dragon', cabeca: 'Apocalypse Dragon', cavaleiro: 'Apocalypse Dragon', quest: 'Apocalypse Dragon', lider: 'Shades of Tezla' }, NOME_CAIXA = { 'Jogo base': () => tx('Caixa base'), Krang: () => tx('Expansão Krang') };
function caixa(key) {
  const c = key === 'cenario:fury_of_the_dragon' ? 'Apocalypse Dragon' : cartas.get(key)?.conjunto ?? CAIXA_DE[key.split(':')[0]]; if (!c || c === 'Vários conjuntos') return null;
  if (c === FEITO_POR_FAS) { const a = AUTOR[key.replace(/^(cenario|heroi):/, '')]; return a ? tx`Feito por fãs · ${a}` : tx('Feito por fãs'); } return NOME_CAIXA[c]?.() ?? c;
}
const daCaixa = (key, antes = '') => { const c = caixa(key); return c ? el('p', { class: 'caixa' }, antes + c) : null; };
/** Toda imagem de detalhe na janela ganha a origem embaixo, à esquerda. */
function rotula(d) { for (const im of d.querySelectorAll('img[data-peca]')) { const f = im.closest('.foto2') ?? im; if (im.closest('button') || f.nextSibling?.className === 'caixa') continue; const c = daCaixa(im.dataset.peca); if (c) f.after(c); } }
/** O X do canto, no celular: faz o mesmo que o botão de fechar da janela. Onde é preciso decidir (`data-decide`) e não há esse botão, não aparece. */
function poeX(d) { const f = d.querySelector(':scope>.fecha,:scope>.sai'); if (d.querySelector(':scope>.xis') || (!f && d.querySelector('[data-decide]'))) return; d.prepend(el('button', { type: 'button', class: 'xis', 'aria-label': tx('Fechar'), onclick: () => f ? f.click() : d.close() }, icone('xis'))); }
new MutationObserver(() => { rotula($('#dlg')); poeX($('#dlg')); }).observe($('#dlg'), { childList: true });
const tileDe = p => Object.entries(P.J.tiles).find(([ab]) => { const c = centro(...xy(ab)); return c === p || vizinhos(c).includes(p); })?.[1];

// ---------- partida aberta ----------
let ON = null; // { id, d, eu, base, novas }: a partida aberta, a posição de quem usa este aparelho e as respostas já enviadas
const EU = () => P.J.herois[ON.eu], nvDe = h => P.como(h, () => P.nv), minhaVez = () => !!P.pedido && P.pedido.quem === ON.eu && ON.d.estado === 'jogando';
const nomeDe = l => l[0].toUpperCase() + l.slice(1), dono = i => nomeDe(ON.d.jogadores[i].login), CORH = { arythea: '#d5483b', tovak: '#4a8fe0', norowas: '#4fae58', goldyx: '#e0a83a', wolfhawk: '#d9dde4', krang: '#b06a35', braevalar: '#38b3a8', ymirgh: '#b58ad6' }, corH = i => CORH[P.config.herois[i]];
const kPend = id => `mk_jogo_on_${id}`, kVisto = id => `mk_jogo_visto_${id}`, kVistas = id => `mk_jogo_vistas_${id}`;
function resumo(d) { d.respostas = [...P.respostas]; d.config = { ...d.config, ...Relato.marcos(P) }; d.vez = P.pedido ? d.jogadores[P.pedido.quem].login : null; d.resumo = { round: P.J.round, rounds: P.J.rounds, noite: P.J.noite }; if (P.fim) { d.estado = 'fim'; d.fim = P.fim.placar ? { vencedores: P.fim.vencedores.map(i => d.jogadores[i].login), placar: P.fim.placar.map(x => [d.jogadores[x.heroi].login, x.total]) } : { total: P.fim.total, vitoria: P.fim.vitoria }; d.fim.fama = P.J.herois.map(h => h.fame); d.fim.nivel = P.J.herois.map(h => nvDe(h).level); } return d; }
let tEnvia, fila = Promise.resolve(), falhou = false;
const anota = () => localStorage.setItem(kPend(ON.id), JSON.stringify({ base: ON.base, respostas: P.respostas, mandou: ON.mandou, ...Relato.marcos(P) }));
function guarda(ja) { anota(); clearTimeout(tEnvia); tEnvia = setTimeout(envia, minhaVez() && !ja ? 3000 : 0); }
const temPend = () => ON && !O.iguais(ON.base, P.respostas);
/** Manda as jogadas novas. Uma gravação por vez; se falhar, tenta de novo sozinho. */
function envia() {
  clearTimeout(tEnvia); fila = fila.then(async () => {
    const on = ON; if (!temPend()) return; const mando = [...P.respostas], monta = resumo(structuredClone(on.d)); let perdeu = null; situa(tx('Enviando…'));
    const antes = on.mandou; // se a confirmação de um envio se perder, o arquivo pode estar igual a ele
    const v = await O.altera(on.id, d => { if (d.estado === 'encerrada' || O.junta(on.base, mando, d.respostas, antes) === 'delas') { perdeu = d; return null; } on.mandou = mando; if (ON === on) anota(); return { ...monta, jogadores: d.jogadores }; });
    if (ON !== on) return; falhou = false; if (perdeu) { await refaz(perdeu); return aviso(P.varios ? tx('A partida mudou antes de a sua última jogada chegar: outra pessoa jogou ou voltou atrás. Ela está agora como ficou gravada.') : tx('Esta partida andou em outro aparelho, e as jogadas que só estavam aqui foram trocadas pelas de lá.')); }
    on.d = v.d; on.versao = v.versao; on.mexeu = Date.now(); on.base = mando; on.mandou = null; if (!temPend()) localStorage.removeItem(kPend(on.id)); situa(''); registra([v.d]);
  }).catch(e => { console.error(e); falhou = true; situa(tx('Sem enviar: ') + tx(e.message)); clearTimeout(tEnvia); tEnvia = setTimeout(envia, 10000); }); return fila;
}
function situa(t) { const e = $('#sit'); if (e) { e.textContent = t; e.hidden = !t; } }
function aviso(t) { mostra(false, el('p', {}, t)); }
/** Mostra um erro. Se a partida nem abriu, dá para relatar dali mesmo. */
const avisaErro = e => e.retrato ? mostra(false, el('p', {}, tx(e.message)), el('button', { onclick: () => relata(e.retrato) }, tx('Relatar um problema'))) : aviso(tx(e.message));
async function refaz(d) { P = new (await motorDe(d.config.v))(dados, d.config, d.respostas); globalThis.partida = P; ON.d = d; ON.base = [...d.respostas]; ON.mandou = null; localStorage.removeItem(kPend(ON.id)); $('#dlg').close(); pinta(); }
/** Traz o que os outros jogaram. */
async function busca() {
  const on = ON; if (!on || temPend() || document.hidden) return; if (on.versao && await O.versaoDe(on.id) === on.versao) return ON === on ? situa('') : undefined;
  const { d, versao } = await O.le(on.id); if (ON !== on || temPend()) return; situa(''); if (on.versao) on.mexeu = Date.now(); on.versao = versao;
  if (O.iguais(d.respostas, P.respostas) && d.estado === on.d.estado) return; const era = minhaVez(), n = P.log.length;
  if (O.comeca(P.respostas, d.respostas)) return encena(() => { for (const x of d.respostas.slice(P.respostas.length)) joga(x); on.d = d; on.base = [...d.respostas]; on.novas = [...on.novas, ...P.log.slice(n)]; if (!era && minhaVez()) $('#dlg').close(); }, false); else { const menos = O.comeca(d.respostas, P.respostas), autor = P.passos.at(-1)?.quem; await refaz(d); on.novas = menos && autor !== on.eu ? [tx`${dono(autor)} voltou atrás na última jogada`] : []; } if (!era && minhaVez()) $('#dlg').close(); pinta(true);
}
/** Quem jogou antes de mim ainda pode voltar atrás? Então continuo olhando, mesmo na minha vez. */
const aindaVolta = () => P.passos.at(-1)?.quem !== ON.eu && P.podeDesfazer();
let tBusca, esperoGente = false;
/** Procura novidades sozinho. Depois de um erro (sem conexão, limite do dia), espera mais. */
function ronda(ruim = false) { clearTimeout(tBusca); tBusca = setTimeout(async () => { let e1 = false; try { if (ON) { if (ON.d.jogadores.length > 1 && (!minhaVez() || aindaVolta())) await busca(); } else if (!$('#vInicio').hidden && !document.hidden && emLobby) await lobby(true); avisaSemana().catch(e => console.warn('desafio', e.message)); } catch (e) { e1 = true; situa(tx(e.message)); } ronda(e1); }, ruim ? 15000 : ON ? O.intervalo(Date.now() - (ON.mexeu ?? ON.d.ts)) : esperoGente ? 5000 : 15000); }
document.addEventListener('visibilitychange', () => { if (!ON) { if (!document.hidden && emLobby && !$('#vInicio').hidden) lobby(true); return; } if (document.hidden) envia(); else busca().catch(() => {}).then(() => ronda()); });
addEventListener('online', () => ON && envia());

/** O ritmo é de cada aparelho: calmo, normal ou direto (sem animação). */
const ritmo = () => { const r = localStorage.getItem('mk_jogo_ritmo'); return r in RITMOS ? r : 'normal'; };
let Palco = null; const oPalco = () => Palco ??= palco({ foto: k => foto(k), nm, som: Som.toca, ritmo, rodada: viraRodada });
/** Enquanto a Rodada nova espera a animação dela, a tela continua na cor da anterior. */
let segura = false; const cedo = () => P.J.noite ? 'noite' : 'dia';
/** A virada da Rodada: o céu passa por cima do mapa, com o sol e a lua trocando de lugar. */
function viraRodada({ n }) {
  const r = $('#mapaBox').getBoundingClientRect(), c = ceu(), no = el('div', { class: 'virada', style: `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px` }, c, el('p', {}, el('b', {}, tx`Rodada ${n}`), el('span', {}, P.J.noite ? tx('Cai a noite') : tx('O dia amanhece')))); c.onclick = null;
  return { no, comeca: () => { const f = cedo(); setTimeout(() => { if (ON && no.isConnected) Fase.poe(f); }, parado.matches ? 0 : 650); } };
}
/** Faz `f`, que altera a partida, e depois mostra o que mudou para quem usa este aparelho. */
function encena(f, meu = true) {
  Palco?.para(); const a = retratoDe(P, ON.eu), log = P.log.length, tiles = Object.keys(P.J.tiles).length, pos = EU().pos, bloq = (P.C?.inimigos ?? []).flatMap(i => i.ataques.filter(x => x.bloqueado)).length, C = P.C, era = minhaVez(), rects = new Map([...document.querySelectorAll('#mao [data-id]')].map(e => [+e.dataset.id, e.getBoundingClientRect()]));
  f(); if (!ON) return; const autos = (P.autos ?? []).slice(a.autos).filter(x => x.quem === ON.eu), l = lances(a, retratoDe(P, ON.eu), autos); if (meu) { const x = [...autos.map(x => tx`Sem escolha: ${x.texto} → ${x.opcao}`), ...P.log.slice(log), ...l.map(e => frase1(e, nm))]; if (x.length) ON.feito = x; }
  segura = !!RITMOS[ritmo()] && l.some(e => e.t === 'rodada'); pinta(true); segura = false; Som.ambiente(P.C ? 'luta' : P.J.noite ? 'noite' : 'dia'); if (Object.keys(P.J.tiles).length > tiles) Som.toca('tile'); else if (EU().pos !== pos) Som.toca('passo'); if (C && (C.inimigos ?? []).flatMap(i => i.ataques.filter(x => x.bloqueado)).length > bloq) Som.toca('bloqueio'); if (!era && minhaVez() && P.varios) Som.toca('turno'); oPalco().toca(l, rects).catch(e => { console.error(e); Palco.para(); }).finally(() => { if (ON) Fase.poe(cedo()); });
}
// ---------- antes do que não tem volta ----------
/** Avisar em toda jogada sem volta: fica guardado neste aparelho, e começa desligado. O fim do combate pergunta sempre. */
const avisaSemVolta = () => localStorage.getItem('mk_jogo_avisa') === '1', ligaAviso = x => localStorage.setItem('mk_jogo_avisa', x ? '1' : '0');
/** Faz a jogada `vai`; se ela encerra o combate ou a pessoa pediu o aviso, e não há volta, pergunta antes. `ensaio(Q)` é a mesma jogada, na cópia. */
function pergunta(ensaio, o, vai) {
  const d = $('#dlg'), toda = avisaSemVolta(); d.close(); if (!toda && (!P.C || o?.tipo === 'fase')) return vai();
  let r; try { r = ensaia(P, ensaio); } catch { return vai(); } const luta = r.acabaLuta && o?.tipo !== 'fase'; if (!r.semVolta || (!luta && !toda)) return vai();
  const on = ON, n = P.respostas.length; d.classList.remove('largo'); troca(d, el('h2', {}, luta ? tx('Encerrar o combate?') : tx('Esta jogada não tem volta')), o ? el('p', {}, el('b', {}, o.texto)) : null,
    el('p', {}, luta ? tx('Com esta jogada o combate acaba e o jogo segue, revelando algo novo. Depois disso, não dá para voltar.') : tx('Ela revela algo novo. Depois disso, não dá para voltar.')),
    el('button', { class: 'pri', id: 'bSegue', onclick: () => { d.close(); if (ON === on && P.respostas.length === n && minhaVez()) vai(); } }, luta ? tx('Encerrar o combate') : tx('Continuar')), el('button', { id: 'bAinda', onclick: () => d.close() }, tx('Ainda não')),
    el('label', { class: 'guiaOp' }, el('input', { type: 'checkbox', id: 'cAvisa', checked: toda, onchange: e => ligaAviso(e.target.checked) }), el('span', {}, tx('Avisar antes de toda jogada sem volta'), el('small', {}, tx('Dá para mudar no menu da partida (⋯).'))))); d.showModal();
}
function responde(i) { if (!minhaVez()) return; pergunta(Q => Q.responder(i), P.pedido.opcoes[i], () => respondeJa(i)); }
function respondeJa(i) { let ruim = null; encena(() => { try { joga(i); } catch (e) { ruim = e; return; } ON.novas = []; guarda(); }); if (ruim) erro(ruim); }
function erro(e) { console.error(e); Relato.anotaErro(e); const d = $('#dlg'); troca(d, el('h2', {}, tx('O jogo travou nesta jogada')), el('p', {}, tx(e.message)), el('button', { 'data-decide': '1', onclick() { P = new P.constructor(dados, P.config, P.respostas.slice(0, -1)); globalThis.partida = P; guarda(); d.close(); pinta(); } }, tx('Voltar uma jogada')), el('button', { onclick: () => relata() }, tx('Relatar um problema'))); if (!d.open) d.showModal(); }

// ---------- mapa ----------
const R = 30, px = p => { const [q, r] = xy(p); return [R * Math.sqrt(3) * (q + r / 2), R * 1.5 * r]; };
const hexa = (x, y, r = R) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
const sv = (t, a = {}, ...f) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) k.startsWith('on') ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...f); return e; };
// Três jeitos de ver o mapa: desenhado, com as fotos dos tiles ou em 3D. A escolha fica no aparelho.
const MAPAS = ['desenho', 'fotos', '3d'], NOME_MODO = tabela({ desenho: 'desenho', fotos: 'fotos', '3d': '3D' }); let modo = '3d', sem3d = false, M3 = null; const TILE_L = R * 3 * Math.sqrt(3), TILE_A = R * 5, prontas = new Map(), pedidas = new Map();
/** Foto do tile, reduzida para não pesar na memória do celular. */
function fotoTile(key) {
  if (!pedidas.has(key)) { const f = (async () => {
    const bm = await createImageBitmap(await blobDe(`${peca(key).id}_m.webp`)), c = document.createElement('canvas'); c.width = 800; c.height = Math.round(800 * bm.height / bm.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, c.width, c.height); bm.close();
    const u = URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/webp', .9))); prontas.set(key, u); return u; })(); f.catch(() => pedidas.delete(key)); pedidas.set(key, f); }
  return pedidas.get(key);
}
// Câmera: ponto do mapa no centro da tela, zoom e giro (graus).
const cam = { x: 0, y: 0, z: 1, g: 0, t: 52 }, em3d = () => modo === '3d' && !!M3?.pinta;
/** Com o mapa inclinado, a vertical da tela aparece achatada. */
const achata = () => em3d() ? Math.sin(cam.t * Math.PI / 180) : 1; let raiz = null, tilesVistos = 0;
const limita = z => Math.max(.4, Math.min(4, z));
function aplica() {
  if (em3d()) return M3.aponta(cam, R); const m = $('#mapa'); if (!raiz) return; raiz.setAttribute('transform', `translate(${m.clientWidth / 2} ${m.clientHeight / 2}) scale(${cam.z}) rotate(${cam.g}) translate(${-cam.x} ${-cam.y})`);
  for (const e of raiz.querySelectorAll('.reto')) e.setAttribute('transform', `rotate(${-cam.g} ${e.dataset.x} ${e.dataset.y})`); // fichas e textos ficam sempre em pé
}
const giraVetor = (x, y, g) => { const a = g * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
/** Mostra o mapa inteiro no meio da tela; se ele já for grande demais, centraliza no herói. */
function centraliza() {
  const m = $('#mapa'), pts = [...Object.keys(P.J.mapa), ...[...(previaMapa()?.exploras.keys() ?? [])].flatMap(c => [c, ...vizinhos(c)])].map(p => giraVetor(...px(p), cam.g)), X = pts.map(a => a[0]), Y = pts.map(a => a[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const cabe = Math.min(m.clientWidth / (x1 - x0 + R * 2.4), m.clientHeight / ((y1 - y0 + R * 2.6) * achata() + (em3d() ? R : 0))) * (em3d() ? 1.04 : 1); cam.z = Math.max(em3d() ? .6 : .8, Math.min(2.2, cabe));
  [cam.x, cam.y] = cabe >= (em3d() ? .6 : .8) ? giraVetor((x0 + x1) / 2, (y0 + y1) / 2, -cam.g) : px(EU().pos); aplica(); if (em3d() && cabe >= .6) encaixa();
}
/** Na perspectiva, o que está perto parece maior: mede na tela e corrige o zoom e o centro. */
function encaixa() {
  const r = $('#mapa').getBoundingClientRect(), w = r.width, h = r.height; if (!w || !h) return;
  for (let n = 0; n < 4; n++) {
    const l = lido.espacos.map(M3.onde), X = l.map(a => a[0]), Y = l.map(a => a[1]), m = R * cam.z, x0 = Math.min(...X) - m, x1 = Math.max(...X) + m, y0 = Math.min(...Y) - m * 1.3 - 40, y1 = Math.max(...Y) + m * 1.4;
    const [dx, dy] = giraVetor(((x0 + x1) / 2 - r.left - w / 2) / cam.z, ((y0 + y1) / 2 - r.top - h / 2) / cam.z / achata(), -cam.g); cam.x += dx; cam.y += dy; cam.z = Math.max(.5, Math.min(2.2, cam.z * Math.min(w / (x1 - x0), h / (y1 - y0)))); aplica();
  }
}
/** Muda zoom e giro mantendo parado o ponto (sx, sy) da tela, medido a partir do centro. */
function ajusta(z, g, sx = 0, sy = 0) {
  sy /= achata();
  const [ax, ay] = giraVetor(sx / cam.z, sy / cam.z, -cam.g); cam.z = limita(z); cam.g = (g % 360 + 360) % 360; const [bx, by] = giraVetor(sx / cam.z, sy / cam.z, -cam.g); cam.x += ax - bx; cam.y += ay - by; aplica();
}
let camera, andarAberto = false;
function heroiVisivel() { const m = $('#mapa'), [x, y] = px(EU().pos), [a, b] = giraVetor((x - cam.x) * cam.z, (y - cam.y) * cam.z, cam.g); return Math.abs(a) < m.clientWidth / 2 - 30 && Math.abs(b) * achata() < m.clientHeight / 2 - 30; }
{
  const m = $('#mapa'), dedos = new Map(); let andou = 0, ini = null;
  const meio = () => { const r = m.getBoundingClientRect(), l = [...dedos.values()], a = l[0], b = l[1] ?? a; return { x: (a.x + b.x) / 2 - r.left - r.width / 2, y: (a.y + b.y) / 2 - r.top - r.height / 2, d: Math.hypot(a.x - b.x, a.y - b.y), t: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; };
  m.addEventListener('pointerdown', e => { if (!dedos.size) andou = 0; if (dedos.size < 2) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); ini = { ...meio(), g: cam.g, solto: false }; });
  addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return; const a = meio(); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = meio(); andou += Math.hypot(b.x - a.x, b.y - a.y) + Math.abs(b.d - a.d);
    if (andou < 7) return; const [dx, dy] = giraVetor((b.x - a.x) / cam.z, (b.y - a.y) / cam.z / achata(), -cam.g); cam.x -= dx; cam.y -= dy;
    if (dedos.size === 2 && a.d > 0) { const v = ((b.t - ini.t + 540) % 360) - 180; if (!ini.solto && Math.abs(v) > 14) { ini.solto = true; ini.t = b.t; ini.g = cam.g; } ajusta(cam.z * b.d / a.d, ini.solto ? ini.g + (((b.t - ini.t + 540) % 360) - 180) : cam.g, b.x, b.y); } else aplica();
  });
  const solta = e => { if (dedos.delete(e.pointerId) && dedos.size) ini = { ...meio(), g: cam.g, solto: false }; }; addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  m.addEventListener('click', e => { if (andou >= 7) { e.stopPropagation(); e.preventDefault(); } }, true); // arrastar não conta como toque
  m.addEventListener('wheel', e => { e.preventDefault(); const r = m.getBoundingClientRect(); ajusta(cam.z * Math.exp(-e.deltaY * .0015), cam.g, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }, { passive: false });
  m.addEventListener('keydown', e => { const v = { ArrowLeft: [-50, 0], ArrowRight: [50, 0], ArrowUp: [0, -50], ArrowDown: [0, 50] }[e.key]; if (v) { e.preventDefault(); const [a, b] = giraVetor(v[0] / cam.z, v[1] / cam.z, -cam.g); cam.x += a; cam.y += b; aplica(); } });
  $('[data-c=centro]').append(icone('alvo')); $('#cam').onclick = e => camera(e.target.closest('[data-c]')?.dataset.c); camera = c => { if (c === 'mais') ajusta(cam.z * 1.35, cam.g); if (c === 'menos') ajusta(cam.z / 1.35, cam.g); if (c === 'gira') { cam.g = (Math.round(cam.g / 60) * 60 + 60) % 360; centraliza(); } if (c === 'centro') { cam.g = 0; centraliza(); } if (c === 'inclina') { cam.t = { 52: 88, 88: 30 }[cam.t] ?? 52; centraliza(); } };
  m.addEventListener('click', e => { if (em3d() && e.target === M3.tela) { const p = M3.acha(e.clientX, e.clientY); if (p) lido?.toca(p); } });
  new ResizeObserver(aplica).observe(m);
}
const proximo = () => MAPAS[(MAPAS.indexOf(modo) + 1) % MAPAS.length];
const trocaMapa = () => { modo = proximo(); pintaMapa(); if (em3d()) centraliza(); };
/** Toda partida abre em 3D, que só é baixado nessa hora. Se o aparelho não conseguir, ficam as fotos até o app ser reaberto. */
function abre3d() {
  M3 ??= import('./mapa3d.js?v=69').then(m => { M3 = globalThis.mapa3d = m.cria($('#mapa'), { fotoTile, fotoFicha: k => urlImagem(figura(k), 'm'), fotoVerso: async core => URL.createObjectURL(await blobDe(`${core ? 656 : 657}_m.webp`)), terreno: TERRENO, ficha: FICHA }); }).catch(e => { console.error(e); M3 = null; sem3d = true; if (modo !== '3d') return; modo = 'fotos'; if (ON) aviso(tx('Este aparelho não conseguiu abrir o mapa em 3D agora. Voltei para as fotos.')); }).then(() => { if (ON) { pintaMapa(); if (em3d()) centraliza(); } });
}
let lido = null;
/** Volkare, enquanto está no mapa, e os espaços dos tiles que começam virados para baixo (Volkare's Quest). */
const volk = () => P.J.volk && !P.J.volk.derrotado ? P.J.volk : null, virados = () => Object.keys(P.J.virados ?? {}).flatMap(ab => { const c = centro(...xy(ab)); return [c, ...vizinhos(c)]; });
/** Líderes de facção ainda em jogo que já apareceram no mapa. */
const lideres = () => [...Object.values(P.J.tz?.lideres ?? {}).filter(l => l.pos && !l.derrotado), ...doApocalipse()];
/** O Dragon pousado e os cavaleiros no mapa; quem está num tile ainda virado aparece sem nome. */
const doApocalipse = () => { const a = P.J.ap; if (!a) return []; const d = a.dragao, c = P.soltos(); return [...(d?.pos.length && !d.derrotado ? [{ pos: d.pos[0], key: 'cabeca:control', level: P.levelControle() }] : d?.alvo && !d.derrotado ? [{ pos: d.alvo, key: 'marca:alvo', level: '' }] : []), ...c.map(x => ({ pos: x.pos, key: P.J.mapa[x.pos] ? x.key : 'cavaleiro:oculto', level: P.J.mapa[x.pos] ? x.level : '?', dx: (c.filter(y => y.pos === x.pos).indexOf(x) - (c.filter(y => y.pos === x.pos).length - 1) / 2) }))]; };
/** Fichas de Quest no espaço: a Quest e o que está escrito na ficha. */
const marcasQf = p => { const J = P.J, h = J.mapa[p]; return J.qf ? [...(h.qf ?? []).map(i => `★${P.varios ? J.herois[i].nome[0] : ''}`), ...(J.qf.portal === p ? ['⇄'] : []), ...(h.mar ? ['≈'] : [])] : []; };
const marcasQuest = p => (P.J.q?.oferta ?? []).flatMap(Q => Object.entries(Q.m).filter(([, x]) => x === p).map(([i]) => ({ Q, t: i ? `${Q.n}.${i}` : String(Q.n) })));
const ha4 = p => !!P.J.ap && P.cavaleirosEm(p).length > 0;
/** O que cada espaço mostra e o que o toque nele faz: vale igual para os três mapas. */
function leMapa() {
  const J = P.J, ops = new Map(); (minhaVez() ? P.pedido.opcoes : []).forEach((o, i) => { if (o.espaco) (ops.get(o.espaco) ?? ops.set(o.espaco, []).get(o.espaco)).push([o, i]); });
  const alc = previaMapa(), novos = new Map(); for (const [c, x] of alc?.exploras ?? []) for (const p of [c, ...vizinhos(c)]) if (!J.mapa[p] && !(novos.get(p)?.x.custo <= x.custo)) novos.set(p, { c, x });
  const de = p => {
    const o = ops.get(p) ?? ops.get(novos.get(p)?.c) ?? [], lv = alc?.livres.get(p), lt = alc?.lutas.get(p), nv = novos.get(p), direto = ops.has(p);
    const m = nv ? nv.c === p ? tx`Explorar ${nv.x.custo}` : '' : lv ? lv.passagem ? `${lv.custo} ↷` : lv.custo : lt ? `⚔ ${lt.custo}` : '';
    return { o, lv, lt, nv, direto, marca: m !== '' ? String(m) : direto ? o[0][0].tipo === 'explorar' ? tx('Explorar') : (o[0][0].tipo === 'teleporte' ? '✦ ' : '') + String(o[0][0].custo ?? '') : '' };
  };
  // Espaço vazio e alcançável: vai direto. Com algo nele: abre a ficha, com o botão de ir em primeiro lugar.
  const toca = p => { const e = J.mapa[p], { o, lv, lt, nv } = de(p); if (!e && volk()?.pos === p) return mostra(false, ...painelVolkare()); if (o.length === 1 && !(o[0][0].tipo === 'teleporte' && lv) && !lt && volk()?.pos !== p && !ha4(p) && (!e || (!e.local && !e.destruido && !e.inimigos.length))) responde(o[0][1]); else if (e) abreEspaco(p, o); else if (ha4(p) && !nv) mostra(false, el('h2', {}, tx('Cavaleiro ainda não visto')), el('p', {}, tx('Ele aparece quando este tile for revelado.'))); else if (nv) mostra(false, el('h2', {}, tx('Explorar aqui')), botaoIr(alc, nv.c)); };
  return { alc, de, toca, espacos: [...new Set([...Object.keys(J.mapa), ...novos.keys(), ...ops.keys(), ...virados(), ...(volk() ? [volk().pos] : [])])] };
}
// Para o 3D animar: como o mapa estava na última pintura e por onde cada herói passou desde então.
let antes = null, rastro = {}; const parado = matchMedia('(prefers-reduced-motion: reduce)');
/** Fichas invocadas que ainda ameaçam: ficam ao lado de quem as chamou. */
const invocados = () => (P.C?.inimigos ?? []).filter(i => !i.derrotado).flatMap(i => i.ataques.filter(a => a.ficha && !a.bloqueado && !a.fora).map(a => ({ de: i.id, f: a.ficha })));
const retrato = () => ({ invocados: invocados(), fonte: P.J.fonte.map(d => ({ ...d })), rolagens: P.rolagens?.length, tiles: { ...P.J.tiles }, herois: Object.fromEntries([...P.J.herois.map((h, i) => [P.config.herois[i], h.pos]), ...(volk() ? [['volkare', volk().pos]] : [])]), mapa: Object.fromEntries(Object.entries(P.J.mapa).map(([p, h]) => [p, { escudo: !!h.escudo, ruina: h.ruina ? !!h.ruina.visivel : null, inimigos: h.inimigos.map(({ id, key, cor, visivel }) => ({ id, key, cor, visivel: !!visivel })) }])) });
/** O que a tela precisa lembrar do combate para saber, depois da resposta, o que ela fez. */
const cenaLuta = C => ({ C, fase: C.fase, feridas: C.feridas, l: C.inimigos.map(i => ({ i, morto: i.derrotado, at: i.ataques.map(a => [a.bloqueado, a.fora]) })) });
/** Os lances de uma resposta: quem golpeou, bloqueou ou se feriu, para o 3D encenar. */
function lancesDe(o, a, h, maior, el) {
  if (P.C?.duelo || a?.C.duelo) return []; // na luta entre jogadores não há ficha de inimigo para animar
  const l = [], alvo = i => ({ id: i.id, p: i.errante ?? (a?.C ?? P.C).p }); if (a) {
    const caiu = a.l.filter(x => x.i.derrotado && !x.morto).map(x => alvo(x.i)); if (caiu.length) l.push({ t: 'golpe', h, alvos: caiu, kind: o.alvos ? maior?.kind ?? 'melee' : 'siege', el: o.alvos ? maior?.element : 'cold_fire' });
    const recebe = a.fase === 'damage' || (a.fase === 'block' && o.fim), n = a.C.feridas - a.feridas; for (const x of a.l) x.i.ataques.forEach((t, k) => { if (t.bloqueado && !x.at[k]?.[0]) l.push({ t: 'bloqueio', h, alvos: [alvo(x.i)], el }); else if (recebe && t.fora && !x.at[k]?.[1]) l.push({ t: 'dano', h, alvos: [alvo(x.i)], el: t.element }); });
    if (n > 0) { let u = l.findLast(x => x.t === 'dano'); if (!u) l.push(u = { t: 'ferida', h, alvos: [] }); u.n = n; u.texto = `${n} ${nome('wound', 'Wound')}${n > 1 ? 's' : ''}`; }
  }
  if (P.C && P.C !== a?.C) l.push({ t: 'inicio', h, alvos: P.C.inimigos.map(i => ({ id: i.id, p: i.errante ?? P.C.p })) }); return l;
}
/** Responde e anota o caminho dos heróis e os lances do combate. */
function joga(x) {
  const o = P.pedido.opcoes[x], a = P.C && cenaLuta(P.C), h = P.config.herois[P.eu], maior = a && ['ranged', 'attack'].includes(a.fase) ? P.partes?.().sort((p, q) => q.value - p.value)[0] : null, el = P.T?.bloqueio?.at(-1)?.element; P.responder(x); (rastro.lances ??= []).push(...lancesDe(o, a, h, maior, el));
  P.J.herois.forEach((h, i) => { const c = P.config.herois[i], l = rastro[c] ??= []; if (h.pos !== (l.at(-1) ?? antes?.herois[c])) l.push(h.pos); });
}
/** Entrega ao mapa 3D a mesma leitura, já com as cores. */
function pinta3d() {
  const J = P.J, marcas = new Map(); for (const p of lido.espacos) { const d = lido.de(p), novo = !J.mapa[p]; if (novo && !d.direto && !d.nv) continue; if (!novo && !d.direto && !d.lv && !d.lt) continue; const luta = !!d.lt && !d.lv, c = novo ? '#e8c35a' : luta ? '#ff5a4a' : '#5fb4ff'; marcas.set(p, { novo, luta, texto: d.marca, fundo: c, borda: d.direto && !luta && !novo ? '#e0a83a' : c, forte: d.direto }); }
  const herois = J.herois.filter(h => !h.fora).map(h => { const i = J.herois.indexOf(h), juntos = J.herois.filter(o => o.pos === h.pos); return { p: h.pos, key: P.config.herois[i], cor: corH(i), eu: i === ON.eu, lado: juntos.indexOf(h) - (juntos.length - 1) / 2 }; });
  if (volk()) herois.push({ p: volk().pos, key: 'volkare', cor: FICHA.volkare, lado: herois.some(o => o.p === volk().pos) ? 1 : 0, ficha: { key: 'auto:volkare', cor: 'volkare', visivel: true }, texto: String(volk().exercito.length) });
  for (const l of lideres()) herois.push({ p: l.pos, key: l.key, cor: FICHA.red, lado: l.dx ?? 0, centro: true, ficha: { key: l.key, cor: 'red', visivel: true }, texto: String(l.level) });
  const quests = J.q || J.qf || J.ba ? Object.keys(J.mapa).flatMap(p => [...marcasQf(p).map((texto, i) => ({ p, texto, i: i + marcasQuest(p).length, cor: '#5b3a80f0' })), ...marcasQuest(p).map((m, i) => ({ p, texto: `◆ ${m.t}`, i, cor: '#8a6312f0' })), ...(J.mapa[p].retorno ? [{ p, texto: tx('Portal'), i: -1, cor: '#1c2733e0' }] : []), ...(J.mapa[p].novo ? [{ p, texto: LOCAL[J.mapa[p].local], i: -1, cor: '#1c2733e0' }] : [])]) : [];
  M3.pinta({ masmorra: !!P.C?.noturno, quests, vel: RITMOS[ritmo()]?.[3] ?? 1.4, J, marcas, herois, antes: parado.matches ? null : antes, rastro, rolagens: P.rolagens, invocados: invocados(), luta: P.C ? P.C.inimigos.filter(i => !i.derrotado).map(i => i.id) : [], espera: M3.vista() ? 1200 : 5000, corH, corDono: h => corH(h.fichas?.length ? P.lider(h) : h.dono ?? 0) });
}
function enquadra(centra) { const de = em3d() && centra === true && M3.vista(), n = Object.keys(P.J.tiles).length; if (centra === 'tudo' || n !== tilesVistos) { tilesVistos = n; centraliza(); } else if (centra && !heroiVisivel()) [cam.x, cam.y] = px(EU().pos); aplica(); if (de && !parado.matches) M3.chegaDe(de); }
function pintaMapa(centra) { if (modo === '3d' && !M3?.pinta) return desenhaMapa(centra); desenhaMapa(centra); if (modo !== '3d') M3?.esquece?.(); antes = retrato(); rastro = {}; }
function desenhaMapa(centra) {
  const J = P.J; lido = leMapa(); const { alc } = lido, lg = $('#legenda'); lg.hidden = !alc; if (alc) troca(lg, el('i', { class: 'livre' }), tx('chega'), alc.lutas.size ? [el('i', { class: 'perigo' }), tx('luta')] : null, alc.exploras.size ? [el('i', { class: 'novo' }), tx('explora')] : null);
  $('#mapaBox').classList.toggle('m3', modo === '3d' && !!M3?.pinta); $('[data-c=inclina]').hidden = modo !== '3d'; if (modo === '3d') { if (!M3?.pinta) { if (!raiz) troca($('#mapa'), el('p', { class: 'peq carga3d' }, tx('Montando a mesa em 3D…'))); abre3d(); return; } if (M3.tela.parentNode !== $('#mapa')) { troca($('#mapa'), M3.tela); raiz = null; } pinta3d(); enquadra(centra); return; }
  const comFotos = modo === 'fotos', s = sv('svg'), defs = sv('defs'), topo = []; raiz = sv('g'); s.append(defs, raiz);
  defs.append(sv('clipPath', { id: 'hexagono', clipPathUnits: 'objectBoundingBox' }, sv('polygon', { points: '.5,0 1,.25 1,.75 .5,1 0,.75 0,.25' })), sv('clipPath', { id: 'bola', clipPathUnits: 'objectBoundingBox' }, sv('circle', { cx: .5, cy: .5, r: .5 }))); $('#mapa').classList.toggle('fotos', comFotos);
  if (comFotos) {
    for (const p of Object.keys(J.mapa)) raiz.append(sv('polygon', { class: 'h', points: hexa(...px(p)), fill: TERRENO[J.mapa[p].terreno] })); // aparece enquanto a foto não chega
    defs.append(sv('clipPath', { id: 'tile' }, ...['0,0', ...vizinhos('0,0')].map(p => sv('polygon', { points: hexa(...px(p), R + .3) }))));
    for (const [ab, key] of Object.entries(J.tiles)) { const [x, y] = px(centro(...xy(ab))), im = sv('image', { x: -TILE_L / 2, y: -TILE_A / 2, width: TILE_L, height: TILE_A, preserveAspectRatio: 'none', 'clip-path': 'url(#tile)', transform: `translate(${x} ${y}) rotate(${-60 * (J.giro?.[ab] ?? 0)})` }); raiz.append(im); if (prontas.has(key)) im.setAttribute('href', prontas.get(key)); else fotoTile(key).then(u => im.setAttribute('href', u), () => {}); }
  }
  const img = (g, key, a) => { const p = figura(key); if (p) { const i = sv('image', a); g.append(i); urlImagem(p, 'p').then(u => i.setAttribute('href', u), () => {}); } };
  const fundos = new Map(Object.entries(J.virados ?? {}).flatMap(([ab, key]) => { const c = centro(...xy(ab)), f = key.includes('core') ? '#6b5426' : '#55662b'; return [c, ...vizinhos(c)].map(p => [p, f]); }));
  for (const p of lido.espacos) {
    const e = J.mapa[p], [x, y] = px(p), g = sv('g', { class: 'info' }), r = sv('g', { class: 'reto', 'data-x': x, 'data-y': y, 'pointer-events': 'none' });
    if (e) {
      g.append(sv('polygon', comFotos ? { class: 'vazio', points: hexa(x, y) } : { class: 'h', points: hexa(x, y), fill: TERRENO[e.terreno] }));
      if (comFotos && POR_CIMA[e.local]) { const cem = e.local === 'graveyard', w = cem ? R * 1.45 : R * Math.sqrt(3), a = cem ? w : R * 2; img(g, `sobre:${e.local}`, { x: x - w / 2, y: y - a / 2, width: w, height: a, preserveAspectRatio: 'none', 'clip-path': e.local === 'graveyard' ? 'url(#bola)' : 'url(#hexagono)', 'pointer-events': 'none' }); if (cem) g.append(sv('circle', { cx: x, cy: y, r: w / 2, fill: 'none', stroke: '#b58be0', 'stroke-width': 2.5, 'pointer-events': 'none' })); }
      if (comFotos && e.local === 'ruined_city') g.append(sv('polygon', { points: hexa(x, y), fill: '#1b130cb0', 'pointer-events': 'none' }));
      if (comFotos && e.mar) g.append(sv('polygon', { points: hexa(x, y), fill: '#1d6a99d8', 'pointer-events': 'none' }));
      if (comFotos && e.destruido && !e.mar) g.append(sv('polygon', { points: hexa(x, y), fill: '#1b130cb0', 'pointer-events': 'none' })); if (P.dragaoEm?.(p)) g.append(sv('polygon', { points: hexa(x, y), fill: '#7a141499', stroke: '#ff6a4a', 'stroke-width': 1.5, 'pointer-events': 'none' }));
      const nome = e.destruido ? `✖ ${LOCAL[e.destruido]}` : (!comFotos || e.novo || e.local === 'ruined_city') && e.local && LOCAL[e.local] || (e.retorno ? tx('Portal') : ''); if (nome) { const lg = e.destruido ? Math.max(42, nome.length * 5.6) : 42; r.append(sv('rect', { x: x - lg / 2, y: y + 8, width: lg, height: 12, rx: 3, fill: e.cores && !e.destruido ? { red: '#ef9a90', blue: '#a5cdf8', white: '#fff', green: '#a4dba8' }[e.cores[0]] : '#fffc' })); const t = sv('text', { x, y: y + 17 }); t.textContent = nome; r.append(t); }
      if (e.escudo && !e.amiga) r.append(sv('circle', { cx: x + 15, cy: y - 12, r: 6, fill: corH(e.fichas?.length ? P.lider(e) : e.dono ?? 0), stroke: '#000' }));
      [...Object.values(e.marcas ?? {}), ...(e.druidas ?? []), ...(e.amiga ? e.fichas : []), ...(e.perseguido != null ? [e.perseguido] : [])].forEach((i, n) => r.append(sv('circle', { cx: x + 15 - n * 9, cy: y - 12, r: 5, fill: corH(i), stroke: '#000' })));
      if (e.ruina && !e.escudo) img(r, e.ruina.visivel ? e.ruina.key : 'verso:ruina', { x: x - 13, y: y - 17, width: 26, height: 30 });
      e.inimigos.forEach((f, i) => { const X = x - 13 + (i - (e.inimigos.length - 1) / 2) * Math.min(9, 38 / Math.max(1, e.inimigos.length - 1)), Y = y - 20 + (e.lider ? 14 : 0); r.append(sv('circle', { cx: X + 13, cy: Y + 13, r: f.persegue != null ? 14 : 13, fill: FICHA[f.cor], stroke: P.seguidor(e) ? corH(J.qt.donos[P.facDe(e)]) : f.persegue != null ? corH(f.persegue) : f.emboscada ? '#ffb020' : '#000', 'stroke-width': f.persegue != null || f.emboscada || P.seguidor(e) ? 3 : 1 })); img(r, f.visivel ? f.key : `verso:${f.cor}`, { x: X, y: Y, width: 26, height: 26, 'clip-path': 'url(#bola)' }); });
      marcasQf(p).forEach((m, n) => { const w = 9 + m.length * 5, X = x + 16 - n * 15, Y = y + 1, tt = sv('text', { class: 'mq', x: X, y: Y + 3.5 }); tt.textContent = m; r.append(sv('rect', { x: X - w / 2, y: Y - 6, width: w, height: 12, rx: 3, fill: '#5b3a80', stroke: '#d9b8ff', 'stroke-width': 1.2 }), tt); });
      marcasQuest(p).forEach(({ t }, n) => { const w = 9 + t.length * 5, X = x - 16 + n * 14, Y = y + 1 - n * 3, tt = sv('text', { class: 'mq', x: X, y: Y + 3.5 }); tt.textContent = t; r.append(sv('rect', { x: X - w / 2, y: Y - 6, width: w, height: 12, rx: 3, fill: '#8a6312', stroke: '#ffe08a', 'stroke-width': 1.2 }), tt); });
      const t = sv('title'); t.textContent = P.nomeEspaco(p) + e.inimigos.map(f => `; ${f.visivel ? nm(f.key) : tx('inimigo oculto')}`).join(''); g.append(t);
    } else { if (fundos.has(p)) raiz.append(sv('polygon', { points: hexa(x, y), fill: fundos.get(p), 'pointer-events': 'none' })); g.append(sv('polygon', fundos.has(p) && !lido.de(p).nv ? { class: 'vazio', points: hexa(x, y) } : { class: 'novo', points: hexa(x, y, R - 1) })); }
    const { lv, lt, direto, marca } = lido.de(p);
    if (lv || lt) g.append(sv('polygon', { class: `sombra ${lv ? lv.passagem ? 'passa' : 'livre' : 'perigo'}`, points: hexa(x, y, R - 2) }));
    if (direto) { g.classList.add('alvo'); g.append(sv('polygon', { class: lt && !lv ? 'm perigo' : 'm', points: hexa(x, y, R - 3) })); }
    if (marca) { const c = sv('g', { class: 'reto', 'data-x': x, 'data-y': y, 'pointer-events': 'none' }), t = sv('text', { class: 'c', x, y: y + 4 }); t.textContent = marca; c.append(t); topo.push(c); }
    g.onclick = () => lido.toca(p); g.dataset.p = p; g.append(r); raiz.append(g);
  }
  for (const m of J.muros ?? []) { const [[x1, y1], [x2, y2]] = m.split('|').map(px), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = Math.hypot(x2 - x1, y2 - y1), ux = -(y2 - y1) / d * R / 2, uy = (x2 - x1) / d * R / 2, l = { x1: mx - ux, y1: my - uy, x2: mx + ux, y2: my + uy, 'stroke-linecap': 'round', 'pointer-events': 'none' }; raiz.append(sv('line', { ...l, stroke: '#0b0c0f', 'stroke-width': 6.5 }), sv('line', { ...l, stroke: '#d8c9a6', 'stroke-width': 3.5, 'stroke-dasharray': '5 4.5' })); }
  J.herois.map((h, i) => [h, i]).filter(([h]) => !h.fora).sort((a, b) => (a[1] === ON.eu) - (b[1] === ON.eu)).forEach(([h, i]) => { // o seu herói fica por cima; quem divide o espaço fica lado a lado
    const [x, y] = px(h.pos), juntos = J.herois.filter(o => o.pos === h.pos), dx = (juntos.indexOf(h) - (juntos.length - 1) / 2) * 15, g = sv('g', { class: 'reto heroi', 'data-x': x, 'data-y': y, 'pointer-events': 'none' }), t = sv('text', { x: x + dx, y: y + .5 }); t.textContent = h.nome[0]; const fora = sv('g'), cam2 = [antes?.herois[P.config.herois[i]], ...(rastro[P.config.herois[i]] ?? []), h.pos].filter((p, n, l) => p && p !== l[n - 1]); if (cam2.length > 1 && !parado.matches && RITMOS[ritmo()]) fora.animate(cam2.map(p => { const [a, b] = px(p); return { transform: `translate(${a - x}px,${b - y}px)` }; }), { duration: Math.min(2600, 420 * (cam2.length - 1)) / RITMOS[ritmo()][3], easing: 'ease-in-out' });
    g.append(sv('circle', { cx: x + dx, cy: y - 3, r: 9, fill: corH(i), stroke: i === ON.eu ? '#fff' : '#000', 'stroke-width': 2.5 }), t); fora.append(g); raiz.append(fora); });
  for (const l of lideres()) { const [x, y] = px(l.pos), g = sv('g', { class: 'reto volk', 'data-x': x, 'data-y': y, 'pointer-events': 'none' }), t = sv('text', { class: 'c', x: x + 12, y: y - 12 }); if (l.dx) g.setAttribute('transform', `translate(${l.dx * 16} 0)`); t.textContent = l.level; img(g, l.key, { x: x - 14, y: y - 30, width: 28, height: 28, 'clip-path': 'url(#bola)' }); g.append(sv('circle', { cx: x + 12, cy: y - 16, r: 7, fill: '#000c', stroke: '#fff' }), t); raiz.append(g); }
  if (volk()) { const [x, y] = px(volk().pos), g = sv('g', { class: 'reto volk', 'data-x': x, 'data-y': y, 'pointer-events': 'none' }), t = sv('text', { class: 'c', x: x + 13, y: y + 14 }); t.textContent = volk().exercito.length; g.append(sv('circle', { cx: x, cy: y - 2, r: 16, fill: FICHA.volkare, stroke: '#fff', 'stroke-width': 1.5 })); img(g, 'auto:volkare', { x: x - 15, y: y - 17, width: 30, height: 30, 'clip-path': 'url(#bola)' }); g.append(sv('circle', { cx: x + 13, cy: y + 10, r: 7, fill: '#000c', stroke: '#fff' }), t); raiz.append(g); }
  raiz.append(...topo);
  troca($('#mapa'), s); enquadra(centra);
}

// ---------- prévia do movimento ----------
/** O alcance do Move já acumulado, só na janela em que dá para andar. */
const previaMapa = () => { if (!minhaVez() || !P.alcance || !P.pedido.opcoes.some(o => ['nada', 'duelo'].includes(o.a))) return null; const a = P.alcance(); return a.livres.size + a.lutas.size + a.exploras.size ? a : null; };
/** Espaços do caminho mais barato até p, sem contar onde o herói está. */
function trajeto(a, p) { const x = a.lutas.get(p) && !a.livres.has(p) ? a.lutas.get(p) : a.livres.get(p) ?? a.exploras.get(p), l = [p]; for (let q = x.de; q && q !== EU().pos; q = a.livres.get(q).de) l.unshift(q); return l; }
/** Anda passo a passo. Para no caminho se algo novo aparecer, para dar a chance de mudar de ideia. */
function vai(l) { if (!minhaVez()) return; pergunta(Q => percorre(Q, l, i => Q.responder(i)), null, () => vaiJa(l)); }
function vaiJa(l) {
  let parou = false, ruim = null; encena(() => { try { parou = percorre(P, l, joga); } catch (e) { ruim = e; return; } ON.novas = []; guarda(); });
  if (ruim) return erro(ruim); if (parou) aviso(tx`Parei no caminho: ${P.motivo}. Você decide se continua.`);
}
function botaoIr(a, p) {
  const x = a?.livres.get(p) ?? a?.lutas.get(p) ?? a?.exploras.get(p); if (!x) return null; const l = trajeto(a, p), sobra = P.T.move - x.custo;
  const luta = x.assalto && x.rival ? tx`${x.rival} está aí: entrar é atacar, e a luta começa na hora.` : x.assalto ? tx`Assalto: a luta começa ao entrar${x.prov.length ? tx(', e um inimigo do caminho também vem') : ''}.` : x.prov?.length ? tx`Andar até aqui provoca: ${x.prov.map(q => nm(P.J.mapa[q].inimigos[0].key)).join(', ')}.` : null;
  const passos = l.length > 1 ? tx`${l.length} passos: ${l.map(q => P.J.mapa[q] ? nm(`terreno:${P.J.mapa[q].terreno}`) : tx('explorar')).join(' → ')}.` : null;
  return el('div', {}, luta ? el('p', { class: 'errada' }, luta) : x.rival ? el('p', { class: 'errada' }, tx`${x.rival} está aqui. Dá para passar, mas terminar o movimento neste espaço é atacar.`) : null, x.passagem && !x.rival ? el('p', {}, tx`Custa ${x.custo}, mas outro herói está aqui: só dá para passar.`) : el('button', { class: 'pri', id: 'ir', onclick: () => vai(l) }, tx`${a.exploras.get(p) === x ? tx('Explorar') : tx('Ir')} (custa ${x.custo}, ${sobra ? tx`sobra ${sobra}` : tx('não sobra nada')})`), passos ? el('p', { class: 'peq' }, passos) : null);
}

// ---------- idioma ----------
/** Nome no idioma da tela e, em português, o original pequeno embaixo: é o que está impresso na carta. */
const titulo = (key, tag = 'h2') => { const n = nm(key), o = cartas.get(key).name; return el(tag, { class: 'nc' }, n, idioma() === 'pt' && n !== o ? el('small', { lang: 'en' }, o) : null, ehDeFas(key) ? seloFas() : null); };
const botoesIdioma = () => el('div', { class: 'lado idioma', role: 'group', 'aria-label': 'Idioma / Language' }, [['pt', 'Português'], ['en', 'English']].map(([x, n]) => el('button', { type: 'button', lang: x, class: x === idioma() ? 'on' : '', 'aria-pressed': String(x === idioma()), onclick: () => trocaIdioma(x) }, n)));
/** Os textos fixos do index.html: a chave é o próprio texto em português. */
function traduzPagina() {
  document.documentElement.lang = idioma() === 'en' ? 'en' : 'pt-BR'; for (const e of document.querySelectorAll('[data-t]')) { e.dataset.t ||= e.textContent; e.textContent = tx(e.dataset.t); }
  for (const e of document.querySelectorAll('[data-r]')) { e.dataset.r ||= e.getAttribute('aria-label'); e.setAttribute('aria-label', tx(e.dataset.r)); } troca($('#idioma'), botoesIdioma());
}
/** O idioma é de cada aparelho. O texto das jogadas fica pronto na partida montada, então ela é refeita no idioma novo. */
async function trocaIdioma(x) {
  if (x === idioma()) return; localStorage.setItem(IDIOMA, x); usaIdioma(x); traduzPagina(); Conta.pinta(); $('#dlg').close(); if (!S || !cartas) return;
  if (ON) { const n = ON.novas.length; P = new P.constructor(dados, P.config, P.respostas); globalThis.partida = P; ON.novas = n ? P.log.slice(-n) : []; antes = null; rastro = {}; pinta(false); } else await lobby();
}

// ---------- fichas de informação ----------
const ampliavel = (im, c = '') => { const d = el('div', { class: `foto2 ${c}` }, im); d.onclick = () => d.classList.toggle('g'); return d; };
const pagina = id => { const e = el('img', { alt: tx('Página do manual') }); urlImagem({ id }, 'm').then(u => { e.src = u; }, () => { e.alt = tx('A página não carregou'); }); return ampliavel(e); };
const texto = (key, fora = () => false) => { const c = cartas.get(key); return [...(c.modos ?? []).filter(m => !fora(m)).map(m => [m, (m.frases ?? []).filter(f => !/^\d+ jogadores? \((?!solo)/.test(f))]).filter(([, l]) => l.length).flatMap(([m, l]) => [el('h3', {}, frase(m.titulo)), el('ul', {}, l.map(f => el('li', {}, frase(f))))]), ...(c.tabelas ?? []).map(t => [el('h3', {}, frase(t.title)), el('table', {}, el('tr', {}, t.columns.map(x => el('th', {}, frase(x)))), t.rows.map(r => el('tr', {}, r.map(x => el('td', {}, frase(String(x)))))))])]; };
// Tocar fora de uma janela fecha. Só não fecha a do erro, que precisa de uma resposta.
{ const d = $('#dlg'); let fora = false; const naBorda = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); }; d.addEventListener('pointerdown', e => { fora = naBorda(e); }); d.addEventListener('click', e => { if (fora && naBorda(e) && !d.querySelector('[data-decide]')) d.close(); fora = false; }); }
function mostra(largo, ...f) { const d = $('#dlg'); d.classList.toggle('largo', !!largo); troca(d, ...f, el('button', { class: 'fecha', onclick: () => d.close() }, tx('Fechar'))); if (!d.open) d.showModal(); d.scrollTop = 0; }
function fichaInimigo(f, naLuta) {
  if (!f.visivel) return [el('h2', {}, tx('Inimigo oculto')), ampliavel(foto(`verso:${f.cor}`, 'm'), 'ficha'), el('p', {}, tx`Ficha ${{ green: tx('verde (Orc)'), red: tx('vermelha (Draconum)'), gray: tx('cinza (Keep)'), violet: tx('violeta (Mage tower)'), brown: tx('marrom (monstro)'), white: tx('branca (City)') }[f.cor]}. Você só sabe quem é quando ela for revelada.`)];
  if (f.key.startsWith('cabeca:')) return painelCabeca(f.key.slice(7), naLuta); if (f.key.startsWith('cavaleiro:')) return painelCavaleiro(P.J.ap.cavaleiros.find(c => c.key === f.key)); if (f.key.startsWith('lider:')) return painelLider(Object.values(P.J.tz.lideres).find(l => l.key === f.key)); if (f.key === 'auto:volkare') return P.J.volk ? painelVolkare() : [el('h2', {}, nm(f.key)), ampliavel(foto(f.key, 'm'), 'ficha'), ...texto(f.key)]; if (f.key.startsWith('local:')) return [el('h2', {}, naLuta?.nome ?? nm(f.key)), ampliavel(foto(f.key, 'm')), el('p', {}, tx('Se for bloqueada, você passa. Se não, recebe o dano como em combate.')), ...texto(f.key)];
  if (f.key.startsWith('quest:')) return [el('h2', {}, naLuta?.nome ?? nm(f.key)), ampliavel(foto(f.key, 'm'), 'ficha'), el('p', {}, f.key === 'quest:nevoa' ? tx('Se for bloqueada, você passa. Se não, recebe o dano como em combate.') : tx('Armor 1, Ataque 1 e Fame 1.'))];
  const e = cartas.get(f.key).estrutura, posse = POSSES.find(x => x[0] === f.posse), sinal = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '+0', hs = [...Object.keys(e.abilities ?? {}), ...(posse?.[5] ? ['psychic_attack'] : []), ...(e.resistances ?? []).map(r => `${r}_resistance`), ...new Set(e.attacks.map(a => a.summon ? 'summon' : a.element === 'physical' ? null : `${a.element}_attack`).filter(Boolean))];
  return [el('h2', {}, nm(f.key)), naLuta ? el('p', {}, tx`Neste combate: Armor ${naLuta.armor}${P.camadas(naLuta) ? tx(', fortificado') : ''}.`) : null, ...(naLuta ? [contaArmor(naLuta) && `${tx('Armor')}: ${contaArmor(naLuta)}.`, ...naoPegou(naLuta).map(t => t + '.')].filter(Boolean).map(t => el('p', {}, t)) : []), naLuta?.baixo && naLuta.armor !== naLuta.baixo ? el('p', {}, tx`Armor ${naLuta.baixo} se todos os ataques dele forem bloqueados.`) : null, posse ? el('p', {}, tx`Possuído: Armor ${sinal(posse[2])}, primeiro ataque ${sinal(posse[3])}, Fame ${sinal(posse[4])}${posse[5] ? tx`, e mais um Ataque Psíquico ${posse[5]}` : ''}.`) : null, posse ? ampliavel(foto(`posse:${f.posse}`, 'm'), 'ficha') : null, ampliavel(foto(f.key, 'm'), 'ficha'), ...texto(f.key), hs.length ? el('h2', {}, tx('O que cada símbolo faz')) : null, ...hs.filter(h => cartas.has(`habilidade:${h}`)).map(h => [el('h3', {}, nm(`habilidade:${h}`)), el('ul', {}, cartas.get(`habilidade:${h}`).modos.flatMap(m => m.frases).map(x => el('li', {}, frase(x))))])].flat();
}
/** Quanto custa entrar em `p` agora: com os efeitos do turno, se é a sua vez; senão, o custo do terreno nesta Rodada. null: não dá. */
function custoAgora(p) { const h = P.J.mapa[p], J = P.J; if (minhaVez() && P.T && P.H === EU()) return P.custo(p); return h.local === 'city' ? J.cityFechada ? null : 2 : h.custo ?? J.custos[h.terreno]?.[J.noite ? 'night' : 'day'] ?? null; }
/** O caminho mais barato do seu herói até `p`, ou null. Partidas em motores antigos não têm essa conta. */
const rotaAte = p => P.fim || EU().fora || !P.rota ? null : P.rota(p, EU());
/** Que luta esse caminho causa, em palavras. */
function lutaDaRota(r) {
  if (!r?.luta) return r?.rival ? [el('p', { class: 'lutaRota' }, tx`${r.rival} está aqui. Dá para passar, mas terminar o movimento neste espaço é atacar.`)] : []; const nomes = r.prov.map(q => nm(P.J.mapa[q].inimigos[0].key)).join(', ');
  return [el('p', { class: 'lutaRota' }, r.meio ? tx('Só dá para chegar lutando antes, no caminho.') : r.assalto ? r.rival ? tx`${r.rival} está aí: entrar é atacar, e a luta começa na hora.` : tx`Assalto: a luta começa ao entrar${r.prov.length ? tx(', e um inimigo do caminho também vem') : ''}.` : tx`Andar até aqui provoca: ${nomes}.`, r.calma !== null ? ' ' + tx`Sem luta, custa ${r.calma}.` : '')];
}
/** Terreno e custo de movimento, o que mais importa: vêm sempre no alto. Ao lado, quanto o seu herói gasta para chegar, com as espadas se isso causa luta. */
function tituloEspaco(p, r) { const h = P.J.mapa[p], c = custoAgora(p); return el('header', { class: 'terr' }, el('i', { style: `background:${TERRENO[h.terreno] ?? '#888'}` }), el('h2', {}, nm(`terreno:${h.terreno}`)), el('span', { class: `custo${c === null ? ' nao' : ''}` }, icone('bota'), EU().pos === p ? tx('Você está aqui') : c === null ? tx('Não dá para entrar') : tx`Movimento ${c}`), r ? el('span', { class: 'rota', title: tx('Movimento que o seu herói gasta daqui até lá, pelo caminho mais barato') }, icone('rota'), tx`Até aqui: ${r.custo}`, r.luta ? el('b', { class: 'luta', role: 'img', 'aria-label': tx('Causa luta') }, icone('espadas')) : null) : EU().pos !== p && c !== null && P.rota && !P.fim ? el('span', { class: 'rota' }, icone('rota'), tx('Sem caminho')) : null); }
function abreEspaco(p, ops) { mostra(false, ...dentroDoEspaco(p, ops)); }
/** Tudo o que há em um espaço. Com `espia`, sem botões: é a prévia de quem passa o mouse. */
function dentroDoEspaco(p, ops, espia) {
  const h = P.J.mapa[p], r = rotaAte(p), l = [tituloEspaco(p, r)], alc = espia ? null : previaMapa(), direto = ops.some(([o]) => o.tipo === 'mover'); if (alc) { const b = botaoIr(alc, p); if (b && (!direto || alc.livres.has(p) || alc.lutas.has(p))) { l.push(b); ops = ops.filter(([o]) => o.tipo !== 'mover' || (alc.livres.has(p) && alc.livres.get(p).de !== EU().pos)); } } for (const [o, i] of ops) l.push(el('button', { class: 'pri', onclick: () => responde(i) }, o.texto));
  const aqui = P.J.herois.filter(x => x.pos === p && x !== EU()); if (aqui.length) l.push(el('p', {}, tx`Aqui: ${aqui.map(x => `${x.nome} (${dono(P.J.herois.indexOf(x))})`).join(', ')}.`));
  if (volk()?.pos === p) l.push(...painelVolkare());
  if (h.lider && h.guardado) l.push(...painelLider(P.liderDe(h))); if (P.J.ap) l.push(...avisosApoc(p, h)); if (P.J.qt && h.destruido) l.push(el('h2', {}, tx`${P.site(h.destruido)} (destruído)`), el('p', {}, tx('Volkare destruiu esta city: agora é um espaço comum.')));
  for (const f of h.inimigos) { l.push(...fichaInimigo(f)); if (f.emboscada) l.push(el('p', {}, tx`${nm('habilidade:ambush')}: ele ataca quem anda de um espaço a até 2 dele para outro também a até 2.`)); if (f.persegue != null) l.push(el('p', {}, tx`${nm('habilidade:pursuit')}: persegue ${P.J.herois[f.persegue].nome}, 1 espaço por turno.${f.cansado ? tx(' Acabou de lutar: no próximo turno só se levanta.') : ''}`)); }
  for (const { Q, t } of marcasQuest(p)) l.push(el('p', {}, tx`Ficha de Quest ${t}: ${P.nomeQuest(Q.n)}.`), espia ? null : el('button', { onclick: () => abreQuest(Q.n) }, tx('Ver a Quest')));
  if (P.J.qf) { if (h.qf?.length) l.push(el('p', {}, seloFas(), ' ', tx`Já compraram Quest aqui: ${h.qf.map(i => P.J.herois[i].nome).join(', ')}.`)); if (h.qfFora?.length) l.push(el('p', {}, seloFas(), ' ', tx`${nm('qf:c07')}: não interage mais aqui: ${h.qfFora.map(i => P.J.herois[i].nome).join(', ')}.`)); if (P.J.qf.portal === p) l.push(el('p', {}, seloFas(), ' ', tx`${nm('qf:u04')}: este espaço é vizinho do portal inicial.`)); if (h.mar) l.push(el('p', {}, seloFas(), ' ', tx`${nm('qf:u17')}: este tile virou água.`)); }
  if (h.ocupada) l.push(el('p', {}, tx('Mina ocupada: não dá cristais até alguém derrotar todos os inimigos dela.'))); if (h.secreto) l.push(el('p', {}, tx('Entrada secreta, escolhida por quem revelou o tile.'))); if (h.druidas?.length) l.push(el('p', {}, tx`Glade ativada por: ${h.druidas.map(i => P.J.herois[i].nome).join(', ')}.`));
  if (h.saqueada) l.push(el('p', {}, P.J.volk ? tx('Volkare já saqueou esta city: não dá para interagir nela.') : tx('Você saqueou esta city: não dá mais para interagir nela.')));
  if (h.queimada) l.push(el('h2', {}, tx('Village queimado')), el('p', {}, tx('Só restaram ruínas e monstros: não dá para interagir nem recrutar aqui.'))); if (h.buscado && h.local) l.push(el('p', {}, tx('Você já procurou a relíquia aqui.')));
  if (h.local) { const key = { graveyard: 'local:necropolis', ruined_city: 'local:city' }[h.local] ?? `local:${h.local}`; l.push(el('h2', {}, (['graveyard', 'necropolis', 'ruined_city'].includes(h.local) ? P.site(h.local) : nm(key)) + (h.amiga ? tx(' (amiga)') : h.preso === false ? tx(' (libertado)') : h.escudo ? P.varios && h.local !== 'city' && !h.campo ? tx` (de ${P.J.herois[h.dono].nome})` : tx(' (conquistado)') : '')), h.fichas?.length ? el('p', {}, tx`Shields: ${P.J.herois.map((x, i) => [x.nome, h.fichas.filter(y => y === i).length]).filter(x => x[1]).map(x => x.join(' ')).join(', ')}.${h.amiga ? tx(' Ninguém é líder.') : h.escudo ? tx` Líder: ${P.J.herois[P.lider(h)].nome}.` : ''}`) : null, h.cores && ['crystal_mine', 'deep_mine'].includes(h.local) ? el('p', {}, tx`Cristal ${h.cores.map(c => COR_M[c]).join(tx(' ou '))}.`) : null, Object.keys(h.marcas ?? {}).length ? el('p', {}, tx`Conquistados: ${Object.entries(h.marcas).map(([n, i]) => `${['maze', 'labyrinth'].includes(h.local) ? tx`caminho de ${n}` : tx`andar ${n}`} (${P.J.herois[i].nome})`).join(', ')}.`) : null, peca(key) ? ampliavel(foto(key, 'm')) : null);
    l.push(...avisosTezla(h)); if (h.local === 'city') { const c = `city:${h.cores[0]}`; if (P.J.cityFechada) l.push(el('p', {}, tx('Neste cenário ninguém entra na city.'))); else l.push(el('p', {}, h.amiga ? `${nm(c)}.` : tx`${nm(c)}, level ${h.level}.`), ampliavel(foto(c, 'm')), ...texto(c)); }
    if (h.campo) l.push(el('p', {}, tx`Level ${h.level}, com ${h.inimigos.length} tropas de Volkare.`), ...(h.escudo ? [] : [ampliavel(foto('auto:volkare', 'm'), 'ficha')])); if (h.perseguido != null) l.push(el('p', {}, tx`${P.J.herois[h.perseguido].nome} já perseguiu aqui.`));
    if (h.ruina) l.push(...h.ruina.visivel ? [ampliavel(foto(h.ruina.key, 'm'), 'ficha ruina'), ...texto(h.ruina.key)] : [ampliavel(foto('verso:ruina', 'm'), 'ficha ruina'), el('p', {}, tx('O token ainda está virado para baixo.'))]);
    if (h.local !== 'ruined_city') l.push(...texto(key)); }
  if (P.J.muros?.some(m => m.split('|').includes(p))) l.push(el('h2', {}, nm('local:walls')), el('p', {}, tx('Há uma muralha na borda deste espaço.')), ...texto('local:walls'));
  const cs = P.J.custos[h.terreno], regra = cs?.day != null && cs.day === cs.night && custoAgora(p) === cs.day ? [] : texto(`terreno:${h.terreno}`).filter(x => x.tagName !== 'H3'); for (const x of regra) x.classList.add('regraTerr'); l.splice(1, 0, ...(alc?.livres.has(p) || alc?.lutas.has(p) ? [] : lutaDaRota(r)), ...regra); const tl = tileDe(p); if (tl) l.push(daCaixa(tl, `${tx('Peça do mapa')}: `)); return l.filter(Boolean);
}
// Com o mouse parado sobre um espaço, a mesma ficha aparece ao lado, sem clicar. Some ao sair ou arrastar. Se ela não cabe inteira, a roda do mouse rola a ficha; se cabe, aproxima o mapa, como sempre.
{
  const m = $('#mapa'), e = $('#espia'); let em = null, relogio = 0, x = 0, y = 0; const some = () => { clearTimeout(relogio); em = null; e.hidden = true; }; let mostrado = null;
  const mostraEspia = p => {
    if (!ON || !P?.J.mapa[p] || document.querySelector('dialog[open]') || !$('#vitrine').hidden || document.querySelector('#palco:not([hidden])')) return some(); mostrado = p; troca(e, dentroDoEspaco(p, [], true)); e.dataset.mais = tx('Role para ver mais'); e.hidden = false; e.scrollTop = 0; poe(p); };
  const poe = p => {
    e.classList.remove('rola', 'mais'); e.classList.toggle('rola', sobra() > 4); // mede sem o aviso, que também ocupa lugar
    const c = e.parentElement.getBoundingClientRect(), [a, b] = em3d() ? M3.onde(p) : [x, y], w = e.offsetWidth, h = e.offsetHeight, vao = 64;
    e.style.left = `${a - c.left + vao + w < c.width - 8 ? a - c.left + vao : Math.max(8, a - c.left - vao - w)}px`; e.style.top = `${Math.max(8, Math.min(c.height - h - 34, b - c.top - h / 3))}px`; dobra();
  };
  const sobra = () => e.scrollHeight - e.clientHeight, dobra = () => e.classList.toggle('mais', e.classList.contains('rola') && sobra() - e.scrollTop > 4); let zoom = 0;
  m.addEventListener('wheel', v => {
    if (e.hidden || !e.classList.contains('rola') || v.ctrlKey || v.timeStamp - zoom < 350) { zoom = v.timeStamp; some(); return; }
    v.preventDefault(); v.stopImmediatePropagation(); e.scrollTop += v.deltaY * [1, 32, e.clientHeight][v.deltaMode]; dobra();
  }, { capture: true, passive: false });
  m.addEventListener('pointermove', v => {
    if (v.pointerType !== 'mouse') return; if (v.buttons) return some(); x = v.clientX; y = v.clientY; const p = em3d() ? v.target === M3.tela ? M3.acha(x, y) : null : v.target.closest?.('[data-p]')?.dataset.p; if (p === em) return; em = p ?? null; clearTimeout(relogio); if (!p || !P?.J.mapa[p]) { relogio = setTimeout(() => { e.hidden = true; }, 80); return; } relogio = setTimeout(() => mostraEspia(p), e.hidden ? 320 : 110);
  });
  for (const t of ['pointerleave', 'pointerdown']) m.addEventListener(t, some, { passive: true }); addEventListener('keydown', some); new ResizeObserver(() => { if (!e.hidden && P?.J.mapa[mostrado]) poe(mostrado); }).observe(e); // as fotos chegam depois e mudam a altura
}
// Posições medidas na foto do quadro, em % da largura e da altura.
const REP_XY = [[59.5, 6.1], [64, 7.7], [68.5, 9.1], [73.1, 10.5], [77.8, 12.1], [82.3, 14.2], [86.5, 17], [91.1, 22.9], [93.9, 30.8], [95, 36.8], [94.7, 42.5], [93.8, 48.6], [93.3, 54.7], [92.9, 60.7], [92.7, 66.4]], FIM_LINHA = [335, 369, 401, 432, 466, 498, 531, 564, 597, 630], INI_LINHA = [0, 3, 8, 15, 24, 35, 48, 63, 80, 99, 120];
function posFame(f) { f = Math.max(0, Math.min(119, f)); const l = INI_LINHA.findLastIndex(x => x <= f), n = INI_LINHA[l + 1] - INI_LINHA[l]; return [(40 + (FIM_LINHA[l] - 40) * (f - INI_LINHA[l] + .5) / n) / 6.44, (32 + 48.35 * l) / 4.94]; }
/** Até quantas cartas EU compro no fim do turno, e de onde vem o número. O que as cartas deram vale só no turno de quem jogou. */
function limiteDaMao() {
  const H = EU(), base = nvDe(H).hand_limit, daVez = P.H === H, cartas = daVez ? P.T?.maoExtra ?? 0 : 0, total = P.T ? P.como(H, () => P.limiteMao()) - (daVez ? 0 : P.T.maoExtra) : base, gelo = P.J.qf && H.qx.gelo === P.J.round ? -2 : 0;
  return { total, base, cartas, gelo, local: total - base - cartas - gelo };
}
function abreLimite() {
  const H = EU(), r = limiteDaMao(), sinal = n => `${n > 0 ? '+' : ''}${n}`, falta = Math.max(0, r.total - H.mao.length);
  mostra(false, el('h2', {}, tx`Limite da mão: ${r.total}`), el('p', {}, falta ? tx`Você tem ${H.mao.length} na mão. Se o turno acabasse agora, compraria ${falta}.` : tx`Você tem ${H.mao.length} na mão. Se o turno acabasse agora, não compraria nenhuma.`),
    el('table', { class: 'pts' }, [[tx`Level ${nvDe(H).level}`, String(r.base)], ...[[tx('Keep ou city perto de você'), r.local], [tx('Efeitos deste turno'), r.cartas], [tx('Quest desta Rodada'), r.gelo]].filter(x => x[1]).map(([t, n]) => [t, sinal(n)])].map(([t, n]) => el('tr', {}, el('td', {}, t), el('td', {}, n)))),
    el('ul', { class: 'peq' }, [tx('No fim do turno você compra até este limite. Wounds na mão também contam.'), tx('Se já tiver mais cartas do que o limite, você fica com todas, mas não compra.'), tx('O limite aumenta com o Level e ao terminar o turno no seu keep, numa city com escudos seus, ou ao lado deles.')].map(x => el('li', {}, x))));
}
function abreQuadro() {
  const H = EU(), q = el('div', { class: 'quadro' }), im = el('img', { alt: tx('Quadro de Fame e Reputation') }); urlImagem(pecas.get(563), 'm').then(u => { im.src = u; }, () => {}); q.append(im); P.J.herois.forEach((h, i) => { for (const [n, [x, y]] of [[tx('Fame'), posFame(h.fame)], [tx('Reputation'), REP_XY[h.reputation + 7]]]) q.append(el('i', { style: `left:${x + (i - (P.J.herois.length - 1) / 2) * 3.6}%;top:${y}%;background:${corH(i)}cc`, title: `${n}: ${h.nome}` })); });
  const prox = INI_LINHA.find(x => x > H.fame), rep = P.como(EU(), () => P.influenciaReputation()), nv = nvDe(EU()); mostra(true, el('h2', {}, tx('Fame e Reputation')), q,
    el('ul', {}, el('li', {}, tx`Fame ${H.fame}, Level ${nv.level}: Armor ${nv.armor}, Hand limit ${nv.hand_limit}, ${nv.command_tokens} Command token(s).`), prox && prox < 120 ? el('li', {}, tx`Faltam ${prox - H.fame} de Fame para o próximo Level.`) : null, el('li', {}, rep === null ? tx('Reputation no X: você não pode interagir.') : tx`Reputation na posição ${H.reputation > 0 ? '+' : ''}${H.reputation}: Influence ${rep > 0 ? '+' : ''}${rep} ao interagir.`)), P.varios ? el('p', {}, P.J.herois.map((h, i) => tx`${h.nome} (${dono(i)}): Fame ${h.fame}, Reputation ${h.reputation}`).join('. ') + '.') : null, ...texto('regra:progressao'));
}
function abreCenario() { const c = cartas.get(`cenario:${P.config.cenario}`); mostra(true, el('h2', {}, nm(c.key)), P.J.fa ? avisoFas(P.J.fa.cen) : null, el('p', {}, semFim(P.J.rounds) ? tx`Sua partida não tem limite de Rounds. Você está no ${P.J.round}. Tiles virados para baixo: ${Object.keys(P.J.virados ?? {}).length}.` : tx`Sua partida: ${P.J.rounds} Rounds, você está no ${P.J.round}. Tiles ainda no baralho: ${P.J.baralhoTiles.length + Object.keys(P.J.virados ?? {}).length}.`), ...(P.J.ba ? [...painelBase(), el('h3', {}, tx('Como funciona')), el('ul', {}, RESUMO_BASE[P.J.ba.cen]().map(x => el('li', {}, x)))] : []), ...(P.J.ap?.cen === 'fury_of_the_dragon' ? [el('h3', {}, tx('Como funciona')), el('ul', {}, RESUMO_FURIA().map(x => el('li', {}, x)))] : []), ...(P.J.pvp ? [el('h3', {}, tx('Combate entre jogadores')), el('ul', {}, COMO_DUELO().map(x => el('li', {}, x)))] : []), ...(P.J.fa ? [...painelFas(), el('h3', {}, tx('Como funciona')), el('ul', {}, RESUMO[P.J.fa.cen]().map(x => el('li', {}, x)))] : []), ...(P.J.qf ? [el('h3', {}, tx('Quests de fãs'), ' ', seloFas()), el('ul', {}, comoQf().map(x => el('li', {}, x)))] : []), ...(P.J.qt ? [] : texto(c.key)), ...(P.J.volk && !P.J.qt ? texto('auto:volkare') : []), P.config.extras?.length ? el('p', {}, tx`Expansões nesta partida: ${P.config.extras.map(x => NOME_PACOTE[x]()[0]).join(', ')}.`) : null, ...(P.varios ? P.J.coop ? texto('regra:cooperativo') : [] : texto('regra:solo')), P.varios ? el('p', {}, tx('Nesta versão não há combate entre jogadores: você pode passar pelo espaço de outro herói, mas não parar nele.')) : null, el('h3', {}, tx('Manual')), ...(c.paginas ?? []).map(pagina), daCaixa(c.key)); }

// ---------- painéis ----------
const NIVEIS_VOLK = [() => tx('Daring'), () => tx('Heroic'), () => tx('Legendary')], CORRIDAS_VOLK = [() => tx('Fair'), () => tx('Tight'), () => tx('Thrilling')], GLIFO = { E: '→', NE: '↗', NW: '↖', W: '←', SW: '↙', SE: '↘' }, COR_TROPA = tabela({ white: 'branca ×', gray: 'cinza ×', red: 'vermelha ×', green: 'verde ×' });
/** Como está o Volkare: exército, baralho e a última carta. */
function painelVolkare(curto) {
  const V = P.J.volk, n = {}, u = V.descarte.at(-1); for (const f of V.exercito) n[f.cor] = (n[f.cor] ?? 0) + 1;
  return [el(curto ? 'h3' : 'h2', {}, nm('auto:volkare')), curto ? null : ampliavel(foto('auto:volkare', 'm'), 'ficha'), el('p', { class: curto ? 'peq' : '' }, V.derrotado ? tx('Derrotado: o exército dele foi destruído.') : tx`Exército: ${V.exercito.length} tropas (${Object.entries(n).map(([c, x]) => `${COR_TROPA[c]}${x}`).join(', ')}). Baralho dele: ${V.deck.length} cartas${V.deck.length ? '' : tx(', em frenesi')}. ${u ? tx`Última carta: ${P.nm(u.key)}.` : ''}${V.virado ? tx(' Vai perder o próximo turno.') : ''}${V.saques ? tx(' Já saqueou a city.') : ''}${V.fechado ? tx(' O portal está fechado.') : ''}${V.seguidores?.length ? tx` Infiltrados nossos: ${V.seguidores.length}, força ${P.forcaDe(V.seguidores)}.` : ''}${V.tatica ? tx` Tactic: ${nm(V.tatica)}.` : ''}`),
    curto && !V.derrotado ? el('button', { onclick: () => mostra(false, ...painelVolkare()) }, tx('Ver o exército e as regras dele')) : null, ...(curto ? [] : [el('p', {}, tx`No mapa desta tela, sem girar: verde ${GLIFO[SETAS[P.config.cenario].green]}, azul ${GLIFO[SETAS[P.config.cenario].blue]}, branca ${GLIFO[SETAS[P.config.cenario].white]}. A carta do cenário entra girada, por isso as direções escritas nela são outras.`), V.exercito.some(f => f.visivel) ? el('div', { class: 'tira' }, V.exercito.filter(f => f.visivel).map(f => el('figure', {}, foto(f.key), nm(f.key)))) : el('p', {}, tx('As tropas ficam viradas para baixo até a primeira luta.')), ...texto('auto:volkare')])];
}
/** Um líder de facção: level, o que ele tem em cada level e quem já o feriu. */
function painelLider(l, curto) {
  const n = l.level - l.tirados, frase1 = l.derrotado ? tx('Derrotado de vez.') : !l.pos ? tx`Level ${l.level}. Ainda não apareceu no mapa.` : tx`Level ${n}. Cada vez que o seu Ataque alcança a Armor dele, ele perde 1 level e você ganha 3 de Fame.`, feriu = Object.values(l.marcas), quem = P.J.herois.map((h, i) => [h.nome, feriu.filter(x => x === i).length]).filter(x => x[1]);
  if (curto) return [el('h3', {}, P.nm(l.key)), el('p', { class: 'peq' }, frase1), quem.length ? el('p', { class: 'peq' }, tx`Levels tirados: ${quem.map(x => x.join(' ')).join(', ')}.`) : null, el('button', { onclick: () => mostra(false, ...painelLider(l)) }, tx('Ver os levels dele'))];
  const golpes = a => a.map(x => typeof x === 'string' ? tx`invoca ${P.nomePilha(x)}` : golpe('melee', x[1], x[0])).join(', '), linha = k => { const [armor, baixo, res, at, hab] = LIDERES[l.fac][k]; return el('tr', { class: k === n && !l.derrotado ? 'on' : '' }, el('td', {}, String(k)), el('td', {}, baixo ? `${armor} / ${armor - baixo}` : String(armor)), el('td', {}, golpes(at)), el('td', {}, [...res.map(r => `${r}_resistance`), ...hab].map(h => nm(`habilidade:${h}`)).join(', '))); };
  return [el('h2', {}, P.nm(l.key)), ampliavel(foto(l.key, 'm'), 'ficha'), el('p', {}, frase1), quem.length ? el('p', {}, tx`Levels tirados: ${quem.map(x => x.join(' ')).join(', ')}.`) : null, el('p', {}, tx('Ele só pode ser alvo de um Ataque por fase, e o level só baixa no mapa quando o combate acaba. Imunidade Arcana em todos os levels.')), el('table', {}, el('tr', {}, [tx('Level'), tx('Armor'), tx('Attack'), tx('O que tem')].map(x => el('th', {}, x))), ...Array.from({ length: Math.max(1, l.level) }, (_, i) => linha(Math.max(1, l.level) - i))), LIDERES[l.fac][Math.max(1, l.level)][1] ? el('p', { class: 'peq' }, tx('A segunda Armor vale depois que todos os ataques dele são bloqueados.')) : null];
}
// ---------- Quests ----------
const TIPO_Q = n => frase(`quest:tipo:${QUESTS[n].tipo}`), heroiDe = i => P.varios ? `${P.J.herois[i].nome} (${dono(i)})` : P.J.herois[i].nome;
/** Em que pé está uma Quest da oferta. */
const andamento = Q => { const d = QUESTS[Q.n], l = Object.entries(Q.feito); return [Q.dono != null ? tx`Com ${heroiDe(Q.dono)}, etapa ${Q.passo} de ${etapas(Q.n)}` : Q.neutro ? tx`Abandonada na etapa ${Q.passo}: qualquer um pode continuar` : d.tipo === 'C' && Q.passo ? tx`Etapa ${Q.passo} de ${etapas(Q.n)}` : null, ...(d.tipo === 'I' ? l.map(([i, p]) => tx`${heroiDe(+i)}: etapa ${p} de ${etapas(Q.n)}`) : []), Q.maldito != null ? tx`Amaldiçoado: ${heroiDe(Q.maldito)}` : null].filter(Boolean); };
/** A carta grande, o que cada etapa pede, o que está em cima dela e o que dá para fazer agora. */
function abreQuest(n, so = null) {
  const Q = P.J.q.oferta.find(Q => Q.n === n), ops = (minhaVez() ? P.pedido.opcoes : []).map((o, i) => [o, i]).filter(([o, i]) => o.quest === n && (so === null || so === i)), k = `quest:${n}`, meu = Q ? QUESTS[n].tipo === 'I' ? Q.feito[ON.eu] ?? 0 : Q.dono != null && Q.dono !== ON.eu ? null : Q.passo : null, regra = temFrase(`${k}#regra`);
  const o = nome(k, k), en = nomeEn(k); mostra(false, foto(k, 'm'), el('h2', { class: 'nc' }, o, idioma() === 'pt' && en !== o ? el('small', { lang: 'en' }, en) : null), ...ops.map(([o, i]) => el('button', { class: o.a === 'abandona' ? '' : 'pri', onclick: () => responde(i) }, o.texto)), el('p', { class: 'peq' }, [tx`Tipo: ${TIPO_Q(n)}`, ...(Q ? andamento(Q) : [])].join('. ') + '.'), regra ? el('p', {}, frase(`${k}#regra`)) : null,
    ...QUESTS[n].passos.flatMap(s => [el('h3', { class: meu !== null && s.p === meu + 1 ? 'agora' : '' }, nome(`${k}#${s.id}`, s.id), meu !== null && s.p <= meu ? ' ✓' : ''), el('p', { class: 'pt' }, frase(`${k}#${s.id}`))]), n === 15 ? [el('h3', {}, nome(`${k}#2b`, '2b')), el('p', { class: 'pt' }, frase(`${k}#2b`))] : null,
    ...(Q ? [Q.carta ? [el('h3', {}, tx('Embaixo da carta')), el('div', { class: 'tira' }, mini(Q.carta))] : null, Q.inimigos.length ? [el('h3', {}, tx('Inimigos na carta')), el('div', { class: 'tira' }, Q.inimigos.map(f => el('figure', {}, el('button', { style: 'padding:0;width:100%', onclick: () => mostra(false, ...fichaInimigo(f), el('button', { onclick: () => abreQuest(n) }, tx('Voltar'))) }, foto(f.visivel ? f.key : `verso:${f.cor}`)), f.visivel ? nm(f.key) : tx('Inimigo oculto'), f.posse ? el('div', { class: 'peq' }, tx('possuído')) : null)))] : null,
      ...[[Q.mana ? [Q.mana] : [], () => tx('Mana na carta: ')], [Q.cores ?? [], () => tx('Mana na carta: ')], ...Object.entries(Q.manas ?? {}).map(([i, c]) => [[c], () => `${heroiDe(+i)}: `])].filter(x => x[0].length).map(([l, t]) => el('p', {}, t(), bolas(l), ` ${l.map(c => COR_M[c]).join(', ')}`)), ...Object.entries(Q.m).filter(x => x[1]).map(([i, p]) => el('button', { onclick: () => { $('#dlg').close(); [cam.x, cam.y] = px(p); aplica(); } }, tx`Mostrar no mapa a ficha ${i ? `${n}.${i}` : n}`))] : [el('p', { class: 'peq' }, tx('Esta Quest já saiu da oferta.'))]).flat());
}
const REGRAS_QUEST = () => [tx('Cada etapa cumprida (✓) vale 1 ponto de Quest e às vezes um prêmio. No fim da partida cada ponto conta, e quem tiver mais fica com o título Greatest Quester.'), tx('No começo de cada turno entra uma carta nova, até o limite da oferta: 4 com um ou dois heróis, 5 com três, 6 com quatro. No fim do Round saem as duas da direita; mexer em uma Quest a leva para a esquerda.'), tx('Simples: uma etapa só. Pessoal: quem começa fica com ela, e cada um só pode ter uma. Independente: cada herói cumpre as etapas por conta própria. Coletiva: qualquer um cumpre a próxima etapa.'), tx('Falhar, abandonar ou perder uma Quest pessoal no fim do Round custa 1 de Reputation.'), tx('Quando a etapa pede Influence, Ataque, Block ou Heal, o jogo abre uma janela para você juntar o valor com as suas cartas.')];
/** A oferta de Quests, da esquerda para a direita, os seus pontos e as fichas que você guardou. */
function painelQuests() {
  const q = P.J.q, H = EU(), sobra = l => l.cores ? l.cores.map(c => COR_M[c]).join(', ') : l.hab ? nm(`habilidade:${l.hab}`) : l.mana ? tx`mana ×${l.mana}` : l.virado ? tx('usada') : tx('pronta');
  return [el('h3', {}, tx`Quests (seus pontos: ${H.qp})`), q.oferta.length ? el('div', { class: 'tira quests' }, q.oferta.map((Q, i) => { const pode = minhaVez() && P.pedido.opcoes.some(o => o.quest === Q.n && o.a !== 'abandona'); return el('figure', { class: pode ? 'pode' : '' }, el('button', { style: 'padding:0;width:100%', 'data-quest': Q.n, onclick: () => abreQuest(Q.n) }, foto(`quest:${Q.n}`)), P.nomeQuest(Q.n), ...andamento(Q).map(t => el('div', { class: 'peq' }, t)), pode ? el('div', { class: 'peq', style: 'color:var(--a)' }, tx('dá para cumprir agora')) : null, i >= Math.max(0, q.oferta.length - 2) ? el('div', { class: 'peq' }, tx('sai no fim do Round')) : null); })) : el('p', { class: 'peq' }, tx('Nada.')),
    el('button', { onclick: () => mostra(false, el('h2', {}, tx('Como funcionam as Quests')), ...REGRAS_QUEST().map(t => el('p', {}, t))) }, tx('Como funcionam as Quests')), ...(H.lembra?.length ? [el('h3', {}, tx('Fichas de Quest guardadas')), el('div', { class: 'tira' }, H.lembra.map(l => el('figure', {}, el('button', { style: 'padding:0;width:100%', onclick: () => abreQuest(l.n) }, foto(`quest:${l.n}`)), P.nomeQuest(l.n), el('div', { class: 'peq' }, sobra(l)))))] : [])];
}
/** Um tile na posição em que ele entraria no mapa. */
function tileGirado(key, g) { const s = sv('svg', { viewBox: `${-TILE_L / 2 - 2} ${-TILE_L / 2 - 2} ${TILE_L + 4} ${TILE_L + 4}`, class: 'tileg' }), c = sv('clipPath', { id: `tg${g}` }, ...['0,0', ...vizinhos('0,0')].map(p => sv('polygon', { points: hexa(...px(p), R + .3) }))), im = sv('image', { x: -TILE_L / 2, y: -TILE_A / 2, width: TILE_L, height: TILE_A, preserveAspectRatio: 'none', 'clip-path': `url(#tg${g})`, transform: `rotate(${-60 * g})` }); s.append(c, im); fotoTile(key).then(u => im.setAttribute('href', u), () => {}); return s; }
/** O que muda num local por causa dos cenários de Shades of Tezla. */
function avisosTezla(h) {
  const l = [], t = s => l.push(el('p', {}, s)); if (h.amiga) t(tx('City amiga: não tem defensores, e todos podem entrar e interagir.')); if (h.local === 'ruined_city') t(h.guardado ? tx('Entrar aqui começa a luta com o que guarda esta city. Quem vencer acha uma parte da relíquia.') : tx('A parte da relíquia que estava aqui já foi achada.'));
  if (h.preso) t(h.ordem ? tx`Preso: derrote quem guarda este local para libertar. Recompensa: ${[null, [tx('uma Advanced Action')], [tx('uma Spell')], [tx('uma Unit de graça')], [tx('um Artifact')], [tx('um Artifact'), tx('uma Advanced Action')]][h.ordem].join(tx(' e '))}.` : P.J.qt ? tx`Preso: derrote quem guarda este local para libertar. Recompensa: ${cartas.get(h.tile).estrutura.back === 'brown' ? tx('Reputation +2, um Artifact, uma Spell e uma Advanced Action') : h.facQ === 'dark_crusader' ? tx('Reputation +1, uma Spell e 2 cristais à escolha') : tx('Reputation +1 e um Artifact')}.` : tx`Preso: derrote quem guarda este local para libertar. Recompensa: Reputation +1 e ${h.local === 'graveyard' ? tx('uma Spell') : tx('um Artifact')}.`);
  if (h.preso === false && h.ordem) t(h.selado ? tx('Selado.') : tx('Libertado, falta selar: no seu turno, neste espaço, pague 1 mana de qualquer cor.')); if (h.lider && h.guardado) t(tx('Entrar aqui começa a luta com o líder e as fichas dele. Se ela não terminar, você volta ao espaço anterior.'));
  if (P.J.qt) { const fac = h.sede ? h.lider : h.facQ, i = P.J.qt.donos[fac]; if (i !== undefined) t(tx`${P.J.herois[i].nome} comanda esta facção e pode interagir aqui para recrutar seguidores ou comprar uma ficha de facção.`); if (P.seguidor(h)) t(tx`Seguidores (${P.nomeOrdem(h)}). Eles não atrapalham ninguém: passe à vontade. Se Volkare topar com eles, entram no exército dele e o sabotam antes da próxima luta.`); } return l;
}
/** Como vai o objetivo dos cenários de Shades of Tezla. */
function painelTezla() {
  const z = P.J.tz, l = z.cen === 'lost_relic' ? [el('h3', {}, tx('Objetivo')), el('p', { class: 'peq' }, tx`Partes da relíquia: ${z.partes} de ${z.alvo}.`)] : z.cen === 'realm_of_the_dead' ? [el('h3', {}, tx('Objetivo')), el('p', { class: 'peq' }, tx`Graveyards selados: ${z.selados} de ${z.alvo}.`)] : []; return [...l, ...Object.values(z.lideres).flatMap(x => painelLider(x, true))];
}
// ---------- cenários feitos por fãs ----------
const painelQf = () => { const H = EU(), J = P.J, ef = P.efeitosQf(H); return [el('h3', {}, tx`Quests de fãs cumpridas (${H.qf.length})`, ' ', seloFas()), H.qf.length ? el('div', { class: 'tira' }, H.qf.map(mini)) : el('p', { class: 'peq' }, tx('Nenhuma ainda. Compre uma ao interagir em um Village, Monastery ou City.')), ...(ef.length ? [el('h3', {}, tx('Efeitos guardados das Quests')), el('ul', {}, ef.map(e => el('li', { class: 'peq' }, el('b', {}, `${nm(e.key)}: `), e.texto)))] : []), el('p', { class: 'peq' }, tx`Nos baralhos: ${Object.entries(J.qf.baralhos).map(([t, l]) => `${P.nomeDeckQf(t)} ${l.length}`).join(', ')}.`)]; };
const comoQf = () => [tx('Ao interagir em um Village (2), Monastery (3) ou City (5), pague Influence para revelar uma Quest do baralho daquele local. Pode pagar de novo para ver mais uma. Fique com uma ou duas; as outras saem do jogo.'), tx('Você marca o local. Em Villages e Monasteries já marcados por alguém não dá para comprar de novo; em Cities, sempre dá.'), tx('Quem já cumpriu uma Quest do tipo do local também compra dos outros baralhos, pagando a soma dos dois preços, se houver no mapa um local daquele tipo livre. As Únicas pedem uma Quest cumprida de cada tipo.'), tx('A Quest vai para a mão e conta no limite. Imediatas (↓) valem só naquele turno; as outras (⌛) esperam. Quest que falha vai para o descarte e pode voltar.'), tx('De lado, uma Quest vale 1 de Move, Ataque ou Block, sem bônus. Ela nunca serve para pagar o custo de um efeito.'), tx('Cada Quest cumprida dá +1 de Influence ao interagir em locais do mesmo tipo. Ela não vale pontos no fim: as regras dos fãs não dizem quantos.'), tx('Mortos-vivos têm metade de Armor, Attack e Fame, para cima, e nenhuma habilidade nem resistência. Inimigos recrutados viram Units de Level II.')];
const painelBase = () => [el('h3', {}, tx('Objetivo')), ...P.progressoBase().map(x => el('p', { class: 'peq' }, x))];
const painelFas = () => [el('h3', {}, tx('Objetivo'), ' ', seloFas()), ...P.progressoFas().map(x => el('p', { class: 'peq' }, x))];
// ---------- Apocalypse Dragon ----------
const habs = l => l.map(h => nm(`habilidade:${h}`)).join(', ');
/** Uma cabeça do Dragon: o que ela tem em cada level. */
function painelCabeca(n, naLuta) {
  const a = P.J.ap, c = a.cabecas[n], ct = n === 'control', lv = naLuta?.level ?? (ct ? P.levelControle() : c.level), nome1 = naLuta?.nome ?? P.nm(`cabeca:${n}`), golpes = k => { const x = CONTROLE[k - 1]; return typeof x === 'number' ? golpe('melee', 'psychic', x) : Array.isArray(x) ? tx`invoca possuído: ${x.map(y => P.nomePilha(y)).join(tx(' e '))}` : tx`+${x.mais} em cada ataque das outras cabeças`; };
  const linha = k => el('tr', { class: k === lv && !c?.derrotado ? 'on' : '' }, el('td', {}, String(k)), ...(ct ? [el('td', {}, golpes(k))] : (([armor, res, v, e, h]) => [el('td', {}, String(armor)), el('td', {}, v.map(x => golpe('melee', e, x)).join(', ')), el('td', {}, habs([...res.map(r => `${r}_resistance`), ...[].concat(h)]))])(CABECAS[n][k - 1])));
  const marcas = c && P.J.herois.map((h, i) => [h.nome, Object.values(c.marcas).filter(x => x === i).length]).filter(x => x[1]);
  return [el('h2', {}, nome1), ampliavel(foto(`cabeca:${n}`, 'm'), 'ficha'), el('p', {}, c?.derrotado ? tx('Derrotada de vez.') : tx`Level ${lv}.`), marcas?.length ? el('p', {}, tx`Levels tirados: ${marcas.map(x => x.join(' ')).join(', ')}.`) : null, el('p', {}, ct ? tx('Ela nunca pode ser alvo. O level é sempre o da cabeça mais alta, e ela cai junto com a última.') : tx('Cada vez que o seu Ataque alcança a Armor dela, ela perde 1 level e você ganha 1 de Fame. Dá para atingir várias cabeças com o mesmo Ataque, mas cada uma só uma vez por fase. Imunidade Arcana em todos os levels.')),
    el('table', {}, el('tr', {}, (ct ? [tx('Level'), tx('Attack')] : [tx('Level'), tx('Armor'), tx('Attack'), tx('O que tem')]).map(x => el('th', {}, x))), ...Array.from({ length: Math.max(1, lv) }, (_, i) => linha(Math.max(1, lv) - i)))];
}
/** Um cavaleiro: os números do level dele e o que ele procura. */
function painelCavaleiro(c) {
  const d = CAVALEIROS[c.n], [attack, armor, fame] = d.v[c.level - 1]; return [el('h2', {}, P.nm(c.key)), ampliavel(foto(c.key, 'm'), 'ficha'), el('p', {}, tx`Level ${c.level}: ${golpe('melee', d.el, attack)}, Armor ${armor}, Fame ${fame} e 1 ficha do Apocalypse Cult.`), el('p', {}, tx`Tem: ${habs([d.hab, ...d.res.map(r => `${r}_resistance`)])}.`), c.derrotado ? el('p', {}, tx`Derrotado por ${P.J.herois[c.por].nome}.`) : null,
    c.cavalo ? [el('p', {}, tx`Cavalo: ${c.cavalo.visivel || P.J.mapa[c.pos] ? nm(c.cavalo.key) : tx('ainda oculto')}. Ele luta junto e vai embora se o cavaleiro cair.`), P.J.mapa[c.pos] ? ampliavel(foto(c.cavalo.key, 'm'), 'ficha') : null] : null,
    P.J.ap.cen === 'apocalypse_is_here' ? el('p', {}, tx`Procura, nesta ordem: ${d.busca.map(l => l.map(x => P.site(x)).join(', ')).join('; ')}. Já destruiu ${c.destruiu} de 4.`) : null, el('p', {}, tx('Dividir o espaço com ele não obriga a lutar. Lutar é a ação do turno, ou parte de outra luta sua naquele espaço.'))].flat();
}
/** O que um espaço tem por causa destes cenários. */
function avisosApoc(p, h) {
  const l = [], t = (...s) => l.push(el('p', {}, ...s)), a = P.J.ap; for (const c of P.cavaleirosEm(p)) l.push(...painelCavaleiro(c));
  if (P.dragaoEm(p)) { l.push(el('h2', {}, tx('Apocalypse Dragon'))); t(p === a.dragao.forte ? tx('Entrar aqui começa a luta com o Dragon, e por este espaço ele está fortificado.') : tx('Entrar aqui começa a luta com o Dragon.')); t(tx('Não é um espaço seguro: se a luta não terminar, você sai com Wounds.')); l.push(...botoesCabecas()); }
  if (a.dragao?.alvo === p) { l.push(el('h2', {}, tx('O Dragon vai pousar aqui'))); t(tx('No próximo turno dele. Quem estiver neste espaço será atacado.')); } if (h.covil) t(tx('É o covil do Dragon: ele volta para cá de vez em quando. Não conta mais como tomb.'));
  if (h.ritual) t(tx('O ritual começou: quem entrar luta contra todos os cavaleiros que restam, fortificados. Não é um espaço seguro.')); if (h.portal) t(tx('Também é o portal: cabem vários heróis. Quem estiver aqui no fim do terceiro Round sai do jogo.'));
  if (h.destruido) { l.push(el('h2', {}, tx`${P.site(h.destruido)} (destruído)`)); if (a.cen === 'against_the_apocalypse') t(tx`Para restaurar, no seu turno: ${P.pedeConserto(h.destruido)}.`); }
  if (h.local === 'city' && a.cen === 'council_vs_apocalypse' && !h.escudo) { const x = { blue: 'council', red: 'apocalypse' }[h.cores[0]]; t(x ? tx`Aliada de: ${P.nomeLado(x)}. Quem é desse lado entra em paz, até ferir algum defensor.` : tx('Não é aliada de ninguém.')); }
  if (['keep', 'mage_tower'].includes(h.local) && h.escudo && a.cen === 'council_vs_apocalypse' && h.lado !== 'livre') t(tx`Pertence a: ${P.nomeLado(h.lado)}.`); if (h.guarda?.length) { t(tx`City amiga: todos podem entrar e interagir. Os ${h.guarda.length} defensores só servem contra o Dragon, que tira um a cada pouso.`); l.push(...h.guarda.map(f => ampliavel(foto(f.key, 'm'), 'ficha'))); } else if (h.amiga) t(a.cen === 'fury_of_the_dragon' ? tx('City amiga, já sem defensores: se o Dragon pousar aqui outra vez, ela cai.') : tx('City amiga: não tem defensores, e todos podem entrar e interagir.')); return l;
}
const botoesCabecas = () => [el('div', { class: 'lado', style: 'flex-wrap:wrap' }, [...QUATRO, 'control'].map(n => { const c = P.J.ap.cabecas[n]; return el('button', { onclick: () => mostra(false, ...painelCabeca(n)) }, `${P.nm(`cabeca:${n}`)}: ${c?.derrotado ? tx('derrotada') : tx`level ${c ? c.level : P.levelControle()}`}`); }))];
/** Como vai o objetivo dos cenários do Apocalypse Dragon. */
function painelApoc() {
  const J = P.J, a = J.ap, peq = s => el('p', { class: 'peq' }, s), l = [el('h3', {}, tx('Objetivo'))];
  if (a.cen === 'against_the_apocalypse') { const f = P.andaresFeitos(), n = f.reduce((s, x) => s + x.n.length, 0); l.push(peq(tx`Fichas de local destruído: ${P.restosTotal()} de ${a.alvo}. Andares conquistados: ${n}${P.varios ? tx` de ${a.alvo}` : ''}, com pelo menos um em cada Ziggurat e na Pyramid.`), peq(tx`Próximo tile revelado: procura ${LINHAS[a.linha].map(x => P.site(x)).join(tx(' ou '))}.`)); if (P.varios) l.push(peq(J.herois.map(h => `${h.nome} ${h.restos ?? 0}`).join(', '))); }
  if (a.cen === 'council_vs_apocalypse') l.push(peq(tx`Cities conquistadas: ${J.citiesConquistadas} de 2.`), peq(J.herois.map(h => `${h.nome}: ${h.lado ? P.nomeLado(h.lado) : '…'}`).join('. ')));
  if (a.cavaleiros.length) l.push(peq(tx`Cavaleiros derrotados: ${a.cavaleiros.filter(c => c.derrotado).length} de 4.`), el('div', { class: 'lado', style: 'flex-wrap:wrap' }, a.cavaleiros.filter(c => !c.saiu && (c.derrotado || (c.pos && J.mapa[c.pos]))).map(c => el('button', { onclick: () => mostra(false, ...painelCavaleiro(c)) }, `${P.nm(c.key)}: ${c.derrotado ? tx('derrotado') : tx`level ${c.level}`}`))));
  if (a.dragao) l.push(el('h3', {}, tx('Apocalypse Dragon')), peq(a.dragao.derrotado ? tx('Derrotado de vez.') : !a.dragao.pos.length ? a.dragao.alvo ? tx`Voando. Vai pousar em: ${a.dragao.tipo === 'covil' ? tx('covil') : P.nomeEspaco(a.dragao.alvo)}.` : tx('Ainda não apareceu no mapa.') : a.dragao.atacado ? tx('Já foi atacado e não joga mais turnos.') : tx('Pousado no mapa.')), ...botoesCabecas()); return l;
}
const USO = tabela({ per_turn: 'Uma vez por turno', per_round: 'Uma vez por Round', interactive: 'Uma vez por Round, com efeito para todos', permanent: 'Sempre vale', one_time: 'Uma vez na partida' });
/** Nome da parte: nas Spells, cada metade tem o seu. */
const tituloDe = (key, m, i) => { const n = cartas.get(key).estrutura.modes?.[i]?.name; return frase(m.titulo.replace(/: .*/, '')) + (n ? `: ${nome(`${key}#${i}`, n)}` : ''); };
/** O texto completo da carta no idioma da tela, parte por parte. */
function textoCompleto(key) { if (ehQf(key)) return textoDaQf(key); if (key.startsWith('ficha:')) return P.def(key).modes.map(m => el('p', { class: 'pt' }, m.text)); const l = (cartas.get(key)?.modos ?? []).map((m, i) => [m, i]).filter(([m]) => m.texto_pt); return l.flatMap(([m, i]) => [l.length > 1 ? el('h3', {}, tituloDe(key, m, i)) : null, el('p', { class: 'pt' }, textoCarta(key, i, m))]).filter(Boolean); }
/** Escolha de Skill ao subir de Level: um cartão para cada uma, separando as suas das da oferta comum. */
function escolheSkill(opcoes) {
  const cartao = (o, i) => el('article', { class: 'sk' }, foto(o.skill, 'm'), el('div', {}, titulo(o.skill, 'h4'), el('small', {}, [USO[P.def(o.skill).usage], o.v[1] ? tx`Skill de ${P.def(o.skill).hero}` : ''].filter(Boolean).join(' · '))), ...textoCompleto(o.skill), el('button', { class: 'pri', onclick: () => responde(i) }, tx('Escolher esta')));
  const l = opcoes.map((o, i) => [o, i]), suas = l.filter(([o]) => !o.v[1]), comuns = l.filter(([o]) => o.v[1]);
  return [suas.length ? el('h3', {}, tx('Suas Skills novas')) : null, suas.length ? el('p', { class: 'peq' }, tx`Fique com uma${suas.length > 1 ? tx('; a outra vai para a oferta comum') : ''}.${P.J.round ? tx(' Depois você escolhe qualquer Advanced Action da oferta.') : ''}`) : null, ...suas.map(x => cartao(...x)), comuns.length ? el('h3', {}, tx('Da oferta comum')) : null, comuns.length ? el('p', { class: 'peq' }, tx('Se pegar uma daqui, você leva a Advanced Action mais baixa da oferta, sem escolher, e as suas novas vão para a oferta comum.')) : null, ...comuns.map(x => cartao(...x))].filter(Boolean);
}
/** Baralho, descarte e cartas em jogo: quantas são, quantos Wounds há em cada um, e a lista ao tocar. */
const PILHAS = { pBaralho: [() => tx('Baralho'), H => H.deck], pDescarte: [() => tx('Descarte'), H => H.descarte], pJogo: [() => tx('Em jogo'), H => [...H.jogo, ...(H.deLado ?? []), ...(H.guardadas ?? [])]] }, feridasEm = l => l.filter(x => x.key === 'wound').length;
/** Onde está o rosto na arte de cada herói, em % da largura e da altura. */
const ROSTO = { arythea: [60, 19], goldyx: [73, 22], krang: [67, 24], norowas: [69, 26], tovak: [63, 19], wolfhawk: [67, 19], braevalar: [69, 27] }, rosto = h => { const [x, y] = ROSTO[h] ?? [68, 23]; return `--x:${x};--y:${y}`; };
const ICONE_P = { pBaralho: 'baralho', pDescarte: 'descarte', pJogo: 'jogo' };
/** Mesa e Diário abrem como folhas por cima da partida; elas se atualizam sozinhas se algo mudar. */
function folha(id) { const d = $(`#${id}`); if (!d.open) d.showModal(); d.scrollTop = 0; }
for (const d of document.querySelectorAll('.folha')) { d.querySelector('.fecha').onclick = () => d.close(); poeX(d); d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close(); }); }
/** Os gestos da mão. A carta erguida usa a foto grande, para dar para ler; ao voltar, a leve. */
const arrumaMao = mao($('#mao'), { som: () => Som.toca('passa'), grande(b, sim) { const im = b.querySelector('img'), k = b.dataset.carta; b.dataset.g = sim ? '1' : ''; const p = figura(k); if (p) urlImagem(p, sim ? 'm' : 'p').then(u => { if (!!b.dataset.g === sim && im.src !== u) im.src = u; }, () => {}); } });
const Vitrine = vitrine({ trilho: $('#trilho'), painel: $('#vitrine'), folha: $('#mesa>div') });
function pilhas(H) {
  return [...Object.entries(PILHAS).map(([id, [t, f]]) => { const l = f(H), w = feridasEm(l); return el('button', { id, 'aria-label': tx`${t()}: ${l.length} carta(s), ${w} Wound(s)`, class: id === 'pBaralho' && !l.length ? 'acabou' : '', onclick: () => abrePilha(id) }, icone(ICONE_P[id]), el('span', {}, t()), el('b', {}, String(l.length)), w ? el('i', { class: 'fer', title: nome('wound', 'Wound') }, String(w)) : null); })];
}
function abrePilha(id) {
  const [t, f] = PILHAS[id], l = f(EU()), w = feridasEm(l), nm1 = k => k === 'wound' ? nome('wound', 'Wound') : nm(k), junta = new Map(); for (const x of id === 'pBaralho' ? l : [...l].reverse()) junta.set(x.key, (junta.get(x.key) ?? 0) + 1);
  const ks = [...junta.keys()]; if (id === 'pBaralho') ks.sort((a, b) => (a === 'wound') - (b === 'wound') || nm1(a).localeCompare(nm1(b)));
  mostra(false, el('h2', {}, `${t()}: ${l.length}`), el('p', {}, w ? tx`${w} Wound(s) e ${l.length - w} outra(s) carta(s).` : tx('Nenhum Wound.')), el('p', { class: 'peq' }, id === 'pBaralho' ? tx('Em ordem alfabética: a ordem em que vão sair continua em segredo.') : id === 'pDescarte' ? tx('As últimas descartadas vêm primeiro.') : tx('O que você já jogou neste turno. Vai para o descarte no fim dele.')),
    el('div', { class: 'pilha' }, ks.map(k => el('button', { 'aria-label': nm1(k), onclick: () => mostra(false, foto(k, 'm'), ...(k === 'wound' ? [el('h2', {}, nm1(k))] : [titulo(k), ...textoCompleto(k)]), el('button', { onclick: () => abrePilha(id) }, tx('Voltar'))) }, foto(k), junta.get(k) > 1 ? el('b', {}, `×${junta.get(k)}`) : null, el('small', {}, nm1(k))))));
}
/** A figura grande da janela de uma carta. Um Poder com a carta de descrição no idioma atual mostra a faixa dele (ficha, nome e texto); sem ela, só a ficha. */
function fotoCarta(key) {
  const id = `poder_${key}`; if (!prefixoImagem(id)) return foto(key, 'm');
  const e = el('img', { alt: nm(key), class: 'skill faixa' }); e.dataset.peca = key; urlImagem({ id }, 'm').then(u => { e.src = u; }, () => { e.replaceWith(foto(key, 'm')); }); return e;
}
/** O que a Quest de fãs pede, o prêmio, quando ela vale e em que pé está. */
function textoDaQf(key) {
  const [pede, ganha] = textoQf(key), d = QF[key.slice(3)], x = P.J.qf && EU().mao.find(x => x.key === key), l = [el('p', { class: 'peq' }, d.ja ? tx('↓ Imediata: cumpra no mesmo turno em que ela chega à mão, ou ela falha e vai para o descarte.') : tx('⌛ Sem pressa: fica na mão até você cumprir. Fame +3 se cumprir no mesmo local em que comprou.')), el('h3', {}, tx('Pede')), el('p', {}, pede), el('h3', {}, tx('Prêmio')), el('p', {}, ganha)];
  if (!d.ja && !d.solta) l.push(el('p', { class: 'peq' }, tx`Vale em: ${tipoQf(key) === 'unique' ? tx('Village, Monastery ou City') : P.nomeDeckQf(tipoQf(key))}.`)); if (x?.passo) l.push(el('p', { class: 'peq' }, tx('A primeira parte já foi cumprida.'))); if (x?.fica) l.push(el('p', { class: 'peq' }, tx('Começada: não saia daqui durante todo o próximo turno.'))); if (x && !d.ja && x.onde && P.J.mapa[x.onde]) l.push(el('p', { class: 'peq' }, x.onde === EU().pos ? tx('Você está no local em que a comprou.') : tx`Comprada em: ${P.nomeEspaco(x.onde)}.`)); return l;
}
/** De dia, dentro de uma dungeon ou tomb, valem as regras da noite: null quando a mana funciona como no resto do mapa. */
const avisoNoite = () => P.C && !P.C.duelo && P.noite && !P.J.noite && !P.usavel('gold') ? tx('Aqui valem as regras da noite: mana dourada não funciona, e mana preta funciona.') + (P.C.units === 'none' ? ' ' + tx('As Units não lutam.') : '') : null;
function abreCarta(key, ops) {
  const d = $('#dlg'); d.classList.remove('largo'); troca(d, fotoCarta(key), key === 'wound' ? el('h2', {}, nome('wound', 'Wound')) : null, key !== 'wound' && P.def(key).type !== 'skill' ? titulo(key) : null, key !== 'wound' && minhaVez() && P.semEfeito(key) ? el('p', { class: 'errada' }, tx('Nesta luta, o que esta carta faz com um inimigo não funciona: todos resistem à cor dela ou têm Arcane Immunity.')) : null, key !== 'wound' && P.def(key).type !== 'skill' && minhaVez() && avisoNoite() ? el('p', { class: 'peq' }, `🌙 ${avisoNoite()}`) : null, ...(key !== 'wound' && minhaVez() && P.resistem(key).length ? [el('p', { class: 'errada' }, tx`Não pega em: ${P.resistem(key).map(([n, por]) => `${n} (${por})`).join(', ')}.`)] : []), ...(key !== 'wound' && minhaVez() && P.pedido.opcoes.some(o => ['carta', 'lado'].includes(o.tipo)) ? P.semMana(key).map(a => el('p', { class: 'errada' }, `${a.nome}: ${a.texto}`)) : []), ...ops.map(([o]) => { const a = o.modo && P.semDestino(key, o.modo); return a ? el('p', { class: 'errada' }, `${o.texto}: ${a}`) : null; }), ...ops.map(([o, i]) => el('button', { class: o.tipo === 'lado' ? '' : 'pri', onclick: () => responde(i) }, o.tipo === 'lado' ? o.texto.replace(/^.*: /, tx('De lado: ')) : o.texto, o.detalhe ? el('small', { style: o.tipo === 'lado' ? '' : 'color:inherit' }, o.detalhe) : null)),
    ops.length || P.def(key).type === 'skill' ? null : el('p', { class: 'peq' }, tx('Não dá para jogar esta carta agora.')), ...(P.def(key).type === 'skill' ? [titulo(key), el('p', { class: 'peq' }, USO[P.def(key).usage] ?? '')] : []), ...(ops.length && !ehQf(key) && textoCompleto(key).length ? [el('details', {}, el('summary', {}, tx('Texto completo')), ...textoCompleto(key))] : textoCompleto(key)), el('button', { class: 'sai', onclick: () => d.close() }, tx('Fechar'))); d.showModal();
}
/** Barra de quanto já foi acumulado contra o que é preciso. */
function barra(nome, r) {
  const ok = r.total >= r.needed && (r.defeated ?? r.blocked ?? true), pct = r.needed ? Math.min(100, 100 * r.total / r.needed) : 100;
  return el('div', { class: `quanto ${r.impossivel ? 'nada' : ok ? 'ok' : r.total ? 'meio' : 'nada'}` }, el('div', { class: 'tr' }, el('i', { style: `width:${r.impossivel ? 0 : pct}%` })), el('span', {}, r.impossivel ? tx`${nome}: só na fase de Attack` : tx`${nome} ${r.total} de ${r.needed}${ok ? ' ✓' : tx`, falta ${r.needed - r.total}`}`), r.metade ? el('small', {}, tx('parte vale metade')) : null, r.fora && !r.impossivel ? el('small', {}, tx('Ranged não conta: fortificado')) : null);
}
/** Luta entre jogadores: a fase, o golpe da vez e as Units do outro. */
function painelDuelo(C) {
  const D = C.duelo, g = D.golpe, minha = minhaVez(), l = [el('b', {}, D.corpo ? tx('Corpo a corpo') : tx('Ranged/Siege')), el('div', {}, tx`${D.A.H.nome} atacou ${D.D.H.nome}`)];
  if (g) { const r = P.contaDuelo(g); l.push(el('div', {}, tx`Golpe: ${P.fraseGolpe(P.golpeVivo(g)) || 0}`)); if (minha && C.fase === 'block') l.push(barra(tx('Block'), { total: r.tira, needed: r.ataque, metade: r.meio })); }
  else if (minha && C.fase !== 'damage') l.push(el('div', {}, tx`Golpe montado: ${P.partesDuelo().reduce((n, p) => n + p.value, 0)}`)); if (minha && C.fase !== 'block' && !D.corpo && P.muroDuelo()) l.push(el('small', {}, tx('Local fortificado: só vale Siege')));
  const L = [C.lado, C.lado.outro].find(x => x.H === EU()) ?? C.lado, O = L.outro; return [el('div', { class: 'juntos duelo' }, l), el('div', { class: 'ini', role: 'button', tabindex: 0, onclick: () => mostra(false, el('h2', {}, tx('Combate entre jogadores')), el('ul', {}, COMO_DUELO().map(x => el('li', {}, x)))) }, foto(`heroi:${P.config.herois[P.J.herois.indexOf(O.H)]}`), el('b', {}, O.H.nome), el('div', {}, tx`Armor ${nvDe(O.H).armor}`), el('div', { class: 'peq' }, tx`${O.H.mao.length} cartas na mão`), el('div', { class: 'peq' }, tx('Toque para ver as regras'))),
    ...L.C.inimigos.map(i => el('div', { class: `ini${i.derrotado ? ' morto' : ''}`, role: 'button', tabindex: 0, onclick: () => abreCarta(i.key, []) }, foto(i.key), el('b', {}, i.nome), el('div', {}, i.derrotado ? tx('ferida') : tx`Armor ${i.armor}`), i.derrotado ? null : el('div', { class: 'peq' }, i.unidade.gasta ? tx('Spent') : tx('Ready')), i.res.length ? el('div', { class: 'peq' }, i.res.map(x => nm(`habilidade:${x}_resistance`)).join(', ')) : null))];
}
/** O total contra todos os inimigos, acima deles: no Ataque, a barra de todos juntos; no Bloqueio, a soma do que cada ataque pede. */
function totalDaLuta(pv) {
  if (pv.tipo === 'ataque') return [barra(tx('Todos juntos'), pv.todos)];
  return [el('p', {}, tx('Para bloquear todos: '), el('b', {}, tx`${pv.todos.partes.length} bloqueios separados`), ' ', el('span', {}, `(${pv.todos.partes.join(' + ')} = ${pv.todos.needed})`)), el('small', {}, tx('O que sobra em um não passa para o outro.'))];
}
/** De onde vem a Armor de um inimigo que mudou na luta: `5 da ficha, +1 Cidade, −1 Demolição`. E que efeitos não pegaram nele. */
const contaArmor = i => { const c = P.contaArmor?.(i); return c && [tx`${c.ficha} da ficha`, ...c.partes.map(([de, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${de}`)].join(', '); }, naoPegou = i => (i.resistiu ?? []).map(([de, por]) => tx`${de} não pega: ${por}`);
function cartaoInimigo(i, pv) {
  const al = (pv?.alvos ?? []).filter(x => x.id === i.id), ok = al.some(x => x.defeated || (x.blocked && x.total)), ops = P.pedido && minhaVez() ? P.pedido.opcoes.map((o, n) => [o, n]).filter(([o]) => o.alvos?.includes(i.id)) : [];
  return el('div', { class: `ini${i.derrotado ? ' morto' : ''}${ok ? ' pronto' : ''}`, role: 'button', tabindex: 0, onclick: () => mostra(false, ...ops.map(([o, n]) => el('button', { class: 'pri', onclick: () => responde(n) }, o.texto)), ...fichaInimigo({ key: i.key, visivel: true, posse: i.f?.posse }, i)) }, foto(i.key), el('div', {}, el('b', {}, i.nome), i.f?.posse ? el('div', { class: 'posse' }, foto(`posse:${i.f.posse}`), tx('possuído')) : null, i.armadilha ? null : (i.chefe || i.intocavel) && !i.derrotado ? el('div', {}, tx('não pode ser alvo')) : el('div', { class: !i.derrotado && i.ataques.length > 1 ? 'inteira' : '' }, i.derrotado ? tx('derrotado') : (i.lider ? tx`Level ${i.lider.level - i.lider.tirados} · ` : '') + tx`Armor ${i.armor}${P.camadas(i) ? tx(' · fortificado') : ''}`),
    i.derrotado ? null : [contaArmor(i), ...(i.resistiu ?? []).map(([de]) => tx`${de} não pega`)].filter(Boolean).map(t => el('div', { class: 'peq conta' }, t)),
    i.derrotado || i.armadilha || !(i.hab.length + i.res.length) ? null : el('div', { class: 'peq' }, [...i.res.map(x => `${x}_resistance`), ...i.hab].map(x => nm(`habilidade:${x}`)).join(', ')),
    i.derrotado ? null : i.ataques.map(a => { const b = pv?.tipo === 'bloqueio' && al.find(x => x.ataque === a); return el('div', { class: 'atq' }, a.invoca ? tx('vai invocar') : `${a.nome ? a.nome + ': ' : ''}${golpe('melee', a.element, a.value)}${a.bloqueado ? tx(' ✓ bloqueado') : a.fora ? tx(' (resolvido)') : ''}`, b ? barra(tx('Block'), b) : null, b && !b.blocked ? el('small', {}, tx`Se passar: até ${b.wounds} Wound${b.wounds > 1 ? 's' : ''}${b.hab.includes('poison') ? tx(' e mais no descarte') : ''}`) : null); }),
    pv?.tipo === 'ataque' && al.length ? barra(P.C.fase === 'ranged' ? tx('Ranged/Siege') : tx('Attack'), al[0]) : null));
}
const mini = key => el('figure', {}, el('button', { style: 'padding:0;width:100%', onclick: () => abreCarta(key, []) }, foto(key)), nm(key));
/** Faixa no topo, sempre à vista, quando o Round ou a partida está acabando. */
// ---------- de onde vem cada habilidade ----------
/** Oferta em fila (Ações Avançadas e Feitiços): a nova entra pela esquerda, e a última da direita sai no fim da Rodada. O nome dela vem no alto porque, no celular, a carta pode estar fora da tela. */
function filaOferta(l, spell) {
  if (!l.length) return [el('p', { class: 'peq' }, tx('Nada.'))]; const J = P.J, ult = J.round >= J.rounds || J.finais, x = l.at(-1);
  const depois = !J.dummy ? '' : spell ? tx`e dá 1 cristal ao Dummy: ${COR_M[cartas.get(x).estrutura.color[0]]}` : tx('e vai para o baralho do Dummy');
  return [el('p', { class: 'fila' }, ult ? tx('Último Round: nenhuma sai sozinha.') : [el('b', {}, tx`Próxima a sair: ${nm(x)}`), el('br'), `${tx('Sai no fim do Round')}${depois ? ` ${depois}` : ''}. ${tx('As novas entram pela esquerda.')}`]),
    el('div', { class: 'tira' }, l.map((y, i) => { const f = mini(y); if (!ult && i === l.length - 1) { f.className = 'proxima'; f.append(el('span', { class: 'selo' }, tx('Próxima a sair'))); } return f; }))];
}
/** Peças que podem ser citadas pelo nome agora: as dos jogadores e as das ofertas. Os inimigos da luta já têm a ficha deles logo acima. */
function citaveis() {
  const J = P.J, l = J.herois.flatMap(h => [...h.skills, ...h.units.flatMap(u => [u, u.banner, u.comando]), h.tatica, ...(h === EU() ? [...h.mao, ...h.jogo, ...(h.deLado ?? []), ...(h.guardadas ?? [])] : [])]).filter(Boolean).map(x => x.key);
  return [...new Set([...l, ...J.skillsComuns, ...J.ofertaUnits, ...J.ofertaAcoes, ...J.ofertaSpells])].filter(k => k !== 'wound' && cartas.has(k) && figura(k));
}
/** Quais peças o texto cita. Os nomes de inimigos ficam de fora: eles não são cartas a ler ali. */
const citadas = (t, ks) => citadasEm(t, ks.flatMap(k => [[nm(k), k], ...(P.def(k)?.modes ?? []).map((m, i) => m.name ? [P.nm(k, i), k] : null).filter(Boolean)]), [...cartas.keys()].filter(k => k.startsWith('inimigo:') && !ks.includes(k)).map(k => nm(k)));
/** A peça inteira, com o texto completo: o que a habilidade faz de verdade. */
function veOrigem(key) {
  const d = P.def(key); mostra(false, fotoCarta(key), titulo(key), d.type === 'skill' && USO[d.usage] ? el('p', { class: 'peq' }, USO[d.usage]) : null, ...textoCompleto(key));
}
const verOrigem = (key, nomeada) => el('button', { class: `vem${nomeada ? ' nomeada' : ''}`, 'aria-label': tx`Ler: ${nm(key)}`, onclick: () => veOrigem(key) }, foto(key, 'p', ''), nomeada ? el('span', {}, nm(key), el('small', {}, tx('Tocar para ler'))) : null);
/** Põe ao lado do botão a figura da peça de onde a jogada vem. */
function comOrigem(b, o, ks, ja) {
  const k = [o.skill, o.unit, o.tatica, o.ficha, ...citadas(o.texto, ks)].find(k => typeof k === 'string' && k !== 'wound' && cartas.has(k) && figura(k));
  return k && !ja.includes(k) ? el('div', { class: 'comvem' }, b, verOrigem(k)) : b;
}
function faixaFim() {
  const a = ON.d.estado === 'jogando' ? avisoFim(P, ON.eu) : null; if (!a) return null;
  return el('button', { id: 'faixaFim', class: a.nivel, onclick: () => mostra(false, el('h2', {}, a.titulo), a.porque.map(x => el('p', {}, x))) }, a.titulo);
}
/** A escolha é só de Táticas? No celular elas viram botões baixos, para o mapa continuar à vista; o toque abre a carta inteira. */
const soTaticas = pd => pd.opcoes.length > 0 && pd.opcoes.every(o => o.carta && P.def(o.carta)?.type === 'tactic');
/** No celular, o painel pode subir por cima do mapa. Quando sobe, "Ver o mapa" aparece junto do Voltar; recolhido, "Voltar às opções" abre de novo. A próxima jogada já vem com ele aberto. */
const recolhe = r => { $('#baixo').classList.toggle('recolhe', r); $('#baixo').scrollTop = 0; olhaMapa(); };
function olhaMapa() { const m = $('#mapaBox').getBoundingClientRect(), b = $('#baixo').getBoundingClientRect(), fechado = $('#baixo').classList.contains('recolhe'); $('#vJogo').classList.toggle('cobre', !fechado && b.left < m.right - 2 && m.bottom - b.top > m.height * .08); }
$('#bVeMapa').onclick = () => recolhe(true); $('#bAbre').onclick = () => recolhe(false);
{ const o = new ResizeObserver(olhaMapa); o.observe($('#baixo')); o.observe($('#mapaBox')); }
function pinta(centra) {
  sincFichas(); vigia(); if (!segura) Fase.poe(cedo()); Fase.masmorra(!!P.C?.noturno); const J = P.J, H = EU(), nv = nvDe(EU()), D = J.dummy, pd = P.pedido, minha = minhaVez(); document.title = minha && P.varios ? tx('● Sua vez') : tx('Jogo'); localStorage.setItem(kVisto(ON.id), P.log.length); localStorage.setItem(kVistas(ON.id), P.respostas.length);
  const st = (i, t, v) => el('span', { title: t, 'aria-label': `${t}: ${v}` }, icone(i), String(v)), sinal = n => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0', lim = J.round ? limiteDaMao().total : 0;
  troca($('#topo'), el('button', { id: 'bQuadro', class: 'abre', title: tx('Abrir o quadro de Fama e Reputação'), 'aria-label': tx`Fame ${H.fame} · Rep. ${sinal(H.reputation)} · Level ${nv.level}`, onclick: abreQuadro }, el('span', { class: 'medalhao2' }, el('span', { style: rosto(P.config.herois[ON.eu]) }, foto(`heroi:${P.config.herois[ON.eu]}`, 'p', '')), el('b', { title: tx('Level') }, String(nv.level))), st('fama', tx('Fame'), H.fame), st('bandeira', tx('Reputation'), sinal(H.reputation)), st('escudo', tx('Armor'), nv.armor), el('span', { class: 'extenso rot' }, tx('Quadro'))), J.round ? el('button', { id: 'bMao', class: `abre${H.mao.length > lim ? ' cheia' : ''}`, title: tx('Limite da mão'), 'aria-label': tx`Mão ${H.mao.length}/${lim}`, onclick: abreLimite }, icone('mao'), `${H.mao.length}/${lim}`) : null,
    el('button', { id: 'bCenario', class: 'abre', title: tx('Ver o objetivo e as regras do cenário'), onclick: abreCenario }, J.round ? [el('span', { class: 'extenso' }, `${tx('Rodada')} `), semFim(J.rounds) ? String(J.round) : `${J.round}/${J.rounds}`] : tx('Preparação'), icone(P.C?.noturno ? 'tocha' : J.noite ? 'lua' : 'sol'), el('span', { class: 'extenso rot' }, tx('Regras'))));
  const fora = c => P.T && P.H === H ? !P.usavel(c) : c === (P.noite ? 'gold' : 'black'), cr = lista(H.cristais), mn = lista(H.manas), caixaDe = (a, t, l) => { const e = bolas(l); e.id = a.id; e.title = t.trim(); e.setAttribute('aria-label', `${t}${e.getAttribute('aria-label')}`); return e; };
  troca($('#recursos'), el('span', { id: 'sFonte', role: 'img', 'aria-label': `${tx('Source ')}${J.fonte.map(d => COR_M[d.cor] + (d.usado ? tx(' (usado)') : fora(d.cor) ? tx(' (não vale agora)') : '')).join(', ')}` }, J.fonte.map(d => el('span', { class: `${fora(d.cor) ? 'nao' : ''}${d.usado ? ' x' : ''}` }, el('i', { class: d.cor })))), cr.length ? caixaDe({ id: 'sCristais' }, tx('Cristais '), cr) : null, mn.length ? caixaDe({ id: 'sManas' }, tx('Mana '), mn) : null,
    P.T?.cura && P.H === H ? el('span', { id: 'sCura' }, tx`Heal guardado: ${P.T.cura}`) : null, J.q ? el('button', { id: 'bQuests', onclick: () => mostra(false, ...painelQuests()) }, `Quests ${H.qp}`) : null, J.qf ? el('button', { id: 'bQf', onclick: () => mostra(false, ...painelQf(), el('details', {}, el('summary', {}, tx('Como funciona')), el('ul', {}, comoQf().map(x => el('li', { class: 'peq' }, x))))) }, `★ ${H.qf.length}`) : null);
  troca($('#jogadas'), el('button', { id: 'volta', class: podeVoltar() ? '' : 'nao', 'aria-label': tx('Voltar jogadas'), title: tx('Voltar jogadas'), onclick: abreVolta }, icone('volta')), el('button', { id: 'bMenu', 'aria-label': tx('Menu'), title: tx('Menu'), onclick: menu }, icone('pontos'))); troca($('#barra'), pilhas(H), el('button', { id: 'bMesa', onclick: () => { Vitrine.folha(); folha('mesa'); } }, icone('mesa'), el('span', {}, tx('Mesa'))), el('button', { id: 'bDiario', onclick: () => folha('diario') }, icone('diario'), el('span', {}, tx('Diário')))); troca($('#fimPerto'), faixaFim());
  const uf = $('#feito'), fe = ON.feito ?? []; uf.hidden = !fe.length; uf.textContent = fe.length ? `${fe.at(-1)}${fe.length > 1 ? ` (+${fe.length - 1})` : ''}` : ''; uf.onclick = () => mostra(false, el('h2', {}, tx('O que acabou de acontecer')), el('ul', {}, fe.map(x => el('li', {}, x))));
  pintaMapa(centra); pintaPilhas();
  const L = $('#luta'), fs = fasesDe(P.C), NF = { ranged: tx('Distância'), block: tx('Block'), damage: tx('Dano'), attack: tx('Attack') }; $('#fases').hidden = !fs; troca($('#fases'), ...(fs ?? []).map(([f, on]) => el('span', { class: on ? 'on' : '', ...(on ? { 'aria-current': 'step' } : {}) }, NF[f]))); L.hidden = !P.C; $('#todos').hidden = true; L.classList.toggle('so', P.C?.inimigos.length === 1 && !P.C.duelo); if (P.C?.duelo) troca(L, ...painelDuelo(P.C)); else if (P.C) { const pv = minha && P.previa ? P.previa() : null, an = avisoNoite(); troca(L, ...P.C.inimigos.map(i => cartaoInimigo(i, pv)), an ? el('p', { class: 'deNoite', title: an }, icone('lua'), P.C.units === 'none' ? tx('Regras da noite: sem mana dourada nem Units.') : tx('Regras da noite: sem mana dourada.')) : null); $('#todos').hidden = !pv?.todos; if (pv?.todos) troca($('#todos'), ...totalDaLuta(pv)); }
  const nv0 = $('#novas'); nv0.hidden = !ON.novas.length; troca(nv0, el('b', {}, tx('Enquanto você esperava')), el('ul', {}, ON.novas.slice(-40).map(x => el('li', {}, x)))); nv0.scrollTop = 1e6;
  const ops = $('#ops'), ks = pd && minha ? citaveis() : [], vem = pd && minha ? [...new Set([pd.fonte, ...citadas(pd.texto, ks)])].filter(k => k && k !== 'wound' && cartas.has(k) && figura(k)).slice(0, 3) : []; troca($('#origem'), ...vem.map(k => verOrigem(k, true))); $('#origem').hidden = !vem.length;
  const meuTurno = pd && minha && pd.opcoes.some(o => ['nada', 'duelo'].includes(o.a)); $('#baixo').className = ''; $('#ops').className = ''; $('#bVeMapa').textContent = tx('Ver o mapa'); $('#bAbre').textContent = tx('Voltar às opções');
  if (!pd) { fim(); $('#baixo').className = 'alto'; } else if (ON.d.estado === 'encerrada') { $('#pergunta').textContent = ON.d.desistiu ? tx`${nomeDe(ON.d.desistiu)} desistiu desta partida.` : tx`Partida encerrada por ${nomeDe(ON.d.encerradaPor ?? ON.d.por)}.`; troca(ops, el('button', { class: 'pri', onclick: sai }, tx('Voltar às partidas')), botaoResumo(), ON.d.desafio ? el('button', { onclick: () => abreDesafio(ON.d.desafio) }, tx('Classificação do desafio')) : null); }
  else if (!minha) { $('#pergunta').textContent = tx`Vez de ${dono(pd.quem)} (${J.herois[pd.quem].nome}).`; troca(ops, el('p', { class: 'peq' }, tx('Pode fechar: a partida continua daqui quando for a sua vez. Com esta tela aberta, as jogadas aparecem sozinhas.')), el('button', { onclick: () => busca().catch(e => situa(tx(e.message))) }, tx('Atualizar agora')), el('button', { onclick: sai }, tx('Voltar às partidas'))); } else {
    $('#pergunta').textContent = !meuTurno || (J.explInflu && P.T.influence) ? fs && pd.opcoes.some(o => o.tipo === 'fase') ? pd.texto.split('. ').at(-1) : pd.texto : P.T.move ? tx`Move ${P.T.move}` : tx('Seu turno');
    if (pd.opcoes.length && pd.opcoes.every(o => o.skill && Array.isArray(o.v))) troca(ops, ...escolheSkill(pd.opcoes)); else {
      const { frente, meio, mapa } = arruma(pd.opcoes), tat = soTaticas(pd), botao = i => { const o = pd.opcoes[i]; return o.quest ? el('button', { class: 'cart quest', onclick: () => abreQuest(o.quest, i) }, foto(`quest:${o.quest}`), o.texto) : o.tile ? el('button', { class: 'cart', onclick: () => responde(i) }, tileGirado(o.tile, o.giro), o.texto) : o.carta && o.carta !== 'wound' && peca(o.carta) ? el('button', { class: `cart${tat ? ' tat' : ''}`, 'aria-label': tat ? o.texto : null, onclick: () => abreEscolha(o, i) }, tat ? [el('span', { class: 'rec' }, foto(o.carta)), el('span', {}, el('span', { class: 'num' }, o.texto.match(/^\d+\. /)?.[0] ?? ''), o.texto.replace(/^\d+\. /, ''))] : [foto(o.carta), o.texto], o.nota ? el('span', { class: 'peq nota' }, o.nota) : null) : comOrigem(el('button', { class: frente.includes(i) ? 'pri' : '', title: o.detalhe ?? '', onclick: () => responde(i) }, o.texto, o.a === 'aventura' && ['dungeon', 'tomb'].includes(P.J.mapa[EU().pos].local) ? el('small', { style: 'display:block;color:inherit;font-weight:400' }, tx('Regras da noite: sem mana dourada nem Units.')) : o.a === 'familiares' ? el('small', { style: 'display:block;color:inherit;font-weight:400' }, tx`Custa Influence ${P.def('magic_familiars').recruit.influence} e 1 mana de cor básica`) : null), o, ks, vem); }, det = mapa.length ? el('details', { id: 'andar', ontoggle: e => { andarAberto = e.currentTarget.open; } }, el('summary', {}, meuTurno ? tx`Mover pela lista (${mapa.length})` : tx`Escolher pela lista (${mapa.length})`), el('div', {}, mapa.map(botao))) : null; if (det) det.open = andarAberto;
      troca(ops, ...frente.map(botao), det && !meuTurno ? el('p', { class: 'peq' }, tx('Toque num espaço do mapa ou abra a lista.')) : null, ...meio.map(botao), det);
    }
    if (pd.opcoes.some(o => o.quest || o.tile || o.skill && Array.isArray(o.v) || o.carta && !['carta', 'lado'].includes(o.tipo)) && !soTaticas(pd)) $('#baixo').className = 'alto'; if (P.C) $('#baixo').classList.add('luta'); if (faltaMana(P)) ops.append(el('p', { class: 'peq', id: 'faltaMana' }, tx`${nm('magic_familiars')}: além da Influence, custa 1 mana de cor básica, e você não tem mana para pagar agora.`)); if (podeSortear()) ops.append(el('button', { id: 'bSorteia', onclick: sorteia }, tx('Sortear tudo de novo')));
  }
  const serve = minha && brilho(H.mao.map(x => pd.opcoes.some(o => (['carta', 'lado'].includes(o.tipo) && o.carta === x.key) || (o.tipo === 'qf' && o.id === x.id)))); $('#pergunta').className = $('#pergunta').textContent.length < 34 && !fs ? 'grande' : '';
  const velhas = new Map([...$('#mao').children].map(b => [b.dataset.id + b.dataset.k, b])), novas = []; $('#mao').replaceChildren(...H.mao.map(x => { const o = (minha ? pd.opcoes : []).map((o, i) => [o, i]).filter(([o]) => (['carta', 'lado'].includes(o.tipo) && o.carta === x.key) || (o.tipo === 'qf' && o.id === x.id)).sort(([a], [b]) => (b.tipo === 'qf') - (a.tipo === 'qf')); const k = `${x.key} ${idioma()}`; let b = velhas.get(x.id + k); if (!b) novas.push(b = el('button', { 'aria-label': P.nome(x), 'data-id': x.id, 'data-k': k, 'data-carta': x.key }, foto(x.key))); b.className = !serve && !(minha && (P.C || meuTurno)) ? '' : !o.length ? 'nao' : serve ? 'boa' : ''; b.onclick = () => abreCarta(x.key, o); return b; }));
  arrumaMao(); if (velhas.size && !parado.matches && RITMOS[ritmo()]) { for (const b of novas) { b.style.transform += ' translateY(90%)'; b.classList.add('chega'); } if (novas.length) { void $('#mao').offsetWidth; for (const b of novas) b.classList.remove('chega'); arrumaMao(); } }
  const minhasUnits = () => H.units.map(u => { const f = mini(u.key); if (u.gasta) f.className = 'gasta'; f.append(el('div', { class: 'peq' }, [u.gasta ? tx('Spent') : tx('Ready'), u.feridas ? tx`${u.feridas} Wound` : '', u.banner ? P.nome(u.banner) : '', u.comando ? P.nome(u.comando) : '', u.marca ? tx`mana ${COR_M[u.marca]}` : ''].filter(Boolean).join(', '))); return f; }), uni = $('#unidades'); uni.hidden = !H.units.length; troca(uni, el('h2', {}, tx('Suas Unidades')), el('div', {}, minhasUnits()));
  const tira = l => l.length ? [el('div', { class: 'tira' }, l)] : [el('p', { class: 'peq' }, tx('Nada.'))];
  const outro = (h, i) => h === H ? null : [el('h3', {}, `${h.nome} (${dono(i)})`), el('p', { class: 'peq' }, tx`Fame ${h.fame} · Rep. ${h.reputation} · Level ${nvDe(h).level} · ${h.mao.length} cartas na mão · Deck ${h.deck.length}${h.ordemVirada ? tx(' · perde o próximo turno') : ''}${J.q ? tx` · Quests ${h.qp}` : ''}${J.qf ? ` · ★ ${h.qf.length}` : ''} · Cristais `, bolas(lista(h.cristais), 0, 1)), h.units.length + h.skills.length + !!h.tatica ? el('div', { class: 'tira' }, h.units.map(u => { const f = mini(u.key); f.append(el('div', { class: 'peq' }, (u.gasta ? tx('Spent') : tx('Ready')) + (u.feridas ? tx`, ${u.feridas} Wound` : ''))); return f; }), h.skills.map(x => mini(x.key)), (h.faccao ?? []).map(mini), h.tatica ? mini(h.tatica.key) : null) : null].flat();
  // Cada parte da Mesa só é montada quando alguém abre.
  const extras = [J.q, J.qf, J.volk, J.fa, J.ba, J.tz, J.ap].some(Boolean), parte = (id, grupo, desenho, nome, n, corpo) => ({ id, grupo, ...desenho, nome, n, corpo });
  Vitrine.pinta([
    parte('unidades', 1, { icone: 'elmo' }, tx`Suas Units (${H.units.length} de ${P.como(EU(), () => P.comandos())})`, H.units.length, () => tira(minhasUnits())),
    parte('poderes', 1, { icone: 'poder' }, tx('Suas Skills'), H.skills.length + (H.faccao?.length ?? 0), () => [...tira(H.skills.map(s => { const f = mini(s.key); const t = [s.virada || s.usada ? tx('usada') : '', s.cor ? COR_M[s.cor] : '', s.guardadas?.length ? tx`Guarda: ${s.guardadas.map(x => nm(x.key)).join(', ')}` : ''].filter(Boolean).join(' · '); if (t) f.append(el('div', { class: 'peq' }, t)); return f; })), ...(H.faccao?.length ? [el('h3', {}, tx('Suas fichas de facção')), ...tira(H.faccao.map(mini))] : [])]),
    parte('tatica', 1, { icone: 'tatica' }, tx('Tactic'), H.tatica ? 1 : 0, () => tira(H.tatica ? [mini(H.tatica.key)] : [])),
    parte('ofUnidades', 2, { icone: 'recruta' }, tx('Oferta de Units'), J.ofertaUnits.length, () => [el('p', { class: 'fila' }, J.round >= J.rounds || J.finais ? tx('Último Round: as Units que restam ficam até o fim.') : [el('b', {}, tx('Aqui não há fila.')), ' ', tx('No fim do Round saem todas e entram novas.')]), ...tira(J.ofertaUnits.map((x, i) => { const f = mini(x), n = J.volk?.vagas.indexOf(x) ?? -1; if (n >= 0 && J.ofertaUnits.indexOf(x) === i) f.append(el('div', { class: 'peq' }, tx('cai para Volkare com '), bolas([J.volk.marcas[n]]))); return f; }))]),
    parte('ofAcoes', 2, { icone: 'acao' }, tx('Oferta de Advanced Actions'), J.ofertaAcoes.length, () => filaOferta(J.ofertaAcoes)),
    parte('ofFeiticos', 2, { icone: 'feitico' }, tx('Oferta de Spells'), J.ofertaSpells.length, () => filaOferta(J.ofertaSpells, true)),
    parte('ofPoderes', 2, { icone: 'comum' }, tx('Skills da oferta comum'), J.skillsComuns.length, () => tira(J.skillsComuns.map(mini))),
    P.varios ? parte('gente', 3, { icone: 'gente' }, tx('Outros jogadores'), J.herois.length - 1, () => [el('p', { class: 'peq' }, tx`Ordem do Round: ${J.ordem.map(i => J.herois[i].nome).join(', ')}.`), ...J.herois.flatMap(outro).filter(Boolean)]) : null,
    D ? parte('ficticio', 3, { icone: 'ficticio' }, tx('Dummy'), null, () => [el('p', { class: 'peq' }, tx`${D.heroi}: ${D.deck.length} cartas no Deed deck. Cristais `, bolas(lista(D.cristais), 0, 1), D.tatica ? tx` Tactic: ${nm(D.tatica)}.` : ''), ...(D.tatica ? tira([mini(D.tatica)]) : [])]) : null,
    extras ? parte('missoes', 3, { icone: 'missao' }, tx('Neste cenário'), null, () => [...(J.q ? painelQuests() : []), ...(J.qf ? painelQf() : []), ...(J.volk ? painelVolkare(true) : []), ...(J.fa ? painelFas() : []), ...(J.ba ? painelBase() : []), ...(J.tz ? painelTezla() : []), ...(J.ap ? painelApoc() : [])]) : null,
  ].filter(Boolean));
  troca($('#diario ol'), ...P.log.slice(-80).reverse().map(x => el('li', {}, x))); resumoSozinho();
}
/** Quantos tiles faltam sair, em duas pilhas. Com o mapa já montado virado para baixo, os tiles estão à vista e as pilhas somem. */
function pintaPilhas() {
  const b = P.J.baralhoTiles, n = [b.filter(x => !x.includes('core')).length, b.filter(x => x.includes('core')).length], v = $('#pilhasMapa'); v.hidden = !b.length && !!(P.J.virados || P.J.forma === 'predefined'); if (v.hidden) return;
  if (!v.children.length) v.append(...[657, 656].map((id, i) => el('span', { class: 'pilhaT', role: 'img' }, el('i', {}, imagem(pecas.get(id), 'p')), el('b', {})))); [...v.children].forEach((e, i) => { const t = i ? tx`Tiles marrons no baralho: ${n[1]}` : tx`Tiles verdes no baralho: ${n[0]}`; e.className = `pilhaT${n[i] ? n[i] > 1 ? ' alta' : '' : ' vazia'}`; e.title = t; e.setAttribute('aria-label', t); e.lastChild.textContent = n[i]; });
}
/** Antes da primeira escolha, quem joga só pode trocar o mapa, as cartas e as ofertas. No desafio da semana não. */
const podeSortear = () => ON.d.estado === 'jogando' && ON.d.vagas === 1 && !ON.d.desafio && !P.respostas.length && !!P.pedido;
async function sorteia() {
  const on = ON, b = $('#bSorteia'); b.disabled = true;
  try {
    await envia(); if (temPend()) throw new Error('As últimas jogadas ainda não foram enviadas. Tente de novo com conexão.');
    const v = await O.altera(on.id, d => { if (d.respostas.length || d.estado !== 'jogando') return null; d.config.semente = crypto.getRandomValues(new Uint32Array(1))[0]; return prepara(d); }); if (ON !== on) return;
    Palco?.para(); antes = null; rastro = {}; M3?.esquece?.(); tilesVistos = 0; on.versao = v.versao; on.novas = []; await refaz(v.d);
  } catch (e) { if (ON === on) { b.disabled = false; avisaErro(e); } }
}
const podeVoltar = () => ON.d.estado === 'jogando' && P.podeDesfazer(ON.eu);
/** Lista das jogadas que ainda podem ser desfeitas, da mais nova para a mais antiga. */
function abreVolta() {
  const ini = P.limiteDe(ON.eu), l = podeVoltar() ? P.passos.slice(ini) : [], ult = P.passos.at(-1);
  const volta = n => { $('#dlg').close(); if (!P.voltar(n, ON.eu)) return; ON.novas = []; guarda(P.respostas.length < ON.base.length); pinta(true); };
  const nome = p => p.tipo ? p.texto : `${p.pergunta.length > 60 ? p.pergunta.slice(0, 58) + '…' : p.pergunta} ${p.texto}`;
  const porque = ini === 0 ? null : ini > P.limite || (ult && ult.quem !== ON.eu) ? tx('Antes disso não dá: outro jogador já jogou.') : tx`Antes disso não dá: ${P.motivo}.`;
  mostra(false, el('h2', {}, tx('Voltar jogadas')), l.length ? el('p', { class: 'peq' }, tx('Toque em uma jogada para desfazer ela e tudo o que veio depois.')) : el('p', {}, tx('Nada para desfazer agora.')),
    ...l.map((p, i) => [p, ini + i]).reverse().map(([p, n], i) => el('button', { class: 'passo' }, nome(p), el('small', {}, i ? tx`Desfaz ${i + 1} escolhas` : tx('Desfaz só a última')))).map((b, i) => { b.onclick = () => volta(P.respostas.length - 1 - i); return b; }), porque ? el('p', { class: 'peq' }, porque) : null);
}
function abreEscolha(o, i) { const d = $('#dlg'), pt = textoCompleto(o.carta); d.classList.remove('largo'); troca(d, fotoCarta(o.carta), titulo(o.carta), o.nota ? el('p', {}, o.nota) : null, el('button', { class: 'pri', onclick: () => responde(i) }, o.faz ?? o.texto, o.detalhe && !pt.length ? el('small', { style: 'color:inherit' }, o.detalhe) : null), ...pt, el('button', { class: 'sai', onclick: () => d.close() }, tx('Voltar'))); if (!d.open) d.showModal(); }
function fim() {
  const F = P.fim, tab = l => el('table', { class: 'pts' }, l.map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b)))));
  $('#pergunta').textContent = F.placar ? !F.vencedores.length ? tx('Fim da partida. Ninguém venceu') : tx`Fim da partida. ${F.vencedores.length > 1 ? tx('Vitória dividida') : tx('Venceu')}: ${F.vencedores.map(dono).join(tx(' e '))}` : F.vitoria ? tx`Objetivo cumprido! ${F.total} pontos` : tx`Fim da partida: ${F.total} pontos`;
  troca($('#ops'), F.motivo ? el('p', {}, tx`Vocês perderam: ${F.motivo}.`) : null, ...(F.placar ? F.placar.flatMap(x => [el('h3', {}, `${x.nome} (${dono(x.heroi)}): ${x.total}`), tab(x.pontos)]) : [tab(F.pontos)]), el('button', { class: 'pri', onclick: sai }, tx('Voltar às partidas')), botaoResumo(), ON.d.desafio ? el('button', { onclick: () => abreDesafio(ON.d.desafio) }, tx('Classificação do desafio')) : null);
}
const botaoResumo = () => el('button', { id: 'bResumo', onclick: () => mostraResumo() }, tx('Resumo da partida'));
/** Ritmo das animações, sons e música: ficam guardados neste aparelho. */
function ajustes() {
  const muda = f => () => { f(); $('#dlg').close(); menu(); }, op = (on, t, f, id) => el('button', { id, class: on ? 'on' : '', 'aria-pressed': String(on), onclick: muda(f) }, t);
  return [el('h3', {}, tx('Ritmo das animações')), el('div', { class: 'lado' }, [['calmo', tx('Calmo')], ['normal', tx('Normal')], ['direto', tx('Sem animação')]].map(([k, t]) => op(ritmo() === k, t, () => localStorage.setItem('mk_jogo_ritmo', k), `r_${k}`))), el('p', { class: 'peq' }, tx('Tocar na tela durante uma animação pula para o fim.')), el('h3', {}, tx('Som')), el('div', { class: 'lado' }, op(Som.ligado.sons, Som.ligado.sons ? tx('Efeitos: ligados') : tx('Efeitos: desligados'), () => { Som.ligado.sons = !Som.ligado.sons; Som.toca('cristal'); }, 's_sons'), op(Som.ligado.musica, Som.ligado.musica ? tx('Música: ligada') : tx('Música: desligada'), () => { Som.ligado.musica = !Som.ligado.musica; }, 's_musica')),
    el('h3', {}, tx('Jogadas sem volta')), el('div', { class: 'lado' }, op(avisaSemVolta(), avisaSemVolta() ? tx('Avisar em todas: ligado') : tx('Avisar em todas: desligado'), () => ligaAviso(!avisaSemVolta()), 's_volta')), el('p', { class: 'peq' }, tx('Pergunta antes de cada jogada que revela algo novo e não pode ser desfeita. O fim do combate sempre pergunta.')),
    el('h3', {}, tx('Conhecendo juntos')), el('div', { class: 'lado' }, op(Guia.ligado(), Guia.ligado() ? tx('Ao abrir: ligado') : tx('Ao abrir: desligado'), () => Guia.liga(!Guia.ligado()), 's_guia'), el('button', { id: 'bGuiaJogo', onclick() { $('#dlg').close(); Guia.mostra('jogo'); } }, tx('Ver agora')))];
}
Som.prepara(() => !!ON);
function menu() {
  const d = $('#dlg'); d.classList.remove('largo'); troca(d, el('h2', {}, tx('Partida')), botoesIdioma(), el('h3', {}, tx('Mapa')), el('div', { class: 'lado' }, el('button', { id: 'bGira', onclick() { d.close(); camera('gira'); } }, tx('Girar')), modo === '3d' && em3d() ? el('button', { id: 'bInclina', onclick() { d.close(); camera('inclina'); } }, tx('Inclinar')) : null, el('button', { id: 'troca', onclick() { d.close(); trocaMapa(); } }, tx`Ver ${NOME_MODO[proximo()]}`)), ...ajustes(), el('p', { class: 'peq' }, tx`${ON.d.jogadores.map((j, i) => `${nomeDe(j.login)}: ${P.J.herois[i].nome}`).join(' · ')}. Fica guardada online: dá para continuar em outro aparelho com o mesmo login.`), el('button', { onclick() { d.close(); sai(); } }, tx('Voltar às partidas')), el('button', { id: 'bRelata', onclick: () => relata() }, tx('Relatar, sugerir ou elogiar')),
    ON.d.estado === 'jogando' ? el('button', { id: 'bDesiste', onclick: () => { d.close(); desiste(); } }, tx('Desistir da partida')) : el('button', { onclick: () => mostraResumo() }, tx('Resumo da partida')), el('button', { onclick: () => { location.href = '../'; } }, tx('Ir para o catálogo')), el('p', { class: 'peq' }, `v${VERSAO}`), el('button', { class: 'sai', onclick: () => d.close() }, tx('Fechar'))); d.showModal();
}
/** Desistir acaba a partida e conta como derrota. Não tem volta, então pergunta antes. */
async function desiste() {
  if (!confirm(!P.varios ? tx('Desistir desta partida? Ela conta como derrota nas estatísticas, e não dá para voltar.') : ON.d.modo === 'disputa' ? tx('Desistir desta partida? Ela acaba para todos e conta como derrota só para você. Não dá para voltar.') : tx('Desistir desta partida? Ela acaba e conta como derrota para todos. Não dá para voltar.'))) return;
  const on = ON; try { await envia(); if (temPend()) throw new Error('As últimas jogadas ainda não foram enviadas. Tente de novo com conexão.'); const v = await O.desiste(on.id, S.login, on.d.desafio ? Resumo.pontosDe(dados, P)?.total : null); if (ON !== on) return; if (!O.iguais(v.d.respostas, P.respostas)) await refaz(v.d); on.d = v.d; on.versao = v.versao; on.base = [...v.d.respostas]; registra([v.d]); pinta(); } catch (e) { aviso(tx(e.message)); }
}
// ---------- resumo da partida ----------
const kResumo = id => `mk_jogo_resumo_${id}`, acabou = () => !!P.fim || (ON.d.estado === 'encerrada' && !!ON.d.desistiu);
/** Abre sozinho uma vez por partida neste aparelho, depois que as animações da última jogada começam. */
function resumoSozinho() { const on = ON; if (!acabou() || on.resumiu) return; on.resumiu = true; if (localStorage.getItem(kResumo(on.id))) return; setTimeout(() => { if (ON !== on || !acabou()) return; if ($('#dlg').open) $('#dlg').close(); mostraResumo(); }, 900); }
function mostraResumo() {
  const d = ON.d, r = Resumo.resumo(dados, P, d, ON.eu), nomes = d.jogadores.map(j => nomeDe(j.login)), tab = (l, c = '') => el('table', { class: `pts ${c}` }, l.map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b))))), cen = nm(`cenario:${d.config.cenario}`), modo = MODOS[d.modo][0]();
  const t = Resumo.texto(r, { cenario: d.desafio ? tx`Desafio da semana ${d.desafio}: ${cen}` : cen, modo, nomes, endereco: location.origin + location.pathname }), hs = [...r.herois].sort((a, b) => b.eu - a.eu); localStorage.setItem(kResumo(ON.id), '1');
  const pontos = (total, l) => [el('p', { class: 'total' }, el('b', {}, String(total)), ` ${Math.abs(total) === 1 ? tx('ponto') : tx('pontos')}`), tab(l.filter(x => x[1])), l.some(x => !x[1]) ? el('p', { class: 'peq' }, tx`Sem pontos: ${l.filter(x => !x[1]).map(x => x[0]).join(', ')}.`) : null].filter(Boolean), parcial = !P.fim ? el('p', { class: 'peq' }, tx('Pontos que a partida daria se acabasse aqui.')) : null;
  const envio = el('div', { class: 'lado manda' }, el('a', { class: 'bot', id: 'bZap', target: '_blank', rel: 'noopener noreferrer', href: `https://wa.me/?text=${encodeURIComponent(t)}` }, tx('Mandar no WhatsApp')), el('button', { id: 'bCopia', async onclick(e) { const b = e.currentTarget; try { await navigator.clipboard.writeText(t); b.textContent = tx('Copiado'); } catch { b.replaceWith(el('textarea', { readonly: '', rows: 6 }, t)); } } },tx('Copiar o texto')));
  mostra(false, el('div', { id: 'resumo', class: r.como }, el('h2', {}, Resumo.TITULO[r.como ?? 'encerrada']()), el('p', {}, el('b', {}, cen), ` · ${modo} · ${Resumo.rodadas(r)}`), r.desistiu && d.jogadores.length > 1 ? el('p', {}, tx`${nomeDe(r.desistiu)} desistiu.`) : null, r.motivo ? el('p', {}, r.motivo) : null, d.desafio ? noDesafio(d) : null, conquistasDaPartida(d.id), envio, parcial, r.juntos ? pontos(r.juntos.total, r.juntos.pontos) : null,
    hs.flatMap(h => [el('div', { class: 'quemfoi' }, foto(`heroi:${d.jogadores[h.i].heroi}`), el('h3', {}, `${nomes[h.i]} · ${nm(`heroi:${d.jogadores[h.i].heroi}`)}`)), ...(h.pontos ? pontos(h.total, h.pontos) : []), tab(Resumo.numeros(h), 'nums')])));
}
async function sai() { await envia(); if (temPend() && !confirm(tx('As últimas jogadas ainda não foram enviadas. Elas ficam guardadas neste aparelho. Sair mesmo assim?'))) return; ON = null; Palco?.para(); Som.cala(); document.title = tx('Jogo'); history.replaceState(null, '', location.pathname); $('#vJogo').hidden = true; for (const d of document.querySelectorAll('.folha[open]')) d.close(); Fase.masmorra(false); await lobby(); }

// ---------- lobby ----------
const MODOS = { solo: [() => tx('Solo'), 'solo', ['first_reconnaissance', 'solo_conquest', 'volkares_return', 'volkares_quest', ...TEZLA, 'solo_blitz', ...APOC.slice(0, 5), ...QUESTS_CEN, ...FAS]], coop: [() => tx('Cooperativo'), 'coop', ['full_cooperation', 'blitz_cooperation', 'volkares_return', 'volkares_quest', ...TEZLA, ...APOC.slice(0, 5), ...QUESTS_CEN, ...FAS.slice(4)]], disputa: [() => tx('Competitivo'), 'competitive', ['first_reconnaissance', 'full_conquest', 'blitz_conquest', ...BASE, ...TEZLA, ...APOC, ...QUESTS_CEN, ...FAS.slice(4).filter(x => !SEM_DISPUTA.includes(x))]] };
let emLobby = false, shaDados = null; const guardados = new Map();
const jogosDe = (c, m, v) => cartas.get(`cenario:${c}`).estrutura.games.filter(g => g.mode === m && (g.version === 'blitz') === (v === 'blitz' && c === 'volkares_return')), ehVolk = c => c.startsWith('volkares_') || c === GUERRA, semFim = n => n >= 99;
const faz = (b, f) => async () => { b().disabled = true; try { await f(); } catch (e) { b().disabled = false; avisaErro(e); } };
const ha = ts => { const m = Math.max(0, Math.round((Date.now() - ts) / 60000)); return m < 1 ? tx('agora') : m < 60 ? tx`há ${m} min` : m < 1440 ? tx`há ${Math.round(m / 60)} h` : tx`há ${Math.round(m / 1440)} d`; };
const escolheHeroi = (atual, livres, muda) => el('div', { class: 'herois' }, livres.map(h => el('button', { class: h === atual ? 'on' : '', 'aria-pressed': String(h === atual), onclick: () => muda(h) }, foto(`heroi:${h}`), nm(`heroi:${h}`), HEROIS_FAS.includes(h) ? seloFas(AUTOR[h]) : null)));
/** Os heróis oficiais e, à parte, os feitos por fãs. */
const heroisTodos = (atual, livres, muda) => [escolheHeroi(atual, livres.filter(h => !HEROIS_FAS.includes(h)), muda), ...(livres.some(h => HEROIS_FAS.includes(h)) ? [el('h3', {}, tx('Herói feito por fãs')), escolheHeroi(atual, livres.filter(h => HEROIS_FAS.includes(h)), muda)] : [])];
/** A partida para continuar, em destaque; sem nenhuma, o convite para começar. */
function destaque(d) {
  if (!d) return el('section', { id: 'destaque' }, el('div', { class: 'dentro' }, el('h2', {}, tx('Sua próxima aventura')), el('p', { class: 'peq' }, tx('Escolha um cenário e um herói, e o mapa se abre à sua frente.'))), el('button', { class: 'pri', id: 'bNova', onclick: nova }, tx('Nova partida')));
  const eu = d.jogadores.find(j => j.login === S.login), solo = d.vagas === 1, minha = !d.vez || d.vez === S.login, b = el('button', { class: 'pri', id: 'bContinua', onclick: faz(() => b, () => abre(d.id)) }, minha ? tx('Continuar partida') : tx('Abrir a partida'));
  return el('section', { id: 'destaque', 'data-id': d.id }, el('div', { class: 'retrato', 'aria-hidden': 'true' }, foto(`heroi:${eu.heroi}`, 'm', '')), el('div', { class: 'dentro' }, el('div', { class: 'chama' }, solo ? tx('Continue de onde parou') : minha ? tx('É a sua vez') : tx`Vez de ${nomeDe(d.vez)}`), el('h2', {}, nm(`cenario:${d.config.cenario}`)),
    el('div', { class: 'peq' }, `${nm(`heroi:${eu.heroi}`)}${d.resumo ? tx` · Round ${semFim(d.resumo.rounds) ? d.resumo.round : `${d.resumo.round}/${d.resumo.rounds}`}` : ''}`), el('div', { class: 'peq' }, `${solo ? tx('Solo') : d.jogadores.filter(j => j !== eu).map(j => nomeDe(j.login)).join(', ')} · ${ha(d.ts)}`), d.desafio ? el('div', { class: 'selo' }, tx`Desafio da semana ${d.desafio}`) : null, FAS.includes(d.config.cenario) || d.jogadores.some(j => HEROIS_FAS.includes(j.heroi)) || d.config.extras?.includes('quests_fas') ? seloFas() : null), b);
}
/** O que não é de todo dia: idioma, relatos, passeio, novidades, instalar e sair. */
function abreMais() {
  const temNova = localStorage.getItem(kNovidades) !== VERSAO, b = (id, t, f, c = '') => el('button', { id, class: c, onclick: f }, t);
  mostra(false, el('h2', {}, tx('Mais')), el('p', { class: 'peq' }, tx`Você entrou como ${nomeDe(S.login)}.`), botoesIdioma(), Conta.botao(), b('bRelatos', tx('Problemas, sugestões e elogios'), () => relata(null)), b('bGuia', tx('Conhecendo juntos'), () => { $('#dlg').close(); Guia.mostra('lista'); }), b('bNovidades', tx`Novidades da versão ${VERSAO}`, abreNovidades, temNova ? 'nova' : ''),
    Instalar.cabe() ? b('bInstala', tx('Instalar no celular'), instala) : null, b('bCatalogo', tx('Catálogo de cartas e peças'), () => { location.href = '../'; }), b('bSair', tx('Sair desta conta'), () => sair()));
}
const ceuInicio = ceu(), ola = el('p', { id: 'ola' }), marca = el('header', { class: 'marca' }, el('h1', {}, 'Cavaleiro Mago'), ola), abas = el('div', { id: 'abasInicio', role: 'navigation' });
/** O cumprimento acompanha o céu. */
function sauda() { if (S) ola.textContent = (h => Fase.atual === 'noite' ? tx`Boa noite, ${h}` : new Date().getHours() < 12 ? tx`Bom dia, ${h}` : tx`Boa tarde, ${h}`)(nomeDe(S.login)); }
addEventListener('mk_fase', () => setTimeout(sauda, parado.matches ? 0 : 1100));
function cartao(d) {
  const eu = d.jogadores.some(j => j.login === S.login), minha = d.estado === 'jogando' && (d.vez === S.login || !d.vez), c = nm(`cenario:${d.config.cenario}`), modo = MODOS[d.modo][0]();
  const estado = d.estado === 'aberta' ? tx`Faltam ${d.vagas - d.jogadores.length} jogador(es)` : d.estado === 'encerrada' ? d.desistiu ? tx`${nomeDe(d.desistiu)} desistiu` : tx('Encerrada') : d.estado === 'fim' ? d.fim.placar ? !d.fim.vencedores.length ? tx('Ninguém venceu') : tx`Venceu ${d.fim.vencedores.map(nomeDe).join(tx(' e '))}: ${d.fim.placar.map(([l, n]) => `${nomeDe(l)} ${n}`).join(', ')}` : tx`${d.fim.vitoria ? tx('Objetivo cumprido') : tx('Terminou')}: ${d.fim.total} pontos` : `${d.vagas === 1 ? tx('Em andamento') : minha ? tx('Sua vez') : tx`Vez de ${nomeDe(d.vez)}`}${d.resumo ? tx` · Round ${semFim(d.resumo.rounds) ? d.resumo.round : `${d.resumo.round}/${d.resumo.rounds}`}` : ''}`;
  const b = el('button', { class: `partida${minha && d.vagas > 1 && eu ? ' vez' : ''}`, 'data-id': d.id }, el('span', { class: 'rosto', 'aria-hidden': 'true' }, foto(`heroi:${(d.jogadores.find(j => j.login === S.login) ?? d.jogadores[0]).heroi}`, 'p', '')), el('b', {}, c), ` · ${modo}${d.config.extras?.length ? tx(' + expansões') : ''}`, d.desafio ? el('div', { class: 'selo' }, `🏆 ${tx`Desafio da semana ${d.desafio}`}`) : null, FAS.includes(d.config.cenario) || d.jogadores.some(j => HEROIS_FAS.includes(j.heroi)) || d.config.extras?.includes('quests_fas') ? seloFas() : null, el('div', {}, estado), el('div', { class: 'peq' }, `${d.jogadores.map(j => `${nomeDe(j.login)} (${nm(`heroi:${j.heroi}`)})`).join(', ')} · ${ha(d.ts)}`));
  b.onclick = d.estado === 'aberta' ? () => abreConvite(d) : faz(() => b, () => abre(d.id)); return b;
}
const linhaNova = () => el('button', { id: 'bNova', class: 'linhaMenu', onclick: nova }, icone('jogar'), el('span', {}, el('b', {}, tx('Nova partida')), el('small', {}, tx('Solo, cooperativa ou competitiva'))), icone('seta'));
async function lobby(quieto) {
  const v = $('#vInicio'); if (!quieto) { v.hidden = false; if (!emLobby) troca(v, el('p', { role: 'status' }, tx('Carregando as partidas…'))); } let l; try { l = await O.lista(); } catch (e) { if (quieto) return; return troca(v, el('p', { class: 'errada' }, tx(e.message)), el('button', { onclick: () => lobby() }, tx('Tentar de novo'))); }
  if (ON || (quieto && !emLobby)) return; emLobby = true; const eu = d => d.jogadores.some(j => j.login === S.login), minhas = l.filter(d => eu(d) && d.estado === 'jogando').sort((a, b) => (b.vez === S.login) - (a.vez === S.login)), abertas = l.filter(d => d.estado === 'aberta'), espero = abertas.some(eu), fim = l.filter(d => eu(d) && (d.estado === 'fim' || d.desistiu)); minhasPartidas = l.filter(d => eu(d) && d.estado !== 'aberta').slice(0, 15);
  if (espero !== esperoGente) { esperoGente = espero; ronda(); } if (!quieto) { registra(l); registraDesafio(l).catch(e => console.warn('desafio', e.message)).then(() => lePlacar(true)); apura(l).catch(e => console.warn('conquistas', e.message)); } const n = minhas.filter(d => d.vagas > 1 && d.vez === S.login).length; document.title = n ? tx`● ${n} na sua vez` : tx('Jogo');
  const bloco = (t, l, vazio) => l.length || vazio ? [el('h3', {}, t), ...(l.length ? l.map(cartao) : [el('p', { class: 'peq' }, vazio)])] : [];
  if (quieto) lePlacar(); Fase.relogio(); sauda(); pintaPlacar(l); const temNova = pintaNovidades(), [d1, ...outras] = minhas; let miolo = $('#miolo'), resto = $('#resto'); if (!miolo || placar.parentNode !== v) { miolo = el('div', { id: 'miolo' }); resto = el('div', { id: 'resto' }); troca(v, ceuInicio, marca, abas, miolo, placar, resto, novidades); } // o céu e os lados ficam no lugar, para não perder a rolagem
  if (d1 && $('#destaque')?.dataset.id === d1.id) { const n = destaque(d1), velho = $('#destaque .retrato'); if (velho?.firstChild?.src) n.querySelector('.retrato').replaceWith(velho); troca(miolo, n, linhaNova()); } else troca(miolo, destaque(d1), d1 ? linhaNova() : null);
  troca(resto, ...bloco(d1 ? tx('Outras partidas') : tx('Suas partidas'), outras, d1 ? '' : tx('Nenhuma em andamento.')), ...bloco(tx('Esperando jogadores'), abertas), fim.length ? el('details', { open: resto.querySelector('details')?.open }, el('summary', {}, tx`Terminadas (${fim.length})`), ...fim.map(cartao)) : null);
  const aba = (a, i, t, f, c = '') => el('button', { ...a, class: c, onclick: f }, icone(i), el('span', {}, t)); troca(abas, aba({ id: 'bJogar' }, 'jogar', tx('Jogar'), () => scrollTo({ top: 0, behavior: parado.matches ? 'auto' : 'smooth' }), 'aqui'), aba({ id: 'bEstat' }, 'numeros', tx('Estatísticas'), () => estatisticas()), aba({ id: 'bPerfil' }, 'perfil', tx('Perfil'), () => perfil(S.login)), aba({ id: 'bMais' }, 'mais', tx('Mais'), abreMais, temNova ? 'nova' : ''));
  Guia.oferece('lista', () => emLobby && !ON);
}
// ---------- relatos de problema ----------
const VERSAO = new URL(import.meta.url).searchParams.get('v') ?? '', aparelho = () => ({ navegador: navigator.userAgent, tela: `${innerWidth}x${innerHeight}`, idioma: idioma(), mapa: modo, ritmo: ritmo(), app: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true });
let rascunho = null; // { tipo, texto, r }: se a janela fechar sozinha porque chegou a vez, nada se perde
let minhasPartidas = []; // da lista, para escolher de qual delas é o problema
const FALA = {
  bug: [() => tx('Problema'), () => tx('O que aconteceu, e o que você esperava?'), () => tx('Exemplo: joguei uma carta de cura e o ferimento não saiu.')],
  melhoria: [() => tx('Sugestão'), () => tx('O que deixaria o jogo melhor para você?'), () => tx('Exemplo: queria ver o texto da carta antes de escolher.')],
  elogio: [() => tx('Elogio'), () => tx('Conte do que você gostou.'), () => ''],
};
/**
 * Problema, sugestão ou elogio, na mesma janela. `r` = o retrato da partida, tirado quando a janela abriu; null na lista de partidas,
 * onde dá para dizer de qual partida é o problema e, embaixo, ficam os já enviados com as respostas.
 */
function relata(r = Relato.retrato(ON.d, P, { eu: ON.eu, enviadas: ON.base.length, aparelho: aparelho() }), certa = '') {
  const de = r?.partida ?? ''; if (rascunho && (rascunho.r?.partida ?? '') === de && rascunho.texto.trim()) r = rascunho.r; else rascunho = { tipo: 'bug', texto: '', r }; const f = rascunho;
  const m = el('p', { class: certa ? 'certa' : 'errada', role: certa ? 'status' : 'alert' }, certa), t = el('textarea', { id: 'rTexto', rows: 5, maxlength: 2000, oninput: () => { f.texto = t.value; m.textContent = ''; } }), nome = el('label', { for: 'rTexto' }), junto = el('p', { class: 'peq' }), b = el('button', { class: 'pri', id: 'rEnvia', 'data-decide': '1', onclick: manda }, tx('Enviar')); t.value = f.texto;
  const qual = !r && minhasPartidas.length ? el('select', { id: 'rQual' }, el('option', { value: '' }, tx('Nenhuma, ou não sei')), minhasPartidas.map(d => el('option', { value: d.id }, `${nm(`cenario:${d.config.cenario}`)} · ${ha(d.ts)}`))) : null, qualBox = qual && el('div', { class: 'qual' }, el('label', { for: 'rQual' }, tx('Em qual partida?')), qual);
  const tipos = Object.entries(FALA).map(([k, [n]]) => el('button', { 'data-tipo': k, onclick: () => { f.tipo = k; m.textContent = ''; pintaTipo(); } }, n()));
  function pintaTipo() {
    const [, pergunta, exemplo] = FALA[f.tipo]; nome.textContent = pergunta(); t.placeholder = exemplo(); if (qualBox) qualBox.hidden = f.tipo !== 'bug';
    junto.textContent = f.tipo === 'elogio' ? tx('Só quem cuida do jogo lê.') : r ? tx('Vai junto a partida até este ponto, com as cartas de todos, os últimos erros do app e o modelo do navegador. Só quem cuida do jogo vê.') : f.tipo === 'bug' ? tx('Só quem cuida do jogo lê. Se o problema está na tela agora, relate pelos três pontinhos dentro da partida.') : tx('Só quem cuida do jogo lê. A resposta aparece aqui embaixo.');
    for (const x of tipos) { x.className = x.dataset.tipo === f.tipo ? 'on' : ''; x.setAttribute('aria-pressed', String(x.dataset.tipo === f.tipo)); }
  }
  async function manda() {
    const texto = t.value.trim(); m.className = 'errada'; if (!texto) { m.textContent = f.tipo === 'bug' ? tx('Descreva o problema primeiro.') : tx('Escreva a sua mensagem primeiro.'); return t.focus(); } b.disabled = true; m.textContent = '';
    const d = f.tipo === 'bug' && qual?.value ? minhasPartidas.find(d => d.id === qual.value) : null, x = f.tipo === 'elogio' ? null : r ?? (d ? Relato.retrato(d, null, { eu: d.jogadores.findIndex(j => j.login === S.login), respostas: d.respostas, enviadas: d.respostas.length, aparelho: aparelho() }) : null);
    try { await Conta.gravaDoc(`bugs/${O.novoId()}`, { autor: S.login, ...(f.tipo === 'bug' ? {} : { tipo: f.tipo }), partida: x?.partida ?? '', texto, estado: 'novo', resposta: '', versao: VERSAO, criado: Date.now(), json: JSON.stringify(x ?? { aparelho: aparelho(), erros: f.tipo === 'bug' ? [...Relato.ERROS] : [] }) }, null); } catch (e) { b.disabled = false; m.textContent = tx(e.message); return; }
    rascunho = null; if (!$('#dlg').open) return; if (!ON) return relata(null, tx('Enviado. Obrigado!')); mostra(false, el('h2', {}, tx('Enviado. Obrigado!')), el('p', {}, tx('A resposta aparece em Problemas, sugestões e elogios, na lista de partidas.')));
  }
  const d = $('#dlg'), antes = ON ? null : el('div', {}, el('p', { role: 'status' }, tx('Carregando…'))); pintaTipo(); d.classList.remove('largo');
  troca(d, el('h2', {}, ON ? tx('Relatar, sugerir ou elogiar') : tx('Problemas, sugestões e elogios')), el('div', { class: 'lado' }, tipos), nome, t, qualBox, m, junto, b, el('button', { class: 'fecha', onclick: () => { if (!f.texto.trim() || ON) rascunho = null; d.close(); } }, ON ? tx('Cancelar') : tx('Fechar')), antes); if (!d.open) d.showModal(); d.scrollTop = 0;
  if (antes) mensagens().then(l => troca(antes, l.length ? el('h3', {}, tx('Já enviados')) : null, ...l.map(mensagem)), e => troca(antes, el('p', { class: 'errada' }, tx(e.message))));
}
const NOME_RELATO = tabela({ novo: 'Recebido', vendo: 'Em análise', corrigido: 'Corrigido', fechado: 'Não era um erro' }), NOME_MELHORIA = tabela({ novo: 'Recebida', vendo: 'Em análise', corrigido: 'Feita', fechado: 'Fica para depois' });
const nomeEstado = x => x.tipo === 'elogio' ? x.estado === 'novo' ? tx('Enviado') : tx('Lido') : (x.tipo ? NOME_MELHORIA : NOME_RELATO)[x.estado];
/** Os meus ou, para quem administra, os de todos. */
async function mensagens() {
  const campos = ['autor', 'tipo', 'texto', 'estado', 'resposta', 'criado']; return (await (Conta.admin() ? Conta.colecao('bugs', campos) : Conta.consulta('bugs', 'autor', S.login, false, 0, campos))).sort((a, b) => b.criado - a.criado);
}
const mensagem = x => el('div', { class: 'relato' }, el('b', {}, `${FALA[x.tipo || 'bug'][0]()} · ${nomeEstado(x)}`), el('div', { class: 'peq' }, `${nomeDe(x.autor)} · ${ha(x.criado)}`), el('p', {}, x.texto), x.resposta ? el('p', { class: 'resposta' }, x.resposta) : null);
/** Instala pela janela do celular ou mostra o passo a passo. */
async function instala() {
  const passos = { iphone: [tx('Abra esta página no Safari.'), tx('Toque em Compartilhar, o quadrado com uma seta para cima.'), tx('Escolha "Adicionar à Tela de Início" e toque em Adicionar.'), tx('Abra pelo ícone novo e entre de novo na sua conta: é só na primeira vez.')], android: [tx('Abra o menu do navegador, os três pontinhos.'), tx('Escolha "Instalar app" ou "Adicionar à tela inicial".'), tx('Confirme. O jogo aparece junto com os seus aplicativos.')] }[await Instalar.pede()];
  if (passos) mostra(false, el('h2', {}, tx('Instalar no celular')), el('ol', {}, passos.map(x => el('li', {}, x))));
}
// ---------- estatísticas ----------
const FEITAS = 'mk_jogo_estatisticas'; let registro = Promise.resolve();
/**
 * Grava no Firestore a ficha das minhas partidas que começaram ou acabaram: a da tela, assim que a jogada é gravada, e todas quando a lista abre.
 * Se uma for recusada, as outras seguem, e ela tenta de novo na próxima vez.
 */
function registra(l) {
  return registro = registro.then(async () => {
    const f = JSON.parse(localStorage.getItem(FEITAS) || '{}'); let mudou = false;
    for (const d of l) {
      if (!S || !d.jogadores.some(j => j.login === S.login) || f[d.id] === Placar.marca(d)) continue; const x = Placar.ficha(d); if (!x) continue;
      try { await Conta.guardaEstatistica(d.id, x); f[d.id] = Placar.marca(d); mudou = true; } catch (e) { console.warn('estatísticas', d.id, e.message); if (e.cod !== 400 && e.cod !== 403) break; }
    }
    if (mudou) localStorage.setItem(FEITAS, JSON.stringify(f));
  });
}
async function estatisticas(quem = S.login) {
  mostra(true, el('h2', {}, tx('Estatísticas')), el('p', { role: 'status' }, tx('Carregando…'))); let l; try { await registro; l = await Conta.estatisticas(); } catch (e) { return mostra(true, el('h2', {}, tx('Estatísticas')), el('p', { class: 'errada' }, tx(e.message))); }
  if (!$('#dlg').open) return;
  const num = n => n ?? '–', tabela = (t, c, f) => c.length ? [el('h3', {}, t), el('table', { class: 'pts est' }, el('tr', {}, [t, tx('Partidas'), tx('Vitórias'), tx('Melhor')].map((x, i) => el('th', { scope: 'col' }, i ? x : ''))), c.map(x => el('tr', {}, el('td', {}, f(x.nome)), el('td', {}, String(x.partidas)), el('td', {}, String(x.vitorias)), el('td', {}, String(num(x.melhor))))))] : [];
  const pinta = () => {
    const c = Placar.conta(l, quem), nomes = Placar.pessoasDe(l); if (!nomes.includes(S.login)) nomes.unshift(S.login);
    const linhas = [[tx('Partidas começadas'), c.partidas], [tx('Em andamento'), c.andamento], [tx('Vitórias'), c.vitorias + c.derrotas ? tx`${c.vitorias} de ${c.vitorias + c.derrotas} (${Math.round(100 * c.vitorias / (c.vitorias + c.derrotas))}%)` : '–'], [tx('Derrotas'), c.desistencias ? tx`${c.derrotas}, com ${c.desistencias} por desistência` : c.derrotas], ...(c.encerradas ? [[tx('Encerradas sem resultado'), c.encerradas]] : []), [tx('Melhor pontuação'), num(c.melhor)], [tx('Pontuação média'), num(c.media)], [tx('Maior Fame'), num(c.fama)], [tx('Maior Level'), num(c.nivel)]];
    const ult = l.filter(p => !quem || p.jogadores.includes(quem)).sort((a, b) => b.ts - a.ts).slice(0, 10), fimDe = p => p.estado === 'jogando' ? tx('Em andamento') : p.estado === 'encerrada' ? p.desistiu ? tx`${nomeDe(p.desistiu)} desistiu` : tx('Encerrada') : `${p.vencedores.length ? p.modo === 'disputa' ? tx`Venceu ${p.vencedores.map(nomeDe).join(tx(' e '))}` : tx('Objetivo cumprido') : p.modo === 'disputa' ? tx('Ninguém venceu') : tx('Terminou')}: ${p.modo === 'disputa' ? p.jogadores.map((j, i) => `${nomeDe(j)} ${p.pontos[i]}`).join(', ') : tx`${p.pontos[0]} pontos`}`;
    mostra(true, el('h2', {}, tx('Estatísticas')), el('div', { class: 'lado quem' }, [...nomes, null].map(q => el('button', { class: q === quem ? 'on' : '', 'aria-pressed': String(q === quem), onclick: () => { quem = q; pinta(); } }, q ? nomeDe(q) : tx('Todos')))), quem ? el('button', { onclick: () => perfil(quem) }, tx('Ver o perfil e as medalhas')) : null,
      !c.partidas ? el('p', {}, tx('Nenhuma partida registrada ainda.')) : [el('table', { class: 'pts' }, linhas.map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b))))), quem ? null : el('p', { class: 'peq' }, tx('Numa partida com vários jogadores, cada um conta a sua parte.')),
        ...(quem ? [] : tabela(tx('Por pessoa'), c.pessoas, nomeDe)), ...tabela(tx('Por herói'), c.herois, h => nm(`heroi:${h}`)), ...tabela(tx('Por cenário'), c.cenarios, x => nm(`cenario:${x}`)),
        el('h3', {}, tx('Últimas partidas')), el('ul', { class: 'peq' }, ult.map(p => el('li', {}, el('b', {}, nm(`cenario:${p.cenario}`)), ` · ${MODOS[p.modo][0]()} · ${p.jogadores.map((j, i) => `${nomeDe(j)} (${nm(`heroi:${p.herois[i]}`)})`).join(', ')} · ${fimDe(p)} · ${ha(p.ts)}`)))].flat());
  }; pinta();
}
// ---------- desafio da semana ----------
const kDesafio = 'mk_jogo_desafio', kQuadros = 'mk_jogo_quadros'; let filaDesafio = Promise.resolve();
const nomeDesafio = f => `${nm(`cenario:${f.cenario}`)} · ${nm(`heroi:${f.heroi}`)}`, vence = x => x.venceu ? tx('Vitória') : tx('Derrota'), quantos = n => Math.abs(n) === 1 ? tx`${n} ponto` : tx`${n} pontos`;
const falta = n => { const h = Math.max(0, Desafio.fimDe(n) - Date.now()) / 36e5; return h >= 48 ? tx`Acaba em ${Math.floor(h / 24)} dias` : h >= 2 ? tx`Acaba em ${Math.floor(h)} horas` : tx('Acaba em menos de 2 horas'); };
/** Grava em desafios/<semana>_<apelido> o meu melhor resultado da semana, se mudou. Se falhar, a lista de partidas tenta de novo. */
function registraDesafio(l) {
  const f = filaDesafio.then(async () => {
    const n = Desafio.semanaDe(Date.now()), login = S?.login, m = login && Desafio.melhor(l, n, login); if (!m) return; const marca = [login, n, m.venceu, m.pontos].join(' '); if (localStorage.getItem(kDesafio) === marca) return;
    const c = `desafios/${n}_${login}`, a = await Conta.leDoc(c), x = Desafio.atualiza(a, m); if (x) await Conta.gravaDoc(c, { semana: n, login, ...x }, a?.versao ?? null); localStorage.setItem(kDesafio, marca);
  }); filaDesafio = f.catch(() => {}); return f;
}
const guardaQuadros = novos => { const g = JSON.parse(localStorage.getItem(kQuadros) || '{}'); for (const [n, l] of novos) if (Date.now() > Desafio.fimDe(n) + 36e5) g[n] = l; localStorage.setItem(kQuadros, JSON.stringify(g)); };
const linhaQuadro = ({ semana, login, venceu, pontos, ts }) => ({ semana, login, venceu, pontos, ts });
/** Os resultados de uma semana. As que já acabaram não mudam mais, então ficam guardadas no aparelho. */
async function quadro(n) { const g = JSON.parse(localStorage.getItem(kQuadros) || '{}'); if (g[n]) return g[n]; const l = (await Conta.consulta('desafios', 'semana', n)).map(linhaQuadro); guardaQuadros([[n, l]]); return l; }
/** Todas as semanas que já acabaram, para as medalhas. */
async function quadrosFeitos() {
  const g = JSON.parse(localStorage.getItem(kQuadros) || '{}'), ns = Array.from({ length: Desafio.semanaDe(Date.now()) - 1 }, (_, i) => i + 1), sem = ns.filter(n => !g[n]); if (sem.length <= 3) return Promise.all(ns.map(async n => [n, await quadro(n)]));
  const l = (await Conta.colecao('desafios')).map(linhaQuadro), r = ns.map(n => [n, l.filter(x => x.semana === n)]); guardaQuadros(r); return r;
}
const emCurso = (l, n) => l.find(d => d.desafio === n && d.estado === 'jogando' && d.jogadores[0].login === S.login);
/** O quadro da semana, sempre aberto na tela inicial. A lista de partidas se refaz a cada poucos segundos; a classificação só é lida de novo depois de VALE_QUADRO. */
const placarTopo = el('div', {}), placarTab = el('div', { id: 'placarTab' }), placar = el('aside', { id: 'placar' }, placarTopo, placarTab), VALE_QUADRO = 18e4; let lido3 = { n: 0, ts: 0 };
function pintaPlacar(l) {
  const n = Desafio.semanaDe(Date.now()), m = Desafio.melhor(l, n, S.login);
  troca(placarTopo, el('h2', {}, icone('trofeu'), tx`Desafio da semana ${n}`), el('div', {}, nomeDesafio(Desafio.desafio(n))), el('div', { class: 'peq' }, `${falta(n)} · ${m ? tx`Seu melhor: ${vence(m)}, ${quantos(m.pontos)}` : emCurso(l, n) ? tx('Sua tentativa está em andamento') : tx('Você ainda não tentou')}`), el('button', { id: 'bDesafio', onclick: () => abreDesafio(n) }, tx('Abrir o desafio')), el('h3', {}, tx('Classificação')));
  if (lido3.n === n && lido3.l) troca(placarTab, tabelaDesafio(lido3.l, false));
}
async function lePlacar(agora) {
  const n = Desafio.semanaDe(Date.now()); if (!agora && lido3.n === n && Date.now() - lido3.ts < VALE_QUADRO) return; lido3 = { n, ts: Date.now(), l: lido3.n === n ? lido3.l : null }; if (!lido3.l) troca(placarTab, el('p', { class: 'peq', role: 'status' }, tx('Carregando…')));
  try { const l = await quadro(n); if (lido3.n !== n) return; lido3.l = l; troca(placarTab, tabelaDesafio(l, false)); } catch (e) { if (!lido3.l) troca(placarTab, el('p', { class: 'errada' }, tx(e.message)), el('button', { onclick: () => lePlacar(true) }, tx('Tentar de novo'))); }
}
// ---------- novidades de cada versão ----------
const kNovidades = 'mk_jogo_novidades', novidades = el('aside', { id: 'novidades' });
const listaNovidades = () => { const i = idioma() === 'en' ? 1 : 0, bloco = (c, t, l) => l ? [el('b', { class: `tipo ${c}` }, t), el('ul', {}, l.map(x => el('li', {}, x[i])))] : []; return NOVIDADES.map(x => el('section', { class: x.v === VERSAO ? 'atual' : '' }, el('h3', {}, tx`Versão ${x.v}`, el('small', {}, new Date(`${x.data}T12:00`).toLocaleDateString(i ? 'en-US' : 'pt-BR', { day: 'numeric', month: 'short' }))), ...bloco('novo', tx('Novo'), x.novo), ...bloco('corrigido', tx('Corrigido'), x.corrigido))); };
const ladosAbertos = matchMedia('(min-width:1100px)'), viuNovidades = () => { localStorage.setItem(kNovidades, VERSAO); $('#versao')?.classList.remove('nova'); $('#bNovidades')?.classList.remove('nova'); $('#bMais')?.classList.remove('nova'); };
function abreNovidades() { viuNovidades(); mostra(false, el('div', { id: 'dNovidades' }, el('h2', {}, tx('Novidades')), ...listaNovidades())); }
function pintaNovidades() { if (novidades.lang !== idioma()) { novidades.lang = idioma(); troca(novidades, el('h2', {}, tx('Novidades')), ...listaNovidades()); } const nova = localStorage.getItem(kNovidades) !== VERSAO; if (nova && ladosAbertos.matches) viuNovidades(); else $('#versao')?.classList.toggle('nova', nova); return nova && !ladosAbertos.matches; }
$('#versao')?.addEventListener('click', () => { if (!ON && S) abreNovidades(); });
function tabelaDesafio(l, acabou) {
  if (!l.length) return el('p', {}, acabou ? tx('Ninguém terminou este desafio.') : tx('Ninguém terminou ainda.'));
  return el('table', { class: 'pts est quadro' }, el('tr', {}, ['', '', tx('Resultado'), tx('Pontos')].map(x => el('th', { scope: 'col' }, x))), Desafio.classifica(l).map(x => el('tr', { class: x.login === S.login ? 'eu' : '' }, el('td', {}, acabou && Desafio.medalhaDe(x) || (x.lugar ? String(x.lugar) : '–')), el('td', {}, x.login === Desafio.ROBO ? el('button', { class: 'lk', 'data-robo': x.semana, 'data-pts': x.pontos, 'aria-haspopup': 'true' }, icone('robo'), nomeDe(x.login)) : el('button', { class: 'lk', 'data-perfil': x.login, onclick: () => perfil(x.login) }, nomeDe(x.login))), el('td', {}, vence(x)), el('td', {}, String(x.pontos)))));
}
// ---------- o robô que treina ----------
// Passar o mouse mostra a explicação; clicar ou tocar deixa ela aberta. Os números vêm de robo/cavaleiro_bot, gravados pelo treino, e só são lidos quando alguém pergunta.
const baloes = { el: null, fixo: false, n: null, ts: 0 };
const milhar = n => n.toLocaleString(idioma() === 'pt' ? 'pt-BR' : 'en-US');
function textoRobo(semana, r, pts) {
  return [el('b', {}, tx('Eu sou um robô')), el('p', {}, tx('Não sou uma pessoa: treino todos os dias para, um dia, ser um adversário de vocês.')),
    r?.partidas ? el('p', {}, tx`Já joguei ${milhar(r.partidas)} partidas de treino.`) : null,
    // O resultado que está na classificação e a média dos testes são números diferentes: o texto diz os dois.
    el('p', {}, semana === Desafio.semanaDe(Date.now()) ? tx`Meu melhor resultado nesta semana foi ${pts} pontos.` : tx`Meu melhor resultado naquela semana foi ${pts} pontos.`, r?.testes && r.semana === semana ? ` ${tx`Nos testes, faço uns ${r.media} em média.`}` : null),
    r?.testes && r.semana === semana ? el('p', {}, r.vitorias ? tx`Nas últimas ${r.testes} partidas de teste, venci ${r.vitorias}.` : tx`Nas últimas ${r.testes} partidas de teste, não venci nenhuma.`) : null,
    el('p', { class: 'peq' }, tx('Não ocupo lugar na classificação nem ganho medalha.'))];
}
function fechaRobo() { baloes.el?.remove(); baloes.el = null; baloes.fixo = false; }
function abreRobo(b, fixo) {
  if (baloes.el && baloes.de === b) { baloes.fixo ||= fixo; return; } fechaRobo(); const semana = +b.dataset.robo, e = el('div', { id: 'balaoRobo', role: 'status' }), poe = () => { const a = b.getBoundingClientRect(), h = e.offsetHeight, w = e.offsetWidth; e.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, a.left))}px`; e.style.top = `${a.bottom + h + 14 > innerHeight && a.top - h - 6 > 8 ? a.top - h - 6 : Math.max(8, Math.min(innerHeight - h - 8, a.bottom + 6))}px`; }, pinta = () => { troca(e, ...textoRobo(semana, baloes.n, b.dataset.pts)); poe(); };
  (b.closest('dialog') ?? document.body).append(e); Object.assign(baloes, { el: e, de: b, fixo, poe }); pinta();
  if (Date.now() - baloes.ts > 6e5) { baloes.ts = Date.now(); Conta.leDoc(`robo/${Desafio.ROBO}`).then(r => { baloes.n = r; if (e.isConnected && b.isConnected) pinta(); }).catch(x => { baloes.ts = 0; console.warn('robô', x.message); }); }
}
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('[data-robo]'); if (b) abreRobo(b, false); else if (!baloes.fixo && !e.target.closest?.('#balaoRobo')) fechaRobo(); });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-robo]'); if (!b) { if (!e.target.closest?.('#balaoRobo')) fechaRobo(); } else if (baloes.fixo) fechaRobo(); else abreRobo(b, true); });
addEventListener('keydown', e => { if (e.key === 'Escape' && baloes.el) { e.preventDefault(); e.stopPropagation(); fechaRobo(); } }, true); addEventListener('scroll', e => { const b = baloes.de; if (!baloes.el || baloes.el.contains(e.target) || !b.isConnected) return; const a = b.getBoundingClientRect(); if (a.bottom < 0 || a.top > innerHeight) fechaRobo(); else baloes.poe(); }, true); // acompanha a lista enquanto ela rola
/** O desafio de uma semana: as escolhas prontas, o botão de jogar e a classificação. */
async function abreDesafio(n) {
  const agora = Desafio.semanaDe(Date.now()), f = Desafio.desafio(n), acabou = n < agora, extras = f.extras.map(x => NOME_PACOTE[x]()[0]), quadroEl = el('div', { id: 'quadro' }, el('p', { role: 'status' }, tx('Carregando…'))), jogar = el('div', {});
  const volk = ehVolk(f.cenario) ? [f.versao === 'blitz' ? tx('Blitz') : tx('Épica'), tx`força ${NIVEIS_VOLK[f.combate]()}`, tx`pressa ${CORRIDAS_VOLK[f.corrida]()}`].join(', ') : null, ate = new Date(Desafio.fimDe(n) - 1).toLocaleString(idioma() === 'pt' ? 'pt-BR' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  mostra(false, el('h2', {}, `🏆 ${tx`Desafio da semana ${n}`}`), agora > 1 ? el('div', { class: 'lado' }, el('button', { id: 'dAntes', disabled: n <= 1, onclick: () => abreDesafio(n - 1) }, tx('‹ Semana anterior')), el('button', { id: 'dDepois', disabled: !acabou, onclick: () => abreDesafio(n + 1) }, tx('Próxima semana ›'))) : null,
    el('div', { class: 'quemfoi' }, foto(`heroi:${f.heroi}`), el('div', {}, el('h3', {}, nm(`cenario:${f.cenario}`)), el('p', {}, tx`Solo, com ${nm(`heroi:${f.heroi}`)}`), volk ? el('p', { class: 'peq' }, tx`Volkare: ${volk}`) : null, el('p', { class: 'peq' }, extras.length ? tx`Com ${extras.join(', ')}` : tx('Só o jogo base')))),
    el('p', {}, frase(`${cartas.get(`cenario:${f.cenario}`).estrutura.purpose}.`)), el('p', {}, el('b', {}, acabou ? tx('Este desafio já acabou.') : tx`Vale até ${ate}.`)), jogar,
    el('details', {}, el('summary', {}, tx('Como funciona')), el('ul', { class: 'peq' }, [tx('O cenário, o herói e as opções são os mesmos para todos. O mapa e as cartas são sorteados em cada partida.'), tx('Pode tentar quantas vezes quiser. Só o seu melhor resultado aparece.'), tx('Vitória vem sempre antes de derrota. Depois, conta quem fez mais pontos.'), tx('Desistir conta como derrota, com os pontos que a partida daria ali.'), tx('Só vale a partida que terminar antes do fim da semana.'), tx('Quando a semana acaba, quem venceu e ficou nos três primeiros lugares ganha medalha no perfil. Empate divide o lugar, e derrota não dá medalha.'), tx('O robô joga para treinar: aparece na classificação, mas não ocupa lugar nem ganha medalha.')].map(x => el('li', {}, x)))),
    el('h3', {}, tx('Classificação')), quadroEl);
  const aqui = () => $('#dlg').open && quadroEl.isConnected, erra = e => aqui() && troca(quadroEl, el('p', { class: 'errada' }, tx(e.message)), el('button', { onclick: () => abreDesafio(n) }, tx('Tentar de novo')));
  try {
    if (!acabou) { const l = await O.lista(); if (!aqui()) return; const c = emCurso(l, n); if (ON?.d.desafio !== n || ON.d.estado !== 'jogando') { const b = el('button', { class: 'pri', id: 'dJoga', onclick: faz(() => b, async () => { if (Desafio.semanaDe(Date.now()) !== n) return abreDesafio(n + 1); if (ON) await envia(); if (c) await abre(c.id); else await criaPartida(f, {}, [], { desafio: n }); $('#dlg').close(); }) }, c ? tx('Continuar a minha tentativa') : l.some(d => d.desafio === n && O.TERMINADA.includes(d.estado) && d.jogadores[0].login === S.login) ? tx('Tentar de novo') : tx('Começar o desafio')); troca(jogar, b, c ? el('p', { class: 'peq' }, tx('Para recomeçar, termine esta ou desista dela no menu da partida.')) : null); } await registraDesafio(l).catch(e => console.warn('desafio', e.message)); }
    const q = await quadro(n); if (aqui()) troca(quadroEl, tabelaDesafio(q, acabou));
  } catch (e) { erra(e); }
}
/** No resumo de uma tentativa: grava o resultado e diz em que lugar ela deixou você. */
function noDesafio(d) {
  const n = d.desafio, p = el('p', { role: 'status' }), agora = Desafio.semanaDe(Date.now()), box = el('div', { id: 'rDesafio' }, el('b', {}, `🏆 ${tx`Desafio da semana ${n}`}`), p, el('button', { onclick: () => abreDesafio(n) }, tx('Ver a classificação')));
  if (d.ts >= Desafio.fimDe(n)) p.textContent = tx('A semana acabou antes de esta partida terminar, então ela não entra na classificação.'); else if (n === agora) { p.textContent = tx('Gravando o resultado…'); (async () => { try { await envia(); if (temPend()) throw new Error('Sem conexão'); await registraDesafio(await O.lista()); const x = Desafio.classifica(await quadro(n)).find(x => x.login === S.login); p.textContent = x ? tx`Você está em ${x.lugar}º lugar. Seu melhor: ${vence(x)}, ${quantos(x.pontos)}.` : ''; } catch (e) { console.warn('desafio', e.message); p.textContent = tx('Não consegui gravar agora. Abra a lista de partidas com conexão antes do fim da semana, e o resultado entra.'); } })(); }
  return box;
}
// ---------- conquistas ----------
const kFatos = l => `mk_jogo_fatos_${l}`, FATOS = 1; // some 1 em FATOS quando os fatos de uma partida ganharem um campo novo: todas são refeitas
let minhas = null, filaConq = Promise.resolve(); // { login, feitas, numeros, versao }: as minhas conquistas, como estão gravadas
async function leMinhas() { const login = S.login, d = await Conta.leDoc(`conquistas/${login}`); return minhas = { login, ...Conquistas.le(d), versao: d?.versao ?? null }; }
/** Refaz uma partida que acabou e tira dela o que as conquistas olham. Se não der para refazer, fica só com o resultado gravado. */
async function fatosDe(d) {
  const eu = d.jogadores.findIndex(j => j.login === S.login), base = { v: FATOS, partida: d.id, ts: d.ts, modo: d.modo, cenario: d.config.cenario, heroi: d.jogadores[eu].heroi, ...(d.desafio && d.estado === 'fim' && d.ts < Desafio.fimDe(d.desafio) ? { semana: d.desafio } : {}) };
  try { const D = await dadosDe(d.dados), p = new (await motorDe(d.config.v))(D, d.config, d.respostas), f = Conquistas.fatos(p, eu); return { ...base, ...f, venceu: d.estado === 'fim' && f.venceu }; }
  catch (e) { if (e.cod !== undefined) throw e; console.warn('conquistas', d.id, e.message); const x = Placar.ficha(d); return { ...base, venceu: x.vencedores.includes(S.login), total: x.pontos[eu] ?? 0, nivel: x.nivel[eu] ?? 0 }; }
}
/** Grava e avisa o que for novo. Outro aparelho pode ter gravado no meio: aí lê de novo e junta. */
async function ganha(b) {
  for (let n = 0; ; n++) {
    if (minhas?.login !== S.login || n) await leMinhas(); const j = Conquistas.junta(minhas, b); if (!j.mudou) return [];
    try { const versao = await Conta.gravaDoc(`conquistas/${minhas.login}`, { ...Conquistas.grava(j), ts: Date.now() }, minhas.versao); minhas = { login: minhas.login, feitas: j.feitas, numeros: j.numeros, versao }; anuncia(j.novas); return j.novas; } catch (e) { if (n >= 2 || ![403, 409].includes(e.cod)) throw e; }
  }
}
const naFila = f => { const r = filaConq.then(f); filaConq = r.catch(() => {}); return r; };
/** Confere todas as minhas partidas que acabaram. Cada uma só é refeita uma vez neste aparelho. */
const apura = l => naFila(async () => {
  if (!S) return; const login = S.login, k = kFatos(login), antes = JSON.parse(localStorage.getItem(k) || '{}'), g = {}; let mudou = false;
  for (const d of l) { if (!(d.estado === 'fim' || (d.estado === 'encerrada' && d.desistiu)) || !d.jogadores.some(j => j.login === login)) continue; const a = antes[d.id]; if (a?.v === FATOS && a.ts === d.ts) { g[d.id] = a; continue; } g[d.id] = await fatosDe(d); mudou = true; await new Promise(r => setTimeout(r)); if (S?.login !== login) return; }
  if (mudou) localStorage.setItem(k, JSON.stringify(g)); if (!Object.keys(g).length) return; const ouros = Desafio.semanaDe(Date.now()) > 1 ? await quadrosFeitos().then(q => Desafio.medalhas(q, login).filter(m => m.lugar === 1).length, () => 0) : 0;
  await ganha(Conquistas.avalia(Object.values(g), { ouros }));
});
/** Durante a partida: um feito vale quando não dá mais para voltar atrás nele. */
function vigia() {
  const on = ON; if (!on || on.d.estado !== 'jogando' || P.fim) return; const agora = Conquistas.vivas(Conquistas.fatos(P, on.eu)); on.vivas ??= new Map();
  for (const id of on.vivas.keys()) if (!agora.includes(id)) on.vivas.delete(id); for (const id of agora) if (!on.vivas.has(id)) on.vivas.set(id, P.respostas.length);
  const firme = P.limiteDe(on.eu), l = agora.filter(id => on.vivas.get(id) <= firme && !on.contei?.has(id)); if (!l.length) return; on.contei ??= new Set(); for (const id of l) on.contei.add(id);
  naFila(() => ganha({ feitas: l.map(id => ({ id, ts: Date.now(), partida: on.id })), numeros: {} })).catch(e => { console.warn('conquistas', e.message); setTimeout(() => { for (const id of l) on.contei.delete(id); }, 3e4); });
}
// ---------- notificações dentro do jogo ----------
const faixas = []; let faixaAberta = false;
/** Uma faixa no alto da tela, por cima de tudo, que some sozinha. Uma por vez. */
function notifica(icone, titulo, texto) { faixas.push([icone, titulo, texto]); if (!faixaAberta) proximaFaixa(); }
function proximaFaixa() {
  const x = faixas.shift(), e = $('#faixa') ?? document.body.appendChild(el('div', { id: 'faixa', role: 'status', 'aria-live': 'polite', popover: 'manual', onclick: () => fechaFaixa() })); faixaAberta = !!x; if (!x) return; const [i, t, s] = x;
  troca(e, el('span', { class: 'med', 'aria-hidden': 'true' }, i), el('span', {}, el('b', {}, t), el('div', {}, s))); e.classList.add('on'); sobeFaixa(); Som.toca('cristal'); clearTimeout(e.t); e.t = setTimeout(fechaFaixa, 6500);
}
function fechaFaixa() { const e = $('#faixa'); clearTimeout(e.t); e.classList.remove('on'); if (e.matches?.(':popover-open')) e.hidePopover(); setTimeout(proximaFaixa, 350); }
/** Uma janela que abre depois ficaria por cima da faixa: a faixa sobe de novo. */
function sobeFaixa() { const e = $('#faixa'); if (!e?.showPopover || !e.classList.contains('on')) return; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); }
new MutationObserver(l => { if (l.some(m => m.target.open)) sobeFaixa(); }).observe($('#dlg'), { attributes: true, attributeFilter: ['open'] });
function anuncia(novas) {
  if (!novas.length) return; const cs = novas.map(x => Conquistas.conquista(x.id)); if (cs.length > 2) return notifica('🏅', tx`${cs.length} conquistas novas!`, tx`${cs.map(c => c.nome()).join(', ')}. Veja no seu perfil.`);
  for (const c of cs) notifica(c.icone, tx`Conquista: ${c.nome()}`, c.texto());
}
const kSemana = l => `mk_jogo_semana_${l}`, NOME_MEDALHA = { 1: () => tx('Ouro'), 2: () => tx('Prata'), 3: () => tx('Bronze') }; let olhaSemana = 0;
/** Quando a semana acaba, quem participou vê como ficou: numa janela, na lista de partidas, ou na faixa, se estiver jogando. */
async function avisaSemana() {
  if (!S || document.hidden || Date.now() < olhaSemana) return; const login = S.login, n = Desafio.semanaDe(Date.now()) - 1; if (n < 1 || +(localStorage.getItem(kSemana(login)) ?? 0) >= n || (ON && ON.avisouSemana === n)) return;
  if (!ON && (!emLobby || document.querySelector('dialog[open]'))) return; olhaSemana = Date.now() + 6e4; const q = Desafio.classifica(await quadro(n)), x = q.find(x => x.login === login); if (S?.login !== login) return; if (!x) return localStorage.setItem(kSemana(login), n);
  const med = Desafio.medalhaDe(x), lugar = tx`${x.lugar}º lugar de ${q.filter(y => y.lugar).length}`, res = `${vence(x)}, ${quantos(x.pontos)}`; olhaSemana = 0;
  if (ON) { ON.avisouSemana = n; return notifica(med ?? '🏆', tx`O desafio da semana ${n} acabou`, `${lugar} · ${res}`); } if (!emLobby || document.querySelector('dialog[open]')) return;
  localStorage.setItem(kSemana(login), n); mostra(false, el('div', { id: 'fimSemana' }, el('h2', {}, tx`O desafio da semana ${n} acabou`), el('p', {}, nomeDesafio(Desafio.desafio(n))), el('div', { class: 'medalhao', 'aria-hidden': 'true' }, med ?? '🏆'), el('p', { class: 'total' }, el('b', {}, String(x.pontos)), ` ${Math.abs(x.pontos) === 1 ? tx('ponto') : tx('pontos')}`), el('p', {}, `${vence(x)} · ${lugar}`), med ? el('p', {}, tx`Você ganhou a medalha de ${NOME_MEDALHA[x.lugar]().toLowerCase()}! Ela já está no seu perfil.`) : null, el('button', { onclick: () => abreDesafio(n) }, tx('Ver a classificação')), el('button', { class: 'pri', onclick: () => abreDesafio(n + 1) }, tx('Ver o desafio desta semana'))));
}
/** No resumo da partida: as conquistas que vieram dela. */
function conquistasDaPartida(id) {
  const box = el('div', { id: 'rConq', role: 'status' }); (async () => { try { await envia(); if (temPend()) return; await apura(await O.lista()); const l = (minhas?.feitas ?? []).filter(x => x.partida === id); if (l.length) troca(box, el('h3', {}, tx('Conquistas desta partida')), listaConquistas(l.map(x => [Conquistas.conquista(x.id)]))); } catch (e) { console.warn('conquistas', e.message); } })(); return box;
}
const listaConquistas = l => el('ul', { class: 'conquistas' }, l.map(([c, nota, falta]) => el('li', { class: falta ? 'falta' : '', 'data-conquista': c.id }, el('span', { class: 'med', 'aria-hidden': 'true' }, c.icone), el('span', {}, el('b', {}, c.nome()), el('div', { class: 'peq' }, c.texto()), nota ? el('div', { class: 'peq' }, nota) : null))));
// ---------- perfil ----------
/** O perfil de uma pessoa: as medalhas e os números principais. Qualquer um pode ver o de todos. */
async function perfil(login) {
  const cab = el('h2', {}, nomeDe(login)); mostra(false, cab, el('p', { role: 'status' }, tx('Carregando…'))); let ms, c, cq, gente;
  try { await registro; if (login === S.login) await filaConq; const [q, l, d] = await Promise.all([quadrosFeitos(), Conta.estatisticas(), Conta.leDoc(`conquistas/${login}`)]); cq = Conquistas.le(d); gente = Placar.pessoasDe(l).filter(x => x !== login); ms = Desafio.medalhas(q, login); c = Placar.conta(l, login); } catch (e) { return cab.isConnected && mostra(false, cab, el('p', { class: 'errada' }, tx(e.message))); }
  if (!$('#dlg').open || !cab.isConnected) return; const fim = c.vitorias + c.derrotas, tem = new Map(cq.feitas.map(x => [x.id, x])), dia = ts => new Date(ts).toLocaleDateString(idioma() === 'pt' ? 'pt-BR' : 'en-US'), feitas = Conquistas.LISTA.filter(x => tem.has(x.id)).sort((a, b) => tem.get(b.id).ts - tem.get(a.id).ts), faltam = Conquistas.LISTA.filter(x => !tem.has(x.id));
  mostra(false, cab, el('h3', {}, tx('Medalhas')), ms.length ? el('div', { class: 'medalhas' }, ms.map(m => el('button', { 'data-semana': m.semana, onclick: () => abreDesafio(m.semana) }, el('span', { class: 'med' }, Desafio.MEDALHA[m.lugar]), el('span', {}, el('b', {}, `${NOME_MEDALHA[m.lugar]()} · ${tx`Semana ${m.semana}`}`), el('div', { class: 'peq' }, nomeDesafio(Desafio.desafio(m.semana))))))) : el('p', { class: 'peq' }, tx('Nenhuma medalha ainda. Quem vence um desafio da semana e fica nos três primeiros lugares ganha uma quando a semana acaba.')),
    el('h3', {}, tx`Conquistas: ${feitas.length} de ${Conquistas.LISTA.length}`), feitas.length ? listaConquistas(feitas.map(x => [x, dia(tem.get(x.id).ts)])) : el('p', { class: 'peq' }, tx('Nenhuma conquista ainda.')), faltam.length ? el('details', { id: 'pFaltam' }, el('summary', {}, tx`Ainda faltam ${faltam.length}`), listaConquistas(faltam.map(x => [x, x.alvo > 1 && cq.numeros[x.id] ? tx`${cq.numeros[x.id]} de ${x.alvo}` : null, true]))) : null,
    el('h3', {}, tx('Partidas')), el('table', { class: 'pts' }, [[tx('Partidas começadas'), c.partidas], [tx('Vitórias'), fim ? tx`${c.vitorias} de ${fim} (${Math.round(100 * c.vitorias / fim)}%)` : '–'], [tx('Melhor pontuação'), c.melhor ?? '–'], ...(c.herois.length ? [[tx('Herói mais jogado'), nm(`heroi:${c.herois[0].nome}`)]] : [])].map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b))))), el('button', { onclick: () => estatisticas(login) }, tx('Ver todas as estatísticas')), gente.length ? [el('h3', {}, tx('Perfil de outros jogadores')), el('div', { class: 'lado quem', id: 'pOutros' }, gente.map(x => el('button', { 'data-perfil': x, onclick: () => perfil(x) }, nomeDe(x))))] : []);
}
/** Pacotes de peças que entram em qualquer cenário: nome e o que trazem. */
const NOME_PACOTE = { cartas: () => [tx('Cartas novas'), tx('Ações Avançadas, Artefatos e Feitiços')], units: () => [tx('Units novas'), tx('Thugs, Magic Familiars, Heroes, Delphana Masters e outras')], inimigos: () => [tx('Inimigos novos'), tx('fichas da Lost Legion em todas as pilhas')], tiles: () => [tx('Tiles novos'), tx('muralhas, Maze, Labyrinth, Refugee Camp e Deep Mine')], tezla: () => [tx('Shades of Tezla'), tx('inimigos de facção e as fichas de recompensa deles')], dragao: () => [tx('Apocalypse Dragon'), tx('Oasis, Ziggurat e Pyramid, com armadilhas e inimigos possuídos')], acampamento: () => [tx('Acampamento de Volkare'), tx('entra no sorteio das cities e pode aparecer no lugar de uma')], emboscada: () => [tx('Ambush'), tx('inimigos rampaging revelados na partida atacam a até 2 espaços')], perseguicao: () => [tx('Pursuit'), tx('inimigos rampaging perseguem quem revelou o tile deles')], nivel3: () => [tx('Começar no Level 3'), tx('cada um monta o seu herói com 18 de Influence')], cavalos: () => [tx('Cavalos dos cavaleiros'), tx('cada cavaleiro traz um monstro marrom que luta junto')], duelo: () => [tx('Combate entre jogadores'), tx('parar no espaço de outro jogador é atacá-lo')], quests: () => [tx('Quests'), tx('missões do Apocalypse Dragon: uma oferta de cartas com etapas que dão prêmios e pontos')], quests_fas: () => [tx('Quests de fãs'), tx('100 cartas compradas em Villages, Monasteries e Cities, que ficam na sua mão até você cumprir')] };
const comDuelo = f => COM_DUELO.includes(f.cenario) || f.extras.includes('duelo');
const COM_CAV = ['against_the_horsemen', 'apocalypse_is_here'];
/**
 * Nova partida em etapas: só uma fica aberta, e escolher nela abre a próxima. As outras viram uma linha com o que está
 * escolhido, que reabre ao toque. Tudo tem um valor de partida, então dá para começar a qualquer momento.
 */
function nova() {
  emLobby = false; const v = $('#vInicio'), f = { modo: 'solo', cenario: 'first_reconnaissance', n: 1, heroi: 'goldyx', versao: 'epic', combate: 0, corrida: 0, extras: (JSON.parse(localStorage.getItem('mk_jogo_extras') || '[]')).filter(x => PACOTES.includes(x) || VARIANTES.includes(x)) };
  const feitas = new Set(); let aberta = 'modo', ns = [1], solta = 0;
  const acerta = () => { const [, m, cs] = MODOS[f.modo]; if (!cs.includes(f.cenario)) { f.cenario = cs[0]; feitas.delete('cenario'); } ns = jogosDe(f.cenario, m, f.versao).map(g => g.players); if (!ns.includes(f.n)) { f.n = ns[0]; feitas.delete('jogadores'); } };
  const muda = x => { Object.assign(f, x); acerta(); pintaNova(); };
  /** Um toque duplo não pode escolher também na etapa que acabou de aparecer. */
  const toque = fn => () => { if (performance.now() > solta) fn(); };
  const vai = id => { aberta = id; solta = performance.now() + 350; pintaNova(); const e = v.querySelector('.etapa.aberta') ?? $('#criar'); (e.querySelector?.('h3') ?? e).focus({ preventScroll: true }); e.scrollIntoView({ behavior: parado.matches ? 'auto' : 'smooth', block: 'start' }); };
  /** Fecha a etapa e abre a próxima que falta. Mudar o cenário refaz as escolhas que dependem dele. */
  const segue = (id, x = {}) => { if (id === 'cenario' && x.cenario !== f.cenario) for (const y of ['jogadores', 'versao', 'combate', 'corrida']) feitas.delete(y); Object.assign(f, x); acerta(); feitas.add(id); const l = etapas().map(e => e.id), i = l.indexOf(id); vai([...l.slice(i + 1), ...l.slice(0, i)].find(y => !feitas.has(y)) ?? null); };
  const op = (on, clica, ...t) => el('button', { class: on ? 'on' : '', 'aria-pressed': String(on), onclick: toque(clica) }, ...t);
  const liga = x => { const [n, d] = NOME_PACOTE[x](), on = f.extras.includes(x), b = op(on, () => muda({ extras: [...PACOTES, ...VARIANTES].filter(y => (y === x) !== f.extras.includes(y)) }), `${on ? '✓ ' : ''}${n}`, el('div', { class: 'peq' }, d)); b.dataset.pacote = x; return b; };
  const cen = c => { const b = op(c === f.cenario, () => segue('cenario', { cenario: c }), nm(`cenario:${c}`), FAS.includes(c) ? seloFas(AUTOR[c]) : null, el('div', { class: 'peq' }, frase(`${cartas.get(`cenario:${c}`).estrutura.purpose}.`))); b.dataset.cen = c; return b; };
  const continua = id => el('button', { class: 'pri continua', onclick: toque(() => segue(id)) }, tx('Continuar'));
  const nomes = l => l.map(x => NOME_PACOTE[x]()[0]).join(', ');
  const regras = () => VARIANTES.filter(x => x !== 'quests_fas' && (x !== 'duelo' || (f.modo === 'disputa' && !COM_DUELO.includes(f.cenario))) && !(x === 'nivel3' && ['lost_relic', 'fast_forwarded_conquest'].includes(f.cenario)) && (x !== 'cavalos' || COM_CAV.includes(f.cenario)) && !(x === 'quests' && QUESTS_CEN.includes(f.cenario)));
  const sobre = () => { const [, m] = MODOS[f.modo], g = jogosDe(f.cenario, m, f.versao).find(g => g.players === f.n); return el('div', { class: 'sobre' }, el('p', { class: 'peq' }, f.cenario === GUERRA ? tx('Sem limite de Rounds: acaba quando Volkare cai ou chega ao portal. Por enquanto, só no solo e no cooperativo.') : tx`${g.rounds} Rounds${g.city_levels.length ? tx`. Cities de level ${g.city_levels.join(', ')}` : ''}${TEZLA.includes(f.cenario) && /level (\d+)/.test(g.note ?? '') ? tx`. Líder de level ${/level (\d+)/.exec(g.note)[1]}` : ''}${APOC.includes(f.cenario) ? [...(g.note ?? '').matchAll(/(Horsemen|Dragon) de level (\d+)/g)].map(x => x[1] === 'Dragon' ? tx`. Cabeças do Dragon no level ${x[2]}` : tx`. Cavaleiros no level ${x[2]}`).join('') : ''}.${f.modo === 'disputa' ? comDuelo(f) ? tx(' Com combate entre jogadores.') : tx(' Sem combate entre jogadores: dá para ligar nas regras opcionais.') : ''}`), f.modo === 'disputa' && comDuelo(f) ? el('details', {}, el('summary', {}, tx('Combate entre jogadores')), el('ul', { class: 'peq' }, COMO_DUELO().map(x => el('li', {}, x)))) : null,
    BASE.includes(f.cenario) ? el('details', {}, el('summary', {}, tx('Como funciona')), el('ul', { class: 'peq' }, RESUMO_BASE[f.cenario]().map(x => el('li', {}, x)))) : null, f.cenario === 'fury_of_the_dragon' ? el('details', {}, el('summary', {}, tx('Como funciona')), el('ul', { class: 'peq' }, RESUMO_FURIA().map(x => el('li', {}, x)))) : null, FAS.includes(f.cenario) ? el('details', {}, el('summary', {}, tx('Como funciona')), el('ul', { class: 'peq' }, RESUMO[f.cenario]().map(x => el('li', {}, x)))) : null); };
  const etapas = () => { const cs = MODOS[f.modo][2], fas = cs.filter(c => FAS.includes(c)), exp = PACOTES.filter(x => f.extras.includes(x)), reg = regras().filter(x => f.extras.includes(x)), qf = f.extras.includes('quests_fas'); return [
    { id: 'modo', nome: tx('Modo de jogo'), valor: MODOS[f.modo][0](), corpo: () => [el('div', { class: 'lado' }, Object.entries(MODOS).map(([k, [t]]) => op(k === f.modo, () => segue('modo', { modo: k }), t())))] },
    { id: 'cenario', nome: tx('Cenário'), valor: nm(`cenario:${f.cenario}`), fas: FAS.includes(f.cenario), corpo: () => [...cs.filter(c => !FAS.includes(c)).map(cen), ...(fas.length ? [el('h4', {}, tx('Cenários feitos por fãs')), el('p', { class: 'peq' }, tx('Criados pela comunidade. Não fazem parte do jogo oficial.')), ...fas.map(cen)] : [])] },
    ...(ns.length > 1 ? [{ id: 'jogadores', nome: tx('Jogadores'), valor: String(f.n), corpo: () => [el('div', { class: 'lado' }, ns.map(n => op(n === f.n, () => segue('jogadores', { n }), String(n))))] }] : []),
    ...(ehVolk(f.cenario) ? etapasVolk(f, op, segue) : []),
    { id: 'expansoes', nome: tx('Expansões'), valor: !exp.length ? tx('Só o jogo base') : exp.length === PACOTES.length ? tx('Tudo') : nomes(exp), corpo: () => [el('p', { class: 'peq' }, [...APOC, ...QUESTS_CEN].includes(f.cenario) ? tx('Escolha o que entra nesta partida. Os tiles do Apocalypse Dragon entram sempre neste cenário.') : EXIGE[f.cenario] ? tx('Escolha o que entra nesta partida. Os tiles novos e o acampamento de Volkare entram sempre neste cenário.') : tx('Escolha o que entra nesta partida. Tudo se mistura com o jogo base, em qualquer cenário.')), el('div', { class: 'lado' }, op(exp.length === PACOTES.length, () => segue('expansoes', { extras: [...PACOTES, ...VARIANTES.filter(x => f.extras.includes(x))] }), tx('Tudo')), op(!exp.length, () => segue('expansoes', { extras: f.extras.filter(x => !PACOTES.includes(x)) }), tx('Só o jogo base'))), el('div', { class: 'pacotes' }, PACOTES.map(liga)), continua('expansoes')] },
    { id: 'regras', nome: tx('Regras opcionais'), valor: reg.length ? nomes(reg) : tx('Nenhuma'), corpo: () => [el('p', { class: 'peq' }, tx('Vêm dos manuais do jogo base e das expansões.')), el('div', { class: 'pacotes regras' }, regras().map(liga)), continua('regras')] },
    { id: 'fas', nome: tx('Conteúdo de fãs'), valor: qf ? nomes(['quests_fas']) : tx('Nenhum'), fas: qf, corpo: () => [el('p', { class: 'peq' }, seloFas(), ' ', tx('Criado pela comunidade: não faz parte do jogo oficial. Entra em qualquer cenário.')), el('div', { class: 'pacotes' }, liga('quests_fas')), f.extras.includes('quests_fas') ? el('details', {}, el('summary', {}, tx('Como funcionam as Quests de fãs')), el('ul', {}, comoQf().map(x => el('li', { class: 'peq' }, x)))) : null, continua('fas')] },
    { id: 'heroi', nome: tx('Seu herói'), valor: nm(`heroi:${f.heroi}`), fas: HEROIS_FAS.includes(f.heroi), corpo: () => heroisTodos(f.heroi, [...HEROIS, ...HEROIS_FAS], h => { if (performance.now() > solta) segue('heroi', { heroi: h }); }) },
  ]; };
  function pintaNova() {
    const l = etapas(), i = l.findIndex(e => e.id === aberta), c = l.findIndex(e => e.id === 'cenario');
    troca(v, el('h1', {}, tx('Nova partida')), ...l.flatMap((e, k) => [k === i ? el('section', { class: 'etapa aberta', 'data-etapa': e.id }, el('h3', { tabindex: '-1' }, e.nome, el('small', {}, tx`${k + 1} de ${l.length}`)), ...e.corpo().flat()) : el('button', { class: `etapa ${feitas.has(e.id) ? 'feita' : ''}`, 'data-etapa': e.id, 'aria-expanded': 'false', onclick: toque(() => vai(e.id)) }, el('span', {}, e.nome), el('b', {}, e.valor, e.fas ? seloFas() : null)), k === c && (i < 0 || i > c) ? sobre() : null]),
      el('div', { class: 'comeca' }, el('button', { class: 'pri', id: 'criar', onclick: faz(() => $('#criar'), () => criaPartida(f)) }, f.n > 1 ? tx('Criar e esperar jogadores') : tx('Começar')), el('button', { onclick: () => lobby() }, tx('Voltar'))));
  }
  muda({}); scrollTo(0, 0);
}
/** Versão e dificuldade dos cenários do Volkare, com os números das tabelas deles. */
function etapasVolk(f, op, segue) {
  const etapa = (id, nome, l, txt, nota) => ({ id, nome, valor: l[f[id]](), corpo: () => [el('div', { class: 'lado' }, l.map((n, i) => { const b = op(f[id] === i, () => segue(id, { [id]: i }), n(), el('div', { class: 'peq' }, txt(i))); b.dataset[id] = i; return b; })), el('p', { class: 'peq' }, nota)] });
  if (f.cenario === GUERRA) { const N = NIVEIS_GUERRA; return [etapa('combate', tx('Dificuldade'), NIVEIS_VOLK, i => tx`Volkare level ${N.volkare[f.n][i]}, city ${N.city[f.n][i]}, líderes ${N.avatar[f.n][i]}`, tx('O baralho de Volkare tem sempre 12 Wounds. Este cenário sempre usa os tiles da Lost Legion e os inimigos de facção de Shades of Tezla.'))]; }
  const t = cartas.get(`cenario:${f.cenario}`).estrutura.tables.slice(f.versao === 'blitz' && f.cenario === 'volkares_return' ? 2 : 0), VERSOES = [['epic', tx('Épica')], ['blitz', tx('Blitz')]];
  return [...(f.cenario === 'volkares_return' ? [{ id: 'versao', nome: tx('Versão'), valor: VERSOES.find(([k]) => k === f.versao)[1], corpo: () => [el('div', { class: 'lado' }, VERSOES.map(([k, n]) => op(f.versao === k, () => segue('versao', { versao: k }), n)))] }] : []),
    etapa('combate', tx('Força de Volkare'), NIVEIS_VOLK, i => tx`Volkare level ${t[0].rows[i][4 + f.n]}, city ${t[0].rows[i][f.n]}`, tx('Este cenário sempre usa os tiles da Lost Legion.')),
    etapa('corrida', tx('Pressa de Volkare'), CORRIDAS_VOLK, i => tx`${t[1].rows[i][1]} Wounds no baralho dele`, tx('Quanto menos Wounds, mais rápido ele anda.'))];
}
/** Quem começa só se sabe depois de montar a partida. */
async function prepara(d) { O.inicia(d); const p = new (await motorDe(d.config.v))(await dadosDe(d.dados), d.config, d.respostas), a = P; P = p; resumo(d); P = a; return d; }
async function criaPartida(f, config = {}, respostas = [], mais = {}) {
  const guardados = f.extras; if (f.extras && !COM_CAV.includes(f.cenario)) f = { ...f, extras: f.extras.filter(x => x !== 'cavalos') };
  if (f.extras && (f.modo !== 'disputa' || COM_DUELO.includes(f.cenario))) f = { ...f, extras: f.extras.filter(x => x !== 'duelo') };
  if (f.extras && QUESTS_CEN.includes(f.cenario)) f = { ...f, extras: f.extras.filter(x => x !== 'quests') }; // nestes cenários elas entram sempre
  const d = { v: 1, id: O.novoId(), por: S.login, criada: Date.now(), ts: Date.now(), modo: f.modo, vagas: f.n, estado: 'aberta', dados: shaDados, config: { cenario: f.cenario, semente: crypto.getRandomValues(new Uint32Array(1))[0], v: REGRAS, ...([...TEZLA, ...APOC, ...QUESTS_CEN, ...FAS].includes(f.cenario) && f.n > 1 ? { modo: MODOS[f.modo][1] } : {}), ...(f.extras?.length ? { extras: f.extras } : {}), ...(ehVolk(f.cenario) ? { combate: f.combate ?? 0, corrida: f.cenario === GUERRA ? 0 : f.corrida ?? 0, ...(f.versao === 'blitz' && f.cenario === 'volkares_return' ? { versao: 'blitz' } : {}) } : {}), ...config }, jogadores: [{ login: S.login, heroi: f.heroi }], respostas, vez: null, ...mais };
  if (f.extras && !mais.desafio) localStorage.setItem('mk_jogo_extras', JSON.stringify(guardados)); if (f.n === 1) await prepara(d); await O.cria(d); if (f.n === 1) await abre(d.id); else { await lobby(); abreConvite(d); } return d.id;
}
function abreConvite(d) {
  const eu = d.jogadores.some(j => j.login === S.login), c = cartas.get(`cenario:${d.config.cenario}`), livres = [...HEROIS, ...HEROIS_FAS].filter(h => !d.jogadores.some(j => j.heroi === h)); let heroi = livres[0];
  const link = `${location.origin}${location.pathname}#p/${d.id}`, pintaC = () => mostra(false, el('h2', {}, nm(c.key)), FAS.includes(d.config.cenario) ? avisoFas(d.config.cenario) : null, el('p', {}, tx`${MODOS[d.modo][0]()}, ${d.vagas} jogadores. Já entraram: ${d.jogadores.map(j => `${nomeDe(j.login)} (${nm(`heroi:${j.heroi}`)})`).join(', ')}.`), d.config.extras?.length ? el('p', {}, tx`Expansões nesta partida: ${d.config.extras.map(x => NOME_PACOTE[x]()[0]).join(', ')}.`) : null,
    ...(eu ? [el('p', {}, tx('A partida começa sozinha quando a última vaga for ocupada. Quem tiver conta vê o convite na lista de partidas; você também pode mandar o link.')), el('button', { class: 'pri', async onclick(e) { try { await navigator.clipboard.writeText(link); e.target.textContent = tx('Link copiado'); } catch { e.target.textContent = link; } } }, tx('Copiar o link')), el('button', { id: 'larga', onclick: faz(() => $('#larga'), async () => { await O.saiDa(d.id, S.login); $('#dlg').close(); await lobby(); }) }, d.por === S.login ? tx('Cancelar esta partida') : tx('Sair desta partida'))]
      : [el('h3', {}, tx('Escolha o seu herói')), ...heroisTodos(heroi, livres, h => { heroi = h; pintaC(); }), el('button', { class: 'pri', id: 'entra', onclick: faz(() => $('#entra'), async () => { const r = await O.entraNa(d.id, S.login, heroi, prepara); if (r.d.estado === 'jogando') { $('#dlg').close(); await abre(d.id); } else { $('#dlg').close(); await lobby(); } }) }, tx('Entrar na partida'))])); pintaC();
}
async function dadosDe(sha) {
  if (!guardados.has(sha)) { const l = await lerBlob('logica.json', sha, 4); for (const x of l.cartas) x.conjunto = pecas.get(x.item)?.conjunto ?? x.conjunto; guardados.set(sha, l); } return guardados.get(sha);
}
async function abre(id) {
  const { d } = await O.le(id), eu = d.jogadores.findIndex(j => j.login === S.login); if (d.estado === 'aberta') { await lobby(); return abreConvite(d); } if (eu < 0) throw new Error('Você não está nesta partida.');
  dados = await dadosDe(d.dados); cartas = mapaCartas(dados.cartas); let resp = d.respostas; const pend = JSON.parse(localStorage.getItem(kPend(id)) || 'null'), vale = pend && d.estado === 'jogando' && O.junta(pend.base, pend.respostas, d.respostas, pend.mandou) === 'minhas'; if (vale) resp = pend.respostas; else localStorage.removeItem(kPend(id));
  // Partida solo começada antes das regras 13 (Heal guardado), 18 (Underground Attack) ou 19 (menor Fame no solo): a regra nova vale daqui em diante, sem mexer no que já foi jogado.
  for (const [k, v] of [['v13', 13], ['v18', 18], ['v19', 19]]) { if (vale && pend[k] != null) d.config[k] = pend[k]; if (d.estado === 'jogando' && d.vagas === 1 && d.config.v >= 10 && d.config.v < v) d.config[k] ??= resp.length; }
  // Com outros jogadores, refaz até onde você já tinha visto e joga o resto por cima: assim o 3D mostra o que eles fizeram.
  const vi = localStorage.getItem(kVistas(id)), ate = vi !== null && d.jogadores.length > 1 && +vi < resp.length ? +vi : resp.length; antes = null; rastro = {}; M3?.esquece?.();
  try { P = new (await motorDe(d.config.v))(dados, d.config, resp.slice(0, ate)); if (ate < resp.length) { antes = retrato(); for (const x of resp.slice(ate)) joga(x); } } catch (e) { console.error(e); Relato.anotaErro(e); throw Object.assign(new Error('Não consegui refazer esta partida: as regras mudaram desde a última jogada.'), { retrato: Relato.retrato(d, null, { eu, respostas: resp, enviadas: d.respostas.length, aparelho: aparelho() }) }); }
  if (ON?.id !== id) modo = sem3d ? 'fotos' : '3d';
  const visto = localStorage.getItem(kVisto(id)); ON = { id, d, eu, base: [...d.respostas], mandou: null, novas: visto !== null && d.jogadores.length > 1 && +visto < P.log.length ? P.log.slice(+visto) : [] }; emLobby = false; history.replaceState(null, '', `#p/${id}`);
  $('#vInicio').hidden = true; $('#vJogo').hidden = false; tilesVistos = 0; cam.g = 0; pinta('tudo'); globalThis.partida = P; ronda(); if (temPend()) envia(); else registra([d]); if (d.estado === 'jogando') Guia.oferece('jogo', () => ON?.id === id);
}
async function comeca() {
  const c = $('#carga'); c.hidden = false; c.textContent = tx('Carregando…');
  try {
    artesDeMana(); const D = await lerDados(), [p, i] = await Promise.all([D.ler('pecas.json'), D.ler('idiomas.json').catch(() => null), lerBlob('logica.json', D.sha('logica.json'), 4)]); if (i) usaIdioma(idioma(), i); pecas = new Map(p.map(x => [x.id, x])); shaDados = D.sha('logica.json'); dados = await dadosDe(shaDados); cartas = mapaCartas(dados.cartas); c.hidden = true; ronda();
    // Partida solo da versão anterior, que ficava só no aparelho: passa para a lista de partidas.
    const s = JSON.parse(localStorage.getItem(SALVO) || 'null'); if (s) try { const { heroi, cenario } = s.config; $('#vInicio').hidden = false; await criaPartida({ modo: 'solo', n: 1, heroi, cenario }, { v: undefined, ...s.config }, s.respostas); localStorage.setItem(`${SALVO}_antiga`, JSON.stringify(s)); localStorage.removeItem(SALVO); return; } catch (e) { console.error(e); if (e.cod === undefined) { localStorage.setItem(`${SALVO}_antiga`, JSON.stringify(s)); localStorage.removeItem(SALVO); } }
    const id = /^#p\/([a-z0-9]+)$/.exec(location.hash)?.[1]; if (id) try { $('#vInicio').hidden = false; return await abre(id); } catch (e) { await lobby(); return avisaErro(e); } await lobby();
  } catch (e) { troca(c, tx(e.message), el('br'), el('button', { onclick: comeca }, tx('Tentar de novo'))); c.hidden = false; }
}
addEventListener('hashchange', async () => { const id = /^#p\/([a-z0-9]+)$/.exec(location.hash)?.[1]; if (!S || !dados || !id || id === ON?.id) return; try { if (ON) await envia(); await abre(id); } catch (e) { avisaErro(e); } });
usaIdioma(localStorage.getItem(IDIOMA) === 'en' ? 'en' : 'pt'); traduzPagina(); globalThis.faltasDeTexto = faltas;
globalThis.traduz = tx; globalThis.nomePeca = nm; globalThis.prefixoImagem = prefixoImagem; $('#vLogin').prepend(ceu(true)); Conta.abre(comeca); addEventListener('mk_instalar', () => { if (emLobby && !ON) lobby(true); });
