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
console.log('Loaded',scene.children.length,'chunks')
const {models}=rides()
const {airfield}=await import('../src/airfield.js')
airfield(scene,models[4])
console.log('Cars',models.length)
for(const key of ['guide','cockpit','cityView']){
 const mod=await import('../src/'+key+'.js')
 mod[key](scene)
}
assert.equal(models.length,6)
for(const root of [scene,...models]){
 root.traverse(obj=>{
  const pos=obj.geometry?.attributes.position
  if(!pos)return
  assert(pos.array.every(Number.isFinite),'Invalid vertex positions')
 })
}
