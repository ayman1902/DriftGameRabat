// Things on the pavement that give way: bins, café tables, fruit crates, road
// signs and cones. They fly, tumble and settle where they land.
import * as T from 'three'
import {Batch} from './art.js'
import {nearbyLinks} from './streets.js'
import {nearest,nearby,inside,onLand,pad,lotX,lotZ} from './island.js'
import {halfLength,massOf} from './roadPhysics.js'

const CELL=80,ASPHALT=.075,PAVE=.046
// radius and height in metres, weight in kg.
export const kinds={
 cone:{r:.24,h:.8,mass:4},
 bin:{r:.36,h:1.1,mass:22},
 table:{r:.55,h:.9,mass:16},
 crates:{r:.62,h:.95,mass:70},
 sign:{r:.18,h:2.4,mass:18}
}
function shape(kind){
 const b=new Batch()
 const prism=(r0,r1,y0,y1,sides,col)=>{
  for(let i=0;i<sides;i++){
   const a=i*2*Math.PI/sides,c=(i+1)*2*Math.PI/sides
   const at=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r]
   b.quad(at(a,r0,y0),at(c,r0,y0),at(c,r1,y1),at(a,r1,y1),col)
   b.tri([0,y1,0],at(c,r1,y1),at(a,r1,y1),col)
  }
 }
 // Shapes are built around their middle so they can tumble.
 const low=-kinds[kind].h/2
 const box=(x,y,z,w,h,d,col)=>b.box(x,low+y,z,w,h,d,col)
 if(kind==='cone'){
  box(0,0,0,.44,.05,.44,0x262626)
  prism(.19,.135,low+.05,low+.32,10,0xf46517);prism(.135,.1,low+.32,low+.48,10,0xffffff);prism(.1,.04,low+.48,low+.8,10,0xf46517)
 }else if(kind==='bin'){
  prism(.28,.34,low+.12,low+.98,8,0x2f7a52);prism(.37,.37,low+.98,low+1.1,8,0x235c3e)
  for(const x of [-.2,.2])box(x,0,0,.1,.14,.3,0x1c1d20)
 }else if(kind==='table'){
  box(0,.72,0,.84,.05,.84,0xece6d8);box(0,0,0,.09,.72,.09,0x3a424c);box(0,0,0,.46,.05,.46,0x3a424c)
  for(const s of [-.62,.62]){box(s,0,0,.38,.45,.38,0x8a5a36);box(s*1.27,.45,0,.07,.48,.38,0x8a5a36)}
 }else if(kind==='crates'){
  for(const [x,y,z,fruit] of [[-.3,0,0,0xf59a1c],[.3,0,.02,0xc8342f],[0,.36,-.02,0x6fa33a]]){
   box(x,y,z,.56,.34,.62,0xa9793f);box(x,y+.34,z,.5,.04,.55,0x7a5328)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)box(x+i*.16,y+.37,z+j*.17,.14,.12,.14,fruit)
  }
 }else{
  box(0,0,0,.09,2,.09,0x8c949c);box(0,1.75,0,.72,.62,.06,0x1f5fa8);box(0,1.86,.035,.56,.09,.02,0xffffff);box(0,2.06,.035,.56,.09,.02,0xffffff)
 }
 return b.mesh(new T.MeshLambertMaterial()).geometry
}

export function props(scene){
 const cells=new Map(),moving=new Set()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const meshes={}
 for(const kind in kinds){
  const m=meshes[kind]=new T.InstancedMesh(shape(kind),material,240)
  m.count=0;m.frustumCulled=false;m.castShadow=true
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
 }
 function make(kind,x,z,yaw,ground){
  return {kind,x,z,y:ground+kinds[kind].h/2,ground,vx:0,vy:0,vz:0,rx:0,ry:yaw,rz:0,wx:0,wz:0,wy:0}
 }
 function free(x,z){
  if(!onLand(x,z)||pad(x,z))return false
  return !nearby(x,z).some(b=>x>b.l-.8&&x<b.r+.8&&z>b.k-.8&&z<b.f+.8&&inside(b.poly,x,z))
 }
 // The Drift Park cones ring the two circles of the figure eight.
 function park(){
  const list=[]
  for(const cx of [lotX-44,lotX+44])for(let i=0;i<13;i++){
   const a=i*2*Math.PI/13
   list.push(make('cone',cx+Math.sin(a)*18.7,lotZ+Math.cos(a)*18.7,a,.09))
  }
  for(let i=0;i<5;i++)list.push(make('crates',lotX-8+i*1.5,lotZ-42,0,.09))
  return list
 }
 // Each block of the city always furnishes its pavements the same way.
 function furnish(i,j){
  const list=[]
  const x=(i+.5)*CELL,z=(j+.5)*CELL,seen=new Set()
  let seed=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0
  const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(const e of nearbyLinks(x,z,CELL*.75)){
   if(seen.has(e)||e.bridge||e.w<6.5||e.name==='Drift Park')continue
   seen.add(e);if(e.reverse)seen.add(e.reverse)
   for(let d=6+roll()*14;d<e.length-6;d+=17+roll()*22){
    const side=roll()<.5?1:-1,pick=roll()
    const kind=pick<.26?'bin':pick<.5?'table':pick<.64?'crates':pick<.84?'sign':'cone'
    // Cones close off a strip of the kerb lane; the rest stand on the pavement.
    const offset=kind==='cone'?e.w/2-.55:e.w/2+(kind==='sign'?.55:1.35)
    const count=kind==='cone'?4:1
    for(let n=0;n<count;n++){
     const along=d+n*2.2
     const u=e.a.x+e.dx*along-e.dz*offset*side,v=e.a.z+e.dz*along+e.dx*offset*side
     if(u<i*CELL||u>=(i+1)*CELL||v<j*CELL||v>=(j+1)*CELL||!free(u,v))continue
     const road=nearest(u,v,false,true)
     if(kind!=='cone'&&road.dist<road.w/2+.35)continue
     list.push(make(kind,u,v,Math.atan2(e.dx,e.dz)+(side<0?Math.PI:0),kind==='cone'?ASPHALT:PAVE))
    }
   }
  }
  return list
 }
 let special
 function stream(p){
  const ci=Math.floor(p.x/CELL),cj=Math.floor(p.z/CELL)
  for(const [key,cell] of cells)if(Math.abs(cell.i-ci)>2||Math.abs(cell.j-cj)>2){
   for(const o of cell.list)moving.delete(o)
   cells.delete(key)
  }
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){
   const key=i+':'+j
   if(!cells.has(key))cells.set(key,{i,j,list:furnish(i,j)})
  }
  const near=Math.abs(p.x-lotX)<260&&Math.abs(p.z-lotZ)<230
  if(!near)special=null
  else if(!special)special=park()
 }
 const all=()=>[special||[],...[...cells.values()].map(c=>c.list)]
 // The car is three circles along its length, as it is for walls.
 function strike(p){
  if(p.type===2||Math.abs(p.speed)<.6)return
  const bike=p.type===1,r=bike?.47:1.01,along=bike?.58:halfLength(p)
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
  const forward=Math.sign(p.speed)*Math.sqrt(Math.max(0,p.speed**2-p.side**2))
  const cx=-forward*s-p.side*c,cz=-forward*c+p.side*s
  for(const list of all())for(const o of list){
   const k=kinds[o.kind]
   if(Math.abs(o.x-p.x)>5||Math.abs(o.z-p.z)>5||p.lift>o.y)continue
   for(let i=-1;i<=1;i++){
    const dx=o.x-(p.x+i*along*s),dz=o.z-(p.z+i*along*c),d=Math.hypot(dx,dz)
    if(d>=r+k.r||d<1e-4)continue
    const nx=dx/d,nz=dz/d,closing=(cx-o.vx)*nx+(cz-o.vz)*nz
    if(closing<=.3)continue
    const share=massOf(p)/(massOf(p)+k.mass)
    o.vx+=nx*closing*share*1.25+(Math.random()-.5);o.vz+=nz*closing*share*1.25+(Math.random()-.5)
    o.vy=Math.min(7,1+closing*share*.2)
    // It topples away from the blow and spins as it goes.
    o.wx=nz*(2+closing*.35);o.wz=-nx*(2+closing*.35);o.wy=(Math.random()-.5)*7
    moving.add(o)
    p.speed*=1-Math.min(.14,k.mass/massOf(p)*1.6)
    if(closing>1.5){p.knock=(p.knock||0)+1;p.knockForce=closing*Math.min(1,.25+k.mass/60);p.knockKind=o.kind}
    break
   }
  }
 }
 function settle(o,dt){
  const k=kinds[o.kind]
  o.vy-=9.81*dt
  o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt
  o.rx+=o.wx*dt;o.ry+=o.wy*dt;o.rz+=o.wz*dt
  // Its lowest point depends on how far it has tipped.
  const up=Math.abs(Math.cos(o.rx)*Math.cos(o.rz)),floor=o.ground+up*k.h/2+(1-up)*k.r
  if(o.y<=floor){
   o.y=floor
   o.vy=o.vy<-1.4?-o.vy*.32:0
   const speed=Math.hypot(o.vx,o.vz),keep=speed?Math.max(0,speed-6*dt)/speed:0
   o.vx*=keep;o.vz*=keep
   const damp=Math.exp(-5*dt);o.wx*=damp;o.wy*=damp;o.wz*=damp
   // Roll over onto a face.
   if(speed<2.5){
    for(const axis of ['rx','rz'])o[axis]+=(Math.round(o[axis]/(Math.PI/2))*Math.PI/2-o[axis])*Math.min(1,dt*7)
    if(speed<.06&&!o.vy){moving.delete(o);o.vx=o.vz=0}
   }
  }
  for(const b of nearby(o.x,o.z))if(o.x>b.l&&o.x<b.r&&o.z>b.k&&o.z<b.f&&inside(b.poly,o.x,o.z)){
   o.x-=o.vx*dt;o.z-=o.vz*dt;o.vx*=-.3;o.vz*=-.3
   break
  }
 }
 const pose=new T.Object3D()
 return {
  step(p,dt){
   strike(p)
   for(const o of moving)settle(o,dt)
  },
  draw(p){
   stream(p)
   for(const kind in meshes)meshes[kind].count=0
   const show=p.type!==2||p.y<130
   if(show)for(const list of all())for(const o of list){
    if(Math.abs(o.x-p.x)>110||Math.abs(o.z-p.z)>110)continue
    const m=meshes[o.kind]
    if(m.count>=240)continue
    pose.position.set(o.x,o.y,o.z);pose.rotation.set(o.rx,o.ry,o.rz);pose.updateMatrix()
    m.setMatrixAt(m.count++,pose.matrix)
   }
   for(const kind in meshes)meshes[kind].instanceMatrix.needsUpdate=true
  }
 }
}
