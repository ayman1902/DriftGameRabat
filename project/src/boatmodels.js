import * as T from 'three'
import {roundel} from './livery.js'
import {boats} from './vehicles.js'
import {supercarrier,skiCarrier,heliCarrier,destroyer,powerboat,matte} from './shipmodels.js'
// Models. kit and materials come from rides.js, like the aircraft.
function flag(root,size,x,y,z){
 const m=new T.Mesh(new T.PlaneGeometry(size*1.5,size),roundel())
 m.position.set(x,y,z);m.rotation.y=Math.PI/2;root.add(m)
}
function jetski({box,cyl,ball,hull,root},{gloss,carbon,chrome}){
 const red=gloss(0xd4202c,.3),white=gloss(0xf5f5f2,.2)
 hull(white,[[-1.7,.06,.02,.5],[-1.2,.45,-.18,.72],[-.2,.58,-.25,.75],[.9,.56,-.22,.68],[1.6,.5,-.16,.6]])
 hull(red,[[-1.5,.12,.42,.3],[-.9,.4,.45,.42],[-.35,.34,.5,.5],[.1,.26,.5,.32]])
 box(carbon,0,.66,.75,.38,.28,1.35)
 cyl(chrome,0,1.02,-.3,.035,.8,0,0,Math.PI/2)
 box(carbon,0,.86,-.38,.14,.42,.14,-.3)
 for(const s of [-1,1]){box(red,s*.5,.28,.2,.12,.2,2.2);cyl(carbon,s*.38,1.02,-.3,.05,.2,0,0,Math.PI/2)}
 // Rider
 const suit=gloss(0x1b2c58,.05),skin=gloss(0xb98062,.02)
 ball(suit,0,1.22,.48,.24,.4,.2,-.35);ball(skin,0,1.72,.3,.13,.16,.14);ball(red,0,1.78,.31,.15,.13,.16)
 for(const s of [-1,1]){box(suit,s*.22,.82,.3,.15,.2,.7,.35);box(suit,s*.3,1.22,.05,.11,.11,.72,-.35,s*.16)}
}
function yacht({box,cyl,ball,hull,root},{gloss,carbon,chrome,glass}){
 const white=gloss(0xf7f6f1,.22),navy=gloss(0x14284b,.3),teak=gloss(0xa9764a,.05)
 hull(white,[[-6.6,.08,.1,1.75],[-5,1.35,-.5,2.25],[-2,2.05,-.75,2.35],[2.5,2.15,-.7,2.2],[6.2,1.95,-.55,2]])
 hull(navy,[[-6.3,.2,-.02,.42],[-2,2.09,-.2,.42],[6.25,2,-.15,.42]])
 box(teak,0,1.52,4.2,3.6,.12,3.8)
 hull(white,[[-3.3,.7,1.5,.7],[-1.6,1.55,1.5,1.55],[2.2,1.6,1.5,1.55]])
 hull(glass,[[-3,.84,1.95,.48],[-1.5,1.6,2.05,.72],[2.1,1.64,2.05,.72]])
 box(white,0,3.45,.9,3,.14,3.4);box(white,0,4.2,1.9,2.6,.12,1.6)
 for(const s of [-1,1]){box(white,s*1.25,3.85,2.4,.16,.85,.5,.3);box(chrome,s*1.85,2.05,-3.6,.04,.5,3.6)}
 box(teak,0,1.85,4.9,2.6,.5,1.1);box(white,0,2.25,5.4,2.6,.6,.3)
 cyl(chrome,0,5.1,1.9,.04,1.8);ball(white,0,4.55,1.6,.35,.28,.35)
 flag(root,.55,0,5.7,2.35)
}
function superyacht({box,cyl,ball,hull,root},{gloss,carbon,chrome,glass}){
 const white=gloss(0xfaf9f5,.22),dark=gloss(0x0d1a33,.35),teak=gloss(0xb07d4f,.05),line=gloss(0xc9a15a,.45)
 hull(dark,[[-30,.2,.4,6.4],[-24,3.4,-1.8,7.6],[-10,5.1,-2.6,7.8],[12,5.4,-2.5,7.2],[30,5,-2,6.4]])
 hull(line,[[-29.5,.4,3.9,.28],[-10,5.16,3.5,.28],[30.05,5.08,3.2,.28]])
 box(teak,0,4.55,21,9.6,.2,17)
 const decks=[[-17,16,4.5,4.5,2.9],[-13,12,4,7.4,2.7],[-8,7,3.3,10.1,2.5]]
 for(const [a,z,w,y,h] of decks){
  hull(white,[[a,w*.35,y,h*.55],[a+5,w,y,h],[z,w,y,h]])
  hull(glass,[[a+1.6,w*.58,y+h*.35,h*.4],[a+5.3,w+.06,y+h*.38,h*.45],[z-.6,w+.06,y+h*.38,h*.45]])
  box(teak,0,y+h+.06,(a+z)/2+3,w*1.8,.12,z-a)
 }
 cyl(white,0,14.6,0,.25,4.4);box(white,0,15.6,0,6,.25,.9);ball(white,-2.2,16.5,0,.9,.9,.9);ball(white,2.2,16.5,0,.9,.9,.9)
 cyl(dark,0,4.75,24.5,4.3,.12);cyl(line,0,4.83,24.5,3.7,.06);cyl(dark,0,4.88,24.5,3.4,.06)
 box(line,-1.1,4.94,24.5,.45,.05,3.6);box(line,1.1,4.94,24.5,.45,.05,3.6);box(line,0,4.94,24.5,2.2,.05,.45)
 for(const s of [-1,1])box(chrome,s*4.85,5.2,21,.06,1,16)
 flag(root,1.5,0,13.3,3.5)
}
function frigate({box,cyl,ball,hull,root},{gloss,carbon,chrome,glass}){
 const grey=matte(gloss,0x8d98a3),deck=matte(gloss,0x555e69),red=matte(gloss,0x7e2a25),white=matte(gloss,0xeeeeea)
 hull(grey,[[-71,.2,1,9.4],[-60,3.6,-2.5,11.6],[-35,7.6,-4,11.8],[10,9.9,-4,10.4],[71,9.2,-3,9.2]])
 hull(red,[[-66,1.4,-.5,1],[-35,7.66,-.6,1.1],[10,9.96,-.6,1.1],[71.1,9.26,-.6,1.1]])
 box(deck,0,6.35,52,17,.25,37)
 cyl(white,0,6.52,53,6.4,.1);cyl(deck,0,6.57,53,5.9,.1)
 box(white,-1.8,6.64,53,.7,.08,6);box(white,1.8,6.64,53,.7,.08,6);box(white,0,6.64,53,3.6,.08,.7)
 hull(grey,[[-30,5.5,7,6.5,.7],[-20,8.6,6.8,9.5,.7],[2,8.8,6.5,9.3,.7]])
 hull(glass,[[-23.6,7.8,13.6,1.5,.7],[-14,8.75,13.6,1.5,.7],[-6,8.8,13.6,1.5,.7]])
 hull(grey,[[2,7.6,6.4,6.6,.7],[18,7.8,6.3,6.6,.7],[34,8,6.2,7.2,.7]])
 cyl(grey,0,23,-10,1.5,15);box(grey,0,27,-10,10,.5,1);ball(white,0,31.8,-10,2.4,2.4,2.4)
 hull(deck,[[8,2.6,12.6,6,.6],[17,2.6,12.6,6,.6]]);ball(white,0,16,26,1.9,1.9,1.9)
 // Bow gun and missile cells
 box(grey,0,9.2,-49,4.2,2.6,5.6);cyl(deck,0,9.9,-55,.22,8,Math.PI/2)
 box(deck,0,8.3,-39,6.5,.5,7)
 for(let i=0;i<8;i++)box(grey,-2.1+i%4*1.4,8.62,-40.4+(i>>2)*2.8,1,.2,2)
 for(const s of [-1,1]){box(chrome,s*8.6,7,52,.06,1.1,36);box(white,s*6.2,5.2,-52,.15,2.6,1.4)}
 flag(root,2.6,0,28.6,-6.8)
}
function submarine({box,cyl,ball,hull,root},{gloss,carbon,chrome}){
 const black=gloss(0x1e252c,.16),deck=gloss(0x11161b,.05),red=gloss(0x8a1e1b,.05)
 ball(black,0,-1.6,0,4.3,4.1,34)
 cyl(black,0,-1.6,0,4.15,40,Math.PI/2)
 box(deck,0,2.45,0,3,.35,48)
 hull(black,[[-10,.5,2.3,4.2],[-8,1.5,2.3,6],[-1,1.6,2.3,6],[2,.6,2.3,5]])
 for(const s of [-1,1]){box(black,s*3.6,6,-5,5,.3,2.6);box(black,s*5.4,-1.6,29,6,.35,3.4)}
 box(black,0,3.2,29,.4,8.6,3.6)
 cyl(chrome,.5,10.6,-6,.12,4.6);cyl(chrome,-.4,9.8,-4,.1,3);box(chrome,.5,12.9,-6.2,.3,.45,.6)
 for(let i=0;i<6;i++)box(red,0,2.66,-18+i*7,.5,.06,2.2)
 flag(root,1.2,0,10.5,.6)
}
export function boatModels(assemble,materials){
 const make={jetski,yacht,superyacht,frigate,submarine,carrier:supercarrier,skijump:skiCarrier,lhd:heliCarrier,destroyer,powerboat}
 return boats.map(b=>assemble(kit=>make[b.model](kit,materials)))
}

