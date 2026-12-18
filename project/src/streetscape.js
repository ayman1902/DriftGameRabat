// Extra street frontage is fictional. Keep it out of mapped features and
// use the same street orientation for the footprints and the window walls.
import {bounds,data,roads,nearby,nearest,onLand,pad,clamp} from './island.js'
import {strip} from './runway.js'
import {covers} from './monuments.js'

function open(x,z){
 const field=strip(x,z)
 return (Math.abs(field.along)>1300||Math.abs(field.side)>300)&&onLand(x,z)
}
function corners(x,z,c,s,w,d){
 const a=c*w,b=s*w,u=-s*d,v=c*d
 return [x-a+u,z-b+v,x+a+u,z+b+v,x+a-u,z+b-v,x-a-u,z-b-v]
}
const key=(x,z)=>Math.floor(x/48)*65536+Math.floor(z/48)
function reserve(grid,x,z,u,v,margin,item){
 for(let i=Math.floor((Math.min(x,u)-margin)/48);i<=Math.floor((Math.max(x,u)+margin)/48);i++)
 for(let j=Math.floor((Math.min(z,v)-margin)/48);j<=Math.floor((Math.max(z,v)+margin)/48);j++){
  const k=i*65536+j
  if(!grid.has(k))grid.set(k,[])
  grid.get(k).push(item)
 }
}

// Index cross streets too, so houses do not straddle intersections.
export function outskirts(emit){
 const [west,north,east,south]=bounds,grid=new Map(),segments=[]
 for(const q of data.fringe)for(let i=2;i<q.length;i+=2){
  const x=q[i-2],z=q[i-1],dx=q[i]-x,dz=q[i+1]-z,len=Math.hypot(dx,dz)
  if(len<1)continue
  const road={x,z,c:dx/len,s:dz/len,len,r:5}
  reserve(grid,x,z,q[i],q[i+1],23,road)
  segments.push(road)
 }
 let count=0
 for(const {x,z,c,s,len} of segments){
  for(let i=0,t=12;t<len;t+=27,i++)for(const side of [-1,1]){
   const seed=(Math.imul(Math.floor(x*17+z*23)+i*197+side,2654435761)>>>0)
   const offset=side*(18+seed%6),along=t+(side>0?6:0)
   const a=x+c*along-s*offset,b=z+s*along+c*offset
   if(a>west-26&&a<east+26&&b>north-26&&b<south+26)continue
   const w=6+(seed>>4&3),d=5+(seed>>8&3),radius=Math.hypot(w,d)
   const occupied=grid.get(key(a,b))?.some(o=>{
    const dx=a-o.x,dz=b-o.z,k=clamp(dx*o.c+dz*o.s,0,o.len)
    return (dx-k*o.c)**2+(dz-k*o.s)**2<(o.r+radius)**2
   })
   if(occupied||!open(a,b))continue
   const q=corners(a,b,c,s,w,d)
   if(!onLand(q[0],q[1])||!onLand(q[2],q[3])||!onLand(q[4],q[5])||!onLand(q[6],q[7]))continue
   reserve(grid,a,b,a,b,26,{x:a,z:b,c:0,s:0,len:0,r:radius+1})
   emit(q,2+(seed>>12&3)+(seed%11===0?3:0),seed)
   count++
  }
 }
 return count
}

// Only fill small gaps in existing neighbourhoods. The 8 m plot radius
// includes the corners, and 19 m leaves room for the widest road and walk.
export function infill(emit){
 const excluded=new Map()
 for(const q of [...data.parks,...data.beaches,...data.walls]){
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(let i=0;i<q.length;i+=2){
   l=Math.min(l,q[i]);r=Math.max(r,q[i]);t=Math.min(t,q[i+1]);b=Math.max(b,q[i+1])
  }
  reserve(excluded,l,t,r,b,10,[l-10,t-10,r+10,b+10])
 }
 for(const [x,z] of data.trees)reserve(excluded,x,z,x,z,9,[x-9,z-9,x+9,z+9])
 let count=0
 for(const road of roads)for(const {x,z,dx,dz,len,bridge} of road.segs){
  if(bridge||len<36||Math.abs(Math.floor(x*23+z*19))%3||count>=760)continue
  const c=dx/len,s=dz/len
  for(const side of [-1,1]){
   const a=x+dx*.5-s*20*side,b=z+dz*.5+c*20*side
   if(excluded.get(key(a,b))?.some(([l,t,r,f])=>a>=l&&a<=r&&b>=t&&b<=f))continue
   const neighbours=nearby(a,b)
   if(!neighbours.length||neighbours.some(o=>o.l<a+10&&o.r>a-10&&o.k<b+10&&o.f>b-10))continue
   if(!neighbours.some(o=>o.l<a+42&&o.r>a-42&&o.k<b+42&&o.f>b-42))continue
   if(nearest(a,b,false,true).dist<19||!open(a,b))continue
   const q=corners(a,b,c,s,6,5)
   if(covers(q)||[0,2,4,6].some(i=>pad(q[i],q[i+1])||!onLand(q[i],q[i+1])))continue
   const n=Math.abs(Math.floor(x*19+z*31))
   emit([2+n%4,q,n%3?0:3],data.buildings.length+count++)
   break
  }
 }
 return count
}
