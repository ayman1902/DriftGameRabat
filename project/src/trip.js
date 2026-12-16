// The coast road from Rabat to Casablanca, at about a quarter of its real
// length. It lives far to the east of the city map, out of sight of it.
// The Atlantic is on the right, fields and the towns' back streets on the left.
const stops=[
 ['Rabat','الرباط',-6.870,33.990],['Témara','تمارة',-6.925,33.927],['Skhirat','الصخيرات',-7.035,33.855],
 ['Bouznika','بوزنيقة',-7.165,33.792],['Mohammedia','المحمدية',-7.385,33.692],['Casablanca','الدار البيضاء',-7.625,33.605]
]
const SCALE=.24,OX=44000,OZ=-6000
const raw=stops.map(([,,lon,lat])=>[OX+(lon+6.87)*92330*SCALE,OZ+(33.99-lat)*110930*SCALE])
const STEP=8
function trace(){
 // A smooth curve through the towns, resampled at even spacing.
 const pts=[raw[0].map((v,i)=>2*v-raw[1][i]),...raw,raw.at(-1).map((v,i)=>2*v-raw.at(-2)[i])]
 const fine=[],marks=[]
 for(let k=1;k<pts.length-2;k++){
  marks.push(fine.length)
  const [a,b,c,d]=[pts[k-1],pts[k],pts[k+1],pts[k+2]]
  for(let j=0;j<400;j++){
   const t=j/400
   fine.push([0,1].map(i=>.5*(2*b[i]+(c[i]-a[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(3*b[i]-a[i]-3*c[i]+d[i])*t*t*t)))
  }
 }
 marks.push(fine.length);fine.push([...raw.at(-1)])
 // Long, easy bends between the towns, so the drive is not a ruler line.
 const base=[],at=[]
 let run=0
 for(let i=0;i<fine.length;i++){
  if(i)run+=Math.hypot(fine[i][0]-fine[i-1][0],fine[i][1]-fine[i-1][1])
  at.push(run)
  const p=fine[Math.max(0,i-1)],q=fine[Math.min(fine.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1
  const leg=(i%400)/400,sway=Math.sin(leg*Math.PI)**2*(95*Math.sin(run/310)+55*Math.sin(run/137+1))
  base.push([fine[i][0]-(q[1]-p[1])/l*sway,fine[i][1]+(q[0]-p[0])/l*sway])
 }
 const out=[base[0]],towns=[0]
 let need=STEP,next=1
 for(let i=1;i<base.length;i++){
  let [x,z]=base[i-1];const [nx,nz]=base[i]
  let left=Math.hypot(nx-x,nz-z)
  while(left>=need){
   x+=(nx-x)*need/left;z+=(nz-z)*need/left;out.push([x,z])
   left-=need;need=STEP
  }
  need-=left
  if(i===marks[next]){towns.push(out.length-1);next++}
 }
 while(towns.length<stops.length)towns.push(out.length-1)
 return {out,towns}
}
const {out,towns}=trace()
export const route=out
export const length=(route.length-1)*STEP
export const places=stops.map(([name,arabic],i)=>({name,arabic,index:towns[i],d:towns[i]*STEP}))
export const ROAD_HALF=7.4,RAIL=15
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
export function pose(d,offset=0){
 const f=clamp(d/STEP,0,route.length-1.001),i=Math.floor(f),t=f-i,[x,z]=route[i],[nx,nz]=route[i+1]
 const yaw=Math.atan2(x-nx,z-nz)
 return {x:x+(nx-x)*t+Math.cos(yaw)*offset,z:z+(nz-z)*t-Math.sin(yaw)*offset,yaw}
}
// Where a point is relative to the road: distance along it and offset to the right.
export function locate(x,z,hint){
 let best=-1,d2=Infinity
 const scan=(from,to)=>{for(let i=Math.max(0,from);i<=Math.min(route.length-2,to);i++){
  const q=(route[i][0]-x)**2+(route[i][1]-z)**2
  if(q<d2){d2=q;best=i}
 }}
 if(hint!=null)scan(Math.floor(hint/STEP)-30,Math.floor(hint/STEP)+30)
 if(best<0||d2>10000)scan(0,route.length-2)
 let i=best
 const along=k=>{const [ax,az]=route[k],[bx,bz]=route[k+1];return ((x-ax)*(bx-ax)+(z-az)*(bz-az))/(STEP*STEP)}
 if(i>0&&along(i)<0)i--
 const [ax,az]=route[i],[bx,bz]=route[i+1],l=Math.hypot(bx-ax,bz-az)||1
 const fx=(bx-ax)/l,fz=(bz-az)/l
 return {d:i*STEP+clamp((x-ax)*fx+(z-az)*fz,0,l),side:(x-ax)*-fz+(z-az)*fx,fx,fz}
}
export function begin(p){
 p.trip={d:40,time:0,done:false,town:0,cars:[]}
 Object.assign(p,pose(40,3.6),{speed:0,side:0,rate:0,slip:0,cruise:false,y:.107,off:false})
 for(let i=0;i<34;i++){
  const back=i%3===2,d=250+i*(length-500)/34
  p.trip.cars.push({d,dir:back?-1:1,lane:back?-3.6:i%2?3.6:1.9,v:17+i*7%11,tint:i})
 }
}
export function nextTown(d){return places.find(t=>t.d>d+30)||places.at(-1)}
export function trafficStep(p,dt){
 const t=p.trip
 for(const c of t.cars){
  c.d+=c.dir*c.v*dt
  if(c.d>length-20)c.d=30
  if(c.d<20)c.d=length-30
  Object.assign(c,pose(c.d,c.lane))
  if(c.dir<0)c.yaw+=Math.PI
 }
}
