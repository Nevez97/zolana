// Motor de cálculo: sem acesso ao ecrã, para poder servir também a app móvel. Precisa de DADOS (dados/*.json).
const DPS=DADOS.depositos, IAC=DADOS.imposto/100, INFL=DADOS.inflacao.valor/100, FGD=DADOS.garantia;
const GRANDES=DADOS.bancos.filter(b=>b.grupo==='sistemico').map(b=>b.nome), OUTROS=DADOS.bancos.filter(b=>b.grupo!=='sistemico').map(b=>b.nome);
const ULTIMA=DPS.map(o=>o.lido).sort().pop();
// Data do documento, quando o aviso a indica ("Ficha de março de 2023"), em meses
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mesDoc=o=>{const m=/(?:Ficha|Preçário) de ([a-zç]+) de (\d{4})/.exec(o.conf||'');return m&&MESES.includes(m[1])?m[2]*12+MESES.indexOf(m[1]):null};
// Avisos que dependem do dia: página do banco alterada ou documento com mais de 18 meses.
// Um depósito com pc está por confirmar: construir.mjs não o publica.
const avisos=hoje=>{const H=new Date(hoje),mes=H.getFullYear()*12+H.getMonth();for(const o of DPS){const a=o.rever?'O banco alterou a página: taxa em revisão':'',m=mesDoc(o);o.pc=!!(a||o.duv||m!=null&&mes-m>18);if(a)o.conf=[a,o.conf].filter(Boolean).join('. ')}};
// 0: aberto a esta pessoa; 1: pede uma condição que a pessoa não indicou; 2: taxa por confirmar
const grupo=(o,premium)=>o.pc?2:o.req&&!(o.req==='premium'&&premium)?1:0;
// tx: prazo em dias -> taxa anual bruta (%), lista de taxas por período, ou escalões [[montante mínimo, taxa],…]
// lev: 0 não permite, 1 perde todos os juros, 2 perde os juros do período, 3 perde parte dos juros, 4 sem penalização, 5 permite, penalização por confirmar
const LEV=['Não permite levantar antes','Levantar antes perde todos os juros','Levantar antes perde os juros do período','Levantar antes perde parte dos juros','Levantar antes sem penalização','Permite levantar antes, penalização por confirmar'];
const levTxt=o=>o.semlev?'Levantamento antecipado por confirmar':LEV[o.lev];
const permite=o=>o.lev>0&&!o.semlev;
// pag: quando o banco paga os juros. Sem pag, paga tudo no vencimento
const PAG={f:'No fim do prazo',i:'No início',d:'Todos os dias',w:'Todas as semanas',m:'Todos os meses',mi:'No início de cada mês',t:'Todos os trimestres'},PAGDIAS={d:1,w:7,m:365/12,mi:365/12,t:365/4};
// Taxas por período para um montante; null se o montante não é aceite
function taxas(o,d,cap,seg='p'){
  if(cap<(seg==='e'&&o.mine||o.min))return null;
  const t=o.tx[d];
  if(Array.isArray(t))return t;
  if(typeof t==='number')return [t];
  if(t.max&&cap>t.max)return null;
  const e=t.esc.filter(e=>cap>=e[0]).pop();
  return e?[].concat(e[1]):null;
}
const media=ts=>ts.reduce((a,b)=>a+b,0)/ts.length;
// Juro bruto acumulado ao dia x de um depósito de d dias
function juro(cap,ts,d,x){
  const p=d/ts.length;let j=0;
  ts.forEach((r,i)=>{j+=cap*r/100*Math.max(0,Math.min(p,x-i*p))/365});
  return j;
}
// Percurso até ao dia H: repete enquanto couber um prazo completo
// rep: false deixa parado; true renova o mesmo; uma função (capital, dias que sobram) devolve o depósito seguinte quando a oferta não se repete
function simular(o,d,cap,H,rep,seg='p'){
  if(d>H||!taxas(o,d,cap,seg))return null;
  const cic=[];let c=cap,t=0;
  while(t+d<=H){
    const ts=taxas(o,d,c,seg);if(!ts)break;
    cic.push({t,c,ts,d,o});c+=juro(c,ts,d,d)*(1-IAC);t+=d;
    if(!rep||o.novo&&!o.ren)break;
  }
  if(typeof rep==='function'&&o.novo&&!o.ren&&t<H){const x=rep(c,H-t);if(x&&x.ganho>0){for(const k of x.cic)cic.push({...k,t:k.t+t});c=x.total;t+=x.fim}}
  return {o,d,cap,H,cic,fim:t,total:c,ganho:c-cap,bruta:media(cic[0].ts),liq:media(cic[0].ts)*(1-IAC)};
}
// Converte o tempo escolhido em dias (ano de 365 dias)
const emDias=(n,u)=>u==='d'?n:u==='a'?n*365:Math.round(n*365/12);
// Linhas do extracto: um período de juros por linha
function extracto(s){
  return s.cic.flatMap(k=>{const p=k.d/k.ts.length;return k.ts.map((r,i)=>{const b=k.c*r/100*p/365;return{de:k.t+p*i,a:k.t+p*(i+1),cap:k.c,r,bruto:b,imp:b*IAC,liq:b*(1-IAC)}})});
}
// Melhor depósito aberto a todos (sem exigir dinheiro novo, cliente novo ou segmento) para um capital e um número de dias
function melhorNormal(cap,H,seg='p'){
  let m=null;
  for(const o of DPS)if(!o.novo&&!o.req&&!o.pc&&o.seg.includes(seg))for(const d of Object.keys(o.tx)){const x=simular(o,+d,cap,H,true,seg);if(x&&(!m||x.ganho>m.ganho))m=x}
  return m;
}
function valorEm(s,x){
  for(const k of s.cic)if(x<k.t+k.d)return k.c+juro(k.c,k.ts,k.d,x-k.t)*(1-IAC);
  return s.total;
}
