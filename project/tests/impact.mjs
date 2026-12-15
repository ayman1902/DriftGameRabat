// Crashes push and spin cars, and the Drift Park ramps throw them in the air.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const stub={getContext(){return {scale(){},translate(){}}},classList:{add(){},remove(){},toggle(){}}}
globalThis.document={getElementById(){return stub},createElement(){return stub}}
globalThis.setTimeout=()=>0
const {contact,neutral}=await import('../src/physics.js')
const {lotX,lotZ,places}=await import('../src/island.js')
const {cityStep,traffic}=await import('../src/city.js')
const {heightAt,ramps}=await import('../src/ramps.js')

// The ramps: flat outside, full height at the crest.
for(const r of ramps){
 assert.equal(heightAt(r.x,r.z),r.high)
 assert.equal(heightAt(r.x+r.dx*(r.run+.1),r.z+r.dz*(r.run+.1)),0)
}

// A clipped rear corner turns both cars and knocks the other out of its lane.
const p={type:0,car:0,speed:18,yaw:0,hit:0},car={x:0,z:0,yaw:0,v:2}
neutral(p)
assert(contact(p,car,1.1,4))
assert(Math.abs(p.rate)>.2,'The hit car did not turn')
assert(car.free&&Math.abs(car.free.w)>.2&&car.free.vz<-2,'Traffic was not knocked')
assert(p.speed<18&&p.hit===1)

// Left alone, the knocked car stops, then finds its lane again.
const start={type:0,x:places[0][1],z:places[0][2],yaw:places[0][3],speed:0}
for(let i=0;i<240;i++)cityStep(start,1/120)
const other=traffic.find(a=>Math.hypot(a.x-start.x,a.z-start.z)>30)
assert(other,'No traffic to hit')
other.free={vx:5,vz:3,w:2,t:0};other.v=5.8
const before=[other.x,other.z]
for(let i=0;i<3*120;i++)cityStep(start,1/120)
assert(Math.hypot(other.x-before[0],other.z-before[1])>.5&&other.v<.01,'It did not slide to a stop')
for(let i=0;i<20*120&&other.free;i++)cityStep(start,1/120)
assert(!other.free||!traffic.includes(other),'It never rejoined the road')

// Drive a car over the big ramp.
const sim=await import('../src/sim.js')
sim.reset(['ramp',lotX-48,lotZ-68,-Math.PI/2])
sim.keys.add('KeyW')
let top=0,air=0,landed=false
for(let i=0;i<12*120;i++){
 sim.step(1/120)
 top=Math.max(top,sim.p.lift)
 if(sim.p.air)air++
 else if(air)landed=true
 if(landed)break
}
sim.keys.clear()
assert(top>2&&air>30&&landed,'No jump: '+top+' '+air)
assert(sim.p.lift===0||sim.p.lift<.01)
console.log({rampHeight:+top.toFixed(2),airSeconds:+(air/120).toFixed(2),landingSpeedKmh:Math.round(sim.p.speed*3.6)})
