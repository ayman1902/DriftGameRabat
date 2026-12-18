import * as T from 'three'
import {lineup,choice,playable,vehicleIndex} from './vehicles.js'
import {settings} from './settings.js'
const $=id=>document.getElementById(id)
const modes=['Director','Roadside','Drone','Chase']
const up=new T.Vector3(0,1,0)
const sample=()=>({time:0,position:new T.Vector3(),rotation:new T.Quaternion(),slot:0,spin:0,steer:0})
// A bounded history of player transforms. Playback never rewinds physics.
export function replay({models,camera,player,select,pause,notify,draw}){
 const ring=Array.from({length:640},sample)
 let next=0,count=0,last=-1,clock=0,mode=0,rate=1,frozen=false,active=false
 let start=0,end=0,held=0,menu=false,hover=0,flight=null
 const aim=new T.Vector3(),offset=new T.Vector3(),ground=new T.Vector3()
 const read=i=>ring[(next-count+i+ring.length)%ring.length]
 const wheel=$('wheel'),bar=$('replay'),items=playable.filter(i=>choice(i)[0]!==1).sort((a,b)=>choice(a)[0]-choice(b)[0])
 const nodes=items.map((i,n)=>{
  const b=document.createElement('button')
  const air=choice(i)[0]===2,group=items.filter(k=>choice(k)[0]===choice(i)[0])
  const a=2*Math.PI*group.indexOf(i)/group.length
  b.textContent=lineup[i][0]
  b.style.left=(50+(air?25:44)*Math.sin(a))+'%'
  b.style.top=(50-(air?25:44)*Math.cos(a))+'%'
  b.onpointerenter=()=>highlight(n)
  b.onclick=()=>finish(true)
  wheel.append(b)
  return b
 })
 function highlight(n){
  hover=(n+nodes.length)%nodes.length
  nodes.forEach((b,i)=>b.classList.toggle('picked',hover===i))
 }
 function switchTo(type,id){
  const from=camera.position.clone(),rotation=camera.quaternion.clone()
  select(type,id)
  if(settings.transition)flight={from,rotation,elapsed:0}
  notify(lineup[vehicleIndex(player)][0])
 }
 function finish(commit){
  clearTimeout(held);held=0
  if(menu){
   menu=false;wheel.hidden=true;pause(false)
   if(commit)switchTo(...choice(items[hover]))
  }else if(commit)switchTo(player.type===2?0:2)
 }
 function toggle(){
  if(active){
   active=false;bar.hidden=true;pause(false);return
  }
  if(count<4){notify('Drive or fly for a moment first');return}
  end=read(count-1).time;start=Math.max(read(0).time,end-20)
  clock=start;rate=1;mode=0;active=true;frozen=false;flight=null
  pause(true);bar.hidden=false
 }
 function input(code,down){
  if(code==='Tab'&&!active){
   if(!down){if(held)finish(true);return}
   if(!held)held=setTimeout(()=>{
    menu=true;pause(true);wheel.hidden=false;highlight(Math.max(0,items.indexOf(vehicleIndex(player))))
   },300)
   return
  }
  if(!down)return
  if(menu){
   if(code==='Escape')finish(false)
   else if(code==='Enter')finish(true)
   else if(code.startsWith('Arrow'))highlight(hover+(['ArrowLeft','ArrowUp'].includes(code)?-1:1))
   return
  }
  if(code==='KeyU'||code==='Escape')toggle()
  if(!active)return
  if(code==='KeyC')mode=(mode+1)%modes.length
  if(code==='KeyH')bar.hidden=!bar.hidden
  if(code==='Space')frozen=!frozen
  if(code==='KeyS')rate=rate===1?.35:1
  if(code==='ArrowRight'||code==='ArrowLeft')clock=T.MathUtils.clamp(clock+(code==='ArrowLeft'?-2:2),start,end)
 }
 function frame(dt){
  if(!frozen)clock+=dt*rate
  if(clock>end)clock=start
  let l=0,r=count-1
  while(r-l>1){const m=(l+r)>>1;if(read(m).time>clock)r=m;else l=m}
  const a=read(l),b=read(r),model=models[a.slot]
  const fly=choice(a.slot)[0]===2
  const f=a.slot===b.slot&&a.position.distanceToSquared(b.position)<2500?(clock-a.time)/(b.time-a.time):0
  for(const m of models)m.visible=m===model
  model.position.lerpVectors(a.position,b.position,f)
  model.quaternion.slerpQuaternions(a.rotation,b.rotation,f)
  for(const w of model.userData.wheels){
   w.rotation.x=T.MathUtils.lerp(a.spin,b.spin,f)
   if(w.position.z<0)w.rotation.y=T.MathUtils.lerp(a.steer,b.steer,f)
  }
  const age=clock-start,angle=mode||[3,1,2][Math.floor(age/3)%3]
  aim.copy(model.position);aim.y+=fly?0:.84
  if(angle===1){
   const anchor=read(Math.min(count-1,Math.floor(l/54)*54+27))
   if(anchor.slot===a.slot&&anchor.position.distanceTo(aim)<250)ground.copy(anchor.position)
   else ground.copy(aim)
   camera.position.copy(ground).add(offset.set(fly?52:5,fly?18:1.25,fly?30:5))
  }else if(angle===2){
   const radius=fly?48:12
   camera.position.copy(aim).add(offset.set(Math.cos(age*.42)*radius,radius*1.2,Math.sin(age*.42)*radius))
  }else camera.position.copy(aim).add(offset.set(fly?6:1.7,fly?8:1.5,fly?33:7).applyQuaternion(model.quaternion))
  camera.up.copy(up);camera.lookAt(aim);camera.near=.12;camera.fov=52;camera.updateProjectionMatrix()
  $('replayTime').textContent=modes[mode]+'    /    '+age.toFixed(1)+' s    /    '+(frozen?'Paused':rate+'×')
  $('progress').value=age/Math.max(.01,end-start)
  draw(fly,model)
 }
 return {input,frame,get active(){return active},get menu(){return menu},get held(){return held},
  reset(){last=-1;count=0;flight=null;if(held)finish(false)},
  record(time,dt,slot){
   if(flight){
    const t=Math.min(1,(flight.elapsed+=dt)/.85),f=t*t*(3-2*t)
    camera.position.lerp(flight.from,1-f)
    camera.position.y+=Math.sin(t*Math.PI)*55
    camera.quaternion.slerp(flight.rotation,1-f)
    if(t===1)flight=null
   }
   if(time-last<1/31)return
   const m=models[slot],s=ring[next],w=m.userData.wheels[0]
   s.time=time;s.slot=slot;s.position.copy(m.position);s.rotation.copy(m.quaternion)
   s.spin=w?.rotation.x||0;s.steer=w?.rotation.y||0
   next=(next+1)%ring.length;count=Math.min(count+1,ring.length);last=time
  }}
}
