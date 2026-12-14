import * as T from 'three'
import {gps} from './streets.js'

// Sample by distance along the current polyline so short GPS edges never
// clump the road markers together. One draw call for the visible arrows.
export function guide(scene){
 const geometry=new T.BufferGeometry(),verts=[]
 for(const side of [-1,1]){
  const x=side*.81
  verts.push(0,0,-.62,x,0,.17,x,0,.49,0,0,-.62,x,0,.49,0,0,-.26)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 const arrows=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
  color:0xff73d3,transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }),16)
 arrows.frustumCulled=false
 scene.add(arrows)
 const pose=new T.Object3D()
 return (p,visible)=>{
  arrows.visible=!!gps.goal&&visible&&p.type!==2
  if(!arrows.visible)return
  const list=gps.path
  arrows.count=0
  let gap=null
  for(let i=Math.max(1,gps.index);i<list.length&&arrows.count<16;i++){
   const a=list[i-1],b=list[i]
   const dist=Math.hypot(b.x-a.x,b.z-a.z)
   if(dist<.01)continue
   const dx=(b.x-a.x)/dist,dz=(b.z-a.z)/dist
   const from=i===gps.index?Math.max(0,Math.min(dist,(p.x-a.x)*dx+(p.z-a.z)*dz)):0
   if(gap===null)gap=7+(a.left-from-7+16)%8
   for(;gap+from<dist&&arrows.count<16;gap+=8){
    pose.position.set(a.x+dx*(gap+from),.129,a.z+dz*(gap+from))
    pose.rotation.y=Math.atan2(-dx,-dz)
    pose.updateMatrix()
    arrows.setMatrixAt(arrows.count++,pose.matrix)
   }
   gap-=dist-from
  }
  arrows.instanceMatrix.needsUpdate=true
 }
}
