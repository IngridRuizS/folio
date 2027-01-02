import qrcode from 'qrcode-generator';
import * as pdf from 'pdfjs-dist/build/pdf.mjs';
import * as docx from 'docx-preview';
import capture from 'html2canvas';
import cover from './cover.jpg';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs';
import shell from './reader.txt';
pdf.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}));
function sample(){
 let pages=[cover];
 for(let [j,[name,lines,sky,ink]] of [
 ['First light','A thread of gold slips through the pines.','​#f6e2c3','#244652'],
 ['The river','Below the ridge, water finds its way west.','#d7e6de','#173f4a'],
 ['High country','The air thins. Even the birds fall silent.','#ffe3bb','#703b3a'],
 ['Dusk','The last light lingers on the highest peak.','#f5b599','#302e49'],
 ['Nightfall','A thousand stars settle over the valley.','#233148','#0c1a29']
 ].entries()){
 let c=document.createElement('canvas');c.width=900;c.height=1350;let g=c.getContext('2d'),rand=()=>Math.random();
 g.fillStyle=sky.slice(-7);g.fillRect(0,0,900,1350);g.fillStyle=j===4?'#faeccb':'#e75629';g.beginPath();g.arc(235+j*107,575,85,0,7);g.fill();
 for(let k=0;k<8;k++){g.fillStyle=ink;g.globalAlpha=.18+k*.11;g.beginPath();g.moveTo(0,1350);let h=0;for(let x=0;x<=900;x++){h=h*.96+(rand()-.5)*7;g.lineTo(x,680+k*86+92*Math.sin(x/165+j+k*4)+31*Math.cos(x/59+k)+h)}g.lineTo(900,1350);g.fill()}
 g.globalAlpha=.12;g.fillStyle='white';for(let k=0;k<90000;k++)g.fillRect(rand()*900,rand()*1350,2,2);
 g.globalAlpha=1;g.fillStyle=j===4?'#fff4dc':ink;g.textAlign='center';g.font='20px Arial';g.fillText('F I E L D   N O T E S     /     0'+(j+1),450,124);g.font='92px Georgia';g.fillText(name,450,270);g.font='italic 34px Georgia';g.fillText(lines,450,355);pages.push(c.toDataURL('image/jpeg',.85))
 }
 return {title:'The Quiet Mountain',pages}
}
let db,home,draft;
async function task(fn){try{await fn()}catch(e){say(e.message||String(e))}}
async function local(method,arg){
 if(!db)db=await new Promise((ok,no)=>{let r=indexedDB.open('folio',1);r.onupgradeneeded=()=>r.result.createObjectStore('books',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 return new Promise((ok,no)=>{let tx=db.transaction('books','readwrite'),r=tx.objectStore('books')[method](arg);tx.oncomplete=()=>ok(r.result);tx.onabort=()=>no(tx.error)})
}
async function library(){
 modal('My booklets','<p>'+'Drafts stay in this browser. Publishing requires write access to IngridRuizS/folio on GitHub.'+'</p><div class=row><button id=create class=primary>＋ New booklet</button><div class=space></div></div><div id=list></div>');
 $('create').onclick=()=>edit({id:crypto.randomUUID(),title:'',pages:[]});
 let list=$('list'),books=await local('getAll');
 for(let b of books){let row=document.createElement('div');row.className='row item';row.innerHTML='<b>'+esc(b.title)+'</b><small>'+b.pages.length+' pages</small><button>Read</button><button class=outline>Edit</button>';let im=pic(b.pages[0]);im.className='thumb';row.prepend(im);let [read,change]=row.querySelectorAll('button');read.onclick=()=>openDraft(b);change.onclick=()=>edit(b);list.append(row)}
}
function edit(b){
 draft=structuredClone(b);
 modal('Edit booklet','<div class="row wrap"><input class=space id=name placeholder="Booklet title" maxlength=100 aria-label="Booklet title"><button class=outline id=save>Save draft</button></div><button id=drop>＋ Add pages · JPG, PNG, PDF or DOCX</button><input id=files type=file accept=".jpg,.jpeg,.png,.pdf,.docx" multiple hidden><div id=pages class=grid></div><div class="row wrap"><button id=preview>Preview</button><button id=export class=outline>Export HTML</button><button id=publish class=primary>Publish</button></div><p id=status></p>',()=>task(library));
 $('name').value=b.title;$('name').oninput=e=>{draft.title=e.target.value;$('status').replaceChildren()};
 $('drop').onclick=()=>pick(-1);$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();if(!$('drop').disabled)add([...e.dataTransfer.files],-1)};
 $('save').onclick=()=>task(async()=>{await save();await library()});
 $('preview').onclick=()=>task(async()=>{await save();openDraft(draft)});
 $('export').onclick=()=>task(()=>download(draft.title+'.html'));$('publish').onclick=()=>task(publish);draw()
}
function validate(){if(!draft.title.trim()||!draft.pages.length)throw Error('Enter a title and add at least one page.')}
async function save(){validate();await local('put',draft)}
function draw(){
 if($('url')&&!$('publish').disabled)$('status').replaceChildren();

 let pages=draft.pages;$('pages').replaceChildren();
 pages.forEach((src,i)=>{let tile=document.createElement('div');tile.className='tile';tile.append(pic(src),''+(i+1),document.createElement('br'));
 for(let [k,label,fn,off] of [['prev','Move earlier',()=>pages.splice(i-1,0,...pages.splice(i,1)),i===0],['next','Move later',()=>pages.splice(i+1,0,...pages.splice(i,1)),i===pages.length-1],['replace','Replace',()=>pick(i)],['remove','Remove',()=>pages.splice(i,1)]]){
 let btn=document.createElement('button');btn.innerHTML=icon(k);btn.title=label;btn.setAttribute('aria-label',label+' page '+(i+1));btn.disabled=!!off;btn.onclick=()=>{fn();draw()};tile.append(btn)}
 $('pages').append(tile)})
}
function pick(i){let f=$('files');f.value='';f.multiple=i<0;f.onchange=()=>add([...f.files],i);f.click()}
function lock(v){panel.querySelectorAll('button,input').forEach(x=>x.disabled=v);panel.oncancel=v?e=>e.preventDefault():null;if(!v){let status=$('status');let keep=document.createDocumentFragment();keep.append(...status.childNodes);draw();status.append(keep)}}
async function add(files,i){
 if(!files.length)return;
 lock(true);let pages=[];
 try{for(let file of files){$('status').textContent='Reading '+file.name+'…';pages.push(...await convertFile(file))}
 if(!pages.length)throw Error('No pages found.');
 draft.pages.splice(i<0?draft.pages.length:i,i<0?0:1,...pages);
 if(!$('name').value)draft.title=$('name').value=files[0].name.replace(/\.[^.]+$/,'');
 $('status').textContent=pages.length+' page(s) imported. Review formatting before sharing.'}
 catch(e){$('status').textContent='Import failed. '+e.message}finally{lock(false)}
}
async function convertFile(f){
 let out=[];
 if(/\.pdf$/i.test(f.name)){
 let doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;
 try{for(let i=1;i<=doc.numPages;i++){let page=await doc.getPage(i),vp=page.getViewport({scale:1}),viewport=page.getViewport({scale:2250/Math.max(vp.width,vp.height)}),c=document.createElement('canvas');c.width=viewport.width;c.height=viewport.height;await page.render({canvasContext:c.getContext('2d'),viewport}).promise;out.push(c.toDataURL('image/jpeg',.94));page.cleanup()}}finally{await doc.destroy()}
 }else if(/\.docx$/i.test(f.name)){
 let box=document.createElement('div');box.style='position:absolute;left:-12000px;top:0;width:1100px;background:white;color:black;font:16px serif';document.body.append(box);
 try{await docx.renderAsync(f,box,box,{renderAltChunks:false,useBase64URL:true,ignoreLastRenderedPageBreak:false});await document.fonts.ready;
 for(let s of box.querySelectorAll('section.docx')){s.style.boxShadow='none';s.style.overflow='visible';let h=Math.round(parseFloat(getComputedStyle(s).minHeight))||s.offsetHeight;
 let c=await capture(s,{scale:2,logging:false,height:s.scrollHeight,backgroundColor:'#fff'});
 for(let y=0;y<c.height;y+=2*h){let p=document.createElement('canvas');p.width=c.width;p.height=2*h;let ctx=p.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,p.width,p.height);ctx.drawImage(c,0,-y);out.push(p.toDataURL('image/jpeg',.95))}}
 }finally{box.remove()}
 }else if(/\.(png|jpe?g)$/i.test(f.name)){
 let im=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,3000/Math.max(im.width,im.height));c.width=im.width*scale;c.height=im.height*scale;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close();out.push(c.toDataURL(f.type==='image/png'?'image/png':'image/jpeg',.96))
 }else throw Error('Use JPG, PNG, PDF or Word (.docx).');return out
}
const repo='IngridRuizS/folio',base='https://ingridruizs.github.io/folio/';
function shareURL(filename){
 if(SHARE_FILES.includes(filename))return base+'share/'+filename;
 // Single-file uploads made since the last build use the lightweight Folio card.
 if(/^book-[a-f0-9-]+[.]html$/i.test(filename))return base+'share/?book='+encodeURIComponent(filename);
 return base+encodeURIComponent(filename)
}
function output(){
 validate();
 const title=esc(draft.title)+' · Folio';
 return shell
  .replace('BOOK_DATA',()=>JSON.stringify({title:draft.title,pages:draft.pages}).replaceAll('<','\\u003c'))
  .replace('Create, read and share digital booklets.','Read this booklet on Folio.')
  .replace('property="og:title" content="Folio"',()=>'property="og:title" content="'+title+'"')
  .replace('<title>Folio</title>',()=>'<title>'+title+'</title>')
}
function download(name){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([output()],{type:'text/html'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function downloadQR(url,title){
 const qr=qrcode(0,'M');
 qr.addData(url);
 qr.make();
 // Four clear modules around the code and whole pixels for crisp printing.
 const size=qr.getModuleCount(),scale=20;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=(size+8)*scale;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='white';
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle='black';
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  if(qr.isDark(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
 }
 const link=document.createElement('a');
 link.href=canvas.toDataURL('image/png');
 link.download=title+'-QR.png';
 link.click()
}
async function publish(){
 await save();
 let filename='book-'+draft.id+'.html',url=base+filename;
 let status=$('status');
 status.innerHTML='<strong>Publish on GitHub</strong><br>Anyone can see these pages and their history. A new version uses the same link. Your draft stays on this device.<br><button id=manual class=outline>Download for GitHub</button> <a target="_blank" rel="noopener" href="https://github.com/'+repo+'/upload/main">Open GitHub upload ↗</a><br>Upload the downloaded file with its original name and choose Commit changes. GitHub sign-in is required.<br><br><strong>Reader link after deployment</strong><input id=url style="width:100%" readonly><button id=copy>Copy link</button><a id=visit target="_blank" rel="noopener">Check link ↗</a> <button id=downloadQR>Download QR code</button>';
 $('downloadQR').onclick=()=>downloadQR(url,draft.title);
 $('manual').onclick=()=>download(filename);$('url').value=$('visit').href=url;
 $('copy').onclick=()=>task(async()=>{await navigator.clipboard.writeText(shareURL(filename));say('Link copied')});
 if(location.protocol==='file:'||location.origin==='https://ingridruizs.github.io'){
 status.insertAdjacentHTML('beforeend','<details><summary style="cursor:pointer;margin-top:14px">Direct publishing for the owner</summary><p>Use a fine-grained GitHub token limited to IngridRuizS/folio with Contents read and write. It goes directly to GitHub and is cleared after use. Never enter a password here.</p><input id=key type=password autocomplete=off placeholder="Repository token" aria-label="Repository token"> <button id=push class=primary>Publish publicly</button><div id=result role=status></div></details>');
 $('push').onclick=async()=>{
 let key=$('key').value.trim();$('key').value='';
 if(!key.startsWith('github_pat_')){$('result').textContent='Use a fine-grained GitHub token.';return}
 let api='https://api.github.com/repos/'+repo+'/contents/'+filename;
 let headers={Authorization:'Bearer '+key,Accept:'application/vnd.github+json'};
 lock(true);
 try{
 $('result').textContent='Checking GitHub…';
 let read=await fetch(api+'?ref=main',{headers,cache:'no-store',redirect:'error'});
 if(!read.ok&&read.status!==404)throw Error('GitHub could not check the file. Check access and retry.');
 let sha=read.ok?(await read.json()).sha:undefined;
 let file=new Blob([output()]);if(file.size>70000000)throw Error('This booklet is too large. Split it into smaller booklets.');
 let content=await new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(file)});
 $('result').textContent='Uploading…';
 let put=await fetch(api,{method:'PUT',redirect:'error',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Publish Folio booklet',branch:'main',sha,content})});
 if(!put.ok)throw Error('GitHub returned '+put.status+'. Check repository access and try again.');
 $('result').textContent='Committed to GitHub. Allow a few minutes for Pages to update, then check the link.';refreshShelf()
 }catch(e){$('result').textContent=e.message}finally{lock(false)}
 }
 }
 status.scrollIntoView({block:'nearest'})
}
panel.addEventListener('close',()=>{if($('key'))$('key').value='' });
function dashboard(){
 document.body.classList.add('dashboard');
 document.title='Dashboard · Folio';
 $('title').textContent='Dashboard';
 $('shelf').hidden=false;
 refreshShelf()
}
function openDraft(b){
 document.body.classList.remove('dashboard');
 $('shelf').hidden=true;
 show(b)
}
async function details(file,revision){
 const key='folio:cover:'+file.sha;
 try{let cached=localStorage.getItem(key);if(cached)return JSON.parse(cached)}catch{}
 // Read only Folio's serialized data. Never execute a publication's scripts.
 const path=encodeURIComponent(file.path);
 let response=await fetch('https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+path).catch(()=>null);
 const pinned=response?.ok;
 if(!pinned)response=await fetch(base+path,{cache:'no-cache'});
 if(!response.ok)throw Error();
 const html=await response.text(),marker='<script>const embedded=';
 const start=html.indexOf(marker),end=html.indexOf(';</script>',start);
 if(start<0||end<0)throw Error();
 const {title,pages}=JSON.parse(html.slice(start+marker.length,end));
 if(!Array.isArray(pages)||!/^data:image\/(jpeg|png|webp);base64,/.test(pages[0]))throw Error();
 const img=new Image();
 img.src=pages[0];
 await img.decode();
 const canvas=document.createElement('canvas'),scale=Math.min(400/img.width,480/img.height,1);
 canvas.width=img.width*scale;canvas.height=img.height*scale;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const data={title,count:pages.length,cover:canvas.toDataURL('image/jpeg',.84)};
 if(pinned)try{localStorage.setItem(key,JSON.stringify(data))}catch{}
 return data
}
function publication(file){
 const card=document.createElement('article'),url=base+encodeURIComponent(file.path);
 card.innerHTML='<a target="_blank" rel="noopener"><div class="jacket"></div><h2></h2></a><small>Loading…</small><div class="row"><a target="_blank" rel="noopener">Read</a><button title="Copy link">Copy</button><button title="Download QR code" aria-label="Download QR code">QR code</button></div>';
 for(const a of card.querySelectorAll('a'))a.href=url;
 card.querySelector('h2').textContent=file.path.slice(0,-5);
 const [copy,qr]=card.querySelectorAll('button');
 qr.onclick=()=>downloadQR(url,card.querySelector('h2').textContent);
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(shareURL(file.path));copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1800)}
  catch{prompt('Copy this booklet link',shareURL(file.path))}
 };
 return card
}
let refreshId=0;
async function refreshShelf(){
 if($('shelf').hidden)return;
 const id=++refreshId,info=$('sync'),grid=$('publications');
 info.textContent='Checking GitHub…';$('retry').hidden=true;
 try{
  const response=await fetch('https://api.github.com/repos/'+repo+'/git/trees/main',{cache:'no-cache'});
  if(!response.ok)throw Error();
  const {tree,sha}=await response.json();
  if(id!==refreshId)return;
  const seen=new Set(),jobs=[];
  for(const file of tree.sort((a,b)=>a.path.length-b.path.length)){
   if(file.type!=='blob'||!/^book-.*\.html$/i.test(file.path)||seen.has(file.sha))continue;
   seen.add(file.sha);jobs.push({file,card:publication(file)})
  }
  grid.replaceChildren(...jobs.map(j=>j.card));
  info.textContent=jobs.length?'':'No published booklets yet.';
  // Limit peak memory when loading image-heavy books for the first time.
  for(const {file,card} of jobs){
   if(id!==refreshId)return;
   const label=card.querySelector('small');
   try{
    const {title,count,cover}=await details(file,sha);
    const image=new Image();image.alt='';image.src=cover;
    card.querySelector('.jacket').append(image);
    card.querySelector('h2').textContent=title;
    label.textContent=count+(count===1?' page':' pages')
   }catch{
    label.textContent='Preview unavailable';
    if(id===refreshId)$('retry').hidden=false
   }
  }
 }catch{
  if(id!==refreshId)return;
  info.textContent='Couldn’t refresh from GitHub. Please try again later.';
  $('retry').hidden=false
 }
}
function route(){
 if(location.hash==='#admin')dashboard();
 else{
  document.body.classList.remove('dashboard');
  $('shelf').hidden=true;
  home??=sample();show(home)
 }
}
$('newBook').onclick=()=>edit({id:crypto.randomUUID(),title:'',pages:[]});
$('drafts').onclick=()=>task(library);
$('retry').onclick=refreshShelf;
$('studio').hidden=false;
$('studio').onclick=()=>{
 if(location.hash==='#admin')dashboard();
 task(library)
};
// Recheck after returning from the manual GitHub upload tab.
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&$('manual')?.isConnected&&panel.open)refreshShelf()
});
window.addEventListener('hashchange',route);
route();
