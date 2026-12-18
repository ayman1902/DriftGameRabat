import {Euler, Quaternion, Vector3} from 'three'
import {craft} from './vehicles.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const damp=(x,target,k,dt)=>x+(target-x)*(1-Math.exp(-k*dt))
const g=9.81,slope=5.15,peak=1.61
const normal=new Vector3(),right=new Vector3(),forward=new Vector3()
const incidence=new Quaternion(),rotation=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))

// The frame follows air velocity, not the camera or an Euler pitch limit.
// +Y is the wing normal, +X points right and -Z is the direction of travel.
export function alignJet(p){
 if(!p.frame)p.frame=new Quaternion()
 p.frame.setFromEuler(angles.set(p.flightPath,p.yaw,p.bank))
 p.bodyFrame=null
 p.climb=p.speed*Math.sin(p.flightPath)
}

export function sportFlight(p,dt,power,turn,pull,floor,roll=0,level=false,rudder=0){
 if(!p.frame)alignJet(p)
 const q=p.frame,v=Math.max(1,p.speed)
 const vectorJet=p.plane===0||p.plane===8
 const plane=craft(p),jet=plane.perf,loading=jet.loading,fighter=plane.kind==="fighter"
 normal.set(0,1,0).applyQuaternion(q)
 right.set(1,0,0).applyQuaternion(q)
 forward.set(0,0,-1).applyQuaternion(q)
 const rho=1.225*Math.exp(-Math.max(p.y,0)/9900)
 p.flightSeconds=(p.flightSeconds||0)+dt
 // Low frequency gusts are spatially coherent and increase in rain.
 const gust=p.wet&&!p.gearDown?.018*Math.sin(.009*p.x+.017*p.z+1.7*p.flightSeconds)+.009*Math.sin(5.2*p.flightSeconds):0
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
 // Ctrl releases the high-alpha limiter. Stick torque, engine power
 // and dynamic pressure determine the rotation relative to the flight path.
 const unlocked=p.override&&!assisted&&!p.gearDown&&!p.grounded&&[0,8].includes(p.plane)
 const command=unlocked?pull:0
 const thrustAuthority=(p.plane===8?1.18:1)*(.48+.84*p.throttle+.18*Number(!!p.boost))
 const airflow=smooth(v,32,88)*(1-.86*smooth(v,155,276))
 const stiffness=(unlocked?4:13)+Math.min(14,pressure*.75)
 const moment=command*thrustAuthority*airflow*14-stiffness*p.noseAngle
 p.noseRate+=(moment-(unlocked?3.9:5.5)*p.noseRate)*dt
 p.noseAngle=clamp(p.noseAngle+p.noseRate*dt,-.32,1.68)
 if(p.noseAngle>=1.68||p.noseAngle<=-.32)p.noseRate=0
 const separated=smooth(Math.abs(p.noseAngle),.24,1.16)
 if(separated)demand=demand*(1-.92*separated)+thrustAuthority*Math.sin(p.noseAngle)*separated
 const separation=(1-smooth(v,stallSpeed*.88,stallSpeed*1.39))*smooth(demand-maxLoad,0,.75)
 p.stall=separated>.48||separation>.12||v<stallSpeed*.96
 const lift=clamp(demand,minLoad,maxLoad)*(1-.29*separation)
 // Body pitch and yaw have rotational inertia relative to the velocity
 // frame. Integrate short-period incidence dynamics instead of snapping
 // the model to the lift command. Keep approach trim for the runway.
 if(vectorJet&&!p.gearDown){
  const frequency=(p.plane===0?29:25)*(.74+.26*authority)
  const trimAlpha=clamp(lift/(pressure*slope),-.27,.37)
  p.alphaRate+=((trimAlpha-p.alpha)*frequency**2-1.76*frequency*p.alphaRate)*dt
  p.alpha+=p.alphaRate*dt
  const sideTarget=(assisted?0:rudder)*(p.plane===8?.119:.084)*(1-.4*authority)-.012*p.rollRate
  p.slipYawRate+=((sideTarget-p.slipYaw)*87-11*p.slipYawRate)*dt
  p.slipYaw+=p.slipYawRate*dt
 }else{
  p.alphaRate=p.slipYaw=p.slipYawRate=0
  p.alpha=damp(p.alpha,lift/(pressure*slope),p.gearDown?8.7:jet.agility+1,dt)
 }
 p.loadG=clamp((p.alpha+gust)*pressure*slope,minLoad,maxLoad)
 // Resolve gravity in all three local axes. A pull at 90 degrees of bank
 // bends the path sideways. Inverted, the same pull bends it downwards.
 p.pitchRate=(p.loadG-normal.y)*g/v
 // Rudder force acts along the aircraft's lateral axis. At knife edge it
 // can support the aircraft against gravity. Sideslip also costs energy.
 const pedal=!assisted?rudder*(fighter?1:.58):0
 p.rudder=damp(p.rudder||0,pedal,10,dt)
 const lateral=p.rudder*Math.min(1.18,pressure*.32)+p.slipYaw*.85
 const yawRate=(right.y+lateral)*g/v
 // Counter the Euler bank drift from a climbing turn when the stick is released.
 const hold=stop&&!pull&&!rudder&&horizontal>.55?forward.y*(Math.sin(p.bank)*p.pitchRate+Math.cos(p.bank)*yawRate)/horizontal:0
 rotation.setFromEuler(angles.set(p.pitchRate*dt,yawRate*dt,(p.rollRate-hold)*dt))
 q.multiply(rotation).normalize()
 if(!p.bodyFrame)p.bodyFrame=new Quaternion()
 p.bodyFrame.copy(q).multiply(incidence.setFromEuler(angles.set(p.alpha-.0365+p.noseAngle,p.slipYaw,0,'YXZ'))).normalize()
 const cl=p.loadG/pressure
 // Induced drag rises with lift squared. Tight pulls cost more speed,
 // particularly near the lift limit. Unloading lets the engine rebuild it.
 const induced=fighter?.071+.011*smooth(Math.abs(cl),.82,peak):.055
 const drag=v*.43*Math.sin(p.noseAngle)**2+g*pressure*(.045+induced*cl*cl+.16*p.slipYaw**2+.018*p.rudder**2+.17*separation+.13*p.brakeAir+(p.gearDown?.039:0))
 const vectorLoss=vectorJet?Math.max(0,Math.cos(p.noseAngle)):1
 const thrust=vectorLoss*(1-(p.engineLoss||0))*(jet.thrust*p.throttle**2+(p.boost?7:0))*(1-.72*smooth(v,...jet.fade))*rho/1.225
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
