import {data,roads,nearest,rand,lotX,lotZ,driveway,inside,nearby,pad,onLand} from './island.js'
import {paint} from './art.js'
export function landmarks({get,box,tile,palm,pools,surface,stone,solid,detail,flat,road}){
 // Paved figure eight and its signed access road.
 const lot=get(lotX,lotZ,road)
 const corner=(x,z)=>[lotX+x,.081,lotZ+z]
 lot.quad(corner(-116,94),corner(116,94),corner(116,-94),corner(-116,-94),0xf9f9f9,18,15)
 const [[u,v],[a,b]]=driveway
 lot.quad([u-7,.079,v],[u+7,.079,v],[a+7,.079,b],[a-7,.079,b],0xffffff,1,5)
 for(const x of [lotX-44,lotX+44]){
   const b=get(x,lotZ,flat)
   for(let i=0;i<128;i++){
    let pt=(j,r)=>[x+Math.sin(j*Math.PI/64)*r,.09,lotZ+Math.cos(j*Math.PI/64)*r]
    const col=i%8<4?0xf5f0da:0xbb3629
    for(let r of [18,20,30,44]){
     if(r>28&&i%6<3)continue
     b.quad(pt(i,r),pt(i+1,r),pt(i+1,r+.42),pt(i,r+.42),r===30?0xf2b446:col)
    }
    if(i%10===0){
     let [a,,v]=pt(i,18.7)
     box(a,.09,v,.55,.055,.55,0x242524)
     const cone=(j,h)=>[a+Math.cos(j*Math.PI/5)*(.237-h*.224),.145+h,v+Math.sin(j*Math.PI/5)*(.237-h*.224)]
     for(let face=0;face<10;face++)for(let [l,h,col] of [[0,.39,0xf46517],[.39,.54,0xffffff],[.54,.83,0xf46517]]){
      get(a,v,detail).quad(cone(face,l),cone(face+1,l),cone(face+1,h),cone(face,h),col)
     }
    }
   }
  }
  for(let x=lotX-110;x<lotX+113;x+=22)for(let z of [lotZ-92,lotZ+92]){
   if(x>lotX-45&&x<lotX-15&&z<lotZ)continue
   palm(x,z,11)
   box(x,.09,z,13,.75,.94,0x3a4244)
   box(x,.45,z,6,.22,1,0xedefda)
  }
  for(let j=0;j<16;j++)for(let i=0;i<4;i++)
   box(lotX-62.5+i*.75,.092,lotZ+19+j*1.4,.75,.012,1.4,(i+j)%2?0xd9d9ce:0x252532)
 const flag=surface(paint(256,160,c=>{
   c.fillStyle='#c91523';c.fillRect(0,0,256,160);c.strokeStyle='#00643c';c.lineWidth=7
   c.beginPath()
   for(let i=0;i<=5;i++)c.lineTo(128+Math.sin(i*Math.PI*.8)*39,80-Math.cos(i*Math.PI*.8)*39)
   c.stroke()
 }))
 function sign(text,arabic){
  return surface(paint(768,284,c=>{
    c.fillStyle='#123d6b';c.fillRect(0,0,768,284);c.strokeStyle='#f2f0e8';c.lineWidth=9;c.strokeRect(9,9,750,266)
    c.fillStyle='#fffef7';c.textAlign='center';c.font='bold 79px Tahoma';c.fillText(arabic,375,110,670)
    c.font='bold 64px Arial';c.fillText(text,376,220,680)
  }))
 }
 const board=sign('RABAT  RUSH','حلبة الانجراف')
 for(let x of [lotX-114,lotX+114]){
   box(x,.09,lotZ-9,.35,7,.35,0x242d3c);box(x,.09,lotZ+9,.35,7,.35,0x242d3c)
   const d=x>lotX?-10:10
   get(x,lotZ,board).quad([x,2,lotZ+d],[x,2,lotZ-d],[x,9,lotZ-d],[x,9,lotZ+d],0xffffff)
 }
 // Street-name boards in French and Arabic, from the map data.
 const signs=new Map((data.signs||[]).map(([name,latin,arabic])=>[name,sign(latin,arabic)]))
 const grate=surface(paint(256,128,(c,w,h)=>{
  c.fillStyle='#676460';c.fillRect(0,0,w,h)
  for(let i=0;i<12;i++){c.fillStyle='#28272b';c.fillRect(8+i*20,8,11,112)}
 }))
 const nearRoad=(x,z)=>{
  const r=nearest(x,z,false,true)
  return r.dist<r.w*.5+.19
 }
 function clear(x,z){
  return !nearRoad(x,z)&&!pad(x,z)&&!nearby(x,z).some(b=>x>b.l&&x<b.r&&z>b.k&&z<b.f&&inside(b.poly,x,z))
 }
 for(const road of roads){
  const m=signs.get(road.name)
  if(road.w<8&&!m)continue
  for(const seg of road.segs){
   const {x,z,len,yaw}=seg,cos=Math.cos(yaw),sin=Math.sin(yaw)
   const point=(d,r,y)=>[x-sin*d+cos*r,y,z-cos*d-sin*r]
   const mesh=get(x,z,detail)
   function panel(d,r,y,w,h,col){
    mesh.quad(point(d-w/2,r,y),point(d+w/2,r,y),point(d+w/2,r,y+h),point(d-w/2,r,y+h),col)
   }
   const edge=road.w/2
   for(let side of [-1,1]){
    const r=side*(edge+.31)
    for(let i=0;i<len;i+=2.1){
     const end=Math.min(i+2.1,len),center=(i+end)*.5
     const [u,,v]=point(center,r,0)
     if(nearRoad(u,v))continue
     const col=m?(Math.round(i/2.1)%2?0xf8edae:0xb9332c):0xb5ac9d
     panel(center,r,.057,end-i,.165,col)
     mesh.quad(point(i,r,.222),point(end,r,.222),point(end,r+side*.24,.222),point(i,r+side*.24,.222),col)
     if(i>1&&i%12<2)mesh.quad(point(i,r,.219),point(i,r+side*1.35,.095),point(i+.02,r+side*1.35,.095),point(i+.02,r,.219),0x928679)
    }
    if(len<16)continue
    const step=m?34:53
    for(let d=side>0?10:18;d<len-4;d+=step){
     const pos=side*(edge+.95),[u,,v]=point(d,pos,0)
     if(!clear(u,v))continue
     box(u,0,v,.13,7.35,.13,0x25323a,detail)
     box(u,0,v,.25,.83,.25,0x3a464b,detail)
     panel(d,pos,7.21,.94,.17,0x303339)
     panel(d,pos,7.14,.82,.085,0xffdc8e)
     const glowPos=pos-side*2.5
     get(u,v,pools).quad(point(d-9,glowPos-7,.119),point(d+9,glowPos-7,.119),point(d+9,glowPos+7,.119),point(d-9,glowPos+7,.119),0xffbf72)
     get(u,v,pools).quad(point(d-1.4,pos,6),point(d+1.4,pos,6),point(d+1.4,pos,8.4),point(d-1.4,pos,8.4),0xffecaa)
     if(m&&side>0){
      get(u,v,flag).quad(point(d,pos,5),point(d,pos+1.51,4.94),point(d+.28,pos+1.51,5.99),point(d,pos,6.09),0xffffff)
      if(d===10)get(u,v,m).quad(point(d-.14,pos-2.65,3),point(d-.14,pos+.85,3),point(d-.14,pos+.85,4.28),point(d-.14,pos-2.65,4.28),0xffffff)
     }
     if(m&&d>15){
      const [j,,k]=point(d-4,pos,0)
      if(!clear(j,k))continue
      box(j,0,k,.68,.7,.68,0xb8ab95,detail)
      box(j,.68,k,.84,.38,.84,0x516731,detail)
      for(let t=0;t<4;t++)box(j+rand(-.3,.3),1,k+rand(-.3,.3),.16,.12,.13,t%2?0xda4b68:0xf59299,detail)
     }
     if(d===10)get(u,v,grate).quad(point(d-1,r,.103),point(d,r,.103),point(d,r-side*.59,.103),point(d-1,r-side*.59,.103),0xffffff)
    }
   }
   if(!m||len<31)continue
   // Recess the crossings away from the mouths of major intersections.
   const cross=8.6
   for(let i=-edge+.52;i<edge-.55;i+=.9){
    mesh.quad(point(cross,i,.101),point(cross,i+.44,.101),point(cross+3.1,i+.44,.101),point(cross+3.1,i,.101),0xeae5d9)
   }
   mesh.quad(point(cross+4,-edge+.31,.1),point(cross+4,0,.1),point(cross+4.34,0,.1),point(cross+4.34,-edge+.31,.1),0xefeadd)
  }
 }

 // The Corniche: a seafront promenade on the ocean side of the coast road
 // with paving, a low sea wall, palms, benches and lamp posts.
 for(const road of roads){
  if(!data.corniche||road.name!==data.corniche)continue
  for(const seg of road.segs){
   const {x,z,len,yaw}=seg,cos=Math.cos(yaw),sin=Math.sin(yaw)
   const point=(d,r,y)=>[x-sin*d+cos*r,y,z-cos*d-sin*r]
   // The sea side is whichever side reaches water first (within 260 m).
   let side=0
   for(let reach=20;reach<=260&&!side;reach+=20)for(const s of [-1,1]){
    const [u,,v]=point(len/2,s*(road.w/2+reach),0)
    if(!side&&!onLand(u,v))side=s
   }
   if(!side||len<3)continue
   const inner=road.w/2+2.45,outer=inner+6.5
   const walk=get(x,z,flat),wall=get(x,z,stone)
   walk.quad(point(0,side*inner,.05),point(len,side*inner,.05),point(len,side*outer,.05),point(0,side*outer,.05),0xd8ccb2)
   for(let d=0;d<len;d+=4)walk.quad(point(d,side*(inner+3.1),.052),point(Math.min(len,d+2),side*(inner+3.1),.052),point(Math.min(len,d+2),side*(inner+3.4),.052),point(d,side*(inner+3.4),.052),0xb3482f)
   wall.quad(point(0,side*outer,-.6),point(len,side*outer,-.6),point(len,side*outer,.72),point(0,side*outer,.72),0xe2d6bf,len/4,.4)
   wall.quad(point(0,side*outer,.72),point(len,side*outer,.72),point(len,side*(outer+.55),.72),point(0,side*(outer+.55),.72),0xf1e8d6)
   for(let d=6+(seg.d%14);d<len-2;d+=14){
    const [u,,v]=point(d,side*(inner+1.4),0)
    if(!clear(u,v))continue
    palm(u,v,rand(8.5,12))
   }
   for(let d=13+(seg.d%28);d<len-2;d+=28){
    const pos=side*(outer-1.1),[u,,v]=point(d,pos,0)
    if(!clear(u,v))continue
    box(u,0,v,.14,6.2,.14,0x2a3a44,detail)
    for(const k of [-.55,.55]){
     const [a,,b]=point(d+k,pos,0)
     box(a,6,b,.34,.16,.34,0x2a3a44,detail);box(a,5.86,b,.24,.12,.24,0xffe2a4,detail)
    }
    get(u,v,pools).quad(point(d-7,pos-6,.1),point(d+7,pos-6,.1),point(d+7,pos+6,.1),point(d-7,pos+6,.1),0xffc47c)
    const [j,,k]=point(d+7,side*(outer-1.4),0)
    if(clear(j,k)){box(j,0,k,1.8,.45,.55,0x8a6a4a,detail);box(j,.45,k,1.8,.06,.55,0xa07c56,detail)}
   }
  }
 }
}
