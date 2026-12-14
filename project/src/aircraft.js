// Closed, tapered sections for wings, fins and stabilizers. Bellies and
// upper surfaces get their own normals so each edge picks up the light.
export function foil(faces,mat,outline,h=.08){
 const top=outline.map(([x,y,z])=>[x,y+h,z]),bottom=outline.map(([x,y,z])=>[x,y-h,z])
 const pts=[]
 for(let i=0;i<top.length;i++){
  const j=(i+1)%top.length
  if(i>0&&j!==0)pts.push(...top[0],...top[i],...top[j],...bottom[0],...bottom[j],...bottom[i])
  pts.push(...top[i],...bottom[i],...bottom[j],...top[i],...bottom[j],...top[j])
 }
 faces(mat,pts)
}
export function solo({box,cyl,ball,hull,faces,root},{gloss,carbon,chrome,sprite},jets){
 const paint=gloss(0x495669,.14),edge=gloss(0x939eb0,.16),visor=gloss(0x704623,.45)
 root.userData.coat=paint
 hull(paint,[[-8,.06,.08,.12],[-6,.63,-.33,.91],[-4.7,1.1,-.59,1.45],[-2,1.42,-.8,1.99],[.15,1.81,-.68,1.91],[3.24,1.43,-.55,1.51],[5.85,.94,-.55,1.53],[6.35,.83,-.54,1.45]])
 hull(edge,[[-8.1,.014,.1,.03],[-7.54,.28,-.035,.36],[-6.67,.47,-.22,.7]])
 ball(visor,0,.95,-3.36,.7,.81,1.75,-.11)
 hull(paint,[[-2.36,.52,.69,.83],[-.65,.71,.75,.65],[4,.3,.69,.28]])
 for(const t of [-1,1]){
  const panel=(m,points,h)=>foil(faces,m,points.map(([x,y,z])=>[x*t,y,z]),h)
  panel(paint,[[.9,.26,-3.5],[5.63,.14,1.14],[5.36,.14,2.66],[1.42,.25,4.28]],.115)
  panel(edge,[[1,.4,-3.34],[5.61,.263,1.16],[5.54,.263,1.41],[1,.39,-3.02]],.014)
  panel(carbon,[[1.5,.384,3.51],[5.36,.267,2.17],[5.35,.267,2.59],[1.5,.384,4.19]],.015)
  panel(paint,[[.85,.07,4.21],[4.17,.01,5.54],[3.51,.01,7.4],[.78,.19,6.14]],.082)
  panel(paint,[[1.14,.5,2.09],[2.37,3.12,4.66],[2.37,3.12,5.86],[1.06,.49,5.78]],.075)
  panel(edge,[[2.19,2.82,4.29],[2.38,3.15,4.66],[2.38,3.15,5.86],[2.19,2.82,5.87]],.082)
  box(carbon,t*1.12,.013,-3.24,.55,.71,.44,0,0,-.22*t)
  sprite(root,t*5.53,.22,1.9,.91,.77,t>0?0x51ffd2:0xff273c)
 }
 cyl(chrome,0,.13,6.25,.88,1.18,Math.PI/2)
 cyl(carbon,0,.13,6.84,.79,.12,Math.PI/2)
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10
  box(paint,.88*Math.cos(a),.13+.88*Math.sin(a),6.38,.096,.21,.96,0,0,a)
 }
 jets.push(sprite(root,0,.14,7,3,2,0xff9072))
}

export function jumbo({faces,cyl,box,ball,root},{gloss,carbon,chrome,glass,sprite}){
 const white=gloss(0xf3f2ea,.09),red=gloss(0xb61532,.13),teal=gloss(0x03635e,.12),silver=gloss(0xabb5c4,.17)
 // Elliptical double-deck cabin, swept wings and four fan nacelles.
 const stations=[[-36,.13,-.48,.22],[-35,1.39,-.48,1.45],[-33,2.63,-.15,3],[-30,3.44,.12,4.01],[-26,3.61,.23,4.32],[17,3.61,.23,4.32],[22,3.35,.37,4.06],[27,2.77,.87,3.25],[33,1.53,1.68,1.82],[37,.36,2.08,.46]]
 let prev
 for(const [z,w,y,h] of stations){
  const ring=Array.from({length:32},(_,i)=>[w*Math.sin(i*Math.PI/16),y+h*Math.cos(i*Math.PI/16),z])
  if(prev)for(let i=0;i<32;i++){
   const j=(i+1)%32
   faces(i>=12&&i<20?teal:i===11||i===20?red:white,[...prev[i],...prev[j],...ring[i],...ring[i],...prev[j],...ring[j]])
  }
  prev=ring
 }
 for(const t of [-1,1]){
  const panel=(m,points,h)=>foil(faces,m,points.map(([x,y,z])=>[x*t,y,z]),h)
  panel(silver,[[2,-1.2,-11],[37,2,9.7],[37,2,12.2],[20,.5,10.6],[3,-1,8.4]],.32)
  panel(white,[[3,-.84,-10.94],[36.8,2.34,9.7],[36.7,2.34,10.22],[3,-.84,-9.65]],.05)
  panel(red,[[36.6,2,9.56],[37.5,5,11.34],[37.5,5,12.2],[36.6,2,12.2]],.14)
  panel(silver,[[1,2.7,23.4],[15,4.4,33.5],[14.8,4.4,36.6],[1,2.7,32.1]],.21)
  for(let i=0;i<48;i++){
   const z=-25+i*.9,door=i%11===0
   for(const [x,y] of [[3.61,.07],[3.28,2.06]]){
    if(door)box(silver,t*(x-.04),y-.12,z,.15,1.3,.71,0,0,t*.18)
    else box(glass,t*x,y,z,.093,.39,.32,0,0,t*.15)
   }
  }
  for(const [x,y,z] of [[11,-2.89,-7],[23,-1.78,-.1]]){
   box(silver,t*x,y+1.4,z+1.84,.72,3.6,6.4)
   cyl(red,t*x,y,z,1.91,5.8,Math.PI/2)
   cyl(chrome,t*x,y,z-2.82,1.94,.48,Math.PI/2)
   cyl(carbon,t*x,y,z-3.1,1.71,.12,Math.PI/2)
   cyl(carbon,t*x,y,z+2.95,1.45,.65,Math.PI/2)
   for(let j=0;j<18;j++){
    const a=j*Math.PI/9
    box(silver,t*x+.94*Math.cos(a),y+.94*Math.sin(a),z-3.18,1.29,.086,.05,0,0,a+.19)
   }
   ball(chrome,x*t,y,z-3.25,.4,.4,.37)
  }
  box(glass,1.35*t,1.06,-33.57,2.48,.87,.54,-.22,-.45*t)
  sprite(root,37*t,2.18,12.22,2.9,2.9,t>0?0x39ffb7:0xff4539)
 }
 // Bold contrasting bands on the vertical tail.
 const fin=(m,offset,y1,y2,z1,z2,z3,z4)=>{
  for(const t of [-1,1]){
   const x=t*offset
   faces(m,[x,y1,z1,x,y2,z2,x,y2,z3,x,y1,z1,x,y2,z3,x,y1,z4])
  }
 }
 fin(red,.28,2.4,16.9,17.3,29.3,34.2,35.2)
 fin(white,.3,5.9,9.4,20.4,23.4,34.7,34.9)
 fin(teal,.32,6.2,7.9,20.8,22.1,34.7,34.84)
 box(red,0,16.9,31.75,.55,.1,4.9)
}
