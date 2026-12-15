// Traffic lights at the bigger junctions. Two phases: the road along the main
// axis, then the roads crossing it.
import {links} from './streets.js'
const GREEN=12,AMBER=3,CLEAR=1,HALF=GREEN+AMBER+CLEAR
export const signals=[]
const byNode=new Map()
function build(){
 const nodes=new Set()
 for(const e of links)nodes.add(e.a).add(e.b)
 const found=[]
 for(const node of nodes){
  if(node.edges.length<3)continue
  // One arm for every direction leaving the junction.
  const arms=[]
  for(const e of [...node.edges].sort((a,b)=>b.w-a.w)){
   if(e.bridge||e.name==='Drift Park'||arms.some(a=>a.dx*e.dx+a.dz*e.dz>.86))continue
   arms.push({dx:e.dx,dz:e.dz,w:e.w})
  }
  if(arms.length<3||arms[0].w<9)continue
  const main=arms[0],along=a=>Math.abs(a.dx*main.dx+a.dz*main.dz)>.707
  const crossing=arms.filter(a=>!along(a))
  if(!crossing.length||crossing[0].w<7)continue
  for(const a of arms)a.group=along(a)?0:1
  found.push({node,x:node.x,z:node.z,arms,ax:main.dx,az:main.dz,
   radius:Math.max(6,Math.min(11,main.w/2+2.2)),score:arms.reduce((n,a)=>n+a.w,0)})
 }
 found.sort((a,b)=>b.score-a.score||a.x-b.x)
 for(const s of found){
  if(signals.some(o=>(o.x-s.x)**2+(o.z-s.z)**2<150**2))continue
  s.offset=Math.abs(Math.round(s.x*.37+s.z*.91))%(HALF*2)
  signals.push(s);byNode.set(s.node,s)
 }
}
// A pole belongs on the pavement: slide it away from the junction, or further
// from the kerb, until it stands clear of every carriageway.
function clear(x,z){
 return links.every(({a,b,w})=>{
  if(Math.abs(a.x-x)>400||Math.abs(a.z-z)>400)return true
  const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)>w/2+.25
 })
}
function stand(signal,arm){
 const {dx,dz,w}=arm
 // The driver's own kerb first, then the other side of the road.
 for(const kerb of [1,-1])for(let along=signal.radius;along<=signal.radius+12;along+=1)for(const verge of [.45,1,1.7]){
  const side=kerb*(w/2+verge),x=signal.x+dx*along+dz*side,z=signal.z+dz*along-dx*side
  if(clear(x,z))return {x,z,along}
 }
 return null
}
build()
for(const s of signals)for(const arm of s.arms)arm.pole=stand(s,arm)
export const signalAt=node=>byNode.get(node)
// The colour shown to traffic travelling in direction (dx,dz).
export function lightOf(signal,dx,dz,time){
 const group=Math.abs(dx*signal.ax+dz*signal.az)>.707?0:1
 const t=(time+signal.offset+group*HALF)%(HALF*2)
 return t<GREEN?'green':t<GREEN+AMBER?'amber':'red'
}
