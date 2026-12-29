// Mapa em 3D. Só desenha: o que cada espaço significa e o que o toque faz vem pronto de jogo.js (a mesma leitura dos outros mapas).
import * as T from './vendor/three.js?v=61';
import { DIR, centro, k, vizinhos, xy } from './motor/mapa.js?v=61'; import { gira } from './motor/quests.js?v=61';
/* global blobDe */
const RQ = Math.sqrt(3), ALTO = .16, FOV = 32, pos = p => { const [q, r] = xy(p); return [RQ * (q + r / 2), 1.5 * r]; };
/** Heróis sem figura nos modelos: a peça com o retrato de cada um (12 lados, fundo transparente), que fica em pé no lugar dela. */
export const RETRATO = { krang: 908, braevalar: 903, ymirgh: 914 };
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
  // Na masmorra o dia se apaga e sobra a tocha de quem joga: um véu escuro, claro no meio, que segue o herói na tela. `escuro` vai de 0 a 1.
  const BREU = new T.Color('#050404'), chaoCor = new T.Color(); let escuro = 0, breu = null, claro = [2.4, 1.5], veu = null, chama = null;
  // O sol ou a lua no fundo: um desenho só de luz, preso à tela, pintado depois da mesa e antes das peças. O mapa passa sempre por cima.
  let astro = null, ehNoite = null;
  const desenhoAstro = noite => uma(`astro:${noite}`, () => {
    const N = 1024, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = N; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2); const luz = (raio, l) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, raio); for (const [p, k] of l) g.addColorStop(p, k); x.fillStyle = g; x.beginPath(); x.arc(0, 0, raio, 0, 7); x.fill(); };
    if (noite) {
      luz(N / 2, [[0, '#26305a'], [.22, '#1a2244'], [.5, '#0b0f22'], [1, '#000']]); x.save(); x.beginPath(); x.arc(0, 0, 118, 0, 7); x.arc(46, -30, 100, 0, 7, true); x.clip('evenodd'); x.beginPath(); x.arc(0, 0, 118, 0, 7); x.clip(); x.fillStyle = '#434e80'; x.fillRect(-130, -130, 260, 260); x.restore();
      x.fillStyle = '#6673b0'; for (const [a, d, t] of [[.4, 210, 9], [1.3, 250, 6], [2.2, 200, 7], [3.1, 270, 10], [4, 215, 6], [4.7, 290, 8], [5.5, 230, 7], [.9, 340, 6], [2.7, 360, 7], [5.1, 390, 6]]) { x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.beginPath(); for (let i = 0; i < 8; i++) { const R = i % 2 ? t * .3 : t, b = i * Math.PI / 4; x.lineTo(Math.sin(b) * R, -Math.cos(b) * R); } x.fill(); x.restore(); }
    } else {
      luz(N / 2, [[0, '#584317'], [.2, '#463719'], [.5, '#201b10'], [1, '#000']]); x.fillStyle = '#58451c'; for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * Math.PI / 8); const L = i % 2 ? 210 : 275; x.beginPath(); x.moveTo(-17, -134); x.quadraticCurveTo(-14, -190, i % 2 ? 0 : 8, -L); x.quadraticCurveTo(12, -190, 17, -134); x.fill(); x.restore(); }
      x.beginPath(); x.arc(0, 0, 112, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#4a3a1a'; x.beginPath(); x.arc(0, 0, 84, 0, 7); x.stroke();
    }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  });
  function poeAstro() {
    if (ehNoite === null) return; if (!astro) { astro = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ blending: 2, depthTest: false, depthWrite: false, fog: false })); astro.renderOrder = -2; astro.frustumCulled = false; mesa.renderOrder = -3; cena.add(astro); }
    const m = desenhoAstro(ehNoite); if (astro.material.map !== m) { astro.material.map = m; astro.material.needsUpdate = true; } astro.visible = escuro < 1; astro.material.color.setScalar(1 - escuro);
    const w = alvo.clientWidth, h = alvo.clientHeight, d = olho.near * 4, alt = 2 * d * Math.tan(olho.fov * Math.PI / 360), px = alt / h, lado = Math.min(1100, Math.max(620, Math.min(w, h) * 1.5)); astro.quaternion.copy(olho.quaternion); astro.scale.setScalar(lado * px); astro.position.set((w * (w > 600 ? .3 : .22)) * px, h * .2 * px, -d).applyQuaternion(olho.quaternion).add(olho.position);
  }
  const apaga = v => { escuro = v; sol.intensity = claro[0] * (1 - .3 * v); ceu.intensity = claro[1] * (1 - .45 * v); mesa.material.color.copy(chaoCor).lerp(BREU, v); };
  const mesa = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: '#1c1f26', roughness: 1 })); mesa.rotation.x = -Math.PI / 2; mesa.receiveShadow = true; cena.add(mesa);
  const fixos = new T.Group(), vivos = new T.Group(), avisos = new T.Group(); cena.add(fixos, vivos, avisos);
  let pedido = 0, atual = null, cam = null; const pede = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; const anda = passo(); poeAstro(); R.render(cena, olho); desenhaDados(); if (anda) pede(); }); };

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
    if (breu) { const v = Math.min(1, (agora - breu.t0) / 1400); apaga(breu.de + (breu.a - breu.de) * suave(v)); if (v === 1) breu = null; }
    if (filme.length && atual.t0) { const ms = (agora - atual.t0) * (atual.vel ?? 1); for (const c of filme) c.f(Math.max(0, Math.min(1, (ms - c.de) / c.dura))); filme = filme.filter(c => ms < c.de + c.dura); }
    return !!desliza || !!breu || (filme.length > 0 && !!atual.t0);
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

  // ---------- dados de mana ----------
  // Ficam numa cena à parte, em pixels da tela, por cima do mapa: os da Source no canto e, no meio, os que alguém acabou de rolar.
  const cenaD = new T.Scene(), olhoD = new T.PerspectiveCamera(10, 1, 1, 9), solD = new T.DirectionalLight('#fff', 2.6); solD.position.set(-1, 2, 5); cenaD.add(solD, new T.HemisphereLight('#fff', '#999', 2.3));
  const MANA = { red: '#d5483b', blue: '#3f86dc', white: '#f0f0ea', green: '#45a552', gold: '#e8bd35', black: '#16161c' }, FACES = Object.keys(MANA), LADO = 30, PASSO = 38; let artes = null, mao = null; // onde está a bandeja, para o toque não passar por ela
  /** Um desenho simples em cada face, para não depender só da cor. */
  const face = c => uma(`face:${c}`, () => {
    const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 256; x.scale(2, 2); x.fillStyle = MANA[c]; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = { white: '#8b8f9c', gold: '#7a5a08', black: '#b9b9d0' }[c] ?? '#fff'; x.lineWidth = 9; x.lineCap = 'round'; x.translate(64, 64); x.beginPath();
    if (c === 'red') { x.moveTo(0, -40); x.bezierCurveTo(8, -14, 32, -4, 27, 18); x.bezierCurveTo(24, 40, -24, 40, -27, 18); x.bezierCurveTo(-29, 2, -14, -4, -12, -18); x.bezierCurveTo(-6, -14, -2, -22, 0, -40); x.fill(); }
    if (c === 'blue') { for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.moveTo(0, 0); x.lineTo(0, -38); x.moveTo(-10, -32); x.lineTo(0, -22); x.lineTo(10, -32); } x.stroke(); }
    if (c === 'green') { x.moveTo(-28, 30); x.bezierCurveTo(-40, -22, 4, -40, 34, -34); x.bezierCurveTo(38, 4, 18, 36, -28, 30); x.fill(); x.beginPath(); x.strokeStyle = MANA.green; x.lineWidth = 6; x.moveTo(-34, 36); x.lineTo(16, -16); x.stroke(); }
    if (c === 'white') { for (let i = 0; i < 8; i++) { const r = i % 2 ? 12 : 40, a = i * Math.PI / 4; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.fill(); }
    if (c === 'gold') { x.arc(0, 0, 18, 0, 7); x.fill(); x.beginPath(); for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.moveTo(0, -28); x.lineTo(0, -40); } x.stroke(); }
    if (c === 'black') { x.arc(0, 0, 34, .7, 5.6); x.bezierCurveTo(-6, -24, -6, 18, 26, 22); x.fill(); }
    const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    // O desenho acima só aparece até chegar a face do dado original, que fica no repositório privado.
    (artes ??= blobDe('mana1_dado.webp').then(createImageBitmap)).then(b => { x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(b, FACES.indexOf(c) * 256, 0, 256, 256, 0, 0, 256, 256); t.needsUpdate = true; pede(); }).catch(() => { artes = null; }); return t;
  });
  const EIXOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(n => { const u = n[1] ? [0, 0, -n[1]] : [0, 1, 0]; return { n, u, r: [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]] }; });
  /** Cubo de lado 1 com cantos redondos: cada face é uma grade puxada para a borda arredondada. */
  const cubo = () => uma('cubo', () => {
    const P = [], N = [], U = [], I = [], g = new T.BufferGeometry(), n = 10, raio = .13, dentro = .5 - raio;
    EIXOS.forEach((f, c) => { const b = P.length / 3; g.addGroup(I.length, n * n * 6, c); for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = i / n - .5, d = j / n - .5, p = [0, 1, 2].map(e => f.n[e] * .5 + f.r[e] * a + f.u[e] * d), q = p.map(v => Math.max(-dentro, Math.min(dentro, v))), v = p.map((x, e) => x - q[e]), h = Math.hypot(...v); P.push(...q.map((x, e) => x + v[e] / h * raio)); N.push(...v.map(x => x / h)); U.push(a + .5, d + .5); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = b + i * (n + 1) + j, d = a + n + 1; I.push(a, d, d + 1, a, d + 1, a + 1); } });
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); return g;
  });
  const materiais = gasto => uma(`dado:${gasto}`, () => FACES.map(c => new T.MeshStandardMaterial({ map: face(c), color: gasto ? '#7d7d84' : '#fff', roughness: .8 })));
  /** Giro que deixa a face da cor para cima. */
  const giroDe = c => uma(`giro:${c}`, () => { const { n, u, r } = EIXOS[FACES.indexOf(c)], g = new T.Group(); g.quaternion.setFromRotationMatrix(g.matrix.clone().set(...r, 0, ...n, 0, ...u.map(x => -x), 0, 0, 0, 0, 1)); return g.quaternion.clone(); });
  function dado(c, lado, x, y, gasto) {
    const fora = new T.Group(), m = new T.Mesh(cubo(), materiais(!!gasto)); fora.rotation.x = 1.33; fora.scale.setScalar(lado); fora.position.set(x, y, 0); m.quaternion.copy(giroDe(c)); fora.add(m); fora.userData = { m, x, y, lado, c }; cenaD.add(fora); mesaD.push(fora); return fora;
  }
  let mesaD = []; const giroX = new T.Group().quaternion.clone(), eixo = new T.Vector3();
  /** O dado rola de `era` até a cor certa, quicando; `vx` é de onde ele vem, em pixels. */
  function rola(g, i, era, v, vx, alto) {
    const { m, x, y, c } = g.userData, e = 1 - (1 - v) ** 3; m.quaternion.slerpQuaternions(giroDe(era ?? c), giroDe(c), Math.min(1, e * 1.4)); eixo.set(1, .35 + .2 * (i % 3), i % 2 ? .6 : -.6).normalize(); m.quaternion.premultiply(giroX.setFromAxisAngle(eixo, (1 - e) * Math.PI * (4 + i % 3)));
    g.position.set(x + vx * (1 - e), y + alto * Math.abs(Math.cos(Math.PI * 2.5 * v)) * (1 - v) ** 1.5, 30 * (1 - v));
  }
  const fundoD = (w, h) => uma(`bandeja:${w}`, () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w * 2; c.height = h * 2; x.fillStyle = '#0c0d11c0'; x.strokeStyle = '#ffffff30'; x.lineWidth = 2; x.beginPath(); x.roundRect(2, 2, w * 2 - 4, h * 2 - 4, 22); x.fill(); x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); });
  /** Monta a bandeja e os dados rolados; `de` é quando os do meio entram. Os que mudaram rolam. */
  let ultimoD = null; // o que está na mesa e o tamanho da tela em que foi montado
  function pintaDados(E, de) {
    for (const g of mesaD) cenaD.remove(g); mesaD = []; mao = null; const l = E.J.fonte, A = E.antes, w = alvo.clientWidth, h = alvo.clientHeight; if (!w) return; ultimoD = { E, w, h }; if (l.length) {
      const W = alvo.parentElement?.querySelector('#sFonte')?.offsetWidth || l.length * PASSO + 12, passo = (W - 12) / l.length, H = 46, x0 = 8 - w / 2, y0 = h / 2 - 8 - H / 2, b = new T.Mesh(uma('chapa', () => new T.PlaneGeometry(1, 1)), fundoD(W, H)); b.scale.set(W, H, 1); b.position.set(x0 + W / 2, y0, -18); cenaD.add(b); mesaD.push(b); mao = { w: W + 8, h: H + 8 };
      l.forEach((d, i) => {
        const x = x0 + 6 + passo * (i + .5), a = A?.fonte?.find(o => o.id === d.id), g = dado(d.cor, d.usado ? LADO * .74 : LADO, x, y0, d.usado); if (!A?.fonte) return; const rolou = !a || d.n > a.n;
        if (rolou) cena1(90 * i, 1000, v => { rola(g, i, a?.cor, v, a ? 0 : -90, 7); g.scale.setScalar(g.userData.lado * (1 + .3 * Math.sin(Math.PI * v))); }); else if (a.cor !== d.cor) cena1(0, 500, v => g.userData.m.quaternion.slerpQuaternions(giroDe(a.cor), giroDe(d.cor), suave(v))); else if (!!a.usado !== !!d.usado) cena1(0, 420, v => { const e = suave(v); g.scale.setScalar(mistura(a.usado ? LADO * .74 : LADO, g.userData.lado, e)); g.position.y = y0 + 14 * Math.sin(Math.PI * e); });
      }); }
    const novos = A?.rolagens === undefined ? [] : (E.rolagens ?? []).slice(A.rolagens).slice(-6), L = Math.min(58, (w - 40) / Math.max(1, novos.length) / 1.35);
    novos.forEach((c, i) => { const g = dado(c, L, (i - (novos.length - 1) / 2) * L * 1.35, h * .1, false); g.visible = false; cena1(de + 130 * i, 2300, v => { g.visible = v > 0 && v < 1; rola(g, i, null, Math.min(1, v / .48), w * .7, 90); g.scale.setScalar(L * (v > .88 ? Math.max(.01, 1 - (v - .88) / .12) : 1)); }); });
  }
  function poeVeu(w, h) {
    if (!veu) { if (!escuro) return; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; const g = x.createRadialGradient(256, 256, 0, 256, 256, 256); for (const [p, k] of [[0, '#ff96461f'], [.05, '#ff8a3c26'], [.12, '#5a260c55'], [.2, '#120906a8'], [.32, '#070404d6'], [1, '#050303e6']]) g.addColorStop(p, k); x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; veu = new T.Mesh(uma('chapa', () => new T.PlaneGeometry(1, 1)), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); veu.renderOrder = -1; cenaD.add(veu); }
    veu.visible = escuro > 0 && !!chama; if (!veu.visible) return; const v = new T.Vector3(chama[0], ALTO + .3, chama[1]).project(olho), b = new T.Vector3(chama[0] + RQ, ALTO + .3, chama[1]).project(olho), hex = Math.hypot((b.x - v.x) * w, (b.y - v.y) * h) / 2, x = v.x * w / 2, y = v.y * h / 2;
    const L = Math.max(2 * (Math.hypot(w, h) + Math.hypot(x, y)), hex * 22) * (1 + 3 * (1 - escuro)); veu.scale.set(L, L, 1); veu.position.set(x, y, -200); veu.material.opacity = Math.min(1, escuro * 1.6);
  }
  function desenhaDados() {
    if (!mesaD.length && !escuro) return; const w = alvo.clientWidth, h = alvo.clientHeight, d = 2600; if (!w || !h) return; if (ultimoD && (ultimoD.w !== w || ultimoD.h !== h)) pintaDados({ ...ultimoD.E, antes: undefined }, 0); olhoD.fov = Math.atan(h / 2 / d) * 360 / Math.PI; olhoD.aspect = w / h; olhoD.near = d - 400; olhoD.far = d + 400; olhoD.position.set(0, 0, d); olhoD.updateProjectionMatrix(); poeVeu(w, h);
    R.autoClear = false; R.clearDepth(); R.render(cenaD, olhoD); R.autoClear = true;
  }

  // ---------- combate ----------
  const ELEM = { physical: '#ffe9b0', fire: '#ff7a2e', ice: '#8fdcff', cold_fire: '#b98cff' };
  /** Figuras de luz que sempre olham para a câmera. */
  const brilho = tipo => uma(`brilho:${tipo}`, () => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.translate(64, 64); x.fillStyle = x.strokeStyle = '#fff';
    if (tipo === 'bola') { const g = x.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffffd0'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); }
    if (tipo === 'estouro') { x.beginPath(); for (let i = 0; i < 20; i++) { const r = i % 2 ? 22 : i % 4 ? 46 : 62, a = i * Math.PI / 10; x.lineTo(Math.sin(a) * r, Math.cos(a) * r); } x.fill(); }
    if (tipo === 'escudo') { x.beginPath(); x.moveTo(0, -56); x.quadraticCurveTo(24, -42, 46, -42); x.bezierCurveTo(48, 10, 30, 42, 0, 58); x.bezierCurveTo(-30, 42, -48, 10, -46, -42); x.quadraticCurveTo(-24, -42, 0, -56); x.globalAlpha = .55; x.fill(); x.globalAlpha = 1; x.lineWidth = 7; x.stroke(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  });
  function luzinha(tipo, c, n) { const m = uma(`fx:${tipo}:${n}`, () => new T.SpriteMaterial({ map: brilho(tipo), depthTest: false, depthWrite: false, transparent: true })); m.color.set(c); const s = new T.Sprite(m); s.renderOrder = 12; s.visible = false; vivos.add(s); return s; }
  /** Dá a hora de cada lance. `cai` diz quando cada derrotado leva o golpe. */
  function planeja(lances, de) { const cai = new Map(), l = []; let t = de; for (const e of (lances ?? []).slice(-8)) { const bate = e.t === 'golpe' ? { melee: 320, ranged: 460, siege: 720 }[e.kind] : 300; l.push({ ...e, de: t, bate: t + bate }); if (e.t === 'golpe') for (const a of e.alvos) cai.set(a.id, t + bate); t += bate + { golpe: 420, bloqueio: 460, dano: 520, ferida: 300, inicio: 140 }[e.t]; } return { l, cai, fim: t }; }
  function encena(l, fichas, corpos) {
    let n = 0; const vaivem = v => v < .42 ? suave(v / .42) : v < .55 ? 1 : 1 - suave((v - .55) / .45);
    const investe = (o, x, z, X, Z, de, dura, quanto) => cena1(de, dura, v => { if (v <= 0) return; const e = v < 1 ? vaivem(v) * Math.min(quanto, 1.5 / Math.max(.1, Math.hypot(X - x, Z - z))) : 0; o.position.x = mistura(x, X, e); o.position.z = mistura(z, Z, e); });
    const estoura = (x, z, c, de, tam = 1.5) => { const s = luzinha('estouro', c, n++); s.position.set(x, ALTO + .55, z); cena1(de, 380, v => { s.visible = v > 0 && v < 1; s.scale.setScalar(Math.max(.01, tam * (1 - (1 - v) ** 3))); s.material.opacity = 1 - v * v; }); };
    for (const e of l) {
      const h = corpos.get(e.h), alvos = e.alvos.map(a => fichas.get(a.id)).filter(Boolean); if (!h) continue; const [hx, hz] = [h.x, h.z], c = ELEM[e.el] ?? ELEM.physical;
      if (e.t === 'inicio') for (const a of alvos) cena1(e.de, 420, v => { if (v > 0) a.g.position.y = ALTO + .4 * Math.sin(Math.PI * v); });
      if (e.t === 'golpe' && alvos.length) {
        if (e.kind === 'melee') { const X = alvos.reduce((s, a) => s + a.x, 0) / alvos.length, Z = alvos.reduce((s, a) => s + a.z, 0) / alvos.length; investe(h.o, hx, hz, X, Z, e.de, 760, .62); cena1(e.de, 760, v => { if (v > 0) h.o.position.y = h.y + .35 * Math.sin(Math.PI * v); }); }
        else for (const a of alvos) { const s = luzinha('bola', c, n++), alto = e.kind === 'siege' ? 2.4 : .35, tam = e.kind === 'siege' ? .85 : .55; cena1(e.de, e.bate - e.de, v => { s.visible = v > 0 && v < 1; s.position.set(mistura(hx, a.x, v), ALTO + .6 + alto * Math.sin(Math.PI * v), mistura(hz, a.z, v)); s.scale.setScalar(tam); }); }
        for (const a of alvos) estoura(a.x, a.z, c, e.bate, e.kind === 'siege' ? 2.1 : 1.5);
      }
      const a = alvos[0]; if ((e.t === 'bloqueio' || e.t === 'dano') && a) investe(a.g, a.x, a.z, hx, hz, e.de, 700, .6);
      if (e.t === 'bloqueio') { const s = luzinha('escudo', c, n++), k = a ? .3 : 0; s.position.set(mistura(hx, a?.x ?? hx, k), ALTO + .75, mistura(hz, a?.z ?? hz, k)); cena1(e.bate - 160, 760, v => { s.visible = v > 0 && v < 1; s.scale.setScalar(Math.max(.01, 1.15 * quica(Math.min(1, v / .35)))); s.material.opacity = v > .6 ? 1 - (v - .6) / .4 : 1; }); }
      if (e.t === 'dano' || e.t === 'ferida') {
        cena1(e.bate, 460, v => { if (v > 0) h.o.position.x = hx + .14 * Math.sin(v * 22) * (1 - v); }); if (e.n || e.t === 'dano') estoura(hx, hz, e.n ? '#ff4a3d' : '#c9ccd4', e.bate, e.n ? 1.6 : 1);
        if (e.texto) { const m = etiqueta(e.texto, '#b3261ef0'), s = new T.Sprite(m.m); s.renderOrder = 13; s.scale.set(.5 * m.r, .5, 1); vivos.add(s); cena1(e.bate, 1500, v => { s.visible = v > 0 && v < 1; s.position.set(hx, ALTO + 1.2 + .7 * suave(Math.min(1, v * 1.5)), hz); }); }
      }
    }
  }

  // ---------- tiles ----------
  const FLOR = [[0, 0], ...Object.values(DIR)], geoTile = (() => {
    const P = [], U = [], L = [], S = new Set(FLOR.map(a => k(...a))), lado = 3 * RQ, alt = 5, v = (x, y, z) => { P.push(x, y, z); };
    for (const [q, r] of FLOR) { const [x, z] = pos(k(q, r)); for (let i = 0; i < 6; i++) { const [a, b] = canto(i), [c, d] = canto(i + 1); for (const [X, Z] of [[x, z], [x + c, z + d], [x + a, z + b]]) { v(X, ALTO, Z); U.push(X / lado + .5, .5 - Z / alt); } } }
    for (const [q, r] of FLOR) { const [x, z] = pos(k(q, r)); for (let i = 0; i < 6; i++) { const [a, b] = canto(i), [c, d] = canto(i + 1), viz = Object.values(DIR).find(([s, t]) => { const [X, Z] = pos(k(s, t)); return Math.hypot(X - RQ * Math.cos(Math.PI / 3 * i), Z - RQ * Math.sin(Math.PI / 3 * i)) < .1; }); if (S.has(k(q + viz[0], r + viz[1]))) continue; for (const [X, Y, Z] of [[a, ALTO, b], [c, ALTO, d], [c, 0, d], [a, ALTO, b], [c, 0, d], [a, 0, b]]) L.push(x + X, Y, z + Z); } }
    const topo = new T.BufferGeometry(); topo.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); topo.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); topo.computeVertexNormals();
    const borda = new T.BufferGeometry(); borda.setAttribute('position', new T.BufferAttribute(new Float32Array(L), 3)); borda.computeVertexNormals(); return { topo, borda };
  })();
  function tile(ab, key, J) {
    const giro = J.giro?.[ab] ?? 0, lados = ['C', ...Object.keys(DIR)].map(s => s === 'C' ? [0, 0] : DIR[gira(s, giro)]); // o tile pode entrar girado
    const c = centro(...xy(ab)), [x, z] = pos(c), g = new T.Group(), [Q, S] = xy(c), cores = []; for (const [q, r] of lados) { const a = cor(terreno[J.mapa[k(Q + q, S + r)].terreno]); for (let i = 0; i < 18; i++) cores.push(a.r, a.g, a.b); }
    const topo = geoTile.topo.clone(); topo.setAttribute('color', new T.BufferAttribute(new Float32Array(cores), 3)); const m = new T.Mesh(topo, comFoto(`tile:${key}`, '#fff', () => fotoTile(key), { vertexColors: true, roughness: .95 })), b = new T.Mesh(geoTile.borda, liso('#3a332a', { side: T.DoubleSide }));
    m.rotation.y = giro * Math.PI / 3; m.receiveShadow = b.castShadow = true; g.add(m, b); g.position.set(x, 0, z); g.userData = { ab, key, giro, topo }; return g;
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
  /** Herói sem figura: o retrato dele em pé, com a borda da cor dele. */
  function retrato(h) {
    const g = new T.Group(), d = new T.Group(), r = .62, borda = new T.Mesh(uma('retrato', () => new T.CylinderGeometry(r, r, .07, 12).rotateX(Math.PI / 2)), liso(h.cor)), frente = new T.Mesh(uma('retratoFrente', () => new T.PlaneGeometry(r * 1.98, r * 1.98)), comFoto(`retrato:${h.key}`, h.cor, async () => URL.createObjectURL(await blobDe(`${RETRATO[h.key]}_m.webp`)), { alphaTest: .5 })), pe = new T.Mesh(uma('retratoPe', () => new T.CylinderGeometry(.3, .36, .1, 24)), liso(h.cor));
    borda.position.y = frente.position.y = r; frente.position.z = .037; d.position.y = .06; d.add(borda, frente); pe.position.y = .05; g.userData = { deita: d, r }; g.add(d, pe); return sombra(g);
  }
  const derruba = (g, de) => cena1(de, 900, v => { const q = Math.min(1, v / .55), s = Math.max(0, (v - .65) / .35); g.userData.queda = q * q; deita(g); g.position.y = ALTO - .3 * s; g.scale.setScalar(1 - .7 * s); g.visible = v < 1; });
  /** A peça aparece crescendo no lugar. */
  const surge = (o, de) => { const b = o.scale.x; return cena1(de, 380, v => { o.visible = v > 0; o.scale.setScalar(b * Math.max(.01, quica(v))); }); };
  function bandeira(c, x, z) { const m = new T.Mesh(uma('mastro', () => new T.CylinderGeometry(.025, .025, .85, 8)), liso('#d8cfbd')), b = new T.Mesh(uma('pano', () => new T.PlaneGeometry(.42, .27)), liso(c, { side: T.DoubleSide })), g = new T.Group(); m.position.y = .42; b.position.set(.22, .7, 0); g.add(m, b); g.position.set(x, ALTO, z); emPe.push(g); vivos.add(sombra(g)); return g; }

  const meioDe = new Map(), fichasEm = new Map(); // onde cada herói aparece agora e onde cada ficha ficou na última pintura
  const vagaFicha = (p, i, n, J, comHeroi) => { const [x, z] = pos(p), alto = J.mapa[p].local === 'city' || J.mapa[p].lider ? .62 : 0; return [x + (comHeroi && !alto ? .4 : 0) + (n > 1 ? (i - (n - 1) / 2) * Math.min(.5, 1.3 / n) : 0), z + (alto || (comHeroi ? -.3 : 0)) + i * .07]; };
  /** `E.antes` é o retrato da pintura anterior e `E.rastro`, por herói, os espaços por onde ele passou desde então. Sem `antes`, nada se mexe. */
  function pinta(E) {
    const nova = E !== atual, J = E.J, A = E.antes; atual = E; vivos.clear(); avisos.clear(); avisos.visible = true; emPe.length = 0; filme = [];
    if (nova) { E.saida = new Map([...meioDe].map(([c, m]) => [c, { x: m.x, z: m.z, resto: m.resto }])); E.fichas = new Map(fichasEm); fichasEm.clear(); }
    for (const g of [...fixos.children]) { g.rotation.x = g.position.y = 0; g.scale.setScalar(1); if (g.userData.avesso) { g.remove(g.userData.avesso); delete g.userData.avesso; } if (J.tiles[g.userData.ab] !== g.userData.key || (J.giro?.[g.userData.ab] ?? 0) !== g.userData.giro) { g.userData.topo.dispose(); fixos.remove(g); } }
    for (const [ab, key] of Object.entries(J.tiles)) if (!fixos.children.some(g => g.userData.ab === ab)) fixos.add(tile(ab, key, J));
    for (const [ab, key] of Object.entries(J.virados ?? {})) { const m = avesso(key), g = new T.Group(), [x, z] = pos(centro(...xy(ab))); m.castShadow = false; g.add(m); g.rotation.x = Math.PI; g.position.set(x, .01, z); vivos.add(g); }
    for (const q of E.quests ?? []) { const [x, z] = pos(q.p); escreve(q.texto, x + (q.i < 0 ? 0 : -.5 + q.i * .5), ALTO + (q.i < 0 ? .1 : .3), z + (q.i < 0 ? .6 : .25), q.cor, q.i < 0 ? .3 : .36); }
    // 1. os heróis andam
    let fim = 0; const andam = E.herois.map(h => {
      const [x, z] = pos(h.p), fimH = h.centro ? [x + h.lado * .55, z - .2] : [x + h.lado * .7 - (J.mapa[h.p]?.inimigos.length && J.mapa[h.p].local !== 'city' ? .4 : 0), z + (J.mapa[h.p]?.local === 'city' ? .62 : .12)], era = A?.herois[h.key]; if (!era) return { h, l: [fimH] };
      const s = E.saida.get(h.key), ini = s ? [s.x, s.z] : [pos(era)[0], pos(era)[1] + .12], meio = (E.rastro?.[h.key] ?? []).slice(0, -1).map(p => [pos(p)[0], pos(p)[1] + .12]), l = [ini, ...s?.resto ?? [], ...meio, fimH].filter((a, i, t) => !i || Math.hypot(a[0] - t[i - 1][0], a[1] - t[i - 1][1]) > .02);
      const ajeita = era === h.p && !meio.length; if (l.length > 1 && !ajeita) fim = Math.max(fim, Math.min(2400, 380 * (l.length - 1))); return { h, l, ajeita };
    });
    // 2. os tiles novos viram
    const chega = new Map(); let n = 0; if (A) for (const g of fixos.children) if (!A.tiles[g.userData.ab]) { const f = viraTile(g, fim + 260 * n++), c = xy(centro(...xy(g.userData.ab))); for (const [q, r] of FLOR) chega.set(k(c[0] + q, c[1] + r), f); }
    const pousou = Math.max(fim, ...chega.values()); let virou = pousou, caiu = 0; n = 0; const fichas = new Map(), corpos = new Map();
    // 3. o que está nos espaços: vira ao ser revelado, cai ao ser derrotado
    for (const [p, h] of Object.entries(J.mapa)) {
      const [x, z] = pos(p), a = A?.mapa[p], novo = chega.get(p);
      if (h.local === 'city') { const c = h.cores[0], g = modelo('city'), mat = comFoto(`city:${c}`, { white: '#eee', blue: '#7aa7dd', red: '#cc6655', green: '#6fae74' }[c], urlDe(`city_${c}`)); if (g) { const m = mini(g, mat, .74, x, z); m.userData.p = p; vivos.add(m); if (novo) surge(m, novo); } }
      if (h.local === 'ruined_city') { const g = modelo('city'); if (g) { const m = mini(g, liso('#6d655c'), .74, x, z); m.scale.y *= .4; m.userData.p = p; vivos.add(m); if (novo) surge(m, novo); } }
      if (['necropolis', 'graveyard', 'hidden_valley'].includes(h.local)) { const cem = h.local === 'graveyard', m = new T.Mesh(uma(cem ? 'disco' : 'hexagono', () => new T.CylinderGeometry(cem ? .72 : .97, cem ? .72 : .97, .02, cem ? 40 : 6)), comFoto(`sobre:${h.local}`, '#46523a', () => fotoFicha(`sobre:${h.local}`))); m.position.set(x, ALTO + .012, z); vivos.add(m); if (novo) surge(m, novo); if (cem) { const aro = new T.Mesh(uma('aroCem', () => new T.CylinderGeometry(.79, .79, .014, 40)), liso('#b58be0')); aro.position.set(x, ALTO + .007, z); vivos.add(aro); if (novo) surge(aro, novo); } }
      if (h.destruido || J.ap?.dragao?.pos.includes(p) && !J.ap.dragao.derrotado) { const dr = !h.destruido, m = new T.Mesh(uma(dr ? 'hexagono' : 'cinza', () => new T.CylinderGeometry(dr ? .97 : .62, dr ? .97 : .62, .02, dr ? 6 : 24)), dr ? liso('#5c1512') : comFoto('marca:destruido', '#2b211b', () => fotoFicha('marca:destruido'))); m.position.set(x, ALTO + .012, z); vivos.add(m); if (novo) surge(m, novo); }
      if (h.ruina && !h.escudo) {
        const mat = r => comFoto(`ficha:${r}`, '#e8bd35', () => fotoFicha(r), { transparent: true }), certo = mat(h.ruina.visivel ? h.ruina.key : 'verso:ruina'), m = new T.Mesh(uma('ruina', () => new T.PlaneGeometry(.88, 1.01)), certo); m.rotation.x = -Math.PI / 2; m.position.set(x, ALTO + .015, z); vivos.add(m);
        if (novo) surge(m, novo); else if (a?.ruina === false && h.ruina.visivel) { const o = mat('verso:ruina'); virou = Math.max(virou, cena1(pousou, 650, v => { const e = suave(v); m.material = e < .5 ? o : certo; m.rotation.x = -Math.PI / 2 + (e < .5 ? e : e - 1) * Math.PI; m.position.y = ALTO + .015 + .6 * Math.sin(Math.PI * e); })); }
      }
      const comHeroi = E.herois.some(o => o.p === p), livres = (a?.inimigos ?? []).map((f, i) => ({ ...f, i }));
      h.inimigos.forEach((f, i) => {
        const [X, Z] = vagaFicha(p, i, h.inimigos.length, J, comHeroi), q = livres.findIndex(o => o.id === f.id && o.key === f.key), o = q < 0 ? null : livres.splice(q, 1)[0], vira = !!o && !o.visivel && f.visivel, g = inimigo(f, p, X, Z, vira), v0 = o && E.fichas.get(`${p}:${o.i}`); fichasEm.set(`${p}:${i}`, [X, Z]); fichas.set(f.id, { g, x: X, z: Z });
        if (v0 && Math.hypot(v0[0] - X, v0[1] - Z) > .02) cena1(0, 300, v => { g.position.x = mistura(v0[0], X, suave(v)); g.position.z = mistura(v0[1], Z, suave(v)); });
        if (vira) virou = Math.max(virou, viraFicha(g, pousou + 140 * n++)); else if (A && !o) surge(g, novo ?? pousou);
      });
      for (const o of livres) caiu = Math.max(caiu, 1), E.caem = [...(E.caem ?? []).filter(c => c.id !== `${p}:${o.i}`), { id: `${p}:${o.i}`, o, p, em: E.fichas.get(`${p}:${o.i}`) ?? vagaFicha(p, o.i, a.inimigos.length, J, false) }];
      [...Object.values(h.marcas ?? {}), ...(h.druidas ?? []), ...(h.amiga ? h.fichas : []), ...h.inimigos.filter(f => f.persegue != null).map(f => f.persegue), ...[J.qt && !h.guardado ? J.qt.donos[h.inimigos[0]?.fac ?? h.inimigos[0]?.de] : undefined].filter(i => i !== undefined), ...(h.perseguido != null ? [h.perseguido] : [])].forEach((i, n) => bandeira(E.corH(i), x + .5 - n * .3, z - .45 - n * .06));
      if (h.escudo && !h.amiga) { const b = bandeira(E.corDono(h), x + .5, z - .45); if (a && !a.escudo) (E.hasteia ??= new Set()).add(p); b.userData.de = p; }
    }
    for (const m of J.muros ?? []) { // muralha: um murinho com ameias na borda entre os dois espaços
      const [[x1, z1], [x2, z2]] = m.split('|').map(pos), g = new T.Group(), pedra = liso('#b9ab8c', { roughness: .95, flatShading: true }), bloco = (l, a, f, X, Y) => { const b = new T.Mesh(uma('bloco', () => new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4)), pedra); b.scale.set(l, a, f); b.position.set(X, Y, 0); g.add(b); }; bloco(.98, .26, .12, 0, .13);
      for (let i = 0; i < 4; i++) bloco(.14, .1, .14, -.39 + i * .26, .31);
      g.position.set((x1 + x2) / 2, ALTO, (z1 + z2) / 2); g.rotation.y = -Math.atan2(z2 - z1, x2 - x1) + Math.PI / 2; vivos.add(sombra(g));
    }
    // 4. o combate: cada lance na sua hora; quem perde só cai depois de levar o golpe
    const luta = planeja(A ? E.rastro?.lances : null, virou); n = 0;
    for (const { o, em } of E.caem ?? []) { const g = inimigo(o, undefined, ...em); fichas.set(o.id, { g, x: em[0], z: em[1] }); caiu = Math.max(caiu, derruba(g, (luta.cai.get(o.id) ?? luta.fim + 120 * n++) + 60)); } // caídos não respondem ao toque
    for (const id of E.luta ?? []) { const f = fichas.get(id); if (!f) continue; const m = new T.Mesh(uma('emLuta', () => new T.CylinderGeometry(.46, .46, .02, 36)), luz('#ff4a3d', .85)); m.position.y = .02; f.g.add(m); }
    for (const { de, f } of E.invocados ?? []) { const i = fichas.get(de); if (!i) continue; const g = inimigo({ ...f, visivel: true }, undefined, i.x + .5, i.z + .28); g.scale.setScalar(.72); fichas.set(`${de}+`, { g, x: i.x + .5, z: i.z + .28 }); if (A && !A.invocados?.some(o => o.de === de && o.f.key === f.key)) surge(g, luta.fim); }
    const acerta = luta.l.some(e => e.t !== 'inicio') ? Math.max(luta.fim, caiu - 150) : 0; // no mesmo espaço, o herói só se ajeita depois da luta
    if (E.hasteia) for (const b of vivos.children) if (E.hasteia.has(b.userData.de)) surge(b, Math.max(virou, caiu - 250));
    for (const [p, m] of E.marcas) { const [x, z] = pos(p), y = m.novo ? .02 : ALTO + .02; if (m.fundo) marca(x, z, y, m.fundo, m.novo ? .12 : .34, m.borda, m.forte ? .13 : .07); if (m.texto) escreve(m.texto, x, m.novo ? .2 : ALTO + .12, z + (m.novo ? 0 : .52), m.luta ? '#b3261ee6' : '#000c', m.novo ? .5 : .42); }
    if (pousou) cena1(0, pousou, v => { avisos.visible = v === 1; });
    for (const { h, l, ajeita } of andam) {
      const [X, Z] = l.at(-1), quadro = !h.ficha && RETRATO[h.key] ? retrato(h) : null, g = h.ficha || quadro ? null : modelo(h.key), disco = (c, r, a, y, cor) => { const m = new T.Mesh(uma(c, () => new T.CylinderGeometry(r, r, a, 40)), liso(cor)); m.position.set(X, ALTO + y, Z); vivos.add(m); return m; }, corpo = h.ficha ? inimigo(h.ficha, h.p, X, Z) : quadro ?? (g ? mini(g, comFoto(`heroi:${h.key}`, h.cor, urlDe(h.key), { roughness: .6 }), .5, X, Z) : sombra(new T.Mesh(uma('peao', () => new T.ConeGeometry(.3, .9, 20)), liso(h.cor))));
      if (h.ficha) corpo.scale.setScalar(1.35); const base = g || quadro || h.ficha ? ALTO : ALTO + .45, bases = [disco('anel', .57, .03, .015, h.cor), h.eu ? disco('anelEu', .63, .02, .01, '#fff') : null].filter(Boolean); corpo.position.set(X, base, Z); if (g || quadro) emPe.push(corpo); vivos.add(corpo); corpos.set(h.key, { o: corpo, x: ajeita ? l[0][0] : X, y: base, z: ajeita ? l[0][1] : Z }); const m = { x: X, z: Z, resto: [] }; meioDe.set(h.key, m); if (l.length < 2) continue;
      const passos = l.length - 1; cena1(ajeita ? acerta : 0, Math.min(2400, 380 * passos), v => {
        const u = v * passos, i = Math.min(passos - 1, Math.floor(u)), e = suave(u - i), [a, b] = [l[i], l[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); m.x = mistura(a[0], b[0], e); m.z = mistura(a[1], b[1], e); m.resto = v < 1 ? l.slice(i + 1, -1) : [];
        corpo.position.set(m.x, base + Math.min(1.3, .28 * d) * Math.sin(Math.PI * e), m.z); for (const o of bases) { o.position.x = m.x; o.position.z = m.z; }
      });
    }
    encena(luta.l, fichas, corpos); pintaDados(E, Math.max(luta.fim, caiu - 400)); for (const c of filme) c.f(0); if (filme.length && !E.t0) { if (!faltam) comeca(E); else setTimeout(comeca, E.espera ?? 1200, E); }
    sol.color.set(J.noite ? '#b9ccff' : '#fff3dc'); claro = J.noite ? [2.4, 2] : [3.2, 2.6]; ceu.color.set(J.noite ? '#c3d0ff' : '#fff'); ehNoite = !!J.noite; chaoCor.set(J.noite ? '#10142b' : '#174049'); { const eu = E.herois.find(h => h.eu), a = E.masmorra ? 1 : 0; chama = eu ? pos(eu.p) : null; if (!A) { breu = null; apaga(a); } else if (a !== (breu?.a ?? escuro)) breu = { de: escuro, a, t0: performance.now() }; apaga(escuro); } if (cam) aponta(cam, cam.escala); pede();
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
    const r = tela.getBoundingClientRect(); if (mao && x - r.left < mao.w && y - r.top < mao.h) return null; raio.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), olho);
    const o = raio.intersectObjects(vivos.children, true).find(i => i.object.userData.p); if (o) return o.object.userData.p; if (!raio.ray.intersectPlane(chao, ponto)) return null;
    const r2 = ponto.z / 1.5, q2 = ponto.x / RQ - r2 / 2; let q = Math.round(q2), s = Math.round(r2), u = Math.round(-q2 - r2); const a = Math.abs(q - q2), b = Math.abs(s - r2), c = Math.abs(u + q2 + r2); if (a > b && a > c) q = -s - u; else if (b > c) s = -q - u; return k(q, s);
  }
  /** Onde o espaço `p` aparece na página. */
  function onde(p) { const [x, z] = pos(p), v = new T.Vector3(x, ALTO, z).project(olho), r = tela.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
  tela.addEventListener('webglcontextlost', e => e.preventDefault()); tela.addEventListener('webglcontextrestored', pede);
  return { tela, pinta, aponta, acha, onde, chegaDe, esquece: () => { meioDe.clear(); fichasEm.clear(); }, vista: () => visto && { ...visto }, parado: () => !filme.length && !desliza, heroi: c => meioDe.get(c), pronto: () => Promise.all([...guarda].filter(([c]) => c.startsWith('malha:')).map(([, e]) => e.p)) };
}
