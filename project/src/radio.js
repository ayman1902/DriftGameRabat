// Each station has its own tuning, progression, rhythm and instrumentation.
export const stations=['Off','Atlas Rock','Black Medina','Redline FM','Midnight 212','Morocco Underground']
const charts=[
 null,
 [121,55,[0,5,7,3],[0,0,7,0,12,10,7,5]],
 [166,41.2,[0,1,0,6],[0,0,1,0,0,6,5,1]],
 [102,49,[0,3,10,5],[0,12,0,3,7,5,3,0]],
 [110,65.4,[0,8,3,10],[0,7,12,15,19,15,12,7]],
 [132,55,[0,0,5,3],[0,1,4,5,7,8,7,4]]
]
export function radioPlayer(ac,bus,note,hit){
 let next=0,step=0,last=0
 return id=>{
  if(last!==id||next<ac.currentTime){next=ac.currentTime+.015;step=0;last=id}
  if(!id)return
  const [bpm,base,chords,lick]=charts[id],tick=30/bpm
  while(next<ac.currentTime+.22){
   const n=step%8,bar=Math.floor(step/8),delay=next-ac.currentTime
   const root=base*2**(chords[Math.floor(bar/2)%4]/12)
   const synth=id===4,oud=id===5,heavy=id===2
   const tone=(f,amp,decay,type='sawtooth',cutoff=1900)=>note(bus,{f,amp,delay,decay,type,cutoff})
   const drum=(f,amp,decay,type='highpass')=>hit(bus,{f,amp,delay,decay,type})
   if(n===0||n===4||(n===3&&bar%2)||heavy&&n%2===1)
    note(bus,{f:143,to:42,delay,amp:.34,decay:.16})
   if(n===2||n===6)drum(1750,.21,.16,'bandpass')
   drum(6600,n%2?.046:.022,n===7?.13:.045)
   if(n%2===0)tone(root,.21,tick*1.65,'triangle')
   if(!synth&&!oud&&(heavy||n%3!==1)){
    const f=root*2**((heavy?lick[n]:n===5?2:0)/12)
    const length=(n===0&&!heavy?1.7:.64)*tick
    for(const ratio of [2,2.99,4.02])tone(f*ratio,.071,length,'sawtooth',heavy?3100:1800)
   }
   if(synth||oud||bar%4>=2){
    const pitch=lick[(n+(bar%2?2:0))%8]+(bar%8===7?12:0)
    tone(root*4*2**(pitch/12),.085,tick*(synth?1.8:.9),oud?'triangle':synth?'square':'sawtooth',synth?960:2100)
   }
   next+=tick;step++
  }
 }
}
