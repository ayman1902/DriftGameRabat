import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {neutral,wheels,wings,scoreSlide} from '../src/physics.js'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const {places,at,length,nearest,nearby,inside,obstacle,data,onLand}=await import('../src/island.js')
for(const [n,q] of data.buildings)obstacle(q,n*3.35)
let maxDist=0
for(let i=0;i<length;i++){
 const a=at(i-5),b=at(i+5),c=at(i),yaw=Math.atan2(a.x-b.x,a.z-b.z)
 const x=.6*c.x+.2*(a.x+b.x)+1.42*Math.cos(yaw)
 const z=.6*c.z+.2*(a.z+b.z)-1.42*Math.sin(yaw)
 const road=nearest(x,z)
 assert(road.dist<road.w/2+.5,'Outside lane at '+i)
 assert(!nearby(x,z).some(b=>inside(b.poly,x,z)),'Building across route at '+i)
 maxDist=Math.max(road.dist,maxDist)
}
for(const [name,x,z] of places){
 assert(onLand(x,z)||nearest(x,z).bridge,name)
 assert(!nearby(x,z).some(b=>inside(b.poly,x,z)),name)
}
function lap(hz){
 const p={type:0,x:2232,z:272,speed:0,yaw:-Math.PI/2,pitch:0}
 neutral(p)
 let left=0,right=0
 for(let i=0;i<12*hz;i++){
  const t=i/hz,turn=t<2.55?0:t<6?1:t<9?-1:0
  Object.assign(p,wheels(p,1/hz,t<9?1:0,turn,t>=2.55&&t<2.88,false))
  scoreSlide(p,1/hz,false)
  left=Math.max(left,p.slip);right=Math.min(right,p.slip)
  if(i===8*hz)assert.equal(p.combo,2)
 }
 // Linked 23–34° slides each way, scored, then a clean exit with no input.
 assert(left>.4&&left<.60&&right<-.4&&right>-.60&&p.best>350&&Math.abs(p.slip)<.01)
 return p
}
const a=lap(120),b=lap(180)
assert(Math.abs(a.best-b.best)<60)
const car={type:0,speed:0,yaw:0,pitch:0,x:0,z:0}
neutral(car)
for(let i=0;i<600;i++)Object.assign(car,wheels(car,1/120,1,0,false,false))
assert(car.speed>27&&car.speed<32)
const brakingSpeed=car.speed,from=car.z
let stopTime=0
while(car.speed>.1&&stopTime<5){
 Object.assign(car,wheels(car,1/120,-1,0,false,false))
 stopTime+=1/120
}
const deceleration=brakingSpeed*brakingSpeed/(2*(from-car.z))
// Dry-road service brake after a five-second launch at roughly 108 km/h.
assert(stopTime>2.18&&stopTime<2.5&&deceleration>=12.5&&deceleration<13.9)
assert(Math.abs(car.speed)<.11)
const plane={type:2,x:0,y:200,z:0,speed:95,yaw:0,pitch:0,bank:0}
neutral(plane)
for(let i=0;i<360;i++)wings(plane,1/120,0,1,1,0)
assert(plane.y>275&&plane.speed<94&&plane.yaw>.3)
// Fighter bank hold: releasing the turn keeps the bank; Level (X) rolls the
// wings flat, then a push dives and gains speed.
const held=plane.bank
for(let i=0;i<120;i++)wings(plane,1/120,0,0,0,0)
assert(Math.abs(plane.bank-held)<.08)
for(let i=0;i<300;i++)wings(plane,1/120,0,0,0,0,0,true)
assert(Math.abs(plane.bank)<.03)
const climbSpeed=plane.speed
for(let i=0;i<300;i++)wings(plane,1/120,0,0,-1,0)
assert(plane.speed>climbSpeed+6&&Math.abs(plane.bank)<.03&&plane.climb<0)
console.log({routeMeters:length,maxDist,drift:a.best,brake:car.speed,descent:plane.climb})
