const {buildSync}=require('esbuild')
const fs=require('fs'),zlib=require('zlib')
process.chdir(__dirname)
const {version}=require('../package.json')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
// The whole city is one map, embedded compressed.
const map=zlib.gzipSync(read('src/rabat.json'),{level:9}).toString('base64')
const result=buildSync({
 absWorkingDir:__dirname,entryPoints:['game.js'],bundle:true,minify:true,
 write:false,format:'iife',target:'es2020',define:{GAME_VERSION:JSON.stringify(version)}
})
const script=`(async()=>{try{
 const tips=['Tap Space as you turn in to start a drift.','Press K for rain or fog, and Y to change the hour.','Press O for photo mode.','Choose paint, wheels and setup in the garage.','Trams do not stop for you. Stay off the rails.','Press B to jump to the Drift Park.','Take the Drift Park ramps at speed to get airtime.','Press E to sound the horn, or the police siren.'];
 document.getElementById('loadingText').textContent='Loading Rabat…';
 document.getElementById('loadingTip').textContent=tips[Math.floor(Math.random()*tips.length)];
 await new Promise(r=>setTimeout(r,80));
 const bytes=Uint8Array.from(atob(${JSON.stringify(map)}),c=>c.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 globalThis.rabatMap=await new Response(stream).json();
 ${result.outputFiles[0].text}
}catch(e){document.getElementById('loading').textContent='Could not open Rabat. '+e.message;console.error(e)}})()`
const html=read('shell.html')
 .replace('<!--CORNICHE-->',fs.readFileSync('../docs/img/v3-corniche.jpg').toString('base64'))
 .replaceAll('<!--BADGE-->',fs.readFileSync('../docs/brand/rush-v32.svg').toString('base64'))
 .replace('<!--VERSION-->',version)
 .replace('<!--GAME-->',()=>'<script>'+script+'</script>')
 .replace('<!--LICENSE-->',()=>'<!--'+read('../node_modules/three/LICENSE')+'-->')
fs.writeFileSync('Rabat Rush.html',html)
console.log('Game size',Buffer.byteLength(html))
