import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {comparar,textoDeHtml,numeros,taxasDe,marca} from '../robo/extrair.mjs';import {permitido,ler,juntar,Ilegivel} from '../robo/ler.mjs';import {actualizar,relatorio} from '../robo/correr.mjs';
const tx={30:6.25,60:7.25,90:8.25,180:9,365:10.25};
// Mesma estrutura da página do DP Atlantico
const pag=(r,extra='')=>`<html><head><title>x</title></head><body><div>DP BFA 10% Notícias ${extra}</div><p>Taxa Anual Nominal Bruta</p><table><tr><td>30 dias</td><td>60 dias</td><td>90 dias</td><td>180 dias</td><td>365 dias</td></tr><tr><td>Kz 50 000</td>${r.map(x=>`<td>${x}%</td>`).join('')}</tr></table><p>Maturidade</p></body></html>`;
const V=['6,25','7,25','8,25','9,00','10,25'],T=(r,e)=>textoDeHtml(pag(r,e)),base=()=>comparar(T(V),null,tx).marca;
test('números com milhares e decimais',()=>assert.deepEqual(numeros('1 000 000,50 Kz a 9,5% e 2.500 até 14%').map(x=>x.v),[1000000.5,9.5,2500,14]));
test('primeira leitura confirma quando as taxas estão na página',()=>assert.equal(comparar(T(V),null,tx).estado,'confirmada'));
test('notícias novas noutro sítio não atrapalham',()=>assert.equal(comparar(T(V,'5 novidades de 2027'),base(),tx).estado,'confirmada'));
test('uma taxa nova no mesmo sítio é aplicada ao prazo certo',()=>{const r=comparar(T(['6,25','7,25','8,25','9,20','10,25']),base(),tx);assert.equal(r.estado,'nova');assert.deepEqual(r.tx,{...tx,180:9.2})});
test('saltos grandes ficam para rever',()=>assert.equal(comparar(T(['6,25','7,25','8,25','90,0','10,25']),base(),tx).estado,'rever'));
test('mudança de prazo ou de mínimo fica para rever',()=>assert.equal(comparar(T(V).replace('Kz 50 000','Kz 80 000'),base(),tx).estado,'rever'));
test('página redesenhada fica para rever',()=>assert.equal(comparar('Taxa nova. Fale connosco.',base(),tx).estado,'rever'));
test('a mesma taxa em dois prazos, com mudança só num, fica para rever',()=>{const t={90:10,180:10},p=(a,b)=>`Taxa 90 dias ${a}% 180 dias ${b}% fim`,m=comparar(p('10','10'),null,t).marca;assert.equal(comparar(p('10','9'),m,t).estado,'rever');assert.deepEqual(comparar(p('9','9'),m,t).tx,{90:9,180:9})});
test('um número no menu não prova uma taxa',()=>assert.equal(marca('DP Especial DP BFA 10% Plano de Poupança Seguros e muito mais',[10]),null));
test('comissões, cartões, indexantes e nomes de produtos não provam uma taxa',()=>{
  for(const t of ['taxas e impostos. comissão para levantamentos no balcão 3% - 14% IVA','acresce imposto. cartão de crédito multicaixa 3% a.m.','taxa luibor menos 3%','taxa de juro. Menu: DP Especial DP BFA 3% DP Digital','incide a taxa (contribuição especial) de 3%. estarão','taxa de juro variável prime + spread: entre 3% e 9%','tanb acresce imposto n/a nota (3) outras'])assert.equal(marca(t,[3]),null,t);
  assert.ok(marca('comissão de 5% no cartão. '+'x '.repeat(60)+'DP Net 7 dias, taxa TANB 3%',[3]));
});
test('uma taxa sozinha é aceite com TANB, com "taxa" ou com o prazo ao lado',()=>{for(const t of ['10.1 taxa anual nominal bruta (tanb) 11%','taxa de remuneração fixa e atractiva de 11% - autonomia','tanb dias acresce imposto outras condições 180 dp directo 11% iac'])assert.ok(marca(t,[11],[180]),t)});
test('um # no texto do banco não desalinha a leitura',()=>{const t={90:8,180:9},p=a=>`Ficha #3 nota # Taxa TANB 90 dias ${a}% 180 dias 9%`,m=comparar(p(8),null,t).marca;assert.equal(comparar(p(8),m,t).estado,'confirmada');assert.equal(comparar(p('8,5'),m,t).tx[90],8.5)});
test('ler duas vezes o mesmo texto confirma sempre, seja qual for o corte',()=>{const t={90:8,180:9};for(let k=0;k<90;k++){const p='x'.repeat(k%7)+' 25 000 001 500 '+'y '.repeat(k)+'Taxa TANB 90 dias 8% 180 dias 9% '+'z '.repeat(k)+'1 3 500 000 12 000 fim',m=comparar(p,null,t).marca;assert.equal(comparar(p,m,t).estado,'confirmada',k)}});
test('escalões e taxas por período',()=>assert.deepEqual(taxasDe({90:{esc:[[1,8],[2,[9,10]]]},180:[9,11]}),[8,9,10,11]));
test('robots.txt',()=>{assert.equal(permitido('User-agent: *\nDisallow: /media/a.pdf','/pt/'),true);assert.equal(permitido('User-agent: *\nDisallow: /media/','/media/a.pdf'),false);assert.equal(permitido('User-agent: *\nDisallow: /\nAllow: /pt/','/pt/x'),true);assert.equal(permitido('User-agent: outro\nDisallow: /','/pt/'),true)});

const dep=(x={})=>({id:'a',b:'Atlântico',n:'DP Teste',seg:'p',min:5e4,lev:1,tx,u:'http://x/',lido:'2026-12-01',...x});
const corre=(o,estado,texto,hoje='2026-12-28')=>actualizar({depositos:[].concat(o),estado,historico:[],hoje,ler:async()=>{if(texto instanceof Error)throw texto;return{texto}}});
test('rotina: confirma, depois aplica a taxa nova e guarda o histórico',async()=>{
  const a=await corre(dep(),{},T(V),'2026-12-25');assert.equal(a.depositos[0].lido,'2026-12-25');
  const b=await corre(a.depositos,a.estado,T(['6,25','7,25','8,25','9,20','10,25']));
  assert.equal(b.depositos[0].tx[180],9.2);assert.deepEqual(b.historico,[{data:'2026-12-28',id:'a',banco:'Atlântico',nome:'DP Teste',de:9,para:9.2}]);
  assert.match(relatorio(b.R,'2026-12-28'),/9% para 9,2%/);
  const c=await corre(b.depositos,b.estado,T(['6,25','7,25','8,25','9,20','10,25']),'2026-12-30');assert.equal(c.R[0].estado,'confirmada');assert.equal(c.historico.length,0);
});
test('rotina: em dúvida mantém a taxa e a data, e marca o aviso; a correcção manual limpa-o',async()=>{
  const a=await corre(dep(),{},T(V),'2026-12-25'),b=await corre(a.depositos,a.estado,'Taxa: fale connosco');
  assert.deepEqual(b.depositos[0].tx,tx);assert.equal(b.depositos[0].lido,'2026-12-25');assert.equal(b.depositos[0].rever,true);
  const novo={...tx,30:5},m={...b.depositos[0],tx:novo,lido:'2026-12-29'};
  const c=await corre(m,b.estado,T(['5,00',...V.slice(1)]),'2026-12-30');assert.equal(c.R[0].estado,'confirmada');assert.equal(c.depositos[0].rever,undefined);
});
test('rotina: site em baixo não altera nada',async()=>{const a=await corre(dep(),{},new Ilegivel('fora'));assert.equal(a.R[0].estado,'ilegivel');assert.equal(a.depositos[0].lido,'2026-12-01');assert.equal(a.depositos[0].rever,undefined)});
test('rotina: taxa escrita também no nome fica para rever',async()=>{const t={90:10},p=x=>`Taxa de ${x}% a 90 dias`,a=await corre(dep({n:'DP 10%',tx:t}),{},p(10)),b=await corre(a.depositos,a.estado,p(9));assert.equal(b.R[0].estado,'rever');assert.deepEqual(b.depositos[0].tx,t)});
test('rotina: demasiadas mudanças no mesmo dia são travadas',async()=>{const L=Array.from({length:20},(_,i)=>dep({id:'d'+i})),a=await corre(L,{},T(V)),b=await corre(a.depositos,a.estado,T(['6,25','7,25','8,25','9,20','10,25']),'2026-12-30');assert.ok(b.depositos.every(o=>o.tx[180]===9&&o.rever))});

test('leitura por rede: HTML, PDF, recusa e página retirada',async()=>{
  const s='BT /F1 3 Tf 20 700 Td (Taxa TANB 90 dias 8,25% e 180 dias 9,00%. '+'Condicoes gerais do deposito a prazo. '.repeat(8)+') Tj ET';
  const obs=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',`<</Length ${s.length}>>stream\n${s}\nendstream`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let pdf='%PDF-1.4\n';const pos=[];obs.forEach((o,i)=>{pos.push(pdf.length);pdf+=`${i+1} 0 obj${o}endobj\n`});const x=pdf.length;pdf+=`xref\n0 6\n0000000000 65535 f \n${pos.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  const srv=http.createServer((q,r)=>{const R={'/robots.txt':[200,'text/plain','User-agent: *\nDisallow: /proibido'],'/a':[200,'text/html; charset=utf-8',pag(V)],'/b.pdf':[200,'application/pdf',pdf],'/c':[403,'text/html','x']}[q.url]||[404,'text/html','x'];r.writeHead(R[0],{'Content-Type':R[1]});r.end(R[2])});
  await new Promise(k=>srv.listen(0,'127.0.0.1',k));const u='http://127.0.0.1:'+srv.address().port;
  try{
    assert.equal(comparar((await ler(u+'/a')).texto,null,tx).estado,'confirmada');
    assert.equal(comparar((await ler(u+'/b.pdf')).texto,null,{90:8.25,180:9}).estado,'confirmada');
    await assert.rejects(ler(u+'/c'),/recusou/);await assert.rejects(ler(u+'/d'),/já não existe/);await assert.rejects(ler(u+'/proibido'),/robots/);
  }finally{srv.close()}
});

test('PDF: números partidos em pedaços voltam a juntar-se, células separadas não',()=>{
  const i=(str,x,w,y=700)=>({str,width:w,hasEOL:false,transform:[8,0,0,8,x,y]});
  assert.equal(juntar([i('6',10,4),i(',04%',14.2,14),i('6,72%',60,18),i('7,',90,6),i('32%',96.1,12),i('IAC',10,12,690)]),'6,04% 6,72% 7,32% IAC');
});
test('linhas de preçário reais: BCH, Yetu e Standard Bank',()=>{
  const bch='MN Sem Mobilização 6,04% 6,72% 7,32% 9,67% 10,07% IAC 10% n/a n/a 3,50% IAC 10% MN Com Mobilização 5,04% 5,72% 6,32% 8,67% 9,07% IAC 10%';
  assert.match(marca(bch,[5.04,5.72,6.32,8.67,9.07],[],'DP Com Mobilização').molde,/com mobilização/);
  assert.ok(marca('Deposito a Prazo YETU Mais Sustentabilidade Min 500.000 Kz - - - 12% - - 13% 14% - - IAC 10%',[12,13,14],[],'DP Mais Sustentabilidade'));
  const std='Depósito a Prazo Vencedor - - - 4% Até 6% 4.25% Até 6.25% - 4.75% Até 6.75% IAC 10% Depósito a Prazo Vantagem - - - - - - 2% Até 3% IAC 10%';
  assert.ok(marca(std,[4,4.25,4.75],[],'DP Vencedor'));assert.ok(marca(std,[2],[365],'DP Vantagem'));
  assert.equal(marca(std,[3],[365],'DP Vantagem Empresas'),null);
});
test('com várias linhas de taxas iguais, prefere a do depósito',()=>{const r='12% 13% 14% IAC 10%',t=`DP Outro ${r} ${'texto '.repeat(60)} DP Sustentabilidade - - - ${r}`;assert.match(marca(t,[12,13,14],[],'DP Mais Sustentabilidade').molde,/sustentabilidade/)});
test('o relatório diz que taxas faltam',()=>assert.match(comparar('Taxa 5% 6% IAC',null,{30:5,60:6,90:7}).motivo,/1 de 3 taxas: 7%/));
test('rotina: lê o documento oficial indicado em ur, e o texto separado do PDF',async()=>{
  const f={'http://p/':()=>({texto:'colado 17,22% nada'.repeat(3),solto:T(V)})};
  const a=await actualizar({depositos:[dep({ur:'http://p/'})],estado:{},historico:[],hoje:'2026-12-28',ler:async u=>f[u]()});assert.equal(a.R[0].estado,'confirmada');
});
test('taxas apanhadas de vários depósitos não provam nada, nem o IVA',()=>{
  assert.equal(marca('Imediato 7,50% 10,50% existentes 6% 8,25% Net 2,25% 3% 5,25% 7,50% 9% Exclusivo 3,38% 3,75% 6,1% 8,3% 9,75% 11,25% IAC',[5.25,7.5,9,10.5,11.25]),null);
  assert.equal(marca('suportadas pelo cliente (acrescidas de IVA à taxa de 14%). Nota (3)',[14],[365],'DP Anual'),null);
  assert.ok(marca('Deposito a Prazo YETU Anual Min 5 Kz IAC 10% Deposito a Prazo YETU Anual - - - 14% - - IAC 10%',[14],[365],'DP Anual'));
});
test('linha com notas e mínimo antes de uma taxa sozinha',()=>{
  const l=n=>`Deposito a Prazo YETU ${n} Nota (1) (2) Min 100.000 Kz - - - 11% - - - IAC 10%`;
  assert.ok(marca(l('Boas-Vindas'),[11],[90],'DP Boas-Vindas'));assert.equal(marca(l('Outro'),[11],[365],'DP Boas-Vindas'),null);
});
test('PDF: um número completo não se cola ao anterior',()=>assert.equal(juntar([['30',10,8],['7,22%',18.1,20]].map(([str,x,width])=>({str,width,transform:[8,0,0,8,x,700]}))),'30 7,22%'));
test('uma taxa sozinha não se confunde com uma linha de vários prazos',()=>assert.equal(marca('Taxas de juro TANB dias 11,2% 12,8% escalão por montante IAC 10%',[11.2],[180],'DP Rendimento Já'),null));
