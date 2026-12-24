// Leitura de taxas em texto. Sem rede nem ficheiros, para poder ser testado.
//
// Princípio: nunca adivinhar. Guarda-se o "molde" do trecho onde as taxas foram lidas da última vez
// (o texto com cada número trocado por #) e os números que lá estavam. Na leitura seguinte:
//   - molde igual e números iguais      -> confirmada
//   - molde igual e só mudou uma taxa   -> nova, com o valor lido no mesmo sítio
//   - qualquer outra coisa              -> rever (uma pessoa decide; o site mantém o valor antigo)

// Um trecho maior do que isto quer dizer que as taxas apanhadas são de sítios sem relação
const LIMITE=4000;
const ENT={nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',atilde:'ã',otilde:'õ',acirc:'â',ecirc:'ê',ocirc:'ô',agrave:'à',ccedil:'ç',ordm:'º',ordf:'ª',percnt:'%',ndash:'-',mdash:'-'};
export function textoDeHtml(html){
  return html.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg|head|nav|header|footer)\b[\s\S]*?<\/\1\s*>/gi,' ')
    .replace(/<[^>]+>/g,' ').replace(/&#x([0-9a-f]+);/gi,(_,x)=>String.fromCodePoint(parseInt(x,16))).replace(/&#(\d+);/g,(_,x)=>String.fromCodePoint(+x)).replace(/&([a-z]+);/gi,(m,n)=>ENT[n]??ENT[n.toLowerCase()]??m);
}
export const limpar=t=>t.normalize('NFKC').replace(/[\u00ad\u200b-\u200f\ufeff]/g,'').replace(/#/g,' ').replace(/\s+/g,' ').trim();

// Um número com separador de milhares (ponto ou espaço) e casas decimais (vírgula ou ponto)
const NUM=/\d{1,3}(?:[. ]\d{3})+(?:,\d+)?(?!\d)|\d+(?:[.,]\d+)?/g;
export function valor(s){
  s=s.replace(/ /g,'');
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'');
  return parseFloat(s.replace(',','.'));
}
export function numeros(t){
  return [...t.matchAll(NUM)].map(m=>({v:valor(m[0]),i:m.index,f:m.index+m[0].length,pct:/^\s*%/.test(t.slice(m.index+m[0].length,m.index+m[0].length+3))}));
}
export const molde=t=>t.replace(NUM,'#').replace(/\s+/g,' ').toLowerCase();

// Todas as taxas de um depósito, sem repetições
export const taxasDe=tx=>[...new Set(Object.values(tx).flatMap(t=>typeof t==='number'?[t]:Array.isArray(t)?t:t.esc.flatMap(e=>e[1])))];

// O menor trecho do texto que contém todas as taxas, com margem para dar contexto. Tem de estar perto de
// uma palavra como "taxa" ou "TANB": um "DP BFA 10%" num menu não serve de prova.
// O IAC é o imposto sobre os juros: nos preçários vem na mesma linha das taxas, longe do cabeçalho.
const PISTA=/tax|tan\b|tanb|juro|remunera|\biac\b/i;
const simples=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// A palavra que distingue o depósito: "Vantagem" em "DP Vantagem Empresas"
export const palavra=n=>simples(n||'').split(/[^a-z]+/).find(p=>p.length>4&&!/^(deposit|prazo|conta|especial|rendimento|poupanca)/.test(p))||null;
// Percentagens que não são a taxa do depósito: comissões, cartões, indexantes, ou o nome do produto num menu
const ALHEIO=/luibor|comiss|cart[ãa]o|spread|transfer|contribui/iu, NOME=/\bdp [\p{L} ]{0,20}$/iu;
// Uma taxa sozinha é fácil de confundir: tem de vir logo depois de "TANB" ou "taxa …", ou ter o prazo ao lado
function sozinha(t,x,dias,p){
  const antes=t.slice(Math.max(0,x.a-90),x.a);
  // Linha de preçário: nome do depósito, notas, mínimo, a taxa como única percentagem e a seguir o IAC
  if(p){const k=simples(t.slice(Math.max(0,x.a-130),x.a)),i=k.lastIndexOf(p),meio=k.slice(i+p.length);if(i>=0&&!/%/.test(meio)&&!ALHEIO.test(meio)&&/^\s*%(\s*at[ée]\s*[\d.,]+\s*%)?[\s-]*iac\b/i.test(t.slice(x.b,x.b+40)))return true}
  if(ALHEIO.test(antes)||/\biva\b[^%]{0,30}$/i.test(antes)||/^\s*%?\s*a\.\s?m\./.test(t.slice(x.b,x.b+8)))return false;
  // Encostada a outra percentagem: é uma célula de uma linha com vários prazos, de outro depósito
  if(/^\s*%?\s*\d[\d.,]*\s*%/.test(t.slice(x.b,x.b+14))||/%\s*$/.test(antes))return false;
  if(!NOME.test(antes)&&/tanb[^%]{0,40}$|nominal bruta[^%]{0,40}$|\btaxas? [^.(%]{0,45}$/i.test(antes))return true;
  const perto=numeros(t.slice(Math.max(0,x.a-100),x.b+100)).map(n=>n.v);
  return dias.some(d=>perto.includes(d));
}
export function trecho(texto,taxas,dias=[],nome='',margem=60){
  const t=limpar(texto),p=palavra(nome),comNome=x=>p&&simples(t.slice(Math.max(0,x.a-160),x.a)).includes(p)?0:1,limite=soPct=>Math.min(LIMITE,(soPct?400:100)+(soPct?150:60)*taxas.length);
  for(const soPct of[true,false]){
    const n=numeros(t).filter(x=>taxas.includes(x.v)&&(!soPct||x.pct)),conta=new Map(),achados=[];let e=0;
    for(let d=0;d<n.length;d++){
      conta.set(n[d].v,(conta.get(n[d].v)||0)+1);
      while(conta.size===taxas.length){
        achados.push({a:n[e].i,b:n[d].f});
        const c=conta.get(n[e].v)-1;c?conta.set(n[e].v,c):conta.delete(n[e].v);e++;
      }
    }
    // Taxas de outros depósitos pelo meio: o trecho saltou de linha em linha e não prova nada. O 10% é o IAC
    // e o que vem depois de "até" é o máximo de um intervalo.
    const pcts=numeros(t).filter(x=>x.pct),puro=x=>pcts.filter(k=>k.i>=x.a&&k.f<=x.b&&k.v!==10&&!taxas.includes(k.v)&&!/at[ée]\s*$/i.test(t.slice(Math.max(0,k.i-6),k.i))).length<=taxas.length/3;
    const m=achados.filter(x=>x.b-x.a<=limite(soPct)&&(taxas.length<2||puro(x))&&PISTA.test(t.slice(Math.max(0,x.a-220),x.b+60))&&(taxas.length>1||soPct&&sozinha(t,x,dias,p))).sort((x,y)=>comNome(x)-comNome(y)||(x.b-x.a)-(y.b-y.a))[0];
    if(m)return corta(t,m.a,m.b,margem);
  }
  return null;
}
// Alarga até ao espaço mais próximo, sem partir números nem palavras
function corta(t,a,b,mg){
  a=Math.max(0,a-mg);b=Math.min(t.length,b+mg);const N=numeros(t);
  while(a>0&&/\S/.test(t[a-1]))a--;while(b<t.length&&/\S/.test(t[b]))b++;
  const n=N.find(x=>x.i<a&&x.f>a);if(n)a=n.i;const u=N.find(x=>x.i<b&&x.f>b);if(u)b=u.f;
  return {t,a,b,nums:N.filter(x=>x.i>=a&&x.f<=b)};
}
// Os números vêm da leitura do texto inteiro: lidos só no trecho, "3 500" cortado a meio daria outro valor
export function marca(texto,taxas,dias=[],nome=''){
  const s=trecho(texto,taxas,dias,nome);
  if(!s)return null;
  let m='',p=s.a;for(const x of s.nums){m+=s.t.slice(p,x.i)+'#';p=x.f}
  return {molde:(m+s.t.slice(p,s.b)).toLowerCase(),nums:s.nums.map(x=>x.v)};
}

// Diz a quem vai ler à mão o que falta na fonte
function semProva(texto,taxas){
  const tem=new Set(numeros(limpar(texto)).map(x=>x.v)),f=taxas.filter(v=>!tem.has(v));
  if(!f.length)return 'as taxas estão na fonte, mas não juntas';
  if(f.length===taxas.length)return 'as taxas guardadas não aparecem na fonte';
  return `faltam na fonte ${f.length} de ${taxas.length} taxas: ${f.slice(0,6).map(v=>String(v).replace('.',',')+'%').join(', ')}`;
}

// Compara o texto de hoje com a marca guardada
export function comparar(texto,marcaAntiga,tx,{maxMudanca=5,maxTaxa=40,nome=''}={}){
  const taxas=taxasDe(tx),dias=Object.keys(tx).map(Number);
  if(!marcaAntiga){
    const m=marca(texto,taxas,dias,nome);
    return m?{estado:'confirmada',marca:m,primeira:true}:{estado:'rever',motivo:semProva(texto,taxas)};
  }
  const t=limpar(texto),todo=molde(t),i=todo.indexOf(marcaAntiga.molde);
  if(i<0){
    // O texto mudou à volta, mas todas as taxas continuam juntas: confirma e guarda a marca nova
    const m=marca(texto,taxas,dias,nome);
    if(m&&m.nums.length===marcaAntiga.nums.length&&m.nums.every((v,k)=>v===marcaAntiga.nums[k]))return {estado:'confirmada',marca:m};
    return {estado:'rever',motivo:m?'a página mudou de texto; as taxas antigas ainda lá aparecem':'a página mudou e as taxas antigas já não aparecem'};
  }
  if(todo.indexOf(marcaAntiga.molde,i+1)>=0)return {estado:'rever',motivo:'o mesmo trecho aparece mais do que uma vez'};
  const antes=(todo.slice(0,i).match(/#/g)||[]).length,agora=numeros(t).slice(antes,antes+marcaAntiga.nums.length).map(x=>x.v);
  const muda=new Map();
  for(let k=0;k<agora.length;k++){
    const a=marcaAntiga.nums[k],n=agora[k];
    if(a===n)continue;
    if(!taxas.includes(a))return {estado:'rever',motivo:`mudou um número que não é taxa: ${a} para ${n}`};
    if(muda.has(a)&&muda.get(a)!==n)return {estado:'rever',motivo:`a taxa ${a}% passou a valores diferentes`};
    muda.set(a,n);
  }
  if(!muda.size)return {estado:'confirmada',marca:marcaAntiga};
  for(const [a,n] of muda){
    // Se o valor antigo ainda lá está, não se sabe a que prazo pertence a mudança
    if(marcaAntiga.nums.some((v,k)=>v===a&&agora[k]===a))return {estado:'rever',motivo:`só parte dos ${a}% mudou para ${n}%`};
    if(!(n>0&&n<=maxTaxa)||Math.abs(n-a)>maxMudanca)return {estado:'rever',motivo:`mudança grande: ${a}% para ${n}%`};
  }
  // Duas entradas com a mesma taxa que só aparece uma vez na página: não dá para saber qual mudou
  for(const a of muda.keys()){
    const naPagina=marcaAntiga.nums.filter(v=>v===a).length,nosDados=contar(tx,a);
    if(nosDados>1&&naPagina<nosDados)return {estado:'rever',motivo:`a taxa ${a}% serve vários prazos`};
  }
  return {estado:'nova',mudancas:[...muda].map(([de,para])=>({de,para})),tx:trocar(tx,muda),marca:{molde:marcaAntiga.molde,nums:agora}};
}
const contar=(tx,a)=>Object.values(tx).flatMap(t=>typeof t==='number'?[t]:Array.isArray(t)?t:t.esc.flatMap(e=>e[1])).filter(v=>v===a).length;
export function trocar(tx,muda){
  const f=v=>muda.has(v)?muda.get(v):v;
  return Object.fromEntries(Object.entries(tx).map(([d,t])=>[d,typeof t==='number'?f(t):Array.isArray(t)?t.map(f):{...t,esc:t.esc.map(([m,r])=>[m,Array.isArray(r)?r.map(f):f(r)])}]));
}
