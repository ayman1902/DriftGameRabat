// Height of the water in the world. The city stands a little above it.
export const SEA=-3.4
import {onLand} from './island.js'

// One sea for the boats and for the water surface the player sees.
// time is the game clock (set every frame by the renderer); state scales the
// swell with the weather.
export const sea={time:0,state:1}

// How open the water is: 0 in the river, a harbour or right at the beach, 1 on
// the open Atlantic. Sampled on a 100 m grid around each cell and cached.
const CELL=100,cache=new Map()
function cell(i,j){
 const key=i*100003+j
 let v=cache.get(key)
 if(v!==undefined)return v
 const x=i*CELL,z=j*CELL
 if(onLand(x,z))v=0
 else{
  let open=0,total=0
  for(const r of [90,220,480])for(let k=0;k<12;k++){
   const a=k*Math.PI/6+r*.01
   total++
   if(!onLand(x+r*Math.cos(a),z+r*Math.sin(a)))open++
  }
  const f=open/total
  v=f*f*f
 }
 cache.set(key,v)
 return v
}
export function openness(x,z){
 const fx=x/CELL,fz=z/CELL,i=Math.floor(fx),j=Math.floor(fz),a=fx-i,b=fz-j
 return (cell(i,j)*(1-a)+cell(i+1,j)*a)*(1-b)+(cell(i,j+1)*(1-a)+cell(i+1,j+1)*a)*b
}
// Swell amplitude in metres at this point: about 1 m (2 m crest to trough)
// offshore in fair weather, a few centimetres on the river.
export const swell=(x,z)=>sea.state*(.04+.51*openness(x,z))
// The wave shape, unit amplitude. The same sum runs in the water shader.
export function waveShape(x,z,t){
 return Math.sin(.045*x+.071*z+t*1.25)+.55*Math.sin(.103*x-.038*z+t*1.9)+.25*Math.sin(.19*x+.15*z+t*2.7)
}
export const waveAt=(x,z,t=sea.time)=>swell(x,z)*waveShape(x,z,t)
export const WAVE_GLSL=`
float waveShape(vec2 p,float t){
 return sin(.045*p.x+.071*p.y+t*1.25)+.55*sin(.103*p.x-.038*p.y+t*1.9)+.25*sin(.19*p.x+.15*p.y+t*2.7);
}
vec2 waveSlope(vec2 p,float t){
 float a=cos(.045*p.x+.071*p.y+t*1.25),b=.55*cos(.103*p.x-.038*p.y+t*1.9),c=.25*cos(.19*p.x+.15*p.y+t*2.7);
 return vec2(.045*a+.103*b+.19*c,.071*a-.038*b+.15*c);
}`
