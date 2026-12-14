// SI units. Positive yaw, steering and lateral speed point to the driver's left.
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const approach=(x,y,k,t)=>x+(y-x)*(1-Math.exp(-k*t))
const curve=(x,l,h)=>{let t=clamp((x-l)/(h-l),0,1);return t*t*(3-2*t)}
const g=9.81,radToRPM=30/Math.PI
const gt={mass:1480,radius:.365,front:1.32,rear:1.4,height:.51,inertia:1.91,mu:1.19,
 ratios:[12.6,8.7,6.52,5.13,4.15,3.47,2.93],torque:[335,420,553,620,627,596,530,440],
 idle:890,red:7550,shift:.145,cda:.68,roll:.014}
const azur={...gt,mass:1270,front:1.23,rear:1.34,inertia:1.58,mu:1.105,radius:.337,
 ratios:[12.45,8.65,6.17,4.57,3.78,3.14],torque:[218,272,375,423,480,460,415,332],red:8120,shift:.18}
const atlas={...gt,mass:1770,front:1.39,rear:1.49,inertia:2.35,height:.565,mu:1.115,cda:.825,
 ratios:[11.4,7.52,5.51,4.33,3.63,2.92],torque:[477,535,660,703,712,648,561,421],red:6750,shift:.218}
const cars=[gt,azur,atlas]
const chassis=p=>p.type===1?moto:cars[p.car||0]
const moto={mass:274,radius:.326,front:.78,rear:.73,height:.55,inertia:.64,mu:1.28,
 ratios:[14.6,11.28,9.18,7.71,6.72,5.95],torque:[52,67,78,91,103,110,103,90],
 idle:1260,red:12600,shift:.092,cda:.41,roll:.016}
export function neutral(p){
 Object.assign(p,{ax:0,ay:0,rollV:0,pitchV:0,wheel:0,lever:.42,steer:0,slip:0,side:0,rate:0,lean:0,heave:0,brake:0,brakeHold:false,
  slide:0,drift:0,combo:0,points:0,grace:0,chain:0,throttle:p.type===2?.42:0,rollRate:0,pitchRate:0,flightPath:0,frame:null,climb:0,returning:false,
  gearDown:false,grounded:false,crashed:false,warning:"",runwayStart:"",
  wheelie:0,wheelieRate:0,steerTime:0,pressure:0,roadLift:0,suspensionV:0,
  gear:1,shift:0,shiftLock:0,rpm:chassis(p).idle,redline:chassis(p).red,
  rearSpeed:0,frontSpeed:0,spin:0,scrub:0,grip:1,loadG:1,alpha:0,stall:false,recovery:false,brakeAir:0,boost:false})
}
// Automatic box with gear hysteresis and a short torque interruption.
// The tachometer, audio and drive torque use the same crankshaft speed.
function transmission(p,c,dt,locked){
 const road=Math.abs(p.speed)*radToRPM/c.radius
 p.shift=Math.max(0,p.shift-dt);p.shiftLock=Math.max(0,p.shiftLock-dt)
 let i=p.gear-1
 if(!p.shiftLock&&!locked){
  const fraction=road*c.ratios[i]/c.red
  const next=i+1<c.ratios.length&&fraction>(p.drift>.25?.73:.91)?i+1:
    i>0&&road*c.ratios[i-1]/c.red<(p.drift>.1?.55:.76)?i-1:i
  if(next!==i){
   i=next;p.gear=i+1;p.shift=c.shift;p.shiftLock=.32
  }
 }
 const ratio=c.ratios[i]
 const driven=Math.abs(p.rearSpeed)*radToRPM/c.radius
 const clutch=c.idle+p.throttle*(locked?.59:.225)*c.red
 const rpm=clamp(locked?clutch:Math.max(driven*ratio,clutch),c.idle,c.red)
 p.rpm=approach(p.rpm,rpm,locked?7:19,dt)
 const t=Math.min(6.999,p.rpm/c.red*7),k=Math.floor(t)
 const torque=c.torque[k]+(c.torque[k+1]-c.torque[k])*(t-k)
 const power=(1-curve(rpm/c.red,.976,1))*(1-curve(p.shift/c.shift,.05,.74))
 return torque*p.throttle*power*ratio*.92/(c.radius*c.mass)*(p.boost?1.75:1)
}
// A normalized contact curve peaks at finite slip and falls toward sliding
// friction. Both components draw from one friction budget per axle.
function tire(s){
 return Math.tanh(1.33*s)*(1-.175*curve(s,1.35,4.6))
}
function rearTire(p,c,dt,u,v,load,drive,braking,locked){
 const ref=Math.max(4.7,Math.abs(u))
 const lateral=-v/ref*8.6
 let rim=p.rearSpeed,fx=0,fy=0
 // Wheel inertia reflected at the tread. Integrate in small substeps so the
 // steep part of the slip curve stays stable even at walking pace.
 const n=Math.ceil(dt*480),h=dt/n,invMass=c===moto?14:18
 const slipLimit=.094+.69*p.drift
 for(let i=0;i<n;i++){
  if(locked)rim=0
  else if(braking)rim=u*(1-.115*p.pressure)
  const sx=(rim-u)/ref*12,mag=Math.hypot(sx,lateral)
  const force=mag>1e-7?load*tire(mag)/mag:0
  const x=force*sx
  fx+=x;fy+=force*lateral
  if(locked||braking)continue
  // Traction control can trim positive torque, never add it.
  const allowed=Math.max(0,(u+ref*slipLimit-rim)/(h*invMass)+x)
  const torque=drive>0?Math.min(drive,allowed):drive
  rim+=h*invMass*(torque-x)
 }
 p.rearSpeed=rim;p.spin=(rim-u)/ref
 return [fx/n,fy/n]
}
export function wheels(p,dt,gas,turn,handbrake,off,pull=false){
 const bike=p.type===1,c=chassis(p),a=Math.abs(p.speed)
 const lf=c.front,lr=c.rear,L=lf+lr
 let v=p.side,u=Math.sign(p.speed)*Math.sqrt(Math.max(0,a*a-v*v))
 // -2 is an explicit service brake. After a stop, releasing the key
 // arms reverse. This also prevents creeping while opposing keys are held.
 if(gas>=0)p.brakeHold=false
 else if(gas===-2||u>.15)p.brakeHold=true
 const braking=!!(p.brakeHold||gas>0&&u<-.15||bike&&handbrake)
 // The service brake always takes priority over a locked rear axle.
 const locked=handbrake&&!bike&&!braking
 p.brake=braking||locked?1:0
 p.throttle=approach(p.throttle,gas>0&&!braking?gas:0,gas>0?13:26,dt)
 // A direction change unloads the rack quickly. Short high-speed taps still
 // give fine adjustment, and control authority eases in past centre.
 const fast=curve(a,14,48),reversing=turn*p.steer<0
 p.steerTime=!turn||reversing?0:p.steerTime+dt
 // A short motorway tap makes a lane correction. Sustained input and
 // countersteering unlock the full rack, even at high speed.
 const tap=bike||reversing||p.drift>.12?1:1-.33*fast*(1-curve(p.steerTime,.025,.145))
 const response=reversing?65:!turn?29:bike?16:29-10*fast
 p.steer=approach(p.steer,turn*tap,response,dt)
 const pedal=handbrake&&bike?1:Math.min(1,Math.abs(gas)||1)
 if(bike){
  // Spring-damped pitch about the rear contact patch. The rider eases
  // off as the bars turn, traction drops, or the rear wheel overspeeds.
  const balance=curve(u,2.8,8)*(1-curve(u,26,45))*(1-.66*Math.abs(p.steer))
  const aim=pull&&!braking&&!off?balance*p.throttle*(.72+.08*curve(p.ax,1,9)):0
  const k=braking?84:aim<p.wheelie?46:25
  p.wheelieRate+=((aim-p.wheelie)*k-1.68*Math.sqrt(k)*p.wheelieRate)*dt
  p.wheelie=clamp(p.wheelie+p.wheelieRate*dt,0,.86)
  if(!p.wheelie)p.wheelieRate=0
 }
 p.pressure=braking?approach(p.pressure,pedal,90,dt):approach(p.pressure,0,26,dt)
 p.grip=approach(p.grip,off?.72:1,8,dt)
 // Modest speed-dependent downforce, independent of engine boost.
 const aero=bike?0:.5*1.225*(c===gt?.52:c===atlas?.16:.26)*a*a/c.mass
 const grip=(g+aero)*c.mu*p.grip
 const frontLoad=clamp(lr/L-p.ax*c.height/(g*L),.16,.84)
 // A lateral load shift slightly reduces the axle's total grip. The outer
 // tire gains less than the inner tire loses as the suspension takes a set.
 const transfer=bike?0:clamp(2*c.height*Math.abs(p.ay)/(1.62*g),0,.94)
 // Peak longitudinal friction is higher than lateral grip on dry pavement.
 // Blend by pressure so a light squeeze still gives fine speed control.
 const longitudinal=braking&&!off&&!bike?1+.125*p.pressure:1
 const fMax=grip*frontLoad*(1-.065*transfer**2)
 const rMax=grip*longitudinal*(1-frontLoad)*(1-.048*transfer**2)
 // Handbrake cuts the clutch. Power can sustain a slide after release, with
 // progressively more rear slip available as the tires break traction.
 const active=!bike&&u>5&&!braking&&((locked&&turn)||(p.drift>.18&&gas>0&&turn)||
   (p.car===1&&gas>0&&Math.abs(p.steer)>.94&&a>11&&a<34))
 p.drift=approach(p.drift,active?1:0,active?12:gas===0?4:3,dt)
 // Reserve lateral grip in sustained corners. Ease torque as the requested
 // curvature consumes the tire budget. Release the trim for a powerslide.
 const demand=curve(Math.abs(p.steer),.28,1)*curve(a,8,21)
 const used=curve(Math.abs(p.ay)/grip,.23,.93)
 const corner=(.38*demand+.62*used)*(1-p.drift)
 const engine=transmission(p,c,dt,locked)*(1-.68*corner)
 const engineBrake=(.35+.94*p.rpm/c.red)*Math.tanh(u/4)
 const reverse=-4.05*pedal*(1-curve(-u,7,10))
 const torque=gas<0?reverse:engine-engineBrake*(1-p.throttle+corner*.62)
 const [rx,ry]=rearTire(p,c,dt,u,v-lr*p.rate,rMax,torque,braking,locked)
 // Reduce brake pressure at the front contact patch during a turn to
 // retain steering. Keep full straight-line braking and the stop latch.
 const trail=Math.max(Math.abs(p.steer),used*.7)*curve(a,3,12)
 const fx=braking?-Math.sign(u)*(.99-.14*trail)*fMax*longitudinal*p.pressure:0
 const frontGrip=Math.sqrt(Math.max(0,fMax*fMax-(fx/longitudinal)**2))
 const frontAxis=Math.atan2(v+lf*p.rate,Math.max(3,u))
 // Limit the handwheel with speed. Blend in countersteer continuously as
 // sideslip grows. The assist acts only through the front tire contact.
 const lowAngle=bike?.54:p.car===1?.685:.645
 const rack=p.steer*(lowAngle/(1+(a/(bike?9.1:10.45))**1.93)+.016)
 const travel=curve(u,4.5,10)
 const blend=travel*Math.max(curve(Math.abs(p.slip),.075,.225)*curve(u,7,12),p.drift)
 const yawTarget=p.steer*grip*.94/Math.max(10,a)
 const error=yawTarget-p.rate
 // Lead the entry to an S-bend with front tire force. No direct yaw impulse.
 let steer=rack+travel*(1-p.drift)*clamp(error*(p.rate*turn<0?.27:.17),-.21,.21)
 // Past peak slip more steering only scrubs speed. Keep the tire near
 // the peak when the driver rapidly changes direction.
 const nearPeak=clamp(steer,frontAxis-.18,frontAxis+.18)
 steer+=(nearPeak-steer)*travel*(1-blend)
 if(blend>0){
  const driftDemand=p.steer*p.drift*p.throttle*clamp(.325+.019*a,.25,.72)
  const pathRate=((ry*L/lf)*Math.cos(p.slip)+rx*Math.sin(p.slip))/Math.max(a,7)
  const transition=p.slip*turn<0&&p.throttle>.35
  const wantedRate=clamp(pathRate+(driftDemand-p.slip)*(transition?3.25:2.7),-1.54,1.54)
  const moment=c.inertia*(8.1*(wantedRate-p.rate)+.46*p.rate)
  const target=((ry*lr+moment)/lf-fx*Math.sin(p.wheel))/Math.cos(p.wheel)
  const delta=.088*Math.atanh(clamp(target/Math.max(.1,frontGrip),-.975,.975))
  const opposite=clamp(frontAxis+delta,-.77,.77)
  steer+=(opposite-steer)*blend
 }
 p.wheel=approach(p.wheel,clamp(steer,-.78,.78),p.wheel*steer<0?88:59,dt)
 const alpha=(p.wheel-frontAxis)*8.6
 const fy=frontGrip*tire(Math.abs(alpha))*Math.sign(alpha)
 const wheelContact=1-.94*curve(p.wheelie,.025,.42)
 const frontSide=(fy*Math.cos(p.wheel)+fx*Math.sin(p.wheel))*wheelContact
 // Under nitro a limited front drive assist uses the available tire
 // budget. Steering, unloading the front wheel or braking cuts assistance.
 const reserve=Math.sqrt(Math.max(0,frontGrip**2-fy**2))
 const assist=p.boost&&!braking&&!locked&&!off?Math.min(3.35,reserve)*p.throttle*wheelContact*(1-curve(a,59,86)):0
 const ax=assist+fx*Math.cos(p.wheel)-travel*fy*Math.sin(p.wheel)+rx-g*Math.sin(p.pitch)
 const ay=travel*(frontSide+ry)+(1-travel)*u*u*Math.tan(p.wheel)/L
 const moment=(frontSide*lf-ry*lr)/c.inertia
 const dynamic=clamp(p.rate+dt*(moment-.46*p.rate),-1.92,1.92)
 const low=wheelContact*u*Math.tan(p.wheel)/L
 p.rate=low+(dynamic-low)*travel
 const theta=p.rate*dt,co=Math.cos(theta),si=Math.sin(theta)
 const uf=u+ax*dt,vf=v+ay*dt
 const old=u
 u=uf*co+vf*si;v=vf*co-uf*si
 if((braking||locked)&&old*u<=0)u=0
 // At walking speed use rolling geometry. Turning the steering wheel at
 // rest must never propel the car or defeat a change of direction.
 if(travel<1){
  const rolling=a+Math.sign(old||u)*ax*dt
  const beta=Math.atan(lr*Math.tan(p.wheel)/L)
  const crawl=Math.sign(u)*Math.max(0,rolling)
  const kinU=crawl*Math.cos(beta),kinV=crawl*Math.sin(beta)
  u=kinU+(u-kinU)*travel;v=kinV+(v-kinV)*travel
 }
 const drag=c.roll*g+.5*1.225*c.cda*a*a/c.mass+(off?.0023*a*a+.52:0)
 const length=Math.hypot(u,v)
 const speed=Math.max(0,length-drag*dt)
 const scale=length>0?speed/length:0
 u*=scale;v*=scale
 if((braking||locked||gas===0)&&speed<.18){u=v=p.rearSpeed=p.rate=0}
 // Cap extreme side angles for keyboard recovery while conserving speed.
 p.speed=Math.sign(u||1)*Math.hypot(u,v)
 p.side=clamp(v,-.91*Math.abs(p.speed),.91*Math.abs(p.speed))
 p.slip=-Math.asin(p.side/Math.max(Math.abs(p.speed),3))
 p.yaw+=theta
 p.frontSpeed=p.wheelie>.04?p.frontSpeed*Math.exp(-dt*.34):u*(1-.115*p.pressure)
 p.ax=approach(p.ax,clamp(ax,-14,11),9.2,dt)
 p.ay=approach(p.ay,ay,11,dt)
 const flex=c===atlas?1.27:c===azur?.93:1
 const lean=bike?Math.atan(p.ay/g)*.97:-p.ay*.0075*flex
 p.rollV+=dt*(134/flex*(lean-p.lean)-15*p.rollV)
 p.lean+=p.rollV*dt
 p.pitchV+=dt*(132/flex*(p.ax*(bike?.005:.0046)*flex-p.heave)-15*p.pitchV)
 p.heave+=p.pitchV*dt
 // Vertical spring motion is driven by the ground under the car, so
 // crossing the same shoulder at different speeds excites it differently.
 const surface=off?.016*(Math.sin(.93*p.x+.41*p.z)+Math.sin(1.6*p.z-.38*p.x)):0
 p.suspensionV+=dt*(235*(surface-p.roadLift)-18*p.suspensionV)
 p.roadLift+=dt*p.suspensionV
 p.scrub=curve(Math.hypot(p.side-lr*p.rate,p.rearSpeed-u),1.8,8.7)*curve(a,2,9)
 p.slide=!bike&&u>5&&Math.abs(p.slip)>.137?Math.sign(p.slip):0
 const heading=p.yaw-(p.speed<0?-p.slip:p.slip)
 return {x:p.x-Math.sin(heading)*p.speed*dt,z:p.z-Math.cos(heading)*p.speed*dt}
}

export function syncRoadSpeed(p,dt=1){
 const c=chassis(p)
 p.rearSpeed=p.frontSpeed=p.speed
 const rpm=Math.abs(p.speed)*radToRPM/c.radius
 p.gear=1
 while(p.gear<c.ratios.length&&rpm*c.ratios[p.gear-1]>c.red*.88)p.gear++
 p.rpm=approach(p.rpm,clamp(rpm*c.ratios[p.gear-1],c.idle,c.red),12,dt)
}
