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
 'A-10 Warthog':{len:16,w:.91,wing:[[.8,-1],[8.7,-.25],[8.7,1.15],[.8,1.82]],stab:[[.65,5.58],[3.3,5.88],[3.3,7.6],[.65,7.6]],
  fin:{x:3,h:2.4,z:[5.8,6,7.7,7.6],cant:0},engines:{x:1.62,r:.82},pods:true},
 'B-1 Lancer':{len:44,w:1.92,wing:[[1.8,-6],[13.4,9],[13.4,10.9],[1.8,6.2]],lerx:[[.8,-11],[5,-2],[1.7,1]],stab:[[1,13],[6,19],[6,20.5],[1,18]],
  fin:{x:0,h:7,z:[8,16,19,17],cant:0},engines:{x:1.25,r:1},quad:true},
 'Atlas UCAV':{len:10,w:1.2,wing:[[.3,-3.8],[6.1,1.9],[6.1,2.6],[.4,3.8]],
  fin:{x:1,h:.8,z:[1.9,3,4,3.7],cant:1.2},engines:{x:0,r:.41},remote:true},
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
 'Su-35 Flanker':{len:21,w:1.35,droop:.35,stinger:true,
  wing:[[1.3,-1.5],[7.3,3],[7.3,4.6],[1.3,5]],lerx:[[.5,-6.6],[1.75,-3.2],[1.3,-1.4]],stab:[[1.6,6.2],[4.8,8.7],[4.8,9.9],[1.6,9.3]],
  fin:{x:1.75,h:4,z:[4,7,8.5,8],cant:.02},engines:{x:1.15,r:.66},intake:'under'},
 'Su-57 Felon':{len:20,w:1.65,blocky:true,stinger:true,
  wing:[[1.6,-2.6],[7,2.5],[7,3.8],[1.6,5.4]],lerx:[[.65,-6.8],[2.15,-3.5],[1.6,-2.4]],stab:[[1.8,6],[4.6,8.2],[4.6,9.2],[2,9.4]],
  fin:{x:1.9,h:2.2,z:[4.6,6.6,7.8,7.6],cant:.44},engines:{x:1.12,r:.65},intake:'under'},
 'MiG-29 Fulcrum':{len:17,w:1.1,droop:.2,
  wing:[[1.1,-.9],[5.7,2.2],[5.7,3.4],[1.1,4]],lerx:[[.4,-5.2],[1.45,-2.3],[1.1,-.8]],stab:[[1.3,5],[3.9,6.8],[3.9,7.8],[1.3,7.6]],
  fin:{x:1.4,h:2.9,z:[2.9,5.3,6.6,6.4],cant:.12},engines:{x:.9,r:.56},intake:'under'},
 // Canard deltas: no tailplane, small foreplanes ahead of the wing.
 'Rafale':{len:15.3,w:.92,
  wing:[[.9,-1.6],[5.45,3.2],[5.45,4.3],[.9,4.7]],canard:[[.7,-3.9],[2.1,-2.6],[2.1,-2.05],[.7,-2.3]],
  fin:{x:0,h:3.2,z:[2.6,5.3,6.5,6.1],cant:0},engines:{x:.5,r:.5},intake:'side'},
 'Eurofighter Typhoon':{len:16,w:.86,
  wing:[[.85,-1.4],[5.5,3.4],[5.5,4.3],[.85,4.7]],canard:[[.55,-5.7],[1.85,-4.75],[1.85,-4.25],[.55,-4.45]],
  fin:{x:0,h:3.3,z:[2.4,5.4,6.6,6.2],cant:0},engines:{x:.52,r:.5},intake:'chin'},
 'Mitsubishi F-2':{len:15.5,w:.9,
  wing:[[.85,-1.6],[5.6,2.2],[5.6,3.7],[.85,4.1]],lerx:[[.45,-4.4],[1.6,-1.4],[.8,0]],stab:[[.9,4.7],[3.1,6.5],[3.1,7.4],[.9,7.2]],
  fin:{x:0,h:3.3,z:[2.9,5.7,7,6.6],cant:0},engines:{x:0,r:.74},intake:'chin'}
}
function fighter(d,{box,cyl,ball,hull,faces,root},{gloss,carbon,chrome,sprite},jets){
 const coat=gloss('#8b949d',.1),dark=gloss(0x4a4434,.14),visor=gloss(0x704623,.5)
 const h=d.len/2,w=d.w,droop=d.droop||0,e=d.engines
 hull(coat,[[-h+1.1,.3,-.1-droop*.7,.5],[-h+2.6,.56,-.35-droop*.4,.95],[-h+4.6,.72,-.52,1.3],[-h*.25,w*.9,-.62,1.32],[h*.2,w,-.52,1.15],[h-1.5,Math.max(e.x+e.r*.8,.6),-.45,.98],[h-.5,Math.max(e.x+e.r*.7,.55),-.4,.88]])
 hull(dark,[[-h,.03,-droop,.06],[-h+.5,.16,-.08-droop*.85,.25],[-h+1.1,.3,-.1-droop*.7,.5]])
 if(!d.remote)ball(visor,0,.78-droop*.35,-h+4.3,.5,.55,1.5,-.08)
 hull(coat,[[-h+5.4,.34,.5,.55],[-h*.1,.5,.5,.45],[h*.55,.2,.5,.2]])
 for(const t of [-1,1]){
  const flat=(pts,y,thick)=>foil(faces,coat,pts.map(([x,z])=>[x*t,y,z]),thick)
  flat(d.wing,.1,.085);if(d.stab)flat(d.stab,.02,.06)
  if(d.canard)flat(d.canard,.32,.05)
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
  // Inspection hatches, a dorsal aerial and a canopy frame.
  if(!d.remote){
   box(dark,t*.44,1.02,-h+4.9,.045,.06,1.5,-.18)
   box(dark,t*.59,.82,-h+5.38,.17,.045,.64)
  }
  for(let panel=0;panel<3;panel++)box(dark,t*w*.52,.65,h*.03+panel*.42,.45,.036,.22)
  if(d.pods){
   cyl(coat,t*1.65,1.06,3.82,.9,3.9,pi/2)
   cyl(carbon,t*1.65,1.06,1.82,.78,.11,pi/2)
   cyl(chrome,t*1.65,1.06,5.9,.68,.34,pi/2)
   box(coat,t,1,4,1.2,.19,1.7)
   cyl(carbon,t*.15,-.24,-7.86,.105,1.2,pi/2)
   continue
  }
  if(d.quad){
   for(const n of [2.7,4.6]){
    cyl(coat,n*t,-.78,5,.94,7.4,pi/2)
    cyl(carbon,n*t,-.78,8.8,.8,.4,pi/2)
    jets.push(sprite(root,n*t,-.78,9,3,2,0xff7444))
   }
   continue
  }
  const x=t*e.x
  // Ribbed exhaust shrouds and metal rings contrast with the painted wing.
  for(const dz of [-.62,-.24,.065])cyl(dark,x,.02,h+dz,e.r*1.04,.055,pi/2)
  for(let j=0;j<4;j++)box(dark,t*(w+.09),.36,-h*.04+.17*j,.37,.043,.065,0,t*.13)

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

// The B-2: a 52 m flying wing with a saw-tooth trailing edge.
function flyingWing({box,cyl,ball,hull,faces,root},{gloss,carbon,glass,sprite},jets){
 const coat=gloss(0x2d3036,.05),edge=gloss(0x1b1d22,.04)
 for(const t of [-1,1]){
  const half=[[0,0,-10.5],[26,0,4.6],[25.4,0,5.4],[17.2,0,1.2],[12,0,5.8],[6.4,0,1.8],[0,0,6.4]]
  foil(faces,coat,half.map(([x,y,z])=>[x*t,y,z]),.32)
  foil(faces,edge,[[1.5,.33,-9.4],[25.6,.12,4.55],[25.4,.12,4.9],[1.5,.33,-8.9]].map(([x,y,z])=>[x*t,y,z]),.02)
  // Engine humps with their intakes on top.
  ball(coat,t*4.2,.3,.2,2.1,.75,5.4)
  // No afterburner: the exhausts are buried in the wing, so no glow either.
  for(const x of [3.2,5.2])box(carbon,t*x,1.02,-2.2,1.3,.35,.25,-.5)
  sprite(root,t*26,.1,4.8,1,.8,t>0?0x51ffd2:0xff273c)
 }
 hull(coat,[[-10.6,.3,-.1,.4],[-8,2,-.45,1.3],[-4,3.2,-.75,1.9],[1,3.4,-.75,1.95],[5,2.2,-.5,1.2],[6.4,.6,-.2,.5]])
 for(const t of [-1,1])box(glass,t*.55,1.12,-6.9,.85,.32,.7,-.55,t*.25)
 root.userData.coat=coat
}
// A high-wing two-seat trainer with a spinning propeller.
function trainer({box,cyl,ball,hull,faces,root,spin},{gloss,carbon,chrome,glass,sprite}){
 const white=gloss(0xf3f3ef,.15),red=gloss(0xc1121f,.15)
 hull(white,[[-3.6,.35,-.35,.7],[-2.9,.55,-.55,1.15],[-1.2,.6,-.6,1.45],[.6,.55,-.5,1.3],[2.5,.3,-.15,.75],[4.4,.12,.15,.35]])
 hull(red,[[-3.65,.32,-.2,.18],[-1.2,.61,-.2,.16],[2.5,.31,0,.14]])
 for(const t of [-1,1]){
  box(glass,t*.56,.55,-1.4,.03,.55,1.2)
  foil(faces,white,[[.4,.95,-1.6],[5.5,.98,-1.4],[5.5,.98,-.1],[.4,.95,-.1]].map(([x,y,z])=>[x*t,y,z]),.07)
  foil(faces,red,[[4.6,.99,-1.45],[5.5,1,-1.42],[5.5,1,-.12],[4.6,.99,-.14]].map(([x,y,z])=>[x*t,y,z]),.075)
  foil(faces,white,[[.1,.3,3.6],[1.75,.3,3.9],[1.75,.3,4.5],[.1,.3,4.6]].map(([x,y,z])=>[x*t,y,z]),.04)
  box(chrome,t*.9,.25,-1,.04,1.2,.06,0,0,t*.55)
  sprite(root,t*5.5,.98,-.8,.6,.5,t>0?0x51ffd2:0xff273c)
 }
 box(glass,0,.55,-2.15,1,.55,.04,-.5)
 foil(faces,red,[[0,.6,3.3],[0,1.95,3.95],[0,1.95,4.5],[0,.6,4.6]],.04)
 ball(chrome,0,0,-3.75,.2,.2,.3)
 spin(0,0,-3.9,'z',38,()=>{for(const a of [0,Math.PI])box(carbon,0,0,-3.9,.12,1.8,.05,0,0,a)})
 root.userData.coat=white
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
  if(name==='B-2 Spirit'){const m=assemble(kit=>flyingWing(kit,materials,jets));delete m.userData.coat;return m}
  if(name==='Atlas Trainer'){const m=assemble(kit=>trainer(kit,materials));delete m.userData.coat;return m}
  const model=assemble(kit=>helicopter(name,kit,materials))
  if(name==='Rescue Hawk'){model.userData.coat.color.set(0xd42a2a);delete model.userData.coat;return model}
  camo(model,model.userData.coat,morocco);delete model.userData.coat
  return model
 }
}
