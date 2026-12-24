// Movimento. Só corre se a pessoa não pediu menos movimento; sem isto a página fica igual, mas parada.
if(window.gsap){gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
  const $=i=>document.getElementById(i),cenas=[...document.querySelectorAll('.cena')],fim=[];
  const visivel=c=>c.offsetParent!==null;
  // Entrada: a base sobe, as moedas saltam e flutuam poucos segundos
  const entra=c=>{const m=c.querySelectorAll('.moeda');c._t?.kill();if(!m.length){c._t=gsap.fromTo(c.querySelector('.base'),{y:26,autoAlpha:0},{y:0,autoAlpha:1,duration:.6,ease:'power3.out'});return}
    c._t=gsap.timeline().fromTo(c.querySelector('.base'),{y:26,autoAlpha:0},{y:0,autoAlpha:1,duration:.6,ease:'power3.out'})
      .fromTo(m,{y:46,scale:.3,rotation:-50,autoAlpha:0},{y:0,scale:1,rotation:0,autoAlpha:1,duration:.65,ease:'back.out(1.8)',stagger:.1},.25)
      .to(m,{y:i=>i%2?8:-9,rotation:i=>i%2?-8:9,duration:.9,ease:'sine.inOut',yoyo:true,repeat:3,stagger:.12})};
  // Mudar o valor ou o tempo faz as moedas saltar
  const salta=c=>{if(!visivel(c)||!c.querySelector('.moeda')||c._t?.isActive())return;
    c._t=gsap.timeline().to(c.querySelectorAll('.moeda'),{y:-20,rotation:'+=24',duration:.2,ease:'power2.out',stagger:.05}).to(c.querySelectorAll('.moeda'),{y:0,rotation:0,duration:.5,ease:'bounce.out',stagger:.05},.22)};
  const muda=e=>{if(e.target.closest('#valor,#t-v,#tempo,#vals button,#hors button,#q-v,#q-n'))cenas.forEach(salta)};
  document.addEventListener('input',muda);document.addEventListener('click',muda,true);
  const abre=()=>cenas.filter(visivel).forEach(entra);addEventListener('zolana:ecra',abre);abre();
  // Rato: a ilustração inclina e as moedas, mais à frente, deslocam-se mais
  if(matchMedia('(hover:hover) and (pointer:fine)').matches)for(const c of cenas){
    const s=c.closest('.sky'),q=(e,p)=>gsap.quickTo(e,p,{duration:.6,ease:'power3'}),rx=q(c,'rotationX'),ry=q(c,'rotationY'),ms=[...c.querySelectorAll('.moeda')].map((m,i)=>[q(m,'x'),6+i*5]);
    const mv=e=>{const b=s.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;ry(x*16);rx(-y*12);ms.forEach(([f,k])=>f(x*k*2))},sai=()=>{rx(0);ry(0);ms.forEach(([f])=>f(0))};
    s.addEventListener('pointermove',mv);s.addEventListener('pointerleave',sai);fim.push(()=>{s.removeEventListener('pointermove',mv);s.removeEventListener('pointerleave',sai)});
  }
  // Ao chegar a cada parte: figuras sobem, gráficos desenham-se, barras crescem. Uma vez cada.
  const al=[...document.querySelectorAll('.cf .fig'),$('cht'),$('q-cht'),$('rank'),$('prz')];
  gsap.set('.cf .fig',{autoAlpha:0});
  const io=new IntersectionObserver(es=>{for(const x of es){if(!x.isIntersecting)continue;const e=x.target;io.unobserve(e);
    if(e.matches('.fig'))gsap.fromTo(e,{y:34,rotation:-5,autoAlpha:0},{y:0,rotation:0,autoAlpha:1,duration:.8,ease:'back.out(1.6)'});
    else if(e.matches('.graf'))gsap.fromTo(e,{clipPath:'inset(0% 100% 0% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:1.1,ease:'power2.inOut',clearProps:'clipPath'});
    else gsap.from(e.querySelectorAll('.track i'),{scaleX:0,transformOrigin:'left',duration:.7,ease:'power3.out',stagger:.04,clearProps:'transform'});
  }},{threshold:.05,rootMargin:'0px 0px -8% 0px'});al.forEach(e=>io.observe(e));
  return()=>{io.disconnect();fim.forEach(f=>f());document.removeEventListener('input',muda);document.removeEventListener('click',muda,true);removeEventListener('zolana:ecra',abre)};
})}
