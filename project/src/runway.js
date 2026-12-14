import {sportJet,craft,isHeli} from './vehicles.js'
import {alignJet} from './aerobatics.js'
import {inside,nearby,clamp,data} from './island.js'

// Compressed game geography. All runway distances below are metres.
const [ax,az]=data.airport||[3550,-2110]
export const airport={x:ax,z:az,yaw:Math.PI*.75,half:1050,width:54}
const s=Math.sin(airport.yaw),c=Math.cos(airport.yaw)
const sport={height:1.96,rotate:56,final:67,accel:16,max:96,brake:10.6}
export const runwayData=p=>sportJet(p)?sport:isHeli(p)?craft(p).perf:craft(p).runway
function align(p){
 if(sportJet(p))alignJet(p)
 else{p.frame=null;p.climb=p.speed*Math.sin(p.flightPath)}
}
export function runwayPoint(along,side=0){
 return {x:airport.x-along*s+side*c,z:airport.z-along*c-side*s}
}
export function strip(x,z){
 const dx=x-airport.x,dz=z-airport.z
 return {along:-dx*s-dz*c,side:dx*c-dz*s}
}
export function startRun(p,mode){
 const cfg=runwayData(p),land=mode==='approach'
 if(isHeli(p)){
  // Helipad start, or a hover above the field to practise the touchdown.
  Object.assign(p,runwayPoint(-airport.half+95),{runwayStart:mode,gearDown:false,grounded:!land,crashed:false,
   speed:0,side:0,climb:0,rate:0,yaw:airport.yaw,bank:0,pitch:0,flightPath:0,alpha:0,y:cfg.height+(land?60:0),
   lever:0,throttle:0,cruise:false,off:false,warning:'',fuel:1,frame:null,rotor:land?1:.15})
  return
 }
 const speed=land?cfg.final:0
 const throttle=land?(sportJet(p)?.24:cfg.power):0
 Object.assign(p,runwayPoint(-airport.half+(land?-750:95)),{
  runwayStart:mode,gearDown:true,grounded:!land,crashed:false,speed,
  yaw:airport.yaw,bank:0,y:cfg.height+(land?49:0),flightPath:land?-.052:0,
  alpha:land?(sportJet(p)?.105:cfg.alpha):0,lever:throttle,throttle,
  cruise:false,off:false,warning:'',fuel:1
 })
 align(p)
}
export function impact(p){
 p.hit++;p.impact=Math.max(12,p.speed);p.speed=p.throttle=p.lever=p.climb=0
 p.crashed=true;p.boost=false;p.grounded=false;p.warning='IMPACT  ·  R  RETRY'
}
export function roof(x,z){
 let height=0
 for(const b of nearby(x,z))
  if(b.h>height&&x>b.l&&x<b.r&&z>b.k&&z<b.f&&inside(b.poly,x,z))height=b.h
 return height
}
export function taxi(p,dt,power,turn,pull){
 const cfg=runwayData(p)
 p.lever=power<0?0:clamp(p.lever+power*dt*.85,0,1)
 p.throttle+=(p.lever-p.throttle)*(1-Math.exp(-dt*(sportJet(p)?3.6:1.1)))
 p.ax=power<0?-cfg.brake:cfg.accel*p.throttle**2-.27-.00015*p.speed**2
 p.speed=Math.max(0,p.speed+dt*p.ax)
 p.rate+=(turn*clamp(p.speed*.065,0,.53)/(1+.002*p.speed**2)-p.rate)*(1-Math.exp(-dt*6))
 p.yaw+=p.rate*dt
 p.x-=p.speed*dt*Math.sin(p.yaw);p.z-=p.speed*dt*Math.cos(p.yaw)
 align(p)
 const {along,side}=strip(p.x,p.z)
 if(Math.abs(side)>airport.width/2||Math.abs(along)>airport.half){impact(p);return}
 p.warning=p.speed>=cfg.rotate?'ROTATE  ·  '+(p.aircraftPitch?'↓':'↑'):p.speed<1?'W  ·  THROTTLE':'RABAT–SALÉ  ·  '+Math.round(airport.half-along)+' M LEFT'
 if(pull>0&&p.speed>=cfg.rotate){
  p.grounded=false;p.flightPath=.045;p.alpha=sportJet(p)?.17:.215;p.y+=.015;p.warning=''
  alignJet(p)
 }
}
export function contactAir(p){
 const cfg=runwayData(p)
 const {along,side}=strip(p.x,p.z)
 const runway=Math.abs(along)<=airport.half&&Math.abs(side)<=airport.width/2
 const base=roof(p.x,p.z),height=p.y-(p.gearDown?cfg.height:sportJet(p)?.74:4)
 if(height<=base){
  if(!base&&runway&&p.gearDown&&Math.abs(p.bank)<(sportJet(p)?.29:.13)&&p.climb>=-5.8&&p.speed<cfg.max&&
     Math.abs(Math.sin(p.yaw-airport.yaw))<.24&&Math.abs(p.flightPath)<.16){
   Object.assign(p,{grounded:true,y:cfg.height,lever:0,alpha:0,bank:0,pitch:0,flightPath:0,
    climb:0,rate:0,rollRate:0,pitchRate:0,stall:false,brakeAir:0,loadG:1,throttle:0,warning:''})
   align(p)
  }else{p.y=Math.max(p.y,base+.74);impact(p)}
  return
 }
 // Warnings never change attitude, power or speed.
 const final=p.gearDown&&Math.abs(side)<40&&Math.abs(along)<airport.half+1300&&Math.abs(Math.sin(p.yaw-airport.yaw))<.24
 let urgent=p.climb<0&&height-base<-p.climb*2.3&&(!final||p.climb< -5.8||p.speed>=cfg.max||Math.abs(p.bank)>(sportJet(p)?.29:.13))
 if(!urgent&&p.y<150){
  const v=p.speed*Math.cos(p.flightPath)
  for(const t of [.3,.6,1,1.5]){
   const top=roof(p.x-Math.sin(p.yaw)*v*t,p.z-Math.cos(p.yaw)*v*t)
   if(top>0&&height+p.climb*t<top+4){urgent=true;break}
  }
 }
 p.warning=urgent?'PULL UP':p.stall?'STALL':!final&&height-base<24?'LOW ALTITUDE':''
}
