/* Soundtrack controller. No audio extraction, external autoplay, or file upload. */
(function(){
 'use strict';
 var cfg=window.INVITE||{},track=cfg.musicTrack||{};
 var root=document.documentElement,audio=document.querySelector('.js-audio'),btn=document.querySelector('.js-music');
 var panel=document.querySelector('#soundtrack-dialog'),status=panel.querySelector('.soundtrack-status');
 var play=panel.querySelector('.soundtrack-play'),input=panel.querySelector('#soundtrack-file');
 var wrap=document.querySelector('.js-open-music-wrap'),switcher=document.querySelector('.js-open-music');
 var isPreview=cfg.musicPreview===true,ready=!!track.src,objectUrl=null,loadError=false,localName='',lastFocus=null;
 var available=cfg.music!==false&&(ready||isPreview);
 if(ready)audio.src=track.src;
 if(wrap)wrap.hidden=!ready;
 if(switcher)switcher.checked=false;
 panel.querySelector('.soundtrack-local').hidden=!isPreview;
 panel.querySelector('.soundtrack-official').href=track.officialUrl||'https://www.youtube.com/watch?v=bxlLAdXypCY';
 function text(zh,ja){return root.dataset.lang==='zh'?zh:ja;}
 function render(){
  var playing=!audio.paused;
  btn.setAttribute('aria-pressed',String(playing));
  btn.setAttribute('title','Life Is Beautiful - The Afters');
  btn.querySelector('.music__off .t-zh').textContent=ready?'\u64ad\u653e\u97f3\u4e50':'\u97f3\u4e50\u8bd5\u542c';
  btn.querySelector('.music__off .t-ja').textContent=ready?'\u97f3\u697d\u3092\u6d41\u3059':'\u97f3\u697d\u306e\u8a66\u8074';
  status.classList.toggle('error',loadError);
  if(loadError){status.textContent=text('\u65e0\u6cd5\u64ad\u653e\u8fd9\u4e2a\u97f3\u9891\u3002\u8bf7\u68c0\u67e5\u6587\u4ef6\u683c\u5f0f\u6216\u97f3\u9891\u8def\u5f84\u3002','\u97f3\u6e90\u3092\u518d\u751f\u3067\u304d\u307e\u305b\u3093\u3002\u30d5\u30a1\u30a4\u30eb\u3068\u8a2d\u5b9a\u3092\u3054\u78ba\u8a8d\u304f\u3060\u3055\u3044\u3002');}
  else if(ready){status.textContent=localName?text('\u5df2\u8f7d\u5165\u672c\u5730\u8bd5\u64ad\u6587\u4ef6\uff1a','\u8a66\u8074\u7528\u30d5\u30a1\u30a4\u30eb\uff1a')+localName:text('\u80cc\u666f\u97f3\u4e50\u5df2\u5c31\u7eea\u3002','\u97f3\u6e90\u306e\u6e96\u5099\u304c\u3067\u304d\u307e\u3057\u305f\u3002');}
  else{status.textContent=text('\u5f53\u524d\u9884\u89c8\u672a\u88c5\u5165\u8fd9\u9996\u6b4c\u7684\u97f3\u9891\u3002\n\u53ef\u9009\u62e9\u672c\u673a\u6587\u4ef6\u8bd5\u64ad\uff0c\u6216\u6253\u5f00\u5b98\u65b9\u8bd5\u542c\u3002','\u3053\u306e\u30d7\u30ec\u30d3\u30e5\u30fc\u306b\u97f3\u6e90\u306f\u307e\u3060\u542b\u307e\u308c\u3066\u3044\u307e\u305b\u3093\u3002\n\u304a\u624b\u6301\u3061\u306e\u30d5\u30a1\u30a4\u30eb\u3001\u307e\u305f\u306f\u516c\u5f0f\u52d5\u753b\u3067\u8a66\u8074\u3067\u304d\u307e\u3059\u3002');}
  play.hidden=!ready;
  play.textContent=playing?text('\u6682\u505c','\u4e00\u6642\u505c\u6b62'):text('\u64ad\u653e','\u518d\u751f');
  panel.querySelector('.soundtrack-local-note').textContent=text('\u4ec5\u5728\u5f53\u524d\u6d4f\u89c8\u5668\u8bd5\u64ad\uff0c\u4e0d\u4f1a\u4e0a\u4f20\u3001\u4fdd\u5b58\u6216\u81ea\u52a8\u5d4c\u5165\u7f51\u9875\u3002','\u9078\u3093\u3060\u97f3\u6e90\u306f\u3053\u306e\u753b\u9762\u3067\u306e\u8a66\u8074\u306b\u306e\u307f\u4f7f\u7528\u3057\u307e\u3059\u3002\u9001\u4fe1\u30fb\u4fdd\u5b58\u306f\u3055\u308c\u307e\u305b\u3093\u3002');
  panel.querySelector('.soundtrack-official').textContent=text('\u6253\u5f00\u5b98\u65b9\u8bd5\u542c\uff08YouTube\uff09','\u516c\u5f0f\u52d5\u753b\u3092\u958b\u304f\uff08YouTube\uff09');
  panel.querySelector('.soundtrack-close').setAttribute('aria-label',text('\u5173\u95ed\u97f3\u4e50\u8bbe\u7f6e','\u97f3\u697d\u8a2d\u5b9a\u3092\u9589\u3058\u308b'));
 }
 function open(){lastFocus=document.activeElement;render();if(!panel.open)panel.showModal();}
 function setPlaying(on){
  if(!available)return;
  if(!on){audio.pause();render();return;}
  if(!ready){open();return;}
  loadError=false;
  var promise=audio.play();
  if(promise&&promise.catch)promise.catch(function(err){
   if(err&&err.name==='NotAllowedError'){loadError=false;open();}
   else{loadError=true;render();open();}
  });
 }
 function toggle(){if(!ready)open();else setPlaying(audio.paused);}
 play.addEventListener('click',function(){setPlaying(audio.paused);});
 panel.querySelector('.soundtrack-close').addEventListener('click',function(){panel.close();});
 panel.addEventListener('click',function(e){if(e.target===panel){var r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}});
 panel.addEventListener('close',function(){if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});});
 input.addEventListener('change',function(){
  var f=input.files&&input.files[0];if(!f)return;
  if(f.size>80*1024*1024||(!f.type.startsWith('audio/')&&!/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name))){loadError=true;render();return;}
  audio.pause();if(objectUrl)URL.revokeObjectURL(objectUrl);
  objectUrl=URL.createObjectURL(f);audio.src=objectUrl;audio.load();localName=f.name;ready=true;loadError=false;
  if(wrap)wrap.hidden=false;render();
 });
 audio.addEventListener('play',render);audio.addEventListener('pause',render);
 audio.addEventListener('error',function(){loadError=true;render();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)audio.pause();});
 window.addEventListener('pagehide',function(){audio.pause();});
 new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-lang']});
 if(available){
  var credit=document.createElement('button');credit.type='button';credit.className='soundtrack-credit';credit.textContent='Life Is Beautiful / The Afters';
  credit.addEventListener('click',open);document.querySelector('.footer').appendChild(credit);
 }
 window.InvitationSoundtrack={available:available,setPlaying:setPlaying,toggle:toggle,open:open};
 render();
})();
