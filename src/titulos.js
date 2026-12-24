// Títulos do Tesouro: contas sem acesso ao ecrã. Precisa de motor.js e de DADOS.tesouro (dados/tesouro.json).
const TES=DADOS.tesouro, NOM=1000, DIA=864e5;
const diaUTC=t=>Date.UTC(...t.split('-').map((x,i)=>i===1?x-1:+x)), hojeUTC=(h=new Date())=>Date.UTC(h.getFullYear(),h.getMonth(),h.getDate());
const SEMCUSTOS={id:'0',nome:'Não contar custos',entrada:0,juros:0,reembolso:0,reembolsoBT:0,conta:0,cada:'ano'};
const custoDe=id=>TES.custos.find(c=>c.id===id)||SEMCUSTOS;
// Dias até ao vencimento. Os bilhetes contam a partir de hoje; as obrigações têm data marcada
const diasTit=(t,hoje)=>t.dias||Math.round((diaUTC(t.vence)-hoje)/DIA);
// Datas de juros de uma obrigação: de 6 em 6 meses, a contar do vencimento para trás. A primeira da lista já passou
function datasJuro(t,hoje){
  const [a,m,d]=t.vence.split('-').map(Number),L=[];
  for(let i=0;;i++){const x=Date.UTC(a,m-1-6*i,d);L.unshift(x);if(x<=hoje)return L}
}
const contaCustodia=(c,dias)=>c.conta*(c.cada==='mes'?Math.ceil(dias*12/365-1e-9):Math.ceil(dias/365-1e-9));
// Um título até ao dia H, com os custos do intermediário (IVA incluído). Os bilhetes repetem-se enquanto couberem.
// rj: taxa líquida anual a que se aplicam os juros recebidos pelo caminho; queda: pontos que as taxas descem nas renovações
function simTitulo(t,cap,hoje,{custo=SEMCUSTOS,rj=0,queda=0,H,corrido}={}){
  const iva=1+TES.iva/100,p=v=>v/100*iva,d=diasTit(t,hoje);H??=d;
  if(!(cap>=t.min)||d<=0||d>H)return null;
  let c=cap,juros=0,imposto=0,com=0,vezes=0,qtd=0,preco=0,x;
  if(t.tipo==='BT'){
    for(let k=0;k+d<=H;k+=d,vezes++){
      const r=Math.max(0,t.taxa-(vezes?queda:0))/100,pr=NOM/(1+r*d/365),n=Math.floor(c/(pr*(1+p(custo.entrada))));if(!n)break;
      const j=n*(NOM-pr),i=j*IAC,f=n*pr*p(custo.entrada)+n*NOM*p(custo.reembolsoBT);
      if(!vezes){qtd=n;preco=pr}juros+=j;imposto+=i;com+=f;c+=j-i-f;
    }
    x=vezes*d;
  }else{
    // Quem compra a meio do semestre paga ao Estado os juros já corridos e recebe depois o semestre inteiro
    const L=datasJuro(t,hoje),cup=NOM*t.taxa/200,ac=corrido??cup*(hoje-L[0])/(L[1]-L[0]);
    preco=NOM+ac;qtd=Math.floor(cap/(NOM*(1+p(custo.entrada))+ac));if(!qtd)return null;
    vezes=1;x=d;com=qtd*NOM*(p(custo.entrada)+p(custo.reembolso));c=cap-qtd*ac-com;
    for(const q of L.slice(1)){
      const b=qtd*cup,i=b*IAC,f=b*p(custo.juros),l=b-i-f;
      juros+=b;imposto+=i;com+=f;c+=l*Math.pow(1+rj,(d-(q-hoje)/DIA)/365);
    }
    juros-=qtd*ac;
  }
  const conta=contaCustodia(custo,x)*iva;com+=conta;c-=conta;
  return {t,cap,d,H,fim:x,vezes,qtd,preco,juros,imposto,custos:com,total:c,ganho:c-cap,semestre:t.tipo==='OT'?qtd*NOM*t.taxa/200*(1-IAC-p(custo.juros)):0};
}
// Refaz o percurso de um depósito com as taxas a descer `queda` pontos a partir da primeira renovação
function comQueda(cic,cap,queda){
  let c=cap;cic.forEach((k,i)=>{const ts=i?k.ts.map(r=>Math.max(0,r-queda)):k.ts;c+=juro(c,ts,k.d,k.d)*(1-IAC)});return c;
}
// Melhor depósito aberto a todos até ao dia H. Os dias que sobram no fim também se aplicam, para a comparação ser justa
function melhorBanco(cap,H,seg='p'){
  const L=[];
  for(const o of DPS)if(!o.novo&&!o.req&&!o.pc&&o.seg.includes(seg))for(const d of Object.keys(o.tx)){const s=simular(o,+d,cap,H,true,seg);if(s)L.push(s)}
  L.sort((a,b)=>Math.pow(b.total/cap,1/b.fim)-Math.pow(a.total/cap,1/a.fim));
  let m=null;
  for(const s of L.slice(0,15)){
    let cic=s.cic,t=s.fim,c=s.total;
    for(let g=0;g<4&&t<H;g++){const x=melhorNormal(c,H-t,seg);if(!x)break;cic=[...cic,...x.cic.map(k=>({...k,t:k.t+t}))];c=x.total;t+=x.fim}
    if(!m||c>m.total)m={...s,cic,fim:t,total:c,ganho:c-cap};
  }
  return m;
}
// Tesouro e banco para o mesmo valor e o mesmo tempo
function duelo(cap,H,hoje,{custo=SEMCUSTOS,aplica=true,queda=0,seg='p',banco}={}){
  banco??=melhorBanco(cap,H,seg);let bk=null;
  if(banco){const total=comQueda(banco.cic,cap,queda);bk={...banco,total,ganho:total-cap}}
  const rj=aplica&&bk?Math.pow(bk.total/cap,365/H)-1:0;
  const tit=TES.titulos.map(t=>simTitulo(t,cap,hoje,{custo,rj,queda,H})).filter(s=>s&&s.fim===H).sort((a,b)=>b.ganho-a.ganho)[0]||null;
  return {tit,banco:bk};
}
// Quantos pontos têm de descer os depósitos para o título passar à frente; null se não passar
function viragem(cap,H,hoje,o={}){
  const banco=melhorBanco(cap,H,o.seg);if(!banco||banco.cic.length<2)return null;
  for(let q=0;q<=12.001;q+=.1){const r=duelo(cap,H,hoje,{...o,queda:q,banco});if(!r.tit)return null;if(r.tit.ganho>=r.banco.ganho)return Math.round(q*10)/10}
  return null;
}
