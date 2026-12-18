import * as T from 'three'
// One timed attempt and a compact ghost of the best local run, sampled at 10 Hz.
export function midnight(scene,p,models,notify){
 const panel=document.getElementById('nightRun')
 let current=null,best=null,ghost=null
 try{best=JSON.parse(localStorage.getItem('midnightV3'))}catch{}
 const material=new T.MeshBasicMaterial({color:0x5ee7ff,transparent:true,opacity:.19,depthWrite:false})
 function stop(){
  current=null;panel.hidden=true
  if(ghost)scene.remove(ghost)
  ghost=null
 }
 function begin(slot){
  stop()
  if(best?.frames?.length&&models[best.slot]){
   ghost=new T.Group()
   for(const m of models[best.slot].children)if(m.isMesh||m.userData.radius){
    const c=m.clone()
    c.traverse(o=>{if(o.isMesh)o.material=material})
    ghost.add(c)
   }
   scene.add(ghost)
  }
  current={slot,frames:[],score:0,clock:0,prev:0}
  panel.hidden=false
 }
 function update(dt){
  const s=current
  if(!s)return
  s.clock+=dt
  s.score+=Math.max(0,p.points-s.prev);s.prev=p.points
  const n=Math.floor(s.clock*10)
  if(n>=s.frames.length)s.frames.push([p.x,p.y,p.z,p.yaw].map(x=>Math.round(x*1000)/1000))
  if(ghost){
   const a=best.frames[n],b=best.frames[n+1]||a
   ghost.visible=!!a
   if(a){
    const f=s.clock*10-n
    ghost.position.set(...a.slice(0,3).map((x,i)=>x+(b[i]-x)*f))
    ghost.rotation.y=a[3]+Math.atan2(Math.sin(b[3]-a[3]),Math.cos(b[3]-a[3]))*f
    ghost.visible=ghost.position.distanceToSquared(models[s.slot].position)>3
   }
  }
  panel.textContent='MIDNIGHT   /   '+Math.ceil(60-s.clock)+' s     ·     '+Math.floor(s.score)+' PTS     /     BEST '+Math.floor(best?.score||0)
  if(s.clock>=60){
   const record=s.score>(best?.score||0)
   if(record){
    best=s
    try{localStorage.setItem('midnightV3',JSON.stringify(best))}catch{}
   }
   notify((record?'New record':'Midnight')+'   /   '+Math.floor(s.score)+' pts  ·  4 to retry')
   stop()
  }
 }
 return {begin,stop,update,get active(){return !!current}}
}
