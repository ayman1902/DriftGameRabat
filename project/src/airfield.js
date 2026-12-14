import * as T from 'three'
import {Batch,paint} from './art.js'
import {airport,rideHeight} from './runway.js'

export function airfield(scene,jet){
 const group=new T.Group(),paving=new Batch(),building=new Batch(),lights=new Batch()
 group.position.set(airport.x,0,airport.z);group.rotation.y=airport.yaw;scene.add(group)
 const h=airport.half,w=airport.width/2
 const rect=(x,z,width,length,color,y=.14,b=paving)=>{
  const l=x-width/2,r=l+width,a=z-length/2,d=a+length
  b.quad([l,y,d],[r,y,d],[r,y,a],[l,y,a],color)
 }
 rect(0,0,500,2400,0x888452,.089)
 rect(0,0,2*w,2*h,0x404450,.113)
 rect(115,0,23,2*h-70,0x625e59,.11)
 rect(169,0,134,530,0x938c82,.11)
 for(const z of [h-52,0,320,-320,52-h])rect(66,z,85,23,0x646367,.112)
 for(let z=-h+135;z<h-110;z+=53)rect(0,z,.82,25,0xf5f0d8)
 for(const side of [-1,1]){
  rect(side*(w-1.9),0,.57,2*h,0xffffff)
  rect(side*7.4,0,1.9,2*h-220,0x363943,.121)
  for(let z=-h;z<=h;z+=35)rect(side*(w-.8),z,.87,2,0xffe6a5,.21,lights)
  for(const end of [-1,1]){
   for(let j=0;j<6;j++)rect(side*(3+j*3.55),end*(h-23),1.85,34,0xffffff)
   for(let j=0;j<3;j++)rect(side*(5+j*4),end*(h-268),j===1?5:1,39,0xfffdf0)
   for(let j=0;j<5;j++)rect(side*(1+j*5),end*(h-3),2,.88,0x50ffbe,.18,lights)
   for(let j=1;j<=12;j++)rect(side*3,end*(h+16*j),1.7,.7,0xfff3ce,.17,lights)
  }
 }
 const box=(...a)=>building.box(...a)
 box(208,.2,0,36,12,271,0xe7dbc1)
 box(188,2,0,5,9.7,270,0x275167)
 for(let z=-132;z<134;z+=12){
  box(184,0,z,3,13,1,0xfff6e1)
  box(193,12,z,57,1.1,11,0xffefd6)
  box(176,1,z,.62,10,.65,0xe4d4b4)
  lights.box(185.2,6,z,1,.35,11,0xffd58a)
 }
 for(let i=0;i<5;i++){
  const z=340+i*86
  box(171,.1,z,54,14,65,0xcdc8b7);box(143,0,z,3,12,54,0x5f7079)
  box(171,14,z,60,1,68,0xf9e9cc)
 }
 box(157,0,-195,7,32,7,0xe7dbc6)
 box(157,31,-195,15,1,15,0xb3a598);box(157,32,-195,13,5,13,0x223f54)
 box(157,37,-195,15,1,15,0xffffed);box(157,38,-195,.45,7,.45,0xffede8)
 lights.box(157,45,-195,.8,1,.8,0xff563f)
 for(const b of [paving,building,lights])group.add(b.mesh(b===lights?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 const sign=paint(1024,128,c=>{
  c.fillStyle='#123843';c.fillRect(0,0,1024,128)
  c.textAlign='center';c.fillStyle='#ffedbd';c.font='bold 70px Arial'
  c.fillText('RABAT – SALÉ    •    الرباط سلا',512,88,970)
 })
 const board=new T.Mesh(new T.PlaneGeometry(70,8.75),new T.MeshBasicMaterial({map:sign}))
 board.position.set(182,15,0);board.rotation.y=-Math.PI/2;group.add(board)
 const gear=new T.Group()
 const strut=new T.MeshLambertMaterial({color:0xb4bec8}),rubber=new T.MeshLambertMaterial({color:0x10121a})
 for(const [x,z,r] of [[-1.55,1.63,.42],[1.55,1.63,.42],[0,-4.7,.32]]){
  const leg=new T.Mesh(new T.CylinderGeometry(.094,.115,rideHeight-r,7),strut)
  leg.position.set(x,-(rideHeight-r)/2,z)
  const wheel=new T.Mesh(new T.CylinderGeometry(r,r,.32,16),rubber)
  wheel.rotation.z=Math.PI/2;wheel.position.set(x,r-rideHeight,z)
  gear.add(leg,wheel)
 }
 gear.visible=false;jet.add(gear)
 return (p)=>{
  group.visible=Math.hypot(p.x-airport.x,p.z-airport.z)<4900
  gear.visible=!!p.gearDown
 }
}
