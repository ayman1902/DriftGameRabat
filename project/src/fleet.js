import * as T from 'three'
import {foil} from './aircraft.js'
import {camo,morocco,roundel} from './livery.js'
import {helicopter} from './helimodels.js'
const pi=Math.PI

function badge(root,size,x,y,z,rx,ry){
 const m=new T.Mesh(new T.PlaneGeometry(size,size),roundel())
 m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');root.add(m)
}

// Wing and tail outlines are [x,z] for the right side, in metres. Fins are
// [z base front, z tip front, z tip back, z base back].
const designs={
 'F-16 Falcon':{len:15,w:.85,
  wing:[[.8,-1.2],[5,2.4],[5,3.6],[.8,3.9]],lerx:[[.45,-4.2],[1.55,-1],[.75,.3]],stab:[[.9,4.6],[2.8,6.3],[2.8,7.1],[.9,7]],
  fin:{x:0,h:3.3,z:[2.8,5.5,6.8,6.4],cant:0},engines:{x:0,r:.72},intake:'chin'},
 'F/A-18 Super Hornet':{len:17.8,w:1.15,
  wing:[[1.2,-.8],[6.8,1.4],[6.8,3],[1.2,3.5]],lerx:[[.55,-6],[1.55,-2.4],[1.15,-.6]],stab:[[1.2,5],[3.9,6.9],[3.9,8],[1.2,8]],
  fin:{x:1.15,h:3.1,z:[2.4,4.7,5.9,5.3],cant:.36},engines:{x:.56,r:.6},intake:'side'},
 'F-15 Eagle':{len:19.2,w:1.45,
  wing:[[1.5,-2.2],[6.5,2.2],[6.5,3.9],[1.5,4.6]],stab:[[1.6,5.8],[4.3,8],[4.3,9.5],[1.6,9]],
  fin:{x:1.75,h:3.6,z:[3.8,6.6,8.1,8],cant:.02},engines:{x:.72,r:.7},intake:'box'},
 'F-14 Tomcat':{len:19,w:1.85,
  wing:[[2,-2.4],[9.6,3.1],[9.6,4.3],[2.1,3.7]],lerx:[[.8,-4.8],[2.8,-1.7],[1.8,0]],stab:[[2,5.6],[5,8.5],[5,9.4],[2,9]],
  fin:{x:1.75,h:3,z:[3.8,6.2,7.5,7],cant:.1},engines:{x:1.45,r:.66},intake:'box'},
 'Su-27 Flanker':{len:21,w:1.35,droop:.35,stinger:true,
  wing:[[1.3,-1.5],[7.3,3],[7.3,4.6],[1.3,5]],lerx:[[.5,-6.6],[1.75,-3.2],[1.3,-1.4]],stab:[[1.6,6.2],[4.8,8.7],[4.8,9.9],[1.6,9.3]],
  fin:{x:1.75,h:4,z:[4,7,8.5,8],cant:.02},engines:{x:1.15,r:.66},intake:'under'},
 'Su-57 Felon':{len:20,w:1.65,blocky:true,stinger:true,
  wing:[[1.6,-2.6],[7,2.5],[7,3.8],[1.6,5.4]],lerx:[[.65,-6.8],[2.15,-3.5],[1.6,-2.4]],stab:[[1.8,6],[4.6,8.2],[4.6,9.2],[2,9.4]],
  fin:{x:1.9,h:2.2,z:[4.6,6.6,7.8,7.6],cant:.44},engines:{x:1.12,r:.65},intake:'under'},
 'MiG-29 Fulcrum':{len:17,w:1.1,droop:.2,
  wing:[[1.1,-.9],[5.7,2.2],[5.7,3.4],[1.1,4]],lerx:[[.4,-5.2],[1.45,-2.3],[1.1,-.8]],stab:[[1.3,5],[3.9,6.8],[3.9,7.8],[1.3,7.6]],
  fin:{x:1.4,h:2.9,z:[2.9,5.3,6.6,6.4],cant:.12},engines:{x:.9,r:.56},intake:'under'},
 'Mitsubishi F-2':{len:15.5,w:.9,
  wing:[[.85,-1.6],[5.6,2.2],[5.6,3.7],[.85,4.1]],lerx:[[.45,-4.4],[1.6,-1.4],[.8,0]],stab:[[.9,4.7],[3.1,6.5],[3.1,7.4],[.9,7.2]],
  fin:{x:0,h:3.3,z:[2.9,5.7,7,6.6],cant:0},engines:{x:0,r:.74},intake:'chin'}
}
function fighter(d,{box,cyl,ball,hull,faces,root},{gloss,carbon,chrome,sprite},jets){
 const coat=gloss('#8b949d',.1),dark=gloss(0x4a4434,.14),visor=gloss(0x704623,.5)
 const h=d.len/2,w=d.w,droop=d.droop||0,e=d.engines
 hull(coat,[[-h+1.1,.3,-.1-droop*.7,.5],[-h+2.6,.56,-.35-droop*.4,.95],[-h+4.6,.72,-.52,1.3],[-h*.25,w*.9,-.62,1.32],[h*.2,w,-.52,1.15],[h-1.5,Math.max(e.x+e.r*.8,.6),-.45,.98],[h-.5,Math.max(e.x+e.r*.7,.55),-.4,.88]])
 hull(dark,[[-h,.03,-droop,.06],[-h+.5,.16,-.08-droop*.85,.25],[-h+1.1,.3,-.1-droop*.7,.5]])
 ball(visor,0,.78-droop*.35,-h+4.3,.5,.55,1.5,-.08)
 hull(coat,[[-h+5.4,.34,.5,.55],[-h*.1,.5,.5,.45],[h*.55,.2,.5,.2]])
 for(const t of [-1,1]){
  const flat=(pts,y,thick)=>foil(faces,coat,pts.map(([x,z])=>[x*t,y,z]),thick)
  flat(d.wing,.1,.085);flat(d.stab,.02,.06)
  if(d.lerx)flat(d.lerx,.2,.09)
  // Darker flap line along the trailing edge.
  const [,b,c,a]=d.wing
  foil(faces,dark,[[a[0]*t,.2,a[1]-.55],[b[0]*.97*t,.2,c[1]-.35],[c[0]*.97*t,.2,c[1]-.05],[a[0]*t,.2,a[1]-.08]],.008)
  badge(root,Math.min(1.5,d.wing[1][0]*.24),t*d.wing[1][0]*.62,.22,(d.wing[1][1]+d.wing[2][1])/2-.3,-pi/2,0)
  sprite(root,t*d.wing[1][0],.14,d.wing[2][1],.8,.66,t>0?0x51ffd2:0xff273c)
  if(d.intake==='side'){box(coat,t*w*.86,-.16,-h*.14,.58,.76,h*.55);box(carbon,t*w*.86,-.16,-h*.415,.5,.66,.06)}
  if(d.intake==='box'){box(coat,t*w*.88,-.05,-h*.1,.72,1.02,h*.72);box(carbon,t*w*.88,-.05,-h*.462,.62,.9,.06)}
  if(d.intake==='under'){box(coat,t*e.x,-.55,h*.12,e.r*1.75,.66,h*.9);box(carbon,t*e.x,-.55,-h*.33,e.r*1.55,.52,.06)}
 }
 if(d.intake==='chin'){hull(coat,[[-h*.36,.5,-1.05,.6],[h*.1,.62,-1,.6],[h*.45,.5,-.7,.4]]);box(carbon,0,-.76,-h*.362,.82,.44,.06)}
 const fin=d.fin,[z0,z1,z2,z3]=fin.z
 for(const t of fin.x?[-1,1]:[0]){
  const base=t*fin.x,top=base+t*fin.cant*fin.h
  foil(faces,coat,[[base,.45,z0],[top,.45+fin.h,z1],[top,.45+fin.h,z2],[base,.45,z3]],.05)
  for(const side of t?[t]:[-1,1])badge(root,.85,(base+top)/2+side*.09,.45+fin.h*.46,(z0+z1+z2+z3)/4+.2,0,side*pi/2)
 }
 for(const t of e.x?[-1,1]:[0]){
  const x=t*e.x
  cyl(chrome,x,.02,h-.35,e.r,1.1,pi/2)
  cyl(carbon,x,.02,h+.22,e.r*.86,.12,pi/2)
  for(let i=0;i<16;i++){const a=i*pi/8;box(dark,x+e.r*Math.cos(a),.02+e.r*Math.sin(a),h-.1,.08,.18,.8,0,0,a)}
  jets.push(sprite(root,x,.02,h+.45,3,2.4,0xff7444))
 }
 if(d.stinger)cyl(coat,0,.02,h+.1,.17,2.2,pi/2)
 root.userData.coat=coat
}

const liners={
 'Boeing 737':{len:39,r:1.9,span:36,engines:[[6,1.02]],tail:'#b01830',stripe:'#0b6b45'},
 'Boeing 747':{len:70,r:3.25,span:64,engines:[[12,1.35],[21,1.35]],hump:true,tail:'#b01830',stripe:'#0b6b45'},
 'Boeing 787':{len:62,r:2.9,span:60,engines:[[10,1.72]],raked:true,tail:'#b01830',stripe:'#0b6b45'}
}
function liner(d,{box,cyl,ball,faces,root},{gloss,carbon,chrome,glass,sprite}){
 const white=gloss(0xf1f3f4,.09),silver=gloss(0xabb5c4,.17),stripe=gloss(d.stripe,.12),tail=gloss(d.tail,.14)
 const {len:L,r:R,span:S}=d
 let prev
 for(const [z,k,lift] of [[-.5,.04,-.13],[-.485,.4,-.13],[-.45,.74,-.05],[-.39,.95,.02],[-.32,1,0],[.22,1,0],[.31,.92,.08],[.39,.74,.24],[.47,.4,.5],[.5,.09,.62]]){
  const ring=Array.from({length:24},(_,i)=>[R*k*Math.sin(i*pi/12),lift*R+R*k*Math.cos(i*pi/12),z*L])
  if(prev)for(let i=0;i<24;i++){
   const j=(i+1)%24
   faces(i===8||i===15?stripe:i>8&&i<15?silver:white,[...prev[i],...prev[j],...ring[i],...ring[i],...prev[j],...ring[j]])
  }
  prev=ring
 }
 if(d.hump)ball(white,0,R*.66,-L*.27,R*.74,R*.68,L*.17)
 const inner=R*.6,tip=S/2,along=x=>(x-inner)/(tip-inner)
 const wingY=x=>-R*.45+along(x)*R*.95,wingZ=x=>-L*.13+along(x)*L*.22
 for(const t of [-1,1]){
  const panel=(m,pts,h)=>foil(faces,m,pts.map(([x,y,z])=>[x*t,y,z]),h)
  panel(silver,[[inner,wingY(inner),-L*.13],[tip,wingY(tip),wingZ(tip)],[tip,wingY(tip),wingZ(tip)+L*.035],[R*3,wingY(R*3),L*.07],[inner,wingY(inner),L*.11]],R*.075)
  if(d.raked)panel(white,[[tip,wingY(tip),wingZ(tip)],[tip+3.2,wingY(tip)+1,wingZ(tip)+3.4],[tip+3.2,wingY(tip)+1,wingZ(tip)+3.9],[tip,wingY(tip),wingZ(tip)+L*.035]],.09)
  else panel(tail,[[tip-.2,wingY(tip),wingZ(tip)],[tip+.4,wingY(tip)+R*.9,wingZ(tip)+L*.03],[tip+.4,wingY(tip)+R*.9,wingZ(tip)+L*.047],[tip-.2,wingY(tip),wingZ(tip)+L*.035]],.09)
  panel(silver,[[R*.3,R*.3,L*.35],[S*.2,R*.6,L*.46],[S*.2,R*.6,L*.5],[R*.3,R*.3,L*.46]],R*.06)
  for(const [x,r] of d.engines){
   const y=wingY(x)-r*1.05,z=wingZ(x)-r*.7
   box(silver,t*x,y+r,z+r*.8,.3,r*.8,r*2.8)
   cyl(tail,t*x,y,z,r,r*2.9,pi/2)
   cyl(chrome,t*x,y,z-r*1.5,r*1.02,.26,pi/2)
   cyl(carbon,t*x,y,z-r*1.66,r*.86,.08,pi/2)
   cyl(carbon,t*x,y,z+r*1.6,r*.66,r*.5,pi/2)
   ball(chrome,t*x,y,z-r*1.7,r*.24,r*.24,r*.26)
  }
  const gap=1.05,count=Math.floor(L*.6/gap)
  for(let i=0;i<count;i++){
   if(i%12===6)continue
   box(glass,t*R*.985,R*.16,-L*.33+i*gap,.1,.38,.3)
  }
  if(d.hump)for(let i=0;i<9;i++)box(glass,t*R*.6,R*1.08,-L*.34+i*gap,.14,.3,.3,0,0,t*.6)
  box(glass,t*R*.42,R*.36,-L*.458,R*.66,R*.26,.3,-.3,-t*.5)
  sprite(root,t*tip,wingY(tip),wingZ(tip),2.4,2.4,t>0?0x39ffb7:0xff4539)
 }
 foil(faces,tail,[[0,R*.6,L*.31],[0,R*3.3,L*.47],[0,R*3.3,L*.525],[0,R*.6,L*.47]],.12)
}

// One mesh builder per entry of the aircraft table that this file provides.
export function fleet(assemble,materials,jets){
 return name=>{
  if(designs[name]){
   const d=designs[name],model=assemble(kit=>fighter(d,kit,materials,jets))
   camo(model,model.userData.coat,morocco,d.blocky);delete model.userData.coat
   return model
  }
  if(liners[name])return assemble(kit=>liner(liners[name],kit,materials))
  const model=assemble(kit=>helicopter(name,kit,materials))
  camo(model,model.userData.coat,morocco);delete model.userData.coat
  return model
 }
}
