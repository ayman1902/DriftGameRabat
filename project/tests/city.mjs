import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contact,neutral} from '../src/physics.js'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const {places,data,obstacle,pad}=await import('../src/island.js')
for(const [n,q] of data.buildings)obstacle(q,n*3.35)
const {snap,waypoint,updateRoute,clearRoute,gps}=await import('../src/streets.js')
const {traffic,people,cityStep}=await import('../src/city.js')
const pos=([name,x,z,yaw])=>({name,x,z,yaw,speed:0,type:0})
const start=pos(places[0])
let count=0
for(const a of places.map(pos))for(const b of places.map(pos)){
 if(a.name===b.name)continue
 assert(waypoint(a,b.x,b.z,b.name))
 assert(gps.remaining>0&&gps.path.length>1)
 for(let i=1;i<gps.path.length;i++){
  const {x,z,edge}=gps.path[i],from=gps.path[i-1]
  assert(from.left>gps.path[i].left)
  assert(Math.hypot(x-from.x,z-from.z)<=edge.length+.1)
 }
 assert.equal(updateRoute(snap(b)),b.name)
 assert.equal(gps.goal,null)
 count++
}
waypoint(start,places[3][1],places[3][2])
const first=gps.path
updateRoute(pos(places[5]))
assert.notEqual(gps.path,first)
updateRoute({...start,type:2})
assert.equal(gps.path.length,2)
assert.equal(gps.turn,'Direct')
updateRoute(start)
assert(gps.path.length>2)
clearRoute()
cityStep(start,1/120)
assert(traffic.length>20&&people.length>20)
const walkers=people.filter(a=>a.walking).map(a=>[a,a.x,a.z])
const cars=traffic.map(a=>[a,a.x,a.z])
for(let i=0;i<120;i++)cityStep(start,1/120)
const moved=([a,x,z])=>Math.hypot(a.x-x,a.z-z)>.2
assert(walkers.filter(moved).length>8&&cars.filter(moved).length>15)
for(let i=0;i<15*120;i++)cityStep(start,1/120)
assert(traffic.length<=40&&people.length<=43)
assert(traffic.every(a=>Number.isFinite(a.yaw+a.x+a.z+a.v)&&a.v>=0))
assert(people.every(a=>a.lo<=a.d&&a.d<=a.hi&&Number.isFinite(a.x+a.z+a.yaw)))
cityStep(pos(places.at(-1)),1/120)
assert(!traffic.concat(people).some(a=>pad(a.x,a.z)))
const p={type:0,speed:21,yaw:0,hit:0},car={x:0,z:0,yaw:0,v:9}
neutral(p)
assert.equal(contact(p,car,3,3),undefined)
const result=contact(p,car,0,4.3)
assert(result.z>4.3&&p.speed<21&&car.v>9&&p.hit===1)
p.side=1
const u=p.speed
contact(p,car,1.8,1)
assert(Math.abs(p.speed-u)<.1&&p.hit===1)
console.log({routes:count,walkersMoving:walkers.filter(moved).length,trafficMoving:cars.filter(moved).length})

// Traffic lights: both directions take turns and never show green together.
const {signals,lightOf}=await import('../src/signals.js')
assert(signals.length>3,'No traffic lights')
// Poles never stand on a carriageway.
const {links}=await import('../src/streets.js')
const arms=signals.flatMap(s=>s.arms),poles=arms.map(a=>a.pole).filter(Boolean)
assert(poles.length>arms.length*.8,'Too many missing light poles')
for(const {x,z} of poles)for(const {a,b,w} of links){
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
 assert(Math.hypot(x-a.x-dx*t,z-a.z-dz*t)>w/2)
}
for(const s of signals){
 assert(s.arms.length>=3)
 for(let t=0;t<64;t+=.5){
  const a=lightOf(s,s.ax,s.az,t),b=lightOf(s,-s.az,s.ax,t)
  assert(a==='red'||b==='red')
 }
}
// Trams run along their tracks.
const {tracks,trams,tramCars,tramStep,tramContact}=await import('../src/tram.js')
assert(tracks.length&&trams.length,'No tramway')
const far={type:2,x:0,z:0}
const before=trams.map(t=>[t.cars[0].x,t.cars[0].z])
for(let i=0;i<60*120;i++)tramStep(far,1/120)
assert(trams.some((t,i)=>Math.hypot(t.cars[0].x-before[i][0],t.cars[0].z-before[i][1])>40))
assert(tramCars.every(c=>Number.isFinite(c.x+c.z+c.yaw+c.v)))
const carriage=tramCars[0]
assert(tramContact(carriage.x+Math.cos(carriage.yaw),carriage.z-Math.sin(carriage.yaw),1)?.depth>0)
console.log({lights:signals.length,poles:poles.length+'/'+arms.length,trams:trams.length,trackKm:Math.round(tracks.reduce((n,t)=>n+t.length*2,0)/100)/10})
