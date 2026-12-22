#!/usr/bin/env node
// Administra quem entra no app. Uso: node acesso.mjs [adicionar|remover|listar|token|publicar]
// Os segredos ficam só em ~/.config/mk_catalogo (0600). O acesso.json publicado é cifrado.
import {pbkdf2Sync,randomBytes,randomInt,createCipheriv} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,chmodSync} from 'node:fs';
import {homedir} from 'node:os';import {join,dirname} from 'node:path';import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';import readline from 'node:readline';
const aqui=dirname(fileURLToPath(import.meta.url)),pasta=process.env.MK_CONFIG||join(homedir(),'.config/mk_catalogo'),arq=join(pasta,'acesso-local.json'),saida=process.env.MK_ACESSO||join(aqui,'acesso.json');
const REPO=process.env.MK_REPO||'raavier/mk_catalogo_dados',ITER=300000;
const L=existsSync(arq)?JSON.parse(readFileSync(arq,'utf8')):{sal:randomBytes(16).toString('hex'),token:'',pessoas:{}};
const pergunta=(t,oculta)=>new Promise((ok,no)=>{const r=readline.createInterface({input:process.stdin,output:process.stdout,terminal:!!process.stdin.isTTY});r.on('SIGINT',()=>{r.close();no(new Error('Cancelado'))});r.question(t,x=>{r.close();if(oculta)process.stdout.write('\n');ok(x.trim())});if(oculta)r._writeToOutput=()=>{}});
function guardar(){mkdirSync(pasta,{recursive:true,mode:0o700});writeFileSync(arq,JSON.stringify(L,null,1),{mode:0o600});chmodSync(arq,0o600);
 const usuarios={};for(const[login,p]of Object.entries(L.pessoas)){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',Buffer.from(p.chave,'hex'),iv);
  const d=Buffer.concat([c.update(JSON.stringify({login,repo:REPO,token:L.token})),c.final(),c.getAuthTag()]);usuarios[p.id]={iv:iv.toString('base64'),dados:d.toString('base64')}}
 writeFileSync(saida,JSON.stringify({sal:L.sal,iteracoes:ITER,usuarios},null,1)+'\n')}
async function pedirToken(){const t=await pergunta('Cole o token do GitHub (não aparece na tela): ',true);if(!/^github_pat_\w{40,}$/.test(t))throw new Error('Use um token "fine-grained" (começa com github_pat_). Um token clássico daria acesso a todos os seus repositórios.');
 const h={Authorization:'Bearer '+t,'User-Agent':'mk-catalogo'};
 const r=await fetch('https://api.github.com/repos/'+REPO+'/contents/pecas.json',{method:'HEAD',headers:h});if(!r.ok)throw new Error(`O token não consegue ler ${REPO} (erro ${r.status}). Confira o repositório e a permissão Contents.`);
 L.token=t}
function publicar(){const g=(...a)=>execFileSync('git',['-C',aqui,...a],{stdio:'inherit'});g('add','acesso.json');try{execFileSync('git',['-C',aqui,'diff','--cached','--quiet','--','acesso.json']);console.log('Nada novo para publicar.');return}catch{}g('commit','-q','-m','Atualiza acessos','--','acesso.json');g('push','-q');console.log('Publicado. O Pages leva cerca de 1 minuto para atualizar.')}
const cmd=process.argv[2]||'listar';
try{
 if(cmd==='adicionar'){if(!L.token){await pedirToken();guardar();console.log('Token aceito e guardado.')}const login=(await pergunta('Login (letras, números, - ou _): ')).toLowerCase();if(!/^[a-z0-9_-]{2,30}$/.test(login))throw new Error('Login inválido');
  let senha;for(;;){senha=await pergunta('Senha com 14+ caracteres (Enter para eu gerar uma): ',true);if(!senha||senha.length>=14)break;console.log(`Essa tem ${senha.length} caracteres; preciso de pelo menos 14. Tente de novo, ou só aperte Enter para eu gerar uma.`)}
  if(!senha){const a='abcdefghjkmnpqrstuvwxyz23456789';senha=Array.from({length:4},()=>Array.from({length:5},()=>a[randomInt(a.length)]).join('')).join('-');console.log('Senha gerada (anote agora): '+senha)}
  const b=pbkdf2Sync(senha,L.sal+':'+login,ITER,64,'sha512');L.pessoas[login]={chave:b.subarray(0,32).toString('hex'),id:b.subarray(32).toString('hex')};guardar();console.log('Acesso criado para '+login);if(!process.env.MK_ACESSO)publicar()}
 else if(cmd==='remover'){const l=(process.argv[3]||'').toLowerCase();if(!L.pessoas[l])throw new Error('Login não encontrado');delete L.pessoas[l];guardar();if(!process.env.MK_ACESSO)publicar();console.log('Removido. Quem já entrou ainda tem a chave no aparelho: apague o token antigo no GitHub e rode "node acesso.mjs token".')}
 else if(cmd==='token'){await pedirToken();guardar();if(!process.env.MK_ACESSO)publicar();console.log('Chave trocada. Cada pessoa precisa sair e entrar de novo, com a mesma senha.')}
 else if(cmd==='publicar'){guardar();publicar()}
 else console.log('Pessoas com acesso: '+(Object.keys(L.pessoas).join(', ')||'ninguém'));
}catch(e){console.error(e.message);process.exit(1)}
