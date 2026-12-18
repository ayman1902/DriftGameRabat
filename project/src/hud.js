import {airport,strip} from './runway.js'
import {lineup,vehicleIndex,sportJet,isHeli,boats,craft} from './vehicles.js'
import {settings,speedOf} from './settings.js'
import {atlas,routeLine,miniTarget,guidance} from './navigation.js'
import {roads,blocks,places,onLand,district,lands,bounds,data,lotX,lotZ,driveway,clips} from './island.js'
const clipCount=m=>{let n=0;for(;m;m&=m-1)n++;return n}
export const $=id=>document.getElementById(id)
const ctx=$('map').getContext('2d'),big=$('atlas').getContext('2d')
// One picture of the whole city for the big map, and a sharp one of the
// streets around the driver for the minimap, redrawn as they move on.
const tile=document.createElement('canvas'),close=document.createElement('canvas')
const [l,k,r,f]=bounds,width=r-l,height=f-k
const scale=Math.min(3072/width,3072/height),SPAN=1400
tile.width=Math.ceil(width*scale);tile.height=Math.ceil(height*scale)
close.width=close.height=SPAN
let middle=null
const boxes=new Map()
function extent(poly){
 let box=boxes.get(poly)
 if(!box){
  box=[Infinity,Infinity,-Infinity,-Infinity]
  for(let i=0;i<poly.length;i+=2){
   box[0]=Math.min(box[0],poly[i]);box[1]=Math.min(box[1],poly[i+1])
   box[2]=Math.max(box[2],poly[i]);box[3]=Math.max(box[3],poly[i+1])
  }
  boxes.set(poly,box)
 }
 return box
}
function paintMap(canvas,x,z,scale,view){
 const m=canvas.getContext('2d')
 m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,canvas.width,canvas.height)
 m.setTransform(scale,0,0,scale,-x*scale,-z*scale)
 const seen=poly=>{
  if(!view)return true
  const [a,b,c,d]=extent(poly)
  return c>view[0]&&a<view[2]&&d>view[1]&&b<view[3]
 }
 function path(q){
  m.beginPath()
  for(let i=0;i<q.length;i+=2)m.lineTo(q[i],q[i+1])
 }
 m.fillStyle='#253344'
 for(const q of lands){path(q);m.fill()}
 m.fillStyle='#355247'
 for(const q of data.parks)if(seen(q)){path(q);m.fill()}
 m.fillStyle='#354356'
 for(const b of blocks)if(seen(b.poly)){path(b.poly);m.fill()}
 m.fillStyle='#907050';m.fillRect(lotX-116,lotZ-94,232,188)
 m.strokeStyle=m.fillStyle;m.lineWidth=14;path(driveway.slice(0,2).flat());m.stroke()
 m.fillStyle='#ffcf3a';for(const [u,v] of clips)m.fillRect(u-5,v-5,10,10)
 m.lineJoin='round';m.lineCap='round'
 for(const road of roads)if(seen(road.poly)){
  m.strokeStyle=road.w<8?'#697582':'#b8c0c7';m.lineWidth=road.w
  path(road.poly);m.stroke()
 }
 m.strokeStyle='#ffc16b';m.lineWidth=11;path(data.loop);m.stroke()
}
export function drawMap(){paintMap(tile,l,k,scale)}
function around(p){
 if(middle&&Math.hypot(p.x-middle[0],p.z-middle[1])<260)return
 middle=[p.x,p.z]
 const x=p.x-SPAN/2,z=p.z-SPAN/2
 paintMap(close,x,z,1,[x,z,x+SPAN,z+SPAN])
}
function arrow(ctx,s){
 ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.8,s);ctx.lineTo(0,s*.65);ctx.lineTo(-s*.8,s);ctx.closePath()
 ctx.strokeStyle='#142333';ctx.lineWidth=s*.26;ctx.stroke()
 ctx.fillStyle='#58ffe9';ctx.fill()
}
export function map(p,full=false){
 if(full){atlas(p,tile);return}
 const c=ctx,s=p.type===2?.31:.98
 c.clearRect(0,0,400,400)
 c.save();c.translate(200,200);c.rotate(p.yaw);c.scale(s,s);c.translate(-p.x,-p.z)
 c.fillStyle='#13526b';c.fillRect(-9000,-9000,18000,18000)
 c.drawImage(tile,l,k,width,height)
 // On the ground the sharp local picture sits on top of the overview.
 if(p.type!==2){around(p);c.drawImage(close,middle[0]-SPAN/2,middle[1]-SPAN/2,SPAN,SPAN)}
 if(p.type===2){
  c.save();c.translate(airport.x,airport.z);c.rotate(-airport.yaw)
  c.fillStyle='#94ffdb';c.fillRect(-27,-airport.half,54,airport.half*2)
  c.fillStyle='#354356';c.fillRect(-20,-airport.half,40,airport.half*2)
  c.restore()
 }
 routeLine(c,p,10/s)
 c.restore();c.save();c.translate(200,200)
 if(p.type===2&&Math.hypot(p.x-airport.x,p.z-airport.z)*s>175){
  const a=p.yaw+Math.atan2(airport.x-p.x,p.z-airport.z)
  c.save();c.translate(155*Math.sin(a),-155*Math.cos(a))
  c.textAlign='center';c.font='bold 24px Arial';c.fillStyle='#94ffdb';c.fillText('RBA',0,8);c.restore()
 }
 miniTarget(c,p,s)
 {
  arrow(c,23);c.rotate(p.yaw);c.translate(0,-167);c.rotate(-p.yaw)
  c.textAlign='center';c.fillStyle='white';c.font='bold 30px Arial';c.fillText('N',0,10)
 }
 c.restore()
}
function climbOffset(p){return Math.max(-53,Math.min(53,p.flightPath*126))}
export function hud(p){
 let v=speedOf(p.speed),fly=p.type===2
 const heli=fly&&isHeli(p),afloat=p.type===3
 // Boats read in knots; only cars, the bike and the fighters have a boost.
 if(afloat)v=Math.round(Math.abs(p.speed)*1.944)
 $('unit').textContent=afloat?'KN':settings.units==='mph'?'MPH':'KM/H'
 $('local').style.visibility=settings.minimap?'':'hidden'
 $('hud').dataset.big=settings.bigHud
 $('num').textContent=String(v).padStart(3,'0')
 $('gear').textContent=fly?'✈':p.speed<-.3?'R':p.brakeHold?'B':p.manual?'M'+p.gear:v===0?'N':p.gear
 const name=lineup[vehicleIndex(p)][0].toUpperCase()
 $('stat').textContent=name+(heli?'   •   ALT '+Math.round(p.y)+' M':fly?'   •   THR '+Math.round(p.lever*100)+'%   •   ALT '+Math.round(p.y)+' M':'   •   '+(p.wheelie>.06?'WHEELIE  ·  '+Math.round(p.wheelie*57.3)+'°':p.type===3?(p.dive>2?'DEPTH '+Math.round(p.dive)+' M':p.boost?'FULL POWER':'HDG '+String(Math.round(((-p.yaw*180/Math.PI)%360+360)%360)%360).padStart(3,'0')+'°'):p.brakeHold||p.type===1&&p.brake?'BRAKING':p.brake?'HANDBRAKE':p.off?'OFF ROAD':Math.round(p.rpm/10)*10+' RPM'))
 $('tach').hidden=fly
 $('tachbar').style.width=100*p.rpm/p.redline+'%'
 $('tachbar').style.background=p.rpm>p.redline*.9?'#ff4878':'#fff'
 $('flight').hidden=!fly
 const info=$('airInfo')
 info.hidden=!fly||p.crashed
 if(heli&&!info.hidden)info.textContent=(p.grounded?'LANDED   ·   SPACE  LIFT OFF':'SPACE UP   ·   SHIFT DOWN   ·   '+p.climb.toFixed(1)+' M/S')
 if(!info.hidden&&!heli){
  const {along,side}=strip(p.x,p.z)
  const near=Math.abs(along)<2400&&Math.abs(side)<420
  const offset=side*Math.cos(p.yaw-airport.yaw)
  const line=Math.abs(offset)<3?'CENTER':Math.round(Math.abs(side))+' M '+(offset>0?'RIGHT':'LEFT')
  info.textContent=p.grounded?'GEAR DOWN   ·   S BRAKE   ·   '+(p.aircraftPitch?'↓':'↑')+' LIFT':
   p.gearDown&&near?'GEAR DOWN   ·   '+line+'   ·   '+p.climb.toFixed(1)+' M/S':
   'RBA '+(Math.hypot(p.x-airport.x,p.z-airport.z)/1000).toFixed(1)+' KM   ·   V GEAR '+(p.gearDown?'DOWN':'UP')
 }
 if(fly){
  $('horizon').style.transform='translateY('+climbOffset(p)+'px) rotate('+p.bank+'rad)'
  const energy=$('energy')
  energy.hidden=craft(p).kind!=='fighter'||p.grounded||p.crashed||!!p.warning
  if(!energy.hidden){
   const rate=Math.round(p.energyRate)
   energy.textContent='ENERGY '+(rate>0?'+':'')+rate+' M/S'
   energy.classList.toggle('loss',rate< -2)
  }
  $('flightState').classList.toggle('critical',!!p.warning&&!p.grounded)
  $('flightState').textContent=p.warning?p.warning:p.returning?'RETURNING':p.stall?'STALL  •  POWER UP':p.recovery?'RECOVERING':heli?(p.grounded?(p.rotor<.92?'ROTOR '+Math.round(p.rotor*100)+'%':'ON THE PAD'):Math.abs(p.speed)<4?'HOVER':speedOf(p.speed)+' '+$('unit').textContent):(p.loadG.toFixed(1)+' G   '+(p.brakeAir>.4?'AIR BRAKE':Math.round(p.bank*57.3)+'° BANK'))
  $('flightState').style.color=p.stall||p.recovery?'#ffbd71':''
 }
 const tank=!afloat&&!heli&&!(fly&&craft(p).kind==='bomber')
 $('nitro').hidden=$('boost').hidden=!tank
 $('nitro').textContent=(fly?'BOOST':p.boost?'NITRO ACTIVE':'NITRO')+'  '+Math.ceil(p.fuel*100)+'%'
 $('dash').classList.toggle('boosting',!!p.boost)
 $('fill').style.width=p.fuel*100+'%'
 const place=district(p.x,p.z)
 $('location').textContent=fly&&Math.hypot(p.x-airport.x,p.z-airport.z)<2090?'Rabat–Salé':fly&&!onLand(p.x,p.z)?(p.x<0?'Atlantique':'Bouregreg'):place
 p.waterfront=/océan|corniche|marsa|oudaya|bouregreg|côtière/i.test(place)
 let trip=$('trip')
 trip.hidden=!fly&&!p.cruise&&!p.points
 if(!trip.hidden)trip.textContent=fly?'HDG '+String(Math.round(((-p.yaw*180/Math.PI)%360+360)%360)%360).padStart(3,'0')+'°    •    '+Math.round(p.speed*1.944)+' KT    •    '+Math.round(p.y*3.281)+' FT    •    '+(p.climb>0?'+':'')+Math.round(p.climb)+' M/S':p.points?'DRIFT    '+Math.floor(p.points)+'    ×'+p.combo+'    /    '+Math.round(Math.abs(p.slip)*57.3)+'°'+(p.clips?'    /    CLIPS '+clipCount(p.clips)+'/6':''):'AUTO CRUISE   /   T  TO CANCEL'
 guidance(p,toast);map(p)
}
let timer,timer2
export function toast(s){
 $('toast').textContent=s;$('toast').hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>$('toast').hidden=true,2600)
}
import {labels} from './input.js'
export function hints(...args){writeHints(...args);$('hint').innerHTML=labels($('hint').innerHTML)}
function writeHints(fly,p){
 if(p?.type===3){
  $('hint').innerHTML='<kbd>W S</kbd> Power <kbd>A D</kbd> Helm'+(boats[p.boat]?.dives?' <kbd>Space</kbd> Dive <kbd>X</kbd> Surface':' <kbd>Shift</kbd> Full power')+' <kbd>C</kbd> Camera <kbd>M</kbd> Map'
  $('hint').hidden=false;clearTimeout(timer2);timer2=null;return
 }
 if(fly&&p&&isHeli(p)){
  $('hint').innerHTML='<kbd>W S</kbd> Forward / back <kbd>A D</kbd> Turn <kbd>Space</kbd> Up <kbd>Shift</kbd> Down <kbd>Q E</kbd> Slide <kbd>M</kbd> Map'
  $('hint').hidden=false;clearTimeout(timer2);timer2=null;return
 }
 const pitch=p?.aircraftPitch===false?'↑ Climb   ↓ Dive':'↓ Pull up   ↑ Dive'
 const plane='<kbd>'+pitch+'</kbd> <kbd>← →</kbd> Rudder <kbd>W S</kbd> Power'+(p&&sportJet(p)?' <kbd>A D</kbd> Roll':'')+(p&&craft(p).kind==='fighter'?' <kbd>Ctrl</kbd> Limiter <kbd>Z</kbd> Airbrake':'')+' <kbd>V</kbd> Gear <kbd>5</kbd> Duel <kbd>6</kbd> Music'
 $('hint').innerHTML=(fly?plane:p?.type===1?'<kbd>W + X</kbd> Wheelie <kbd>S</kbd> Brake <kbd>A D</kbd> Steer':'<kbd>W</kbd> Gas <kbd>S</kbd> Brake <kbd>A D</kbd> Steer <kbd>Space</kbd> Drift <kbd>Shift</kbd> Nitro')+' <kbd>M</kbd> Map'
 $('hint').hidden=false;clearTimeout(timer2);timer2=null
}
export function fadeHelp(){
 if(!timer2)timer2=setTimeout(()=>$('hint').hidden=true,6000)
}
