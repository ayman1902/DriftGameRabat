import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const ctx={scale(){},translate(){}},stub={getContext(){return ctx}}
globalThis.document={getElementById(){return stub},createElement(){return stub}}
globalThis.setTimeout=()=>0
const {data,obstacle,practice,places}=await import('../src/island.js')
for(const [n,q] of data.buildings)obstacle(q,n*3.35)
const {p,keys,step,change,reset}=await import('../src/sim.js')
function hold(...codes){keys.clear();codes.forEach(c=>keys.add(c))}
function run(seconds,hz=120){for(let i=0;i<seconds*hz;i++)step(1/hz)}
for(let i=0;i<4;i++){
 change(i===3?1:0,i);reset(practice)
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

// Turning and pulling must work together without a mode key, including
// releasing one axis while the other is still held.
for(const [code,sign] of [['ArrowLeft',1],['ArrowRight',-1]]){
 reset(places[0])
 const heading=p.yaw,altitude=p.y
 hold(code,'ArrowDown');run(1.8)
 assert(sign*(p.yaw-heading)>.55&&sign*p.bank>.8,'Lost bank or heading change while climbing')
 assert(p.y>altitude+30&&p.climb>20)
 hold('ArrowDown');run(.6)
 assert(Math.abs(p.bank)<.18&&p.climb>20)
 reset(places[0])
 hold(code,'ArrowUp');run(1.8)
 assert(sign*(p.yaw-heading)>.045&&p.climb< -4,'Descending turn reversed or did not descend')
 reset(places[0])
 hold(code);run(3)
 assert(sign*(p.yaw-heading)>.25&&Math.abs(p.y-altitude)<5)
}
reset(places[0])
hold('KeyE');run(.95)
assert(p.bank< -2,'Free roll did not respond')
hold('KeyX');run(2.5)
assert(Math.abs(p.bank)<.08&&Math.abs(p.climb)<3,'Level recovery failed')
reset(places[0])
hold('KeyW','ArrowDown')
let lowest=p.y,highest=p.y
for(let n=0;n<120*34;n++){
 step(1/120)
 lowest=Math.min(lowest,p.y);highest=Math.max(highest,p.y)
 assert(Number.isFinite(p.y+p.speed+p.yaw)&&Math.abs(p.frame.length()-1)<1e-6)
}
assert(lowest>75&&highest>450&&highest<1450,'Repeated full-power loops reached the floor or ceiling')
console.log('Coordinated turns, inverted recovery and repeated loops passed')
