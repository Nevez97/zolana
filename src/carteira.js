// Ecrã da Carteira. Os valores vêm do servidor por HTTPS e ficam só na memória desta página: não se guardam no navegador.
{
const $=i=>document.getElementById(i),nf=new Intl.NumberFormat('pt-PT',{maximumFractionDigits:0,useGrouping:'always'}),num=v=>nf.format(Math.round(v)).replace(/\./g,' '),kz=v=>num(v)+' Kz',mais=v=>(Math.round(v)>0?'+':'')+kz(v),pc=v=>v.toLocaleString('pt-PT',{maximumFractionDigits:2})+'%';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),plural=(n,a,b)=>`${n} ${n===1?a:b}`,dt=n=>dataPt(textoDia(n));
const hojeN=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const FORN={google:['Google','Gmail'],microsoft:['Microsoft','Hotmail, Outlook']},PER=[['mes','Este mês'],['ano','Este ano'],['12m','12 meses'],['tudo','Sempre']],REN={n:'Não renova',c:'Renova e paga os juros',t:'Renova com os juros'},renTxt=p=>pagDe(p)!=='f'&&p.ren!=='n'?'Renova o capital':REN[p.ren];
const MESC=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const ENTRADA={cancelada:'Cancelaste a entrada. Podes tentar outra vez.',expirou:'O pedido de entrada expirou. Tenta outra vez.',falhou:'Não foi possível entrar. Tenta outra vez daqui a pouco.'};
// ecra: carrega | entrar | falha | painel
let E={ecra:'carrega',forn:[],conta:null,versao:0,dados:null,demo:false,aviso:'',per:'ano',hist:false},pre=null,visto=false;
const em=p=>location.pathname.startsWith(p),ir=p=>dispatchEvent(new CustomEvent('zolana:ir',{detail:p}));
const pede=async(p,m='GET',c)=>{const r=await fetch('/conta/'+p,{method:m,cache:'no-store',...(c?{headers:{'Content-Type':'application/json'},body:JSON.stringify(c)}:{})});let j={};try{j=await r.json()}catch{}return{s:r.status,j}};
const fechaTudo=()=>Object.assign(E,{dados:null,demo:false,conta:null,versao:0});

async function carrega(){
  visto=true;
  const m=/entrada=(\w+)/.exec(location.hash);let av='';if(m){av=ENTRADA[m[1]]||ENTRADA.falhou;history.replaceState(null,'',location.pathname)}
  try{
    const {s,j}=await pede('eu');
    if(s!==200)throw 0;
    E.forn=j.fornecedores;E.conta=j.conta;ENTROU.poe(j.conta?14*86400:0);
    if(!E.conta){E.ecra='entrar';entrada(av);return desenha()}
    // Com sessão aberta não há nada a fazer na entrada. Se vinha guardar um depósito do simulador, continua na Carteira
    if(em('/entrar'))ir('/');if(pre&&!em('/carteira'))ir('/carteira/');topo();
    const c=await pede('carteira');if(c.s!==200)throw 0;
    E.versao=c.j.versao;E.dados=c.j.dados;return vaiPara('painel');
  }catch{E.ecra='entrar';if(E.conta)E.ecra='falha';else{E.aviso='Não conseguimos ligar à tua conta. Verifica a internet e recarrega a página.';entrada(E.aviso)}}
  desenha();
}
// Grava a Carteira; o servidor encripta antes de guardar. Se falhar, o ecrã fica com o que está guardado
async function grava(novo){
  await fila;novo={...E.dados,...novo};
  if(E.demo){E.dados=novo;return true}
  try{
    const {s,j}=await pede('carteira','PUT',{versao:E.versao,dados:novo});
    if(s===200){Object.assign(E,{versao:j.versao,dados:novo});return true}
    if(s===401){fechaTudo();porta('A tua sessão terminou. Entra outra vez. A última mudança não ficou guardada.');return false}
    if(s===409){
      const c=await pede('carteira');if(c.s!==200)throw 0;
      E.versao=c.j.versao;E.dados=c.j.dados;if($('k-d').open)$('k-d').close();
      E.aviso='A Carteira mudou noutro aparelho e foi actualizada aqui. Repete a tua última mudança.';desenha();return false}
    throw 0;
  }catch{const t='Não ficou guardado. Verifica a internet e tenta outra vez.';if($('k-er'))erro(t);else{E.aviso=t;if($('k-d').open)$('k-d').close();desenha()}return false}
}

const logo={google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.500 5.500 0 0 1-2.400 3.600v3h3.900c2.300-2.100 3.500-5.200 3.500-8.800z"/><path fill="#34A853" d="M12 24c3.200 0 6-1.100 8-2.900l-3.900-3c-1.100.7-2.500 1.200-4.100 1.200-3.100 0-5.800-2.100-6.700-5H1.300v3.100A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.300 14.300a7.200 7.200 0 0 1 0-4.600V6.600h-4a12 12 0 0 0 0 10.800z"/><path fill="#EA4335" d="M12 4.800c1.800 0 3.300.6 4.600 1.800L20 3.200A12 12 0 0 0 1.300 6.600l4 3.100c.9-2.900 3.600-4.900 6.700-4.900z"/></svg>',microsoft:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f25022" d="M1 1h10.500v10.500H1z"/><path fill="#7fba00" d="M12.500 1H23v10.500H12.500z"/><path fill="#00a4ef" d="M1 12.500h10.500V23H1z"/><path fill="#ffb900" d="M12.500 12.500H23V23H12.500z"/></svg>'};
const aviso=()=>E.aviso?`<p class="k-av" role="alert">${esc(E.aviso)}</p>`:'',folha=(t,c)=>`<section class="band"><div class="in"><div class="k-f">${aviso()}<h2>${t}</h2>${c}</div></div></section>`;
const T={
  falha:()=>['Não conseguimos abrir a tua Carteira.',folha('Tenta outra vez',`<p>Os teus depósitos não foram apagados. Verifica a internet e tenta de novo. Se continuar, sai da conta e volta a entrar.</p><div class="chips"><button type="button" data-k="denovo" aria-pressed="true">Tentar outra vez</button><button type="button" data-k="sair">Sair da conta</button></div>`)],
  carrega:()=>['A abrir…','<section class="band"><div class="in"><p class="mut">A abrir a Carteira…</p></div></section>'],
  entrar:()=>['Segue os teus depósitos a prazo num só sítio.',folha('Entra para guardares os teus depósitos',`<p class="mut">Usas a conta de e-mail que já tens. Se preferires, vê primeiro como fica.</p><div class="chips"><button type="button" data-k="entrar" aria-pressed="true">Entrar</button><button type="button" data-k="demo">Ver um exemplo</button></div>`)+`<section class="band soft"><div class="in"><h2>O que encontras na Carteira</h2><ul class="k-li"><li><b>O que tens em curso</b>Quanto aplicaste, quanto já rendeu e quando vence.</li><li><b>Quanto ganhaste</b>Por mês, por ano, no total e em cada banco.</li><li><b>Valores protegidos</b>Ficam encriptados na base de dados e só aparecem quando entras com a tua conta.</li></ul></div></section>`],
  painel
};
function painel(){
  const h=hojeN(),R=carteira(E.dados.deps,h),vazio=!E.dados.deps.length,sel=ganhosEm(R.ganhos,h,E.per),tot=sel.reduce((s,g)=>s+g.liq,0);
  const topo=vazio?'<p>Ainda não tens depósitos aqui.</p>':`<p class="k-l">Tens em depósitos a prazo</p><p class="k-g">${kz(R.aplicado+R.acumulado)}</p><p>${kz(R.aplicado)} aplicados e ${kz(R.acumulado)} de juros já ganhos que o banco ainda não pagou, sem imposto.</p>`;
  const botoes='<div class="chips"><button type="button" data-k="novo" aria-pressed="true">Acrescentar depósito</button>'+(E.demo?'<button type="button" data-k="fimdemo">Sair do exemplo</button>':'')+'</div>';
  if(vazio)return[topo+botoes,`<section class="band"><div class="in"><div class="k-f">${aviso()}<h2>Acrescenta o primeiro depósito</h2><p class="mut">Podes juntar os que tens agora e também os que já venceram, para veres quanto ganhaste.</p><button type="button" class="cta" data-k="novo">Acrescentar depósito</button></div></div></section>${conta()}`];
  const perto=R.curso.filter(x=>x.faltam<=30),prox=R.curso[0],linhasA=[
    ...perto.map(x=>`<li>${icone2(x.p.b)}<div><b>${esc(x.p.b)}, ${esc(x.p.n)}</b> ${x.faltam===1?'vence amanhã':`vence daqui a ${x.faltam} dias`}, a ${dt(x.vence)}. ${x.recebido?'Falta receberes':'Recebes'} ${kz(x.noFim)}.${x.p.ren==='n'?' Não renova.':` ${renTxt(x.p)}, se não disseres nada ao banco.`}${melhor(x)}</div></li>`),
    ...(!perto.length&&prox?[`<li>${icone2(prox.p.b)}<div>O próximo a vencer é <b>${esc(prox.p.b)}, ${esc(prox.p.n)}</b>, a ${dt(prox.vence)}, daqui a ${prox.faltam} dias.</div></li>`]:[]),
    ...R.P.filter(x=>x.estado==='vencido'&&h-x.vence<=30).map(x=>`<li>${icone2(x.p.b)}<div><b>${esc(x.p.b)}, ${esc(x.p.n)}</b> venceu a ${dt(x.vence)}. Se voltaste a aplicar o dinheiro, acrescenta o novo depósito.</div></li>`),
    ...R.acimaFgd.map(b=>`<li>${icone2(b)}<div>Tens mais de ${kz(FGD)} no <b>${esc(b)}</b>. O fundo de garantia só cobre até esse valor por pessoa em cada banco.</div></li>`)];
  const porB={};for(const g of sel)porB[g.b]=(porB[g.b]||0)+g.liq;const LB=Object.entries(porB).sort((a,b)=>b[1]-a[1]),mb=Math.max(1,...LB.map(x=>x[1]));
  const M=porMes(R.ganhos,R.previstos,h),mx=Math.max(1,...M.map(m=>m.recebido+m.previsto)),prev=R.previstos.reduce((s,g)=>s+g.liq,0),nm=m=>MESC[+m.slice(5)-1]+' '+m.slice(0,4);
  const fut=R.P.filter(x=>x.estado==='futuro'),F=R.P.flatMap(x=>x.fechados.map(k=>({x,k}))).sort((a,b)=>b.k.fim-a.k.fim),VF=E.hist?F:F.slice(0,8);
  return[topo+botoes,`${E.demo||E.aviso?`<section class="band" style="padding-bottom:0"><div class="in">${E.demo?'<p class="k-av">Isto é um exemplo, com valores inventados. Podes mexer à vontade: nada fica guardado.</p>':''}${aviso()}</div></section>`:''}
${linhasA.length?`<section class="band" style="padding-bottom:0"><div class="in"><h2>A ter em conta</h2><ul class="k-al">${linhasA.join('')}</ul></div></section>`:''}
<section class="band"><div class="in"><div class="top"><div>
<h2>Quanto já ganhaste</h2><div class="chips seg" role="group" aria-label="Período">${PER.map(([k,t])=>`<button type="button" data-per="${k}" aria-pressed="${k===E.per}">${t}</button>`).join('')}</div>
<div class="big" style="margin-top:22px">${mais(tot)}</div><p class="mut">Juros recebidos, já sem os ${kz(tot/(1-IAC)*IAC)} de imposto.</p>
${LB.map(([b,v])=>`<div class="pr">${icone2(b)}<b>${esc(b)}</b><strong>${mais(v)}</strong><div class="track"><i style="width:${v/mb*100}%"></i></div></div>`).join('')||'<p>Não recebeste juros neste período.</p>'}
</div><div class="best"><h2>Se parares agora</h2><dl><div><dt>Levantas tudo hoje</dt><dd>${R.jaCerto?'':'Pelo menos '}${kz(R.ja)}</dd></div>${R.preso?`<div><dt>Fica preso até vencer</dt><dd>${kz(R.preso)}</dd></div>`:''}<div><dt>Deixas vencer, sem renovar</dt><dd>${kz(R.noFim)}</dd></div><div><dt>Perdes se levantares já</dt><dd>${kz(Math.max(0,R.curso.filter(x=>x.ja.pode).reduce((s,x)=>s+x.noFim-x.ja.valor,0)))}</dd></div></dl><p class="sm mut">${R.jaCerto?'Calculado com a regra de cada banco para levantar antes do prazo.':'Em alguns depósitos o banco não publica a penalização exacta. Aí contamos só o capital, menos os juros que já recebeste.'}</p>
<dl><div><dt>Taxa líquida média</dt><dd>${pc(R.taxa)}</dd></div><div><dt>Inflação</dt><dd>${pc(INFL*100)}</dd></div></dl><p class="sm mut">${!R.aplicado?'Não tens depósitos em curso.':R.taxa>=INFL*100?'O teu dinheiro está a crescer mais do que os preços.':'Os preços estão a subir mais depressa do que o teu dinheiro cresce.'}</p></div></div></div></section>
<section class="band soft"><div class="in"><h2>${plural(R.curso.length,'depósito','depósitos')} em curso</h2>${R.curso.map(cartao).join('')||'<p>Não tens nenhum depósito em curso.</p>'}${fut.length?`<h3 class="gr">Ainda por começar</h3>${fut.map(x=>`<div class="k-dp"><div class="k-dc">${icone2(x.p.b)}<div><b>${esc(x.p.b)}, ${esc(x.p.n)}</b><span class="sm mut">Começa a ${dataPt(x.p.ini)}</span></div><strong>${kz(x.cap)}</strong></div>${accoes(x)}</div>`).join('')}`:''}</div></section>
<section class="band"><div class="in"><h2>Juros mês a mês</h2><p class="mut">Nos próximos 12 meses deves receber ${kz(prev)}, com as renovações que indicaste e as taxas de hoje.</p>
<div class="k-gr" role="group" aria-label="Juros por mês">${M.map((m,i)=>`<button type="button" data-mes="${i}" class="${m.agora?'ag':''}" aria-label="${nm(m.mes)}: recebido ${kz(m.recebido)}, previsto ${kz(m.previsto)}" data-t="${nm(m.mes)}|${kz(m.recebido)}|${kz(m.previsto)}"><span><i class="pv" style="height:${m.previsto/mx*100}%"></i><i style="height:${m.recebido/mx*100}%"></i></span>${MESC[+m.mes.slice(5)-1]}</button>`).join('')}</div>
<p class="leit" id="k-le"><span><i style="--c:var(--hot)"></i>Recebido</span><span><i style="--c:var(--c2)"></i>Previsto</span><span>Escolhe um mês para veres os valores.</span></p></div></section>
<section class="band" style="padding-top:0"><div class="in"><h2>Por banco</h2><div class="scroll" tabindex="0" role="region" aria-label="Tabela que desliza para o lado"><table class="k-tb"><thead><tr><th>Banco</th><th>Em curso</th><th>Juros a decorrer</th><th>Já ganho</th></tr></thead><tbody>${R.bancos.map(b=>`<tr><td><span class="cel">${icone2(b.b,'s')}${esc(b.b)}</span></td><td>${kz(b.aplicado)}</td><td>${kz(b.acumulado)}</td><td><b>${mais(b.ganho)}</b></td></tr>`).join('')}<tr class="on"><td>Total</td><td>${kz(R.aplicado)}</td><td>${kz(R.acumulado)}</td><td>${mais(R.ganho)}</td></tr></tbody></table></div></div></section>
${F.length?`<section class="band" style="padding-top:0"><div class="in"><h2>Histórico</h2><div class="scroll" tabindex="0" role="region" aria-label="Tabela que desliza para o lado"><table class="k-tb"><thead><tr><th>Depósito</th><th>Terminou</th><th>Capital</th><th>Ganho</th><th><span class="k-oc">Acções</span></th></tr></thead><tbody>${VF.map(({x,k})=>`<tr><td>${esc(x.p.b)}, ${esc(x.p.n)}${k.levantado?'<br><span class="sm mut">Levantado antes do prazo</span>':''}</td><td>${dt(k.fim)}</td><td>${kz(k.cap)}</td><td><b>${mais(k.liq)}</b></td><td><button type="button" class="lnk seta" data-k="editar" data-i="${x.p.id}" aria-label="Editar ${esc(x.p.b)}, ${esc(x.p.n)}">Editar</button></td></tr>`).join('')}</tbody></table></div>${F.length>8?`<button type="button" data-k="hist" style="margin-top:14px">${E.hist?'Mostrar menos':`Mostrar os ${F.length}`}</button>`:''}</div></section>`:''}${conta()}`];
}
const icone2=(b,c)=>LOGOS[b]?icone(b,c):`<span class="bi ini ${c||''}" aria-hidden="true">${esc([...b.replace('Banco ','')][0]||'?')}</span>`;
const accoes=x=>`<div class="k-ac"><button type="button" class="lnk seta" data-k="editar" data-i="${x.p.id}" aria-label="Editar ${esc(x.p.b)}, ${esc(x.p.n)}">Editar</button>${x.estado==='curso'?`<button type="button" class="lnk seta" data-k="parar" data-i="${x.p.id}" aria-label="Já levantei ${esc(x.p.b)}, ${esc(x.p.n)}">Já levantei</button><button type="button" class="lnk seta" data-k="agenda" data-i="${x.p.id}" aria-label="Pôr no calendário o vencimento de ${esc(x.p.b)}, ${esc(x.p.n)}">Pôr no calendário</button>`:''}</div>`;
const cartao=x=>`<div class="k-dp"><div class="k-dc">${icone2(x.p.b)}<div><b>${esc(x.p.b)}, ${esc(x.p.n)}</b><span class="sm mut">${x.p.d} dias a ${pc(media(x.p.ts))}${x.p.ts.length>1?' em média':''}. ${renTxt(x.p)}.${pagDe(x.p)==='f'?'':` Juros pagos ${PAG[pagDe(x.p)].replace(/^./,c=>c.toLowerCase())}.`}</span></div><strong>${kz(x.cap)}</strong></div><div class="track" role="img" aria-label="${Math.round((x.p.d-x.faltam)/x.p.d*100)}% do prazo já passou"><i style="width:${(x.p.d-x.faltam)/x.p.d*100}%"></i></div><div class="k-nu"><span><b>${x.faltam===1?'1 dia':x.faltam+' dias'}</b>para vencer, a ${dt(x.vence)}</span>${pagDe(x.p)==='f'?`<span><b>${mais(x.acumulado)}</b>já rendeu</span><span><b>+${kz(x.juroFim)}</b>rende até ao fim</span>`:`<span><b>${mais(x.recebido)}</b>já recebeste</span><span><b>+${kz(x.prox?x.prox.liq:x.juroFim)}</b>${x.prox?`de juros a ${dt(x.prox.dia)}`:'rende no total'}</span>`}<span><b>${x.ja.pode?(x.ja.certo?'':'≥ ')+kz(x.ja.valor):'Não permite'}</b>se levantares hoje</span></div>${accoes(x)}</div>`;
// Para o dinheiro que está quase a sair: o melhor depósito aberto a todos, para o mesmo tempo
function melhor(x){
  const c=x.noFim,m=melhorNormal(c,x.p.d,x.p.seg||'p'),y=juro(c,x.p.ts,x.p.d,x.p.d)*(1-IAC);
  return m&&m.ganho>y*1.01?`<span class="k-me">Se renovares igual, ganhas ${kz(y)} em ${x.p.d} dias. No ${esc(m.o.b)}, o ${esc(m.o.n)} dá ${kz(m.ganho)} no mesmo tempo.</span>`:'';
}
const conta=()=>E.demo?'':`<section class="band soft"><div class="in"><h2>Conta e segurança</h2><p class="mut">Entraste com ${esc(E.conta.email)}. Os teus depósitos ficam encriptados na base de dados. Num aparelho partilhado, sai da conta no fim.</p><div class="chips"><button type="button" data-k="csv">Descarregar os meus dados</button><button type="button" data-k="sair">Sair da conta</button><button type="button" data-k="apagar">Apagar tudo</button></div></div></section>`;
// Página de entrada
function entrada(av=''){
  $('e-av').textContent=av;
  $('e-f').innerHTML=E.forn.map(f=>`<a class="k-en" href="/conta/entrar/${f}">${logo[f]}<span>Entrar com ${FORN[f][0]}</span></a>`).join('');
}
// Notificações: o sino mostra quantas há por ler e abre a lista. Calculam-se aqui, a partir da Carteira
const sino=$('sino'),lista=document.createElement('div');lista.id='s-p';lista.hidden=true;lista.setAttribute('role','region');lista.setAttribute('aria-label','Notificações');sino.after(lista);
let fila=Promise.resolve();
const LOCAL='zolana-lidas',lidas=()=>{if(E.dados)return E.dados.vistas||[];try{return JSON.parse(localStorage.getItem(LOCAL))||[]}catch{return[]}};
// Enquanto a Carteira não abre, não se sabe o que mostrar
const notas=()=>E.conta&&!E.dados?[]:notificacoes(E.dados?.deps??null,hojeN(),DADOS.mudancas);
const haDias=d=>d==null?'':d===hojeN()?'hoje':d===hojeN()-1?'ontem':dt(d);
const TX=v=>v==null?'sem taxa':pc(v);
const TEXTO={
  vence:({x})=>[`${x.p.n} ${x.faltam===1?'vence amanhã':`vence daqui a ${x.faltam} dias`}`,`A ${dt(x.vence)}. ${x.recebido?'Falta receberes':'Recebes'} ${kz(x.noFim)}. ${renTxt(x.p)}.${melhor(x)}`],
  venceu:({x,c})=>[`${x.p.n} venceu`,`Rendeu ${kz(c.liq)}. ${x.p.ren==='n'?'O dinheiro já está livre para voltares a aplicar.':'Deve ter renovado sozinho. Confirma no banco.'}`],
  juros:({x,liq})=>[`Juros de ${x.p.n}`,`Deves ter recebido ${kz(liq)} na tua conta.`],
  taxas:({m,b})=>[`${b} mudou ${m.length===1?'uma taxa':m.length+' taxas'}`,m.slice(0,3).map(y=>`${esc(y.nome)}: de ${TX(y.de)} para ${TX(y.para)}`).join('<br>')+(m.length>3?`<br>E mais ${m.length-3}`:'')],
  garantia:({b})=>[`Mais de ${kz(FGD)} no ${b}`,'O fundo de garantia só cobre até esse valor por pessoa em cada banco.']
};
function contaSino(){const v=new Set(lidas()),n=notas().filter(x=>!v.has(x.k)).length,b=sino.querySelector('b');b.hidden=!n;b.textContent=n>9?'9+':n;const t=n?`Notificações, ${n} por ler`:'Notificações';sino.setAttribute('aria-label',t);sino.title=t}
function abreSino(a){
  lista.hidden=!a;sino.setAttribute('aria-expanded',a);if(!a)return;
  abreMenu(false);const L=notas(),v=new Set(lidas());
  lista.innerHTML=`<h2 tabindex="-1">Notificações</h2>${L.length?`<ul>${L.map(n=>{const [t,c]=TEXTO[n.tipo](n),nova=!v.has(n.k);return`<li class="${nova?'nova':''}"><button type="button" data-n="${n.tipo}">${icone2(n.b)}<span><b>${nova?'<span class="k-oc">Por ler: </span>':''}${esc(t)}</b><span class="tx">${c}</span><span class="sm mut">${[LOGOS[n.b]||n.tipo==='taxas'?esc(n.b):'',haDias(n.dia)].filter(Boolean).join(', ')}</span></span></button></li>`}).join('')}</ul>`:`<p class="mut">${E.conta&&!E.dados?'Não conseguimos abrir a tua Carteira. Tenta outra vez daqui a pouco.':'Não tens notificações.'}</p>`}<p class="sm mut pe-n">${E.dados?'Avisamos-te aqui 15 e 3 dias antes de um depósito vencer, quando recebes juros e quando os teus bancos mudam as taxas.':E.conta?'':'Entra na tua conta para receberes aqui os avisos dos teus depósitos. <button type="button" class="lnk seta" data-n="entrar">Entrar</button>'}</p>`;
  lista.querySelector('h2').focus({preventScroll:true});lista.scrollTop=0;
  if(L.some(n=>!v.has(n.k)))lida(L.map(n=>n.k));
}
// Guarda o que já foi lido: na Carteira, para valer em todos os aparelhos, ou neste navegador se não houver login
function lida(K){
  if(!E.dados){try{localStorage.setItem(LOCAL,JSON.stringify(K))}catch{}return contaSino()}
  const poe=()=>{E.dados={...E.dados,vistas:K}};poe();contaSino();
  if(E.demo)return;
  fila=fila.then(async()=>{for(let i=0;i<2&&E.dados&&!E.demo;i++){
    const {s,j}=await pede('carteira','PUT',{versao:E.versao,dados:E.dados});
    if(s===200){E.versao=j.versao;return}if(s!==409)return;
    const c=await pede('carteira');if(c.s!==200||!E.dados)return;E.versao=c.j.versao;E.dados=c.j.dados;poe();desenha()}}).catch(()=>{});
}
sino.addEventListener('click',()=>abreSino(lista.hidden));
lista.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;abreSino(false);const n=b.dataset.n;if(n==='entrar')ir('/entrar/');else if(n==='taxas')location.href='/alteracoes/';else ir('/carteira/')});
document.addEventListener('click',e=>{if(!lista.hidden&&!lista.contains(e.target)&&!sino.contains(e.target))abreSino(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!lista.hidden){abreSino(false);sino.focus()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)contaSino()});
// Com sessão aberta, o círculo abre um menu com a Carteira e a saída, em qualquer ecrã
const menu=document.createElement('div');menu.id='c-m';menu.hidden=true;$('conta').after(menu);
const abreMenu=a=>{menu.hidden=!a;if(a&&!lista.hidden)abreSino(false);if(E.conta)$('conta').setAttribute('aria-expanded',a)};
$('conta').addEventListener('click',e=>{if(!E.conta)return;e.preventDefault();abreMenu(menu.hidden);if(!menu.hidden)menu.querySelector('button').focus()});
menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;abreMenu(false);if(b.dataset.m==='sair')sai('sair');else ir('/carteira/')});
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!$('conta').contains(e.target))abreMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){abreMenu(false);$('conta').focus()}});
function topo(){contaSino();const c=$('conta'),e=E.conta&&(E.conta.email||'A tua conta');
  c.toggleAttribute('data-ecra',!e);menu.hidden=true;menu.innerHTML=e?`<p>${esc(e)}</p><button type="button" data-m="carteira">A minha Carteira</button><button type="button" data-m="sair">Sair da conta</button>`:'';
  if(e){c.setAttribute('role','button');c.setAttribute('aria-expanded','false')}else{c.removeAttribute('role');c.removeAttribute('aria-expanded')}
  c.classList.toggle('on',!!e);c.textContent=e?[...e][0].toUpperCase():'Entrar';
  // A letra fica até a fotografia carregar, e continua se não houver
  if(E.conta?.foto){const f=new Image();f.alt='';f.onload=()=>{if(E.conta)c.replaceChildren(f)};f.src='/conta/foto'}
  if(e){c.title=e;c.setAttribute('aria-label',`A tua conta, ${e}`)}else{c.removeAttribute('title');c.removeAttribute('aria-label')}}
const porta=av=>{E.ecra='entrar';E.aviso='';if($('k-d').open)$('k-d').close();desenha();topo();entrada(av);ir('/entrar/')};
$('e-sem').addEventListener('click',()=>{try{sessionStorage.setItem('zolana-sem','1');sessionStorage.removeItem('zolana-pre')}catch{}pre=null;history.replaceState(null,'','/');ir('/')});
function desenha(foco){
  contaSino();
  const [a,b]=T[E.ecra]();$('k-topo').innerHTML=E.ecra==='painel'?a:`<p>${a}</p>`;$('k-c').innerHTML=b;
  if(foco){scrollTo({top:0});($('k-h1')).focus({preventScroll:true})}
}
const vaiPara=(e,av='')=>{E.ecra=e;E.aviso=av;if($('k-d').open)$('k-d').close();desenha(em('/carteira'));if(e==='painel'&&pre){const p=pre;pre=null;formulario(null,p)}};
const erro=t=>{const e=$('k-er');if(e)e.textContent=t};

// Janela
function janela(t,c){const d=$('k-d');d.innerHTML=`<div class="k-ja"><div class="k-jt"><h2 id="k-dt">${t}</h2><button type="button" class="k-x" data-k="fecha" aria-label="Fechar">×</button></div>${c}</div>`;if(!d.open)d.showModal()}
const LEVO=[['','Não sei'],[0,'Não permite'],[1,'Perde todos os juros'],[2,'Perde os juros do período'],[3,'Perde parte dos juros'],[4,'Sem penalização']];
function formulario(p,novo){
  const v=p||{b:DPS[0].b,n:'',cap:0,ts:[],d:0,ini:textoDia(hojeN()),ren:'n',lev:null,...novo},B=DADOS.bancos.map(b=>b.nome).sort((a,b)=>a.localeCompare(b,'pt')),fora=!B.includes(v.b);
  janela(p?'Editar depósito':'Acrescentar depósito',`<form data-k="guardar" data-i="${p?.id||''}" class="f2">
<div class="w"><label for="f-b">Banco</label><select id="f-b">${B.map(b=>`<option ${b===v.b?'selected':''}>${b}</option>`).join('')}<option value="*" ${fora?'selected':''}>Outro banco</option></select></div>
<div class="w" id="f-wbn"><label for="f-bn">Nome do banco</label><input type="text" id="f-bn" maxlength="60" value="${fora?esc(v.b):''}"></div>
<div class="w"><label for="f-cap">Valor aplicado (Kz)</label><input type="text" id="f-cap" inputmode="numeric" autocomplete="off" required value="${v.cap?num(v.cap):''}"></div>
<div class="w" id="f-wo"><label for="f-o">Depósito</label><select id="f-o"></select></div>
<div class="w" id="f-wn"><label for="f-n">Nome do depósito</label><input type="text" id="f-n" maxlength="80" value="${esc(v.n)}"></div>
<div><label for="f-d">Prazo em dias</label><input type="text" id="f-d" inputmode="numeric" autocomplete="off" required value="${v.d||''}"></div>
<div><label for="f-t">Taxa bruta (%)</label><input type="text" id="f-t" inputmode="decimal" autocomplete="off" required></div>
<p class="w sm mut" id="f-nt"></p>
<div><label for="f-ini">Começou a</label><input type="date" id="f-ini" required min="2000-01-01" max="2100-01-01" value="${v.ini}"></div>
<div><label for="f-ren">Quando vence</label><select id="f-ren">${Object.entries(REN).map(([k,t])=>`<option value="${k}" ${k===v.ren?'selected':''}>${t}</option>`).join('')}</select></div>
<div class="w"><label for="f-pag">Quando o banco paga os juros</label><select id="f-pag">${Object.entries(PAG).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></div>
<div class="w" id="f-wl"><label for="f-lev">Se levantares antes</label><select id="f-lev">${LEVO.map(([k,t])=>`<option value="${k}" ${String(v.lev??'')===String(k)?'selected':''}>${t}</option>`).join('')}</select></div>
${p?.fim?`<div class="w chk"><label><input type="checkbox" id="f-fim" checked> Levantado a ${dataPt(p.fim)}</label></div>`:''}
<p class="w warn" id="k-er" role="alert"></p><button class="cta w">Guardar</button>${p?`<button type="button" class="w" data-k="tirar" data-i="${p.id}">Apagar este depósito</button>`:''}</form>`);
  const f=$('k-d');f._ts=v.ts;f._seg=v.seg;const poeT=ts=>{f._ts=ts;$('f-t').value=ts.length?String(+media(ts).toFixed(4)).replace('.',','):'';f._t=$('f-t').value};
  $('f-pag').value=p||v.n?pagDe(v):'f';poeT(v.ts);opcoes(v.o??(p||novo?.b?null:''),v);
  if(v.o)escolhe();pagRen();
}
// Com juros pagos durante o prazo não há juros para juntar ao capital
function pagRen(){const t=$('f-ren').querySelector('[value=t]'),c=$('f-pag').value!=='f';t.disabled=t.hidden=c;if(c&&$('f-ren').value==='t')$('f-ren').value='c'}
const lerK=i=>Math.min(+$(i).value.replace(/\D/g,''),1e12),lerT=()=>parseFloat($('f-t').value.replace(',','.'))||0;
function opcoes(sel,v){
  const b=$('f-b').value,L=DPS.filter(o=>o.b===b).flatMap(o=>Object.keys(o.tx).map(d=>[o,+d]));
  $('f-wbn').hidden=b!=='*';$('f-wo').hidden=!L.length;
  $('f-o').innerHTML='<option value="">Escolhe o depósito</option>'+L.map(([o,d])=>`<option value="${o.id}|${d}">${o.n}, ${d} dias${o.seg==='e'?' (empresas)':''}</option>`).join('')+'<option value="*">Outro, indico eu os dados</option>';
  const igual=sel||(v&&v.n&&L.map(([o,d])=>o.n===v.n&&d===v.d?o.id+'|'+d:'').find(Boolean));
  $('f-o').value=igual||(!L.length||v?.n?'*':'');if(!$('f-o').value&&v?.n)$('f-o').value='*';mostraNome();
}
function mostraNome(){const c=$('f-o').value!=='*';$('f-wn').hidden=$('f-wl').hidden=c;$('f-nt').textContent=c&&$('f-o').value?'A taxa é a que o banco anuncia agora. Se contrataste outra, corrige-a aqui.':''}
function escolhe(){
  const [id,d]=$('f-o').value.split('|'),o=DPS.find(o=>o.id===id);mostraNome();if(!o)return;
  const f=$('k-d'),s=o.seg==='e'?'e':'p',cap=lerK('f-cap'),ts=taxas(o,+d,cap||Math.max(o.min,o.mine||0),s);
  $('f-n').value=o.n;$('f-d').value=d;$('f-pag').value=o.pag||'f';pagRen();$('f-lev').value=o.semlev||o.lev===5?'':o.lev;f._seg=s;
  if(ts){f._ts=ts;$('f-t').value=f._t=String(+media(ts).toFixed(4)).replace('.',',')}
  else $('f-nt').textContent='O banco não anuncia taxa para este valor neste depósito. Indica a taxa que te deram.';
}
async function guarda(f){
  const id=f.dataset.i,cat=$('f-o').value,b=$('f-b').value==='*'?$('f-bn').value.trim():$('f-b').value,cap=lerK('f-cap'),d=+$('f-d').value.replace(/\D/g,''),t=lerT(),ini=$('f-ini').value,w=$('k-d'),lev=$('f-lev').value;
  const mal=!b?'Escreve o nome do banco.':!(cap>0)?'Indica o valor aplicado.':!cat?'Escolhe o depósito, ou “Outro” se não estiver na lista.':!(d>0&&d<=3650)?'Indica um prazo entre 1 e 3650 dias.':!(t>0&&t<=100)?'Indica a taxa anual, por exemplo 12,5.':!/^\d{4}-\d\d-\d\d$/.test(ini)||ini<'2000-01-01'?'Indica a data em que começou.':'';
  if(mal)return erro(mal);
  const ant=E.dados.deps.find(p=>p.id===id),p={id:id||novoId(),b,n:$('f-n').value.trim()||'Depósito a prazo',cap,ts:$('f-t').value===w._t&&w._ts.length?w._ts:[t],d,ini,ren:$('f-ren').value,pag:$('f-pag').value,lev:lev===''?null:+lev};
  if(w._seg==='e'&&cat!=='*')p.seg='e';
  if(ant?.fim&&$('f-fim')?.checked){if(ant.fim<=ini)return erro('A data de início tem de ser anterior ao dia em que levantaste.');p.fim=ant.fim;if(ant.rec!=null)p.rec=ant.rec}
  if(await grava({deps:ant?E.dados.deps.map(x=>x===ant?p:x):[...E.dados.deps,p]}))fim();
}
const fim=()=>{E.aviso='';$('k-d').close();desenha()};
function parar(p){
  const x=posicao(p,hojeN());
  janela('Já levantei este depósito',`<form data-k="levantei" data-i="${p.id}" class="f2"><p class="w mut">${esc(p.b)}, ${esc(p.n)}. O ganho até aqui fica no histórico.</p><div><label for="l-d">Levantaste a</label><input type="date" id="l-d" required min="${textoDia(diaDe(p.ini)+1)}" max="${textoDia(hojeN())}" value="${textoDia(hojeN())}"></div><div><label for="l-j">Juros que recebeste (Kz)</label><input type="text" id="l-j" inputmode="numeric" autocomplete="off" value="${num(Math.max(0,x.ja.valor-x.cap+x.recebido))}"></div><p class="w sm mut">Todos os juros deste último período, já sem imposto${pagDe(p)==='f'?'':', incluindo os que o banco já te pagou'}.${x.ja.certo&&x.ja.pode?'':' Confirma o valor no extracto do banco.'}</p><p class="w warn" id="k-er" role="alert"></p><button class="cta w">Guardar</button></form>`);
}
const novoId=()=>[...crypto.getRandomValues(new Uint8Array(9))].map(b=>b.toString(36).padStart(2,'0')).join('');
const confirma=(t,x,k,i='',b='Apagar')=>janela(t,`<p>${x}</p><div class="chips"><button type="button" data-k="${k}" data-i="${i}" class="k-pe">${b}</button><button type="button" data-k="fecha">Cancelar</button></div>`);
function descarrega(nome,tipo,t){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:tipo}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
// O evento não leva valores, porque o calendário pode estar partilhado
function agenda(p){
  const x=posicao(p,hojeN()),d=n=>textoDia(n).replace(/-/g,''),t=s=>s.replace(/[\\;,]/g,'\\$&').replace(/\s+/g,' ');
  descarrega('vencimento.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Zolana//Carteira//PT','BEGIN:VEVENT',`UID:${p.id}-${x.vence}@zolana`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART;VALUE=DATE:${d(x.vence)}`,`DTEND;VALUE=DATE:${d(x.vence+1)}`,`SUMMARY:${t(`Vence o depósito a prazo no ${p.b}`)}`,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Depósito a prazo quase a vencer','TRIGGER:-P5D','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'));
}
function csv(){
  // Um texto começado por = + - @ podia ser lido como fórmula na folha de cálculo
  const c=v=>typeof v==='number'?String(v).replace('.',','):`"${String(v??'').replace(/^[=+\-@\t]/,"'$&").replace(/"/g,'""')}"`,h=hojeN();
  descarrega('zolana-carteira.csv','text/csv;charset=utf-8','\ufeff'+[['Banco','Depósito','Capital','Taxa anual bruta (%)','Prazo (dias)','Início','Pagamento dos juros','Renovação','Levantado a','Estado','Juros líquidos recebidos'],...E.dados.deps.map(p=>{const x=posicao(p,h);return[p.b,p.n,p.cap,+media(p.ts).toFixed(4),p.d,dataPt(p.ini),PAG[pagDe(p)],renTxt(p),p.fim?dataPt(p.fim):'',{curso:'Em curso',vencido:'Vencido',levantado:'Levantado',futuro:'Por começar'}[x.estado],+x.ganho.toFixed(2)]})].map(l=>l.map(c).join(';')).join('\r\n'));
}
function exemplo(){
  // Depósitos do site abertos a todos, com o prazo mais próximo do pedido
  const h=hojeN(),d=(n,o)=>({id:'ex'+n,...o}),um=(b,dias,cap)=>{const L=DPS.filter(o=>!o.req&&!o.novo&&o.seg.includes('p')).flatMap(o=>Object.keys(o.tx).map(d=>({o,d:+d,ts:taxas(o,+d,cap)}))).filter(x=>x.ts).sort((x,y)=>(y.o.b===b)-(x.o.b===b)||Math.abs(x.d-dias)-Math.abs(y.d-dias)),{o,d:k,ts}=L[0];return{b:o.b,n:o.n,d:k,cap,ts,lev:o.semlev||o.lev===5?null:o.lev}};
  return{deps:[d(1,{...um('BAI',180,3e6),ini:textoDia(h-168),ren:'n'}),d(2,{...um('Atlântico',90,1.5e6),ini:textoDia(h-310),ren:'t'}),d(3,{...um('BFA',365,14e6),ini:textoDia(h-120),ren:'c'}),d(4,{...um('Keve',91,2e6),ini:textoDia(h-250),ren:'n'}),d(5,{...um('BIC',180,8e5),ini:textoDia(h-200),ren:'t',fim:textoDia(h-60),rec:0})]};
}
const ocupa=async(f,fn)=>{const b=f.querySelector('button.cta'),t=b.textContent;b.disabled=true;b.textContent='Um momento…';try{await fn()}finally{if(b.isConnected){b.disabled=false;b.textContent=t}}};
const FORMS={
  guardar:guarda,
  levantei:async f=>{const p=E.dados.deps.find(p=>p.id===f.dataset.i),d=$('l-d').value;if(!d||d<=p.ini||diaDe(d)>hojeN())return erro('Indica um dia depois do início e até hoje.');if(await grava({deps:E.dados.deps.map(x=>x===p?{...p,fim:d,rec:lerK('l-j')}:x)}))fim()}
};
const sai=async p=>{try{const {s}=await pede(p,'POST',{});if(s!==200&&s!==401)throw 0;fechaTudo();porta(p==='apagar'?'A tua Carteira foi apagada.':'')}catch{if($('k-d').open)$('k-d').close();E.aviso='Não foi possível. Verifica a internet e tenta outra vez.';desenha();if(!em('/carteira'))ir('/carteira/')}};
const ACC={
  entrar:()=>ir('/entrar/'),denovo:()=>{E.ecra='carrega';desenha();carrega()},
  demo:()=>{E.demo=true;E.dados=exemplo();vaiPara('painel')},
  fimdemo:()=>{fechaTudo();vaiPara('entrar')},
  novo:()=>formulario(),editar:p=>formulario(p),parar,agenda,csv,fecha:()=>$('k-d').close(),
  tirar:p=>confirma('Apagar este depósito?',`${esc(p.b)}, ${esc(p.n)}, de ${kz(p.cap)}, sai da Carteira e das contas. Não dá para voltar atrás.`,'tirarja',p.id),
  tirarja:async p=>{if(await grava({deps:E.dados.deps.filter(x=>x!==p)}))fim()},
  sair:()=>sai('sair'),
  apagar:()=>confirma('Apagar tudo?','Apagamos todos os depósitos guardados e saímos da tua conta em todos os aparelhos. Não dá para recuperar.','apagarja','','Apagar tudo'),apagarja:()=>sai('apagar'),
  hist:()=>{E.hist=!E.hist;desenha()}
};
$('v-carteira').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.per){E.per=b.dataset.per;desenha();document.querySelector(`[data-per="${E.per}"]`).focus();return}
  if(b.dataset.mes){const [m,r,p]=b.dataset.t.split('|');document.querySelectorAll('[data-mes]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('k-le').innerHTML=`<b>${m}</b><span><i style="--c:var(--hot)"></i>Recebido <b>${r}</b></span><span><i style="--c:var(--c2)"></i>Previsto <b>${p}</b></span>`;return}
  const f=ACC[b.dataset.k];if(f)f(E.dados?.deps.find(p=>p.id===b.dataset.i),b)});
$('v-carteira').addEventListener('submit',e=>{e.preventDefault();const f=e.target;ocupa(f,()=>FORMS[f.dataset.k](f))});
$('v-carteira').addEventListener('change',e=>{const i=e.target.id;if(i==='f-b'){opcoes('');$('f-n').value=''}else if(i==='f-o')escolhe();else if(i==='f-pag')pagRen()});
$('v-carteira').addEventListener('input',e=>{const i=e.target.id;if(i==='f-cap'||i==='l-j'){const v=lerK(i);e.target.value=e.target.value.trim()?num(v):'';if(i==='f-cap'&&$('f-o').value.includes('|')&&$('f-t').value===$('k-d')._t)escolhe()}});
// Voltar atrás no navegador depois de sair não pode mostrar valores antigos
addEventListener('pageshow',e=>{if(e.persisted&&E.dados&&!E.demo){fechaTudo();E.ecra='carrega';desenha();carrega()}});
// Vindo do simulador: abre o formulário já preenchido, mesmo que ainda falte entrar
try{pre=JSON.parse(sessionStorage.getItem('zolana-pre')||'null')}catch{}
addEventListener('zolana:guardar',e=>{pre=e.detail;if(E.ecra==='painel'&&E.dados){pre=null;formulario(null,e.detail)}else try{sessionStorage.setItem('zolana-pre',JSON.stringify(pre))}catch{}});
$('k-d').addEventListener('close',()=>{try{sessionStorage.removeItem('zolana-pre')}catch{}});
// A sessão só se confirma quando faz falta: na Carteira, na entrada ou se este navegador já entrou
const ecra=()=>{if(!visto&&(em('/carteira')||em('/entrar')||ENTROU.sim()))carrega()};addEventListener('zolana:ecra',ecra);contaSino();ecra();
}
