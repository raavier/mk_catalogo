// Conta de cada pessoa (Firebase Authentication e Firestore, pela API REST, sem biblioteca).
// Quem cria a conta fica "pendente". Só depois de aprovado as regras (firestore.rules) deixam ler a chave dos dados.
// Nada aqui é segredo: a chave da API só identifica o projeto, e quem manda são as regras no servidor.
/* global S:writable, falha, normLogin, sair */
'use strict';
const CONTA={projeto:'cavaleiro-mago',chave:'AIzaSyDJPmP7fQ1RZ06CTLZDGrHUGMoggO32bT4',admin:'',repo:'raavier/mk_catalogo_dados'};
const Conta=(()=>{
 const GUARDA='mk_conta',tx=s=>(globalThis.traduz||(x=>x))(s),$=s=>document.querySelector(s);
 const cria=(t,p,...f)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(p||{}))if(k.startsWith('on'))e[k]=v;else if(v!==undefined&&v!==false)e.setAttribute(k,v===true?'':v);e.append(...f.flat(9).filter(x=>x!=null));return e};
 let sess=null,id=null,vence=0,perfil=null,tela='entrar',nota='',depois=()=>{},relogio=null,visto=0,pedidos=0,olhou=0;
 try{sess=JSON.parse(localStorage.getItem(GUARDA)||'null')}catch{}
 localStorage.removeItem('mk_sessao'); // login antigo, que guardava a chave dos dados no aparelho

 const ERROS={EMAIL_EXISTS:()=>tx('Já existe uma conta com este e-mail. Use "Entrar".'),INVALID_LOGIN_CREDENTIALS:()=>tx('E-mail ou senha incorretos'),INVALID_PASSWORD:()=>tx('E-mail ou senha incorretos'),EMAIL_NOT_FOUND:()=>tx('E-mail ou senha incorretos'),INVALID_EMAIL:()=>tx('Este e-mail não é válido.'),WEAK_PASSWORD:()=>tx('A senha precisa ter pelo menos 6 caracteres.'),TOO_MANY_ATTEMPTS_TRY_LATER:()=>tx('Muitas tentativas. Espere alguns minutos.'),USER_DISABLED:()=>tx('Esta conta foi desativada.')};
 const FIM=['TOKEN_EXPIRED','USER_DISABLED','USER_NOT_FOUND','INVALID_REFRESH_TOKEN','INVALID_GRANT_TYPE','MISSING_REFRESH_TOKEN'];
 async function pede(url,op){let r;try{r=await fetch(url,{cache:'no-store',...op})}catch{throw falha(tx('Sem conexão'),0)}
  const d=await r.json().catch(()=>({}));if(r.ok)return d;const m=String(d.error?.message||''),c=m.split(' ')[0];
  throw Object.assign(falha(ERROS[c]?.()||tx('O serviço de login respondeu com erro. Tente de novo.')+' ('+r.status+')',r.status),{motivo:c})}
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
 async function colecao(c){const l=[];let p='';do{const d=await fs(`/${c}?pageSize=300`+(p&&'&pageToken='+encodeURIComponent(p)));for(const x of d.documents||[])l.push({id:x.name.split('/').pop(),quando:x.createTime,...solta(x)});p=d.nextPageToken||''}while(p);return l}
 // Estatísticas: uma ficha por partida, montada em jogo/placar.js.
 const estatisticas=()=>colecao('estatisticas'),guardaEstatistica=(partida,o)=>commit([{update:{name:nomeDoc('estatisticas/'+partida),fields:campos(o)}}]);
 const admin=()=>!!sess&&sess.uid===CONTA.admin;

 /** Lê o cadastro e, se a pessoa pode jogar, a chave dos dados. Devolve a tela que cabe a ela, ou 'dentro'. */
 async function confere(){if(!sess)return'entrar';
  perfil=await doc('pessoas/'+sess.uid);visto=Date.now();if(!perfil)return'apelido';
  if(!admin()&&perfil.estado!=='aprovado'){S=null;if(perfil.estado==='recusado')await caches.delete('mk_img').catch(()=>{});return perfil.estado==='recusado'?'recusado':'pendente'}
  const g=await doc('segredos/github');if(!g)return'semchave';S={login:perfil.apelido,repo:g.repo,token:g.token};return'dentro'}
 /** A chave foi trocada com o app aberto? Busca a nova. Devolve true se mudou. */
 async function renovaChave(){const velha=S?.token;try{return await confere()==='dentro'&&S.token!==velha}catch{return false}}

 async function segue(){clearTimeout(relogio);let r;
  try{r=await confere()}catch(e){if(e.cod==='fora'){tela='entrar';nota=e.message}else{tela='erro';nota=e.message}return pinta()}
  if(r==='dentro'){nota='';$('#vLogin').hidden=true;$('#conta').replaceChildren();return depois()}
  if(tela!==r)nota='';tela=r;pinta()}
 const APELIDO=/^[a-z0-9_-]{2,20}$/;
 async function pedeAcesso(ap){ap=normLogin(ap);if(!APELIDO.test(ap))throw falha(tx('Apelido: de 2 a 20 letras sem acento, números, - ou _.'));
  const usado=()=>falha(tx('Este apelido já está em uso. Escolha outro.'));if(await doc('apelidos/'+ap))throw usado();
  const email=(await auth('lookup',{idToken:await token()})).users[0].email,novo=(c,o)=>({update:{name:nomeDoc(c),fields:campos(o)},currentDocument:{exists:false}});
  try{await commit([novo('pessoas/'+sess.uid,{apelido:ap,email,estado:'pendente'}),novo('apelidos/'+ap,{uid:sess.uid})])}catch(e){if([403,409].includes(e.cod))throw usado();throw e}}

 // ---------- telas ----------
 const entrada=(k,rot,p)=>[cria('label',{class:'c',for:'c_'+k},rot),cria('input',{id:'c_'+k,required:true,autocapitalize:'none',spellcheck:'false',...p})],v=k=>$('#c_'+k).value;
 const campoEmail=()=>entrada('email',tx('E-mail'),{type:'email',autocomplete:'username'}),campoSenha=novo=>entrada('senha',tx('Senha'),{type:'password',autocomplete:novo?'new-password':'current-password',minlength:novo?6:undefined}),campoApelido=()=>[...entrada('apelido',tx('Apelido'),{autocomplete:'nickname',maxlength:20}),cria('p',{class:'dica',style:'margin-top:5px'},tx('É o nome que os outros veem nas partidas.'))];
 const troca=(para,rot)=>cria('button',{type:'button',class:'op',onclick(){tela=para;nota='';pinta()}},rot),bSair=()=>cria('button',{type:'button',class:'op',onclick:()=>sair()},tx('Sair desta conta'));
 function form(titulo,texto,itens,botao,faz,...fim){
  const m=cria('p',{class:'errada',role:'alert'},nota),b=cria('button',{class:'pri op',style:'text-align:center;margin-top:16px'},botao);
  return cria('form',{async onsubmit(e){e.preventDefault();b.disabled=true;m.textContent='';nota='';try{await faz(m)}catch(x){m.className='errada';m.textContent=x.message}finally{b.disabled=false}}},cria('h1',{},titulo),texto?cria('p',{class:'peq'},texto):null,itens,b,m,fim)}
 const TELAS={
  entrar:()=>form(tx('Entrar'),null,[campoEmail(),campoSenha()],tx('Entrar'),async()=>{abreSessao(await auth('signInWithPassword',{email:v('email').trim(),password:v('senha'),returnSecureToken:true}));await segue()},troca('criar',tx('Criar conta')),troca('esqueci',tx('Esqueci a senha'))),
  criar:()=>form(tx('Criar conta'),tx('Depois de criar, é preciso esperar a aprovação de quem administra.'),[campoApelido(),campoEmail(),campoSenha(true)],tx('Criar conta'),async()=>{
   const ap=normLogin(v('apelido'));if(!APELIDO.test(ap))throw falha(tx('Apelido: de 2 a 20 letras sem acento, números, - ou _.'));
   abreSessao(await auth('signUp',{email:v('email').trim(),password:v('senha'),returnSecureToken:true}));
   try{await pedeAcesso(ap)}catch(e){tela='apelido';nota=e.message;return pinta()}await segue()},troca('entrar',tx('Já tenho conta'))),
  esqueci:()=>form(tx('Esqueci a senha'),tx('Você recebe um e-mail com um link para criar outra senha.'),[campoEmail()],tx('Enviar'),async m=>{
   try{await auth('sendOobCode',{requestType:'PASSWORD_RESET',email:v('email').trim()})}catch(e){if(e.motivo!=='EMAIL_NOT_FOUND')throw e}
   m.className='certa';m.textContent=tx('Se houver uma conta com este e-mail, o link chega em alguns minutos. Olhe também o spam.')},troca('entrar',tx('Voltar'))),
  apelido:()=>form(tx('Escolha o seu apelido'),null,[campoApelido()],tx('Pedir acesso'),async()=>{await pedeAcesso(v('apelido'));await segue()},bSair()),
  pendente:()=>form(tx('Aguardando aprovação'),tx('Seu pedido foi enviado. Assim que for aprovado, o jogo abre aqui sozinho.'),[cria('p',{},tx('Apelido')+': '+perfil.apelido)],tx('Verificar agora'),segue,bSair()),
  recusado:()=>form(tx('Sem acesso'),tx('Esta conta não tem acesso. Se for engano, fale com quem administra.'),[],tx('Verificar agora'),segue,bSair()),
  semchave:()=>admin()?cria('div',{},cria('h1',{},tx('Falta a chave dos dados')),formChave(segue),bSair()):form(tx('Quase pronto'),tx('Quem administra ainda está terminando a configuração.'),[],tx('Verificar agora'),segue,bSair()),
  erro:()=>form(tx('Não consegui entrar'),null,[],tx('Tentar de novo'),segue,bSair())};
 function pinta(){const c=$('#carga');if(c)c.hidden=true;$('#vLogin').hidden=false;$('#conta').replaceChildren(TELAS[tela]());
  clearTimeout(relogio);if(tela==='pendente')relogio=setTimeout(function f(){if(document.hidden)relogio=setTimeout(f,20000);else segue()},20000)}

 // ---------- quem administra ----------
 function formChave(fim){return form('',tx('Chave "fine-grained" do GitHub, só para o repositório dos dados, com a permissão Contents: Read and write.'),[entrada('chave',tx('Chave do GitHub'),{type:'password',autocomplete:'off'})],tx('Guardar a chave'),async()=>{
  const k=v('chave').trim();if(!/^github_pat_\w{40,}$/.test(k))throw falha(tx('Use uma chave "fine-grained", que começa com github_pat_. O outro tipo daria acesso a todos os seus repositórios.'));
  let r;try{r=await fetch(`https://api.github.com/repos/${CONTA.repo}/contents/pecas.json`,{method:'HEAD',cache:'no-store',headers:{Authorization:'Bearer '+k}})}catch{throw falha(tx('Sem conexão'))}
  if(!r.ok)throw falha(tx('Esta chave não consegue ler o repositório dos dados.')+' ('+r.status+')');
  await commit([{update:{name:nomeDoc('segredos/github'),fields:campos({repo:CONTA.repo,token:k})}}]);await fim()})}
 async function lista(){const l=(await colecao('pessoas')).map(x=>({uid:x.id,...x}));
  olhou=Date.now();pedidos=l.filter(x=>x.estado==='pendente'&&x.uid!==CONTA.admin).length;return l.sort((a,b)=>a.quando<b.quando?-1:1)}
 const muda=(x,estado)=>commit([{update:{name:nomeDoc('pessoas/'+x.uid),fields:campos({estado})},updateMask:{fieldPaths:['estado']},currentDocument:{exists:true}}]);
 const apaga=x=>commit([{delete:nomeDoc('pessoas/'+x.uid)},{delete:nomeDoc('apelidos/'+x.apelido)}]);
 async function painel(){const d=$('#dlg'),erro=cria('p',{class:'errada',role:'alert'}),fecha=cria('button',{class:'op',onclick(){d.close();dispatchEvent(new Event('mk_pedidos'))}},tx('Fechar'));d.classList.remove('largo');
  d.replaceChildren(cria('h2',{},tx('Pessoas')),cria('p',{role:'status'},tx('Carregando…')),fecha);if(!d.open)d.showModal();
  let l;try{l=await lista()}catch(e){d.replaceChildren(cria('h2',{},tx('Pessoas')),cria('p',{class:'errada'},e.message),fecha);return}
  const b=(rot,f,pri)=>cria('button',{class:pri?'pri':undefined,async onclick(e){e.target.disabled=true;try{await f();await painel()}catch(x){erro.textContent=x.message;e.target.disabled=false}}},rot);
  const bloco=(t,itens,bs)=>itens.length?[cria('h3',{},t),...itens.map(x=>cria('div',{class:'pessoa'},cria('b',{},x.apelido),cria('div',{class:'peq'},x.email+' · '+new Date(x.quando).toLocaleDateString()),cria('div',{class:'lin',style:'margin-top:6px'},bs(x))))]:[];
  const de=e=>l.filter(x=>x.estado===e&&x.uid!==CONTA.admin),aprova=x=>b(tx('Aprovar'),()=>muda(x,'aprovado'),true);
  d.replaceChildren(cria('h2',{},tx('Pessoas')),cria('p',{class:'peq'},tx('O e-mail não é verificado: confirme com a pessoa o apelido antes de aprovar. Quem é aprovado lê e grava no repositório dos dados.')),
   ...bloco(tx('Pedidos de acesso'),de('pendente'),x=>[aprova(x),b(tx('Recusar'),()=>muda(x,'recusado'))]),...(de('pendente').length?[]:[cria('p',{},tx('Nenhum pedido esperando.'))]),
   ...bloco(tx('Com acesso'),de('aprovado'),x=>[b(tx('Bloquear'),()=>muda(x,'recusado'))]),
   ...bloco(tx('Sem acesso'),de('recusado'),x=>[aprova(x),b(tx('Excluir cadastro'),async()=>{if(confirm(tx('Excluir este cadastro? O apelido fica livre para outra pessoa.')))await apaga(x)})]),
   erro,cria('details',{},cria('summary',{},tx('Trocar a chave dos dados')),cria('p',{class:'peq'},tx('Depois de bloquear alguém em quem você não confia mais, troque a chave: a antiga pode ter sido copiada.')),formChave(async()=>{await confere();await painel()})),fecha)}
 /** Botão com os pedidos esperando, para quem administra; null para os outros. */
 async function convite(){if(!admin())return null;if(Date.now()-olhou>18e4)await lista().catch(()=>{});return cria('button',{class:pedidos?'pri op':'op',id:'bPessoas',onclick:painel},tx('Pessoas')+(pedidos?` (${tx('pedidos de acesso')}: ${pedidos})`:''))}

 // Bloqueado com o app aberto: descobre ao voltar para ele.
 document.addEventListener('visibilitychange',()=>{if(document.hidden||!S||Date.now()-visto<6e5)return;confere().then(r=>{if(r!=='dentro')location.reload()}).catch(e=>{if(e.cod==='fora')location.reload()})});
 return{abre(f){depois=f;return segue()},pinta:()=>{if(!S&&!$('#vLogin').hidden)pinta()},esquece,renovaChave,painel,convite,admin,estatisticas,guardaEstatistica}})();
