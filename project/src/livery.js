import * as T from 'three'
import {paint} from './art.js'

// Local-space paint stays attached through inverted flight and garage rotation.
// Four-tone camouflage mapped in local space.
export const morocco=['#465244','#837451','#bf935e','#e8c997']
export function camo(model,material,colors,blocky=false){
 const coat=paint(512,512,(c,w,h)=>{
  const pixels=c.createImageData(w,h),swatches=colors.map(x=>parseInt(x.slice(1),16))
  for(let i=0;i<w*h;i++){
   let x=(i%w)*Math.PI*2/w,y=Math.floor(i/w)*Math.PI*2/h
   if(blocky){x=Math.floor(26*x)/26;y=Math.floor(26*y)/26}
   const k=Math.sin(3*x+2*Math.cos(2*y))+Math.sin(4*y+Math.cos(5*x))+.58*Math.sin(7*x+5*y)+.32*Math.cos(10*x-11*y)
   const rgb=swatches[k<-.91?0:k<-.13?1:k<.78?2:3]
   const p=i*4
   pixels.data[p]=rgb>>16;pixels.data[p+1]=(rgb>>8)&255;pixels.data[p+2]=rgb&255;pixels.data[p+3]=255
  }
  c.putImageData(pixels,0,0)
 })
 for(const mesh of model.children){
  if(mesh.material!==material)continue
  const a=mesh.geometry.attributes.position,uv=new Float32Array(a.count*2)
  for(let i=0;i<a.count;i++){
   uv[2*i]=(a.getX(i)+a.getY(i)*.61)/10
   uv[2*i+1]=(a.getZ(i)+a.getY(i)*.48)/9
  }
  mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  mesh.material=material.clone();mesh.material.color.set(0xffffff)
  mesh.material.map=coat;mesh.material.reflectivity=.068
 }
}
export function desert(model,material,variant){
 camo(model,material,variant?['#494437','#9a5837','#c09059','#eed2a1']:morocco,!!variant)
 const mark=roundel()
 for(const side of [-1,1]){
  const wing=new T.Mesh(new T.PlaneGeometry(1.26,1.26),mark)
  wing.rotation.x=-Math.PI/2
  wing.position.set(side*(variant?3.96:4.52),variant?.37:.265,variant?1.36:1.64)
  model.add(wing)
  const tail=new T.Mesh(new T.PlaneGeometry(.99,.99),mark)
  tail.rotation.set(0,side*Math.PI/2,-side*.39,'ZXY')
  tail.position.set(side*(variant?2.06:2.46),2,variant?4.74:4.89)
  model.add(tail)
 }
}
let emblem
export function roundel(){
 if(emblem)return emblem
 const badge=paint(192,192,c=>{
  c.fillStyle='#fbe5bd';c.beginPath();c.arc(96,96,92,0,7);c.fill()
  c.fillStyle='#c31530';c.beginPath();c.arc(96,96,85,0,7);c.fill()
  c.beginPath()
  for(let i=0;i<=5;i++){
   const a=i*Math.PI*.8-Math.PI/2
   c.lineTo(96+63*Math.cos(a),96+63*Math.sin(a))
  }
  c.closePath();c.lineJoin='round';c.lineWidth=14;c.strokeStyle='#f5d09e';c.stroke()
  c.lineWidth=9;c.strokeStyle='#006044';c.stroke()
 })
 return emblem=new T.MeshLambertMaterial({map:badge,alphaTest:.4,side:T.DoubleSide})
}
