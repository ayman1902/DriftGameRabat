// Famous Rabat: choose a monument, be driven there, and look around it.
import {sites} from './monuments.js'
import {plan,waypoint,clearRoute,gps,meters} from './streets.js'

const $=id=>document.getElementById(id)

// A route as a smooth line in the right-hand lane, measured along its length.
export function lane(points){
 let line=[]
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.z-a.z)
  if(len<.01)continue
  const w=b.edge?.w||a.edge?.w||7,side=w>=9?1.7:w>=6.8?1.2:.4
  const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,n=Math.ceil(len/2.5)
  for(let k=0;k<=(i===points.length-1?n:n-1);k++)line.push([a.x+dx*len*k/n-dz*side,a.z+dz*len*k/n+dx*side])
 }
 // Round off the corners at junctions.
 for(let pass=0;pass<2;pass++)line=line.map((q,i)=>{
  const reach=Math.min(3,i,line.length-1-i)
  let x=0,z=0
  for(let k=i-reach;k<=i+reach;k++){x+=line[k][0];z+=line[k][1]}
  return [x/(reach*2+1),z/(reach*2+1)]
 })
 const far=[0]
 for(let i=1;i<line.length;i++)far.push(far[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
 const length=far[far.length-1]||0
 function at(d){
  d=Math.max(0,Math.min(length,d))
  let low=0,high=line.length-1
  while(high-low>1){const mid=(low+high)>>1;if(far[mid]<=d)low=mid;else high=mid}
  const a=line[low],b=line[high]||a,t=(d-far[low])/(far[high]-far[low]||1)
  return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t}
 }
 return {at,length}
}

// Where the camera circles on arrival: a point to look at, its height.
const LOOK={hassan:[1185,-380,12],chellah:[1280,1420,4],vi:[2769,99,105],marina:[1235,-1080,-3]}

export function famous(p,{start,travel,drive,toast,open}){
 const dialog=$('famous'),card=$('visit'),list=$('famousList')
 let trip=null,shown=null,angle=0,last=0
 for(const site of sites){
  if(!site.stop)continue
  const item=document.createElement('article')
  item.innerHTML='<div><strong></strong><bdi lang="ar" dir="rtl"></bdi></div><p></p><footer><small></small><button class="go">Drive there</button><button class="jump">Go now</button></footer>'
  item.querySelector('strong').textContent=site.name
  item.querySelector('bdi').textContent=site.arabic
  item.querySelector('p').textContent=site.info
  item.querySelector('.go').onclick=()=>go(site,true)
  item.querySelector('.jump').onclick=()=>go(site,false)
  site.distance=item.querySelector('small')
  list.append(item)
 }
 const known=sites.filter(s=>s.stop)
 function show(){
  for(const s of known)s.distance.textContent=meters(Math.hypot(s.stop[1]-p.x,s.stop[2]-p.z))+' away'
  dialog.showModal()
 }
 function close(){card.hidden=true;shown=null}
 function go(site,byRoad){
  dialog.close();close();trip=null
  start()
  if(!byRoad){clearRoute();travel(site.stop);arrive(site);return}
  if(!waypoint(p,site.stop[1],site.stop[2],site.name)){travel(site.stop);arrive(site);return}
  const route=lane(plan(p,gps.goal)||gps.path)
  trip={site,route}
  drive(route)
  toast('Driving to '+site.name+'  ·  steer to take the wheel')
 }
 function arrive(site){
  trip=null;shown=site;clearRoute()
  angle=Math.atan2(p.z-(LOOK[site.key]?.[1]??site.spot[1]),p.x-(LOOK[site.key]?.[0]??site.spot[0]))
  const next=known[(known.indexOf(site)+1)%known.length]
  $('visitName').textContent=site.name;$('visitArabic').textContent=site.arabic;$('visitInfo').textContent=site.info
  $('visitNext').textContent='Next: '+next.name
  $('visitNext').onclick=e=>{e.currentTarget.blur();go(next,true)}
  card.hidden=false
 }
 $('visitClose').onclick=e=>{e.currentTarget.blur();close()}
 for(const id of ['sights','pauseSights'])$(id).onclick=()=>{open();show()}
 return {
  show,close,
  get visiting(){return shown},
  next(){if(shown)$('visitNext').click()},
  // Called every frame of play: notice the arrival, or the driver taking over.
  step(){
   if(shown&&(p.type===2||Math.hypot(p.x-shown.stop[1],p.z-shown.stop[2])>45))close()
   if(!trip)return
   if(Math.hypot(p.x-trip.site.stop[1],p.z-trip.site.stop[2])<16&&Math.abs(p.speed)<4)return arrive(trip.site)
   if(p.tour&&p.cruise)return
   if(p.tour&&p.distance>=trip.route.length-3)return arrive(trip.site)
   // The driver has the wheel; the route stays on the map to follow by hand.
   if(p.tour){p.tour=null;if(gps.goal)toast('You have the wheel  ·  follow the pink line')}
   else if(!gps.goal)trip=null
  },
  // While parked at a monument the camera circles it.
  view(camera,time){
   const dt=Math.min(.1,Math.max(0,time-last));last=time
   if(!shown||Math.abs(p.speed)>1.5)return false
   const [x,z,height]=LOOK[shown.key]||[...shown.spot,shown.view[1]*.2]
   const [radius,high]=shown.view
   angle+=dt*.12
   camera.position.set(x+Math.cos(angle)*radius,high,z+Math.sin(angle)*radius)
   camera.lookAt(x,height,z)
   return true
  }
 }
}
