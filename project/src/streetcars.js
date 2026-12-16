// The everyday cars: Rabat's petit taxi, a police sedan and a tall 4x4.
import * as T from 'three'
import {paint} from './art.js'
import {skin,line} from './coachwork.js'

const specs=[
 {front:-1.84,end:1.84,base:-.96,roofStart:-.34,roofEnd:1.3,back:1.76,height:1.55,width:.83,nose:.74,belt:.99,
  radius:.31,axle:1.23,clear:.19,color:0x1f86d8,rim:0xc6cbd6,tyre:.21},
 {front:-2.3,end:2.3,base:-.98,roofStart:-.36,roofEnd:.8,back:1.45,height:1.46,width:.92,nose:.71,belt:.95,
  radius:.355,axle:1.43,clear:.17,color:0xeef1f4,rim:0x3a3f4c,tyre:.27},
 {front:-2.18,end:2.2,base:-1.02,roofStart:-.66,roofEnd:1.9,back:2.12,height:2.02,width:.98,nose:1.13,belt:1.31,
  radius:.44,axle:1.42,clear:.37,color:0x4d5f3c,rim:0xaab0b8,tyre:.34},
 // v2: a hot hatchback, a double-cab pickup and a delivery van.
 {front:-2.05,end:2.05,base:-.9,roofStart:-.3,roofEnd:1.45,back:1.92,height:1.45,width:.88,nose:.72,belt:.95,
  radius:.315,axle:1.27,clear:.15,color:0xd61f2c,rim:0x2a2d34,tyre:.23},
 {front:-2.65,end:2.65,base:-1.15,roofStart:-.85,roofEnd:.5,back:.62,height:1.85,width:.95,nose:1.1,belt:1.15,
  radius:.4,axle:1.55,clear:.3,color:0xe8e6df,rim:0x8c9198,tyre:.3},
 {front:-2.7,end:2.7,base:-1.7,roofStart:-1.2,roofEnd:2.5,back:2.68,height:2.45,width:1,nose:1.05,belt:1.25,
  radius:.36,axle:1.65,clear:.2,color:0xf2f2ee,rim:0x9aa0a8,tyre:.27}
]
const bell=(x,w)=>Math.exp(-((x/w)**2))
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}

function lettering(root,text,x,y,z,ry,w,h,color,back){
 const map=paint(512,128,(c,a,b)=>{
  c.clearRect(0,0,a,b)
  if(back){c.fillStyle=back;c.fillRect(0,0,a,b)}
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold 82px Arial'
  c.fillText(text,a/2,b/2+4,490)
 })
 const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:!back,depthWrite:!!back}))
 sign.position.set(x,y,z);sign.rotation.y=ry;root.add(sign)
}

export function streetCar(kit,materials,kind,lamps){
 const {part,box,cyl,wheel,root}=kit
 const {gloss,chrome,ice,carbon,tail,sprite,plate}=materials
 const s=specs[kind]
 const {front,end,base,roofStart,roofEnd,back,height,width,nose,belt,radius,axle,clear}=s
 const taxi=kind===0,police=kind===1,offroad=kind===2
 const body=gloss(s.color,.16)
 body.flatShading=false;body.shininess=110
 const window=gloss(0x0a1a2b,.42)
 window.flatShading=false;window.shininess=110
 const rim=gloss(s.rim,.5),accent=police?gloss(0x12327a,.2):taxi?gloss(0xf3f4ee,.1):carbon
 root.userData.paint=body;root.userData.rim=rim
 function lamp(x,y,z,w,h,type){
  const light=new T.Mesh(new T.BoxGeometry(w,h,.014),new T.MeshBasicMaterial({color:type==='reverse'?0xf9fdff:0xff1834}))
  light.position.set(x,y,z);light.visible=false
  root.add(light);root.userData.lampState.push({light,kind:type})
 }
 const profile=z=>{
  const a=Math.abs(z)-axle
  const w=width+.045*bell(a,.45)-.11*bell(z-front,.42)-.055*bell(z-end,.2)
  // The bonnet climbs from the nose to the foot of the windscreen.
  const top=z<base?nose+(belt-nose)*smooth((z-front)/(base-front))**.7:belt
  const inner=radius+.055
  const sill=Math.abs(a)<inner?radius+Math.sqrt(Math.max(0,inner*inner-a*a)):clear
  return {w,belt:top,sill}
 }
 const rows=[]
 for(let j=0;j<=90;j++){
  const z=front+(end-front)*j/90,{w,belt:top,sill}=profile(z)
  const hip=Math.max(top,sill+.05),h=hip-sill
  const side=[[.93,sill],[.978,sill+.025],[1,sill+.18*h],[1.006,sill+.6*h],[.995,sill+.86*h],[.958,hip-.02],[.9,hip],[.55,hip+.012]]
  rows.push([...side.map(([x,y])=>[-x*w,y,z]),[0,hip+.02,z],...side.reverse().map(([x,y])=>[x*w,y,z])])
 }
 skin(part,body,rows,true)
 box(carbon,0,clear+.04,0,width*1.8,.1,end-front-.2)
 // Glasshouse, then a roof panel and pillars in body colour.
 const sections=[[base,.9,profile(base).belt+.025],[roofStart,.79,height-.075],[roofStart+.17,.775,height],
  [roofEnd-.14,.775,height],[roofEnd,.79,height-.05],[back,.9,belt+.025]]
 const canopy=sections.map(([z,w,y])=>{
  const low=profile(z).belt-.04
  const edge=[[.91,low],[.9,low+(y-low)*.3],[w+.03,y-.1],[w,y-.045],[w*.9,y-.012],[w*.6,y+.006]]
  return [...edge.map(([x,h])=>[-x*width,h,z]),[0,y+.022,z],...edge.reverse().map(([x,h])=>[x*width,h,z])]
 })
 skin(part,window,canopy)
 skin(part,police?accent:body,canopy.slice(1,5).map(row=>row.slice(3,-3).map(([x,y,z])=>[x,y+.014,z])))
 const mid=offroad?.55:taxi?.42:.24
 for(const side of [-1,1]){
  const rail=sections.map(([z,w,y])=>[side*w*width,y-.03,z])
  line(part,body,rail,.04)
  for(const z of offroad?[mid,1.45]:[mid])
   line(part,police?carbon:body,[[side*width*.915,profile(z).belt,z],[side*width*.79,height-.05,z+.03]],.045)
  line(part,body,rail.slice(3),offroad?.085:.06)
  box(carbon,side*(width+.11),belt+.08,base+.2,.19,.13,.09)
  box(body,side*(width+.115),belt+.085,base+.155,.2,.14,.03)
  for(const z of [-axle,axle]){
   wheel(side*(width-.085),radius,z,radius,s.tyre,side,false,rim)
   cyl(carbon,side*(width-.19),radius,z,radius+.035,.2,0,0,Math.PI/2)
   const arch=[]
   for(let k=0;k<=18;k++){
    const a=k*Math.PI/18,u=z+(radius+.06)*Math.cos(a)
    arch.push([side*profile(u).w*(offroad?1.035:1.002),radius+(radius+.06)*Math.sin(a),u])
   }
   line(part,offroad?carbon:body,arch,offroad?.07:.018)
  }
  // Door seams and handles.
  for(const z of [base+.16,mid,offroad?1.45:mid+.9])line(part,carbon,[[side*profile(z).w*1.01,profile(z).belt-.04,z],[side*profile(z).w*1.012,clear+.14,z]],.006)
  for(const z of [mid-.2,mid+.62])box(chrome,side*profile(z).w*1.014,profile(z).belt-.15,z,.022,.028,.14)
  const nx=side*width*.6
  box(ice,nx,nose-.13,front-.012,.34,taxi?.13:.09,.03)
  box(carbon,nx,nose-.13,front-.004,.39,taxi?.16:.12,.02)
  box(tail,side*width*.72,belt-.17,end+.016,.19,offroad?.36:.2,.03)
  lamp(side*width*.72,belt-.02,end+.035,.19,.06,'brake')
  lamp(side*width*.45,offroad?.62:.5,end+.04,.14,.035,'reverse')
  lamps.push(sprite(root,side*width*.73,belt-.17,end+.11,.9,.36,0xff1831))
 }
 ;(root.userData.pipes??=[]).push([-width*.55,clear+.12,end+.05])
 cyl(chrome,-width*.55,clear+.12,end,.05,.16,Math.PI/2)
 box(carbon,0,nose-.15,front+.005,width*.62,.15,.04)
 for(let i=0;i<4;i++)box(chrome,0,nose-.2+i*.035,front-.02,width*.56,.008,.01)
 box(carbon,0,clear+.13,front+.03,width*1.86,.2,.14)
 box(carbon,0,clear+.13,end-.02,width*1.86,.2,.12)
 const sign=new T.Mesh(new T.PlaneGeometry(.47,.17),plate)
 sign.position.set(0,clear+.2,end+.047);root.add(sign)

 if(taxi){
  // Roof rack and the lit sign every Rabat petit taxi carries.
  for(const x of [-.5,.5])box(chrome,x,height+.09,.62,.03,.03,1.3)
  for(const z of [0,.62,1.24]){
   box(chrome,0,height+.09,z,1.04,.025,.03)
   for(const x of [-.5,.5])box(carbon,x,height+.05,z,.035,.07,.05)
  }
  box(ice,0,height+.18,-.22,.6,.19,.16)
  lettering(root,'PETIT TAXI',0,height+.18,-.306,Math.PI,.57,.16,'#10214a')
  lettering(root,'PETIT TAXI',0,height+.18,-.134,0,.57,.16,'#10214a')
  for(const side of [-1,1]){
   box(accent,side*(width+.012),belt-.1,.1,.008,.07,2.05)
   lettering(root,'RABAT · 3087',side*(width+.024),belt-.33,.02,side*Math.PI/2,.8,.19,'#ffffff')
  }
 }
 if(police){
  for(const side of [-1,1]){
   box(accent,side*(width+.004),(belt+clear)/2+.04,.08,.012,belt-clear-.2,1.92)
   lettering(root,'POLICE',side*(width+.018),.62,-.3,side*Math.PI/2,.86,.24,'#ffffff')
   lettering(root,'الشرطة',side*(width+.018),.62,.6,side*Math.PI/2,.62,.24,'#ffffff')
  }
  lettering(root,'POLICE',0,belt-.16,end+.04,0,.7,.19,'#12327a')
  box(carbon,0,height+.06,.2,1.16,.06,.3)
  const beacons=root.userData.beacons=[]
  for(const [side,color] of [[-1,0x1d5cff],[1,0xff2436]]){
   const light=new T.Mesh(new T.BoxGeometry(.48,.13,.27),new T.MeshBasicMaterial({color}))
   light.position.set(side*.31,height+.15,.2);root.add(light)
   const flare=sprite(root,side*.34,height+.17,.2,2.2,1.3,color)
   flare.material.opacity=0
   beacons.push({light,flare,color:new T.Color(color)})
  }
  for(const x of [-.55,.55])box(carbon,x,.5,front-.1,.08,.56,.09)
  box(carbon,0,.62,front-.12,1.3,.08,.08)
 }
 if(kind===4){
  // The load bed behind the cab: floor, side walls and tailgate.
  const z0=back+.08,len=end-z0-.05,mid=z0+len/2
  box(carbon,0,belt+.02,mid,width*1.78,.04,len)
  for(const side of [-1,1])box(body,side*width*.92,belt+.2,mid,.08,.4,len)
  box(body,0,belt+.2,end-.06,width*1.84,.4,.08)
  box(carbon,0,belt+.42,z0+.02,width*1.8,.04,.06)
 }
 if(kind===5){
  // Panel sides over the cargo area, a roof spoiler and the brand stripe.
  for(const side of [-1,1]){
   box(body,side*width*.9,(belt+height)/2,1.15,.05,height-belt-.08,2.9)
   lettering(root,'ATLAS EXPRESS',side*width*.93,(belt+height)/2,1.1,side*Math.PI/2,2.2,.42,'#0d4a8a')
  }
  box(body,0,height-.02,1.2,width*1.75,.06,3)
 }
 if(offroad){
  // Roof rack with luggage, bull bar, side steps and the spare on the door.
  for(const x of [-.72,.72])box(carbon,x,height+.12,.6,.05,.05,2.3)
  for(let i=0;i<6;i++)box(carbon,0,height+.12,-.5+i*.44,1.5,.035,.05)
  for(const [x,z,w,d,m] of [[-.3,.05,.7,.66,gloss(0xc9a774,.05)],[.3,.95,.72,.8,gloss(0x7a3b2b,.05)],[-.36,1.35,.56,.5,carbon]])
   box(m,x,height+.28,z,w,.27,d)
  for(let i=0;i<4;i++)box(ice,-.48+i*.32,height+.17,-.6,.2,.12,.08)
  for(const x of [-.5,.5])box(carbon,x,.82,front-.14,.09,.75,.11)
  for(const y of [.72,1.08])box(carbon,0,y,front-.16,1.5,.08,.09)
  for(const side of [-1,1])box(carbon,side*(width+.03),clear+.02,0,.2,.07,1.5)
  part(carbon,new T.TorusGeometry(.31,.12,14,32),0,.98,end+.17)
  cyl(rim,0,.98,end+.2,.2,.08,Math.PI/2)
  cyl(carbon,0,.98,end+.25,.07,.05,Math.PI/2)
 }
}
