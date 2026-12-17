import {infill,outskirts} from './streetscape.js'
import {planting} from './planting.js'
import * as T from 'three'
import {data,pad,lands,roads,rand,pick,reseed,obstacle,nearest,nearby,inside} from './island.js'
import {Batch,paint,glow} from './art.js'
import {facade,storefront,entrances,streetSurface,roadRepeat,paving,masonry} from './textures.js'
import {monuments,reserved,covers} from './monuments.js'
import {ramparts} from './ramparts.js'
import {riverside} from './riverside.js'
import {facadeDetail} from './facades.js'
import {columns,wallRepeat,fitsFrontage,frontage,pavilion} from './architecture.js'
import {landmarks} from './landmarks.js'
// Detail sectors: their size, when they load and when they are dropped, in metres.
const SECTOR=450,SKYLINE=600,NOW=330,LOAD=600,DROP=900
// Storey heights: about 3 m floor to floor, with a taller ground floor.
const STOREY=3.05,BASE=.85
// The same integer hash as the wall shader, so the pavement glows only in
// front of the shops that are open.
const mix32=x=>{x>>>=0;x^=x>>>16;x=Math.imul(x,0x7feb352d)>>>0;x^=x>>>15;x=Math.imul(x,0x846ca68b)>>>0;x^=x>>>16;return x>>>0}
const shopOpen=(cell,id)=>(mix32(cell+id*4099)&65535)/65535<.62
// Walls darken towards the street, where less sky reaches them, and carry
// broad weathering patches so neighbouring blocks never look identical.
// Lit windows: each window is on or off, warm, neutral or blue (a TV),
// by a hash of its column, its floor and its building, which the walls
// carry in their texture coordinates as whole-number offsets.
const HASH='uint mix32(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}\nfloat rnd(uint x){return float(mix32(x)&65535u)/65535.;}\n'
function weathered(mat,lights){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vWall;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWall=position;')
  shader.fragmentShader='varying vec3 vWall;\n'+HASH+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float ao=mix(.7,1.,smoothstep(0.,11.,vWall.y))*mix(.88,1.,smoothstep(0.,1.1,vWall.y));
    ao*=1.-.07*smoothstep(.25,1.,sin(vWall.x*.13+vWall.y*.07+1.7)*sin(vWall.z*.11-vWall.y*.05));
    diffuseColor.rgb*=ao;`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(lights||''))
 }
 mat.customProgramCacheKey=()=>'wall'+(lights||'')
}
const windowLights=n=>`{
  vec2 cell=floor(vEmissiveMapUv*vec2(${n}.,4.));
  uint building=uint(floor(vEmissiveMapUv.y/8.)),id=mix32(uint(cell.x)+uint(cell.y)*4099u);
  float busy=.2+.5*rnd(building*31u+7u);
  float tone=rnd(id^0x5bd1e995u);
  vec3 tint=tone<.14?vec3(.55,.72,1.05):tone<.36?vec3(1.,.93,.8):vec3(1.,.74,.44);
  // Roller shutters pulled down over some windows, day and night, in a
  // colour of the building's own: the night texture marks where the glass is.
  float shut=step(rnd(id^0x2545f491u),.1+.25*rnd(building*17u+3u))*smoothstep(.06,.2,dot(emissiveColor.rgb,vec3(.333)));
  float pick=rnd(building*5u+11u);
  vec3 slats=(pick<.4?vec3(.93,.9,.84):pick<.65?vec3(.8,.72,.6):pick<.85?vec3(.55,.42,.32):vec3(.36,.5,.44))*mix(.93,.86+.14*step(.45,fract(vEmissiveMapUv.y*72.)),1.-smoothstep(.25,.6,fwidth(vEmissiveMapUv.y*72.)));
  diffuseColor.rgb=mix(diffuseColor.rgb,slats*vColor.rgb,shut);
  totalEmissiveRadiance*=step(rnd(id),busy)*tint*(.5+.75*rnd(id*3u+1u))*(1.-shut);
 }`
const shopLights=`{
  uint id=mix32(uint(floor(vEmissiveMapUv.x*8.))+uint(floor(vEmissiveMapUv.y*.5))*4099u);
  totalEmissiveRadiance*=float(float(id&65535u)/65535.<.62)*(.75+.5*rnd(id^77u));
 }`
export function world(scene){
 const mats=[],groups=new Map(),skyline=new Map(),chunks=[],sectors=new Map()
 // Geometry is written to the map of batches being filled, in cells of a size.
 let target=groups,cellSize=0
 const surface=(map=null,extra={})=>mats.push(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,...extra}))-1
 const solid=surface(), detail=surface(),leaves=surface(),stone=surface(masonry()),shops=surface(storefront())
 const {crown,frond}=planting(surface)
 const close=m=>m===leaves||m===detail||m===crown||m===frond
 const windows=columns.map((_,i)=>surface(facade(i),{emissiveMap:facade(i,true),emissive:0xffffff,emissiveIntensity:0}))
 windows.forEach((m,i)=>weathered(mats[m],windowLights(columns[i])))
 const doors=surface(entrances())
 weathered(mats[doors]);weathered(mats[shops],shopLights)
 // The old town by the river mouth.
 const medina=(x,z)=>x>-1200&&x<1847&&z<-480||x>-730&&x<160&&z< -215
 const pools=mats.push(new T.MeshBasicMaterial({map:glow,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))-1
 mats[shops].emissiveMap=mats[shops].map;mats[shops].emissive.set(0xffd49a)
 const lighting=night=>{
  for(const i of windows)mats[i].emissiveIntensity=night*1.15
  mats[shops].emissiveIntensity=night*.72
  mats[pools].visible=night>0;mats[pools].opacity=night*.71
 }
 lighting(0)
 const asphalt=[0,1,2].map(i=>surface(streetSurface(i)))
 // Rain turns the streets dark and glossy, with puddles that catch the sky.
 const wet={value:0},wetSky={value:new T.Vector3(.6,.64,.69)}
 for(const i of asphalt)mats[i].onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{wet,wetSky})
  shader.vertexShader='varying vec3 wetAt;\n'+shader.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nwetAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  shader.fragmentShader='uniform float wet;uniform vec3 wetSky;varying vec3 wetAt;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
   if(wet>0.){
    float glance=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    float pool=smoothstep(.34,.62,sin(wetAt.x*.23+sin(wetAt.z*.19)*2.)*sin(wetAt.z*.29+sin(wetAt.x*.13)*2.));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*(.58-.14*pool)+wetSky*(.04+.55*glance+pool*(.12+.3*glance)),wet);
   }
   #include <fog_fragment>`)
 }
 const flat=surface(),walk=surface(paving())
 // The Mohammed VI Tower shows through the haze from all over the city.
 const tall=surface()
 mats[tall].onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
   'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*.06));')
 }
 const details=facadeDetail(scene)
 // Soft shadow where a wall meets the pavement.
 const foot=mats.push(new T.MeshBasicMaterial({color:0x000000,vertexColors:true,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-2,alphaMap:paint(4,64,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,'#000')
   c.fillStyle=g;c.fillRect(0,0,w,h)
  })}))-1
 function get(x,z,m=solid){
  const size=cellSize||(close(m)?255:450)
  const key=Math.floor(x/size)*1e6+Math.floor(z/size)*100+m
  if(!target.has(key))target.set(key,{m,b:new Batch()})
  return target.get(key).b
 }
 function box(x,y,z,w,h,d,col,m=solid){get(x,z,m).box(x,y,z,w,h,d,col)}
 function tile(q,y,color,m=flat){
  const b=get(q[0],q[1],m),pts=[]
  for(let i=0;i<q.length;i+=2)pts.push(new T.Vector2(q[i],q[i+1]))
  const corners=pts.map(v=>[v.x,y,v.y])
  for(let [a,k,c] of T.ShapeUtils.triangulateShape(pts,[]))b.tri(corners[a],corners[c],corners[k],color)
 }
 function edge(q,func){
   for(let i=0,j=q.length-2;i<q.length;j=i,i+=2)func(q[j],q[j+1],q[i],q[i+1])
 }
 for(const q of lands){
  tile(q,0,0xa29d87)
  edge(q,(x,z,u,v)=>get(x,z,stone).quad([x,-5,z],[u,-5,v],[u,0,v],[x,0,z],0xbfa991,Math.hypot(u-x,v-z)/9,1))
 }
 // The surrounding blocks are scenery only. Keep the detailed street
 // network, collision queries and traffic inside the playable district.
 for(const q of data.fringe){
  for(let j=2;j<q.length;j+=2){
   const x=q[j-2],z=q[j-1],dx=q[j]-x,dz=q[j+1]-z,len=Math.hypot(dx,dz)
   if(len<1)continue
   const point=(d,r)=>[x+(d*dx-r*dz)/len,.044,z+(d*dz+r*dx)/len]
   get(x,z,flat).quad(point(0,-4),point(0,4),point(len,4),point(len,-4),0x716e69)

  }
 }
 for(const q of data.parks)tile(q,.016,pick([0x6f8a4c,0x63804e,0x7a8c56]))
 // Atlantic beaches along the Corniche: dry sand above a darker wet band.
 for(const q of data.beaches||[])tile(q,.02,pick([0xe4cf9f,0xdfc897,0xe8d6aa]))
 for(const road of roads){
  const {w,poly:q,bridge}=road
  const mat=asphalt[w>13?2:w>=8?1:0]
  const color=pick([0xf7f6f4,0xe9e8e5,0xffffff,0xf5f2ed,0xf6f8fc])
  const path=bridge?0xc6c9ce:pick([0xf5ebdf,0xffffff,0xeee6d6])
  const height=.046+rand(0,.003),y=.064+w*.0012+rand(.0001,.0027)
  let prev,dist=rand(0,roadRepeat)
  for(let i=0;i<q.length;i+=2){
   let x=q[i],z=q[i+1],a=Math.max(0,i-2),c=Math.min(q.length-2,i+2)
   let yaw=Math.atan2(q[a]-q[c],q[a+1]-q[c+1]),cos=Math.cos(yaw),sin=Math.sin(yaw)
   const row=(d,h)=>[x+d*cos,h,z-d*sin]
   const next=[row(-w/2-2.45,height),row(-w/2,y),row(w/2,y),row(w/2+2.45,height)]
   if(prev){
    const dx=x-q[a],dz=z-q[a+1],len=Math.hypot(dx,dz)
    const level=(p,h)=>[p[0],h,p[2]]
    // Keep both sides below crossing roads. The first UV column always
    // meets the kerb and the joints continue around bends.
    const pavement=get(x,z,walk)
    for(const s of [0,3]){
      const inner=s===0?1:2
      pavement.quad(level(prev[inner],height),prev[s],next[s],level(next[inner],height),path,1,len/2.45,dist/2.45%1)
    }
    get(x,z,mat).quad(prev[1],prev[2],next[2],next[1],color,1,len/roadRepeat,dist/roadRepeat%1)
    if(bridge)for(let s of [0,3]){
      const b=get(x,z,flat)
      b.quad(level(prev[s],-.76),level(next[s],-.76),level(next[s],.24),level(prev[s],.24),0xbebcb2)
      for(let h of [.54,.86])b.quad(level(prev[s],h),level(next[s],h),level(next[s],h+.068),level(prev[s],h+.068),0x56636a)
      for(let j=0;j<len;j+=5)box(prev[s][0]+dx*j/len,.14,prev[s][2]+dz*j/len,.09,.82,.1,0x41464b)
    }
    dist+=len
   }
   prev=next
  }
 }
 // Every block stands from the start: its walls, roof and collision. The
 // street-level detail is added later, sector by sector, around the camera.
 function sector(x,z){
  const i=Math.floor(x/SECTOR),j=Math.floor(z/SECTOR),key=i+':'+j
  if(!sectors.has(key))sectors.set(key,{x:(i+.5)*SECTOR,z:(j+.5)*SECTOR,blocks:[],trees:[],streets:[],meshes:null})
  return sectors.get(key)
 }
 function raise([floors,q,kind=0],index){
  if(covers(q))return
  reseed(index*7919+101)
  let winding=0
  edge(q,(a,b,c,d)=>winding+=a*d-b*c)
  if(winding>0)q=Array.from({length:q.length},(_,i)=>q[q.length-2-(i&~1)+(i&1)])
  const x=q[0],z=q[1],h=floors*STOREY+BASE
  obstacle(q,h)
  const bound=nearby(x,z).at(-1)
  // OSM building types: 1 mosque, 2 school, 3 shops, 4 house, 0 flats.
  const mosque=kind===1,school=kind===2
  const old=medina(x,z)&&!mosque&&!school&&rand()<.78
  // Bias neighbourhoods towards different silhouettes without assigning
  // the same frontage to every block along a street.
  const agdal=x> -2600&&x<0&&z>1700,centre=Math.abs(x)<1700&&z<1700
  const style=old?5:mosque?1:school?2:floors<3?pick([1,2,3,5]):
   agdal?pick([4,4,3,0,4,1]):centre?pick([0,0,1,3,0,4]):pick([0,1,2,3,4,4])
  const mat=windows[style]
  // Rabat palette: mostly white and cream, with ochre, sand and rose walls.
  const tint=old?pick([0xffffff,0xfdfaf3,0xf6efe0]):mosque?0xfbf7ee:school?pick([0xe9c9a1,0xf0d7b0,0xe8c39a]):rand()<(kind===4?.75:.62)?pick([0xffffff,0xfbeedc,0xf7eed9,0xf8efe5,0xfffbf3]):
    pick([0xf0d7b0,0xe9c9a1,0xf2dccb,0xe8d2c4,0xdfe3dc,0xf3e2bd])
  const roof=old?pick([0xfff9ea,0xefe4cc,0xe6daca]):pick([0xd8d3c8,0xe4e0d6,0xcfc8ba,0xc9bfae,0xdcd5c9,0xcf997a])
  const store=kind===3||!mosque&&!school&&floors>2&&rand()<(kind===4?.24:old?.32:.65)
  const entry=!store&&!mosque&&floors>1
  const start=store?3.65:entry?3.35:0
  // Many medina walls are painted blue at street level.
  const lower=old&&rand()<.73?pick([0x71abd9,0x91c8f3,0x729fd4]):tint
  // Whole-number texture offsets: invisible by day, they tell the shader
  // which building (and which shop) a lit window belongs to.
  const lightsAt=8*(index%61)+1,shopAt=2*(index%997),shopsAt=[]
  const band=mosque?0x1f6f4a:school?0x905239:old?pick([0x20588e,0x236457]):pick([0x236457,0x2f526a,0x905239,0xb5862f,0x3c6e8f])
  edge(q,(a,b,c,d)=>{
   const width=Math.hypot(a-c,b-d)
   if(width<.2)return
   const dx=(c-a)/width,dz=(d-b)/width
   const midX=a+width*.5*dx-.65*dz,midZ=b+width*.5*dz+.65*dx
   if(width>=3&&nearest(midX,midZ,false,true).dist<17)details.add({a,b,c,d,h,start,floors,style,old,trim:mosque||school?band:0})
   const offset=Math.floor(rand(0,8))/8
   if(store||entry){
    const f=get(x,z,store?shops:doors),r=offset+Math.max(1,Math.round(width/5.4))/8,paint=store?tint:lower,v=store?shopAt:0
    f.tri([a,0,b],[c,0,d],[a,start,b],paint,[offset,v],[r,v],[offset,v+1])
    f.tri([c,0,d],[c,start,d],[a,start,b],paint,[r,v],[r,v+1],[offset,v+1])
    if(store)shopsAt.push(offset,r)
   }
   get(x,z,mat).quad([a,start,b],[c,start,d],[c,h,d],[a,h,b],tint,wallRepeat(width),(floors-(start?1:0))/4,lightsAt)
   get(x,z).quad([a,h,b],[c,h,d],[c,h+.57,d],[a,h+.57,b],0xf7eddd)
  })
  tile(q,h,roof,solid)
  const cx=(bound.l+bound.r)/2,cz=(bound.k+bound.f)/2,span=Math.min(bound.r-bound.l,bound.f-bound.k)
  // Tall blocks get a set-back penthouse storey, which breaks up the skyline.
  let top=null
  if(!mosque&&floors>=5&&rand()<.6){
   let mx=0,mz=0
   for(let i=0;i<q.length;i+=2){mx+=q[i];mz+=q[i+1]}
   mx/=q.length/2;mz/=q.length/2
   const inset=q.map((v,i)=>i%2?mz+(v-mz)*.62:mx+(v-mx)*.62)
   let fits=true
   for(let i=0;i<inset.length;i+=2)fits&&=inside(q,inset[i]*.98+mx*.02,inset[i+1]*.98+mz*.02)
   if(fits)top=inset
  }
  if(top){
   const ph=h+STOREY
   edge(top,(a,b,c,d)=>{
    const width=Math.hypot(a-c,b-d)
    if(width<.2)return
    get(x,z,mat).quad([a,h,b],[c,h,d],[c,ph,d],[a,ph,b],tint,wallRepeat(width),1/4,lightsAt+5)
    get(x,z).quad([a,ph,b],[c,ph,d],[c,ph+.4,d],[a,ph+.4,b],0xf7eddd)
   })
   tile(top,ph,roof,solid);obstacle(top,ph+.4)
  }else if(span>6&&inside(q,cx,cz)&&(mosque||(style===1||style===2||old)&&index%3===0)){
   const cap=pavilion(get(x,z),q,h,cx,cz,span,inside,mosque)
   if(cap){top=cap.poly;obstacle(top,cap.h)}
  }
  if(mosque){
   // Moroccan minaret: a square shaft with a green tile band, a lantern
   // and a gilded finial, at the corner of the prayer hall.
   const mx=q[0]+(cx-q[0])*Math.min(1,4/Math.max(1,Math.hypot(cx-q[0],cz-q[1]))),mz=q[1]+(cz-q[1])*Math.min(1,4/Math.max(1,Math.hypot(cx-q[0],cz-q[1])))
   const top=h+Math.max(14,h*1.6)
   box(mx,0,mz,4.2,top,4.2,0xfbf6ea)
   box(mx,top-4.2,mz,4.5,1.5,4.5,0x1f7a52)
   box(mx,top-2.4,mz,4.6,.5,4.6,0xf1e6cf)
   box(mx,top,mz,2.3,3.1,2.3,0xfbf6ea)
   box(mx,top+3.1,mz,2.6,.45,2.6,0x1f7a52)
   box(mx,top+3.55,mz,.18,2.1,.18,0xd8b24a)
   box(mx,top+4.7,mz,.55,.55,.55,0xe8c25a)
   for(const k of [-1,1])box(mx+k*2.12,top-9,mz,.06,3.2,1.1,0x2a5a4a)
   obstacle([mx-2.2,mz-2.2,mx+2.2,mz-2.2,mx+2.2,mz+2.2,mx-2.2,mz+2.2],top+5)
  }else if(!top&&rand()<.74&&inside(q,cx,cz))box(cx,h,cz,3.7,rand(.65,2.55),3,0xcbbeaa)
  sector(x,z).blocks.push({q,kind,style,floors,h,old,store,start,band,top,cx,cz,span,wide:bound.r-bound.l,deep:bound.f-bound.k,seed:index*104729+7,shopAt,shopsAt})
 }
 function dress(block){
  const {q,kind,style,floors,h,old,store,start,band,top,cx,cz,span,wide,deep,seed,shopAt,shopsAt}=block
  reseed(seed)
  const mosque=kind===1,x=q[0],z=q[1],fh=(h-start)/Math.max(1,floors-(start?1:0))
  let wall=0
  edge(q,(a,b,c,d)=>{
     const width=Math.hypot(a-c,b-d)
     if(width<.2)return
     const [from,to]=store?shopsAt.slice(wall*2,wall*2+2):[0,0]
     wall++
     // Shade and relief around the ground floor and shop canopies.
     const dx=(c-a)/width,dz=(d-b)/width
     const pt=(s,v,y)=>[a+s*dx-v*dz,y,b+s*dz+v*dx]
     const mid=pt(width*.5,.65,0)
     const reach=nearest(mid[0],mid[2],false,true).dist
     if(store&&(reach<32||reach===Infinity)){
      // Warm light spilling onto the pavement from each open shop.
      const glowAt=get(a,b,pools)
      for(let k=Math.ceil(from*8-.001);k+1<=to*8+.001;k++){
       if(!shopOpen(k,shopAt/2))continue
       const s0=(k/8-from)/(to-from)*width,s1=((k+1)/8-from)/(to-from)*width
       // Half of the round glow: brightest on the shopfront, fading outwards
       // and to the sides. A smaller copy on top makes the near pavement warmer.
       for(const [grow,out] of [[1.6,6.5],[-.3,3]]){
        const A=pt(s0-grow,0,.125),B=pt(s1+grow,0,.125),C=pt(s1+grow,out,.125),D=pt(s0-grow,out,.125)
        glowAt.tri(A,B,D,0xffb36b,[0,.5],[1,.5],[0,1]);glowAt.tri(B,C,D,0xffb36b,[1,.5],[1,1],[0,1])
       }
      }
     }
     const streetFront=fitsFrontage(width)&&reach<17
     if(streetFront)frontage(get(a,b,detail),pt,width,block)
     if(store&&width>5&&width<61&&reach<13&&!(streetFront&&(style===1||style===2||old))){
      const rail=get(a,b,detail)
      const color=pick([0x203e3d,0xac4731,0x282f3e,0x245568,0xa67543])
      const bay=width/((to-from)*8)
      for(let p=.13;p<width;p+=bay){
       const end=p+bay-.26
       rail.quad(pt(p,0,2.55),pt(end,0,2.55),pt(end,.96,2.26),pt(p,.96,2.26),color)
       rail.quad(pt(p,.96,2.26),pt(end,.96,2.26),pt(end,.96,2.08),pt(p,.96,2.08),color)
       rail.quad(pt(p,.96,2.14),pt(end,.96,2.14),pt(end,.96,2.11),pt(p,.96,2.11),0xf4dcac)
       if(seed%3===1)for(let k=0;k<12;k+=2){
        const l=p+(end-p)*k/12,r=l+(end-p)/12
        rail.quad(pt(l,0,2.565),pt(r,0,2.565),pt(r,.965,2.275),pt(l,.965,2.275),0xffedce)
       }
      }
      if(style!==4)for(let y=start+.07;y<h-1;y+=2*fh){
       rail.quad(pt(.02,0,y),pt(width-.02,0,y),pt(width-.02,.54,y),pt(.02,.54,y),0xd1bfab)
       rail.quad(pt(.02,.54,y),pt(width-.02,.54,y),pt(width-.02,.54,y+.18),pt(.02,.54,y+.18),0xf7e7d8)
      }
     }
     if(width>=3&&reach<17)get(a,b,foot).quad(pt(0,1.7,.052),pt(width,1.7,.052),pt(width,0,.052),pt(0,0,.052),0xffffff)
     // Stone plinth under plain ground floors and a painted band under the parapet.
     const base=get(a,b)
     if(!start)base.quad(pt(0,.06,0),pt(width,.06,0),pt(width,.06,.95),pt(0,.06,.95),0xb9a68c)
     base.quad(pt(0,.05,h-.62),pt(width,.05,h-.62),pt(width,.05,h-.4),pt(0,.05,h-.4),band)
     // Roof terrace parapet: inner face and cap, so roofs read from the air.
     base.quad(pt(width,-.28,h),pt(0,-.28,h),pt(0,-.28,h+.57),pt(width,-.28,h+.57),0xd9cfbf)
     base.quad(pt(0,0,h+.57),pt(width,0,h+.57),pt(width,-.28,h+.57),pt(0,-.28,h+.57),0xfdf6ea)
     // Deep street-facing stair bays with coloured glazing and a
     // projecting roof. Different buildings alternate fins and sun screens.
     if(style===3&&floors>=3&&width>10&&width<44&&reach<16&&seed%3!==0){
      const shell=get(a,b,detail),mid=width*(seed%2?.31:.67)
      const face=(u,v,out,y,t,col)=>shell.quad(pt(u,out,y),pt(v,out,y),pt(v,out,t),pt(u,out,t),col)
      const sky=seed%5<2?0x38626b:0x314b5d
      const low=Math.max(start,3.5),high=h+1.3
      face(mid-1.42,mid+1.42,1.12,low,high,sky)
      for(const side of [-1,1]){
       const u=mid+side*1.42
       shell.quad(pt(u,0,low),pt(u,1.3,low),pt(u,1.3,high),pt(u,0,high),0xd5bc9c)
       face(u-.12,u+.12,1.3,low,high,0xf9eedb)
      }
      for(let y=low;y<h;y+=fh)face(mid-1.42,mid+1.42,1.15,y,y+.21,band)
      if(seed%2){
       for(let u=mid-1;u<=mid+1;u+=.5)face(u-.05,u+.05,1.22,low,high,0xdfb67b)
      }else{
       for(let y=low+.4;y<high;y+=.53)face(mid-1.42,mid+1.42,1.23,y,y+.12,0xe2d4bb)
      }
      shell.quad(pt(mid-1.6,0,high),pt(mid+1.6,0,high),pt(mid+1.6,1.55,high),pt(mid-1.6,1.55,high),0xf9edd7)
      face(mid-1.6,mid+1.6,1.55,high-.3,high,band)
     }
     // Air conditioners bolted to street-facing walls.
     if(!old&&!mosque&&width>5&&reach<13){
      const unit=get(a,b,detail)
      for(let y=start+.45;y<h-2;y+=fh)for(let u=rand(.6,4);u<width-1.6;u+=rand(4,13)){
       if(rand()<.6)continue
       unit.quad(pt(u,.34,y),pt(u+.95,.34,y),pt(u+.95,.34,y+.62),pt(u,.34,y+.62),0xe9e9e3)
       unit.quad(pt(u,.34,y+.62),pt(u+.95,.34,y+.62),pt(u+.95,0,y+.62),pt(u,0,y+.62),0xf8f8f4)
       unit.quad(pt(u,0,y),pt(u+.95,0,y),pt(u+.95,.34,y),pt(u,.34,y),0x8d9094)
       unit.quad(pt(u+.1,.35,y+.1),pt(u+.55,.35,y+.1),pt(u+.55,.35,y+.52),pt(u+.1,.35,y+.52),0x6c7378)
      }
     }
  })
  // Rooftop clutter seen from the air: water tanks, dishes and washing.
   if(span>8)for(let i=0,n=Math.floor(rand(0,3.2));i<n;i++){
    const tx=cx+rand(-.3,.3)*wide,tz=cz+rand(-.3,.3)*deep
    if(!inside(q,tx,tz)||top&&inside(top,tx,tz))continue
    if(rand()<.6){
     box(tx,h,tz,.12,.9,.12,0x6d6d6d);box(tx,h+.9,tz,1.3,1.05,1.3,pick([0xf1f1ec,0x2f6f9e,0xe7e2d2]))
    }else{
     box(tx,h,tz,.1,.75,.1,0x777777)
     // A satellite dish tipped towards the sky.
     const dish=get(tx,tz,detail)
     for(let n=0;n<8;n++){
      const rim=a=>[tx+Math.cos(a)*.62,h+1.05+Math.sin(a)*.5,tz+Math.sin(a)*.34]
      dish.tri([tx,h+1.05,tz-.12],rim(n*Math.PI/4),rim((n+1)*Math.PI/4),n%2?0xf2f2ee:0xe4e4df)
     }
    }
   }
   // Washing lines on the roof terraces.
   if(!mosque&&!top&&floors<=5&&span>7&&rand()<.3&&inside(q,cx-3,cz)&&inside(q,cx+3,cz)){
    const line=get(cx,cz,detail)
    for(const s of [-3,3])line.box(cx+s,h,cz+1.6,.09,1.9,.09,0x6b6f73)
    line.box(cx,h+1.85,cz+1.6,6,.03,.03,0x55585c)
    for(let u=-2.7;u<2.3;u+=rand(.8,1.5)){
     const drop=rand(.6,1.3),color=pick([0xf4f4f0,0x3f6fae,0xc0453a,0xe0b04a,0x4c8a6c,0x8a5fa0])
     line.quad([cx+u,h+1.85-drop,cz+1.6],[cx+u+.65,h+1.85-drop,cz+1.6],[cx+u+.65,h+1.85,cz+1.6],[cx+u,h+1.85,cz+1.6],color)
    }
   }
 }

 function palm(x,z,h=13){
  let y=0,lean=rand(-1.6,1.6),b=get(x,z,leaves)
  const pt=(a,i,r)=>[x+lean*i*i+r*Math.cos(a),y+h*i,z+Math.sin(a)*r]
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
   let a=i*1.25664,k=a+1.25664,u=j/3,v=(j+1)/3
   b.quad(pt(k,u,.33-u*.17),pt(a,u,.33-u*.17),pt(a,v,.33-v*.17),pt(k,v,.33-v*.17),j==0?0x694348:0x905849)
  }
  const phase=rand(0,6.28),fan=get(x,z,frond)
  for(let i=0;i<11;i++){
   const a=i*2.4+phase,dx=Math.cos(a),dz=Math.sin(a),r=h*rand(.28,.45),arch=i/11*4.8-3.3
   const leaf=(t,s)=>[x+lean+dx*t*r-dz*s,h+Math.sin(t*2.83)*1.26+t*arch,z+dz*t*r+dx*s]
   const col=pick([0xb5b399,0xe6e5bc,0xf1f4df,0xd3d4ae]),w=rand(.68,1.06)
   for(let j=0;j<3;j++){
    let t=j/3,u=(j+1)/3
    fan.quad(leaf(t,-w),leaf(t,w),leaf(u,w),leaf(u,-w),col,1,1/3,t)
   }
  }
 }
 function tree(x,z,h){
  const b=get(x,z,leaves),clusters=get(x,z,crown)
  b.box(x,0,z,.32,h*.65,.32,0x695949)
  for(let i=0;i<5;i++){
   const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a)
   const u=x+h*.16*dx,v=z+h*.16*dz
   const y=h*rand(.62,.87),w=h*rand(.26,.43)
   const branch=[u,y,v]
   b.tri([x-.18,h*.32,z],[x+.18,h*.32,z],branch,0x614737)
   b.tri([x,h*.32,z-.18],[x,h*.32,z+.18],branch,0x664c34)
   for(let r=0;r<2;r++){
    const pt=(s,t)=>[u+Math.cos(a+r*1.57)*w*s,y+w*t,v+Math.sin(a+r*1.57)*w*s+t*.5]
    clusters.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),0xffffe8)
   }
  }
 }
 let downtown=0,outer=0
 data.buildings.length&&(()=>{
  target=skyline;cellSize=SKYLINE
  data.buildings.forEach(raise)
  downtown=infill(raise)
  // Reuse the skyline batches and existing lit window atlas. Each outer
  // house still takes just four wall quads and a roof.
  const colours=[0xf6dfc8,0xffffff,0xf5e7db,0xf3c9a4,0xeee8de]
  outer=outskirts((q,floors,seed)=>{
   const x=q[0],z=q[1],h=floors*STOREY+BASE
   const wall=get(x,z,windows[3]),tint=colours[seed%colours.length]
   edge(q,(a,b,c,d)=>wall.quad([a,0,b],[c,0,d],[c,h,d],[a,h,b],tint,wallRepeat(Math.hypot(c-a,d-b)),floors/4,8*(seed%61)+1))
   const corner=i=>[q[i],h,q[i+1]]
   get(x,z,solid).quad(corner(0),corner(2),corner(4),corner(6),0xd8cdbc)
  })
  target=groups;cellSize=0
 })()
 data.trees.forEach(([x,z,k],i)=>{if(!pad(x,z)&&!reserved(x,z))sector(x,z).trees.push([x,z,k,i])})
 for(const road of roads)for(const seg of road.segs)sector(seg.x+seg.dx/2,seg.z+seg.dz/2).streets.push([road,seg])
 const street=landmarks({get,box,tile,palm,pools,surface,stone,solid,detail,flat,road:asphalt[0]})
 monuments({get,box,tile,surface,solid,detail,flat,pools,palm,tree,tall})
 ramparts({get,box,solid})
 const river=riverside({get,box,surface,solid,detail,flat,pools,palm},scene)
 function finish(batches,list){
  for(const {m,b} of batches.values()){
   if(!b.count)continue
   const mesh=b.mesh(mats[m])
   b.pos=b.rgb=b.uv=null
   mesh.castShadow=m!==pools&&m!==flat&&m!==walk&&m!==foot&&!asphalt.includes(m)
   if(m===foot)mesh.renderOrder=1
   mesh.receiveShadow=m!==leaves&&m!==crown&&m!==frond
   mesh.userData.range=close(m)?355:0
   mesh.userData.far=m===tall?6000:0
   mesh.geometry.computeBoundingSphere()
   scene.add(mesh);list.push(mesh)
  }
  batches.clear()
 }
 finish(groups,chunks);finish(skyline,chunks)
 // One sector's detail, in small steps so driving never hitches.
 function* furnish(s,batches){
  for(const block of s.blocks){dress(block);yield}
  for(const [road,seg] of s.streets){reseed(Math.round(seg.x*31+seg.z*17));street(road,seg);yield}
  for(const [x,z,k,i] of s.trees){
   reseed(i*2654435761+3)
   if(k)palm(x,z,rand(9,14))
   else tree(x,z,rand(6,10))
   yield
  }
 }
 let job=null
 function work(limit){
  const until=performance.now()+limit
  target=job.batches
  let done=false
  do done=job.steps.next().done
  while(!done&&performance.now()<until)
  if(done){job.sector.meshes=[];finish(job.batches,job.sector.meshes);job=null}
  target=groups
 }
 const begin=s=>{const batches=new Map();job={sector:s,batches,steps:furnish(s,batches)}}
 function stream(camera){
  const {x,y,z}=camera.position
  let near=null,best=Infinity
  for(const s of sectors.values()){
   const d=Math.hypot(s.x-x,s.z-z)
   if(s.meshes){
    if(d>DROP){for(const m of s.meshes){scene.remove(m);m.geometry.dispose()}s.meshes=null}
   }else if(d<LOAD&&y<420){
    // Right underfoot and missing: the first frame, or a jump across town.
    if(d<NOW){
     if(job?.sector!==s){if(job)work(Infinity);begin(s)}
     work(Infinity)
    }else if(d<best){best=d;near=s}
   }
  }
  if(!job&&near&&!near.meshes)begin(near)
  if(job)work(4)
 }
 const update=(camera,far)=>{
  stream(camera);details.update(camera);river(performance.now()/1000)
  const cull=mesh=>{
   const sphere=mesh.geometry.boundingSphere
   const distance=mesh.userData.far||(mesh.userData.range?Math.min(mesh.userData.range,far*.44):far)
   mesh.visible=sphere.center.distanceToSquared(camera.position)<(sphere.radius+distance)**2
  }
  chunks.forEach(cull)
  for(const s of sectors.values())s.meshes?.forEach(cull)
 }
 update.housing={downtown,outer}
 update.lighting=lighting
 update.wet=(amount,sky)=>{wet.value=amount;wetSky.value.fromArray(sky)}
 return update
}
