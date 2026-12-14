import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const ctx={scale(){},translate(){}},stub={getContext(){return ctx}}
globalThis.document={getElementById(){return stub},createElement(){return stub}}
globalThis.setTimeout=()=>0
const {data,obstacle,practice,places}=await import('../src/island.js')
for(const [n,q] of data.buildings)obstacle(q,n*3.35)
const {p,keys,step,change,reset,toggleAcro}=await import('../src/sim.js')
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
 change(2,0);reset(places[0]);toggleAcro()
 assert(p.acro)
 hold(roll?'ArrowLeft':'ArrowDown')
 let theta=0,inverted=false
 for(let i=0;i<120*15&&theta<Math.PI*2;i++){
  step(1/120);assert(p.acro)
  theta+=(roll?p.rollRate:p.pitchRate)/120
  if(new Vector3(0,1,0).applyQuaternion(p.frame).y<-.94)inverted=true
 }
 assert(inverted&&theta>=2*Math.PI)
 assert(Math.abs(p.frame.length()-1)<1e-6)
 assert(new Vector3(0,0,-1).applyQuaternion(p.frame).y<.1)
 console.log(roll?'Roll':'Loop',Math.round(theta*180/Math.PI),'degrees',Math.round(p.y),'m')
 toggleAcro();hold();run(2);assert(!p.acro&&Math.abs(p.bank)<.12)
}
