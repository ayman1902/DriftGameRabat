import * as T from 'three'
export const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp, smooth=T.MathUtils.smoothstep
let seed=817
export function rand(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
// Restart the sequence, so anything built later comes out the same every time.
export const reseed=n=>{seed=n>>>0}
export const pick=a=>a[Math.floor(rand(0,a.length))]
export const data=globalThis.rabatMap, {bounds,lands,places}=data
// The practice field and its driveway share the same geometry with the GPS.
export const [lotX,lotZ]=data.lot
export const practice=['Drift Park',lotX-88,lotZ+32,-Math.PI/2]
// Clipping zones on the figure eight's drift line (radius 30 around each
// loop), scored like competition drifting: pass through one sideways.
export const clips=[[lotX-74,lotZ],[lotX-44,lotZ-30],[lotX-44,lotZ+30],[lotX+74,lotZ],[lotX+44,lotZ-30],[lotX+44,lotZ+30]]
export const driveway=[data.entrance,[lotX-30,lotZ-90],[lotX-30,lotZ],practice.slice(1,3)]
export function pad(x,z){
 if(Math.abs(x-lotX)<116&&Math.abs(z-lotZ)<94)return true
 const [[u,v],[a,b]]=driveway,dx=a-u,dz=b-v
 const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz),0,1)
 return t>.165&&Math.hypot(x-u-t*dx,z-v-t*dz)<7
}
places.push(practice)
const key=(x,z)=>Math.floor(x/96)*4096+Math.floor(z/96)
const streets=new Map(),walls=new Map(),lanes=new Map()
function index(table,left,top,right,bottom,entry){
 for(let i=Math.floor(left/96);i<=Math.floor(right/96);i++)
 for(let j=Math.floor(top/96);j<=Math.floor(bottom/96);j++){
   const id=i*4096+j
   if(!table.has(id))table.set(id,[])
   table.get(id).push(entry)
 }
}
export const ground=()=>0
export function inside(poly,x,z){
 let yes=false
 for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
  const u=poly[i],v=poly[i+1],a=poly[j],b=poly[j+1]
  if((v>z)!=(b>z)&&x<(a-u)*(z-v)/(b-v)+u)yes=!yes
 }
 return yes
}
export function onLand(x,z){return lands.some(poly=>inside(poly,x,z))}
export function shore(x,z){return onLand(x,z)?10:-10}
export const blocks=[]
export function obstacle(poly,h){
 let l=Infinity,r=-Infinity,k=Infinity,f=-Infinity
 for(let j=0;j<poly.length;j+=2){
   l=Math.min(l,poly[j]);r=Math.max(r,poly[j]);k=Math.min(k,poly[j+1]);f=Math.max(f,poly[j+1])
 }
 const b={l,r,k,f,h,poly}
 index(walls,l-24,k-24,r+24,f+24,b);blocks.push(b)
}
export function nearby(x,z){return walls.get(key(x,z))||[]}
export function clearance(x,z){
 let above=0
 for(const b of nearby(x,z))if(x>b.l-7&&x<b.r+7&&z>b.k-7&&z<b.f+7)above=Math.max(above,b.h)
 return above
}
function segments(poly,table,w,name,bridge=false){
 const segs=[]
 let d=0
 for(let i=2;i<poly.length;i+=2){
   let x=poly[i-2],z=poly[i-1],u=poly[i],v=poly[i+1]
   const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
   if(len<.01)continue
   let s={x,z,dx,dz,len,yaw:Math.atan2(-dx,-dz),w,name,d,bridge}
   index(table,Math.min(x,u)-30,Math.min(z,v)-30,Math.max(x,u)+30,Math.max(z,v)+30,s)
   segs.push(s);d+=len
 }
 return {segs,d}
}
export const roads=data.roads.map(([w,n,poly,bridge])=>({w,name:data.names[n],poly,bridge,...segments(poly,streets,w,data.names[n],bridge)}))
const all=roads.flatMap(r=>r.segs)
const loop=segments(data.loop,lanes,10,'Rabat')
export const length=loop.d
export function at(d,offset=0){
 d=(d%length+length)%length
 let lo=0,hi=loop.segs.length
 while(hi-lo>1){
  const mid=(hi+lo)>>1
  if(loop.segs[mid].d<=d)lo=mid
  else hi=mid
 }
 const a=loop.segs[lo],t=(d-a.d)/a.len
 return {x:a.x+a.dx*t-offset*a.dz/a.len,z:a.z+a.dz*t+offset*a.dx/a.len,yaw:a.yaw}
}
export function nearest(x,z,route=false,local=false){
 const table=route?lanes:streets,cache=table.get(key(x,z))
 let best=Infinity,result=null,t=0
 function scan(list){
  for(const s of list){
    const a=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.len*s.len),0,1)
    const dist=(s.x+a*s.dx-x)**2+(s.z+a*s.dz-z)**2
    if(dist<best){best=dist;t=a;result=s}
  }
 }
 if(cache)scan(cache)
 if(!local&&best>900)scan(route?loop.segs:all)
 if(!result)return {dist:Infinity,w:0}
 return {...result,x:result.x+t*result.dx,z:result.z+t*result.dz,d:result.d+result.len*t,dist:Math.sqrt(best)}
}
export function district(x,z){
 if(pad(x,z))return "Drift Park"
 const s=nearest(x,z,false,true)
 if(s.name&&s.dist<s.w+5)return s.name
 let dist=Infinity,name='Rabat'
 for(const [label,u,v] of places){
  const d=(x-u)**2+(z-v)**2
  if(d<dist){dist=d;name=label}
 }
 return name
}
