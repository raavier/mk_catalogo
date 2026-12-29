// Sons e música feitos na hora pelo aparelho (Web Audio): nenhum arquivo de áudio, nada de terceiros.
const guarda = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
let ctx = null, saida = null, musica = null, relogio = null, prox = 0, compasso = 0, clima = 'dia';
export const ligado = { get sons() { return guarda('mk_jogo_sons') !== 'nao'; }, set sons(v) { guarda('mk_jogo_sons', v ? 'sim' : 'nao'); }, get musica() { return guarda('mk_jogo_musica') === 'sim'; }, set musica(v) { guarda('mk_jogo_musica', v ? 'sim' : 'nao'); v ? comeca() : cala(); } };
const env = (c, t, pico, ataque, fim) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pico, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + fim); return g; };
function nota(c, para, t, f, pico, dura, tipo = 'sine', ataque = .005, fFim) { const o = c.createOscillator(), g = env(c, t, pico, ataque, dura); o.type = tipo; o.frequency.setValueAtTime(f, t); if (fFim) o.frequency.exponentialRampToValueAtTime(fFim, t + dura); o.connect(g).connect(para); o.start(t); o.stop(t + dura + .05); }
let ruidoB = new WeakMap();
function ruido(c, para, t, f, q, pico, dura, tipo = 'bandpass', fFim, ataque = .004) { let b = ruidoB.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruidoB.set(c, b); } const s = c.createBufferSource(), k = c.createBiquadFilter(), g = env(c, t, pico, ataque, dura); s.buffer = b; s.loop = true; k.type = tipo; k.frequency.setValueAtTime(f, t); if (fFim) k.frequency.exponentialRampToValueAtTime(fFim, t + dura); k.Q.value = q; s.connect(k).connect(g).connect(para); s.start(t, Math.random() * .8); s.stop(t + dura + .05); }
export const EFEITOS = {
  passa: (c, s, t) => { ruido(c, s, t, 3600, .7, .05, .035, 'bandpass', 2400); },
  carta: (c, s, t) => { ruido(c, s, t, 2600, .8, .35, .09, 'bandpass', 1200); ruido(c, s, t + .07, 900, 1, .25, .06); },
  descarta: (c, s, t) => { ruido(c, s, t, 3200, .7, .4, .32, 'bandpass', 500, .06); ruido(c, s, t + .28, 500, 1, .3, .07); },
  compra: (c, s, t) => { for (let i = 0; i < 4; i++) ruido(c, s, t + i * .1, 2200 + 250 * i, 1, .3, .08, 'bandpass', 1300); },
  dado: (c, s, t) => { let x = t; for (let i = 0; i < 9; i++) { x += .035 + i * .013 + Math.random() * .03; const f = 700 + Math.random() * 900; ruido(c, s, x, f * 2, 5, .8 * (1 - i / 12), .045); nota(c, s, x, f, .16 * (1 - i / 12), .05, 'triangle'); } },
  mana: (c, s, t) => { nota(c, s, t, 660, .16, .5); nota(c, s, t + .05, 990, .11, .6); nota(c, s, t, 1320, .05, .4, 'sine', .005, 500); },
  cristal: (c, s, t) => { [1046, 1318, 1568].forEach((f, i) => nota(c, s, t + i * .07, f, .11, .7)); },
  cura: (c, s, t) => { [523, 659, 784].forEach((f, i) => nota(c, s, t + i * .1, f, .13, .8, 'sine', .03)); },
  some: (c, s, t) => { nota(c, s, t, 520, .13, .5, 'triangle', .02, 130); ruido(c, s, t, 1800, .6, .16, .45, 'bandpass', 250, .05); },
  ferida: (c, s, t) => { nota(c, s, t, 150, .6, .35, 'sine', .004, 45); ruido(c, s, t, 500, .8, .4, .14, 'lowpass'); nota(c, s, t + .04, 233, .08, .5, 'sawtooth', .01, 180); },
  espada: (c, s, t) => { ruido(c, s, t, 2500, 3, .35, .35, 'bandpass', 7000, .08); [2093, 2794, 3951].forEach((f, i) => nota(c, s, t + .16, f, .05 / (i + 1), .9)); },
  golpe: (c, s, t) => { ruido(c, s, t, 5000, .7, .35, .12, 'highpass'); [523, 1319, 2217].forEach(f => nota(c, s, t + .03, f, .07, .5, 'triangle')); nota(c, s, t + .03, 110, .5, .3, 'sine', .004, 50); },
  bloqueio: (c, s, t) => { [392, 1047, 1661].forEach(f => nota(c, s, t, f, .1, .45, 'triangle')); ruido(c, s, t, 1500, 1.5, .4, .07); },
  passo: (c, s, t) => { for (let i = 0; i < 2; i++) ruido(c, s, t + i * .19, 300, 1, .5, .08, 'lowpass'); },
  tile: (c, s, t) => { ruido(c, s, t, 900, .7, .3, .2, 'bandpass', 400, .05); nota(c, s, t + .2, 130, .45, .16, 'sine', .003, 70); ruido(c, s, t + .2, 700, 1, .35, .06); },
  fama: (c, s, t) => { [392, 523, 659, 784].forEach((f, i) => nota(c, s, t + i * .09, f, .11, .55, 'triangle', .01)); },
  turno: (c, s, t) => { [[587, 0], [880, .16]].forEach(([f, d]) => { nota(c, s, t + d, f, .17, 1.3); nota(c, s, t + d, f * 2.76, .03, .5); }); },
};
const HARMONIA = { dia: [[146.8, 220, 293.7, 349.2], [130.8, 196, 261.6, 329.6], [98, 196, 246.9, 293.7], [110, 220, 261.6, 329.6]], noite: [[73.4, 146.8, 220, 261.6], [58.3, 146.8, 174.6, 233.1], [98, 146.8, 196, 233.1], [110, 164.8, 220, 277.2]], luta: [[73.4, 146.8, 174.6, 220], [73.4, 146.8, 174.6, 233.1], [65.4, 130.8, 164.8, 196], [55, 110, 164.8, 220]] }, COMPASSO = { dia: 7, noite: 8, luta: 4.8 };
/** Um compasso da música: acorde sustentado, algumas notas soltas e, na luta, tambor. */
export function compassoDe(c, s, t, q, n) {
  const L = COMPASSO[q], h = HARMONIA[q][n % 4]; for (const f of h) for (const d of [-3, 3]) { const o = c.createOscillator(), g = c.createGain(), k = c.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = d; k.type = 'lowpass'; k.frequency.value = q === 'noite' ? 480 : 850; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + L * .35); g.gain.linearRampToValueAtTime(.0001, t + L * 1.25); o.connect(k).connect(g).connect(s); o.start(t); o.stop(t + L * 1.3); }
  const p = q === 'luta' ? 8 : 6; for (let i = 0; i < p; i++) if (q === 'luta' || Math.random() < (q === 'noite' ? .3 : .5)) nota(c, s, t + i * L / p, h[1 + Math.floor(Math.random() * 3)] * (q === 'luta' ? 1 : 2), q === 'luta' ? .05 : .06, 1.6, 'triangle', .008);
  if (q === 'luta') for (let i = 0; i < 8; i++) if (i % 4 !== 3) nota(c, s, t + i * L / 8, 95, i % 4 ? .14 : .28, .28, 'sine', .004, 48);
}
function acorda() { if (!ctx) { const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return null; ctx = new A(); const m = ctx.createDynamicsCompressor(); m.connect(ctx.destination); saida = ctx.createGain(); saida.gain.value = 1.2; saida.connect(m); musica = ctx.createGain(); musica.gain.value = .5; musica.connect(m); } if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); return ctx; }
export function toca(n, espera = 0) { if (!n || !ligado.sons || document.hidden) return; try { const c = acorda(); if (c?.state === 'running') EFEITOS[n]?.(c, saida, c.currentTime + .01 + espera); } catch (e) { console.warn(e); } }
export function comeca() { if (!ligado.musica || relogio) return; const c = acorda(); if (!c) return; prox = 0; musica.gain.cancelScheduledValues(c.currentTime); musica.gain.setTargetAtTime(.5, c.currentTime, .4); relogio = setInterval(() => { if (ctx.state !== 'running') return; if (prox < ctx.currentTime) prox = ctx.currentTime + .1; if (prox - ctx.currentTime < 1.2) { compassoDe(ctx, musica, prox, clima, compasso++); prox += COMPASSO[clima]; } }, 300); }
export function cala() { clearInterval(relogio); relogio = null; if (ctx) musica.gain.setTargetAtTime(0, ctx.currentTime, .3); }
export function ambiente(q) { clima = q; }
/** O navegador só libera o áudio depois de um toque. */
export function prepara(naPartida) { addEventListener('pointerdown', () => { if (!naPartida() || !(ligado.sons || ligado.musica)) return; acorda(); comeca(); }, { capture: true }); document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (naPartida()) ctx.resume(); }); }
