import {Euler, Quaternion, Vector3} from 'three'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const damp=(x,target,k,dt)=>x+(target-x)*(1-Math.exp(-k*dt))
const g=9.81,loading=1450,slope=5.15,peak=1.61
const normal=new Vector3(),right=new Vector3(),forward=new Vector3()
const rotation=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))

// The frame follows air velocity, not the camera or an Euler pitch limit.
// +Y is the wing normal, +X points right and -Z is the direction of travel.
export function alignJet(p){
 if(!p.frame)p.frame=new Quaternion()
 p.frame.setFromEuler(angles.set(p.flightPath,p.yaw,p.bank))
 p.climb=p.speed*Math.sin(p.flightPath)
}

export function sportFlight(p,dt,power,turn,pull,floor,roll=0,level=false){
 if(!p.frame)alignJet(p)
 const q=p.frame,v=Math.max(1,p.speed)
 normal.set(0,1,0).applyQuaternion(q)
 right.set(1,0,0).applyQuaternion(q)
 forward.set(0,0,-1).applyQuaternion(q)
 const rho=1.225*Math.exp(-Math.max(p.y,0)/9900)
 const pressure=.5*rho*v*v/loading
 const stallSpeed=Math.sqrt(2*loading/(rho*peak))
 const authority=smooth(v/stallSpeed,.77,1.75)
 const available=Math.min(8,peak*pressure)
 const horizontal=Math.hypot(forward.x,forward.z)
 const gamma=Math.atan2(forward.y,horizontal)
 const sink=Math.max(0,-p.climb)
 // Reserve the height needed to curve out of a dive, including the time
 // for lift to build and for bank to unwind. Do not reset the flight frame.
 const slow=1-smooth(v/stallSpeed,1,1.4)
 const radius=v*v/(g*Math.max(.7,available-1))
 const room=10+60*slow+sink*(.28+.38*Math.abs(right.y))+
    (sink>0?radius*(1-horizontal):0)
 const guard=1-smooth(p.y-floor,room,room+32)
 // A fast vertical climb also needs space to round out before the ceiling.
 const rise=Math.max(0,p.climb)
 const apex=p.y+rise*.36+(rise>0?v*v*(1-horizontal)/(g*5):0)
 const ceiling=smooth(apex,1210,1420)
 p.recovery=guard>.08||ceiling>.08
 if(!p.returning)p.lever=clamp(p.lever+power*dt*.46,.03,1)
 const auto=p.returning?clamp(.41+(110-v)*.015,.05,1):p.lever
 // On the inverted half of a loop, the remaining arc to upright is
 // longer than a quarter circle. Reserve that descent before gaining speed.
 const arcDrop=radius*(1-normal.y)
 const earlyBrake=1-smooth(p.y-floor,Math.max(room,arcDrop)+120,Math.max(room,arcDrop)+310)
 const energyBrake=earlyBrake*smooth(sink,0,45)*smooth(v,104,141)
 const throttle=Math.max(auto*(1-energyBrake),guard*(.46+.54*slow))
 p.throttle=damp(p.throttle,throttle,2.35,dt)
 const braking=p.returning?v>134:power<0&&p.lever<.22&&guard<.1
 p.brakeAir=damp(p.brakeAir,braking?1:energyBrake,4,dt)

 // Arrows request a coordinated bank. The independent roll input commands
 // an angular velocity. Neither subtracts authority from the pitch axis.
 const recover=Math.max(guard,ceiling,+level)
 const assisted=p.returning||level||p.recovery
 // When descending through the vertical part of a loop, the horizon
 // changes sides. Continue the pull instead of reversing lift at the pole.
 const looping=pull>0&&!turn&&!roll&&!level&&!p.returning&&forward.y<-.58&&Math.abs(right.y)<.2
 const bankGoal=turn*(p.returning?1.22:1.04)*(.55+.45*authority)*(1-recover)
 let rollGoal=0
 if(roll&&!assisted)rollGoal=roll*2.82
 else if(!looping&&(assisted||turn||normal.y>0)){
  // The horizon is undefined at vertical. Fade its influence near the pole.
  rollGoal=clamp(5.2*wrap(bankGoal-p.bank),-3.45,3.45)*smooth(horizontal,.06,.32)
 }
 p.rollRate=damp(p.rollRate,rollGoal*(.36+.64*authority),11.5,dt)

 // A bank redirects lift into the turn. Compensate for the lost vertical
 // component in ordinary turns, without dividing by zero at knife edge.
 const cosBank=normal.y/Math.max(.0001,horizontal)
 const trim=horizontal*Math.sign(cosBank)/Math.max(.42,Math.abs(cosBank))
 const coordinated=(1-Math.abs(roll))*smooth(Math.abs(cosBank),.25,.57)
 const base=normal.y+(trim-normal.y)*coordinated
 let pitchCommand=pull*(pull>0?.66:.46)
 if(!pull&&!roll&&cosBank>.35) pitchCommand=clamp(-gamma*1.6,-.24,.24)
 if(level||p.returning)pitchCommand=clamp(-gamma*1.85,-.46,.66)
 const upSign=normal.y<0&&!looping?-1:1
 const pullOut=clamp((.16-gamma)*2.9,.06,.85)
 const descend=clamp((-.16-gamma)*2.1,-.58,-.06)
 pitchCommand+=(pullOut*upSign-pitchCommand)*guard
 pitchCommand+=(descend*upSign-pitchCommand)*ceiling
 // A coordinated descending turn unloads the wing. Keep positive lift
 // while steering so the turn does not suddenly reverse on a push.
 let demand=base+pitchCommand*v/g
 if(turn&&pull<0&&!assisted&&!roll&&cosBank>.2)demand=Math.max(.64*horizontal,demand)
 const maxLoad=available,minLoad=-Math.min(4.5,pressure*peak*.78)
 const separation=(1-smooth(v,stallSpeed*.88,stallSpeed*1.39))*smooth(demand-maxLoad,0,.75)
 p.stall=separation>.12||v<stallSpeed*.96
 const lift=clamp(demand,minLoad,maxLoad)*(1-.29*separation)
 p.alpha=damp(p.alpha,lift/(pressure*slope),12.5,dt)
 p.loadG=clamp(p.alpha*pressure*slope,minLoad,maxLoad)
 // Resolve gravity in all three local axes. A pull at 90 degrees of bank
 // bends the path sideways. Inverted, the same pull bends it downwards.
 p.pitchRate=(p.loadG-normal.y)*g/v
 const yawRate=right.y*g/v
 rotation.setFromEuler(angles.set(p.pitchRate*dt,yawRate*dt,p.rollRate*dt))
 q.multiply(rotation).normalize()
 const cl=p.loadG/pressure
 const drag=g*pressure*(.045+.055*cl*cl+.17*separation+.13*p.brakeAir)
 const thrust=(18.5*p.throttle**2+(p.boost?7:0))*(1-.72*smooth(v,110,254))*(1-energyBrake)*rho/1.225
 p.ax=thrust-drag-g*forward.y
 p.speed=Math.max(1,v+p.ax*dt)

 forward.set(0,0,-1).applyQuaternion(q)
 angles.setFromQuaternion(q,'YXZ')
 const headingChange=wrap(angles.y-p.yaw)
 p.rate=headingChange/dt*horizontal
 p.yaw+=headingChange;p.bank=angles.z;p.flightPath=angles.x;p.pitch=angles.x
 p.x+=forward.x*p.speed*dt;p.z+=forward.z*p.speed*dt
 p.climb=forward.y*p.speed;p.y+=p.climb*dt
}
