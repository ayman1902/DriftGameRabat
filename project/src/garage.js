import * as T from 'three'
import {paint} from './art.js'
import {blob} from './rides.js'

import {playable,lineup,vehicleIndex,tabs,tagsOf,choice,isRoadSlot,isBikeSlot,isCarSlot} from './vehicles.js'
import {paints,rims,setups,tuneOf,tune,dress} from './tune.js'
const $=id=>document.getElementById(id)
const icons={
 road:'M3 16v-4l2-5h14l2 5v4M3 12h18M5 16v3M19 16v3M7 14h1M16 14h1',
 fighter:'M12 2l2 7 8 6v2l-8-2-1 4 3 2v1l-4-1-4 1v-1l3-2-1-4-8 2v-2l8-6z',
 liner:'M12 2c1.5 0 2 2 2 4v3l8 5v2l-8-3v5l3 2v2l-5-1-5 1v-2l3-2v-5l-8 3v-2l8-5V6c0-2 .5-4 2-4z',
 heli:'M3 4h18M12 4v4M6 8h9c3 0 6 3 6 6v2H9l-3-4H2V8l2 2h2M9 20h11M12 16v4M17 16v4',
 boat:'M12 3v10M12 4l6 8h-6M11 6l-5 7h5M3 16h18l-2 4H5zM2 22c2-1 3 1 5 0s3 1 5 0 3 1 5 0 3 1 5 0',
 navy:'M12 8a3 3 0 100-6 3 3 0 000 6zM12 8v14M7 12h10M3 15c1 4 5 7 9 7s8-3 9-7'
}
export function showroom(renderer,models,p,choose,onClose,changed=()=>{}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,90)
 scene.background=paint(16,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h)
  for(const [t,col] of [[0,'#10162f'],[.39,'#344968'],[.56,'#c68085'],[.725,'#ffc281'],[1,'#6a4968']])grad.addColorStop(t,col)
  c.fillStyle=grad;c.fillRect(0,0,w,h)
 })
 scene.add(new T.HemisphereLight(0xe3f6ff,0xd8b2c9,1.83))
 for(const [x,y,z,color] of [[-5,7,4,0xffe4c4],[4,4,-6,0xcbe8ff]]){
  const sun=new T.DirectionalLight(color,1.84)
  sun.position.set(x,y,z);scene.add(sun)
 }
 const floor=new T.Mesh(new T.CircleGeometry(39,120),new T.MeshPhongMaterial({color:0x242a40,shininess:45,specular:0x575076}))
 floor.rotation.x=-Math.PI/2;scene.add(floor)
 for(const r of [3.57,3.68,6.9]){
  const ring=new T.Mesh(new T.RingGeometry(r,r+(r===3.57?.027:.008),156),new T.MeshBasicMaterial({color:r===3.57?0xffac82:0xb69cb2}))
  ring.rotation.x=-Math.PI/2;ring.position.y=.002;scene.add(ring)
 }
 const stage=new T.Group()
 scene.add(stage)
 const shadow=blob(4,7)
 shadow.position.y=.014;stage.add(shadow)
 let preview,index=0,spin=0,grab=null,delay=0,tab='road'
 const size=new T.Vector3(),listed=()=>playable.filter(i=>tab==='all'||tagsOf(i).includes(tab))
 function show(i){
  index=(i+models.length)%models.length
  const [name,category,note,...values]=lineup[index]
  $('vehicleTitle').textContent=name
  if(!listed().includes(index))filter(tagsOf(index)[0])
  $('lineup').children[index]?.scrollIntoView?.({block:'nearest',inline:'center'})
  $('category').textContent=(1+listed().indexOf(index))+' / '+listed().length+'   ·   '+category
  $('description').textContent=note
  $('values').replaceChildren(...values.map(v=>{const e=document.createElement('span');e.textContent=v;return e}))
  $('choose').textContent='Select '+name
  for(const [j,b] of [...$('lineup').children].entries())b.classList.toggle('chosen',index===j)
  if(preview)stage.remove(preview)
  preview=new T.Group()
  for(const child of models[index].children){
   if(child.name==='nitro'||child.name==='condensation')continue
   const part=child.clone()
   if(part.userData.radius){part.position.y=part.userData.radius;part.rotation.set(0,0,0)}
   preview.add(part)
  }
  preview.visible=true;preview.rotation.set(0,0,0)
  const road=isRoadSlot(index),bike=isBikeSlot(index)
  preview.position.set(0,road?.014:1.06,0)
  if(road&&!bike){
   const lift=models[index].userData.rideHeight||0
   preview.position.y+=lift
   for(const child of preview.children)if(child.userData.radius)child.position.y-=lift
  }
  // Fit every aircraft, ship and long truck to the same turntable footprint.
  new T.Box3().setFromObject(preview).getSize(size)
  const big=Math.max(size.x,size.z)
  if(!road)preview.scale.setScalar(6.1/big)
  else preview.scale.setScalar(bike?1.49:Math.min(1,6.4/big))
  stage.add(preview)
  shadow.scale.x=!road?1.53:bike?.58:1
  shadow.material.opacity=!road?.65:1
  spin=!road?-1.98:.746;delay=1
  mark()
 }
 // Paint, wheels and setup for the car or bike on the turntable.
 const hex=c=>'#'+c.toString(16).padStart(6,'0')
 function swatches(id,list,key){
  for(const [label,color] of list){
   const b=document.createElement('button')
   b.title=label;b.setAttribute('aria-label',label)
   b.dataset.color=color??''
   b.style.background=color==null?'conic-gradient(#ddd,#666,#ddd,#666,#ddd)':hex(color)
   b.onclick=()=>{tune(index,{[key]:color});dress(models[index],index);mark();changed()}
   $(id).append(b)
  }
 }
 function mark(){
  $('tune').hidden=!isRoadSlot(index)
  if(!isRoadSlot(index))return
  const look=tuneOf(index)
  $('mods').hidden=isBikeSlot(index)
  for(const b of $('mods').children){
   const [label,choices]=options[b.dataset.option]
   b.textContent=label+'   ·   '+choices[look[b.dataset.option]||0]
  }
  $('wheelBox').hidden=$('setupBox').hidden=isBikeSlot(index)
  for(const b of $('paintSwatches').children)b.classList.toggle('chosen',b.dataset.color===String(look.paint??''))
  for(const b of $('rimSwatches').children)b.classList.toggle('chosen',b.dataset.color===String(look.rim??''))
  for(const b of $('setupRow').children)b.classList.toggle('picked',b.dataset.setup===(look.setup||([1,6,33].includes(index)?'drift':'stock')))
 }
 const options={
  finish:['Finish',['Gloss','Metallic','Satin']],tint:['Glass',['Factory','Smoke','Bronze']],
  height:['Suspension',['Stock','Low','Raised']],aero:['Aero kit',['Factory','Wing','Wing + skirts']],
  stage:['Engine',['Stock','Sport','Race']],lock:['Steering',['Standard','Extra lock']],
  diff:['Differential',['Street','Drift']],spokes:['Rims',['Factory','Star','Mesh']]
 }
 for(const [key,[label,choices]] of Object.entries(options)){
  const b=document.createElement('button')
  b.dataset.option=key;b.title=label
  b.onclick=()=>{
   tune(index,{[key]:((tuneOf(index)[key]||0)+1)%choices.length})
   dress(models[index],index);show(index);changed()
  }
  $('mods').append(b)
 }
 swatches('paintSwatches',paints,'paint');swatches('rimSwatches',rims,'rim')
 for(const [id,label] of setups){
  const b=document.createElement('button')
  b.textContent=label;b.dataset.setup=id;$('setupRow').append(b)
  b.onclick=()=>{tune(index,{setup:id});mark();changed()}
 }
 // P and O step through the colours without the mouse.
 const nextColour=id=>{
  const all=[...$(id).children],at=all.findIndex(b=>b.classList.contains('chosen'))
  all[(at+1)%all.length].click()
 }
 function draw(dt){
  if(!grab&&(delay-=dt)<0)spin+=dt*.145
  stage.rotation.y=spin
  for(const part of preview.children)if(part.name==='rotor')part.rotation[part.userData.axis]+=dt*part.userData.speed*.35
  camera.aspect=innerWidth/innerHeight
  const dist=Math.max(10.1,(isRoadSlot(index)?21.8:17.4)/camera.aspect)
  camera.position.set(0,isRoadSlot(index)?2.59:4.67,dist)
  camera.lookAt(0,.89,0)
  camera.setViewOffset(innerWidth,innerHeight,-innerWidth*(isRoadSlot(index)?.024:.125),innerHeight*.058,innerWidth,innerHeight)
  renderer.render(scene,camera)
 }
 function close(picked){
  $('garage').hidden=true;grab=null;onClose(picked===true)
 }
 function apply(){
  choose(...choice(index))
  close(true)
 }
 for(const [i,entry] of lineup.entries()){
  const b=document.createElement('button')
  const name=document.createElement('b'),kind=document.createElement('small')
  name.textContent=entry[0];kind.textContent=entry[1]
  b.append(name,kind);b.title=entry[1];b.disabled=!playable.includes(i);b.onclick=()=>show(i);b.ondblclick=apply;$('lineup').append(b)
 }
 function filter(id){
  tab=id
  const list=listed()
  for(const b of $('tabs').children)b.classList.toggle('chosen',b.dataset.tab===id)
  for(const [j,b] of [...$('lineup').children].entries())b.hidden=!list.includes(j)
 }
 for(const [id,label] of tabs){
  const b=document.createElement('button')
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg><span>'+label+'</span><em>'+playable.filter(i=>tagsOf(i).includes(id)).length+'</em>'
  b.dataset.tab=id;$('tabs').append(b)
  b.onclick=()=>{filter(id);show(listed().includes(index)?index:listed()[0])}
 }
 filter('road')
 $('lineup').onwheel=e=>{$('lineup').scrollLeft+=e.deltaY+e.deltaX}
 const step=d=>{const list=listed();show(list[(list.indexOf(index)+d+list.length)%list.length])}
 const page=d=>{const i=tabs.findIndex(t=>t[0]===tab);$('tabs').children[(i+d+tabs.length)%tabs.length].click()}
 $('choose').onclick=apply;$('leave').onclick=close
 const drag=$('rotate')
 drag.onpointerdown=e=>{grab=e.clientX;drag.setPointerCapture(e.pointerId)}
 drag.onpointermove=e=>{if(grab!==null){spin+=(e.clientX-grab)*.012;grab=e.clientX;delay=4}}
 drag.onlostpointercapture=()=>grab=null
 return {draw,open(){$('garage').hidden=false;show(vehicleIndex(p));draw(0)},
 key(code){
  if(code==='ArrowLeft'||code==='KeyA')step(-1)
  if(code==='ArrowRight'||code==='KeyD')step(1)
  if(code==='ArrowUp'||code==='KeyQ')page(-1)
  if(code==='ArrowDown'||code==='KeyE')page(1)
  if(code==='Enter'||code==='Space')apply()
  if(code==='KeyP'&&isRoadSlot(index))nextColour('paintSwatches')
  if(code==='KeyO'&&isCarSlot(index))nextColour('rimSwatches')
  if(code==='Escape'||code==='KeyG')close()
 }}
}
