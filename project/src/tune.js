// The driver's own look and setup for each road vehicle, kept between sessions.
import * as T from 'three'
import {settings,save} from './settings.js'
import {isRoadSlot,isBikeSlot} from './vehicles.js'
export const paints=[['Factory',null],['Atlas red',0xc1121f],['Saffron',0xf5a300],['Mint',0x0f9d6e],['Majorelle blue',0x2b3fd6],
 ['Violet',0x6c2bd9],['Rose',0xe0457b],['Sand',0xc9a774],['Pearl',0xeeeae0],['Night',0x12141d]]
export const rims=[['Factory',null],['Black',0x14151b],['Silver',0xd5dae4],['Gold',0xd4a843],['Bronze',0x93603a],['Red',0xc1121f],['White',0xf6f6f2]]
export const setups=[['grip','Grip'],['stock','Balanced'],['drift','Drift']]
export const tuneOf=i=>settings.tune[i]||{}
export function tune(i,change){
 settings.tune[i]={...tuneOf(i),...change};save()
}
// Repaint a model. Its materials remember the factory colours.
export function dress(model,i){
 const u=model.userData
 if(!isRoadSlot(i)||!u.paint)return
 u.factory??={paint:u.paint.color.getHex(),rim:u.rim.color.getHex()}
 const look=tuneOf(i)
 u.paint.color.setHex(look.paint??u.factory.paint)
 // The bike shares its chrome with every other vehicle.
 if(isBikeSlot(i))return
 u.rim.color.setHex(look.rim??u.factory.rim)
 u.paint.shininess=[110,170,9][look.finish||0]
 u.paint.reflectivity=[.18,.47,.035][look.finish||0]
 u.tint?.color.setHex([0x061424,0x040508,0x593e2c][look.tint||0])
 u.rideHeight=[0,-.062,.083][look.height||0]
 for(const w of u.wheels){
  for(const k of [1,2]){
   const name='spokes'+k
   let spokes=w.getObjectByName(name)
   if(!spokes&&look.spokes===k){
    spokes=new T.Group();spokes.name=name
    const n=k===1?5:11,r=w.userData.radius
    for(let j=0;j<n;j++){
     const spoke=new T.Mesh(new T.BoxGeometry(.025,r*.60,k===1?.042:.019),u.rim)
     const a=j*Math.PI*2/n
     spoke.rotation.x=a
     spoke.position.set(Math.sign(w.position.x)*.178,r*.3*Math.cos(a),r*.3*Math.sin(a))
     spokes.add(spoke)
    }
    w.add(spokes)
   }
   if(spokes)spokes.visible=look.spokes===k
  }
 }
 if(!u.wing&&look.aero){
  u.wing=new T.Group();u.skirts=new T.Group()
  const dark=new T.MeshPhongMaterial({color:0x151921})
  const box=(group,x,y,z,a,b,c)=>{
   const obj=new T.Mesh(new T.BoxGeometry(a,b,c),dark)
   obj.position.set(x,y,z);group.add(obj)
  }
  const y=i===34?1.71:1.48,z=i===34?2.54:2
  box(u.wing,0,y,z,2.14,.045,.29)
  for(const side of [-1,1]){
   box(u.wing,.68*side,y-.25,z,.045,.5,.11)
   box(u.wing,1.06*side,y,z,.03,.16,.36)
   box(u.skirts,side,.17,0,.13,.11,2.3)
  }
  model.add(u.wing,u.skirts)
 }
 if(u.wing){u.wing.visible=!!look.aero;u.skirts.visible=look.aero===2}
}
