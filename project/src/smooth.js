// The simulation runs at a fixed 120 Hz and the screen does not. Each frame is
// drawn part-way between the last two steps, so motion never stutters.
const straight=['x','y','z','lean','heave','roadLift','nose','slip','rate','wheelie','lift']
const turning=['yaw','pitch','bank']
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function smoother(p,traffic){
 const was={},cars=new WeakMap()
 let frame,held,ready=false
 return {
  // Call before every step.
  remember(){
   for(const k of straight)was[k]=p[k]
   for(const k of turning)was[k]=p[k]
   if(p.frame)(frame||=p.frame.clone()).copy(p.frame)
   else frame=null
   for(const a of traffic){
    let c=cars.get(a)
    if(!c)cars.set(a,c={})
    c.x=a.x;c.z=a.z;c.yaw=a.yaw
   }
   ready=true
  },
  // Draw with the in-between pose, then put the real one back.
  draw(mix,render){
   // A reset or a new ride jumps: draw that as it is.
   if(!ready||Math.hypot(p.x-was.x,p.z-was.z,p.y-was.y)>8)return render()
   const now={},moved=[]
   for(const k of straight)if(Number.isFinite(p[k])&&Number.isFinite(was[k])){
    now[k]=p[k];p[k]=was[k]+(p[k]-was[k])*mix
   }
   for(const k of turning)if(Number.isFinite(p[k])&&Number.isFinite(was[k])){
    now[k]=p[k];p[k]=was[k]+wrap(p[k]-was[k])*mix
   }
   // The attitude is changed in place: its identity tells the camera a ride was reset.
   const attitude=frame&&p.frame
   if(attitude){
    (held||=p.frame.clone()).copy(p.frame)
    p.frame.copy(frame).slerp(held,mix)
   }
   for(const a of traffic){
    const c=cars.get(a)
    if(!c||Math.hypot(a.x-c.x,a.z-c.z)>4)continue
    moved.push([a,a.x,a.z,a.yaw])
    a.x=c.x+(a.x-c.x)*mix;a.z=c.z+(a.z-c.z)*mix;a.yaw=c.yaw+wrap(a.yaw-c.yaw)*mix
   }
   try{render()}finally{
    Object.assign(p,now)
    if(attitude)p.frame.copy(held)
    for(const [a,x,z,yaw] of moved){a.x=x;a.z=z;a.yaw=yaw}
   }
  }
 }
}
