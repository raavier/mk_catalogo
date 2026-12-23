// Tela do jogo. As regras estão em motor/; aqui só se mostra o pedido atual e se devolve a opção escolhida.
import { Partida } from './motor/partida.js?v=7';
import { centro, vizinhos, xy } from './motor/mapa.js?v=7';
import { COR, COR_M } from './motor/efeitos.js?v=7';
/* global blobDe, S, entrar, lerJson, urlImagem */
const $ = s => document.querySelector(s), SALVO = 'mk_jogo_v1';
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e[k] = v : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...f.flat().filter(x => x != null)); return e; };
const troca = (e, ...f) => e.replaceChildren(...f.flat().filter(x => x != null));
const bolas = (l, d) => el('span', { class: 'mana', role: 'img', 'aria-label': l.map(x => COR[x.cor ?? x] + (x.usado ? ' (usado)' : '')).join(', ') || 'nenhuma' }, l.map(x => el('i', { class: `${x.cor ?? x}${d ? ' d' : ''}${x.usado ? ' x' : ''}` })));
const lista = o => Object.entries(o).flatMap(([c, n]) => Array(n).fill(c));
const TERRENO = { plains: '#b9cf7c', hills: '#c79b62', forest: '#4d8450', wasteland: '#a9785a', desert: '#e6cf86', swamp: '#7c8763', lake: '#4d87b8', mountain: '#8a8d96', ocean: '#27435e', city: '#cfcfd6' };
const LOCAL = { village: 'Village', monastery: 'Monast.', keep: 'Keep', mage_tower: 'Tower', city: 'CITY', crystal_mine: 'Mine', magical_glade: 'Glade', monster_den: 'Den', spawning_grounds: 'Spawn', dungeon: 'Dungeon', tomb: 'Tomb', ancient_ruins: 'Ruins', portal: 'Portal' };
const FICHA = { green: '#4f9a4f', red: '#b5402f', gray: '#83868f', violet: '#8356b0', brown: '#8a6238', white: '#e6e6e6' };
let dados, pecas, cartas, P;
const peca = key => pecas.get(cartas.get(key)?.item);
function foto(key, t = 'p', alt) { const e = el('img', { alt: alt ?? cartas.get(key)?.name ?? '' }), p = peca(key); if (p) urlImagem(p, t).then(u => { e.src = u; }, () => {}); return e; }

function guarda() { localStorage.setItem(SALVO, JSON.stringify(P.salvar())); }
function responde(i) { $('#dlg').close(); try { P.responder(i); } catch (e) { return erro(e); } guarda(); pinta(true); }
function erro(e) { console.error(e); const d = $('#dlg'); troca(d, el('h2', {}, 'O jogo travou nesta jogada'), el('p', {}, e.message), el('button', { onclick() { const r = P.salvar(); r.respostas = r.respostas.slice(0, P.respostas.length - 1); P = new Partida(dados, r.config, r.respostas); guarda(); d.close(); pinta(); } }, 'Voltar uma jogada')); d.showModal(); }

// ---------- mapa ----------
const R = 30, px = p => { const [q, r] = xy(p); return [R * Math.sqrt(3) * (q + r / 2), R * 1.5 * r]; };
const hexa = (x, y, r = R) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
const sv = (t, a = {}, ...f) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) k.startsWith('on') ? e[k] = a[k] : e.setAttribute(k, a[k]); e.append(...f); return e; };
// Dois jeitos de ver o mapa: desenhado ou com as fotos dos tiles. A escolha fica no aparelho.
let comFotos = localStorage.mk_jogo_mapa === 'fotos'; const TILE_L = R * 3 * Math.sqrt(3), TILE_A = R * 5, prontas = new Map(), pedidas = new Map();
/** Foto do tile, reduzida para não pesar na memória do celular. */
function fotoTile(key) {
  if (!pedidas.has(key)) { const f = (async () => {
    const bm = await createImageBitmap(await blobDe(`${peca(key).id}_m.webp`)), c = document.createElement('canvas'); c.width = 800; c.height = Math.round(800 * bm.height / bm.width); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, c.width, c.height); bm.close();
    const u = URL.createObjectURL(await new Promise(r => c.toBlob(r, 'image/webp', .9))); prontas.set(key, u); return u; })(); f.catch(() => pedidas.delete(key)); pedidas.set(key, f); }
  return pedidas.get(key);
}
$('#troca').onclick = () => { comFotos = !comFotos; localStorage.mk_jogo_mapa = comFotos ? 'fotos' : 'desenho'; pintaMapa(true); };
function pintaMapa(centra) {
  const J = P.J, ops = new Map(); (P.pedido?.opcoes ?? []).forEach((o, i) => { if (o.espaco) (ops.get(o.espaco) ?? ops.set(o.espaco, []).get(o.espaco)).push([o, i]); });
  const ps = [...new Set([...Object.keys(J.mapa), ...ops.keys()])], c = ps.map(px), x0 = Math.min(...c.map(a => a[0])) - R * 3, y0 = Math.min(...c.map(a => a[1])) - R * 3, w = Math.max(...c.map(a => a[0])) - x0 + R * 3, h = Math.max(...c.map(a => a[1])) - y0 + R * 3;
  const Z = comFotos ? 1.6 : 1, s = sv('svg', { width: w * Z, height: h * Z, viewBox: `${x0} ${y0} ${w} ${h}` }), defs = sv('defs'), cima = []; defs.append(sv('clipPath', { id: 'bola', clipPathUnits: 'objectBoundingBox' }, sv('circle', { cx: .5, cy: .5, r: .5 }))); s.append(defs); $('#mapa').classList.toggle('fotos', comFotos); $('#troca').textContent = comFotos ? 'Ver desenho' : 'Ver fotos';
  if (comFotos) {
    for (const p of Object.keys(J.mapa)) s.append(sv('polygon', { class: 'h', points: hexa(...px(p)), fill: TERRENO[J.mapa[p].terreno] })); // aparece enquanto a foto não chega
    defs.append(sv('clipPath', { id: 'tile' }, ...['0,0', ...vizinhos('0,0')].map(p => sv('polygon', { points: hexa(...px(p), R + .3) }))));
    for (const [ab, key] of Object.entries(J.tiles)) { const [x, y] = px(centro(...xy(ab))), im = sv('image', { x: -TILE_L / 2, y: -TILE_A / 2, width: TILE_L, height: TILE_A, preserveAspectRatio: 'none', 'clip-path': 'url(#tile)', transform: `translate(${x} ${y})` }); s.append(im); if (prontas.has(key)) im.setAttribute('href', prontas.get(key)); else fotoTile(key).then(u => im.setAttribute('href', u), () => {}); }
  }
  for (const p of ps) {
    const e = J.mapa[p], [x, y] = px(p), g = sv('g'); if (e) {
      g.append(sv('polygon', comFotos ? { class: 'vazio', points: hexa(x, y) } : { class: 'h', points: hexa(x, y), fill: TERRENO[e.terreno] }));
      const nome = !comFotos && e.local && LOCAL[e.local]; if (nome) { g.append(sv('rect', { x: x - 21, y: y + 8, width: 42, height: 12, rx: 3, fill: e.cores ? { red: '#ef9a90', blue: '#a5cdf8', white: '#fff', green: '#a4dba8' }[e.cores[0]] : '#fffc' })); const t = sv('text', { x, y: y + 17 }); t.textContent = nome; g.append(t); }
      if (e.escudo) g.append(sv('circle', { cx: x + 17, cy: y - 12, r: 6, fill: '#e0a83a', stroke: '#000' }));
      if (e.ruina?.visivel && !e.escudo) urlImagem(peca(e.ruina.key), 'p').then(u => g.append(sv('image', { href: u, x: x - 15, y: y - 17, width: 30, height: 24 })), () => {});
      e.inimigos.forEach((f, i) => { const X = x - 13 + (i - (e.inimigos.length - 1) / 2) * 9, Y = y - 20; g.append(sv('circle', { cx: X + 13, cy: Y + 13, r: 13, fill: FICHA[f.cor], stroke: '#000' })); if (f.visivel) urlImagem(peca(f.key), 'p').then(u => g.append(sv('image', { href: u, x: X, y: Y, width: 26, height: 26, 'clip-path': 'url(#bola)' })), () => {}); });
      const t = sv('title'); t.textContent = P.nomeEspaco(p) + e.inimigos.map(f => `; ${f.visivel ? cartas.get(f.key).name : 'inimigo oculto'}`).join(''); g.append(t);
    } else g.append(sv('polygon', { class: 'h', points: hexa(x, y), fill: '#2b2f38' }));
    const o = ops.get(p); if (o) { g.setAttribute('class', 'alvo'); g.append(sv('polygon', { class: 'm', points: hexa(x, y, R - 3) })); const t = sv('text', { class: 'c', x, y: y + 4 }); t.textContent = o[0][0].tipo === 'explorar' ? 'Explorar' : o[0][0].custo ?? ''; cima.push(t); g.onclick = () => responde(o[0][1]); }
    s.append(g);
  }
  const [hx, hy] = px(P.H.pos); s.append(sv('circle', { cx: hx, cy: hy - 3, r: 9, fill: '#e0a83a', stroke: '#000', 'stroke-width': 2.5 }), ...cima); const ini = sv('text', { x: hx, y: hy + .5 }); ini.textContent = P.H.nome[0]; s.append(ini);
  const m = $('#mapa'), [sx, sy] = [m.scrollLeft, m.scrollTop]; troca(m, s); if (centra) m.scrollTo((hx - x0) * Z - m.clientWidth / 2, (hy - y0) * Z - m.clientHeight / 2); else m.scrollTo(sx, sy);
}

// ---------- painéis ----------
function abreCarta(key, ops) {
  const d = $('#dlg'); troca(d, key === 'wound' ? el('h2', {}, 'Wound') : foto(key, 'm'), ...ops.map(([o, i]) => el('button', { class: o.tipo === 'lado' ? '' : 'pri', onclick: () => responde(i) }, o.texto.replace(/^.* de lado: /, 'De lado: '), o.detalhe ? el('small', { style: o.tipo === 'lado' ? '' : 'color:inherit' }, o.detalhe) : null)),
    ops.length ? null : el('p', { class: 'peq' }, 'Não dá para jogar esta carta agora.'), el('button', { onclick: () => d.close() }, 'Fechar')); d.showModal();
}
const mini = key => el('figure', {}, el('button', { style: 'padding:0;width:100%', onclick: () => abreCarta(key, []) }, foto(key)), cartas.get(key).name);
function pinta(centra) {
  const J = P.J, H = P.H, nv = P.nv, D = J.dummy, pd = P.pedido;
  troca($('#topo'), el('b', {}, `${J.noite ? '🌙' : '☀️'} Round ${J.round}/${J.rounds}`), el('span', {}, `Fame ${H.fame}`), el('span', {}, `Rep. ${H.reputation > 0 ? '+' : ''}${H.reputation}`), el('span', {}, `Level ${nv.level}`), el('span', {}, `Armor ${nv.armor}`), el('span', {}, `Deck ${H.deck.length}`),
    el('span', {}, 'Source ', bolas(J.fonte, 1)), el('span', {}, 'Cristais ', bolas(lista(H.cristais))), lista(H.manas).length ? el('span', {}, 'Mana ', bolas(lista(H.manas))) : null,
    el('span', { class: 'fim' }, el('button', { disabled: !P.podeDesfazer(), 'aria-label': 'Desfazer', onclick() { if (P.desfazer()) { guarda(); pinta(); } } }, '↶'), el('button', { 'aria-label': 'Menu', onclick: menu }, '⋯')));
  pintaMapa(centra);
  const L = $('#luta'); L.hidden = !P.C; if (P.C) troca(L, ...P.C.inimigos.map(i => el('div', { class: 'ini' + (i.derrotado ? ' morto' : '') }, foto(i.key), el('b', {}, i.nome), el('div', {}, i.derrotado ? 'derrotado' : `Armor ${i.armor}${P.camadas(i) ? ' · fortificado' : ''}`), i.derrotado || !(i.hab.length + i.res.length) ? null : el('div', { class: 'peq' }, [...i.res.map(x => ({ physical: 'Physical', fire: 'Fire', ice: 'Ice' })[x] + ' Res.'), ...i.hab.map(x => x[0].toUpperCase() + x.slice(1))].join(', ')), i.derrotado ? null : i.ataques.map(a => el('div', {}, a.invoca ? 'vai invocar' : `${a.nome ? a.nome + ': ' : ''}Ataque ${a.value}${a.bloqueado ? ' ✓ bloqueado' : a.fora ? ' (resolvido)' : ''}`)))));
  const ops = $('#ops'); if (!pd) { fim(); } else {
    $('#pergunta').textContent = pd.texto; const nasCartas = o => ['carta', 'lado'].includes(o.tipo);
    troca(ops, ...pd.opcoes.map((o, i) => nasCartas(o) ? null : o.carta && o.carta !== 'wound' && peca(o.carta) ? el('button', { class: 'cart', onclick: () => abreEscolha(o, i) }, foto(o.carta), o.texto) : el('button', { class: ['acao', 'alvo'].includes(o.tipo) ? 'pri' : '', title: o.detalhe ?? '', onclick: () => o.skill && !o.tipo ? abreEscolha({ ...o, carta: o.skill }, i) : responde(i) }, o.texto)).filter(Boolean));
  }
  troca($('#mao'), ...H.mao.map(x => { const o = (pd?.opcoes ?? []).map((o, i) => [o, i]).filter(([o]) => ['carta', 'lado'].includes(o.tipo) && o.carta === x.key); return el('button', { class: o.length ? '' : 'nao', 'aria-label': P.nome(x), onclick: () => abreCarta(x.key, o) }, x.key === 'wound' ? el('span', { class: 'w' }, 'Wound') : foto(x.key)); }));
  const tira = (t, l) => [el('h3', {}, t), l.length ? el('div', { class: 'tira' }, l) : el('p', { class: 'peq' }, 'Nada.')];
  troca($('#mesa>div'), ...tira(`Suas Units (${H.units.length} de ${P.comandos()})`, H.units.map(u => { const f = mini(u.key); f.append(el('div', { class: 'peq' }, [u.gasta ? 'Spent' : 'Ready', u.feridas ? `${u.feridas} Wound` : '', u.banner ? P.nome(u.banner) : ''].filter(Boolean).join(', '))); return f; })), ...tira('Suas Skills', H.skills.map(s => { const f = mini(s.key); if (s.virada || s.usada) f.append(el('div', { class: 'peq' }, 'usada')); return f; })), ...tira('Tactic', H.tatica ? [mini(H.tatica.key)] : []),
    ...tira('Oferta de Units', J.ofertaUnits.map(mini)), ...tira('Oferta de Advanced Actions', J.ofertaAcoes.map(mini)), ...tira('Oferta de Spells', J.ofertaSpells.map(mini)), ...tira('Skills da oferta comum', J.skillsComuns.map(mini)),
    el('h3', {}, 'Dummy'), el('p', { class: 'peq' }, `${D.heroi}: ${D.deck.length} cartas no Deed deck. Cristais `, bolas(lista(D.cristais)), D.tatica ? ` Tactic: ${cartas.get(D.tatica).name}.` : ''), el('p', { class: 'peq' }, `Tiles no baralho: ${J.baralhoTiles.length}. Descarte: ${H.descarte.length} cartas.`));
  troca($('#diario ol'), ...P.log.slice(-80).reverse().map(x => el('li', {}, x)));
}
function abreEscolha(o, i) { const d = $('#dlg'); troca(d, foto(o.carta, 'm'), el('button', { class: 'pri', onclick: () => responde(i) }, o.texto, o.detalhe ? el('small', { style: 'color:inherit' }, o.detalhe) : null), el('button', { onclick: () => d.close() }, 'Voltar')); d.showModal(); }
function fim() {
  $('#pergunta').textContent = P.fim.vitoria ? `Objetivo cumprido! ${P.fim.total} pontos` : `Fim da partida: ${P.fim.total} pontos`;
  troca($('#ops'), el('table', { class: 'pts' }, P.fim.pontos.map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b))))), el('button', { class: 'pri', onclick() { localStorage.removeItem(SALVO); inicio(); } }, 'Nova partida'));
}
function menu() { const d = $('#dlg'); troca(d, el('h2', {}, 'Partida'), el('p', { class: 'peq' }, `Semente ${P.config.semente}. A partida fica salva neste aparelho.`), el('button', { onclick: () => { if (confirm('Abandonar esta partida?')) { localStorage.removeItem(SALVO); d.close(); inicio(); } } }, 'Abandonar e começar outra'), el('button', { onclick: () => { location.href = '../'; } }, 'Ir para o catálogo'), el('button', { onclick: () => d.close() }, 'Fechar')); d.showModal(); }

// ---------- começo ----------
function inicio() {
  $('#vJogo').hidden = true; const v = $('#vInicio'); v.hidden = false; let heroi = 'goldyx', cenario = 'first_reconnaissance';
  const pintaIni = () => troca(v, el('h1', {}, 'Nova partida solo'), el('h3', {}, 'Herói'), el('div', { class: 'herois' }, ['arythea', 'tovak', 'norowas', 'goldyx'].map(h => el('button', { class: h === heroi ? 'on' : '', 'aria-pressed': String(h === heroi), onclick() { heroi = h; pintaIni(); } }, foto(`heroi:${h}`), cartas.get(`heroi:${h}`).name))),
    el('h3', {}, 'Cenário'), ...['first_reconnaissance', 'solo_conquest'].map(c => el('button', { class: c === cenario ? 'on' : '', 'aria-pressed': String(c === cenario), onclick() { cenario = c; pintaIni(); } }, cartas.get(`cenario:${c}`).name, el('div', { class: 'peq' }, cartas.get(`cenario:${c}`).estrutura.purpose))),
    el('button', { class: 'pri', onclick() { P = new Partida(dados, { cenario, heroi, semente: crypto.getRandomValues(new Uint32Array(1))[0] }); guarda(); abre(); } }, 'Começar'), el('p', { class: 'peq' }, el('a', { href: '../' }, 'Voltar ao catálogo'))); pintaIni();
}
function abre() { $('#vInicio').hidden = true; $('#vJogo').hidden = false; pinta(true); globalThis.partida = P; }
async function comeca() {
  if (!S) { $('#vLogin').hidden = false; return; } $('#vLogin').hidden = true; const c = $('#carga'); c.hidden = false; c.textContent = 'Carregando…';
  try {
    const [l, p] = await Promise.all([lerJson('logica.json'), lerJson('pecas.json')]); dados = l; pecas = new Map(p.map(x => [x.id, x])); for (const x of l.cartas) x.conjunto = pecas.get(x.item)?.conjunto ?? x.conjunto; cartas = new Map(l.cartas.map(x => [x.key, x]));
    c.hidden = true; const s = JSON.parse(localStorage.getItem(SALVO) || 'null'); if (!s) return inicio();
    try { P = new Partida(dados, s.config, s.respostas); abre(); } catch (e) { console.error(e); inicio(); $('#vInicio').prepend(el('p', { class: 'errada' }, 'As regras mudaram desde a sua última visita, e a partida salva não pode ser retomada.')); }
  } catch (e) { troca(c, e.message, el('br'), el('button', { onclick: comeca }, 'Tentar de novo')); }
}
$('#vLogin form').onsubmit = async e => { e.preventDefault(); const b = $('#l_ok'); b.disabled = true; $('#l_erro').textContent = ''; try { await entrar($('#l_login').value, $('#l_senha').value); $('#l_senha').value = ''; comeca(); } catch (x) { $('#l_erro').textContent = x.message; } finally { b.disabled = false; } };
comeca();
