// Quem chega à página inicial sem ter entrado nem escolhido continuar sem login vê primeiro a página de entrada
const ENTROU={sim:()=>/(?:^|; )zolana-entrou=1/.test(document.cookie),sem(){try{return sessionStorage.getItem('zolana-sem')==='1'}catch{return true}},poe:s=>{document.cookie=`zolana-entrou=1; Path=/; Secure; SameSite=Lax; Max-Age=${s}`}};
if(location.pathname==='/'&&!ENTROU.sim()&&!ENTROU.sem())history.replaceState(null,'','/entrar/'+location.hash);
if(location.pathname.startsWith('/entrar'))document.documentElement.classList.add('ent');
