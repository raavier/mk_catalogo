'use strict';
const $=s=>document.querySelector(s), NAO='Material do mod (não é peça)', DEED='Carta de jogador (Deed card)';
function el(t,p={},...f){const e=document.createElement(t);for(const[k,v]of Object.entries(p)){if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v)}e.append(...f.flat(3).filter(x=>x!=null&&x!==false));return e}
const por=(e,...f)=>e.replaceChildren(...f.flat(3).filter(x=>x!=null&&x!==false));
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const norm2=s=>norm(s).replace(/[^a-z0-9]/g,'');
let B,LG,D={itens:[],vocab:{},csv:[]},M=new Map(),atual=null,modo='basic',ultimo=null,limite=60,tAviso;
const F={status:'pendente',tipo:'',busca:'',tags:new Map()};
/* Conjunto (base ou expansão): um só filtro para catálogo, lógica e dúvidas, lembrado no aparelho. */
const CONJ=['Jogo base','The Lost Legion','Krang','Shades of Tezla','Apocalypse Dragon','Criado por fãs','Vários conjuntos'],SEM='(sem conjunto)';
let cj=localStorage.mk_conjunto??'Jogo base';
const noConj=i=>!cj||(i?.conjunto||SEM)===cj;
function seletorConj(conta,aoMudar){const n={};let tot=0;for(const c of conta){for(const x of new Set([c].flat()))n[x||SEM]=(n[x||SEM]||0)+1;tot++}
 const s=el('select',{class:'conj','aria-label':'Conjunto: base ou expansão',onchange(){cj=this.value;localStorage.mk_conjunto=cj;limite=60;aoMudar()}},[...CONJ,...(n[SEM]||cj===SEM?[SEM]:[])].map(c=>el('option',{value:c},`${c} (${n[c]||0})`)),el('option',{value:''},`Todos os conjuntos (${tot})`));s.value=cj;return s}
function aviso(t,er){clearTimeout(tAviso);$('#aviso').textContent=t;$('#aviso').className=er?'er':'';$('#aviso').hidden=false;tAviso=setTimeout(()=>$('#aviso').hidden=true,er?7000:2500)}
async function carregar(){
 const[p,v,l]=await Promise.all([lerJson('pecas.json'),lerJson('vocab.json'),lerJson('logica.json'),carregarEdicoes()]);
 B={pecas:p.map(i=>({...i,id:String(i.id)})),vocab:v.vocab};D.csv=v.csv;LG=l;
 // Este cenário é um bônus gratuito da WizKids: o mod não dizia, e a lógica ficou gravada como de fã.
 const f=l.cartas.find(c=>c.key==='cenario:fury_of_the_dragon');if(f){f.conjunto='Apocalypse Dragon';f.estrutura.rules=[{rule:'Cenário oficial, distribuído de graça pela WizKids para a expansão The Apocalypse Dragon.',source:'The Fury of the Apocalypse Dragon, folha do cenário'}]}const w=l.cartas.find(c=>c.key==='cenario:war_of_four');if(w){w.estrutura.rules=[{rule:'Cenário criado por fãs, de Jesse Stern. No jogo dá para jogar sozinho ou no cooperativo.',source:'The War of Four, manual do autor'}];w.estrutura.sections=(w.estrutura.sections??[]).filter(s=>s.when==='end')}montar()}
const CAMPOS=['nome','nome_pt','tipo','conjunto','lado','status','notas','tags'];
function montar(){
 const itens=B.pecas.map(i=>({...i,tags:i.tags.map(t=>[...t])}));
 for(let n=0;n<itens.length;n++){const p=itens[n],f=ler('filhos:'+p.id);if(!f)continue;p.dividida=!!f.dividida;
  const[X,Y,W,H]=p.f||[0,0,1,1],raiz=p.raiz||p.id,b=p.f?itens.find(x=>x.id===raiz):p;
  itens.splice(n+1,0,...f.lista.map(c=>{const g=[X+c.f[0]*W,Y+c.f[1]*H,c.f[2]*W,c.f[3]*H];return{...p,id:p.id+'-'+c.n,pai:p.id,raiz,f:g,dividida:false,recorte:!f.dividida,x:Math.round(b.x+g[0]*b.w),y:Math.round(b.y+g[1]*b.h),w:Math.round(g[2]*b.w),h:Math.round(g[3]*b.h),posicao:c.n,coluna:c.coluna||1,linha:c.linha||1,colunas:f.colunas||1,linhas:f.linhas||1,nome:'',nome_pt:'',notas:'',status:'pendente',tags:f.dividida?p.tags.map(t=>[...t]):[]}}))}
 for(const i of itens)mesclar(i);
 D.itens=itens.filter(i=>!i.dividida).sort((a,b)=>(a.tipo===NAO)-(b.tipo===NAO));M=new Map(D.itens.map(i=>[i.id,i]));
 D.vocab=JSON.parse(JSON.stringify(B.vocab));
 for(const[k,d]of docs)if(k.startsWith('vocab:')&&d.v)porVocab(d.v)}
function porVocab({tipo,grupo,palavra}){const gs=D.vocab[tipo]??=[];if(gs.some(g=>g.campos.some(c=>c.palavra===palavra)))return;let g=gs.find(x=>x.grupo===grupo);if(!g)gs.push(g={grupo,campos:[],regra:false});g.campos.push({palavra,controle:'marca',opcoes:[],dica:'',regra:false,manual:true})}
const titulo=i=>i.nome||i.nome_pt||i.caminho.split('/').pop().split('-')[0]+(i.colunas*i.linhas>1?' #'+i.posicao:'');

/* ---------- gravação automática ---------- */
const TX={salvando:'Salvando…',salvo:'Salvo',pendente:'Guardado no aparelho; envio pendente',leitura:'Só leitura'};let est='salvo',avisado=false;
ouvinte=(s,m)=>{est=s;document.querySelectorAll('.est').forEach(e=>e.textContent=TX[s]);if(s==='pendente'&&!avisado){avisado=true;aviso(m+'. Suas edições estão guardadas neste aparelho e serão enviadas depois.',1)}if(s==='salvo')avisado=false;if(s==='leitura')aviso('O catálogo é só leitura para a sua conta. Esta mudança não foi gravada.',1)};
/* Cada pessoa guarda só o que mudou em cada peça: {campos:{c:[valor,ts]},tags:{tag:[ligada,ts]}}. Assim as edições de todos se somam. */
const copia=x=>JSON.parse(JSON.stringify(x)),SIMPLES=CAMPOS.filter(c=>c!=='tags');
const foto=i=>{i._visto={c:Object.fromEntries(SIMPLES.map(c=>[c,i[c]])),t:new Set(i.tags.map(t=>JSON.stringify(t)))}};
function mesclar(i){const orig=i.tags.map(t=>JSON.stringify(t)),C={},T=new Map(orig.map(t=>[t,[true,0]])),quem=new Map();
 const c=(k,v,ts)=>{if(!C[k]||ts>=C[k][1])C[k]=[v,ts]},t=(k,on,ts)=>{const a=T.get(k);if(!a||ts>=a[1])T.set(k,[on,ts])};
 for(const d of todos('item:'+i.id)){quem.set(d.por,d.ts);for(const k of SIMPLES)if(k in d.v)c(k,d.v[k],d.ts); // formato antigo: a peça inteira
  const l=new Set(d.v.tags.map(x=>JSON.stringify(x)));for(const k of new Set([...orig,...l]))t(k,l.has(k),d.ts)}
 for(const d of todos('it:'+i.id)){quem.set(d.por,Math.max(d.ts,quem.get(d.por)||0));for(const[k,[v,ts]]of Object.entries(d.v.campos))c(k,v,ts);for(const[k,[on,ts]]of Object.entries(d.v.tags))t(k,on,ts)}
 for(const k in C)i[k]=C[k][0];i.tags=[...T].filter(([,x])=>x[0]).map(([k])=>JSON.parse(k));i._orig=new Set(orig);i._quem=[...quem].sort((a,b)=>b[1]-a[1]);foto(i)}
function salvarItem(i){const k='it:'+i.id,m=copia(lerMeu(k)||{campos:{},tags:{}}),v=i._visto,agora=new Set(i.tags.map(t=>JSON.stringify(t))),outros=[...todos(k).filter(d=>d.por!==S.login),...todos('item:'+i.id)];
 const tsDe=(g,x)=>Math.max(0,...outros.map(d=>d.v[g]?.[x]?.[1]||d.ts||0),m[g][x]?.[1]||0);let mudou=false;
 for(const c of SIMPLES)if(i[c]!==v.c[c]){m.campos[c]=[i[c],agoraApos(tsDe('campos',c))];mudou=true}
 for(const t of agora)if(!v.t.has(t)){m.tags[t]=[true,agoraApos(tsDe('tags',t))];mudou=true}
 for(const t of v.t)if(!agora.has(t)){mudou=true;if(!i._orig.has(t)&&!outros.length)delete m.tags[t];else m.tags[t]=[false,agoraApos(tsDe('tags',t))]}
 if(!mudou)return;gravar(k,m);foto(i);i._quem=[[S.login,Date.now()],...i._quem.filter(q=>q[0]!==S.login)]}
function mudou(){salvarItem(atual)}
const nomeP=p=>p[0].toUpperCase()+p.slice(1),dataP=ts=>new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});

/* ---------- atualização automática ---------- */
let chegou=false,buscando=false;
const ocupado=()=>{const a=document.activeElement;return $('#dlg').open||!$('#zoom').hidden||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.id!=='busca')};
function aplicar(){if(!chegou||ocupado()||!B)return;chegou=false;const y=scrollY,ab=[...document.querySelectorAll('#vItem details[open],#vSec details[open]')].map(d=>d.firstChild.textContent);
 montar();rota();document.querySelectorAll('#vItem details,#vSec details').forEach(d=>{if(ab.includes(d.firstChild.textContent))d.open=true});scrollTo(0,y)}
async function sincronizar(){if(!B||!S||document.hidden||buscando)return;buscando=true;try{if(await buscarEdicoes())chegou=true}catch{}finally{buscando=false}aplicar()}
setInterval(sincronizar,45000);setInterval(aplicar,2000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sincronizar()});

/* ---------- lista e filtros ---------- */
const chave=t=>t[1]+(t[3]?' · '+t[3]:''), valor=t=>t[2]||'sim';
function passa(i,pular){if(!noConj(i))return false;if(F.status&&i.status!==F.status)return false;if(F.tipo&&i.tipo!==F.tipo)return false;
 for(const[k,vs]of F.tags)if(k!==pular&&!i.tags.some(t=>chave(t)===k&&vs.has(valor(t))))return false;
 if(F.busca){const h=norm([i.nome,i.nome_pt,i.tipo,i.caminho,i.notas,...i.tags.map(t=>t[1]+' '+t[2])].join(' '));return norm(F.busca).split(/\s+/).every(p=>h.includes(p))}
 return true}
function lista(){
 const vis=D.itens.filter(i=>passa(i)),pecas=D.itens.filter(i=>i.status!=='ignorado'&&noConj(i)),ok=pecas.filter(i=>i.status==='feito').length;
 $('#conj').replaceChildren(seletorConj(D.itens.filter(i=>!F.status||i.status===F.status).map(i=>i.conjunto),lista));
 $('#prog').style.width=(pecas.length?ok/pecas.length*100:0)+'%';$('#cont').textContent=`${vis.length} nesta lista · ${ok} de ${pecas.length} concluídas`;
 $('#abas').replaceChildren(...[['pendente','Pendentes'],['feito','Concluídas'],['ignorado','Ignoradas'],['','Todas']].map(([v,t])=>el('button',{class:'chip'+(F.status===v?' on':''),onclick(){F.status=v;limite=60;lista()}},t)));
 const n=F.tags.size+(F.tipo?1:0);$('#btF').textContent='Filtros'+(n?` (${n})`:'');
 $('#comecar').hidden=!vis.length;$('#comecar').textContent=F.status==='pendente'?`Catalogar estas ${vis.length}`:'Abrir a primeira';
 $('#comecar').onclick=()=>abrir(vis,vis[0]);
 $('#grade').replaceChildren(...vis.slice(0,limite).map(i=>el('button',{class:'cel '+i.status,onclick:()=>abrir(vis,i)},imagem(i,'p'),el('span',{},titulo(i)))));
 if(!vis.length)$('#grade').append(el('p',{class:'peq',style:'grid-column:1/-1'},'Nenhuma peça com esses filtros.'));
 $('#mais').hidden=vis.length<=limite;if(!$('#fac').hidden)facetas()}
function facetas(){const abertos=new Set([...document.querySelectorAll('#fac details[open]')].map(d=>d.dataset.k));
 const tipos={};D.itens.forEach(i=>{if(noConj(i)&&(!F.status||i.status===F.status))tipos[i.tipo]=(tipos[i.tipo]||0)+1});
 const sel=el('select',{'aria-label':'Tipo de peça',onchange(){F.tipo=this.value;F.tags.clear();limite=60;lista()}},el('option',{value:''},'Todos os tipos'),Object.entries(tipos).filter(([t])=>t).sort((a,b)=>b[1]-a[1]).map(([t,n])=>el('option',{value:t},`${t} (${n})`)));
 if(F.tipo&&!tipos[F.tipo])sel.append(el('option',{value:F.tipo},F.tipo+' (0)'));sel.value=F.tipo;
 const m=new Map();const soma=(i,so)=>{const v=new Set();for(const t of i.tags){const k=chave(t);if(so?k!==so:F.tags.has(k))continue;const x=k+'\u0000'+valor(t);if(v.has(x))continue;v.add(x);if(!m.has(k))m.set(k,new Map());m.get(k).set(valor(t),(m.get(k).get(valor(t))||0)+1)}};
 D.itens.forEach(i=>{if(passa(i))soma(i);for(const k of F.tags.keys())if(passa(i,k))soma(i,k)});
 for(const[k,vs]of F.tags){if(!m.has(k))m.set(k,new Map());vs.forEach(v=>m.get(k).has(v)||m.get(k).set(v,0))}
 const total=v=>[...v.values()].reduce((a,b)=>a+b,0);
 $('#fac').replaceChildren(el('div',{class:'lin',style:'padding:10px 0'},el('div',{class:'cresce'},sel),el('button',{onclick(){F.tipo='';F.tags.clear();F.busca=$('#busca').value='';lista()}},'Limpar')),
  ...[...m].sort((a,b)=>F.tags.has(b[0])-F.tags.has(a[0])||total(b[1])-total(a[1])).map(([k,vs])=>el('details',{'data-k':k,open:abertos.has(k)||F.tags.has(k)},el('summary',{},k+' ',el('small',{},F.tags.has(k)?[...F.tags.get(k)].join(' ou '):total(vs))),
   el('div',{class:'chips'},[...vs].sort((a,b)=>a[0].localeCompare(b[0],'pt',{numeric:true})).slice(0,80).map(([v,n])=>el('button',{class:'chip'+(F.tags.get(k)?.has(v)?' on':''),onclick(){const s=F.tags.get(k)||new Set();s.has(v)?s.delete(v):s.add(v);s.size?F.tags.set(k,s):F.tags.delete(k);limite=60;lista()}},`${v.length>70?v.slice(0,70)+'…':v} (${n})`))))))}
$('#btF').onclick=()=>{$('#fac').hidden=!$('#fac').hidden;lista()};
$('#busca').oninput=e=>{F.busca=e.target.value;limite=60;lista()};$('#mais').onclick=()=>{limite+=90;lista()};
let rolagem=0,fila=[];
function abrir(l,i){fila=l.map(x=>x.id);rolagem=scrollY;location.hash='#/p/'+i.id}
function rota(){if(!LG)return;
 const h=location.hash.split('/').slice(1).map(decodeURIComponent),sec=['logica','duvidas'].includes(h[0])?h[0]:'cat';$('#zoom').hidden=true;$('#dlg').open&&$('#dlg').close();
 document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.dataset.s===sec));atual=null;
 const i=h[0]==='p'?M.get(h[1]):null;$('nav').hidden=!!i||(sec!=='cat'&&!!h[1]);
 $('#vLista').hidden=sec!=='cat'||!!i;$('#vItem').hidden=!i;$('#vSec').hidden=sec==='cat';
 if(i){if(!fila.includes(i.id))fila=D.itens.filter(x=>x.status===i.status&&x.conjunto===i.conjunto).map(x=>x.id);atual=i;ficha();scrollTo(0,0)}
 else if(sec==='cat'){lista();scrollTo(0,rolagem)}
 else{sec==='logica'?telaLogica(h[1]):telaDuvidas(h[1]);scrollTo(0,0)}}
addEventListener('hashchange',()=>{enviar();rota()});

/* ---------- ficha da peça ---------- */
const igual=(t,g,p,v,m)=>t[1]===p&&t[2]===v&&t[3]===m;
function alternar(g,p,v,m){const n=atual.tags.findIndex(t=>igual(t,g,p,v,m));n<0?atual.tags.push([g,p,v,m]):atual.tags.splice(n,1);mudou()}
function campo(g,c){const m=atual.tipo===DEED&&g==='Efeito'&&!/^(Basic|Strong) effect$/.test(c.palavra)?modo:'';
 const cx=el('div',{class:'campo'});
 const tem=()=>atual.tags.filter(t=>t[1]===c.palavra&&t[3]===m).map(t=>t[2]);
 const des=()=>{const vs=tem(),kids=[];
  const cab=el('div',{class:'n'},el('span',{},c.palavra),el('small',{class:'peq'},c.manual?'criada por você':''));
  if(c.controle==='texto'){const vals=vs.length?vs:[''];kids.push(cab);if(c.dica)kids.push(el('div',{class:'dica'},c.dica));
   const inp=el(/effect|Instructions|Flavor|text|Reward/i.test(c.palavra)?'textarea':'input',{value:vals.join('\n'),'aria-label':c.palavra,oninput(){atual.tags=atual.tags.filter(t=>!(t[1]===c.palavra&&t[3]===m));if(this.value.trim())atual.tags.push([g,c.palavra,this.value.trim(),m]);mudou()}});kids.push(inp)}
  else{let ops;const extras=new Set();D.itens.forEach(i=>{if(i.tipo===atual.tipo)i.tags.forEach(t=>{if(t[1]===c.palavra&&t[2])extras.add(t[2])})});
   if(c.controle==='numero')ops=[...new Set(['0','1','2','3','4','5','6','7','8',...extras])].sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
   else ops=[...(c.controle==='marca'?['']:[]),...new Set([...c.opcoes,...extras])];
   vs.forEach(v=>ops.includes(v)||ops.push(v));
   if(c.controle!=='marca'||ops.length>1)kids.push(cab);if(c.dica)kids.push(el('div',{class:'dica'},c.dica));
   kids.push(el('div',{class:'chips'},ops.map(v=>el('button',{class:'chip'+(vs.includes(v)?' on':''),'aria-pressed':vs.includes(v),onclick(){alternar(g,c.palavra,v,m);des()}},v||(ops.length>1?'sim':c.palavra))),
    el('button',{class:'chip add','aria-label':'Outro valor para '+c.palavra,onclick(){pedir('Outro valor',[['valor',c.palavra]],r=>{if(!tem().includes(r.valor))alternar(g,c.palavra,r.valor,m);des()})}},'+')))}
  cx.replaceChildren(...kids)};des();return cx}
function ficha(){const i=atual,n=fila.indexOf(i.id),v=$('#vItem');
 const conhecidas=new Set((D.vocab[i.tipo]||[]).flatMap(g=>g.campos.map(c=>c.palavra)));
 const grupos=(D.vocab[i.tipo]||[]).map(g=>({...g,campos:g.campos.filter(c=>c.palavra!=='Nome')}));
 for(const t of i.tags)if(!conhecidas.has(t[1])){conhecidas.add(t[1]);let g=grupos.find(x=>x.grupo===t[0]);if(!g)grupos.push(g={grupo:t[0],campos:[],regra:false});g.campos.push({palavra:t[1],controle:'marca',opcoes:[],dica:''})}
 const tipos=Object.keys(D.vocab);if(i.tipo&&!tipos.includes(i.tipo))tipos.push(i.tipo);
 const sel=el('select',{'aria-label':'Tipo de peça',onchange(){if(this.value==='+'){this.value=i.tipo;pedir('Novo tipo de peça',[['tipo','Tipo']],r=>{i.tipo=r.tipo;D.vocab[r.tipo]??=[];mudou();ficha()});return}i.tipo=this.value;mudou();ficha()}},el('option',{value:''},'Escolha o tipo…'),tipos.map(t=>el('option',{value:t},t)),el('option',{value:'+'},'+ Outro tipo…'));sel.value=i.tipo;
 const selConj=el('select',{'aria-label':'Conjunto',onchange(){i.conjunto=this.value;mudou()}},el('option',{value:''},SEM),CONJ.map(c=>el('option',{value:c},c)));selConj.value=i.conjunto||'';
 const txt=(k,r)=>[el('label',{class:'c',for:'f_'+k},r),el('input',{id:'f_'+k,value:i[k],oninput(){i[k]=this.value;mudou();if(k==='nome')sug()}})];
 const caixaSug=el('div');const sug=()=>{const c=i.nome&&D.csv.find(c=>c.tipo===i.tipo&&norm2(c.nome)===norm2(i.nome.split(' / ')[0]));
  const falta=c?c.tags.filter(t=>!i.tags.some(x=>x[1]===t[1])):[];
  caixaSug.replaceChildren(...(falta.length?[el('button',{style:'width:100%;margin-top:10px;text-align:left',onclick(){i.tags.push(...falta.map(t=>[...t]));mudou();ficha()}},'Completar com o CSV: '+c.resumo)]:[]))};sug();
 const irmas=D.itens.filter(x=>x!==i&&x.nome&&norm2(x.nome)===norm2(i.nome)&&x.tipo===i.tipo&&x.status!=='ignorado');
 const pos=i.colunas*i.linhas>1?`linha ${i.linha}, coluna ${i.coluna} de ${i.linhas}×${i.colunas}`:i.recorte?'recorte manual':'arquivo inteiro';
 const bloco=g=>{const corpo=[];if(i.tipo===DEED&&g.grupo==='Efeito')corpo.push(el('div',{class:'lin',style:'padding:8px 0 2px'},[['basic','Efeito básico'],['strong','Efeito forte']].map(([m,t])=>el('button',{class:'cresce chip'+(modo===m?' on':''),onclick(){modo=m;const y=scrollY;ficha();scrollTo(0,y)}},t))));
  corpo.push(...g.campos.map(c=>campo(g.grupo,c)));
  const usado=g.campos.some(c=>i.tags.some(t=>t[1]===c.palavra));
  return g.regra?el('details',{class:'grupo',open:usado},el('summary',{},g.grupo+' ',el('small',{},'regra, não aparece na peça')),corpo):el('section',{class:'grupo'},el('h3',{},g.grupo),corpo)};
 const abertas=n>=0?`${n+1}/${fila.length}`:'';
 por(v,
  el('div',{class:'foto'},imagem(i,'m',{alt:titulo(i),onclick(){if(!this.src)return;$('#zoom img').src=this.src;$('#zoom').className='';$('#zoom').hidden=false}}),
   el('button',{class:'b',style:'left:8px',onclick(){location.hash='#/'}},'‹ Lista'),el('button',{class:'b',style:'right:8px',onclick:ferramentas},'Mais')),
  el('div',{class:'corpo'},
   el('div',{class:'lin peq',style:'margin-top:8px'},el('span',{class:'cresce'},`${abertas} · ${pos}${i.status!=='pendente'?' · '+(i.status==='feito'?'concluída':'ignorada'):''}`),el('span',{class:'est'},TX[est])),
   el('div',{class:'peq',style:'overflow-wrap:anywhere'},i.caminho),
   i._quem.length?el('div',{class:'peq'},'Editado por '+i._quem.map(([p,ts])=>`${nomeP(p)} (${dataP(ts)})`).join(', ')):null,
   el('label',{class:'c'},'Tipo de peça'),sel,el('label',{class:'c'},'Conjunto'),selConj,...txt('nome','Nome (como está na peça)'),...txt('nome_pt','Nome em português'),caixaSug,
   el('div',{class:'lin',style:'margin-top:12px;flex-wrap:wrap'},['frente','verso'].map(l=>el('button',{class:'chip cresce'+(i.lado===l?' on':''),onclick(){i.lado=l;mudou();ficha()}},l[0].toUpperCase()+l.slice(1))),
    ultimo&&ultimo!==i.id&&M.has(ultimo)?el('button',{class:'chip',style:'width:100%',onclick(){const u=M.get(ultimo);i.tipo=u.tipo;for(const t of u.tags)if(!i.tags.some(x=>igual(x,...t)))i.tags.push([...t]);mudou();ficha();aviso('Copiei as características de “'+titulo(u)+'”')}},'Copiar da anterior'):null),
   ...grupos.filter(g=>!g.regra).map(bloco),
   el('section',{class:'grupo'},el('h3',{},'Não achou na lista?'),el('div',{class:'campo'},el('button',{style:'width:100%',onclick:manual},'+ Escrever característica ou grupo'))),
   ...grupos.filter(g=>g.regra).map(bloco),
   el('label',{class:'c',for:'notas'},'Notas'),el('textarea',{id:'notas',value:i.notas,rows:2,oninput(){i.notas=this.value;mudou()}}),
   irmas.length?el('button',{style:'width:100%;margin-top:12px',onclick(){if(!confirm(`Substituir as características de ${irmas.length} outra(s) peça(s) chamada(s) “${i.nome}” pelas desta?`))return;for(const x of irmas){x.tags=i.tags.map(t=>[...t]);x.nome_pt=x.nome_pt||i.nome_pt;salvarItem(x)}aviso('Copiado para '+irmas.length+' peça(s)')}},`Aplicar às outras ${irmas.length} com este nome`):null),
  el('div',{class:'rodape'},el('button',{'aria-label':'Anterior',disabled:n<=0,onclick:()=>ir(-1)},'‹'),
   el('button',{onclick:()=>concluir(i.status==='ignorado'?'pendente':'ignorado')},i.status==='ignorado'?'Reabrir':'Ignorar'),
   i.status==='feito'?el('button',{onclick:()=>concluir('pendente')},'Reabrir'):null,
   el('button',{class:'pri cresce',onclick:()=>concluir('feito')},i.status==='feito'?'Próxima':'Concluir'),
   el('button',{'aria-label':'Pular para a próxima',disabled:n>=fila.length-1,onclick:()=>ir(1)},'›')));
 const px=M.get(fila[n+1]);if(px)urlImagem(px,'m').catch(()=>{})}
function ir(d){const p=fila[fila.indexOf(atual.id)+d];location.hash=p?'#/p/'+p:'#/'}
function concluir(s){const i=atual;if(s==='feito'&&!i.tipo)return aviso('Escolha o tipo de peça antes de concluir',1);
 if(i.status!==s){i.status=s;mudou()}
 if(s==='feito')ultimo=i.id;if(s==='pendente')return ficha();
 if(fila.indexOf(i.id)>=fila.length-1)aviso('Fim desta lista');ir(1)}

/* ---------- diálogos ---------- */
// Tocar fora de uma janela fecha, menos quando ela tem algo para preencher.
{const d=$('#dlg');let fora=false;const borda=e=>{const r=d.getBoundingClientRect();return e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};d.addEventListener('pointerdown',e=>{fora=borda(e)});d.addEventListener('click',e=>{if(fora&&borda(e)&&!d.querySelector('form,input,textarea,select'))d.close();fora=false})}
function pedir(t,campos,ok,extra){const d=$('#dlg'),r={};const f=el('form',{method:'dialog',onsubmit(e){e.preventDefault();for(const[k]of campos)r[k]=f.elements[k].value.trim();const falta=campos.find(c=>!r[c[0]]&&!c[2]?.opcional);if(falta)return f.elements[falta[0]].focus();d.close();ok(r)}},el('h2',{},t),
  campos.map(([k,l,o={}])=>[el('label',{class:'c',for:'d_'+k},l),el('input',{id:'d_'+k,name:k,type:o.type||'text',value:o.valor||'',autocomplete:'off',...(o.lista?{list:'l_'+k}:{})}),o.lista?el('datalist',{id:'l_'+k},o.lista.map(x=>el('option',{value:x}))):null]),extra,
  el('div',{class:'lin'},el('button',{type:'button',class:'cresce',onclick:()=>d.close()},'Cancelar'),el('button',{class:'pri cresce'},'Confirmar')));
 por(d,f);d.showModal();return f}
function manual(){const i=atual;if(!i.tipo)return aviso('Escolha o tipo de peça primeiro',1);
 const gs=D.vocab[i.tipo]||[];
 pedir('Nova característica',[['grupo','Grupo (escolha um ou escreva um novo)',{lista:gs.map(g=>g.grupo),valor:'Minhas características'}],['palavra','Característica',{lista:gs.flatMap(g=>g.campos.map(c=>c.palavra))}],['valor','Valor (opcional)',{opcional:1}]],r=>{
  const nv={tipo:i.tipo,grupo:r.grupo,palavra:r.palavra};if(!(D.vocab[i.tipo]||[]).some(g=>g.campos.some(c=>c.palavra===r.palavra)))gravar('vocab:'+[i.tipo,r.grupo,r.palavra].join('|'),nv);porVocab(nv);
  if(!i.tags.some(t=>igual(t,r.grupo,r.palavra,r.valor,'')))i.tags.push([r.grupo,r.palavra,r.valor,'']);if(atual===i){mudou();const y=scrollY;ficha();scrollTo(0,y)}aviso('Adicionada. Ela aparece agora em todas as peças deste tipo.')})}
function ferramentas(){const d=$('#dlg'),i=atual,b=(t,f)=>el('button',{style:'width:100%;margin-top:8px;text-align:left',onclick(){d.close();f()}},t);
 por(d,el('h2',{},'Esta imagem'),
  b('Dividir em grade (linhas × colunas)',grade),b('Recortar uma peça desta imagem',recortar),
  i.pai&&!i.recorte?b('Juntar: desfazer esta divisão',()=>{if(!confirm('As peças desta divisão serão trocadas pela imagem anterior. Continuar?'))return;gravar('filhos:'+i.pai,null);refaz(i.pai)}):null,
  i.recorte?b('Excluir este recorte',()=>{if(!confirm('Excluir este recorte e suas características?'))return;const f=ler('filhos:'+i.pai);gravar('filhos:'+i.pai,{...f,lista:f.lista.filter(c=>i.pai+'-'+c.n!==i.id)});refaz(i.pai)}):null,
  el('div',{class:'lin'},el('button',{class:'cresce',onclick:()=>d.close()},'Fechar')));d.showModal()}
function refaz(id){montar();location.hash==='#/p/'+id?rota():location.hash='#/p/'+id}
function dividir({colunas,linhas}){const p=atual,c=+colunas,l=+linhas;if(!(Number.isInteger(c)&&Number.isInteger(l)&&c>0&&l>0&&c<=20&&l<=20&&c*l>1))return aviso('Grade inválida',1);
 if((ler('filhos:'+p.id)?.lista||[]).length)return aviso('Esta imagem já tem recortes. Exclua-os antes de dividir.',1);
 const lista=[];for(let n=0;n<c*l;n++)lista.push({n:n+1,coluna:n%c+1,linha:Math.floor(n/c)+1,f:[n%c/c,Math.floor(n/c)/l,1/c,1/l]});
 gravar('filhos:'+p.id,{dividida:true,colunas:c,linhas:l,lista});const k=fila.indexOf(p.id);if(k>=0)fila.splice(k,1,...lista.map(x=>p.id+'-'+x.n));refaz(p.id+'-1')}
function novoRecorte(q){if(q.w<.01||q.h<.01)return aviso('Recorte pequeno demais',1);const p=atual,f=ler('filhos:'+p.id)||{dividida:false,lista:[],prox:1},n=f.prox||1;
 gravar('filhos:'+p.id,{...f,prox:n+1,lista:[...f.lista,{n,f:[q.x,q.y,q.w,q.h]}]});fila.splice(fila.indexOf(p.id)+1,0,p.id+'-'+n);refaz(p.id+'-'+n)}
function grade(){const g=el('div',{class:'g'}),palco=el('div',{class:'palco'},imagem(atual,'m'),g);
 const f=pedir('Dividir em grade',[['colunas','Colunas',{type:'number',valor:'2'}],['linhas','Linhas',{type:'number',valor:'1'}]],dividir,el('div',{style:'text-align:center;margin-top:12px'},palco));
 const p=()=>{const c=+f.elements.colunas.value||1,l=+f.elements.linhas.value||1;g.style.background=`repeating-linear-gradient(90deg,transparent 0 calc(${100/c}% - 2px),#e0a83a 0 ${100/c}%),repeating-linear-gradient(0deg,transparent 0 calc(${100/l}% - 2px),#e0a83a 0 ${100/l}%)`};f.oninput=p;p()}
function recortar(){const r=el('div',{class:'r',hidden:true}),palco=el('div',{class:'palco'},imagem(atual,'m'),r);let a=null,q=null;
 const pt=e=>{const b=palco.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))]};
 palco.onpointerdown=e=>{palco.setPointerCapture(e.pointerId);a=pt(e)};palco.onpointerup=palco.onpointercancel=()=>a=null;
 palco.onpointermove=e=>{if(!a)return;const b=pt(e);q={x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(a[0]-b[0]),h:Math.abs(a[1]-b[1])};r.hidden=false;r.style.cssText=`left:${q.x*100}%;top:${q.y*100}%;width:${q.w*100}%;height:${q.h*100}%`};
 pedir('Arraste sobre a peça',[],()=>q?novoRecorte(q):aviso('Nenhuma área marcada',1),el('div',{style:'text-align:center;margin-top:8px'},palco))}
$('#zoom').onclick=()=>{const z=$('#zoom');if(z.classList.contains('g'))z.hidden=true;else z.classList.add('g')};
addEventListener('keydown',e=>{if(e.key==='Escape')$('#zoom').hidden=true});

/* ---------- lógica ---------- */
const ST={pendente:'a revisar',certa:'certa',errada:'com erro'};
const revisoes=c=>todos('rev:'+c.key).filter(d=>d.v&&(d.v.status!=='pendente'||d.v.comentario)).map(d=>({por:d.por,ts:d.ts,...d.v,vale:d.v.hash===c.hash})).sort((a,b)=>a.por.localeCompare(b.por));
const revisao=c=>{const r=lerMeu('rev:'+c.key);return{status:r&&r.hash===c.hash?r.status:'pendente',mudou:!!r&&r.hash!==c.hash,comentario:r?.comentario||''}};
const divergeRev=c=>new Set(revisoes(c).filter(r=>r.vale&&r.status!=='pendente').map(r=>r.status)).size>1;
const filtros=(ops,at,f)=>el('div',{class:'abas'},ops.map(([k,t,n])=>el('button',{class:'chip'+(at===k?' on':''),'aria-pressed':at===k,onclick:()=>f(k)},`${t} (${n})`)));
let fLog='todas',fDuv='todas',fGr=localStorage.mk_grupo??'';
const GRUPOS=['Cartas','Tiles de mapa','Terrenos','Locais','Inimigos','Habilidades de inimigo','Cities','Ruin tokens','Heróis','Regras do jogo','Regra padrão','Jogador automático','Cenários'],noGr=c=>!fGr||(c.grupo||'Cartas')===fGr;
function seletorGrupo(l,f){const s=el('select',{class:'conj','aria-label':'Grupo da lógica',onchange(){fGr=localStorage.mk_grupo=this.value;f()}},el('option',{value:''},`Todos os grupos (${l.length})`),GRUPOS.map(g=>el('option',{value:g},`${g} (${l.filter(c=>(c.grupo||'Cartas')===g).length})`)));s.value=fGr;return s}
/* Desenho do tile: os 7 espaços com terreno, local, cor da mina e muralhas, para comparar com a foto. */
const CHAO={plains:'#7fae4a',hills:'#c79a4b',forest:'#2f6b38',wasteland:'#a8683c',desert:'#e3c46a',swamp:'#6b6a3e',lake:'#3f7fb0',mountain:'#8b8f99',city:'#b9b4a6',ocean:'#1f4e78'},TINTA={red:'#d9493a',blue:'#3b7de0',white:'#fff',green:'#3fae52'};
function hexTile(c){const N='http://www.w3.org/2000/svg',sv=(t,a,x)=>{const e=document.createElementNS(N,t);for(const k in a)e.setAttribute(k,a[k]);if(x)e.textContent=x;return e};
 const R=60,W=R*Math.sqrt(3),at={C:[0,0],E:[W,0],W:[-W,0],NE:[W/2,-1.5*R],NW:[-W/2,-1.5*R],SE:[W/2,1.5*R],SW:[-W/2,1.5*R]};
 const s=sv('svg',{viewBox:`${-1.52*W} ${-2.55*R} ${3.04*W} ${5.1*R}`,class:'hex',role:'img','aria-label':'Desenho do tile'});
 for(const[p,h]of Object.entries(c.hex)){const[x,y]=at[p],claro=['plains','hills','desert','city','mountain'].includes(h.t),cor=claro?'#14160f':'#fff';
  s.append(sv('polygon',{points:[...Array(6)].map((_,i)=>{const a=Math.PI/180*(60*i-90);return`${(x+R*Math.cos(a)).toFixed(1)},${(y+R*Math.sin(a)).toFixed(1)}`}).join(' '),fill:CHAO[h.t],stroke:'#14160f','stroke-width':1.5}));
  s.append(sv('text',{x,y:y-(h.s?14:-4),fill:cor,'font-size':12,'text-anchor':'middle'},h.t));
  if(h.s){const w=h.s.split(' ');(h.s.length>11&&w.length>1?[w[0],w.slice(1).join(' ')]:[h.s]).forEach((q,n)=>s.append(sv('text',{x,y:y+4+n*14,fill:cor,'font-size':13,'font-weight':700,'text-anchor':'middle'},q)))}
  h.c.forEach((k,n)=>s.append(sv('circle',{cx:x+(n-(h.c.length-1)/2)*16,cy:y+34,r:6,fill:TINTA[k],stroke:'#14160f'})))}
 for(const[a,b]of c.muros){const[p,q]=[at[a],at[b]],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=-(q[1]-p[1])/W*R/2,dy=(q[0]-p[0])/W*R/2;s.append(sv('line',{x1:mx-dx,y1:my-dy,x2:mx+dx,y2:my+dy,stroke:'#fff','stroke-width':9,'stroke-linecap':'round'}),sv('line',{x1:mx-dx,y1:my-dy,x2:mx+dx,y2:my+dy,stroke:'#7a1f1f','stroke-width':5,'stroke-linecap':'round'}))}
 return s}
const ampliar=function(){if(!this.src)return;$('#zoom img').src=this.src;$('#zoom').className='';$('#zoom').hidden=false};
// Fotos de conferência: a peça do catálogo e, nas regras e cenários, as páginas do manual.
const fotos=(c,t='m')=>[pecaDe(c)&&imagem(pecaDe(c),t,{alt:c.name,onclick:t==='m'&&ampliar}),...(c.paginas||[]).slice(0,t==='m'?99:pecaDe(c)?0:1).map(n=>imagem({id:n},t,{alt:'Página do manual',onclick:t==='m'&&ampliar}))].filter(Boolean);
const tabela=t=>el('section',{},el('h2',{},t.title),el('div',{class:'rola'},el('table',{},el('tr',{},t.columns.map(x=>el('th',{},x))),t.rows.map(r=>el('tr',{},r.map(x=>el('td',{},x)))))));
const estado=()=>el('span',{class:'peq est'},TX[est]);
const pecaDe=c=>M.get(String(c.item)),conjDe=c=>pecaDe(c)?.conjunto||c.conjunto,noCat=c=>pecaDe(c)?.status==='pendente';
const falta=c=>revisao(c).status==='pendente',PASSA={todas:()=>true,falta,cat:c=>!falta(c)&&noCat(c),div:c=>divergeRev(c)};
// Aprovar a lógica também conclui a peça no catálogo, porque os atributos aparecem na mesma tela.
function concluirNoCatalogo(c){const p=pecaDe(c);if(p?.status==='pendente'&&p.tipo){p.status='feito';salvarItem(p)}}
function atributos(p){if(!p)return null;const g=new Map();for(const[,n,val,m]of p.tags){const k=n+(m?m==='basic'?' (básico)':' (forte)':'');g.set(k,[...(g.get(k)||[]),val||'sim'])}
 return el('section',{},el('h2',{},'Atributos no catálogo'),el('p',{class:'peq'},p.status==='feito'?'Já concluída no catálogo.':p.status==='ignorado'?'Ignorada no catálogo.':'Confira também estes dados: “Está certa” conclui a peça no catálogo.'),
  el('dl',{},[['Nome',p.nome],['Nome em português',p.nome_pt],['Tipo',p.tipo],['Conjunto',p.conjunto||SEM],...[...g].map(([k,x])=>[k,x.join(', ')])].filter(x=>x[1]).map(([a,b])=>[el('dt',{},a),el('dd',{},b)])),
  el('button',{style:'width:100%',onclick(){fila=[p.id];location.hash='#/p/'+p.id}},'Corrigir no catálogo'))}
function telaLogica(k){const v=$('#vSec'),c=LG.cartas.find(x=>x.key===k),L=LG.cartas.filter(x=>noConj({conjunto:conjDe(x)})&&noGr(x)||x===c);
 if(!c){const vis=L.filter(PASSA[fLog]);
  return por(v,el('h1',{},'Lógica do jogo'),el('p',{class:'peq'},'A leitura em português é gerada só da estrutura: se ela disser algo diferente da carta ou do manual, há erro. Cada pessoa dá a sua resposta.'),
   seletorConj(LG.cartas.filter(noGr).map(conjDe),()=>telaLogica()),seletorGrupo(LG.cartas.filter(x=>noConj({conjunto:conjDe(x)})),()=>telaLogica()),
   filtros([['todas','Todas',L.length],['falta','Faltam para mim',L.filter(falta).length],['cat','Falta concluir no catálogo',L.filter(PASSA.cat).length],['div','Divergências',L.filter(divergeRev).length]],fLog,k=>{fLog=k;telaLogica()}),
   vis.length?null:el('p',{class:'peq'},'Nada aqui com esses filtros.'),
   vis.map(c=>{const rs=revisoes(c).filter(r=>r.vale&&r.status!=='pendente'),d=duvidasDe(c.key).length;return el('button',{class:'linha',onclick(){location.hash='#/logica/'+c.key}},fotos(c,'p')[0]||el('span'),el('span',{},el('b',{},c.name),
     el('span',{class:'peq'},rs.length?rs.map((r,n)=>[n?' · ':'',nomeP(r.por)+': ',el('span',{class:r.status},ST[r.status])]):'ninguém revisou',d?` · ${d} dúvida${d>1?'s':''}`:'')),divergeRev(c)?el('span',{class:'peq errada'},'divergem'):falta(c)?el('span',{class:'peq'},'falta você'):el('span'))}))}
 const i=L.indexOf(c),r=revisao(c),x=c.estrutura;
 const prox=()=>{const q=[...L.slice(i+1),...L.slice(0,i)].find(fLog==='cat'?PASSA.cat:falta);location.hash='#/logica'+(q?'/'+q.key:'')};
 const guardar=s=>gravar('rev:'+c.key,{hash:c.hash,status:s,comentario:com.value.trim()});
 const com=el('textarea',{id:'com',rows:3,value:r.comentario,placeholder:'Ex.: o +1 não vale para bloqueio','aria-label':'Comentário',onchange(){guardar(revisao(c).status)}});
 por(v,el('a',{href:'#/logica'},'‹ Lista'),el('div',{class:'dois'},el('div',{class:'fotos'+(c.paginas?.length>1&&!pecaDe(c)?' faixa':'')},c.hex?hexTile(c):null,fotos(c)),el('div',{},el('h1',{},c.name),
   el('div',{class:'peq '+r.status},`${i+1} de ${L.length} · sua resposta: ${ST[r.status]}${r.mudou?' · a estrutura mudou desde a sua revisão':''}`),
   revisoes(c).length?el('section',{},el('h2',{},'Respostas'+(divergeRev(c)?' (divergem)':'')),revisoes(c).map(r=>el('div',{class:'resp'},el('b',{},nomeP(r.por)+': '),el('span',{class:r.status},ST[r.status]),el('span',{class:'peq'},` · ${dataP(r.ts)}${r.vale?'':' · sobre uma versão anterior'}`),r.comentario?el('div',{},r.comentario):null))):null,
   el('dl',{},c.ficha.map(([a,b])=>[el('dt',{},a),el('dd',{},String(b))])),
   atributos(pecaDe(c)),
   (c.tabelas||[]).map(tabela),
   c.modos.map((m,n)=>!m.texto?el('section',{},el('h2',{},m.titulo),el('ul',{},m.frases.map(f=>el('li',{},f)))):el('section',{},el('h2',{},m.titulo),el('h3',{},'Texto da carta'),el('blockquote',{lang:'en'},m.texto),el('h3',{},'Tradução'+autorTrad(c,n)),el('blockquote',{},traducao(c,n)),el('h3',{},'O que o programa entendeu'),el('ul',{},m.frases.map(f=>el('li',{},f))))),
   duvidasDe(c.key).length?el('section',{},el('h2',{},'Dúvidas daqui'),duvidasDe(c.key).map(cartaoDuvida)):null,
   x.rules.length?el('section',{},el('h2',{},'Regras do manual que valem aqui'),el('ul',{},x.rules.map(r=>el('li',{},r.rule,el('div',{class:'peq'},r.source))))):null,
   c.resolvido?el('details',{},el('summary',{},'Todos os valores de cada partida'),c.resolvido.map(r=>el('section',{},el('p',{},r.partida),el('dl',{},r.valores.map(([a,b])=>[el('dt',{},a),el('dd',{},b)]))))):null,
   c.grupo!=='Cartas'&&!c.etiquetas.length?null:el('section',{},el('h2',{},'Filtros que sairiam daqui'),el('div',{class:'peq'},c.etiquetas.map(([p,v,m])=>p+(v?' '+v:'')+(m?` (${m==='basic'?'básico':'forte'})`:'')).join(' · ')||'nenhum')),
   el('details',{},el('summary',{},'Ver a estrutura gravada'),el('pre',{},JSON.stringify(x.kind?x:x.always?{modes:x.modes,always:x.always}:x.modes,null,1))),
   el('button',{style:'width:100%',onclick:()=>novaDuvida(c.key)},'+ Registrar uma dúvida sobre isto'),
   el('section',{},el('h2',{},'Seu comentário'),com,estado()))),
  el('div',{class:'rodape'},el('button',{onclick(){if(!com.value.trim()){com.focus();return aviso('Escreva o que está errado',1)}guardar('errada');prox()}},'Tem erro'),el('button',{class:'pri cresce',onclick(){guardar('certa');concluirNoCatalogo(c);prox()}},'Está certa')))}

/* ---------- dúvidas ---------- */
const traducao=(c,n)=>ler(`trad:${c.key}:${n}`)??c.modos[n].texto_pt;
const autorTrad=(c,n)=>{const d=docs.get(`trad:${c.key}:${n}`);return d?` (editada por ${nomeP(d.por)})`:''};
// Pergunta, motivo e decisão são comuns; a resposta e as notas são de cada pessoa.
function duvidas(){const l=LG.duvidas.map(d=>({id:d.id,pergunta:d.pergunta,opcoes:d.opcoes,sugerida:d.opcoes[d.adotada],motivo:d.motivo,cartas:LG.cartas.filter(c=>c.estrutura.doubts.includes(d.id)).map(c=>c.key),...(ler('duvida:'+d.id)||{})}));
 for(const[k,d]of docs)if(k.startsWith('duvida:u-')&&d.v)l.push({id:k.slice(7),opcoes:[],sugerida:'',...d.v});
 for(const d of l){const m=new Map(todos('duvida:'+d.id).filter(x=>x.v?.adotada).map(x=>[x.por,{por:x.por,ts:x.ts,adotada:x.v.adotada,notas:x.v.notas||''}]));
  for(const x of todos('resp:'+d.id))m.set(x.por,{por:x.por,ts:x.ts,...x.v});
  d.resp=[...m.values()].filter(x=>x.adotada||x.notas).sort((a,b)=>a.por.localeCompare(b.por));d.minhaResp=m.get(S.login)||{adotada:'',notas:''};
  const u=[...new Set(d.resp.map(x=>x.adotada).filter(Boolean))];d.diverge=!d.decisao&&u.length>1;d.vale=d.decisao?.texto||(u.length===1?u[0]:d.sugerida)}
 return l}
const duvidasDe=k=>duvidas().filter(d=>d.cartas.includes(k));
const nomeCarta=k=>LG.cartas.find(c=>c.key===k)?.name||k;
const cartaoDuvida=d=>el('button',{class:'linha',onclick(){location.hash='#/duvidas/'+d.id}},el('span',{class:'cresce'},el('b',{},d.pergunta),
  el('span',{class:'peq',style:'display:block'},d.resp.some(r=>r.adotada)?d.resp.filter(r=>r.adotada).map(r=>nomeP(r.por)+': '+r.adotada).join(' · '):'ninguém respondeu'),
  el('span',{class:'peq',style:'display:block'},(d.vale?'Valendo: '+d.vale:'Sem leitura definida')+' · '+d.cartas.map(nomeCarta).join(', '))),el('span',{class:'peq '+(d.decisao?'certa':d.diverge?'errada':'')},d.decisao?'decidida':d.diverge?'divergem':d.minhaResp.adotada?'em aberto':'falta você'));
const mudarDuvida=(id,m)=>{const k='duvida:'+id,{adotada,notas,decidida,...a}=ler(k)||{};gravar(k,{...a,...m})};
const responder=(id,m)=>{const{adotada='',notas=''}=duvidas().find(d=>d.id===id).minhaResp;gravar('resp:'+id,{adotada,notas,...m})};
function novaDuvida(k){pedir('Nova dúvida',[['pergunta','Qual é a dúvida?'],['adotada','Como você acha que deve ser? (opcional)',{opcional:1}]],r=>{const id='u-'+Date.now().toString(36)+'-'+S.login;gravar('duvida:'+id,{pergunta:r.pergunta,motivo:'',autor:S.login,cartas:[k]});if(r.adotada)responder(id,{adotada:r.adotada});location.hash='#/duvidas/'+id})}
const conjDuv=d=>d.cartas.map(k=>conjDe(LG.cartas.find(c=>c.key===k)||{}));
function telaDuvidas(id){const v=$('#vSec'),tds=duvidas(),d=tds.find(x=>x.id===id),ds=tds.filter(x=>!cj||!x.cartas.length||conjDuv(x).some(c=>(c||SEM)===cj));
 if(!d){const falta=x=>!x.decisao&&!x.minhaResp.adotada,vis=ds.filter(x=>fDuv==='falta'?falta(x):fDuv==='div'?x.diverge:true);
  return por(v,el('h1',{},'Dúvidas de regra'),el('p',{class:'peq'},'Cada pessoa responde a sua. Vale a decisão final; sem ela, a resposta em comum; se ninguém respondeu ou houver divergência, a sugestão inicial.'),
   seletorConj(tds.map(x=>x.cartas.length?conjDuv(x):CONJ),()=>telaDuvidas()),
   filtros([['todas','Todas',ds.length],['falta','Faltam para mim',ds.filter(falta).length],['div','Divergências',ds.filter(x=>x.diverge).length]],fDuv,k=>{fDuv=k;telaDuvidas()}),
   vis.length?null:el('p',{class:'peq'},'Nenhuma dúvida aqui.'),[...vis].sort((a,b)=>!!a.decisao-!!b.decisao).map(cartaoDuvida))}
 const eu={...d.minhaResp},ops=d.opcoes,quadro=el('div'),adot=el('div'),fim=el('div');
 const area=(k,r,val,f,n=3)=>[el('label',{class:'c',for:'u_'+k},r),el('textarea',{id:'u_'+k,rows:n,value:val||'',oninput(){f(this.value)}})];
 const pinta=()=>{const x=duvidas().find(y=>y.id===id);
  por(adot,ops.map(o=>el('button',{class:'op'+(eu.adotada===o?' on':''),'aria-pressed':eu.adotada===o,onclick(){eu.adotada=o;$('#u_adotada').value=o;responder(id,{adotada:o});pinta()}},o+(o===d.sugerida?' (sugestão inicial)':''))));
  por(quadro,x.decisao?el('p',{class:'certa'},`Decidida por ${nomeP(x.decisao.por)}: ${x.decisao.texto}`):null,x.diverge?el('p',{class:'errada'},'As respostas divergem.'):null,
   x.resp.length?x.resp.map(r=>el('div',{class:'resp'},el('b',{},nomeP(r.por)+': '),r.adotada||'sem resposta',el('span',{class:'peq'},' · '+dataP(r.ts)),r.notas?el('div',{class:'peq'},r.notas):null)):el('p',{class:'peq'},'Ninguém respondeu ainda.'));
  por(fim,x.decisao?el('button',{style:'width:100%;margin-top:14px',onclick(){mudarDuvida(id,{decisao:null});pinta()}},'Reabrir dúvida'):el('button',{class:'pri',style:'width:100%;margin-top:14px',disabled:!eu.adotada.trim(),onclick(){if(x.diverge&&!confirm('As respostas divergem. Fechar com a sua?'))return;mudarDuvida(id,{decisao:{texto:eu.adotada.trim(),por:S.login}});pinta()}},eu.adotada.trim()?'Fechar com a minha resposta':'Responda para poder fechar'))};
 por(v,el('a',{href:'#/duvidas'},'‹ Dúvidas'),el('h1',{},'Dúvida'),estado(),area('pergunta','Pergunta (comum a todos)',d.pergunta,t=>mudarDuvida(id,{pergunta:t})),area('motivo','Contexto (comum a todos)',d.motivo,t=>mudarDuvida(id,{motivo:t})),
  el('section',{},el('h2',{},'Respostas de todos'),quadro),
  el('section',{},el('h2',{},'Sua resposta'),adot,area('adotada',ops.length?'Ou escreva outra':'Como deve ser',eu.adotada,t=>{eu.adotada=t;responder(id,{adotada:t.trim()});pinta()},2),area('notas','Suas notas',eu.notas,t=>{eu.notas=t;responder(id,{notas:t});pinta()}),fim),
  d.autor===S.login?el('button',{style:'width:100%;margin-top:8px',onclick(){if(confirm('Excluir esta dúvida e as respostas de todos?')){gravar('duvida:'+d.id,null);location.hash='#/duvidas'}}},'Excluir dúvida'):null,
  ...d.cartas.map(k=>LG.cartas.find(c=>c.key===k)).filter(Boolean).map(c=>el('section',{},el('div',{class:'cab'},fotos(c,'p')[0]||null,el('div',{},el('h2',{},c.name),el('a',{href:'#/logica/'+c.key},'Ver lógica'))),
   c.modos.map((m,n)=>!m.texto?null:[el('h3',{},m.titulo),el('blockquote',{lang:'en'},m.texto),el('label',{class:'c',for:`t_${c.key}_${n}`},'Tradução (comum a todos)'+autorTrad(c,n)),el('textarea',{id:`t_${c.key}_${n}`,rows:4,value:traducao(c,n),oninput(){gravar(`trad:${c.key}:${n}`,this.value)}})]))));pinta()}

/* ---------- exportar, entrar ---------- */
function baixar(f){const it=D.itens.filter(i=>i.status!=='ignorado');let t;
 if(f==='json')t=JSON.stringify({pecas:it.map(({_visto,_orig,_quem,...i})=>({...i,editado_por:_quem.map(q=>q[0])})),duvidas:duvidas(),revisoes:Object.fromEntries(LG.cartas.map(c=>[c.key,revisoes(c)]))},null,1);
 else{const q=s=>/[;"\n\r]/.test(s=String(s??''))?'"'+s.replace(/"/g,'""')+'"':s,cs=['id','caminho','x','y','w','h','linha','coluna','nome','nome_pt','tipo','conjunto','lado','status','notas'];
  t='\ufeff'+[[...cs,'grupo','palavra_chave','valor','modo'],...it.flatMap(i=>(i.tags.length?i.tags:[['','','','']]).map(g=>[...cs.map(c=>i[c]),...g]))].map(l=>l.map(q).join(';')).join('\r\n')}
 const u=URL.createObjectURL(new Blob([t])),a=el('a',{href:u,download:'catalogo.'+f});a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
$('#menu').onclick=()=>{const d=$('#dlg'),b=(t,f)=>el('button',{style:'width:100%;margin-top:8px;text-align:left',onclick(){d.close();f()}},t);
 por(d,el('h2',{},'Conectado como '+S.login),estado(),b('Atualizar dados',async()=>{await enviar();iniciar()}),el('div',{class:'peq',style:'margin-top:8px'},'Já editaram: '+[...new Set([S.login,...pessoas.keys()])].map(nomeP).join(', ')),b('Baixar em CSV',()=>baixar('csv')),b('Baixar em JSON',()=>baixar('json')),Conta.admin()?el('button',{style:'width:100%;margin-top:8px;text-align:left',onclick:()=>Conta.painel()},'Pessoas'):null,b('Sair',async()=>{await enviar();if(Object.keys(pend).length&&!confirm('Há edições ainda não enviadas. Elas ficam guardadas neste aparelho até você entrar de novo. Sair?'))return;sair()}),el('div',{class:'lin'},el('button',{class:'cresce',onclick:()=>d.close()},'Fechar')));d.showModal()};
async function iniciar(){$('#carga').hidden=false;$('#carga').textContent='Carregando…';
 try{await carregar();$('#carga').hidden=true;$('nav').hidden=false;rota();marcaPedidos()}
 catch(e){$('#carga').replaceChildren(el('p',{},e.cod===undefined?'Erro ao abrir: '+e.message:e.message),el('button',{onclick:iniciar},'Tentar de novo'),' ',el('button',{onclick:sair},'Sair'))}}
Conta.abre(iniciar);addEventListener('mk_pedidos',()=>marcaPedidos());
async function marcaPedidos(){const c=await Conta.convite();$('#menu').textContent=c?.classList.contains('pri')?'⋯ ●':'⋯'}
