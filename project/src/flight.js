import {sportJet} from './vehicles.js'
import {sportFlight} from './aerobatics.js'
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const approach=(x,y,k,t)=>x+(y-x)*(1-Math.exp(-k*t))
const curve=(x,l,h)=>{let t=clamp((x-l)/(h-l),0,1);return t*t*(3-2*t)}
// A coordinated 3D point-mass model. Wing loading is weight / area (Pa).
// The flight director requests lift, not a position change. Pitch and turn
// response emerge from available lift, energy, bank and the angle of attack.
const liner={loading:3810,slope:3.48,peak:1.34,cd:.036,k:.148,thrust:5.55,
 bank:.94,roll:2.35,maxG:2.35,minG:-.69,pitch:.29,rate:.122,trim:.52}
const widebody={loading:3530,slope:4.6,peak:1.62,cd:.026,k:.102,thrust:4.7,
 bank:.66,roll:1.83,maxG:1.98,minG:.05,pitch:.22,rate:.094,trim:.47}
const gravity=9.81
export function wings(p,dt,power,turn,up,obstacle,roll=0,level=false){
 if(sportJet(p))return sportFlight(p,dt,power,turn,up,obstacle,roll,level)
 const c=p.plane===3?widebody:liner
 const v=Math.max(1,p.speed),gamma=p.flightPath
 const rho=1.225*Math.exp(-Math.max(0,p.y)/9900)
 const pressure=.5*rho*v*v/c.loading
 const clearance=p.y-obstacle
 const stallSpeed=Math.sqrt(2*c.loading/(rho*c.peak))
 const authority=curve(v/stallSpeed,.75,1.45)
 if(!p.returning)p.lever=clamp(p.lever+power*dt*.42,.03,1)
 // Reserve room for a pull-out. Automatic recovery does not move the lever.
 const descent=Math.max(0,-p.climb)
 const room=121*(1-curve(v/stallSpeed,1.16,1.42))+23+descent*1.05+descent*descent/21
 const safe=p.gearDown?0:1-curve(clearance,room,room+35)
 p.recovery=safe>.35
 const slow=1-curve(v/stallSpeed,1,1.27)
 const auto=p.returning?clamp(c.trim+(119-v)*.018,.08,.87):p.lever
 const powerSetting=Math.max(auto,safe*(.49+.51*slow))
 p.throttle=approach(p.throttle,powerSetting,p.plane===3?.72:.94,dt)
 p.brakeAir=approach(p.brakeAir,(p.returning&&v>127)||(!p.returning&&power<0&&p.lever<.25&&safe<.1)?1:0,3,dt)
 const rollCmd=turn*(p.gearDown?.36:c.bank)*(.48+.52*authority)*(1-(p.returning?.28:.7)*safe)
 p.rollRate+=dt*((rollCmd-p.bank)*c.roll*c.roll-1.81*c.roll*p.rollRate)
 p.bank=clamp(p.bank+clamp(p.rollRate,-1.94,1.94)*dt,-1.32,1.32)
 const cos=Math.cos(p.bank),sin=Math.sin(p.bank)
 const ceiling=curve(p.y,1050,1150)
 // With gear extended, trim to the current glide angle when the pilot
 // releases pitch. Small inputs correct the slope without levelling it.
 const aim=p.gearDown?clamp(gamma+up*.041,-.24,.23):clamp(up*c.pitch+(p.returning?.17*safe:0),-c.pitch+safe*(c.pitch+.23),c.pitch*(1-ceiling)-.09*ceiling)
 const command=clamp((aim-gamma)*1.45,-c.rate,c.rate)
 const load=clamp((Math.cos(gamma)+command*v/gravity)/cos,c.minG,c.maxG)
 const critical=c.peak/c.slope
 const protection=slow*safe
 const target=clamp(load/Math.max(.01,pressure)/c.slope,-.81*critical,critical*(1.28-.34*safe-.14*protection))
 p.alpha=approach(p.alpha,target,5.2,dt)
 const separation=curve(p.alpha/critical,1,1.31)
 const cl=Math.min(c.peak,p.alpha*c.slope)*(1-.32*separation)
 p.stall=separation>.11&&v<stallSpeed*1.52
 p.loadG=pressure*cl
 const drag=gravity*pressure*(c.cd+c.k*cl*cl+.18*separation+.129*p.brakeAir+(p.gearDown?.035:0))
 const thrust=(c.thrust*p.throttle**2+(p.boost?2.4:0))*rho/1.225
 const acceleration=thrust-drag-gravity*Math.sin(gamma)
 p.speed=Math.max(1,v+acceleration*dt)
 p.ax=approach(p.ax,acceleration,5,dt)
 p.flightPath=clamp(gamma+gravity*(p.loadG*cos-Math.cos(gamma))*dt/v,-1.12,1.12)
 p.rate=gravity*p.loadG*sin/Math.max(1,v*Math.cos(gamma))
 p.yaw+=p.rate*dt
 const attitude=p.flightPath+(p.alpha-(p.gearDown?(p.plane===3?.116:.15):.042))*cos
 p.pitchRate=(attitude-p.pitch)/dt;p.pitch=attitude
 const dist=dt*p.speed*Math.cos(p.flightPath)
 p.x-=Math.sin(p.yaw)*dist;p.z-=Math.cos(p.yaw)*dist
 p.climb=Math.sin(p.flightPath)*p.speed
 p.y+=p.climb*dt
 if(p.y>=1540){p.y=1540;p.flightPath=Math.min(p.flightPath,0);p.climb=Math.min(0,p.climb)}
}
