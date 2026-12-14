import {paint} from './art.js'

// Draw individual leaflets once. Alpha-tested quads share these atlases.
export function planting(surface){
 let seed=427
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const foliage=paint(512,512,(c,w,h)=>{
  for(let i=0;i<190;i++){
   const a=random()*Math.PI*2,r=Math.sqrt(random())*183
   const x=w/2+r*Math.cos(a),y=h/2+r*Math.sin(a)
   const bright=(1-y/h)*.65+random()*.35
   for(let j=0;j<125;j++){
    const u=random()*Math.PI*2,s=random()*47,b=bright*random()+.3
    c.fillStyle='rgb('+Math.floor(92*b)+','+Math.floor(128*b)+','+Math.floor(48*b)+')'
    c.beginPath();c.ellipse(x+Math.cos(u)*s,y+Math.sin(u)*s,6+random()*7,3+random()*3,u,0,Math.PI*2);c.fill()
   }
  }
 })
 const palm=paint(256,512,(c,w,h)=>{
  c.lineWidth=6;c.strokeStyle='#a59e4e'
  c.beginPath();c.moveTo(128,h);c.lineTo(128,6);c.stroke()
  for(let i=0;i<86;i++)for(const s of [-1,1]){
   const y=i*5.4+42,d=Math.sin(Math.PI*(i+8)/100)**.65
   const x=s*(85+random()*36)*d,t=(68+random()*35)*d
   c.fillStyle=['#829244','#435823','#677933','#91a14c','#647732'][Math.floor(random()*5)]
   c.beginPath();c.moveTo(128,y);c.quadraticCurveTo(128+x*.48,y-12,128+x,y-t)
   c.quadraticCurveTo(128+x*.48,y+6,128,y+7);c.fill()
  }
 })
 return {crown:surface(foliage,{alphaTest:.32}),frond:surface(palm,{alphaTest:.35})}
}
