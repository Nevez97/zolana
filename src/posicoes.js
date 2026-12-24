// Contas da Carteira, sem acesso ao ecrã. Usa juro, media, IAC e FGD de motor.js.
// Depósito guardado: {id, b banco, n nome, cap capital, ts taxas anuais brutas por período, d dias, ini 'AAAA-MM-DD',
//   ren 'n' não renova | 'c' renova o capital e paga os juros | 't' renova com os juros, pag como em motor.js, lev como em motor.js ou null,
//   fim data em que foi levantado, rec juro líquido recebido nesse último período}
const diaDe=t=>Math.round(Date.parse(t+'T00:00:00Z')/864e5), textoDia=n=>new Date(n*864e5).toISOString().slice(0,10);
// Depósitos guardados antes de haver pag usam o que o site sabe desse depósito
const pagDe=p=>p.pag??DPS.find(o=>o.b===p.b&&o.n===p.n)?.pag??'f';
// Juros pagos durante o prazo já saíram do depósito: só o capital se renova
const renDe=p=>p.ren==='t'&&pagDe(p)!=='f'?'c':p.ren;
// Pagamentos de juros líquidos de um período que começa no dia t. O banco pode pagar um ou dois dias antes ou depois
function pagamentos(p,cap,t){
  const q=pagDe(p),n=PAGDIAS[q]?Math.max(1,Math.round(p.d/PAGDIAS[q])):1,cedo=q==='i'||q==='mi',ate=i=>juro(cap,p.ts,p.d,p.d*i/n)*(1-IAC);
  return Array.from({length:n},(_,i)=>({dia:t+Math.round(p.d*(cedo?i:i+1)/n),liq:ate(i+1)-ate(i)}));
}
// Períodos do depósito até ao dia `ate`, incluindo o que está a decorrer nesse dia
function periodos(p,ate){
  const L=[],F=p.fim?diaDe(p.fim):Infinity;let t=diaDe(p.ini),c=p.cap;
  while(t<=ate&&t<F&&L.length<5000){
    const pagos=pagamentos(p,c,t),inteiro=juro(c,p.ts,p.d,p.d)*(1-IAC),v=t+p.d;
    if(F<v){
      // Ao levantar, o banco acerta a diferença entre o que já pagou e o total deste período
      const antes=pagos.filter(g=>g.dia<F),ja=antes.reduce((s,g)=>s+g.liq,0),liq=p.rec??ja;
      L.push({ini:t,fim:F,cap:c,liq,levantado:true,pagos:[...antes,{dia:F,liq:liq-ja}]});break}
    L.push({ini:t,fim:v,cap:c,liq:inteiro,pagos});
    if(p.ren==='n'||v===F)break;
    if(renDe(p)==='t')c+=inteiro;t=v;
  }
  return L;
}
// Quanto se recebe se levantar hoje, descontando os juros que o banco já pagou. certo: false quando não se sabe a penalização exacta
function levantarJa(p,k,x,recebido){
  const n=PAGDIAS[pagDe(p)]?k.pagos.length:p.ts.length,per=p.d/n,J=p.lev===4?x:p.lev===2?Math.floor(x/per)*per:0;
  if(p.lev===0)return{pode:false,valor:0,certo:true};
  return{pode:true,valor:k.cap+juro(k.cap,p.ts,p.d,J)*(1-IAC)-recebido,certo:p.lev===4||p.lev===2||p.lev===1&&!recebido};
}
function posicao(p,hoje){
  const L=periodos(p,hoje),fechados=L.filter(k=>k.fim<=hoje),k=L.find(k=>k.fim>hoje),ini=diaDe(p.ini);
  const ganhos=L.flatMap(k=>k.pagos).filter(g=>g.dia<=hoje);
  const base={p,fechados,ganhos,ganho:ganhos.reduce((s,g)=>s+g.liq,0),ultimo:fechados.at(-1)};
  if(ini>hoje)return{...base,estado:'futuro',cap:p.cap,vence:ini+p.d};
  if(!k)return{...base,estado:p.fim?'levantado':'vencido',vence:base.ultimo.fim};
  const x=hoje-k.ini,recebido=k.pagos.filter(g=>g.dia<=hoje).reduce((s,g)=>s+g.liq,0);
  return{...base,estado:'curso',cap:k.cap,ini:k.ini,vence:k.fim,faltam:k.fim-hoje,// acumulado: já rendeu e ainda não foi pago; noFim: o que falta receber até ao fim, com o capital
    recebido,prox:k.pagos.find(g=>g.dia>hoje),acumulado:Math.max(0,juro(k.cap,p.ts,p.d,x)*(1-IAC)-recebido),juroFim:k.liq,noFim:k.cap+k.liq-recebido,ja:levantarJa(p,k,x,recebido)};
}
function carteira(deps,hoje){
  const P=deps.map(p=>posicao(p,hoje)),curso=P.filter(x=>x.estado==='curso').sort((a,b)=>a.vence-b.vence),soma=(l,f)=>l.reduce((s,x)=>s+f(x),0);
  const ganhos=P.flatMap(x=>x.ganhos.map(g=>({b:x.p.b,...g}))).filter(g=>g.liq);
  const bancos={};
  for(const x of P){const b=bancos[x.p.b]??={b:x.p.b,ganho:0,aplicado:0,acumulado:0,n:0};b.ganho+=x.ganho;if(x.estado==='curso'){b.aplicado+=x.cap;b.acumulado+=x.acumulado;b.n++}}
  // Juros que ainda vão cair nos próximos 365 dias, contando as renovações que a pessoa indicou
  const previstos=P.flatMap(x=>periodos(x.p,hoje+365).flatMap(k=>k.pagos).filter(g=>g.dia>hoje&&g.dia<=hoje+365).map(g=>({b:x.p.b,...g})));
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
// Notificações: primeiro o que está a vencer, depois da mais recente para a mais antiga. k identifica cada uma, para se saber quais já foram lidas
// tipo: vence (a 15 e a 3 dias) | venceu | juros (pagos durante o prazo) | taxas (o banco mudou) | garantia (acima do fundo)
// deps null: pessoa sem login, que só vê as mudanças de taxas
function notificacoes(deps,hoje,mudancas){
  const N=[];
  for(const p of deps||[]){
    if(p.fim)continue;
    const x=posicao(p,hoje),marco=x.estado!=='curso'?0:x.faltam<=3?3:x.faltam<=15&&p.d>15?15:0;
    if(marco)N.push({k:`${p.id}:${x.vence}:${marco}`,tipo:'vence',b:p.b,dia:Math.max(x.ini,x.vence-marco),x});
    for(const c of periodos(p,hoje)){
      if(c.fim<=hoje&&hoje-c.fim<=30)N.push({k:`${p.id}:${c.fim}:fim`,tipo:'venceu',b:p.b,dia:c.fim,x,c});
      if(pagDe(p)!=='d')for(const g of c.pagos)if(g.dia<=hoje&&hoje-g.dia<=30&&g.dia<c.fim)N.push({k:`${p.id}:${g.dia}:juros`,tipo:'juros',b:p.b,dia:g.dia,x,liq:g.liq});
    }
  }
  const meus=deps&&new Set(deps.map(p=>p.b)),T={};
  for(const m of mudancas||[]){const dia=diaDe(m.data);if(hoje-dia<=60&&(!meus||meus.has(m.banco)))(T[`tx:${m.data}:${m.banco}`]??={k:`tx:${m.data}:${m.banco}`,tipo:'taxas',b:m.banco,dia,m:[]}).m.push(m)}
  N.push(...Object.values(T));
  if(deps)for(const b of carteira(deps,hoje).acimaFgd)N.push({k:'fgd:'+b,tipo:'garantia',b,dia:null});
  return N.sort((a,b)=>(b.tipo==='vence')-(a.tipo==='vence')||(b.dia??0)-(a.dia??0));
}
