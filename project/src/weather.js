// Clear skies, Atlantic rain or morning fog.
import * as T from 'three'

export const weathers={
 clear:{name:'Clear',rain:0,cover:0,sun:1,ambient:1,thicken:1,aloft:1},
 rain:{name:'Rain',rain:1,cover:.96,sun:.3,ambient:.92,thicken:1.9,aloft:1.5},
 fog:{name:'Fog',rain:0,cover:.93,sun:.42,ambient:1.02,thicken:4.4,aloft:2.4}
}
const DROPS=2600,W=56,H=26

// Rain is a box of streaks that wraps around the camera, drawn in one call.
export function rainfall(scene){
 const position=new Float32Array(DROPS*6),tail=new Float32Array(DROPS*2)
 for(let i=0;i<DROPS;i++){
  const x=Math.random()*W,y=Math.random()*H,z=Math.random()*W
  position.set([x,y,z,x,y,z],i*6);tail.set([0,1],i*2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(position,3))
 geo.setAttribute('tail',new T.BufferAttribute(tail,1))
 const u={time:{value:0},centre:{value:new T.Vector3()},slant:{value:new T.Vector3(0,1,0)},night:{value:0}}
 const drops=new T.LineSegments(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute float tail;uniform float time;uniform vec3 centre,slant;varying float fade;
  void main(){
   vec3 p=position;
   p.y=mod(p.y-time*19.,${H}.)-${H/2}.+centre.y;
   p.x=mod(p.x-centre.x,${W}.)-${W/2}.+centre.x;
   p.z=mod(p.z-centre.z,${W}.)-${W/2}.+centre.z;
   p+=slant*tail;
   fade=1.-smoothstep(9.,${W/2}.,distance(p,centre));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`uniform float night;varying float fade;
  void main(){gl_FragColor=vec4(mix(vec3(.82,.88,.95),vec3(.45,.53,.7),night),.42*fade);}`}))
 drops.frustumCulled=false;drops.visible=false;scene.add(drops)
 const last=new T.Vector3(),move=new T.Vector3()
 let time=0
 return (camera,dt,raining,night)=>{
  drops.visible=raining
  if(!raining)return
  // Streaks lean against the direction the camera is travelling.
  move.subVectors(camera.position,last).divideScalar(Math.max(dt,1/240))
  last.copy(camera.position)
  if(move.lengthSq()>120**2)move.set(0,0,0)
  u.slant.value.set(move.x*.022,.62+move.y*.01,move.z*.022)
  time+=dt
  u.time.value=time;u.centre.value.copy(camera.position);u.night.value=night
 }
}
