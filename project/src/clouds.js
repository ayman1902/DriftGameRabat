import * as T from 'three'

// One instanced layer of billows in world space. Wrap distant cells outside
// their fade range, so flying through a bank gives real relative motion.
export function cloudBanks(scene){
 let seed=33
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const count=42*9,points=new Float32Array(count*4)
 for(let i=0;i<count;i+=9){
  const x=random()*6200,z=random()*6200,y=820+random()*780
  for(let j=0;j<9;j++){
   const spread=random()-.5
   points.set([x+spread*660,y+random()*125-145*Math.abs(spread),z+random()*275,135+random()*175],(i+j)*4)
  }
 }
 const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 geometry.instanceCount=count
 geometry.setAttribute('billow',new T.InstancedBufferAttribute(points,4))
 const uniforms={clock:{value:0},cover:{value:0},tint:{value:new T.Color()}}
 const material=new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,
  vertexShader:`
   uniform float clock,cover;
   attribute vec4 billow;
   varying vec2 st;
   varying float alpha;
   void main(){
    vec3 p=billow.xyz;
    p.x+=clock*6.;
    p.y-=cover*285.;
    p.xz=mod(p.xz-cameraPosition.xz+3100.,6200.)-3100.+cameraPosition.xz;
    vec4 center=viewMatrix*vec4(p,1.);
    float d=length(center.xyz);
    alpha=(1.-smoothstep(1700.,3000.,d))*smoothstep(28.,230.,d)*(.36+.27*cover);
    center.xy+=position.xy*billow.w*vec2(1.,.57);
    gl_Position=projectionMatrix*center;
    st=position.xy;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying float alpha;
   uniform vec3 tint;
   void main(){
    float r=dot(st,st);
    if(r>=1.||alpha<.003)discard;
    float a=alpha*(1.-smoothstep(.05,1.,r));
    gl_FragColor=vec4(tint*(.76+.24*st.y),a);
    #include <colorspace_fragment>
   }`})
 const layer=new T.Mesh(geometry,material)
 layer.frustumCulled=false;layer.visible=false;layer.renderOrder=-1
 scene.add(layer)
 const daylight=new T.Color(0xf5fbff),night=new T.Color(0x445475),evening=new T.Color(0xffb393)
 return (enabled,t,light)=>{
  layer.visible=enabled
  if(!enabled)return
  uniforms.clock.value=t;uniforms.cover.value=light.cover
  uniforms.tint.value.copy(daylight).lerp(evening,light.dusk).lerp(night,light.night).multiplyScalar(1-.5*light.cover)
 }
}
