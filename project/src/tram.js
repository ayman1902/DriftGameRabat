// The Rabat–Salé tramway: real track positions, with trams that shuttle along
// them, pause at stops and give way when you are in front.
import ways from './tramlines.js'
import {bounds} from './island.js'

const STEP=2,CARS=5,SPACING=6.7,CRUISE=9.5
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
const direction=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/d,(b[1]-a[1])/d]}
// Join the OpenStreetMap pieces end to end, taking the straightest way on.
function stitch(){
 const used=new Set(),chains=[]
 const grow=chain=>{
  for(;;){
   const end=chain.at(-1),heading=direction(chain.at(-2),end)
   let best=null,score=.7
   ways.forEach((way,i)=>{
    if(used.has(i))return
    const points=same(way[0],end)?way:same(way.at(-1),end)?[...way].reverse():null
    if(!points)return
    const d=direction(points[0],points[1]),turn=d[0]*heading[0]+d[1]*heading[1]
    if(turn>score){score=turn;best=[i,points]}
   })
   if(!best)return chain
   used.add(best[0]);chain.push(...best[1].slice(1))
  }
 }
 ways.forEach((way,i)=>{
  if(used.has(i)||way.length<2)return
  used.add(i)
  chains.push(grow(grow([...way]).reverse()))
 })
 return chains
}
// Even spacing, cut wherever a line leaves this quarter's map.
function resample(chain){
 const runs=[]
 let run=[],carry=0
 const inMap=(x,z)=>x>bounds[0]&&x<bounds[2]&&z>bounds[1]&&z<bounds[3]
 const add=(x,z)=>{
  if(inMap(x,z))run.push([x,z])
  else if(run.length){runs.push(run);run=[]}
 }
 for(let i=1;i<chain.length;i++){
  const [x,z]=chain[i-1],[u,v]=chain[i],length=Math.hypot(u-x,v-z)
  let d=carry
  for(;d<length;d+=STEP)add(x+(u-x)*d/length,z+(v-z)*d/length)
  carry=d-length
 }
 runs.push(run)
 return runs.filter(r=>r.length*STEP>=80)
}
export const tracks=stitch().flatMap(resample)
export const trams=[],tramCars=[]
function at(track,s){
 const u=Math.max(0,Math.min(track.length-1.001,s/STEP)),i=Math.floor(u),t=u-i,a=track[i],b=track[i+1]
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
}
function place(tram){
 const length=(tram.track.length-1)*STEP
 tram.cars.forEach((car,i)=>{
  // Position of this carriage, measured back from the leading end.
  const s=tram.dir>0?tram.s-i*SPACING:tram.s+i*SPACING
  const mid=Math.max(3,Math.min(length-3,s))
  const [x,z]=at(tram.track,mid),front=at(tram.track,mid+2.5*tram.dir),rear=at(tram.track,mid-2.5*tram.dir)
  Object.assign(car,{x,z,yaw:Math.atan2(rear[0]-front[0],rear[1]-front[1]),v:tram.v})
 })
}
for(const track of tracks){
 const length=(track.length-1)*STEP,room=(CARS-1)*SPACING+8
 if(length<260)continue
 const count=Math.min(3,1+Math.floor(length/1100))
 for(let k=0;k<count;k++){
  const dir=k%2?-1:1,s=Math.max(room,Math.min(length-room,length*(k+.5)/count))
  const tram={track,dir,s,v:0,wait:k*3,next:420,cars:Array.from({length:CARS},(_,i)=>({id:-1,end:i===0?1:i===CARS-1?-1:0}))}
  trams.push(tram);tramCars.push(...tram.cars);place(tram)
 }
}
export function tramStep(p,dt){
 for(const tram of trams){
  const length=(tram.track.length-1)*STEP,tail=(CARS-1)*SPACING+3
  const head=tram.cars[0]
  const remaining=tram.dir>0?length-3-tram.s:tram.s-3
  tram.wait=Math.max(0,tram.wait-dt)
  let target=tram.wait?0:Math.min(CRUISE,Math.sqrt(Math.max(0,remaining)*1.6))
  // Brake for whoever is standing on the rails ahead.
  if(p.type!==2){
   const x=p.x-head.x,z=p.z-head.z,sin=Math.sin(head.yaw),cos=Math.cos(head.yaw)
   const lead=-x*sin-z*cos,side=x*cos-z*sin
   if(lead>0&&lead<26&&Math.abs(side)<2.6)target=Math.min(target,Math.max(0,(lead-7)*.6))
  }
  tram.v+=Math.max(-3.2*dt,Math.min(1.1*dt,target-tram.v))
  const move=Math.min(tram.v*dt,Math.max(0,remaining))
  tram.s+=move*tram.dir;tram.next-=move
  if(tram.next<=0){tram.next=420;tram.wait=7}
  if(remaining<1.5&&tram.v<1.2){
   // End of the line: the driver walks to the other cab.
   tram.s-=tail*tram.dir;tram.dir*=-1;tram.v=0;tram.wait=8;tram.cars.reverse()
   tram.cars.forEach((c,i)=>c.end=i===0?1:i===CARS-1?-1:0)
  }
  place(tram)
 }
}
// Push-out vector for a body of radius r that touches a carriage.
export function tramContact(x,z,r){
 let best=null
 for(const car of tramCars){
  const dx=x-car.x,dz=z-car.z
  if(Math.abs(dx)>7||Math.abs(dz)>7)continue
  const fx=-Math.sin(car.yaw),fz=-Math.cos(car.yaw)
  const along=Math.max(-3.2,Math.min(3.2,dx*fx+dz*fz))
  const ox=dx-fx*along,oz=dz-fz*along,d=Math.hypot(ox,oz),depth=r+1.25-d
  if(depth>0&&d>1e-4&&(!best||depth>best.depth))best={nx:ox/d,nz:oz/d,depth}
 }
 return best
}
