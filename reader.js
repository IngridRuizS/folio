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
function size(){
 let im=paper.firstElementChild;if(!im)return;
 let r=im.naturalWidth/im.naturalHeight||2/3,w=Math.min(stage.clientWidth,stage.clientHeight*r);
 paper.style.width=w+'px';paper.style.height=w/r+'px'
}
new ResizeObserver(size).observe(stage);
function show(b,i=0){
 book=b;at=i;turn=drag=null;busy=false;panel.close();$('modes').hidden=true;
 $('title').textContent=b.title;document.title=b.title+' · Folio';
 let im=pic(b.pages[i]);im.alt=b.title+', page '+(i+1);im.onload=size;paper.replaceChildren(im);size();
 $('prev').disabled=$('back').disabled=!i;$('next').disabled=$('fwd').disabled=i===b.pages.length-1;
 $('count').innerHTML=(i+1)+' <small> / '+b.pages.length+'</small>';
 for(let n of [i-1,i+1])if(b.pages[n])pic(b.pages[n])
}
function start(d){
 if(!book?.pages[at+d]||busy)return false;
 let old=paper.firstElementChild,fresh=pic(book.pages[at+d]),fold=document.createElement('div');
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
 paint(from+(to-from)*(.5-.5*Math.cos(Math.PI*f)));if(f<1)requestAnimationFrame(tick);else show(book,at+(commit?state.d:0))}
 requestAnimationFrame(tick)
}
function go(d){if(!turn&&start(d))finish(true)}
$('prev').onclick=$('back').onclick=()=>go(-1);$('next').onclick=$('fwd').onclick=()=>go(1);
// Folio gestures: short swipes in both directions, with native touch events for iOS.
function beginGesture(x,y,touch,id){
 if(!book||turn||busy||drag)return false;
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
  if(ax>=6&&ax>=ay*1.1)drag.axis='x';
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
  if(n<.3||n>.7)go(n<.3?-1:1)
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
$('grid').onclick=()=>{if(!book||turn)return;modal('Pages','<div class=grid id=tiles></div>');book.pages.forEach((src,i)=>{let b=document.createElement('button');b.className='tile'+(at===i?' selected':'');let im=pic(src);im.loading='lazy';b.append(im,''+(i+1));b.onclick=()=>show(book,i);$('tiles').append(b)})};
function modes(){ $('mode').innerHTML=icon(mode)+mode+icon('down');$('modes').replaceChildren();for(let name of ['Flip','Slide','Instant']){let b=document.createElement('button');b.textContent=name;if(mode===name)b.className='selected';b.onclick=()=>{mode=name;modes();$('modes').hidden=true};$('modes').append(b)}}
modes();$('mode').onclick=()=>{$('modes').hidden=!$('modes').hidden;$('modes').style.left=Math.min(innerWidth-134,$('mode').getBoundingClientRect().left)+'px'};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#mode,#modes'))$('modes').hidden=true});
$('full').hidden=!document.fullscreenEnabled;$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
if(embedded)show(embedded)
