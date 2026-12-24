// Avisos por e-mail antes de um depósito vencer. Só para quem os liga na Carteira.
// O e-mail sai pela Brevo, que não precisa de domínio próprio. Leva o banco e a data, nunca valores.
const DIA=86400,diaDe=t=>Math.round(Date.parse(t+'T00:00:00Z')/864e5),pt=n=>new Date(n*864e5).toISOString().slice(0,10).split('-').reverse().join('/');
// Dia em Luanda (UTC+1, sem hora de verão)
export const hojeLuanda=s=>Math.floor((s+3600)/DIA);
export const podeAvisar=env=>!!(env.BREVO_CHAVE&&env.AVISOS_REMETENTE);
// Dia em que vence o período em curso; null se o depósito já terminou ou ainda não começou. Igual a posicao() em src/posicoes.js
export function vence(p,hoje){
  const ini=diaDe(p.ini);if(p.fim||ini>hoje)return null;
  const v=ini+(p.ren==='n'?1:Math.floor((hoje-ini)/p.d)+1)*p.d;return v>hoje?v:null;
}
// Avisos a enviar hoje: um a 15 dias e outro a 3. A chave impede que o mesmo se repita
export function porAvisar(deps,enviados,hoje){
  return deps.flatMap(p=>{
    const v=vence(p,hoje);if(v===null)return[];
    const faltam=v-hoje,marco=faltam<=3?3:faltam<=15&&p.d>15?15:0,chave=`${p.id}:${v}:${marco}`;
    return marco&&!enviados.includes(chave)?[{p,v,faltam,chave}]:[];
  }).sort((a,b)=>a.v-b.v);
}
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),FIM={n:'Não renova sozinho.',c:'Renova sozinho, se não disseres nada ao banco.',t:'Renova sozinho, se não disseres nada ao banco.'};
const quando=n=>n===1?'amanhã':`daqui a ${n} dias`;
export function mensagem(L,origem,parar){
  const linhas=L.map(({p,v,faltam})=>`${p.b}, ${p.n}: vence ${quando(faltam)}, a ${pt(v)}. ${FIM[p.ren]}`);
  const assunto=L.length===1?`O teu depósito no ${L[0].p.b} vence ${quando(L[0].faltam)}`:`Tens ${L.length} depósitos quase a vencer`;
  return corpo(assunto,linhas,'Vê quanto recebes e se há um depósito que rende mais.',origem,parar);
}
export const boasVindas=(origem,parar)=>corpo('Os avisos da Zolana estão ligados',['Vais receber um e-mail 15 dias antes de cada depósito vencer e outro 3 dias antes.'],'Se este e-mail foi parar ao spam, marca-o como seguro para não perderes os próximos.',origem,parar);
function corpo(assunto,linhas,nota,origem,parar){
  return{assunto,parar,texto:[...linhas,'',nota,`${origem}/carteira/`,'',`Deixar de receber avisos: ${parar}`].join('\n'),
    html:`<!DOCTYPE html><html lang="pt"><body style="margin:0;padding:24px;font:16px/1.5 Arial,sans-serif;color:#1f1230;background:#fff"><div style="max-width:520px"><h1 style="font-size:22px;color:#820ad1">${esc(assunto)}</h1>${linhas.map(l=>`<p>${esc(l)}</p>`).join('')}<p>${esc(nota)}</p><p><a href="${origem}/carteira/" style="display:inline-block;padding:12px 22px;border-radius:24px;background:#820ad1;color:#fff;text-decoration:none">Abrir a Carteira</a></p><p style="font-size:13px;color:#6b6175">Recebes este e-mail porque ligaste os avisos na Zolana. <a href="${parar}" style="color:#6b6175">Deixar de receber</a></p></div></body></html>`};
}
// 'ok', 'recusado' (este endereço não aceita) ou 'falhou' (problema geral: tentar mais tarde)
export async function envia(env,para,m){
  const r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_CHAVE,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({sender:{name:'Zolana',email:env.AVISOS_REMETENTE},to:[{email:para}],subject:m.assunto,htmlContent:m.html,textContent:m.texto,headers:{'List-Unsubscribe':`<${m.parar}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}})}).catch(()=>null);
  if(r?.ok)return'ok';
  const c=r?(await r.json().catch(()=>({}))).code:'rede';console.error('e-mail não enviado',r?.status,c);
  return r?.status===400&&c==='invalid_parameter'?'recusado':'falhou';
}
