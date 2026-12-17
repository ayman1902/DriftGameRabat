// Everything that floats: how it moves on the water, where it starts, what it
// looks like and the wake it leaves. Metres, forward is -z, y=0 is the waterline.
//
// The hull keeps a velocity of its own (surge u forward, sway v to the left) and
// a yaw rate r, so it carries momentum, slides wide in a turn and needs room to
// stop. Thrust works against water resistance; planing hulls have a drag hump
// at about a third of top speed, after which the bow drops and they fly. The
// rudder needs water flowing past it (a jet ski steers with its jet). Heave,
// pitch and roll follow the same waves as the water the player sees, through a
// buoyancy spring, so small boats bob and leave the water off a crest while a
// carrier barely moves.
import * as T from 'three'
import {onLand,clamp} from './island.js'
import {boats} from './vehicles.js'
import {SEA,sea,waveAt} from './sea.js'
import {shipTop,shipByKey} from './carrier.js'
export {SEA}
export const boatOf=p=>boats[p.boat]||boats[0]
export const isSub=p=>p.type===3&&!!boatOf(p).dives
// The fixed ship in carrier.js this boat entry sails, if any.
export const shipOf=p=>p.type===3&&boatOf(p).ship?shipByKey(boatOf(p).ship):null
const damp=(a,b,k,t)=>a+(b-a)*(1-Math.exp(-k*t))

function clear(x,z,r){
 if(onLand(x,z)||shipTop(x,z))return false
 for(let i=0;i<16;i++){const a=i*Math.PI/8;if(onLand(x+r*Math.cos(a),z+r*Math.sin(a))||onLand(x+r*.5*Math.cos(a),z+r*.5*Math.sin(a))||shipTop(x+r*.6*Math.cos(a),z+r*.6*Math.sin(a)))return false}
 return true
}
const spots=new Map()
// The nearest open water to the boat's home with room for it to turn.
export function mooring(index){
 const b=boats[index]
 if(b.ship){const s=shipByKey(b.ship);return {x:s.x,z:s.z,yaw:s.yaw}}
 if(spots.has(index))return spots.get(index)
 const [hx,hz]=b.home,room=b.len*.75+6
 let found=[hx,hz]
 search:for(let ring=0;ring<9000;ring+=Math.max(25,b.len/2))for(let i=0,n=Math.max(1,Math.ceil(ring/40));i<n;i++){
  const a=i*2*Math.PI/n,x=hx+ring*Math.cos(a),z=hz+ring*Math.sin(a)
  if(clear(x,z,room)){found=[x,z];break search}
 }
 // Point the bow down the longest stretch of water.
 let yaw=0,best=-1
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;let d=0
  while(d<1800&&!onLand(found[0]-Math.sin(a)*d,found[1]-Math.cos(a)*d))d+=30
  if(d>best){best=d;yaw=a}
 }
 const spot={x:found[0],z:found[1],yaw}
 spots.set(index,spot);return spot
}
export function launch(p){
 Object.assign(p,mooring(p.boat),{speed:0,side:0,slip:0,rate:0,pitch:0,bank:0,lean:0,heave:0,roadLift:0,y:SEA,vy:0,
  shaft:0,dive:0,hop:0,hopV:0,clock:0,cruise:false,off:false,air:false,scrub:0,slide:0,brake:0,boost:false,rpm:900,gear:1,throttle:0})
}
// Heights of the sea under the hull: centre, bow, stern, left and right.
function surface(p,b,s,c){
 const half=b.len/2,beam=b.beam
 const bow=waveAt(p.x-s*half*.8,p.z-c*half*.8),stern=waveAt(p.x+s*half*.8,p.z+c*half*.8)
 const left=waveAt(p.x-c*beam,p.z+s*beam),right=waveAt(p.x+c*beam,p.z-s*beam)
 return {mid:(bow+stern+left+right)/4,bow,stern,left,right}
}
// The most a hull leans in a turn, in radians: a jet ski about 23 degrees,
// a planing boat about 11, a big ship 2 to 4.
export const heelLimit=b=>b.len<6?.4:b.planing?.2:b.len>200?.04:b.len>100?.06:.07
export function sail(p,dt,go,turn,boost,dive){
 const b=boatOf(p),half=b.len/2,ship=shipOf(p)
 p.clock=(p.clock||0)+dt
 let u=p.speed,v=p.side||0,r=p.rate||0
 // A jet pump answers quickly. A large shaft takes time to spin down
 // before it can push astern. Both pedals request a stop, never reverse.
 const stop=go===-2,command=stop?0:clamp(go,-1,1)
 const response=b.jet?12:b.planing?5:Math.sqrt(160/b.len)
 p.shaft=damp(p.shaft,command,response,dt)
 const power=stop||Math.abs(p.shaft)<.001?0:p.shaft
 const vmax=b.vmax*(boost&&power>0?1.12:1)
 const x=Math.abs(u)/b.vmax
 // Thrust against water resistance (quadratic, with the planing hump), a
 // little skin friction, and the propeller dragging when the power is off.
 const k=b.accel/(b.vmax*b.vmax)
 const hump=b.planing?1+1.5*Math.exp(-(((x-.34)/.14)**2)):1
 const thrust=power*b.accel*(power<0?.55:1)*(boost&&power>0?1.25:1)
 // Heavy hulls glide on: skin friction per kilogram falls with size.
 let du=thrust-k*hump*u*Math.abs(u)*(b.vmax/vmax)**2-u*(power?.008:.03)*Math.sqrt(Math.min(1,15/b.len))
 if(stop)du-=Math.sign(u)*Math.min(Math.abs(u)/dt,b.accel*1.1)
 // The hull resists sliding sideways; planing hulls much less at speed.
 const loose=b.planing?1-.55*clamp(x,0,1):1
 let dv=-b.grip*loose*v*Math.abs(v)-.35*v
 // Rudder: needs flow. A jet ski turns with its jet even when slow; ships
 // have bow thrusters that turn them slowly at rest.
 const flow=clamp(Math.abs(u)/(b.vmax*.3),0,1)
 // Blend low-speed steering into signed rudder flow across zero speed.
 const low=b.jet?.45*power:b.planing?0:.18
 const bite=Math.sign(u)*flow+low*(1-flow)
 const want=turn*b.turn*bite
 r+=(want-r)*(1-Math.exp(-b.answer*dt))
 // Body-frame motion (as in the car model): the velocity stays put in the
 // world while the hull rotates, which is the slide.
 const before=u
 u+=(du+r*v)*dt
 if(stop&&(before*u<=0||Math.abs(u)<.02))u=0
 v+=(dv-r*u)*dt
 // Turning costs speed through the drag of the hull pushed sideways.
 u-=Math.sign(u)*Math.min(Math.abs(u),Math.abs(r*v)*.25*dt)
 const yaw=p.yaw+r*dt
 const s=Math.sin(yaw),c=Math.cos(yaw)
 const nx=p.x+(-s*u-c*v)*dt,nz=p.z+(-c*u+s*v)*dt
 const end=half*.92
 const blocked=(px,pz)=>onLand(px,pz)||(!(p.dive>6)&&shipTop(px,pz,ship))
 // The stern swings out even when sailing ahead. A submerged hull can
 // pass below surface traffic but still has to stay inside the coastline.
 const bow=blocked(nx-s*end,nz-c*end),stern=blocked(nx+s*end,nz+c*end)
 if(bow||stern||blocked(nx,nz)||blocked(nx-c*b.beam,nz+s*b.beam)||blocked(nx+c*b.beam,nz-s*b.beam)){
  if(Math.hypot(u,v)>3){p.hit++;p.impact=Math.hypot(u,v)}
  u*=-.2;v*=-.3;r*=.5
  // Slide off the bank instead of sticking to it.
  const back=(bow?1:stern?-1:Math.sign(before))*Math.min(.5,12*dt)
  const bx=p.x+s*back,bz=p.z+c*back
  if(!blocked(bx,bz)&&!blocked(bx+s*end,bz+c*end)&&!blocked(bx-s*end,bz-c*end)){
   p.x=bx;p.z=bz
  }
 }else if(Math.abs(nx)<16000&&Math.abs(nz)<16000){p.x=nx;p.z=nz;p.yaw=yaw}
 else{u=0;v=0}
 // Buoyancy: the hull rides a spring on the water under it. Small hulls are
 // stiff and quick and can leave the water; ships are slow and heavy.
 p.dive=b.dives?clamp((p.dive||0)+dive*(5+Math.abs(u)*.35)*dt,0,55):0
 const calm=Math.exp(-p.dive/5)
 const sc=Math.sin(p.yaw),cc=Math.cos(p.yaw)
 const w=surface(p,b,sc,cc)
 const level=SEA+w.mid*calm-p.dive
 const omega=9/Math.sqrt(b.len),zeta=b.len>40?.7:.32
 p.vy=p.vy||0
 if(p.y>level+.02&&b.len<20){
  // Off a crest: falling freely until it lands.
  p.vy-=9.81*dt
  p.air=true
 }else{
  p.vy+=(omega*omega*(level-p.y)-2*zeta*omega*p.vy)*dt
  p.air=false
 }
 p.y+=p.vy*dt
 if(!Number.isFinite(p.y)){p.y=level;p.vy=0}
 p.y=Math.max(p.y,level-1.5)
 // Trim: the bow climbs on the hump and settles once planing; squat when
 // accelerating. Waves pitch and roll the hull along its length and beam.
 const trim=b.planing?.13*Math.exp(-(((x-.34)/.18)**2))+.03*clamp(x,0,1):0
 const waveP=Math.atan2(w.bow-w.stern,b.len*.8)*calm
 // p.bank > 0 rolls the port (left) side down, as for the aircraft: the hull
 // lies along the water, so higher water on the right lowers the left side.
 const waveR=Math.atan2(w.right-w.left,b.beam*2)*.7*calm
 // A turn (r > 0 is to the left) leans planing hulls into it (heel > 0) and
 // heels ships a little out of it (heel < 0), up to a realistic angle.
 const lean=clamp(clamp(r*u/9.81,-1,1)*b.heel,-heelLimit(b),heelLimit(b))
 const air=p.air?p.vy*.02:0
 p.pitch=damp(p.pitch||0,waveP+trim+(b.dives?-dive*.12:0)+air+clamp(du,-3,3)*.004,b.len>40?1.5:4,dt)
 p.bank=damp(p.bank||0,waveR+lean,b.len>40?1.2:3.5,dt)
 p.speed=u;p.side=v;p.rate=r
 p.slip=Math.abs(u)>2?-Math.atan2(v,Math.abs(u)):0
 p.lean=0;p.heave=0;p.roadLift=0;p.ax=du;p.off=false
 p.throttle=damp(p.throttle||0,Math.abs(power),5,dt)
 p.rpm=damp(p.rpm||900,900+Math.abs(u)/b.vmax*5200+p.throttle*900,6,dt)
 p.redline=7200;p.gear=1;p.brake=+stop
 // A carrier being sailed carries its deck, wires and catapults with it.
 if(ship){ship.x=p.x;ship.z=p.z;ship.yaw=p.yaw}
}

// A fading ribbon of foam behind the stern. Each row across it runs from
// clear water at the edges to foam in the middle, rides the swell just above
// the water the player sees, and the first row is always at the stern. It
// fades with age and along its length, so it never ends in a hard edge.
export function wake(scene){
 const N=70,K=5,profile=[0,.9,.7,.9,0],across=[-1,-.5,0,.5,1]
 const pos=new Float32Array(N*K*3),col=new Float32Array(N*K*4),index=[]
 for(let i=0;i<N-1;i++)for(let k=0;k<K-1;k++){
  const a=i*K+k,b=a+1,c=a+K,d=c+1
  index.push(a,c,b,b,c,d)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(index)
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
 geo.setAttribute('color',new T.BufferAttribute(col,4).setUsage(T.DynamicDrawUsage))
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}))
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=95;scene.add(mesh)
 let trail=[],owner=-1
 return (p,dt)=>{
  if(p.type!==3){mesh.visible=false;trail=[];return}
  if(owner!==p.boat){owner=p.boat;trail=[]}
  const b=boatOf(p),s=Math.sin(p.yaw),c=Math.cos(p.yaw),x=p.x+s*b.len*.45,z=p.z+c*b.len*.45
  const force=p.dive<2?Math.min(1,Math.abs(p.speed)/b.vmax*1.5):0
  if(trail.length&&Math.hypot(trail[0].x-x,trail[0].z-z)>400)trail=[]
  for(const q of trail)q.age+=dt
  if(Math.abs(p.speed)>1.5&&p.dive<2&&(!trail.length||Math.hypot(trail[0].x-x,trail[0].z-z)>b.len*.22+1))
   trail.unshift({x,z,c,s,age:0,force})
  trail.length=Math.min(trail.length,N-1)
  while(trail.length&&trail.at(-1).age>14)trail.pop()
  // The stern itself, then the points it has left behind.
  const rows=trail.length?[{x,z,c,s,age:0,force},...trail]:[]
  mesh.visible=rows.length>1
  for(let i=0;i<N;i++){
   const q=rows[Math.min(i,rows.length-1)]
   if(!q)break
   const w=b.beam*.7+q.age*(1.2+b.beam*.22),a=i<rows.length?.62*q.force*Math.max(0,1-q.age/14)**1.5*(1-i/(N-1))**1.3:0
   for(let k=0;k<K;k++){
    const px=q.x+q.c*w*across[k],pz=q.z-q.s*w*across[k]
    pos.set([px,SEA+waveAt(px,pz)+.3,pz],(i*K+k)*3)
    col.set([.93,.97,1,a*profile[k]],(i*K+k)*4)
   }
  }
  geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
 }
}
