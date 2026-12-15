// The real city walls of Rabat and Salé, from the map: red earth ramparts with
// merlons and square bastions, opened wherever a street passes through.
import {data,obstacle,nearest,pad,onLand} from './island.js'
import {gates} from './monuments.js'

const HEIGHT=7.2,THICK=2.2,PIECE=3.2
export function ramparts({get,box,solid}){
 const open=(x,z,room)=>{
  const road=nearest(x,z,false,true)
  return road.dist<road.w/2+room||pad(x,z)||gates.some(g=>Math.hypot(x-g.x,z-g.z)<g.half+1)
 }
 // Some stretches are mapped twice; only one wall is built on any spot.
 const built=new Set()
 const taken=(x,z)=>{
  const i=Math.round(x/2.4),j=Math.round(z/2.4)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(built.has((i+a)*100000+j+b))return true
  return false
 }
 for(const q of data.walls){
  const mine=[]
  let count=0
  for(let i=2;i<q.length;i+=2){
   const x=q[i-2],z=q[i-1],dx=q[i]-x,dz=q[i+1]-z,len=Math.hypot(dx,dz)
   if(len<.5)continue
   const n=Math.ceil(len/PIECE),px=-dz/len*THICK/2,pz=dx/len*THICK/2
   for(let k=0;k<n;k++){
    const a=[x+dx*k/n,z+dz*k/n],b=[x+dx*(k+1)/n,z+dz*(k+1)/n]
    const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2
    if(open(mx,mz,2.6)||taken(mx,mz)||!onLand(mx,mz))continue
    mine.push([mx,mz]);count++
    const color=count%5?0xb8724c:0xb06a46,batch=get(mx,mz,solid)
    for(const s of [1,-1]){
     const u=[a[0]+s*px,0,a[1]+s*pz],v=[b[0]+s*px,0,b[1]+s*pz]
     batch.quad(u,v,[v[0],HEIGHT,v[2]],[u[0],HEIGHT,u[2]],color)
     // A darker foot, where the rain splashes the earth.
     const lift=p=>[p[0]+s*px*.03,p[1],p[2]+s*pz*.03]
     batch.quad(lift(u),lift(v),lift([v[0],1.3,v[2]]),lift([u[0],1.3,u[2]]),0x9c5b3e)
    }
    batch.quad([a[0]+px,HEIGHT,a[1]+pz],[b[0]+px,HEIGHT,b[1]+pz],[b[0]-px,HEIGHT,b[1]-pz],[a[0]-px,HEIGHT,a[1]-pz],0xc9855c)
    if(count%2)box(mx,HEIGHT,mz,1.3,1.1,1.3,0xb8724c)
    obstacle([a[0]+px,a[1]+pz,b[0]+px,b[1]+pz,b[0]-px,b[1]-pz,a[0]-px,a[1]-pz],HEIGHT)
    // A square bastion every so often, and at the side of each opening.
    const gap=open(b[0]+dx/len*PIECE,b[1]+dz/len*PIECE,2.6)||open(a[0]-dx/len*PIECE,a[1]-dz/len*PIECE,2.6)
    if((count%24===0&&!open(mx,mz,6))||(gap&&!open(mx,mz,4.5))){
     box(mx,0,mz,4.6,HEIGHT+2,4.6,0xb06a46);box(mx,HEIGHT+2,mz,5,.5,5,0x8d5038)
     for(const s of [-1.8,1.8])for(const t of [-1.8,1.8])box(mx+s,HEIGHT+2.5,mz+t,1,1.1,1,0xb8724c)
     obstacle([mx-2.3,mz-2.3,mx+2.3,mz-2.3,mx+2.3,mz+2.3,mx-2.3,mz+2.3],HEIGHT+2)
    }
   }
  }
  for(const [x,z] of mine)built.add(Math.round(x/2.4)*100000+Math.round(z/2.4))
 }
}
