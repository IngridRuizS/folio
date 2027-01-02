const fs=require('fs'),es=require('esbuild');
fs.writeFileSync('cover.jpg',Buffer.from(fs.readFileSync('sample.html','utf8').split('data:image/jpeg;base64,')[1].split('"')[0],'base64'));
fs.copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','worker.txt');
let reader=fs.readFileSync('shell.html','utf8').replace('READER_CODE',()=>fs.readFileSync('reader.js','utf8'));
fs.writeFileSync('reader.txt',reader);
let code=es.buildSync({entryPoints:['studio.js'],bundle:true,minify:true,write:false,loader:{'.jpg':'dataurl'},alias:{'pdfjs-dist/build/pdf.worker.min.mjs':'./worker.txt'},define:{SHARE_FILES:JSON.stringify(require('./sharing.cjs')),'process.env.NODE_ENV':'"production"'},target:'es2022'}).outputFiles[0].text;
fs.writeFileSync('index.html',reader.replace('BOOK_DATA','null').replace('<!--STUDIO-->',()=>'<script>'+code+'</script>'));
