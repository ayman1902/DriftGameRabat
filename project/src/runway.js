import {alignJet} from './aerobatics.js'
import {inside,nearby,clamp} from './island.js'

// Compressed game geography. All runway distances below are metres.
export const airport={x:3550,z:-2110,yaw:Math.PI*.75,half:1050,width:54}
const s=Math.sin(airport.yaw),c=Math.cos(airport.yaw)
export const rideHeight=1.96
export function runwayPoint(along,side=0){
 return {x:airport.x-along*s+side*c,z:airport.z-along*c-side*s}
}
export function strip(x,z){
 const dx=x-airport.x,dz=z-airport.z
 return {along:-dx*s-dz*c,side:dx*c-dz*s}
}
export function startRun(p,mode){
 const land=mode==='approach',speed=land?67:0
 Object.assign(p,runwayPoint(-airport.half+(land?-750:95)),{
  runwayStart:mode,gearDown:true,grounded:!land,crashed:false,speed,
  yaw:airport.yaw,bank:0,y:rideHeight+(land?49:0),flightPath:land?-.052:0,
  alpha:land?.105:0,lever:land?.24:0,throttle:land?.24:0,
  cruise:false,off:false,warning:'',fuel:1
 })
 alignJet(p)
}
function impact(p){
 p.hit++;p.impact=Math.max(12,p.speed);p.speed=p.throttle=p.lever=p.climb=0
 p.crashed=true;p.boost=false;p.grounded=false;p.warning='IMPACT  ·  R  RETRY'
}
function roof(x,z){
 let height=0
 for(const b of nearby(x,z))
  if(b.h>height&&x>b.l&&x<b.r&&z>b.k&&z<b.f&&inside(b.poly,x,z))height=b.h
 return height
}
export function taxi(p,dt,power,turn,pull){
 p.lever=power<0?0:clamp(p.lever+power*dt*.85,0,1)
 p.throttle+=(p.lever-p.throttle)*(1-Math.exp(-dt*3.6))
 p.ax=power<0?-10.6:16*p.throttle**2-.48-.00031*p.speed**2
 p.speed=Math.max(0,p.speed+dt*p.ax)
 p.rate+=(turn*clamp(p.speed*.065,0,.53)/(1+.002*p.speed**2)-p.rate)*(1-Math.exp(-dt*6))
 p.yaw+=p.rate*dt
 p.x-=p.speed*dt*Math.sin(p.yaw);p.z-=p.speed*dt*Math.cos(p.yaw)
 alignJet(p)
 const {along,side}=strip(p.x,p.z)
 if(Math.abs(side)>airport.width/2||Math.abs(along)>airport.half){impact(p);return}
 p.warning=p.speed>=56?'ROTATE  ·  '+(p.aircraftPitch?'↓':'↑'):p.speed<1?'W  ·  THROTTLE':'RABAT–SALÉ  ·  '+Math.round(airport.half-along)+' M LEFT'
 if(pull>0&&p.speed>=56){
  p.grounded=false;p.flightPath=.045;p.alpha=.17;p.y+=.015;p.warning=''
  alignJet(p)
 }
}
export function contactAir(p){
 const {along,side}=strip(p.x,p.z)
 const runway=Math.abs(along)<=airport.half&&Math.abs(side)<=airport.width/2
 const base=roof(p.x,p.z),height=p.y-(p.gearDown?rideHeight:.74)
 if(height<=base){
  if(!base&&runway&&p.gearDown&&Math.abs(p.bank)<.29&&p.climb>=-5.8&&p.speed<96&&
     Math.abs(Math.sin(p.yaw-airport.yaw))<.24&&Math.abs(p.flightPath)<.16){
   Object.assign(p,{grounded:true,y:rideHeight,lever:0,alpha:0,bank:0,pitch:0,flightPath:0,
    climb:0,rate:0,rollRate:0,pitchRate:0,stall:false,brakeAir:0,loadG:1,throttle:0,warning:''})
   alignJet(p)
  }else{p.y=Math.max(p.y,base+.74);impact(p)}
  return
 }
 // Warnings never change attitude, power or speed.
 const final=p.gearDown&&Math.abs(side)<40&&Math.abs(along)<airport.half+1300&&Math.abs(Math.sin(p.yaw-airport.yaw))<.24
 let urgent=p.climb<0&&height-base<-p.climb*2.3&&(!final||p.climb< -5.8||p.speed>=96||Math.abs(p.bank)>.29)
 if(!urgent&&p.y<150){
  const v=p.speed*Math.cos(p.flightPath)
  for(const t of [.3,.6,1,1.5]){
   const top=roof(p.x-Math.sin(p.yaw)*v*t,p.z-Math.cos(p.yaw)*v*t)
   if(top>0&&height+p.climb*t<top+4){urgent=true;break}
  }
 }
 p.warning=urgent?'PULL UP':p.stall?'STALL':!final&&height-base<24?'LOW ALTITUDE':''
}
