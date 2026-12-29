// O céu da entrada e da tela inicial: uma paisagem de hexágonos desenhada aqui mesmo, com sol, lua e a troca do dia para a noite.
// Nenhuma arte do jogo. Tudo vira imagem, para a troca de cor não custar nada ao celular.
const TERRA = {
  dia: { nevoa: '#b0633a', luz: '#ffd58a', janela: '#6b4a3a', campo: '#6d7a35', mata: '#3e5a2c', agua: '#3f7f8c', pedra: '#8a6f5c' },
  noite: { nevoa: '#33407f', luz: '#b9c8ff', janela: '#ffcf6b', campo: '#33507a', mata: '#1d3a5a', agua: '#4f7fd0', pedra: '#6a72a8' },
};
const acaso = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const mistura = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const svg = (w, h, x) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${x}</svg>`;
/** Pilares de hexágono, do fundo para a frente, com névoa entre as fileiras. O mesmo sorteio nas duas cores: só a luz muda. `vale` é até onde vai o vale aberto. */
export function terra(W, H, cor, { vale = .46, cidade = .44, horizonte = .5 } = {}) {
  const c = TERRA[cor], r = acaso(11), F = 9, preto = '#000000', cantos = [0, 1, 2, 3, 4, 5].map(k => k * Math.PI / 3); let x = '';
  for (let f = 0; f < F; f++) {
    const t = f / (F - 1), R = 15 + t * 34, yb = H * (horizonte + (1 - horizonte) * t ** 1.25) + 6, nevoa = 1 - t ** .7;
    for (const par of [0, 1]) for (let k = par; k < Math.ceil(W / (R * 1.5)) + 2; k += 2) {
      const cx = k * R * 1.5 - R * .5 + (f % 2) * R * .75, u = cx / Math.min(W, 900), morro = Math.max(0, Math.sin(u * 5.2 + f * 1.7 + 11) * .6 + Math.sin(u * 11 + f * 2.3) * .4);
      const alto = (1 - t * .8) * H * .2 * morro * (cx < W * vale ? .42 : 1.05) * (.6 + r() * .7) + r() * R * .35, y = yb + (par ? R * .43 : 0) - alto, tipo = alto > H * .085 ? 'pedra' : r() < .22 ? 'mata' : r() < .16 ? 'agua' : 'campo', topo = mistura(c[tipo], c.nevoa, nevoa * .8);
      const P = cantos.map(a => [cx + R * Math.cos(a), y + R * .5 * Math.sin(a)]), pt = l => l.map(p => p.map(v => v.toFixed(1)).join()).join(' '), lado = (a, b, s) => `<polygon points="${pt([P[a], P[b], [P[b][0], H + 40], [P[a][0], H + 40]])}" fill="${mistura(topo, preto, s)}"/>`;
      x += lado(0, 1, .6) + lado(1, 2, .48) + lado(2, 3, .36) + `<polygon points="${pt(P)}" fill="${topo}" stroke="${mistura(topo, c.luz, .35)}" stroke-width=".7"/>`;
      if (tipo === 'mata' && t > .2) for (let n = 0; n < 5; n++) { const px = cx + (r() - .5) * R * 1.1, py = y + (r() - .5) * R * .45, h = R * .55; x += `<polygon points="${pt([[px - h * .28, py], [px + h * .28, py], [px, py - h]])}" fill="${mistura(mistura(c.mata, preto, .3), c.nevoa, nevoa * .7)}"/>`; }
    }
    if (f === 1) { // a cidade, entre a segunda e a terceira fileira
      const cx = W * cidade, y = yb - H * .035, e = Math.max(.57, H / 844), muro = mistura('#1a1420', c.nevoa, .18);
      for (const [dx, w, h] of [[-34, 13, 38], [30, 14, 48], [-15, 15, 66], [14, 14, 60], [0, 18, 96]]) {
        const m = cx + dx * e, l = w * e; x += `<path d="M${m - l / 2},${y + 60 * e} v${-(h + 60) * e} h${l} v${(h + 60) * e}z M${m - l * .75},${y - h * e} l${l * .75},${-l * 1.9} l${l * .75},${l * 1.9}z" fill="${muro}"/>`;
        for (let k = 0; k < 3; k++) if (r() < .8) x += `<rect x="${m - 1.4}" y="${y - h * e * (.25 + k * .24)}" width="2.8" height="5" rx="1" fill="${c.janela}"/>`;
      }
    }
    if (f < F - 1) x += `<rect y="${yb - R}" width="${W}" height="${R * 2.4}" fill="${c.nevoa}" opacity="${.13 * (1 - t)}"/>`;
  }
  return svg(W, H, x);
}
const estrelas = (W, H) => { const r = acaso(5); return svg(W, H, Array.from({ length: Math.round(W * H / 1500) }, () => `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(.4 + r() * 1.1).toFixed(2)}" fill="#fff" opacity="${(.25 + r() * .7).toFixed(2)}"/>`).join('')); };
const brilho = (cor, a, b) => `<radialGradient id="h"><stop offset="0" stop-color="${cor}" stop-opacity="${a}"/><stop offset=".3" stop-color="${cor}" stop-opacity="${b}"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`;
const SOL = svg(250, 250, `<defs>${brilho('#ffcb74', .8, .28)}<radialGradient id="d"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="#ffe3a0"/></radialGradient></defs><circle cx="125" cy="125" r="125" fill="url(#h)"/><circle cx="125" cy="125" r="25" fill="url(#d)"/>`);
const CRATERAS = [[-9, -8, 6], [6, -13, 3.4], [9, 3, 5.2], [-5, 8, 4], [-15, 4, 2.6], [3, 15, 3], [-1, -2, 2.2], [17, -7, 2.4]].map(([a, b, r]) => `<circle cx="${125 + a}" cy="${125 + b}" r="${r}" fill="#a9b6dd" opacity=".55"/><circle cx="${125.7 + a}" cy="${125.8 + b}" r="${r * .82}" fill="#c6d0ef" opacity=".6"/>`).join('');
const LUA = svg(250, 250, `<defs>${brilho('#a9bdff', .6, .22)}<radialGradient id="d" cx=".38" cy=".34"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d3dcf7"/></radialGradient><radialGradient id="s" cx=".36" cy=".34" r=".72"><stop offset=".62" stop-color="#2c3a7c" stop-opacity="0"/><stop offset="1" stop-color="#2c3a7c" stop-opacity=".6"/></radialGradient></defs><circle cx="125" cy="125" r="120" fill="url(#h)"/><circle cx="125" cy="125" r="25" fill="url(#d)"/>${CRATERAS}<circle cx="125" cy="125" r="25" fill="url(#s)"/>`);
/** Onde ficam o sol e a lua (na entrada do celular, no vão entre o texto e o cartão), e o raio da roda que os leva: quem está embaixo some atrás da terra. */
export const roda = (W, H, tela) => { const x = tela && W >= 900 ? W * .53 : Math.min(W * .24, W / 2 - 60), y = !tela ? H * .38 : W >= 900 ? H * .2 : Math.max(28, H * .06) + 153; return { x, y, r: Math.max(H * .48, (H - y) / 2 + 40) }; };
/** Um céu que se redesenha quando muda de tamanho. `tela` = a janela inteira, na entrada; senão, a faixa de cima da tela inicial. */
export function ceu(tela = false) {
  const cria = (t, c) => Object.assign(document.createElement(t), { className: c, alt: '' }), e = cria('div', `ceu${tela ? ' tela' : ''}`), ar = cria('div', 'ar'), ar2 = cria('div', 'ar nt'), est = cria('img', 'nt'), eixo = cria('div', 'eixo'), sol = cria('img', 'astro'), lua = cria('img', 'astro'), t1 = cria('img', ''), t2 = cria('img', 'nt'); let feito = 0, urls = [];
  e.setAttribute('aria-hidden', 'true'); eixo.append(sol, lua); e.append(ar, ar2, est, eixo, t1, t2); e.onclick = () => Fase.troca();
  const poe = (im, s) => { const u = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); urls.push(u); im.src = u; };
  new ResizeObserver(() => {
    const W = e.clientWidth, H = e.clientHeight; if (!W || !H || Math.abs(W - feito) < 24) return; feito = W; for (const u of urls) URL.revokeObjectURL(u); urls = [];
    const { x, y, r } = roda(W, H, tela), larga = W >= 900, o = { vale: larga ? .4 : .46, cidade: larga ? tela ? .6 : .38 : .44, horizonte: tela ? larga ? .56 : .42 : .5 };
    eixo.style.transformOrigin = `${x}px ${y + r}px`; for (const [a, g] of [[sol, 0], [lua, 180]]) { a.style.left = `${x - 125}px`; a.style.top = `${y - 125}px`; a.style.transformOrigin = `125px ${125 + r}px`; a.style.transform = `rotate(${g}deg)`; }
    poe(sol, SOL); poe(lua, LUA); poe(est, estrelas(W, Math.round(H * .55))); poe(t1, terra(W, H, 'dia', o)); poe(t2, terra(W, H, 'noite', o));
  }).observe(e); return e;
}
