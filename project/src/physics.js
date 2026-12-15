// SI units. Positive yaw, steering and lateral speed point to the driver's left.
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
export {wings} from './flight.js'
export {neutral,wheels} from './roadPhysics.js'
import {massOf,inertiaOf} from './roadPhysics.js'
const trafficMass=1300,trafficInertia=1.9
// Oriented body contacts. Share the closing impulse between cars, preserving
// motion parallel to the contact so a sideswipe costs less than a direct hit.
export function contact(p,a,x,z){
 const dx=x-a.x,dz=z-a.z
 if(dx*dx+dz*dz>27)return
 const f=Math.sin(p.yaw),g=Math.cos(p.yaw),h=Math.sin(a.yaw),k=Math.cos(a.yaw)
 const bike=p.type===1,w=bike?.4:.94,l=bike?1.06:2.18
 let depth=Infinity,nx,nz
 for(const [u,v] of [[g,-f],[f,g],[k,-h],[h,k]]){
  const proj=dx*u+dz*v
  const gap=w*Math.abs(g*u-f*v)+l*Math.abs(f*u+g*v)+.89*Math.abs(k*u-h*v)+2.15*Math.abs(h*u+k*v)-Math.abs(proj)
  if(gap<=0)return
  if(gap<depth){depth=gap;nx=proj<0?-u:u;nz=proj<0?-v:v}
 }
 // Both bodies as they move over the ground.
 const forward=Math.sign(p.speed)*Math.sqrt(Math.max(0,p.speed**2-p.side**2))
 let px=-forward*f-p.side*g,pz=-forward*g+p.side*f
 let ax=a.free?a.free.vx:-a.v*h,az=a.free?a.free.vz:-a.v*k
 const closing=(ax-px)*nx+(az-pz)*nz
 if(closing>0){
  // One impulse shared by weight. Off-centre blows also spin both cars.
  const mp=massOf(p),ip=inertiaOf(p),cx=(x+a.x)/2,cz=(z+a.z)/2
  const tp=(cz-z)*nx-(cx-x)*nz,ta=(cz-a.z)*nx-(cx-a.x)*nz
  const e=closing>4?.22:.05
  const j=(1+e)*closing/(1/mp+1/trafficMass+tp*tp/(mp*ip)+ta*ta/(trafficMass*trafficInertia))
  px+=nx*j/mp;pz+=nz*j/mp;ax-=nx*j/trafficMass;az-=nz*j/trafficMass
  const u=-(px*f+pz*g),v=-px*g+pz*f
  p.side=clamp(v,-Math.abs(u)*1.23,Math.abs(u)*1.23)
  p.speed=(Math.sign(u)||1)*Math.hypot(u,p.side)
  p.rate=clamp((p.rate||0)+tp*j/(mp*ip),-2.6,2.6)
  if(a.free||closing>2.2){
   // Knocked out of its lane: it slides on its own until it settles.
   a.free=a.free||{vx:0,vz:0,w:0}
   Object.assign(a.free,{vx:ax,vz:az,t:0})
   a.free.w=clamp(a.free.w-ta*j/(trafficMass*trafficInertia),-5,5)
   a.v=Math.hypot(ax,az)
  }else a.v=clamp(-(ax*h+az*k),0,24)
  if(closing>3.4){p.hit++;p.impact=closing;p.stun=Math.min(1,closing/10)}
 }
 return {x:x+nx*(depth+.012),z:z+nz*(depth+.012)}
}

export function scoreSlide(p,dt,collision){
 if(collision){
  p.drift=p.slide=p.slip=p.combo=p.points=p.grace=p.chain=0
  return
 }
 const yaw=Math.abs(p.slip)
 if(p.slide&&p.speed>7&&yaw>.24&&!p.off){
   const side=Math.sign(p.slip)
   if(p.chain!==side)p.combo=Math.min(5,p.combo+1)
   p.chain=side;p.grace=1.7
   p.points+=dt*yaw*p.speed*9*p.combo
 }else if(p.grace>0){
   p.grace-=dt
   if(p.grace<=0){
    const result=Math.floor(p.points)
    p.best=Math.max(p.best||0,result)
    p.points=p.chain=p.combo=0
    return result
   }
 }
}
