// Construct real geometry without a browser or GPU. The Windows test covers
// shader compilation, input, sound and actual rendering.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
const ctx=new Proxy({}, {get:(o,p)=>p in o?o[p]:p==='createImageData'?((w,h)=>({data:new Uint8Array(w*h*4)})):(()=>ctx)})
globalThis.rabatMap=JSON.parse(fs.readFileSync('src/rabat.json'))
globalThis.document={createElement(){return {getContext(){return ctx}}}}
const {world}=await import('../src/world.js')
const {rides}=await import('../src/rides.js')
const scene=new T.Scene()
const landscape=world(scene)
landscape.lighting(1)
console.log('Procedural housing',landscape.housing)
assert(landscape.housing.downtown>250&&landscape.housing.downtown<=760)
assert(landscape.housing.outer>17555&&landscape.housing.outer<24000)
console.log('Loaded',scene.children.length,'chunks')
// Stream the street geometry too. The initial skyline has no close-up
// arches, screens or balconies. Check each stop before its meshes unload.
const camera=new T.PerspectiveCamera()
const initial=new Set(scene.children)
let previous=[]
for(const i of [4,6,7]){
 const [name,x,z]=rabatMap.places[i]
 camera.position.set(x,3,z)
 for(let frame=0;frame<4;frame++)landscape(camera,1150)
 const local=scene.children.filter(m=>!initial.has(m))
 assert(local.length>0,name+' street geometry missing')
 assert(previous.every(m=>!m.parent),name+' retained distant street geometry')
 for(const m of local)for(const attr of ['position','uv']){
  assert(m.geometry.attributes[attr].array.every(Number.isFinite),name+' invalid '+attr)
 }
 previous=local
}
const {models}=rides()
const {airfield}=await import('../src/airfield.js')
airfield(scene,models)
console.log('Cars',models.length)
for(const key of ['guide','cockpit','cityView']){
 const mod=await import('../src/'+key+'.js')
 mod[key](scene)
}
assert.equal(models.length,48)
for(const root of [scene,...models]){
 root.traverse(obj=>{
  const pos=obj.geometry?.attributes.position
  if(!pos)return
  assert(pos.array.every(Number.isFinite),'Invalid vertex positions')
 })
}
