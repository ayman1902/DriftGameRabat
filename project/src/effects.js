import {craft} from './vehicles.js'
import * as T from 'three'
import {glow} from './art.js'
import {nearby} from './island.js'

// Recycle the same small pool for tire smoke and wingtip vapor.
export function effects(scene){
 const orientation=new T.Quaternion(),angles=new T.Euler()
 const pool=Array.from({length:64},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false}))
  s.visible=false;scene.add(s)
  return s
 })
 let n=0,elapsed=0
 return (dt,p)=>{
  const fly=p.type===2,sliding=p.scrub>.44&&Math.abs(p.speed)>7
  elapsed+=dt
  if(elapsed>.021&&(fly&&(p.loadG>1.6||p.boost)||sliding)){
   elapsed=0
   for(const sign of [-1,1]){
    const s=pool[n++%pool.length]
    s.visible=true;s.age=0;s.vapor=fly
    s.material.color.set(fly?0xb7eeff:0xffe4d3)
    const tip=fly?craft(p).tip:null
    s.position.set(sign*(fly?tip[0]:p.type===1?.12:.94),fly?tip[1]:.12,fly?tip[2]:p.type===1?.91:1.6)
      .applyQuaternion(p.frame||orientation.setFromEuler(angles.set(p.pitch,p.yaw,p.bank,'YXZ')))
    s.position.x+=p.x;s.position.y+=p.y;s.position.z+=p.z
   }
  }
  for(const s of pool){
   if(!s.visible)continue
   s.age+=dt*(s.vapor?1.85:1.36)
   if(s.age>=1){s.visible=false;continue}
   s.position.y+=dt*(s.vapor?.05:.87)
   s.material.opacity=(1-s.age)*(s.vapor?.64:.77)
   s.scale.setScalar(s.vapor?3+s.age*4:1.4+s.age*3.7)
  }
 }
}
// Shorten the chase camera when backing up to a city building.
export function avoidWalls(camera,p){
 if(p.type===2)return
 let dx=camera.position.x-p.x,dz=camera.position.z-p.z
 let safe=1
 for(const b of nearby(p.x,p.z)){
  if(p.x<b.l-14||p.x>b.r+14||p.z<b.k-14||p.z>b.f+14)continue
  const a=(b.l-.54-p.x)/(dx||1e-8),c=(b.r+.54-p.x)/(dx||1e-8)
  const d=(b.k-.54-p.z)/(dz||1e-8),e=(b.f+.54-p.z)/(dz||1e-8)
  const near=Math.max(Math.min(a,c),Math.min(d,e))
  if(near>0&&near<Math.min(safe,Math.max(a,c),Math.max(d,e)))safe=near
 }
 if(safe<1){
  camera.position.x=p.x+safe*dx;camera.position.z=p.z+safe*dz
  camera.rotation.x-=.9*(1-safe)
 }
}

// Two continuous tread ribbons, stored in a fixed GPU buffer.
export function tireMarks(scene){
 const size=1500,geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(size*36),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos)
 const strip=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x161618,side:T.DoubleSide,transparent:true,opacity:.51,depthWrite:false}))
 strip.frustumCulled=false;scene.add(strip)
 let index=0,prev=null
 return p=>{
  if(p.type!==0||p.off||p.scrub<.45||p.speed<6){prev=null;return}
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  const q=[-1.06,-.84,.84,1.06].map(r=>[p.x+r*c+1.46*s,.113,p.z-r*s+1.46*c])
  if(prev){
    const distance=Math.hypot(q[0][0]-prev[0][0],q[0][2]-prev[0][2])
    if(distance<.28)return
    if(distance<6){
      let k=index*36
      for(let j of [0,2]){
       for(const v of [q[j],q[j+1],prev[j],prev[j],prev[j+1],q[j+1]]){
        pos.array.set(v,k);k+=3
       }
      }
      pos.addUpdateRange(index*36,36)
      pos.needsUpdate=true;index=(index+1)%size
    }
  }
  prev=q
 }
}
