// Rotina de actualização: lê a fonte de cada depósito, confirma as datas e aplica só mudanças de taxa inequívocas.
// node robo/correr.mjs            actualiza dados/ e robo/estado.json
// node robo/correr.mjs --ensaio   só mostra o relatório
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {comparar} from './extrair.mjs';import {ler as lerRede,fechar,Ilegivel} from './ler.mjs';
const pc=v=>String(v).replace('.',',')+'%';
export const MAX_NOVAS=15;

// Núcleo sem ficheiros: recebe os dados e uma função de leitura, devolve tudo o que mudou
export async function actualizar({depositos,estado,historico,hoje,ler}){
  depositos=structuredClone(depositos);estado=structuredClone(estado);historico=structuredClone(historico);
  const R=[],novas=[];
  for(const o of depositos){
    const e=estado[o.id]??={};let r;
    // Se alguém corrigiu ou confirmou este depósito à mão, a marca antiga deixa de valer
    const tx=JSON.stringify(o.tx),base=e.marca&&e.tx===tx&&!(e.lido&&o.lido>e.lido)?e.marca:null;
    // ur é uma segunda fonte oficial, para quando a página normal recusa a leitura ou não mostra as taxas
    for(const u of [o.ur,o.u].filter(Boolean))try{
      if(r&&r.estado!=='rever'&&r.estado!=='ilegivel')break;
      const f=await ler(u);r=comparar(f.texto,base,o.tx,{nome:o.n});
      // Há PDF em que juntar os pedaços pela posição cola células vizinhas: tenta também com tudo separado
      if(r.estado==='rever'&&f.solto){const x=comparar(f.solto,base,o.tx,{nome:o.n});if(x.estado!=='rever')r=x}
      if(r.estado==='rever'&&f.comJs){const t=await f.comJs();if(t){const x=comparar(t,base,o.tx,{nome:o.n});if(x.estado!=='rever')r=x}}
    }catch(x){if(!(x instanceof Ilegivel))throw x;r??={estado:'ilegivel',motivo:x.message}}
    // Um número que também está escrito no nome ou nas notas obriga a rever o texto
    if(r.estado==='nova'){const m=r.mudancas.find(m=>new RegExp('(^|[^\\d,])'+String(m.de).replace('.',',')+'(?![\\d]|,\\d)').test(`${o.n} ${o.obs||''} ${o.conf||''}`));if(m)r={estado:'rever',motivo:`${pc(m.de)} passou a ${pc(m.para)}, mas o valor também está no nome ou nas notas`}}
    // Sem marca anterior não houve mudança: a fonte é que não se deixa ler sozinha
    if(r.estado==='rever'&&!base)r={estado:'ilegivel',motivo:r.motivo};
    if(r.estado==='nova')novas.push({o,e,r});
    else if(r.estado==='confirmada'){o.lido=hoje;delete o.rever;Object.assign(e,{marca:r.marca,tx,lido:hoje,falhas:0});delete e.motivo}
    else{if(r.estado==='rever')o.rever=true;e.falhas=(e.falhas||0)+1;e.novo=e.motivo!==r.motivo;e.motivo=r.motivo}
    R.push({o,...r,falhas:e.falhas,recente:!!e.novo});delete e.novo;
  }
  // Demasiadas mudanças de uma vez é sinal de erro de leitura
  const travao=novas.length>MAX_NOVAS;
  for(const {o,e,r} of novas){
    const l=R.find(x=>x.o===o);
    if(travao){o.rever=true;l.estado='rever';l.motivo='demasiadas mudanças no mesmo dia';l.recente=true;continue}
    for(const m of r.mudancas)historico.push({data:hoje,id:o.id,banco:o.b,nome:o.n,de:m.de,para:m.para});
    o.tx=r.tx;o.lido=hoje;delete o.rever;Object.assign(e,{marca:r.marca,tx:JSON.stringify(o.tx),lido:hoje,falhas:0});delete e.motivo;
  }
  return {depositos,estado,historico,R};
}
export function relatorio(R,hoje){
  const de=s=>R.filter(x=>x.estado===s),li=x=>`- ${x.o.b}, ${x.o.n}: `,s=[];
  s.push(`Leitura de ${hoje.split('-').reverse().join('/')}: ${de('confirmada').length} confirmados, ${de('nova').length} com taxa nova, ${de('rever').length} para rever, ${de('ilegivel').length} sem leitura automática.`);
  if(de('nova').length)s.push('','## Taxas alteradas no site',...de('nova').map(x=>li(x)+x.mudancas.map(m=>`${pc(m.de)} para ${pc(m.para)}`).join(', ')+` ([fonte](${x.o.u}))`));
  if(de('rever').length)s.push('','## Para rever (o site mantém a taxa antiga, com aviso)',...de('rever').map(x=>li(x)+x.motivo+` ([fonte](${x.o.u}))`));
  if(de('ilegivel').length)s.push('','## Sem leitura automática (leitura assistida)',...de('ilegivel').map(x=>li(x)+x.motivo+(x.falhas>=3?`, ${x.falhas} vezes seguidas`:'')));
  return s.join('\n')+'\n';
}
export function escrever(f,obj,chave){
  const l=chave?obj[chave]:obj,linhas=l.map(x=>'  '+JSON.stringify(x)).join(',\n');
  fs.writeFileSync(f,l.length?(chave?`{\n "${chave}": [\n${linhas}\n ]\n}\n`:`[\n${linhas}\n]\n`):chave?`{\n "${chave}": []\n}\n`:'[]\n');
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const P=p=>path.join(import.meta.dirname,'..',p),J=(p,d)=>fs.existsSync(P(p))?JSON.parse(fs.readFileSync(P(p),'utf8')):d;
  const hoje=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Luanda'}).format(new Date());
  const x=await actualizar({depositos:J('dados/depositos.json').depositos,estado:J('robo/estado.json',{}),historico:J('dados/historico.json',[]),hoje,ler:lerRede});
  await fechar();
  const t=relatorio(x.R,hoje);console.log(t);
  if(!process.argv.includes('--ensaio')){
    escrever(P('dados/depositos.json'),{depositos:x.depositos},'depositos');escrever(P('dados/historico.json'),x.historico);
    fs.writeFileSync(P('robo/estado.json'),JSON.stringify(x.estado,null,1)+'\n');fs.writeFileSync(P('robo/relatorio.md'),t);
  }
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`avisar=${x.R.some(r=>r.estado==='nova'||r.estado==='rever'&&r.recente)}\n`);
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,t);
}
