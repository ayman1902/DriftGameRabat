import assert from 'node:assert/strict'
import {aircraft} from '../src/vehicles.js'
import {neutral} from '../src/roadPhysics.js'
import {sportFlight} from '../src/aerobatics.js'
import {controlSets} from '../src/menus.js'

const energy=p=>p.y+p.speed**2/(2*9.81)
function simulate(plane,pull,throttle,gamma=0,hz=120){
 const p={plane,type:2,x:0,y:1700,z:0,speed:150,bank:0,yaw:0}
 neutral(p)
 p.flightPath=gamma
 p.throttle=p.lever=throttle
 const start=energy(p)
 let measured=0
 for(let i=0;i<hz;i++){
  const before=energy(p)
  sportFlight(p,1/hz,0,0,pull,0)
  if(!throttle)assert(energy(p)<before,'Unpowered flight gained total energy')
  // Compare the filtered HUD value against observed speed and altitude.
  measured+=((energy(p)-before)*hz-measured)*(1-Math.exp(-5/hz))
  assert(Math.abs(p.energyRate-measured)<1e-6,'Energy display disagrees with flight path')
 }
 return {...p,change:energy(p)-start}
}
let count=0
for(const [index,jet] of aircraft.entries()){
 if(jet.kind!=='fighter')continue
 count++
 const cruise=simulate(index,0,.5),pull=simulate(index,1,.5)
 assert(pull.y>cruise.y+12&&pull.change<cruise.change-15,jet.name+' should lose energy in a hard pull')
 assert(pull.energyRate<0&&simulate(index,0,1).energyRate>0)
 const dive=simulate(index,0,0,-.6),climb=simulate(index,0,0,.6)
 assert(dive.speed>150&&climb.speed<150)
 assert(Math.abs(simulate(index,1,.5,0,240).speed-pull.speed)<.15)
}
assert(count>0)
const jetKeys=bomber=>controlSets(true,bomber).fighter[1].map(([key])=>key)
assert(jetKeys(false).includes('Z')&&!jetKeys(true).includes('Z'))
console.log('Verified climb, dive, sustained pull and power recovery for',count,'fighters')
