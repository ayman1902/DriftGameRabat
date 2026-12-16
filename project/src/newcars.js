// v2 road vehicles: a single-seater racer, a hypercar, a city bus and a lorry.
// The hatchback, pickup and van are extra specs of streetCar (streetcars.js).
// Metres; the origin is the centre of mass, the nose points to -z.
import * as T from 'three'
import {paint} from './art.js'

function sign(root,text,x,y,z,ry,w,h,color,back){
 const map=paint(512,128,(c,a,b)=>{
  c.fillStyle=back;c.fillRect(0,0,a,b)
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font='bold 80px Arial'
  c.fillText(text,a/2,b/2+4,490)
 })
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
 m.position.set(x,y,z);m.rotation.y=ry;root.add(m)
}
function brakeLamp(root,x,y,z,w,h){
 const light=new T.Mesh(new T.BoxGeometry(w,h,.014),new T.MeshBasicMaterial({color:0xff1834}))
 light.position.set(x,y,z);light.visible=false
 root.add(light);root.userData.lampState.push({light,kind:'brake'})
}

// An open-wheel racer: 5.6 m long, 2 m wide, 0.95 m tall.
export function formula({box,cyl,ball,hull,wheel,root,faces},{gloss,chrome,carbon,tail,sprite},lamps){
 const body=gloss(0xc8102e,.3),dark=gloss(0x15161c,.2),white=gloss(0xf4f4f0,.2)
 body.flatShading=false;body.shininess=120
 const rim=gloss(0x202228,.4)
 root.userData.paint=body;root.userData.rim=rim
 // Nose, monocoque and engine cover.
 hull(body,[[-2.85,.08,.16,.12,.6],[-2.2,.16,.14,.2],[-1.2,.28,.12,.34],[-.5,.42,.1,.48],[.2,.46,.1,.5],[.9,.42,.12,.62],[1.6,.3,.16,.56],[2.2,.16,.22,.38]])
 hull(dark,[[-.55,.3,.58,.1],[-.1,.33,.6,.12],[.2,.32,.6,.1]])
 // Halo and the driver's helmet.
 for(const s of [-1,1])box(dark,s*.2,.78,-.25,.06,.06,.7,0,s*.25)
 box(dark,0,.82,-.62,.06,.12,.06);box(dark,0,.82,.12,.42,.06,.06)
 ball(white,0,.76,-.05,.15,.15,.17);ball(dark,0,.74,-.2,.12,.06,.05)
 // Sidepods and the airbox above the driver.
 for(const s of [-1,1]){
  box(body,s*.55,.3,.45,.36,.38,1.5)
  box(dark,s*.55,.32,-.32,.3,.26,.04)
 }
 box(body,0,.98,.5,.24,.34,.9);box(dark,0,.98,.05,.2,.24,.04)
 box(body,0,.78,1.4,.08,.42,1.1)
 // Front and rear wings.
 box(body,0,.1,-2.75,1.95,.03,.42);for(const s of [-1,1])box(dark,s*.98,.18,-2.72,.03,.2,.55)
 box(dark,0,.16,-2.62,1.5,.025,.2,.12)
 box(body,0,.92,2.55,1.0,.03,.36);box(dark,0,.8,2.5,1.0,.025,.28,.2)
 for(const s of [-1,1])box(body,s*.5,.75,2.52,.03,.42,.55)
 box(carbon,0,.4,2.45,.18,.5,.04)
 // Suspension arms.
 for(const s of [-1,1])for(const z of [-1.6,1.98])for(const y of [.22,.34])box(carbon,s*.48,y,z,.75,.025,.05)
 for(const s of [-1,1]){
  wheel(s*.85,.33,-1.6,.33,.3,s,false,rim)
  wheel(s*.83,.35,1.98,.35,.4,s,false,rim)
 }
 cyl(chrome,0,.48,2.62,.05,.2,Math.PI/2)
 root.userData.pipes=[[0,.48,2.72]]
 brakeLamp(root,0,.62,2.66,.2,.05)
 lamps.push(sprite(root,0,.62,2.75,.7,.3,0xff1831))
}

// A low mid-engined hypercar, 4.6 m long and 2.05 m wide.
export function hypercar({box,cyl,ball,hull,wheel,root},{gloss,chrome,carbon,glass,tail,ice,sprite,plate},lamps){
 const body=gloss(0x10131a,.35),accent=gloss(0xf5a300,.3)
 body.flatShading=false;body.shininess=130
 const rim=gloss(0x2a2d34,.5)
 root.userData.paint=body;root.userData.rim=rim
 hull(body,[[-2.32,.62,.18,.28,.5],[-2,.9,.14,.46],[-1.2,1.02,.12,.58],[-.4,1.02,.12,.62],[.6,1.03,.14,.66],[1.6,1.02,.16,.62],[2.28,.92,.2,.52]])
 hull(glass,[[-.95,.55,.66,.05,.7],[-.4,.62,.7,.42,.8],[.35,.6,.72,.42,.8],[.95,.45,.72,.18,.8]])
 hull(body,[[1,.42,.76,.12,.9],[2.1,.36,.7,.12,.9]])
 for(const s of [-1,1]){
  box(carbon,s*.98,.42,.3,.06,.26,.9)
  box(accent,s*1.02,.24,-.4,.02,.05,2.6)
  wheel(s*.88,.35,-1.35,.35,.27,s,false,rim)
  wheel(s*.88,.37,1.38,.37,.34,s,false,rim)
  box(ice,s*.62,.5,-2.28,.42,.05,.04,.2)
  box(tail,s*.5,.62,2.29,.6,.05,.03)
  brakeLamp(root,s*.5,.66,2.31,.6,.04)
  lamps.push(sprite(root,s*.5,.62,2.4,.9,.36,0xff1831))
 }
 box(carbon,0,.2,-2.3,1.6,.06,.2)
 box(carbon,0,.95,2.05,1.7,.04,.32);for(const s of [-1,1])box(carbon,s*.55,.85,2.1,.04,.2,.18)
 box(carbon,0,.28,2.25,1.5,.2,.08)
 for(const x of [-.16,.16])cyl(chrome,x,.4,2.28,.06,.16,Math.PI/2)
 root.userData.pipes=[[-.16,.4,2.36],[.16,.4,2.36]]
 const reg=new T.Mesh(new T.PlaneGeometry(.47,.17),plate);reg.position.set(0,.42,2.31);root.add(reg)
}

// A 12 m low-floor city bus in Rabat's livery.
export function cityBus({box,cyl,wheel,root},{gloss,chrome,carbon,glass,ice,tail,sprite,plate},lamps){
 const body=gloss(0xf4f2ea,.15),stripe=gloss(0x0d7a54,.15),dark=gloss(0x1b1f26,.1)
 const rim=gloss(0xc5c9d0,.3)
 root.userData.paint=stripe;root.userData.rim=rim
 const L=12,W=2.55,H=3.1,f=-6,b=6
 box(body,0,.35+H/2,0,W,H,L)
 box(dark,0,.42,0,W+.02,.22,L-.4)
 box(stripe,0,.75,0,W+.02,.35,L-.1)
 // Side windows, the windscreen and the destination board.
 for(const s of [-1,1]){
  box(glass,s*(W/2+.01),2.25,.35,.02,1.25,L-2.4)
  for(let z=-4.6;z<6;z+=1.55)box(body,s*(W/2+.02),2.25,z,.03,1.25,.1)
  box(glass,s*(W/2+.01),2,-5.35,.02,1.6,.9)
  // Doors.
  for(const z of [-4.9,.2])box(glass,s*(W/2+.012),1.4,z,.02,2.1,1.2)
  wheel(s*(W/2-.3),.5,-3.4,.5,.32,s,false,rim)
  wheel(s*(W/2-.3),.5,2.8,.5,.36,s,false,rim)
  box(ice,s*.95,.85,f-.01,.35,.15,.03)
  box(tail,s*1.05,1.1,b+.01,.2,.5,.03)
  brakeLamp(root,s*1.05,1.45,b+.02,.2,.12)
  lamps.push(sprite(root,s*1.05,1.1,b+.1,.7,1,0xff1831))
 }
 box(glass,0,2.05,f-.01,W-.12,1.9,.02)
 box(dark,0,3.12,f-.02,W-.3,.32,.02)
 sign(root,'RABAT 12 · AGDAL',0,3.12,f-.04,Math.PI,2.1,.28,'#ffb02e','#14161b')
 sign(root,'Rabat City Bus',1.29,1.6,0,Math.PI/2,3.6,.45,'#0d7a54','#f4f2ea')
 sign(root,'Rabat City Bus',-1.29,1.6,0,-Math.PI/2,3.6,.45,'#0d7a54','#f4f2ea')
 box(dark,0,H+.5,1.5,1.8,.3,3.5)
 box(glass,0,2.4,b+.01,W-.4,.9,.02)
 const reg=new T.Mesh(new T.PlaneGeometry(.47,.17),plate);reg.position.set(0,.65,b+.02);root.add(reg)
 root.userData.pipes=[[-.9,.4,b+.05]]
}

// A cab-over tractor with a box trailer: 16.5 m in all. The origin is the
// pivot used by the physics, 2.2 m behind the front axle.
export function hauler({box,cyl,wheel,root},{gloss,chrome,carbon,glass,ice,tail,sprite,plate},lamps){
 const cab=gloss(0xb5121b,.25),grey=gloss(0x8d939c,.1),dark=gloss(0x1b1e24,.08),white=gloss(0xf3f3ee,.1)
 const rim=gloss(0xd2d6dc,.35)
 root.userData.paint=cab;root.userData.rim=rim
 // Cab.
 box(cab,0,2.1,-3,2.5,2.9,2.3)
 box(glass,0,2.6,-4.16,2.3,1.1,.04)
 box(dark,0,1,-4.17,2.4,.8,.05)
 for(let i=0;i<5;i++)box(chrome,0,.85+i*.12,-4.2,2,.03,.03)
 for(const s of [-1,1]){
  box(glass,s*1.26,2.65,-3.4,.03,.9,1.1)
  box(ice,s*.9,.9,-4.2,.4,.2,.04)
  box(chrome,s*1.35,2.6,-4,.05,.6,.05)
 }
 box(dark,0,.7,-.3,1.4,.3,6)
 box(chrome,1.15,1.6,-1.6,.12,2.4,.12)
 // The trailer.
 box(white,0,2.55,6.6,2.55,2.9,13.4)
 box(dark,0,1.05,6.6,1,.15,13)
 sign(root,'ATLAS FREIGHT · الرباط',1.29,2.7,6.6,Math.PI/2,8,1.2,'#b5121b','#f3f3ee')
 sign(root,'ATLAS FREIGHT · الرباط',-1.29,2.7,6.6,-Math.PI/2,8,1.2,'#b5121b','#f3f3ee')
 for(const s of [-1,1]){
  wheel(s*1.02,.52,-2.2,.52,.34,s,false,rim)
  for(const z of [1.6,2.9])wheel(s*.92,.52,z,.52,.55,s,false,rim)
  for(const z of [10.6,11.9,13.2])wheel(s*.92,.52,z,.52,.55,s,false,rim)
  box(tail,s*1.05,1.2,13.31,.25,.2,.03)
  brakeLamp(root,s*1.05,1.45,13.32,.25,.1)
  lamps.push(sprite(root,s*1.05,1.2,13.4,.8,.5,0xff1831))
  box(grey,s*1.2,.9,5,.05,.5,6)
 }
 const reg=new T.Mesh(new T.PlaneGeometry(.47,.17),plate);reg.position.set(0,.9,13.33);root.add(reg)
 root.userData.pipes=[[1.15,2.9,-1.6]]
}
