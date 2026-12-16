// Menu music, generated live: an original loop in the Hijaz mode over the
// Andalusian cadence (D - C - Bb - A), with a darbuka maqsum rhythm, a soft
// four-on-the-floor kick, bass, a pad and an oud-like plucked melody.
// Nothing is sampled or copied; every sound is synthesised here.
const BPM=98,STEP=60/BPM/4
const hz=m=>440*2**((m-69)/12)
// D Hijaz: D Eb F# G A Bb C, as MIDI notes from D3.
const scale=[50,51,54,55,57,58,60,62,63,66,67,69,70,72,74]
// The cadence, one chord per bar: [bass root, pad notes].
const chords=[[38,[62,66,69]],[36,[60,63,67]],[34,[58,62,65]],[33,[57,61,64]]]
// Darbuka maqsum on a 16-step bar: D = doum, T = tek, k = ghost ka.
const darbuka='D.T...T.D...T.kk'
// Melody: scale degrees per step (null rests), one phrase per bar, and a
// second answer phrase that plays every other cycle.
const phrases=[
 [[7,,8,,9,10,,9,8,,,7,,,,,],[6,,7,,8,,7,6,5,,,,4,,5,,],[5,,6,7,6,,5,4,3,,,4,,5,,,],[4,,5,,3,,2,,1,,,,0,,,,]],
 [[11,,10,,9,,10,11,12,,11,,10,,9,,],[9,,8,,7,8,9,,8,,7,,6,,,,],[7,,8,,7,6,5,,6,,5,4,3,,,,],[2,,3,4,3,,2,1,0,,,,,,,,]]
]
export function createMusic(ac,out,noise){
 let next=0,step=0,cycle=0
 const at=()=>ac.currentTime
 function env(g,t,amp,attack,decay){
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+attack)
  g.gain.exponentialRampToValueAtTime(.0008,t+attack+decay)
 }
 function tone(t,{type='sine',f,to,amp,attack=.005,decay=.2,cutoff,q=.7,detune=0}){
  const o=ac.createOscillator(),g=ac.createGain()
  o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=detune
  if(to)o.frequency.exponentialRampToValueAtTime(to,t+attack+decay*.5)
  let head=o
  if(cutoff){const flt=ac.createBiquadFilter();flt.type='lowpass';flt.frequency.value=cutoff;flt.Q.value=q;o.connect(flt);head=flt}
  head.connect(g).connect(out);env(g,t,amp,attack,decay)
  o.start(t);o.stop(t+attack+decay+.05)
 }
 function hiss(t,{band,q=1,amp,decay,type='bandpass'}){
  const s=ac.createBufferSource(),flt=ac.createBiquadFilter(),g=ac.createGain()
  s.buffer=noise;flt.type=type;flt.frequency.value=band;flt.Q.value=q
  s.connect(flt).connect(g).connect(out);env(g,t,amp,.002,decay)
  s.start(t,Math.random()*2);s.stop(t+decay+.05)
 }
 // An oud-like pluck: a bright attack that closes quickly, slightly detuned.
 function pluck(t,f,amp){
  tone(t,{type:'sawtooth',f,amp:amp*.6,attack:.003,decay:.42,cutoff:2400,q:3})
  tone(t,{type:'triangle',f:f*2,amp:amp*.25,attack:.002,decay:.18,detune:6})
  hiss(t,{band:f*3,q:6,amp:amp*.12,decay:.05})
 }
 function play(t,s){
  const bar=Math.floor(s/16)%4,i=s%16,[root,pad]=chords[bar]
  // Percussion.
  const d=darbuka[i]
  if(d==='D'){tone(t,{f:150,to:62,amp:.5,attack:.002,decay:.3});hiss(t,{band:300,amp:.08,decay:.06})}
  if(d==='T')hiss(t,{band:3400,q:2.5,amp:.22,decay:.07})
  if(d==='k')hiss(t,{band:2200,q:2,amp:.07,decay:.04})
  if(i%4===0)tone(t,{f:110,to:45,amp:.38,attack:.002,decay:.24})
  if(i%4===2)hiss(t,{band:9000,type:'highpass',amp:.05,decay:.05})
  // Bass: root, fifth and the octave, syncopated.
  const bass={0:0,3:0,6:12,8:7,11:0,14:12}[i]
  if(bass!==undefined)tone(t,{type:'sawtooth',f:hz(root+bass),amp:.17,attack:.006,decay:.3,cutoff:420,q:2})
  // Pad: a long chord at the start of each bar.
  if(i===0)for(const [k,m] of pad.entries())for(const det of [-7,7])
   tone(t,{type:'sawtooth',f:hz(m),amp:.022,attack:.6,decay:STEP*16+.4,cutoff:1100,detune:det+k})
  // Melody: an answer phrase on alternate cycles, resting every fourth.
  if(cycle%4!==3){
   const degree=phrases[cycle%2][bar][i]
   if(degree!=null)pluck(t,hz(scale[degree]+12),.16)
  }
 }
 return {
  // Schedule the next 0.35 s of music. Call it often while it is audible.
  tick(){
   const now=at()
   if(next<now)next=now+.05
   while(next<now+.35){
    play(next,step)
    step++
    if(step%64===0)cycle++
    // A slight swing on the off-steps.
    next+=STEP*(step%2?1.08:.92)
   }
  }
 }
}
