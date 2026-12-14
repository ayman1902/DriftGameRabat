const {buildSync}=require('esbuild')
const fs=require('fs'),zlib=require('zlib')
process.chdir(__dirname)
const {version}=require('../package.json')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const map=zlib.gzipSync(read('src/rabat.json'),{level:9}).toString('base64')
const result=buildSync({
 absWorkingDir:__dirname,entryPoints:['game.js'],bundle:true,minify:true,
 write:false,format:'iife',target:'es2020',define:{GAME_VERSION:JSON.stringify(version)}
})
const script=`(async()=>{try{
 const bytes=Uint8Array.from(atob('${map}'),c=>c.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 globalThis.rabatMap=await new Response(stream).json();
 ${result.outputFiles[0].text}
}catch(e){document.getElementById('loading').textContent='Could not open Rabat. '+e.message;console.error(e)}})()`
const html=read('shell.html')
 .replace('<!--VERSION-->',version)
 .replace('<!--GAME-->',()=>'<script>'+script+'</script>')
 .replace('<!--LICENSE-->',()=>'<!--'+read('../node_modules/three/LICENSE')+'-->')
fs.writeFileSync('Drift Rabat.html',html)
console.log('Game size',Buffer.byteLength(html))
