import {sportJet,isHeli,craft} from './vehicles.js'
import {heliFlight} from './heli.js'
import {startRun,taxi,contactAir} from './runway.js'
import {alignJet} from './aerobatics.js'
import {cityStep,traffic} from './city.js'
import {tramContact} from './tram.js'
import {launch,sail} from './boats.js'
import * as coast from './trip.js'
export {traffic}
import {syncRoadSpeed,halfLength,inertiaOf} from './roadPhysics.js'
import {heightAt} from './ramps.js'
import {places,clamp,mix,at,nearest,nearby,inside,onLand,bounds,pad,clearance,data,clips} from './island.js'
import {neutral,wheels,wings,scoreSlide,contact} from './physics.js'
import {toast,fadeHelp,hints} from './hud.js'
export const p={type:0,aircraftPitch:true,car:0,plane:0,boat:0,speed:0,cruise:false,fuel:1,hit:0,impact:0,off:false,waterfront:false}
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
  Object.assign(p,{y:Math.max(clearance(p.x,p.z)+28,60),speed:0,side:0,vx:0,vz:0,climb:0,rate:0,bank:0,pitch:0,flightPath:0,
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
 if(p.type===3){p.trip=null;neutral(p);launch(p);return}
 if(p.trip){
  if(!place&&p.type<2){
   neutral(p);Object.assign(p,coast.pose(p.trip.d,3.6),{speed:0,cruise:false,bank:0,pitch:0,y:.107,fuel:1,boost:false});return
  }
  p.trip=null
 }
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
export function roadTrip(){
 p.trip=null;neutral(p);coast.begin(p);neutral(p);p.fuel=1;p.bank=p.pitch=0;hints(false,p)
}
export function change(id,variant){
 const from=p.type,key=id===2?'plane':id===3?'boat':'car'
 if(id===from&&(variant==null||id===1||p[key]===variant))return
 if(id!==1&&variant!=null)p[key]=variant
 p.type=id
 if(id>=2)p.trip=null
 neutral(p)
 if(id===2)takeoff()
 else if(id===3)launch(p)
 else if(from===2||from===3)reset()
 else syncRoadSpeed(p)
 hints(id===2,p)
}
function follow(d,offset,road=at){
 const point=road(d),a=road(d-5),b=road(d+5)
 point.yaw=Math.atan2(a.x-b.x,a.z-b.z)
 point.x+=(a.x+b.x-2*point.x)*.2+Math.cos(point.yaw)*offset
 point.z+=(a.z+b.z-2*point.z)*.2-Math.sin(point.yaw)*offset
 return point
}
export function cruise(){
 if(p.type>=2||p.trip){toast(p.trip?'No autopilot on the road trip':'Switch to car or bike to cruise');return}
 if(p.cruise){p.cruise=false;return}
 neutral(p);p.cruise=true;p.tour=null;p.off=false
 p.distance=nearest(p.x,p.z,true).d
 p.speed=clamp(p.speed,11,21)
 Object.assign(p,follow(p.distance,1.42))
 clearSpawn();syncRoadSpeed(p)
 toast('Rabat cruise   •   Steer to take over')
}
// The autopilot along a planned route instead of the cruise loop.
export function autopilot(route){
 neutral(p);p.cruise=true;p.tour=route;p.off=false;p.distance=0
 p.speed=clamp(p.speed,4,12)
 Object.assign(p,follow(0,0,route.at))
 clearSpawn();syncRoadSpeed(p)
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
   if(r-d>depth){depth=r-d;best={nx:nx/d,nz:nz/d,depth,rf:-i*along}}
  }
 }
 return best
}
// rf is how far ahead of the middle of the car the wall was struck: a nose or
// tail hit turns the car, while a flush one only pushes it away.
function scrape({nx,nz,depth,rf=0},x,z){
 const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
 const f=-nx*sin-nz*cos,l=-nx*cos+nz*sin
 const u=Math.sign(p.speed)*Math.sqrt(Math.max(0,p.speed**2-p.side**2))
 const rate=p.rate||0,across=p.side+rate*rf
 const closing=-(u*f+across*l)
 if(closing>0){
  const k2=inertiaOf(p),hard=closing>5
  const push=(hard?1.2:1.06)*closing/(1+(rf*l)**2/k2)
  // Bodywork drags along the wall as well as bouncing off it.
  const drag=clamp(-(across*f-u*l)/(1+(rf*f)**2/k2),-.14*push,.14*push)
  const forward=u+push*f-drag*l,side=p.side+push*l+drag*f
  p.side=clamp(side,-Math.abs(forward)-3,Math.abs(forward)+3)
  p.speed=(Math.sign(forward)||1)*Math.hypot(forward,p.side)
  p.rate=clamp(rate*.8+rf*(push*l+drag*f)/k2*(hard?1:.4),-2.6,2.6)
  if(closing>2.5){p.hit++;p.impact=closing;p.stun=Math.min(1,closing/9);syncRoadSpeed(p)}
 }
 return {x:x+(depth+.003)*nx,z:z+(depth+.003)*nz}
}
// Off the ground nothing steers the car: it keeps its path and its spin.
function glide(dt,turn){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 const u=Math.sign(p.speed)*Math.sqrt(Math.max(0,p.speed**2-p.side**2))
 const vx=-u*s-p.side*c,vz=-u*c+p.side*s
 p.steer=damp(p.steer,turn,8,dt);p.wheel=p.steer*.4
 p.yaw+=p.rate*dt
 const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),ahead=-vx*sn-vz*cs,left=-vx*cs+vz*sn
 p.side=left;p.speed=(Math.sign(ahead)||1)*Math.hypot(ahead,left)
 p.lean=damp(p.lean,0,3,dt);p.heave=damp(p.heave,0,3,dt)
 p.roadLift=damp(p.roadLift,0,5,dt);p.rpm=damp(p.rpm,p.redline*.82,4,dt)
 p.scrub=p.slide=p.brake=0
 return {x:p.x+vx*dt,z:p.z+vz*dt}
}
// Follow the ground up a ramp, leave it at the crest, and land on the springs.
function altitude(dt){
 const g=heightAt(p.x,p.z)
 if(p.air){
  p.vy-=9.81*dt;p.lift+=p.vy*dt;p.flown+=Math.abs(p.speed)*dt
  if(p.lift<=g){
   const fall=-p.vy
   p.lift=g;p.air=false;p.vy=0
   p.suspensionV-=Math.min(3,fall*.35);p.pitchV-=Math.min(.6,fall*.05)
   if(fall>1.5){p.thud=(p.thud||0)+1;p.thudForce=fall;p.speed*=1-Math.min(.1,fall*.012)}
   if(p.flown>6)toast('Jump   '+Math.round(p.flown)+' m')
  }
 }else{
  const free=p.lift+(p.vy-9.81*dt)*dt
  if(p.lift>.15&&g<free-.003){p.air=true;p.vy-=9.81*dt;p.lift=free;p.flown=0}
  else{p.vy=clamp((g-p.lift)/dt,-6,Math.abs(p.speed)*.35);p.lift=g}
 }
 p.y=.107+p.lift
 // The nose follows the slope on the ground and the flight path in the air.
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 const slope=p.air?Math.atan2(p.vy,Math.max(8,Math.abs(p.speed)))*.6:
  Math.atan2(heightAt(p.x-s*1.3,p.z-c*1.3)-heightAt(p.x+s*1.3,p.z+c*1.3),2.6)
 p.nose=damp(p.nose,slope,p.air?4:14,dt)
}
const clipCount=m=>{let n=0;for(;m;m&=m-1)n++;return n}
// What each wheel stands on. The kerb stones are a real step that the springs
// feel, one wheel at a time, and the verge beyond them is rough.
function footing(road){
 const bike=p.type===1,s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 const edge=Math.abs(road.dist-road.w/2)<1.9&&!p.air
 let on=0
 p.ground=[[1.32,.8],[1.32,-.8],[-1.35,.8],[-1.35,-.8]].map(([ahead,left],i)=>{
  if(p.air)return 0
  const x=p.x-s*ahead-c*(bike?0:left),z=p.z-c*ahead+s*(bike?0:left)
  if(pad(x,z))return 0
  const under=edge?nearest(x,z,false,true):road,past=under.dist-under.w/2
  let height=past>1.35?.017*(Math.sin(.93*x+.41*z)+Math.sin(1.6*z-.38*x)):0
  if(edge&&Math.abs(past)<.28){
   height+=.055;on|=1<<i
   if(!(p.onKerb&1<<i)&&Math.abs(p.speed)>4){
    const kick=Math.min(.34,Math.abs(p.speed)*.017)
    p.suspensionV+=kick*.8;p.pitchV+=kick*(i<2?.3:-.3);p.rollV+=kick*(i%2?.55:-.55)
    p.thud=(p.thud||0)+1;p.thudForce=Math.min(2.2,Math.abs(p.speed)*.09)
   }
  }
  return height
 })
 p.onKerb=on
}
function drive(dt,go,turn,drift){
 const bike=p.type===1,road=nearest(p.x,p.z,false,true)
 p.off=!p.air&&!pad(p.x,p.z)&&road.dist>road.w/2+1.35
 footing(road)
 const priorHit=p.hit
 const next=p.air?glide(dt,turn):wheels(p,dt,go,turn,drift,p.off,keys.has("KeyX")||padInput.pull)
 let {x,z}=next
 // The side of a ramp is as solid as a wall.
 if(!p.air&&heightAt(x,z)-p.lift>.35){
  if(Math.abs(p.speed)>2.5){p.hit++;p.impact=Math.abs(p.speed)}
  p.speed*=-.15;p.side=p.rate=0;syncRoadSpeed(p);x=p.x;z=p.z
 }
 const r=bike?.47:1.01
 for(let i=0;i<3;i++){
  const w=wall(x,z,r)
  if(!w)break
  const corrected=scrape(w,x,z)
  x=corrected.x;z=corrected.z
 }
 // Trams do not move for anyone: scrape along their side.
 const tram=p.lift<1.2&&tramContact(x,z,r)
 if(tram){
   const corrected=scrape(tram,x,z)
   x=corrected.x;z=corrected.z
 }
 for(const a of traffic){
   if(p.lift>1.2)break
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
 altitude(dt)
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
// The road trip: same car, but the road, the rails and the traffic are the coast's.
function tour(dt,go,turn,drift){
 const t=p.trip,before=coast.locate(p.x,p.z,t.d)
 p.off=Math.abs(before.side)>coast.ROAD_HALF+1
 p.ground=[0,0,0,0]
 let {x,z}=wheels(p,dt,go,turn,drift,p.off,keys.has("KeyX")||padInput.pull)
 const here=coast.locate(x,z,t.d),limit=coast.RAIL-(p.type===1?.5:1.05)
 if(Math.abs(here.side)>limit){
  const out=Math.sign(here.side),nx=here.fz*out,nz=-here.fx*out
  const corrected=scrape({nx,nz,depth:Math.abs(here.side)-limit},x,z)
  x=corrected.x;z=corrected.z
 }
 coast.trafficStep(p,dt)
 for(const a of t.cars){
  if(Math.abs(a.d-here.d)>12)continue
  const q=contact(p,a,x,z)
  if(q){x=q.x;z=q.z}
 }
 p.x=x;p.z=z;t.d=here.d
 p.y=.107;p.lift=0;p.air=false;p.nose=0
 if(!t.done)t.time+=dt
 const passed=coast.places.findLastIndex(q=>q.d<=t.d+60)
 if(passed>t.town){
  t.town=passed
  if(passed<coast.places.length-1)toast(coast.places[passed].name+'   ·   '+coast.places[passed].arabic)
 }
 if(!t.done&&t.d>coast.length-260){
  t.done=true
  const m=Math.floor(t.time/60),s=Math.floor(t.time%60)
  toast('Welcome to Casablanca   ·   Hassan II Mosque   ·   '+m+':'+String(s).padStart(2,'0'))
 }
 scoreSlide(p,dt,false)
}
function fly(dt,go,turn,up,roll,level,rudder){
 turn=turn||0
 if(sportJet(p)||p.gearDown||p.crashed){
  if(p.crashed){p.boost=false;return}
  if(p.grounded){taxi(p,dt,go,turn,up);return}
  wings(p,dt,go,turn,up,0,roll,level,rudder)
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
 const turn=(sport?(p.grounded?held('ArrowLeft')-held('ArrowRight'):0):held('KeyA','ArrowLeft')-held('KeyD','ArrowRight'))||p.mouseFly?.turn||padInput.turn
 const roll=sport?held('KeyA')-held('KeyD')||padInput.roll:0
 const space=held('Space')||(p.type!==2&&padInput.lock), boost=held('ShiftLeft','ShiftRight')||padInput.nitro
 if(!p.trip)cityStep(p,dt)
 if(go||turn||roll||space||boost||padInput.gas||keys.has("ArrowUp")||keys.has("ArrowDown")){p.cruise=false;fadeHelp()}
 const flying=p.type===2
 // The B-2 has no afterburner, the helicopters and boats no boost tank.
 p.speedBrake=sport&&craft(p).kind==='fighter'&&keys.has('KeyZ')&&!p.grounded&&!p.crashed
 p.boost=boost&&!p.speedBrake&&!heli&&!(flying&&craft(p).kind==='bomber')&&p.fuel>0&&(flying?!p.grounded&&!p.crashed:go>0&&!space&&p.speed>=0)
 const cleanSlide=!flying&&p.slide&&!p.off&&p.speed>7&&!p.brake
 if(!boost||p.boost)p.fuel=clamp(p.fuel+dt*(p.boost?(flying?-.19:-.24):cleanSlide?.32:.085),0,1)
 if(p.cruise){
   const before=p.yaw,tour=p.tour
   const curve=Math.abs(angle((tour?follow(p.distance+24,0,tour.at):at(p.distance+31)).yaw-before))
   let pace=clamp(23-curve*18,7,23)
   if(tour)pace=Math.min(pace,Math.sqrt(7*Math.max(0,tour.length-p.distance)))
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
   Object.assign(p,tour?follow(p.distance,0,tour.at):follow(p.distance,1.42))
   if(tour&&tour.length-p.distance<.8){p.cruise=false;p.speed=0;syncRoadSpeed(p)}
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
   p.override=sport&&!!held('ControlLeft','ControlRight')&&!p.grounded&&!p.crashed&&!p.gearDown&&[0,8].includes(p.plane)
   const pull=held(p.aircraftPitch?'ArrowDown':'ArrowUp')
   const dive=held(p.aircraftPitch?'ArrowUp':'ArrowDown')||(!sport&&held('KeyE','KeyQ'))
   const stick=(p.aircraftPitch?1:-1)*padInput.stickY
   fly(dt,go||padInput.gas-padInput.brake,turn,Math.max(-1,Math.min(1,pull-dive+stick+(padInput.up||0)+(p.mouseFly?.pitch||0))),roll,keys.has('KeyX'),held('ArrowLeft','Comma','Numpad1')-held('ArrowRight','Period','Numpad3'))
 }
 else if(p.type===3)sail(p,dt,go,turn,boost,held('Space')-held('KeyX'))
 else if(p.trip)tour(dt,go,turn,space)
 else drive(dt,go,turn,space)
}
