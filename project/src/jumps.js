// The ramps as they are drawn.
import * as T from 'three'
import {Batch} from './art.js'
import {ramps} from './ramps.js'
export function jumps(scene){
 const b=new Batch()
 for(const {x,z,dx,dz,run,half,high} of ramps){
  const at=(s,t,y)=>[x+s*dx-t*dz,.082+y,z+s*dz+t*dx]
  for(const way of [-1,1]){
   // The deck in warning stripes, with closed sides.
   const slats=8
   for(let i=0;i<slats;i++){
    const u=i/slats,v=(i+1)/slats,s0=way*run*(1-u),s1=way*run*(1-v)
    b.quad(at(s0,-half,high*u),at(s0,half,high*u),at(s1,half,high*v),at(s1,-half,high*v),i%2?0xf2b632:0x2a2c31)
   }
   for(const t of [-half,half]){
    b.tri(at(way*run,t,0),at(0,t,0),at(0,t,high),0x8a3227)
    for(const e of [-1,1])b.quad(at(way*run,t+e*.09,.02),at(0,t+e*.09,high+.02),at(0,t,high+.03),at(way*run,t,.03),0xf4f0e6)
   }
  }
 }
 const mesh=b.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.castShadow=mesh.receiveShadow=true
 scene.add(mesh)
}
