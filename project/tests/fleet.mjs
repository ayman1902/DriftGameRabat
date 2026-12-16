// Every aircraft must fly, take off from the runway and keep sane numbers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.rabatMap=JSON.parse(readFileSync('src/rabat.json','utf8'))
const ctx={scale(){},translate(){}},stub={getContext(){return ctx}}
globalThis.document={getElementById(){return stub},createElement(){return stub}}
globalThis.setTimeout=()=>0
const {places}=await import('../src/island.js')
const {aircraft}=await import('../src/vehicles.js')
const {p,keys,step,change,reset,airportStart}=await import('../src/sim.js')
const hold=(...codes)=>{keys.clear();codes.forEach(c=>keys.add(c))}
const run=seconds=>{for(let i=0;i<seconds*120;i++)step(1/120)}
for(const [i,a] of aircraft.entries()){
 change(2,i);p.runwayStart=null;reset(places[0])
 const x=p.x,z=p.z,y=p.y
 hold('KeyW');run(4)
 assert(!p.crashed&&[p.x,p.y,p.z,p.speed].every(Number.isFinite),a.name+' cruise')
 assert(Math.hypot(p.x-x,p.z-z)>(a.kind==='heli'?12:40),a.name+' did not move')
 if(a.kind==='heli'){
  hold('Space');run(3);assert(p.y>y+12,a.name+' climb')
  // Momentum: tilting forward builds speed, and it carries on when released.
  hold('KeyW');run(6);const fast=p.speed
  assert(fast>25&&p.pitch< -.25,a.name+' forward flight '+fast+' '+p.pitch)
  hold('KeyA');run(1.2)
  assert(Math.abs(p.side)>1.5&&p.bank>.15,a.name+' no drift or bank in a fast turn '+p.side+' '+p.bank)
  hold();run(1);assert(Math.hypot(p.speed,p.side)>fast*.6,a.name+' stopped like a car')
  hold();run(14);assert(Math.hypot(p.speed,p.side)<1.5,a.name+' did not come back to a hover')
  hold();run(8);assert(Math.abs(p.speed)<5,a.name+' did not settle into a hover '+p.speed)
  airportStart('departure');hold();run(1);assert(p.grounded&&!p.crashed,a.name+' pad')
  hold('Space');run(1);assert(p.grounded,a.name+' lifted before the rotor spooled up')
  run(7);assert(!p.grounded&&p.y>15,a.name+' lift off')
  hold('ShiftLeft');run(20);assert(p.grounded&&!p.crashed,a.name+' landing')
 }else{
  airportStart('departure')
  let t=0
  hold('KeyW')
  while(t<60&&p.grounded&&!p.crashed){
   if(p.warning.startsWith('ROTATE'))keys.add('ArrowDown')
   step(1/120);t+=1/120
  }
  assert(!p.grounded&&!p.crashed,a.name+' take-off')
  run(.6);hold('KeyW');run(4)
  assert(!p.crashed&&p.y>8,a.name+' climb out '+Math.round(p.y))
 }
 console.log('PASS',a.name)
}
