import {desert} from './livery.js'
import {fleet} from './fleet.js'
import {boatModels} from './boatmodels.js'
import {aircraft,slots} from './vehicles.js'
import {formula,hypercar,cityBus,hauler} from './newcars.js'
import {solo,jumbo} from './aircraft.js'
import {body} from './coachwork.js'
import {streetCar} from './streetcars.js'
import {concorde} from './concorde.js'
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
   cyl(rim,p+s*.014,y,z,r*.625,.016,0,0,pi/2)
   if(!bike){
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
    let a=i*pi*2/10
    box(carbon,p+s*.029,y+Math.cos(a)*r*.35,z+Math.sin(a)*r*.35,.03,.75*r,.037,a+.21)
    box(rim,p+s*.046,y+Math.cos(a)*r*.35,z+Math.sin(a)*r*.35,.008,.74*r,.011,a+.21)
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
 const cars=[0,1,2].map(i=>assemble(kit=>body(kit,materials,i,lamps)))
 for(const i of [0,1,2])cars.push(assemble(kit=>streetCar(kit,materials,i,lamps)))
 cars.push(assemble(kit=>body(kit,materials,3,lamps)))
 // v2: the racer, the hypercar, hatchback, pickup, van, bus and lorry.
 cars.push(assemble(kit=>formula(kit,materials,lamps)),assemble(kit=>hypercar(kit,materials,lamps)))
 for(const i of [3,4,5])cars.push(assemble(kit=>streetCar(kit,materials,i,lamps)))
 cars.push(assemble(kit=>cityBus(kit,materials,lamps)),assemble(kit=>hauler(kit,materials,lamps)))
 const bike=assemble(({box,cyl,ball,hull,wheel,root})=>{
  wheel(0,.36,-.83,.36,.146,0,true);wheel(0,.38,.79,.38,.234,0,true)
  hull(cyan,[[-1.08,.18,.86,.21],[-.63,.385,.27,.868],[-.1,.37,.19,.755],[.39,.229,.412,.432],[1.066,.21,1,.126]])
  box(carbon,0,.808,.35,.476,.135,.724,-.31)
  box(tail,0,1.063,1.064,.349,.073,.038)
  box(ice,0,.99,-1.076,.312,.076,.035)
  ball(glass,0,1.14,-.808,.273,.229,.183,.43)
  sprite(root,0,1.06,1.15,.84,.4,0xff3244)
  for(let s of [-1,1]){
   cyl(chrome,s*.137,.71,-.763,.044,.81,.22)
   box(carbon,s*.16,.392,.513,.08,.126,.652,-.038)
   cyl(chrome,s*.261,.552,.724,.076,.612,1.172)
   cyl(carbon,s*.261,.677,1.015,.065,.068,1.172)
   // boots, legs and arms
   ball(carbon,s*.269,.348,.234,.108,.114,.22)
   ball(carbon,s*.26,.534,.1,.12,.112,.322,.58)
   ball(carbon,s*.212,.823,.048,.163,.146,.326,-.5)
   ball(carbon,s*.31,1.278,-.077,.107,.277,.121,-.49)
   ball(carbon,s*.342,1.143,-.31,.095,.09,.297,.01)
   box(chrome,s*.34,1.125,-.546,.22,.064,.066)
  }
  ball(carbon,0,1.16,.031,.327,.467,.212,-.52)
  box(cyan,0,1.266,.217,.367,.049,.022,-.52)
  ball(glass,0,1.61,-.259,.241,.25,.257)
  ball(cyan,0,1.717,-.236,.244,.16,.244)
  ball(carbon,0,1.59,-.343,.244,.127,.213)
 })
 bike.userData.paint=cyan;bike.userData.rim=chrome
 for(const model of [...cars,bike]){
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
    box(carbon,s*1.036,.007,5.893,1.328,.928,1.223)
    box(flat(0xfda37d),s*1.036,.007,6.51,1.062,.492,.015)
    jets.push(sprite(root,s*1.036,0,6.83,3,2.4,0xff7444))
    sprite(root,6.4*s,.111,2.21,.93,.76,s===1?0x44ffd4:0xff3030)
   }
 })
 const liner=assemble(kit=>concorde(kit,materials,jets))
 const single=assemble(kit=>solo(kit,materials,jets))
 desert(jet,alloy,0)
 desert(single,single.userData.coat,1)
 delete single.userData.coat
 const airbus=assemble(kit=>jumbo(kit,materials))
 const ready={'Raptor 22':jet,'Concorde':liner,'F-35 Sport':single,'Maghreb 800':airbus}
 const build=fleet(assemble,materials,jets)
 const planes=aircraft.map(a=>ready[a.name]||build(a.name)),ships=boatModels(assemble,materials)
 return {models:slots.map(([type,v])=>type===0?cars[v]:type===1?bike:type===2?planes[v]:ships[v]),lamps,jets}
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
