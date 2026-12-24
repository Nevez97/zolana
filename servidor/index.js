// Conta e Carteira. Só responde em /conta/*; o resto do site são ficheiros, servidos sem passar por aqui.
// A base de dados guarda apenas: um resumo da identidade, as sessões e a Carteira encriptada.
// Não guarda nome, e-mail nem valores às claras. Guarda também os avisos de taxas mudadas, que não têm dados de quem os envia.
// Cada conta tem a sua chave, derivada do segredo CARTEIRA_CHAVE. Quem só tiver a base de dados não consegue ler nada;
// quem gere a conta da Cloudflare tem o segredo. Se o segredo se perder ou mudar, as Carteiras guardadas deixam de abrir.
import DEPOSITOS from '../dados/depositos.json' with {type:'json'};
const FORNECEDORES={
  google:{chave:'GOOGLE',ambito:'openid email profile',autoriza:'https://accounts.google.com/o/oauth2/v2/auth',troca:'https://oauth2.googleapis.com/token',emissor:c=>['https://accounts.google.com','accounts.google.com'].includes(c.iss)},
  microsoft:{chave:'MICROSOFT',ambito:'openid email',autoriza:'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',troca:'https://login.microsoftonline.com/common/oauth2/v2.0/token',emissor:c=>/^[0-9a-f-]{36}$/.test(c.tid||'')&&c.iss===`https://login.microsoftonline.com/${c.tid}/v2.0`}
};
const SESSAO='__Host-zolana',ENTRADA='__Host-zolana-entrada',DIAS=14,MAX=400_000;
const TABELAS=[
  'CREATE TABLE IF NOT EXISTS carteiras (conta TEXT PRIMARY KEY, versao INTEGER NOT NULL, conteudo TEXT NOT NULL, mudada INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessoes (resumo TEXT PRIMARY KEY, conta TEXT NOT NULL, expira INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sessoes_conta ON sessoes (conta)',
  'CREATE TABLE IF NOT EXISTS taxas (dep TEXT NOT NULL, dias INTEGER NOT NULL, taxa REAL NOT NULL, dia INTEGER NOT NULL, vezes INTEGER NOT NULL, PRIMARY KEY (dep,dias,taxa,dia))'
];
// As tabelas criam-se quando fazem falta pela primeira vez
const comTabelas=async(env,f)=>{try{return await f()}catch(x){if(!/no such table/.test(x.message))throw x;await env.DB.batch(TABELAS.map(s=>env.DB.prepare(s)));return f()}};
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const deB64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const acaso=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
const resumo=async t=>b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))));
const agora=()=>Math.floor(Date.now()/1000);
const CAB={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(o,status=200,mais={})=>new Response(JSON.stringify(o),{status,headers:{...CAB,'Content-Type':'application/json; charset=utf-8',...mais}});
const bolo=(n,v,s)=>`${n}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${s}`;
// Sem dados: só diz à página, neste navegador, que já não precisa de mostrar a entrada
const marca=s=>`zolana-entrou=1; Path=/; Secure; SameSite=Lax; Max-Age=${s}`;
const bolos=r=>Object.fromEntries((r.headers.get('Cookie')||'').split(/;\s*/).filter(Boolean).map(c=>{const i=c.indexOf('=');return[c.slice(0,i),c.slice(i+1)]}));
const volta=(para,...cs)=>{const h=new Headers({...CAB,Location:para});for(const c of cs)h.append('Set-Cookie',c);return new Response(null,{status:302,headers:h})};
const ligados=env=>env.DB&&env.CARTEIRA_CHAVE?.length>=32?Object.keys(FORNECEDORES).filter(f=>env[FORNECEDORES[f].chave+'_ID']&&env[FORNECEDORES[f].chave+'_SEGREDO']):[];

// O endereço da fotografia fica só no cookie. Aceita apenas o serviço de imagens do Google
const fotoDe=t=>{try{const u=new URL(t);return u.protocol==='https:'&&!u.port&&u.hostname.endsWith('.googleusercontent.com')&&t.length<=600?u.href:''}catch{return''}};
// A fotografia passa por aqui para o navegador não contactar o Google em cada visita
async function foto(s){
  const r=s.foto&&await fetch(s.foto,{redirect:'manual'}).catch(()=>null),tipo=r&&r.headers.get('Content-Type')||'';
  if(!r||r.status!==200||!/^image\/(jpeg|png|webp|gif)$/.test(tipo))return json({erro:'foto'},404);
  return new Response(r.body,{headers:{...CAB,'Content-Type':tipo,'Cache-Control':'private, max-age=86400'}});
}
async function sessao(req,env){
  const [t,e,f]=(bolos(req)[SESSAO]||'').split('.'),le=x=>{try{return new TextDecoder().decode(deB64(x||''))}catch{return''}};
  if(!t||!env.DB)return null;
  const s=await env.DB.prepare('SELECT conta FROM sessoes WHERE resumo=? AND expira>?').bind(await resumo(t),agora()).first();
  if(!s)return null;
  return{conta:s.conta,email:le(e),foto:fotoDe(le(f)),token:t};
}
// Entrar: código de autorização com PKCE, state e nonce
async function entrar(f,url,env){
  const F=FORNECEDORES[f],estado=acaso(),nonce=acaso(),prova=acaso();
  const u=new URL(F.autoriza);
  for(const [k,v] of Object.entries({client_id:env[F.chave+'_ID'],redirect_uri:`${url.origin}/conta/volta/${f}`,response_type:'code',response_mode:'query',scope:F.ambito,state:estado,nonce,code_challenge:await resumo(prova),code_challenge_method:'S256',prompt:'select_account'}))u.searchParams.set(k,v);
  return volta(u.href,bolo(ENTRADA,[f,estado,nonce,prova].join('.'),600));
}
async function regressar(f,url,req,env){
  const F=FORNECEDORES[f],falha=m=>volta('/entrar/#entrada='+m,bolo(ENTRADA,'',0));
  const [g,estado,nonce,prova]=(bolos(req)[ENTRADA]||'').split('.'),q=url.searchParams;
  if(q.get('error'))return falha(q.get('error')==='access_denied'?'cancelada':'falhou');
  if(g!==f||!estado||q.get('state')!==estado||!q.get('code'))return falha('expirou');
  const id=env[F.chave+'_ID'];
  const r=await fetch(F.troca,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code:q.get('code'),client_id:id,client_secret:env[F.chave+'_SEGREDO'],redirect_uri:`${url.origin}/conta/volta/${f}`,code_verifier:prova})});
  if(!r.ok){const e=await r.json().catch(()=>({}));console.error('troca recusada',f,r.status,e.error);return falha('falhou')}
  // O id_token chega directamente do fornecedor por HTTPS, o que dispensa verificar a assinatura (OpenID Connect Core, 3.1.3.7)
  let c;try{c=JSON.parse(new TextDecoder().decode(deB64((await r.json()).id_token.split('.')[1])))}catch{return falha('falhou')}
  if(!F.emissor(c)||c.aud!==id||!(c.exp>agora())||c.nonce!==nonce||!c.sub){console.error('id_token recusado',f);return falha('falhou')}
  const conta=await resumo(`${f}:${c.sub}`),t=acaso(),email=String(c.email||c.preferred_username||'').slice(0,200),cod=x=>b64(new TextEncoder().encode(x));
  await env.DB.batch([
    ...TABELAS.map(s=>env.DB.prepare(s)),
    env.DB.prepare('DELETE FROM sessoes WHERE expira<=?').bind(agora()),
    env.DB.prepare('INSERT INTO sessoes (resumo,conta,expira) VALUES (?,?,?)').bind(await resumo(t),conta,agora()+DIAS*86400)
  ]);
  return volta('/',bolo(ENTRADA,'',0),bolo(SESSAO,`${t}.${cod(email)}.${cod(fotoDe(c.picture))}`,DIAS*86400),marca(DIAS*86400));
}
// Encriptação AES-256-GCM. A conta entra na chave e como dado autenticado: o conteúdo de uma conta não abre noutra
const T=new TextEncoder();
async function chave(env,conta){
  const k=await crypto.subtle.importKey('raw',T.encode(env.CARTEIRA_CHAVE),'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:T.encode(conta),info:T.encode('zolana-carteira-1')},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function encripta(env,conta,dados){
  const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:T.encode(conta)},await chave(env,conta),T.encode(JSON.stringify(dados)));
  let b='';for(const c of new Uint8Array(ct))b+=String.fromCharCode(c);
  return`1.${b64(iv)}.${btoa(b)}`;
}
async function desencripta(env,conta,t){
  const [,iv,ct]=t.split('.');
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:deB64(iv),additionalData:T.encode(conta)},await chave(env,conta),deB64(ct))));
}
// Só se guarda o que a Carteira usa, dentro de limites
const texto=(t,n)=>typeof t==='string'&&t.length>0&&t.length<=n,numero=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b,dia=t=>typeof t==='string'&&/^\d{4}-\d\d-\d\d$/.test(t)&&!Number.isNaN(Date.parse(t));
export const deposito=p=>!!p&&texto(p.id,40)&&/^[\w-]+$/.test(p.id)&&texto(p.b,60)&&texto(p.n,80)&&numero(p.cap,1,1e12)&&Array.isArray(p.ts)&&p.ts.length>0&&p.ts.length<=120&&p.ts.every(t=>numero(t,0,100))&&Number.isInteger(p.d)&&numero(p.d,1,3650)&&dia(p.ini)&&['n','c','t'].includes(p.ren)
  &&(p.lev===null||[0,1,2,3,4,5].includes(p.lev))&&(p.fim===undefined||dia(p.fim))&&(p.rec===undefined||numero(p.rec,0,1e12))&&(p.seg===undefined||p.seg==='e')&&(p.pag===undefined||['f','i','d','w','m','mi','t'].includes(p.pag))&&Object.keys(p).every(k=>['id','b','n','cap','ts','d','ini','ren','lev','fim','rec','seg','pag'].includes(k));
// vistas: chaves das notificações já lidas
const valida=x=>!!x&&Object.keys(x).every(k=>['deps','vistas'].includes(k))&&(x.vistas===undefined||Array.isArray(x.vistas)&&x.vistas.length<=2000&&x.vistas.every(k=>texto(k,120)))&&Array.isArray(x.deps)&&x.deps.length<=1000&&x.deps.every(deposito);

async function guardar(req,env,s){
  const t=await req.text();if(t.length>MAX)return json({erro:'grande'},413);
  let p;try{p=JSON.parse(t)}catch{return json({erro:'pedido'},400)}
  if(!Number.isInteger(p?.versao)||p.versao<0||!valida(p.dados))return json({erro:'pedido'},400);
  const c=await encripta(env,s.conta,p.dados);
  const r=p.versao===0
    ?await env.DB.prepare('INSERT INTO carteiras (conta,versao,conteudo,mudada) VALUES (?,1,?,?) ON CONFLICT (conta) DO NOTHING').bind(s.conta,c,agora()).run()
    :await env.DB.prepare('UPDATE carteiras SET conteudo=?,versao=versao+1,mudada=? WHERE conta=? AND versao=?').bind(c,agora(),s.conta,p.versao).run();
  return r.meta.changes?json({versao:p.versao+1}):json({erro:'mudou'},409);
}
// Dia em Luanda (UTC+1, sem hora de verão)
const hojeLuanda=s=>Math.floor((s+3600)/86400);
// "Esta taxa mudou?": qualquer pessoa pode avisar. Nada muda no site até o banco confirmar
async function taxaMudou(req,env){
  const t=await req.text(),p=t.length<500?(()=>{try{return JSON.parse(t)}catch{}})():null,o=DEPOSITOS.depositos.find(o=>o.id===p?.dep),taxa=p?.taxa??0;
  if(!o||!Object.hasOwn(o.tx,p.dias)||typeof taxa!=='number'||!(taxa>=0&&taxa<=100))return json({erro:'pedido'},400);
  const quem=req.headers.get('CF-Connecting-IP')||'';
  if(env.LIMITE&&!(await env.LIMITE.limit({key:quem})).success)return json({erro:'limite'},429);
  const dia=hojeLuanda(agora());
  await comTabelas(env,async()=>{
    if((await env.DB.prepare('SELECT count(*) n FROM taxas WHERE dia=?').bind(dia).first()).n>=300)return;
    await env.DB.prepare('INSERT INTO taxas (dep,dias,taxa,dia,vezes) VALUES (?,?,?,?,1) ON CONFLICT (dep,dias,taxa,dia) DO UPDATE SET vezes=vezes+1').bind(o.id,+p.dias,Math.round(taxa*100)/100,dia).run();
  });
  return json({});
}
// Lista pública dos avisos dos últimos 90 dias, para a revisão das taxas. taxa 0: a pessoa não indicou a nova
async function taxasMudadas(env){
  const {results}=await comTabelas(env,()=>env.DB.prepare('SELECT dep,dias,taxa,dia,vezes FROM taxas WHERE dia>? ORDER BY dia DESC LIMIT 500').bind(hojeLuanda(agora())-90).all());
  return json(results.map(x=>({...x,dia:new Date(x.dia*864e5).toISOString().slice(0,10)})));
}
const fecha=()=>{const r=json({});r.headers.append('Set-Cookie',bolo(SESSAO,'',0));r.headers.append('Set-Cookie',marca(0));return r};
async function responder(req,env){
  const url=new URL(req.url),p=url.pathname.replace(/\/+$/,''),m=req.method,L=ligados(env);
  const e=/^\/conta\/(entrar|volta)\/(\w+)$/.exec(p);
  if(e&&m==='GET')return !L.includes(e[2])?volta('/entrar/#entrada=falhou'):e[1]==='entrar'?entrar(e[2],url,env):regressar(e[2],url,req,env);
  if(m!=='GET'&&req.headers.get('Origin')!==url.origin)return json({erro:'origem'},403);
  if(p==='/conta/taxas'&&env.DB&&m==='POST')return taxaMudou(req,env);
  if(p==='/conta/taxas'&&env.DB&&m==='GET')return taxasMudadas(env);
  const s=await sessao(req,env).catch(x=>{if(/no such table/.test(x.message))return null;throw x});
  if(p==='/conta/eu'&&m==='GET')return json({fornecedores:L,conta:s&&{email:s.email,foto:!!s.foto}});
  if(!s)return json({erro:'sessao'},401);
  if(p==='/conta/foto'&&m==='GET')return foto(s);
  if(p==='/conta/carteira'&&m==='GET'){const c=await env.DB.prepare('SELECT versao,conteudo FROM carteiras WHERE conta=?').bind(s.conta).first();return json(c?{versao:c.versao,dados:await desencripta(env,s.conta,c.conteudo)}:{versao:0,dados:{deps:[]}})}
  if(p==='/conta/carteira'&&m==='PUT')return guardar(req,env,s);
  if(p==='/conta/sair'&&m==='POST'){await env.DB.prepare('DELETE FROM sessoes WHERE resumo=?').bind(await resumo(s.token)).run();return fecha()}
  if(p==='/conta/apagar'&&m==='POST'){await env.DB.batch([env.DB.prepare('DELETE FROM carteiras WHERE conta=?').bind(s.conta),env.DB.prepare('DELETE FROM sessoes WHERE conta=?').bind(s.conta)]);return fecha()}
  return json({erro:'caminho'},404);
}
export default{async fetch(req,env){try{return await responder(req,env)}catch(x){console.error(x?.message);return json({erro:'servidor'},500)}}};
