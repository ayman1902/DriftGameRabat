// SI units. Positive yaw, steering and lateral speed point to the driver's left.
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
export {wings} from './flight.js'
export {neutral,wheels} from './roadPhysics.js'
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
 const forward=Math.sign(p.speed)*Math.sqrt(Math.max(0,p.speed**2-p.side**2))
 const longitudinal=-nx*f-nz*g,lateral=-nx*g+nz*f,other=-nx*h-nz*k
 const closing=other*a.v-longitudinal*forward-lateral*p.side
 if(closing>0){
  const portion=bike?.84:.53,impulse=closing*1.12*portion
  const u=forward+longitudinal*impulse,v=p.side+lateral*impulse
  p.side=clamp(v,-Math.abs(u)*1.23,Math.abs(u)*1.23)
  p.speed=Math.sign(u)*Math.hypot(u,p.side)
  a.v=clamp(a.v-other*closing*1.12*(1-portion),0,24)
  if(closing>3.4){p.hit++;p.impact=closing}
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
