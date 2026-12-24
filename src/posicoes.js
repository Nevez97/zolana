// Contas da Carteira, sem acesso ao ecrã. Usa juro, media, IAC e FGD de motor.js.
// Depósito guardado: {id, b banco, n nome, cap capital, ts taxas anuais brutas por período, d dias, ini 'AAAA-MM-DD',
//   ren 'n' não renova | 'c' renova o capital e paga os juros | 't' renova com os juros, lev como em motor.js ou null, fim data em que foi levantado, rec juro líquido recebido nesse último período}
const diaDe=t=>Math.round(Date.parse(t+'T00:00:00Z')/864e5), textoDia=n=>new Date(n*864e5).toISOString().slice(0,10);
// Períodos do depósito até ao dia `ate`, incluindo o que está a decorrer nesse dia
function periodos(p,ate){
  const L=[],F=p.fim?diaDe(p.fim):Infinity;let t=diaDe(p.ini),c=p.cap;
  while(t<=ate&&t<F&&L.length<5000){
    const inteiro=juro(c,p.ts,p.d,p.d)*(1-IAC),v=t+p.d;
    if(F<v){L.push({ini:t,fim:F,cap:c,liq:p.rec??0,levantado:true});break}
    L.push({ini:t,fim:v,cap:c,liq:inteiro});
    if(p.ren==='n'||v===F)break;
    if(p.ren==='t')c+=inteiro;t=v;
  }
  return L;
}
// Quanto se recebe se levantar hoje. certo: false quando o banco não publica a penalização exacta
function levantarJa(p,k,x){
  const ac=juro(k.cap,p.ts,p.d,x)*(1-IAC),per=p.d/p.ts.length;
  if(p.lev===0)return{pode:false,valor:0,certo:true};
  if(p.lev===4)return{pode:true,valor:k.cap+ac,certo:true};
  if(p.lev===2)return{pode:true,valor:k.cap+juro(k.cap,p.ts,p.d,Math.floor(x/per)*per)*(1-IAC),certo:true};
  return{pode:true,valor:k.cap,certo:p.lev===1};
}
function posicao(p,hoje){
  const L=periodos(p,hoje),fechados=L.filter(k=>k.fim<=hoje),k=L.find(k=>k.fim>hoje),ini=diaDe(p.ini);
  const base={p,fechados,ganho:fechados.reduce((s,k)=>s+k.liq,0),ultimo:fechados.at(-1)};
  if(ini>hoje)return{...base,estado:'futuro',cap:p.cap,vence:ini+p.d};
  if(!k)return{...base,estado:p.fim?'levantado':'vencido',vence:base.ultimo.fim};
  const x=hoje-k.ini;
  return{...base,estado:'curso',cap:k.cap,ini:k.ini,vence:k.fim,faltam:k.fim-hoje,acumulado:juro(k.cap,p.ts,p.d,x)*(1-IAC),juroFim:k.liq,noFim:k.cap+k.liq,ja:levantarJa(p,k,x)};
}
function carteira(deps,hoje){
  const P=deps.map(p=>posicao(p,hoje)),curso=P.filter(x=>x.estado==='curso').sort((a,b)=>a.vence-b.vence),soma=(l,f)=>l.reduce((s,x)=>s+f(x),0);
  const ganhos=P.flatMap(x=>x.fechados.map(k=>({b:x.p.b,dia:k.fim,liq:k.liq}))).filter(g=>g.liq);
  const bancos={};
  for(const x of P){const b=bancos[x.p.b]??={b:x.p.b,ganho:0,aplicado:0,acumulado:0,n:0};b.ganho+=x.ganho;if(x.estado==='curso'){b.aplicado+=x.cap;b.acumulado+=x.acumulado;b.n++}}
  // Juros que ainda vão cair nos próximos 365 dias, contando as renovações que a pessoa indicou
  const previstos=P.flatMap(x=>periodos(x.p,hoje+365).filter(k=>k.fim>hoje&&k.fim<=hoje+365).map(k=>({b:x.p.b,dia:k.fim,liq:k.liq})));
  const pode=curso.filter(x=>x.ja.pode),aplicado=soma(curso,x=>x.cap);
  return{P,curso,ganhos,previstos,bancos:Object.values(bancos).sort((a,b)=>b.ganho-a.ganho||b.aplicado-a.aplicado),
    aplicado,acumulado:soma(curso,x=>x.acumulado),ganho:soma(ganhos,g=>g.liq),noFim:soma(curso,x=>x.noFim),
    ja:soma(pode,x=>x.ja.valor),preso:soma(curso.filter(x=>!x.ja.pode),x=>x.cap),jaCerto:pode.every(x=>x.ja.certo),
    taxa:aplicado?soma(curso,x=>x.cap*media(x.p.ts))/aplicado*(1-IAC):0,
    acimaFgd:Object.values(bancos).filter(b=>b.aplicado+b.acumulado>FGD).map(b=>b.b)};
}
// Soma dos ganhos desde o início do mês, do ano, ou dos últimos 12 meses
function ganhosEm(ganhos,hoje,q){
  const t=textoDia(hoje),de=q==='mes'?diaDe(t.slice(0,8)+'01'):q==='ano'?diaDe(t.slice(0,5)+'01-01'):q==='12m'?hoje-364:-Infinity;
  return ganhos.filter(g=>g.dia>=de&&g.dia<=hoje);
}
// 6 meses para trás e 6 para a frente, com o recebido e o previsto
function porMes(ganhos,previstos,hoje,antes=6,depois=6){
  const [a,m]=textoDia(hoje).split('-').map(Number),L=[];
  for(let i=-antes;i<=depois;i++){const d=new Date(Date.UTC(a,m-1+i,1));L.push({mes:d.toISOString().slice(0,7),recebido:0,previsto:0,agora:i===0})}
  const em=Object.fromEntries(L.map(x=>[x.mes,x]));
  for(const g of ganhos){const x=em[textoDia(g.dia).slice(0,7)];if(x)x.recebido+=g.liq}
  for(const g of previstos){const x=em[textoDia(g.dia).slice(0,7)];if(x)x.previsto+=g.liq}
  return L;
}
