import * as T from 'three'
import {paint} from './art.js'
import {blob} from './rides.js'

import {lineup,vehicleIndex,tabs,tagsOf,choice,CARS,ROAD} from './vehicles.js'
import {paints,rims,setups,tuneOf,tune,dress} from './tune.js'
const $=id=>document.getElementById(id)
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
 let preview,index=0,spin=0,grab=null,delay=0,tab='all'
 const size=new T.Vector3(),listed=()=>lineup.map((_,i)=>i).filter(i=>tab==='all'||tagsOf(i).includes(tab))
 function show(i){
  index=(i+models.length)%models.length
  const [name,category,note,...values]=lineup[index]
  $('vehicleTitle').textContent=name
  if(!listed().includes(index))filter('all')
  $('category').textContent=(1+listed().indexOf(index))+' / '+listed().length+'   ·   '+category
  $('description').textContent=note
  $('values').replaceChildren(...values.map(v=>{const e=document.createElement('span');e.textContent=v;return e}))
  $('choose').textContent='Select '+name
  for(const [j,b] of [...$('lineup').children].entries())b.classList.toggle('chosen',index===j)
  if(preview)stage.remove(preview)
  preview=new T.Group()
  for(const child of models[index].children){
   if(child.name==='nitro')continue
   const part=child.clone()
   if(part.userData.radius){part.position.y=part.userData.radius;part.rotation.set(0,0,0)}
   preview.add(part)
  }
  preview.visible=true;preview.rotation.set(0,0,0)
  preview.position.set(0,index>=ROAD?1.06:.014,0)
  // Fit every aircraft to the same turntable footprint.
  if(index>=ROAD){
   new T.Box3().setFromObject(preview).getSize(size)
   preview.scale.setScalar(6.1/Math.max(size.x,size.z))
  }else preview.scale.setScalar(index===CARS?1.49:1)
  stage.add(preview)
  shadow.scale.x=index>=ROAD?1.53:index===CARS?.58:1
  shadow.material.opacity=index>=ROAD?.65:1
  spin=index>=ROAD?-1.98:.746;delay=1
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
  $('tune').hidden=index>=ROAD
  if(index>=ROAD)return
  const look=tuneOf(index)
  $('wheelBox').hidden=$('setupBox').hidden=index===CARS
  for(const b of $('paintSwatches').children)b.classList.toggle('chosen',b.dataset.color===String(look.paint??''))
  for(const b of $('rimSwatches').children)b.classList.toggle('chosen',b.dataset.color===String(look.rim??''))
  for(const b of $('setupRow').children)b.classList.toggle('picked',b.dataset.setup===(look.setup||'stock'))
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
  const dist=Math.max(9.75,16.3/camera.aspect)
  camera.position.set(0,index>=ROAD?4.67:2.59,dist)
  camera.lookAt(0,.89,0)
  camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.149,-innerHeight*.02,innerWidth,innerHeight)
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
  b.textContent=entry[0];b.title=entry[1];b.onclick=()=>show(i);b.ondblclick=apply;$('lineup').append(b)
 }
 function filter(id){
  tab=id
  const list=listed()
  for(const b of $('tabs').children)b.classList.toggle('chosen',b.dataset.tab===id)
  for(const [j,b] of [...$('lineup').children].entries())b.hidden=!list.includes(j)
 }
 for(const [id,label] of tabs){
  const b=document.createElement('button')
  b.textContent=label;b.dataset.tab=id;$('tabs').append(b)
  b.onclick=()=>{filter(id);show(listed().includes(index)?index:listed()[0])}
 }
 filter('all')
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
  if(code==='KeyP'&&index<ROAD)nextColour('paintSwatches')
  if(code==='KeyO'&&index<CARS)nextColour('rimSwatches')
  if(code==='Escape'||code==='KeyG')close()
 }}
}
