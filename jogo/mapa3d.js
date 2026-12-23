// Mapa em 3D. Só desenha: o que cada espaço significa e o que o toque faz vem pronto de jogo.js (a mesma leitura dos outros mapas).
import * as T from './vendor/three.js?v=13';
import { DIR, centro, k, vizinhos, xy } from './motor/mapa.js?v=13';
/* global blobDe */
const RQ = Math.sqrt(3), ALTO = .16, FOV = 32, pos = p => { const [q, r] = xy(p); return [RQ * (q + r / 2), 1.5 * r]; };
const VER = 'm3d1_', cor = c => new T.Color(c);
const canto = i => { const a = Math.PI / 180 * (60 * i - 30); return [Math.cos(a), Math.sin(a)]; };

/** Lê o formato gravado por mk/tools/modelos3d/converter.mjs. */
async function malha(nome) {
  const b = await (await blobDe(`${VER}${nome}.bin`)).arrayBuffer(), d = new DataView(b); if (d.getUint32(0) !== 0x4D4B3344) throw new Error(`modelo inválido: ${nome}`);
  const n = d.getUint32(4, true), m = d.getUint32(8, true), l = [...Array(6)].map((_, i) => d.getFloat32(12 + i * 4, true)), q = new Uint16Array(b, 36, n * 4), P = new Float32Array(n * 3), g = new T.BufferGeometry();
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) P[i * 3 + e] = l[e] + q[i * 4 + e] / 65535 * l[3 + e];
  const N4 = new Int8Array(b, 36 + n * 8, n * 4), N = new Int8Array(n * 3); for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) N[i * 3 + e] = N4[i * 4 + e];
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.slice(36 + n * 12, 36 + n * 20)), 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, 36 + n * 20, m), 1)); return g;
}
const imagem = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('imagem não carregou')); i.src = src; });

export function cria(alvo, { fotoTile, fotoFicha, fotoVerso, terreno, ficha }) {
  const R = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }), cena = new T.Scene(), olho = new T.PerspectiveCamera(FOV, 1, .5, 200), tela = R.domElement; tela.className = 'c3d';
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.outputColorSpace = T.SRGBColorSpace; cena.background = cor('#101216');
  const sol = new T.DirectionalLight('#fff', 2.4), ceu = new T.HemisphereLight('#fff', '#554c40', 1.5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; cena.add(sol, sol.target, ceu);
  const mesa = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: '#1c1f26', roughness: 1 })); mesa.rotation.x = -Math.PI / 2; mesa.receiveShadow = true; cena.add(mesa);
  const fixos = new T.Group(), vivos = new T.Group(), avisos = new T.Group(); cena.add(fixos, vivos, avisos);
  let pedido = 0, atual = null, cam = null; const pede = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; const anda = passo(); R.render(cena, olho); if (anda) pede(); }); };

  // ---------- filme ----------
  // Cada pintura compara o antes com o depois e monta cenas { de, dura, f }: f(0) mostra o antes, f(1) o depois.
  // O relógio é da pintura (E.t0): refazê-la no meio, porque um modelo chegou, continua do mesmo ponto.
  let filme = [], faltam = 0, desliza = null, visto = null;
  const suave = v => v * v * (3 - 2 * v), quica = v => 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2, mistura = (a, b, v) => a + (b - a) * v;
  const cena1 = (de, dura, f) => { filme.push({ de, dura, f }); return de + dura; };
  /** Põe tudo no instante atual. Devolve se ainda há o que mexer. */
  function passo() {
    const agora = performance.now();
    if (desliza) { const v = Math.min(1, (agora - desliza.t0) / 550), a = desliza.de, e = suave(v), dg = (cam.g - a.g + 540) % 360 - 180; if (v < 1) olha({ x: mistura(a.x, cam.x, e), y: mistura(a.y, cam.y, e), z: mistura(a.z, cam.z, e), g: a.g + dg * e, t: mistura(a.t, cam.t, e), escala: cam.escala }); else { desliza = null; olha(cam); } }
    if (filme.length && atual.t0) { const ms = agora - atual.t0; for (const c of filme) c.f(Math.max(0, Math.min(1, (ms - c.de) / c.dura))); filme = filme.filter(c => ms < c.de + c.dura); }
    return !!desliza || (filme.length > 0 && !!atual.t0);
  }
  /** O filme só começa quando as imagens e os modelos dele chegam, ou depois de um tempo. */
  function comeca(E) { if (E === atual && !E.t0) { E.t0 = performance.now(); pede(); } }
  const conta = p => { faltam++; const fim = () => { if (!--faltam && atual) comeca(atual); }; p.then(fim, fim); return p; };

  // Tudo que é repetido fica guardado: geometrias, materiais, texturas e etiquetas.
  const guarda = new Map(), uma = (c, f) => { if (!guarda.has(c)) guarda.set(c, f()); return guarda.get(c); };
  const textura = async src => { const t = new T.Texture(await imagem(src)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  /** Material que começa numa cor e ganha a textura quando ela chega. */
  const comFoto = (c, base, busca, { brilha, ...op } = {}) => uma(`mat:${c}`, () => { const m = brilha ? new T.MeshBasicMaterial({ color: base }) : new T.MeshStandardMaterial({ color: base, roughness: .85, ...op }); const tenta = n => conta(busca().then(textura)).then(t => { m.map = t; m.color.set('#fff'); m.vertexColors = false; m.needsUpdate = true; pede(); }).catch(() => { if (n) setTimeout(() => tenta(n - 1), 4000); }); tenta(2); return m; });
  const liso = (c, op) => uma(`liso:${c}`, () => new T.MeshStandardMaterial({ color: c, roughness: .6, ...op }));
  const modelo = nome => uma(`malha:${nome}`, () => { const e = { g: null }; e.p = conta(malha(nome)).then(g => { e.g = g; if (atual) pinta(atual); }).catch(x => { console.error(x); guarda.delete(`malha:${nome}`); }); return e; }).g;
  const urlDe = nome => async () => URL.createObjectURL(await blobDe(`${VER}${nome}.webp`));

  // ---------- tiles ----------
  const FLOR = [[0, 0], ...Object.values(DIR)], geoTile = (() => {
    const P = [], U = [], L = [], S = new Set(FLOR.map(a => k(...a))), lado = 3 * RQ, alt = 5, v = (x, y, z) => { P.push(x, y, z); };
    for (const [q, r] of FLOR) { const [x, z] = pos(k(q, r)); for (let i = 0; i < 6; i++) { const [a, b] = canto(i), [c, d] = canto(i + 1); for (const [X, Z] of [[x, z], [x + c, z + d], [x + a, z + b]]) { v(X, ALTO, Z); U.push(X / lado + .5, .5 - Z / alt); } } }
    for (const [q, r] of FLOR) { const [x, z] = pos(k(q, r)); for (let i = 0; i < 6; i++) { const [a, b] = canto(i), [c, d] = canto(i + 1), viz = Object.values(DIR).find(([s, t]) => { const [X, Z] = pos(k(s, t)); return Math.hypot(X - RQ * Math.cos(Math.PI / 3 * i), Z - RQ * Math.sin(Math.PI / 3 * i)) < .1; }); if (S.has(k(q + viz[0], r + viz[1]))) continue; for (const [X, Y, Z] of [[a, ALTO, b], [c, ALTO, d], [c, 0, d], [a, ALTO, b], [c, 0, d], [a, 0, b]]) L.push(x + X, Y, z + Z); } }
    const topo = new T.BufferGeometry(); topo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); topo.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); topo.computeVertexNormals();
    const borda = new T.BufferGeometry(); borda.setAttribute('position', new T.BufferAttribute(new Float32Array(L), 3)); borda.computeVertexNormals(); return { topo, borda };
  })();
  function tile(ab, key, J) {
    const c = centro(...xy(ab)), [x, z] = pos(c), g = new T.Group(), [Q, S] = xy(c), cores = []; for (const [q, r] of FLOR) { const a = cor(terreno[J.mapa[k(Q + q, S + r)].terreno]); for (let i = 0; i < 18; i++) cores.push(a.r, a.g, a.b); }
    const topo = geoTile.topo.clone(); topo.setAttribute('color', new T.BufferAttribute(new Float32Array(cores), 3)); const m = new T.Mesh(topo, comFoto(`tile:${key}`, '#fff', () => fotoTile(key), { vertexColors: true, roughness: .95 })), b = new T.Mesh(geoTile.borda, liso('#3a332a', { side: T.DoubleSide }));
    m.receiveShadow = b.castShadow = true; g.add(m, b); g.position.set(x, 0, z); g.userData = { ab, key, topo }; return g;
  }
  /** Avesso do tile, só enquanto ele vira. */
  const avesso = key => { const nucleo = key.includes('core'), m = new T.Mesh(uma('avesso', () => { const g = geoTile.topo.clone(), P = g.attributes.position; g.rotateX(Math.PI); g.translate(0, ALTO, 0); P.needsUpdate = true; return g; }), comFoto(`avesso:${nucleo}`, nucleo ? '#8a6f2c' : '#7d9440', () => fotoVerso(nucleo), { roughness: .95 })); m.material.shadowSide = T.DoubleSide; m.castShadow = true; return m; };
  function viraTile(g, de) {
    const a = avesso(g.userData.key); g.add(a); g.userData.avesso = a;
    return cena1(de, 850, v => { const e = suave(v), c = Math.PI * (1 - e); g.rotation.x = c; g.scale.setScalar(1 - .3 * Math.sin(Math.PI * e)); g.position.y = v < 1 ? 1.9 * Math.sin(Math.PI * e) + ALTO * (1 - e) : 0; if (v === 1) { g.remove(a); delete g.userData.avesso; } });
  }

  // ---------- marcas nos espaços ----------
  const hex = (r, dentro) => uma(`hex:${r}:${dentro}`, () => { const P = []; for (let i = 0; i < 6; i++) { const [a, b] = canto(i), [c, d] = canto(i + 1); if (dentro) P.push(dentro * a, 0, dentro * b, dentro * c, 0, dentro * d, r * a, 0, r * b, r * a, 0, r * b, dentro * c, 0, dentro * d, r * c, 0, r * d); else P.push(0, 0, 0, r * c, 0, r * d, r * a, 0, r * b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); return g; });
  const luz = (c, o) => uma(`luz:${c}:${o}`, () => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }));
  function marca(x, z, y, c, o, borda, largura = .1) { const f = new T.Mesh(hex(.94), luz(c, o)), b = new T.Mesh(hex(.95, .95 - largura), luz(borda, .95)); f.position.set(x, y, z); b.position.set(x, y + .005, z); f.renderOrder = 1; b.renderOrder = 2; avisos.add(f, b); }
  const etiqueta = (t, fundo) => uma(`txt:${t}:${fundo}`, () => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = '700 52px system-ui'; x.font = f; const w = Math.ceil(x.measureText(t).width) + 44; c.width = w; c.height = 76; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = fundo; x.beginPath(); x.roundRect(2, 2, w - 4, 72, 30); x.fill(); x.fillStyle = '#fff'; x.fillText(t, w / 2, 40); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; return { m: new T.SpriteMaterial({ map: tx, depthTest: false, depthWrite: false }), r: w / 76 };
  });
  function escreve(t, x, y, z, fundo = '#000b', h = .42) { const e = etiqueta(t, fundo), s = new T.Sprite(e.m); s.scale.set(h * e.r, h, 1); s.position.set(x, y, z); s.renderOrder = 10; avisos.add(s); }

  // ---------- peças ----------
  const sombra = (g, p) => { g.traverse(o => { if (o.isMesh) o.castShadow = true; if (p) o.userData.p = p; }); return g; };
  const mini = (geo, mat, escala, x, z, giro = 0) => { const m = new T.Mesh(geo, mat); m.scale.setScalar(escala); m.position.set(x, ALTO, z); m.rotation.y = giro; m.receiveShadow = true; return sombra(m); };
  const emPe = []; // fichas que ficam sempre de frente para a câmera
  const rosto = (f, oculto) => comFoto(`rosto:${oculto ? f.cor : f.key}`, ficha[f.cor], () => fotoFicha(oculto ? `verso:${f.cor}` : f.key), { brilha: true });
  /** Ficha em pé, inclinada para quem olha; `queda` (0 a 1) deita ela de costas. */
  function deita(g) { const d = g.userData.deita; if (!d || !visto) return; const e = visto.t * Math.PI / 180, v = visto.t > 80 ? e : e * .72, a = v + (g.userData.queda ?? 0) * (Math.PI / 2 - v); d.rotation.x = -a; d.position.z = g.userData.r * Math.sin(a) * .8; }
  function inimigo(f, p, x, z, vira) {
    const g = new T.Group(), d = new T.Group(), giro = new T.Group(), r = .5, disco = uma('face', () => new T.CircleGeometry(r * .93, 40)), aro = new T.Mesh(uma('disco', () => new T.CylinderGeometry(r, r, .09, 40)), liso(ficha[f.cor])), face = new T.Mesh(disco, rosto(f, !f.visivel)), pe = new T.Mesh(uma('pe', () => new T.CylinderGeometry(.24, .3, .09, 24)), liso('#17191e'));
    aro.rotation.x = Math.PI / 2; giro.position.y = r; face.position.z = .05; pe.position.y = .045; giro.add(aro, face); if (vira) { const c = new T.Mesh(disco, rosto(f, true)); c.rotation.y = Math.PI; c.position.z = -.05; giro.add(c); }
    d.add(giro); d.position.y = .07; g.userData = { deita: d, giro, r }; g.add(d, pe); g.position.set(x, ALTO, z); emPe.push(g); vivos.add(sombra(g, p)); return g;
  }
  const viraFicha = (g, de) => cena1(de, 650, v => { const e = suave(v); g.userData.giro.rotation.y = Math.PI * (1 - e); g.position.y = ALTO + .45 * Math.sin(Math.PI * e); });
  const derruba = (g, de) => cena1(de, 900, v => { const q = Math.min(1, v / .55), s = Math.max(0, (v - .65) / .35); g.userData.queda = q * q; deita(g); g.position.y = ALTO - .3 * s; g.scale.setScalar(1 - .7 * s); g.visible = v < 1; });
  /** A peça aparece crescendo no lugar. */
  const surge = (o, de) => { const b = o.scale.x; return cena1(de, 380, v => { o.visible = v > 0; o.scale.setScalar(b * Math.max(.01, quica(v))); }); };
  function bandeira(c, x, z) { const m = new T.Mesh(uma('mastro', () => new T.CylinderGeometry(.025, .025, .85, 8)), liso('#d8cfbd')), b = new T.Mesh(uma('pano', () => new T.PlaneGeometry(.42, .27)), liso(c, { side: T.DoubleSide })), g = new T.Group(); m.position.y = .42; b.position.set(.22, .7, 0); g.add(m, b); g.position.set(x, ALTO, z); emPe.push(g); vivos.add(sombra(g)); return g; }

  const meioDe = new Map(), fichasEm = new Map(); // onde cada herói aparece agora e onde cada ficha ficou na última pintura
  const vagaFicha = (p, i, n, J, comHeroi) => { const [x, z] = pos(p), alto = J.mapa[p].local === 'city' ? .62 : 0; return [x + (n > 1 ? (i - (n - 1) / 2) * Math.min(.5, 1.3 / n) : 0), z + (alto || (comHeroi ? -.35 : 0)) + i * .07]; };
  /** `E.antes` é o retrato da pintura anterior e `E.rastro`, por herói, os espaços por onde ele passou desde então. Sem `antes`, nada se mexe. */
  function pinta(E) {
    const nova = E !== atual, J = E.J, A = E.antes; atual = E; vivos.clear(); avisos.clear(); avisos.visible = true; emPe.length = 0; filme = [];
    if (nova) { E.saida = new Map([...meioDe].map(([c, m]) => [c, { x: m.x, z: m.z, resto: m.resto }])); E.fichas = new Map(fichasEm); fichasEm.clear(); }
    for (const g of [...fixos.children]) { g.rotation.x = g.position.y = 0; g.scale.setScalar(1); if (g.userData.avesso) { g.remove(g.userData.avesso); delete g.userData.avesso; } if (J.tiles[g.userData.ab] !== g.userData.key) { g.userData.topo.dispose(); fixos.remove(g); } }
    for (const [ab, key] of Object.entries(J.tiles)) if (!fixos.children.some(g => g.userData.ab === ab)) fixos.add(tile(ab, key, J));
    // 1. os heróis andam
    let fim = 0; const andam = E.herois.map(h => {
      const [x, z] = pos(h.p), fimH = [x + h.lado * .7, z + (J.mapa[h.p].local === 'city' ? .62 : .12)], era = A?.herois[h.key]; if (!era) return { h, l: [fimH] };
      const s = E.saida.get(h.key), ini = s ? [s.x, s.z] : [pos(era)[0], pos(era)[1] + .12], meio = (E.rastro?.[h.key] ?? []).slice(0, -1).map(p => [pos(p)[0], pos(p)[1] + .12]), l = [ini, ...s?.resto ?? [], ...meio, fimH].filter((a, i, t) => !i || Math.hypot(a[0] - t[i - 1][0], a[1] - t[i - 1][1]) > .02);
      if (l.length > 1) fim = Math.max(fim, Math.min(2400, 380 * (l.length - 1))); return { h, l };
    });
    // 2. os tiles novos viram
    const chega = new Map(); let n = 0; if (A) for (const g of fixos.children) if (!A.tiles[g.userData.ab]) { const f = viraTile(g, fim + 260 * n++), c = xy(centro(...xy(g.userData.ab))); for (const [q, r] of FLOR) chega.set(k(c[0] + q, c[1] + r), f); }
    const pousou = Math.max(fim, ...chega.values()); let virou = pousou, caiu = 0; n = 0;
    // 3. o que está nos espaços: vira ao ser revelado, cai ao ser derrotado
    for (const [p, h] of Object.entries(J.mapa)) {
      const [x, z] = pos(p), a = A?.mapa[p], novo = chega.get(p);
      if (h.local === 'city') { const c = h.cores[0], g = modelo('city'), mat = comFoto(`city:${c}`, { white: '#eee', blue: '#7aa7dd', red: '#cc6655', green: '#6fae74' }[c], urlDe(`city_${c}`)); if (g) { const m = mini(g, mat, .74, x, z); m.userData.p = p; vivos.add(m); if (novo) surge(m, novo); } }
      if (h.ruina && !h.escudo) {
        const mat = r => comFoto(`ficha:${r}`, '#e8bd35', () => fotoFicha(r), { transparent: true }), certo = mat(h.ruina.visivel ? h.ruina.key : 'verso:ruina'), m = new T.Mesh(uma('ruina', () => new T.PlaneGeometry(.95, .74)), certo); m.rotation.x = -Math.PI / 2; m.position.set(x, ALTO + .015, z); vivos.add(m);
        if (novo) surge(m, novo); else if (a?.ruina === false && h.ruina.visivel) { const o = mat('verso:ruina'); virou = Math.max(virou, cena1(pousou, 650, v => { const e = suave(v); m.material = e < .5 ? o : certo; m.rotation.x = -Math.PI / 2 + (e < .5 ? e : e - 1) * Math.PI; m.position.y = ALTO + .015 + .6 * Math.sin(Math.PI * e); })); }
      }
      const comHeroi = E.herois.some(o => o.p === p), livres = (a?.inimigos ?? []).map((f, i) => ({ ...f, i }));
      h.inimigos.forEach((f, i) => {
        const [X, Z] = vagaFicha(p, i, h.inimigos.length, J, comHeroi), q = livres.findIndex(o => o.key === f.key), o = q < 0 ? null : livres.splice(q, 1)[0], vira = !!o && !o.visivel && f.visivel, g = inimigo(f, p, X, Z, vira), v0 = o && E.fichas.get(`${p}:${o.i}`); fichasEm.set(`${p}:${i}`, [X, Z]);
        if (v0 && Math.hypot(v0[0] - X, v0[1] - Z) > .02) cena1(0, 300, v => { g.position.x = mistura(v0[0], X, suave(v)); g.position.z = mistura(v0[1], Z, suave(v)); });
        if (vira) virou = Math.max(virou, viraFicha(g, pousou + 140 * n++)); else if (A && !o) surge(g, novo ?? pousou);
      });
      for (const o of livres) caiu = Math.max(caiu, 1), E.caem = [...(E.caem ?? []).filter(c => c.id !== `${p}:${o.i}`), { id: `${p}:${o.i}`, o, p, em: E.fichas.get(`${p}:${o.i}`) ?? vagaFicha(p, o.i, a.inimigos.length, J, false) }];
      if (h.escudo) { const b = bandeira(E.corDono(h), x + .5, z - .45); if (a && !a.escudo) (E.hasteia ??= new Set()).add(p); b.userData.de = p; }
    }
    n = 0; for (const { o, em } of E.caem ?? []) caiu = Math.max(caiu, derruba(inimigo(o, undefined, ...em), virou + 120 * n++)); // caídos não respondem ao toque
    if (E.hasteia) for (const b of vivos.children) if (E.hasteia.has(b.userData.de)) surge(b, Math.max(virou, caiu - 250));
    for (const [p, m] of E.marcas) { const [x, z] = pos(p), y = m.novo ? .02 : ALTO + .02; if (m.fundo) marca(x, z, y, m.fundo, m.novo ? .12 : .34, m.borda, m.forte ? .13 : .07); if (m.texto) escreve(m.texto, x, m.novo ? .2 : ALTO + .12, z + (m.novo ? 0 : .52), m.luta ? '#b3261ee6' : '#000c', m.novo ? .5 : .42); }
    if (pousou) cena1(0, pousou, v => { avisos.visible = v === 1; });
    for (const { h, l } of andam) {
      const [X, Z] = l.at(-1), g = modelo(h.key), disco = (c, r, a, y, cor) => { const m = new T.Mesh(uma(c, () => new T.CylinderGeometry(r, r, a, 40)), liso(cor)); m.position.set(X, ALTO + y, Z); vivos.add(m); return m; }, corpo = g ? mini(g, comFoto(`heroi:${h.key}`, h.cor, urlDe(h.key), { roughness: .6 }), .5, X, Z) : sombra(new T.Mesh(uma('peao', () => new T.ConeGeometry(.3, .9, 20)), liso(h.cor)));
      const base = g ? ALTO : ALTO + .45, bases = [disco('anel', .57, .03, .015, h.cor), h.eu ? disco('anelEu', .63, .02, .01, '#fff') : null].filter(Boolean); corpo.position.set(X, base, Z); if (g) emPe.push(corpo); vivos.add(corpo); const m = { x: X, z: Z, resto: [] }; meioDe.set(h.key, m); if (l.length < 2) continue;
      const passos = l.length - 1; cena1(0, Math.min(2400, 380 * passos), v => {
        const u = v * passos, i = Math.min(passos - 1, Math.floor(u)), e = suave(u - i), [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); m.x = mistura(a[0], b[0], e); m.z = mistura(a[1], b[1], e); m.resto = v < 1 ? l.slice(i + 1, -1) : [];
        corpo.position.set(m.x, base + Math.min(1.3, .28 * d) * Math.sin(Math.PI * e), m.z); for (const o of bases) { o.position.x = m.x; o.position.z = m.z; }
      });
    }
    for (const c of filme) c.f(0); if (filme.length && !E.t0) { if (!faltam) comeca(E); else setTimeout(comeca, E.espera ?? 1200, E); }
    sol.color.set(J.noite ? '#b9ccff' : '#fff3dc'); sol.intensity = J.noite ? 2.4 : 3.2; ceu.color.set(J.noite ? '#c3d0ff' : '#fff'); ceu.intensity = J.noite ? 2 : 2.6; if (cam) aponta(cam, cam.escala); pede();
  }

  /** `c` é a mesma câmera dos mapas planos (centro, zoom e giro); `t` é a inclinação, em graus: 90 = vista de cima. */
  function aponta(c, escala) { const n = { x: c.x, y: c.y, z: c.z, g: c.g, t: c.t, escala }; if (desliza && Object.keys(n).some(e => n[e] !== cam[e])) desliza = null; cam = n; olha(cam); pede(); }
  /** Leva a câmera de `de` (vinda de `vista()`) até onde ela foi apontada. Mexer no mapa interrompe. */
  function chegaDe(de) { if (!de || ['x', 'y', 'z', 'g', 't'].every(e => Math.abs(de[e] - cam[e]) < .01)) return; desliza = { de, t0: performance.now() }; pede(); }
  function olha(c) {
    const { escala } = c, w = alvo.clientWidth, h = alvo.clientHeight; if (!w || !h) return; visto = c; const pr = Math.min(2, devicePixelRatio || 1); if (tela.width !== Math.floor(w * pr) || tela.height !== Math.floor(h * pr) || R.getPixelRatio() !== pr) { R.setPixelRatio(pr); R.setSize(w, h, false); }
    const x = c.x / escala, z = c.y / escala, g = c.g * Math.PI / 180, e = c.t * Math.PI / 180, d = h / (2 * c.z * escala * Math.tan(FOV * Math.PI / 360)), ch = d * Math.cos(e);
    olho.aspect = w / h; olho.near = Math.max(.1, d / 20); olho.far = d * 6 + 40; olho.position.set(x + Math.sin(g) * ch, d * Math.sin(e), z + Math.cos(g) * ch); olho.up.set(-Math.sin(g) * Math.sin(e), Math.cos(e) + .001, -Math.cos(g) * Math.sin(e)); olho.lookAt(x, 0, z); olho.updateProjectionMatrix(); olho.updateMatrixWorld();
    for (const f of emPe) { f.rotation.y = g; deita(f); } // as fichas se inclinam para quem olha
    const s = Math.min(16, Math.max(7, d * .5)); sol.position.set(x - 6, 13, z + 3); sol.target.position.set(x, 0, z); Object.assign(sol.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 40 }); sol.shadow.camera.updateProjectionMatrix();
  }
  const raio = new T.Raycaster(), chao = new T.Plane(new T.Vector3(0, 1, 0), -ALTO), ponto = new T.Vector3();
  /** Espaço do mapa que está no ponto (x, y) da página: primeiro as peças em pé, depois o chão. */
  function acha(x, y) {
    const r = tela.getBoundingClientRect(); raio.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), olho);
    const o = raio.intersectObjects(vivos.children, true).find(i => i.object.userData.p); if (o) return o.object.userData.p; if (!raio.ray.intersectPlane(chao, ponto)) return null;
    const r2 = ponto.z / 1.5, q2 = ponto.x / RQ - r2 / 2; let q = Math.round(q2), s = Math.round(r2), u = Math.round(-q2 - r2); const a = Math.abs(q - q2), b = Math.abs(s - r2), c = Math.abs(u + q2 + r2); if (a > b && a > c) q = -s - u; else if (b > c) s = -q - u; return k(q, s);
  }
  /** Onde o espaço `p` aparece na página. */
  function onde(p) { const [x, z] = pos(p), v = new T.Vector3(x, ALTO, z).project(olho), r = tela.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
  tela.addEventListener('webglcontextlost', e => e.preventDefault()); tela.addEventListener('webglcontextrestored', pede);
  return { tela, pinta, aponta, acha, onde, chegaDe, esquece: () => { meioDe.clear(); fichasEm.clear(); }, vista: () => visto && { ...visto }, parado: () => !filme.length && !desliza, heroi: c => meioDe.get(c), pronto: () => Promise.all([...guarda].filter(([c]) => c.startsWith('malha:')).map(([, e]) => e.p)) };
}
