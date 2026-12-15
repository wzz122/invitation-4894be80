(function(){
 'use strict';
 const root=document.documentElement;
 function update(){
  const lang=root.dataset.lang==='zh'?'zh':'ja';
  document.querySelectorAll('[data-label-'+lang+']').forEach(el=>el.setAttribute('aria-label',el.getAttribute('data-label-'+lang)));
 }
 update();new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['data-lang']});
})();
