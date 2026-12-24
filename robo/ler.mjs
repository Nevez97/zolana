// Vai buscar o texto de uma página ou PDF de um banco. Lê devagar, identifica-se e respeita o robots.txt.
// Se o banco recusar a leitura automática, não se contorna: fica para a leitura assistida.
import {textoDeHtml} from './extrair.mjs';
const AGENTE='ZolanaBot/1.0 (comparador de depositos a prazo)',PAUSA=+(process.env.PAUSA??1500);
const espera=ms=>new Promise(r=>setTimeout(r,ms)),ultima=new Map(),robots=new Map(),guardado=new Map();
export class Ilegivel extends Error{}

async function pede(url,tentativas=2){
  const host=new URL(url).host;let erro;
  for(let i=0;i<tentativas;i++){
    const falta=(ultima.get(host)||0)+PAUSA-Date.now();if(falta>0)await espera(falta);
    ultima.set(host,Date.now());
    try{
      const r=await fetch(url,{headers:{'User-Agent':AGENTE,'Accept-Language':'pt'},signal:AbortSignal.timeout(45000)});
      if(r.status>=500){erro=new Ilegivel('erro '+r.status+' no site do banco');continue}
      return r;
    }catch(e){erro=new Ilegivel('sem ligação ao site: '+(e.cause?.code||e.name))}
  }
  throw erro;
}
// Leitura simples do robots.txt: grupo ZolanaBot, ou o grupo geral
export function permitido(txt,caminho,nome='zolanabot'){
  const grupos=[];let g=null,regras=false;
  for(const l of txt.split(/\r?\n/)){
    const m=l.replace(/#.*/,'').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);if(!m)continue;const k=m[1].toLowerCase();
    if(k==='user-agent'){if(!g||regras){g={ag:[],r:[]};grupos.push(g);regras=false}g.ag.push(m[2].toLowerCase())}
    else if((k==='allow'||k==='disallow')&&g){regras=true;if(m[2])g.r.push([k==='allow',m[2]])}
  }
  const meu=grupos.filter(x=>x.ag.includes(nome)),usa=(meu.length?meu:grupos.filter(x=>x.ag.includes('*'))).flatMap(x=>x.r);
  const bate=p=>new RegExp('^'+p.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\\$$/,'$')).test(caminho);
  const r=usa.filter(([,p])=>bate(p)).sort((a,b)=>b[1].length-a[1].length||b[0]-a[0])[0];
  return r?r[0]:true;
}
async function pode(url){
  const u=new URL(url);
  if(!robots.has(u.origin))robots.set(u.origin,(async()=>{try{const r=await pede(u.origin+'/robots.txt',1);return r.ok&&!/html/.test(r.headers.get('content-type')||'')?await r.text():''}catch{return''}})());
  return permitido(await robots.get(u.origin),u.pathname+u.search);
}
// Um número decimal completo nunca se cola ao que vem antes.
// Junta os pedaços de texto de um PDF pela posição: nas tabelas, "6,04%" vem muitas vezes partido em "6" e ",04%"
export function juntar(itens){
  let t='',a=null;
  for(const i of itens){
    if(!i.str){if(i.hasEOL)a=null;continue}
    if(a){const alto=Math.abs(i.transform[3])||Math.abs(i.transform[0])||10,junto=Math.abs(i.transform[5]-a.y)<alto*.3&&Math.abs(i.transform[4]-a.x)<alto*.12&&!(/[\d%)]$/.test(t)&&/^\d+[.,]\d/.test(i.str));if(!junto)t+=' '}
    t+=i.str;a=i.hasEOL?null:{x:i.transform[4]+i.width,y:i.transform[5]};if(!a)t+=' ';
  }
  return t;
}
export async function textoDePdf(bytes){
  const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const tarefa=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,verbosity:0}),doc=await tarefa.promise;let t='',solto='';
  for(let p=1;p<=doc.numPages;p++){const c=await (await doc.getPage(p)).getTextContent();t+=' '+juntar(c.items);solto+=' '+c.items.map(i=>i.str).join(' ')}
  await tarefa.destroy();return {texto:t,solto};
}
// Páginas que só mostram as taxas depois de correr JavaScript
let nav;
async function textoNoChrome(url){
  try{const {chromium}=await import('playwright-core');nav??=await chromium.launch({channel:'chrome'})}catch{return null}
  const p=await nav.newPage({userAgent:AGENTE});
  try{const r=await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000});if(!r?.ok())return null;await p.waitForTimeout(4000);return await p.evaluate(()=>document.body.innerText)}catch{return null}finally{await p.close()}
}
export const fechar=()=>nav?.close();

export function ler(url){
  if(!guardado.has(url))guardado.set(url,(async()=>{
    if(!await pode(url))throw new Ilegivel('o robots.txt do banco não permite');
    const r=await pede(url);
    if(!r.ok)throw new Ilegivel(r.status===404||r.status===410?'a página já não existe':'o site recusou a leitura: '+r.status);
    const b=await r.arrayBuffer(),pdf=/pdf/.test(r.headers.get('content-type')||'')||Buffer.from(b,0,Math.min(5,b.byteLength)).toString()==='%PDF-';
    if(pdf){let p;try{p=await textoDePdf(b)}catch{throw new Ilegivel('PDF que não abre')}if(p.texto.trim().length<200)throw new Ilegivel('PDF sem texto (é uma imagem)');return p}
    let feito;
    return{texto:textoDeHtml(new TextDecoder(/charset=([\w-]+)/i.exec(r.headers.get('content-type')||'')?.[1]||'utf-8').decode(b)),comJs:()=>feito??=process.env.SEM_CHROME?Promise.resolve(null):textoNoChrome(url)};
  })());
  return guardado.get(url);
}
