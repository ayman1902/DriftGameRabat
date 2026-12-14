import * as T from 'three'
import {paint} from './art.js'

// Driver's eye view. Use the chase model's steering, gear and engine state.
export function cockpit(camera){
 const cabin=new T.Group(),wheel=new T.Group()
 camera.add(cabin);cabin.add(wheel)
 const material=color=>new T.MeshBasicMaterial({color,fog:false})
 const graphite=material(0x151723),dash=material(0x282a36),leather=material(0x191924)
 const trim=material(0xb7b5a8),stripe=material(0xff6055)
 function place(parent,shape,mat,x,y,z){
  const obj=new T.Mesh(shape,mat)
  obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const box=(parent,m,x,y,z,w,h,d)=>place(parent,new T.BoxGeometry(w,h,d),m,x,y,z)
 box(cabin,graphite,0,-.426,-.954,2.79,.453,.419)
 box(cabin,dash,0,-.214,-.949,2.78,.034,.466).rotation.x=-.075
 box(cabin,leather,0,-.265,-.699,2.74,.112,.141)
 box(cabin,trim,0,-.244,-.625,2.74,.004,.004)
 for(const side of [-1,1]){
  const x=side*.728
  box(cabin,graphite,x,.134,-.883,.083,1.17,.144).rotation.x=.69
  box(cabin,dash,x-side*.038,.134,-.872,.009,1.17,.145).rotation.x=.69
  box(cabin,graphite,.345*side,-.244,-.617,.164,.079,.041)
  for(let j=0;j<5;j++)box(cabin,dash,.345*side,-.272+.013*j,-.594,.142,.005,.005)
 }
 box(cabin,graphite,0,-.191,-.663,.359,.143,.117)
 const canvas=paint(512,176,()=>{})
 const screen=new T.MeshBasicMaterial({map:canvas,fog:false})
 place(cabin,new T.PlaneGeometry(.332,.114),screen,0,-.19,-.597)
 wheel.position.set(0,-.233,-.421)
 const rim=place(wheel,new T.TorusGeometry(.169,.017,12,80),leather,0,0,0)
 rim.rotation.x=-.06
 place(wheel,new T.TorusGeometry(.16,.002,5,80),graphite,0,0,.014)
 for(const s of [-1,1]){
  box(wheel,graphite,s*.093,-.014,0,.142,.048,.025).rotation.z=s*.11
  box(wheel,trim,s*.092,-.037,.014,.119,.004,.003).rotation.z=s*.11
  for(let j=0;j<3;j++)box(wheel,dash,s*(.077+j*.018),-.012,.013,.014,.019,.004)
 }
 box(wheel,graphite,0,-.1,0,.046,.15,.031)
 place(wheel,new T.CylinderGeometry(.063,.068,.031,36),dash,0,0,.009).rotation.x=Math.PI/2
 box(wheel,stripe,0,.169,-.009,.016,.036,.036)
 const c=canvas.image.getContext('2d')
 let last=-1
 return (enabled,p,t)=>{
  cabin.visible=enabled
  if(!enabled)return
  wheel.rotation.z=p.wheel*5.9
  stripe.color.set([0xef4339,0x47c1ff,0xff962b][p.car])
  if(t-last<.045)return
  last=t
  c.fillStyle='#0a0e16';c.fillRect(0,0,512,176)
  const ratio=p.rpm/p.redline
  for(let i=0;i<38;i++){
   c.fillStyle=i/38>ratio?'#303749':i>31?'#ff4a52':'#6af2e2'
   c.fillRect(11+13*i,11,10,16)
  }
  c.fillStyle='white';c.textAlign='center';c.font='bold italic 73px Arial'
  c.fillText(Math.round(Math.abs(p.speed)*3.6),256,112)
  c.font='bold 23px Arial';c.fillStyle='#bdc6d3';c.fillText('KM/H',256,147)
  c.font='bold 36px Arial';c.fillStyle='#72efdc'
  c.fillText(p.speed<-.3?'R':p.gear,99,107)
  c.fillStyle=p.brake?'#ff454c':'#e9eee9';c.font='bold 22px Arial'
  c.fillText(p.brake?'BRAKE':Math.round(p.rpm),404,101)
  canvas.needsUpdate=true
 }
}
