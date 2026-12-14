import {roads,clamp,practice,driveway} from './island.js'

// The offline city uses two-way roads. Restore junctions that disappeared when
// adjacent street polylines were simplified independently for the renderer.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const grid=new Map(),nodes=[],keys=new Map()
export const links=[]
function node(x,z){
 const id=Math.round(x*5)+':'+Math.round(z*5)
 if(!keys.has(id)){
  const v={x,z,index:nodes.length,edges:[]}
  keys.set(id,v);nodes.push(v)
 }
 return keys.get(id)
}
function bucket(x,z){return Math.floor(x/90)*1024+Math.floor(z/90)}
function cells(x,z,u,v,pad,func){
 for(let i=Math.floor((Math.min(x,u)-pad)/90);i<=Math.floor((Math.max(x,u)+pad)/90);i++)
 for(let j=Math.floor((Math.min(z,v)-pad)/90);j<=Math.floor((Math.max(z,v)+pad)/90);j++)func(i*1024+j)
}
function join(a,b,w,name,bridge){
 const length=distance(a,b)
 if(length<.12||a===b||a.edges.some(e=>e.b===b))return
 function arc(a,b){
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length
  const e={a,b,dx,dz,length,w,name,bridge,yaw:Math.atan2(-dx,-dz)}
  a.edges.push(e);return e
 }
 const e=arc(a,b),back=arc(b,a)
 e.reverse=back;back.reverse=e
 links.push(e)
 cells(a.x,a.z,b.x,b.z,0,id=>{
  if(!grid.has(id))grid.set(id,[])
  grid.get(id).push(e)
 })
}
function build(){
 const temp=new Map()
 const lines=roads.flatMap(r=>r.segs).map(s=>({...s,parts:[[0,node(s.x,s.z)],[1,node(s.x+s.dx,s.z+s.dz)]]}))
 for(let i=1;i<driveway.length;i++){
  const [x,z]=driveway[i-1],[u,v]=driveway[i]
  lines.push({x,z,dx:u-x,dz:v-z,len:Math.hypot(x-u,z-v),w:9,name:practice[0],bridge:false,parts:[[0,node(x,z)],[1,node(u,v)]]})
 }
 function connect(a,b){
  const det=a.dx*b.dz-a.dz*b.dx
  if(Math.abs(det)<.04*a.len*b.len)return
  const x=b.x-a.x,z=b.z-a.z,t=(x*b.dz-z*b.dx)/det,u=(x*a.dz-z*a.dx)/det
  if(t*a.len< -1.4||(t-1)*a.len>1.4||u*b.len< -1.4||(u-1)*b.len>1.4)return
  const endpoint=(s,f)=>f*s.len<.85?s.parts[0][1]:(1-f)*s.len<.85?s.parts[1][1]:null
  const first=endpoint(a,t),second=endpoint(b,u)
  if(first&&first===second)return
  if(!!a.bridge!==!!b.bridge&&!first&&!second)return
  const v=first||second||node(a.x+a.dx*t,a.z+a.dz*t)
  if(!first)a.parts.push([t,v])
  if(!second)b.parts.push([u,v])
  if(first&&second)join(first,second,Math.min(a.w,b.w),a.name||b.name,false)
 }
 for(const s of lines){
  cells(s.x,s.z,s.x+s.dx,s.z+s.dz,1.5,id=>{
   if(!temp.has(id))temp.set(id,[])
   for(const prev of temp.get(id))if(prev.seen!==s){prev.seen=s;connect(s,prev)}
   temp.get(id).push(s)
  })
 }
 for(const s of lines){
  const parts=s.parts.sort((a,b)=>a[0]-b[0])
  for(let i=1;i<parts.length;i++)join(parts[i-1][1],parts[i][1],s.w,s.name,s.bridge)
 }
 let main=[]
 for(const v of nodes){
  if(v.visited)continue
  const component=[v];v.visited=true
  for(const item of component)for(const e of item.edges)if(!e.b.visited){e.b.visited=true;component.push(e.b)}
  if(component.length>main.length)main=component
 }
 for(const v of main)v.connected=true
}
build()
export function nearbyLinks(x,z,r){
 const out=new Set()
 cells(x,z,x,z,r,id=>{for(const edge of grid.get(id)||[])if(edge.a.connected)out.add(edge)})
 return [...out]
}
export function project(p,edge){
 const d=clamp((p.x-edge.a.x)*edge.dx+(p.z-edge.a.z)*edge.dz,0,edge.length)
 const x=edge.a.x+edge.dx*d,z=edge.a.z+edge.dz*d
 return {x,z,d,edge,dist:Math.hypot(p.x-x,p.z-z)}
}
export function snap(p){
 let best=null
 const visit=e=>{
   if(!e.a.connected)return
   const a=project(p,e)
   if(!best||a.dist<best.dist)best=a
 }
 for(const e of nearbyLinks(p.x,p.z,60))visit(e)
 if(!best||best.dist>60)for(const e of links)visit(e)
 return best
}
function enqueue(heap,item){
 let i=heap.length
 heap.push(item)
 while(i>0){
  const parent=(i-1)>>1
  if(heap[parent].rank<=item.rank)break
  heap[i]=heap[parent];i=parent
 }
 heap[i]=item
}
function pop(heap){
 const first=heap[0],last=heap.pop()
 if(heap.length){
  let i=0
  while(i*2+1<heap.length){
   let j=i*2+1
   if(j+1<heap.length&&heap[j+1].rank<heap[j].rank)j++
   if(heap[j].rank>=last.rank)break
   heap[i]=heap[j];i=j
  }
  heap[i]=last
 }
 return first
}
// A* with virtual start and destination projections, including mid-block pins.
export function plan(start,goal){
 const s=snap(start),end=snap(goal)
 if(s.edge===end.edge)return [s,end]
 const cost=new Float64Array(nodes.length).fill(Infinity),previous=[],heap=[]
 function relax(v,g,edge){
  if(g>=cost[v.index])return
  cost[v.index]=g;previous[v.index]=edge
  enqueue(heap,{v,g,rank:g+distance(v,end)})
 }
 for(const v of [s.edge.a,s.edge.b])relax(v,distance(s,v),null)
 let target=null,best=Infinity
 while(heap.length){
  const {v,g,rank}=pop(heap)
  if(rank>=best)break
  if(g>cost[v.index])continue
  if(v===end.edge.a||v===end.edge.b){best=rank;target=v;continue}
  for(const e of v.edges){
   const before=previous[v.index]
   const turn=before&&before.dx*e.dx+before.dz*e.dz<.66?7:0
   relax(e.b,g+e.length*(e.w<8?1.14:1)+turn,e)
  }
 }
 if(!target)return null
 const points=[end]
 for(let v=target;v;){
  const e=previous[v.index]
  points.push({x:v.x,z:v.z,edge:e||s.edge})
  v=e?.a
 }
 points.push(s)
 return points.reverse().filter((v,i,list)=>!i||distance(v,list[i-1])>.05)
}
export const gps={goal:null,path:[],remaining:0,turn:'',next:0}
export function clearRoute(){gps.goal=null;gps.path=[];gps.remaining=0;gps.turn=''}
function routeFrom(p){
 const path=p.type===2?[{x:p.x,z:p.z},gps.goal]:plan(p,gps.goal)
 if(!path?.length){clearRoute();return false}
 gps.path=path;gps.mode=p.type===2
 gps.lastX=p.x;gps.lastZ=p.z
 let d=0
 for(let i=path.length-1;i>=0;i--){
   if(i+1<path.length)d+=distance(path[i],path[i+1])
   path[i].left=d
 }
 return true
}
export function waypoint(p,x,z,label){
 const pos=snap({x,z})
 gps.goal={x:pos.x,z:pos.z,name:label||pos.edge.name||'Dropped pin'}
 if(!routeFrom(p))return false
 updateRoute(p,false)
 return true
}
export function updateRoute(p,moving=true){
 if(!gps.goal)return
 if(moving&&distance(p,gps.goal)<(p.type===2?78:14)){
  const name=gps.goal.name;clearRoute();return name
 }
 if(gps.mode!==(p.type===2)||p.type===2||Math.hypot(gps.lastX-p.x,gps.lastZ-p.z)>18){
  if(!routeFrom(p))return
 }
 const path=gps.path
 let best=Infinity,index=0,along=0
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z
  const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  const d=Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)
  if(d<best){best=d;index=i;along=b.left+(a.left-b.left)*(1-t)}
 }
 gps.index=index;gps.remaining=path.length>1?best+along:distance(p,gps.goal)
 gps.turn=p.type===2?'Direct':'Continue';gps.next=gps.remaining;gps.street=''
 if(path.length>1){
  const before=path[index-1],b=path[index]
  const facing=Math.atan2(before.x-b.x,before.z-b.z)
  if(Math.cos(facing-p.yaw)<-.43&&p.type!==2&&distance(p,b)>9)gps.turn='Turn around'
  else for(let j=index;j+1<path.length;j++){
   const a=path[j-1],b=path[j],c=path[j+1]
   const ang=Math.atan2(b.x-c.x,b.z-c.z)-Math.atan2(a.x-b.x,a.z-b.z)
   if(Math.cos(ang)>.78||b.left<4)continue
   gps.turn=Math.sin(ang)>0?'Left':'Right'
   gps.next=Math.max(0,gps.remaining-b.left);gps.street=c.edge?.name||''
   break
  }
 }
}
export const meters=n=>n>=1000?(n/1000).toFixed(1)+' km':Math.round(n)+' m'
