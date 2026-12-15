import {craft,vehicleIndex} from './vehicles.js'
// Local Web Audio synthesis. No files or network requests during play.
export function audioSystem(){
 let ac,master,limiter,noise,motor,intake,whine,wind,skid,road,jet,boost,bump,passing,pan,surf,alert
 let meter,samples,chop,depth,beat,peak=0
 let level=.26,lastHit=0,muted=false,throb,burble,turbo,blow,siren,voiced=-1,lastLoad=0,spooled=0
 // One engine voice per road vehicle: pitch multiplier, harmonics, uneven
 // firing (lope), intake level and turbo.
 const flat=[0,.77,.21,.22,1,.21,.36,.08,.17,.08,.15,.09,.19,.08,.11,.05,.06]
 const engines=[
  {pitch:1,wave:flat,lope:0,intake:.41,turbo:0},                                   // Veloce: crisp six
  {pitch:1.45,wave:[0,.9,1,.32,.45,.18,.12,.1,.08,.05,.04],lope:0,intake:.5,turbo:0},// Azur: revvy four
  {pitch:.79,wave:[0,1,.55,.9,.7,.3,.5,.2,.25,.12,.1,.06],lope:.5,intake:.32,turbo:0},// Atlas: lumpy V8
  {pitch:1.62,wave:[0,1,.28,.1,.14,.05,.04],lope:.08,intake:.2,turbo:0},           // Petit taxi: thin little four
  {pitch:1.08,wave:[0,.8,.45,.62,.5,.22,.3,.1,.14,.06],lope:.12,intake:.36,turbo:0},// Police: big six
  {pitch:.64,wave:[0,1,.82,.35,.5,.3,.2,.14,.1],lope:.3,intake:.24,turbo:.35},     // 4x4: diesel clatter
  {pitch:1.3,wave:[0,.55,.35,.3,.95,.3,.6,.24,.4,.15,.22,.1],lope:.18,intake:.62,turbo:1},// Chergui: tuned turbo
  {pitch:1.76,wave:flat,lope:0,intake:.41,turbo:0}                                 // Koi RS
 ]
 const set=(param,v,time=.052)=>param.setTargetAtTime(v,ac.currentTime,time)
 function voice(type,filter,frequency,q=1){
  let source
  if(type==='noise'){
   source=ac.createBufferSource();source.buffer=noise;source.loop=true
  }else{
   source=ac.createOscillator()
   if(typeof type==='string')source.type=type
   else source.setPeriodicWave(ac.createPeriodicWave(new Float32Array(type.length),new Float32Array(type)))
  }
  const volume=ac.createGain(),tone=ac.createBiquadFilter()
  tone.type=filter;tone.frequency.value=frequency;tone.Q.value=q;volume.gain.value=0
  source.connect(tone).connect(volume).connect(limiter);source.start()
  return {volume,source,wave(parts){source.setPeriodicWave(ac.createPeriodicWave(new Float32Array(parts.length),new Float32Array(parts)))},tune(hz,amp,cutoff,rate=.05){
   if(source.frequency)set(source.frequency,hz,rate)
   set(volume.gain,amp,rate)
   if(cutoff)set(tone.frequency,cutoff,rate)
  }}
 }
 function unlock(){
  if(!window.AudioContext||muted||!level)return
  if(ac){if(ac.state==='suspended')ac.resume();return}
  ac=new AudioContext()
  master=ac.createGain();master.gain.value=level
  limiter=ac.createDynamicsCompressor()
  limiter.threshold.value=-13;limiter.knee.value=16;limiter.ratio.value=5
  meter=ac.createAnalyser()
  meter.fftSize=512;samples=new Float32Array(512)
  limiter.connect(master).connect(meter).connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  motor=voice(flat,'lowpass',740)
  // A slow wobble on the engine level: the uneven idle of a big motor.
  burble=ac.createOscillator();throb=ac.createGain();throb.gain.value=0
  burble.connect(throb).connect(motor.volume.gain);burble.start()
  turbo=voice('sine','bandpass',3000,1.4)
  blow=voice('noise','bandpass',2600,.9)
  siren=voice('square','lowpass',1900)
  voiced=-1
  intake=voice([0,.65,.28,.95,.27,.13,.22,.07,.11,.08,.04,.09],'lowpass',900)
  alert=voice('sine','lowpass',2300)
  whine=voice('sine','lowpass',3300)
  wind=voice('noise','lowpass',500,.62)
  road=voice('noise','bandpass',218,.69)
  skid=voice('noise','bandpass',1380,13)
  jet=voice('noise','lowpass',840,.87)
  surf=voice('noise','bandpass',1100,.76)
  // Rotor thump: low noise pulsed by a slow oscillator.
  const thump=ac.createBufferSource(),low=ac.createBiquadFilter(),lfo=ac.createOscillator(),amount=ac.createGain()
  thump.buffer=noise;thump.loop=true;low.type='lowpass';low.frequency.value=260
  chop=ac.createGain();chop.gain.value=0;amount.gain.value=0;lfo.frequency.value=11.5
  lfo.connect(amount).connect(chop.gain);thump.connect(low).connect(chop).connect(limiter)
  thump.start();lfo.start();depth=amount.gain;beat=lfo.frequency
  boost=voice('noise','bandpass',850,.89)
  bump=voice('noise','lowpass',164,1.6)
  passing=voice([0,.9,.43,.77,.24,.14,.08],'lowpass',660)
  pan=ac.createStereoPanner()
  passing.volume.disconnect();passing.volume.connect(pan).connect(limiter)
 }
 function run(p,traffic,t,dt,view){
  if(!ac||muted||level===0||ac.state!=='running')return
  if(!peak){
    meter.getFloatTimeDomainData(samples)
    if(samples.some(v=>Math.abs(v)>.001))peak=1
  }
  const bike=p.type===1,fly=p.type===2,kind=craft(p).kind,heli=fly&&kind==='heli',liner=fly&&kind==='airliner',speed=Math.abs(p.speed),load=Math.max(0,p.throttle),v=Math.min(1,speed/(fly?167:58))
  const rpm=p.rpm,shift=p.shift
  let f=rpm/60*(1+.003*Math.sin(t*24)+.006*Math.sin(t*12.1))
  const which=fly?0:vehicleIndex(p),voiceOf=engines[which]
  if(which!==voiced){voiced=which;motor.wave(voiceOf.wave)}
  const amp=fly?0:(.18+.12*v+.39*load)*(shift>0?.52:1)*(view===2?.78:1)
  motor.tune(f*(fly?1:voiceOf.pitch),amp,435+1800*load+v*600)
  set(burble.frequency,Math.max(4,f*voiceOf.pitch*.25))
  set(throb.gain,amp*voiceOf.lope*(1-.6*load))
  intake.tune(f*(bike?2.015:2.012),amp*(fly?0:voiceOf.intake),300+rpm*.16)
  // Turbo: a whistle that spools with revs and throttle, then dumps on lift.
  spooled+=((fly?0:voiceOf.turbo*load*Math.min(1,rpm/(p.redline||7000)*1.3))-spooled)*Math.min(1,dt*3)
  turbo.tune(1800+spooled*3200,spooled*.05,1500+spooled*3400,.09)
  if(!fly&&voiceOf.turbo&&lastLoad>.6&&load<.3&&spooled>.25){
   blow.volume.gain.cancelScheduledValues(ac.currentTime)
   blow.volume.gain.setValueAtTime(spooled*voiceOf.turbo*.9,ac.currentTime)
   blow.volume.gain.setTargetAtTime(0,ac.currentTime+.05,.09)
   spooled*=.2
  }
  lastLoad=load
  siren.tune(t%1.1<.55?660:940,!fly&&p.siren?.075:0,2200,.02)
  const alarm=fly&&!p.grounded&&!p.crashed&&!!p.warning,urgent=p.warning==='PULL UP'
  alert.tune(urgent?920:620,alarm&&(t%(urgent?.34:1.1)<.125)?.235:0,2100,.012)
  const spool=heli?p.rotor??1:0
  set(chop.gain,1.3*spool);set(depth,1.1*spool);if(heli)set(beat,4+7.5*spool)
  whine.tune(fly?(heli?620:liner?200:430)+v*265+load*(heli?160:975):1150+210*Math.sin(t*17),fly?.046+.036*load:Math.abs(p.slip)>.19?.024:0)
  jet.tune(0,fly?heli?.2:.65+load*.82+Math.min(.5,p.brakeAir*.41):0,(liner?238:355)+load*882+v*354, .17)
  wind.tune(0,.042+v*v*1.02,310+v*1120)
  const slide=p.scrub
  skid.tune(0,fly?0:slide*1.52,1090+speed*6+Math.sin(t*27)*123)
  road.tune(0,fly?0:v*(p.off?1.7:.48),p.off?170:470)
  boost.tune(0,p.boost?1.18:0,680+v*1910,.026)
  surf.tune(0,!fly&&p.waterfront?.105+.066*Math.sin(t*.68):0,920+100*Math.sin(t*.61))
  if(p.hit!==lastHit){
   lastHit=p.hit;bump.volume.gain.cancelScheduledValues(ac.currentTime)
   bump.volume.gain.setValueAtTime(Math.min(2.7,p.impact*.12),ac.currentTime)
   bump.volume.gain.setTargetAtTime(0,ac.currentTime+.032,.072)
  }
  let near=31,position=0,relative=0
  if(!fly)for(const car of traffic){
   const x=car.x-p.x,z=car.z-p.z,d=Math.hypot(x,z)
   if(d<near){
    near=d;position=(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(d+1)
    relative=((Math.sin(car.yaw)*car.v-Math.sin(p.yaw)*p.speed)*x+(Math.cos(car.yaw)*car.v-Math.cos(p.yaw)*p.speed)*z)/(d+1)
   }
  }
  set(pan.pan,position);passing.tune(95+relative*.43,.21*(1-near/31)**2)
 }
 function sync(){if(ac)set(master.gain,muted?0:level)}
 return {unlock,run,get peak(){return peak},get volume(){return muted?0:level},
  set(v){level=v;muted=false;unlock();sync()},
  toggle(){if(!level)level=.26;else muted=!muted;unlock();sync()},
  pause(v){if(!ac)return;if(v)ac.suspend();else if(!muted&&level)ac.resume()}}
}
