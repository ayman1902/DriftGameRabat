// Boats start on open water, move, turn, stay off the land and the submarine dives.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const {mooring,launch,sail,SEA}=await import('../src/boats.js')
const {boats,lineup,choice,vehicleIndex}=await import('../src/vehicles.js')
const {onLand}=await import('../src/island.js')
for(let boat=0;boat<boats.length;boat++){
 const b=boats[boat],spot=mooring(boat)
 assert(!onLand(spot.x,spot.z),b.name+' is moored on land')
 const p={type:3,boat,hit:0};launch(p)
 let top=0,ashore=0
 for(let i=0;i<60*120;i++){
  sail(p,1/120,1,i>30*120?1:0,false,0)
  assert(Number.isFinite(p.x+p.z+p.y+p.speed+p.yaw+p.pitch+p.bank),b.name)
  top=Math.max(top,Math.abs(p.speed))
  if(onLand(p.x,p.z))ashore++
 }
 assert(top>b.vmax*.35&&top<b.vmax*1.2,b.name+' top speed '+top.toFixed(1))
 assert(ashore===0,b.name+' drove onto the land')
 assert.deepEqual(choice(vehicleIndex(p)),[3,boat])
 console.log(b.name,'at',Math.round(spot.x),Math.round(spot.z),'reached',Math.round(top*3.6),'km/h')
}
const sub={type:3,boat:4,hit:0};launch(sub)
for(let i=0;i<8*120;i++)sail(sub,1/120,0,0,false,1)
assert(sub.dive>25&&sub.y<SEA-20,'Submarine did not dive')
for(let i=0;i<20*120;i++)sail(sub,1/120,0,0,false,-1)
assert(sub.dive===0,'Submarine did not surface')
assert.equal(lineup.length,48)
// Feel: momentum, slide, planing, waves and jumps.
const {sea}=await import('../src/sea.js')
const index=name=>boats.findIndex(b=>b.name===name)
function run(p,seconds,go,turn,boost=false){for(let i=0;i<seconds*120;i++){sea.time+=1/120;sail(p,1/120,go,turn,boost,0)}}
const ski={type:3,boat:index('Atlas Wave'),hit:0};launch(ski)
// Out to the open sea, where the swell is.
Object.assign(ski,{x:-2000,z:-2000,y:SEA})
let low=Infinity,high=-Infinity,airborne=0
for(let i=0;i<12*120;i++){sea.time+=1/120;sail(ski,1/120,1,0,false,0);if(i>4*120){low=Math.min(low,ski.y);high=Math.max(high,ski.y)};if(ski.air)airborne++}
assert(high-low>.6,'No swell under the jet ski offshore '+(high-low))
assert(airborne>10,'Jet ski never left the water off a crest')
const fast=ski.speed
run(ski,1.2,1,1)
assert(Math.abs(ski.side)>1&&Math.abs(ski.slip)>.05,'Jet ski does not slide in a hard turn '+ski.side)
assert(Math.abs(ski.bank)>.05,'No lean in the turn')
assert(ski.speed>fast*.5,'A turn killed the speed '+[fast,ski.speed])
run(ski,3,1,0);const cruising=ski.speed
run(ski,1.5,0,0)
assert(ski.speed>cruising*.4,'Jet ski stopped like a car '+[cruising,ski.speed])
// River calm: barely any heave on the Bouregreg.
const river={type:3,boat:index('Atlas Wave'),hit:0};launch(river)
low=Infinity;high=-Infinity
for(let i=0;i<10*120;i++){sea.time+=1/120;sail(river,1/120,0,0,false,0);low=Math.min(low,river.y);high=Math.max(high,river.y)}
assert(high-low<.25,'River is rough '+(high-low))
// The cruiser's bow climbs on the hump, then settles once it planes.
const cruiser={type:3,boat:index('Bouregreg 42'),hit:0};launch(cruiser);Object.assign(cruiser,{x:-2000,z:-2600})
let hump=0
for(let i=0;i<25*120;i++){sea.time+=1/120;sail(cruiser,1/120,1,0,false,0);if(Math.abs(cruiser.speed)/22>.25&&Math.abs(cruiser.speed)/22<.45)hump=Math.max(hump,cruiser.pitch)}
assert(hump>.06,'No bow rise on the planing hump '+hump)
// A carrier takes ages to stop and carries its deck with it.
const {carrier,anchorAll}=await import('../src/carrier.js')
const big={type:3,boat:index('Supercarrier'),hit:0};launch(big)
const x0=carrier.x,z0=carrier.z
run(big,60,1,0)
const cruise=big.speed
run(big,10,0,0)
assert(big.speed>cruise*.75,'The carrier stopped too fast '+big.speed+' '+cruise)
assert(Math.hypot(carrier.x-x0,carrier.z-z0)>500&&carrier.x===big.x,'Carrier deck did not move with the ship')
const {startRun,taxi}=await import('../src/runway.js')
const {aircraft}=await import('../src/vehicles.js')
const {neutral}=await import('../src/physics.js')
const jet={type:2,plane:aircraft.findIndex(a=>a.kind==='fighter'),aircraftPitch:true,hit:0};neutral(jet)
startRun(jet,'catapult')
assert(Math.hypot(jet.x-carrier.x,jet.z-carrier.z)<200&&jet.grounded,'Jet did not start on the moved carrier')
let t=0;while(jet.grounded&&t<15){taxi(jet,1/120,1,0,0);t+=1/120}
assert(!jet.crashed&&!jet.grounded,'Catapult launch from the moved carrier failed')
anchorAll()
console.log('Boats OK  ·  jet ski swell',(high-low).toFixed(2),'m, air',airborne,'frames, hump trim',hump.toFixed(3),', carrier coasting',big.speed.toFixed(1),'m/s')
