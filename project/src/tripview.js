// Scenery for the coast road: built the first time the road trip starts.
import * as T from 'three'
import {SEA} from './sea.js'
import {route,places,pose,length,ROAD_HALF,RAIL} from './trip.js'
export function tripView(scene){
 let parts=null,traffic=null
 const dummy=new T.Object3D(),colour=new T.Color()
 let seed=7
 const rand=()=>(seed=seed*16807%2147483647)/2147483647
 const lambert=(color,more)=>new T.MeshLambertMaterial({color,...more})
 function ribbon(group,from,to,bands,material){
  // Strips that follow the road. bands: [offset, height, colour] across it.
  const stride=2,pos=[],col=[],index=[],o=route[from]
  let rows=0
  for(let i=from;i<=to;i+=stride,rows++){
   for(const [off,y,hex] of bands){
    const q=pose(i*8,off);colour.set(hex)
    pos.push(q.x-o[0],y,q.z-o[1]);col.push(colour.r,colour.g,colour.b)
   }
  }
  const n=bands.length
  for(let r=0;r<rows-1;r++)for(let b=0;b<n-1;b++){const a=r*n+b;index.push(a,a+1,a+n,a+1,a+n+1,a+n)}
  const geo=new T.BufferGeometry()
  geo.setIndex(index);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material);mesh.position.set(o[0],0,o[1]);mesh.receiveShadow=true;group.add(mesh)
 }
 function crowd(group,geo,material,items,origin){
  if(!items.length)return
  const mesh=new T.InstancedMesh(geo,material,items.length)
  items.forEach(([x,y,z,yaw,sx,sy,sz,hex],i)=>{
   dummy.position.set(x-origin[0],y,z-origin[1]);dummy.rotation.set(0,yaw,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix)
   if(hex!=null)mesh.setColorAt(i,colour.set(hex))
  })
  mesh.position.set(origin[0],0,origin[1]);mesh.computeBoundingSphere();group.add(mesh)
 }
 function sign(group,d,offset,lines,w=7,blue=false){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
  const c=canvas.getContext('2d')
  c.fillStyle=blue?'#1554a0':'#fbfaf5';c.fillRect(0,0,512,256)
  c.strokeStyle=blue?'#ffffff':'#c8202a';c.lineWidth=16;c.strokeRect(10,10,492,236)
  c.fillStyle=blue?'#ffffff':'#15171c';c.textAlign='center'
  lines.forEach((text,i)=>{c.font='bold '+(lines.length>2?62:80)+'px Arial';c.fillText(text,256,(lines.length>2?84:112)+i*(lines.length>2?70:96),470)})
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const q=pose(d,offset),board=new T.Mesh(new T.PlaneGeometry(w,w/2),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  board.position.set(q.x,4.6,q.z);board.rotation.y=q.yaw;group.add(board)
  const post=new T.Mesh(new T.CylinderGeometry(.12,.12,4.6,6),lambert(0x8d949c));post.position.set(q.x,2.3,q.z);group.add(post)
 }
 function mosque(group){
  const g=new T.Group(),q=pose(length,0)
  const stone=lambert(0xe9dcc0),shade=lambert(0xcbb894),tile=lambert(0x1d7a68),roof=lambert(0x2f8f78),gold=lambert(0xd9ae3f),dark=lambert(0x4b4034)
  const box=(m,x,y,z,w,h,d)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);g.add(e)}
  box(lambert(0xd8cfbd),0,.04,-190,330,.08,340)
  // Prayer hall with its green pitched roof.
  box(stone,0,22,-270,100,44,190);box(shade,0,45,-270,104,3,194)
  for(let i=0;i<7;i++)box(roof,0,48+i*3.2,-270,92-i*13,3.2,180-i*8)
  for(let i=-3;i<=3;i++){box(dark,i*13,11,-174.6,8,21,1);box(tile,i*13,31,-174.6,9,7,1)}
  // The minaret: 210 m, square, banded in green tile.
  const tx=78,tz=-205
  box(stone,tx,82,tz,25,164,25);box(tile,tx,150,tz,25.6,26,25.6);box(shade,tx,166,tz,28,5,28)
  for(let k=0;k<4;k++)box(tile,tx,32+k*29,tz,25.4,5,25.4)
  for(let k=0;k<4;k++)for(const s of [-1,1]){box(dark,tx+s*6,48+k*29,tz+12.7,5,15,.6);box(dark,tx+12.7,48+k*29,tz+s*6,.6,15,5);box(dark,tx-12.7,48+k*29,tz+s*6,.6,15,5)}
  box(stone,tx,185,tz,15,34,15);box(tile,tx,193,tz,15.4,10,15.4);box(shade,tx,203,tz,17,3,17)
  for(const [y,r] of [[210,3],[215,2.3],[219,1.6]]){const b=new T.Mesh(new T.SphereGeometry(r,16,12),gold);b.position.set(tx,y,tz);g.add(b)}
  // Arcades down both sides of the square.
  for(const s of [-1,1])for(let i=0;i<14;i++){box(stone,s*150,6,-40-i*23,7,12,7);box(shade,s*150,13.5,-51.5-i*23,8,3,23)}
  g.position.set(q.x,0,q.z);g.rotation.y=q.yaw;group.add(g)
 }
 function build(){
  parts=new T.Group()
  const earth=lambert(0xffffff,{vertexColors:true,side:T.DoubleSide})
  const total=route.length-1,CH=120
  const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0)
  const trunk=new T.CylinderGeometry(.16,.26,1,6);trunk.translate(0,.5,0)
  const crown=new T.IcosahedronGeometry(1,0)
  const walls=lambert(0xffffff),bark=lambert(0x76583c),leaf=lambert(0xffffff),steel=lambert(0xb9c0c8)
  for(let from=0;from<total;from+=CH){
   const to=Math.min(total,from+CH+2),chunk=new T.Group(),origin=route[from]
   const green=(from/CH)%3
   const field=[0x9aa85a,0xb7a15e,0x86994f][green]
   ribbon(chunk,from,to,[
    [-1900,.0,0xb9a46c],[-520,.0,field],[-190,.0,[0xc2ad6e,0x93a455,0xa89a55][green]],[-RAIL-6,.0,0xa9a271],[-RAIL,.0,0xc9b98d],
    [RAIL,.0,0xc9b98d],[RAIL+30,.0,0xd9c695],[105,-.8,0xe6d6a6],[190,SEA-.6,0xd9c695],[240,SEA-6,0xb5a277]
   ],earth)
   ribbon(chunk,from,to,[
    [-ROAD_HALF-.5,.035,0x3a3e45],[-ROAD_HALF,.045,0xe9e9e4],[-ROAD_HALF+.3,.045,0xe9e9e4],[-ROAD_HALF+.31,.045,0x3a3e45],
    [-.32,.045,0x3a3e45],[-.3,.05,0xf2c230],[.3,.05,0xf2c230],[.32,.045,0x3a3e45],
    [ROAD_HALF-.31,.045,0x3a3e45],[ROAD_HALF-.3,.045,0xe9e9e4],[ROAD_HALF,.045,0xe9e9e4],[ROAD_HALF+.5,.035,0x3a3e45]
   ],earth)
   for(const s of [-1,1])ribbon(chunk,from,to,[[s*RAIL,.55,0xc8ced6],[s*RAIL,.95,0xc8ced6]],earth)
   const posts=[],trunks=[],crowns=[],houses=[]
   for(let i=from;i<Math.min(total,from+CH);i++){
    const d=i*8,town=places.reduce((b,t)=>Math.abs(t.d-d)<Math.abs(b.d-d)?t:b),near=Math.abs(town.d-d)
    const big=town.name==='Casablanca',reach=big?1500:town.name==='Mohammedia'?850:520
    for(const s of [-1,1])if(i%3===0){const q=pose(d,s*RAIL);posts.push([q.x,0,q.z,q.yaw,.18,.95,.18])}
    if(i%7===0){
     const s=rand()<.5?-1:1,off=s<0?-(RAIL+4+rand()*16):RAIL+4+rand()*18,q=pose(d,off),h=6+rand()*5
     trunks.push([q.x,0,q.z,0,1,h,1]);crowns.push([q.x,h+.7,q.z,rand()*3,2.8+rand()*1.4,1.5+rand()*.7,2.8+rand()*1.4,[0x3f6b2c,0x517a2e,0x2f5b31][i%3]])
    }
    if(i%3===0){
     const q=pose(d,-(40+rand()*700)),r=2.5+rand()*3.5
     trunks.push([q.x,0,q.z,0,1.3,r*.8,1.3]);crowns.push([q.x,r*1.35,q.z,rand()*3,r,r*.8,r,[0x5d7433,0x6f8038,0x45632c][i%3]])
    }
    const stopShort=big&&d>length-520
    if(near<reach&&!stopShort){
     const dense=1-near/reach
     for(let k=0;k<(big?7:4);k++)if(rand()<.3+dense*.7){
      const off=-(RAIL+14+rand()*rand()*(big?780:390)),q=pose(d+rand()*8,off)
      const h=(big?12+rand()*rand()*75*dense:6+rand()*rand()*24*dense),w=9+rand()*13
      houses.push([q.x,0,q.z,q.yaw,w,h,9+rand()*13,[0xf1ead9,0xe8dcc3,0xf7f3e9,0xdfc9a5,0xe9d3bb][Math.floor(rand()*5)]])
     }
     if(rand()<dense*.25){const q=pose(d,RAIL+16+rand()*45);houses.push([q.x,0,q.z,q.yaw,12+rand()*10,4+rand()*7,10+rand()*8,0xf7f3e9])}
    }
   }
   crowd(chunk,box,steel,posts,origin);crowd(chunk,trunk,bark,trunks,origin);crowd(chunk,crown,leaf,crowns,origin);crowd(chunk,box,walls,houses,origin)
   chunk.userData.at=route[Math.min(total,from+CH/2)]
   parts.add(chunk)
  }
  const fixed=new T.Group()
  places.forEach((t,i)=>{
   if(i)sign(fixed,Math.max(20,t.d-420),RAIL-3,[t.arabic,t.name.toUpperCase()])
   if(i>0&&i<places.length-1)sign(fixed,t.d+180,RAIL-3,[places.at(-1).name.toUpperCase(),Math.round((length-t.d)/250)+' km'],6.4,true)
  })
  sign(fixed,190,RAIL-3,['الدار البيضاء','CASABLANCA',Math.round(length/250)+' km'],6.4,true)
  mosque(fixed)
  parts.add(fixed)
  const body=new T.BoxGeometry(1.8,.72,4.3);body.translate(0,.68,0)
  const cabin=new T.BoxGeometry(1.6,.6,2.2);cabin.translate(0,1.32,.2)
  traffic=[new T.InstancedMesh(body,lambert(0xffffff),34),new T.InstancedMesh(cabin,lambert(0x1c2733),34)]
  for(const m of traffic){m.frustumCulled=false;parts.add(m)}
  const paint=[0xf1f1ee,0xc8202a,0x2b3a55,0xb8bec6,0xd9a21b,0x1f6f50]
  for(let i=0;i<34;i++)traffic[0].setColorAt(i,colour.set(paint[i%6]))
  scene.add(parts)
 }
 return (p,camera)=>{
  if(!p.trip){if(parts)parts.visible=false;return}
  if(!parts)build()
  parts.visible=true
  for(const c of parts.children)if(c.userData.at)c.visible=Math.hypot(c.userData.at[0]-camera.position.x,c.userData.at[1]-camera.position.z)<2400
  p.trip.cars.forEach((c,i)=>{
   dummy.position.set(c.x||0,0,c.z||0);dummy.rotation.set(0,c.yaw||0,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
   traffic[0].setMatrixAt(i,dummy.matrix);traffic[1].setMatrixAt(i,dummy.matrix)
  })
  traffic[0].instanceMatrix.needsUpdate=traffic[1].instanceMatrix.needsUpdate=true
 }
}
