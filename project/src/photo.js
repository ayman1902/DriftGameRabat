// Photo mode: the world freezes, the camera flies free around your ride, and
// the picture is saved to the computer.
const $=id=>document.getElementById(id)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const looks=[['Natural','none'],['Golden','sepia(.28) saturate(1.35) contrast(1.05)'],
 ['Vivid','saturate(1.6) contrast(1.12)'],['Mono','grayscale(1) contrast(1.2)'],['Faded','saturate(.65) contrast(.92) brightness(1.08)']]

export function photoMode({canvas,draw,ground,onClose,onSaved}){
 let active=false,look=0,target,yaw=0,pitch=.2,dist=8,fov=45,drag=null,shot=0
 const held=new Set()
 const label=()=>{$('photoLook').textContent='Look: '+looks[look][0];canvas.style.filter=looks[look][1]}
 function apply(camera){
  const flat=Math.cos(pitch)*dist
  camera.position.set(target.x+Math.sin(yaw)*flat,target.y+Math.sin(pitch)*dist,target.z+Math.cos(yaw)*flat)
  camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.25)
  camera.lookAt(target.x,target.y,target.z)
  camera.fov=fov;camera.near=.1;camera.clearViewOffset();camera.updateProjectionMatrix()
 }
 // Draw one more frame and copy it straight out, with the chosen look.
 function take(){
  draw()
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
  const c=out.getContext('2d');c.filter=looks[look][1];c.drawImage(canvas,0,0)
  c.filter='none';c.font='italic 900 '+Math.round(out.height*.026)+'px Arial';c.fillStyle='#ffffffcc'
  c.textAlign='right';c.fillText('RABAT RUSH',out.width-out.height*.025,out.height*.97)
  const png=out.toDataURL('image/png')
  $('photoFlash').classList.remove('go');void $('photoFlash').offsetWidth;$('photoFlash').classList.add('go')
  shot++
  onSaved(png,'rabat-rush-photo-'+Date.now()+'.png')
 }
 function close(){
  if(!active)return
  active=false;held.clear();drag=null;canvas.style.filter='none';$('photo').hidden=true
  onClose()
 }
 $('photoShot').onclick=e=>{e.currentTarget.blur();take()}
 $('photoLook').onclick=e=>{e.currentTarget.blur();look=(look+1)%looks.length;label()}
 $('photoClose').onclick=close
 $('photoBar').onpointerdown=e=>e.stopPropagation()
 const pad=$('photoDrag')
 pad.onpointerdown=e=>{drag=[e.clientX,e.clientY];pad.setPointerCapture(e.pointerId)}
 pad.onpointermove=e=>{
  if(!drag)return
  yaw-=(e.clientX-drag[0])*.006;pitch=clamp(pitch+(e.clientY-drag[1])*.005,-.2,1.45);drag=[e.clientX,e.clientY]
 }
 pad.onlostpointercapture=()=>drag=null
 pad.onwheel=e=>{e.preventDefault();dist=clamp(dist*(1+Math.sign(e.deltaY)*.12),2.4,90)}
 window.addEventListener('keyup',e=>held.delete(e.code))
 return {
  get active(){return active},
  open(at,heading,size){
   active=true;target={x:at.x,y:at.y+size*.08+.6,z:at.z};yaw=heading+2.4;pitch=.18;dist=size;fov=45;held.clear()
   $('photo').hidden=false;label()
  },
  close,apply,
  key(code){
   if(code==='Escape'||code==='KeyO')close()
   else if(code==='Enter'||code==='Space')take()
   else if(code==='KeyL')$('photoLook').click()
   else held.add(code)
  },
  // Move the focus point with the keys or a controller.
  step(dt,pads){
   const k=(a,b)=>(held.has(a)||held.has(b)?1:0)
   const ax=i=>Math.abs(pads?.axes[i]||0)>.15?pads.axes[i]:0,btn=i=>pads?.buttons[i]?.value||0
   const forward=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),side=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')
   const speed=dt*Math.max(4,dist*.7),s=Math.sin(yaw),c=Math.cos(yaw)
   target.x+=(-s*forward+c*side)*speed;target.z+=(-c*forward-s*side)*speed
   target.y=clamp(target.y+(k('KeyE','KeyE')-k('KeyQ','KeyQ')+btn(5)-btn(4))*speed,.3,900)
   yaw-=ax(2)*dt*2.2;pitch=clamp(pitch+ax(3)*dt*1.6,-.2,1.45)
   dist=clamp(dist*(1+(ax(1)+btn(6)-btn(7))*dt),2.4,90)
   fov=clamp(fov+(k('KeyX','Minus')-k('KeyZ','Equal'))*dt*25,18,80)
  }
 }
}
