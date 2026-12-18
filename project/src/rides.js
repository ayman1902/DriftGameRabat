import {desert} from './livery.js'
import {fleet} from './fleet.js'
import {playable,aircraft,slots} from './vehicles.js'
import {hypercar} from './newcars.js'
import {solo} from './aircraft.js'
import {body} from './coachwork.js'
import {streetCar} from './streetcars.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paint,shade,glow} from './art.js'
const pi=Math.PI
const env=paint(1024,512,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 for(const [u,col] of [[0,'#0b1120'],[.36,'#1a1d26'],[.478,'#303037'],[.501,'#121a28'],[.542,'#ffdda1'],[.61,'#f4cfb6'],[.76,'#7aa3c2'],[1,'#2e5c82']])g.addColorStop(u,col)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 // Skyline for the clear coat. Keep the road dark below the horizon.
 for(let i=0;i<36;i++){
  const x=i*29,y=255-24-45*(Math.sin(i*3.7)*.5+.5)
  c.fillStyle=['#263344','#645053','#caa782','#dfbb9a','#474450'][i%5];c.fillRect(x,y,27,260-y)
  c.fillStyle='#192639'
  for(let j=0;j<3;j++)for(let k=y+6;k<250;k+=10)c.fillRect(x+3+j*8,k,5,7)
  c.fillStyle='#ecd2af';c.fillRect(x,y,28,2)
 }
 const s=c.createRadialGradient(312,181,1,312,181,82)
 s.addColorStop(0,'#fffbd5');s.addColorStop(.27,'#ffc27496');s.addColorStop(1,'#fed29800')
 c.fillStyle=s;c.fillRect(210,66,200,230)
})
env.mapping=T.EquirectangularReflectionMapping
const flat=color=>new T.MeshBasicMaterial({color})
function gloss(color,reflectivity=.18){
 return new T.MeshPhongMaterial({color,envMap:env,reflectivity,combine:T.MixOperation,shininess:45,specular:0xffc3a2,flatShading:true,side:T.DoubleSide})
}
let carbon=new T.MeshPhongMaterial({color:0x141421,side:T.DoubleSide}),glass=gloss(0x0c1a25,.4),tire=new T.MeshLambertMaterial({color:0x13111b}),chrome=gloss(0xb0b5c6,.5)
let cyan=gloss(0x00d3c9), alloy=gloss(0x939bad,.18),ice=flat(0xeeffff),tail=flat(0xff243d)
const plate=new T.MeshBasicMaterial({map:paint(256,96,c=>{
 c.fillStyle='#fffbe8';c.fillRect(0,0,256,96)
 c.fillStyle='#19142c';c.textAlign='center';c.font='bold 48px Arial';c.fillText('3087 | أ | 1',128,65,242)
})})
export function blob(w,d){
 let m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-pi/2),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 m.renderOrder=1
 return m
}
function sprite(parent,x,y,z,w,h,color){
 let m=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color}))
 m.scale.set(w,h,1);m.position.set(x,y,z);parent.add(m);return m
}
function assemble(make){
 const root=new T.Group()
 root.userData.wheels=[]
 root.userData.lampState=[]
 let pieces=new Map()
 function part(mat,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(geo.index)geo=geo.toNonIndexed()
  geo.deleteAttribute('uv')
  geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
  if(!pieces.has(mat))pieces.set(mat,[])
  pieces.get(mat).push(geo)
 }
 const box=(m,x,y,z,w,h,d,...r)=>part(m,new T.BoxGeometry(w,h,d),x,y,z,...r)
 const cyl=(m,x,y,z,r,h,...rot)=>part(m,new T.CylinderGeometry(r,r,h,40),x,y,z,...rot)
 const ball=(m,x,y,z,a,b,c,...r)=>part(m,new T.SphereGeometry(1,18,12).scale(a,b,c),x,y,z,...r)
 function hull(mat,rows){
  const pts=[]
  let prev
  for(let [z,w,y,h,t=.78] of rows){
   const ring=[[-.83,0],[-1,.19],[-1,.58],[-.92,.82],[-t,.98],[0,1],[t,.98],[.92,.82],[1,.58],[1,.19],[.83,0]].map(([a,b])=>[a*w,y+h*b,z])
   if(prev)for(let i=0;i<ring.length;i++){
    let j=(i+1)%ring.length
    pts.push(...prev[i],...ring[i],...prev[j],...prev[j],...ring[i],...ring[j])
   }
   if(!prev||z===rows.at(-1)[0])for(let i=1;i<ring.length-1;i++)pts.push(...ring[0],...ring[i],...ring[i+1])
   prev=ring
  }
  faces(mat,pts)
 }
 function faces(mat,pts){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();part(mat,g)
 }
 function wheel(x,y,z,r,w,side,bike=false,rim=chrome){
  const body=pieces
  pieces=new Map()
  cyl(tire,x,y,z,r,w,0,0,pi/2)
  for(let s of bike?[-1,1]:[side]){
   const p=x+s*w*.504
   cyl(carbon,p,y,z,r*.776,.024,0,0,pi/2)
   cyl(chrome,p+s*.014,y,z,r*.57,.016,0,0,pi/2)
   if(!bike){
    cyl(carbon,p+s*.024,y,z,r*.284,.01,0,0,pi/2)
    part(rim,new T.TorusGeometry(r*.69,.021,7,48),p+s*.036,y,z,0,pi/2)
    for(let j=0;j<5;j++){
     const a=j*Math.PI*.4
     cyl(rim,p+s*.063,y+Math.cos(a)*.047,z+Math.sin(a)*.047,.01,.013,0,0,pi/2)
    }
    for(let j=0;j<4;j++){
     part(carbon,new T.TorusGeometry(r-.002,.005,5,48),x+w*(j-1.5)*.19,y,z,0,pi/2)
    }
    part(carbon,new T.TorusGeometry(r*.87,.021,9,48),p,y,z,0,pi/2)
    for(let i=0;i<24;i++){
     const a=i*pi/12
     cyl(carbon,p+s*.022,y+Math.cos(a)*r*.544,z+Math.sin(a)*r*.544,.009,.007,0,0,pi/2)
    }
   }
   part(bike?cyan:rim,new T.TorusGeometry(r*.728,.013,6,32),p+s*.02,y,z,0,pi/2)
   for(let i=0;i<10;i++){
    let a=Math.floor(i/2)*pi*.4+(i%2?.125:-.125)
    box(carbon,p+s*.029,y+Math.cos(a)*r*.35,z+Math.sin(a)*r*.35,.03,.75*r,.037,a+.21)
    box(rim,p+s*.046,y+Math.cos(a)*r*.35,z+Math.sin(a)*r*.35,.015,.72*r,.023,a+.21)
   }
   cyl(bike?cyan:rim,p+s*.06,y,z,.063,.026,0,0,pi/2)
  }
  const wheel=new T.Group()
  wheel.position.set(x,y,z);wheel.userData.radius=y
  wheel.rotation.order='YXZ'
  for(const [mat,arr] of pieces)wheel.add(new T.Mesh(mergeGeometries(arr).translate(-x,-y,-z),mat))
  root.userData.wheels.push(wheel)
  root.add(wheel)
  pieces=body
 }
 function spin(x,y,z,axis,speed,draw){
  const keep=pieces
  pieces=new Map()
  draw()
  const rotor=new T.Group()
  rotor.name='rotor';rotor.userData={axis,speed};rotor.position.set(x,y,z)
  for(const [mat,arr] of pieces)rotor.add(new T.Mesh(mergeGeometries(arr).translate(-x,-y,-z),mat))
  root.add(rotor)
  pieces=keep
 }
 make({box,cyl,ball,hull,wheel,root,faces,part,spin})
 for(const [mat,arr] of pieces)root.add(new T.Mesh(mergeGeometries(arr),mat))
 return root
}
export function rides(){
 const lamps=[]
 const materials={gloss,chrome,ice,carbon,glass,tail,sprite,plate}
 // Garage order: the sports cars, the street cars, then the competition car.
 const cars=[]
 for(const [i,id] of [[0,0],[1,1],[2,2],[3,4],[4,5],[5,6],[6,3],[9,7]])
  cars[i]=assemble(kit=>body(kit,materials,id,lamps))
 cars[8]=assemble(kit=>hypercar(kit,materials,lamps))
 cars[10]=assemble(kit=>streetCar(kit,materials,4,lamps))
 for(const model of cars.filter(Boolean)){
  const flames=new T.Group()
  const blue=new T.MeshBasicMaterial({color:0x277cff,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false})
  const core=new T.MeshBasicMaterial({color:0xabeaff})
  for(const [x,y,z] of model.userData.pipes||[[-.26,.68,1.04],[.26,.68,1.04]]){
   for(const [material,r,h] of [[blue,.092,.88],[core,.058,.47]]){
    const cone=new T.Mesh(new T.ConeGeometry(r,h,10),material)
    cone.rotation.x=Math.PI/2;cone.position.set(x,y,z+h/2)
    flames.add(cone)
   }
   sprite(flames,x,y,z+.08,.84,.65,0x499aff)
  }
  flames.visible=false;flames.name='nitro';model.add(flames)
 }
 const jets=[]
 const jet=assemble(({box,cyl,ball,hull,faces,root})=>{
   hull(alloy,[[-8,.055,-.02,.09],[-5.3,.77,-.42,.911],[-2,1.602,-.61,1.413],[2,1.95,-.48,1.4],[6,1.53,-.345,.968]])
   ball(glass,0,.626,-3.52,.612,.581,1.83,-.13)
   for(let s of [-1,1]){
    for(let shape of [
     [[.8,.27,-4],[6.56,.07,1.79],[6.28,.09,3.034],[1.18,.34,4.062]],
     [[1.15,.27,3.5],[4.64,.21,5.705],[4.33,.21,6.69],[1.25,.275,6.55]],
     [[1.731,.35,2.36],[2.736,2.957,4.919],[2.753,2.96,6.24],[1.661,.34,5.84]]
    ]){
     const [a,b,c,d]=shape.map(([x,y,z])=>[s*x,y,z])
     faces(alloy,[...a,...b,...c,...a,...c,...d])
     let p=b.map((v,i)=>v*.85+.15*a[i]),q=c.map((v,i)=>v*.85+.15*d[i])
     faces(carbon,[...p,...q,...c,...p,...c,...b].map((v,i)=>v+(i%3==1?.018:0)))
    }
    // Stepped intakes, nozzle petals and the split stabilator seam.
    box(carbon,s*1.55,.12,-1.55,.59,.59,1.96,-.11,.1*s,.13*s)
    box(chrome,s*1.55,.44,-2.37,.68,.055,.4,0,.1*s)
    box(carbon,s*1.036,.007,5.893,1.328,.928,1.223)
    box(flat(0xfda37d),s*1.036,.007,6.51,1.062,.492,.015)
    for(const edge of [-1,1])for(let j=-3;j<=3;j++)
     box(alloy,s*1.036+j*.166,edge*.428,6.35,.158,.055,.68,edge*.19)
    for(let j=-2;j<=2;j++)box(carbon,s*1.036+.18*j,0,6.521,.025,.49,.032)
    jets.push(sprite(root,s*1.036,0,6.83,3,2.4,0xff7444))
    sprite(root,6.4*s,.111,2.21,.93,.76,s===1?0x44ffd4:0xff3030)
   }
 })

 const single=assemble(kit=>solo(kit,materials,jets))
 desert(jet,alloy,0)
 desert(single,single.userData.coat,1)
 delete single.userData.coat

 const ready={'F-22 Raptor':jet,'F-35 Lightning':single}
 const build=fleet(assemble,materials,jets)
 // A feathered sheet over each wing, in the same frame as the airframe.
 const sheet=new T.PlaneGeometry(1,1,8,8)
 const plane=v=>{
  const m=ready[aircraft[v].name]||build(aircraft[v].name)
  const cloud=new T.Group(),[span,height,aft]=aircraft[v].tip
  const vapor=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{density:{value:0},phase:{value:0}},
   vertexShader:`varying vec2 st;
    void main(){st=uv;vec3 pt=position;pt.z+=.09*sin(3.14159*uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);}`,
   fragmentShader:`varying vec2 st; uniform float density,phase;
    void main(){float span=sin(3.14159*st.x);
    float along=st.y+.12*sin(3.14159*st.x);
    float falloff=smoothstep(0.,.64,along)*(1.-smoothstep(.68,1.,along));
    float wisps=.84+.1*sin(42.*st.x+7.*st.y+phase)+.06*sin(73.*st.x+phase*1.4);
    gl_FragColor=vec4(.94,.97,1.,density*span*falloff*wisps);}`
  })
  for(const side of [-1,1]){
   const wing=new T.Mesh(sheet,vapor)
   wing.position.set(side*span*.52,height+.22,aft*.42)
   wing.rotation.set(-pi/2,0,-side*.46)
   wing.scale.set(span*.99,span*.99,2)
   cloud.add(wing)
   const strand=new T.Mesh(sheet,vapor)
   strand.position.set(side*span*.93,height+.12,aft+span*.62)
   strand.rotation.x=-pi/2;strand.scale.set(.34,span*1.62,.6)
   cloud.add(strand)
  }
  cloud.name='condensation';cloud.visible=false;m.add(cloud)
  return m
 }
 return {models:slots.map(([type,v],i)=>!playable.includes(i)?new T.Group():type===0?cars[v]:plane(v)),lamps,jets}
}
export function trafficModel(col){
 return assemble(({box,cyl,hull})=>{
   let paint=new T.MeshLambertMaterial({color:col})
   hull(paint,[[-2.21,.82,.18,.42],[-1.85,.94,.16,.68],[1.74,.96,.16,.75],[2.14,.89,.18,.65]])
   hull(glass,[[-1.39,.87,.74,.1],[-.61,.78,.77,.61],[.68,.78,.77,.61],[1.44,.87,.77,.12]])
   box(carbon,0,.365,2.14,1.78,.085,.083)
   box(ice,0,.535,2.143,.392,.135,.021)
   if(col===0x226fb1)box(ice,0,1.53,.14,.51,.165,.22)
   box(paint,0,1.377,.12,1.5,.075,1.4)
   for(let s of [-1,1]){
    box(tail,s*.641,.664,2.145,.51,.14,.04)
    box(ice,s*.641,.585,-2.17,.51,.14,.04)
    for(let z of [-1.34,1.34])cyl(tire,s*.9,.327,z,.326,.234,0,0,pi/2)
   }
   box(carbon,0,.257,0,1.94,.171,4.36)
 })
}
