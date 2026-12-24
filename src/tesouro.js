// Ecrã do Tesouro: o melhor título e o melhor depósito para o mesmo valor e o mesmo tempo
{
const $=i=>document.getElementById(i),nf=new Intl.NumberFormat('pt-PT',{maximumFractionDigits:0,useGrouping:'always'}),n0=v=>nf.format(Math.round(v)).replace(/[.\u00a0]/g,' '),kz=v=>n0(v)+' Kz',mais=v=>(v<0?'−':'+')+kz(Math.abs(v)),pc=v=>v.toLocaleString('pt-PT',{maximumFractionDigits:2})+'%';
const hoje=hojeUTC(),mes=t=>{const [a,m]=t.split('-');return MESES[m-1].replace(/^./,c=>c.toUpperCase())+' de '+a};
const OTS=TES.titulos.filter(t=>t.tipo==='OT'&&diasTit(t,hoje)>0),HS=[[182,'6 meses'],[364,'1 ano'],[728,'2 anos'],...OTS.map(t=>[diasTit(t,hoje),mes(t.vence)])];
let R={v:0,h:OTS[0]?.id||364,c:TES.custos[0].id,j:'a',q:0};
try{Object.assign(R,JSON.parse(localStorage.getItem('zolana-tes')||'{}'))}catch{}
// O prazo das obrigações guarda-se pelo título, porque os dias que faltam mudam todos os dias
const diasH=()=>{const t=TES.titulos.find(t=>t.id===R.h);const d=t?diasTit(t,hoje):+R.h;return HS.some(h=>h[0]===d)?d:364};
const valorGeral=()=>{try{return JSON.parse(localStorage.getItem('zolana')||'{}').v}catch{}};
R.v||=valorGeral()||1e6;
$('t-h').innerHTML=HS.map(([d,n],i)=>`<button type="button" data-th="${i<3?d:OTS[i-3].id}">${n}</button>`).join('');
$('t-c').innerHTML=TES.custos.map(c=>`<option value="${c.id}">${c.nome}</option>`).join('')+'<option value="0">Não contar custos</option>';
const tag=t=>`<span class="bi ini" aria-hidden="true">${t.tipo}</span>`;
const lin=L=>'<dl>'+L.filter(Boolean).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')+'</dl>';
let H0='',B0=null,V0=null;
function desenha(){
  try{localStorage.setItem('zolana-tes',JSON.stringify(R))}catch{}
  const H=diasH(),custo=custoDe(R.c),op={custo,aplica:R.j==='a'},nomeH=HS.find(h=>h[0]===H)[1],ot=H>728,ate=ot?'até '+nomeH:'em '+nomeH;
  if(document.activeElement!==$('t-v'))$('t-v').value=R.v?n0(R.v):'';
  $('t-c').value=R.c;$('t-j').value=R.j;$('t-q').value=R.q;$('t-wj').hidden=!ot;
  document.querySelectorAll('[data-th]').forEach(b=>b.setAttribute('aria-pressed',String(ot?R.h:H)===b.dataset.th));
  $('t-cn').innerHTML=custo.fonte?`${custo.data}: ${pc(custo.entrada)} na compra, ${pc(custo.juros)} sobre os juros das obrigações e ${kz(custo.conta)} por ${custo.cada==='mes'?'mês':'ano'} pela conta de custódia, mais IVA. <a href="${custo.fonte}">Ver preçário</a>`:'Na prática, há sempre comissões. Pede o preçário ao intermediário.';
  const k=[R.v,H,R.c,R.j].join();
  if(k!==H0){H0=k;B0=R.v>0?melhorBanco(R.v,H):null;V0=B0?viragem(R.v,H,hoje,op):null}
  const {tit,banco}=B0?duelo(R.v,H,hoje,{...op,banco:B0}):{tit:null,banco:null};
  lista(custo);
  $('t-se').hidden=!(tit&&banco&&banco.cic.length>1);
  if(!tit||!banco){
    const m=ot?TES.titulos.find(t=>t.id===R.h).min:Math.min(...TES.titulos.map(t=>t.min));
    $('t-res').innerHTML=`<div class="big" style="font-size:30px">Sem comparação para este valor</div><p>${!R.v?'Indica quanto tens para aplicar.':!tit?`Este título pede pelo menos ${kz(m)}, mais os custos de compra.`:'Nenhum depósito aberto a todos aceita este valor neste tempo.'}</p>`;$('t-duo').innerHTML='';return;
  }
  const df=tit.ganho-banco.ganho,igual=Math.abs(df)<Math.max(Math.abs(tit.ganho),banco.ganho)*.02,ganha=df>0;
  $('t-res').innerHTML=`<div class="bh"><span>${ate.replace(/^./,c=>c.toUpperCase())}</span></div><div class="big t-ve">${igual?'Quase empate':ganha?'Ganha o Tesouro':'Ganha o banco'}</div><p>${igual?`A diferença é de ${kz(Math.abs(df))}. Escolhe pela segurança e pela facilidade de sair.`:`Ficas com mais ${kz(Math.abs(df))} ${ganha?'no título':'no depósito'}, já sem imposto nem custos.`}</p>${tit.ganho<=0?'<p class="warn">Com este valor, os custos comem todo o ganho do título.</p>':custo.conta&&tit.custos>tit.juros*.25?`<p class="warn">Os custos levam ${Math.round(tit.custos/tit.juros*100)}% dos juros do título. Com mais dinheiro, pesam menos.</p>`:''}${banco.cic.length>1?'<p class="sm mut">Supõe que as taxas de hoje se mantêm nas renovações.</p>':''}`;
  const mx=Math.max(tit.ganho,banco.ganho,1),o=banco.o,p=banco.cic[0],outros=[...new Set(banco.cic.filter(c=>c.o!==o||c.d!==p.d).map(c=>`${c.o.b} a ${c.d} dias`))];
  $('t-duo').innerHTML=`<article class="t-ca${ganha&&!igual?' on':''}"><div class="k-dc">${tag(tit.t)}<div><b>${tit.t.nome}</b><span class="sm mut">${pc(tit.t.taxa)} ao ano, brutos</span></div></div><div class="big">${mais(tit.ganho)}</div><div class="track"><i style="width:${Math.max(0,tit.ganho)/mx*100}%"></i></div>${lin([['Juros brutos',mais(tit.juros)],['Imposto de 10%','−'+kz(tit.imposto)],['Custos',tit.custos?'−'+kz(tit.custos):'Não contados'],ot&&R.j==='a'&&['Juros reaplicados',mais(tit.ganho-tit.juros+tit.imposto+tit.custos)],tit.semestre&&['Recebes de 6 em 6 meses',kz(tit.semestre)],['Ficas com',kz(tit.total)]])}${tit.vezes>1?`<p class="sm mut">Compras um novo bilhete ${tit.vezes-1===1?'uma vez':tit.vezes-1+' vezes'}.</p>`:''}<a class="lnk seta" href="${tit.t.fonte}">Ver em ${tit.t.fonteNome}</a></article>
<article class="t-ca${!ganha&&!igual?' on':''}"><div class="k-dc">${icone(o.b)}<div><b>${o.b}, ${o.n}</b><span class="sm mut">${pc(banco.bruta)} ao ano, brutos</span></div></div><div class="big">${mais(banco.ganho)}</div><div class="track"><i style="width:${banco.ganho/mx*100}%"></i></div>${lin([['Juros brutos',mais(banco.ganho/(1-IAC))],['Imposto de 10%','−'+kz(banco.ganho/(1-IAC)*IAC)],['Prazo',p.d+' dias'],['Renovações',banco.cic.length-1||'Nenhuma'],['Levantar antes',o.semlev?'Por confirmar':o.lev?'Permite':'Não permite'],['Ficas com',kz(banco.total)]])}${outros.length?`<p class="sm mut">Os últimos dias passam para ${outros.join(' e ')}.</p>`:''}${o.obs?`<p class="sm mut">${o.obs}.</p>`:''}<a class="lnk seta" href="${o.u}">Ver no banco</a></article>`;
  queda(op,H,ot);
}
function queda(op,H,ot){
  $('t-qo').textContent=R.q?`${R.q.toLocaleString('pt-PT')} ${R.q===1?'ponto':'pontos'}`:'nada';$('t-q').setAttribute('aria-valuetext',$('t-qo').textContent);
  const r=duelo(R.v,H,hoje,{...op,banco:B0,queda:R.q}),mx=Math.max(r.tit.ganho,r.banco.ganho,1),b=(n,g)=>`<div><span>${n}</span><strong>${mais(g)}</strong><div class="track"><i style="width:${Math.max(0,g)/mx*100}%"></i></div></div>`;
  $('t-qb').innerHTML=b('Tesouro',r.tit.ganho)+b('Banco',r.banco.ganho);
  const tx=B0.bruta,q=V0;
  $('t-vi').innerHTML=q===0?'O Tesouro já rende mais com as taxas de hoje. Se os depósitos descerem, a vantagem aumenta.':q===null?'Neste valor e neste tempo, o depósito rende mais mesmo que as taxas desçam muito.':`O Tesouro passa à frente se o depósito descer <b>${q.toLocaleString('pt-PT')} ${q===1?'ponto':'pontos'}</b>, de ${pc(tx)} para ${pc(Math.max(0,tx-q))}, logo na primeira renovação.`;
  $('t-se').querySelector('p').textContent=ot?'A obrigação mantém a taxa até ao fim. O depósito renova à taxa que o banco tiver nesse dia.':'O bilhete e o depósito mantêm a taxa só até ao vencimento. Aqui, as taxas descem o mesmo nos dois quando renovas.';
}
function lista(custo){
  const S=TES.titulos.filter(t=>diasTit(t,hoje)>0).map(t=>({t,s:simTitulo(t,R.v,hoje,{custo})}));
  $('t-sub').textContent=`Ganho de ${kz(R.v)} até ao fim de cada título, depois do imposto${custo.conta?' e dos custos':''}. As obrigações pagam juros de 6 em 6 meses, aqui sem os reaplicar.`;
  $('t-l').innerHTML=S.map(({t,s})=>`<li class="t-li">${tag(t)}<div><b class="nm">${t.nome}</b><span class="meta">${pc(t.taxa)} ao ano, brutos. Mínimo de ${kz(t.min)}${t.tipo==='BT'?' por bilhete':''}. Faltam ${diasTit(t,hoje).toLocaleString('pt-PT').replace(/[.\u00a0]/g,' ')} dias.</span><span class="sm mut"><a href="${t.fonte}">${t.fonteNome}</a>, lido a ${dataPt(t.lido)}</span></div><strong>${s?mais(s.ganho):'Valor baixo'}</strong><button type="button" data-tc="${t.tipo==='BT'?t.dias:t.id}" aria-label="Comparar ${t.nome} com o banco">Comparar</button></li>`).join('');
}
$('t-v').addEventListener('input',e=>{R.v=Math.min(+e.target.value.replace(/\D/g,''),1e12);desenha()});
$('t-v').addEventListener('blur',()=>setTimeout(desenha));
$('t-c').addEventListener('change',e=>{R.c=e.target.value;desenha()});
$('t-j').addEventListener('change',e=>{R.j=e.target.value;desenha()});
$('t-q').addEventListener('input',e=>{R.q=+e.target.value;desenha()});
$('v-tesouro').addEventListener('click',e=>{const b=e.target.closest('[data-th],[data-tc]');if(!b)return;R.h=b.dataset.th??b.dataset.tc;desenha();if(b.dataset.tc)scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
// Vindo dos depósitos, traz o mesmo valor
document.addEventListener('click',e=>{if(e.target.closest('#ir-tes')){R.v=valorGeral()||R.v;desenha()}},true);
desenha();
}
