// Drive every vehicle through the sound system with a stand-in for Web Audio.
// A real browser throws on a non-finite level or pitch, so this does too.
import assert from 'node:assert/strict'
import {audioSystem} from '../src/audio.js'
import {lineup,choice} from '../src/vehicles.js'

let played=0
const finite=(...n)=>n.forEach(x=>assert(Number.isFinite(x),'Non-finite audio value '+x))
const param=()=>{
 const ramp=(value,at)=>{finite(value,at);return p}
 const p={value:0,setValueAtTime:ramp,linearRampToValueAtTime:ramp,
  exponentialRampToValueAtTime(value,at){assert(value>0);return ramp(value,at)},
  setTargetAtTime(value,at,constant){finite(constant);return ramp(value,at)}}
 return p
}
const node=()=>new Proxy({},{get(target,key){
 if(!(key in target)){
  if(['gain','frequency','Q','pan','threshold','knee','ratio'].includes(key))target[key]=param()
  else if(key==='connect')target[key]=to=>to
  else if(key==='start')target[key]=()=>played++
  else if(['stop','setPeriodicWave','getFloatTimeDomainData'].includes(key))target[key]=()=>{}
 }
 return target[key]
}})
let clock=0,closed=0
class Context{
 constructor(){this.sampleRate=8000;this.state='running';this.destination=node()}
 get currentTime(){return clock}
 createBuffer(channels,length){const data=new Float32Array(length);return {getChannelData:()=>data}}
 createPeriodicWave(){return {}}
 resume(){this.state='running'}
 suspend(){this.state='suspended'}
 close(){closed++;this.state='closed'}
}
for(const name of ['BufferSource','Oscillator','Gain','BiquadFilter','StereoPanner','DynamicsCompressor','Analyser','Convolver','WaveShaper'])
 Context.prototype['create'+name]=node
globalThis.window={AudioContext:Context}
globalThis.AudioContext=Context

const sfx=audioSystem()
sfx.unlock();sfx.pause(false);sfx.set(.5);sfx.mix({engine:.8,world:.6,clicks:true})
const traffic=[{x:6,z:3,v:8,yaw:1},{x:-20,z:9,v:0,yaw:0},{x:300,z:0,v:5,yaw:0}]
const envs=[{},{rain:1,night:true,echo:1,tram:{d:12,v:9,side:-.4}},{day:true,echo:.5}]
let states=0
for(let n=0;n<lineup.length;n++){
 const [type,variant=0]=choice(n)
 const p={x:0,z:0,y:40,yaw:.4,speed:0,throttle:0,rpm:900,redline:7000,shift:0,gear:1,scrub:0,hit:0,impact:0,waterfront:true,
  type,car:type?0:variant,plane:type===2?variant:0,rotor:1,brakeAir:0,grounded:false,warning:''}
 for(let i=0;i<240;i++){
  clock=i/60
  const gas=i%90<60
  Object.assign(p,{speed:i*.3,throttle:gas?1:0,rpm:900+(gas?i%90*105:3800),gear:1+Math.floor(i/50),scrub:i%70/70,
   boost:i%120<30,off:i%100>80,hit:Math.floor(i/80),impact:14,siren:true,warning:i>200?'PULL UP':'',grounded:i>220})
  sfx.run(p,traffic,clock*7,1/60,i%3,envs[Math.floor(i/80)])
  states++
 }
 sfx.horn(p)
}
for(const kind of ['move','select','back'])sfx.ui(kind)
sfx.pause(true);sfx.sleep(true);sfx.sleep(false);sfx.toggle();sfx.toggle()
assert(played>50,'Nothing was played')
assert.equal(closed,0,'A working sound system was restarted')
// Lost speakers stop the clock; the sound system starts again by itself.
const still={x:0,z:0,y:0,yaw:0,speed:0,throttle:0,rpm:900,redline:7000,shift:0,gear:1,scrub:0,hit:0,impact:0,type:0,car:0}
sfx.pause(false)
for(let i=0;i<150;i++)sfx.run(still,[],i/60,1/60,0,{})
assert.equal(closed,1,'A stalled clock was not noticed')
console.log({vehicles:lineup.length,audioStates:states,sounds:played})
