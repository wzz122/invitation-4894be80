(function(){
 'use strict';
 var root=document.documentElement;
 function update(){
  var lang=root.dataset.lang==='zh'?'zh':'ja';
  document.querySelectorAll('[data-alt-'+lang+']').forEach(function(el){el.alt=el.getAttribute('data-alt-'+lang);});
  document.querySelectorAll('[data-label-'+lang+']').forEach(function(el){el.setAttribute('aria-label',el.getAttribute('data-label-'+lang));});
 }
 update();new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['data-lang']});
})();