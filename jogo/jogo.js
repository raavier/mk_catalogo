// Tela do jogo. As regras estão em motor/; aqui só se mostra o pedido atual e se devolve a opção escolhida.
import { Partida } from './motor/partida.js?v=8';
import { centro, vizinhos, xy } from './motor/mapa.js?v=8';
import { COR, COR_M } from './motor/efeitos.js?v=8';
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
// Câmera: ponto do mapa no centro da tela, zoom e giro (graus).
const cam = { x: 0, y: 0, z: 1, g: 0 }; let raiz = null, tilesVistos = 0;
const limita = z => Math.max(.4, Math.min(4, z));
function aplica() {
  const m = $('#mapa'); if (!raiz) return; raiz.setAttribute('transform', `translate(${m.clientWidth / 2} ${m.clientHeight / 2}) scale(${cam.z}) rotate(${cam.g}) translate(${-cam.x} ${-cam.y})`);
  for (const e of raiz.querySelectorAll('.reto')) e.setAttribute('transform', `rotate(${-cam.g} ${e.dataset.x} ${e.dataset.y})`); // fichas e textos ficam sempre em pé
}
const giraVetor = (x, y, g) => { const a = g * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
/** Mostra o mapa inteiro no meio da tela; se ele já for grande demais, centraliza no herói. */
function centraliza() {
  const m = $('#mapa'), pts = Object.keys(P.J.mapa).map(p => giraVetor(...px(p), cam.g)), X = pts.map(a => a[0]), Y = pts.map(a => a[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const cabe = Math.min(m.clientWidth / (x1 - x0 + R * 2.4), m.clientHeight / (y1 - y0 + R * 2.6)); cam.z = Math.max(.8, Math.min(2.2, cabe));
  [cam.x, cam.y] = cabe >= .8 ? giraVetor((x0 + x1) / 2, (y0 + y1) / 2, -cam.g) : px(P.H.pos); aplica();
}
/** Muda zoom e giro mantendo parado o ponto (sx, sy) da tela, medido a partir do centro. */
function ajusta(z, g, sx = 0, sy = 0) {
  const [ax, ay] = giraVetor(sx / cam.z, sy / cam.z, -cam.g); cam.z = limita(z); cam.g = (g % 360 + 360) % 360; const [bx, by] = giraVetor(sx / cam.z, sy / cam.z, -cam.g); cam.x += ax - bx; cam.y += ay - by; aplica();
}
function heroiVisivel() { const m = $('#mapa'), [x, y] = px(P.H.pos), [a, b] = giraVetor((x - cam.x) * cam.z, (y - cam.y) * cam.z, cam.g); return Math.abs(a) < m.clientWidth / 2 - 30 && Math.abs(b) < m.clientHeight / 2 - 30; }
{
  const m = $('#mapa'), dedos = new Map(); let andou = 0, ini = null;
  const meio = () => { const r = m.getBoundingClientRect(), l = [...dedos.values()], a = l[0], b = l[1] ?? a; return { x: (a.x + b.x) / 2 - r.left - r.width / 2, y: (a.y + b.y) / 2 - r.top - r.height / 2, d: Math.hypot(a.x - b.x, a.y - b.y), t: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; };
  m.addEventListener('pointerdown', e => { if (!dedos.size) andou = 0; if (dedos.size < 2) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); ini = { ...meio(), g: cam.g, solto: false }; });
  addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return; const a = meio(); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = meio(); andou += Math.hypot(b.x - a.x, b.y - a.y) + Math.abs(b.d - a.d);
    if (andou < 7) return; const [dx, dy] = giraVetor((b.x - a.x) / cam.z, (b.y - a.y) / cam.z, -cam.g); cam.x -= dx; cam.y -= dy;
    if (dedos.size === 2 && a.d > 0) { const v = ((b.t - ini.t + 540) % 360) - 180; if (!ini.solto && Math.abs(v) > 14) { ini.solto = true; ini.t = b.t; ini.g = cam.g; } ajusta(cam.z * b.d / a.d, ini.solto ? ini.g + (((b.t - ini.t + 540) % 360) - 180) : cam.g, b.x, b.y); } else aplica();
  });
  const solta = e => { if (dedos.delete(e.pointerId) && dedos.size) ini = { ...meio(), g: cam.g, solto: false }; }; addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  m.addEventListener('click', e => { if (andou >= 7) { e.stopPropagation(); e.preventDefault(); } }, true); // arrastar não conta como toque
  m.addEventListener('wheel', e => { e.preventDefault(); const r = m.getBoundingClientRect(); ajusta(cam.z * Math.exp(-e.deltaY * .0015), cam.g, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }, { passive: false });
  m.addEventListener('keydown', e => { const v = { ArrowLeft: [-50, 0], ArrowRight: [50, 0], ArrowUp: [0, -50], ArrowDown: [0, 50] }[e.key]; if (v) { e.preventDefault(); const [a, b] = giraVetor(v[0] / cam.z, v[1] / cam.z, -cam.g); cam.x += a; cam.y += b; aplica(); } });
  $('#cam').onclick = e => { const c = e.target.dataset.c; if (c === 'mais') ajusta(cam.z * 1.35, cam.g); if (c === 'menos') ajusta(cam.z / 1.35, cam.g); if (c === 'gira') { cam.g = (Math.round(cam.g / 60) * 60 + 60) % 360; centraliza(); } if (c === 'centro') { cam.g = 0; centraliza(); } };
  new ResizeObserver(aplica).observe(m);
}
$('#troca').onclick = () => { comFotos = !comFotos; localStorage.mk_jogo_mapa = comFotos ? 'fotos' : 'desenho'; pintaMapa(); };
function pintaMapa(centra) {
  const J = P.J, ops = new Map(); (P.pedido?.opcoes ?? []).forEach((o, i) => { if (o.espaco) (ops.get(o.espaco) ?? ops.set(o.espaco, []).get(o.espaco)).push([o, i]); });
  const ps = [...new Set([...Object.keys(J.mapa), ...ops.keys()])], s = sv('svg'), defs = sv('defs'), topo = []; raiz = sv('g'); s.append(defs, raiz);
  defs.append(sv('clipPath', { id: 'bola', clipPathUnits: 'objectBoundingBox' }, sv('circle', { cx: .5, cy: .5, r: .5 }))); $('#mapa').classList.toggle('fotos', comFotos); $('#troca').textContent = comFotos ? 'Ver desenho' : 'Ver fotos';
  if (comFotos) {
    for (const p of Object.keys(J.mapa)) raiz.append(sv('polygon', { class: 'h', points: hexa(...px(p)), fill: TERRENO[J.mapa[p].terreno] })); // aparece enquanto a foto não chega
    defs.append(sv('clipPath', { id: 'tile' }, ...['0,0', ...vizinhos('0,0')].map(p => sv('polygon', { points: hexa(...px(p), R + .3) }))));
    for (const [ab, key] of Object.entries(J.tiles)) { const [x, y] = px(centro(...xy(ab))), im = sv('image', { x: -TILE_L / 2, y: -TILE_A / 2, width: TILE_L, height: TILE_A, preserveAspectRatio: 'none', 'clip-path': 'url(#tile)', transform: `translate(${x} ${y})` }); raiz.append(im); if (prontas.has(key)) im.setAttribute('href', prontas.get(key)); else fotoTile(key).then(u => im.setAttribute('href', u), () => {}); }
  }
  const img = (g, key, a) => { const p = peca(key); if (p) urlImagem(p, 'p').then(u => g.append(sv('image', { href: u, ...a })), () => {}); };
  for (const p of ps) {
    const e = J.mapa[p], [x, y] = px(p), g = sv('g', { class: 'info' }), r = sv('g', { class: 'reto', 'data-x': x, 'data-y': y, 'pointer-events': 'none' });
    if (e) {
      g.append(sv('polygon', comFotos ? { class: 'vazio', points: hexa(x, y) } : { class: 'h', points: hexa(x, y), fill: TERRENO[e.terreno] }));
      const nome = !comFotos && e.local && LOCAL[e.local]; if (nome) { r.append(sv('rect', { x: x - 21, y: y + 8, width: 42, height: 12, rx: 3, fill: e.cores ? { red: '#ef9a90', blue: '#a5cdf8', white: '#fff', green: '#a4dba8' }[e.cores[0]] : '#fffc' })); const t = sv('text', { x, y: y + 17 }); t.textContent = nome; r.append(t); }
      if (e.escudo) r.append(sv('circle', { cx: x + 15, cy: y - 12, r: 6, fill: '#e0a83a', stroke: '#000' }));
      if (e.ruina?.visivel && !e.escudo) img(r, e.ruina.key, { x: x - 15, y: y - 17, width: 30, height: 24 });
      e.inimigos.forEach((f, i) => { const X = x - 13 + (i - (e.inimigos.length - 1) / 2) * 9, Y = y - 20; r.append(sv('circle', { cx: X + 13, cy: Y + 13, r: 13, fill: FICHA[f.cor], stroke: '#000' })); if (f.visivel) img(r, f.key, { x: X, y: Y, width: 26, height: 26, 'clip-path': 'url(#bola)' }); });
      const t = sv('title'); t.textContent = P.nomeEspaco(p) + e.inimigos.map(f => `; ${f.visivel ? cartas.get(f.key).name : 'inimigo oculto'}`).join(''); g.append(t);
    } else g.append(sv('polygon', { class: 'h', points: hexa(x, y), fill: '#2b2f38' }));
    const o = ops.get(p) ?? []; if (o.length) { g.classList.add('alvo'); g.append(sv('polygon', { class: 'm', points: hexa(x, y, R - 3) })); const c = sv('g', { class: 'reto', 'data-x': x, 'data-y': y, 'pointer-events': 'none' }), t = sv('text', { class: 'c', x, y: y + 4 }); t.textContent = o[0][0].tipo === 'explorar' ? 'Explorar' : o[0][0].custo ?? ''; c.append(t); topo.push(c); }
    // Espaço vazio e alcançável: vai direto. Com algo nele: abre a ficha, com o botão de ir em primeiro lugar.
    g.onclick = () => { if (o.length === 1 && (!e || (!e.local && !e.inimigos.length))) responde(o[0][1]); else if (e) abreEspaco(p, o); }; g.dataset.p = p; g.append(r); raiz.append(g);
  }
  const [hx, hy] = px(P.H.pos), her = sv('g', { class: 'reto', 'data-x': hx, 'data-y': hy, 'pointer-events': 'none' }), ini = sv('text', { x: hx, y: hy + .5 }); ini.textContent = P.H.nome[0]; her.append(sv('circle', { cx: hx, cy: hy - 3, r: 9, fill: '#e0a83a', stroke: '#000', 'stroke-width': 2.5 }), ini); raiz.append(her, ...topo);
  troca($('#mapa'), s); const n = Object.keys(J.tiles).length; if (centra === 'tudo' || n !== tilesVistos) { tilesVistos = n; centraliza(); } else if (centra && !heroiVisivel()) { [cam.x, cam.y] = [hx, hy]; } aplica();
}

// ---------- fichas de informação ----------
const ampliavel = (im, c = '') => { const d = el('div', { class: `foto2 ${c}` }, im); d.onclick = () => d.classList.toggle('g'); return d; };
const pagina = id => { const e = el('img', { alt: 'Página do manual' }); urlImagem({ id }, 'm').then(u => { e.src = u; }, () => { e.alt = 'A página não carregou'; }); return ampliavel(e); };
const texto = (key, fora = () => false) => { const c = cartas.get(key); return [...(c.modos ?? []).filter(m => m.frases?.length && !fora(m)).flatMap(m => [el('h3', {}, m.titulo), el('ul', {}, m.frases.filter(f => !/^\d+ jogadores? \((?!solo)/.test(f)).map(f => el('li', {}, f)))]), ...(c.tabelas ?? []).map(t => [el('h3', {}, t.title), el('table', {}, el('tr', {}, t.columns.map(x => el('th', {}, x))), t.rows.map(r => el('tr', {}, r.map(x => el('td', {}, x)))))])]; };
function mostra(largo, ...f) { const d = $('#dlg'); d.classList.toggle('largo', !!largo); troca(d, ...f, el('button', { class: 'fecha', onclick: () => d.close() }, 'Fechar')); if (!d.open) d.showModal(); d.scrollTop = 0; }
function fichaInimigo(f, naLuta) {
  if (!f.visivel) return [el('h2', {}, 'Inimigo oculto'), el('p', {}, `Ficha ${{ green: 'verde (Orc)', red: 'vermelha (Draconum)', gray: 'cinza (Keep)', violet: 'violeta (Mage tower)', brown: 'marrom (monstro)', white: 'branca (City)' }[f.cor]}. Você só sabe quem é quando ela for revelada.`)];
  const e = cartas.get(f.key).estrutura, hs = [...Object.keys(e.abilities ?? {}), ...(e.resistances ?? []).map(r => `${r}_resistance`), ...new Set(e.attacks.map(a => a.summon ? 'summon' : a.element === 'physical' ? null : `${a.element}_attack`).filter(Boolean))];
  return [el('h2', {}, e.name), naLuta ? el('p', {}, `Neste combate: Armor ${naLuta.armor}${P.camadas(naLuta) ? ', fortificado' : ''}.`) : null, ampliavel(foto(f.key, 'm'), 'ficha'), ...texto(f.key), hs.length ? el('h2', {}, 'O que cada símbolo faz') : null, ...hs.filter(h => cartas.has(`habilidade:${h}`)).map(h => [el('h3', {}, cartas.get(`habilidade:${h}`).name), el('ul', {}, cartas.get(`habilidade:${h}`).modos.flatMap(m => m.frases).map(x => el('li', {}, x)))])].flat();
}
function abreEspaco(p, ops) {
  const h = P.J.mapa[p], l = []; for (const [o, i] of ops) l.push(el('button', { class: 'pri', onclick: () => responde(i) }, o.texto));
  for (const f of h.inimigos) l.push(...fichaInimigo(f));
  if (h.local) { const key = `local:${h.local}`; l.push(el('h2', {}, cartas.get(key).name + (h.escudo ? ' (conquistado)' : '')), h.cores && h.local === 'crystal_mine' ? el('p', {}, `Cristal ${h.cores.map(c => COR_M[c]).join(' ou ')}.`) : null, peca(key) ? ampliavel(foto(key, 'm')) : null);
    if (h.local === 'city') { const c = `city:${h.cores[0]}`; if (P.J.cityFechada) l.push(el('p', {}, 'Neste cenário ninguém entra na city.')); else l.push(el('p', {}, `${cartas.get(c).name}, level ${h.level}.`), ampliavel(foto(c, 'm')), ...texto(c)); }
    if (h.ruina) l.push(...h.ruina.visivel ? [ampliavel(foto(h.ruina.key, 'm')), ...texto(h.ruina.key)] : [el('p', {}, 'O token ainda está virado para baixo.')]);
    l.push(...texto(key)); }
  const t = `terreno:${h.terreno}`, c = P.custo(p); l.push(el('h2', {}, `Terreno: ${cartas.get(t).name}`), ...texto(t).filter(x => x.tagName !== 'H3'), c !== null ? el('p', { class: 'peq' }, `Agora, entrar aqui custa ${c}.`) : null); mostra(false, ...l);
}
// Posições medidas na foto do quadro, em % da largura e da altura.
const REP_XY = [[59.5, 6.1], [64, 7.7], [68.5, 9.1], [73.1, 10.5], [77.8, 12.1], [82.3, 14.2], [86.5, 17], [91.1, 22.9], [93.9, 30.8], [95, 36.8], [94.7, 42.5], [93.8, 48.6], [93.3, 54.7], [92.9, 60.7], [92.7, 66.4]], FIM_LINHA = [335, 369, 401, 432, 466, 498, 531, 564, 597, 630], INI_LINHA = [0, 3, 8, 15, 24, 35, 48, 63, 80, 99, 120];
function posFame(f) { f = Math.max(0, Math.min(119, f)); const l = INI_LINHA.findLastIndex(x => x <= f), n = INI_LINHA[l + 1] - INI_LINHA[l]; return [(40 + (FIM_LINHA[l] - 40) * (f - INI_LINHA[l] + .5) / n) / 6.44, (32 + 48.35 * l) / 4.94]; }
function abreQuadro() {
  const H = P.H, q = el('div', { class: 'quadro' }), im = el('img', { alt: 'Quadro de Fame e Reputation' }); urlImagem(pecas.get(563), 'm').then(u => { im.src = u; }, () => {}); q.append(im); for (const [n, [x, y]] of [['Fame', posFame(H.fame)], ['Reputation', REP_XY[H.reputation + 7]]]) q.append(el('i', { style: `left:${x}%;top:${y}%`, title: n }));
  const prox = INI_LINHA.find(x => x > H.fame), rep = P.influenciaReputation(), nv = P.nv; mostra(true, el('h2', {}, 'Fame e Reputation'), q,
    el('ul', {}, el('li', {}, `Fame ${H.fame}, Level ${nv.level}: Armor ${nv.armor}, Hand limit ${nv.hand_limit}, ${nv.command_tokens} Command token(s).`), prox && prox < 120 ? el('li', {}, `Faltam ${prox - H.fame} de Fame para o próximo Level.`) : null, el('li', {}, rep === null ? 'Reputation no X: você não pode interagir.' : `Reputation na posição ${H.reputation > 0 ? '+' : ''}${H.reputation}: Influence ${rep > 0 ? '+' : ''}${rep} ao interagir.`)), ...texto('regra:progressao'));
}
function abreCenario() { const c = cartas.get(`cenario:${P.config.cenario}`); mostra(true, el('h2', {}, c.name), el('p', {}, `Sua partida: ${P.J.rounds} Rounds, você está no ${P.J.round}. Tiles ainda no baralho: ${P.J.baralhoTiles.length}.`), ...texto(c.key), ...texto('regra:solo'), el('h3', {}, 'Manual'), ...(c.paginas ?? []).map(pagina)); }

// ---------- painéis ----------
function abreCarta(key, ops) {
  const d = $('#dlg'); d.classList.remove('largo'); troca(d, key === 'wound' ? el('h2', {}, 'Wound') : foto(key, 'm'), ...ops.map(([o, i]) => el('button', { class: o.tipo === 'lado' ? '' : 'pri', onclick: () => responde(i) }, o.texto.replace(/^.* de lado: /, 'De lado: '), o.detalhe ? el('small', { style: o.tipo === 'lado' ? '' : 'color:inherit' }, o.detalhe) : null)),
    ops.length ? null : el('p', { class: 'peq' }, 'Não dá para jogar esta carta agora.'), el('button', { onclick: () => d.close() }, 'Fechar')); d.showModal();
}
const mini = key => el('figure', {}, el('button', { style: 'padding:0;width:100%', onclick: () => abreCarta(key, []) }, foto(key)), cartas.get(key).name);
function pinta(centra) {
  const J = P.J, H = P.H, nv = P.nv, D = J.dummy, pd = P.pedido;
  troca($('#topo'), el('b', {}, `${J.noite ? '🌙' : '☀️'} Round ${J.round}/${J.rounds}`), el('button', { class: 'lk', id: 'bQuadro', onclick: abreQuadro }, `Fame ${H.fame} · Rep. ${H.reputation > 0 ? '+' : ''}${H.reputation} · Level ${nv.level}`), el('button', { class: 'lk', id: 'bCenario', onclick: abreCenario }, 'Cenário'), el('span', {}, `Armor ${nv.armor}`), el('span', {}, `Deck ${H.deck.length}`),
    el('span', {}, 'Source ', bolas(J.fonte, 1)), el('span', {}, 'Cristais ', bolas(lista(H.cristais))), lista(H.manas).length ? el('span', {}, 'Mana ', bolas(lista(H.manas))) : null,
    el('span', { class: 'fim' }, el('button', { disabled: !P.podeDesfazer(), 'aria-label': 'Desfazer', onclick() { if (P.desfazer()) { guarda(); pinta(); } } }, '↶'), el('button', { 'aria-label': 'Menu', onclick: menu }, '⋯')));
  pintaMapa(centra);
  const L = $('#luta'); L.hidden = !P.C; if (P.C) troca(L, ...P.C.inimigos.map(i => el('div', { class: 'ini' + (i.derrotado ? ' morto' : ''), role: 'button', tabindex: 0, onclick: () => mostra(false, ...fichaInimigo({ key: i.key, visivel: true }, i)) }, foto(i.key), el('b', {}, i.nome), el('div', {}, i.derrotado ? 'derrotado' : `Armor ${i.armor}${P.camadas(i) ? ' · fortificado' : ''}`), i.derrotado || !(i.hab.length + i.res.length) ? null : el('div', { class: 'peq' }, [...i.res.map(x => ({ physical: 'Physical', fire: 'Fire', ice: 'Ice' })[x] + ' Res.'), ...i.hab.map(x => x[0].toUpperCase() + x.slice(1))].join(', ')), i.derrotado ? null : i.ataques.map(a => el('div', {}, a.invoca ? 'vai invocar' : `${a.nome ? a.nome + ': ' : ''}Ataque ${a.value}${a.bloqueado ? ' ✓ bloqueado' : a.fora ? ' (resolvido)' : ''}`)))));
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
function abreEscolha(o, i) { const d = $('#dlg'); d.classList.remove('largo'); troca(d, foto(o.carta, 'm'), el('button', { class: 'pri', onclick: () => responde(i) }, o.texto, o.detalhe ? el('small', { style: 'color:inherit' }, o.detalhe) : null), el('button', { onclick: () => d.close() }, 'Voltar')); d.showModal(); }
function fim() {
  $('#pergunta').textContent = P.fim.vitoria ? `Objetivo cumprido! ${P.fim.total} pontos` : `Fim da partida: ${P.fim.total} pontos`;
  troca($('#ops'), el('table', { class: 'pts' }, P.fim.pontos.map(([a, b]) => el('tr', {}, el('td', {}, a), el('td', {}, String(b))))), el('button', { class: 'pri', onclick() { localStorage.removeItem(SALVO); inicio(); } }, 'Nova partida'));
}
function menu() { const d = $('#dlg'); d.classList.remove('largo'); troca(d, el('h2', {}, 'Partida'), el('p', { class: 'peq' }, `Semente ${P.config.semente}. A partida fica salva neste aparelho.`), el('button', { onclick: () => { if (confirm('Abandonar esta partida?')) { localStorage.removeItem(SALVO); d.close(); inicio(); } } }, 'Abandonar e começar outra'), el('button', { onclick: () => { location.href = '../'; } }, 'Ir para o catálogo'), el('button', { onclick: () => d.close() }, 'Fechar')); d.showModal(); }

// ---------- começo ----------
function inicio() {
  $('#vJogo').hidden = true; const v = $('#vInicio'); v.hidden = false; let heroi = 'goldyx', cenario = 'first_reconnaissance';
  const pintaIni = () => troca(v, el('h1', {}, 'Nova partida solo'), el('h3', {}, 'Herói'), el('div', { class: 'herois' }, ['arythea', 'tovak', 'norowas', 'goldyx'].map(h => el('button', { class: h === heroi ? 'on' : '', 'aria-pressed': String(h === heroi), onclick() { heroi = h; pintaIni(); } }, foto(`heroi:${h}`), cartas.get(`heroi:${h}`).name))),
    el('h3', {}, 'Cenário'), ...['first_reconnaissance', 'solo_conquest'].map(c => el('button', { class: c === cenario ? 'on' : '', 'aria-pressed': String(c === cenario), onclick() { cenario = c; pintaIni(); } }, cartas.get(`cenario:${c}`).name, el('div', { class: 'peq' }, cartas.get(`cenario:${c}`).estrutura.purpose))),
    el('button', { class: 'pri', onclick() { P = new Partida(dados, { cenario, heroi, semente: crypto.getRandomValues(new Uint32Array(1))[0] }); guarda(); abre(); } }, 'Começar'), el('p', { class: 'peq' }, el('a', { href: '../' }, 'Voltar ao catálogo'))); pintaIni();
}
function abre() { $('#vInicio').hidden = true; $('#vJogo').hidden = false; tilesVistos = 0; cam.g = 0; pinta('tudo'); globalThis.partida = P; }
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
