const {buildSync}=require('esbuild')
const fs=require('fs'),zlib=require('zlib')
process.chdir(__dirname)
const {version}=require('../package.json')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
// Every quarter is embedded; only the one picked in the menu is unpacked.
const order=['yacoub','agdal_riad','souissi','takadoum','medina']
const maps=Object.fromEntries(order.filter(k=>fs.existsSync('src/maps/'+k+'.json'))
 .map(k=>[k,zlib.gzipSync(read('src/maps/'+k+'.json'),{level:9}).toString('base64')]))
const result=buildSync({
 absWorkingDir:__dirname,entryPoints:['game.js'],bundle:true,minify:true,
 write:false,format:'iife',target:'es2020',define:{GAME_VERSION:JSON.stringify(version)}
})
const script=`(async()=>{try{
 const maps=${JSON.stringify(maps)};
 let pick=null;try{pick=localStorage.getItem('rabatDistrict')}catch(e){}
 if(!maps[pick])pick='yacoub';
 globalThis.rabatDistrict=pick;globalThis.rabatDistricts=Object.keys(maps);
 const names={yacoub:'Yacoub El Mansour',agdal_riad:'Agdal · Hay Riad',souissi:'Souissi',takadoum:'Takadoum · Hay Nahda',medina:'the Médina'};
 const tips=['Tap Space as you turn in to start a drift.','Press K for rain or fog, and Y to change the hour.','Press O for photo mode.','Choose paint, wheels and setup in the garage.','Trams do not stop for you. Stay off the rails.','Press B to jump to the Drift Park.','Take the Drift Park ramps at speed to get airtime.','Press E to sound the horn, or the police siren.'];
 document.getElementById('loadingText').textContent='Loading '+names[pick]+'…';
 document.getElementById('loadingTip').textContent=tips[Math.floor(Math.random()*tips.length)];
 await new Promise(r=>setTimeout(r,80));
 const bytes=Uint8Array.from(atob(maps[pick]),c=>c.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 globalThis.rabatMap=await new Response(stream).json();
 ${result.outputFiles[0].text}
}catch(e){document.getElementById('loading').textContent='Could not open Rabat. '+e.message;console.error(e)}})()`
const html=read('shell.html')
 .replace('<!--VERSION-->',version)
 .replace('<!--GAME-->',()=>'<script>'+script+'</script>')
 .replace('<!--LICENSE-->',()=>'<!--'+read('../node_modules/three/LICENSE')+'-->')
fs.writeFileSync('Rabat Rush.html',html)
console.log('Game size',Buffer.byteLength(html))
