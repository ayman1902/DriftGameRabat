import {syncRoadSpeed} from '../src/roadPhysics.js'
import assert from 'node:assert/strict'
import {neutral,wheels,wings,scoreSlide} from '../src/physics.js'

function drive(p,seconds,gas,turn,lock=false,hz=120){
 for(let n=0;n<Math.round(seconds*hz);n++){
  Object.assign(p,wheels(p,1/hz,gas,turn,lock,false))
  scoreSlide(p,1/hz,false)
  assert(Number.isFinite(p.x+p.z+p.speed+p.rate+p.rpm+p.side))
 }
}
function start(car){
 const p={car,type:0,speed:0,pitch:0,yaw:0,x:0,z:0}
 neutral(p);return p
}
for(let car=0;car<7;car++){
 for(const hz of [120,144,180,240])for(const turn of [-1,1]){
  const p=start(car)
  drive(p,.05,0,turn,false,hz)
  drive(p,.7,1,turn,true,hz)
  assert.equal(p.speed,0,'Steering or locking at rest moved car')
  drive(p,2,1,turn,false,hz)
  assert(p.speed>5&&turn*p.yaw>0,'Stuck after steering first')
  const q=start(car)
  drive(q,1,-1,0,false,hz)
  assert(q.speed<0)
  drive(q,4,1,turn,false,hz)
  assert(q.speed>5&&q.gear>=1,'Stuck after reversing')
 }
 const p=start(car)
 drive(p,2.6,1,0)
 drive(p,.28,1,1,true)
 assert.equal(p.rearSpeed,0)
 drive(p,1.3,1,1)
 assert(p.slip>.32&&p.wheel<0&&p.rearSpeed>p.speed*.98)
 const before=p.points
 drive(p,.09,1,0)
 assert(p.points>before,'Slide lost during steering transition')
 drive(p,1.5,1,-1)
 assert(p.slip<-.23&&p.combo>=2)
 drive(p,2.7,0,0)
 assert(p.best>0&&Math.abs(p.slip)<.03)
 const straight=start(car)
 let launch=0
 while(straight.speed<100/3.6&&launch<1200){
  drive(straight,1/120,1,0)
  launch++
 }
 // Sports cars, petit taxi, police, 4x4 and the competition car.
 const [quick,slow]=[[4,6],[4,6],[4,6],[7,11],[4,6],[5.5,8],[3.5,5.5]][car]
 assert(launch/120>quick&&launch/120<slow&&straight.gear>=2,'0-100 of car '+car+' was '+launch/120)
 console.log('Car',car,'0-100 km/h in',(launch/120).toFixed(2),'s, linked drift',p.best)
}
for(const plane of [0,1]){
 const p={type:2,plane,speed:plane?134:95,y:640,x:0,z:0,yaw:0,bank:0,pitch:0}
 neutral(p)
 let stalled=false,sank=false,lowSpeed=Infinity
 for(let i=0;i<20*120;i++){
  wings(p,1/120,-1,0,1,0)
  stalled||=p.stall;sank||=p.climb< -3
  lowSpeed=Math.min(lowSpeed,p.speed)
 }
 assert(stalled&&sank,'Idle climb never lost lift')
 for(let i=0;i<120*16;i++)wings(p,1/120,1,0,0,0)
 assert(!p.stall&&p.speed>lowSpeed+26&&Number.isFinite(p.y))
 const power=p.lever
 p.returning=true
 for(let i=0;i<120*4;i++)wings(p,1/120,-1,1,0,0)
 assert.equal(p.lever,power)
 assert(p.yaw>.1&&p.bank>.6)
 console.log('Plane',plane,'stall and recovery OK')
}

// Start each direction change from the same half-second coasting bend.
// Measure chassis rotation, not just the input value or steering wheel.
// The rack is rate-limited for keyboards, so a tap never flicks the car
// across a lane; a full reversal must still turn the chassis within 233 ms.
for(let car=0;car<7;car++){
 const timings=[]
 for(const kmh of [35,60,90,130,180]){
  for(const sign of [-1,1]){
   const p=start(car)
   p.speed=kmh/3.6;syncRoadSpeed(p)
   drive(p,.5,0,sign)
   assert(p.rate*sign>.22)
   let ticks=0
   while(p.rate*sign>0&&ticks<60){drive(p,1/120,0,-sign);ticks++}
   assert(ticks<=28,'Direction change took more than 233 ms')
   if(sign===1)timings.push(Math.round(ticks*1000/120))
   drive(p,.65,0,0)
   assert(Math.abs(p.rate)<.1,'Steering did not settle')
  }
 }
 const p=start(car)
 p.speed=100/3.6;syncRoadSpeed(p)
 drive(p,5,-2,0)
 assert(p.speed===0&&-p.z>27&&-p.z<32.5,'Unexpected stopping distance')
 console.log('Car',car,'reversal ms at 35/60/90/130/180 km/h',timings.join('/'),'stop from 100 km/h',(-p.z).toFixed(1),'m')
}

for(let car=0;car<7;car++){
 const p=start(car)
 p.speed=160/3.6;syncRoadSpeed(p)
 drive(p,.1,-2,0,true)
 assert(p.pressure>.99&&p.speed<43.45,'Service brake lost to handbrake')
 drive(p,5,-2,0,true)
 assert(p.speed===0&&-p.z<81,'Long stop at highway speed')
}
const moto=start(0)
moto.type=1;neutral(moto)
const bikeStep=(seconds,gas,lean,lift)=>{
 for(let i=0;i<Math.round(120*seconds);i++)
  Object.assign(moto,wheels(moto,1/120,gas,lean,false,false,lift))
}
bikeStep(.35,0,0,true);assert(moto.wheelie===0)
bikeStep(2,1,0,true)
console.log('Bike front lift',Math.round(moto.wheelie*57.3),'degrees')
assert(moto.wheelie>.56&&moto.frontSpeed<moto.rearSpeed)
bikeStep(.75,-2,.2,true);assert(moto.wheelie<.03&&moto.speed<10)
bikeStep(2,-2,0,false);assert(!moto.speed&&moto.wheelie===0)

// Realistic driving: less help, but a slide can still be caught and a held
// corner at speed does not throw the car into a spin.
for(let car=0;car<7;car++){
 const p=start(car);p.real=true
 drive(p,2.6,1,0)
 drive(p,.28,1,1,true)
 drive(p,.9,1,1)
 const angle=p.slip
 drive(p,3,0,0)
 assert(angle>.2&&Math.abs(p.slip)<.08,'Realistic slide of car '+car+' not caught: '+angle+' '+p.slip)
 const q=start(car);q.real=true;q.speed=100/3.6;syncRoadSpeed(q)
 let worst=0
 for(let i=0;i<30;i++){drive(q,.1,.5,1);worst=Math.max(worst,Math.abs(q.slip))}
 assert(worst<.9&&q.speed>8,'Car '+car+' spun in a held corner: '+worst+' '+q.speed)
 // The nose dives under braking and settles again at rest.
 const s=start(car);s.real=true;s.speed=90/3.6;syncRoadSpeed(s)
 let dive=0
 for(let i=0;i<50;i++){drive(s,.1,-2,0);dive=Math.min(dive,s.heave)}
 assert(dive< -.015&&s.speed===0&&-s.z<34,'Braking weight of car '+car+': '+dive+' '+s.z)
 console.log('Car',car,'realistic: slide',(angle*57.3).toFixed(0),'deg, held corner slip',(worst*57.3).toFixed(0),'deg, brake dive',(-dive*57.3).toFixed(1),'deg')
}

// Cornering stays on the tyres. Only the handbrake or a very harsh turn (full
// lock and full throttle held at high speed) starts a drift, and letting go
// of the steering ends one even with the throttle down.
for(let car=0;car<7;car++)for(const real of [true,false]){
 for(const kmh of [40,60]){
  const p=start(car);p.real=real;p.speed=kmh/3.6;syncRoadSpeed(p)
  let drift=0,worst=0
  for(let i=0;i<300;i++){drive(p,1/120,1,1);drift=Math.max(drift,p.drift);worst=Math.max(worst,Math.abs(p.beta))}
  assert(drift<.1&&worst<.3,'Car '+car+' drifted in an ordinary turn from '+kmh+' km/h')
 }
 const h=start(car);h.real=real;h.speed=130/3.6;syncRoadSpeed(h)
 let broke=false
 for(let i=0;i<300&&!broke;i++){drive(h,1/120,1,1);broke=h.drift>.5}
 assert(broke,'Car '+car+' never drifted in a very harsh turn')
 const q=start(car);q.real=real;q.speed=75/3.6;syncRoadSpeed(q)
 drive(q,.35,1,1,true);drive(q,1,1,1)
 assert(Math.abs(q.slip)>.4,'Car '+car+' did not drift from the handbrake')
 drive(q,2,1,0)
 assert(q.drift<.15&&Math.abs(q.slip)<.06,'Car '+car+' kept drifting after the steering was released')
}
console.log('Drift only from the handbrake or a very harsh turn: OK')

// Town corners are quick, and a held drift comes all the way round at speed.
for(let car=0;car<7;car++){
 const p=start(car);p.real=true;p.speed=50/3.6;syncRoadSpeed(p)
 let t=0
 while(Math.abs(p.yaw)<Math.PI/2&&t<5){drive(p,1/120,1,1);t+=1/120}
 assert(t<1.95,'Car '+car+' took '+t.toFixed(1)+' s to turn a street corner')
 const q=start(car);q.real=true;q.speed=70/3.6;syncRoadSpeed(q)
 drive(q,.35,1,1,true);drive(q,3.15,1,1)
 assert(q.yaw>Math.PI*1.35&&q.drift>.5,'Car '+car+' could not hold a drift round: '+Math.round(q.yaw*57.3)+' deg')
}
console.log('Quick corners and full drifts: OK')

// A light trail brake on an analogue controller must not arm a drift.
for(const car of [0,1,4,6,8]){
 const p=start(car);p.speed=95/3.6;syncRoadSpeed(p)
 drive(p,.35,-.15,.6);drive(p,.5,.8,1)
 assert(p.drift<.01,'Light braking triggered a drift on car '+car)
}
// Brake-tap entry: brake hard at speed, then turn in on the throttle.
for(const car of [0,1,4,6,8]){
 const p=start(car);p.speed=95/3.6;syncRoadSpeed(p)
 drive(p,.35,-2,0);drive(p,.6,1,1)
 assert(p.drift>.5,'Car '+car+' ignored a brake tap: '+p.drift)
}
// v2 road vehicles: each drives off, turns a corner and stops. Heavy
// vehicles never enter the drift mode, even on the handbrake.
const tops=[]
for(let car=7;car<14;car++){
 const p=start(car);let t=0
 while(p.speed<60/3.6&&t<30){drive(p,1/60,1,0,false,60);t+=1/60}
 assert(t<([3,2.5,6,8,10,30,30][car-7]),'Car '+car+' 0-60 took '+t.toFixed(1)+' s')
 drive(p,40,1,0,false,60);tops.push(Math.round(p.speed*3.6))
 const q=start(car);q.speed=40/3.6;syncRoadSpeed(q);t=0
 while(Math.abs(q.yaw)<Math.PI/2&&t<8){drive(q,1/60,.5,1,false,60);t+=1/60}
 assert(t<([2,2,2.2,2.6,2.8,4.5,5.5][car-7]),'Car '+car+' took '+t.toFixed(1)+' s to turn')
 const s=start(car);s.speed=80/3.6;syncRoadSpeed(s)
 drive(s,8,-2,0)
 assert(s.speed===0&&-s.z<([22,24,30,30,32,45,50][car-7]),'Car '+car+' stop from 80 was '+(-s.z).toFixed(1)+' m')
 if(car>=12){
  const h=start(car);h.speed=60/3.6;syncRoadSpeed(h)
  drive(h,.4,1,1,true);drive(h,1,1,1)
  assert(h.drift===0,'Heavy vehicle '+car+' drifted')
 }
}
// The single-seater holds a full-throttle, full-lock corner at 100 km/h on
// its tyres in every setup; only the handbrake breaks the rear loose.
for(const setup of ['stock','grip','drift'])for(const turn of [-1,1]){
 const f=start(7);f.setup=setup;f.speed=100/3.6;syncRoadSpeed(f)
 let slip=0,rate=0
 for(let i=0;i<4*120;i++){drive(f,1/120,1,turn);slip=Math.max(slip,Math.abs(f.slip));rate=Math.max(rate,Math.abs(f.rate))}
 assert(slip<.12&&rate<1.3&&f.drift<.05,'Formula Atlas ('+setup+') spun in a held corner: slip '+(slip*57.3).toFixed(0)+' deg, yaw rate '+rate.toFixed(2))
}
{
 const f=start(7);f.speed=70/3.6;syncRoadSpeed(f)
 drive(f,.3,1,1,true);drive(f,.8,1,1)
 assert(Math.abs(f.slip)>.2,'Formula Atlas handbrake no longer slides it')
}
console.log('v2 road vehicles OK · top speeds',tops.join('/'),'km/h')
