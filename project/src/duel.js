import * as T from 'three'
import {planeSlot} from './vehicles.js'
import {settings} from './settings.js'
const $=id=>document.getElementById(id)
const V=()=>new T.Vector3()
const unit=new T.Vector3(0,0,1)
export function duel(scene,models,p,keys,sound){
 const status=$('duel'),marker=$('target'),reticle=$('reticle')
 const shots=[],burst=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xff9f36,transparent:true}))
 scene.add(burst);burst.visible=false
 const me=V(),forward=V(),delta=V(),aim=V(),velocity=V(),screen=V(),desired=V()
 let foe=null,heading=0,clock=0,gun=0,lock=0,missile=0,life=100,hp=100,alarm=0,flare=0,fire=0,over='',targeted=true
 function clear(){
  if(foe)scene.remove(foe)
  foe=null;over='';burst.visible=false;lock=0;missile=gun=0
  for(const s of shots)s.visible=false
  status.hidden=marker.hidden=reticle.hidden=true
 }
 function start(){
  clear()
  // Reuse geometry, with a separate scene transform for the opponent.
  const rival=p.plane===8?0:8
  foe=new T.Group()
  for(const part of models[planeSlot(rival)].children)if(!part.isSprite)foe.add(part.clone())
  foe.name=rival?'Su-35':'F-22'
  scene.add(foe)
  heading=p.yaw+.08;clock=gun=missile=flare=lock=alarm=0;fire=5;life=hp=100;targeted=true
  foe.position.set(p.x-Math.sin(p.yaw)*510,p.y+12,p.z-Math.cos(p.yaw)*510)
  foe.rotation.y=heading
 }
 function shot(origin,dir,kind,guided=false){
  let s=shots.find(x=>!x.visible)
  if(!s){
   if(shots.length>=44)return
   s=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial())
   s.userData.dir=V();scene.add(s);shots.push(s)
  }
  const bullet=kind==='gun'
  s.visible=true;s.position.copy(origin).addScaledVector(dir,bullet?11:15)
  s.position.y-=1.3;s.userData.dir.copy(dir)
  s.scale.set(bullet?.28:.74,bullet?.28:.74,bullet?8:13)
  s.material.color.setHex(kind==='enemy'?0xff3729:bullet?0xffcd56:0xe8ffff)
  Object.assign(s.userData,{kind,guided,ttl:bullet?1.35:5})
  sound.combat(bullet?'shot':'launch')
 }
 function action(code){
  if(!foe||over)return
  if(code==='KeyQ'){targeted=!targeted;lock=0}
  if(code==='KeyF'&&flare<=0){
   flare=4;alarm=0
   for(const s of shots)if(s.userData.kind==='enemy')s.userData.guided=false
   sound.combat('lock')
  }
 }
 function update(dt,camera){
  const skill=settings.level
  if(p.type!==2)return
  me.set(p.x,p.y,p.z)
  forward.set(0,0,-1).applyQuaternion(models[planeSlot(p.plane)].quaternion)
  clock+=dt;gun-=dt;missile-=dt;flare-=dt;alarm-=dt;fire-=dt
  if(burst.visible){
   burst.scale.addScalar(58*dt)
   burst.material.opacity=Math.max(0,1-burst.scale.x/58)
   if(!burst.material.opacity)burst.visible=false
  }
  if(over)return
  let range=0
  if(foe){
   const pos=foe.position
   delta.subVectors(me,pos);range=delta.length()
   const yaw=Math.atan2(-delta.x,-delta.z)
   const sweep=clock<3?.03:Math.sin(clock*.67)*.48
   const error=yaw+sweep-heading
   const turn=clock<3?.04:T.MathUtils.clamp(Math.atan2(Math.sin(error),Math.cos(error)),-.32-skill*.08,.32+skill*.08)
   heading+=turn*dt
   const climb=T.MathUtils.clamp(delta.y*.23+18*Math.sin(clock*.56),-45,45)
   const speed=clock<3?85:Math.min(213,Math.max(85,p.speed+(range>650?34:-12)))
   velocity.set(-Math.sin(heading)*speed,climb,-Math.cos(heading)*speed)
   pos.addScaledVector(velocity,dt);pos.y=Math.max(145,pos.y)
   foe.rotation.set(Math.atan2(climb,speed),heading,turn*2,'YXZ')
   const facing=forward.dot(delta.normalize().negate())
   lock=targeted&&range<1600&&facing>.91?Math.min(1,lock+dt*1.55):0
   if(lock>=1&&!marker.classList.contains('locked'))sound.combat('lock')
   marker.classList.toggle('locked',lock>=1)
   marker.hidden=!targeted;reticle.hidden=false
   camera.updateMatrixWorld()
   screen.copy(pos).project(camera)
   const behind=screen.z>1
   const edge=Math.max(1,Math.abs(screen.x)/.88,Math.abs(screen.y)/.68)
   marker.style.left=(50+50*screen.x/edge*(behind?-1:1))+'%'
   marker.style.top=(50-50*screen.y/edge*(behind?-1:1))+'%'
   marker.textContent=(behind?'BEHIND  ':edge>1?'TURN  ':lock>=1?'LOCK  ':'')+foe.name+' · '+Math.round(range)+' m'
   screen.copy(me).addScaledVector(forward,500).project(camera)
   reticle.style.left=(50+screen.x*50)+'%';reticle.style.top=(50-screen.y*50)+'%'
   if(fire<=0&&range<1050&&velocity.normalize().dot(delta)<-.68){
    shot(pos,delta.negate(),'enemy',true)
    alarm=3.8;fire=8-skill*1.6
   }
   status.hidden=false
   status.textContent='ARMOR '+life+'    /    '+foe.name+'  '+hp+'    /    '+(alarm>0?'INCOMING   ·   F FLARE':flare>0?'FLARES '+Math.ceil(flare)+'s':'FLARES READY')+'    /    '+(missile>0?'RELOAD '+missile.toFixed(1):'E MISSILE')+'    ·    SPACE GUN'
  }
  if(!p.crashed&&!p.grounded){
   if(keys.has('Space')&&gun<=0){
    aim.copy(forward)
    if(foe&&lock===1&&range<800&&forward.dot(desired.subVectors(foe.position,me).normalize())>.992)
     aim.copy(foe.position).addScaledVector(velocity.normalize(),range*.13).sub(me).normalize()
    shot(me,aim,'gun');gun=.079
   }
   if(keys.has('Missile')&&missile<=0){
    shot(me,forward,'missile',lock===1);missile=2.3
   }
  }
  for(const s of shots)if(s.visible){
   const a=s.userData,enemy=a.kind==='enemy',bullet=a.kind==='gun'
   const target=enemy?me:foe?.position,step=dt*(bullet?840:enemy?295:445)
   if(target&&a.guided)a.dir.lerp(desired.subVectors(target,s.position).normalize(),1-Math.exp(-dt*(enemy?3.1:7))).normalize()
   s.quaternion.setFromUnitVectors(unit,a.dir)
   const gap=target?desired.subVectors(target,s.position):null
   if(gap&&gap.addScaledVector(a.dir,-T.MathUtils.clamp(gap.dot(a.dir),0,step)).length()<(bullet?12:19)){
    s.visible=false;sound.combat('shot')
    if(enemy){life=Math.max(0,life-25-skill*10);p.engineLoss=Math.min(.45,(100-life)*.0045);alarm=0}
    else hp=Math.max(0,hp-(bullet?(p.plane===5?24:10):55))
   }
   s.position.addScaledVector(a.dir,step)
   if((a.ttl-=dt)<=0||s.position.y<0)s.visible=false
  }
  if(foe&&(!hp||!life||p.crashed)){
   over=!life||p.crashed?'DEFEAT':'VICTORY'
   if(!hp)foe.visible=false
   burst.position.copy(hp?me:foe.position);burst.scale.setScalar(2);burst.material.opacity=1;burst.visible=true
   sound.combat('blast')
   for(const s of shots)s.visible=false
   marker.hidden=reticle.hidden=true
   status.textContent=over+'    /    R  REMATCH    ·    5  FREE FLIGHT'
  }
 }
 return {start,clear,action,update,get active(){return !!foe},get over(){return over}}
}
