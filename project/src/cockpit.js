import * as T from 'three'
import {paint} from './art.js'

// Driver's eye view. Use the chase model's steering, gear and engine state.
export function cockpit(camera){
 const cabin=new T.Group(),wheel=new T.Group()
 camera.add(cabin)
 // The dashboard sits low so more road and your own bonnet are in view.
 const low=new T.Group();low.position.y=-.075
 cabin.add(low);low.add(wheel)
 const material=color=>new T.MeshBasicMaterial({color,fog:false})
 const graphite=material(0x151723),dash=material(0x282a36),leather=material(0x191924)
 const trim=material(0xb7b5a8),stripe=material(0xff6055)
 function place(parent,shape,mat,x,y,z){
  const obj=new T.Mesh(shape,mat)
  obj.position.set(x,y,z);parent.add(obj);return obj
 }
 const box=(parent,m,x,y,z,w,h,d)=>place(parent,new T.BoxGeometry(w,h,d),m,x,y,z)
 box(low,graphite,0,-.426,-.954,2.79,.453,.419)
 box(low,dash,0,-.214,-.949,2.78,.034,.466).rotation.x=-.075
 box(low,leather,0,-.265,-.699,2.74,.112,.141)
 box(low,trim,0,-.244,-.625,2.74,.004,.004)
 for(const side of [-1,1]){
  const x=side*.728
  box(cabin,graphite,x,.134,-.883,.083,1.17,.144).rotation.x=.69
  box(cabin,dash,x-side*.038,.134,-.872,.009,1.17,.145).rotation.x=.69
  box(low,graphite,.345*side,-.244,-.617,.164,.079,.041)
  for(let j=0;j<5;j++)box(low,dash,.345*side,-.272+.013*j,-.594,.142,.005,.005)
 }
 box(low,graphite,0,-.191,-.663,.359,.143,.117)
 const canvas=paint(512,176,()=>{})
 const screen=new T.MeshBasicMaterial({map:canvas,fog:false})
 place(low,new T.PlaneGeometry(.332,.114),screen,0,-.19,-.597)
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
 // The bonnet in your own paint, seen over the dashboard.
 const coat=new T.MeshBasicMaterial({color:0xd71923,fog:false,side:T.DoubleSide})
 const shine=new T.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.16,side:T.DoubleSide})
 function sheet(mat,rows){
  const pts=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<rows[0].length;i++){
   const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i-1],d=rows[j][i]
   pts.push(...a,...b,...c,...c,...b,...d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const m=new T.Mesh(g,mat);cabin.add(m);return m
 }
 const across=[-1,-.82,-.55,-.2,0,.2,.55,.82,1],offset=.3
 const hood=[[-1.18,1.15,-.335],[-1.9,1.08,-.4],[-2.5,.92,-.5],[-2.75,.74,-.6]].map(([z,w,y])=>
  across.map(u=>[offset+u*w,y+.075*(1-u*u)+(Math.abs(u)>.6&&Math.abs(u)<1?.035:0),z]))
 sheet(coat,hood)
 sheet(shine,hood.map(row=>[row[2],row[3]].map(([x,y,z])=>[x,y+.004,z])))
 // Mirrors.
 const glass=material(0x8fb3cc)
 box(cabin,graphite,.3,.405,-.93,.3,.092,.03);box(cabin,glass,.3,.405,-.912,.275,.068,.004)
 box(cabin,graphite,.3,.475,-.93,.018,.06,.02)
 for(const [x,side] of [[-.89,-1],[1.12,1]]){
  box(cabin,coat,x,-.13,-1.02,.2,.13,.05);box(cabin,glass,x-side*.008,-.13,-.992,.165,.095,.004)
 }
 // Wiper arms, parked along the bottom of the screen until it rains.
 const wipers=[-.42,.34].map(x=>{
  const arm=new T.Group();arm.position.set(x,-.3,-1.06);cabin.add(arm)
  box(arm,graphite,0,.3,0,.012,.6,.01);box(arm,graphite,-.012,.36,0,.02,.44,.006)
  return arm
 })
 const c=canvas.image.getContext('2d')
 let last=-1
 return (enabled,p,t,color)=>{
  cabin.visible=enabled
  if(!enabled)return
  if(color)coat.color.copy(color)
  for(const arm of wipers){
   arm.visible=!!p.wet
   arm.rotation.z=1.42-1.75*(.5-.5*Math.cos(t*4.6))
  }
  wheel.rotation.z=p.wheel*5.9
  stripe.color.copy(coat.color)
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
  c.fillText(p.speed<-.3?'R':(p.manual?'M':'D')+p.gear,99,107)
  c.fillStyle=p.brake?'#ff454c':'#e9eee9';c.font='bold 22px Arial'
  c.fillText(p.brake?'BRAKE':Math.round(p.rpm),404,101)
  c.fillStyle=ratio>.94?'#ff5544':'#90acbf';c.font='bold 16px Arial'
  c.fillText(p.manual?'MANUAL':'AUTO',99,141)
  c.fillText(p.manual&&ratio>.94?'SHIFT UP':'RPM',404,141)
  canvas.needsUpdate=true
 }
}
