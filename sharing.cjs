// Messages reads static metadata without running the redirect or loading page images.
const fs=require('fs');
const base='https://ingridruizs.github.io/folio/';
const names=fs.readdirSync('.').filter(name=>/^book-[\da-f-]+\.html$/i.test(name));
fs.mkdirSync('share',{recursive:true});
function card(name){
 const fd=fs.openSync(name),buffer=Buffer.alloc(8192);
 try{fs.readSync(fd,buffer)}finally{fs.closeSync(fd)}
 const meta=buffer.toString().match(/<meta property="og:(title|description|image)" content="[^"]*">/g);
 if(!meta||meta.length!==3)return false;
 const title=meta.find(tag=>tag.startsWith('<meta property="og:title"')).split('content="')[1].slice(0,-2);
 const fallback=name==='shell.html';
 const file=fallback?'index.html':name;
 fs.writeFileSync('share/'+file,`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Folio">
${fallback?'':'<meta property="og:url" content="'+base+'share/'+file+'">'}
${meta.join('\n')}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.png">
</head><body>
<a id="open" href="../${fallback?'':name}">Open ${title}</a>
<script>
const link=document.getElementById('open');
${fallback?`const book=new URLSearchParams(location.search).get('book');
if(/^book-[a-f0-9-]+[.]html$/i.test(book))link.href='../'+book;`:''}
location.replace(link.href);
</script>
</body></html>
`);
 return true
}
if(!card('shell.html'))throw Error('Missing Folio sharing metadata');
module.exports=names.filter(card);
