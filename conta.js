// Conta de cada pessoa (Firebase Authentication e Firestore, pela API REST, sem biblioteca).
// Quem cria a conta já entra; quem administra pode bloquear.
// Nada aqui é segredo: a chave da API só identifica o projeto, e quem manda são as regras no servidor.
/* global S:writable, falha, normLogin, sair */
'use strict';
const CONTA={projeto:'cavaleiro-mago',chave:'AIzaSyDJPmP7fQ1RZ06CTLZDGrHUGMoggO32bT4',admin:'XkC7Vhq5EZhRSkB5ApEe3JnlhF73',repo:'raavier/mk_catalogo_dados'};
const Conta=(()=>{
 const GUARDA='mk_conta',tx=s=>(globalThis.traduz||(x=>x))(s),$=s=>document.querySelector(s);
 const cria=(t,p,...f)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(p||{}))if(k.startsWith('on'))e[k]=v;else if(v!==undefined&&v!==false)e.setAttribute(k,v===true?'':v);e.append(...f.flat(9).filter(x=>x!=null));return e};
 let sess=null,id=null,vence=0,perfil=null,tela='entrar',nota='',depois=()=>{},visto=0;
 try{sess=JSON.parse(localStorage.getItem(GUARDA)||'null')}catch{}
 localStorage.removeItem('mk_sessao'); // login antigo, que guardava a chave dos dados no aparelho

 const ERROS={EMAIL_EXISTS:()=>tx('Já existe uma conta com este e-mail. Use "Entrar".'),INVALID_LOGIN_CREDENTIALS:()=>tx('E-mail ou senha incorretos'),INVALID_PASSWORD:()=>tx('E-mail ou senha incorretos'),EMAIL_NOT_FOUND:()=>tx('E-mail ou senha incorretos'),INVALID_EMAIL:()=>tx('Este e-mail não é válido.'),WEAK_PASSWORD:()=>tx('A senha precisa ter pelo menos 6 caracteres.'),TOO_MANY_ATTEMPTS_TRY_LATER:()=>tx('Muitas tentativas. Espere alguns minutos.'),USER_DISABLED:()=>tx('Esta conta foi desativada.')};
 const FIM=['TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_GRANT_TYPE','MISSING_REFRESH_TOKEN'];
 async function pede(url,op){let r;try{r=await fetch(url,{cache:'no-store',...op})}catch{throw falha(tx('Sem conexão'),0)}
  const d=await r.json().catch(()=>({}));if(r.ok)return d;const m=String(d.error?.message||''),c=m.split(' ')[0];
  const s=d.error?.status,cod=['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED'].includes(s)?409:r.status;throw Object.assign(falha(ERROS[c]?.()||(cod===429?tx('O limite grátis de hoje acabou. Tente de novo amanhã.'):tx('O servidor respondeu com erro. Tente de novo.')+' ('+r.status+')'),cod),{motivo:c})}
 const auth=(rota,corpo)=>pede(`https://identitytoolkit.googleapis.com/v1/accounts:${rota}?key=${CONTA.chave}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)});
 function abreSessao(d){sess={uid:d.localId,renova:d.refreshToken};id=d.idToken;vence=Date.now()+(+d.expiresIn-120)*1000;localStorage.setItem(GUARDA,JSON.stringify(sess))}
 function esquece(){sess=null;id=null;perfil=null;S=null;localStorage.removeItem(GUARDA)}
 async function token(){if(id&&Date.now()<vence)return id;
  try{const d=await pede(`https://securetoken.googleapis.com/v1/token?key=${CONTA.chave}`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:sess.renova})});
   id=d.id_token;vence=Date.now()+(+d.expires_in-120)*1000;sess.renova=d.refresh_token;localStorage.setItem(GUARDA,JSON.stringify(sess));return id}
  catch(e){if(FIM.includes(e.motivo)){esquece();throw falha(tx('Entre de novo com o seu e-mail e a sua senha.'),'fora')}throw e}}

 // Firestore: textos, números inteiros e listas deles.
 const raiz=`projects/${CONTA.projeto}/databases/(default)/documents`,nomeDoc=c=>`${raiz}/${c}`;
 const valor=v=>Array.isArray(v)?{arrayValue:{values:v.map(valor)}}:typeof v==='number'?{integerValue:String(Math.round(v))}:{stringValue:v},volta=v=>v.arrayValue?(v.arrayValue.values||[]).map(volta):'integerValue'in v?+v.integerValue:v.stringValue;
 const campos=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,valor(v)])),solta=d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,volta(v)]));
 const fs=async(rota,metodo='GET',corpo)=>pede('https://firestore.googleapis.com/v1/'+raiz+rota,{method:metodo,headers:{Authorization:'Bearer '+await token(),...(corpo?{'Content-Type':'application/json'}:{})},body:corpo&&JSON.stringify(corpo)});
 const doc=c=>fs('/'+c).then(solta,e=>{if(e.cod===404)return null;throw e});
 const commit=writes=>fs(':commit','POST',{writes});
 const lido=x=>({id:x.name.split('/').pop(),quando:x.createTime,versao:x.updateTime,...solta(x)});
 /** Todos os documentos de uma coleção; `so` traz só estes campos. */
 async function colecao(c,so){const l=[];let p='';do{const d=await fs(`/${c}?pageSize=300`+(so||[]).map(x=>'&mask.fieldPaths='+x).join('')+(p&&'&pageToken='+encodeURIComponent(p)));for(const x of d.documents||[])l.push(lido(x));p=d.nextPageToken||''}while(p);return l}
 const leDoc=c=>fs('/'+c).then(lido,e=>{if(e.cod===404)return null;throw e});
 /** Documentos em que `campo` é igual a `v` (ou, com `lista`, em que a lista `campo` tem `v`). */
 const consulta=async(c,campo,v,lista,max,so)=>(await fs(':runQuery','POST',{structuredQuery:{...(so?{select:{fields:so.map(fieldPath=>({fieldPath}))}}:{}),from:[{collectionId:c}],where:{fieldFilter:{field:{fieldPath:campo},op:lista?'ARRAY_CONTAINS':'EQUAL',value:valor(v)}},...(max?{limit:max}:{})}})).filter(x=>x.document).map(x=>lido(x.document));
 /** Grava e devolve a versão nova. `versao` = a que foi lida (null = ainda não existe); se mudou no meio, dá erro 409. */
 const gravaDoc=async(c,o,versao)=>(await commit([{update:{name:nomeDoc(c),fields:campos(o)},currentDocument:versao?{updateTime:versao}:{exists:false}}])).writeResults[0].updateTime;
 // Estatísticas: uma ficha por partida, montada em jogo/placar.js.
 const estatisticas=()=>colecao('estatisticas'),guardaEstatistica=(partida,o)=>commit([{update:{name:nomeDoc('estatisticas/'+partida),fields:campos(o)}}]);
 const admin=()=>!!sess&&sess.uid===CONTA.admin,edita=()=>admin()||perfil?.papel==='edita';

 /** Lê o cadastro e, se a pessoa pode jogar, a chave dos dados. Devolve a tela que cabe a ela, ou 'dentro'. */
 async function confere(){if(!sess)return'entrar';
  perfil=await doc('pessoas/'+sess.uid);visto=Date.now();if(!perfil)return'apelido';
  if(perfil.estado!=='aprovado'){S=null;await Promise.all(['mk_img','mk_dados'].map(x=>caches.delete(x))).catch(()=>{});return'recusado'}
  const g=await doc('segredos/github');if(!g)return'semchave';S={login:perfil.apelido,repo:g.repo,token:g.token};return'dentro'}
 /** A chave foi trocada com o app aberto? Busca a nova. Devolve true se mudou. */
 async function renovaChave(){const velha=S?.token;try{return await confere()==='dentro'&&S.token!==velha}catch{return false}}

 /** Conta o uso em acessos/<uid>: uma visita nova depois de meia hora. Só quem administra vê, e uma falha aqui não atrapalha ninguém. */
 let digitou=false,contou=0;
 async function registra(){const agora=Date.now(),login=digitou;if(!sess||!login&&agora-contou<18e5)return;digitou=false;contou=agora;
  try{const c='acessos/'+sess.uid,a=await leDoc(c),dia=new Date().toLocaleDateString('sv'),nova=!a||agora-a.ts>=18e5;if(!nova&&!login)return;
   await gravaDoc(c,{ts:agora,dia,visitas:(a?.visitas||0)+(nova?1:0),dias:(a?.dias||0)+(a?.dia===dia?0:1),logins:(a?.logins||0)+(login?1:0),login:login?agora:a?.login||0},a?.versao??null)}catch{}}
 async function segue(){let r;
  try{r=await confere()}catch(e){if(e.cod==='fora'){tela='entrar';nota=e.message}else{tela='erro';nota=e.message}return pinta()}
  if(r==='dentro'){registra();nota='';$('#vLogin').hidden=true;$('#conta').replaceChildren();return depois()}
  if(tela!==r)nota='';tela=r;pinta()}
 const APELIDO=/^[a-z0-9_-]{2,20}$/;
 async function pedeAcesso(ap){ap=normLogin(ap);if(!APELIDO.test(ap))throw falha(tx('Apelido: de 2 a 20 letras sem acento, números, - ou _.'));
  const usado=()=>falha(tx('Este apelido já está em uso. Escolha outro.'));if(await doc('apelidos/'+ap))throw usado();
  const email=(await auth('lookup',{idToken:await token()})).users[0].email,novo=(c,o)=>({update:{name:nomeDoc(c),fields:campos(o)},currentDocument:{exists:false}});
  try{await commit([novo('pessoas/'+sess.uid,{apelido:ap,email,estado:'aprovado'}),novo('apelidos/'+ap,{uid:sess.uid})])}catch(e){if([403,409].includes(e.cod))throw usado();throw e}}

 // ---------- telas ----------
 const entrada=(k,rot,p)=>[cria('label',{class:'c',for:'c_'+k},rot),cria('input',{id:'c_'+k,required:true,autocapitalize:'none',spellcheck:'false',...p})],v=k=>$('#c_'+k).value;
 const campoEmail=()=>entrada('email',tx('E-mail'),{type:'email',autocomplete:'username'}),campoSenha=novo=>entrada('senha',tx('Senha'),{type:'password',autocomplete:novo?'new-password':'current-password',minlength:novo?6:undefined}),campoApelido=()=>[...entrada('apelido',tx('Apelido'),{autocomplete:'nickname',maxlength:20}),cria('p',{class:'dica',style:'margin-top:5px'},tx('É o nome que os outros veem nas partidas.'))];
 const troca=(para,rot)=>cria('button',{type:'button',class:'op',onclick(){tela=para;nota='';pinta()}},rot),bSair=()=>cria('button',{type:'button',class:'op',onclick:()=>sair()},tx('Sair desta conta'));
 function form(titulo,texto,itens,botao,faz,...fim){
  const m=cria('p',{class:'errada',role:'alert'},nota),b=cria('button',{class:'pri op',style:'text-align:center;margin-top:16px'},botao);
  return cria('form',{async onsubmit(e){e.preventDefault();b.disabled=true;m.textContent='';nota='';try{await faz(m)}catch(x){m.className='errada';m.textContent=x.message}finally{b.disabled=false}}},cria('h1',{},titulo),texto?cria('p',{class:'peq'},texto):null,itens,b,m,fim)}
 const TELAS={
  entrar:()=>form(tx('Entrar'),null,[campoEmail(),campoSenha()],tx('Entrar'),async()=>{abreSessao(await auth('signInWithPassword',{email:v('email').trim(),password:v('senha'),returnSecureToken:true}));digitou=true;await segue()},troca('criar',tx('Criar conta')),troca('esqueci',tx('Esqueci a senha'))),
  criar:()=>form(tx('Criar conta'),null,[campoApelido(),campoEmail(),campoSenha(true)],tx('Criar conta'),async()=>{
   const ap=normLogin(v('apelido'));if(!APELIDO.test(ap))throw falha(tx('Apelido: de 2 a 20 letras sem acento, números, - ou _.'));
   abreSessao(await auth('signUp',{email:v('email').trim(),password:v('senha'),returnSecureToken:true}));digitou=true;
   try{await pedeAcesso(ap)}catch(e){tela='apelido';nota=e.message;return pinta()}await segue()},troca('entrar',tx('Já tenho conta'))),
  esqueci:()=>form(tx('Esqueci a senha'),tx('Você recebe um e-mail com um link para criar outra senha.'),[campoEmail()],tx('Enviar'),async m=>{
   try{await auth('sendOobCode',{requestType:'PASSWORD_RESET',email:v('email').trim()})}catch(e){if(e.motivo!=='EMAIL_NOT_FOUND')throw e}
   m.className='certa';m.textContent=tx('Se houver uma conta com este e-mail, o link chega em alguns minutos. Olhe também o spam.')},troca('entrar',tx('Voltar'))),
  apelido:()=>form(tx('Escolha o seu apelido'),null,[campoApelido()],tx('Entrar'),async()=>{await pedeAcesso(v('apelido'));await segue()},bSair()),
  recusado:()=>form(tx('Sem acesso'),tx('Esta conta não tem acesso. Se for engano, fale com quem administra.'),[],tx('Verificar agora'),segue,bSair()),
  semchave:()=>admin()?cria('div',{},cria('h1',{},tx('Falta a chave dos dados')),formChave(async()=>{if(await confere()==='dentro')await importa();await segue()}),bSair()):form(tx('Quase pronto'),tx('Quem administra ainda está terminando a configuração.'),[],tx('Verificar agora'),segue,bSair()),
  erro:()=>form(tx('Não consegui entrar'),null,[],tx('Tentar de novo'),segue,bSair())};
 function pinta(){const c=$('#carga');if(c)c.hidden=true;$('#vLogin').hidden=false;$('#conta').replaceChildren(TELAS[tela]());}

 // ---------- quem administra ----------
 function formChave(fim){return form('',tx('Chave "fine-grained" do GitHub, só para o repositório dos dados, com a permissão Contents: Read-only.'),[entrada('chave',tx('Chave do GitHub'),{type:'password',autocomplete:'off'})],tx('Guardar a chave'),async()=>{
  const k=v('chave').trim();if(!/^github_pat_\w{40,}$/.test(k))throw falha(tx('Use uma chave "fine-grained", que começa com github_pat_. O outro tipo daria acesso a todos os seus repositórios.'));
  let r;try{r=await fetch(`https://api.github.com/repos/${CONTA.repo}/contents/pecas.json`,{method:'HEAD',cache:'no-store',headers:{Authorization:'Bearer '+k}})}catch{throw falha(tx('Sem conexão'))}
  if(!r.ok)throw falha(tx('Esta chave não consegue ler o repositório dos dados.')+' ('+r.status+')');
  const w=await fetch(`https://api.github.com/repos/${CONTA.repo}/git/blobs`,{method:'POST',headers:{Authorization:'Bearer '+k},body:'{"content":""}'}).catch(()=>null);if(!w||w.ok)throw falha(w?tx('Esta chave também grava. Crie uma só de leitura (Contents: Read-only), porque todos os jogadores a recebem.'):tx('Sem conexão'));
  await commit([{update:{name:nomeDoc('segredos/github'),fields:campos({repo:CONTA.repo,token:k})}}]);await fim()})}
 async function lista(){const l=(await colecao('pessoas')).map(x=>({uid:x.id,...x}));
  return l.sort((a,b)=>a.quando<b.quando?-1:1)}
 const muda=(x,o)=>commit([{update:{name:nomeDoc('pessoas/'+x.uid),fields:campos(o)},updateMask:{fieldPaths:Object.keys(o)},currentDocument:{exists:true}}]);
 const partidaDoc=d=>({logins:d.jogadores.map(j=>j.login),ativos:['aberta','jogando'].includes(d.estado)?d.jogadores.map(j=>j.login):[],estado:d.estado,ts:d.ts,json:JSON.stringify(d)});
 /** Copia do repositório o que ainda não está aqui. Nunca escreve por cima. Devolve quantos vieram. */
 async function importa(){let n=0;const pega=async(pasta,monta)=>{let l;try{l=await gh('/contents/'+pasta)}catch(e){if(e.cod===404)return;throw e}
  for(const f of l.filter(f=>f.name.endsWith('.json'))){const o=await lerJson(pasta+'/'+f.name);try{await gravaDoc(pasta+'/'+f.name.slice(0,-5),monta(o),null);n++}catch(e){if(e.cod!==409)throw e}}};
  await pega('partidas',partidaDoc);await pega('edicoes',o=>({json:JSON.stringify(o),ts:Math.max(0,...Object.values(o).map(d=>d.ts))}));return n}
 async function copia(){const ler=async c=>Object.fromEntries((await colecao(c)).map(x=>[x.id,x.json?JSON.parse(x.json):x])),a=cria('a',{download:`mage-knight-${new Date().toISOString().slice(0,10)}.json`});
  a.href=URL.createObjectURL(new Blob([JSON.stringify({partidas:await ler('partidas'),edicoes:await ler('edicoes'),estatisticas:await ler('estatisticas'),desafios:await ler('desafios'),conquistas:await ler('conquistas')})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
 const apaga=x=>commit([{delete:nomeDoc('pessoas/'+x.uid)},{delete:nomeDoc('apelidos/'+x.apelido)},{delete:nomeDoc('acessos/'+x.uid)},{delete:nomeDoc('conquistas/'+x.apelido)}]);
 async function painel(){const d=$('#dlg'),erro=cria('p',{class:'errada',role:'alert'}),fecha=cria('button',{class:'op sai',onclick(){d.close()}},tx('Fechar'));d.classList.remove('largo');
  d.replaceChildren(cria('h2',{},tx('Pessoas')),cria('p',{role:'status'},tx('Carregando…')),fecha);if(!d.open)d.showModal();
  let l,ps,ms,us,R;try{[l,ps,ms,us,R]=await Promise.all([lista(),colecao('partidas',['logins','estado','ts','json']),colecao('bugs',['autor','tipo']),colecao('acessos'),import('./jogo/pessoas.js?v=69').catch(()=>null)])}catch(e){d.replaceChildren(cria('h2',{},tx('Pessoas')),cria('p',{class:'errada'},e.message),fecha);return}
  ps=ps.filter(p=>!p.logins.includes('cavaleiro_bot'));const dia=t=>t?new Date(t).toLocaleDateString():'–',hora=t=>t?new Date(t).toLocaleString([],{dateStyle:'short',timeStyle:'short'}):'–',ROBO='cavaleiro_bot',quem=l.filter(x=>x.uid!==CONTA.admin&&x.apelido!==ROBO),uso=new Map(us.map(u=>[u.id,u]));
  const abre=p=>{try{return JSON.parse(p.json)}catch{return null}},topo=()=>{try{return R&&R.bloco(R.insights({pessoas:quem,usos:uso,partidas:ps.map(p=>({estado:p.estado,ts:p.ts,d:abre(p)})),agora:Date.now()}),globalThis.nomePeca||(x=>x))}catch(e){console.error(e);return null}};
  const usou=n=>quem.filter(x=>uso.get(x.uid)?.ts>Date.now()-n*864e5).length,tabela=(c,ls)=>cria('dl',{class:c},...ls.flatMap(([a,v])=>[cria('dt',{},a),cria('dd',{},String(v))]));
  const fez=x=>{const u=uso.get(x.uid)||{},p=ps.filter(p=>p.logins.includes(x.apelido)),m=ms.filter(m=>m.autor===x.apelido),s=m.filter(m=>m.tipo).length;
   return tabela('uso',[[tx('Entrou em'),dia(x.quando)],[tx('Último uso'),hora(u.ts)],[tx('Vezes que abriu'),u.visitas||0],[tx('Dias em que usou'),u.dias||0],[tx('Logins com senha'),u.logins||0],[tx('Último login'),hora(u.login)],[tx('Partidas'),p.length],[tx('Partidas em andamento'),p.filter(p=>p.estado==='jogando').length],[tx('Última partida'),p.length?hora(Math.max(...p.map(p=>p.ts))):'–'],[tx('Problemas relatados'),m.length-s],[tx('Sugestões e elogios'),s]])};
  const b=(rot,f,pri)=>cria('button',{class:pri?'pri':undefined,async onclick(e){e.target.disabled=true;try{await f();await painel()}catch(x){erro.textContent=x.message;e.target.disabled=false}}},rot);
  const bloco=(t,itens,bs)=>itens.length?[cria('h3',{},t),...itens.map(x=>cria('div',{class:'pessoa'},cria('b',{},x.apelido),cria('div',{class:'peq'},x.email+(x.papel==='edita'?' · '+tx('edita o catálogo'):'')),fez(x),cria('div',{class:'lin',style:'margin-top:6px'},bs(x))))]:[];
  const de=e=>quem.filter(x=>x.estado===e).sort((a,b)=>(uso.get(b.uid)?.ts||0)-(uso.get(a.uid)?.ts||0)||(a.quando<b.quando?1:-1)),libera=x=>b(tx('Desbloquear'),()=>muda(x,{estado:'aprovado'}),true),msg=cria('p',{role:'status'}),guarda=(t,f)=>cria('button',{async onclick(e){e.target.disabled=true;msg.textContent=erro.textContent='';try{msg.textContent=await f()||''}catch(x){erro.textContent=x.message}e.target.disabled=false}},t);
  d.replaceChildren(cria('h2',{},tx('Pessoas')),cria('p',{class:'peq'},tx('Quem cria a conta já pode jogar. Aqui você bloqueia alguém ou deixa a pessoa editar o catálogo.')),
   tabela('uso resumo',[[tx('Contas, fora a sua'),quem.length],[tx('Contas novas em 7 dias'),quem.filter(x=>Date.parse(x.quando)>Date.now()-6048e5).length],[tx('Usaram nas últimas 24 h'),usou(1)],[tx('Usaram em 7 dias'),usou(7)],[tx('Usaram em 30 dias'),usou(30)],[tx('Partidas criadas em 7 dias'),ps.filter(p=>Date.parse(p.quando)>Date.now()-6048e5).length]]),cria('p',{class:'peq'},tx('O uso é contado desde a versão 36. Abrir de novo em menos de meia hora não conta outra vez.')),topo(),
   ...bloco(tx('Com acesso'),de('aprovado'),x=>[b(x.papel==='edita'?tx('Tirar a edição do catálogo'):tx('Deixar editar o catálogo'),()=>muda(x,{papel:x.papel==='edita'?'':'edita'})),b(tx('Bloquear'),()=>muda(x,{estado:'recusado'}))]),
   ...bloco(tx('Sem acesso'),de('recusado'),x=>[libera(x),b(tx('Excluir cadastro'),async()=>{if(confirm(tx('Excluir este cadastro? O apelido fica livre para outra pessoa.')))await apaga(x)})]),
   erro,cria('details',{},cria('summary',{},tx('Cópia de segurança')),cria('p',{class:'peq'},tx('As partidas e as edições ficam no Firebase, que não guarda versões antigas. Baixe uma cópia de vez em quando.')),cria('div',{class:'lin'},guarda(tx('Baixar cópia'),copia),guarda(tx('Trazer do GitHub o que falta'),async()=>tx('Itens copiados')+': '+await importa())),msg),
   cria('details',{},cria('summary',{},tx('Trocar a chave dos dados')),cria('p',{class:'peq'},tx('Ela só lê as imagens e os textos. Se alguém abusar dela, troque aqui e apague a antiga no GitHub.')),formChave(async()=>{await confere();await painel()})),fecha)}
 /** Botão do painel, para quem administra; null para os outros. */
 const botao=()=>admin()?cria('button',{class:'op',id:'bPessoas',onclick:painel},tx('Pessoas')):null;

 // Bloqueado com o app aberto: descobre ao voltar para ele.
 document.addEventListener('visibilitychange',()=>{if(document.hidden||!S||Date.now()-visto<6e5)return;confere().then(r=>{if(r!=='dentro')location.reload();else registra()}).catch(e=>{if(e.cod==='fora')location.reload()})});
 return{abre(f){depois=f;return segue()},pinta:()=>{if(!S&&!$('#vLogin').hidden)pinta()},esquece,renovaChave,painel,botao,admin,edita,estatisticas,guardaEstatistica,colecao,leDoc,consulta,gravaDoc,partidaDoc}})();
