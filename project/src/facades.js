// Real depth on the walls that face a street: window frames and sills, iron
// grilles, shutters, balconies, awnings, cornices and drain pipes, each lined
// up with the windows painted on the wall behind it. Built a little at a time
// around the camera, so the whole city never sits in memory at once.
import * as T from 'three'
import {Batch} from './art.js'
import {columns,stairColumn,wallRepeat,fitsFrontage} from './architecture.js'

const CELL=96,NEAR=150,FAR=230
// Window layout of each painted facade, in pixels of its 1024 by 256 floor.
const layouts=[
 {half:57.5,top:56,bottom:191},
 {half:44.5,top:40,bottom:191,shutter:0x295f75},
 {half:44.5,top:40,bottom:191},
 {half:44.5,top:56,bottom:212,shutter:0x3b5b50},
 {half:90,top:66,bottom:198},
 {half:34,top:88,bottom:190}
]
const stone=0xf4ecdd,iron=0x2b3136,white=0xfdf8ee,pot=0x9c5f42
const cloth=[0xb5433a,0x2f6f57,0x2d5b86,0xc08a2e,0xd9d2c3]
const leaves=[0x3f5f37,0x55733f,0x6b8a4b]

export function facadeDetail(scene){
 const cells=new Map()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const key=(i,j)=>i*4096+j
 let job=null

 function add(wall){
  const i=Math.floor((wall.a+wall.c)/2/CELL),j=Math.floor((wall.b+wall.d)/2/CELL),k=key(i,j)
  if(!cells.has(k))cells.set(k,{i,j,walls:[],mesh:null})
  cells.get(k).walls.push(wall)
 }

 function dress(out,{a,b,c,d,h,start,floors,style,trim,old}){
  // A fixed sequence per wall, so a street looks the same on every visit.
  let seed=(Math.imul(Math.round(a*31+c*7),73856093)^Math.imul(Math.round(b*29+d*11),19349663))>>>0
  const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const width=Math.hypot(a-c,b-d),dx=(c-a)/width,dz=(d-b)/width
  const at=(s,o,y)=>[a+s*dx-o*dz,y,b+s*dz+o*dx]
  const face=(s0,s1,o,y0,y1,col)=>out.quad(at(s0,o,y0),at(s1,o,y0),at(s1,o,y1),at(s0,o,y1),col)
  const flat=(s0,s1,o0,o1,y,col)=>out.quad(at(s0,o0,y),at(s1,o0,y),at(s1,o1,y),at(s0,o1,y),col)
  const end=(s,o0,o1,y0,y1,col)=>out.quad(at(s,o0,y0),at(s,o1,y0),at(s,o1,y1),at(s,o0,y1),col)
  // A ledge standing out from the wall: front, top and underside.
  const ledge=(s0,s1,y0,y1,depth,col)=>{
   face(s0,s1,depth,y0,y1,col);flat(s0,s1,0,depth,y1,col);flat(s0,s1,0,depth,y0,0xb9ae9c)
  }
  const bars=(s0,s1,o,y0,y1,step,col)=>{
   for(let s=s0;s<=s1+.001;s+=step)face(s-.016,s+.016,o,y0,y1,col)
  }
  const layout=layouts[style],n=columns[style],stair=stairColumn(style,width,floors)
  const terraces=style===4&&fitsFrontage(width)&&floors>=3
  const repeat=wallRepeat(width),unit=width/repeat/1024
  const storeys=floors-(start?1:0),fh=(h-start)/storeys
  if(storeys<1)return
  const half=layout.half*unit
  const flats=roll(),grilles=roll()<.65
  for(let k=0;k<storeys;k++){
   const base=start+k*fh,row=3-k%4
   const top=base+fh*(1-layout.top/256),bottom=base+fh*(1-layout.bottom/256)
   for(let j=0;(j+.5)/n<repeat;j++){
    const s=(j+.5)*1024/n*unit,col=j%n
    if(s-half<.1||s+half>width-.1||j===stair)continue
    // The medina texture leaves some bays as plain wall.
    if(style===5&&(row*5+col*3)%7===6)continue
    const balcony=(start>0||k>0)&&(style===0||style===3||(style===1||style===2)&&col===2||style===4&&!terraces&&col%2===0&&flats<.7)
    // Head, sill and jambs give the window a real reveal.
    ledge(s-half-.09,s+half+.09,top,top+.13,style===4?.13:.1,style===4?0xd5d0c6:stone)
    if(!balcony){
     ledge(s-half-.13,s+half+.13,bottom-.1,bottom,.16,white)
     for(const e of [-1,1]){
      const x=s+e*(half+.04)
      face(x-.045,x+.045,.07,bottom,top,style===5?0xd8cdb6:stone)
      end(x-e*.045,0,.07,bottom,top,0xb3a793)
     }
    }
    if(layout.shutter&&!balcony){
     for(const e of [-1,1]){
      const near=s+e*(half+9*unit),far=s+e*(half+34*unit)
      out.quad(at(near,.05,bottom),at(far,.19,bottom),at(far,.19,top),at(near,.05,top),layout.shutter)
      for(let y=bottom+.16;y<top-.05;y+=.27)
       out.quad(at(near,.062,y),at(far,.202,y),at(far,.202,y+.05),at(near,.062,y+.05),0x17262b)
     }
    }
    if(style===5){
     if((row+col)%2){
      // An iron grille standing proud of the window.
      bars(s-half,s+half,.14,bottom,top,half/2,iron)
      for(const y of [bottom,(bottom+top)/2,top])face(s-half,s+half,.15,y-.02,y+.02,iron)
     }else{
      const paint=[0x2f6fae,0x2c7a63,0x8a5a34][(row+col*2)%3]
      for(const e of [-1,1])out.quad(at(s+e*half,.05,bottom),at(s+e*half*1.8,.34,bottom),at(s+e*half*1.8,.34,top),at(s+e*half,.05,top),paint)
     }
     continue
    }
    if(grilles&&k===0&&!balcony&&style!==4){
     const low=bottom+.02,high=bottom+(top-bottom)*.82
     bars(s-half,s+half,.19,low,high,.19,iron)
     for(const y of [low,high]){
      face(s-half-.02,s+half+.02,.2,y-.025,y+.025,iron)
      for(const e of [-1,1])flat(s+e*half-.02,s+e*half+.02,0,.2,y,iron)
     }
    }
    if(balcony){
     const wide=.43*1024/n*unit,l=Math.max(.05,s-wide),r=Math.min(width-.05,s+wide)
     const deck=base+fh*.19,rail=deck+1.02,depth=style===3?.62:.9
     ledge(l,r,deck-.16,deck,depth,white)
     for(const e of [l,r])end(e,0,depth,deck-.16,deck,0xe4dccb)
     if(style===4){
      // Modern blocks: a solid glass panel under a steel handrail.
      face(l,r,depth-.03,deck+.08,rail-.12,0x7f9cab)
      for(const e of [l,r])end(e,0,depth-.03,deck+.08,rail-.12,0x6d8997)
     }else bars(l+.04,r-.04,depth-.04,deck,rail,.21,iron)
     face(l,r,depth,rail-.02,rail+.05,iron);flat(l,r,depth-.09,depth,rail+.05,0x3d4449)
     for(const e of [l,r]){
      end(e,0,depth,rail-.02,rail+.05,iron)
      for(let o=.2;o<depth-.1;o+=.26)out.quad(at(e,o,deck),at(e,o+.03,deck),at(e,o+.03,rail),at(e,o,rail),iron)
     }
     if(roll()<.34){
      // Pot plants behind the railing.
      const x=l+.18+roll()*Math.max(0,r-l-.9)
      face(x,x+.55,depth-.14,deck,deck+.3,pot);flat(x,x+.55,depth-.42,depth-.14,deck+.3,pot)
      const green=leaves[Math.floor(roll()*3)]
      for(let q=0;q<4;q++){
       const u=x+roll()*.45,y=deck+.3+roll()*.25
       out.tri(at(u-.16,depth-.2,y),at(u+.2,depth-.24,y+.05),at(u,depth-.12,y+.42),green)
      }
     }
    }
    if(!balcony&&(start>0||k>0)&&style!==4&&roll()<.16){
     // An air conditioner on its bracket under the window.
     const l=s-.06,r=l+.78,y0=bottom-.68,y1=bottom-.16,o=.34
     face(l,r,o,y0,y1,0xe8eaeb);flat(l,r,0,o,y1,0xf6f7f7);flat(l,r,0,o,y0,0x9aa0a3)
     for(const e of [l,r])end(e,0,o,y0,y1,0xc7cccf)
     for(let y=y0+.1;y<y1-.06;y+=.09)face(l+.1,r-.26,o+.006,y,y+.035,0x4a5054)
     for(const e of [l+.08,r-.14])face(e,e+.05,o*.7,y0-.2,y0,iron)
    }else if(k>0&&!balcony&&roll()<.07){
     // A satellite dish bolted to the wall.
     const x=s+half+.42,y=(top+bottom)/2,rim=q=>at(x+.36*Math.cos(q),.5+.14*Math.sin(q),y+.36*Math.sin(q))
     if(x<width-.5){
      for(let q=0;q<8;q++)out.tri(at(x,.42,y),rim(q*Math.PI/4),rim((q+1)*Math.PI/4),q%2?0xf2f2ee:0xdcdcd6)
      end(x,0,.44,y-.03,y+.03,iron);out.tri(at(x,.42,y-.02),at(x,.82,y+.03),at(x,.42,y+.04),0x33383c)
     }
    }
    if(balcony&&roll()<.07){
     // The flag, out on a pole from the balcony.
     const y=base+fh*.19+1.02,o=style===3?.62:.9
     out.quad(at(s,o,y),at(s+.04,o,y),at(s+.04,o+1.25,y+.75),at(s,o+1.25,y+.75),0xd9d9d9)
     out.quad(at(s,o+.3,y+.16),at(s,o+1.25,y+.73),at(s,o+1.25,y+.05),at(s,o+.3,y-.5),0xc1121f)
     for(const e of [-.015,.015]){
      out.tri(at(s+e,o+.76,y+.28),at(s+e,o+.64,y-.04),at(s+e,o+.93,y+.04),0x0b6b31)
      out.tri(at(s+e,o+.78,y-.12),at(s+e,o+.6,y+.16),at(s+e,o+.96,y+.21),0x0b6b31)
     }
    }
    if(style!==3&&roll()<.085){
     // A canvas awning, faded by the Atlantic sun.
     const tone=cloth[Math.floor(roll()*cloth.length)],l=s-half-.18,r=s+half+.18,y=top+.14
     out.quad(at(l,.04,y),at(r,.04,y),at(r,.82,y-.48),at(l,.82,y-.48),tone)
     face(l,r,.82,y-.62,y-.48,tone)
     for(const e of [l,r])out.tri(at(e,.04,y),at(e,.82,y-.48),at(e,.04,y-.48),tone)
    }
   }
  }
  // Set-back terrace pergolas, satellite dishes, clay pots and rooftop tanks.
  // Geometry shares the facade batch and disappears beyond the near cells.
  if(width>8&&width<38&&floors>1&&!old&&roll()<.46){
   const mid=width*(.32+.36*roll()),w=Math.min(3,width*.24)
   if(style===4||style===0){
    for(const u of [mid-w,mid+w]){
     face(u-.07,u+.07,.02,h,h+2.15,0x7b5036)
     end(u,-1.6,.04,h+2,h+2.16,0x7b5036)
    }
    face(mid-w-.16,mid+w+.16,.1,h+1.95,h+2.18,0x815539)
    for(let u=mid-w;u<mid+w;u+=.39)flat(u,u+.16,-1.65,.26,h+2.14,0xab724b)
    for(const u of [mid-w+.5,mid+w-.5]){
     face(u-.19,u+.19,.09,h+.25,h+.73,pot)
     for(let j=-1;j<=1;j++)out.tri(at(u-.16,.08,h+.73),at(u+.16,.08,h+.73),at(u+.33*j,.12,h+1.19-.12*Math.abs(j)),leaves[j+1])
    }
   }else{
    face(mid-.04,mid+.04,-.25,h,h+1.2,iron)
    const dish=a=>at(mid+.52*Math.cos(a),-.2+.15*Math.sin(a),h+1.24+.42*Math.sin(a))
    for(let j=0;j<10;j++)out.tri(at(mid,-.32,h+1.24),dish(j*.62832),dish((j+1)*.62832),0xd6d1c6)
    face(mid+1,mid+2.08,-.85,h,h+1.25,0xa2acb0)
    for(const y of [.49,1.16])face(mid+.98,mid+2.1,-.8,h+y,h+y+.07,iron)
   }
  }
  // Roof moulding, with green tiles on older houses, and a drain pipe.
  ledge(.02,width-.02,h-.24,h-.08,.2,stone)
  if(old||style===2&&roll()<.6){
   out.quad(at(0,0,h+.6),at(width,0,h+.6),at(width,.42,h+.36),at(0,.42,h+.36),0x2f7456)
   for(let s=.2;s<width;s+=.4)out.quad(at(s,.01,h+.612),at(s+.09,.01,h+.612),at(s+.09,.43,h+.372),at(s,.43,h+.372),0x3f9a72)
  }else if(trim)ledge(.02,width-.02,h+.5,h+.62,.1,trim)
  if(roll()<.45){
   const x=roll()<.5?.14:width-.22
   face(x,x+.09,.11,.1,h,0x8f8a80)
   for(const e of [x,x+.09])end(e,0,.11,.1,h,0x77736a)
  }
 }

 // Walls are dressed in small batches so driving never stutters.
 function work(){
  const stop=performance.now()+3.5
  while(job.next<job.cell.walls.length){
   dress(job.batch,job.cell.walls[job.next++])
   if(performance.now()>stop)return
  }
  if(job.batch.count){
   const mesh=job.batch.mesh(material)
   mesh.castShadow=mesh.receiveShadow=true
   job.cell.mesh=mesh;scene.add(mesh)
  }
  job.cell.done=true;job=null
 }

 function update(camera){
  const x=camera.position.x,z=camera.position.z,low=camera.position.y<95
  const gap=cell=>Math.hypot((cell.i+.5)*CELL-x,(cell.j+.5)*CELL-z)
  for(const cell of cells.values()){
   if(!cell.done)continue
   const d=gap(cell)
   if(cell.mesh)cell.mesh.visible=low&&d<FAR
   if(d>FAR+60){
    if(cell.mesh){scene.remove(cell.mesh);cell.mesh.geometry.dispose();cell.mesh=null}
    cell.done=false
   }
  }
  if(!low)return
  if(!job){
   let best=NEAR
   const ci=Math.floor(x/CELL),cj=Math.floor(z/CELL)
   for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++){
    const cell=cells.get(key(i,j))
    if(!cell||cell.done)continue
    const d=gap(cell)
    if(d<best){best=d;job={cell,next:0,batch:new Batch()}}
   }
  }
  if(job)work()
 }
 return {add,update}
}
