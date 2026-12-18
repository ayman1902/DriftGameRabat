// Build the iPhone scene from the same offline world and vehicles as Windows.
// Only packed triangles and gameplay data ship in the iOS application.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.mkdirSync('Rabat',{recursive:true})
const ctx=new Proxy({}, {get:(o,p)=>p in o?o[p]:p==='createImageData'?((w,h)=>({data:new Uint8Array(w*h*4)})):(()=>ctx)})
const data=globalThis.rabatMap=JSON.parse(fs.readFileSync('../project/src/rabat.json'))
globalThis.document={createElement(){return {getContext(){return ctx}}}}
const {world}=await import('../project/src/world.js')
const {rides}=await import('../project/src/rides.js')
const {playable,lineup,slots}=await import('../project/src/vehicles.js')
const {blocks}=await import('../project/src/island.js')
const scene=new T.Scene()
world(scene)
const {models}=rides()
// Two seamless one-second engine beds. UIKit selects the playback rate.
for(const jet of [false,true]){
 const hz=22050,wav=Buffer.alloc(44+hz*2)
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
 wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34)
 wav.write('data',36);wav.writeUInt32LE(hz*2,40)
 let seed=128,rumble=0
 for(let i=0;i<hz;i++){
  const t=i*2*Math.PI/hz
  const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1
  rumble+=.23*(noise-rumble)
  const wave=jet?.78*rumble+.055*Math.sin(t*685)+.082*Math.sin(t*141)+.11*noise:
   .39*Math.sin(80*t)+.16*Math.sin(160*t)+.21*Math.sin(120*t)+.08*Math.sin(243*t)+.28*rumble
  wav.writeInt16LE(Math.round(wave*28500),44+2*i)
 }
 fs.writeFileSync('Rabat/'+(jet?'jet':'car')+'.wav',wav)
}
const output=fs.openSync('Rabat/scene.bin','w')
let offset=0
const chunks=[],vehicles=[]
const pt=new T.Vector3(),normal=new T.Vector3(),diffuse=new T.Color(),vertexColor=new T.Color()
const sun=new T.Vector3(-.6,.77,-.38).normalize()
function bake(mesh,vehicle){
 const {geometry:g,material:m}=mesh
 if(!mesh.isMesh||!m.color||m.opacity<.3||mesh.name==='condensation'||mesh.name==='nitro')return
 const {position,normal:n,color}=g.attributes
 const count=g.index?.count||position.count
 if(!count||count%3)return
 const vertices=new Float32Array(count*6)
 const basis=new T.Matrix3().getNormalMatrix(mesh.matrixWorld)
 for(let j=0;j<count;j++){
  const i=g.index?g.index.getX(j):j
  pt.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
  pt.toArray(vertices,6*j)
  diffuse.copy(m.color)
  if(color&&m.vertexColors)diffuse.multiply(vertexColor.fromBufferAttribute(color,i))
  let light=.94
  if(n&&!m.isMeshBasicMaterial){
   normal.fromBufferAttribute(n,i).applyNormalMatrix(basis)
   light=.56+.20*normal.y+.54*Math.max(0,normal.dot(sun))
  }
  if(vehicle&&m.map&&m.alphaTest)diffuse.setHex(0xc53628)
  if(vehicle&&m.map&&!m.alphaTest&&m.color.getHex()===0xffffff)diffuse.setHex(0x939da8)
  diffuse.multiplyScalar(light).toArray(vertices,6*j+3)
 }
 if(!vertices.every(Number.isFinite))throw Error('Invalid position or colour: '+mesh.name)
 return Buffer.from(vertices.buffer)
}
function emit(buffers){
 const start=offset
 for(const b of buffers){fs.writeSync(output,b);offset+=b.length}
 return {start,count:(offset-start)/24}
}
scene.updateMatrixWorld(true)
const cells=new Map()
scene.traverse(mesh=>{
 if(!mesh.isMesh||!mesh.geometry.attributes.position)return
 const geo=mesh.geometry
 geo.computeBoundingSphere()
 const {center,radius}=geo.boundingSphere
 const x=Math.round(center.x/320)*320,z=Math.round(center.z/320)*320
 const key=x+','+z+','+(radius>550)
 if(!cells.has(key))cells.set(key,{x,z,radius:0,parts:[]})
 const c=cells.get(key)
 c.radius=Math.max(c.radius,Math.ceil(radius+Math.hypot(x-center.x,z-center.z)))
 c.parts.push(mesh)
})
for(const {x,z,radius,parts} of cells.values()){
 const range=emit(parts.map(m=>bake(m,false)).filter(Boolean))
 if(range.count)chunks.push({x,z,radius,...range})
}
for(const slot of playable){
 const root=models[slot],pieces=[]
 root.updateMatrixWorld(true)
 root.traverseVisible(m=>{const b=bake(m,true);if(b)pieces.push(b)})
 const [type,id]=slots[slot],range=emit(pieces)
 if(!range.count)throw Error('Empty model: '+slot)
 vehicles.push({name:lineup[slot][0],air:type===2,id,...range})
}
fs.closeSync(output)
const obstacles=blocks.filter(b=>b.h>1.5).map(b=>[b.l,b.k,b.r,b.f,b.h,...b.poly])
const {lands,places}=data
fs.writeFileSync('Rabat/map.json',JSON.stringify({chunks,vehicles,obstacles,lands,places:places.map(([name,x,z,yaw])=>({name,x,z,yaw}))}))
console.log({chunks:chunks.length,vehicles:vehicles.length,obstacles:obstacles.length,bytes:offset})
if(!obstacles.length||vehicles.length!==18||offset%72)throw Error('Incomplete native assets')
