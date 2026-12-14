import {gps,clearRoute,updateRoute,waypoint,meters} from './streets.js'
import {bounds,clamp,places,nearest} from './island.js'

const $=id=>document.getElementById(id)
const [left,top,right,bottom]=bounds,midX=(left+right)/2,midZ=(top+bottom)/2
let zoom=1,cx=midX,cz=midZ,fit=1,drag,selected=-1
const color='#ff62cc'
function worldPos(e){
 const rect=$('atlas').getBoundingClientRect()
 return {x:cx+(e.clientX-rect.left-rect.width/2)/fit,z:cz+(e.clientY-rect.top-rect.height/2)/fit}
}
function frameRoute(p){
 if(!gps.goal)return
 const {width:w,height:h}=$('atlas').getBoundingClientRect()
 const unit=Math.min((w-25)/(right-left),(h-25)/(bottom-top))
 let x0=p.x,x1=p.x,z0=p.z,z1=p.z
 for(const {x,z} of gps.path){
  x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)
 }
 zoom=clamp(Math.min((w-120)/Math.max(1,x1-x0),(h-65)/Math.max(1,z1-z0))/unit,1,10)
 cx=(x0+x1)*.5;cz=(z0+z1)*.5
}
function pin(c,x,y,r){
 c.save();c.translate(x,y)
 c.fillStyle=color;c.strokeStyle='white';c.lineWidth=2
 c.beginPath();c.arc(0,-r*1.52,r,Math.PI*.78,Math.PI*2.22)
 c.lineTo(0,0);c.closePath();c.fill();c.stroke()
 c.fillStyle='#361c42';c.beginPath();c.arc(0,-r*1.5,r*.37,0,7);c.fill()
 c.restore()
}
export function routeLine(c,p,width){
 if(!gps.goal)return
 c.lineJoin='round';c.lineCap='round'
 c.beginPath();c.moveTo(p.x,p.z)
 for(let i=gps.index;i<gps.path.length;i++){
  const a=gps.path[i]
  c.lineTo(a.x,a.z)
 }
 c.strokeStyle='#261c3f';c.lineWidth=width*1.78;c.stroke()
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
export function miniTarget(c,p,scale){
 if(!gps.goal)return
 const x=gps.goal.x-p.x,z=gps.goal.z-p.z
 const d=Math.hypot(x,z)*scale
 const u=(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))*scale,v=(x*Math.sin(p.yaw)+z*Math.cos(p.yaw))*scale
 if(d<168)pin(c,u,v,14)
 else{
  c.save();c.rotate(Math.atan2(u,-v));c.fillStyle=color;c.strokeStyle='white';c.lineWidth=2.5
  c.beginPath();c.moveTo(0,-192);c.lineTo(13,-171);c.lineTo(-13,-171);c.closePath();c.fill();c.stroke()
  c.restore()
 }
}
export function guidance(p,toast){
 const arrival=updateRoute(p)
 if(arrival){toast('Arrived   •   '+arrival);selected=-1}
 $('guide').hidden=!gps.goal
 if(!gps.goal)return
 $('symbol').textContent=({Left:'↰',Right:'↱','Turn around':'↶',Continue:'↑',Direct:'✈'})[gps.turn]
 $('turn').textContent=(gps.turn==='Turn around'?'Turn around':gps.turn+'   ·   '+meters(gps.next))+(gps.street?'  '+gps.street:'')
 $('remaining').textContent=gps.goal.name+'   •   '+meters(gps.remaining)+' left'
}
export function atlas(p,tile){
 const canvas=$('atlas'),c=canvas.getContext('2d'),rect=canvas.getBoundingClientRect()
 const w=rect.width,h=rect.height
 if(!w||!h)return
 canvas.width=Math.round(w*2);canvas.height=Math.round(h*2)
 c.scale(2,2);c.fillStyle='#153950';c.fillRect(0,0,w,h)
 fit=Math.min((w-25)/(right-left),(h-25)/(bottom-top))*zoom
 c.save();c.translate(w/2,h/2);c.scale(fit,fit);c.translate(-cx,-cz)
 c.drawImage(tile,left,top,right-left,bottom-top)
 routeLine(c,p,4.2/fit)
 c.restore()
 const px=x=>(x-cx)*fit+w/2,py=z=>(z-cz)*fit+h/2
 for(const [i,[name,x,z]] of places.entries()){
   const u=px(x),v=py(z)
   if(u<0||v<0||u>w||v>h)continue
   const chosen=gps.goal&&selected===i
   c.textAlign='center';c.fillStyle=chosen?color:'#ffd28c';c.strokeStyle='#1b253c';c.lineWidth=1.8
   c.beginPath();c.arc(u,v,chosen?11:9,0,7);c.fill();c.stroke()
   c.fillStyle='#1b253c';c.font='bold 11px Arial';c.fillText(i+1,u,v+4)
   if((chosen||zoom>=2.3)&&Math.hypot(u-px(p.x),v-py(p.z))>19){
    c.font='bold 12px Segoe UI';const leftSide=u>w*.62;c.textAlign=leftSide?'right':'left'
    const tx=u+(leftSide?-14:14)
    c.lineWidth=3.5;c.strokeText(name,tx,v+4);c.fillStyle='white';c.fillText(name,tx,v+4)
   }
 }
 if(gps.goal&&selected<0)pin(c,px(gps.goal.x),py(gps.goal.z),10)
 c.translate(px(p.x),py(p.z));c.rotate(-p.yaw)
 c.beginPath();c.moveTo(0,-12);c.lineTo(9,11);c.lineTo(0,7);c.lineTo(-9,11);c.closePath()
 c.fillStyle='#62ffe3';c.strokeStyle='#17253c';c.lineWidth=2;c.fill();c.stroke()
}
export function controls(p,redraw,resume,travel){
 const canvas=$('atlas')
 function refresh(){
   updateRoute(p,false)
   frameRoute(p)
   $('summary').textContent=gps.goal?gps.goal.name+'   •   '+meters(gps.remaining)+(p.type===2?'   ·   Direct flight':'   ·   Road route'):'Click a street or choose a destination'
   $('startRoute').disabled=$('jump').disabled=$('clear').hidden=!gps.goal
   for(const [i,b] of [...$('places').children].entries())b.classList.toggle('chosen',!!gps.goal&&i===selected)
   redraw()
 }
 function choose(i,x,z){
  selected=i;p.cruise=false
  const place=places[i]
  waypoint(p,place?.[1]??x,place?.[2]??z,place?.[0])
  refresh()
 }
 for(const [i,place] of places.entries()){
  const button=document.createElement('button')
  button.textContent=(i+1)+'  '+place[0];button.onclick=()=>choose(i)
  $('places').append(button)
 }
 $('startRoute').onclick=resume
 $('jump').onclick=()=>{
   if(!gps.goal)return
   const {x,z,name}=gps.goal
   const target=places[selected]||[name,x,z,nearest(x,z).yaw]
   selected=-1;clearRoute();magnify(0);travel(target)
 }
 $('clear').onclick=()=>{selected=-1;clearRoute();magnify(0);refresh()}
 function magnify(factor,at={x:cx,z:cz}){
  const next=clamp(zoom*factor,1,12)
  cx=clamp(at.x+(cx-at.x)*zoom/next,left,right);cz=clamp(at.z+(cz-at.z)*zoom/next,top,bottom)
  if(next===1){cx=midX;cz=midZ}
  zoom=next;redraw()
 }
 $('zin').onclick=()=>magnify(1.6)
 $('zout').onclick=()=>magnify(1/1.6)
 $('fit').onclick=()=>magnify(0)
 canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(e.deltaY<0?1.27:1/1.27,worldPos(e))},{passive:false})
 canvas.onpointerdown=e=>{
  if(e.button!==0)return
  if(e.isTrusted)canvas.setPointerCapture(e.pointerId)
  drag={u:e.clientX,v:e.clientY,cx,cz}
 }
 canvas.onpointermove=e=>{
   if(!drag)return
   const dx=e.clientX-drag.u,dz=e.clientY-drag.v
   if(Math.hypot(dx,dz)>4)drag.moved=true
   if(!drag.moved)return
   cx=clamp(drag.cx-dx/fit,left,right);cz=clamp(drag.cz-dz/fit,top,bottom)
   redraw()
 }
 canvas.onpointerup=e=>{
   if(!drag)return
   if(!drag.moved){
     const {x,z}=worldPos(e)
     const i=places.findIndex(([,u,v])=>Math.hypot(u-x,v-z)*fit<12)
     if(i!==-1||x>=left&&x<=right&&z>=top&&z<=bottom)choose(i,x,z)
   }
   drag=null
 }
 canvas.onpointercancel=()=>drag=null
 return ()=>{if(!gps.goal)magnify(0);refresh()}
}
