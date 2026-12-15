import * as T from 'three'

export function paint(w,h,draw){
 const c=document.createElement('canvas'); c.width=w;c.height=h
 const ctx=c.getContext('2d')
 draw(ctx,w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=6
 return tex
}
export const glow=paint(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [i,v] of [[0,1],[.16,.5],[.41,.16],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export const shade=paint(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#100c22ed');g.addColorStop(.54,'#100c22ba');g.addColorStop(1,'#100c2200')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function skyWater(scene){
 const noise=paint(256,256,(c,w,h)=>{
  let im=c.createImageData(w,h)
  for(let i=0;i<im.data.length;i+=4){im.data[i]=Math.random()*255;im.data[i+3]=255}
  c.putImageData(im,0,0)
 })
 noise.colorSpace=T.NoColorSpace
 const u={tex:{value:noise},time:{value:0},sun:{value:new T.Vector3()},haze:{value:new T.Vector3()},night:{value:0},dusk:{value:0},cover:{value:0}}
 const header=`
 uniform sampler2D tex;
 uniform float time;
 varying vec3 pos;
 uniform vec3 sun,haze;
 uniform float night,dusk,cover;
 float noise(vec2 p){return texture2D(tex,p*.00390625).r;}
 float fb(vec2 p){return noise(p)*.55+noise(p*2.12)*.28+noise(p*4.1)*.12+noise(p*8.)*.05;}
 vec3 sky(vec3 d){
  float y=max(d.y,0.);
  float s=max(dot(d,sun),0.);
  vec3 color=mix(vec3(.983,.81,.65),vec3(.49,.67,.79),smoothstep(0.,.28,y));
  color=mix(color,vec3(.145,.345,.57),smoothstep(.15,.92,y));
  vec2 uv=d.xz/(y+.061)*vec2(2.,3.1)+time*.009;
  float cloud=fb(uv)+.11*fb(uv*7.);
  float shadow=fb(uv+vec2(.08,.23));
  vec3 cloudCol=mix(vec3(1.,.937,.842),vec3(.59,.621,.667),smoothstep(.4,.8,shadow));
  color=mix(color,cloudCol,smoothstep(.535,.705,cloud)*.84*smoothstep(.03,.24,y));
  color+=vec3(.4,.222,.056)*pow(s,8.)+vec3(.405,.26,.104)*pow(s,105.)+vec3(.44,.305,.18)*pow(s,1080.);
  color=mix(min(color,vec3(1.,.986,.91)),vec3(1.,1.,.991),smoothstep(.99972,.9998,s));
  color=mix(color,mix(haze,vec3(.25,.19,.47),smoothstep(.01,.55,y)),dusk*.58*(1.-pow(s,65.)));
  float stars=step(.984,noise(floor(d.xz*680./(y+.24))))*smoothstep(.1,.38,y);
  vec3 dark=mix(haze,vec3(.018,.033,.107),smoothstep(.0,.47,y));
  dark+=vec3(.075,.094,.16)*cloud+stars*.46+vec3(.52,.65,.82)*pow(s,420.)+vec3(.9)*smoothstep(.99965,.99976,s);
  vec3 open=mix(mix(haze,color,smoothstep(0.,.135,y)),dark,night);
  // Low rain cloud and fog hide the sun and the stars.
  vec3 grey=mix(vec3(.6,.64,.69),vec3(.05,.062,.095),night)*(.8+.4*fb(d.xz/(y+.2)*vec2(1.3,1.9)+time*.02));
  return mix(open,mix(haze,grey,smoothstep(0.,.22,y)),cover);
 }
 `
 function add(geo,frag){
   let mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:header+frag}))
   scene.add(mesh);return mesh
 }
 let sky=add(new T.SphereGeometry(4800,36,20),`void main(){gl_FragColor=vec4(sky(normalize(pos-cameraPosition)),1.);}`)
 sky.material.depthWrite=false;sky.renderOrder=95
 let water=add(new T.PlaneGeometry(12500,12500).rotateX(-Math.PI/2),`
 void main(){
  vec3 d=normalize(pos-cameraPosition);
  vec2 uv=pos.xz*vec2(.21,1.5);
  float a=fb(uv+vec2(-time*.24,time*.18))-.5;
  float b=fb(uv.yx+time*.12)-.5;
  vec3 r=reflect(d,normalize(vec3(a*.30,1.,b*.37)));
  vec3 c=mix(vec3(.04,.47,.55),vec3(.17,.22,.43),1.-abs(d.y));
  c=mix(c,sky(r),.21+.58*pow(1.-abs(d.y),5.));
  c+=vec3(1.,.7,.3)*pow(max(0.,dot(r,sun)),240.)*(1.-cover);
  c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),cover*.6);
  gl_FragColor=vec4(mix(c*(1.-night*.5),haze,smoothstep(650.,3500.,distance(pos,cameraPosition))),1.);
 }`)
 water.position.y=-3.4;water.renderOrder=92
 return (camera,t,light)=>{
  sky.position.copy(camera.position);u.time.value=t
  water.position.x=camera.position.x;water.position.z=camera.position.z
  u.sun.value.copy(light.dir);u.haze.value.fromArray(light.haze)
  u.night.value=light.night;u.dusk.value=light.dusk;u.cover.value=light.cover||0
 }
}
// Batch triangles by surface and island sector so distant details can be culled together.
const color=new T.Color()
export class Batch{
 constructor(){
  this.count=0;this.reserve(96)
 }
 reserve(n){
  for(const [name,Type,len] of [['pos',Float32Array,3],['rgb',Uint16Array,3],['uv',Float32Array,2]]){
   const array=new Type(n*len)
   if(this[name])array.set(this[name])
   this[name]=array
  }
 }
 tri(a,b,c,col,ua=[0,0],ub=[0,1],uc=[1,1]){
   const i=this.count
   if((i+3)*3>this.pos.length)this.reserve(i*2)
   this.pos.set(a,i*3);this.pos.set(b,i*3+3);this.pos.set(c,i*3+6)
   color.set(col)
   for(let k=i*3;k<i*3+9;k+=3){
    this.rgb[k]=Math.round(color.r*65535);this.rgb[k+1]=Math.round(color.g*65535);this.rgb[k+2]=Math.round(color.b*65535)
   }
   this.uv.set(ua,i*2);this.uv.set(ub,i*2+2);this.uv.set(uc,i*2+4)
   this.count+=3
 }
 quad(a,b,c,d,col,s=1,t=1,v=0){
   this.tri(a,b,d,col,[0,v],[s,v],[0,t+v]);this.tri(b,c,d,col,[s,v],[s,t+v],[0,t+v])
 }
 box(x,y,z,w,h,d,col){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,k=y+h
  this.quad([a,y,r],[b,y,r],[b,k,r],[a,k,r],col)
  this.quad([b,y,l],[a,y,l],[a,k,l],[b,k,l],col)
  this.quad([b,y,r],[b,y,l],[b,k,l],[b,k,r],col)
  this.quad([a,y,l],[a,y,r],[a,k,r],[a,k,l],col)
  this.quad([a,k,r],[b,k,r],[b,k,l],[a,k,l],col)
 }
 mesh(mat){
   let geo=new T.BufferGeometry()
   for(const [k,a,n] of [['position',this.pos,3],['color',this.rgb,3],['uv',this.uv,2]])geo.setAttribute(k,new T.BufferAttribute(a.slice(0,this.count*n),n,k==='color'))
   geo.computeVertexNormals();geo.computeBoundingSphere()
   return new T.Mesh(geo,mat)
 }
}
