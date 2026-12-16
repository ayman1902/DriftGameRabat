// The navy off Rabat: the three carriers and the frigate escort, drawn from
// the same models the garage shows. A ship being sailed is drawn by the
// player's own model, so its anchored copy hides until the player leaves it.
import {SEA} from './sea.js'
import {carrier,skijump,lhd,escort} from './carrier.js'
import {shipOf} from './boats.js'
export function navy(scene,models,parked){
 const fleet=[[carrier,models.carrier],[skijump,models.skijump],[lhd,models.lhd],[escort,models.frigate]].map(([ship,model])=>{
  const group=model.clone();group.visible=true;scene.add(group)
  return {ship,group}
 })
 // Two jets parked beside each carrier's island.
 for(const [k,ship] of [[0,carrier],[1,skijump]])parked.forEach((jet,i)=>{
  const copy=jet.clone();copy.visible=true
  const top=ship.deck-SEA
  copy.position.set(ship.width-12,top+1.75,-48-i*24);copy.rotation.set(0,.75,0);fleet[k].group.add(copy)
 })
 return (camera,p)=>{
  const sailing=shipOf(p)
  for(const {ship,group} of fleet){
   group.position.set(ship.x,SEA,ship.z);group.rotation.set(0,ship.yaw,0)
   group.visible=ship!==sailing&&Math.hypot(camera.position.x-ship.x,camera.position.z-ship.z)<7000
  }
 }
}
