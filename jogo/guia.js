// "Conhecendo juntos": o passeio que mostra cada botão na primeira vez. Só olha a tela: não responde nada pela pessoa nem mexe na partida.
import { tx } from './idioma.js?v=38';

/** Neste aparelho ficam guardadas as partes que não devem mais aparecer sozinhas: "lista", "jogo" ou "lista jogo". */
export const CHAVE = 'mk_jogo_guia', PARTES = ['lista', 'jogo'];

/** Os passos de cada parte. `alvos` são os elementos em destaque, somados num retângulo só; sem alvo na tela, o passo é pulado. */
export const PASSOS = {
  lista: [
    { id: 'oi', titulo: () => tx('Conhecendo juntos'), texto: () => tx('Um passeio rápido pelos botões desta tela. Nada é apertado de verdade, e dá para pular quando quiser.') },
    { id: 'nova', alvos: ['#vInicio button.pri'], titulo: () => tx('Nova partida'), texto: () => tx('Comece por aqui. O jogo pergunta uma coisa por vez: jogar só ou com outras pessoas, o cenário, as expansões e o seu herói.') },
    { id: 'partida', alvos: ['#vInicio .partida'], titulo: () => tx('Suas partidas'), texto: () => tx('Toque em uma partida para continuar de onde parou. As que estão na sua vez vêm primeiro.') },
    { id: 'estat', alvos: ['#bEstat'], titulo: () => tx('Estatísticas'), texto: () => tx('Partidas, vitórias e pontuações, por pessoa, por herói e por cenário.') },
    { id: 'relatos', alvos: ['#bRelatos'], titulo: () => tx('Problemas relatados'), texto: () => tx('Os problemas que você relatou e a resposta de cada um.') },
    { id: 'sugere', alvos: ['#bSugere'], titulo: () => tx('Sugestões e elogios'), texto: () => tx('Teve uma ideia para o jogo ou gostou de alguma coisa? Escreva aqui. A resposta aparece no mesmo lugar.') },
    { id: 'instala', alvos: ['#bInstala'], titulo: () => tx('Instalar no celular'), texto: () => tx('Coloca o jogo na tela inicial, para abrir em tela cheia como um aplicativo.') },
    { id: 'idioma', alvos: ['#vInicio .idioma'], titulo: () => tx('Idioma'), texto: () => tx('Troca todo o jogo entre português e inglês, a qualquer momento.') },
    { id: 'sair', alvos: ['#bSair'], titulo: () => tx('Sair desta conta'), texto: () => tx('Sai só neste aparelho. As partidas continuam guardadas online.') },
    { id: 'fim', fim: true },
  ],
  jogo: [
    { id: 'oi', titulo: () => tx('Conhecendo juntos'), texto: () => tx('Esta é a mesa. Vamos ver para que serve cada parte. A partida espera: nada é jogado durante o passeio.') },
    { id: 'rodada', alvos: ['#topo > b'], titulo: () => tx('Rodada'), texto: () => tx('Em que Rodada a partida está. O sol indica dia e a lua indica noite, o que muda a mana e o custo de alguns terrenos.') },
    { id: 'quadro', alvos: ['#bQuadro'], titulo: () => tx('Fama, Reputação e Nível'), texto: () => tx('Toque para abrir o quadro e ver quanto falta para o próximo Nível.') },
    { id: 'cenario', alvos: ['#bCenario'], titulo: () => tx('Cenário'), texto: () => tx('O objetivo desta partida, as regras do cenário e quantas Rodadas ela tem.') },
    { id: 'missoes', alvos: ['#bQuests', '#bQf'], titulo: () => tx('Missões'), texto: () => tx('As missões da partida e o que você já conseguiu com elas.') },
    { id: 'recursos', alvos: ['#topo > span'], titulo: () => tx('Armadura, Fonte e Cristais'), texto: () => tx('A sua Armadura, os dados de mana da Fonte que ainda dá para usar e os cristais que você guardou.') },
    { id: 'pilhas', alvos: ['#pBaralho', '#pDescarte', '#pJogo'], titulo: () => tx('Baralho, Descarte e Em jogo'), texto: () => tx('Quantas cartas há em cada pilha. Toque para ver quais são. O número vermelho conta os Ferimentos.') },
    { id: 'volta', alvos: ['#volta'], titulo: () => tx('Voltar jogadas'), texto: () => tx('Desfaz o que você jogou. Só não volta depois que algo novo foi revelado ou outra pessoa jogou.') },
    { id: 'menu', alvos: ['#topo .fim button:last-child'], titulo: () => tx('Menu'), texto: () => tx('Idioma, ritmo das animações, som e a saída para a lista de partidas. Este passeio também mora aqui.') },
    { id: 'mapa', alvos: ['#mapa'], titulo: () => tx('Mapa'), texto: () => tx('Arraste para andar pelo mapa e use dois dedos para aproximar ou girar. Toque em um espaço para saber o que há nele ou para ir até lá.') },
    { id: 'cam', alvos: ['#cam'], titulo: () => tx('Botões do mapa'), texto: () => tx('Aproximar (+), afastar (−), girar (⟳), voltar ao seu herói (⌖) e, no 3D, mudar a inclinação (◩).') },
    { id: 'troca', alvos: ['#troca'], titulo: () => tx('Jeito de ver o mapa'), texto: () => tx('A partida abre com a mesa em 3D. Toque aqui para trocar pelo desenho ou pelas fotos das peças.') },
    { id: 'luta', alvos: ['#luta'], titulo: () => tx('Inimigos do combate'), texto: () => tx('Toque em um inimigo para ver o que ele faz. As barras mostram quanto falta para bloquear ou derrotar.') },
    { id: 'pergunta', alvos: ['#painel'], titulo: () => tx('O que fazer agora'), texto: () => tx('Aqui o jogo diz o que espera de você, e os botões são as suas opções. Na dúvida, olhe sempre para cá.') },
    { id: 'mao', alvos: ['#mao'], titulo: () => tx('Sua mão'), texto: () => tx('Toque em uma carta para ler e escolher como jogar. As apagadas não servem neste momento. Arraste para o lado para ver todas.') },
    { id: 'mesa', alvos: ['#mesa > summary'], titulo: () => tx('Mesa'), texto: () => tx('Suas Unidades e Poderes, as ofertas de cartas e os outros jogadores.') },
    { id: 'diario', alvos: ['#diario > summary'], titulo: () => tx('Diário'), texto: () => tx('Tudo o que já aconteceu na partida, em ordem.') },
    { id: 'relata', alvos: ['#topo .fim button:last-child'], titulo: () => tx('Relatar um problema'), texto: () => tx('Achou algo errado? Toque nos três pontinhos e em Relatar um problema. A partida vai junto, para refazermos o que aconteceu.') },
    { id: 'fim', fim: true },
  ],
};

// ---------- contas, sem tela ----------
/** As partes já vistas que estão guardadas, sem repetir e sem lixo. */
export const vistas = s => PARTES.filter(p => String(s ?? '').split(' ').includes(p));
/** O novo valor guardado depois de marcar (ou desmarcar) uma parte como vista. */
export const marca = (s, parte, visto) => PARTES.filter(p => p === parte ? visto : vistas(s).includes(p)).join(' ');
/** O próximo passo na direção `d` que existe na tela; -1 se não há. */
export function vizinho(l, i, d, existe) { for (let k = i + d; k >= 0 && k < l.length; k += d) if (existe(l[k])) return k; return -1; }
/** "3 de 12", contando só o que existe agora. O passo atual conta sempre. */
export function conta(l, i, existe) { const v = l.map((_, k) => k).filter(k => k === i || existe(l[k])); return [v.indexOf(i) + 1, v.length]; }
/** O retângulo que abraça todos os outros. */
export const uniao = l => l.length ? { left: Math.min(...l.map(r => r.left)), top: Math.min(...l.map(r => r.top)), right: Math.max(...l.map(r => r.right)), bottom: Math.max(...l.map(r => r.bottom)) } : null;
const FOLGA = 14;
/** Onde fica o topo do balão: abaixo do alvo; se não couber, acima; se não couber, no canto da tela mais longe do alvo. */
export function lugarDoBalao(a, altura, ini, fim) {
  if (!a) return Math.max(ini, (ini + fim - altura) / 2);
  if (a.bottom + FOLGA + altura <= fim) return Math.max(ini, a.bottom + FOLGA); if (a.top - FOLGA - altura >= ini) return Math.min(fim, a.top - FOLGA) - altura;
  return (a.top + a.bottom) / 2 > (ini + fim) / 2 ? ini : Math.max(ini, fim - altura);
}
/** Quanto rolar a página para o alvo aparecer inteiro e com o balão ao lado; 0 se já está bom. `ini` já desconta o cabeçalho fixo. */
export function quantoRolar(a, altura, ini, fim) {
  const cabe = a.bottom + FOLGA + altura <= fim || a.top - FOLGA - altura >= ini; return a.top >= ini && a.bottom <= fim && cabe ? 0 : a.top - ini - FOLGA;
}

// ---------- preferência ----------
const le = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } }, grava = v => { try { localStorage.setItem(CHAVE, v); } catch { /* sem espaço: aparece de novo na próxima vez */ } };
const naSessao = new Set();
/** O passeio ainda vai aparecer sozinho em alguma tela? */
export const ligado = () => vistas(le()).length < PARTES.length;
/** Liga ou desliga pelo menu. Ligar vale para a próxima vez que o aplicativo abrir. */
export function liga(sim) { grava(sim ? '' : PARTES.join(' ')); for (const p of PARTES) naSessao.add(p); clearTimeout(espera); }

// ---------- tela ----------
let D = null, parte = null, lista = [], i = 0, marcado = true, relogio, espera, y0 = 0;
const el = (t, p = {}, ...f) => { const e = document.createElement(t); for (const k in p) k in e ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...f.filter(x => x != null)); return e; };
const retangulos = p => (p.alvos ?? []).flatMap(s => [...document.querySelectorAll(s)].slice(0, s.endsWith('.partida') ? 1 : 99)).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
const existe = p => !p.alvos || retangulos(p).length > 0;
export const aberto = () => !!D?.open;

/** Mostra a parte na primeira vez. Espera a tela ficar livre de avisos e animações; `vale` diz se a pessoa ainda está nela. */
export function oferece(p, vale) {
  if (naSessao.has(p) || vistas(le()).includes(p)) return; clearTimeout(espera);
  const tenta = () => { if (!vale() || naSessao.has(p)) return; if (document.hidden || document.querySelector('dialog[open], #palco:not([hidden])')) espera = setTimeout(tenta, 400); else mostra(p); }; espera = setTimeout(tenta, 400);
}
/** Abre o passeio agora, tenha sido visto ou não. */
export function mostra(p) {
  clearTimeout(espera); naSessao.add(p); if (!D) monta(); parte = p; lista = PASSOS[p]; marcado = true; y0 = scrollY; if (!D.open) D.showModal(); vai(0); clearInterval(relogio); relogio = setInterval(ajeita, 300);
}
function monta() {
  D = el('dialog', { id: 'guia', 'aria-labelledby': 'guiaT', 'aria-describedby': 'guiaX' }, el('div', { id: 'guiaFoco', 'aria-hidden': 'true' }), el('div', { id: 'guiaBalao' })); document.body.append(D);
  const esc = () => lista[i].fim ? termina() : vai(lista.length - 1);
  D.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); esc(); } }); D.addEventListener('cancel', e => { e.preventDefault(); esc(); });
  // O navegador pode fechar sem perguntar (gesto de voltar repetido): vale como Pular.
  D.addEventListener('close', () => { if (!parte) return; if (lista[i].fim) termina(); else { D.showModal(); vai(lista.length - 1); } });
  addEventListener('resize', ajeita); addEventListener('scroll', ajeita, { passive: true });
}
function termina() {
  grava(marca(le(), parte, marcado)); parte = null; clearInterval(relogio); if (D.open) D.close(); scrollTo(0, y0);
}
function vai(k) {
  if (k < 0) return; i = k; const p = lista[i], [n, de] = conta(lista, i, existe), antes = vizinho(lista, i, -1, existe), outra = parte === 'lista' && !vistas(le()).includes('jogo') && !naSessao.has('jogo');
  const corpo = p.fim ? [el('h2', { id: 'guiaT' }, tx('Obrigado por conhecer o jogo')), el('div', { id: 'guiaX' }, el('p', {}, tx('Esta é uma aplicação feita por fã, não oficial. Ela ainda está crescendo, e muita coisa muda rápido.')), el('p', {}, tx('Se encontrar um erro, conte para nós: na partida, toque nos três pontinhos e em Relatar um problema. É assim que o jogo melhora.')), el('p', {}, tx('Ideias e elogios também são bem-vindos: o botão Sugestões e elogios fica na lista de partidas.')), outra ? el('p', {}, tx('Quando você abrir uma partida, o passeio continua por lá.')) : null),
    el('label', { class: 'guiaOp' }, el('input', { type: 'checkbox', id: 'guiaNao', checked: marcado, onchange: e => { marcado = e.target.checked; } }), el('span', {}, tx('Não mostrar mais ao abrir'), el('small', {}, tx('Dá para ligar de novo nas opções do menu da partida (⋯).'))))]
    : [el('h2', { id: 'guiaT' }, p.titulo()), el('p', { id: 'guiaX' }, p.texto())];
  const frente = el('button', { class: 'pri', id: 'guiaVai', type: 'button', onclick: () => p.fim ? termina() : vai(vizinho(lista, i, 1, existe)) }, p.fim ? tx('Concluir') : tx('Próximo'));
  D.querySelector('#guiaBalao').replaceChildren(el('div', { 'aria-live': 'polite' }, ...corpo), el('div', { class: 'guiaPe' }, el('span', { id: 'guiaN' }, tx`${n} de ${de}`), p.fim ? null : el('button', { id: 'guiaPula', type: 'button', onclick: () => vai(lista.length - 1) }, tx('Pular')), antes < 0 ? null : el('button', { id: 'guiaVolta', type: 'button', onclick: () => vai(vizinho(lista, i, -1, existe)) }, tx('Voltar')), frente));
  rola(p); ajeita(); frente.focus({ preventScroll: true });
}
/** A área livre da tela: sem o recorte do iPhone e, para o que rola, sem o cabeçalho fixo. */
function area() { const c = getComputedStyle(D); return [parseFloat(c.paddingTop) + 8, D.clientHeight - parseFloat(c.paddingBottom) - 8]; }
function rola(p) {
  const a = uniao(retangulos(p)); if (!a) return; let [ini, fim] = area(); const topo = document.querySelector('#topo'), t = topo?.getBoundingClientRect(); if (t?.height && !p.alvos.some(s => s.startsWith('#topo') || topo.querySelector(s))) ini = Math.max(ini, t.height);
  const d = quantoRolar(a, D.querySelector('#guiaBalao').offsetHeight, ini, fim); if (d) scrollBy({ top: d, behavior: 'instant' });
}
/** Procura o alvo de novo (a tela pode ter sido refeita) e põe o recorte e o balão no lugar. */
function ajeita() {
  if (!aberto() || !parte) return; const a = uniao(retangulos(lista[i])), f = D.querySelector('#guiaFoco'), b = D.querySelector('#guiaBalao'), [ini, fim] = area(), L = D.clientWidth, A = D.clientHeight;
  D.classList.toggle('semAlvo', !a); if (a) { const x = Math.max(3, a.left - 6), y = Math.max(3, a.top - 6); Object.assign(f.style, { left: `${x}px`, top: `${y}px`, width: `${Math.max(0, Math.min(L - 3, a.right + 6) - x)}px`, height: `${Math.max(0, Math.min(A - 3, a.bottom + 6) - y)}px` }); }
  b.style.top = `${lugarDoBalao(a, b.offsetHeight, ini, fim)}px`; const w = b.offsetWidth, c = a ? (a.left + a.right) / 2 : L / 2; b.style.left = `${Math.max(12, Math.min(L - w - 12, c - w / 2))}px`;
}
