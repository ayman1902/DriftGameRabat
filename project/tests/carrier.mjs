// A fighter is thrown off the catapult and catches a wire coming back; a
// helicopter settles on the frigate's helipad.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const {startRun,taxi,contactAir,roof}=await import('../src/runway.js')
const {carrier,skijump,escort,world,local,deckHeight,shipTop}=await import('../src/carrier.js')
const {SEA}=await import('../src/sea.js')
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
// The ski-jump ramp: nothing solid stands above its curved surface, and a
// fighter holding W rolls up it and flies off the bow.
for(let lz=skijump.ramp[0];lz<=skijump.ramp[1]+2;lz+=.25){
 const at=world(skijump,skijump.lane,lz)
 assert(shipTop(at.x,at.z)<=deckHeight(skijump,lz)[0]+1e-6,'Ramp solid above the ski-jump curve at '+lz)
}
for(const plane of fighters){
 const p={type:2,plane,aircraftPitch:true,hit:0};neutral(p)
 startRun(p,'skijump')
 assert(p.grounded&&p.deck&&!p.catapult)
 let t=0,step=0,last=p.flightPath
 while(p.grounded&&!p.crashed&&t<20){
  taxi(p,dt,1,0,0);t+=dt
  step=Math.max(step,Math.abs(p.flightPath-last));last=p.flightPath
 }
 assert(!p.crashed&&!p.grounded,aircraft[plane].name+' ski jump')
 // About 13 degrees off the lip, with the nose already there on the ramp.
 assert(p.flightPath>.19&&p.flightPath<.25,aircraft[plane].name+' left the ski jump at '+(p.flightPath*57.3).toFixed(1)+' degrees')
 assert(step<.01,aircraft[plane].name+' pitch jumped '+step.toFixed(3)+' rad in one frame on the ski jump')
 const top=p.y
 for(let i=0;i<240;i++)wings(p,dt,1,0,0,0)
 assert(!p.crashed&&p.y>top,aircraft[plane].name+' sank after the ski jump')
}
// The bridge view of each carrier stands in the open, in front of its island,
// high above the deck so the deck and the bow are in view.
{
 const {boats}=await import('../src/vehicles.js')
 const {shipByKey}=await import('../src/carrier.js')
 for(const b of boats.filter(b=>b.ship)){
  const ship=shipByKey(b.ship),[up,aft,side=0]=b.eye
  for(const [l,r,f,a,top] of ship.solids.slice(1)){
   const dx=Math.max(l-side,0,side-r),dz=Math.max(f-aft,0,aft-a)
   assert(Math.hypot(dx,dz)>1.5||SEA+up>top+1.5,b.name+' bridge eye is inside or against the island')
  }
  assert(up>ship.deck-SEA+12&&aft>-ship.half&&aft<ship.half,b.name+' bridge eye is not above the deck')
 }
}
// Every helicopter's deck-landing start is a short approach just off the
// helicopter carrier's stern: ease forward, come down, and it is on the deck.
// Coming straight down there instead puts it in the sea, which is a ditching.
{
 const {lhd}=await import('../src/carrier.js')
 for(const [i,a] of aircraft.entries()){
  if(a.kind!=='heli')continue
  const h={type:2,plane:i,aircraftPitch:true,hit:0};neutral(h)
  startRun(h,'trap')
  const [lx,lz]=local(lhd,h.x,h.z)
  assert(lz>lhd.half&&lz<lhd.half+30&&h.y<lhd.deck+20,a.name+' deck-landing start is not close to the stern ('+Math.round(lz)+' m)')
  let t=0
  for(;t<3;t+=dt)heliFlight(h,dt,{ahead:.5,turn:0,lift:0,strafe:0})
  for(;t<40&&!h.grounded&&!h.crashed;t+=dt)heliFlight(h,dt,{ahead:0,turn:0,lift:-.6,strafe:0})
  assert(h.grounded&&!h.crashed&&Math.abs(h.y-lhd.deck-a.perf.height)<.01,a.name+' did not land on the helicopter carrier')
  const d={type:2,plane:i,aircraftPitch:true,hit:0};neutral(d)
  startRun(d,'trap')
  for(let k=0;k<40*120&&!d.grounded&&!d.crashed;k++)heliFlight(d,dt,{ahead:0,turn:0,lift:-.6,strafe:0})
  assert(d.crashed&&!d.grounded,a.name+' settled on the open sea instead of ditching')
 }
}
const heli=aircraft.findIndex(a=>a.kind==='heli')
const h={type:2,plane:heli,aircraftPitch:true,hit:0};neutral(h)
startRun(h,'trap')
Object.assign(h,world(escort,0,53),{y:14})
assert(roof(h.x,h.z)>3,'No helipad under the helicopter')
for(let i=0;i<40*120&&!h.grounded&&!h.crashed;i++)heliFlight(h,dt,{ahead:0,turn:0,lift:-.6,strafe:0})
assert(h.grounded&&!h.crashed&&h.y>3,'Helicopter did not land on the frigate')
console.log('Carrier and helipad OK',fighters.length,'fighters, helicopter at',h.y.toFixed(1),'m, stopped',Math.round(local(carrier,h.x,h.z)[0]))
