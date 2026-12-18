import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const ctx={scale(){},translate(){}},stub={getContext(){return ctx}}
globalThis.document={getElementById(){return stub},createElement(){return stub}}
globalThis.setTimeout=()=>0
const {data,obstacle,practice,places}=await import('../src/island.js')
for(const [n,q] of data.buildings)obstacle(q,n*3.35)
const {p,keys,step,change,reset,airportStart}=await import('../src/sim.js')
function hold(...codes){keys.clear();codes.forEach(c=>keys.add(c))}
function run(seconds,hz=120){for(let i=0;i<seconds*hz;i++)step(1/hz)}
const {Scene}=await import('three')
const {squadron,crossed,course}=await import('../src/squadron.js')
const {strip,airport}=await import('../src/runway.js')
const scene=new Scene(),pilot=squadron(scene,p,[],()=>{})
const a={along:0,side:0,y:400},b={along:40,side:22,y:400}
assert.equal(crossed(a,b,[20,11,400],1),1)
assert.equal(crossed(a,b,[20,13,400],1),-1)
assert.equal(crossed(b,a,[20,11,400],1),0)
for(const plane of [0,8]){
 let missed=false
 change(2,plane)
 for(const mode of [0,1,1,2]){
  hold()
  if(mode===2)airportStart('approach')
  else reset(places[0])
  const race=mode===1&&missed
  pilot.start(mode)
  for(let i=0;i<90*120;i++){
   if(p.grounded)hold('KeyS')
   if(race&&i%6===0){
    const at=strip(p.x,p.z)
    const target=course.find(g=>g[0]>at.along+300)||course.at(-1)
    const drift=Math.sin(airport.yaw-p.yaw)*p.speed
    const error=(target[1]-at.side)*p.speed/Math.max(180,target[0]-at.along)-drift
    hold()
    if(Math.abs(error)>1)keys.add(error>0?'ArrowRight':'ArrowLeft')
    const climb=(target[2]-p.y)*p.speed/Math.max(180,target[0]-at.along)-p.climb
    if(Math.abs(climb)>3)keys.add((climb>0)===!!p.aircraftPitch?'ArrowDown':'ArrowUp')
   }
   step(1/120)
   pilot.update(1/120)
   if(/BEST|IMPACT|MISSED|TIME UP/.test(stub.textContent))break
  }
  assert.match(stub.textContent,mode===1&&!race?/MISSED GATE/:/BEST/)
  if(mode===2)assert(p.grounded&&!p.crashed&&p.speed<.5)
  assert(p.bodyFrame||p.grounded)
  if(mode===1)missed=true
  pilot.stop()
  assert.equal(p.engineLoss,0)
 }
}
assert.match(pilot.title,/Ace/)
const {shiftGear}=await import('../src/roadPhysics.js')
change(0,0);reset(practice);hold('KeyW')
p.manual=true;run(5)
assert.equal(p.gear,1)
assert(shiftGear(p,1))
assert(!shiftGear(p,-1))
run(4)
assert.equal(p.gear,2)
assert(!shiftGear(p,-1),'Over-rev downshift')
// Recenter before braking so we stay inside the test pad.
p.x=practice[1];p.z=practice[2]
hold('KeyS');run(6)
assert.equal(p.speed,0)
assert(shiftGear(p,-1))
console.log('F-22 and Su-35 school, sprint, missed gates, emergency landings, rank and manual gearbox passed')
