import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const ctx={scale(){},translate(){}},stub={getContext(){return ctx}}
globalThis.document={getElementById(){return stub},createElement(){return stub}}
globalThis.setTimeout=()=>0
const {data,obstacle,practice,places}=await import('../src/island.js')
for(const [n,q] of data.buildings)obstacle(q,n*3.35)
const {p,keys,readController,step,change,reset,airportStart}=await import('../src/sim.js')
function hold(...codes){keys.clear();codes.forEach(c=>keys.add(c))}
function run(seconds,hz=120){for(let i=0;i<seconds*hz;i++)step(1/hz)}
for(let i=0;i<8;i++){
 change(i===7?1:0,i);reset(practice)
 hold('KeyW');run(3.5)
 const entry=p.speed,from=p.x
 assert(entry>16)
 hold('KeyW',i%2?'ArrowDown':'KeyS','ShiftLeft');step(1/120)
 assert(p.brake&&!p.boost)
 run(4)
 assert.equal(p.speed,0,'Brake must win over throttle')
 assert(p.x-from<entry**2/15)
 hold('KeyS');run(.5)
 assert.equal(p.speed,0,'Held brake must not engage reverse')
 hold();run(.1);hold('KeyS');run(1)
 assert(p.speed< -2)
 hold('KeyW');run(2)
 assert(p.speed>3)
}
for(const i of [0,1]){
 change(2,i);reset(places[0])
 const initial=p.y
 hold('ArrowDown');run(1.45);assert(p.y>initial+4&&p.climb>0)
 hold('ArrowUp');run(3.5);assert(p.climb< -3)
 reset(places[0]);p.aircraftPitch=false
 hold('ArrowDown');run(1.5);assert(p.climb< -3)
 p.aircraftPitch=true
}
for(const roll of [false,true]){
 change(2,0);reset(places[0])
 const frame=p.frame.clone()
 hold(roll?'KeyQ':'ArrowDown')
 let theta=0,inverted=false
 for(let i=0;i<120*15&&theta<Math.PI*2;i++){
  step(1/120)
  theta+=(roll?p.rollRate:p.pitchRate)/120
  if(new Vector3(0,1,0).applyQuaternion(p.frame).y<-.94)inverted=true
 }
 assert(inverted&&theta>=2*Math.PI)
 assert(Math.abs(p.frame.length()-1)<1e-6)
 assert(p.frame.angleTo(frame)<.18)
 console.log(roll?'Roll':'Loop',Math.round(theta*180/Math.PI),'degrees',Math.round(p.y),'m')
 hold('KeyX');run(2);assert(Math.abs(p.bank)<.12)
}

// Rudder steers independently of bank. A pull through a continuous
// roll bends the flight path while the pilot can still stop inverted.
for(const [key,sign] of [['Comma',1],['Period',-1]]){
 reset(places[0]);const start=p.yaw
 hold(key);run(.85)
 assert(sign*(p.yaw-start)>.04&&Math.abs(p.bank)<.02,'No independent rudder')
 reset(places[0]);const y=p.y
 hold('ArrowDown',sign>0?'KeyA':'KeyD')
 let angle=0
 for(let i=0;i<240&&angle<Math.PI-.08;i++){
  step(1/120);angle+=sign*p.rollRate/120
 }
 hold();run(.2)
 assert(Math.abs(p.bank)>2.8&&p.y>y+3&&!p.crashed,'Unable to pull and roll to inverted')
}
// A separate speed brake leaves the selected throttle intact.
reset(places[0])
const selectedPower=p.lever
hold('KeyZ','ShiftLeft');run(.8)
assert.equal(p.lever,selectedPower)
assert(!p.boost&&p.brakeAir>.9&&p.energyRate< -10)
hold();run(.9)
assert(p.brakeAir<.04)
// With power held, the downhill half of the loop needs more vertical room.
reset(places[0]);hold('KeyW','ArrowDown')
let arcPowered=0
for(let i=0;i<1800&&arcPowered<2*Math.PI;i++){
 step(1/120);arcPowered+=p.pitchRate/120
 assert(!p.crashed&&!p.recovery&&!p.brakeAir,'Full-power loop interrupted')
}
assert(arcPowered>=2*Math.PI&&p.y>80,'Insufficient entry height for a loop')
console.log('Full-power loop exit',Math.round(p.y),'m')

// Arrows command a roll rate, like a fly-by-wire fighter: the jet holds the
// bank it is left at and keeps turning. Pull works together with the roll.
for(const [code,sign] of [['ArrowLeft',1],['ArrowRight',-1]]){
 reset(places[0])
 const heading=p.yaw,altitude=p.y
 hold(code,'ArrowDown');run(.5)
 assert(sign*p.bank>.6&&sign*p.bank<1.3,'Roll rate out of range')
 hold('ArrowDown');run(1.3)
 assert(sign*(p.yaw-heading)>.55&&sign*p.bank>.6,'Lost bank or heading change while climbing')
 assert(p.y>altitude+30&&p.climb>20)
 reset(places[0])
 hold(code);run(.3);hold(code,'ArrowUp');run(1.3)
 assert(sign*(p.yaw-heading)>.045&&p.climb< -4,'Descending turn reversed or did not descend '+[p.yaw-heading,p.climb,p.bank])
 const inTurn=p.yaw
 hold('ArrowUp');run(.9)
 assert(sign*(p.yaw-inTurn)>.01&&p.climb< -8,'Releasing roll reversed a descending turn')
 // A push on its own dives steeply even when the wings are banked.
 reset(places[0])
 hold(code);run(.5);hold('ArrowUp');run(1.3)
 assert(p.climb< -25,'Banked push did not dive: '+p.climb)
 // Released, the jet holds the dive instead of levelling out.
 hold();run(1);assert(p.climb< -25,'Dive levelled out by itself: '+p.climb)
 reset(places[0])
 hold(code);run(.45);hold();run(.25);const banked=p.bank
 run(3)
 assert(Math.abs(p.bank-banked)<.06,'Bank was not held after release')
 assert(sign*(p.yaw-heading)>.25&&Math.abs(p.y-altitude)<12,'Held bank did not keep a level turn')
}
reset(places[0])
hold('Space');run(.75)
assert(Math.abs(p.climb)<3,'Cannon input pulled the nose up')
reset(places[0])
hold('KeyE');run(.95)
assert(p.bank< -2,'Free roll did not respond')
hold('KeyX');run(2.5)
assert(Math.abs(p.bank)<.08&&Math.abs(p.climb)<3,'Level recovery failed')
// Full rolls on both keyboard layouts, without selecting a flight mode.
for(const code of ['KeyA','KeyD','KeyQ','KeyE']){
 reset(places[0]);hold(code)
 let arc=0
 for(let i=0;i<280;i++){step(1/120);arc+=p.rollRate/120}
 assert(Math.abs(arc)>2*Math.PI&&!p.crashed)
}
reset(places[0]);hold('ArrowUp')
let alarm=false
for(let i=0;i<900&&!p.crashed;i++){
 step(1/120);alarm||=p.warning==='PULL UP'
 assert(!p.recovery&&!p.brakeAir)
}
assert(alarm&&p.crashed&&p.speed===0,'Dive must warn and end at impact')
airportStart('departure')
hold('KeyW','ArrowDown');run(6)
assert(!p.grounded&&!p.crashed&&p.y>6&&p.climb>5,'Rotation failed')
airportStart('approach');hold()
for(let i=0;i<2400&&!p.grounded&&!p.crashed;i++)step(1/120)
assert(p.grounded&&!p.crashed,'Runway touchdown failed '+JSON.stringify([p.x,p.z,p.y,p.climb]))
hold('KeyS');run(9)
assert(!p.crashed&&p.speed===0)
reset();p.gearDown=false;hold('ArrowUp');run(4);assert(p.crashed,'Gear-up touchdown allowed')
reset();assert(!p.crashed&&p.gearDown&&p.y>40)
console.log('Free rolls, terrain warning, impact, takeoff, landing and braking passed')

// The native test samples input on frame boundaries. A settled slide
// should link on either side of those timings in Realistic mode.
change(0,0)
const wasReal=p.real
p.real=true
for(const delay of [-.04,0,.1,.2]){
 reset(practice)
 hold('KeyW');run(2.65+delay)
 hold('KeyW','KeyA','Space');run(.34+delay)
 hold('KeyW','KeyA');run(2.45+delay)
 assert.equal(p.combo,1,'Expected a sustained first slide')
 hold('KeyW','KeyD');run(1.75+delay)
 assert.equal(p.combo,2,'The second slide should link without another handbrake tap')
}
p.real=wasReal
change(0,0);reset(practice);hold()
const controller=(axis,gas,brake)=>readController({axes:[axis],buttons:{6:{value:brake},7:{value:gas}}})
controller(.06,.42,0);run(1.6);assert(p.speed>2&&p.steer===0&&p.throttle<.45)
controller(.7,1,0);run(.5);assert(p.rate<-.1)
controller(0,1,1);run(2.4);assert(p.speed===0)
readController(null);run(.2);assert(!p.brake&&p.throttle<.01)

for(const variant of [1,2,3]){
 change(2,variant)
 airportStart('departure');hold('KeyW','ArrowDown')
 for(let i=0;i<3600&&p.grounded;i++)step(1/120)
 assert(!p.crashed&&!p.grounded&&p.speed>55&&p.plane===variant,'Runway takeoff '+variant)
 run(1.5);assert(p.climb>0&&!p.crashed)
 airportStart('approach');hold()
 for(let i=0;i<2300&&!p.grounded&&!p.crashed;i++)step(1/120)
 console.log('Landing',variant,p.grounded,p.y.toFixed(1),p.speed.toFixed(1))
 assert(p.grounded&&!p.crashed,'Failed landing '+variant)
 hold('KeyS');run(22);assert(!p.speed&&!p.crashed)
}
change(2,2);reset(places[0]);hold('KeyD')
let rotation=0
for(let t=0;t<240;t++){step(1/120);rotation-=p.rollRate/120}
assert(rotation>Math.PI*2&&!p.crashed)

change(0,0);reset(practice);hold('KeyW');run(2)
const normal=p.speed
reset(practice);hold('KeyW','ShiftLeft');run(2)
assert(p.speed>normal+3&&p.boost&&p.fuel<.6)
const boosted=p.speed
hold('KeyS','ShiftLeft');run(.1);assert(!p.boost&&p.brake)
const left=p.fuel;hold();run(.25);assert(p.fuel>left)
console.log('Nitro speed gain at two seconds',Math.round((boosted-normal)*3.6),'km/h')
