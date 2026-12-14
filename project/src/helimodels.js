import * as T from 'three'
import {foil} from './aircraft.js'
import {roundel} from './livery.js'
const pi=Math.PI
// Faint disc that reads as motion blur under the spinning blades.
const blur=new T.MeshBasicMaterial({color:0x10141a,transparent:true,opacity:.11,side:T.DoubleSide,depthWrite:false})

export function helicopter(name,{box,cyl,ball,hull,faces,root,spin,part},{gloss,carbon,chrome,glass,sprite,tail}){
 const apache=name==='AH-64 Apache',hind=name==='Mi-24 Hind'
 const coat=gloss('#8b949d',.07),trim=gloss(0x333629,.1),yellow=gloss(0xf2c230,.1)
 const window=(x,y,z,w,h,d,...r)=>box(glass,x,y,z,w,h,d,...r)
 // Thin frames around the canopy panes.
 const frame=(x,y,z,w,h,d,...r)=>box(trim,x,y,z,w,h,d,...r)
 if(apache){
  hull(coat,[[-6.4,.16,-.35,.45],[-5.7,.46,-.62,.95],[-4.4,.62,-.85,1.45],[-2.6,.74,-.95,1.85],[.4,.86,-.95,2],[2.2,.6,-.45,1.5],[3.8,.3,.1,.8],[6,.2,.3,.6],[9,.13,.48,.42]])
  // Stepped tandem cockpits.
  ball(glass,0,.72,-4,.46,.5,.95,-.22);ball(glass,0,1.2,-2.5,.52,.6,1,-.18)
  for(const z of [-4.45,-3.45,-2.95,-1.95])frame(0,z<-3.2?1.02:1.55,z,.9,.07,.07)
  // Nose sensor turret.
  ball(trim,0,-.28,-6.25,.34,.34,.34);ball(glass,0,-.26,-6.55,.17,.17,.1)
  ball(carbon,0,-.82,-4.9,.3,.24,.42)
 }else if(hind){
  hull(coat,[[-7.3,.14,-.5,.45],[-6.4,.55,-.85,1.1],[-4.8,.9,-1.05,1.75],[-2.8,1.15,-1.15,2.35],[1.4,1.22,-1.15,2.45],[3,.74,-.45,1.75],[5,.36,.15,.95],[9.4,.19,.48,.55]])
  ball(glass,0,.36,-5.75,.52,.6,.85,-.32);ball(glass,0,1.08,-4.2,.62,.68,1.05,-.18)
  for(const z of [-6.15,-5.35,-4.7,-3.7])frame(0,z<-5?.82:1.6,z,1.05,.07,.07)
  ball(trim,0,-.92,-6.3,.26,.26,.3)
 }else{
  hull(coat,[[-6,.24,-.5,.6],[-5.2,.72,-.85,1.25],[-4.1,1.12,-1.05,1.9],[-2.4,1.25,-1.15,2.4],[1.6,1.25,-1.15,2.4],[3.2,.74,-.45,1.7],[5.2,.32,.18,.9],[9.2,.18,.48,.52]])
  // Wraparound windscreen.
  for(const t of [-1,1]){
   window(t*.42,.72,-4.78,.72,.66,.07,-.55,-t*.22)
   window(t*1.04,.6,-4.02,.07,.6,.74,0,t*.2)
   frame(t*.03,.74,-4.82,.08,.74,.09,-.55)
   window(t*.55,-.55,-5.25,.6,.3,.07,.6,-t*.3)
  }
 }
 for(const t of [-1,1]){
  if(!apache){
   // Cabin doors with windows.
   frame(t*(hind?1.21:1.24),.02,-.55,.05,1.7,2.5)
   for(let i=0;i<(hind?4:2);i++)window(t*(hind?1.245:1.275),.42,hind?-1.6+i*.72:-1.15+i*1.15,.04,hind?.42:.62,hind?.46:.88)
   if(!hind)window(t*1.265,.5,-2.75,.04,.68,.9)
  }
  // Turboshaft nacelles with dark intakes and angled exhausts.
  cyl(coat,t*.8,1.28,.15,.4,2.5,pi/2)
  ball(trim,t*.8,1.28,-1.15,.34,.34,.3);cyl(carbon,t*.8,1.28,-1.42,.2,.08,pi/2)
  cyl(trim,t*.95,1.36,1.7,.27,.75,pi/2,t*.35);cyl(carbon,t*1.09,1.36,2.08,.21,.1,pi/2,t*.35)
  if(apache){
   foil(faces,coat,[[t*.75,.02,-.35],[t*2.75,.02,-.05],[t*2.75,.02,.8],[t*.75,.02,1.1]],.09)
   for(const x of [1.55,2.5]){
    box(trim,t*x,-.18,.35,.1,.34,.6)
    cyl(coat,t*x,-.5,.35,.24,1.7,pi/2);ball(coat,t*x,-.5,-.52,.23,.23,.34);ball(coat,t*x,-.5,1.22,.23,.23,.34)
   }
  }
  if(hind){
   foil(faces,coat,[[t*1.05,.16,-.3],[t*3.4,-.55,.15],[t*3.4,-.55,.95],[t*1.05,.16,1.3]],.1)
   for(const [x,y] of [[2.2,-.55],[3.3,-.85]]){
    box(trim,t*x,y+.3,.45,.1,.36,.55)
    cyl(coat,t*x,y,.45,.25,1.8,pi/2);ball(coat,t*x,y,-.47,.24,.24,.36)
   }
  }
  // Main gear with struts.
  const gx=apache?1.3:hind?1.5:1.55,gz=apache?-1.5:hind?.7:-1.3
  box(trim,t*(gx+.7)/2,-1.25,gz,.14,1.05,.16,0,0,t*.62)
  box(trim,t*(gx+.75)/2,-1.05,gz+.55,.09,.09,1.25,-.5)
  cyl(carbon,t*gx,-1.73,gz,.37,.3,0,0,pi/2);cyl(chrome,t*(gx+.16),-1.73,gz,.15,.04,0,0,pi/2)
  // Horizontal stabiliser.
  foil(faces,coat,[[t*.1,.62,hind?7.4:7.5],[t*(apache?1.7:2.1),.62,hind?7.8:7.9],[t*(apache?1.7:2.1),.62,hind?8.6:8.7],[t*.1,.62,8.6]],.05)
  const mark=new T.Mesh(new T.PlaneGeometry(.78,.78),roundel())
  mark.position.set(t*(apache?.9:hind?1.27:1.3),apache?.2:-.5,apache?1.2:.9);mark.rotation.y=t*pi/2;root.add(mark)
  sprite(root,t*(apache?2.8:hind?3.4:1.3),-.1,.4,.55,.5,t>0?0x39ffb7:0xff4539)
 }
 // Tail gear, fin, beacon and antennas.
 const rear=hind?5.2:apache?7.9:7.4
 if(hind){box(trim,0,-1.3,-4.9,.12,.95,.12);cyl(carbon,0,-1.75,-4.9,.28,.26,0,0,pi/2)}
 else{box(trim,0,-.75,rear,.11,1.95,.11,-.25);cyl(carbon,0,-1.75,rear+.25,.25,.22,0,0,pi/2)}
 foil(faces,coat,[[0,.55,7.3],[0,2.75,8.85],[0,2.75,9.65],[0,.55,9.15]],.09)
 ball(tail,0,2.86,9.3,.09,.08,.09);ball(tail,0,-.98,1.4,.1,.08,.1)
 box(carbon,0,1.15,4.6,.03,.55,.18,.3);box(carbon,0,-.6,3,.03,.5,.14,-.3)
 // Mast fairing, swashplate and hub.
 ball(coat,0,1.5,.25,.6,.42,1.75)
 cyl(chrome,0,1.95,0,.13,.55);cyl(trim,0,1.9,0,.32,.09)
 for(let i=0;i<3;i++){const a=i*pi*2/3;box(chrome,Math.cos(a)*.24,2.02,Math.sin(a)*.24,.04,.34,.04)}
 if(apache){cyl(trim,0,2.62,0,.09,.55);ball(coat,0,3.02,0,.36,.2,.36)}
 const blades=hind?5:4,reach=apache?7.3:hind?8.6:8.1
 spin(0,2.25,0,'y',27,()=>{
  cyl(trim,0,2.25,0,.3,.2);ball(chrome,0,2.39,0,.17,.1,.17)
  for(let i=0;i<blades;i++){
   const a=i*pi*2/blades,cos=Math.cos(a),sin=Math.sin(a)
   const at=r=>[cos*r,sin*r]
   let [x,z]=at(.75);box(chrome,x,2.25,z,1,.11,.16,0,-a)
   // Blades droop a little toward the tip and carry yellow tip bands.
   ;[x,z]=at(reach*.36);box(carbon,x,2.23,z,reach*.48,.055,.44,0,-a)
   ;[x,z]=at(reach*.79);box(carbon,x,2.17,z,reach*.38,.045,.42,0,-a,-.012)
   ;[x,z]=at(reach*.99);box(yellow,x,2.11,z,.42,.048,.43,0,-a)
  }
  part(blur,new T.RingGeometry(1.2,reach+.2,48),0,2.2,0,-pi/2)
 })
 const side=hind?-1:1
 spin(side*.36,1.75,9.1,'x',43,()=>{
  cyl(chrome,side*.36,1.75,9.1,.13,.26,0,0,pi/2)
  for(let i=0;i<4;i++){
   const a=i*pi/2+(apache&&i%2?.45:0)
   box(carbon,side*.38,1.75+Math.cos(a)*.74,9.1+Math.sin(a)*.74,.045,1.3,.19,a)
   box(yellow,side*.38,1.75+Math.cos(a)*1.45,9.1+Math.sin(a)*1.45,.05,.16,.2,a)
  }
  part(blur,new T.CircleGeometry(1.55,28),side*.37,1.75,9.1,0,pi/2)
 })
 root.userData.coat=coat
}
