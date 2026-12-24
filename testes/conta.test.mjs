import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import servidor from '../servidor/index.js';
// D1 de imitação sobre SQLite
const base=()=>{const q=new DatabaseSync(':memory:'),prepare=s=>({s,a:[],bind(...a){return{...this,a}},async first(){return q.prepare(this.s).get(...this.a)??null},async all(){return{results:q.prepare(this.s).all(...this.a)}},async run(){return{meta:{changes:Number(q.prepare(this.s).run(...this.a).changes)}}}});return{q,prepare,async batch(l){for(const x of l)await x.run()}}};
const O='https://z.test',env=()=>({DB:base(),CARTEIRA_CHAVE:'k'.repeat(40),GOOGLE_ID:'gid',GOOGLE_SEGREDO:'gs',MICROSOFT_ID:'mid',MICROSOFT_SEGREDO:'ms'});
const pede=(e,p,{m='GET',c='',corpo,origem=O}={})=>servidor.fetch(new Request(O+p,{method:m,headers:{Cookie:c,...(m==='GET'?{}:{Origin:origem})},body:corpo&&JSON.stringify(corpo)}),e);
const bolos=r=>r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; '),cod=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
async function entra(e,f='google',muda={},sub='1'){
  const a=await pede(e,'/conta/entrar/'+f),u=new URL(a.headers.get('Location')),c=bolos(a),real=globalThis.fetch;let corpo;
  const t='11111111-2222-3333-4444-555555555555',cl={iss:f==='google'?'https://accounts.google.com':`https://login.microsoftonline.com/${t}/v2.0`,tid:t,aud:u.searchParams.get('client_id'),exp:Date.now()/1000+60,nonce:u.searchParams.get('nonce'),sub,email:'ana@exemplo.ao',...muda};
  globalThis.fetch=async(_,o)=>{corpo=o.body;return new Response(JSON.stringify({id_token:'x.'+cod(cl)+'.y'}))};
  try{const r=await pede(e,`/conta/volta/${f}?code=abc&state=${muda.state??u.searchParams.get('state')}`,{c});return{r,u,corpo,c:bolos(r)}}finally{globalThis.fetch=real}
}
const dep={id:'a1',b:'Banco Segredo',n:'DP',cap:7654321,ts:[10],d:90,ini:'2026-01-01',ren:'n',lev:null},cx={deps:[dep]};
test('sem chaves configuradas não há login',async()=>assert.deepEqual(await(await pede({},'/conta/eu')).json(),{fornecedores:[],conta:null}));
test('entrar com Google e com Microsoft abre sessão',async()=>{for(const f of['google','microsoft']){const e=env(),x=await entra(e,f);assert.equal(x.r.headers.get('Location'),'/');assert.equal(x.u.searchParams.get('redirect_uri'),`${O}/conta/volta/${f}`);assert.ok(x.corpo.get('code_verifier'));
  assert.match(x.r.headers.getSetCookie()[1],/HttpOnly.*SameSite=Lax/);assert.equal((await(await pede(e,'/conta/eu',{c:x.c})).json()).conta.email,'ana@exemplo.ao')}});
test('recusa state, nonce, destinatário, emissor ou validade errados',async()=>{for(const m of[{state:'x'},{nonce:'x'},{aud:'x'},{iss:'https://mau'},{exp:1}]){const x=await entra(env(),'google',m);assert.match(x.r.headers.get('Location'),/#entrada=/);assert.ok(!x.c.includes('__Host-zolana=')) }});
test('a base de dados não tem e-mail nem identidade às claras',async()=>{const e=env(),x=await entra(e,'google',{},'identidade-123');await pede(e,'/conta/carteira',{m:'PUT',c:x.c,corpo:{versao:0,dados:cx}});const t=JSON.stringify([e.DB.q.prepare('SELECT * FROM sessoes').all(),e.DB.q.prepare('SELECT * FROM carteiras').all()]);assert.ok(!t.includes('ana@')&&!t.includes('identidade-123')&&!t.includes('Segredo')&&!t.includes('7654321')&&!t.includes(/__Host-zolana=([^.]+)/.exec(x.c)[1]))});
test('cada pessoa só vê a sua Carteira',async()=>{const e=env(),a=await entra(e),b=await entra(e,'google',{},'2');assert.equal((await pede(e,'/conta/carteira',{m:'PUT',c:a.c,corpo:{versao:0,dados:cx}})).status,200);
  assert.deepEqual((await(await pede(e,'/conta/carteira',{c:a.c})).json()),{versao:1,dados:cx});assert.equal((await(await pede(e,'/conta/carteira',{c:b.c})).json()).dados.deps.length,0);assert.equal((await pede(e,'/conta/carteira')).status,401)});
test('não grava por cima de uma versão mais nova',async()=>{const e=env(),{c}=await entra(e),p=v=>pede(e,'/conta/carteira',{m:'PUT',c,corpo:{versao:v,dados:cx}}).then(r=>r.status);assert.equal(await p(0),200);assert.equal(await p(0),409);assert.equal(await p(1),200);assert.equal(await p(1),409)});
test('recusa outra origem e dados fora do formato',async()=>{const e=env(),{c}=await entra(e);assert.equal((await pede(e,'/conta/carteira',{m:'PUT',c,origem:'https://mau',corpo:{versao:0,dados:cx}})).status,403);
  assert.equal((await pede(e,'/conta/carteira',{m:'PUT',c,corpo:{versao:0,dados:{...cx,vistas:['a1:20000:15']}}})).status,200);
  for(const x of[{...cx,x:1},{...cx,vistas:[1]},{...cx,vistas:'a'},{deps:[{...dep,x:1}]},{deps:[{...dep,cap:-1}]},{deps:[{...dep,b:''}]},{deps:[{...dep,ini:'ontem'}]},{deps:[{...dep,id:'"><b>'}]},{},null])assert.equal((await pede(e,'/conta/carteira',{m:'PUT',c,corpo:{versao:0,dados:x}})).status,400)});
test('sair fecha a sessão; apagar remove tudo',async()=>{const e=env(),a=await entra(e),b=await entra(e);await pede(e,'/conta/carteira',{m:'PUT',c:a.c,corpo:{versao:0,dados:cx}});await pede(e,'/conta/sair',{m:'POST',c:a.c});assert.equal((await pede(e,'/conta/carteira',{c:a.c})).status,401);
  assert.equal((await pede(e,'/conta/carteira',{c:b.c})).status,200);await pede(e,'/conta/apagar',{m:'POST',c:b.c});assert.equal(e.DB.q.prepare('SELECT (SELECT count(*) FROM carteiras)+(SELECT count(*) FROM sessoes) n').get().n,0)});
test('o conteúdo de uma conta não abre noutra, nem com outra chave, nem alterado',async()=>{const e=env(),a=await entra(e),b=await entra(e,'google',{},'2'),le=c=>pede(e,'/conta/carteira',{c}).then(r=>r.status);for(const x of[a,b])await pede(e,'/conta/carteira',{m:'PUT',c:x.c,corpo:{versao:0,dados:cx}});
  const L=e.DB.q.prepare('SELECT * FROM carteiras').all();assert.notEqual(L[0].conteudo,L[1].conteudo);assert.equal(await le(a.c),200);e.CARTEIRA_CHAVE='x'.repeat(40);assert.equal(await le(a.c),500);e.CARTEIRA_CHAVE='k'.repeat(40);
  e.DB.q.prepare('UPDATE carteiras SET conteudo=? WHERE conta=?').run(L[0].conteudo,L[1].conta);const r=[await le(a.c),await le(b.c)].sort();assert.deepEqual(r,[200,500])});
test('sem chave de encriptação, ou curta, não há login',async()=>{for(const k of[undefined,'curta'])assert.deepEqual((await(await pede({...env(),CARTEIRA_CHAVE:k},'/conta/eu')).json()).fornecedores,[])});
test('fotografia: só do Google, sem ficar na base de dados, e a letra quando não há',async()=>{
  const e=env(),url='https://lh3.googleusercontent.com/a/xyz=s96-c',a=await entra(e,'google',{picture:url}),eu=c=>pede(e,'/conta/eu',{c}).then(r=>r.json()),real=globalThis.fetch;assert.equal((await eu(a.c)).conta.foto,true);assert.match(a.u.searchParams.get('scope'),/profile/);
  assert.ok(!JSON.stringify(e.DB.q.prepare('SELECT * FROM sessoes').all()).includes('googleusercontent'));let pedido;
  const com=async(tipo,status=200)=>{globalThis.fetch=async u=>{pedido=u;return new Response('x',{status,headers:{'Content-Type':tipo}})};try{return(await pede(e,'/conta/foto',{c:a.c})).status}finally{globalThis.fetch=real}};
  assert.equal(await com('image/jpeg'),200);assert.equal(pedido,url);assert.equal(await com('text/html'),404);assert.equal(await com('image/jpeg',302),404);assert.equal((await pede(e,'/conta/foto')).status,401);
  for(const picture of[undefined,'https://mau.test/a.jpg','http://lh3.googleusercontent.com/a','https://googleusercontent.com.mau.test/a']){const b=await entra(e,'google',{picture});assert.equal((await eu(b.c)).conta.foto,false);assert.equal((await pede(e,'/conta/foto',{c:b.c})).status,404)}
});
test('aviso de taxa mudada: sem login, só depósitos que existem, e contado',async()=>{const e=env(),p=(corpo,x={})=>pede(e,'/conta/taxas',{m:'POST',corpo,...x}).then(r=>r.status);
  assert.equal(await p({dep:'bai-dp',dias:90,taxa:5.5}),200);assert.equal(await p({dep:'bai-dp',dias:90,taxa:5.5}),200);assert.equal(await p({dep:'bai-dp',dias:90,taxa:null}),200);
  for(const m of[{dep:'x',dias:90},{dep:'bai-dp',dias:91},{dep:'bai-dp',dias:90,taxa:101},{dep:'bai-dp',dias:90,taxa:'5'},null])assert.equal(await p(m),400);assert.equal(await p({dep:'bai-dp',dias:90},{origem:'https://mau'}),403);
  const L=await(await pede(e,'/conta/taxas')).json();assert.equal(L.length,2);assert.equal(L.find(x=>x.taxa===5.5).vezes,2);e.LIMITE={limit:async()=>({success:false})};assert.equal(await p({dep:'bai-dp',dias:90}),429)});
