import * as T from 'three'
import {trafficModel} from './rides.js'
import {shade} from './art.js'
import {people,traffic,cityTime} from './city.js'
import {signals,lightOf} from './signals.js'
import {tracks,tramCars} from './tram.js'

const tops=[0x246f79,0xf4e5cc,0xc95536,0x333e68,0x8c4062,0xf4af44,0x487760,0x988572,0x1e2936,0x708fb0]
const trousers=[0x26384e,0x977b66,0x454247,0x222735,0x33547c]
const skin=[0xaa6b46,0xdb976b,0x834934,0xc18559,0x70422d]
const paint=[0xede6dd,0x57747f,0xe5e6df,0x233551,0xb62f28,0xbbc1bf,0xd3b177,0x354345]
// Every third car is a blue Rabat petit taxi.
const blue=0x1f86d8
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
 const posts=batch(new T.BoxGeometry(),lit,520),bulbs=batch(new T.BoxGeometry(),lights,480)
 // Rails: two steel ribbons along every track.
 const rail=[]
 for(const track of tracks)for(let i=1;i<track.length;i++){
  const [x,z]=track[i-1],[u,v]=track[i],d=Math.hypot(u-x,v-z)||1,nx=(v-z)/d,nz=(x-u)/d
  for(const side of [-.72,.72]){
   const a=side-.055,b=side+.055
   rail.push(x+nx*a,.118,z+nz*a,x+nx*b,.118,z+nz*b,u+nx*a,.118,v+nz*a,u+nx*a,.118,v+nz*a,x+nx*b,.118,z+nz*b,u+nx*b,.118,v+nz*b)
  }
 }
 const steel=new T.BufferGeometry()
 steel.setAttribute('position',new T.Float32BufferAttribute(rail,3))
 scene.add(new T.Mesh(steel,new T.MeshBasicMaterial({color:0x8d929c,side:T.DoubleSide})))
 const shell=batch(new T.BoxGeometry(),lit,260),panes=batch(new T.BoxGeometry(),lit,200)
 // The white carriages with their dark window band and coloured stripe.
 function drawTrams(p,range){
  for(const car of tramCars){
   if(Math.abs(car.x-p.x)>range||Math.abs(car.z-p.z)>range||shell.count>250)continue
   const {x,z,yaw:h,end}=car,f=-Math.sin(h),g=-Math.cos(h)
   draw(shell,x,1.72,z,h,0,2.4,2.55,6.4,0xf1f3f2)
   draw(shell,x,.42,z,h,0,2.28,.5,5.7,0x262a33)
   draw(shell,x,3.14,z,h,0,1.7,.3,4.6,0x8d949f)
   draw(panes,x,2.16,z,h,0,2.43,.98,5.7,0x16283a)
   draw(panes,x,1.3,z,h,0,2.44,.2,6.42,0x11968f)
   draw(panes,x,1.03,z,h,0,2.44,.09,6.42,0xd9443a)
   if(end){
    const ex=x+f*end*3.3,ez=z+g*end*3.3
    draw(shell,ex,1.3,ez,h,0,2.24,1.5,.5,0x11968f)
    draw(panes,ex,2.45,ez,h,0,2.1,1.05,.42,0x16283a)
    for(const side of [-.7,.7])draw(glow,ex+f*end*.27+Math.cos(h)*side,1.05,ez+g*end*.27-Math.sin(h)*side,h,0,.3,.17,.05,end>0?0xfff4cf:0xff3b30)
   }
   draw(shadow,x,.12,z,h,0,3.2,1,7.4,0xffffff)
  }
 }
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
 // A pole, a lamp head and a stop line on each road into a lit junction.
 const colours=[['red',0xff2a20,0x4a1512,3.78],['amber',0xffb21e,0x4a3310,3.46],['green',0x2fff7c,0x0d3d22,3.14]]
 function lightsNear(p,range){
  for(const signal of signals){
   if(Math.abs(signal.x-p.x)>range||Math.abs(signal.z-p.z)>range)continue
   for(const arm of signal.arms){
    if(posts.count>510||bulbs.count>470)return
    const {dx,dz}=arm,yaw=Math.atan2(dx,dz),rx=dz,rz=-dx
    const x=signal.x+dx*signal.radius,z=signal.z+dz*signal.radius
    const side=arm.w/2+.45,px=x+rx*side,pz=z+rz*side
    draw(posts,px,1.7,pz,yaw,0,.13,3.4,.13,0x2b3038)
    draw(posts,px,3.46,pz,yaw,0,.38,1.08,.28,0x14171d)
    draw(posts,x+rx*arm.w/4,.112,z+rz*arm.w/4,yaw,0,arm.w/2-.3,.012,.42,0xe9e7dd)
    const state=lightOf(signal,-dx,-dz,cityTime)
    for(const [name,on,off,y] of colours)draw(bulbs,px+dx*.15,y,pz+dz*.15,yaw,0,.22,.22,.04,state===name?on:off)
   }
  }
 }
 return (p,eco)=>{
  for(const m of batches)m.count=0
  if(p.type!==2||p.y<120)lightsNear(p,eco?150:260)
  drawTrams(p,eco?220:420)
  for(const a of traffic){
   const {id,x,z,yaw:h}=a
   if(Math.hypot(p.x-x,p.z-z)>(eco?185:320))continue
   const taxi=id%3===0,tint=taxi?blue:paint[id%paint.length],tall=!taxi&&id%5===1
   const height=tall?1.22:1,length=tall?1.064:id%4===1?.91:1
   for(const part of carParts)draw(part.mesh,x,.109,z,h,0,1,height,length,part.tint?tint:0xffffff)
   draw(shadow,x,.119,z,h,0,3.3,1,6.4,0xffffff)
   if(taxi){
    draw(boxes,x,1.64,z,h,0,.46,.17,.2,0xfdfcf4)
    draw(boxes,x+Math.sin(h)*.5,1.55,z+Math.cos(h)*.5,h,0,1.05,.05,.72,0x2b3038)
   }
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
