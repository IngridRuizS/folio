const $=s=>document.getElementById(s),icons={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',studio:'M3 6h7l2 2h9v12H3zM3 6V4h7l2 2h7v2',down:'M6 9l6 6 6-6',Flip:'M4 4h16v10l-6 6H4zM14 20v-6h6',Slide:'M2 12h20m-5-5 5 5-5 5M7 7l-5 5 5 5',Instant:'M14 2 4 14h7l-1 8 10-12h-7z',close:'M5 5l14 14M19 5 5 19',remove:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3',replace:'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>',esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(let k of ['prev','next','grid','full','studio'])$(k).innerHTML=icon(k);
$('studio').innerHTML+='<span class=label>My booklets</span>';
$('back').innerHTML=icon('prev');$('fwd').innerHTML=icon('next');
let book,at=0,mode=matchMedia('(prefers-reduced-motion: reduce)').matches?'Instant':'Flip',drag,turn,busy=false,toastTimer;
const paper=$('paper'),stage=$('stage'),panel=$('panel');
function say(msg){let t=$('toast');(panel.open?panel:document.body).append(t);t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,4000)}
function modal(title,html,close=()=>panel.close()){
 document.body.append($('toast'));$('toast').hidden=true;
 panel.innerHTML='<div class=row><h2 class=space>'+title+'</h2><button id=close aria-label="Close">'+icon('close')+'</button></div>'+html;
 $('close').onclick=close;if(!panel.open)panel.showModal();panel.scrollTop=0
}
function pic(src){let im=new Image();im.alt='';im.src=src;im.draggable=false;im.onerror=()=>say('This page could not load.');return im}
const readingModes=['Flip','Slide','Instant','Continuous Scroll'];
const scrolling=()=>mode==='Continuous Scroll';
try{
 let saved=localStorage.getItem('folio.readingMode');
 if(readingModes.includes(saved))mode=saved
}catch{}
let frame;
function reveal(){
 document.body.classList.remove('immersive')
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'||e.key==='Tab')reveal()
});
// Track center taps independently of page turns, including during animations.
let centerTap;
function inCenter(x){
 let bounds=paper.getBoundingClientRect();
 return Math.abs(x-bounds.left-bounds.width/2)<=bounds.width*.25
}
document.addEventListener('pointerdown',()=>{centerTap=null},true);
stage.addEventListener('pointerdown',e=>{
 if(book&&e.isPrimary&&!e.button&&!readerZoomed()&&inCenter(e.clientX))
  centerTap={id:e.pointerId,x:e.clientX,y:e.clientY}
});
function checkTap(e){
 if(centerTap&&(e.pointerId!==centerTap.id||
    Math.hypot(e.clientX-centerTap.x,e.clientY-centerTap.y)>=10))centerTap=null
}
stage.addEventListener('pointermove',checkTap);
stage.addEventListener('pointercancel',()=>{centerTap=null});
stage.addEventListener('pointerup',e=>{
 checkTap(e);
 if(centerTap&&inCenter(e.clientX)&&!readerZoomed()&&!panel.open)
  document.body.classList.toggle('immersive');
 centerTap=null
});
stage.addEventListener('scroll',()=>{
 if(!scrolling()||!book)return;
 centerTap=null;
 if(frame)return;
 frame=requestAnimationFrame(()=>{
  frame=null;
  if(!scrolling())return;
  let y=stage.scrollTop+stage.clientHeight/2;
  let lo=0,hi=paper.children.length-1;
  while(lo<hi){
   let mid=(lo+hi+1)>>1;
   if(paper.children[mid].offsetTop<=y)lo=mid;
   else hi=mid-1
  }
  if(stage.scrollTop<=0)lo=0;
  else if(stage.scrollTop+stage.clientHeight>=stage.scrollHeight-1)lo=paper.children.length-1;
  if(at!==lo)updateCount(lo)
 })
});
function jump(i){
 if(!paper.children[i])return;
 updateCount(i);
 let im=paper.children[i];
 stage.scrollTop=im.offsetTop-Math.max(0,(stage.clientHeight-im.offsetHeight)/2)
}
function renderFlow(i){
 paper.removeAttribute('style');
 let images=book.pages.map((src,n)=>{
  let im=new Image();
  im.alt=book.title+', page '+(n+1);
  im.loading=Math.abs(i-n)<=1?'eager':'lazy';
  im.decoding='async';
  im.src=src;
  return im
 });
 paper.replaceChildren(...images);
 jump(i);
 // Keep the visible page anchored as mixed-size images load.
 let anchor=images[i],top=anchor.offsetTop;
 let observer=new ResizeObserver(()=>{
  if(!anchor.isConnected||!scrolling()){observer.disconnect();return}
  stage.scrollTop+=anchor.offsetTop-top;
  anchor=images[at];top=anchor.offsetTop
 });
 images.forEach(im=>observer.observe(im));
 flowObserver=observer
}
let flowObserver;
const desktop=matchMedia('(min-width:681px) and (min-height:501px) and (hover:hover) and (pointer:fine)');
let paired=false;
function spreadControl(){
 const button=$('spread');
 button.hidden=!desktop.matches||scrolling()||book.pages.length<3;
 button.setAttribute('aria-pressed',String(paired));
 document.body.classList.toggle('paired',paired&&!scrolling())
}
$('spread').onclick=()=>{
 if(turn)return;
 paired=!paired;
 show(book,at)
};
desktop.addEventListener('change',()=>{
 if(!book)return;
 if(paired&&!desktop.matches){
  paired=false;
  if(!scrolling()){turn=drag=null;busy=false;renderPages(at)}
 }
 spreadControl()
});
// The cover stands alone. Interior spreads start at zero-based indices 1, 3, 5…
function hasPair(i){return paired&&i>0&&i+1<book.pages.length}
function adjacent(d){
 if(!paired||!at)return at+d;
 return Math.max(0,at+2*d)
}
function pageView(i){
 function page(n){
  const im=pic(book.pages[n]);
  im.alt=book.title+', page '+(n+1);
  im.onload=size;
  return im
 }
 if(!hasPair(i))return page(i);
 const pair=document.createElement('div');
 pair.className='pair';
 pair.append(page(i),page(i+1));
 return pair
}
function renderPages(i){
 if(paired&&i>0&&i%2===0)i--;
 paper.replaceChildren(pageView(i));size();
 updateCount(i);
 for(let d of [-1,1]){
  const n=adjacent(d);
  if(book.pages[n])pic(book.pages[n])
 }
}
function size(){
 if(scrolling())return;
 let im=paper.firstElementChild;if(!im)return;
 const ratio=image=>image.naturalWidth/image.naturalHeight||2/3;
 let r=im.classList.contains('pair')?2*Math.max(...Array.from(im.children,ratio)):ratio(im);
 let w=Math.min(stage.clientWidth,stage.clientHeight*r);
 paper.style.width=w+'px';paper.style.height=w/r+'px'
}
new ResizeObserver(size).observe(stage);
function show(b,i=0){
 let turning=busy;
 flowObserver?.disconnect();
 document.body.classList.toggle('flow',scrolling());
 if(!turning)reveal();
 book=b;at=i;turn=drag=null;busy=false;panel.close();$('modes').hidden=true;
 $('title').textContent=b.title;document.title=b.title+' · Folio';
 if(b.pages.length<3)paired=false;
 spreadControl();
 if(scrolling())return renderFlow(i);
 renderPages(i)
}
function updateCount(i){
 at=i;
 $('prev').disabled=$('back').disabled=!i;$('next').disabled=$('fwd').disabled=!book.pages[scrolling()?i+1:adjacent(1)];
 $('count').innerHTML=(i+1)+(!scrolling()&&hasPair(i)?'–'+(i+2):'')+' <small> / '+book.pages.length+'</small>';
}
function start(d){
 const target=adjacent(d);
 if(!book?.pages[target]||busy)return false;
 let old=paper.firstElementChild,fresh=pageView(target),fold=document.createElement('div');
 fold.className='sheet';paper.prepend(fresh);paper.append(fold);turn={d,old,fresh,fold,p:0};return true
}
function paint(p){
 let {old,fresh,fold,d}=turn;turn.p=p;
 if(mode==='Slide'){old.style.transform='translateX('+(-100*d*p)+'%)';fresh.style.transform='translateX('+(100*d*(1-p))+'%)';fold.hidden=true;return}
 let x=100*(1-p),skew=12*Math.sin(Math.PI*p),a=x+skew,b=x-skew,pt=v=>(d===1?v:100-v)+'%';
 old.style.clipPath='polygon('+pt(0)+' 0,'+pt(a)+' 0,'+pt(b)+' 100%,'+pt(0)+' 100%)';
 let width=Math.min(40,90*p);
 fold.style.clipPath='polygon('+pt(a-width)+' 0,'+pt(a)+' 0,'+pt(b)+' 100%,'+pt(b-width)+' 100%)';
 fold.style.background='linear-gradient('+(90*d+skew*.7)+'deg,#c7c5c0 '+(x-width)+'%,#fdfcf9 '+(x-width*.74)+'%,#e6e4df '+(x-width*.18)+'%,#aaa8a4 '+x+'%)';
 fresh.style.filter='brightness('+(1-.23*Math.sin(Math.PI*p))+')'
}
function finish(commit){
 let state=turn;if(!state)return;busy=true;
 let t0=performance.now(),from=state.p,to=commit?1:0;
 function tick(t){if(turn!==state)return;let f=mode==='Instant'?1:Math.min(1,(t-t0)/((mode==='Slide'?285:550)*Math.abs(to-from)+1));
 paint(from+(to-from)*(.5-.5*Math.cos(Math.PI*f)));if(f<1)requestAnimationFrame(tick);else show(book,commit?adjacent(state.d):at)}
 requestAnimationFrame(tick)
}
function go(d){if(book&&scrolling())return jump(at+d);if(!turn&&start(d))finish(true)}
$('prev').onclick=$('back').onclick=()=>go(-1);$('next').onclick=$('fwd').onclick=()=>go(1);
// Folio gestures: short swipes in both directions, with native touch events for iOS.
function beginGesture(x,y,touch,id){
 if(scrolling()||!book||turn||busy||drag)return false;
 drag={x,y,touch,id,axis:null,started:performance.now()};return true
}
function moveGesture(x,y){
 if(!drag||busy)return false;
 let dx=drag.x-x,dy=drag.y-y,ax=Math.abs(dx),ay=Math.abs(dy);
 if(drag.touch&&ay>=7&&ax<ay*1.5){
  drag.axis='y';
  return false
 }
 if(!drag.axis){
  if(ax>=10&&ax>=ay*1.1)drag.axis='x';
  else if(ay>=10&&ay>ax*1.2)drag.axis='y';
 }
 if(drag.axis!=='x')return false;
 if(!turn&&ax>=6)start(Math.sign(dx));
 let distance=drag.touch?Math.max(60,Math.min(110,paper.clientWidth*.35)):Math.max(1,paper.clientWidth);
 if(turn&&mode!=='Instant')paint(Math.min(1,Math.max(0,dx*turn.d/distance)));
 return true
}
function endGesture(x,y){
 if(!drag)return;
 let g=drag;moveGesture(x,y);drag=null;
 let dx=g.x-x,dy=g.y-y,ax=Math.abs(dx),ay=Math.abs(dy),elapsed=Math.max(1,performance.now()-g.started);
 let threshold=g.touch?16:25;
 let commit=g.axis==='x'&&ax>=ay&& (ax>=threshold||(g.touch&&ax>=10&&ax/elapsed>=.28));
 if(turn){if(!busy)finish(commit&&dx*turn.d>0)}
 else if(commit)go(Math.sign(dx));
 else if(!g.axis&&Math.hypot(dx,dy)<7){
  let n=(x-paper.getBoundingClientRect().left)/Math.max(1,paper.clientWidth);
  if((n<.25||n>.75)&&!inCenter(g.x))go(n<.25?-1:1)
 }
}
function cancelGesture(){drag=null;if(turn&&!busy)finish(false)}
stage.onpointerdown=e=>{
 if(e.pointerType==='touch'||!e.isPrimary||e.button)return;
 if(beginGesture(e.clientX,e.clientY,false,e.pointerId)){try{stage.setPointerCapture(e.pointerId)}catch{}}
};
stage.onpointermove=e=>{if(drag&&!drag.touch&&e.pointerId===drag.id)moveGesture(e.clientX,e.clientY)};
stage.onpointerup=e=>{if(drag&&!drag.touch&&e.pointerId===drag.id)endGesture(e.clientX,e.clientY)};
stage.onpointercancel=e=>{if(drag&&!drag.touch&&e.pointerId===drag.id)cancelGesture()};
stage.onlostpointercapture=e=>{if(drag&&!drag.touch&&e.pointerId===drag.id)cancelGesture()};
function readerZoomed(){return window.visualViewport?.scale>1.01}
function updateReaderZoom(){
 stage.style.touchAction=readerZoomed()?'auto':'';
 if(readerZoomed()&&drag?.touch)cancelGesture()
}
window.visualViewport?.addEventListener('resize',updateReaderZoom);
updateReaderZoom();
document.addEventListener('touchstart',e=>{
 if(drag?.touch&&e.touches.length>1)cancelGesture()
},{capture:true,passive:true});
stage.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){if(drag?.touch)cancelGesture();return}
 if(readerZoomed())return;
 let t=e.changedTouches[0];if(t)beginGesture(t.clientX,t.clientY,true,t.identifier)
},{passive:true});
stage.addEventListener('touchmove',e=>{
 if(!drag?.touch)return;
 if(readerZoomed())return cancelGesture();
 if(e.touches.length!==1){cancelGesture();return}
 let t=Array.from(e.touches).find(t=>t.identifier===drag.id);
 if(t&&moveGesture(t.clientX,t.clientY)&&e.cancelable)e.preventDefault()
},{passive:false});
stage.addEventListener('touchend',e=>{
 if(!drag?.touch)return;
 if(readerZoomed())return cancelGesture();
 let t=Array.from(e.changedTouches).find(t=>t.identifier===drag.id);
 if(t)endGesture(t.clientX,t.clientY)
},{passive:true});
stage.addEventListener('touchcancel',()=>{if(drag?.touch)cancelGesture()},{passive:true});
document.onkeydown=e=>{if(panel.open)return;if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);if(e.key==='Escape')$('modes').hidden=true};
$('grid').onclick=()=>{if(!book||turn)return;modal('Pages','<div class=grid id=tiles></div>');book.pages.forEach((src,i)=>{let b=document.createElement('button');b.className='tile'+((at===i||(!scrolling()&&hasPair(at)&&i===at+1))?' selected':'');let im=pic(src);im.loading='lazy';b.append(im,''+(i+1));b.onclick=()=>show(book,i);$('tiles').append(b)})};
function modes(){ $('mode').innerHTML=(scrolling()?'Scroll':icon(mode)+mode)+icon('down');$('modes').replaceChildren();for(let name of readingModes){let b=document.createElement('button');b.textContent=name;if(mode===name)b.className='selected';b.onclick=()=>{if(turn)return;
 let change=mode!==name;
 mode=name;
 try{localStorage.setItem('folio.readingMode',mode)}catch{}
 modes();$('modes').hidden=true;
 if(change&&book)show(book,at)};$('modes').append(b)}}
modes();$('mode').onclick=()=>{$('modes').hidden=!$('modes').hidden;$('modes').style.left=Math.min(innerWidth-190,$('mode').getBoundingClientRect().left)+'px'};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#mode,#modes'))$('modes').hidden=true});
$('full').hidden=!document.fullscreenEnabled;$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
if(embedded)show(embedded)
