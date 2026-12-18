import {Euler, Quaternion, Vector3} from 'three'
import {craft} from './vehicles.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const damp=(x,target,k,dt)=>x+(target-x)*(1-Math.exp(-k*dt))
const g=9.81,slope=5.15,peak=1.61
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

// Vectoring changes nose attitude relative to the velocity frame.
// Lift and the drag penalty remain part of the normal energy integration.
export function pitchBreak(p){
 if(![0,8].includes(p.plane)||p.type!==2||p.grounded||p.crashed||p.gearDown)return false
 if(p.vectorLock>0||p.speed<82||p.speed>230||p.y<165)return false
 p.vectorTime=1.95;p.vectorLock=5
 return true
}
export function sportFlight(p,dt,power,turn,pull,floor,roll=0,level=false,rudder=0){
 if(!p.frame)alignJet(p)
 p.vectorLock=Math.max(0,(p.vectorLock||0)-dt)
 p.vectorTime=level||p.gearDown?0:Math.max(0,(p.vectorTime||0)-dt)
 const phase=1-p.vectorTime/1.95
 const vector=p.vectorTime>0?Math.sin(Math.PI*phase)**2:0
 p.noseAngle=damp(p.noseAngle||0,vector*(p.plane===8?1.58:1.39),14,dt)
 const q=p.frame,v=Math.max(1,p.speed)
 const plane=craft(p),jet=plane.perf,loading=jet.loading,fighter=plane.kind==="fighter"
 normal.set(0,1,0).applyQuaternion(q)
 right.set(1,0,0).applyQuaternion(q)
 forward.set(0,0,-1).applyQuaternion(q)
 const rho=1.225*Math.exp(-Math.max(p.y,0)/9900)
 const pressure=.5*rho*v*v/loading
 const stallSpeed=Math.sqrt(2*loading/(rho*peak))
 const authority=smooth(v/stallSpeed,.77,1.75)
 const available=Math.min(jet.g,peak*pressure)
 const horizontal=Math.hypot(forward.x,forward.z)
 const gamma=Math.atan2(forward.y,horizontal)
 // The sport jet leaves the controls with the player down to impact.
 p.recovery=level
 if(!p.returning)p.lever=clamp(p.lever+power*dt*.55,0,1)
 const auto=p.returning?clamp(.41+(110-v)*.015,.05,1):p.lever
 p.throttle=damp(p.throttle,auto,2.35,dt)
 const braking=p.returning?v>134:p.speedBrake||power<0&&p.lever<.22
 p.brakeAir=damp(p.brakeAir,+braking,4,dt)

 // Like a fly-by-wire fighter, the arrows command a roll rate and the jet
 // holds whatever bank it is left at: release mid-turn and it keeps turning.
 // Level (X), auto-return and the landing configuration fly wings-level.
 const recover=+level
 const assisted=p.returning||level
 // When descending through the vertical part of a loop, the horizon
 // changes sides. Continue the pull instead of reversing lift at the pole.
 const looping=pull>0&&!turn&&!roll&&!level&&!p.returning&&forward.y<-.58&&Math.abs(right.y)<.2
 const bankGoal=turn*(p.returning?1.22:p.gearDown?.48:1.04)*(.55+.45*authority)*(1-recover)
 let rollGoal=0
 const holding=!assisted&&!p.gearDown
 if(roll&&!assisted)rollGoal=roll*jet.roll*(fighter&&!p.gearDown?1.16:1)
 // Holding an arrow settles at a ~63 degree turning bank; the roll keys do
 // full rolls. Either way the bank stays where it is once released.
 else if(turn&&holding)rollGoal=turn*jet.turn*clamp((1.1-turn*p.bank)/.22,-1,1)*smooth(horizontal,.06,.32)
 else if(holding){}
 else if(!looping&&(assisted||turn||normal.y>0)){
  // The horizon is undefined at vertical. Fade its influence near the pole.
  rollGoal=clamp(5.2*wrap(bankGoal-p.bank),-3.45,3.45)*smooth(horizontal,.06,.32)
 }
 // Fly-by-wire stops the roll crisply when the stick is centred.
 const stop=holding&&!turn&&!roll
 p.rollRate=damp(p.rollRate,rollGoal*(.36+.64*authority),stop?(fighter?40:24):jet.agility,dt)

 // A bank redirects lift into the turn. Compensate for the lost vertical
 // component in ordinary turns, without dividing by zero at knife edge.
 const cosBank=normal.y/Math.max(.0001,horizontal)
 const trim=horizontal*Math.sign(cosBank)/Math.max(.38,Math.abs(cosBank))
 const coordinated=(1-Math.abs(roll))*smooth(Math.abs(cosBank),.22,.45)
 const base=normal.y+(trim-normal.y)*coordinated
 // Fly-by-wire path hold: with the stick centred the jet keeps the climb or
 // dive angle it was left at, so a dive stays a dive. X levels it out.
 const maxLoad=available,minLoad=-Math.min(4.5,pressure*peak*.78)
 // Map the entire stick travel onto the available load range. At high
 // speed a small stick deflection should still leave room to pull harder.
 const range=(p.gearDown?.115:.72)*v/g
 // The structural limit shapes stick feel. Low airspeed can still
 // exhaust the aerodynamic margin and trigger separation below.
 const room=pull<0?base+4.5:jet.g-base
 let demand=base+pull*Math.min(range,Math.max(0,room))
 // Keep a coordinated push through roll-stick release while the bank is
 // held. A fresh pitch-only input can still push through zero G.
 if(pull>=0||assisted||roll||cosBank<=.2)p.descendingTurn=false
 else if(turn)p.descendingTurn=true
 if(p.descendingTurn)demand=Math.max(.45*horizontal,demand)
 if(assisted)demand=base+clamp(-gamma*1.85,-.46,.66)*v/g
 if(vector)demand=Math.min(maxLoad,demand+vector*(p.plane===8?3.3:3))
 const separation=(1-smooth(v,stallSpeed*.88,stallSpeed*1.39))*smooth(demand-maxLoad,0,.75)
 p.stall=separation>.12||v<stallSpeed*.96
 const lift=clamp(demand,minLoad,maxLoad)*(1-.29*separation)
 p.alpha=damp(p.alpha,lift/(pressure*slope),p.gearDown?8.7:jet.agility+1,dt)
 p.loadG=clamp(p.alpha*pressure*slope,minLoad,maxLoad)
 // Resolve gravity in all three local axes. A pull at 90 degrees of bank
 // bends the path sideways. Inverted, the same pull bends it downwards.
 p.pitchRate=(p.loadG-normal.y)*g/v
 // Rudder force acts along the aircraft's lateral axis. At knife edge it
 // can support the aircraft against gravity. Sideslip also costs energy.
 const pedal=fighter&&!assisted?rudder:0
 p.rudder=damp(p.rudder||0,pedal,10,dt)
 const lateral=p.rudder*Math.min(1.18,pressure*.32)
 const yawRate=(right.y+lateral)*g/v
 // Counter the Euler bank drift from a climbing turn when the stick is released.
 const hold=stop&&!pull&&!rudder&&horizontal>.55?forward.y*(Math.sin(p.bank)*p.pitchRate+Math.cos(p.bank)*yawRate)/horizontal:0
 rotation.setFromEuler(angles.set(p.pitchRate*dt,yawRate*dt,(p.rollRate-hold)*dt))
 q.multiply(rotation).normalize()
 const cl=p.loadG/pressure
 // Induced drag rises with lift squared. Tight pulls cost more speed,
 // particularly near the lift limit. Unloading lets the engine rebuild it.
 const induced=fighter?.071+.011*smooth(Math.abs(cl),.82,peak):.055
 const drag=vector*v*.34+g*pressure*(.045+induced*cl*cl+.018*p.rudder**2+.17*separation+.13*p.brakeAir+(p.gearDown?.039:0))
 const thrust=(jet.thrust*p.throttle**2+(p.boost?7:0))*(1-.72*smooth(v,...jet.fade))*rho/1.225
 // Integrate the same midpoint path for gravity and altitude. In an
 // unpowered glide v²/2 + g*h then falls by exactly the work of drag.
 const oldVertical=forward.y
 forward.set(0,0,-1).applyQuaternion(q)
 const rise=(oldVertical+forward.y)*.5
 p.ax=thrust-drag-g*rise
 p.speed=Math.max(1,v+p.ax*dt)
 const meanSpeed=(v+p.speed)*.5
 // Specific excess power, expressed as equivalent metres climbed per second.
 p.energyRate=damp(p.energyRate||0,meanSpeed*(thrust-drag)/g,5,dt)
 angles.setFromQuaternion(q,'YXZ')
 const headingChange=wrap(angles.y-p.yaw)
 p.rate=headingChange/dt*horizontal
 p.yaw+=headingChange;p.bank=angles.z;p.flightPath=angles.x;p.pitch=angles.x
 p.x+=forward.x*meanSpeed*dt;p.z+=forward.z*meanSpeed*dt
 p.climb=forward.y*p.speed;p.y+=rise*meanSpeed*dt
}
