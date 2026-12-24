// Símbolos e logótipos dos bancos. i: símbolo, l: logótipo completo, f: cor de fundo.
const LOGOS=Object.fromEntries(DADOS.bancos.map(b=>[b.nome,{i:b.simbolo,l:b.logotipo,f:b.fundo}]));
const icone=(b,c='')=>LOGOS[b]?`<span class="bi ${c}"><img src="${LOGOS[b].i}" alt=""></span>`:`<span class="bi ini ${c}" aria-hidden="true">${b.replace('Banco ','')[0]}</span>`;
const logotipo=b=>LOGOS[b]?`<img class="bl" src="${LOGOS[b].l}" style="background:${LOGOS[b].f}" alt="${b}">`:'';
const dataPt=t=>t.split('-').reverse().join('/');
{
const $=i=>document.getElementById(i), nf=new Intl.NumberFormat('pt-PT',{maximumFractionDigits:0,useGrouping:'always'}), kz=v=>nf.format(Math.round(v)).replace(/\./g,' ')+' Kz', pc=v=>v.toLocaleString('pt-PT',{maximumFractionDigits:2})+'%';
const HOR=[[91,'3 meses'],[183,'6 meses'],[365,'1 ano'],[730,'2 anos'],[1095,'3 anos'],[1825,'5 anos'],[3650,'10 anos']], TPS=[7,15,30,61,91,122,152,183,274,365,456,548,730,1095,1460,1825,2190,2555,2920,3285,3650], semP={q:'',bk:'',tmin:0,ref:false,lev:false,novo:false}, VAL=[[1e5,'100 mil'],[5e5,'500 mil'],[1e6,'1 milhão'],[5e6,'5 milhões'],[5e7,'50 milhões']];
let S={v:1e6,h:365,seg:'p',prem:false,ord:'g',venc:'r',...semP,sel:null,tudo:false,ab:''};
try{Object.assign(S,JSON.parse(localStorage.getItem('zolana')||'{}'))}catch{}
if(S.bk&&!DPS.some(o=>o.b===S.bk))S.bk='';
const key=s=>s.o.id+'|'+s.d, cores=['var(--hot)','var(--c2)','var(--c3)'], tracos=['','11 5','3 4'], estilos=['solid','dashed','dotted'];
$('bk').innerHTML='<option value="">Todos</option>'+[...new Set(DPS.map(o=>o.b))].sort((a,b)=>a.localeCompare(b,'pt')).map(b=>`<option>${b}</option>`).join('');
document.querySelectorAll('.ul').forEach(e=>e.textContent=ULTIMA.split('-').reverse().join('/'));
const btB=b=>DPS.some(o=>o.b===b)?`<button type="button" data-bk="${b}">${icone(b)}${b}</button>`:`<div class="sd">${icone(b)}${b}<small>${DADOS.bancos.find(x=>x.nome===b).semPublico?'Sem depósitos ao público':'Sem taxas confirmadas'}</small></div>`;
$('bks').innerHTML='<button type="button" data-bk=""><span class="bi td"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg></span>Todos</button>'+GRANDES.map(btB).join('');$('bks2').innerHTML=OUTROS.map(btB).join('');
$('vals').innerHTML=VAL.map(([v,t])=>`<button data-v="${v}">${t}</button>`).join('');
$('hors').innerHTML=HOR.map(([h,t])=>`<button data-h="${h}">${t}</button>`).join('');
$('fd').open=matchMedia('(min-width:1001px)').matches;
$('tempo').max=TPS.length-1;
$('src-n').textContent=`Ver as fontes dos ${DPS.length} depósitos`;
$('src').tBodies[0].innerHTML=DPS.map(o=>`<tr><td><span class="cel">${icone(o.b,'s')}<a href="${o.u}">${o.b}, ${o.n}</a></span></td><td>${kz(o.min)}${o.mine?` (empresas ${kz(o.mine)})`:''}</td><td>${Object.keys(o.tx).join(', ')} dias</td><td>${[o.conf&&`<span class="warn">${o.conf}</span>`,o.novo,o.obs].filter(Boolean).join('. ')||'Taxa na página do banco'}. Lido a ${dataPt(o.lido)}</td></tr>`).join('');
const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Tipo de cliente: t todos, p particulares, e empresas. Em "todos", cada depósito é calculado como particular, salvo os que são só para empresas
const segDe=o=>S.seg!=='t'?S.seg:o.seg==='e'?'e':'p', soPara=o=>S.seg==='p'?'':{p:'Só particulares',e:'Só empresas'}[o.seg]||'';
const passa=o=>(S.seg==='t'||o.seg.includes(S.seg))&&(!S.bk||o.b===S.bk)&&(!S.lev||permite(o))&&(!S.novo||!o.novo)&&(!S.ref||o.ref===1)&&norm(o.b+' '+o.n).includes(norm(S.q.trim()));
const nomeD=d=>{if(d<30)return d+' dias';const m=Math.round(d*12/365);return m%12?m+(m===1?' mês':' meses'):m/12+(m===12?' ano':' anos')}, nomeH=()=>nomeD(S.h), gr=o=>grupo(o,S.prem&&S.seg!=='e');
const GRUPO=['','Pedem uma condição especial'], condicao=o=>[soPara(o),o.req==='premium'&&'Só para clientes Premium',o.novo,o.conf].filter(Boolean);
const modo=o=>S.venc==='i'?false:S.venc==='r'?true:(c,h)=>melhorNormal(c,h,segDe(o));
let lista=[];
const minDe=o=>segDe(o)==='e'&&o.mine||o.min;
function draw(){
  try{localStorage.setItem('zolana',JSON.stringify(S))}catch{}
  for(const i of['ord','bk','venc','tmin'])$(i).value=S[i];
  if(document.activeElement!==$('q'))$('q').value=S.q;
  $('ref').checked=S.ref;$('tmin-o').textContent=pc(+S.tmin);$('tempo-o').textContent='Daqui a '+nomeH();$('w-pr').hidden=S.seg==='e';
  $('tempo').value=TPS.reduce((m,t,i)=>Math.abs(t-S.h)<Math.abs(TPS[m]-S.h)?i:m,0);$('tempo').setAttribute('aria-valuetext',nomeH());
  $('lev').checked=S.lev;$('novo').checked=S.novo;
  if(document.activeElement!==$('valor'))$('valor').value=S.v?nf.format(S.v).replace(/\./g,' '):'';
  document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===S.v));
  document.querySelectorAll('[data-h]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.h===S.h));
  document.querySelectorAll('[data-bk]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bk===S.bk));
  document.querySelectorAll('[data-seg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.seg===S.seg));
  document.querySelectorAll('[data-pr]').forEach(b=>b.setAttribute('aria-pressed',!!+b.dataset.pr===S.prem));
  const of=DPS.filter(passa);
  const cmp={g:(a,b)=>b.ganho-a.ganho||a.d-b.d,t:(a,b)=>b.bruta-a.bruta||b.ganho-a.ganho,d:(a,b)=>a.d-b.d||b.ganho-a.ganho,m:(a,b)=>minDe(a.o)-minDe(b.o)||b.ganho-a.ganho}[S.ord]||(()=>0);
  // Uma linha por depósito, com o prazo que melhor serve a ordenação escolhida
  lista=of.map(o=>Object.keys(o.tx).map(d=>simular(o,+d,S.v,S.h,modo(o),segDe(o))).filter(x=>x&&x.bruta>=S.tmin).sort(cmp)[0]).filter(Boolean).sort((a,b)=>gr(a.o)-gr(b.o)||cmp(a,b));
  const tres=lista.filter(s=>!gr(s.o)).sort((a,b)=>b.ganho-a.ganho||a.d-b.d).slice(0,3),top=tres[0];
  const alvo=S.v*(Math.pow(1+INFL,S.h/365)-1);
  $('best').innerHTML=top?`<div class="bh"><span>O melhor para ti em ${nomeH()}</span>${logotipo(top.o.b)}</div><div class="big">+${kz(top.ganho)}</div><p style="margin:0"><b>${top.o.b}, ${top.o.n}</b></p>${condicao(top.o).map(t=>`<p class="sm warn" style="margin:4px 0 0">${t}</p>`).join('')}<dl><div><dt>Prazo</dt><dd>${top.d} dias${top.cic.length>1?`, ${top.cic.length} vezes`:''}</dd></div><div><dt>Taxa anual bruta</dt><dd>${pc(top.bruta)}</dd></div><div><dt>Ficas com</dt><dd>${kz(top.total)}</dd></div><div><dt>Levantar antes</dt><dd>${top.o.semlev?'Por confirmar':top.o.lev?'Permite':'Não permite'}</dd></div></dl><p class="sm mut">${top.ganho>=alvo?'Fica acima da inflação':'Fica abaixo da inflação'}: a ${pc(INFL*100)} ao ano, precisavas de ganhar ${kz(alvo)} para manter o poder de compra.${S.v>FGD?' O fundo de garantia só cobre até 12 500 000 Kz por pessoa em cada banco.':''}</p><button type="button" class="cta" id="b-sim" data-s="${key(top)}">Simular este depósito</button><div style="text-align:center;margin-top:8px"><button type="button" class="lnk" id="b-lista">Ver todos os depósitos</button></div>`
  :`<div class="big" style="font-size:30px">${lista.length?'Sem ofertas abertas para o teu caso':'Sem ofertas para esta escolha'}</div><p>${lista.length?'Na lista em baixo há depósitos que pedem uma condição especial.':falta(of)}</p>`;
  $('prox').innerHTML=tres.length>1?`<h3>${tres.length===3?'Os outros dois melhores':'O segundo melhor'} para ti</h3><div class="dois">`+tres.slice(1).map(s=>`<div class="pr">${icone(s.o.b)}<b>${s.o.b}, ${s.o.n}</b><strong>+${kz(s.ganho)}</strong><div class="track"><i style="width:${s.ganho/top.ganho*100}%"></i></div><span class="sm">${s.d} dias a ${pc(s.bruta)}${s.cic[0].ts.length>1?' em média':''}${s.cic.length>1?`, ${s.cic.length} vezes`:''}${condicao(s.o).map(t=>`<span class="tag warn">${t}</span>`).join('')}</span><button type="button" class="lnk" data-s="${key(s)}" aria-label="Simular ${s.o.b}, ${s.o.n}">Simular</button></div>`).join('')+'</div>':'';
  $('cont').textContent=`${lista.length} ${lista.length===1?'depósito':'depósitos'}`;
  $('sub').textContent=`Ganho líquido de ${kz(S.v)} em ${nomeH()}, depois de 10% de imposto.${S.h>365?' É uma projecção: supõe que as taxas de hoje não mudam nas renovações.':''}`;
  const mx=Math.max(...lista.map(s=>s.ganho),1), vis=S.tudo?lista:lista.slice(0,10);
  let sel=(S.sel||[]).filter(k=>lista.some(s=>key(s)===k));
  if(!S.sel){const v=[];for(const s of lista)if(v.length<3&&!v.some(x=>x.o.b===s.o.b))v.push(s);sel=v.map(key)}
  $('rank').innerHTML=vis.map((s,i)=>{const k=key(s),g=gr(s.o),ab=S.ab===s.o.id,n=s.cic.filter(c=>c.o===s.o).length,tr=s.cic.find(c=>c.o!==s.o);return`${g&&(!i||gr(vis[i-1].o)!==g)?`<li class="gh"><h3>${GRUPO[g]}</h3></li>`:''}<li class="row"><span class="n">${g?'':i+1}</span>${icone(s.o.b)}<b class="nm">${s.o.b}, ${s.o.n}</b><div class="gain">+${kz(s.ganho)}</div><div class="track"><i style="width:${s.ganho/mx*100}%"></i></div><div class="meta">${s.d} dias a ${pc(s.bruta)}${s.cic[0].ts.length>1?' em média':''}${n>1?`, ${n} vezes`:''}${condicao(s.o).map(t=>`<span class="tag warn">${t}</span>`).join('')}${tr?`<span class="tag">Depois passa para ${tr.o.b}, ${tr.o.n}</span>`:S.h-s.fim>=30?`<span class="tag">Parado a partir do dia ${s.fim}</span>`:''}</div><div class="lq">${pc(s.liq)} líquida</div><div class="ac"><button type="button" class="lnk" data-ab="${s.o.id}" id="ab-${s.o.id}" aria-expanded="${ab}">${ab?'Fechar detalhes':'Ver detalhes'}</button><label><input type="checkbox" id="c-${s.o.id}-${s.d}" data-k="${k}" aria-label="Comparar ${s.o.b} ${s.o.n}" ${S.sel&&sel.includes(k)?'checked':''} ${S.sel&&!sel.includes(k)&&sel.length>=3?'disabled':''}>Comparar</label></div>${ab?detalhe(s):''}</li>`}).join('')||`<li class="row vaz"><img class="fig" src="${document.querySelector('.cf img[width="300"]').src}" width="300" height="402" alt=""><span>${falta(of)}</span><button type="button" data-limpa>Limpar filtros</button></li>`;
  $('mais').hidden=lista.length<=10;$('mais').textContent=S.tudo?'Mostrar só as 10 primeiras':`Mostrar todas as ${lista.length}`;
  $('cb').hidden=!(S.sel&&sel.length);$('cb-n').textContent=sel.length+(sel.length===1?' escolhido':' escolhidos');document.body.style.paddingBottom=$('cb').hidden?'':'76px';
  bancos();comp(sel);prazos(of);
}
function detalhe(s){
  const o=s.o,mo=modo(o),linhasP=Object.keys(o.tx).map(d=>{const t=taxas(o,+d,S.v,segDe(o));if(!t)return`<tr><td>${d} dias</td><td colspan="3">Não aceita este valor</td></tr>`;const m=media(t);return`<tr class="${+d===s.d?'on':''}"><td>${d} dias</td><td>${pc(m)}</td><td>${pc(m*(1-IAC))}</td><td>+${kz(juro(S.v,t,+d,+d)*(1-IAC))}</td></tr>`}).join('');
  const T=[183,365,730,1095,1825,3650].filter(h=>h>=s.d),proj=T.map(h=>{const x=simular(o,s.d,S.v,h,mo,segDe(o));return`<tr class="${h===S.h?'on':''}"><td>${nomeD(h)}</td><td>+${kz(x.ganho)}</td><td>${kz(x.total)}</td></tr>`}).join('');
  return`<div class="det"><div><h3>Todos os prazos</h3><table><thead><tr><th>Prazo</th><th>Bruta</th><th>Líquida</th><th>Ganho</th></tr></thead><tbody>${linhasP}</tbody></table></div><div><h3>Se estenderes o tempo</h3><table><thead><tr><th>Tempo</th><th>Ganhas</th><th>Ficas com</th></tr></thead><tbody>${proj}</tbody></table></div><div class="fx"><span><b>Mínimo</b>${kz(minDe(o))}</span><span><b>Reforços</b>${o.ref===1?'Permite':o.ref===0?'Não permite':'Por confirmar'}</span><span><b>Levantar antes</b>${levTxt(o).replace(/^Levantar antes /,'').replace(/^./,c=>c.toUpperCase())}</span><span><b>Lido a</b>${dataPt(o.lido)}</span><span><b>Fonte</b><a href="${o.u}">Página do banco</a></span><span><button type="button" class="lnk seta" data-mudou="${o.id}" id="mu-${o.id}">Esta taxa mudou?</button></span></div>${o.obs?`<p>${o.obs}.</p>`:''}<p class="mut">${o.novo&&!o.ren?'Esta oferta não se repete: depois do vencimento, '+(S.venc==='t'?'a conta passa para o melhor depósito aberto a todos.':'o dinheiro fica parado na conta.'):S.venc==='i'?'Escolheste deixar parado: não há renovações na conta.':'As renovações supõem a mesma taxa e juntam os juros ao capital.'}</p></div>`;
}
function falta(of){
  if(!of.length||S.tmin>0)return 'Nenhum depósito cabe nestes filtros. Baixa a taxa mínima ou limpa os filtros.';
  const m=of.map(minDe).filter(m=>m>S.v).sort((a,b)=>a-b)[0];
  const d=Math.min(...of.filter(o=>o.min<=S.v).flatMap(o=>Object.keys(o.tx).map(Number)));
  return d<Infinity&&d>S.h?`O prazo mais curto disponível é de ${d} dias. Escolhe mais tempo.`:m?`O mínimo mais baixo com estes filtros é ${kz(m)}.`:'Retira um filtro ou muda o tempo para veres opções.';
}
// "Esta taxa mudou?": o aviso segue sem dados de quem o envia e só muda o site depois de confirmado no banco
const jm=document.createElement('dialog');jm.setAttribute('aria-labelledby','m-t');document.body.append(jm);
function mudou(id){
  const o=DPS.find(o=>o.id===id),s=lista.find(s=>s.o===o);jm.dataset.id=id;
  jm.innerHTML=`<div class="k-ja"><div class="k-jt"><h2 id="m-t">Esta taxa mudou?</h2><button type="button" class="k-x" data-mx aria-label="Fechar">×</button></div><form class="f2"><p class="w">${o.b}, ${o.n}. Lemos esta taxa no banco a ${dataPt(o.lido)}.</p><div><label for="m-d">Prazo</label><select id="m-d">${Object.keys(o.tx).map(d=>`<option value="${d}" ${s&&+d===s.d?'selected':''}>${d} dias</option>`).join('')}</select></div><div><label for="m-v">Nova taxa (%)</label><input type="text" id="m-v" inputmode="decimal" autocomplete="off" placeholder="Se souberes"></div><p class="w sm mut">Confirmamos com o banco antes de mudar o site. Não guardamos quem enviou.</p><p class="w warn" id="m-e" role="alert"></p><button class="cta w">Enviar</button></form></div>`;
  jm.showModal();
}
jm.addEventListener('click',e=>{if(e.target.closest('[data-mx]'))jm.close()});
jm.addEventListener('submit',async e=>{
  e.preventDefault();const t=$('m-v').value.trim().replace(',','.').replace('%',''),v=t===''?null:Number(t),b=e.target.querySelector('.cta');
  if(v!==null&&!(v>0&&v<=100)){$('m-e').textContent='Indica a taxa anual, por exemplo 12,5, ou deixa em branco.';return}
  b.disabled=true;$('m-e').textContent='';
  try{const r=await fetch('/conta/taxas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({dep:jm.dataset.id,dias:+$('m-d').value,taxa:v})});if(!r.ok)throw r.status;
    e.target.innerHTML='<p class="w" role="status" tabindex="-1">Obrigado. Vamos confirmar a taxa com o banco.</p><button type="button" class="cta w" data-mx>Fechar</button>';e.target.querySelector('.cta').focus()}
  catch(x){b.disabled=false;$('m-e').textContent=x===429?'Já enviaste vários avisos. Espera um minuto.':'Não foi enviado. Verifica a internet e tenta outra vez.'}
});
let cs=[];
function comp(sel){
  cs=sel.map(k=>lista.find(s=>key(s)===k));
  const L=[['Prazo',s=>s.d+' dias'],['Taxa anual bruta',s=>pc(s.bruta)],['Taxa anual líquida',s=>pc(s.liq)],['Ganho líquido',s=>`<b>+${kz(s.ganho)}</b>`],['Imposto retido',s=>kz(s.ganho/(1-IAC)*IAC)],['Recebes no fim',s=>kz(s.total)],['Dinheiro disponível',s=>`ao fim de ${s.fim} dias`],['Levantar antes',s=>levTxt(s.o)],['Condições',s=>[...condicao(s.o),s.o.obs].filter(Boolean).join('. ')||'Sem condição especial indicada'],['Fonte',s=>`<a href="${s.o.u}">Ver no banco</a>`]];
  $('cmpt').innerHTML=cs.length?`<thead><tr><th></th>${cs.map((s,i)=>`<th><span class="cel cor" style="--c:${cores[i]}">${icone(s.o.b,'s')}${s.o.b}, ${s.o.n}</span></th>`).join('')}</tr></thead><tbody>${L.map(([t,f])=>`<tr><th>${t}</th>${cs.map(s=>`<td>${f(s)}</td>`).join('')}</tr>`).join('')}</tbody>`:'<tbody><tr><td>Marca pelo menos um depósito no ranking.</td></tr></tbody>';
  graf();
}
function graf(){linhas($('cht'),cs,S.h)}
function linhas(e,cs,HH){
  const W=e.clientWidth,H=320;if(!W)return;
  if(!cs.length){e.innerHTML='';e.style.display='none';return}e.style.display='';
  const pq=W<520,tx=s=>'+'+kz(s.ganho),l=6,r=30+Math.max(...cs.map(s=>tx(s).length),0)*(pq?7.6:9.2),t=30,b=30,mx=Math.max(...cs.map(s=>s.ganho),1),X=d=>l+(W-l-r)*d/HH,Y=g=>H-b-(H-t-b)*g/mx;
  const p10=10**Math.floor(Math.log10(mx/3)),st=[1,2,5,10].map(m=>m*p10).find(s=>mx/s<=4);let h='';
  for(let g=0;g<=mx;g+=st)h+=`<line x1="${l}" x2="${W-r}" y1="${Y(g)}" y2="${Y(g)}" stroke="var(--line)"/><text x="${l}" y="${Y(g)-5}" style="fill:var(--mut)">${!g?'':g<1e6?'+'+kz(g):'+'+(g/1e6).toLocaleString('pt-PT',{maximumFractionDigits:2})+(g<2e6?' milhão':' milhões')}</text>`;
  for(const f of[0,.5,1])h+=`<text x="${X(HH*f)}" y="${H-8}" text-anchor="${f?f<1?'middle':'end':'start'}">${f?(HH>365?nomeD(HH*f):Math.round(HH*f)+' dias'):'Hoje'}</text>`;
  cs.forEach((s,i)=>{const P=[];const n=180;for(let j=0;j<=n;j++){const x=HH*j/n;P.push(X(x).toFixed(1)+','+Y(valorEm(s,x)-s.cap).toFixed(1))}
    h+=`<polyline points="${P.join(' ')}" fill="none" stroke="${cores[i]}" stroke-dasharray="${tracos[i]}" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(s.fim)}" cy="${Y(s.ganho)}" r="5" fill="${cores[i]}"/>`});
  // Logótipo no fim de cada linha; quando ficam muito perto, afastam-se na vertical para não se taparem
  const D=34,m=cs.map((s,i)=>({s,i,x:X(s.fim),y:Y(s.ganho)})).sort((a,b)=>a.y-b.y);
  for(let v=0;v<40;v++)for(let j=1;j<m.length;j++){const f=D-(m[j].y-m[j-1].y);if(f>0){m[j-1].y-=f/2;m[j].y+=f/2}}
  const cima=m.length?Math.max(0,20-m[0].y):0;
  for(const p of m){const lg=LOGOS[p.s.o.b];h+=`<g><title>${p.s.o.b}, ${p.s.o.n}: +${kz(p.s.ganho)}</title>${lg?`<circle cx="${p.x}" cy="${p.y+cima}" r="14" fill="#fff" stroke="${cores[p.i]}" stroke-width="2.5"/><image href="${lg.i}" x="${p.x-8}" y="${p.y+cima-8}" width="16" height="16"/>`:''}<text x="${X(HH)+(lg?21:12)}" y="${p.y+cima+5}" style="font:600 ${pq?13:16}px Outfit,sans-serif">${tx(p.s)}</text></g>`}
  e.innerHTML=h+'<g class="mira"></g>';
  e._g={cs,HH,X,Y,t,b:H-b};if(e._d>HH)e._d=null;ler(e,e._d);
}
// Leitura do gráfico: rato, toque ou setas mostram o ganho exacto num dia
function ler(e,d){
  const g=e._g,o=$(e.id+'-l');if(!g||!g.cs.length){if(o)o.textContent='';return}
  e._d=d;const v=d??g.HH,un=v===1?'dia':'dias';
  const val=g.cs.map(s=>valorEm(s,v)-s.cap);
  e.querySelector('.mira').innerHTML=d==null?'':`<line x1="${g.X(d)}" x2="${g.X(d)}" y1="${g.t-10}" y2="${g.b}" stroke="var(--mut)"/>`+val.map((x,i)=>`<circle cx="${g.X(d)}" cy="${g.Y(x)}" r="6" fill="${cores[i]}" stroke="var(--bg)" stroke-width="2"/>`).join('');
  o.innerHTML=(d==null?'<span>Toca no gráfico ou passa o rato para veres o ganho em cada dia.</span>':`<b>Ao fim de ${v} ${un}</b>`)+g.cs.map((s,i)=>`<span><i style="--c:${cores[i]};--e:${estilos[i]}"></i>${s.o.b}${d==null?'':` <b>+${kz(val[i])}</b>`}</span>`).join('');
  e.setAttribute('aria-valuemin',0);e.setAttribute('aria-valuemax',g.HH);e.setAttribute('aria-valuenow',v);
  e.setAttribute('aria-valuetext',`${v} ${un}: `+g.cs.map((s,i)=>`${s.o.b}, mais ${kz(val[i])}`).join('; '));
}
for(const id of['cht','q-cht']){const e=$(id),em=x=>{const g=e._g;if(!g)return;const a=g.X(0),z=g.X(g.HH);ler(e,Math.round(Math.min(1,Math.max(0,(x-e.getBoundingClientRect().left-a)/(z-a)))*g.HH))};
  e.addEventListener('pointermove',v=>em(v.clientX));e.addEventListener('pointerdown',v=>em(v.clientX));
  e.addEventListener('pointerleave',v=>{if(v.pointerType==='mouse')ler(e,null)});
  e.addEventListener('keydown',v=>{const g=e._g;if(!g)return;const p=Math.max(1,Math.round(g.HH/50)),n=e._d??g.HH,k={ArrowRight:n+p,ArrowUp:n+p,ArrowLeft:n-p,ArrowDown:n-p,PageUp:n+p*5,PageDown:n-p*5,Home:0,End:g.HH}[v.key];if(k==null)return;v.preventDefault();ler(e,Math.min(g.HH,Math.max(0,k)))});
}
// Empate: a mesma taxa tal como é mostrada, com duas casas decimais
let przT=false;$('prz-m').addEventListener('click',()=>{przT=!przT;draw()});
function prazos(of){
  const g={};
  for(const o of of)if(!gr(o))for(const d of Object.keys(o.tx)){const t=taxas(o,+d,S.v,segDe(o));if(t)(g[{92:90,182:180}[d]||+d]??=[]).push({m:media(t),o,d:+d})}
  const r=Object.entries(g).sort((a,b)=>a[0]-b[0]).map(([k,l])=>{const m=Math.max(...l.map(x=>x.m)),e=l.filter(x=>pc(x.m)===pc(m));return{m,d:e.some(x=>x.d===+k)?+k:e[0].d,e:e.sort((a,b)=>a.o.b.localeCompare(b.o.b,'pt')||a.o.n.localeCompare(b.o.n,'pt'))}}),mx=Math.max(...r.map(x=>x.m),1);
  // Primeiro os prazos mais usados; os outros ficam atrás do botão
  const mc=r.filter(x=>[30,90,180,365].includes(x.d)||x.d>400),V=przT||mc.length<3?r:mc;$('prz-m').hidden=mc.length<3||mc.length===r.length;$('prz-m').textContent=przT?'Mostrar só os prazos mais usados':`Mostrar os ${r.length} prazos`;$('prz-m').setAttribute('aria-expanded',przT);
  $('prz').innerHTML=V.map(x=>`<div class="pz"><b>${x.d} dias</b><div class="pt"><b class="d" hidden>${x.d} dias</b><strong>${pc(x.m)}</strong><div class="track"><i style="width:${x.m/mx*100}%"></i></div></div><ul>${x.e.map(({o,d})=>`<li>${icone(o.b)}<span>${o.b}, ${o.n}${d!==x.d?` a ${d} dias`:''}${[soPara(o),o.novo].filter(Boolean).map(t=>`<span class="sm warn">${t}</span>`).join('')}</span></li>`).join('')}</ul></div>`).join('')||'<p>Nenhuma oferta para este montante com estes filtros.</p>';
}
// Simulador de um banco
let Q={v:1e6,b:'Atlântico',n:12,u:'m',o:'',t:10,s:'p',r:'r'},qs=null;
try{Object.assign(Q,JSON.parse(localStorage.getItem('zolana-sim')||'{}'))}catch{}
// Um banco guardado numa visita anterior pode já não ter depósitos no site
if(DADOS.bancos.some(b=>b.nome===Q.b)&&!DPS.some(o=>o.b===Q.b))Object.assign(Q,{b:'Atlântico',o:''});
$('q-b').innerHTML=[...new Set(DPS.map(o=>o.b))].sort((a,b)=>a.localeCompare(b,'pt')).map(b=>`<option>${b}</option>`).join('')+'<option value="*">Outro banco (indico a taxa)</option>';
const lerN=t=>parseFloat(String(t).replace(',','.'))||0, tempo=()=>Q.n+' '+({d:['dia','dias'],m:['mês','meses'],a:['ano','anos']})[Q.u][Q.n===1?0:1];
let altT=false;$('q-am').addEventListener('click',()=>{altT=!altT;sim()});
function sim(){
  try{localStorage.setItem('zolana-sim',JSON.stringify(Q))}catch{}
  const H=emDias(Q.n,Q.u),out=Q.b==='*',act=document.activeElement?.id;
  $('q-b').value=Q.b;$('q-un').value=Q.u;$('q-s').value=Q.s;$('q-r').value=Q.r;
  if(act!=='q-v')$('q-v').value=Q.v?nf.format(Q.v).replace(/\./g,' '):'';
  if(act!=='q-n')$('q-n').value=Q.n||'';
  if(act!=='q-t')$('q-t').value=String(Q.t).replace('.',',');
  $('w-o').hidden=$('w-r').hidden=out;$('w-t').hidden=!out;
  const doB=DPS.filter(o=>o.b===Q.b&&o.seg.includes(Q.s)), tudo=doB.flatMap(o=>Object.keys(o.tx).map(d=>({o,d:+d})));
  let ops=[];
  if(out){if(Q.t>0&&Q.v>0&&H>0)ops=[simular({id:'x',b:'Outro banco',n:'taxa indicada por ti',min:0,lev:5,semlev:1,tx:{[H]:Q.t}},H,Q.v,H,false)]}
  else if(Q.v>0&&H>0)ops=tudo.map(x=>simular(x.o,x.d,Q.v,H,Q.r==='r',Q.s)).filter(Boolean).sort((a,b)=>b.ganho-a.ganho||a.d-b.d);
  $('q-o').innerHTML='<option value="">O que rende mais neste banco</option>'+tudo.map(x=>{const ok=ops.some(s=>s.o===x.o&&s.d===x.d),t=taxas(x.o,x.d,Q.v,Q.s),m=Q.s==='e'&&x.o.mine||x.o.min;return`<option value="${x.o.id}|${x.d}" ${ok?'':'disabled'}>${x.o.n}, ${x.d} dias${t?' a '+pc(media(t)):Q.v<m?`, mínimo ${kz(m)}`:', valor acima do máximo'}</option>`}).join('');
  qs=ops.find(s=>key(s)===Q.o)||ops[0]||null;
  $('q-o').value=qs&&key(qs)===Q.o?Q.o:'';
  $('q-det').hidden=!qs;
  if(!qs){
    const m=Math.min(...doB.map(o=>Q.s==='e'&&o.mine||o.min)),ac=tudo.filter(x=>taxas(x.o,x.d,Q.v,Q.s)),dm=Math.min(...ac.map(x=>x.d));
    $('q-res').innerHTML=`<div class="big" style="font-size:30px">Sem resultado para esta escolha</div><p>${!Q.v?'Indica o valor que queres aplicar.':!H?'Indica durante quanto tempo.':out?'Indica a taxa que o banco te propôs.':!doB.length?`Ainda só temos depósitos do ${Q.b} para ${Q.s==='p'?'empresas':'particulares'}. Se souberes a taxa, escolhe “Outro banco”.`:!ac.length?`O depósito mais acessível do ${Q.b} pede ${kz(m)}.`:`O prazo mais curto do ${Q.b} para este valor é de ${dm} dias.`}</p>`;
    return;
  }
  const s=qs,n=s.cic.length,par=H-s.fim,alvo=Q.v*(Math.pow(1+INFL,H/365)-1),bruto=s.ganho/(1-IAC);
  $('q-res').innerHTML=`<div class="bh"><span>Ao fim de ${tempo()} ganhas</span>${logotipo(s.o.b)}</div><div class="big">+${kz(s.ganho)}</div><p style="margin:0"><b>${s.o.b}, ${s.o.n}</b>${out?'':` a ${s.d} dias`}</p><dl><div><dt>Ficas com</dt><dd>${kz(s.total)}</dd></div><div><dt>Taxa anual bruta${s.cic[0].ts.length>1?', em média':''}</dt><dd>${pc(s.bruta)}</dd></div><div><dt>Juros brutos</dt><dd>${kz(bruto)}</dd></div><div><dt>Imposto de 10%</dt><dd>−${kz(bruto*IAC)}</dd></div><div><dt>Para acompanhar a inflação</dt><dd>+${kz(alvo)}</dd></div></dl>${condicao(s.o).map(t=>`<p class="note warn">${t}</p>`).join('')}<button type="button" class="cta" id="q-cart">Guardar na Carteira</button>`;
  $('q-exp').textContent=[n>1?`O depósito de ${s.d} dias repete-se ${n} vezes, à mesma taxa, juntando os juros ao capital.`:out?'Supomos um único depósito durante todo o período, com juros no fim.':`Um depósito de ${s.d} dias.`,par>0?`Termina ao dia ${s.fim}; os últimos ${par} dias ficam sem render.`:'',out?'':levTxt(s.o)+'.',s.o.obs?s.o.obs+'.':'',Q.v>FGD?'O fundo de garantia só cobre até 12 500 000 Kz por pessoa em cada banco.':''].filter(Boolean).join(' ');
  const L=extracto(s),cut=L.length>12,ln=x=>`<tr><td>${Math.round(x.de)} a ${Math.round(x.a)}</td><td>${kz(x.cap)}</td><td>${pc(x.r)}</td><td>${kz(x.bruto)}</td><td>−${kz(x.imp)}</td><td><b>+${kz(x.liq)}</b></td></tr>`;
  $('per').innerHTML='<thead><tr><th>Dias</th><th>Capital</th><th>Taxa</th><th>Juros</th><th>Imposto</th><th>Ganho</th></tr></thead><tbody>'+(cut?L.slice(0,6).map(ln).join('')+`<tr><td colspan="6" style="text-align:left">Mais ${L.length-7} períodos iguais, com o capital a crescer</td></tr>`+ln(L.at(-1)):L.map(ln).join(''))+'</tbody>';
  const alt=ops.filter(x=>x!==s);
  $('q-outros').hidden=!alt.length;
  $('q-am').hidden=alt.length<=6;$('q-am').textContent=altT?'Mostrar menos':`Mostrar as ${alt.length} opções`;
  $('q-alt').innerHTML=(altT?alt:alt.slice(0,6)).map(x=>`<div class="alt"><div><b>${x.o.n}</b><br><span class="sm mut">${x.d} dias a ${pc(x.bruta)}${x.cic.length>1?`, ${x.cic.length} vezes`:''}</span>${x.o.novo?`<br><span class="sm warn">${x.o.novo}</span>`:''}</div><strong>+${kz(x.ganho)}</strong><button data-o="${key(x)}">Simular este</button></div>`).join('');
  graf2();
}
function graf2(){if(qs)linhas($('q-cht'),[qs],emDias(Q.n,Q.u))}
$('q-v').addEventListener('input',e=>{Q.v=Math.min(+e.target.value.replace(/\D/g,''),1e12);sim()});
$('q-n').addEventListener('input',e=>{const mx={d:3650,m:120,a:10}[Q.u];Q.n=Math.min(+e.target.value.replace(/\D/g,''),mx);sim()});
$('q-t').addEventListener('input',e=>{Q.t=Math.min(Math.max(lerN(e.target.value),0),100);sim()});
for(const i of['q-v','q-n','q-t'])$(i).addEventListener('blur',()=>setTimeout(sim));
for(const [i,k] of[['q-b','b'],['q-un','u'],['q-o','o'],['q-s','s'],['q-r','r']])$(i).addEventListener('change',e=>{Q[k]=e.target.value;if(k==='b'||k==='s')Q.o='';if(k==='u')Q.n=Math.min(Q.n,{d:3650,m:120,a:10}[Q.u]);sim()});
$('q-alt').addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(b){Q.o=b.dataset.o;sim();scrollTo({top:0})}});
// Cinco endereços, a mesma página: /, /tesouro/, /simulador/, /carteira/ e /entrar/. Mudar de ecrã não recarrega.
const VISTAS={'/tesouro':['v-tesouro','tTes'],'/simulador':['v-simular','tSim'],'/carteira':['v-carteira','tCart'],'/entrar':['v-entrar','tEnt']},vista=()=>VISTAS[location.pathname.replace(/\/+$/,'')]||['v-comparar','tInicio'];
function rota(){const [v,t]=vista();for(const i of['v-comparar','v-simular','v-tesouro','v-carteira','v-entrar'])$(i).hidden=i!==v;document.documentElement.classList.toggle('ent',v==='v-entrar');document.title=document.body.dataset[t];$('cb').classList.toggle('fora',v!=='v-comparar');document.querySelectorAll('nav a').forEach(a=>a.pathname.replace(/\/+$/,'')===location.pathname.replace(/\/+$/,'')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));scrollTo({top:0})}
const foco=()=>{const t=document.querySelector(`#${vista()[0]} h1`);t.tabIndex=-1;t.focus({preventScroll:true})};
const mostra=()=>{rota();foco();dispatchEvent(new Event('zolana:ecra'))};
const vai=p=>{if(location.pathname!==p)history.pushState(null,'',p);mostra()};
addEventListener('popstate',mostra);addEventListener('zolana:ir',e=>vai(e.detail));
document.addEventListener('click',e=>{const a=e.target.closest('a[data-ecra]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();vai(a.pathname)});
document.querySelector('.salta').addEventListener('click',e=>{e.preventDefault();foco();scrollTo({top:0})});
let bkT=false;const bancos=()=>{const n=OUTROS.indexOf(S.bk)>7,a=bkT||n;$('bks2').classList.toggle('tudo',a);$('mb').textContent=a?'Mostrar menos bancos':`Mostrar os ${OUTROS.length} bancos`;$('mb').setAttribute('aria-expanded',a);$('mb').hidden=n};
$('mb').addEventListener('click',()=>{bkT=!bkT;bancos()});
const botaoTema=()=>{const e=TEMA.escuro(),t='Mudar para modo '+(e?'claro':'escuro');$('tema').classList.toggle('esc',e);$('tema').setAttribute('aria-label',t);$('tema').title=t};
$('tema').addEventListener('click',()=>{TEMA.v=TEMA.escuro()?'light':'dark';try{localStorage.setItem('zolana-modo',TEMA.v)}catch{}TEMA.aplica();botaoTema()});
new MutationObserver(()=>{TEMA.aplica();botaoTema()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','style']});
botaoTema();
$('filtros').addEventListener('submit',e=>e.preventDefault());
$('tempo').addEventListener('input',e=>{S.h=TPS[+e.target.value];S.sel=null;draw()});
$('tmin').addEventListener('input',e=>{S.tmin=+e.target.value;S.sel=null;draw()});
$('q').addEventListener('input',e=>{S.q=e.target.value;S.sel=null;draw()});
$('valor').addEventListener('input',e=>{S.v=Math.min(+e.target.value.replace(/\D/g,''),1e12);S.sel=null;draw()});
$('valor').addEventListener('blur',()=>setTimeout(()=>{$('valor').value=S.v?nf.format(S.v).replace(/\./g,' '):''}));
const desce=i=>$(i).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
// Leva o depósito em destaque para o simulador, com o mesmo valor e tempo
function irSim(k){const o=DPS.find(o=>o.id===k.split('|')[0]),h=S.h;Object.assign(Q,{v:S.v,b:o.b,o:k,s:segDe(o),r:S.venc==='i'?'i':'r'},h%365===0?{n:h/365,u:'a'}:h>=30?{n:Math.round(h*12/365),u:'m'}:{n:h,u:'d'});sim();vai('/simulador/')}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v){S.v=+b.dataset.v;S.sel=null}else if(b.dataset.seg){S.seg=b.dataset.seg;S.sel=null}else if(b.dataset.pr){S.prem=b.dataset.pr==='1';S.sel=null}else if(b.dataset.mudou){mudou(b.dataset.mudou);return}else if(b.dataset.s){irSim(b.dataset.s);return}else if(b.id==='q-cart'){const s=qs,o=s.o;vai('/carteira/');dispatchEvent(new CustomEvent('zolana:guardar',{detail:Q.b==='*'?{b:'',n:'',cap:Q.v,ts:[Q.t],d:s.d}:{b:o.b,n:o.n,cap:Q.v,ts:s.cic[0].ts,d:s.d,o:key(s),ren:Q.r==='r'?'t':'n'}}));return}else if(b.id==='b-lista'){desce('lista');return}else if(b.dataset.bk!=null){S.bk=S.bk===b.dataset.bk?'':b.dataset.bk;S.sel=null}else if(b.id==='cb-v'){desce('lado');return}else if(b.id==='cb-x')S.sel=null;else if(b.dataset.h){S.h=+b.dataset.h;S.sel=null}else if(b.dataset.ab)S.ab=S.ab===b.dataset.ab?'':b.dataset.ab;else if((b.id==='limpa'||b.dataset.limpa!=null)){Object.assign(S,semP);S.sel=null}else if(b.id==='mais')S.tudo=!S.tudo;else return;const f=b.id;draw();if(f)$(f)?.focus()});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.k){let a=S.sel?cs.map(key):[];a=t.checked?[...a,t.dataset.k].slice(0,3):a.filter(k=>k!==t.dataset.k);S.sel=a.length?a:null;draw();document.getElementById(t.id)?.focus()}
  else if(['ord','bk','venc','ref','lev','novo'].includes(t.id)){S[t.id]=t.type==='checkbox'?t.checked:t.value;S.sel=null;draw()}});
const ro=new ResizeObserver(graf);ro.observe($('cht').parentElement);
const ro2=new ResizeObserver(graf2);ro2.observe($('q-cht').parentElement);
// /simulador/#banco=BAI abre já com o banco escolhido
const pede=new URLSearchParams(location.hash.slice(1)).get('banco');if(DPS.some(o=>o.b===pede))Object.assign(Q,{b:pede,o:''},DPS.some(o=>o.b===pede&&o.seg.includes(Q.s))?{}:{s:'e'});
rota();draw();sim();
}
