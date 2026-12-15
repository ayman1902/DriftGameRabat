import {sportJet,isHeli,craft} from './vehicles.js'
import {heliFlight} from './heli.js'
import {startRun,taxi,contactAir} from './runway.js'
import {alignJet} from './aerobatics.js'
import {cityStep,traffic} from './city.js'
import {tramContact} from './tram.js'
export {traffic}
import {syncRoadSpeed,halfLength} from './roadPhysics.js'
import {places,clamp,mix,at,nearest,nearby,inside,onLand,bounds,pad,clearance,data,clips} from './island.js'
import {neutral,wheels,wings,scoreSlide,contact} from './physics.js'
import {toast,fadeHelp,hints} from './hud.js'
export const p={type:0,aircraftPitch:true,car:0,plane:0,speed:0,cruise:false,fuel:1,hit:0,impact:0,off:false,waterfront:false}
export const keys=new Set()
const padInput={gas:0,brake:0,turn:0,lock:false,stickY:0,roll:0,up:0,down:0}
export function readController(pad){
 const x=pad?.axes[0]||0
 const stick=clamp((Math.abs(x)-.095)/.905,0,1)
 const trigger=i=>clamp(((pad?.buttons[i]?.value||0)-.045)/.955,0,1)
 const y=pad?.axes[1]||0,b=i=>+!!pad?.buttons[i]?.pressed
 Object.assign(padInput,{turn:-Math.sign(x)*stick*(.56+.44*stick),
   gas:trigger(7),brake:trigger(6),nitro:!!b(1),lock:!!b(0),pull:!!b(3),
   stickY:Math.abs(y)>.2?y:0,roll:b(4)-b(5),up:b(0),down:b(2)})
}
export const damp=(a,b,d,t)=>mix(a,b,1-Math.exp(-d*t))
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
function takeoff(){
 if(isHeli(p)){
  Object.assign(p,{y:Math.max(clearance(p.x,p.z)+28,60),speed:0,side:0,climb:0,rate:0,bank:0,pitch:0,flightPath:0,
   frame:null,grounded:false,crashed:false,gearDown:false,cruise:false,off:false,warning:'',throttle:.55,lever:.55,rotor:1})
  return
 }
 p.y=Math.max(clearance(p.x,p.z)+94,sportJet(p)?485:315)
 p.speed=sportJet(p)?115:Math.round(craft(p).runway.final*1.32);p.bank=p.pitch=0;p.cruise=false;p.off=false
 p.throttle=p.lever=sportJet(p)?.42:.52
 p.alpha=sportJet(p)?.0365:.109
 if(sportJet(p))alignJet(p)
}
function clearSpawn(){
 for(let i=traffic.length-1;i>=0;i--){
  const a=traffic[i]
  if(Math.hypot(p.x-a.x,p.z-a.z)<7)traffic.splice(i,1)
 }
}
export function airportStart(mode){
 p.type=2
 neutral(p);startRun(p,mode);hints(true,p)
}
export function reset(place){
 if(!place&&p.type===2&&p.runwayStart)return airportStart(p.runwayStart)
 if(!place&&p.type!==2&&pad(p.x,p.z))place=places.at(-1)
 const r=place?{x:place[1],z:place[2],yaw:place[3]}:nearest(p.x,p.z)
 if(!place&&Math.cos(r.yaw-p.yaw)<0)r.yaw+=Math.PI
 neutral(p)
 Object.assign(p,{x:r.x,z:r.z,yaw:r.yaw,speed:0,cruise:false,bank:0,pitch:0,y:.107,fuel:1,boost:false})
 if(p.type===2)takeoff()
 else clearSpawn()
}
reset(places[0])
export function change(id,variant){
 const from=p.type,key=id===2?'plane':'car'
 if(id===from&&(variant==null||id===1||p[key]===variant))return
 if(id!==1&&variant!=null)p[key]=variant
 p.type=id
 neutral(p)
 if(id===2)takeoff()
 else if(from===2)reset()
 else syncRoadSpeed(p)
 hints(id===2,p)
}
function follow(d,offset){
 const point=at(d),a=at(d-5),b=at(d+5)
 point.yaw=Math.atan2(a.x-b.x,a.z-b.z)
 point.x+=(a.x+b.x-2*point.x)*.2+Math.cos(point.yaw)*offset
 point.z+=(a.z+b.z-2*point.z)*.2-Math.sin(point.yaw)*offset
 return point
}
export function cruise(){
 if(p.type===2){toast('Switch to car or bike to cruise');return}
 if(p.cruise){p.cruise=false;return}
 neutral(p);p.cruise=true;p.off=false
 p.distance=nearest(p.x,p.z,true).d
 p.speed=clamp(p.speed,11,21)
 Object.assign(p,follow(p.distance,1.42))
 clearSpawn();syncRoadSpeed(p)
 toast('Rabat cruise   •   Steer to take over')
}
function hit(){
 if(Math.abs(p.speed)>2.5){p.hit++;p.impact=Math.abs(p.speed)}
 p.speed*=-.09;p.side=p.rate=p.slip=0;syncRoadSpeed(p)
}
// Approximate the body by three overlapping circles along the wheelbase.
// Resolve contacts in the wall's frame so scraping a facade preserves speed.
function wall(x,z,r){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 const along=p.type===1?.58:halfLength(p)
 let best=null,depth=0
 for(const b of nearby(x,z)){
  if(x<b.l-r-along||x>b.r+r+along||z<b.k-r-along||z>b.f+r+along)continue
  const q=b.poly
  for(let i=-1;i<=1;i++){
   const px=x+i*along*s,pz=z+i*along*c
   let d2=Infinity,nx=0,nz=0
   for(let j=0,k=q.length-2;j<q.length;k=j,j+=2){
    const u=q[k],v=q[k+1],dx=q[j]-u,dz=q[j+1]-v
    const t=clamp(((px-u)*dx+(pz-v)*dz)/(dx*dx+dz*dz||1),0,1)
    const a=px-u-t*dx,h=pz-v-t*dz,d=a*a+h*h
    if(d<d2){d2=d;nx=a;nz=h}
   }
   if(d2>r*r||d2===0)continue
   const sign=inside(q,px,pz)?-1:1,d=Math.sqrt(d2)*sign
   if(r-d>depth){depth=r-d;best={nx:nx/d,nz:nz/d,depth}}
  }
 }
 return best
}
function scrape({nx,nz,depth},x,z){
 const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
 const f=-nx*sin-nz*cos,l=-nx*cos+nz*sin
 const u=Math.sign(p.speed)*Math.sqrt(Math.max(0,p.speed**2-p.side**2))
 const closing=-(u*f+p.side*l)
 if(closing>0){
  const forward=u+1.08*closing*f
  p.side=clamp(p.side+1.08*closing*l,-Math.abs(forward),Math.abs(forward))
  p.speed=Math.sign(forward)*Math.hypot(forward,p.side)
  p.rate*=.55
  if(closing>2.5){p.hit++;p.impact=closing;syncRoadSpeed(p)}
 }
 return {x:x+(depth+.003)*nx,z:z+(depth+.003)*nz}
}
const clipCount=m=>{let n=0;for(;m;m&=m-1)n++;return n}
function drive(dt,go,turn,drift){
 const bike=p.type===1,road=nearest(p.x,p.z,false,true)
 p.off=!pad(p.x,p.z)&&road.dist>road.w/2+1.35
 const priorHit=p.hit
 const next=wheels(p,dt,go,turn,drift,p.off,keys.has("KeyX")||padInput.pull)
 let {x,z}=next
 const r=bike?.47:1.01
 for(let i=0;i<3;i++){
  const w=wall(x,z,r)
  if(!w)break
  const corrected=scrape(w,x,z)
  x=corrected.x;z=corrected.z
 }
 // Trams do not move for anyone: scrape along their side.
 const tram=tramContact(x,z,r)
 if(tram){
   const corrected=scrape(tram,x,z)
   x=corrected.x;z=corrected.z
 }
 for(const a of traffic){
   const q=contact(p,a,x,z)
   if(!q)continue
   if(!wall(q.x,q.z,r)){x=q.x;z=q.z}
   else{x=p.x;z=p.z;hit()}
 }
 if(x<bounds[0]||x>bounds[2]||z<bounds[1]||z>bounds[3]){
   p.yaw=Math.atan2(p.x-(bounds[0]+bounds[2])/2,p.z-(bounds[1]+bounds[3])/2)
   p.speed=4;p.side=p.rate=p.slip=p.drift=0;syncRoadSpeed(p)
   toast('Returning to '+(data.district||'Rabat'));return
 }
 p.x=x;p.z=z
 // Drift Park clipping zones: each one passed sideways in the same chain
 // adds a bonus; all six in one chain is a full run.
 if(p.slide&&Math.abs(p.slip)>.3&&p.speed>7&&pad(x,z)){
  clips.forEach(([cx,cz],i)=>{
   if(p.clips&1<<i||Math.hypot(x-cx,z-cz)>5.5)return
   p.clips|=1<<i
   const count=clipCount(p.clips),full=count===clips.length
   const bonus=250*Math.max(1,p.combo)+(full?2000:0)
   p.points+=bonus
   toast(full?'FULL RUN   •   ALL 6 CLIPS   +'+bonus:'CLIP  '+count+' / '+clips.length+'   +'+bonus)
  })
 }
 const points=scoreSlide(p,dt,priorHit!==p.hit)
 if(!p.points)p.clips=0
 if(points>15)toast('Drift   +'+points+'    /    Best  '+p.best)
 if(p.off&&!onLand(x,z)){reset();toast('Back on the road')}
}
function fly(dt,go,turn,up,roll,level){
 turn=turn||0
 if(sportJet(p)||p.gearDown||p.crashed){
  if(p.crashed){p.boost=false;return}
  if(p.grounded){taxi(p,dt,go,turn,up);return}
  wings(p,dt,go,turn,up,0,roll,level)
  contactAir(p)
  return
 }
 const x=p.x-(bounds[0]+bounds[2])/2,z=p.z-(bounds[1]+bounds[3])/2,r=Math.hypot(x,z)
 const diff=angle(Math.atan2(x,z)-p.yaw),inbound=Math.cos(diff)
 if(r>(3930)&&!p.returning&&inbound<.05){
  p.returning=true;p.returnSide=turn||Math.sign(diff)||1;toast('Banking back toward Rabat')
 }
 if(p.returning&&(inbound>.66||r<3450))p.returning=false
 if(p.returning){
  turn=p.returnSide
  go=0;up=0;p.boost=false
 }
 const margin=23
 let floor=clearance(p.x,p.z)+margin
 for(let n=1;n<=12;n++){
   const d=n*p.speed*Math.cos(p.flightPath)*.1
   floor=Math.max(floor,clearance(p.x-d*Math.sin(p.yaw),p.z-d*Math.cos(p.yaw))+margin-n*.75)
 }
 wings(p,dt,go,turn,up,floor,roll,level)
 // Last-resort terrain contact must correct the velocity frame too.
 const min=clearance(p.x,p.z)+margin-1
 if(p.y<min||p.y>1540){
   p.flightPath=p.y<min?Math.max(p.flightPath,0):Math.min(p.flightPath,0)
   p.y=clamp(p.y,min,1540);p.pitch=p.flightPath;p.climb=p.speed*Math.sin(p.flightPath)
   if(p.frame)alignJet(p)
 }
}
export function step(dt){
 const held=(...codes)=>+codes.some(c=>keys.has(c))
 const gas=held('KeyW','ArrowUp')||padInput.gas,brake=held('KeyS','ArrowDown')||padInput.brake
 const go=p.type===2?held('KeyW')-held('KeyS'):brake?(gas?-2:-brake):gas
 const sport=p.type===2&&sportJet(p)
 const heli=p.type===2&&isHeli(p)
 const turn=(sport?held('ArrowLeft')-held('ArrowRight'):held('KeyA','ArrowLeft')-held('KeyD','ArrowRight'))||padInput.turn
 const roll=sport?held('KeyQ','KeyA')-held('KeyE','KeyD')||padInput.roll:0
 const space=held('Space')||(p.type!==2&&padInput.lock), boost=held('ShiftLeft','ShiftRight')||padInput.nitro
 cityStep(p,dt)
 if(go||turn||roll||space||boost||padInput.gas||keys.has("ArrowUp")||keys.has("ArrowDown")){p.cruise=false;fadeHelp()}
 const flying=p.type===2
 p.boost=boost&&!heli&&p.fuel>0&&(flying?!p.grounded&&!p.crashed:go>0&&!space&&p.speed>=0)
 const cleanSlide=!flying&&p.slide&&!p.off&&p.speed>7&&!p.brake
 if(!boost||p.boost)p.fuel=clamp(p.fuel+dt*(p.boost?(flying?-.19:-.24):cleanSlide?.32:.085),0,1)
 if(p.cruise){
   const before=p.yaw,curve=Math.abs(angle(at(p.distance+31).yaw-before))
   let pace=clamp(23-curve*18,7,23)
   const s=Math.sin(before),c=Math.cos(before)
   for(const a of traffic){
    const dx=a.x-p.x,dz=a.z-p.z,d=-dx*s-dz*c
    if(d>0&&d<45&&Math.abs(dx*c-dz*s)<2.14){
     const lead=a.v*Math.max(0,Math.cos(a.yaw-before))
     pace=Math.min(pace,Math.max(0,lead+(d-6.6-.65*p.speed)*.85))
    }
   }
   p.brake=p.speed>pace+1
   p.throttle=damp(p.throttle,pace>p.speed+.4?.6:.18,5,dt)
   p.speed+=clamp(pace-p.speed,-10*dt,4*dt)
   syncRoadSpeed(p,dt)
   p.distance+=p.speed*dt
   Object.assign(p,follow(p.distance,1.42))
   p.rate=damp(p.rate,angle(p.yaw-before)/dt,6,dt)
   p.lean=damp(p.lean,clamp(p.rate*p.speed,-11,11)*(p.type===1?.051:-.003),7,dt)
   fadeHelp()
 }else if(heli){
   const clamp1=v=>Math.max(-1,Math.min(1,v))
   heliFlight(p,dt,{
    ahead:clamp1(held('KeyW')-held('KeyS')-padInput.stickY),
    turn:clamp1(held('KeyA','ArrowLeft')-held('KeyD','ArrowRight')+padInput.turn),
    lift:clamp1(held('Space','ArrowUp')-held('ShiftLeft','ShiftRight','ArrowDown')+padInput.gas-padInput.brake),
    strafe:clamp1(held('KeyQ')-held('KeyE')+padInput.roll)
   })
 }else if(p.type===2){
   const pull=held('Space',p.aircraftPitch?'ArrowDown':'ArrowUp')
   const dive=held(p.aircraftPitch?'ArrowUp':'ArrowDown')||(!sport&&held('KeyE','KeyQ'))
   const stick=(p.aircraftPitch?1:-1)*padInput.stickY
   fly(dt,go||padInput.gas-padInput.brake,turn,Math.max(-1,Math.min(1,pull-dive+stick+(padInput.up||0))),roll,keys.has('KeyX'))
 }
 else drive(dt,go,turn,space)
}
