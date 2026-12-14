// Rabat's landmarks, placed at their real map coordinates. Each one is built
// only in the quarters where it can be seen.
import * as T from 'three'
import {paint} from './art.js'
import {bounds,places,pick,rand,obstacle,nearest} from './island.js'

const at=(lon,lat)=>[Math.round((lon+6.835)*92330),Math.round((34.02-lat)*110930)]
const visible=([x,z],reach)=>x>bounds[0]-reach&&x<bounds[2]+reach&&z>bounds[1]-reach&&z<bounds[3]+reach

const sites={
 tower:{spot:at(-6.8228,34.0242),radius:45,reach:500},
 mausoleum:{spot:at(-6.8224,34.0228),radius:40,reach:500,name:'Tour Hassan'},
 oudayas:{spot:at(-6.8364,34.0312),radius:85,reach:400,name:'Oudayas'},
 chellah:{spot:at(-6.8204,34.0068),radius:75,reach:400,name:'Chellah'},
 vi:{spot:at(-6.8095,34.0185),radius:45,reach:2200},
 theatre:{spot:at(-6.8172,34.016),radius:65,reach:500,name:'Grand Théâtre'},
 rouah:{spot:at(-6.8381,34.0122),radius:20,reach:300,name:'Bab Rouah'}
}
const shown=Object.entries(sites).filter(([,s])=>visible(s.spot,s.reach))

// Keep ordinary blocks and street trees out of a landmark's footprint.
export const reserved=(x,z)=>shown.some(([key,{spot:[u,v],radius}])=>
 Math.hypot(x-u,z-v)<radius||key==='tower'&&Math.abs(x-u)<66&&z>v-30&&z<v+195)
// A block is dropped if any corner, or its middle, falls in a landmark.
export function covers(q){
 let x=0,z=0
 for(let i=0;i<q.length;i+=2){if(reserved(q[i],q[i+1]))return true;x+=q[i];z+=q[i+1]}
 return reserved(x*2/q.length,z*2/q.length)
}

// Offer the nearby ones as destinations, before the Drift Park.
for(const [,s] of shown){
 const [x,z]=s.spot
 if(!s.name||!visible(s.spot,0))continue
 const road=nearest(x,z)
 if(road.x!==undefined)places.splice(places.length-1,0,[s.name,road.x,road.z,road.yaw])
}

const arches=(c,x,y,w,h,color)=>{
 c.fillStyle=color;c.beginPath()
 c.moveTo(x,y+h);c.lineTo(x,y+w/2)
 c.arc(x+w/2,y+w/2,w/2,Math.PI,Math.PI*2)
 c.lineTo(x+w,y+h);c.closePath();c.fill()
}
// Carved red sandstone: blind arches and the lattice bands of the tower.
function sandstone(){
 return paint(512,1024,(c,w,h)=>{
  c.fillStyle='#b3694a';c.fillRect(0,0,w,h)
  for(let row=0;row<64;row++)for(let k=0;k<9;k++){
   c.fillStyle='rgba(255,210,160,'+rand(0,.2)+')';c.fillRect(k*64-(row%2)*32,row*16,62,14)
  }
  // Lattice panel across the top.
  c.strokeStyle='#8a4a34';c.lineWidth=7
  for(let x=-200;x<w+200;x+=46){
   c.beginPath();c.moveTo(x,60);c.lineTo(x+240,300);c.moveTo(x+240,60);c.lineTo(x,300);c.stroke()
  }
  c.fillStyle='#d9a578';c.fillRect(0,40,w,16);c.fillRect(0,300,w,16)
  for(const [y,n] of [[360,3],[600,2],[820,3]])for(let i=0;i<n;i++){
   const cell=w/n,x=cell*i+cell*.18,size=cell*.64
   arches(c,x-12,y-12,size+24,180,'#d6a076');arches(c,x,y,size,168,'#9a543a')
   arches(c,x+size*.36,y+size*.42,size*.28,110,'#2e1a18')
  }
 })
}
function marble(){
 return paint(1024,512,(c,w,h)=>{
  c.fillStyle='#f6f1e6';c.fillRect(0,0,w,h)
  c.fillStyle='#2f6b52';c.fillRect(0,36,w,22);c.fillRect(0,70,w,8)
  for(let i=0;i<5;i++){
   const x=i*w/5+34,size=w/5-68
   arches(c,x-14,120,size+28,h-130,'#c8a45c');arches(c,x,134,size,h-144,'#ece3cf')
   arches(c,x+22,190,size-44,h-200,'#3a2a22')
  }
  c.fillStyle='#d8cfba';c.fillRect(0,h-22,w,22)
 })
}

export function monuments({get,box,tile,surface,solid,detail,flat}){
 if(!shown.length)return
 const stone=surface(sandstone()),white=surface(marble())
 // A closed rectangle of textured walls with a matching collision box.
 function block(x,z,w,d,h,material,tint=0xffffff,repeat=14){
  const c=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]]
  for(let i=0;i<4;i++){
   const [a,b]=c[i],[u,v]=c[(i+1)%4],len=Math.hypot(u-a,v-b)
   get(x,z,material).quad([a,0,b],[u,0,v],[u,h,v],[a,h,b],tint,Math.max(1,Math.round(len/repeat)),1)
  }
  tile([c[0][0],c[0][1],c[1][0],c[1][1],c[2][0],c[2][1],c[3][0],c[3][1]],h,0xd8c3a6,solid)
  obstacle(c.flat(),h)
 }
 // Rampart with merlons along a line.
 function wall(x0,z0,x1,z1,h=8,color=0xb8724c,thick=2.6){
  const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),px=-dz/len*thick/2,pz=dx/len*thick/2
  const b=get(x0,z0,solid)
  const face=(sx,sz,flip)=>{
   const a=[x0+sx,0,z0+sz],u=[x1+sx,0,z1+sz],t=[x1+sx,h,z1+sz],s=[x0+sx,h,z0+sz]
   if(flip)b.quad(u,a,s,t,color);else b.quad(a,u,t,s,color)
  }
  face(px,pz);face(-px,-pz,true)
  b.quad([x0+px,h,z0+pz],[x1+px,h,z1+pz],[x1-px,h,z1-pz],[x0-px,h,z0-pz],0xc9855c)
  for(let d=1.5;d<len;d+=3.2)box(x0+dx*d/len,h,z0+dz*d/len,1.4,1.1,1.4,color)
  for(let d=0;d<len;d+=9){
   const x=x0+dx*(d+4.5)/len,z=z0+dz*(d+4.5)/len
   obstacle([x-4.5,z-1.5,x+4.5,z-1.5,x+4.5,z+1.5,x-4.5,z+1.5],h)
  }
 }
 // A horseshoe arch drawn on the face of a gatehouse looking along +z.
 function archway(x,z,w,h,surround=0xe2b183){
  const b=get(x,z,detail)
  const ring=(r,y,color,depth)=>{
   for(let i=0;i<20;i++){
    const a=-.25*Math.PI+i*1.5*Math.PI/20,c=a+1.5*Math.PI/20
    b.tri([x,y,z+depth],[x+Math.cos(a)*r,y+Math.sin(a)*r,z+depth],[x+Math.cos(c)*r,y+Math.sin(c)*r,z+depth],color)
   }
   b.quad([x-r*.7,0,z+depth],[x+r*.7,0,z+depth],[x+r*.7,y-r*.6,z+depth],[x-r*.7,y-r*.6,z+depth],color)
  }
  ring(w/2+1.3,h,surround,.05);ring(w/2+.45,h,0x8e5238,.09);ring(w/2,h,0x2b1d1a,.13)
 }
 function pyramid(x,z,w,y,h,color){
  const b=get(x,z,solid),top=[x,y+h,z],r=w/2
  const c=[[x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r]]
  for(let i=0;i<4;i++)b.tri(c[i],c[(i+1)%4],top,color)
 }
 const paving=(x,z,w,d,color)=>tile([x-w/2,z-d/2,x+w/2,z-d/2,x+w/2,z+d/2,x-w/2,z+d/2],.07,color,flat)

 for(const [key,{spot:[x,z]}] of shown){
  if(key==='tower'){
   block(x,z,16,16,44,stone,0xffffff,16)
   for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    box(x+i*2.35,44,z+s*7.4,1.3,1.5,1.2,0xb3694a);box(x+s*7.4,44,z+i*2.35,1.2,1.5,1.3,0xb3694a)
   }
   paving(x,z+90,120,210,0xd9cbb4)
   // The forest of unfinished columns in front of the tower.
   for(let i=-7;i<=7;i++)for(let j=0;j<14;j++){
    const cx=x+i*6.6,cz=z+20+j*7.4
    if(Math.abs(i)<2)continue
    const h=1.4+rand(0,1)*rand(0,6)
    box(cx,0,cz,1.5,h,1.5,pick([0xd6c2a1,0xcdb593,0xdfceb0]));box(cx,h,cz,1.9,.3,1.9,0xe6d6ba,detail)
    obstacle([cx-.8,cz-.8,cx+.8,cz-.8,cx+.8,cz+.8,cx-.8,cz+.8],h)
   }
   wall(x-60,z-15,x-60,z+180,3.2,0xc58a62,1.4);wall(x+60,z-15,x+60,z+180,3.2,0xc58a62,1.4)
  }
  if(key==='mausoleum'){
   block(x,z,34,34,3,white,0xf0e8d8,12)
   block(x,z,22,22,12,white,0xffffff,22)
   box(x,12,z,24,1,24,0x2f6b52)
   pyramid(x,z,23,13,6,0x2e7a58);pyramid(x,z,13,17,6,0x358a64)
   box(x,23,z,.4,3,.4,0xd8b24a,detail);box(x,25,z,1.1,1.1,1.1,0xeac65c,detail)
   for(let i=0;i<5;i++)box(x,i*.6,z+17+(5-i)*.9,10,.6,.9,0xece3cf)
  }
  if(key==='oudayas'){
   const ring=[[-62,55],[20,66],[66,30],[60,-40],[10,-62],[-55,-38]].map(([a,b])=>[x+a,z+b])
   for(let i=1;i<ring.length;i++)wall(...ring[i],...ring[(i+1)%ring.length],9)
   // Bab Oudaya, the great gate, with its blue-and-white town behind.
   block((ring[0][0]+ring[1][0])/2,(ring[0][1]+ring[1][1])/2,24,11,14,stone,0xffffff,24)
   archway((ring[0][0]+ring[1][0])/2,(ring[0][1]+ring[1][1])/2+5.5,6,7)
   wall(...ring[0],(ring[0][0]+ring[1][0])/2-12,(ring[0][1]+ring[1][1])/2,9)
   wall((ring[0][0]+ring[1][0])/2+12,(ring[0][1]+ring[1][1])/2,...ring[1],9)
   for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
    const hx=x+i*13+rand(-1,1),hz=z+j*14+rand(-1,1)-2
    if(i===0||Math.hypot(hx-x,(hz-z)*1.1)>46)continue
    const w=rand(8,11),h=rand(4.5,8)
    box(hx,0,hz,w,h,w,pick([0xffffff,0xf6f3ec]));box(hx,0,hz,w+.14,2.1,w+.14,0x2f74b8)
    box(hx,h,hz,w*.5,.9,w*.5,0xeeeae0)
    box(hx,0,hz+w/2+.08,1.6,2.7,.1,0x1f4f86,detail)
    for(const s of [-1,1])box(hx+s*w*.27,h*.6,hz+w/2+.05,1.1,1.2,.1,0x2b5d92,detail)
    obstacle([hx-w/2,hz-w/2,hx+w/2,hz-w/2,hx+w/2,hz+w/2,hx-w/2,hz+w/2],h)
   }
  }
  if(key==='chellah'){
   const ring=[[-55,30],[-20,52],[40,46],[58,-6],[30,-50],[-42,-42]].map(([a,b])=>[x+a,z+b])
   for(let i=1;i<ring.length;i++)wall(...ring[i],...ring[(i+1)%ring.length],8,0xc08052)
   const gx=(ring[0][0]+ring[1][0])/2,gz=(ring[0][1]+ring[1][1])/2
   wall(...ring[0],gx-11,gz,8,0xc08052);wall(gx+11,gz,...ring[1],8,0xc08052)
   block(gx-8,gz,7,9,13,stone);block(gx+8,gz,7,9,13,stone);box(gx,9,gz,9,3,7,0xb8724c)
   // The ruined minaret, with its stork nest.
   block(x+8,z-6,5,5,17,stone,0xf0ddc0,5)
   box(x+8,17,z-6,3.4,.9,3.4,0x6b5034,detail);box(x+8,17.9,z-6,.5,1.3,.5,0xf4f2ec,detail)
   for(let i=0;i<40;i++){
    const a=rand(0,6.28),r=rand(6,34),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r
    box(px,0,pz,rand(1,4),rand(.4,2.2),rand(1,3),pick([0xc9a97f,0xb9966c,0xd5ba92]))
   }
  }
  if(key==='rouah'){
   block(x-9,z,8,11,11,stone);block(x+9,z,8,11,11,stone);block(x,z-3,10,4,12,stone)
   archway(x,z-.9,6,6.5)
   wall(x-45,z,x-13,z,7);wall(x+13,z,x+45,z,7)
  }
  if(key==='vi'){
   // Mohammed VI Tower: a tapering glass spire about 250 m tall.
   const tiers=18,b=get(x,z,solid)
   const ring=k=>{
    const t=k/tiers,rx=19*(1-.55*t*t),rz=13*(1-.5*t*t),y=t*238
    return Array.from({length:12},(_,i)=>[x+Math.cos(i*Math.PI/6)*rx,y,z+Math.sin(i*Math.PI/6)*rz])
   }
   for(let k=0;k<tiers;k++){
    const low=ring(k),high=ring(k+1)
    for(let i=0;i<12;i++){
     const j=(i+1)%12
     b.quad(low[j],low[i],high[i],high[j],(i+k)%2?0x4d6c88:0x5b7d9a)
     const lip=p=>[p[0],p[1]-1.1,p[2]]
     b.quad(high[j],high[i],lip(high[i]),lip(high[j]),0xcfd9e2)
    }
   }
   box(x,238,z,1.2,14,1.2,0xdfe6ec)
   block(x,z+26,70,18,7,white,0xe8ecf0,18)
   obstacle([x-19,z-13,x+19,z-13,x+19,z+13,x-19,z+13],250)
  }
  if(key==='theatre'){
   // Zaha Hadid's flowing white shells.
   const b=get(x,z,solid)
   const shell=(ox,oz,len,width,height,twist)=>{
    const p=(u,v)=>{
     const across=(v-.5)*width*Math.sin(Math.PI*(.12+u*.76))
     return [x+ox+(u-.5)*len,Math.max(0,Math.sin(Math.PI*u)*height*(1-4*(v-.5)**2)+Math.sin(u*6)*twist),z+oz+across+Math.sin(u*Math.PI*2)*twist*2]
    }
    for(let i=0;i<22;i++)for(let j=0;j<10;j++){
     const u=i/22,v=j/10,du=1/22,dv=.1
     b.quad(p(u,v),p(u+du,v),p(u+du,v+dv),p(u,v+dv),j%3?0xf6f6f2:0xe4e6e4)
    }
    obstacle([x+ox-len*.4,z+oz-width*.4,x+ox+len*.4,z+oz-width*.4,x+ox+len*.4,z+oz+width*.4,x+ox-len*.4,z+oz+width*.4],height*.8)
   }
   paving(x,z,130,100,0xcfd2d4)
   shell(-6,0,108,56,27,2.2);shell(14,-20,82,36,17,-1.8);shell(-18,22,76,30,13,1.4)
  }
 }
}
