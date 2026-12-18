// The navy off Rabat. Three carriers you can sail and fly from, and a frigate
// with a helipad. Ship coordinates: x to starboard, z to the stern.
// The carriers move: x, z and yaw change while the player sails one, and
// every deck, wire and catapult below follows the ship.
import {SEA} from './sea.js'
// A supercarrier (catapults and wires), 333 m like the largest real ones.
export const carrier={name:'Aircraft carrier',key:'carrier',x:-3300,z:-1900,yaw:Math.PI*.3,
 deck:SEA+18,half:165,width:37,
 // What stands on the water, as [left, right, bow, stern, top].
 solids:[[-37,37,-165,165,SEA+18],[24,36,18,72,SEA+42]],
 lane:-9,catapult:8,wires:[92,106,120,134]}
// A ski-jump carrier: no catapult, the jets run up a ramp at the bow that
// leaves them climbing at about 13 degrees (slope 2*rise/length at the lip).
export const skijump={name:'Ski-jump carrier',key:'skijump',x:-4200,z:-2600,yaw:Math.PI*.42,
 deck:SEA+17,half:142,width:33,ramp:[-142,-110,3.7],
 solids:[[-33,33,-142,142,SEA+17],[20,31,8,62,SEA+40]],
 lane:-4,start:45,wires:[78,92,106,120]}
// The ramp as thin slices, each as high as the curve at its aft (lower) end,
// so nothing solid ever stands above the surface a jet rolls up.
{
 const [bow,end,rise]=skijump.ramp,n=16,step=(end-bow)/n
 for(let i=0;i<n;i++){
  const fore=bow+i*step,aft=fore+step,t=(end-aft)/(end-bow)
  skijump.solids.push([-14,14,fore,aft,skijump.deck+rise*t*t])
 }
}
// An amphibious helicopter carrier with six landing spots.
export const lhd={name:'Helicopter carrier',key:'lhd',x:-3600,z:-3400,yaw:Math.PI*.36,
 deck:SEA+16,half:100,width:16,
 solids:[[-16,16,-100,100,SEA+16],[9,15.5,-22,30,SEA+34]],
 spots:[-70,-42,-14,14,42,70]}
export const escort={name:'Frigate',key:'escort',x:-2350,z:-1150,yaw:Math.PI*.3,
 solids:[[-9,9,33,71,SEA+6.6],[-8.5,8.5,-30,33,SEA+13],[-6,6,-65,-30,SEA+9.4]]}
export const ships=[carrier,skijump,lhd,escort]
// Decks a fighter can take off from and land on.
export const flightDecks=[carrier,skijump]
export const shipByKey=k=>ships.find(s=>s.key===k)
// Each ship's anchorage, to put it back after a new game.
const anchors=ships.map(s=>[s.x,s.z,s.yaw])
export function anchorAll(){ships.forEach((s,i)=>[s.x,s.z,s.yaw]=anchors[i])}
export function local(ship,x,z){
 const s=Math.sin(ship.yaw),c=Math.cos(ship.yaw),dx=x-ship.x,dz=z-ship.z
 return [dx*c-dz*s,dx*s+dz*c]
}
export function world(ship,lx,lz){
 const s=Math.sin(ship.yaw),c=Math.cos(ship.yaw)
 return {x:ship.x+lx*c+lz*s,z:ship.z-lx*s+lz*c}
}
// Height of whatever part of a ship is under this point, or 0 for none.
// skip leaves out the ship the player is sailing.
export function shipTop(x,z,skip=null){
 let top=0
 for(const ship of ships){
  if(ship===skip||Math.abs(x-ship.x)>200||Math.abs(z-ship.z)>200)continue
  const [lx,lz]=local(ship,x,z)
  for(const [a,b,c,d,h] of ship.solids)if(lx>=a&&lx<=b&&lz>=c&&lz<=d&&h>top)top=h
 }
 return top
}
// The flight deck under this point, if any.
export let navyEnabled=true
export function disableNavy(){navyEnabled=false}
export function deckUnder(x,z){
 if(!navyEnabled)return null
 for(const ship of flightDecks){
  if(Math.abs(x-ship.x)>200||Math.abs(z-ship.z)>200)continue
  const [lx,lz]=local(ship,x,z)
  if(Math.abs(lx)<=ship.width&&Math.abs(lz)<=ship.half)return ship
 }
 return null
}
export function onDeck(x,z,ship=carrier){
 const [lx,lz]=local(ship,x,z)
 return Math.abs(lx)<=ship.width&&Math.abs(lz)<=ship.half
}
// Deck height along the ship, including the ski-jump ramp, and its slope.
export function deckHeight(ship,lz){
 if(!ship.ramp)return [ship.deck,0]
 const [bow,end,rise]=ship.ramp
 if(lz>end)return [ship.deck,0]
 // A circular-arc ramp: flat where it starts, steepest at the bow.
 const t=Math.min(1,(end-lz)/(end-bow))
 return [ship.deck+rise*t*t,2*rise*t/(end-bow)]
}
