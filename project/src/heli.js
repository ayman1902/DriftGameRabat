import {craft} from './vehicles.js'
import {roof,impact} from './runway.js'
import {bounds,onLand} from './island.js'
import {SEA} from './sea.js'

const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const damp=(x,t,k,dt)=>x+(t-x)*(1-Math.exp(-k*dt))
// A helicopter flies by tilting its rotor. Tilt the disc and part of the
// thrust pushes the machine that way; the velocity is kept in the world, so it
// carries momentum, drifts wide in fast turns and needs a tilt back to stop.
// At speed the tail fin swings the nose into the airflow and a banked rotor
// curves the path. Assists: height holds itself, and with the stick released
// the disc tilts against the drift until it settles into a hover.
export function heliFlight(p,dt,{ahead,turn,lift,strafe}){
 const h=craft(p).perf
 if(p.crashed){p.boost=false;return}
 p.rotor=Math.min(1,(p.rotor??1)+dt/3.2)
 const powered=p.rotor>.92
 if(!powered){lift=Math.min(0,lift);ahead=turn=strafe=0}
 const landed=p.grounded&&lift<=0
 p.clock=(p.clock||0)+dt
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 // World velocity, seeded from the older forward/side numbers.
 if(p.vx===undefined||!Number.isFinite(p.vx)){p.vx=-(s*(p.speed||0)+c*(p.side||0));p.vz=-(c*(p.speed||0)-s*(p.side||0))}
 // Body axes: forward and left, in world x/z.
 let u=-(p.vx*s+p.vz*c),w=-p.vx*c+p.vz*s
 const flat=Math.hypot(u,w)
 const cruise=clamp((flat-9)/24,0,1)
 const tilt=h.tilt*1.3
 const air=landed?0:1-clamp(flat/h.vmax,0,1)
 const nod=.01*air*Math.sin(p.clock*1.7),sway=.012*air*Math.sin(p.clock*1.13+1)
 // Cyclic. Released, the disc tilts against the drift (auto-hover).
 let pitchGoal=ahead?-ahead*tilt:clamp(u*.016,-tilt*.62,tilt*.62)
 let bankGoal=strafe?strafe*tilt*.8:clamp(-w*.03,-tilt*.62,tilt*.62)
 // At speed the turn keys also bank the disc, like a pilot coordinating.
 bankGoal+=turn*cruise*.5
 if(landed){pitchGoal=0;bankGoal=0}
 // The fuselage hangs under the rotor, so the attitude lags a little.
 p.pitch=damp(p.pitch,pitchGoal+nod,2.6,dt)
 p.bank=damp(p.bank,clamp(bankGoal,-.85,.85)+sway,2.8,dt)
 // Pedals in the hover; at speed the fin weathervanes the nose into the
 // relative wind and the banked lift turns the machine.
 const pedal=turn*h.yaw*(1-.55*cruise)
 const vane=Math.atan2(w,Math.max(6,Math.abs(u)))*cruise*1.6
 const banked=9.81*Math.tan(p.bank)/Math.max(14,flat)*cruise*.55
 p.rate=damp(p.rate||0,landed?0:pedal+vane+banked,3.2,dt)
 p.yaw+=p.rate*dt
 // Rotor thrust tilted by the disc, against fuselage drag (much more drag
 // sideways than nose first).
 const k=9.81*Math.tan(tilt)/h.vmax**2
 let au=-9.81*Math.tan(p.pitch)-k*u*Math.abs(u)-.04*u
 let aw=9.81*Math.tan(p.bank)-2.6*k*w*Math.abs(w)-.12*w
 if(landed){au=-u*4;aw=-w*4}
 u+=au*dt;w+=aw*dt
 if(u<-h.vmax*.4)u=-h.vmax*.4
 const s2=Math.sin(p.yaw),c2=Math.cos(p.yaw)
 p.vx=-(s2*u+c2*w);p.vz=-(c2*u-s2*w)
 p.speed=u;p.side=w
 // Translational lift: the rotor climbs better once it moves into clean air.
 const bite=.82+.36*cruise
 // Flare and ground effect: the descent eases off close to the ground.
 // Over open water there is nothing to stand on: the surface is the sea.
 const surface=(x,z)=>{const top=roof(x,z);return top>0||onLand(x,z)?top:SEA}
 const sink=Math.max(2.6,(p.y-surface(p.x,p.z)-h.height)*.6)
 p.climb=damp(p.climb,Math.max(lift*h.climb*bite,-sink),1.7,dt)
 const accel=au
 let x=p.x+p.vx*dt,z=p.z+p.vz*dt
 // Flying into the side of a building.
 if(roof(x,z)>p.y-h.height+1.4){
  if(flat>24){impact(p);return}
  p.vx*=-.25;p.vz*=-.25;p.speed*=-.25;p.side*=-.25;x=p.x;z=p.z
 }
 const cx=(bounds[0]+bounds[2])/2,cz=(bounds[1]+bounds[3])/2
 const r=Math.hypot(x-cx,z-cz)
 if(r>7500){x=cx+(x-cx)*7500/r;z=cz+(z-cz)*7500/r;p.vx*=.96;p.vz*=.96}
 p.x=x;p.z=z
 p.y=Math.min(900,p.y+p.climb*dt)
 const base=surface(p.x,p.z),floor=base+h.height
 if(p.y<=floor){
  // Coming down on the water is a ditching, not a landing.
  if(base===SEA||p.climb<-9||!p.grounded&&flat>26){p.y=Math.max(p.y,floor);impact(p);if(base===SEA)p.warning='DITCHED  ·  R  RETRY';return}
  p.y=floor;p.climb=Math.max(0,p.climb);p.grounded=lift<=0
 }else p.grounded=false
 p.throttle=damp(p.throttle,p.grounded?.2+.1*p.rotor:.55+lift*.3+(Math.abs(p.pitch)+Math.abs(p.bank))*.35,1.6,dt)
 p.lever=p.throttle;p.ax=accel;p.flightPath=0;p.loadG=1;p.stall=false;p.frame=null;p.gearDown=false
 p.warning=p.climb<-7&&p.y-floor<-p.climb*1.6?'PULL UP':''
}
