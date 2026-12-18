import * as T from 'three'
import {planeSlot} from './vehicles.js'
const clamp=T.MathUtils.clamp
// Add hinged trailing edges and vectoring exhausts to the two display fighters.
export function airframes(models){
 const surfaces=new Map()
 const titanium=new T.MeshStandardMaterial({color:0x737982,metalness:.44,roughness:.52})
 const graphite=new T.MeshStandardMaterial({color:0x282c35,metalness:.48})
 for(const plane of [0,8]){
  const jet=models[planeSlot(plane)],su=plane===8,parts=[]
  const stripe=new T.MeshLambertMaterial({color:0x159190})
  for(const sign of [-1,1]){
   const add=(parent,geometry,mat,x,y,z)=>{
    const mesh=new T.Mesh(geometry,mat)
    mesh.position.set(x,y,z);parent.add(mesh);return mesh
   }
   const flap=add(jet,new T.BoxGeometry(su?3.5:3.22,.09,.63),titanium,sign*(su?5.1:4.55),.14,su?4.67:3.26)
   flap.geometry.translate(0,0,.25);flap.rotation.order='YZX';flap.rotation.y=sign*(su?.067:.198);flap.rotation.z=su?0:-sign*.048;flap.position.y=su?.11:.176
   const tail=add(jet,new T.BoxGeometry(2.32,.092,.8),titanium,sign*3,su?.025:.25,su?9.42:6.41)
   tail.geometry.translate(0,0,.29);tail.rotation.order='YXZ';tail.rotation.y=-sign*(su?.18:.041)
   const tip=add(jet,new T.BoxGeometry(.34,.13,1.26),stripe,sign*(su?7.03:6.25),.13,su?3.8:2.4)
   const pivot=new T.Group()
   pivot.position.set(sign*(su?1.15:1.036),0,su?10.7:6.48)
   jet.add(pivot)
   if(su){
    add(pivot,new T.CylinderGeometry(.64,.56,.65,18,1,true).rotateX(Math.PI/2),titanium,0,0,.25)
    add(pivot,new T.TorusGeometry(.54,.07,6,24),graphite,0,0,.55)
   }else{
    for(const side of [-1,1]){
     add(pivot,new T.BoxGeometry(1.35,.075,.67),titanium,0,.39*side,.26).rotation.x=.135*side
     add(pivot,new T.BoxGeometry(.07,.74,.58),graphite,.66*side,0,.23)
    }
   }
   const core=new T.MeshBasicMaterial({color:0xffab55})
   const disc=su?new T.CircleGeometry(.49,24):new T.PlaneGeometry(1.18,.56)
   add(pivot,disc,core,0,0,.53)
   const flame=add(pivot,new T.ConeGeometry(.53,1,16,1,true).rotateX(Math.PI/2).translate(0,0,.5),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,color:0x82afff}),0,0,.56)
   flame.visible=false
   parts.push({pivot,sign,flap,tail,flame,core,tip})
  }
  surfaces.set(plane,parts)
 }
 return (p,t,accent)=>{
  if(p.type!==2||!surfaces.has(p.plane))return
  for(const {pivot,sign,flap,tail,flame,core,tip} of surfaces.get(p.plane)){
   const bank=clamp(p.rollRate*.12,-.44,.44)
   const pull=clamp(p.pitchRate*.42+p.noseRate*.15,-.35,.35)
   flap.rotation.x=sign*bank-(p.gearDown?.33:0)
   tail.rotation.x=sign*bank*.46+pull
   pivot.rotation.x=clamp(-pull*.85,-.31,.31)
   pivot.rotation.y=p.plane===8?p.rudder*.2:0
   core.color.setHex(p.boost?0xfff6d4:0xff762d).multiplyScalar(.24+p.throttle*.96)
   flame.visible=!!p.boost
   flame.scale.z=3.8+.22*Math.sin(t*48+sign)
   flame.material.opacity=.72+.1*Math.sin(t*37)
   tip.material.color.setHex(accent)
  }
 }
}

// Draw instrument glass on a separate surface so cockpit text stays sharp
// when the world renderer lowers its render resolution.
export function instruments(canvas){
 const ctx=canvas.getContext('2d')
 let last=-1
 return (p,enabled,t)=>{
  canvas.hidden=!enabled
  if(!enabled){last=-1;return}
  if(t>=last&&t-last<1/30&&last>=0)return
  last=t
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.45)
  if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
   canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr)
  }
  const c=ctx
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  c.save();c.scale(w/1600,h/900)
  const path=(pts,col,width=2,fill=false)=>{
   c.beginPath();c.moveTo(...pts[0]);for(const a of pts.slice(1))c.lineTo(...a)
   if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=width;c.stroke()}
  }
  const text=(s,x,y,size=19,color='#adffcb')=>{
   c.fillStyle=color;c.font='bold '+size+'px Consolas,monospace';c.textAlign='center';c.fillText(s,x,y)
  }
  for(const side of [0,1]){
   c.save()
   if(side){c.translate(1600,0);c.scale(-1,1)}
   const edge=[[10,860],[44,456],[102,262],[215,85],[390,-15]]
   for(const [col,n] of [['#070b10',48],['#384149',37],['#151c23',29],['#202a32',13]])path(edge,col,n)
   path([[0,602],[300,739],[460,829],[468,900],[0,900]],'#141b23',0,true)
   path([[0,600],[300,738],[460,829]],'#49535c',7)
   for(let i=0;i<7;i++){c.fillStyle='#73808c';c.fillRect(29+i*42,630+i*19,6,6)}
   c.restore()
  }
  path([[205,900],[342,748],[535,702],[593,654],[1007,654],[1065,702],[1258,748],[1395,900]],'#0a0f15',0,true)
  path([[221,900],[356,760],[550,714],[603,665],[997,665],[1050,714],[1244,760],[1379,900]],'#414851',6)
  path([[580,650],[602,388],[640,348],[960,348],[998,388],[1020,650]],'#78ecb91c',0,true)
  const green='#a0ffbf',white='#c3d0d9'
  const heading=((Math.round(-p.yaw*180/Math.PI)%360)+360)%360
  c.save();c.beginPath();c.rect(665,395,270,210);c.clip()
  c.translate(800,460);c.rotate(-p.bank)
  const pitch=p.flightPath+p.alpha-.0365+p.noseAngle
  for(let a=-120;a<=120;a+=10){
   const y=(pitch*180/Math.PI-a)*4
   if(Math.abs(y)>175)continue
   const r=a?67:102
   path([[-r,y],[-26,y]],green);path([[26,y],[r,y]],green);text(a,0,y+5,14)
  }
  c.restore()
  const aimX=800+p.slipYaw*500,aimY=clamp(459+(p.alpha+p.noseAngle-.0365)*450,390,617)
  c.strokeStyle=green;c.beginPath();c.arc(aimX,aimY,8,0,Math.PI*2);c.stroke()
  path([[aimX-25,aimY],[aimX-8,aimY]],green);path([[aimX+8,aimY],[aimX+25,aimY]],green)
  text(String(heading).padStart(3,'0')+'°',800,380)
  text('KTS',631,438,14);text(Math.round(p.speed*1.944),631,466,24)
  text('FT',965,438,14);text(Math.round(p.y*3.281),965,466,24)
  text(p.warning||(p.override?'LIMITER OFF':''),800,629,23,'#ffc969')
  for(const [x,y,width] of [[410,769,220],[661,702,278],[970,769,220]]){
   c.fillStyle='#354149';c.fillRect(x-10,y-9,width+20,191)
   c.fillStyle='#08171c';c.fillRect(x,y,width,190)
   for(let i=0;i<6;i++){c.fillStyle='#88919a';c.fillRect(x+i*(width-16)/5,y-6,16,4)}
  }
  text('ENG    '+Math.round(p.throttle*100)+'%',520,802,20,white)
  for(const x of [429,529]){
   c.fillStyle='#29423e';c.fillRect(x,823,82,10)
   c.fillStyle=green;c.fillRect(x,823,82*p.throttle*(1-(p.engineLoss||0)),10)
  }
  text(p.engineLoss?'THRUST LOSS':p.boost?'AFTERBURNER':p.gearDown?'GEAR DOWN':'GEAR UP',520,872,18,p.engineLoss?'#ff7556':green)
  text('FLIGHT   /   '+(p.speed/Math.max(295,340-p.y*.0036)).toFixed(2)+' MACH',800,738,18,white)
  text('AOA   '+((p.alpha+p.noseAngle)*57.296).toFixed(1)+'°',800,776,23)
  text(p.loadG.toFixed(1)+' G     '+Math.round(p.climb)+' m/s',800,818,20)
  text('BANK   '+Math.round(p.bank*57.296)+'°',800,858,21)
  text('NAV    '+heading+'°',1080,802,20,white)
  text(Math.round(p.speed*3.6)+' KM/H',1080,835,20);text(Math.round(p.y)+' M',1080,872,20)
  c.restore()
 }
}
