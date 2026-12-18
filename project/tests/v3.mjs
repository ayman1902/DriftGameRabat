import assert from 'node:assert/strict'
import * as T from 'three'
import {sportFlight} from '../src/aerobatics.js'
import {settings} from '../src/settings.js'
import {binding,labels,rebind} from '../src/input.js'
import {choice,playable,slots} from '../src/vehicles.js'
import {duel} from '../src/duel.js'
import {midnight} from '../src/midnight.js'
import {wheels,neutral,syncRoadSpeed} from '../src/roadPhysics.js'

assert.equal(settings.layout,'AZERTY')
assert.equal(labels('W A S D Z Q'),'Z Q S D W A')
for(const layout of ['AZERTY','QWERTY']){
 settings.layout=layout
 for(const key of 'WASDZQEM'){
  assert.equal(binding({key:labels(key).toLowerCase()}),'Key'+key)
  assert.equal(binding({code:'Key'+key}),'Key'+key)
 }
 rebind('W','C')
 assert.equal(binding({key:'c'}),'KeyW')
 assert.equal(labels('C'),layout==='AZERTY'?'Z':'W')
 settings.bindings={}
}
assert.deepEqual([0,1,2,3].map(t=>playable.filter(i=>choice(i)[0]===t).length),[10,0,8,0])

const car={x:0,y:0,z:0,car:6,type:0,yaw:0,bank:0,pitch:0,speed:0}
neutral(car)
for(let n=0;n<80;n++)wheels(car,1/120,-2,0,false,false)
assert(car.burnout&&car.scrub===1&&Math.abs(car.speed)<.1)
neutral(car);car.speed=16;car.setup='drift';syncRoadSpeed(car)
for(let n=0;n<105;n++)wheels(car,1/120,n<30?0:1,1,false,false)
assert(car.drift>.5,'Reapplying power should initiate a drift')

const elements=new Map()
globalThis.document={getElementById(id){
 if(!elements.has(id))elements.set(id,{style:{},classList:{contains(){return false},toggle(){}}})
 return elements.get(id)
}}
const scene=new T.Scene(),models=slots.map(()=>new T.Group())
const camera=new T.PerspectiveCamera(60,1,.1,5000)
const player={x:0,y:500,z:0,yaw:0,speed:110,type:2,plane:0,frame:new T.Quaternion()}
camera.position.set(0,510,30)
const keys=new Set(),events=[]
const game=duel(scene,models,player,keys,{combat:event=>events.push(event)})
game.start()
for(let i=0;i<180;i++){
 if(i===48)keys.add('Missile')
 if(i===55)keys.delete('Missile')
 player.z-=player.speed/60
 game.update(1/60,camera)
}
assert(events.includes('launch')&&events.includes('lock'))
assert.match(elements.get('duel').textContent,/Su-35  45/)
player.crashed=true
game.update(1/60,camera)
assert.equal(game.over,'DEFEAT')
game.clear()
assert(!game.active&&elements.get('duel').hidden)

const saved=new Map()
globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
const night=midnight(scene,car,models,()=>{})
night.begin(6)
for(let i=0;i<3602;i++){car.points=i;car.x=i*.05;night.update(1/60)}
assert(!night.active)
const best=JSON.parse(saved.get('midnightV3'))
assert(best.score>=3599&&best.frames.length>=600)
night.begin(6)
night.update(1/60)
assert.match(elements.get('nightRun').textContent,/BEST [1-9]/)
night.stop()
console.log('V3 controls, roster, power slides, burnouts, air combat and Midnight ghost passed')

// At speed, a short initiation must leave time for a driver to catch the slide.
for(const car of [0,1,2,3,4,5,6,8,9,10]){
 const p={type:0,car,setup:[1,6,9].includes(car)?'drift':'stock',real:true,speed:0,pitch:0,yaw:0,x:0,z:0}
 neutral(p);p.speed=70/3.6;syncRoadSpeed(p)
 for(let i=0;i<178;i++)wheels(p,1/120,1,1,i<32,false)
 assert(p.slip>.24&&p.slip<.68&&p.yaw<Math.PI,'Unexpected drift angle '+car)
 const before=p.speed
 for(let i=0;i<160;i++)wheels(p,1/120,0,0,false,false)
 assert(Math.abs(p.slip)<.05&&p.speed<before&&p.drift<.01,'Driver could not settle '+car)
}
// Full power after initiation can rotate beyond recovery. Without
// initiation exactly the same inputs should keep a normal bend planted.
for(const car of [0,1,2,3,4,5,6,8,9,10])for(const handbrake of [false,true]){
 const p={type:0,car,setup:[1,6,9].includes(car)?'drift':'stock',real:true,speed:0,pitch:0,yaw:0,x:0,z:0}
 neutral(p);p.speed=70/3.6;syncRoadSpeed(p)
 let lost=false
 for(let i=0;i<480;i++){
  wheels(p,1/120,1,1,handbrake&&i<32,false)
  lost||=p.spinning
  if(!handbrake)assert(Math.abs(p.slip)<.16&&!p.driftActive,'Unwanted slide '+car)
 }
 assert.equal(lost,handbrake,'Spin envelope '+car)
}
for(const plane of [0,8]){
 const p={type:2,plane,speed:132,y:530,x:0,z:0,yaw:0,pitch:0,bank:0}
 neutral(p)
 p.override=true
 for(let i=0;i<70;i++)sportFlight(p,1/120,0,0,0,0)
 assert.equal(p.noseAngle,0,'Override alone must not start a maneuver')
 for(let i=0;i<106;i++)sportFlight(p,1/120,1,0,1,0)
 assert(p.noseAngle>1.1&&p.speed<132&&p.stall,'Expected pilot-induced separation')
 p.override=false
 for(let i=0;i<240;i++)sportFlight(p,1/120,1,0,0,0)
 assert(Math.abs(p.noseAngle)<.025)
}
console.log('Drift recovery and manual high angle flight passed')
