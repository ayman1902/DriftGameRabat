import {craft} from './vehicles.js'
import {roof,impact} from './runway.js'
import {bounds} from './island.js'

const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const damp=(x,t,k,dt)=>x+(t-x)*(1-Math.exp(-k*dt))
// An assisted helicopter. The rotor has to spool up, tilting the disc builds
// momentum, hover turns use the tail rotor and fast turns bank like a real
// helicopter. Releasing the keys brings it back to a hover.
export function heliFlight(p,dt,{ahead,turn,lift,strafe}){
 const h=craft(p).perf
 if(p.crashed){p.boost=false;return}
 p.rotor=Math.min(1,(p.rotor??1)+dt/3.2)
 const powered=p.rotor>.92
 if(!powered){lift=Math.min(0,lift);ahead=turn=strafe=0}
 const landed=p.grounded&&lift<=0
 p.clock=(p.clock||0)+dt
 const pace=clamp(Math.abs(p.speed)/h.vmax,0,1)
 const cruise=clamp((Math.abs(p.speed)-8)/22,0,1)
 // A hovering helicopter is never perfectly still.
 const air=landed?0:1-pace
 const nod=.011*air*Math.sin(p.clock*1.7),sway=.014*air*Math.sin(p.clock*1.13+1)
 p.pitch=damp(p.pitch,landed?0:-ahead*h.tilt+nod,2.1,dt)
 p.bank=damp(p.bank,landed?0:turn*cruise*.62+strafe*.24+sway,2.3,dt)
 // Pedal turn in the hover, coordinated turn from bank angle at speed.
 const pedal=turn*h.yaw*.85
 const banked=9.81*Math.tan(clamp(p.bank,-.75,.75))/Math.max(14,Math.abs(p.speed))*Math.sign(p.speed||1)
 p.rate=damp(p.rate||0,landed?0:pedal*(1-cruise)+banked*cruise,3,dt)
 p.yaw+=p.rate*dt
 const drag=9.81*Math.tan(h.tilt)/h.vmax**2
 const accel=-9.81*Math.tan(p.pitch)-drag*p.speed*Math.abs(p.speed)-(ahead?0:.5*p.speed)
 p.speed=landed?damp(p.speed,0,4,dt):clamp(p.speed+accel*dt,-h.vmax*.35,h.vmax)
 p.side=landed?0:damp(p.side||0,strafe*15,1.3,dt)
 // Translational lift: the rotor climbs better once it moves into clean air.
 const bite=.82+.36*cruise
 // Flare and ground effect: the descent eases off close to the ground.
 const sink=Math.max(2.6,(p.y-roof(p.x,p.z)-h.height)*.6)
 p.climb=damp(p.climb,Math.max(lift*h.climb*bite,-sink),1.7,dt)
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 let x=p.x-(s*p.speed+c*p.side)*dt,z=p.z-(c*p.speed-s*p.side)*dt
 const flat=Math.hypot(p.speed,p.side)
 // Flying into the side of a building.
 if(roof(x,z)>p.y-h.height+1.4){
  if(flat>24){impact(p);return}
  p.speed*=-.25;p.side*=-.25;x=p.x;z=p.z
 }
 const cx=(bounds[0]+bounds[2])/2,cz=(bounds[1]+bounds[3])/2
 const r=Math.hypot(x-cx,z-cz)
 if(r>3900){x=cx+(x-cx)*3900/r;z=cz+(z-cz)*3900/r;p.speed*=.96}
 p.x=x;p.z=z
 p.y=Math.min(900,p.y+p.climb*dt)
 const floor=roof(p.x,p.z)+h.height
 if(p.y<=floor){
  if(p.climb<-9||!p.grounded&&flat>26){impact(p);return}
  p.y=floor;p.climb=Math.max(0,p.climb);p.grounded=lift<=0
 }else p.grounded=false
 p.throttle=damp(p.throttle,p.grounded?.2+.1*p.rotor:.55+lift*.3+Math.abs(ahead)*.1,1.6,dt)
 p.lever=p.throttle;p.ax=accel;p.flightPath=0;p.loadG=1;p.stall=false;p.frame=null;p.gearDown=false
 p.warning=p.climb<-7&&p.y-floor<-p.climb*1.6?'PULL UP':''
}
