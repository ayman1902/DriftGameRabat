// Rabat's famous places, built at their real map positions (OpenStreetMap).
import {paint} from './art.js'
import {places,pick,rand,obstacle,nearest,data} from './island.js'

// Where each one stands, how much ground it keeps clear, and what the
// sightseeing screen says about it.
export const sites=[
 {key:'hassan',name:'Tour Hassan',arabic:'صومعة حسان',spot:[1127,-458],radius:40,view:[245,80],
  info:'Sultan Yaqub al-Mansur began this giant mosque in the 1190s. Work stopped at their death in 1199, leaving the minaret at 44 m and a field of columns. The Mausoleum of Mohammed V faces it.'},
 {key:'oudayas',name:'Oudayas',arabic:'قصبة الأوداية',spot:[-156,-1227],radius:20,view:[75,26],
  info:'A 12th-century Almohad kasbah above the mouth of the Bou Regreg, with blue-and-white lanes, an Andalusian garden and the carved gate Bab Oudaya.'},
 {key:'chellah',name:'Chellah',arabic:'شالة',spot:[1250,1440],radius:200,view:[175,70],
  info:'The Roman town of Sala became a royal necropolis of the Marinids in the 14th century. Storks still nest on its walls and minaret.'},
 {key:'theatre',name:'Grand Théâtre',arabic:'المسرح الكبير',spot:[1863,-592],radius:118,view:[220,60],
  info:'The Grand Theatre of Rabat, designed by Zaha Hadid Architects: white shells that flow like the river beside it.'},
 {key:'vi',name:'Tour Mohammed VI',arabic:'برج محمد السادس',spot:[2769,99],radius:46,view:[380,120],
  info:'A 55-storey tower of about 250 m on the Salé bank of the Bou Regreg, seen from all over the city.'},
 {key:'rouah',name:'Bab Rouah',arabic:'باب الرواح',spot:[-237,797],radius:24,view:[55,18],
  info:'The Gate of the Winds, an Almohad gate of the late 12th century in the city ramparts.'},
 {key:'had',name:'Bab El Had',arabic:'باب الأحد',spot:[-497,-215],radius:22,view:[55,18],
  info:'The Sunday Gate: the old market gate where the Médina meets the new town.'},
 {key:'mrisa',name:'Bab Mrisa',arabic:'باب المريسة',spot:[1359,-1455],radius:22,view:[60,20],
  info:'The great sea gate of Salé, built by the Marinids in the 13th century, tall enough for ships to sail into the town.'},
 {key:'marina',name:'Marina Bouregreg',arabic:'مارينا أبي رقراق',spot:[1190,-1060],radius:0,view:[110,95],
  info:'Yachts at the Salé quays, and the little blue rowing boats that have carried people across the river for centuries.'}
]
const site=key=>sites.find(s=>s.key===key)
const hassanEnd=[1253,-296]

// Gates cut into the real city walls; ramparts.js leaves room for them.
export const gates=['oudayas','rouah','had','mrisa'].map(key=>({key,x:site(key).spot[0],z:site(key).spot[1],half:key==='rouah'||key==='mrisa'?13:11}))
// Chellah's main gate, on the north-west side of its walls.
gates.push({key:'chellah',x:1110,z:1330,half:13})
// The wall line nearest a gate: the gate is set on it, facing across it.
for(const g of gates){
 let best=Infinity
 for(const q of data.walls)for(let i=2;i<q.length;i+=2){
  const x=q[i-2],z=q[i-1],dx=q[i]-x,dz=q[i+1]-z,len=dx*dx+dz*dz
  if(len<4)continue
  const t=Math.max(0,Math.min(1,((g.x-x)*dx+(g.z-z)*dz)/len))
  const d=Math.hypot(x+dx*t-g.x,z+dz*t-g.z)
  if(d<best){best=d;g.snap=[x+dx*t,z+dz*t];g.yaw=Math.atan2(-dz,dx)}
 }
 if(best>60){g.snap=[g.x,g.z];g.yaw=0}
 ;[g.x,g.z]=g.snap
 if(g.key!=='chellah')site(g.key).spot=[Math.round(g.x),Math.round(g.z)]
}

// Keep ordinary blocks and street trees out of a landmark's footprint.
function esplanade(x,z){
 const [u,v]=site('hassan').spot,[a,b]=hassanEnd,dx=a-u,dz=b-v
 const len=Math.hypot(dx,dz),along=((x-u)*dx+(z-v)*dz)/len,side=((x-u)*dz-(z-v)*dx)/len
 return along>-35&&along<len+40&&Math.abs(side)<72
}
export const reserved=(x,z)=>sites.some(({radius,spot:[u,v],key})=>key!=='chellah'&&radius&&Math.hypot(x-u,z-v)<radius)||esplanade(x,z)
// A block is dropped if any corner, or its middle, falls in a landmark.
export function covers(q){
 let x=0,z=0
 for(let i=0;i<q.length;i+=2){if(reserved(q[i],q[i+1]))return true;x+=q[i];z+=q[i+1]}
 return reserved(x*2/q.length,z*2/q.length)
}

// Offer them as destinations, before the Drift Park, facing the monument.
for(const s of sites){
 const [x,z]=s.spot
 const road=nearest(x,z)
 if(road.x===undefined)continue
 let yaw=road.yaw
 if(Math.cos(Math.atan2(road.x-x,road.z-z)-yaw)<0)yaw+=Math.PI
 s.stop=[s.name,road.x,road.z,yaw]
 const known=places.findIndex(p=>p[0]===s.name)
 if(known>=0)places[known]=s.stop
 else places.splice(places.length-1,0,s.stop)
}

// Dressed sandstone: courses of blocks, lighter and darker.
const sandstone=()=>paint(256,256,(c,w,h)=>{
 c.fillStyle='#b8704e';c.fillRect(0,0,w,h)
 for(let row=0;row<16;row++)for(let k=0;k<5;k++){
  const tone=rand(0,1)
  c.fillStyle=tone>.5?'rgba(255,205,155,'+(tone-.5)*.6+')':'rgba(90,40,30,'+(.5-tone)*.45+')'
  c.fillRect(k*56-(row%2)*26,row*16+1,54,14)
 }
})
// White marble with faint veins.
const marble=()=>paint(256,256,(c,w,h)=>{
 c.fillStyle='#f4efe4';c.fillRect(0,0,w,h)
 c.strokeStyle='rgba(160,150,135,.28)'
 for(let i=0;i<60;i++){
  c.lineWidth=rand(.5,2);c.beginPath()
  let x=rand(0,w),y=rand(0,h);c.moveTo(x,y)
  for(let j=0;j<4;j++){x+=rand(-30,30);y+=rand(-14,22);c.lineTo(x,y)}
  c.stroke()
 }
})

export function monuments({get,surface,solid,detail,flat,pools,palm,tree,tall}){
 const stone=surface(sandstone()),white=surface(marble())
 // A frame turned by yaw around a point: u runs right, v runs forward.
 function frame(cx,cz,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  const P=(u,y,v)=>[cx+u*c+v*s,y,cz-u*s+v*c]
  const batch=m=>get(cx,cz,m)
  const quad=(a,b,d,e,color,m=solid,sx=1,sy=1)=>batch(m).quad(P(...a),P(...b),P(...d),P(...e),color,sx,sy)
  const tri=(a,b,d,color,m=solid)=>batch(m).tri(P(...a),P(...b),P(...d),color)
  // A box from the ground point (u,y,v); textured if a repeat length is given.
  function slab(u,y,v,w,h,d,color,m=solid,repeat=0){
   const a=u-w/2,b=u+w/2,k=v-d/2,f=v+d/2,t=y+h
   const n=len=>repeat?Math.max(1,Math.round(len/repeat)):1,up=repeat?Math.max(1,Math.round(h/repeat)):1
   quad([a,y,f],[b,y,f],[b,t,f],[a,t,f],color,m,n(w),up);quad([b,y,k],[a,y,k],[a,t,k],[b,t,k],color,m,n(w),up)
   quad([b,y,f],[b,y,k],[b,t,k],[b,t,f],color,m,n(d),up);quad([a,y,k],[a,y,f],[a,t,f],[a,t,k],color,m,n(d),up)
   quad([a,t,f],[b,t,f],[b,t,k],[a,t,k],color,m,n(w),n(d))
  }
  function solidAt(u,v,w,d,h){
   obstacle([[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([i,j])=>{const p=P(u+i*w/2,0,v+j*d/2);return [p[0],p[2]]}),h)
  }
  // Columns, drums, finials and cones.
  function drum(u,y,v,r,h,color,m=solid,top=r,sides=8){
   for(let i=0;i<sides;i++){
    const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides
    const low=t=>[u+Math.cos(t)*r,y,v+Math.sin(t)*r],high=t=>[u+Math.cos(t)*top,y+h,v+Math.sin(t)*top]
    quad(low(a),low(b),high(b),high(a),color,m)
    tri([u,y+h,v],high(a),high(b),color,m)
   }
  }
  const merlons=(u,y,v,w,d,color,step=2.6,size=1.2)=>{
   for(let a=-w/2+size/2;a<=w/2-size/2+.01;a+=step)for(const s of [-1,1])slab(u+a,y,v+s*(d/2-size/3),size,size,size*.66,color)
   for(let a=-d/2+step;a<=d/2-step+.01;a+=step)for(const s of [-1,1])slab(u+s*(w/2-size/3),y,v+a,size*.66,size,size,color)
  }
  return {P,quad,tri,slab,solidAt,drum,merlons}
 }
 // A Moroccan flag on its pole.
 function flag(F,u,y,v,h=7){
  F.drum(u,y,v,.1,h,0xd9d9d9,detail,.07,6)
  const w=3.4,t=y+h-.1,b=t-2.2
  F.quad([u,b,v],[u+w,b,v+.3],[u+w,t,v+.3],[u,t,v],0xc1272d,detail)
  const star=Array.from({length:5},(_,i)=>{const a=Math.PI/2+i*4*Math.PI/5;return [u+w/2+Math.cos(a)*.75,(t+b)/2+Math.sin(a)*.75]})
  for(const off of [-.06,.06])for(let i=0;i<5;i++){
   const [a,c]=star[i],[d,e]=star[(i+1)%5],len=Math.hypot(d-a,e-c),px=-(e-c)/len*.08,py=(d-a)/len*.08
   const at=(x,yy)=>[x,yy,v+.15+off]
   F.quad(at(a+px,c+py),at(d+px,e+py),at(d-px,e-py),at(a-px,c-py),0x006233,detail)
  }
 }
 // A horseshoe arch flat on a wall face. `at(a,y)` places a point on the face.
 function archFace(F,at,R,hs,color,m=detail){
  const from=-.2*Math.PI,to=1.2*Math.PI,n=18,leg=R*Math.cos(from)
  for(let i=0;i<n;i++){
   const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n
   F.tri(at(0,hs),at(Math.cos(a)*R,hs+Math.sin(a)*R),at(Math.cos(b)*R,hs+Math.sin(b)*R),color,m)
  }
  const low=hs+R*Math.sin(from)
  F.quad(at(-leg,0),at(leg,0),at(leg,low),at(-leg,low),color,m)
  F.tri(at(-leg,low),at(leg,low),at(0,hs),color,m)
 }
 // A wall you can pass through: a horseshoe opening with carved surrounds.
 function gateWall(F,half,top,depth,R,hs,color){
  const from=-.2*Math.PI,to=1.2*Math.PI,n=18,leg=R*Math.cos(from),low=hs+R*Math.sin(from)
  const angles=Array.from({length:n+1},(_,i)=>from+(to-from)*i/n)
  for(const corner of [Math.atan2(top-hs,half),Math.atan2(top-hs,-half)])angles.push(corner)
  angles.sort((a,b)=>a-b)
  const curve=a=>[Math.cos(a)*R,hs+Math.sin(a)*R]
  // The point where the ray through the curve leaves the face.
  const out=a=>{
   const c=Math.cos(a),s=Math.sin(a)
   const k=Math.min(half/Math.max(1e-6,Math.abs(c)),s>0?(top-hs)/s:Infinity)
   return [c*k,hs+s*k]
  }
  for(const s of [-1,1]){
   const at=([a,y],off=0)=>[a,y,s*(depth/2+off)]
   for(let i=1;i<angles.length;i++){
    const a=angles[i-1],b=angles[i]
    F.quad(at(curve(a)),at(curve(b)),at(out(b)),at(out(a)),color)
    // Three carved bands around the opening.
    for(const [inner,outer,tone,lift] of [[1,1.14,0x8d5038,.07],[1.14,1.34,0xe0b184,.11],[1.34,1.44,0x8d5038,.13]]){
     const ring=(t,k)=>[Math.cos(t)*R*k,hs+Math.sin(t)*R*k]
     if(ring(a,outer)[1]<top&&ring(b,outer)[1]<top)F.quad(at(ring(a,inner),lift),at(ring(b,inner),lift),at(ring(b,outer),lift),at(ring(a,outer),lift),tone,detail)
    }
   }
   for(const side of [-1,1]){
    F.quad(at([side*leg,0]),at([side*half,0]),at([side*half,low]),at([side*leg,low]),color)
    F.quad(at([side*leg,0],.08),at([side*(leg+.35*R),0],.08),at([side*(leg+.35*R),low],.08),at([side*leg,low],.08),0xd9a87a,detail)
   }
   // The frieze of small arches above.
   for(let a=-half+1.1;a<half-1;a+=1.5)archFace(F,(x,y)=>[a+x,top-2.3+y,s*(depth/2+.09)],.45,.75,0x6f3a2a)
   F.quad(at([-half,top-2.55],.1),at([half,top-2.55],.1),at([half,top-2.35],.1),at([-half,top-2.35],.1),0xe8c39a,detail)
  }
  // The inside of the passage.
  const n2=angles.length
  for(let i=1;i<n2;i++){
   const [a,y]=curve(angles[i-1]),[b,z]=curve(angles[i])
   F.quad([a,y,-depth/2],[b,z,-depth/2],[b,z,depth/2],[a,y,depth/2],0x7c4a36)
  }
  for(const s of [-1,1])F.quad([s*leg,0,-depth/2],[s*leg,0,depth/2],[s*leg,low,depth/2],[s*leg,low,-depth/2],0x8d5a42)
  F.quad([-half,top,-depth/2],[half,top,-depth/2],[half,top,depth/2],[-half,top,depth/2],0xc9855c)
  for(const s of [-1,1]){
   F.quad([s*half,0,-depth/2],[s*half,0,depth/2],[s*half,top,depth/2],[s*half,top,-depth/2],color)
   F.solidAt(s*(half+leg)/2,0,half-leg,depth,top)
  }
  F.merlons(0,top,0,half*2,depth,color,2.2,1)
 }
 // A gate with its two towers, set in the city wall.
 function gate(key,{R=3.6,hs=4.6,top=12.5,depth=7,color=0xb8724c,towers='square',tall=14}={}){
  const g=gates.find(g=>g.key===key),F=frame(g.x,g.z,g.yaw)
  const half=g.half-5
  // A paved square around the gate.
  F.quad([-16,.03,-13],[16,.03,-13],[16,.03,13],[-16,.03,13],0xcdbb9c,flat)
  gateWall(F,half,top,depth,R,hs,color)
  for(const s of [-1,1]){
   const u=s*(half+2.4)
   if(towers==='round'){
    F.drum(u,0,0,3.3,tall,color,solid,3.1,8);F.drum(u,tall,0,3.7,1,0x8d5038,solid,3.7,8)
    for(let i=0;i<8;i++)F.slab(u+Math.cos(i*Math.PI/4)*3.2,tall+1,Math.sin(i*Math.PI/4)*3.2,1,1.2,1,color)
   }else{
    F.slab(u,0,0,5,tall,depth+2,color,stone,7);F.slab(u,tall,0,5.6,.7,depth+2.6,0x8d5038)
    F.merlons(u,tall+.7,0,5.4,depth+2.4,color,2.2,1.1)
    for(const side of [-1,1])for(const y of [5,9])archFace(F,(a,b)=>[u+a,y+b,side*(depth/2+1.06)],.5,1,0x3a221c)
   }
   F.solidAt(u,0,5,depth+2,tall)
  }
  return F
 }
 const paving=(F,u,v,w,d,color,y=.07)=>F.quad([u-w/2,y,v-d/2],[u+w/2,y,v-d/2],[u+w/2,y,v+d/2],[u-w/2,y,v+d/2],color,flat)
 // A mounted Royal Guard in red.
 function guard(F,u,v){
  const horse=0x4a2e22
  for(const [a,b] of [[-.3,-.75],[.3,-.75],[-.3,.75],[.3,.75]])F.slab(u+a,0,v+b,.18,1.15,.2,horse,detail)
  F.slab(u,1.1,v,.85,.75,2,horse,detail);F.slab(u,1.55,v+1.05,.36,1,.42,horse,detail);F.slab(u,2.3,v+1.35,.34,.36,.8,horse,detail)
  F.slab(u,1.0,v-1.1,.18,.8,.18,0x22140f,detail);F.slab(u,1.6,v,.9,.3,.9,0x1f6b45,detail)
  F.drum(u,1.85,v,.55,1.05,0xb51f28,detail,.24);F.drum(u,2.9,v,.24,.4,0xc98d6a,detail,.22);F.drum(u,3.25,v,.34,.45,0xf2eee6,detail,.05)
  F.drum(u+.5,1.4,v+.3,.04,3.4,0x8a6a3a,detail,.03,5)
  F.solidAt(u,v,1.2,2.8,3)
 }
 // A white stork standing on its nest.
 function stork(F,u,y,v){
  F.drum(u,y,v,.7,.35,0x6b5034,detail,.85)
  for(const s of [-.12,.12])F.slab(u+s,y+.35,v,.05,.7,.05,0xc2452d,detail)
  F.slab(u,y+1.05,v,.36,.34,.8,0xf4f2ec,detail);F.slab(u,y+1.05,v-.45,.34,.24,.35,0x20201f,detail)
  F.slab(u,y+1.3,v+.36,.12,.5,.12,0xf4f2ec,detail);F.slab(u,y+1.75,v+.4,.18,.18,.24,0xf4f2ec,detail)
  F.slab(u,y+1.78,v+.68,.06,.07,.4,0xc2452d,detail)
 }

 // Tour Hassan, the column esplanade and the Mausoleum of Mohammed V.
 {
  const [tx,tz]=site('hassan').spot,[mx,mz]=hassanEnd
  const yaw=Math.atan2(mx-tx,mz-tz),L=Math.hypot(mx-tx,mz-tz),F=frame(tx,tz,yaw)
  F.slab(0,0,0,16,44,16,0xffffff,stone,8)
  F.solidAt(0,0,16,16,44)
  // Carved relief on all four faces.
  for(const [nu,nv] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const at=off=>(a,y)=>[a*nv+nu*(8+off),y,-a*nu+nv*(8+off)]
   const face=at(.06),deep=at(.12)
   const band=(y,h,color,off=.18)=>{const q=at(off);F.quad(q(-8.2,y),q(8.2,y),q(8.2,y+h),q(-8.2,y+h),color,detail)}
   archFace(F,face,2.1,3.4,0xe0b184);archFace(F,deep,1.5,3.2,0x2e1a18)
   for(const y of [10,17])for(const a of [-4.4,0,4.4]){
    const p=(off)=>(x,yy)=>at(off)(a+x,y+yy)
    archFace(F,p(.06),1.25,2.2,0xd6a076);archFace(F,p(.12),.6,1.9,0x3a221c)
   }
   band(8.4,.5,0xdcae80);band(15.4,.45,0xdcae80);band(22.4,.6,0xdcae80)
   // Blind arcade, then the diamond lattice.
   for(const a of [-5,0,5]){
    const p=off=>(x,yy)=>at(off)(a+x,23.6+yy)
    archFace(F,p(.07),2.3,4,0xd39a70);archFace(F,p(.13),1.7,3.9,0x8d5038)
   }
   band(30.2,.6,0xdcae80)
   const line=(a0,y0,a1,y1)=>{
    const len=Math.hypot(a1-a0,y1-y0),px=-(y1-y0)/len*.16,py=(a1-a0)/len*.16
    F.quad(deep(a0+px,y0+py),deep(a1+px,y1+py),deep(a1-px,y1-py),deep(a0-px,y0-py),0xe6bd90,detail)
   }
   for(let k=-4;k<4;k++)for(let j=0;j<4;j++){
    const a=k*1.9+.95,y=31.2+j*2.3
    line(a-.95,y+1.15,a,y+2.3);line(a,y+2.3,a+.95,y+1.15);line(a+.95,y+1.15,a,y);line(a,y,a-.95,y+1.15)
   }
   band(40.6,.6,0xdcae80);band(43.3,.7,0x8d5038,.25)
  }
  F.merlons(0,44,0,16.4,16.4,0xb3694a,2.7,1.3)
  F.slab(0,44,0,7,3.4,7,0xffffff,stone,4);F.merlons(0,47.4,0,7.2,7.2,0xb3694a,1.8,.8)
  // Paving in bands, and the forest of unfinished columns.
  const mid=(L-10)/2+10
  paving(F,0,mid,128,L-6,0xd7c8ad)
  for(let v=18;v<L-30;v+=14.8)paving(F,0,v,128,1.2,0xc3b092,.085)
  paving(F,0,mid,12,L-6,0xe6dbc4,.09)
  for(let i=-8;i<=8;i++)for(let v=18;v<L-34;v+=7.4){
   const u=i*6.8+(i<0?-3:3)
   if(Math.abs(i)<1)continue
   const p=F.P(u,0,v),road=nearest(p[0],p[2],false,true)
   if(road.dist<road.w/2+2)continue
   const h=rand(0,1)<.12?rand(5,8.5):rand(1.1,4.2),tone=pick([0xd6c2a1,0xcdb593,0xdfceb0])
   F.drum(u,0,v,.95,.3,0xbfa987,detail);F.drum(u,.3,v,.72,h,tone);F.drum(u,h+.3,v,.9,.28,0xe6d6ba,detail)
   F.solidAt(u,v,1.6,1.6,h)
  }
  // The enclosing wall, open where the guards stand, halfway down each side.
  for(const s of [-1,1])for(let v=0;v<L+26;v+=4){
   if(Math.abs(v-L*.62)<8)continue
   const p=F.P(s*66,0,v+2),road=nearest(p[0],p[2],false,true)
   if(road.dist<road.w/2+2)continue
   F.slab(s*66,0,v+2,1.3,2.6,4,0xc58a62);F.slab(s*66,2.6,v+2,1.6,.3,4,0x8d5038)
   F.solidAt(s*66,v+2,1.5,4,2.9)
  }
  for(const s of [-1,1])for(const t of [-1,1]){
   const u=s*66,v=L*.62+t*9
   F.slab(u,0,v,2.2,4.4,2.2,0xc58a62,stone,3);F.slab(u,4.4,v,2.6,.5,2.6,0x8d5038);F.drum(u,4.9,v,.5,.8,0x2e7a58,detail,.05)
   F.solidAt(u,v,2.2,2.2,5)
   guard(F,u+s*3.2,v)
  }
  // The mausoleum: a white pavilion under a tiled green roof.
  const M=frame(mx,mz,yaw+Math.PI)
  M.slab(0,0,0,32,3,32,0xf2ebdd,white,8);M.solidAt(0,0,32,32,3)
  for(let i=0;i<6;i++)M.slab(0,0,16+(6-i)*.7,12,.5*(i+1),.7,0xe9e1cd)
  for(let i=-3;i<=3;i++)for(const [u,v] of [[i*4.1,12.4],[i*4.1,-12.4],[12.4,i*4.1],[-12.4,i*4.1]]){
   M.drum(u,3,v,.42,6,0xf6f2ea,white,.36,10);M.drum(u,9,v,.62,.5,0xd8b24a,detail,.62,10)
  }
  for(const s of [-1,1]){M.slab(0,9.5,s*12.4,26.4,1.5,1.4,0xf2ebdd,white,8);M.slab(s*12.4,9.5,0,1.4,1.5,23.4,0xf2ebdd,white,8)
   M.slab(0,11,s*12.6,27,.5,1.6,0x2f6b52);M.slab(s*12.6,11,0,1.6,.5,26,0x2f6b52)}
  M.slab(0,3,0,18,9.5,18,0xffffff,white,9)
  for(const [nu,nv] of [[0,1],[0,-1],[1,0],[-1,0]])for(const a of [-5,0,5]){
   const at=off=>(x,y)=>[(a+x)*nv+nu*(9+off),3+y,-(a+x)*nu+nv*(9+off)]
   archFace(M,at(.05),2,4.4,0xd8c79e);archFace(M,at(.1),1.5,4.3,nv===1&&!a?0x7a5524:0xece3cf)
   archFace(M,at(.15),.7,3,0x4a372a)
  }
  M.slab(0,12.5,0,20,.8,20,0x2f6b52)
  const roof=(w,y,h,color)=>{
   const r=w/2,top=[0,y+h,0],c=[[-r,y,r],[r,y,r],[r,y,-r],[-r,y,-r]]
   for(let i=0;i<4;i++){
    const a=c[i],b=c[(i+1)%4]
    M.tri(a,b,top,color)
    // Ridges of glazed tiles running up each face.
    for(let k=1;k<8;k++){
     const at=t=>a.map((v,j)=>v+(b[j]-v)*t)
     const from=at(k/8),to=from.map((v,j)=>v+(top[j]-v)*(1-Math.abs(k-4)/4)),out=p=>[p[0]*1.012,p[1]+.05,p[2]*1.012]
     M.quad(out(from),out([from[0]+(b[0]-a[0])*.02,from[1],from[2]+(b[2]-a[2])*.02]),out(to),out(to),0x1f5a40,detail)
    }
   }
  }
  roof(19,13.3,6.5,0x2e7a58);roof(10,17.6,6,0x358a64)
  M.drum(0,23.4,0,.14,3,0xd8b24a,detail,.1,6)
  for(const [y,r] of [[24,.75],[25.4,.55],[26.4,.35]])M.drum(0,y,0,r*.6,r,0xeac65c,detail,r*.6,10)
  flag(M,-14,3,14,8);flag(M,14,3,14,8)
  guard(M,-8,20);guard(M,8,20)
 }
 // Bab Oudaya, the great gate of the kasbah, and its garden.
 {
  const F=gate('oudayas',{R:3.4,hs:5,top:14,depth:7,color:0xc08256,tall:13})
  flag(F,0,15,0,8)
  const G=frame(-62,-1163,.3)
  paving(G,0,0,42,34,0xd8c9a8)
  for(const s of [-1,1])for(const t of [-1,1]){
   const u=s*10.5,v=t*8.5
   G.slab(u,0,v,15,.6,12,0x4f7a3d,detail);G.slab(u,0,v,15.6,.4,12.6,0xc9a97f,flat)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j+=2){
    const a=u+i*4.6,b=v+j*3.2
    G.slab(a,.6,b,.25,1.3,.25,0x6b5034,detail);G.drum(a,1.7,b,1.3,1.7,0x3f7338,detail,.5)
    for(let k=0;k<5;k++)G.slab(a+rand(-1,1),2+rand(0,1),b+rand(-1,1),.26,.26,.26,0xf08a1d,detail)
   }
  }
  G.drum(0,0,0,3,.7,0xe8e2d2,solid,3,8);G.drum(0,.7,0,2.5,.05,0x3f8fb0,detail,2.5,8);G.drum(0,.7,0,.35,1.4,0xf4efe4,solid,.2,8)
  G.solidAt(0,0,5,5,1)
 }
 // The Almohad and Marinid gates on the ramparts.
 gate('rouah',{R:4,hs:4.8,top:13,depth:8,color:0xb8724c,tall:12.5})
 gate('had',{R:3.4,hs:4.4,top:11,depth:6,color:0xc08256,tall:11.5})
 gate('mrisa',{R:4.8,hs:8.5,top:17.5,depth:6.5,color:0xc9a06f,tall:16.5})
 // Chellah: the gate with its eight-sided towers, the Roman forum, the
 // necropolis minaret and the storks.
 {
  const F=gate('chellah',{R:3.4,hs:4.6,top:12,depth:7,color:0xc08052,towers:'round',tall:13})
  stork(F,-8.4,14.1,0)
  const R=frame(1352,1385,.5)
  paving(R,0,0,56,44,0xc9b28a,.05)
  for(let i=-4;i<=4;i++)for(const v of [-16,16]){
   const h=rand(0,1)<.35?rand(5.4,6.4):rand(.8,3.6)
   R.drum(i*5.4,0,v,.7,.5,0xbfae92,detail);R.drum(i*5.4,.5,v,.48,h,0xd8cdb6,solid,.4,10)
   if(h>5){R.slab(i*5.4,h+.5,v,1.3,.5,1.3,0xe4dac4,detail);if(rand(0,1)<.6)stork(R,i*5.4,h+1,v)}
   R.solidAt(i*5.4,v,1.4,1.4,h)
  }
  for(let i=0;i<70;i++){
   const u=rand(-55,55),v=rand(-48,48)
   if(Math.abs(u)<28&&Math.abs(v)<22)continue
   R.slab(u,0,v,rand(1,6),rand(.4,2.6),rand(.6,2),pick([0xc9a97f,0xb9966c,0xd5ba92]))
  }
  const N=frame(1330,1485,.5)
  N.slab(0,0,0,5,19,5,0xf0ddc0,stone,5);N.solidAt(0,0,5,5,19)
  for(const s of [-1,1])for(const [y,h] of [[8,3],[13.5,3]]){
   archFace(N,(a,b)=>[a,y+b,s*2.56],1.1,h-1,0x2f6b52);archFace(N,(a,b)=>[s*2.56,y+b,a],1.1,h-1,0x2f6b52)
  }
  N.slab(0,19,0,5.6,.6,5.6,0x8d5038);stork(N,0,19.6,0)
  for(const [a,b,w,d] of [[-14,6,1.4,22],[14,6,1.4,22],[0,-5,28,1.4],[0,17,28,1.4]]){
   N.slab(a,0,b,w,3.6,d,0xcfa679,stone,4);N.solidAt(a,b,w,d,3.6)
  }
  for(let i=0;i<22;i++){
   const x=1250+rand(-90,120),z=1440+rand(-70,90),road=nearest(x,z,false,true)
   if(road.dist<road.w/2+3||Math.hypot(x-1352,z-1385)<34||Math.hypot(x-1330,z-1485)<24)continue
   if(i%2)palm(x,z,rand(8,12));else tree(x,z,rand(6,9))
  }
 }
 // Mohammed VI Tower: a tapering glass spire about 250 m tall.
 {
  const [x,z]=site('vi').spot,F=frame(x,z,0),tiers=30,b=get(x,z,tall)
  const ring=k=>{
   const t=k/tiers,rx=19*(1-.55*t*t),rz=13*(1-.5*t*t),y=12+t*226
   return Array.from({length:16},(_,i)=>[x+Math.cos(i*Math.PI/8)*rx,y,z+Math.sin(i*Math.PI/8)*rz])
  }
  F.drum(0,0,0,27,12,0xe8ecf0,tall,24,16)
  for(let k=0;k<tiers;k++){
   const low=ring(k),high=ring(k+1)
   for(let i=0;i<16;i++){
    const j=(i+1)%16,glass=pick([0x4d6c88,0x5b7d9a,0x54748f,0x6689a6])
    b.quad(low[j],low[i],high[i],high[j],glass)
    const lip=p=>[p[0]*1.0002,p[1]-1,p[2]]
    b.quad(high[j],high[i],lip(high[i]),lip(high[j]),0xcfd9e2)
    // Lit windows after dark.
    if(rand(0,1)<.28){
     const at=(t,h)=>[low[i][0]+(low[j][0]-low[i][0])*t+(x>low[i][0]?-.2:.2),low[i][1]+(high[i][1]-low[i][1])*h,low[i][2]+(low[j][2]-low[i][2])*t+(z>low[i][2]?-.2:.2)]
     get(x,z,pools).quad(at(-.3,0),at(1.3,0),at(1.3,1),at(-.3,1),0xffd9a0)
    }
   }
  }
  F.drum(0,238,0,4,6,0xdfe6ec,tall,1.4,8);F.drum(0,244,0,.8,14,0xdfe6ec,tall,.2,6)
  get(x,z,pools).quad([x-9,250,z],[x+9,250,z],[x+9,268,z],[x-9,268,z],0xff5a4a)
  F.solidAt(0,0,38,30,250)
  F.slab(0,0,34,74,8,20,0xe8ecf0,white,10);F.solidAt(0,34,74,20,8)
 }
 // The Grand Theatre: flowing white shells beside the river.
 {
  const [x,z]=site('theatre').spot,F=frame(x,z,.5),b=get(x,z,solid)
  paving(F,0,0,190,140,0xcfd2d4,.05)
  const shell=(ou,ov,len,width,height,twist,lift)=>{
   const p=(u,v)=>{
    const across=(v-.5)*width*Math.sin(Math.PI*(.1+u*.8))
    const y=Math.sin(Math.PI*Math.pow(u,.85))*height*(1-3.4*(v-.5)**2)+Math.sin(u*6.3)*twist+lift*u
    return F.P(ou+(u-.5)*len,Math.max(0,y),ov+across+Math.sin(u*Math.PI*2)*twist*2.4)
   }
   for(let i=0;i<30;i++)for(let j=0;j<12;j++){
    const u=i/30,v=j/12,du=1/30,dv=1/12
    b.quad(p(u,v),p(u+du,v),p(u+du,v+dv),p(u,v+dv),j%4?0xf6f6f2:0xe0e3e2)
   }
   // Glass walls beneath the open edge.
   for(let i=3;i<27;i++){
    const u=i/30,low=q=>[q[0],0,q[2]]
    const top=p(u,.97),next=p(u+1/30,.97)
    b.quad(low(top),low(next),next,top,i%2?0x27404f:0x2f4c5e)
   }
   F.solidAt(ou,ov,len*.8,width*.8,height*.8)
  }
  shell(-8,2,150,74,34,3,6);shell(20,-32,112,46,22,-2.4,3);shell(-26,34,104,40,17,1.8,2);shell(40,26,70,26,12,-1.2,0)
  for(let i=-6;i<=6;i++){
   const p=F.P(i*14,0,66),q=F.P(i*14,0,-66)
   for(const [a,,c] of [p,q]){const road=nearest(a,c,false,true);if(road.dist>road.w/2+2)palm(a,c,9)}
  }
 }
}
