// Kicker ramps in the Drift Park. Each rises to a crest and falls away again,
// so it can be jumped from either end.
import {lotX,lotZ} from './island.js'

const ramp=(x,z,dx,dz,run,width,high)=>({x,z,dx,dz,run,half:width/2,high})
export const ramps=[
 ramp(lotX+2,lotZ+70,1,0,7,6,1.25),
 ramp(lotX+2,lotZ-68,1,0,9,6,1.9),
 ramp(lotX+92,lotZ+2,0,1,6,5.4,.9)
]
// Height of the ground above the flat road.
export function heightAt(x,z){
 for(const r of ramps){
  const u=x-r.x,v=z-r.z,s=u*r.dx+v*r.dz,t=v*r.dx-u*r.dz
  if(Math.abs(s)<r.run&&Math.abs(t)<r.half)return r.high*(1-Math.abs(s)/r.run)
 }
 return 0
}
