// A página abre sempre clara. Só fica escura se a pessoa carregar no botão; a escolha fica guardada neste navegador.
// O tema do sistema ou da janela que mostra a página não conta, por isso o esquema de cores é imposto aqui.
const TEMA={v:'light',escuro(){return this.v==='dark'},aplica(){const h=document.documentElement,c=this.v==='dark'?'dark':'only light';if(h.dataset.theme!==this.v)h.dataset.theme=this.v;if(h.style.getPropertyValue('color-scheme')!==c||h.style.getPropertyPriority('color-scheme')!=='important')h.style.setProperty('color-scheme',c,'important')}};
try{if(localStorage.getItem('zolana-modo')==='dark')TEMA.v='dark'}catch{}
TEMA.aplica();
