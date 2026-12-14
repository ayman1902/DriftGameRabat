import * as T from 'three'

// Ogival delta, four engines in paired nacelles, and a sculpted nose.
// Local axes are metres, with the flight direction along -Z.
export function concorde({box,cyl,ball,root,part,faces},{gloss,glass,carbon,chrome,ice,sprite,tail},jets){
 const pearl=gloss(0xe7edf4,.115),blue=gloss(0x0d2b5c,.17),red=gloss(0xdc273c,.14)
 pearl.flatShading=false
 const stations=[[-31,.042,-1.13],[-29,.296,-.91],[-26,.578,-.543],[-23,.938,-.298],[-21,1.127,-.192],[-19,1.276,-.084],[-16,1.42,0],[-12,1.445,0],[10,1.445,0],[15,1.39,.065],[19,1.125,.261],[23,.834,.49],[27,.541,.68],[31,.064,.79]]
 const vertices=[],tri=[]
 for(const [i,[z,r,y]] of stations.entries()){
  for(let j=0;j<32;j++){
   const a=j*Math.PI/16
   vertices.push(r*Math.cos(a),y+r*Math.sin(a)*1.13,z)
   const k=i*32+j,l=i*32+(j+1)%32
   if(i)tri.push(k-32,l-32,k,k,l-32,l)
  }
 }
 const fuselage=new T.BufferGeometry()
 fuselage.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 fuselage.setIndex(tri);fuselage.computeVertexNormals();part(pearl,fuselage)
 const wing=[[.9,-15.1,17.6],[1.97,-11.9,17.65],[3.07,-6.52,17.64],[4.23,-2.51,17.62],
  [5.46,.28,17.54],[7.5,3.5,17.03],[9.7,6.02,16.54],[11.5,7.87,15.28],[12.43,9.23,14.31],[12.75,10.94,13.74]]
 function quad(m,a,b,c,d){faces(m,[...a,...b,...c,...a,...c,...d])}
 for(const s of [-1,1]){
  let prev
  for(const [x,z,end] of wing){
   const y=-.57+.026*x,h=.48-.032*x
   const row=[[s*x,y+.15,z],[s*x,y+h,z+(end-z)*.29],[s*x,y+.026,end-1.33],[s*x,y,end],[s*x,y-h*.67,z+(end-z)*.29]]
   if(prev)for(let i=0;i<5;i++){
    const j=(i+1)%5
    quad(i===2?chrome:pearl,prev[i],row[i],row[j],prev[j])
   }
   prev=row
  }
  sprite(root,12.76*s,-.13,12,.93,.72,s<0?0xff253d:0x89ffbf)
  box(blue,1.435*s,-.121,-1,.061,.244,29)
  for(let j=0;j<42;j++){
   if(j===10||j===33)continue
   ball(glass,s*1.417,.257,-15+j*.677,.038,.169,.119)
  }
  ball(glass,s*.785,.71,-20.08,.188,.409,1.29,-.16,s*.155)
  box(carbon,s*5.49,-1.171,10.56,3.89,1.523,11.17)
  box(pearl,s*5.49,-1.167,10.34,3.962,1.464,10.287)
  for(const dx of [-.94,.94]){
   const x=s*(5.49+dx)
   cyl(chrome,x,-1.19,16.34,.872,2.99,Math.PI/2)
   cyl(carbon,x,-1.19,17.55,.817,1.32,Math.PI/2)
   cyl(chrome,x,-1.19,18.19,.733,.137,Math.PI/2)
   cyl(carbon,x,-1.19,18.26,.663,.087,Math.PI/2)
   jets.push(sprite(root,x,-1.19,18.48,2.95,2.35,0xffaa64))
  }
  const x=.079*s
  quad(blue,[x,1.19,11],[x,9.54,21.7],[x,9.46,24],[x,.8,25.13])
  quad(red,[x*1.08,2,15],[x*1.08,8.79,21.03],[x*1.08,9.08,23.8],[x*1.08,4.26,24.48])
  quad(pearl,[x*1.1,1.2,14.91],[x*1.1,5.07,19],[x*1.1,8.51,23.96],[x*1.1,6.96,24.13])
 }
 box(blue,0,9.48,22.85,.188,.116,2.3)
 ball(tail,0,9.58,23.89,.115,.09,.133)
 ball(ice,0,.78,30.96,.117,.125,.13)
}
