// The big ships: three carriers, a destroyer and an offshore powerboat.
// Built with the same kit as the boats (merged per material, so a carrier is a
// handful of draw calls). Metres, waterline at y=0, bow towards -z.
import * as T from 'three'
import {carrier,skijump,lhd} from './carrier.js'
import {SEA} from './sea.js'
import {roundel} from './livery.js'
function flag(root,size,x,y,z){
 const m=new T.Mesh(new T.PlaneGeometry(size*1.5,size),roundel())
 m.position.set(x,y,z);m.rotation.y=Math.PI/2;root.add(m)
}
// Warship paint is flat: no sky map, which on these big flat walls showed
// the painted city skyline (rows of windows) instead of grey steel.
export function matte(gloss,color){
 const m=gloss(color,0)
 m.envMap=null;m.reflectivity=0;m.shininess=10;m.specular.set(0x1c1c1c)
 return m
}
function paints(gloss){
 const f=c=>matte(gloss,c)
 return {grey:f(0x75808c),light:f(0x8d98a3),deck:f(0x3f454d),red:f(0x7e2a25),
  white:f(0xeeeeea),yellow:f(0xf2c230),black:f(0x111418),glass:gloss(0x17222e,.4)}
}
// A tall warship hull: narrow raked bow, full body, square transom.
function warHull(hull,m,half,beam,top){
 hull(m.grey,[[-half,beam*.12,top*.25,top*.75,.5],[-half*.86,beam*.62,-2,top+2],[-half*.55,beam*.95,-3.5,top+3.5],
  [half*.6,beam,-3.5,top+3.5],[half*.97,beam*.9,-2.5,top+2.5],[half,beam*.86,-1,top+1]])
 hull(m.red,[[-half*.84,beam*.63,-.9,1.4],[-half*.55,beam*.96,-.9,1.4],[half*.6,beam*1.01,-.9,1.4],[half*.99,beam*.87,-.9,1.4]])
}
function island(box,cyl,ball,m,x,top,z,len){
 box(m.light,x,top+8,z,12,16,len);box(m.light,x,top+19,z-8,10,7,len*.56)
 box(m.glass,x,top+20.4,z-8,10.4,2.2,len*.57);box(m.light,x,top+31,z-2,2,19,2)
 box(m.light,x,top+36,z-2,12,.6,1.2);box(m.grey,x,top+26,z+12,7,8,9)
 ball(m.white,x,top+43,z-2,3,3,3)
}
export function supercarrier({box,cyl,ball,hull,root},{gloss}){
 const m=paints(gloss),top=carrier.deck-SEA,lane=carrier.lane
 warHull(hull,m,165,21,top-4)
 // Sponsons and the overhanging flight deck.
 box(m.grey,0,top-4.8,0,62,5,322);box(m.deck,0,top-.75,0,74,1.5,330)
 // Landing lane, catapult track and the arresting wires.
 for(const s of [-1,1])box(m.white,lane+s*13,top+.03,0,.55,.06,326)
 for(let z=-156;z<158;z+=14)box(m.yellow,lane,top+.03,z,.6,.06,7)
 box(m.black,lane,top+.04,carrier.catapult-86,1.5,.07,172);box(m.yellow,lane,top+.06,carrier.catapult,7,.07,1)
 box(m.black,-24,top+.04,-92,1.5,.07,120)
 for(const z of carrier.wires)box(m.black,lane,top+.14,z,26,.16,.28)
 box(m.red,lane,top+.04,163,26,.07,2.2)
 // Elevators on the starboard edge.
 for(const z of [-40,90])box(m.deck,33,top-.55,z,16,1.2,20)
 island(box,cyl,ball,m,30,top,45,54)
 flag(root,5,30,top+38,50)
 box(m.white,0,top-1.6,-164.9,6,1.2,.2)
}
export function skiCarrier({box,cyl,ball,hull,root},{gloss}){
 const m=paints(gloss),top=skijump.deck-SEA,[bow,end,rise]=skijump.ramp
 warHull(hull,m,142,18,top-4)
 box(m.grey,0,top-4.6,0,56,5,276);box(m.deck,0,top-.75,0,66,1.5,284)
 // The ramp, as a run of tilted slabs following the deck curve.
 const n=10
 for(let i=0;i<n;i++){
  const a=end-(end-bow)*i/n,b=end-(end-bow)*(i+1)/n,ta=(end-a)/(end-bow),tb=(end-b)/(end-bow)
  const ya=rise*ta*ta,yb=rise*tb*tb,len=Math.hypot(a-b,yb-ya)
  box(m.deck,0,top+(ya+yb)/2-.6,(a+b)/2,30,1.3,len+.2,Math.atan2(yb-ya,a-b))
  box(m.grey,0,top+(ya+yb)/2-3,(a+b)/2,34,4,len+.2,Math.atan2(yb-ya,a-b))
 }
 for(const s of [-1,1])box(m.white,skijump.lane+s*11,top+.03,40,.5,.06,190)
 for(let z=-100;z<140;z+=14)box(m.yellow,skijump.lane,top+.03,z,.6,.06,7)
 for(const z of skijump.wires)box(m.black,skijump.lane,top+.14,z,22,.16,.28)
 for(const z of [skijump.start,skijump.start-60])box(m.yellow,skijump.lane,top+.06,z,6,.07,1)
 island(box,cyl,ball,m,26,top,35,50)
 flag(root,4,26,top+38,40)
}
export function heliCarrier({box,cyl,ball,hull,root},{gloss}){
 const m=paints(gloss),top=lhd.deck-SEA
 warHull(hull,m,100,14,top-3)
 box(m.grey,0,top-3.5,4,30,6,190);box(m.deck,0,top-.6,0,32,1.2,200)
 for(const z of lhd.spots){
  cyl(m.white,-2,top+.02,z,6,.06);cyl(m.deck,-2,top+.05,z,5.5,.06)
  box(m.yellow,-2,top+.09,z,.5,.06,4);box(m.yellow,-2,top+.09,z,4,.06,.5)
 }
 box(m.white,-2,top+.03,0,.4,.06,196)
 // The island, the stern door of the well deck and the bow.
 box(m.light,12,top+9,4,6,18,52);box(m.glass,12,top+15,-12,6.3,2,20);box(m.light,12,top+24,4,1.6,14,1.6)
 ball(m.white,12,top+32,4,2.2,2.2,2.2)
 box(m.deck,0,3,100.2,14,7,.4)
 flag(root,3,12,top+21,14)
}
export function destroyer({box,cyl,ball,hull,root},{gloss}){
 const m=paints(gloss)
 warHull(hull,m,77,10,6)
 box(m.deck,0,6.6,0,17.4,.25,146)
 // Forward gun, missile cells, the angled superstructure with flat radar
 // panels, the funnels, the hangar and the flight deck at the stern.
 box(m.light,0,7.8,-54,3.6,2.4,4.6);cyl(m.deck,0,8.4,-60,.2,7,Math.PI/2)
 box(m.deck,0,6.9,-42,8,.6,12)
 for(let i=0;i<16;i++)box(m.grey,-3+i%4*2,7.25,-46.5+(i>>2)*3,1.6,.3,2.4)
 hull(m.light,[[-30,6.2,6.6,9,.75],[-22,7.6,6.6,11,.75],[-6,7.6,6.6,11,.75],[-2,6,6.6,8,.75]])
 for(const s of [-1,1])box(m.black,s*5.9,13.4,-21,.3,4,4,0,s*.32)
 box(m.black,0,13.4,-27.3,5,4,.3,.18)
 box(m.glass,0,15.6,-25.5,11,1.2,2,.12)
 cyl(m.light,0,22,-16,1.1,12);box(m.light,0,26,-16,8,.4,.8);ball(m.white,0,29,-16,1.4,1.4,1.4)
 box(m.light,0,10.5,-2,4,6,5);box(m.light,0,10.5,16,4,6,5)
 hull(m.light,[[10,6.8,6.6,6,.8],[44,6.8,6.6,6,.8]])
 box(m.deck,0,6.8,26,17,.25,18)
 for(let i=0;i<16;i++)box(m.grey,-3+i%4*2,12.7,16+(i>>2)*3,1.6,.3,2.4)
 box(m.deck,0,6.75,62,17,.3,26);cyl(m.white,0,6.95,62,5.5,.06);cyl(m.deck,0,7,62,5,.06)
 for(const s of [-1,1])box(m.grey,s*8.6,7.4,0,.06,1,120)
 flag(root,2.2,0,24,-14)
}
export function powerboat({box,cyl,ball,hull,root},{gloss,carbon,chrome,glass}){
 const hullPaint=gloss(0xffffff,.3),stripe=gloss(0xe0262f,.3),dark=gloss(0x101826,.35)
 // A long, narrow deep-V offshore hull with a stepped bottom.
 hull(hullPaint,[[-6.7,.12,.35,.9,.4],[-5.2,.95,-.25,1.25,.55],[-2,1.35,-.4,1.35],[3.5,1.38,-.35,1.25],[6.6,1.32,-.25,1.1]])
 hull(stripe,[[-6.2,.5,.55,.3],[-2,1.37,.65,.32],[6.62,1.34,.62,.3]])
 hull(dark,[[-4.8,.5,.98,.25],[-1,1.15,.95,.25],[2,1.2,.92,.25]])
 hull(glass,[[.6,.95,.95,.55,.9],[1.6,1.05,.95,.7,.9],[2.8,1.05,.95,.65,.9]])
 box(dark,0,1.25,3.8,2,.35,2.6)
 for(const s of [-1,1]){box(carbon,s*.5,1.45,3.6,.55,.6,.6);cyl(chrome,s*.55,.2,6.9,.14,.6,Math.PI/2)}
 box(dark,0,1.9,5.9,2.4,.08,.7);for(const s of [-1,1])box(dark,s*1.1,1.55,5.9,.08,.7,.5)
 flag(root,.4,0,2.3,6)
}
