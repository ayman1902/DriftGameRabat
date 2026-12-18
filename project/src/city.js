import {nearbyLinks,project} from './streets.js'
import {signalAt,lightOf} from './signals.js'
import {tramStep,tramCars} from './tram.js'
import {clamp,nearby,inside,nearest,pad,onLand} from './island.js'

// Maintain a local traffic population. Long road segments can span several
// cells, so seed from the part of each edge actually near the player.
let seed=875314
const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const random=a=>a[Math.floor(roll()*a.length)]
const sq=(x,z)=>x*x+z*z
const gap=(a,b)=>sq(a.x-b.x,a.z-b.z)
const lane=e=>clamp(e.w*.204,1.35,2.8)
function point(e,d,k){
 return {x:e.a.x+d*e.dx-k*e.dz,z:e.a.z+d*e.dz+k*e.dx}
}
function blocked(x,z){
 return nearby(x,z).some(b=>x>b.l&&x<b.r&&z>b.k&&z<b.f&&inside(b.poly,x,z))
}
export const traffic=[],people=[]
// Seconds of city time, which the traffic lights run on.
export let cityTime=0
let lastX=Infinity,lastZ=Infinity,active=[],timer=0,clock=0,serial=0
function next(e){
 let best=null,weight=-Infinity
 for(const a of e.b.edges){
  if(a.b===e.a||a.name==='Drift Park')continue
  const alignment=e.dx*a.dx+e.dz*a.dz
  const score=alignment*1.45+(a.w>7?.23:0)+roll()*2.15
  if(score>weight){weight=score;best=a}
 }
 return best
}
function orient(car){
 const {edge:e,d}=car,a=point(e,d,lane(e))
 let dx=e.dx,dz=e.dz
 const blend=(b,u,t)=>{
  dx+=(b.dx-dx)*t;dz+=(b.dz-dz)*t
  a.x+=(u.x-a.x)*t;a.z+=(u.z-a.z)*t
 }
 if(car.next&&e.length-d<5)blend(car.next,point(car.next,d-e.length,lane(car.next)),.5*(1-(e.length-d)/5)**2)
 if(car.last&&d<5)blend(car.last,point(car.last,car.last.length+d,lane(car.last)),.5*(1-d/5)**2)
 car.x=a.x;car.z=a.z;car.yaw=Math.atan2(-dx,-dz)
}
function addCar(e,t){
 if(traffic.length>=trafficLimit())return
 const car={id:serial++,edge:e,d:t,next:next(e),last:null,v:6+roll()*4,pace:.83+roll()*.34,braking:false,stuck:0}
 orient(car)
 if(traffic.some(a=>gap(a,car)<115)||blocked(car.x,car.z))return
 traffic.push(car)
}
function placeCar(p,initial){
 const sample=random(active)
 let e=roll()<.5?sample:sample.reverse
 if(e.length<10||e.name==='Drift Park')return
 const loc=project(p,e),d=clamp(loc.d+(roll()-.5)*500,4,e.length-4)
 const a=point(e,d,lane(e)),r=gap(a,p)
 if(r>310**2||r<(initial?17:125)**2)return
 addCar(e,d)
}
function sidewalk(e,d,k){
 const a=point(e,d,k)
 const road=nearest(a.x,a.z,false,true)
 if(road.dist<road.w/2+.27||blocked(a.x,a.z)||pad(a.x,a.z))return false
 return onLand(a.x,a.z)
}
function placePerson(p,initial){
 const e=random(active)
 if(e.length<19||e.bridge||e.name==='Drift Park')return
 const offset=(e.w*.5+.65+roll()*.67)*(roll()<.5?1:-1)
 const d=clamp(project(p,e).d+(roll()-.5)*126,6,e.length-6)
 const a=point(e,d,offset),dist=gap(a,p)
 if(dist>(initial?110:145)**2||dist<(initial?6:74)**2||people.some(b=>gap(a,b)<9))return
 if(!sidewalk(e,d,offset))return
 let lo=d,hi=d
 while(lo>6&&d-lo<34&&sidewalk(e,lo-3,offset))lo-=3
 while(hi<e.length-6&&hi-d<34&&sidewalk(e,hi+3,offset))hi+=3
 if(hi-lo<6)return
 const dir=roll()<.5?1:-1
 people.push({...a,edge:e,d,lo,hi,offset,dir,pace:1.03+roll()*.56,phase:roll()*6.28,
   yaw:e.yaw+(dir<0?Math.PI:0),pause:roll()<.17?roll()*6:0,style:Math.floor(roll()*120),size:.92+roll()*.15})
}
function seedBlock(p,initial){
 active=nearbyLinks(p.x,p.z,320).filter(e=>e.length>9&&e.w>=6.5)
 if(!active.length)return
 const local=active.filter(e=>project(p,e).dist<115)
 if(initial){
  // Populate the long avenues in view before filling surrounding streets.
  const near=local.slice().sort((a,b)=>project(p,a).dist-project(p,b).dist)
  for(const e of near.slice(0,12)){
   if(e.name==='Drift Park')continue
   for(const edge of [e,e.reverse]){
    const d=project(p,edge).d
    for(let i=0;i<3;i++){
     const u=d+24+roll()*18+i*43
     if(u<edge.length-4)addCar(edge,u)
    }
   }
  }
 }
 for(let i=0;i<190&&traffic.length<trafficLimit();i++)placeCar(p,initial)
 const backup=active
 active=local.filter(e=>e.length>20)
 if(active.length)for(let i=0;i<145&&people.length<43;i++)placePerson(p,initial)
 active=backup
}
function decide(a,p){
 const e=a.edge,remaining=e.length-a.d
 let speed=a.pace*(e.w>10?13.2:e.w>7?10.3:7.6)
 if(remaining<19&&a.next&&e.dx*a.next.dx+e.dz*a.next.dz<.78)speed=Math.min(speed,5.3+remaining*.32)
 const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw)
 function yieldTo(other,v,player){
  const x=other.x-a.x,z=other.z-a.z
  if(Math.abs(x)>34||Math.abs(z)>34)return
  const lead=-x*sin-z*cos
  if(lead<.2||lead>33)return
  const lateral=x*cos-z*sin
  const dot=Math.cos(a.yaw-other.yaw)
  if(Math.abs(lateral)<(player?2.25:1.85)&&dot>.58){
   speed=Math.min(speed,Math.max(0,Math.max(0,v)*.83+(lead-6.3-Math.max(0,a.v)*.58)*.88))
  }else if(dot>-.64&&dot<=.58&&lead<17&&(player||a.id>other.id)){
   const projected=lateral+Math.sin(a.yaw-other.yaw)*v*clamp(lead/(a.v+1),.1,1.7)
   if(Math.abs(projected)<3.5||Math.abs(lateral)<2.45)speed=Math.min(speed,Math.max(0,(lead-5)*.74))
  }
 }
 if(p.type!==2)yieldTo(p,p.speed,true)
 for(const b of traffic)if(b!==a)yieldTo(b,b.v,!!b.free)
 for(const b of tramCars)yieldTo(b,b.v,false)
 // Stop at the line on red, and on amber when there is still room to.
 for(let edge=e,dist=remaining;edge&&dist<55;edge=a.next,dist+=edge?.length||0){
  const signal=signalAt(edge.b)
  if(signal){
   const room=dist-signal.radius-2.2,light=lightOf(signal,edge.dx,edge.dz,cityTime)
   if(room>-1.5&&(light==='red'||light==='amber'&&room>a.v*a.v/9))speed=Math.min(speed,Math.max(0,room*.75))
   break
  }
  if(edge===a.next)break
 }
 a.desired=speed
}
// A car that has been hit slides, spins and stops with its brakes on, then
// works its way back into its lane once it has been left alone.
function knocked(a,p,dt){
 const f=a.free,speed=Math.hypot(f.vx,f.vz)
 f.t+=dt;a.braking=true
 if(speed>0){const keep=Math.max(0,speed-7.5*dt)/speed;f.vx*=keep;f.vz*=keep}
 f.w*=Math.exp(-1.9*dt)
 const x=a.x+f.vx*dt,z=a.z+f.vz*dt
 if(blocked(x,z)){f.vx*=-.25;f.vz*=-.25}
 else{a.x=x;a.z=z}
 a.yaw+=f.w*dt;a.v=Math.hypot(f.vx,f.vz)
 if(f.t<4.5||gap(a,p)<64)return
 const e=a.edge
 if(!f.home){
  a.d=clamp((a.x-e.a.x)*e.dx+(a.z-e.a.z)*e.dz,0,e.length)
  const lanePose={...a,last:null}
  orient(lanePose);f.home=lanePose
 }
 const dx=f.home.x-a.x,dz=f.home.z-a.z,left=Math.hypot(dx,dz)
 const turn=Math.atan2(Math.sin(f.home.yaw-a.yaw),Math.cos(f.home.yaw-a.yaw))
 const step=Math.min(left,3*dt)
 if(left>.01){a.x+=dx/left*step;a.z+=dz/left*step}
 a.yaw+=clamp(turn,-1.4*dt,1.4*dt)
 if(left<.3&&Math.abs(turn)<.05){a.free=null;a.v=0;a.last=null}
}
function trim(list,p,r){
 for(let i=list.length-1;i>=0;i--)if(gap(list[i],p)>r*r)list.splice(i,1)
}
import {settings} from './settings.js'
const trafficLimit=()=>[16,40,0][settings.traffic]??40
export function cityStep(p,dt){
 if(traffic.length>trafficLimit())traffic.length=trafficLimit()
 timer-=dt;clock-=dt;cityTime+=dt
 tramStep(p,dt)
 const moved=sq(p.x-lastX,p.z-lastZ)
 if(timer<=0||moved>40000){
   const initial=moved>40000
   trim(traffic,p,348);trim(people,p,155)
   if(initial){traffic.length=people.length=0}
   if(p.type!==2||p.y<270)seedBlock(p,initial)
   lastX=p.x;lastZ=p.z;timer=.63
 }
 if(clock<=0){for(const a of traffic)if(!a.free)decide(a,p);clock=.108}
 for(let i=traffic.length-1;i>=0;i--){
   const a=traffic[i]
   if(a.free){knocked(a,p,dt);continue}
   const dv=(a.desired??a.v)-a.v
   a.braking=dv<-.66
   a.v+=clamp(dv,-8.8*dt,2.45*dt)
   a.d+=a.v*dt
   while(a.d>=a.edge.length&&a.next){
    a.d-=a.edge.length;a.last=a.edge;a.edge=a.next;a.next=next(a.edge)
   }
   if(a.d>a.edge.length){
    if(gap(a,p)>75**2){traffic.splice(i,1);continue}
    a.d=0;a.last=null;a.edge=a.edge.reverse;a.next=next(a.edge)
   }
   orient(a)
 }
 for(const a of people){
   a.pause=Math.max(0,a.pause-dt)
   a.walking=!a.pause&&(p.type===2||gap(a,p)>6)
   if(a.walking){
    a.d+=dt*a.pace*a.dir;a.phase+=dt*a.pace*4.6
    if(a.d>=a.hi||a.d<=a.lo){
     a.d=clamp(a.d,a.lo,a.hi);a.dir*=-1;a.pause=.45+roll()*2.3
    }
   }
   const yaw=a.edge.yaw+(a.dir<0?Math.PI:0)
   a.yaw+=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))*Math.min(1,dt*6)
   a.x=a.edge.a.x+a.d*a.edge.dx-a.offset*a.edge.dz
   a.z=a.edge.a.z+a.d*a.edge.dz+a.offset*a.edge.dx
 }
}
