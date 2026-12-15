// Life along the Atlantic: surf rolling up the sand, parasols and bathers,
// surfers waiting for a set, gulls, and café terraces on the promenade.
import * as T from 'three'
import {paint,Batch} from './art.js'
import {data,roads,inside,onLand,pad} from './island.js'

const SEA=-3.34
// A fixed sequence, so the beach looks the same every visit.
let seed=4243
const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rand=(a,b)=>a+roll()*(b-a)
const pick=a=>a[Math.floor(roll()*a.length)]
const cloth=[0xe5432f,0x1f86d8,0xf5b301,0x12a071,0xf4f0e4,0xd94f8c,0x6c2bd9]
const skin=[0xaa6b46,0xdb976b,0x834934,0xc18559]

// Beach edges that face the water, with the direction pointing out to sea.
function shoreline(){
 const edges=[]
 for(const q of data.beaches||[])for(let j=0,k=q.length-2;j<q.length;k=j,j+=2){
  const x=q[k],z=q[k+1],u=q[j],v=q[j+1],length=Math.hypot(u-x,v-z)
  if(length<2)continue
  let nx=(v-z)/length,nz=(x-u)/length
  const mx=(x+u)/2,mz=(z+v)/2
  if(inside(q,mx+nx*3,mz+nz*3)){nx=-nx;nz=-nz}
  if(onLand(mx+nx*9,mz+nz*9))continue
  edges.push({x,z,u,v,nx,nz,length})
 }
 return edges
}

function ribbons(edges){
 const sand=new Batch(),foam=new Batch()
 let along=0
 for(const {x,z,u,v,nx,nz,length} of edges){
  const out=(px,pz,d,y)=>[px+nx*d,y,pz+nz*d]
  // Sand runs down into the sea; the surf lies just past the water line.
  sand.quad(out(x,z,0,.02),out(u,v,0,.02),out(u,v,11,SEA-.3),out(x,z,11,SEA-.3),0xcdb27f)
  const a=along,b=along+length
  foam.tri(out(x,z,9,SEA+.05),out(u,v,9,SEA+.05),out(x,z,27,SEA+.05),0xffffff,[a,0],[b,0],[a,1])
  foam.tri(out(u,v,9,SEA+.05),out(u,v,27,SEA+.05),out(x,z,27,SEA+.05),0xffffff,[b,0],[b,1],[a,1])
  along=b
 }
 return {sand,foam}
}

// People gather near the water, all along the shoreline.
function beachLife(b,edges){
 const total=edges.reduce((sum,e)=>sum+e.length,0),gap=Math.max(5,total/620)
 let along=0
 for(const e of edges){
  for(;along<e.length;along+=gap*rand(.4,1.6)){
   const t=along/e.length,d=rand(3,roll()<.75?26:60)
   const x=e.x+(e.u-e.x)*t-e.nx*d,z=e.z+(e.v-e.z)*t-e.nz*d
   const q=(data.beaches||[]).find(q=>inside(q,x,z))
   if(!q||!inside(q,x+1.5,z+1.5)||!inside(q,x-1.5,z-1.5)||pad(x,z))continue
   const colour=pick(cloth),other=pick(cloth)
   if(roll()<.55){
    // Parasol: a pole and an eight-sided cone in two colours.
    b.box(x,0,z,.09,2.25,.09,0xdedbd2)
    for(let s=0;s<8;s++){
     const a=s*Math.PI/4,c=a+Math.PI/4
     b.tri([x,2.55,z],[x+Math.cos(a)*1.45,2.02,z+Math.sin(a)*1.45],[x+Math.cos(c)*1.45,2.02,z+Math.sin(c)*1.45],s%2?colour:0xf4f0e4)
    }
   }
   const tx=x+rand(-1.6,1.6),tz=z+rand(-1.6,1.6),flesh=pick(skin)
   b.quad([tx-.55,.06,tz+1],[tx+.55,.06,tz+1],[tx+.55,.06,tz-1],[tx-.55,.06,tz-1],other)
   if(roll()<.5){
    // Stretched out on the towel.
    b.box(tx,.07,tz+.25,.34,.2,.62,colour);b.box(tx,.08,tz-.3,.24,.2,.3,flesh)
    for(const s of [-.11,.11])b.box(tx+s,.07,tz+.82,.15,.14,.55,flesh)
   }else{
    // Sitting up, looking at the sea.
    b.box(tx,.08,tz,.36,.55,.26,colour);b.box(tx,.66,tz,.26,.28,.26,flesh)
    for(const s of [-.11,.11])b.box(tx+s,.08,tz+.36,.15,.16,.5,flesh)
   }
  }
  along-=e.length
 }
}

// Terraces on the promenade, between the coast road and the sea wall.
function terraces(b,signs){
 let since=40
 for(const road of roads){
  if(!data.corniche||road.name!==data.corniche)continue
  for(const {x,z,len,yaw} of road.segs){
   const cos=Math.cos(yaw),sin=Math.sin(yaw)
   const point=(d,r)=>[x-sin*d+cos*r,z-cos*d-sin*r]
   let side=0
   for(let reach=20;reach<=260&&!side;reach+=20)for(const s of [-1,1]){
    if(!side&&!onLand(...point(len/2,s*(road.w/2+reach))))side=s
   }
   since+=len
   if(!side||len<9||since<105)continue
   const inner=road.w/2+2.45,[cx,cz]=point(len/2,side*(inner+4.6))
   if(!onLand(cx,cz)||pad(cx,cz))continue
   since=0
   // A kiosk with a striped awning and its sign facing the road.
   const colour=pick(cloth.slice(0,4))
   b.box(cx,0,cz,2.4,2.5,2.4,0xf1e8d6);b.box(cx,2.5,cz,2.9,.18,2.9,colour)
   b.box(cx,2.68,cz,2.3,.5,2.3,0xf1e8d6)
   for(let i=0;i<5;i++)b.box(cx-1.16+i*.58,2.36,cz,.3,.16,3,i%2?colour:0xfdfaf0)
   signs.push({x:cx-cos*side*1.24,z:cz+sin*side*1.24,yaw:Math.atan2(-cos*side,sin*side)})
   for(const d of [-4.2,-2.6,3,4.6]){
    const [tx,tz]=point(len/2+d,side*(inner+(Math.abs(d)>3?4.4:2.6)))
    if(!onLand(tx,tz))continue
    b.box(tx,0,tz,.08,.72,.08,0x39404a);b.box(tx,.72,tz,.8,.05,.8,0xe9e4d8)
    for(const s of [-.68,.68]){
     b.box(tx+s,0,tz,.4,.45,.4,0x8a5a36);b.box(tx+s*1.28,.45,tz,.07,.5,.4,0x8a5a36)
     if(roll()<.6){const c=pick(cloth);b.box(tx+s,.45,tz,.34,.6,.28,c);b.box(tx+s,1.05,tz,.24,.27,.24,pick(skin))}
    }
    if(Math.abs(d)>3){
     b.box(tx,.72,tz,.05,1.5,.05,0xdedbd2)
     for(let s=0;s<8;s++){
      const a=s*Math.PI/4,c=a+Math.PI/4
      b.tri([tx,2.55,tz],[tx+Math.cos(a)*1.15,2.14,tz+Math.sin(a)*1.15],[tx+Math.cos(c)*1.15,2.14,tz+Math.sin(c)*1.15],s%2?colour:0xf4f0e4)
     }
    }
   }
  }
 }
}

export function corniche(scene){
 const edges=shoreline(),solid=new Batch(),signs=[]
 const vertex=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const {sand,foam}=ribbons(edges)
 beachLife(solid,edges);terraces(solid,signs)
 for(const batch of [sand,solid])if(batch.count)scene.add(batch.mesh(vertex))
 const u={time:{value:0},night:{value:0}}
 if(foam.count){
  const surf=foam.mesh(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time,night;varying vec2 at;
   void main(){
    float wave=at.y*11.+time*1.7+sin(at.x*.09)*1.3+sin(at.x*.31)*.45;
    float crest=smoothstep(.72,.98,sin(wave))*(1.-at.y);
    float lace=.65+.35*sin(at.x*1.9+sin(at.y*23.+time))*sin(at.x*.73-time*.6);
    float wash=(1.-smoothstep(0.,.16+.07*sin(time*1.1+at.x*.05),at.y))*.8;
    gl_FragColor=vec4(mix(vec3(.97,.98,.96),vec3(.3,.37,.52),night),max(crest*lace,wash*lace));
   }`}))
  surf.renderOrder=93;scene.add(surf)
 }
 if(signs.length){
  const map=paint(512,128,c=>{
   c.fillStyle='#16324a';c.fillRect(0,0,512,128)
   c.fillStyle='#ffe9b8';c.textAlign='center';c.font='bold 70px Arial';c.fillText('CAFÉ  •  مقهى',256,88,480)
  })
  const board=new T.PlaneGeometry(2.1,.52),face=new T.MeshBasicMaterial({map})
  for(const s of signs){
   const m=new T.Mesh(board,face);m.position.set(s.x,2.93,s.z);m.rotation.y=s.yaw;scene.add(m)
  }
 }
 // Surfers ride in towards the sand and paddle back out.
 const surfers=[]
 const wide=edges.filter(e=>e.length>14)
 const hull=new T.SphereGeometry(1,10,6).scale(.34,.06,1.15),limb=new T.BoxGeometry(1,1,1)
 const suit=new T.MeshLambertMaterial({color:0x14181f}),face=new T.MeshLambertMaterial({color:0xb97c55})
 for(let i=0;i<Math.min(16,wide.length);i++){
  const e=wide[Math.floor((i+.5)*wide.length/Math.min(16,wide.length))]
  const s=new T.Group()
  s.add(new T.Mesh(hull,new T.MeshLambertMaterial({color:pick(cloth)})))
  for(const [mat,x,y,z,w,h,d] of [[suit,0,.3,0,.34,.5,.22],[face,0,.72,0,.22,.24,.22],[suit,-.11,.14,.3,.14,.14,.5],[suit,.11,.14,.3,.14,.14,.5]]){
   const m=new T.Mesh(limb,mat);m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m)
  }
  s.userData={e,phase:roll()*40,out:rand(30,62)}
  s.rotation.y=Math.atan2(e.nx,e.nz)
  scene.add(s);surfers.push(s)
 }
 // Gulls circling over the surf.
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,-.16,0,0,.16,-.95,.34,.06, 0,0,.16,0,0,-.16,.95,.34,.06],3))
 wing.computeVertexNormals()
 const flock=new T.InstancedMesh(wing,new T.MeshLambertMaterial({color:0xf5f4ef,side:T.DoubleSide,emissive:0x333333}),edges.length?26:0)
 flock.frustumCulled=false;scene.add(flock)
 const homes=Array.from({length:flock.count},(_,i)=>{
  const e=edges[Math.floor(i/flock.count*edges.length)]
  return {x:e.x+e.nx*rand(6,30),z:e.z+e.nz*rand(6,30),y:rand(6,19),r:rand(6,24),speed:rand(.22,.5)*(i%2?1:-1),phase:roll()*6.28}
 })
 const pose=new T.Object3D()
 return (t,night,storm)=>{
  u.time.value=t;u.night.value=night>.5?.8:0
  for(const s of surfers){
   const {e,phase,out}=s.userData,cycle=((t+phase)%34)/34
   // A slow paddle out, then a quick ride back on a wave.
   const d=cycle<.72?11+(out-11)*cycle/.72:out-(out-11)*(cycle-.72)/.28
   const riding=cycle>=.72
   s.position.set((e.x+e.u)/2+e.nx*d,SEA+.1+Math.sin(t*1.7+phase)*.14+(riding?.2:0),(e.z+e.v)/2+e.nz*d)
   s.rotation.y=Math.atan2(e.nx,e.nz)+(riding?0:Math.PI)
   s.visible=night<.5
  }
  flock.visible=night<.5&&!storm
  if(!flock.visible)return
  homes.forEach((h,i)=>{
   const a=h.phase+t*h.speed
   pose.position.set(h.x+Math.cos(a)*h.r,h.y+Math.sin(a*2.3)*1.2,h.z+Math.sin(a)*h.r)
   pose.rotation.y=-a+(h.speed>0?0:Math.PI)
   pose.scale.set(1,.3+Math.sin(t*7+i)*(Math.sin(t*.7+i)>0?1:.1),1)
   pose.updateMatrix();flock.setMatrixAt(i,pose.matrix)
  })
  flock.instanceMatrix.needsUpdate=true
 }
}
