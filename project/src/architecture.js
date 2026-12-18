// Window columns are shared by the painted atlas, the projecting balconies
// and the stair towers that replace a column on some apartment buildings.
export const columns=[5,5,5,6,4,4]
export const wallRepeat=width=>Math.max(.25,Math.round(width/4.1)/4)
export const fitsFrontage=width=>width>=4.5&&width<=48
export function stairColumn(style,width,floors){
 if(style!==0||width<8||!fitsFrontage(width)||floors<3)return -1
 return Math.floor((wallRepeat(width)*columns[style]-1)/2)
}

// A shallow hipped tile roof on a roof terrace. Align it with the longest
// wall and shrink it to suit irregular footprints before emitting any faces.
export function pavilion(out,q,h,cx,cz,span,inside,mosque){
 let longest=0,dx=1,dz=0
 for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){
  const x=q[i]-q[j],z=q[i+1]-q[j+1],len=Math.hypot(x,z)
  if(len>longest){longest=len;dx=x/len;dz=z/len}
 }
 const at=(u,v,y)=>[cx+dx*u-dz*v,h+y,cz+dz*u+dx*v]
 for(let r=Math.min(span*.31,mosque?8:4.8);r>1.6;r*=.68){
  const a=1.3*r,rise=.72+r*.58
  const corners=[at(-a,r,.7),at(a,r,.7),at(a,-r,.7),at(-a,-r,.7)]
  if(!corners.every(([x,,z])=>inside(q,x,z)))continue
  const l=at(-.45*r,0,rise),b=at(.45*r,0,rise)
  for(let i=0;i<4;i++){
   const p=corners[i],s=corners[(i+1)%4]
   out.quad([p[0],h,p[2]],[s[0],h,s[2]],s,p,0xf0dfc4)
  }
  out.quad(corners[0],corners[1],b,l,0x267454)
  out.quad(corners[2],corners[3],l,b,0x327d58)
  out.tri(corners[1],corners[2],b,0x205b48)
  out.tri(corners[3],corners[0],l,0x24654b)
  return {poly:corners.flatMap(p=>[p[0],p[2]]),h:h+rise}
 }
}

// Street-facing relief goes in the existing short-range detail batches.
export function frontage(out,at,width,{style,floors,h,start,store,old,band,seed}){
 const face=(l,r,o,y,t,col)=>out.quad(at(l,o,y),at(r,o,y),at(r,o,t),at(l,o,t),col)
 const slab=(l,r,depth,y,col)=>out.quad(at(l,0,y),at(r,0,y),at(r,depth,y),at(l,depth,y),col)
 const side=(u,o,y,t,col,back=0)=>out.quad(at(u,back,y),at(u,o,y),at(u,o,t),at(u,back,t),col)
 const cream=0xfff3dc,shadow=0xc3ae91
 const unit=width/(wallRepeat(width)*columns[style])
 const stair=stairColumn(style,width,floors)
 if(stair>=0){
  // Ville Nouvelle. Fluted pilasters flank a narrow glazed stairwell
  // and step up through the parapet in three tiers.
  const mid=(stair+.5)*unit,r=unit*.49,low=start||3.4
  const l=mid-r,b=mid+r
  face(l,b,1,low,h+1.15,0x24454c)
  slab(l,b,1,low,shadow)
  for(const u of [l,b]){
   side(u,1,low,h+1.15,shadow)
   face(u-.16,u+.16,1.06,low,h+1.15,cream)
   face(u-.045,u+.045,1.08,low,h+.9,band)
  }
  for(let y=low;y<h-.4;y+=(h-low)/(floors-1))face(l,b,1.02,y,y+.33,band)
  for(const offset of [-.28,0,.28]){
   const u=mid+r*offset
   face(u-.055,u+.055,1.1,low,h+1.6,0xe2b778)
  }
  for(let k=0;k<3;k++){
   const a=r*(1.55-.44*k),y=h+.76+k*.44
   face(mid-a,mid+a,1.16,y,y+.44,cream)
   slab(mid-a,mid+a,1.16,y+.44,cream)
   for(const u of [mid-a,mid+a])side(u,1.16,y,y+.44,shadow)
  }
  for(const y of [h-.21,h+.1,h+.41])face(0,width,.28,y,y+.095,band)
 }else if(style===4&&floors>=3){
  // Deep horizontal balconies, with a cedar screen shading one bay.
  const low=start||3.4,fh=(h-low)/(floors-1)
  const bay=(seed%2?1:Math.floor(width/unit)-1)*unit
  for(let y=low;y<h-.4;y+=fh){
   slab(0,width,1.13,y+.18,0xd6c8b5)
   face(0,width,1.13,y+.18,y+.46,cream)
   slab(0,width,1.13,y+.46,cream)
   face(0,width,1.04,y+.46,y+1.26,0x557d86)
   face(0,width,1.06,y+1.26,y+1.33,0x263f47)
   for(const u of [0,width]){
    side(u,1.13,y+.18,y+.46,cream)
    side(u,1.04,y+.46,y+1.26,0x486976)
   }
   for(let u=0;u<=width;u+=unit*.5)face(u-.026,u+.026,1.05,y+.46,y+1.26,0x273e42)
  }
  if(width>unit*2.2){
   const wood=seed%3?0x9e5737:0xb5814b
   for(let k=-3;k<=3;k++){
    const u=bay+k*.22
    face(u-.075,u+.075,1.22,low,h+.82,wood)
    side(u+.075,1.22,low,h+.82,0x603c2d,1.03)
   }
  }
  slab(0,width,1.5,h+.62,shadow)
  face(0,width,1.5,h+.62,h+.88,cream)
 }
 // Ground-floor arcades in the modern districts. Keep the details in
 // the existing near-field batch so they add no per-building draw calls.
 if(!old&&store&&width>6&&width<44&&style!==1&&style!==2){
  const n=Math.max(2,Math.round(width/5.4)),span=width/n
  const top=start||3.35,awning=[0x185246,0xa33d2c,0x28556c,0x9d633a][seed%4]
  for(let j=0;j<n;j++){
   const l=j*span+.13,r=(j+1)*span-.13
   const depth=.85+(j+seed)%3*.12
   if((seed+j)%4!==0){
    out.quad(at(l,.03,top-.91),at(r,.03,top-.91),at(r,depth,top-1.19),at(l,depth,top-1.19),awning)
    face(l,r,depth,top-1.36,top-1.19,awning)
    face(l,r,depth+.002,top-1.33,top-1.30,cream)
   }
   if(j){
    face(l-.23,l,.13,.12,top,cream)
    side(l,.13,.12,top,shadow)
    face(l-.23,l,.145,.12,.63,0x266654)
   }
  }
  slab(0,width,.39,top+.03,shadow)
  face(0,width,.39,top+.03,top+.2,cream)
 }
 if(!old&&!store&&floors>=2&&width>7&&seed%3===0){
  // Framed cedar entry and small brass apartment numbers.
  const mid=width*.5
  face(mid-1.05,mid+1.05,.07,.12,2.92,0xead6b4)
  face(mid-.86,mid+.86,.09,.12,2.69,0x53372d)
  for(const x of [-.43,.43]){
   face(mid+x-.31,mid+x+.31,.11,1.12,2.48,0x244048)
   for(const u of [-.15,.15])face(mid+x+u-.016,mid+x+u+.016,.13,1.12,2.48,0x947347)
   face(mid+x-.31,mid+x+.31,.11,.24,.96,0x7a4633)
  }
  face(mid+1.15,mid+1.47,.11,1.65,1.91,0xcba36e)
  slab(mid-1.22,mid+1.22,.72,2.93,0x2d765f)
  face(mid-1.22,mid+1.22,.72,2.84,2.94,0x205740)
 }
 if(old){
  // Stepped whitewashed merlons above a cobalt or green tile course.
  face(0,width,.12,h-.28,h-.08,band)
  if(seed%3===0)for(let u=.72;u<width-.5;u+=1.35){
   face(u-.38,u+.38,0,h+.57,h+.97,cream)
   face(u-.25,u+.25,0,h+.97,h+1.15,cream)
  }
 }
 if(style!==1&&style!==2&&!old)return
 // A pitched, glazed-tile hood with a timber fascia. Arcaded shopfronts
 // have recessed arch soffits, a coloured archivolt and tiled pier bases.
 const arcade=store&&width>=4.5,top=start||3.35,depth=arcade?1.34:.74
 const tile=old?band:0x1c694c
 out.quad(at(0,0,top+.14),at(width,0,top+.14),at(width,depth,top-.24),at(0,depth,top-.24),tile)
 face(0,width,depth,top-.38,top-.24,0x65432c)
 face(0,width,depth+.02,top-.27,top-.21,0x589469)
 if(!arcade)return
 const count=Math.max(1,Math.round(width/5.4)),span=width/count
 for(let i=0;i<=count;i++){
  const u=i*span
  face(u-.19,u+.19,1.1,0,1.88,cream)
  for(const e of [-.19,.19]){
   side(u+e,1.1,0,.83,tile,.77)
   side(u+e,1.1,.83,1.88,shadow,.77)
  }
  face(u-.19,u+.19,.77,0,1.88,shadow)
  face(u-.2,u+.2,1.12,0,.83,tile)
  face(u-.26,u+.26,1.13,1.68,1.87,0xe9cf9e)
  if(i===count)break
  const mid=u+span/2
  const rim=(k,o,r=0)=>{
   const t=(k/12-.5)*Math.PI*1.15
   return at(mid+Math.sin(t)*(span/2-.16+r),o,2.13+(1.01+r)*Math.cos(t))
  }
  for(let k=0;k<12;k++){
   const a=rim(k,1.1),b=rim(k+1,1.1)
   out.quad(a,b,rim(k+1,.77),rim(k,.77),shadow)
   out.quad(a,b,[b[0],top-.26,b[2]],[a[0],top-.26,a[2]],cream)
   out.quad(rim(k,1.115),rim(k+1,1.115),rim(k+1,1.115,.1),rim(k,1.115,.1),k%2?tile:0xc18b4c)
  }
 }
}
