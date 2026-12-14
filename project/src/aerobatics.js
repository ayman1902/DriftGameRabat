import {Quaternion,Vector3,Euler} from 'three'

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
const normal=new Vector3(),right=new Vector3(),forward=new Vector3()
const delta=new Quaternion(),euler=new Euler(0,0,0,'YXZ')
const g=9.81
export function setAcro(p,enable){
 if(enable&&p.type===2&&!p.plane&&!p.returning){
  // Follow the velocity frame through vertical flight without converting
  // angles back into control axes at either pole.
  p.frame=new Quaternion().setFromEuler(euler.set(p.flightPath,p.yaw,p.bank))
  p.acro=true;p.rollRate=0;p.pitchRate=0
 }else{
  p.acro=false;p.frame=null;p.rollRate=0
  p.bank=clamp(p.bank,-1.31,1.31)
 }
}
export function aerobatics(p,dt,power,turn,up,floor){
 const q=p.frame
 const v=Math.max(1,p.speed)
 const rho=1.225*Math.exp(-p.y/9900),pressure=.5*rho*v*v/1640
 const authority=clamp((v-38)/51,.17,1)
 const protection=p.y-floor<Math.max(10,-p.climb*.36)
 if(p.returning||protection||p.y>1500||v<46){
  setAcro(p,false)
  p.recovery=protection
  return false
 }
 p.recovery=false
 p.lever=clamp(p.lever+power*dt*.48,.03,1)
 p.throttle=damp(p.throttle,p.lever,2.2,dt)
 p.brakeAir=damp(p.brakeAir,power<0&&p.lever<.22?1:0,4,dt)
 right.set(1,0,0).applyQuaternion(q)
 normal.set(0,1,0).applyQuaternion(q)
 forward.set(0,0,-1).applyQuaternion(q)
 // Resolve gravity on all three rotating axes. At the top of a loop,
 // gravity helps the turn. At the bottom it consumes part of the load.
 const maxLift=Math.min(8.2,pressure*1.55)
 const goal=normal.y+up*v*(up>0?.74:.52)*authority/g
 const load=clamp(goal,-Math.min(4.35,maxLift*.74),maxLift)
 p.alpha=damp(p.alpha,load/(pressure*5.15),10,dt)
 p.loadG=clamp(pressure*5.15*p.alpha,-4.4,8.3)
 p.stall=goal>maxLift&&v<68
 p.rollRate=damp(p.rollRate,turn*2.62*authority,7.7,dt)
 p.pitchRate=(p.loadG-normal.y)*g/v
 const yawRate=right.y*g/v
 delta.setFromEuler(euler.set(p.pitchRate*dt,yawRate*dt,p.rollRate*dt))
 q.multiply(delta).normalize()
 const cl=p.loadG/pressure
 const drag=g*pressure*(.041+.067*cl*cl+.121*p.brakeAir)
 const thrust=(18.6*p.throttle**2+(p.boost?8.6:0))*rho/1.225
 p.ax=thrust-drag-g*forward.y
 p.speed=Math.max(1,v+p.ax*dt)
 forward.set(0,0,-1).applyQuaternion(q)
 euler.setFromQuaternion(q,'YXZ')
 p.yaw=euler.y;p.bank=euler.z;p.flightPath=euler.x;p.pitch=euler.x
 p.x+=forward.x*p.speed*dt;p.z+=forward.z*p.speed*dt
 p.climb=forward.y*p.speed;p.y+=p.climb*dt
 return true
}
