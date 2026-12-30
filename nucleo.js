// Leitura do repositório privado, edições do catálogo (no Firestore, por conta.js) e imagens. Nenhum conteúdo do jogo fica neste repositório.
'use strict';
const API='https://api.github.com/repos/';
const normLogin=s=>s.trim().toLowerCase();
const falha=(m,cod)=>Object.assign(new Error(m),{cod});
/** A versão, bem pequena, sempre no canto de baixo. */
{const v=new URL(document.currentScript.src).searchParams.get('v');if(v){const e=document.createElement('small');e.id='versao';e.textContent='v'+v;document.body.append(e)}}
let S=null; // {login,repo,token}: só na memória, preenchido por conta.js quando a pessoa tem acesso

async function sair(){Conta.esquece();await Promise.all(['mk_img','mk_dados'].map(x=>caches.delete(x)));location.hash='';location.reload()}

/** Só leitura: a chave não grava. */
async function gh(rota,{cru,denovo}={}){
 let r;try{r=await fetch(API+S.repo+rota,{cache:'no-store',headers:{Authorization:'Bearer '+S.token,Accept:cru?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}
 catch{throw falha('Sem conexão',0)}
 if(r.ok)return cru?r:r.json();
 if(r.status===401&&!denovo&&await Conta.renovaChave())return gh(rota,{cru,denovo:true});
 if(r.status===401)throw falha('O acesso expirou. Quem administra o app precisa renovar a chave.',401);
 if(r.status===403||r.status===429)throw falha('O GitHub recusou agora (limite de uso ou permissão). Tente daqui a pouco.',r.status);
 throw falha('Erro do GitHub ('+r.status+')',r.status);
}
const lerJson=async p=>(await gh('/contents/'+p,{cru:true})).json();
/* Dados das cartas e textos: ficam no aparelho pelo sha do git, que muda junto com o conteúdo. Assim nunca servem versão velha. */
const PASTA_DADOS='/_mk/dados/';
async function lerBlob(nome,sha,guarda=1){
 const c=await caches.open('mk_dados').catch(()=>null),pasta=location.origin+PASTA_DADOS+nome+'/';
 try{const r=await c?.match(pasta+sha);if(r)return await r.json()}catch{}
 const t=await(await gh('/git/blobs/'+sha,{cru:true})).text(),o=JSON.parse(t);
 try{await c.put(pasta+sha,new Response(t));const l=(await c.keys()).filter(k=>k.url.startsWith(pasta));await Promise.all(l.slice(0,Math.max(0,l.length-guarda)).map(k=>c.delete(k)))}catch{}
 return o}
/** Lê arquivos da raiz: uma pergunta diz a versão de cada um, e só o que mudou é baixado. */
async function lerDados(){const l=await gh('/contents/'),sha=n=>l.find(f=>f.name===n)?.sha;return{sha,ler:n=>sha(n)?lerBlob(n,sha(n),n==='logica.json'?4:1):lerJson(n)}}

/* Edições: cada pessoa grava só em edicoes/<apelido>, cujo texto `json` é {chave:{v,ts}}. Nada de uma pessoa apaga o documento da outra. */
const docs=new Map(),pessoas=new Map();let meu={},versao=null,ouvinte=()=>{},tF,enviando=null;
const kP=()=>'mk_pend_'+S.login;
let pend={};
const salvarPend=()=>localStorage.setItem(kP(),JSON.stringify(pend));
const meuDoc=()=>'edicoes/'+S.login;
const maisNovo=(a,b)=>{const o={...a};for(const[k,d]of Object.entries(b))if(!o[k]||d.ts>=o[k].ts)o[k]=d;return o};
const minhas=()=>({...meu,...pend});
function recalcular(){docs.clear();for(const[por,o]of[...[...pessoas].map(([p,x])=>[p,x.o]),[S.login,minhas()]])for(const[k,d]of Object.entries(o)){const a=docs.get(k);if(!a||d.ts>=a.ts)docs.set(k,{...d,por})}}
const edicao=async p=>{const d=await Conta.leDoc('edicoes/'+p);return{versao:d?.versao??null,o:d?JSON.parse(d.json):{}}};
// Busca só os documentos que mudaram. Devolve true se chegou algo novo.
async function buscarEdicoes(){
 const l=await Conta.colecao('edicoes',['ts']);let novo=false;
 await Promise.all(l.map(async f=>{const por=f.id;
  if(por===S.login){if(f.versao===versao||enviando)return;const d=await edicao(por);if(enviando)return;versao=d.versao;meu=maisNovo(meu,d.o);novo=true}
  else{const a=pessoas.get(por);if(a?.versao===f.versao)return;const d=await edicao(por);pessoas.set(por,{versao:d.versao,o:maisNovo(a?.o||{},d.o)});novo=true}}));
 if(novo)recalcular();return novo}
async function carregarEdicoes(){pessoas.clear();if(!enviando){versao=null;meu={}}
 pend=JSON.parse(localStorage.getItem(kP())||'{}');await buscarEdicoes();recalcular();if(Object.keys(pend).length)agendar(500)}
const ler=k=>docs.get(k)?.v,lerMeu=k=>(pend[k]||meu[k])?.v;
const todos=k=>[[S.login,minhas()],...[...pessoas].map(([p,x])=>[p,x.o])].filter(([,o])=>o[k]).map(([por,o])=>({por,...o[k]}));
const agoraApos=ts=>Math.max(Date.now(),(ts||0)+1);
function gravar(k,v){if(!Conta.edita())return ouvinte('leitura');const d={v:JSON.parse(JSON.stringify(v)),ts:agoraApos(docs.get(k)?.ts)};pend[k]=d;docs.set(k,{...d,por:S.login});salvarPend();ouvinte('salvando');agendar(1800)}
function agendar(ms){clearTimeout(tF);tF=setTimeout(enviar,ms)}
async function enviar(){
 clearTimeout(tF);if(enviando)return enviando;if(!Object.keys(pend).length)return;
 enviando=(async()=>{
  for(let n=0;n<5;n++){
   const lote={...pend},novo=maisNovo(meu,lote);
   try{versao=await Conta.gravaDoc(meuDoc(),{json:JSON.stringify(novo),ts:Date.now()},versao);meu=novo;for(const k in lote)if(pend[k]?.ts===lote[k].ts)delete pend[k];salvarPend();
    if(Object.keys(pend).length)continue;ouvinte('salvo');return}
   catch(e){if(e.cod!==409)throw e; // outro aparelho gravou: relê e junta
    if(n)await new Promise(r=>setTimeout(r,600*n));
    const d=await edicao(S.login);versao=d.versao;meu=maisNovo(meu,d.o);recalcular()}
  }
  throw falha('Muitas gravações ao mesmo tempo');
 })().catch(e=>{ouvinte('pendente',e.message);if(e.cod!==401&&e.cod!==403)agendar(8000)}).finally(()=>{enviando=null;});
 return enviando;
}
addEventListener('online',()=>S&&enviar());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S)enviar()});

/* Imagens: baixadas uma vez e guardadas no aparelho. */
const urls=new Map(),espera=[];let ativos=0;
function vez(){if(ativos<8)return ativos++,Promise.resolve();return new Promise(r=>espera.push(r)).then(()=>{ativos++})}
async function blobDe(nome){const c=await caches.open('mk_img'),chave=location.origin+'/_mk/'+nome;let r=await c.match(chave);if(r)return r.blob();
 await vez();try{r=await gh('/contents/img/'+nome,{cru:true});const b=new Blob([await r.arrayBuffer()],{type:'image/webp'});await c.put(chave,new Response(b)).catch(()=>{});return b}finally{ativos--;espera.shift()?.()}}
/** O jogo pode ter a mesma peça com o texto em outro idioma: `prefixoImagem` diz qual arquivo usar. Se ele não vier, fica o original. */
function urlImagem(i,t){if(i.pronta)return Promise.resolve(i.pronta);const pre=i.f?'':globalThis.prefixoImagem?.(i.id)??'',k=pre+i.id+t;if(!urls.has(k)){const p=(async()=>{
  if(!i.f){const n=`${i.id}_${t}.webp`;return URL.createObjectURL(await(pre?blobDe(pre+n).catch(e=>e.cod===404?blobDe(n):Promise.reject(e)):blobDe(n)))}
  const bm=await createImageBitmap(await blobDe(`${i.raiz}_m.webp`)),[x,y,w,h]=i.f,cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*bm.width));cv.height=Math.max(1,Math.round(h*bm.height));
  cv.getContext('2d').drawImage(bm,x*bm.width,y*bm.height,w*bm.width,h*bm.height,0,0,cv.width,cv.height);return URL.createObjectURL(await new Promise(r=>cv.toBlob(r,'image/png')))})();
  p.catch(()=>urls.delete(k));urls.set(k,p)}return urls.get(k)}
const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){obs.unobserve(e.target);e.target._ir()}}),{rootMargin:'300px'});
function imagem(i,t,p={}){const e=document.createElement('img');e.alt=p.alt||'';if(p.onclick)e.onclick=p.onclick;e._ir=()=>urlImagem(i,t).then(u=>e.src=u,()=>{e.alt='Imagem não carregou'});t==='p'?obs.observe(e):e._ir();return e}
