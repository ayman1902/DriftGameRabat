import {craft} from './vehicles.js'
import * as T from 'three'
import {paint} from './art.js'
import {nearby,inside} from './island.js'

// Recycle the same small pool for tire smoke and wingtip vapor.
export function effects(scene){
 const orientation=new T.Quaternion(),angles=new T.Euler()
 // A soft, lumpy puff so tyre smoke billows instead of glowing.
 const puff=paint(128,128,c=>{
  for(let i=0;i<26;i++){
   const a=i*2.4,d=38*Math.sqrt(i/26),x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=24-i*.35
   const g=c.createRadialGradient(x,y,1,x,y,r)
   g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(235,235,238,.22)');g.addColorStop(1,'rgba(235,235,238,0)')
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
 })
 const pool=Array.from({length:180},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false}))
  s.visible=false;scene.add(s)
  return s
 })
 let n=0,elapsed=0,smoking=0
 return (dt,p)=>{
  const fly=p.type===2,sliding=p.burnout||p.scrub>.36&&Math.abs(p.speed)>5
  // Wet roads throw spray off the back wheels at speed.
  const spray=!fly&&p.type!==3&&p.wet&&!sliding&&Math.abs(p.speed)>13
  elapsed+=dt
  if(elapsed>.019&&(fly&&(p.loadG>1.6||p.boost)||sliding||spray)){
   elapsed=0
   for(const sign of [-1,1]){
    const s=pool[n++%pool.length]
    s.visible=true;s.age=0;s.vapor=fly
    s.material.color.set(fly?0xb7eeff:p.off?0xd9bd92:0xf1eeea)
    s.material.rotation=Math.random()*6.28
    s.heat=fly?1:spray?Math.min(.5,Math.abs(p.speed)*.009):Math.min(1,(p.scrub-.4)*1.8)*(p.wet?.45:1)
    s.drift=[(Math.random()-.5)*1.6,(Math.random()-.5)*1.6]
    const tip=fly?craft(p).tip:null
    s.position.set(sign*(fly?tip[0]:p.type===1?.12:.94),fly?tip[1]:.2,fly?tip[2]:p.type===1?.91:1.6)
      .applyQuaternion(p.frame||orientation.setFromEuler(angles.set(p.pitch,p.yaw,p.bank,'YXZ')))
    s.position.x+=p.x;s.position.y+=p.y;s.position.z+=p.z
   }
  }
  // A car that has taken hard knocks smokes from the bonnet until reset.
  smoking+=dt
  if(!fly&&p.damage>1&&smoking>.2-p.damage*.035){
   smoking=0
   const s=pool[n++%pool.length]
   s.visible=true;s.age=0;s.vapor=false;s.material.color.set(0x45464b)
   s.heat=Math.min(1,p.damage*.4);s.drift=[(Math.random()-.5)*.7,(Math.random()-.5)*.7]
   const ahead=p.type===1?.5:1.55
   s.position.set(p.x-Math.sin(p.yaw)*ahead,p.y+.75,p.z-Math.cos(p.yaw)*ahead)
  }
  for(const s of pool){
   if(!s.visible)continue
   s.age+=dt*(s.vapor?1.85:.6)
   if(s.age>=1){s.visible=false;continue}
   s.position.y+=dt*(s.vapor?.05:.9*(1-s.age*.6))
   if(!s.vapor){s.position.x+=dt*s.drift[0];s.position.z+=dt*s.drift[1];s.material.rotation+=dt*s.drift[0]*.4}
   s.material.opacity=s.vapor?(1-s.age)*.64:Math.min(1,s.age*7)*(1-s.age)**1.4*.55*s.heat
   s.scale.setScalar(s.vapor?3+s.age*4:.9+Math.sqrt(s.age)*4.4)
  }
 }
}
// Shorten the chase camera when backing up to a city building.
// Keep the chase camera out of buildings. Only a wall that really stands
// between the car and the camera (its outline, not its bounding box) pulls
// the camera in; it eases back out instead of snapping.
let pulled=1
export function avoidWalls(camera,p,dt=1/60){
 if(p.type>=2){pulled=1;return}
 const dx=camera.position.x-p.x,dz=camera.position.z-p.z,top=camera.position.y
 const lx=Math.min(p.x,p.x+dx),hx=Math.max(p.x,p.x+dx),lz=Math.min(p.z,p.z+dz),hz=Math.max(p.z,p.z+dz)
 let safe=1
 for(const b of nearby(p.x,p.z)){
  if(b.h<top-.3||b.r<lx-.6||b.l>hx+.6||b.f<lz-.6||b.k>hz+.6)continue
  for(let i=1;i<=20;i++){
   const f=i/20
   if(f>=safe)break
   if(inside(b.poly,p.x+dx*f,p.z+dz*f)){safe=f;break}
  }
 }
 // Stop short of the wall, but never inside the car.
 if(safe<1)safe=Math.max(.2,safe-.12)
 pulled=pulled+(safe-pulled)*(1-Math.exp(-(safe<pulled?22:2.5)*dt))
 if(pulled<.995){
  camera.position.x=p.x+dx*pulled;camera.position.z=p.z+dz*pulled
  // Rise a little when close, so the car stays in view over its roof.
  camera.position.y+=(1-pulled)*1.1
  camera.rotation.x-=.12*(1-pulled)
 }
}

// Two continuous tread ribbons, stored in a fixed GPU buffer.
export function tireMarks(scene){
 const size=3000,geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(size*36),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos)
 const stamps=new T.BufferAttribute(new Float32Array(size*12),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('stamp',stamps)
 const strip=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{now:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:'attribute float stamp; uniform float now; varying float alpha; void main(){alpha=1.-smoothstep(40.,65.,now-stamp);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float alpha; void main(){gl_FragColor=vec4(.085,.085,.095,.78*alpha);}'
 }))
 strip.frustumCulled=false;scene.add(strip)
 let index=0,prev=null
 const born=new Float64Array(size)
 let first=0,live=0
 return (p,time,wheels)=>{
  strip.material.uniforms.now.value=time
  while(live&&time-born[first]>65){
   pos.array.fill(0,first*36,first*36+36);pos.addUpdateRange(first*36,36);pos.needsUpdate=true
   first=(first+1)%size;live--
  }
  if(p.type!==0||p.off||p.air||p.wet||p.scrub<.34||p.speed<4){prev=null;return}
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  const axle=wheels.find(w=>w.position.z>0)?.position
  const half=Math.abs(axle?.x||.95),rear=axle?.z||1.46
  const q=[-half-.135,-half+.135,half-.135,half+.135].map(r=>[p.x+r*c+rear*s,.122,p.z-r*s+rear*c])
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
      stamps.array.fill(time,index*12,index*12+12);stamps.addUpdateRange(index*12,12);stamps.needsUpdate=true
      born[index]=time
      if(live===size)first=(first+1)%size
      else live++
      pos.needsUpdate=true;index=(index+1)%size
    }
  }
  prev=q
 }
}
