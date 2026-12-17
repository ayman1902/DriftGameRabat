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
// Leaning in a turn, on a flat sea: positive bank is the left side down, as
// the model is drawn. Fast boats lean into a left turn, ships heel slightly
// out of it, and nothing leans further than a real hull would.
{
 const state=sea.state;sea.state=0
 const {heelLimit}=await import('../src/boats.js')
 for(const [name,into,most] of [['Offshore 44',1,.27],['Atlas Wave',1,.44],['Frigate 701',-1,.09],['Supercarrier',-1,.09]]){
  const q={type:3,boat:index(name),hit:0};launch(q)
  Object.assign(q,{x:-6000,z:-6000})
  const b=boats[q.boat]
  run(q,b.len>40?120:8,1,0)
  let peak=0,sum=0
  for(let i=0;i<(b.len>40?60:3)*120;i++){sail(q,1/120,1,1,false,0);peak=Math.max(peak,Math.abs(q.bank));sum+=q.bank}
  assert(Math.sign(sum)===into,name+' leans the wrong way in a turn: '+q.bank.toFixed(3))
  assert(peak<=most&&peak<=heelLimit(b)+1e-9&&peak>.004,name+' leans '+peak.toFixed(3)+' rad in a turn')
 }
 sea.state=state;anchorAll()
}
// The wake starts at the stern, fades to clear water at its edges and rides
// the swell instead of a flat sheet at sea level.
{
 const {wake}=await import('../src/boats.js')
 const {waveAt}=await import('../src/sea.js')
 let mesh;const foam=wake({add:m=>mesh=m})
 const q={type:3,boat:5,hit:0};launch(q)
 for(let i=0;i<6*60;i++){sail(q,1/60,1,0,false,0);foam(q,1/60)}
 const pos=mesh.geometry.attributes.position.array,col=mesh.geometry.attributes.color.array,b=boats[5]
 const K=pos.length/3/70,sx=q.x+Math.sin(q.yaw)*b.len*.45,sz=q.z+Math.cos(q.yaw)*b.len*.45,mid=(K-1)/2
 assert(mesh.visible&&Math.hypot(pos[mid*3]-sx,pos[mid*3+2]-sz)<.01,'Wake does not start at the stern')
 assert(col[3]===0&&col[(K-1)*4+3]===0&&col[mid*4+3]>.1,'Wake edges are not soft')
 let tail=0;for(let i=0;i<70;i++)if(col[(i*K+mid)*4+3]>0)tail=i
 assert(tail>20&&col[(tail*K+mid)*4+3]<.35*col[mid*4+3],'Wake does not fade along its length')
 for(let i=0;i<pos.length;i+=3)if(col[i/3*4+3]>0)assert(Math.abs(pos[i+1]-(SEA+waveAt(pos[i],pos[i+2])+.3))<1e-6,'Wake does not follow the waves')
}
console.log('Boats OK  ·  jet ski swell',(high-low).toFixed(2),'m, air',airborne,'frames, hump trim',hump.toFixed(3),', carrier coasting',big.speed.toFixed(1),'m/s')

// With both pedals held the shaft idles and the boat stops on either
// side of zero. Astern remains available on a separate reverse command.
for(const boat of [0,3,4,5]){
 const p={type:3,boat,hit:0};launch(p)
 Object.assign(p,{x:-6500,z:-5500,yaw:0})
 run(p,2,1,0)
 assert(p.speed>0&&p.shaft>0)
 run(p,6,-2,0)
 assert.equal(p.speed,0)
 run(p,2,-1,0)
 assert(p.speed<0)
 run(p,6,-2,0)
 assert.equal(p.speed,0)
}
// A submarine approaching the mapped shore must stop below the surface.
launch(sub)
Object.assign(sub,{x:0,z:-3000,yaw:Math.PI,dive:30,y:SEA-30,speed:10})
let blocked=false
for(let i=0;i<120*900;i++){
 sail(sub,1/120,1,0,false,0)
 assert(!onLand(sub.x,sub.z))
 if(sub.speed<=0){blocked=true;break}
}
assert(blocked,'The submerged hull passed the shore')
