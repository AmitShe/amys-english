import {readFileSync, writeFileSync, readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../dist/', import.meta.url)));
const read = path => readFileSync(path,'utf8');
const ext = {webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',png:'image/png'};
const files={};
function collect(dir) {
  for (const file of readdirSync(dir)) {
    const path = dir+'/'+file;
    if(statSync(path).isDirectory()) {collect(path); continue}
    const type = ext[file.split('.').pop()];
    if(type)files[path]='data:'+type+';base64,'+readFileSync(path).toString('base64');
  }
}
collect('assets');
const inline = code=>code.replace(/assets\/[\w./-]+\.(?:webp|woff2|png)/g,path=>{
  if(!files[path])throw Error(path);
  const content=files[path];
  if(path.endsWith(".woff2") || path.endsWith("island.webp") || path.endsWith("tall.webp"))delete files[path];
  return content;
});
let page = inline(read('index.html').replace(/\?v=\d+/g,'').replace(/<link rel="manifest"[^>]*>/g, '').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>'));
page=page.replace('<script src="src/clips.js">',()=>'<script>window.bundle='+JSON.stringify(files)+'</script>\n  <script src="src/clips.js">')
  .replace(/<script src="([\w/.-]+\.js)"><\/script>/g,(_,src)=>'<script>\n'+read(src)+'\n</script>');
writeFileSync('../Amys-English.html',page+'\n<!--\n'+read('assets/rubik-license.txt')+'\n-->\n');
console.log('Standalone Amys-English.html · '+(page.length/1048576).toFixed(2)+' MB');
