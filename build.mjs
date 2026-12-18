import {build} from 'esbuild';
import fs from 'node:fs';
const js=(await build({entryPoints:['book.js'],minify:true,bundle:true,write:false,format:'iife',target:'es2020'})).outputFiles[0].text;
const files={};
for(const f of fs.readdirSync('assets').filter(f=>/\.(png|jpg|webp)$/.test(f))){
 const [k,ext]=f.split('.');
 files[k]='data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+fs.readFileSync('assets/'+f).toString('base64')
}
const html=fs.readFileSync("layout.html",'utf8').replace('/*STYLE*/',()=>fs.readFileSync('style.css','utf8')).replace('/*CODE*/',()=>js.replaceAll('</script','<\\/script')).replace('/*ASSETS*/',()=>JSON.stringify(files)).replace('CREDITS',()=>fs.readFileSync('CREDITS.txt','utf8'));
fs.writeFileSync('index.html',html);
