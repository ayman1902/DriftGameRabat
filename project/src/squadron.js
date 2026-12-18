import * as T from 'three'
import {airport,runwayPoint,strip} from './runway.js'
import {alignJet} from './aerobatics.js'
import {planeSlot} from './vehicles.js'

export const course=[[350,0,400],[850,0,400],[1350,40,420],[1900,120,450],[2450,150,470],[3000,95,470],[3560,0,445],[4120,-75,415],[4680,-100,400],[5200,-90,400]]
export function crossed(previous,current,gate,radius){
 const [along,side,height]=gate
 if(previous.along>=along||current.along<along)return 0
 const f=(along-previous.along)/(current.along-previous.along)
 const x=previous.side+(current.side-previous.side)*f-side
 const y=previous.y+(current.y-previous.y)*f-height
 return x*x+y*y<=radius**2?1:-1
}
export const rank=n=>['Cadet','Pilot','Flight lead','Ace'][Math.min(3,n)]
export function squadron(scene,p,models,toast){
 const el=document.getElementById('sortie')
 const missions=['Flight school','Atlantic sprint','Engine failure']
 let log={}
 try{log=JSON.parse(localStorage.getItem('pilot33')||'{}')||{}}catch{}
 const completed=()=>missions.filter((_,i)=>log[i]>0).length
 const save=()=>{try{localStorage.setItem('pilot33',JSON.stringify(log))}catch{}}
 const colors=[0xa5b2b9,0xec3a24,0x1facaf,0xffc441]
 const gates=new T.Group(),geo=new T.TorusGeometry(1,.025,8,60)
 for(let i=0;i<course.length;i++){
  const ring=new T.Mesh(geo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false}))
  ring.rotation.y=airport.yaw
  gates.add(ring)
 }
 scene.add(gates);gates.visible=false
 const wing=new T.Group(),target=new T.Vector3(),dir=new T.Vector3(),orientation=new T.Quaternion()
 scene.add(wing);wing.visible=false
 let mode=-1,done=false,elapsed=0,gate=0,last=null
 const point=()=>({...strip(p.x,p.z),y:p.y})
 function stop(){
  mode=-1;gates.visible=wing.visible=false;el.hidden=true;done=false;p.engineLoss=0
 }
 function start(which){
  stop();mode=which;elapsed=gate=0;el.hidden=false
  if(mode===2){
   p.engineLoss=.7
   el.textContent='ENGINE FAILURE   /   Land and brake on runway  ·  S brake'
   return
  }
  Object.assign(p,runwayPoint(0),{y:400,yaw:airport.yaw,bank:0,pitch:0,flightPath:0,speed:118,lever:.52,throttle:.52,alpha:.0365})
  alignJet(p);last=point()
  const radius=mode===0?112:66
  gates.children.forEach((ring,i)=>{
   const [along,side,y]=course[i],a=runwayPoint(along,mode===0?side*.36:side)
   ring.position.set(a.x,mode===0?400+(y-400)*.45:y,a.z)
   ring.scale.setScalar(radius);ring.visible=i<3
  })
  gates.visible=true
 }
 function finish(ok,why){
  done=true;gates.visible=false
  const best=log[mode]
  if(ok){log[mode]=Math.min(elapsed,best||Infinity);save()}
  el.textContent=(ok?rank(completed()).toUpperCase()+'  /  '+elapsed.toFixed(2)+' s  ·  BEST '+log[mode].toFixed(2)+' s':why)+'    R Retry    2 Next'
  if(ok&&!best)toast('Wingtip paint unlocked  ·  T to change')
 }
 function formation(){
  wing.visible=!wing.visible
  if(wing.visible){
   wing.clear()
   for(const part of models[planeSlot(p.plane===0?8:0)].children){
    if(part.isSprite||part.name==='condensation'||part.name==='undercarriage'||!part.visible)continue
    wing.add(part.clone())
   }
   wing.position.set(19,3,-27).applyQuaternion(p.frame).add(dir.set(p.x,p.y,p.z))
   wing.quaternion.copy(p.frame)
  }
  toast(wing.visible?'Formation on  ·  0 to dismiss':'Formation off')
 }
 function update(dt){
  if(wing.visible){
   if(p.crashed||p.grounded||!p.frame)wing.visible=false
   else{
    // Pursue an offset station with a short lead to absorb turn lag.
    target.set(19,3,-27-p.speed*.24).applyQuaternion(p.frame).add(dir.set(p.x,p.y,p.z))
    wing.position.lerp(target,1-Math.exp(-dt*4.15))
    orientation.copy(p.bodyFrame||p.frame)
    wing.quaternion.slerp(orientation,1-Math.exp(-dt*3.8))
   }
  }
  if(mode<0||done)return
  elapsed+=dt
  if(p.crashed)return finish(false,'IMPACT')
  if(mode===2){
   if(p.grounded&&Math.abs(p.speed)<.5)return finish(true)
   el.textContent='ENGINE FAILURE   ·   '+(p.grounded?'Hold S to stop':'Gear down  /  Align with runway')+'   ·   R retry   2 exit'
   return
  }
  const now=point(),ring=gates.children[gate],pos=strip(ring.position.x,ring.position.z)
  const hit=crossed(last,now,[pos.along,pos.side,ring.position.y],ring.scale.x)
  last=now
  if(hit<0||now.along>pos.along+5)return finish(false,'MISSED GATE')
  if(hit>0&&++gate===course.length)return finish(true)
  if(elapsed>120)return finish(false,'TIME UP')
  gates.children.forEach((r,i)=>{
   r.visible=i>=gate&&i<=gate+2
   r.material.opacity=i===gate?.96:i===gate+1?.49:.21
   r.material.color.setHex(i===gate?0x5bffdb:0xffffff)
  })
  el.textContent=missions[mode].toUpperCase()+'   '+(gate+1)+' / '+course.length+'   '+elapsed.toFixed(1)+' s  ·  R retry  2 next'
 }
 return {stop,start,update,formation,get mode(){return mode},get accent(){return colors[log.paint||0]},
  paint(){log.paint=((log.paint||0)+1)%(completed()+1);save();toast(completed()?'Wingtip paint  '+(log.paint+1):'Finish a flight mission to unlock paint')},
  get title(){return rank(completed())+'  ·  '+completed()+'/3'}}
}
