// Road vehicle dynamics: a planar two-axle (bicycle) model with tyre forces.
// SI units, forces per unit mass. Body frame: u forward, v and yaw rate to the
// driver's left. Positive yaw, steering and lateral speed point left.
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const approach=(x,y,k,t)=>x+(y-x)*(1-Math.exp(-k*t))
const toward=(x,y,step)=>x<y?Math.min(y,x+step):Math.max(y,x-step)
const curve=(x,l,h)=>{let t=clamp((x-l)/(h-l),0,1);return t*t*(3-2*t)}
const g=9.81,radToRPM=30/Math.PI

// inertia is the squared yaw radius of gyration. lock is the road-wheel angle
// at full lock. downforce is 0.5*rho*Cl*A per kg. rearGrip shapes balance.
const gt={mass:1480,radius:.365,front:1.32,rear:1.4,height:.51,inertia:1.91,mu:1.19,
 ratios:[12.6,8.7,6.52,5.13,4.15,3.47,2.93],torque:[335,420,553,620,627,596,530,440],
 idle:890,red:7550,shift:.145,cda:.68,roll:.014,lock:.6,downforce:.52,rearGrip:1.02,steerRate:1,
 flex:1,along:1.19}
const azur={...gt,mass:1270,front:1.23,rear:1.34,inertia:1.58,mu:1.105,radius:.337,
 ratios:[12.45,8.65,6.17,4.57,3.78,3.14],torque:[218,272,375,423,480,460,415,332],red:8120,shift:.18,
 lock:.68,downforce:.26,rearGrip:.97,steerRate:1.12,flex:.93}
const atlas={...gt,mass:1770,front:1.39,rear:1.49,inertia:2.35,height:.565,mu:1.115,cda:.825,
 ratios:[11.4,7.52,5.51,4.33,3.63,2.92],torque:[477,535,660,703,712,648,561,421],red:6750,shift:.218,
 lock:.58,downforce:.16,rearGrip:1,steerRate:.88,flex:1.27,along:1.34}
const taxi={...gt,mass:1050,radius:.31,front:1.15,rear:1.3,height:.55,inertia:1.45,mu:1.08,cda:.68,
 ratios:[13.2,8.3,5.8,4.35,3.45],torque:[112,139,162,177,184,177,163,139],idle:850,red:6500,shift:.24,
 lock:.66,downforce:0,rearGrip:1.04,steerRate:1.08,flex:1.25,along:.98}
const police={...gt,mass:1560,radius:.355,front:1.38,rear:1.44,height:.53,inertia:2.08,mu:1.17,cda:.72,
 ratios:[11.9,8.1,6,4.7,3.85,3.1],torque:[322,405,485,540,546,515,462,390],red:6900,shift:.17,
 lock:.6,downforce:.24,rearGrip:1.03,steerRate:1,flex:1,along:1.3}
const rover={...gt,mass:2150,radius:.44,front:1.4,rear:1.44,height:.68,inertia:2.7,mu:1.1,cda:1.02,
 ratios:[13.1,8.4,6.1,4.7,3.8,3.05],torque:[420,500,585,605,595,545,480,400],idle:780,red:5600,shift:.25,
 lock:.57,downforce:0,rearGrip:1.03,steerRate:.82,flex:1.4,along:1.3,offGrip:.94,offDrag:.25}
const d1={...gt,mass:1240,radius:.368,front:1.25,rear:1.31,inertia:1.5,mu:1.14,
 ratios:[12.6,8.9,6.6,5.2,4.25,3.55,3.05],torque:[292,385,478,545,600,604,566,462],red:8400,shift:.12,
 lock:.74,downforce:.4,rearGrip:.95,steerRate:1.18,flex:.82,along:1.17}
const moto={mass:274,radius:.326,front:.78,rear:.73,height:.55,inertia:.64,mu:1.28,
 ratios:[14.6,11.28,9.18,7.71,6.72,5.95],torque:[52,67,78,91,103,110,103,90],
 idle:1260,red:12600,shift:.092,cda:.41,roll:.016,lock:.5,downforce:0,rearGrip:1,steerRate:1.1}
// v2. Real-world figures: mass, wheelbase split, drag area, gearing.
// A single-seater: slicks (mu 1.7), ~2.8 m2 of downforce coefficient-area.
const formula={...gt,mass:798,radius:.33,front:1.6,rear:1.98,height:.3,inertia:1.55,mu:1.7,
 ratios:[14.3,11,9,7.5,6.3,5.4,4.75,4.2],torque:[380,470,560,620,660,680,660,600],idle:3800,red:12000,shift:.05,
 cda:1.15,lock:.4,downforce:2.8,rearGrip:1,steerRate:1.25,flex:.45,along:2.8}
const hyper={...gt,mass:1520,radius:.36,front:1.27,rear:1.43,height:.45,inertia:1.75,mu:1.3,
 ratios:[11.2,7.9,6.1,4.95,4.05,3.4,2.85],torque:[700,860,1000,1100,1100,1050,980,900],red:8500,shift:.09,
 cda:.72,lock:.58,downforce:.95,rearGrip:1.08,steerRate:1.05,flex:.8,along:2.25}
const hatch={...gt,mass:1240,radius:.315,front:1.05,rear:1.5,height:.55,inertia:1.55,mu:1.1,
 ratios:[13.6,8.8,6.3,4.9,4,3.35],torque:[220,280,320,320,315,300,280,240],idle:850,red:6800,shift:.16,
 cda:.9,lock:.64,downforce:.05,rearGrip:1.08,steerRate:1.12,flex:1.1,along:2.05}
const pickup={...gt,mass:2050,radius:.4,front:1.6,rear:1.5,height:.75,inertia:2.9,mu:1.02,
 ratios:[14,8.9,6.3,4.8,3.9,3.2],torque:[330,400,450,450,440,410,370,320],idle:750,red:4800,shift:.24,
 cda:1.3,lock:.56,downforce:0,rearGrip:.96,steerRate:.85,flex:1.55,along:2.65,offGrip:.9,offDrag:.3}
const van={...gt,mass:2300,radius:.36,front:1.7,rear:1.6,height:.9,inertia:3.2,mu:.98,
 ratios:[14.5,9,6.3,4.8,3.8,3.1],torque:[300,360,400,400,390,370,340,300],idle:750,red:4600,shift:.25,
 cda:1.3,lock:.56,downforce:0,rearGrip:1.02,steerRate:.8,flex:1.6,along:2.7}
// Commercial vehicles: inertia is the squared yaw radius of gyration.
const bus={...gt,mass:11500,radius:.52,front:2.9,rear:3,height:1.2,inertia:10,mu:.85,
 ratios:[16,10.5,7.6,5.9,4.9,4.2],torque:[560,700,800,850,850,820,760,650],idle:600,red:2400,shift:.35,
 cda:6.5,lock:.62,downforce:0,rearGrip:1.05,steerRate:.7,flex:2,along:6,heavy:true}
const lorry={...gt,mass:18000,radius:.52,front:2.2,rear:6,height:1.5,inertia:18,mu:.8,
 ratios:[9,7.6,6.4,5.4,4.6,3.9,3.3,2.8,2.4,2.05,1.75,1.5],torque:[1000,1300,1500,1600,1600,1550,1450,1250],idle:600,red:2100,shift:.3,
 cda:9,lock:.6,downforce:0,rearGrip:1.05,steerRate:.65,flex:2,along:7.5,heavy:true}
// Indexed by p.car, in the order of the garage.
const sedan={...police,mass:1520,steerRate:1.1,flex:.89}
const wagon={...gt,mass:1820,mu:1.22,rearGrip:1.085,inertia:2.15,along:1.42}
const muscle={...atlas,mass:1830,inertia:2.35,flex:1.17,steerRate:.98,torque:atlas.torque.map(n=>n*1.034)}
const compact={...azur,mass:1210,inertia:1.53,flex:.84,steerRate:1.17}
const cars=[gt,azur,atlas,sedan,wagon,muscle,d1,formula,hyper,compact,pickup,van,bus,lorry]
// The garage setup: grip tyres and wing, or a looser rear with more lock.
const setups={
 grip:c=>({...c,mu:c.mu*1.06,rearGrip:c.rearGrip*1.05,downforce:c.downforce+.14,lock:c.lock*.96}),
 drift:c=>({...c,rearGrip:c.rearGrip*.94,lock:Math.min(.8,c.lock*1.12),steerRate:c.steerRate*1.08})
}
const built=new Map()
function chassis(p){
 if(p.type===1)return moto
 const base=cars[p.car||0],change=setups[p.setup]
 if(!change)return base
 const key=p.setup+(p.car||0)
 if(!built.has(key))built.set(key,change(base))
 return built.get(key)
}
// Half the collision length, for walls.
export const halfLength=p=>chassis(p).along
// Weight in kg and squared yaw radius of gyration, for collisions.
export const massOf=p=>chassis(p).mass
export const inertiaOf=p=>chassis(p).inertia

export function neutral(p){
 Object.assign(p,{ax:0,ay:0,rollV:0,pitchV:0,wheel:0,lever:.42,steer:0,slip:0,side:0,rate:0,lean:0,heave:0,brake:0,brakeHold:false,kick:0,overload:0,spinning:false,burnout:false,driftActive:false,handsOff:0,
  slide:0,drift:0,driftSide:0,combo:0,points:0,grace:0,chain:0,throttle:p.type===2?.42:0,rollRate:0,pitchRate:0,flightPath:0,frame:null,climb:0,returning:false,
  rudder:0,descendingTurn:false,gearDown:false,grounded:false,crashed:false,warning:"",runwayStart:"",
  lift:0,vy:0,air:false,nose:0,stun:0,damage:0,ground:null,onKerb:0,
  wheelie:0,wheelieRate:0,pressure:0,beta:0,roadLift:0,suspensionV:0,betaRate:0,
  gear:1,manual:false,shift:0,shiftLock:0,rpm:chassis(p).idle,redline:chassis(p).red,
  rearSpeed:0,frontSpeed:0,spin:0,scrub:0,grip:1,loadG:1,alpha:0,stall:false,recovery:false,brakeAir:0,speedBrake:false,override:false,noseRate:0,alphaRate:0,slipYaw:0,slipYawRate:0,bodyFrame:null,engineLoss:0,flightSeconds:0,noseAngle:0,energyRate:0,boost:false})
}

// Sequential shifts share the automatic transmission's ratios and clutch.
export function shiftGear(p,direction){
 if(!p.manual||p.type!==0||p.shift>0||p.speed<-.3)return false
 const c=chassis(p),next=p.gear+Math.sign(direction)
 if(next<1||next>c.ratios.length)return false
 if(direction<0&&Math.abs(p.speed)*radToRPM*c.ratios[next-1]/c.radius>c.red)return false
 p.gear=next;p.shift=c.shift;p.shiftLock=.32
 return true
}
// Automatic box with gear hysteresis and a short torque interruption.
// The tachometer, audio and drive torque use the same crankshaft speed.
function transmission(p,c,dt,locked){
 const road=Math.abs(p.speed)*radToRPM/c.radius
 p.shift=Math.max(0,p.shift-dt);p.shiftLock=Math.max(0,p.shiftLock-dt)
 let i=p.gear-1
 if(!p.manual&&!p.shiftLock&&!locked){
  const fraction=road*c.ratios[i]/c.red
  // Hold a lower gear while sliding so the throttle can still steer the car.
  const next=i+1<c.ratios.length&&fraction>(p.drift>.25?.8:.91)?i+1:
    i>0&&road*c.ratios[i-1]/c.red<(p.drift>.1?.62:.74)?i-1:i
  if(next!==i){i=next;p.gear=i+1;p.shift=c.shift;p.shiftLock=.32}
 }
 const ratio=c.ratios[i]
 const driven=Math.abs(p.rearSpeed)*radToRPM/c.radius
 const clutch=c.idle+p.throttle*(locked?.59:.225)*c.red
 const rpm=clamp(locked?clutch:Math.max(driven*ratio,clutch),c.idle,c.red)
 p.rpm=approach(p.rpm,rpm,locked?7:19,dt)
 const t=Math.min(6.999,p.rpm/c.red*7),k=Math.floor(t)
 const torque=c.torque[k]+(c.torque[k+1]-c.torque[k])*(t-k)
 const power=(1-curve(rpm/c.red,.976,1))*(1-.55*curve(p.shift/c.shift,.05,.74))
 return torque*p.throttle*power*ratio*.92/(c.radius*c.mass)*(p.boost?1.6:1)
}

// Normalised tyre curve (Pacejka shape, B=2.33 C=1.35): peaks at x=1 with 1.0
// and falls to 0.85 of peak when sliding, so a slide is catchable.
const tyre=x=>Math.sin(1.35*Math.atan(2.33*x))
const frontPeak=.12,rearPeak=.11,longPeak=.12

export function wheels(p,dt,gas,turn,handbrake,off,pull=false){
 const bike=p.type===1,c=chassis(p),lf=c.front,lr=c.rear,L=lf+lr
 // Realistic driving: less grip than the tyres really have is never added,
 // and the car is left to the driver far more.
 const real=!bike&&!!p.real
 const a0=Math.abs(p.speed)
 let v=p.side,u=Math.sign(p.speed)*Math.sqrt(Math.max(0,a0*a0-v*v)),r=p.rate

 // -2 is an explicit service brake while the throttle is also held. After a
 // stop, releasing the key arms reverse, so holding brake never creeps back.
 if(gas>=0)p.brakeHold=false
 else if(gas===-2||u>.15)p.brakeHold=true
 const braking=!!(p.brakeHold||gas>0&&u<-.15||bike&&handbrake)
 const locked=handbrake&&!bike&&!braking
 p.brake=braking||locked?1:0
 const pedal=handbrake&&bike?1:Math.min(1,Math.abs(gas)||1)
 p.pressure=braking?approach(p.pressure,pedal,60,dt):approach(p.pressure,0,22,dt)
 p.throttle=approach(p.throttle,gas>0&&!braking?gas:0,gas>0?bike?11:7:18,dt)
 p.grip=approach(p.grip,(off?c.offGrip||.72:1)*(p.wet?.8:1),8,dt)

 // Steering input: a rate-limited rack. Keyboard taps give small corrections,
 // holding the key reaches full lock in about 0.2 s, and the rack returns to
 // centre a little faster than it leaves it.
 const fast=curve(a0,12,45)
 // Countersteering stays quick until the car stops rotating the other way.
 const reversing=turn*p.steer<0||turn*p.rate<-.05
 const agile=!bike&&!c.heavy
 const rate=(reversing?(agile?19:15):!turn?8:((agile?4.4:3.6)+4.4*Math.abs(p.steer))*(1-.48*fast))*c.steerRate
 p.steer=toward(p.steer,turn,rate*dt)

 if(bike){
  // Spring-damped pitch about the rear contact patch. The rider eases off as
  // the bars turn, traction drops, or the rear wheel overspeeds.
  const balance=curve(u,2.8,8)*(1-curve(u,26,45))*(1-.66*Math.abs(p.steer))
  const aim=pull&&!braking&&!off?balance*p.throttle*(.72+.08*curve(p.ax,1,9)):0
  const k=braking?84:aim<p.wheelie?46:25
  p.wheelieRate+=((aim-p.wheelie)*k-1.68*Math.sqrt(k)*p.wheelieRate)*dt
  p.wheelie=clamp(p.wheelie+p.wheelieRate*dt,0,.86)
  if(!p.wheelie)p.wheelieRate=0
 }
 const frontContact=1-.94*curve(p.wheelie,.025,.42)

 // Slip angle: where the car is travelling relative to where it points.
 // Measured at the rear axle, which stays near zero in a clean low-speed turn
 // even though the body itself crabs geometrically.
 const beta=Math.atan2(v-lr*r,Math.max(Math.abs(u),2))*Math.sign(u||1)*curve(Math.abs(u),2,5)
 p.betaRate=approach(p.betaRate,(beta-(p.beta||0))/dt,30,dt);p.beta=beta

 // High torque can break traction at full lock. Grip setups stay planted.
 if(gas===0&&Math.abs(p.steer)>.45)p.kick=.55
 else p.kick=Math.max(0,(p.kick||0)-dt)
 const powerSlide=(p.kick>0&&(p.setup==='drift'))&&
  p.throttle>.92&&Math.abs(p.steer)>.86&&u>8&&u<29&&turn*p.steer>0
 // Sustained wheelspin or a locked rear axle consumes the recovery margin.
 // Countersteer or lift before the rear breaks away to restore grip.
 const angle=Math.atan2(Math.abs(v),Math.max(.001,u))
 const into=Math.max(0,-Math.sign(v-lr*r)*p.steer)
 const stress=real&&a0>8&&u>0&&p.drift>.45?
  curve(into,.52,.96)*(locked?2.65*curve(angle,.12,.37):
   curve(p.throttle,.82,.99)*curve(angle,.23,.43)*curve(Math.abs(p.spin),.08,.35)):0
 p.overload=clamp(p.overload+dt*(stress>0?stress*(p.wet?1.25:1): -2.5),0,2)
 if(real&&angle>.88&&a0>6&&(p.overload>.28||p.spinning))p.spinning=true
 if(a0<3.5||angle<.18)p.spinning=false
 const loss=p.spinning?1:curve(p.overload,.88,1.65)
 const help=1-loss
 // The latch survives a quick
 // steering transition, but a decaying assist cannot restart a slide.
 p.handsOff=turn?0:p.handsOff+dt
 const active=!p.spinning&&!bike&&!c.heavy&&u>(p.driftActive?4.8:6)&&!braking&&(
   (locked&&turn!==0)||powerSlide||(p.driftActive&&p.drift>0&&gas>0&&p.handsOff<.18))
 p.driftActive=active
 p.drift=approach(p.drift,active?1:0,active?8:gas>0?5.4:6.5,dt)
 if(Math.abs(beta)>.06)p.driftSide=-Math.sign(beta)
 else if(turn)p.driftSide=Math.sign(turn)

 // Road-wheel angle. Full input asks for roughly the limit of front grip at
 // the current speed rather than a fixed angle, so a held key turns as hard
 // as the tyres allow without ploughing into understeer.
 // Arcade cornering: the tyres hold more sideways than a road car's, most of
 // all at town speeds, so a street corner takes about a second and a half.
 // It tapers off with speed and never lengthens a braking distance.
 const town=1-curve(a0,14,42)
 const held=real?1.06+.21*town:1.26+.48*town
 const corner=bike?1:held+(1-held)*p.drift
 const aMax=g*c.mu*p.grip*corner
 const limit=Math.atan(L*aMax/Math.max(1,u*u))+frontPeak*.7
 // Progressive response: partial input gives fine corrections at speed, and
 // the full angle is still there when the key is held.
 const shaped=Math.sign(p.steer)*Math.abs(p.steer)**(1+.1*fast)
 // A drift build has an angle kit: the extra lock (up to ~58 degrees) is
 // countersteer range for the caster, not more steer into the turn.
 const lock=bike?c.lock:c.lock+(1.01-c.lock)*p.drift+(p.upgrades?.lock?.17:0)
 let wheel=shaped*Math.min(c.lock,limit)
 // Caster self-alignment: when the rear steps out the wheels follow the
 // direction of travel, which is the countersteer a real car gives you.
 if(!bike&&u>3){
  // Align with the front axle's direction of travel, not the body's.
  const front=Math.atan2(v+lf*r,Math.abs(u))
  const caster=help*(.8+.38*p.drift)*curve(Math.abs(beta),.05,.15)
  wheel+=caster*front
 }
 wheel=clamp(wheel,-lock,lock)
 p.wheel=approach(p.wheel,wheel,agile&&reversing?44:32,dt)

 // Drive and engine braking at the rear wheel.
 let engine=transmission(p,c,dt,locked)*(1+.095*(p.upgrades?.stage||0))
 // Light stability control: trims power when the car slides unintentionally.
 if(!bike&&u>0)engine*=1-(real?.75:.85)*curve(Math.abs(beta),.05,.15)*(1-p.drift)
 const engineBrake=(.35+.94*p.rpm/c.red)*Math.tanh(u/4)
 const reverse=-4.05*pedal*(1-curve(-u,7,10))
 const drive=gas<0?reverse:engine-engineBrake*(1-p.throttle)
 // Nitro pushes directly, fading at top speed, on top of the extra torque.
 const nitro=p.boost&&!braking&&!locked&&!off?2.6*p.throttle*(1-curve(a0,55,84)):0

 // Normal loads per unit mass, with longitudinal and lateral load transfer.
 const aero=bike?0:c.downforce*a0*a0/c.mass
 const transfer=bike?0:clamp(2*c.height*Math.abs(p.ay)/(1.62*g),0,.94)
 const shift=clamp(p.ax*c.height/L,-g*.35,g*.35)
 const nf=Math.max(0,g*lr/L-shift+aero*.45)
 const nr=Math.max(0,g*lf/L+shift+aero*.55)
 const longitudinal=braking&&!off?1+(bike?.07:.125)*p.pressure:1
 const muF=c.mu*p.grip*(1-.065*transfer*transfer)
 // Drift tyres: the rear lets go more readily while sliding so throttle keeps
 // the car sideways instead of hooking up.
 const muR=c.mu*p.grip*c.rearGrip*(p.upgrades?.diff?1-.09*Math.abs(p.steer):1)*(1-.048*transfer*transfer)*(1-.13*p.drift-.16*loss)
 const fMax=muF*nf,rMax=muR*nr*longitudinal

 // Rear slip and yaw feedback. Countersteering relaxes the angle request
 // immediately. At high speed a smaller angle gives more room to recover.
 const steerInto=p.steer*p.driftSide
 const control=curve(a0,16,38)
 const loose=p.setup==='drift'
 const target=(loose?.31:.29)+(loose?.28:.25)*steerInto
 const desired=-p.driftSide*target*(1-.39*control)*p.throttle
 const assist=bike?0:help*p.drift*clamp(18*(beta-desired)+2.55*p.betaRate,-6,6)
 const maxYaw=(loose?1.36:1.26)*Math.max(1,c.mu/1.3)*(1-.53*control)
 // Integrate the chassis in substeps so stiff tyre forces stay stable.
 const n=Math.ceil(dt*600),h=dt/n,inv=bike?14:18
 const slipLimit=.06-.032*Math.abs(p.steer)*(1-p.drift)+(loose?.59:.46)*p.drift
 // Reversing follows the wheels like a parking manoeuvre up to ~25 km/h.
 const travel=p.spinning?1:u<0?curve(-u,7,12):curve(Math.abs(u),1.2,3.5)
 const stability=(u<0?0:real?3.4:4.2)*(1-p.drift)*curve(Math.abs(u),4,9)
 let rim=p.rearSpeed,sumX=0,sumY=0,frontLat=0
 // Invert the tyre curve up to its peak. A light pedal should request
 // proportionally light force, even at the driven axle.
 const brakeSlip=braking?longPeak*Math.tan(Math.asin(.99*p.pressure)/1.35)/2.33:0
 const cs=Math.cos(p.wheel),sn=Math.sin(p.wheel)
 for(let i=0;i<n;i++){
  // Front axle: free rolling, braked through ABS, steered by the wheel.
  const vf=v+lf*r
  const wl=u*cs+vf*sn,wt=-u*sn+vf*cs
  const alphaF=Math.atan2(wt,Math.max(Math.abs(wl),.5))
  // Leave lateral grip for the actual contact angle while trail braking.
  const reserve=braking?.16*curve(Math.abs(alphaF),.01,frontPeak):0
  const fx=braking?-Math.sign(wl)*(.98-reserve)*fMax*longitudinal*p.pressure:0
  const latCap=Math.sqrt(Math.max(0,fMax*fMax-(fx/longitudinal)**2))
  let fy=-latCap*corner*tyre(Math.abs(alphaF)/frontPeak)*Math.sign(alphaF)
  // Never push harder than needed to stop the contact sliding this substep.
  fy=clamp(fy,-Math.abs(wt)/(2*h),Math.abs(wt)/(2*h))*frontContact
  // Brake force stays available: braking drops a wheelie within ~0.1 s.
  const fbx=fx*cs-fy*sn,fby=fx*sn+fy*cs

  // Rear axle: combined slip from wheel spin or lock and side slip.
  const vr=v-lr*r
  const ref=Math.max(4,Math.abs(u))
  if(locked)rim=0
  else if(braking)rim=u*(1-brakeSlip)
  const sx=(rim-u)/ref/longPeak
  const sy=Math.atan2(vr,Math.max(Math.abs(u),.5))/rearPeak
  const mag=Math.hypot(sx,sy)
  const force=mag>1e-7?rMax*tyre(mag)/mag:0
  let rx=force*sx,ry=-force*sy*corner*(1+.22*(1-p.drift))
  ry=clamp(ry,-Math.abs(vr)/(2*h),Math.abs(vr)/(2*h))
  if(!locked&&!braking){
   // Traction control trims positive torque to a slip ceiling, never adds.
   const allowed=Math.max(0,(u+ref*slipLimit-rim)/(h*inv)+rx)
   const torque=drive>0?Math.min(drive,allowed):drive
   rim+=h*inv*(torque-rx)
  }

  const rough=off?c.offDrag||1:0
  const drag=(c.roll*g+.52*rough)*Math.tanh(u/.5)+(.5*1.225*c.cda/c.mass+.0023*rough)*u*Math.abs(u)
  // Tyres and drag determine speed. Limit corner assistance by the
  // available lateral grip, leaving the direction to the driver's steering.
  const spd=Math.hypot(u,v)
  let fxTotal=fbx+rx+nitro-drag-g*Math.sin(p.pitch||0)
  let fyTotal=fby+ry
  let swing=0
  if(p.drift>.01&&!bike&&spd>3){
   const rateLimit=Math.min(maxYaw,g*c.mu*p.grip*1.21/spd)
   const targetRate=rateLimit*(.46*p.driftSide+.54*p.steer)
   const path=(fyTotal*u-fxTotal*v)/(spd*spd)
   const extra=help*clamp(targetRate-path,-.66,.66)*p.drift*curve(spd,4,9)*(1-(p.stun||0))
   fxTotal-=extra*v;fyTotal+=extra*u
   swing=extra*1.8-4.5*help*p.drift*(r-clamp(r,-maxYaw,maxYaw))
  }
  // Sideslip damper (a mild ESC yaw controller): resists the body rotating
  // faster or slower than its path. Off while drifting and at walking pace.
  const pathRate=fyTotal/Math.max(Math.abs(u),3)
  // A hard knock upsets the chassis: the assists stand back while it spins.
  const damper=bike?0:stability*(pathRate-r)*(1-(p.stun||0))
  // Spin recovery: an unintended slide straightens itself unless drifting.
  const recover=bike||u<0?0:(real?1.9:5)*beta*(1-p.drift)*(1-(p.stun||0))*curve(Math.abs(beta),.1,.3)*curve(Math.abs(u),4,9)
  const yaw=(fby*lf-ry*lr)/c.inertia+assist+swing+help*(damper+recover)-(.3+loss*.44)*r
  const oldU=u
  u+=(fxTotal+r*v)*h
  v+=(fyTotal-r*u)*h
  r+=yaw*h
  if(!p.spinning&&(braking||locked)&&oldU*u<=0){u=0;rim=0}
  // At walking pace blend to rolling geometry: turning at rest never moves
  // the car, and parking manoeuvres follow the wheels exactly.
  if(travel<1){
   const kr=frontContact*u*Math.tan(p.wheel)/L
   const kv=u*lr*Math.tan(p.wheel)/L
   r=kr+(r-kr)*travel;v=kv+(v-kv)*travel
  }
  sumX+=fxTotal;sumY+=fyTotal;frontLat+=fy
 }
 p.stun=Math.max(0,(p.stun||0)-dt*1.1)
 const yawLimit=3.6+(maxYaw-3.6)*p.drift*help
 r=clamp(r,-yawLimit,yawLimit)
 const speed=Math.hypot(u,v)
 if((braking||locked||gas===0)&&speed<.18){u=v=r=rim=0}
 // Keep the full lateral velocity through a spin, even at 90 degrees.
 if(!real)v=clamp(v,-.91*speed,.91*speed)
 p.rate=r
 p.speed=Math.sign(u||1)*Math.hypot(u,v)
 if(!u&&!v)p.speed=0
 p.side=v
 p.slip=-Math.asin(clamp(p.side/Math.max(Math.abs(p.speed),3),-1,1))
 p.burnout=gas===-2&&!bike&&!c.heavy&&a0<1.2&&!off
 if(p.burnout){rim=18;p.rpm=Math.max(p.rpm,4750)}
 p.rearSpeed=rim
 p.spin=(rim-u)/Math.max(4,Math.abs(u))
 const theta=r*dt
 p.yaw+=theta
 p.frontSpeed=p.wheelie>.04?p.frontSpeed*Math.exp(-dt*.34):u*(1-.115*p.pressure)
 p.ax=approach(p.ax,clamp(sumX/n,-14,11),9.2,dt)
 p.ay=approach(p.ay,sumY/n,11,dt)

 // Sprung body. Acceleration and cornering shift the weight, and each wheel
 // stands on its own piece of ground, so kerbs and rough verges rock the car.
 const flex=c.flex||1
 const rough=off?.016*(Math.sin(.93*p.x+.41*p.z)+Math.sin(1.6*p.z-.38*p.x)):0
 // Ground under the front left, front right, rear left and rear right wheels.
 const [fl,fr,rl,rr]=p.ground||[rough,rough,rough,rough]
 const spring=(x,v,target,omega,zeta)=>{
  const next=v+dt*(omega*omega*(target-x)-2*zeta*omega*v)
  return [x+next*dt,next]
 }
 const stiff=(p.setup==='grip'?1.12:p.setup==='drift'?1.06:1)/Math.sqrt(flex)
 if(bike){
  ;[p.lean,p.rollV]=spring(p.lean,p.rollV,Math.atan(p.ay/g)*.97,11.6,.65)
 }else{
  ;[p.lean,p.rollV]=spring(p.lean,p.rollV,clamp(-p.ay*.0085*flex,-.12,.12)+(fr+rr-fl-rl)/3.2,11.2*stiff,.48)
 }
 ;[p.heave,p.pitchV]=spring(p.heave,p.pitchV,clamp(p.ax*(bike?.005:.006)*flex,-.075,.055)+(bike?0:(fl+fr-rl-rr)/2/L),10.4*stiff,.46)
 ;[p.roadLift,p.suspensionV]=spring(p.roadLift,p.suspensionV,(fl+fr+rl+rr)/4,12*stiff,p.suspensionV>0?.47:.66)
 p.roadLift=clamp(p.roadLift,-.1,.12)
 const a=Math.abs(p.speed)
 p.scrub=p.burnout?1:curve(Math.hypot(p.side-lr*p.rate,p.rearSpeed-u),1.8,8.7)*curve(a,2,9)
 p.slide=!p.spinning&&!bike&&u>5&&Math.abs(p.slip)>.137&&p.drift>.15?Math.sign(p.slip):0
 // World motion: forward is -z at zero yaw, left is -x.
 const s=Math.sin(p.yaw),co=Math.cos(p.yaw)
 return {x:p.x+(-s*u-co*v)*dt,z:p.z+(-co*u+s*v)*dt}
}

export function syncRoadSpeed(p,dt=1){
 const c=chassis(p)
 p.rearSpeed=p.frontSpeed=p.speed
 const rpm=Math.abs(p.speed)*radToRPM/c.radius
 p.gear=1
 while(p.gear<c.ratios.length&&rpm*c.ratios[p.gear-1]>c.red*.88)p.gear++
 p.rpm=approach(p.rpm,clamp(rpm*c.ratios[p.gear-1],c.idle,c.red),12,dt)
}
