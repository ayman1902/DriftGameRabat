// A fighter is thrown off the catapult and catches a wire coming back; a
// helicopter settles on the frigate's helipad.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const {startRun,taxi,contactAir,roof}=await import('../src/runway.js')
const {carrier,escort,world,local}=await import('../src/carrier.js')
const {wings}=await import('../src/flight.js')
const {heliFlight}=await import('../src/heli.js')
const {aircraft}=await import('../src/vehicles.js')
const {neutral}=await import('../src/physics.js')
const dt=1/120
const fighters=aircraft.flatMap((a,i)=>a.kind==='fighter'?[i]:[])
for(const plane of fighters){
 const p={type:2,plane,aircraftPitch:true,hit:0};neutral(p)
 startRun(p,'catapult')
 assert(p.grounded&&p.deck&&p.catapult)
 for(let i=0;i<120;i++)taxi(p,dt,0,0,0)
 assert(p.speed===0,'Left the catapult without power')
 let t=0
 while(p.grounded&&t<15){taxi(p,dt,1,0,0);t+=dt}
 assert(!p.crashed&&!p.grounded&&p.speed>56,aircraft[plane].name+' catapult')
 // Put it just above the wires on a normal approach.
 startRun(p,'trap')
 Object.assign(p,world(carrier,carrier.lane,carrier.wires[3]+25),{y:carrier.deck+3.2,climb:-4,flightPath:-.06})
 for(let i=0;i<600&&!p.grounded&&!p.crashed;i++){p.y+=p.climb*dt;p.x-=Math.sin(p.yaw)*p.speed*dt;p.z-=Math.cos(p.yaw)*p.speed*dt;contactAir(p)}
 assert(p.grounded&&p.deck&&p.arrest&&!p.crashed,aircraft[plane].name+' did not catch a wire')
 for(let i=0;i<600;i++)taxi(p,dt,0,0,0)
 assert(!p.crashed&&p.speed<1,aircraft[plane].name+' did not stop on the deck')
}
const heli=aircraft.findIndex(a=>a.kind==='heli')
const h={type:2,plane:heli,aircraftPitch:true,hit:0};neutral(h)
startRun(h,'trap')
Object.assign(h,world(escort,0,53),{y:14})
assert(roof(h.x,h.z)>3,'No helipad under the helicopter')
for(let i=0;i<40*120&&!h.grounded&&!h.crashed;i++)heliFlight(h,dt,{ahead:0,turn:0,lift:-.6,strafe:0})
assert(h.grounded&&!h.crashed&&h.y>3,'Helicopter did not land on the frigate')
console.log('Carrier and helipad OK',fighters.length,'fighters, helicopter at',h.y.toFixed(1),'m, stopped',Math.round(local(carrier,h.x,h.z)[0]))
