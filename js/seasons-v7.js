/* Scoped navigation polish only. Existing RSVP and music logic remains untouched. */
(function(){
 'use strict';
 const root=document.documentElement;
 const links=Array.from(document.querySelectorAll('.season-index a'));
 const chapters=Array.from(document.querySelectorAll('.seasons-folio > .chapter'));
 if('IntersectionObserver' in window){
  const obs=new IntersectionObserver(entries=>{
   entries.forEach(e=>{if(e.isIntersecting){
    links.forEach(a=>{if(a.hash==='#'+e.target.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
   }});
  },{rootMargin:'-15% 0px -50% 0px',threshold:0});
  chapters.forEach(el=>obs.observe(el));
 }
 const info=document.querySelector('#information');
 let scheduled=false;
 const reading=()=>{scheduled=false;if(info){const threshold=info.getBoundingClientRect().top+window.scrollY-120;root.classList.toggle('reading-poetry',window.scrollY<threshold);}};
 reading();
 window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(reading);}}, {passive:true});
 window.addEventListener('resize',reading);
 const localize=()=>{
  const nav=document.querySelector('.season-index');
  if(nav)nav.setAttribute('aria-label',root.dataset.lang==='zh'?'\u56db\u5b63\u7ae0\u8282':'\u56db\u5b63\u306e\u7ae0');
 };
 localize();
 new MutationObserver(localize).observe(root,{attributes:true,attributeFilter:['data-lang']});
})();
