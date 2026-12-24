// Gera o site em dist/ a partir de src/, dados/ e publico/. Sem servidor: só ficheiros.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {motor} from './motor.mjs';
const RAIZ=import.meta.dirname,le=p=>fs.readFileSync(path.join(RAIZ,p),'utf8'),json=p=>JSON.parse(le(p));
const D=path.join(RAIZ,'dist');fs.rmSync(D,{recursive:true,force:true});fs.cpSync(path.join(RAIZ,'publico'),D,{recursive:true});
const poe=(p,t)=>{const f=path.join(D,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t)};
const resumo=t=>createHash('sha256').update(t).digest('hex').slice(0,10),sha=t=>`'sha256-${createHash('sha256').update(t).digest('base64')}'`;
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const cfg=json('config.json'),geral=json('dados/geral.json'),hist=json('dados/historico.json');
// Só se publica o que está confirmado: fora ficam as taxas por confirmar e a lista de trabalho `falta`
const T=motor({...geral,...json('dados/depositos.json')});T.avisos(Date.now());
const depositos=json('dados/depositos.json').depositos.filter(o=>!T.DPS.find(x=>x.id===o.id).pc),{falta,...publico}=geral,tesouro=json('dados/tesouro.json');
const DADOS={...publico,tesouro,depositos,mudancas:hist.slice(-200)},M=motor(DADOS),semDep=b=>b.semPublico?'Sem depósitos ao público':'Sem taxas confirmadas';
const pc=v=>v.toLocaleString('pt-PT',{maximumFractionDigits:2})+'%',kz=v=>Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g,' ')+' Kz',data=t=>t.split('-').reverse().join('/');

// Ficheiros com o resumo no nome podem ficar guardados no navegador para sempre
for(const [n,f] of [['inter','inter/files/inter-latin-wght-normal.woff2'],['outfit','outfit/files/outfit-latin-wght-normal.woff2']]){fs.mkdirSync(path.join(D,'fontes'),{recursive:true});fs.copyFileSync(path.join(RAIZ,'node_modules/@fontsource-variable',f),path.join(D,'fontes',n+'.woff2'))}
const css=le('src/estilo.css'),app=['motor','titulos','app','posicoes','tesouro','carteira'].map(f=>le(`src/${f}.js`)).join('\n'),gsap=le('node_modules/gsap/dist/gsap.min.js').replace(/\n\/\/# sourceMappingURL.*/,''),mov=le('src/movimento.js');
const F={css:`/a/estilo.${resumo(css)}.css`,app:`/a/app.${resumo(app)}.js`,gsap:`/a/gsap.${resumo(gsap)}.js`,mov:`/a/movimento.${resumo(mov)}.js`};
poe(F.css,css);poe(F.app,app);poe(F.gsap,gsap);poe(F.mov,mov);
// Botão do tema nas páginas de texto (na aplicação é app.js que trata dele)
const temaBotao=`(()=>{const b=document.getElementById('tema'),v=()=>{const e=TEMA.escuro(),t='Mudar para modo '+(e?'claro':'escuro');b.classList.toggle('esc',e);b.setAttribute('aria-label',t);b.title=t};b.addEventListener('click',()=>{TEMA.v=TEMA.escuro()?'light':'dark';try{localStorage.setItem('zolana-modo',TEMA.v)}catch{}TEMA.aplica();v()});v()})();`;
const FT=`/a/tema.${resumo(temaBotao)}.js`;poe(FT,temaBotao);
const tema=le('src/tema.js'),dadosJs='const DADOS='+JSON.stringify(DADOS).replace(/</g,'\\u003c')+';';
const entrada=le('src/entrada.js'),hashes=new Set([sha(tema),sha(dadosJs),sha(entrada)]);

const topo=le('src/topo.html'),rodape=le('src/rodape.html'),urls=[];
function pagina({url,titulo,desc,corpo,fim,attr='',ld,app,fora}){
  if(!fora)urls.push(url);const u=cfg.endereco+url;let l='';
  if(ld){const t=JSON.stringify(ld).replace(/</g,'\\u003c');l=`<script type="application/ld+json">${t}</script>\n`;hashes.add(sha(t))}
  poe(url.slice(1)+'index.html',`<!DOCTYPE html>
<html lang="pt" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
${cfg.indexar?'':'<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${u}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Zolana"><meta property="og:locale" content="pt_AO"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${u}"><meta property="og:image" content="${cfg.endereco}/img/icone-180.png">
<meta name="theme-color" content="#820ad1">
<link rel="icon" type="image/png" href="/img/icone-64.png"><link rel="apple-touch-icon" href="/img/icone-180.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/fontes/outfit.woff2" as="font" type="font/woff2" crossorigin>
<script>${tema}</script>${app?`\n<script>${entrada}</script>`:''}
<link rel="stylesheet" href="${F.css}">
${l}</head>
<body${attr}>
${corpo}
${fim}
</body>
</html>
`)}
const T0='Zolana: onde o teu dinheiro rende mais',T1='Simulador de depósitos a prazo | Zolana',T2='Carteira | Zolana',T3='Entrar | Zolana',T4='Títulos do Tesouro ou depósito a prazo | Zolana',nB=new Set(depositos.map(o=>o.b)).size;
const infl={inflacao:pc(geral.inflacao.valor),inflacaoMes:geral.inflacao.mes,inflacaoFonte:geral.inflacao.fonte,inflacaoNome:geral.inflacao.nome};
let corpo=le('src/corpo.html').replace('{{topo}}',()=>topo).replace('{{entrar}}',()=>le('src/entrar.html')).replace('{{tesouro}}',()=>le('src/tesouro.html')).replace('{{carteira}}',()=>le('src/carteira.html')).replace('{{rodape}}',()=>rodape).replace(/\{\{(\w+)\}\}/g,(m,k)=>esc(infl[k]??m));
const fimApp=`<script>${dadosJs}</script>\n<script src="${F.app}"></script>\n<script src="${F.gsap}"></script>\n<script src="${F.mov}"></script>`;
const at=` data-t-inicio="${T0}" data-t-sim="${T1}" data-t-cart="${T2}" data-t-ent="${T3}" data-t-tes="${T4}"`;
pagina({url:'/',titulo:T0,desc:`Compara ${depositos.length} depósitos a prazo em kwanzas de ${nB} bancos de Angola. Indica o valor e o tempo e vê quanto ganhas, já sem imposto.`,corpo,fim:fimApp,attr:at,app:1});
const so=(v,x='')=>{const a=`<main id="${v}"${x} hidden>`,b='<div id="v-comparar">';if(!corpo.includes(a)||!corpo.includes(b))throw new Error('o corpo da página mudou: rever os ecrãs');return corpo.replace(a,`<main id="${v}"${x}>`).replace(b,'<div id="v-comparar" hidden>')};
pagina({url:'/simulador/',titulo:T1,desc:'Escolhe o banco, o valor e o tempo e vê quanto rende o teu depósito a prazo em Angola, com imposto e renovações.',corpo:so('v-simular'),fim:fimApp,attr:at,app:1});
pagina({url:'/tesouro/',titulo:T4,desc:'Compara Bilhetes e Obrigações do Tesouro de Angola com o melhor depósito a prazo, já sem imposto nem custos.',corpo:so('v-tesouro'),fim:fimApp,attr:at,app:1});
pagina({url:'/carteira/',titulo:T2,desc:'Guarda os teus depósitos a prazo e vê quanto ganhaste, o que está em curso e o que está a vencer. Os valores ficam encriptados.',corpo:so('v-carteira'),fim:fimApp,attr:at,app:1});
// Fora do mapa do site: não tem conteúdo próprio
pagina({url:'/entrar/',titulo:T3,desc:'Entra na Zolana para guardares os teus depósitos a prazo.',corpo:so('v-entrar',' class="sky"'),fim:fimApp,attr:at,app:1,fora:1});

// Páginas de texto
const fimT=`<script src="${FT}"></script>`;
const texto=(o)=>pagina({...o,corpo:`<a class="salta" href="#c">Saltar para o conteúdo</a>\n${topo.replace(/<a id="conta".*?<\/a>/,'').replace(/<button type="button" id="sino".*?<\/button>/,'').replace(/ data-ecra/g,'')}<main id="c"><header class="band sky"><div class="in">${o.cab}</div></header>\n<section class="band"><div class="in">${o.corpo}</div></section></main>\n${rodape}`,fim:fimT});
const linhasTx=o=>Object.entries(o.tx).flatMap(([d,t])=>{const f=(r,x='')=>`<tr><td>${d} dias${x}</td><td>${[].concat(r).map(pc).join(', ')}</td><td>${pc(M.media([].concat(r))*(1-M.IAC))}</td></tr>`;return t.esc?t.esc.map(([m,r],i)=>f(r,`, desde ${kz(m)}`)):[f(t)]}).join('');
for(const b of geral.bancos){
  const L=depositos.filter(o=>o.b===b.nome),ico=`<span class="bi"><img src="${b.simbolo}" alt=""></span>`;
  texto({url:`/bancos/${b.slug}/`,titulo:`Depósitos a prazo: ${b.nome} | Zolana`,desc:L.length?`${L.length===1?'Um depósito':L.length+' depósitos'} a prazo em kwanzas: ${b.nome}. Taxas por prazo, mínimos e condições, com a fonte e a data de leitura.`:`${b.nome}: ${semDep(b).toLowerCase()}.`,
    cab:`<div class="tit">${ico}<h1>Depósitos a prazo: ${esc(b.nome)}</h1></div>`,
    corpo:(L.length?`<div class="deps">${L.map(o=>`<article class="dep"><h2>${esc(o.n)}</h2><p class="mut">Desde ${kz(o.min)}${o.mine?` (empresas, ${kz(o.mine)})`:''}. ${o.seg==='p'?'Para particulares':o.seg==='e'?'Para empresas':'Para particulares e empresas'}. ${M.levTxt(o)}.</p>${[o.req==='premium'&&'Só para clientes Premium',o.rever&&'O banco alterou a página: taxa em revisão',o.conf,o.novo].filter(Boolean).map(t=>`<p class="warn">${esc(t)}</p>`).join('')}<div class="scroll"><table><thead><tr><th>Prazo</th><th>Taxa anual bruta</th><th>Taxa anual líquida</th></tr></thead><tbody>${linhasTx(o)}</tbody></table></div>${o.obs?`<p class="sm">${esc(o.obs)}.</p>`:''}<p class="sm mut"><a href="${esc(o.u)}">Fonte no banco</a>, lida a ${data(o.lido)}.</p></article>`).join('')}</div>`:'')+(L.length?'':b.semPublico?'<p>Este banco não anuncia depósitos a prazo ao público.</p>':'<p>Ainda não temos taxas confirmadas deste banco.</p>')+(L.length?`<a class="cta" href="/simulador/#banco=${encodeURIComponent(b.nome)}">Simular neste banco</a>`:'')});
}
texto({url:'/bancos/',titulo:'Bancos com depósitos a prazo em Angola | Zolana',desc:`Os ${geral.bancos.length} bancos de Angola e os depósitos a prazo que anunciam.`,cab:'<h1>Bancos</h1>',corpo:`<ul class="lb">${geral.bancos.map(b=>{const n=depositos.filter(o=>o.b===b.nome).length;return`<li><a href="/bancos/${b.slug}/"><span class="bi"><img src="${b.simbolo}" alt=""></span><span><b>${esc(b.nome)}</b><span class="sm mut">${n?n+(n===1?' depósito':' depósitos'):semDep(b)}</span></span></a></li>`}).join('')}</ul>`});
texto({url:'/alteracoes/',titulo:'Alterações de taxas | Zolana',desc:'Mudanças nas taxas dos depósitos a prazo em Angola, por data.',cab:'<h1>Alterações de taxas</h1>',corpo:hist.length?`<p class="mut">A data é a do dia em que registámos a mudança. O banco pode ter mudado a taxa antes.</p><div class="scroll"><table><thead><tr><th>Data</th><th>Depósito</th><th>Antes</th><th>Agora</th></tr></thead><tbody>${[...hist].reverse().slice(0,300).map(h=>`<tr><td>${data(h.data)}</td><td>${esc(h.banco)}, ${esc(h.nome)}</td><td>${h.de==null?'':pc(h.de)}</td><td>${h.para==null?'':pc(h.para)}</td></tr>`).join('')}</tbody></table></div>`:'<p>Ainda não registámos nenhuma alteração. Começámos a guardar o histórico a 24/12/2026.</p>'});
texto({url:'/privacidade/',titulo:'Privacidade | Zolana',desc:'Que dados a Zolana guarda.',cab:'<h1>Privacidade</h1>',corpo:'<p>Para comparar e simular não precisas de conta. Não usamos ferramentas de publicidade.</p><p>O valor, o tempo e os filtros que escolhes ficam guardados só no teu navegador, para os encontrares na visita seguinte. Podes apagá-los nas definições do navegador.</p><p>Os cálculos são feitos no teu aparelho. O valor que simulas não é enviado para nós. A empresa que aloja o site recebe os dados técnicos normais de qualquer visita, como o endereço IP.</p><p>Quando nos avisas de que uma taxa mudou, guardamos só o depósito, o prazo, a taxa que indicaste e o dia. Não guardamos quem enviou.</p><h2>Se usares a Carteira</h2><p>Entras com a tua conta Google ou Microsoft, que nos confirma quem és e nos indica o teu e-mail e, no caso do Google, a tua fotografia. Não recebemos a tua senha nem temos acesso às tuas mensagens.</p><p>Os depósitos que acrescentas são encriptados antes de ficarem na nossa base de dados, com uma chave diferente para cada conta, guardada fora da base de dados. Só aparecem a quem entra com a tua conta. Quem gere a Zolana tem acesso técnico à chave, mas só a usamos para te mostrar a tua Carteira.</p><p>As notificações são preparadas no teu aparelho, a partir da tua Carteira. Guardamos quais já leste, também encriptado.</p><p>Na base de dados ficam esse conteúdo encriptado, um código que identifica a tua conta, as sessões abertas e a data da última mudança. O teu nome e o teu e-mail não ficam lá: o e-mail e o endereço da fotografia ficam só num cookie do teu navegador.</p><p>Usamos três cookies, só para a entrada: um dura 10 minutos, enquanto entras; outro mantém a sessão até 14 dias; e o terceiro só assinala que já entraste neste navegador. Podes apagar tudo quando quiseres, na Carteira, no botão “Apagar tudo”.</p>'});
texto({url:'/404/',titulo:'Página não encontrada | Zolana',desc:'Esta página não existe.',cab:'<h1>Esta página não existe</h1>',corpo:'<p>O endereço pode ter mudado.</p><a class="cta" href="/">Ver os depósitos</a>'});
fs.renameSync(path.join(D,'404/index.html'),path.join(D,'404.html'));fs.rmdirSync(path.join(D,'404'));urls.splice(urls.indexOf('/404/'),1);

// Dados abertos, para a app móvel
poe('api/depositos.json',JSON.stringify({actualizado:M.ULTIMA,impostoPercentagem:geral.imposto,inflacao:geral.inflacao,depositos:depositos.map(o=>({id:o.id,banco:o.b,nome:o.n,moeda:'AOA',clientes:o.seg==='pe'?['particular','empresa']:[o.seg==='p'?'particular':'empresa'],minimo:o.min,minimoEmpresa:o.mine??o.min,permiteReforcos:o.ref==null?null:!!o.ref,levantamentoAntecipado:o.semlev?null:M.LEV[o.lev],condicaoEntrada:o.novo??null,requisito:o.req??null,pagamentoJuros:M.PAG[o.pag||'f'],aviso:o.conf??null,emRevisao:!!o.rever,observacao:o.obs??null,taxas:Object.entries(o.tx).flatMap(([d,t])=>(t.esc||[[o.min,t]]).map(([m,r])=>({dias:+d,desde:m,ate:t.max??null,tanbPorPeriodo:[].concat(r)}))),fonte:o.u,lidoEm:o.lido}))}));
poe('api/tesouro.json',JSON.stringify(tesouro));
poe('manifest.webmanifest',JSON.stringify({name:'Zolana',short_name:'Zolana',lang:'pt',start_url:'/',display:'standalone',background_color:'#ffffff',theme_color:'#820ad1',icons:[{src:'/img/icone-180.png',sizes:'180x180',type:'image/png'},{src:'/img/icone-64.png',sizes:'64x64',type:'image/png'}]}));
poe('robots.txt',cfg.indexar?`User-agent: *\nAllow: /\nSitemap: ${cfg.endereco}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n');
poe('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${cfg.endereco}${u}</loc><lastmod>${M.ULTIMA}</lastmod></url>`).join('')}</urlset>\n`);
poe('_headers',`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Content-Security-Policy: default-src 'none'; script-src 'self' ${[...hashes].join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; manifest-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
/a/*
  Cache-Control: public, max-age=31536000, immutable
/api/*
  Access-Control-Allow-Origin: *
`);
console.log(`dist/: ${urls.length} páginas, ${depositos.length} depósitos, última leitura ${M.ULTIMA}`);
