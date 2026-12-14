import * as T from 'three'
import {trafficModel} from './rides.js'
import {shade} from './art.js'
import {people,traffic} from './city.js'

const tops=[0x246f79,0xf4e5cc,0xc95536,0x333e68,0x8c4062,0xf4af44,0x487760,0x988572,0x1e2936,0x708fb0]
const trousers=[0x26384e,0x977b66,0x454247,0x222735,0x33547c]
const skin=[0xaa6b46,0xdb976b,0x834934,0xc18559,0x70422d]
const paint=[0x2169a4,0xede6dd,0x57747f,0xe5e6df,0x233551,0xb62f28,0xbbc1bf,0xd3b177,0x354345,0x2169a4]
// Each limb type shares a draw call across the crowd, including the walking poses.
export function cityView(scene){
 const batches=[],matrix=new T.Matrix4(),rot=new T.Quaternion(),euler=new T.Euler(),pos=new T.Vector3(),size=new T.Vector3(),color=new T.Color()
 function batch(geo,mat,capacity){
  const m=new T.InstancedMesh(geo,mat,capacity)
  m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(m);batches.push(m)
  return m
 }
 function draw(m,x,y,z,yaw,pitch,sx,sy,sz,tint){
  pos.set(x,y,z);rot.setFromEuler(euler.set(pitch,yaw,0,'YXZ'));size.set(sx,sy,sz)
  matrix.compose(pos,rot,size)
  m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,color.set(tint))
 }
 const lit=new T.MeshLambertMaterial(),lights=new T.MeshBasicMaterial()
 const oval=batch(new T.SphereGeometry(.5,9,6),lit,1120)
 const limb=batch(new T.CylinderGeometry(.47,.38,1,7),lit,860)
 const boxes=batch(new T.BoxGeometry(),lit,380),glow=batch(new T.BoxGeometry(),lights,128)
 const shadeMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
 const shadow=batch(new T.PlaneGeometry().rotateX(-Math.PI/2),shadeMat,128)
 const source=trafficModel(0xffffff)
 const carParts=source.children.map(m=>({tint:m.material===source.children[0].material,mesh:batch(m.geometry,m.material,64)}))
 for(const part of carParts)part.mesh.receiveShadow=true
 function person(a){
  const {x,z,style:i,yaw:h,size:s}=a,c=Math.cos(h),n=Math.sin(h)
  const step=a.walking?Math.sin(a.phase):0,high=.045+Math.abs(step)*.027
  const face=skin[(i*7+Math.floor(i/5))%skin.length],shirt=tops[i%10],leg=trousers[Math.floor(i/3)%5]
  const coat=i%4===0,scarf=i%5===1
  function part(model,u,y,v,w,height,d,pitch,tint){
   draw(model,x+(c*u+n*v)*s,high+y*s,z+(c*v-n*u)*s,h,pitch,w*s,height*s,d*s,tint)
  }
  function segment(u,y,v,endY,endZ,w,tint){
    part(limb,u,(y+endY)*.5,(v+endZ)*.5,w,Math.hypot(y-endY,v-endZ)+.042,w,Math.atan2(v-endZ,y-endY),tint)
  }
  part(oval,0,1.23,0,.424,.65,.29,.025,shirt)
  part(limb,0,1.16,0,.415,.49,.285,0,shirt)
  part(oval,0,.964,0,.395,.245,.277,0,coat?shirt:leg)
  part(limb,0,1.51,-.022,.147,.155,.147,0,face)
  part(oval,0,1.67,-.027,.228,.293,.245,.05,face)
  part(oval,0,1.762,-.006,.251,.178,.27,0,scarf?leg:0x2c201c)
  if(scarf||i%4===1)part(oval,0,1.596,.064,.255,.327,.181,0,scarf?leg:0x30221c)
  if(coat)part(limb,0,.84,0,.49,.55,.37,Math.PI,shirt)
  for(const side of [-1,1]){
   const swing=step*side,hip=.102*side
   const knee=.43*swing,ankle=.48*swing-.56*Math.max(0,-Math.cos(a.phase)*side)*(a.walking?1:0)
   const ky=.959-.443*Math.cos(knee),kz=-.443*Math.sin(knee)
   const ay=ky-.442*Math.cos(ankle),az=kz-.442*Math.sin(ankle)
   segment(hip,.96,0,ky,kz,.181,leg)
   segment(hip,ky,kz,ay,az,.14,leg)
   part(oval,hip,ay-.026,az-.049,.138,.11,.245,.05,0x24222b)
   const arm=side*.215,ey=1.4-.301*Math.cos(.46*swing),ez=.301*Math.sin(.46*swing)
   const wy=ey-.277*Math.cos(.51*swing-.31),wz=ez+.277*Math.sin(.51*swing-.31)
   part(oval,arm*.88,1.382,0,.151,.192,.169,0,shirt)
   segment(arm,1.399,0,ey,ez,.136,shirt)
   segment(arm,ey,ez,wy,wz,.108,i%3?shirt:face)
   part(oval,arm,wy-.047,wz,.093,.142,.098,0,face)
  }
  draw(shadow,x,.103,z,h,0,1.11*s,1,1.33*s,0xffffff)
 }
 return (p,eco)=>{
  for(const m of batches)m.count=0
  for(const a of traffic){
   const {id,x,z,yaw:h}=a
   if(Math.hypot(p.x-x,p.z-z)>(eco?185:320))continue
   const tint=paint[id%paint.length],taxi=tint===paint[0],tall=!taxi&&id%3===0
   const height=tall?1.22:1,length=tall?1.064:id%4===1?.91:1
   for(const part of carParts)draw(part.mesh,x,.109,z,h,0,1,height,length,part.tint?tint:0xffffff)
   draw(shadow,x,.119,z,h,0,3.3,1,6.4,0xffffff)
   if(taxi)draw(boxes,x,1.63,z,h,0,.43,.165,.223,0xfff2cb)
   if(a.braking)for(const side of [-1,1]){
    const f=Math.sin(h),g=Math.cos(h)
    draw(glow,x+g*.64*side+f*2.17*length,.109+.665*height,z-f*.64*side+g*2.17*length,h,0,.52,.16,.046,0xff8164)
   }
  }
  if(p.type!==2||p.y<80)for(const a of people)if(Math.hypot(p.x-a.x,p.z-a.z)<(eco?65:118))person(a)
  for(const m of batches){
   m.visible=m.count>0
   if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
 }
}
