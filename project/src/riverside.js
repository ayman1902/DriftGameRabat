// The Bou Regreg: stone quays and their walk, the piers under the bridges, the
// marina with its yachts and the blue rowing ferries that cross to Salé.
import * as T from 'three'
import {Batch} from './art.js'
import {data,roads,rand,pick,obstacle,nearest,onLand} from './island.js'

const WATER=-3.4
export function riverside({get,box,surface,solid,detail,flat,pools,palm},scene){
 const roadAt=(x,z,room)=>{const road=nearest(x,z,false,true);return road.dist<road.w/2+room}
 // A box turned to lie along (dx,dz).
 function beam(x,z,dx,dz,long,wide,y,h,color,m=solid){
  const len=Math.hypot(dx,dz)||1,ax=dx/len*long/2,az=dz/len*long/2,bx=-dz/len*wide/2,bz=dx/len*wide/2
  const c=[[x-ax-bx,z-az-bz],[x+ax-bx,z+az-bz],[x+ax+bx,z+az+bz],[x-ax+bx,z-az+bz]],b=get(x,z,m)
  for(let i=0;i<4;i++){
   const [u,v]=c[i],[s,t]=c[(i+1)%4]
   b.quad([u,y,v],[s,y,t],[s,y+h,t],[u,y+h,v],color)
  }
  b.quad(...c.map(([u,v])=>[u,y+h,v]),color)
  return c.flat()
 }
 for(const q of data.quays||[]){
  let run=0
  for(let i=2;i<q.length;i+=2){
   const x=q[i-2],z=q[i-1],dx=q[i]-x,dz=q[i+1]-z,len=Math.hypot(dx,dz)
   if(len<.5)continue
   // Which side of the line is dry land.
   const nx=-dz/len,nz=dx/len,dry=onLand(x+dx/2+nx*4,z+dz/2+nz*4)?1:-1
   const n=Math.ceil(len/4)
   for(let k=0;k<n;k++){
    const t=(k+.5)/n,mx=x+dx*t,mz=z+dz*t,step=len/n;run+=step
    beam(mx,mz,dx,dz,step+.1,1,WATER-.4,3.55,0xb59c7c)
    if(roadAt(mx,mz,2.4))continue
    // Coping, a low parapet and the walk behind it.
    beam(mx,mz,dx,dz,step+.1,1.3,.1,.14,0xe0cfae,flat)
    obstacle(beam(mx,mz,dx,dz,step+.1,.5,.2,.75,0xcbb391),1)
    const wx=mx+nx*dry*3.6,wz=mz+nz*dry*3.6
    if(onLand(wx,wz)&&!roadAt(wx,wz,1)){
     beam(wx,wz,dx,dz,step+.2,5.6,.02,.05,0xc9bda3,flat)
     if(run>26){
      run=0
      box(wx,0,wz,.14,4.4,.14,0x2c3236,detail);box(wx,4.4,wz,.5,.45,.5,0xffd9a0,detail)
      get(wx,wz,pools).quad([wx-5,.12,wz-5],[wx+5,.12,wz-5],[wx+5,.12,wz+5],[wx-5,.12,wz+5],0xffc978)
      const px=wx+nx*dry*4,pz=wz+nz*dry*4
      if(onLand(px,pz)&&!roadAt(px,pz,1.5))palm(px,pz,rand(7,10))
     }
    }
   }
  }
 }
 // Piers with pointed cutwaters wherever a bridge is over the water.
 for(const road of roads){
  if(!road.bridge)continue
  let next=10,travelled=0
  for(const s of road.segs){
   while(next<travelled+s.len){
    const t=(next-travelled)/s.len,x=s.x+s.dx*t,z=s.z+s.dz*t
    next+=24
    if(onLand(x,z))continue
    beam(x,z,s.dx,s.dz,2.6,road.w+1.6,WATER-.5,3.4,0xb3a995)
    const px=-s.dz/s.len,pz=s.dx/s.len,half=road.w/2+.8,b=get(x,z,solid)
    for(const side of [-1,1]){
     const at=(along,across,y)=>[x+s.dx/s.len*along+px*across*side,y,z+s.dz/s.len*along+pz*across*side]
     for(const a of [-1.3,1.3])b.quad(at(a,half,WATER-.5),at(0,half+2.2,WATER-.5),at(0,half+2.2,-.9),at(a,half,-.9),0xa79d88)
     b.tri(at(-1.3,half,-.9),at(0,half+2.2,-.9),at(1.3,half,-.9),0xc2b8a2)
    }
   }
   travelled+=s.len
  }
 }
 // The marina: wooden jetties and moored yachts.
 for(const [x,z,u,v] of data.pontoons||[]){
  const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  beam((x+u)/2,(z+v)/2,dx,dz,len+1,2.4,WATER+.25,.3,0x9b7a55)
  for(let d=3;d<len;d+=7)box(x+dx*d/len,WATER-.3,z+dz*d/len,.3,1.3,.3,0x5c4633,detail)
 }
 // A hull with a pointed bow, in a boat's own coordinates.
 function hull(b,P,long,wide,deep,color,inside){
  const shape=[[-long/2,wide*.42],[long*.12,wide/2],[long/2,0],[long*.12,-wide/2],[-long/2,-wide*.42]]
  for(let i=0;i<5;i++){
   const [a,u]=shape[i],[c,v]=shape[(i+1)%5]
   b.quad(P(a*.86,-.05,u*.55),P(c*.86,-.05,v*.55),P(c,deep,v),P(a,deep,u),color)
   b.tri(P(0,deep-(inside?deep*.55:0),0),P(a,deep,u),P(c,deep,v),inside||0xf1ede2)
  }
 }
 for(const [x,z,yaw] of data.berths||[]){
  const long=rand(6.5,9.5),wide=long*.32,c=Math.cos(yaw),s=Math.sin(yaw),b=get(x,z,solid)
  // yaw points from the jetty out to sea: the stern is tied up to it.
  const P=(a,y,w)=>[x+a*c-w*s,WATER+y,z+a*s+w*c]
  hull(b,P,long,wide,.95,pick([0xffffff,0xf4f1ea,0x1f4f86,0xffffff]))
  const slab=(a,y,w,l,h,d,color)=>{const p=P(a,y,w);box(p[0],p[1],p[2],Math.abs(l*c)+Math.abs(d*s),h,Math.abs(l*s)+Math.abs(d*c),color,detail)}
  slab(-long*.12,.95,0,long*.3,.7,wide*.55,0xf8f6f0);slab(-long*.12,1.3,0,long*.31,.18,wide*.57,0x33536b)
  if(rand(0,1)<.55){
   const h=rand(7,11)
   slab(long*.08,.95,0,.14,h,.14,0xcfd4d8);slab(-long*.1,2.1,0,long*.36,.3,.3,0xe8e2d0)
  }
 }
 // The ferries: painted wooden boats rowed from bank to bank.
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const ferries=(data.ferries||[]).map(([x0,z0,x1,z1],i)=>{
  const boat=new T.Group(),b=new Batch()
  const P=(a,y,w)=>[a,y,w]
  hull(b,P,6,2.2,.75,0x1f5fae,0x8a6b46)
  b.box(0,.62,0,6,.12,.14,0xb8392c);b.box(-1.6,.45,0,.5,.14,1.8,0x8a6b46);b.box(.4,.45,0,.5,.14,1.9,0x8a6b46)
  // The boatman and their oars.
  b.box(.4,.55,0,.5,.8,.55,0x2f5d3a);b.box(.4,1.35,0,.34,.34,.34,0xc98d6a);b.box(.4,1.66,0,.5,.14,.5,0xe8d8a8)
  for(const s of [-1,1])b.quad([.3,.8,s*.6],[.5,.8,s*.6],[1.3,.1,s*2.8],[1.1,.1,s*2.8],0xcaa06a)
  const mesh=b.mesh(paint);boat.add(mesh);scene.add(boat)
  return {boat,x0,z0,x1,z1,offset:i*23}
 })
 return time=>{
  for(const f of ferries){
   const phase=((time+f.offset)/70)%2,way=phase<1?phase:2-phase
   const t=way*way*(3-2*way)
   f.boat.position.set(f.x0+(f.x1-f.x0)*t,WATER+.06+Math.sin(time*1.7+f.offset)*.05,f.z0+(f.z1-f.z0)*t)
   f.boat.rotation.y=Math.atan2(-(f.z1-f.z0),f.x1-f.x0)+(phase<1?0:Math.PI)
   f.boat.rotation.z=Math.sin(time*1.3+f.offset)*.03
  }
 }
}
