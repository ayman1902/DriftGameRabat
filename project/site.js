import * as T from 'three'
import {rides,blob} from './src/rides.js'
import {slots} from './src/vehicles.js'

// Scroll controls a single continuous camera move. Leave the static photo
// intact on low power devices, and stop rendering when the page is still.
const stage=document.querySelector('.journey')
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData){
 try{coast()}catch(error){stage.classList.remove('live');console.warn('3D preview unavailable',error)}
}
function coast(){
 const canvas=stage.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,1,.08,550)
 scene.fog=new T.FogExp2(0xffc294,.0081)
 scene.add(new T.HemisphereLight(0xfff2e7,0xab8292,1.68))
 const sun=new T.DirectionalLight(0xffc791,2.55)
 sun.position.set(42,22,15);scene.add(sun)
 const {models}=rides()
 const car=models[0],jet=models[slots.findIndex(([type,id])=>type===2&&id===0)]
 const shadow=blob(4.7,7.4)
 car.add(shadow);shadow.position.y=.024
 scene.add(car,jet)
 const blocks=[],obj=new T.Object3D(),tone=new T.Color()
 function box(color,x,y,z,w,h,d,ry=0,rz=0){
  obj.position.set(x,y,z);obj.rotation.set(0,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix()
  blocks.push([obj.matrix.clone(),color])
 }
 let seed=29
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 box(0x236889,0,-3,0,650,1,650)
 box(0x393641,0,-.15,-95,16,.3,232)
 box(0xc69972,-64,-1.55,-90,150,2.95,244)
 for(let i=0;i<170;i++){
  box(0xffe0ad,14+rand()*120,-2.48,18-rand()*170,.2+rand()*7,.04,.2)
 }
 for(let i=0;i<51;i++){
  const z=14-4.4*i
  box(0xffebca,0,.006,z,.12,.012,2.15)
  for(const side of [-1,1]){
   box(0xeee2cf,side*6.8,.006,z,.1,.012,4.4)
   box(i%2?0xc64d41:0xf9edd6,side*7.6,.1,z,.6,.22,4.4)
  }
  box(0xe0ae7e,9.5,.03,z,3.4,.22,4.4)
  box(0xd6a576,11,.44,z,.42,.85,4.4)
  if(i%4===0){
   box(0x3a3136,8.9,3,z,.1,6,.1)
   box(0x42343b,8.2,6,z,1.6,.1,.2)
   box(0xffe9bf,7.7,5.9,z,.67,.15,.23)
  }
 }
 // Whitewashed waterfront terraces with blue plinths, doors and shutters.
 for(let row=0;row<6;row++)for(let i=0;i<23;i++){
  const x=-14-row*10,z=9-i*9,h=4+Math.floor(3*rand())*2.7+row*1.25
  box(i%3?0xfff2dc:0xe8d1b4,x,h/2,z,9,h,8.7)
  box(0xfdf1da,x,h,z,9.3,.38,9)
  box(0x256699,x,1,z,9.08,2,8.77)
  box(0x1a425f,x+4.55,1.38,z+2, .22,2.76,1.5)
  for(let k=3;k<h-.55;k+=2.7)for(const dz of [-2.25,.35,2.8]){
   box(0x284861,x+4.56,k,z+dz,.22,1.26,1.04)
   box(0x3f79a5,x+4.64,k-.69,z+dz,.38,.13,1.28)
   box(0x375472,x+dz,k,z+4.39,1.15,1.23,.11)
  }
 }
 // Warm sandstone ramparts and the square minaret of Hassan Tower.
 const tx=-8,tz=-122
 box(0xd99762,tx,21,tz,13,42,13)
 for(let n=0;n<3;n++)box(0xefaf71,tx,41+n*.57,tz,13.65-n*.24,.35,13.65-n*.24)
 for(let i=-2;i<=2;i++){
  for(let j=0;j<4;j++){
   const y=24+j*4.1
   box(0xa95a3b,tx+i*2.1,y,tz+6.52,1.63,1.63,.16,0,.78)
   box(0xa95a3b,tx+6.52,y,tz+i*2.1,.16,1.63,1.63)
  }
  box(0xeab178,tx+i*2.1,16,tz+6.53,.34,12,.24)
 }
 for(const z of [-100,-108,-116])for(let x=-27;x<10;x+=3)box(0xf0c69d,x,2,z,.89,4,.89)
 for(let i=0;i<36;i++){
  const x=9-i*2
  if(x< -5||x>5)box(0xbf7448,x,4,-86,2,8,3)
  else box(0xbf7448,x,7,-86,2,2,3)
  box(0xe69b63,x,8,-86,1,1.4,3)
 }
 // Date palms along the promenade.
 for(let i=0;i<8;i++){
  const x=9.9,z=-6-i*14,y=6+rand()*1.7
  box(0x513739,x,y/2,z,.29,y,.29)
  for(let j=0;j<11;j++){
   const a=j*2.4,dy=rand()*.85
   for(let k=0;k<4;k++){
    const r=.3+k*.59
    box(j%2?0x2d4639:0x274039,x+r*Math.cos(a),y+dy+.44*Math.sin(k)-k*k*.055,z-r*Math.sin(a),.86,.11,.2+Math.sin(k)*.32,a,.55-.46*k)
   }
  }
 }
 const group=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),blocks.length)
 blocks.forEach(([matrix,color],i)=>{group.setMatrixAt(i,matrix);group.setColorAt(i,tone.setHex(color))})
 scene.add(group)
 const rubber=new T.MeshBasicMaterial({color:0x16161e,transparent:true,opacity:.65})
 const tracks=[-1,1].map(side=>{
  const geo=new T.PlaneGeometry(.23,12,1,36)
  geo.rotateX(-Math.PI/2)
  const strip=new T.Mesh(geo,rubber)
  strip.frustumCulled=false
  scene.add(strip)
  return strip
 })
 const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
 let queued=false
 function frame(){
  queued=false
  const rect=stage.getBoundingClientRect(),w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h||rect.bottom<0||rect.top>innerHeight)return
  const t=T.MathUtils.clamp(-rect.top/Math.max(1,rect.height-h),0,1)
  const rise=smooth(t,.24,.58),distance=smooth(t,.54,1)
  if(!canvas.dataset.sized||camera.aspect!==w/h||canvas.height!==Math.floor(h*renderer.getPixelRatio())){
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,Math.sqrt(2200000/(w*h))))
   renderer.setSize(w,h,false);canvas.dataset.sized=1;camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const mobile=w/h<1.05
  const drift=Math.sin(t*9+.7)
  car.rotation.y=.48*drift;car.position.set(2.12+.86*drift,0,-34*t)
  for(const wheel of car.userData.wheels)wheel.rotation.x=-90*t
  tracks.forEach((track,i)=>{
   const pos=track.geometry.attributes.position
   for(let k=0;k<pos.count;k++){
    const dz=Math.floor(k/2)/3,u=t-dz/34,slip=Math.sin(u*9+.7),a=.48*slip
    const dx=(i?1:-1)*.84+(k%2-.5)*.23
    pos.setXYZ(k,2.12+.86*slip+Math.sin(a)*1.47+dx*Math.cos(a),.019,-34*u+Math.cos(a)*1.47-dx*Math.sin(a))
   }
   pos.needsUpdate=true
  })
  const z=32-82*smooth(t,.1,.56)-99*distance
  jet.position.set(7+distance*5,10+rise*14+distance*24,z)
  jet.rotation.set(.18,.02,Math.sin(t*10)*.55)
  const offset=mobile?5.35:0
  camera.position.set(mix(mobile?.25:-.36,4+distance*14,rise),mix(1.97,17+distance*37,rise),mix(car.position.z+7.7+offset,z+32+offset*5,rise))
  camera.lookAt(mix(mobile?car.position.x+.3:1.13,mobile?jet.position.x:1,rise),mix(mobile?-1.1:1.1,jet.position.y-1,rise),mix(car.position.z,z-3,rise))
  renderer.render(scene,camera)
  stage.classList.add('live')
  stage.classList.toggle('flying',t>.355)
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(frame)}}
 addEventListener('scroll',schedule,{passive:true})
 addEventListener('resize',schedule)
 canvas.addEventListener('webglcontextlost',()=>stage.classList.remove('live'))
 stage.classList.add('live')
 frame()
}
